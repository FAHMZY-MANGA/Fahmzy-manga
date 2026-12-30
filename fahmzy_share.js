/* FAHMZY MANGA: bagikan profil publik. QR memakai qrcode-generator (MIT). */
(function () {
  'use strict';
  var SHARE_TEXT = 'Tambah aku jadi teman di FAHMZY Manga';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function profileUrl(username) {
    var user = String(username || '').trim();
    return 'https://fahmzymanga.my.id/u/' + encodeURIComponent(user);
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'fzc-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 2200);
  }
  function close() {
    var old = document.getElementById('fzShareSheet');
    if (old) old.remove();
  }
  function qrSvg(url) {
    if (typeof qrcode !== 'function') return '';
    var qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }
  function open(opts) {
    var username = String((opts && opts.username) || '').trim();
    if (!username) { toast('Username belum tersedia.'); return; }
    var url = profileUrl(username);
    var name = (opts && opts.name) || username;
    close();
    var box = document.createElement('div');
    box.id = 'fzShareSheet';
    box.className = 'fz-share';
    box.innerHTML = '<div class="fz-share-card">' +
      '<div class="fz-share-top"><b>Bagikan profil</b><button type="button" data-fzs="close">Tutup</button></div>' +
      '<p>' + esc(SHARE_TEXT) + '</p>' +
      '<div class="fz-share-url">' + esc(url) + '</div>' +
      '<div class="fz-share-qr" id="fzShareQr">' + qrSvg(url) + '</div>' +
      '<button type="button" class="fz-share-btn" data-fzs="native">Bagikan</button>' +
      '<button type="button" class="fz-share-btn" data-fzs="copy">Salin link</button>' +
      '<a class="fz-share-btn" data-fzs="wa" href="https://wa.me/?text=' + encodeURIComponent(SHARE_TEXT + ' ' + url) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="fz-share-btn" data-fzs="tg" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(SHARE_TEXT) + '" target="_blank" rel="noopener">Telegram</a>' +
      '</div>';
    box.setAttribute('data-url', url);
    box.setAttribute('data-name', name);
    document.body.appendChild(box);
    if (navigator.share && opts && opts.auto) {
      navigator.share({ title: SHARE_TEXT, text: SHARE_TEXT, url: url }).catch(function () {});
    }
  }
  function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('Link disalin'); }).catch(function () { toast('Link belum bisa disalin.'); });
    } else toast(url);
  }

  document.addEventListener('click', function (e) {
    var sheet = document.getElementById('fzShareSheet');
    if (sheet && e.target === sheet) { close(); return; }
    var b = e.target.closest && e.target.closest('[data-fzs]');
    if (!b || !sheet) return;
    var a = b.getAttribute('data-fzs');
    var url = sheet.getAttribute('data-url') || '';
    if (a === 'close') close();
    else if (a === 'copy') copyLink(url);
    else if (a === 'native') {
      if (navigator.share) navigator.share({ title: SHARE_TEXT, text: SHARE_TEXT, url: url }).catch(function () {});
      else copyLink(url);
    }
  });

  window.FZShare = { open: open, url: profileUrl, text: SHARE_TEXT, toast: toast };
})();
