"""UniCare — Full-Stack AI-Powered University Student Support Portal server entry point."""
import mimetypes
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from backend.api import dispatch_api
from backend.config import HOST, PORT, STATIC_DIR
from backend.database import init_db


class UniCareHandler(BaseHTTPRequestHandler):
    server_version = "UniCare/2.0"

    def log_message(self, format: str, *args) -> None:
        if os.environ.get("UNICARE_QUIET") != "1":
            sys.stdout.write(f"[UniCare] {self.address_string()} - {format % args}\n")
            sys.stdout.flush()

    def _handle_request(self, method: str) -> None:
        parsed = urlsplit(self.path)
        path = parsed.path or "/"
        query = parsed.query or ""

        if path.startswith("/api/"):
            content_len = int(self.headers.get("Content-Length") or "0")
            if content_len > 12 * 1024 * 1024:
                self._send_bytes(413, {"Content-Type": "application/json"}, b'{"error":"Payload too large"}')
                return
            body = self.rfile.read(content_len) if content_len > 0 else b""
            headers_dict = {k: v for k, v in self.headers.items()}
            status, resp_headers, resp_body = dispatch_api(
                method, path, query, headers_dict, body, self.client_address[0]
            )
            self._send_bytes(status, resp_headers, resp_body)
            return

        if method != "GET":
            self._send_bytes(405, {"Content-Type": "text/plain"}, b"Method Not Allowed")
            return

        self._serve_static(path)

    def _serve_static(self, req_path: str) -> None:
        clean = req_path.lstrip("/")
        if clean == "" or "." not in Path(clean).name:
            # SPA route fallback -> index.html
            target = STATIC_DIR / "index.html"
        else:
            candidate = (STATIC_DIR / clean).resolve()
            try:
                candidate.relative_to(STATIC_DIR.resolve())
            except ValueError:
                self._send_bytes(403, {"Content-Type": "text/plain"}, b"Forbidden")
                return
            target = candidate if candidate.is_file() else (STATIC_DIR / "index.html")

        if not target.exists():
            self._send_bytes(404, {"Content-Type": "text/plain"}, b"Static asset not found")
            return

        mime, _ = mimetypes.guess_type(str(target))
        content_type = mime or "application/octet-stream"
        if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
            content_type += "; charset=utf-8"

        cache_hdr = "no-cache" if target.name == "index.html" else "public, max-age=300"
        self._send_bytes(
            200,
            {
                "Content-Type": content_type,
                "Cache-Control": cache_hdr,
                "X-Content-Type-Options": "nosniff",
            },
            target.read_bytes(),
        )

    def _send_bytes(self, status: int, headers: dict, payload: bytes) -> None:
        self.send_response(status)
        for k, v in headers.items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self) -> None:
        self._handle_request("GET")

    def do_POST(self) -> None:
        self._handle_request("POST")

    def do_PUT(self) -> None:
        self._handle_request("PUT")

    def do_DELETE(self) -> None:
        self._handle_request("DELETE")


def create_server(host: str = HOST, port: int = PORT) -> ThreadingHTTPServer:
    init_db()
    ThreadingHTTPServer.allow_reuse_address = True
    return ThreadingHTTPServer((host, port), UniCareHandler)


def main() -> None:
    server = create_server(HOST, PORT)
    print(f"UniCare Support Portal running at http://localhost:{PORT}")
    print("Demo Accounts (Password: Demo@123):")
    print("  Student: student@unicare.edu")
    print("  Staff:   staff@unicare.edu (Finance & Accounts)")
    print("  Admin:   admin@unicare.edu")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down UniCare server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
