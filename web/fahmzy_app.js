/* FAHMZY MANGA: banner buka aplikasi dan popup pembaruan. */
(function () {
  'use strict';
  var APK = 'https://github.com/FAHMZY-MANGA/Fahmzy-manga/releases/download/latest/FahmzyManga-latest.apk';
  function installedCode() {
    var m = String(navigator.userAgent || '').match(/FahmzyApp\/(\d+)/);
    return m ? Number(m[1]) : 0;
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent || ''); }
  function profileUser() {
    var m = (location.pathname || '').match(/\/u\/([^/]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function banner() {
    var user = profileUser();
    if (!user || !isAndroid() || installedCode()) return;
    try { if (localStorage.getItem('fz_app_banner') === '1') return; } catch (e) {}
    if (document.getElementById('fzAppBanner')) return;
    var web = 'https://fahmzymanga.my.id/u/' + encodeURIComponent(user);
    var intent = 'intent://u/' + encodeURIComponent(user) + '#Intent;scheme=com.fahmzy.manga;package=com.fahmzy.manga;S.browser_fallback_url=' + encodeURIComponent(web) + ';end';
    var box = document.createElement('div');
    box.id = 'fzAppBanner';
    box.className = 'fz-app-banner';
    box.innerHTML = '<div><b>Buka di aplikasi</b><span>Profil ini bisa dibuka di FAHMZY Manga.</span></div>' +
      '<button type="button" class="btn-sketch" id="fzOpenApp">Buka di aplikasi</button>' +
      '<a class="btn-sketch dark" href="' + APK + '">Download aplikasi</a>' +
      '<button type="button" class="fz-app-x" id="fzAppDismiss" aria-label="Tutup">Tutup</button>';
    document.body.appendChild(box);
    document.getElementById('fzOpenApp').onclick = function () { location.href = intent; };
    document.getElementById('fzAppDismiss').onclick = function () {
      try { localStorage.setItem('fz_app_banner', '1'); } catch (e) {}
      box.remove();
    };
  }
  function laterKey(code) { return 'fz_update_later_' + code; }
  async function checkUpdate() {
    var installed = installedCode();
    if (!installed && !isAndroid()) return;
    if (!installed) return;
    try {
      var remote = await fetch('/app-version.json', { cache: 'no-store' }).then(function (r) { return r.json(); });
      var copy = null;
      try {
        var cfg = window.FAHMZY_AUTH_CONFIG || {};
        var sb = cfg.supabase || {};
        var rows = await fetch(String(sb.url || '').replace(/\/+$/, '') + '/rest/v1/fahmzy_app_copy?id=eq.1&select=changelog', {
          headers: { apikey: sb.anonKey || '', Authorization: 'Bearer ' + (sb.anonKey || '') }
        }).then(function (r) { return r.json(); });
        copy = rows && rows[0] && rows[0].changelog;
      } catch (e) {}
      if (!remote || !(remote.versionCode > installed)) return;
      try { if (localStorage.getItem(laterKey(remote.versionCode)) === '1') return; } catch (e) {}
      var lines = (copy && copy.length ? copy : remote.changelog) || [];
      var pop = document.createElement('div');
      pop.className = 'fz-update';
      pop.innerHTML = '<div class="fz-update-card"><h2>Update baru tersedia</h2><p>Versi ' + String(remote.versionName || '') + '</p><ul>' +
        lines.map(function (line) { return '<li>' + String(line).replace(/[<>]/g, '') + '</li>'; }).join('') +
        '</ul><a class="btn-sketch" href="' + String(remote.apkUrl || APK) + '">Update sekarang</a>' +
        '<button type="button" class="btn-sketch dark" id="fzUpdateLater">Nanti</button></div>';
      document.body.appendChild(pop);
      document.getElementById('fzUpdateLater').onclick = function () {
        try { localStorage.setItem(laterKey(remote.versionCode), '1'); } catch (e) {}
        pop.remove();
      };
    } catch (e) {}
  }
  function sync() { banner(); }
  window.FZApp = { sync: sync, checkUpdate: checkUpdate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { checkUpdate(); });
  else checkUpdate();
})();
