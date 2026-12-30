/* FAHMZY MANGA: panel admin. Data hanya lewat RPC yang mengecek fahmzy_is_admin. */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var state = { tab: 'home', chat: [], offset: 0, total: 0, users: [], badge: null };

  function base() { return String(SB.url || '').replace(/\/+$/, ''); }
  function headers(extra) {
    var h = (window.FZAuth && window.FZAuth.headers) ? window.FZAuth.headers({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
    return Object.assign(h, extra || {});
  }
  function rest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    return f(base() + '/rest/v1/' + path, Object.assign({ headers: headers() }, opts || {})).then(function (r) {
      return r.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
        if (!r.ok) throw new Error((data && (data.message || data.hint)) || ('HTTP ' + r.status));
        return data;
      });
    });
  }
  function rpc(name, body) {
    return rest('rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function card(title, body) {
    return '<section class="fz-adm-card"><h2>' + esc(title) + '</h2>' + body + '</section>';
  }

  async function signingCard() {
    var info = {};
    var links = 'Belum dicek';
    try { info = await fetch('/app-signing.json', { cache: 'no-store' }).then(function (r) { return r.json(); }); } catch (e) {}
    try {
      var res = await fetch('https://fahmzymanga.my.id/.well-known/assetlinks.json', { cache: 'no-store' });
      var text = await res.text();
      var type = res.headers.get('content-type') || '';
      var ok = res.ok && text.indexOf(info.sha256 || '___') >= 0;
      links = (ok ? 'Cocok' : 'Belum cocok') + ' · HTTP ' + res.status + ' · ' + (type || 'tanpa content-type');
    } catch (e) { links = 'Tidak bisa dibuka dari halaman ini'; }
    return card('Aplikasi & Tanda tangan',
      '<dl class="fz-adm-dl"><div><dt>Paket</dt><dd>' + esc(info.package || 'com.fahmzy.manga') + '</dd></div>' +
      '<div><dt>Versi</dt><dd>' + esc(info.versionName || '-') + ' (' + esc(info.versionCode || '-') + ')</dd></div>' +
      '<div><dt>Rilis</dt><dd>' + esc(info.released_at || 'Menunggu CI') + '</dd></div>' +
      '<div><dt>SHA-256</dt><dd>' + esc(info.sha256 || '-') + '</dd></div>' +
      '<div><dt>SHA-1</dt><dd>' + esc(info.sha1 || '-') + '</dd></div>' +
      '<div><dt>assetlinks</dt><dd>' + esc(links) + '</dd></div></dl>' +
      '<a class="btn-sketch" href="' + esc(info.apkUrl || '#') + '">Unduh APK</a>');
  }

  function chatCard() {
    return card('Riwayat chat',
      '<p class="fz-adm-note">Pesan pribadi terenkripsi. Admin tidak bisa membaca isi DM, dan panel ini tidak membuka enkripsi itu.</p>' +
      '<div class="fz-adm-filters">' +
      '<select id="fzAdmRoom"><option value="">Semua ruang publik</option><option>umum</option><option>pengumuman</option><option>rekomendasi</option><option>teori-spoiler</option><option>fanart</option><option>off-topic</option></select>' +
      '<input id="fzAdmQ" placeholder="Cari teks">' +
      '<input id="fzAdmUser" placeholder="Pengguna">' +
      '<input id="fzAdmFrom" type="date"><input id="fzAdmTo" type="date">' +
      '<label><input id="fzAdmDel" type="checkbox"> Termasuk yang dihapus</label>' +
      '<button type="button" class="btn-sketch" data-adm="chat">Tampilkan</button></div>' +
      '<div id="fzAdmChat"></div>');
  }

  async function loadChat() {
    var box = $('fzAdmChat');
    if (!box) return;
    box.textContent = 'Memuat...';
    try {
      var rows = await rpc('fahmzy_admin_chat_history', {
        p_room: ($('fzAdmRoom') || {}).value || '',
        p_q: ($('fzAdmQ') || {}).value || '',
        p_user: ($('fzAdmUser') || {}).value || '',
        p_from: ($('fzAdmFrom') || {}).value || null,
        p_to: ($('fzAdmTo') || {}).value || null,
        p_deleted: !!(($('fzAdmDel') || {}).checked),
        p_limit: 30,
        p_offset: state.offset
      });
      state.chat = rows || [];
      state.total = state.chat[0] ? Number(state.chat[0].total) : 0;
      if (!state.chat.length) { box.textContent = 'Tidak ada pesan.'; return; }
      box.innerHTML = state.chat.map(function (m) {
        return '<article class="fz-adm-row' + (m.deleted ? ' off' : '') + '"><b>' + esc(m.display_name) + '</b> <span>@' + esc(m.username) + ' · ' + esc(m.room) + '</span>' +
          '<p>' + esc(m.body) + '</p><small>' + esc(m.created_at) + (m.deleted ? ' · dihapus' : '') + '</small>' +
          (m.deleted ? '' : '<button type="button" data-adm="chat-del" data-id="' + esc(m.id) + '">Hapus</button>') + '</article>';
      }).join('') + '<div class="fz-adm-page"><button type="button" data-adm="chat-prev">Sebelumnya</button><span>' + (state.offset + 1) + '–' + Math.min(state.offset + 30, state.total) + ' / ' + state.total + '</span><button type="button" data-adm="chat-next">Berikutnya</button></div>';
    } catch (e) { box.textContent = 'Riwayat chat hanya untuk admin.'; }
  }

  async function moderationHtml() {
    var reports = [], pins = [], users = [];
    try { reports = await rpc('fahmzy_admin_forum_reports') || []; } catch (e) {}
    try { pins = await rpc('fahmzy_admin_forum_pins') || []; } catch (e) {}
    try { users = await rpc('fahmzy_admin_users', { p_q: '', p_limit: 20, p_offset: 0 }) || []; } catch (e) {}
    return card('Moderasi',
      '<h3>Laporan forum</h3>' + (reports.length ? reports.map(function (r) {
        return '<div class="fz-adm-row"><b>' + esc(r.title || 'Laporan') + '</b><p>' + esc(r.reason) + '</p></div>';
      }).join('') : '<p class="fz-adm-note">Belum ada laporan.</p>') +
      '<h3>Sematan</h3>' + pins.map(function (p) {
        return '<div class="fz-adm-row"><b>' + esc(p.title) + '</b><button type="button" data-adm="pin" data-id="' + esc(p.id) + '" data-on="' + (p.pinned ? '0' : '1') + '">' + (p.pinned ? 'Lepas sematan' : 'Sematkan') + '</button></div>';
      }).join('') +
      '<h3>Pengguna</h3><input id="fzAdmUserQ" placeholder="Cari nama atau username"><button type="button" data-adm="users">Cari</button><div id="fzAdmUsers">' +
      users.map(userRow).join('') + '</div>' +
      '<p><a href="/admin-akses" data-go="/admin-akses">Buka log akses</a></p>');
  }
  function userRow(u) {
    return '<div class="fz-adm-row"><b>' + esc(u.display_name) + '</b> <span>@' + esc(u.username) + '</span><small>' + esc(u.badges || 'Tanpa lencana') + '</small></div>';
  }

  function customHtml() {
    var frames = (window.FZ_FRAMES || []).map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>'; }).join('');
    return card('Kustomisasi',
      '<h3>Editor lencana</h3>' +
      '<input id="fzBdName" placeholder="Nama"><input id="fzBdHow" placeholder="Deskripsi">' +
      '<select id="fzBdRarity"><option>COMMON</option><option>RARE</option><option>EPIC</option><option>LEGENDARY</option><option>MYTHIC</option><option>DEWA</option></select>' +
      '<label>Warna <input id="fzBdColor" type="color" value="#F6D58A"></label>' +
      '<label>Gradasi <input id="fzBdColor2" type="color" value="#64D8CB"></label>' +
      '<label><input id="fzBdGlow" type="checkbox" checked> Glow</label>' +
      '<label>Intensitas <input id="fzBdGlowLv" type="range" min="0" max="100" value="55"></label>' +
      '<label><input id="fzBdShim" type="checkbox"> Shimmer</label>' +
      '<select id="fzBdIcon"><option value="star">Bintang</option><option value="shield">Perisai</option><option value="crown">Mahkota</option><option value="book">Buku</option></select>' +
      '<input id="fzBdFile" type="file" accept="image/png,image/svg+xml">' +
      '<div id="fzBdPreview" class="fz-adm-preview"></div>' +
      '<button type="button" class="btn-sketch" data-adm="badge-save">Simpan lencana</button>' +
      '<div id="fzBdList"></div>' +
      '<h3>Hadiah lencana</h3>' +
      '<input id="fzGiftQ" placeholder="Cari nama atau @username"><button type="button" data-adm="gift-search">Cari</button>' +
      '<div id="fzGiftUsers"></div><select id="fzGiftBadge"></select><input id="fzGiftNote" placeholder="Catatan opsional">' +
      '<button type="button" data-adm="gift-give">Berikan</button><button type="button" data-adm="gift-revoke">Cabut</button>' +
      '<div id="fzGiftLog"></div>' +
      '<h3>Gaya pengguna</h3>' +
      '<input id="fzStyleQ" placeholder="Cari pengguna"><button type="button" data-adm="style-search">Cari</button><div id="fzStyleUsers"></div>' +
      '<label>Warna nama <input id="fzStColor" type="color" value="#F6D58A"></label>' +
      '<label>Gradasi <input id="fzStColor2" type="color" value="#64D8CB"></label>' +
      '<label><input id="fzStAnim" type="checkbox"> Gradasi bergerak</label>' +
      '<label>Aksen gelembung <input id="fzStBubble" type="color" value="#64D8CB"></label>' +
      '<label>Bingkai <select id="fzStFrame"><option value="">Ikuti pilihan pengguna</option>' + frames + '</select></label>' +
      '<label><input id="fzStGlow" type="checkbox"> Glow nama</label>' +
      '<div id="fzStPreview" class="fz-adm-preview"><div class="fzc-msg"><div class="fzc-bub"><b id="fzStName">Nama pembaca</b><div>Contoh pesan chat.</div></div></div></div>' +
      '<button type="button" class="btn-sketch" data-adm="style-save">Simpan gaya</button>' +
      '<h3>Default global</h3>' +
      '<label>Warna nama admin <input id="fzDefAdmin" type="color" value="#F6D58A"></label>' +
      '<button type="button" data-adm="defaults">Simpan default</button>' +
      '<h3>Changelog aplikasi</h3><textarea id="fzChangeLog" rows="4" placeholder="Satu fitur per baris"></textarea>' +
      '<button type="button" data-adm="changelog">Simpan changelog</button>');
  }

  function previewBadge() {
    var box = $('fzBdPreview');
    if (!box || !window.FZStyle) return;
    var badge = {
      name: ($('fzBdName') || {}).value || 'Lencana',
      color: ($('fzBdColor') || {}).value,
      color2: ($('fzBdColor2') || {}).value,
      glow: !!(($('fzBdGlow') || {}).checked),
      glow_level: Number((($('fzBdGlowLv') || {}).value || 40)) / 100,
      shimmer: !!(($('fzBdShim') || {}).checked)
    };
    box.innerHTML = '<div>Di samping nama: <b>Pembaca</b> ' + window.FZStyle.badgeHtml(badge) + '</div>' +
      '<div class="fz-badge-card">' + window.FZStyle.badgeHtml(badge) + '<small>' + esc(($('fzBdHow') || {}).value || 'Deskripsi') + '</small></div>';
  }
  function previewStyle() {
    var name = $('fzStName');
    if (!name) return;
    var c1 = ($('fzStColor') || {}).value;
    var c2 = ($('fzStColor2') || {}).value;
    name.style.backgroundImage = 'linear-gradient(90deg,' + c1 + ',' + c2 + ')';
    name.style.webkitBackgroundClip = 'text';
    name.style.color = 'transparent';
    name.style.textShadow = ($('fzStGlow') || {}).checked ? '0 0 8px ' + c1 : 'none';
    var bub = document.querySelector('#fzStPreview .fzc-bub');
    if (bub) bub.style.boxShadow = 'inset 0 0 0 1.5px ' + (($('fzStBubble') || {}).value || '#64D8CB');
  }

  async function refreshCustom() {
    previewBadge();
    previewStyle();
    try {
      var badges = await rest('fahmzy_badges?select=id,name,rarity,custom&order=sort');
      var list = $('fzBdList');
      var sel = $('fzGiftBadge');
      if (sel) sel.innerHTML = (badges || []).map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>'; }).join('');
      if (list) list.innerHTML = (badges || []).filter(function (b) { return b.custom; }).map(function (b) {
        return '<div class="fz-adm-row"><b>' + esc(b.name) + '</b><button type="button" data-adm="badge-del" data-id="' + esc(b.id) + '">Hapus</button></div>';
      }).join('');
    } catch (e) {}
    try {
      var log = await rpc('fahmzy_admin_gift_log');
      if ($('fzGiftLog')) $('fzGiftLog').innerHTML = (log || []).map(function (g) {
        return '<div class="fz-adm-row"><span>' + esc(g.action) + ' ' + esc(g.badge_id) + ' → @' + esc(g.username) + '</span><small>' + esc(g.created_at) + (g.note ? ' · ' + esc(g.note) : '') + '</small></div>';
      }).join('');
    } catch (e) {}
    try {
      var copy = await rest('fahmzy_app_copy?id=eq.1&select=changelog');
      if ($('fzChangeLog') && copy && copy[0]) $('fzChangeLog').value = (copy[0].changelog || []).join('\n');
    } catch (e) {}
  }

  async function uploadIcon(file) {
    if (!file) return { icon_url: '', svg: '' };
    if (file.size > 80000) throw new Error('Ikon maksimal 80 KB.');
    if (file.type === 'image/svg+xml') {
      var text = await file.text();
      var clean = window.FZStyle ? window.FZStyle.sanitizeSvg(text) : '';
      if (!clean) throw new Error('SVG tidak aman.');
      return { icon_url: '', svg: clean };
    }
    if (file.type !== 'image/png') throw new Error('Pakai SVG atau PNG.');
    var path = 'icons/' + Date.now() + '.png';
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(base() + '/storage/v1/object/fahmzy-badges/' + path, {
      method: 'POST', headers: headers({ 'Content-Type': 'image/png' }), body: file
    });
    if (!res.ok) throw new Error('Unggah ikon gagal.');
    return { icon_url: base() + '/storage/v1/object/public/fahmzy-badges/' + path, svg: '' };
  }

  var picked = null;
  async function searchUsers(q, target) {
    var rows = await rpc('fahmzy_admin_users', { p_q: String(q || '').replace(/^@/, ''), p_limit: 8, p_offset: 0 });
    var box = $(target);
    if (!box) return;
    box.innerHTML = (rows || []).map(function (u) {
      return '<button type="button" class="fz-adm-row" data-adm="pick" data-id="' + esc(u.owner_id) + '" data-name="' + esc(u.display_name) + '">' + esc(u.display_name) + ' @' + esc(u.username) + '</button>';
    }).join('') || 'Tidak ketemu.';
  }

  async function mount() {
    var root = $('fzAdminMount');
    if (!root) return;
    var ok = false;
    try { ok = await rpc('fahmzy_is_admin') === true; } catch (e) { ok = false; }
    if (!ok) { root.innerHTML = '<div class="empty">Panel admin hanya untuk admin.</div>'; return; }
    root.innerHTML = await signingCard() + chatCard() + await moderationHtml() + customHtml();
    await refreshCustom();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-adm]');
    if (!b) return;
    var act = b.getAttribute('data-adm');
    if (act === 'chat') { state.offset = 0; loadChat(); }
    if (act === 'chat-next') { state.offset += 30; loadChat(); }
    if (act === 'chat-prev') { state.offset = Math.max(0, state.offset - 30); loadChat(); }
    if (act === 'chat-del') rpc('fahmzy_admin_chat_delete', { p_id: Number(b.getAttribute('data-id')) }).then(loadChat).catch(function (err) { alert(err.message); });
    if (act === 'pin') rpc('fahmzy_admin_forum_pin', { p_id: Number(b.getAttribute('data-id')), p_pinned: b.getAttribute('data-on') === '1' }).then(mount);
    if (act === 'users') rpc('fahmzy_admin_users', { p_q: ($('fzAdmUserQ') || {}).value || '', p_limit: 20, p_offset: 0 }).then(function (rows) {
      if ($('fzAdmUsers')) $('fzAdmUsers').innerHTML = (rows || []).map(userRow).join('');
    });
    if (act === 'badge-save') {
      uploadIcon(($('fzBdFile') || {}).files && $('fzBdFile').files[0]).then(function (icon) {
        return rpc('fahmzy_admin_save_badge', {
          p_id: '', p_name: $('fzBdName').value, p_how: $('fzBdHow').value, p_rarity: $('fzBdRarity').value,
          p_color: $('fzBdColor').value, p_color2: $('fzBdColor2').value, p_glow: $('fzBdGlow').checked,
          p_glow_level: Number($('fzBdGlowLv').value) / 100, p_shimmer: $('fzBdShim').checked,
          p_icon: $('fzBdIcon').value, p_icon_url: icon.icon_url, p_svg: icon.svg
        });
      }).then(refreshCustom).catch(function (err) { alert(err.message); });
    }
    if (act === 'badge-del') rpc('fahmzy_admin_delete_badge', { p_id: b.getAttribute('data-id') }).then(refreshCustom);
    if (act === 'gift-search') searchUsers(($('fzGiftQ') || {}).value, 'fzGiftUsers').catch(function (err) { alert(err.message); });
    if (act === 'style-search') searchUsers(($('fzStyleQ') || {}).value, 'fzStyleUsers').catch(function (err) { alert(err.message); });
    if (act === 'pick') { picked = b.getAttribute('data-id'); if ($('fzStName')) $('fzStName').textContent = b.getAttribute('data-name') || 'Nama pembaca'; }
    if (act === 'gift-give' || act === 'gift-revoke') {
      if (!picked) return alert('Pilih pengguna dulu.');
      rpc('fahmzy_admin_gift_badge', { p_owner: picked, p_badge: $('fzGiftBadge').value, p_note: $('fzGiftNote').value, p_give: act === 'gift-give' }).then(refreshCustom).catch(function (err) { alert(err.message); });
    }
    if (act === 'style-save') {
      if (!picked) return alert('Pilih pengguna dulu.');
      rpc('fahmzy_admin_set_style', {
        p_owner: picked, p_name_color: $('fzStColor').value, p_name_color2: $('fzStColor2').value,
        p_animated: $('fzStAnim').checked, p_bubble: $('fzStBubble').value, p_frame: $('fzStFrame').value, p_glow: $('fzStGlow').checked
      }).then(function () { alert('Gaya tersimpan.'); }).catch(function (err) { alert(err.message); });
    }
    if (act === 'defaults') rpc('fahmzy_admin_set_defaults', { p_admin_color: $('fzDefAdmin').value, p_admin_badge: null, p_dewa_badge: null }).catch(function (err) { alert(err.message); });
    if (act === 'changelog') {
      var lines = String(($('fzChangeLog') || {}).value || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 12);
      rpc('fahmzy_admin_save_changelog', { p_lines: lines }).catch(function (err) { alert(err.message); });
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target && /^fzBd/.test(e.target.id || '')) previewBadge();
    if (e.target && /^fzSt/.test(e.target.id || '')) previewStyle();
  });

  window.FZAdmin = { mount: mount };
})();
