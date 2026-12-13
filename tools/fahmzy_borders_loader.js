(function () {
  if (window.__FAHMZY_BORDER_V23__) return;
  window.__FAHMZY_BORDER_V23__ = true;

  const API_URL = "/api/border/borders.json";
  const STORE_KEY = "fahmzy_github_border_v23";

  let catalog = [];
  let activeTier = "all";
  let selected = loadSaved();
  let gridPanel = null;
  let obsTimer = null;

  function loadSaved() {
    try {
      ["v6","v7","v8","v9","v10","v11","v12","v13","v14","v15","v16","v17","v18","v19","v20","v21","v22"].forEach((v) =>
        localStorage.removeItem("fahmzy_github_border_" + v)
      );
      return (
        JSON.parse(localStorage.getItem(STORE_KEY)) || {
          id: "none",
          name: "Tanpa bingkai",
          image: "",
          static_url: "",
          animated_url: "",
        }
      );
    } catch (_) {
      return { id: "none", name: "Tanpa bingkai", image: "", static_url: "", animated_url: "" };
    }
  }

  function saveState(obj) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function toLocalBorder(u) {
    if (!u) return "";
    const fname = u.split("/").pop().split("?")[0];
    if (!fname) return u;
    const isGh = /\.github\.io$/i.test(location.hostname) || location.pathname.indexOf("/Fahmzy-manga") === 0;
    return isGh
      ? "https://raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api/main/api/border/" + fname
      : "/api/border/" + fname;
  }

  async function fetchCatalog() {
    if (catalog.length) return catalog;
    try {
      const res = await fetch(API_URL, { cache: "no-cache" });
      if (res.ok) {
        const data = await res.json();
        const rawList = Array.isArray(data) ? data : data.borders || [];
        const items = rawList.map((b) => ({
          ...b,
          image: toLocalBorder(b.image || b.static_url || b.animated_url || ""),
          static_url: toLocalBorder(b.static_url || b.image || ""),
          animated_url: toLocalBorder(b.animated_url || b.static_url || b.image || ""),
        }));
        catalog = [
          { id: "none", name: "Tanpa bingkai", tier: "free", image: "", static_url: "", animated_url: "" },
          ...items,
        ];
      }
    } catch (_) {}
    return catalog;
  }

  function isExcludedEl(el) {
    if (!el) return true;
    if (el.closest && el.closest("#fz-v23-panel, .brand, [class*='brand'], [class*='logo'], .tbar, .nav")) {
      return true;
    }
    const t = (el.textContent || "").trim().toUpperCase();
    if (t === "FAHMZY" && !el.classList.contains("ib-ava")) {
      return true;
    }
    return false;
  }

  function injectCss() {
    if (document.getElementById("fz-v23-css")) return;
    const style = document.createElement("style");
    style.id = "fz-v23-css";
    style.textContent = `
      .brand .fz-av-overlay,
      [class*='brand'] .fz-av-overlay,
      [class*='logo'] .fz-av-overlay {
        display: none !important;
      }

      /* Samakan warna lingkaran avatar dengan background gelap & hilangkan garis tepi biru terang */
      .top .ib-ava,
      .top .avatar,
      .top [data-fz-avatar],
      header .ib-ava,
      .fz-av-host {
        position: relative !important;
        overflow: visible !important;
        border-radius: 50% !important;
        border: 0 !important;
        outline: none !important;
        background: #171b22 !important;
        box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06) !important;
      }

      .fz-av-host img:not(.fz-av-overlay) {
        border-radius: 50% !important;
        border: 0 !important;
      }

      .fz-av-overlay {
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        width: 126% !important;
        height: 126% !important;
        max-width: none !important;
        max-height: none !important;
        border: 0 !important;
        outline: none !important;
        background: transparent !important;
        box-shadow: none !important;
        object-fit: contain !important;
        pointer-events: none !important;
        z-index: 30 !important;
      }

      .fz-v23-wrap { margin-top: 8px; }
      .fz-v23-tabs { display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
      .fz-v23-tab {
        padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
        background: rgba(255,255,255,0.06); color: #cbd5e1;
        border: 1px solid rgba(255,255,255,0.12); cursor: pointer;
      }
      .fz-v23-tab.active { background: #4fd1c5; color: #081015; border-color: #4fd1c5; }
      .fz-v23-grid {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px; max-height: 260px; overflow-y: auto; padding: 6px 2px;
      }
      .fz-v23-card {
        display: flex; flex-direction: column; align-items: center;
        padding: 10px 5px 8px; border-radius: 10px; cursor: pointer;
        background: rgba(255,255,255,0.03); border: 1.5px solid rgba(255,255,255,0.08);
      }
      .fz-v23-card.selected { border-color: #4fd1c5; background: rgba(79,209,197,0.12); }
      .fz-v23-thumb {
        position: relative; width: 52px; height: 52px; border-radius: 50%;
        background: #171b22; display: flex; align-items: center; justify-content: center;
        margin-bottom: 6px; overflow: visible !important;
      }
      .fz-v23-av { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
      .fz-v23-fr {
        position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
        width: 126%; height: 126%;
        max-width: none; object-fit: contain; pointer-events: none; z-index: 5;
      }
      .fz-v23-name {
        font-size: 11px; color: #e2e8f0; text-align: center;
        width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
    `;
    document.head.appendChild(style);
  }

  function hideLegacyFrames() {
    document.querySelectorAll("img").forEach((im) => {
      if (
        im.classList.contains("fz-av-overlay") ||
        im.classList.contains("fz-v23-fr") ||
        im.classList.contains("fz-v23-av")
      )
        return;
      const src = (im.getAttribute("src") || im.src || "").toLowerCase();
      if (src.includes("/api/border/") || src.includes("_static.png") || src.includes("_anim.png")) {
        im.style.setProperty("display", "none", "important");
      }
    });
  }

  function findTargetAvatars() {
    const targets = new Set();

    // 1. Hanya tombol avatar M paling kanan atas (bukan lonceng / notifikasi)
    const explicitTop = Array.from(
      document.querySelectorAll(".top .ib-ava, .top .avatar, .top [data-fz-avatar], header .ib-ava, header .avatar")
    ).filter((el) => !isExcludedEl(el));

    if (explicitTop.length > 0) {
      targets.add(explicitTop[explicitTop.length - 1]);
    } else {
      const topBtns = Array.from(document.querySelectorAll(".top button, .top a, header button, header a")).filter((el) => {
        if (isExcludedEl(el)) return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.top < 80 && r.width >= 30 && r.width <= 52;
      });
      if (topBtns.length > 0) {
        topBtns.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right);
        targets.add(topBtns[0]);
      }
    }

    // 2. Avatar M besar di halaman Profil (relatif terhadap tombol Ubah Avatar)
    const editBtn = Array.from(document.querySelectorAll("button, a, div")).find(
      (el) => el.children.length === 0 && /Ubah Avatar/i.test((el.textContent || "").trim())
    );
    if (editBtn) {
      let card = editBtn.parentElement;
      for (let i = 0; i < 5 && card && card !== document.body; i++) {
        const candidates = Array.from(card.querySelectorAll("div, span, img")).filter((el) => {
          if (isExcludedEl(el) || el.classList.contains("fz-av-overlay")) return false;
          const r = el.getBoundingClientRect();
          return r.width >= 54 && r.width <= 130 && Math.abs(r.width - r.height) <= 8;
        });
        if (candidates.length > 0) {
          const av = candidates[0];
          targets.add(av.tagName === "IMG" ? av.parentElement || av : av);
          break;
        }
        card = card.parentElement;
      }
    }

    document.querySelectorAll(".prof-pic, .ob-ava-img").forEach((el) => {
      if (!isExcludedEl(el)) targets.add(el.tagName === "IMG" ? el.parentElement || el : el);
    });

    return targets;
  }

  function applyOverlaySmooth(host, imgUrl) {
    if (!host || isExcludedEl(host)) return;
    host.classList.add("fz-av-host");
    host.style.setProperty("overflow", "visible", "important");
    host.style.setProperty("border-radius", "50%", "important");
    host.style.setProperty("border", "0", "important");
    host.style.setProperty("background", "#171b22", "important");

    const overlays = Array.from(host.querySelectorAll(":scope > .fz-av-overlay"));
    if (!imgUrl) {
      overlays.forEach((o) => o.remove());
      return;
    }

    let primary = overlays[0] || null;
    overlays.slice(1).forEach((extra) => extra.remove());

    if (!primary) {
      primary = document.createElement("img");
      primary.className = "fz-av-overlay";
      primary.alt = "";
      host.appendChild(primary);
    }
    if (primary.getAttribute("src") !== imgUrl) {
      primary.setAttribute("src", imgUrl);
    }
  }

  function syncAvatars(item) {
    const cur = item || loadSaved();
    const imgUrl =
      cur && cur.id !== "none" ? cur.image || cur.animated_url || cur.static_url || "" : "";

    hideLegacyFrames();

    const targets = findTargetAvatars();

    // Bersihkan overlay yang nyasar ke lonceng, logo, atau elemen lain di luar 2 target
    document.querySelectorAll(".fz-av-overlay").forEach((ov) => {
      if (!targets.has(ov.parentElement)) {
        ov.remove();
      }
    });

    targets.forEach((host) => applyOverlaySmooth(host, imgUrl));
  }

  function findAvatarSrc() {
    const im = Array.from(document.querySelectorAll(".ib-ava img, img")).find(
      (i) =>
        !isExcludedEl(i) &&
        !i.classList.contains("fz-av-overlay") &&
        !i.classList.contains("fz-v23-fr") &&
        i.clientWidth >= 28 &&
        i.clientWidth <= 140
    );
    return im ? im.currentSrc || im.src || "" : "";
  }

  function buildPanel() {
    const wrap = document.createElement("div");
    wrap.className = "fz-v23-wrap";
    wrap.id = "fz-v23-panel";

    const tabs = document.createElement("div");
    tabs.className = "fz-v23-tabs";
    const grid = document.createElement("div");
    grid.className = "fz-v23-grid";

    function redraw() {
      const avSrc = findAvatarSrc();
      const filtered =
        activeTier === "all"
          ? catalog
          : catalog.filter((b) => b.id === "none" || (b.tier || "").toLowerCase() === activeTier);

      tabs.innerHTML = "";
      [
        ["all", "Semua (" + Math.max(0, catalog.length - 1) + ")"],
        ["plus", "PLUS"],
        ["pro", "PRO"],
        ["max", "MAX"],
      ].forEach(([k, lbl]) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fz-v23-tab" + (activeTier === k ? " active" : "");
        btn.textContent = lbl;
        btn.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          activeTier = k;
          redraw();
        };
        tabs.appendChild(btn);
      });

      grid.innerHTML = "";
      filtered.forEach((b) => {
        const card = document.createElement("div");
        card.className = "fz-v23-card" + (selected && selected.id === b.id ? " selected" : "");

        const thumb = document.createElement("div");
        thumb.className = "fz-v23-thumb";
        if (avSrc) {
          const av = document.createElement("img");
          av.className = "fz-v23-av";
          av.src = avSrc;
          thumb.appendChild(av);
        } else {
          const m = document.createElement("span");
          m.textContent = "M";
          m.style.color = "#4fd1c5";
          m.style.fontWeight = "800";
          thumb.appendChild(m);
        }

        const thumbUrl = b.static_url || b.image;
        const activeUrl = b.animated_url || b.static_url || b.image;
        if (thumbUrl) {
          const fr = document.createElement("img");
          fr.className = "fz-v23-fr";
          fr.src = thumbUrl;
          fr.loading = "lazy";
          thumb.appendChild(fr);
        }

        const nm = document.createElement("div");
        nm.className = "fz-v23-name";
        nm.textContent = b.name;

        card.appendChild(thumb);
        card.appendChild(nm);

        card.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          selected = {
            id: b.id,
            name: b.name,
            image: activeUrl || "",
            static_url: b.static_url || "",
            animated_url: b.animated_url || "",
          };
          saveState(selected);
          document.querySelectorAll("*").forEach((el) => {
            if (el.children.length === 0 && /Foto kamu\s*·/i.test(el.textContent || "")) {
              el.textContent = "Foto kamu · " + selected.name;
            }
          });
          syncAvatars(selected);
          redraw();
        };
        grid.appendChild(card);
      });
    }

    wrap.appendChild(tabs);
    wrap.appendChild(grid);
    wrap._redraw = redraw;
    redraw();
    return wrap;
  }

  async function mountSafe() {
    await fetchCatalog();
    const count = Math.max(0, catalog.length - 1);
    if (count > 0) {
      document.querySelectorAll("button, div, span").forEach((el) => {
        if (el.children.length === 0 && /^Bingkai\s*\(\d+\)$/i.test((el.textContent || "").trim())) {
          el.textContent = "Bingkai (" + count + ")";
        }
      });
    }

    const marker = Array.from(document.querySelectorAll("*")).find(
      (el) =>
        el.children.length === 0 &&
        ["Tanpa bingkai", "Cat Ears", "Bunny Ears", "Hood Dark"].includes((el.textContent || "").trim())
    );
    if (marker) {
      let oldGrid = marker.parentElement;
      while (oldGrid && oldGrid.parentElement && oldGrid.children.length < 4) {
        oldGrid = oldGrid.parentElement;
      }
      if (oldGrid && oldGrid.parentElement) {
        oldGrid.style.display = "none";
        if (!document.getElementById("fz-v23-panel")) {
          gridPanel = buildPanel();
          oldGrid.insertAdjacentElement("afterend", gridPanel);
        } else if (gridPanel && typeof gridPanel._redraw === "function") {
          gridPanel._redraw();
        }
      }
    }
    syncAvatars(selected);
  }

  function scheduleSync() {
    clearTimeout(obsTimer);
    obsTimer = setTimeout(() => {
      syncAvatars(selected);
    }, 80);
  }

  document.addEventListener(
    "click",
    (e) => {
      const txt = (e.target.textContent || "").trim();
      if (/^Pakai$/i.test(txt) && selected) {
        saveState(selected);
        syncAvatars(selected);
        setTimeout(() => syncAvatars(selected), 150);
      } else if (/Ubah Avatar|Bingkai|Tutup|Batal/i.test(txt)) {
        setTimeout(() => {
          mountSafe();
          syncAvatars(selected);
        }, 120);
        setTimeout(() => {
          mountSafe();
          syncAvatars(selected);
        }, 320);
      }
      scheduleSync();
    },
    true
  );

  window.addEventListener("DOMContentLoaded", () => {
    injectCss();
    selected = loadSaved();
    syncAvatars(selected);
    setTimeout(() => syncAvatars(selected), 250);
    setTimeout(() => syncAvatars(selected), 800);
    const mo = new MutationObserver(() => scheduleSync());
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  });
})();


(function() {
  function renderHomeLatest() {
    try {
      const box =
        document.querySelector(".fz-upd-grid, #fzUpdGrid, #latest-comics, #update-terbaru") ||
        Array.from(document.querySelectorAll("div, section, ul")).find((el) => {
          const idc = ((el.id || "") + " " + (el.className || "")).toLowerCase();
          return (idc.includes("fz-upd") || idc.includes("latest") || idc.includes("terbaru"));
        });
      if (!box) return;

      let comics = [];
      for (const cand of [
        window.FAHMZY_LATEST,
        window.latestComics,
        window.comicsData,
        window.COMICS,
        window.__FAHMZY_DATA__ && window.__FAHMZY_DATA__.comics,
      ]) {
        if (Array.isArray(cand) && cand.length) {
          comics = cand;
          break;
        }
      }

      if (!comics.length) {
        const cards = Array.from(document.querySelectorAll("a[href*='comic'], a[href*='komik'], a[href*='manga'], a[href*='chapter']"));
        const seen = new Set();
        for (const a of cards) {
          if (box.contains(a)) continue;
          const href = a.getAttribute("href") || "#";
          if (seen.has(href)) continue;
          const img = a.querySelector("img");
          const lines = (a.innerText || a.textContent || "")
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
          const title = (img && img.alt && img.alt.trim()) || lines[0] || "";
          if (!title) continue;
          seen.add(href);
          comics.push({
            title,
            cover: img ? (img.getAttribute("src") || "") : "",
            latest_chapter: lines.find((l) => /^ch\.?\s*\d+/i.test(l)) || lines[1] || "",
            url: href,
          });
        }
      }

      const list = Array.isArray(comics) ? comics.slice(0, 12) : [];
      const counter = Array.from(document.querySelectorAll("span, small, div, p")).find((el) =>
        /^\s*\d+\s*komik\s*$/i.test(el.textContent || "")
      );
      if (counter && list.length) {
        counter.textContent = `${list.length} komik`;
      }

      if (!list.length) return;

      box.innerHTML = list.map((c, i) => {
        const item = c && typeof c === "object" ? c : {};
        const title = String(item.title || item.name || `Komik ${i + 1}`).replace(/</g, "&lt;");
        const cover = String(item.cover || item.cover_url || item.image || "").replace(/"/g, "&quot;");
        const ch = String(item.latest_chapter || item.chapter || (item.total_chapters ? `Ch. ${item.total_chapters}` : "")).replace(/</g, "&lt;");
        const href = String(item.url || item.href || "#").replace(/"/g, "&quot;");
        return `
          <a href="${href}" style="display:block;text-decoration:none;color:inherit;background:rgba(255,255,255,0.03);border-radius:10px;overflow:hidden;padding-bottom:6px;">
            ${cover ? `<img src="${cover}" alt="${title}" loading="lazy" style="width:100%;aspect-ratio:3/4;object-fit:cover;display:block;">` : `<div style="width:100%;aspect-ratio:3/4;background:#1c222b;"></div>`}
            <div style="font-size:12px;font-weight:600;padding:6px 6px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${title}</div>
            ${ch ? `<div style="font-size:11px;opacity:0.75;padding:2px 6px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ch}</div>` : ""}
          </a>
        `;
      }).join("");
    } catch (_) {}
  }


// === FAHMZY_CLEAN_TAIL_FIX ===
(function() {
  if (window.__FAHMZY_CLEAN_TAIL_APPLIED__) return;
  window.__FAHMZY_CLEAN_TAIL_APPLIED__ = true;

  if (!document.getElementById("fzUpdCompactCss")) {
    var st = document.createElement("style");
    st.id = "fzUpdCompactCss";
    st.textContent =
      ".fz-upd-grid{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px!important}" +
      ".fz-upd-grid img{aspect-ratio:3/4!important;object-fit:cover!important;border-radius:6px!important}";
    (document.head || document.documentElement).appendChild(st);
  }

  document.addEventListener("click", function(ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest("[data-utype], #fzUpdToggleMore") : null;
    if (!target) return;
    var y = window.scrollY;
    requestAnimationFrame(function() {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      setTimeout(function() { window.scrollTo({ top: y, left: 0, behavior: "instant" }); }, 30);
    });
  }, true);

  var paths = [
    "fahmzy_local_catalog.json",
    "web/fahmzy_local_catalog.json",
    "public/fahmzy_local_catalog.json",
    "/fahmzy_local_catalog.json",
    "/Fahmzy-manga/fahmzy_local_catalog.json"
  ];

  function seedCatalogOnce(items) {
    if (!Array.isArray(items) || !items.length) return;
    window.__FAHMZY_CATALOG_ITEMS = items;
    if (!Array.isArray(window.ALL_SERIES) || !window.ALL_SERIES.length) {
      window.ALL_SERIES = items;
    }
    if (!Array.isArray(window.comicsData) || !window.comicsData.length) {
      window.comicsData = items;
    }
  }

  function loadCatalogSequential(idx) {
    if (idx >= paths.length || (Array.isArray(window.__FAHMZY_CATALOG_ITEMS) && window.__FAHMZY_CATALOG_ITEMS.length)) {
      return;
    }
    fetch(paths[idx], { cache: "no-store" })
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(d) {
        if (!d) return loadCatalogSequential(idx + 1);
        var arr = Array.isArray(d) ? d : (Array.isArray(d.items) ? d.items : []);
        if (arr.length) {
          seedCatalogOnce(arr);
        } else {
          loadCatalogSequential(idx + 1);
        }
      })
      .catch(function() { loadCatalogSequential(idx + 1); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() { loadCatalogSequential(0); }, { once: true });
  } else {
    loadCatalogSequential(0);
  }
})();
