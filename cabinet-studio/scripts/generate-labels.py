#!/usr/bin/env python3
"""Launch pinned external ZBF6 CadQuery generator from Cabinet Studio."""
import argparse
import base64
import gzip
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOCK = ROOT / "manufacturing" / "zbf6-library.lock.json"


def main(argv=None):
    parser = argparse.ArgumentParser(description="Cabinet Studio ZBF6 STEP/STL manufacturing")
    parser.add_argument("--library-dir", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--allow-unpinned", action="store_true",
                        help="Explicitly use a different generator revision (development only)")
    args = parser.parse_args(argv)
    lock = json.loads(LOCK.read_text(encoding="utf-8"))
    lib = args.library_dir.resolve()
    code = lib / lock["generator"]
    archive = lib / lock["source_step_archive"]
    if not code.is_file() or not archive.is_file():
        parser.error("Missing generator or original STEP archive in --library-dir")
    try:
        head = subprocess.run(
            ["git", "-C", str(lib), "rev-parse", "HEAD"],
            check=True, capture_output=True, text=True
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError) as exc:
        parser.error("Library must be a Git checkout: " + str(exc))
    if head != lock["pinned_commit"] and not args.allow_unpinned:
        parser.error("Library HEAD " + head + " differs from pinned " +
                     lock["pinned_commit"] + "; check out the lock revision")
    original = gzip.decompress(base64.b64decode(archive.read_text().strip(), validate=True))
    digest = hashlib.sha256(original).hexdigest()
    if digest != lock["source_step_sha256"]:
        parser.error("Original STEP digest mismatch; refusing manufacturing")
    result = subprocess.run([
        sys.executable, str(code), "generate", "--input", str(args.manifest),
        "--output", str(args.output)
    ], check=False)
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
