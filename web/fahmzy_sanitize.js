/* User text is rendered as text. Links stay plain text. javascript: and data: URLs are dropped. */
(function () {
  function plain(value) {
    return String(value == null ? "" : value)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/(?:javascript|data|vbscript)\s*:/gi, "")
      .slice(0, 2400);
  }
  function safeUrl(value) {
    var raw = String(value || "").trim();
    if (!/^https:\/\//i.test(raw)) return "";
    if (/^(javascript|data|vbscript):/i.test(raw)) return "";
    return raw;
  }
  window.FZSanitize = { text: plain, url: safeUrl };
})();
