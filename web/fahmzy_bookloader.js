/* Cinematic comic loader for the first full page load. Never blocks the app. */
(function () {
  if (window.__fzCineLoader) return;
  window.__fzCineLoader = true;
  window.__fzBk3dInstalled = true;

  var CAP_MS = 6500;
  var STRIPS = 8;
  var LEAVES = 4;
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  var root = null;
  var book = null;
  var leaves = [];
  var picture = null;
  var progress = 0;
  var shown = 0;
  var bootAt = Date.now();
  var hiding = false;
  var raf = 0;
  var poll = 0;
  var capTimer = 0;
  var built = false;

  function css() {
    if (document.getElementById("fzCineCss")) return;
    var st = document.createElement("style");
    st.id = "fzCineCss";
    st.textContent =
      ".fz-cine{position:fixed;inset:0;z-index:99999;background:#0d0f13;color:#e7e9ee;font:17px 'Patrick Hand',cursive;overflow:hidden;opacity:1;visibility:visible;transition:opacity .28s ease,visibility .28s ease}" +
      ".fz-cine.off{opacity:0;visibility:hidden;pointer-events:none}" +
      ".fz-cine canvas.fz-cine-bg{position:absolute;inset:0;width:100%;height:100%}" +
      ".fz-cine-glow{position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 44%,rgba(94,234,212,.16),transparent 70%);pointer-events:none}" +
      ".fz-cine-main{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:18px 12px calc(18px + env(safe-area-inset-bottom,0px))}" +
      ".fz-cine-stage{perspective:1400px}" +
      ".fz-cine-book{position:relative;width:min(86vw,72vh,420px);aspect-ratio:4/3;transform-style:preserve-3d}" +
      ".fz-cine .s,.fz-cine .leaf,.fz-cine .f{position:absolute;top:0;height:100%}" +
      ".fz-cine .leaf,.fz-cine .s{transform-style:preserve-3d;transform-origin:left center}" +
      ".fz-cine .leaf{left:50%}.fz-cine .s{left:calc(100% - 1px)}" +
      ".fz-cine .f{left:0;width:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
      ".fz-cine-base{position:absolute;left:50%;width:50%;height:100%;transform:translateZ(-2px);box-shadow:0 18px 36px #000b,3px 3px 0 #2c6b62;background-size:100% 100%}" +
      ".fz-cine-load{width:min(62vw,280px);text-align:center}" +
      ".fz-cine-track{height:4px;border-radius:4px;background:#232834;overflow:hidden}" +
      ".fz-cine-line{height:100%;width:100%;background:#5eead4;transform-origin:left;transform:scaleX(0)}" +
      ".fz-cine-pct{display:block;margin-top:8px;font:700 26px Caveat,cursive;color:#5eead4;font-variant-numeric:tabular-nums}" +
      ".fz-cine.rm .fz-cine-stage{display:none}" +
      "@media (prefers-reduced-motion:reduce){.fz-cine{transition:opacity .16s ease}.fz-cine-stage{display:none}.fz-cine-glow{animation:none}}";
    (document.head || document.documentElement).appendChild(st);
  }

  function mountDom() {
    if (!document.body || document.getElementById("fzBk3d")) return;
    css();
    var el = document.createElement("div");
    el.className = "fz-cine" + (reduceMotion ? " rm" : "");
    el.id = "fzBk3d";
    el.setAttribute("aria-live", "polite");
    el.innerHTML =
      '<canvas class="fz-cine-bg" id="fzCineBg"></canvas><div class="fz-cine-glow"></div>' +
      '<div class="fz-cine-main"><div class="fz-cine-stage" aria-hidden="true"><div class="fz-cine-book" id="fzCineBook"></div></div>' +
      '<div class="fz-cine-load"><div class="fz-cine-track"><div class="fz-cine-line" id="fzCineLine"></div></div>' +
      '<span class="fz-cine-pct" id="fzCinePct" role="status">0%</span></div></div>';
    document.body.insertAdjacentElement("afterbegin", el);
    root = el;
    book = document.getElementById("fzCineBook");
  }

  function cv(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
  }

  function background() {
    var c = document.getElementById("fzCineBg");
    if (!c) return;
    var w = c.width = Math.max(80, Math.ceil(innerWidth / 4));
    var h = c.height = Math.max(80, Math.ceil(innerHeight / 4));
    var x = c.getContext("2d");
    var r = function (i, j) {
      var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    var n = function (a, b) {
      var i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
      u *= u * (3 - 2 * u);
      v *= v * (3 - 2 * v);
      return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v;
    };
    var H = function (a, b) {
      var g = Math.min(Math.abs((a + b * 0.18) % 90 - 45), Math.abs((b - a * 0.18 + 900) % 130 - 65));
      return n(a / 60, b / 60) * 5 + n(a / 14, b / 14) * 1.6 + n(a / 3, b / 3) * 0.5 - (g < 2 ? 2 - g : 0);
    };
    var d = x.createImageData(w, h);
    for (var j = 0; j < h; j++) {
      for (var i = 0; i < w; i++) {
        var p = H(i, j);
        var l = (p - H(i + 1, j)) + (p - H(i, j + 1));
        var v = Math.max(0, 1 - Math.hypot(i / w - 0.5, j / h - 0.42) * 1.25);
        var k = (j * w + i) * 4;
        var s = l * 9 * (0.3 + v);
        d.data[k] = 12 + v * 6 + s * 0.6;
        d.data[k + 1] = 14 + v * 11 + s;
        d.data[k + 2] = 19 + v * 13 + s;
        d.data[k + 3] = 255;
      }
    }
    x.putImageData(d, 0, 0);
  }

  function art() {
    var pair = cv(800, 600), c = pair[0], x = pair[1];
    var g = x.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, "#101b30");
    g.addColorStop(1, "#3f8f8a");
    x.fillStyle = g;
    x.fillRect(0, 0, 800, 600);
    x.fillStyle = "#f4efe0";
    x.beginPath();
    x.arc(566, 180, 86, 0, 7);
    x.fill();
    for (var i = 0; i < 70; i++) x.fillRect(i * 397 % 800, i * 211 % 340, 2, 2);
    [["#24505a", 426, 0.009], ["#15303a", 480, 0.013], ["#0b1218", 534, 0.006]].forEach(function (row) {
      x.fillStyle = row[0];
      x.beginPath();
      x.moveTo(0, 600);
      for (var a = 0; a <= 800; a += 10) x.lineTo(a, row[1] + Math.sin(a * row[2] + row[1]) * 36);
      x.lineTo(800, 600);
      x.fill();
    });
    x.fillStyle = "#0b1218";
    x.beginPath();
    x.arc(220, 406, 32, 0, 7);
    x.fill();
    x.beginPath();
    x.moveTo(196, 434);
    x.quadraticCurveTo(154, 480, 166, 546);
    x.lineTo(294, 546);
    x.lineTo(286, 510);
    x.lineTo(250, 506);
    x.quadraticCurveTo(256, 454, 234, 434);
    x.fill();
    x.fillStyle = "#5eead4";
    x.beginPath();
    x.moveTo(250, 476);
    x.lineTo(280, 462);
    x.lineTo(310, 472);
    x.lineTo(308, 500);
    x.lineTo(280, 490);
    x.lineTo(252, 502);
    x.fill();
    return c;
  }

  function cover() {
    var pair = cv(400, 600), c = pair[0], x = pair[1];
    x.fillStyle = "#16222c";
    x.fillRect(0, 0, 400, 600);
    x.strokeStyle = "#5eead4";
    x.lineWidth = 4;
    x.strokeRect(26, 26, 348, 548);
    x.lineWidth = 2;
    x.strokeRect(38, 38, 324, 524);
    x.fillStyle = "#5eead4";
    x.textAlign = "center";
    x.font = "700 78px Caveat,cursive";
    x.fillText("FAHMZY", 200, 286);
    x.beginPath();
    x.lineWidth = 5;
    for (var a = 86; a <= 314; a += 4) x.lineTo(a, 320 + Math.sin(a / 18) * 7);
    x.stroke();
    x.font = "32px 'Patrick Hand',cursive";
    x.fillStyle = "#e7e9ee";
    x.fillText("manga", 200, 372);
    return c;
  }

  function page(k) {
    var pair = cv(400, 600), c = pair[0], x = pair[1];
    x.fillStyle = "#ece7da";
    x.fillRect(0, 0, 400, 600);
    [[34, 34, 332, 220], [34, 268, 160, 146], [206, 268, 160, 146], [34, 428, 332, 140]].forEach(function (P, i) {
      x.fillStyle = (i + k) % 3 ? "#d9d3c4" : "#b9d9d1";
      x.fillRect(P[0], P[1], P[2], P[3]);
      x.lineWidth = 4;
      x.strokeStyle = "#22262e";
      x.strokeRect(P[0], P[1], P[2], P[3]);
      x.fillStyle = "#fff";
      x.beginPath();
      x.ellipse(P[0] + P[2] * (i % 2 ? 0.62 : 0.36), P[1] + P[3] * 0.34, P[2] * 0.2, P[3] * 0.16, 0, 0, 7);
      x.fill();
      x.lineWidth = 2;
      x.stroke();
    });
    return c;
  }

  function half(src, right) {
    var pair = cv(400, 600), c = pair[0], x = pair[1];
    x.drawImage(src, right ? src.width / 2 : 0, 0, src.width / 2, src.height, 0, 0, 400, 600);
    return c;
  }

  function shade(c, left) {
    var x = c.getContext("2d");
    var g = x.createLinearGradient(left ? 400 : 0, 0, left ? 320 : 80, 0);
    g.addColorStop(0, "rgba(10,8,5,.4)");
    g.addColorStop(1, "rgba(10,8,5,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 400, 600);
    return "url(" + c.toDataURL("image/jpeg", 0.78) + ")";
  }

  function build() {
    if (!book || reduceMotion) return;
    book.innerHTML = "";
    leaves = [];
    var pw = book.clientWidth / 2;
    var ph = book.clientHeight;
    if (!pw || !ph) return;
    var sw = pw / STRIPS;
    var base = document.createElement("div");
    base.className = "fz-cine-base";
    base.style.backgroundImage = shade(half(picture, 1));
    book.appendChild(base);
    for (var i = 0; i < LEAVES; i++) {
      var front = shade(i ? page(i) : cover());
      var back = shade(i === LEAVES - 1 ? half(picture, 0) : page(i + 2), true);
      var leaf = { strips: [], faces: [] };
      var parent = book;
      for (var j = 0; j < STRIPS; j++) {
        var s = document.createElement("div");
        s.className = j ? "s" : "leaf";
        s.style.width = (j ? sw + 1 : sw) + "px";
        [[front, j, ""], [back, STRIPS - 1 - j, "rotateY(180deg)"]].forEach(function (face) {
          var f = document.createElement("div");
          f.className = "f";
          f.style.cssText = "background-image:" + face[0] + ";background-size:" + pw + "px " + ph + "px;background-position:" + (-face[1] * sw) + "px 0;transform:" + face[2];
          s.appendChild(f);
          leaf.faces.push([f, j]);
        });
        parent.appendChild(s);
        parent = s;
        leaf.strips.push(s);
      }
      leaves.push(leaf);
    }
    built = true;
  }

  function ease(k) {
    return -(Math.cos(Math.PI * Math.min(1, Math.max(0, k))) - 1) / 2;
  }

  function draw(P) {
    shown = P;
    var line = document.getElementById("fzCineLine");
    var pct = document.getElementById("fzCinePct");
    if (line) line.style.transform = "scaleX(" + P + ")";
    if (pct) pct.textContent = Math.round(P * 100) + "%";
    if (reduceMotion || !built) return;
    var open = 0;
    leaves.forEach(function (l, i) {
      var k = ease((P - i * 0.19) / 0.43);
      if (!i) open = k;
      var bend = Math.sin(k * Math.PI);
      var curl = bend * (i ? 48 : 12);
      var z = (k < 0.5 ? LEAVES - i : i + 1) * 1.5;
      l.strips.forEach(function (s, j) {
        s.style.transform = j ? "rotateY(" + (curl / (STRIPS - 1)) + "deg)" : "translateZ(" + z + "px) rotateY(" + (-(k * 180 + curl * 0.5)) + "deg)";
      });
      l.faces.forEach(function (pair) {
        pair[0].style.filter = "brightness(" + (1 - bend * 0.3 * (1 - pair[1] / STRIPS)) + ")";
      });
    });
    var base = book && book.querySelector(".fz-cine-base");
    if (base) base.style.opacity = open > 0.02 ? 1 : 0;
    if (book) book.style.transform = "translateX(" + (-25 * (1 - open)) + "%) rotateX(" + (16 - 9 * ease(P)) + "deg)";
  }

  function appReady() {
    var app = document.getElementById("app");
    if (!app || !app.children.length) return false;
    if ((app.textContent || "").trim().length < 40) return false;
    return Date.now() - bootAt > 280;
  }

  function hide() {
    if (hiding) return;
    hiding = true;
    if (raf) cancelAnimationFrame(raf);
    if (poll) clearInterval(poll);
    if (capTimer) clearTimeout(capTimer);
    draw(1);
    if (!root) return;
    root.classList.add("off");
    setTimeout(function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }, reduceMotion ? 160 : 300);
  }

  function tick() {
    if (hiding) return;
    var elapsed = Date.now() - bootAt;
    var real = appReady() ? 1 : Math.min(0.9, elapsed / CAP_MS);
    progress = Math.max(progress, real);
    if (!reduceMotion && !built) build();
    var next = shown + (progress - shown) * 0.18;
    if (progress - next < 0.004) next = progress;
    draw(Math.min(1, next));
    if ((appReady() && shown > 0.96) || elapsed >= CAP_MS) {
      hide();
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function featuredCover() {
    var list = window.ALL_SERIES || window.__FAHMZY_CATALOG_ITEMS || window.comicsData || [];
    if (!Array.isArray(list)) return;
    var hit = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && (list[i].cover || list[i].cover_url)) { hit = list[i]; break; }
    }
    var src = hit && (hit.cover || hit.cover_url);
    if (!src || !/^https?:\/\//i.test(src)) return;
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function () {
      if (hiding || reduceMotion) return;
      var pair = cv(800, 600), c = pair[0], x = pair[1];
      var z = Math.max(800 / im.width, 600 / im.height);
      x.fillStyle = "#101b30";
      x.fillRect(0, 0, 800, 600);
      x.drawImage(im, (800 - im.width * z) / 2, (600 - im.height * z) / 2, im.width * z, im.height * z);
      picture = c;
      build();
      draw(shown);
    };
    im.src = src;
  }

  window.fzHideLoading = function () { hide(); };
  window.fzSetLoading = function (v) {
    progress = Math.max(progress, Math.max(0, Math.min(1, Number(v) || 0)));
  };

  function start() {
    mountDom();
    if (!root) return;
    picture = art();
    if (!reduceMotion) background();
    var begin = function () {
      build();
      draw(0);
      tick();
    };
    if (reduceMotion) begin();
    else {
      Promise.race([
        Promise.all([
          document.fonts && document.fonts.load ? document.fonts.load("700 64px Caveat") : Promise.resolve(),
          document.fonts && document.fonts.load ? document.fonts.load("32px 'Patrick Hand'") : Promise.resolve()
        ]),
        new Promise(function (r) { setTimeout(r, 700); })
      ]).catch(function () {}).then(begin);
    }
    poll = setInterval(function () {
      if (appReady()) progress = 1;
    }, 160);
    capTimer = setTimeout(hide, CAP_MS);
    setTimeout(featuredCover, 500);
    var rz;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        if (hiding || reduceMotion) return;
        background();
        build();
        draw(shown);
      }, 250);
    });
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
