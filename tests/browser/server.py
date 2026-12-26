"""Test-only HTTP server with observable network probe requests."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import json
import base64
import hashlib
from threading import Lock
from pathlib import Path

hits = []
lock = Lock()


class Handler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if urlsplit(self.path).path == "/probe-network":
            with lock:
                hits.append(self.path)
            self.send_error(404)
        else:
            self.send_error(405)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/probe-network":
            with lock:
                hits.append(self.path)
            self.send_error(404)
        elif path == "/probe-events":
            with lock:
                hits.append(self.path)
            body = b"data: ready\n\n"
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path == "/probe-websocket":
            with lock:
                hits.append(self.path)
            key = self.headers.get("Sec-WebSocket-Key")
            if not key or self.headers.get("Upgrade", "").lower() != "websocket":
                self.send_error(400)
                return
            # Minimal test-only RFC 6455 handshake, no application payload.
            accept = base64.b64encode(hashlib.sha1(
                (key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode("ascii")
            ).digest()).decode("ascii")
            self.protocol_version = "HTTP/1.1"
            self.send_response(101)
            self.send_header("Upgrade", "websocket")
            self.send_header("Connection", "Upgrade")
            self.send_header("Sec-WebSocket-Accept", accept)
            self.end_headers()
            try:
                self.wfile.write(b"\x88\x02\x03\xe8")
            except (BrokenPipeError, ConnectionResetError):
                pass
            self.close_connection = True
        elif path == "/runtime.js":
            body = (Path(__file__).resolve().parents[2] / "src" / "runtime.js").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif path == "/probe-results":
            with lock:
                body = json.dumps(hits).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
