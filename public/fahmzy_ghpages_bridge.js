/* === FAHMZY GITHUB PAGES FULL RUNTIME BRIDGE === */
(function () {
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (/catalog|series|manga_cache|shngm/i.test(k)) localStorage.removeItem(k);
    });
  } catch (e) {}

  if (window.__fzGhBridgeActive) return;
  window.__fzGhBridgeActive = true;

  var isGhPages = /\.github\.io$/i.test(location.hostname) || /^(127\.0\.0\.1|localhost)$/i.test(location.hostname) || location.pathname.indexOf("/Fahmzy-manga") === 0;
  if (!isGhPages) return;

  var BASE = (/^(127\.0\.0\.1|localhost)$/i.test(location.hostname) && location.pathname.indexOf("/Fahmzy-manga") !== 0) ? "" : "/Fahmzy-manga";
  var REPO_OWNER = "FAHMZY-MANGA";
  var REPO_NAME = "fahmzy-manga-api";
  var BRANCH = "main";
  var RAW_API = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/" + BRANCH + "/api";
  var KOMIK_TREE_API = "https://api.github.com/repos/" + REPO_OWNER + "/" + REPO_NAME + "/git/trees/" + BRANCH + ":api/komik";
<<<<<<< ours
  var RAW_ROOT = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/" + BRANCH + "/";
=======
>>>>>>> theirs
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

  var COVER_OK = /raw\.githubusercontent\.com\/(FAHMZY-MANGA|storefahmzy7-os)\/fahmzy-manga-api|^\/?api\/|shngm\.|shinigami\./i;

  function absCover(it) {
    var c = String((it && it.cover) || "");
    if (c && /^\/?api\//.test(c)) it.cover = RAW_ROOT + encodeRelPath(c.replace(/^\//, ""));
    else if (c && c.indexOf("raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api") !== -1) {
      it.cover = c.replace("/storefahmzy7-os/", "/" + REPO_OWNER + "/");
    }
    return it;
  }

  function cleanCatalogItems(arr) {
    var seen = {};
    return (Array.isArray(arr) ? arr : []).filter(function (it) {
      if (!it || !it.title) return false;
      var t = String(it.folder || it.title || "").trim();
      if (!t || /^ranking$/i.test(t)) return false;
      var cov = String(it.cover || "");
      if (cov && !COVER_OK.test(cov)) return false;
      if (!cov && !(it.chapters && it.chapters.length > 0) && !Number(it.total_chapters || 0)) return false;
      var k = t.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).map(absCover);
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

  function loadMangaInfoJson(folderName, titleFallback) {
    var fld = String(folderName || titleFallback || "").trim();
    if (!fld) return Promise.resolve(null);
    var url = RAW_API + "/komik/" + encodeRelPath(fld) + "/kode/info.json";
    return fetchJsonSafe(url).then(function (data) {
      if (!data || typeof data !== "object") return null;
      return data;
    });
  }

  var CDN_BASE = "https://storage.shngm.id";

  function resolveCoverFromIdOrField(data) {
    var rawCov = String((data && (data.cover_image_url || data.cover_portrait_url || data.cover_url || data.thumbnail || data.cover)) || "").trim();
    if (/^https?:\/\//i.test(rawCov)) return rawCov;
    if (rawCov && rawCov.indexOf("api/") === 0) {
      return RAW_ROOT + encodeRelPath(rawCov);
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

  // Penulisan chapter mengikuti chapter komiknya (54, 54.5, Extra, dst.), bukan urutan array.
  function fzChapNum(n) {
    if (typeof n === "number") return isFinite(n) ? n : 0;
    var t = String(n == null ? "" : n).trim().replace(",", ".");
    if (/^\d+(\.\d+)?$/.test(t)) return parseFloat(t);
    return t;
  }
  function fzChapLabel(c, num) {
    var raw = c && (c.label || c.title || c.name || c.chapter_title);
    raw = raw == null ? "" : String(raw).trim();
    if (!raw) return "Chapter " + num;
    if (/^\d+([.,]\d+)?$/.test(raw)) return "Chapter " + raw.replace(",", ".");
    return raw;
  }

  function hydrateSeriesFromInfo(fld, infoData) {
    var data = (infoData && typeof infoData === "object") ? infoData : {};
    var realFolder = String(data.folder || fld).trim();
    var slug = realFolder.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    var coverUrl = resolveCoverFromIdOrField(data);

    var chapters = (Array.isArray(data.chapters) ? data.chapters : []).map(function (c, idx) {
      var num = c.chapter_number != null ? c.chapter_number : (c.number != null ? c.number : (c.num != null ? c.num : (idx + 1)));
      num = fzChapNum(num);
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
        label: fzChapLabel(c, num),
        title: fzChapLabel(c, num),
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
      status: data.status || 'Ongoing',
      kind: data.kind || data.format || '',
      genres: Array.isArray(data.genres) ? data.genres : (Array.isArray(data.genre) ? data.genre : []),
      themes: Array.isArray(data.themes) ? data.themes : (Array.isArray(data.tema) ? data.tema : []),
      total_chapters: Number(data.total_chapters || chapters.length),
      chapters: chapters
    });
  }

  function buildIndexFromGitHub() {
    if (cachedIndexPromise) return cachedIndexPromise;
    var CACHE_KEY = "fz_bridge_catalog_cache_v6";
    var CACHE_TTL = 1000 * 60 * 30; // 30 menit

    function readCatalogCache() {
      try {
        var raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        var obj = JSON.parse(raw);
        if (obj && Array.isArray(obj.items) && obj.items.length > 0) return obj;
      } catch (e) {}
      return null;
    }

    function writeCatalogCache(items) {
      try {
        if (!Array.isArray(items) || !items.length) return;
        // Simpan versi ringan (tanpa array chapters raksasa) agar muat di localStorage (< 2 MB)
        var slim = items.map(function (it) {
          var copy = Object.assign({}, it);
          if (Array.isArray(copy.chapters) && copy.chapters.length > 3) {
            copy.total_chapters = copy.total_chapters || copy.chapters.length;
            copy.chapters = copy.chapters.slice(-2);
          }
          return copy;
        });
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: slim }));
        } catch (quota) {
          // Kuota penuh (1600+ judul): simpan versi minimal supaya tidak hilang tiap buka
          var mini = slim.map(function (it) {
            return { id: it.id, manga_id: it.manga_id, title: it.title, folder: it.folder, cover: it.cover,
              country_id: it.country_id, rating: it.rating, total_chapters: it.total_chapters, genres: it.genres };
          });
          localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: mini }));
        }
      } catch (e) {}
    }

    async function hydrateMissingInBackground(baseList) {
      try {
        var rTree = await origFetch(KOMIK_TREE_API, { cache: "no-store" });
        if (!rTree.ok) return;
        var treeData = await rTree.json();
        var tree = (treeData && treeData.tree) || [];
        var folderSet = {};
        for (var i = 0; i < tree.length; i++) {
          var ent = tree[i];
          if (ent && ent.type === "tree" && ent.path && !/^ranking$/i.test(ent.path)) {
            folderSet[ent.path] = true;
          }
        }
        try { localStorage.setItem("fz_bridge_tree_count", String(Object.keys(folderSet).length)); } catch (e) {}
        var known = {};
        baseList.forEach(function (it) {
          [it && it.folder, it && it.title].forEach(function (v) {
            if (v) known[String(v).trim().toLowerCase()] = true;
          });
        });
        var missing = Object.keys(folderSet).filter(function (f) {
          return !known[f.trim().toLowerCase()];
        }).sort();

        if (missing.length === 0) {
          writeCatalogCache(baseList);
          return;
        }

        // Ambil bertahap dalam batch 40 judul dan langsung update UI tiap selesai 1 batch
        var merged = baseList.slice();
        var batchSize = 40;
        for (var start = 0; start < missing.length; start += batchSize) {
          var slice = missing.slice(start, start + batchSize);
          var batchRes = new Array(slice.length);
          var bi = 0;
          var worker = async function () {
            while (bi < slice.length) {
              var q = bi++;
              var fld = slice[q];
              try {
                var baseK = RAW_API + "/komik/" + encodeRelPath(fld);
                var mr = await origFetch(baseK + "/Kode/info.json");
                if (!mr.ok) mr = await origFetch(baseK + "/kode/info.json");
                if (!mr.ok) { await new Promise(function (r) { setTimeout(r, 400); }); mr = await origFetch(baseK + "/Kode/info.json"); }
                if (mr.ok) batchRes[q] = hydrateSeriesFromInfo(fld, await mr.json());
              } catch (e) {}
            }
          };
          await Promise.all(Array.from({ length: 12 }, worker));
          var extra = cleanCatalogItems(batchRes.filter(function (it) { return it && it.title; }));
          if (extra.length > 0) {
            merged = merged.concat(extra);
            cachedIndexPromise = Promise.resolve({ ok: true, items: merged, komik: merged });
            writeCatalogCache(merged);
            if (typeof window.__fzRender === "function") {
              try { window.__fzRender(); } catch (e) {}
            }
          }
        }
      } catch (e) {}
    }

    cachedIndexPromise = (async function () {
<<<<<<< ours
      // 1. Jika ada cache localStorage, LANGSUNG tampilkan dalam 0.05 detik!
      var cached = readCatalogCache();
      if (cached && cached.items.length > 0) {
        var treeCnt = 0;
        try { treeCnt = Number(localStorage.getItem("fz_bridge_tree_count") || 0); } catch (e) {}
        if (cached.items.length < Math.max(treeCnt, 1) || Date.now() - (cached.ts || 0) > CACHE_TTL) {
          setTimeout(function () { hydrateMissingInBackground(cached.items); }, 800);
        }
        return { ok: true, items: cached.items, komik: cached.items };
      }

      // 2. Jika belum ada cache, muat api/index.json (1 file saja -> tampil < 0.5 detik)
      try {
        var rIdx = await origFetch(RAW_API + "/index.json");
        if (rIdx.ok) {
          var idxData = await rIdx.json();
          var baseList = Array.isArray(idxData) ? idxData : (idxData.komik || idxData.series || idxData.items || idxData.data || []);
          baseList = cleanCatalogItems(baseList);
          if (baseList.length > 0) {
            writeCatalogCache(baseList);
            if (idxData && idxData.complete === true) {
              try { localStorage.setItem("fz_bridge_tree_count", String(baseList.length)); } catch (e) {}
            } else {
              // index.json belum lengkap: tarik sisanya di background
              setTimeout(function () { hydrateMissingInBackground(baseList); }, 400);
            }
            return { ok: true, items: baseList, komik: baseList };
=======
      var folderSet = {};
      // Daftar folder komik diambil dari tree api/komik (tidak rekursif). Tree rekursif seluruh repo
      // dipotong GitHub (truncated) saat repo besar, sehingga komik baru tidak terbaca.
      try {
        var rTree = await origFetch(KOMIK_TREE_API, { cache: "no-store" });
        if (rTree.ok) {
          var treeData = await rTree.json();
          var tree = (treeData && treeData.tree) || [];
          for (var i = 0; i < tree.length; i++) {
            var ent = tree[i];
            if (ent && ent.type === "tree" && ent.path && !/^ranking$/i.test(ent.path)) folderSet[ent.path] = true;
>>>>>>> theirs
          }
        }
      } catch (e) {}
      // Jalur cepat: pakai api/index.json (statis) sebagai dasar, lalu tambahkan HANYA komik yang
      // ada di folder api/komik tetapi belum tercatat di index (komik baru).
      var liveCount = Object.keys(folderSet).length;
      if (liveCount > 0) {
        try {
          var rIdx = await origFetch(RAW_API + "/index.json?_t=" + Date.now());
          if (rIdx.ok) {
            var idxData = await rIdx.json();
            var baseList = Array.isArray(idxData) ? idxData : (idxData.komik || idxData.series || idxData.items || idxData.data || []);
            if (Array.isArray(baseList) && baseList.length) {
              var known = {};
              baseList.forEach(function (it) {
                [it && it.folder, it && it.title].forEach(function (v) { if (v) known[String(v).trim().toLowerCase()] = true; });
              });
              var missing = Object.keys(folderSet).filter(function (f) { return !known[f.trim().toLowerCase()]; }).sort();
              var added = new Array(missing.length), mi = 0;
              var mWorker = async function () {
                while (mi < missing.length) {
                  var q = mi++;
                  try {
                    var _bk = RAW_API + "/komik/" + encodeRelPath(missing[q]);
                    var mr = await origFetch(_bk + "/Kode/info.json");
                    if (!mr.ok) mr = await origFetch(_bk + "/kode/info.json");
                    if (mr.ok) added[q] = hydrateSeriesFromInfo(missing[q], await mr.json());
                  } catch (e) {}
                }
              };
              await Promise.all(Array.from({ length: 16 }, mWorker));
              var extra = cleanCatalogItems(added.filter(function (it) { return it && it.title; }));
              var merged = baseList.concat(extra);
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

      var folderSet = {};
      if (Object.keys(folderSet).length === 0) {
        try {
          var rCdn = await origFetch("https://data.jsdelivr.com/v1/packages/gh/" + REPO_OWNER + "/" + REPO_NAME + "@" + BRANCH + "?structure=flat", { cache: "no-store" });
          if (rCdn.ok) {
            var cdnData = await rCdn.json();
            var files = (cdnData && cdnData.files) || [];
            for (var ci = 0; ci < files.length; ci++) {
              var fn = files[ci] && files[ci].name;
              var cm = fn && fn.match(/^\/api\/komik\/([^/]+)\/kode\/info\.json$/i);
              if (cm && cm[1] && !/^ranking$/i.test(cm[1])) folderSet[cm[1]] = true;
            }
          }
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
<<<<<<< ours
            var baseF = RAW_API + "/komik/" + encodeRelPath(fld);
            var ir = await origFetch(baseF + "/Kode/info.json");
            if (!ir.ok) ir = await origFetch(baseF + "/kode/info.json");
=======
            var ir = await origFetch(RAW_API + "/komik/" + encodeRelPath(fld) + "/kode/info.json");
>>>>>>> theirs
            if (ir.ok) items[k] = hydrateSeriesFromInfo(fld, await ir.json());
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


  var SB_CFG = (window.FAHMZY_AUTH_CONFIG || {}).supabase || {};
  var ADMIN_EMAIL = String((window.FAHMZY_AUTH_CONFIG || {}).adminEmail || "").trim().toLowerCase();
  var ADMIN_MSG = "Email ini khusus admin. Admin masuk hanya lewat Email + Password admin, bukan OTP atau Google.";
  function isAdminEmail(e) { return !!ADMIN_EMAIL && String(e || "").trim().toLowerCase() === ADMIN_EMAIL; }
  function reservedName(n) { return /admin|fahmzy|moderator/i.test(String(n || "")); }
  async function adminRpc(fn, args) {
    try {
      var res = await origFetch(SB_CFG.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: { "apikey": SB_CFG.anonKey, "Authorization": "Bearer " + SB_CFG.anonKey, "Content-Type": "application/json" },
        body: JSON.stringify(args)
      });
      if (!res.ok) return { error: res.status };
      var t = await res.text();
      return { data: t ? JSON.parse(t) : null };
    } catch (e) { return { error: "net" }; }
  }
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
      if (!res.ok) return null;
      var txt = await res.text();
      return txt ? JSON.parse(txt) : [];
    } catch (e) { return null; }
  }
  async function sbFindUser(ident) {
    var q = encodeURIComponent(String(ident || "").trim().toLowerCase());
    if (!q) return null;
    var rows = await sbRequest("fahmzy_users?or=(email.eq." + q + ",username.ilike." + q + ")&limit=1");
    return (rows && rows[0]) || null;
  }
  async function sbUpsertUser(user, pw) {
    var em = String((user && user.email) || "").trim().toLowerCase();
    if (!em || !sbEnabled()) return false;
    var payload = {
      email: em,
      username: String(user.username || user.name || em.split("@")[0]),
      profile: user,
      updated_at: new Date().toISOString()
    };
    if (pw && pw.salt && pw.hash) {
      payload.pw_salt = pw.salt;
      payload.pw_hash = pw.hash;
    }
    var res = await sbRequest("fahmzy_users?on_conflict=email", {
      method: "POST",
      headers: { "Prefer": "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(payload)
    });
    return Boolean(res);
  }

  window.fetch = async function (input, init) {
    var rawUrl = typeof input === "string" ? input : (input && input.url ? input.url : "");
    var pathOnly = rawUrl.replace(/^https?:\/\/[^\/]+/, "").split("?")[0];
    if (pathOnly.indexOf(BASE + "/") === 0) pathOnly = pathOnly.slice(BASE.length);

    if (pathOnly === "/repo-api/index.json" || pathOnly === "/api/komik" || pathOnly === "/index.json") {
      var idx = await buildIndexFromGitHub();
      return jsonResponse(idx);
    }

    if (pathOnly.indexOf("/repo-api/") === 0) {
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
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem(userKey) || "null"); } catch (e) {}
      return jsonResponse({ ok: !!saved, user: saved });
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
      if (isAdminEmail(email)) return jsonResponse({ ok: false, error: ADMIN_MSG }, 403);
      var isReset = sBody.purpose === "reset";
      if (!isReset && reservedName(uname)) return jsonResponse({ ok: false, error: "Username itu dicadangkan. Pilih username lain." }, 400);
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
      if (!cfToken) {
        return jsonResponse({ ok: false, error: "Centang verifikasi keamanan Cloudflare terlebih dahulu." }, 400);
      }
      var prevOtp = null;
      try { prevOtp = JSON.parse(sessionStorage.getItem(otpStateKey) || "null"); } catch (e) {}
      var now = Date.now();
      if (prevOtp && prevOtp.email === email && (now - prevOtp.sentAt) < 60000) {
        var sisa = Math.ceil((60000 - (now - prevOtp.sentAt)) / 1000);
        return jsonResponse({ ok: false, error: "Tunggu " + sisa + " detik sebelum kirim ulang kode OTP." }, 429);
      }
      var code6 = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      var pending = JSON.stringify({
        purpose: isReset ? "reset" : "register",
        email: email, username: uname, password: pass,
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
              template_params: { to_email: email, username: uname, otp_code: code6, pesan: quotes[Math.floor(Math.random() * quotes.length)] }
            })
          });
          if (!res.ok) {
            console.warn("EmailJS", res.status, await res.text());
            return jsonResponse({ ok: false, error: "Email gagal dikirim (kode " + res.status + "). Coba lagi nanti." }, 502);
          }
        } catch (e) {
          return jsonResponse({ ok: false, error: "Tidak bisa menghubungi server email. Cek internet kamu." }, 502);
        }
        sessionStorage.setItem(otpStateKey, pending);
        return jsonResponse({ ok: true, msg: "Kode OTP terkirim ke " + email + ". Cek kotak masuk atau spam." });
      }
      sessionStorage.setItem(otpStateKey, pending);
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
      if (isAdminEmail(vEmail)) return jsonResponse({ ok: false, error: ADMIN_MSG }, 403);
      if (!vCode || !/^\d{6}$/.test(vCode)) {
        return jsonResponse({ ok: false, error: "Masukkan 6 digit kode OTP sebelum verifikasi." }, 400);
      }
      var pend = null;
      try { pend = JSON.parse(sessionStorage.getItem(otpStateKey) || "null"); } catch (e) {}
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
        sessionStorage.removeItem(otpStateKey);
        return jsonResponse({ ok: false, error: "Kode OTP kedaluwarsa. Minta kode baru." }, 400);
      }
      if ((pend.tries || 0) >= 5) {
        sessionStorage.removeItem(otpStateKey);
        return jsonResponse({ ok: false, error: "Terlalu banyak percobaan salah. Minta kode OTP baru." }, 429);
      }
      if (vCode !== pend.code) {
        pend.tries = (pend.tries || 0) + 1;
        sessionStorage.setItem(otpStateKey, JSON.stringify(pend));
        return jsonResponse({ ok: false, error: "Kode OTP salah! Sisa percobaan: " + (5 - pend.tries) + "x." }, 400);
      }
      sessionStorage.removeItem(otpStateKey);
      if (wantReset) {
        var found = accounts()[vEmail];
        if (!found) return jsonResponse({ ok: false, error: "Akun tidak ditemukan." }, 404);
        saveAccount(found.user, await hashPw(newPass));
        localStorage.setItem(userKey, JSON.stringify(found.user));
        return jsonResponse({ ok: true, user: found.user });
      }
      var usrNew = {
        id: "gh-" + Date.now(), username: pend.username, name: pend.username,
        email: pend.email, role: "Member", avatar: "", border: "", verified: true
      };
      saveAccount(usrNew, await hashPw(pend.password));
      localStorage.setItem(userKey, JSON.stringify(usrNew));
      return jsonResponse({ ok: true, user: usrNew });
    }
    if (pathOnly === "/auth/google") {
      var gBody = {};
      try { gBody = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var gEmail = String(gBody.email || "").trim().toLowerCase();
      var gName = String(gBody.name || gEmail.split("@")[0] || "GoogleReader").trim();
      if (!gEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gEmail)) {
        return jsonResponse({ ok: false, error: "Masukkan email Google yang valid." }, 400);
      }
      if (isAdminEmail(gEmail)) return jsonResponse({ ok: false, error: ADMIN_MSG }, 403);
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
        if (isAdminEmail(ident)) {
          if (!sbEnabled()) return jsonResponse({ ok: false, error: "Supabase belum diatur." }, 503);
          var ar = await adminRpc("fahmzy_admin_login", { p_email: ident, p_pass: String(body.password || "") });
          if (ar.error) return jsonResponse({ ok: false, error: "Database admin belum disiapkan atau tidak ada koneksi." }, 503);
          if (!ar.data) return jsonResponse({ ok: false, error: "Password salah." }, 401);
          localStorage.setItem("fz_admin_token", String(ar.data));
          var admUser = { id: "admin", email: ident, username: "admin", name: "Admin FAHMZY", role: "Admin", isAdmin: true, verified: true, provider: "admin" };
          localStorage.setItem(userKey, JSON.stringify(admUser));
          return jsonResponse({ ok: true, user: admUser });
        }
        var hit = Object.values(accounts()).find(function (x) {
          return String(x.user.email || "").toLowerCase() === ident || String(x.user.username || "").toLowerCase() === ident;
        });
        if (!hit) return jsonResponse({ ok: false, error: "Akun belum terdaftar. Daftar pakai OTP atau lanjut dengan Google." }, 404);
        if (!hit.hash) return jsonResponse({ ok: false, error: "Akun ini belum punya password. Ketuk Lupa password untuk membuatnya." }, 401);
        if ((await hashPw(pw, hit.salt)).hash !== hit.hash) return jsonResponse({ ok: false, error: "Password salah." }, 401);
        localStorage.setItem(userKey, JSON.stringify(hit.user));
        return jsonResponse({ ok: true, user: hit.user });
      }
      var usr = Object.assign({ id: "gh-local-1", role: "Member" }, prev || {}, body);
      localStorage.setItem(userKey, JSON.stringify(usr));
      saveAccount(usr);
      return jsonResponse({ ok: true, user: usr });
    }
    if (pathOnly === "/auth/logout") {
      var admTok = localStorage.getItem("fz_admin_token");
      if (admTok) {
        localStorage.removeItem("fz_admin_token");
        if (sbEnabled()) adminRpc("fahmzy_admin_logout", { p_token: admTok });
      }
      localStorage.setItem(ACC_KEY, JSON.stringify(accounts()));
      localStorage.removeItem(userKey);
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

    var mInfo = pathOnly.match(/^\/repo-api\/komik\/([^/]+)\/kode\/info\.json$/i);
    if (mInfo) {
      var rawFld = decodeURIComponent(mInfo[1]);
      return origFetch(RAW_API + "/komik/" + encodeRelPath(rawFld) + "/kode/info.json", { cache: "no-store" })
        .then(async function (ir) {
          if (!ir.ok) return jsonResponse({}, 404);
          var infoJson = await ir.json();
          return jsonResponse(hydrateSeriesFromInfo(rawFld, infoJson));
        })
        .catch(function () { return jsonResponse({}, 404); });
    }


    var mChap = pathOnly.match(/^\/repo-api\/komik\/([^/]+)\/kode\/([^/]+)\.json$/i);
    if (mChap && !/^info$/i.test(mChap[2])) {
      var cFld = decodeURIComponent(mChap[1]);
      var cKey = decodeURIComponent(mChap[2]);
      return origFetch(RAW_API + "/komik/" + encodeRelPath(cFld) + "/kode/" + encodeURIComponent(cKey) + ".json", { cache: "no-store" })
        .then(async function (cr) {
          if (cr.ok) return cr;
          var cid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cKey) ? cKey : "";
          if (!cid) {
            var ir = await origFetch(RAW_API + "/komik/" + encodeRelPath(cFld) + "/kode/info.json", { cache: "no-store" });
            if (ir.ok) {
              var info = await ir.json();
              var n = cKey.replace(/^cp/i, "").replace(/_/g, ".");
              var found = (info.chapters || []).find(function (x) {
                var fol = String(x.folder_chapter || x.folder || "");
                var num = String(x.chapter_number || x.number || "");
                return fol === cKey || (n && (num === n || Number(num) === Number(n)));
              });
              cid = found && (found.chapter_id || found.id);
            }
          }
          if (!cid) return jsonResponse({ ok: false, pages: [] }, 404);
          var sr = await origFetch("https://api.shinigami.io/v1/chapter/detail/" + encodeURIComponent(cid));
          if (!sr.ok) return jsonResponse({ ok: false, pages: [] }, 404);
          var sj = await sr.json();
          var d = (sj && sj.data) || {};
          var ch = d.chapter || {};
          var base = String(d.base_url || ch.base_url || "https://delivery.shngm.id").replace(/\/+$/, "");
          var pth = String(ch.path || "").replace(/^\/+|\/+$/g, "");
          var pages = (ch.data || []).map(function (fn) {
            var s = String(fn || "").trim();
            if (!s) return "";
            return /^https?:\/\//i.test(s) ? s : (base + "/" + pth + "/" + s.replace(/^\/+/, ""));
          }).filter(Boolean);
          return jsonResponse({ ok: true, chapter_id: cid, pages: pages, images: pages }, 200);
        })
        .catch(function () { return jsonResponse({ ok: false, pages: [] }, 404); });
    }

    if (/^https?:\/\//i.test(rawUrl) &&
        rawUrl.indexOf("raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("raw.githubusercontent.com/FAHMZY-MANGA/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("api.github.com/repos/FAHMZY-MANGA/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("api.shinigami.io") === -1 &&
        !(SB_CFG.url && rawUrl.indexOf(String(SB_CFG.url).replace(/\/+$/, "")) === 0) &&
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
    if (isAdminEmail(user.email)) { alert(ADMIN_MSG); return; }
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
