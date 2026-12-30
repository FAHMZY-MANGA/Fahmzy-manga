(() => {
  const BLOCKED_RE = /\b(slot|gacor|maxwin|zeus|olympus|pragmatic|judi|judol|togel|sbobet|casino|poker|deposit\s*pulsa|rtp\s*live|bandar)\b/i;
  const ALLOWED_HOSTS = new Set([
    location.hostname,
    "fahmzymanga.my.id",
    "www.fahmzymanga.my.id",
    "fahmzy-manga.github.io",
    "raw.githubusercontent.com",
    "api.github.com"
  ]);

  function isBlockedUrl(raw) {
    if (!raw) return false;
    try {
      const u = new URL(raw, location.origin);
      if (!/^https?:$/.test(u.protocol)) return true;
      if (BLOCKED_RE.test(u.hostname + u.pathname + u.search)) return true;
      return false;
    } catch {
      return true;
    }
  }

  document.addEventListener("click", (ev) => {
    const a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (isBlockedUrl(href)) {
      ev.preventDefault();
      ev.stopPropagation();
      a.remove();
    }
  }, true);

  const origOpen = window.open;
  window.open = function(url, ...rest) {
    if (isBlockedUrl(url)) return null;
    return origOpen ? origOpen.call(this, url, ...rest) : null;
  };

  function sanitizeNode(node) {
    if (!node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      if (BLOCKED_RE.test(node.nodeValue || "")) {
        node.nodeValue = node.nodeValue.replace(BLOCKED_RE, "[blocked]");
      }
      return;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName;
      if (tag === "IFRAME" || tag === "EMBED" || tag === "OBJECT") {
        const src = node.getAttribute("src") || node.getAttribute("data") || "";
        if (!src || isBlockedUrl(src)) {
          node.remove();
          return;
        }
      }
      if (tag === "A") {
        const href = node.getAttribute("href") || "";
        if (isBlockedUrl(href)) {
          node.remove();
          return;
        }
        const host = (() => { try { return new URL(href, location.origin).hostname; } catch { return ""; } })();
        if (host && !ALLOWED_HOSTS.has(host)) {
          var rel = node.getAttribute("rel") || "";
          if (rel.split(/\s+/).indexOf("me") === -1) {
            node.setAttribute("rel", "nofollow noopener noreferrer ugc");
          }
        }
      }
      for (const child of Array.from(node.childNodes)) {
        sanitizeNode(child);
      }
    }
  }

  const obs = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const n of m.addedNodes) sanitizeNode(n);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      sanitizeNode(document.body);
      obs.observe(document.body, { childList: true, subtree: true });
    });
  } else {
    sanitizeNode(document.body);
    obs.observe(document.body, { childList: true, subtree: true });
  }
})();
