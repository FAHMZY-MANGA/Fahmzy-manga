import re
from pathlib import Path

root = Path("/sdcard/Download/FAHMZY_MANGA_WEB")
css_path = root / "web" / "fahmzy.css"
js_path = root / "web" / "fahmzy.js"
html_path = root / "web" / "index.html"

css = css_path.read_text(encoding="utf-8")

row_css = """
/* === FAHMZY LEFT COVER LIST CARD (LOCAL STYLE) === */
.fz-row-list{
  display:flex;
  flex-direction:column;
  gap:10px;
  padding:0 14px 16px;
}
.fz-row-card{
  display:flex;
  gap:12px;
  align-items:flex-start;
  background:var(--card);
  border:1px solid rgba(100,216,203,.24);
  border-radius:var(--w1);
  padding:10px;
  transition:transform .18s var(--spring), border-color .18s var(--spring);
}
.fz-row-card:active{
  transform:scale(.99);
  border-color:var(--ac);
}
.fz-row-thumb-wrap{
  position:relative;
  width:78px;
  height:110px;
  flex-shrink:0;
  border-radius:9px;
  overflow:hidden;
  background:var(--card-2);
  border:1px solid rgba(255,255,255,.08);
}
.fz-row-thumb{
  width:100%;
  height:100%;
  object-fit:cover;
  display:block;
}
.fz-row-body{
  flex:1;
  min-width:0;
  display:flex;
  flex-direction:column;
  gap:4px;
}
.fz-row-title{
  font-size:17px;
  font-weight:700;
  font-style:italic;
  color:var(--ink);
  line-height:1.25;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.fz-row-ch{
  font-size:13.5px;
  font-style:italic;
  font-weight:700;
  color:var(--ac);
}
.fz-row-desc{
  font-size:13px;
  line-height:1.38;
  color:var(--mute);
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
}
"""

if "/* === FAHMZY LEFT COVER LIST CARD (LOCAL STYLE) === */" not in css:
    css = css.rstrip() + "\n" + row_css
    css_path.write_text(css, encoding="utf-8")

js = js_path.read_text(encoding="utf-8")
js = re.sub(r"\n?/\* === FAHMZY LEFT COVER CARDS ENGINE === \*/[\s\S]*?\n\}\)\(\);\n?", "\n", js)

left_card_js = """
/* === FAHMZY LEFT COVER CARDS ENGINE === */
(function(){
  if (window.__FZ_LEFT_CARDS__) return;
  window.__FZ_LEFT_CARDS__ = true;

  function getSeries(){
    if (typeof S !== 'undefined' && Array.isArray(S.series)) return S.series;
    if (window.S && Array.isArray(window.S.series)) return window.S.series;
    return [];
  }

  function getNav(){
    if (typeof S !== 'undefined' && S.nav) return S.nav;
    if (window.S && window.S.nav) return window.S.nav;
    return '';
  }

  function esc(v){
    return String(v || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function pickCover(s){
    return (s && (s.cover || s.thumb || s.thumbnail || s.image || s.poster || s.img)) || '';
  }

  function pickTitle(s){
    return (s && (s.title || s.name || s.folder || s.slug)) || 'Judul Komik';
  }

  function pickChInfo(s){
    var total = 0;
    if (Array.isArray(s && s.chapters)) total = s.chapters.length;
    if (!total && s) {
      total = parseInt(s.chapters_count || s.chapter_count || s.total_ch || s.total_chapters || s.jumlah_chapter || 0, 10) || 0;
    }
    var latest = (s && (s.latest_chapter || s.last_chapter || s.ch || s.chapter)) || '';
    if (!latest && total > 0) latest = 'Chapter ' + total;
    if (!latest) latest = 'Chapter 1';
    if (total > 0) return latest + ' · ' + total + ' cp';
    return latest;
  }

  function pickDesc(s){
    var d = (s && (s.description || s.desc || s.sinopsis || s.synopsis || s.summary)) || '';
    if (d && String(d).trim()) return String(d).trim();
    var t = pickTitle(s);
    return 'Ikuti kisah ' + t + ' dengan pembaruan chapter langsung dari katalog FAHMZY.';
  }

  function pickOrigin(s){
    var raw = String((s && (s.country || s.lang || s.type || s.format || s.origin)) || '').toUpperCase();
    if (raw.indexOf('CN') !== -1 || raw.indexOf('MANHUA') !== -1) return 'CN';
    if (raw.indexOf('KR') !== -1 || raw.indexOf('MANHWA') !== -1) return 'KR';
    if (raw.indexOf('JP') !== -1 || raw.indexOf('MANGA') !== -1) return 'JP';
    return '';
  }

  function renderLeftCards(){
    var nav = getNav();
    var txt = (document.body.innerText || '');
    var isKomik = (nav === 'komik') || /daftar komik/i.test(txt.slice(0, 700));
    if (!isKomik) {
      var old = document.getElementById('fzLeftCoverList');
      if (old) old.remove();
      return;
    }
    if (document.getElementById('fzLeftCoverList')) return;

    var list = getSeries();
    if (!list.length) return;

    var container = document.createElement('div');
    container.id = 'fzLeftCoverList';
    container.className = 'fz-row-list';

    container.innerHTML = list.map(function(s, idx){
      var cov = pickCover(s);
      var title = pickTitle(s);
      var chStr = pickChInfo(s);
      var desc = pickDesc(s);
      var orig = pickOrigin(s);
      return '<div class="fz-row-card" data-idx="' + idx + '">'
        + '  <div class="fz-row-thumb-wrap">'
        + (cov ? '<img class="fz-row-thumb" src="' + esc(cov) + '" alt="' + esc(title) + '">' : '<div class="fz-row-thumb"></div>')
        + (orig ? '<span class="badge-lang">' + orig + '</span>' : '')
        + '  </div>'
        + '  <div class="fz-row-body">'
        + '    <div class="fz-row-title">' + (idx + 1) + '. ' + esc(title) + '</div>'
        + '    <div class="fz-row-ch">' + esc(chStr) + '</div>'
        + '    <div class="fz-row-desc">' + esc(desc) + '</div>'
        + '  </div>'
        + '</div>';
    }).join('');

    var grid = document.querySelector('.grid, .cards, .komik-grid, [class*="grid"]');
    if (grid && grid.parentNode) {
      grid.parentNode.insertBefore(container, grid);
      grid.style.display = 'none';
    } else {
      var anchor = document.getElementById('fzNativeKomikBar') || document.querySelector('main, #app, .wrap') || document.body;
      anchor.appendChild(container);
    }

    container.querySelectorAll('.fz-row-card').forEach(function(cardEl){
      cardEl.onclick = function(){
        var idx = parseInt(cardEl.getAttribute('data-idx'), 10);
        var item = list[idx];
        if (!item) return;
        if (typeof openSeries === 'function') {
          try { openSeries(item); return; } catch(e){}
        }
        if (typeof openDetail === 'function') {
          try { openDetail(item); return; } catch(e){}
        }
        if (window.S && typeof window.S.openSeries === 'function') {
          try { window.S.openSeries(item); } catch(e){}
        }
      };
    });
  }

  setInterval(renderLeftCards, 500);
})();
"""

js = js.rstrip() + "\n" + left_card_js
js_path.write_text(js, encoding="utf-8")

if html_path.exists():
    h = html_path.read_text(encoding="utf-8")
    h = re.sub(r"\?v=akun\d+", "?v=akun36", h)
    html_path.write_text(h, encoding="utf-8")

print("[OK] Kartu gambar-di-kiri (nama, chapter, jumlah cp, deskripsi) diterapkan ke file lokal.")
