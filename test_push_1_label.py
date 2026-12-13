import base64, json, os, urllib.parse, urllib.request
from pathlib import Path

OWNER = "storefahmzy7-os"
REPO = "fahmzy-manga-api"
BRANCH = "main"
CLEAN_ROOT = Path("/sdcard/Download/FAHMZY_LABEL_CLEAN")
MANIFEST_PATH = CLEAN_ROOT / "manifest.json"

def get_token() -> str:
    tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
    if tok:
        return tok.strip()
    for env_p in [Path(".env"), Path("../.env"), Path.home() / ".env"]:
        if env_p.exists():
            for ln in env_p.read_text(encoding="utf-8", errors="ignore").splitlines():
                if ln.startswith(("GITHUB_TOKEN=", "GH_TOKEN=")):
                    return ln.split("=", 1)[1].strip().strip('"').strip("'")
    return ""

def api_req(method: str, url: str, token: str, payload: dict | None = None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "User-Agent": "FAHMZY-Label-Uploader",
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))

def main():
    token = get_token()
    if not token:
        print("ERROR: Token GitHub (GITHUB_TOKEN / GH_TOKEN) tidak ditemukan.")
        return

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    # Cari sampel target (prioritas The World After The Fall, fallback ke item pertama)
    chosen = next(
        (m for m in manifest if "World After The Fall" in m.get("komik", "") and Path(m["file"]).exists()),
        None,
    )
    if not chosen:
        chosen = next((m for m in manifest if Path(m["file"]).exists()), None)

    if not chosen:
        print("ERROR: Tidak ada file hasil bersih yang ditemukan di manifest.json")
        return

    local_file = Path(chosen["file"])
    repo_path = chosen["repo_path"]
    encoded_path = "/".join(urllib.parse.quote(p) for p in repo_path.split("/"))
    contents_url = f"https://api.github.com/repos/{OWNER}/{REPO}/contents/{encoded_path}"

    # Ambil SHA file saat ini di GitHub agar bisa di-update (PUT)
    current_meta = api_req("GET", f"{contents_url}?ref={BRANCH}", token)
    current_sha = current_meta.get("sha")

    b64_content = base64.b64encode(local_file.read_bytes()).decode("ascii")
    body = {
        "message": f"clean(label): crop badge on {repo_path}",
        "content": b64_content,
        "branch": BRANCH,
    }
    if current_sha:
        body["sha"] = current_sha

    print("Menguji upload 1 file ke GitHub:")
    print(" - Lokal :", local_file)
    print(" - Target:", repo_path)

    res = api_req("PUT", contents_url, token, body)
    commit_sha = res.get("commit", {}).get("sha", "")
    commit_url = res.get("commit", {}).get("html_url", "")
    print("BERHASIL! Commit SHA:", commit_sha)
    if commit_url:
        print("URL Commit:", commit_url)

if __name__ == "__main__":
    main()
