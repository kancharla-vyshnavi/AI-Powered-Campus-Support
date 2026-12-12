"""Comprehensive end-to-end test suite for UniCare."""
import base64
import json
import os
import sys
import tempfile
import unittest
import urllib.parse
from pathlib import Path

TEST_DB = Path(tempfile.gettempdir()) / f"unicare_test_{os.getpid()}.db"
os.environ["UNICARE_DB_PATH"] = str(TEST_DB)
os.environ["UNICARE_QUIET"] = "1"

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from backend.api import dispatch_api  # noqa: E402
from backend.config import STATIC_DIR  # noqa: E402
from backend.database import init_db  # noqa: E402


class SessionClient:
    """In-process HTTP API client exercising full Cookie/JSON/RBAC/SQLite stack."""

    def __init__(self):
        self.cookie = ""

    def req(self, method: str, full_path: str, body=None):
        headers = {}
        if self.cookie:
            headers["Cookie"] = self.cookie
        body_bytes = b""
        if body is not None:
            headers["Content-Type"] = "application/json"
            body_bytes = json.dumps(body).encode("utf-8")

        parsed = urllib.parse.urlsplit(full_path)
        status, resp_headers, resp_bytes = dispatch_api(
            method, parsed.path, parsed.query, headers, body_bytes, "127.0.0.1"
        )
        sc = resp_headers.get("Set-Cookie")
        if sc:
            cookie_pair = sc.split(";", 1)[0]
            if cookie_pair.endswith("="):
                self.cookie = ""
            else:
                self.cookie = cookie_pair
        ct = resp_headers.get("Content-Type", "")
        if "application/json" in ct:
            return status, json.loads(resp_bytes.decode("utf-8"))
        return status, resp_bytes


class UniCareEndToEndTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if TEST_DB.exists():
            TEST_DB.unlink()
        init_db()

    @classmethod
    def tearDownClass(cls):
        if TEST_DB.exists():
            TEST_DB.unlink()

    def test_01_static_and_health(self):
        index_html = (STATIC_DIR / "index.html").read_text(encoding="utf-8")
        self.assertIn("UniCare", index_html)
        self.assertTrue((STATIC_DIR / "css" / "styles.css").is_file())
        for js in ("api.js", "illustrations.js", "charts.js", "auth_views.js", "student_views.js", "staff_views.js", "admin_views.js", "app.js"):
            self.assertTrue((STATIC_DIR / "js" / js).is_file(), f"Missing {js}")

        c = SessionClient()
        st, health = c.req("GET", "/api/health")
        self.assertEqual(st, 200)
        self.assertEqual(health["departments"], 12)

    def test_02_authentication_and_session(self):
        c = SessionClient()
        # Invalid credentials rejected
        st, err = c.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "wrong"})
        self.assertEqual(st, 401)
        self.assertEqual(err["code"], "INVALID_CREDENTIALS")

        # Valid student login
        st, res = c.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "Demo@123"})
        self.assertEqual(st, 200)
        self.assertEqual(res["user"]["role"], "student")
        self.assertEqual(res["user"]["full_name"], "Ananya Sharma")

        # Session persists
        st, me = c.req("GET", "/api/auth/me")
        self.assertEqual(st, 200)
        self.assertTrue(me["authenticated"])
        self.assertEqual(me["user"]["email"], "student@unicare.edu")

        # Logout invalidates session
        st, _ = c.req("POST", "/api/auth/logout", {})
        self.assertEqual(st, 200)
        st, me2 = c.req("GET", "/api/auth/me")
        self.assertFalse(me2["authenticated"])

    def test_03_student_search_ai_guided_kb(self):
        c = SessionClient()
        c.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "Demo@123"})

        # Dashboard real stats
        st, dash = c.req("GET", "/api/student/dashboard")
        self.assertEqual(st, 200)
        self.assertGreaterEqual(dash["kpis"]["total"], 1)

        # Smart Search for all 5 example queries
        queries_expected = [
            ("My fee payment was successful but the portal shows pending", "FIN"),
            ("I cannot log in to my student account", "IT"),
            ("How can I apply for a bonafide certificate?", "ADMIN_SVC"),
            ("I have a hostel accommodation issue", "HOSTEL"),
            ("How can I download my semester results?", "EXAM"),
        ]
        for q, expected_code in queries_expected:
            st, sr = c.req("GET", f"/api/search?q={urllib.parse.quote(q)}")
            self.assertEqual(st, 200)
            self.assertIsNotNone(sr["verified_answer"], f"No verified answer for: {q}")
            self.assertEqual(sr["routing"]["department_code"], expected_code, f"Wrong dept for: {q}")

        # AI Assistant chat + sources + feedback + retry
        st, chat = c.req("POST", "/api/ai/chat", {"message": "How can I apply for a bonafide certificate?"})
        self.assertEqual(st, 200)
        self.assertTrue(chat["assistant_message"]["can_escalate"])
        self.assertGreaterEqual(len(chat["assistant_message"]["sources"]), 1)
        mid = chat["assistant_message"]["id"]
        cid = chat["conversation_id"]

        st, fb = c.req("POST", f"/api/ai/messages/{mid}/feedback", {"feedback": "helpful"})
        self.assertEqual(st, 200)
        self.assertEqual(fb["feedback"], "helpful")

        st, rt = c.req("POST", "/api/ai/retry", {"conversation_id": cid})
        self.assertEqual(st, 200)
        self.assertIn("assistant_message", rt)

        # Guided Problem Solver
        st, cat = c.req("GET", "/api/guided/catalog")
        self.assertEqual(st, 200)
        self.assertGreaterEqual(len(cat["catalog"]), 6)

        st, diag = c.req("POST", "/api/guided/diagnose", {"category": "Financial Aid", "description": "Fee payment debited but pending"})
        self.assertEqual(st, 200)
        self.assertGreaterEqual(len(diag["flow"]["steps"]), 3)
        self.assertEqual(diag["routing"]["department_code"], "FIN")

        # Knowledge Base detail & feedback
        st, kb = c.req("GET", "/api/kb")
        self.assertEqual(st, 200)
        self.assertGreaterEqual(len(kb["articles"]), 15)
        slug = kb["articles"][0]["slug"]
        st, art = c.req("GET", f"/api/kb/{slug}")
        self.assertEqual(st, 200)
        st, fb2 = c.req("POST", f"/api/kb/{art['article']['id']}/feedback", {"feedback": "helpful"})
        self.assertEqual(st, 200)

    def test_04_ticket_routing_attachment_and_rbac_isolation(self):
        student1 = SessionClient()
        student1.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "Demo@123"})

        # Create ticket with intelligent routing + attachment
        att_b64 = base64.b64encode(b"Payment UTR receipt test content").decode("ascii")
        st, created = student1.req("POST", "/api/tickets", {
            "title": "UPI fee payment deducted twice",
            "description": "My semester tuition fee payment was deducted twice from my account and portal still shows pending.",
            "attachment": {"filename": "utr_receipt.txt", "content_base64": att_b64},
        })
        self.assertEqual(st, 201)
        ticket = created["ticket"]
        self.assertEqual(ticket["department_code"], "FIN")
        self.assertEqual(ticket["status"], "Assigned")
        self.assertEqual(len(ticket["attachments"]), 1)
        tid = ticket["id"]

        # Test fallback routing on ambiguous text
        st, fb_prev = student1.req("POST", "/api/routing/preview", {
            "title": "General question",
            "description": "Something unusual happened today near the quad",
        })
        self.assertEqual(st, 200)
        self.assertTrue(fb_prev["routing"]["used_fallback"])

        # RBAC: Another student CANNOT access Ananya's private ticket
        student2 = SessionClient()
        student2.req("POST", "/api/auth/login", {"email": "rohan.verma@unicare.edu", "password": "Demo@123"})
        st, _ = student2.req("GET", f"/api/tickets/{tid}")
        self.assertEqual(st, 403)

        # RBAC: Student CANNOT access admin endpoints
        st, _ = student1.req("GET", "/api/admin/dashboard")
        self.assertEqual(st, 403)

        # RBAC: IT Staff CANNOT access Finance ticket
        it_staff = SessionClient()
        it_staff.req("POST", "/api/auth/login", {"email": "it.staff@unicare.edu", "password": "Demo@123"})
        st, _ = it_staff.req("GET", f"/api/tickets/{tid}")
        self.assertEqual(st, 403)

        # Finance Staff CAN access, post internal note + public reply, and resolve
        fin_staff = SessionClient()
        fin_staff.req("POST", "/api/auth/login", {"email": "staff@unicare.edu", "password": "Demo@123"})
        st, sd = fin_staff.req("GET", "/api/staff/dashboard")
        self.assertEqual(st, 200)
        self.assertEqual(sd["department"]["code"], "FIN")

        st, _ = fin_staff.req("POST", f"/api/tickets/{tid}/reply", {"message": "Internal audit: bank batch confirmed.", "is_internal": True})
        self.assertEqual(st, 200)
        st, _ = fin_staff.req("POST", f"/api/tickets/{tid}/reply", {"message": "Verified your duplicate UPI debit; refund initiated.", "is_internal": False})
        self.assertEqual(st, 200)
        st, resolved = fin_staff.req("PUT", f"/api/tickets/{tid}/status", {"status": "Resolved", "resolution_summary": "Duplicate payment refunded."})
        self.assertEqual(st, 200)
        self.assertEqual(resolved["ticket"]["status"], "Resolved")

        # Verify student sees public reply but NEVER sees internal staff note!
        st, s_view = student1.req("GET", f"/api/tickets/{tid}")
        self.assertEqual(st, 200)
        msgs = [r["message"] for r in s_view["ticket"]["responses"]]
        self.assertIn("Verified your duplicate UPI debit; refund initiated.", msgs)
        self.assertNotIn("Internal audit: bank batch confirmed.", msgs)

        # Verify student received notification
        st, notifs = student1.req("GET", "/api/notifications")
        self.assertEqual(st, 200)
        self.assertGreater(notifs["unread_count"], 0)

    def test_05_admin_crud_analytics_export_and_audit(self):
        admin = SessionClient()
        st, res = admin.req("POST", "/api/auth/login", {"email": "admin@unicare.edu", "password": "Demo@123"})
        self.assertEqual(st, 200)
        self.assertEqual(res["user"]["role"], "admin")

        # All 12 departments present
        st, depts = admin.req("GET", "/api/departments")
        self.assertEqual(st, 200)
        self.assertEqual(len(depts["departments"]), 12)

        # Dashboard analytics
        st, dash = admin.req("GET", "/api/admin/dashboard?days=all")
        self.assertEqual(st, 200)
        self.assertEqual(len(dash["by_department"]), 12)
        self.assertGreater(dash["kpis"]["total_tickets"], 15)

        # Create student user
        st, _ = admin.req("POST", "/api/admin/users", {
            "role": "student",
            "full_name": "Test Student",
            "email": "test.student@unicare.edu",
            "password": "Password123",
            "student_id": "UC2026TS01",
            "course": "B.Sc Physics",
            "semester": "Semester 1",
        })
        self.assertEqual(st, 201)

        # Create & delete routing rule
        dept_id = depts["departments"][0]["id"]
        st, new_rule = admin.req("POST", "/api/admin/routing-rules", {
            "name": "Lab Safety Rule",
            "department_id": dept_id,
            "keywords": "lab safety, chemical spill",
            "rule_priority": 80,
            "priority_boost": "High",
        })
        self.assertEqual(st, 201)
        st, _ = admin.req("DELETE", f"/api/admin/routing-rules/{new_rule['id']}")
        self.assertEqual(st, 200)

        # KB CRUD
        st, new_kb = admin.req("POST", "/api/kb", {
            "title": "Test Campus Policy",
            "summary": "Summary text",
            "content": "1. Follow official steps.",
            "department_id": dept_id,
            "category": "Academic Support",
        })
        self.assertEqual(st, 201)
        st, _ = admin.req("DELETE", f"/api/kb/{new_kb['id']}")
        self.assertEqual(st, 200)

        # Announcement
        st, _ = admin.req("POST", "/api/announcements", {
            "title": "Winter Break Notice",
            "body": "Campus offices will operate 10 AM - 4 PM.",
            "target_role": "all",
            "priority": "Important",
        })
        self.assertEqual(st, 201)

        # Audit logs recorded unauthorized attempts & creations
        st, logs = admin.req("GET", "/api/admin/audit-logs")
        self.assertEqual(st, 200)
        actions = [l["action"] for l in logs["logs"]]
        self.assertIn("UNAUTHORIZED_TICKET_ACCESS", actions)
        self.assertIn("TICKET_CREATED", actions)

        # CSV export
        st, csv_bytes = admin.req("GET", "/api/admin/reports/export")
        self.assertEqual(st, 200)
        self.assertIn(b"Ticket ID,Title,Category,Department", csv_bytes)

    def test_06_screenshot_analysis_validation_and_privacy(self):
        student = SessionClient()
        student.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "Demo@123"})

        # AI status endpoint
        st, status_res = student.req("GET", "/api/ai/status")
        self.assertEqual(st, 200)
        self.assertIn("provider", status_res)
        self.assertIn("Gemini", status_res["provider"]["provider"])

        # 1. Unsupported extension rejected
        st, err_ext = student.req("POST", "/api/ai/analyze-screenshot", {
            "screenshot": {
                "filename": "error.gif",
                "mime_type": "image/gif",
                "content_base64": base64.b64encode(b"GIF89a" + b"\x00" * 40).decode("ascii"),
            }
        })
        self.assertEqual(st, 400)
        self.assertEqual(err_ext["code"], "UNSUPPORTED_FILE")

        # 2. Spoofed/corrupt bytes claiming PNG rejected
        st, err_corrupt = student.req("POST", "/api/ai/analyze-screenshot", {
            "screenshot": {
                "filename": "fake.png",
                "mime_type": "image/png",
                "content_base64": base64.b64encode(b"THIS IS NOT A REAL PNG IMAGE FILE AT ALL").decode("ascii"),
            }
        })
        self.assertEqual(st, 400)
        self.assertEqual(err_corrupt["code"], "UNREADABLE_IMAGE")

        # 3. Oversized (> 4 MB) PNG rejected
        png_header = b"\x89PNG\r\n\x1a\n"
        oversized = png_header + (b"\x00" * (4 * 1024 * 1024 + 128))
        st, err_big = student.req("POST", "/api/ai/analyze-screenshot", {
            "screenshot": {
                "filename": "huge.png",
                "mime_type": "image/png",
                "content_base64": base64.b64encode(oversized).decode("ascii"),
            }
        })
        self.assertEqual(st, 400)
        self.assertEqual(err_big["code"], "IMAGE_TOO_LARGE")

        # 4. Valid PNG processed transiently (never saved in DB) & honest fallback when GEMINI_API_KEY unset
        valid_png = png_header + b"\x00\x00\x00\rIHDR" + (b"\x00" * 48)
        b64_png = base64.b64encode(valid_png).decode("ascii")
        st, res = student.req("POST", "/api/ai/analyze-screenshot", {
            "screenshot": {
                "filename": "fee_pending.png",
                "mime_type": "image/png",
                "content_base64": b64_png,
            },
            "message": "My fee payment shows pending on the portal",
        })
        self.assertEqual(st, 200)
        self.assertTrue(res["assistant_message"]["can_escalate"])
        self.assertIn("Finance", res["assistant_message"]["suggested_department_name"])
        # Verify AI Visual Problem Detective structured report fields
        rep = res["assistant_message"].get("detective_report")
        self.assertIsInstance(rep, dict)
        for key in (
            "problem_detected",
            "what_error_means",
            "possible_cause",
            "recommended_solution",
            "clearly_visible",
            "likely_interpretations",
            "unverifiable_from_screenshot",
            "relevant_department",
            "follow_up_prompts",
        ):
            self.assertIn(key, rep)
            self.assertTrue(rep[key], f"Empty detective_report field: {key}")

        # Verify follow-up question in the same conversation works in context
        st_fu, fu = student.req("POST", "/api/ai/chat", {
            "conversation_id": res["conversation_id"],
            "message": "What details should I attach for Finance?",
        })
        self.assertEqual(st_fu, 200)
        self.assertTrue(fu["assistant_message"]["content"])

        # Ensure screenshot bytes/base64 are NOT stored in conversation history
        st, hist = student.req("GET", f"/api/ai/conversations?conversation_id={res['conversation_id']}")
        self.assertEqual(st, 200)
        raw_hist = json.dumps(hist)
        self.assertNotIn(b64_png, raw_hist)
        self.assertIn("fee_pending.png", raw_hist)

    def test_07_multilingual_voice_all_26_languages(self):
        student = SessionClient()
        student.req("POST", "/api/auth/login", {"email": "student@unicare.edu", "password": "Demo@123"})

        all_26 = [
            "en-IN", "en-US", "te-IN", "hi-IN", "ta-IN", "kn-IN", "ml-IN", "mr-IN",
            "bn-IN", "gu-IN", "pa-IN", "ur-IN", "or-IN", "as-IN", "es-ES", "fr-FR",
            "de-DE", "ar-SA", "zh-CN", "ja-JP", "ko-KR", "pt-BR", "ru-RU", "it-IT",
            "id-ID", "tr-TR",
        ]
        self.assertEqual(len(all_26), 26)
        for code in all_26:
            st, tr = student.req("POST", "/api/ai/transcribe-voice", {
                "language_code": code,
                "browser_hint": "My fee payment is pending",
            })
            self.assertEqual(st, 200, f"Voice transcribe failed for {code}")
            self.assertEqual(tr["language_code"], code)
            self.assertEqual(tr["transcript"], "My fee payment is pending")

        # Unsupported language rejected
        st, err = student.req("POST", "/api/ai/transcribe-voice", {
            "language_code": "xx-ZZ",
            "browser_hint": "test",
        })
        self.assertEqual(st, 400)
        self.assertEqual(err["code"], "UNSUPPORTED_LANGUAGE")


if __name__ == "__main__":
    unittest.main(verbosity=2)
