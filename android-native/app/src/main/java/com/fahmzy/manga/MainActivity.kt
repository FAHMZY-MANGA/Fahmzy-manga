package com.fahmzy.manga

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import coil.load
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {

    private lateinit var rvComics: RecyclerView
    private lateinit var etSearch: EditText
    private lateinit var tvCount: TextView
    private lateinit var progressBar: ProgressBar
    private lateinit var swipeRefresh: SwipeRefreshLayout

    private var allComics: List<ComicItem> = emptyList()
    private var currentTab: String = "ALL"
    private lateinit var adapter: ComicAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        rvComics = findViewById(R.id.rvComics)
        etSearch = findViewById(R.id.etSearch)
        tvCount = findViewById(R.id.tvCount)
        progressBar = findViewById(R.id.progressBar)
        swipeRefresh = findViewById(R.id.swipeRefresh)

        adapter = ComicAdapter(emptyList()) { comic ->
            val i = Intent(this, DetailActivity::class.java)
            i.putExtra("MANGA_ID", comic.mangaId)
            startActivity(i)
        }

        rvComics.layoutManager = GridLayoutManager(this, 3)
        rvComics.adapter = adapter

        findViewById<Button>(R.id.btnTabAll).setOnClickListener { currentTab = "ALL"; applyFilter() }
        findViewById<Button>(R.id.btnTabManhwa).setOnClickListener { currentTab = "KR"; applyFilter() }
        findViewById<Button>(R.id.btnTabManga).setOnClickListener { currentTab = "JP"; applyFilter() }
        findViewById<Button>(R.id.btnTabPustaka).setOnClickListener { currentTab = "PUSTAKA"; applyFilter() }

        etSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                applyFilter()
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        swipeRefresh.setOnRefreshListener { loadCatalog(true) }
        loadCatalog(false)
    }

    override fun onResume() {
        super.onResume()
        if (currentTab == "PUSTAKA") applyFilter()
    }

    private fun loadCatalog(force: Boolean) {
        progressBar.visibility = View.VISIBLE
        lifecycleScope.launch {
            allComics = FahmzyApiRepository.fetchCatalog(force)
            applyFilter()
            progressBar.visibility = View.GONE
            swipeRefresh.isRefreshing = false
        }
    }

    private fun applyFilter() {
        val q = etSearch.text?.toString()?.trim()?.lowercase().orEmpty()
        val bookmarks = if (currentTab == "PUSTAKA") FahmzyApiRepository.getBookmarkedIds(this) else emptySet()

        val filtered = allComics.filter { c ->
            val tabOk = when (currentTab) {
                "KR" -> c.countryId.equals("KR", ignoreCase = true)
                "JP" -> c.countryId.equals("JP", ignoreCase = true)
                "PUSTAKA" -> bookmarks.contains(c.mangaId)
                else -> true
            }
            val queryOk = q.isEmpty() ||
                c.title.lowercase().contains(q) ||
                c.genres.any { it.lowercase().contains(q) }
            tabOk && queryOk
        }

        adapter.update(filtered)
        tvCount.text = "${filtered.size} Komik"
    }
}

class ComicAdapter(
    private var items: List<ComicItem>,
    private val onClick: (ComicItem) -> Unit
) : RecyclerView.Adapter<ComicAdapter.VH>() {

    class VH(v: View) : RecyclerView.ViewHolder(v) {
        val ivCover: ImageView = v.findViewById(R.id.ivCover)
        val tvTitle: TextView = v.findViewById(R.id.tvTitle)
        val tvLatestCh: TextView = v.findViewById(R.id.tvLatestCh)
    }

    fun update(newItems: List<ComicItem>) {
        items = newItems
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_comic, parent, false)
        return VH(v)
    }

    override fun getItemCount(): Int = items.size

    override fun onBindViewHolder(holder: VH, position: Int) {
        val item = items[position]
        holder.tvTitle.text = item.title
        holder.tvLatestCh.text = "${item.kindLabel} • ${item.totalChapters} Ch"
        holder.ivCover.load(FahmzyApiRepository.resolveCoverUrl(item, 260)) {
            crossfade(true)
        }
        holder.itemView.setOnClickListener { onClick(item) }
    }
}
