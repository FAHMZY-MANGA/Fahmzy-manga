(function () {
  if (window.__FAHMZY_BORDER_V18__) return;
  window.__FAHMZY_BORDER_V18__ = true;

  const API_URL = "/api/border/borders.json";
  const STORE_KEY = "fahmzy_github_border_v18";

  let catalog = [];
  let activeTier = "all";
  let selected = loadSaved();
  let gridPanel = null;
  let obsTimer = null;

  function loadSaved() {
    try {
      ["v6", "v7", "v8", "v9", "v10", "v11", "v12", "v13", "v14", "v15", "v16", "v17"].forEach((v) =>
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
    return fname ? "/api/border/" + fname : u;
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
    if (el.closest && el.closest("#fz-v18-panel, .brand, [class*='brand'], [class*='logo'], .tbar, .nav")) {
      return true;
    }
    const t = (el.textContent || "").trim().toUpperCase();
    if (t === "FAHMZY" && !el.classList.contains("ib-ava") && !el.classList.contains("prof-pic")) {
      return true;
    }
    return false;
  }

  function injectCss() {
    if (document.getElementById("fz-v18-css")) return;
    const style = document.createElement("style");
    style.id = "fz-v18-css";
    style.textContent = `
      .brand .fz-av-overlay,
      [class*='brand'] .fz-av-overlay,
      [class*='logo'] .fz-av-overlay {
        display: none !important;
      }

      .top .ib-ava,
      .top .avatar,
      .top [data-fz-avatar],
      header .ib-ava,
      header .avatar {
        position: relative !important;
        overflow: visible !important;
        border-radius: 50% !important;
        border: 0 !important;
        outline: none !important;
        box-shadow: none !important;
      }

      .prof-pic,
      .ob-ava-img {
        position: relative !important;
        overflow: visible !important;
        border-radius: 50% !important;
        border: 0 !important;
        outline: none !important;
        box-shadow: none !important;
      }

      .fz-av-host {
        position: relative !important;
        overflow: visible !important;
        border-radius: 50% !important;
      }

      .fz-av-overlay {
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        width: 128% !important;
        height: 128% !important;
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

      .top .fz-av-overlay,
      .top .ib-ava .fz-av-overlay,
      header .fz-av-overlay {
        width: 132% !important;
        height: 132% !important;
      }

      .fz-v18-wrap { margin-top: 8px; }
      .fz-v18-tabs { display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
      .fz-v18-tab {
        padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
        background: rgba(255,255,255,0.06); color: #cbd5e1;
        border: 1px solid rgba(255,255,255,0.12); cursor: pointer;
      }
      .fz-v18-tab.active { background: #4fd1c5; color: #081015; border-color: #4fd1c5; }
      .fz-v18-grid {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px; max-height: 260px; overflow-y: auto; padding: 6px 2px;
      }
      .fz-v18-card {
        display: flex; flex-direction: column; align-items: center;
        padding: 10px 5px 8px; border-radius: 10px; cursor: pointer;
        background: rgba(255,255,255,0.03); border: 1.5px solid rgba(255,255,255,0.08);
      }
      .fz-v18-card.selected { border-color: #4fd1c5; background: rgba(79,209,197,0.12); }
      .fz-v18-thumb {
        position: relative; width: 52px; height: 52px; border-radius: 50%;
        background: #171b22; display: flex; align-items: center; justify-content: center;
        margin-bottom: 6px; overflow: visible !important;
      }
      .fz-v18-av { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; }
      .fz-v18-fr {
        position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
        width: 128%; height: 128%;
        max-width: none; object-fit: contain; pointer-events: none; z-index: 5;
      }
      .fz-v18-name {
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
        im.classList.contains("fz-v18-fr") ||
        im.classList.contains("fz-v18-av")
      )
        return;
      const src = (im.getAttribute("src") || im.src || "").toLowerCase();
      if (src.includes("/api/border/") || src.includes("_static.png") || src.includes("_anim.png")) {
        im.style.setProperty("display", "none", "important");
      }
    });
  }

  function applyOverlaySmooth(host, imgUrl) {
    if (!host || isExcludedEl(host)) return;
    host.classList.add("fz-av-host");
    host.style.setProperty("overflow", "visible", "important");
    host.style.setProperty("border-radius", "50%", "important");
    if (
      host.parentElement &&
      host.parentElement !== document.body &&
      !isExcludedEl(host.parentElement) &&
      !host.parentElement.closest(".top, header, nav")
    ) {
      host.parentElement.style.setProperty("overflow", "visible", "important");
    }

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

    document
      .querySelectorAll(".brand .fz-av-overlay, [class*='brand'] .fz-av-overlay, [class*='logo'] .fz-av-overlay")
      .forEach((el) => el.remove());

    const targets = new Set();

    document
      .querySelectorAll(".top .ib-ava, .top .avatar, .top [data-fz-avatar], header .ib-ava")
      .forEach((el) => {
        if (!isExcludedEl(el)) targets.add(el);
      });

    document.querySelectorAll(".prof-pic, .ob-ava-img").forEach((el) => {
      if (!isExcludedEl(el)) {
        targets.add(el.tagName === "IMG" ? el.parentElement || el : el);
      }
    });

    targets.forEach((host) => applyOverlaySmooth(host, imgUrl));
  }

  function findAvatarSrc() {
    const im = Array.from(document.querySelectorAll(".prof-pic img, .ib-ava img, img")).find(
      (i) =>
        !isExcludedEl(i) &&
        !i.classList.contains("fz-av-overlay") &&
        !i.classList.contains("fz-v18-fr") &&
        i.clientWidth >= 28 &&
        i.clientWidth <= 140
    );
    return im ? im.currentSrc || im.src || "" : "";
  }

  function buildPanel() {
    const wrap = document.createElement("div");
    wrap.className = "fz-v18-wrap";
    wrap.id = "fz-v18-panel";

    const tabs = document.createElement("div");
    tabs.className = "fz-v18-tabs";
    const grid = document.createElement("div");
    grid.className = "fz-v18-grid";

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
        btn.className = "fz-v18-tab" + (activeTier === k ? " active" : "");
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
        card.className = "fz-v18-card" + (selected && selected.id === b.id ? " selected" : "");

        const thumb = document.createElement("div");
        thumb.className = "fz-v18-thumb";
        if (avSrc) {
          const av = document.createElement("img");
          av.className = "fz-v18-av";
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
          fr.className = "fz-v18-fr";
          fr.src = thumbUrl;
          fr.loading = "lazy";
          thumb.appendChild(fr);
        }

        const nm = document.createElement("div");
        nm.className = "fz-v18-name";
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
        if (!document.getElementById("fz-v18-panel")) {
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
    if (obsTimer) clearTimeout(obsTimer);
    obsTimer = setTimeout(() => {
      syncAvatars(selected);
    }, 100);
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
    fetchCatalog().then(() => {
      syncAvatars(selected);
      const observer = new MutationObserver(() => scheduleSync());
      observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    });
  });
})();
