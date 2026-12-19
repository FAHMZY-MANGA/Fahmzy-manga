/* === MODUL TERPISAH: KOMUNITAS REAL-USER CHAT & FULL-VIEWPORT (web/pages/komunitas/komunitas.js) v61 === */
window.FZPages = window.FZPages || {};

(function () {
  // Bersihkan cache pesan dummy v2 lama sekali saja agar ruang chat mulai murni kosong
  try {
    if (!localStorage.getItem('fm_chat_v3_cleaned')) {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('fm_chat_v2_') === 0 || k.indexOf('fm_chat_') === 0) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem('fm_chat_v3_cleaned', '1');
    }
  } catch (e) {}

  var CHANNEL_GROUPS = [
    {
      label: 'INFO',
      items: [
        { id: 'pengumuman', name: 'pengumuman', hash: false, emo: '', badge: 'at', readonly: true, roText: 'Hanya admin yang dapat mengirim pesan di #pengumuman', sub: 'Pengumuman resmi FAHMZY MANGA' },
        { id: 'info-komik', name: 'info-komik', hash: false, emo: '', badge: 'at', readonly: true, roText: 'Hanya admin yang dapat mengirim pesan di #info-komik', sub: 'Update rilis & info komik' },
        { id: 'rules', name: 'rules', hash: false, emo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>', badge: '', readonly: true, roText: 'Hanya admin yang dapat mengirim pesan di #rules', sub: 'Aturan komunitas FAHMZY MANGA' },
        { id: 'leaderboard', name: 'Leaderboard', hash: false, emo: '\u2733', badge: '', goLb: true, sub: 'Peringkat Aura musim ini' }
      ]
    },
    {
      label: 'PREMIUM',
      items: [
        { id: 'diskusi-elit', name: 'diskusi-elit', hash: false, emo: '', badge: 'lock', sub: 'Ruang diskusi anggota elit' }
      ]
    },
    {
      label: 'UMUM',
      items: [
        { id: 'umum', name: 'umum', hash: true, emo: '', badge: 'dot', slow: 'Mode lambat \u00B7 10 detik', sub: 'Obrolan santai harian pembaca' },
        { id: 'rekomendasi', name: 'rekomendasi', hash: true, emo: '', badge: 'dot', sub: 'Rekomendasi manga, manhwa & manhua' },
        { id: 'teori-spoiler', name: 'teori-spoiler', hash: true, emo: '', badge: 'dot', sub: 'Diskusi teori & spoiler chapter' },
        { id: 'fanart', name: 'fanart', hash: true, emo: '', badge: 'dot', sub: 'Karya & editan komunitas' },
        { id: 'off-topic', name: 'off-topic', hash: true, emo: '', badge: 'dot', sub: 'Topik bebas di luar komik' },
        { id: 'bt-bt-bt-bt', name: 'bt-bt-bt-bt', hash: true, emo: '', badge: 'dot', sub: 'Ruang obrolan santai' }
      ]
    },
    {
      label: 'DUKUNGAN',
      items: [
        { id: 'respon-aduan', name: 'respon-aduan', hash: true, emo: '', badge: 'dot', readonly: true, roText: 'Hanya admin yang dapat mengirim pesan di #respon-aduan', sub: 'Tindak lanjut laporan & moderasi' },
        { id: 'bantuan', name: 'bantuan', hash: false, emo: '', badge: '', readonly: true, roText: 'Channel ini read-only. Pakai tombol Buka tiket di atas.', sub: 'Bantuan tiket privat dengan moderator' }
      ]
    }
  ];

  var FORUM_ITEMS = [
    { id: 'forum-pengumuman', title: 'Pengumuman', tag: '', emo: '' },
    { id: 'forum-info-komik', title: 'Info Komik', tag: '', emo: '' },
    { id: 'forum-tanya', title: 'Tanya', tag: 'baru', emo: '\u2753' },
    { id: 'forum-teori', title: 'Teori', tag: 'baru', emo: '' },
    { id: 'forum-rekomendasi', title: 'Rekomendasi', tag: 'baru', emo: '\u2B50' },
    { id: 'forum-off-topic', title: 'Off-topic', tag: 'baru', emo: '\u2615' },
    { id: 'forum-polling', title: 'Polling', tag: '', emo: '' },
    { id: 'forum-review', title: 'Review', tag: 'baru', emo: '\u2B50' }
  ];

  var RULES_LIST = [
    ['01', 'Hormati sesama', 'Nggak ada hinaan, SARA, body shaming, atau pelecehan dalam bentuk apa pun.'],
    ['02', 'Spoiler di tempatnya', 'Spoiler chapter terbaru cuma boleh di #teori-spoiler atau post bertanda Spoiler, minimal 48 jam setelah rilis.'],
    ['03', 'Tanpa link bajakan', 'Dilarang bagi link baca ilegal, file scan, atau situs mirror.'],
    ['04', 'Nggak spam', 'Jangan kirim pesan beruntun, caps lock berlebihan, atau stiker berulang.'],
    ['05', 'Jualan butuh izin', 'Ajakan ke server lain, jual akun, atau tawaran jasa harus izin moderator dulu.'],
    ['06', 'Konten aman', 'Nggak ada konten NSFW, gore, atau data pribadi orang lain.'],
    ['07', 'Bahasa sopan', 'Bahasa santai boleh, kata kasar yang menyerang orang lain nggak.'],
    ['08', 'Keputusan moderator final', 'Keberatan soal moderasi? Buka tiket di #bantuan, jangan debat di chat umum.']
  ];

  function findRoomMeta(roomId) {
    for (var i = 0; i < CHANNEL_GROUPS.length; i++) {
      var items = CHANNEL_GROUPS[i].items;
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === roomId) return items[j];
      }
    }
    for (var k = 0; k < FORUM_ITEMS.length; k++) {
      if (FORUM_ITEMS[k].id === roomId) {
        return { id: FORUM_ITEMS[k].id, name: FORUM_ITEMS[k].title, hash: false, sub: 'Diskusi forum' };
      }
    }
    return { id: roomId, name: roomId, hash: true, sub: 'Ruang diskusi' };
  }

  function getRoomMsgs(store, roomId) {
    var key = 'fm_chat_v3_' + roomId;
    var saved = store.get(key, null);
    if (Array.isArray(saved)) return saved;
    return [];
  }

  function formatMsgBody(txt, esc) {
    var safe = esc(txt || '').replace(/\n/g, '<br>');
    return safe.replace(/(@[a-zA-Z0-9_]+)/g, '<span class="fz-mention">$1</span>');
  }

  function renderBadge(badgeType) {
    if (badgeType === 'at') return '<span class="fz-comm-at">@</span>';
    if (badgeType === 'dot') return '<span class="fz-comm-dot"></span>';
    if (badgeType === 'lock') {
      return '<span class="fz-comm-lock"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>';
    }
    return '';
  }

  // Sesuaikan tinggi ruang chat secara otomatis mengikuti visualViewport saat keyboard HP muncul
  function bindViewportFit() {
    if (window._fzCommVpBound || !window.visualViewport) return;
    window._fzCommVpBound = true;
    var adjust = function () {
      var sh = document.querySelector('#fz-panel-komunitas .fz-room-shell');
      if (!sh) return;
      var vh = window.visualViewport.height;
      var topOffset = sh.getBoundingClientRect().top;
      var navH = vh < window.innerHeight * 0.78 ? 6 : 68;
      var targetH = Math.max(240, vh - topOffset - navH);
      sh.style.height = targetH + 'px';
      var feed = sh.querySelector('.room-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
    };
    window.visualViewport.addEventListener('resize', adjust);
  }
  bindViewportFit();

  window.FZPages.komunitas = {
    name: 'komunitas',
    panelId: 'fz-panel-komunitas',
    getRoomMsgs: getRoomMsgs,
    findRoomMeta: findRoomMeta,
    renderHtml: function (ctx) {
      var S = ctx.S, store = ctx.store, esc = ctx.esc, ic = ctx.ic, cic = ctx.cic;
      var activeTab = S.ctab === 'forum' ? 'forum' : 'chat';
      var qFilter = (S.commQ || '').trim().toLowerCase();

      if (S.croom) {
        var meta = findRoomMeta(S.croom);
        var msgs = getRoomMsgs(store, S.croom);
        var pinnedMsgs = msgs.filter(function (x) { return x.pinned; });
        var mutedList = store.get('fm_muted_ch', []);
        var isMuted = mutedList.indexOf(S.croom) >= 0;

        var h = '<div class="fz-room-shell">';
        h += '<div class="fz-rm-head">' +
          '<button type="button" class="fz-rm-ibtn" data-act="cback" aria-label="Kembali">' + ic('back') + '</button>' +
          '<button type="button" class="fz-rm-ibtn" data-act="cback" aria-label="Daftar channel">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="15" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="17" y2="18"/></svg>' +
          '</button>' +
          '<div class="fz-rm-title">' +
            (meta.hash ? '<span style="color:#71717a">#</span>' : '') +
            (meta.emo ? '<span>' + meta.emo + '</span>' : '') +
            '<span>' + esc(meta.name) + '</span>' +
            (isMuted ? '<span style="font-size:10px;color:#71717a">(Dibisukan)</span>' : '') +
          '</div>' +
          '<button type="button" class="fz-rm-ibtn" data-fz-comm="toggle-pin" aria-label="Pesan disematkan">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>' +
            (pinnedMsgs.length ? '<span>' + pinnedMsgs.length + '</span>' : '') +
          '</button>' +
          '<button type="button" class="fz-rm-ibtn" data-fz-comm="ch-menu" aria-label="Opsi channel">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>' +
          '</button>' +
        '</div>';

        if (S.commPinOpen) {
          h += '<div class="fz-pin-box">' +
            '<div class="fz-pin-top"><span>Pesan disematkan</span><span style="color:#71717a;font-size:11px">#' + esc(meta.name) + '</span></div>' +
            (pinnedMsgs.length
              ? pinnedMsgs.map(function (pm) { return '<div style="font-size:12px;color:#d4d4d8;padding:4px 0"><b>' + esc(pm.u) + ':</b> ' + esc(pm.m || '') + '</div>'; }).join('')
              : '<div class="fz-pin-empty">Belum ada pesan yang disematkan</div>') +
          '</div>';
        }

        h += '<div class="room-feed">';

        // Kartu sistem statis khusus #rules dan #bantuan (bukan chat user palsu)
        if (S.croom === 'rules') {
          h += '<div class="fz-embed-card">' +
            '<div style="font-size:11px;color:#a1a1aa;margin-bottom:4px">Tim Moderator FAHMZY</div>' +
            '<div class="fz-embed-title">Aturan Komunitas</div>' +
            '<div class="fz-embed-desc">Baca sebelum ngobrol. Pelanggaran bisa kena peringatan, timeout, sampai ban.</div>' +
            RULES_LIST.map(function (rl) {
              return '<div class="fz-rule-item"><span class="fz-rule-num">' + rl[0] + '</span><div><div class="fz-rule-t">' + esc(rl[1]) + '</div><div class="fz-rule-d">' + esc(rl[2]) + '</div></div></div>';
            }).join('') +
          '</div>';
        } else if (S.croom === 'bantuan') {
          h += '<div class="fz-embed-card">' +
            '<div class="fz-embed-title">Butuh bantuan tim?</div>' +
            '<div class="fz-embed-desc">Tiket jadi channel privat antara kamu dan moderator. Satu tiket untuk satu masalah.</div>' +
            '<div style="font-size:11px;color:#71717a;margin-top:6px">Akun \u00B7 Premium &amp; pembayaran \u00B7 Lapor user \u00B7 Bug \u00B7 Lainnya</div>' +
            '<button type="button" class="fz-gold-btn" data-fz-comm="open-ticket">Buka tiket</button>' +
          '</div>';
        }

        if (!msgs.length && S.croom !== 'rules') {
          h += '<div class="fz-room-empty">' +
            '<div class="fz-room-empty-ico">' + (meta.emo || '#') + '</div>' +
            '<h4>Belum ada pesan di #' + esc(meta.name) + '</h4>' +
            '<p>' + (meta.readonly ? 'Belum ada pengumuman atau laporan dari admin.' : 'Obrolan masih kosong. Mulai percakapan pertama dengan akun kamu!') + '</p>' +
          '</div>';
        }

        msgs.forEach(function (m, idx) {
          var ini = String(m.u || 'U').charAt(0).toUpperCase();
          var rolesHtml = (m.roles || []).map(function (r) {
            return '<span class="fz-rbadge ' + esc(r.toLowerCase()) + '">' + esc(r) + '</span>';
          }).join('');

          h += '<div class="fz-msg" data-fz-msg-idx="' + idx + '">' +
            '<div class="fz-msg-ava" style="position:relative;overflow:visible">' + (m.ava ? '<img src="' + esc(m.ava) + '" alt="" style="border-radius:50%">' : esc(ini)) + (m.border ? '<img src="' + esc(m.border) + '" alt="" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:128%;height:128%;max-width:none;object-fit:contain;pointer-events:none;z-index:5">' : '') + '</div>' +
            '<div class="fz-msg-main">' +
              (m.replyTo ? '<div class="fz-reply-ref"><span>Balas:</span><b>' + esc(m.replyTo.u) + '</b><span>' + esc(m.replyTo.m) + '</span></div>' : '') +
              '<div class="fz-msg-hdr"><span class="fz-msg-author">' + esc(m.u) + '</span>' + rolesHtml + '<span class="fz-msg-time">' + esc(m.t) + '</span></div>' +
              '<div class="fz-msg-txt">' + formatMsgBody(m.m, esc) + '</div>' +
              (Array.isArray(m.reacts) && m.reacts.length
                ? '<div class="fz-reacts">' + m.reacts.map(function (rc, rIdx) {
                    return '<button type="button" class="fz-rpill ' + (rc[2] ? 'on' : '') + '" data-fz-react="' + idx + ':' + rIdx + '">' + rc[0] + ' <span>' + rc[1] + '</span></button>';
                  }).join('') + '</div>'
                : '') +
            '</div>' +
          '</div>';
        });

        h += '</div>'; // tutup .room-feed

        h += '<div class="fz-room-dock">';
        if (meta.readonly) {
          h += '<div class="fz-readonly-bar">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
            '<span>' + esc(meta.roText || 'Hanya admin yang dapat mengirim pesan di channel ini') + '</span>' +
          '</div>';
        } else if (!S.user) {
          h += '<div class="fz-readonly-bar" style="justify-content:space-between">' +
            '<span>Login akun asli dulu untuk ikut chat di #' + esc(meta.name) + '</span>' +
            '<button type="button" class="btn-sketch" style="padding:5px 12px;font-size:12px" data-act="go-otp">Masuk</button>' +
          '</div>';
        } else {
          h += '<div class="fz-composer-wrap">' +
            (meta.slow ? '<div class="fz-slow-note">' + esc(meta.slow) + '</div>' : '') +
            (S.commReplyTo ? '<div class="fz-reply-bar"><span>Membalas <b>' + esc(S.commReplyTo.u) + '</b>: ' + esc(S.commReplyTo.m) + '</span><button type="button" style="border:0;background:transparent;color:#fbbf24;font-weight:900;cursor:pointer" data-fz-comm="cancel-reply">&times;</button></div>' : '') +
            '<div class="fz-qemoji-row">' +
              ['Ngakak', '', 'Keren', '', '', '', ''].map(function (em) {
                return '<button type="button" class="fz-qemoji-btn" data-fz-ins-emoji="' + em + '">' + em + '</button>';
              }).join('') +
            '</div>' +
            '<form class="fz-comp-input-row" id="cform">' +
              '<input id="cmsg" placeholder="Kirim pesan ke #' + esc(meta.name) + '" autocomplete="off">' +
              '<button type="submit" class="fz-send-circle" aria-label="Kirim">\u2191</button>' +
            '</form>' +
          '</div>';
        }
        h += '</div></div>'; // tutup .fz-room-dock & .fz-room-shell
        return h;
      }

      var hList = '<div class="wrap">';
      if (activeTab === 'forum') {
        hList += '<div class="fz-comm-top">' +
          '<h1 class="fz-comm-h1">Komunitas</h1>' +
          '<button type="button" class="fz-comm-search-btn" data-fz-comm="toggle-q" aria-label="Cari forum">' + ic('search') + '</button>' +
        '</div>';
      }

      if (S.commSearchOpen) {
        hList += '<div style="margin-bottom:12px"><input id="fzCommFilterInput" value="' + esc(S.commQ || '') + '" placeholder="Cari kanal atau kategori forum..." autocomplete="off"></div>';
      }

      hList += '<div class="fz-comm-switch">' +
        '<button type="button" class="fz-comm-swbtn ' + (activeTab === 'chat' ? 'on' : '') + '" data-act="ctab" data-v="chat">' + cic('chat') + '<span>Chat</span></button>' +
        '<button type="button" class="fz-comm-swbtn ' + (activeTab === 'forum' ? 'on' : '') + '" data-act="ctab" data-v="forum">' + cic('layers') + '<span>Forum</span></button>' +
      '</div>';

      if (activeTab === 'forum') {
        var fList = FORUM_ITEMS.filter(function (f) {
          return !qFilter || f.title.toLowerCase().indexOf(qFilter) >= 0;
        });
        hList += '<div class="fz-forum-title">Forum</div><div class="fz-forum-grid">' + fList.map(function (fc) {
          var realCnt = getRoomMsgs(store, fc.id).length;
          return '<button type="button" class="fz-fcard" data-act="croom" data-v="' + esc(fc.id) + '">' +
            (fc.tag ? '<span class="fz-fcard-badge">' + esc(fc.tag) + '</span>' : '') +
            '<span class="fz-fcard-art">' + fc.emo + '</span>' +
            '<div><div class="fz-fcard-name">' + esc(fc.title) + '</div><div class="fz-fcard-cnt">' + realCnt + ' post</div></div>' +
          '</button>';
        }).join('') + '</div>';
        return hList + '</div>';
      }

      CHANNEL_GROUPS.forEach(function (grp) {
        var matched = grp.items.filter(function (it) {
          return !qFilter || it.name.toLowerCase().indexOf(qFilter) >= 0;
        });
        if (!matched.length) return;
        hList += '<div class="fz-comm-grp-lbl">' + esc(grp.label) + '</div><div class="fz-comm-grp-card">';
        matched.forEach(function (it) {
          var actAttr = it.goLb ? 'go-lb' : 'croom';
          hList += '<button type="button" class="fz-comm-row" data-act="' + actAttr + '" data-v="' + esc(it.id) + '">' +
            (it.hash ? '<span class="fz-comm-hash">#</span>' : '') +
            '<span class="fz-comm-ico">' + it.emo + '</span>' +
            '<span class="fz-comm-name">' + esc(it.name) + '</span>' +
            renderBadge(it.badge) +
          '</button>';
        });
        hList += '</div>';
      });

      return hList + '</div>';
    },
    onEnter: function (panelEl) {
      if (!panelEl) return;
      var sh = panelEl.querySelector('.fz-room-shell');
      if (sh && window.visualViewport) {
        var vh = window.visualViewport.height;
        var topOffset = sh.getBoundingClientRect().top;
        var navH = vh < window.innerHeight * 0.78 ? 6 : 68;
        sh.style.height = Math.max(240, vh - topOffset - navH) + 'px';
      }
      var feed = panelEl.querySelector('.room-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
    }
  };
})();
