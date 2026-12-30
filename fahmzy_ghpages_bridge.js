/* === FAHMZY GITHUB PAGES FULL RUNTIME BRIDGE === */
(function () {
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (/catalog|series|manga_cache|shngm/i.test(k)) localStorage.removeItem(k);
    });
  } catch (e) {}

  if (window.__fzGhBridgeActive) return;
  window.__fzGhBridgeActive = true;

  var isGhPages = /(?:\.github\.io|(?:^|\.)fahmzymanga\.my\.id)$/i.test(location.hostname) || /^(127\.0\.0\.1|localhost)$/i.test(location.hostname) || location.protocol === "capacitor:" || location.protocol === "file:" || location.pathname.indexOf("/Fahmzy-manga") === 0;
  if (!isGhPages) return;

  var BASE = ((/^(127\.0\.0\.1|localhost|(?:.+\.)?fahmzymanga\.my\.id)$/i.test(location.hostname) || location.protocol === "capacitor:" || location.protocol === "file:") && location.pathname.indexOf("/Fahmzy-manga") !== 0) ? "" : "/Fahmzy-manga";
  var REPO_OWNER = "FAHMZY-MANGA";
  var REPO_NAME = "fahmzy-manga-api";
  var BRANCH = "main";
  var RAW_API = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/" + BRANCH + "/api";
  var KOMIK_TREE_API = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/git/trees/" + BRANCH + ":api/komik";
  var RAW_ROOT = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/" + BRANCH + "/";
  var TREE_API = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/git/trees/" + BRANCH + "?recursive=1";

  function encodeRelPath(rel) {
    return rel.split("/").map(function (seg) {
      try { return encodeURIComponent(decodeURIComponent(seg)); }
      catch (e) { return encodeURIComponent(seg); }
    }).join("/");
  }

  function mapRepoUrl(url) {
    if (!url || typeof url !== "string") return url;
    var clean = url;
    if (clean.indexOf(BASE + "/repo-api/") === 0) {
      clean = "/repo-api/" + clean.slice((BASE + "/repo-api/").length);
    }
    if (clean.indexOf("/repo-api/") === 0) {
      var rel = clean.slice("/repo-api/".length).split("?")[0];
      return RAW_API + "/" + encodeRelPath(rel);
    }
    if (clean.indexOf("/shngm-img/") === 0) return "";
    return url;
  }

  // 1. Jaga subpath /Fahmzy-manga saat pushState / replaceState
  var origPush = history.pushState.bind(history);
  var origReplace = history.replaceState.bind(history);
  function normalizeHistoryUrl(u) {
    if (BASE && typeof u === "string" && u.indexOf("/") === 0 && u.indexOf(BASE) !== 0) {
      return BASE + u;
    }
    return u;
  }
  history.pushState = function (st, title, u) {
    return origPush(st, title, normalizeHistoryUrl(u));
  };
  history.replaceState = function (st, title, u) {
    return origReplace(st, title, normalizeHistoryUrl(u));
  };

  // 2. Rewrite otomatis semua <img src> & background-image ke raw.githubusercontent.com
  function fixElementMedia(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === "IMG") {
      var src = el.getAttribute("src");
      if (src) {
        var mapped = mapRepoUrl(src);
        if (mapped !== src) el.setAttribute("src", mapped);
      }
    }
    var st = el.getAttribute && el.getAttribute("style");
    if (st && st.indexOf("/repo-api/") !== -1) {
      el.setAttribute("style", st.replace(/(\/Fahmzy-manga)?\/repo-api\/[^"')]+/g, function (m) {
        return mapRepoUrl(m);
      }));
    }
  }

  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === "attributes" && m.target) {
        fixElementMedia(m.target);
      } else if (m.addedNodes) {
        for (var j = 0; j < m.addedNodes.length; j++) {
          var node = m.addedNodes[j];
          if (node.nodeType === 1) {
            fixElementMedia(node);
            var imgs = node.querySelectorAll ? node.querySelectorAll("img,[style*='/repo-api/']") : [];
            for (var k = 0; k < imgs.length; k++) fixElementMedia(imgs[k]);
          }
        }
      }
    }
  });
  if (document.documentElement) {
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "style"] });
  }

  // 3. Bangun index.json langsung dari GitHub Tree jika index.json statis kosong/gagal
  var cachedIndexPromise = null;
  var origFetch = window.fetch.bind(window);

  function cleanCatalogItems(arr) {
      var seen = {};
      return (Array.isArray(arr) ? arr : []).filter(function (it) {
        if (!it || !it.title || !it.folder) return false;
        var t = String(it.folder || "").trim();
        if (!t || /^ranking$/i.test(t)) return false;
        var key = t.toLowerCase();
        var tKey = String(it.title || "").trim().toLowerCase();
        if (seen[key] || (tKey && seen[tKey])) return false;
        seen[key] = true;
        if (tKey) seen[tKey] = true;
        return true;
      });
    }


  function trimEdgePages(arr) {
    var list = Array.isArray(arr) ? arr.slice().filter(Boolean) : [];
    if (list.length > 2) return list.slice(1, -1);
    return list;
  }

  function normalizeChapterPages(rawPages, folderName, chapFolder, fallbackList) {
    var rawArr = Array.isArray(rawPages) ? rawPages.slice() : [];
    var trimmedRaw = trimEdgePages(rawArr);
    var fldEnc = encodeRelPath(String(folderName || ""));
    var cpEnc = encodeURIComponent(String(chapFolder || "cp1"));
    var mapped = trimmedRaw.map(function (item) {
      var s = String(item == null ? "" : item).trim();
      if (!s) return "";
      if (/^(https?:)?\/\//i.test(s) || s.indexOf("/") === 0 || s.indexOf("data:") === 0) {
        return mapRepoUrl(s);
      }
      if (fldEnc) {
        return RAW_API + "/komik/" + fldEnc + "/Chapter/" + cpEnc + "/" + encodeURIComponent(s);
      }
      return "";
    }).filter(Boolean);
    if (mapped.length) return mapped;
    return trimEdgePages(fallbackList || []);
  }

  function fetchJsonSafe(url) {
    return fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function loadMangaInfoJson(folderName, titleFallback, bucketHint) {
    var fld = String(folderName || titleFallback || "").trim();
    if (!fld) return Promise.resolve(null);
    var hintLow = fld.toLowerCase();
    var fbMap = window.__fzFolderBucket || {};
    var dynBk = Array.isArray(window.__fzBuckets) ? window.__fzBuckets : [];
    var rawBk = [bucketHint, fbMap[hintLow], fbMap[fld]].concat(dynBk, ["komik", "Komik1", "komik2", "komik3", "komik4"]);
    var buckets = [], seenBk = {};
    for (var i = 0; i < rawBk.length; i++) {
      var b = String(rawBk[i] || "").trim();
      if (b && !seenBk[b]) { seenBk[b] = 1; buckets.push(b); }
    }
    var kDirs = ["kode", "Kode"];
    var cands = [];
    for (var bi = 0; bi < buckets.length; bi++) {
      for (var ki = 0; ki < kDirs.length; ki++) {
        cands.push({ b: buckets[bi], url: RAW_API + "/" + encodeURIComponent(buckets[bi]) + "/" + encodeRelPath(fld) + "/" + kDirs[ki] + "/info.json" });
      }
    }
    var idx = 0;
    function nextCand() {
      if (idx >= cands.length) return Promise.resolve(null);
      var c = cands[idx++];
      return fetchJsonSafe(c.url).then(function (data) {
        if (data && typeof data === "object") {
          if (!data.bucket) data.bucket = c.b;
          if (!data.base) data.base = c.b;
          return data;
        }
        return nextCand();
      });
    }
    return nextCand();
  }

  var CDN_BASE = "https://storage.shngm.id";

  function resolveCoverFromIdOrField(data) {
    var rawCov = String((data && (data.cover_image_url || data.cover_portrait_url || data.cover_url || data.thumbnail || data.cover)) || "").trim();
    if (/^https?:\/\//i.test(rawCov)) return rawCov;
    if (rawCov && rawCov.indexOf("api/") === 0) {
      return "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/" + encodeRelPath(rawCov.slice(4));
    }
    return "";
  }

  function resolveInfoPageUrl(item, chapterId) {
    var s = String(item == null ? "" : (typeof item === "object" ? (item.url || item.image || item.src || item.page_url || item.file || item.filename || item.page_id || item.id) : item)).trim();
    if (!s) return "";
    if (/^(https?:)?\/\//i.test(s) || s.indexOf("data:") === 0) return s;
    var cleanFile = s.replace(/^\/+/, "");
    var cid = String(chapterId || "").trim();
    if (cid && /^[0-9a-f-]{16,}$/i.test(cid)) {
      return CDN_BASE + "/chapter/manga/" + encodeURIComponent(cid) + "/" + encodeURIComponent(cleanFile);
    }
    return cleanFile;
  }

  function hydrateSeriesFromInfo(fld, infoData) {
    var data = (infoData && typeof infoData === "object") ? infoData : {};
    var realFolder = String(data.folder || fld).trim();
    var slug = realFolder.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    var coverUrl = resolveCoverFromIdOrField(data);

    var chapters = (Array.isArray(data.chapters) ? data.chapters : []).map(function (c, idx) {
      var num = c.chapter_number != null ? c.chapter_number : (idx + 1);
      var cid = String(c.chapter_id || c.id || ("cp" + num)).trim();
      var rawPages = Array.isArray(c.pages) ? c.pages : (Array.isArray(c.images) ? c.images : []);
      var pages = rawPages.map(function (p) {
        return resolveInfoPageUrl(p, cid);
      }).filter(Boolean);

      return Object.assign({}, c, {
        id: cid,
        chapter_id: cid,
        chapter_number: num,
        ch: num,
        num: num,
        number: num,
        label: c.label || ("Chapter " + num),
        title: c.label || ("Chapter " + num),
        folder: c.folder || "",
        total_pages: pages.length || Number(c.total_pages || 0),
        pages: pages,
        images: pages
      });
    });

    var title = String(data.title || data.judul || realFolder.replace(/[-_]+/g, " ")).trim();
    var seriesId = String(data.manga_id || slug).trim();
    return Object.assign({}, data, {
      id: seriesId,
      manga_id: seriesId,
      uuid: seriesId,
      slug: slug,
      title: title,
      folder: realFolder,
      country_id: data.country_id || "KR",
      kind: data.kind || (data.country_id === "CN" ? "Manhua" : (data.country_id === "JP" ? "Manga" : "Manhwa")),
      status: data.status || "Ongoing",
      rating: String(data.rating || "8.7"),
      synopsis: data.description || data.synopsis || "",
      description: data.description || data.synopsis || "",
      cover: coverUrl,
      total_chapters: Number(data.total_chapters || chapters.length),
      chapters: chapters
    });
  }

  function buildIndexFromGitHub() {
    if (cachedIndexPromise) return cachedIndexPromise;
    cachedIndexPromise = (async function () {
      var folderSet = {};
      var folderBucket = {};
      // Daftar folder komik diambil dari tree api/komik (tidak rekursif). Tree rekursif seluruh repo
      // dipotong GitHub (truncated) saat repo besar, sehingga komik baru tidak terbaca.
      try {
        var buckets = (window.__fzBuckets && window.__fzBuckets.length) ? window.__fzBuckets.slice() : ["komik", "Komik1", "komik2", "komik3", "komik4"];
        try {
          var __apiDirRes = await origFetch("https://api.github.com/repos/FAHMZY-MANGA/fahmzy-manga-api/contents/api?ref=main");
          if (__apiDirRes.ok) {
            var __apiDir = await __apiDirRes.json();
            if (Array.isArray(__apiDir)) {
              var __dyn = __apiDir.filter(function (e) { return e && e.type === "dir" && /^komik\d*$/i.test(e.name); }).map(function (e) { return e.name; });
              if (__dyn.length) buckets = __dyn;
            }
          }
        } catch (_) {}
        var treeBase = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/git/trees/" + BRANCH + ":api/";
        var resList = await Promise.all(buckets.map(function (b) {
          return origFetch(treeBase + b, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
        }));
        for (var bi = 0; bi < resList.length; bi++) {
          var tree = (resList[bi] && resList[bi].tree) || [];
          for (var i = 0; i < tree.length; i++) {
            var ent = tree[i];
            if (ent && ent.type === "tree" && ent.path && !/^ranking$/i.test(ent.path)) { folderSet[ent.path] = true; folderBucket[ent.path] = buckets[bi]; }
          }
        }
      } catch (e) {}
      // Jalur cepat: pakai api/index.json (statis) sebagai dasar, lalu tambahkan HANYA komik yang
      // ada di folder api/komik tetapi belum tercatat di index (komik baru).
      var liveCount = Object.keys(folderSet).length;
      if (true) { // selalu prioritaskan api/index.json agar tidak jatuh ke scan folder/rate-limit
        try {
          var rIdx = await origFetch(RAW_API + "/index.json?_t=" + Date.now());
          if (rIdx.ok) {
            var idxData = await rIdx.json();
            var baseList = Array.isArray(idxData) ? idxData : ([idxData.items, idxData.komik, idxData.series, idxData.data].filter(Array.isArray).sort(function (a, b) { return b.length - a.length; })[0] || []);
            if (Array.isArray(baseList) && baseList.length) {
              var known = {};
              baseList.forEach(function (it) {
                [it && it.folder, it && it.title].forEach(function (v) { if (v) known[String(v).trim().toLowerCase()] = true; });
              });
              var missing = []; // hanya pakai index.json
              var added = new Array(missing.length), mi = 0;
              var mWorker = async function () {
                while (mi < missing.length) {
                  var q = mi++;
                  try {
                    var _bName = folderBucket[missing[q]] || "komik";
                      var _bk = RAW_API + "/" + _bName + "/" + encodeRelPath(missing[q]);
                      var mr = await origFetch(_bk + "/kode/info.json");
                      if (!mr.ok) mr = await origFetch(_bk + "/Kode/info.json");
                      if (mr.ok) {
                        var _it = hydrateSeriesFromInfo(missing[q], await mr.json());
                        if (_it) {
                          _it.bucket = _bName;
                          if (!_it.cover) _it.cover = _bk + "/Label/cover.jpg";
                          else if (/\/api\/(komik|Komik1|komik2|komik3|komik4)\//i.test(String(_it.cover))) _it.cover = String(_it.cover).replace(/\/api\/(komik|Komik1|komik2|komik3|komik4)\//i, "/api/" + _bName + "/");
                          else if (String(_it.cover).indexOf("http") !== 0) _it.cover = _bk + "/" + String(_it.cover).replace(/^\/+/, "");
                        }
                        added[q] = _it;
                      }
                  } catch (e) {}
                }
              };
              await Promise.all(Array.from({ length: 16 }, mWorker));
              var extra = cleanCatalogItems(added.filter(function (it) { return it && it.title; }));
              var fzDec = function (s) {
                return String(s || "").replace(/&(#x?[0-9a-f]+|quot|amp|lt|gt|apos);/gi, function (m, e) {
                  e = String(e).toLowerCase();
                  if (e === "quot") return '"'; if (e === "amp") return "&"; if (e === "lt") return "<";
                  if (e === "gt") return ">"; if (e === "apos") return "'";
                  if (e[0] === "#") { var c = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isNaN(c) ? m : String.fromCharCode(c); }
                  return m;
                });
              };
              var mergedRaw = cleanCatalogItems(baseList.concat(extra));
              var seenMap = {}, merged = [];
              mergedRaw.forEach(function (it) {
                if (!it) return;
                if (it.title) it.title = fzDec(it.title).replace(/\s+/g, " ").trim();
                var k = fzDec(it.folder || it.title || "").replace(/\s+/g, " ").trim().toLowerCase();
                if (!k) return;
                if (seenMap[k]) {
                  var prev = seenMap[k];
                  var pc = (prev.chapters && prev.chapters.length) || prev.total_chapters || 0;
                  var cc = (it.chapters && it.chapters.length) || it.total_chapters || 0;
                  if (cc > pc) { var idx = merged.indexOf(prev); if (idx >= 0) merged[idx] = it; seenMap[k] = it; }
                  return;
                }
                seenMap[k] = it; merged.push(it);
              });
              return { ok: true, items: merged, komik: merged, live_total: liveCount, added_new: extra.length };
            }
          }
        } catch (e) {}
      }

      if (Object.keys(folderSet).length === 0) {
        try {
          var rCdn = await origFetch("https://data.jsdelivr.com/v1/packages/gh/" + REPO_OWNER + "/" + REPO_NAME + "@" + BRANCH + "?structure=flat&limit=1", { cache: "no-store" });
          void rCdn;
        } catch (e) {}
      }

      if (Object.keys(folderSet).length === 0) {
        try {
          var rLoc = await origFetch(BASE + "/fahmzy_local_catalog.json?v=gh86", { cache: "no-store" });
          if (rLoc.ok) {
            var locJson = await rLoc.json();
            var locArr = Array.isArray(locJson) ? locJson : (Array.isArray(locJson && locJson.items) ? locJson.items : []);
            locArr.forEach(function (it) {
              var f = String((it && (it.folder || it.title)) || "").trim();
              if (f && !/^ranking$/i.test(f)) folderSet[f] = true;
            });
          }
        } catch (e) {}
      }

      var folders = Object.keys(folderSet).sort();
      var items = new Array(folders.length), nextIdx = 0;
      async function infoWorker() {
        while (nextIdx < folders.length) {
          var k = nextIdx++, fld = folders[k];
          try {
            var _bName2 = folderBucket[fld] || "komik";
            var _bk2 = RAW_API + "/" + encodeURIComponent(_bName2) + "/" + encodeRelPath(fld);
            var ir = await origFetch(_bk2 + "/kode/info.json");
            if (!ir.ok) ir = await origFetch(_bk2 + "/Kode/info.json");
            if (ir.ok) { var _it2 = hydrateSeriesFromInfo(fld, await ir.json()); if (_it2 && !_it2.bucket) _it2.bucket = _bName2; items[k] = _it2; }
          } catch (e) {}
        }
      }
      await Promise.all(Array.from({ length: 24 }, infoWorker));

      var validItems = items.filter(function (it) {
        return it && it.title && !/^ranking$/i.test(it.folder || it.title);
      });
      return { ok: true, items: cleanCatalogItems(validItems) };
    })();
    return cachedIndexPromise;
  }

  // 4. Intercept fetch untuk API data, border, leaderboard, dan akun lokal GitHub Pages
  function jsonResponse(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { "Content-Type": "application/json" }
    }));
  }

  var ACC_KEY = "fz_gh_accounts";
  function readJson(store, key, def) { try { return JSON.parse(store.getItem(key) || "null") || def; } catch (e) { return def; } }
  function accounts() {
    var all = readJson(localStorage, ACC_KEY, {});
    var cur = readJson(localStorage, "fz_gh_user", null); // akun lama sebelum ada daftar akun
    var em = cur && String(cur.email || "").toLowerCase();
    if (em && !all[em]) all[em] = { user: cur };
    return all;
  }
  function saveAccount(user, pw) {
    var all = accounts(), em = String(user.email || "").toLowerCase();
    if (!em) return;
    all[em] = Object.assign({}, all[em], { user: user }, pw || {});
    localStorage.setItem(ACC_KEY, JSON.stringify(all));
  }
  async function hashPw(pass, salt) {
    salt = salt || Array.from(crypto.getRandomValues(new Uint8Array(16))).join("-");
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pass));
    return { salt: salt, hash: Array.from(new Uint8Array(buf)).join("-") };
  }


  /* Pembungkus API Shinigami: coba ulang saat 5xx/jaringan, host cadangan (shngm.io <-> shinigami.io),
     dan simpan hasil terakhir (localStorage) supaya chapter yang pernah dibuka tetap terbaca saat server sumber down. */
  window.__fzRawFetch = origFetch;
  window.__fzShiniDown = false;
  window.__fzShiniFetch = function (base, path) {
    var KEY = "fz_shini_", IDX = "fz_shini_idx", MAX = 40;
    var bases = [base];
    if (/api\.shngm\.io/.test(base)) bases = ["https://api.shinigami.io/v1", "https://api-dev.shinigami.io/v1"];
    else if (/api\.shinigami\.io/.test(base)) bases = [base, "https://api-dev.shinigami.io/v1"];
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    function cacheGet() { try { var v = localStorage.getItem(KEY + path); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    function cachePut(d) {
      try {
        var idx = JSON.parse(localStorage.getItem(IDX) || "[]").filter(function (x) { return x !== path; });
        idx.push(path);
        while (idx.length > MAX) { try { localStorage.removeItem(KEY + idx.shift()); } catch (e) {} }
        localStorage.setItem(KEY + path, JSON.stringify(d));
        localStorage.setItem(IDX, JSON.stringify(idx));
      } catch (e) {}
    }
    async function run() {
      var lastErr = new Error("gagal");
      for (var attempt = 0; attempt < 3; attempt++) {
        for (var i = 0; i < bases.length; i++) {
          try {
            var r = await origFetch(bases[i] + path);
            if (!r.ok) { var er = new Error("HTTP " + r.status); er.status = r.status; throw er; }
            var d = await r.json();
            window.__fzShiniDown = false;
            cachePut(d);
            return d;
          } catch (e) {
            lastErr = e;
            if (e && e.status && e.status < 500 && e.status !== 429) throw e;
          }
        }
        await wait(700 * (attempt + 1));
      }
      var c = cacheGet();
      if (c) return c;
      window.__fzShiniDown = true;
      throw lastErr;
    }
    return run().then(function (d) { return { ok: true, status: 200, json: function () { return Promise.resolve(d); } }; });
  };

  var SB_CFG = (window.FAHMZY_AUTH_CONFIG || {}).supabase || {};
  function sbEnabled() { return Boolean(SB_CFG.url && SB_CFG.anonKey); }
  async function sbRequest(subpath, opts) {
    if (!sbEnabled()) return null;
    opts = opts || {};
    var headers = Object.assign({
      "apikey": SB_CFG.anonKey,
      "Authorization": "Bearer " + SB_CFG.anonKey,
      "Content-Type": "application/json"
    }, opts.headers || {});
    try {
      var res = await origFetch(SB_CFG.url.replace(/\/+$/, "") + "/rest/v1/" + subpath, Object.assign({}, opts, { headers: headers }));
      var txt = await res.text();
      if (!res.ok) {
        var errMsg = "HTTP " + res.status;
        try {
          var errJson = JSON.parse(txt || "{}");
          errMsg = errJson.message || errJson.error || errJson.hint || errMsg;
        } catch (_) {}
        console.warn("Supabase RPC error:", subpath, res.status, txt);
        return { ok: false, error: errMsg, status: res.status, _sbErr: true };
      }
      return txt ? JSON.parse(txt) : [];
    } catch (e) {
      console.warn("Supabase unreachable:", subpath, e);
      return { ok: false, error: "Tidak bisa terhubung ke server akun. Coba lagi.", _sbNetwork: true };
    }
  }
  async function sbPass(pass) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fahmzy:" + pass));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  function sbFindUser(ident, secret) {
    return sbRequest("rpc/fahmzy_login", { method: "POST", body: JSON.stringify({ p_ident: ident, p_pass: secret }) });
  }
  function sbUpsertUser(user, secret) {
    return sbRequest("rpc/fahmzy_register", { method: "POST", body: JSON.stringify({ p_email: user.email, p_username: user.username, p_pass: secret }) });
  }

  window.fetch = async function (input, init) {
    var rawUrl = typeof input === "string" ? input : (input && input.url ? input.url : "");
    var pathOnly = rawUrl.replace(/^https?:\/\/[^\/]+/, "").split("?")[0];
    if (pathOnly.indexOf(BASE + "/") === 0) pathOnly = pathOnly.slice(BASE.length);

    if (pathOnly === "/repo-api/index.json" || pathOnly === "/api/komik" || pathOnly === "/index.json") {
      var idx = await buildIndexFromGitHub();
      try {
        var _ka = Array.isArray(idx) ? idx : ((idx && (idx.items || idx.data)) || []);
        window.__fzFolderKDir = window.__fzFolderKDir || {};
        for (var _ki = 0; _ki < _ka.length; _ki++) {
          var _itk = _ka[_ki];
          if (_itk && _itk.kode_dir) {
            var _fkk = String(_itk.folder || _itk.title || "").trim().toLowerCase();
            if (_fkk) window.__fzFolderKDir[_fkk] = _itk.kode_dir;
          }
        }
      } catch (_ek) {}
      return jsonResponse(idx);
    }

    if (pathOnly.indexOf("/repo-api/") === 0 && !/^\/repo-api\/komik\d*\/[^/]+\/kode\/[^/]+\.json$/i.test(pathOnly)) {
      return origFetch(mapRepoUrl(pathOnly), init);
    }

    if (pathOnly.indexOf("/api/border/") === 0) {
      var bRel = pathOnly.slice("/api/border/".length);
      return origFetch(RAW_API + "/border/" + encodeRelPath(bRel), init);
    }

    // Sistem Akun, OTP Wajib Verifikasi Kode, Anti-Spam & Google Login
    var userKey = "fz_gh_user";
    var otpStateKey = "fz_gh_otp_pending";
    if (pathOnly === "/auth/me") {
      if (window.FZAuth && window.FZAuth.user()) {
        return jsonResponse({ ok: true, user: window.FZAuth.user() });
      }
      return jsonResponse({ ok: false, user: null });
    }
    if (pathOnly === "/auth/otp-send" && window.FZAuth) {
      var suBody = {};
      try { suBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      if (suBody.purpose === "reset") {
        var resetMail = String(suBody.email || "").trim().toLowerCase();
        if (!resetMail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetMail)) {
          return jsonResponse({ ok: false, error: "Masukkan alamat email yang valid." }, 400);
        }
        var reset = await window.FZAuth.resetPassword(resetMail, suBody.captchaToken || suBody.cf_turnstile_response || "");
        if (!reset || !reset.ok) return jsonResponse({ ok: false, error: (reset && reset.error) || "Email reset belum terkirim." }, 400);
        return jsonResponse({ ok: true, msg: "Cek email untuk tautan reset password." });
      }
      var suEmail = String(suBody.email || "").trim().toLowerCase();
      var suUser = String(suBody.username || "").trim();
      var suPass = String(suBody.password || "").trim();
      if (!suEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suEmail)) {
        return jsonResponse({ ok: false, error: "Masukkan alamat email yang valid." }, 400);
      }
      if (!suUser || suUser.length < 3) return jsonResponse({ ok: false, error: "Username minimal 3 karakter." }, 400);
      if (!suPass || suPass.length < 6) return jsonResponse({ ok: false, error: "Password minimal 6 karakter." }, 400);
      var made = await window.FZAuth.signUp(suEmail, suPass, suUser, suBody.captchaToken || suBody.cf_turnstile_response || "");
      if (!made || !made.ok) return jsonResponse({ ok: false, error: (made && made.error) || "Pendaftaran gagal." }, 400);
      if (made.user) {
        localStorage.setItem(userKey, JSON.stringify(made.user));
        return jsonResponse({ ok: true, user: made.user, msg: "Akun dibuat." });
      }
      return jsonResponse({ ok: true, confirm: true, msg: "Cek email untuk konfirmasi akun, lalu masuk." });
    }
    if (pathOnly === "/auth/otp-send") {
      var sBody = {};
      try { sBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var email = String(sBody.email || "").trim().toLowerCase();
      var uname = String(sBody.username || "").trim();
      var pass = String(sBody.password || "").trim();
      var cfToken = String(sBody.cf_turnstile_response || sBody.turnstileToken || "").trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ ok: false, error: "Masukkan alamat Gmail/email yang valid." }, 400);
      }
      var isReset = sBody.purpose === "reset";
      if (isReset && sbEnabled()) return jsonResponse({ ok: false, error: "Reset password belum tersedia untuk sementara." }, 400);
      if (isReset) {
        var acc = accounts()[email];
        if (!acc) return jsonResponse({ ok: false, error: "Email ini belum terdaftar di perangkat ini. Daftar dulu ya." }, 404);
        uname = acc.user.username || acc.user.name || email.split("@")[0];
      }
      if (!isReset && (!uname || uname.length < 3)) {
        return jsonResponse({ ok: false, error: "Username minimal 3 karakter." }, 400);
      }
      if (!isReset && (!pass || pass.length < 6)) {
        return jsonResponse({ ok: false, error: "Password minimal 6 karakter." }, 400);
      }
      var hasTsKey = Boolean(((window.FAHMZY_AUTH_CONFIG || {}).turnstileSiteKey || "").trim());
      if (hasTsKey && !cfToken) {
        return jsonResponse({ ok: false, error: "Centang verifikasi keamanan Cloudflare terlebih dahulu." }, 400);
      }
      var prevOtp = null;
      try { prevOtp = JSON.parse(localStorage.getItem(otpStateKey) || "null"); } catch (e) {}
      var now = Date.now();
      if (prevOtp && prevOtp.email === email && (now - prevOtp.sentAt) < 60000) {
        var sisa = Math.ceil((60000 - (now - prevOtp.sentAt)) / 1000);
        return jsonResponse({ ok: false, error: "Tunggu " + sisa + " detik sebelum kirim ulang kode OTP." }, 429);
      }
      var code6 = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      var pending = JSON.stringify({
        purpose: isReset ? "reset" : "register",
        email: email, username: uname, pw: isReset ? null : await hashPw(pass), srv: isReset ? null : await sbPass(pass),
        code: code6, sentAt: now, expiresAt: now + 300000, tries: 0
      });
      var mail = (window.FAHMZY_AUTH_CONFIG || {}).emailjs || {};
      if (mail.serviceId && mail.templateId && mail.publicKey) {
        var quotes = [
          "Satu chapter hari ini, satu semangat baru besok. Tetap jaga waktu istirahat ya.",
          "Seperti tokoh utama favoritmu, kamu juga boleh gagal lalu bangkit lagi.",
          "Hargai karya orang lain, dan jangan ragu mulai membuat karyamu sendiri.",
          "Komunitas yang baik dimulai dari satu komentar yang sopan."
        ];
        try {
          var res = await origFetch("https://api.emailjs.com/api/v1.0/email/send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              service_id: mail.serviceId, template_id: mail.templateId, user_id: mail.publicKey,
              template_params: { subject: code6 + " adalah kode verifikasi FAHMZY MANGA", to_email: email, username: uname, otp_code: code6, pesan: quotes[Math.floor(Math.random() * quotes.length)] }
            })
          });
          if (!res.ok) {
            console.warn("EmailJS", res.status, await res.text());
            return jsonResponse({ ok: false, error: "Email gagal dikirim (kode " + res.status + "). Coba lagi nanti." }, 502);
          }
        } catch (e) {
          return jsonResponse({ ok: false, error: "Tidak bisa menghubungi server email. Cek internet kamu." }, 502);
        }
        localStorage.setItem(otpStateKey, pending);
        return jsonResponse({ ok: true, msg: "Kode OTP terkirim ke " + email + ". Cek kotak masuk atau spam." });
      }
      localStorage.setItem(otpStateKey, pending);
      return jsonResponse({
        ok: true,
        msg: "Mode uji: pengiriman email belum tersambung. Kode kamu: " + code6 + " (berlaku 5 menit)."
      });
    }
    if (pathOnly === "/auth/otp-verify") {
      var vBody = {};
      try { vBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var vEmail = String(vBody.email || "").trim().toLowerCase();
      var vCode = String(vBody.code || "").trim();
      if (!vCode || !/^\d{6}$/.test(vCode)) {
        return jsonResponse({ ok: false, error: "Masukkan 6 digit kode OTP sebelum verifikasi." }, 400);
      }
      var pend = null;
      try { pend = JSON.parse(localStorage.getItem(otpStateKey) || "null"); } catch (e) {}
      if (!pend || pend.email !== vEmail) {
        return jsonResponse({ ok: false, error: "Klik Kirim Kode OTP terlebih dahulu." }, 400);
      }
      var wantReset = vBody.purpose === "reset";
      if ((pend.purpose === "reset") !== wantReset) {
        return jsonResponse({ ok: false, error: "Kode ini untuk keperluan lain. Minta kode baru." }, 400);
      }
      var newPass = String(vBody.password || "").trim();
      if (wantReset && newPass.length < 6) {
        return jsonResponse({ ok: false, error: "Password baru minimal 6 karakter." }, 400);
      }
      if (Date.now() > pend.expiresAt) {
        localStorage.removeItem(otpStateKey);
        return jsonResponse({ ok: false, error: "Kode OTP kedaluwarsa. Minta kode baru." }, 400);
      }
      if ((pend.tries || 0) >= 5) {
        localStorage.removeItem(otpStateKey);
        return jsonResponse({ ok: false, error: "Terlalu banyak percobaan salah. Minta kode OTP baru." }, 429);
      }
      if (vCode !== pend.code) {
        pend.tries = (pend.tries || 0) + 1;
        localStorage.setItem(otpStateKey, JSON.stringify(pend));
        return jsonResponse({ ok: false, error: "Kode OTP salah! Sisa percobaan: " + (5 - pend.tries) + "x." }, 400);
      }
      if (wantReset) {
        var found = accounts()[vEmail];
        if (!found) return jsonResponse({ ok: false, error: "Akun tidak ditemukan." }, 404);
        localStorage.removeItem(otpStateKey);
        saveAccount(found.user, await hashPw(newPass));
        localStorage.setItem(userKey, JSON.stringify(found.user));
        return jsonResponse({ ok: true, user: found.user });
      }
      var usrNew = {
        id: "gh-" + Date.now(), username: pend.username, name: pend.username,
        email: pend.email, role: "Member", avatar: "", border: "", verified: true
      };
      if (sbEnabled() && pend.srv) {
        var made = await sbUpsertUser(usrNew, pend.srv);
        if (!made || made._sbNetwork) {
          console.warn("Supabase down, fallback simpan akun lokal di perangkat.");
        } else if (!made.ok) {
          return jsonResponse({ ok: false, error: made.error || "Gagal menyimpan akun ke database." }, made.status || 409);
        } else {
          usrNew = made.user;
        }
      }
      localStorage.removeItem(otpStateKey);
      saveAccount(usrNew, pend.pw);
      localStorage.setItem(userKey, JSON.stringify(usrNew));
      return jsonResponse({ ok: true, user: usrNew });
    }
    if (pathOnly === "/auth/google" && window.FZAuth) {
      var gAuthBody = {};
      try { gAuthBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var gTok = String(gAuthBody.credential || "").trim();
      if (!gTok) return jsonResponse({ ok: false, error: "Login Google gagal dibaca. Coba lagi." }, 400);
      var gAuth = await window.FZAuth.signInGoogle(gTok);
      if (!gAuth || !gAuth.ok) return jsonResponse({ ok: false, error: (gAuth && gAuth.error) || "Login Google ditolak." }, 401);
      localStorage.setItem(userKey, JSON.stringify(gAuth.user));
      return jsonResponse({ ok: true, user: gAuth.user });
    }
    if (pathOnly === "/auth/google") {
      var gBody = {};
      try { gBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var gEmail = String(gBody.email || "").trim().toLowerCase();
      var gName = String(gBody.name || gEmail.split("@")[0] || "GoogleReader").trim();
      if (!gEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gEmail)) {
        return jsonResponse({ ok: false, error: "Masukkan email Google yang valid." }, 400);
      }
      var gUser = {
        id: "google-" + Date.now(),
        username: gName.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 18) || "Reader",
        name: gName, email: gEmail, avatar: String(gBody.picture || gBody.avatar || ""),
        role: "Member", provider: "google", verified: true
      };
      var known = accounts()[gEmail];
      if (known) gUser = known.user;
      saveAccount(gUser);
      localStorage.setItem(userKey, JSON.stringify(gUser));
      return jsonResponse({ ok: true, user: gUser });
    }
    if (pathOnly === "/auth/login" || pathOnly === "/auth/profile-save") {
      var body = {};
      try { body = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var prev = null;
      try { prev = JSON.parse(localStorage.getItem(userKey) || "null"); } catch (e) {}
      if (pathOnly === "/auth/login") {
        var ident = String(body.ident || "").trim().toLowerCase();
        var pw = String(body.password || "").trim();
        if (!ident || !pw) return jsonResponse({ ok: false, error: "Email/username dan password wajib diisi." }, 400);
        if (window.FZAuth) {
          var signed = await window.FZAuth.signIn(ident, pw, body.captchaToken || body.cf_turnstile_response || "");
          if (!signed || !signed.ok) return jsonResponse({ ok: false, error: (signed && signed.error) || "Email atau password salah." }, 401);
          localStorage.setItem(userKey, JSON.stringify(signed.user));
          return jsonResponse({ ok: true, user: signed.user });
        }
        var secret = await sbPass(pw);
        var remote = sbEnabled() ? await sbFindUser(ident, secret) : null;
        if (remote && remote.ok) {
          var mine = (accounts()[remote.user.email] || {}).user;
          var full = Object.assign({}, mine || {}, { id: remote.user.id, email: remote.user.email, username: remote.user.username });
          if (!mine) full = remote.user;
          saveAccount(full, await hashPw(pw));
          localStorage.setItem(userKey, JSON.stringify(full));
          return jsonResponse({ ok: true, user: full });
        }
        var hit = Object.values(accounts()).find(function (x) {
          return String(x.user.email || "").toLowerCase() === ident || String(x.user.username || "").toLowerCase() === ident;
        });
        if (!hit) {
          var loginMiss = "Akun belum terdaftar. Daftar pakai OTP atau lanjut dengan Google.";
          if (remote && remote._sbNetwork) loginMiss = "Tidak bisa terhubung ke server akun. Coba lagi.";
          else if (remote && remote._sbErr) loginMiss = "Email atau password salah.";
          return jsonResponse({ ok: false, error: loginMiss }, remote && remote._sbNetwork ? 503 : 404);
        }
        if (!hit.hash) return jsonResponse({ ok: false, error: "Akun ini belum punya password. Ketuk Lupa password untuk membuatnya." }, 401);
        if ((await hashPw(pw, hit.salt)).hash !== hit.hash) return jsonResponse({ ok: false, error: "Password salah." }, 401);
        if (remote) {
          var moved = await sbUpsertUser(hit.user, secret);  // pindahkan akun lama ke server
          if (moved && !moved.ok) return jsonResponse({ ok: false, error: "Email/username atau password salah." }, 401);
        }
        localStorage.setItem(userKey, JSON.stringify(hit.user));
        return jsonResponse({ ok: true, user: hit.user });
      }
      var usr = Object.assign({ id: "gh-local-1", role: "Member" }, prev || {}, body);
      localStorage.setItem(userKey, JSON.stringify(usr));
      saveAccount(usr);
      return jsonResponse({ ok: true, user: usr });
    }
    if (pathOnly === "/auth/logout") {
      if (window.FZAuth) await window.FZAuth.signOut();
      localStorage.setItem(ACC_KEY, JSON.stringify(accounts()));
      localStorage.removeItem(userKey);
      localStorage.removeItem("fm_user");
      return jsonResponse({ ok: true });
    }
    if (pathOnly === "/api/leaderboard") {
      return jsonResponse({ ok: true, items: [] });
    }
    if (pathOnly.indexOf("/api/forum/posts") === 0) {
      var fKey = "fz_gh_forum";
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem(fKey) || "[]"); } catch (e) {}
      if (init && (init.method || "").toUpperCase() === "POST") {
        var nb = {};
        try { nb = JSON.parse(init.body || "{}"); } catch (e) {}
        posts.unshift({
          id: Date.now(),
          author: nb.author || "Reader",
          text: nb.text || nb.content || "",
          created_at: new Date().toISOString()
        });
        localStorage.setItem(fKey, JSON.stringify(posts));
        return jsonResponse({ ok: true, post: posts[0] });
      }
      return jsonResponse({ ok: true, posts: posts });
    }

    var __fzBuckets = ["komik", "Komik1", "komik2", "komik3", "komik4"];
    var __fzFolderBucket = Object.create(null);
    var __fzIdxBucketPromise = null;
    var __fzKDirs = ["kode", "Kode"];
    function __fzBucketOrder(a, b) {
      var ma = String(a).match(/^komik(\d*)$/i), mb = String(b).match(/^komik(\d*)$/i);
      var na = ma ? (ma[1] ? parseInt(ma[1], 10) : 0) : 999999;
      var nb = mb ? (mb[1] ? parseInt(mb[1], 10) : 0) : 999999;
      return na !== nb ? na - nb : String(a).localeCompare(String(b));
    }
    function __fzRegisterBucketsFromItems(items, extraBuckets) {
      var seen = Object.create(null);
      __fzBuckets.forEach(function (x) { if (x) seen[x] = 1; });
      (Array.isArray(extraBuckets) ? extraBuckets : []).forEach(function (bk) {
        bk = String(bk || "").trim();
        if (bk) seen[bk] = 1;
      });
      (Array.isArray(items) ? items : []).forEach(function (it) {
        if (!it) return;
        var bk = String(it.bucket || it.base || "").trim();
        if (bk) {
          seen[bk] = 1;
          [it.folder, it.title].forEach(function (k) {
            var key = String(k || "").trim().toLowerCase();
            if (key) __fzFolderBucket[key] = bk;
          });
        }
      });
      __fzBuckets = Object.keys(seen).sort(__fzBucketOrder);
      window.__fzBuckets = __fzBuckets;
      window.__fzFolderBucket = __fzFolderBucket;
    }
    function __fzEnsureBuckets() {
      if (__fzIdxBucketPromise) return __fzIdxBucketPromise;
      __fzIdxBucketPromise = origFetch(RAW_API + "/index.json?_t=" + Math.floor(Date.now() / 60000))
        .then(function (r) { return (r && r.ok) ? r.json() : null; })
        .then(function (j) {
          if (!j) { __fzIdxBucketPromise = null; return; }
          var arr = Array.isArray(j) ? j : (Array.isArray(j.items) ? j.items : []);
          window.__fzFolderKDir = window.__fzFolderKDir || Object.create(null);
          for (var _k2 = 0; _k2 < arr.length; _k2++) {
            var _i2 = arr[_k2];
            if (_i2 && _i2.kode_dir) {
              [_i2.folder, _i2.title].forEach(function (_fk) {
                var _f2 = String(_fk || "").trim().toLowerCase();
                if (_f2) window.__fzFolderKDir[_f2] = _i2.kode_dir;
              });
            }
          }
          __fzRegisterBucketsFromItems(arr, j.buckets);
        })
        .catch(function () { __fzIdxBucketPromise = null; });
      return __fzIdxBucketPromise;
    }
    window.__fzBuckets = __fzBuckets;
    window.__fzFolderBucket = __fzFolderBucket;
    window.__fzEnsureBuckets = __fzEnsureBuckets;

    async function __fzFetchWithTimeout(url, ms) {
      if (typeof AbortController === "undefined") {
        return await origFetch(url, { cache: "no-store" });
      }
      var ctrl = new AbortController();
      var tid = setTimeout(function () { ctrl.abort(); }, ms || 3500);
      try {
        return await origFetch(url, { cache: "no-store", signal: ctrl.signal });
      } finally {
        clearTimeout(tid);
      }
    }

    async function __fzFetchRepoMulti(fld, fileName) {
      await __fzEnsureBuckets();
      var encF = encodeRelPath(fld);
      var key = String(fld || "").trim().toLowerCase();
      var hint = __fzFolderBucket[key] || "";
      var order = [];
      if (hint) order.push(hint);
      __fzBuckets.forEach(function (bk) { if (order.indexOf(bk) === -1) order.push(bk); });
      var isPc = /^pages_cache\.json$/i.test(String(fileName || ""));
      var roots = isPc
        ? ["https://cache.fahmzymanga.my.id/api", RAW_API]
        : [RAW_API];
      for (var ri = 0; ri < roots.length; ri++) {
        for (var bi = 0; bi < order.length; bi++) {
          var bkEnc = encodeURIComponent(order[bi]);
          if (isPc) {
            try {
              var pr = await __fzFetchWithTimeout(roots[ri] + "/" + bkEnc + "/" + encF + "/pages_cache.json", 3500);
              if (pr && pr.ok) return pr;
            } catch (_) {}
          }
          var _kdHint = (window.__fzFolderKDir && window.__fzFolderKDir[key]) || "";
          var _kdOrd = _kdHint === "Kode" ? ["Kode", "kode"] : (_kdHint === "kode" ? ["kode", "Kode"] : __fzKDirs);
          for (var di = 0; di < _kdOrd.length; di++) {
            try {
              var rr = await __fzFetchWithTimeout(roots[ri] + "/" + bkEnc + "/" + encF + "/" + _kdOrd[di] + "/" + fileName, 3500);
              if (rr && rr.ok) return rr;
            } catch (_) {}
          }
        }
      }
      return null;
    }

        var mInfo = pathOnly.match(/^\/repo-api\/komik\d*\/([^/]+)\/kode\/info\.json$/i);
    if (mInfo) {
      var rawFld = decodeURIComponent(mInfo[1]);
      return __fzFetchRepoMulti(rawFld, "info.json")
        .then(async function (ir) {
          if (!ir) return jsonResponse({}, 404);
          var infoJson = await ir.json();
          return jsonResponse(hydrateSeriesFromInfo(rawFld, infoJson));
        })
        .catch(function () { return jsonResponse({}, 404); });
    }


    var mChap = pathOnly.match(/^\/repo-api\/komik\d*\/([^/]+)\/kode\/([^/]+)\.json$/i);
    if (mChap && !/^info$/i.test(mChap[2])) {
      var cFld = decodeURIComponent(mChap[1]);
      var cKey = decodeURIComponent(mChap[2]);
      var __fzPcLookup = async function () {
        if (/^pages_cache$/i.test(cKey)) return null;
        var fLow = cFld.toLowerCase();
        var kHint = String((window.__fzFolderKDir && window.__fzFolderKDir[fLow]) || "").trim();
        if (kHint === "kode" || kHint === "Kode") return null;
        var cBkM = pathOnly.match(/^\/repo-api\/([^/]+)\//i);
        var cBk = (window.__fzFolderBucket && window.__fzFolderBucket[fLow]) || (cBkM && cBkM[1]) || "";
        if (!cBk) return null;
        window.__fzPcMem = window.__fzPcMem || Object.create(null);
        window.__fzPcMiss = window.__fzPcMiss || Object.create(null);
        var memKey = cBk + "/" + cFld;
        if (window.__fzPcMiss[memKey]) return null;
        var pc = window.__fzPcMem[memKey];
        if (!pc) {
          var pcUrl = "https://raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/main/api/"
            + encodeURIComponent(cBk) + "/"
            + encodeURIComponent(cFld).replace(/'/g, "%27")
            + "/pages_cache.json";
          var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
          var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 2500) : null;
          try {
            var opts = { cache: "default" };
            if (ctrl) opts.signal = ctrl.signal;
            var rPc = await fetch(pcUrl, opts);
            if (!rPc || !rPc.ok) {
              window.__fzPcMiss[memKey] = true;
              return null;
            }
            pc = await rPc.json();
            if (!pc || typeof pc !== "object") {
              window.__fzPcMiss[memKey] = true;
              return null;
            }
            window.__fzPcMem[memKey] = pc;
          } catch (_) {
            return null;
          } finally {
            if (tid) clearTimeout(tid);
          }
        }
        var nRaw = cKey.replace(/^cp/i, "").replace(/_/g, ".");
        var isNum = /^\d+(?:\.\d+)?$/.test(nRaw);
        var nNum = isNum ? Number(nRaw) : NaN;
        var tryKeys = [cKey, nRaw];
        if (isNum) {
          tryKeys.push("Chapter " + nRaw, "Ch " + nRaw, "cp" + nRaw, "cp" + nRaw.replace(/\./g, "_"));
        }
        var arr = null;
        for (var ti = 0; ti < tryKeys.length; ti++) {
          var tk = tryKeys[ti];
          if (tk !== "" && Array.isArray(pc[tk]) && pc[tk].length) {
            arr = pc[tk];
            break;
          }
        }
        if (!arr && pc && Array.isArray(pc.chapters)) {
          var chHit = pc.chapters.find(function (item) {
            if (!item || typeof item !== "object") return false;
            var cv = item.chapter != null ? item.chapter : (item.no != null ? item.no : item.number);
            var cm = cv != null ? String(cv).match(/(\d+(?:\.\d+)?)/) : null;
            if (!isNaN(nNum) && cm && Number(cm[1]) === nNum) return true;
            return String(item.chapter_url || item.id || item.slug || "") === cKey;
          });
          if (chHit) {
            var ci = Array.isArray(chHit.images) ? chHit.images
              : (Array.isArray(chHit.pages) ? chHit.pages : []);
            if (ci.length) arr = ci;
          }
        }
        if (!arr && !isNaN(nNum)) {
          var mk = Object.keys(pc).find(function (k) {
            var m = String(k).match(/^(?:chapter|ch|chap|ep|episode|cp)?[-_\s]*(\d+(?:[._]\d+)?)(?:$|\s|[-_:])/i);
            return m && Number(m[1].replace("_", ".")) === nNum;
          });
          if (mk && Array.isArray(pc[mk]) && pc[mk].length) arr = pc[mk];
        }
        if (!arr || !arr.length) return null;
        var normPages = arr.map(function (u) {
          var val = (u && typeof u === "object") ? (u.url || u.src || u.image || u.file || u.filename || "") : u;
          return String(val || "").trim();
        }).filter(function (u) { return /^https?:\/\//i.test(u); });
        if (!normPages.length) return null;
        return jsonResponse({ ok: true, chapter_id: cKey, pages: normPages, images: normPages }, 200);
      };
      return __fzPcLookup().then(function (fastHit) {
        if (fastHit) return fastHit;
        return __fzFetchRepoMulti(cFld, encodeURIComponent(cKey) + ".json")
        .then(async function (cr) {
          if (cr && cr.ok) return cr;
          if (/^pages_cache$/i.test(cKey)) {
            var pr2 = await __fzFetchRepoMulti(cFld, "pages_cache.json");
            if (pr2 && pr2.ok) return pr2;
            return jsonResponse({}, 404);
          }
          var found = null;
          var cid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cKey) ? cKey : "";
          if (!cid) {
            var ir = await __fzFetchRepoMulti(cFld, "info.json");
            if (ir && ir.ok) {
              var info = await ir.json();
              var n = cKey.replace(/^cp/i, "").replace(/_/g, ".");
              found = (info.chapters || []).find(function (x) {
                var fol = String(x.folder_chapter || x.folder || x.id || "");
                var num = String(x.chapter_number != null ? x.chapter_number : (x.number != null ? x.number : (x.no != null ? x.no : "")));
                return fol === cKey || (n && (num === n || Number(num) === Number(n)));
              }) || null;
              cid = found && (found.chapter_id || found.id);
            }
          }
          var directPages = found && (Array.isArray(found.pages) && found.pages.length ? found.pages : (Array.isArray(found.images) ? found.images : []));
          if (directPages && directPages.length) {
            var normDirect = directPages.map(function (u) {
              var val = (u && typeof u === "object") ? (u.url || u.src || u.image || "") : u;
              return String(val || "").trim();
            }).filter(function (u) { return /^https?:\/\//i.test(u); });
            if (normDirect.length) {
              return jsonResponse({ ok: true, chapter_id: cid || cKey, pages: normDirect, images: normDirect }, 200);
            }
          }
          if (!cid) return jsonResponse({ ok: false, pages: [] }, 404);
          var sr;
          try { sr = await window.__fzShiniFetch("https://api.shinigami.io/v1", "/chapter/detail/" + encodeURIComponent(cid)); } catch (e) { return jsonResponse({ ok: false, pages: [], source_down: !!window.__fzShiniDown }, 404); }
          if (!sr || sr.ok === false) return jsonResponse({ ok: false, pages: [] }, 404);
          var sj = (typeof sr.json === "function") ? await sr.json() : sr;
          if (!sj || typeof sj !== "object") return jsonResponse({ ok: false, pages: [] }, 404);
          var d = (sj && sj.data) || {};
          var ch = d.chapter || {};
          var base = String(d.base_url || ch.base_url || "https://cdn.shinigami.gg").replace(/\/+$/, "");
          var pth = String(ch.path || "").replace(/^\/+|\/+$/g, "");
          var pages = (ch.data || ch.images || ch.pages || []).map(function (fn) {
            var s = String((fn && typeof fn === "object") ? (fn.url || fn.image || fn.src || fn.file || fn.filename || "") : (fn || "")).trim();
            if (!s) return "";
            var u = /^https?:\/\//i.test(s) ? s : (pth ? (base + "/" + pth + "/" + s.replace(/^\/+/, "")) : (base + "/" + s.replace(/^\/+/, "")));
            return /page-\d+-999-|page-0001-000-|\.gif(\?|$)/i.test(u) ? "" : u;
          }).filter(Boolean);
          return jsonResponse({ ok: true, chapter_id: cid, pages: pages, images: pages }, 200);
        })
        .catch(function () { return jsonResponse({ ok: false, pages: [] }, 404); });
      });
    }

    if (/^https?:\/\//i.test(rawUrl) &&
        rawUrl.indexOf("raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("api.github.com/repos/FAHMZY-MANGA/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("api.shngm.io") === -1 &&
        rawUrl.indexOf("api.shinigami.io") === -1 &&
        rawUrl.indexOf("shinigami.io") === -1 &&
        rawUrl.indexOf("shinigami.gg") === -1 &&
        rawUrl.indexOf("shngm.io") === -1 &&
        rawUrl.indexOf("shngm.id") === -1 &&
        rawUrl.indexOf(location.origin) !== 0) {
      return jsonResponse({ ok: false, items: [], data: [] }, 200);
    }

    return origFetch(input, init);
  };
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
    if (typeof window.__FAHMZY_DEDUP_ITEMS__ === 'function') items = window.__FAHMZY_DEDUP_ITEMS__(items);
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
        if (best.length) applyCatalogItems(best); try { window.dispatchEvent(new PopStateEvent('popstate')); } catch (_) {}
        return;
      }
      var u = catalogUrls[idx++];
      fetch(u, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          var arr = extractItems(d);
          if (arr.length > best.length) {
            best = arr;
            applyCatalogItems(best); try { window.dispatchEvent(new PopStateEvent('popstate')); } catch (_) {}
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

/* === APK Android External Browser Google OAuth via Supabase === */
(function () {
  var isApk = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) ||
              location.protocol === 'capacitor:' || location.protocol === 'file:';
  if (!isApk) return;

  var SUPA_URL = 'https://vffabxbtjaoveyrqsiio.supabase.co';
  var SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmZmFieGJ0amFvdmV5cnFzaWlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQ3OTIxNTksImV4cCI6MjA2MDM2ODE1OX0.xH6z8g4u3Y4P9n9o6hG3N7E9g7T_q7w-r8z9P1k8_a0';

  function parseParams(str) {
    var out = {};
    (str || '').replace(/^[#?]/, '').split('&').forEach(function (part) {
      if (!part) return;
      var kv = part.split('=');
      out[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    return out;
  }

  function finishApkLogin(user) {
    if (!user || !user.email) return;
    var meta = user.user_metadata || {};
    var userObj = {
      id: user.id,
      email: user.email,
      name: meta.full_name || meta.name || user.email.split('@')[0],
      avatar: meta.avatar_url || meta.picture || '',
      provider: 'google'
    };
    localStorage.setItem('fahmzy_user', JSON.stringify(userObj));
    localStorage.setItem('fz_current_user', JSON.stringify(userObj));
    if (typeof window.syncUserToSupabase === 'function') {
      window.syncUserToSupabase(userObj);
    }
    location.reload();
  }

  function handleDeepLink(url) {
    if (!url || url.indexOf('login-callback') === -1) return;
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser) {
      window.Capacitor.Plugins.Browser.close().catch(function () {});
    }
    var hashPart = url.split('#')[1] || '';
    var queryPart = (url.split('?')[1] || '').split('#')[0];
    var p = Object.assign({}, parseParams(queryPart), parseParams(hashPart));

    if (p.access_token) {
      fetch(SUPA_URL + '/auth/v1/user', {
        headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + p.access_token }
      })
      .then(function (r) { return r.json(); })
      .then(function (u) { finishApkLogin(u); })
      .catch(function () {});
    }
  }

  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener('appUrlOpen', function (data) {
      handleDeepLink(data && data.url);
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('button, a, div');
    if (!btn) return;
    var txt = (btn.textContent || '').trim();
    if (txt === 'Lanjutkan dengan Google' || btn.id === 'btnGoogleLogin' || btn.classList.contains('fz-google-btn')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var authUrl = SUPA_URL + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent('com.fahmzy.manga://login-callback');
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser) {
        window.Capacitor.Plugins.Browser.open({ url: authUrl });
      } else {
        window.open(authUrl, '_system');
      }
    }
  }, true);
})();

  /* __FZ_COVER_AUTORETRY__ */
  (function () {
    function buildCandidates(src) {
      var m = src.match(/^(https:\/\/raw\.githubusercontent\.com\/FAHMZY-MANGA\/fahmzy-manga-api\/[^/]+\/api\/)(komik|Komik1|komik2|komik3|komik4)(\/.+?)\/(Label|label)(\/cover\.(?:jpg|jpeg|png|webp))(\?.*)?$/i);
      if (!m) return [];
      var pre = m[1], curB = m[2], mid = m[3], curL = m[4], tail = m[5], qs = m[6] || "";
      var buckets = ["Komik1", "komik", "komik2", "komik3"];
      var labels = [curL, curL === "Label" ? "label" : "Label"];
      var out = [];
      for (var bi = 0; bi < buckets.length; bi++) {
        for (var li = 0; li < labels.length; li++) {
          var cand = pre + buckets[bi] + mid + "/" + labels[li] + tail + qs;
          if (cand !== src && out.indexOf(cand) === -1) out.push(cand);
        }
      }
      var pngTail = tail.replace(/\.(jpg|jpeg)$/i, ".png");
      if (pngTail !== tail) {
        out.push(pre + "Komik1" + mid + "/Label" + pngTail + qs);
        out.push(pre + "komik" + mid + "/Label" + pngTail + qs);
      }
      return out;
    }

    document.addEventListener("error", function (ev) {
      var img = ev && ev.target;
      if (!img || img.tagName !== "IMG") return;
      var src = img.getAttribute("src") || "";
      if (!src || src.indexOf("raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api/") === -1) return;
      if (!img.dataset.fzCovQueue) {
        var cands = buildCandidates(src);
        if (!cands.length) return;
        img.dataset.fzCovQueue = JSON.stringify(cands);
        img.dataset.fzCovIdx = "0";
      }
      var q = JSON.parse(img.dataset.fzCovQueue || "[]");
      var idx = parseInt(img.dataset.fzCovIdx || "0", 10);
      if (idx >= q.length) return;
      img.dataset.fzCovIdx = String(idx + 1);
      img.src = q[idx];
    }, true);
  })();
