"""Grounded Knowledge-Base AI Assistant, Universal Smart Search, and Guided Problem Solver."""
import json
import os
import re
import sqlite3
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional

from .router_engine import route_issue

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
    "do", "does", "did", "will", "would", "could", "should", "can", "may", "might", "must",
    "i", "me", "my", "we", "our", "you", "your", "it", "its", "this", "that", "these", "those",
    "to", "of", "in", "on", "at", "for", "with", "about", "by", "from", "up", "into", "out",
    "and", "or", "but", "if", "not", "no", "so", "as", "how", "what", "when", "where", "why",
    "please", "help", "need", "want", "get", "still", "shows", "show", "issue", "problem",
}

TOKEN_RE = re.compile(r"[a-z0-9]+")


def _stem_lite(word: str) -> str:
    if len(word) > 5 and word.endswith("ing"):
        return word[:-3]
    if len(word) > 4 and word.endswith("ed"):
        return word[:-2]
    if len(word) > 4 and word.endswith("es"):
        return word[:-2]
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def _extract_terms(text: str) -> List[str]:
    raw = TOKEN_RE.findall((text or "").lower())
    terms = []
    for t in raw:
        if t in STOPWORDS or len(t) <= 1:
            continue
        terms.append(_stem_lite(t))
    return terms


def search_knowledge_base(
    conn: sqlite3.Connection,
    query: str,
    category: str = "",
    department_id: Optional[int] = None,
    limit: int = 8,
) -> List[Dict[str, Any]]:
    """Rank published verified KB articles using multi-field natural language relevance scoring."""
    sql = """
        SELECT a.*, d.name AS department_name, d.code AS department_code, d.short_name AS department_short_name
        FROM kb_articles a
        JOIN departments d ON d.id = a.department_id
        WHERE a.is_published = 1
    """
    params: List[Any] = []
    if category:
        sql += " AND a.category = ?"
        params.append(category)
    if department_id:
        sql += " AND a.department_id = ?"
        params.append(department_id)

    articles = [dict(r) for r in conn.execute(sql, params).fetchall()]
    for art in articles:
        try:
            art["tags"] = json.loads(art.get("tags_json") or "[]")
        except Exception:
            art["tags"] = []

    q_clean = (query or "").strip().lower()
    if not q_clean:
        articles.sort(key=lambda x: (x.get("views_count", 0), x.get("helpful_count", 0)), reverse=True)
        return articles[:limit]

    q_terms = _extract_terms(q_clean)
    q_term_set = set(q_terms)
    scored: List[Dict[str, Any]] = []

    for art in articles:
        title_l = art["title"].lower()
        summary_l = art["summary"].lower()
        content_l = art["content"].lower()
        tags_l = " ".join(str(t).lower() for t in art["tags"])
        dept_l = art["department_name"].lower()

        score = 0.0
        # Exact phrase bonuses
        if q_clean in title_l:
            score += 18.0
        elif q_clean in summary_l or q_clean in tags_l:
            score += 11.0
        elif q_clean in content_l:
            score += 6.0

        title_terms = set(_extract_terms(title_l))
        summary_terms = set(_extract_terms(summary_l))
        tag_terms = set(_extract_terms(tags_l))
        content_terms = set(_extract_terms(content_l))
        dept_terms = set(_extract_terms(dept_l))

        matched = set()
        for t in q_term_set:
            if t in title_terms:
                score += 6.0
                matched.add(t)
            if t in tag_terms:
                score += 5.0
                matched.add(t)
            if t in summary_terms:
                score += 3.2
                matched.add(t)
            if t in dept_terms:
                score += 2.5
                matched.add(t)
            if t in content_terms:
                score += 1.6
                matched.add(t)

        # Coverage ratio bonus
        if q_term_set and matched:
            coverage = len(matched) / len(q_term_set)
            score += coverage * 6.0

        # Verified boost
        if score > 0 and art.get("is_verified"):
            score += 0.5

        if score > 0:
            art["relevance_score"] = round(score, 2)
            art["matched_terms"] = sorted(matched)
            scored.append(art)

    scored.sort(key=lambda x: (x["relevance_score"], x.get("helpful_count", 0)), reverse=True)
    return scored[:limit]


def smart_search(conn: sqlite3.Connection, query: str) -> Dict[str, Any]:
    """Universal Smart Search combining KB retrieval, verified summary, and intelligent department routing."""
    q = (query or "").strip()
    articles = search_knowledge_base(conn, q, limit=6)
    routing = route_issue(conn, title=q, description=q)

    verified_answer = None
    if articles and articles[0].get("relevance_score", 0) >= 6.0:
        top = articles[0]
        verified_answer = {
            "article_id": top["id"],
            "slug": top["slug"],
            "title": top["title"],
            "summary": top["summary"],
            "steps": [line.strip() for line in top["content"].splitlines() if line.strip()],
            "source_ref": top["source_ref"],
            "department_name": top["department_name"],
            "category": top["category"],
            "is_verified": bool(top["is_verified"]),
        }

    # Suggest distinct categories from matches + router
    suggested_categories = []
    if routing.get("category"):
        suggested_categories.append(routing["category"])
    for a in articles:
        if a["category"] not in suggested_categories:
            suggested_categories.append(a["category"])

    return {
        "query": q,
        "verified_answer": verified_answer,
        "articles": articles,
        "suggested_categories": suggested_categories[:4],
        "routing": routing,
        "can_escalate": True,
        "prefill_ticket": {
            "title": q[:110] if q else "Student Support Request",
            "description": f"I searched UniCare for: \"{q}\" and need further assistance from the department.",
            "category": routing.get("category") or "Administrative Services",
            "department_id": routing.get("department_id"),
            "priority": routing.get("recommended_priority") or "Medium",
        },
    }


def get_ai_provider_status() -> Dict[str, Any]:
    if os.environ.get("GEMINI_API_KEY"):
        return {
            "mode": "gemini_api_grounded",
            "label": "Google Gemini API (KB-Grounded)",
            "external_configured": True,
        }
    if os.environ.get("OPENAI_API_KEY"):
        return {
            "mode": "openai_api_grounded",
            "label": "OpenAI API (KB-Grounded)",
            "external_configured": True,
        }
    return {
        "mode": "verified_kb_grounded",
        "label": "Verified Knowledge-Base Grounded Engine (Local Fallback)",
        "external_configured": False,
    }


def _call_external_llm(prompt: str, context_block: str, history: List[Dict[str, str]]) -> Optional[str]:
    """Optionally call Gemini or OpenAI if an API key is configured; returns None on unavailability."""
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-2.0-flash:generateContent?key={gemini_key}"
            )
            system_text = (
                "You are UniCare AI, the official AI Support Assistant for a university student support portal. "
                "Answer ONLY using the verified university knowledge base excerpts provided below. "
                "Do NOT invent university policies, fees, dates, or procedures. "
                "Be concise, warm, structured with numbered steps when helpful, and if the verified excerpts do not "
                "fully resolve the student's issue, clearly say so and ask if they would like to create a support request.\n\n"
                f"VERIFIED UNIVERSITY KNOWLEDGE BASE:\n{context_block}"
            )
            hist_text = "\n".join(
                f"{m['sender'].upper()}: {m['content']}" for m in history[-6:]
            )
            full_prompt = f"{system_text}\n\nRECENT CONVERSATION:\n{hist_text}\n\nSTUDENT QUESTION:\n{prompt}"
            body = json.dumps({
                "contents": [{"parts": [{"text": full_prompt}]}],
                "generationConfig": {"temperature": 0.2, "maxOutputTokens": 450},
            }).encode("utf-8")
            req = urllib.request.Request(
                url, data=body, headers={"Content-Type": "application/json"}, method="POST"
            )
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception:
            return None

    openai_key = os.environ.get("OPENAI_API_KEY")
    if openai_key:
        try:
            messages = [
                {
                    "role": "system",
                    "content": (
                        "You are UniCare AI, an official university student support assistant. "
                        "Use ONLY the verified university knowledge base provided. Never invent fees, deadlines, or policies. "
                        "Use clear numbered steps when giving instructions, and offer to create a support ticket when appropriate.\n\n"
                        f"VERIFIED KNOWLEDGE BASE:\n{context_block}"
                    ),
                }
            ]
            for m in history[-6:]:
                messages.append({
                    "role": "user" if m["sender"] == "user" else "assistant",
                    "content": m["content"],
                })
            messages.append({"role": "user", "content": prompt})
            body = json.dumps({
                "model": os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
                "messages": messages,
                "temperature": 0.2,
                "max_tokens": 450,
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://api.openai.com/v1/chat/completions",
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {openai_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"].strip()
        except Exception:
            return None

    return None


def generate_ai_reply(
    conn: sqlite3.Connection,
    user_message: str,
    history: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Generate a knowledge-base-grounded AI response with source citations and routing metadata."""
    history = history or []
    msg = (user_message or "").strip()
    msg_lower = msg.lower()

    # Handle polite greetings / thanks cleanly while staying helpful
    greeting_words = {"hi", "hello", "hey", "good morning", "good afternoon", "good evening"}
    if msg_lower.strip("!.? ") in greeting_words:
        return {
            "content": (
                "Hello! I'm your UniCare AI Support Assistant. I can help you with verified university guidance on:\n\n"
                "1. Tuition fee payments, receipts & scholarships\n"
                "2. Student portal login, Wi-Fi & IT issues\n"
                "3. Hall tickets, semester results & attendance\n"
                "4. Bonafide certificates, ID cards & hostel accommodation\n\n"
                "What can I help you resolve today?"
            ),
            "sources": [],
            "suggested_department_id": None,
            "suggested_department_name": "",
            "suggested_category": "",
            "can_escalate": False,
            "provider_mode": get_ai_provider_status()["mode"],
        }

    if msg_lower.strip("!.? ") in {"thanks", "thank you", "thx", "resolved", "that helped"}:
        return {
            "content": "You're very welcome! I'm glad I could help. Feel free to ask anytime if another campus question comes up.",
            "sources": [],
            "suggested_department_id": None,
            "suggested_department_name": "",
            "suggested_category": "",
            "can_escalate": False,
            "provider_mode": get_ai_provider_status()["mode"],
        }

    # Combine recent user context for follow-up understanding
    recent_user_msgs = [m["content"] for m in history[-4:] if m.get("sender") == "user"]
    context_query = msg
    if len(msg.split()) <= 5 and recent_user_msgs:
        context_query = f"{recent_user_msgs[-1]} {msg}"

    articles = search_knowledge_base(conn, context_query, limit=3)
    routing = route_issue(conn, title=msg, description=context_query)

    strong_matches = [a for a in articles if a.get("relevance_score", 0) >= 6.5]
    context_block = "\n\n".join(
        f"[{a['title']} | Source: {a['source_ref']} | Dept: {a['department_name']}]\n{a['content']}"
        for a in strong_matches
    ) or "No exact verified knowledge-base article matched this query."

    sources = [
        {
            "id": a["id"],
            "slug": a["slug"],
            "title": a["title"],
            "source_ref": a["source_ref"],
            "department_name": a["department_name"],
        }
        for a in strong_matches[:2]
    ]

    # Try external LLM if configured
    llm_reply = _call_external_llm(msg, context_block, history)
    if llm_reply:
        return {
            "content": llm_reply,
            "sources": sources,
            "suggested_department_id": routing.get("department_id"),
            "suggested_department_name": routing.get("department_name", ""),
            "suggested_category": routing.get("category", ""),
            "can_escalate": True,
            "provider_mode": get_ai_provider_status()["mode"],
            "routing": routing,
        }

    # Grounded Local Synthesis (strictly verified KB — never invents university policies)
    if strong_matches:
        primary = strong_matches[0]
        dept_name = primary["department_name"]
        steps_text = primary["content"].strip()

        extra_note = ""
        if len(strong_matches) > 1 and strong_matches[1].get("relevance_score", 0) >= 9.0:
            extra_note = f"\n\nRelated verified guidance: **{strong_matches[1]['title']}** — {strong_matches[1]['summary']}"

        reply_text = (
            f"Based on verified university guidance for **{primary['title']}**, please follow these steps:\n\n"
            f"{steps_text}"
            f"{extra_note}\n\n"
            f"If the issue still isn't resolved, I can create a support request directly with **{dept_name}** for you. "
            f"Would you like me to create a support request?"
        )
        return {
            "content": reply_text,
            "sources": sources,
            "suggested_department_id": primary["department_id"],
            "suggested_department_name": dept_name,
            "suggested_category": primary["category"],
            "can_escalate": True,
            "provider_mode": "verified_kb_grounded",
            "routing": routing,
        }

    # Honest limitation when no verified KB article matches
    dept_name = routing.get("department_name") or "Registrar & Administrative Services"
    if routing.get("used_fallback"):
        reply_text = (
            "I couldn't find an exact verified university policy or Knowledge Base guide answering this specific question, "
            "and I never guess official university procedures or deadlines.\n\n"
            f"To make sure you receive accurate help, I recommend creating a support ticket — UniCare will route it to "
            f"**{dept_name}** for triage and direct staff assistance.\n\n"
            "Would you like me to create a support request with your question prefilled?"
        )
    else:
        reply_text = (
            "I don't have a specific verified Knowledge Base article for that exact case, so I won't guess official university rules.\n\n"
            f"However, based on your description, the right team to handle this is **{dept_name}** "
            f"(matched via {routing.get('rule_name')}).\n\n"
            "Would you like me to open a prefilled support request directly with them?"
        )

    return {
        "content": reply_text,
        "sources": [],
        "suggested_department_id": routing.get("department_id"),
        "suggested_department_name": dept_name,
        "suggested_category": routing.get("category") or "Administrative Services",
        "can_escalate": True,
        "provider_mode": "verified_kb_grounded",
        "routing": routing,
    }


GUIDED_FLOWS = [
    {
        "id": "fee_pending",
        "category": "Financial Aid",
        "department_code": "FIN",
        "title": "Fee Payment Deducted But Portal Shows Pending",
        "symptoms": ["Money debited from bank/UPI", "Portal still says Pending", "Duplicate payment or failed receipt"],
        "keywords": ["fee", "payment", "pending", "deducted", "receipt", "tuition", "refund"],
        "steps": [
            {"title": "Check Payment Settlement Window", "detail": "Verify whether 24 business hours have passed since the payment was debited. Bank UPI/NEFT batches sync automatically within 24 hours."},
            {"title": "Locate Your UTR / Transaction ID", "detail": "Open your banking app or email receipt and note the 12-digit UTR or Gateway Transaction Reference ID."},
            {"title": "Run Portal Status Verification", "detail": "Go to Finance > Payment History in the Student Portal and click 'Verify Payment Status' without making a second payment."},
            {"title": "Check Receipt Generation", "detail": "If status switched to Paid, refresh the page and click 'Download Official PDF Receipt'."},
        ],
        "alternatives": [
            "If your bank reversed the debit automatically, wait 3-5 working days for the refund before retrying payment.",
            "For scholarship fee credits not reflected in tuition dues, confirm approval status with Scholarships & Financial Aid.",
        ],
        "kb_slugs": ["fee-payment-pending-after-deduction", "download-fee-receipt"],
    },
    {
        "id": "portal_login",
        "category": "IT & Technical Support",
        "department_code": "IT",
        "title": "Cannot Log In to Student Portal / LMS / Wi-Fi",
        "symptoms": ["Invalid password error", "Account locked", "LMS or Wi-Fi rejects new password"],
        "keywords": ["login", "password", "locked", "portal", "lms", "wifi", "email", "otp"],
        "steps": [
            {"title": "Confirm University Email Format", "detail": "Ensure you are signing in with your official @unicare.edu address rather than a personal email, with Caps Lock turned off."},
            {"title": "Clear Cache or Test Incognito", "detail": "Open a private/incognito browser window to rule out expired SSO cookies or cached credentials."},
            {"title": "Wait Out Lockout or Reset Password", "detail": "If locked after failed tries, wait 15 minutes or complete OTP password reset on id.unicare.edu."},
            {"title": "Reconnect Wi-Fi / Re-sync LMS", "detail": "For Wi-Fi issues after a password change, click 'Forget Network' on UniCare-Secure and sign in again."},
        ],
        "alternatives": [
            "Try signing into University Webmail first to verify whether the issue is global SSO or specific to Moodle LMS.",
        ],
        "kb_slugs": ["cannot-login-student-account", "campus-wifi-eduroam-setup"],
    },
    {
        "id": "exam_hall_ticket",
        "category": "Academic Support",
        "department_code": "EXAM",
        "title": "Hall Ticket Blocked or Semester Results Unavailable",
        "symptoms": ["Cannot download hall ticket", "Missing elective on admit card", "Results withheld or grade discrepancy"],
        "keywords": ["hall ticket", "exam", "result", "marks", "grade", "admit card", "attendance", "revaluation"],
        "steps": [
            {"title": "Check Attendance Eligibility", "detail": "Verify you meet the 75% attendance minimum across all registered subjects for the current term."},
            {"title": "Complete Mandatory Course Feedback", "detail": "Ensure all end-of-term faculty feedback forms are submitted — incomplete forms temporarily hide results."},
            {"title": "Verify Fee & Library Clearances", "detail": "Check your student dashboard for any active tuition or library holds blocking hall ticket generation."},
            {"title": "Inspect Registered Subject Codes", "detail": "Cross-check your Course Registration receipt against the subjects printed on your hall ticket."},
        ],
        "alternatives": [
            "If attendance is between 65% and 74% due to illness, submit a medical condonation ticket with Academic Affairs.",
        ],
        "kb_slugs": ["download-hall-ticket", "download-semester-results", "attendance-shortage-medical-leave"],
    },
    {
        "id": "bonafide_docs",
        "category": "Administrative Services",
        "department_code": "ADMIN_SVC",
        "title": "Bonafide Certificate, ID Card or Official Transcripts",
        "symptoms": ["Need Bonafide certificate", "Lost student ID card", "Need official transcript or name correction"],
        "keywords": ["bonafide", "certificate", "id card", "transcript", "migration", "registrar", "document"],
        "steps": [
            {"title": "Verify Active Enrollment Status", "detail": "Confirm your current semester registration is active and your profile name matches your government ID."},
            {"title": "Prepare Supporting Details", "detail": "Note the exact recipient/purpose (e.g., Bank Account, Passport, Internship, Education Loan) and your Student ID."},
            {"title": "Check Standard Processing Window", "detail": "Digital Bonafide certificates take 2 working days; duplicate ID cards require 3 working days after fee receipt upload."},
        ],
        "alternatives": [
            "For an Internship NOC addressed to a company, route your request to Career Services & Placements instead of Registrar.",
        ],
        "kb_slugs": ["apply-bonafide-certificate", "duplicate-student-id-card", "internship-noc-placement-portal"],
    },
    {
        "id": "hostel_facilities",
        "category": "Hostel & Campus Facilities",
        "department_code": "HOSTEL",
        "title": "Hostel Room Maintenance, Allotment or Bus Pass",
        "symptoms": ["Room repair needed", "Hostel allotment or mess card", "University bus pass or shuttle issue"],
        "keywords": ["hostel", "room", "mess", "maintenance", "warden", "accommodation", "bus", "shuttle", "transport"],
        "steps": [
            {"title": "Identify Location Details", "detail": "Note your exact Hostel Block, Floor, and Room Number (or Bus Route Number for transport queries)."},
            {"title": "Check Emergency vs Routine Priority", "detail": "Water leaks, electrical hazards, or lockouts should be flagged High priority and also reported to the Floor Warden desk."},
            {"title": "Verify Active Resident / Bus Pass Payment", "detail": "Ensure your semester hostel/transport fee receipt is settled for mess card or digital QR bus pass activation."},
        ],
        "alternatives": [
            "For campus classroom equipment or shuttle routes outside hostel premises, Campus Facilities & Transport handles the ticket.",
        ],
        "kb_slugs": ["hostel-accommodation-and-maintenance", "campus-bus-pass-transport"],
    },
    {
        "id": "student_wellbeing",
        "category": "Student Wellbeing",
        "department_code": "WELL",
        "title": "Confidential Counselling & Student Wellbeing Support",
        "symptoms": ["Exam stress or anxiety", "Need confidential 1-on-1 counselling", "Medical or accessibility accommodation"],
        "keywords": ["counselling", "stress", "anxiety", "mental health", "wellbeing", "medical", "support"],
        "steps": [
            {"title": "Choose Preferred Appointment Mode", "detail": "Decide whether you prefer an in-person session at the North Lawn Wellness Centre or a private video call."},
            {"title": "Note Your Available Time Slots", "detail": "Counsellors are available Monday–Saturday, 9 AM to 6 PM, with urgent same-day slots reserved for high-stress needs."},
            {"title": "Confidentiality Assurance", "detail": "All Wellbeing requests are strictly private and visible only to certified Student Wellbeing staff — never shared with academic faculty."},
        ],
        "alternatives": [
            "You can also walk directly into the Wellness Centre (North Lawn) or email wellbeing@unicare.edu for immediate help.",
        ],
        "kb_slugs": ["student-counselling-wellbeing"],
    },
]


def get_guided_catalog(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    depts = {
        r["code"]: dict(r)
        for r in conn.execute("SELECT id, code, name, short_name FROM departments").fetchall()
    }
    catalog = []
    for flow in GUIDED_FLOWS:
        d = depts.get(flow["department_code"], {})
        catalog.append({
            **flow,
            "department_id": d.get("id"),
            "department_name": d.get("name", ""),
        })
    return catalog


def diagnose_guided_issue(
    conn: sqlite3.Connection,
    category: str = "",
    description: str = "",
    flow_id: str = "",
) -> Dict[str, Any]:
    """Identify the best guided resolution flow and attach live related KB articles and routing."""
    catalog = get_guided_catalog(conn)
    selected = None

    if flow_id:
        selected = next((f for f in catalog if f["id"] == flow_id), None)

    if not selected:
        desc_l = (description or "").lower()
        cat_l = (category or "").lower()
        best_score = -1
        for f in catalog:
            score = 0
            if cat_l and f["category"].lower() == cat_l:
                score += 4
            for kw in f["keywords"]:
                if kw in desc_l:
                    score += 3
            if score > best_score:
                best_score = score
                selected = f

    if not selected:
        selected = catalog[0]

    routing = route_issue(
        conn,
        title=selected["title"],
        description=description or selected["title"],
        category=category or selected["category"],
    )

    related_articles = []
    if selected.get("kb_slugs"):
        placeholders = ",".join("?" for _ in selected["kb_slugs"])
        rows = conn.execute(
            f"""
            SELECT a.id, a.slug, a.title, a.summary, a.source_ref, a.category, d.name AS department_name
            FROM kb_articles a
            JOIN departments d ON d.id = a.department_id
            WHERE a.is_published = 1 AND a.slug IN ({placeholders})
            """,
            selected["kb_slugs"],
        ).fetchall()
        related_articles = [dict(r) for r in rows]

    return {
        "flow": selected,
        "related_articles": related_articles,
        "routing": routing,
        "prefill_ticket": {
            "title": (description[:90].strip() if description and len(description.strip()) > 8 else selected["title"]),
            "description": (
                f"Guided Problem Solver Escalation ({selected['title']})\n\n"
                f"Student issue details: {description or 'Issue remains unresolved after completing guided troubleshooting steps.'}"
            ),
            "category": selected["category"],
            "department_id": routing.get("department_id") or selected.get("department_id"),
            "priority": routing.get("recommended_priority") or "Medium",
        },
    }
