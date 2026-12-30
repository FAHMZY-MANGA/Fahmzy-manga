/* === HALAMAN /LOGIN: PASSWORD DI BAGIAN BAWAH DAFTAR (web/pages/login/login.js) v87 === */
window.FZPages = window.FZPages || {};

window.FZPages.login = {
  name: 'login',
  renderHtml: function (ctx) {
    var S = ctx.S || {}, esc = ctx.esc || function (x) { return String(x || ''); }, ic = ctx.ic || function () { return ''; };
    var mode = S.authMode || 'login';
    var isReg = (mode === 'register');
    var step = S.otpSent ? 2 : 1;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e) {}

    var defEmail = S.otpEmail || (saved && saved.email) || '';
    var defPass = S.otpPassword || '';

    var bottomFieldHtml = isReg
      ? (
          '<label class="otp-lbl" style="margin-top:10px">Password</label>' +
          '<input class="otp-inp" id="fzOtpPassword" type="password" placeholder="Masukkan password" value="' + esc(defPass) + '">'
        )
      : (
          '<label class="otp-lbl" style="margin-top:10px">Password</label>' +
          '<input class="otp-inp" id="fzLoginPassword" type="password" placeholder="Masukkan password" value="' + esc(defPass) + '">'
        );

    return (
      '<div class="wrap page-anim">' +
        '<div class="set-head">' +
          '<button type="button" class="ib" data-act="nav" data-v="profil" aria-label="Kembali">' + (ic('back') || 'Kembali') + '</button>' +
          '<h1>' + (isReg ? 'Daftar Akun' : 'Masuk Akun') + '</h1>' +
        '</div>' +
        '<div class="prof-card">' +
          '<div style="display:flex;gap:8px;margin-bottom:14px">' +
            '<button type="button" class="btn-sketch ' + (!isReg ? '' : 'dark') + '" style="flex:1;padding:8px" data-act="amode" data-v="login">Masuk</button>' +
            '<button type="button" class="btn-sketch ' + (isReg ? '' : 'dark') + '" style="flex:1;padding:8px" data-act="amode" data-v="register">Daftar</button>' +
          '</div>' +
          '<label class="otp-lbl">Email / Gmail</label>' +
          '<input class="otp-inp" id="fzOtpEmail" type="email" placeholder="nama@gmail.com" value="' + esc(defEmail) + '">' +
          bottomFieldHtml +
          (step === 2
            ? '<label class="otp-lbl" style="margin-top:10px">Kode OTP</label>' +
              '<input class="otp-inp" id="fzOtpCode" inputmode="numeric" placeholder="Masukkan kode OTP" value="' + esc(S.otpHintCode || '') + '">'
            : '') +
          (S.authMsg
            ? '<div id="fzOtpStatus" style="margin-top:10px;font-size:13px;color:' + (S.authErr ? '#ff7b7b' : 'var(--ac)') + '">' + esc(S.authMsg) + '</div>'
            : '<div id="fzOtpStatus" style="margin-top:10px;font-size:13px;color:var(--mute)"></div>') +
          '<div style="display:flex;gap:8px;margin-top:14px">' +
            '<button type="button" class="btn-sketch" style="flex:1" id="fzSendOtpBtn">' + (step === 2 ? 'Kirim Ulang OTP' : 'Kirim Kode OTP') + '</button>' +
            (step === 2
              ? '<button type="button" class="btn-sketch dark" style="flex:1" id="fzVerifyOtpBtn">Verifikasi & Masuk</button>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  },
  onEnter: function (panelEl, ctx) {
    var root = panelEl || document;
    var S = (ctx && ctx.S) || window.S || {};
    var renderFn = (ctx && ctx.render) || window.render;
    var mode = S.authMode || 'login';
    var isReg = (mode === 'register');

    var setStatus = function (msg, isErr) {
      S.authMsg = msg || '';
      S.authErr = !!isErr;
      var stEl = root.querySelector('#fzOtpStatus') || document.getElementById('fzOtpStatus');
      if (stEl) {
        stEl.textContent = S.authMsg;
        stEl.style.color = S.authErr ? '#ff7b7b' : 'var(--ac)';
      }
    };

    var getPasswordVal = function () {
      var pEl = root.querySelector(isReg ? '#fzOtpPassword' : '#fzLoginPassword') ||
                document.getElementById(isReg ? 'fzOtpPassword' : 'fzLoginPassword');
      return ((pEl && pEl.value) || S.otpPassword || '').trim();
    };

    var sendBtn = root.querySelector('#fzSendOtpBtn') || document.getElementById('fzSendOtpBtn');
    if (sendBtn) {
      sendBtn.onclick = function () {
        var emEl = root.querySelector('#fzOtpEmail') || document.getElementById('fzOtpEmail');
        var emailVal = ((emEl && emEl.value) || '').trim();
        var passVal = getPasswordVal();

        if (!emailVal) {
          setStatus('Masukkan alamat email / Gmail terlebih dahulu.', true);
          return;
        }
        if (!passVal || passVal.length < 4) {
          setStatus('Masukkan password minimal 4 karakter.', true);
          return;
        }

        S.otpEmail = emailVal;
        S.otpPassword = passVal;
        var baseHandle = emailVal.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
        S.otpName = baseHandle;
        setStatus('Mengirim kode OTP...', false);

        fetch('/auth/otp-send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailVal,
            username: baseHandle,
            name: baseHandle,
            password: passVal,
            mode: mode
          })
        })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (d) {
            if (d && d.ok !== false) {
              S.otpSent = true;
              if (d.otp_code) S.otpHintCode = String(d.otp_code);
              setStatus(d.msg || 'Kode OTP telah dikirim ke ' + emailVal, false);
              if (typeof renderFn === 'function') renderFn();
            } else {
              setStatus((d && (d.error || d.msg)) || 'Gagal mengirim kode OTP.', true);
            }
          })
          .catch(function () {
            setStatus('Gagal menghubungi server OTP (/auth/otp-send).', true);
          });
      };
    }

    var verifyBtn = root.querySelector('#fzVerifyOtpBtn') || document.getElementById('fzVerifyOtpBtn');
    if (verifyBtn) {
      verifyBtn.onclick = function () {
        var emEl = root.querySelector('#fzOtpEmail') || document.getElementById('fzOtpEmail');
        var cdEl = root.querySelector('#fzOtpCode') || document.getElementById('fzOtpCode');
        var emailVal = ((emEl && emEl.value) || S.otpEmail || '').trim();
        var passVal = getPasswordVal();
        var codeVal = ((cdEl && cdEl.value) || '').trim();

        if (!emailVal || !passVal || !codeVal) {
          setStatus('Isi email, password, dan kode OTP terlebih dahulu.', true);
          return;
        }

        setStatus('Memverifikasi OTP & masuk...', false);
        var baseHandle = emailVal.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'user';

        fetch('/auth/otp-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: emailVal,
            username: baseHandle,
            name: baseHandle,
            password: passVal,
            code: codeVal,
            mode: mode
          })
        })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (d) {
            if (d && d.ok !== false) {
              var saved = null;
              try { saved = JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e) {}
              var userObj = Object.assign({}, saved || {}, d.user || {}, {
                email: emailVal,
                name: (d.user && d.user.name) || baseHandle,
                username: (d.user && d.user.username) || baseHandle,
                password: passVal
              });
              S.user = userObj;
              S.otpSent = false;
              S.otpPassword = '';
              S.showAuth = false;
              S.authMsg = '';
              S.authErr = false;
              try { localStorage.setItem('fm_user', JSON.stringify(userObj)); } catch (e) {}
              S.nav = 'profil';
              try { history.pushState(null, '', '/'); } catch (e) {}
              if (typeof renderFn === 'function') renderFn();
            } else {
              setStatus((d && (d.error || d.msg)) || 'Kode OTP tidak valid.', true);
            }
          })
          .catch(function () {
            setStatus('Gagal memverifikasi OTP (/auth/otp-verify).', true);
          });
      };
    }
  }
};
