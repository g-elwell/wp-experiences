"""Test-only HTTP server with observable network probe requests."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import json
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
