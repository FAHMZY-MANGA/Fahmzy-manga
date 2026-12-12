"""GET /repo-api/<path>  ->  isi api/<path> dari repo GitHub sendiri."""
import os, re, json, urllib.parse, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler

REPO = os.environ.get("GITHUB_REPO") or "storefahmzy7-os/fahmzy-manga-api"
BRANCH = os.environ.get("GITHUB_BRANCH") or "main"
TOKEN = os.environ.get("GITHUB_TOKEN") or ""
REPO_PUBLIC = os.environ.get("REPO_PUBLIC") == "1"  # repo publik: gambar dialihkan langsung ke GitHub
UA = "FahmzyManga/1.0"
EXT = {"json": "application/json; charset=utf-8", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
       "webp": "image/webp", "gif": "image/gif", "avif": "image/avif", "txt": "text/plain; charset=utf-8"}
SAFE = re.compile(r"^[A-Za-z0-9._\-/ ()\[\]+]{1,300}$")
LIMIT = 4_200_000  # batas respons fungsi Vercel sekitar 4,5 MB


def fetch(rel):
    q = urllib.parse.quote(rel, safe="/-_.~")
    h1 = {"User-Agent": UA, "Accept": "application/vnd.github.raw+json", "X-GitHub-Api-Version": "2022-11-28"}
    h2 = {"User-Agent": UA}
    if TOKEN:
        h1["Authorization"] = "Bearer " + TOKEN
        h2["Authorization"] = "token " + TOKEN
    urls = [("https://api.github.com/repos/%s/contents/api/%s?ref=%s" % (REPO, q, urllib.parse.quote(BRANCH)), h1),
            ("https://raw.githubusercontent.com/%s/%s/api/%s" % (REPO, urllib.parse.quote(BRANCH), q), h2)]
    last = None
    for url, h in urls:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=9) as r:
                data = r.read(LIMIT + 1)
                return data
        except Exception as e:
            last = e
    raise last


class handler(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype, cache="no-store", extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        for k, v in (extra or []):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        rel = urllib.parse.unquote((qs.get("p") or [""])[0]).strip("/")
        ext = rel.rsplit(".", 1)[-1].lower() if "." in rel else ""
        if not rel or ".." in rel or "//" in rel or not SAFE.match(rel) or ext not in EXT:
            return self._send(404, b"{}", EXT["json"])
        if ext != "json" and REPO_PUBLIC:
            q = urllib.parse.quote(rel, safe="/-_.~")
            return self._send(302, b"", "text/plain", "public, max-age=3600, s-maxage=86400",
                              [("Location", "https://raw.githubusercontent.com/%s/%s/api/%s" % (REPO, urllib.parse.quote(BRANCH), q))])
        try:
            data = fetch(rel)
        except Exception:
            return self._send(404, b"{}" if ext == "json" else b"", EXT[ext])
        if len(data) > LIMIT:
            return self._send(413, b"{}" if ext == "json" else b"", EXT[ext])
        cache = "public, s-maxage=60, stale-while-revalidate=300" if ext in ("json", "txt") else "public, max-age=3600, s-maxage=86400"
        self._send(200, data, EXT[ext], cache)
