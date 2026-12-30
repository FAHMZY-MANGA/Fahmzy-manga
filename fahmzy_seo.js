/* Paste the Search Console code into FAHMZY_SEO.googleSiteVerification in fahmzy_config.js. */
(function () {
  var token = (window.FAHMZY_SEO && window.FAHMZY_SEO.googleSiteVerification) || "";
  if (!token) return;
  var meta = document.createElement("meta");
  meta.name = "google-site-verification";
  meta.content = token;
  document.head.appendChild(meta);
})();
