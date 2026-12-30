(function () {
  var path = location.pathname || "/";
  var known = path === "/" || /^\/(pustaka|komik|komunitas|search|privasi)\/?$/.test(path) || /^\/series\/[^/]+\/?$/.test(path) || /^\/chapter\/[^/]+\/[^/]+\/?$/.test(path) || /^\/u\/[^/]+\/?$/.test(path) || /^\/(lencana|lisensi)\/?$/.test(path);
  if (!known) return;
  var safe = path + location.search + location.hash;
  if (safe.charAt(0) !== "/" || safe.charAt(1) === "/") return;
  sessionStorage.setItem("fahmzy_spa_redirect", safe);
  location.replace("/");
})();
