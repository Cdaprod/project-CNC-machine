import importlib.util
from pathlib import Path
import tempfile
import unittest
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json

spec = importlib.util.spec_from_file_location("studio_serve", Path(__file__).resolve().parents[1] / "scripts" / "serve.py")
studio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(studio)
SVG = b'<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>'

class OutputTests(unittest.TestCase):
    def test_atomic_overwrite_and_separate_views(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            project = root / "project.json"
            project.write_text("unchanged")
            name = "cabinet-backplate-recorded.svg"
            self.assertEqual(studio.save_svg(root, name, SVG)["bytes"], len(SVG))
            next_svg = SVG.replace(b'width="1"', b'width="2"')
            studio.save_svg(root, name, next_svg)
            studio.save_svg(root, "cabinet-backplate-planned.svg", SVG)
            output = root / "evidence" / "outputs"
            self.assertEqual((output / name).read_bytes(), next_svg)
            self.assertEqual(len(list(output.iterdir())), 2)
            self.assertEqual(project.read_text(), "unchanged")

    def test_invalid_names_and_content(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ["../backplate-recorded.svg", "project.json", "cabinet-backplate-recorded.svg?x=1"]:
                with self.assertRaises(ValueError):
                    studio.save_svg(root, name, SVG)
            for data in [b"<html/>", b"invalid", b"<!DOCTYPE svg>" + SVG, b"\xff"]:
                with self.assertRaises(ValueError):
                    studio.save_svg(root, "cabinet-door-recorded.svg", data)

    def test_http_save_and_origin_rejection(self):
        with tempfile.TemporaryDirectory() as temp:
            handler = type("TestHandler", (studio.StudioHandler,), {"server_root": Path(temp), "password": None})
            with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
                host = "127.0.0.1:" + str(server.server_port)
                handler.allowed_hosts = {host}
                thread = Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    url = "http://" + host + "/api/outputs/cabinet-door-recorded.svg"
                    headers = {"Content-Type": "image/svg+xml", "X-Cabinet-Studio": "export-v1", "Origin": "http://" + host}
                    with urlopen(Request(url, data=SVG, headers=headers)) as response:
                        result = json.load(response)
                    self.assertEqual(result["path"], "evidence/outputs/cabinet-door-recorded.svg")
                    with urlopen("http://" + host + "/" + result["path"]) as response:
                        self.assertEqual(response.read(), SVG)
                        self.assertIn("sandbox", response.headers["Content-Security-Policy"])
                    headers["Origin"] = "https://foreign.example"
                    with self.assertRaises(HTTPError) as rejected:
                        urlopen(Request(url, data=SVG, headers=headers))
                    self.assertEqual(rejected.exception.code, 403)
                finally:
                    server.shutdown()
                    thread.join()

if __name__ == "__main__":
    unittest.main()
