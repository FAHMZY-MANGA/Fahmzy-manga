/* FAHMZY MANGA: Mode buku. Geser untuk membalik halaman, ketuk untuk toolbar. */
(function () {
  'use strict';
  var state = null;

  function kindOf(series) {
    var raw = String((series && (series.kind || series.country || series.type || series.format || '')) || '').toUpperCase();
    if (raw.indexOf('JP') >= 0 || raw.indexOf('MANGA') >= 0) return 'manga';
    if (raw.indexOf('CN') >= 0 || raw.indexOf('MANHUA') >= 0) return 'manhua';
    return 'manhwa';
  }
  function modeOf(series) {
    var pref = 'auto';
    try { pref = (JSON.parse(localStorage.getItem('fm_prefs') || '{}').readMode) || 'auto'; } catch (e) {}
    if (pref === 'auto') return kindOf(series) === 'manga' ? 'book' : 'scroll';
    if (pref === 'book' || pref === 'single' || pref === 'dual') return 'book';
    return 'scroll';
  }
  function urls() {
    return Array.prototype.map.call(document.querySelectorAll('#pages .fz-page'), function (p) {
      var src = p.getAttribute('data-src') || '';
      if (/shinigami|shngm|komiknesia|kiryuu|komikcast|westmanga|komiku|bacakomik/i.test(src) && src.indexOf('fz-proxy') < 0) {
        src = 'https://fz-proxy.storefahmzy7.workers.dev/img?url=' + encodeURIComponent(src);
      }
      return src;
    }).filter(Boolean);
  }
  function landscape() {
    var stage = document.getElementById('fzBook');
    var w = stage ? stage.clientWidth : window.innerWidth;
    var h = stage ? stage.clientHeight : window.innerHeight;
    return w > h;
  }
  function pairPages(pages) {
    if (!landscape()) return pages;
    var spread = [];
    for (var i = 0; i < pages.length; i += 2) spread.push({ pair: [pages[i], pages[i + 1]] });
    return spread;
  }
  function bg() {
    var pref = 'black';
    try { pref = (JSON.parse(localStorage.getItem('fm_prefs') || '{}').readerBg) || 'black'; } catch (e) {}
    return pref === 'white' ? '#f4f1ea' : (pref === 'gray' ? '#2a2d33' : '#000');
  }

  function paint(canvas, page) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    ctx.fillStyle = bg();
    ctx.fillRect(0, 0, w, h);
    if (!page || !state) return;
    if (page.pair) {
      page.pair.filter(Boolean).forEach(function (part, idx, arr) {
        var slot = w / arr.length;
        if (part.src && part.bitmap) {
          var scale = Math.min(slot / part.w, h / part.h);
          var dw = part.w * scale, dh = part.h * scale;
          ctx.drawImage(part.bitmap, slot * idx + (slot - dw) / 2, (h - dh) / 2, dw, dh);
        } else if (state.strip) {
          var scale2 = Math.min(slot / state.strip.width, h / part.h);
          var dw2 = state.strip.width * scale2, dh2 = part.h * scale2;
          ctx.drawImage(state.strip, 0, part.y, state.strip.width, part.h, slot * idx + (slot - dw2) / 2, (h - dh2) / 2, dw2, dh2);
        }
      });
      return;
    }
    var src = page.bitmap || state.strip;
    if (!src) return;
    var sy = page.y || 0, sw = page.w || src.width, sh = page.h || src.height;
    var scale3 = Math.min(w / sw, h / sh);
    var dw3 = sw * scale3, dh3 = sh * scale3;
    ctx.drawImage(src, 0, sy, sw, sh, (w - dw3) / 2, (h - dh3) / 2, dw3, dh3);
  }

  function label() {
    if (!state) return;
    state.label.textContent = 'Hal ' + (state.index + 1) + ' / ' + Math.max(1, state.pages.length);
  }

  function renderStatic() {
    if (!state) return;
    paint(state.under, state.pages[state.index]);
    paint(state.front, state.pages[state.index]);
    var back = state.back.getContext('2d');
    back.save();
    back.translate(state.back.width, 0);
    back.scale(-1, 1);
    back.drawImage(state.front, 0, 0);
    back.fillStyle = 'rgba(20,16,12,.28)';
    back.fillRect(0, 0, state.back.width, state.back.height);
    back.restore();
    setCurl(0, state.dir || 1);
    label();
  }

  function setCurl(progress, dir) {
    if (!state) return;
    var p = Math.max(0, Math.min(1, progress));
    var angle = dir > 0 ? -p * 180 : p * 180;
    state.curl.style.transform = 'perspective(1400px) rotateY(' + angle + 'deg)';
    state.curl.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
    state.shadow.style.opacity = String(Math.min(0.55, p * 0.8));
    state.shadow.style.transform = 'translateX(' + ((dir > 0 ? 1 : -1) * p * 28) + 'px)';
    state.front.style.opacity = p > 0.5 ? '0' : '1';
    state.back.style.opacity = p > 0.5 ? '1' : '0';
  }

  function ensureBitmaps(page) {
    if (!page) return Promise.resolve();
    var parts = page.pair ? page.pair.filter(Boolean) : (page.src ? [page] : []);
    return Promise.all(parts.map(function (part) {
      if (!part.src || part.bitmap) return Promise.resolve();
      return fetch(part.src, { referrerPolicy: 'no-referrer', mode: 'cors' }).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(function (bmp) {
        part.bitmap = bmp; part.w = bmp.width; part.h = bmp.height; part.y = 0;
      });
    }));
  }

  function show(i) {
    if (!state) return;
    state.index = Math.max(0, Math.min(Math.max(0, state.pages.length - 1), i));
    Promise.all([
      ensureBitmaps(state.pages[state.index]),
      ensureBitmaps(state.pages[state.index + 1]),
      ensureBitmaps(state.pages[state.index - 1])
    ]).then(function () { if (state) renderStatic(); });
  }

  function finish(commit, dir) {
    if (!state) return;
    var start = state.progress || 0;
    var target = commit ? 1 : 0;
    var t0 = performance.now();
    function frame(now) {
      if (!state) return;
      var t = Math.min(1, (now - t0) / 220);
      var eased = 1 - Math.pow(1 - t, 3);
      setCurl(start + (target - start) * eased, dir);
      if (t < 1) requestAnimationFrame(frame);
      else if (commit) show(state.index + dir);
      else setCurl(0, dir);
    }
    requestAnimationFrame(frame);
  }

  function bind(stage) {
    var drag = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.fz-book-nav')) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, dir: 0 };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || !state) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) < 8 && !drag.moved) return;
      drag.moved = true;
      drag.dir = dx < 0 ? 1 : -1;
      var next = state.pages[state.index + drag.dir];
      paint(state.under, next || state.pages[state.index]);
      state.progress = Math.min(1, Math.abs(dx) / Math.max(1, stage.clientWidth));
      setCurl(state.progress, drag.dir);
    });
    stage.addEventListener('pointerup', function (e) {
      if (!drag || !state) return;
      var dx = e.clientX - drag.x;
      var dt = Math.max(1, performance.now() - drag.t);
      var flung = Math.abs(dx) / dt > 0.55;
      if (!drag.moved) {
        document.body.classList.toggle('fz-reader-chrome-off');
        drag = null;
        return;
      }
      var dir = drag.dir || (dx < 0 ? 1 : -1);
      var can = !!state.pages[state.index + dir];
      finish(can && (state.progress >= 0.3 || flung), dir);
      drag = null;
    });
    stage.querySelector('[data-book="prev"]').onclick = function () { if (state) { state.dir = -1; finish(state.index > 0, -1); } };
    stage.querySelector('[data-book="next"]').onclick = function () { if (state) { state.dir = 1; finish(state.index < state.pages.length - 1, 1); } };
  }

  function onKey(e) {
    if (!state) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); finish(state.index < state.pages.length - 1, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); finish(state.index > 0, -1); }
  }

  function requestSlice() {
    if (!state || !state.worker) return;
    state.worker.postMessage({
      type: 'slice',
      urls: state.urls,
      pageH: Math.round(window.innerHeight * 0.92),
      pageW: Math.min(820, window.innerWidth),
      ahead: 8,
      partial: false
    });
  }

  function open(series) {
    close();
    var list = urls();
    if (!list.length) return;
    var stage = document.createElement('div');
    stage.id = 'fzBook';
    stage.className = 'fz-book';
    stage.innerHTML = '<canvas class="under"></canvas><div class="curl"><canvas class="front"></canvas><canvas class="back"></canvas></div><i class="curl-shadow"></i>' +
      '<div class="fz-book-nav"><button type="button" data-book="prev" aria-label="Halaman sebelumnya">&lt;</button><span class="fz-book-label">Hal 1 / 1</span><button type="button" data-book="next" aria-label="Halaman berikutnya">&gt;</button></div>';
    var pagesBox = document.getElementById('pages');
    if (pagesBox) pagesBox.style.display = 'none';
    document.body.appendChild(stage);
    var canvases = stage.querySelectorAll('canvas');
    canvases.forEach(function (c) { c.width = window.innerWidth; c.height = window.innerHeight; });
    state = {
      under: stage.querySelector('.under'),
      front: stage.querySelector('.front'),
      back: stage.querySelector('.back'),
      curl: stage.querySelector('.curl'),
      shadow: stage.querySelector('.curl-shadow'),
      label: stage.querySelector('.fz-book-label'),
      pages: [], index: 0, urls: list, strip: null, worker: null, done: false, kind: kindOf(series), progress: 0
    };
    bind(stage);
    document.addEventListener('keydown', onKey);
    if (state.kind === 'manga') {
      state.pages = list.map(function (src) { return { src: src, cont: false }; });
      state.pages = pairPages(state.pages);
      state.done = true;
      show(0);
      return;
    }
    state.worker = new Worker('/fahmzy_slice_worker.js');
    state.worker.onerror = function () {
      if (!state) return;
      state.pages = list.map(function (src) { return { src: src, cont: false }; });
      state.done = true;
      show(0);
    };
    state.worker.onmessage = function (ev) {
      if (!state) return;
      if (ev.data.type === 'error') {
        state.pages = state.urls.map(function (src) { return { src: src, cont: false }; });
        state.done = true;
        show(0);
        return;
      }
      if (ev.data.type === 'sliced') {
        state.pages = ev.data.pages;
        state.pages = pairPages(state.pages);
      }
      if (ev.data.type === 'strip') {
        state.strip = ev.data.bitmap;
        state.done = true;
        show(state.index);
      }
    };
    requestSlice();
  }

  function close() {
    var old = document.getElementById('fzBook');
    if (old) old.remove();
    document.body.classList.remove('fz-reader-chrome-off');
    document.removeEventListener('keydown', onKey);
    var pagesBox = document.getElementById('pages');
    if (pagesBox) pagesBox.style.display = '';
    if (state && state.flip) clearInterval(state.flip);
    if (state && state.worker) state.worker.terminate();
    state = null;
  }

  window.FZBook = {
    sync: function (series) {
      if (!document.getElementById('pages')) { close(); return; }
      if (modeOf(series) === 'book') {
        var key = urls().join('|') + '|' + window.innerWidth + 'x' + window.innerHeight;
        if (state && state.key === key && document.getElementById('fzBook')) return;
        open(series);
        if (state) state.key = key;
      } else close();
    },
    isOpen: function () { return !!state; },
    setAuto: function (on, seconds) {
      if (!state) return;
      clearInterval(state.flip);
      state.flip = null;
      if (!on) return;
      state.flip = setInterval(function () {
        if (!state || state.index >= state.pages.length - 1) return;
        finish(true, 1);
      }, Math.max(3000, Math.min(15000, (Number(seconds) || 8) * 1000)));
    }
  };
})();
