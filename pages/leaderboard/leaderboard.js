/* === MODUL TERPISAH: LEADERBOARD (web/pages/leaderboard/leaderboard.js) v63 === */
window.FZPages = window.FZPages || {};

window.FZPages.leaderboard = {
  name: 'leaderboard',
  renderHtml: function (ctx) {
    var S = ctx.S, store = ctx.store, esc = ctx.esc, ic = ctx.ic;
    var userAura = ctx.userAura, curAvatarUrl = ctx.curAvatarUrl, footerBlock = ctx.footerBlock;

    // Hanya pengguna asli yang terdaftar/aktif (tanpa nama rekayasa)
    var realUsers = [];
    var seen = {};
    var regList = store.get('fm_registered_users', []);
    if (Array.isArray(regList)) {
      regList.forEach(function (ru) {
        if (!ru || !ru.name) return;
        var key = String(ru.email || ru.username || ru.name).toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        realUsers.push({
          name: ru.name,
          aura: Number(ru.aura) || 0,
          ava: ru.ava || '',
          border: ru.border || '',
          isMe: !!(S.user && (S.user.email === ru.email || S.user.name === ru.name))
        });
      });
    }

    if (S.user && S.user.name) {
      var myKey = String(S.user.email || S.user.username || S.user.name).toLowerCase();
      var myRealAura = Number(userAura()) || 0;
      var myRealAva = curAvatarUrl();
      var myRealBorder = (function(){ try { var b = JSON.parse(localStorage.getItem('fahmzy_github_border_v23') || 'null'); return (b && b.id !== 'none') ? (b.animated_url || b.static_url || b.image || '') : ''; } catch(e){ return ''; } })();
      if (!seen[myKey]) {
        seen[myKey] = true;
        realUsers.push({ name: S.user.name, aura: myRealAura, ava: myRealAva, border: myRealBorder, isMe: true });
      } else {
        realUsers.forEach(function (u) {
          if (u.isMe) {
            u.name = S.user.name;
            u.aura = myRealAura;
            u.ava = myRealAva;
            u.border = myRealBorder;
          }
        });
      }
      store.set('fm_registered_users', realUsers.map(function (x) {
        return { name: x.name, aura: x.aura, ava: x.ava, border: x.border || '', email: x.isMe ? S.user.email : '' };
      }));
    }

    realUsers.sort(function (a, b) { return b.aura - a.aura; });
    realUsers.forEach(function (u, i) { u.rank = i + 1; });

    function renderPodAva(u) {
      if (!u) return '<div class="pod-ava-empty" data-no-border="1">-</div>';
      var ini = String(u.name || '?').charAt(0).toUpperCase();
      if (u.ava) {
        return '<div class="pod-ava-ini"><img src="' + esc(u.ava) + '" alt="" onerror="this.style.display=\'none\';this.parentNode.textContent=\'' + esc(ini) + '\'"></div>';
      }
      return '<div class="pod-ava-ini" style="position:relative;overflow:visible" ' + (u.isMe ? 'data-me-ava="1"' : 'data-no-border="1"') + '>' + esc(ini) + (u.border ? '<img src="' + esc(u.border) + '" alt="" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:128%;height:128%;max-width:none;object-fit:contain;pointer-events:none;z-index:5">' : '') + '</div>';
    }

    var p1 = realUsers[0] || null;
    var p2 = realUsers[1] || null;
    var p3 = realUsers[2] || null;
    var myEntry = realUsers.filter(function (x) { return x.isMe; })[0] || null;

    var h = '<div class="wrap page-anim fz-lb-wrap">' +
      '<div class="set-head">' +
        '<button type="button" class="ib" data-act="nav" data-v="komunitas" aria-label="Kembali">' + ic('back') + '</button>' +
        '<h1 style="font-size:22px;font-weight:800">Leaderboard</h1>' +
      '</div>' +
      '<p class="ob-sub">Peringkat pengguna asli berdasarkan Aura dari aktivitas membaca chapter &amp; partisipasi komunitas. <button type="button" class="pf-link" style="display:inline;width:auto;color:var(--ac)" data-act="go-badge">Cara kerja Aura &rsaquo;</button></p>';

    h += '<div class="seg-switch">' +
      '<button type="button" class="seg-btn ' + (S.lbTab !== 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="season"><span>Musim ini</span></button>' +
      '<button type="button" class="seg-btn ' + (S.lbTab === 'alltime' ? 'on' : '') + '" data-act="lbtab" data-v="alltime"><span>Sepanjang masa</span></button>' +
    '</div>' +
    '<div class="mute" style="margin-bottom:8px">Musim 1 &bull; berakhir 31 Des 2026 &bull; ' + realUsers.length + ' pengguna terdaftar</div>';

    h += '<div class="podium-wrap">' +
      '<div class="pod-col r2"><div class="pod-rank">2</div>' + renderPodAva(p2) + '<div class="pod-name">' + esc(p2 ? p2.name : 'Kosong') + '</div><div class="pod-aura">' + (p2 ? p2.aura.toLocaleString('id-ID') : '-') + '</div></div>' +
      '<div class="pod-col r1"><div class="pod-rank">1</div>' + renderPodAva(p1) + '<div class="pod-name">' + esc(p1 ? p1.name : 'Kosong') + '</div><div class="pod-aura">' + (p1 ? p1.aura.toLocaleString('id-ID') : '-') + '</div></div>' +
      '<div class="pod-col r3"><div class="pod-rank">3</div>' + renderPodAva(p3) + '<div class="pod-name">' + esc(p3 ? p3.name : 'Kosong') + '</div><div class="pod-aura">' + (p3 ? p3.aura.toLocaleString('id-ID') : '-') + '</div></div>' +
    '</div>';

    h += '<div class="sec"><span class="mute">RANK &bull; PENGGUNA ASLI</span><span class="mute">AURA</span></div>';
    if (realUsers.length >3) {
      h += realUsers.slice(3).map(function (u) {
        return '<div class="lb-row"><span class="lb-num">' + u.rank + '</span>' +
          '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:15px;font-weight:700">' + esc(u.name) + (u.isMe ? ' <span class="mbadge com">KAMU</span>' : '') + '</div></div>' +
          '<b style="font-size:15px;color:var(--ac)">' + u.aura.toLocaleString('id-ID') + '</b></div>';
      }).join('');
    } else if (!realUsers.length) {
      h += '<div class="empty" style="margin:12px 0">Belum ada pengguna yang masuk. Login akunmu untuk tampil di papan peringkat asli.</div>';
    }

    if (myEntry) {
      h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">' + myEntry.rank + '</span>' +
        '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:15px;font-weight:800">' + esc(myEntry.name) + ' <span class="mbadge com">KAMU</span></div>' +
        '<div class="ch-sub">Kumpulkan upvote &amp; baca chapter untuk naik peringkat</div></div>' +
        '<b style="font-size:16px;color:var(--ac)">' + myEntry.aura.toLocaleString('id-ID') + '</b></div>';
    } else {
      h += '<div class="lb-row me" style="margin-top:14px"><span class="lb-num">-</span>' +
        '<div style="min-width:0;flex:1"><div class="ch-name" style="font-size:15px;font-weight:800">Tamu <span class="mbadge com">BELUM LOGIN</span></div>' +
        '<div class="ch-sub">Masuk akun untuk mencatat Aura &amp; peringkat aslimu</div></div>' +
        '<button type="button" class="btn-sketch" style="padding:6px 12px;font-size:12px" data-act="go-otp">Masuk</button></div>';
    }

    return h + (typeof footerBlock === 'function' ? footerBlock() : '') + '</div>';
  }
};
