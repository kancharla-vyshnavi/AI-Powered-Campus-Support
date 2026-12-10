# UniCare — AI-Powered University Student Support Portal

**Tagline:** *One Portal. Every Student Need. Faster Support.*

UniCare is a complete full-stack university support platform featuring role-based portals for **Students**, **Department Staff**, and **Administrators**, supporting **12 university departments**, intelligent rule-based department routing, a knowledge-base-grounded AI Support Assistant, Universal Smart Search, Guided Problem Solver, real-time ticket tracking, notifications, analytics, and persistent SQLite storage.

## Quick Start

```bash
python3 app.py
```

Open in your browser: **http://localhost:8501**

> Zero external Python packages are required — UniCare runs natively on Python 3.9+ standard library (`http.server`, `sqlite3`, `hashlib`, `hmac`).
> Optional: set `GEMINI_API_KEY` or `OPENAI_API_KEY` to enable live external LLM synthesis on top of the Verified Knowledge-Base Grounded AI Engine.

## Demo Accounts (Password: `Demo@123`)

| Role | Name | Email | Department |
|---|---|---|---|
| **Student** | Ananya Sharma | `student@unicare.edu` | B.Tech Computer Science (Sem 5) |
| **Department Staff** | Rakesh Kumar | `staff@unicare.edu` | Finance & Accounts |
| **Administrator** | Dr. Meera Nair | `admin@unicare.edu` | System-Wide |

Additional staff accounts exist for all 12 university departments (`acad.staff@unicare.edu`, `exam.staff@unicare.edu`, `it.staff@unicare.edu`, `schol.staff@unicare.edu`, `hostel.staff@unicare.edu`, `facil.staff@unicare.edu`, `registrar.staff@unicare.edu`, `well.staff@unicare.edu`, `lib.staff@unicare.edu`, `admit.staff@unicare.edu`, `career.staff@unicare.edu`), all using `Demo@123`.

## Running Automated Tests

```bash
python3 tests/test_unicare.py
```
