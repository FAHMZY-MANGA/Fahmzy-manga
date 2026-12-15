/* Pengayaan data filter bawaan FAHMZY (tanpa tombol melayang duplikat) */
(function () {
  if (window.__FZ_FILTER_ENRICH__) return;
  window.__FZ_FILTER_ENRICH__ = true;

  var EXTRA_GENRES = ["Action", "Adult", "Adventure", "Boys' Love", "Comedy", "Crime", "Demon", "Drama", "Ecchi", "Fantasy", "Game",
    "Girls' Love", "Harem", "Historical", "Horror", "Isekai", "Josei", "Magic", "Martial Arts", "Mature", "Medical", "Murim",
    "Mystery", "Philosophical", "Psychological", "Romance", "School Life", "Sci-fi", "Seinen", "Shoujo", "Shounen",
    "Slice of Life", "Smut", "Sports", "Supernatural", "Thriller", "Tragedy", "Wuxia"];
  var EXTRA_TEMAS = ["Aliens", "Animals", "Cooking", "Cultivation", "Delinquents", "Demons", "Ghosts", "Harem", "Mafia", "Magic",
    "Military", "Monster Girls", "Monsters", "Office Workers", "Post-Apocalyptic", "Regression", "Reincarnation", "Revenge",
    "Survival", "System/Status Window", "Time Travel", "Vampires", "Video Games", "Villainess", "Villain Protagonist",
    "Virtual Reality", "Zombies"];

  window.__FZ_EXTRA_FILTERS__ = { genres: EXTRA_GENRES, temas: EXTRA_TEMAS };

  // Hapus jika tombol kuning lama sempat terpasang
  var oldBtn = document.getElementById("fzfBtn");
  if (oldBtn) oldBtn.remove();
})();
