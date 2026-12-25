// 一项对应一个版本。since 是已人工核对的最后一天（日本时间）。
export const targets = {
  kaguyaFinal: {
    name: "辉夜大小姐想让我告白 · 完结篇", since: "2026-12-24", type: "film",
    url: "https://www.aniplex.co.jp/lineup/kaguya05/news/",
    adapter: "aniplex", match: /完結編|完全新作劇場版/
  },
  elainaFilm: {
    name: "魔女之旅 · 剧场版", since: "2026-12-24", type: "film",
    url: "https://majotabi.jp/news.html", match: /劇場版|劇場アニメ|映画/
  },
  elite5: {
    name: "实教第五季 · 前半篇", since: "2026-12-24", type: "tv",
    url: "https://you-zitsu.com/news.html", match: /5th\s*Season|第5期|2年生編2学期/i,
    videoMarker: /\/s5-pv\d+\./, exclude: /後半(?!.*前半)/
  }
};
