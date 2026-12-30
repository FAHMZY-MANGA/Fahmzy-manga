/* FAHMZY MANGA: permintaan teman. Data live ada di supabase/friends.sql. */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var state = { loading: false, error: '', notice: '', friends: [], incoming: [], outgoing: [], query: '', myCode: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() {
    try { return JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e) { return null; }
  }
  async function userKey(u) {
    if (window.FZCrypto && window.FZCrypto.deriveUserKey) return window.FZCrypto.deriveUserKey(u);
    var src = String((u && (u.email || u.id || u.username)) || 'anon').toLowerCase();
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fahmzy-chat-user-v2|' + src));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 32);
  }
  function dmRoom(a, b) {
    return 'dm_' + [a, b].sort().join('').slice(0, 32);
  }
  function hdr(extra) {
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

  function paint() {
    var box = document.getElementById('fzFriendsMount');
    if (!box) return;
    var u = user();
    if (!u) { box.innerHTML = ''; return; }
    var h = '<div class="fz-fr-head"><b>Teman</b><span>' + state.friends.length + '</span></div>';
    if (state.loading) h += '<div class="fz-fr-note">Memuat daftar teman...</div>';
    else if (state.error) h += '<div class="fz-fr-note">' + esc(state.error) + ' <button type="button" data-fzf="reload">Coba lagi</button></div>';
    if (state.notice) h += '<div class="fz-fr-note">' + esc(state.notice) + '</div>';
    h += '<div class="fz-fr-note">Kode teman kamu: <b>' + esc(state.myCode || '...') + '</b></div>';
    h += '<form class="fz-fr-add" id="fzFriendForm"><input id="fzFriendName" maxlength="64" placeholder="Kode teman atau nama" value="' + esc(state.query) + '"><button type="submit">Kirim</button></form>';
    if (state.incoming.length) {
      h += '<div class="fz-fr-lbl">Permintaan masuk</div>' + state.incoming.map(function (r) {
        return '<div class="fz-fr-row"><span>' + esc(r.from_name) + '</span><span class="fz-fr-acts"><button type="button" data-fzf="accept" data-id="' + esc(r.id) + '">Terima</button><button type="button" data-fzf="decline" data-id="' + esc(r.id) + '">Tolak</button></span></div>';
      }).join('');
    }
    if (state.outgoing.length) {
      h += '<div class="fz-fr-lbl">Menunggu jawaban</div>' + state.outgoing.map(function (r) {
        return '<div class="fz-fr-row"><span>' + esc(r.to_name) + '</span><span class="mute">Terkirim</span></div>';
      }).join('');
    }
    h += '<div class="fz-fr-lbl">Daftar teman</div>';
    h += state.friends.length ? state.friends.map(function (f) {
      return '<div class="fz-fr-row"><span>' + esc(f.name) + '</span><button type="button" data-fzf="chat" data-key="' + esc(f.key) + '" data-name="' + esc(f.name) + '">Chat</button></div>';
    }).join('') : '<div class="fz-fr-note">Belum ada teman. Kirim permintaan dengan nama mereka.</div>';
    box.innerHTML = h;
  }

  async function refresh() {
    var u = user();
    if (!u || !document.getElementById('fzFriendsMount')) return;
    state.loading = true; state.error = ''; paint();
    try {
      var me = await userKey(u);
      state.myCode = me;
      var rows = await rest('fahmzy_friend_requests?or=(from_key.eq.' + me + ',to_key.eq.' + me + ')&select=id,from_key,to_key,from_name,to_name,status&order=id.desc');
      state.incoming = []; state.outgoing = []; state.friends = [];
      (rows || []).forEach(function (r) {
        if (r.status === 'pending' && r.to_key === me) state.incoming.push(r);
        else if (r.status === 'pending' && r.from_key === me) state.outgoing.push(r);
        else if (r.status === 'accepted') {
          state.friends.push({ key: r.from_key === me ? r.to_key : r.from_key, name: r.from_key === me ? r.to_name : r.from_name });
        }
      });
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
    if (!u || !name) { state.notice = 'Isi kode teman atau nama dulu.'; paint(); return; }
    state.query = name; state.notice = 'Mengirim permintaan...'; state.error = ''; paint();
    try {
      var me = await userKey(u);
      var target = '';
      if (/^[a-f0-9]{16,64}$/i.test(name)) target = name.toLowerCase().slice(0, 32);
      else {
        var found = await rest('fahmzy_chat_messages?or=(username.eq.' + encodeURIComponent(name) + ',display_name.eq.' + encodeURIComponent(name) + ')&select=user_key,display_name&limit=1');
        if (found && found[0] && found[0].user_key) target = found[0].user_key;
      }
      if (!target) { state.notice = 'Teman tidak ditemukan. Pakai kode teman dari profil mereka.'; paint(); return; }
      if (target === me) { state.notice = 'Tidak bisa menambahkan diri sendiri.'; paint(); return; }
      await rest('fahmzy_friend_requests', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ from_key: me, to_key: target, from_name: u.name || u.username || 'Pembaca', to_name: name, status: 'pending' }) });
      state.query = '';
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

  async function openChat(theirKey) {
    var u = user();
    if (!u || !theirKey) return;
    var me = await userKey(u);
    var room = dmRoom(me, theirKey);
    if (window.__fzNav) {
      try {
        var Snav = window.__fzNav();
      } catch (e) {}
    }
    sessionStorage.setItem('fz_open_room', room);
    var btn = document.querySelector('[data-act="nav"][data-v="komunitas"]');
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
    if (a === 'reload') refresh();
    else if (a === 'accept') setStatus(b.getAttribute('data-id'), 'accepted');
    else if (a === 'decline') setStatus(b.getAttribute('data-id'), 'declined');
    else if (a === 'chat') openChat(b.getAttribute('data-key'));
  });

  window.FZFriends = { mount: refresh, dmRoom: dmRoom };
})();
