/* FAHMZY MANGA: sesi Supabase Auth dan log akses. Chapter tetap bisa dibaca tanpa login. */
(function () {
  'use strict';
  if (window.FZAuth) return;

  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var STORE = 'fz_sb_session';
  var rawFetch = window.__FZ_RAW_FETCH__ || window.fetch.bind(window);

  function readSession() {
    try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; }
  }
  function writeSession(session) {
    try {
      if (session) localStorage.setItem(STORE, JSON.stringify(session));
      else localStorage.removeItem(STORE);
    } catch (e) {}
  }
  function appUser(user) {
    if (!user) return null;
    var meta = user.user_metadata || {};
    var email = String(user.email || '').toLowerCase();
    var username = String(meta.username || meta.name || email.split('@')[0] || 'pembaca').slice(0, 30);
    return {
      id: user.id,
      email: email,
      username: username,
      name: String(meta.name || meta.full_name || username).slice(0, 40),
      avatar: String(meta.avatar_url || meta.picture || ''),
      role: 'Member',
      verified: !!user.email_confirmed_at || !!user.confirmed_at
    };
  }
  function saveAuthPayload(data) {
    if (!data || !data.access_token || !data.user) return null;
    var session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || '',
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      user: data.user
    };
    writeSession(session);
    return session;
  }
  function captchaError(data) {
    var msg = String((data && (data.msg || data.error_description || data.error || data.error_code)) || '');
    if (/captcha/i.test(msg)) return 'Verifikasi captcha gagal. Muat ulang halaman lalu coba lagi.';
    return '';
  }
  function withCaptcha(body, captchaToken) {
    var payload = Object.assign({}, body || {});
    if (captchaToken) payload.gotrue_meta_security = { captcha_token: String(captchaToken) };
    return payload;
  }
  async function authFetch(path, body) {
    var res = await rawFetch(BASE + path, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    return { ok: res.ok, status: res.status, data: data };
  }
  async function refreshSession() {
    var session = readSession();
    if (!session || !session.refresh_token) return null;
    var got = await authFetch('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    if (!got.ok) { writeSession(null); return null; }
    return saveAuthPayload(got.data);
  }
  async function currentSession() {
    var session = readSession();
    if (!session || !session.access_token) return null;
    if (session.expires_at && session.expires_at - Date.now() < 60000) return refreshSession();
    return session;
  }

  var ready = (async function () {
    if (!BASE || !KEY) return null;
    var session = await currentSession();
    if (session && session.user) {
      try {
        var next = appUser(session.user);
        var prev = null;
        try { prev = JSON.parse(localStorage.getItem('fm_user') || 'null'); } catch (e2) { prev = null; }
        if (prev && String(prev.email || '').toLowerCase() === next.email) {
          next = Object.assign({}, prev, next, {
            frame: prev.frame || next.frame,
            banner: prev.banner || next.banner,
            bio: prev.bio || next.bio,
            user_key: prev.user_key || next.user_key
          });
        }
        localStorage.setItem('fm_user', JSON.stringify(next));
        localStorage.setItem('fz_gh_user', JSON.stringify(next));
      } catch (e) {}
    }
    return session;
  })();

  function logEvent(event, extra) {
    if (!BASE || !KEY) return Promise.resolve({ ok: false });
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    var token = '';
    try { token = window.FZAuth.token(); } catch (e) {}
    headers.Authorization = 'Bearer ' + (token || KEY);
    return rawFetch(BASE + '/functions/v1/fahmzy-access', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(Object.assign({ event: event }, extra || {}))
    }).then(function (res) { return res.json().catch(function () { return { ok: false }; }); })
      .catch(function () { return { ok: false }; });
  }

  window.FZAuth = {
    ready: ready,
    uid: function () {
      var session = readSession();
      return session && session.user && session.user.id ? session.user.id : '';
    },
    user: function () {
      var session = readSession();
      return session ? appUser(session.user) : null;
    },
    token: function () {
      var session = readSession();
      return session && session.access_token ? session.access_token : '';
    },
    headers: function (extra) {
      var token = this.token() || KEY;
      return Object.assign({
        apikey: KEY,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      }, extra || {});
    },
    signIn: async function (email, password, captchaToken) {
      var got = await authFetch('/auth/v1/token?grant_type=password', withCaptcha({ email: email, password: password }, captchaToken));
      if (!got.ok) return { ok: false, error: captchaError(got.data) || (got.data && (got.data.error_description || got.data.msg || got.data.error)) || 'Email atau password salah.' };
      var session = saveAuthPayload(got.data);
      if (!session) return { ok: false, error: 'Sesi login tidak terbentuk.' };
      logEvent('login');
      return { ok: true, user: appUser(session.user) };
    },
    signUp: async function (email, password, username, captchaToken) {
      var got = await authFetch('/auth/v1/signup', withCaptcha({
        email: email,
        password: password,
        data: { username: username, name: username }
      }, captchaToken));
      if (!got.ok) return { ok: false, error: captchaError(got.data) || (got.data && (got.data.msg || got.data.error_description || got.data.error)) || 'Pendaftaran gagal.' };
      if (got.data && got.data.access_token) {
        var session = saveAuthPayload(got.data);
        logEvent('login');
        return { ok: true, user: appUser(session.user) };
      }
      return { ok: true, confirm: true, user: null };
    },
    signInGoogle: async function (idToken) {
      var got = await authFetch('/auth/v1/token?grant_type=id_token', { provider: 'google', id_token: idToken });
      if (!got.ok) return { ok: false, error: (got.data && (got.data.error_description || got.data.msg || got.data.error)) || 'Login Google ditolak.' };
      var session = saveAuthPayload(got.data);
      if (!session) return { ok: false, error: 'Sesi Google tidak terbentuk.' };
      logEvent('login');
      return { ok: true, user: appUser(session.user) };
    },
    resetPassword: async function (email, captchaToken) {
      var got = await authFetch('/auth/v1/recover', withCaptcha({ email: email }, captchaToken));
      if (!got.ok) return { ok: false, error: captchaError(got.data) || (got.data && (got.data.msg || got.data.error_description || got.data.error)) || 'Email reset belum terkirim.' };
      return { ok: true };
    },
    signOut: async function () {
      var session = readSession();
      writeSession(null);
      if (session && session.access_token) {
        try {
          await rawFetch(BASE + '/auth/v1/logout', {
            method: 'POST',
            headers: { apikey: KEY, Authorization: 'Bearer ' + session.access_token }
          });
        } catch (e) {}
      }
    }
  };

  window.FZAccess = {
    chapter: function (mangaId, chapterId) {
      return logEvent('chapter_open', { manga_id: mangaId, chapter_id: chapterId });
    },
    adminLogs: function (filter) {
      var headers = window.FZAuth.headers();
      try {
        var adminToken = localStorage.getItem('fz_admin_token') || '';
        if (adminToken) headers['x-fahmzy-admin-token'] = adminToken;
      } catch (e) {}
      return rawFetch(BASE + '/functions/v1/fahmzy-admin-logs', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ filter: filter || '' })
      }).then(function (res) { return res.json().catch(function () { return { ok: false }; }); });
    }
  };
})();
