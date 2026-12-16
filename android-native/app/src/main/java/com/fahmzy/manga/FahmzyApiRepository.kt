package com.fahmzy.manga

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

data class ChapterItem(
    val chapterId: String,
    val number: Double,
    val label: String,
    val folder: String,
    val pages: List<String>
)

data class ComicItem(
    val mangaId: String,
    val title: String,
    val folder: String,
    val coverRaw: String,
    val countryId: String,
    val genres: List<String>,
    val rating: String,
    val totalChapters: Int,
    var synopsis: String = "",
    var chapters: List<ChapterItem> = emptyList()
) {
    val kindLabel: String
        get() = when (countryId.uppercase()) {
            "CN" -> "Manhua"
            "JP" -> "Manga"
            else -> "Manhwa"
        }
}

object FahmzyApiRepository {
    private const val REPO_OWNER = "FAHMZY-MANGA"
    private const val REPO_NAME = "fahmzy-manga-api"
    private const val BRANCH = "main"

    const val RAW_ROOT = "https://raw.githubusercontent.com/$REPO_OWNER/$REPO_NAME/$BRANCH"
    const val RAW_API = "$RAW_ROOT/api"
    const val CONTENTS_API = "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/contents/api"
    const val CDN_SHNGM = "https://storage.shngm.id"
    const val GH_PAGES_WEB = "https://fahmzy-manga.github.io/Fahmzy-manga"

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()

    private var cachedComics: List<ComicItem> = emptyList()

    fun getCached(): List<ComicItem> = cachedComics

    fun encodePathSegments(rel: String): String {
        return rel.split("/").joinToString("/") { seg ->
            URLEncoder.encode(seg, "UTF-8").replace("+", "%20")
        }
    }

    fun resolveCoverUrl(comic: ComicItem, width: Int = 280): String {
        val raw = comic.coverRaw.trim()
        val full = when {
            raw.startsWith("http://") || raw.startsWith("https://") -> raw
            raw.startsWith("api/") -> "$RAW_ROOT/${encodePathSegments(raw)}"
            comic.folder.isNotBlank() -> "$RAW_API/komik/${encodePathSegments(comic.folder)}/Label/cover.jpg"
            else -> ""
        }
        if (full.isEmpty()) return ""
        return if (full.contains("wsrv.nl")) full
        else "https://wsrv.nl/?url=${URLEncoder.encode(full, "UTF-8")}&w=$width&output=webp&q=72"
    }

    private fun trimEdgePages(list: List<String>): List<String> {
        val clean = list.filter { it.isNotBlank() }
        return if (clean.size > 2) clean.subList(1, clean.size - 1) else clean
    }

    private fun fetchString(url: String): String? {
        return try {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "FahmzyMangaNative/2.0")
                .build()
            client.newCall(req).execute().use { resp ->
                if (resp.isSuccessful) resp.body?.string() else null
            }
        } catch (_: Exception) {
            null
        }
    }

    suspend fun fetchCatalog(forceRefresh: Boolean = false): List<ComicItem> = withContext(Dispatchers.IO) {
        if (!forceRefresh && cachedComics.isNotEmpty()) return@withContext cachedComics

        val endpoints = listOf(
            "$RAW_API/index.json",
            "$GH_PAGES_WEB/fahmzy_local_catalog.json",
            "$GH_PAGES_WEB/index.json"
        )

        var jsonText: String? = null
        for (ep in endpoints) {
            val res = fetchString(ep)
            if (!res.isNullOrBlank() && (res.trim().startsWith("{") || res.trim().startsWith("["))) {
                jsonText = res
                break
            }
        }

        val body = jsonText ?: return@withContext cachedComics
        val parsed = parseCatalogJson(body)
        if (parsed.isNotEmpty()) cachedComics = parsed
        parsed
    }

    private fun parseCatalogJson(raw: String): List<ComicItem> {
        val result = mutableListOf<ComicItem>()
        val trimmed = raw.trim()
        val arr: JSONArray = if (trimmed.startsWith("[")) {
            JSONArray(trimmed)
        } else {
            val root = JSONObject(trimmed)
            root.optJSONArray("komik")
                ?: root.optJSONArray("items")
                ?: root.optJSONArray("series")
                ?: JSONArray()
        }

        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val title = obj.optString("title").trim()
            val folder = obj.optString("folder").ifBlank { title }.trim()
            if (title.isBlank() || folder.equals("ranking", ignoreCase = true)) continue

            val mangaId = obj.optString("manga_id").ifBlank { obj.optString("id").ifBlank { folder } }
            val cover = obj.optString("cover").ifBlank { obj.optString("cover_image_url") }
            val country = obj.optString("country_id", "KR")
            val rating = obj.optString("rating", "8.5")
            val totalCh = obj.optInt("total_chapters", 0)

            val genres = mutableListOf<String>()
            val gArr = obj.optJSONArray("genres")
            if (gArr != null) {
                for (g in 0 until gArr.length()) {
                    val gv = gArr.optString(g).trim()
                    if (gv.isNotEmpty()) genres.add(gv)
                }
            }

            result.add(
                ComicItem(
                    mangaId = mangaId,
                    title = title,
                    folder = folder,
                    coverRaw = cover,
                    countryId = country,
                    genres = genres,
                    rating = rating,
                    totalChapters = totalCh
                )
            )
        }
        return result
    }

    suspend fun hydrateComicDetail(comic: ComicItem): ComicItem = withContext(Dispatchers.IO) {
        val encFolder = encodePathSegments(comic.folder)
        val infoJson = fetchString("$RAW_API/komik/$encFolder/Kode/info.json")
            ?: fetchString("$RAW_API/komik/$encFolder/kode/info.json")

        if (infoJson.isNullOrBlank()) {
            if (comic.chapters.isEmpty() && comic.totalChapters > 0) {
                comic.chapters = (comic.totalChapters downTo 1).map { n ->
                    ChapterItem("cp$n", n.toDouble(), "Chapter $n", "cp$n", emptyList())
                }
            }
            return@withContext comic
        }

        val data = JSONObject(infoJson)
        val syn = data.optString("description").ifBlank { data.optString("synopsis") }
        if (syn.isNotBlank()) comic.synopsis = syn

        val chArr = data.optJSONArray("chapters")
        val chList = mutableListOf<ChapterItem>()
        if (chArr != null) {
            for (i in 0 until chArr.length()) {
                val c = chArr.optJSONObject(i) ?: continue
                val num = c.optDouble("chapter_number", (i + 1).toDouble())
                val numClean = if (num % 1.0 == 0.0) num.toInt().toString() else num.toString()
                val cid = c.optString("chapter_id").ifBlank { c.optString("id").ifBlank { "cp$numClean" } }
                val label = c.optString("label").ifBlank { "Chapter $numClean" }
                val cpFolder = c.optString("folder").ifBlank { "cp$numClean" }

                val pageUrls = mutableListOf<String>()
                val pArr = c.optJSONArray("pages") ?: c.optJSONArray("images")
                if (pArr != null) {
                    for (p in 0 until pArr.length()) {
                        val rawItem = pArr.opt(p)
                        val fileStr = when (rawItem) {
                            is JSONObject -> rawItem.optString("url")
                                .ifBlank { rawItem.optString("image") }
                                .ifBlank { rawItem.optString("filename") }
                                .ifBlank { rawItem.optString("file") }
                            else -> rawItem?.toString().orEmpty()
                        }.trim()

                        if (fileStr.isNotEmpty()) {
                            val resolved = when {
                                fileStr.startsWith("http://") || fileStr.startsWith("https://") -> fileStr
                                cid.length >= 16 -> "$CDN_SHNGM/chapter/manga/${encodePathSegments(cid)}/${encodePathSegments(fileStr.trimStart('/'))}"
                                else -> "$RAW_API/komik/$encFolder/Chapter/${encodePathSegments(cpFolder)}/${encodePathSegments(fileStr.trimStart('/'))}"
                            }
                            pageUrls.add(resolved)
                        }
                    }
                }

                chList.add(ChapterItem(cid, num, label, cpFolder, trimEdgePages(pageUrls)))
            }
        }

        if (chList.isNotEmpty()) {
            comic.chapters = chList.sortedByDescending { it.number }
        }
        comic
    }

    suspend fun fetchChapterPages(comic: ComicItem, chapter: ChapterItem): List<String> = withContext(Dispatchers.IO) {
        // Jalur 1: Sudah ada dari info.json (CDN shngm / URL langsung)
        if (chapter.pages.isNotEmpty()) return@withContext chapter.pages

        val encFolder = encodePathSegments(comic.folder)
        val cpFolder = chapter.folder.ifBlank {
            val n = if (chapter.number % 1.0 == 0.0) chapter.number.toInt().toString() else chapter.number.toString()
            "cp$n"
        }
        val encCp = encodePathSegments(cpFolder)

        // Jalur 2: Kode/cpX.json atau kode/cpX.json di repo fahmzy-manga-api
        val cpJson = fetchString("$RAW_API/komik/$encFolder/Kode/$encCp.json")
            ?: fetchString("$RAW_API/komik/$encFolder/kode/$encCp.json")

        if (!cpJson.isNullOrBlank()) {
            val trimmed = cpJson.trim()
            val rawFiles = mutableListOf<String>()
            if (trimmed.startsWith("[")) {
                val arr = JSONArray(trimmed)
                for (i in 0 until arr.length()) rawFiles.add(arr.optString(i))
            } else if (trimmed.startsWith("{")) {
                val obj = JSONObject(trimmed)
                val arr = obj.optJSONArray("pages") ?: obj.optJSONArray("images") ?: obj.optJSONArray("files")
                if (arr != null) {
                    for (i in 0 until arr.length()) rawFiles.add(arr.optString(i))
                }
            }

            val mapped = trimEdgePages(rawFiles).map { f ->
                if (f.startsWith("http://") || f.startsWith("https://")) f
                else "$RAW_API/komik/$encFolder/Chapter/$encCp/${encodePathSegments(f)}"
            }
            if (mapped.isNotEmpty()) return@withContext mapped
        }

        // Jalur 3: Listing langsung isi folder Chapter/cpX lewat GitHub Contents API
        val treeJson = fetchString("$CONTENTS_API/komik/$encFolder/Chapter/$encCp")
        if (!treeJson.isNullOrBlank() && treeJson.trim().startsWith("[")) {
            val arr = JSONArray(treeJson)
            val imgFiles = mutableListOf<String>()
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                val name = item.optString("name")
                val dl = item.optString("download_url")
                if (name.matches(Regex(".*\\.(jpg|jpeg|png|webp)$", RegexOption.IGNORE_CASE)) && dl.isNotEmpty()) {
                    imgFiles.add(dl)
                }
            }
            val sorted = imgFiles.sorted()
            if (sorted.isNotEmpty()) return@withContext trimEdgePages(sorted)
        }

        emptyList()
    }

    // Simpan & baca Pustaka (Bookmark & Riwayat Baca) lokal
    fun toggleBookmark(ctx: Context, mangaId: String): Boolean {
        val prefs = ctx.getSharedPreferences("fahmzy_pustaka", Context.MODE_PRIVATE)
        val set = prefs.getStringSet("bookmarks", emptySet())?.toMutableSet() ?: mutableSetOf()
        val added = if (set.contains(mangaId)) {
            set.remove(mangaId)
            false
        } else {
            set.add(mangaId)
            true
        }
        prefs.edit().putStringSet("bookmarks", set).apply()
        return added
    }

    fun isBookmarked(ctx: Context, mangaId: String): Boolean {
        val prefs = ctx.getSharedPreferences("fahmzy_pustaka", Context.MODE_PRIVATE)
        return prefs.getStringSet("bookmarks", emptySet())?.contains(mangaId) == true
    }

    fun getBookmarkedIds(ctx: Context): Set<String> {
        val prefs = ctx.getSharedPreferences("fahmzy_pustaka", Context.MODE_PRIVATE)
        return prefs.getStringSet("bookmarks", emptySet()) ?: emptySet()
    }

    fun markChapterRead(ctx: Context, mangaId: String, chapterId: String) {
        val prefs = ctx.getSharedPreferences("fahmzy_pustaka", Context.MODE_PRIVATE)
        val key = "read_$mangaId"
        val set = prefs.getStringSet(key, emptySet())?.toMutableSet() ?: mutableSetOf()
        set.add(chapterId)
        prefs.edit().putStringSet(key, set).apply()
    }

    fun getReadChapters(ctx: Context, mangaId: String): Set<String> {
        val prefs = ctx.getSharedPreferences("fahmzy_pustaka", Context.MODE_PRIVATE)
        return prefs.getStringSet("read_$mangaId", emptySet()) ?: emptySet()
    }
}
