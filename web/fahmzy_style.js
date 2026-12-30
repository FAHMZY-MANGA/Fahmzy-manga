/* FAHMZY MANGA: gaya nama, lencana kustom, dan toast hadiah lencana. */
(function () {
  'use strict';
  var CFG = window.FAHMZY_AUTH_CONFIG || {};
  var SB = CFG.supabase || {};
  var styles = {};
  var badges = {};
  var defaults = null;

  function base() { return String(SB.url || '').replace(/\/+$/, ''); }
  function headers() {
    return (window.FZAuth && window.FZAuth.headers) ? window.FZAuth.headers({ 'Content-Type': 'application/json' }) : {
      apikey: SB.anonKey || '', Authorization: 'Bearer ' + (SB.anonKey || ''), 'Content-Type': 'application/json'
    };
  }
  function rest(path, opts) {
    var f = window.__FZ_RAW_FETCH__ || window.fetch;
    return f(base() + '/rest/v1/' + path, Object.assign({ headers: headers() }, opts || {})).then(function (r) {
      return r.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
        if (!r.ok) throw new Error((data && data.message) || ('HTTP ' + r.status));
        return data;
      });
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function safeColor(c, fallback) {
    return /^#[0-9A-Fa-f]{6}$/.test(String(c || '')) ? c : (fallback || '');
  }
  function styleOf(owner) { return owner ? styles[owner] || null : null; }
  function nameStyle(owner, isAdmin) {
    var st = styleOf(owner) || {};
    var c1 = safeColor(st.name_color, isAdmin && defaults ? defaults.admin_name_color : '');
    var c2 = safeColor(st.name_color2, '');
    var css = '';
    if (c1 && c2) {
      css = 'background-image:linear-gradient(90deg,' + c1 + ',' + c2 + ',' + c1 + ');-webkit-background-clip:text;background-clip:text;color:transparent;';
      if (st.name_animated) css += 'background-size:200% 100%;animation:fzNameShift 3s linear infinite;';
    } else if (c1) css = 'color:' + c1 + ';';
    if (st.name_glow && c1) css += 'text-shadow:0 0 8px ' + c1 + ';';
    return css;
  }
  function badgeHtml(badge) {
    if (!badge) return '';
    var color = safeColor(badge.color, '#F2EFE8');
    var color2 = safeColor(badge.color2, color);
    var glow = badge.glow ? 'filter:drop-shadow(0 0 ' + Math.round(4 + (Number(badge.glow_level) || 0.4) * 10) + 'px ' + color + ');' : '';
    var shim = badge.shimmer ? ' fz-badge-shim' : '';
    var icon = badge.icon_url ? '<img src="' + esc(badge.icon_url) + '" alt="">' : '<i style="background:linear-gradient(135deg,' + color + ',' + color2 + ')"></i>';
    return '<span class="fz-badge' + shim + '" title="' + esc(badge.name) + '" style="' + glow + '">' + icon + '<b>' + esc(badge.name) + '</b></span>';
  }
  function frameOf(owner, fallback) {
    var st = styleOf(owner);
    return (st && st.frame) || fallback || '';
  }
  function bubbleOf(owner) {
    var st = styleOf(owner);
    return st && safeColor(st.bubble_color, '');
  }
  async function loadOwners(owners) {
    var need = (owners || []).filter(function (id) { return id && !styles[id]; });
    if (!need.length) return;
    try {
      var rows = await rest('rpc/fahmzy_styles_for', { method: 'POST', body: JSON.stringify({ p_owners: need }) });
      (rows || []).forEach(function (r) { styles[r.owner_id] = r; });
      need.forEach(function (id) { if (!styles[id]) styles[id] = {}; });
    } catch (e) {}
  }
  async function boot() {
    try { defaults = (await rest('fahmzy_style_defaults?id=eq.1&select=*'))[0] || null; } catch (e) {}
    try {
      var rows = await rest('fahmzy_badges?select=id,name,rarity,how,icon,custom,color,color2,glow,glow_level,shimmer,icon_url&custom=eq.true');
      (rows || []).forEach(function (b) { badges[b.id] = b; });
    } catch (e) {}
    if (window.FZAuth && window.FZAuth.uid()) {
      try {
        var notes = await rest('rpc/fahmzy_my_badge_notices', { method: 'POST', body: '{}' });
        (notes || []).forEach(function (n) { toast('Kamu dapat lencana ' + n.badge_name); });
      } catch (e) {}
    }
  }
  function toast(text) {
    var el = document.createElement('div');
    el.className = 'fz-toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }
  async function paint(root) {
    root = root || document;
    var named = root.querySelectorAll('[data-fz-user]');
    for (var i = 0; i < named.length; i++) {
      var uname = named[i].getAttribute('data-fz-user');
      if (!uname || named[i].getAttribute('data-fz-owner')) continue;
      try {
        var found = await rest('rpc/fahmzy_style_by_username', { method: 'POST', body: JSON.stringify({ p_username: uname }) });
        var row = Array.isArray(found) ? found[0] : found;
        if (row && row.owner_id) {
          styles[row.owner_id] = row;
          named[i].setAttribute('data-fz-owner', row.owner_id);
        }
      } catch (e) {}
    }
    var nodes = root.querySelectorAll('[data-fz-owner]');
    var owners = [];
    nodes.forEach(function (n) {
      var id = n.getAttribute('data-fz-owner');
      if (id && owners.indexOf(id) < 0) owners.push(id);
    });
    await loadOwners(owners);
    nodes.forEach(function (n) {
      var id = n.getAttribute('data-fz-owner');
      var css = nameStyle(id, n.getAttribute('data-fz-admin') === '1');
      if (css) n.setAttribute('style', (n.getAttribute('style') || '') + ';' + css);
      var bubble = n.closest('.fzc-msg');
      var accent = bubbleOf(id);
      if (bubble && accent) bubble.style.setProperty('--fz-bubble', accent);
      var frame = frameOf(id, '');
      if (frame && window.FZ_FRAMES) {
        var img = n.parentElement && n.parentElement.querySelector('.fzc-frame, .series-ava img.ava-border-img, .series-frame');
        var found = (window.FZ_FRAMES || []).filter(function (f) { return f.id === frame; })[0];
        if (img && found && (found.image || found.thumb)) img.src = found.image || found.thumb;
      }
    });
  }
  window.FZStyle = {
    boot: boot, paint: paint, nameStyle: nameStyle, badgeHtml: badgeHtml, frameOf: frameOf,
    bubbleOf: bubbleOf, loadOwners: loadOwners, defaults: function () { return defaults; }, badges: function () { return badges; },
    sanitizeSvg: function (svg) {
      var s = String(svg || '');
      if (!/^\s*<svg[\s>]/i.test(s) || /<script|foreignObject|onload|onclick|onerror|javascript:|data:text\/html|<iframe/i.test(s)) return '';
      return s.slice(0, 12000);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
