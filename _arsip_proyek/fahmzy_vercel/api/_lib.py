"""Fungsi bersama untuk fungsi serverless Vercel. Hanya pustaka standar."""
import os, json, time, hmac, hashlib, base64, urllib.parse

SESSION_TTL = 7 * 24 * 3600


def env(k, d=""):
    return os.environ.get(k) or d


def secret():
    s = env("SESSION_SECRET")
    if len(s) < 32:
        raise RuntimeError("SESSION_SECRET belum diisi (minimal 32 karakter acak)")
    return s.encode()


def b64e(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def b64d(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def sign(payload):
    body = b64e(json.dumps(payload, separators=(",", ":")).encode())
    return body + "." + b64e(hmac.new(secret(), body.encode(), hashlib.sha256).digest())


def unsign(token):
    try:
        body, mac = token.split(".", 1)
        if not hmac.compare_digest(mac, b64e(hmac.new(secret(), body.encode(), hashlib.sha256).digest())):
            return None
        data = json.loads(b64d(body))
        return data if data.get("exp", 0) >= time.time() else None
    except Exception:
        return None


def base_url(headers):
    b = env("BASE_URL").rstrip("/")
    if b:
        return b
    host = headers.get("x-forwarded-host") or headers.get("host") or ""
    return "https://" + host


def get_cookie(headers, name):
    for part in (headers.get("Cookie") or "").split(";"):
        if "=" in part:
            k, v = part.strip().split("=", 1)
            if k == name:
                return v
    return ""


def set_cookie(name, value, max_age):
    return "%s=%s; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=%d" % (name, value, max_age)
