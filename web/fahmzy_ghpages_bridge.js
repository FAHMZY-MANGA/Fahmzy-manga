/* === FAHMZY GITHUB PAGES FULL RUNTIME BRIDGE === */
(function () {
  try {
    Object.keys(localStorage).forEach(function (k) {
      if (/catalog|series|manga_cache|shngm/i.test(k)) localStorage.removeItem(k);
    });
  } catch (e) {}

  if (window.__fzGhBridgeActive) return;
  window.__fzGhBridgeActive = true;

  var isGhPages = /\.github\.io$/i.test(location.hostname) || location.pathname.indexOf("/Fahmzy-manga") === 0;
  if (!isGhPages) return;

  var BASE = "/Fahmzy-manga";
  var REPO_OWNER = "storefahmzy7-os";
  var REPO_NAME = "fahmzy-manga-api";
  var BRANCH = "main";
  var RAW_API = "https://raw.githubusercontent.com/" + REPO_OWNER + "/" + REPO_NAME + "/" + BRANCH + "/api";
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
    if (typeof u === "string" && u.indexOf("/") === 0 && u.indexOf(BASE) !== 0) {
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
    return (Array.isArray(arr) ? arr : []).filter(function (it) {
      if (!it || !it.title || !it.folder) return false;
      var t = String(it.folder || "").trim();
      if (!t || /^ranking$/i.test(t)) return false;
      var cov = String(it.cover || "");
      if (cov && cov.indexOf("raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api") === -1) return false;
      return Boolean(cov) || (it.chapters && it.chapters.length > 0);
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

  function loadMangaInfoJson(folderName, titleFallback) {
    var fld = String(folderName || titleFallback || "").trim();
    if (!fld) return Promise.resolve(null);
    var url = RAW_API + "/komik/" + encodeRelPath(fld) + "/kode/info.json";
    return fetchJsonSafe(url).then(function (data) {
      if (!data || typeof data !== "object") return null;
      return data;
    });
  }

  function buildChapterUrlsFromCount(fld, cpFolder, count) {
    var out = [];
    var n = Math.max(0, Number(count || 0));
    var fldEnc = encodeRelPath(String(fld || ""));
    var cpEnc = encodeURIComponent(String(cpFolder || "cp1"));
    for (var i = 1; i <= n; i++) {
      var pad = String(i).padStart(3, "0");
      out.push(RAW_API + "/komik/" + fldEnc + "/Chapter/" + cpEnc + "/" + pad + ".jpg");
    }
    return out;
  }

  function hydrateSeriesFromInfo(fld, files, infoData) {
    var cov = files.find(function (f) { return /^label\/cover\./i.test(f); }) ||
              files.find(function (f) { return /^label\/.+\.(jpg|jpeg|png|gif|webp)$/i.test(f); }) ||
              files.find(function (f) { return /\.(jpg|jpeg|png|gif|webp)$/i.test(f) && f.indexOf("/") === -1; }) ||
              String((infoData && infoData.cover) || "").replace(/^\/?api\/komik\/[^/]+\//i, "");

    function resolveChapterPages(rawPages, cpFolder, fallbackList, totalCount) {
      var fallback = Array.isArray(fallbackList) ? fallbackList.slice() : [];
      if (fallback.length) return fallback;
      var list = Array.isArray(rawPages) ? rawPages.slice().filter(Boolean) : [];
      var cpEnc = encodeURIComponent(String(cpFolder || "cp1"));
      var mapped = list.map(function (p) {
        var s = String(p == null ? "" : p).trim();
        if (!s) return "";
        if (/^(https?:)?\/\//i.test(s) || s.indexOf("data:") === 0) return s;
        if (s.indexOf("/repo-api/") === 0 || s.indexOf("/Fahmzy-manga/repo-api/") === 0) {
          return RAW_API + s.replace(/^(\/Fahmzy-manga)?\/repo-api/, "");
        }
        var rel = s.replace(/^\/?api\//, "").replace(/^\.\//, "");
        if (rel.indexOf("komik/") === 0) return RAW_API + "/" + encodeRelPath(rel);
        if (rel.indexOf("Chapter/") === 0 || rel.indexOf("chapter/") === 0) {
          return RAW_API + "/komik/" + encodeRelPath(fld) + "/" + encodeRelPath(rel);
        }
        return RAW_API + "/komik/" + encodeRelPath(fld) + "/Chapter/" + cpEnc + "/" + encodeURIComponent(rel);
      }).filter(Boolean);
      if (mapped.length) return mapped;
      if (Number(totalCount || 0) > 0) {
        return buildChapterUrlsFromCount(fld, cpFolder, totalCount);
      }
      return [];
    }

    var chapFilesMap = {};
    files.forEach(function (f) {
      var m = f.match(/^(?:Chapter|chapter)\/(cp[0-9]+(?:\.[0-9]+)?)\/(.+\.(?:jpg|jpeg|png|gif|webp))$/i);
      if (m) {
        var cpKey = m[1].toLowerCase();
        if (!chapFilesMap[cpKey]) chapFilesMap[cpKey] = [];
        chapFilesMap[cpKey].push(RAW_API + "/komik/" + encodeRelPath(fld) + "/" + encodeRelPath(f));
      }
    });
    Object.keys(chapFilesMap).forEach(function (k) {
      chapFilesMap[k].sort(function (a, b) {
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
      });
    });

    var chapters = [];
    if (infoData && Array.isArray(infoData.chapters) && infoData.chapters.length > 0) {
      chapters = infoData.chapters.map(function (c, idx) {
        var num = c.chapter_number != null ? c.chapter_number : (idx + 1);
        var cpFolder = String(c.folder || ("cp" + num)).trim();
        var cpKey = cpFolder.toLowerCase();
        var rawPageList = Array.isArray(c.pages) && c.pages.length ? c.pages : (Array.isArray(c.images) && c.images.length ? c.images : null);
        var expectedCount = c.total_pages || (rawPageList ? rawPageList.length : 0);
        var imgs = resolveChapterPages(rawPageList, cpFolder, chapFilesMap[cpKey] || [], expectedCount);
        return Object.assign({}, c, {
          id: cpKey,
          chapter_id: c.chapter_id || cpKey,
          chapter_number: num,
          ch: num,
          num: num,
          number: num,
          label: c.label || ("Chapter " + num),
          title: c.label || ("Chapter " + num),
          folder: cpFolder,
          total_pages: imgs.length || expectedCount || 0,
          pages: imgs,
          images: imgs
        });
      });
    } else {
      chapters = Object.keys(chapFilesMap)
        .sort(function (a, b) {
          return parseFloat(a.replace(/[^0-9.]/g, "")) - parseFloat(b.replace(/[^0-9.]/g, ""));
        })
        .map(function (cpKey) {
          var num = parseFloat(cpKey.replace(/[^0-9.]/g, "")) || 1;
          var imgs = chapFilesMap[cpKey];
          return {
            id: cpKey,
            chapter_id: cpKey,
            chapter_number: num,
            ch: num,
            num: num,
            number: num,
            label: "Chapter " + num,
            title: "Chapter " + num,
            folder: cpKey,
            total_pages: imgs.length,
            pages: imgs,
            images: imgs
          };
        });
    }

    var title = String((infoData && (infoData.title || infoData.judul)) || fld.replace(/[-_]+/g, " ")).trim();
    var slug = fld.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    var coverUrl = cov ? (RAW_API + "/komik/" + encodeRelPath(fld) + "/" + encodeRelPath(cov)) : "";
    return Object.assign({}, infoData || {}, {
      id: slug,
      manga_id: slug,
      uuid: slug,
      slug: slug,
      title: title,
      folder: fld,
      country_id: (infoData && infoData.country_id) || "KR",
      kind: (infoData && infoData.kind) || ((infoData && infoData.country_id === "CN") ? "Manhua" : ((infoData && infoData.country_id === "JP") ? "Manga" : "Manhwa")),
      status: (infoData && infoData.status) || "Ongoing",
      rating: String((infoData && infoData.rating) || "8.7"),
      synopsis: (infoData && (infoData.description || infoData.synopsis)) || "",
      description: (infoData && (infoData.description || infoData.synopsis)) || "",
      cover: coverUrl,
      total_chapters: (infoData && infoData.total_chapters) || chapters.length,
      chapters: chapters
    });
  }

  function buildIndexFromGitHub() {
    if (cachedIndexPromise) return cachedIndexPromise;
    cachedIndexPromise = (async function () {
      var byFolder = {};
      var treeOk = false;
      try {
        var rTree = await origFetch(TREE_API, { cache: "no-store" });
        if (rTree.ok) {
          var treeData = await rTree.json();
          var tree = (treeData && treeData.tree) || [];
          if (tree.length > 0) {
            treeOk = true;
            for (var i = 0; i < tree.length; i++) {
              var item = tree[i];
              if (item.type !== "blob" || !item.path || item.path.indexOf("api/komik/") !== 0) continue;
              var rest = item.path.slice("api/komik/".length);
              var slash = rest.indexOf("/");
              if (slash === -1) continue;
              var fld = rest.slice(0, slash);
              var rel = rest.slice(slash + 1);
              if (!byFolder[fld]) byFolder[fld] = [];
              byFolder[fld].push(rel);
            }
          }
        }
      } catch (e) {}

      // Fallback anti-rate-limit: ambil daftar folder dari fahmzy_local_catalog.json lalu baca langsung kode/info.json lewat raw.githubusercontent.com
      if (!treeOk || Object.keys(byFolder).length === 0) {
        try {
          var rLoc = await origFetch(BASE + "/fahmzy_local_catalog.json?v=gh84", { cache: "no-store" });
          if (rLoc.ok) {
            var locJson = await rLoc.json();
            var locArr = Array.isArray(locJson) ? locJson : (Array.isArray(locJson && locJson.items) ? locJson.items : []);
            locArr.forEach(function (it) {
              var f = String((it && (it.folder || it.title)) || "").trim();
              if (f && !byFolder[f]) byFolder[f] = ["kode/info.json"];
            });
          }
        } catch (e) {}
      }

      var folders = Object.keys(byFolder).sort();
      var items = await Promise.all(folders.map(async function (fld) {
        var files = byFolder[fld];
        var infoFile = files.find(function (f) { return /^kode\/info\.json$/i.test(f); }) || "kode/info.json";
        var infoData = {};
        try {
          var ir = await origFetch(RAW_API + "/komik/" + encodeRelPath(fld) + "/" + encodeRelPath(infoFile), { cache: "no-store" });
          if (ir.ok) infoData = await ir.json();
        } catch (e) {}
        return hydrateSeriesFromInfo(fld, files, infoData);
      }));

      var validItems = items.filter(function (it) {
        if (!it || !it.title) return false;
        if (/ranking/i.test(it.folder || it.title) && (!it.chapters || it.chapters.length === 0)) return false;
        return Boolean(it.cover) || (it.chapters && it.chapters.length > 0);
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

    // Fallback akun & forum berbasis localStorage saat berjalan di GitHub Pages statis
    var userKey = "fz_gh_user";
    if (pathOnly === "/auth/me") {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem(userKey) || "null"); } catch (e) {}
      return jsonResponse({ ok: !!saved, user: saved });
    }
    if (pathOnly === "/auth/otp-send") {
      return jsonResponse({ ok: true, message: "Mode GitHub Pages: masukkan kode 123456 untuk lanjut." });
    }
    if (pathOnly === "/auth/otp-verify" || pathOnly === "/auth/login" || pathOnly === "/auth/profile-save") {
      var body = {};
      try { body = JSON.parse((init && init.body) || "{}"); } catch (e) {}
      var prev = {};
      try { prev = JSON.parse(localStorage.getItem(userKey) || "{}"); } catch (e) {}
      var usr = Object.assign({
        id: "gh-local-1",
        username: body.username || prev.username || "FahmzyReader",
        email: body.email || prev.email || "reader@fahmzy.store",
        role: "Member",
        avatar: body.avatar || prev.avatar || "",
        border: body.border || prev.border || ""
      }, prev, body);
      localStorage.setItem(userKey, JSON.stringify(usr));
      return jsonResponse({ ok: true, user: usr });
    }
    if (pathOnly === "/auth/logout") {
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
      var targetFld = rawFld.toLowerCase();
      return buildIndexFromGitHub().then(async function (idxData) {
        var found = (idxData.items || []).find(function (it) {
          return String(it.folder || "").toLowerCase() === targetFld ||
                 String(it.id || "").toLowerCase() === targetFld ||
                 String(it.slug || "").toLowerCase() === targetFld;
        });
        if (found && Array.isArray(found.chapters) && found.chapters.some(function (c) { return c.pages && c.pages.length > 0; })) {
          return jsonResponse(found);
        }
        try {
          var ir = await origFetch(RAW_API + "/komik/" + encodeRelPath(rawFld) + "/kode/info.json", { cache: "no-store" });
          if (ir.ok) {
            var infoJson = await ir.json();
            return jsonResponse(hydrateSeriesFromInfo(rawFld, ["kode/info.json"], infoJson));
          }
        } catch (e) {}
        if (found) return jsonResponse(found);
        return jsonResponse({}, 404);
      });
    }

    if (/^https?:\/\//i.test(rawUrl) &&
        rawUrl.indexOf("raw.githubusercontent.com/storefahmzy7-os/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf("api.github.com/repos/storefahmzy7-os/fahmzy-manga-api") === -1 &&
        rawUrl.indexOf(location.origin) !== 0) {
      return jsonResponse({ ok: false, items: [], data: [] }, 200);
    }

    return origFetch(input, init);
  };
})();
