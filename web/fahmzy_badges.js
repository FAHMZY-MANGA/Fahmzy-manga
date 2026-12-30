/* FAHMZY MANGA: lencana dari aktivitas nyata. SQL: supabase/forum_social.sql */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var BASE = String(SB.url || '').replace(/\/+$/, '');
  var KEY = SB.anonKey || '';
  var cache = {};
  var catalog = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hdr() {
    if (window.FZAuth && window.FZAuth.headers) return window.FZAuth.headers({ 'Content-Type': 'application/json' });
    return { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
  }
  async function rest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    var res = await f(BASE + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: hdr() }));
    var txt = await res.text(), data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!res.ok) throw new Error((data && data.message) || ('HTTP ' + res.status));
    return data;
  }
  function icon(kind) {
    var common = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    if (kind === 'crown') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M4 16l2-8 6 4 6-4 2 8z"/><path ' + common + ' d="M5 19h14"/></svg>';
    if (kind === 'shield') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>';
    if (kind === 'flag') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M6 21V4"/><path ' + common + ' d="M6 5h11l-2 3 2 3H6"/></svg>';
    if (kind === 'book') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M5 5h7v14H6a1 1 0 0 1-1-1z"/><path ' + common + ' d="M12 5h7v13a1 1 0 0 1-1 1h-6"/></svg>';
    if (kind === 'chat') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M5 6h14v9H9l-4 3z"/></svg>';
    if (kind === 'mark') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M7 4h10v16l-5-3-5 3z"/></svg>';
    if (kind === 'compass') return '<svg viewBox="0 0 24 24"><circle ' + common + ' cx="12" cy="12" r="8"/><path ' + common + ' d="M14.5 9.5l-1.2 4.3-4.3 1.2 1.2-4.3z"/></svg>';
    if (kind === 'pen') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M4 20l4-1 10-10-3-3L5 16z"/></svg>';
    if (kind === 'up') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M12 19V6"/><path ' + common + ' d="M7 11l5-5 5 5"/></svg>';
    if (kind === 'wave') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M8 13V7a1.5 1.5 0 0 1 3 0v5"/><path ' + common + ' d="M11 12V6a1.5 1.5 0 0 1 3 0v6"/><path ' + common + ' d="M14 12V8a1.5 1.5 0 0 1 3 0v7c0 3-2 5-5 5H9l-3-4"/></svg>';
    if (kind === 'eye') return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle ' + common + ' cx="12" cy="12" r="2.2"/></svg>';
    return '<svg viewBox="0 0 24 24"><path ' + common + ' d="M12 3l2.2 5.4L20 9l-4 3.6L17.2 19 12 16.2 6.8 19 8 12.6 4 9l5.8-.6z"/></svg>';
  }
  function chip(b) {
    return '<button type="button" class="fz-badge rar-' + esc(b.rarity) + '" data-badge="' + esc(b.badge_id || b.id) + '" title="' + esc(b.name) + '"><span class="fz-badge-ico">' + icon(b.icon) + '</span></button>';
  }
  function inline(list) {
    var rows = list || [];
    if (!rows.length) return '';
    var shown = rows.slice(0, 2);
    var extra = rows.length - shown.length;
    return '<span class="fz-badges">' + shown.map(chip).join('') + (extra > 0 ? '<button type="button" class="fz-badge-more" data-badge-more="1">+' + extra + '</button>' : '') + '</span>';
  }
  async function load(owners) {
    var ids = (owners || []).filter(Boolean);
    if (!ids.length) return;
    if (window.FZAuth && window.FZAuth.uid()) {
      try { await rest('rpc/fahmzy_refresh_my_badges', { method: 'POST', body: '{}' }); } catch (e) {}
    }
    var rows = await rest('rpc/fahmzy_badges_for', { method: 'POST', body: JSON.stringify({ p_owners: ids }) });
    ids.forEach(function (id) { cache[id] = []; });
    (rows || []).forEach(function (r) {
      cache[r.owner_id] = cache[r.owner_id] || [];
      cache[r.owner_id].push(r);
    });
  }
  function forOwner(id) { return cache[id] || []; }
  function sheet(badge) {
    var old = document.getElementById('fzBadgeSheet');
    if (old) old.remove();
    if (!badge) return;
    var box = document.createElement('div');
    box.id = 'fzBadgeSheet';
    box.className = 'fz-badge-sheet';
    box.innerHTML = '<div class="fz-badge-card rar-' + esc(badge.rarity) + '"><span class="fz-badge-ico big">' + icon(badge.icon) + '</span><b>' + esc(badge.name) + '</b><i>' + esc(String(badge.rarity || '').toUpperCase()) + '</i><p>' + esc(badge.how || '') + '</p><button type="button" data-badge-close="1">Tutup</button></div>';
    document.body.appendChild(box);
  }
  async function catalogRows() {
    if (catalog) return catalog;
    catalog = await rest('fahmzy_badges?select=*&order=sort.asc') || [];
    return catalog;
  }
  async function pageHtml() {
    var rows = await catalogRows();
    var mine = {};
    var uid = window.FZAuth && window.FZAuth.uid && window.FZAuth.uid();
    if (uid) {
      await load([uid]);
      (cache[uid] || []).forEach(function (b) { mine[b.badge_id] = true; });
    }
    var groups = [];
    rows.forEach(function (b) { if (groups.indexOf(b.category) < 0) groups.push(b.category); });
    return '<div class="wrap page-anim fz-lencana"><div class="prof-head">Lencana</div>' + groups.map(function (g) {
      return '<h2>' + esc(g) + '</h2><div class="fz-lencana-grid">' + rows.filter(function (b) { return b.category === g; }).map(function (b) {
        var owned = !!mine[b.id];
        return '<button type="button" class="fz-lencana-card rar-' + esc(b.rarity) + (owned ? ' owned' : ' dim') + '" data-badge="' + esc(b.id) + '"><span class="fz-badge-ico big">' + icon(b.icon) + '</span><b>' + esc(b.name) + '</b><i>' + esc(b.rarity.toUpperCase()) + '</i><small>' + esc(b.how) + '</small></button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function grid(ownerId) {
    var rows = forOwner(ownerId);
    if (!rows.length) return '<div class="empty">Belum ada lencana.</div>';
    return '<div class="fz-lencana-owned">' + rows.map(function (b) {
      return '<button type="button" class="fz-lencana-chip rar-' + esc(b.rarity) + '" data-badge="' + esc(b.badge_id) + '"><span class="fz-badge-ico">' + icon(b.icon) + '</span>' + esc(b.name) + '</button>';
    }).join('') + '</div>';
  }

  document.addEventListener('click', async function (e) {
    if (e.target && e.target.id === 'fzBadgeSheet') { e.target.remove(); return; }
    var close = e.target.closest && e.target.closest('[data-badge-close]');
    if (close) { var sh = document.getElementById('fzBadgeSheet'); if (sh) sh.remove(); return; }
    var more = e.target.closest && e.target.closest('[data-badge-more]');
    if (more) {
      var host = more.parentNode;
      var ownerBtn = host && host.closest('[data-owner]');
      return;
    }
    var btn = e.target.closest && e.target.closest('[data-badge]');
    if (!btn) return;
    var id = btn.getAttribute('data-badge');
    var rows = await catalogRows();
    var hit = rows.filter(function (b) { return b.id === id; })[0];
    if (!hit) {
      Object.keys(cache).forEach(function (k) {
        (cache[k] || []).forEach(function (b) { if (b.badge_id === id) hit = { id: b.badge_id, name: b.name, rarity: b.rarity, how: b.how, icon: b.icon }; });
      });
    }
    sheet(hit);
  });

  window.FZBadges = { load: load, inline: inline, forOwner: forOwner, pageHtml: pageHtml, grid: grid };
})();
