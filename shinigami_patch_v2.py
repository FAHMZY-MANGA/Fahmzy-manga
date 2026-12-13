# ============================================================================
# FAHMZY x SHINIGAMI - tambahan v2: buang iklan GIF/animasi dan banner statis
# di beberapa gambar paling awal & akhir chapter (judol, ngomik, dsb).
# Dipasang otomatis oleh run_fahmzy_v2.py setelah shinigami_patch.py.
# ============================================================================
import subprocess as _sp2
from concurrent.futures import ThreadPoolExecutor as _TPE

_FZ_HEAD = 3   # jumlah gambar awal yang diperiksa
_FZ_TAIL = 5   # jumlah gambar akhir yang diperiksa
_FZ_ANIM = {}


def _fz_sh_range(url):
    cmd = ["curl", "-sL", "--max-time", "12", "-r", "0-63",
           "-H", "User-Agent: Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36",
           "-H", "Referer: https://s1.shinigami.mx/", url]
    return _sp2.run(cmd, capture_output=True).stdout[:64]


def _fz_is_gif_name(url):
    return url.lower().split("?")[0].endswith(".gif")


def _fz_is_animated(url):
    if url in _FZ_ANIM:
        return _FZ_ANIM[url]
    anim = _fz_is_gif_name(url)
    if not anim:
        try:
            h = _fz_sh_range(url)
            if h[:4] == b"GIF8":
                anim = True
            elif h[:4] == b"RIFF" and h[8:12] == b"WEBP" and h[12:16] == b"VP8X" and len(h) > 20 and (h[20] & 0x02):
                anim = True
        except Exception:
            anim = False
    _FZ_ANIM[url] = anim
    return anim


def _fz_hash_safe(u):
    try:
        return _fz_md5(u)
    except Exception:
        return ""


def _fz_strip_banners(urls, get_sibling):
    n = len(urls)
    if n < 3:
        return urls
    win = sorted(set(range(min(_FZ_HEAD, n))) | set(range(max(0, n - _FZ_TAIL), n)))
    with _TPE(6) as ex:
        hs = dict(zip(win, ex.map(lambda i: _fz_hash_safe(urls[i]), win)))
        an = dict(zip(win, ex.map(lambda i: _fz_is_animated(urls[i]), win)))
    gif_any = {i for i, u in enumerate(urls) if _fz_is_gif_name(u)}

    unknown = [i for i in win if hs[i] and hs[i] not in _FZ_BANNERS and not an[i] and i not in gif_any]
    if unknown:
        try:
            sib = get_sibling()
        except Exception:
            sib = None
        if sib and len(sib) >= 3:
            m = len(sib)
            changed = False
            for i in unknown:
                j = i if i < _FZ_HEAD else m - (n - i)
                if 0 <= j < m and _fz_hash_safe(sib[j]) == hs[i]:
                    _FZ_BANNERS.add(hs[i])
                    changed = True
            if changed:
                try:
                    with open(_FZ_BANNER_FILE, "w", encoding="utf-8") as f:
                        json.dump(sorted(_FZ_BANNERS), f)
                except Exception:
                    pass

    anim_idx = gif_any | {i for i in win if an[i]}
    drop = anim_idx | {i for i in win if hs[i] and hs[i] in _FZ_BANNERS}
    if n - len(drop) < 2:
        drop = anim_idx
    return [u for i, u in enumerate(urls) if i not in drop]
# === END v2 ===
