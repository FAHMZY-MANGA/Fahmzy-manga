import os
import re
import subprocess

PATCH_PATH = "/storage/emulated/0/Download/push/perbaikan-d fahmzy.patch"

def apply_git_patch():
    if not os.path.exists(PATCH_PATH):
        print(f"[!] File patch tidak ditemukan di: {PATCH_PATH}")
        return
    check = subprocess.run(
        ["git", "apply", "--check", PATCH_PATH],
        capture_output=True, text=True
    )
    if check.returncode == 0:
        subprocess.run(["git", "apply", PATCH_PATH], check=True)
        print("[+] Berhasil menerapkan perbaikan-d fahmzy.patch")
    else:
        print("[*] Patch dilewati (sudah terpasang sebelumnya atau sebagian konflik, lanjut patch otomatis Python)")

def patch_fahmzy_js(filepath):
    if not os.path.exists(filepath):
        return
    with open(filepath, "r", encoding="utf-8") as f:
        code = f.read()

    orig = code

    # 1. Pastikan fallback setTimeout 1800ms tidak memotong buku sebelum 30 detik
    code = re.sub(
        r'setTimeout\s*\(\s*function\s*\(\s*\)\s*\{\s*(?:window\.)?fzHideLoading\s*\(\s*\)\s*;?\s*\}\s*,\s*1800\s*\)',
        'setTimeout(function(){ window.fzHideLoading && window.fzHideLoading(); }, 30000)',
        code
    )

    # 2. Optimasi __fzThumb ke w=240 & q=65 agar cover ringan dan cepat tampil
    code = re.sub(
        r'(\&\s*w\s*=\s*"\s*\+\s*\(\s*w\s*\|\|\s*)320(\s*\)\s*\+\s*"\&output=webp\&q=)72',
        r'\g<1>240\g<2>65',
        code
    )

    # 3. Buat progress buku mulus 90% -> 99% saat merender halaman
    old_tick = (
        '      if (s === 0) {\n'
        '        sh.classList.remove("closed");\n'
        '        set(14, "Membuka sampul...");\n'
        '      } else if (s <= n) {\n'
        '        pg[s].classList.add("on");\n'
        '        cam.style.setProperty("--z", (.85 + .3 * s / n).toFixed(2));\n'
        '        set(Math.min(90, Math.round(14 + (s / n) * 76)), "Membuka halaman " + s + "/" + n);\n'
        '      } else {\n'
        '        set(90, "Merender halaman...");\n'
        '      }'
    )
    new_tick = (
        '      if (typeof window.__fzRenderPct !== "number") window.__fzRenderPct = 90;\n'
        '      if (s === 0) {\n'
        '        window.__fzRenderPct = 90;\n'
        '        sh.classList.remove("closed");\n'
        '        set(14, "Membuka sampul...");\n'
        '      } else if (s <= n) {\n'
        '        pg[s].classList.add("on");\n'
        '        cam.style.setProperty("--z", (.85 + .3 * s / n).toFixed(2));\n'
        '        set(Math.min(90, Math.round(14 + (s / n) * 76)), "Membuka halaman " + s + "/" + n);\n'
        '      } else {\n'
        '        if (window.__fzRenderPct < 99) window.__fzRenderPct += 1;\n'
        '        set(window.__fzRenderPct, "Merender halaman...");\n'
        '      }'
    )
    if old_tick in code:
        code = code.replace(old_tick, new_tick, 1)

    # 4. Selesaikan progress ke 100% tepat sebelum fzHideLoading() menutup buku
    old_poll = (
        '        if (isHomeFullyRendered()) {\n'
        '          if (!readyAt) readyAt = Date.now();\n'
        '          else if (Date.now() - readyAt > 450) window.fzHideLoading();\n'
        '        } else {\n'
        '          readyAt = 0;\n'
        '        }'
    )
    new_poll = (
        '        if (isHomeFullyRendered()) {\n'
        '          if (!readyAt) {\n'
        '            readyAt = Date.now();\n'
        '            set(99, "Menampilkan komik...");\n'
        '          } else if (Date.now() - readyAt > 350) {\n'
        '            set(100, "Selesai!");\n'
        '            setTimeout(function () { window.fzHideLoading(); }, 180);\n'
        '          }\n'
        '        } else {\n'
        '          readyAt = 0;\n'
        '          if (typeof window.__fzRenderPct !== "number") window.__fzRenderPct = 90;\n'
        '          if (window.__fzRenderPct < 99) window.__fzRenderPct += 1;\n'
        '          set(window.__fzRenderPct, "Merender halaman...");\n'
        '        }'
    )
    if old_poll in code:
        code = code.replace(old_poll, new_poll, 1)

    # 5. Percepat load cover awal (hapus onerror ganda & dukung eager fetchpriority)
    code = code.replace(
        'loading="lazy" decoding="async" onerror="this.style.display=\'none\'"',
        'loading="lazy" decoding="async"'
    )

    if code != orig:
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(code)
        print(f"[+] Berhasil update {filepath}")
    else:
        print(f"[*] Tidak ada perubahan tambahan di {filepath}")

def bump_cache_buster(html_path):
    if not os.path.exists(html_path):
        return
    with open(html_path, "r", encoding="utf-8") as f:
        html = f.read()
    new_html = re.sub(r'\?v=gh\d+', '?v=gh138', html)
    if new_html != html:
        with open(html_path, "w", encoding="utf-8") as f:
            f.write(new_html)
        print(f"[+] Cache buster diperbarui ke ?v=gh138 di {html_path}")

if __name__ == "__main__":
    apply_git_patch()
    for js_file in ["web/fahmzy.js", "public/fahmzy.js"]:
        patch_fahmzy_js(js_file)
    for html_file in ["web/index.html", "web/404.html", "public/index.html"]:
        bump_cache_buster(html_file)
    print("\n[SELESAI] Sekarang jalankan: git add . && git commit -m 'fix loader 90-100 & cover' && git push")
