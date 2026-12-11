(function () {
  'use strict';
  var app = document.getElementById('app'), sheet = document.getElementById('sheet');
  var S = { series: [], profile: '', loaded: false, nav: 'home', region: 'all', q: '', search: false, order: 'desc', cq: '', narrow: false };
  var auto = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var store = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var I = {
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    mark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    pause: '<line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/>',
    sliders: '<line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="9" cy="8" r="2.2"/><circle cx="15" cy="16" r="2.2"/>',
    prev: '<polyline points="15 18 9 12 15 6"/>',
    next: '<polyline points="9 18 15 12 9 6"/>',
    sort: '<line x1="4" y1="6" x2="14" y2="6"/><line x1="4" y1="12" x2="10" y2="12"/><line x1="4" y1="18" x2="7" y2="18"/><polyline points="17 8 20 5 23 8"/><line x1="20" y1="5" x2="20" y2="19"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }

  /* ---------- data dari /repo-api/ (repo GitHub sendiri) ---------- */
  function fj(path) {
    return fetch('/repo-api/' + path, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function img(rel) {
    if (!rel) return '';
    rel = String(rel);
    if (/^https?:\/\//i.test(rel) || rel.charAt(0) === '/') return rel;
    return '/repo-api/' + rel.replace(/^\/?api\//, '');
  }
  function pick(o) { for (var i = 1; i < arguments.length; i++) { var v = o[arguments[i]]; if (v !== undefined && v !== null && v !== '') return v; } return ''; }
  function num(c) {
    var n = pick(c, 'episode_no', 'number', 'no', 'chapter_no', 'nomor');
    if (n === '') { var m = String(c.title || '').match(/(\d+(?:\.\d+)?)/); n = m ? m[1] : ''; }
    return n === '' ? null : parseFloat(n);
  }
  function normCh(c, i) {
    if (typeof c !== 'object' || !c) c = { title: String(c) };
    var id = String(pick(c, 'chapter_id', 'id', 'slug', 'endpoint', 'file') || i);
    var n = num(c);
    return { id: id, no: n, title: String(pick(c, 'title', 'judul', 'name') || (n != null ? 'Chapter ' + n : 'Chapter ' + (i + 1))),
      date: String(pick(c, 'date', 'rilis', 'released', 'created_at', 'updated_at')), thumb: pick(c, 'thumb', 'thumbnail', 'cover'),
      pages: Array.isArray(c.pages) ? c.pages : (Array.isArray(c.images) ? c.images : null) };
  }
  function norm(s) {
    var chs = pick(s, 'chapters', 'episodes', 'chapter_list');
    var out = {
      id: String(pick(s, 'title_no', 'id', 'slug', 'endpoint')),
      title: String(pick(s, 'title', 'judul', 'name')),
      cover: pick(s, 'cover', 'thumb', 'image', 'poster'),
      region: String(pick(s, 'region', 'negara')).toLowerCase(),
      kind: String(pick(s, 'type', 'tipe')), status: String(pick(s, 'status')),
      rating: pick(s, 'rating', 'score'), views: pick(s, 'views', 'view'), marks: pick(s, 'bookmarks', 'bookmark_count'), rank: pick(s, 'rank'),
      synopsis: String(pick(s, 'synopsis', 'sinopsis', 'description', 'deskripsi')),
      chapters: Array.isArray(chs) ? chs.map(normCh) : []
    };
    return out;
  }
  function load() {
    if (S.loaded) return Promise.resolve();
    return fj('index.json').then(function (d) {
      var list = [];
      if (Array.isArray(d)) list = d;
      else if (d) { list = d.series || d.komik || d.items || d.data || []; if (d.profile_image) S.profile = img(d.profile_image); }
      S.series = list.map(norm).filter(function (s) { return s.id && s.title; });
      S.loaded = true;
    });
  }
  function detail(s) {
    if (s._d) return Promise.resolve(s);
    s._d = true;
    return fj('komik/' + encodeURIComponent(s.id) + '.json').then(function (d) {
      if (d && typeof d === 'object') {
        var n = norm(d);
        ['synopsis', 'kind', 'status', 'rating', 'views', 'marks', 'rank', 'cover'].forEach(function (k) { if (!s[k] && n[k]) s[k] = n[k]; });
        if (!s.chapters.length && n.chapters.length) s.chapters = n.chapters;
      }
      return s;
    });
  }
  function ordered(s) {
    var a = s.chapters.slice();
    if (a.length && a.every(function (c) { return c.no != null; })) a.sort(function (x, y) { return y.no - x.no; });
    return a; // terbaru dulu
  }
  function pagesOf(s, c) {
    if (c.pages) return Promise.resolve(c.pages);
    return fj('chapters/' + encodeURIComponent(c.id) + '.json').then(function (d) {
      if (d && Array.isArray(d.pages)) return d.pages;
      return fj('komik/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(c.id) + '.json').then(function (d2) {
        return d2 && Array.isArray(d2.pages) ? d2.pages : [];
      });
    });
  }

  /* ---------- potongan tampilan ---------- */
  function topBar() {
    return '<div class="top"><a class="brand" href="/" data-go="/"><img class="avatar" data-fz-avatar="header" src="' + esc(S.profile || '/repo-api/img/fahmzy_profile.png') + '" alt="" onerror="this.style.visibility=\'hidden\'"><b>FAHMZY</b></a>' +
      '<div class="acts"><button class="ib" data-act="search" aria-label="Cari">' + ic('search') + '</button>' +
      '<button class="ib alt" data-act="nav" data-v="komunitas" aria-label="Komunitas">' + ic('chat') + '</button>' +
      '<button class="ib" data-act="nav" data-v="profil" aria-label="Profil">' + ic('user') + '</button></div></div>' +
      (S.search ? '<div class="search"><input id="q" value="' + esc(S.q) + '" placeholder="Cari judul komik" autocomplete="off"></div>' : '');
  }
  function bottomNav() {
    var t = [['home', 'Home', 'home'], ['komik', 'Komik', 'book'], ['pustaka', 'Pustaka', 'mark'], ['komunitas', 'Komunitas', 'chat'], ['profil', 'Profil', 'user']];
    return '<div class="nav">' + t.map(function (x) {
      return '<button class="nv ' + (S.nav === x[0] ? 'on' : '') + '" data-act="nav" data-v="' + x[0] + '">' + ic(x[2]) + '<span>' + x[1] + '</span>' + (S.nav === x[0] ? '<i></i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function cover(s) { return s.cover ? '<img src="' + esc(img(s.cover)) + '" loading="lazy" alt="" onerror="this.style.display=\'none\'">' : ''; }
  function card(s, i) {
    return '<a class="gi" href="/series/' + encodeURIComponent(s.id) + '" data-go="/series/' + encodeURIComponent(s.id) + '"><div class="pos">' + cover(s) +
      (s.region ? '<span class="tag r">' + esc(s.region) + '</span>' : '') + '</div><div class="meta"><span class="rank">' + (i + 1) + '</span><div style="min-width:0"><div class="nm">' + esc(s.title) + '</div>' +
      (s.chapters.length ? '<div class="sb">' + s.chapters.length + ' chapter</div>' : '') + '</div></div></a>';
  }
  function filtered() {
    var l = S.series.slice();
    if (S.region !== 'all') l = l.filter(function (s) { return s.region === S.region; });
    var q = S.q.trim().toLowerCase();
    if (q) l = l.filter(function (s) { return s.title.toLowerCase().indexOf(q) >= 0; });
    return l;
  }

  /* ---------- halaman ---------- */
  function pageHome() {
    var regs = [['all', 'Semua'], ['indo', 'Indo'], ['korea', 'Korea'], ['jepang', 'Jepang'], ['china', 'China']];
    var l = filtered(), top = S.series.slice(0, 6), h = topBar();
    if (S.nav === 'komik') l.sort(function (a, b) { return a.title.localeCompare(b.title); });
    h += '<div class="wrap"><div class="chips">' + regs.map(function (r) { return '<button class="chip ' + (S.region === r[0] ? 'on' : '') + '" data-act="region" data-v="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>';
    if (S.nav === 'home' && S.region === 'all' && !S.q && top.length) {
      h += '<div class="rail">' + top.map(function (s, i) {
        return '<a class="slide ' + (i === 1 ? 'big' : '') + '" href="/series/' + encodeURIComponent(s.id) + '" data-go="/series/' + encodeURIComponent(s.id) + '"><div class="pos">' + cover(s) +
          (i === 1 ? '<span class="tag l">BARU</span>' : '') + (s.rating !== '' ? '<span class="tag r">' + esc(s.rating) + '</span>' : '') + '</div><div class="cap"><div class="t">' + esc(s.title) + '</div>' +
          (s.region ? '<div class="s">' + esc(s.region) + '</div>' : '') + '</div></a>';
      }).join('') + '</div>';
    }
    h += '<div class="sec"><span class="pill">' + (S.nav === 'komik' ? 'Daftar komik' : 'Rekomendasi') + '</span><span class="mute">' + l.length + ' judul</span></div>';
    h += l.length ? '<div class="grid">' + l.map(card).join('') + '</div>' : '<div class="empty">Belum ada komik.</div>';
    return h + '</div>' + bottomNav();
  }
  function pagePustaka() {
    var bm = store.get('fm_bm', []), hist = store.get('fm_hist', []);
    var mine = S.series.filter(function (s) { return bm.indexOf(s.id) >= 0; });
    var h = topBar() + '<div class="wrap"><div class="sec"><span class="pill">Bookmark</span><span class="mute">' + mine.length + ' judul</span></div>';
    h += mine.length ? '<div class="grid">' + mine.map(card).join('') + '</div>' : '<div class="empty">Belum ada bookmark.</div>';
    h += '<div class="sec" style="margin-top:22px"><span class="pill">Terakhir dibaca</span></div>';
    h += hist.length ? hist.map(function (x) {
      return '<a class="ch" href="/chapter/' + encodeURIComponent(x.s) + '/' + encodeURIComponent(x.c) + '" data-go="/chapter/' + encodeURIComponent(x.s) + '/' + encodeURIComponent(x.c) + '"><div><div class="tt">' + esc(x.st) + '</div><div class="dd">' + esc(x.ct) + '</div></div></a>';
    }).join('') : '<div class="empty">Belum ada riwayat.</div>';
    return h + '</div>' + bottomNav();
  }
  function pageKomunitas() { return topBar() + '<div class="wrap"><div class="empty">Komunitas belum tersedia.</div></div>' + bottomNav(); }
  function pageProfil() {
    return topBar() + '<div class="wrap"><div class="acc" id="acc"><h2>Akun</h2><p>Memeriksa status masuk</p></div>' +
      '<div style="margin-top:12px"><button class="btn alt" data-act="clear">Hapus riwayat dan bookmark di perangkat ini</button></div></div>' + bottomNav();
  }
  function fillAcc() {
    fetch('/auth/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (me) {
      var el = document.getElementById('acc'); if (!el) return;
      if (me.login) el.innerHTML = '<h2>' + esc(me.name) + '</h2><p>' + esc(me.email) + '</p><button class="btn" data-act="logout">Keluar</button>';
      else if (me.ready) el.innerHTML = '<h2>Belum masuk</h2><p>Masuk untuk memakai akun Google.</p><a class="btn pri" href="/auth/google">Masuk dengan Google</a>';
      else el.innerHTML = '<h2>Login belum diatur</h2><p>Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di berkas .env.</p>';
    }).catch(function () {});
  }
  function pageSeries(id) {
    var s = S.series.filter(function (x) { return x.id === id; })[0];
    if (!s) return Promise.resolve(topBar() + '<div class="wrap"><div class="empty">Komik tidak ditemukan.</div></div>' + bottomNav());
    return detail(s).then(function () {
      var bm = store.get('fm_bm', []).indexOf(s.id) >= 0, chs = ordered(s);
      if (S.order === 'asc') chs.reverse();
      var q = S.cq.trim().toLowerCase();
      if (q) chs = chs.filter(function (c) { return c.title.toLowerCase().indexOf(q) >= 0; });
      var stats = [['Rating', s.rating], ['Bookmark', s.marks], ['Views', s.views], ['Rank', s.rank]].filter(function (x) { return x[1] !== ''; });
      var hist = store.get('fm_hist', []).filter(function (x) { return x.s === s.id; })[0];
      var first = ordered(s).slice(-1)[0], go = hist ? { id: hist.c } : first;
      var h = '<div class="bar"><button class="ib" data-act="back" aria-label="Kembali">' + ic('back') + '</button></div><div class="hero">' +
        (s.cover ? '<img class="cv" src="' + esc(img(s.cover)) + '" alt="" onerror="this.style.display=\'none\'">' : '') +
        '<h1>' + esc(s.title) + '</h1><div class="kind">' + esc([s.kind, s.status].filter(Boolean).join(' / ')) + '</div></div><div class="wrap">';
      if (stats.length) h += '<div class="stats">' + stats.map(function (x) { return '<div class="st"><b>' + esc(x[1]) + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>';
      h += '<div class="row2">' + (go ? '<a class="btn pri" href="/chapter/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(go.id) + '" data-go="/chapter/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(go.id) + '">' + (hist ? 'Lanjut baca' : 'Mulai baca') + '</a>' : '<span></span>') +
        '<button class="btn alt" data-act="bm" data-v="' + esc(s.id) + '">' + (bm ? 'Hapus bookmark' : 'Bookmark') + '</button></div>';
      if (s.synopsis) h += '<p class="syn">' + esc(s.synopsis) + '</p>';
      h += '<div class="mute">' + s.chapters.length + ' chapter</div><div class="tools"><input id="cq" value="' + esc(S.cq) + '" placeholder="Cari chapter" autocomplete="off"><button class="btn" style="width:auto" data-act="order">' + ic('sort') + '</button></div>';
      var newest = ordered(s)[0];
      h += chs.length ? chs.map(function (c) {
        var u = '/chapter/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(c.id);
        var th = c.thumb ? img(c.thumb) : (s.cover ? img(s.cover) : '');
        return '<a class="ch" href="' + u + '" data-go="' + u + '"><div class="th">' + (th ? '<img src="' + esc(th) + '" loading="lazy" alt="" onerror="this.style.display=\'none\'">' : '') + '</div><div><div class="tt">' + esc(c.title) + '</div>' + (c.date ? '<div class="dd">' + esc(c.date) + '</div>' : '') + '</div>' + (newest && newest.id === c.id ? '<span class="nw">Baru</span>' : '') + '</a>';
      }).join('') : '<div class="empty">Belum ada chapter.</div>';
      return h + '</div>' + bottomNav();
    });
  }
  function pageChapter(sid, cid) {
    var s = S.series.filter(function (x) { return x.id === sid; })[0];
    if (!s) return Promise.resolve('<div class="wrap"><div class="empty">Komik tidak ditemukan.</div></div>');
    return detail(s).then(function () {
      var list = ordered(s), idx = -1;
      list.forEach(function (c, i) { if (c.id === cid) idx = i; });
      var c = list[idx] || normCh({ id: cid }, 0);
      return pagesOf(s, c).then(function (pg) {
        var hist = store.get('fm_hist', []).filter(function (x) { return !(x.s === s.id); });
        hist.unshift({ s: s.id, c: c.id, st: s.title, ct: c.title }); store.set('fm_hist', hist.slice(0, 30));
        var older = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null, newer = idx > 0 ? list[idx - 1] : null;
        var url = function (x) { return '/chapter/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(x.id); };
        window._rd = { s: s, list: list, cur: c.id, older: older && url(older), newer: newer && url(newer) };
        return '<div class="rbar"><button class="ib" data-act="back-series" data-v="' + esc(s.id) + '" aria-label="Kembali">' + ic('back') + '</button><div class="tl"><b>' + esc(s.title) + '</b><span>' + esc(c.title) + '</span></div></div>' +
          '<div class="pages ' + (S.narrow ? 'narrow' : '') + '" id="pages">' + (pg.length ? pg.map(function (u) { return '<img src="' + esc(img(u)) + '" loading="lazy" alt="">'; }).join('') : '<div class="empty" style="margin:20px">Halaman chapter ini belum ada.</div>') + '</div>' +
          '<div class="tbar"><button data-act="rprev"' + (older ? '' : ' disabled') + '>' + ic('prev') + '<span>Lalu</span></button><button data-act="rlist">' + ic('list') + '<span>Chapter</span></button>' +
          '<button data-act="rauto" class="' + (auto ? 'on' : '') + '" id="autob">' + ic(auto ? 'pause' : 'play') + '<span>Auto</span></button><button data-act="rmode" class="' + (S.narrow ? 'on' : '') + '">' + ic('sliders') + '<span>Mode</span></button>' +
          '<button data-act="rnext"' + (newer ? '' : ' disabled') + '>' + ic('next') + '<span>Lanjut</span></button></div>';
      });
    });
  }

  /* ---------- router ---------- */
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
  function render() {
    var p = location.pathname, m;
    stopAuto();
    var done = function (html) { app.innerHTML = html; sheet.hidden = true; if (p.indexOf('/chapter/') !== 0) window.scrollTo(0, 0); if (S.nav === 'profil' && p === '/') fillAcc(); };
    load().then(function () {
      if ((m = p.match(/^\/chapter\/([^/]+)\/([^/]+)/))) return pageChapter(decodeURIComponent(m[1]), decodeURIComponent(m[2])).then(done);
      if ((m = p.match(/^\/series\/([^/]+)/))) return pageSeries(decodeURIComponent(m[1])).then(done);
      if (S.nav === 'pustaka') return done(pagePustaka());
      if (S.nav === 'komunitas') return done(pageKomunitas());
      if (S.nav === 'profil') return done(pageProfil());
      return done(pageHome());
    });
  }
  function go(u) { history.pushState({}, '', u); render(); }
  window.addEventListener('popstate', render);

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]');
    if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (a.getAttribute('data-go') === '/') { S.nav = 'home'; S.region = 'all'; S.q = ''; } return go(a.getAttribute('data-go')); }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act'), v = b.getAttribute('data-v'), r = window._rd;
    if (act === 'nav') { S.nav = v; S.q = ''; S.search = false; return location.pathname === '/' ? render() : go('/'); }
    if (act === 'region') { S.region = v; return render(); }
    if (act === 'search') { S.search = !S.search; render(); var q = document.getElementById('q'); if (q) q.focus(); return; }
    if (act === 'back') return history.length > 1 ? history.back() : go('/');
    if (act === 'back-series') return go('/series/' + encodeURIComponent(v));
    if (act === 'order') { S.order = S.order === 'desc' ? 'asc' : 'desc'; return render(); }
    if (act === 'bm') { var l = store.get('fm_bm', []), i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); store.set('fm_bm', l); return render(); }
    if (act === 'clear') { store.set('fm_bm', []); store.set('fm_hist', []); return render(); }
    if (act === 'logout') return fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' }).then(function () { location.href = '/'; });
    if (!r) return;
    if (act === 'rprev' && r.older) return go(r.older);
    if (act === 'rnext' && r.newer) return go(r.newer);
    if (act === 'rmode') { S.narrow = !S.narrow; var pg = document.getElementById('pages'); if (pg) pg.classList.toggle('narrow', S.narrow); return b.classList.toggle('on', S.narrow); }
    if (act === 'rauto') {
      if (auto) { stopAuto(); b.classList.remove('on'); b.querySelector('svg').innerHTML = I.play; }
      else { auto = setInterval(function () { window.scrollBy(0, 2); }, 16); b.classList.add('on'); b.querySelector('svg').innerHTML = I.pause; }
      return;
    }
    if (act === 'rlist') {
      sheet.innerHTML = '<div class="box">' + r.list.map(function (c) { return '<button class="it ' + (c.id === r.cur ? 'on' : '') + '" data-act="pick" data-v="' + esc(c.id) + '">' + esc(c.title) + '</button>'; }).join('') + '</div>';
      sheet.hidden = false; return;
    }
    if (act === 'pick') { return go('/chapter/' + encodeURIComponent(r.s.id) + '/' + encodeURIComponent(v)); }
  });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.hidden = true; });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') { S.q = e.target.value; var pos = e.target.selectionStart; render(); var q = document.getElementById('q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }
    if (e.target.id === 'cq') { S.cq = e.target.value; var p2 = e.target.selectionStart; render(); setTimeout(function () { var c = document.getElementById('cq'); if (c) { c.focus(); try { c.setSelectionRange(p2, p2); } catch (x) {} } }, 30); }
  });
  render();
})();
