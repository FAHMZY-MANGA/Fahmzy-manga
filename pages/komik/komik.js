/* === MODUL TERPISAH: KOMIK (web/pages/komik/komik.js) === */
window.FZPages = window.FZPages || {};
window.FZPages.komik = {
  name: 'komik',
  panelId: 'fz-panel-komik',
  onEnter: function (panelEl) {
    if (!panelEl) return;
    panelEl.classList.add('fz-ready-komik');
  }
};
