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
  var state = { cat: '', post: null, sort: 'baru', q: '', posts: [], comments: [], counts: {}, err: '', admin: false };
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
      (images.length > 1 ? '<button type="button" data-ff="slide" data-d="1">›</button>' : '') + '</div>';
  }

  function postCard(p, detail) {
    var excerpt = String(p.body || '');
    var long = !detail && excerpt.length > 140;
    if (long) excerpt = excerpt.slice(0, 140);
    return '<article class="ff-card" data-id="' + p.id + '">' +
      (p.pinned ? '<div class="ff-pin">PINNED</div>' : '') +
      '<div class="ff-author">' + ava(p) + '<b>' + esc(p.display_name) + '</b>' + (p.is_admin ? '<i class="ff-adm">ADMIN</i>' : '') + '</div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<div class="ff-meta"><span>' + esc(catName(p.category)) + '</span><span>' + esc(when(p.created_at, p.edited_at)) + '</span></div>' +
      '<p>' + esc(excerpt) + (long ? ' <button type="button" data-ff="open" data-id="' + p.id + '">Selengkapnya</button>' : '') + '</p>' +
      slider(p.images, p.spoiler && !p._open) +
      (p.comic_title ? '<a class="ff-comic" href="/series/' + encodeURIComponent(p.comic_id || '') + '" data-go="/series/' + encodeURIComponent(p.comic_id || '') + '">' + esc(p.comic_title) + '</a>' : '') +
      '<div class="ff-acts"><button type="button" data-ff="like" data-id="' + p.id + '">Suka ' + (p.likes || 0) + '</button><button type="button" data-ff="open" data-id="' + p.id + '">Komentar ' + (p.comments || 0) + '</button>' +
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

  function paintPost() {
    var box = mount();
    var p = state.post;
    if (!box || !p) return;
    var h = '<div class="ff-bar"><button type="button" data-ff="cat" data-id="' + esc(p.category) + '">Kembali</button><b>Post</b></div>' + postCard(p, true);
    h += '<div class="ff-comments">' + state.comments.map(function (c) {
      return '<div class="ff-comment' + (c.parent_id ? ' reply' : '') + '">' + ava(c) + '<div><b>' + esc(c.display_name) + '</b>' + (c.is_admin ? '<i class="ff-adm">ADMIN</i>' : '') + '<p>' + esc(c.body) + '</p><button type="button" data-ff="reply" data-id="' + c.id + '">Balas</button>' + (state.admin ? '<button type="button" data-ff="delc" data-id="' + c.id + '">Hapus</button>' : '') + '</div></div>';
    }).join('') + '</div>';
    h += '<form id="ffComment" class="ff-comment-form"><input id="ffCommentInp" maxlength="1000" placeholder="' + (state.replyTo ? 'Balas komentar...' : 'Tulis komentar...') + '"><button type="submit">Kirim</button></form>';
    box.innerHTML = h;
  }

  async function openPost(id) {
    var rows = await rest('fahmzy_forum_posts?id=eq.' + encodeURIComponent(id) + '&select=*');
    state.post = rows && rows[0];
    if (!state.post) return;
    var likes = await rest('fahmzy_forum_likes?post_id=eq.' + state.post.id + '&select=id');
    state.comments = await rest('fahmzy_forum_comments?post_id=eq.' + state.post.id + '&deleted=eq.false&select=*&order=created_at.asc') || [];
    var clikes = state.comments.length ? await rest('fahmzy_forum_likes?comment_id=in.(' + state.comments.map(function (c) { return c.id; }).join(',') + ')&select=comment_id') : [];
    state.post.likes = (likes || []).length;
    state.post.comments = state.comments.length;
    state.comments.forEach(function (c) { c.likes = (clikes || []).filter(function (l) { return l.comment_id === c.id; }).length; });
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
        await rest('fahmzy_forum_likes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ post_id: Number(b.getAttribute('data-id')), owner_id: window.FZAuth.uid() }) });
        if (state.post) await openPost(state.post.id); else { await loadPosts(); paintCat(); }
      }
      else if (a === 'pin') {
        var post = state.posts.filter(function (p) { return String(p.id) === b.getAttribute('data-id'); })[0] || state.post;
        await rest('fahmzy_forum_posts?id=eq.' + post.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ pinned: !post.pinned }) });
        if (state.post) await openPost(state.post.id); else { await loadPosts(); paintCat(); }
      }
      else if (a === 'del') {
        await rest('fahmzy_forum_posts?id=eq.' + b.getAttribute('data-id'), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ deleted: true }) });
        state.post = null; await loadPosts(); paintCat();
      }
      else if (a === 'reply') { state.replyTo = Number(b.getAttribute('data-id')); var inp = document.getElementById('ffCommentInp'); if (inp) inp.placeholder = 'Balas komentar...'; }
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
  document.addEventListener('submit', async function (e) {
    if (!e.target || e.target.id !== 'ffComment' || !state.post) return;
    e.preventDefault();
    var inp = document.getElementById('ffCommentInp');
    var body = inp ? inp.value.trim() : '';
    if (!body || !window.FZAuth || !window.FZAuth.uid()) return;
    var u = user() || {};
    await rest('fahmzy_forum_comments', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({
      post_id: state.post.id, parent_id: state.replyTo || null, body: body, owner_id: window.FZAuth.uid(),
      display_name: String(u.name || u.username || 'Pembaca').slice(0, 40), username: u.username || null,
      avatar: /^https:\/\//.test(u.avatar || '') ? u.avatar : null, frame: u.frame || null
    }) });
    state.replyTo = null;
    await openPost(state.post.id);
  });

  window.FZForum = { sync: sync };
})();
