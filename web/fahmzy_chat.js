/* FAHMZY MANGA: chat Komunitas (Supabase). Dimuat sesudah fahmzy.js dan fahmzy_ghpages_bridge.js.
   Tabel dan aturan keamanan ada di supabase/chat.sql. */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var ADMIN_EMAIL = String(CFG.adminEmail || '').toLowerCase();
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var READONLY = { pengumuman: 1, 'info-komik': 1, rules: 1, bantuan: 1 };
  var COLS = 'id,user_key,owner_id,username,display_name,avatar,body,image_url,reply_to,reply_name,reply_snip,is_admin,spoiler,comic_id,comic_title,comic_cover,comic_chapter,created_at';
  var profiles = {};
  var ICO = {
    image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.4"/><path d="M21 16l-5.2-5.2a1.5 1.5 0 0 0-2.1 0L7 17"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    at: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.2 6.9"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6A2 2 0 0 0 12 14a2 2 0 0 0 1.4-.6"/><path d="M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.3-2.3 3.5"/><path d="M6.1 6.1C4.2 7.5 2.9 9.4 2.5 12c1 2.5 4.5 7 9.5 7 1.4 0 2.7-.3 3.9-.9"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5V21"/></svg>',
    reply: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7H5v4"/><path d="M5 11c2.2-4 6-6 11-6 0 7-3.5 11-11 12"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none"/></svg>'
  };

  var cache = {};          // room -> array pesan (urut lama ke baru)
  var cur = null;          // { room, timer, sig, reply, image, busy, error }
  var vvBound = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function adminToken() { try { return localStorage.getItem('fz_admin_token') || ''; } catch (e) { return ''; } }
  function isAdmin(u) {
    if (u && u.admin) return true;
    return !!(u && adminToken());
  }
  async function refreshAdmin(u) {
    if (!u || !window.FZAuth || !window.FZAuth.token()) return isAdmin(u);
    try {
      var ok = await rest('rpc/fahmzy_is_admin', { method: 'POST', body: '{}' });
      u.admin = ok === true;
      return u.admin || !!adminToken();
    } catch (e) {
      return isAdmin(u);
    }
  }
  function roomFilter(room) {
    var alias = { pengumuman: 'f_pengumuman', 'info-komik': 'f_infokomik', f_pengumuman: 'pengumuman', f_infokomik: 'info-komik' };
    var other = alias[room];
    if (!other) return 'room=eq.' + encodeURIComponent(room);
    return 'room=in.(' + encodeURIComponent(room) + ',' + encodeURIComponent(other) + ')';
  }

  function hdr(extra) {
    if (window.FZAuth && window.FZAuth.headers) return window.FZAuth.headers(extra || {});
    return Object.assign({ apikey: KEY, Authorization: 'Bearer ' + KEY }, extra || {});
  }
  async function rest(path, opts) {
    var _f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await _f(BASE + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: hdr(Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {})) }));
    var txt = await res.text(), data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!res.ok) {
      var err = new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status));
      err.status = res.status; err.code = data && data.code;
      throw err;
    }
    return data;
  }
  async function userKey(u) {
    if (u && u.user_key) return u.user_key;
    if (window.FZCrypto && window.FZCrypto.deriveUserKey) return window.FZCrypto.deriveUserKey(u);
    var src = String((u && (u.email || u.id || u.username)) || 'anon').toLowerCase();
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fahmzy-chat-user-v2|' + src));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 32);
  }
  function friendly(e) {
    if (!e) return 'Gagal.';
    if (e.status === 404 || e.code === '42P01' || e.code === 'PGRST205') return 'Chat belum siap. Coba lagi nanti.';
    if (e.name === 'TypeError' || e.status === 0) return 'Chat tidak bisa dimuat. Cek koneksi, lalu ketuk Coba lagi.';
    return String(e.message || 'Gagal.').replace(/^.*?(Kanal|Nama|Terlalu|Sesi)/, '$1');
  }

  /* ---------- tampilan ---------- */
  function timeStr(iso) {
    var d = new Date(iso), n = new Date();
    var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (d.toDateString() === n.toDateString()) return hm;
    return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + hm;
  }
  function isStickerOnly(b) { return /^(\p{Extended_Pictographic}️?){1,3}$/u.test(String(b || '').trim()); }
  function plain(b) { return window.FZSanitize && window.FZSanitize.text ? window.FZSanitize.text(b) : String(b || ''); }
  function fmtBody(b) {
    return esc(plain(b)).replace(/\n/g, '<br>').replace(/@([A-Za-z0-9_]{3,18})/g, '<button type="button" class="fzc-men" data-fzc="mention" data-user="$1">@$1</button>');
  }
  function findMsg(id) {
    return (cache[cur && cur.room] || []).find(function (x) { return String(x.id) === String(id); }) || null;
  }
  function replySnip(m) {
    if (!m) return 'Pesan';
    var body = String(m.body || '').replace(/\s+/g, ' ').trim();
    if (m.spoiler && body) return 'Spoiler';
    if (body) return body.slice(0, 80);
    if (m.image_url) return 'Gambar';
    if (m.comic_title) return String(m.comic_title).slice(0, 80);
    return 'Pesan';
  }
  function startReply(m) {
    if (!m || !cur) return;
    cur.draft = ($('fzcInp') || {}).value || cur.draft || '';
    cur.reply = { id: m.id, name: m.display_name || 'Pembaca', snip: replySnip(m) };
    cur.menu = null;
    closeMsgMenu();
    paintComposer();
    var inp = $('fzcInp');
    if (inp) inp.focus();
  }
  function closeMsgMenu() {
    var old = document.getElementById('fzcMsgMenu');
    if (old) old.remove();
  }
  function openMsgMenu(m) {
    if (!m || !cur) return;
    closeMsgMenu();
    var mine = !!(cur.me && (m.user_key === cur.me.key || m.profile_key === cur.me.key || (cur.me.uid && m.owner_id === cur.me.uid)));
    var sheet = document.createElement('div');
    sheet.id = 'fzcMsgMenu';
    sheet.className = 'fzc-msgmenu';
    sheet.innerHTML = '<div class="fzc-msgmenu-card">' +
      '<button type="button" data-fzc="reply" data-id="' + esc(m.id) + '">Balas</button>' +
      '<button type="button" data-fzc="copy" data-id="' + esc(m.id) + '">Salin</button>' +
      ((cur.adm || mine) ? '<button type="button" class="del" data-fzc="del" data-id="' + esc(m.id) + '">Hapus</button>' : '') +
      '<button type="button" data-fzc="close-menu">Batal</button></div>';
    document.body.appendChild(sheet);
  }
  function comicCard(m, removable) {
    if (!m || !m.comic_id) return '';
    var cover = m.comic_cover && /^https:\/\//.test(m.comic_cover) ? '<img src="' + esc(m.comic_cover) + '" alt="">' : '<span></span>';
    var inner = cover + '<span><b>' + esc(m.comic_title || 'Komik') + '</b><small>' + esc(m.comic_chapter ? ('Chapter ' + m.comic_chapter) : 'Buka seri') + '</small></span>';
    if (removable) return '<div class="fzc-comic">' + inner + '<button type="button" data-fzc="drop-comic" aria-label="Hapus komik">&times;</button></div>';
    return '<a class="fzc-comic" href="/series/' + encodeURIComponent(m.comic_id) + '" data-go="/series/' + encodeURIComponent(m.comic_id) + '">' + inner + '</a>';
  }
  function catalog() {
    var list = window.ALL_SERIES || window.__FAHMZY_CATALOG_ITEMS || window.comicsData || [];
    return Array.isArray(list) ? list : [];
  }
  function comicFrom(s) {
    if (!s) return null;
    var id = String(s.id || s.manga_id || s.folder || '');
    if (!id) return null;
    return {
      comic_id: id.slice(0, 80),
      comic_title: String(s.title || s.folder || 'Komik').slice(0, 120),
      comic_cover: /^https:\/\//.test(String(s.cover || '')) ? String(s.cover).slice(0, 400) : null,
      comic_chapter: String(s.latest_chapter || s.total_chapters || '').slice(0, 40)
    };
  }
  function frameImage(frameId) {
    if (!frameId || frameId === 'fr-none' || frameId === 'none') return '';
    var list = window.FZ_FRAMES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === frameId) return list[i].image || list[i].thumb || '';
    }
    return '';
  }
  function avatarHtml(m) {
    var ini = esc(String(m.display_name || '?').trim().charAt(0).toUpperCase() || '?');
    var face = m.avatar && /^https:\/\//.test(m.avatar) ? '<img class="fzc-face" src="' + esc(m.avatar) + '" alt="" referrerpolicy="no-referrer">' : ini;
    var frame = frameImage(m.frame);
    var overlay = frame ? '<img class="fzc-frame" src="' + esc(frame) + '" alt="">' : '';
    var legacy = m.is_admin && m.user_key === 'admin-fahmzy' && !m.avatar && !m.frame;
    return '<span class="fzc-av' + (legacy ? ' adm' : '') + '">' + face + overlay + '</span>';
  }
  function applyProfile(m) {
    if (!m) return m;
    var prof = (m.owner_id && profiles['o:' + m.owner_id]) || profiles['k:' + m.user_key] || null;
    if (!prof) return m;
    var next = Object.assign({}, m);
    if (prof.display_name) next.display_name = prof.display_name;
    if (prof.avatar && /^https:\/\//.test(prof.avatar)) next.avatar = prof.avatar;
    next.frame = prof.frame || '';
    if (prof.user_key) next.profile_key = prof.user_key;
    return next;
  }
  async function loadProfiles(rows) {
    var keys = [], owners = [];
    (rows || []).forEach(function (m) {
      if (m && m.user_key && m.user_key !== 'admin-fahmzy' && keys.indexOf(m.user_key) < 0) keys.push(m.user_key);
      if (m && m.owner_id && owners.indexOf(m.owner_id) < 0) owners.push(m.owner_id);
    });
    if (!keys.length && !owners.length) return;
    try {
      var found = await rest('rpc/fahmzy_chat_profiles', { method: 'POST', body: JSON.stringify({ p_keys: keys, p_owners: owners }) });
      (found || []).forEach(function (p) {
        if (p.user_key) profiles['k:' + p.user_key] = p;
        if (p.owner_id) profiles['o:' + p.owner_id] = p;
      });
    } catch (e) {}
  }
  function msgHtml(m, me, adm) {
    var mine = !!(me && (m.user_key === me.key || m.profile_key === me.key || (me.uid && m.owner_id === me.uid)));
    var safeId = esc(m.id);
    var safeImg = (window.FZCrypto && window.FZCrypto.safeImageUrl) ? window.FZCrypto.safeImageUrl(m.image_url, BASE) : (m.image_url && /^https:\/\//.test(m.image_url) ? m.image_url : null);
    var lockTag = m._enc ? ' <span class="fzc-lock" title="' + (m._locked ? 'Pesan terkunci' : 'Pesan terenkripsi') + '">' + ICO.lock + '</span>' : '';
    var h = '<div class="fzc-msg' + (mine ? ' mine' : '') + (m.is_admin ? ' isadm' : '') + (m._tmp ? ' tmp' : '') + '" data-id="' + safeId + '" data-fz-owner="' + esc(m.owner_id || '') + '"><span class="fzc-swipe" aria-hidden="true">' + ICO.reply + '</span><button type="button" class="fzc-who" data-fzc="who" data-id="' + safeId + '">' + avatarHtml(m) + '</button><div class="fzc-bub">';
    h += '<div class="fzc-top"><button type="button" class="fzc-name" data-fzc="who" data-id="' + safeId + '" data-fz-owner="' + esc(m.owner_id || '') + '" data-fz-admin="' + (m.is_admin ? '1' : '0') + '">' + esc(m.display_name) + '</button>' +
      (m.is_admin ? '<span class="fzc-adm">ADMIN</span>' : '') +
      '<span class="fzc-time">' + esc(timeStr(m.created_at)) + lockTag + '</span>' +
      (!m._tmp ? '<button type="button" class="fzc-more" data-fzc="menu" data-id="' + safeId + '" aria-label="Aksi pesan">' + ICO.more + '</button>' : '') +
      '</div>';
    if (m.reply_to) {
      var orig = findMsg(m.reply_to);
      var quoted = orig ? replySnip(orig) : (m.reply_snip || '');
      h += '<button type="button" class="fzc-rep" data-fzc="jump" data-id="' + esc(m.reply_to) + '">' +
        (orig ? avatarHtml(orig) : '<span class="fzc-av">' + esc(String(m.reply_name || '?').charAt(0).toUpperCase()) + '</span>') +
        '<span><b>' + esc((orig && orig.display_name) || m.reply_name || '') + '</b><small>' + esc(quoted) + '</small></span></button>';
    }
    if (m.body && m.spoiler && !m._open) h += '<button type="button" class="fzc-spoiler" data-fzc="reveal" data-id="' + safeId + '">Spoiler. Ketuk untuk melihat.</button>';
    else if (m.body) h += '<div class="fzc-body' + (isStickerOnly(m.body) ? ' stk' : '') + '">' + fmtBody(m.body) + '</div>';
    h += comicCard(m, false);
    if (safeImg) h += '<a class="fzc-img" href="' + esc(safeImg) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(safeImg) + '" alt="gambar" loading="lazy" referrerpolicy="no-referrer"></a>';
    return h + '</div></div>';
  }

  function paintFeed(force) {
    var feed = $('fzcFeed');
    if (!feed || !cur) return;
    var list = cache[cur.room] || [];
    var sig = list.map(function (m) { return m.id + (m._open ? 'o' : ''); }).join(',') + '|' + (cur.error || '') + '|' + (cur.deviceNote || '') + '|' + (cur.me ? cur.me.key : '') + '|' + cur.adm + '|' + (cur.loaded ? '1' : '0');
    if (!force && sig === cur.sig) return;
    cur.sig = sig;
    var nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 140;
    var first = !cur.painted;
    var html = '';
    if (cur.error) html += '<div class="fzc-err"><span>' + esc(cur.error) + '</span><button type="button" class="fzc-retry" data-fzc="retry">Coba lagi</button></div>';
    if (cur.deviceNote) html += '<div class="fzc-err"><span>' + esc(cur.deviceNote) + '</span></div>';
    if (!list.length && !cur.error) html += '<div class="fzc-empty">' + (cur.loaded ? 'Belum ada pesan. Jadilah yang pertama menyapa.' : 'Memuat pesan...') + '</div>';
    html += list.map(function (m) { return msgHtml(m, cur.me, cur.adm); }).join('');
    feed.innerHTML = html;
    if (window.FZStyle) window.FZStyle.paint(feed);
    cur.painted = true;
    if (first || nearBottom || cur.stick) { feed.scrollTop = feed.scrollHeight; cur.stick = false; }
  }

  function paintComposer() {
    var box = $('fzcComposer');
    if (!box || !cur) return;
    var keepTxt = ($('fzcInp') && $('fzcInp').value) || cur.draft || '';
    if (READONLY[cur.room] && !cur.adm) {
      box.innerHTML = '<div class="fzc-ro">Kanal ini hanya bisa diisi admin.</div>';
      return;
    }
    if (!cur.user) {
      box.innerHTML = '<div class="fzc-login"><span>Masuk dulu untuk ikut ngobrol.</span><button type="button" class="btn-sketch" data-act="go-otp">Masuk / Daftar</button></div>';
      return;
    }
    var replied = cur.reply ? findMsg(cur.reply.id) : null;
    var replyName = (replied && replied.display_name) || (cur.reply && cur.reply.name) || '';
    var replyText = replied ? replySnip(replied) : ((cur.reply && cur.reply.snip) || '');
    var h = '<div class="fzc-composer-stack">';
    if (cur.panel === 'mention') h += '<div class="fzc-sheet" id="fzcMention"><div class="fzc-sheet-h">SEBUT PENGGUNA</div><div id="fzcMentionList">Memuat...</div></div>';
    if (cur.panel === 'book') h += bookSheetHtml();
    if (cur.panel === 'image') h += '<div class="fzc-sheet half"><div class="fzc-sheet-h">KIRIM GAMBAR</div><button type="button" class="fzc-sheet-btn" data-fzc="pick-file">Pilih foto</button></div>';
    h += '<div class="fzc-card">';
    if (cur.reply) h += '<div class="fzc-replybar"><span><b>Membalas ' + esc(replyName) + '</b><small>' + esc(replyText) + '</small></span><button type="button" data-fzc="cancel-reply" aria-label="Batal">&times;</button></div>';
    if (cur.image) h += '<div class="fzc-prev"><img src="' + esc(cur.image.url) + '" alt=""><button type="button" data-fzc="drop-img" aria-label="Hapus gambar">&times;</button></div>';
    if (cur.comic) h += comicCard(cur.comic, true);
    h += '<form class="fzc-form" id="fzcForm" autocomplete="off">' +
      '<input id="fzcInp" maxlength="1000" placeholder="' + (cur.spoiler ? 'Pesan spoiler...' : 'Tulis pesan...') + '" enterkeyhint="send">' +
      '<input type="file" id="fzcFile" accept="image/*" hidden>' +
      '<button type="submit" class="fzc-send" aria-label="Kirim"' + (cur.busy ? ' disabled' : '') + '>' + ICO.send + '</button></form>';
    h += '<div class="fzc-tools">' +
      '<button type="button" class="fzc-ib' + (cur.panel === 'image' ? ' on' : '') + '" data-fzc="pick" aria-label="Kirim gambar">' + ICO.image + '</button>' +
      '<button type="button" class="fzc-ib' + (cur.panel === 'mention' ? ' on' : '') + '" data-fzc="mention-open" aria-label="Sebut pengguna">' + ICO.at + '</button>' +
      '<button type="button" class="fzc-ib' + (cur.spoiler ? ' on' : '') + '" data-fzc="spoiler" aria-label="Spoiler" aria-pressed="' + (cur.spoiler ? 'true' : 'false') + '">' + ICO.eye + '</button>' +
      '<button type="button" class="fzc-ib' + (cur.panel === 'book' ? ' on' : '') + '" data-fzc="book" aria-label="Lampirkan komik">' + ICO.book + '</button></div>';
    h += '</div></div>';
    box.innerHTML = h;
    var inp = $('fzcInp');
    if (inp) inp.value = keepTxt;
    cur.draft = '';
    if (cur.panel === 'mention') fillMentions(cur.mentionQ || '');
    if (cur.panel === 'book') fillBooks(cur.bookQ || '');
  }

  function bookSheetHtml() {
    return '<div class="fzc-sheet" id="fzcBook"><div class="fzc-sheet-h">CARI KOMIK</div><input id="fzcBookQ" placeholder="Cari komik" value="' + esc(cur.bookQ || '') + '"><div class="fzc-sheet-h sub">POPULER</div><div id="fzcBookList"></div></div>';
  }
  function mentionRow(p) {
    return '<button type="button" class="fzc-person" data-fzc="mention-pick" data-user="' + esc(p.username || '') + '">' +
      avatarHtml(p) + '<span class="fzc-meta"><b data-fz-owner="' + esc(p.owner_id || '') + '" data-fz-admin="' + (p.is_admin ? '1' : '0') + '">' + esc(p.display_name || p.username || 'Pembaca') + '</b><small>@' + esc(p.username || '') + '</small></span>' +
      (p.is_admin ? '<i class="fzc-adm">ADMIN</i>' : '') + '</button>';
  }
  async function fillMentions(q) {
    var box = $('fzcMentionList');
    if (!box) return;
    try {
      var rows = await rest('rpc/fahmzy_mention_search', { method: 'POST', body: JSON.stringify({ p_q: q || '' }) });
      var admins = [], others = [];
      (rows || []).forEach(function (p) { (p.is_admin ? admins : others).push(p); });
      var html = '';
      if (admins.length) html += '<div class="fzc-sheet-h sub">Admin dan moderator</div>' + admins.map(mentionRow).join('');
      if (others.length) html += '<div class="fzc-sheet-h sub">Pengguna</div>' + others.map(mentionRow).join('');
      if (window.FZStyle) window.FZStyle.paint(box);
      box.innerHTML = html || '<div class="fzc-empty">Tidak ada pengguna.</div>';
    } catch (e) {
      box.innerHTML = '<div class="fzc-empty">Daftar pengguna belum bisa dimuat.</div>';
    }
  }
  function fillBooks(q) {
    var box = $('fzcBookList');
    if (!box) return;
    var query = String(q || '').trim().toLowerCase();
    var list = catalog().slice().sort(function (a, b) {
      return (Number(b.views || b.rank || 0) || 0) - (Number(a.views || a.rank || 0) || 0);
    });
    if (query) list = list.filter(function (s) { return String(s.title || '').toLowerCase().indexOf(query) >= 0; });
    box.innerHTML = list.slice(0, 12).map(function (s) {
      var c = comicFrom(s);
      if (!c) return '';
      return '<button type="button" class="fzc-comic pick" data-fzc="book-pick" data-id="' + esc(c.comic_id) + '">' +
        (c.comic_cover ? '<img src="' + esc(c.comic_cover) + '" alt="">' : '<span></span>') +
        '<span><b>' + esc(c.comic_title) + '</b><small>' + esc(c.comic_chapter ? ('Chapter ' + c.comic_chapter) : '') + '</small></span></button>';
    }).join('') || '<div class="fzc-empty">Komik tidak ditemukan.</div>';
  }
  function insertMention(username) {
    var inp = $('fzcInp');
    if (!inp || !username) return;
    var val = inp.value || '';
    var at = val.lastIndexOf('@');
    inp.value = (at >= 0 ? val.slice(0, at) : val + (val && !/\s$/.test(val) ? ' ' : '')) + '@' + username + ' ';
    cur.panel = '';
    cur.draft = inp.value;
    paintComposer();
    var again = $('fzcInp');
    if (again) { again.focus(); again.value = cur.draft; }
  }
  async function openWho(id) {
    var m = (cache[cur.room] || []).find(function (x) { return String(x.id) === String(id); });
    if (!m) return;
    var old = document.getElementById('fzChatProfile');
    if (old) old.remove();
    var sheet = document.createElement('div');
    sheet.id = 'fzChatProfile';
    sheet.className = 'fzc-profile';
    var uname = m.username || '';
    sheet.innerHTML = '<div class="fzc-profile-card">' + avatarHtml(m) +
      '<b>' + esc(m.display_name || 'Pembaca') + '</b>' +
      (m.is_admin ? '<i class="fzc-adm">ADMIN</i>' : '') +
      '<div class="fzc-note">@' + esc(uname || 'pembaca') + '</div>' +
      '<p>' + esc(m.bio || 'Belum ada bio.') + '</p>' +
      '<button type="button" data-fzc="close-who">Tutup</button>' +
      '<a class="fzc-sheet-btn" href="/profil" data-go="/profil">Lihat profil</a></div>';
    document.body.appendChild(sheet);
    try {
      var rows = await rest('fahmzy_public_profiles?username=eq.' + encodeURIComponent(uname) + '&select=display_name,username,avatar,frame,bio&limit=1');
      if (rows && rows[0] && document.getElementById('fzChatProfile')) {
        var p = rows[0];
        sheet.querySelector('p').textContent = p.bio || 'Belum ada bio.';
      }
    } catch (e) {}
  }

  /* ---------- data ---------- */
  async function load() {
    if (!cur || !BASE || !KEY) { if (cur) { cur.error = 'Supabase belum diatur di fahmzy_config.js.'; paintFeed(true); } return; }
    var room = cur.room;
    try {
      var rows = await Promise.race([
        rest('fahmzy_chat_messages?' + roomFilter(room) + '&select=' + COLS + '&order=id.desc&limit=100'),
        new Promise(function (_, reject) { setTimeout(function () { reject(new Error('Kanal terlalu lama dimuat.')); }, 10000); })
      ]);
      if (!cur || cur.room !== room) return;
      var tmp = (cache[room] || []).filter(function (m) { return m._tmp; });
      var rawRows = (rows || []).reverse();
      var dm = String(room || '').indexOf('dm_') === 0;
      var sawNewDevice = false;
      var real = await Promise.all(rawRows.map(async function (m) {
        if (!m || !m.body || !window.FZCrypto) return m;
        if (dm && window.FZCrypto.isDmPayload && window.FZCrypto.isDmPayload(m.body)) {
          var dmDec = await window.FZCrypto.decryptDm(m.body, room);
          if (dmDec.newDevice) sawNewDevice = true;
          return Object.assign({}, m, { body: dmDec.text, _enc: true, _locked: !dmDec.ok });
        }
        if (window.FZCrypto.isEncrypted(m.body)) {
          var d = await window.FZCrypto.decrypt(m.body, room, m.user_key);
          return Object.assign({}, m, { body: d.text, _enc: true, _locked: !d.ok });
        }
        return m;
      }));
      if (cur) cur.deviceNote = sawNewDevice ? 'Perangkat ini baru. Pesan lama tidak bisa dibaca di sini, karena kunci chat hanya tersimpan di perangkat sebelumnya.' : '';
      // buang pesan sementara yang sudah muncul sebagai pesan asli
      tmp = tmp.filter(function (t) { return !real.some(function (m) { return m.user_key === t.user_key && m.body === t.body && m.image_url === t.image_url && Date.now() - new Date(m.created_at) < 60000; }); });
      await loadProfiles(real);
      real = real.map(applyProfile);
      cache[room] = real.concat(tmp);
      cur.error = ''; cur.loaded = true;
    } catch (e) {
      if (!cur || cur.room !== room) return;
      cur.error = friendly(e) || 'Pesan belum bisa dimuat.';
      cur.loaded = true;
    }
    paintFeed();
  }
  function schedule() {
    if (!cur) return;
    clearTimeout(cur.timer);
    cur.timer = setTimeout(async function () {
      if (!cur) return;
      if (!document.hidden) await load();
      schedule();
    }, document.hidden ? 5000 : 3000);
  }

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 1280, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('Gambar tidak bisa diproses.')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('File bukan gambar yang valid.')); };
      img.src = url;
    });
  }
  async function upload(blob) {
    var rand = (window.FZCrypto && window.FZCrypto.randomHex) ? window.FZCrypto.randomHex(12) : Date.now().toString(36);
    var name = 'u/' + Date.now().toString(36) + '-' + rand + '.jpg';
    var _f2 = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await _f2(BASE + '/storage/v1/object/fahmzy-chat/' + name, { method: 'POST', headers: hdr({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }), body: blob });
    if (!res.ok) throw new Error(res.status === 404 || res.status === 400 ? 'Penyimpanan gambar belum disiapkan (jalankan supabase/chat.sql).' : 'Gagal mengunggah gambar.');
    return BASE + '/storage/v1/object/public/fahmzy-chat/' + name;
  }

  async function send(text) {
    if (!cur || !cur.user || cur.busy) return;
    text = (window.FZSanitize && window.FZSanitize.text ? window.FZSanitize.text(text) : String(text || '')).trim();
    text = (window.FZCrypto && window.FZCrypto.sanitizeText ? window.FZCrypto.sanitizeText(text) : text).trim();
    if (!text && !cur.image && !cur.comic) return;
    if (!text && cur.comic) text = cur.comic.comic_title || 'Komik';
    var st = cur; st.busy = true; paintComposer();
    var imgUrl = null, reply = st.reply;
      var snip = text || 'Gambar';
    try {
      if (st.image) imgUrl = await upload(st.image.blob);
      var comic = st.comic;
      var tmp = { id: 'tmp' + Date.now(), _tmp: true, user_key: st.me.key, owner_id: window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : null, username: st.user.username || '', display_name: st.user.name || st.user.username || 'User', avatar: /^https:\/\//.test(String(st.user.avatar || '')) ? st.user.avatar : null, frame: st.user.frame || '', body: text, image_url: imgUrl, reply_to: reply ? reply.id : null, reply_name: reply ? reply.name : null, reply_snip: reply ? reply.snip : null, spoiler: !!st.spoiler, comic_id: comic ? comic.comic_id : null, comic_title: comic ? comic.comic_title : null, comic_cover: comic ? comic.comic_cover : null, comic_chapter: comic ? comic.comic_chapter : null, is_admin: st.adm, created_at: new Date().toISOString() };
      (cache[st.room] = cache[st.room] || []).push(tmp);
      st.stick = true; paintFeed(true);
      var isDmRoom = String(st.room || '').indexOf('dm_') === 0;
      var wireBody = text;
      if (text && isDmRoom && window.FZCrypto && window.FZCrypto.encryptDm) {
        var peer = '';
        try { peer = sessionStorage.getItem('fz_dm_peer') || ''; } catch (e) {}
        if (!peer) throw new Error('Teman chat tidak dikenali. Buka chat dari daftar teman.');
        wireBody = await window.FZCrypto.encryptDm(text, st.room, peer);
      }
      var liveReply = reply ? findMsg(reply.id) : null;
      var wireSnip = reply ? (isDmRoom ? 'Pesan' : String(liveReply ? replySnip(liveReply) : (reply.snip || 'Pesan')).slice(0, 120)) : null;
      if (st.adm) {
        await rest('rpc/fahmzy_admin_post', { method: 'POST', body: JSON.stringify({ p_token: adminToken(), p_room: st.room === 'f_pengumuman' ? 'pengumuman' : st.room, p_body: wireBody, p_image: imgUrl, p_reply_to: reply ? reply.id : null, p_reply_name: reply ? reply.name : null, p_reply_snip: wireSnip }) });
      } else {
        var av = String(st.user.avatar || '');
        await rest('fahmzy_chat_messages', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ room: st.room, user_key: st.me.key, owner_id: window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : null, username: String(st.user.username || st.user.name || 'user').slice(0, 30), display_name: String(st.user.name || st.user.username || 'User').slice(0, 40), avatar: /^https:\/\/[a-z0-9.-]*googleusercontent\.com\//.test(av) && av.length <= 300 ? av : null, body: wireBody, image_url: imgUrl, reply_to: reply ? reply.id : null, reply_name: reply ? reply.name : null, reply_snip: wireSnip, spoiler: !!st.spoiler, comic_id: comic ? comic.comic_id : null, comic_title: comic ? comic.comic_title : null, comic_cover: comic ? comic.comic_cover : null, comic_chapter: comic ? comic.comic_chapter : null }) });
      }
      if (typeof window.__fzOnChatSent === 'function') window.__fzOnChatSent();
      st.reply = null; st.image = null; st.comic = null; st.spoiler = false; st.panel = '';
      st.busy = false; st.draft = '';
      var inp = $('fzcInp'); if (inp) inp.value = '';
      paintComposer();
      await load();
    } catch (e) {
      cache[st.room] = (cache[st.room] || []).filter(function (m) { return !m._tmp; });
      st.busy = false; st.draft = text;
      paintFeed(true); paintComposer();
      toast(friendly(e));
    }
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'fzc-toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 2800);
  }

  /* ---------- kait ke aplikasi ---------- */
  function fitViewport() {
    var root = document.querySelector('.fzc-page');
    if (!root) return;
    var vv = window.visualViewport;
    root.style.height = (vv ? vv.height : window.innerHeight) + 'px';
    root.style.top = (vv ? vv.offsetTop : 0) + 'px';
    var feed = $('fzcFeed');
    if (feed && cur && cur.painted) feed.scrollTop = feed.scrollHeight;
  }

  async function sync(st) {
    if (!st || st.nav !== 'komunitas' || !st.room || !$('fzcFeed')) { stop(); return; }
    var sameRoom = cur && cur.room === st.room;
    if (!sameRoom) {
      stop();
      cur = { room: st.room, sig: '', painted: false, loaded: false, error: '', reply: null, image: null, panel: '', busy: false, draft: '' };
    }
    cur.user = st.user || null;
    cur.adm = await refreshAdmin(st.user);
    if (!cur || cur.room !== st.room) return;
    cur.me = st.user ? { key: await userKey(st.user), uid: window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : '' } : null;
    if (cur.me && String(st.room || '').indexOf('dm_') === 0 && window.FZCrypto && window.FZCrypto.publishPublicKey) {
      try { await window.FZCrypto.publishPublicKey(cur.me.key); } catch (e) {}
    }
    if (!cur || cur.room !== st.room) return;
    if (!sameRoom) { cur.painted = false; cur.sig = ''; }
    paintFeed(!sameRoom); paintComposer();
    if (cur.adm && adminToken() && !(st.user && st.user.admin)) rest('rpc/fahmzy_admin_check', { method: 'POST', body: JSON.stringify({ p_token: adminToken() }) }).then(function (ok) {
      if (ok === false) { try { localStorage.removeItem('fz_admin_token'); } catch (e) {} if (cur) { cur.adm = false; paintFeed(true); paintComposer(); } }
    }).catch(function () {});
    if (!vvBound && window.visualViewport) { vvBound = true; window.visualViewport.addEventListener('resize', fitViewport); window.visualViewport.addEventListener('scroll', fitViewport); }
    fitViewport();
    if (!sameRoom || !cur.timer) { load(); schedule(); }
  }
  function stop() { if (cur) { clearTimeout(cur.timer); cur = null; } }

  /* ---------- event ---------- */
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'fzcMsgMenu') { closeMsgMenu(); return; }
    var b = e.target.closest && e.target.closest('[data-fzc]');
    if (!b || !cur) return;
    var a = b.getAttribute('data-fzc');
    if (a === 'retry') { cur.error = ''; cur.loaded = false; paintFeed(true); load(); }
    else if (a === 'pick') { cur.draft = ($('fzcInp') || {}).value || ''; cur.panel = cur.panel === 'image' ? '' : 'image'; paintComposer(); }
    else if (a === 'pick-file') { var f = $('fzcFile'); if (f) f.click(); }
    else if (a === 'drop-img') { cur.draft = ($('fzcInp') || {}).value || ''; cur.image = null; paintComposer(); }
    else if (a === 'drop-comic') { cur.draft = ($('fzcInp') || {}).value || ''; cur.comic = null; paintComposer(); }
    else if (a === 'spoiler') { cur.draft = ($('fzcInp') || {}).value || ''; cur.spoiler = !cur.spoiler; paintComposer(); }
    else if (a === 'mention-open') { cur.draft = ($('fzcInp') || {}).value || ''; cur.panel = 'mention'; cur.mentionQ = ''; paintComposer(); }
    else if (a === 'mention-pick') { insertMention(b.getAttribute('data-user')); }
    else if (a === 'book') { cur.draft = ($('fzcInp') || {}).value || ''; cur.panel = cur.panel === 'book' ? '' : 'book'; paintComposer(); }
    else if (a === 'book-pick') {
      var hit = catalog().filter(function (s) { return String(s.id || s.manga_id || s.folder) === b.getAttribute('data-id'); })[0];
      cur.comic = comicFrom(hit);
      cur.panel = '';
      cur.draft = ($('fzcInp') || {}).value || '';
      paintComposer();
    }
    else if (a === 'who') {
      var who = (cache[cur.room] || []).find(function (x) { return String(x.id) === String(b.getAttribute('data-id')); });
      if (who) openWhoProfile(who);
    }
    else if (a === 'close-who') { var sh = document.getElementById('fzChatProfile'); if (sh) sh.remove(); }
    else if (a === 'share-who') {
      if (window.FZShare) window.FZShare.open({ username: b.getAttribute('data-user'), name: b.getAttribute('data-name') });
    }
    else if (a === 'mention') {
      var un = b.getAttribute('data-user');
      rest('fahmzy_public_profiles?username=eq.' + encodeURIComponent(un) + '&select=username&limit=1').then(function () { openWhoByName(un); }).catch(function () { openWhoByName(un); });
    }
    else if (a === 'jump') {
      var target = document.querySelector('.fzc-msg[data-id="' + b.getAttribute('data-id') + '"]');
      if (target) target.scrollIntoView({ block: 'center' });
    }
    else if (a === 'reveal') {
      var rid = b.getAttribute('data-id');
      (cache[cur.room] || []).forEach(function (m) { if (String(m.id) === rid) m._open = true; });
      paintFeed(true);
    }
    else if (a === 'cancel-reply') { cur.draft = ($('fzcInp') || {}).value || ''; cur.reply = null; paintComposer(); }
    else if (a === 'menu') { openMsgMenu(findMsg(b.getAttribute('data-id'))); }
    else if (a === 'close-menu') { closeMsgMenu(); }
    else if (a === 'copy') {
      var copied = findMsg(b.getAttribute('data-id'));
      closeMsgMenu();
      if (copied && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copied.body || replySnip(copied)).catch(function () {});
    }
    else if (a === 'reply') {
      startReply(findMsg(b.getAttribute('data-id')));
    }
    else if (a === 'del') {
      closeMsgMenu();
      if (!confirm('Hapus pesan ini untuk semua orang?')) return;
      var did = Number(b.getAttribute('data-id')), room = cur.room;
      var mine = (cache[room] || []).some(function (m) { return m.id === did && cur.me && (m.user_key === cur.me.key || m.profile_key === cur.me.key || (cur.me.uid && m.owner_id === cur.me.uid)); });
      var req = cur.adm
        ? rest('rpc/fahmzy_admin_delete', { method: 'POST', body: JSON.stringify({ p_token: adminToken(), p_id: did }) })
        : rest('rpc/fahmzy_delete_own_message', { method: 'POST', body: JSON.stringify({ p_id: did }) });
      if (!cur.adm && !mine) return;
      req.then(function () {
        cache[room] = (cache[room] || []).filter(function (m) { return m.id !== did; });
        paintFeed(true);
      }).catch(function (er) { toast(friendly(er)); });
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'fzcForm') { e.preventDefault(); send(($('fzcInp') || {}).value); }
  });
  document.addEventListener('input', function (e) {
    if (!cur || !e.target) return;
    if (e.target.id === 'fzcInp') {
      var val = e.target.value || '';
      var at = val.lastIndexOf('@');
      if (at >= 0 && (at === 0 || /\s/.test(val.charAt(at - 1))) && val.slice(at + 1).indexOf(' ') < 0) {
        cur.mentionQ = val.slice(at + 1);
        if (cur.panel !== 'mention') { cur.draft = val; cur.panel = 'mention'; paintComposer(); }
        else fillMentions(cur.mentionQ);
      } else if (cur.panel === 'mention') {
        cur.panel = '';
        cur.draft = val;
        paintComposer();
      }
    }
    if (e.target.id === 'fzcBookQ') { cur.bookQ = e.target.value; fillBooks(cur.bookQ); }
  });
  function openWhoByName(username) {
    var m = (cache[cur.room] || []).filter(function (x) { return String(x.username || '').toLowerCase() === String(username || '').toLowerCase(); })[0];
    if (m) { openWho(m.id); return; }
    rest('fahmzy_public_profiles?username=eq.' + encodeURIComponent(username) + '&select=user_key,display_name,username,avatar,frame,bio&limit=1').then(function (rows) {
      var p = rows && rows[0];
      if (!p) return;
      openWhoProfile({ display_name: p.display_name, username: p.username, avatar: p.avatar, frame: p.frame, bio: p.bio, user_key: p.user_key });
    }).catch(function () {});
  }
  function openWhoProfile(m) {
    var old = document.getElementById('fzChatProfile');
    if (old) old.remove();
    var sheet = document.createElement('div');
    sheet.id = 'fzChatProfile';
    sheet.className = 'fzc-profile';
    sheet.innerHTML = '<div class="fzc-profile-card">' + avatarHtml(m) +
      '<b>' + esc(m.display_name || 'Pembaca') + '</b>' +
      (m.is_admin ? '<i class="fzc-adm">ADMIN</i>' : '') +
      '<div>@' + esc(m.username || 'pembaca') + '</div>' +
      '<p>' + esc(m.bio || 'Belum ada bio.') + '</p>' +
      '<button type="button" data-fzc="close-who">Tutup</button>' +
      '<button type="button" class="fzc-sheet-btn" data-fzc="share-who" data-user="' + esc(m.username || '') + '" data-name="' + esc(m.display_name || '') + '">Bagikan</button>' +
      '<a class="fzc-sheet-btn" href="/u/' + encodeURIComponent(m.username || '') + '" data-go="/u/' + encodeURIComponent(m.username || '') + '">Lihat profil</a></div>';
    document.body.appendChild(sheet);
  }
  (function bindSwipe() {
    var startX = 0, startY = 0, row = null, dx = 0;
    document.addEventListener('touchstart', function (e) {
      var msg = e.target.closest && e.target.closest('.fzc-msg');
      if (!msg || !cur) return;
      row = msg;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      dx = 0;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!row) return;
      var mx = e.touches[0].clientX - startX;
      var my = e.touches[0].clientY - startY;
      if (Math.abs(my) > Math.abs(mx) && Math.abs(mx) < 12) return;
      dx = Math.min(0, mx);
      var bub = row.querySelector('.fzc-bub');
      if (bub) bub.style.transform = 'translateX(' + Math.max(-72, dx) + 'px)';
      row.classList.toggle('swiping', dx < -12);
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (!row) return;
      var bub = row.querySelector('.fzc-bub');
      if (bub) { bub.style.transition = 'transform .18s ease'; bub.style.transform = ''; setTimeout(function () { if (bub) bub.style.transition = ''; }, 200); }
      var id = row.getAttribute('data-id');
      row.classList.remove('swiping');
      row = null;
      if (dx < -56 && cur) startReply(findMsg(id));
      dx = 0;
    });
    var press = 0;
    document.addEventListener('pointerdown', function (e) {
      var msg = e.target.closest && e.target.closest('.fzc-msg');
      if (!msg || !cur) return;
      clearTimeout(press);
      press = setTimeout(function () {
        openMsgMenu(findMsg(msg.getAttribute('data-id')));
      }, 480);
    });
    document.addEventListener('pointerup', function () { clearTimeout(press); });
    document.addEventListener('pointermove', function () { clearTimeout(press); });
  })();
  document.addEventListener('change', async function (e) {
    if (!e.target || e.target.id !== 'fzcFile' || !cur) return;
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) return toast('Pilih file gambar.');
    try {
      var blob = await compress(f);
      if (blob.size > 1500000) return toast('Gambar terlalu besar (maks 1,5 MB).');
      cur.draft = ($('fzcInp') || {}).value || '';
      cur.image = { blob: blob, url: URL.createObjectURL(blob) };
      paintComposer();
    } catch (er) { toast(friendly(er)); }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && cur) load(); });

  window.FZChat = { sync: sync, stop: stop };
})();
