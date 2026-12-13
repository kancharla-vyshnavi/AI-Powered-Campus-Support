"""REST API router with strict RBAC, SQLite persistence, and audit logging."""
import base64
import csv
import io
import json
import mimetypes
import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from http.cookies import SimpleCookie
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs

from .ai_engine import (
    SUPPORTED_VOICE_LANGUAGES,
    analyze_screenshot_with_gemini,
    diagnose_guided_issue,
    generate_ai_reply,
    get_ai_provider_status,
    get_guided_catalog,
    search_knowledge_base,
    smart_search,
    transcribe_voice_with_gemini,
)
from .config import (
    MAX_UPLOAD_BYTES,
    SESSION_COOKIE_NAME,
    TICKET_PRIORITIES,
    TICKET_STATUSES,
    UPLOAD_DIR,
)
from .database import (
    create_notification,
    db_session,
    log_audit,
    next_ticket_code,
    rows_to_dicts,
)
from .router_engine import pick_staff_for_department, route_issue
from .security import (
    create_signed_token,
    hash_password,
    hash_token,
    is_valid_email,
    make_initials,
    sanitize_filename,
    utc_now_iso,
    validate_password_strength,
    verify_password,
    verify_signed_token,
)


class APIError(Exception):
    def __init__(self, status: int, message: str, code: str = "ERROR"):
        super().__init__(message)
        self.status = status
        self.message = message
        self.code = code


def _sanitize_user(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "initials": row["initials"],
        "role": row["role"],
        "department_id": row.get("department_id"),
        "department_name": row.get("department_name") or "",
        "department_short_name": row.get("department_short_name") or "",
        "department_code": row.get("department_code") or "",
        "student_id": row.get("student_id") or "",
        "course": row.get("course") or "",
        "academic_department": row.get("academic_department") or "",
        "semester": row.get("semester") or "",
        "phone": row.get("phone") or "",
        "job_title": row.get("job_title") or "",
        "avatar_color": row.get("avatar_color") or "#7C5CFA",
        "is_active": bool(row.get("is_active", 1)),
        "notify_email": bool(row.get("notify_email", 1)),
        "notify_inapp": bool(row.get("notify_inapp", 1)),
        "created_at": row.get("created_at") or "",
    }


def _get_user_by_id(conn: sqlite3.Connection, user_id: int) -> Optional[Dict[str, Any]]:
    row = conn.execute(
        """
        SELECT u.*, d.name AS department_name, d.short_name AS department_short_name, d.code AS department_code
        FROM users u
        LEFT JOIN departments d ON d.id = u.department_id
        WHERE u.id = ?
        """,
        (user_id,),
    ).fetchone()
    return _sanitize_user(dict(row)) if row else None


def authenticate_request(conn: sqlite3.Connection, headers: Dict[str, str]) -> Optional[Dict[str, Any]]:
    """Extract and verify session token from HttpOnly cookie or Authorization header."""
    token = None
    cookie_header = headers.get("Cookie") or headers.get("cookie") or ""
    if cookie_header:
        c = SimpleCookie()
        try:
            c.load(cookie_header)
            if SESSION_COOKIE_NAME in c:
                token = c[SESSION_COOKIE_NAME].value
        except Exception:
            pass
    if not token:
        auth_h = headers.get("Authorization") or headers.get("authorization") or ""
        if auth_h.startswith("Bearer "):
            token = auth_h[7:].strip()
    if not token:
        return None

    payload = verify_signed_token(token)
    if not payload:
        return None

    th = hash_token(token)
    sess = conn.execute(
        "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
        (th,),
    ).fetchone()
    if not sess:
        return None
    if sess["expires_at"] < utc_now_iso():
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (th,))
        return None

    user = _get_user_by_id(conn, sess["user_id"])
    if not user or not user["is_active"]:
        return None
    user["_token_hash"] = th
    return user


def _require_auth(user: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    if not user:
        raise APIError(401, "Authentication required. Please sign in to UniCare.", "UNAUTHENTICATED")
    return user


def _require_role(
    conn: sqlite3.Connection,
    user: Optional[Dict[str, Any]],
    allowed_roles: Tuple[str, ...],
    ip: str = "",
    resource: str = "",
) -> Dict[str, Any]:
    u = _require_auth(user)
    if u["role"] not in allowed_roles:
        log_audit(
            conn,
            u["id"],
            u["full_name"],
            u["role"],
            "UNAUTHORIZED_ACCESS",
            "route",
            resource,
            {"allowed_roles": list(allowed_roles)},
            ip,
        )
        conn.commit()
        raise APIError(
            403,
            f"Access denied. This section requires {', '.join(allowed_roles)} privileges.",
            "FORBIDDEN",
        )
    return u


def _save_attachment(
    conn: sqlite3.Connection,
    ticket_id: int,
    user_id: int,
    attachment_obj: Dict[str, Any],
) -> Dict[str, Any]:
    filename = attachment_obj.get("filename") or "attachment.txt"
    b64_data = attachment_obj.get("content_base64") or ""
    if not b64_data:
        raise APIError(400, "Attachment content is empty.")
    if "," in b64_data and b64_data.startswith("data:"):
        b64_data = b64_data.split(",", 1)[1]
    try:
        raw_bytes = base64.b64decode(b64_data, validate=True)
    except Exception:
        raise APIError(400, "Invalid base64 attachment payload.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise APIError(400, "Attachment exceeds the 5 MB file size limit.")
    try:
        safe_orig, ext = sanitize_filename(filename)
    except ValueError as e:
        raise APIError(400, str(e))

    stored_name = f"t{ticket_id}_{secrets.token_hex(8)}{ext}"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / stored_name).write_bytes(raw_bytes)
    mime = mimetypes.guess_type(safe_orig)[0] or "application/octet-stream"
    now = utc_now_iso()
    cur = conn.execute(
        """
        INSERT INTO ticket_attachments (ticket_id, uploaded_by_id, original_name, stored_name, mime_type, size_bytes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (ticket_id, user_id, safe_orig, stored_name, mime, len(raw_bytes), now),
    )
    return {
        "id": cur.lastrowid,
        "original_name": safe_orig,
        "mime_type": mime,
        "size_bytes": len(raw_bytes),
        "created_at": now,
    }


def _is_lead_staff_coordinator(user: Dict[str, Any]) -> bool:
    return user.get("role") == "staff" and str(user.get("email") or "").lower() == "staff@unicare.edu"


def _can_access_ticket(user: Dict[str, Any], ticket: Dict[str, Any]) -> bool:
    if user["role"] == "admin":
        return True
    if user["role"] == "student":
        return int(ticket["student_id"]) == int(user["id"])
    if user["role"] == "staff":
        if _is_lead_staff_coordinator(user):
            return True
        return ticket.get("department_id") is not None and int(ticket["department_id"]) == int(user["department_id"] or -1)
    return False


def _fetch_ticket_detail(conn: sqlite3.Connection, ticket_id: int, viewer_role: str) -> Optional[Dict[str, Any]]:
    row = conn.execute(
        """
        SELECT t.*,
               d.name AS department_name, d.code AS department_code, d.short_name AS department_short_name, d.contact_email AS department_email,
               s.full_name AS student_name, s.email AS student_email, s.student_id AS student_roll,
               s.course AS student_course, s.semester AS student_semester, s.initials AS student_initials,
               st.full_name AS assigned_staff_name, st.email AS assigned_staff_email, st.job_title AS assigned_staff_title,
               rr.name AS routing_rule_name
        FROM tickets t
        JOIN departments d ON d.id = t.department_id
        JOIN users s ON s.id = t.student_id
        LEFT JOIN users st ON st.id = t.assigned_staff_id
        LEFT JOIN routing_rules rr ON rr.id = t.routing_rule_id
        WHERE t.id = ?
        """,
        (ticket_id,),
    ).fetchone()
    if not row:
        return None
    ticket = dict(row)

    hist_rows = conn.execute(
        """
        SELECT h.*, u.full_name AS changed_by_name, u.role AS changed_by_role
        FROM ticket_status_history h
        LEFT JOIN users u ON u.id = h.changed_by_id
        WHERE h.ticket_id = ?
        ORDER BY h.id ASC
        """,
        (ticket_id,),
    ).fetchall()
    ticket["status_history"] = rows_to_dicts(hist_rows)

    assign_rows = conn.execute(
        """
        SELECT a.*,
               fd.name AS from_department_name, td.name AS to_department_name,
               st.full_name AS assigned_staff_name,
               ab.full_name AS assigned_by_name,
               rr.name AS routing_rule_name
        FROM ticket_assignments a
        LEFT JOIN departments fd ON fd.id = a.from_department_id
        JOIN departments td ON td.id = a.to_department_id
        LEFT JOIN users st ON st.id = a.assigned_staff_id
        LEFT JOIN users ab ON ab.id = a.assigned_by_id
        LEFT JOIN routing_rules rr ON rr.id = a.routing_rule_id
        WHERE a.ticket_id = ?
        ORDER BY a.id ASC
        """,
        (ticket_id,),
    ).fetchall()
    ticket["routing_history"] = rows_to_dicts(assign_rows)

    resp_sql = """
        SELECT r.*, u.full_name AS author_name, u.role AS author_role, u.initials AS author_initials, u.job_title AS author_title
        FROM ticket_responses r
        JOIN users u ON u.id = r.author_id
        WHERE r.ticket_id = ?
    """
    if viewer_role == "student":
        resp_sql += " AND r.is_internal = 0"
    resp_sql += " ORDER BY r.id ASC"
    ticket["responses"] = rows_to_dicts(conn.execute(resp_sql, (ticket_id,)).fetchall())

    att_rows = conn.execute(
        """
        SELECT a.id, a.original_name, a.mime_type, a.size_bytes, a.created_at, u.full_name AS uploaded_by_name
        FROM ticket_attachments a
        JOIN users u ON u.id = a.uploaded_by_id
        WHERE a.ticket_id = ?
        ORDER BY a.id ASC
        """,
        (ticket_id,),
    ).fetchall()
    ticket["attachments"] = rows_to_dicts(att_rows)
    return ticket


def _date_cutoff(days_param: str) -> Optional[str]:
    if not days_param or days_param == "all":
        return None
    try:
        d = int(days_param)
        if d <= 0:
            return None
        return (datetime.now(timezone.utc) - timedelta(days=d)).strftime("%Y-%m-%d %H:%M:%S")
    except ValueError:
        return None


def dispatch_api(
    method: str,
    path: str,
    query_string: str,
    headers: Dict[str, str],
    body_bytes: bytes,
    client_ip: str = "",
) -> Tuple[int, Dict[str, str], bytes]:
    """Main API dispatcher returning (status_code, extra_headers, response_bytes)."""
    qs = {k: v[0] for k, v in parse_qs(query_string, keep_blank_values=True).items()}
    data: Dict[str, Any] = {}
    if body_bytes:
        try:
            parsed = json.loads(body_bytes.decode("utf-8"))
            if isinstance(parsed, dict):
                data = parsed
        except Exception:
            return _json_resp(400, {"error": "Invalid JSON request body."})

    resp_headers: Dict[str, str] = {}

    try:
        with db_session() as conn:
            user = authenticate_request(conn, headers)

            # ==================== AUTH ====================
            if method == "POST" and path == "/api/auth/login":
                email = (data.get("email") or "").strip().lower()
                password = data.get("password") or ""
                if not is_valid_email(email):
                    raise APIError(400, "Please enter a valid university email address.", "INVALID_EMAIL")
                if not password:
                    raise APIError(400, "Please enter your password.", "MISSING_PASSWORD")

                row = conn.execute(
                    """
                    SELECT u.*, d.name AS department_name, d.short_name AS department_short_name, d.code AS department_code
                    FROM users u
                    LEFT JOIN departments d ON d.id = u.department_id
                    WHERE LOWER(u.email) = ?
                    """,
                    (email,),
                ).fetchone()
                if not row or not verify_password(password, row["password_hash"]):
                    log_audit(conn, None, email, "anonymous", "LOGIN_FAILED", "user", email, {"reason": "invalid_credentials"}, client_ip)
                    conn.commit()
                    raise APIError(401, "Invalid university email or password. Please check your credentials and try again.", "INVALID_CREDENTIALS")
                if not row["is_active"]:
                    log_audit(conn, row["id"], row["full_name"], row["role"], "LOGIN_BLOCKED", "user", row["id"], {"reason": "inactive"}, client_ip)
                    conn.commit()
                    raise APIError(403, "Your UniCare account is currently deactivated. Please contact the Administrator.", "ACCOUNT_INACTIVE")

                token, expires_at = create_signed_token(row["id"], row["role"])
                conn.execute(
                    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
                    (hash_token(token), row["id"], expires_at, utc_now_iso()),
                )
                sanitized = _sanitize_user(dict(row))
                log_audit(conn, sanitized["id"], sanitized["full_name"], sanitized["role"], "LOGIN_SUCCESS", "user", sanitized["id"], {"email": email}, client_ip)

                resp_headers["Set-Cookie"] = (
                    f"{SESSION_COOKIE_NAME}={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={72 * 3600}"
                )
                return _json_resp(200, {"user": sanitized, "token": token}, resp_headers)

            if method == "POST" and path == "/api/auth/logout":
                if user and user.get("_token_hash"):
                    conn.execute("DELETE FROM sessions WHERE token_hash = ?", (user["_token_hash"],))
                    log_audit(conn, user["id"], user["full_name"], user["role"], "LOGOUT", "user", user["id"], {}, client_ip)
                resp_headers["Set-Cookie"] = f"{SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
                return _json_resp(200, {"ok": True}, resp_headers)

            if method == "GET" and path == "/api/auth/me":
                if not user:
                    return _json_resp(200, {"authenticated": False, "user": None})
                unread = conn.execute(
                    "SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0",
                    (user["id"],),
                ).fetchone()["c"]
                clean_u = {k: v for k, v in user.items() if not k.startswith("_")}
                return _json_resp(200, {"authenticated": True, "user": clean_u, "unread_notifications": unread})

            # ==================== PROFILE & SETTINGS ====================
            if method == "PUT" and path == "/api/profile":
                u = _require_auth(user)
                full_name = (data.get("full_name") or u["full_name"]).strip()
                if len(full_name) < 2:
                    raise APIError(400, "Full name must be at least 2 characters.")
                phone = (data.get("phone") if "phone" in data else u["phone"]).strip()[:30]
                course = (data.get("course") if "course" in data else u["course"]).strip()[:100]
                semester = (data.get("semester") if "semester" in data else u["semester"]).strip()[:40]
                notify_email = 1 if data.get("notify_email", u["notify_email"]) else 0
                notify_inapp = 1 if data.get("notify_inapp", u["notify_inapp"]) else 0
                initials = "AD" if u["role"] == "admin" else make_initials(full_name)
                conn.execute(
                    """
                    UPDATE users
                    SET full_name = ?, initials = ?, phone = ?, course = ?, semester = ?, notify_email = ?, notify_inapp = ?
                    WHERE id = ?
                    """,
                    (full_name, initials, phone, course, semester, notify_email, notify_inapp, u["id"]),
                )
                log_audit(conn, u["id"], full_name, u["role"], "PROFILE_UPDATED", "user", u["id"], {}, client_ip)
                return _json_resp(200, {"user": _get_user_by_id(conn, u["id"])})

            if method == "POST" and path == "/api/profile/password":
                u = _require_auth(user)
                current_pw = data.get("current_password") or ""
                new_pw = data.get("new_password") or ""
                row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (u["id"],)).fetchone()
                if not row or not verify_password(current_pw, row["password_hash"]):
                    raise APIError(400, "Current password is incorrect.")
                err = validate_password_strength(new_pw)
                if err:
                    raise APIError(400, err)
                conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(new_pw), u["id"]))
                log_audit(conn, u["id"], u["full_name"], u["role"], "PASSWORD_CHANGED", "user", u["id"], {}, client_ip)
                return _json_resp(200, {"ok": True, "message": "Password updated successfully."})

            # ==================== DEPARTMENTS (ALL 12) ====================
            if method == "GET" and path == "/api/departments":
                _require_auth(user)
                rows = conn.execute(
                    """
                    SELECT d.*,
                           (SELECT COUNT(*) FROM users u WHERE u.department_id = d.id AND u.role = 'staff' AND u.is_active = 1) AS staff_count,
                           (SELECT COUNT(*) FROM tickets t WHERE t.department_id = d.id) AS total_tickets,
                           (SELECT COUNT(*) FROM tickets t WHERE t.department_id = d.id AND t.status IN ('Open','Assigned','Acknowledged','In Progress','Additional Info Requested')) AS open_tickets,
                           (SELECT COUNT(*) FROM tickets t WHERE t.department_id = d.id AND t.status IN ('Resolved','Closed')) AS resolved_tickets,
                           (SELECT COUNT(*) FROM routing_rules r WHERE r.department_id = d.id AND r.is_active = 1) AS rules_count
                    FROM departments d
                    ORDER BY d.id ASC
                    """
                ).fetchall()
                return _json_resp(200, {"departments": rows_to_dicts(rows)})

            m = re.match(r"^/api/departments/(\d+)$", path)
            if method == "GET" and m:
                u = _require_auth(user)
                did = int(m.group(1))
                dept = conn.execute("SELECT * FROM departments WHERE id = ?", (did,)).fetchone()
                if not dept:
                    raise APIError(404, "Department not found.")
                staff_rows = conn.execute(
                    "SELECT id, full_name, email, job_title, phone, initials, is_active FROM users WHERE department_id = ? AND role = 'staff' ORDER BY id ASC",
                    (did,),
                ).fetchall()
                rule_rows = conn.execute(
                    "SELECT * FROM routing_rules WHERE department_id = ? ORDER BY rule_priority DESC",
                    (did,),
                ).fetchall()
                rules = []
                for rr in rule_rows:
                    d_rr = dict(rr)
                    d_rr["keywords"] = json.loads(d_rr.get("keywords_json") or "[]")
                    rules.append(d_rr)

                tickets_list = []
                if u["role"] == "admin" or (u["role"] == "staff" and int(u["department_id"] or -1) == did):
                    t_rows = conn.execute(
                        """
                        SELECT t.id, t.ticket_code, t.title, t.priority, t.status, t.created_at, t.updated_at,
                               s.full_name AS student_name, st.full_name AS assigned_staff_name
                        FROM tickets t
                        JOIN users s ON s.id = t.student_id
                        LEFT JOIN users st ON st.id = t.assigned_staff_id
                        WHERE t.department_id = ?
                        ORDER BY t.updated_at DESC
                        LIMIT 50
                        """,
                        (did,),
                    ).fetchall()
                    tickets_list = rows_to_dicts(t_rows)

                stats = conn.execute(
                    """
                    SELECT COUNT(*) AS total,
                           SUM(CASE WHEN status IN ('Open','Assigned','Acknowledged','In Progress','Additional Info Requested') THEN 1 ELSE 0 END) AS open_count,
                           SUM(CASE WHEN status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved_count,
                           SUM(CASE WHEN priority IN ('High','Urgent') AND status NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS high_priority_open
                    FROM tickets WHERE department_id = ?
                    """,
                    (did,),
                ).fetchone()

                return _json_resp(200, {
                    "department": dict(dept),
                    "staff": rows_to_dicts(staff_rows),
                    "routing_rules": rules,
                    "tickets": tickets_list,
                    "stats": {
                        "total": stats["total"] or 0,
                        "open": stats["open_count"] or 0,
                        "resolved": stats["resolved_count"] or 0,
                        "high_priority_open": stats["high_priority_open"] or 0,
                    },
                })

            # ==================== STUDENT DASHBOARD ====================
            if method == "GET" and path == "/api/student/dashboard":
                u = _require_role(conn, user, ("student",), client_ip, path)
                counts = conn.execute(
                    """
                    SELECT COUNT(*) AS total,
                           SUM(CASE WHEN status IN ('Open','Assigned','Acknowledged') THEN 1 ELSE 0 END) AS open_count,
                           SUM(CASE WHEN status IN ('In Progress','Additional Info Requested') THEN 1 ELSE 0 END) AS in_progress,
                           SUM(CASE WHEN status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved
                    FROM tickets WHERE student_id = ?
                    """,
                    (u["id"],),
                ).fetchone()
                recent_tickets = rows_to_dicts(conn.execute(
                    """
                    SELECT t.id, t.ticket_code, t.title, t.category, t.priority, t.status, t.created_at, t.updated_at,
                           d.name AS department_name, d.short_name AS department_short_name
                    FROM tickets t
                    JOIN departments d ON d.id = t.department_id
                    WHERE t.student_id = ?
                    ORDER BY t.updated_at DESC
                    LIMIT 6
                    """,
                    (u["id"],),
                ).fetchall())
                popular_faqs = rows_to_dicts(conn.execute(
                    """
                    SELECT a.id, a.slug, a.title, a.summary, a.category, a.source_ref, a.views_count, d.name AS department_name
                    FROM kb_articles a
                    JOIN departments d ON d.id = a.department_id
                    WHERE a.is_published = 1 AND a.is_faq = 1
                    ORDER BY a.views_count DESC
                    LIMIT 6
                    """
                ).fetchall())
                announcements = rows_to_dicts(conn.execute(
                    """
                    SELECT id, title, body, priority, is_pinned, created_at
                    FROM announcements
                    WHERE is_active = 1 AND target_role IN ('all', 'student')
                    ORDER BY is_pinned DESC, created_at DESC
                    LIMIT 4
                    """
                ).fetchall())
                recent_notifs = rows_to_dicts(conn.execute(
                    """
                    SELECT id, type, title, message, link_type, link_id, is_read, created_at
                    FROM notifications
                    WHERE user_id = ?
                    ORDER BY created_at DESC
                    LIMIT 5
                    """,
                    (u["id"],),
                ).fetchall())
                avg_row = conn.execute(
                    """
                    SELECT AVG(MAX(0.1, julianday(resolved_at) - julianday(created_at))) AS avg_days
                    FROM tickets
                    WHERE student_id = ? AND status IN ('Resolved', 'Closed') AND resolved_at IS NOT NULL
                    """,
                    (u["id"],),
                ).fetchone()
                avg_days = round(float(avg_row["avg_days"]), 1) if avg_row and avg_row["avg_days"] is not None else 0.0
                return _json_resp(200, {
                    "kpis": {
                        "total": counts["total"] or 0,
                        "open": counts["open_count"] or 0,
                        "in_progress": counts["in_progress"] or 0,
                        "resolved": counts["resolved"] or 0,
                        "avg_resolution_days": avg_days,
                    },
                    "recent_tickets": recent_tickets,
                    "popular_faqs": popular_faqs,
                    "announcements": announcements,
                    "recent_notifications": recent_notifs,
                })

            # ==================== UNIVERSAL SMART SEARCH ====================
            if method == "GET" and path == "/api/search":
                _require_auth(user)
                q = qs.get("q", "").strip()
                result = smart_search(conn, q)
                return _json_resp(200, result)

            # ==================== KNOWLEDGE BASE ====================
            if method == "GET" and path == "/api/kb":
                u = _require_auth(user)
                q = qs.get("q", "").strip()
                category = qs.get("category", "").strip()
                dept_id = int(qs["department_id"]) if qs.get("department_id", "").isdigit() else None
                faq_only = qs.get("faq_only") == "1"
                include_unpub = qs.get("include_unpublished") == "1" and u["role"] == "admin"

                if q and not include_unpub:
                    articles = search_knowledge_base(conn, q, category=category, department_id=dept_id, limit=30)
                    if faq_only:
                        articles = [a for a in articles if a.get("is_faq")]
                else:
                    sql = """
                        SELECT a.*, d.name AS department_name, d.short_name AS department_short_name, d.code AS department_code
                        FROM kb_articles a
                        JOIN departments d ON d.id = a.department_id
                        WHERE 1=1
                    """
                    params: List[Any] = []
                    if not include_unpub:
                        sql += " AND a.is_published = 1"
                    if category:
                        sql += " AND a.category = ?"
                        params.append(category)
                    if dept_id:
                        sql += " AND a.department_id = ?"
                        params.append(dept_id)
                    if faq_only:
                        sql += " AND a.is_faq = 1"
                    if q:
                        sql += " AND (LOWER(a.title) LIKE ? OR LOWER(a.summary) LIKE ? OR LOWER(a.content) LIKE ?)"
                        like_q = f"%{q.lower()}%"
                        params.extend([like_q, like_q, like_q])
                    sql += " ORDER BY a.views_count DESC, a.updated_at DESC"
                    articles = rows_to_dicts(conn.execute(sql, params).fetchall())
                    for a in articles:
                        a["tags"] = json.loads(a.get("tags_json") or "[]")

                popular = sorted(articles, key=lambda x: x.get("views_count", 0), reverse=True)[:5]
                recent = sorted(articles, key=lambda x: x.get("created_at", ""), reverse=True)[:5]
                return _json_resp(200, {"articles": articles, "popular": popular, "recent": recent})

            m = re.match(r"^/api/kb/([A-Za-z0-9_\-]+)$", path)
            if method == "GET" and m:
                u = _require_auth(user)
                ident = m.group(1)
                if ident.isdigit():
                    row = conn.execute(
                        """
                        SELECT a.*, d.name AS department_name, d.code AS department_code
                        FROM kb_articles a JOIN departments d ON d.id = a.department_id
                        WHERE a.id = ?
                        """,
                        (int(ident),),
                    ).fetchone()
                else:
                    row = conn.execute(
                        """
                        SELECT a.*, d.name AS department_name, d.code AS department_code
                        FROM kb_articles a JOIN departments d ON d.id = a.department_id
                        WHERE a.slug = ?
                        """,
                        (ident,),
                    ).fetchone()
                if not row or (not row["is_published"] and u["role"] != "admin"):
                    raise APIError(404, "Knowledge base article not found.")
                conn.execute("UPDATE kb_articles SET views_count = views_count + 1 WHERE id = ?", (row["id"],))
                art = dict(row)
                art["views_count"] += 1
                art["tags"] = json.loads(art.get("tags_json") or "[]")
                related = rows_to_dicts(conn.execute(
                    """
                    SELECT a.id, a.slug, a.title, a.summary, a.category, d.name AS department_name
                    FROM kb_articles a JOIN departments d ON d.id = a.department_id
                    WHERE a.is_published = 1 AND a.id != ? AND (a.category = ? OR a.department_id = ?)
                    ORDER BY a.views_count DESC
                    LIMIT 4
                    """,
                    (art["id"], art["category"], art["department_id"]),
                ).fetchall())
                return _json_resp(200, {"article": art, "related": related})

            m = re.match(r"^/api/kb/(\d+)/feedback$", path)
            if method == "POST" and m:
                _require_auth(user)
                aid = int(m.group(1))
                val = data.get("feedback")
                if val not in ("helpful", "unhelpful"):
                    raise APIError(400, "Feedback must be 'helpful' or 'unhelpful'.")
                col = "helpful_count" if val == "helpful" else "unhelpful_count"
                conn.execute(f"UPDATE kb_articles SET {col} = {col} + 1 WHERE id = ?", (aid,))
                row = conn.execute("SELECT helpful_count, unhelpful_count FROM kb_articles WHERE id = ?", (aid,)).fetchone()
                if not row:
                    raise APIError(404, "Article not found.")
                return _json_resp(200, dict(row))

            if method == "POST" and path == "/api/kb":
                u = _require_role(conn, user, ("admin",), client_ip, path)
                title = (data.get("title") or "").strip()
                summary = (data.get("summary") or "").strip()
                content = (data.get("content") or "").strip()
                category = (data.get("category") or "Administrative Services").strip()
                dept_id = int(data.get("department_id") or 0)
                if not title or not content or not dept_id:
                    raise APIError(400, "Title, content, and department are required.")
                slug_base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60] or "article"
                slug = f"{slug_base}-{secrets.token_hex(3)}"
                tags = data.get("tags") if isinstance(data.get("tags"), list) else [t.strip() for t in str(data.get("tags") or "").split(",") if t.strip()]
                now = utc_now_iso()
                cur = conn.execute(
                    """
                    INSERT INTO kb_articles (slug, title, summary, content, category, department_id, tags_json, is_faq, is_verified, is_published, source_ref, author_id, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        slug, title, summary or title, content, category, dept_id, json.dumps(tags),
                        1 if data.get("is_faq") else 0,
                        1 if data.get("is_verified", True) else 0,
                        1 if data.get("is_published", True) else 0,
                        (data.get("source_ref") or "University Official Policy").strip(),
                        u["id"], now, now,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "KB_CREATED", "kb_article", cur.lastrowid, {"title": title}, client_ip)
                return _json_resp(201, {"id": cur.lastrowid, "slug": slug})

            m = re.match(r"^/api/kb/(\d+)$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                aid = int(m.group(1))
                existing = conn.execute("SELECT * FROM kb_articles WHERE id = ?", (aid,)).fetchone()
                if not existing:
                    raise APIError(404, "Article not found.")
                tags = data.get("tags")
                if isinstance(tags, str):
                    tags = [t.strip() for t in tags.split(",") if t.strip()]
                tags_json = json.dumps(tags) if isinstance(tags, list) else existing["tags_json"]
                conn.execute(
                    """
                    UPDATE kb_articles
                    SET title = ?, summary = ?, content = ?, category = ?, department_id = ?, tags_json = ?,
                        is_faq = ?, is_verified = ?, is_published = ?, source_ref = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        (data.get("title") or existing["title"]).strip(),
                        (data.get("summary") or existing["summary"]).strip(),
                        (data.get("content") or existing["content"]).strip(),
                        (data.get("category") or existing["category"]).strip(),
                        int(data.get("department_id") or existing["department_id"]),
                        tags_json,
                        1 if data.get("is_faq", existing["is_faq"]) else 0,
                        1 if data.get("is_verified", existing["is_verified"]) else 0,
                        1 if data.get("is_published", existing["is_published"]) else 0,
                        (data.get("source_ref") or existing["source_ref"]).strip(),
                        utc_now_iso(),
                        aid,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "KB_UPDATED", "kb_article", aid, {}, client_ip)
                return _json_resp(200, {"ok": True})

            if method == "DELETE" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                aid = int(m.group(1))
                conn.execute("DELETE FROM kb_articles WHERE id = ?", (aid,))
                log_audit(conn, u["id"], u["full_name"], u["role"], "KB_DELETED", "kb_article", aid, {}, client_ip)
                return _json_resp(200, {"ok": True})

            if method == "GET" and path == "/api/ai/status":
                _require_auth(user)
                return _json_resp(200, {"provider": get_ai_provider_status()})

            if method == "POST" and path == "/api/ai/analyze-screenshot":
                u = _require_auth(user)
                shot = data.get("screenshot")
                if not isinstance(shot, dict):
                    raise APIError(400, "Please upload a PNG, JPG, or JPEG screenshot.", "MISSING_SCREENSHOT")
                orig_name = re.sub(r"[^A-Za-z0-9._\- ]+", "_", (shot.get("filename") or "screenshot.png").split("/")[-1])[:100]
                ext = ("." + orig_name.rsplit(".", 1)[-1].lower()) if "." in orig_name else ""
                if ext not in (".png", ".jpg", ".jpeg"):
                    raise APIError(400, "Unsupported file format. Please upload PNG, JPG, or JPEG.", "UNSUPPORTED_FILE")
                b64_raw = str(shot.get("content_base64") or "").strip()
                if b64_raw.startswith("data:") and "," in b64_raw:
                    b64_raw = b64_raw.split(",", 1)[1]
                try:
                    raw = base64.b64decode(b64_raw, validate=True)
                except Exception:
                    raise APIError(400, "Unreadable screenshot payload.", "UNREADABLE_IMAGE")
                if len(raw) < 32:
                    raise APIError(400, "Screenshot file is corrupted or unreadable.", "UNREADABLE_IMAGE")
                if len(raw) > 4 * 1024 * 1024:
                    raise APIError(400, "Screenshot exceeds the 4 MB size limit.", "IMAGE_TOO_LARGE")
                is_png = raw[:8] == b"\x89PNG\r\n\x1a\n"
                is_jpg = raw[:3] == b"\xff\xd8\xff"
                if not is_png and not is_jpg:
                    raise APIError(400, "Invalid image data. Upload a valid PNG or JPEG screenshot.", "UNREADABLE_IMAGE")
                mime_type = "image/png" if is_png else "image/jpeg"
                student_note = (data.get("message") or "").strip()
                conv_id = data.get("conversation_id")
                now = utc_now_iso()
                if conv_id:
                    own = conn.execute("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?", (int(conv_id), u["id"])).fetchone()
                    conv_id = own["id"] if own else None
                if not conv_id:
                    cur = conn.execute("INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)", (u["id"], f"Screenshot: {orig_name[:48]}", now, now))
                    conv_id = cur.lastrowid
                user_text = f"📷 [Screenshot: {orig_name}] {student_note}".strip() if student_note else f"📷 [Screenshot uploaded: {orig_name}] Please analyze this screenshot."
                u_cur = conn.execute("INSERT INTO ai_messages (conversation_id, sender, content, created_at) VALUES (?, 'user', ?, ?)", (conv_id, user_text, now))
                reply = analyze_screenshot_with_gemini(conn, orig_name, mime_type, base64.b64encode(raw).decode("ascii"), student_note)
                a_now = utc_now_iso()
                a_cur = conn.execute(
                    "INSERT INTO ai_messages (conversation_id, sender, content, sources_json, suggested_department_id, suggested_category, can_escalate, created_at) VALUES (?, 'assistant', ?, ?, ?, ?, 1, ?)",
                    (conv_id, reply["content"], json.dumps(reply["sources"]), reply["suggested_department_id"], reply["suggested_category"], a_now),
                )
                return _json_resp(200, {
                    "conversation_id": conv_id,
                    "user_message": {"id": u_cur.lastrowid, "sender": "user", "content": user_text, "created_at": now},
                    "assistant_message": {
                        "id": a_cur.lastrowid, "sender": "assistant", "content": reply["content"],
                        "sources": reply["sources"], "suggested_department_id": reply["suggested_department_id"],
                        "suggested_department_name": reply["suggested_department_name"],
                        "suggested_category": reply["suggested_category"], "can_escalate": True,
                        "feedback": None, "created_at": a_now, "provider_mode": reply["provider_mode"],
                        "detective_report": reply.get("detective_report"),
                        "ai_notice": reply["ai_notice"], "ai_error_code": reply["ai_error_code"],
                    },
                })

            if method == "POST" and path == "/api/ai/transcribe-voice":
                _require_auth(user)
                lang_code = str(data.get("language_code") or data.get("language") or "en-IN").strip()
                if lang_code not in SUPPORTED_VOICE_LANGUAGES:
                    raise APIError(400, "Unsupported voice language code.", "UNSUPPORTED_LANGUAGE")
                lang_label = SUPPORTED_VOICE_LANGUAGES[lang_code]
                browser_hint = str(data.get("browser_hint") or "").strip()
                raw_audio = str(data.get("audio_base64") or "").strip()
                mime_type = str(data.get("mime_type") or "audio/webm").split(";")[0].strip().lower()
                if raw_audio.startswith("data:") and "," in raw_audio:
                    hdr = raw_audio[5:raw_audio.find(";")].strip().lower()
                    if hdr:
                        mime_type = hdr
                    raw_audio = raw_audio.split(",", 1)[1]
                if not raw_audio:
                    if browser_hint:
                        return _json_resp(200, {"transcript": browser_hint, "language_code": lang_code, "language_label": lang_label, "engine": "browser_speech"})
                    raise APIError(400, "No audio data received.", "EMPTY_AUDIO")
                try:
                    raw_bytes = base64.b64decode(raw_audio, validate=True)
                except Exception:
                    raise APIError(400, "Invalid audio payload.", "UNREADABLE_AUDIO")
                if len(raw_bytes) > 6 * 1024 * 1024:
                    raise APIError(400, "Voice recording exceeds 6 MB limit.", "AUDIO_TOO_LARGE")
                res = transcribe_voice_with_gemini(mime_type, base64.b64encode(raw_bytes).decode("ascii"), lang_code, lang_label)
                if res.get("transcript") is not None:
                    final_t = res["transcript"] or browser_hint
                    return _json_resp(200, {"transcript": final_t, "language_code": lang_code, "language_label": lang_label, "engine": "gemini_audio" if res["transcript"] else "browser_speech"})
                if browser_hint:
                    return _json_resp(200, {"transcript": browser_hint, "language_code": lang_code, "language_label": lang_label, "engine": "browser_speech"})
                raise APIError(503, res.get("error_message") or "Transcription unavailable.", res.get("error_code") or "TRANSCRIBE_UNAVAILABLE")

            # ==================== AI SUPPORT ASSISTANT ====================
            if method == "GET" and path == "/api/ai/conversations":
                u = _require_auth(user)
                convs = rows_to_dicts(conn.execute(
                    "SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 20",
                    (u["id"],),
                ).fetchall())
                active_id = int(qs["conversation_id"]) if qs.get("conversation_id", "").isdigit() else (convs[0]["id"] if convs else None)
                messages = []
                if active_id:
                    own = conn.execute("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?", (active_id, u["id"])).fetchone()
                    if own:
                        m_rows = conn.execute(
                            """
                            SELECT m.*, d.name AS suggested_department_name
                            FROM ai_messages m
                            LEFT JOIN departments d ON d.id = m.suggested_department_id
                            WHERE m.conversation_id = ?
                            ORDER BY m.id ASC
                            """,
                            (active_id,),
                        ).fetchall()
                        for r in m_rows:
                            item = dict(r)
                            item["sources"] = json.loads(item.get("sources_json") or "[]")
                            messages.append(item)
                return _json_resp(200, {
                    "conversations": convs,
                    "active_conversation_id": active_id,
                    "messages": messages,
                    "provider": get_ai_provider_status(),
                })

            if method == "POST" and path == "/api/ai/conversations":
                u = _require_auth(user)
                now = utc_now_iso()
                title = (data.get("title") or "New Support Conversation").strip()[:100]
                cur = conn.execute(
                    "INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
                    (u["id"], title, now, now),
                )
                return _json_resp(201, {"id": cur.lastrowid, "title": title, "created_at": now})

            m = re.match(r"^/api/ai/conversations/(\d+)$", path)
            if method == "DELETE" and m:
                u = _require_auth(user)
                cid = int(m.group(1))
                conn.execute("DELETE FROM ai_conversations WHERE id = ? AND user_id = ?", (cid, u["id"]))
                return _json_resp(200, {"ok": True})

            if method == "POST" and path == "/api/ai/chat":
                u = _require_auth(user)
                message = (data.get("message") or "").strip()
                if not message:
                    raise APIError(400, "Please enter a question for UniCare AI.")
                conv_id = data.get("conversation_id")
                now = utc_now_iso()
                if conv_id:
                    own = conn.execute("SELECT id, title FROM ai_conversations WHERE id = ? AND user_id = ?", (int(conv_id), u["id"])).fetchone()
                    if not own:
                        raise APIError(404, "Conversation not found.")
                    conv_id = own["id"]
                    if own["title"] == "New Support Conversation":
                        conn.execute("UPDATE ai_conversations SET title = ?, updated_at = ? WHERE id = ?", (message[:65], now, conv_id))
                    else:
                        conn.execute("UPDATE ai_conversations SET updated_at = ? WHERE id = ?", (now, conv_id))
                else:
                    cur = conn.execute(
                        "INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
                        (u["id"], message[:65], now, now),
                    )
                    conv_id = cur.lastrowid

                history = rows_to_dicts(conn.execute(
                    "SELECT sender, content FROM ai_messages WHERE conversation_id = ? ORDER BY id ASC",
                    (conv_id,),
                ).fetchall())

                u_cur = conn.execute(
                    "INSERT INTO ai_messages (conversation_id, sender, content, created_at) VALUES (?, 'user', ?, ?)",
                    (conv_id, message, now),
                )
                lang_code = str(data.get("language") or "en-IN").strip()
                lang_label = SUPPORTED_VOICE_LANGUAGES.get(lang_code, str(data.get("language_label") or "English (India)"))
                reply = generate_ai_reply(conn, message, history, language_code=lang_code, language_label=lang_label)
                a_now = utc_now_iso()
                a_cur = conn.execute(
                    """
                    INSERT INTO ai_messages (conversation_id, sender, content, sources_json, suggested_department_id, suggested_category, can_escalate, created_at)
                    VALUES (?, 'assistant', ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        conv_id,
                        reply["content"],
                        json.dumps(reply.get("sources") or []),
                        reply.get("suggested_department_id"),
                        reply.get("suggested_category") or "",
                        1 if reply.get("can_escalate") else 0,
                        a_now,
                    ),
                )
                return _json_resp(200, {
                    "conversation_id": conv_id,
                    "user_message": {"id": u_cur.lastrowid, "sender": "user", "content": message, "created_at": now},
                    "assistant_message": {
                        "id": a_cur.lastrowid,
                        "sender": "assistant",
                        "content": reply["content"],
                        "sources": reply.get("sources") or [],
                        "suggested_department_id": reply.get("suggested_department_id"),
                        "suggested_department_name": reply.get("suggested_department_name") or "",
                        "suggested_category": reply.get("suggested_category") or "",
                        "can_escalate": bool(reply.get("can_escalate")),
                        "feedback": None,
                        "created_at": a_now,
                        "provider_mode": reply.get("provider_mode"),
                    },
                })

            if method == "POST" and path == "/api/ai/retry":
                u = _require_auth(user)
                conv_id = int(data.get("conversation_id") or 0)
                own = conn.execute("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?", (conv_id, u["id"])).fetchone()
                if not own:
                    raise APIError(404, "Conversation not found.")
                last_user = conn.execute(
                    "SELECT id, content FROM ai_messages WHERE conversation_id = ? AND sender = 'user' ORDER BY id DESC LIMIT 1",
                    (conv_id,),
                ).fetchone()
                if not last_user:
                    raise APIError(400, "No message to retry.")
                conn.execute(
                    "DELETE FROM ai_messages WHERE conversation_id = ? AND sender = 'assistant' AND id > ?",
                    (conv_id, last_user["id"]),
                )
                history = rows_to_dicts(conn.execute(
                    "SELECT sender, content FROM ai_messages WHERE conversation_id = ? AND id < ? ORDER BY id ASC",
                    (conv_id, last_user["id"]),
                ).fetchall())
                reply = generate_ai_reply(conn, last_user["content"], history)
                a_now = utc_now_iso()
                a_cur = conn.execute(
                    """
                    INSERT INTO ai_messages (conversation_id, sender, content, sources_json, suggested_department_id, suggested_category, can_escalate, created_at)
                    VALUES (?, 'assistant', ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        conv_id,
                        reply["content"],
                        json.dumps(reply.get("sources") or []),
                        reply.get("suggested_department_id"),
                        reply.get("suggested_category") or "",
                        1 if reply.get("can_escalate") else 0,
                        a_now,
                    ),
                )
                return _json_resp(200, {
                    "assistant_message": {
                        "id": a_cur.lastrowid,
                        "sender": "assistant",
                        "content": reply["content"],
                        "sources": reply.get("sources") or [],
                        "suggested_department_id": reply.get("suggested_department_id"),
                        "suggested_department_name": reply.get("suggested_department_name") or "",
                        "suggested_category": reply.get("suggested_category") or "",
                        "can_escalate": bool(reply.get("can_escalate")),
                        "feedback": None,
                        "created_at": a_now,
                    }
                })

            m = re.match(r"^/api/ai/messages/(\d+)/feedback$", path)
            if method == "POST" and m:
                u = _require_auth(user)
                mid = int(m.group(1))
                fb = data.get("feedback")
                if fb not in ("helpful", "unhelpful"):
                    raise APIError(400, "Feedback must be 'helpful' or 'unhelpful'.")
                row = conn.execute(
                    """
                    SELECT m.id FROM ai_messages m
                    JOIN ai_conversations c ON c.id = m.conversation_id
                    WHERE m.id = ? AND c.user_id = ?
                    """,
                    (mid, u["id"]),
                ).fetchone()
                if not row:
                    raise APIError(404, "Message not found.")
                conn.execute("UPDATE ai_messages SET feedback = ? WHERE id = ?", (fb, mid))
                return _json_resp(200, {"ok": True, "feedback": fb})

            # ==================== GUIDED PROBLEM SOLVER ====================
            if method == "GET" and path == "/api/guided/catalog":
                _require_auth(user)
                return _json_resp(200, {"catalog": get_guided_catalog(conn)})

            if method == "POST" and path == "/api/guided/diagnose":
                _require_auth(user)
                res = diagnose_guided_issue(
                    conn,
                    category=(data.get("category") or "").strip(),
                    description=(data.get("description") or "").strip(),
                    flow_id=(data.get("flow_id") or "").strip(),
                )
                return _json_resp(200, res)

            # ==================== ROUTING PREVIEW / SIMULATOR ====================
            if method == "POST" and path == "/api/routing/preview":
                _require_auth(user)
                res = route_issue(
                    conn,
                    title=(data.get("title") or "").strip(),
                    description=(data.get("description") or "").strip(),
                    category=(data.get("category") or "").strip(),
                )
                return _json_resp(200, {"routing": res})

            # ==================== SUPPORT TICKETS ====================
            if method == "GET" and path == "/api/tickets":
                u = _require_auth(user)
                sql = """
                    SELECT t.*,
                           d.name AS department_name, d.short_name AS department_short_name, d.code AS department_code,
                           s.full_name AS student_name, s.email AS student_email, s.student_id AS student_roll,
                           st.full_name AS assigned_staff_name
                    FROM tickets t
                    JOIN departments d ON d.id = t.department_id
                    JOIN users s ON s.id = t.student_id
                    LEFT JOIN users st ON st.id = t.assigned_staff_id
                    WHERE 1=1
                """
                params: List[Any] = []
                if u["role"] == "student":
                    sql += " AND t.student_id = ?"
                    params.append(u["id"])
                elif u["role"] == "staff":
                    sql += " AND t.department_id = ?"
                    params.append(u["department_id"])
                    scope = qs.get("scope", "")
                    if scope == "assigned":
                        sql += " AND t.assigned_staff_id = ?"
                        params.append(u["id"])
                    elif scope == "resolved":
                        sql += " AND t.status IN ('Resolved', 'Closed')"
                    elif scope == "escalated":
                        sql += " AND (t.escalated = 1 OR t.priority IN ('High', 'Urgent'))"
                else:
                    # Admin optional filters
                    if qs.get("department_id", "").isdigit():
                        sql += " AND t.department_id = ?"
                        params.append(int(qs["department_id"]))

                status_f = qs.get("status", "").strip()
                if status_f and status_f != "All":
                    if status_f == "Pending":
                        sql += " AND t.status IN ('Open', 'Assigned', 'Acknowledged', 'Additional Info Requested')"
                    else:
                        sql += " AND t.status = ?"
                        params.append(status_f)

                prio_f = qs.get("priority", "").strip()
                if prio_f and prio_f != "All":
                    sql += " AND t.priority = ?"
                    params.append(prio_f)

                q_f = qs.get("q", "").strip().lower()
                if q_f:
                    sql += " AND (LOWER(t.ticket_code) LIKE ? OR LOWER(t.title) LIKE ? OR LOWER(t.description) LIKE ? OR LOWER(s.full_name) LIKE ? OR LOWER(d.name) LIKE ?)"
                    like_v = f"%{q_f}%"
                    params.extend([like_v, like_v, like_v, like_v, like_v])

                sql += " ORDER BY t.updated_at DESC"
                tickets = rows_to_dicts(conn.execute(sql, params).fetchall())
                return _json_resp(200, {"tickets": tickets})

            if method == "POST" and path == "/api/tickets":
                u = _require_auth(user)
                title = (data.get("title") or "").strip()
                description = (data.get("description") or "").strip()
                category = (data.get("category") or "").strip()
                priority = (data.get("priority") or "").strip()
                explicit_dept_id = data.get("department_id")

                if len(title) < 4:
                    raise APIError(400, "Please provide a descriptive issue title (at least 4 characters).")
                if len(description) < 10:
                    raise APIError(400, "Please describe your issue in at least 10 characters so we can route and resolve it.")

                routing = route_issue(conn, title=title, description=description, category=category)
                chosen_dept_id = routing["department_id"]
                is_auto = 1
                routing_reason = routing["explanation"]

                if explicit_dept_id and str(explicit_dept_id).isdigit():
                    req_did = int(explicit_dept_id)
                    dept_exists = conn.execute("SELECT id, name FROM departments WHERE id = ? AND is_active = 1", (req_did,)).fetchone()
                    if dept_exists:
                        if req_did != chosen_dept_id:
                            is_auto = 0
                            routing_reason = f"Student selected {dept_exists['name']} (AI Router suggested {routing['department_name']} at {int(routing['confidence']*100)}%)."
                        chosen_dept_id = req_did

                if not priority or priority not in TICKET_PRIORITIES:
                    priority = routing.get("recommended_priority") or "Medium"
                    if priority not in TICKET_PRIORITIES:
                        priority = "Medium"

                if not category:
                    category = routing.get("category") or "Administrative Services"

                staff = pick_staff_for_department(conn, chosen_dept_id)
                staff_id = staff["id"] if staff else None
                initial_status = "Assigned" if staff_id else "Open"
                code = next_ticket_code(conn)
                now = utc_now_iso()

                student_owner_id = u["id"]
                if u["role"] == "admin" and data.get("student_id"):
                    student_owner_id = int(data["student_id"])

                cur = conn.execute(
                    """
                    INSERT INTO tickets (
                        ticket_code, title, description, category, department_id, student_id, assigned_staff_id,
                        priority, status, routing_confidence, routing_rule_id, routing_explanation, escalated, created_at, updated_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
                    """,
                    (
                        code, title[:180], description, category, chosen_dept_id, student_owner_id, staff_id,
                        priority, initial_status, routing["confidence"], routing["rule_id"], routing_reason, now, now,
                    ),
                )
                tid = cur.lastrowid

                conn.execute(
                    "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, '', 'Open', ?, 'Support ticket submitted.', ?)",
                    (tid, u["id"], now),
                )
                dept_name = conn.execute("SELECT name FROM departments WHERE id = ?", (chosen_dept_id,)).fetchone()["name"]
                if staff_id:
                    conn.execute(
                        "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Open', 'Assigned', ?, ?, ?)",
                        (tid, staff_id, f"Routed to {dept_name} and assigned to {staff['full_name']}.", now),
                    )

                conn.execute(
                    """
                    INSERT INTO ticket_assignments (ticket_id, from_department_id, to_department_id, assigned_staff_id, routing_rule_id, confidence, reason, assigned_by_id, is_auto, created_at)
                    VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (tid, chosen_dept_id, staff_id, routing["rule_id"], routing["confidence"], routing_reason, None if is_auto else u["id"], is_auto, now),
                )

                # Optional file attachment
                if data.get("attachment") and isinstance(data["attachment"], dict):
                    _save_attachment(conn, tid, u["id"], data["attachment"])

                # Notifications
                create_notification(
                    conn, student_owner_id, "ticket_created",
                    f"Ticket {code} Created & Routed",
                    f"Your request '{title[:60]}' has been routed to {dept_name}.",
                    "ticket", tid,
                )
                if staff_id:
                    create_notification(
                        conn, staff_id, "ticket_assigned",
                        f"New {priority} Ticket {code} Assigned",
                        f"{u['full_name']} submitted: {title[:70]}",
                        "ticket", tid,
                    )

                log_audit(conn, u["id"], u["full_name"], u["role"], "TICKET_CREATED", "ticket", code, {"department": dept_name, "priority": priority, "auto_routed": bool(is_auto)}, client_ip)
                detail = _fetch_ticket_detail(conn, tid, u["role"])
                return _json_resp(201, {"ticket": detail, "routing": routing})

            m = re.match(r"^/api/tickets/(\d+)$", path)
            if method == "GET" and m:
                u = _require_auth(user)
                tid = int(m.group(1))
                detail = _fetch_ticket_detail(conn, tid, u["role"])
                if not detail:
                    raise APIError(404, "Support ticket not found.")
                if not _can_access_ticket(u, detail):
                    log_audit(conn, u["id"], u["full_name"], u["role"], "UNAUTHORIZED_TICKET_ACCESS", "ticket", detail["ticket_code"], {}, client_ip)
                    conn.commit()
                    raise APIError(403, "You do not have permission to view this support ticket.", "FORBIDDEN")
                return _json_resp(200, {"ticket": detail})

            m = re.match(r"^/api/tickets/(\d+)/reply$", path)
            if method == "POST" and m:
                u = _require_auth(user)
                tid = int(m.group(1))
                t_row = conn.execute("SELECT * FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not t_row:
                    raise APIError(404, "Ticket not found.")
                ticket = dict(t_row)
                if not _can_access_ticket(u, ticket):
                    raise APIError(403, "You are not authorized to reply to this ticket.", "FORBIDDEN")
                msg = (data.get("message") or "").strip()
                if not msg:
                    raise APIError(400, "Reply message cannot be empty.")
                is_internal = 1 if (data.get("is_internal") and u["role"] in ("staff", "admin")) else 0
                now = utc_now_iso()
                conn.execute(
                    "INSERT INTO ticket_responses (ticket_id, author_id, message, is_internal, created_at) VALUES (?, ?, ?, ?, ?)",
                    (tid, u["id"], msg, is_internal, now),
                )
                conn.execute("UPDATE tickets SET updated_at = ? WHERE id = ?", (now, tid))

                if u["role"] == "student":
                    if ticket["status"] == "Additional Info Requested":
                        conn.execute("UPDATE tickets SET status = 'In Progress', updated_at = ? WHERE id = ?", (now, tid))
                        conn.execute(
                            "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Additional Info Requested', 'In Progress', ?, 'Student provided requested information.', ?)",
                            (tid, u["id"], now),
                        )
                    if ticket["assigned_staff_id"]:
                        create_notification(
                            conn, ticket["assigned_staff_id"], "student_reply",
                            f"Student Reply on {ticket['ticket_code']}",
                            f"{u['full_name']} replied: {msg[:80]}",
                            "ticket", tid,
                        )
                else:
                    if not is_internal:
                        create_notification(
                            conn, ticket["student_id"], "staff_reply",
                            f"New Staff Response on {ticket['ticket_code']}",
                            f"{u['full_name']} replied: {msg[:80]}",
                            "ticket", tid,
                        )
                log_audit(conn, u["id"], u["full_name"], u["role"], "TICKET_REPLIED", "ticket", ticket["ticket_code"], {"internal": bool(is_internal)}, client_ip)
                return _json_resp(200, {"ticket": _fetch_ticket_detail(conn, tid, u["role"])})

            m = re.match(r"^/api/tickets/(\d+)/status$", path)
            if method == "PUT" and m:
                u = _require_auth(user)
                tid = int(m.group(1))
                t_row = conn.execute("SELECT * FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not t_row:
                    raise APIError(404, "Ticket not found.")
                ticket = dict(t_row)
                if not _can_access_ticket(u, ticket):
                    raise APIError(403, "You are not authorized to update this ticket.", "FORBIDDEN")

                new_status = (data.get("status") or "").strip()
                if new_status not in TICKET_STATUSES:
                    raise APIError(400, f"Invalid status '{new_status}'.")
                if u["role"] == "student" and not (ticket["status"] == "Resolved" and new_status == "Closed"):
                    raise APIError(403, "Students can only confirm and close resolved tickets.", "FORBIDDEN")

                note = (data.get("note") or "").strip()
                res_summary = (data.get("resolution_summary") or ticket["resolution_summary"] or "").strip()
                now = utc_now_iso()
                resolved_at = now if new_status in ("Resolved", "Closed") and not ticket["resolved_at"] else ticket["resolved_at"]

                # If staff updates unassigned ticket, claim it automatically
                assigned_staff_id = ticket["assigned_staff_id"]
                if u["role"] == "staff" and not assigned_staff_id:
                    assigned_staff_id = u["id"]

                conn.execute(
                    """
                    UPDATE tickets
                    SET status = ?, resolution_summary = ?, assigned_staff_id = ?, updated_at = ?, resolved_at = ?
                    WHERE id = ?
                    """,
                    (new_status, res_summary, assigned_staff_id, now, resolved_at, tid),
                )
                conn.execute(
                    "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (tid, ticket["status"], new_status, u["id"], note or f"Status updated to {new_status}.", now),
                )
                if u["role"] != "student":
                    ntype = "ticket_resolved" if new_status == "Resolved" else "status_update"
                    create_notification(
                        conn, ticket["student_id"], ntype,
                        f"Ticket {ticket['ticket_code']} is now {new_status}",
                        note or res_summary or f"Status changed from {ticket['status']} to {new_status}.",
                        "ticket", tid,
                    )
                log_audit(conn, u["id"], u["full_name"], u["role"], "TICKET_STATUS_UPDATED", "ticket", ticket["ticket_code"], {"from": ticket["status"], "to": new_status}, client_ip)
                return _json_resp(200, {"ticket": _fetch_ticket_detail(conn, tid, u["role"])})

            m = re.match(r"^/api/tickets/(\d+)/reassign$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("staff", "admin"), client_ip, path)
                tid = int(m.group(1))
                t_row = conn.execute("SELECT * FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not t_row:
                    raise APIError(404, "Ticket not found.")
                ticket = dict(t_row)
                if not _can_access_ticket(u, ticket):
                    raise APIError(403, "You are not authorized to reassign this ticket.", "FORBIDDEN")

                new_dept_id = int(data.get("department_id") or ticket["department_id"])
                dept = conn.execute("SELECT id, name FROM departments WHERE id = ?", (new_dept_id,)).fetchone()
                if not dept:
                    raise APIError(404, "Target department not found.")

                new_staff_id = data.get("assigned_staff_id")
                if new_staff_id and str(new_staff_id).isdigit():
                    new_staff_id = int(new_staff_id)
                else:
                    picked = pick_staff_for_department(conn, new_dept_id)
                    new_staff_id = picked["id"] if picked else None

                reason = (data.get("reason") or f"Reassigned to {dept['name']} by {u['full_name']}").strip()
                now = utc_now_iso()
                conn.execute(
                    "UPDATE tickets SET department_id = ?, assigned_staff_id = ?, updated_at = ? WHERE id = ?",
                    (new_dept_id, new_staff_id, now, tid),
                )
                conn.execute(
                    """
                    INSERT INTO ticket_assignments (ticket_id, from_department_id, to_department_id, assigned_staff_id, routing_rule_id, confidence, reason, assigned_by_id, is_auto, created_at)
                    VALUES (?, ?, ?, ?, NULL, 1.0, ?, ?, 0, ?)
                    """,
                    (tid, ticket["department_id"], new_dept_id, new_staff_id, reason, u["id"], now),
                )
                conn.execute(
                    "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (tid, ticket["status"], ticket["status"], u["id"], f"Reassigned to {dept['name']}. {reason}", now),
                )
                create_notification(conn, ticket["student_id"], "ticket_reassigned", f"Ticket {ticket['ticket_code']} Routed to {dept['name']}", reason, "ticket", tid)
                if new_staff_id:
                    create_notification(conn, new_staff_id, "ticket_assigned", f"Ticket {ticket['ticket_code']} Reassigned to You", reason, "ticket", tid)
                log_audit(conn, u["id"], u["full_name"], u["role"], "TICKET_REASSIGNED", "ticket", ticket["ticket_code"], {"to_department": dept["name"], "reason": reason}, client_ip)
                return _json_resp(200, {"ticket": _fetch_ticket_detail(conn, tid, u["role"])})

            m = re.match(r"^/api/tickets/(\d+)/escalate$", path)
            if method == "POST" and m:
                u = _require_auth(user)
                tid = int(m.group(1))
                t_row = conn.execute("SELECT * FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not t_row:
                    raise APIError(404, "Ticket not found.")
                ticket = dict(t_row)
                if not _can_access_ticket(u, ticket):
                    raise APIError(403, "Unauthorized.", "FORBIDDEN")
                reason = (data.get("reason") or "Escalated for urgent department attention.").strip()
                new_prio = "Urgent" if ticket["priority"] == "High" else "High"
                now = utc_now_iso()
                conn.execute("UPDATE tickets SET escalated = 1, priority = ?, updated_at = ? WHERE id = ?", (new_prio, now, tid))
                conn.execute(
                    "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (tid, ticket["status"], ticket["status"], u["id"], f"Escalated ({new_prio}): {reason}", now),
                )
                if ticket["assigned_staff_id"]:
                    create_notification(conn, ticket["assigned_staff_id"], "escalation", f"Ticket {ticket['ticket_code']} Escalated", reason, "ticket", tid)
                admins = conn.execute("SELECT id FROM users WHERE role = 'admin' AND is_active = 1").fetchall()
                for a in admins:
                    create_notification(conn, a["id"], "escalation", f"Escalated Ticket {ticket['ticket_code']}", reason, "ticket", tid)
                log_audit(conn, u["id"], u["full_name"], u["role"], "TICKET_ESCALATED", "ticket", ticket["ticket_code"], {"reason": reason}, client_ip)
                return _json_resp(200, {"ticket": _fetch_ticket_detail(conn, tid, u["role"])})

            m = re.match(r"^/api/tickets/(\d+)/attachments$", path)
            if method == "POST" and m:
                u = _require_auth(user)
                tid = int(m.group(1))
                t_row = conn.execute("SELECT * FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not t_row or not _can_access_ticket(u, dict(t_row)):
                    raise APIError(403, "Unauthorized.", "FORBIDDEN")
                att = _save_attachment(conn, tid, u["id"], data)
                return _json_resp(201, {"attachment": att})

            m = re.match(r"^/api/attachments/(\d+)$", path)
            if method == "GET" and m:
                u = _require_auth(user)
                att_id = int(m.group(1))
                row = conn.execute(
                    """
                    SELECT a.*, t.student_id, t.department_id
                    FROM ticket_attachments a JOIN tickets t ON t.id = a.ticket_id
                    WHERE a.id = ?
                    """,
                    (att_id,),
                ).fetchone()
                if not row:
                    raise APIError(404, "Attachment not found.")
                if not _can_access_ticket(u, dict(row)):
                    raise APIError(403, "Unauthorized.", "FORBIDDEN")
                fpath = UPLOAD_DIR / row["stored_name"]
                if not fpath.exists():
                    raise APIError(404, "Attachment file missing.")
                return (
                    200,
                    {
                        "Content-Type": row["mime_type"],
                        "Content-Disposition": f'attachment; filename="{row["original_name"]}"',
                    },
                    fpath.read_bytes(),
                )

            # ==================== NOTIFICATIONS & ANNOUNCEMENTS ====================
            if method == "GET" and path == "/api/notifications":
                u = _require_auth(user)
                notifs = rows_to_dicts(conn.execute(
                    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60",
                    (u["id"],),
                ).fetchall())
                unread = sum(1 for n in notifs if not n["is_read"])
                return _json_resp(200, {"notifications": notifs, "unread_count": unread})

            m = re.match(r"^/api/notifications/(\d+)/read$", path)
            if method == "PUT" and m:
                u = _require_auth(user)
                conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", (int(m.group(1)), u["id"]))
                return _json_resp(200, {"ok": True})

            if method == "PUT" and path == "/api/notifications/read-all":
                u = _require_auth(user)
                conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (u["id"],))
                return _json_resp(200, {"ok": True})

            if method == "GET" and path == "/api/announcements":
                u = _require_auth(user)
                if u["role"] == "admin":
                    rows = conn.execute(
                        "SELECT a.*, u.full_name AS author_name FROM announcements a LEFT JOIN users u ON u.id = a.author_id ORDER BY a.is_pinned DESC, a.created_at DESC"
                    ).fetchall()
                else:
                    rows = conn.execute(
                        "SELECT a.*, u.full_name AS author_name FROM announcements a LEFT JOIN users u ON u.id = a.author_id WHERE a.is_active = 1 AND a.target_role IN ('all', ?) ORDER BY a.is_pinned DESC, a.created_at DESC",
                        (u["role"],),
                    ).fetchall()
                return _json_resp(200, {"announcements": rows_to_dicts(rows)})

            if method == "POST" and path == "/api/announcements":
                u = _require_role(conn, user, ("admin",), client_ip, path)
                title = (data.get("title") or "").strip()
                body = (data.get("body") or "").strip()
                target = data.get("target_role") if data.get("target_role") in ("all", "student", "staff") else "all"
                prio = data.get("priority") if data.get("priority") in ("Normal", "Important", "Urgent") else "Normal"
                if not title or not body:
                    raise APIError(400, "Announcement title and body are required.")
                now = utc_now_iso()
                cur = conn.execute(
                    "INSERT INTO announcements (title, body, target_role, priority, is_pinned, is_active, author_id, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)",
                    (title, body, target, prio, 1 if data.get("is_pinned") else 0, u["id"], now),
                )
                # Notify target users
                if target == "all":
                    recipients = conn.execute("SELECT id FROM users WHERE is_active = 1 AND role != 'admin'").fetchall()
                else:
                    recipients = conn.execute("SELECT id FROM users WHERE is_active = 1 AND role = ?", (target,)).fetchall()
                for r in recipients:
                    create_notification(conn, r["id"], "announcement", f"Announcement: {title[:60]}", body[:120], "announcement", cur.lastrowid)
                log_audit(conn, u["id"], u["full_name"], u["role"], "ANNOUNCEMENT_CREATED", "announcement", cur.lastrowid, {"title": title, "target": target}, client_ip)
                return _json_resp(201, {"id": cur.lastrowid})

            m = re.match(r"^/api/announcements/(\d+)$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                aid = int(m.group(1))
                ex = conn.execute("SELECT * FROM announcements WHERE id = ?", (aid,)).fetchone()
                if not ex:
                    raise APIError(404, "Announcement not found.")
                conn.execute(
                    "UPDATE announcements SET title = ?, body = ?, target_role = ?, priority = ?, is_pinned = ?, is_active = ? WHERE id = ?",
                    (
                        (data.get("title") or ex["title"]).strip(),
                        (data.get("body") or ex["body"]).strip(),
                        data.get("target_role", ex["target_role"]),
                        data.get("priority", ex["priority"]),
                        1 if data.get("is_pinned", ex["is_pinned"]) else 0,
                        1 if data.get("is_active", ex["is_active"]) else 0,
                        aid,
                    ),
                )
                return _json_resp(200, {"ok": True})

            if method == "DELETE" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                conn.execute("DELETE FROM announcements WHERE id = ?", (int(m.group(1)),))
                return _json_resp(200, {"ok": True})

            # ==================== STAFF DASHBOARD ====================
            if method == "GET" and path == "/api/staff/dashboard":
                u = _require_role(conn, user, ("staff",), client_ip, path)
                did = u["department_id"]
                cutoff = _date_cutoff(qs.get("days", "all"))
                time_clause = " AND t.created_at >= ?" if cutoff else ""
                base_params: List[Any] = [did] + ([cutoff] if cutoff else [])

                stats = conn.execute(
                    f"""
                    SELECT COUNT(*) AS total,
                           SUM(CASE WHEN t.status IN ('Open','Assigned','Acknowledged','Additional Info Requested') THEN 1 ELSE 0 END) AS pending,
                           SUM(CASE WHEN t.status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
                           SUM(CASE WHEN t.status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved,
                           SUM(CASE WHEN t.priority IN ('High','Urgent') AND t.status NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS high_priority,
                           SUM(CASE WHEN t.escalated = 1 AND t.status NOT IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS escalated,
                           SUM(CASE WHEN t.assigned_staff_id = ? THEN 1 ELSE 0 END) AS assigned_to_me
                    FROM tickets t
                    WHERE t.department_id = ?{time_clause}
                    """,
                    [u["id"], *base_params],
                ).fetchone()

                recent = rows_to_dicts(conn.execute(
                    f"""
                    SELECT t.id, t.ticket_code, t.title, t.priority, t.status, t.escalated, t.created_at, t.updated_at,
                           s.full_name AS student_name, s.student_id AS student_roll,
                           st.full_name AS assigned_staff_name
                    FROM tickets t
                    JOIN users s ON s.id = t.student_id
                    LEFT JOIN users st ON st.id = t.assigned_staff_id
                    WHERE t.department_id = ?{time_clause}
                    ORDER BY t.created_at DESC
                    LIMIT 12
                    """,
                    base_params,
                ).fetchall())

                dept = conn.execute("SELECT * FROM departments WHERE id = ?", (did,)).fetchone()
                return _json_resp(200, {
                    "department": dict(dept) if dept else None,
                    "kpis": {
                        "total": stats["total"] or 0,
                        "pending": stats["pending"] or 0,
                        "in_progress": stats["in_progress"] or 0,
                        "resolved": stats["resolved"] or 0,
                        "high_priority": stats["high_priority"] or 0,
                        "escalated": stats["escalated"] or 0,
                        "assigned_to_me": stats["assigned_to_me"] or 0,
                    },
                    "recent_tickets": recent,
                })

            # ==================== ADMIN DASHBOARD & ANALYTICS ====================
            if method == "GET" and path == "/api/admin/dashboard":
                _require_role(conn, user, ("admin",), client_ip, path)
                cutoff = _date_cutoff(qs.get("days", "30"))
                t_where = " WHERE t.created_at >= ?" if cutoff else ""
                t_params: List[Any] = [cutoff] if cutoff else []

                u_counts = conn.execute(
                    """
                    SELECT COUNT(*) AS total_users,
                           SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS total_students,
                           SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) AS total_staff,
                           SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS total_admins
                    FROM users
                    """
                ).fetchone()

                t_counts = conn.execute(
                    f"""
                    SELECT COUNT(*) AS total_tickets,
                           SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open_only,
                           SUM(CASE WHEN status IN ('Open','Assigned','Acknowledged','Additional Info Requested') THEN 1 ELSE 0 END) AS pending,
                           SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
                           SUM(CASE WHEN status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved,
                           SUM(CASE WHEN escalated = 1 THEN 1 ELSE 0 END) AS escalated
                    FROM tickets t{t_where}
                    """,
                    t_params,
                ).fetchone()

                dept_dist = rows_to_dicts(conn.execute(
                    f"""
                    SELECT d.id, d.code, d.name, d.short_name,
                           COUNT(t.id) AS total,
                           SUM(CASE WHEN t.status IN ('Open','Assigned','Acknowledged','In Progress','Additional Info Requested') THEN 1 ELSE 0 END) AS active_count,
                           SUM(CASE WHEN t.status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved_count,
                           SUM(CASE WHEN t.priority IN ('High','Urgent') THEN 1 ELSE 0 END) AS high_priority_count
                    FROM departments d
                    LEFT JOIN tickets t ON t.department_id = d.id{" AND t.created_at >= ?" if cutoff else ""}
                    GROUP BY d.id
                    ORDER BY total DESC, d.id ASC
                    """,
                    t_params,
                ).fetchall())

                prio_dist = rows_to_dicts(conn.execute(
                    f"SELECT priority, COUNT(*) AS count FROM tickets t{t_where} GROUP BY priority",
                    t_params,
                ).fetchall())

                trend_rows = rows_to_dicts(conn.execute(
                    f"""
                    SELECT SUBSTR(created_at, 1, 10) AS day,
                           COUNT(*) AS created_count,
                           SUM(CASE WHEN status IN ('Resolved','Closed') THEN 1 ELSE 0 END) AS resolved_count
                    FROM tickets t{t_where}
                    GROUP BY SUBSTR(created_at, 1, 10)
                    ORDER BY day ASC
                    """,
                    t_params,
                ).fetchall())

                ai_stats = conn.execute(
                    """
                    SELECT COUNT(*) AS total_ai_replies,
                           SUM(CASE WHEN feedback = 'helpful' THEN 1 ELSE 0 END) AS helpful,
                           SUM(CASE WHEN feedback = 'unhelpful' THEN 1 ELSE 0 END) AS unhelpful
                    FROM ai_messages WHERE sender = 'assistant'
                    """
                ).fetchone()

                recent_logs = rows_to_dicts(conn.execute(
                    "SELECT * FROM audit_logs ORDER BY id DESC LIMIT 10"
                ).fetchall())

                return _json_resp(200, {
                    "kpis": {
                        "total_users": u_counts["total_users"] or 0,
                        "total_students": u_counts["total_students"] or 0,
                        "total_staff": u_counts["total_staff"] or 0,
                        "total_tickets": t_counts["total_tickets"] or 0,
                        "open": t_counts["open_only"] or 0,
                        "pending": t_counts["pending"] or 0,
                        "in_progress": t_counts["in_progress"] or 0,
                        "resolved": t_counts["resolved"] or 0,
                        "escalated": t_counts["escalated"] or 0,
                    },
                    "by_department": dept_dist,
                    "by_priority": prio_dist,
                    "trends": trend_rows,
                    "ai_stats": dict(ai_stats),
                    "recent_activity": recent_logs,
                })

            # ==================== ADMIN USER MANAGEMENT ====================
            if method == "GET" and path == "/api/admin/users":
                _require_role(conn, user, ("admin",), client_ip, path)
                sql = """
                    SELECT u.*, d.name AS department_name, d.short_name AS department_short_name, d.code AS department_code,
                           (SELECT COUNT(*) FROM tickets t WHERE t.student_id = u.id) AS student_ticket_count,
                           (SELECT COUNT(*) FROM tickets t WHERE t.assigned_staff_id = u.id) AS staff_assigned_count
                    FROM users u
                    LEFT JOIN departments d ON d.id = u.department_id
                    WHERE 1=1
                """
                params: List[Any] = []
                role_f = qs.get("role", "").strip()
                if role_f in ("student", "staff", "admin"):
                    sql += " AND u.role = ?"
                    params.append(role_f)
                if qs.get("department_id", "").isdigit():
                    sql += " AND u.department_id = ?"
                    params.append(int(qs["department_id"]))
                q_f = qs.get("q", "").strip().lower()
                if q_f:
                    sql += " AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.student_id) LIKE ?)"
                    lv = f"%{q_f}%"
                    params.extend([lv, lv, lv])
                sql += " ORDER BY u.id DESC"
                rows = conn.execute(sql, params).fetchall()
                users_out = []
                for r in rows:
                    d_r = _sanitize_user(dict(r))
                    d_r["student_ticket_count"] = r["student_ticket_count"]
                    d_r["staff_assigned_count"] = r["staff_assigned_count"]
                    users_out.append(d_r)
                return _json_resp(200, {"users": users_out})

            if method == "POST" and path == "/api/admin/users":
                u = _require_role(conn, user, ("admin",), client_ip, path)
                email = (data.get("email") or "").strip().lower()
                full_name = (data.get("full_name") or "").strip()
                role = (data.get("role") or "student").strip()
                password = data.get("password") or "Demo@123"
                if not is_valid_email(email):
                    raise APIError(400, "Valid university email is required.")
                if len(full_name) < 2:
                    raise APIError(400, "Full name is required.")
                if role not in ("student", "staff", "admin"):
                    raise APIError(400, "Invalid role.")
                pw_err = validate_password_strength(password)
                if pw_err:
                    raise APIError(400, pw_err)
                exists = conn.execute("SELECT id FROM users WHERE LOWER(email) = ?", (email,)).fetchone()
                if exists:
                    raise APIError(409, "An account with this email already exists.")
                dept_id = int(data["department_id"]) if role == "staff" and str(data.get("department_id", "")).isdigit() else None
                if role == "staff" and not dept_id:
                    raise APIError(400, "Department Staff must be assigned to a university department.")
                now = utc_now_iso()
                initials = "AD" if role == "admin" else make_initials(full_name)
                cur = conn.execute(
                    """
                    INSERT INTO users (email, password_hash, full_name, initials, role, department_id, student_id, course, academic_department, semester, phone, job_title, avatar_color, is_active, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '#7C5CFA', 1, ?)
                    """,
                    (
                        email, hash_password(password), full_name, initials, role, dept_id,
                        (data.get("student_id") or "").strip(),
                        (data.get("course") or "").strip(),
                        (data.get("academic_department") or "").strip(),
                        (data.get("semester") or "").strip(),
                        (data.get("phone") or "").strip(),
                        (data.get("job_title") or ("Department Staff" if role == "staff" else "Student")).strip(),
                        now,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "USER_CREATED", "user", cur.lastrowid, {"email": email, "role": role}, client_ip)
                return _json_resp(201, {"user": _get_user_by_id(conn, cur.lastrowid)})

            m = re.match(r"^/api/admin/users/(\d+)$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                uid = int(m.group(1))
                ex = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
                if not ex:
                    raise APIError(404, "User not found.")
                full_name = (data.get("full_name") or ex["full_name"]).strip()
                dept_id = int(data["department_id"]) if str(data.get("department_id", "")).isdigit() else ex["department_id"]
                is_active = 1 if data.get("is_active", ex["is_active"]) else 0
                if uid == u["id"] and not is_active:
                    raise APIError(400, "You cannot deactivate your own active administrator account.")
                conn.execute(
                    """
                    UPDATE users
                    SET full_name = ?, initials = ?, department_id = ?, student_id = ?, course = ?,
                        academic_department = ?, semester = ?, phone = ?, job_title = ?, is_active = ?
                    WHERE id = ?
                    """,
                    (
                        full_name,
                        "AD" if ex["role"] == "admin" else make_initials(full_name),
                        dept_id,
                        (data.get("student_id") if "student_id" in data else ex["student_id"]),
                        (data.get("course") if "course" in data else ex["course"]),
                        (data.get("academic_department") if "academic_department" in data else ex["academic_department"]),
                        (data.get("semester") if "semester" in data else ex["semester"]),
                        (data.get("phone") if "phone" in data else ex["phone"]),
                        (data.get("job_title") if "job_title" in data else ex["job_title"]),
                        is_active,
                        uid,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "USER_UPDATED", "user", uid, {"is_active": bool(is_active)}, client_ip)
                return _json_resp(200, {"user": _get_user_by_id(conn, uid)})

            # ==================== ADMIN DEPARTMENTS ====================
            m = re.match(r"^/api/admin/departments/(\d+)$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                did = int(m.group(1))
                ex = conn.execute("SELECT * FROM departments WHERE id = ?", (did,)).fetchone()
                if not ex:
                    raise APIError(404, "Department not found.")
                conn.execute(
                    "UPDATE departments SET description = ?, contact_email = ?, location = ?, sla_hours = ? WHERE id = ?",
                    (
                        (data.get("description") or ex["description"]).strip(),
                        (data.get("contact_email") or ex["contact_email"]).strip(),
                        (data.get("location") or ex["location"]).strip(),
                        int(data.get("sla_hours") or ex["sla_hours"]),
                        did,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "DEPARTMENT_UPDATED", "department", ex["code"], {}, client_ip)
                return _json_resp(200, {"ok": True})

            # ==================== ADMIN ROUTING RULES ====================
            if method == "GET" and path == "/api/admin/routing-rules":
                _require_role(conn, user, ("admin",), client_ip, path)
                rows = conn.execute(
                    """
                    SELECT r.*, d.name AS department_name, d.code AS department_code
                    FROM routing_rules r
                    JOIN departments d ON d.id = r.department_id
                    ORDER BY r.is_fallback ASC, r.rule_priority DESC, r.id ASC
                    """
                ).fetchall()
                rules = []
                for r in rows:
                    item = dict(r)
                    item["keywords"] = json.loads(item.get("keywords_json") or "[]")
                    rules.append(item)
                return _json_resp(200, {"rules": rules})

            if method == "POST" and path == "/api/admin/routing-rules":
                u = _require_role(conn, user, ("admin",), client_ip, path)
                name = (data.get("name") or "").strip()
                dept_id = int(data.get("department_id") or 0)
                if not name or not dept_id:
                    raise APIError(400, "Rule name and department are required.")
                kws = data.get("keywords")
                if isinstance(kws, str):
                    kws = [k.strip() for k in kws.split(",") if k.strip()]
                kws = kws if isinstance(kws, list) else []
                cur = conn.execute(
                    """
                    INSERT INTO routing_rules (name, department_id, category, keywords_json, priority_boost, rule_priority, is_active, is_fallback, description, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        name, dept_id, (data.get("category") or "").strip(), json.dumps(kws),
                        (data.get("priority_boost") or "").strip(),
                        int(data.get("rule_priority") or 50),
                        1 if data.get("is_active", True) else 0,
                        1 if data.get("is_fallback") else 0,
                        (data.get("description") or "").strip(),
                        utc_now_iso(),
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "ROUTING_RULE_CREATED", "routing_rule", cur.lastrowid, {"name": name}, client_ip)
                return _json_resp(201, {"id": cur.lastrowid})

            m = re.match(r"^/api/admin/routing-rules/(\d+)$", path)
            if method == "PUT" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                rid = int(m.group(1))
                ex = conn.execute("SELECT * FROM routing_rules WHERE id = ?", (rid,)).fetchone()
                if not ex:
                    raise APIError(404, "Routing rule not found.")
                kws = data.get("keywords")
                if isinstance(kws, str):
                    kws = [k.strip() for k in kws.split(",") if k.strip()]
                kws_json = json.dumps(kws) if isinstance(kws, list) else ex["keywords_json"]
                conn.execute(
                    """
                    UPDATE routing_rules
                    SET name = ?, department_id = ?, category = ?, keywords_json = ?, priority_boost = ?,
                        rule_priority = ?, is_active = ?, is_fallback = ?, description = ?
                    WHERE id = ?
                    """,
                    (
                        (data.get("name") or ex["name"]).strip(),
                        int(data.get("department_id") or ex["department_id"]),
                        (data.get("category") if "category" in data else ex["category"]).strip(),
                        kws_json,
                        (data.get("priority_boost") if "priority_boost" in data else ex["priority_boost"]).strip(),
                        int(data.get("rule_priority") or ex["rule_priority"]),
                        1 if data.get("is_active", ex["is_active"]) else 0,
                        1 if data.get("is_fallback", ex["is_fallback"]) else 0,
                        (data.get("description") if "description" in data else ex["description"]).strip(),
                        rid,
                    ),
                )
                log_audit(conn, u["id"], u["full_name"], u["role"], "ROUTING_RULE_UPDATED", "routing_rule", rid, {}, client_ip)
                return _json_resp(200, {"ok": True})

            if method == "DELETE" and m:
                u = _require_role(conn, user, ("admin",), client_ip, path)
                rid = int(m.group(1))
                conn.execute("DELETE FROM routing_rules WHERE id = ?", (rid,))
                log_audit(conn, u["id"], u["full_name"], u["role"], "ROUTING_RULE_DELETED", "routing_rule", rid, {}, client_ip)
                return _json_resp(200, {"ok": True})

            # ==================== ADMIN AUDIT LOGS, SETTINGS & EXPORT ====================
            if method == "GET" and path == "/api/admin/audit-logs":
                _require_role(conn, user, ("admin",), client_ip, path)
                sql = "SELECT * FROM audit_logs WHERE 1=1"
                params = []
                if qs.get("role") and qs["role"] != "all":
                    sql += " AND actor_role = ?"
                    params.append(qs["role"])
                if qs.get("q"):
                    sql += " AND (LOWER(action) LIKE ? OR LOWER(actor_name) LIKE ? OR LOWER(target_id) LIKE ?)"
                    lv = f"%{qs['q'].lower()}%"
                    params.extend([lv, lv, lv])
                sql += " ORDER BY id DESC LIMIT 120"
                return _json_resp(200, {"logs": rows_to_dicts(conn.execute(sql, params).fetchall())})

            if method == "GET" and path == "/api/admin/settings":
                _require_role(conn, user, ("admin",), client_ip, path)
                rows = conn.execute("SELECT key, value, updated_at FROM app_settings").fetchall()
                settings_map = {r["key"]: r["value"] for r in rows}
                return _json_resp(200, {"settings": settings_map, "ai_provider": get_ai_provider_status()})

            if method == "PUT" and path == "/api/admin/settings":
                u = _require_role(conn, user, ("admin",), client_ip, path)
                allowed_keys = {
                    "portal_name", "tagline", "fallback_department_code",
                    "routing_confidence_threshold", "auto_assign_staff", "ticket_auto_refresh_seconds",
                }
                now = utc_now_iso()
                for k, v in data.items():
                    if k in allowed_keys:
                        conn.execute(
                            "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
                            (k, str(v), now),
                        )
                log_audit(conn, u["id"], u["full_name"], u["role"], "SETTINGS_UPDATED", "settings", "global", {"keys": [k for k in data if k in allowed_keys]}, client_ip)
                return _json_resp(200, {"ok": True})

            if method == "GET" and path == "/api/admin/reports/export":
                _require_role(conn, user, ("admin",), client_ip, path)
                rows = conn.execute(
                    """
                    SELECT t.ticket_code, t.title, t.category, d.name AS department, s.full_name AS student,
                           st.full_name AS assigned_staff, t.priority, t.status, t.routing_confidence, t.created_at, t.resolved_at
                    FROM tickets t
                    JOIN departments d ON d.id = t.department_id
                    JOIN users s ON s.id = t.student_id
                    LEFT JOIN users st ON st.id = t.assigned_staff_id
                    ORDER BY t.created_at DESC
                    """
                ).fetchall()
                buf = io.StringIO()
                writer = csv.writer(buf)
                writer.writerow(["Ticket ID", "Title", "Category", "Department", "Student", "Assigned Staff", "Priority", "Status", "Routing Confidence", "Created At", "Resolved At"])
                for r in rows:
                    writer.writerow([r["ticket_code"], r["title"], r["category"], r["department"], r["student"], r["assigned_staff"] or "Unassigned", r["priority"], r["status"], r["routing_confidence"], r["created_at"], r["resolved_at"] or ""])
                return (
                    200,
                    {
                        "Content-Type": "text/csv; charset=utf-8",
                        "Content-Disposition": 'attachment; filename="unicare_tickets_report.csv"',
                    },
                    buf.getvalue().encode("utf-8"),
                )

            # Health check
            if method == "GET" and path == "/api/health":
                depts = conn.execute("SELECT COUNT(*) AS c FROM departments").fetchone()["c"]
                return _json_resp(200, {"status": "ok", "departments": depts, "ai_provider": get_ai_provider_status()})

            raise APIError(404, f"API endpoint not found: {method} {path}", "NOT_FOUND")

    except APIError as e:
        return _json_resp(e.status, {"error": e.message, "code": e.code}, resp_headers)
    except Exception as exc:
        return _json_resp(500, {"error": f"Internal server error: {str(exc)}", "code": "INTERNAL_ERROR"})


def _json_resp(status: int, payload: Dict[str, Any], extra_headers: Optional[Dict[str, str]] = None) -> Tuple[int, Dict[str, str], bytes]:
    hdrs = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"}
    if extra_headers:
        hdrs.update(extra_headers)
    return status, hdrs, json.dumps(payload, ensure_ascii=False).encode("utf-8")
