"""SQLite database schema, helpers, and realistic university seed data."""
import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from .config import DB_PATH, UPLOAD_DIR
from .security import hash_password, make_initials, utc_now_iso

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    short_name TEXT NOT NULL,
    category_group TEXT NOT NULL,
    description TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    sla_hours INTEGER NOT NULL DEFAULT 48,
    icon_key TEXT NOT NULL DEFAULT 'building',
    color_key TEXT NOT NULL DEFAULT 'purple',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    initials TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('student', 'staff', 'admin')),
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    student_id TEXT DEFAULT '',
    course TEXT DEFAULT '',
    academic_department TEXT DEFAULT '',
    semester TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    job_title TEXT DEFAULT '',
    avatar_color TEXT NOT NULL DEFAULT '#7C5CFA',
    is_active INTEGER NOT NULL DEFAULT 1,
    notify_email INTEGER NOT NULL DEFAULT 1,
    notify_inapp INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS routing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT '',
    keywords_json TEXT NOT NULL DEFAULT '[]',
    priority_boost TEXT NOT NULL DEFAULT '',
    rule_priority INTEGER NOT NULL DEFAULT 50,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_fallback INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    student_id INTEGER NOT NULL REFERENCES users(id),
    assigned_staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN (
        'Open', 'Assigned', 'Acknowledged', 'In Progress',
        'Additional Info Requested', 'Resolved', 'Closed'
    )),
    resolution_summary TEXT DEFAULT '',
    routing_confidence REAL NOT NULL DEFAULT 0.0,
    routing_rule_id INTEGER REFERENCES routing_rules(id) ON DELETE SET NULL,
    routing_explanation TEXT DEFAULT '',
    escalated INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    resolved_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS ticket_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    from_status TEXT DEFAULT '',
    to_status TEXT NOT NULL,
    changed_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    note TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ticket_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    from_department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    to_department_id INTEGER NOT NULL REFERENCES departments(id),
    assigned_staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    routing_rule_id INTEGER REFERENCES routing_rules(id) ON DELETE SET NULL,
    confidence REAL NOT NULL DEFAULT 0.0,
    reason TEXT DEFAULT '',
    assigned_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_auto INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ticket_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id),
    message TEXT NOT NULL,
    is_internal INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ticket_attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    uploaded_by_id INTEGER NOT NULL REFERENCES users(id),
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kb_articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    tags_json TEXT NOT NULL DEFAULT '[]',
    is_faq INTEGER NOT NULL DEFAULT 0,
    is_verified INTEGER NOT NULL DEFAULT 1,
    is_published INTEGER NOT NULL DEFAULT 1,
    source_ref TEXT NOT NULL DEFAULT 'University Student Handbook',
    views_count INTEGER NOT NULL DEFAULT 0,
    helpful_count INTEGER NOT NULL DEFAULT 0,
    unhelpful_count INTEGER NOT NULL DEFAULT 0,
    author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_type TEXT DEFAULT '',
    link_id TEXT DEFAULT '',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    target_role TEXT NOT NULL DEFAULT 'all' CHECK(target_role IN ('all', 'student', 'staff')),
    priority TEXT NOT NULL DEFAULT 'Normal' CHECK(priority IN ('Normal', 'Important', 'Urgent')),
    is_pinned INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'New Support Conversation',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK(sender IN ('user', 'assistant')),
    content TEXT NOT NULL,
    sources_json TEXT NOT NULL DEFAULT '[]',
    suggested_department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    suggested_category TEXT DEFAULT '',
    can_escalate INTEGER NOT NULL DEFAULT 0,
    feedback TEXT DEFAULT NULL CHECK(feedback IN ('helpful', 'unhelpful') OR feedback IS NULL),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor_name TEXT DEFAULT 'System',
    actor_role TEXT DEFAULT 'system',
    action TEXT NOT NULL,
    target_type TEXT DEFAULT '',
    target_id TEXT DEFAULT '',
    details_json TEXT NOT NULL DEFAULT '{}',
    ip_address TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tickets_student ON tickets(student_id);
CREATE INDEX IF NOT EXISTS idx_tickets_department ON tickets(department_id);
CREATE INDEX IF NOT EXISTS idx_tickets_staff ON tickets(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_kb_published ON kb_articles(is_published, category);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
"""


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def rows_to_dicts(rows) -> List[Dict[str, Any]]:
    return [dict(r) for r in rows]


def log_audit(
    conn: sqlite3.Connection,
    actor_id: Optional[int],
    actor_name: str,
    actor_role: str,
    action: str,
    target_type: str = "",
    target_id: Any = "",
    details: Optional[Dict[str, Any]] = None,
    ip_address: str = "",
) -> None:
    conn.execute(
        """
        INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, target_type, target_id, details_json, ip_address, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            actor_id,
            actor_name or "System",
            actor_role or "system",
            action,
            target_type,
            str(target_id) if target_id is not None else "",
            json.dumps(details or {}),
            ip_address,
            utc_now_iso(),
        ),
    )


def create_notification(
    conn: sqlite3.Connection,
    user_id: int,
    notif_type: str,
    title: str,
    message: str,
    link_type: str = "",
    link_id: Any = "",
) -> None:
    conn.execute(
        """
        INSERT INTO notifications (user_id, type, title, message, link_type, link_id, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
        """,
        (user_id, notif_type, title, message, link_type, str(link_id or ""), utc_now_iso()),
    )


def next_ticket_code(conn: sqlite3.Connection) -> str:
    row = conn.execute("SELECT MAX(id) AS max_id FROM tickets").fetchone()
    base = 1046
    if row and row["max_id"]:
        # Ensure strictly higher than any existing UC-XXXX number
        codes = conn.execute("SELECT ticket_code FROM tickets").fetchall()
        max_num = base - 1
        for c in codes:
            raw = (c["ticket_code"] or "").replace("UC-", "")
            if raw.isdigit():
                max_num = max(max_num, int(raw))
        return f"UC-{max_num + 1}"
    return f"UC-{base}"


def _days_ago(days: float) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    return dt.strftime("%Y-%m-%d %H:%M:%S")


def init_db() -> None:
    """Create schema and seed initial data if empty."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    with db_session() as conn:
        conn.executescript(SCHEMA_SQL)
        count = conn.execute("SELECT COUNT(*) AS c FROM departments").fetchone()["c"]
        if count == 0:
            _seed_data(conn)


def _seed_data(conn: sqlite3.Connection) -> None:
    now = utc_now_iso()

    # 1. All 12 University Departments
    departments_seed = [
        (
            "ACAD", "Academic Affairs", "Academic", "Academic Support",
            "Course registration, attendance records, timetables, syllabus queries, academic advising, and credit transfers.",
            "academics@unicare.edu", "Academic Block A, Room 204", 24, "book", "purple",
        ),
        (
            "EXAM", "Examinations & Results", "Exams", "Academic Support",
            "Hall tickets, exam timetables, semester grade cards, revaluation requests, supplementary exams, and result portals.",
            "exams@unicare.edu", "Examination Wing, Ground Floor", 24, "award", "purple",
        ),
        (
            "IT", "IT & Technical Support", "IT Support", "IT & Technical Support",
            "Student portal login issues, password resets, campus Wi-Fi, university email, LMS access, and software licenses.",
            "itsupport@unicare.edu", "Tech Centre, Room 102", 12, "monitor", "blue",
        ),
        (
            "FIN", "Finance & Accounts", "Finance", "Financial Aid",
            "Tuition fee payments, pending fee reconciliation, fee receipts, bank refunds, late fee waivers, and billing inquiries.",
            "finance@unicare.edu", "Admin Building, Counter 1-4", 24, "wallet", "green",
        ),
        (
            "SCHOL", "Scholarships & Financial Aid", "Scholarships", "Financial Aid",
            "Merit scholarships, need-based aid, education loan documentation, stipends, and fee concession applications.",
            "scholarships@unicare.edu", "Admin Building, Room 118", 48, "sparkles", "green",
        ),
        (
            "HOSTEL", "Hostel & Accommodation", "Hostel", "Hostel & Campus Facilities",
            "Hostel room allocation, roommate changes, mess cards, hostel maintenance, warden approvals, and leave passes.",
            "hostel@unicare.edu", "Student Residential Complex Office", 24, "home", "amber",
        ),
        (
            "FACIL", "Campus Facilities & Transport", "Facilities", "Hostel & Campus Facilities",
            "University bus passes, shuttle schedules, classroom equipment maintenance, campus parking, and security desk.",
            "facilities@unicare.edu", "Campus Operations Block", 36, "bus", "amber",
        ),
        (
            "ADMIN_SVC", "Registrar & Administrative Services", "Admin Services", "Administrative Services",
            "Bonafide certificates, student ID cards, official transcripts, migration certificates, and general student records.",
            "registrar@unicare.edu", "Main Administrative Block, Window 2", 48, "file-text", "indigo",
        ),
        (
            "WELL", "Student Wellbeing & Counselling", "Wellbeing", "Student Wellbeing",
            "Confidential counselling, stress management, mental health support, medical centre referrals, and accessibility.",
            "wellbeing@unicare.edu", "Wellness Centre, North Lawn", 12, "heart", "pink",
        ),
        (
            "LIB", "Library & Learning Resources", "Library", "Academic Support",
            "Book borrowing & renewals, library fines, remote e-journal access, research databases, and study room bookings.",
            "library@unicare.edu", "Central Library, Help Desk", 24, "library", "indigo",
        ),
        (
            "ADMIT", "Admissions & Enrollment", "Admissions", "Administrative Services",
            "New student enrollment, original document verification, branch transfers, and provisional admission letters.",
            "admissions@unicare.edu", "Admissions Hall, Ground Floor", 36, "user-plus", "blue",
        ),
        (
            "CAREER", "Career Services & Placements", "Placements", "Administrative Services",
            "Campus placement registration, internship NOC letters, resume reviews, and employer verification requests.",
            "placements@unicare.edu", "Career Development Centre, Block C", 48, "briefcase", "pink",
        ),
    ]

    dept_ids: Dict[str, int] = {}
    for row in departments_seed:
        cur = conn.execute(
            """
            INSERT INTO departments (code, name, short_name, category_group, description, contact_email, location, sla_hours, icon_key, color_key, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            """,
            (*row, now),
        )
        dept_ids[row[0]] = cur.lastrowid

    demo_pw = hash_password("Demo@123")

    # 2. Users: Demo Student, Demo Staff, Demo Admin + Students & Staff across all 12 departments
    users_seed = [
        # Demo Student (matches concept image: Ananya Sharma)
        ("student@unicare.edu", demo_pw, "Ananya Sharma", "student", None, "UC2024CS042", "B.Tech Computer Science", "Computer Science & Engineering", "Semester 5", "+91 98765 43210", "Undergraduate Student", "#7C5CFA"),
        # Additional students
        ("rohan.verma@unicare.edu", demo_pw, "Rohan Verma", "student", None, "UC2023EC019", "B.Tech Electronics", "Electronics & Communication", "Semester 7", "+91 98111 22334", "Undergraduate Student", "#5B6BF8"),
        ("priya.patel@unicare.edu", demo_pw, "Priya Patel", "student", None, "UC2025MBA11", "MBA Finance", "School of Management", "Semester 2", "+91 98222 33445", "Postgraduate Student", "#8B5CF6"),
        ("kabir.menon@unicare.edu", demo_pw, "Kabir Menon", "student", None, "UC2024ME088", "B.Tech Mechanical", "Mechanical Engineering", "Semester 5", "+91 98333 44556", "Undergraduate Student", "#6366F1"),
        ("sneha.iyer@unicare.edu", demo_pw, "Sneha Iyer", "student", None, "UC2025DS007", "M.Sc Data Science", "Data Science", "Semester 3", "+91 98444 55667", "Postgraduate Student", "#7C3AED"),

        # Demo Department Staff (matches concept image: Rakesh Kumar, Finance)
        ("staff@unicare.edu", demo_pw, "Rakesh Kumar", "staff", dept_ids["FIN"], "", "", "", "", "+91 90001 10004", "Dept. Staff (Finance)", "#7C5CFA"),
        # Staff for all remaining 11 departments
        ("acad.staff@unicare.edu", demo_pw, "Dr. Kavita Rao", "staff", dept_ids["ACAD"], "", "", "", "", "+91 90001 10001", "Academic Coordinator", "#6C3CE9"),
        ("exam.staff@unicare.edu", demo_pw, "Suresh Deshmukh", "staff", dept_ids["EXAM"], "", "", "", "", "+91 90001 10002", "Controller of Exams Office", "#6C3CE9"),
        ("it.staff@unicare.edu", demo_pw, "Vikram Joshi", "staff", dept_ids["IT"], "", "", "", "", "+91 90001 10003", "IT Support Engineer", "#2563EB"),
        ("schol.staff@unicare.edu", demo_pw, "Neha Kulkarni", "staff", dept_ids["SCHOL"], "", "", "", "", "+91 90001 10005", "Financial Aid Officer", "#16A34A"),
        ("hostel.staff@unicare.edu", demo_pw, "Rajeshwar Singh", "staff", dept_ids["HOSTEL"], "", "", "", "", "+91 90001 10006", "Hostel Warden Office", "#D97706"),
        ("facil.staff@unicare.edu", demo_pw, "Manoj Tiwari", "staff", dept_ids["FACIL"], "", "", "", "", "+91 90001 10007", "Campus Operations Lead", "#D97706"),
        ("registrar.staff@unicare.edu", demo_pw, "Sunita Kapoor", "staff", dept_ids["ADMIN_SVC"], "", "", "", "", "+91 90001 10008", "Assistant Registrar", "#4F46E5"),
        ("well.staff@unicare.edu", demo_pw, "Dr. Aditi Sen", "staff", dept_ids["WELL"], "", "", "", "", "+91 90001 10009", "Student Counsellor", "#DB2777"),
        ("lib.staff@unicare.edu", demo_pw, "Prakash Bhat", "staff", dept_ids["LIB"], "", "", "", "", "+91 90001 10010", "Chief Librarian Desk", "#4F46E5"),
        ("admit.staff@unicare.edu", demo_pw, "Deepa Nair", "staff", dept_ids["ADMIT"], "", "", "", "", "+91 90001 10011", "Admissions Officer", "#2563EB"),
        ("career.staff@unicare.edu", demo_pw, "Arjun Malhotra", "staff", dept_ids["CAREER"], "", "", "", "", "+91 90001 10012", "Placement Coordinator", "#DB2777"),

        # Demo Admin (matches concept image: Admin / Administrator, initials AD)
        ("admin@unicare.edu", demo_pw, "Dr. Meera Nair", "admin", None, "", "", "", "", "+91 90000 00001", "System Administrator", "#6C3CE9"),
    ]

    user_ids: Dict[str, int] = {}
    for email, pw, name, role, dept_id, sid, course, acad_dept, sem, phone, job, color in users_seed:
        initials = "AD" if role == "admin" else make_initials(name)
        cur = conn.execute(
            """
            INSERT INTO users (email, password_hash, full_name, initials, role, department_id, student_id, course, academic_department, semester, phone, job_title, avatar_color, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            """,
            (email, pw, name, initials, role, dept_id, sid, course, acad_dept, sem, phone, job, color, now),
        )
        user_ids[email] = cur.lastrowid

    # 3. Intelligent Department Routing Rules (all 12 departments + fallback)
    routing_seed = [
        ("Fee Payment & Receipts", dept_ids["FIN"], "Financial Aid",
         ["fee", "payment", "receipt", "tuition", "deducted", "refund", "invoice", "pending payment", "challan", "transaction", "billing", "late fee"],
         "High", 95, 0, "Routes fee payment, receipt, pending transaction, and refund issues to Finance & Accounts."),
        ("Scholarships & Education Loans", dept_ids["SCHOL"], "Financial Aid",
         ["scholarship", "stipend", "financial aid", "concession", "loan", "merit", "grant", "fee waiver", "fellowship"],
         "Medium", 92, 0, "Routes scholarship, stipend, and financial aid queries to Scholarships & Financial Aid."),
        ("IT Login, Portal & Wi-Fi", dept_ids["IT"], "IT & Technical Support",
         ["login", "log in", "sign in", "password", "portal", "student account", "wifi", "wi-fi", "email", "lms", "moodle", "account locked", "error 500", "reset", "network", "vpn", "software", "two-factor", "otp"],
         "High", 94, 0, "Routes student portal access, login, Wi-Fi, LMS, and IT troubleshooting to IT & Technical Support."),
        ("Exams, Hall Tickets & Results", dept_ids["EXAM"], "Academic Support",
         ["exam", "hall ticket", "admit card", "result", "semester result", "marks", "grade", "cgpa", "sgpa", "revaluation", "backlog", "supplementary", "marksheet"],
         "High", 93, 0, "Routes hall ticket, semester results, marks, and revaluation issues to Examinations & Results."),
        ("Attendance, Courses & Timetable", dept_ids["ACAD"], "Academic Support",
         ["attendance", "timetable", "syllabus", "course registration", "elective", "credit", "faculty", "advisor", "class schedule", "curriculum"],
         "Medium", 88, 0, "Routes course registration, timetable, syllabus, and attendance matters to Academic Affairs."),
        ("Hostel Rooms & Mess", dept_ids["HOSTEL"], "Hostel & Campus Facilities",
         ["hostel", "room", "roommate", "mess", "warden", "accommodation", "dorm", "water supply", "laundry", "curfew", "hostel leave"],
         "Medium", 90, 0, "Routes hostel allotment, mess, and room maintenance requests to Hostel & Accommodation."),
        ("Transport & Campus Facilities", dept_ids["FACIL"], "Hostel & Campus Facilities",
         ["bus", "shuttle", "transport", "parking", "classroom", "projector", "ac not working", "facility", "maintenance", "security", "lost and found"],
         "Medium", 85, 0, "Routes bus pass, transport, parking, and campus infrastructure issues to Campus Facilities & Transport."),
        ("Certificates, ID Cards & Records", dept_ids["ADMIN_SVC"], "Administrative Services",
         ["bonafide", "certificate", "id card", "transcript", "migration", "character certificate", "name correction", "student record", "attestation", "registrar"],
         "Medium", 91, 0, "Routes bonafide certificates, ID cards, transcripts, and official documents to Registrar & Administrative Services."),
        ("Counselling & Student Wellbeing", dept_ids["WELL"], "Student Wellbeing",
         ["counselling", "counseling", "stress", "anxiety", "mental health", "wellbeing", "medical", "doctor", "accommodation", "disability", "support group", "harassment"],
         "Urgent", 98, 0, "Routes mental health, counselling, medical aid, and wellbeing needs with elevated priority."),
        ("Library & Research Databases", dept_ids["LIB"], "Academic Support",
         ["library", "book", "renewal", "library fine", "journal", "ieee", "springer", "ebook", "study room", "overdue"],
         "Low", 87, 0, "Routes library book, fine, and e-journal queries to Library & Learning Resources."),
        ("Admissions & Enrollment", dept_ids["ADMIT"], "Administrative Services",
         ["admission", "enrollment", "document verification", "branch transfer", "provisional", "seat allotment", "joining", "orientation"],
         "Medium", 86, 0, "Routes admission, enrollment, and document verification requests to Admissions & Enrollment."),
        ("Internships & Placements", dept_ids["CAREER"], "Administrative Services",
         ["placement", "internship", "noc", "resume", "recruiter", "campus drive", "offer letter", "career", "training"],
         "Medium", 89, 0, "Routes placement registration, internship NOCs, and career support to Career Services & Placements."),
        ("General Support Fallback", dept_ids["ADMIN_SVC"], "Administrative Services",
         [], "", 10, 1, "Fallback routing rule when query confidence is below threshold; triaged by Registrar & Administrative Services."),
    ]

    rule_ids: Dict[str, int] = {}
    for name, did, cat, kws, boost, prio, is_fb, desc in routing_seed:
        cur = conn.execute(
            """
            INSERT INTO routing_rules (name, department_id, category, keywords_json, priority_boost, rule_priority, is_active, is_fallback, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
            """,
            (name, did, cat, json.dumps(kws), boost, prio, is_fb, desc, now),
        )
        rule_ids[name] = cur.lastrowid

    # 4. Verified Knowledge Base Articles & FAQs (20 comprehensive verified articles)
    admin_id = user_ids["admin@unicare.edu"]
    kb_seed = [
        (
            "fee-payment-pending-after-deduction",
            "Fee Payment Successful But Portal Shows Pending",
            "What to do when your bank account is debited for semester tuition fees but the student portal still displays Pending.",
            "1. Wait up to 24 hours (1 business day) for the bank payment gateway settlement to sync automatically with the university portal.\n2. Check your bank statement or UPI app and note the 12-digit Transaction / UTR Reference Number.\n3. Log back into the Finance section of the student portal and click 'Verify Payment Status' using your transaction reference.\n4. Do NOT pay a second time while settlement is in progress.\n5. If the status still shows Pending after 24 hours, raise a support request with the Finance & Accounts department and attach your payment receipt or bank screenshot.",
            "Financial Aid", dept_ids["FIN"],
            ["fee", "payment", "pending", "deducted", "transaction", "receipt", "tuition", "finance"],
            1, "Fee Payment Guide — Finance & Accounts Circular FIN-2026-04", 342, 68, 3,
        ),
        (
            "download-fee-receipt",
            "How to Download Official Tuition Fee Receipt",
            "Step-by-step instructions to generate and download your stamped university fee receipt for reimbursement or loan claims.",
            "1. Navigate to Finance & Accounts > Payment History in the Student Portal.\n2. Select the relevant academic semester (e.g., Fall 2026).\n3. Click 'Download Official PDF Receipt' next to the settled transaction.\n4. If your receipt button is greyed out despite a 'Paid' status, wait 2 hours after payment confirmation or submit a Finance support ticket with your Student ID and transaction date.",
            "Financial Aid", dept_ids["FIN"],
            ["receipt", "fee receipt", "download", "invoice", "tax", "finance"],
            1, "Finance FAQ — Student Accounts Manual", 215, 44, 2,
        ),
        (
            "cannot-login-student-account",
            "Cannot Log In to Student Portal or University Account",
            "Troubleshoot invalid password errors, locked student accounts, and university email SSO sign-in problems.",
            "1. Verify you are using your full official university email address (example@unicare.edu) rather than a personal Gmail address.\n2. Check whether Caps Lock is enabled and re-enter your password carefully.\n3. Use the 'Reset Password' flow on the University Identity Portal (id.unicare.edu) with your registered mobile OTP.\n4. Clear your browser cache/cookies or test in an Incognito window.\n5. If your account shows 'Locked due to multiple attempts', wait 15 minutes or submit an IT & Technical Support ticket for immediate manual unlock.",
            "IT & Technical Support", dept_ids["IT"],
            ["login", "password", "locked", "account", "sign in", "sso", "otp", "portal"],
            1, "IT Identity & Access Handbook — Section 2.1", 418, 91, 4,
        ),
        (
            "campus-wifi-eduroam-setup",
            "Connecting to Campus Wi-Fi (UniCare-Secure)",
            "Configure your laptop or smartphone for high-speed campus Wi-Fi across academic blocks and hostels.",
            "1. Select the 'UniCare-Secure' Wi-Fi network on your device.\n2. Choose EAP Method: PEAP and Phase 2 Authentication: MSCHAPV2.\n3. Enter your university email username and your campus portal password.\n4. Accept the trusted university RADIUS certificate when prompted.\n5. If you see 'Authentication Failed' after changing your password, click 'Forget Network' and reconnect with your updated credentials.",
            "IT & Technical Support", dept_ids["IT"],
            ["wifi", "wi-fi", "network", "internet", "eduroam", "connection"],
            0, "IT Network Operations Guide", 189, 39, 2,
        ),
        (
            "apply-bonafide-certificate",
            "How to Apply for a Bonafide Student Certificate",
            "Request an official Bonafide Certificate for bank accounts, passport applications, internships, or education loans.",
            "1. Ensure your current semester enrollment is active and there are no library or fee holds on your profile.\n2. Submit a request under Administrative Services > Bonafide Certificate (or create a ticket routed to Registrar & Administrative Services).\n3. Specify the exact purpose (Bank Account, Passport, Education Loan, Internship, or Visa) and include your Student ID.\n4. Standard processing time is 2 working days. Digitally signed PDFs are delivered via the portal, and physical stamped copies can be collected at Main Administrative Block, Window 2.",
            "Administrative Services", dept_ids["ADMIN_SVC"],
            ["bonafide", "certificate", "registrar", "passport", "bank", "official letter"],
            1, "Registrar Office Service Charter — Doc REG-12", 390, 84, 1,
        ),
        (
            "duplicate-student-id-card",
            "Replacing a Lost or Damaged Student ID Card",
            "Steps to block a lost campus ID card and apply for a replacement smart card.",
            "1. Immediately report the lost card via Registrar & Administrative Services so library and hostel gate access on the old card can be deactivated.\n2. Pay the standard replacement card fee through the Finance portal and save the receipt.\n3. Upload a recent passport-size photograph with a plain light background along with your fee receipt in a replacement request.\n4. Replacement cards are ready for pickup within 3 working days at Main Administrative Block, Window 2.",
            "Administrative Services", dept_ids["ADMIN_SVC"],
            ["id card", "lost id", "smart card", "replacement", "registrar"],
            0, "Registrar Office Guidelines", 146, 31, 1,
        ),
        (
            "download-semester-results",
            "How to Download Semester Results & Provisional Grade Card",
            "Access published semester results, SGPA/CGPA breakdowns, and official provisional grade sheets.",
            "1. Log in to the Examinations Portal using your university credentials.\n2. Open 'Academic Records > Semester Results' and select the completed term.\n3. Click 'Download Provisional Grade Card (PDF)' to save your verified score sheet.\n4. Note: Results may be temporarily withheld if mandatory course feedback forms are incomplete or if there is an examination fee hold.\n5. For grade discrepancies or revaluation applications (open within 7 days of result declaration), raise a ticket with Examinations & Results.",
            "Academic Support", dept_ids["EXAM"],
            ["result", "semester results", "grade card", "marksheet", "cgpa", "sgpa", "download", "marks"],
            1, "Examination Regulations Handbook — Chapter 6", 465, 102, 3,
        ),
        (
            "download-hall-ticket",
            "How to Get Your Examination Hall Ticket (Admit Card)",
            "Eligibility criteria and download steps for end-semester examination hall tickets.",
            "1. Hall tickets are released 7 days before the first scheduled examination date.\n2. Verify you meet the minimum 75% attendance requirement across registered courses and have no pending examination dues.\n3. Go to Examinations > Hall Ticket and click 'Generate & Print Hall Ticket'.\n4. Verify your photograph, subject codes, and exam hall seating carefully.\n5. If your hall ticket is blocked due to an attendance discrepancy or missing subject, contact Examinations & Results immediately.",
            "Academic Support", dept_ids["EXAM"],
            ["hall ticket", "admit card", "exam", "attendance", "seating"],
            1, "Controller of Examinations Notice — EX-2026", 512, 118, 2,
        ),
        (
            "hostel-accommodation-and-maintenance",
            "Hostel Accommodation, Room Changes & Maintenance Requests",
            "Report room maintenance issues, apply for room allotment, or request a hostel room transfer.",
            "1. For urgent plumbing, electrical, or Wi-Fi issues in your hostel room, submit a ticket under Hostel & Campus Facilities specifying your Block, Floor, and Room Number.\n2. Room transfer requests are reviewed at the end of each month based on availability and Warden approval.\n3. For mess card activation or dietary medical adjustments, include your mess roll number and medical note if applicable.\n4. Emergency hostel issues after 8 PM can also be reported directly to the Floor Warden desk.",
            "Hostel & Campus Facilities", dept_ids["HOSTEL"],
            ["hostel", "accommodation", "room", "maintenance", "mess", "warden", "roommate"],
            1, "Hostel Resident Handbook — 2026 Edition", 284, 57, 3,
        ),
        (
            "campus-bus-pass-transport",
            "University Bus Pass Application & Shuttle Timings",
            "How to apply for a semester bus pass, check shuttle routes, and report campus transport issues.",
            "1. Semester bus pass registration opens 10 days before classes begin through Campus Facilities & Transport.\n2. Select your pickup zone and upload your Student ID number to calculate the zone fee.\n3. Digital bus passes appear inside your student profile within 24 hours of payment confirmation.\n4. Campus loop shuttles run every 15 minutes from 7:30 AM to 9:30 PM between Hostels, Academic Blocks, and Central Library.",
            "Hostel & Campus Facilities", dept_ids["FACIL"],
            ["bus", "bus pass", "shuttle", "transport", "parking", "commute"],
            0, "Campus Transport Schedule — Facilities Dept", 163, 34, 1,
        ),
        (
            "attendance-shortage-medical-leave",
            "Attendance Policy & Medical Leave Condonation",
            "Understand minimum attendance rules and how to submit verified medical leave documentation.",
            "1. The university requires a minimum of 75% attendance per course to appear for end-semester examinations.\n2. Students with documented medical emergencies (attendance between 65% and 74%) may apply for medical condonation through Academic Affairs.\n3. Submit a medical certificate from a registered physician along with discharge/prescription records within 5 working days of resuming classes.\n4. Attendance corrections for university-approved sports or hackathon representation require an endorsement letter from the Faculty Coordinator.",
            "Academic Support", dept_ids["ACAD"],
            ["attendance", "medical leave", "shortage", "condonation", "course"],
            1, "Academic Regulations — Clause 4.3", 298, 63, 2,
        ),
        (
            "scholarship-application-renewal",
            "Merit & Need-Based Scholarship Application and Renewal",
            "Eligibility criteria, required documents, and renewal timelines for university scholarships.",
            "1. Merit scholarships are evaluated annually based on CGPA (minimum 8.5 with zero active backlogs).\n2. Need-based financial aid requires current family income verification and bank statements uploaded during the scholarship window.\n3. To track an existing scholarship application or disburse pending stipend credits, raise a request with Scholarships & Financial Aid including your application reference number.\n4. Renewal approvals are reflected directly as fee credits before the next semester billing cycle.",
            "Financial Aid", dept_ids["SCHOL"],
            ["scholarship", "financial aid", "stipend", "merit", "renewal", "loan"],
            1, "Scholarships & Aid Policy — SCH-2026", 274, 55, 2,
        ),
        (
            "student-counselling-wellbeing",
            "Booking a Confidential Counselling Session",
            "Access free, confidential mental health counselling, stress management workshops, and academic wellness support.",
            "1. All enrolled students have access to free, strictly confidential 1-on-1 counselling sessions at the Wellness Centre.\n2. Submit a Wellbeing request (automatically prioritized and visible only to certified Wellbeing Counsellors) or email wellbeing@unicare.edu.\n3. Both in-person (North Lawn Wellness Centre) and secure video appointments are available Monday to Saturday, 9 AM – 6 PM.\n4. If you need immediate urgent emotional support, mark your request as Urgent or visit the Campus Medical & Wellness Desk directly.",
            "Student Wellbeing", dept_ids["WELL"],
            ["counselling", "stress", "anxiety", "mental health", "wellbeing", "support"],
            1, "Student Wellness Charter — Confidential Care", 205, 61, 0,
        ),
        (
            "library-book-renewal-ejournals",
            "Library Book Renewals, Fines & Remote E-Journal Access",
            "Renew borrowed books online, resolve overdue notices, and connect to IEEE/ACM/Springer databases off-campus.",
            "1. Students can borrow up to 6 books for 14 days and renew twice online if no hold is placed by another reader.\n2. For off-campus access to IEEE Xplore, ACM Digital Library, and SpringerLink, sign in via the Library Remote Access portal using your university email.\n3. If a returned book still appears under your account, raise a Library & Learning Resources ticket with the book accession number and return date.",
            "Academic Support", dept_ids["LIB"],
            ["library", "book", "renewal", "fine", "journal", "database", "remote access"],
            0, "Central Library User Guide", 132, 29, 1,
        ),
        (
            "internship-noc-placement-portal",
            "Applying for an Internship NOC & Placement Registration",
            "How to obtain a No Objection Certificate (NOC) for summer/winter internships and activate placement eligibility.",
            "1. Upload your company internship offer letter containing start/end dates, organization address, and role details.\n2. Submit a Career Services & Placements ticket requesting an Internship NOC at least 5 working days before joining.\n3. Final-year students must complete profile verification and resume approval on the Placement Portal before registering for campus recruitment drives.",
            "Administrative Services", dept_ids["CAREER"],
            ["internship", "noc", "placement", "resume", "career", "offer letter"],
            0, "Career Development & Placement Handbook", 178, 41, 1,
        ),
        (
            "admissions-document-verification",
            "Original Document Verification & Enrollment Confirmation",
            "Checklist for newly admitted students completing document verification and provisional-to-permanent enrollment.",
            "1. Carry original Class 10/12 mark sheets, Transfer Certificate, Migration Certificate, and Government Photo ID to Admissions Hall.\n2. If your previous board has not yet issued the Migration Certificate, request a 30-day extension ticket with Admissions & Enrollment.\n3. Permanent Student ID numbers are generated within 48 hours of successful verification.",
            "Administrative Services", dept_ids["ADMIT"],
            ["admission", "document verification", "enrollment", "migration", "provisional"],
            0, "Admissions Onboarding Checklist", 118, 25, 1,
        ),
    ]

    for slug, title, summary, content, cat, did, tags, is_faq, src, views, help_c, unhelp_c in kb_seed:
        conn.execute(
            """
            INSERT INTO kb_articles (slug, title, summary, content, category, department_id, tags_json, is_faq, is_verified, is_published, source_ref, views_count, helpful_count, unhelpful_count, author_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?, ?, ?)
            """,
            (slug, title, summary, content, cat, did, json.dumps(tags), is_faq, src, views, help_c, unhelp_c, admin_id, _days_ago(14), _days_ago(2)),
        )

    # 5. Realistic Support Tickets across ALL 12 Departments (including concept image's Finance tickets!)
    ananya = user_ids["student@unicare.edu"]
    rohan = user_ids["rohan.verma@unicare.edu"]
    priya = user_ids["priya.patel@unicare.edu"]
    kabir = user_ids["kabir.menon@unicare.edu"]
    sneha = user_ids["sneha.iyer@unicare.edu"]

    rakesh = user_ids["staff@unicare.edu"]
    vikram = user_ids["it.staff@unicare.edu"]
    suresh = user_ids["exam.staff@unicare.edu"]
    kavita = user_ids["acad.staff@unicare.edu"]
    neha = user_ids["schol.staff@unicare.edu"]
    rajeshwar = user_ids["hostel.staff@unicare.edu"]
    manoj = user_ids["facil.staff@unicare.edu"]
    sunita = user_ids["registrar.staff@unicare.edu"]
    aditi = user_ids["well.staff@unicare.edu"]
    prakash = user_ids["lib.staff@unicare.edu"]
    deepa = user_ids["admit.staff@unicare.edu"]
    arjun = user_ids["career.staff@unicare.edu"]

    tickets_seed = [
        # Concept image Finance tickets!
        ("UC-1045", "Fee payment status pending",
         "My semester fee payment of Rs. 62,500 via UPI was debited from my bank account yesterday (UTR 434512980112), but the student portal still shows Pending.",
         "Financial Aid", dept_ids["FIN"], ananya, rakesh, "High", "In Progress", "", 0.94, rule_ids["Fee Payment & Receipts"], 0, 1.2, 0.3, None),
        ("UC-1042", "Scholarship application query",
         "I submitted my Merit Scholarship renewal form with my Semester 4 CGPA (9.1) two weeks ago. Could you confirm if the fee credit has been communicated to Finance?",
         "Financial Aid", dept_ids["FIN"], priya, rakesh, "Medium", "Assigned", "", 0.88, rule_ids["Fee Payment & Receipts"], 0, 1.5, 0.8, None),
        ("UC-1038", "Fee receipt not generated",
         "My tuition fee status shows Paid since Monday, but clicking Download Receipt gives an empty file. I need the official receipt for my bank education loan.",
         "Financial Aid", dept_ids["FIN"], rohan, rakesh, "Medium", "In Progress", "", 0.92, rule_ids["Fee Payment & Receipts"], 0, 2.0, 0.6, None),
        ("UC-1035", "Payment failed, amount deducted",
         "The payment gateway timed out during card checkout and my account was debited twice. Please initiate a refund for the duplicate charge.",
         "Financial Aid", dept_ids["FIN"], kabir, rakesh, "High", "Additional Info Requested", "", 0.96, rule_ids["Fee Payment & Receipts"], 1, 2.4, 0.5, None),
        ("UC-1031", "Education loan fee structure letter",
         "Need a signed semester-wise fee structure breakdown from Finance for my SBI Scholar Loan disbursement.",
         "Financial Aid", dept_ids["FIN"], sneha, rakesh, "Low", "Resolved", "Issued digitally signed semester fee structure PDF via portal.", 0.90, rule_ids["Fee Payment & Receipts"], 0, 5.0, 3.0, 3.0),

        # Other 11 departments
        ("UC-1044", "Hall ticket missing elective subject CS504",
         "My end-semester hall ticket was generated today, but my registered elective Machine Learning (CS504) is missing from the subject list.",
         "Academic Support", dept_ids["EXAM"], ananya, suresh, "High", "Assigned", "", 0.95, rule_ids["Exams, Hall Tickets & Results"], 0, 0.8, 0.4, None),
        ("UC-1043", "Bonafide certificate for internship bank account",
         "I need an official Bonafide Certificate addressed to HDFC Bank for opening a student salary/stipend account for my winter internship.",
         "Administrative Services", dept_ids["ADMIN_SVC"], ananya, sunita, "Medium", "Resolved", "Digitally signed Bonafide Certificate #REG-2026-884 issued and uploaded.", 0.96, rule_ids["Certificates, ID Cards & Records"], 0, 4.0, 1.8, 1.8),
        ("UC-1041", "Cannot log in to LMS after password reset",
         "I reset my university password yesterday. Email works fine, but the Moodle LMS portal still rejects my credentials.",
         "IT & Technical Support", dept_ids["IT"], rohan, vikram, "High", "In Progress", "", 0.97, rule_ids["IT Login, Portal & Wi-Fi"], 0, 1.0, 0.2, None),
        ("UC-1040", "Campus Wi-Fi dropping in Hostel Block B",
         "UniCare-Secure disconnects every 10 minutes on the 3rd floor of Hostel Block B since the weekend maintenance.",
         "IT & Technical Support", dept_ids["IT"], kabir, vikram, "Medium", "Resolved", "Replaced faulty access point AP-HB3-02 and verified stable throughput.", 0.93, rule_ids["IT Login, Portal & Wi-Fi"], 0, 6.0, 4.0, 4.0),
        ("UC-1039", "Hostel room water heater repair needed",
         "The hot water geyser in Block C Room 214 has stopped heating since yesterday morning. Requesting maintenance inspection.",
         "Hostel & Campus Facilities", dept_ids["HOSTEL"], kabir, rajeshwar, "Medium", "In Progress", "", 0.91, rule_ids["Hostel Rooms & Mess"], 0, 1.7, 0.5, None),
        ("UC-1037", "Merit scholarship stipend credit status",
         "Approved for the Dean's Merit Scholarship in October; checking when the monthly book stipend will reflect in my student account.",
         "Financial Aid", dept_ids["SCHOL"], sneha, neha, "Medium", "Open", "", 0.94, rule_ids["Scholarships & Education Loans"], 0, 0.9, 0.9, None),
        ("UC-1036", "Attendance correction for national hackathon",
         "Represented the university at Smart India Hackathon from Dec 2-4. Faculty endorsement letter is ready to update my attendance record.",
         "Academic Support", dept_ids["ACAD"], ananya, kavita, "Low", "Closed", "Attendance updated for Dec 2-4 across 5 registered courses after faculty verification.", 0.89, rule_ids["Attendance, Courses & Timetable"], 0, 8.0, 5.5, 5.5),
        ("UC-1034", "Semester bus pass Route 4 renewal",
         "Renewed my campus shuttle bus pass for Route 4 (Indiranagar) and paid online, waiting for the digital QR pass to activate.",
         "Hostel & Campus Facilities", dept_ids["FACIL"], priya, manoj, "Low", "Resolved", "Digital bus pass QR activated for Route 4 valid through May 2027.", 0.92, rule_ids["Transport & Campus Facilities"], 0, 7.0, 5.0, 5.0),
        ("UC-1033", "Confidential exam stress counselling appointment",
         "Would like to schedule a confidential 1-on-1 counselling session this week to discuss exam anxiety and time management.",
         "Student Wellbeing", dept_ids["WELL"], priya, aditi, "High", "Acknowledged", "", 0.98, rule_ids["Counselling & Student Wellbeing"], 0, 0.6, 0.2, None),
        ("UC-1032", "IEEE Xplore remote library login error",
         "Unable to access IEEE Xplore journals from off-campus using the Library Remote Access portal; shows session expired.",
         "Academic Support", dept_ids["LIB"], sneha, prakash, "Low", "Resolved", "Synced EZproxy remote library entitlement for M.Sc Data Science cohort.", 0.95, rule_ids["Library & Research Databases"], 0, 6.5, 4.5, 4.5),
        ("UC-1030", "Migration certificate submission extension",
         "My previous university is issuing the physical Migration Certificate next week. Requesting a 15-day extension on enrollment verification.",
         "Administrative Services", dept_ids["ADMIT"], priya, deepa, "Medium", "Resolved", "Granted 15-day provisional verification extension through Dec 25.", 0.91, rule_ids["Admissions & Enrollment"], 0, 9.0, 6.0, 6.0),
        ("UC-1029", "Internship NOC letter for TechCorp",
         "Selected for a 6-month software engineering internship at TechCorp starting January 2027. Requesting official University NOC letter.",
         "Administrative Services", dept_ids["CAREER"], rohan, arjun, "Medium", "In Progress", "", 0.96, rule_ids["Internships & Placements"], 0, 1.3, 0.4, None),
        ("UC-1028", "Duplicate library fine notice on returned book",
         "Returned 'Operating System Concepts' on Dec 1 at the self-check kiosk, but the portal still shows an overdue fine of Rs. 40.",
         "Academic Support", dept_ids["LIB"], ananya, prakash, "Low", "Resolved", "Verified book on shelf; waived Rs. 40 system fine completely.", 0.94, rule_ids["Library & Research Databases"], 0, 10.0, 8.0, 8.0),
    ]

    ticket_ids: Dict[str, int] = {}
    for (
        code, title, desc, cat, did, sid, staff_id, prio, status, res_sum,
        conf, rid, esc, c_ago, u_ago, r_ago
    ) in tickets_seed:
        c_at = _days_ago(c_ago)
        u_at = _days_ago(u_ago)
        r_at = _days_ago(r_ago) if r_ago is not None else None
        cur = conn.execute(
            """
            INSERT INTO tickets (ticket_code, title, description, category, department_id, student_id, assigned_staff_id, priority, status, resolution_summary, routing_confidence, routing_rule_id, routing_explanation, escalated, created_at, updated_at, resolved_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                code, title, desc, cat, did, sid, staff_id, prio, status, res_sum,
                conf, rid, f"Auto-routed via intelligent rule engine ({int(conf*100)}% confidence).",
                esc, c_at, u_at, r_at,
            ),
        )
        tid = cur.lastrowid
        ticket_ids[code] = tid

        # Status history timeline
        conn.execute(
            "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, '', 'Open', ?, 'Ticket submitted by student.', ?)",
            (tid, sid, c_at),
        )
        if status != "Open":
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Open', 'Assigned', ?, 'Automatically routed and assigned to department staff.', ?)",
                (tid, staff_id, c_at),
            )
        if status in ("Acknowledged", "In Progress", "Additional Info Requested", "Resolved", "Closed"):
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Assigned', 'Acknowledged', ?, 'Department staff acknowledged request.', ?)",
                (tid, staff_id, _days_ago(max(u_ago + 0.1, 0.05))),
            )
        if status in ("In Progress", "Additional Info Requested", "Resolved", "Closed"):
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Acknowledged', 'In Progress', ?, 'Investigation and processing started.', ?)",
                (tid, staff_id, u_at),
            )
        if status == "Additional Info Requested":
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'In Progress', 'Additional Info Requested', ?, 'Requested bank statement screenshot to process duplicate refund.', ?)",
                (tid, staff_id, u_at),
            )
        if status in ("Resolved", "Closed"):
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'In Progress', 'Resolved', ?, ?, ?)",
                (tid, staff_id, res_sum or "Issue resolved.", r_at or u_at),
            )
        if status == "Closed":
            conn.execute(
                "INSERT INTO ticket_status_history (ticket_id, from_status, to_status, changed_by_id, note, created_at) VALUES (?, 'Resolved', 'Closed', ?, 'Ticket closed after student confirmation.', ?)",
                (tid, sid, u_at),
            )

        # Routing assignment history
        conn.execute(
            """
            INSERT INTO ticket_assignments (ticket_id, from_department_id, to_department_id, assigned_staff_id, routing_rule_id, confidence, reason, assigned_by_id, is_auto, created_at)
            VALUES (?, NULL, ?, ?, ?, ?, 'Intelligent rule-based department routing', NULL, 1, ?)
            """,
            (tid, did, staff_id, rid, conf, c_at),
        )

    # 6. Realistic Staff & Student Responses on Key Tickets
    responses_seed = [
        (ticket_ids["UC-1045"], rakesh, "Hello Ananya, we have received your UTR reference 434512980112 and raised a settlement verification batch with the payment gateway. Your fee status will update once the bank reconciliation clears within a few hours.", 0, _days_ago(0.4)),
        (ticket_ids["UC-1045"], rakesh, "Internal note: Matched UTR in Razorpay batch #RB-9941; awaiting nightly ERP sync.", 1, _days_ago(0.35)),
        (ticket_ids["UC-1043"], sunita, "Hello Ananya, your Bonafide Certificate (#REG-2026-884) for HDFC Bank has been approved and digitally signed. You can download it from your student records or collect a stamped hard copy from Window 2.", 0, _days_ago(1.8)),
        (ticket_ids["UC-1035"], rakesh, "Hi Kabir, we see two authorization attempts on your card. Please upload a PDF/screenshot of your bank statement showing both debits so we can fast-track the refund reversal.", 0, _days_ago(0.5)),
        (ticket_ids["UC-1041"], vikram, "Hi Rohan, we are resyncing your LDAP password hash with Moodle SSO. Please try signing in again in 15 minutes and let us know if the error persists.", 0, _days_ago(0.2)),
        (ticket_ids["UC-1033"], aditi, "Hello Priya, thank you for reaching out. I have reserved a confidential 45-minute slot for you tomorrow at 3:00 PM at Wellness Centre Room 2 (or via video call if you prefer). Please reply with your preference.", 0, _days_ago(0.2)),
    ]
    for tid, aid, msg, is_int, created in responses_seed:
        conn.execute(
            "INSERT INTO ticket_responses (ticket_id, author_id, message, is_internal, created_at) VALUES (?, ?, ?, ?, ?)",
            (tid, aid, msg, is_int, created),
        )

    # 7. Notifications (matches concept image: 2 unread for Ananya, 3+ unread for Rakesh!)
    notifs_seed = [
        (ananya, "staff_reply", "Finance Staff Replied to UC-1045", "Rakesh Kumar posted an update on your fee payment reconciliation request.", "ticket", str(ticket_ids["UC-1045"]), 0, _days_ago(0.3)),
        (ananya, "ticket_assigned", "Ticket UC-1044 Assigned to Examinations", "Your hall ticket elective request has been assigned to Suresh Deshmukh.", "ticket", str(ticket_ids["UC-1044"]), 0, _days_ago(0.7)),
        (ananya, "ticket_resolved", "Bonafide Certificate Ready (UC-1043)", "Registrar & Administrative Services has resolved your bonafide certificate request.", "ticket", str(ticket_ids["UC-1043"]), 1, _days_ago(1.8)),
        (rakesh, "ticket_assigned", "High Priority Ticket UC-1045 Assigned", "Ananya Sharma reported a pending semester fee payment after UPI debit.", "ticket", str(ticket_ids["UC-1045"]), 0, _days_ago(1.2)),
        (rakesh, "ticket_assigned", "New Scholarship Query UC-1042", "Priya Patel submitted a scholarship fee credit inquiry.", "ticket", str(ticket_ids["UC-1042"]), 0, _days_ago(1.5)),
        (rakesh, "escalation", "Escalated Duplicate Charge UC-1035", "Kabir Menon's duplicate payment issue requires refund verification.", "ticket", str(ticket_ids["UC-1035"]), 0, _days_ago(2.0)),
        (admin_id, "announcement", "UniCare Portal Operational", "All 12 university departments and intelligent routing rules are active.", "dashboard", "", 0, _days_ago(0.5)),
    ]
    for uid, ntype, title, msg, ltype, lid, is_read, created in notifs_seed:
        conn.execute(
            "INSERT INTO notifications (user_id, type, title, message, link_type, link_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (uid, ntype, title, msg, ltype, lid, is_read, created),
        )

    # 8. University Announcements
    announcements_seed = [
        ("End-Semester Hall Tickets Now Available", "Students with 75%+ attendance can download their Fall 2026 examination hall tickets from the Examinations Portal. Contact Examinations & Results for any missing electives.", "student", "Important", 1, admin_id, _days_ago(1.0)),
        ("Fee Settlement Window Notice", "Bank UPI/NEFT fee reconciliations sync automatically every 6 hours. If a payment shows Pending after 24 hours, raise a Finance ticket with your UTR number.", "all", "Normal", 1, admin_id, _days_ago(2.5)),
        ("Staff SLA Reminder: High Priority Tickets", "Department staff are reminded to acknowledge High and Urgent priority tickets within 4 business hours.", "staff", "Important", 0, admin_id, _days_ago(3.0)),
    ]
    for title, body, target, prio, pinned, aid, created in announcements_seed:
        conn.execute(
            "INSERT INTO announcements (title, body, target_role, priority, is_pinned, is_active, author_id, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)",
            (title, body, target, prio, pinned, aid, created),
        )

    # 9. Sample AI Conversation for Ananya (matches the concept image's AI Assistant screen!)
    conv_cur = conn.execute(
        "INSERT INTO ai_conversations (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
        (ananya, "Fee payment pending inquiry", _days_ago(0.2), _days_ago(0.2)),
    )
    conv_id = conv_cur.lastrowid
    conn.execute(
        """
        INSERT INTO ai_messages (conversation_id, sender, content, sources_json, suggested_department_id, suggested_category, can_escalate, created_at)
        VALUES (?, 'user', ?, '[]', NULL, '', 0, ?)
        """,
        (conv_id, "My fee payment was successful but the portal still shows pending. What should I do?", _days_ago(0.2)),
    )
    conn.execute(
        """
        INSERT INTO ai_messages (conversation_id, sender, content, sources_json, suggested_department_id, suggested_category, can_escalate, created_at)
        VALUES (?, 'assistant', ?, ?, ?, 'Financial Aid', 1, ?)
        """,
        (
            conv_id,
            "If your payment is successful but still shows as pending, try these verified steps:\n\n1. Wait for 24 hours for the payment status to update after bank gateway settlement.\n2. Check if your 12-digit Transaction / UTR ID is reflected under Finance > Payment History.\n3. Do not pay a second time while settlement is underway.\n4. If it still shows pending after 24 hours, raise a support request with the Finance & Accounts department and attach your payment receipt.\n\nWould you like me to create a support request for you?",
            json.dumps([
                {"slug": "fee-payment-pending-after-deduction", "title": "Fee Payment Guide"},
                {"slug": "download-fee-receipt", "title": "Finance FAQ"},
            ]),
            dept_ids["FIN"],
            _days_ago(0.19),
        ),
    )

    # 10. Default Application Settings
    settings_seed = [
        ("portal_name", "UniCare"),
        ("tagline", "One Portal. Every Student Need. Faster Support."),
        ("fallback_department_code", "ADMIN_SVC"),
        ("routing_confidence_threshold", "0.35"),
        ("auto_assign_staff", "true"),
        ("ticket_auto_refresh_seconds", "10"),
    ]
    for k, v in settings_seed:
        conn.execute(
            "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)",
            (k, v, now),
        )

    # 11. Initial Audit Logs
    log_audit(conn, admin_id, "Dr. Meera Nair", "admin", "SYSTEM_INITIALIZED", "system", "unicare", {"departments": 12, "kb_articles": len(kb_seed)})
    log_audit(conn, rakesh, "Rakesh Kumar", "staff", "TICKET_UPDATED", "ticket", "UC-1045", {"status": "In Progress", "department": "Finance & Accounts"})
    log_audit(conn, sunita, "Sunita Kapoor", "staff", "TICKET_RESOLVED", "ticket", "UC-1043", {"status": "Resolved", "department": "Registrar & Administrative Services"})
