/* === MODUL TERPISAH: PROFIL (web/pages/profil/profil.js) v64 === */
window.FZPages = window.FZPages || {};

window.FZPages.profil = {
  name: 'profil',
  panelId: 'fz-panel-profil',
  renderHtml: function (ctx) {
    var S = ctx.S, store = ctx.store, esc = ctx.esc, userAura = ctx.userAura, curAvatarUrl = ctx.curAvatarUrl;
    var bmCnt = store.get('fm_bm', []).length;
    var histCnt = store.get('fm_hist', []).length;
    var auraVal = Number(userAura()) || 0;

    var h = '<div class="wrap">';
    if (!S.user) {
      h += '<div class="fz-pf-card">' +
        '<div style="font-size:18px;font-weight:800;margin-bottom:6px">Akun Pembaca</div>' +
        '<div style="font-size:13px;color:var(--mut,#9ca3af);line-height:1.45;margin-bottom:14px">Masuk atau buat akun baru untuk menyimpan Bookmark, Riwayat Baca, Aura Leaderboard, dan ikut obrolan Komunitas.</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<button type="button" class="btn-sketch" data-fz-nav="akun:login">Masuk Akun</button>' +
          '<button type="button" class="btn-sketch dark" data-fz-nav="akun:register">Buat Akun</button>' +
        '</div>' +
      '</div>';
    } else {
      var ava = curAvatarUrl();
      var ini = String(S.user.name || 'U').charAt(0).toUpperCase();
      h += '<div class="fz-pf-card">' +
        '<div class="fz-pf-top">' +
          '<div class="fz-pf-ava">' + (ava ? '<img src="' + esc(ava) + '" alt="" onerror="this.style.display=\'none\';this.parentNode.textContent=\'' + esc(ini) + '\'">' : esc(ini)) + '</div>' +
          '<div style="min-width:0;flex:1">' +
            '<div style="font-size:17px;font-weight:800">' + esc(S.user.name) + '</div>' +
            '<div style="font-size:12px;color:var(--mut,#9ca3af);margin-top:2px">' + esc(S.user.email || 'Anggota FAHMZY MANGA') + '</div>' +
          '</div>' +
          '<button type="button" class="btn-sketch dark" style="padding:6px 11px;font-size:12px" data-fz-nav="akun:edit">Edit</button>' +
        '</div>' +
        '<div class="fz-pf-stats">' +
          '<div class="fz-pf-st"><b>' + auraVal.toLocaleString('id-ID') + '</b><span>Aura</span></div>' +
          '<div class="fz-pf-st"><b>' + bmCnt + '</b><span>Bookmark</span></div>' +
          '<div class="fz-pf-st"><b>' + histCnt + '</b><span>Dibaca</span></div>' +
        '</div>' +
      '</div>';
    }

    h += '<div class="fz-pf-menu">' +
      '<button type="button" class="fz-pf-row" data-fz-nav="settings"><span>Pengaturan Aplikasi</span><span>&rsaquo;</span></button>' +
      '<button type="button" class="fz-pf-row" data-fz-nav="akun:login"><span>Kelola / Buat Akun</span><span>&rsaquo;</span></button>' +
      '<button type="button" class="fz-pf-row" data-fz-nav="leaderboard"><span>Leaderboard Aura</span><span>&rsaquo;</span></button>' +
      '<button type="button" class="fz-pf-row" data-fz-nav="panduan"><span>Panduan &amp; Bantuan</span><span>&rsaquo;</span></button>' +
      (S.user ? '<button type="button" class="fz-pf-row" style="color:#f87171" data-act="otp-logout"><span>Keluar Akun</span><span>&rsaquo;</span></button>' : '') +
    '</div></div>';

    return h;
  }
};
