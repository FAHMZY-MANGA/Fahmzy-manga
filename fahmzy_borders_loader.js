(function () {
  if (window.__FAHMZY_BORDER_V23__) return;
  window.__FAHMZY_BORDER_V23__ = true;

  // Overlay only. The old PLUS/PRO/MAX gallery is retired: no panel inject,
  // no DOM replacement, and no click or mutation path that can cover Akun.
  const STORE_KEY = "fahmzy_github_border_v23";
  let obsTimer = null;

  function loadSaved() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || { id: "none", image: "" };
    } catch (_) {
      return { id: "none", image: "" };
    }
  }

  function injectCss() {
    if (document.getElementById("fz-v23-css")) return;
    const style = document.createElement("style");
    style.id = "fz-v23-css";
    style.textContent = `
      .brand .fz-av-overlay,
      [class*='brand'] .fz-av-overlay,
      [class*='logo'] .fz-av-overlay { display: none !important; }
      .top .ib-ava, .top .avatar, .top [data-fz-avatar], header .ib-ava, .fz-av-host {
        position: relative !important;
        overflow: visible !important;
      }
      .fz-av-overlay {
        display: block !important;
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        width: 126% !important;
        height: 126% !important;
        max-width: none !important;
        max-height: none !important;
        border: 0 !important;
        background: transparent !important;
        object-fit: contain !important;
        pointer-events: none !important;
        z-index: 30 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function sheetOpen() {
    var sheet = document.getElementById("sheet");
    return !!(sheet && !sheet.hidden);
  }

  function frameUrl() {
    var user = null;
    try { user = JSON.parse(localStorage.getItem("fm_user") || "null"); } catch (_) { user = null; }
    var id = user && user.frame ? String(user.frame) : "fr-none";
    if (!id || id === "none" || id === "fr-none") return "";
    var list = window.FZ_FRAMES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i].image || list[i].thumb || "";
    }
    return "";
  }

  function applyOverlay(host, imgUrl) {
    if (!host) return;
    host.classList.add("fz-av-host");
    var overlays = Array.from(host.querySelectorAll(":scope > .fz-av-overlay"));
    if (!imgUrl) {
      overlays.forEach(function (o) { o.remove(); });
      return;
    }
    var primary = overlays[0] || null;
    overlays.slice(1).forEach(function (extra) { extra.remove(); });
    if (!primary) {
      primary = document.createElement("img");
      primary.className = "fz-av-overlay";
      primary.alt = "";
      host.appendChild(primary);
    }
    if (primary.getAttribute("src") !== imgUrl) primary.setAttribute("src", imgUrl);
  }

  function syncAvatars() {
    if (sheetOpen()) return;
    var imgUrl = frameUrl();
    var hosts = Array.from(document.querySelectorAll(".top .ib-ava, header .ib-ava, .prof-hero .ava-stage"));
    document.querySelectorAll(".fz-av-overlay").forEach(function (ov) {
      if (hosts.indexOf(ov.parentElement) < 0) ov.remove();
    });
    hosts.forEach(function (host) { applyOverlay(host, imgUrl); });
    var stale = document.getElementById("fz-v23-panel");
    if (stale) stale.remove();
  }

  function scheduleSync() {
    clearTimeout(obsTimer);
    obsTimer = setTimeout(syncAvatars, 80);
  }

  window.addEventListener("DOMContentLoaded", function () {
    injectCss();
    syncAvatars();
    setTimeout(syncAvatars, 250);
    var mo = new MutationObserver(function () { scheduleSync(); });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  });
})();

// === FAHMZY_SAFE_TAIL ===
(function () {
  if (window.__FAHMZY_SAFE_TAIL_DONE__) return;
  window.__FAHMZY_SAFE_TAIL_DONE__ = true;

  if (!document.getElementById("fzUpdCompactCss")) {
    var st = document.createElement("style");
    st.id = "fzUpdCompactCss";
    st.textContent =
      ".fz-upd-grid{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;-webkit-overflow-scrolling:touch!important;scroll-snap-type:x proximity!important;gap:10px!important;padding-bottom:6px!important;scrollbar-width:none!important}" +
      ".fz-upd-grid::-webkit-scrollbar{display:none!important}" +
      ".fz-upd-grid > *{flex:0 0 132px!important;min-width:132px!important;max-width:148px!important;scroll-snap-align:start!important}" +
      ".fz-upd-grid img{width:100%!important;aspect-ratio:3/4!important;object-fit:cover!important;border-radius:8px!important;display:block!important}";
    (document.head || document.documentElement).appendChild(st);
  }

  document.addEventListener("click", function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest("[data-utype], #fzUpdToggleMore") : null;
    if (!target) return;
    var y = window.scrollY;
    requestAnimationFrame(function () {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      setTimeout(function () { window.scrollTo({ top: y, left: 0, behavior: "instant" }); }, 30);
    });
  }, true);

  function extractItems(d) {
    if (!d) return [];
    if (Array.isArray(d)) return d;
    for (var i = 0; i < 4; i++) {
      var k = ["items", "komik", "series", "data"][i];
      if (Array.isArray(d[k]) && d[k].length) return d[k];
    }
    return [];
  }

  function refreshUpdateCounters(items) {
    if (!Array.isArray(items) || !items.length) return;
    var total = items.length;
    document.querySelectorAll("span, small, div, p, button, a").forEach(function (el) {
      if (el.children.length > 0) return;
      var t = (el.textContent || "").trim();
      if (/^\d+\s*komik$/i.test(t)) {
        el.textContent = total + " komik";
      } else if (/^Lihat semua\s*\(\d+\s*komik\)$/i.test(t)) {
        el.textContent = "Lihat semua (" + total + " komik)";
      }
    });
  }

  function applyCatalogItems(items) {
    if (!Array.isArray(items) || !items.length) return;
    window.__FAHMZY_CATALOG_ITEMS = items;
    window.ALL_SERIES = items;
    if (!Array.isArray(window.comicsData) || items.length > window.comicsData.length) {
      window.comicsData = items;
    }
    refreshUpdateCounters(items);
  }

  var catalogUrls = [
    "/repo-api/index.json",
    "/api/komik",
    "fahmzy_local_catalog.json",
    "/fahmzy_local_catalog.json"
  ];

  function loadCatalogOnce() {
    var best = [];
    var idx = 0;
    function step() {
      if (idx >= catalogUrls.length) {
        if (best.length) applyCatalogItems(best);
        return;
      }
      var u = catalogUrls[idx++];
      fetch(u, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var arr = extractItems(d);
          if (arr.length > best.length) {
            best = arr;
            applyCatalogItems(best);
          }
          step();
        })
        .catch(function () { step(); });
    }
    step();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadCatalogOnce, { once: true });
  } else {
    loadCatalogOnce();
  }
})();
