/* Buku loading tampil seketika saat halaman dibuka (sebelum script lain dimuat). */
(function () {
  if (window.__fzBkHtml) return;
  window.__fzBkHtml = "<div class=\"bk3d\" id=\"fzBk3d\"><div class=\"stage\"><div class=\"cam\" id=\"bkc\"><div class=\"book\"><div class=\"shift closed\" id=\"bks\"><div class=\"cv cvl\"></div><div class=\"cv cvr\"></div><div class=\"p cov\" style=\"--zr:4.5px;--zl:0.0px\"><div class=\"f\"></div><div class=\"k\"></div></div><div class=\"p\" style=\"--zr:4.0px;--zl:0.5px\"><div class=\"f g\"><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i></div><div class=\"k g\"><i class=\"c14\"></i><i class=\"c6\"></i><i class=\"c13\"></i><i class=\"c5\"></i></div></div><div class=\"p\" style=\"--zr:3.5px;--zl:1.0px\"><div class=\"f g\"><i class=\"c12\"></i><i class=\"c4\"></i><i class=\"c11\"></i><i class=\"c3\"></i></div><div class=\"k g\"><i class=\"c10\"></i><i class=\"c2\"></i><i class=\"c9\"></i><i class=\"c1\"></i></div></div><div class=\"p\" style=\"--zr:3.0px;--zl:1.5px\"><div class=\"f g\"><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i><i class=\"c14\"></i></div><div class=\"k g\"><i class=\"c6\"></i><i class=\"c13\"></i><i class=\"c5\"></i><i class=\"c12\"></i></div></div><div class=\"p\" style=\"--zr:2.5px;--zl:2.0px\"><div class=\"f g\"><i class=\"c4\"></i><i class=\"c11\"></i><i class=\"c3\"></i><i class=\"c10\"></i></div><div class=\"k g\"><i class=\"c2\"></i><i class=\"c9\"></i><i class=\"c1\"></i><i class=\"c8\"></i></div></div><div class=\"p\" style=\"--zr:2.0px;--zl:2.5px\"><div class=\"f g\"><i class=\"c15\"></i><i class=\"c7\"></i><i class=\"c14\"></i><i class=\"c6\"></i></div><div class=\"k g\"><i class=\"c13\"></i><i class=\"c5\"></i><i class=\"c12\"></i><i class=\"c4\"></i></div></div><div class=\"p\" style=\"--zr:1.5px;--zl:3.0px\"><div class=\"f g\"><i class=\"c11\"></i><i class=\"c3\"></i><i class=\"c10\"></i><i class=\"c2\"></i></div><div class=\"k g\"><i class=\"c9\"></i><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i></div></div><div class=\"p\" style=\"--zr:1.0px;--zl:3.5px\"><div class=\"f g\"><i class=\"c7\"></i><i class=\"c14\"></i><i class=\"c6\"></i><i class=\"c13\"></i></div><div class=\"k g\"><i class=\"c5\"></i><i class=\"c12\"></i><i class=\"c4\"></i><i class=\"c11\"></i></div></div><div class=\"p\" style=\"--zr:0.5px;--zl:4.0px\"><div class=\"f g\"><i class=\"c3\"></i><i class=\"c10\"></i><i class=\"c2\"></i><i class=\"c9\"></i></div><div class=\"k g\"><i class=\"c1\"></i><i class=\"c8\"></i><i class=\"c15\"></i><i class=\"c7\"></i></div></div></div></div></div></div><div class=\"bar\"><i id=\"bkf\"></i></div><div class=\"lbl\"><span id=\"bkt\">Menyiapkan buku...</span><span id=\"bkp\">0%</span></div></div>";
  if (document.body && !document.getElementById("fzBk3d")) document.body.insertAdjacentHTML("afterbegin", window.__fzBkHtml);
})();

(function () {
  function hideBk() {
    var el = document.getElementById("fzBk3d");
    if (!el) return;
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
    setTimeout(function () {
      if (el && el.parentNode) el.style.display = "none";
    }, 250);
  }
  if (document.readyState === "complete") {
    setTimeout(hideBk, 600);
  } else {
    window.addEventListener("load", function () { setTimeout(hideBk, 600); });
  }
  setTimeout(hideBk, 4500);
})();
