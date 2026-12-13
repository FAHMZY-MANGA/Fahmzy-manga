import re
from pathlib import Path

root = Path("/sdcard/Download/FAHMZY_MANGA_WEB")
css_path = root / "web" / "fahmzy.css"
js_path = root / "web" / "fahmzy.js"
html_path = root / "web" / "index.html"

css = css_path.read_text(encoding="utf-8")

style_patch = """
/* === FAHMZY SIGNATURE STYLE OVERRIDES (LOCAL) === */
:root{
  --ac:#5ce6d0;
  --ac-d:#071b18;
}

.brand-txt b,
.section-title,
.page-head,
h1, h2, h3,
.btn,
.tab,
.pill{
  font-style:italic;
}

.card,
.panel,
.box{
  border-radius:var(--w1);
  border:1px solid rgba(255,255,255,.08);
  background:var(--card);
}

.tab.on,
.pill.on,
.btn-ac{
  background:var(--ac);
  color:var(--ac-d);
  border-color:var(--ac);
  font-weight:700;
}

.badge-lang,
.flag-badge,
.origin-badge{
  position:absolute;
  right:6px;
  bottom:6px;
  background:rgba(10,12,15,.88);
  color:var(--ink);
  border:1px solid rgba(255,255,255,.16);
  border-radius:6px;
  padding:1px 6px;
  font-size:11px;
  font-weight:700;
  letter-spacing:.4px;
}

.aura-bar{
  width:100%;
  height:8px;
  border-radius:999px;
  background:rgba(255,255,255,.1);
  overflow:hidden;
}

.aura-bar > i{
  display:block;
  height:100%;
  background:var(--ac);
  border-radius:999px;
}
"""

if "/* === FAHMZY SIGNATURE STYLE OVERRIDES (LOCAL) === */" not in css:
    css = css.rstrip() + "\n" + style_patch
    css_path.write_text(css, encoding="utf-8")

js = js_path.read_text(encoding="utf-8")

# Tambahkan helper badge negara/format pada kartu komik jika belum ada
if "function fahmzyOriginBadge(" not in js:
    badge_helper = """
  function fahmzyOriginBadge(s){
    var raw = String((s && (s.country || s.lang || s.type || s.format || s.origin)) || '').toUpperCase();
    if(raw.indexOf('CN') !== -1 || raw.indexOf('MANHUA') !== -1) return '<span class="badge-lang">CN</span>';
    if(raw.indexOf('KR') !== -1 || raw.indexOf('MANHWA') !== -1) return '<span class="badge-lang">KR</span>';
    if(raw.indexOf('JP') !== -1 || raw.indexOf('MANGA') !== -1) return '<span class="badge-lang">JP</span>';
    return '';
  }
"""
    js = js.replace("function card(s, i) {", badge_helper + "\nfunction card(s, i) {", 1)

js_path.write_text(js, encoding="utf-8")

if html_path.exists():
    h = html_path.read_text(encoding="utf-8")
    h = re.sub(r"\?v=akun\d+", "?v=akun33", h)
    html_path.write_text(h, encoding="utf-8")

print("[OK] Style & helper lokal diterapkan ke web/fahmzy.css dan web/fahmzy.js (tanpa menyentuh GitHub).")
