/* Boot redirects and image fallbacks. Kept external so CSP can drop unsafe-inline. */
(function () {
  var host = location.hostname;
  if ((host === "fahmzymanga.my.id" || host === "www.fahmzymanga.my.id") && (location.protocol === "http:" || host === "www.fahmzymanga.my.id")) {
    location.replace("https://fahmzymanga.my.id" + location.pathname + location.search + location.hash);
    return;
  }
  window.__FZ_RAW_FETCH__ = window.fetch.bind(window);

  var blocked = /^(javascript|data|vbscript):/i;
  try {
    var params = new URLSearchParams(location.search);
    ["redirect", "next", "url", "return", "returnUrl", "continue"].forEach(function (key) {
      var value = params.get(key);
      if (!value) return;
      if (blocked.test(value) || /^https?:/i.test(value) || value.indexOf("//") === 0) {
        params.delete(key);
        var next = location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash;
        history.replaceState(null, "", next);
      }
    });
  } catch (e) {}

  var stored = sessionStorage.getItem("fahmzy_spa_redirect");
  if (stored) {
    sessionStorage.removeItem("fahmzy_spa_redirect");
    if (stored.charAt(0) === "/" && stored.charAt(1) !== "/" && stored.indexOf("\\") === -1 && !blocked.test(stored)) {
      history.replaceState(null, "", stored);
    }
  }

  document.addEventListener("error", function (ev) {
    var img = ev.target;
    if (!img || img.tagName !== "IMG") return;
    if (img.closest && img.closest(".fzc-av")) { img.remove(); return; }
    if (window.__FAHMZY_IMG_ERR__) window.__FAHMZY_IMG_ERR__(img);
    else img.style.display = "none";
  }, true);

  document.addEventListener("load", function (ev) {
    var img = ev.target;
    if (!img || img.tagName !== "IMG" || !img.closest || !img.closest("#pages")) return;
    if (!window.__FAHMZY_IMG_LOAD__) return;
    var pages = img.parentNode ? img.parentNode.querySelectorAll("img") : [];
    var edge = pages.length && (img === pages[0] || img === pages[pages.length - 1]) ? 1 : 0;
    window.__FAHMZY_IMG_LOAD__(img, edge);
  }, true);
})();
