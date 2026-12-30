/* FAHMZY MANGA: forum Komunitas. SQL: supabase/forum.sql */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var CATS = [
    { id: 'pengumuman', name: 'Pengumuman', art: 'mega' },
    { id: 'info-komik', name: 'Info Komik', art: 'book' },
    { id: 'tanya', name: 'Tanya', art: 'ask' },
    { id: 'teori', name: 'Teori', art: 'eye' },
    { id: 'rekomendasi', name: 'Rekomendasi', art: 'star' },
    { id: 'off-topic', name: 'Off-topic', art: 'chat' },
    { id: 'polling', name: 'Polling', art: 'poll' },
    { id: 'review', name: 'Review', art: 'review', baru: true }
  ];
  var HINT = {
    teori: 'Tulis teori kamu, sebut chapter yang jadi buktinya.',
    tanya: 'Tulis pertanyaanmu dengan jelas, biar pembaca lain bisa bantu.',
    rekomendasi: 'Sebut judul dan kenapa komik ini layak dibaca.',
    polling: 'Tulis pertanyaan polling, lalu isi minimal dua pilihan.',
    'off-topic': 'Ngobrol santai di luar topik komik.',
    review: 'Tulis kesanmu, tanpa spoiler besar kalau bisa.',
    'info-komik': 'Bagikan jadwal, status, atau kabar serial.',
    pengumuman: 'Tulis pengumuman resmi untuk pembaca.'
  };
  var state = { cat: '', post: null, sort: 'baru', q: '', posts: [], comments: [], counts: {}, err: '', admin: false, csort: 'baru', rules: false, menu: 0, composer: false, sticker: '', spoiler: false, image: null };
  var draft = null;
  var crop = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() { try { return JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e) { return null; } }
  function hdr(extra) {
    if (window.FZAuth && window.FZAuth.headers) return window.FZAuth.headers(extra || {});
    return Object.assign({ apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, extra || {});
  }
  async function rest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(BASE + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: hdr((opts && opts.headers) || {}) }));
    var txt = await res.text(), data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!res.ok) throw new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status));
    return data;
  }
  function catName(id) {
    var hit = CATS.filter(function (c) { return c.id === id; })[0];
    return hit ? hit.name : id;
  }
  function art(kind) {
    var common = 'fill="none" stroke="#64d8cb" stroke-width="2" stroke-linecap="round"';
    if (kind === 'book') return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M14 16h16v34H16a4 4 0 0 1-4-4V16z"/><path ' + common + ' d="M34 16h16v30a4 4 0 0 1-4 4H34"/></svg>';
    if (kind === 'ask') return '<svg viewBox="0 0 64 64"><circle ' + common + ' cx="32" cy="32" r="16"/><path ' + common + ' d="M28 28a4 4 0 1 1 6 3c-2 1-2 3-2 4"/><circle cx="32" cy="42" r="1.6" fill="#64d8cb"/></svg>';
    if (kind === 'eye') return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M10 32s8-12 22-12 22 12 22 12-8 12-22 12S10 32 10 32z"/><circle ' + common + ' cx="32" cy="32" r="5"/></svg>';
    if (kind === 'star') return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M32 12l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z"/></svg>';
    if (kind === 'poll') return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M18 44V28M32 44V18M46 44V24"/></svg>';
    if (kind === 'review') return '<svg viewBox="0 0 64 64"><rect ' + common + ' x="14" y="16" width="36" height="28" rx="4"/><path ' + common + ' d="M22 50l6-6h18"/></svg>';
    if (kind === 'mega') return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M16 28h8l16-8v24L24 36h-8z"/><path ' + common + ' d="M44 26c4 3 4 9 0 12"/></svg>';
    return '<svg viewBox="0 0 64 64"><path ' + common + ' d="M16 20h32v20H28l-8 8v-8h-4z"/></svg>';
  }
  function frameUrl(id) {
    var list = window.FZ_FRAMES || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i].image || list[i].thumb || '';
    return '';
  }
  function ava(p) {
    var ini = esc(String((p && p.display_name) || '?').charAt(0).toUpperCase());
    var face = p && p.avatar && /^https:\/\//.test(p.avatar) ? '<img src="' + esc(p.avatar) + '" alt="">' : ini;
    var fr = frameUrl(p && p.frame);
    return '<span class="ff-ava">' + face + (fr ? '<img class="ff-frame" src="' + esc(fr) + '" alt="">' : '') + '</span>';
  }
  function when(iso, edited) {
    var d = new Date(iso);
    var t = d.getDate() + '/' + (d.getMonth() + 1);
    return t + (edited ? ' (edited)' : '');
  }
  function mount() { return document.getElementById('fzForumMount'); }

  async function refreshAdmin() {
    if (!window.FZAuth || !window.FZAuth.token()) { state.admin = false; return; }
    try { state.admin = (await rest('rpc/fahmzy_is_admin', { method: 'POST', body: '{}' })) === true; } catch (e) { state.admin = false; }
  }

  async function loadCounts() {
    var rows = await rest('fahmzy_forum_posts?select=category&deleted=eq.false');
    var counts = {};
    (rows || []).forEach(function (r) { counts[r.category] = (counts[r.category] || 0) + 1; });
    state.counts = counts;
  }

  async function loadPosts() {
    var q = 'fahmzy_forum_posts?category=eq.' + encodeURIComponent(state.cat) + '&deleted=eq.false&select=*&order=pinned.desc,created_at.desc&limit=40';
    if (state.q) q += '&or=(title.ilike.*' + encodeURIComponent(state.q) + '*,body.ilike.*' + encodeURIComponent(state.q) + '*)';
    var rows = await rest(q);
    var ids = (rows || []).map(function (p) { return p.id; });
    var likes = ids.length ? await rest('fahmzy_forum_likes?post_id=in.(' + ids.join(',') + ')&select=post_id,owner_id') : [];
    var comments = ids.length ? await rest('fahmzy_forum_comments?post_id=in.(' + ids.join(',') + ')&deleted=eq.false&select=post_id') : [];
    (rows || []).forEach(function (p) {
      p.likes = (likes || []).filter(function (l) { return l.post_id === p.id; }).length;
      p.comments = (comments || []).filter(function (c) { return c.post_id === p.id; }).length;
    });
    if (state.sort === 'hot') rows.sort(function (a, b) { return (b.likes + b.comments) - (a.likes + a.comments) || (b.pinned - a.pinned); });
    state.posts = rows || [];
  }

  function slider(images, spoiler) {
    if (!images || !images.length) return '';
    if (spoiler) return '<button type="button" class="ff-spoiler" data-ff="reveal">Spoiler. Ketuk untuk melihat gambar.</button>';
    return '<div class="ff-slider" data-i="0"><img src="' + esc(images[0]) + '" alt=""><span>1/' + images.length + '</span>' +
      (images.length > 1 ? '<button type="button" data-ff="slide" data-d="-1">‹</button><button type="button" data-ff="slide" data-d="1">›</button>' : '') +
      (images.length > 1 ? '<div class="ff-dots">' + images.map(function (_, n) { return '<i class="' + (n === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') + '</div>';
  }

  function postCard(p, detail) {
    var excerpt = String(p.body || '');
    var long = !detail && excerpt.length > 140;
    if (long) excerpt = excerpt.slice(0, 140);
    return '<article class="ff-card" data-id="' + p.id + '">' +
      (p.pinned ? '<div class="ff-pin">PINNED</div>' : '') +
      '<div class="ff-author">' + ava(p) + '<b>' + esc(p.display_name) + '</b>' + (window.FZBadges ? window.FZBadges.inline(window.FZBadges.forOwner(p.owner_id)) : '') + '</div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<div class="ff-meta"><span>' + esc(catName(p.category)) + '</span><span>' + esc(when(p.created_at, p.edited_at)) + '</span></div>' +
      '<p>' + esc(excerpt) + (long ? ' <button type="button" data-ff="open" data-id="' + p.id + '">Selengkapnya</button>' : '') + '</p>' +
      slider(p.images, p.spoiler && !p._open) +
      (p.comic_title ? '<a class="ff-comic" href="/series/' + encodeURIComponent(p.comic_id || p.comic_title || '') + '" data-go="/series/' + encodeURIComponent(p.comic_id || p.comic_title || '') + '"><span>' + esc(p.comic_title) + '</span><b>Baca</b></a>' : '') +
      '<div class="ff-acts"><button type="button" class="' + (p.liked ? 'on' : '') + '" data-ff="like" data-id="' + p.id + '">Suka ' + (p.likes || 0) + '</button><button type="button" data-ff="open" data-id="' + p.id + '">Komentar ' + (p.comments || 0) + '</button>' +
      (state.admin ? '<button type="button" data-ff="pin" data-id="' + p.id + '">' + (p.pinned ? 'Lepas pin' : 'Pin') + '</button><button type="button" data-ff="del" data-id="' + p.id + '">Hapus</button>' : '') +
      '</div></article>';
  }

  function paintHome() {
    var box = mount();
    if (!box) return;
    box.innerHTML = '<div class="ff-grid">' + CATS.map(function (c) {
      return '<button type="button" class="ff-cat" data-ff="cat" data-id="' + c.id + '"><span class="ff-art">' + art(c.art) + '</span><b>' + esc(c.name) + '</b><small>' + (state.counts[c.id] || 0) + ' post</small>' + (c.baru ? '<i>baru</i>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function paintCat() {
    var box = mount();
    if (!box) return;
    var h = '<div class="ff-bar"><button type="button" data-ff="home">Kembali</button><b>' + esc(catName(state.cat)) + '</b><button type="button" data-ff="write">+ Tulis</button></div>' +
      '<input class="ff-search" id="ffSearch" placeholder="Cari di ' + esc(catName(state.cat)) + '..." value="' + esc(state.q) + '">' +
      '<div class="ff-sort"><button type="button" data-ff="sort" data-v="hot" class="' + (state.sort === 'hot' ? 'on' : '') + '">Hot</button><button type="button" data-ff="sort" data-v="baru" class="' + (state.sort === 'baru' ? 'on' : '') + '">Baru</button></div>';
    if (state.err) h += '<div class="ff-note">' + esc(state.err) + '</div>';
    h += state.posts.length ? state.posts.map(function (p) { return postCard(p, false); }).join('') : '<div class="ff-note">Belum ada post di kategori ini.</div>';
    box.innerHTML = h;
  }

  function commentHtml(c) {
    var uid = window.FZAuth && window.FZAuth.uid && window.FZAuth.uid();
    var mine = uid && c.owner_id === uid;
    return '<div class="ff-comment' + (c.parent_id ? ' reply' : '') + '">' + ava(c) + '<div><div class="ff-author"><b>' + esc(c.display_name) + '</b>' + (window.FZBadges ? window.FZBadges.inline(window.FZBadges.forOwner(c.owner_id)) : '') + '<span>' + esc(when(c.created_at)) + '</span>' + (c.pinned ? '<i class="ff-pin">PINNED</i>' : '') + '<button type="button" data-ff="cmenu" data-id="' + c.id + '">...</button></div>' +
      (c.spoiler && !c._open ? '<button type="button" data-ff="creveal" data-id="' + c.id + '">Spoiler. Ketuk untuk melihat.</button>' : '<p>' + esc(c.body) + '</p>') +
      (c.sticker ? '<img class="ff-stk" src="/stickers/twemoji/' + esc(c.sticker) + '.svg" alt="">' : '') +
      (c.image_url ? '<img class="ff-cimg" src="' + esc(c.image_url) + '" alt="">' : '') +
      '<div class="ff-votes"><button type="button" data-ff="up" data-id="' + c.id + '">▲</button><b>' + (c.score || 0) + '</b><button type="button" data-ff="down" data-id="' + c.id + '">▼</button><button type="button" data-ff="reply" data-id="' + c.id + '">Balas</button></div>' +
      (state.menu === c.id ? '<div class="ff-cmenu"><button type="button" data-ff="report" data-id="' + c.id + '">Laporkan</button>' + (mine || state.admin ? '<button type="button" data-ff="delc" data-id="' + c.id + '">Hapus</button>' : '') + (state.admin ? '<button type="button" data-ff="pin-c" data-id="' + c.id + '">' + (c.pinned ? 'Lepas pin' : 'Pin') + '</button>' : '') + '</div>' : '') +
      '</div></div>';
  }

  function paintPost() {
    var box = mount();
    var p = state.post;
    if (!box || !p) return;
    var h = '<div class="ff-bar"><button type="button" data-ff="cat" data-id="' + esc(p.category) + '">Kembali</button><b>Post</b></div>' + postCard(p, true);
    h += '<div class="ff-rules"><button type="button" data-ff="rules">Rules Komentar FAHMZY</button>' + (state.rules ? '<ul><li>Hormati sesama</li><li>No politik</li><li>No konten cabul</li><li>No spoiler ending (pakai tag spoiler)</li><li>No spam</li><li>No promosi/judol/link mencurigakan</li></ul><p class="ff-ban">Pelanggaran bisa kena ban.</p>' : '') + '</div>';
    h += '<div class="ff-csort"><b>' + state.comments.length + ' komentar</b><select id="ffCSort"><option value="baru"' + (state.csort === 'baru' ? ' selected' : '') + '>Paling baru</option><option value="top"' + (state.csort === 'top' ? ' selected' : '') + '>Terpopuler</option><option value="lama"' + (state.csort === 'lama' ? ' selected' : '') + '>Terlama</option></select></div>';
    var ordered = state.comments.slice();
    if (state.csort === 'lama') ordered.sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
    else if (state.csort === 'top') ordered.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
    else ordered.sort(function (a, b) { return (b.pinned - a.pinned) || (new Date(b.created_at) - new Date(a.created_at)); });
    var roots = ordered.filter(function (c) { return !c.parent_id; });
    h += '<div class="ff-comments">' + (roots.length ? roots.map(function (c) {
      return commentHtml(c) + ordered.filter(function (r) { return r.parent_id === c.id; }).map(commentHtml).join('');
    }).join('') : '<div class="ff-note">Belum ada komentar.</div>') + '</div>';
    h += '<button type="button" class="ff-copen" data-ff="copen">' + (state.replyTo ? 'Balas komentar...' : 'Tulis komentar...') + '</button>';
    box.innerHTML = h;
  }

  async function openPost(id) {
    var rows = await rest('fahmzy_forum_posts?id=eq.' + encodeURIComponent(id) + '&select=*');
    state.post = rows && rows[0];
    if (!state.post) return;
    var likes = await rest('fahmzy_forum_likes?post_id=eq.' + state.post.id + '&select=owner_id');
    state.comments = await rest('fahmzy_forum_comments?post_id=eq.' + state.post.id + '&deleted=eq.false&select=*&order=created_at.asc') || [];
    var votes = state.comments.length ? await rest('fahmzy_forum_comment_votes?comment_id=in.(' + state.comments.map(function (c) { return c.id; }).join(',') + ')&select=comment_id,owner_id,value') || [] : [];
    var uid = window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '';
    state.post.likes = (likes || []).length;
    state.post.liked = !!(uid && (likes || []).some(function (l) { return l.owner_id === uid; }));
    state.post.comments = state.comments.length;
    state.comments.forEach(function (c) {
      var mine = votes.filter(function (v) { return v.comment_id === c.id; });
      c.score = mine.reduce(function (n, v) { return n + Number(v.value || 0); }, 0);
      c.myVote = uid ? ((mine.filter(function (v) { return v.owner_id === uid; })[0] || {}).value || 0) : 0;
    });
    if (window.FZBadges) {
      var owners = [state.post.owner_id].concat(state.comments.map(function (c) { return c.owner_id; }));
      try { await window.FZBadges.load(owners); } catch (e) {}
    }
    if (state.post.category === 'polling') {
      state.post.options = await rest('fahmzy_forum_poll_options?post_id=eq.' + state.post.id + '&select=*&order=sort.asc') || [];
      state.post.votes = await rest('fahmzy_forum_poll_votes?post_id=eq.' + state.post.id + '&select=*') || [];
    }
    paintPost();
    if (state.post.category === 'polling') paintPoll();
  }

  function paintPoll() {
    var box = mount();
    if (!box || !state.post || !state.post.options) return;
    var total = (state.post.votes || []).length;
    var html = '<div class="ff-poll">' + state.post.options.map(function (o) {
      var n = (state.post.votes || []).filter(function (v) { return v.option_id === o.id; }).length;
      var pct = total ? Math.round(n / total * 100) : 0;
      return '<button type="button" data-ff="vote" data-id="' + o.id + '"><span>' + esc(o.label) + '</span><b>' + pct + '%</b></button>';
    }).join('') + '</div>';
    box.insertAdjacentHTML('beforeend', html);
  }

  function validDraft() {
    if (!draft) return false;
    if (!draft.title || draft.title.trim().length < 3) return false;
    if (!draft.body || draft.body.trim().length < 1) return false;
    if (draft.type === 'polling') {
      var opts = draft.poll.filter(function (x) { return String(x || '').trim(); });
      if (opts.length < 2) return false;
    }
    return true;
  }

  function openWrite(cat) {
    var u = user();
    if (!u || !window.FZAuth || !window.FZAuth.uid()) { state.err = 'Masuk dulu untuk menulis post.'; paintCat(); return; }
    draft = { type: cat && cat !== 'pengumuman' ? cat : 'teori', comic: null, title: '', body: '', images: [], spoiler: false, poll: ['', ''], pick: false };
    if (cat === 'pengumuman' && state.admin) draft.type = 'pengumuman';
    paintWrite();
  }

  function paintWrite() {
    var old = document.getElementById('ffWrite');
    if (old) old.remove();
    if (!draft) return;
    var types = ['teori', 'tanya', 'rekomendasi', 'polling', 'off-topic', 'review', 'info-komik'].concat(state.admin ? ['pengumuman'] : []);
    var el = document.createElement('div');
    el.id = 'ffWrite';
    el.className = 'ff-write';
    el.innerHTML = '<div class="ff-write-top"><button type="button" data-ff="close-write">Tutup</button><b>Post baru</b><button type="button" data-ff="submit" ' + (validDraft() ? '' : 'disabled') + '>Post</button></div>' +
      '<div class="ff-step">1 · Jenis post</div><div class="ff-chips">' + types.map(function (t) { return '<button type="button" data-ff="type" data-v="' + t + '" class="' + (draft.type === t ? 'on' : '') + '">' + esc(catName(t)) + '</button>'; }).join('') + '</div>' +
      '<div class="ff-step">2 · Komik yang dibahas</div><div class="ff-comic-pick">' + (draft.comic ? '<span>' + esc(draft.comic.title) + '</span><button type="button" data-ff="comic-pick">Ganti</button>' : '<button type="button" data-ff="comic-pick">Pilih komik</button>') + '</div>' +
      (draft.pick ? '<input id="ffComicQ" placeholder="Cari komik"><div id="ffComicList"></div>' : '') +
      '<div class="ff-step">3 · Isi</div><input id="ffTitle" maxlength="80" placeholder="Judul singkat" value="' + esc(draft.title) + '">' +
      '<textarea id="ffBody" maxlength="4000" placeholder="' + esc(HINT[draft.type] || '') + '">' + esc(draft.body) + '</textarea>' +
      '<div class="ff-tip">Tip: judul singkat, isi yang jelas, dan tandai spoiler kalau perlu.</div>' +
      (draft.type === 'polling' ? '<div class="ff-poll-edit">' + draft.poll.map(function (v, i) { return '<input data-poll="' + i + '" maxlength="60" placeholder="Pilihan ' + (i + 1) + '" value="' + esc(v) + '">'; }).join('') + (draft.poll.length < 6 ? '<button type="button" data-ff="poll-add">+ Pilihan</button>' : '') + '</div>' : '') +
      '<div class="ff-write-acts"><button type="button" data-ff="images">Gambar (' + draft.images.length + '/4)</button><button type="button" data-ff="spoiler" class="' + (draft.spoiler ? 'on' : '') + '">Tandai spoiler</button></div>' +
      '<input id="ffFiles" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>';
    document.body.appendChild(el);
    if (draft.pick) fillComicPick('');
  }

  function fillComicPick(q) {
    var box = document.getElementById('ffComicList');
    if (!box) return;
    var list = window.ALL_SERIES || window.__FAHMZY_CATALOG_ITEMS || [];
    var query = String(q || '').toLowerCase();
    box.innerHTML = list.filter(function (s) { return !query || String(s.title || '').toLowerCase().indexOf(query) >= 0; }).slice(0, 8).map(function (s) {
      return '<button type="button" data-ff="comic" data-id="' + esc(s.id) + '">' + esc(s.title) + '</button>';
    }).join('');
  }

  function paintImages() {
    var old = document.getElementById('ffImages');
    if (old) old.remove();
    if (!draft) return;
    var i = draft.edit || 0;
    var img = draft.images[i];
    var el = document.createElement('div');
    el.id = 'ffImages';
    el.className = 'ff-write';
    el.innerHTML = '<div class="ff-write-top"><button type="button" data-ff="close-images">Tutup</button><b>Atur gambar</b><span>Gambar ' + (img ? i + 1 : 0) + ' dari ' + draft.images.length + '</span></div>' +
      (img ? '<button type="button" class="ff-preview" data-ff="crop"><img src="' + esc(img.url) + '" alt=""><span>Ketuk untuk potong</span></button>' : '<div class="ff-note">Belum ada gambar.</div>') +
      '<div class="ff-write-acts"><button type="button" data-ff="crop">Potong</button><button type="button" data-ff="rotate">Putar</button><button type="button" data-ff="drop-image">Hapus</button><button type="button" data-ff="spoiler" class="' + (draft.spoiler ? 'on' : '') + '">Tandai spoiler</button></div>' +
      '<div class="ff-thumbs" id="ffThumbs">' + draft.images.map(function (im, n) { return '<button type="button" draggable="true" data-ff="edit" data-i="' + n + '" class="' + (n === i ? 'on' : '') + '"><img src="' + esc(im.url) + '" alt=""></button>'; }).join('') + (draft.images.length < 4 ? '<button type="button" data-ff="add-image">+</button>' : '') + '</div>';
    document.body.appendChild(el);
  }

  function paintCrop() {
    var old = document.getElementById('ffCrop');
    if (old) old.remove();
    if (!crop) return;
    var el = document.createElement('div');
    el.id = 'ffCrop';
    el.className = 'ff-write';
    el.innerHTML = '<div class="ff-write-top"><button type="button" data-ff="crop-reset">Reset</button><b>Potong gambar</b><button type="button" data-ff="crop-apply">Terapkan</button></div>' +
      '<div class="ff-crop" id="ffCropStage"><img src="' + esc(crop.url) + '" alt=""><div class="ff-crop-box" id="ffCropBox"><i></i><i></i><i></i><i></i></div></div>' +
      '<div class="ff-chips">' + ['Original', '1:1', '4:5', '16:9', 'Bebas'].map(function (r) { return '<button type="button" data-ff="ratio" data-v="' + r + '" class="' + (crop.ratio === r ? 'on' : '') + '">' + r + '</button>'; }).join('') + '</div>';
    document.body.appendChild(el);
    placeCrop();
    bindCrop();
  }

  function placeCrop() {
    var box = document.getElementById('ffCropBox');
    if (!box || !crop) return;
    box.style.left = crop.x + '%';
    box.style.top = crop.y + '%';
    box.style.width = crop.w + '%';
    box.style.height = crop.h + '%';
  }

  function bindCrop() {
    var stage = document.getElementById('ffCropStage');
    var box = document.getElementById('ffCropBox');
    if (!stage || !box) return;
    var mode = '';
    function pos(e) {
      var r = stage.getBoundingClientRect();
      var t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) / r.width * 100, y: (t.clientY - r.top) / r.height * 100 };
    }
    function down(e) {
      var p = pos(e);
      mode = e.target && e.target.tagName === 'I' ? 'resize' : 'move';
      crop.sx = p.x; crop.sy = p.y; crop.ox = crop.x; crop.oy = crop.y; crop.ow = crop.w; crop.oh = crop.h;
    }
    function move(e) {
      if (!mode) return;
      var p = pos(e);
      if (mode === 'move') {
        crop.x = Math.max(0, Math.min(100 - crop.w, crop.ox + p.x - crop.sx));
        crop.y = Math.max(0, Math.min(100 - crop.h, crop.oy + p.y - crop.sy));
      } else {
        crop.w = Math.max(12, Math.min(100 - crop.x, crop.ow + p.x - crop.sx));
        crop.h = Math.max(12, Math.min(100 - crop.y, crop.oh + p.y - crop.sy));
        applyRatio();
      }
      placeCrop();
    }
    function up() { mode = ''; }
    stage.onpointerdown = down;
    stage.onpointermove = move;
    stage.onpointerup = up;
  }

  function applyRatio() {
    if (!crop || crop.ratio === 'Bebas' || crop.ratio === 'Original') return;
    var map = { '1:1': 1, '4:5': 4 / 5, '16:9': 16 / 9 };
    var r = map[crop.ratio];
    if (!r) return;
    crop.h = Math.min(100 - crop.y, crop.w / r);
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = url;
    });
  }

  async function rotateCurrent() {
    var img = draft.images[draft.edit || 0];
    if (!img) return;
    var im = await loadImage(img.url);
    var c = document.createElement('canvas');
    c.width = im.height; c.height = im.width;
    var x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate(Math.PI / 2);
    x.drawImage(im, -im.width / 2, -im.height / 2);
    var blob = await new Promise(function (resolve) { c.toBlob(resolve, 'image/jpeg', 0.86); });
    img.blob = blob;
    img.url = URL.createObjectURL(blob);
    paintImages();
  }

  async function applyCrop() {
    var img = draft.images[draft.edit || 0];
    if (!img || !crop) return;
    var im = await loadImage(img.url);
    var sx = im.width * crop.x / 100, sy = im.height * crop.y / 100, sw = im.width * crop.w / 100, sh = im.height * crop.h / 100;
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw));
    c.height = Math.max(1, Math.round(sh));
    c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
    var blob = await new Promise(function (resolve) { c.toBlob(resolve, 'image/jpeg', 0.86); });
    img.blob = blob;
    img.url = URL.createObjectURL(blob);
    if ((draft.edit || 0) === 0) draft.ratio = crop.ratio;
    crop = null;
    var old = document.getElementById('ffCrop');
    if (old) old.remove();
    paintImages();
  }

  async function uploadImages() {
    var uid = window.FZAuth.uid();
    var urls = [];
    for (var i = 0; i < draft.images.length; i++) {
      var blob = draft.images[i].blob;
      var name = uid + '/' + Date.now().toString(36) + '-' + i + '.jpg';
      var f = window.__FZ_RAW_FETCH__ || window.fetch;
      var res = await f(BASE + '/storage/v1/object/fahmzy-forum/' + name, { method: 'POST', headers: hdr({ 'Content-Type': 'image/jpeg' }), body: blob });
      if (!res.ok) throw new Error('Gambar belum bisa diunggah.');
      urls.push(BASE + '/storage/v1/object/public/fahmzy-forum/' + name);
    }
    return urls;
  }

  async function submitPost() {
    if (!validDraft()) return;
    var u = user();
    try {
      var urls = await uploadImages();
      var rows = await rest('fahmzy_forum_posts', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({
        category: draft.type, title: draft.title.trim(), body: draft.body.trim(),
        comic_id: draft.comic ? String(draft.comic.id) : null,
        comic_title: draft.comic ? draft.comic.title : null,
        comic_cover: draft.comic && /^https:\/\//.test(draft.comic.cover || '') ? draft.comic.cover : null,
        images: urls, spoiler: !!draft.spoiler, owner_id: window.FZAuth.uid(),
        user_key: u.user_key || null, display_name: String(u.name || u.username || 'Pembaca').slice(0, 40),
        username: u.username || null, avatar: /^https:\/\//.test(u.avatar || '') ? u.avatar : null, frame: u.frame || null
      }) });
      var post = rows && rows[0];
      if (post && draft.type === 'polling') {
        var opts = draft.poll.map(function (x) { return String(x || '').trim(); }).filter(Boolean).slice(0, 6);
        await rest('fahmzy_forum_poll_options', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(opts.map(function (label, i) { return { post_id: post.id, label: label, sort: i }; })) });
      }
      draft = null;
      var w = document.getElementById('ffWrite'); if (w) w.remove();
      state.cat = post ? post.category : state.cat;
      await loadPosts();
      paintCat();
    } catch (e) {
      state.err = e.message || 'Post belum terkirim.';
      paintWrite();
    }
  }

  async function sync() {
    var nav = window.__fzNav ? window.__fzNav() : {};
    var box = mount();
    if (!box || nav.nav !== 'komunitas') return;
    await refreshAdmin();
    try {
      if (state.post) await openPost(state.post.id);
      else if (state.cat) { await loadPosts(); paintCat(); }
      else { await loadCounts(); paintHome(); }
    } catch (e) {
      box.innerHTML = '<div class="ff-note">Forum belum bisa dimuat. ' + esc(e.message || '') + '</div>';
    }
  }

  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-ff]');
    if (!b) return;
    var a = b.getAttribute('data-ff');
    try {
      if (a === 'cat') { state.cat = b.getAttribute('data-id'); state.post = null; state.q = ''; await loadPosts(); paintCat(); }
      else if (a === 'home') { state.cat = ''; state.post = null; await loadCounts(); paintHome(); }
      else if (a === 'sort') { state.sort = b.getAttribute('data-v'); await loadPosts(); paintCat(); }
      else if (a === 'open') { await openPost(b.getAttribute('data-id')); }
      else if (a === 'write') openWrite(state.cat);
      else if (a === 'close-write') { draft = null; var w = document.getElementById('ffWrite'); if (w) w.remove(); }
      else if (a === 'type') { draft.type = b.getAttribute('data-v'); paintWrite(); }
      else if (a === 'comic-pick') { draft.pick = !draft.pick; paintWrite(); }
      else if (a === 'comic') {
        var hit = (window.ALL_SERIES || []).filter(function (s) { return String(s.id) === b.getAttribute('data-id'); })[0];
        draft.comic = hit || null; draft.pick = false; paintWrite();
      }
      else if (a === 'spoiler') { draft.spoiler = !draft.spoiler; if (document.getElementById('ffImages')) paintImages(); else paintWrite(); }
      else if (a === 'poll-add') { draft.poll.push(''); paintWrite(); }
      else if (a === 'images') { draft.edit = 0; paintImages(); }
      else if (a === 'close-images') { var im = document.getElementById('ffImages'); if (im) im.remove(); paintWrite(); }
      else if (a === 'add-image') { var inp = document.getElementById('ffFiles'); if (inp) inp.click(); }
      else if (a === 'edit') { draft.edit = Number(b.getAttribute('data-i')) || 0; paintImages(); }
      else if (a === 'drop-image') { draft.images.splice(draft.edit || 0, 1); draft.edit = 0; paintImages(); }
      else if (a === 'rotate') await rotateCurrent();
      else if (a === 'crop') {
        var cur = draft.images[draft.edit || 0];
        if (!cur) return;
        crop = { url: cur.url, x: 8, y: 8, w: 84, h: 84, ratio: draft.ratio || 'Original' };
        paintCrop();
      }
      else if (a === 'ratio') { crop.ratio = b.getAttribute('data-v'); applyRatio(); paintCrop(); }
      else if (a === 'crop-reset') { crop.x = 8; crop.y = 8; crop.w = 84; crop.h = 84; crop.ratio = 'Original'; paintCrop(); }
      else if (a === 'crop-apply') await applyCrop();
      else if (a === 'submit') await submitPost();
      else if (a === 'reveal') { state.posts.concat(state.post ? [state.post] : []).forEach(function (p) { p._open = true; }); if (state.post) paintPost(); else paintCat(); }
      else if (a === 'like') {
        if (!window.FZAuth || !window.FZAuth.uid()) return;
        var likeId = Number(b.getAttribute('data-id'));
        var target = (state.post && state.post.id === likeId) ? state.post : state.posts.filter(function (p) { return p.id === likeId; })[0];
        if (target) { target.liked = !target.liked; target.likes = Math.max(0, (target.likes || 0) + (target.liked ? 1 : -1)); if (state.post) paintPost(); else paintCat(); }
        var uidLike = window.FZAuth.uid();
        if (target && !target.liked) await rest('fahmzy_forum_likes?post_id=eq.' + likeId + '&owner_id=eq.' + encodeURIComponent(uidLike), { method: 'DELETE' });
        else await rest('fahmzy_forum_likes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ post_id: likeId, owner_id: uidLike }) });
        if (state.post) await openPost(state.post.id); else { await loadPosts(); paintCat(); }
      }
      else if (a === 'rules') { state.rules = !state.rules; paintPost(); }
      else if (a === 'cmenu') { state.menu = state.menu === Number(b.getAttribute('data-id')) ? 0 : Number(b.getAttribute('data-id')); paintPost(); }
      else if (a === 'creveal') { state.comments.forEach(function (c) { if (String(c.id) === b.getAttribute('data-id')) c._open = true; }); paintPost(); }
      else if (a === 'copen') { openComposer(); }
      else if (a === 'up' || a === 'down') { await voteComment(Number(b.getAttribute('data-id')), a === 'up' ? 1 : -1); }
      else if (a === 'report') {
        if (!window.FZAuth || !window.FZAuth.uid()) return;
        await rest('fahmzy_forum_reports', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ comment_id: Number(b.getAttribute('data-id')), owner_id: window.FZAuth.uid(), reason: 'dilaporkan' }) });
        state.menu = 0; paintPost();
      }
      else if (a === 'pin-c') {
        var pc = state.comments.filter(function (c) { return String(c.id) === b.getAttribute('data-id'); })[0];
        if (pc) await rest('fahmzy_forum_comments?id=eq.' + pc.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ pinned: !pc.pinned }) });
        await openPost(state.post.id);
      }
      else if (a === 'sticker-open') { paintStickers(); }
      else if (a === 'sticker') { state.sticker = b.getAttribute('data-id'); var olds = document.getElementById('ffStickers'); if (olds) olds.remove(); openComposer(); }
      else if (a === 'sticker-fav') {
        var favs = [];
        try { favs = JSON.parse(localStorage.getItem('fz_sticker_fav') || '[]'); } catch (e) {}
        var sid = b.getAttribute('data-id');
        favs = favs.indexOf(sid) >= 0 ? favs.filter(function (x) { return x !== sid; }) : favs.concat([sid]);
        localStorage.setItem('fz_sticker_fav', JSON.stringify(favs));
        paintStickers();
      }
      else if (a === 'spoiler-c') { state.spoiler = !state.spoiler; openComposer(); }
      else if (a === 'mention-c') {
        var cin = document.getElementById('ffCBody');
        if (cin) cin.value += (cin.value && !/\s$/.test(cin.value) ? ' ' : '') + '@';
      }
      else if (a === 'link-c') {
        var url = prompt('Tempel tautan');
        var cin2 = document.getElementById('ffCBody');
        if (url && cin2) cin2.value += (cin2.value ? ' ' : '') + url;
      }
      else if (a === 'image-c') { var fi = document.getElementById('ffCFile'); if (fi) fi.click(); }
      else if (a === 'pin') {
        var post = state.posts.filter(function (p) { return String(p.id) === b.getAttribute('data-id'); })[0] || state.post;
        await rest('fahmzy_forum_posts?id=eq.' + post.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ pinned: !post.pinned }) });
        if (state.post) await openPost(state.post.id); else { await loadPosts(); paintCat(); }
      }
      else if (a === 'del') {
        await rest('fahmzy_forum_posts?id=eq.' + b.getAttribute('data-id'), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ deleted: true }) });
        state.post = null; await loadPosts(); paintCat();
      }
      else if (a === 'reply') { state.replyTo = Number(b.getAttribute('data-id')); openComposer(); }
      else if (a === 'delc') {
        await rest('fahmzy_forum_comments?id=eq.' + b.getAttribute('data-id'), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ deleted: true }) });
        await openPost(state.post.id);
      }
      else if (a === 'slide') {
        var sliderEl = b.parentNode;
        var card = sliderEl.closest('.ff-card');
        var post = state.posts.filter(function (p) { return String(p.id) === card.getAttribute('data-id'); })[0] || state.post;
        var i = (Number(sliderEl.getAttribute('data-i')) + Number(b.getAttribute('data-d')) + post.images.length) % post.images.length;
        sliderEl.setAttribute('data-i', i);
        sliderEl.querySelector('img').src = post.images[i];
        sliderEl.querySelector('span').textContent = (i + 1) + '/' + post.images.length;
        sliderEl.querySelectorAll('.ff-dots i').forEach(function (dot, n) { dot.classList.toggle('on', n === i); });
      }
    } catch (err) {
      state.err = err.message || 'Gagal.';
      if (state.cat && !state.post) paintCat();
    }
  });

  document.addEventListener('input', function (e) {
    if (!e.target) return;
    if (e.target.id === 'ffSearch') { state.q = e.target.value; loadPosts().then(paintCat); }
    if (e.target.id === 'ffTitle' && draft) { draft.title = e.target.value; var btn = document.querySelector('#ffWrite [data-ff="submit"]'); if (btn) btn.disabled = !validDraft(); }
    if (e.target.id === 'ffBody' && draft) { draft.body = e.target.value; var btn2 = document.querySelector('#ffWrite [data-ff="submit"]'); if (btn2) btn2.disabled = !validDraft(); }
    if (e.target.id === 'ffComicQ') fillComicPick(e.target.value);
    if (e.target.getAttribute && e.target.getAttribute('data-poll') != null && draft) draft.poll[Number(e.target.getAttribute('data-poll'))] = e.target.value;
  });
  document.addEventListener('focusin', function (e) {
    if (!draft || !e.target || (e.target.id !== 'ffBody' && e.target.id !== 'ffTitle')) return;
    if (document.getElementById('ffEditor')) return;
    var sheet = document.createElement('div');
    sheet.id = 'ffEditor';
    sheet.className = 'ff-editor';
    sheet.innerHTML = '<div class="ff-write-top"><b>Editor</b><button type="button" data-ff="editor-done">Selesai</button></div><textarea id="ffEditorBody">' + esc(draft.body) + '</textarea>';
    document.body.appendChild(sheet);
  });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-ff') === 'editor-done') {
      var ta = document.getElementById('ffEditorBody');
      if (ta && draft) draft.body = ta.value;
      var ed = document.getElementById('ffEditor'); if (ed) ed.remove();
      paintWrite();
    }
  });
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'ffFiles' || !draft) return;
    Array.from(e.target.files || []).slice(0, 4 - draft.images.length).forEach(function (f) {
      if (f.size > 5 * 1024 * 1024) { state.err = 'Gambar maksimal 5 MB.'; return; }
      draft.images.push({ blob: f, url: URL.createObjectURL(f) });
    });
    paintImages();
  });
  function openComposer() {
    var old = document.getElementById('ffComposer');
    if (old) old.remove();
    if (!window.FZAuth || !window.FZAuth.uid()) { state.err = 'Masuk dulu untuk berkomentar.'; paintPost(); return; }
    var el = document.createElement('div');
    el.id = 'ffComposer';
    el.className = 'ff-composer';
    el.innerHTML = '<div class="ff-write-top"><b>' + (state.replyTo ? 'Balas' : 'Komentar') + '</b><button type="button" data-ff="cclose">Tutup</button></div>' +
      (state.sticker ? '<img class="ff-stk" src="/stickers/twemoji/' + esc(state.sticker) + '.svg" alt="">' : '') +
      '<textarea id="ffCBody" maxlength="1000" placeholder="Tulis komentar..."></textarea>' +
      '<div class="ff-ctools"><button type="button" data-ff="image-c">Gambar</button><button type="button" data-ff="mention-c">@</button><button type="button" data-ff="spoiler-c">' + (state.spoiler ? 'Spoiler aktif' : 'Spoiler') + '</button><button type="button" data-ff="link-c">Tautan</button><button type="button" data-ff="sticker-open">Stiker</button><button type="button" data-ff="csend">Kirim</button></div>' +
      '<input id="ffCFile" type="file" accept="image/jpeg,image/png,image/webp" hidden>';
    document.body.appendChild(el);
  }
  function paintStickers() {
    var old = document.getElementById('ffStickers');
    if (old) old.remove();
    var favs = [];
    try { favs = JSON.parse(localStorage.getItem('fz_sticker_fav') || '[]'); } catch (e) {}
    var all = ['1f600','1f603','1f604','1f601','1f606','1f605','1f923','1f602','1f642','1f60a','1f60d','1f970','1f44d','1f44e','1f44f','1f64c','1f91d','1f44b','2764','1f495','1f431','1f436','1f98a','1f43b','1f355','1f354','1f370','2615'];
    var el = document.createElement('div');
    el.id = 'ffStickers';
    el.className = 'ff-composer';
    el.innerHTML = '<div class="ff-write-top"><b>Cari stiker</b><button type="button" data-ff="sticker-close">Tutup</button></div><input id="ffStickerQ" placeholder="Cari stiker"><div class="ff-stabs"><button type="button" data-ff="stab" data-v="fav">Favorit</button><button type="button" data-ff="stab" data-v="all">Semua</button></div><div class="ff-sgrid" id="ffSGrid"></div><p class="ff-note">Stiker Twemoji, CC BY 4.0. Lihat Lisensi.</p>';
    document.body.appendChild(el);
    fillStickers('', 'all', all, favs);
  }
  function fillStickers(q, tab, all, favs) {
    var box = document.getElementById('ffSGrid');
    if (!box) return;
    var list = tab === 'fav' ? favs : all;
    box.innerHTML = list.filter(function (id) { return !q || id.indexOf(q) >= 0; }).map(function (id) {
      return '<div class="ff-scell"><button type="button" data-ff="sticker" data-id="' + id + '"><img src="/stickers/twemoji/' + id + '.svg" alt=""></button><button type="button" data-ff="sticker-fav" data-id="' + id + '">' + (favs.indexOf(id) >= 0 ? '★' : '☆') + '</button></div>';
    }).join('') || '<div class="ff-note">Tidak ada stiker.</div>';
  }
  async function voteComment(id, value) {
    if (!window.FZAuth || !window.FZAuth.uid()) return;
    var c = state.comments.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var uid = window.FZAuth.uid();
    if (c.myVote === value) {
      await rest('fahmzy_forum_comment_votes?comment_id=eq.' + id + '&owner_id=eq.' + encodeURIComponent(uid), { method: 'DELETE' });
    } else if (c.myVote) {
      await rest('fahmzy_forum_comment_votes?comment_id=eq.' + id + '&owner_id=eq.' + encodeURIComponent(uid), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ value: value }) });
    } else {
      await rest('fahmzy_forum_comment_votes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ comment_id: id, owner_id: uid, value: value }) });
    }
    await openPost(state.post.id);
  }
  async function sendComment() {
    var inp = document.getElementById('ffCBody');
    var body = inp ? inp.value.trim() : '';
    if ((!body && !state.sticker && !state.image) || !window.FZAuth || !window.FZAuth.uid()) return;
    var imageUrl = null;
    if (state.image) {
      var name = window.FZAuth.uid() + '/' + Date.now().toString(36) + '.jpg';
      var f = window.__FZ_RAW_FETCH__ || window.fetch;
      var res = await f(BASE + '/storage/v1/object/fahmzy-forum/' + name, { method: 'POST', headers: hdr({ 'Content-Type': 'image/jpeg' }), body: state.image });
      if (!res.ok) throw new Error('Gambar belum bisa diunggah.');
      imageUrl = BASE + '/storage/v1/object/public/fahmzy-forum/' + name;
    }
    var parent = state.replyTo;
    if (parent) {
      var target = state.comments.filter(function (c) { return c.id === parent; })[0];
      if (target && target.parent_id) parent = target.parent_id;
    }
    var u = user() || {};
    await rest('fahmzy_forum_comments', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
      post_id: state.post.id, parent_id: parent || null, body: body || (state.sticker ? ' ' : ''), owner_id: window.FZAuth.uid(),
      display_name: String(u.name || u.username || 'Pembaca').slice(0, 40), username: u.username || null,
      avatar: /^https:\/\//.test(u.avatar || '') ? u.avatar : null, frame: u.frame || null,
      image_url: imageUrl, spoiler: !!state.spoiler, sticker: state.sticker || null
    }) });
    state.replyTo = null; state.sticker = ''; state.spoiler = false; state.image = null;
    var box = document.getElementById('ffComposer'); if (box) box.remove();
    await openPost(state.post.id);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ff]');
    if (!b) return;
    var a = b.getAttribute('data-ff');
    if (a === 'cclose') { var c = document.getElementById('ffComposer'); if (c) c.remove(); }
    if (a === 'sticker-close') { var s = document.getElementById('ffStickers'); if (s) s.remove(); }
    if (a === 'csend') sendComment().catch(function (err) { state.err = err.message || 'Komentar belum terkirim.'; });
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'ffCSort') { state.csort = e.target.value; paintPost(); }
    if (e.target && e.target.id === 'ffCFile' && e.target.files && e.target.files[0]) state.image = e.target.files[0];
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'ffStickerQ') {
      var favs = [];
      try { favs = JSON.parse(localStorage.getItem('fz_sticker_fav') || '[]'); } catch (err) {}
      fillStickers(e.target.value, 'all', ['1f600','1f603','1f604','1f601','1f606','1f605','1f923','1f602','1f642','1f60a','1f60d','1f970','1f44d','1f44e','1f44f','1f64c','1f91d','1f44b','2764','1f495','1f431','1f436','1f98a','1f43b','1f355','1f354','1f370','2615'], favs);
    }
  });

  window.FZForum = { sync: sync };
})();
