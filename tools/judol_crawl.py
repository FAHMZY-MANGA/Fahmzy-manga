#!/usr/bin/env python3
"""Fail if published HTML contains judol spam or an unknown external script host."""
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "web"))
KEYWORDS = re.compile(
    r"\b(slot\s*gacor|gacor|maxwin|sbobet|togel|situs\s*bet|link\s*alternatif|deposit\s*pulsa|rtp\s*live)\b",
    re.I,
)
ALLOWED_SCRIPT_HOSTS = {
    "cdn.jsdelivr.net",
    "accounts.google.com",
    "challenges.cloudflare.com",
    "fonts.googleapis.com",
}


class ScriptParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        if tag != "script":
            return
        src = dict(attrs).get("src")
        if src:
            self.scripts.append(src)


def html_files():
    for dirpath, _, files in os.walk(ROOT):
        for name in files:
            if name.endswith(".html"):
                yield os.path.join(dirpath, name)


def main():
    problems = []
    for path in html_files():
        rel = os.path.relpath(path, ROOT)
        with open(path, encoding="utf-8", errors="replace") as fh:
            text = fh.read()
        if KEYWORDS.search(text):
            problems.append(rel + ": judol keyword in HTML")
        parser = ScriptParser()
        parser.feed(text)
        for src in parser.scripts:
            if src.startswith("./") or src.startswith("/") or src.startswith("fahmzy"):
                continue
            host = urlparse(src).hostname or ""
            if host and host not in ALLOWED_SCRIPT_HOSTS:
                problems.append(rel + ": unknown script host " + host)
    if problems:
        print("\n".join(problems))
        return 1
    print("judol crawl clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
