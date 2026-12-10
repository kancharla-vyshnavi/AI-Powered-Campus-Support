"""Intelligent rule-based university department routing engine."""
import json
import re
import sqlite3
from typing import Any, Dict, List, Optional

WORD_RE = re.compile(r"[a-z0-9]+")


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _tokenize(text: str) -> set:
    return set(WORD_RE.findall(_normalize(text)))


def get_confidence_threshold(conn: sqlite3.Connection) -> float:
    row = conn.execute(
        "SELECT value FROM app_settings WHERE key = 'routing_confidence_threshold'"
    ).fetchone()
    if row:
        try:
            return max(0.1, min(0.95, float(row["value"])))
        except ValueError:
            pass
    return 0.35


def pick_staff_for_department(conn: sqlite3.Connection, department_id: int) -> Optional[Dict[str, Any]]:
    """Select the active staff member in the department with the fewest open/in-progress tickets."""
    row = conn.execute(
        """
        SELECT u.id, u.full_name, u.email, u.job_title,
               COUNT(t.id) AS active_load
        FROM users u
        LEFT JOIN tickets t
               ON t.assigned_staff_id = u.id
              AND t.status NOT IN ('Resolved', 'Closed')
        WHERE u.role = 'staff' AND u.department_id = ? AND u.is_active = 1
        GROUP BY u.id
        ORDER BY active_load ASC, u.id ASC
        LIMIT 1
        """,
        (department_id,),
    ).fetchone()
    return dict(row) if row else None


def route_issue(
    conn: sqlite3.Connection,
    title: str = "",
    description: str = "",
    category: str = "",
) -> Dict[str, Any]:
    """Analyze title, description, and category against DB routing rules to pick the best department."""
    combined_raw = f"{title or ''} {description or ''}".strip()
    combined_norm = _normalize(combined_raw)
    combined_tokens = _tokenize(combined_raw)
    cat_norm = _normalize(category)
    threshold = get_confidence_threshold(conn)

    rules = conn.execute(
        """
        SELECT r.*, d.name AS department_name, d.code AS department_code,
               d.short_name AS department_short_name, d.category_group AS dept_category_group
        FROM routing_rules r
        JOIN departments d ON d.id = r.department_id
        WHERE r.is_active = 1 AND d.is_active = 1
        ORDER BY r.is_fallback ASC, r.rule_priority DESC, r.id ASC
        """
    ).fetchall()

    best_match = None
    best_score = 0.0
    fallback_rule = None
    candidates: List[Dict[str, Any]] = []

    for r in rules:
        if r["is_fallback"]:
            if fallback_rule is None:
                fallback_rule = r
            continue

        try:
            keywords = json.loads(r["keywords_json"] or "[]")
        except Exception:
            keywords = []

        matched_keywords: List[str] = []
        raw_points = 0.0
        for kw in keywords:
            kw_norm = _normalize(str(kw))
            if not kw_norm:
                continue
            if " " in kw_norm:
                if kw_norm in combined_norm:
                    matched_keywords.append(kw)
                    raw_points += 3.2
            else:
                if kw_norm in combined_tokens or (len(kw_norm) >= 4 and kw_norm in combined_norm):
                    matched_keywords.append(kw)
                    raw_points += 2.0

        # Direct department name/code mention boost
        dept_name_norm = _normalize(r["department_name"])
        dept_short_norm = _normalize(r["department_short_name"])
        if dept_short_norm and len(dept_short_norm) >= 3 and dept_short_norm in combined_norm:
            raw_points += 2.4
            if dept_short_norm not in matched_keywords:
                matched_keywords.append(r["department_short_name"])
        elif dept_name_norm and dept_name_norm in combined_norm:
            raw_points += 3.0

        # Category alignment bonus
        cat_match = False
        rule_cat_norm = _normalize(r["category"])
        if cat_norm and (cat_norm == rule_cat_norm or cat_norm in rule_cat_norm or rule_cat_norm in cat_norm):
            cat_match = True
            raw_points += 1.4

        if raw_points > 0:
            # Smooth confidence calculation (capped at 0.98)
            priority_factor = 1.0 + (min(max(int(r["rule_priority"] or 50), 1), 100) / 500.0)
            weighted = raw_points * priority_factor
            if matched_keywords:
                confidence = min(0.98, 0.42 + 0.14 * min(len(matched_keywords), 4) + (0.08 if cat_match else 0.0))
                if any(" " in mk for mk in matched_keywords):
                    confidence = min(0.98, confidence + 0.06)
            else:
                # Category match only, no keyword hits
                confidence = 0.32

            entry = {
                "rule": r,
                "score": weighted,
                "confidence": round(confidence, 2),
                "matched_keywords": matched_keywords[:6],
                "cat_match": cat_match,
            }
            candidates.append(entry)
            if weighted > best_score:
                best_score = weighted
                best_match = entry

    candidates.sort(key=lambda x: (x["score"], x["confidence"]), reverse=True)

    # Decide between best rule and fallback
    used_fallback = False
    needs_clarification = False
    if best_match and best_match["confidence"] >= threshold and best_match["matched_keywords"]:
        chosen = best_match["rule"]
        confidence = best_match["confidence"]
        matched_keywords = best_match["matched_keywords"]
        explanation = (
            f"Matched rule '{chosen['name']}' via keywords ({', '.join(matched_keywords)}) "
            f"with {int(confidence * 100)}% confidence."
        )
        recommended_priority = chosen["priority_boost"] or "Medium"
    else:
        used_fallback = True
        needs_clarification = True
        if best_match and best_match["cat_match"]:
            chosen = best_match["rule"]
            confidence = best_match["confidence"]
            matched_keywords = best_match["matched_keywords"]
            explanation = (
                f"Low keyword confidence ({int(confidence * 100)}%); routed to '{chosen['department_name']}' "
                f"based on category alignment. Staff triage recommended."
            )
            recommended_priority = "Medium"
        elif fallback_rule is not None:
            chosen = fallback_rule
            confidence = 0.25
            matched_keywords = []
            explanation = (
                f"Insufficient keyword match for direct routing; applied fallback rule "
                f"'{chosen['name']}' to {chosen['department_name']} for triage."
            )
            recommended_priority = "Medium"
        else:
            # Ultimate DB safety fallback: first active department
            first_dept = conn.execute(
                "SELECT id, name, code, short_name, category_group FROM departments WHERE is_active = 1 ORDER BY id ASC LIMIT 1"
            ).fetchone()
            staff = pick_staff_for_department(conn, first_dept["id"]) if first_dept else None
            return {
                "department_id": first_dept["id"] if first_dept else None,
                "department_name": first_dept["name"] if first_dept else "Unassigned",
                "department_code": first_dept["code"] if first_dept else "",
                "category": category or (first_dept["category_group"] if first_dept else "Administrative Services"),
                "rule_id": None,
                "rule_name": "Default Fallback",
                "confidence": 0.2,
                "matched_keywords": [],
                "recommended_priority": "Medium",
                "used_fallback": True,
                "needs_clarification": True,
                "explanation": "Routed to default university support desk for review.",
                "assigned_staff": staff,
                "alternatives": [],
            }

    staff = pick_staff_for_department(conn, chosen["department_id"])
    alternatives = [
        {
            "department_id": c["rule"]["department_id"],
            "department_name": c["rule"]["department_name"],
            "rule_name": c["rule"]["name"],
            "confidence": c["confidence"],
            "matched_keywords": c["matched_keywords"],
        }
        for c in candidates[1:4]
        if c["rule"]["department_id"] != chosen["department_id"]
    ]

    return {
        "department_id": chosen["department_id"],
        "department_name": chosen["department_name"],
        "department_code": chosen["department_code"],
        "category": chosen["category"] or category or chosen["dept_category_group"],
        "rule_id": chosen["id"],
        "rule_name": chosen["name"],
        "confidence": confidence,
        "matched_keywords": matched_keywords,
        "recommended_priority": recommended_priority,
        "used_fallback": used_fallback,
        "needs_clarification": needs_clarification,
        "explanation": explanation,
        "assigned_staff": staff,
        "alternatives": alternatives,
    }
