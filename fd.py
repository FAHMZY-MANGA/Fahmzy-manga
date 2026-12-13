def _fz_sh_info(mid):
    hit = _FZ_SH_CACHE["info"].get(mid)
    if hit and time.time() - hit[0] < 300:
        return hit[1]
    q = _uparse.quote(mid)
    det = _fz_sh_json(f"{SHNGM_API}/manga/detail/{q}").get("data") or {}
    rows = _fz_sh_json(
        f"{SHNGM_API}/chapter/{q}/list?page=1&page_size=500&sort_by=chapter_number&sort_order=desc"
    ).get("data") or []
    chapters = []
    for c in rows:
        cid = str(c.get("chapter_id") or "")
        n = c.get("chapter_number") or 0
        ch_title = c.get("chapter_title") or f"Chapter {n}"
        chapters.append({
            "id": cid,
            "chapter_id": cid,
            "folder_chapter": f"cp{n}",
            "chapter_number": n,
            "number": n,
            "label": f"Chapter {n}",
            "name": f"Chapter {n}",
            "title": ch_title,
            "folder": f"cp{n}",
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
            or det.get("cover")
            or f"api/komik/{folder_val}/Label/cover.jpg"
        ),
        "country_id": str(
            base_info.get("country_id")
            or det.get("country_id")
            or det.get("country")
            or ""
        ),
        "rating": str(
            base_info.get("rating")
            or det.get("rating")
            or ""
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
