"""/auth/me, /auth/google, /auth/callback, /auth/logout  (login Google, sesi tanpa penyimpanan server)."""
import os, sys, json, time, hmac, hashlib, secrets, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(__file__))
from _lib import env, sign, unsign, b64e, base_url, get_cookie, set_cookie, SESSION_TTL

CLIENT_ID = env("GOOGLE_CLIENT_ID")
CLIENT_SECRET = env("GOOGLE_CLIENT_SECRET")
ALLOWED = {e.strip().lower() for e in env("ALLOWED_EMAILS").split(",") if e.strip()}


class handler(BaseHTTPRequestHandler):
    def _json(self, code, obj, cookies=()):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        for c in cookies:
            self.send_header("Set-Cookie", c)
        self.end_headers()
        self.wfile.write(b)

    def _redirect(self, url, cookies=()):
        self.send_response(302)
        self.send_header("Location", url)
        self.send_header("Cache-Control", "no-store")
        for c in cookies:
            self.send_header("Set-Cookie", c)
        self.end_headers()

    def do_POST(self):
        self._handle()

    def do_GET(self):
        self._handle()

    def _handle(self):
        try:
            self._route()
        except RuntimeError as e:
            self._json(500, {"error": str(e)})
        except Exception:
            self._json(500, {"error": "kesalahan server"})

    def _route(self):
        p = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(p.query)
        action = (qs.get("a") or [""])[0]
        base = base_url(self.headers)
        if action == "me":
            t = get_cookie(self.headers, "fm_session")
            u = unsign(t) if t else None
            if u:
                return self._json(200, {"login": True, "name": u["name"], "email": u["email"]})
            return self._json(200, {"login": False, "ready": bool(CLIENT_ID and CLIENT_SECRET)})
        if action == "logout":
            if self.command != "POST":
                return self._json(405, {"error": "gunakan POST"})
            o = self.headers.get("Origin")
            if o and o != base:
                return self._json(403, {"ok": False})
            return self._json(200, {"ok": True}, [set_cookie("fm_session", "", 0)])
        if not (CLIENT_ID and CLIENT_SECRET):
            return self._json(503, {"error": "GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum diisi"})
        if action == "google":
            state, verifier = secrets.token_urlsafe(24), secrets.token_urlsafe(64)
            tx = sign({"s": state, "v": verifier, "exp": time.time() + 600})
            q = urllib.parse.urlencode({
                "client_id": CLIENT_ID, "redirect_uri": base + "/auth/callback", "response_type": "code",
                "scope": "openid email profile", "state": state,
                "code_challenge": b64e(hashlib.sha256(verifier.encode()).digest()),
                "code_challenge_method": "S256", "prompt": "select_account"})
            return self._redirect("https://accounts.google.com/o/oauth2/v2/auth?" + q, [set_cookie("fm_tx", tx, 600)])
        if action == "callback":
            t = get_cookie(self.headers, "fm_tx")
            tx = unsign(t) if t else None
            code, state = (qs.get("code") or [""])[0], (qs.get("state") or [""])[0]
            if not tx or not code or not hmac.compare_digest(tx["s"], state):
                return self._json(400, {"error": "state tidak valid, ulangi login"})
            body = urllib.parse.urlencode({
                "code": code, "client_id": CLIENT_ID, "client_secret": CLIENT_SECRET,
                "redirect_uri": base + "/auth/callback", "grant_type": "authorization_code",
                "code_verifier": tx["v"]}).encode()
            req = urllib.request.Request("https://oauth2.googleapis.com/token", data=body,
                                         headers={"Content-Type": "application/x-www-form-urlencoded"})
            tok = json.loads(urllib.request.urlopen(req, timeout=10).read())
            req = urllib.request.Request("https://openidconnect.googleapis.com/v1/userinfo",
                                         headers={"Authorization": "Bearer " + tok["access_token"]})
            info = json.loads(urllib.request.urlopen(req, timeout=10).read())
            email = (info.get("email") or "").lower()
            if not info.get("email_verified") or not email:
                return self._json(403, {"error": "email Google belum terverifikasi"})
            if ALLOWED and email not in ALLOWED:
                return self._json(403, {"error": "akun ini tidak diizinkan"})
            name = (info.get("name") or email.split("@")[0])[:80]
            sess = sign({"sub": info["sub"], "email": email, "name": name, "exp": time.time() + SESSION_TTL})
            return self._redirect("/", [set_cookie("fm_session", sess, SESSION_TTL), set_cookie("fm_tx", "", 0)])
        self._json(404, {"error": "tidak ada"})
