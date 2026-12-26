/* === MODUL TERPISAH: PUSTAKA (web/pages/pustaka/pustaka.js) v64 === */
window.FZPages = window.FZPages || {};

window.FZPages.pustaka = {
  name: 'pustaka',
  panelId: 'fz-panel-pustaka',
  renderHtml: function (ctx) {
    var S = ctx.S, store = ctx.store, esc = ctx.esc, cover = ctx.cover;
    var tab = S.ltab || 'bm';
    var kind = S.libKind || 'all';
    var sort = S.libSort || 'recent';

    var bmIds = store.get('fm_bm', []);
    var histList = store.get('fm_hist', []);
    var queueIds = store.get('fm_queue', []);

    var list = [];
    if (tab === 'bm') {
      list = S.series.filter(function (s) { return bmIds.indexOf(s.id) >= 0; });
    } else if (tab === 'hist') {
      list = histList.map(function (h) {
        var found = S.series.filter(function (s) { return s.id === h.s; })[0];
        return found ? Object.assign({}, found, { _lastCh: h.t || h.c || '' }) : null;
      }).filter(Boolean);
    } else {
      list = S.series.filter(function (s) { return queueIds.indexOf(s.id) >= 0; });
    }

    if (kind !== 'all') {
      list = list.filter(function (s) {
        return String(s.type || s.kind || '').toLowerCase().indexOf(kind) >= 0;
      });
    }
    if (sort === 'az') {
      list = list.slice().sort(function (a, b) { return String(a.title || '').localeCompare(String(b.title || '')); });
    }

    var h = '<div class="wrap">' +
      '<div class="sec"><h1 style="margin:0;font-size:20px;font-weight:800">Pustaka Saya</h1><span class="pill">' + list.length + ' judul</span></div>' +
      '<div class="fz-lib-tabs">' +
        '<button type="button" class="fz-lib-tab ' + (tab === 'bm' ? 'on' : '') + '" data-fz-lib="tab:bm">Bookmark (' + bmIds.length + ')</button>' +
        '<button type="button" class="fz-lib-tab ' + (tab === 'hist' ? 'on' : '') + '" data-fz-lib="tab:hist">Riwayat (' + histList.length + ')</button>' +
        '<button type="button" class="fz-lib-tab ' + (tab === 'queue' ? 'on' : '') + '" data-fz-lib="tab:queue">Antrean (' + queueIds.length + ')</button>' +
      '</div>' +
      '<div class="fz-lib-filters">' +
        [['all', 'Semua'], ['manga', 'Manga'], ['manhwa', 'Manhwa'], ['manhua', 'Manhua']].map(function (k) {
          return '<button type="button" class="fz-lib-chip ' + (kind === k[0] ? 'on' : '') + '" data-fz-lib="kind:' + k[0] + '">' + k[1] + '</button>';
        }).join('') +
        '<button type="button" class="fz-lib-chip" data-fz-lib="sort:' + (sort === 'az' ? 'recent' : 'az') + '">' + (sort === 'az' ? 'Urut: A-Z' : 'Urut: Terbaru') + '</button>' +
      '</div>';

    if (!list.length) {
      h += '<div class="empty" style="margin-top:16px">Belum ada komik di daftar ini. Buka judul komik lalu tekan Bookmark atau mulai membaca.</div>';
    } else {
      h += list.map(function (s) {
        var openUrl = '/series/' + encodeURIComponent(s.folder || s.id);
        return '<div class="fz-lib-item">' +
          '<img class="fz-lib-cov" src="' + esc(cover(s)) + '" alt="" data-fz-open="' + esc(openUrl) + '">' +
          '<div class="fz-lib-info" data-fz-open="' + esc(openUrl) + '">' +
            '<div class="fz-lib-t">' + esc(s.title) + '</div>' +
            '<div class="fz-lib-sub">' + esc(s.type || 'Komik') + (s._lastCh ? ' \u00B7 Terakhir: ' + esc(s._lastCh) : '') + '</div>' +
          '</div>' +
          '<button type="button" class="fz-lib-del" data-fz-lib-del="' + tab + ':' + esc(s.id) + '">Hapus</button>' +
        '</div>';
      }).join('');
    }
    return h + '</div>';
  }
};
