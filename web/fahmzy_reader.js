/* FAHMZY MANGA: halaman chapter digambar ke canvas supaya tekan lama tidak membuka menu gambar. */
(function () {
  'use strict';
  var seen = {};

  function draw(page) {
    if (!page || page.dataset.drawn === '1') return;
    page.dataset.drawn = '1';
    var src = page.getAttribute('data-src') || '';
    if (/shinigami|shngm|komiknesia|kiryuu|komikcast|westmanga|komiku|bacakomik/i.test(src) && src.indexOf('fz-proxy') < 0) {
      src = 'https://fz-proxy.storefahmzy7.workers.dev/img?url=' + encodeURIComponent(src);
    }
    try {
      if (JSON.parse(localStorage.getItem('fm_prefs') || '{}').dataSaver) src = 'https://wsrv.nl/?url=' + encodeURIComponent(src) + '&w=640&output=jpg&q=68';
    } catch (e) {}
    var canvas = page.querySelector('canvas');
    if (!src || !canvas) return;
    fetch(src, { referrerPolicy: 'no-referrer', mode: 'cors', credentials: 'omit' }).then(function (res) {
      if (!res.ok) throw new Error('img');
      return res.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        canvas.width = img.naturalWidth || 1;
        canvas.height = img.naturalHeight || 1;
        var ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        page.classList.add('ready');
      };
      img.onerror = function () { URL.revokeObjectURL(url); };
      img.src = url;
    }).catch(function () {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = function () {
        canvas.width = img.naturalWidth || 1;
        canvas.height = img.naturalHeight || 1;
        var ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0);
        page.classList.add('ready');
      };
      img.src = src;
    });
  }

  function mount() {
    var box = document.getElementById('pages');
    if (!box) return;
    var pages = box.querySelectorAll('.fz-page');
    if (!pages.length) return;
    if (!('IntersectionObserver' in window)) {
      pages.forEach(draw);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          draw(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '800px 0px' });
    pages.forEach(function (page) { io.observe(page); });
  }

  function guard(e) {
    var box = e.target && e.target.closest ? e.target.closest('#pages') : null;
    if (!box) return;
    e.preventDefault();
  }

  document.addEventListener('contextmenu', guard, true);
  document.addEventListener('dragstart', guard, true);

  window.FZReader = {
    mount: mount,
    shouldLog: function (mangaId, chapterId) {
      var key = String(mangaId || '') + '|' + String(chapterId || '');
      var now = Date.now();
      if (seen[key] && now - seen[key] < 10 * 60 * 1000) return false;
      seen[key] = now;
      return true;
    },
    notice: function (seconds) {
      var old = document.getElementById('fzReadLimit');
      if (old) old.remove();
      var left = Math.max(1, Number(seconds) || 60);
      var bar = document.createElement('div');
      bar.id = 'fzReadLimit';
      bar.className = 'fz-read-limit';
      bar.textContent = 'Terlalu banyak chapter baru dibuka. Coba lagi dalam ' + left + ' detik.';
      var pages = document.getElementById('pages');
      if (pages && pages.parentNode) pages.parentNode.insertBefore(bar, pages);
      var timer = setInterval(function () {
        left -= 1;
        if (left <= 0) { clearInterval(timer); bar.remove(); return; }
        bar.textContent = 'Terlalu banyak chapter baru dibuka. Coba lagi dalam ' + left + ' detik.';
      }, 1000);
    }
  };
})();
