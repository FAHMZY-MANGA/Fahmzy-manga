/* FAHMZY filter lengkap: Tipe, Status, Format, Sub format, Minimal chapter, Genre (termasuk Romance), Tema.
   Data diambil dari window.__FAHMZY_CATALOG_ITEMS yang diisi bridge. Mandiri, tidak mengubah fahmzy.js. */
(function () {
  if (window.__FZ_FILTER__) return;
  window.__FZ_FILTER__ = true;

  var GENRES = ["Action", "Adult", "Adventure", "Boys' Love", "Comedy", "Crime", "Demon", "Drama", "Ecchi", "Fantasy", "Game",
    "Girls' Love", "Harem", "Historical", "Horror", "Isekai", "Josei", "Magic", "Martial Arts", "Mature", "Medical", "Murim",
    "Mystery", "Philosophical", "Psychological", "Romance", "School Life", "Sci-fi", "Seinen", "Shoujo", "Shounen",
    "Slice of Life", "Smut", "Sports", "Supernatural", "Thriller", "Tragedy", "Wuxia"];
  var TEMAS = ["Aliens", "Animals", "Cooking", "Cultivation", "Delinquents", "Demons", "Ghosts", "Harem", "Loli", "Mafia", "Magic",
    "Military", "Monster Girls", "Monsters", "Office Workers", "Post-Apocalyptic", "Regression", "Reincarnation", "Revenge",
    "Shota", "Survival", "System/Status Window", "Time Travel", "Vampires", "Video Games", "Villainess", "Villain Protagonist",
    "Virtual Reality", "Zombies"];
  var COLLAPSE = 24;

  var state = fresh();
  var expanded = { genre: false, tema: false };

  function fresh() {
    return { q: "", tipe: "", status: "", format: "", sub: "", min: 0, genre: {}, tema: {}, find: "" };
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) { return String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, ""); }

  function tagsOf(it) {
    var out = [];
    ["genres", "genre", "tags", "themes", "tema", "theme", "taxonomy"].forEach(function (k) {
      var v = it[k];
      if (!v) return;
      if (typeof v === "string") v = v.split(/[,;|]/);
      if (!Array.isArray(v)) return;
      v.forEach(function (x) {
        var n = x && typeof x === "object" ? (x.name || x.title || x.label || x.slug) : x;
        if (n) out.push(norm(n));
      });
    });
    return out;
  }
  function formatOf(it) {
    var k = String(it.kind || it.format || it.type_format || "").toLowerCase();
    if (/manhwa/.test(k)) return "manhwa";
    if (/manhua/.test(k)) return "manhua";
    if (/manga/.test(k)) return "manga";
    var c = String(it.country_id || "").toUpperCase();
    return c === "CN" ? "manhua" : c === "JP" ? "manga" : "manhwa";
  }
  function statusOf(it) {
    var s = String(it.status || "").toLowerCase();
    if (/hiatus/.test(s)) return "hiatus";
    if (/tamat|complet|end|finish|selesai/.test(s)) return "tamat";
    return "ongoing";
  }
  function totalCh(it) {
    var n = Number(it.total_chapters || 0);
    if (!n && Array.isArray(it.chapters)) n = it.chapters.length;
    return n || 0;
  }
  function latestLabel(it) {
    var ch = Array.isArray(it.chapters) && it.chapters.length ? it.chapters[it.chapters.length - 1] : null;
    if (ch && (ch.label || ch.chapter_number != null)) return ch.label || ("Chapter " + ch.chapter_number);
    var ln = it.latest_chapter_number != null ? it.latest_chapter_number : totalCh(it);
    return ln ? "Chapter " + ln : "";
  }

  function matches(it) {
    if (state.q && String(it.title || "").toLowerCase().indexOf(state.q.toLowerCase()) < 0) return false;
    if (state.status && statusOf(it) !== state.status) return false;
    if (state.format && formatOf(it) !== state.format) return false;
    if (state.min && totalCh(it) < state.min) return false;
    if (state.tipe) {
      var t = String(it.type || it.tipe || it.source_type || "").toLowerCase();
      if (t.indexOf(state.tipe) < 0) return false;
    }
    var tags = tagsOf(it);
    if (state.sub) {
      var hay = tags.join(" ") + " " + norm(it.sub_format || it.subformat || it.layout || "");
      if (hay.indexOf(norm(state.sub)) < 0) return false;
    }
    var g = Object.keys(state.genre), m = Object.keys(state.tema), i;
    for (i = 0; i < g.length; i++) if (tags.indexOf(norm(g[i])) < 0) return false;
    for (i = 0; i < m.length; i++) if (tags.indexOf(norm(m[i])) < 0) return false;
    return true;
  }

  function items() {
    var a = window.__FAHMZY_CATALOG_ITEMS || window.ALL_SERIES || window.comicsData || [];
    return Array.isArray(a) ? a : [];
  }

  /* ---------- UI ---------- */
  var css = "" +
    "#fzfBtn{position:fixed;right:14px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:9000;background:#f5b400;color:#1a1200;border:0;border-radius:22px;padding:10px 16px;font:700 14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45)}" +
    "#fzf,#fzfRes{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.55);display:none}" +
    "#fzf.on,#fzfRes.on{display:block}" +
    ".fzf-box{position:absolute;left:0;right:0;bottom:0;top:6%;background:#151413;color:#f2efe8;border-radius:16px 16px 0 0;display:flex;flex-direction:column;font:14px system-ui,sans-serif}" +
    ".fzf-grab{width:44px;height:4px;border-radius:3px;background:#555;margin:8px auto 2px}" +
    ".fzf-head{display:flex;justify-content:space-between;align-items:center;padding:8px 16px}" +
    ".fzf-head b{font-size:18px}.fzf-head a{color:#f5b400;font-size:13px;text-decoration:underline;cursor:pointer}" +
    ".fzf-body{flex:1;overflow-y:auto;padding:0 16px 12px;-webkit-overflow-scrolling:touch}" +
    ".fzf-find{width:100%;box-sizing:border-box;background:#1d1c1a;border:1px solid #2c2a27;color:#f2efe8;border-radius:10px;padding:11px 12px;margin:4px 0 8px;font-size:14px}" +
    ".fzf-sec{margin:14px 0 6px;font-size:13px;color:#cfcac0}" +
    ".fzf-chips{display:flex;flex-wrap:wrap;gap:7px}" +
    ".fzf-chip{background:#262421;color:#e8e4da;border:1px solid transparent;border-radius:8px;padding:7px 11px;font-size:13px;cursor:pointer}" +
    ".fzf-chip.on{background:#f5b400;color:#1a1200;font-weight:700}" +
    ".fzf-more{background:transparent;border:1px solid #3a3733;color:#cfcac0}" +
    ".fzf-go{margin:10px 16px calc(12px + env(safe-area-inset-bottom,0px));background:linear-gradient(90deg,#ffc400,#ff9a00);color:#1a1200;border:0;border-radius:10px;padding:14px;font:700 15px system-ui,sans-serif}" +
    ".fzr-top{display:flex;gap:8px;align-items:center;padding:12px 12px 8px;background:#151413}" +
    ".fzr-top input{flex:1;background:#1d1c1a;border:1px solid #2c2a27;color:#f2efe8;border-radius:10px;padding:10px;font-size:14px}" +
    ".fzr-top button{background:#262421;color:#f2efe8;border:0;border-radius:8px;padding:10px 12px;font-size:13px}" +
    ".fzr-count{padding:0 14px 8px;color:#a8a39a;font-size:12px}" +
    ".fzr-list{flex:1;overflow-y:auto;padding:0 12px 16px}" +
    ".fzr-row{display:flex;gap:12px;background:#1b1a18;border-radius:12px;padding:10px;margin-bottom:10px;cursor:pointer}" +
    ".fzr-row img{width:64px;height:88px;object-fit:cover;border-radius:8px;background:#262421;flex:none}" +
    ".fzr-row b{display:block;font-size:14px;margin-bottom:3px}" +
    ".fzr-row small{display:block;color:#a8a39a;font-size:12px;margin-top:2px}" +
    ".fzr-row .ch{color:#f5b400}";

  function mount() {
    if (document.getElementById("fzfBtn")) return;
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    var btn = document.createElement("button");
    btn.id = "fzfBtn";
    btn.textContent = "Filter";
    btn.onclick = openFilter;
    document.body.appendChild(btn);

    var f = document.createElement("div");
    f.id = "fzf";
    f.innerHTML = '<div class="fzf-box"><div class="fzf-grab"></div><div class="fzf-head"><b>Filter</b><a id="fzfReset">Hapus semua</a></div>' +
      '<div class="fzf-body" id="fzfBody"></div><button class="fzf-go" id="fzfGo">Tampilkan hasil</button></div>';
    f.addEventListener("click", function (e) { if (e.target === f) f.classList.remove("on"); });
    document.body.appendChild(f);

    var r = document.createElement("div");
    r.id = "fzfRes";
    r.innerHTML = '<div class="fzf-box" style="top:0;border-radius:0"><div class="fzr-top"><button id="fzrBack">&larr;</button>' +
      '<input id="fzrQ" placeholder="Cari judul manga..."><button id="fzrFilter">Filter</button></div>' +
      '<div class="fzr-count" id="fzrCount"></div><div class="fzr-list" id="fzrList"></div></div>';
    document.body.appendChild(r);

    document.getElementById("fzfReset").onclick = function () { state = fresh(); expanded = { genre: false, tema: false }; renderFilter(); };
    document.getElementById("fzfGo").onclick = function () { f.classList.remove("on"); showResults(); };
    document.getElementById("fzrBack").onclick = function () { r.classList.remove("on"); };
    document.getElementById("fzrFilter").onclick = openFilter;
    document.getElementById("fzrQ").oninput = function () { state.q = this.value; renderResults(); };
  }

  function chips(list, isOn, attr, key) {
    return list.map(function (x) {
      return '<button class="fzf-chip' + (isOn(x) ? " on" : "") + '" data-k="' + key + '" data-v="' + esc(x) + '">' + esc(x) + "</button>";
    }).join("");
  }
  function single(key, opts) {
    return '<div class="fzf-chips">' + opts.map(function (o) {
      return '<button class="fzf-chip' + (String(state[key]) === String(o[1]) ? " on" : "") + '" data-s="' + key + '" data-v="' + esc(o[1]) + '">' + esc(o[0]) + "</button>";
    }).join("") + "</div>";
  }
  function multi(key, list) {
    var q = norm(state.find);
    var shown = list.filter(function (x) { return !q || norm(x).indexOf(q) >= 0; });
    var more = !q && shown.length > COLLAPSE;
    var cut = more && !expanded[key] ? shown.slice(0, COLLAPSE) : shown;
    var h = '<div class="fzf-chips">' + cut.map(function (x) {
      return '<button class="fzf-chip' + (state[key][x] ? " on" : "") + '" data-m="' + key + '" data-v="' + esc(x) + '">' + esc(x) + "</button>";
    }).join("");
    if (more) h += '<button class="fzf-chip fzf-more" data-x="' + key + '">' + (expanded[key] ? "Lebih sedikit ^" : "+" + (shown.length - COLLAPSE) + " lainnya v") + "</button>";
    return h + "</div>";
  }

  function renderFilter() {
    var b = document.getElementById("fzfBody");
    var top = b.scrollTop;
    var q = norm(state.find);
    b.innerHTML =
      '<input class="fzf-find" id="fzfFind" placeholder="Cari genre atau tema" value="' + esc(state.find) + '">' +
      '<div class="fzf-sec">Tipe</div>' + single("tipe", [["Semua", ""], ["Project", "project"], ["Mirror", "mirror"]]) +
      '<div class="fzf-sec">Status</div>' + single("status", [["Semua", ""], ["Ongoing", "ongoing"], ["Tamat", "tamat"], ["Hiatus", "hiatus"]]) +
      '<div class="fzf-sec">Format</div>' + single("format", [["Semua", ""], ["Manhwa", "manhwa"], ["Manga", "manga"], ["Manhua", "manhua"]]) +
      '<div class="fzf-sec">Sub format</div>' + single("sub", [["Semua", ""], ["Long Strip", "Long Strip"], ["Web Comic", "Web Comic"], ["Adaptasi", "Adaptasi"], ["Full Color", "Full Color"]]) +
      '<div class="fzf-sec">Minimal chapter</div>' + single("min", [["Semua", 0], ["10", 10], ["50", 50], ["100", 100], ["200", 200]]) +
      (!q || GENRES.some(function (x) { return norm(x).indexOf(q) >= 0; }) ? '<div class="fzf-sec">Genre</div>' + multi("genre", GENRES) : "") +
      (!q || TEMAS.some(function (x) { return norm(x).indexOf(q) >= 0; }) ? '<div class="fzf-sec">Tema</div>' + multi("tema", TEMAS) : "");
    b.scrollTop = top;
    var inp = document.getElementById("fzfFind");
    inp.oninput = function () {
      state.find = this.value;
      var pos = this.selectionStart;
      renderFilter();
      var n = document.getElementById("fzfFind");
      n.focus();
      try { n.setSelectionRange(pos, pos); } catch (e) {}
    };
    var count = items().filter(matches).length;
    document.getElementById("fzfGo").textContent = "Tampilkan hasil (" + count + ")";
  }

  function openFilter() {
    document.getElementById("fzf").classList.add("on");
    renderFilter();
  }

  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("#fzf .fzf-chip") : null;
    if (!t) return;
    var s = t.getAttribute("data-s"), m = t.getAttribute("data-m"), x = t.getAttribute("data-x"), v = t.getAttribute("data-v");
    if (s) state[s] = s === "min" ? Number(v) : v;
    else if (m) { if (state[m][v]) delete state[m][v]; else state[m][v] = true; }
    else if (x) expanded[x] = !expanded[x];
    renderFilter();
  });

  function showResults() {
    var r = document.getElementById("fzfRes");
    r.classList.add("on");
    document.getElementById("fzrQ").value = state.q;
    renderResults();
  }

  function renderResults() {
    var list = items().filter(matches);
    document.getElementById("fzrCount").textContent = list.length + " komik ditemukan";
    var el = document.getElementById("fzrList");
    el.innerHTML = list.slice(0, 200).map(function (it, i) {
      var f = formatOf(it), st = statusOf(it);
      var cover = it.cover || it.cover_image_url || "";
      return '<div class="fzr-row" data-i="' + i + '"><img loading="lazy" src="' + esc(cover) + '" alt="">' +
        "<div><b>" + esc(it.title) + "</b><small>" + f.charAt(0).toUpperCase() + f.slice(1) + " &middot; " +
        st.charAt(0).toUpperCase() + st.slice(1) + '</small><small class="ch">' + esc(latestLabel(it)) + "</small></div></div>";
    }).join("") || '<div style="padding:30px;text-align:center;color:#a8a39a">Tidak ada komik yang cocok.</div>';
    el._list = list;
  }

  document.addEventListener("click", function (e) {
    var row = e.target && e.target.closest ? e.target.closest("#fzrList .fzr-row") : null;
    if (!row) return;
    var it = document.getElementById("fzrList")._list[Number(row.getAttribute("data-i"))];
    if (!it) return;
    document.getElementById("fzfRes").classList.remove("on");
    var fn = window.openManga || window.openSeries || window.showSeries || window.openDetail;
    if (typeof fn === "function") { try { fn(it); return; } catch (err) {} }
    /* cadangan: klik kartu komik yang judulnya sama di halaman aplikasi */
    var cards = document.querySelectorAll("#app a, #app [data-id], #app [class*=card]");
    for (var i = 0; i < cards.length; i++) {
      if ((cards[i].textContent || "").indexOf(it.title) >= 0) { cards[i].click(); return; }
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
