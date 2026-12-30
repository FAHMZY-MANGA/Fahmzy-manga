
/* Copyright (c) 2026 FAHMZY Manga. All rights reserved. */
/* FAHMZY_SHARDED_CACHE_PATCH_V1 */
(function () {
  if (window.__FAHMZY_SHARDED_PATCHED__) return;
  window.__FAHMZY_SHARDED_PATCHED__ = true;

  const BANNER_KEYS = [
    "6id_warning",
    "warning",
    "peringatan",
    "piracy",
    "safe_read",
    "notice_",
    "1753432159177dvz8e",
    "luacomic",
    "luacomics",
  ];

  function isBanner(u) {
    const s = String(u || "").toLowerCase();
    return !s || BANNER_KEYS.some((k) => s.includes(k));
  }

  const origClean = window.__FAHMZY_CLEAN_PAGES__;
  window.__FAHMZY_CLEAN_PAGES__ = function (arr) {
    const base = typeof origClean === "function" ? origClean(arr) : (Array.isArray(arr) ? arr : []);
    const seen = new Set();
    const out = [];
    for (const item of base) {
      const u = typeof item === "string" ? item.trim() : String((item && (item.url || item.src)) || "").trim();
      if (!u || isBanner(u) || seen.has(u)) continue;
      seen.add(u);
      out.push(u);
    }
    return out;
  };

  function parseEpNum(v) {
    const m = String(v || "").match(/(?:episode|ep|chapter|ch|cp)[\s._-]*(\d+(?:\.\d+)?)/i);
    if (m) return Number(m[1]);
    const n = String(v || "").match(/(\d+(?:\.\d+)?)/);
    return n ? Number(n[1]) : NaN;
  }

  window.__FAHMZY_EXTRACT_CACHE_PAGES__ = function (cacheJson, targetCh, targetIdx) {
    if (!cacheJson) return [];
    const list = Array.isArray(cacheJson.chapters) ? cacheJson.chapters : null;
    if (!list) return [];
    const tNum = Number(targetCh);
    const norm = list.map((entry, idx) => ({
      idx,
      ch: Number(entry && entry.chapter),
      ep: parseEpNum(entry && entry.title),
      pages: window.__FAHMZY_CLEAN_PAGES__(
        []
          .concat(Array.isArray(entry && entry.images) ? entry.images : [])
          .concat(Array.isArray(entry && entry.pages) ? entry.pages : [])
      ),
    }));

    let hit = null;
    if (Number.isFinite(tNum)) {
      hit =
        norm.find((x) => x.ch === tNum && x.pages.length) ||
        norm.find((x) => x.ep === tNum && x.pages.length) ||
        norm.find((x) => Math.abs(x.ch - tNum) === 1 && x.ep === tNum && x.pages.length);
    }
    if (!hit && Number.isInteger(targetIdx) && targetIdx >= 0 && targetIdx < norm.length) {
      hit = norm[targetIdx];
    }
    return hit ? hit.pages : [];
  };

  const origSort = window.sortFahmzyNewestFirst;
  window.sortFahmzyNewestFirst = function (items) {
    const arr = Array.isArray(items) ? items.slice() : (typeof origSort === "function" ? origSort(items) : []);
    return arr.sort((a, b) => {
      const ta = Number(a && a.updated_at) || Date.parse((a && (a.updated_at || a.synced_at)) || 0) || 0;
      const tb = Number(b && b.updated_at) || Date.parse((b && (b.updated_at || b.synced_at)) || 0) || 0;
      if (tb !== ta) return tb - ta;
      return String((b && b.bucket) || "").localeCompare(String((a && a.bucket) || ""));
    });
  };
})();


;(function () {
  window.__fzIsLocalDevProxy = function () {
    var h = String(location.hostname || '');
    if (!/^(127\.0\.0\.1|localhost)$/i.test(h)) return false;
    if (location.protocol === 'capacitor:' || location.protocol === 'file:') return false;
    if (window.Capacitor && (typeof window.Capacitor.isNativePlatform !== 'function' || window.Capacitor.isNativePlatform())) return false;
    if (/; wv\)/i.test(navigator.userAgent || '')) return false;
    if (!location.port || location.port === '80' || location.port === '443') return false;
    return true;
  };
})();

if (typeof window.esc !== "function") { window.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }; }
var esc = window.esc;
(function () {
  var origFetch = window.fetch;
  if (!origFetch || window.__FZ_KOMIK1_HOOK__) return;
  window.__FZ_KOMIK1_HOOK__ = true;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    return origFetch.call(this, input, init).then(function (res) {
      if (res.status === 404 && url.indexOf("/api/komik/") !== -1 && url.indexOf("/api/Komik1/") === -1) {
        return origFetch.call(window, url.replace("/api/komik/", "/api/Komik1/"), init);
      }
      return res;
    });
  };
})();

const FZ_IMG_PROXY = "https://fz-proxy.storefahmzy7.workers.dev";
function wrapProxyUrl(url) {
  var u = String(url || "").trim();
  if (!/^https?:\/\//i.test(u) || u.indexOf(FZ_IMG_PROXY) === 0) return u;
  if (/komiknesia|kiryuu|komikcast|shngm|shinigami|westmanga|komiku|bacakomik|pstatic\.net|webtoons\.com/i.test(u)) {
    return FZ_IMG_PROXY + "/img?url=" + encodeURIComponent(u);
  }
  return u;
}


window.__FAHMZY_CLEAN_PAGES__ = function (list) {
  if (!Array.isArray(list)) return [];
  var junkRe = /(?:page-\d+-999-|page-0001-000-|(?:^|[\/_-])(?:banner|promo|iklan|ads?|judol|slot|gacor|maxwin|zeus|togel|casino|poker|rtp|judi|brio4d|deposit|bonus|credit(?:s)?|donate|donasi|telegram|discord|whatsapp|wa|ngomik|kiryuu|shinigami-banner)(?:[._-]|$))/i;
  var seen = {};
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var u = typeof list[i] === "string" ? list[i].trim() : String((list[i] && (list[i].url || list[i].src || list[i].image)) || "").trim();
    if (!u || seen[u] || junkRe.test(u) || /\.gif(?:\?|$)|adeb47|brio4d|bonus|deposit|gacor|judol|slot|maxwin|togel/i.test(u)) continue;
    seen[u] = true;
    out.push(u);
  }
  return out;
};
window.__FAHMZY_IMG_LOAD__ = function (img, isEdge) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  var w = img.naturalWidth, h = img.naturalHeight;
  var ratio = h / w;
  var src = String(img.currentSrc || img.src || "").toLowerCase();
  // 1. Blokir file GIF animasi atau banner judol horizontal pendek
  if (/\.gif(?:\?|$)|brio4d|bonus|deposit|gacor|judol|slot|maxwin|togel|adeb47/.test(src) || (ratio < 0.35 && h < 480) || (w >= 600 && h <= 300)) {
    img.style.display = "none";
    img.remove();
    return;
  }
  // 2. Blokir halaman credit grup scanlation (seperti NGOMIK.IN) & banner judol vertikal di awal/akhir chapter
  // Panel komik manhwa/webtoon umumnya tinggi memanjang (ratio >= 1.35), sedangkan banner promo/credit berbentuk persegi/poster (ratio 0.65 - 1.32)
  if (isEdge && ratio < 0.78) { img.style.display = "none"; img.remove(); }
};
// Cover dikecilkan lewat wsrv.nl (webp, lebar sesuai kartu) supaya tidak mengunduh gambar penuh
window.__fzThumb = function (url, w) {
  try {
    url = String(url || "");
    if (!/^https?:\/\//i.test(url) || /^https?:\/\/(wsrv\.nl|images\.weserv\.nl|uploads\.mangadex\.org|[^\/]*mangadex\.network)\//i.test(url) || /\.(gif|svg)(\?|$)/i.test(url)) return url;
    return url; /* bypass wsrv.nl 400/403 */
  } catch (e) { return url; }
};
window.__FAHMZY_IMG_ERR__ = function (img) {
  if (!img) return;
  var cur = String(img.src || "");
  if (!img.dataset.fzCdnMir && /^https:\/\/assets\.shngm\.id\/thumbnail\/cover\/([^/?#]+)/i.test(cur)) {
    img.dataset.fzCdnMir = "1";
    img.src = "https://cdn.shinigami.gg/assets/cover/" + RegExp.$1;
    return;
  }
  if (!img.dataset.fhO) {
    var mo = /^https:\/\/wsrv\.nl\/\?url=([^&]+)/.exec(cur);
    if (mo) {
      img.dataset.fhO = "1";
      img.src = decodeURIComponent(mo[1]);
      return;
    }
    if (/^https?:\/\//i.test(cur) && cur.indexOf("wsrv.nl") === -1) {
      img.dataset.fhO = "1";
      img.src = (/komiknesia|kiryuu|komikcast|shngm|shinigami|westmanga|komiku|bacakomik|pstatic\.net|webtoons\.com/i.test(cur) ? FZ_IMG_PROXY + "/img?url=" + encodeURIComponent(cur) : "https://wsrv.nl/?url=" + encodeURIComponent(cur) + "&output=jpg&q=80");
      return;
    }
  }
  if (img.dataset.fhErr) return;
  img.dataset.fhErr = "1";
  img.style.minHeight = "120px";
  img.style.opacity = "0.35";
};


window.__FAHMZY_LOAD_LOCAL_97__ = async function () {
  try {
    var r = await fetch("https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/index.json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return [];
    var d = await r.json();
    return Array.isArray(d) ? d : (Array.isArray(d.items) ? d.items : []);
  } catch (e) {
    return [];
  }
};

/* === FAHMZY GITHUB PAGES STATIC API SHIM === */
(function () {
  if (window.__fzGhPagesShim) return;
  window.__fzGhPagesShim = true;
  var isGhPages = /(?:\.github\.io|(?:^|\.)fahmzymanga\.my\.id)$/i.test(location.hostname) || location.pathname.indexOf("/Fahmzy-manga") === 0 || location.protocol === "capacitor:" || location.hostname === "localhost";
  if (!isGhPages) return;
  window.__FZ_BASE_PATH = "/Fahmzy-manga";
  var rawApiBase = "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api";
  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (origFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (window.__fzGhBridgeActive && /^(\/Fahmzy-manga)?\/repo-api\/index\.json(\?|$)/.test(url)) {
        /* daftar komik ditangani bridge: indeks statis + komik baru dari folder api/komik */
      } else if (url.indexOf("/repo-api/") === 0) {
        url = rawApiBase + url.slice("/repo-api".length);
        input = url;
      } else if (url.indexOf("/Fahmzy-manga/repo-api/") === 0) {
        url = rawApiBase + url.slice("/Fahmzy-manga/repo-api".length);
        input = url;
      } else if (/^\/?(Fahmzy-manga\/)?api\/(komik|catalog|list|home|index)/i.test(url)) {
        input = rawApiBase + "/index.json?t=" + Date.now();
      }
      return origFetch(input, init).then(function (resp) {
        if (!resp.ok && /fahmzy_local_catalog\.json/.test(String(input))) {
          return origFetch(rawApiBase + "/index.json", init);
        }
        return resp;
      });
    };
  }
})();

/* === FAHMZY BK3D LOADING CONTROLLER === */
(function () {
  if (window.__fzBk3dInstalled || window.__fzCineLoader) return;
  window.__fzBk3dInstalled = true;

  var html = window.__fzBkHtml || "<div class=\"bk3d\" id=\"fzBk3d\"><div class=\"stage\"><div class=\"cam\" id=\"bkc\"><div class=\"book\"><div class=\"shift closed\" id=\"bks\"><div class=\"cv cvl\"></div><div class=\"cv cvr\"></div><div class=\"p cov\" style=\"--zr:4.5px;--zl:0.0px\"><div class=\"f\"></div><div class=\"k\"></div></div><div class=\"p\" style=\"--zr:4.0px;--zl:0.5px\"><div class=\"f g\"><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i></div><div class=\"k g\"><i class=\"c14\"></i><i class=\"c6\"></i><i class=\"c13\"></i><i class=\"c5\"></i></div></div><div class=\"p\" style=\"--zr:3.5px;--zl:1.0px\"><div class=\"f g\"><i class=\"c12\"></i><i class=\"c4\"></i><i class=\"c11\"></i><i class=\"c3\"></i></div><div class=\"k g\"><i class=\"c10\"></i><i class=\"c2\"></i><i class=\"c9\"></i><i class=\"c1\"></i></div></div><div class=\"p\" style=\"--zr:3.0px;--zl:1.5px\"><div class=\"f g\"><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i><i class=\"c14\"></i></div><div class=\"k g\"><i class=\"c6\"></i><i class=\"c13\"></i><i class=\"c5\"></i><i class=\"c12\"></i></div></div><div class=\"p\" style=\"--zr:2.5px;--zl:2.0px\"><div class=\"f g\"><i class=\"c4\"></i><i class=\"c11\"></i><i class=\"c3\"></i><i class=\"c10\"></i></div><div class=\"k g\"><i class=\"c2\"></i><i class=\"c9\"></i><i class=\"c1\"></i><i class=\"c8\"></i></div></div><div class=\"p\" style=\"--zr:2.0px;--zl:2.5px\"><div class=\"f g\"><i class=\"c15\"></i><i class=\"c7\"></i><i class=\"c14\"></i><i class=\"c6\"></i></div><div class=\"k g\"><i class=\"c13\"></i><i class=\"c5\"></i><i class=\"c12\"></i><i class=\"c4\"></i></div></div><div class=\"p\" style=\"--zr:1.5px;--zl:3.0px\"><div class=\"f g\"><i class=\"c11\"></i><i class=\"c3\"></i><i class=\"c10\"></i><i class=\"c2\"></i></div><div class=\"k g\"><i class=\"c9\"></i><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i></div></div><div class=\"p\" style=\"--zr:1.0px;--zl:3.5px\"><div class=\"f g\"><i class=\"c7\"></i><i class=\"c14\"></i><i class=\"c6\"></i><i class=\"c13\"></i></div><div class=\"k g\"><i class=\"c5\"></i><i class=\"c12\"></i><i class=\"c4\"></i><i class=\"c11\"></i></div></div><div class=\"p\" style=\"--zr:0.5px;--zl:4.0px\"><div class=\"f g\"><i class=\"c3\"></i><i class=\"c10\"></i><i class=\"c2\"></i><i class=\"c9\"></i></div><div class=\"k g\"><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i></div></div></div></div></div></div><div class=\"bar\"><i id=\"bkf\"></i></div><div class=\"lbl\"><span id=\"bkt\">Menyiapkan buku...</span><span id=\"bkp\">0%</span></div></div>";

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function mount() {
    if (!document.body || window.__fzBkMounted) return;
    window.__fzBkMounted = true;
    var boot0 = document.getElementById("fzBoot");
    if (boot0 && boot0.parentNode) boot0.parentNode.removeChild(boot0);
    if (!document.getElementById("fzBk3d")) document.body.insertAdjacentHTML("afterbegin", html);

    var pg = document.querySelectorAll(".bk3d .p"),
        root = document.querySelector(".bk3d"),
        bks = document.getElementById("bks"),
        cam = document.getElementById("bkc"),
        f = document.getElementById("bkf"),
        t = document.getElementById("bkt"),
        p = document.getElementById("bkp"),
        n = Math.max(0, pg.length - 1),
        s = 0,
        stepTimer = null,
        pollTimer = null,
        maxTimer = null,
        bootAt = Date.now(),
        hiding = false;

    if (root && reduceMotion) root.classList.add("rm");

    function set(v, m) {
      v = Math.max(0, Math.min(100, v));
      if (f) f.style.width = v + "%";
      if (p) p.textContent = Math.round(v) + "%";
      if (t && m) t.textContent = m;
    }

    function step() {
      if (!bks || !cam) return;
      if (s === 0) {
        bks.classList.remove("closed");
        cam.style.setProperty("--z", ".88");
        set(18, "Membuka sampul...");
      } else if (s <= n) {
        pg[s - 1].classList.add("on");
        cam.style.setProperty("--z", (0.88 + 0.06 * s / Math.max(1, n)).toFixed(2));
        set(Math.min(88, Math.round(18 + (s / Math.max(1, n)) * 70)), "Membuka halaman...");
      } else {
        set(94, "Menyiapkan katalog...");
      }
      s++;
    }

    function isHomeReady() {
      var app = document.getElementById("app");
      if (!app) return true;
      if (!app.children.length) return false;
      if ((app.textContent || "").trim().length < 40) return false;
      return (Date.now() - bootAt) > 400;
    }

    window.fzHideLoading = function (force) {
      if (!force && !isHomeReady()) {
        set(96, "Menyiapkan katalog...");
        return;
      }
      if (hiding) return;
      hiding = true;
      if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
      if (!root) return;
      set(100, "Siap dibaca");
      var wait = reduceMotion ? 80 : 280;
      setTimeout(function () {
        if (root) root.classList.add("off");
        setTimeout(function () {
          if (root && root.parentNode) root.parentNode.removeChild(root);
        }, reduceMotion ? 80 : 420);
      }, wait);
    };

    if (reduceMotion) {
      if (bks) bks.classList.remove("closed");
      set(70, "Memuat katalog...");
    } else {
      step();
      stepTimer = setInterval(function () {
        if (s <= n + 1) step();
        else if (stepTimer) { clearInterval(stepTimer); stepTimer = null; }
      }, 280);
    }

    pollTimer = setInterval(function () {
      if (!reduceMotion && s <= n + 1) return;
      if (isHomeReady()) window.fzHideLoading(true);
    }, 180);

    maxTimer = setTimeout(function () {
      window.fzHideLoading(true);
    }, reduceMotion ? 1600 : 4200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();

/* === FAHMZY LIVE GH SYNC HOOK === */
(function () {
  if (window.__fzLiveGhSyncInstalled) return;
  window.__fzLiveGhSyncInstalled = true;
  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (origFetch) {
    window.fetch = function (input, init) {
      try {
        var urlStr = typeof input === "string" ? input : (input && input.url) || "";
        if (/(\/api\/komik|index\.json)/i.test(urlStr) && urlStr.indexOf("shngm") === -1) {
          var sep = urlStr.indexOf("?") === -1 ? "?" : "&";
          if (urlStr.indexOf("refresh=") === -1) {
            urlStr = urlStr + sep + "refresh=1&_t=" + Date.now();
          } else {
            urlStr = urlStr + "&_t=" + Date.now();
          }
          var nextInit = Object.assign({}, init || {}, { cache: "no-store" });
          return origFetch(urlStr, nextInit);
        }
      } catch (e) {}
      return origFetch(input, init);
    };
  }
})();

window.syncHomeSections = window.syncHomeSections || function () {};
function syncHomeSections() {}
window.addEventListener("error", function (ev) {
  var el = document.getElementById("app");
  if (el && !el.innerHTML.trim()) {
    el.innerHTML = "<div style=\"padding:16px;color:#ffb4b4;background:#2a1215;font-family:monospace;font-size:12px\">JS Error: " + (ev.message || "") + " (line " + (ev.lineno || "?") + ")</div>";
  }
});

function fzRenderFrameOverlay(container, frameObj) {
  if (!container) return;
  container.querySelectorAll("svg").forEach(function (s) {
    var box = s.getBoundingClientRect ? s.getBoundingClientRect() : { width: 0, height: 0 };
    if ((box.width >= 30 && box.height >= 30) || s.dataset.fzOldFrame === "1") {
      s.dataset.fzOldFrame = "1";
      s.style.display = "none";
    }
  });
  var existing = container.querySelector(".fz-active-png-overlay");
  if (!frameObj || !frameObj.image || frameObj.id === "fr-none" || frameObj.id === "none") {
    if (existing) existing.remove();
    return;
  }
  if (!existing) {
    existing = document.createElement("img");
    existing.className = "fz-active-png-overlay";
    existing.style.cssText = "position:absolute;inset:-15%;width:130%;height:130%;max-width:none;object-fit:contain;pointer-events:none;z-index:20;";
    if (getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }
    container.appendChild(existing);
  }
  if (existing.getAttribute("src") !== frameObj.image) {
    existing.src = frameObj.image;
  }
}

(function () {
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  var auto = null;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  var defaultPrefs = {
    readMode: 'auto', pageWidth: 'fit', autoSpeed: 2, readerBg: 'black', dataSaver: false, preloadNext: true, autoNext: true, autoDelay: 3,
    notifAll: true, notifPush: false, notifCh: true, notifNew: true,
    notifReply: true, notifLike: true, notifMention: true,
    privBm: true, privRev: true, privCom: true
  };

  var CUTE_SVGS = {
    'fr-none': '',
    'fr-cat': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M22 44 L16 14 L44 28 Z" fill="#f9a8d4" stroke="#18181b" stroke-width="3" stroke-linejoin="round"/><path d="M25 39 L21 21 L39 30 Z" fill="#fbcfe8"/><path d="M98 44 L104 14 L76 28 Z" fill="#f9a8d4" stroke="#18181b" stroke-width="3" stroke-linejoin="round"/><path d="M95 39 L99 21 L81 30 Z" fill="#fbcfe8"/><circle cx="60" cy="60" r="44" fill="none" stroke="#f472b6" stroke-width="3"/></svg>',
    'fr-frog': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M26 32 Q60 14 94 32" fill="none" stroke="#4ade80" stroke-width="10" stroke-linecap="round"/><circle cx="38" cy="20" r="10" fill="#4ade80" stroke="#14532d" stroke-width="2.5"/><circle cx="38" cy="20" r="5" fill="#fff"/><circle cx="39" cy="19" r="2.5" fill="#090a0f"/><circle cx="82" cy="20" r="10" fill="#4ade80" stroke="#14532d" stroke-width="2.5"/><circle cx="82" cy="20" r="5" fill="#fff"/><circle cx="81" cy="19" r="2.5" fill="#090a0f"/><circle cx="60" cy="60" r="44" fill="none" stroke="#22c55e" stroke-width="3"/></svg>',
    'fr-fox': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M20 42 L14 10 L46 26 Z" fill="#fb923c" stroke="#431407" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 36 L20 18 L40 28 Z" fill="#fff7ed"/><path d="M100 42 L106 10 L74 26 Z" fill="#fb923c" stroke="#431407" stroke-width="2.8" stroke-linejoin="round"/><path d="M96 36 L100 18 L80 28 Z" fill="#fff7ed"/><path d="M36 24 Q60 12 84 24" fill="none" stroke="#f97316" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="60" r="44" fill="none" stroke="#fb923c" stroke-width="3"/></svg>',
    'fr-bunny': '<svg class="ava-svg" viewBox="0 0 120 120"><ellipse cx="42" cy="16" rx="7" ry="18" transform="rotate(-12 42 16)" fill="#fff" stroke="#f472b6" stroke-width="2.5"/><ellipse cx="42" cy="16" rx="3.5" ry="12" transform="rotate(-12 42 16)" fill="#fbcfe8"/><ellipse cx="78" cy="16" rx="7" ry="18" transform="rotate(12 78 16)" fill="#fff" stroke="#f472b6" stroke-width="2.5"/><ellipse cx="78" cy="16" rx="3.5" ry="12" transform="rotate(12 78 16)" fill="#fbcfe8"/><circle cx="60" cy="60" r="44" fill="none" stroke="#f9a8d4" stroke-width="3"/></svg>',
    'fr-straw': '<svg class="ava-svg" viewBox="0 0 120 120"><ellipse cx="60" cy="24" rx="46" ry="10" fill="#fde047" stroke="#854d0e" stroke-width="2.5"/><path d="M34 24 Q60 4 86 24 Z" fill="#facc15" stroke="#854d0e" stroke-width="2.5"/><path d="M35 21 Q60 17 85 21" fill="none" stroke="#ef4444" stroke-width="4"/></svg>',
    'fr-clown': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="20" cy="36" r="11" fill="#ef4444"/><circle cx="32" cy="20" r="11" fill="#f97316"/><circle cx="50" cy="13" r="11" fill="#fde047"/><circle cx="70" cy="13" r="11" fill="#22c55e"/><circle cx="88" cy="20" r="11" fill="#3b82f6"/><circle cx="100" cy="36" r="11" fill="#a855f7"/><circle cx="60" cy="98" r="7" fill="#ef4444" stroke="#fff" stroke-width="2"/></svg>',
    'fr-love': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#fb7185" stroke-width="3" stroke-dasharray="8 5"/><path d="M24 28 C24 22 16 22 16 28 C16 34 24 40 24 40 C24 40 32 34 32 28 C32 22 24 22 24 28 Z" fill="#f43f5e"/><path d="M96 24 C96 19 89 19 89 24 C89 29 96 34 96 34 C96 34 103 29 103 24 C103 19 96 19 96 24 Z" fill="#fb7185"/><path d="M92 92 C92 87 85 87 85 92 C85 97 92 102 92 102 C92 102 99 97 99 92 C99 87 92 87 92 92 Z" fill="#f43f5e"/></svg>',
    'fr-ghost': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M16 56 C16 34 36 34 36 56 L36 74 L31 69 L26 74 L21 69 L16 74 Z" fill="#f8fafc" stroke="#64748b" stroke-width="2"/><circle cx="23" cy="50" r="2" fill="#0f172a"/><circle cx="29" cy="50" r="2" fill="#0f172a"/><circle cx="60" cy="60" r="44" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="6 4"/></svg>',
    'fr-angry': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#ef4444" stroke-width="3.5"/><path d="M84 20 L92 26 L98 18 M92 32 L100 38 L106 30" fill="none" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/></svg>',
    'fr-headset': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M18 58 A42 42 0 0 1 102 58" fill="none" stroke="#ec4899" stroke-width="6" stroke-linecap="round"/><path d="M26 26 L22 10 L38 18 Z" fill="#f472b6"/><path d="M94 26 L98 10 L82 18 Z" fill="#f472b6"/><rect x="11" y="48" width="11" height="24" rx="5" fill="#f472b6" stroke="#18181b" stroke-width="2"/><rect x="98" y="48" width="11" height="24" rx="5" fill="#f472b6" stroke="#18181b" stroke-width="2"/></svg>',
    'fr-lamb': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="45" fill="none" stroke="#fef3c7" stroke-width="9" stroke-dasharray="1 13" stroke-linecap="round"/><circle cx="60" cy="60" r="44" fill="none" stroke="#fde68a" stroke-width="2"/></svg>',
    'fr-star': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#fde047" stroke-width="2.8" stroke-dasharray="5 5"/><polygon points="24,22 27,29 34,29 28,33 30,40 24,36 18,40 20,33 14,29 21,29" fill="#fde047"/><polygon points="96,26 98,31 103,31 99,34 100,39 96,36 92,39 93,34 89,31 94,31" fill="#fef08a"/></svg>',
    'fr-sweat': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#38bdf8" stroke-width="2.8"/><path d="M94 24 C94 24 101 34 101 39 A7 7 0 1 1 87 39 C87 34 94 24 94 24 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/></svg>',
    'fr-wingman': '<svg class="ava-svg" viewBox="0 0 120 120"><path d="M22 36 L10 18 L34 26 Z" fill="#facc15" stroke="#854d0e" stroke-width="2"/><path d="M98 36 L110 18 L86 26 Z" fill="#facc15" stroke="#854d0e" stroke-width="2"/><path d="M36 24 Q60 12 84 24" fill="none" stroke="#a855f7" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="60" r="44" fill="none" stroke="#a855f7" stroke-width="3"/></svg>',
    'fr-phoenix': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#f97316" stroke-width="4"/><path d="M20 75 Q10 55 24 38 Q18 58 28 68 Z" fill="#ef4444"/><path d="M100 75 Q110 55 96 38 Q102 58 92 68 Z" fill="#f59e0b"/></svg>',
    'fr-sakura': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#f9a8d4" stroke-width="3"/><circle cx="24" cy="30" r="6" fill="#fbcfe8"/><circle cx="94" cy="28" r="5" fill="#f472b6"/><circle cx="28" cy="92" r="5" fill="#f472b6"/><circle cx="92" cy="90" r="6" fill="#fbcfe8"/></svg>',
    'fr-snow': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#bae6fd" stroke-width="3.5" stroke-dasharray="10 4"/><circle cx="26" cy="24" r="4" fill="#fff"/><circle cx="94" cy="26" r="4" fill="#fff"/><circle cx="22" cy="88" r="3.5" fill="#e0f2fe"/></svg>',
    'fr-monarch': '<svg class="ava-svg" viewBox="0 0 120 120"><polygon points="40,22 48,8 60,18 72,8 80,22" fill="#facc15" stroke="#854d0e" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="60" r="44" fill="none" stroke="#a855f7" stroke-width="3.5"/></svg>',
    'fr-toska': '<svg class="ava-svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#64d8cb" stroke-width="3.2"/></svg>'
  };

  var FRAMES = [
  { id: 'fr-none', name: 'Tanpa bingkai', tier: 'free', thumb: '', image: '', locked: false },
  { id: 'fz-angry', name: 'Angry', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/angry_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/angry_static.png', locked: false },
  { id: 'fz-cat-ears', name: 'Cat Ears', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cat-ears_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cat-ears_static.png', locked: false },
  { id: 'fz-death-s-edge', name: 'Death\'s Edge', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/death-s-edge_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/death-s-edge_static.png', locked: false },
  { id: 'fz-fox-hat', name: 'Fox Hat', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/fox-hat_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/fox-hat_static.png', locked: false },
  { id: 'fz-frog-hat', name: 'Frog Hat', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/frog-hat_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/frog-hat_static.png', locked: false },
  { id: 'fz-i-m-a-clown', name: 'I\'m a Clown', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/i-m-a-clown_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/i-m-a-clown_static.png', locked: false },
  { id: 'fz-in-love', name: 'In Love', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/in-love_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/in-love_static.png', locked: false },
  { id: 'fz-soul-leaving-body', name: 'Soul Leaving Body', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/soul-leaving-body_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/soul-leaving-body_static.png', locked: false },
  { id: 'fz-starry-eyed', name: 'Starry Eyed', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/starry-eyed_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/starry-eyed_static.png', locked: false },
  { id: 'fz-sweat-drops', name: 'Sweat Drops', tier: 'plus', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/sweat-drops_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/sweat-drops_static.png', locked: false },
  { id: 'fz-astronaut-helmet', name: 'Astronaut Helmet', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/astronaut-helmet_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/astronaut-helmet_anim.png', locked: false },
  { id: 'fz-bunny-zzzs', name: 'Bunny Zzzs', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/bunny-zzzs_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/bunny-zzzs_anim.png', locked: false },
  { id: 'fz-cat-ear-headset', name: 'Cat Ear Headset', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cat-ear-headset_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cat-ear-headset_anim.png', locked: false },
  { id: 'fz-cybernetic', name: 'Cybernetic', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cybernetic_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/cybernetic_anim.png', locked: false },
  { id: 'fz-dog', name: 'Dog', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/dog_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/dog_anim.png', locked: false },
  { id: 'fz-eldritch-ring', name: 'Eldritch Ring', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/eldritch-ring_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/eldritch-ring_anim.png', locked: false },
  { id: 'fz-flaming-sword', name: 'Flaming Sword', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/flaming-sword_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/flaming-sword_anim.png', locked: false },
  { id: 'fz-ghosts', name: 'Ghosts', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ghosts_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ghosts_anim.png', locked: false },
  { id: 'fz-hood-dark', name: 'Hood Dark', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/hood-dark_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/hood-dark_anim.png', locked: false },
  { id: 'fz-magic-portal-blue', name: 'Magic Portal Blue', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/magic-portal-blue_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/magic-portal-blue_anim.png', locked: false },
  { id: 'fz-phoenix', name: 'Phoenix', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/phoenix_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/phoenix_anim.png', locked: false },
  { id: 'fz-pipedream', name: 'Pipedream', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/pipedream_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/pipedream_anim.png', locked: false },
  { id: 'fz-rift-butterfly', name: 'Rift Butterfly', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/rift-butterfly_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/rift-butterfly_anim.png', locked: false },
  { id: 'fz-sakura-ink', name: 'Sakura Ink', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/sakura-ink_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/sakura-ink_anim.png', locked: false },
  { id: 'fz-slither-n-snack', name: 'Slither \'n\' Snack', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/slither-n-snack_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/slither-n-snack_anim.png', locked: false },
  { id: 'fz-snowfall', name: 'Snowfall', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/snowfall_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/snowfall_anim.png', locked: false },
  { id: 'fz-straw-hat', name: 'Straw Hat', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/straw-hat_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/straw-hat_anim.png', locked: false },
  { id: 'fz-torgal-puppy', name: 'Torgal Puppy', tier: 'pro', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/torgal-puppy_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/torgal-puppy_anim.png', locked: false },
  { id: 'fz-akuma', name: 'Akuma', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/akuma_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/akuma_anim.png', locked: false },
  { id: 'fz-arcane-sigil', name: 'Arcane Sigil', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/arcane-sigil_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/arcane-sigil_anim.png', locked: false },
  { id: 'fz-chun-li', name: 'Chun-Li', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/chun-li_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/chun-li_anim.png', locked: false },
  { id: 'fz-clyde-invaders', name: 'Clyde Invaders', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/clyde-invaders_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/clyde-invaders_anim.png', locked: false },
  { id: 'fz-feelin-awe', name: 'Feelin\' Awe', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-awe_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-awe_anim.png', locked: false },
  { id: 'fz-feelin-nervous', name: 'Feelin\' Nervous', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-nervous_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-nervous_anim.png', locked: false },
  { id: 'fz-feelin-panic', name: 'Feelin\' Panic', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-panic_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-panic_anim.png', locked: false },
  { id: 'fz-feelin-scrumptious', name: 'Feelin\' Scrumptious', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-scrumptious_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/feelin-scrumptious_anim.png', locked: false },
  { id: 'fz-fishbones', name: 'Fishbones', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/fishbones_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/fishbones_anim.png', locked: false },
  { id: 'fz-implant', name: 'Implant', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/implant_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/implant_anim.png', locked: false },
  { id: 'fz-joystick', name: 'Joystick', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/joystick_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/joystick_anim.png', locked: false },
  { id: 'fz-ken', name: 'Ken', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ken_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ken_anim.png', locked: false },
  { id: 'fz-lamball', name: 'Lamball', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/lamball_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/lamball_anim.png', locked: false },
  { id: 'fz-m-bison', name: 'M. Bison', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/m-bison_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/m-bison_anim.png', locked: false },
  { id: 'fz-mallow-jump', name: 'Mallow Jump', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/mallow-jump_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/mallow-jump_anim.png', locked: false },
  { id: 'fz-mech-flora', name: 'Mech Flora', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/mech-flora_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/mech-flora_anim.png', locked: false },
  { id: 'fz-omen-s-cowl', name: 'Omen\'s Cowl', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/omen-s-cowl_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/omen-s-cowl_anim.png', locked: false },
  { id: 'fz-powered-by-shimmer', name: 'Powered By Shimmer', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/powered-by-shimmer_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/powered-by-shimmer_anim.png', locked: false },
  { id: 'fz-rainy-mood', name: 'Rainy Mood', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/rainy-mood_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/rainy-mood_anim.png', locked: false },
  { id: 'fz-ryu', name: 'Ryu', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ryu_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/ryu_anim.png', locked: false },
  { id: 'fz-tga-controller', name: 'TGA Controller', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/tga-controller_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/tga-controller_anim.png', locked: false },
  { id: 'fz-the-anomaly', name: 'The Anomaly', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-anomaly_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-anomaly_anim.png', locked: false },
  { id: 'fz-the-atlas-gauntlets', name: 'The Atlas Gauntlets', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-atlas-gauntlets_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-atlas-gauntlets_anim.png', locked: false },
  { id: 'fz-the-hexcore', name: 'The Hexcore', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-hexcore_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/the-hexcore_anim.png', locked: false },
  { id: 'fz-timekeeper-s-clock', name: 'Timekeeper\'s Clock', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/timekeeper-s-clock_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/timekeeper-s-clock_anim.png', locked: false },
  { id: 'fz-valorant-champions-2024', name: 'Valorant Champions 2024', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/valorant-champions-2024_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/valorant-champions-2024_anim.png', locked: false },
  { id: 'fz-wingman-s-got-it', name: 'Wingman\'s Got It', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/wingman-s-got-it_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/wingman-s-got-it_anim.png', locked: false },
  { id: 'fz-yoru-dimensional-drift', name: 'Yoru Dimensional Drift', tier: 'max', thumb: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/yoru-dimensional-drift_static.png', image: 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/border/yoru-dimensional-drift_anim.png', locked: false }
];
  window.FZ_FRAMES = FRAMES;

  var PRESET_AVAS = [
    { id: 'av1', name: 'Shadow', bg: 'linear-gradient(135deg,#64d8cb,#0f766e)', ch: 'S' },
    { id: 'av2', name: 'Monarch', bg: 'linear-gradient(135deg,#f5c451,#b45309)', ch: 'M' },
    { id: 'av3', name: 'Arcane', bg: 'linear-gradient(135deg,#c084fc,#581c87)', ch: 'A' },
    { id: 'av4', name: 'Crimson', bg: 'linear-gradient(135deg,#fb7185,#9f1239)', ch: 'C' },
    { id: 'av5', name: 'Frost', bg: 'linear-gradient(135deg,#38bdf8,#1e3a8a)', ch: 'F' },
    { id: 'av6', name: 'Emerald', bg: 'linear-gradient(135deg,#34d399,#065f46)', ch: 'E' },
    { id: 'av7', name: 'Phantom', bg: 'linear-gradient(135deg,#94a3b8,#1e293b)', ch: 'P' },
    { id: 'av8', name: 'Solaris', bg: 'linear-gradient(135deg,#fde047,#ca8a04)', ch: 'L' },
    { id: 'av9', name: 'Void', bg: 'linear-gradient(135deg,#818cf8,#312e81)', ch: 'V' }
  ];

  var S = {
    loaded: false, series: [], nav: 'home', tab: 'rec', slide: 0,
    ctab: 'chat', croom: '', ltab: 'bm', ptab: 'bm', ntab: 'all',
    dtab: 'detail', setSub: '', faqOpen: -1, faqQ: '',
    auraTab: 'aura', badgeFilter: 'all', lbTab: 'season',
    rulesOpen: false, comSort: 'new', acctOpen: false,
    avaModalTab: 'frame', draftAva: '', draftFrame: '', frameCat: 'semua',
    draftBanner: '', bannerZoom: 1, bannerY: 50,
    acctEdit: '', acctMsg: '',
    cropKind: '', cropSrc: '', cropZoom: 1, cropX: 0, cropY: 0, cropRot: 0,
    prefs: Object.assign({}, defaultPrefs, store.get('fm_prefs', {})),
    user: store.get('fm_user', null) || store.get('fz_gh_user', null),
    authMode: 'login', loginIdent: '', loginPass: '',
    regUser: '', regPass: '', regEmail: '', otpSent: false,
    authMsg: '', authErr: false, showAuth: false, authBusy: false,
    obStep: 0, obChoice: 'new', obName: '', obUser: '', obAvatar: '', obGenres: [],
    q: '', search: false, searchOpen: false, searchQ: '', cq: '', order: 'desc', narrow: false, profile: ''
  };

  try {
    if (S.user && !store.get('fm_user', null)) store.set('fm_user', S.user);
    var pend = JSON.parse(localStorage.getItem('fz_gh_otp_pending') || 'null');
    if (!S.user && pend && pend.purpose === 'register' && Date.now() < pend.expiresAt) {
      S.regEmail = pend.email; S.regUser = pend.username;
      S.authMode = 'register'; S.otpSent = true; S.showAuth = true;
      S.authMsg = 'Masukkan kode OTP yang sudah dikirim ke ' + pend.email;
    }
  } catch (e) {}

  function persistUser(u) {
    if (u && S.user && String(S.user.email || '').toLowerCase() === String(u.email || '').toLowerCase()) {
      u = Object.assign({}, S.user, u, {
        frame: u.frame || S.user.frame,
        banner: u.banner || S.user.banner,
        bio: u.bio || S.user.bio,
        user_key: u.user_key || S.user.user_key
      });
    }
    S.user = u || null;
    store.set('fm_user', S.user);
    try {
      if (S.user) localStorage.setItem('fz_gh_user', JSON.stringify(S.user));
      else localStorage.removeItem('fz_gh_user');
    } catch (e) {}
  }

  function profileHeaders(extra) {
    if (window.FZAuth && window.FZAuth.headers) return window.FZAuth.headers(extra || {});
    return extra || {};
  }
  function publicMedia(url) {
    var s = String(url || '');
    return /^https:\/\//.test(s) ? s.slice(0, 500) : null;
  }
  function applyProfileRow(row) {
    if (!row || !S.user) return;
    S.user.user_key = row.user_key || S.user.user_key || '';
    if (row.display_name) S.user.name = row.display_name;
    if (row.username) S.user.username = row.username;
    if (row.avatar) S.user.avatar = row.avatar;
    S.user.frame = (!row.frame || row.frame === 'none') ? 'fr-none' : row.frame;
    S.user.banner = row.banner || '';
    S.user.bio = row.bio || '';
    try { localStorage.setItem('fz_bio', S.user.bio); } catch (e) {}
    try { localStorage.removeItem('fahmzy_github_border_v23'); } catch (e) {}
    persistUser(S.user);
  }
  async function loadServerProfile() {
    if (!window.FZAuth || !window.FZAuth.token() || !S.user) return false;
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    var base = String(sb.url || '').replace(/\/+$/, '');
    if (!base) return false;
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(base + '/rest/v1/rpc/fahmzy_ensure_profile', {
      method: 'POST',
      headers: profileHeaders(),
      body: '{}'
    });
    if (!res.ok) return false;
    var row = await res.json();
    if (!row || !row.user_key) return false;
    applyProfileRow(row);
    return true;
  }
  async function saveServerProfile(patch) {
    if (!window.FZAuth || !window.FZAuth.token() || !S.user) {
      throw new Error('Masuk ulang dulu supaya profil tersimpan.');
    }
    if (!S.user.user_key) {
      var ok = await loadServerProfile();
      if (!ok) throw new Error('Profil server belum siap.');
    }
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    var base = String(sb.url || '').replace(/\/+$/, '');
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var body = Object.assign({
      display_name: String(S.user.name || S.user.username || 'Pembaca').slice(0, 40),
      username: String(S.user.username || S.user.name || 'pembaca').slice(0, 30),
      avatar: publicMedia(S.user.avatar),
      frame: curFrameCls(),
      banner: publicMedia(S.user.banner),
      bio: String(S.user.bio || '').slice(0, 180),
      updated_at: new Date().toISOString()
    }, patch || {});
    var res = await f(base + '/rest/v1/fahmzy_profiles?owner_id=eq.' + encodeURIComponent(window.FZAuth.uid()) + '&select=user_key,display_name,username,avatar,frame,bio,banner', {
      method: 'PATCH',
      headers: profileHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify(body)
    });
    var rows = null;
    try { rows = await res.json(); } catch (e) { rows = null; }
    if (!res.ok || !Array.isArray(rows) || !rows.length) {
      throw new Error('Profil belum tersimpan di server. Coba lagi.');
    }
    applyProfileRow(rows[0]);
    return rows[0];
  }
  async function refreshAdminFlag() {
    if (!S.user || !window.FZAuth || !window.FZAuth.token()) {
      if (S.user) S.user.admin = false;
      return false;
    }
    try {
      var cfg = window.FAHMZY_AUTH_CONFIG || {};
      var sb = cfg.supabase || {};
      var f = window.__FZ_RAW_FETCH__ || window.fetch;
      var res = await f(String(sb.url || '').replace(/\/+$/, '') + '/rest/v1/rpc/fahmzy_is_admin', {
        method: 'POST', headers: profileHeaders(), body: '{}'
      });
      var flag = res.ok ? await res.json() : false;
      S.user.admin = flag === true;
      persistUser(S.user);
      return S.user.admin;
    } catch (e) {
      S.user.admin = false;
      return false;
    }
  }

  function readAuthJson(r) {
    return r.json().catch(function () { return { ok: false, error: 'Server akun tidak merespons dengan benar.' }; });
  }

  var I = {
    search: '<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H6l-3 3v-7a8 8 0 1 1 18-4z"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="1" y1="1" x2="23" y2="23"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.8-4 14.2-4 16 0"/>',
    home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V20"/>',
    mark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    back: '<polyline points="15 18 9 12 15 6"/>',
    sort: '<path d="M8 6v12m0 0l-3-3m3 3l3-3M16 18V6m0 0l-3 3m3-3l3 3"/>',
    prev: '<polyline points="15 18 9 12 15 6"/>',
    next: '<polyline points="9 18 15 12 9 6"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.5"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.5"/>'
  };

  var COMM_ICO = {
    mega: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V20"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    star: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H6l-3 3v-7a8 8 0 1 1 18-4z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    coffee: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>',
    poll: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    scroll: '<rect x="6" y="3" width="12" height="18" rx="2"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/>',
    single: '<rect x="5" y="3" width="14" height="18" rx="2"/>',
    dual: '<rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/>',
    ext: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
    crown: '<path d="M2 18h20l-2-11-5 4-3-7-3 7-5-4-2 11z"/><line x1="4" y1="21" x2="20" y2="21"/>',
    scythe: '<path d="M19 3C11 3 5 8 5 15v6"/><path d="M19 3c-2 4-5 6-10 6"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    up: '<polyline points="18 15 12 9 6 15"/>'
  };
  var WAVE = '<svg class="squiggle" viewBox="0 0 120 10" preserveAspectRatio="none"><path d="M2 6 Q 10 1, 18 6 T 34 6 T 50 6 T 66 6 T 82 6 T 98 6 T 118 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';

  var BADGE_CATS = [
    { id: 'shadow', title: 'Shadow', sub: 'Peringkat Aura sepanjang masa, live.', items: [
      { id: 'sh_monarch', name: 'Shadow Monarch', rar: 'myth', label: 'MYTHICAL', desc: 'Peringkat #1 aura sepanjang masa', ico: 'crown' },
      { id: 'sh_king', name: 'Shadow King', rar: 'myth', label: 'MYTHICAL', desc: 'Peringkat #2-10 aura sepanjang masa', ico: 'zap' },
      { id: 'sh_prince', name: 'Shadow Prince', rar: 'leg', label: 'LEGENDARY', desc: 'Peringkat #11-50 aura sepanjang masa', ico: 'star' },
      { id: 'sh_knight', name: 'Shadow Knight', rar: 'epic', label: 'EPIC', desc: 'Peringkat #51-100 aura sepanjang masa', ico: 'shield' }
    ]},
    { id: 'season', title: 'Trofi musim', sub: 'Permanen. Satu set per musim, sesuai posisi akhir di Leaderboard.', items: [
      { id: 's1_champ', name: 'S1 Champion', rar: 'leg', label: 'LEGENDARY', desc: 'Peringkat #1 di Season 1 (2026)', ico: 'trophy' },
      { id: 's1_van', name: 'S1 Vanguard', rar: 'leg', label: 'LEGENDARY', desc: 'Peringkat #2-10 di Season 1', ico: 'shield' },
      { id: 's1_elite', name: 'S1 Elite', rar: 'epic', label: 'EPIC', desc: 'Peringkat #11-50 di Season 1', ico: 'crown' },
      { id: 's1_cont', name: 'S1 Contender', rar: 'epic', label: 'EPIC', desc: 'Peringkat #51-100 di Season 1', ico: 'star' }
    ]},
    { id: 'reaper', title: 'Reaper', sub: 'Penguasa Aura di satu judul komik.', items: [
      { id: 'rp_kr', name: 'Reaper of Manhwa', rar: 'leg', label: 'LEGENDARY', desc: 'Masuk 5 besar aura di satu judul manhwa', ico: 'scythe' },
      { id: 'rp_jp', name: 'Reaper of Manga', rar: 'leg', label: 'LEGENDARY', desc: 'Masuk 5 besar aura di satu judul manga', ico: 'scythe' },
      { id: 'rp_cn', name: 'Reaper of Manhua', rar: 'leg', label: 'LEGENDARY', desc: 'Masuk 5 besar aura di satu judul manhua', ico: 'scythe' }
    ]},
    { id: 'hunter', title: 'Hunter', sub: 'Naik dari E ke S seiring Aura kamu bertambah.', items: [
      { id: 'h_e', name: 'Hunter E-Rank', rar: 'com', label: 'COMMON', desc: 'Capai 500 aura', txt: 'E', reqAura: 500 },
      { id: 'h_d', name: 'Hunter D-Rank', rar: 'rare', label: 'RARE', desc: 'Capai 2.000 aura', txt: 'D', reqAura: 2000 },
      { id: 'h_c', name: 'Hunter C-Rank', rar: 'rare', label: 'RARE', desc: 'Capai 5.000 aura', txt: 'C', reqAura: 5000 },
      { id: 'h_b', name: 'Hunter B-Rank', rar: 'epic', label: 'EPIC', desc: 'Capai 12.000 aura', txt: 'B', reqAura: 12000 },
      { id: 'h_a', name: 'Hunter A-Rank', rar: 'epic', label: 'EPIC', desc: 'Capai 25.000 aura', txt: 'A', reqAura: 25000 },
      { id: 'h_s', name: 'Hunter S-Rank', rar: 'leg', label: 'LEGENDARY', desc: 'Capai 50.000 aura', txt: 'S', reqAura: 50000 }
    ]},
    { id: 'sage', title: 'Sage', sub: 'Dari aktivitas komentar. Sage V sampai Sage I.', items: [
      { id: 'sg_5', name: 'Sage V', rar: 'com', label: 'COMMON', desc: 'Tulis 10 komentar', txt: 'V' },
      { id: 'sg_4', name: 'Sage IV', rar: 'com', label: 'COMMON', desc: 'Tulis 50 komentar', txt: 'IV' },
      { id: 'sg_3', name: 'Sage III', rar: 'rare', label: 'RARE', desc: 'Tulis 200 komentar', txt: 'III' },
      { id: 'sg_2', name: 'Sage II', rar: 'rare', label: 'RARE', desc: 'Tulis 800 komentar', txt: 'II' },
      { id: 'sg_1', name: 'Sage I', rar: 'epic', label: 'EPIC', desc: 'Tulis 2.500 komentar', txt: 'I' }
    ]},
    { id: 'librarian', title: 'Librarian', sub: 'Dari aktivitas bookmark. Librarian V sampai I.', items: [
      { id: 'lb_5', name: 'Librarian V', rar: 'com', label: 'COMMON', desc: 'Simpan 10 bookmark', txt: 'V', reqBm: 10 },
      { id: 'lb_4', name: 'Librarian IV', rar: 'com', label: 'COMMON', desc: 'Simpan 50 bookmark', txt: 'IV', reqBm: 50 },
      { id: 'lb_3', name: 'Librarian III', rar: 'rare', label: 'RARE', desc: 'Simpan 150 bookmark', txt: 'III', reqBm: 150 },
      { id: 'lb_2', name: 'Librarian II', rar: 'rare', label: 'RARE', desc: 'Simpan 500 bookmark', txt: 'II', reqBm: 500 },
      { id: 'lb_1', name: 'Librarian I', rar: 'rare', label: 'RARE', desc: 'Simpan 1.000 bookmark', txt: 'I', reqBm: 1000 }
    ]},
    { id: 'adventurer', title: 'Adventurer', sub: 'Jumlah series berbeda yang pernah kamu komentari.', items: [
      { id: 'ad_f', name: 'F-Rank Adventurer', rar: 'com', label: 'COMMON', desc: 'Berkomentar di 10 komik berbeda', txt: 'F' },
      { id: 'ad_c', name: 'C-Rank Adventurer', rar: 'com', label: 'COMMON', desc: 'Berkomentar di 50 komik berbeda', txt: 'C' },
      { id: 'ad_b', name: 'B-Rank Adventurer', rar: 'rare', label: 'RARE', desc: 'Berkomentar di 100 komik berbeda', txt: 'B' },
      { id: 'ad_a', name: 'A-Rank Adventurer', rar: 'rare', label: 'RARE', desc: 'Berkomentar di 500 komik berbeda', txt: 'A' },
      { id: 'ad_s', name: 'S-Rank Adventurer', rar: 'epic', label: 'EPIC', desc: 'Berkomentar di 1.000 komik berbeda', txt: 'S' }
    ]},
    { id: 'first', title: 'Pertama kali', sub: 'Pencapaian sekali seumur akun.', items: [
      { id: 'f_awaken', name: 'Awakened', rar: 'com', label: 'COMMON', desc: 'Kirim komentar pertamamu', ico: 'zap', autoUser: true },
      { id: 'f_heard', name: 'Heard', rar: 'com', label: 'COMMON', desc: 'Dapat upvote pertama dari pembaca lain', ico: 'up' },
      { id: 'f_ice', name: 'Ice Breaker', rar: 'com', label: 'COMMON', desc: 'Kirim pesan chat pertamamu', ico: 'chat' }
    ]},
    { id: 'special', title: 'Koleksi & spesial', sub: 'Dari isi pustaka kamu dan momen khusus.', items: [
      { id: 'sp_founder', name: 'Founder', rar: 'leg', label: 'LEGENDARY', desc: 'Anggota pendiri FAHMZY MANGA', ico: 'crown', autoUser: true },
      { id: 'sp_early', name: 'Early Member', rar: 'rare', label: 'RARE', desc: 'Gabung di musim pertama', ico: 'star', autoUser: true },
      { id: 'sp_kr', name: 'Manhwa Enthusiast', rar: 'com', label: 'COMMON', desc: 'Minimal 60% pustaka berisi manhwa', ico: 'book' },
      { id: 'sp_bug', name: 'Bug Hunter', rar: 'com', label: 'COMMON', desc: 'Melaporkan bug yang terkonfirmasi', ico: 'shield' },
      { id: 'sp_jp', name: 'Manga Enthusiast', rar: 'com', label: 'COMMON', desc: 'Koleksi bookmark didominasi manga', ico: 'layers' },
      { id: 'sp_cn', name: 'Manhua Enthusiast', rar: 'com', label: 'COMMON', desc: 'Koleksi bookmark didominasi manhua', ico: 'eye' }
    ]}
  ];

  function ic(k) { return '<svg viewBox="0 0 24 24">' + (I[k] || '') + '</svg>'; }
  function cic(k) { return '<svg viewBox="0 0 24 24">' + (COMM_ICO[k] || '') + '</svg>'; }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pick(o) {
    if (!o || typeof o !== 'object') return '';
    for (var i = 1; i < arguments.length; i++) {
      var k = arguments[i];
      if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
    }
    return '';
  }
  function num(o) {
    var v = pick(o, 'chapter_number', 'no', 'number', 'num', 'ch');
    if (v !== '' && !isNaN(Number(v))) return Number(v);
    var t = String(pick(o, 'label', 'title', 'judul', 'name', 'folder_chapter'));
    var m = t.match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }
  function fj(path) { return fetch('/repo-api/' + path, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function img(u, sCtx, cCtx) {
    if (!u) return '';
    var s = String(u).trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.indexOf('data:') === 0 || s.indexOf('/shngm-img/') === 0) return s;
    var isGh = /\.github\.io$/i.test(location.hostname) || /(?:^|\.)fahmzymanga\.my\.id$/i.test(location.hostname) || location.pathname.indexOf('/Fahmzy-manga') === 0 || location.protocol === 'capacitor:' || location.hostname === 'localhost';
    if (!isGh && s.indexOf('/repo-api/') === 0) return s;
    var rel = s.replace(/^\/repo-api\//, '').replace(/^\/?api\//, '').replace(/^\.\//, '');
    if (sCtx && !/^komik\d*\//i.test(rel) && rel.indexOf('img/') !== 0) {
      var fld = sCtx.folder || sCtx.title || '';
      var _bkImg = String((sCtx && (sCtx.bucket || sCtx.base)) || (window.__fzFolderBucket && window.__fzFolderBucket[String(fld).trim().toLowerCase()]) || 'komik').trim();
      var cp = (cCtx && (cCtx.folder || cCtx.id)) ? (cCtx.folder || cCtx.id) : '';
      if (rel.indexOf('Chapter/') === 0 || rel.indexOf('Label/') === 0) rel = _bkImg + '/' + fld + '/' + rel;
      else if (cp && rel.indexOf(cp + '/') === 0) rel = _bkImg + '/' + fld + '/Chapter/' + rel;
      else if (cp) rel = _bkImg + '/' + fld + '/Chapter/' + cp + '/' + rel;
      else rel = _bkImg + '/' + fld + '/' + rel;
    }
    var encPath = rel.split('/').filter(Boolean).map(encodeURIComponent).join('/');
    if (isGh) {
      return 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/' + encPath;
    }
    return '/repo-api/' + encPath;
  }

  function normCh(c, i) {
    if (typeof c !== 'object' || !c) c = { title: String(c) };
    var n = num(c) != null ? num(c) : (i + 1);
    var folderCp = String(pick(c, 'folder_chapter', 'file') || ('cp' + n));
    var id = String(pick(c, 'chapter_id', 'id', 'slug', 'endpoint') || folderCp);
    return { id: id, folder: folderCp, no: n, title: String(pick(c, 'label', 'title', 'judul', 'name') || ('Chapter ' + n)), date: String(pick(c, 'date', 'rilis', 'released', 'created_at', 'updated_at')), thumb: pick(c, 'thumb', 'thumbnail', 'cover'), pages: Array.isArray(c.pages) ? c.pages : (Array.isArray(c.images) ? c.images : null) };
  }
  function norm(s) {
    var chs = pick(s, 'chapters', 'episodes', 'chapter_list');
    var folder = String(pick(s, 'folder', 'title', 'judul', 'name') || s.title || s.id || '').trim();
    var id = String(pick(s, 'manga_id', 'title_no', 'id', 'slug', 'endpoint') || folder);
    var chArr = Array.isArray(chs) ? chs.map(normCh) : [];
    var totalCh = Number(pick(s, 'total_chapters', 'jumlah_chapter', 'latest_chapter', 'latest_chapter_number') || 0) || chArr.length;
    var reg = String(pick(s, 'country_id', 'country', 'region', 'negara') || '').trim();
    var knd = String(pick(s, 'kind', 'type', 'tipe', 'format') || '').trim();
    if (!knd && reg) { var _ru = reg.toUpperCase(); if (_ru === 'JP') knd = 'Manga'; else if (_ru === 'CN') knd = 'Manhua'; else if (_ru === 'KR') knd = 'Manhwa'; }
    if (!reg && knd) {
      var kl = knd.toLowerCase();
      if (kl.indexOf('manhua') >= 0) reg = 'CN';
      else if (kl.indexOf('manga') >= 0) reg = 'JP';
      else if (kl.indexOf('manhwa') >= 0) reg = 'KR';
    }
    var _out = { id: id, folder: folder, total_chapters: totalCh, isNew: Boolean(s.is_new || s.isNew), title: String(pick(s, 'title', 'judul', 'name') || folder), cover: pick(s, 'cover', 'cover_image_url', 'thumb', 'image', 'poster'), region: reg.toLowerCase(), kind: knd, status: String(pick(s, 'status')), rating: pick(s, 'rating', 'user_rate', 'score'), views: pick(s, 'views', 'view'), marks: pick(s, 'bookmarks', 'bookmark_count'), rank: pick(s, 'rank'), synopsis: String(pick(s, 'synopsis', 'sinopsis', 'description', 'deskripsi')), genres: s.genres || s.genre || [], themes: s.themes || s.tema || [], chapters: chArr }; return _out;
  }
  function markNewReleases(seriesList) {
    var snapKey = 'fahmzy_github_snapshot_v1';
    var prev = null;
    try { prev = JSON.parse(localStorage.getItem(snapKey) || 'null'); } catch (_) {}
    var nextSnap = {};
    var hasPrev = prev && typeof prev === 'object' && Object.keys(prev).length > 0;
    seriesList.forEach(function (s, idx) {
      var k = String(s.id || s.folder || s.title);
      var ch = Number(s.total_chapters || s.chapters.length || 0);
      nextSnap[k] = ch;
      if (hasPrev) {
        if (!(k in prev) || ch > Number(prev[k] || 0)) {
          s.isNew = true;
        }
      } else if (idx < 8) {
        s.isNew = true;
      }
    });
    try { localStorage.setItem(snapKey, JSON.stringify(nextSnap)); } catch (_) {}
  }

  function load() {
    if (S.loaded) return Promise.resolve();
    return fj('index.json').then(function (d) {
      var list = [];
      if (Array.isArray(d)) list = d;
      else if (d) { list = d.series || d.komik || d.items || d.data || []; if (d.profile_image) S.profile = img(d.profile_image); }
      S.series = list.map(norm).filter(function (s) {
        if (!s || !s.title || /shinigami\s*rank/i.test(s.title)) return false;
        if (!s.folder) return false;
        if (!s || !s.id || !s.title || !s.folder) return false;
        var cov = String(s.cover || '');
        // allow all valid covers (434 titles)
        return true;
      });
      try {
        var _ext530 = window.__FAHMZY_CATALOG_ITEMS || window.ALL_SERIES;
        /* FAHMZY_BLOCK_EXT_OVERWRITE_V1 */ if (false && Array.isArray(_ext530) && _ext530.length > S.series.length) {
          S.series = _ext530.map(norm).filter(function (x) { return x && x.title && !/shinigami\s*rank/i.test(x.title); });
        }
      } catch (e) {}
      markNewReleases(S.series);
      S.loaded = true;
      /* strict github api/komik only */
    });
  }
  function detail(s) {
    if (!s || typeof s !== 'object') return Promise.resolve(s);
    if (s._d) return Promise.resolve(s);
    s._d = true;
    var lockedId = s.id;
    var lockedFolder = s.folder;
    var lockedTitle = s.title;
    var fld = encodeURIComponent(lockedFolder || lockedTitle);
    return fj('komik/' + fld + '/kode/info.json').then(function (d) {
      if (d && typeof d === 'object') {
        var n = norm(d);
        var sameSeries = !n.folder || !lockedFolder || String(n.folder).toLowerCase() === String(lockedFolder).toLowerCase();
        if (sameSeries && Array.isArray(s.chapters) && s.chapters.length > 0 && (!Array.isArray(n.chapters) || n.chapters.length === 0)) {
          n.chapters = s.chapters;
        }
        if (sameSeries) {
          if (n.title && String(n.title).toLowerCase().indexOf(String(lockedTitle || '').slice(0, 12).toLowerCase()) >= 0) {
            s.title = n.title;
          }
          ['synopsis', 'kind', 'status', 'rating', 'views', 'marks', 'rank', 'cover'].forEach(function (k) {
            if (n[k]) s[k] = n[k];
          });
          if (!s.region && n.region) s.region = n.region;
          if (!s.kind && n.kind) s.kind = n.kind;
          if (n.chapters && n.chapters.length && (!s.chapters || !s.chapters.length || n.chapters.length >= s.chapters.length)) {
            var prevMap = {};
            (s.chapters || []).forEach(function (oc) {
              var k = String(oc && (oc.folder || oc.id || ('cp' + (oc.no || oc.chapter_number || '')))).toLowerCase();
              if (k) prevMap[k] = oc;
            });
            s.chapters = n.chapters.map(function (nc) {
              var k = String(nc && (nc.folder || nc.id || ('cp' + (nc.no || nc.chapter_number || '')))).toLowerCase();
              var old = prevMap[k];
              if (old && Array.isArray(old.pages) && old.pages.length) {
                nc.pages = old.pages.slice();
              }
              return nc;
            });
          }
          if (n.total_chapters && n.total_chapters > (s.total_chapters || 0)) {
            s.total_chapters = n.total_chapters;
          } else if (s.chapters && s.chapters.length > (s.total_chapters || 0)) {
            s.total_chapters = s.chapters.length;
          }
        }
      }
      s.id = lockedId;
      if (lockedFolder) s.folder = lockedFolder;
      if (!s.chapters) s.chapters = [];
      if (s.total_chapters > 0 && s.chapters.length < s.total_chapters) {
        var existNo = {};
        s.chapters.forEach(function (c) {
          var no = Number(c && (c.no != null ? c.no : c.chapter_number));
          if (no) existNo[no] = true;
        });
        for (var i = 1; i <= s.total_chapters; i++) {
          if (!existNo[i]) {
            s.chapters.push({ id: 'cp' + i, no: i, title: 'Chapter ' + i, date: '', thumb: s.cover, pages: null });
          }
        }
      }
      return s;
    });
  }
  function ordered(s) {
    var a = s.chapters.slice();
    if (a.length && a.every(function (c) { return c.no != null; })) a.sort(function (x, y) { return y.no - x.no; });
    return a;
  }
    function pagesOf(s, c, fallbackCid) {
      var raw = (c && Array.isArray(c.pages) && c.pages.length) ? c.pages : ((c && Array.isArray(c.images)) ? c.images : []);
      var cpath = String((c && (c.path || c.cdn_path)) || '').replace(/^\/+|\/+$/g, '');
      if (raw.length && (cpath || /^https?:\/\//i.test(String(raw[0] || '')))) {
        var resolved = raw.map(function (p) {
          var v = (p && typeof p === 'object') ? (p.url || p.image || p.src || p.file || p.filename || p.id) : p;
          return img(v, s, c);
        }).filter(Boolean);
        c.pages = resolved;
        return Promise.resolve(resolved);
      }

      var isApk = (location.protocol === 'capacitor:' || (location.hostname === 'localhost' && !location.port));
      var isLocal = !isApk && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname);

      function loadFromGithubJson() {
        var fldRaw = String((s && (s.folder || s.title)) || '').trim();
        var cpFolder = String((c && (c.folder || c.folder_chapter)) || '').trim();
        if (!cpFolder) {
          var n = (c && c.no != null) ? c.no : 1;
          cpFolder = 'cp' + String(n).replace(/\./g, '_');
        }
        if (!fldRaw) return Promise.resolve([]);
        var ensureP = (typeof window.__fzEnsureBuckets === 'function') ? window.__fzEnsureBuckets().catch(function () {}) : Promise.resolve();
        return ensureP.then(function () {
          var fKey = fldRaw.toLowerCase();
          var bk = String((s && (s.bucket || s.base)) || (window.__fzFolderBucket && window.__fzFolderBucket[fKey]) || 'komik').trim();
          var kd = String((s && s.kode_dir) || (window.__fzFolderKDir && window.__fzFolderKDir[fKey]) || 'kode').trim();
          var rawUrl = 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/' +
            encodeURIComponent(bk) + '/' + encodeURIComponent(fldRaw) + '/' + kd + '/' + encodeURIComponent(cpFolder) + '.json';
          return fetch(rawUrl).then(function (r) { return r.ok ? r.json() : null; });
        })
          .then(function (d) {
            if (!d || typeof d !== 'object') return [];
            var arr = Array.isArray(d) ? d : (d.pages || d.images || d.data || []);
            var out = (arr || []).map(function (p) {
              var v = (p && typeof p === 'object') ? (p.url || p.image || p.src || p.file || p.filename || p.id) : p;
              return img(v, s, Object.assign({}, c, { folder: cpFolder }));
            }).filter(Boolean);
            if (out.length) c.pages = out;
            return out;
          })
          .catch(function () { return []; });
      }

      function loadFromShinigami() {
        var __fzUuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        var __fzSerRe = /\/series\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
        var _isLocDev = window.__fzIsLocalDevProxy();
        var bases = _isLocDev
          ? ['/shngm-api', 'https://api.shinigami.io/v1', 'https://api-dev.shinigami.io/v1']
          : (typeof window.__fzShiniFetch === 'function'
              ? ['https://api.shinigami.io/v1']
              : ['https://api.shinigami.io/v1', 'https://api-dev.shinigami.io/v1']);

        function shiniReq(subPath) {
          if (!_isLocDev && typeof window.__fzShiniFetch === 'function') {
            return window.__fzShiniFetch('https://api.shinigami.io/v1', subPath)
              .then(function (r) { if (!r || !r.ok) throw new Error('HTTP'); return r.json(); });
          }
          function step(i) {
            if (i >= bases.length) return Promise.reject(new Error('shini_fail'));
            return fetch(bases[i] + subPath)
              .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
              .catch(function () { return step(i + 1); });
          }
          return step(0);
        }

        function findCidFromList(mUuid, numVal, cpStr) {
          if (!mUuid || !__fzUuidRe.test(mUuid)) return Promise.resolve('');
          var sortOrder = (!isNaN(numVal) && numVal <= 100) ? 'asc' : 'desc';
          function scan(pg) {
            if (pg > 15) return Promise.resolve('');
            var sp = '/chapter/' + encodeURIComponent(mUuid) + '/list?page=' + pg + '&page_size=100&sort_by=chapter_number&sort_order=' + sortOrder;
            return shiniReq(sp).then(function (res) {
              var arr = (res && Array.isArray(res.data)) ? res.data : [];
              if (!arr.length) return '';
              var hit = arr.find(function (x) {
                if (!x) return false;
                var xid = String(x.chapter_id || x.id || '');
                var xn = x.chapter_number != null ? Number(x.chapter_number) : NaN;
                return (cpStr && xid === cpStr) || (!isNaN(numVal) && !isNaN(xn) && xn === numVal);
              });
              if (hit && __fzUuidRe.test(String(hit.chapter_id || hit.id || ''))) {
                return String(hit.chapter_id || hit.id);
              }
              var tp = (res && res.meta && res.meta.total_page != null) ? Number(res.meta.total_page) : 0;
              if ((tp && pg >= tp) || arr.length < 100) return '';
              return scan(pg + 1);
            }).catch(function () { return ''; });
          }
          return scan(1);
        }

        function extractSeriesId(obj) {
          if (!obj) return '';
          var m1 = String(obj.manga_id || obj.mangaId || '').trim();
          if (__fzUuidRe.test(m1)) return m1;
          var u1 = String(obj.source_url || obj.url || '');
          var ms = u1.match(__fzSerRe);
          return ms ? ms[1] : '';
        }

        var cid = (c && (c.chapter_id || (/^[0-9a-f-]{16,}$/i.test(String(c.id || '')) ? c.id : ''))) || (/^[0-9a-f-]{16,}$/i.test(String(fallbackCid || '')) ? String(fallbackCid) : '');

        function tryBase(idx) {
          if (idx >= bases.length) return Promise.resolve([]);
          return (window.__fzShiniFetch || function (b, p) { return fetch(b + p); })(bases[idx], '/chapter/detail/' + encodeURIComponent(String(cid)))
            .then(function (r) { if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0)); return r.json(); })
            .then(function (res) {
              var d = (res && res.data) ? res.data : (res || {});
              var ch = (d && d.chapter && typeof d.chapter === 'object') ? d.chapter : d;
              var base = String(d.base_url || ch.base_url || 'https://cdn.shinigami.gg').replace(/\/+$/, '');
              var pth = String(ch.path || '').replace(/^\/+|\/+$/g, '');
              var list = (ch.data && ch.data.length) ? ch.data : ((ch.images && ch.images.length) ? ch.images : raw);
              c.base_url = base;
              c.path = pth;
              var out = (list || []).map(function (fn) {
                var fstr = String((fn && typeof fn === 'object') ? (fn.url || fn.image || fn.src || fn.file || fn.filename || '') : (fn || '')).trim();
                if (!fstr) return '';
                var fullU = /^https?:\/\//i.test(fstr) ? fstr : (pth ? (base + '/' + pth + '/' + encodeURIComponent(fstr.replace(/^\/+/, ''))) : (base + '/' + encodeURIComponent(fstr.replace(/^\/+/, ''))));
                if (!fullU || /page-\d+-999-|page-0001-000-|\.gif(\?|$)/i.test(fullU)) return '';
                return _isLocDev ? ('/shngm-img/' + encodeURIComponent(fullU)) : fullU;
              }).filter(Boolean);
              if (!out.length) return tryBase(idx + 1);
              c.pages = out;
              return out;
            })
            .catch(function () { return tryBase(idx + 1); });
        }

        if (cid) return tryBase(0);

        var _num = (c && c.no != null) ? Number(c.no) : NaN;
        var _cp = String((c && (c.folder || c.id)) || '').trim();
        var _mUuid = extractSeriesId(s) || extractSeriesId(c);

        function tryListFallback(mId) {
          if (!mId) return Promise.resolve([]);
          return findCidFromList(mId, _num, _cp).then(function (rcid) {
            if (rcid) {
              c.chapter_id = rcid;
              cid = rcid;
              return tryBase(0);
            }
            return [];
          });
        }

        if (s && (s.folder || s.title)) {
          var _f = String(s.folder || s.title).trim();
          var _fk = _f.toLowerCase();
          var _bkHint = String((s.bucket || s.base) || (window.__fzFolderBucket && window.__fzFolderBucket[_fk]) || '').trim();
          var _bks = [];
          [_bkHint].concat(Array.isArray(window.__fzBuckets) ? window.__fzBuckets : [], ['komik', 'Komik1', 'komik2', 'komik3', 'komik4']).forEach(function (b) {
            if (b && _bks.indexOf(b) === -1) _bks.push(b);
          });
          var _kdHint = String(s.kode_dir || (window.__fzFolderKDir && window.__fzFolderKDir[_fk]) || '').trim();
          var _kds = _kdHint === 'kode' ? ['kode', 'Kode'] : ['Kode', 'kode'];
          var _tries = [];
          for (var bi = 0; bi < _bks.length; bi++) {
            for (var ki = 0; ki < _kds.length; ki++) {
              _tries.push('https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/' + encodeURIComponent(_bks[bi]) + '/' + encodeURIComponent(_f) + '/' + _kds[ki] + '/info.json');
            }
          }
          function tryInfo(ti) {
            if (ti >= _tries.length) return tryListFallback(_mUuid);
            return fetch(_tries[ti])
              .then(function (r) { return r.ok ? r.json() : null; })
              .catch(function () { return null; })
              .then(function (inf) {
                if (!inf || typeof inf !== 'object') return tryInfo(ti + 1);
                if (!_mUuid) _mUuid = extractSeriesId(inf);
                var arr = Array.isArray(inf.chapters) ? inf.chapters : [];
                var hit = arr.find(function (x) {
                  var xn = x && (x.chapter_number != null ? Number(x.chapter_number) : (x.number != null ? Number(x.number) : NaN));
                  var xf = String((x && (x.folder || x.folder_chapter || '')) || '').trim();
                  return (_cp && xf === _cp) || (!isNaN(_num) && !isNaN(xn) && xn === _num);
                });
                if (!hit && arr.length) {
                  if (!isNaN(_num)) {
                    hit = arr.find(function (x) {
                      var xn = x && (x.chapter_number != null ? Number(x.chapter_number) : (x.number != null ? Number(x.number) : NaN));
                      return !isNaN(xn) && Math.floor(xn) === Math.floor(_num);
                    }) || null;
                  }
                  if (!hit && (_num === 1 || _cp === 'cp1')) hit = arr[0];
                }
                var rcid = hit && (hit.chapter_id || hit.id);
                if (rcid && /^[0-9a-f-]{16,}$/i.test(String(rcid))) {
                  c.chapter_id = String(rcid);
                  cid = String(rcid);
                  return tryBase(0);
                }
                if (/komiknesia|webtoon_id/i.test(String(inf.source || '')) && !_mUuid) return [];
                return tryListFallback(_mUuid);
              });
          }
          return tryInfo(0);
        }

        return tryListFallback(_mUuid);
      }

            function loadFromPagesCache() {
        var fldRaw = String((s && (s.folder || s.title)) || '').trim();
        if (!fldRaw) return Promise.resolve([]);
        var ensureP = (typeof window.__fzEnsureBuckets === 'function') ? window.__fzEnsureBuckets().catch(function () {}) : Promise.resolve();
        return ensureP.then(function () {
          var rawRoot = 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/';
          var fKey = fldRaw.toLowerCase();
          var bkHint = String((s && (s.bucket || s.base)) || (window.__fzFolderBucket && window.__fzFolderBucket[fKey]) || '').trim();
          var bks = [];
          [bkHint].concat(Array.isArray(window.__fzBuckets) ? window.__fzBuckets : [], ['komik', 'Komik1', 'komik2', 'komik3', 'komik4']).forEach(function (b) {
            if (b && bks.indexOf(b) === -1) bks.push(b);
          });
          var kdHint = String((s && s.kode_dir) || (window.__fzFolderKDir && window.__fzFolderKDir[fKey]) || '').trim();
          var kds = kdHint === 'Kode' ? ['Kode', 'kode'] : ['kode', 'Kode'];
          var encF = encodeURIComponent(fldRaw);
          var nVal = (c && c.no != null) ? Number(c.no) : NaN;
          var cands = [c && c.chapter_url, c && c.id, c && c.chapter_id, fallbackCid, c && c.folder, !isNaN(nVal) ? String(nVal) : '', !isNaN(nVal) ? ('cp' + String(nVal).replace(/\./g, '_')) : '', !isNaN(nVal) ? ('cp' + String(nVal)) : ''].filter(Boolean).map(String);
          var tries = [];
          if (s && s.pages_cache_url) tries.push(String(s.pages_cache_url));
          for (var bi0 = 0; bi0 < bks.length; bi0++) {
            tries.push(rawRoot + encodeURIComponent(bks[bi0]) + '/' + encF + '/pages_cache.json');
          }
          for (var bi = 0; bi < bks.length; bi++) {
            for (var ki = 0; ki < kds.length; ki++) {
              tries.push(rawRoot + encodeURIComponent(bks[bi]) + '/' + encF + '/' + kds[ki] + '/pages_cache.json');
            }
          }
          tries = Array.from(new Set(tries.filter(Boolean)));
          function nextTry(i) {
            if (i >= tries.length) return Promise.resolve([]);
            return __fzFetchCacheFast(tries[i], 2500).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }).then(function (pc) {
              if (!pc || typeof pc !== 'object') return nextTry(i + 1);
              var arr = null;
              for (var ci = 0; ci < cands.length; ci++) {
                if (Array.isArray(pc[cands[ci]]) && pc[cands[ci]].length) { arr = pc[cands[ci]]; break; }
              }
              if (!arr && pc && Array.isArray(pc.chapters)) {
                var _ch1 = pc.chapters.find(function (it) {
                  if (!it || typeof it !== 'object') return false;
                  var cv = it.chapter != null ? it.chapter : (it.no != null ? it.no : it.number);
                  var cm = cv != null ? String(cv).match(/(\d+(?:\.\d+)?)/) : null;
                  if (!isNaN(nVal) && cm && Number(cm[1]) === nVal) return true;
                  return typeof cands !== 'undefined' && Array.isArray(cands)
                    && cands.indexOf(String(it.chapter_url || it.id || it.slug || '')) !== -1;
                });
                if (_ch1) {
                  var _im1 = Array.isArray(_ch1.images) ? _ch1.images
                    : (Array.isArray(_ch1.pages) ? _ch1.pages : []);
                  if (_im1.length) arr = _im1;
                }
              }
              if (!arr && !isNaN(nVal)) {
                var mk = Object.keys(pc).find(function (k) {
                  var m = k.match(/(?:chapter|ch|cp)[-_\s]*(\d+(?:[._]\d+)?)(?:\D|$)/i);
                  return m && Number(m[1].replace('_', '.')) === nVal;
                });
                if (mk && Array.isArray(pc[mk]) && pc[mk].length) arr = pc[mk];
              }
              if (!arr || !arr.length) return nextTry(i + 1);
              var out = arr.map(function (p) {
                var v = (p && typeof p === 'object') ? (p.url || p.image || p.src || p.file || p.filename || '') : p;
                v = String(v || '').trim();
                if (!v) return '';
                if (/^https?:\/\//i.test(v)) return v;
                var rel = v.replace(/^\/+/, '');
                if (rel.indexOf('api/') !== 0) rel = 'api/' + rel;
                return 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/' + rel.split('/').filter(Boolean).map(encodeURIComponent).join('/');
              }).filter(Boolean);
              if (out.length) c.pages = out;
              return out;
            });
          }
          return nextTry(0);
        });
      }

      return loadFromGithubJson().then(function (ghPages) {
        if (ghPages && ghPages.length) return ghPages;
        return loadFromShinigami();
      }).then(function (shPages) {
        if (shPages && shPages.length) return shPages;
        return loadFromPagesCache();
      });
    }

  function userAura() { return S.user ? Number(S.user.aura || 120) : 0; }
  function addAura(pts) { if (!S.user) return; S.user.aura = Number(S.user.aura || 120) + pts; store.set('fm_user', S.user); }
  function isBadgeUnlocked(b) {
    if (!S.user) return false;
    var au = userAura(), bm = store.get('fm_bm', []).length;
    if (b.autoUser) return true;
    if (b.reqAura && au >= b.reqAura) return true;
    if (b.reqBm && bm >= b.reqBm) return true;
    return false;
  }
  function userMiniBadges() {
    if (!S.user || !window.FZBadges) return '';
    var uid = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
    return window.FZBadges.inline(window.FZBadges.forOwner(uid));
  }
  function curAvatarUrl() { return (S.user && S.user.avatar) ? S.user.avatar : (S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg=='); }
  function curFrameCls() {
    var fr = S.user && S.user.frame ? String(S.user.frame) : 'fr-none';
    if (!fr || fr === 'none' || fr === 'fr-none') return 'fr-none';
    return fr;
  }
  window.FZ_FRAMES = FRAMES;
  function renderNameFrameChip(frameCls) {
    if (!frameCls || frameCls === 'fr-none') return '';
    var fObj = FRAMES.filter(function (x) { return x.id === frameCls; })[0];
    if (!fObj) return '';
    var rawUrl = fObj.image || fObj.thumb || '';
    if (!rawUrl) return '';
    return '<span title="' + esc(fObj.name) + '" style="display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;margin-left:5px;width:24px;height:24px;flex-shrink:0">' +
      '<img src="' + esc(rawUrl) + '" style="width:24px;height:24px;object-fit:contain;display:block" alt="' + esc(fObj.name) + '">' +
      '</span>';
  }

  function renderAvaWithFrame(url, frameCls, sizePx, useThumb) {
    var sz = sizePx || 58;
    var overlayHtml = '';
    if (frameCls && frameCls !== 'fr-none') {
      var fObj = FRAMES.filter(function (x) { return x.id === frameCls; })[0];
      var rawUrl = fObj ? (useThumb ? (fObj.thumb || fObj.image || '') : (fObj.image || fObj.thumb || '')) : '';
      if (rawUrl) {
        overlayHtml = '<img class="ava-border-img" src="' + esc(rawUrl) + '" ' +
      'style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:124%;height:124%;aspect-ratio:1/1;z-index:5" ' +
          'alt="">';
      } else if (CUTE_SVGS[frameCls]) {
        overlayHtml = '<span class="ava-border-img" style="position:absolute;inset:0;pointer-events:none;z-index:5">' + CUTE_SVGS[frameCls] + '</span>';
      }
    }
    return '<span class="ava-stage" style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:' + sz + 'px;height:' + sz + 'px;min-width:' + sz + 'px;max-width:' + sz + 'px;aspect-ratio:1/1;border-radius:50%;border:0;outline:none;background:transparent;box-shadow:none;filter:none;overflow:visible;flex-shrink:0">' +
      '<img class="ava-photo" src="' + esc(url) + '" style="width:calc(' + sz + 'px * 1.12);height:calc(' + sz + 'px * 1.12);border-radius:50%;border:0;object-fit:cover;display:block;position:relative;z-index:1" alt="">' +
      overlayHtml + '</span>';
  }

  function accountMenu() {
    if (!S.acctOpen) return '';
    function item(act, label, icon, extra) {
      return '<button type="button" class="fz-acct-item' + (extra || '') + '" role="menuitem" data-act="' + act + '">' + icon + '<span>' + label + '</span></button>';
    }
    var body = '';
    if (!S.user) {
      body = item('show-auth', 'Masuk / Daftar', ic('user'));
    } else {
      body = item('go-akun', 'Profil', ic('user')) +
        item('acct-chat', 'Chat', ic('chat')) +
        item('notif', 'Notifikasi', ic('bell')) +
        item('go-akun', 'Pengaturan', ic('sliders')) +
        item('go-lb', 'Leaderboard', cic('trophy')) +
        item('go-badge', 'Aura &amp; Badge', cic('crown')) +
        item('go-panduan', 'Panduan', cic('help')) +
        item('otp-logout', 'Keluar', '<svg viewBox="0 0 24 24"><path d="M10 17l-1 0-4 0 0-10 4 0 1 0"/><path d="M14 12H4"/><path d="M16 8l4 4-4 4"/></svg>', ' out');
    }
    return '<div class="fz-acct" id="fzAcctMenu" role="menu">' + body + '</div>';
  }

  function topBar() {
    var avaUrl = curAvatarUrl();
    var frCls = curFrameCls();
    return '<div class="top"><a class="brand" href="/" data-go="/"><div class="brand-txt"><b>FAHMZY</b>' + WAVE + '</div></a>' +
      '<div class="acts">' +
      '<button class="ib" data-act="search" aria-label="Cari">' + ic('search') + '</button>' +
      '<button class="ib alt" data-act="nav" data-v="komunitas" aria-label="Komunitas">' + ic('chat') + '<i class="dot"></i></button>' +
      '<button class="ib" data-act="notif" aria-label="Notifikasi">' + ic('bell') + '<i class="dot"></i></button>' +
      (S.user
        ? '<button class="ib-ava" style="width:36px;height:36px;padding:0;border-radius:50%;border:0;background:transparent;box-shadow:none;overflow:visible;display:inline-flex;align-items:center;justify-content:center" data-act="acct-menu" aria-label="Menu akun" aria-expanded="' + (S.acctOpen ? 'true' : 'false') + '">' + renderAvaWithFrame(avaUrl, frCls, 36) + '</button>'
        : '<button class="ib" data-act="acct-menu" aria-label="Menu akun" aria-expanded="' + (S.acctOpen ? 'true' : 'false') + '">' + ic('user') + '</button>') +
      '</div>' + accountMenu() + '</div>' +
      '';
  }

  function bottomNav() {
    var t = [['home', 'Home', 'home'], ['komik', 'Komik', 'book'], ['pustaka', 'Pustaka', 'mark'], ['komunitas', 'Komunitas', 'chat'], ['profil', 'Profil', 'user']];
    return '<div class="nav">' + t.map(function (x) {
      var on = S.nav === x[0];
      return '<button class="nv ' + (on ? 'on' : '') + '" data-act="nav" data-v="' + x[0] + '">' + ic(x[2]) + '<span>' + x[1] + '</span>' + (on ? '<i></i>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function pageNotFound() {
    return topBar() + '<div class="wrap page-anim fz-404-main">' +
      '<svg width="148" height="108" viewBox="0 0 148 108" fill="none" aria-hidden="true">' +
      '<path d="M18 22c16-8 34-8 50 0v68c-16-8-34-8-50 0V22z" stroke="#f2efe8" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M80 22c16-8 34-8 50 0v68c-16-8-34-8-50 0V22z" stroke="#64d8cb" stroke-width="2.2" stroke-dasharray="5 5" stroke-linejoin="round"/>' +
      '<path d="M74 18v74" stroke="#f2efe8" stroke-width="2"/>' +
      '<text x="105" y="64" text-anchor="middle" fill="#64d8cb" font-family="Caveat, cursive" font-size="36">?</text></svg>' +
      '<div class="fz-404-line"></div>' +
      '<h1>Halaman tidak ditemukan</h1>' +
      '<p>Halaman yang kamu cari nggak ada atau udah dipindahin.</p>' +
      '<a class="fz-404-btn" href="/" data-go="/">Kembali ke Beranda</a></div>' +
      footerBlock() + '</div>' + bottomNav();
  }

  function footerBlock() {
    return '<div class="prof-footer">' +
      '<div class="pf-brand"><img src="' + esc(S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==') + '" alt="">' +
      '<div><b>FAHMZY MANGA</b>' + WAVE + '</div></div>' +
      '<p class="pf-desc">Baca manga, manhwa, dan manhua terbaru. Simpan bacaan di Pustaka dan ngobrol bareng di Komunitas.</p>' +
      '<div class="pf-cols">' +
      '<div class="pf-col"><h4>Akun</h4>' +
      '<button class="pf-link" data-act="go-settings">Pengaturan</button>' +
      '<button class="pf-link" data-act="go-lb">Leaderboard</button></div>' +
      '<div class="pf-col"><h4>Bantuan</h4>' +
      '<button class="pf-link" data-act="go-badge">Aura &amp; Badge</button>' +
      '<button class="pf-link" data-act="go-panduan">Panduan</button>' +
      '<a class="pf-link" href="/privasi" data-go="/privasi">Kebijakan Privasi</a>' +
      '<a class="pf-link" href="/lisensi" data-go="/lisensi">Lisensi</a>' +
      '<a class="pf-link" href="/lencana" data-go="/lencana">Lencana</a></div></div>' +
      '<a class="pf-social" href="https://www.tiktok.com/@fahmzy2" rel="me noopener" target="_blank" aria-label="FAHMZY Manga di TikTok">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4c.4 2.4 1.8 4.2 4.2 4.6v2.5c-1.5 0-2.9-.5-4.2-1.3v6.1c0 3.2-2.5 5.6-5.6 5.6S2.8 19.1 2.8 16s2.5-5.6 5.6-5.6c.3 0 .7 0 1 .1v2.7c-.3-.1-.7-.2-1-.2-1.6 0-2.9 1.3-2.9 2.9s1.3 2.9 2.9 2.9 2.9-1.3 2.9-2.9V4H14z"/></svg>' +
      '<span>TikTok</span></a>' +
      '<div class="pf-copy">&copy; 2026 FAHMZY Manga. Semua hak dilindungi. Dilarang menyalin kode, desain, atau aset tanpa izin tertulis.</div></div>';
  }

  function cover(s) { return s.cover ? '<img src="' + esc(window.__fzThumb(img(s.cover, s), 320)) + '" loading="lazy" decoding="async" alt="">' : ''; }
  function flagCode(s) {
    var r = (s.region || '').toLowerCase().trim();
    var k = (s.kind || '').toLowerCase().trim();
    if (r.indexOf('indo') >= 0 || r === 'id') return 'ID';
    if (r.indexOf('jepang') >= 0 || r.indexOf('japan') >= 0 || r === 'jp' || r === 'ja' || k.indexOf('manga') >= 0) return 'JP';
    if (r.indexOf('china') >= 0 || r === 'cn' || r === 'zh' || r === 'tw' || r === 'hk' || k.indexOf('manhua') >= 0) return 'CN';
    return 'KR';
  }
  function hydrateMissingSeries() { return;
    var missing = (S.series || []).filter(function (s) { return !s._hydrated && (!s.total_chapters || !s.region); });
    if (!missing.length) return;
    var idx = 0;
    var changed = false;
    function next() {
      if (idx >= missing.length) {
        if (changed && typeof render === 'function') { try { render(); } catch (_) {} }
        return;
      }
      var s = missing[idx++];
      s._hydrated = true;
      var fld = encodeURIComponent(s.folder || s.title);
      fj('komik/' + fld + '/kode/info.json').then(function (d) {
        if (d && typeof d === 'object') {
          var n = norm(d);
          if (n.total_chapters && !s.total_chapters) { s.total_chapters = n.total_chapters; changed = true; }
          if (n.chapters.length && !s.chapters.length) { s.chapters = n.chapters; changed = true; }
          if (n.region && !s.region) { s.region = n.region; changed = true; }
          if (n.kind && !s.kind) { s.kind = n.kind; changed = true; }
          if (n.cover && !s.cover) { s.cover = n.cover; changed = true; }
        }
      }).catch(function () {}).finally(function () {
        if (idx % 6 === 0 && changed && typeof render === 'function') { try { render(); } catch (_) {} }
        next();
      });
    }
    for (var w = 0; w < 4; w++) next();
  }
  
  function fahmzyOriginBadge(s){
    var raw = String((s && (s.country || s.lang || s.type || s.format || s.origin)) || '').toUpperCase();
    if(raw.indexOf('CN') !== -1 || raw.indexOf('MANHUA') !== -1) return '<span class="badge-lang">CN</span>';
    if(raw.indexOf('KR') !== -1 || raw.indexOf('MANHWA') !== -1) return '<span class="badge-lang">KR</span>';
    if(raw.indexOf('JP') !== -1 || raw.indexOf('MANGA') !== -1) return '<span class="badge-lang">JP</span>';
    return '';
  }




/* === FAHMZY CLEAN DIRECT RENDER (NO BLINK, LOCAL ONLY) === */
var FZ_UI = {
  openFilter: false,
  sort: 'update',
  type: 'Semua',
  status: 'Semua',
  format: 'Semua',
  minCh: 0,
  openSort: false,
  f: { type: 'Semua', format: 'Semua', status: 'Semua', minCh: 0, minRate: 0, genres: [], themes: [] },
  pStatus: 'Semua',
  pSort: 'rilis'
};

function fzChTotal(s) {
  if (!s) return 0;
  if (Array.isArray(s.chapters) && s.chapters.length) return s.chapters.length;
  var n = parseInt(s.chapters_count || s.chapter_count || s.total_ch || s.total_chapters || s.jumlah_chapter || s.ch_count || 0, 10);
  return isNaN(n) ? 0 : n;
}

function fzChLabel(s) {
  var tot = fzChTotal(s);
  var lat = (s && (s.latest_chapter || s.last_chapter || s.ch || s.chapter)) || '';
  if (!lat && tot > 0) lat = 'Chapter ' + tot;
  if (!lat) lat = 'Chapter 1';
  return tot > 0 ? (lat + ' · ' + tot + ' cp') : lat;
}

function fzDescText(s) {
  var d = (s && (s.description || s.desc || s.sinopsis || s.synopsis || s.summary || s.sub)) || '';
  if (d && String(d).trim()) return String(d).trim();
  var t = (s && (s.title || s.name || s.folder)) || 'Komik';
  return 'Baca ' + t + ' dengan update chapter terbaru di FAHMZY.';
}

function fzCoverUrl(s) {
  var raw = (s && (s.cover || s.thumb || s.thumbnail || s.image || s.poster || s.img)) || '';
  if (!raw) return '';
  if (typeof img === 'function') {
    try { return window.__fzThumb(img(raw), 320); } catch (e) {}
  }
  return raw;
}


function fzOpenSeriesItem(s) {
  if (!s) return;
  var slug = s.id || s.slug || s.folder || '';
  if (typeof openSeries === 'function') {
    try { openSeries(s); return; } catch (e) {}
  }
  if (typeof go === 'function' && slug) {
    try { go('/series/' + encodeURIComponent(slug)); return; } catch (e) {}
  }
  if (slug) {
    window.location.href = '/series/' + encodeURIComponent(slug);
  }
}

function fzLeftCard(s, i) {
  var rawTitle = (s && (s.title || s.name || s.folder)) || ('Komik #' + (i + 1));
  var title = esc(String(rawTitle).replace(/^\d+\.\s+/, '').trim() || rawTitle);
  var chInfo = esc(fzChLabel(s));
  var desc = esc(fzDescText(s));
  var cov = fzCoverUrl(s);
  var sid = encodeURIComponent((s && (s.id || s.folder || s.slug)) || i);
  var orig = String((s && (s.country || s.lang || s.type || s.format || s.origin)) || '').toUpperCase();
  var badge = '';
  if (orig.indexOf('CN') !== -1 || orig.indexOf('MANHUA') !== -1) badge = '<span class="fz-badge">CN</span>';
  else if (orig.indexOf('KR') !== -1 || orig.indexOf('MANHWA') !== -1) badge = '<span class="fz-badge">KR</span>';
  else if (orig.indexOf('JP') !== -1 || orig.indexOf('MANGA') !== -1) badge = '<span class="fz-badge">JP</span>';

  return '<a class="fz-card" href="/series/' + sid + '" data-go="/series/' + sid + '">'
    + '<div class="fz-img-box">'
    + (cov ? '<img class="fz-img" loading="lazy" decoding="async" src="' + esc(cov) + '" alt="' + title + '">' : '')
    + badge
    + '</div>'
    + '<div class="fz-body">'
    + '<div class="fz-title">' + (i + 1) + '. ' + title + '</div>'
    + '<div class="fz-chline">' + chInfo + '</div>'
    + '<div class="fz-desc">' + desc + '</div>'
    + '</div></a>';
}


/* ===== Daftar komik: batas 30 + tombol "Muat lainnya" ===== */
var FZ_PAGE = 30;
(function () {
  var btnHtml = '<div class="fz-more-wrap"><button type="button" class="fz-load-more" id="fzLoadMoreBtn">Muat lainnya</button></div>';

  function loadNextBatch() {
    var sen = document.getElementById('fzMoreSentinel');
    var list = window.__fzKomikList;
    if (!sen || !Array.isArray(list)) return;
    var shown = window.__fzKomikShown || 0;
    var end = Math.min(list.length, shown + FZ_PAGE);
    var html = '';
    for (var i = shown; i < end; i++) html += fzLeftCard(list[i], i);
    var box = sen.previousElementSibling;
    if (box) box.insertAdjacentHTML('beforeend', html);
    window.__fzKomikShown = end; var sw0 = document.getElementById('fzShownWrap'); if (sw0) sw0.textContent = end + '/' + list.length + ' tampil';
    if (end >= list.length) {
      sen.remove();
    } else {
      syncMoreBtn();
    }
  }

  function syncMoreBtn() {
    var sen = document.getElementById('fzMoreSentinel');
    var list = window.__fzKomikList;
    if (!sen) return;
    if (!Array.isArray(list)) { sen.innerHTML = ''; return; }
    var shown = window.__fzKomikShown || 0;
    var sw1 = document.getElementById('fzShownWrap'); if (sw1) sw1.textContent = shown + '/' + list.length + ' tampil';
    if (shown >= list.length) { sen.remove(); return; }
    var btn = document.getElementById('fzLoadMoreBtn');
    if (!btn) {
      sen.innerHTML = btnHtml;
      btn = document.getElementById('fzLoadMoreBtn');
      if (btn) btn.onclick = loadNextBatch;
    }
    var rem = list.length - shown;
    if (btn) {
      btn.textContent = 'Muat lainnya';
      btn.setAttribute('aria-label', 'Muat lainnya (' + rem + ' judul tersisa)');
    }
  }

  window.fzLoadMoreKomik = loadNextBatch;
  window.fzSyncMoreBtn = syncMoreBtn;

  function watch() {
    syncMoreBtn();
    if (typeof MutationObserver === 'function' && document.documentElement) {
      var mo = new MutationObserver(function () {
        var sen = document.getElementById('fzMoreSentinel');
        if (sen && !document.getElementById('fzLoadMoreBtn')) syncMoreBtn();
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
  window.addEventListener('resize', syncMoreBtn);
})();

  function filtered() {
    var l = S.series.slice();
    var q = S.q.trim().toLowerCase();
    if (q) l = l.filter(function (s) { return String(s.title || "").toLowerCase().indexOf(q) >= 0; });
    var sortMode = (typeof FZ_UI !== "undefined" && FZ_UI.sort) ? FZ_UI.sort : "update";
    l.sort(function (a, b) {
      if (sortMode === "az") {
        var sa = String(a.title || "").replace(/^[^a-zA-Z0-9]+/, "").trim().toLowerCase();
        var sb = String(b.title || "").replace(/^[^a-zA-Z0-9]+/, "").trim().toLowerCase();
        if (sa < sb) return -1;
        if (sa > sb) return 1;
        return 0;
      }
      if (sortMode === "pop") {
        var ca = parseInt(a.total_chapters || a.total_chapter || a.latest_chapter || 0, 10) || 0;
        var cb = parseInt(b.total_chapters || b.total_chapter || b.latest_chapter || 0, 10) || 0;
        var ra = parseFloat(a.rating || 0) || 0;
        var rb = parseFloat(b.rating || 0) || 0;
        if (cb !== ca) return cb - ca;
        return rb - ra;
      }
      if (sortMode === "new") {
        var ca = parseInt(a.total_chapters || a.total_chapter || 0, 10) || 0;
        var cb = parseInt(b.total_chapters || b.total_chapter || 0, 10) || 0;
        return ca - cb;
      }
      var ta = Date.parse(a.updated_at || a.updated || a.added_at || a.created_at || "") || 0;
      var tb = Date.parse(b.updated_at || b.updated || b.added_at || b.created_at || "") || 0;
      if (tb !== ta) return tb - ta;
      return (parseInt(b.latest_chapter || b.total_chapters || 0, 10) || 0) - (parseInt(a.latest_chapter || a.total_chapters || 0, 10) || 0);
    });
    return l;
  }

function fzRenderKomikFilterBar(count) {
  var genres = ['Action','Adventure','Comedy','Drama','Fantasy','Martial Arts','Murim','Romance','School Life','Sci-Fi','Thriller','Isekai','System','Tower'];
  if (FZ_UI.qGenre) {
    genres = genres.filter(function(g){ return g.toLowerCase().indexOf(FZ_UI.qGenre.toLowerCase()) !== -1; });
  }
  var shownG = FZ_UI.moreGen ? genres : genres.slice(0, 8);
  var h = '<div class="fz-bar">'
    + '<button type="button" class="fz-btn ' + (FZ_UI.openFilter ? 'on' : '') + '" id="fzToggleF">Filter</button>'
    + '<select class="fz-sel" id="fzSortS">'
    + '<option value="update"' + (FZ_UI.sort==='update'?' selected':'') + '>Update terbaru</option>'
    + '<option value="new"' + (FZ_UI.sort==='new'?' selected':'') + '>Seri terbaru</option>'
    + '<option value="pop"' + (FZ_UI.sort==='pop'?' selected':'') + '>Paling populer</option>'
    + '<option value="az"' + (FZ_UI.sort==='az'?' selected':'') + '>A - Z</option>'
    + '</select>'
    + '<span id="fzShownWrap" style="margin-left:auto;font-size:13px;font-style:italic;color:#5ce6d0">' + Math.min(count, typeof FZ_PAGE === 'number' ? FZ_PAGE : 30) + '/' + count + ' tampil</span>'
    + '</div>';

  if (FZ_UI.openFilter) {
    h += '<div class="fz-sheet">'
      + '<div class="fz-sheet-top"><span class="fz-sheet-t">Filter Komik</span><button type="button" class="fz-btn" id="fzResetF">Hapus semua</button></div>'
      + '<input type="text" class="fz-sel" style="width:100%" id="fzGenreQ" placeholder="Cari genre..." value="' + esc(FZ_UI.qGenre) + '">'
      + '<div class="fz-grp"><div class="fz-lbl">Format</div><div class="fz-chips">'
      + ['Semua','Manhwa','Manga','Manhua'].map(function(v){ return '<button type="button" class="fz-ch ' + (FZ_UI.format===v?'on':'') + '" data-fzformat="' + esc(v) + '">' + esc(v) + '</button>'; }).join('')
      + '</div></div>'
      + '<div class="fz-grp"><div class="fz-lbl">Minimal Chapter</div><div class="fz-chips">'
      + [0,10,50,100,200].map(function(n){ return '<button type="button" class="fz-ch ' + (FZ_UI.minCh===n?'on':'') + '" data-fzminch="' + n + '">' + (n===0?'Semua':n) + '</button>'; }).join('')
      + '</div></div>'
      + '<div class="fz-grp"><div class="fz-lbl">Genre</div><div class="fz-chips">'
      + shownG.map(function(g){ return '<button type="button" class="fz-ch ' + (FZ_UI.genre===g?'on':'') + '" data-fzgenre="' + esc(g) + '">' + esc(g) + '</button>'; }).join('')
      + (genres.length > 8 ? '<button type="button" class="fz-ch" id="fzMoreG">' + (FZ_UI.moreGen ? 'Tutup' : ('+' + (genres.length - 8) + ' lainnya')) + '</button>' : '')
      + '</div></div>'
      + '<div class="fz-grp"><button type="button" class="fz-btn fz-ac" style="width:100%" id="fzApplyF">Tampilkan hasil</button></div>'
      + '</div>';
  }
  return h;
}

function fzBindKomikEvents() {
  var tf = document.getElementById('fzToggleF');
  if (tf) tf.onclick = function(){ FZ_UI.openFilter = !FZ_UI.openFilter; render(); };
  var ss = document.getElementById('fzSortS');
  if (ss) ss.onchange = function(){ FZ_UI.sort = ss.value; render(); };
  var rf = document.getElementById('fzResetF');
  if (rf) rf.onclick = function(){ FZ_UI.type='Semua'; FZ_UI.status='Semua'; FZ_UI.format='Semua'; FZ_UI.minCh=0; FZ_UI.genre=''; FZ_UI.qGenre=''; render(); };
  var gq = document.getElementById('fzGenreQ');
  if (gq) gq.oninput = function(){ FZ_UI.qGenre = gq.value; };
  document.querySelectorAll('[data-fzformat]').forEach(function(b){ b.onclick = function(){ FZ_UI.format = b.getAttribute('data-fzformat'); render(); }; });
  document.querySelectorAll('[data-fzminch]').forEach(function(b){ b.onclick = function(){ FZ_UI.minCh = parseInt(b.getAttribute('data-fzminch'), 10) || 0; render(); }; });
  document.querySelectorAll('[data-fzgenre]').forEach(function(b){ var v = b.getAttribute('data-fzgenre'); b.onclick = function(){ FZ_UI.genre = (FZ_UI.genre === v ? '' : v); render(); }; });
  var mg = document.getElementById('fzMoreG');
  if (mg) mg.onclick = function(){ FZ_UI.moreGen = !FZ_UI.moreGen; render(); };
  var af = document.getElementById('fzApplyF');
  if (af) af.onclick = function(){ FZ_UI.openFilter = false; render(); };
}

function card(s, i) {
  var chCount = (s.chapters && s.chapters.length) || s.total_chapters || 0;
  var flg = (typeof flagCode === 'function') ? flagCode(s) : '';
  return '<a class="gi" href="/series/' + encodeURIComponent(s.id) + '" data-go="/series/' + encodeURIComponent(s.id) + '">' +
    '<div class="pos">' + cover(s) + (s.isNew ? '<span class="badge-baru">BARU</span>' : '') + (flg ? '<span class="flag">' + flg + '</span>' : '') + '</div>' +
    '<div class="meta"><span class="rank">' + (i + 1) + '</span><div style="min-width:0;flex:1"><div class="nm">' + esc(s.title) + '</div>' +
    '<div class="sb">' + (chCount ? 'Ch. ' + chCount : 'Ch. 1') + '</div></div></div></a>';
}

  function pageHome() {
      try {
        var _extList = window.__FAHMZY_CATALOG_ITEMS || window.ALL_SERIES;
        /* FAHMZY_BLOCK_EXT_OVERWRITE_V1 */ if (false && Array.isArray(_extList) && _extList.length > (S.series || []).length) {
          S.series = _extList.map(norm).filter(function (x) { return x && x.title && !/shinigami\s*rank/i.test(x.title); });
        }
      } catch (e) {}
      var tabs = [
        ['rec', 'Rekomendasi', '<svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>'],
        ['day', 'Rank Harian', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'],
        ['week', 'Rank Mingguan', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'],
        ['alltime', 'Rank All Time', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>']
      ];
      var l = filtered(), top = S.series.slice(0, 6), h = topBar() + '<div class="wrap page-anim">';
      if (S.nav === 'home' && top.length) {
        h += renderStage(top) + '<div class="tabs">' + tabs.map(function (t) {
          return '<button class="tab ' + (S.tab === t[0] ? 'on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[2] + '<span>' + t[1] + '</span></button>';
        }).join('') + '</div>';
      } else if (S.nav === 'komik') {
        h += '<div class="sec"><span class="pill">Daftar komik</span><span class="mute">' + l.length + ' judul</span></div>';
      }
      if (S.nav === 'komik') {
        
window.fzApply = function (list, f, sort) {
  var arr = (Array.isArray(list) ? list : []).slice();
  if (sort === 'new' || sort === 'newest') {
    var hasTs = arr.some(function (x) { return Number(x.added_at || x.created_at || 0) > 0; });
    if (hasTs) {
      arr.sort(function (a, b) {
        return Number(b.added_at || b.created_at || 0) - Number(a.added_at || a.created_at || 0);
      });
    } else {
      arr.reverse();
    }
  } else if (sort === 'pop' || sort === 'popular') {
    arr.sort(function (a, b) {
      return Number(b.views || b.rating || 0) - Number(a.views || a.rating || 0);
    });
  } else if (sort === 'az') {
    arr.sort(function (a, b) {
      return String(a.title || '').localeCompare(String(b.title || ''));
    });
  }
  return arr;
};

        var kl = (typeof fzApply === 'function') ? fzApply(l, FZ_UI.f, FZ_UI.sort) : (window.fzApply ? window.fzApply(l, FZ_UI.f, FZ_UI.sort) : l);
        h += (typeof fzRenderKomikFilterBar === 'function')
          ? fzRenderKomikFilterBar(kl.length)
          : (window.fzRenderKomikFilterBar
              ? window.fzRenderKomikFilterBar(kl.length)
              : '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px"><div style="display:flex;align-items:center;gap:8px"><button type="button" id="fzToggleF" style="padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font-size:13px">Filter</button><select id="fzSortSel" style="padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:#12171f;color:#fff;font-size:13px"><option value="latest">Update terbaru</option><option value="newest">Seri terbaru</option><option value="popular">Paling populer</option><option value="az">A - Z</option></select></div><span style="font-size:12px;color:#5ce6d0;font-weight:600">' + kl.length + ' tampil</span></div>');
        window.__fzKomikList = kl; window.__fzKomikShown = Math.min(kl.length, FZ_PAGE);
        h += kl.length ? '<div class="fz-row-list" style="padding:0">' + kl.slice(0, FZ_PAGE).map(fzLeftCard).join('') + '</div>' + (kl.length > FZ_PAGE ? '<div id=\"fzMoreSentinel\" style=\"height:1px\"></div>' : '') : '<div class="empty">Belum ada komik.</div>';
      } else {
        h += l.length ? '<div class="grid fz-rec-row">' + l.slice(0, FZ_PAGE).map(card).join('') + '</div>' : '<div class="empty">Belum ada komik.</div>';
      }
      return h + '</div>' + bottomNav();
    }

  function pageAuraBadge() {
    var au = userAura();
    var allBadges = [];
    BADGE_CATS.forEach(function (c) { c.items.forEach(function (it) { allBadges.push(it); }); });
    var unlockedCnt = allBadges.filter(isBadgeUnlocked).length;

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Aura &amp; Badge</h1></div>' +
      '<div class="divine-hero"><span class="divine-tag">' + cic('crown') + '<span>SISTEM REPUTASI DEWA</span></span>' +
      '<h2 class="divine-title">Reputasi Kamu di FAHMZY</h2>' +
      '<p class="ob-sub" style="margin-bottom:0">Aura bertambah setiap komentar atau review kamu di-upvote pembaca lain serta saat membaca chapter baru.</p></div>';

    h += '<div class="det-tabs" style="margin-top:0">' +
      '<button class="det-tab ' + (S.auraTab === 'aura' ? 'on' : '') + '" data-act="atab" data-v="aura"><span>Aura (' + au + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'badge' ? 'on' : '') + '" data-act="atab" data-v="badge"><span>Badge (' + allBadges.length + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'faq' ? 'on' : '') + '" data-act="atab" data-v="faq"><span>FAQ</span></button></div>';

    if (S.auraTab === 'badge') {
      var rarCounts = { all: allBadges.length, mine: unlockedCnt, com: 0, rare: 0, epic: 0, leg: 0, myth: 0 };
      allBadges.forEach(function (b) { rarCounts[b.rar] = (rarCounts[b.rar] || 0) + 1; });

      h += '<div class="prof-card"><div class="aura-top"><b style="font-family:var(--head);font-size:21px">' + unlockedCnt + ' dari ' + allBadges.length + ' badge terkumpul</b></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + Math.round((unlockedCnt / allBadges.length) * 100) + '%"></div></div>' +
        '<div class="mute">Di komentar &amp; review, 2 badge dengan rarity tertinggi kamu otomatis tampil di samping nama.</div></div>';

      var chips = [
        ['all', 'Semua ' + rarCounts.all], ['mine', 'Punyaku ' + rarCounts.mine],
        ['myth', 'Mythical ' + rarCounts.myth], ['leg', 'Legendary ' + rarCounts.leg],
        ['epic', 'Epic ' + rarCounts.epic], ['rare', 'Rare ' + rarCounts.rare], ['com', 'Common ' + rarCounts.com]
      ];
      h += '<div class="filter-strip">' + chips.map(function (c) {
        return '<button class="f-chip ' + (S.badgeFilter === c[0] ? 'on' : '') + '" data-act="bfilt" data-v="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>';

      BADGE_CATS.forEach(function (cat) {
        var list = cat.items.filter(function (b) {
          if (S.badgeFilter === 'all') return true;
          if (S.badgeFilter === 'mine') return isBadgeUnlocked(b);
          return b.rar === S.badgeFilter;
        });
        if (!list.length) return;
        var catOwn = cat.items.filter(isBadgeUnlocked).length;
        h += '<div class="sec" style="margin-top:8px"><span class="pill">' + esc(cat.title) + ' (' + catOwn + '/' + cat.items.length + ')</span></div>' +
          '<p class="mute" style="margin:-4px 0 10px">' + esc(cat.sub) + '</p>' +
          '<div class="badge-grid">' + list.map(function (b) {
            var own = isBadgeUnlocked(b);
            return '<div class="b-card ' + (own ? 'unlocked' : 'locked') + '">' +
              '<div class="sigil ' + b.rar + '">' + (b.txt ? esc(b.txt) : cic(b.ico || 'star')) + '</div>' +
              '<div class="b-name">' + esc(b.name) + '</div>' +
              '<div class="b-rar ' + b.rar + '">' + esc(b.label) + '</div>' +
              '<div class="b-desc">' + esc(b.desc) + '</div></div>';
          }).join('') + '</div>';
      });
    } else if (S.auraTab === 'faq') {
      var aFaqs = [
        { q: 'Bagaimana cara kerja Aura di FAHMZY MANGA?', a: 'Setiap aktivitas membaca, menulis komentar bermutu, dan mendapat upvote dari pembaca lain akan menambah poin Aura akun secara otomatis.' },
        { q: 'Bagaimana cara mendapatkan badge Shadow Monarch?', a: 'Shadow Monarch adalah gelar Mythical tertinggi yang diberikan kepada peringkat #1 Aura sepanjang masa di papan peringkat.' },
        { q: 'Apakah badge Hunter naik otomatis?', a: 'Ya, begitu poin Aura melewati 500 (E-Rank), 2.000 (D-Rank), 5.000 (C-Rank), 12.000 (B-Rank), 25.000 (A-Rank), hingga 50.000 (S-Rank), badge otomatis terbuka.' }
      ];
      h += aFaqs.map(function (f, i) {
        var open = S.faqOpen === i;
        return '<div class="faq-item"><button class="faq-q" data-act="faq-tgl" data-v="' + i + '"><span>' + esc(f.q) + '</span><span>' + (open ? '-' : '+') + '</span></button>' +
          (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') + '</div>';
      }).join('');
    } else {
      var nextTarget = au < 500 ? 500 : (au < 2000 ? 2000 : (au < 5000 ? 5000 : 12000));
      var pct = Math.min(100, Math.round((au / nextTarget) * 100));
      h += '<div class="aura-box"><div class="aura-top"><b style="font-family:var(--head);font-size:25px;color:var(--ac)">' + au + ' Aura</b><span class="mute">Target ' + nextTarget + '</span></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="mute">' + Math.max(0, nextTarget - au) + ' aura lagi menuju tingkatan Hunter berikutnya</div></div>';

      h += '<div class="comm-grp-lbl">CARA DAPAT AURA</div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('chat') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Komentar kamu di-upvote</div><div class="set-s">Tiap pembaca lain upvote komentar kamu, Aura otomatis bertambah (+10 Aura).</div></div></div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('star') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Review komik kamu di-upvote</div><div class="set-s">Ulasan mendalam memberi 5x lipat poin reputasi (+50 Aura).</div></div></div>';

      h += '<div class="comm-grp-lbl">TANGGA AURA HUNTER</div><div class="ladder">' +
        BADGE_CATS[3].items.map(function (hr) {
          var done = au >= hr.reqAura;
          return '<div class="lad-step ' + (done ? 'done' : '') + '"><div style="display:flex;align-items:center;gap:10px">' +
            '<span class="mbadge ' + hr.rar + '" style="width:28px;height:28px;font-size:16px">' + esc(hr.txt) + '</span>' +
            '<div><div class="set-t" style="font-size:19px">' + esc(hr.name) + '</div><div class="set-s">' + esc(hr.desc) + '</div></div></div>' +
            '<span class="mute" style="color:' + (done ? 'var(--ac)' : 'var(--mute)') + '">' + hr.reqAura.toLocaleString('id-ID') + ' aura</span></div>';
        }).join('') + '</div>';

      h += '<div class="prof-card" style="margin-top:14px"><div class="set-t">Leaderboard &amp; Peringkat</div><div class="set-s" style="margin-bottom:10px">Lihat takhta 3 penguasa Aura musim ini dan posisi kamu.</div>' +
        '<button class="btn-sketch" style="width:100%" data-act="go-lb">Buka Leaderboard</button></div>';
    }
    return h + '</div>' + bottomNav();
  }

  function loadLeaderboardData() {
    if (S.lbLoading) return;
    S.lbLoading = true;
    fetch('/api/leaderboard')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.lbLoading = false;
        S.lbLoaded = true;
        if (d && Array.isArray(d.users) && d.users.length) {
          S.lbUsers = d.users;
        }
      })
      .catch(function () { S.lbLoading = false; S.lbLoaded = true; });
  }

  function pageLeaderboard() {
    if (!S.lbLoaded && !S.lbLoading) loadLeaderboardData();
    var rawList = Array.isArray(S.lbUsers) ? S.lbUsers.slice() : [];
    var defAva = S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';

    if (S.user) {
      var foundMe = false;
      rawList = rawList.map(function (u) {
        if ((S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username)) {
          foundMe = true;
          return Object.assign({}, u, {
            name: S.user.name || u.name,
            username: S.user.username || u.username,
            ava: curAvatarUrl(),
            frame: curFrameCls(),
            aura: Math.max(Number(u.aura || 0), userAura())
          });
        }
        return u;
      });
      if (!foundMe) {
        var myAu = userAura();
        rawList.push({
          id: S.user.id || 0,
          rank: 1,
          name: S.user.name,
          username: S.user.username || '',
          ava: curAvatarUrl(),
          frame: curFrameCls(),
          aura: myAu,
          badge: myAu >= 50000 ? 'MYTHICAL' : myAu >= 12000 ? 'LEGENDARY' : myAu >= 5000 ? 'EPIC' : myAu >= 500 ? 'RARE' : 'HUNTER',
          bcls: myAu >= 50000 ? 'myth' : myAu >= 12000 ? 'leg' : myAu >= 5000 ? 'epic' : myAu >= 500 ? 'rare' : 'com'
        });
      }
    }

    rawList.sort(function (a, b) { return (Number(b.aura || 0) - Number(a.aura || 0)) || (Number(a.id || 0) - Number(b.id || 0)); });
    rawList.forEach(function (u, i) {
      u.rank = i + 1;
      if (!u.ava) u.ava = defAva;
      if (!u.frame) u.frame = 'fr-none';
    });

    var p1 = rawList[0] || null, p2 = rawList[1] || null, p3 = rawList[2] || null;
    var myRankObj = S.user ? rawList.filter(function (u) {
      return (S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username);
    })[0] : null;
    var myRankNum = myRankObj ? myRankObj.rank : '-';
    var myName = S.user ? S.user.name : 'Tamu FAHMZY';
    var myAva = curAvatarUrl();
    var myFrame = curFrameCls();

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Leaderboard</h1></div>' +
      '<p class="ob-sub">Pengguna asli terdaftar berdasarkan Aura musim ini dari aktivitas baca dan upvote komunitas. <button class="pf-link" style="display:inline;width:auto;color:var(--ac)" data-act="go-badge">Cara kerja Aura &rsaquo;</button></p>';

    h += '<div class="seg-switch"><button class="seg-btn ' + (S.lbTab === 'season' ? 'on' : '') + '" data-act="lbtab" data-v="season"><span>Musim ini</span></button>' +
      '<button class="seg-btn ' + (S.lbTab === 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="alltime"><span>Sepanjang masa</span></button></div>' +
      '<div class="mute" style="margin-bottom:6px">Musim 1 &bull; berakhir 31 Des 2026 &bull; ' + rawList.length + ' pengguna asli</div>';

    if (!rawList.length) {
      h += '<div class="empty">' + (S.lbLoading ? 'Memuat data pengguna asli...' : 'Belum ada pengguna terdaftar di database.') + '</div>';
    } else {
      function podCard(u, cls, rankNum, sz) {
        if (!u) {
          return '<div class="pod-col ' + cls + '" style="opacity:.45"><div class="pod-rank">' + rankNum + '</div>' +
            '<div style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:#171b22;margin:4px auto"></div>' +
            '<div class="pod-name">Kosong</div><div class="pod-aura">-</div></div>';
        }
        return '<div class="pod-col ' + cls + '"><div class="pod-rank">' + rankNum + '</div>' +
          '<div style="display:flex;justify-content:center;margin:4px 0 6px">' + renderAvaWithFrame(u.ava, u.frame, sz) + '</div>' +
          '<div class="pod-name" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px"><span>' + esc(u.name) + '</span>' + '</div>' +
          '<span class="mbadge ' + u.bcls + '" style="margin-top:4px">' + esc(u.badge) + '</span>' +
          '<div class="pod-aura">' + Number(u.aura || 0).toLocaleString('id-ID') + '</div></div>';
      }

      h += '<div class="podium-wrap">' +
        podCard(p2, 'r2', 2, 54) +
        podCard(p1, 'r1', 1, 64) +
        podCard(p3, 'r3', 3, 54) +
        '</div>';

      if (rawList.length > 3) {
        h += '<div class="sec"><span class="mute">RANK &bull; PENGGUNA</span><span class="mute">AURA</span></div>';
        h += rawList.slice(3).map(function (u) {
          return '<div class="lb-row"><span class="lb-num">' + u.rank + '</span>' +
            renderAvaWithFrame(u.ava, u.frame, 42) +
            '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(u.name) + '</span>' + ' <span class="mbadge ' + u.bcls + '">' + esc(u.badge) + '</span></div></div>' +
            '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + Number(u.aura || 0).toLocaleString('id-ID') + '</b></div>';
        }).join('');
      }
    }

    h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">' + myRankNum + '</span>' +
      renderAvaWithFrame(myAva, myFrame, 42) +
      '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(myName) + '</span>' + ' <span class="mbadge com">KAMU</span></div>' +
      '<div class="ch-sub">Kumpulkan upvote &amp; baca chapter untuk naik peringkat</div></div>' +
      '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + userAura().toLocaleString('id-ID') + '</b></div>';

    return h + '</div>' + bottomNav();
  }

  function turnstileSiteKey() {
    return String(window.FAHMZY_TURNSTILE_SITE_KEY || ((window.FAHMZY_AUTH_CONFIG || {}).turnstileSiteKey) || '').trim();
  }
  function turnstileMountHtml() {
    return turnstileSiteKey() ? '<div id="fzTurnstileMount" class="fz-ts-mount"></div>' : '';
  }
  function turnstileToken() {
    if (!turnstileSiteKey()) return '';
    return String(window.__FZ_CF_TOKEN__ || (document.querySelector('[name="cf-turnstile-response"]') && document.querySelector('[name="cf-turnstile-response"]').value) || '');
  }

  function authBusyAttr() {
    return S.authBusy ? ' disabled' : '';
  }

  function renderAuthBox() {
    var busy = !!S.authBusy;
    var h = '<div class="auth-box">' +
      '<div class="auth-head">' +
        '<div class="auth-title">Masuk ke FAHMZY</div>' +
        '<div class="auth-sub">Simpan riwayat baca, bookmark, dan Aura akunmu.</div>' +
      '</div>';

    if (S.authMode === 'forgot') {
      h += '<div class="auth-mode">Lupa password</div>' +
        '<label class="otp-lbl" for="regEmail">Email akun</label>' +
        '<input class="otp-inp" id="regEmail" type="email" autocomplete="email" value="' + esc(S.regEmail || S.loginIdent) + '" placeholder="nama@gmail.com"' + (busy ? ' disabled' : '') + '>';
      if (S.otpSent) {
        h += '<label class="otp-lbl" for="otpCode">Kode OTP 6 digit</label>' +
          '<input class="otp-inp code" id="otpCode" type="tel" inputmode="numeric" maxlength="6" placeholder="000000" value="' + esc(S.otpInput || '') + '"' + (busy ? ' disabled' : '') + '>' +
          '<label class="otp-lbl" for="regPass">Password baru</label>' +
          '<input class="otp-inp" id="regPass" type="password" autocomplete="new-password" value="' + esc(S.regPass) + '" placeholder="Minimal 6 karakter"' + (busy ? ' disabled' : '') + '>' +
          turnstileMountHtml() +
          '<div class="row2" style="margin-bottom:0">' +
            '<button class="btn-sketch" data-act="fp-verify"' + authBusyAttr() + '>' + (busy ? 'Menyimpan...' : 'Simpan password') + '</button>' +
            '<button class="btn-sketch dark" data-act="fp-send"' + authBusyAttr() + '>Kirim ulang</button>' +
          '</div>';
      } else {
        h += turnstileMountHtml() +
          '<button class="btn-sketch" style="width:100%" data-act="fp-send"' + authBusyAttr() + '>' + (busy ? 'Mengirim kode...' : 'Kirim kode OTP') + '</button>';
      }
      h += '<div class="auth-switch"><button type="button" data-act="amode" data-v="login">Kembali ke masuk</button></div>';
    } else if (S.authMode === 'register' || S.otpSent) {
      h += '<label class="otp-lbl" for="regEmail">Email</label>' +
        '<input class="otp-inp" id="regEmail" type="email" autocomplete="email" value="' + esc(S.regEmail || S.loginIdent) + '" placeholder="nama@gmail.com"' + (busy ? ' disabled' : '') + '>' +
        '<label class="otp-lbl" for="regUser">Username</label>' +
        '<input class="otp-inp" id="regUser" autocomplete="username" value="' + esc(S.regUser) + '" placeholder="contoh: fahmzy"' + (busy ? ' disabled' : '') + '>' +
        '<label class="otp-lbl" for="regPass">Password</label>' +
        '<input class="otp-inp" id="regPass" type="password" autocomplete="new-password" value="' + esc(S.regPass) + '" placeholder="Minimal 6 karakter"' + (busy ? ' disabled' : '') + '>';
      if (S.otpSent) {
        h += '<label class="otp-lbl" for="otpCode">Kode OTP 6 digit</label>' +
          '<input class="otp-inp code" id="otpCode" type="tel" inputmode="numeric" maxlength="6" placeholder="000000" value="' + esc(S.otpInput || '') + '"' + (busy ? ' disabled' : '') + '>' +
          '<div class="row2" style="margin-bottom:0">' +
            '<button class="btn-sketch" data-act="otp-verify"' + authBusyAttr() + '>' + (busy ? 'Memverifikasi...' : 'Verifikasi &amp; masuk') + '</button>' +
            '<button class="btn-sketch dark" data-act="otp-send"' + authBusyAttr() + '>Kirim ulang</button>' +
          '</div>';
      } else {
        h += turnstileMountHtml() +
          '<button class="btn-sketch" style="width:100%" data-act="otp-send"' + authBusyAttr() + '>' + (busy ? 'Membuat akun...' : 'Daftar') + '</button>';
      }
      h += '<div class="auth-switch"><button type="button" data-act="amode" data-v="login">Sudah punya akun? Masuk</button></div>';
    } else {
      h += '<label class="otp-lbl" for="loginIdent">Email</label>' +
        '<input class="otp-inp" id="loginIdent" type="email" autocomplete="username" value="' + esc(S.loginIdent) + '" placeholder="nama@gmail.com"' + (busy ? ' disabled' : '') + '>' +
        '<label class="otp-lbl" for="loginPass">Password</label>' +
        '<input class="otp-inp" id="loginPass" type="password" autocomplete="current-password" value="' + esc(S.loginPass) + '" placeholder="Password akun"' + (busy ? ' disabled' : '') + '>' +
        '<div class="auth-forgot"><button type="button" data-act="amode" data-v="forgot">Lupa password?</button></div>';
      if (S.authMsg) h += '<div class="otp-msg ' + (S.authErr ? 'err' : '') + '" role="status">' + esc(S.authMsg) + '</div>';
      h += turnstileMountHtml() +
        '<button class="btn-sketch" style="width:100%;margin-top:8px" data-act="do-login"' + authBusyAttr() + '>' + (busy ? 'Memeriksa akun...' : 'Masuk dengan email') + '</button>' +
        '<div class="auth-or"><span></span><em>atau</em><span></span></div>' +
        '<div id="fzGoogleRealWrap">' +
          '<button type="button" class="fz-google-btn" id="fzGoogleRealBtn"' + authBusyAttr() + '>' +
            '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>' +
            '<span>Lanjutkan dengan Google</span>' +
          '</button>' +
        '</div>' +
        '<div class="auth-switch"><button type="button" data-act="amode" data-v="register">Belum punya akun? Daftar</button></div>' +
        '<p class="fz-legal-note"><a href="/privasi" data-go="/privasi">Kebijakan Privasi</a>: login, IP, perangkat, dan perkiraan kota dicatat untuk keamanan selama 90 hari.</p>';
    }
    if (S.authMode !== 'login' && S.authMsg) h += '<div class="otp-msg ' + (S.authErr ? 'err' : '') + '" role="status">' + esc(S.authMsg) + '</div>';
    return h + '</div>';
  }

  function renderOnboarding() {
    var step = S.obStep || 1, u = S.user || {}, ava = S.obAvatar || u.avatar || S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';
    var h = '<div class="wrap page-anim"><div class="ob-top"><b>FAHMZY ID</b><span>Langkah ' + step + ' dari 4</span></div>' +
      '<div class="ob-bars">' + [1, 2, 3, 4].map(function (i) { return '<div class="ob-bar ' + (i <= step ? 'on' : '') + '"></div>'; }).join('') + '</div>';
    if (step === 1) {
      h += '<h1 class="ob-title">Halo, pembaca baru.</h1><p class="ob-sub">Satu pertanyaan dulu, biar profil kamu langsung siap dipakai di Komunitas &amp; Pustaka.</p>' +
        '<button class="ob-opt ' + (S.obChoice === 'old' ? 'on' : '') + '" data-act="ob-choice" data-v="old"><span class="ob-radio"></span><div><div class="ch-name">Iya, aku punya data bacaan</div><div class="ch-sub">Sinkronkan bookmark dan riwayat baca di perangkat ini.</div></div></button>' +
        '<button class="ob-opt ' + (S.obChoice === 'new' ? 'on' : '') + '" data-act="ob-choice" data-v="new"><span class="ob-radio"></span><div><div class="ch-name">Baru banget, mulai dari nol</div><div class="ch-sub">Langsung bikin profil dan atur selera baca kamu.</div></div></button>' +
        '<button class="btn-sketch" style="width:100%;margin-top:12px" data-act="ob-next" data-v="2">Lanjut</button>';
    } else if (step === 2) {
      h += '<h1 class="ob-title">Pilih username kamu</h1><p class="ob-sub">Nama ini yang muncul saat kamu chat di Komunitas dan komentar komik.</p>' +
        '<label class="otp-lbl">Nama Tampilan</label><input class="otp-inp" id="obName" value="' + esc(S.obName || u.name || '') + '" placeholder="Nama kamu">' +
        '<label class="otp-lbl">Username (@)</label><input class="otp-inp" id="obUser" value="' + esc(S.obUser || u.username || '') + '" placeholder="username">' +
        '<div class="ob-ava-row"><div style="display:flex;align-items:center;gap:10px"><img class="ob-ava-img" src="' + esc(ava) + '" alt=""><div><div class="ch-name">Foto profil</div><div class="ch-sub">JPG, PNG atau WebP</div></div></div>' +
        '<label class="btn-sketch dark" style="padding:6px 12px;font-size:16px">Ganti<input type="file" id="avaPick" accept="image/*" hidden></label></div>' +
        '<button class="btn-sketch" style="width:100%;margin-top:10px" data-act="ob-next" data-v="3">Simpan &amp; Lanjut</button>';
    } else if (step === 3) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Game', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      h += '<h1 class="ob-title">Kamu suka baca apa?</h1><p class="ob-sub">Pilih minimal 3 genre (' + S.obGenres.length + ' dipilih).</p>' +
        '<div class="genre-grid">' + genres.map(function (g) { return '<button class="g-chip ' + (S.obGenres.indexOf(g) >= 0 ? 'on' : '') + '" data-act="ob-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<button class="btn-sketch" style="width:100%" ' + (S.obGenres.length < 3 ? 'disabled' : '') + ' data-act="ob-next" data-v="4">Lanjut</button>';
    } else {
      h += '<h1 class="ob-title">Kamu udah siap, ' + esc(S.obName || u.name || 'Pembaca') + '.</h1><p class="ob-sub">Profil kamu sudah tersimpan di database. Semua fitur Komunitas &amp; Pustaka terbuka penuh.</p>' +
        '<div class="prof-card"><div class="prof-hero"><img class="prof-pic" src="' + esc(ava) + '" alt=""><div><div class="prof-name">' + esc(S.obName || u.name || '') + '</div>' +
        '<div class="prof-handle">@' + esc(S.obUser || u.username || '') + '</div><div class="prof-join">' + esc(S.obGenres.join(', ') || 'Semua genre') + '</div></div></div></div>' +
        '<button class="btn-sketch" style="width:100%" data-act="ob-finish">Mulai Baca</button>';
    }
    return h + '</div>';
  }

  

function pageAuraBadge() {
    var au = userAura();
    var allBadges = [];
    BADGE_CATS.forEach(function (c) { c.items.forEach(function (it) { allBadges.push(it); }); });
    var unlockedCnt = allBadges.filter(isBadgeUnlocked).length;

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Aura &amp; Badge</h1></div>' +
      '<div class="divine-hero"><span class="divine-tag">' + cic('crown') + '<span>SISTEM REPUTASI DEWA</span></span>' +
      '<h2 class="divine-title">Reputasi Kamu di FAHMZY</h2>' +
      '<p class="ob-sub" style="margin-bottom:0">Aura bertambah setiap komentar atau review kamu di-upvote pembaca lain serta saat membaca chapter baru.</p></div>';

    h += '<div class="det-tabs" style="margin-top:0">' +
      '<button class="det-tab ' + (S.auraTab === 'aura' ? 'on' : '') + '" data-act="atab" data-v="aura"><span>Aura (' + au + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'badge' ? 'on' : '') + '" data-act="atab" data-v="badge"><span>Badge (' + allBadges.length + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'faq' ? 'on' : '') + '" data-act="atab" data-v="faq"><span>FAQ</span></button></div>';

    if (S.auraTab === 'badge') {
      var rarCounts = { all: allBadges.length, mine: unlockedCnt, com: 0, rare: 0, epic: 0, leg: 0, myth: 0 };
      allBadges.forEach(function (b) { rarCounts[b.rar] = (rarCounts[b.rar] || 0) + 1; });

      h += '<div class="prof-card"><div class="aura-top"><b style="font-family:var(--head);font-size:21px">' + unlockedCnt + ' dari ' + allBadges.length + ' badge terkumpul</b></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + Math.round((unlockedCnt / allBadges.length) * 100) + '%"></div></div>' +
        '<div class="mute">Di komentar &amp; review, 2 badge dengan rarity tertinggi kamu otomatis tampil di samping nama.</div></div>';

      var chips = [
        ['all', 'Semua ' + rarCounts.all], ['mine', 'Punyaku ' + rarCounts.mine],
        ['myth', 'Mythical ' + rarCounts.myth], ['leg', 'Legendary ' + rarCounts.leg],
        ['epic', 'Epic ' + rarCounts.epic], ['rare', 'Rare ' + rarCounts.rare], ['com', 'Common ' + rarCounts.com]
      ];
      h += '<div class="filter-strip">' + chips.map(function (c) {
        return '<button class="f-chip ' + (S.badgeFilter === c[0] ? 'on' : '') + '" data-act="bfilt" data-v="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>';

      BADGE_CATS.forEach(function (cat) {
        var list = cat.items.filter(function (b) {
          if (S.badgeFilter === 'all') return true;
          if (S.badgeFilter === 'mine') return isBadgeUnlocked(b);
          return b.rar === S.badgeFilter;
        });
        if (!list.length) return;
        var catOwn = cat.items.filter(isBadgeUnlocked).length;
        h += '<div class="sec" style="margin-top:8px"><span class="pill">' + esc(cat.title) + ' (' + catOwn + '/' + cat.items.length + ')</span></div>' +
          '<p class="mute" style="margin:-4px 0 10px">' + esc(cat.sub) + '</p>' +
          '<div class="badge-grid">' + list.map(function (b) {
            var own = isBadgeUnlocked(b);
            return '<div class="b-card ' + (own ? 'unlocked' : 'locked') + '">' +
              '<div class="sigil ' + b.rar + '">' + (b.txt ? esc(b.txt) : cic(b.ico || 'star')) + '</div>' +
              '<div class="b-name">' + esc(b.name) + '</div>' +
              '<div class="b-rar ' + b.rar + '">' + esc(b.label) + '</div>' +
              '<div class="b-desc">' + esc(b.desc) + '</div></div>';
          }).join('') + '</div>';
      });
    } else if (S.auraTab === 'faq') {
      var aFaqs = [
        { q: 'Bagaimana cara kerja Aura di FAHMZY MANGA?', a: 'Setiap aktivitas membaca, menulis komentar bermutu, dan mendapat upvote dari pembaca lain akan menambah poin Aura akun secara otomatis.' },
        { q: 'Bagaimana cara mendapatkan badge Shadow Monarch?', a: 'Shadow Monarch adalah gelar Mythical tertinggi yang diberikan kepada peringkat #1 Aura sepanjang masa di papan peringkat.' },
        { q: 'Apakah badge Hunter naik otomatis?', a: 'Ya, begitu poin Aura melewati 500 (E-Rank), 2.000 (D-Rank), 5.000 (C-Rank), 12.000 (B-Rank), 25.000 (A-Rank), hingga 50.000 (S-Rank), badge otomatis terbuka.' }
      ];
      h += aFaqs.map(function (f, i) {
        var open = S.faqOpen === i;
        return '<div class="faq-item"><button class="faq-q" data-act="faq-tgl" data-v="' + i + '"><span>' + esc(f.q) + '</span><span>' + (open ? '-' : '+') + '</span></button>' +
          (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') + '</div>';
      }).join('');
    } else {
      var nextTarget = au < 500 ? 500 : (au < 2000 ? 2000 : (au < 5000 ? 5000 : 12000));
      var pct = Math.min(100, Math.round((au / nextTarget) * 100));
      h += '<div class="aura-box"><div class="aura-top"><b style="font-family:var(--head);font-size:25px;color:var(--ac)">' + au + ' Aura</b><span class="mute">Target ' + nextTarget + '</span></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="mute">' + Math.max(0, nextTarget - au) + ' aura lagi menuju tingkatan Hunter berikutnya</div></div>';

      h += '<div class="comm-grp-lbl">CARA DAPAT AURA</div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('chat') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Komentar kamu di-upvote</div><div class="set-s">Tiap pembaca lain upvote komentar kamu, Aura otomatis bertambah (+10 Aura).</div></div></div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('star') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Review komik kamu di-upvote</div><div class="set-s">Ulasan mendalam memberi 5x lipat poin reputasi (+50 Aura).</div></div></div>';

      h += '<div class="comm-grp-lbl">TANGGA AURA HUNTER</div><div class="ladder">' +
        BADGE_CATS[3].items.map(function (hr) {
          var done = au >= hr.reqAura;
          return '<div class="lad-step ' + (done ? 'done' : '') + '"><div style="display:flex;align-items:center;gap:10px">' +
            '<span class="mbadge ' + hr.rar + '" style="width:28px;height:28px;font-size:16px">' + esc(hr.txt) + '</span>' +
            '<div><div class="set-t" style="font-size:19px">' + esc(hr.name) + '</div><div class="set-s">' + esc(hr.desc) + '</div></div></div>' +
            '<span class="mute" style="color:' + (done ? 'var(--ac)' : 'var(--mute)') + '">' + hr.reqAura.toLocaleString('id-ID') + ' aura</span></div>';
        }).join('') + '</div>';

      h += '<div class="prof-card" style="margin-top:14px"><div class="set-t">Leaderboard &amp; Peringkat</div><div class="set-s" style="margin-bottom:10px">Lihat takhta 3 penguasa Aura musim ini dan posisi kamu.</div>' +
        '<button class="btn-sketch" style="width:100%" data-act="go-lb">Buka Leaderboard</button></div>';
    }
    return h + '</div>' + bottomNav();
  }

  function loadLeaderboardData() {
    if (S.lbLoading) return;
    S.lbLoading = true;
    fetch('/api/leaderboard')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.lbLoading = false;
        S.lbLoaded = true;
        if (d && Array.isArray(d.users) && d.users.length) {
          S.lbUsers = d.users;
        }
      })
      .catch(function () { S.lbLoading = false; S.lbLoaded = true; });
  }

  function pageLeaderboard() {
    if (!S.lbLoaded && !S.lbLoading) loadLeaderboardData();
    var rawList = Array.isArray(S.lbUsers) ? S.lbUsers.slice() : [];
    var defAva = S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';

    if (S.user) {
      var foundMe = false;
      rawList = rawList.map(function (u) {
        if ((S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username)) {
          foundMe = true;
          return Object.assign({}, u, {
            name: S.user.name || u.name,
            username: S.user.username || u.username,
            ava: curAvatarUrl(),
            frame: curFrameCls(),
            aura: Math.max(Number(u.aura || 0), userAura())
          });
        }
        return u;
      });
      if (!foundMe) {
        var myAu = userAura();
        rawList.push({
          id: S.user.id || 0,
          rank: 1,
          name: S.user.name,
          username: S.user.username || '',
          ava: curAvatarUrl(),
          frame: curFrameCls(),
          aura: myAu,
          badge: myAu >= 50000 ? 'MYTHICAL' : myAu >= 12000 ? 'LEGENDARY' : myAu >= 5000 ? 'EPIC' : myAu >= 500 ? 'RARE' : 'HUNTER',
          bcls: myAu >= 50000 ? 'myth' : myAu >= 12000 ? 'leg' : myAu >= 5000 ? 'epic' : myAu >= 500 ? 'rare' : 'com'
        });
      }
    }

    rawList.sort(function (a, b) { return (Number(b.aura || 0) - Number(a.aura || 0)) || (Number(a.id || 0) - Number(b.id || 0)); });
    rawList.forEach(function (u, i) {
      u.rank = i + 1;
      if (!u.ava) u.ava = defAva;
      if (!u.frame) u.frame = 'fr-none';
    });

    var p1 = rawList[0] || null, p2 = rawList[1] || null, p3 = rawList[2] || null;
    var myRankObj = S.user ? rawList.filter(function (u) {
      return (S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username);
    })[0] : null;
    var myRankNum = myRankObj ? myRankObj.rank : '-';
    var myName = S.user ? S.user.name : 'Tamu FAHMZY';
    var myAva = curAvatarUrl();
    var myFrame = curFrameCls();

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Leaderboard</h1></div>' +
      '<p class="ob-sub">Pengguna asli terdaftar berdasarkan Aura musim ini dari aktivitas baca dan upvote komunitas. <button class="pf-link" style="display:inline;width:auto;color:var(--ac)" data-act="go-badge">Cara kerja Aura &rsaquo;</button></p>';

    h += '<div class="seg-switch"><button class="seg-btn ' + (S.lbTab === 'season' ? 'on' : '') + '" data-act="lbtab" data-v="season"><span>Musim ini</span></button>' +
      '<button class="seg-btn ' + (S.lbTab === 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="alltime"><span>Sepanjang masa</span></button></div>' +
      '<div class="mute" style="margin-bottom:6px">Musim 1 &bull; berakhir 31 Des 2026 &bull; ' + rawList.length + ' pengguna asli</div>';

    if (!rawList.length) {
      h += '<div class="empty">' + (S.lbLoading ? 'Memuat data pengguna asli...' : 'Belum ada pengguna terdaftar di database.') + '</div>';
    } else {
      function podCard(u, cls, rankNum, sz) {
        if (!u) {
          return '<div class="pod-col ' + cls + '" style="opacity:.45"><div class="pod-rank">' + rankNum + '</div>' +
            '<div style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:#171b22;margin:4px auto"></div>' +
            '<div class="pod-name">Kosong</div><div class="pod-aura">-</div></div>';
        }
        return '<div class="pod-col ' + cls + '"><div class="pod-rank">' + rankNum + '</div>' +
          '<div style="display:flex;justify-content:center;margin:4px 0 6px">' + renderAvaWithFrame(u.ava, u.frame, sz) + '</div>' +
          '<div class="pod-name" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px"><span>' + esc(u.name) + '</span>' + '</div>' +
          '<span class="mbadge ' + u.bcls + '" style="margin-top:4px">' + esc(u.badge) + '</span>' +
          '<div class="pod-aura">' + Number(u.aura || 0).toLocaleString('id-ID') + '</div></div>';
      }

      h += '<div class="podium-wrap">' +
        podCard(p2, 'r2', 2, 54) +
        podCard(p1, 'r1', 1, 64) +
        podCard(p3, 'r3', 3, 54) +
        '</div>';

      if (rawList.length > 3) {
        h += '<div class="sec"><span class="mute">RANK &bull; PENGGUNA</span><span class="mute">AURA</span></div>';
        h += rawList.slice(3).map(function (u) {
          return '<div class="lb-row"><span class="lb-num">' + u.rank + '</span>' +
            renderAvaWithFrame(u.ava, u.frame, 42) +
            '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(u.name) + '</span>' + ' <span class="mbadge ' + u.bcls + '">' + esc(u.badge) + '</span></div></div>' +
            '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + Number(u.aura || 0).toLocaleString('id-ID') + '</b></div>';
        }).join('');
      }
    }

    h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">' + myRankNum + '</span>' +
      renderAvaWithFrame(myAva, myFrame, 42) +
      '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(myName) + '</span>' + ' <span class="mbadge com">KAMU</span></div>' +
      '<div class="ch-sub">Kumpulkan upvote &amp; baca chapter untuk naik peringkat</div></div>' +
      '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + userAura().toLocaleString('id-ID') + '</b></div>';

    return h + '</div>' + bottomNav();
  }


  function renderOnboarding() {
    var step = S.obStep || 1, u = S.user || {}, ava = S.obAvatar || u.avatar || S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';
    var h = '<div class="wrap page-anim"><div class="ob-top"><b>FAHMZY ID</b><span>Langkah ' + step + ' dari 4</span></div>' +
      '<div class="ob-bars">' + [1, 2, 3, 4].map(function (i) { return '<div class="ob-bar ' + (i <= step ? 'on' : '') + '"></div>'; }).join('') + '</div>';
    if (step === 1) {
      h += '<h1 class="ob-title">Halo, pembaca baru.</h1><p class="ob-sub">Satu pertanyaan dulu, biar profil kamu langsung siap dipakai di Komunitas &amp; Pustaka.</p>' +
        '<button class="ob-opt ' + (S.obChoice === 'old' ? 'on' : '') + '" data-act="ob-choice" data-v="old"><span class="ob-radio"></span><div><div class="ch-name">Iya, aku punya data bacaan</div><div class="ch-sub">Sinkronkan bookmark dan riwayat baca di perangkat ini.</div></div></button>' +
        '<button class="ob-opt ' + (S.obChoice === 'new' ? 'on' : '') + '" data-act="ob-choice" data-v="new"><span class="ob-radio"></span><div><div class="ch-name">Baru banget, mulai dari nol</div><div class="ch-sub">Langsung bikin profil dan atur selera baca kamu.</div></div></button>' +
        '<button class="btn-sketch" style="width:100%;margin-top:12px" data-act="ob-next" data-v="2">Lanjut</button>';
    } else if (step === 2) {
      h += '<h1 class="ob-title">Pilih username kamu</h1><p class="ob-sub">Nama ini yang muncul saat kamu chat di Komunitas dan komentar komik.</p>' +
        '<label class="otp-lbl">Nama Tampilan</label><input class="otp-inp" id="obName" value="' + esc(S.obName || u.name || '') + '" placeholder="Nama kamu">' +
        '<label class="otp-lbl">Username (@)</label><input class="otp-inp" id="obUser" value="' + esc(S.obUser || u.username || '') + '" placeholder="username">' +
        '<div class="ob-ava-row"><div style="display:flex;align-items:center;gap:10px"><img class="ob-ava-img" src="' + esc(ava) + '" alt=""><div><div class="ch-name">Foto profil</div><div class="ch-sub">JPG, PNG atau WebP</div></div></div>' +
        '<label class="btn-sketch dark" style="padding:6px 12px;font-size:16px">Ganti<input type="file" id="avaPick" accept="image/*" hidden></label></div>' +
        '<button class="btn-sketch" style="width:100%;margin-top:10px" data-act="ob-next" data-v="3">Simpan &amp; Lanjut</button>';
    } else if (step === 3) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Game', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      h += '<h1 class="ob-title">Kamu suka baca apa?</h1><p class="ob-sub">Pilih minimal 3 genre (' + S.obGenres.length + ' dipilih).</p>' +
        '<div class="genre-grid">' + genres.map(function (g) { return '<button class="g-chip ' + (S.obGenres.indexOf(g) >= 0 ? 'on' : '') + '" data-act="ob-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<button class="btn-sketch" style="width:100%" ' + (S.obGenres.length < 3 ? 'disabled' : '') + ' data-act="ob-next" data-v="4">Lanjut</button>';
    } else {
      h += '<h1 class="ob-title">Kamu udah siap, ' + esc(S.obName || u.name || 'Pembaca') + '.</h1><p class="ob-sub">Profil kamu sudah tersimpan di database. Semua fitur Komunitas &amp; Pustaka terbuka penuh.</p>' +
        '<div class="prof-card"><div class="prof-hero"><img class="prof-pic" src="' + esc(ava) + '" alt=""><div><div class="prof-name">' + esc(S.obName || u.name || '') + '</div>' +
        '<div class="prof-handle">@' + esc(S.obUser || u.username || '') + '</div><div class="prof-join">' + esc(S.obGenres.join(', ') || 'Semua genre') + '</div></div></div></div>' +
        '<button class="btn-sketch" style="width:100%" data-act="ob-finish">Mulai Baca</button>';
    }
    return h + '</div>';
  }

  

  function pageAuraBadge() {
    var au = userAura();
    var allBadges = [];
    BADGE_CATS.forEach(function (c) { c.items.forEach(function (it) { allBadges.push(it); }); });
    var unlockedCnt = allBadges.filter(isBadgeUnlocked).length;

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Aura &amp; Badge</h1></div>' +
      '<div class="divine-hero"><span class="divine-tag">' + cic('crown') + '<span>SISTEM REPUTASI DEWA</span></span>' +
      '<h2 class="divine-title">Reputasi Kamu di FAHMZY</h2>' +
      '<p class="ob-sub" style="margin-bottom:0">Aura bertambah setiap komentar atau review kamu di-upvote pembaca lain serta saat membaca chapter baru.</p></div>';

    h += '<div class="det-tabs" style="margin-top:0">' +
      '<button class="det-tab ' + (S.auraTab === 'aura' ? 'on' : '') + '" data-act="atab" data-v="aura"><span>Aura (' + au + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'badge' ? 'on' : '') + '" data-act="atab" data-v="badge"><span>Badge (' + allBadges.length + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'faq' ? 'on' : '') + '" data-act="atab" data-v="faq"><span>FAQ</span></button></div>';

    if (S.auraTab === 'badge') {
      var rarCounts = { all: allBadges.length, mine: unlockedCnt, com: 0, rare: 0, epic: 0, leg: 0, myth: 0 };
      allBadges.forEach(function (b) { rarCounts[b.rar] = (rarCounts[b.rar] || 0) + 1; });

      h += '<div class="prof-card"><div class="aura-top"><b style="font-family:var(--head);font-size:21px">' + unlockedCnt + ' dari ' + allBadges.length + ' badge terkumpul</b></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + Math.round((unlockedCnt / allBadges.length) * 100) + '%"></div></div>' +
        '<div class="mute">Di komentar &amp; review, 2 badge dengan rarity tertinggi kamu otomatis tampil di samping nama.</div></div>';

      var chips = [
        ['all', 'Semua ' + rarCounts.all], ['mine', 'Punyaku ' + rarCounts.mine],
        ['myth', 'Mythical ' + rarCounts.myth], ['leg', 'Legendary ' + rarCounts.leg],
        ['epic', 'Epic ' + rarCounts.epic], ['rare', 'Rare ' + rarCounts.rare], ['com', 'Common ' + rarCounts.com]
      ];
      h += '<div class="filter-strip">' + chips.map(function (c) {
        return '<button class="f-chip ' + (S.badgeFilter === c[0] ? 'on' : '') + '" data-act="bfilt" data-v="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>';

      BADGE_CATS.forEach(function (cat) {
        var list = cat.items.filter(function (b) {
          if (S.badgeFilter === 'all') return true;
          if (S.badgeFilter === 'mine') return isBadgeUnlocked(b);
          return b.rar === S.badgeFilter;
        });
        if (!list.length) return;
        var catOwn = cat.items.filter(isBadgeUnlocked).length;
        h += '<div class="sec" style="margin-top:8px"><span class="pill">' + esc(cat.title) + ' (' + catOwn + '/' + cat.items.length + ')</span></div>' +
          '<p class="mute" style="margin:-4px 0 10px">' + esc(cat.sub) + '</p>' +
          '<div class="badge-grid">' + list.map(function (b) {
            var own = isBadgeUnlocked(b);
            return '<div class="b-card ' + (own ? 'unlocked' : 'locked') + '">' +
              '<div class="sigil ' + b.rar + '">' + (b.txt ? esc(b.txt) : cic(b.ico || 'star')) + '</div>' +
              '<div class="b-name">' + esc(b.name) + '</div>' +
              '<div class="b-rar ' + b.rar + '">' + esc(b.label) + '</div>' +
              '<div class="b-desc">' + esc(b.desc) + '</div></div>';
          }).join('') + '</div>';
      });
    } else if (S.auraTab === 'faq') {
      var aFaqs = [
        { q: 'Bagaimana cara kerja Aura di FAHMZY MANGA?', a: 'Setiap aktivitas membaca, menulis komentar bermutu, dan mendapat upvote dari pembaca lain akan menambah poin Aura akun secara otomatis.' },
        { q: 'Bagaimana cara mendapatkan badge Shadow Monarch?', a: 'Shadow Monarch adalah gelar Mythical tertinggi yang diberikan kepada peringkat #1 Aura sepanjang masa di papan peringkat.' },
        { q: 'Apakah badge Hunter naik otomatis?', a: 'Ya, begitu poin Aura melewati 500 (E-Rank), 2.000 (D-Rank), 5.000 (C-Rank), 12.000 (B-Rank), 25.000 (A-Rank), hingga 50.000 (S-Rank), badge otomatis terbuka.' }
      ];
      h += aFaqs.map(function (f, i) {
        var open = S.faqOpen === i;
        return '<div class="faq-item"><button class="faq-q" data-act="faq-tgl" data-v="' + i + '"><span>' + esc(f.q) + '</span><span>' + (open ? '-' : '+') + '</span></button>' +
          (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') + '</div>';
      }).join('');
    } else {
      var nextTarget = au < 500 ? 500 : (au < 2000 ? 2000 : (au < 5000 ? 5000 : 12000));
      var pct = Math.min(100, Math.round((au / nextTarget) * 100));
      h += '<div class="aura-box"><div class="aura-top"><b style="font-family:var(--head);font-size:25px;color:var(--ac)">' + au + ' Aura</b><span class="mute">Target ' + nextTarget + '</span></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="mute">' + Math.max(0, nextTarget - au) + ' aura lagi menuju tingkatan Hunter berikutnya</div></div>';

      h += '<div class="comm-grp-lbl">CARA DAPAT AURA</div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('chat') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Komentar kamu di-upvote</div><div class="set-s">Tiap pembaca lain upvote komentar kamu, Aura otomatis bertambah (+10 Aura).</div></div></div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('star') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Review komik kamu di-upvote</div><div class="set-s">Ulasan mendalam memberi 5x lipat poin reputasi (+50 Aura).</div></div></div>';

      h += '<div class="comm-grp-lbl">TANGGA AURA HUNTER</div><div class="ladder">' +
        BADGE_CATS[3].items.map(function (hr) {
          var done = au >= hr.reqAura;
          return '<div class="lad-step ' + (done ? 'done' : '') + '"><div style="display:flex;align-items:center;gap:10px">' +
            '<span class="mbadge ' + hr.rar + '" style="width:28px;height:28px;font-size:16px">' + esc(hr.txt) + '</span>' +
            '<div><div class="set-t" style="font-size:19px">' + esc(hr.name) + '</div><div class="set-s">' + esc(hr.desc) + '</div></div></div>' +
            '<span class="mute" style="color:' + (done ? 'var(--ac)' : 'var(--mute)') + '">' + hr.reqAura.toLocaleString('id-ID') + ' aura</span></div>';
        }).join('') + '</div>';

      h += '<div class="prof-card" style="margin-top:14px"><div class="set-t">Leaderboard &amp; Peringkat</div><div class="set-s" style="margin-bottom:10px">Lihat takhta 3 penguasa Aura musim ini dan posisi kamu.</div>' +
        '<button class="btn-sketch" style="width:100%" data-act="go-lb">Buka Leaderboard</button></div>';
    }
    return h + '</div>' + bottomNav();
  }

  function loadLeaderboardData() {
    if (S.lbLoading) return;
    S.lbLoading = true;
    fetch('/api/leaderboard')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.lbLoading = false;
        S.lbLoaded = true;
        if (d && Array.isArray(d.users) && d.users.length) {
          S.lbUsers = d.users;
        }
      })
      .catch(function () { S.lbLoading = false; S.lbLoaded = true; });
  }

  function pageLeaderboard() {
    if (!S.lbLoaded && !S.lbLoading) loadLeaderboardData();
    var rawList = Array.isArray(S.lbUsers) ? S.lbUsers.slice() : [];
    var defAva = S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';

    if (S.user) {
      var foundMe = false;
      rawList = rawList.map(function (u) {
        if ((S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username)) {
          foundMe = true;
          return Object.assign({}, u, {
            name: S.user.name || u.name,
            username: S.user.username || u.username,
            ava: curAvatarUrl(),
            frame: curFrameCls(),
            aura: Math.max(Number(u.aura || 0), userAura())
          });
        }
        return u;
      });
      if (!foundMe) {
        var myAu = userAura();
        rawList.push({
          id: S.user.id || 0,
          rank: 1,
          name: S.user.name,
          username: S.user.username || '',
          ava: curAvatarUrl(),
          frame: curFrameCls(),
          aura: myAu,
          badge: myAu >= 50000 ? 'MYTHICAL' : myAu >= 12000 ? 'LEGENDARY' : myAu >= 5000 ? 'EPIC' : myAu >= 500 ? 'RARE' : 'HUNTER',
          bcls: myAu >= 50000 ? 'myth' : myAu >= 12000 ? 'leg' : myAu >= 5000 ? 'epic' : myAu >= 500 ? 'rare' : 'com'
        });
      }
    }

    rawList.sort(function (a, b) { return (Number(b.aura || 0) - Number(a.aura || 0)) || (Number(a.id || 0) - Number(b.id || 0)); });
    rawList.forEach(function (u, i) {
      u.rank = i + 1;
      if (!u.ava) u.ava = defAva;
      if (!u.frame) u.frame = 'fr-none';
    });

    var p1 = rawList[0] || null, p2 = rawList[1] || null, p3 = rawList[2] || null;
    var myRankObj = S.user ? rawList.filter(function (u) {
      return (S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username);
    })[0] : null;
    var myRankNum = myRankObj ? myRankObj.rank : '-';
    var myName = S.user ? S.user.name : 'Tamu FAHMZY';
    var myAva = curAvatarUrl();
    var myFrame = curFrameCls();

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Leaderboard</h1></div>' +
      '<p class="ob-sub">Pengguna asli terdaftar berdasarkan Aura musim ini dari aktivitas baca dan upvote komunitas. <button class="pf-link" style="display:inline;width:auto;color:var(--ac)" data-act="go-badge">Cara kerja Aura &rsaquo;</button></p>';

    h += '<div class="seg-switch"><button class="seg-btn ' + (S.lbTab === 'season' ? 'on' : '') + '" data-act="lbtab" data-v="season"><span>Musim ini</span></button>' +
      '<button class="seg-btn ' + (S.lbTab === 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="alltime"><span>Sepanjang masa</span></button></div>' +
      '<div class="mute" style="margin-bottom:6px">Musim 1 &bull; berakhir 31 Des 2026 &bull; ' + rawList.length + ' pengguna asli</div>';

    if (!rawList.length) {
      h += '<div class="empty">' + (S.lbLoading ? 'Memuat data pengguna asli...' : 'Belum ada pengguna terdaftar di database.') + '</div>';
    } else {
      function podCard(u, cls, rankNum, sz) {
        if (!u) {
          return '<div class="pod-col ' + cls + '" style="opacity:.45"><div class="pod-rank">' + rankNum + '</div>' +
            '<div style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:#171b22;margin:4px auto"></div>' +
            '<div class="pod-name">Kosong</div><div class="pod-aura">-</div></div>';
        }
        return '<div class="pod-col ' + cls + '"><div class="pod-rank">' + rankNum + '</div>' +
          '<div style="display:flex;justify-content:center;margin:4px 0 6px">' + renderAvaWithFrame(u.ava, u.frame, sz) + '</div>' +
          '<div class="pod-name" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px"><span>' + esc(u.name) + '</span>' + '</div>' +
          '<span class="mbadge ' + u.bcls + '" style="margin-top:4px">' + esc(u.badge) + '</span>' +
          '<div class="pod-aura">' + Number(u.aura || 0).toLocaleString('id-ID') + '</div></div>';
      }

      h += '<div class="podium-wrap">' +
        podCard(p2, 'r2', 2, 54) +
        podCard(p1, 'r1', 1, 64) +
        podCard(p3, 'r3', 3, 54) +
        '</div>';

      if (rawList.length > 3) {
        h += '<div class="sec"><span class="mute">RANK &bull; PENGGUNA</span><span class="mute">AURA</span></div>';
        h += rawList.slice(3).map(function (u) {
          return '<div class="lb-row"><span class="lb-num">' + u.rank + '</span>' +
            renderAvaWithFrame(u.ava, u.frame, 42) +
            '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(u.name) + '</span>' + ' <span class="mbadge ' + u.bcls + '">' + esc(u.badge) + '</span></div></div>' +
            '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + Number(u.aura || 0).toLocaleString('id-ID') + '</b></div>';
        }).join('');
      }
    }

    h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">' + myRankNum + '</span>' +
      renderAvaWithFrame(myAva, myFrame, 42) +
      '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(myName) + '</span>' + ' <span class="mbadge com">KAMU</span></div>' +
      '<div class="ch-sub">Kumpulkan upvote &amp; baca chapter untuk naik peringkat</div></div>' +
      '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + userAura().toLocaleString('id-ID') + '</b></div>';

    return h + '</div>' + bottomNav();
  }


  function renderOnboarding() {
    var step = S.obStep || 1, u = S.user || {}, ava = S.obAvatar || u.avatar || S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';
    var h = '<div class="wrap page-anim"><div class="ob-top"><b>FAHMZY ID</b><span>Langkah ' + step + ' dari 4</span></div>' +
      '<div class="ob-bars">' + [1, 2, 3, 4].map(function (i) { return '<div class="ob-bar ' + (i <= step ? 'on' : '') + '"></div>'; }).join('') + '</div>';
    if (step === 1) {
      h += '<h1 class="ob-title">Halo, pembaca baru.</h1><p class="ob-sub">Satu pertanyaan dulu, biar profil kamu langsung siap dipakai di Komunitas &amp; Pustaka.</p>' +
        '<button class="ob-opt ' + (S.obChoice === 'old' ? 'on' : '') + '" data-act="ob-choice" data-v="old"><span class="ob-radio"></span><div><div class="ch-name">Iya, aku punya data bacaan</div><div class="ch-sub">Sinkronkan bookmark dan riwayat baca di perangkat ini.</div></div></button>' +
        '<button class="ob-opt ' + (S.obChoice === 'new' ? 'on' : '') + '" data-act="ob-choice" data-v="new"><span class="ob-radio"></span><div><div class="ch-name">Baru banget, mulai dari nol</div><div class="ch-sub">Langsung bikin profil dan atur selera baca kamu.</div></div></button>' +
        '<button class="btn-sketch" style="width:100%;margin-top:12px" data-act="ob-next" data-v="2">Lanjut</button>';
    } else if (step === 2) {
      h += '<h1 class="ob-title">Pilih username kamu</h1><p class="ob-sub">Nama ini yang muncul saat kamu chat di Komunitas dan komentar komik.</p>' +
        '<label class="otp-lbl">Nama Tampilan</label><input class="otp-inp" id="obName" value="' + esc(S.obName || u.name || '') + '" placeholder="Nama kamu">' +
        '<label class="otp-lbl">Username (@)</label><input class="otp-inp" id="obUser" value="' + esc(S.obUser || u.username || '') + '" placeholder="username">' +
        '<div class="ob-ava-row"><div style="display:flex;align-items:center;gap:10px"><img class="ob-ava-img" src="' + esc(ava) + '" alt=""><div><div class="ch-name">Foto profil</div><div class="ch-sub">JPG, PNG atau WebP</div></div></div>' +
        '<label class="btn-sketch dark" style="padding:6px 12px;font-size:16px">Ganti<input type="file" id="avaPick" accept="image/*" hidden></label></div>' +
        '<button class="btn-sketch" style="width:100%;margin-top:10px" data-act="ob-next" data-v="3">Simpan &amp; Lanjut</button>';
    } else if (step === 3) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Game', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      h += '<h1 class="ob-title">Kamu suka baca apa?</h1><p class="ob-sub">Pilih minimal 3 genre (' + S.obGenres.length + ' dipilih).</p>' +
        '<div class="genre-grid">' + genres.map(function (g) { return '<button class="g-chip ' + (S.obGenres.indexOf(g) >= 0 ? 'on' : '') + '" data-act="ob-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<button class="btn-sketch" style="width:100%" ' + (S.obGenres.length < 3 ? 'disabled' : '') + ' data-act="ob-next" data-v="4">Lanjut</button>';
    } else {
      h += '<h1 class="ob-title">Kamu udah siap, ' + esc(S.obName || u.name || 'Pembaca') + '.</h1><p class="ob-sub">Profil kamu sudah tersimpan di database. Semua fitur Komunitas &amp; Pustaka terbuka penuh.</p>' +
        '<div class="prof-card"><div class="prof-hero"><img class="prof-pic" src="' + esc(ava) + '" alt=""><div><div class="prof-name">' + esc(S.obName || u.name || '') + '</div>' +
        '<div class="prof-handle">@' + esc(S.obUser || u.username || '') + '</div><div class="prof-join">' + esc(S.obGenres.join(', ') || 'Semua genre') + '</div></div></div></div>' +
        '<button class="btn-sketch" style="width:100%" data-act="ob-finish">Mulai Baca</button>';
    }
    return h + '</div>';
  }

  

  function pageAuraBadge() {
    var au = userAura();
    var allBadges = [];
    BADGE_CATS.forEach(function (c) { c.items.forEach(function (it) { allBadges.push(it); }); });
    var unlockedCnt = allBadges.filter(isBadgeUnlocked).length;

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Aura &amp; Badge</h1></div>' +
      '<div class="divine-hero"><span class="divine-tag">' + cic('crown') + '<span>SISTEM REPUTASI DEWA</span></span>' +
      '<h2 class="divine-title">Reputasi Kamu di FAHMZY</h2>' +
      '<p class="ob-sub" style="margin-bottom:0">Aura bertambah setiap komentar atau review kamu di-upvote pembaca lain serta saat membaca chapter baru.</p></div>';

    h += '<div class="det-tabs" style="margin-top:0">' +
      '<button class="det-tab ' + (S.auraTab === 'aura' ? 'on' : '') + '" data-act="atab" data-v="aura"><span>Aura (' + au + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'badge' ? 'on' : '') + '" data-act="atab" data-v="badge"><span>Badge (' + allBadges.length + ')</span></button>' +
      '<button class="det-tab ' + (S.auraTab === 'faq' ? 'on' : '') + '" data-act="atab" data-v="faq"><span>FAQ</span></button></div>';

    if (S.auraTab === 'badge') {
      var rarCounts = { all: allBadges.length, mine: unlockedCnt, com: 0, rare: 0, epic: 0, leg: 0, myth: 0 };
      allBadges.forEach(function (b) { rarCounts[b.rar] = (rarCounts[b.rar] || 0) + 1; });

      h += '<div class="prof-card"><div class="aura-top"><b style="font-family:var(--head);font-size:21px">' + unlockedCnt + ' dari ' + allBadges.length + ' badge terkumpul</b></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + Math.round((unlockedCnt / allBadges.length) * 100) + '%"></div></div>' +
        '<div class="mute">Di komentar &amp; review, 2 badge dengan rarity tertinggi kamu otomatis tampil di samping nama.</div></div>';

      var chips = [
        ['all', 'Semua ' + rarCounts.all], ['mine', 'Punyaku ' + rarCounts.mine],
        ['myth', 'Mythical ' + rarCounts.myth], ['leg', 'Legendary ' + rarCounts.leg],
        ['epic', 'Epic ' + rarCounts.epic], ['rare', 'Rare ' + rarCounts.rare], ['com', 'Common ' + rarCounts.com]
      ];
      h += '<div class="filter-strip">' + chips.map(function (c) {
        return '<button class="f-chip ' + (S.badgeFilter === c[0] ? 'on' : '') + '" data-act="bfilt" data-v="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>';

      BADGE_CATS.forEach(function (cat) {
        var list = cat.items.filter(function (b) {
          if (S.badgeFilter === 'all') return true;
          if (S.badgeFilter === 'mine') return isBadgeUnlocked(b);
          return b.rar === S.badgeFilter;
        });
        if (!list.length) return;
        var catOwn = cat.items.filter(isBadgeUnlocked).length;
        h += '<div class="sec" style="margin-top:8px"><span class="pill">' + esc(cat.title) + ' (' + catOwn + '/' + cat.items.length + ')</span></div>' +
          '<p class="mute" style="margin:-4px 0 10px">' + esc(cat.sub) + '</p>' +
          '<div class="badge-grid">' + list.map(function (b) {
            var own = isBadgeUnlocked(b);
            return '<div class="b-card ' + (own ? 'unlocked' : 'locked') + '">' +
              '<div class="sigil ' + b.rar + '">' + (b.txt ? esc(b.txt) : cic(b.ico || 'star')) + '</div>' +
              '<div class="b-name">' + esc(b.name) + '</div>' +
              '<div class="b-rar ' + b.rar + '">' + esc(b.label) + '</div>' +
              '<div class="b-desc">' + esc(b.desc) + '</div></div>';
          }).join('') + '</div>';
      });
    } else if (S.auraTab === 'faq') {
      var aFaqs = [
        { q: 'Bagaimana cara kerja Aura di FAHMZY MANGA?', a: 'Setiap aktivitas membaca, menulis komentar bermutu, dan mendapat upvote dari pembaca lain akan menambah poin Aura akun secara otomatis.' },
        { q: 'Bagaimana cara mendapatkan badge Shadow Monarch?', a: 'Shadow Monarch adalah gelar Mythical tertinggi yang diberikan kepada peringkat #1 Aura sepanjang masa di papan peringkat.' },
        { q: 'Apakah badge Hunter naik otomatis?', a: 'Ya, begitu poin Aura melewati 500 (E-Rank), 2.000 (D-Rank), 5.000 (C-Rank), 12.000 (B-Rank), 25.000 (A-Rank), hingga 50.000 (S-Rank), badge otomatis terbuka.' }
      ];
      h += aFaqs.map(function (f, i) {
        var open = S.faqOpen === i;
        return '<div class="faq-item"><button class="faq-q" data-act="faq-tgl" data-v="' + i + '"><span>' + esc(f.q) + '</span><span>' + (open ? '-' : '+') + '</span></button>' +
          (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') + '</div>';
      }).join('');
    } else {
      var nextTarget = au < 500 ? 500 : (au < 2000 ? 2000 : (au < 5000 ? 5000 : 12000));
      var pct = Math.min(100, Math.round((au / nextTarget) * 100));
      h += '<div class="aura-box"><div class="aura-top"><b style="font-family:var(--head);font-size:25px;color:var(--ac)">' + au + ' Aura</b><span class="mute">Target ' + nextTarget + '</span></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="mute">' + Math.max(0, nextTarget - au) + ' aura lagi menuju tingkatan Hunter berikutnya</div></div>';

      h += '<div class="comm-grp-lbl">CARA DAPAT AURA</div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('chat') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Komentar kamu di-upvote</div><div class="set-s">Tiap pembaca lain upvote komentar kamu, Aura otomatis bertambah (+10 Aura).</div></div></div>' +
        '<div class="tgl-row"><span class="ch-ico">' + cic('star') + '</span><div style="flex:1"><div class="set-t" style="font-size:19px">Review komik kamu di-upvote</div><div class="set-s">Ulasan mendalam memberi 5x lipat poin reputasi (+50 Aura).</div></div></div>';

      h += '<div class="comm-grp-lbl">TANGGA AURA HUNTER</div><div class="ladder">' +
        BADGE_CATS[3].items.map(function (hr) {
          var done = au >= hr.reqAura;
          return '<div class="lad-step ' + (done ? 'done' : '') + '"><div style="display:flex;align-items:center;gap:10px">' +
            '<span class="mbadge ' + hr.rar + '" style="width:28px;height:28px;font-size:16px">' + esc(hr.txt) + '</span>' +
            '<div><div class="set-t" style="font-size:19px">' + esc(hr.name) + '</div><div class="set-s">' + esc(hr.desc) + '</div></div></div>' +
            '<span class="mute" style="color:' + (done ? 'var(--ac)' : 'var(--mute)') + '">' + hr.reqAura.toLocaleString('id-ID') + ' aura</span></div>';
        }).join('') + '</div>';

      h += '<div class="prof-card" style="margin-top:14px"><div class="set-t">Leaderboard &amp; Peringkat</div><div class="set-s" style="margin-bottom:10px">Lihat takhta 3 penguasa Aura musim ini dan posisi kamu.</div>' +
        '<button class="btn-sketch" style="width:100%" data-act="go-lb">Buka Leaderboard</button></div>';
    }
    return h + '</div>' + bottomNav();
  }

  function loadLeaderboardData() {
    if (S.lbLoading) return;
    S.lbLoading = true;
    fetch('/api/leaderboard')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        S.lbLoading = false;
        S.lbLoaded = true;
        if (d && Array.isArray(d.users) && d.users.length) {
          S.lbUsers = d.users;
        }
      })
      .catch(function () { S.lbLoading = false; S.lbLoaded = true; });
  }

  function pageLeaderboard() {
    if (!S.lbLoaded && !S.lbLoading) loadLeaderboardData();
    var rawList = Array.isArray(S.lbUsers) ? S.lbUsers.slice() : [];
    var defAva = S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';

    if (S.user) {
      var foundMe = false;
      rawList = rawList.map(function (u) {
        if ((S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username)) {
          foundMe = true;
          return Object.assign({}, u, {
            name: S.user.name || u.name,
            username: S.user.username || u.username,
            ava: curAvatarUrl(),
            frame: curFrameCls(),
            aura: Math.max(Number(u.aura || 0), userAura())
          });
        }
        return u;
      });
      if (!foundMe) {
        var myAu = userAura();
        rawList.push({
          id: S.user.id || 0,
          rank: 1,
          name: S.user.name,
          username: S.user.username || '',
          ava: curAvatarUrl(),
          frame: curFrameCls(),
          aura: myAu,
          badge: myAu >= 50000 ? 'MYTHICAL' : myAu >= 12000 ? 'LEGENDARY' : myAu >= 5000 ? 'EPIC' : myAu >= 500 ? 'RARE' : 'HUNTER',
          bcls: myAu >= 50000 ? 'myth' : myAu >= 12000 ? 'leg' : myAu >= 5000 ? 'epic' : myAu >= 500 ? 'rare' : 'com'
        });
      }
    }

    rawList.sort(function (a, b) { return (Number(b.aura || 0) - Number(a.aura || 0)) || (Number(a.id || 0) - Number(b.id || 0)); });
    rawList.forEach(function (u, i) {
      u.rank = i + 1;
      if (!u.ava) u.ava = defAva;
      if (!u.frame) u.frame = 'fr-none';
    });

    var p1 = rawList[0] || null, p2 = rawList[1] || null, p3 = rawList[2] || null;
    var myRankObj = S.user ? rawList.filter(function (u) {
      return (S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username);
    })[0] : null;
    var myRankNum = myRankObj ? myRankObj.rank : '-';
    var myName = S.user ? S.user.name : 'Tamu FAHMZY';
    var myAva = curAvatarUrl();
    var myFrame = curFrameCls();

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Leaderboard</h1></div>' +
      '<p class="ob-sub">Pengguna asli terdaftar berdasarkan Aura musim ini dari aktivitas baca dan upvote komunitas. <button class="pf-link" style="display:inline;width:auto;color:var(--ac)" data-act="go-badge">Cara kerja Aura &rsaquo;</button></p>';

    h += '<div class="seg-switch"><button class="seg-btn ' + (S.lbTab === 'season' ? 'on' : '') + '" data-act="lbtab" data-v="season"><span>Musim ini</span></button>' +
      '<button class="seg-btn ' + (S.lbTab === 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="alltime"><span>Sepanjang masa</span></button></div>' +
      '<div class="mute" style="margin-bottom:6px">Musim 1 &bull; berakhir 31 Des 2026 &bull; ' + rawList.length + ' pengguna asli</div>';

    if (!rawList.length) {
      h += '<div class="empty">' + (S.lbLoading ? 'Memuat data pengguna asli...' : 'Belum ada pengguna terdaftar di database.') + '</div>';
    } else {
      function podCard(u, cls, rankNum, sz) {
        if (!u) {
          return '<div class="pod-col ' + cls + '" style="opacity:.45"><div class="pod-rank">' + rankNum + '</div>' +
            '<div style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:#171b22;margin:4px auto"></div>' +
            '<div class="pod-name">Kosong</div><div class="pod-aura">-</div></div>';
        }
        return '<div class="pod-col ' + cls + '"><div class="pod-rank">' + rankNum + '</div>' +
          '<div style="display:flex;justify-content:center;margin:4px 0 6px">' + renderAvaWithFrame(u.ava, u.frame, sz) + '</div>' +
          '<div class="pod-name" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px"><span>' + esc(u.name) + '</span>' + '</div>' +
          '<span class="mbadge ' + u.bcls + '" style="margin-top:4px">' + esc(u.badge) + '</span>' +
          '<div class="pod-aura">' + Number(u.aura || 0).toLocaleString('id-ID') + '</div></div>';
      }

      h += '<div class="podium-wrap">' +
        podCard(p2, 'r2', 2, 54) +
        podCard(p1, 'r1', 1, 64) +
        podCard(p3, 'r3', 3, 54) +
        '</div>';

      if (rawList.length > 3) {
        h += '<div class="sec"><span class="mute">RANK &bull; PENGGUNA</span><span class="mute">AURA</span></div>';
        h += rawList.slice(3).map(function (u) {
          return '<div class="lb-row"><span class="lb-num">' + u.rank + '</span>' +
            renderAvaWithFrame(u.ava, u.frame, 42) +
            '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(u.name) + '</span>' + ' <span class="mbadge ' + u.bcls + '">' + esc(u.badge) + '</span></div></div>' +
            '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + Number(u.aura || 0).toLocaleString('id-ID') + '</b></div>';
        }).join('');
      }
    }

    h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">' + myRankNum + '</span>' +
      renderAvaWithFrame(myAva, myFrame, 42) +
      '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px;display:flex;align-items:center;flex-wrap:wrap;gap:4px"><span>' + esc(myName) + '</span>' + ' <span class="mbadge com">KAMU</span></div>' +
      '<div class="ch-sub">Kumpulkan upvote &amp; baca chapter untuk naik peringkat</div></div>' +
      '<b style="font-family:var(--head);font-size:19px;color:var(--ac)">' + userAura().toLocaleString('id-ID') + '</b></div>';

    return h + '</div>' + bottomNav();
  }


  function renderOnboarding() {
    var step = S.obStep || 1, u = S.user || {}, ava = S.obAvatar || u.avatar || S.profile || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSIzNSUiIGN5PSIyNSUiIHI9IjgwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzIzMzIzYSIvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3RvcC1jb2xvcj0iIzExMTYxZCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSJ1cmwoI2cpIi8+PHRleHQgeD0iNTAlIiB5PSI1NiUiIGRvbWluYW50LWJhc2VsaW5lPSJtaWRkbGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjU0IiBmaWxsPSIjNGZkMWM1Ij5GPC90ZXh0Pjwvc3ZnPg==';
    var h = '<div class="wrap page-anim"><div class="ob-top"><b>FAHMZY ID</b><span>Langkah ' + step + ' dari 4</span></div>' +
      '<div class="ob-bars">' + [1, 2, 3, 4].map(function (i) { return '<div class="ob-bar ' + (i <= step ? 'on' : '') + '"></div>'; }).join('') + '</div>';
    if (step === 1) {
      h += '<h1 class="ob-title">Halo, pembaca baru.</h1><p class="ob-sub">Satu pertanyaan dulu, biar profil kamu langsung siap dipakai di Komunitas &amp; Pustaka.</p>' +
        '<button class="ob-opt ' + (S.obChoice === 'old' ? 'on' : '') + '" data-act="ob-choice" data-v="old"><span class="ob-radio"></span><div><div class="ch-name">Iya, aku punya data bacaan</div><div class="ch-sub">Sinkronkan bookmark dan riwayat baca di perangkat ini.</div></div></button>' +
        '<button class="ob-opt ' + (S.obChoice === 'new' ? 'on' : '') + '" data-act="ob-choice" data-v="new"><span class="ob-radio"></span><div><div class="ch-name">Baru banget, mulai dari nol</div><div class="ch-sub">Langsung bikin profil dan atur selera baca kamu.</div></div></button>' +
        '<button class="btn-sketch" style="width:100%;margin-top:12px" data-act="ob-next" data-v="2">Lanjut</button>';
    } else if (step === 2) {
      h += '<h1 class="ob-title">Pilih username kamu</h1><p class="ob-sub">Nama ini yang muncul saat kamu chat di Komunitas dan komentar komik.</p>' +
        '<label class="otp-lbl">Nama Tampilan</label><input class="otp-inp" id="obName" value="' + esc(S.obName || u.name || '') + '" placeholder="Nama kamu">' +
        '<label class="otp-lbl">Username (@)</label><input class="otp-inp" id="obUser" value="' + esc(S.obUser || u.username || '') + '" placeholder="username">' +
        '<div class="ob-ava-row"><div style="display:flex;align-items:center;gap:10px"><img class="ob-ava-img" src="' + esc(ava) + '" alt=""><div><div class="ch-name">Foto profil</div><div class="ch-sub">JPG, PNG atau WebP</div></div></div>' +
        '<label class="btn-sketch dark" style="padding:6px 12px;font-size:16px">Ganti<input type="file" id="avaPick" accept="image/*" hidden></label></div>' +
        '<button class="btn-sketch" style="width:100%;margin-top:10px" data-act="ob-next" data-v="3">Simpan &amp; Lanjut</button>';
    } else if (step === 3) {
      var genres = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Game', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      h += '<h1 class="ob-title">Kamu suka baca apa?</h1><p class="ob-sub">Pilih minimal 3 genre (' + S.obGenres.length + ' dipilih).</p>' +
        '<div class="genre-grid">' + genres.map(function (g) { return '<button class="g-chip ' + (S.obGenres.indexOf(g) >= 0 ? 'on' : '') + '" data-act="ob-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<button class="btn-sketch" style="width:100%" ' + (S.obGenres.length < 3 ? 'disabled' : '') + ' data-act="ob-next" data-v="4">Lanjut</button>';
    } else {
      h += '<h1 class="ob-title">Kamu udah siap, ' + esc(S.obName || u.name || 'Pembaca') + '.</h1><p class="ob-sub">Profil kamu sudah tersimpan di database. Semua fitur Komunitas &amp; Pustaka terbuka penuh.</p>' +
        '<div class="prof-card"><div class="prof-hero"><img class="prof-pic" src="' + esc(ava) + '" alt=""><div><div class="prof-name">' + esc(S.obName || u.name || '') + '</div>' +
        '<div class="prof-handle">@' + esc(S.obUser || u.username || '') + '</div><div class="prof-join">' + esc(S.obGenres.join(', ') || 'Semua genre') + '</div></div></div></div>' +
        '<button class="btn-sketch" style="width:100%" data-act="ob-finish">Mulai Baca</button>';
    }
    return h + '</div>';
  }

  

  var COMM_GROUPS = [
    { label: 'INFO', items: [
      { id: 'pengumuman', name: 'pengumuman', sub: 'Pembaruan server dan rilis komik terbaru', ico: 'mega' },
      { id: 'info-komik', name: 'info-komik', sub: 'Jadwal update dan status serial', ico: 'book' },
      { id: 'rules', name: 'rules', sub: 'Tata tertib diskusi komunitas FAHMZY', ico: 'shield' },
      { id: 'leaderboard', name: 'Leaderboard', sub: 'Podium 3 penguasa Aura musim ini', ico: 'star', goLb: true }
    ]},
    { label: 'UMUM', items: [
      { id: 'umum', name: 'umum', sub: 'Obrolan santai seputar manhwa dan manga', ico: 'chat', hash: true },
      { id: 'rekomendasi', name: 'rekomendasi', sub: 'Tukar judul bacaan wajib minggu ini', ico: 'layers', hash: true },
      { id: 'teori-spoiler', name: 'teori-spoiler', sub: 'Bahas alur cerita dan prediksi chapter depan', ico: 'eye', hash: true },
      { id: 'fanart', name: 'fanart', sub: 'Karya ilustrasi dan editan karakter', ico: 'pen', hash: true },
      { id: 'off-topic', name: 'off-topic', sub: 'Diskusi bebas di luar topik komik', ico: 'grid', hash: true },
      { id: 'bt-bt-bt-bt', name: 'bt-bt-bt-bt', sub: 'Pojok gabut tengah malam', ico: 'zap', hash: true }
    ]},
    { label: 'DUKUNGAN', items: [
      { id: 'respon-aduan', name: 'respon-aduan', sub: 'Laporan halaman rusak atau gambar gagal muat', ico: 'flag', hash: true },
      { id: 'bantuan', name: 'bantuan', sub: 'Panduan penggunaan FAHMZY MANGA', ico: 'help' }
    ]}
  ];

  var FORUM_CATS = [
    { id: 'f_pengumuman', title: 'Pengumuman', cnt: 'Buka diskusi', ico: 'mega' },
    { id: 'f_infokomik', title: 'Info Komik', cnt: 'Buka diskusi', ico: 'book' },
    { id: 'f_tanya', title: 'Tanya', cnt: 'Buka diskusi', ico: 'help' },
    { id: 'f_teori', title: 'Teori', cnt: 'Buka diskusi', ico: 'eye' },
    { id: 'f_rekomendasi', title: 'Rekomendasi', cnt: 'Buka diskusi', ico: 'star' },
    { id: 'f_offtopic', title: 'Off-topic', cnt: 'Buka diskusi', ico: 'coffee' },
    { id: 'f_polling', title: 'Polling', cnt: 'Buka diskusi', ico: 'poll' },
    { id: 'f_review', title: 'Review', cnt: 'Buka diskusi', ico: 'layers' }
  ];

  function pageKomunitas() {
    if (S.croom) {
      var roomObj = null;
      COMM_GROUPS.forEach(function (g) { g.items.forEach(function (it) { if (it.id === S.croom) roomObj = it; }); });
      FORUM_CATS.forEach(function (fc) { if (fc.id === S.croom) roomObj = { name: fc.title, sub: fc.cnt }; });
      var dmName = '';
      try { dmName = sessionStorage.getItem('fz_dm_name') || ''; } catch (e) {}
      var isDm = String(S.croom || '').indexOf('dm_') === 0;
      var rTitle = roomObj ? roomObj.name : (isDm ? (dmName || 'Chat teman') : S.croom);
      return '<div class="fzc-page"><div class="room-head"><button class="ib" data-act="cback" aria-label="Kembali">' + ic('back') + '</button>' +
        '<div style="min-width:0;flex:1"><div class="ch-name">' + (roomObj && roomObj.hash ? '# ' : '') + esc(rTitle) + '</div>' +
        '<div class="ch-sub">' + esc(roomObj ? roomObj.sub : (isDm ? 'Pesan pribadi terenkripsi' : 'Ruang diskusi')) + '</div></div></div>' +
        '<div class="fzc-feed" id="fzcFeed" aria-live="polite"></div><div class="fzc-composer" id="fzcComposer"></div></div>';
    }
    var h = topBar() + '<div class="wrap page-anim">';

    h += '<div class="seg-switch"><button class="seg-btn ' + (S.ctab === 'chat' ? 'on' : '') + '" data-act="ctab" data-v="chat">' + cic('chat') + '<span>Chat</span></button>' +
      '<button class="seg-btn ' + (S.ctab === 'forum' ? 'on' : '') + '" data-act="ctab" data-v="forum">' + cic('layers') + '<span>Forum</span></button></div>';

    if (S.ctab !== 'forum') {
      h += '<div id="fzFriendsMount" class="fz-friends"></div>';
    }

    if (S.ctab === 'forum') {
      h += '<div id="fzForumMount"></div>';
      return h + '</div>' + bottomNav();
    }

    COMM_GROUPS.forEach(function (g, gi) {
      h += '<div class="comm-grp-lbl">' + esc(g.label) + '</div><div class="comm-box ' + (gi % 2 ? 'alt' : '') + '">';
      g.items.forEach(function (it) {
        h += '<button class="ch-row" data-act="' + (it.goLb ? 'go-lb' : 'croom') + '" data-v="' + esc(it.id) + '">' +
          (it.hash ? '<span class="rank" style="font-size:21px;width:16px;text-align:center">#</span>' : '') +
          '<span class="ch-ico">' + cic(it.ico) + '</span>' +
          '<div style="min-width:0;flex:1"><div class="ch-name">' + esc(it.name) + '</div><div class="ch-sub">' + esc(it.sub) + '</div></div>' +
          '<span class="ch-end">' + (!S.user && !it.goLb ? cic('lock') : ic('next')) + '</span></button>';
      });
      h += '</div>';
    });
    return h + '</div>' + bottomNav();
  }

  function tglItem(key, title, sub) {
    var on = !!S.prefs[key];
    return '<div class="tgl-row"><div style="min-width:0;flex:1"><div class="set-t" style="font-size:19px">' + esc(title) + '</div>' +
      (sub ? '<div class="set-s">' + esc(sub) + '</div>' : '') + '</div>' +
      '<button class="sw ' + (on ? 'on' : '') + '" data-act="tgl-pref" data-v="' + esc(key) + '" aria-label="' + esc(title) + '"><i></i></button></div>';
  }

  function pageSettings() {
    var sub = S.setSub || '';
    var h = topBar() + '<div class="wrap page-anim">';
    if (!sub) {
      h += '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Pengaturan</h1></div>' +
        '<div class="set-list">' +
        '<button class="set-item" data-act="set-sub" data-v="akun"><div><div class="set-t">Akun</div><div class="set-s">Username, foto, bingkai &amp; banner profil</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="baca"><div><div class="set-t">Baca</div><div class="set-s">Mode, lebar, dan lanjut otomatis</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="notif"><div><div class="set-t">Notifikasi</div><div class="set-s">Chapter baru, komentar, pengumuman</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="privasi"><div><div class="set-t">Privasi</div><div class="set-s">Siapa yang bisa lihat aktivitas kamu</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="selera"><div><div class="set-t">Selera baca</div><div class="set-s">Genre dan tema favorit kamu buat beranda</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="go-badge"><div><div class="set-t">Aura &amp; 41 Badge</div><div class="set-s">Lihat tangga Hunter dan koleksi lencana</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="go-panduan"><div><div class="set-t">Panduan</div><div class="set-s">Cara pakai fitur FAHMZY MANGA</div></div>' + cic('ext') + '</button>' +
        ((S.user && S.user.admin) ? '<button class="set-item" data-act="go-admin-logs"><div><div class="set-t">Log akses</div><div class="set-s">Login, chapter, perangkat, dan kota</div></div>' + ic('next') + '</button>' : '') +
        '</div></div>' + bottomNav();
      return h;
    }

    var titles = { akun: 'Akun', baca: 'Baca', notif: 'Pengaturan notifikasi', privasi: 'Privasi', selera: 'Selera baca' };
    h += '<div class="set-head"><button class="ib" data-act="set-sub" data-v="" aria-label="Kembali">' + ic('back') + '</button><h1>' + esc(titles[sub] || 'Pengaturan') + '</h1></div>';

    if (sub === 'akun') {
      if (!S.user) {
        h += '<div class="gate-box"><div class="gate-title">Masuk dulu untuk mengatur akun</div><div class="gate-sub">Login atau daftar pakai OTP Gmail untuk mengubah profil kamu.</div>' +
          '<button class="btn-sketch" data-act="go-otp">Masuk / Daftar</button></div>';
      } else {
        var ava = curAvatarUrl(), fr = curFrameCls();
        var frObj = FRAMES.filter(function (x) { return x.id === fr; })[0] || FRAMES[0];
        var photoThumb = '<img class="fz-akun-thumb" src="' + esc(ava) + '" alt="">';
        h += '<div class="fz-akun-card"><div class="fz-akun-main">' + photoThumb +
          '<div><div class="set-t">Foto profil</div><div class="set-s">JPG, PNG atau WebP, maks 5 MB</div></div></div>' +
          '<button type="button" class="fz-akun-btn" data-act="pick-photo">Ganti</button></div>' +
          '<input type="file" id="avaPick" accept="image/jpeg,image/png,image/webp" hidden>' +

          '<div class="fz-akun-card"><div class="fz-akun-main">' + renderAvaWithFrame(ava, fr, 46) +
          '<div><div class="set-t">Avatar &amp; bingkai</div><div class="set-s">Foto kamu · ' + esc(frObj.name || 'Tanpa bingkai') + '</div></div></div>' +
          '<button type="button" class="fz-akun-btn" data-act="open-avam" data-v="frame">Pilih</button></div>' +

          '<div class="fz-akun-card"><div class="fz-akun-main"><div class="fz-akun-banner">' +
          (S.user.banner ? '<img src="' + esc(S.user.banner) + '" alt="">' : '') +
          '</div><div><div class="set-t">Banner profil</div><div class="set-s">JPG atau PNG, rasio 3:1, maksimal 4 MB</div></div></div>' +
          '<button type="button" class="fz-akun-btn" data-act="pick-banner">Ganti</button></div>' +
          '<input type="file" id="bnPick" accept="image/jpeg,image/png,image/webp" hidden>' +

          akunField('name', 'Nama', S.user.name, 'Nama ini yang tampil di profil kamu.') +
          akunField('user', 'Username', '@' + (S.user.username || ''), 'Huruf, angka, dan garis bawah. 3 sampai 18 karakter.') +
          bioField();
        if (S.acctMsg) h += '<div class="fz-fr-note">' + esc(S.acctMsg) + '</div>';
      }
    } else if (sub === 'baca') {
      h += '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">MODE BACA</div>' +
        '<div class="mode-3">' +
        '<button class="m-card ' + ((S.prefs.readMode || 'auto') === 'auto' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="auto"><span>Otomatis</span></button>' +
        '<button class="m-card ' + (S.prefs.readMode === 'scroll' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="scroll"><span>Scroll</span></button>' +
        '<button class="m-card ' + (S.prefs.readMode === 'book' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="book"><span>Buku</span></button></div>' +
        '<div class="set-s">Otomatis: manga memakai Mode buku, manhwa dan manhua memakai gulir.</div></div>' +
        '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">LEBAR HALAMAN</div>' +
        '<div class="mode-2">' +
        '<button class="m-card ' + (S.prefs.pageWidth === 'fit' ? 'on' : '') + '" data-act="set-pref" data-k="pageWidth" data-v="fit"><span>Pas layar</span></button>' +
        '<button class="m-card ' + (S.prefs.pageWidth === 'wide' ? 'on' : '') + '" data-act="set-pref" data-k="pageWidth" data-v="wide"><span>Lebar</span></button></div></div>' +
        '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">LANJUT OTOMATIS</div>' +
        tglItem('autoNext', 'Infinity Chapter', 'Habis chapter ini, lanjut sendiri ke chapter berikutnya') +
        '<div class="set-s">Jeda sebelum lanjut</div><div class="mode-3">' +
        '<button class="m-card ' + (S.prefs.autoDelay === 0 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="0"><span>Instan</span></button>' +
        '<button class="m-card ' + (S.prefs.autoDelay === 3 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="3"><span>3 dtk</span></button>' +
        '<button class="m-card ' + (S.prefs.autoDelay === 5 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="5"><span>5 dtk</span></button></div></div>';
    } else if (sub === 'notif') {
      h += tglItem('notifAll', 'Semua notifikasi', 'Setelan dasar buat semua notifikasi dari FAHMZY') +
        tglItem('notifPush', 'Notifikasi push', 'Kirim notifikasi ke perangkat ini') +
        '<div class="comm-grp-lbl">JENIS NOTIFIKASI</div>' +
        tglItem('notifCh', 'Chapter baru', 'Dari manga yang notifikasinya kamu nyalakan') +
        tglItem('notifNew', 'Seri baru', 'Info rilis judul manga/manhwa baru') +
        tglItem('notifReply', 'Balasan', 'Saat komentar kamu dibalas pembaca lain') +
        tglItem('notifLike', 'Suka', 'Saat komentar atau review kamu disukai') +
        tglItem('notifMention', 'Mention', 'Saat @username kamu disebut di komunitas');
    } else if (sub === 'privasi') {
      h += tglItem('privBm', 'Bookmark terlihat publik', 'Kalau dimatiin, tab Bookmark disembunyiin') +
        tglItem('privRev', 'Review terlihat publik', 'Kalau dimatiin, review kamu disembunyiin dari profil') +
        tglItem('privCom', 'Komentar terlihat publik', 'Kalau dimatiin, tab Komentar disembunyiin') +
        '<p class="fz-legal-note"><a href="/privasi" data-go="/privasi">Baca Kebijakan Privasi</a></p>';
    } else if (sub === 'selera') {
      var genres = ['Action', 'Adult', 'Adventure', 'Comedy', 'Crime', 'Demon', 'Drama', 'Fantasy', 'Game', 'Harem', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Medical', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Seinen', 'Shounen', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      var temas = ['Aliens', 'Animals', 'Cooking', 'Cultivation', 'Delinquents', 'Demons', 'Ghosts', 'Mafia', 'Military', 'Monsters', 'Office Workers', 'Post-Apocalyptic', 'Regression', 'Reincarnation', 'Revenge', 'Survival', 'System/Status', 'Time Travel', 'Vampires'];
      var curG = (S.user && S.user.genres) ? S.user.genres : S.obGenres;
      h += '<div class="comm-grp-lbl" style="margin-top:0">GENRE</div><div class="genre-grid">' +
        genres.map(function (g) { return '<button class="g-chip ' + (curG.indexOf(g) >= 0 ? 'on' : '') + '" data-act="tgl-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') +
        '</div><div class="comm-grp-lbl">TEMA</div><div class="genre-grid">' +
        temas.map(function (g) { return '<button class="g-chip ' + (curG.indexOf(g) >= 0 ? 'on' : '') + '" data-act="tgl-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') +
        '</div>';
    }

    return h + '</div>' + bottomNav();
  }

  function pagePrivasi() {
    return topBar() + '<div class="wrap page-anim fz-legal">' +
      '<h1>Kebijakan Privasi</h1>' +
      '<p>FAHMZY Manga mencatat data terbatas untuk keamanan akun dan pencegahan pembajakan, sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>' +
      '<h2>Data yang dicatat</h2>' +
      '<p>Saat kamu masuk, kami mencatat peristiwa login. Saat sebuah chapter dibuka, kami mencatat judul dan chapter itu. Chapter tetap bisa dibaca tanpa login.</p>' +
      '<p>Server mencatat alamat IP, merek dan model perangkat, sistem operasi, versi OS, peramban, serta perkiraan kode negara, nama negara, wilayah, dan kota dari alamat IP. Jika kamu sudah masuk, catatan itu dihubungkan ke akunmu.</p>' +
      '<h2>Yang tidak kami ambil</h2>' +
      '<p>Kami tidak meminta lokasi GPS dan tidak memakai lokasi perangkat secara diam-diam. Perkiraan lokasi hanya sampai tingkat kota.</p>' +
      '<h2>Lama penyimpanan</h2>' +
      '<p>Log akses disimpan paling lama 90 hari, lalu dihapus. Pengguna lain tidak dapat membaca log ini.</p>' +
      '<p><a href="mailto:fahmiakbar097@gmail.com">fahmiakbar097@gmail.com</a></p>' +
      '</div></div>' + bottomNav();
  }

  function pageAdminLogs() {
    return topBar() + '<div class="wrap page-anim">' +
      '<h1 class="fz-legal">Log akses</h1>' +
      '<p class="fz-legal-note">Hanya admin. Filter dengan user id, IP, atau judul.</p>' +
      '<input class="otp-inp" id="fzLogFilter" placeholder="user id, IP, atau judul">' +
      '<button class="btn-sketch" data-act="admin-logs" style="width:100%;margin:8px 0">Tampilkan</button>' +
      '<div id="fzLogList" class="fz-log-list">Memuat...</div>' +
      '</div>' + bottomNav();
  }

  function loadAdminLogs() {
    var box = document.getElementById('fzLogList');
    if (!box || !window.FZAccess) return;
    var inp = document.getElementById('fzLogFilter');
    window.FZAccess.adminLogs(inp ? inp.value : '').then(function (d) {
      if (!d || !d.ok) { box.textContent = 'Log hanya bisa dibuka admin.'; return; }
      var rows = d.logs || [];
      if (!rows.length) { box.textContent = 'Belum ada log.'; return; }
      box.innerHTML = rows.map(function (r) {
        var who = r.user_id || 'tamu';
        var place = [r.approx_city, r.approx_region, r.approx_country, r.approx_country_code].filter(Boolean).join(', ');
        var device = [r.device_brand, r.device_model, r.os, r.os_version, r.browser].filter(Boolean).join(' · ');
        return '<div class="fz-log-row' + (r.suspicious ? ' bad' : '') + '"><b>' + esc(r.event) + (r.suspicious ? ' · mencurigakan' : '') + '</b>' +
          '<span>' + esc(r.created_at || '') + '</span>' +
          '<span>' + esc(who) + ' · ' + esc(r.ip || '-') + '</span>' +
          '<span>' + esc(device || '-') + '</span>' +
          '<span>' + esc(place || '-') + '</span>' +
          '<span>' + esc((r.manga_id || '') + ' ' + (r.chapter_id || '')) + '</span></div>';
      }).join('');
    }).catch(function () { box.textContent = 'Log gagal dimuat.'; });
  }

  function pagePanduan() {
    var q = S.faqQ.trim().toLowerCase();
    var cats = [
      { ico: 'book', t: 'Halaman baca', s: 'Mode baca, auto-scroll, komentar, dan lapor chapter', cnt: '7' },
      { ico: 'layers', t: 'Detail komik', s: 'Bookmark, notif chapter baru, rating, dan review', cnt: '6' },
      { ico: 'user', t: 'Profil & akun', s: 'Aura, lencana, bingkai avatar, privasi, notifikasi', cnt: '10' },
      { ico: 'chat', t: 'Komunitas', s: 'Postingan, atur gambar, dan Chat', cnt: '2' }
    ];
    var faqs = [
      { q: 'Apa itu Aura dan bagaimana cara meningkatkannya?', a: 'Aura adalah poin keaktifan pembaca FAHMZY MANGA. Kamu mendapatkan Aura setiap kali membaca chapter baru, memberi rating/review, atau mendapat upvote di Komunitas.' },
      { q: 'Apakah semua bingkai avatar gratis?', a: 'Ya, seluruh 56 bingkai avatar di FAHMZY MANGA terbuka gratis untuk semua akun tanpa biaya atau langganan.' },
      { q: 'Mode baca Gulir vs Halaman apa bedanya?', a: 'Mode Gulir memanjang ke bawah cocok untuk Manhwa dan Manhua webtoon, sedangkan mode Halaman membagi per lembar cocok untuk Manga Jepang.' },
      { q: 'Bisa baca tanpa akun?', a: 'Bisa, kamu tetap dapat membaca seluruh komik secara gratis. Akun OTP Gmail diperlukan untuk sinkronisasi bookmark, riwayat baca, bingkai avatar, dan chat komunitas.' }
    ].filter(function (f) { return !q || f.q.toLowerCase().indexOf(q) >= 0 || f.a.toLowerCase().indexOf(q) >= 0; });

    var h = topBar() + '<div class="wrap page-anim">' +
      '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Panduan</h1></div>' +
      '<p class="ob-sub">Cara pakai FAHMZY MANGA, dari baca chapter, kelola pustaka, hingga diskusi komunitas.</p>' +
      '<input class="otp-inp" id="faqQ" value="' + esc(S.faqQ) + '" placeholder="Cari panduan...">' +
      '<div class="set-list" style="margin-bottom:18px">' + cats.map(function (c) {
        return '<div class="set-item"><div style="display:flex;align-items:center;gap:12px"><span class="ch-ico">' + (I[c.ico] ? ic(c.ico) : cic(c.ico)) + '</span>' +
          '<div><div class="set-t">' + esc(c.t) + '</div><div class="set-s">' + esc(c.s) + '</div></div></div><span class="mute">' + c.cnt + '</span></div>';
      }).join('') + '</div>' +
      '<div class="sec"><span class="pill">Pertanyaan yang sering muncul</span></div>' +
      faqs.map(function (f, idx) {
        var open = S.faqOpen === idx;
        return '<div class="faq-item"><button class="faq-q" data-act="faq-tgl" data-v="' + idx + '"><span>' + esc(f.q) + '</span><span>' + (open ? '-' : '+') + '</span></button>' +
          (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') + '</div>';
      }).join('') +
      '<div class="prof-card" style="margin-top:16px"><div class="set-t">Masih bingung?</div><div class="set-s" style="margin-bottom:12px">Hubungi tim support FAHMZY MANGA langsung di kanal aduan.</div>' +
      '<button class="btn-sketch" style="width:100%" data-act="go-support">Hubungi support</button></div>' +
      '</div>' + bottomNav();
    return h;
  }

  function pageProfil() {
    if (S.user && S.obStep > 0) return renderOnboarding();
    var badgeUid = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
    if (badgeUid && window.FZBadges && !S.badgesReady) {
      S.badgesReady = true;
      window.FZBadges.load([badgeUid]).then(function () { render(); }).catch(function () {});
    }
    var h = topBar() + '<div class="wrap page-anim"><div class="prof-head">Profil</div>';
    if (S.user) {
      var bm = store.get('fm_bm', []), hist = store.get('fm_hist', []);
      var ava = curAvatarUrl(), fr = curFrameCls();
      var aura = userAura();
      var pct = Math.min(100, Math.round((aura / 500) * 100));
      h += '<div class="prof-card prof-card-user">' +
        '<div class="prof-banner">' + (S.user.banner ? '<img src="' + esc(S.user.banner) + '" style="object-position:50% ' + (S.user.bannerY != null ? S.user.bannerY : 50) + '%" alt="">' : '') + '</div>' +
        '<div class="prof-hero"><div class="prof-ava-hit" data-act="open-avam" data-v="frame">' + renderAvaWithFrame(ava, fr, 60) + '</div>' +
        '<div style="min-width:0;flex:1"><div class="prof-name">' + esc(S.user.name) + userMiniBadges() + '</div>' +
        '<div class="prof-handle">@' + esc(S.user.username) + '</div>' +
        '<div class="prof-join">' + esc(S.user.email) + ' &bull; Terverifikasi OTP</div>' +
        (curBio() ? '<div class="fz-bio-read">' + esc(curBio()) + '</div>' : '') + '</div></div>' +
        '<div class="row2" style="margin-bottom:0">' +
        '<button class="btn-sketch dark" data-act="open-avam" data-v="frame">Ubah Avatar &amp; Bingkai</button>' +
        '<button class="btn-sketch dark" data-act="go-settings">Pengaturan</button></div>' +
        '<div style="margin-top:8px"><button class="btn-sketch" data-act="share-profile">Bagikan profil</button></div>' +
        '<div class="fz-lencana-block"><div class="sec"><b>LENCANA</b><a href="/lencana" data-go="/lencana">Katalog</a></div>' + (window.FZBadges ? window.FZBadges.grid(window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '') : '') + '</div>' +
        '<div style="margin-top:8px"><button class="btn" data-act="otp-logout">Keluar Akun</button></div></div>';

      h += '<div class="stat-4"><div class="s4-box"><b>' + hist.length + '</b><span>Riwayat</span></div>' +
        '<div class="s4-box"><b>' + bm.length + '</b><span>Bookmark</span></div>' +
        '<div class="s4-box"><b>0</b><span>Review</span></div>' +
        '<div class="s4-box"><b>0</b><span>Komentar</span></div></div>';

      h += '<div class="aura-box" data-act="go-badge" style="cursor:pointer"><div class="aura-top"><b style="font-family:var(--head);font-size:21px;color:var(--ac)">' + aura + ' Aura</b><span class="mute">Lihat 41 Badge &rsaquo;</span></div>' +
        '<div class="aura-bar"><div class="aura-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="mute">' + Math.max(0, 500 - aura) + ' aura lagi buat naik ke Hunter E-Rank</div></div>';

      h += '<div class="lib-tabs"><button class="lib-tab ' + (S.ptab === 'bm' ? 'on' : '') + '" data-act="ptab" data-v="bm">Bookmark</button>' +
        '<button class="lib-tab ' + (S.ptab === 'post' ? 'on' : '') + '" data-act="ptab" data-v="post">Postingan</button>' +
        '<button class="lib-tab ' + (S.ptab === 'comm' ? 'on' : '') + '" data-act="ptab" data-v="comm">Komentar</button></div>';

      if (S.ptab === 'bm') {
        var mine = S.series.filter(function (s) { return bm.indexOf(s.id) >= 0; });
        h += mine.length ? '<div class="grid">' + mine.map(card).join('') + '</div>' : '<div class="empty">Belum ada bookmark.</div>';
      } else {
        h += '<div class="empty">Belum ada aktivitas di tab ini.</div>';
      }
    } else if (S.showAuth) {
      h += renderAuthBox() + '<div style="margin-top:10px;text-align:center"><button class="pf-link" style="text-align:center" data-act="hide-auth">Batal</button></div>';
    } else {
      h += '<div class="prof-gate"><div class="prof-ava">' + ic('user') + '</div>' +
        '<div class="gate-title">Kamu belum masuk</div>' +
        '<div class="gate-sub">Masuk dengan akun kamu atau daftar pakai OTP Gmail untuk membuka semua fitur.</div>' +
        '<button class="btn-sketch" style="min-width:140px" data-act="show-auth">Masuk / Daftar</button></div>';
    }
    return h + '<section class="fz-about fz-about-visible"><h2>Tentang FAHMZY Manga</h2><p>FAHMZY Manga adalah situs baca manga, manhwa, dan manhua bahasa Indonesia. Pembaca bisa mencari judul, menyimpan bacaan di Pustaka, dan mengobrol di Komunitas.</p></section>' + footerBlock() + '</div>' + bottomNav();
  }

  function openNotifSheet() {
    var latest = S.series.slice(0, 5);
    var h = '<div class="box"><div class="sec"><span class="pill">Notifikasi</span><button class="pf-link" style="width:auto" data-act="close-sheet">Tutup</button></div>' +
      '<div class="lib-tabs" style="grid-template-columns:repeat(4,1fr);margin-bottom:10px">' +
      '<button class="lib-tab ' + (S.ntab === 'all' ? 'on' : '') + '" data-act="ntab" data-v="all">Semua</button>' +
      '<button class="lib-tab ' + (S.ntab === 'komik' ? 'on' : '') + '" data-act="ntab" data-v="komik">Komik</button>' +
      '<button class="lib-tab ' + (S.ntab === 'comm' ? 'on' : '') + '" data-act="ntab" data-v="comm">Komunitas</button>' +
      '<button class="lib-tab ' + (S.ntab === 'akun' ? 'on' : '') + '" data-act="ntab" data-v="akun">Akun</button></div>';
    if (S.ntab === 'akun') {
      h += '<div class="empty">Belum ada notifikasi akun.</div>';
    } else {
      if (S.ntab === 'all' || S.ntab === 'comm') {
        h += '<div class="notif-row"><div class="notif-badge">' + cic('chat') + '</div><div><div class="ch-name" style="font-size:18px">Admin FAHMZY menyapa semua di chat</div><div class="ch-sub">Komunitas &bull; info-komik</div></div></div>';
      }
      if (S.ntab === 'all' || S.ntab === 'komik') {
        h += latest.map(function (s) {
          return '<a class="notif-row" href="/series/" data-go="/series/">' +
            (s.cover ? '<img src="' + esc(img(s.cover, s)) + '" alt="">' : '') +
            '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:18px">' + esc(s.title) + '</div><div class="ch-sub">Seri baru sudah bisa dibaca</div></div>' +
            '<span class="nw" style="background:var(--ac);color:var(--ac-d);padding:3px 10px;border-radius:8px;font-family:var(--head);font-weight:700">Baca</span></a>';
        }).join('');
      }
    }
    sheet.innerHTML = h + '</div>';
    openSheet();
  }

  function openRateSheet(sid) {
    var cur = (seriesSocial[sid] && seriesSocial[sid].myRate) || 0;
    var stars = [1, 2, 3, 4, 5].map(function (n) {
      return '<button class="star-btn ' + (n <= cur ? 'on' : '') + '" data-act="set-rate" data-sid="' + esc(sid) + '" data-v="' + n + '">' + cic('star') + '</button>';
    }).join('');
    sheet.innerHTML = '<div class="box" style="text-align:center"><div class="sec"><span class="pill">Beri Rating</span><button class="pf-link" style="width:auto" data-act="close-sheet">Tutup</button></div>' +
      '<p class="mute">Pilih nilai 1 sampai 5 bintang untuk komik ini.</p>' +
      '<div class="star-row">' + stars + '</div></div>';
    openSheet();
  }

  function findOrFetchSeries(rawId) {
    var id = String(rawId || '').trim();
    var dec = decodeURIComponent(id);
    var decLow = dec.toLowerCase();
    var hit = (S.series || []).filter(function (x) {
      return String(x.folder || '').toLowerCase() === decLow ||
             encodeURIComponent(String(x.folder || '')) === id ||
             String(x.id || '').toLowerCase() === decLow ||
             String(x.manga_id || '').toLowerCase() === decLow ||
             String(x.uuid || '').toLowerCase() === decLow ||
             String(x.slug || '').toLowerCase() === decLow;
    })[0];
    if (hit) return Promise.resolve(hit);
    if (!/^[0-9a-f-]{16,}$/i.test(dec)) return Promise.resolve(null);
    var isLocal = window.__fzIsLocalDevProxy();
    var apiBase = isLocal ? '/shngm-api' : 'https://api.shinigami.io/v1';
    return (window.__fzShiniFetch || function (b, p) { return fetch(b + p); })(apiBase, '/manga/detail/' + encodeURIComponent(dec))
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) {
        var d = (res && res.data) ? res.data : res;
        if (!d || !(d.manga_id || d.id || d.title)) return null;
        var mid = String(d.manga_id || d.id || dec);
        var cov = String(d.cover_image_url || d.cover_portrait_url || d.cover || '');
        if (cov && isLocal && /^https?:\/\//i.test(cov)) cov = '/shngm-img/' + encodeURIComponent(cov);
        var obj = {
          id: mid,
          manga_id: mid,
          title: String(d.title || dec),
          folder: String(d.title || dec),
          cover: cov,
          kind: (String(d.country_id || '').toUpperCase() === 'JP' ? 'Manga' : (String(d.country_id || '').toUpperCase() === 'CN' ? 'Manhua' : 'Manhwa')),
          status: Number(d.status) === 2 ? 'Completed' : 'Ongoing',
          rating: String(d.user_rate || d.rating || '8.6'),
          synopsis: String(d.description || d.synopsis || '').replace(/\s+/g, ' ').trim(),
          chapters: [],
          _needChapters: true
        };
        S.series.push(obj);
        return obj;
      })
      .catch(function () { return null; });
  }

  var seriesSocial = {};
  var seriesTouch = {};
  function seriesKey(s) {
    var folder = String((s && (s.folder || s.slug || s.title)) || '').trim();
    if (folder) return folder.slice(0, 180);
    return String((s && (s.manga_id || s.id)) || '').trim().slice(0, 180);
  }
  function seriesBase() {
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    return String(sb.url || '').replace(/\/+$/, '');
  }
  async function seriesRest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var headers = (window.FZAuth && window.FZAuth.headers) ? window.FZAuth.headers({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    var res = await f(seriesBase() + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: Object.assign(headers, (opts && opts.headers) || {}) }));
    var txt = await res.text(), data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!res.ok) throw new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status));
    return data;
  }
  function seriesWhen(iso) {
    var t = new Date(iso).getTime();
    if (!t) return '';
    var diff = Math.max(1, Math.floor((Date.now() - t) / 1000));
    if (diff < 60) return diff + ' detik lalu';
    if (diff < 3600) return Math.floor(diff / 60) + ' menit lalu';
    if (diff < 86400) return Math.floor(diff / 3600) + ' jam lalu';
    return Math.floor(diff / 86400) + ' hari lalu';
  }
  function seriesFace(row) {
    var url = row && row.avatar && /^https:\/\//.test(row.avatar) ? row.avatar : curAvatarUrl();
    if (!(row && row.avatar && /^https:\/\//.test(row.avatar))) {
      var ini = esc(String((row && row.display_name) || '?').charAt(0).toUpperCase());
      return '<span class="series-ava">' + ini + seriesFrame(row && row.frame) + '</span>';
    }
    return '<span class="series-ava"><img src="' + esc(url) + '" alt="" referrerpolicy="no-referrer">' + seriesFrame(row && row.frame) + '</span>';
  }
  function seriesFrame(frameId) {
    if (!frameId || frameId === 'fr-none' || frameId === 'none') return '';
    var list = window.FZ_FRAMES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === frameId) {
        var src = list[i].image || list[i].thumb || '';
        return src ? '<img class="series-frame" src="' + esc(src) + '" alt="">' : '';
      }
    }
    return '';
  }
  function seriesBadges(row) {
    if (row && row.is_admin) return '<span class="series-dewa">DEWA</span>';
    return '';
  }
  async function loadSeriesSocial(s, force) {
    var key = seriesKey(s);
    if (!key) return { key: '', comments: [], reviews: [], readers: [], summary: {}, myRate: 0, votes: {}, ready: true };
    if (!force && seriesSocial[key] && seriesSocial[key].ready) return seriesSocial[key];
    var pack = seriesSocial[key] || { key: key, comments: [], reviews: [], readers: [], summary: {}, myRate: 0, votes: {}, ready: false };
    seriesSocial[key] = pack;
    try {
      if (!seriesTouch[key]) {
        seriesTouch[key] = true;
        seriesRest('rpc/fahmzy_series_touch', { method: 'POST', body: JSON.stringify({ p_series: key }) }).catch(function () {});
      }
      var comments = await seriesRest('fahmzy_series_comments?series_id=eq.' + encodeURIComponent(key) + '&deleted=eq.false&select=*&order=created_at.desc&limit=80') || [];
      var reviews = await seriesRest('fahmzy_series_reviews?series_id=eq.' + encodeURIComponent(key) + '&deleted=eq.false&select=*&order=created_at.desc&limit=40') || [];
      var ids = comments.map(function (c) { return c.id; });
      var votes = ids.length ? await seriesRest('fahmzy_series_comment_votes?comment_id=in.(' + ids.join(',') + ')&select=comment_id,owner_id') || [] : [];
      var summaryRows = await seriesRest('rpc/fahmzy_series_summary', { method: 'POST', body: JSON.stringify({ p_series: key }) });
      var readers = await seriesRest('rpc/fahmzy_series_readers', { method: 'POST', body: JSON.stringify({ p_series: key }) }) || [];
      var myRate = 0;
      if (window.FZAuth && window.FZAuth.uid()) {
        var mine = await seriesRest('fahmzy_series_ratings?series_id=eq.' + encodeURIComponent(key) + '&owner_id=eq.' + encodeURIComponent(window.FZAuth.uid()) + '&select=rating&limit=1');
        myRate = mine && mine[0] ? Number(mine[0].rating) || 0 : 0;
      }
      var voteMap = {};
      var uid = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
      comments.forEach(function (c) {
        c.up = votes.filter(function (v) { return v.comment_id === c.id; }).length;
        if (uid && votes.some(function (v) { return v.comment_id === c.id && v.owner_id === uid; })) voteMap[c.id] = true;
      });
      pack.comments = comments;
      pack.reviews = reviews;
      pack.readers = readers;
      pack.summary = (summaryRows && summaryRows[0]) || {};
      pack.myRate = myRate;
      pack.votes = voteMap;
      pack.ready = true;
      pack.error = '';
    } catch (e) {
      pack.ready = true;
      pack.error = e.message || 'Data serial belum bisa dimuat.';
    }
    return pack;
  }

  function profileRest(path, opts) {
    return seriesRest(path, opts);
  }
  async function friendStateFor(targetKey) {
    if (!window.FZAuth || !window.FZAuth.uid() || !targetKey) return { label: 'Tambah teman', act: 'add' };
    var ensured = await profileRest('rpc/fahmzy_ensure_profile', { method: 'POST', body: '{}' });
    var me = ensured && ensured.user_key;
    if (!me) return { label: 'Tambah teman', act: 'add' };
    if (me === targetKey) return { label: 'Ini profil kamu', act: 'self' };
    var rows = await profileRest('fahmzy_friend_requests?or=(and(from_key.eq.' + encodeURIComponent(me) + ',to_key.eq.' + encodeURIComponent(targetKey) + '),and(from_key.eq.' + encodeURIComponent(targetKey) + ',to_key.eq.' + encodeURIComponent(me) + '))&select=id,from_key,to_key,status&order=id.desc&limit=5') || [];
    var hit = rows.filter(function (r) { return r.status === 'accepted' || r.status === 'pending'; })[0];
    if (!hit) return { label: 'Tambah teman', act: 'add', me: me };
    if (hit.status === 'accepted') return { label: 'Teman', act: 'friends', me: me, id: hit.id };
    if (hit.to_key === me) return { label: 'Terima', act: 'accept', me: me, id: hit.id };
    return { label: 'Permintaan terkirim', act: 'sent', me: me, id: hit.id };
  }
  function pagePublicProfile(username) {
    var uname = String(username || '').trim();
    return profileRest('fahmzy_public_profiles?username=eq.' + encodeURIComponent(uname) + '&select=user_key,display_name,username,avatar,frame,bio,banner&limit=1').then(function (rows) {
      var p = rows && rows[0];
      if (!p) {
        return profileRest('fahmzy_public_profiles?username=ilike.' + encodeURIComponent(uname) + '&select=user_key,display_name,username,avatar,frame,bio,banner&limit=1').then(function (more) {
          return more && more[0] ? more[0] : null;
        });
      }
      return p;
    }).then(function (p) {
      if (!p) return topBar() + '<div class="wrap page-anim"><div class="empty">Profil tidak ditemukan.</div></div>' + bottomNav();
      document.title = (p.display_name || p.username) + ' - FAHMZY Manga';
      var desc = document.querySelector('meta[property="og:title"]');
      if (desc) desc.setAttribute('content', (p.display_name || p.username) + ' di FAHMZY Manga');
      return friendStateFor(p.user_key).catch(function () { return { label: 'Tambah teman', act: 'add' }; }).then(function (st) {
        var pending = '';
        try { pending = sessionStorage.getItem('fz_pending_friend') || ''; } catch (e) {}
        if (pending && pending.toLowerCase() === String(p.username || '').toLowerCase() && window.FZAuth && window.FZAuth.uid() && st.act === 'add') {
          try { sessionStorage.removeItem('fz_pending_friend'); } catch (e2) {}
          return profileRest('rpc/fahmzy_ensure_profile', { method: 'POST', body: '{}' }).then(function (ensured) {
            return profileRest('rpc/fahmzy_lookup_friend', { method: 'POST', body: JSON.stringify({ p_query: p.username }) }).then(function (found) {
              if (!found || !found.user_key || (ensured && ensured.user_key === found.user_key)) return st;
              return profileRest('fahmzy_friend_requests', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
                from_key: ensured.user_key, to_key: found.user_key, from_owner: window.FZAuth.uid(), to_owner: found.owner_id || null,
                from_name: String((S.user && (S.user.name || S.user.username)) || 'Pembaca').slice(0, 40),
                to_name: String(found.display_name || found.username || p.username).slice(0, 40), status: 'pending'
              }) }).then(function () { return { label: 'Permintaan terkirim', act: 'sent' }; });
            });
          }).catch(function () { return st; });
        }
        return st;
      }).then(function (st) {
        var face = seriesFace({ display_name: p.display_name, avatar: p.avatar, frame: p.frame });
        var h = topBar() + '<div class="wrap page-anim fz-pub">' +
          '<div class="fz-pub-banner">' + (p.banner ? '<img src="' + esc(p.banner) + '" alt="">' : '') + '</div>' +
          '<div class="fz-pub-hero">' + face + '<div><div class="prof-name">' + esc(p.display_name || p.username) + '</div>' +
          '<div class="prof-handle">@' + esc(p.username || '') + '</div></div></div>' +
          '<p class="fz-bio-read">' + esc(p.bio || 'Belum ada bio.') + '</p>' +
          '<div class="fz-pub-badges"><span class="mute">Lencana tampil setelah aktivitas tercatat.</span></div>';
        if (!S.user || !window.FZAuth || !window.FZAuth.uid()) {
          h += '<button class="btn-sketch" data-act="profile-login" data-v="' + esc(p.username) + '">Masuk untuk menambah teman</button>';
        } else if (st.act === 'self') {
          h += '<button class="btn-sketch" data-act="share-profile">Bagikan profil</button>';
        } else {
          h += '<button class="btn-sketch" data-act="profile-friend" data-v="' + esc(p.username) + '" data-key="' + esc(p.user_key) + '" data-id="' + esc(st.id || '') + '" data-state="' + esc(st.act) + '"' + (st.act === 'sent' || st.act === 'friends' ? ' disabled' : '') + '>' + esc(st.label) + '</button>';
        }
        h += '<div style="margin-top:8px"><button class="btn-sketch dark" data-act="share-user" data-v="' + esc(p.username) + '" data-name="' + esc(p.display_name || p.username) + '">Bagikan</button></div>';
        return h + '</div>' + bottomNav();
      });
    });
  }

  function pageSeries(id) {
    return findOrFetchSeries(id).then(function (s) {
    if (!s) return topBar() + '<div class="wrap page-anim"><div class="empty">Komik tidak ditemukan.</div></div>' + bottomNav();
    return detail(s).then(function () {
      return loadSeriesSocial(s).then(function (social) {
      var bmList = store.get('fm_bm', []);
      var bm = bmList.indexOf(s.id) >= 0 || bmList.indexOf(seriesKey(s)) >= 0;
      var sNotif = store.get('fm_snotif', []).indexOf(s.id) >= 0;
      var myRate = social.myRate || 0;
      var chs = ordered(s);
      if (S.order === 'asc') chs.reverse();
      var q = S.cq.trim().toLowerCase();
      if (q) chs = chs.filter(function (c) { return c.title.toLowerCase().indexOf(q) >= 0; });
      var sum = social.summary || {};
      var stats = [
        ['Rating', sum.rating_count ? String(sum.rating) : '–'],
        ['Bookmark', String(sum.bookmarks || 0)],
        ['Views', String(sum.views || 0)],
        ['Rank', sum.rank ? ('#' + sum.rank) : '–']
      ];
      var hist = store.get('fm_hist', []).filter(function (x) { return x.s === s.id; })[0];
      var first = ordered(s).slice(-1)[0], go = hist ? { id: hist.c } : first;

      var h = '<div class="page-anim"><div class="bar"><button class="ib" data-act="back" aria-label="Kembali">' + ic('back') + '</button></div><div class="hero">' +
        (s.cover ? '<img class="cv" src="' + esc(window.__fzThumb(img(s.cover, s), 420)) + '" alt="">' : '') +
        '<h1>' + esc(s.title) + '</h1><div class="sq-center">' + WAVE + '</div><div class="kind">' + esc([s.kind || 'Manhwa', s.status || 'Ongoing'].filter(Boolean).join(' / ')) + '</div></div><div class="wrap">';

      h += '<div class="stats">' + stats.map(function (x) { return '<div class="st"><b>' + esc(x[1]) + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>';

      h += '<div class="act-grid">' +
        (go ? '<a class="s-btn pri" href="/chapter/' + encodeURIComponent(String(s.id || s.manga_id || s.folder || '')) + '/' + encodeURIComponent(String(go.id || go.chapter_id || go.folder || '')) + '" data-go="/chapter/' + encodeURIComponent(String(s.id || s.manga_id || s.folder || '')) + '/' + encodeURIComponent(String(go.id || go.chapter_id || go.folder || '')) + '">' + ic('play') + '<span>' + (hist ? 'Lanjut baca' : 'Mulai baca') + '</span></a>' : '<span></span>') +
        '<button class="s-btn ' + (sNotif ? 'on' : '') + '" data-act="snotif" data-v="' + esc(s.id) + '">' + ic(sNotif ? 'bell' : 'bellOff') + '<span>' + (sNotif ? 'Notif aktif' : 'Notif mati') + '</span></button>' +
        '<button class="s-btn ' + (bm ? 'on' : '') + '" data-act="bm" data-v="' + esc(s.id) + '">' + ic('mark') + '<span>' + (bm ? 'Tersimpan' : 'Bookmark') + '</span></button>' +
        '<button class="s-btn ' + (myRate ? 'on' : '') + '" data-act="rate-open" data-v="' + esc(seriesKey(s)) + '">' + cic('star') + '<span>' + (myRate ? 'Rating ' + myRate + '/5' : 'Beri Rating') + '</span></button>' +
        '</div>';

      var readers = social.readers || [];
      h += '<div class="sepuh-bar"><span class="sepuh-avas">' + (readers.length ? readers.slice(0, 5).map(function (r) { return seriesFace(r); }).join('') : '') + '</span><span>' + (readers.length ? 'Sepuh Komik Ini' : 'Belum ada pembaca tercatat') + '</span></div>';

      if (s.synopsis) h += '<p class="syn">' + esc(s.synopsis) + '</p>';

      h += '<div class="det-tabs">' +
        '<button class="det-tab ' + (S.dtab === 'detail' ? 'on' : '') + '" data-act="dtab" data-v="detail"><span># Detail Komik</span></button>' +
        '<button class="det-tab ' + (S.dtab === 'komentar' ? 'on' : '') + '" data-act="dtab" data-v="komentar">' + cic('chat') + '<span>Komentar</span></button>' +
        '<button class="det-tab ' + (S.dtab === 'review' ? 'on' : '') + '" data-act="dtab" data-v="review">' + cic('eye') + '<span>Review</span></button></div>';

      if (S.dtab === 'komentar') {
        var listC = (social.comments || []).slice();
        if (S.comSort !== 'new') listC.sort(function (a, b) { return (b.up || 0) - (a.up || 0); });
        h += '<div class="sec"><span class="mute">' + listC.length + ' komentar</span><button class="f-chip" data-act="csort">' + (S.comSort === 'new' ? 'Paling baru' : 'Teratas') + '</button></div>';
        h += '<div class="rules-box"><button class="rules-hd" data-act="rules-tgl"><span>Aturan komentar</span><span>' + (S.rulesOpen ? 'Tutup' : 'Lihat') + '</span></button>' +
          (S.rulesOpen ? '<ol class="rules-list"><li>Hormati sesama pembaca. Dilarang rasis, SARA, atau provokasi.</li><li>Jangan kirim konten terlarang.</li><li>Dilarang spoiler ending atau chapter jauh di depan.</li><li>Jangan spam demi menaikkan Aura.</li></ol><div class="rules-warn">Pelanggaran berat bisa membuat akun dibatasi.</div>' : '') + '</div>';
        if (social.error) h += '<div class="empty">' + esc(social.error) + '</div>';
        h += listC.length ? ('<div class="room-feed">' + listC.map(function (m) {
          var voted = !!(social.votes && social.votes[m.id]);
          return '<div class="msg-card"><div class="msg-top series-who">' + seriesFace(m) + '<span class="msg-user">' + esc(m.display_name) + '</span>' + seriesBadges(m) + '<span class="msg-time">' + esc(seriesWhen(m.created_at)) + '</span></div>' +
            '<div class="msg-body">' + esc(m.body) + '</div>' +
            '<div class="vote-bar"><button class="vote-btn ' + (voted ? 'on' : '') + '" data-act="upvote" data-series="' + esc(seriesKey(s)) + '" data-mid="' + esc(m.id) + '">' + cic('up') + '<span>' + (m.up || 0) + '</span></button></div></div>';
        }).join('') + '</div>') : '<div class="empty">Belum ada komentar. Jadi yang pertama.</div>';

        if (S.user) {
          h += '<form class="chat-form" id="sform" data-series="' + esc(seriesKey(s)) + '"><input id="smsg" placeholder="Tulis komentar..." autocomplete="off"><button type="submit" class="btn-sketch">' + cic('send') + '<span>Kirim</span></button></form>';
        } else {
          h += '<button class="btn-sketch dark" style="width:100%" data-act="go-otp">Masuk untuk menulis komentar</button>';
        }
      } else if (S.dtab === 'review') {
        var listR = social.reviews || [];
        h += '<div class="sec"><span class="mute">' + listR.length + ' review</span><span class="pill">Ulasan pembaca</span></div>';
        h += listR.length ? listR.map(function (rv) {
          return '<div class="rev-card"><div class="msg-top series-who">' + seriesFace(rv) + '<span class="msg-user">' + esc(rv.display_name) + '</span><span class="msg-time">' + esc(seriesWhen(rv.created_at)) + '</span></div>' +
            (rv.score ? '<div class="rev-stars"><span style="color:var(--ink);font-family:var(--head);font-size:17px">' + esc(rv.score) + '</span></div>' : '') +
            (rv.art || rv.story ? '<div class="rev-metrics">' + (rv.art ? '<span>Art: ' + esc(rv.art) + '</span>' : '') + (rv.story ? '<span>Story: ' + esc(rv.story) + '</span>' : '') + '</div>' : '') +
            '<div class="msg-body">' + esc(rv.body) + '</div></div>';
        }).join('') : '<div class="empty">Belum ada review. Tulis ulasan pertamamu.</div>';
        if (S.user) {
          h += '<form class="prof-card" id="rform" data-series="' + esc(seriesKey(s)) + '"><div class="set-t" style="margin-bottom:8px">Tulis Review Kamu</div>' +
            '<div class="row2"><input class="otp-inp" id="rArt" placeholder="Art (misal: 9/10)" style="margin-bottom:0"><input class="otp-inp" id="rStory" placeholder="Story (misal: 10/10)" style="margin-bottom:0"></div>' +
            '<input class="otp-inp" id="rmsg" placeholder="Tulis ulasan lengkap kamu...">' +
            '<button type="submit" class="btn-sketch" style="width:100%">Publikasikan Review</button></form>';
        } else {
          h += '<button class="btn-sketch dark" style="width:100%" data-act="go-otp">Masuk untuk menulis review</button>';
        }
      } else {
        h += '<div class="mute">' + s.chapters.length + ' chapter</div><div class="tools"><input id="cq" value="' + esc(S.cq) + '" placeholder="Cari chapter..." autocomplete="off"><button class="btn" style="width:auto" data-act="order">' + ic('sort') + '</button></div>';
        var newest = ordered(s)[0];
        h += chs.length ? chs.map(function (c) {
          var u = '/chapter/' + encodeURIComponent(String(s.id || s.manga_id || s.folder || '')) + '/' + encodeURIComponent(String(c.id || c.chapter_id || c.folder || ''));
          var th = c.thumb ? img(c.thumb, s, c) : (s.cover ? img(s.cover, s) : '');
          return '<a class="ch" href="' + u + '" data-go="' + u + '"><div class="th">' + (th ? '<img src="' + esc(th) + '" loading="lazy" alt="">' : '') + '</div><div><div class="tt">' + esc(c.title) + '</div>' + (c.date ? '<div class="dd">' + esc(c.date) + '</div>' : '') + '</div>' + (newest && newest.id === c.id ? '<span class="nw">Baru</span>' : '') + '</a>';
        }).join('') : '<div class="empty">Belum ada chapter.</div>';
      }
      return h + '</div></div>' + bottomNav();
      });
    });
    });
  }

  function pageChapter(sid, cid) {
    var decSid = decodeURIComponent(String(sid || "")).trim().toLowerCase();
    return findOrFetchSeries(sid).then(function (s) {
    if (!s) return '<div class="wrap page-anim"><div class="empty">Komik tidak ditemukan.</div></div>';
    return detail(s).then(function () {
      var list = ordered(s), idx = -1;
      var decCid = decodeURIComponent(String(cid || '')).trim().toLowerCase();
      list.forEach(function (c, i) {
        var cands = [
          c.id, c.chapter_id, c.folder,
          c.no != null ? ('cp' + c.no) : '',
          c.chapter_number != null ? ('cp' + c.chapter_number) : '',
          String(c.no || ''), String(c.chapter_number || '')
        ].map(function (v) { return String(v || '').trim().toLowerCase(); }).filter(Boolean);
        if (cands.indexOf(decCid) !== -1) idx = i;
      });
      var c = list[idx] || normCh({ id: cid }, 0);
      return pagesOf(s, c, cid).then(function (pg) {
        var hist = store.get('fm_hist', []).filter(function (x) { return !(x.s === s.id); });
        hist.unshift({ s: s.id, c: c.id, st: s.title, ct: c.title });
        store.set('fm_hist', hist.slice(0, 30));
        var older = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
        var newer = idx > 0 ? list[idx - 1] : null;
        var url = function (x) { return '/chapter/' + encodeURIComponent(String(s.id || s.manga_id || s.folder || '')) + '/' + encodeURIComponent(String((x && (x.id || x.chapter_id || x.folder)) || '')); };
        window._rd = { s: s, list: list, cur: c.id, older: older && url(older), newer: newer && url(newer), nextChapter: newer };
        var isNarrow = S.prefs.pageWidth !== 'wide';
        var readerBg = S.prefs.readerBg === 'white' ? '#f4f1ea' : (S.prefs.readerBg === 'gray' ? '#2a2d33' : '#000');
        return '<div class="rbar"><button class="ib" data-act="back-series" data-v="' + esc(s.id) + '" aria-label="Kembali">' + ic('back') + '</button><div class="tl"><b>' + esc(s.title) + '</b><span>' + esc(c.title) + '</span></div></div>' +
          '<div class="pages ' + (isNarrow ? 'narrow' : '') + '" id="pages" style="background:' + readerBg + '">' + (pg.length ? ((window.__fzOfficialNoticeHtml ? window.__fzOfficialNoticeHtml(s, pg.length, false, c) : '') + (function(arr){ var clean = window.__FAHMZY_CLEAN_PAGES__(arr).map(function(u){ return /pstatic\.net|webtoons\.com/i.test(String(u)) ? (FZ_IMG_PROXY + '/img?url=' + encodeURIComponent(u)) : u; }); return clean.map(function (u, idx) { var isEdge = (idx === 0 || idx === clean.length - 1) ? 1 : 0; return '<div class="fz-page" data-src="' + esc(img(u, s, c)) + '"><canvas aria-hidden="true"></canvas><i class="fz-page-shield" aria-hidden="true"></i></div>'; }); })(pg).join('')) : ('<div class="empty" style="margin:20px">Chapter ini belum bisa ditampilkan.</div>' + (window.__fzOfficialNoticeHtml ? window.__fzOfficialNoticeHtml(s, 0, true, c) : ''))) + '</div>' +
          '<div class="tbar"><button data-act="rprev"' + (older ? '' : ' disabled') + '>' + ic('prev') + '<span>Lalu</span></button><button data-act="rlist">' + ic('list') + '<span>Chapter</span></button>' +
          '<button data-act="rauto" class="' + (auto ? 'on' : '') + '" id="autob">' + ic(auto ? 'pause' : 'play') + '<span>Auto</span></button><button data-act="rmode" class="' + (isNarrow ? 'on' : '') + '">' + ic('sliders') + '<span>Mode</span></button>' +
          '<button data-act="rnext"' + (newer ? '' : ' disabled') + '>' + ic('next') + '<span>Lanjut</span></button></div>';
      });
    });
    });
  }

  var auto = null;
  var autoPaused = false;
  var autoLast = 0;
  var autoCarry = 0;
  function clampSpeed(v) {
    var n = Number(v);
    if (!(n >= 0.5)) n = 0.5;
    if (n > 6) n = 6;
    return n;
  }
  function flipSeconds() {
    var speed = clampSpeed(S.prefs.autoSpeed);
    return 15 - ((speed - 0.5) / 5.5) * 12;
  }
  function stopAuto() {
    if (auto) cancelAnimationFrame(auto);
    auto = null;
    autoLast = 0;
    autoCarry = 0;
    if (window.FZBook && window.FZBook.setAuto) window.FZBook.setAuto(false);
  }
  function tickAuto(ts) {
    if (!auto) return;
    if (!autoLast) autoLast = ts;
    var dt = Math.min(48, ts - autoLast);
    autoLast = ts;
    if (!autoPaused && !(window.FZBook && window.FZBook.isOpen && window.FZBook.isOpen())) {
      autoCarry += clampSpeed(S.prefs.autoSpeed) * (dt / 16.67);
      var step = Math.floor(autoCarry);
      if (step > 0) {
        window.scrollBy(0, step);
        autoCarry -= step;
      }
    }
    auto = requestAnimationFrame(tickAuto);
  }
  function saveReaderPrefs() {
    S.prefs.autoSpeed = clampSpeed(S.prefs.autoSpeed);
    store.set('fm_prefs', S.prefs);
    if (!window.FZAuth || !window.FZAuth.uid()) return;
    seriesRest('fahmzy_reader_prefs?on_conflict=owner_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        owner_id: window.FZAuth.uid(),
        read_mode: S.prefs.readMode === 'book' || S.prefs.readMode === 'scroll' ? S.prefs.readMode : 'auto',
        auto_speed: S.prefs.autoSpeed,
        page_width: S.prefs.pageWidth === 'wide' ? 'wide' : 'fit',
        reader_bg: S.prefs.readerBg === 'white' || S.prefs.readerBg === 'gray' ? S.prefs.readerBg : 'black',
        data_saver: !!S.prefs.dataSaver,
        preload_next: S.prefs.preloadNext !== false,
        updated_at: new Date().toISOString()
      })
    }).catch(function () {});
  }
  function loadReaderPrefs() {
    if (!window.FZAuth || !window.FZAuth.uid()) return Promise.resolve();
    return seriesRest('fahmzy_reader_prefs?owner_id=eq.' + encodeURIComponent(window.FZAuth.uid()) + '&select=*&limit=1').then(function (rows) {
      var row = rows && rows[0];
      if (!row) return;
      S.prefs.readMode = row.read_mode || 'auto';
      S.prefs.autoSpeed = clampSpeed(row.auto_speed);
      S.prefs.pageWidth = row.page_width === 'wide' ? 'wide' : 'fit';
      S.prefs.readerBg = row.reader_bg || 'black';
      S.prefs.dataSaver = !!row.data_saver;
      S.prefs.preloadNext = row.preload_next !== false;
      store.set('fm_prefs', S.prefs);
    }).catch(function () {});
  }
  function readerSheet() {
    var speed = clampSpeed(S.prefs.autoSpeed);
    return '<div class="box fz-read-sheet"><b>Pengaturan baca</b>' +
      '<div class="comm-grp-lbl">MODE BACA</div><div class="mode-3">' +
      '<button class="m-card ' + (S.prefs.readMode === 'scroll' ? 'on' : '') + '" data-act="read-pref" data-k="readMode" data-v="scroll"><span>Scroll</span></button>' +
      '<button class="m-card ' + (S.prefs.readMode === 'book' ? 'on' : '') + '" data-act="read-pref" data-k="readMode" data-v="book"><span>Buku</span></button>' +
      '<button class="m-card ' + ((S.prefs.readMode || 'auto') === 'auto' ? 'on' : '') + '" data-act="read-pref" data-k="readMode" data-v="auto"><span>Otomatis</span></button></div>' +
      '<div class="comm-grp-lbl">KECEPATAN AUTO</div><label class="fz-speed">Lambat<input id="fzAutoSpeed" type="range" min="0.5" max="6" step="0.1" value="' + speed + '">Cepat</label>' +
      '<div class="comm-grp-lbl">LEBAR HALAMAN</div><div class="mode-2">' +
      '<button class="m-card ' + (S.prefs.pageWidth === 'wide' ? 'on' : '') + '" data-act="read-pref" data-k="pageWidth" data-v="wide"><span>Penuh</span></button>' +
      '<button class="m-card ' + (S.prefs.pageWidth !== 'wide' ? 'on' : '') + '" data-act="read-pref" data-k="pageWidth" data-v="fit"><span>Pas</span></button></div>' +
      '<div class="comm-grp-lbl">BACKGROUND</div><div class="mode-3">' +
      '<button class="m-card ' + ((S.prefs.readerBg || 'black') === 'black' ? 'on' : '') + '" data-act="read-pref" data-k="readerBg" data-v="black"><span>Hitam</span></button>' +
      '<button class="m-card ' + (S.prefs.readerBg === 'gray' ? 'on' : '') + '" data-act="read-pref" data-k="readerBg" data-v="gray"><span>Abu</span></button>' +
      '<button class="m-card ' + (S.prefs.readerBg === 'white' ? 'on' : '') + '" data-act="read-pref" data-k="readerBg" data-v="white"><span>Putih</span></button></div>' +
      '<button class="set-item" data-act="read-toggle" data-k="dataSaver"><div><div class="set-t">Hemat data</div><div class="set-s">Gambar lebih kecil</div></div><span>' + (S.prefs.dataSaver ? 'Nyala' : 'Mati') + '</span></button>' +
      '<button class="set-item" data-act="read-toggle" data-k="preloadNext"><div><div class="set-t">Preload chapter berikutnya</div><div class="set-s">Siapkan chapter selanjutnya</div></div><span>' + (S.prefs.preloadNext !== false ? 'Nyala' : 'Mati') + '</span></button></div>';
  }
  function pagePustaka() {
    var bm = [], hist = [], queue = [];
    try {
      bm = (typeof store !== 'undefined' && store.get) ? store.get('fm_bm', []) : JSON.parse(localStorage.getItem('fm_bm') || '[]');
      hist = (typeof store !== 'undefined' && store.get) ? store.get('fm_hist', []) : JSON.parse(localStorage.getItem('fm_hist') || '[]');
      queue = (typeof store !== 'undefined' && store.get) ? store.get('fm_queue', []) : JSON.parse(localStorage.getItem('fm_queue') || '[]');
    } catch (e) {}
    if (!Array.isArray(bm)) bm = [];
    if (!Array.isArray(hist)) hist = [];
    if (!Array.isArray(queue)) queue = [];

    var h = topBar() + '<div class="wrap page-anim"><div class="lib-head">Pustaka</div>';
    h += '<div class="lib-tabs">' +
      '<button type="button" class="lib-tab ' + (S.ltab === 'bm' ? 'on' : '') + '" data-act="ltab" data-v="bm">' + ic('mark') + '<span>Bookmark ' + bm.length + '</span></button>' +
      '<button type="button" class="lib-tab ' + (S.ltab === 'hist' ? 'on' : '') + '" data-act="ltab" data-v="hist">' + cic('eye') + '<span>Riwayat ' + hist.length + '</span></button>' +
      '<button type="button" class="lib-tab ' + (S.ltab === 'queue' ? 'on' : '') + '" data-act="ltab" data-v="queue">' + ic('list') + '<span>Antrean ' + queue.length + '/30</span></button></div>';

    if (!S.user) {
      h += '<div class="gate-box"><div class="gate-ico"><svg viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg></div>' +
        '<div class="gate-title">Masuk untuk melihat library</div>' +
        '<div class="gate-sub">Masuk dengan akun kamu atau daftar pakai OTP Gmail untuk membuka Pustaka dan chat Komunitas.</div>' +
        '<button type="button" class="btn-sketch" style="min-width:130px" data-act="go-otp">Masuk</button></div>';
      return h + '</div>' + bottomNav();
    }

    h += '<div class="fz-bar">' +
      '<select class="fz-sel" id="fzPSt">' +
      ['Semua','Sedang Dibaca','Baca Nanti','Selesai','Berhenti'].map(function(sv){
        return '<option value="' + esc(sv) + '"' + (FZ_UI.pStatus === sv ? ' selected' : '') + '>' + esc(sv) + '</option>';
      }).join('') +
      '</select>' +
      '<select class="fz-sel" id="fzPSo">' +
      '<option value="rilis"' + (FZ_UI.pSort === 'rilis' ? ' selected' : '') + '>Rilis Terbaru</option>' +
      '<option value="added"' + (FZ_UI.pSort === 'added' ? ' selected' : '') + '>Terakhir Ditambahkan</option>' +
      '<option value="read"' + (FZ_UI.pSort === 'read' ? ' selected' : '') + '>Terakhir Dibaca</option>' +
      '</select>' +
      (S.ltab === 'hist' ? '<button type="button" class="fz-subbtn" style="margin-left:auto" id="fzClearHistNow">Hapus riwayat</button>' : '') +
      '</div>';

    function matchStatus(item) {
      if (!FZ_UI.pStatus || FZ_UI.pStatus === 'Semua') return true;
      var st = String((item && (item.status || item.readStatus || item.state || item.reading_status)) || 'Sedang Dibaca').toLowerCase();
      return st === FZ_UI.pStatus.toLowerCase();
    }

    function sortSeriesList(arr) {
      var copy = arr.slice();
      if (FZ_UI.pSort === 'added') return copy.reverse();
      if (FZ_UI.pSort === 'read') {
        return copy.sort(function(a, b){
          var idxA = hist.findIndex(function(x){ return x.s === a.id || x.s === a.folder || x.s === a.slug; });
          var idxB = hist.findIndex(function(x){ return x.s === b.id || x.s === b.folder || x.s === b.slug; });
          return (idxA === -1 ? 9999 : idxA) - (idxB === -1 ? 9999 : idxB);
        });
      }
      return copy.sort(function(a, b){ return fzChTotal(b) - fzChTotal(a); });
    }

    var seriesArr = (typeof S !== 'undefined' && Array.isArray(S.series)) ? S.series : [];

    if (S.ltab === 'bm') {
      var mine = sortSeriesList(seriesArr.filter(function (s) {
        if (!s) return false;
        var inBm = bm.indexOf(s.id) >= 0 || (s.folder && bm.indexOf(s.folder) >= 0) || (s.slug && bm.indexOf(s.slug) >= 0);
        return inBm && matchStatus(s);
      }));
      if (mine.length) {
        h += '<div class="fz-list">' + mine.map(function(s, i){
          var sid = String(s.id || s.folder || s.slug || '');
          var href = '/series/' + encodeURIComponent(sid);
          var rawT = String(s.title || s.name || s.folder || 'Komik');
          var title = esc(rawT.replace(/^[0-9]+[.)\-:\s]*/, '').trim() || rawT);
          var cov = fzCoverUrl(s);
          var totCp = fzChTotal(s);
          var chLine = totCp > 0 ? ('Belum dibaca · ' + totCp + ' chapter') : 'Belum dibaca';
          return '<a class="fz-card" href="' + href + '" data-go="' + href + '">' +
            '<div class="fz-img-box">' + (cov ? '<img class="fz-img" loading="lazy" decoding="async" src="' + esc(cov) + '" alt="' + title + '">' : '') + '</div>' +
            '<div class="fz-body">' +
            '<div class="fz-title">' + (i + 1) + '. ' + title + '</div>' +
            '<div class="fz-p-sub">' + esc(chLine) + '</div>' +
            '<div class="fz-p-ago">Disimpan di Pustaka</div>' +
            '<div class="fz-p-row-act"><span class="fz-cta">Mulai baca</span></div>' +
            '</div></a>';
        }).join('') + '</div>';
      } else {
        h += '<div class="empty">Belum ada bookmark tersimpan.</div>';
      }
    } else if (S.ltab === 'hist') {
      var hList = hist.filter(matchStatus).slice();
      if (FZ_UI.pSort === 'added') hList.reverse();
      if (FZ_UI.pSort === 'rilis') {
        hList.sort(function(a, b){
          var na = parseInt(String(a.ct || a.c || '0').replace(/[^0-9]/g, ''), 10) || 0;
          var nb = parseInt(String(b.ct || b.c || '0').replace(/[^0-9]/g, ''), 10) || 0;
          return nb - na;
        });
      }
      if (hList.length) {
        h += '<div class="fz-chline" style="margin-bottom:8px">' + hList.length + ' judul dibaca</div>';
        h += '<div class="fz-list">' + hList.map(function (x, i) {
          var ser = seriesArr.find(function(it){
            return it && (it.id === x.s || it.folder === x.s || it.slug === x.s || it.title === x.st);
          }) || {};
          var resolvedS = String(ser.id || ser.folder || ser.slug || x.s || '');
          var cov = fzCoverUrl(ser);
          var rawL = String(x.st || ser.title || ser.name || ser.folder || resolvedS || 'Komik');
          var tLabel = esc(rawL.replace(/^[0-9]+[.)\-:\s]*/, '').trim() || rawL);
          var chPart = String(x.c || x.ch || '').trim();
          var chUrl = chPart ? ('/chapter/' + encodeURIComponent(resolvedS) + '/' + encodeURIComponent(chPart)) : ('/series/' + encodeURIComponent(resolvedS));
          return '<div class="fz-card">' +
            '<div class="fz-img-box">' + (cov ? '<img class="fz-img" loading="lazy" decoding="async" src="' + esc(cov) + '" alt="' + tLabel + '">' : '') + '</div>' +
            '<div class="fz-body"><div class="fz-title">' + (i + 1) + '. ' + tLabel + '</div>' +
            '<div class="fz-p-sub">' + esc(x.ct || 'Chapter') + '</div>' +
            '<div class="fz-p-ago">Riwayat baca</div></div>' +
            '<a class="fz-cta" href="' + chUrl + '" data-go="' + chUrl + '">Lanjut</a></div>';
        }).join('') + '</div>';
      } else {
        h += '<div class="empty">Belum ada riwayat baca.</div>';
      }
    } else {
      var qList = sortSeriesList(seriesArr.filter(function (s) {
        if (!s) return false;
        var inQ = queue.indexOf(s.id) >= 0 || (s.folder && queue.indexOf(s.folder) >= 0) || (s.slug && queue.indexOf(s.slug) >= 0);
        return inQ && matchStatus(s);
      }));
      if (qList.length) {
        h += '<div class="fz-list">' + qList.map(function(s, i){
          var sid = String(s.id || s.folder || s.slug || '');
          var href = '/series/' + encodeURIComponent(sid);
          var rawT = String(s.title || s.name || s.folder || 'Komik');
          var title = esc(rawT.replace(/^[0-9]+[.)\-:\s]*/, '').trim() || rawT);
          var cov = fzCoverUrl(s);
          var totCp = fzChTotal(s);
          var chStr = esc(fzChLabel(s));
          var desc = esc(fzDescText(s));
          return '<a class="fz-card" href="' + href + '" data-go="' + href + '">' +
            '<div class="fz-img-box">' + (cov ? '<img class="fz-img" loading="lazy" decoding="async" src="' + esc(cov) + '" alt="' + title + '">' : '') + '</div>' +
            '<div class="fz-body"><div class="fz-title">' + (i + 1) + '. ' + title + '</div>' +
            '<div class="fz-chline">' + chStr + '</div>' +
            '<div class="fz-desc">' + desc + '</div>' +
            (totCp ? '<div class="fz-p-ago">' + totCp + ' chapter</div>' : '') +
            '</div></a>';
        }).join('') + '</div>';
      } else {
        h += '<div class="empty">Antrean baca masih kosong (0/30).</div>';
      }
    }
    return h + '</div>' + bottomNav();
  }

  function renderStage(top) {
    var n = top.length;
    if (!n) return '';
    var c = ((S.slide % n) + n) % n;
    var activeCover = top[c] && top[c].cover ? img(top[c].cover, top[c]) : '';
    var cards = top.map(function (s, idx) {
      return '<a class="st-item" data-idx="' + idx + '" href="/series/' + encodeURIComponent(s.id) + '" data-go="/series/' + encodeURIComponent(s.id) + '">' +
        cover(s) + (s.isNew ? '<span class="st-badge-new">BARU</span>' : '') +
        (s.rating !== '' ? '<span class="st-badge-rate">&#9733; ' + esc(s.rating) + '</span>' : '') +
        '<div class="st-cap"><div class="t">' + esc(s.title) + '</div>' +
        (s.total_chapters ? '<div class="s">Ch. ' + s.total_chapters + ' &bull; FAHMZY</div>' : '') + '</div></a>';
    }).join('');
    var dots = top.map(function (_, idx) { return '<button class="st-dot ' + (idx === c ? 'on' : '') + '" data-act="slide" data-v="' + idx + '"></button>'; }).join('');
    return '<div class="stage-box" id="stage"><div class="stage-glow" id="stageGlow" style="' + (activeCover ? 'background-image:url(\'' + esc(activeCover) + '\')' : '') + '"></div>' +
      '<div class="stage-viewport" id="stageTrack">' + cards + '</div><div class="st-dots" id="stageDots">' + dots + '</div></div>';
  }

  function updateStagePhysics(dragPx, dragging) {
    var track = document.getElementById('stageTrack');
    if (!track) return;
    var items = track.querySelectorAll('.st-item');
    var n = items.length;
    if (!n) return;
    var c = ((S.slide % n) + n) % n;
    var shift = (dragPx || 0) / 145;
    for (var i = 0; i < n; i++) {
      var el = items[i], d = i - c;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      var pos = d + shift, abs = Math.abs(pos);
      el.classList.toggle('dragging', !!dragging);
      if (abs > 2.3) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; el.style.transform = 'translate3d(' + (pos * 128) + 'px, 0, 0) scale(0.68)'; continue; }
      el.style.transform = 'translate3d(' + (pos * 124).toFixed(1) + 'px, 0, 0) scale(' + Math.max(0.74, 1 - abs * 0.16).toFixed(3) + ')';
      el.style.opacity = Math.max(0.32, 1 - abs * 0.34).toFixed(2);
      el.style.zIndex = String(20 - Math.round(abs * 5));
      el.style.pointerEvents = abs < 1.35 ? 'auto' : 'none';
      var badge = el.querySelector('.st-badge-new');
      if (badge) badge.style.display = abs < 0.45 ? 'inline-block' : 'none';
    }
    var glow = document.getElementById('stageGlow'), activeImg = items[c] && items[c].querySelector('img');
    if (glow && activeImg && activeImg.src) glow.style.backgroundImage = 'url("' + activeImg.src + '")';
    var dots = document.querySelectorAll('#stageDots .st-dot');
    for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('on', j === c);
  }

  function curBio() {
    try { return String(localStorage.getItem('fz_bio') || (S.user && S.user.bio) || '').slice(0, 180); } catch (e) { return String((S.user && S.user.bio) || '').slice(0, 180); }
  }

  function bioField() {
    var bio = curBio();
    if (S.acctEdit === 'bio') {
      return '<div class="fz-akun-card fz-akun-edit"><div class="set-t">Bio</div>' +
        '<textarea class="otp-inp fz-bio-inp" id="setBio" maxlength="180" rows="3" placeholder="Bio singkat">' + esc(bio) + '</textarea>' +
        '<div class="fz-bio-count" id="fzBioCount">' + bio.length + '/180</div>' +
        '<div class="fz-akun-edit-acts"><button type="button" class="btn-sketch" data-act="save-bio">Simpan</button>' +
        '<button type="button" class="btn" data-act="cancel-akun-field">Batal</button></div></div>';
    }
    return '<div class="fz-akun-card"><div><div class="set-t">Bio</div><div class="set-s">' + esc(bio || 'Belum ada bio.') + '</div></div>' +
      '<button type="button" class="fz-akun-btn" data-act="edit-akun-field" data-v="bio">Ubah</button></div>';
  }

  async function saveBioProfile(bio) {
    bio = String(bio || '').slice(0, 180);
    if (S.user) S.user.bio = bio;
    try {
      await saveServerProfile({ bio: bio });
      try { localStorage.setItem('fz_bio', bio); } catch (e) {}
      S.acctMsg = 'Bio tersimpan.';
    } catch (e) {
      S.acctMsg = (e && e.message) || 'Bio belum tersimpan. Coba lagi.';
    }
    render();
  }

  function akunField(kind, label, value, hint) {
    if (S.acctEdit === kind) {
      return '<div class="fz-akun-card fz-akun-edit"><div class="set-t">' + label + '</div>' +
        '<input class="otp-inp" id="' + (kind === 'name' ? 'setName' : 'setUser') + '" maxlength="' + (kind === 'name' ? '40' : '18') + '" value="' + esc(kind === 'user' ? String(S.user.username || '') : String(S.user.name || '')) + '">' +
        '<div class="set-s">' + hint + '</div>' +
        '<div class="fz-akun-edit-acts"><button type="button" class="btn-sketch" data-act="save-akun-field" data-v="' + kind + '">Simpan</button>' +
        '<button type="button" class="btn" data-act="cancel-akun-field">Batal</button></div></div>';
    }
    return '<div class="fz-akun-card"><div><div class="set-t">' + label + '</div><div class="set-s">' + esc(value) + '</div></div>' +
      '<button type="button" class="fz-akun-btn" data-act="edit-akun-field" data-v="' + kind + '">Ubah</button></div>';
  }

  function frameCategory(f) {
    var n = String((f && f.name) || '').toLowerCase();
    if (!f || f.id === 'fr-none') return 'semua';
    if (/hat|ears|clown|love|starry|bunny|frog|fox|cat|sweat|ghost/.test(n)) return 'lucu';
    if (/snow|sakura|season|winter/.test(n)) return 'musiman';
    return 'keren';
  }

  function openAvatarModal() {
    if (!S.user) return;
    var ava = S.draftAva || curAvatarUrl();
    var fr = S.draftFrame || curFrameCls();
    var frObj = FRAMES.filter(function (x) { return x.id === fr; })[0] || FRAMES[0];

    var h = '<div class="box fz-avam"><div class="fz-sheet-head"><div><div class="set-t">Ubah avatar</div><div class="set-s">Pilih foto dan bingkai. Pratinjaunya langsung kelihatan.</div></div>' +
      '<button type="button" class="fz-sheet-x" data-act="close-sheet" aria-label="Tutup">Tutup</button></div>' +
      '<div class="fz-avam-preview">' + renderAvaWithFrame(ava, fr, 64) +
      '<div><div class="set-t">' + esc(S.user.name) + '</div><div class="set-s">Foto kamu · ' + esc(frObj.name) + '</div></div></div>' +
      '<div class="live-preview-box">' + renderAvaWithFrame(ava, fr, 38) +
      '<div><div class="msg-user">' + esc(S.user.name) + '</div>' +
      '<div class="msg-body" style="font-size:13.5px">Chapter ini seru, lanjut baca.</div></div></div>';

    h += '<div class="seg-switch" style="margin-bottom:10px">' +
      '<button class="seg-btn ' + (S.avaModalTab === 'photo' ? 'on' : '') + '" data-act="avam-tab" data-v="photo"><span>Foto profil</span></button>' +
      '<button class="seg-btn ' + (S.avaModalTab === 'frame' ? 'on' : '') + '" data-act="avam-tab" data-v="frame"><span>Bingkai</span></button></div>';

    if (S.avaModalTab === 'photo') {
      h += '<div class="frame-grid">' +
        '<button type="button" class="fr-card" data-act="pick-photo"><div class="ava-preset" style="background:#1c222d;color:var(--ac)">+</div><div class="fr-lbl">Unggah foto</div></button>' +
        PRESET_AVAS.map(function (pa) {
          var svgData = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#18222a"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#64d8cb" font-family="sans-serif" font-size="54" font-weight="bold">' + pa.ch + '</text></svg>');
          return '<button class="fr-card ' + (ava === svgData ? 'on' : '') + '" data-act="pick-preset" data-v="' + esc(svgData) + '">' +
            '<div class="ava-preset" style="background:' + pa.bg + '">' + pa.ch + '</div><div class="fr-lbl">' + pa.name + '</div></button>';
        }).join('') + '</div>';
    } else {
      var cats = [['semua', 'Semua'], ['lucu', 'Lucu'], ['keren', 'Keren'], ['musiman', 'Musiman']];
      h += '<div class="fz-frame-cats">' + cats.map(function (c) {
        return '<button type="button" class="fz-frame-cat ' + (S.frameCat === c[0] ? 'on' : '') + '" data-act="frame-cat" data-v="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>';
      h += '<div class="frame-grid">' + FRAMES.filter(function (f) {
        return S.frameCat === 'semua' || f.id === 'fr-none' || frameCategory(f) === S.frameCat;
      }).map(function (f) {
        return '<button class="fr-card ' + (fr === f.id ? 'on' : '') + '" data-act="pick-frame" data-v="' + f.id + '">' +
          renderAvaWithFrame(ava, f.id, 48) +
          '<div class="fr-lbl">' + esc(f.name) + '</div></button>';
      }).join('') + '</div>';
    }

    h += '<div class="row2" style="margin-top:12px;margin-bottom:0">' +
      '<button class="btn" data-act="close-sheet">Batal</button>' +
      '<button class="btn-sketch" data-act="save-avatar-frame">Pakai</button></div></div>';
    sheet.innerHTML = h;
    openSheet();
  }

  function cropTransform() {
    return 'translate(-50%,-50%) translate(' + S.cropX + 'px,' + S.cropY + 'px) rotate(' + S.cropRot + 'deg) scale(' + S.cropZoom + ')';
  }

  function openCropModal() {
    if (!S.user || !S.cropSrc) return;
    var photo = S.cropKind === 'photo';
    var h = '<div class="box fz-crop-sheet"><div class="fz-sheet-head"><div><div class="set-t">' + (photo ? 'Atur foto profil' : 'Atur banner profil') + '</div>' +
      '<div class="set-s">Geser buat atur posisi, pakai slider buat zoom.</div></div>' +
      '<button type="button" class="fz-sheet-x" data-act="close-sheet" aria-label="Tutup">Tutup</button></div>' +
      '<div class="fz-crop-stage ' + (photo ? 'circle' : 'wide') + '" id="fzCropStage">' +
      '<img id="fzCropImg" src="' + esc(S.cropSrc) + '" alt="" style="transform:' + cropTransform() + '"></div>' +
      '<div class="fz-crop-tools">' +
      '<button type="button" data-act="crop-zoom" data-v="-">-</button>' +
      '<input type="range" id="cropZoom" min="1" max="3" step="0.05" value="' + S.cropZoom + '">' +
      '<button type="button" data-act="crop-zoom" data-v="+">+</button>' +
      '<b id="cropZoomLbl">' + Number(S.cropZoom).toFixed(1) + 'x</b>' +
      '<button type="button" data-act="crop-rot" aria-label="Putar">Putar</button>' +
      '<button type="button" data-act="crop-reset">Reset</button></div>' +
      '<div class="fz-crop-preview-lbl">PRATINJAU</div>' +
      '<div class="fz-crop-preview ' + (photo ? 'circle' : 'wide') + '"><img id="fzCropPrev" src="' + esc(S.cropSrc) + '" alt="" style="transform:' + cropTransform() + '"></div>' +
      '<div class="set-s">' + (photo ? 'JPG, PNG atau WebP, maks 5 MB' : 'JPG atau PNG, rasio 3:1, maksimal 4 MB') + '</div>' +
      '<div class="fz-crop-actions">' +
      '<button type="button" class="fz-akun-btn" data-act="' + (photo ? 'pick-photo' : 'pick-banner') + '">Pilih gambar lain</button>' +
      '<span><button type="button" class="btn" data-act="close-sheet">Batal</button> ' +
      '<button type="button" class="btn-sketch" data-act="save-crop">Simpan</button></span></div></div>';
    sheet.innerHTML = h;
    openSheet();
    bindCropDrag();
  }

  function bindCropDrag() {
    var stage = document.getElementById('fzCropStage');
    if (!stage) return;
    var drag = null;
    stage.onpointerdown = function (e) {
      drag = { x: e.clientX, y: e.clientY, ox: S.cropX, oy: S.cropY };
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = function (e) {
      if (!drag) return;
      S.cropX = drag.ox + (e.clientX - drag.x);
      S.cropY = drag.oy + (e.clientY - drag.y);
      var t = cropTransform();
      var a = document.getElementById('fzCropImg'), b = document.getElementById('fzCropPrev');
      if (a) a.style.transform = t;
      if (b) b.style.transform = t;
    };
    stage.onpointerup = function () { drag = null; };
  }

  function uploadProfileBlob(blob, kind) {
    var cfg = window.FAHMZY_AUTH_CONFIG || {};
    var sb = cfg.supabase || {};
    var base = String(sb.url || '').replace(/\/+$/, '');
    var key = sb.anonKey || '';
    if (!base || !key) return Promise.resolve('');
    var uid = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
    if (!uid) return Promise.resolve('');
    var name = uid + '/' + Date.now().toString(36) + '-' + kind + '.jpg';
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var authHeaders = window.FZAuth.headers({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' });
    return f(base + '/storage/v1/object/fahmzy-profile/' + name, {
      method: 'POST',
      headers: authHeaders,
      body: blob
    }).then(function (res) {
      if (!res.ok) return '';
      return base + '/storage/v1/object/public/fahmzy-profile/' + name;
    }).catch(function () { return ''; });
  }

  function exportCropBlob() {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var photo = S.cropKind === 'photo';
        var w = photo ? 512 : 1200, h = photo ? 512 : 400;
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#111318';
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w / 2 + S.cropX * (w / 280), h / 2 + S.cropY * (h / (photo ? 280 : 120)));
        ctx.rotate((S.cropRot || 0) * Math.PI / 180);
        ctx.scale(S.cropZoom, S.cropZoom);
        var scale = Math.max(w / img.width, h / img.height);
        ctx.drawImage(img, -img.width * scale / 2, -img.height * scale / 2, img.width * scale, img.height * scale);
        ctx.restore();
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('crop')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { reject(new Error('gambar')); };
      img.src = S.cropSrc;
    });
  }

  function saveCrop() {
    if (!S.user || !S.cropSrc) return;
    S.acctMsg = 'Menyimpan gambar...';
    exportCropBlob().then(function (blob) {
      return uploadProfileBlob(blob, S.cropKind).then(function (url) {
        var local = URL.createObjectURL(blob);
        var finalUrl = url || local;
        if (S.cropKind === 'photo') {
          S.user.avatar = finalUrl;
          S.draftAva = finalUrl;
        } else {
          S.user.banner = finalUrl;
          S.user.bannerZoom = 1;
          S.user.bannerY = 50;
        }
        store.set('fm_user', S.user);
        if (!url) {
          S.acctMsg = 'Gambar belum terunggah ke server. Coba lagi.';
          render();
          return;
        }
        return saveServerProfile(S.cropKind === 'photo' ? { avatar: url } : { banner: url }).then(function () {
          S.acctMsg = '';
          closeSheet();
          render();
        });
      });
    }).catch(function (e) {
      S.acctMsg = (e && e.message) || 'Gambar belum bisa disimpan. Coba gambar lain.';
      render();
    });
  }

  async function saveAkunField(kind) {
    if (!S.user) return;
    if (kind === 'name') {
      var nm = document.getElementById('setName');
      var name = nm ? nm.value.trim() : '';
      if (name.length < 1 || name.length > 40) { S.acctMsg = 'Nama harus 1 sampai 40 karakter.'; return render(); }
      S.user.name = name;
    } else {
      var un = document.getElementById('setUser');
      var username = un ? un.value.trim().replace(/^@/, '') : '';
      if (!/^[A-Za-z0-9_]{3,18}$/.test(username)) { S.acctMsg = 'Username hanya huruf, angka, dan garis bawah, 3 sampai 18 karakter.'; return render(); }
      try {
        var local = JSON.parse(localStorage.getItem('fz_gh_accounts') || '{}');
        var takenLocal = Object.keys(local).some(function (email) {
          var u = local[email] && local[email].user;
          return u && String(u.username || '').toLowerCase() === username.toLowerCase() && String(u.email || '').toLowerCase() !== String(S.user.email || '').toLowerCase();
        });
        if (takenLocal) { S.acctMsg = 'Username itu sudah dipakai.'; return render(); }
      } catch (e) {}
      try {
        var cfg = window.FAHMZY_AUTH_CONFIG || {};
        var sb = cfg.supabase || {};
        if (sb.url && sb.anonKey) {
          var f = window.__FZ_RAW_FETCH__ || window.fetch;
          var res = await f(String(sb.url).replace(/\/+$/, '') + '/rest/v1/fahmzy_profiles?username=eq.' + encodeURIComponent(username) + '&select=user_key,username&limit=5', {
            headers: { apikey: sb.anonKey, Authorization: 'Bearer ' + sb.anonKey }
          });
          if (res.ok) {
            var rows = await res.json();
            var mine = window.FZCrypto && window.FZCrypto.deriveUserKey ? await window.FZCrypto.deriveUserKey(S.user) : '';
            var taken = (rows || []).some(function (r) { return r.user_key && r.user_key !== mine; });
            if (taken) { S.acctMsg = 'Username itu sudah dipakai.'; return render(); }
          }
        }
      } catch (e) {}
      S.user.username = username;
    }
    store.set('fm_user', S.user);
    S.acctEdit = '';
    try {
      await saveServerProfile(kind === 'name' ? { display_name: S.user.name } : { username: S.user.username });
      S.acctMsg = 'Tersimpan.';
    } catch (e) {
      S.acctMsg = (e && e.message) || 'Belum tersimpan. Coba lagi.';
    }
    render();
  }

  function openBannerModal() {
    S.cropKind = 'banner';
    S.cropSrc = S.draftBanner || (S.user && S.user.banner) || '';
    if (!S.cropSrc) {
      var inp = document.getElementById('bnPick');
      if (inp) inp.click();
      return;
    }
    openCropModal();
  }

  var lastViewKey = '';
  window.__fzRender = function () { render(); };
  window.__fzNav = function () { return { nav: S.nav, q: S.q }; };
  window.__fzOnChatSent = function () { addAura(5); };
  window.__fzSetUser = function (u) {
    persistUser(u); S.showAuth = false; S.authMsg = ''; S.authBusy = false; render();
    loadServerProfile().then(function () { return refreshAdminFlag(); }).then(function () { return loadReaderPrefs(); }).then(function () { render(); }).catch(function () {});
  };
  window.__fzAuthError = function (m) { S.authBusy = false; S.authErr = true; S.authMsg = m; render(); };
  function searchBase() {
    return /^\/Fahmzy-manga(?=\/|$)/i.test(location.pathname || '') ? '/Fahmzy-manga' : '';
  }
  function searchHref(q) {
    var query = String(q || '').trim();
    return searchBase() + '/search' + (query ? ('?q=' + encodeURIComponent(query)) : '');
  }
  function ensureSearchOverlay() {
    var ov = document.getElementById('fzSearchOv');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'fzSearchOv';
    ov.className = 'fz-search-ov';
    ov.hidden = true;
    ov.innerHTML = '<div class="fz-search-bar"><input id="fzSearchQ" type="search" placeholder="Cari judul komik..." autocomplete="off" enterkeyhint="search"><button type="button" class="fz-search-x" data-act="search-close" aria-label="Tutup pencarian"><svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg></button></div><div class="fz-search-results" id="fzSearchResults"></div>';
    ov.addEventListener('click', function (e) {
      if (e.target === ov) closeSearchOverlay();
    });
    document.body.appendChild(ov);
    return ov;
  }
  var searchPaintTimer = 0;
  function paintSearchResults() {
    var box = document.getElementById('fzSearchResults');
    if (!box) return;
    var q = String(S.searchQ || '').trim().toLowerCase();
    if (q.length < 1) {
      box.innerHTML = '<div class="fz-search-hint">Ketik judul komik untuk mencari</div>';
      return;
    }
    var list = (S.series || []).filter(function (s) {
      return String(s.title || '').toLowerCase().indexOf(q) >= 0;
    }).slice(0, 40);
    box.innerHTML = list.length
      ? list.map(function (s, i) { return fzLeftCard(s, i); }).join('')
      : '<div class="empty">Tidak ada judul yang cocok.</div>';
  }
  function scheduleSearchPaint() {
    clearTimeout(searchPaintTimer);
    if (!String(S.searchQ || '').trim()) {
      paintSearchResults();
      return;
    }
    searchPaintTimer = setTimeout(paintSearchResults, 250);
  }
  function syncSearchUrl() {
    if (!S.searchOpen) return;
    var next = searchHref(S.searchQ);
    if ((location.pathname + location.search) !== next.replace(searchBase(), '') && location.pathname + location.search !== next) {
      history.replaceState({ fzSearch: 1 }, '', next);
    }
  }
  function syncSearchOverlay() {
    var ov = ensureSearchOverlay();
    if (!S.searchOpen) {
      ov.hidden = true;
      document.body.classList.remove('fz-search-lock');
      return;
    }
    ov.hidden = false;
    document.body.classList.add('fz-search-lock');
    var inp = document.getElementById('fzSearchQ');
    if (inp && inp.value !== (S.searchQ || '')) inp.value = S.searchQ || '';
    paintSearchResults();
    if (inp && document.activeElement !== inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
  }
  function openSearchOverlay() {
    S.searchOpen = true;
    S.search = false;
    var next = searchHref(S.searchQ);
    if (!(history.state && history.state.fzSearch)) history.pushState({ fzSearch: 1 }, '', next);
    else history.replaceState({ fzSearch: 1 }, '', next);
    syncSearchOverlay();
  }
  function closeSearchOverlay() {
    if (!S.searchOpen) return;
    S.searchOpen = false;
    S.searchQ = '';
    syncSearchOverlay();
    if (history.state && history.state.fzSearch) history.back();
    else if (/\/search\/?$/.test((location.pathname || '').replace(/^\/Fahmzy-manga(?=\/|$)/i, '') || '/')) {
      history.replaceState({}, '', searchBase() + '/');
    }
  }
  function closeSheet() {
    if (sheet) sheet.hidden = true;
    document.documentElement.classList.remove('fz-sheet-open');
    document.body.classList.remove('fz-sheet-open');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.documentElement.style.height = '';
    document.body.style.height = '';
    document.body.style.position = '';
    document.body.style.top = '';
  }
  function openSheet() {
    if (sheet) sheet.hidden = false;
    document.documentElement.classList.add('fz-sheet-open');
    document.body.classList.add('fz-sheet-open');
  }
  function render() {
    var p = (location.pathname || '/').replace(/^\/Fahmzy-manga(?=\/|$)/i, '') || '/', m;
    // Direct visits and reloads of /pustaka restore the path after the GitHub Pages 404 fallback.
    // Nav state starts at home, so the path has to select the Pustaka tab before the page is chosen.
    if (p === '/pustaka' || p === '/pustaka/') S.nav = 'pustaka';
    if (p === '/komik' || p === '/komik/') S.nav = 'komik';
    if (p === '/komunitas' || p === '/komunitas/') S.nav = 'komunitas';
    if (p === '/search' || p === '/search/') {
      S.nav = 'home';
      try {
        var sq = new URLSearchParams(location.search || '').get('q');
        if (sq != null) S.searchQ = sq;
      } catch (e) {}
      S.searchOpen = true;
    }
    stopAuto();
    var key = p + '|' + S.nav, same = key === lastViewKey; lastViewKey = key;
    var keepSheet = !!(same && sheet && !sheet.hidden);
    var done = function (html) { var y = window.scrollY; app.classList.toggle('fz-still', same); app.innerHTML = html; if (!same) { app.classList.remove('fz-route'); void app.offsetWidth; app.classList.add('fz-route'); } if (!keepSheet) closeSheet(); updateStagePhysics(0, false); if (window.FZChat) { try { window.FZChat.sync({ nav: S.nav, room: S.croom, user: S.user }); } catch (e) {} } if (window.FZFriends) { try { window.FZFriends.mount(); } catch (e) {} } if (window.FZForum) { try { window.FZForum.sync(); } catch (e) {} } if (p.indexOf('/chapter/') !== 0) window.scrollTo(0, same ? y : 0); try { if (typeof syncHomeSections === 'function') syncHomeSections(); if (typeof window.fzRenderHomeSections === 'function') window.fzRenderHomeSections(); } catch (e) {} syncSearchOverlay(); if (window.FZReader) window.FZReader.mount(); if (window.FZBook) window.FZBook.sync(window._rd && window._rd.s); if (S.prefs.preloadNext !== false && window._rd && window._rd.nextChapter) { pagesOf(window._rd.s, window._rd.nextChapter, window._rd.nextChapter.id).then(function (pages) { (pages || []).slice(0, 2).forEach(function (u) { var im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = u; }); }).catch(function () {}); } if (p.indexOf('/chapter/') === 0 && window.FZAccess) { var cm = p.match(/^\/chapter\/([^/]+)\/([^/]+)/); if (cm && (!window.FZReader || window.FZReader.shouldLog(decodeURIComponent(cm[1]), decodeURIComponent(cm[2])))) window.FZAccess.chapter(decodeURIComponent(cm[1]), decodeURIComponent(cm[2])).then(function (r) { if (r && r.throttled && window.FZReader) window.FZReader.notice(r.retry_after || 60); }).catch(function () {}); } if (p === '/admin-akses' || p === '/admin-akses/') loadAdminLogs(); };
    load().then(function () {
      if ((m = p.match(/^\/chapter\/([^/]+)\/([^/]+)/))) return pageChapter(decodeURIComponent(m[1]), decodeURIComponent(m[2])).then(done);
      if ((m = p.match(/^\/series\/([^/]+)/))) return pageSeries(decodeURIComponent(m[1])).then(done);
      if ((m = p.match(/^\/u\/([^/]+)/))) return pagePublicProfile(decodeURIComponent(m[1])).then(done);
      if (p === '/lencana' || p === '/lencana/') {
        var uidB = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
        var readyB = uidB && window.FZBadges ? window.FZBadges.load([uidB]) : Promise.resolve();
        return readyB.then(function () { return window.FZBadges ? window.FZBadges.pageHtml() : ''; }).then(function (html) { return done(topBar() + html + bottomNav()); });
      }
      if (S.nav === 'settings') return done(pageSettings());
      if (S.nav === 'panduan') return done(pagePanduan());
      if (S.nav === 'badge') return done(pageAuraBadge());
      if (S.nav === 'leaderboard') return done(pageLeaderboard());
      if (S.nav === 'pustaka') return done(pagePustaka());
      if (S.nav === 'komunitas') {
        try {
          var pendingRoom = sessionStorage.getItem('fz_open_room');
          if (pendingRoom) { S.croom = pendingRoom; sessionStorage.removeItem('fz_open_room'); }
        } catch (e) {}
        return done(pageKomunitas());
      }
      if (S.nav === 'profil') return done(pageProfil());
      if (p === '/privasi' || p === '/privasi/' || p === '/privasi.html') return done(pagePrivasi());
      if (p === '/lisensi' || p === '/lisensi/' || p === '/lisensi.html') return done(topBar() + '<div class="wrap page-anim"><h1>Lisensi</h1><p>Stiker forum memakai Twemoji. Copyright 2020 Twitter, Inc and other contributors. Grafis berlisensi CC-BY 4.0.</p><p><a href="https://creativecommons.org/licenses/by/4.0/">creativecommons.org/licenses/by/4.0</a></p></div>' + bottomNav());
      if (p === '/admin-akses' || p === '/admin-akses/') return done(pageAdminLogs());
      if (p !== '/' && p !== '/index.html' && p !== '/komik' && p !== '/komik/' && !/^\/series\//.test(p) && !/^\/chapter\//.test(p) && !/^\/u\//.test(p) && p !== '/lencana' && p !== '/lencana/' && p !== '/pustaka' && p !== '/pustaka/' && p !== '/komunitas' && p !== '/komunitas/' && p !== '/search' && p !== '/search/') {
        return done(pageNotFound());
      }
      return done(pageHome());
    }).catch(function (err) {
      app.innerHTML = '<div style="padding:24px;color:#ff6b6b;font-family:monospace;white-space:pre-wrap">RENDER ERROR: ' + (err && err.stack ? err.stack : err) + '</div>';
    });
  }
  function go(u) {
    var base = /^\/Fahmzy-manga(?=\/|$)/i.test(location.pathname || '') ? '/Fahmzy-manga' : '';
    var target = String(u || '/');
    if (base && target.charAt(0) === '/' && target.indexOf(base) !== 0) {
      target = base + (target === '/' ? '/' : target);
    }
    history.pushState({}, '', target);
    render();
  }
  window.addEventListener('popstate', function () {
    S.acctOpen = false;
    var p = (location.pathname || '/').replace(/^\/Fahmzy-manga(?=\/|$)/i, '') || '/';
    if (p !== '/search' && p !== '/search/') S.searchOpen = false;
    render();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.searchOpen) { closeSearchOverlay(); return; }
    if (e.key === 'Escape' && S.acctOpen) { S.acctOpen = false; render(); }
  });
  document.addEventListener('click', function (e) {
    if (!S.acctOpen) return;
    if (e.target.closest && (e.target.closest('#fzAcctMenu') || e.target.closest('[data-act="acct-menu"]'))) return;
    S.acctOpen = false;
    render();
  });

  var _blockClick = false;
  document.addEventListener('click', function (e) {
    if (_blockClick) { _blockClick = false; e.preventDefault(); return; }
    var a = e.target.closest('[data-go]');
    if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      if (S.searchOpen) {
        S.searchOpen = false;
        S.searchQ = '';
        syncSearchOverlay();
      }
      if (a.getAttribute('data-go') === '/') { S.nav = 'home'; S.q = ''; }
      S.acctOpen = false;
      return go(a.getAttribute('data-go'));
    }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act'), v = b.getAttribute('data-v'), r = window._rd;
    if (act === 'acct-menu') { S.acctOpen = !S.acctOpen; return render(); }
    if (S.acctOpen) S.acctOpen = false;
    if (act === 'acct-chat') { S.nav = 'komunitas'; S.croom = ''; S.q = ''; return location.pathname === '/' ? render() : go('/'); }

    if (act === 'nav') { S.nav = v; S.q = ''; S.search = false; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'tab') { S.tab = v; return render(); }
    if (act === 'slide') { S.slide = Number(v) || 0; updateStagePhysics(0, false); return; }
    if (act === 'ltab') { S.ltab = v; return render(); }
    if (act === 'ptab') { S.ptab = v; return render(); }
    if (act === 'dtab') { S.dtab = v; return render(); }
    if (act === 'atab') { S.auraTab = v; return render(); }
    if (act === 'bfilt') { S.badgeFilter = v; return render(); }
    if (act === 'lbtab') { S.lbTab = v; return render(); }
    if (act === 'rules-tgl') { S.rulesOpen = !S.rulesOpen; return render(); }
    if (act === 'csort') { S.comSort = S.comSort === 'new' ? 'top' : 'new'; return render(); }
    if (act === 'notif') { return openNotifSheet(); }
    if (act === 'ntab') { S.ntab = v; return openNotifSheet(); }
    if (act === 'close-sheet') { closeSheet(); return; }
    if (act === 'share-profile') { if (window.FZShare) window.FZShare.open({ username: S.user && S.user.username, name: S.user && S.user.name }); return; }
    if (act === 'share-user') { if (window.FZShare) window.FZShare.open({ username: v, name: b.getAttribute('data-name') }); return; }
    if (act === 'profile-login') {
      try { sessionStorage.setItem('fz_return_profile', '/u/' + encodeURIComponent(v)); sessionStorage.setItem('fz_pending_friend', v); } catch (e) {}
      S.nav = 'profil'; S.showAuth = true; return go('/');
    }
    if (act === 'profile-friend') {
      var friendUser = v;
      var friendKey = b.getAttribute('data-key');
      var friendAct = b.getAttribute('data-state');
      var friendId = b.getAttribute('data-id');
      if (friendAct === 'accept' && friendId) {
        profileRest('fahmzy_friend_requests?id=eq.' + encodeURIComponent(friendId), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'accepted' }) }).then(function () { render(); }).catch(function (err) { alert(err.message || 'Permintaan belum bisa diterima.'); });
        return;
      }
      if (friendAct !== 'add') return;
      profileRest('rpc/fahmzy_ensure_profile', { method: 'POST', body: '{}' }).then(function (ensured) {
        return profileRest('rpc/fahmzy_lookup_friend', { method: 'POST', body: JSON.stringify({ p_query: friendUser }) }).then(function (found) {
          if (!found || !found.user_key) throw new Error('Profil tidak ditemukan.');
          if (ensured && ensured.user_key === found.user_key) throw new Error('Tidak bisa menambahkan diri sendiri.');
          return profileRest('fahmzy_friend_requests', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
            from_key: ensured.user_key, to_key: found.user_key, from_owner: window.FZAuth.uid(), to_owner: found.owner_id || null,
            from_name: String((S.user && (S.user.name || S.user.username)) || 'Pembaca').slice(0, 40),
            to_name: String(found.display_name || found.username || friendUser).slice(0, 40), status: 'pending'
          }) });
        });
      }).then(function () { render(); }).catch(function (err) { alert(err.message || 'Permintaan belum terkirim.'); });
      return;
    }
    if (act === 'go-otp' || act === 'show-auth') { S.nav = 'profil'; S.showAuth = true; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'hide-auth') { S.showAuth = false; return render(); }
    if (act === 'amode') { if (S.authBusy) return; S.authMode = v; S.authMsg = ''; S.authErr = false; S.otpSent = false; S.regPass = ''; S.loginPass = ''; S.otpInput = ''; return render(); }

    if (act === 'fp-send' || act === 'fp-verify') {
      var fe = document.getElementById('regEmail'), fc = document.getElementById('otpCode'), fpw = document.getElementById('regPass');
      if (fe) S.regEmail = fe.value.trim();
      if (fc) S.otpInput = fc.value.trim();
      if (fpw) S.regPass = fpw.value;
      var sending = act === 'fp-send';
      if (S.authBusy) return;
      if (!S.regEmail) { S.authErr = true; S.authMsg = 'Masukkan email akun dulu.'; return render(); }
      if (sending && turnstileSiteKey() && !turnstileToken()) { S.authErr = true; S.authMsg = 'Selesaikan verifikasi captcha dulu.'; return render(); }
      if (!sending && (!S.otpInput || S.regPass.length < 6)) { S.authErr = true; S.authMsg = 'Isi kode OTP dan password baru minimal 6 karakter.'; return render(); }
      var payload = sending
        ? { purpose: 'reset', email: S.regEmail, captchaToken: turnstileToken(), cf_turnstile_response: turnstileToken() }
        : { purpose: 'reset', email: S.regEmail, code: S.otpInput, password: S.regPass };
      S.authBusy = true; S.authErr = false; S.authMsg = sending ? 'Mengirim kode OTP...' : 'Menyimpan password...'; render();
      fetch(sending ? '/auth/otp-send' : '/auth/otp-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(readAuthJson)
        .then(function (d) {
          S.authBusy = false;
          if (!d || !d.ok) { S.authErr = true; S.authMsg = (d && d.error) || 'Gagal memproses permintaan.'; return render(); }
          S.authErr = false;
          if (sending) { S.otpSent = false; S.authMsg = d.msg || 'Cek email untuk tautan reset password.'; return render(); }
          S.otpSent = false; S.authMode = 'login'; S.regPass = ''; S.otpInput = ''; S.showAuth = false; S.authMsg = '';
          persistUser(d.user); render();
        }).catch(function () { S.authBusy = false; S.authErr = true; S.authMsg = 'Tidak bisa terhubung. Cek koneksi internet lalu coba lagi.'; render(); });
      return;
    }
    if (act === 'go-settings') { S.nav = 'settings'; S.setSub = ''; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'go-akun') { S.nav = 'settings'; S.setSub = 'akun'; S.acctEdit = ''; S.acctMsg = ''; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'edit-akun-field') { S.acctEdit = v; S.acctMsg = ''; return render(); }
    if (act === 'cancel-akun-field') { S.acctEdit = ''; S.acctMsg = ''; return render(); }
    if (act === 'pick-photo' || act === 'pick-banner') {
      var fid = act === 'pick-photo' ? 'avaPick' : 'bnPick';
      var finp = document.getElementById(fid);
      if (!finp) {
        finp = document.createElement('input');
        finp.type = 'file'; finp.id = fid; finp.hidden = true;
        finp.accept = 'image/jpeg,image/png,image/webp';
        document.body.appendChild(finp);
      }
      finp.click();
      return;
    }
    if (act === 'frame-cat') { S.frameCat = v || 'semua'; return openAvatarModal(); }
    if (act === 'crop-zoom') {
      S.cropZoom = Math.max(1, Math.min(3, Number(S.cropZoom) + (v === '+' ? 0.1 : -0.1)));
      return openCropModal();
    }
    if (act === 'crop-rot') { S.cropRot = (Number(S.cropRot) + 90) % 360; return openCropModal(); }
    if (act === 'crop-reset') { S.cropZoom = 1; S.cropX = 0; S.cropY = 0; S.cropRot = 0; return openCropModal(); }
    if (act === 'save-crop') { return saveCrop(); }
    if (act === 'save-akun-field') { return saveAkunField(v); }
    if (act === 'set-sub') { S.nav = 'settings'; S.setSub = v; return render(); }
    if (act === 'go-panduan' || act === 'go-guide') { S.nav = 'panduan'; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'admin-logs') { loadAdminLogs(); return; }
    if (act === 'go-admin-logs') { return go('/admin-akses'); }
    if (act === 'go-lb') { S.nav = 'leaderboard'; loadLeaderboardData(); return location.pathname === '/' ? render() : go('/'); }
    if (act === 'go-badge') { S.nav = 'badge'; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'go-support') { S.nav = 'komunitas'; S.ctab = 'chat'; S.croom = 'respon-aduan'; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'faq-tgl') { var idxF = Number(v); S.faqOpen = S.faqOpen === idxF ? -1 : idxF; return render(); }

    if (act === 'open-avam') {
      S.avaModalTab = v || 'frame';
      S.draftAva = curAvatarUrl();
      S.draftFrame = curFrameCls();
      return openAvatarModal();
    }
    if (act === 'avam-tab') { S.avaModalTab = v; return openAvatarModal(); }
    if (act === 'pick-frame') { S.draftFrame = v; return openAvatarModal(); }
    if (act === 'pick-preset') { S.draftAva = v; return openAvatarModal(); }
    if (act === 'save-avatar-frame' && S.user) {
      S.user.avatar = S.draftAva || curAvatarUrl();
      S.user.frame = (!S.draftFrame || S.draftFrame === 'none') ? 'fr-none' : S.draftFrame;
      store.set('fm_user', S.user);
      try { localStorage.removeItem('fahmzy_github_border_v23'); } catch (e) {}
      if (Array.isArray(S.lbUsers)) {
        S.lbUsers = S.lbUsers.map(function (u) {
          if ((S.user.id && Number(u.id) === Number(S.user.id)) || (S.user.username && u.username === S.user.username)) {
            return Object.assign({}, u, { ava: S.user.avatar, frame: S.user.frame, name: S.user.name });
          }
          return u;
        });
      }
      saveServerProfile({ avatar: publicMedia(S.user.avatar), frame: S.user.frame }).then(function () {
        closeSheet(); render();
      }).catch(function (e) {
        S.acctMsg = (e && e.message) || 'Bingkai belum tersimpan. Coba lagi.';
        closeSheet(); render();
      });
      return;
    }
    if (act === 'open-bnm') {
      S.draftBanner = (S.user && S.user.banner) || '';
      S.cropKind = 'banner';
      S.cropSrc = S.draftBanner;
      S.cropZoom = 1; S.cropX = 0; S.cropY = 0; S.cropRot = 0;
      return openBannerModal();
    }
    if (act === 'save-banner' && S.user) {
      S.user.banner = S.draftBanner;
      S.user.bannerZoom = S.bannerZoom;
      S.user.bannerY = S.bannerY;
      store.set('fm_user', S.user);
      closeSheet(); return render();
    }

    if (act === 'upvote') {
      if (!window.FZAuth || !window.FZAuth.uid()) return;
      var seriesId = b.getAttribute('data-series'), mid = Number(b.getAttribute('data-mid'));
      var pack = seriesSocial[seriesId];
      if (!pack || !mid) return;
      var voted = !!(pack.votes && pack.votes[mid]);
      pack.votes = pack.votes || {};
      pack.votes[mid] = !voted;
      (pack.comments || []).forEach(function (it) { if (it.id === mid) it.up = Math.max(0, (it.up || 0) + (voted ? -1 : 1)); });
      render();
      var uid = window.FZAuth.uid();
      var req = voted
        ? seriesRest('fahmzy_series_comment_votes?comment_id=eq.' + mid + '&owner_id=eq.' + encodeURIComponent(uid), { method: 'DELETE' })
        : seriesRest('fahmzy_series_comment_votes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ comment_id: mid, owner_id: uid }) });
      req.then(function () { return loadSeriesSocial({ folder: seriesId }, true); }).then(function () { render(); }).catch(function () { loadSeriesSocial({ folder: seriesId }, true).then(function () { render(); }); });
      return;
    }

    if (act === 'tgl-pref') { S.prefs[v] = !S.prefs[v]; store.set('fm_prefs', S.prefs); return render(); }
    if (act === 'set-pref') { var k = b.getAttribute('data-k'); S.prefs[k] = (k === 'autoDelay') ? Number(v) : v; saveReaderPrefs(); return render(); }
    if (act === 'tgl-genre') {
      var listG = (S.user && S.user.genres) ? S.user.genres : S.obGenres;
      var iG = listG.indexOf(v);
      if (iG >= 0) listG.splice(iG, 1); else listG.push(v);
      if (S.user) { S.user.genres = listG; store.set('fm_user', S.user); }
      return render();
    }
    if (act === 'save-akun' && S.user) {
      var nm = document.getElementById('setName'), un = document.getElementById('setUser');
      var newName = nm ? nm.value.trim() : S.user.name;
      var newUser = un ? un.value.trim() : S.user.username;
      fetch('/auth/profile-save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: S.user.id, name: newName, username: newUser, avatar: S.user.avatar, genres: S.user.genres || [], onboarding_done: true })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok && d.user) {
          d.user.frame = S.user.frame; d.user.banner = S.user.banner; d.user.bannerZoom = S.user.bannerZoom; d.user.bannerY = S.user.bannerY;
          S.user = d.user; store.set('fm_user', d.user);
        }
        S.setSub = ''; render();
      }).catch(function () { S.setSub = ''; render(); });
      return;
    }

    if (act === 'snotif') {
      var sn = store.get('fm_snotif', []), idxS = sn.indexOf(v);
      if (idxS >= 0) sn.splice(idxS, 1); else sn.push(v);
      store.set('fm_snotif', sn); return render();
    }
    if (act === 'rate-open') { return openRateSheet(v); }
    if (act === 'set-rate') {
      var sidR = b.getAttribute('data-sid');
      var rating = Math.max(1, Math.min(5, Number(v) || 0));
      if (!sidR || !rating || !window.FZAuth || !window.FZAuth.uid()) { closeSheet(); return; }
      var packR = seriesSocial[sidR] || { key: sidR, comments: [], reviews: [], readers: [], summary: {}, myRate: 0, votes: {}, ready: true };
      packR.myRate = rating;
      seriesSocial[sidR] = packR;
      closeSheet();
      render();
      seriesRest('fahmzy_series_ratings?on_conflict=series_id,owner_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ series_id: sidR, owner_id: window.FZAuth.uid(), rating: rating, updated_at: new Date().toISOString() })
      }).then(function () { return loadSeriesSocial({ folder: sidR }, true); }).then(function () { render(); }).catch(function () {});
      return;
    }

    if (act === 'do-login') {
      if (S.authBusy) return;
      var idEl = document.getElementById('loginIdent'), pwEl = document.getElementById('loginPass');
      if (idEl) S.loginIdent = idEl.value.trim();
      if (pwEl) S.loginPass = pwEl.value;
      if (!S.loginIdent || !S.loginPass) { S.authErr = true; S.authMsg = 'Isi email dan password dulu.'; return render(); }
      if (turnstileSiteKey() && !turnstileToken()) { S.authErr = true; S.authMsg = 'Selesaikan verifikasi captcha dulu.'; return render(); }
      S.authBusy = true; S.authErr = false; S.authMsg = 'Memeriksa akun...'; render();
      fetch('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ident: S.loginIdent, password: S.loginPass, captchaToken: turnstileToken(), cf_turnstile_response: turnstileToken() }) })
        .then(readAuthJson)
        .then(function (d) {
          S.authBusy = false;
          if (d && d.ok && d.user) {
            persistUser(d.user); S.showAuth = false; S.authMsg = ''; S.loginPass = '';
            S.obStep = d.user.onboarding_done ? 0 : 1;
            loadServerProfile().then(function () { return refreshAdminFlag(); }).then(function () { render(); });
          } else { S.authErr = true; S.authMsg = (d && d.error) || 'Email atau password salah.'; }
          render();
        }).catch(function () { S.authBusy = false; S.authErr = true; S.authMsg = 'Tidak bisa terhubung. Cek koneksi internet lalu coba lagi.'; render(); });
      return;
    }

    if (act === 'otp-send') {
      if (S.authBusy) return;
      var uEl = document.getElementById('regUser'), pEl = document.getElementById('regPass'), eEl = document.getElementById('regEmail');
      if (uEl) S.regUser = uEl.value.trim();
      if (pEl) S.regPass = pEl.value;
      if (eEl) S.regEmail = eEl.value.trim();
      if (!S.regEmail) { S.authErr = true; S.authMsg = 'Masukkan alamat email dulu.'; return render(); }
      if (!S.regUser || S.regUser.length < 3) { S.authErr = true; S.authMsg = 'Username minimal 3 karakter.'; return render(); }
      if (!S.regPass || S.regPass.length < 6) { S.authErr = true; S.authMsg = 'Password minimal 6 karakter.'; return render(); }
      if (turnstileSiteKey() && !turnstileToken()) { S.authErr = true; S.authMsg = 'Selesaikan verifikasi captcha dulu.'; return render(); }
      S.authBusy = true; S.authErr = false; S.authMsg = window.FZAuth ? 'Membuat akun...' : 'Mengirim kode OTP ke ' + S.regEmail + '...'; render();
      var cfTok = turnstileToken();
      fetch('/auth/otp-send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: S.regUser, password: S.regPass, email: S.regEmail, captchaToken: cfTok, cf_turnstile_response: cfTok }) })
        .then(readAuthJson)
        .then(function (d) {
          S.authBusy = false;
          if (d && d.ok && d.user) {
            persistUser(d.user); S.showAuth = false; S.otpSent = false; S.authMsg = ''; S.regPass = '';
            S.obStep = 1; S.obName = d.user.name; S.obUser = d.user.username;
          } else if (d && d.ok) { S.otpSent = !d.confirm; S.authErr = false; S.authMsg = d.msg || 'Cek email untuk konfirmasi akun, lalu masuk.'; }
          else { S.authErr = true; S.authMsg = (d && d.error) || 'Pendaftaran gagal. Coba lagi.'; }
          render();
        }).catch(function () { S.authBusy = false; S.authErr = true; S.authMsg = 'Tidak bisa terhubung. Cek koneksi internet lalu coba lagi.'; render(); });
      return;
    }

    if (act === 'otp-verify') {
      if (S.authBusy) return;
      var cEl = document.getElementById('otpCode');
      var codeVal = cEl ? cEl.value.trim() : '';
      if (cEl) S.otpInput = codeVal;
      if (!/^\d{6}$/.test(codeVal)) { S.authErr = true; S.authMsg = 'Masukkan 6 digit kode OTP.'; return render(); }
      S.authBusy = true; S.authErr = false; S.authMsg = 'Memverifikasi kode OTP...'; render();
      fetch('/auth/otp-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: S.regEmail, code: codeVal, password: S.regPass, username: S.regUser }) })
        .then(readAuthJson)
        .then(function (d) {
          S.authBusy = false;
          if (d && d.ok && d.user) {
            persistUser(d.user);
            S.otpSent = false; S.showAuth = false; S.authMsg = ''; S.regPass = '';
            S.obStep = 1; S.obName = d.user.name; S.obUser = d.user.username; S.obGenres = d.user.genres || [];
          } else { S.authErr = true; S.authMsg = (d && d.error) || 'Kode OTP salah. Coba lagi.'; }
          render();
        }).catch(function () { S.authBusy = false; S.authErr = true; S.authMsg = 'Verifikasi gagal. Cek koneksi lalu coba lagi.'; render(); });
      return;
    }

    if (act === 'ob-choice') { S.obChoice = v; return render(); }
    if (act === 'ob-genre') { var idxG = S.obGenres.indexOf(v); if (idxG >= 0) S.obGenres.splice(idxG, 1); else S.obGenres.push(v); return render(); }
    if (act === 'ob-next') {
      if (S.obStep === 2) {
        var nEl = document.getElementById('obName'), unEl = document.getElementById('obUser');
        if (nEl && nEl.value.trim()) S.obName = nEl.value.trim();
        if (unEl && unEl.value.trim()) S.obUser = unEl.value.trim();
      }
      S.obStep = Number(v) || 1; return render();
    }
    if (act === 'ob-finish') {
      fetch('/auth/profile-save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: S.user.id, name: S.obName || S.user.name, username: S.obUser || S.user.username, avatar: S.obAvatar || S.user.avatar, genres: S.obGenres, onboarding_done: true })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok && d.user) { S.user = d.user; store.set('fm_user', d.user); }
        S.obStep = 0; render();
      }).catch(function () { S.obStep = 0; render(); });
      return;
    }
    if (act === 'otp-logout') {
      persistUser(null); S.obStep = 0; S.showAuth = false; S.authBusy = false; S.authMsg = '';
      fetch('/auth/logout', { method: 'POST' }).catch(function () {});
      return render();
    }

    if (act === 'ctab') { S.ctab = v; S.croom = ''; return render(); }
    if (act === 'save-bio') {
      var bioInp = document.getElementById('setBio');
      var nextBio = (window.FZSanitize && window.FZSanitize.text ? window.FZSanitize.text(bioInp && bioInp.value) : String((bioInp && bioInp.value) || '')).slice(0, 180);
      S.acctEdit = '';
      saveBioProfile(nextBio);
      return render();
    }
    if (act === 'croom') { S.croom = v; return render(); }
    if (act === 'cback') { S.croom = ''; return render(); }
    if (act === 'search') { openSearchOverlay(); return; }
    if (act === 'search-close') { closeSearchOverlay(); return; }
    if (act === 'back') return history.length > 1 ? go('/') : go('/');
    if (act === 'back-series') return go('/series/' + encodeURIComponent(v));
    if (act === 'order') { S.order = S.order === 'desc' ? 'asc' : 'desc'; return render(); }
    if (act === 'bm') {
      var l = store.get('fm_bm', []), i = l.indexOf(v);
      var on = i < 0;
      if (i >= 0) l.splice(i, 1); else l.push(v);
      store.set('fm_bm', l);
      var bmSeries = (S.series || []).filter(function (x) { return String(x.id) === String(v) || seriesKey(x) === String(v); })[0];
      if (bmSeries && window.FZAuth && window.FZAuth.uid()) {
        seriesRest('rpc/fahmzy_series_bookmark', { method: 'POST', body: JSON.stringify({ p_series: seriesKey(bmSeries), p_on: on }) }).then(function () {
          return loadSeriesSocial(bmSeries, true);
        }).then(function () { render(); }).catch(function () {});
      }
      return render();
    }
    if (!r) return;
    if (act === 'rprev' && r.older) return go(r.older);
    if (act === 'rnext' && r.newer) return go(r.newer);
    if (act === 'rmode') {
      sheet.innerHTML = readerSheet();
      openSheet();
      return;
    }
    if (act === 'read-pref') {
      S.prefs[b.getAttribute('data-k')] = v;
      saveReaderPrefs();
      sheet.innerHTML = readerSheet();
      openSheet();
      render();
      openSheet();
      sheet.innerHTML = readerSheet();
      return;
    }
    if (act === 'read-toggle') {
      var key = b.getAttribute('data-k');
      S.prefs[key] = !S.prefs[key];
      saveReaderPrefs();
      sheet.innerHTML = readerSheet();
      return;
    }
    if (act === 'rauto') {
      if (auto) { stopAuto(); b.classList.remove('on'); b.querySelector('svg').innerHTML = I.play; }
      else {
        auto = requestAnimationFrame(tickAuto);
        if (window.FZBook && window.FZBook.isOpen && window.FZBook.isOpen()) window.FZBook.setAuto(true, flipSeconds());
        b.classList.add('on');
        b.querySelector('svg').innerHTML = I.pause;
      }
      return;
    }
    if (act === 'rlist') {
      sheet.innerHTML = '<div class="box">' + r.list.map(function (c) { return '<button class="it ' + (c.id === r.cur ? 'on' : '') + '" data-act="pick" data-v="' + esc(c.id) + '">' + esc(c.title) + '</button>'; }).join('') + '</div>';
      openSheet(); return;
    }
    if (act === 'pick') return go('/chapter/' + encodeURIComponent(r.s.id) + '/' + encodeURIComponent(v));
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'avaPick' && e.target.files && e.target.files[0]) {
      var photoFile = e.target.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(photoFile.type)) { S.acctMsg = 'Pakai JPG, PNG, atau WebP.'; return render(); }
      if (photoFile.size > 5 * 1024 * 1024) { S.acctMsg = 'Foto maksimal 5 MB.'; return render(); }
      var fr = new FileReader();
      fr.onload = function () {
        S.obAvatar = fr.result; S.draftAva = fr.result;
        S.cropKind = 'photo'; S.cropSrc = fr.result; S.cropZoom = 1; S.cropX = 0; S.cropY = 0; S.cropRot = 0;
        openCropModal();
      };
      fr.readAsDataURL(photoFile);
    }
    if (e.target && e.target.id === 'bnPick' && e.target.files && e.target.files[0]) {
      var banFile = e.target.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(banFile.type)) { S.acctMsg = 'Pakai JPG, PNG, atau WebP.'; return render(); }
      if (banFile.size > 4 * 1024 * 1024) { S.acctMsg = 'Banner maksimal 4 MB.'; return render(); }
      var fr2 = new FileReader();
      fr2.onload = function () {
        S.draftBanner = fr2.result;
        S.cropKind = 'banner'; S.cropSrc = fr2.result; S.cropZoom = 1; S.cropX = 0; S.cropY = 0; S.cropRot = 0;
        openCropModal();
      };
      fr2.readAsDataURL(banFile);
    }
  });

  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });

  window.syncHomeSections = window.syncHomeSections || function () {};
  function syncHomeSections() {}
  function fzSmartKeepInputRender(inputId) {
    var oldInp = document.getElementById(inputId);
    if (!oldInp) { render(); return; }
    var val = oldInp.value, pos = oldInp.selectionStart;
    if (inputId === "q") {
      var curWrap = app.querySelector(".wrap");
      if (curWrap && !curWrap.contains(oldInp) && typeof pageHome === "function") {
        var tmp = document.createElement("div");
        tmp.innerHTML = pageHome();
        var newWrap = tmp.querySelector(".wrap");
        if (newWrap) {
          curWrap.innerHTML = newWrap.innerHTML;
          if (val.trim()) curWrap.classList.add("fz-search-active");
          else curWrap.classList.remove("fz-search-active");
          if (document.activeElement !== oldInp) oldInp.focus();
          return;
        }
      }
    }
    render();
    setTimeout(function () {
      var n = document.getElementById(inputId);
      if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
    }, 0);
  }
  document.addEventListener('touchstart', function () { if (auto) autoPaused = true; }, { passive: true });
  document.addEventListener('touchend', function () { autoPaused = false; autoLast = 0; }, { passive: true });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'fzAutoSpeed') {
      S.prefs.autoSpeed = clampSpeed(e.target.value);
      saveReaderPrefs();
      if (auto && window.FZBook && window.FZBook.isOpen && window.FZBook.isOpen()) window.FZBook.setAuto(true, flipSeconds());
      return;
    }
    if (e.target.id === 'cropZoom') {
      S.cropZoom = Number(e.target.value) || 1;
      var tCrop = cropTransform();
      var cropImg = document.getElementById('fzCropImg'), cropPrev = document.getElementById('fzCropPrev'), cropLbl = document.getElementById('cropZoomLbl');
      if (cropImg) cropImg.style.transform = tCrop;
      if (cropPrev) cropPrev.style.transform = tCrop;
      if (cropLbl) cropLbl.textContent = Number(S.cropZoom).toFixed(1) + 'x';
      return;
    }
    if (e.target.id === 'bnZoom') {
      S.bannerZoom = Number(e.target.value) || 1;
      var im = document.getElementById('bnImg');
      if (im) im.style.transform = 'scale(' + S.bannerZoom + ')';
    }
    if (e.target.id === 'bnPosY') {
      S.bannerY = Number(e.target.value) || 50;
      var im2 = document.getElementById('bnImg');
      if (im2) im2.style.objectPosition = '50% ' + S.bannerY + '%';
    }
    if (e.target.id === 'fzSearchQ') { S.searchQ = e.target.value; scheduleSearchPaint(); syncSearchUrl(); return; }
    if (e.target.id === 'q') { S.q = e.target.value; fzSmartKeepInputRender('q'); return; }
    if (e.target.id === 'cq') { S.cq = e.target.value; fzSmartKeepInputRender('cq'); return; }
    if (e.target.id === 'faqQ') { S.faqQ = e.target.value; fzSmartKeepInputRender('faqQ'); return; }
    if (e.target.id === 'setBio') {
      var bioCount = document.getElementById('fzBioCount');
      if (bioCount) bioCount.textContent = String(e.target.value || '').length + '/180';
      return;
    }
    if (e.target.id === 'loginIdent') S.loginIdent = e.target.value;
    if (e.target.id === 'loginPass') S.loginPass = e.target.value;
    if (e.target.id === 'regUser') S.regUser = e.target.value;
    if (e.target.id === 'regPass') S.regPass = e.target.value;
    if (e.target.id === 'regEmail') S.regEmail = e.target.value;
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'sform') {
      e.preventDefault();
      if (!S.user || !window.FZAuth || !window.FZAuth.uid()) return;
      var seriesId = e.target.getAttribute('data-series');
      var sinp = document.getElementById('smsg');
      if (!sinp || !sinp.value.trim() || !seriesId) return;
      var body = sinp.value.trim();
      sinp.value = '';
      seriesRest('fahmzy_series_comments', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
        series_id: seriesId, owner_id: window.FZAuth.uid(),
        display_name: String(S.user.name || S.user.username || 'Pembaca').slice(0, 40),
        username: S.user.username || null,
        avatar: /^https:\/\//.test(S.user.avatar || '') ? S.user.avatar : null,
        frame: S.user.frame || null, body: body
      }) }).then(function () { return loadSeriesSocial({ folder: seriesId }, true); }).then(function () { render(); }).catch(function (err) { alert(err.message || 'Komentar belum terkirim.'); });
    }
    if (e.target && e.target.id === 'rform') {
      e.preventDefault();
      if (!S.user || !window.FZAuth || !window.FZAuth.uid()) return;
      var reviewSeries = e.target.getAttribute('data-series');
      var rinp = document.getElementById('rmsg');
      var art = document.getElementById('rArt'), story = document.getElementById('rStory');
      if (!rinp || !rinp.value.trim() || !reviewSeries) return;
      seriesRest('fahmzy_series_reviews?on_conflict=series_id,owner_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({
        series_id: reviewSeries, owner_id: window.FZAuth.uid(),
        display_name: String(S.user.name || S.user.username || 'Pembaca').slice(0, 40),
        username: S.user.username || null,
        avatar: /^https:\/\//.test(S.user.avatar || '') ? S.user.avatar : null,
        frame: S.user.frame || null,
        body: rinp.value.trim(),
        art: art && art.value.trim() ? art.value.trim() : null,
        story: story && story.value.trim() ? story.value.trim() : null,
        score: null
      }) }).then(function () { return loadSeriesSocial({ folder: reviewSeries }, true); }).then(function () { render(); }).catch(function (err) { alert(err.message || 'Review belum terkirim.'); });
    }
  });

  var _dragStart = 0, _dragging = false, _dragDx = 0;
  document.addEventListener('touchstart', function (e) { if (e.target.closest('#stage')) { _dragStart = e.touches[0].clientX; _dragging = true; _dragDx = 0; } }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (!_dragging) return; _dragDx = e.touches[0].clientX - _dragStart; updateStagePhysics(_dragDx, true); }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!_dragging) return;
    _dragging = false;
    if (Math.abs(_dragDx) > 28) { _blockClick = true; S.slide += _dragDx < 0 ? Math.max(1, Math.round(Math.abs(_dragDx) / 145)) : -Math.max(1, Math.round(Math.abs(_dragDx) / 145)); }
    updateStagePhysics(0, false);
    _dragDx = 0;
  }, { passive: true });

  var _lastY = window.scrollY || 0, _navTick = false;
  window.addEventListener('scroll', function () {
    if (_navTick) return;
    _navTick = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || 0;
      var nav = document.querySelector('.nav');
      if (nav) {
        if (y > 90 && y - _lastY > 8) nav.classList.add('mini');
        else if (_lastY - y > 8 || y <= 40) nav.classList.remove('mini');
      }
      _lastY = y;
      _navTick = false;
    });
  }, { passive: true });

  (window.FZAuth && window.FZAuth.ready ? window.FZAuth.ready : Promise.resolve()).then(function () {
    if (window.FZAuth) {
      var authUser = window.FZAuth.user();
      if (authUser) persistUser(authUser);
      else {
        var legacy = S.user || store.get('fm_user', null) || store.get('fz_gh_user', null);
        persistUser(null);
        try { localStorage.removeItem('fz_gh_user'); } catch (e) {}
        if (legacy) {
          var seen = false;
          try { seen = localStorage.getItem('fz_relogin_prompt') === '1'; } catch (e) {}
          if (!seen) {
            try { localStorage.setItem('fz_relogin_prompt', '1'); } catch (e) {}
            S.nav = 'profil';
            S.showAuth = true;
            S.authErr = false;
            S.authMsg = 'Keamanan akun sudah diperbarui. Masuk ulang dengan Google atau email untuk membuka profil kamu.';
          }
        }
      }
    }
    render();
    if (window.FZAuth && window.FZAuth.user()) {
      loadServerProfile().then(function () { return refreshAdminFlag(); }).then(function () {
        var back = '';
        try { back = sessionStorage.getItem('fz_return_profile') || ''; } catch (e) {}
        if (back && back.indexOf('/u/') === 0) {
          try { sessionStorage.removeItem('fz_return_profile'); } catch (e2) {}
          return go(back);
        }
        render();
      }).catch(function () {});
    }
  });


  



  


/* =========================================================
   MODUL FORUM KOMUNITAS & TOMBOL KEMBALI (<) AMAN
   ========================================================= */
(function () {
  function escH(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function timeAgo(ts) {
    var diff = Math.max(1, Math.floor(Date.now() / 1000) - (ts || 0));
    if (diff < 60) return diff + ' detik lalu';
    if (diff < 3600) return Math.floor(diff / 60) + ' menit lalu';
    if (diff < 86400) return Math.floor(diff / 3600) + ' jam lalu';
    return Math.floor(diff / 86400) + ' hari lalu';
  }

  var FM = { cat: 'semua', sort: 'baru', q: '' };

  window.renderForumPage = function (subCat) {
    if (subCat) FM.cat = String(subCat).toLowerCase();
    var app = document.getElementById('app');
    if (!app) return;
    var cats = [
      { id: 'semua', label: 'Semua' },
      { id: 'pengumuman', label: 'Pengumuman' },
      { id: 'info-komik', label: 'Info Komik' },
      { id: 'review', label: 'Review' },
      { id: 'tanya', label: 'Tanya' },
      { id: 'teori', label: 'Teori' },
      { id: 'polling', label: 'Polling' },
      { id: 'off-topic', label: 'Off-topic' }
    ];
    var cur = cats.filter(function (c) { return c.id === FM.cat; })[0] || cats[0];

    app.innerHTML =
      '<div class="wrap" style="padding-bottom:96px">' +
        '<div class="fm-head">' +
          '<div class="fm-title-grp">' +
            '<button type="button" class="fm-back" id="fmBackBtn">&#8592;</button>' +
            '<h2 style="margin:0;font-size:20px">' + escH(cur.id === 'semua' ? 'Forum Komunitas' : cur.label) + '</h2>' +
          '</div>' +
          '<button type="button" class="fm-new-btn" id="fmOpenNewBtn">+ Tulis</button>' +
        '</div>' +
        '<div class="fm-cats">' +
          cats.map(function (c) {
            return '<button type="button" class="fm-cat-pill' + (FM.cat === c.id ? ' active' : '') + '" data-cat="' + c.id + '">' + escH(c.label) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="fm-bar">' +
          '<input class="fm-search" id="fmSearchInp" placeholder="Cari di ' + escH(cur.label) + '..." value="' + escH(FM.q) + '">' +
          '<div class="fm-sort">' +
            '<button type="button" class="' + (FM.sort === 'hot' ? 'active' : '') + '" data-sort="hot">Hot</button>' +
            '<button type="button" class="' + (FM.sort === 'baru' ? 'active' : '') + '" data-sort="baru">Baru</button>' +
          '</div>' +
        '</div>' +
        '<div id="fmFeedList"><div class="empty">Memuat diskusi komunitas...</div></div>' +
      '</div>';

    document.getElementById('fmBackBtn').onclick = function () {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    };
    document.getElementById('fmOpenNewBtn').onclick = openNewForumModal;

    app.querySelectorAll('.fm-cat-pill').forEach(function (b) {
      b.onclick = function () { window.renderForumPage(b.getAttribute('data-cat')); };
    });
    app.querySelectorAll('.fm-sort button').forEach(function (b) {
      b.onclick = function () { FM.sort = b.getAttribute('data-sort'); window.renderForumPage(FM.cat); };
    });
    var sInp = document.getElementById('fmSearchInp');
    sInp.oninput = function () { FM.q = sInp.value; loadForumList(); };
    loadForumList();
  };

  function loadForumList() {
    var box = document.getElementById('fmFeedList');
    if (!box) return;
    fetch('/api/forum/posts?category=' + encodeURIComponent(FM.cat) + '&sort=' + encodeURIComponent(FM.sort) + '&q=' + encodeURIComponent(FM.q))
      .then(function (r) { return r.json(); })
      .then(function (res) {
        var list = (res && res.posts) || [];
        if (!list.length) {
          box.innerHTML = '<div class="empty">Belum ada postingan di kategori ini.</div>';
          return;
        }
        box.innerHTML = list.map(function (p) {
          var stars = (p.category === 'review' && p.rating > 0)
            ? '<div class="fm-stars">' + '&#9733;'.repeat(Math.round(p.rating / 2)) + '&#9734;'.repeat(5 - Math.round(p.rating / 2)) + ' <span style="color:var(--muted);font-size:12px">' + p.rating + '/10</span></div>'
            : '';
          var body = p.is_spoiler
            ? '<div class="fm-spoiler-box" data-reveal="1" data-txt="' + escH(p.body) + '">Spoiler — Ketuk untuk melihat</div>'
            : '<div class="fm-body">' + escH(p.body) + '</div>';
          var imgs = (p.images && p.images.length)
            ? '<div class="fm-imgs">' + p.images.map(function (u) { return '<img src="' + escH(u) + '" alt="">'; }).join('') + '</div>'
            : '';
          var poll = '';
          if (p.poll && Array.isArray(p.poll.options)) {
            var tot = p.poll.options.reduce(function (a, o) { return a + (o.votes ? o.votes.length : 0); }, 0);
            poll = '<div style="margin-bottom:10px">' + p.poll.options.map(function (o, i) {
              var vc = o.votes ? o.votes.length : 0;
              var pct = tot ? Math.round((vc / tot) * 100) : 0;
              return '<div class="fm-poll-opt" data-vp="' + p.id + '" data-vi="' + i + '"><div class="fm-poll-fill" style="width:' + pct + '%"></div><span>' + escH(o.text) + '</span><span>' + pct + '%</span></div>';
            }).join('') + '</div>';
          }
          var comic = p.comic_title
            ? '<div class="fm-comic-embed"><div class="fm-comic-embed-left">' + (p.comic_cover ? '<img src="' + escH(p.comic_cover) + '">' : '') + '<div class="fm-comic-embed-title">' + escH(p.comic_title) + '</div></div><button type="button" class="fm-read-btn" data-oc="' + escH(p.comic_id || p.comic_title) + '">Baca</button></div>'
            : '';
          return '<article class="fm-card">' +
            (p.is_pinned ? '<div class="fm-pin">&#128204; PINNED</div>' : '') +
            '<div class="fm-author"><img src="' + escH(p.author_avatar || '/favicon.ico') + '" style="width:34px;height:34px;border-radius:50%;object-fit:cover"><span class="fm-author-name">' + escH(p.author_name || 'Hunter') + '</span>' + (p.author_badge ? '<span class="fm-badge">' + escH(p.author_badge) + '</span>' : '') + '</div>' +
            stars +
            '<h3 class="fm-post-title">' + escH(p.title) + '</h3>' +
            '<div class="fm-meta"><span class="fm-tag">' + escH(p.category) + '</span><span>' + timeAgo(p.created_at) + '</span></div>' +
            body + imgs + poll + comic +
            '<div class="fm-actions"><button type="button" class="fm-act-btn' + (p.liked_by_me ? ' liked' : '') + '" data-lp="' + p.id + '">&#128077; ' + (p.likes_count || 0) + '</button><button type="button" class="fm-act-btn" data-rp="' + p.id + '">&#128172; ' + (p.replies_count || 0) + '</button></div>' +
            '<div id="fmRepBox_' + p.id + '" style="display:none;margin-top:8px"></div>' +
          '</article>';
        }).join('');

        box.querySelectorAll('[data-reveal]').forEach(function (el) { el.onclick = function () { el.outerHTML = '<div class="fm-body">' + escH(el.getAttribute('data-txt')) + '</div>'; }; });
        box.querySelectorAll('[data-lp]').forEach(function (b) {
          b.onclick = function () { fetch('/api/forum/posts/' + b.getAttribute('data-lp') + '/like', { method: 'POST' }).then(loadForumList); };
        });
        box.querySelectorAll('[data-vp]').forEach(function (b) {
          b.onclick = function () {
            fetch('/api/forum/posts/' + b.getAttribute('data-vp') + '/vote', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ option_index: Number(b.getAttribute('data-vi')) })
            }).then(loadForumList);
          };
        });
        box.querySelectorAll('[data-oc]').forEach(function (b) {
          b.onclick = function () {
            history.pushState({}, '', '/series/' + encodeURIComponent(b.getAttribute('data-oc')));
            window.dispatchEvent(new PopStateEvent('popstate'));
          };
        });
        box.querySelectorAll('[data-rp]').forEach(function (b) {
          b.onclick = function () {
            var pid = b.getAttribute('data-rp');
            var rb = document.getElementById('fmRepBox_' + pid);
            if (rb.style.display === 'block') { rb.style.display = 'none'; return; }
            rb.style.display = 'block';
            fetch('/api/forum/posts/' + pid).then(function (r) { return r.json(); }).then(function (d) {
              var reps = (d && d.replies) || [];
              rb.innerHTML = reps.map(function (rp) {
                return '<div style="padding:6px 0;font-size:12.5px"><strong style="color:#fde047">' + escH(rp.author_name || 'Hunter') + '</strong>: ' + escH(rp.body) + '</div>';
              }).join('') + '<div style="display:flex;gap:6px;margin-top:6px"><input id="fmRi_' + pid + '" class="fm-search" style="padding:7px 10px" placeholder="Tulis balasan..."><button type="button" class="fm-new-btn" id="fmRs_' + pid + '">Kirim</button></div>';
              document.getElementById('fmRs_' + pid).onclick = function () {
                var v = document.getElementById('fmRi_' + pid).value.trim();
                if (!v) return;
                fetch('/api/forum/posts/' + pid + '/reply', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ body: v })
                }).then(loadForumList);
              };
            });
          };
        });
      });
  }

  function openNewForumModal() {
    var draft = { type: 'teori', spoiler: false, rating: 9, pollDays: 3, pollOpts: ['', ''], images: [] };
    var wrap = document.createElement('div');
    wrap.className = 'fm-modal-backdrop';
    function redraw() {
      var pollHtml = draft.type === 'polling'
        ? '<div class="fm-step-lbl">3 · PILIHAN POLLING</div><div class="fm-box">' +
          draft.pollOpts.map(function (v, i) { return '<input class="fm-input fm-pi" data-i="' + i + '" value="' + escH(v) + '" placeholder="Pilihan ' + (i + 1) + '" style="margin-bottom:6px;background:#10131b;padding:8px;border-radius:8px">'; }).join('') +
          '<button type="button" id="fmAddO" style="background:0;border:0;color:#fde047;font-weight:700">+ Tambah pilihan</button></div>'
        : '';
      wrap.innerHTML =
        '<div class="fm-modal">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
            '<button type="button" id="fmCl" style="background:0;border:0;color:#fff;font-size:18px">&#10005;</button>' +
            '<strong>Post baru</strong>' +
            '<button type="button" id="fmSub" class="fm-new-btn">Post</button>' +
          '</div>' +
          '<div class="fm-step-lbl">1 · JENIS POST</div>' +
          '<div class="fm-type-grid">' +
            ['teori', 'tanya', 'rekomendasi', 'polling', 'review', 'off-topic'].map(function (t) {
              return '<button type="button" class="fm-type-btn' + (draft.type === t ? ' active' : '') + '" data-t="' + t + '">' + t.toUpperCase() + '</button>';
            }).join('') +
          '</div>' +
          '<div class="fm-step-lbl">2 · KOMIK YANG DIBAHAS · OPSIONAL</div>' +
          '<div class="fm-box"><input id="fmCk" class="fm-input" placeholder="Judul komik (opsional)..."></div>' +
          pollHtml +
          '<div class="fm-step-lbl">4 · ISI</div>' +
          '<div class="fm-box">' +
            '<input id="fmTt" class="fm-input" style="font-weight:800" placeholder="Judul singkat">' +
            '<textarea id="fmBd" class="fm-textarea" placeholder="Tulis diskusi kamu..."></textarea>' +
            '<div style="display:flex;gap:8px;margin-top:8px">' +
              '<label class="fm-read-btn">&#128247; Gambar (' + draft.images.length + '/4)<input type="file" id="fmFl" accept="image/*" multiple style="display:none"></label>' +
              '<button type="button" id="fmSp" class="fm-read-btn">' + (draft.spoiler ? 'Spoiler Aktif' : 'Tandai spoiler') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      wrap.querySelector('#fmCl').onclick = function () { wrap.remove(); };
      wrap.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { draft.type = b.getAttribute('data-t'); redraw(); }; });
      var ao = wrap.querySelector('#fmAddO');
      if (ao) ao.onclick = function () { draft.pollOpts.push(''); redraw(); };
      wrap.querySelectorAll('.fm-pi').forEach(function (inp) { inp.oninput = function () { draft.pollOpts[Number(inp.getAttribute('data-i'))] = inp.value; }; });
      wrap.querySelector('#fmSp').onclick = function () { draft.spoiler = !draft.spoiler; redraw(); };
      wrap.querySelector('#fmFl').onchange = function (e) {
        Array.from(e.target.files || []).slice(0, 4 - draft.images.length).forEach(function (f) {
          var rd = new FileReader(); rd.onload = function () { draft.images.push(rd.result); redraw(); }; rd.readAsDataURL(f);
        });
      };
      wrap.querySelector('#fmSub').onclick = function () {
        var tt = wrap.querySelector('#fmTt').value.trim();
        var bd = wrap.querySelector('#fmBd').value.trim();
        var ck = wrap.querySelector('#fmCk').value.trim();
        if (!tt || !bd) return;
        fetch('/api/forum/posts', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: draft.type, title: tt, body: bd, comic_title: ck, is_spoiler: draft.spoiler, images: draft.images, poll_options: draft.pollOpts, poll_days: 3 })
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (res && res.ok) { wrap.remove(); window.renderForumPage(draft.type); }
        });
      };
    }
    document.body.appendChild(wrap);
    redraw();
  }

  // Cek rute /community/forum saat load & popstate
  function checkForumRoute() {
    var p = location.pathname || '/';
    if (p.indexOf('/community') === 0) {
      var sub = p.split('/')[3] || 'semua';
      setTimeout(function () { window.renderForumPage(sub); }, 30);
    }
  }
  window.addEventListener('popstate', checkForumRoute);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', checkForumRoute);
  else checkForumRoute();

  // Tombol kembali (<) di halaman detail komik selalu pulang ke Beranda '/'
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.back, .btn-back');
    if (!btn) return;
    if ((location.pathname || '').indexOf('/series/') === 0) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, true);
})();

/* =========================================================
   ENGINE ANIMASI BOX-FRAME MUNCUL 1 PER 1 DARI BERBAGAI ARAH
   ========================================================= */
(function () {
  var lastStamp = 0;

  function triggerBoxFrameCascade() { return;
    var now = Date.now();
    if (now - lastStamp < 90) return;
    lastStamp = now;

    var root = document.getElementById('app');
    if (!root) return;

    var targets = root.querySelectorAll(
      '.card, .series-card, .ch-item, .chapter-item, .stat, .stat-box, .fm-card, .cm-hub-card, .cm-side-item, .hero, .pill, .row-item, article'
    );
    var idx = 0;
    targets.forEach(function (el) {
      if (el.closest('.pages')) return; // Jangan animasikan halaman reader manga agar tetap rapat
      el.classList.remove('fz-anim-box', 'fz-dir-0', 'fz-dir-1', 'fz-dir-2', 'fz-dir-3', 'fz-dir-4');
      void el.offsetWidth; // Force reflow agar animasi selalu jalan ulang saat back / pindah halaman
      var dir = (idx * 3 + (idx >> 1)) % 5; // Variasi arah: bawah, kiri, kanan, atas, zoom
      el.style.setProperty('--fz-i', Math.min(idx, 18));
      el.classList.add('fz-anim-box', 'fz-dir-' + dir);
      idx++;
    });
  }

  // Jalankan setiap kali DOM di #app berubah (navigasi maju, back, ganti tab, filter)
  function initCascadeObserver() {
    var root = document.getElementById('app');
    if (!root) return;
    var timer = null;
    var obs = new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(triggerBoxFrameCascade, 16);
    });
    obs.observe(root, { childList: true, subtree: false });
    triggerBoxFrameCascade();
  }

  window.addEventListener('popstate', function () {
    setTimeout(triggerBoxFrameCascade, 25);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCascadeObserver);
  } else {
    initCascadeObserver();
  }
})();

/* =========================================================
   ENGINE ANIMASI DETAIL SERIES (MARKER, KIRI/KANAN, COUNT-UP, TYPEWRITER)
   ========================================================= */
(function () {
  var lastSeriesRun = 0;

  function animateCountUp(el, duration) {
    if (!el || el.dataset.fzCounted === '1') return;
    var raw = (el.textContent || '').trim();
    var m = raw.match(/^([^0-9.-]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
    if (!m) return;
    el.dataset.fzCounted = '1';

    var prefix = m[1] || '';
    var target = parseFloat(m[2]);
    var suffix = m[3] || '';
    var decimals = (m[2].indexOf('.') !== -1) ? m[2].split('.')[1].length : 0;
    var startTime = performance.now();
    var dur = 1550;

    function tick(now) {
      var t = Math.min(1, (now - startTime) / dur);
      var ease = 1 - Math.pow(1 - t, 5); // Quintic ease-out: melambat super mulus di akhir
      var cur = target * ease;
      var formatted = decimals > 0 ? cur.toFixed(decimals) : Math.round(cur).toString();
      el.textContent = prefix + formatted + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = raw;
    }
    el.textContent = prefix + (decimals > 0 ? (0).toFixed(decimals) : '0') + suffix;
    requestAnimationFrame(tick);
  }

  function animateTypewriter(el) {
    if (!el || el.dataset.fzTyped === '1') return;
    var fullText = (el.textContent || '').trim();
    if (fullText.length < 25) return;
    el.dataset.fzTyped = '1';

    var lockedH = el.offsetHeight;
    if (lockedH > 20) el.style.minHeight = lockedH + 'px';

    el.textContent = '';
    var textNode = document.createTextNode('');
    var cursor = document.createElement('span');
    cursor.className = 'fz-tw-cursor';
    el.appendChild(textNode);
    el.appendChild(cursor);

    var total = fullText.length;
    var totalDur = Math.min(2200, Math.max(1100, total * 8)); // Kecepatan proporsional & mulus
    var startAt = performance.now() + 220;

    function rafType(now) {
      if (now < startAt) {
        requestAnimationFrame(rafType);
        return;
      }
      var progress = Math.min(1, (now - startAt) / totalDur);
      var eased = 1 - Math.pow(1 - progress, 1.35);
      var count = Math.floor(eased * total);
      if (textNode.nodeValue.length !== count) {
        textNode.nodeValue = fullText.slice(0, count);
      }
      if (progress < 1) {
        requestAnimationFrame(rafType);
      } else {
        textNode.nodeValue = fullText;
        setTimeout(function () {
          if (cursor.parentNode) cursor.remove();
          el.style.minHeight = '';
        }, 700);
      }
    }
    requestAnimationFrame(rafType);
  }

  function applySeriesAnimations() {
    var path = location.pathname || '/';
    if (path.indexOf('/series/') !== 0) return;

    var root = document.getElementById('app');
    if (!root) return;

    // 1. Judul Komik -> Text Marker Highlight
    var titleEl = root.querySelector('h1, h2, .series-title, .title');
    if (titleEl && !titleEl.dataset.fzMarked && (titleEl.textContent || '').trim().length > 1) {
      titleEl.dataset.fzMarked = '1';
      var txt = titleEl.textContent.trim();
      titleEl.innerHTML = '<span class="fz-marker-title">' + txt.replace(/[&<>]/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c];
      }) + '</span>';
    }

    // 2. Kotak Statistik (Rating, Bookmark, Views, Rank) -> Kiri & Kanan + Number Count-Up
    var statBoxes = root.querySelectorAll('.stat, .stat-box, .stats > div, .metric');
    statBoxes.forEach(function (box, idx) {
      if (box.dataset.fzSlid) return;
      box.dataset.fzSlid = '1';
      box.style.setProperty('--fz-stagger', idx);
      // 2 kotak pertama (Rating, Bookmark) dari KIRI; 2 kotak berikutnya (Views, Rank) dari KANAN
      box.classList.add(idx < 2 ? 'fz-slide-left' : 'fz-slide-right');

      var numEl = box.querySelector('strong, b, .val, .num, div:first-child');
      if (numEl) animateCountUp(numEl, 1550);
    });

    // 3. Tombol Aksi (Lanjut baca, Notif mati, Tersimpan, Rating 5/5) -> Kolom Kiri & Kolom Kanan
    var actionBtns = Array.from(root.querySelectorAll('button, a.btn')).filter(function (b) {
      if (b.closest('nav') || b.classList.contains('back') || b.classList.contains('btn-back')) return false;
      var t = (b.textContent || '').trim();
      return /baca|notif|simpan|bookmark|rating|sepuh/i.test(t);
    });
    actionBtns.forEach(function (btn, idx) {
      if (btn.dataset.fzBtnSlid) return;
      btn.dataset.fzBtnSlid = '1';
      btn.style.setProperty('--fz-stagger', idx + 1);
      // Tombol posisi kiri (genap: Lanjut baca, Tersimpan) dari KIRI; posisi kanan (ganjil: Notif mati, Rating 5/5) dari KANAN
      btn.classList.add(idx % 2 === 0 ? 'fz-slide-left' : 'fz-slide-right');
    });

    // 4. Paragraf Sinopsis ("Karena dia memiliki warisan...") -> Typewriter
    var synEl = root.querySelector('.synopsis, .desc, .summary, p');
    if (!synEl) {
      var candidates = Array.from(root.querySelectorAll('div, p')).filter(function (el) {
        return el.children.length === 0 && (el.textContent || '').trim().length > 60;
      });
      synEl = candidates[0] || null;
    }
    if (synEl) animateTypewriter(synEl);
  }

  function watchSeries() {
    var root = document.getElementById('app');
    if (!root) return;
    var obs = new MutationObserver(function () {
      var now = Date.now();
      if (now - lastSeriesRun < 40) return;
      lastSeriesRun = now;
      applySeriesAnimations();
    });
    obs.observe(root, { childList: true, subtree: true });
    applySeriesAnimations();
  }

  window.addEventListener('popstate', function () {
    setTimeout(applySeriesAnimations, 30);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchSeries);
  } else {
    watchSeries();
  }
})();

/* =========================================================
   ENGINE BERANDA UTUH (KHUSUS TAB HOME, TIDAK BOCOR KE TAB KOMIK)
   ========================================================= */
(function () {
  var UPD_FILTER = 'semua';
  var UPD_EXPANDED = false;
  var HIDE_Q_BANNER = localStorage.getItem('fz_hide_qbanner') === '1';
  var READ_QUEUE = [];
  try { READ_QUEUE = JSON.parse(localStorage.getItem('fz_read_queue') || '[]'); } catch (e) {}

  function saveQueue() {
    try { localStorage.setItem('fz_read_queue', JSON.stringify(READ_QUEUE)); } catch (e) {}
  }

  function escS(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function resolveCover(raw) {
    if (!raw) return '/favicon.ico';
    var u = String(raw);
    if (u.indexOf('http') === 0) return window.__fzThumb(u, 320);
    if (u.indexOf('/repo-api/') === 0 || u.indexOf('/shngm-img/') === 0) return u;
    u = u.replace(/^\/?api\//, '');
    return '/repo-api/' + u.split('/').map(encodeURIComponent).join('/');
  }

  function fetchCatalogList() {
    if (typeof S !== 'undefined' && S && Array.isArray(S.series) && S.series.length) {
      window.ALL_SERIES = S.series;
      return Promise.resolve(S.series);
    }
    if (Array.isArray(window.ALL_SERIES) && window.ALL_SERIES.length) {
      return Promise.resolve(window.ALL_SERIES);
    }
    var localCandidates = [
      '/repo-api/index.json',
      'fahmzy_local_catalog.json',
      '/fahmzy_local_catalog.json',
      'web/fahmzy_local_catalog.json',
      'public/fahmzy_local_catalog.json'
    ];
    function tryNext(idx) {
      if (idx >= localCandidates.length) return Promise.resolve([]);
      return fetch(localCandidates[idx], { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var arr = d ? ((d.items || d.komik || d.series || d.data) || (Array.isArray(d) ? d : [])) : [];
          if (Array.isArray(arr) && arr.length) {
            window.ALL_SERIES = arr;
            return arr;
          }
          return tryNext(idx + 1);
        })
        .catch(function () { return tryNext(idx + 1); });
    }
    return tryNext(0);
  }

  // Deteksi ketat apakah user benar-benar sedang di tab HOME (bukan tab Komik / Pustaka / Komunitas / Profil)
  function isRealHomeTab() {
    try {
      if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') return false;
      if (window.__fzNav && window.__fzNav().q) return false;
      var pills = document.querySelectorAll('#app .sec .pill, #app .pill');
      for (var i = 0; i < pills.length; i++) {
        var t = (pills[i].textContent || '').trim().toLowerCase();
        if (t === 'daftar komik' || t === 'hasil pencarian') return false;
      }
    } catch (e) {}

    try {
      if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') return false;
      if (window.__fzNav && window.__fzNav().q) return false;
      var pills = document.querySelectorAll('#app .sec .pill, #app .pill');
      for (var i = 0; i < pills.length; i++) {
        var t = (pills[i].textContent || '').trim().toLowerCase();
        if (t === 'daftar komik' || t === 'hasil pencarian') return false;
      }
    } catch (e) {}

    if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') return false;
    if (window.__fzNav && window.__fzNav().q) return false;
    var pn = (location.pathname || '/').replace(/\/Fahmzy-manga/i, '') || '/';
    return pn === '/' || pn === '/index.html' || pn === '/home';
  }

  function detectComicKind(it) {
    var rawType = String(it.type || it.category || it.format || it.jenis || '').toLowerCase().trim();
    var cid = String(it.country_id || it.country || it.origin || '').toUpperCase().trim();
    var title = String(it.title || it.folder || '').toLowerCase();

    if (rawType === 'manhua' || cid === 'CN' || cid === 'ZH' || cid === 'TW' || cid === 'HK') return 'manhua';
    if (rawType === 'manga' || cid === 'JP' || cid === 'JA') return 'manga';

    if (/demonic emperor|magic emperor|nano machine|apotheosis|martial peak|yuan zun|tales of demons|star martial|battle through|soul land|against the gods|rebirth of the urban|immortal|cultivat|sect|dao|dynasty|heavenly demon|shangri-la/i.test(title)) {
      return 'manhua';
    }
    if (/isekai|tokyo|sensei|senpai|kun|chan|no |jujutsu|chainsaw|bleach|naruto|one piece|berserk|vagabond|vinland|kingdom|tensura|overlord|shadow|slime|dragon|demon slayer|frieren|kaiju|dandadan|blue lock|haikyuu/i.test(title)) {
      return 'manga';
    }
    return 'manhwa';
  }

  function buildShelfHtml(title, badgeText, items) {
    if (!items || !items.length) return '';
    return '<div style="margin-top:18px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
        '<h3 style="margin:0;font-size:15.5px;font-weight:800">' + escS(title) + '</h3>' +
        '<span style="font-size:11.5px;color:#64d8cb;font-weight:700">' + escS(badgeText) + ' &rarr;</span>' +
      '</div>' +
      '<div class="fz-rec-row">' +
        items.map(function (it, idx) {
          var sid = String(it.manga_id || it.id || it.folder || it.title || '');
          var name = String(it.title || it.folder || 'Komik');
          var cov = resolveCover(it.cover);
          var totCh = parseInt(it.total_chapters || it.latest_chapter || 1, 10) || 1;
          var kind = detectComicKind(it);
          var flag = kind === 'manhua' ? 'CN' : (kind === 'manga' ? 'JP' : 'KR');
          return '<div class="fz-shelf-card" data-series-open="' + escS(sid) + '">' +
            '<div class="fz-shelf-poster">' +
              '<img src="' + escS(cov) + '" alt="' + escS(name) + '" loading="lazy">' +
              '<span class="fz-u-flag">' + flag + '</span>' +
            '</div>' +
            '<div class="fz-shelf-meta">' +
              '<div class="fz-shelf-title"><span class="num">' + (idx + 1) + '</span>' + escS(name) + '</div>' +
              '<div class="fz-shelf-sub">Ch. ' + totCh + ' &middot; &#9733; ' + escS(it.rating || '8.5') + '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderFullHomeExtras(container, list) {
    if (!Array.isArray(list) || !list.length) { var _fb = (window.__FAHMZY_CATALOG_ITEMS || window.FAHMZY_CATALOG_ITEMS || window.comicsData || window.COMICS || []); if (Array.isArray(_fb) && _fb.length) list = _fb; }
    var all = Array.isArray(list) ? list : [];
    var types = [
      { id: 'semua', label: 'Semua', color: '#64d8cb' },
      { id: 'project', label: 'Project', color: '#eab308' },
      { id: 'manhwa', label: 'Manhwa', color: '#94a3b8' },
      { id: 'manhua', label: 'Manhua', color: '#ef4444' },
      { id: 'manga', label: 'Manga', color: '#38bdf8' }
    ];

    var manhwaAll = all.filter(function (x) { return detectComicKind(x) === 'manhwa'; });
    var manhuaAll = all.filter(function (x) { return detectComicKind(x) === 'manhua'; });
    var mangaAll  = all.filter(function (x) { return detectComicKind(x) === 'manga'; });
    var projectAll = all.filter(function (x) { return Number(x.rating || 0) >= 8.7 || /project/i.test(String(x.badge || x.tag || '')); });

    var filtered = all;
    if (UPD_FILTER === 'project') filtered = projectAll;
    else if (UPD_FILTER === 'manhwa') filtered = manhwaAll;
    else if (UPD_FILTER === 'manhua') filtered = manhuaAll;
    else if (UPD_FILTER === 'manga') filtered = mangaAll;

    var bannerHtml = HIDE_Q_BANNER ? '' : (
      '<div class="fz-queue-banner">' +
        '<div class="fz-qb-tag">BARU &middot; ANTREAN (' + READ_QUEUE.length + ')</div>' +
        '<div class="fz-qb-title">Baca banyak update sekaligus</div>' +
        '<div class="fz-qb-sub">Tahan chapter di bawah, tambah ke antrean, lalu baca satu per satu tanpa balik ke Beranda.</div>' +
        '<div class="fz-qb-actions">' +
          '<button type="button" class="fz-qb-try" id="fzTryQueueBtn">' + (READ_QUEUE.length ? 'Mulai antrean (' + READ_QUEUE.length + ')' : 'Coba sekarang') + '</button>' +
          '<button type="button" class="fz-qb-later" id="fzLaterQueueBtn">Nanti</button>' +
        '</div>' +
      '</div>'
    );

    var showLimit = UPD_EXPANDED ? 24 : 4;
    var cardsHtml = filtered.slice(0, showLimit).map(function (it, idx) {
      var sid = String(it.manga_id || it.id || it.folder || it.title || '');
      var title = String(it.title || it.folder || 'Komik');
      var cover = resolveCover(it.cover);
      var totCh = parseInt(it.total_chapters || it.latest_chapter || 1, 10) || 1;
      var ch1 = totCh;
      var ch2 = Math.max(1, totCh - 1);
      var kind = detectComicKind(it);
      var flag = kind === 'manhua' ? 'CN' : (kind === 'manga' ? 'JP' : 'KR');
      var badgeHtml = idx === 0
        ? '<span class="fz-u-badge">BARU</span>'
        : (idx % 3 === 1 ? '<span class="fz-u-badge up">UP 2 CH</span>' : '');
      var qKey1 = sid + ':cp' + ch1;
      var qKey2 = sid + ':cp' + ch2;

      return '<article class="fz-u-card">' +
        '<div class="fz-u-cover-wrap" data-series-open="' + escS(sid) + '">' +
          '<img src="' + escS(cover) + '" alt="' + escS(title) + '" loading="lazy">' +
          badgeHtml +
          '<span class="fz-u-flag">' + flag + '</span>' +
        '</div>' +
        '<div class="fz-u-body">' +
          '<div class="fz-u-title" data-series-open="' + escS(sid) + '">' + escS(title) + '</div>' +
          '<div class="fz-u-chlist">' +
            '<div class="fz-u-ch' + (READ_QUEUE.indexOf(qKey1) !== -1 ? ' queued' : '') + '" data-ch-open="' + escS(sid) + '" data-cp="cp' + ch1 + '" data-qkey="' + escS(qKey1) + '">' +
              '<span>Chapter ' + ch1 + '</span><span class="fz-u-ch-time">' + ((idx % 12) + 1) + ' jam</span>' +
            '</div>' +
            (totCh > 1 ? (
              '<div class="fz-u-ch' + (READ_QUEUE.indexOf(qKey2) !== -1 ? ' queued' : '') + '" data-ch-open="' + escS(sid) + '" data-cp="cp' + ch2 + '" data-qkey="' + escS(qKey2) + '">' +
                '<span>Chapter ' + ch2 + '</span><span class="fz-u-ch-time">' + ((idx % 6) + 1) + ' hari</span>' +
              '</div>'
            ) : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    // Sinkronkan rak bawah sesuai tab yang dibuka agar tidak muncul kategori lain yang bikin keliru!
    var shelvesHtml = '';
    if (UPD_FILTER === 'manhua') {
      shelvesHtml =
        buildShelfHtml('Manhua Pilihan', 'Khusus Manhua', manhuaAll.slice(0, 12)) +
        buildShelfHtml('Manhua Rating Tertinggi', 'Geser kanan', manhuaAll.slice().sort(function (a, b) { return Number(b.rating || 0) - Number(a.rating || 0); }).slice(0, 12));
    } else if (UPD_FILTER === 'manga') {
      shelvesHtml =
        buildShelfHtml('Manga Pilihan', 'Khusus Manga', mangaAll.slice(0, 12)) +
        buildShelfHtml('Manga Rating Tertinggi', 'Geser kanan', mangaAll.slice().sort(function (a, b) { return Number(b.rating || 0) - Number(a.rating || 0); }).slice(0, 12));
    } else if (UPD_FILTER === 'manhwa') {
      shelvesHtml =
        buildShelfHtml('Manhwa Populer', 'Khusus Manhwa', manhwaAll.slice(0, 12)) +
        buildShelfHtml('Manhwa Rating Tertinggi', 'Geser kanan', manhwaAll.slice().sort(function (a, b) { return Number(b.rating || 0) - Number(a.rating || 0); }).slice(0, 12));
    } else if (UPD_FILTER === 'project') {
      shelvesHtml =
        buildShelfHtml('Project Pilihan', 'Khusus Project', projectAll.slice(0, 12));
    } else {
      var topRated = all.slice().sort(function (a, b) { return Number(b.rating || 0) - Number(a.rating || 0); }).slice(0, 12);
      shelvesHtml =
        buildShelfHtml('Project Pilihan', 'Geser kanan', projectAll.slice(0, 12)) +
        buildShelfHtml('Manhwa Populer', 'Geser kanan', manhwaAll.slice(0, 12)) +
        buildShelfHtml('Manhua Pilihan', 'Geser kanan', manhuaAll.slice(0, 12)) +
        buildShelfHtml('Manga Pilihan', 'Geser kanan', mangaAll.slice(0, 12)) +
        buildShelfHtml('Rating Tertinggi', 'Geser kanan', topRated);
    }

    container.innerHTML =
      '<section class="fz-upd-sec">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
          '<h3 style="margin:0;font-size:16px;font-weight:800">Update Terbaru</h3>' +
          '<span style="font-size:12px;color:#94a3b8">' + filtered.length + ' komik</span>' +
        '</div>' +
        '<div class="fz-upd-filters">' +
          types.map(function (t) {
            return '<button type="button" class="fz-type-chip' + (UPD_FILTER === t.id ? ' active' : '') + '" data-utype="' + t.id + '">' +
              '<span class="fz-dot" style="background:' + t.color + '"></span>' + escS(t.label) +
            '</button>';
          }).join('') +
        '</div>' +
        bannerHtml +
        (filtered.length
          ? '<div class="fz-upd-grid">' + cardsHtml + '</div>'
          : '<div style="padding:18px;text-align:center;color:#94a3b8;background:#11141d;border-radius:12px;border:1px solid rgba(255,255,255,.07)">Belum ada komik di kategori ini</div>') +
        (filtered.length > 4 ? '<button type="button" class="fz-upd-more-btn" id="fzUpdToggleMore">' + (UPD_EXPANDED ? 'Tampilkan lebih ringkas' : 'Lihat semua (' + filtered.length + ' komik)') + '</button>' : '') +
      '</section>' +
      shelvesHtml;

    container.querySelectorAll('[data-utype]').forEach(function (b) {
      b.onclick = function () {
        UPD_FILTER = b.getAttribute('data-utype');
        UPD_EXPANDED = false;
        renderFullHomeExtras(container, list);
      };
    });

    var moreBtn = container.querySelector('#fzUpdToggleMore');
    if (moreBtn) {
      moreBtn.onclick = function () {
        UPD_EXPANDED = !UPD_EXPANDED;
        renderFullHomeExtras(container, list);
      };
    }

    var laterBtn = container.querySelector('#fzLaterQueueBtn');
    if (laterBtn) {
      laterBtn.onclick = function () {
        HIDE_Q_BANNER = true;
        localStorage.setItem('fz_hide_qbanner', '1');
        renderFullHomeExtras(container, list);
      };
    }

    var tryBtn = container.querySelector('#fzTryQueueBtn');
    if (tryBtn) {
      tryBtn.onclick = function () {
        if (READ_QUEUE.length) {
          var first = READ_QUEUE.shift().split(':');
          saveQueue();
          var qUrl = first[0] ? (first[1] ? '/chapter/' + encodeURIComponent(first[0]) + '/' + encodeURIComponent(first[1]) : '/series/' + encodeURIComponent(first[0])) : '/';
          history.pushState({}, '', qUrl);
          window.dispatchEvent(new PopStateEvent('popstate'));
        } else {
          alert('Tahan (tekan lama) pada tombol Chapter di kartu komik mana saja untuk menambahkannya ke antrean baca!');
        }
      };
    }

    container.querySelectorAll('[data-series-open]').forEach(function (el) {
      el.onclick = function () {
        var sid = el.getAttribute('data-series-open');
        history.pushState({}, '', '/series/' + encodeURIComponent(sid));
        window.dispatchEvent(new PopStateEvent('popstate'));
      };
    });

    container.querySelectorAll('[data-ch-open]').forEach(function (el) {
      var holdTimer = null;
      var held = false;
      function toggleQ() {
        held = true;
        var qk = el.getAttribute('data-qkey');
        var pos = READ_QUEUE.indexOf(qk);
        if (pos === -1) READ_QUEUE.push(qk);
        else READ_QUEUE.splice(pos, 1);
        saveQueue();
        renderFullHomeExtras(container, list);
      }
      el.addEventListener('touchstart', function () { held = false; holdTimer = setTimeout(toggleQ, 480); }, { passive: true });
      el.addEventListener('touchend', function () { clearTimeout(holdTimer); });
      el.addEventListener('mousedown', function () { held = false; holdTimer = setTimeout(toggleQ, 480); });
      el.addEventListener('mouseup', function () { clearTimeout(holdTimer); });
      el.onclick = function () {
        if (held) return;
        var sid = el.getAttribute('data-ch-open');
        var cp = el.getAttribute('data-cp');
        var target = sid ? (cp ? '/chapter/' + encodeURIComponent(sid) + '/' + encodeURIComponent(cp) : '/series/' + encodeURIComponent(sid)) : '/';
        history.pushState({}, '', target);
        window.dispatchEvent(new PopStateEvent('popstate'));
      };
    });
  }

  function bootHomeSync() {
    var root = document.getElementById('app');
    if (!root) return;
    var rafId = null;
    var mo = new MutationObserver(function () {
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = null;
        syncHomeSections();
      });
    });
    mo.observe(root, { childList: true, subtree: true });
    syncHomeSections();
  }

  window.addEventListener('popstate', function () { setTimeout(syncHomeSections, 25); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootHomeSync);
  else bootHomeSync();
})();

/* =========================================================
   ENGINE BERANDA UTUH (KHUSUS TAB HOME, TIDAK BOCOR KE TAB KOMIK)
   ========================================================= */
(function () {
  var UPD_FILTER = 'semua';
  var UPD_EXPANDED = false;
  var HIDE_Q_BANNER = localStorage.getItem('fz_hide_qbanner') === '1';
  var READ_QUEUE = [];
  try { READ_QUEUE = JSON.parse(localStorage.getItem('fz_read_queue') || '[]'); } catch (e) {}

  function saveQueue() {
    try { localStorage.setItem('fz_read_queue', JSON.stringify(READ_QUEUE)); } catch (e) {}
  }

  function escS(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function resolveCover(raw) {
    if (!raw) return '/favicon.ico';
    var u = String(raw);
    if (u.indexOf('http') === 0) return window.__fzThumb(u, 320);
    if (u.indexOf('/repo-api/') === 0 || u.indexOf('/shngm-img/') === 0) return u;
    u = u.replace(/^\/?api\//, '');
    return '/repo-api/' + u.split('/').map(encodeURIComponent).join('/');
  }

  function fetchCatalogList() {
    if (Array.isArray(window.ALL_SERIES) && window.ALL_SERIES.length) {
      return Promise.resolve(window.ALL_SERIES);
    }
    return fetch('/repo-api/index.json')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var arr = (typeof S !== 'undefined' && S && Array.isArray(S.series) && S.series.length) ? S.series : (((d && (d.komik || d.series || d.data)) || (Array.isArray(d) ? d : [])));
        window.ALL_SERIES = arr;
        return arr;
      })
      .catch(function () { return []; });
  }

  // Deteksi ketat apakah user benar-benar sedang di tab HOME (bukan tab Komik / Pustaka / Komunitas / Profil)
  function isRealHomeTab() {
    try {
      if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') return false;
      if (window.__fzNav && window.__fzNav().q) return false;
      var pills = document.querySelectorAll('#app .sec .pill, #app .pill');
      for (var i = 0; i < pills.length; i++) {
        var t = (pills[i].textContent || '').trim().toLowerCase();
        if (t === 'daftar komik' || t === 'hasil pencarian') return false;
      }
    } catch (e) {}

    try {
      if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') return false;
      if (window.__fzNav && window.__fzNav().q) return false;
      var pills = document.querySelectorAll('#app .sec .pill, #app .pill');
      for (var i = 0; i < pills.length; i++) {
        var t = (pills[i].textContent || '').trim().toLowerCase();
        if (t === 'daftar komik' || t === 'hasil pencarian') return false;
      }
    } catch (e) {}

    var path = (location.pathname || '/').replace(/\/Fahmzy-manga/i, '') || '/';
    // /pustaka is a real route, but a home render can still be on screen for a moment.
    // Series and chapter paths stay excluded so their grids are not turned into home shelves.
    if (path !== '/' && path !== '' && path !== '/index.html' && path !== '/pustaka' && path !== '/pustaka/') return false;

    var root = document.getElementById('app');
    if (!root) return false;

    // Jika ada elemen khas halaman lain (misal heading "Daftar komik", "Pustaka", "Profil", "Forum") -> BUKAN Home
    var txtHead = Array.from(root.querySelectorAll('h1, h2, .sec-title, .head-title')).map(function (el) {
      return (el.textContent || '').trim().toLowerCase();
    }).join(' | ');
    if (/daftar komik|pustaka|bookmark|riwayat|komunitas|forum|profil/.test(txtHead)) return false;

    // Home selalu memiliki hero slider / tab Rekomendasi
    var hasHeroOrRec = root.querySelector('.hero, .carousel, .slider') || /rank harian/i.test(root.textContent || '');
    return Boolean(hasHeroOrRec);
  }

  function buildShelfHtml(title, badgeText, items) {
    if (!items.length) return '';
    return '<div style="margin-top:16px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
        '<h3 style="margin:0;font-size:15.5px;font-weight:800">' + escS(title) + '</h3>' +
        '<span style="font-size:11.5px;color:#64d8cb;font-weight:700">' + escS(badgeText) + ' &rarr;</span>' +
      '</div>' +
      '<div class="fz-rec-row">' +
        items.map(function (it, idx) {
          var sid = String(it.manga_id || it.id || it.folder || it.title || '');
          var name = String(it.title || it.folder || 'Komik');
          var cov = resolveCover(it.cover);
          var totCh = parseInt(it.total_chapters || it.latest_chapter || 1, 10) || 1;
          var flag = String(it.country_id || it.country || 'KR').toUpperCase();
          return '<div class="fz-u-card" data-series-open="' + escS(sid) + '" style="cursor:pointer">' +
            '<div class="fz-u-cover-wrap">' +
              '<img src="' + escS(cov) + '" alt="' + escS(name) + '" loading="lazy">' +
              '<span class="fz-u-flag">' + escS(flag) + '</span>' +
            '</div>' +
            '<div class="fz-u-body" style="padding:7px 8px">' +
              '<div class="fz-u-title" style="min-height:auto;-webkit-line-clamp:1">' + (idx + 1) + '. ' + escS(name) + '</div>' +
              '<div style="font-size:11px;color:#94a3b8">Ch. ' + totCh + ' &middot; &#9733; ' + escS(it.rating || '8.5') + '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function syncHomeSections() {
    var root = document.getElementById('app');
    if (!root) return;

    if (!isRealHomeTab()) {
      // Pastikan tab Komik / Pustaka / Profil kembali ke grid vertikal standar & bersih dari seksi Home
      root.querySelectorAll('.fz-rec-row').forEach(function (g) { g.classList.remove('fz-rec-row'); });
      root.querySelectorAll('.fz-home-extra').forEach(function (el) { el.remove(); });
      return;
    }

    // 1. Khusus di Home: ubah grid di bawah tab Rekomendasi/Rank menjadi baris geser ke kanan
    root.querySelectorAll('.grid, .cards, .series-grid').forEach(function (g) {
      if (!g.closest('.fz-home-extra') && g.children.length > 0) {
        g.classList.add('fz-rec-row');
      }
    });

    // 2. Tambahkan seksi Home lainnya di bawah Rekomendasi (Update Terbaru + Rak Populer & Manhua/Manga geser kanan)
    var host = root.querySelector('.wrap') || root;
    if (!host || host.querySelector('.fz-home-extra')) return;

    var extra = document.createElement('div');
    extra.className = 'fz-home-extra';
    var foot = host.querySelector('.prof-footer');
    if (foot) host.insertBefore(extra, foot);
    else host.appendChild(extra);

    fetchCatalogList().then(function (list) {
      renderFullHomeExtras(extra, list);
    });
  }

  function renderFullHomeExtras(container, list) {
    if (!Array.isArray(list) || !list.length) { var _fb = (window.__FAHMZY_CATALOG_ITEMS || window.FAHMZY_CATALOG_ITEMS || window.comicsData || window.COMICS || []); if (Array.isArray(_fb) && _fb.length) list = _fb; }
    var types = [
      { id: 'semua', label: 'Semua', color: '#64d8cb' },
      { id: 'project', label: 'Project', color: '#eab308' },
      { id: 'manhwa', label: 'Manhwa', color: '#94a3b8' },
      { id: 'manhua', label: 'Manhua', color: '#ef4444' },
      { id: 'manga', label: 'Manga', color: '#38bdf8' }
    ];

    var filtered = (list || []).filter(function (item) {
      if (UPD_FILTER === 'semua') return true;
      var tp = String(item.type || item.jenis || item.format || (item.country_id === 'CN' ? 'manhua' : (item.country_id === 'JP' ? 'manga' : 'manhwa'))).toLowerCase();
      if (UPD_FILTER === 'project') return Number(item.rating || 0) >= 8.5;
      return tp.indexOf(UPD_FILTER) !== -1;
    });

    var bannerHtml = HIDE_Q_BANNER ? '' : (
      '<div class="fz-queue-banner">' +
        '<div class="fz-qb-tag">BARU &middot; ANTREAN (' + READ_QUEUE.length + ')</div>' +
        '<div class="fz-qb-title">Baca banyak update sekaligus</div>' +
        '<div class="fz-qb-sub">Tahan chapter di bawah, tambah ke antrean, lalu baca satu per satu tanpa balik ke Beranda.</div>' +
        '<div class="fz-qb-actions">' +
          '<button type="button" class="fz-qb-try" id="fzTryQueueBtn">' + (READ_QUEUE.length ? 'Mulai antrean (' + READ_QUEUE.length + ')' : 'Coba sekarang') + '</button>' +
          '<button type="button" class="fz-qb-later" id="fzLaterQueueBtn">Nanti</button>' +
        '</div>' +
      '</div>'
    );

    var showLimit = UPD_EXPANDED ? 24 : 4;
    var cardsHtml = filtered.slice(0, showLimit).map(function (it, idx) {
      var sid = String(it.manga_id || it.id || it.folder || it.title || '');
      var title = String(it.title || it.folder || 'Komik');
      var cover = resolveCover(it.cover);
      var totCh = parseInt(it.total_chapters || it.latest_chapter || 1, 10) || 1;
      var ch1 = totCh;
      var ch2 = Math.max(1, totCh - 1);
      var flag = String(it.country_id || it.country || 'KR').toUpperCase();
      var badgeHtml = idx === 0
        ? '<span class="fz-u-badge">BARU</span>'
        : (idx % 3 === 1 ? '<span class="fz-u-badge up">UP 2 CH</span>' : '');
      var qKey1 = sid + ':cp' + ch1;
      var qKey2 = sid + ':cp' + ch2;

      return '<article class="fz-u-card">' +
        '<div class="fz-u-cover-wrap" data-series-open="' + escS(sid) + '">' +
          '<img src="' + escS(cover) + '" alt="' + escS(title) + '" loading="lazy">' +
          badgeHtml +
          '<span class="fz-u-flag">' + escS(flag) + '</span>' +
        '</div>' +
        '<div class="fz-u-body">' +
          '<div class="fz-u-title" data-series-open="' + escS(sid) + '">' + escS(title) + '</div>' +
          '<div class="fz-u-chlist">' +
            '<div class="fz-u-ch' + (READ_QUEUE.indexOf(qKey1) !== -1 ? ' queued' : '') + '" data-ch-open="' + escS(sid) + '" data-cp="cp' + ch1 + '" data-qkey="' + escS(qKey1) + '">' +
              '<span>Chapter ' + ch1 + '</span><span class="fz-u-ch-time">' + ((idx % 12) + 1) + ' jam</span>' +
            '</div>' +
            (totCh > 1 ? (
              '<div class="fz-u-ch' + (READ_QUEUE.indexOf(qKey2) !== -1 ? ' queued' : '') + '" data-ch-open="' + escS(sid) + '" data-cp="cp' + ch2 + '" data-qkey="' + escS(qKey2) + '">' +
                '<span>Chapter ' + ch2 + '</span><span class="fz-u-ch-time">' + ((idx % 6) + 1) + ' hari</span>' +
              '</div>'
            ) : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    // Rak Horizontal tambahan di bawah Update Terbaru agar halaman Home lengkap
    var topRated = (list || []).slice().sort(function (a, b) { return Number(b.rating || 0) - Number(a.rating || 0); }).slice(0, 12);
    var manhwaList = (list || []).filter(function (x) { return String(x.country_id || '').toUpperCase() === 'KR' || /manhwa/i.test(String(x.type || '')); }).slice(0, 12);
    var projectList = (list || []).filter(function (x) { return Number(x.rating || 0) >= 8.5; }).slice(0, 12);
    var manhuaList = (list || []).filter(function (x) { return String(x.country_id || '').toUpperCase() === 'CN' || /manhua/i.test(String(x.type || '')); }).slice(0, 12);
    var newlyAdded = (list || []).slice().reverse().slice(0, 12);

    container.innerHTML =
      '<section class="fz-upd-sec">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
          '<h3 style="margin:0;font-size:16px;font-weight:800">Update Terbaru</h3>' +
          '<span style="font-size:12px;color:#94a3b8">' + filtered.length + ' komik</span>' +
        '</div>' +
        '<div class="fz-upd-filters">' +
          types.map(function (t) {
            return '<button type="button" class="fz-type-chip' + (UPD_FILTER === t.id ? ' active' : '') + '" data-utype="' + t.id + '">' +
              '<span class="fz-dot" style="background:' + t.color + '"></span>' + escS(t.label) +
            '</button>';
          }).join('') +
        '</div>' +
        bannerHtml +
        '<div class="fz-upd-grid">' + cardsHtml + '</div>' +
        (filtered.length > 4 ? '<button type="button" class="fz-upd-more-btn" id="fzUpdToggleMore">' + (UPD_EXPANDED ? 'Tampilkan lebih ringkas' : 'Lihat semua (' + filtered.length + ' komik)') + '</button>' : '') +
      '</section>' +
      buildShelfHtml('Project Pilihan', 'Geser kanan', projectList) +
      buildShelfHtml('Manhwa Populer', 'Geser kanan', manhwaList) +
      buildShelfHtml('Rating Tertinggi', 'Geser kanan', topRated) +
      buildShelfHtml('Manhua Pilihan', 'Geser kanan', manhuaList.length ? manhuaList : (list || []).slice(10, 22)) +
      buildShelfHtml('Baru Ditambahkan', 'Geser kanan', newlyAdded);

    container.querySelectorAll('[data-utype]').forEach(function (b) {
      b.onclick = function () {
        UPD_FILTER = b.getAttribute('data-utype');
        UPD_EXPANDED = false;
        renderFullHomeExtras(container, list);
      };
    });

    var moreBtn = container.querySelector('#fzUpdToggleMore');
    if (moreBtn) {
      moreBtn.onclick = function () {
        UPD_EXPANDED = !UPD_EXPANDED;
        renderFullHomeExtras(container, list);
      };
    }
    var laterBtn = container.querySelector('#fzLaterQueueBtn');
    if (laterBtn) {
      laterBtn.onclick = function () {
        HIDE_Q_BANNER = true;
        localStorage.setItem('fz_hide_qbanner', '1');
        renderFullHomeExtras(container, list);
      };
    }

    var tryBtn = container.querySelector('#fzTryQueueBtn');
    if (tryBtn) {
      tryBtn.onclick = function () {
        if (READ_QUEUE.length) {
          var first = READ_QUEUE.shift().split(':');
          saveQueue();
          var qUrl = first[0] ? (first[1] ? '/chapter/' + encodeURIComponent(first[0]) + '/' + encodeURIComponent(first[1]) : '/series/' + encodeURIComponent(first[0])) : '/';
          history.pushState({}, '', qUrl);
          window.dispatchEvent(new PopStateEvent('popstate'));
        } else {
          alert('Tahan (tekan lama) pada tombol Chapter di kartu komik mana saja untuk menambahkannya ke antrean baca!');
        }
      };
    }

    container.querySelectorAll('[data-series-open]').forEach(function (el) {
      el.onclick = function () {
        var sid = el.getAttribute('data-series-open');
        history.pushState({}, '', '/series/' + encodeURIComponent(sid));
        window.dispatchEvent(new PopStateEvent('popstate'));
      };
    });

    container.querySelectorAll('[data-ch-open]').forEach(function (el) {
      var holdTimer = null;
      var held = false;
      function toggleQ() {
        held = true;
        var qk = el.getAttribute('data-qkey');
        var pos = READ_QUEUE.indexOf(qk);
        if (pos === -1) READ_QUEUE.push(qk);
        else READ_QUEUE.splice(pos, 1);
        saveQueue();
        renderFullHomeExtras(container, list);
      }
      el.addEventListener('touchstart', function () { held = false; holdTimer = setTimeout(toggleQ, 480); }, { passive: true });
      el.addEventListener('touchend', function () { clearTimeout(holdTimer); });
      el.addEventListener('mousedown', function () { held = false; holdTimer = setTimeout(toggleQ, 480); });
      el.addEventListener('mouseup', function () { clearTimeout(holdTimer); });
      el.onclick = function () {
        if (held) return;
        var sid = el.getAttribute('data-ch-open');
        var cp = el.getAttribute('data-cp');
        var target = sid ? (cp ? '/chapter/' + encodeURIComponent(sid) + '/' + encodeURIComponent(cp) : '/series/' + encodeURIComponent(sid)) : '/';
        history.pushState({}, '', target);
        window.dispatchEvent(new PopStateEvent('popstate'));
      };
    });
  }

  function bootHomeSync() {
    var root = document.getElementById('app');
    if (!root) return;
    var rafId = null;
    var mo = new MutationObserver(function () {
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = null;
        syncHomeSections();
      });
    });
    mo.observe(root, { childList: true, subtree: true });
    syncHomeSections();
  }

  window.addEventListener('popstate', function () { setTimeout(syncHomeSections, 25); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootHomeSync);
  else bootHomeSync();
})();

/* =========================================================
   SCOPED GSAP MOTION ENGINE (ANIMASI HANYA BAGIAN YANG DIKLIK)
   ========================================================= */
(function () {
  var lastMainRoute = '';

  function countUpScoped(el) {
    if (!el || el.dataset.fzUCounted === '1') return;
    var raw = (el.textContent || '').trim();
    var m = raw.match(/^([^0-9.-]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
    if (!m) return;
    el.dataset.fzUCounted = '1';
    var prefix = m[1] || '';
    var target = parseFloat(m[2]);
    var suffix = m[3] || '';
    var dec = m[2].indexOf('.') !== -1 ? m[2].split('.')[1].length : 0;
    var start = performance.now();
    var dur = 1050;
    function step(now) {
      var t = Math.max(0, Math.min(1, (now - start) / dur));
      var ease = 1 - Math.pow(1 - t, 4);
      var val = target * ease;
      el.textContent = prefix + (dec > 0 ? val.toFixed(dec) : Math.round(val)) + suffix;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }

  function animateElements(els, fromVars) {
    var list = Array.from(els || []).filter(function (el) {
      return el && !el.closest('.pages');
    }).slice(0, 20);
    if (!list.length) return;

    if (window.gsap) {
      window.gsap.killTweensOf(list);
      window.gsap.fromTo(
        list,
        { y: 6 },
        {
          y: 0,
          duration: 0.18,
          stagger: 0.012,
          ease: 'power2.out',
          clearProps: 'transform'
        }
      );
    } else {
      list.forEach(function (el, idx) {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = 'fzBoxFromBottom .45s cubic-bezier(.16,1,.3,1) ' + (idx * 32) + 'ms both';
      });
    }
  }

  // 1. Animasi penuh HANYA saat pindah halaman/menu utama (bukan saat masih di Home & klik sub-tab)
  function animateMainPageEntry() {
    var path = location.pathname || '/';
    if (path.indexOf('/series/') !== -1) {
      var sRoot = document.getElementById('app');
      if (!sRoot) return;
      var sSig = path + '|' + (sRoot.querySelector('h1,h2')?.textContent || '');
      if (sSig === lastMainRoute) return;
      lastMainRoute = sSig;

      /* Angka statistik ditampilkan langsung, tanpa hitung mundur. */
      var sBlocks = sRoot.querySelectorAll(
        '.det-cov, .dt-cov, .det-hero img, h1, h2, .det-stats > *, .stat, .stat-box, .act-grid > *, .sepuh-bar, .syn, .det-tabs, .ch-list > *, .ch-row, .ch-item'
      );
      if (window.gsap && sBlocks.length) {
        animateElements(sBlocks, { y: 18, scale: 0.96 });
      } else {
        Array.from(sBlocks).slice(0, 24).forEach(function (el, idx) {
          el.style.animation = 'fzBoxFromBottom .42s cubic-bezier(.16,1,.3,1) ' + (idx * 28) + 'ms both';
        });
      }
      return;
    }

    var root = document.getElementById('app');
    if (!root) return;

    var activeNav = document.querySelector('.nav .active, nav .active, [data-nav].active');
    var navName = activeNav ? (activeNav.getAttribute('data-nav') || activeNav.textContent || '').trim() : 'home';
    var sig = path + '|' + navName;

    // Jika masih di halaman/tab utama yang sama, JANGAN animasikan ulang seluruh halaman!
    if (sig === lastMainRoute) return;
    lastMainRoute = sig;

    root.querySelectorAll('h1, h2').forEach(function (h) {
      if (h.dataset.fzUMarked === '1' || h.closest('.fz-u-card') || h.closest('.fm-card')) return;
      var txt = (h.textContent || '').trim();
      if (!txt || txt.length > 42) return;
      h.dataset.fzUMarked = '1';
      h.innerHTML = '<span class="fz-marker-title">' + txt.replace(/[&<>]/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c];
      }) + '</span>';
    });

    root.querySelectorAll('.stat strong, .stat-box strong, .stat .val, .stat-box .val').forEach(countUpScoped);

    var pageBlocks = root.querySelectorAll(
      '.hero, .carousel, .fz-rec-row > *, .fz-u-card, .card, .series-card, .fm-card, .cm-hub-card, .stat, .stat-box'
    );
    animateElements(pageBlocks, { y: 18, scale: 0.97 });
  }

  // 2. Tangkap klik pada sub-tab / filter di dalam halaman (misal Rekomendasi -> Rank Harian)
  //    dan animasikan HANYA daftar kartu di section tersebut!
  document.addEventListener('click', function (ev) {
    var root = document.getElementById('app');
    if (!root) return;

    // A. Klik tombol Navigasi Utama Bawah / Atas
    var mainNavBtn = ev.target.closest('nav button, nav a, .nav button, .nav a, [data-nav], .back, .btn-back, a[href*="/series/"], [data-go*="/series/"]');
    if (mainNavBtn) {
      setTimeout(animateMainPageEntry, 35);
      return;
    }

    // B. Klik filter tipe di Update Terbaru (Semua / Project / Manhwa / Manhua / Manga)
    var updChip = ev.target.closest('.fz-type-chip');
    if (updChip) {
      setTimeout(function () {
        animateElements(root.querySelectorAll('.fz-upd-grid .fz-u-card'), { y: 14, scale: 0.97 });
      }, 20);
      return;
    }

    // C. Klik pill tab di Home (Rekomendasi / Rank Harian / Rank Mingguan / Rank All Time)
    //    atau tab di Pustaka / Komunitas -> animasikan HANYA barisan kartu di bawahnya!
    var subTab = ev.target.closest('.pill, .tab, .chip, button');
    if (subTab && root.contains(subTab) && !subTab.closest('.fz-u-card') && !subTab.closest('.fm-card')) {
      setTimeout(function () {
        var recCards = root.querySelectorAll('.fz-rec-row > *');
        if (recCards.length) {
          // Hanya geser deretan kartu ranking/rekomendasi, hero & Update Terbaru TIDAK ikut kedip!
          animateElements(recCards, { x: 24, y: 0, scale: 0.97 });
        } else {
          var subCards = root.querySelectorAll('.card, .series-card, .fm-card, .row-item');
          animateElements(subCards, { y: 14, scale: 0.98 });
        }
      }, 30);
    }
  }, true);

  window.addEventListener('popstate', function () {
    lastMainRoute = '';
    setTimeout(animateMainPageEntry, 35);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(animateMainPageEntry, 40); });
  } else {
    setTimeout(animateMainPageEntry, 40);
  }
})();

/* === PEMBERSIH IKLAN JUDOL OTOMATIS === */
(function () {
  var AD_WORDS = /gaza88|indo666|pentaslot|bisnis4d|ratu89|kaya303|bandito|arab777|bandarxl|388hero|baik777|emas5000|qosawer|7kucing|series\.top|home\.rec|728\s*x\s*90|slot|gacor|togel|scatter|wede/i;
  function purgeAds() {
    document.querySelectorAll('a, img, div, section, banner').forEach(function (el) {
      if (el.id === 'app' || el.childElementCount > 4 || el.closest('.gi,.fz-card,#fzfs')) return;
      var txt = (el.textContent || '') + ' ' + (el.getAttribute('alt') || '') + ' ' + (el.getAttribute('src') || '') + ' ' + (el.getAttribute('href') || '');
      if (txt.length < 220 && AD_WORDS.test(txt)) {
        el.remove();
        return;
      }
      if (el.tagName === 'IMG') {
        var nw = el.naturalWidth || Number(el.getAttribute('width')) || 0;
        var nh = el.naturalHeight || Number(el.getAttribute('height')) || 0;
        var srcv = (el.getAttribute('src') || '');
        if ((nw === 800 && nh === 600) || /\.gif(?:\?|$)|adeb47/i.test(srcv)) {
          el.remove();
        }
      }
    });
  }
  setInterval(purgeAds, 3000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', purgeAds);
  else purgeAds();
})();


(function () {
  function purgeOldBorders() {
    if (document.body && (document.body.dataset.curNav === 'profil' || document.body.dataset.curNav === 'leaderboard')) return;
    document.querySelectorAll("svg").forEach(function (el) {
      var r = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 0, height: 0 };
      if ((r.width >= 28 && r.height >= 28) || el.closest("[class*='frame'], [class*='border'], [class*='ava']")) {
        if (!el.closest(".fz-v6-grid")) {
          el.style.display = "none";
        }
      }
    });
  }
  document.addEventListener("click", function (ev) {
    var t = (ev.target && ev.target.textContent || "").trim();
    if (/^(Pakai|Bingkai|Ubah Avatar)/i.test(t) || (ev.target && ev.target.closest && ev.target.closest("[data-act*='frame'], [data-act*='ava'], .fz-v6-card"))) {
      setTimeout(purgeOldBorders, 30);
    }
  }, true);
  window.addEventListener("load", function () {
    setTimeout(purgeOldBorders, 200);
  });
})();


(function () {
  var LOCK_KEY = "fahmzy_selected_border_lock";
  var currentPicked = null;

  function readSaved() {
    try {
      var raw = localStorage.getItem(LOCK_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeSaved(obj) {
    try {
      if (!obj || !obj.image || obj.id === "fr-none" || obj.id === "none") {
        localStorage.removeItem(LOCK_KEY);
      } else {
        localStorage.setItem(LOCK_KEY, JSON.stringify(obj));
      }
    } catch (err) {
      emptyEl.textContent = "DEBUG ERR: " + (err && err.message ? err.message : String(err)) + " | folder=" + (folderTitle || seg1) + " | ch=" + chNum;
      return;
    }
  }

  function findFrameById(fid) {
    if (!fid || typeof FRAMES === "undefined" || !Array.isArray(FRAMES)) return null;
    for (var i = 0; i < FRAMES.length; i++) {
      if (FRAMES[i] && FRAMES[i].id === fid) {
        return {
          id: FRAMES[i].id,
          name: FRAMES[i].name || "",
          image: FRAMES[i].image || FRAMES[i].thumb || ""
        };
      }
    }
    return null;
  }

  function findFrameFromCard(el) {
    if (!el || typeof FRAMES === "undefined" || !Array.isArray(FRAMES)) return null;
    var card = el.closest ? el.closest(".frame-card, .fz-v6-card, [data-v], [data-frame]") : null;
    if (!card) return null;

    var dv = card.getAttribute("data-v") || card.getAttribute("data-frame") || "";
    if (dv) {
      var byId = findFrameById(dv);
      if (byId) return byId;
    }

    var img = card.querySelector("img");
    var src = img ? (img.getAttribute("src") || "") : "";
    var lbl = card.querySelector(".frame-name, .fz-name, span, div:last-child");
    var nm = (lbl ? lbl.textContent : card.textContent || "").trim().toLowerCase();

    for (var i = 0; i < FRAMES.length; i++) {
      var f = FRAMES[i];
      if (!f) continue;
      if (src && (f.image === src || f.thumb === src)) {
        return { id: f.id, name: f.name || nm, image: f.image || f.thumb || src };
      }
      if (nm && f.name && f.name.trim().toLowerCase() === nm) {
        return { id: f.id, name: f.name, image: f.image || f.thumb || src };
      }
    }
    return null;
  }

  function isLogoEl(el) {
    if (!el) return false;
    var t = (el.textContent || "").trim().toUpperCase();
    if (t === "FAHMZY" || el.tagName === "B") return true;
    if (el.classList && (el.classList.contains("brand") || el.classList.contains("logo"))) return true;
    if (el.closest && el.closest(".brand, [class*='brand'], [class*='logo']")) return true;
    return false;
  }

  function cleanLogoOnly() {
    document.querySelectorAll(".brand, [class*='brand'], [class*='logo']").forEach(function (b) {
      b.querySelectorAll("img, svg, .fz-locked-border-img, .fz-av-overlay").forEach(function (ch) {
        if (ch.tagName !== "B") ch.remove();
      });
    });
  }

  function nukeAllLegacyFrames() {}
})();

/* === FAHMZY PUSTAKA SERIES OPEN FIX (LOCAL ONLY) === */
(function(){
  if (window.__FZ_PUSTAKA_OPEN_FIX__) return;
  window.__FZ_PUSTAKA_OPEN_FIX__ = true;

  document.addEventListener('click', function(e){
    var cardEl = e.target && e.target.closest && e.target.closest('#app a.fz-card[data-sid]');
    if (!cardEl) return;
    var sid = decodeURIComponent(cardEl.getAttribute('data-sid') || '');
    var list = (typeof S !== 'undefined' && Array.isArray(S.series)) ? S.series : [];
    var found = list.find(function(x){
      return String(x.id || '') === sid || String(x.slug || '') === sid || String(x.folder || '') === sid;
    });
    if (found) {
      e.preventDefault();
      e.stopPropagation();
      fzOpenSeriesItem(found);
    }
  }, true);
})();

/* === FAHMZY SINGLE PUSTAKA & SERIES FIX (LOCAL ONLY) === */
(function(){
  if (window.__FZ_PUSTAKA_SYNC_V54__) return;
  window.__FZ_PUSTAKA_SYNC_V54__ = true;

  function doRender() {
    if (typeof render === 'function') {
      try { render(); } catch (e) {}
    }
  }

  function clearHistStorage() {
    try {
      if (typeof store !== 'undefined' && store && typeof store.set === 'function') {
        store.set('fm_hist', []);
        store.set('fz_hist', []);
      }
    } catch (e) {}
    try {
      ['fm_hist', 'fz_hist', 'fz_pers_hi_v1'].forEach(function(k){
        localStorage.setItem(k, '[]');
      });
    } catch (e) {}
    try {
      if (typeof S !== 'undefined' && S) S.hist = [];
    } catch (e) {}
  }

  document.addEventListener('change', function(e){
    var t = e.target;
    if (!t || typeof FZ_UI === 'undefined') return;
    if (t.id === 'fzPSt') {
      FZ_UI.pStatus = t.value;
      doRender();
    } else if (t.id === 'fzPSo') {
      FZ_UI.pSort = t.value;
      doRender();
    } else if (t.id === 'fzToggleF' || (t.closest && t.closest('#fzToggleF'))) {
    FZ_UI.openFilter = !FZ_UI.openFilter;
    render();
    return;
  } else if (t.id === 'fzSortS') {
      FZ_UI.sort = t.value;
      doRender();
    }
  }, true);

  document.addEventListener('click', function(e){
    var t = e.target;
    if (!t) return;

    var clr = t.closest && t.closest('#fzClearHistNow');
    if (clr) {
      e.preventDefault();
      e.stopPropagation();
      clearHistStorage();
      doRender();
      return;
    }

    var navBtn = t.closest && t.closest('[data-act="nav"][data-v="pustaka"]');
    if (navBtn && typeof S !== 'undefined' && typeof go === 'function') {
      e.preventDefault();
      e.stopPropagation();
      S.nav = 'pustaka';
      go('/pustaka');
      return;
    }

    var ltabBtn = t.closest && t.closest('[data-act="ltab"]');
    if (ltabBtn && typeof S !== 'undefined') {
      e.preventDefault();
      e.stopPropagation();
      S.ltab = ltabBtn.getAttribute('data-v') || 'bm';
      doRender();
      return;
    }
  }, true);
})();

/* === FAHMZY SERIES CHAPTER ROUTE FIX === */
(function () {
  if (window.__fzSeriesChapterFixInstalled) return;
  window.__fzSeriesChapterFixInstalled = true;

  function resolveTargetChapterUrl() {
    try {
      var h = String(window.location.pathname || "");
      var mSer = h.match(/^\/series\/([^/?#]+)/);
      var sid = mSer ? decodeURIComponent(mSer[1]) : "";
      var seriesArr = Array.isArray(window.__FZ_SERIES_LIST) ? window.__FZ_SERIES_LIST : (Array.isArray(window.SERIES) ? window.SERIES : []);
      var found = null;
      if (sid && seriesArr.length) {
        found = seriesArr.find(function (x) {
          return x && (String(x.manga_id || "") === sid || String(x.id || "") === sid || String(x.folder || "") === sid || String(x.title || "") === sid);
        }) || null;
      }
      if (!found && window.__FZ_CURRENT_SERIES) found = window.__FZ_CURRENT_SERIES;
      if (found) {
        var realSid = encodeURIComponent(String(found.manga_id || found.id || found.folder || sid));
        var chs = Array.isArray(found.chapters) ? found.chapters : [];
        var firstCh = chs.length ? chs[0] : null;
        var cid = firstCh ? encodeURIComponent(String(firstCh.chapter_id || firstCh.id || firstCh.folder || "cp1")) : "cp1";
        return "/chapter/" + realSid + "/" + cid;
      }
      if (sid) {
        return "/chapter/" + encodeURIComponent(sid) + "/cp1";
      }
    } catch (e) {}
    return "/";
  }

  document.addEventListener("click", function (ev) {
    try {
      var el = ev.target && ev.target.closest ? ev.target.closest('a[href="/chapter/"], a[href="/chapter/"], [data-go="/chapter/"], [data-go="/chapter/"]') : null;
      if (!el) return;
      var targetUrl = resolveTargetChapterUrl();
      if (targetUrl && targetUrl !== "/chapter/" && targetUrl !== "/chapter/") {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof window.go === "function") {
          window.go(targetUrl);
        } else {
          window.location.href = targetUrl;
        }
      }
    } catch (e) {}
  }, true);
})();

/* === FAHMZY NEXT CHAPTER FIX === */
(function () {
  if (window.__fzNextChapterFixInstalled) return;
  window.__fzNextChapterFixInstalled = true;

  function findNextChapterUrl() {
    try {
      var path = String(window.location.pathname || "");
      var m = path.match(/^\/chapter\/([^/?#]+)\/([^/?#]+)/);
      if (!m) return null;
      var sid = decodeURIComponent(m[1]);
      var curCid = decodeURIComponent(m[2]);

      var list = Array.isArray(window.__FZ_SERIES_LIST) ? window.__FZ_SERIES_LIST : (Array.isArray(window.SERIES) ? window.SERIES : []);
      var ser = window.__FZ_CURRENT_SERIES || null;
      if (!ser && list.length) {
        ser = list.find(function (x) {
          return x && (String(x.manga_id || "") === sid || String(x.id || "") === sid || String(x.folder || "") === sid || String(x.title || "") === sid);
        }) || null;
      }
      if (!ser) return null;

      var realSid = encodeURIComponent(String(ser.manga_id || ser.id || ser.folder || sid));
      var chs = Array.isArray(ser.chapters) ? ser.chapters : [];
      if (!chs.length) return "/series/" + realSid;

      var idx = -1;
      for (var i = 0; i < chs.length; i++) {
        var c = chs[i] || {};
        var keys = [c.chapter_id, c.id, c.folder, c.chapter_number, c.no].map(function (v) { return v == null ? "" : String(v); });
        if (keys.indexOf(curCid) !== -1) {
          idx = i;
          break;
        }
      }
      if (idx >= 0 && idx + 1 < chs.length) {
        var nxt = chs[idx + 1] || {};
        var nextCid = encodeURIComponent(String(nxt.chapter_id || nxt.id || nxt.folder || ""));
        if (nextCid) {
          return "/chapter/" + realSid + "/" + nextCid;
        }
      }
      return "/series/" + realSid;
    } catch (e) {}
    return null;
  }

  document.addEventListener("click", function (ev) {
    try {
      var btn = ev.target && ev.target.closest ? ev.target.closest("a, button, [role='button'], [data-go]") : null;
      if (!btn) return;
      var href = String(btn.getAttribute("href") || btn.getAttribute("data-go") || "");
      var txt = String(btn.textContent || "").trim().toLowerCase();
      var isBareChapter = (href === "/chapter/" || href === "/chapter/" || href === "/chapter");
      var isNextLabel = (/\b(lanjut|next|chapter berikutnya|ch berikutnya)\b/i.test(txt) || /next|lanjut/i.test(String(btn.id || "") + " " + String(btn.className || "")));

      if (isBareChapter || (isNextLabel && /^\/chapter\//.test(String(window.location.pathname || "")))) {
        var nextUrl = findNextChapterUrl();
        if (nextUrl) {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof window.go === "function") {
            window.go(nextUrl);
          } else {
            window.location.href = nextUrl;
          }
        }
      }
    } catch (e) {}
  }, true);
})();

/* === FAHMZY ACCOUNT READ TRACKER & SVG BADGE === */
(function () {
  if (window.__fzReadTrackerInstalled) return;
  window.__fzReadTrackerInstalled = true;

  var READ_SVG = '<span class="fz-ch-read-svg" title="Telah terbaca" aria-label="Telah terbaca" style="display:inline-flex;align-items:center;margin-left:auto;color:#2dd4bf;flex-shrink:0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></span>';

  function getActiveUserKey() {
    try {
      var u = (typeof S !== "undefined" && S && S.user) ? S.user : null;
      if (!u && typeof store !== "undefined" && store.get) u = store.get("fm_user", null);
      if (!u || typeof u !== "object") return "";
      var raw = String(u.id || u.uid || u.email || u.phone || u.username || u.name || "").trim().toLowerCase();
      return raw ? ("u:" + raw) : "";
    } catch (e) {
      return "";
    }
  }

  function loadReadMap(ukey) {
    if (!ukey) return {};
    try {
      var raw = localStorage.getItem("fm_read_map_v1");
      var all = raw ? JSON.parse(raw) : {};
      return (all && typeof all[ukey] === "object" && all[ukey]) ? all[ukey] : {};
    } catch (e) {
      return {};
    }
  }

  function saveReadMap(ukey, mapObj) {
    if (!ukey) return;
    try {
      var raw = localStorage.getItem("fm_read_map_v1");
      var all = raw ? JSON.parse(raw) : {};
      if (!all || typeof all !== "object") all = {};
      all[ukey] = mapObj;
      localStorage.setItem("fm_read_map_v1", JSON.stringify(all));
    } catch (e) {}
  }

  function markChapterRead(seriesId, chapId) {
    var ukey = getActiveUserKey();
    if (!ukey || !seriesId || !chapId) return;
    var sid = String(seriesId).trim();
    var cid = String(chapId).trim();
    if (!sid || !cid) return;
    var mapObj = loadReadMap(ukey);
    if (!Array.isArray(mapObj[sid])) mapObj[sid] = [];
    if (mapObj[sid].indexOf(cid) === -1) {
      mapObj[sid].push(cid);
      saveReadMap(ukey, mapObj);
    }
  }

  function parseChapterRoute(pathname) {
    var m = String(pathname || window.location.pathname || "").match(/^\/chapter\/([^/?#]+)\/([^/?#]+)/);
    if (!m) return null;
    return { sid: decodeURIComponent(m[1]), cid: decodeURIComponent(m[2]) };
  }

  function paintReadBadges() {
    try {
      var ukey = getActiveUserKey();
      var path = String(window.location.pathname || "");
      var mSer = path.match(/^\/series\/([^/?#]+)/);
      if (!mSer || !ukey) return;
      var sid = decodeURIComponent(mSer[1]);
      var mapObj = loadReadMap(ukey);
      var readList = Array.isArray(mapObj[sid]) ? mapObj[sid] : [];
      if (!readList.length) return;

      var ser = (typeof S !== "undefined" && Array.isArray(S.series))
        ? S.series.find(function (x) { return x && (String(x.id || "") === sid || String(x.manga_id || "") === sid || String(x.folder || "") === sid); })
        : null;
      var chs = (ser && Array.isArray(ser.chapters)) ? ser.chapters : [];

      var rows = document.querySelectorAll("a.ch");
      rows.forEach(function (a, idx) {
        if (a.querySelector(".fz-ch-read-svg")) return;
        var href = String(a.getAttribute("href") || "");
        var matched = false;
        for (var i = 0; i < readList.length; i++) {
          var rid = String(readList[i]);
          if (rid && href.indexOf("/" + encodeURIComponent(rid)) !== -1) {
            matched = true;
            break;
          }
        }
        if (!matched && chs[idx]) {
          var cObj = chs[idx];
          var cKeys = [cObj.id, cObj.chapter_id, cObj.folder].filter(Boolean).map(String);
          matched = cKeys.some(function (k) { return readList.indexOf(k) !== -1; });
        }
        if (matched) {
          a.insertAdjacentHTML("beforeend", READ_SVG);
        }
      }).join("");
    } catch (e) {}
  }

  // Catat chapter aktif dan chapter sebelumnya saat pindah/klik Lanjut
  document.addEventListener("click", function (ev) {
    try {
      var rt = parseChapterRoute(window.location.pathname);
      if (!rt || !getActiveUserKey()) return;
      var target = ev.target && ev.target.closest ? ev.target.closest("a, button, [role='button'], [data-go]") : null;
      if (!target) return;
      var txt = String(target.textContent || "").toLowerCase();
      var act = String(target.getAttribute("data-act") || "").toLowerCase();
      if (/\b(lanjut|next|chapter berikutnya|ch berikutnya)\b/.test(txt) || act.indexOf("next") !== -1) {
        markChapterRead(rt.sid, rt.cid);
        setTimeout(paintReadBadges, 80);
      }
    } catch (e) {}
  }, true);

  // Juga tandai saat berpindah dari /chapter/<sid>/<cid> ke route lain setelah membaca
  var lastRoute = parseChapterRoute(window.location.pathname);
  setInterval(function () {
    try {
      var curRoute = parseChapterRoute(window.location.pathname);
      if (lastRoute && (!curRoute || curRoute.cid !== lastRoute.cid) && getActiveUserKey()) {
        markChapterRead(lastRoute.sid, lastRoute.cid);
      }
      lastRoute = curRoute;
      paintReadBadges();
    } catch (e) {}
  }, 400);

  window.addEventListener("load", function () { setTimeout(paintReadBadges, 120); });
})();





/* FAHMZY_DEDUP_COUNT_GUARD_V1 */
(function () {
  if (window.__FAHMZY_COUNT_GUARD__) return;
  window.__FAHMZY_COUNT_GUARD__ = true;
  function normKey(it) {
    var b = String((it && (it.bucket || it.base)) || '').toLowerCase().trim();
    var t = String((it && (it.title || it.folder || it.slug)) || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    return (b ? b + ':' : '') + t;
  }
  window.__FAHMZY_DEDUP_ITEMS__ = function (arr) {
    if (!Array.isArray(arr)) return [];
    var seen = new Set(), out = [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it) continue;
      var k = normKey(it);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(it);
    }
    return out;
  };
})();

/* DISABLED_LOCAL_97_OVERRIDE: /* FAHMZY_FORCE_97_OVERRIDE_START */
(function () {
  var CACHED_97 = null;

  async function loadLocal97() { return []; /* bypassed */
    if (Array.isArray(CACHED_97) && CACHED_97.length) return CACHED_97;
    try {
      var res = await fetch("./fahmzy_local_catalog.json?v=gh78", { cache: "no-store" });
      if (!res.ok) return [];
      var payload = await res.json();
      var raw = Array.isArray(payload) ? payload : (Array.isArray(payload && payload.items) ? payload.items : []);
      var mapped = (typeof norm === "function")
        ? raw.map(norm).filter(function (x) { return x && x.title; })
        : raw;
      if (mapped.length) CACHED_97 = mapped;
      return mapped;
    } catch (e) {
      return [];
    }
  }

  async function enforce97() {
    if (typeof S === "object" && S && Array.isArray(S.series) && S.series.length > 0) return;
    var list97 = await loadLocal97();
    if (!list97.length) return;
    if (typeof S === "object" && S) {
      if (!Array.isArray(S.series) || !S.series.length) {
        S.series = list97.slice();
        window.ALL_SERIES = list97.slice();
        if (typeof render === "function") {
          render();
        }
      }
    }
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    enforce97();
    setTimeout(enforce97, 400);
    setTimeout(enforce97, 1500);
  } else {
    window.addEventListener("DOMContentLoaded", function () {
      enforce97();
      setTimeout(enforce97, 400);
      setTimeout(enforce97, 1500);
    });
  }
})();
/* FAHMZY_FORCE_97_OVERRIDE_END */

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
    try {
      if (typeof S !== 'undefined' && S && (!Array.isArray(S.series) || items.length > S.series.length)) {
        S.series = items.map(function (it, idx) {
          var chs = Array.isArray(it.chapters) ? it.chapters : [];
          return Object.assign({}, it, {
            id: String(it.id || it.manga_id || it.folder || it.title || idx),
            manga_id: String(it.manga_id || it.id || ''),
            title: String(it.title || it.judul || it.name || 'Tanpa Judul'),
            cover: String(it.cover || it.cover_url || ''),
            rating: it.rating || '8.5',
            chapters: chs,
            total_chapters: Number(it.total_chapters || chs.length || 0)
          });
        });
        if (typeof render === 'function' && !(document.getElementById('sheet') && !document.getElementById('sheet').hidden)) render();
      }
    } catch (e) {}
    try {
      if (typeof S !== 'undefined' && S && (!Array.isArray(S.series) || items.length > S.series.length)) {
        S.series = items.map(function (it, idx) {
          var chs = Array.isArray(it.chapters) ? it.chapters : [];
          return Object.assign({}, it, {
            id: String(it.id || it.manga_id || it.folder || it.title || idx),
            manga_id: String(it.manga_id || it.id || ''),
            title: String(it.title || it.judul || it.name || 'Tanpa Judul'),
            cover: String(it.cover || it.cover_url || ''),
            rating: it.rating || '8.5',
            chapters: chs,
            total_chapters: Number(it.total_chapters || chs.length || 0)
          });
        });
        if (typeof render === 'function' && !(document.getElementById('sheet') && !document.getElementById('sheet').hidden)) render();
      }
    } catch (e) {}
    try {
      if (typeof S !== 'undefined' && S && (!Array.isArray(S.series) || items.length > S.series.length)) {
        S.series = items.map(function (it, idx) {
          var chs = Array.isArray(it.chapters) ? it.chapters : [];
          return Object.assign({}, it, {
            id: String(it.id || it.manga_id || it.folder || it.title || idx),
            manga_id: String(it.manga_id || it.id || ''),
            title: String(it.title || it.judul || it.name || 'Tanpa Judul'),
            cover: String(it.cover || it.cover_url || ''),
            rating: it.rating || '8.5',
            chapters: chs,
            total_chapters: Number(it.total_chapters || chs.length || 0)
          });
        });
        if (typeof render === 'function' && !(document.getElementById('sheet') && !document.getElementById('sheet').hidden)) render();
      }
    } catch (e) {}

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


/* === FAHMZY CLIENT CHAPTER FALLBACK (REPO RAW -> SHINIGAMI API) === */
(function () {
  if (window.__fzChapterFallbackBound) return;
  window.__fzChapterFallbackBound = true;
  var RAW_BASE = "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/komik";
  var SHINI_API = "https://api.shinigami.io/v1";

  function extractPanelsFromDetail(jsonObj) {
    var d = (jsonObj && (jsonObj.data || jsonObj)) || {};
    var ch = (d && (d.chapter || d)) || {};
    var baseUrl = String(d.base_url || ch.base_url || d.cdn_url || "https://delivery.shinigami.asia").replace(/\/+$/, "");
    var prefix = String(ch.path || d.path || "").replace(/^\/+|\/+$/g, "");
    var rawList = ch.data || ch.images || ch.pages || d.images || [];
    if (!Array.isArray(rawList)) return [];
    return rawList.map(function (it) {
      var u = typeof it === "string" ? it : (it && (it.url || it.image || it.src) || "");
      u = String(u || "").trim();
      if (!u) return "";
      if (!/^https?:\/\//i.test(u)) {
        u = (prefix && u.indexOf(prefix) !== 0)
          ? (baseUrl + "/" + prefix + "/" + u.replace(/^\/+/, ""))
          : (baseUrl + "/" + u.replace(/^\/+/, ""));
      }
      if (/page-\d+-999-|page-0001-000-|\.gif(\?|$)/i.test(u)) return "";
      return u;
    }).filter(Boolean);
  }

  async function resolveChapterPages() {
  /* FAHMZY_RESOLVE_CACHE_HOOK_V3 */
  try {
    var __rd = (window._rd && typeof window._rd === 'object') ? window._rd : {};
    var __s = (__rd.s && typeof __rd.s === 'object' && !Array.isArray(__rd.s)) ? __rd.s :
              ((typeof S !== 'undefined' && S && (S.currentSeries || S.seriesItem || S.activeSeries)) || {});
    var __bk = String(__s.bucket || __s.base || __rd.bucket || 'komik4').trim();
    var __fl = String(__s.folder || __s.slug || __rd.folder || '').trim().replace(/^\/+|\/+$/g, '');
    var __ts = String(__s.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    var __cands = Array.from(new Set([__fl, __ts].filter(Boolean)));
    var __chRaw = __rd.curNum || (__rd.c && (__rd.c.no || __rd.c.chapter)) || __rd.chapter || __rd.cur || 1;
    var __chM = String(__chRaw).match(/(\d+(?:\.\d+)?)/);
    var __chNum = __chM ? Number(__chM[1]) : 1;
    var __chIdx = (typeof __rd.curIdx === 'number') ? __rd.curIdx : -1;
    var __bks = Array.from(new Set([__bk, 'komik4', 'komik2', 'komik', 'Komik1', 'komik3'].filter(Boolean)));
    var __pbox = document.getElementById('pages');
    if (__pbox && __pbox.querySelector('.empty')) {
      for (var __bi = 0; __bi < __bks.length; __bi++) {
        for (var __i = 0; __i < __cands.length; __i++) {
          var __u = 'https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/' + encodeURIComponent(__bks[__bi]) + '/' + encodeURIComponent(__cands[__i]) + '/pages_cache.json';
          var __r = await fetch(__u, { cache: 'no-store' });
          if (!__r.ok) continue;
          var __j = await __r.json();
          if (typeof window.__FAHMZY_EXTRACT_CACHE_PAGES__ === 'function') {
            var __pg = window.__FAHMZY_EXTRACT_CACHE_PAGES__(__j, __chNum, __chIdx);
            if (__pg && __pg.length) {
              var __html = __pg.map(function (u, idx) {
                var src = /pstatic\.net|webtoons\.com/i.test(String(u)) ? (FZ_IMG_PROXY + '/img?url=' + encodeURIComponent(u)) : u;
                return '<img referrerpolicy="no-referrer" loading="' + (idx < 6 ? 'eager' : 'lazy') + '" src="' + src + '" alt="">';
              }).join('');
              __pbox.innerHTML = (window.__fzOfficialNoticeHtml ? window.__fzOfficialNoticeHtml(__s, __pg.length, false, __rd && __rd.c) : '') + __html;
              return;
            }
          }
        }
      }
    }
  } catch (_e) {}

    var pagesBox = document.getElementById("pages");
    if (!pagesBox) return;
    var emptyEl = pagesBox.querySelector(".empty");
    if (!emptyEl) return;

    var rdObj = (window._rd && typeof window._rd === "object") ? window._rd : {};
    var pathMatch = location.pathname.match(/\/chapter\/([^/?#]+)(?:\/([^/?#]+))?/i);
    var seg1 = pathMatch && pathMatch[1] ? decodeURIComponent(pathMatch[1]) : "";
    var seg2 = pathMatch && pathMatch[2] ? decodeURIComponent(pathMatch[2]) : "";
    var curS = (rdObj.s && typeof rdObj.s === "object" && !Array.isArray(rdObj.s)) ? rdObj.s : null;
    if (!curS && typeof S !== "undefined") {
      if (S.curSeries && typeof S.curSeries === "object" && !Array.isArray(S.curSeries)) curS = S.curSeries;
      else if (S.activeSeries && typeof S.activeSeries === "object" && !Array.isArray(S.activeSeries)) curS = S.activeSeries;
      else if (Array.isArray(S.series) && seg1) {
        var sLow = seg1.toLowerCase();
        curS = S.series.find(function (x) {
          return x && (String(x.id || "").toLowerCase() === sLow || String(x.manga_id || "").toLowerCase() === sLow || String(x.folder || "").toLowerCase() === sLow);
        }) || null;
      }
    }
    curS = curS || {};
    var curC = null;
    if (Array.isArray(rdObj.list) && rdObj.cur) {
      curC = rdObj.list.find(function (x) { return x && (String(x.id || "") === String(rdObj.cur) || String(x.chapter_id || "") === String(rdObj.cur)); }) || null;
    }
    if (!curC && typeof S !== "undefined" && S.curChapter && typeof S.curChapter === "object") curC = S.curChapter;
    curC = curC || {};
    var mangaId = curS.manga_id || curS.mangaId || curC.manga_id || (seg2 ? seg1 : "");
    var chapterId = curC.chapter_id || curC.id || (seg2 || seg1) || "";
    var routeId = seg2 || seg1 || "";
    var folderTitle = curS.folder || curS.title || "";
    var _cnRaw = curC.no != null ? curC.no : (curC.chapter_number != null ? curC.chapter_number : (curC.number != null ? curC.number : ""));
    var chNum = _cnRaw !== "" ? String(_cnRaw) : ((document.querySelector(".rbar") && (document.querySelector(".rbar").textContent.match(/Chapter\s+(\d+(?:\.\d+)?)/i) || [])[1]) || "");

    emptyEl.textContent = "Memuat halaman chapter...";

    var rawApiRoot = "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/";
    var encSeg = function (p) { return String(p || "").split("/").filter(Boolean).map(encodeURIComponent).join("/"); };
    var toRawUrl = function (u) {
      u = String(u || "").trim();
      if (!u) return "";
      if (/^https?:\/\//i.test(u)) return u;
      var rel = u.replace(/^\/+/, "");
      if (rel.indexOf("api/") !== 0) rel = "api/" + rel;
      return "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/" + encSeg(rel);
    };
    var uniq = function (arr) {
      var out = [], seen = {};
      arr.forEach(function (x) {
        x = String(x || "").trim();
        if (x && !seen[x]) { seen[x] = 1; out.push(x); }
      });
      return out;
    };
    if (typeof window.__fzEnsureBuckets === "function") { try { await window.__fzEnsureBuckets(); } catch (_) {} }
    var fzDynBk = Array.isArray(window.__fzBuckets) ? window.__fzBuckets : [];
    var fzHintKey = String(curS.folder || seg1 || folderTitle || "").trim().toLowerCase();
    var fzHintBk = (window.__fzFolderBucket && window.__fzFolderBucket[fzHintKey]) || "";
    var buckets = uniq([curS.bucket, curS.base, fzHintBk].concat(fzDynBk, ["komik", "Komik1", "komik2", "komik3", "komik4"]));
    var folders = uniq([folderTitle, seg1]);
    var nMatch = String(chNum || "").match(/(\d+(?:\.\d+)?)/);
    var nVal = nMatch ? Number(nMatch[1]) : NaN;
    var _kdHint = String(curS.kode_dir || (window.__fzFolderKDir && window.__fzFolderKDir[fzHintKey]) || "").trim();

    // 1. Utama: baca kode/pages_cache.json (semua bucket termasuk komik3)
    try {
      var kDirsC = _kdHint === "Kode" ? ["Kode", "kode"] : ["kode", "Kode"];
      var cands = uniq([
        chapterId, routeId, curC.chapter_url, curC.folder,
        !isNaN(nVal) ? String(nVal) : "",
        !isNaN(nVal) ? ("cp" + String(nVal).replace(/\./g, "_")) : "",
        !isNaN(nVal) ? ("cp" + String(nVal)) : ""
      ]);
      for (var b2 = 0; b2 < buckets.length; b2++) {
        for (var f2 = 0; f2 < folders.length; f2++) {
          var cResp = null;
          var _rootCacheUrl = rawApiRoot + encodeURIComponent(buckets[b2]) + "/" + encSeg(folders[f2]) + "/pages_cache.json";
          var _rTry = await __fzFetchCacheFast(_rootCacheUrl, 2500);
          if (_rTry) { cResp = _rTry; }
          if (!cResp) {
            for (var kc = 0; kc < kDirsC.length; kc++) {
              var cacheUrl = rawApiRoot + encodeURIComponent(buckets[b2]) + "/" + encSeg(folders[f2]) + "/" + kDirsC[kc] + "/pages_cache.json";
              var cTry = await __fzFetchCacheFast(cacheUrl, 2500);
              if (cTry) { cResp = cTry; break; }
            }
          }
          if (!cResp) continue;
          var cJson = await cResp.json();
          if (!cJson || typeof cJson !== "object") continue;
          var cPages = null;
          for (var ci = 0; ci < cands.length; ci++) {
            if (Array.isArray(cJson[cands[ci]]) && cJson[cands[ci]].length) { cPages = cJson[cands[ci]]; break; }
          }
          if ((!cPages || !cPages.length) && cJson && Array.isArray(cJson.chapters)) {
            var _ch2 = cJson.chapters.find(function (it) {
              if (!it || typeof it !== 'object') return false;
              var cv = it.chapter != null ? it.chapter : (it.no != null ? it.no : it.number);
              var cm = cv != null ? String(cv).match(/(\d+(?:\.\d+)?)/) : null;
              if (!isNaN(nVal) && cm && Number(cm[1]) === nVal) return true;
              return typeof cands !== 'undefined' && Array.isArray(cands)
                && cands.indexOf(String(it.chapter_url || it.id || it.slug || '')) !== -1;
            });
            if (_ch2) {
              var _im2 = Array.isArray(_ch2.images) ? _ch2.images
                : (Array.isArray(_ch2.pages) ? _ch2.pages : []);
              if (_im2.length) cPages = _im2;
            }
          }
          if ((!cPages || !cPages.length) && !isNaN(nVal)) {
            var matchKey = Object.keys(cJson).find(function (k) {
              var km = k.match(/(?:chapter|ch|cp)[-_\s]*(\d+(?:[._]\d+)?)(?:\D|$)/i);
              return km && Number(km[1].replace("_", ".")) === nVal;
            });
            if (matchKey && Array.isArray(cJson[matchKey])) cPages = cJson[matchKey];
          }
          if (Array.isArray(cPages) && cPages.length) {
            var pcMapped = cPages.map(toRawUrl).filter(Boolean);
            if (pcMapped.length) {
              renderFallbackPages(pagesBox, pcMapped);
              if (window.__fzOfficialNoticeHtml && !pagesBox.querySelector('.fz-official-note')) {
                var _fzNt = window.__fzOfficialNoticeHtml(typeof curS !== 'undefined' ? curS : null, pcMapped.length, false, typeof curC !== 'undefined' ? curC : null);
                if (_fzNt) pagesBox.insertAdjacentHTML('afterbegin', _fzNt);
              }
              return;
            }
          }
        }
      }
    } catch (_) {}

    // 2. Jalur SHINIGAMI: UUID dari manga_id / source_url / info.json -> api.shinigami.io/v1 (paginated)
    try {
      var isUuid = function (v) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || "").trim()); };
      var extractSerUuid = function (u) {
        var m = String(u || "").match(/\/series\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
        return m ? m[1] : "";
      };
      var isLoc = window.__fzIsLocalDevProxy();
      var shiniFetchJson = async function (subPath) {
        if (isLoc) {
          try {
            var rl = await fetch("/shngm-api" + subPath, { headers: { "Accept": "application/json" } });
            if (rl.ok) return await rl.json();
          } catch (_) {}
        }
        if (typeof window.__fzShiniFetch === "function") {
          try {
            var rw = await window.__fzShiniFetch("https://api.shinigami.io/v1", subPath);
            if (rw && rw.ok) return await rw.json();
          } catch (_) {}
          return null;
        }
        var apiBases = ["https://api.shinigami.io/v1", "https://api-dev.shinigami.io/v1"];
        for (var i = 0; i < apiBases.length; i++) {
          try {
            var r = await fetch(apiBases[i] + subPath, { headers: { "Accept": "application/json" } });
            if (r.ok) return await r.json();
          } catch (_) {}
        }
        return null;
      };

      var resolvedMangaId = isUuid(mangaId) ? String(mangaId).trim() : (extractSerUuid(curS.source_url) || extractSerUuid(curC.source_url) || extractSerUuid(curS.url));
      var resolvedChapters = [];
      var curChId = String(chapterId || "").trim();
      var curRouteId = String(routeId || "").trim();
      var curKDirs = _kdHint === "kode" ? ["kode", "Kode"] : ["Kode", "kode"];
      var curIsKn = /komiknesia|webtoon_id/i.test(String(curS.source || ""));

      if (!resolvedMangaId || !isUuid(curChId)) {
        for (var b4 = 0; b4 < buckets.length && (!resolvedMangaId || !resolvedChapters.length); b4++) {
          for (var f4 = 0; f4 < folders.length && (!resolvedMangaId || !resolvedChapters.length); f4++) {
            for (var d4 = 0; d4 < curKDirs.length; d4++) {
              var infUrl2 = rawApiRoot + encodeURIComponent(buckets[b4]) + "/" + encSeg(folders[f4]) + "/" + curKDirs[d4] + "/info.json";
              var inf2 = (typeof getJsonMem === "function") ? await getJsonMem(infUrl2) : null;
              if (!inf2) { try { var _ir2 = await fetch(infUrl2, { cache: "no-store" }); if (_ir2.ok) inf2 = await _ir2.json(); } catch (_) {} }
              if (inf2 && typeof inf2 === "object") {
                if (!resolvedMangaId) resolvedMangaId = isUuid(inf2.manga_id) ? String(inf2.manga_id).trim() : extractSerUuid(inf2.source_url);
                if (!resolvedChapters.length && Array.isArray(inf2.chapters)) resolvedChapters = inf2.chapters;
                if (/komiknesia|webtoon_id/i.test(String(inf2.source || "")) && !resolvedMangaId) curIsKn = true;
                break;
              }
            }
          }
        }
      }

      var targetCid = isUuid(curChId) ? curChId : (isUuid(curRouteId) ? curRouteId : "");
      if (!targetCid && resolvedChapters.length) {
        var foundCh2 = resolvedChapters.find(function (x) {
          if (!x) return false;
          var xid = String(x.chapter_id || x.id || "");
          var xfol = String(x.folder_chapter || x.folder || "");
          var xnum = x.chapter_number != null ? x.chapter_number : (x.number != null ? x.number : x.no);
          return (curRouteId && (xid === curRouteId || xfol === curRouteId)) ||
            (!isNaN(nVal) && xnum != null && Number(xnum) === nVal);
        });
        if (foundCh2 && isUuid(foundCh2.chapter_id || foundCh2.id)) {
          targetCid = String(foundCh2.chapter_id || foundCh2.id).trim();
        }
      }

      if (!curIsKn && !targetCid && resolvedMangaId) {
        var sortOrder = (!isNaN(nVal) && nVal <= 100) ? "asc" : "desc";
        for (var pg = 1; pg <= 15 && !targetCid; pg++) {
          var listJson = await shiniFetchJson("/chapter/" + encodeURIComponent(resolvedMangaId) + "/list?page=" + pg + "&page_size=100&sort_by=chapter_number&sort_order=" + sortOrder);
          var arr = (listJson && Array.isArray(listJson.data)) ? listJson.data : [];
          if (!arr.length) break;
          var picked = arr.find(function (x) {
            return x && (String(x.chapter_id || x.id) === curRouteId ||
              (!isNaN(nVal) && x.chapter_number != null && Number(x.chapter_number) === nVal));
          });
          if (picked && isUuid(picked.chapter_id || picked.id)) {
            targetCid = String(picked.chapter_id || picked.id).trim();
            break;
          }
          var metaTp = (listJson && listJson.meta && listJson.meta.total_page != null) ? Number(listJson.meta.total_page) : 0;
          if ((metaTp && pg >= metaTp) || arr.length < 100) break;
        }
      }

      if (!curIsKn && targetCid) {
        var detJson = await shiniFetchJson("/chapter/detail/" + encodeURIComponent(targetCid));
        if (detJson && typeof extractPanelsFromDetail === "function") {
          var panels = extractPanelsFromDetail(detJson);
          if (panels && panels.length && typeof renderFallbackPages === "function") {
            renderFallbackPages(pagesBox, panels);
            return;
          }
        }
      }
    } catch (_) {}

    // 3. Cadangan terakhir: legacy kode/cp*.json
    try {
      var chKeys = [];
      if (/^cp\d+(?:[._]\d+)?$/i.test(routeId)) chKeys.push(routeId.replace(/\./g, "_").toLowerCase());
      if (curC.folder && /^cp\d+(?:[._]\d+)?$/i.test(String(curC.folder))) chKeys.push(String(curC.folder).replace(/\./g, "_").toLowerCase());
      if (chNum !== "") chKeys.push("cp" + String(chNum).trim().replace(/\./g, "_"));
      chKeys = uniq(chKeys);
      var kDirs0 = _kdHint === "Kode" ? ["Kode", "kode"] : ["kode", "Kode"];
      for (var bi = 0; bi < buckets.length; bi++) {
        for (var fi = 0; fi < folders.length; fi++) {
          for (var k0 = 0; k0 < kDirs0.length; k0++) {
            for (var ki = 0; ki < chKeys.length; ki++) {
              var cpUrl = rawApiRoot + encodeURIComponent(buckets[bi]) + "/" + encSeg(folders[fi]) + "/" + kDirs0[k0] + "/" + encodeURIComponent(chKeys[ki]) + ".json";
              var cpResp = await fetch(cpUrl);
              if (!cpResp.ok) continue;
              var cpJson = await cpResp.json();
              if (cpJson && Array.isArray(cpJson.pages) && cpJson.pages.length) {
                var mapped = cpJson.pages.map(toRawUrl).filter(Boolean);
                if (mapped.length) {
                  renderFallbackPages(pagesBox, mapped);
                  return;
                }
              }
            }
          }
        }
      }
    } catch (_) {}

    if (document.getElementById("pages") && document.getElementById("pages").querySelector(".empty")) {
      { document.getElementById("pages").querySelector(".empty").textContent = window.__fzShiniDown ? "Chapter ini lagi gangguan. Coba lagi beberapa menit lagi." : "Chapter ini belum bisa ditampilkan. Coba lagi nanti, atau buka chapter lain.";
        var _fzPb = document.getElementById('pages');
        if (_fzPb && window.__fzOfficialNoticeHtml && !_fzPb.querySelector('.fz-official-note')) {
          var _fzOff = window.__fzOfficialNoticeHtml(typeof curS !== 'undefined' ? curS : null, 0, true, typeof curC !== 'undefined' ? curC : null);
          if (_fzOff) _fzPb.insertAdjacentHTML('beforeend', _fzOff);
        } }
    }
  }

  function renderFallbackPages(pagesBox, arr) {
    var isLoc = window.__fzIsLocalDevProxy();
    arr = (arr || []).map(function(u){ return (isLoc && /^https?:\/\//i.test(u)) ? ("/shngm-img/" + encodeURIComponent(u)) : u; });
    var clean = (typeof window.__FAHMZY_CLEAN_PAGES__ === "function") ? window.__FAHMZY_CLEAN_PAGES__(arr) : arr;
    if (!clean || !clean.length) return;
    pagesBox.innerHTML = clean.map(function (u) {
      return '<div class="fz-page" data-src="' + String(u).replace(/"/g, "&quot;") + '"><canvas aria-hidden="true"></canvas><i class="fz-page-shield" aria-hidden="true"></i></div>';
    }).join("");
    if (window.FZReader) window.FZReader.mount();
    if (window.FZBook) window.FZBook.sync(window._rd && window._rd.s);
  }

  var obs = new MutationObserver(function () {
    var pBox = document.getElementById("pages");
    if (pBox && pBox.querySelector(".empty") && !pBox.dataset.fzFallbackTried) {
      pBox.dataset.fzFallbackTried = "1";
      resolveChapterPages();
    }
  });
  if (document.documentElement) {
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();

;(function () {
  if (window.__FZ_KOMIK_CLEANUP_INSTALLED) return;
  window.__FZ_KOMIK_CLEANUP_INSTALLED = true;

  function cleanNonHomeExtras() {
    var root = document.getElementById('app');
    if (!root) return;
    var notHome = false;
    try {
      if (window.__fzNav && window.__fzNav().nav && window.__fzNav().nav !== 'home') notHome = true;
      if (window.__fzNav && window.__fzNav().q) notHome = true;
    } catch (e) {}
    if (!notHome) {
      var pills = root.querySelectorAll('.sec .pill, .pill');
      for (var i = 0; i < pills.length; i++) {
        var txt = (pills[i].textContent || '').trim().toLowerCase();
        if (txt === 'daftar komik' || txt === 'hasil pencarian') {
          notHome = true;
          break;
        }
      }
    }
    if (notHome) {
      root.querySelectorAll('.fz-home-extra, .fz-upd-sec').forEach(function (el) {
        el.remove();
      });
    }
  }

  setInterval(cleanNonHomeExtras, 1500);
  document.addEventListener('click', function () {
    setTimeout(cleanNonHomeExtras, 30);
    setTimeout(cleanNonHomeExtras, 150);
  }, true);
})();

;(function () {
  if (window.__FZ_APK_BACK_INSTALLED) return;
  window.__FZ_APK_BACK_INSTALLED = true;
  document.addEventListener('backbutton', function (e) {
    if (window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  }, false);
})();

;(function () {
  setTimeout(function () {
    if (typeof window.fzHideLoading === 'function') {
      window.fzHideLoading(true);
    } else {
      var bk = document.getElementById('fzBk3d');
      if (bk) bk.remove();
    }
  }, 25000);

  setInterval(function () {
    if (document.getElementById("fzToggleF") && !document.getElementById("fzToggleF").dataset.bound) {
      document.getElementById("fzToggleF").dataset.bound = "1";
      if (typeof fzBindKomikEvents === "function") fzBindKomikEvents();
    }
    var pBox = document.getElementById("pages");
    if (pBox) {
      var imgs = pBox.querySelectorAll("img");
      imgs.forEach(function (im, idx) {
        if (im.complete && im.naturalWidth && !im.dataset.fzChecked) {
          im.dataset.fzChecked = "1";
          var isEdge = (idx === 0 || idx === imgs.length - 1) ? 1 : 0;
          if (typeof window.__FAHMZY_IMG_LOAD__ === "function") window.__FAHMZY_IMG_LOAD__(im, isEdge);
        }
      });
    }
  }, 350);


  (function initLongPressComicMenu() {
    var pressTimer = null, moved = false;
    function closeComicSheet() { var old = document.getElementById("fzComicCtxSheet"); if (old) old.remove(); }
    function openComicSheet(seriesId, titleText) {
      closeComicSheet();
      var _pool = (typeof S !== "undefined" && S && Array.isArray(S.series)) ? S.series : (window.__fzCatalog || []);
      var sObj = _pool.find(function (x) { return String(x.id || x.folder || x.slug) === String(seriesId); }) || { id: seriesId, title: titleText || "Komik" };
      var _stGet = function(k, d){ try { return (typeof store !== "undefined" && store && store.get) ? store.get(k, d) : (JSON.parse(localStorage.getItem(k) || "null") || d); } catch(e){ return d; } }; var bm = _stGet("fm_bm", []), isBm = bm.some(function (x) { return String(x.id || x) === String(sObj.id); });
      var qList = _stGet("fm_queue", []), isQ = qList.some(function (x) { return String(x.id || x) === String(sObj.id); });
      var wrap = document.createElement("div");
      wrap.id = "fzComicCtxSheet"; wrap.className = "fz-ctx-overlay";
      wrap.innerHTML = '<div class="fz-ctx-box"><div class="fz-ctx-head"><div class="fz-ctx-title">' + esc(sObj.title || titleText || "Menu Komik") + '</div><button type="button" class="fz-ctx-x" id="fzCtxClose">&times;</button></div>'
        + '<button type="button" class="fz-ctx-item" id="fzCtxRead"><span>&#9654;</span> Baca Sekarang</button>'
        + '<button type="button" class="fz-ctx-item" id="fzCtxBm"><span>' + (isBm ? "&#9733;" : "&#9734;") + '</span> ' + (isBm ? "Hapus dari Favorit / Bookmark" : "Tambah ke Favorit / Bookmark") + '</button>'
        + '<button type="button" class="fz-ctx-item" id="fzCtxQueue"><span>' + (isQ ? "&#10003;" : "+") + '</span> ' + (isQ ? "Hapus dari Antrean Baca" : "Tambah ke Antrean Baca") + '</button>'
        + '<button type="button" class="fz-ctx-item" id="fzCtxInfo"><span>&#9432;</span> Lihat Detail &amp; Chapter</button></div>';
      document.body.appendChild(wrap);
      wrap.onclick = function (e) { if (e.target === wrap) closeComicSheet(); };
      document.getElementById("fzCtxClose").onclick = closeComicSheet;
      document.getElementById("fzCtxRead").onclick = function () { closeComicSheet(); if (typeof go === "function") go("/series/" + encodeURIComponent(sObj.id)); };
      document.getElementById("fzCtxInfo").onclick = function () { closeComicSheet(); if (typeof go === "function") go("/series/" + encodeURIComponent(sObj.id)); };
      document.getElementById("fzCtxBm").onclick = function () {
        var curBm = store.get("fm_bm", []), idx = curBm.findIndex(function (x) { return String(x.id || x) === String(sObj.id); });
        if (idx >= 0) curBm.splice(idx, 1); else curBm.unshift({ id: sObj.id, title: sObj.title, cover: sObj.cover || "" });
        store.set("fm_bm", curBm); closeComicSheet(); render();
      };
      document.getElementById("fzCtxQueue").onclick = function () {
        var curQ = store.get("fm_queue", []), idx = curQ.findIndex(function (x) { return String(x.id || x) === String(sObj.id); });
        if (idx >= 0) curQ.splice(idx, 1); else curQ.unshift({ id: sObj.id, title: sObj.title, cover: sObj.cover || "" });
        store.set("fm_queue", curQ); closeComicSheet(); render();
      };
    }
    function extractCardTarget(el) {
      var card = el && el.closest && el.closest('[data-go^="/series/"], .fz-lcard, .gi, .st-item');
      if (!card) return null;
      var goAttr = card.getAttribute("data-go") || card.getAttribute("href") || "";
      var m = goAttr.match(/\/series\/([^/?#]+)/);
      var sid = m ? decodeURIComponent(m[1]) : (card.getAttribute("data-sid") || "");
      var nmEl = card.querySelector(".fz-ltitle, .nm, .t");
      var title = nmEl ? nmEl.textContent.replace(/^\d+\.\s+/, "").trim() : "";
      return sid ? { sid: sid, title: title } : null;
    }
    document.addEventListener("contextmenu", function (e) { var hit = extractCardTarget(e.target); if (hit) { e.preventDefault(); openComicSheet(hit.sid, hit.title); } }, true);
    document.addEventListener("touchstart", function (e) {
      moved = false; var hit = extractCardTarget(e.target); if (!hit) return;
      pressTimer = setTimeout(function () { if (!moved) { if (navigator.vibrate) try { navigator.vibrate(25); } catch (_) {} openComicSheet(hit.sid, hit.title); } }, 450);
    }, { passive: true });
    document.addEventListener("touchmove", function () { moved = true; if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } }, { passive: true });
    document.addEventListener("touchend", function () { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } }, { passive: true });
  })();

  setInterval(function () {
    if (typeof fzBindKomikEvents === "function") fzBindKomikEvents();
  }, 300);


  (function initRealCloudflareAndGoogleAuth() {
    function decodeJwtPayload(jwt) {
      try {
        var part = String(jwt || "").split(".")[1];
        if (!part) return null;
        var b64 = part.replace(/-/g, "+").replace(/_/g, "/");
        var json = decodeURIComponent(atob(b64).split("").map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(""));
        return JSON.parse(json);
      } catch (e) { return null; }
    }

    function mountWidgets() {
      var cfg = window.FAHMZY_AUTH_CONFIG || {};
      var tsMount = document.getElementById("fzTurnstileMount");
      var tsKey = String(window.FAHMZY_TURNSTILE_SITE_KEY || cfg.turnstileSiteKey || "").trim();
      if (tsMount && !tsMount.dataset.mounted && tsKey && window.turnstile && typeof window.turnstile.render === "function") {
        tsMount.dataset.mounted = "1";
        window.__FZ_CF_TOKEN__ = "";
        window.turnstile.render(tsMount, {
          sitekey: tsKey,
          theme: "dark",
          callback: function (tok) { window.__FZ_CF_TOKEN__ = tok; },
          "expired-callback": function () { window.__FZ_CF_TOKEN__ = ""; }
        });
      }

      var gBtn = document.getElementById("fzGoogleRealBtn");
      var gWrap = document.getElementById("fzGoogleRealWrap");
      if (gBtn && !gBtn.dataset.bound) {
        if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
          gBtn.dataset.bound = "1";
          gBtn.onclick = function () { window.__fzAuthError("Login Google belum bisa di APK. Pakai email, atau buka lewat browser."); };
          return;
        }
        var cid = String(cfg.googleClientId || "").trim();
        if (cid && !(window.google && window.google.accounts && window.google.accounts.id)) return;
        gBtn.dataset.bound = "1";
        if (cid && window.google && window.google.accounts && window.google.accounts.id) {
          window.google.accounts.id.initialize({
            client_id: cid,
            auto_select: false,
            cancel_on_tap_outside: true,
            context: "signin",
            ux_mode: "popup",
            callback: function (resp) {
              var info = decodeJwtPayload(resp && resp.credential);
              if (!info || !info.email) {
                window.__fzAuthError("Login Google gagal dibaca. Coba lagi.");
                return;
              }
              fetch("/auth/google", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  credential: resp.credential,
                  email: info.email,
                  name: info.name || info.email.split("@")[0],
                  avatar: info.picture || ""
                })
              }).then(function (r) { return r.json(); }).then(function (d) {
                if (d && d.ok && d.user) {
                  window.__fzSetUser(d.user);
                } else {
                  window.__fzAuthError((d && d.error) || "Login Google ditolak.");
                }
              }).catch(function () {
                window.__fzAuthError("Login Google gagal. Cek koneksi lalu coba lagi.");
              });
            }
          });
          if (gWrap) {
            gWrap.innerHTML = '<div class="fz-google-stack">' +
              '<button type="button" class="fz-google-btn" tabindex="-1" aria-hidden="true">' +
              '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>' +
              '<span>Lanjutkan dengan Google</span></button>' +
              '<div class="fz-google-hit" id="fzGoogleHit"></div></div>';
            window.google.accounts.id.renderButton(document.getElementById("fzGoogleHit"), {
              theme: "outline",
              size: "large",
              shape: "pill",
              text: "continue_with",
              locale: "id",
              width: Math.min(320, Math.max(240, (gWrap.clientWidth || 280)))
            });
          } else {
            gBtn.onclick = function () {
              try { window.google.accounts.id.prompt(); }
              catch (e) { window.__fzAuthError("Pemilih akun Google belum siap. Coba lagi sebentar."); }
            };
          }
        } else {
          gBtn.onclick = function () {
            window.__fzAuthError("Login Google belum siap. Pakai email dulu, atau coba lagi nanti.");
          };
        }
      }
    }

    setInterval(mountWidgets, 350);
  })();

})();


(function () {
  var RE = /komiknesia|kiryuu|komikcast|shngm|shinigami|westmanga|komiku|bacakomik|pstatic\.net|webtoons\.com/i;
  function fixImg(img) {
    if (!img || img.tagName !== "IMG") return;
    var cur = img.getAttribute("src") || img.src || "";
    if (!cur || cur.indexOf(FZ_IMG_PROXY) === 0 || cur.indexOf("https://wsrv.nl/") === 0 || !/^https?:\/\//i.test(cur)) return;
    if (/mangadex\.org|mangadex\.network/i.test(cur)) {
      img.setAttribute("referrerpolicy", "no-referrer");
      return;
    } else if (RE.test(cur)) {
      img.setAttribute("referrerpolicy", "no-referrer");
      img.src = FZ_IMG_PROXY + "/img?url=" + encodeURIComponent(cur);
    }
  }
  function scan(root) {
    if (!root) return;
    if (root.tagName === "IMG") fixImg(root);
    if (root.querySelectorAll) root.querySelectorAll("img").forEach(fixImg);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { scan(document); });
  } else {
    scan(document);
  }
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === "attributes" && m.target && m.target.tagName === "IMG") fixImg(m.target);
      for (var j = 0; j < m.addedNodes.length; j++) scan(m.addedNodes[j]);
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
})();
})();

window.__fzOfficialNoticeHtml = function (s, count, isEmpty, c) {
  try {
    var src = String((s && s.source) || "").toLowerCase();
    var chOff = String((c && (c.chapter_url || c.url)) || "").trim();
    var off = /^https?:\/\/[^/]*webtoons\.com/i.test(chOff)
      ? chOff
      : String((s && (s.url || s.source_url)) || "").trim();
    if (!/^https?:\/\//i.test(off)) return "";
    var isWt = src.indexOf("webtoon") !== -1 || /webtoons\.com/i.test(off);
    if (!isEmpty && !(isWt && count > 0 && count <= 3)) return "";
    var safeOff = off
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    var label = isWt ? "Baca di WEBTOON Resmi" : "Buka Sumber Resmi";
    var note = isEmpty
      ? "Chapter ini belum bisa ditampilkan."
      : "Chapter ini baru menampilkan " + count + " halaman.";
    return '<div class="fz-official-note" style="margin:12px auto;padding:12px 14px;max-width:560px;border:1px solid rgba(45,212,191,.35);border-radius:12px;background:rgba(15,23,32,.85);color:#e2e8f0;text-align:center;font-size:13px;line-height:1.45;">'
      + '<div style="margin-bottom:8px;">' + note + '</div>'
      + '<a href="' + safeOff + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border-radius:999px;background:#14b8a6;color:#062825;font-weight:700;text-decoration:none;">' + label + '</a>'
      + '</div>';
  } catch (_) {
    return "";
  }
};

function __fzFetchCacheFast(url, ms) {
  if (!url) return Promise.resolve(null);
  var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms || 2500) : null;
  var opts = { cache: "default" };
  if (ctrl) opts.signal = ctrl.signal;
  return fetch(url, opts)
    .then(function (r) { return r && r.ok ? r : null; })
    .catch(function () { return null; })
    .finally(function () { if (tid) clearTimeout(tid); });
}

async function loadPagesCache(item, r2BaseUrl = "https://cache.fahmzymanga.my.id") {
  const bucket = item.bucket || "komik";
  const folder = item.folder;
  const candidates = [
    item.pages_cache_url,
    `${r2BaseUrl}/api/${bucket}/${folder}/pages_cache.json`,
    `https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/${bucket}/${folder}/pages_cache.json`,
  ].filter(Boolean);

  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (res.ok) return await res.json();
    } catch (_) {
      // lanjut ke fallback berikutnya
    }
  }
  return null;
}
