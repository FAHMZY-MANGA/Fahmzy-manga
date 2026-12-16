from pathlib import Path
import subprocess
import sys

FILES = {
    ".github/workflows/build-apk.yml": r'''name: Build & Release FAHMZY APK

on:
  push:
    branches: [ main ]
    paths:
      - 'public/**'
      - 'web/**'
      - 'apk-base/**'
      - '.github/workflows/build-apk.yml'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Java 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Gradle 8.10
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10'

      - name: Preserve original logo from base APK
        run: |
          python3 - << 'PY'
          import zipfile
          from pathlib import Path

          base_apk = Path("apk-base/fahmzy_base_with_logo.apk")
          res_nodpi = Path("apk-base/app/src/main/res/drawable-nodpi")
          fallback_xml = Path("apk-base/app/src/main/res/drawable/ic_app_icon.xml")

          if base_apk.exists():
              with zipfile.ZipFile(base_apk, "r") as z:
                  candidates = [
                      n for n in z.namelist()
                      if ("ic_launcher" in n) and (n.endswith(".png") or n.endswith(".webp"))
                      and "round" not in n and "background" not in n
                  ]
                  order = ["xxxhdpi", "xxhdpi", "xhdpi", "hdpi", "mdpi"]
                  def score(name):
                      s = 0 if "foreground" not in name else 10
                      for idx, d in enumerate(order):
                          if d in name:
                              return s + idx
                      return s + 9
                  candidates.sort(key=score)
                  for c in candidates:
                      data = z.read(c)
                      if data.startswith(b"\x89PNG"):
                          ext = "png"
                      elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
                          ext = "webp"
                      else:
                          continue
                      res_nodpi.mkdir(parents=True, exist_ok=True)
                      (res_nodpi / f"ic_app_icon.{ext}").write_bytes(data)
                      if fallback_xml.exists():
                          fallback_xml.unlink()
                      print(f"Logo asli diekstrak dari {c} -> ic_app_icon.{ext}")
                      break
          PY

      - name: Build Release APK
        working-directory: apk-base
        run: gradle assembleRelease --no-daemon

      - name: Sign APK with Android build-tools
        run: |
          BUILD_TOOLS=$(find "$ANDROID_HOME/build-tools" -maxdepth 1 -mindepth 1 | sort -V | tail -n 1)
          UNSIGNED="apk-base/app/build/outputs/apk/release/app-release-unsigned.apk"
          "$BUILD_TOOLS/zipalign" -v -p 4 "$UNSIGNED" fahmzy_aligned.apk
          keytool -genkey -v -keystore fahmzy.keystore -alias fahmzy \
            -keyalg RSA -keysize 2048 -validity 10000 \
            -storepass fahmzy123 -keypass fahmzy123 \
            -dname "CN=Fahmzy,O=Fahmzy,C=ID"
          "$BUILD_TOOLS/apksigner" sign --ks fahmzy.keystore \
            --ks-pass pass:fahmzy123 \
            --out FAHMZY-Manga-Latest.apk fahmzy_aligned.apk

      - name: Publish APK to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: v1.0-latest
          name: "FAHMZY Manga APK (Auto-Update)"
          body: "Build otomatis terbaru dengan engine Chrome-grade (tanpa ubah web), lengkap dengan logo asli, katalog komik, chat komunitas, dan login Google."
          files: FAHMZY-Manga-Latest.apk
          overwrite: true
''',

    "apk-base/settings.gradle.kts": r'''pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "FahmzyManga"
include(":app")
''',

    "apk-base/build.gradle.kts": r'''plugins {
    id("com.android.application") version "8.6.1" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
''',

    "apk-base/gradle.properties": r'''org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
''',

    "apk-base/app/build.gradle.kts": r'''plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.fahmzy.manga"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.fahmzy.manga"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
}
''',

    "apk-base/app/proguard-rules.pro": r'''# Keep rules for Fahmzy Manga
''',

    "apk-base/app/src/main/AndroidManifest.xml": r'''<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission
        android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="28" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@drawable/ic_app_icon"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.FahmzyManga"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|smallestScreenSize|uiMode"
            android:exported="true"
            android:launchMode="singleTask"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
''',

    "apk-base/app/src/main/res/drawable/ic_app_icon.xml": r'''<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#111827"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:fillColor="#00B894"
        android:pathData="M28,28h52c4.4,0 8,3.6 8,8v36c0,4.4 -3.6,8 -8,8H28c-4.4,0 -8,-3.6 -8,-8V36C20,31.6 23.6,28 28,28z" />
    <path
        android:fillColor="#111827"
        android:pathData="M34,38h24v6H34zM34,50h18v6H34zM34,62h12v6H34z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M64,38h10v30h-10z" />
</vector>
''',

    "apk-base/app/src/main/res/values/strings.xml": r'''<resources>
    <string name="app_name">Fahmzy Manga</string>
</resources>
''',

    "apk-base/app/src/main/res/values/themes.xml": r'''<resources>
    <style name="Theme.FahmzyManga" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:windowBackground">#0B0D12</item>
        <item name="android:statusBarColor">#0B0D12</item>
        <item name="android:navigationBarColor">#0B0D12</item>
    </style>
</resources>
''',

    "apk-base/app/src/main/java/com/fahmzy/manga/MainActivity.kt": r'''package com.fahmzy.manga

import android.annotation.SuppressLint
import android.app.Dialog
import android.app.DownloadManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.os.Message
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

class MainActivity : AppCompatActivity() {

    companion object {
        private const val START_URL = "https://fahmzy-manga.github.io/Fahmzy-manga/"
    }

    private lateinit var rootLayout: FrameLayout
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var errorView: LinearLayout

    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var lastBackPressTime = 0L

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = fileUploadCallback
        fileUploadCallback = null
        if (callback == null) return@registerForActivityResult

        val uris: Array<Uri>? = if (result.resultCode == RESULT_OK && result.data != null) {
            val data = result.data!!
            val clip = data.clipData
            if (clip != null) {
                Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
            } else {
                data.data?.let { arrayOf(it) }
            }
        } else {
            null
        }
        callback.onReceiveValue(uris)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        rootLayout = FrameLayout(this).apply {
            fitsSystemWindows = true
            setBackgroundColor(Color.parseColor("#0B0D12"))
        }

        swipeRefresh = SwipeRefreshLayout(this).apply {
            setColorSchemeColors(Color.parseColor("#00B894"))
            setProgressBackgroundColorSchemeColor(Color.parseColor("#161B22"))
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0B0D12"))
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            isVerticalScrollBarEnabled = true
            isHorizontalScrollBarEnabled = false
        }

        progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            visibility = View.GONE
            layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                resources.displayMetrics.density.times(3).toInt().coerceAtLeast(4),
                Gravity.TOP
            )
        }

        errorView = buildErrorView()

        swipeRefresh.addView(
            webView,
            ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )

        rootLayout.addView(swipeRefresh)
        rootLayout.addView(progressBar)
        rootLayout.addView(errorView)
        setContentView(rootLayout)

        setupWebView()
        setupSwipeRefresh()
        setupBackNavigation()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            handleIntentUrl(intent)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntentUrl(intent)
    }

    private fun handleIntentUrl(intent: Intent?) {
        val target = intent?.data?.toString()
        if (!target.isNullOrBlank() && target.startsWith("http")) {
            webView.loadUrl(target)
        } else if (webView.url.isNullOrBlank()) {
            webView.loadUrl(START_URL)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebSettings(target: WebView) {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(target, true)

        target.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            loadsImagesAutomatically = true
            blockNetworkImage = false
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = true
            displayZoomControls = false
            setSupportZoom(true)
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)

            userAgentString = userAgentString
                .replace("; wv", "")
                .replace("Version/4.0 ", "")
        }
    }

    private fun isExternalSocialUrl(host: String): Boolean {
        return host.contains("wa.me") ||
            host.contains("t.me") ||
            host.contains("discord.gg") ||
            host.contains("discord.com") ||
            host.contains("play.google.com") ||
            host.contains("instagram.com") ||
            host.contains("youtube.com") ||
            host.contains("youtu.be")
    }

    private fun setupWebView() {
        configureWebSettings(webView)

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            if (url.startsWith("blob:") || url.startsWith("data:")) {
                Toast.makeText(
                    this,
                    "Unduhan blob/data langsung belum didukung DownloadManager.",
                    Toast.LENGTH_SHORT
                ).show()
                return@setDownloadListener
            }
            try {
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimetype)
                    val cookies = CookieManager.getInstance().getCookie(url)
                    if (!cookies.isNullOrEmpty()) addRequestHeader("cookie", cookies)
                    addRequestHeader("User-Agent", userAgent)
                    val fileName = URLUtil.guessFileName(url, contentDisposition, mimetype)
                    setTitle(fileName)
                    setDescription("Mengunduh file...")
                    setNotificationVisibility(
                        DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
                    )
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
                }
                val dm = getSystemService(DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                Toast.makeText(this, "Mulai mengunduh...", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                openExternalUrl(url)
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                val host = uri.host?.lowercase() ?: ""

                if (scheme == "http" || scheme == "https") {
                    if (isExternalSocialUrl(host)) {
                        openExternalUrl(uri.toString())
                        return true
                    }
                    return false
                }

                openExternalUrl(uri.toString())
                return true
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                errorView.visibility = View.GONE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                swipeRefresh.isRefreshing = false
                CookieManager.getInstance().flush()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    swipeRefresh.isRefreshing = false
                    errorView.visibility = View.VISIBLE
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    progressBar.visibility = View.VISIBLE
                    progressBar.progress = newProgress
                } else {
                    progressBar.visibility = View.GONE
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (e: Exception) {
                    fileUploadCallback = null
                    false
                }
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val popupDialog = Dialog(
                    this@MainActivity,
                    android.R.style.Theme_DeviceDefault_NoActionBar
                )
                val popupWebView = WebView(this@MainActivity).apply {
                    setBackgroundColor(Color.parseColor("#0B0D12"))
                }
                configureWebSettings(popupWebView)

                popupWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        v: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        val uri = request?.url ?: return false
                        val scheme = uri.scheme?.lowercase() ?: return false
                        val host = uri.host?.lowercase() ?: ""
                        if (scheme == "http" || scheme == "https") {
                            if (isExternalSocialUrl(host)) {
                                openExternalUrl(uri.toString())
                                popupDialog.dismiss()
                                return true
                            }
                            return false
                        }
                        openExternalUrl(uri.toString())
                        popupDialog.dismiss()
                        return true
                    }

                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        CookieManager.getInstance().flush()
                    }
                }

                popupWebView.webChromeClient = object : WebChromeClient() {
                    override fun onCloseWindow(window: WebView?) {
                        if (popupDialog.isShowing) popupDialog.dismiss()
                    }
                }

                popupDialog.setContentView(
                    popupWebView,
                    ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                )
                popupDialog.setOnDismissListener {
                    CookieManager.getInstance().flush()
                    popupWebView.destroy()
                }
                popupDialog.show()

                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                transport.webView = popupWebView
                resultMsg.sendToTarget()
                return true
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                swipeRefresh.visibility = View.GONE
                rootLayout.addView(
                    view,
                    FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                )
            }

            override fun onHideCustomView() {
                customView?.let { rootLayout.removeView(it) }
                customView = null
                customViewCallback?.onCustomViewHidden()
                customViewCallback = null
                swipeRefresh.visibility = View.VISIBLE
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result?.confirm() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("Ya") { _, _ -> result?.confirm() }
                    .setNegativeButton("Batal") { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView?,
                url: String?,
                message: String?,
                defaultValue: String?,
                result: JsPromptResult?
            ): Boolean {
                val input = EditText(this@MainActivity).apply { setText(defaultValue) }
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setView(input)
                    .setPositiveButton("OK") { _, _ -> result?.confirm(input.text.toString()) }
                    .setNegativeButton("Batal") { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }
        }
    }

    private fun setupSwipeRefresh() {
        swipeRefresh.setOnChildScrollUpCallback { _, _ -> webView.scrollY > 0 }
        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    webView.webChromeClient?.onHideCustomView()
                    return
                }
                if (webView.canGoBack()) {
                    webView.goBack()
                    return
                }
                val now = System.currentTimeMillis()
                if (now - lastBackPressTime < 2000) {
                    finish()
                } else {
                    lastBackPressTime = now
                    Toast.makeText(
                        this@MainActivity,
                        "Tekan sekali lagi untuk keluar",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        })
    }

    private fun openExternalUrl(url: String) {
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            startActivity(intent)
        } catch (_: Exception) {
            Toast.makeText(this, "Tidak ada aplikasi untuk membuka tautan ini", Toast.LENGTH_SHORT)
                .show()
        }
    }

    private fun buildErrorView(): LinearLayout {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0B0D12"))
            setPadding(64, 64, 64, 64)
            visibility = View.GONE
        }

        val title = TextView(this).apply {
            text = "Gagal Memuat Halaman"
            setTextColor(Color.WHITE)
            textSize = 18f
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = "Periksa koneksi internet Anda lalu coba muat ulang."
            setTextColor(Color.parseColor("#9CA3AF"))
            textSize = 14f
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 36)
        }

        val retryBtn = Button(this).apply {
            text = "Muat Ulang"
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#00B894"))
            setOnClickListener {
                errorView.visibility = View.GONE
                if (webView.url.isNullOrBlank()) {
                    webView.loadUrl(START_URL)
                } else {
                    webView.reload()
                }
            }
        }

        layout.addView(title)
        layout.addView(subtitle)
        layout.addView(retryBtn)
        return layout
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
''',
}


def run(cmd, check=True):
    print("Menjalankan:", " ".join(cmd))
    res = subprocess.run(cmd, text=True, capture_output=True)
    if res.stdout.strip():
        print(res.stdout.strip())
    if res.stderr.strip():
        print("Stderr:", res.stderr.strip())
    if check and res.returncode != 0:
        raise SystemExit(res.returncode)
    return res


def main():
    if not Path(".git").exists():
        print("ERROR: Jalankan script ini dari dalam folder repo Git (~/Fahmzy-manga).")
        sys.exit(1)

    pull = run(["git", "pull", "--rebase", "origin", "main"], check=False)
    if pull.returncode != 0:
        subprocess.run(["git", "rebase", "--abort"], capture_output=True)
        print("\n[INFO] Rebase bentrok dengan commit lokal sebelumnya.")
        print("Jalankan 2 perintah ini lalu ulangi 'python3 setup_apk_base.py':")
        print("  git reset --hard origin/main")
        print("  python3 setup_apk_base.py")
        sys.exit(1)

    if Path("apk-base/fahmzy_base_with_logo.apk").exists():
        print("[OK] Ditemukan: apk-base/fahmzy_base_with_logo.apk (logo asli siap diekstrak saat build).")
    else:
        print("[INFO] apk-base/fahmzy_base_with_logo.apk tidak ditemukan; akan memakai ikon fallback.")

    for rel, content in FILES.items():
        p = Path(rel)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        print(f"[OK] Tulis: {rel}")

    run(["git", "add", "apk-base", ".github/workflows/build-apk.yml"])
    commit = run(
        ["git", "commit", "-m", "feat(apk): Chrome-grade WebView + Google Login + auto-release"],
        check=False,
    )
    if commit.returncode != 0 and "nothing to commit" not in (commit.stdout + commit.stderr):
        sys.exit(commit.returncode)

    run(["git", "push", "origin", "main"])
    print("\n[SELESAI] Sukses! Cek tab Actions & Releases di GitHub Anda dalam ±2-3 menit.")


if __name__ == "__main__":
    main()
