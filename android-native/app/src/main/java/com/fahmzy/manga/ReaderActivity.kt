package com.fahmzy.manga

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import coil.load
import kotlinx.coroutines.launch

class ReaderActivity : AppCompatActivity() {

    private lateinit var comic: ComicItem
    private var chIndex: Int = 0

    private lateinit var tvHeader: TextView
    private lateinit var progressBar: ProgressBar
    private lateinit var rvPages: RecyclerView
    private lateinit var btnPrev: Button
    private lateinit var btnNext: Button
    private lateinit var pageAdapter: PageAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_reader)

        val mangaId = intent.getStringExtra("MANGA_ID").orEmpty()
        chIndex = intent.getIntExtra("CH_INDEX", 0)
        comic = FahmzyApiRepository.getCached().find { it.mangaId == mangaId } ?: run {
            finish()
            return
        }

        tvHeader = findViewById(R.id.tvReaderHeader)
        progressBar = findViewById(R.id.readerProgress)
        rvPages = findViewById(R.id.rvPages)
        btnPrev = findViewById(R.id.btnPrevCh)
        btnNext = findViewById(R.id.btnNextCh)

        pageAdapter = PageAdapter(emptyList())
        rvPages.layoutManager = LinearLayoutManager(this)
        rvPages.adapter = pageAdapter

        // Daftar chapter urut terbaru -> terlama, jadi Prev = index + 1, Next = index - 1
        btnPrev.setOnClickListener {
            if (chIndex + 1 < comic.chapters.size) {
                chIndex += 1
                loadChapter()
            } else {
                Toast.makeText(this, "Sudah chapter pertama", Toast.LENGTH_SHORT).show()
            }
        }

        btnNext.setOnClickListener {
            if (chIndex - 1 >= 0) {
                chIndex -= 1
                loadChapter()
            } else {
                Toast.makeText(this, "Sudah chapter terbaru", Toast.LENGTH_SHORT).show()
            }
        }

        loadChapter()
    }

    private fun loadChapter() {
        val ch = comic.chapters.getOrNull(chIndex) ?: return
        tvHeader.text = "${comic.title} • ${ch.label}"
        progressBar.visibility = View.VISIBLE
        rvPages.scrollToPosition(0)
        FahmzyApiRepository.markChapterRead(this, comic.mangaId, ch.chapterId)

        lifecycleScope.launch {
            val pages = FahmzyApiRepository.fetchChapterPages(comic, ch)
            progressBar.visibility = View.GONE
            if (pages.isEmpty()) {
                Toast.makeText(this@ReaderActivity, "Halaman chapter belum tersedia di repo API", Toast.LENGTH_LONG).show()
            }
            pageAdapter.update(pages)
        }
    }
}

class PageAdapter(private var urls: List<String>) : RecyclerView.Adapter<PageAdapter.VH>() {

    class VH(v: View) : RecyclerView.ViewHolder(v) {
        val ivPage: ImageView = v.findViewById(R.id.ivPage)
    }

    fun update(newUrls: List<String>) {
        urls = newUrls
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_page, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = urls.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        holder.ivPage.load(urls[position]) {
            crossfade(false)
        }
    }
}
