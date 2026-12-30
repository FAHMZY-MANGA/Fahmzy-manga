/* Slices a stitched manhwa strip into screen-height pages. */
function varianceAt(data, width, y) {
  var sum = 0, sum2 = 0, n = 0;
  var row = y * width * 4;
  for (var x = 0; x < width; x += 4) {
    var i = row + x * 4;
    var lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += lum;
    sum2 += lum * lum;
    n++;
  }
  if (!n) return 999;
  var mean = sum / n;
  return sum2 / n - mean * mean;
}

function findGutter(data, width, height, top, pageH) {
  var bottom = Math.min(height - 1, top + pageH);
  var floor = top + Math.floor(pageH * 0.55);
  var run = 0;
  for (var y = bottom; y >= floor; y--) {
    if (varianceAt(data, width, y) < 60) run++;
    else run = 0;
    if (run >= 6) return y + run - 1;
  }
  return -1;
}

self.onmessage = async function (ev) {
  var msg = ev.data || {};
  if (msg.type !== 'slice') return;
  try {
  await slice(msg);
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};

async function slice(msg) {
  var pageH = Math.max(240, msg.pageH | 0);
  var pageW = Math.max(160, msg.pageW | 0);
  var bitmaps = [];
  var totalH = 0;
  for (var i = 0; i < msg.urls.length; i++) {
    var res = await fetch(msg.urls[i], { referrerPolicy: 'no-referrer', mode: 'cors', credentials: 'omit' });
    var blob = await res.blob();
    var bmp = await createImageBitmap(blob);
    var h = Math.max(1, Math.round(bmp.height * (pageW / bmp.width)));
    bitmaps.push({ bmp: bmp, h: h, y: totalH });
    totalH += h;
    if (totalH > pageH * (msg.ahead || 4) && i + 1 < msg.urls.length && msg.partial) break;
  }
  var canvas = new OffscreenCanvas(pageW, Math.max(1, totalH));
  var ctx = canvas.getContext('2d');
  bitmaps.forEach(function (item) { ctx.drawImage(item.bmp, 0, item.y, pageW, item.h); item.bmp.close(); });
  var pixels = ctx.getImageData(0, 0, pageW, totalH).data;
  var pages = [];
  var y = 0;
  var cont = false;
  while (y < totalH - 1) {
    var gutter = findGutter(pixels, pageW, totalH, y, pageH);
    var end, nextCont = false;
    if (gutter > y + 8) end = gutter;
    else {
      end = Math.min(totalH, y + pageH);
      nextCont = end < totalH;
    }
    pages.push({ y: y, h: Math.max(1, end - y), cont: cont });
    if (gutter > y + 8) { y = end; cont = false; }
    else { y = Math.max(y + 1, end - Math.round(pageH * 0.08)); cont = nextCont; }
    if (pages.length > 240) break;
  }
  if (pages.length > 1) {
    var last = pages[pages.length - 1];
    if (last.h < pageH * 0.35) {
      var prev = pages[pages.length - 2];
      prev.h = (last.y + last.h) - prev.y;
      pages.pop();
    }
  }
  self.postMessage({ type: 'sliced', pages: pages, width: pageW, height: totalH, partial: totalH });
  // Transfer the stitched bitmap so the reader can crop pages without redrawing the strip twice.
  var out = canvas.transferToImageBitmap();
  self.postMessage({ type: 'strip', bitmap: out }, [out]);
};
