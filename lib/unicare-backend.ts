import crypto from "crypto";
import fs from "fs";
import path from "path";

/* ==========================================================================
   Types
   ========================================================================== */
export type Role = "student" | "staff" | "admin";

export interface Department {
  id: number;
  code: string;
  name: string;
  short_name: string;
  category_group: string;
  description: string;
  contact_email: string;
  location: string;
  sla_hours: number;
  icon_key: string;
  color_key: string;
  is_active: number;
  created_at: string;
}

export interface UserRecord {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  initials: string;
  role: Role;
  department_id: number | null;
  student_id: string;
  course: string;
  academic_department: string;
  semester: string;
  phone: string;
  job_title: string;
  avatar_color: string;
  is_active: number;
  notify_email: number;
  notify_inapp: number;
  created_at: string;
}

export interface RoutingRule {
  id: number;
  name: string;
  department_id: number;
  category: string;
  keywords: string[];
  priority_boost: string;
  rule_priority: number;
  is_active: number;
  is_fallback: number;
  description: string;
  created_at: string;
}

export interface TicketRecord {
  id: number;
  ticket_code: string;
  title: string;
  description: string;
  category: string;
  department_id: number;
  student_id: number;
  assigned_staff_id: number | null;
  priority: "Low" | "Medium" | "High" | "Urgent";
  status:
    | "Open"
    | "Assigned"
    | "Acknowledged"
    | "In Progress"
    | "Additional Info Requested"
    | "Resolved"
    | "Closed";
  resolution_summary: string;
  routing_confidence: number;
  routing_rule_id: number | null;
  routing_explanation: string;
  escalated: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface StatusHistory {
  id: number;
  ticket_id: number;
  from_status: string;
  to_status: string;
  changed_by_id: number | null;
  note: string;
  created_at: string;
}

export interface TicketAssignment {
  id: number;
  ticket_id: number;
  from_department_id: number | null;
  to_department_id: number;
  assigned_staff_id: number | null;
  routing_rule_id: number | null;
  confidence: number;
  reason: string;
  assigned_by_id: number | null;
  is_auto: number;
  created_at: string;
}

export interface TicketResponse {
  id: number;
  ticket_id: number;
  author_id: number;
  message: string;
  is_internal: number;
  created_at: string;
}

export interface TicketAttachment {
  id: number;
  ticket_id: number;
  uploaded_by_id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  content_base64: string;
  created_at: string;
}

export interface KBArticle {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  department_id: number;
  tags: string[];
  is_faq: number;
  is_verified: number;
  is_published: number;
  source_ref: string;
  views_count: number;
  helpful_count: number;
  unhelpful_count: number;
  author_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  link_type: string;
  link_id: string;
  is_read: number;
  created_at: string;
}

export interface AnnouncementRecord {
  id: number;
  title: string;
  body: string;
  target_role: "all" | "student" | "staff";
  priority: "Normal" | "Important" | "Urgent";
  is_pinned: number;
  is_active: number;
  author_id: number | null;
  created_at: string;
}

export interface AIConversation {
  id: number;
  user_id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface VisualDetectiveReport {
  mode: "gemini_vision" | "unavailable";
  filename: string;
  problem_detected: string;
  what_error_means: string;
  possible_cause: string;
  recommended_solution: string[];
  clearly_visible: string[];
  likely_interpretations: string[];
  unverifiable_from_screenshot: string[];
  relevant_department: string;
  department_id: number | null;
  department_code: string;
  category: string;
  follow_up_prompts: string[];
  error_code?: string;
  error_message?: string;
}

export interface AIMessage {
  id: number;
  conversation_id: number;
  sender: "user" | "assistant";
  content: string;
  sources: Array<{ id?: number; slug: string; title: string; source_ref?: string; department_name?: string }>;
  suggested_department_id: number | null;
  suggested_category: string;
  can_escalate: number;
  feedback: "helpful" | "unhelpful" | null;
  created_at: string;
  detective_report?: VisualDetectiveReport | null;
}

export interface AuditLog {
  id: number;
  actor_id: number | null;
  actor_name: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string;
  details_json: string;
  ip_address: string;
  created_at: string;
}

export interface UniCareStore {
  nextId: Record<string, number>;
  departments: Department[];
  users: UserRecord[];
  revokedTokens: string[];
  routing_rules: RoutingRule[];
  tickets: TicketRecord[];
  ticket_status_history: StatusHistory[];
  ticket_assignments: TicketAssignment[];
  ticket_responses: TicketResponse[];
  ticket_attachments: TicketAttachment[];
  kb_articles: KBArticle[];
  notifications: NotificationRecord[];
  announcements: AnnouncementRecord[];
  ai_conversations: AIConversation[];
  ai_messages: AIMessage[];
  audit_logs: AuditLog[];
  settings: Record<string, string>;
}

export class APIError extends Error {
  status: number;
  code: string;
  constructor(status: number, message: string, code = "ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/* ==========================================================================
   Constants & Security Helpers
   ========================================================================== */
const SESSION_COOKIE_NAME = "unicare_session";
const SESSION_TTL_SECONDS = 72 * 3600;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTS = new Set([".pdf", ".png", ".jpg", ".jpeg", ".gif", ".txt", ".doc", ".docx", ".csv"]);
const TICKET_STATUSES = [
  "Open",
  "Assigned",
  "Acknowledged",
  "In Progress",
  "Additional Info Requested",
  "Resolved",
  "Closed",
] as const;
const TICKET_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;

function utcNowIso(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400 * 1000).toISOString().replace("T", " ").slice(0, 19);
}

function getSecretKey(): string {
  if (process.env.UNICARE_SECRET_KEY) return process.env.UNICARE_SECRET_KEY;
  // Stable fallback secret across Vercel serverless lambdas & domain aliases
  const seed = process.env.VERCEL_PROJECT_ID || "unicare-portal-signing-key-v2";
  return crypto.createHash("sha256").update(`unicare-hmac:${seed}`).digest("hex");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const dk = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `pbkdf2_sha256$120000$${salt}$${dk}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!password || !stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;
  const dk = crypto.pbkdf2Sync(password, parts[2], iterations, 32, "sha256");
  const expected = Buffer.from(parts[3], "hex");
  if (dk.length !== expected.length) return false;
  return crypto.timingSafeEqual(dk, expected);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createSignedToken(userId: number, role: Role): string {
  const payload = {
    uid: userId,
    role,
    nonce: crypto.randomBytes(12).toString("hex"),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecretKey()).update(b64).digest("hex");
  return `${b64}.${sig}`;
}

function verifySignedToken(token: string): { uid: number; role: Role; exp: number } | null {
  if (!token || !token.includes(".")) return null;
  const [b64, sig] = token.split(".", 2);
  if (!b64 || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecretKey()).update(b64).digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
    if (Number(payload.exp || 0) < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function makeInitials(fullName: string): string {
  const words = (fullName || "U").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  return (words[0] || "UC").slice(0, 2).toUpperCase();
}

function sanitizeFilename(filename: string): { safeName: string; ext: string } {
  let base = path.basename(filename || "attachment.txt").trim();
  base = base.replace(/[^A-Za-z0-9._\- ]+/g, "_");
  if (!base || base.startsWith(".")) base = "attachment.txt";
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_UPLOAD_EXTS.has(ext)) {
    throw new APIError(400, `Unsupported file type '${ext || "none"}'. Allowed: ${[...ALLOWED_UPLOAD_EXTS].sort().join(", ")}`);
  }
  return { safeName: base.slice(0, 120), ext };
}

function guessMime(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".txt": "text/plain",
    ".csv": "text/csv",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  return map[ext] || "application/octet-stream";
}

/* ==========================================================================
   Persistent Store + Seed Data (All 12 Departments)
   ========================================================================== */
const DATA_FILE =
  process.env.UNICARE_DATA_PATH ||
  (process.env.VERCEL ? "/tmp/unicare-data.json" : path.join(process.cwd(), ".unicare-data.json"));

declare global {
  // eslint-disable-next-line no-var
  var __unicareStore: UniCareStore | undefined;
  // eslint-disable-next-line no-var
  var __unicareStoreMtime: number | undefined;
}

function allocId(store: UniCareStore, key: string): number {
  const next = (store.nextId[key] || 0) + 1;
  store.nextId[key] = next;
  return next;
}

function saveStore(store: UniCareStore): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store), "utf8");
    globalThis.__unicareStoreMtime = fs.statSync(DATA_FILE).mtimeMs;
  } catch {
    // Ignore read-only filesystem edge cases; globalThis retains live state in warm runtime
  }
}

function createSeededStore(): UniCareStore {
  const now = utcNowIso();
  const store: UniCareStore = {
    nextId: {},
    departments: [],
    users: [],
    revokedTokens: [],
    routing_rules: [],
    tickets: [],
    ticket_status_history: [],
    ticket_assignments: [],
    ticket_responses: [],
    ticket_attachments: [],
    kb_articles: [],
    notifications: [],
    announcements: [],
    ai_conversations: [],
    ai_messages: [],
    audit_logs: [],
    settings: {
      portal_name: "UniCare",
      tagline: "One Portal. Every Student Need. Faster Support.",
      fallback_department_code: "ADMIN_SVC",
      routing_confidence_threshold: "0.35",
      auto_assign_staff: "true",
      ticket_auto_refresh_seconds: "10",
    },
  };

  // 1. All 12 University Departments
  const deptDefs = [
    ["ACAD", "Academic Affairs", "Academic", "Academic Support", "Course registration, attendance records, timetables, syllabus queries, academic advising, and credit transfers.", "academics@unicare.edu", "Academic Block A, Room 204", 24, "book", "purple"],
    ["EXAM", "Examinations & Results", "Exams", "Academic Support", "Hall tickets, exam timetables, semester grade cards, revaluation requests, supplementary exams, and result portals.", "exams@unicare.edu", "Examination Wing, Ground Floor", 24, "award", "purple"],
    ["IT", "IT & Technical Support", "IT Support", "IT & Technical Support", "Student portal login issues, password resets, campus Wi-Fi, university email, LMS access, and software licenses.", "itsupport@unicare.edu", "Tech Centre, Room 102", 12, "monitor", "blue"],
    ["FIN", "Finance & Accounts", "Finance", "Financial Aid", "Tuition fee payments, pending fee reconciliation, fee receipts, bank refunds, late fee waivers, and billing inquiries.", "finance@unicare.edu", "Admin Building, Counter 1-4", 24, "wallet", "green"],
    ["SCHOL", "Scholarships & Financial Aid", "Scholarships", "Financial Aid", "Merit scholarships, need-based aid, education loan documentation, stipends, and fee concession applications.", "scholarships@unicare.edu", "Admin Building, Room 118", 48, "sparkles", "green"],
    ["HOSTEL", "Hostel & Accommodation", "Hostel", "Hostel & Campus Facilities", "Hostel room allocation, roommate changes, mess cards, hostel maintenance, warden approvals, and leave passes.", "hostel@unicare.edu", "Student Residential Complex Office", 24, "home", "amber"],
    ["FACIL", "Campus Facilities & Transport", "Facilities", "Hostel & Campus Facilities", "University bus passes, shuttle schedules, classroom equipment maintenance, campus parking, and security desk.", "facilities@unicare.edu", "Campus Operations Block", 36, "bus", "amber"],
    ["ADMIN_SVC", "Registrar & Administrative Services", "Admin Services", "Administrative Services", "Bonafide certificates, student ID cards, official transcripts, migration certificates, and general student records.", "registrar@unicare.edu", "Main Administrative Block, Window 2", 48, "file-text", "indigo"],
    ["WELL", "Student Wellbeing & Counselling", "Wellbeing", "Student Wellbeing", "Confidential counselling, stress management, mental health support, medical centre referrals, and accessibility.", "wellbeing@unicare.edu", "Wellness Centre, North Lawn", 12, "heart", "pink"],
    ["LIB", "Library & Learning Resources", "Library", "Academic Support", "Book borrowing & renewals, library fines, remote e-journal access, research databases, and study room bookings.", "library@unicare.edu", "Central Library, Help Desk", 24, "library", "indigo"],
    ["ADMIT", "Admissions & Enrollment", "Admissions", "Administrative Services", "New student enrollment, original document verification, branch transfers, and provisional admission letters.", "admissions@unicare.edu", "Admissions Hall, Ground Floor", 36, "user-plus", "blue"],
    ["CAREER", "Career Services & Placements", "Placements", "Administrative Services", "Campus placement registration, internship NOC letters, resume reviews, and employer verification requests.", "placements@unicare.edu", "Career Development Centre, Block C", 48, "briefcase", "pink"],
  ] as const;

  const dMap: Record<string, number> = {};
  for (const [code, name, short_name, category_group, description, contact_email, location, sla_hours, icon_key, color_key] of deptDefs) {
    const id = allocId(store, "departments");
    store.departments.push({ id, code, name, short_name, category_group, description, contact_email, location, sla_hours, icon_key, color_key, is_active: 1, created_at: now });
    dMap[code] = id;
  }

  // 2. Users (Demo Student, Staff across all 12 depts, Admin)
  const demoPw = hashPassword("Demo@123");
  const userDefs: Array<[string, string, Role, number | null, string, string, string, string, string, string, string]> = [
    ["student@unicare.edu", "Ananya Sharma", "student", null, "UC2024CS042", "B.Tech Computer Science", "Computer Science & Engineering", "Semester 5", "+91 98765 43210", "Undergraduate Student", "#7C5CFA"],
    ["rohan.verma@unicare.edu", "Rohan Verma", "student", null, "UC2023EC019", "B.Tech Electronics", "Electronics & Communication", "Semester 7", "+91 98111 22334", "Undergraduate Student", "#5B6BF8"],
    ["priya.patel@unicare.edu", "Priya Patel", "student", null, "UC2025MBA11", "MBA Finance", "School of Management", "Semester 2", "+91 98222 33445", "Postgraduate Student", "#8B5CF6"],
    ["kabir.menon@unicare.edu", "Kabir Menon", "student", null, "UC2024ME088", "B.Tech Mechanical", "Mechanical Engineering", "Semester 5", "+91 98333 44556", "Undergraduate Student", "#6366F1"],
    ["sneha.iyer@unicare.edu", "Sneha Iyer", "student", null, "UC2025DS007", "M.Sc Data Science", "Data Science", "Semester 3", "+91 98444 55667", "Postgraduate Student", "#7C3AED"],

    ["staff@unicare.edu", "Rakesh Kumar", "staff", dMap.FIN, "", "", "", "", "+91 90001 10004", "Dept. Staff (Finance)", "#7C5CFA"],
    ["acad.staff@unicare.edu", "Dr. Kavita Rao", "staff", dMap.ACAD, "", "", "", "", "+91 90001 10001", "Academic Coordinator", "#6C3CE9"],
    ["exam.staff@unicare.edu", "Suresh Deshmukh", "staff", dMap.EXAM, "", "", "", "", "+91 90001 10002", "Controller of Exams Office", "#6C3CE9"],
    ["it.staff@unicare.edu", "Vikram Joshi", "staff", dMap.IT, "", "", "", "", "+91 90001 10003", "IT Support Engineer", "#2563EB"],
    ["schol.staff@unicare.edu", "Neha Kulkarni", "staff", dMap.SCHOL, "", "", "", "", "+91 90001 10005", "Financial Aid Officer", "#16A34A"],
    ["hostel.staff@unicare.edu", "Rajeshwar Singh", "staff", dMap.HOSTEL, "", "", "", "", "+91 90001 10006", "Hostel Warden Office", "#D97706"],
    ["facil.staff@unicare.edu", "Manoj Tiwari", "staff", dMap.FACIL, "", "", "", "", "+91 90001 10007", "Campus Operations Lead", "#D97706"],
    ["registrar.staff@unicare.edu", "Sunita Kapoor", "staff", dMap.ADMIN_SVC, "", "", "", "", "+91 90001 10008", "Assistant Registrar", "#4F46E5"],
    ["well.staff@unicare.edu", "Dr. Aditi Sen", "staff", dMap.WELL, "", "", "", "", "+91 90001 10009", "Student Counsellor", "#DB2777"],
    ["lib.staff@unicare.edu", "Prakash Bhat", "staff", dMap.LIB, "", "", "", "", "+91 90001 10010", "Chief Librarian Desk", "#4F46E5"],
    ["admit.staff@unicare.edu", "Deepa Nair", "staff", dMap.ADMIT, "", "", "", "", "+91 90001 10011", "Admissions Officer", "#2563EB"],
    ["career.staff@unicare.edu", "Arjun Malhotra", "staff", dMap.CAREER, "", "", "", "", "+91 90001 10012", "Placement Coordinator", "#DB2777"],

    ["admin@unicare.edu", "Dr. Meera Nair", "admin", null, "", "", "", "", "+91 90000 00001", "System Administrator", "#6C3CE9"],
  ];

  const uMap: Record<string, number> = {};
  for (const [email, full_name, role, department_id, student_id, course, academic_department, semester, phone, job_title, avatar_color] of userDefs) {
    const id = allocId(store, "users");
    store.users.push({
      id, email, password_hash: demoPw, full_name,
      initials: role === "admin" ? "AD" : makeInitials(full_name),
      role, department_id, student_id, course, academic_department, semester, phone, job_title, avatar_color,
      is_active: 1, notify_email: 1, notify_inapp: 1, created_at: now,
    });
    uMap[email] = id;
  }

  // 3. Routing Rules (all 12 departments + fallback)
  const ruleDefs: Array<[string, number, string, string[], string, number, number, string]> = [
    ["Fee Payment & Receipts", dMap.FIN, "Financial Aid", ["fee", "payment", "receipt", "tuition", "deducted", "refund", "invoice", "pending payment", "challan", "transaction", "billing", "late fee"], "High", 95, 0, "Routes fee payment, receipt, pending transaction, and refund issues to Finance & Accounts."],
    ["Scholarships & Education Loans", dMap.SCHOL, "Financial Aid", ["scholarship", "stipend", "financial aid", "concession", "loan", "merit", "grant", "fee waiver", "fellowship"], "Medium", 92, 0, "Routes scholarship, stipend, and financial aid queries to Scholarships & Financial Aid."],
    ["IT Login, Portal & Wi-Fi", dMap.IT, "IT & Technical Support", ["login", "log in", "sign in", "password", "portal", "student account", "wifi", "wi-fi", "email", "lms", "moodle", "account locked", "error 500", "reset", "network", "vpn", "software", "two-factor", "otp"], "High", 94, 0, "Routes student portal access, login, Wi-Fi, LMS, and IT troubleshooting to IT & Technical Support."],
    ["Exams, Hall Tickets & Results", dMap.EXAM, "Academic Support", ["exam", "hall ticket", "admit card", "result", "semester result", "marks", "grade", "cgpa", "sgpa", "revaluation", "backlog", "supplementary", "marksheet"], "High", 93, 0, "Routes hall ticket, semester results, marks, and revaluation issues to Examinations & Results."],
    ["Attendance, Courses & Timetable", dMap.ACAD, "Academic Support", ["attendance", "timetable", "syllabus", "course registration", "elective", "credit", "faculty", "advisor", "class schedule", "curriculum"], "Medium", 88, 0, "Routes course registration, timetable, syllabus, and attendance matters to Academic Affairs."],
    ["Hostel Rooms & Mess", dMap.HOSTEL, "Hostel & Campus Facilities", ["hostel", "room", "roommate", "mess", "warden", "accommodation", "dorm", "water supply", "laundry", "curfew", "hostel leave"], "Medium", 90, 0, "Routes hostel allotment, mess, and room maintenance requests to Hostel & Accommodation."],
    ["Transport & Campus Facilities", dMap.FACIL, "Hostel & Campus Facilities", ["bus", "shuttle", "transport", "parking", "classroom", "projector", "ac not working", "facility", "maintenance", "security", "lost and found"], "Medium", 85, 0, "Routes bus pass, transport, parking, and campus infrastructure issues to Campus Facilities & Transport."],
    ["Certificates, ID Cards & Records", dMap.ADMIN_SVC, "Administrative Services", ["bonafide", "certificate", "id card", "transcript", "migration", "character certificate", "name correction", "student record", "attestation", "registrar"], "Medium", 91, 0, "Routes bonafide certificates, ID cards, transcripts, and official documents to Registrar & Administrative Services."],
    ["Counselling & Student Wellbeing", dMap.WELL, "Student Wellbeing", ["counselling", "counseling", "stress", "anxiety", "mental health", "wellbeing", "medical", "doctor", "disability", "support group", "harassment"], "Urgent", 98, 0, "Routes mental health, counselling, medical aid, and wellbeing needs with elevated priority."],
    ["Library & Research Databases", dMap.LIB, "Academic Support", ["library", "book", "renewal", "library fine", "journal", "ieee", "springer", "ebook", "study room", "overdue"], "Low", 87, 0, "Routes library book, fine, and e-journal queries to Library & Learning Resources."],
    ["Admissions & Enrollment", dMap.ADMIT, "Administrative Services", ["admission", "enrollment", "document verification", "branch transfer", "provisional", "seat allotment", "joining", "orientation"], "Medium", 86, 0, "Routes admission, enrollment, and document verification requests to Admissions & Enrollment."],
    ["Internships & Placements", dMap.CAREER, "Administrative Services", ["placement", "internship", "noc", "resume", "recruiter", "campus drive", "offer letter", "career", "training"], "Medium", 89, 0, "Routes placement registration, internship NOCs, and career support to Career Services & Placements."],
    ["General Support Fallback", dMap.ADMIN_SVC, "Administrative Services", [], "", 10, 1, "Fallback routing rule when query confidence is below threshold; triaged by Registrar & Administrative Services."],
  ];

  const rMap: Record<string, number> = {};
  for (const [name, department_id, category, keywords, priority_boost, rule_priority, is_fallback, description] of ruleDefs) {
    const id = allocId(store, "routing_rules");
    store.routing_rules.push({ id, name, department_id, category, keywords, priority_boost, rule_priority, is_active: 1, is_fallback, description, created_at: now });
    rMap[name] = id;
  }

  // 4. Verified Knowledge Base Articles & FAQs (16 comprehensive articles)
  const adminId = uMap["admin@unicare.edu"];
  const kbDefs: Array<[string, string, string, string, string, number, string[], number, string, number, number, number]> = [
    ["fee-payment-pending-after-deduction", "Fee Payment Successful But Portal Shows Pending", "What to do when your bank account is debited for semester tuition fees but the student portal still displays Pending.",
      "1. Wait up to 24 hours (1 business day) for the bank payment gateway settlement to sync automatically with the university portal.\n2. Check your bank statement or UPI app and note the 12-digit Transaction / UTR Reference Number.\n3. Log back into the Finance section of the student portal and click 'Verify Payment Status' using your transaction reference.\n4. Do NOT pay a second time while settlement is in progress.\n5. If the status still shows Pending after 24 hours, raise a support request with the Finance & Accounts department and attach your payment receipt or bank screenshot.",
      "Financial Aid", dMap.FIN, ["fee", "payment", "pending", "deducted", "transaction", "receipt", "tuition", "finance"], 1, "Fee Payment Guide — Finance & Accounts Circular FIN-2026-04", 342, 68, 3],
    ["download-fee-receipt", "How to Download Official Tuition Fee Receipt", "Step-by-step instructions to generate and download your stamped university fee receipt for reimbursement or loan claims.",
      "1. Navigate to Finance & Accounts > Payment History in the Student Portal.\n2. Select the relevant academic semester (e.g., Fall 2026).\n3. Click 'Download Official PDF Receipt' next to the settled transaction.\n4. If your receipt button is greyed out despite a 'Paid' status, wait 2 hours after payment confirmation or submit a Finance support ticket with your Student ID and transaction date.",
      "Financial Aid", dMap.FIN, ["receipt", "fee receipt", "download", "invoice", "tax", "finance"], 1, "Finance FAQ — Student Accounts Manual", 215, 44, 2],
    ["cannot-login-student-account", "Cannot Log In to Student Portal or University Account", "Troubleshoot invalid password errors, locked student accounts, and university email SSO sign-in problems.",
      "1. Verify you are using your full official university email address (example@unicare.edu) rather than a personal Gmail address.\n2. Check whether Caps Lock is enabled and re-enter your password carefully.\n3. Use the 'Reset Password' flow on the University Identity Portal (id.unicare.edu) with your registered mobile OTP.\n4. Clear your browser cache/cookies or test in an Incognito window.\n5. If your account shows 'Locked due to multiple attempts', wait 15 minutes or submit an IT & Technical Support ticket for immediate manual unlock.",
      "IT & Technical Support", dMap.IT, ["login", "log in", "password", "locked", "account", "sign in", "sso", "otp", "portal"], 1, "IT Identity & Access Handbook — Section 2.1", 418, 91, 4],
    ["campus-wifi-eduroam-setup", "Connecting to Campus Wi-Fi (UniCare-Secure)", "Configure your laptop or smartphone for high-speed campus Wi-Fi across academic blocks and hostels.",
      "1. Select the 'UniCare-Secure' Wi-Fi network on your device.\n2. Choose EAP Method: PEAP and Phase 2 Authentication: MSCHAPV2.\n3. Enter your university email username and your campus portal password.\n4. Accept the trusted university RADIUS certificate when prompted.\n5. If you see 'Authentication Failed' after changing your password, click 'Forget Network' and reconnect with your updated credentials.",
      "IT & Technical Support", dMap.IT, ["wifi", "wi-fi", "network", "internet", "eduroam", "connection"], 0, "IT Network Operations Guide", 189, 39, 2],
    ["apply-bonafide-certificate", "How to Apply for a Bonafide Student Certificate", "Request an official Bonafide Certificate for bank accounts, passport applications, internships, or education loans.",
      "1. Ensure your current semester enrollment is active and there are no library or fee holds on your profile.\n2. Submit a request under Administrative Services > Bonafide Certificate (or create a ticket routed to Registrar & Administrative Services).\n3. Specify the exact purpose (Bank Account, Passport, Education Loan, Internship, or Visa) and include your Student ID.\n4. Standard processing time is 2 working days. Digitally signed PDFs are delivered via the portal, and physical stamped copies can be collected at Main Administrative Block, Window 2.",
      "Administrative Services", dMap.ADMIN_SVC, ["bonafide", "certificate", "registrar", "passport", "bank", "official letter"], 1, "Registrar Office Service Charter — Doc REG-12", 390, 84, 1],
    ["duplicate-student-id-card", "Replacing a Lost or Damaged Student ID Card", "Steps to block a lost campus ID card and apply for a replacement smart card.",
      "1. Immediately report the lost card via Registrar & Administrative Services so library and hostel gate access on the old card can be deactivated.\n2. Pay the standard replacement card fee through the Finance portal and save the receipt.\n3. Upload a recent passport-size photograph with a plain light background along with your fee receipt in a replacement request.\n4. Replacement cards are ready for pickup within 3 working days at Main Administrative Block, Window 2.",
      "Administrative Services", dMap.ADMIN_SVC, ["id card", "lost id", "smart card", "replacement", "registrar"], 0, "Registrar Office Guidelines", 146, 31, 1],
    ["download-semester-results", "How to Download Semester Results & Provisional Grade Card", "Access published semester results, SGPA/CGPA breakdowns, and official provisional grade sheets.",
      "1. Log in to the Examinations Portal using your university credentials.\n2. Open 'Academic Records > Semester Results' and select the completed term.\n3. Click 'Download Provisional Grade Card (PDF)' to save your verified score sheet.\n4. Note: Results may be temporarily withheld if mandatory course feedback forms are incomplete or if there is an examination fee hold.\n5. For grade discrepancies or revaluation applications (open within 7 days of result declaration), raise a ticket with Examinations & Results.",
      "Academic Support", dMap.EXAM, ["result", "semester results", "grade card", "marksheet", "cgpa", "sgpa", "download", "marks"], 1, "Examination Regulations Handbook — Chapter 6", 465, 102, 3],
    ["download-hall-ticket", "How to Get Your Examination Hall Ticket (Admit Card)", "Eligibility criteria and download steps for end-semester examination hall tickets.",
      "1. Hall tickets are released 7 days before the first scheduled examination date.\n2. Verify you meet the minimum 75% attendance requirement across registered courses and have no pending examination dues.\n3. Go to Examinations > Hall Ticket and click 'Generate & Print Hall Ticket'.\n4. Verify your photograph, subject codes, and exam hall seating carefully.\n5. If your hall ticket is blocked due to an attendance discrepancy or missing subject, contact Examinations & Results immediately.",
      "Academic Support", dMap.EXAM, ["hall ticket", "admit card", "exam", "attendance", "seating"], 1, "Controller of Examinations Notice — EX-2026", 512, 118, 2],
    ["hostel-accommodation-and-maintenance", "Hostel Accommodation, Room Changes & Maintenance Requests", "Report room maintenance issues, apply for room allotment, or request a hostel room transfer.",
      "1. For urgent plumbing, electrical, or Wi-Fi issues in your hostel room, submit a ticket under Hostel & Campus Facilities specifying your Block, Floor, and Room Number.\n2. Room transfer requests are reviewed at the end of each month based on availability and Warden approval.\n3. For mess card activation or dietary medical adjustments, include your mess roll number and medical note if applicable.\n4. Emergency hostel issues after 8 PM can also be reported directly to the Floor Warden desk.",
      "Hostel & Campus Facilities", dMap.HOSTEL, ["hostel", "accommodation", "room", "maintenance", "mess", "warden", "roommate"], 1, "Hostel Resident Handbook — 2026 Edition", 284, 57, 3],
    ["campus-bus-pass-transport", "University Bus Pass Application & Shuttle Timings", "How to apply for a semester bus pass, check shuttle routes, and report campus transport issues.",
      "1. Semester bus pass registration opens 10 days before classes begin through Campus Facilities & Transport.\n2. Select your pickup zone and upload your Student ID number to calculate the zone fee.\n3. Digital bus passes appear inside your student profile within 24 hours of payment confirmation.\n4. Campus loop shuttles run every 15 minutes from 7:30 AM to 9:30 PM between Hostels, Academic Blocks, and Central Library.",
      "Hostel & Campus Facilities", dMap.FACIL, ["bus", "bus pass", "shuttle", "transport", "parking", "commute"], 0, "Campus Transport Schedule — Facilities Dept", 163, 34, 1],
    ["attendance-shortage-medical-leave", "Attendance Policy & Medical Leave Condonation", "Understand minimum attendance rules and how to submit verified medical leave documentation.",
      "1. The university requires a minimum of 75% attendance per course to appear for end-semester examinations.\n2. Students with documented medical emergencies (attendance between 65% and 74%) may apply for medical condonation through Academic Affairs.\n3. Submit a medical certificate from a registered physician along with discharge/prescription records within 5 working days of resuming classes.\n4. Attendance corrections for university-approved sports or hackathon representation require an endorsement letter from the Faculty Coordinator.",
      "Academic Support", dMap.ACAD, ["attendance", "medical leave", "shortage", "condonation", "course"], 1, "Academic Regulations — Clause 4.3", 298, 63, 2],
    ["scholarship-application-renewal", "Merit & Need-Based Scholarship Application and Renewal", "Eligibility criteria, required documents, and renewal timelines for university scholarships.",
      "1. Merit scholarships are evaluated annually based on CGPA (minimum 8.5 with zero active backlogs).\n2. Need-based financial aid requires current family income verification and bank statements uploaded during the scholarship window.\n3. To track an existing scholarship application or disburse pending stipend credits, raise a request with Scholarships & Financial Aid including your application reference number.\n4. Renewal approvals are reflected directly as fee credits before the next semester billing cycle.",
      "Financial Aid", dMap.SCHOL, ["scholarship", "financial aid", "stipend", "merit", "renewal", "loan"], 1, "Scholarships & Aid Policy — SCH-2026", 274, 55, 2],
    ["student-counselling-wellbeing", "Booking a Confidential Counselling Session", "Access free, confidential mental health counselling, stress management workshops, and academic wellness support.",
      "1. All enrolled students have access to free, strictly confidential 1-on-1 counselling sessions at the Wellness Centre.\n2. Submit a Wellbeing request (automatically prioritized and visible only to certified Wellbeing Counsellors) or email wellbeing@unicare.edu.\n3. Both in-person (North Lawn Wellness Centre) and secure video appointments are available Monday to Saturday, 9 AM – 6 PM.\n4. If you need immediate urgent emotional support, mark your request as Urgent or visit the Campus Medical & Wellness Desk directly.",
      "Student Wellbeing", dMap.WELL, ["counselling", "stress", "anxiety", "mental health", "wellbeing", "support"], 1, "Student Wellness Charter — Confidential Care", 205, 61, 0],
    ["library-book-renewal-ejournals", "Library Book Renewals, Fines & Remote E-Journal Access", "Renew borrowed books online, resolve overdue notices, and connect to IEEE/ACM/Springer databases off-campus.",
      "1. Students can borrow up to 6 books for 14 days and renew twice online if no hold is placed by another reader.\n2. For off-campus access to IEEE Xplore, ACM Digital Library, and SpringerLink, sign in via the Library Remote Access portal using your university email.\n3. If a returned book still appears under your account, raise a Library & Learning Resources ticket with the book accession number and return date.",
      "Academic Support", dMap.LIB, ["library", "book", "renewal", "fine", "journal", "database", "remote access"], 0, "Central Library User Guide", 132, 29, 1],
    ["internship-noc-placement-portal", "Applying for an Internship NOC & Placement Registration", "How to obtain a No Objection Certificate (NOC) for summer/winter internships and activate placement eligibility.",
      "1. Upload your company internship offer letter containing start/end dates, organization address, and role details.\n2. Submit a Career Services & Placements ticket requesting an Internship NOC at least 5 working days before joining.\n3. Final-year students must complete profile verification and resume approval on the Placement Portal before registering for campus recruitment drives.",
      "Administrative Services", dMap.CAREER, ["internship", "noc", "placement", "resume", "career", "offer letter"], 0, "Career Development & Placement Handbook", 178, 41, 1],
    ["admissions-document-verification", "Original Document Verification & Enrollment Confirmation", "Checklist for newly admitted students completing document verification and provisional-to-permanent enrollment.",
      "1. Carry original Class 10/12 mark sheets, Transfer Certificate, Migration Certificate, and Government Photo ID to Admissions Hall.\n2. If your previous board has not yet issued the Migration Certificate, request a 30-day extension ticket with Admissions & Enrollment.\n3. Permanent Student ID numbers are generated within 48 hours of successful verification.",
      "Administrative Services", dMap.ADMIT, ["admission", "document verification", "enrollment", "migration", "provisional"], 0, "Admissions Onboarding Checklist", 118, 25, 1],
  ];

  for (const [slug, title, summary, content, category, department_id, tags, is_faq, source_ref, views_count, helpful_count, unhelpful_count] of kbDefs) {
    store.kb_articles.push({
      id: allocId(store, "kb_articles"),
      slug, title, summary, content, category, department_id, tags, is_faq,
      is_verified: 1, is_published: 1, source_ref, views_count, helpful_count, unhelpful_count,
      author_id: adminId, created_at: daysAgo(14), updated_at: daysAgo(2),
    });
  }

  // 5. Realistic Support Tickets across all 12 departments
  const ananya = uMap["student@unicare.edu"];
  const rohan = uMap["rohan.verma@unicare.edu"];
  const priya = uMap["priya.patel@unicare.edu"];
  const kabir = uMap["kabir.menon@unicare.edu"];
  const sneha = uMap["sneha.iyer@unicare.edu"];

  const rakesh = uMap["staff@unicare.edu"];
  const vikram = uMap["it.staff@unicare.edu"];
  const suresh = uMap["exam.staff@unicare.edu"];
  const kavita = uMap["acad.staff@unicare.edu"];
  const neha = uMap["schol.staff@unicare.edu"];
  const rajeshwar = uMap["hostel.staff@unicare.edu"];
  const manoj = uMap["facil.staff@unicare.edu"];
  const sunita = uMap["registrar.staff@unicare.edu"];
  const aditi = uMap["well.staff@unicare.edu"];
  const prakash = uMap["lib.staff@unicare.edu"];
  const deepa = uMap["admit.staff@unicare.edu"];
  const arjun = uMap["career.staff@unicare.edu"];

  const ticketDefs: Array<[string, string, string, string, number, number, number, TicketRecord["priority"], TicketRecord["status"], string, number, number, number, number, number, number | null]> = [
    ["UC-1045", "Fee payment status pending", "My semester fee payment of Rs. 62,500 via UPI was debited from my bank account yesterday (UTR 434512980112), but the student portal still shows Pending.", "Financial Aid", dMap.FIN, ananya, rakesh, "High", "In Progress", "", 0.94, rMap["Fee Payment & Receipts"], 0, 1.2, 0.3, null],
    ["UC-1042", "Scholarship application query", "I submitted my Merit Scholarship renewal form with my Semester 4 CGPA (9.1) two weeks ago. Could you confirm if the fee credit has been communicated to Finance?", "Financial Aid", dMap.FIN, priya, rakesh, "Medium", "Assigned", "", 0.88, rMap["Fee Payment & Receipts"], 0, 1.5, 0.8, null],
    ["UC-1038", "Fee receipt not generated", "My tuition fee status shows Paid since Monday, but clicking Download Receipt gives an empty file. I need the official receipt for my bank education loan.", "Financial Aid", dMap.FIN, rohan, rakesh, "Medium", "In Progress", "", 0.92, rMap["Fee Payment & Receipts"], 0, 2.0, 0.6, null],
    ["UC-1035", "Payment failed, amount deducted", "The payment gateway timed out during card checkout and my account was debited twice. Please initiate a refund for the duplicate charge.", "Financial Aid", dMap.FIN, kabir, rakesh, "High", "Additional Info Requested", "", 0.96, rMap["Fee Payment & Receipts"], 1, 2.4, 0.5, null],
    ["UC-1031", "Education loan fee structure letter", "Need a signed semester-wise fee structure breakdown from Finance for my SBI Scholar Loan disbursement.", "Financial Aid", dMap.FIN, sneha, rakesh, "Low", "Resolved", "Issued digitally signed semester fee structure PDF via portal.", 0.9, rMap["Fee Payment & Receipts"], 0, 5.0, 3.0, 3.0],
    ["UC-1044", "Hall ticket missing elective subject CS504", "My end-semester hall ticket was generated today, but my registered elective Machine Learning (CS504) is missing from the subject list.", "Academic Support", dMap.EXAM, ananya, suresh, "High", "Assigned", "", 0.95, rMap["Exams, Hall Tickets & Results"], 0, 0.8, 0.4, null],
    ["UC-1043", "Bonafide certificate for internship bank account", "I need an official Bonafide Certificate addressed to HDFC Bank for opening a student salary/stipend account for my winter internship.", "Administrative Services", dMap.ADMIN_SVC, ananya, sunita, "Medium", "Resolved", "Digitally signed Bonafide Certificate #REG-2026-884 issued and uploaded.", 0.96, rMap["Certificates, ID Cards & Records"], 0, 4.0, 1.8, 1.8],
    ["UC-1041", "Cannot log in to LMS after password reset", "I reset my university password yesterday. Email works fine, but the Moodle LMS portal still rejects my credentials.", "IT & Technical Support", dMap.IT, rohan, vikram, "High", "In Progress", "", 0.97, rMap["IT Login, Portal & Wi-Fi"], 0, 1.0, 0.2, null],
    ["UC-1040", "Campus Wi-Fi dropping in Hostel Block B", "UniCare-Secure disconnects every 10 minutes on the 3rd floor of Hostel Block B since the weekend maintenance.", "IT & Technical Support", dMap.IT, kabir, vikram, "Medium", "Resolved", "Replaced faulty access point AP-HB3-02 and verified stable throughput.", 0.93, rMap["IT Login, Portal & Wi-Fi"], 0, 6.0, 4.0, 4.0],
    ["UC-1039", "Hostel room water heater repair needed", "The hot water geyser in Block C Room 214 has stopped heating since yesterday morning. Requesting maintenance inspection.", "Hostel & Campus Facilities", dMap.HOSTEL, kabir, rajeshwar, "Medium", "In Progress", "", 0.91, rMap["Hostel Rooms & Mess"], 0, 1.7, 0.5, null],
    ["UC-1037", "Merit scholarship stipend credit status", "Approved for the Dean's Merit Scholarship in October; checking when the monthly book stipend will reflect in my student account.", "Financial Aid", dMap.SCHOL, sneha, neha, "Medium", "Open", "", 0.94, rMap["Scholarships & Education Loans"], 0, 0.9, 0.9, null],
    ["UC-1036", "Attendance correction for national hackathon", "Represented the university at Smart India Hackathon from Dec 2-4. Faculty endorsement letter is ready to update my attendance record.", "Academic Support", dMap.ACAD, ananya, kavita, "Low", "Closed", "Attendance updated for Dec 2-4 across 5 registered courses after faculty verification.", 0.89, rMap["Attendance, Courses & Timetable"], 0, 8.0, 5.5, 5.5],
    ["UC-1034", "Semester bus pass Route 4 renewal", "Renewed my campus shuttle bus pass for Route 4 (Indiranagar) and paid online, waiting for the digital QR pass to activate.", "Hostel & Campus Facilities", dMap.FACIL, priya, manoj, "Low", "Resolved", "Digital bus pass QR activated for Route 4 valid through May 2027.", 0.92, rMap["Transport & Campus Facilities"], 0, 7.0, 5.0, 5.0],
    ["UC-1033", "Confidential exam stress counselling appointment", "Would like to schedule a confidential 1-on-1 counselling session this week to discuss exam anxiety and time management.", "Student Wellbeing", dMap.WELL, priya, aditi, "High", "Acknowledged", "", 0.98, rMap["Counselling & Student Wellbeing"], 0, 0.6, 0.2, null],
    ["UC-1032", "IEEE Xplore remote library login error", "Unable to access IEEE Xplore journals from off-campus using the Library Remote Access portal; shows session expired.", "Academic Support", dMap.LIB, sneha, prakash, "Low", "Resolved", "Synced EZproxy remote library entitlement for M.Sc Data Science cohort.", 0.95, rMap["Library & Research Databases"], 0, 6.5, 4.5, 4.5],
    ["UC-1030", "Migration certificate submission extension", "My previous university is issuing the physical Migration Certificate next week. Requesting a 15-day extension on enrollment verification.", "Administrative Services", dMap.ADMIT, priya, deepa, "Medium", "Resolved", "Granted 15-day provisional verification extension through Dec 25.", 0.91, rMap["Admissions & Enrollment"], 0, 9.0, 6.0, 6.0],
    ["UC-1029", "Internship NOC letter for TechCorp", "Selected for a 6-month software engineering internship at TechCorp starting January 2027. Requesting official University NOC letter.", "Administrative Services", dMap.CAREER, rohan, arjun, "Medium", "In Progress", "", 0.96, rMap["Internships & Placements"], 0, 1.3, 0.4, null],
    ["UC-1028", "Duplicate library fine notice on returned book", "Returned 'Operating System Concepts' on Dec 1 at the self-check kiosk, but the portal still shows an overdue fine of Rs. 40.", "Academic Support", dMap.LIB, ananya, prakash, "Low", "Resolved", "Verified book on shelf; waived Rs. 40 system fine completely.", 0.94, rMap["Library & Research Databases"], 0, 10.0, 8.0, 8.0],
  ];

  const tMap: Record<string, number> = {};
  for (const [ticket_code, title, description, category, department_id, student_id, assigned_staff_id, priority, status, resolution_summary, routing_confidence, routing_rule_id, escalated, cAgo, uAgo, rAgo] of ticketDefs) {
    const id = allocId(store, "tickets");
    const cAt = daysAgo(cAgo);
    const uAt = daysAgo(uAgo);
    const rAt = rAgo !== null ? daysAgo(rAgo) : null;
    store.tickets.push({
      id, ticket_code, title, description, category, department_id, student_id, assigned_staff_id, priority, status,
      resolution_summary, routing_confidence, routing_rule_id,
      routing_explanation: `Auto-routed via intelligent rule engine (${Math.round(routing_confidence * 100)}% confidence).`,
      escalated, created_at: cAt, updated_at: uAt, resolved_at: rAt,
    });
    tMap[ticket_code] = id;

    store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "", to_status: "Open", changed_by_id: student_id, note: "Ticket submitted by student.", created_at: cAt });
    if (status !== "Open") {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "Open", to_status: "Assigned", changed_by_id: assigned_staff_id, note: "Automatically routed and assigned to department staff.", created_at: cAt });
    }
    if (["Acknowledged", "In Progress", "Additional Info Requested", "Resolved", "Closed"].includes(status)) {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "Assigned", to_status: "Acknowledged", changed_by_id: assigned_staff_id, note: "Department staff acknowledged request.", created_at: daysAgo(Math.max(uAgo + 0.1, 0.05)) });
    }
    if (["In Progress", "Additional Info Requested", "Resolved", "Closed"].includes(status)) {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "Acknowledged", to_status: "In Progress", changed_by_id: assigned_staff_id, note: "Investigation and processing started.", created_at: uAt });
    }
    if (status === "Additional Info Requested") {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "In Progress", to_status: "Additional Info Requested", changed_by_id: assigned_staff_id, note: "Requested bank statement screenshot to process duplicate refund.", created_at: uAt });
    }
    if (status === "Resolved" || status === "Closed") {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "In Progress", to_status: "Resolved", changed_by_id: assigned_staff_id, note: resolution_summary || "Issue resolved.", created_at: rAt || uAt });
    }
    if (status === "Closed") {
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: id, from_status: "Resolved", to_status: "Closed", changed_by_id: student_id, note: "Ticket closed after student confirmation.", created_at: uAt });
    }
    store.ticket_assignments.push({
      id: allocId(store, "ticket_assignments"), ticket_id: id, from_department_id: null, to_department_id: department_id,
      assigned_staff_id, routing_rule_id, confidence: routing_confidence, reason: "Intelligent rule-based department routing",
      assigned_by_id: null, is_auto: 1, created_at: cAt,
    });
  }

  // 6. Responses
  const respDefs: Array<[number, number, string, number, number]> = [
    [tMap["UC-1045"], rakesh, "Hello Ananya, we have received your UTR reference 434512980112 and raised a settlement verification batch with the payment gateway. Your fee status will update once the bank reconciliation clears within a few hours.", 0, 0.4],
    [tMap["UC-1045"], rakesh, "Internal note: Matched UTR in Razorpay batch #RB-9941; awaiting nightly ERP sync.", 1, 0.35],
    [tMap["UC-1043"], sunita, "Hello Ananya, your Bonafide Certificate (#REG-2026-884) for HDFC Bank has been approved and digitally signed. You can download it from your student records or collect a stamped hard copy from Window 2.", 0, 1.8],
    [tMap["UC-1035"], rakesh, "Hi Kabir, we see two authorization attempts on your card. Please upload a PDF/screenshot of your bank statement showing both debits so we can fast-track the refund reversal.", 0, 0.5],
    [tMap["UC-1041"], vikram, "Hi Rohan, we are resyncing your LDAP password hash with Moodle SSO. Please try signing in again in 15 minutes and let us know if the error persists.", 0, 0.2],
    [tMap["UC-1033"], aditi, "Hello Priya, thank you for reaching out. I have reserved a confidential 45-minute slot for you tomorrow at 3:00 PM at Wellness Centre Room 2 (or via video call if you prefer). Please reply with your preference.", 0, 0.2],
  ];
  for (const [ticket_id, author_id, message, is_internal, ago] of respDefs) {
    store.ticket_responses.push({ id: allocId(store, "ticket_responses"), ticket_id, author_id, message, is_internal, created_at: daysAgo(ago) });
  }

  // 7. Notifications
  const notifDefs: Array<[number, string, string, string, string, string, number, number]> = [
    [ananya, "staff_reply", "Finance Staff Replied to UC-1045", "Rakesh Kumar posted an update on your fee payment reconciliation request.", "ticket", String(tMap["UC-1045"]), 0, 0.3],
    [ananya, "ticket_assigned", "Ticket UC-1044 Assigned to Examinations", "Your hall ticket elective request has been assigned to Suresh Deshmukh.", "ticket", String(tMap["UC-1044"]), 0, 0.7],
    [ananya, "ticket_resolved", "Bonafide Certificate Ready (UC-1043)", "Registrar & Administrative Services has resolved your bonafide certificate request.", "ticket", String(tMap["UC-1043"]), 1, 1.8],
    [rakesh, "ticket_assigned", "High Priority Ticket UC-1045 Assigned", "Ananya Sharma reported a pending semester fee payment after UPI debit.", "ticket", String(tMap["UC-1045"]), 0, 1.2],
    [rakesh, "ticket_assigned", "New Scholarship Query UC-1042", "Priya Patel submitted a scholarship fee credit inquiry.", "ticket", String(tMap["UC-1042"]), 0, 1.5],
    [rakesh, "escalation", "Escalated Duplicate Charge UC-1035", "Kabir Menon's duplicate payment issue requires refund verification.", "ticket", String(tMap["UC-1035"]), 0, 2.0],
    [adminId, "announcement", "UniCare Portal Operational", "All 12 university departments and intelligent routing rules are active.", "dashboard", "", 0, 0.5],
  ];
  for (const [user_id, type, title, message, link_type, link_id, is_read, ago] of notifDefs) {
    store.notifications.push({ id: allocId(store, "notifications"), user_id, type, title, message, link_type, link_id, is_read, created_at: daysAgo(ago) });
  }

  // 8. Announcements
  store.announcements.push(
    { id: allocId(store, "announcements"), title: "End-Semester Hall Tickets Now Available", body: "Students with 75%+ attendance can download their Fall 2026 examination hall tickets from the Examinations Portal. Contact Examinations & Results for any missing electives.", target_role: "student", priority: "Important", is_pinned: 1, is_active: 1, author_id: adminId, created_at: daysAgo(1) },
    { id: allocId(store, "announcements"), title: "Fee Settlement Window Notice", body: "Bank UPI/NEFT fee reconciliations sync automatically every 6 hours. If a payment shows Pending after 24 hours, raise a Finance ticket with your UTR number.", target_role: "all", priority: "Normal", is_pinned: 1, is_active: 1, author_id: adminId, created_at: daysAgo(2.5) },
    { id: allocId(store, "announcements"), title: "Staff SLA Reminder: High Priority Tickets", body: "Department staff are reminded to acknowledge High and Urgent priority tickets within 4 business hours.", target_role: "staff", priority: "Important", is_pinned: 0, is_active: 1, author_id: adminId, created_at: daysAgo(3) },
  );

  // 9. Sample AI Conversation for Ananya
  const convId = allocId(store, "ai_conversations");
  store.ai_conversations.push({ id: convId, user_id: ananya, title: "Fee payment pending inquiry", created_at: daysAgo(0.2), updated_at: daysAgo(0.2) });
  store.ai_messages.push(
    { id: allocId(store, "ai_messages"), conversation_id: convId, sender: "user", content: "My fee payment was successful but the portal still shows pending. What should I do?", sources: [], suggested_department_id: null, suggested_category: "", can_escalate: 0, feedback: null, created_at: daysAgo(0.2) },
    {
      id: allocId(store, "ai_messages"),
      conversation_id: convId,
      sender: "assistant",
      content: "If your payment is successful but still shows as pending, try these verified steps:\n\n1. Wait for 24 hours for the payment status to update after bank gateway settlement.\n2. Check if your 12-digit Transaction / UTR ID is reflected under Finance > Payment History.\n3. Do not pay a second time while settlement is underway.\n4. If it still shows pending after 24 hours, raise a support request with the Finance & Accounts department and attach your payment receipt.\n\nWould you like me to create a support request for you?",
      sources: [
        { slug: "fee-payment-pending-after-deduction", title: "Fee Payment Guide" },
        { slug: "download-fee-receipt", title: "Finance FAQ" },
      ],
      suggested_department_id: dMap.FIN,
      suggested_category: "Financial Aid",
      can_escalate: 1,
      feedback: null,
      created_at: daysAgo(0.19),
    },
  );

  // 10. Initial Audit Logs
  logAudit(store, adminId, "Dr. Meera Nair", "admin", "SYSTEM_INITIALIZED", "system", "unicare", { departments: 12, kb_articles: store.kb_articles.length });
  logAudit(store, rakesh, "Rakesh Kumar", "staff", "TICKET_UPDATED", "ticket", "UC-1045", { status: "In Progress", department: "Finance & Accounts" });
  logAudit(store, sunita, "Sunita Kapoor", "staff", "TICKET_RESOLVED", "ticket", "UC-1043", { status: "Resolved", department: "Registrar & Administrative Services" });

  return store;
}

export function getStore(): UniCareStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const mtime = fs.statSync(DATA_FILE).mtimeMs;
      if (globalThis.__unicareStore && globalThis.__unicareStoreMtime === mtime) {
        return globalThis.__unicareStore;
      }
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as UniCareStore;
      if (parsed && Array.isArray(parsed.departments) && parsed.departments.length === 12) {
        globalThis.__unicareStore = parsed;
        globalThis.__unicareStoreMtime = mtime;
        return parsed;
      }
    }
  } catch {
    // Re-seed if corrupt
  }
  if (globalThis.__unicareStore) return globalThis.__unicareStore;
  const seeded = createSeededStore();
  globalThis.__unicareStore = seeded;
  saveStore(seeded);
  return seeded;
}

function logAudit(
  store: UniCareStore,
  actorId: number | null,
  actorName: string,
  actorRole: string,
  action: string,
  targetType = "",
  targetId: string | number = "",
  details: Record<string, unknown> = {},
  ipAddress = ""
) {
  store.audit_logs.push({
    id: allocId(store, "audit_logs"),
    actor_id: actorId,
    actor_name: actorName || "System",
    actor_role: actorRole || "system",
    action,
    target_type: targetType,
    target_id: String(targetId ?? ""),
    details_json: JSON.stringify(details),
    ip_address: ipAddress,
    created_at: utcNowIso(),
  });
}

function createNotification(
  store: UniCareStore,
  userId: number,
  type: string,
  title: string,
  message: string,
  linkType = "",
  linkId: string | number = ""
) {
  store.notifications.push({
    id: allocId(store, "notifications"),
    user_id: userId,
    type,
    title,
    message,
    link_type: linkType,
    link_id: String(linkId ?? ""),
    is_read: 0,
    created_at: utcNowIso(),
  });
}

/* ==========================================================================
   Intelligent Department Routing Engine
   ========================================================================== */
function normalize(text: string): string {
  return (text || "").toLowerCase().replace(/\s+/g, " ").trim();
}

function tokenize(text: string): Set<string> {
  return new Set((normalize(text).match(/[a-z0-9]+/g) || []));
}

function pickStaffForDepartment(store: UniCareStore, departmentId: number) {
  const candidates = store.users
    .filter((u) => u.role === "staff" && u.department_id === departmentId && u.is_active === 1)
    .map((u) => {
      const active_load = store.tickets.filter(
        (t) => t.assigned_staff_id === u.id && t.status !== "Resolved" && t.status !== "Closed"
      ).length;
      return { id: u.id, full_name: u.full_name, email: u.email, job_title: u.job_title, active_load };
    })
    .sort((a, b) => a.active_load - b.active_load || a.id - b.id);
  return candidates[0] || null;
}

function routeIssue(store: UniCareStore, title = "", description = "", category = "") {
  const combinedRaw = `${title} ${description}`.trim();
  const combinedNorm = normalize(combinedRaw);
  const combinedTokens = tokenize(combinedRaw);
  const catNorm = normalize(category);
  const threshold = Math.max(0.1, Math.min(0.95, Number(store.settings.routing_confidence_threshold || 0.35)));

  const deptById = new Map(store.departments.map((d) => [d.id, d]));
  const activeRules = store.routing_rules
    .filter((r) => r.is_active === 1 && deptById.get(r.department_id)?.is_active === 1)
    .sort((a, b) => a.is_fallback - b.is_fallback || b.rule_priority - a.rule_priority || a.id - b.id);

  let fallbackRule: RoutingRule | null = null;
  const candidates: Array<{ rule: RoutingRule; dept: Department; score: number; confidence: number; matched_keywords: string[]; cat_match: boolean }> = [];

  for (const r of activeRules) {
    const dept = deptById.get(r.department_id)!;
    if (r.is_fallback) {
      if (!fallbackRule) fallbackRule = r;
      continue;
    }
    const matched: string[] = [];
    let rawPoints = 0;
    for (const kw of r.keywords || []) {
      const kwNorm = normalize(kw);
      if (!kwNorm) continue;
      if (kwNorm.includes(" ")) {
        if (combinedNorm.includes(kwNorm)) {
          matched.push(kw);
          rawPoints += 3.2;
        }
      } else if (combinedTokens.has(kwNorm) || (kwNorm.length >= 4 && combinedNorm.includes(kwNorm))) {
        matched.push(kw);
        rawPoints += 2.0;
      }
    }
    const shortNorm = normalize(dept.short_name);
    const fullNorm = normalize(dept.name);
    if (shortNorm.length >= 3 && combinedNorm.includes(shortNorm)) {
      rawPoints += 2.4;
      if (!matched.includes(dept.short_name)) matched.push(dept.short_name);
    } else if (fullNorm && combinedNorm.includes(fullNorm)) {
      rawPoints += 3.0;
    }

    const rCatNorm = normalize(r.category);
    const catMatch = Boolean(catNorm && (catNorm === rCatNorm || catNorm.includes(rCatNorm) || rCatNorm.includes(catNorm)));
    if (catMatch) rawPoints += 1.4;

    if (rawPoints > 0) {
      const priorityFactor = 1 + Math.min(Math.max(r.rule_priority || 50, 1), 100) / 500;
      const weighted = rawPoints * priorityFactor;
      let confidence = 0.32;
      if (matched.length > 0) {
        confidence = Math.min(0.98, 0.42 + 0.14 * Math.min(matched.length, 4) + (catMatch ? 0.08 : 0));
        if (matched.some((m) => m.includes(" "))) confidence = Math.min(0.98, confidence + 0.06);
      }
      candidates.push({ rule: r, dept, score: weighted, confidence: Number(confidence.toFixed(2)), matched_keywords: matched.slice(0, 6), cat_match: catMatch });
    }
  }

  candidates.sort((a, b) => b.score - a.score || b.confidence - a.confidence);
  const best = candidates[0] || null;

  let chosenRule: RoutingRule | null = null;
  let chosenDept: Department = store.departments[0];
  let confidence = 0.25;
  let matchedKeywords: string[] = [];
  let usedFallback = false;
  let explanation = "";
  let recommendedPriority = "Medium";

  if (best && best.confidence >= threshold && best.matched_keywords.length > 0) {
    chosenRule = best.rule;
    chosenDept = best.dept;
    confidence = best.confidence;
    matchedKeywords = best.matched_keywords;
    explanation = `Matched rule '${chosenRule.name}' via keywords (${matchedKeywords.join(", ")}) with ${Math.round(confidence * 100)}% confidence.`;
    recommendedPriority = chosenRule.priority_boost || "Medium";
  } else {
    usedFallback = true;
    if (best && best.cat_match) {
      chosenRule = best.rule;
      chosenDept = best.dept;
      confidence = best.confidence;
      matchedKeywords = best.matched_keywords;
      explanation = `Low keyword confidence (${Math.round(confidence * 100)}%); routed to '${chosenDept.name}' based on category alignment. Staff triage recommended.`;
    } else if (fallbackRule) {
      chosenRule = fallbackRule;
      chosenDept = deptById.get(fallbackRule.department_id) || store.departments[0];
      explanation = `Insufficient keyword match for direct routing; applied fallback rule '${fallbackRule.name}' to ${chosenDept.name} for triage.`;
    } else {
      explanation = "Routed to default university support desk for review.";
    }
  }

  const assignedStaff = pickStaffForDepartment(store, chosenDept.id);
  return {
    department_id: chosenDept.id,
    department_name: chosenDept.name,
    department_code: chosenDept.code,
    category: (chosenRule && chosenRule.category) || category || chosenDept.category_group,
    rule_id: chosenRule ? chosenRule.id : null,
    rule_name: chosenRule ? chosenRule.name : "Default Fallback",
    confidence,
    matched_keywords: matchedKeywords,
    recommended_priority: recommendedPriority,
    used_fallback: usedFallback,
    needs_clarification: usedFallback,
    explanation,
    assigned_staff: assignedStaff,
    alternatives: candidates
      .slice(1, 4)
      .filter((c) => c.dept.id !== chosenDept.id)
      .map((c) => ({
        department_id: c.dept.id,
        department_name: c.dept.name,
        rule_name: c.rule.name,
        confidence: c.confidence,
        matched_keywords: c.matched_keywords,
      })),
  };
}

/* ==========================================================================
   Smart Search, Grounded AI Assistant & Guided Problem Solver
   ========================================================================== */
const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "will", "would", "could", "should", "can", "may", "might", "must",
  "i", "me", "my", "we", "our", "you", "your", "it", "its", "this", "that", "these", "those",
  "to", "of", "in", "on", "at", "for", "with", "about", "by", "from", "up", "into", "out",
  "and", "or", "but", "if", "not", "no", "so", "as", "how", "what", "when", "where", "why",
  "please", "help", "need", "want", "get", "still", "shows", "show", "issue", "problem",
]);

function stemLite(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function extractTerms(text: string): string[] {
  return ((text || "").toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stemLite);
}

function enrichArticle(store: UniCareStore, a: KBArticle) {
  const dept = store.departments.find((d) => d.id === a.department_id);
  return {
    ...a,
    department_name: dept?.name || "",
    department_short_name: dept?.short_name || "",
    department_code: dept?.code || "",
  };
}

function searchKnowledgeBase(
  store: UniCareStore,
  query: string,
  category = "",
  departmentId: number | null = null,
  limit = 8
): Array<ReturnType<typeof enrichArticle> & { relevance_score?: number; matched_terms?: string[] }> {
  let articles = store.kb_articles.filter((a) => a.is_published === 1).map((a) => enrichArticle(store, a));
  if (category) articles = articles.filter((a) => a.category === category);
  if (departmentId) articles = articles.filter((a) => a.department_id === departmentId);

  const qClean = (query || "").trim().toLowerCase();
  if (!qClean) {
    return articles.sort((a, b) => b.views_count - a.views_count || b.helpful_count - a.helpful_count).slice(0, limit);
  }
  const qTermSet = new Set(extractTerms(qClean));
  const scored: Array<ReturnType<typeof enrichArticle> & { relevance_score: number; matched_terms: string[] }> = [];

  for (const art of articles) {
    const titleL = art.title.toLowerCase();
    const summaryL = art.summary.toLowerCase();
    const contentL = art.content.toLowerCase();
    const tagsL = (art.tags || []).join(" ").toLowerCase();
    const deptL = art.department_name.toLowerCase();

    let score = 0;
    if (titleL.includes(qClean)) score += 18;
    else if (summaryL.includes(qClean) || tagsL.includes(qClean)) score += 11;
    else if (contentL.includes(qClean)) score += 6;

    const titleT = new Set(extractTerms(titleL));
    const summaryT = new Set(extractTerms(summaryL));
    const tagT = new Set(extractTerms(tagsL));
    const contentT = new Set(extractTerms(contentL));
    const deptT = new Set(extractTerms(deptL));

    const matched = new Set<string>();
    for (const t of qTermSet) {
      if (titleT.has(t)) { score += 6; matched.add(t); }
      if (tagT.has(t)) { score += 5; matched.add(t); }
      if (summaryT.has(t)) { score += 3.2; matched.add(t); }
      if (deptT.has(t)) { score += 2.5; matched.add(t); }
      if (contentT.has(t)) { score += 1.6; matched.add(t); }
    }
    if (qTermSet.size > 0 && matched.size > 0) score += (matched.size / qTermSet.size) * 6;
    if (score > 0 && art.is_verified) score += 0.5;
    if (score > 0) {
      scored.push({ ...art, relevance_score: Number(score.toFixed(2)), matched_terms: [...matched].sort() });
    }
  }
  scored.sort((a, b) => b.relevance_score - a.relevance_score || b.helpful_count - a.helpful_count);
  return scored.slice(0, limit);
}

const SUPPORTED_VOICE_LANGUAGES: Record<string, string> = {
  "en-IN": "English (India)",
  "en-US": "English (US)",
  "te-IN": "Telugu (తెలుగు)",
  "hi-IN": "Hindi (हिन्दी)",
  "ta-IN": "Tamil (தமிழ்)",
  "kn-IN": "Kannada (ಕನ್ನಡ)",
  "ml-IN": "Malayalam (മലയാളം)",
  "mr-IN": "Marathi (मराठी)",
  "bn-IN": "Bengali (বাংলা)",
  "gu-IN": "Gujarati (ગુજરાતી)",
  "pa-IN": "Punjabi (ਪੰਜਾਬੀ)",
  "ur-IN": "Urdu (اردو)",
  "or-IN": "Odia (ଓଡ଼ିଆ)",
  "as-IN": "Assamese (অসমীয়া)",
  "es-ES": "Spanish (Español)",
  "fr-FR": "French (Français)",
  "de-DE": "German (Deutsch)",
  "ar-SA": "Arabic (العربية)",
  "zh-CN": "Chinese (中文)",
  "ja-JP": "Japanese (日本語)",
  "ko-KR": "Korean (한국어)",
  "pt-BR": "Portuguese (Português)",
  "ru-RU": "Russian (Русский)",
  "it-IT": "Italian (Italiano)",
  "id-ID": "Indonesian (Bahasa Indonesia)",
  "tr-TR": "Turkish (Türkçe)",
};

function resolveLanguage(code?: unknown, label?: unknown): { code: string; label: string } {
  const rawCode = String(code || "").trim();
  if (rawCode && SUPPORTED_VOICE_LANGUAGES[rawCode]) {
    return { code: rawCode, label: SUPPORTED_VOICE_LANGUAGES[rawCode] };
  }
  const rawLabel = String(label || "").trim();
  return { code: rawCode || "en-IN", label: rawLabel || "English (India)" };
}

function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    ""
  ).trim();
}

function getAIProviderStatus() {
  const key = getGeminiApiKey();
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  if (key) {
    return {
      mode: "gemini_api_grounded",
      provider: "Google Gemini",
      model,
      label: `Google Gemini API (${model}, KB-Grounded)`,
      external_configured: true,
      status: "configured",
      message: "GEMINI_API_KEY detected in server environment.",
    };
  }
  return {
    mode: "verified_kb_grounded",
    provider: "Google Gemini (Key Required)",
    model,
    label: "Verified Knowledge-Base Engine (Set GEMINI_API_KEY for live Gemini)",
    external_configured: false,
    status: "missing_key",
    message: "GEMINI_API_KEY is not configured in server environment variables. Add a valid key in .env.local or Vercel Environment Variables.",
  };
}

interface GeminiCallResult {
  text: string | null;
  errorCode: "NONE" | "MISSING_KEY" | "INVALID_OR_EXPIRED_KEY" | "QUOTA_EXCEEDED" | "SERVICE_UNAVAILABLE";
  errorMessage: string;
  modelUsed?: string;
}

async function callGeminiAPI(
  prompt: string,
  contextBlock: string,
  history: Array<{ sender: string; content: string }>,
  lang?: { code: string; label: string },
  deptCodesList?: string
): Promise<GeminiCallResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      text: null,
      errorCode: "MISSING_KEY",
      errorMessage: "GEMINI_API_KEY is not configured. Using Verified Knowledge-Base grounded guidance.",
    };
  }

  const configuredModel = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const modelsToTry = configuredModel === "gemini-2.5-flash"
    ? ["gemini-2.5-flash", "gemini-2.5-flash-lite"]
    : [configuredModel, "gemini-2.5-flash"];

  const targetLang = lang || { code: "en-IN", label: "English (India)" };
  const isNonEnglishSelected = !targetLang.code.toLowerCase().startsWith("en");
  const hasNonAsciiPrompt = /[^\u0000-\u007F]/.test(prompt);
  const langInstruction = isNonEnglishSelected
    ? `CRITICAL LANGUAGE REQUIREMENT: The student selected ${targetLang.label} (${targetLang.code}). You MUST write your ENTIRE response naturally and accurately in ${targetLang.label} using its native script (you may keep official portal button names like "Verify Payment Status" or department names clear).`
    : hasNonAsciiPrompt
      ? "CRITICAL LANGUAGE REQUIREMENT: Reply fluently in the EXACT same language and native script that the student used in their question."
      : "Reply clearly in English (or match the student's language if they wrote in another language).";

  const deptInstruction = deptCodesList
    ? `At the very end of your response on a new line, output ONLY ONE routing tag [[DEPT:CODE]] choosing the single best matching department code from (${deptCodesList}), or [[DEPT:NONE]] if it is only a greeting/thanks.`
    : "";

  const histText = history.slice(-6).map((m) => `${m.sender.toUpperCase()}: ${m.content}`).join("\n");
  const fullPrompt =
    "You are UniCare AI, the official AI Support Assistant for a university student support portal. " +
    "Answer ONLY using the verified university knowledge base excerpts provided below. " +
    "Do NOT invent university policies, fees, dates, or procedures. " +
    `${langInstruction} ` +
    `${deptInstruction} ` +
    "Be clear, concise, warm, and structured with numbered steps when helpful.\n\n" +
    `VERIFIED UNIVERSITY KNOWLEDGE BASE:\n${contextBlock}\n\n` +
    `RECENT CONVERSATION:\n${histText}\n\n` +
    `STUDENT QUESTION:\n${prompt}`;

  let lastResult: GeminiCallResult = {
    text: null,
    errorCode: "SERVICE_UNAVAILABLE",
    errorMessage: "Gemini API is temporarily unavailable. Using Verified Knowledge-Base grounded guidance.",
  };

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1536 },
        }),
      });
      clearTimeout(timer);

      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { text: String(text).trim(), errorCode: "NONE", errorMessage: "", modelUsed: model };
        }
        lastResult = {
          text: null,
          errorCode: "SERVICE_UNAVAILABLE",
          errorMessage: "Gemini returned an empty response. Falling back to Verified Knowledge-Base guidance.",
        };
        continue;
      }

      const errPayload = await resp.json().catch(() => ({}));
      const rawErr = String(errPayload?.error?.message || "").toLowerCase();
      const rawStatus = String(errPayload?.error?.status || "").toUpperCase();

      if (
        resp.status === 401 ||
        resp.status === 403 ||
        (resp.status === 400 && (rawErr.includes("api key") || rawErr.includes("expired") || rawStatus === "INVALID_ARGUMENT"))
      ) {
        return {
          text: null,
          errorCode: "INVALID_OR_EXPIRED_KEY",
          errorMessage: "Your Gemini API key appears invalid or expired. Please update GEMINI_API_KEY in .env.local / Vercel Environment Variables.",
        };
      }
      if (resp.status === 429 || rawStatus === "RESOURCE_EXHAUSTED") {
        lastResult = {
          text: null,
          errorCode: "QUOTA_EXCEEDED",
          errorMessage: "Gemini API quota or rate limit exceeded. Showing Verified Knowledge-Base guidance instead.",
        };
        continue;
      }
      if (resp.status === 404) {
        // Try next model fallback
        continue;
      }
      lastResult = {
        text: null,
        errorCode: "SERVICE_UNAVAILABLE",
        errorMessage: `Gemini API returned HTTP ${resp.status}. Showing Verified Knowledge-Base guidance.`,
      };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastResult = {
        text: null,
        errorCode: "SERVICE_UNAVAILABLE",
        errorMessage: isAbort
          ? "Gemini API request timed out. Showing Verified Knowledge-Base guidance."
          : "Could not reach Gemini API. Showing Verified Knowledge-Base guidance.",
      };
    }
  }
  return lastResult;
}

const MAX_AUDIO_BYTES = 6 * 1024 * 1024; // 6 MB transient voice recording limit
const ALLOWED_AUDIO_MIME_PREFIXES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav", "audio/mpeg", "audio/aac", "audio/x-m4a", "video/webm"];

function normalizeAudioMime(rawMime: string): string {
  const base = String(rawMime || "audio/webm").split(";")[0].trim().toLowerCase();
  if (base === "video/webm") return "audio/webm";
  if (base === "audio/x-m4a") return "audio/mp4";
  return base || "audio/webm";
}

async function callGeminiAudioTranscribeAPI(
  mimeType: string,
  cleanBase64: string,
  lang: { code: string; label: string }
): Promise<{ transcript: string | null; errorCode: GeminiCallResult["errorCode"]; errorMessage: string; modelUsed?: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      transcript: null,
      errorCode: "MISSING_KEY",
      errorMessage: "GEMINI_API_KEY is not configured on the server for cloud voice transcription.",
    };
  }

  const configuredModel = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const modelsToTry = configuredModel === "gemini-2.5-flash"
    ? ["gemini-2.5-flash", "gemini-2.5-flash-lite"]
    : [configuredModel, "gemini-2.5-flash"];

  const prompt =
    `You are a high-accuracy multilingual speech-to-text transcriber for UniCare, a university student support portal.\n` +
    `The speaker selected language: ${lang.label} (BCP-47 code: ${lang.code}).\n` +
    `INSTRUCTIONS:\n` +
    `1. Transcribe the spoken audio accurately in ${lang.label} using its proper native script.\n` +
    `2. Preserve university terms accurately (e.g., fee payment, hall ticket, bonafide certificate, UTR, hostel, Wi-Fi, LMS, attendance, scholarship, portal).\n` +
    `3. If the speaker speaks in a mixed language (like Telugu+English or Hindi+English), transcribe naturally as spoken.\n` +
    `4. If the audio is silent, noise-only, or unintelligible with no human speech, return {"transcript": ""}.\n` +
    `5. Do NOT answer the question. ONLY transcribe what was spoken.\n` +
    `Return ONLY valid JSON: {"transcript": "..."}`;

  let lastErr: { transcript: null; errorCode: GeminiCallResult["errorCode"]; errorMessage: string } = {
    transcript: null,
    errorCode: "SERVICE_UNAVAILABLE",
    errorMessage: "Voice transcription service is temporarily unavailable.",
  };

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { mimeType, data: cleanBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.0, maxOutputTokens: 1024, responseMimeType: "application/json" },
        }),
      });
      clearTimeout(timer);

      if (resp.ok) {
        const json = await resp.json();
        const rawText = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
        const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
        try {
          const parsed = JSON.parse(cleaned) as Record<string, unknown>;
          return { transcript: String(parsed.transcript || "").trim(), errorCode: "NONE", errorMessage: "", modelUsed: model };
        } catch {
          return { transcript: cleaned, errorCode: "NONE", errorMessage: "", modelUsed: model };
        }
      }

      const errPayload = await resp.json().catch(() => ({}));
      const rawErr = String(errPayload?.error?.message || "").toLowerCase();
      const rawStatus = String(errPayload?.error?.status || "").toUpperCase();
      if (resp.status === 401 || resp.status === 403 || (resp.status === 400 && (rawErr.includes("api key") || rawErr.includes("expired")))) {
        return { transcript: null, errorCode: "INVALID_OR_EXPIRED_KEY", errorMessage: "Gemini API key is invalid or expired." };
      }
      if (resp.status === 429 || rawStatus === "RESOURCE_EXHAUSTED") {
        lastErr = { transcript: null, errorCode: "QUOTA_EXCEEDED", errorMessage: "Gemini transcription quota exceeded. Please retry shortly." };
        continue;
      }
      if (resp.status === 404) continue;
      lastErr = { transcript: null, errorCode: "SERVICE_UNAVAILABLE", errorMessage: `Transcription service returned HTTP ${resp.status}.` };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastErr = { transcript: null, errorCode: "SERVICE_UNAVAILABLE", errorMessage: isAbort ? "Voice transcription timed out." : "Could not connect to voice transcription service." };
    }
  }
  return lastErr;
}

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_SCREENSHOT_MIMES = new Set(["image/png", "image/jpeg"]);

function validateScreenshotPayload(obj: Record<string, unknown>): {
  filename: string;
  mimeType: "image/png" | "image/jpeg";
  cleanBase64: string;
  sizeBytes: number;
} {
  const filename = path.basename(String(obj.filename || "screenshot.png")).replace(/[^A-Za-z0-9._\- ]+/g, "_").slice(0, 100) || "screenshot.png";
  const ext = path.extname(filename).toLowerCase();
  if (![".png", ".jpg", ".jpeg"].includes(ext)) {
    throw new APIError(400, "Unsupported file format. Please upload a PNG, JPG, or JPEG screenshot.", "UNSUPPORTED_FILE");
  }

  let rawData = String(obj.content_base64 || "").trim();
  let declaredMime = String(obj.mime_type || "").toLowerCase();
  if (!rawData) {
    throw new APIError(400, "Screenshot file is empty or unreadable.", "UNREADABLE_IMAGE");
  }
  if (rawData.startsWith("data:") && rawData.includes(",")) {
    const header = rawData.slice(5, rawData.indexOf(";")).toLowerCase();
    if (header) declaredMime = header;
    rawData = rawData.slice(rawData.indexOf(",") + 1);
  }

  const normalizedMime = declaredMime === "image/jpg" ? "image/jpeg" : declaredMime || (ext === ".png" ? "image/png" : "image/jpeg");
  if (!ALLOWED_SCREENSHOT_MIMES.has(normalizedMime)) {
    throw new APIError(400, "Unsupported image MIME type. Only PNG, JPG, and JPEG screenshots are accepted.", "UNSUPPORTED_FILE");
  }

  const buf = Buffer.from(rawData, "base64");
  if (buf.length < 32) {
    throw new APIError(400, "The uploaded image appears corrupted or unreadable.", "UNREADABLE_IMAGE");
  }
  if (buf.length > MAX_SCREENSHOT_BYTES) {
    throw new APIError(400, "Screenshot exceeds the 4 MB size limit. Please upload a smaller image.", "IMAGE_TOO_LARGE");
  }

  // Verify real image magic bytes (PNG: 89 50 4E 47 0D 0A 1A 0A, JPEG: FF D8 FF)
  const isPng = buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
  const isJpeg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (!isPng && !isJpeg) {
    throw new APIError(400, "Unreadable or invalid image file. Please upload a genuine PNG or JPEG screenshot.", "UNREADABLE_IMAGE");
  }

  return {
    filename,
    mimeType: isPng ? "image/png" : "image/jpeg",
    cleanBase64: buf.toString("base64"),
    sizeBytes: buf.length,
  };
}

interface GeminiVisionStructuredResult extends GeminiCallResult {
  parsed?: {
    problem_detected: string;
    what_error_means: string;
    possible_cause: string;
    recommended_solution: string[];
    clearly_visible: string[];
    likely_interpretations: string[];
    unverifiable_from_screenshot: string[];
    relevant_department_code?: string;
    relevant_department?: string;
    follow_up_prompts: string[];
  } | null;
}

function toStringList(v: unknown, maxItems = 6): string[] {
  if (!Array.isArray(v)) return typeof v === "string" && v.trim() ? [v.trim()] : [];
  return v.map((item) => String(item || "").trim()).filter(Boolean).slice(0, maxItems);
}

function parseVisionJson(rawText: string): GeminiVisionStructuredResult["parsed"] {
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    const obj = JSON.parse(cleaned) as Record<string, unknown>;
    if (!obj || typeof obj !== "object") return null;
    const problem = String(obj.problem_detected || "").trim();
    const means = String(obj.what_error_means || "").trim();
    const cause = String(obj.possible_cause || "").trim();
    const steps = toStringList(obj.recommended_solution, 6);
    if (!problem && !means && !steps.length) return null;
    return {
      problem_detected: problem || "Issue visible in uploaded screenshot",
      what_error_means: means || "Please review the visible portal message and follow the troubleshooting steps below.",
      possible_cause: cause || "A portal session, validation, or department sync issue may have triggered this message.",
      recommended_solution: steps.length ? steps : ["Refresh the portal in an incognito window and check whether the error persists.", "If unresolved, create a support request with the relevant department."],
      clearly_visible: toStringList(obj.clearly_visible, 5),
      likely_interpretations: toStringList(obj.likely_interpretations, 4),
      unverifiable_from_screenshot: toStringList(obj.unverifiable_from_screenshot, 4),
      relevant_department_code: String(obj.relevant_department_code || "").trim(),
      relevant_department: String(obj.relevant_department || "").trim(),
      follow_up_prompts: toStringList(obj.follow_up_prompts, 3),
    };
  } catch {
    return null;
  }
}

async function callGeminiVisionAPI(
  store: UniCareStore,
  mimeType: "image/png" | "image/jpeg",
  cleanBase64: string,
  studentNote: string
): Promise<GeminiVisionStructuredResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      text: null,
      parsed: null,
      errorCode: "MISSING_KEY",
      errorMessage: "GEMINI_API_KEY is not configured on the server, so live Gemini Vision cannot inspect the screenshot pixels yet.",
    };
  }

  const deptList = store.departments.map((d) => `${d.name} (${d.code})`).join(", ");
  const configuredModel = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const modelsToTry = configuredModel === "gemini-2.5-flash"
    ? ["gemini-2.5-flash", "gemini-2.5-flash-lite"]
    : [configuredModel, "gemini-2.5-flash"];

  const visionPrompt =
    "You are UniCare's AI Visual Problem Detective analyzing a university student's uploaded screenshot (such as a campus portal error, payment failure, exam/hall-ticket issue, timetable/attendance issue, or technical error).\n\n" +
    "STRICT EVIDENCE & HONESTY RULES:\n" +
    "1. Explicitly distinguish between: (a) Clearly visible information directly shown in the screenshot, (b) Likely interpretations, and (c) Information that CANNOT be verified from the screenshot.\n" +
    "2. NEVER invent transaction status, bank settlement, payment confirmation, student records, attendance percentages, or facts not visibly present in the screenshot.\n" +
    "3. If the image is blurry, cropped, or does not show a clear error, state that honestly in clearly_visible and problem_detected.\n" +
    `4. Match the issue to the most relevant university department from this list ONLY: ${deptList}.\n` +
    (studentNote ? `5. Student's accompanying note: "${studentNote}"\n\n` : "\n") +
    "Return ONLY valid JSON matching this exact schema:\n" +
    "{\n" +
    '  "problem_detected": "Concise 1-sentence name of the error or problem visibly detected",\n' +
    '  "what_error_means": "Plain, student-friendly explanation of what this error means",\n' +
    '  "possible_cause": "Most likely technical or administrative cause (explicitly framed as likely, not guaranteed)",\n' +
    '  "recommended_solution": ["Step 1 ...", "Step 2 ...", "Step 3 ..."],\n' +
    '  "clearly_visible": ["Exact visible error text, code, or UI status seen in the screenshot"],\n' +
    '  "likely_interpretations": ["Likely explanation based on the visible message"],\n' +
    '  "unverifiable_from_screenshot": ["Backend student records, bank/payment settlement confirmation, or system logs that cannot be verified from this image alone"],\n' +
    '  "relevant_department_code": "One exact department code from the list above",\n' +
    '  "relevant_department": "Exact department name from the list above",\n' +
    '  "follow_up_prompts": ["Short follow-up question 1", "Short follow-up question 2"]\n' +
    "}";

  let lastResult: GeminiVisionStructuredResult = {
    text: null,
    parsed: null,
    errorCode: "SERVICE_UNAVAILABLE",
    errorMessage: "Gemini Vision API is temporarily unavailable.",
  };

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: visionPrompt },
                { inlineData: { mimeType, data: cleanBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0.2, maxOutputTokens: 2048, responseMimeType: "application/json" },
        }),
      });
      clearTimeout(timer);

      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = parseVisionJson(String(text));
          return { text: String(text).trim(), parsed, errorCode: "NONE", errorMessage: "", modelUsed: model };
        }
        lastResult = { text: null, parsed: null, errorCode: "SERVICE_UNAVAILABLE", errorMessage: "Gemini Vision returned an empty analysis." };
        continue;
      }

      const errPayload = await resp.json().catch(() => ({}));
      const rawErr = String(errPayload?.error?.message || "").toLowerCase();
      const rawStatus = String(errPayload?.error?.status || "").toUpperCase();
      if (resp.status === 401 || resp.status === 403 || (resp.status === 400 && (rawErr.includes("api key") || rawErr.includes("expired") || rawStatus === "INVALID_ARGUMENT"))) {
        return {
          text: null,
          parsed: null,
          errorCode: "INVALID_OR_EXPIRED_KEY",
          errorMessage: "Your Gemini API key appears invalid or expired. Please update GEMINI_API_KEY in .env.local or Vercel Environment Variables to enable screenshot analysis.",
        };
      }
      if (resp.status === 429 || rawStatus === "RESOURCE_EXHAUSTED") {
        lastResult = {
          text: null,
          parsed: null,
          errorCode: "QUOTA_EXCEEDED",
          errorMessage: "Gemini Vision API quota or rate limit was exceeded. Please retry shortly or submit a support request with your screenshot attached.",
        };
        continue;
      }
      if (resp.status === 404) continue;
      lastResult = { text: null, parsed: null, errorCode: "SERVICE_UNAVAILABLE", errorMessage: `Gemini Vision returned HTTP ${resp.status}.` };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === "AbortError";
      lastResult = {
        text: null,
        parsed: null,
        errorCode: "SERVICE_UNAVAILABLE",
        errorMessage: isAbort ? "Gemini Vision request timed out." : "Could not connect to Gemini Vision API.",
      };
    }
  }
  return lastResult;
}

function formatDetectiveMarkdown(report: VisualDetectiveReport): string {
  const steps = report.recommended_solution.map((s, idx) => `${idx + 1}. ${s}`).join("\n");
  const visible = report.clearly_visible.map((v) => `- ${v}`).join("\n");
  const interp = report.likely_interpretations.map((v) => `- ${v}`).join("\n");
  const unverified = report.unverifiable_from_screenshot.map((v) => `- ${v}`).join("\n");
  return (
    `**Problem Detected:** ${report.problem_detected}\n\n` +
    `**What This Error Means:** ${report.what_error_means}\n\n` +
    `**Possible Cause:** ${report.possible_cause}\n\n` +
    `**Recommended Solution:**\n${steps}\n\n` +
    `**Relevant Department:** ${report.relevant_department}\n\n` +
    `**Clearly Visible in Screenshot:**\n${visible}\n\n` +
    `**Likely Interpretations:**\n${interp}\n\n` +
    `**Cannot Be Verified from Screenshot:**\n${unverified}\n\n` +
    `*Privacy note: Your screenshot (${report.filename}) was analyzed transiently and was not stored permanently.*`
  );
}

const MULTILINGUAL_INTENT_HINTS: Array<[RegExp, string]> = [
  [/ఫీజు|పేమెంట్|పెండింగ్|फीस|भुगतान|पेंडिंग|कट्टण|கட்டண|நிலுவை|ಶುಲ್ಕ|ಪಾವತಿ|ഫീസ്|പേയ്മെന്റ്|शुल्क|प्रलंबित|ফি|পেমেন্ট|ফীছ|પૈસા|ફી|ચૂકવણી|ਫੀਸ|ਭੁਗਤਾਨ|فیس|ادائیگی|ଫି|ପେମେଣ୍ଟ|पैसे|studiengebühren|zahlung|ausstehend|الرسوم|دفع|学费|支付|授業料|支払い|등록금|결제|mensalidade|pagamento|оплата|обучения|tasse|pagamento|pembayaran|biaya|harç|ödemem|tarifa|pago|frais|paiement/i, "fee payment pending tuition receipt finance"],
  [/హాల్\s*టికెట్|పరీక్ష|ఫలితాలు|हॉल\s*टिकट|परीक्षा|परिणाम|ஹால்\s*டிக்கெட்|தேர்வு|ಹಾಲ್\s*ಟಿಕೆಟ್|ಪರೀಕ್ಷೆ|ഹാൾ\s*ടിക്കറ്റ്|പരീക്ഷ|boleto\s*de\s*examen|examen|prüfung|امتحان|考试|試験|시험|экзамен|esame|ujian|sınav/i, "hall ticket exam results admit card examination"],
  [/లాగిన్|పాస్‌వర్డ్|వైఫై|लॉगिन|पासवर्ड|वाईफाई|உள்நுழை|கடவுச்சொல்|ಲಾಗಿನ್|ಪಾಸ್ವರ್ಡ್|ലോഗിൻ|പാസ്‌വേഡ്|contraseña|mot\s*de\s*passe|passwort|كلمة\s*المرور|密码|パスワード|비밀번호|пароль|kata\s*sandi|şifre/i, "login password student account portal wifi"],
  [/బోనఫైడ్|సర్టిఫికేట్|बोनफाइड|प्रमाणपत्र|சான்றிதழ்|ಪ್ರಮಾಣಪತ್ರ|സർട്ടിഫിക്കറ്റ്|certificat|certificado|bescheinigung|شهادة|证明|証明書|증명서|справка|sertifikat|belge/i, "bonafide certificate registrar administrative"],
  [/హాస్టల్|గది|हॉस्टल|कमरा|விடுதி|ಹಾಸ್ಟೆಲ್|ഹോസ്റ്റൽ|albergue|résidence|wohnheim|سكن|宿舍|寮|기숙사|общежитие|asrama|yurt/i, "hostel room accommodation maintenance"],
];

function expandMultilingualQuery(text: string): string {
  const hints: string[] = [];
  for (const [rx, kw] of MULTILINGUAL_INTENT_HINTS) {
    if (rx.test(text)) hints.push(kw);
  }
  return hints.length ? `${text} ${hints.join(" ")}` : text;
}

async function generateAIReply(
  store: UniCareStore,
  userMessage: string,
  history: Array<{ sender: string; content: string }>,
  langInput?: { code?: string; label?: string }
) {
  const msg = (userMessage || "").trim();
  const lang = resolveLanguage(langInput?.code, langInput?.label);
  const isNonEnglish = !lang.code.toLowerCase().startsWith("en") || /[^\u0000-\u007F]/.test(msg);
  const cleanLower = msg.toLowerCase().replace(/[!.? ]+$/g, "").trim();
  if (!isNonEnglish && ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"].includes(cleanLower)) {
    return {
      content: "Hello! I'm your UniCare AI Support Assistant. I can help you with verified university guidance on:\n\n1. Tuition fee payments, receipts & scholarships\n2. Student portal login, Wi-Fi & IT issues\n3. Hall tickets, semester results & attendance\n4. Bonafide certificates, ID cards & hostel accommodation\n\nWhat can I help you resolve today?",
      sources: [],
      suggested_department_id: null,
      suggested_department_name: "",
      suggested_category: "",
      can_escalate: false,
      provider_mode: getAIProviderStatus().mode,
    };
  }
  if (!isNonEnglish && ["thanks", "thank you", "thx", "resolved", "that helped"].includes(cleanLower)) {
    return {
      content: "You're very welcome! I'm glad I could help. Feel free to ask anytime if another campus question comes up.",
      sources: [],
      suggested_department_id: null,
      suggested_department_name: "",
      suggested_category: "",
      can_escalate: false,
      provider_mode: getAIProviderStatus().mode,
    };
  }

  const recentUser = history.slice(-6).filter((m) => m.sender === "user").map((m) => m.content);
  const recentDetective = [...history].reverse().find((m) => m.sender === "assistant" && m.content.includes("**Problem Detected:**"));
  const isFollowUp = msg.split(/\s+/).length <= 10 && (recentUser.length > 0 || Boolean(recentDetective));
  const rawContextQuery = isFollowUp
    ? `${recentUser[recentUser.length - 1] || ""} ${recentDetective ? recentDetective.content.slice(0, 260) : ""} ${msg}`.trim()
    : msg;
  const contextQuery = expandMultilingualQuery(rawContextQuery);
  const articles = searchKnowledgeBase(store, contextQuery, "", null, 3);
  const routing = routeIssue(store, expandMultilingualQuery(msg), contextQuery);
  const strong = articles.filter((a) => Number(a.relevance_score ?? 0) >= 6.5);

  // For non-English / non-ASCII queries where ASCII token search cannot match, provide the full verified KB catalog to Gemini
  const allPublishedKB = store.kb_articles.filter((a) => a.is_published === 1).map((a) => enrichArticle(store, a));
  const kbForPrompt = strong.length
    ? strong.map((a) => `[${a.title} | Source: ${a.source_ref} | Dept: ${a.department_name} (${a.department_code})]\n${a.content}`).join("\n\n")
    : isNonEnglish
      ? allPublishedKB.map((a) => `[${a.title} | Dept: ${a.department_name} (${a.department_code})]\n${a.summary}\n${a.content}`).join("\n\n")
      : "No exact verified knowledge-base article matched this query.";

  const detectiveHint = recentDetective
    ? `\n\n[RECENT AI VISUAL PROBLEM DETECTIVE SCREENSHOT ANALYSIS IN THIS CONVERSATION]\n${recentDetective.content.slice(0, 750)}`
    : "";
  const contextBlock = kbForPrompt + detectiveHint;
  const deptCodesList = store.departments.filter((d) => d.is_active === 1).map((d) => `${d.code}=${d.name}`).join(", ");

  const gemini = await callGeminiAPI(msg, contextBlock, history, lang, deptCodesList);
  if (gemini.text) {
    let finalText = gemini.text;
    let finalDeptId: number | null = routing.department_id;
    let finalDeptName = routing.department_name;
    let finalCategory = routing.category;
    let canEscalate = true;

    const deptMatch = finalText.match(/\[\[DEPT:([A-Z0-9_]+)\]\]/i);
    if (deptMatch) {
      finalText = finalText.replace(/\s*\[\[DEPT:[A-Z0-9_]+\]\]\s*/gi, "").trim();
      const tagCode = deptMatch[1].toUpperCase();
      if (tagCode === "NONE") {
        canEscalate = false;
        finalDeptId = null;
        finalDeptName = "";
      } else {
        const deptObj = store.departments.find((d) => d.code.toUpperCase() === tagCode && d.is_active === 1);
        if (deptObj) {
          finalDeptId = deptObj.id;
          finalDeptName = deptObj.name;
          const deptArt = allPublishedKB.find((a) => a.department_id === deptObj.id);
          if (deptArt) finalCategory = deptArt.category;
        }
      }
    }

    const matchedSources = strong.length
      ? strong.slice(0, 2)
      : finalDeptId
        ? allPublishedKB.filter((a) => a.department_id === finalDeptId).slice(0, 2)
        : [];
    const sources = matchedSources.map((a) => ({ id: a.id, slug: a.slug, title: a.title, source_ref: a.source_ref, department_name: a.department_name }));

    return {
      content: finalText,
      sources,
      suggested_department_id: finalDeptId,
      suggested_department_name: finalDeptName,
      suggested_category: finalCategory,
      can_escalate: canEscalate,
      provider_mode: "gemini_api_grounded",
      ai_notice: "",
      ai_error_code: "NONE",
    };
  }

  const sources = strong.slice(0, 2).map((a) => ({ id: a.id, slug: a.slug, title: a.title, source_ref: a.source_ref, department_name: a.department_name }));
  const aiNotice = gemini.errorCode !== "NONE" ? gemini.errorMessage : "";

  if (strong.length > 0) {
    const primary = strong[0];
    const extra = strong.length > 1 && Number(strong[1].relevance_score ?? 0) >= 9
      ? `\n\nRelated verified guidance: **${strong[1].title}** — ${strong[1].summary}`
      : "";
    return {
      content: `Based on verified university guidance for **${primary.title}**, please follow these steps:\n\n${primary.content.trim()}${extra}\n\nIf the issue still isn't resolved, I can create a support request directly with **${primary.department_name}** for you. Would you like me to create a support request?`,
      sources,
      suggested_department_id: primary.department_id,
      suggested_department_name: primary.department_name,
      suggested_category: primary.category,
      can_escalate: true,
      provider_mode: "verified_kb_grounded",
      ai_notice: aiNotice,
      ai_error_code: gemini.errorCode,
    };
  }

  const replyText = routing.used_fallback
    ? `I couldn't find an exact verified university policy or Knowledge Base guide answering this specific question, and I never guess official university procedures or deadlines.\n\nTo make sure you receive accurate help, I recommend creating a support ticket — UniCare will route it to **${routing.department_name}** for triage and direct staff assistance.\n\nWould you like me to create a support request with your question prefilled?`
    : `I don't have a specific verified Knowledge Base article for that exact case, so I won't guess official university rules.\n\nHowever, based on your description, the right team to handle this is **${routing.department_name}** (matched via ${routing.rule_name}).\n\nWould you like me to open a prefilled support request directly with them?`;

  return {
    content: replyText,
    sources: [],
    suggested_department_id: routing.department_id,
    suggested_department_name: routing.department_name,
    suggested_category: routing.category || "Administrative Services",
    can_escalate: true,
    provider_mode: "verified_kb_grounded",
    ai_notice: aiNotice,
    ai_error_code: gemini.errorCode,
  };
}

const GUIDED_FLOWS = [
  {
    id: "fee_pending", category: "Financial Aid", department_code: "FIN",
    title: "Fee Payment Deducted But Portal Shows Pending",
    symptoms: ["Money debited from bank/UPI", "Portal still says Pending", "Duplicate payment or failed receipt"],
    keywords: ["fee", "payment", "pending", "deducted", "receipt", "tuition", "refund"],
    steps: [
      { title: "Check Payment Settlement Window", detail: "Verify whether 24 business hours have passed since the payment was debited. Bank UPI/NEFT batches sync automatically within 24 hours." },
      { title: "Locate Your UTR / Transaction ID", detail: "Open your banking app or email receipt and note the 12-digit UTR or Gateway Transaction Reference ID." },
      { title: "Run Portal Status Verification", detail: "Go to Finance > Payment History in the Student Portal and click 'Verify Payment Status' without making a second payment." },
      { title: "Check Receipt Generation", detail: "If status switched to Paid, refresh the page and click 'Download Official PDF Receipt'." },
    ],
    alternatives: [
      "If your bank reversed the debit automatically, wait 3-5 working days for the refund before retrying payment.",
      "For scholarship fee credits not reflected in tuition dues, confirm approval status with Scholarships & Financial Aid.",
    ],
    kb_slugs: ["fee-payment-pending-after-deduction", "download-fee-receipt"],
  },
  {
    id: "portal_login", category: "IT & Technical Support", department_code: "IT",
    title: "Cannot Log In to Student Portal / LMS / Wi-Fi",
    symptoms: ["Invalid password error", "Account locked", "LMS or Wi-Fi rejects new password"],
    keywords: ["login", "log in", "password", "locked", "portal", "lms", "wifi", "email", "otp"],
    steps: [
      { title: "Confirm University Email Format", detail: "Ensure you are signing in with your official @unicare.edu address rather than a personal email, with Caps Lock turned off." },
      { title: "Clear Cache or Test Incognito", detail: "Open a private/incognito browser window to rule out expired SSO cookies or cached credentials." },
      { title: "Wait Out Lockout or Reset Password", detail: "If locked after failed tries, wait 15 minutes or complete OTP password reset on id.unicare.edu." },
      { title: "Reconnect Wi-Fi / Re-sync LMS", detail: "For Wi-Fi issues after a password change, click 'Forget Network' on UniCare-Secure and sign in again." },
    ],
    alternatives: ["Try signing into University Webmail first to verify whether the issue is global SSO or specific to Moodle LMS."],
    kb_slugs: ["cannot-login-student-account", "campus-wifi-eduroam-setup"],
  },
  {
    id: "exam_hall_ticket", category: "Academic Support", department_code: "EXAM",
    title: "Hall Ticket Blocked or Semester Results Unavailable",
    symptoms: ["Cannot download hall ticket", "Missing elective on admit card", "Results withheld or grade discrepancy"],
    keywords: ["hall ticket", "exam", "result", "marks", "grade", "admit card", "attendance", "revaluation"],
    steps: [
      { title: "Check Attendance Eligibility", detail: "Verify you meet the 75% attendance minimum across all registered subjects for the current term." },
      { title: "Complete Mandatory Course Feedback", detail: "Ensure all end-of-term faculty feedback forms are submitted — incomplete forms temporarily hide results." },
      { title: "Verify Fee & Library Clearances", detail: "Check your student dashboard for any active tuition or library holds blocking hall ticket generation." },
      { title: "Inspect Registered Subject Codes", detail: "Cross-check your Course Registration receipt against the subjects printed on your hall ticket." },
    ],
    alternatives: ["If attendance is between 65% and 74% due to illness, submit a medical condonation ticket with Academic Affairs."],
    kb_slugs: ["download-hall-ticket", "download-semester-results", "attendance-shortage-medical-leave"],
  },
  {
    id: "bonafide_docs", category: "Administrative Services", department_code: "ADMIN_SVC",
    title: "Bonafide Certificate, ID Card or Official Transcripts",
    symptoms: ["Need Bonafide certificate", "Lost student ID card", "Need official transcript or name correction"],
    keywords: ["bonafide", "certificate", "id card", "transcript", "migration", "registrar", "document"],
    steps: [
      { title: "Verify Active Enrollment Status", detail: "Confirm your current semester registration is active and your profile name matches your government ID." },
      { title: "Prepare Supporting Details", detail: "Note the exact recipient/purpose (e.g., Bank Account, Passport, Internship, Education Loan) and your Student ID." },
      { title: "Check Standard Processing Window", detail: "Digital Bonafide certificates take 2 working days; duplicate ID cards require 3 working days after fee receipt upload." },
    ],
    alternatives: ["For an Internship NOC addressed to a company, route your request to Career Services & Placements instead of Registrar."],
    kb_slugs: ["apply-bonafide-certificate", "duplicate-student-id-card", "internship-noc-placement-portal"],
  },
  {
    id: "hostel_facilities", category: "Hostel & Campus Facilities", department_code: "HOSTEL",
    title: "Hostel Room Maintenance, Allotment or Bus Pass",
    symptoms: ["Room repair needed", "Hostel allotment or mess card", "University bus pass or shuttle issue"],
    keywords: ["hostel", "room", "mess", "maintenance", "warden", "accommodation", "bus", "shuttle", "transport"],
    steps: [
      { title: "Identify Location Details", detail: "Note your exact Hostel Block, Floor, and Room Number (or Bus Route Number for transport queries)." },
      { title: "Check Emergency vs Routine Priority", detail: "Water leaks, electrical hazards, or lockouts should be flagged High priority and also reported to the Floor Warden desk." },
      { title: "Verify Active Resident / Bus Pass Payment", detail: "Ensure your semester hostel/transport fee receipt is settled for mess card or digital QR bus pass activation." },
    ],
    alternatives: ["For campus classroom equipment or shuttle routes outside hostel premises, Campus Facilities & Transport handles the ticket."],
    kb_slugs: ["hostel-accommodation-and-maintenance", "campus-bus-pass-transport"],
  },
  {
    id: "student_wellbeing", category: "Student Wellbeing", department_code: "WELL",
    title: "Confidential Counselling & Student Wellbeing Support",
    symptoms: ["Exam stress or anxiety", "Need confidential 1-on-1 counselling", "Medical or accessibility accommodation"],
    keywords: ["counselling", "stress", "anxiety", "mental health", "wellbeing", "medical", "support"],
    steps: [
      { title: "Choose Preferred Appointment Mode", detail: "Decide whether you prefer an in-person session at the North Lawn Wellness Centre or a private video call." },
      { title: "Note Your Available Time Slots", detail: "Counsellors are available Monday–Saturday, 9 AM to 6 PM, with urgent same-day slots reserved for high-stress needs." },
      { title: "Confidentiality Assurance", detail: "All Wellbeing requests are strictly private and visible only to certified Student Wellbeing staff — never shared with academic faculty." },
    ],
    alternatives: ["You can also walk directly into the Wellness Centre (North Lawn) or email wellbeing@unicare.edu for immediate help."],
    kb_slugs: ["student-counselling-wellbeing"],
  },
];

/* ==========================================================================
   Helpers for Auth, Tickets & Formatting
   ========================================================================== */
function sanitizeUser(store: UniCareStore, u: UserRecord) {
  const dept = u.department_id ? store.departments.find((d) => d.id === u.department_id) : null;
  return {
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    initials: u.initials,
    role: u.role,
    department_id: u.department_id,
    department_name: dept?.name || "",
    department_short_name: dept?.short_name || "",
    department_code: dept?.code || "",
    student_id: u.student_id || "",
    course: u.course || "",
    academic_department: u.academic_department || "",
    semester: u.semester || "",
    phone: u.phone || "",
    job_title: u.job_title || "",
    avatar_color: u.avatar_color || "#7C5CFA",
    is_active: Boolean(u.is_active),
    notify_email: Boolean(u.notify_email),
    notify_inapp: Boolean(u.notify_inapp),
    created_at: u.created_at,
  };
}

function parseCookieHeader(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (cookieHeader || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

function authenticate(store: UniCareStore, headers: Headers): { user: ReturnType<typeof sanitizeUser>; tokenHash: string } | null {
  const cookies = parseCookieHeader(headers.get("cookie") || "");
  let token = cookies[SESSION_COOKIE_NAME] || "";
  if (!token) {
    const auth = headers.get("authorization") || "";
    if (auth.startsWith("Bearer ")) token = auth.slice(7).trim();
  }
  if (!token) return null;
  const payload = verifySignedToken(token);
  if (!payload) return null;
  const th = hashToken(token);
  if (store.revokedTokens.includes(th)) return null;
  const u = store.users.find((x) => x.id === payload.uid);
  if (!u || !u.is_active) return null;
  return { user: sanitizeUser(store, u), tokenHash: th };
}

function isLeadStaffCoordinator(user: ReturnType<typeof sanitizeUser>): boolean {
  return user.role === "staff" && String(user.email || "").toLowerCase() === "staff@unicare.edu";
}

function canAccessTicket(user: ReturnType<typeof sanitizeUser>, ticket: TicketRecord): boolean {
  if (user.role === "admin") return true;
  if (user.role === "student") return ticket.student_id === user.id;
  if (user.role === "staff") return isLeadStaffCoordinator(user) || ticket.department_id === user.department_id;
  return false;
}

function enrichTicketRow(store: UniCareStore, t: TicketRecord) {
  const dept = store.departments.find((d) => d.id === t.department_id);
  const student = store.users.find((u) => u.id === t.student_id);
  const staff = t.assigned_staff_id ? store.users.find((u) => u.id === t.assigned_staff_id) : null;
  const rule = t.routing_rule_id ? store.routing_rules.find((r) => r.id === t.routing_rule_id) : null;
  return {
    ...t,
    department_name: dept?.name || "",
    department_code: dept?.code || "",
    department_short_name: dept?.short_name || "",
    department_email: dept?.contact_email || "",
    student_name: student?.full_name || "",
    student_email: student?.email || "",
    student_roll: student?.student_id || "",
    student_course: student?.course || "",
    student_semester: student?.semester || "",
    student_initials: student?.initials || "ST",
    assigned_staff_name: staff?.full_name || "",
    assigned_staff_email: staff?.email || "",
    assigned_staff_title: staff?.job_title || "",
    routing_rule_name: rule?.name || "",
  };
}

function buildTicketDetail(store: UniCareStore, ticketId: number, viewerRole: Role) {
  const t = store.tickets.find((x) => x.id === ticketId);
  if (!t) return null;
  const base = enrichTicketRow(store, t);
  const status_history = store.ticket_status_history
    .filter((h) => h.ticket_id === ticketId)
    .map((h) => {
      const actor = h.changed_by_id ? store.users.find((u) => u.id === h.changed_by_id) : null;
      return { ...h, changed_by_name: actor?.full_name || "System", changed_by_role: actor?.role || "system" };
    });
  const routing_history = store.ticket_assignments
    .filter((a) => a.ticket_id === ticketId)
    .map((a) => {
      const fd = a.from_department_id ? store.departments.find((d) => d.id === a.from_department_id) : null;
      const td = store.departments.find((d) => d.id === a.to_department_id);
      const st = a.assigned_staff_id ? store.users.find((u) => u.id === a.assigned_staff_id) : null;
      const ab = a.assigned_by_id ? store.users.find((u) => u.id === a.assigned_by_id) : null;
      const rr = a.routing_rule_id ? store.routing_rules.find((r) => r.id === a.routing_rule_id) : null;
      return {
        ...a,
        from_department_name: fd?.name || null,
        to_department_name: td?.name || "",
        assigned_staff_name: st?.full_name || "",
        assigned_by_name: ab?.full_name || "",
        routing_rule_name: rr?.name || "",
      };
    });
  const responses = store.ticket_responses
    .filter((r) => r.ticket_id === ticketId && (viewerRole !== "student" || r.is_internal === 0))
    .map((r) => {
      const author = store.users.find((u) => u.id === r.author_id);
      return {
        ...r,
        author_name: author?.full_name || "User",
        author_role: author?.role || "student",
        author_initials: author?.initials || "U",
        author_title: author?.job_title || "",
      };
    });
  const attachments = store.ticket_attachments
    .filter((a) => a.ticket_id === ticketId)
    .map((a) => {
      const up = store.users.find((u) => u.id === a.uploaded_by_id);
      return {
        id: a.id,
        original_name: a.original_name,
        mime_type: a.mime_type,
        size_bytes: a.size_bytes,
        created_at: a.created_at,
        uploaded_by_name: up?.full_name || "",
      };
    });
  return { ...base, status_history, routing_history, responses, attachments };
}

function nextTicketCode(store: UniCareStore): string {
  let maxNum = 1045;
  for (const t of store.tickets) {
    const raw = (t.ticket_code || "").replace("UC-", "");
    if (/^\d+$/.test(raw)) maxNum = Math.max(maxNum, Number(raw));
  }
  return `UC-${maxNum + 1}`;
}

function dateCutoff(daysParam: string | null): string | null {
  if (!daysParam || daysParam === "all") return null;
  const n = Number(daysParam);
  if (!Number.isFinite(n) || n <= 0) return null;
  return daysAgo(n);
}

function saveAttachment(store: UniCareStore, ticketId: number, userId: number, obj: Record<string, unknown>) {
  const filename = String(obj.filename || "attachment.txt");
  let b64 = String(obj.content_base64 || "");
  if (!b64) throw new APIError(400, "Attachment content is empty.");
  if (b64.startsWith("data:") && b64.includes(",")) b64 = b64.split(",", 2)[1];
  const raw = Buffer.from(b64, "base64");
  if (raw.length > MAX_UPLOAD_BYTES) throw new APIError(400, "Attachment exceeds the 5 MB file size limit.");
  const { safeName } = sanitizeFilename(filename);
  const mime = guessMime(safeName);
  const now = utcNowIso();
  const rec: TicketAttachment = {
    id: allocId(store, "ticket_attachments"),
    ticket_id: ticketId,
    uploaded_by_id: userId,
    original_name: safeName,
    mime_type: mime,
    size_bytes: raw.length,
    content_base64: raw.toString("base64"),
    created_at: now,
  };
  store.ticket_attachments.push(rec);
  return { id: rec.id, original_name: rec.original_name, mime_type: rec.mime_type, size_bytes: rec.size_bytes, created_at: rec.created_at };
}

/* ==========================================================================
   Main API Request Dispatcher (Next.js App Router Compatible)
   ========================================================================== */
export interface DispatchResult {
  status: number;
  headers?: Record<string, string>;
  json?: unknown;
  binary?: { data: Uint8Array; contentType: string; filename?: string };
}

export async function handleApiRequest(
  method: string,
  apiPath: string,
  searchParams: URLSearchParams,
  headers: Headers,
  body: Record<string, unknown>
): Promise<DispatchResult> {
  const store = getStore();
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  const auth = authenticate(store, headers);
  const user = auth?.user || null;

  const requireAuth = () => {
    if (!user) throw new APIError(401, "Authentication required. Please sign in to UniCare.", "UNAUTHENTICATED");
    return user;
  };

  const requireRole = (roles: Role[]) => {
    const u = requireAuth();
    if (!roles.includes(u.role)) {
      logAudit(store, u.id, u.full_name, u.role, "UNAUTHORIZED_ACCESS", "route", apiPath, { allowed_roles: roles }, ip);
      saveStore(store);
      throw new APIError(403, `Access denied. This section requires ${roles.join(", ")} privileges.`, "FORBIDDEN");
    }
    return u;
  };

  try {
    // HEALTH
    if (method === "GET" && apiPath === "/api/health") {
      return { status: 200, json: { status: "ok", departments: store.departments.length, ai_provider: getAIProviderStatus(), runtime: "nextjs" } };
    }

    // AUTH
    if (method === "POST" && apiPath === "/api/auth/login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!EMAIL_RE.test(email)) throw new APIError(400, "Please enter a valid university email address.", "INVALID_EMAIL");
      if (!password) throw new APIError(400, "Please enter your password.", "MISSING_PASSWORD");
      const rec = store.users.find((u) => u.email.toLowerCase() === email);
      if (!rec || !verifyPassword(password, rec.password_hash)) {
        logAudit(store, null, email, "anonymous", "LOGIN_FAILED", "user", email, { reason: "invalid_credentials" }, ip);
        saveStore(store);
        throw new APIError(401, "Invalid university email or password. Please check your credentials and try again.", "INVALID_CREDENTIALS");
      }
      if (!rec.is_active) {
        logAudit(store, rec.id, rec.full_name, rec.role, "LOGIN_BLOCKED", "user", rec.id, { reason: "inactive" }, ip);
        saveStore(store);
        throw new APIError(403, "Your UniCare account is currently deactivated. Please contact the Administrator.", "ACCOUNT_INACTIVE");
      }
      const token = createSignedToken(rec.id, rec.role);
      const sanitized = sanitizeUser(store, rec);
      logAudit(store, sanitized.id, sanitized.full_name, sanitized.role, "LOGIN_SUCCESS", "user", sanitized.id, { email }, ip);
      saveStore(store);
      const secureFlag = process.env.VERCEL ? "; Secure" : "";
      return {
        status: 200,
        headers: {
          "Set-Cookie": `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`,
        },
        json: { user: sanitized, token },
      };
    }

    if (method === "POST" && apiPath === "/api/auth/logout") {
      if (auth) {
        store.revokedTokens.push(auth.tokenHash);
        if (store.revokedTokens.length > 500) store.revokedTokens = store.revokedTokens.slice(-300);
        logAudit(store, auth.user.id, auth.user.full_name, auth.user.role, "LOGOUT", "user", auth.user.id, {}, ip);
        saveStore(store);
      }
      return {
        status: 200,
        headers: { "Set-Cookie": `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` },
        json: { ok: true },
      };
    }

    if (method === "GET" && apiPath === "/api/auth/me") {
      if (!user) return { status: 200, json: { authenticated: false, user: null } };
      const unread = store.notifications.filter((n) => n.user_id === user.id && n.is_read === 0).length;
      return { status: 200, json: { authenticated: true, user, unread_notifications: unread } };
    }

    // PROFILE & PASSWORD
    if (method === "PUT" && apiPath === "/api/profile") {
      const u = requireAuth();
      const rec = store.users.find((x) => x.id === u.id)!;
      const fullName = String(body.full_name || rec.full_name).trim();
      if (fullName.length < 2) throw new APIError(400, "Full name must be at least 2 characters.");
      rec.full_name = fullName;
      rec.initials = rec.role === "admin" ? "AD" : makeInitials(fullName);
      if ("phone" in body) rec.phone = String(body.phone || "").trim().slice(0, 30);
      if ("course" in body) rec.course = String(body.course || "").trim().slice(0, 100);
      if ("semester" in body) rec.semester = String(body.semester || "").trim().slice(0, 40);
      if ("notify_email" in body) rec.notify_email = body.notify_email ? 1 : 0;
      if ("notify_inapp" in body) rec.notify_inapp = body.notify_inapp ? 1 : 0;
      logAudit(store, u.id, rec.full_name, u.role, "PROFILE_UPDATED", "user", u.id, {}, ip);
      saveStore(store);
      return { status: 200, json: { user: sanitizeUser(store, rec) } };
    }

    if (method === "POST" && apiPath === "/api/profile/password") {
      const u = requireAuth();
      const rec = store.users.find((x) => x.id === u.id)!;
      if (!verifyPassword(String(body.current_password || ""), rec.password_hash)) {
        throw new APIError(400, "Current password is incorrect.");
      }
      const newPw = String(body.new_password || "");
      if (newPw.length < 6) throw new APIError(400, "Password must be at least 6 characters long.");
      rec.password_hash = hashPassword(newPw);
      logAudit(store, u.id, u.full_name, u.role, "PASSWORD_CHANGED", "user", u.id, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true, message: "Password updated successfully." } };
    }

    // DEPARTMENTS (ALL 12)
    if (method === "GET" && apiPath === "/api/departments") {
      requireAuth();
      const departments = store.departments.map((d) => ({
        ...d,
        staff_count: store.users.filter((u) => u.department_id === d.id && u.role === "staff" && u.is_active === 1).length,
        total_tickets: store.tickets.filter((t) => t.department_id === d.id).length,
        open_tickets: store.tickets.filter((t) => t.department_id === d.id && t.status !== "Resolved" && t.status !== "Closed").length,
        resolved_tickets: store.tickets.filter((t) => t.department_id === d.id && (t.status === "Resolved" || t.status === "Closed")).length,
        rules_count: store.routing_rules.filter((r) => r.department_id === d.id && r.is_active === 1).length,
      }));
      return { status: 200, json: { departments } };
    }

    let m = apiPath.match(/^\/api\/departments\/(\d+)$/);
    if (method === "GET" && m) {
      const u = requireAuth();
      const did = Number(m[1]);
      const dept = store.departments.find((d) => d.id === did);
      if (!dept) throw new APIError(404, "Department not found.");
      const staff = store.users.filter((s) => s.department_id === did && s.role === "staff").map((s) => sanitizeUser(store, s));
      const routing_rules = store.routing_rules.filter((r) => r.department_id === did).sort((a, b) => b.rule_priority - a.rule_priority);
      const deptTickets = store.tickets.filter((t) => t.department_id === did);
      const tickets = u.role === "admin" || (u.role === "staff" && u.department_id === did)
        ? deptTickets.sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 50).map((t) => enrichTicketRow(store, t))
        : [];
      return {
        status: 200,
        json: {
          department: dept,
          staff,
          routing_rules,
          tickets,
          stats: {
            total: deptTickets.length,
            open: deptTickets.filter((t) => t.status !== "Resolved" && t.status !== "Closed").length,
            resolved: deptTickets.filter((t) => t.status === "Resolved" || t.status === "Closed").length,
            high_priority_open: deptTickets.filter((t) => (t.priority === "High" || t.priority === "Urgent") && t.status !== "Resolved" && t.status !== "Closed").length,
          },
        },
      };
    }

    // STUDENT DASHBOARD
    if (method === "GET" && apiPath === "/api/student/dashboard") {
      const u = requireRole(["student"]);
      const mine = store.tickets.filter((t) => t.student_id === u.id);
      const resolvedMine = mine.filter((t) => (t.status === "Resolved" || t.status === "Closed") && t.resolved_at);
      const avgDays = resolvedMine.length
        ? Number(
            (
              resolvedMine.reduce((sum, t) => {
                const start = Date.parse(t.created_at.replace(" ", "T") + "Z");
                const end = Date.parse((t.resolved_at || t.updated_at).replace(" ", "T") + "Z");
                return sum + Math.max(0.1, (end - start) / 86400000);
              }, 0) / resolvedMine.length
            ).toFixed(1)
          )
        : 0;
      return {
        status: 200,
        json: {
          kpis: {
            total: mine.length,
            open: mine.filter((t) => ["Open", "Assigned", "Acknowledged"].includes(t.status)).length,
            in_progress: mine.filter((t) => ["In Progress", "Additional Info Requested"].includes(t.status)).length,
            resolved: mine.filter((t) => ["Resolved", "Closed"].includes(t.status)).length,
            avg_resolution_days: avgDays,
          },
          recent_tickets: mine.sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 6).map((t) => enrichTicketRow(store, t)),
          popular_faqs: store.kb_articles.filter((a) => a.is_published === 1 && a.is_faq === 1).sort((a, b) => b.views_count - a.views_count).slice(0, 6).map((a) => enrichArticle(store, a)),
          announcements: store.announcements.filter((a) => a.is_active === 1 && (a.target_role === "all" || a.target_role === "student")).sort((a, b) => b.is_pinned - a.is_pinned || b.created_at.localeCompare(a.created_at)).slice(0, 4),
          recent_notifications: store.notifications.filter((n) => n.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
        },
      };
    }

    // UNIVERSAL SMART SEARCH
    if (method === "GET" && apiPath === "/api/search") {
      requireAuth();
      const q = (searchParams.get("q") || "").trim();
      const articles = searchKnowledgeBase(store, q, "", null, 6);
      const routing = routeIssue(store, q, q);
      const top = articles[0];
      const verified_answer = top && Number(top.relevance_score ?? 0) >= 6
        ? {
            article_id: top.id, slug: top.slug, title: top.title, summary: top.summary,
            steps: top.content.split("\n").map((l) => l.trim()).filter(Boolean),
            source_ref: top.source_ref, department_name: top.department_name, category: top.category, is_verified: Boolean(top.is_verified),
          }
        : null;
      const suggested_categories = [...new Set([routing.category, ...articles.map((a) => a.category)].filter(Boolean))].slice(0, 4);
      return {
        status: 200,
        json: {
          query: q, verified_answer, articles, suggested_categories, routing, can_escalate: true,
          prefill_ticket: {
            title: q.slice(0, 110) || "Student Support Request",
            description: `I searched UniCare for: "${q}" and need further assistance from the department.`,
            category: routing.category || "Administrative Services",
            department_id: routing.department_id,
            priority: routing.recommended_priority || "Medium",
          },
        },
      };
    }

    // KNOWLEDGE BASE
    if (method === "GET" && apiPath === "/api/kb") {
      const u = requireAuth();
      const q = (searchParams.get("q") || "").trim();
      const category = (searchParams.get("category") || "").trim();
      const deptId = searchParams.get("department_id") ? Number(searchParams.get("department_id")) : null;
      const faqOnly = searchParams.get("faq_only") === "1";
      const includeUnpub = searchParams.get("include_unpublished") === "1" && u.role === "admin";

      let articles;
      if (q && !includeUnpub) {
        articles = searchKnowledgeBase(store, q, category, deptId, 30);
        if (faqOnly) articles = articles.filter((a) => a.is_faq === 1);
      } else {
        articles = store.kb_articles
          .filter((a) => (includeUnpub || a.is_published === 1) && (!category || a.category === category) && (!deptId || a.department_id === deptId) && (!faqOnly || a.is_faq === 1))
          .filter((a) => !q || `${a.title} ${a.summary} ${a.content}`.toLowerCase().includes(q.toLowerCase()))
          .map((a) => enrichArticle(store, a))
          .sort((a, b) => b.views_count - a.views_count);
      }
      const popular = [...articles].sort((a, b) => b.views_count - a.views_count).slice(0, 5);
      const recent = [...articles].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
      return { status: 200, json: { articles, popular, recent } };
    }

    m = apiPath.match(/^\/api\/kb\/([A-Za-z0-9_\-]+)$/);
    if (method === "GET" && m) {
      const u = requireAuth();
      const ident = m[1];
      const art = /^\d+$/.test(ident)
        ? store.kb_articles.find((a) => a.id === Number(ident))
        : store.kb_articles.find((a) => a.slug === ident);
      if (!art || (!art.is_published && u.role !== "admin")) throw new APIError(404, "Knowledge base article not found.");
      art.views_count += 1;
      saveStore(store);
      const related = store.kb_articles
        .filter((a) => a.is_published === 1 && a.id !== art.id && (a.category === art.category || a.department_id === art.department_id))
        .sort((a, b) => b.views_count - a.views_count)
        .slice(0, 4)
        .map((a) => enrichArticle(store, a));
      return { status: 200, json: { article: enrichArticle(store, art), related } };
    }

    m = apiPath.match(/^\/api\/kb\/(\d+)\/feedback$/);
    if (method === "POST" && m) {
      requireAuth();
      const art = store.kb_articles.find((a) => a.id === Number(m![1]));
      if (!art) throw new APIError(404, "Article not found.");
      if (body.feedback === "helpful") art.helpful_count += 1;
      else if (body.feedback === "unhelpful") art.unhelpful_count += 1;
      else throw new APIError(400, "Feedback must be 'helpful' or 'unhelpful'.");
      saveStore(store);
      return { status: 200, json: { helpful_count: art.helpful_count, unhelpful_count: art.unhelpful_count } };
    }

    if (method === "POST" && apiPath === "/api/kb") {
      const u = requireRole(["admin"]);
      const title = String(body.title || "").trim();
      const content = String(body.content || "").trim();
      const deptId = Number(body.department_id || 0);
      if (!title || !content || !deptId) throw new APIError(400, "Title, content, and department are required.");
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55) || "article"}-${crypto.randomBytes(3).toString("hex")}`;
      const tags = Array.isArray(body.tags) ? body.tags.map(String) : String(body.tags || "").split(",").map((s) => s.trim()).filter(Boolean);
      const now = utcNowIso();
      const id = allocId(store, "kb_articles");
      store.kb_articles.push({
        id, slug, title, summary: String(body.summary || title).trim(), content,
        category: String(body.category || "Administrative Services").trim(), department_id: deptId, tags,
        is_faq: body.is_faq ? 1 : 0, is_verified: body.is_verified === false ? 0 : 1, is_published: body.is_published === false ? 0 : 1,
        source_ref: String(body.source_ref || "University Official Policy").trim(),
        views_count: 0, helpful_count: 0, unhelpful_count: 0, author_id: u.id, created_at: now, updated_at: now,
      });
      logAudit(store, u.id, u.full_name, u.role, "KB_CREATED", "kb_article", id, { title }, ip);
      saveStore(store);
      return { status: 201, json: { id, slug } };
    }

    m = apiPath.match(/^\/api\/kb\/(\d+)$/);
    if (method === "PUT" && m) {
      const u = requireRole(["admin"]);
      const art = store.kb_articles.find((a) => a.id === Number(m![1]));
      if (!art) throw new APIError(404, "Article not found.");
      if (body.title) art.title = String(body.title).trim();
      if (body.summary) art.summary = String(body.summary).trim();
      if (body.content) art.content = String(body.content).trim();
      if (body.category) art.category = String(body.category).trim();
      if (body.department_id) art.department_id = Number(body.department_id);
      if (body.source_ref) art.source_ref = String(body.source_ref).trim();
      if (body.tags !== undefined) art.tags = Array.isArray(body.tags) ? body.tags.map(String) : String(body.tags).split(",").map((s) => s.trim()).filter(Boolean);
      if ("is_faq" in body) art.is_faq = body.is_faq ? 1 : 0;
      if ("is_verified" in body) art.is_verified = body.is_verified ? 1 : 0;
      if ("is_published" in body) art.is_published = body.is_published ? 1 : 0;
      art.updated_at = utcNowIso();
      logAudit(store, u.id, u.full_name, u.role, "KB_UPDATED", "kb_article", art.id, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }
    if (method === "DELETE" && m) {
      const u = requireRole(["admin"]);
      const aid = Number(m[1]);
      store.kb_articles = store.kb_articles.filter((a) => a.id !== aid);
      logAudit(store, u.id, u.full_name, u.role, "KB_DELETED", "kb_article", aid, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    // AI STATUS DIAGNOSTIC
    if (method === "GET" && apiPath === "/api/ai/status") {
      requireAuth();
      return { status: 200, json: { provider: getAIProviderStatus() } };
    }

    // SCREENSHOT-BASED PROBLEM DETECTION (TRANSIENT VISION ANALYSIS — NEVER STORED ON DISK)
    if (method === "POST" && apiPath === "/api/ai/analyze-screenshot") {
      const u = requireAuth();
      if (!body.screenshot || typeof body.screenshot !== "object") {
        throw new APIError(400, "Please upload a PNG, JPG, or JPEG screenshot to analyze.", "MISSING_SCREENSHOT");
      }
      const validated = validateScreenshotPayload(body.screenshot as Record<string, unknown>);
      const studentNote = String(body.message || "").trim();
      const now = utcNowIso();

      let conv = body.conversation_id ? store.ai_conversations.find((c) => c.id === Number(body.conversation_id) && c.user_id === u.id) : undefined;
      const convTitle = studentNote ? `Screenshot: ${studentNote.slice(0, 50)}` : `Screenshot: ${validated.filename.slice(0, 50)}`;
      if (!conv) {
        conv = { id: allocId(store, "ai_conversations"), user_id: u.id, title: convTitle, created_at: now, updated_at: now };
        store.ai_conversations.push(conv);
      } else {
        if (conv.title === "New Support Conversation") conv.title = convTitle;
        conv.updated_at = now;
      }

      // Privacy protection: store ONLY metadata text, never raw screenshot base64
      const userDisplay = studentNote
        ? `📷 [Screenshot: ${validated.filename}] ${studentNote}`
        : `📷 [Screenshot uploaded: ${validated.filename}] Please analyze this screenshot and help me resolve the issue.`;
      const userMsg: AIMessage = {
        id: allocId(store, "ai_messages"), conversation_id: conv.id, sender: "user", content: userDisplay,
        sources: [], suggested_department_id: null, suggested_category: "", can_escalate: 0, feedback: null, created_at: now,
      };
      store.ai_messages.push(userMsg);

      const visionRes = await callGeminiVisionAPI(store, validated.mimeType, validated.cleanBase64, studentNote);
      const parsed = visionRes.parsed || null;
      const analysisContext = parsed
        ? `${studentNote} ${parsed.problem_detected} ${parsed.what_error_means} ${parsed.possible_cause} ${parsed.clearly_visible.join(" ")}`
        : visionRes.text
          ? `${studentNote} ${visionRes.text}`
          : `${studentNote} ${validated.filename}`;
      const routing = routeIssue(store, studentNote || (parsed?.problem_detected ?? validated.filename), analysisContext);

      // Prefer Gemini's matched valid department code if it exists in our 12 departments
      const matchedDept = parsed?.relevant_department_code
        ? store.departments.find((d) => d.code.toUpperCase() === parsed.relevant_department_code?.toUpperCase() && d.is_active === 1)
        : undefined;
      const finalDeptId = matchedDept?.id ?? routing.department_id;
      const finalDeptName = matchedDept?.name ?? routing.department_name;
      const finalDeptCode = matchedDept?.code ?? routing.department_code;
      const finalCategory = routing.category || "IT & Technical Support";

      const kbMatches = searchKnowledgeBase(store, analysisContext, "", null, 2).filter((a) => Number(a.relevance_score ?? 0) >= 6);
      const sources = kbMatches.map((a) => ({ id: a.id, slug: a.slug, title: a.title, source_ref: a.source_ref, department_name: a.department_name }));

      let detectiveReport: VisualDetectiveReport;
      let providerMode = "gemini_vision_grounded";

      if (parsed) {
        detectiveReport = {
          mode: "gemini_vision",
          filename: validated.filename,
          problem_detected: parsed.problem_detected,
          what_error_means: parsed.what_error_means,
          possible_cause: parsed.possible_cause,
          recommended_solution: parsed.recommended_solution,
          clearly_visible: parsed.clearly_visible.length
            ? parsed.clearly_visible
            : [`Visible interface/error elements inspected from ${validated.filename}.`],
          likely_interpretations: parsed.likely_interpretations.length
            ? parsed.likely_interpretations
            : [parsed.possible_cause],
          unverifiable_from_screenshot: parsed.unverifiable_from_screenshot.length
            ? parsed.unverifiable_from_screenshot
            : ["Actual bank/payment settlement status, university ERP records, and live backend account status cannot be verified from a screenshot alone."],
          relevant_department: finalDeptName,
          department_id: finalDeptId,
          department_code: finalDeptCode,
          category: finalCategory,
          follow_up_prompts: parsed.follow_up_prompts.length
            ? parsed.follow_up_prompts
            : [
                "What details should I include in my support ticket?",
                `How long does ${finalDeptName} usually take to resolve this?`,
              ],
        };
      } else if (visionRes.text) {
        detectiveReport = {
          mode: "gemini_vision",
          filename: validated.filename,
          problem_detected: studentNote || `Visual issue inspected in ${validated.filename}`,
          what_error_means: visionRes.text.slice(0, 420),
          possible_cause: "Likely a campus portal session, sync, or validation error based on the visible message.",
          recommended_solution: [
            "Review the visible error message carefully and follow the suggested steps above.",
            "Refresh or re-login in an incognito browser session to rule out cached session errors.",
            `If the error persists, submit a support request to ${finalDeptName} with this screenshot attached.`,
          ],
          clearly_visible: [`Screenshot ${validated.filename} was inspected by Gemini Vision.`],
          likely_interpretations: ["See the explanation above for the likely meaning of the visible message."],
          unverifiable_from_screenshot: ["Backend student records, bank/payment settlement confirmation, and server logs cannot be verified from a screenshot alone."],
          relevant_department: finalDeptName,
          department_id: finalDeptId,
          department_code: finalDeptCode,
          category: finalCategory,
          follow_up_prompts: [
            "Explain the recommended steps in simpler terms",
            "What should I attach when creating a support request?",
          ],
        };
      } else {
        providerMode = "vision_unavailable";
        const kbSteps = kbMatches.length
          ? kbMatches[0].content.split(/\n+/).map((l) => l.replace(/^\d+\.\s*/, "").trim()).filter(Boolean).slice(0, 4)
          : [];
        detectiveReport = {
          mode: "unavailable",
          filename: validated.filename,
          problem_detected: studentNote
            ? `Live Gemini Vision unavailable (${visionRes.errorCode}) — routed using your note: "${studentNote.slice(0, 90)}"`
            : `Live Gemini Vision unavailable (${visionRes.errorCode}) — image pixels could not be inspected`,
          what_error_means: `${visionRes.errorMessage} Because live vision inspection could not read the pixels of ${validated.filename}, UniCare will not guess or invent what error text appears in the image.`,
          possible_cause: kbMatches.length
            ? `Based solely on your written description (not verified from the screenshot pixels), this resembles: ${kbMatches[0].title}.`
            : "Cannot determine the visual error cause until live Gemini Vision is enabled or you type the exact error message shown on screen.",
          recommended_solution: kbSteps.length
            ? [
                ...kbSteps,
                `If unresolved, click Create Support Request below to send this directly to ${finalDeptName} with your screenshot attached.`,
              ]
            : [
                "Type the exact error text or code visible on your screen in the chat box so UniCare can match verified university troubleshooting guides.",
                "Try reloading the campus portal in a fresh incognito/private browser window to rule out expired cookies.",
                `Click Create Support Request below to route this issue to ${finalDeptName} and attach ${validated.filename} for staff review.`,
              ],
          clearly_visible: [
            `Uploaded file received and validated (${validated.filename}, ${Math.max(1, Math.round(validated.sizeBytes / 1024))} KB, valid ${validated.mimeType}).`,
            `No visual text inside the screenshot has been verified yet because live Gemini Vision returned ${visionRes.errorCode}.`,
          ],
          likely_interpretations: studentNote
            ? [`Based on your text note only, this likely belongs to ${finalDeptName}.`]
            : ["No interpretation made yet — type the error message shown in your screenshot or configure GEMINI_API_KEY for visual inspection."],
          unverifiable_from_screenshot: [
            "Visual error text/codes inside the screenshot (pending live Gemini Vision key).",
            "Actual bank/payment confirmation, transaction status, attendance logs, or official student database records.",
          ],
          relevant_department: finalDeptName,
          department_id: finalDeptId,
          department_code: finalDeptCode,
          category: finalCategory,
          follow_up_prompts: [
            "What error text should I share so you can troubleshoot it?",
            `What information does ${finalDeptName} need in my ticket?`,
          ],
          error_code: visionRes.errorCode,
          error_message: visionRes.errorMessage,
        };
      }

      const finalContent = formatDetectiveMarkdown(detectiveReport);

      const aiMsg: AIMessage = {
        id: allocId(store, "ai_messages"),
        conversation_id: conv.id,
        sender: "assistant",
        content: finalContent,
        sources,
        suggested_department_id: finalDeptId,
        suggested_category: finalCategory,
        can_escalate: 1,
        feedback: null,
        created_at: utcNowIso(),
        detective_report: detectiveReport,
      };
      store.ai_messages.push(aiMsg);
      logAudit(store, u.id, u.full_name, u.role, "AI_SCREENSHOT_ANALYZED", "ai_conversation", conv.id, { filename: validated.filename, size_bytes: validated.sizeBytes, mode: providerMode }, ip);
      saveStore(store);

      return {
        status: 200,
        json: {
          conversation_id: conv.id,
          user_message: userMsg,
          assistant_message: {
            ...aiMsg,
            suggested_department_name: finalDeptName,
            can_escalate: true,
            provider_mode: providerMode,
            detective_report: detectiveReport,
            ai_notice: visionRes.errorCode !== "NONE" ? visionRes.errorMessage : "",
            ai_error_code: visionRes.errorCode,
          },
        },
      };
    }

    // VOICE TRANSCRIPTION (ALL 26 LANGUAGES — TRANSIENT IN-MEMORY ONLY, NEVER STORED)
    if (method === "POST" && apiPath === "/api/ai/transcribe-voice") {
      requireAuth();
      const lang = resolveLanguage(body.language_code || body.language, body.language_label);
      if (!SUPPORTED_VOICE_LANGUAGES[lang.code]) {
        throw new APIError(400, "Unsupported voice language code.", "UNSUPPORTED_LANGUAGE");
      }
      const browserHint = String(body.browser_hint || "").trim();
      let rawAudio = String(body.audio_base64 || "").trim();
      let mimeType = normalizeAudioMime(String(body.mime_type || "audio/webm"));
      if (rawAudio.startsWith("data:") && rawAudio.includes(",")) {
        const hdr = rawAudio.slice(5, rawAudio.indexOf(";")).trim();
        if (hdr) mimeType = normalizeAudioMime(hdr);
        rawAudio = rawAudio.slice(rawAudio.indexOf(",") + 1);
      }
      if (!rawAudio) {
        if (browserHint) {
          return { status: 200, json: { transcript: browserHint, language_code: lang.code, language_label: lang.label, engine: "browser_speech" } };
        }
        throw new APIError(400, "No audio data received.", "EMPTY_AUDIO");
      }
      if (!ALLOWED_AUDIO_MIME_PREFIXES.some((p) => mimeType.startsWith(p))) {
        throw new APIError(400, "Unsupported audio format.", "UNSUPPORTED_AUDIO");
      }
      const buf = Buffer.from(rawAudio, "base64");
      if (buf.length < 100) {
        if (browserHint) {
          return { status: 200, json: { transcript: browserHint, language_code: lang.code, language_label: lang.label, engine: "browser_speech" } };
        }
        throw new APIError(400, "Recording was too short. Please speak clearly and try again.", "AUDIO_TOO_SHORT");
      }
      if (buf.length > MAX_AUDIO_BYTES) {
        throw new APIError(400, "Voice recording exceeded the 6 MB limit. Please record a shorter question.", "AUDIO_TOO_LARGE");
      }

      const res = await callGeminiAudioTranscribeAPI(mimeType, buf.toString("base64"), lang);
      if (res.transcript !== null) {
        const finalTranscript = res.transcript || browserHint;
        return {
          status: 200,
          json: {
            transcript: finalTranscript,
            language_code: lang.code,
            language_label: lang.label,
            engine: res.transcript ? "gemini_audio" : "browser_speech",
            model: res.modelUsed || "",
          },
        };
      }
      if (browserHint) {
        return {
          status: 200,
          json: {
            transcript: browserHint,
            language_code: lang.code,
            language_label: lang.label,
            engine: "browser_speech",
            notice: res.errorMessage,
          },
        };
      }
      throw new APIError(503, res.errorMessage || "Unable to transcribe audio right now.", res.errorCode || "TRANSCRIBE_UNAVAILABLE");
    }

    // AI SUPPORT ASSISTANT
    if (method === "GET" && apiPath === "/api/ai/conversations") {
      const u = requireAuth();
      const convs = store.ai_conversations.filter((c) => c.user_id === u.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 20);
      const reqId = searchParams.get("conversation_id") ? Number(searchParams.get("conversation_id")) : (convs[0]?.id ?? null);
      const own = convs.find((c) => c.id === reqId);
      const messages = own
        ? store.ai_messages.filter((msg) => msg.conversation_id === own.id).map((msg) => ({
            ...msg,
            suggested_department_name: msg.suggested_department_id ? (store.departments.find((d) => d.id === msg.suggested_department_id)?.name || "") : "",
          }))
        : [];
      return { status: 200, json: { conversations: convs, active_conversation_id: own?.id ?? null, messages, provider: getAIProviderStatus() } };
    }

    if (method === "POST" && apiPath === "/api/ai/conversations") {
      const u = requireAuth();
      const now = utcNowIso();
      const conv: AIConversation = { id: allocId(store, "ai_conversations"), user_id: u.id, title: String(body.title || "New Support Conversation").slice(0, 100), created_at: now, updated_at: now };
      store.ai_conversations.push(conv);
      saveStore(store);
      return { status: 201, json: conv };
    }

    m = apiPath.match(/^\/api\/ai\/conversations\/(\d+)$/);
    if (method === "DELETE" && m) {
      const u = requireAuth();
      const cid = Number(m[1]);
      store.ai_conversations = store.ai_conversations.filter((c) => !(c.id === cid && c.user_id === u.id));
      store.ai_messages = store.ai_messages.filter((msg) => msg.conversation_id !== cid);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    if (method === "POST" && apiPath === "/api/ai/chat") {
      const u = requireAuth();
      const message = String(body.message || "").trim();
      if (!message) throw new APIError(400, "Please enter a question for UniCare AI.");
      const now = utcNowIso();
      let conv = body.conversation_id ? store.ai_conversations.find((c) => c.id === Number(body.conversation_id) && c.user_id === u.id) : undefined;
      if (!conv) {
        conv = { id: allocId(store, "ai_conversations"), user_id: u.id, title: message.slice(0, 65), created_at: now, updated_at: now };
        store.ai_conversations.push(conv);
      } else {
        if (conv.title === "New Support Conversation") conv.title = message.slice(0, 65);
        conv.updated_at = now;
      }
      const history = store.ai_messages.filter((msg) => msg.conversation_id === conv!.id);
      const userMsg: AIMessage = { id: allocId(store, "ai_messages"), conversation_id: conv.id, sender: "user", content: message, sources: [], suggested_department_id: null, suggested_category: "", can_escalate: 0, feedback: null, created_at: now };
      store.ai_messages.push(userMsg);
      const reply = await generateAIReply(store, message, history, { code: String(body.language || ""), label: String(body.language_label || "") });
      const aNow = utcNowIso();
      const aiMsg: AIMessage = {
        id: allocId(store, "ai_messages"), conversation_id: conv.id, sender: "assistant", content: reply.content,
        sources: reply.sources, suggested_department_id: reply.suggested_department_id, suggested_category: reply.suggested_category,
        can_escalate: reply.can_escalate ? 1 : 0, feedback: null, created_at: aNow,
      };
      store.ai_messages.push(aiMsg);
      saveStore(store);
      return {
        status: 200,
        json: {
          conversation_id: conv.id,
          user_message: userMsg,
          assistant_message: {
            ...aiMsg,
            suggested_department_name: reply.suggested_department_name,
            can_escalate: Boolean(aiMsg.can_escalate),
            provider_mode: reply.provider_mode,
            ai_notice: "ai_notice" in reply ? reply.ai_notice : "",
            ai_error_code: "ai_error_code" in reply ? reply.ai_error_code : "NONE",
          },
        },
      };
    }

    if (method === "POST" && apiPath === "/api/ai/retry") {
      const u = requireAuth();
      const cid = Number(body.conversation_id || 0);
      const conv = store.ai_conversations.find((c) => c.id === cid && c.user_id === u.id);
      if (!conv) throw new APIError(404, "Conversation not found.");
      const userMsgs = store.ai_messages.filter((msg) => msg.conversation_id === cid && msg.sender === "user");
      const lastUser = userMsgs[userMsgs.length - 1];
      if (!lastUser) throw new APIError(400, "No message to retry.");
      store.ai_messages = store.ai_messages.filter((msg) => !(msg.conversation_id === cid && msg.sender === "assistant" && msg.id > lastUser.id));
      const history = store.ai_messages.filter((msg) => msg.conversation_id === cid && msg.id < lastUser.id);
      const reply = await generateAIReply(store, lastUser.content, history, { code: String(body.language || ""), label: String(body.language_label || "") });
      const aiMsg: AIMessage = {
        id: allocId(store, "ai_messages"), conversation_id: cid, sender: "assistant", content: reply.content,
        sources: reply.sources, suggested_department_id: reply.suggested_department_id, suggested_category: reply.suggested_category,
        can_escalate: reply.can_escalate ? 1 : 0, feedback: null, created_at: utcNowIso(),
      };
      store.ai_messages.push(aiMsg);
      saveStore(store);
      return { status: 200, json: { assistant_message: { ...aiMsg, suggested_department_name: reply.suggested_department_name, can_escalate: Boolean(aiMsg.can_escalate) } } };
    }

    m = apiPath.match(/^\/api\/ai\/messages\/(\d+)\/feedback$/);
    if (method === "POST" && m) {
      const u = requireAuth();
      const mid = Number(m[1]);
      if (body.feedback !== "helpful" && body.feedback !== "unhelpful") throw new APIError(400, "Feedback must be 'helpful' or 'unhelpful'.");
      const msg = store.ai_messages.find((x) => x.id === mid);
      const conv = msg ? store.ai_conversations.find((c) => c.id === msg.conversation_id && c.user_id === u.id) : null;
      if (!msg || !conv) throw new APIError(404, "Message not found.");
      msg.feedback = body.feedback;
      saveStore(store);
      return { status: 200, json: { ok: true, feedback: msg.feedback } };
    }

    // GUIDED PROBLEM SOLVER
    if (method === "GET" && apiPath === "/api/guided/catalog") {
      requireAuth();
      const catalog = GUIDED_FLOWS.map((f) => {
        const d = store.departments.find((x) => x.code === f.department_code);
        return { ...f, department_id: d?.id || null, department_name: d?.name || "" };
      });
      return { status: 200, json: { catalog } };
    }

    if (method === "POST" && apiPath === "/api/guided/diagnose") {
      requireAuth();
      const category = String(body.category || "").trim();
      const description = String(body.description || "").trim();
      const flowId = String(body.flow_id || "").trim();
      const catalog = GUIDED_FLOWS.map((f) => {
        const d = store.departments.find((x) => x.code === f.department_code);
        return { ...f, department_id: d?.id || null, department_name: d?.name || "" };
      });
      let selected = flowId ? catalog.find((f) => f.id === flowId) : undefined;
      if (!selected) {
        const descL = description.toLowerCase();
        const catL = category.toLowerCase();
        let bestScore = -1;
        for (const f of catalog) {
          let sc = catL && f.category.toLowerCase() === catL ? 4 : 0;
          for (const kw of f.keywords) if (descL.includes(kw)) sc += 3;
          if (sc > bestScore) { bestScore = sc; selected = f; }
        }
      }
      if (!selected) selected = catalog[0];
      const routing = routeIssue(store, selected.title, description || selected.title, category || selected.category);
      const related_articles = store.kb_articles.filter((a) => a.is_published === 1 && selected!.kb_slugs.includes(a.slug)).map((a) => enrichArticle(store, a));
      return {
        status: 200,
        json: {
          flow: selected,
          related_articles,
          routing,
          prefill_ticket: {
            title: description.length > 8 ? description.slice(0, 90) : selected.title,
            description: `Guided Problem Solver Escalation (${selected.title})\n\nStudent issue details: ${description || "Issue remains unresolved after completing guided troubleshooting steps."}`,
            category: selected.category,
            department_id: routing.department_id || selected.department_id,
            priority: routing.recommended_priority || "Medium",
          },
        },
      };
    }

    // ROUTING PREVIEW
    if (method === "POST" && apiPath === "/api/routing/preview") {
      requireAuth();
      return { status: 200, json: { routing: routeIssue(store, String(body.title || ""), String(body.description || ""), String(body.category || "")) } };
    }

    // SUPPORT TICKETS
    if (method === "GET" && apiPath === "/api/tickets") {
      const u = requireAuth();
      let list = [...store.tickets];
      if (u.role === "student") list = list.filter((t) => t.student_id === u.id);
      else if (u.role === "staff") {
        if (!isLeadStaffCoordinator(u)) {
          list = list.filter((t) => t.department_id === u.department_id);
        }
        const scope = searchParams.get("scope") || "";
        if (scope === "assigned") list = list.filter((t) => t.assigned_staff_id === u.id || (isLeadStaffCoordinator(u) && t.status !== "Resolved" && t.status !== "Closed"));
        else if (scope === "resolved") list = list.filter((t) => t.status === "Resolved" || t.status === "Closed");
        else if (scope === "escalated") list = list.filter((t) => t.escalated === 1 || t.priority === "High" || t.priority === "Urgent");
      } else if (searchParams.get("department_id")) {
        list = list.filter((t) => t.department_id === Number(searchParams.get("department_id")));
      }

      const stF = searchParams.get("status") || "";
      if (stF && stF !== "All") {
        if (stF === "Pending") list = list.filter((t) => ["Open", "Assigned", "Acknowledged", "Additional Info Requested"].includes(t.status));
        else list = list.filter((t) => t.status === stF);
      }
      const prF = searchParams.get("priority") || "";
      if (prF && prF !== "All") list = list.filter((t) => t.priority === prF);

      let enriched = list.map((t) => enrichTicketRow(store, t));
      const qF = (searchParams.get("q") || "").trim().toLowerCase();
      if (qF) {
        enriched = enriched.filter((t) => `${t.ticket_code} ${t.title} ${t.description} ${t.student_name} ${t.department_name}`.toLowerCase().includes(qF));
      }
      enriched.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      return { status: 200, json: { tickets: enriched } };
    }

    if (method === "POST" && apiPath === "/api/tickets") {
      const u = requireAuth();
      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();
      let category = String(body.category || "").trim();
      let priority = String(body.priority || "").trim() as TicketRecord["priority"];
      if (title.length < 4) throw new APIError(400, "Please provide a descriptive issue title (at least 4 characters).");
      if (description.length < 10) throw new APIError(400, "Please describe your issue in at least 10 characters so we can route and resolve it.");

      const routing = routeIssue(store, title, description, category);
      let chosenDeptId = routing.department_id;
      let isAuto = 1;
      let routingReason = routing.explanation;
      if (body.department_id && /^\d+$/.test(String(body.department_id))) {
        const reqDid = Number(body.department_id);
        const foundDept = store.departments.find((d) => d.id === reqDid && d.is_active === 1);
        if (foundDept) {
          if (reqDid !== chosenDeptId) {
            isAuto = 0;
            routingReason = `Student selected ${foundDept.name} (AI Router suggested ${routing.department_name} at ${Math.round(routing.confidence * 100)}%).`;
          }
          chosenDeptId = reqDid;
        }
      }
      if (!TICKET_PRIORITIES.includes(priority)) {
        priority = (TICKET_PRIORITIES.includes(routing.recommended_priority as TicketRecord["priority"]) ? routing.recommended_priority : "Medium") as TicketRecord["priority"];
      }
      if (!category) category = routing.category || "Administrative Services";

      const staff = pickStaffForDepartment(store, chosenDeptId);
      const staffId = staff?.id || null;
      const code = nextTicketCode(store);
      const now = utcNowIso();
      const ownerId = u.role === "admin" && body.student_id ? Number(body.student_id) : u.id;
      const tid = allocId(store, "tickets");
      const rec: TicketRecord = {
        id: tid, ticket_code: code, title: title.slice(0, 180), description, category,
        department_id: chosenDeptId, student_id: ownerId, assigned_staff_id: staffId,
        priority, status: staffId ? "Assigned" : "Open", resolution_summary: "",
        routing_confidence: routing.confidence, routing_rule_id: routing.rule_id,
        routing_explanation: routingReason, escalated: 0, created_at: now, updated_at: now, resolved_at: null,
      };
      store.tickets.push(rec);

      const deptName = store.departments.find((d) => d.id === chosenDeptId)?.name || "";
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: "", to_status: "Open", changed_by_id: u.id, note: "Support ticket submitted.", created_at: now });
      if (staffId) {
        store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: "Open", to_status: "Assigned", changed_by_id: staffId, note: `Routed to ${deptName} and assigned to ${staff!.full_name}.`, created_at: now });
      }
      store.ticket_assignments.push({
        id: allocId(store, "ticket_assignments"), ticket_id: tid, from_department_id: null, to_department_id: chosenDeptId,
        assigned_staff_id: staffId, routing_rule_id: routing.rule_id, confidence: routing.confidence,
        reason: routingReason, assigned_by_id: isAuto ? null : u.id, is_auto: isAuto, created_at: now,
      });

      if (body.attachment && typeof body.attachment === "object") {
        saveAttachment(store, tid, u.id, body.attachment as Record<string, unknown>);
      }

      createNotification(store, ownerId, "ticket_created", `Ticket ${code} Created & Routed`, `Your request '${title.slice(0, 60)}' has been routed to ${deptName}.`, "ticket", tid);
      if (staffId) {
        createNotification(store, staffId, "ticket_assigned", `New ${priority} Ticket ${code} Assigned`, `${u.full_name} submitted: ${title.slice(0, 70)}`, "ticket", tid);
      }
      const leadStaff = store.users.find((x) => x.role === "staff" && x.email.toLowerCase() === "staff@unicare.edu");
      if (leadStaff && leadStaff.id !== staffId) {
        createNotification(store, leadStaff.id, "ticket_assigned", `New ${priority} Ticket ${code} (${deptName})`, `${u.full_name} submitted: ${title.slice(0, 70)}`, "ticket", tid);
      }
      logAudit(store, u.id, u.full_name, u.role, "TICKET_CREATED", "ticket", code, { department: deptName, priority, auto_routed: Boolean(isAuto) }, ip);
      saveStore(store);
      return { status: 201, json: { ticket: buildTicketDetail(store, tid, u.role), routing } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)$/);
    if (method === "GET" && m) {
      const u = requireAuth();
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t) throw new APIError(404, "Support ticket not found.");
      if (!canAccessTicket(u, t)) {
        logAudit(store, u.id, u.full_name, u.role, "UNAUTHORIZED_TICKET_ACCESS", "ticket", t.ticket_code, {}, ip);
        saveStore(store);
        throw new APIError(403, "You do not have permission to view this support ticket.", "FORBIDDEN");
      }
      return { status: 200, json: { ticket: buildTicketDetail(store, tid, u.role) } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)\/reply$/);
    if (method === "POST" && m) {
      const u = requireAuth();
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t) throw new APIError(404, "Ticket not found.");
      if (!canAccessTicket(u, t)) throw new APIError(403, "You are not authorized to reply to this ticket.", "FORBIDDEN");
      const msg = String(body.message || "").trim();
      if (!msg) throw new APIError(400, "Reply message cannot be empty.");
      const isInternal = body.is_internal && u.role !== "student" ? 1 : 0;
      const now = utcNowIso();
      store.ticket_responses.push({ id: allocId(store, "ticket_responses"), ticket_id: tid, author_id: u.id, message: msg, is_internal: isInternal, created_at: now });
      t.updated_at = now;
      if (u.role === "student") {
        if (t.status === "Additional Info Requested") {
          t.status = "In Progress";
          store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: "Additional Info Requested", to_status: "In Progress", changed_by_id: u.id, note: "Student provided requested information.", created_at: now });
        }
        if (t.assigned_staff_id) createNotification(store, t.assigned_staff_id, "student_reply", `Student Reply on ${t.ticket_code}`, `${u.full_name} replied: ${msg.slice(0, 80)}`, "ticket", tid);
      } else if (!isInternal) {
        createNotification(store, t.student_id, "staff_reply", `New Staff Response on ${t.ticket_code}`, `${u.full_name} replied: ${msg.slice(0, 80)}`, "ticket", tid);
      }
      logAudit(store, u.id, u.full_name, u.role, "TICKET_REPLIED", "ticket", t.ticket_code, { internal: Boolean(isInternal) }, ip);
      saveStore(store);
      return { status: 200, json: { ticket: buildTicketDetail(store, tid, u.role) } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)\/status$/);
    if (method === "PUT" && m) {
      const u = requireAuth();
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t) throw new APIError(404, "Ticket not found.");
      if (!canAccessTicket(u, t)) throw new APIError(403, "Unauthorized.", "FORBIDDEN");
      const newStatus = String(body.status || "").trim() as TicketRecord["status"];
      if (!TICKET_STATUSES.includes(newStatus)) throw new APIError(400, `Invalid status '${newStatus}'.`);
      if (u.role === "student" && !(t.status === "Resolved" && newStatus === "Closed")) {
        throw new APIError(403, "Students can only confirm and close resolved tickets.", "FORBIDDEN");
      }
      const prev = t.status;
      const note = String(body.note || "").trim();
      const now = utcNowIso();
      t.status = newStatus;
      if (body.resolution_summary !== undefined) t.resolution_summary = String(body.resolution_summary || "").trim();
      if (u.role === "staff" && !t.assigned_staff_id) t.assigned_staff_id = u.id;
      t.updated_at = now;
      if ((newStatus === "Resolved" || newStatus === "Closed") && !t.resolved_at) t.resolved_at = now;
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: prev, to_status: newStatus, changed_by_id: u.id, note: note || `Status updated to ${newStatus}.`, created_at: now });
      if (u.role !== "student") {
        createNotification(store, t.student_id, newStatus === "Resolved" ? "ticket_resolved" : "status_update", `Ticket ${t.ticket_code} is now ${newStatus}`, note || t.resolution_summary || `Status changed from ${prev} to ${newStatus}.`, "ticket", tid);
      }
      logAudit(store, u.id, u.full_name, u.role, "TICKET_STATUS_UPDATED", "ticket", t.ticket_code, { from: prev, to: newStatus }, ip);
      saveStore(store);
      return { status: 200, json: { ticket: buildTicketDetail(store, tid, u.role) } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)\/reassign$/);
    if (method === "PUT" && m) {
      const u = requireRole(["staff", "admin"]);
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t || !canAccessTicket(u, t)) throw new APIError(403, "Unauthorized.", "FORBIDDEN");
      const newDeptId = Number(body.department_id || t.department_id);
      const dept = store.departments.find((d) => d.id === newDeptId);
      if (!dept) throw new APIError(404, "Target department not found.");
      const prevDeptId = t.department_id;
      const newStaffId = body.assigned_staff_id ? Number(body.assigned_staff_id) : (pickStaffForDepartment(store, newDeptId)?.id || null);
      const reason = String(body.reason || `Reassigned to ${dept.name} by ${u.full_name}`).trim();
      const now = utcNowIso();
      t.department_id = newDeptId;
      t.assigned_staff_id = newStaffId;
      t.updated_at = now;
      store.ticket_assignments.push({ id: allocId(store, "ticket_assignments"), ticket_id: tid, from_department_id: prevDeptId, to_department_id: newDeptId, assigned_staff_id: newStaffId, routing_rule_id: null, confidence: 1, reason, assigned_by_id: u.id, is_auto: 0, created_at: now });
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: t.status, to_status: t.status, changed_by_id: u.id, note: `Reassigned to ${dept.name}. ${reason}`, created_at: now });
      createNotification(store, t.student_id, "ticket_reassigned", `Ticket ${t.ticket_code} Routed to ${dept.name}`, reason, "ticket", tid);
      if (newStaffId) createNotification(store, newStaffId, "ticket_assigned", `Ticket ${t.ticket_code} Reassigned to You`, reason, "ticket", tid);
      logAudit(store, u.id, u.full_name, u.role, "TICKET_REASSIGNED", "ticket", t.ticket_code, { to_department: dept.name, reason }, ip);
      saveStore(store);
      return { status: 200, json: { ticket: buildTicketDetail(store, tid, u.role) } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)\/escalate$/);
    if (method === "POST" && m) {
      const u = requireAuth();
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t || !canAccessTicket(u, t)) throw new APIError(403, "Unauthorized.", "FORBIDDEN");
      const reason = String(body.reason || "Escalated for urgent department attention.").trim();
      const now = utcNowIso();
      t.escalated = 1;
      t.priority = t.priority === "High" ? "Urgent" : "High";
      t.updated_at = now;
      store.ticket_status_history.push({ id: allocId(store, "ticket_status_history"), ticket_id: tid, from_status: t.status, to_status: t.status, changed_by_id: u.id, note: `Escalated (${t.priority}): ${reason}`, created_at: now });
      if (t.assigned_staff_id) createNotification(store, t.assigned_staff_id, "escalation", `Ticket ${t.ticket_code} Escalated`, reason, "ticket", tid);
      for (const a of store.users.filter((x) => x.role === "admin" && x.is_active === 1)) {
        createNotification(store, a.id, "escalation", `Escalated Ticket ${t.ticket_code}`, reason, "ticket", tid);
      }
      logAudit(store, u.id, u.full_name, u.role, "TICKET_ESCALATED", "ticket", t.ticket_code, { reason }, ip);
      saveStore(store);
      return { status: 200, json: { ticket: buildTicketDetail(store, tid, u.role) } };
    }

    m = apiPath.match(/^\/api\/tickets\/(\d+)\/attachments$/);
    if (method === "POST" && m) {
      const u = requireAuth();
      const tid = Number(m[1]);
      const t = store.tickets.find((x) => x.id === tid);
      if (!t || !canAccessTicket(u, t)) throw new APIError(403, "Unauthorized.", "FORBIDDEN");
      const att = saveAttachment(store, tid, u.id, body);
      saveStore(store);
      return { status: 201, json: { attachment: att } };
    }

    m = apiPath.match(/^\/api\/attachments\/(\d+)$/);
    if (method === "GET" && m) {
      const u = requireAuth();
      const att = store.ticket_attachments.find((a) => a.id === Number(m![1]));
      if (!att) throw new APIError(404, "Attachment not found.");
      const t = store.tickets.find((x) => x.id === att.ticket_id);
      if (!t || !canAccessTicket(u, t)) throw new APIError(403, "Unauthorized.", "FORBIDDEN");
      return { status: 200, binary: { data: new Uint8Array(Buffer.from(att.content_base64, "base64")), contentType: att.mime_type, filename: att.original_name } };
    }

    // NOTIFICATIONS & ANNOUNCEMENTS
    if (method === "GET" && apiPath === "/api/notifications") {
      const u = requireAuth();
      const list = store.notifications.filter((n) => n.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 60);
      return { status: 200, json: { notifications: list, unread_count: list.filter((n) => n.is_read === 0).length } };
    }

    m = apiPath.match(/^\/api\/notifications\/(\d+)\/read$/);
    if (method === "PUT" && m) {
      const u = requireAuth();
      const n = store.notifications.find((x) => x.id === Number(m![1]) && x.user_id === u.id);
      if (n) { n.is_read = 1; saveStore(store); }
      return { status: 200, json: { ok: true } };
    }

    if (method === "PUT" && apiPath === "/api/notifications/read-all") {
      const u = requireAuth();
      for (const n of store.notifications) if (n.user_id === u.id) n.is_read = 1;
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    if (method === "GET" && apiPath === "/api/announcements") {
      const u = requireAuth();
      const list = store.announcements
        .filter((a) => u.role === "admin" || (a.is_active === 1 && (a.target_role === "all" || a.target_role === u.role)))
        .sort((a, b) => b.is_pinned - a.is_pinned || b.created_at.localeCompare(a.created_at))
        .map((a) => ({ ...a, author_name: store.users.find((x) => x.id === a.author_id)?.full_name || "Admin" }));
      return { status: 200, json: { announcements: list } };
    }

    if (method === "POST" && apiPath === "/api/announcements") {
      const u = requireRole(["admin"]);
      const title = String(body.title || "").trim();
      const msg = String(body.body || "").trim();
      if (!title || !msg) throw new APIError(400, "Announcement title and body are required.");
      const target = (["all", "student", "staff"].includes(String(body.target_role)) ? body.target_role : "all") as AnnouncementRecord["target_role"];
      const prio = (["Normal", "Important", "Urgent"].includes(String(body.priority)) ? body.priority : "Normal") as AnnouncementRecord["priority"];
      const id = allocId(store, "announcements");
      store.announcements.push({ id, title, body: msg, target_role: target, priority: prio, is_pinned: body.is_pinned ? 1 : 0, is_active: 1, author_id: u.id, created_at: utcNowIso() });
      const recipients = store.users.filter((x) => x.is_active === 1 && (target === "all" ? x.role !== "admin" : x.role === target));
      for (const r of recipients) createNotification(store, r.id, "announcement", `Announcement: ${title.slice(0, 60)}`, msg.slice(0, 120), "announcement", id);
      logAudit(store, u.id, u.full_name, u.role, "ANNOUNCEMENT_CREATED", "announcement", id, { title, target }, ip);
      saveStore(store);
      return { status: 201, json: { id } };
    }

    m = apiPath.match(/^\/api\/announcements\/(\d+)$/);
    if (method === "DELETE" && m) {
      requireRole(["admin"]);
      store.announcements = store.announcements.filter((a) => a.id !== Number(m![1]));
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    // STAFF DASHBOARD
    if (method === "GET" && apiPath === "/api/staff/dashboard") {
      const u = requireRole(["staff"]);
      const cutoff = dateCutoff(searchParams.get("days"));
      const isLead = isLeadStaffCoordinator(u);
      const list = store.tickets.filter((t) => (isLead || t.department_id === u.department_id) && (!cutoff || t.created_at >= cutoff));
      return {
        status: 200,
        json: {
          department: store.departments.find((d) => d.id === u.department_id) || null,
          kpis: {
            total: list.length,
            pending: list.filter((t) => ["Open", "Assigned", "Acknowledged", "Additional Info Requested"].includes(t.status)).length,
            in_progress: list.filter((t) => t.status === "In Progress").length,
            resolved: list.filter((t) => t.status === "Resolved" || t.status === "Closed").length,
            high_priority: list.filter((t) => (t.priority === "High" || t.priority === "Urgent") && t.status !== "Resolved" && t.status !== "Closed").length,
            escalated: list.filter((t) => t.escalated === 1 && t.status !== "Resolved" && t.status !== "Closed").length,
            assigned_to_me: list.filter((t) => t.assigned_staff_id === u.id || (isLead && t.status !== "Resolved" && t.status !== "Closed")).length,
          },
          recent_tickets: list.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id).slice(0, 12).map((t) => enrichTicketRow(store, t)),
        },
      };
    }

    // ADMIN DASHBOARD & ANALYTICS
    if (method === "GET" && apiPath === "/api/admin/dashboard") {
      requireRole(["admin"]);
      const cutoff = dateCutoff(searchParams.get("days") || "30");
      const tickets = store.tickets.filter((t) => !cutoff || t.created_at >= cutoff);
      const by_department = store.departments.map((d) => {
        const dt = tickets.filter((t) => t.department_id === d.id);
        return {
          id: d.id, code: d.code, name: d.name, short_name: d.short_name,
          total: dt.length,
          active_count: dt.filter((t) => t.status !== "Resolved" && t.status !== "Closed").length,
          resolved_count: dt.filter((t) => t.status === "Resolved" || t.status === "Closed").length,
          high_priority_count: dt.filter((t) => t.priority === "High" || t.priority === "Urgent").length,
        };
      }).sort((a, b) => b.total - a.total || a.id - b.id);

      const by_priority = TICKET_PRIORITIES.map((priority) => ({ priority, count: tickets.filter((t) => t.priority === priority).length }));
      const trendMap = new Map<string, { day: string; created_count: number; resolved_count: number }>();
      for (const t of tickets) {
        const day = t.created_at.slice(0, 10);
        const cur = trendMap.get(day) || { day, created_count: 0, resolved_count: 0 };
        cur.created_count += 1;
        if (t.status === "Resolved" || t.status === "Closed") cur.resolved_count += 1;
        trendMap.set(day, cur);
      }
      const trends = [...trendMap.values()].sort((a, b) => a.day.localeCompare(b.day));
      const aiReplies = store.ai_messages.filter((msg) => msg.sender === "assistant");
      return {
        status: 200,
        json: {
          kpis: {
            total_users: store.users.length,
            total_students: store.users.filter((x) => x.role === "student").length,
            total_staff: store.users.filter((x) => x.role === "staff").length,
            total_tickets: tickets.length,
            open: tickets.filter((t) => t.status === "Open").length,
            pending: tickets.filter((t) => ["Open", "Assigned", "Acknowledged", "Additional Info Requested"].includes(t.status)).length,
            in_progress: tickets.filter((t) => t.status === "In Progress").length,
            resolved: tickets.filter((t) => t.status === "Resolved" || t.status === "Closed").length,
            escalated: tickets.filter((t) => t.escalated === 1).length,
          },
          by_department,
          by_priority,
          trends,
          ai_stats: {
            total_ai_replies: aiReplies.length,
            helpful: aiReplies.filter((msg) => msg.feedback === "helpful").length,
            unhelpful: aiReplies.filter((msg) => msg.feedback === "unhelpful").length,
          },
          recent_activity: [...store.audit_logs].sort((a, b) => b.id - a.id).slice(0, 10),
        },
      };
    }

    // ADMIN USERS
    if (method === "GET" && apiPath === "/api/admin/users") {
      requireRole(["admin"]);
      const roleF = searchParams.get("role") || "";
      const deptF = searchParams.get("department_id") ? Number(searchParams.get("department_id")) : null;
      const qF = (searchParams.get("q") || "").trim().toLowerCase();
      const users = store.users
        .filter((x) => (!roleF || x.role === roleF) && (!deptF || x.department_id === deptF) && (!qF || `${x.full_name} ${x.email} ${x.student_id}`.toLowerCase().includes(qF)))
        .sort((a, b) => b.id - a.id)
        .map((x) => ({
          ...sanitizeUser(store, x),
          student_ticket_count: store.tickets.filter((t) => t.student_id === x.id).length,
          staff_assigned_count: store.tickets.filter((t) => t.assigned_staff_id === x.id).length,
        }));
      return { status: 200, json: { users } };
    }

    if (method === "POST" && apiPath === "/api/admin/users") {
      const u = requireRole(["admin"]);
      const email = String(body.email || "").trim().toLowerCase();
      const full_name = String(body.full_name || "").trim();
      const role = String(body.role || "student") as Role;
      const password = String(body.password || "Demo@123");
      if (!EMAIL_RE.test(email)) throw new APIError(400, "Valid university email is required.");
      if (full_name.length < 2) throw new APIError(400, "Full name is required.");
      if (!["student", "staff", "admin"].includes(role)) throw new APIError(400, "Invalid role.");
      if (password.length < 6) throw new APIError(400, "Password must be at least 6 characters.");
      if (store.users.some((x) => x.email.toLowerCase() === email)) throw new APIError(409, "An account with this email already exists.");
      const department_id = role === "staff" && body.department_id ? Number(body.department_id) : null;
      if (role === "staff" && !department_id) throw new APIError(400, "Department Staff must be assigned to a university department.");
      const rec: UserRecord = {
        id: allocId(store, "users"), email, password_hash: hashPassword(password), full_name,
        initials: role === "admin" ? "AD" : makeInitials(full_name), role, department_id,
        student_id: String(body.student_id || "").trim(), course: String(body.course || "").trim(),
        academic_department: String(body.academic_department || "").trim(), semester: String(body.semester || "").trim(),
        phone: String(body.phone || "").trim(), job_title: String(body.job_title || (role === "staff" ? "Department Staff" : "Student")).trim(),
        avatar_color: "#7C5CFA", is_active: 1, notify_email: 1, notify_inapp: 1, created_at: utcNowIso(),
      };
      store.users.push(rec);
      logAudit(store, u.id, u.full_name, u.role, "USER_CREATED", "user", rec.id, { email, role }, ip);
      saveStore(store);
      return { status: 201, json: { user: sanitizeUser(store, rec) } };
    }

    m = apiPath.match(/^\/api\/admin\/users\/(\d+)$/);
    if (method === "PUT" && m) {
      const u = requireRole(["admin"]);
      const rec = store.users.find((x) => x.id === Number(m![1]));
      if (!rec) throw new APIError(404, "User not found.");
      if (rec.id === u.id && body.is_active === false) throw new APIError(400, "You cannot deactivate your own active administrator account.");
      if (body.full_name) { rec.full_name = String(body.full_name).trim(); rec.initials = rec.role === "admin" ? "AD" : makeInitials(rec.full_name); }
      if ("is_active" in body) rec.is_active = body.is_active ? 1 : 0;
      if (body.department_id) rec.department_id = Number(body.department_id);
      logAudit(store, u.id, u.full_name, u.role, "USER_UPDATED", "user", rec.id, { is_active: Boolean(rec.is_active) }, ip);
      saveStore(store);
      return { status: 200, json: { user: sanitizeUser(store, rec) } };
    }

    // ADMIN DEPARTMENTS
    m = apiPath.match(/^\/api\/admin\/departments\/(\d+)$/);
    if (method === "PUT" && m) {
      const u = requireRole(["admin"]);
      const dept = store.departments.find((d) => d.id === Number(m![1]));
      if (!dept) throw new APIError(404, "Department not found.");
      if (body.description) dept.description = String(body.description).trim();
      if (body.contact_email) dept.contact_email = String(body.contact_email).trim();
      if (body.location) dept.location = String(body.location).trim();
      if (body.sla_hours) dept.sla_hours = Number(body.sla_hours);
      logAudit(store, u.id, u.full_name, u.role, "DEPARTMENT_UPDATED", "department", dept.code, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    // ADMIN ROUTING RULES
    if (method === "GET" && apiPath === "/api/admin/routing-rules") {
      requireRole(["admin"]);
      const rules = [...store.routing_rules]
        .sort((a, b) => a.is_fallback - b.is_fallback || b.rule_priority - a.rule_priority)
        .map((r) => {
          const d = store.departments.find((x) => x.id === r.department_id);
          return { ...r, department_name: d?.name || "", department_code: d?.code || "" };
        });
      return { status: 200, json: { rules } };
    }

    if (method === "POST" && apiPath === "/api/admin/routing-rules") {
      const u = requireRole(["admin"]);
      const name = String(body.name || "").trim();
      const department_id = Number(body.department_id || 0);
      if (!name || !department_id) throw new APIError(400, "Rule name and department are required.");
      const keywords = Array.isArray(body.keywords) ? body.keywords.map(String) : String(body.keywords || "").split(",").map((s) => s.trim()).filter(Boolean);
      const id = allocId(store, "routing_rules");
      store.routing_rules.push({
        id, name, department_id, category: String(body.category || "").trim(), keywords,
        priority_boost: String(body.priority_boost || "").trim(), rule_priority: Number(body.rule_priority || 50),
        is_active: body.is_active === false ? 0 : 1, is_fallback: body.is_fallback ? 1 : 0,
        description: String(body.description || "").trim(), created_at: utcNowIso(),
      });
      logAudit(store, u.id, u.full_name, u.role, "ROUTING_RULE_CREATED", "routing_rule", id, { name }, ip);
      saveStore(store);
      return { status: 201, json: { id } };
    }

    m = apiPath.match(/^\/api\/admin\/routing-rules\/(\d+)$/);
    if (method === "PUT" && m) {
      const u = requireRole(["admin"]);
      const r = store.routing_rules.find((x) => x.id === Number(m![1]));
      if (!r) throw new APIError(404, "Routing rule not found.");
      if (body.name) r.name = String(body.name).trim();
      if (body.department_id) r.department_id = Number(body.department_id);
      if ("is_active" in body) r.is_active = body.is_active ? 1 : 0;
      if (body.keywords !== undefined) r.keywords = Array.isArray(body.keywords) ? body.keywords.map(String) : String(body.keywords).split(",").map((s) => s.trim()).filter(Boolean);
      if (body.rule_priority !== undefined) r.rule_priority = Number(body.rule_priority);
      logAudit(store, u.id, u.full_name, u.role, "ROUTING_RULE_UPDATED", "routing_rule", r.id, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }
    if (method === "DELETE" && m) {
      const u = requireRole(["admin"]);
      const rid = Number(m[1]);
      store.routing_rules = store.routing_rules.filter((x) => x.id !== rid);
      logAudit(store, u.id, u.full_name, u.role, "ROUTING_RULE_DELETED", "routing_rule", rid, {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    // ADMIN AUDIT LOGS, SETTINGS & CSV EXPORT
    if (method === "GET" && apiPath === "/api/admin/audit-logs") {
      requireRole(["admin"]);
      const roleF = searchParams.get("role") || "all";
      const qF = (searchParams.get("q") || "").trim().toLowerCase();
      const logs = [...store.audit_logs]
        .filter((l) => (roleF === "all" || l.actor_role === roleF) && (!qF || `${l.action} ${l.actor_name} ${l.target_id}`.toLowerCase().includes(qF)))
        .sort((a, b) => b.id - a.id)
        .slice(0, 120);
      return { status: 200, json: { logs } };
    }

    if (method === "GET" && apiPath === "/api/admin/settings") {
      requireRole(["admin"]);
      return { status: 200, json: { settings: store.settings, ai_provider: getAIProviderStatus() } };
    }

    if (method === "PUT" && apiPath === "/api/admin/settings") {
      const u = requireRole(["admin"]);
      const allowed = ["portal_name", "tagline", "fallback_department_code", "routing_confidence_threshold", "auto_assign_staff", "ticket_auto_refresh_seconds"];
      for (const k of allowed) if (k in body) store.settings[k] = String(body[k]);
      logAudit(store, u.id, u.full_name, u.role, "SETTINGS_UPDATED", "settings", "global", {}, ip);
      saveStore(store);
      return { status: 200, json: { ok: true } };
    }

    if (method === "GET" && apiPath === "/api/admin/reports/export") {
      requireRole(["admin"]);
      const csvEsc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const lines = [["Ticket ID", "Title", "Category", "Department", "Student", "Assigned Staff", "Priority", "Status", "Routing Confidence", "Created At", "Resolved At"].join(",")];
      for (const t of [...store.tickets].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
        const e = enrichTicketRow(store, t);
        lines.push([e.ticket_code, e.title, e.category, e.department_name, e.student_name, e.assigned_staff_name || "Unassigned", e.priority, e.status, e.routing_confidence, e.created_at, e.resolved_at || ""].map(csvEsc).join(","));
      }
      return {
        status: 200,
        binary: {
          data: new Uint8Array(Buffer.from(lines.join("\n"), "utf8")),
          contentType: "text/csv; charset=utf-8",
          filename: "unicare_tickets_report.csv",
        },
      };
    }

    throw new APIError(404, `API endpoint not found: ${method} ${apiPath}`, "NOT_FOUND");
  } catch (err) {
    if (err instanceof APIError) {
      return { status: err.status, json: { error: err.message, code: err.code } };
    }
    return { status: 500, json: { error: `Internal server error: ${err instanceof Error ? err.message : String(err)}`, code: "INTERNAL_ERROR" } };
  }
}
