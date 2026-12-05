#!/usr/bin/env python3
"""Optional, dependency-free Cabinet Studio server and SVG export writer."""
import argparse
import base64
import hmac
import ipaddress
import json
import os
from pathlib import Path
import re
import secrets
import tempfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
MAX_BYTES = 8 * 1024 * 1024
NAME = re.compile(r"(?:cabinet-)?[A-Za-z0-9_-]+-(?:recorded|planned)\.svg", re.ASCII)
SVG_TAG = "{http://www.w3.org/2000/svg}svg"

def save_svg(root, name, data):
    if not NAME.fullmatch(name) or len(name) > 160:
        raise ValueError("Invalid SVG filename")
    if not data or len(data) > MAX_BYTES:
        raise ValueError("Invalid SVG size")
    if re.search(rb"<!\s*(?:DOCTYPE|ENTITY)", data, re.I):
        raise ValueError("DTD and entities are not permitted")
    try:
        element = ET.fromstring(data.decode("utf-8"))
    except (ET.ParseError, UnicodeError) as exc:
        raise ValueError("Invalid UTF-8 SVG") from exc
    if element.tag != SVG_TAG:
        raise ValueError("Expected an SVG document")
    output = root / "evidence" / "outputs"
    output.mkdir(parents=True, exist_ok=True)
    if output.resolve() != root.resolve() / "evidence" / "outputs":
        raise ValueError("Output directory must not be a symlink")
    target = output / name
    fd, temp = tempfile.mkstemp(prefix=".export-", suffix=".tmp", dir=output)
    try:
        with os.fdopen(fd, "wb") as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())
        os.replace(temp, target)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)
    return {"path": "evidence/outputs/" + name, "bytes": len(data)}

class StudioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(self.server_root), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        if urlsplit(self.path).path.lower().endswith(".svg"):
            self.send_header("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:")
        super().end_headers()

    def allowed(self):
        if self.headers.get("Host") not in self.allowed_hosts:
            self.send_error(403, "Unexpected Host")
            return False
        if self.password:
            expected = "Basic " + base64.b64encode(("studio:" + self.password).encode()).decode()
            if not hmac.compare_digest(self.headers.get("Authorization", "").encode(), expected.encode()):
                self.send_response(401)
                self.send_header("WWW-Authenticate", 'Basic realm="Cabinet Studio"')
                self.end_headers()
                return False
        return True

    def do_GET(self):
        if self.allowed():
            super().do_GET()

    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()

    def do_POST(self):
        if not self.allowed():
            return
        prefix = "/api/outputs/"
        if not self.path.startswith(prefix):
            self.send_error(404)
            return
        origin = self.headers.get("Origin")
        if (self.headers.get("X-Cabinet-Studio") != "export-v1"
            or (origin and origin != "http://" + self.headers["Host"])
            or self.headers.get("Sec-Fetch-Site") not in (None, "same-origin")):
            self.send_error(403, "Same-origin Studio export required")
            return
        if self.headers.get_content_type() != "image/svg+xml":
            self.send_error(415)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BYTES:
                raise ValueError()
        except ValueError:
            self.send_error(413, "Invalid export size")
            return
        try:
            data = self.rfile.read(size)
            if len(data) != size:
                raise ValueError("Incomplete upload")
            result = save_svg(self.server_root, self.path[len(prefix):], data)
        except ValueError as exc:
            self.send_error(400, str(exc))
            return
        except OSError:
            self.send_error(500, "Unable to write export")
            return
        body = json.dumps(result).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1", help="IPv4 address; default loopback")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--allow-lan", action="store_true", help="Explicitly allow trusted LAN access using temporary HTTP Basic credentials")
    args = parser.parse_args()
    address = ipaddress.IPv4Address(args.bind)
    if address.is_unspecified or address.is_multicast:
        parser.error("Bind a specific local IPv4 address, not all interfaces")
    if not address.is_loopback and not args.allow_lan:
        parser.error("Non-loopback binding requires --allow-lan")
    password = None if address.is_loopback else secrets.token_urlsafe(18)
    hosts = {f"{address}:{args.port}"}
    if address.is_loopback:
        hosts.update({f"localhost:{args.port}", f"127.0.0.1:{args.port}"})
    handler = type("ConfiguredStudioHandler", (StudioHandler,), {
        "server_root": ROOT, "allowed_hosts": hosts, "password": password})
    with ThreadingHTTPServer((str(address), args.port), handler) as httpd:
        print(f"Cabinet Studio: http://{address}:{args.port}/index.html", flush=True)
        if password:
            print(f"Trusted LAN only (HTTP is unencrypted). Username: studio | Password: {password}", flush=True)
        httpd.serve_forever()

if __name__ == "__main__":
    main()
