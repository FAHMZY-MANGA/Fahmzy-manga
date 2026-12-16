package com.fahmzy.manga

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import coil.load
import kotlinx.coroutines.launch

class DetailActivity : AppCompatActivity() {

    private lateinit var comic: ComicItem
    private lateinit var rvChapters: RecyclerView
    private lateinit var progressBar: ProgressBar
    private lateinit var tvSynopsis: TextView
    private lateinit var tvHeader: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_detail)

        val mangaId = intent.getStringExtra("MANGA_ID").orEmpty()
        comic = FahmzyApiRepository.getCached().find { it.mangaId == mangaId } ?: run {
            finish()
            return
        }

        findViewById<ImageView>(R.id.ivDetailCover).load(FahmzyApiRepository.resolveCoverUrl(comic, 360))
        findViewById<TextView>(R.id.tvDetailTitle).text = comic.title
        findViewById<TextView>(R.id.tvDetailMeta).text =
            "${comic.kindLabel} • Rating ${comic.rating} • ${comic.genres.joinToString(", ")}"

        tvSynopsis = findViewById(R.id.tvDetailSynopsis)
        tvSynopsis.text = comic.synopsis.ifBlank { "Memuat sinopsis & daftar chapter..." }

        tvHeader = findViewById(R.id.tvChapterHeader)
        progressBar = findViewById(R.id.detailProgress)
        rvChapters = findViewById(R.id.rvChapters)
        rvChapters.layoutManager = LinearLayoutManager(this)

        val btnBookmark = findViewById<Button>(R.id.btnBookmark)
        fun refreshBookmarkBtn() {
            val saved = FahmzyApiRepository.isBookmarked(this, comic.mangaId)
            btnBookmark.text = if (saved) "Tersimpan di Pustaka" else "+ Simpan ke Pustaka"
        }
        refreshBookmarkBtn()
        btnBookmark.setOnClickListener {
            FahmzyApiRepository.toggleBookmark(this, comic.mangaId)
            refreshBookmarkBtn()
        }

        lifecycleScope.launch {
            comic = FahmzyApiRepository.hydrateComicDetail(comic)
            progressBar.visibility = View.GONE
            tvSynopsis.text = comic.synopsis.ifBlank { "Tidak ada sinopsis." }
            tvHeader.text = "Daftar Chapter (${comic.chapters.size})"
            bindChapters()
        }
    }

    override fun onResume() {
        super.onResume()
        if (::comic.isInitialized && comic.chapters.isNotEmpty()) {
            bindChapters()
        }
    }

    private fun bindChapters() {
        val readSet = FahmzyApiRepository.getReadChapters(this, comic.mangaId)
        rvChapters.adapter = ChapterAdapter(comic.chapters, readSet) { idx ->
            val i = Intent(this, ReaderActivity::class.java)
            i.putExtra("MANGA_ID", comic.mangaId)
            i.putExtra("CH_INDEX", idx)
            startActivity(i)
        }
    }
}

class ChapterAdapter(
    private val chapters: List<ChapterItem>,
    private val readIds: Set<String>,
    private val onClick: (Int) -> Unit
) : RecyclerView.Adapter<ChapterAdapter.VH>() {

    class VH(v: View) : RecyclerView.ViewHolder(v) {
        val tvName: TextView = v.findViewById(R.id.tvChapterName)
        val tvStatus: TextView = v.findViewById(R.id.tvChapterStatus)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_chapter, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = chapters.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        val ch = chapters[position]
        val isRead = readIds.contains(ch.chapterId)
        holder.tvName.text = ch.label
        holder.tvName.setTextColor(if (isRead) 0xFF64748B.toInt() else 0xFFF1F5F9.toInt())
        holder.tvStatus.text = if (isRead) "Dibaca" else "Baca >"
        holder.itemView.setOnClickListener { onClick(position) }
    }
}
