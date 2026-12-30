/* FAHMZY MANGA: teman, profil teman, dan chat pribadi. SQL: supabase/friends.sql lalu supabase/friends_profiles.sql. */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var state = { loading: false, error: '', notice: '', friends: [], incoming: [], outgoing: [], query: '', myCode: '', profile: null };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() {
    try { return JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e) { return null; }
  }
  function storeGet(k, d) {
    try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; }
  }
  async function userKey(u) {
    if (u && u.user_key) return u.user_key;
    if (window.FZCrypto && window.FZCrypto.deriveUserKey) return window.FZCrypto.deriveUserKey(u);
    var src = String((u && (u.email || u.id || u.username)) || 'anon').toLowerCase();
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fahmzy-chat-user-v2|' + src));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 32);
  }
  function dmRoom(a, b) {
    return 'dm_' + [a, b].sort().join('').slice(0, 32);
  }
  function hdr(extra) {
    if (window.FZAuth && window.FZAuth.headers) return window.FZAuth.headers(extra || {});
    return Object.assign({ apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, extra || {});
  }
  async function rest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(BASE + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: hdr((opts && opts.headers) || {}) }));
    var txt = await res.text(), data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!res.ok) {
      var err = new Error((data && (data.message || data.hint)) || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    return data;
  }
  function friendly(e) {
    if (!e) return 'Daftar teman belum bisa dimuat.';
    if (e.status === 404) return 'Fitur teman belum aktif di server. Coba lagi nanti.';
    return 'Daftar teman belum bisa dimuat. Cek koneksi lalu coba lagi.';
  }
  function frameUrl(frameId) {
    var list = window.FZ_FRAMES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === frameId) return list[i].image || list[i].thumb || '';
    }
    return '';
  }
  function avatarBlock(p, size) {
    var sz = size || 64;
    var src = (p && p.avatar) || '';
    var ini = esc(String((p && (p.display_name || p.name)) || '?').trim().charAt(0).toUpperCase() || '?');
    var frame = frameUrl(p && p.frame);
    return '<span class="fz-fr-ava" style="width:' + sz + 'px;height:' + sz + 'px">' +
      (src ? '<img src="' + esc(src) + '" alt="" referrerpolicy="no-referrer">' : '<b>' + ini + '</b>') +
      (frame ? '<img class="fz-fr-frame fz-v23-fr" src="' + esc(frame) + '" alt="">' : '') +
      '</span>';
  }
  function readingItems(list) {
    if (!Array.isArray(list) || !list.length) return '<div class="fz-fr-note">Belum ada riwayat baca yang dibagikan.</div>';
    return '<div class="fz-fr-reads">' + list.slice(0, 8).map(function (it) {
      return '<div class="fz-fr-read"><b>' + esc(it.title || it.st || 'Komik') + '</b><span>' + esc(it.chapter || it.ct || '') + '</span></div>';
    }).join('') + '</div>';
  }

  function paintProfile() {
    var old = document.getElementById('fzFriendProfile');
    if (old) old.remove();
    var p = state.profile;
    if (!p) return;
    var box = document.createElement('div');
    box.id = 'fzFriendProfile';
    box.className = 'fz-fr-profile';
    var h = '<div class="fz-fr-profile-card">' +
      '<button type="button" class="fz-fr-close" data-fzf="close-profile" aria-label="Tutup">Tutup</button>' +
      (p.banner ? '<div class="fz-fr-banner"><img src="' + esc(p.banner) + '" alt=""></div>' : '') +
      '<div class="fz-fr-profile-hero">' + avatarBlock(p, 72) +
      '<div><div class="fz-fr-profile-name">' + esc(p.display_name || p.name || 'Teman') + '</div>' +
      '<div class="fz-fr-note">@' + esc(p.username || 'pembaca') + '</div></div></div>' +
      '<p class="fz-fr-bio">' + esc(p.bio || 'Belum ada bio.') + '</p>';
    if (p.allowed) {
      h += '<div class="fz-fr-lbl">Sedang dibaca</div>' + readingItems(p.reading);
      h += '<div class="fz-fr-lbl">Bookmark</div>' + readingItems(p.bookmarks);
    } else {
      h += '<div class="fz-fr-note">Daftar bacaan hanya bisa dilihat oleh teman.</div>';
    }
      h += '<button type="button" class="fz-fr-chat" data-fzf="share" data-user="' + esc(p.username || '') + '" data-name="' + esc(p.display_name || p.name || 'Teman') + '">Bagikan</button>';
    h += '<button type="button" class="fz-fr-chat" data-fzf="chat" data-key="' + esc(p.user_key || '') + '" data-name="' + esc(p.display_name || p.name || 'Teman') + '">Chat</button></div>';
    box.innerHTML = h;
    document.body.appendChild(box);
  }

  function onKomunitas() {
    try { return !!(window.__fzNav && window.__fzNav().nav === 'komunitas'); } catch (e) { return false; }
  }

  function paint() {
    var box = document.getElementById('fzFriendsMount');
    if (!box) return;
    if (!onKomunitas()) { box.remove(); return; }
    var u = user();
    if (!u) {
      box.innerHTML = '<div class="fz-fr-head"><b>Teman</b></div><div class="fz-fr-note">Masuk dulu untuk menambah teman dan chat pribadi.</div>';
      return;
    }
    var h = '<div class="fz-fr-head"><b>Teman</b><span>' + state.friends.length + '</span></div>';
    if (state.loading) h += '<div class="fz-fr-note">Memuat daftar teman...</div>';
    else if (state.error) h += '<div class="fz-fr-note">' + esc(state.error) + ' <button type="button" data-fzf="reload">Coba lagi</button></div>';
    if (state.notice) h += '<div class="fz-fr-note">' + esc(state.notice) + '</div>';
    h += '<div class="fz-fr-code"><div class="fz-fr-lbl">Kode teman kamu</div><div class="fz-fr-chip"><b>' + esc(state.myCode || '...') + '</b><button type="button" data-fzf="copy">Salin</button><button type="button" data-fzf="share">Bagikan</button></div></div>';
    h += '<form class="fz-fr-add" id="fzFriendForm"><input id="fzFriendName" maxlength="64" placeholder="Masukkan kode teman" value="' + esc(state.query) + '" autocomplete="off"><button type="submit">Kirim</button></form>';
    if (state.incoming.length) {
      h += '<div class="fz-fr-lbl">Permintaan masuk</div>' + state.incoming.map(function (r) {
        return '<div class="fz-fr-row"><span>' + esc(r.from_name) + '</span><span class="fz-fr-acts"><button type="button" data-fzf="accept" data-id="' + esc(r.id) + '">Terima</button><button type="button" data-fzf="decline" data-id="' + esc(r.id) + '">Tolak</button></span></div>';
      }).join('');
    }
    if (state.outgoing.length) {
      h += '<div class="fz-fr-lbl">Menunggu jawaban</div>' + state.outgoing.map(function (r) {
        return '<div class="fz-fr-row"><span>' + esc(r.to_name) + '</span><span class="mute">Menunggu</span></div>';
      }).join('');
    }
    h += '<div class="fz-fr-lbl">Chat pribadi</div>';
    h += state.friends.length ? state.friends.map(function (f) {
      return '<div class="fz-fr-row"><button type="button" class="fz-fr-who" data-fzf="profile" data-key="' + esc(f.key) + '" data-name="' + esc(f.name) + '">' + esc(f.name) + '</button><span class="fz-fr-acts"><button type="button" data-fzf="share" data-user="' + esc(f.username || '') + '" data-name="' + esc(f.name) + '">Bagikan</button><button type="button" data-fzf="chat" data-key="' + esc(f.key) + '" data-name="' + esc(f.name) + '">Chat</button></span></div>';
    }).join('') : '<div class="fz-fr-note">Belum ada teman. Kirim permintaan dengan kode teman mereka.</div>';
    box.innerHTML = h;
  }

  async function syncMine(me) {
    var u = user();
    if (!u || !me) return;
    if (window.FZCrypto && window.FZCrypto.publishPublicKey) {
      try { await window.FZCrypto.publishPublicKey(me); } catch (e) {}
    }
    var hist = storeGet('fm_hist', []).slice(0, 12).map(function (x) {
      return { title: x.st || x.title || 'Komik', chapter: x.ct || x.chapter || '' };
    });
    var catalog = window.__FZ_SERIES_LIST || window.SERIES || [];
    var bm = storeGet('fm_bm', []).slice(0, 12).map(function (x) {
      var id = x && typeof x === 'object' ? (x.id || x.manga_id || x.title) : x;
      var hit = Array.isArray(catalog) ? catalog.filter(function (s) { return String(s.id || s.manga_id || s.folder) === String(id); })[0] : null;
      if (x && typeof x === 'object') return { title: x.title || x.st || (hit && hit.title) || 'Komik', chapter: '' };
      return { title: (hit && hit.title) || String(id), chapter: '' };
    });
    if (!window.FZAuth || !window.FZAuth.uid || !window.FZAuth.uid()) return;
    try {
      await rest('fahmzy_profiles?owner_id=eq.' + encodeURIComponent(window.FZAuth.uid()), {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          display_name: String(u.name || u.username || 'Pembaca').slice(0, 40),
          username: String(u.username || u.name || 'pembaca').slice(0, 30),
          avatar: /^https:\/\//.test(String(u.avatar || '')) ? String(u.avatar).slice(0, 500) : null,
          frame: String((!u.frame || u.frame === 'none') ? 'fr-none' : u.frame).slice(0, 40),
          banner: /^https:\/\//.test(String(u.banner || '')) ? String(u.banner).slice(0, 500) : null,
          reading: hist,
          bookmarks: bm,
          updated_at: new Date().toISOString()
        })
      });
    } catch (e) {}
  }

  async function refresh() {
    var u = user();
    if (!document.getElementById('fzFriendsMount')) return;
    if (!onKomunitas()) { paint(); return; }
    if (!u) { paint(); return; }
    state.loading = true; state.error = ''; paint();
    try {
      if (window.FZAuth && window.FZAuth.token && window.FZAuth.token()) {
        try {
          var ensured = await rest('rpc/fahmzy_ensure_profile', { method: 'POST', body: '{}' });
          if (ensured && ensured.user_key) {
            u.user_key = ensured.user_key;
            try { localStorage.setItem('fm_user', JSON.stringify(u)); } catch (e) {}
          }
        } catch (e) {}
      }
      var me = await userKey(u);
      state.myCode = me;
      await syncMine(me);
      var rows = await rest('fahmzy_friend_requests?or=(from_key.eq.' + me + ',to_key.eq.' + me + ')&select=id,from_key,to_key,from_name,to_name,status&order=id.desc');
      state.incoming = []; state.outgoing = []; state.friends = [];
      (rows || []).forEach(function (r) {
        if (r.status === 'pending' && r.to_key === me) state.incoming.push(r);
        else if (r.status === 'pending' && r.from_key === me) state.outgoing.push(r);
        else if (r.status === 'accepted') {
          state.friends.push({ key: r.from_key === me ? r.to_key : r.from_key, name: r.from_key === me ? r.to_name : r.from_name, username: '' });
        }
      });
      if (state.friends.length) {
        try {
          var keys = state.friends.map(function (f) { return '"' + String(f.key).replace(/"/g, '') + '"'; }).join(',');
          var profs = await rest('fahmzy_public_profiles?user_key=in.(' + keys + ')&select=user_key,username');
          (profs || []).forEach(function (p) {
            state.friends.forEach(function (f) { if (f.key === p.user_key) f.username = p.username || ''; });
          });
        } catch (e2) {}
      }
      state.loading = false;
    } catch (e) {
      state.loading = false;
      state.error = friendly(e);
      state.friends = []; state.incoming = []; state.outgoing = [];
    }
    paint();
  }

  async function sendRequest(name) {
    var u = user();
    name = String(name || '').trim();
    if (!u || !name) { state.notice = 'Masukkan kode teman dulu.'; paint(); return; }
    state.query = ''; state.notice = 'Mengirim permintaan...'; state.error = ''; paint();
    try {
      var me = await userKey(u);
      var found = await rest('rpc/fahmzy_lookup_friend', { method: 'POST', body: JSON.stringify({ p_query: name }) });
      var target = found && found.user_key ? found.user_key : '';
      if (!target) { state.notice = 'Teman tidak ditemukan. Pakai kode teman mereka.'; paint(); return; }
      if (target === me) { state.notice = 'Tidak bisa menambahkan diri sendiri.'; paint(); return; }
      await rest('fahmzy_friend_requests', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ from_key: me, to_key: target, from_owner: window.FZAuth && window.FZAuth.uid ? window.FZAuth.uid() : null, to_owner: found.owner_id || null, from_name: u.name || u.username || 'Pembaca', to_name: found.display_name || found.username || name, status: 'pending' }) });
      state.notice = 'Permintaan teman terkirim.';
      await refresh();
    } catch (e) {
      state.notice = 'Permintaan belum terkirim. Cek koneksi lalu coba lagi.';
      state.loading = false;
      paint();
    }
  }

  async function setStatus(id, status) {
    try {
      await rest('fahmzy_friend_requests?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: status }) });
      await refresh();
    } catch (e) {
      state.error = friendly(e);
      paint();
    }
  }

  async function openProfile(theirKey, name) {
    var u = user();
    if (!u || !theirKey) return;
    try {
      var me = await userKey(u);
      var data = await rest('rpc/fahmzy_friend_profile', { method: 'POST', body: JSON.stringify({ p_viewer: me, p_target: theirKey }) });
      state.profile = data || { display_name: name, user_key: theirKey, allowed: false };
      if (!state.profile.user_key) state.profile.user_key = theirKey;
      paintProfile();
    } catch (e) {
      state.notice = 'Profil teman belum bisa dimuat.';
      paint();
    }
  }

  async function openChat(theirKey, name) {
    var u = user();
    if (!u || !theirKey) return;
    var me = await userKey(u);
    var room = dmRoom(me, theirKey);
    try {
      sessionStorage.setItem('fz_open_room', room);
      sessionStorage.setItem('fz_dm_peer', theirKey);
      sessionStorage.setItem('fz_dm_name', name || 'Teman');
    } catch (e) {}
    state.profile = null;
    var old = document.getElementById('fzFriendProfile');
    if (old) old.remove();
    var btn = document.querySelector('.nav [data-act="nav"][data-v="komunitas"]') || document.querySelector('[data-act="nav"][data-v="komunitas"]');
    if (btn) btn.click();
    else if (typeof window.__fzRender === 'function') window.__fzRender();
  }

  document.addEventListener('submit', function (e) {
    if (!e.target || e.target.id !== 'fzFriendForm') return;
    e.preventDefault();
    var inp = document.getElementById('fzFriendName');
    sendRequest(inp && inp.value);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fzf]');
    if (!b) return;
    var a = b.getAttribute('data-fzf');
    if (a === 'copy') {
      var code = state.myCode || '';
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { state.notice = 'Kode teman disalin.'; paint(); }).catch(function () { state.notice = 'Kode belum bisa disalin.'; paint(); });
      else { state.notice = code; paint(); }
    }
    else if (a === 'share') {
      var shareUser = b.getAttribute('data-user') || '';
      if (!shareUser && state.profile) shareUser = state.profile.username || '';
      if (!shareUser && user()) shareUser = user().username || '';
      if (window.FZShare) window.FZShare.open({ username: shareUser, name: b.getAttribute('data-name') || '' });
      else {
        var shareCode = state.myCode || '';
        if (navigator.share) navigator.share({ title: 'Kode teman FAHMZY', text: shareCode }).catch(function () {});
        else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareCode).then(function () { state.notice = 'Kode teman disalin.'; paint(); });
      }
    }
    else if (a === 'reload') refresh();
    else if (a === 'accept') setStatus(b.getAttribute('data-id'), 'accepted');
    else if (a === 'decline') setStatus(b.getAttribute('data-id'), 'declined');
    else if (a === 'chat') openChat(b.getAttribute('data-key'), b.getAttribute('data-name'));
    else if (a === 'profile') openProfile(b.getAttribute('data-key'), b.getAttribute('data-name'));
    else if (a === 'close-profile') { state.profile = null; var old = document.getElementById('fzFriendProfile'); if (old) old.remove(); }
  });

  window.FZFriends = { mount: refresh, dmRoom: dmRoom };
})();
