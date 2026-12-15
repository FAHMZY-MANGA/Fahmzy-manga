/* === MODUL TERPISAH: LOGIN & BUAT AKUN UI (web/pages/akun/akun.js) v65 === */
window.FZPages = window.FZPages || {};

window.FZPages.akun = {
  name: 'akun',
  renderHtml: function (ctx) {
    var S = ctx.S, esc = ctx.esc, ic = ctx.ic;
    var mode = S.authMode || 'login';
    var step = S.otpStep || 1;
    var emailVal = S.otpEmail || (S.user && S.user.email) || '';
    var nameVal = S.otpName || (S.user && S.user.name) || '';

    return '<div class="wrap page-anim fz-auth-shell">' +
      '<div class="set-head">' +
        '<button type="button" class="ib" data-fz-nav="profil" aria-label="Kembali">' + ic('back') + '</button>' +
        '<h1>' + (mode === 'register' ? 'Daftar Akun' : 'Masuk Akun') + '</h1>' +
      '</div>' +
      '<div class="fz-auth-box">' +
        '<div style="font-family:var(--head);font-size:22px;color:var(--ac)">FAHMZY MANGA</div>' +
        '<div class="ob-sub" style="margin:4px 0 0">Masuk atau buat akun baru pakai verifikasi OTP Gmail agar Bookmark, Aura, dan Chat tersimpan.</div>' +
        '<div class="fz-auth-tabs">' +
          '<button type="button" class="fz-auth-tab ' + (mode === 'login' ? 'on' : '') + '" data-fz-auth-tab="login">Masuk</button>' +
          '<button type="button" class="fz-auth-tab ' + (mode === 'register' ? 'on' : '') + '" data-fz-auth-tab="register">Buat Akun</button>' +
        '</div>' +
        '<form id="fzAuthForm" data-mode="' + esc(mode) + '">' +
          (mode === 'register'
            ? '<input class="otp-inp" id="fzAuthName" value="' + esc(nameVal) + '" placeholder="Nama Tampilan / Username" required>'
            : '') +
          '<input class="otp-inp" id="fzAuthEmail" type="email" value="' + esc(emailVal) + '" placeholder="Alamat Gmail (contoh: nama@gmail.com)" required>' +
          (step === 2
            ? '<input class="otp-inp" id="fzAuthCode" placeholder="Masukkan 6 digit kode OTP" maxlength="6" required>'
            : '') +
          '<button type="submit" class="btn-sketch" style="width:100%">' +
            (step === 2 ? 'Verifikasi &amp; Masuk' : (mode === 'register' ? 'Kirim Kode OTP Daftar' : 'Kirim Kode OTP Masuk')) +
          '</button>' +
          (S.authMsg ? '<div style="margin-top:10px;font-size:13px;color:var(--ac);text-align:center">' + esc(S.authMsg) + '</div>' : '') +
        '</form>' +
      '</div>' +
    '</div>';
  }
};
