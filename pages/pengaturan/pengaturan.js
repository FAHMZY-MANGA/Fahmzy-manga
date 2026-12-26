/* === MODUL TERPISAH: PENGATURAN ASLI GITHUB (web/pages/pengaturan/pengaturan.js) v73 === */
window.FZPages = window.FZPages || {};

window.FZPages.pengaturan = {
  name: 'pengaturan',
  renderHtml: function (ctx) {
    var S = ctx.S, store = ctx.store, esc = ctx.esc, ic = ctx.ic;
    var curAvatarUrl = ctx.curAvatarUrl, curFrameCls = ctx.curFrameCls, footerBlock = ctx.footerBlock;
    var topBar = ctx.topBar, bottomNav = ctx.bottomNav, cic = ctx.cic, userAura = ctx.userAura, GENRES = ctx.GENRES, THEMES = ctx.THEMES;
    var FRAMES = (ctx.FRAMES && ctx.FRAMES.length) ? ctx.FRAMES : ((ctx.BORDERS && ctx.BORDERS.length) ? ctx.BORDERS : [{ id: 'fr-none', name: 'Tanpa bingkai' }]);
    var renderAvaWithFrame = ctx.renderAvaWithFrame || function (ava) { return '<div class="pf-ava">' + (ava ? '<img src="' + esc(ava) + '">' : '') + '</div>'; };
    var tglItem = ctx.tglItem || function (k, title, desc) {
      var on = !!(S.prefs && S.prefs[k]);
      return '<div class="set-item" style="cursor:default">' +
        '<div><div class="set-t">' + esc(title) + '</div><div class="set-s">' + esc(desc) + '</div></div>' +
        '<button type="button" class="tgl ' + (on ? 'on' : '') + '" data-act="set-pref" data-k="' + esc(k) + '" data-v="' + (!on ? '1' : '') + '" aria-label="' + esc(title) + '"></button>' +
      '</div>';
    };

    var sub = S.setSub || '';
    var h = '<div class="wrap page-anim">';
    if (!sub) {
      h += '<div class="set-head"><button class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + ic('back') + '</button><h1>Pengaturan</h1></div>' +
        '<div class="set-list">' +
        '<button class="set-item" data-act="set-sub" data-v="akun"><div><div class="set-t">Akun</div><div class="set-s">Username, foto, bingkai &amp; banner profil</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="baca"><div><div class="set-t">Baca</div><div class="set-s">Mode, lebar, dan lanjut otomatis</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="notif"><div><div class="set-t">Notifikasi</div><div class="set-s">Chapter baru, komentar, pengumuman</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="privasi"><div><div class="set-t">Privasi</div><div class="set-s">Siapa yang bisa lihat aktivitas kamu</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="set-sub" data-v="selera"><div><div class="set-t">Selera baca</div><div class="set-s">Genre dan tema favorit kamu buat beranda</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="go-badge"><div><div class="set-t">Aura &amp; 41 Badge</div><div class="set-s">Lihat tangga Hunter dan koleksi lencana</div></div>' + ic('next') + '</button>' +
        '<button class="set-item" data-act="go-panduan"><div><div class="set-t">Panduan</div><div class="set-s">Cara pakai fitur FAHMZY MANGA</div></div>' + cic('ext') + '</button>' +
        '</div>' + footerBlock() + '</div>';
      return h;
    }

    var titles = { akun: 'Akun', baca: 'Baca', notif: 'Pengaturan notifikasi', privasi: 'Privasi', selera: 'Selera baca' };
    h += '<div class="set-head"><button class="ib" data-act="set-sub" data-v="" aria-label="Kembali">' + ic('back') + '</button><h1>' + esc(titles[sub] || 'Pengaturan') + '</h1></div>';

    if (sub === 'akun') {
      if (!S.user) {
        h += '<div class="gate-box"><div class="gate-title">Masuk dulu untuk mengatur akun</div><div class="gate-sub">Login atau daftar pakai OTP Gmail untuk mengubah profil kamu.</div>' +
          '<button class="btn-sketch" data-act="go-otp">Masuk / Daftar</button></div>';
      } else {
        var ava = curAvatarUrl(), fr = curFrameCls();
        var frObj = (FRAMES && FRAMES.filter(function (x) { return x && (x.id === fr || x.cls === fr); })[0]) || (FRAMES && FRAMES[0]) || { name: 'Tanpa bingkai' };
        h += '<div class="set-item" style="cursor:default"><div style="display:flex;align-items:center;gap:12px">' + renderAvaWithFrame(ava, fr, 50) +
          '<div><div class="set-t">Foto profil &amp; bingkai</div><div class="set-s">' + esc(frObj.name) + '</div></div></div>' +
          '<button class="btn-sketch dark" style="padding:6px 12px;font-size:16px" data-act="open-avam" data-v="photo">Pilih</button></div>' +

          '<div class="set-item" style="cursor:default"><div style="display:flex;align-items:center;gap:12px">' + renderAvaWithFrame(ava, fr, 50) +
          '<div><div class="set-t">Avatar &amp; bingkai (56 Gratis)</div><div class="set-s">Bingkai bercahaya untuk komentar &amp; profil</div></div></div>' +
          '<button class="btn-sketch dark" style="padding:6px 12px;font-size:16px" data-act="open-avam" data-v="frame">Pilih</button></div>' +

          '<div class="set-item" style="cursor:default"><div style="display:flex;align-items:center;gap:12px"><div style="width:66px;height:38px;border-radius:8px;overflow:hidden;background:#1d222d;border:1px solid rgba(100,216,203,.3)"><img src="' + esc(S.user.banner || S.profile || '') + '" style="width:100%;height:100%;object-fit:cover" alt="" onerror="this.style.display=\'none\'"></div>' +
          '<div><div class="set-t">Banner profil</div><div class="set-s">Atur gambar, zoom &amp; posisi</div></div></div>' +
          '<button class="btn-sketch dark" style="padding:6px 12px;font-size:16px" data-act="open-bnm">Ganti</button></div>' +

          '<div class="prof-card"><label class="otp-lbl">Nama Tampilan</label><input class="otp-inp" id="setName" value="' + esc(S.user.name) + '">' +
          '<label class="otp-lbl">Username</label><input class="otp-inp" id="setUser" value="' + esc(S.user.username) + '">' +
          '<button class="btn-sketch" style="width:100%" data-act="save-akun">Simpan Perubahan Akun</button></div>';
      }
    } else if (sub === 'baca') {
      h += '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">MODE BACA</div>' +
        '<div class="mode-3">' +
        '<button class="m-card ' + (S.prefs.readMode === 'scroll' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="scroll">' + cic('scroll') + '<span>Gulir</span></button>' +
        '<button class="m-card ' + (S.prefs.readMode === 'single' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="single">' + cic('single') + '<span>Halaman</span></button>' +
        '<button class="m-card ' + (S.prefs.readMode === 'dual' ? 'on' : '') + '" data-act="set-pref" data-k="readMode" data-v="dual">' + cic('dual') + '<span>Dua halaman</span></button></div></div>' +
        '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">LEBAR HALAMAN</div>' +
        '<div class="mode-2">' +
        '<button class="m-card ' + (S.prefs.pageWidth === 'fit' ? 'on' : '') + '" data-act="set-pref" data-k="pageWidth" data-v="fit"><span>Pas layar</span></button>' +
        '<button class="m-card ' + (S.prefs.pageWidth === 'wide' ? 'on' : '') + '" data-act="set-pref" data-k="pageWidth" data-v="wide"><span>Lebar</span></button></div></div>' +
        '<div class="prof-card"><div class="comm-grp-lbl" style="margin-top:0">LANJUT OTOMATIS</div>' +
        tglItem('autoNext', 'Infinity Chapter', 'Habis chapter ini, lanjut sendiri ke chapter berikutnya') +
        '<div class="set-s">Jeda sebelum lanjut</div><div class="mode-3">' +
        '<button class="m-card ' + (S.prefs.autoDelay === 0 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="0"><span>Instan</span></button>' +
        '<button class="m-card ' + (S.prefs.autoDelay === 3 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="3"><span>3 dtk</span></button>' +
        '<button class="m-card ' + (S.prefs.autoDelay === 5 ? 'on' : '') + '" data-act="set-pref" data-k="autoDelay" data-v="5"><span>5 dtk</span></button></div></div>';
    } else if (sub === 'notif') {
      h += tglItem('notifAll', 'Semua notifikasi', 'Setelan dasar buat semua notifikasi dari FAHMZY') +
        tglItem('notifPush', 'Notifikasi push', 'Kirim notifikasi ke perangkat ini') +
        '<div class="comm-grp-lbl">JENIS NOTIFIKASI</div>' +
        tglItem('notifCh', 'Chapter baru', 'Dari manga yang notifikasinya kamu nyalakan') +
        tglItem('notifNew', 'Seri baru', 'Info rilis judul manga/manhwa baru') +
        tglItem('notifReply', 'Balasan', 'Saat komentar kamu dibalas pembaca lain') +
        tglItem('notifLike', 'Suka', 'Saat komentar atau review kamu disukai') +
        tglItem('notifMention', 'Mention', 'Saat @username kamu disebut di komunitas');
    } else if (sub === 'privasi') {
      h += tglItem('privBm', 'Bookmark terlihat publik', 'Kalau dimatiin, tab Bookmark disembunyiin') +
        tglItem('privRev', 'Review terlihat publik', 'Kalau dimatiin, review kamu disembunyiin dari profil') +
        tglItem('privCom', 'Komentar terlihat publik', 'Kalau dimatiin, tab Komentar disembunyiin');
    } else if (sub === 'selera') {
      var genres = ['Action', 'Adult', 'Adventure', 'Comedy', 'Crime', 'Demon', 'Drama', 'Fantasy', 'Game', 'Harem', 'Historical', 'Horror', 'Isekai', 'Magic', 'Martial Arts', 'Medical', 'Murim', 'Mystery', 'Psychological', 'Romance', 'School Life', 'Sci-fi', 'Seinen', 'Shounen', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller', 'Tragedy', 'Wuxia'];
      var temas = ['Aliens', 'Animals', 'Cooking', 'Cultivation', 'Delinquents', 'Demons', 'Ghosts', 'Mafia', 'Military', 'Monsters', 'Office Workers', 'Post-Apocalyptic', 'Regression', 'Reincarnation', 'Revenge', 'Survival', 'System/Status', 'Time Travel', 'Vampires'];
      var curG = (S.user && S.user.genres) ? S.user.genres : S.obGenres;
      h += '<div class="comm-grp-lbl" style="margin-top:0">GENRE</div><div class="genre-grid">' +
        genres.map(function (g) { return '<button class="g-chip ' + (curG.indexOf(g) >= 0 ? 'on' : '') + '" data-act="tgl-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') +
        '</div><div class="comm-grp-lbl">TEMA</div><div class="genre-grid">' +
        temas.map(function (g) { return '<button class="g-chip ' + (curG.indexOf(g) >= 0 ? 'on' : '') + '" data-act="tgl-genre" data-v="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') +
        '</div>';
    }

    return h + footerBlock() + '</div>';
  
  }
};
