(function (w) {
  var SPECIAL_MAP = {
    "Global Superpowers Awakening the Zixiao Divine Thunder at the Beginning": {
      title: "Global Superpowers Awakening the Zixiao Divine Thunder at the Beginning",
      kind: "Manhua",
      status: "Ongoing",
      rank: "#171",
      synopsis: "Di dunia Blue Star, Binatang Buas merajalela. Setiap orang bisa membangkitkan sebuah Kemampuan dan menjadi pembangkit tenaga listrik, menguasai wilayah mereka sendiri! Namun, Xu Jingming yang telah bertransmigrasi hanya memiliki Kemampuan Peringkat-E. Untungnya, Sistem Biru Tua muncul dan meningkatkan Kemampuan Arus Lemah Peringkat-E miliknya menjadi Petir Ilahi Cakrawala Ungu Peringkat-S! Membunuh Binatang Buas memberinya Poin Kemampuan! 1.500.000 Poin Kemampuan\u2026 Petir Ilahi Cakrawala Ungu berevolusi! Petir Ilahi Kekacauan rank-SSS!"
    }
  };

  function cleanText(val) {
    var s = String(val || "").trim();
    if (!s) return "";
    var cutIdx = s.search(/(Manhua|Manhwa|Manga)\s*[·•/]|Di dunia\s+|Chapter\s+\d+|#\d+/i);
    if (cutIdx > 20) s = s.slice(0, cutIdx).trim();
    return s;
  }

  function applySpecialSeries(obj) {
    if (!obj || typeof obj !== "object") return obj;
    var rawT = String(obj.title || obj.folder || "");
    for (var key in SPECIAL_MAP) {
      if (rawT.indexOf(key) === 0 || cleanText(rawT) === key) {
        var cfg = SPECIAL_MAP[key];
        obj.title = cfg.title;
        if (!obj.folder || String(obj.folder).length > 100) obj.folder = key;
        if (!obj.kind) obj.kind = cfg.kind;
        if (!obj.status) obj.status = cfg.status;
        if (!obj.rank) obj.rank = cfg.rank;
        if (!obj.synopsis || String(obj.synopsis).indexOf("Manhua · Ongoing") >= 0) {
          obj.synopsis = cfg.synopsis;
        }
        return obj;
      }
    }
    if (rawT.length > 100) obj.title = cleanText(rawT);
    return obj;
  }

  w.FahmzySpecialSeries = {
    apply: applySpecialSeries,
    cleanText: cleanText
  };
})(window);
