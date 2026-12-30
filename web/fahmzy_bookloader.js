/* Cinematic comic loader for the first full page load. Never blocks the app. */
(function () {
  if (window.__fzCineLoader) return;
  window.__fzCineLoader = true;
  window.__fzBk3dInstalled = true;

  var ANIM_MS = 4600;
  var FINISH_MS = 640;
  var MIN_MS = 1400;
  var FADE_MS = 360;
  var STRIPS = 6;
  var LEAVES = 4;
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  var root = null;
  var book = null;
  var leaves = [];
  var picture = null;
  var pageUrls = [];
  var shown = 0;
  var bootAt = 0;
  var finishAt = 0;
  var finishFrom = 0;
  var hiding = false;
  var holding = false;
  var lite = false;
  var raf = 0;
  var built = false;
  var motions = [];
  var entered = false;

  function css() {
    if (document.getElementById("fzCineCss")) return;
    var st = document.createElement("style");
    st.id = "fzCineCss";
    st.textContent =
      ".fz-cine{position:fixed;inset:0;z-index:99999;background:#0d0f13;color:#e7e9ee;font:17px 'Patrick Hand',cursive;overflow:hidden;opacity:1;transform:scale(1);transition:opacity .36s ease,transform .36s ease}" +
      ".fz-cine.out{opacity:0;transform:scale(1.03);pointer-events:none}" +
      ".fz-cine canvas.fz-cine-bg{position:absolute;inset:0;width:100%;height:100%}" +
      ".fz-cine-glow{position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 44%,rgba(94,234,212,.16),transparent 70%);pointer-events:none}" +
      ".fz-cine-main{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:18px 12px calc(18px + env(safe-area-inset-bottom,0px))}" +
      ".fz-cine-book{position:relative;width:min(86vw,72vh,420px);aspect-ratio:4/3;transform-style:preserve-3d;will-change:transform}" +
      ".fz-cine-stage{perspective:1400px;opacity:0;transform:scale(.96);will-change:transform,opacity}" +
      ".fz-cine-stage.in{opacity:1;transform:scale(1);transition:opacity .35s ease,transform .35s ease}" +
      ".fz-cine-book.idle{animation:fzCineIdle 2.6s ease-in-out infinite}" +
      "@keyframes fzCineIdle{0%,100%{transform:translateX(0) rotateX(7deg)}50%{transform:translateX(0) rotateX(8.2deg)}}" +
      ".fz-cine .s,.fz-cine .leaf,.fz-cine .f{position:absolute;top:0;height:100%}" +
      ".fz-cine .leaf,.fz-cine .s{transform-style:preserve-3d;transform-origin:left center;will-change:transform;backface-visibility:hidden;-webkit-backface-visibility:hidden}" +
      ".fz-cine .leaf{left:50%}.fz-cine .s{left:calc(100% - 3px)}" +
      ".fz-cine .f{left:0;width:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(0)}" +
      ".fz-cine-base{position:absolute;left:50%;width:50%;height:100%;transform:translateZ(-2px);box-shadow:0 18px 36px #000b,3px 3px 0 #2c6b62;background-size:100% 100%;opacity:0}" +
      ".fz-cine-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(10,8,5,.34),transparent 42%);opacity:0}" +
      ".fz-cine-lite{position:relative;width:min(72vw,280px);aspect-ratio:2/3;perspective:1200px}" +
      ".fz-cine-lite{transform-style:preserve-3d;will-change:transform}" +
      ".fz-cine-lite i{position:absolute;inset:0;background-size:cover;background-position:center;backface-visibility:hidden;box-shadow:0 16px 30px #000a}" +
      ".fz-cine-load{width:min(62vw,280px);text-align:center}" +
      ".fz-cine-track{height:4px;border-radius:4px;background:#232834;overflow:hidden}" +
      ".fz-cine-line{height:100%;width:100%;background:#5eead4;transform-origin:left;transform:scaleX(0);will-change:transform}" +
      ".fz-cine-pct{display:block;margin-top:8px;min-height:1.2em;font:700 26px Caveat,cursive;color:#5eead4;font-variant-numeric:tabular-nums;opacity:1}" +
      "@media (prefers-reduced-motion:reduce){.fz-cine{transition:opacity .16s ease,transform .16s ease}.fz-cine-book.idle{animation:none}.fz-cine-stage{transition:none}}";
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
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    var w = c.width = Math.max(64, Math.ceil(innerWidth / 3 * dpr));
    var h = c.height = Math.max(64, Math.ceil(innerHeight / 3 * dpr));
    var x = c.getContext("2d");
    var r = function (i, j) {
      var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    var d = x.createImageData(w, h);
    for (var j = 0; j < h; j++) {
      for (var i = 0; i < w; i++) {
        var v = Math.max(0, 1 - Math.hypot(i / w - 0.5, j / h - 0.42) * 1.25);
        var n = r(i, j) * 10;
        var k = (j * w + i) * 4;
        d.data[k] = 12 + v * 6 + n * 0.4;
        d.data[k + 1] = 14 + v * 11 + n;
        d.data[k + 2] = 19 + v * 13 + n;
        d.data[k + 3] = 255;
      }
    }
    x.putImageData(d, 0, 0);
  }

  function art() {
    var pair = cv(640, 480), c = pair[0], x = pair[1];
    var g = x.createLinearGradient(0, 0, 0, 480);
    g.addColorStop(0, "#101b30");
    g.addColorStop(1, "#3f8f8a");
    x.fillStyle = g;
    x.fillRect(0, 0, 640, 480);
    x.fillStyle = "#f4efe0";
    x.beginPath();
    x.arc(452, 144, 68, 0, 7);
    x.fill();
    x.fillStyle = "#0b1218";
    x.beginPath();
    x.arc(176, 324, 26, 0, 7);
    x.fill();
    x.fillStyle = "#5eead4";
    x.fillRect(198, 372, 46, 18);
    return c;
  }

  function cover() {
    var pair = cv(320, 480), c = pair[0], x = pair[1];
    x.fillStyle = "#16222c";
    x.fillRect(0, 0, 320, 480);
    x.strokeStyle = "#5eead4";
    x.lineWidth = 3;
    x.strokeRect(20, 20, 280, 440);
    x.fillStyle = "#5eead4";
    x.textAlign = "center";
    x.font = "700 62px Caveat,cursive";
    x.fillText("FAHMZY", 160, 230);
    x.font = "26px 'Patrick Hand',cursive";
    x.fillStyle = "#e7e9ee";
    x.fillText("manga", 160, 292);
    return c;
  }

  function page(k) {
    var pair = cv(320, 480), c = pair[0], x = pair[1];
    x.fillStyle = "#ece7da";
    x.fillRect(0, 0, 320, 480);
    [[28, 28, 264, 176], [28, 216, 126, 116], [166, 216, 126, 116], [28, 344, 264, 112]].forEach(function (P, i) {
      x.fillStyle = (i + k) % 3 ? "#d9d3c4" : "#b9d9d1";
      x.fillRect(P[0], P[1], P[2], P[3]);
      x.strokeStyle = "#22262e";
      x.lineWidth = 3;
      x.strokeRect(P[0], P[1], P[2], P[3]);
    });
    return shadeCanvas(c, false);
  }

  function half(src, right) {
    var pair = cv(320, 480), c = pair[0], x = pair[1];
    x.drawImage(src, right ? src.width / 2 : 0, 0, src.width / 2, src.height, 0, 0, 320, 480);
    return shadeCanvas(c, !right);
  }

  function shadeCanvas(c, left) {
    var x = c.getContext("2d");
    var g = x.createLinearGradient(left ? 320 : 0, 0, left ? 250 : 70, 0);
    g.addColorStop(0, "rgba(10,8,5,.32)");
    g.addColorStop(1, "rgba(10,8,5,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 320, 480);
    return c;
  }

  function sprite(c) {
    return new Promise(function (resolve) {
      if (!c || !c.toBlob) { resolve(""); return; }
      c.toBlob(function (blob) {
        resolve(blob ? URL.createObjectURL(blob) : "");
      }, "image/jpeg", 0.82);
    });
  }

  function decodeUrl(url) {
    if (!url) return Promise.resolve();
    var im = new Image();
    im.src = url;
    if (im.decode) return im.decode().catch(function () {});
    return new Promise(function (resolve) {
      im.onload = im.onerror = function () { resolve(); };
    });
  }

  function prepareSprites() {
    var canvases = [shadeCanvas(cover(), false)];
    for (var i = 1; i < LEAVES; i++) canvases.push(page(i));
    canvases.push(half(picture, 1));
    canvases.push(half(picture, 0));
    return Promise.all(canvases.map(sprite)).then(function (urls) {
      pageUrls = urls;
      return Promise.all(urls.map(decodeUrl));
    });
  }

  function faceStyle(url, pw, ph, index) {
    return "background-image:url(" + url + ");background-size:" + pw + "px " + ph + "px;background-position:" + (-index * (pw / STRIPS)) + "px 0;transform:translateZ(0)";
  }

  function buildLite() {
    if (!book) return;
    book.innerHTML = "";
    var liteEl = document.createElement("div");
    liteEl.className = "fz-cine-lite";
    liteEl.id = "fzCineLite";
    var leaf = document.createElement("i");
    leaf.style.backgroundImage = "url(" + (pageUrls[0] || "") + ")";
    var back = document.createElement("i");
    back.className = "back";
    back.style.backgroundImage = "url(" + (pageUrls[LEAVES] || pageUrls[0] || "") + ")";
    back.style.transform = "rotateY(180deg)";
    liteEl.appendChild(leaf);
    liteEl.appendChild(back);
    book.appendChild(liteEl);
    leaves = [];
    built = true;
    lite = true;
  }

  function build() {
    if (!book) return;
    if (reduceMotion || lite) {
      buildLite();
      return;
    }
    book.innerHTML = "";
    leaves = [];
    var pw = book.clientWidth / 2;
    var ph = book.clientHeight;
    if (!pw || !ph || !pageUrls.length) {
      requestAnimationFrame(function () { if (!built && !hiding) build(); });
      return;
    }
    var sw = pw / STRIPS;
    var base = document.createElement("div");
    base.className = "fz-cine-base";
    base.style.backgroundImage = "url(" + pageUrls[LEAVES] + ")";
    book.appendChild(base);
    for (var i = 0; i < LEAVES; i++) {
      var front = pageUrls[i] || pageUrls[0];
      var back = i === LEAVES - 1 ? pageUrls[LEAVES + 1] : (pageUrls[Math.min(i + 1, LEAVES - 1)] || pageUrls[0]);
      var leaf = { strips: [] };
      var parent = book;
      for (var j = 0; j < STRIPS; j++) {
        var s = document.createElement("div");
        s.className = j ? "s" : "leaf";
        s.style.width = (sw + 2) + "px";
        var frontFace = document.createElement("div");
        frontFace.className = "f";
        frontFace.style.cssText = faceStyle(front, pw, ph, j);
        var backFace = document.createElement("div");
        backFace.className = "f";
        backFace.style.cssText = faceStyle(back, pw, ph, STRIPS - 1 - j) + ";transform:rotateY(180deg)";
        var shade = document.createElement("div");
        shade.className = "fz-cine-shade";
        shade.style.opacity = "0.45";
        s.appendChild(frontFace);
        s.appendChild(backFace);
        s.appendChild(shade);
        parent.appendChild(s);
        parent = s;
        leaf.strips.push(s);
      }
      leaves.push(leaf);
    }
    built = true;
  }

  function ease(k) {
    k = Math.min(1, Math.max(0, k));
    return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  }

  function draw(P) {
    P = Math.max(shown, Math.min(1, P));
    shown = P;
    var pct = document.getElementById("fzCinePct");
    if (pct) pct.textContent = Math.round(P * 100) + "%";
  }

  function play(el, frames, delay, duration) {
    if (!el || !el.animate) return null;
    var anim = el.animate(frames, {
      duration: duration || ANIM_MS,
      delay: delay || 0,
      easing: "ease-in-out",
      fill: "forwards"
    });
    motions.push(anim);
    return anim;
  }

  function playMotions() {
    motions.forEach(function (anim) { try { anim.cancel(); } catch (e) {} });
    motions = [];
    var line = document.getElementById("fzCineLine");
    play(line, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 0, ANIM_MS);
    if (lite) {
      play(document.getElementById("fzCineLite"), [
        { transform: "rotateY(0deg)" },
        { transform: "rotateY(-180deg)" }
      ], 0, ANIM_MS);
      return;
    }
    play(book, [
      { transform: "translateX(-25%) rotateX(16deg)" },
      { transform: "translateX(0) rotateX(7deg)" }
    ], 0, ANIM_MS);
    var base = book && book.querySelector(".fz-cine-base");
    play(base, [{ opacity: 0 }, { opacity: 1 }], 180, 700);
    leaves.forEach(function (leaf, i) {
      var delay = i * 780;
      leaf.strips.forEach(function (strip, j) {
        var curl = (i ? 14 : 6) / Math.max(1, STRIPS - 1);
        if (!j) {
          play(strip, [
            { transform: "translateZ(2px) rotateY(0deg)" },
            { transform: "translateZ(4px) rotateY(-96deg)" },
            { transform: "translateZ(2px) rotateY(-180deg)" }
          ], delay, 1500);
        } else {
          play(strip, [
            { transform: "translateZ(0) rotateY(0deg)" },
            { transform: "translateZ(0) rotateY(" + curl + "deg)" },
            { transform: "translateZ(0) rotateY(0deg)" }
          ], delay, 1500);
        }
      });
    });
    if (shown > 0) seekMotions(shown);
  }

  function seekMotions(P) {
    motions.forEach(function (anim) {
      try { anim.currentTime = Math.max(0, P * ANIM_MS); } catch (e) {}
    });
  }

  function setMotionRate(rate) {
    motions.forEach(function (anim) { anim.playbackRate = rate; });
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
    holding = false;
    if (raf) cancelAnimationFrame(raf);
    motions.forEach(function (anim) { try { anim.finish(); } catch (e) {} });
    draw(1);
    if (!root) return;
    root.classList.add("out");
    setTimeout(function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      root = null;
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }, reduceMotion ? 160 : FADE_MS);
  }

  function requestFinish() {
    if (hiding || finishAt) return;
    finishAt = performance.now();
    finishFrom = shown;
    var left = Math.max(0.04, 1 - shown);
    setMotionRate(Math.max(1, (left * ANIM_MS) / FINISH_MS));
  }

  function clockProgress(now) {
    if (finishAt) {
      var u = Math.min(1, (now - finishAt) / FINISH_MS);
      return finishFrom + (1 - finishFrom) * ease(u);
    }
    var t = Math.min(1, (now - bootAt) / ANIM_MS);
    return ease(t) * 0.96;
  }

  function measureFrames() {
    return new Promise(function (resolve) {
      var gaps = [];
      var last = 0;
      function step(now) {
        if (last) gaps.push(now - last);
        last = now;
        if (gaps.length < 10) {
          requestAnimationFrame(step);
          return;
        }
        var sum = 0;
        for (var i = 0; i < gaps.length; i++) sum += gaps[i];
        resolve(sum / gaps.length);
      }
      requestAnimationFrame(step);
    });
  }

  function tick(now) {
    if (hiding) return;
    if (!reduceMotion && !built) build();
    var next = clockProgress(now || performance.now());
    draw(next);
    if (shown >= 0.999 && finishAt && (appReady() || performance.now() - finishAt >= FINISH_MS + 80)) {
      hide();
      return;
    }
    if (shown >= 0.955 && !finishAt && !appReady()) {
      holding = true;
      if (book) book.classList.add("idle");
    }
    if (appReady() && !finishAt && performance.now() - bootAt >= MIN_MS) requestFinish();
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
      if (hiding || reduceMotion || shown > 0.12) return;
      var pair = cv(640, 480), c = pair[0], x = pair[1];
      var z = Math.max(640 / im.width, 480 / im.height);
      x.fillStyle = "#101b30";
      x.fillRect(0, 0, 640, 480);
      x.drawImage(im, (640 - im.width * z) / 2, (480 - im.height * z) / 2, im.width * z, im.height * z);
      picture = c;
    };
    im.src = src;
  }

  window.fzHideLoading = function () { requestFinish(); };
  window.fzSetLoading = function () {};

  function enterBook() {
    var stage = root && root.querySelector(".fz-cine-stage");
    if (!stage || entered) return;
    entered = true;
    stage.classList.add("in");
  }

  function start() {
    mountDom();
    if (!root) return;
    picture = art();
    background();
    var begin = function () {
      prepareSprites().then(function () {
        if (hiding) return;
        lite = !!reduceMotion;
        build();
        draw(0);
        enterBook();
        bootAt = performance.now();
        if (!reduceMotion) playMotions();
        raf = requestAnimationFrame(tick);
      });
    };
    begin();
    setTimeout(featuredCover, 200);
    setTimeout(function () { if (!hiding) requestFinish(); }, 12000);
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
