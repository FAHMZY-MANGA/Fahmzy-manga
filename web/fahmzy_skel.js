(function () {
  if (location.pathname.indexOf("/series/") === -1) return;
  function start() {
    var el = document.createElement("div");
    el.id = "fz-skel";
    el.className = "show";
    el.innerHTML =
      '<div class="sk-b sk-top"></div>' +
      '<div class="sk-b sk-cov"></div>' +
      '<div class="sk-b sk-title"></div>' +
      '<div class="sk-b sk-sub"></div>' +
      '<div class="sk-stats"><div class="sk-b"></div><div class="sk-b"></div><div class="sk-b"></div><div class="sk-b"></div></div>' +
      '<div class="sk-btns"><div class="sk-b"></div><div class="sk-b"></div><div class="sk-b"></div><div class="sk-b"></div></div>' +
      '<div class="sk-b sk-wide"></div>' +
      '<div class="sk-b sk-ch"></div>' +
      '<div class="sk-b sk-ch"></div>' +
      '<div class="sk-b sk-ch"></div>';
    document.body.appendChild(el);
    var done = false;
    function hideSkel() {
      if (done) return;
      done = true;
      el.classList.add("hide");
      setTimeout(function () { el.remove(); }, 280);
    }
    var obs = new MutationObserver(function () {
      var main = document.querySelector("#app, main, .grid, .rbar, .ch, .stage-glow");
      if (main && main.textContent.trim().length > 40) {
        obs.disconnect();
        setTimeout(hideSkel, 120);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(hideSkel, 2600);
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
