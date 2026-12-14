import time
import urllib.parse as _uparse

def _fz_sh_info(mid):
    mid = str(mid or "").strip()
    if not mid:
        return {}
    hit = _FZ_SH_CACHE["info"].get(mid)
    if hit and time.time() - hit[0] < 300:
        return hit[1]

    api_base = globals().get("SHNGM_API") or "https://api.shinigami.io/v1"
    q = _uparse.quote(mid)

    try:
        det_res = _fz_sh_json(f"{api_base}/manga/detail/{q}")
        det = det_res.get("data") if isinstance(det_res, dict) else {}
        if not isinstance(det, dict):
            det = {}
    except Exception:
        det = {}

    rows = []
    try:
        ch_res = _fz_sh_json(
            f"{api_base}/chapter/{q}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=desc"
        )
        raw_data = ch_res.get("data") if isinstance(ch_res, dict) else []
        if isinstance(raw_data, dict):
            rows = raw_data.get("list") or raw_data.get("data") or []
        elif isinstance(raw_data, list):
            rows = raw_data
    except Exception:
        rows = []

    chapters = []
    for idx, c in enumerate(rows):
        if not isinstance(c, dict):
            continue
        cid = str(c.get("chapter_id") or c.get("id") or "").strip()
        if not cid:
            continue
        n = c.get("chapter_number")
        if n is None:
            n = len(rows) - idx
        slug_n = str(n).replace(".", "_")
        ch_title = c.get("chapter_title") or f"Chapter {n}"
        chapters.append({
            "id": cid,
            "chapter_id": cid,
            "folder_chapter": f"cp{slug_n}",
            "chapter_number": n,
            "number": n,
            "label": f"Chapter {n}",
            "name": f"Chapter {n}",
            "title": ch_title,
            "folder": f"cp{slug_n}",
            "label_image": str(c.get("label_image") or ""),
            "total_pages": int(c.get("total_pages") or 0),
            "created_at": c.get("release_date") or "",
        })

    base_info = _map_shngm_manga(det) if callable(globals().get("_map_shngm_manga")) else {}
    title_val = str(
        base_info.get("title")
        or det.get("title")
        or det.get("name")
        or mid
    )
    folder_val = str(base_info.get("folder") or title_val)
    desc_val = str(
        base_info.get("description")
        or det.get("description")
        or det.get("synopsis")
        or ""
    )

    info = dict(base_info)
    info.update({
        "manga_id": str(base_info.get("manga_id") or det.get("manga_id") or mid),
        "title": title_val,
        "folder": folder_val,
        "cover": str(
            base_info.get("cover")
            or det.get("cover_image_url")
            or det.get("cover")
            or f"api/komik/{folder_val}/Label/cover.jpg"
        ),
        "country_id": str(
            base_info.get("country_id")
            or det.get("country_id")
            or det.get("country")
            or "KR"
        ),
        "rating": str(
            base_info.get("rating")
            or det.get("user_rate")
            or det.get("rating")
            or "8.6"
        ),
        "description": desc_val,
        "total_chapters": len(chapters) if chapters else int(
            base_info.get("total_chapters") or det.get("total_chapters") or 0
        ),
        "chapters": chapters,
        "synopsis": str(
            det.get("synopsis")
            or base_info.get("synopsis")
            or desc_val
        ),
    })
    _FZ_SH_CACHE["info"][mid] = (time.time(), info)
    return info
