/* === MODUL TERPISAH: HOME (web/pages/home/home.js) === */
window.FZPages = window.FZPages || {};
window.FZPages.home = {
  name: 'home',
  panelId: 'fz-panel-home',
  onEnter: function (panelEl) {
    if (!panelEl) return;
    panelEl.classList.add('fz-ready-home');
  }
};
