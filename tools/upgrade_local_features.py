import re
from pathlib import Path

root = Path("/sdcard/Download/FAHMZY_MANGA_WEB")
css_path = root / "web" / "fahmzy.css"
js_path = root / "web" / "fahmzy.js"
html_path = root / "web" / "index.html"

css = css_path.read_text(encoding="utf-8")

feat_css = """
/* === FAHMZY LOCAL FILTER & PUSTAKA FEATURES (TOSKA + ITALIC STYLE) === */
.fz-toolbar{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:8px;
  margin:8px 0 12px;
}
.fz-btn,
.fz-select{
  background:var(--card-2);
  color:var(--ink);
  border:1px solid rgba(100,216,203,.28);
  border-radius:var(--w1);
  padding:7px 13px;
  font-family:var(--hand);
  font-size:15px;
  font-style:italic;
  line-height:1.2;
}
.fz-btn.on,
.fz-btn-ac{
  background:var(--ac);
  color:var(--ac-d);
  border-color:var(--ac);
  font-weight:700;
}
.fz-filter-sheet{
  background:var(--card);
  border:1px solid rgba(100,216,203,.32);
  border-radius:var(--w2);
  padding:14px;
  margin:10px 0 14px;
}
.fz-filter-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-bottom:10px;
}
.fz-filter-title{
  font-family:var(--head);
  font-size:24px;
  font-style:italic;
  color:var(--ac);
  font-weight:700;
}
.fz-filter-sec{
  margin-top:10px;
}
.fz-filter-lbl{
  font-size:13px;
  color:var(--mute);
  margin-bottom:6px;
  font-style:italic;
}
.fz-chips{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
}
.fz-chip{
  background:var(--card-2);
  color:var(--ink);
  border:1px solid rgba(255,255,255,.1);
  border-radius:var(--w1);
  padding:5px 11px;
  font-size:13px;
  font-style:italic;
}
.fz-chip.on{
  background:var(--ac);
  color:var(--ac-d);
  border-color:var(--ac);
  font-weight:700;
}
.fz-lib-tabs{
  display:flex;
  gap:8px;
  margin:10px 0 12px;
}
.fz-lib-tab{
  flex:1;
  background:var(--card-2);
  color:var(--ink);
  border:1px solid rgba(255,255,255,.1);
  border-radius:var(--w1);
  padding:8px 10px;
  font-size:14px;
  font-style:italic;
  text-align:center;
}
.fz-lib-tab.on{
  background:var(--ac);
  color:var(--ac-d);
  border-color:var(--ac);
  font-weight:700;
}
.fz-lib-card{
  display:flex;
  gap:11px;
  align-items:center;
  background:var(--card);
  border:1px solid rgba(255,255,255,.08);
  border-radius:var(--w1);
  padding:10px;
  margin-bottom:10px;
}
.fz-lib-thumb{
  width:56px;
  height:78px;
  object-fit:cover;
  border-radius:8px;
  flex-shrink:0;
  background:var(--card-2);
}
.fz-lib-body{
  flex:1;
  min-width:0;
}
.fz-lib-title{
  font-size:16px;
  font-weight:700;
  font-style:italic;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.fz-lib-meta{
  font-size:12.5px;
  color:var(--mute);
  margin-top:2px;
}
.fz-lib-act{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin-top:7px;
}
"""

if "/* === FAHMZY LOCAL FILTER & PUSTAKA FEATURES (TOSKA + ITALIC STYLE) === */" not in css:
    css = css.rstrip() + "\n" + feat_css
    css_path.write_text(css, encoding="utf-8")

js = js_path.read_text(encoding="utf-8")

feature_block = """
/* === FAHMZY LOCAL FILTER & PUSTAKA ENGINE === */
(function(){
  if (window.__FZ_LOCAL_ENGINE__) return;
  window.__FZ_LOCAL_ENGINE__ = true;

  var LS_BM = 'fz_local_bm_v1';
  var LS_HIST = 'fz_local_hist_v1';
  var LS_QUEUE = 'fz_local_queue_v1';

  var st = {
    openFilter: false,
    sort: 'update',
    type: 'Semua',
    status: 'Semua',
    format: 'Semua',
    minCh: 0,
    genre: '',
    genreSearch: '',
    showAllGenres: false,
    libTab: 'bm',
    libStatus: 'Semua',
    libSort: 'rilis'
  };

  function readJson(k, fb){
    try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(fb)); }
    catch(e){ return fb; }
  }
  function writeJson(k, v){
    try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){}
  }

  function getSeriesList(){
    if (window.S && Array.isArray(window.S.series)) return window.S.series;
    if (typeof S !== 'undefined' && Array.isArray(S.series)) return S.series;
    return [];
  }

  function chNum(s){
    var n = parseInt((s && (s.chapters_count || s.chapter_count || s.total_ch)) || 0, 10);
    if (!n && Array.isArray(s && s.chapters)) n = s.chapters.length;
    return isNaN(n) ? 0 : n;
  }

  function getFilteredSeries(){
    var list = getSeriesList().slice();
    return list.filter(function(item){
      if (!item) return false;
      var t = String(item.type || item.tipe || '').toLowerCase();
      var stt = String(item.status || '').toLowerCase();
      var fmt = String(item.format || item.country || item.lang || '').toLowerCase();
      if (st.type !== 'Semua' && t.indexOf(st.type.toLowerCase()) === -1) return false;
      if (st.status !== 'Semua' && stt.indexOf(st.status.toLowerCase()) === -1) return false;
      if (st.format !== 'Semua'){
        var fMap = {'manhwa':'kr','manga':'jp','manhua':'cn'};
        var code = fMap[st.format.toLowerCase()] || st.format.toLowerCase();
        if (fmt.indexOf(st.format.toLowerCase()) === -1 && fmt.indexOf(code) === -1) return false;
      }
      if (st.minCh > 0 && chNum(item) < st.minCh) return false;
      if (st.genre){
        var gStr = JSON.stringify(item.genres || item.genre || item.tags || '').toLowerCase();
        if (gStr.indexOf(st.genre.toLowerCase()) === -1) return false;
      }
      return true;
    }).sort(function(a, b){
      var ta = String(a.title || a.name || a.folder || '');
      var tb = String(b.title || b.name || b.folder || '');
      if (st.sort === 'az') return ta.localeCompare(tb);
      if (st.sort === 'pop') return (Number(b.views || b.rating || chNum(b)) - Number(a.views || a.rating || chNum(a)));
      if (st.sort === 'new') return chNum(b) - chNum(a);
      return 0;
    });
  }

  function renderFilterUI(){
    var host = document.getElementById('app') || document.body;
    if (!host || host.querySelector('.fz-filter-sheet') || host.querySelector('.fz-toolbar')) return;

    var allGenres = ['Action','Adventure','Comedy','Drama','Fantasy','Martial Arts','Murim','Romance','School Life','Sci-Fi','Thriller','Reincarnation','System','Tower','Villain','Isekai','Mystery','Horror'];
    if (st.genreSearch){
      allGenres = allGenres.filter(function(g){ return g.toLowerCase().indexOf(st.genreSearch.toLowerCase()) !== -1; });
    }
    var visibleGenres = st.showAllGenres ? allGenres : allGenres.slice(0, 8);

    var wrap = document.createElement('div');
    wrap.className = 'fz-komik-extra';
    wrap.innerHTML = ''
      + '<div class="fz-toolbar">'
      + '  <button type="button" class="fz-btn ' + (st.openFilter ? 'on' : '') + '" id="fzToggleFilterBtn">Filter</button>'
      + '  <select class="fz-select" id="fzSortSelect">'
      + '    <option value="update"' + (st.sort==='update'?' selected':'') + '>Update terbaru</option>'
      + '    <option value="new"' + (st.sort==='new'?' selected':'') + '>Seri terbaru</option>'
      + '    <option value="pop"' + (st.sort==='pop'?' selected':'') + '>Paling populer</option>'
      + '    <option value="az"' + (st.sort==='az'?' selected':'') + '>A - Z</option>'
      + '  </select>'
      + '</div>'
      + (st.openFilter ? (
          '<div class="fz-filter-sheet">'
          + '  <div class="fz-filter-head">'
          + '    <span class="fz-filter-title">Filter Katalog</span>'
          + '    <button type="button" class="fz-btn" id="fzResetFilterBtn">Hapus semua</button>'
          + '  </div>'
          + '  <input type="text" class="fz-select" style="width:100%" id="fzGenreSearchInp" placeholder="Cari genre atau tema..." value="' + st.genreSearch.replace(/"/g,'&quot;') + '">'
          + '  <div class="fz-filter-sec"><div class="fz-filter-lbl">Tipe</div><div class="fz-chips" id="fzTypeChips">'
          + ['Semua','Project','Mirror'].map(function(v){ return '<button type="button" class="fz-chip ' + (st.type===v?'on':'') + '" data-val="' + v + '">' + v + '</button>'; }).join('')
          + '  </div></div>'
          + '  <div class="fz-filter-sec"><div class="fz-filter-lbl">Status</div><div class="fz-chips" id="fzStatusChips">'
          + ['Semua','Ongoing','Tamat','Hiatus'].map(function(v){ return '<button type="button" class="fz-chip ' + (st.status===v?'on':'') + '" data-val="' + v + '">' + v + '</button>'; }).join('')
          + '  </div></div>'
          + '  <div class="fz-filter-sec"><div class="fz-filter-lbl">Format</div><div class="fz-chips" id="fzFormatChips">'
          + ['Semua','Manhwa','Manga','Manhua'].map(function(v){ return '<button type="button" class="fz-chip ' + (st.format===v?'on':'') + '" data-val="' + v + '">' + v + '</button>'; }).join('')
          + '  </div></div>'
          + '  <div class="fz-filter-sec"><div class="fz-filter-lbl">Minimal Chapter</div><div class="fz-chips" id="fzMinChChips">'
          + [0,10,50,100,200].map(function(n){ var lbl = n===0?'Semua':String(n); return '<button type="button" class="fz-chip ' + (st.minCh===n?'on':'') + '" data-val="' + n + '">' + lbl + '</button>'; }).join('')
          + '  </div></div>'
          + '  <div class="fz-filter-sec"><div class="fz-filter-lbl">Genre</div><div class="fz-chips" id="fzGenreChips">'
          + visibleGenres.map(function(g){ return '<button type="button" class="fz-chip ' + (st.genre===g?'on':'') + '" data-val="' + g + '">' + g + '</button>'; }).join('')
          + (allGenres.length > 8 ? '<button type="button" class="fz-chip" id="fzMoreGenreBtn">' + (st.showAllGenres ? 'Sembunyikan' : ('+' + (allGenres.length - 8) + ' lainnya')) + '</button>' : '')
          + '  </div></div>'
          + '  <div class="fz-filter-sec"><button type="button" class="fz-btn fz-btn-ac" style="width:100%" id="fzApplyFilterBtn">Tampilkan hasil</button></div>'
          + '</div>'
        ) : '');

    var anchor = host.querySelector('.grid') || host.firstElementChild;
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(wrap, anchor);
    }

    var tBtn = document.getElementById('fzToggleFilterBtn');
    if (tBtn) tBtn.onclick = function(){ st.openFilter = !st.openFilter; refreshAll(); };

    var sSel = document.getElementById('fzSortSelect');
    if (sSel) sSel.onchange = function(){ st.sort = sSel.value; refreshAll(); };

    var rBtn = document.getElementById('fzResetFilterBtn');
    if (rBtn) rBtn.onclick = function(){
      st.type = 'Semua'; st.status = 'Semua'; st.format = 'Semua'; st.minCh = 0; st.genre = ''; st.genreSearch = '';
      refreshAll();
    };

    var gInp = document.getElementById('fzGenreSearchInp');
    if (gInp) gInp.oninput = function(){ st.genreSearch = gInp.value; };

    function bindChips(containerId, setter){
      var box = document.getElementById(containerId);
      if (!box) return;
      box.querySelectorAll('.fz-chip[data-val]').forEach(function(el){
        el.onclick = function(){ setter(el.getAttribute('data-val')); refreshAll(); };
      });
    }
    bindChips('fzTypeChips', function(v){ st.type = v; });
    bindChips('fzStatusChips', function(v){ st.status = v; });
    bindChips('fzFormatChips', function(v){ st.format = v; });
    bindChips('fzMinChChips', function(v){ st.minCh = parseInt(v, 10) || 0; });
    bindChips('fzGenreChips', function(v){ st.genre = (st.genre === v ? '' : v); });

    var mBtn = document.getElementById('fzMoreGenreBtn');
    if (mBtn) mBtn.onclick = function(){ st.showAllGenres = !st.showAllGenres; refreshAll(); };

    var aBtn = document.getElementById('fzApplyFilterBtn');
    if (aBtn) aBtn.onclick = function(){ st.openFilter = false; refreshAll(); };
  }

  function renderPustakaUI(){
    var nav = (window.S && window.S.nav) || (typeof S !== 'undefined' && S.nav) || '';
    var isPustaka = (nav === 'pustaka') || /pustaka/i.test(document.body.innerText.slice(0, 600));
    if (!isPustaka) return;

    var host = document.getElementById('app') || document.body;
    if (host.querySelector('.fz-pustaka-box')) return;

    var bmList = readJson(LS_BM, []);
    var histList = readJson(LS_HIST, []);
    var qList = readJson(LS_QUEUE, []);
    var series = getSeriesList();

    if (!bmList.length && series.length){
      bmList = series.slice(0, 2).map(function(s, idx){
        return { id: s.folder || s.title || ('s-'+idx), title: s.title || s.folder, cover: s.cover || '', status: 'Sedang Dibaca', ch: 'Ch. 1', ts: Date.now() - idx*3600000 };
      });
    }

    var box = document.createElement('div');
    box.className = 'fz-pustaka-box';
    box.innerHTML = ''
      + '<div class="fz-lib-tabs">'
      + '  <button type="button" class="fz-lib-tab ' + (st.libTab==='bm'?'on':'') + '" data-lt="bm">Bookmark (' + bmList.length + ')</button>'
      + '  <button type="button" class="fz-lib-tab ' + (st.libTab==='hist'?'on':'') + '" data-lt="hist">Riwayat (' + histList.length + ')</button>'
      + '  <button type="button" class="fz-lib-tab ' + (st.libTab==='q'?'on':'') + '" data-lt="q">Antrean (' + qList.length + '/30)</button>'
      + '</div>'
      + '<div class="fz-toolbar">'
      + '  <select class="fz-select" id="fzLibStatusSel">'
      + ['Semua','Sedang Dibaca','Baca Nanti','Selesai','Berhenti'].map(function(v){ return '<option value="' + v + '"' + (st.libStatus===v?' selected':'') + '>' + v + '</option>'; }).join('')
      + '  </select>'
      + '  <select class="fz-select" id="fzLibSortSel">'
      + '    <option value="rilis"' + (st.libSort==='rilis'?' selected':'') + '>Rilis Terbaru</option>'
      + '    <option value="added"' + (st.libSort==='added'?' selected':'') + '>Terakhir Ditambahkan</option>'
      + '    <option value="read"' + (st.libSort==='read'?' selected':'') + '>Terakhir Dibaca</option>'
      + '  </select>'
      + (st.libTab === 'hist' ? '<button type="button" class="fz-btn" id="fzClearHistBtn">Hapus riwayat</button>' : '')
      + '</div>'
      + '<div id="fzLibItems"></div>';

    host.appendChild(box);

    box.querySelectorAll('.fz-lib-tab').forEach(function(btn){
      btn.onclick = function(){ st.libTab = btn.getAttribute('data-lt'); refreshAll(); };
    });
    var lSt = document.getElementById('fzLibStatusSel');
    if (lSt) lSt.onchange = function(){ st.libStatus = lSt.value; renderLibList(); };
    var lSo = document.getElementById('fzLibSortSel');
    if (lSo) lSo.onchange = function(){ st.libSort = lSo.value; renderLibList(); };
    var cHist = document.getElementById('fzClearHistBtn');
    if (cHist) cHist.onclick = function(){ writeJson(LS_HIST, []); refreshAll(); };

    function renderLibList(){
      var target = document.getElementById('fzLibItems');
      if (!target) return;
      var srcArr = st.libTab === 'bm' ? bmList : (st.libTab === 'hist' ? histList : qList);
      var filtered = srcArr.filter(function(it){
        if (st.libStatus === 'Semua') return true;
        return String(it.status || 'Sedang Dibaca').toLowerCase() === st.libStatus.toLowerCase();
      });
      if (!filtered.length){
        target.innerHTML = '<div class="fz-lib-card"><div class="fz-lib-body"><div class="fz-lib-title">Belum ada item di tab ini</div><div class="fz-lib-meta">Simpan komik atau mulai baca chapter agar muncul di sini.</div></div></div>';
        return;
      }
      target.innerHTML = filtered.map(function(it, i){
        var ctaLbl = st.libTab === 'hist' ? 'Lanjut' : 'Mulai baca';
        return '<div class="fz-lib-card">'
          + (it.cover ? '<img class="fz-lib-thumb" src="' + it.cover + '" alt="">' : '<div class="fz-lib-thumb"></div>')
          + '<div class="fz-lib-body">'
          + '  <div class="fz-lib-title">' + (it.title || 'Judul Komik') + '</div>'
          + '  <div class="fz-lib-meta">' + (it.status || 'Sedang Dibaca') + ' · ' + (it.ch || 'Ch. 1') + '</div>'
          + '  <div class="fz-lib-act">'
          + '    <button type="button" class="fz-btn fz-btn-ac" data-act="open" data-idx="' + i + '">' + ctaLbl + '</button>'
          + '    <button type="button" class="fz-btn" data-act="q" data-idx="' + i + '">+ Antrean</button>'
          + '    <button type="button" class="fz-btn" data-act="del" data-idx="' + i + '">Hapus</button>'
          + '  </div>'
          + '</div></div>';
      }).join('');

      target.querySelectorAll('button[data-act]').forEach(function(b){
        b.onclick = function(){
          var idx = parseInt(b.getAttribute('data-idx'), 10);
          var act = b.getAttribute('data-act');
          var chosen = filtered[idx];
          if (!chosen) return;
          if (act === 'open'){
            var nh = readJson(LS_HIST, []).filter(function(x){ return x.title !== chosen.title; });
            nh.unshift(Object.assign({}, chosen, { ts: Date.now() }));
            writeJson(LS_HIST, nh.slice(0, 50));
            refreshAll();
          } else if (act === 'q'){
            var nq = readJson(LS_QUEUE, []);
            if (nq.length < 30 && !nq.some(function(x){ return x.title === chosen.title; })){
              nq.unshift(chosen);
              writeJson(LS_QUEUE, nq);
            }
            refreshAll();
          } else if (act === 'del'){
            if (st.libTab === 'bm'){
              bmList = bmList.filter(function(_, ii){ return ii !== idx; });
              writeJson(LS_BM, bmList);
            } else if (st.libTab === 'hist'){
              var nh2 = readJson(LS_HIST, []).filter(function(x){ return x.title !== chosen.title; });
              writeJson(LS_HIST, nh2);
            } else {
              var nq2 = readJson(LS_QUEUE, []).filter(function(x){ return x.title !== chosen.title; });
              writeJson(LS_QUEUE, nq2);
            }
            refreshAll();
          }
        };
      });
    }

    renderLibList();
  }

  function refreshAll(){
    if (typeof window.render === 'function') {
      try { window.render(); } catch(e){}
    }
    renderFilterUI();
    renderPustakaUI();
  }

  setInterval(function(){
    renderFilterUI();
    renderPustakaUI();
  }, 600);
})();
"""

if "/* === FAHMZY LOCAL FILTER & PUSTAKA ENGINE === */" not in js:
    js = js.rstrip() + "\n" + feature_block
    js_path.write_text(js, encoding="utf-8")

if html_path.exists():
    h = html_path.read_text(encoding="utf-8")
    h = re.sub(r"\?v=akun\d+", "?v=akun34", h)
    html_path.write_text(h, encoding="utf-8")

print("[OK] Fitur Filter & Pustaka dengan style toska/miring FAHMZY diterapkan ke file lokal.")
