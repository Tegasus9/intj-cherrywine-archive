import { articles, fetchPage } from "./releases.mjs";
import { targets } from "./targets.mjs";

// 作品专属新闻页；共享的公司新闻必须额外设置 filter。season 为已收录或已追踪的最高季数。
export const catalog = {
  homura: {name:"魔法少女小圆", season:1, adapter:"aniplex", url:"https://www.aniplex.co.jp/lineup/madoka-walpurgisnacht/news/"},
  kurisu: {name:"命运石之门", season:2, adapter:"steins", url:"https://steinsgate0-anime.com/newslist/"},
  yukino: {name:"我的青春恋爱物语果然有问题", season:3, adapter:"tbs", url:"https://www.tbs.co.jp/anime/oregairu/news/"},
  kaguya: {name:"辉夜大小姐想让我告白", season:3, adapter:"aniplex", url:targets.kaguyaFinal.url, known:/完結編|完全新作劇場版/},
  kyoko: {name:"弹丸论破", season:0, adapter:"dangan", url:"https://www.danganronpa.com/", filter:/アニメ|OVA/},
  ai: {name:"名侦探柯南", season:0, adapter:"conan", url:"https://www.conan-movie.jp/", since:"2026-12-01"},
  victorique: {name:"GOSICK", season:1, adapter:"bones", url:"https://www.bones.co.jp/news/", filter:/GOSICK|ゴシック/i},
  elaina: {name:"魔女之旅", season:1, url:targets.elainaFilm.url, known:/劇場版|劇場アニメ|映画/},
  reina: {name:"吹响吧！上低音号", season:3, adapter:"eupho", url:"https://anime-eupho.com/news/"},
  motoko: {name:"攻壳机动队", season:1, adapter:"ghost", url:"https://theghostintheshell.jp/news", filter:/攻殻機動隊|GHOST IN THE SHELL/i},
  suzune: {name:"欢迎来到实力至上主义的教室", season:5, url:targets.elite5.url, known:/5th\s*Season|第5期|2年生編2学期/i},
  shinobu: {name:"鬼灭之刃", season:4, adapter:"aniplex", url:"https://www.aniplex.co.jp/lineup/kimetsu_mugenjyohen_movie/news/", known:/無限城編.{0,5}第[一1]章/}
};

const rules = {
  steins: /class="newsdetail js_newsdetail" href="(?<href>\.\.\/newsdetail\/\d+\/[^"]*)"[^]*?js_newsdetail_ttl">(?<date>[\d.]+)<[^]*?newsdetail_data_ttl">\s*<p>(?<title>[^]*?)<\/p>/g,
  tbs: /class="newsall-date">(?<date>[\d.]+)<\/p>\s*<h3 class="newsall-title"><a href="(?<href>[^"]+)">(?<title>[^]*?)<\/a>/g,
  dangan: /href="(?<href>[^"]+)" class="top-info_news--box"[^]*?top-info_news--date">(?<date>[\d/]+)<[^]*?top-info_news--desc">(?<title>[^]*?)<\/p>/g,
  eupho: /href="(?<href>\/news\/\?id=\d+)">\s*<p class="entryDate">(?<date>[\d.]+)<\/p>\s*<p class="entryTitle">(?<title>[^]*?)<\/p>/g,
  bones: /href="(?<href>https:\/\/www.bones.co.jp\/\d+\/\d+\/\d+\/\d+\/)">\s*<p class="info"><span class="date">(?<date>[\d.]+)<[^]*?<p class="title">(?<title>[^]*?)<\/p>/g,
  conan: /href="(?<href>\d+\.html)" class="news-card">\s*<time [^>]*datetime="(?<date>[\d-]+)"[^]*?news-card__title">(?<title>[^]*?)<\/p>/g
};

const interesting = /新作|制作|製作|決定|新シリーズ|続編|劇場|予告|特報|PV|公開|放送|OVA|延期|中止|中断|アニメ化/i;
const plain = html => html.replace(/<rt>[^<]*<\/rt>|<[^>]*>/g,"").normalize("NFKC").trim();

export function listing(adapter, html) {
  if (adapter === "ghost") {
    const json = html.match(/<script id="__NEXT_DATA__"[^>]*>([^]*?)<\/script>/)?.[1];
    return JSON.parse(json).props.pageProps.newsList.map(n=>({href:n.uri,date:n.date.slice(0,10),title:n.title}));
  }
  return [...html.matchAll(rules[adapter])].map(m=>m.groups);
}

export async function collect(config, get = fetchPage) {
  const {adapter, since="2026-12-24"} = config;
  let url = config.url;
  if (!adapter || adapter === "aniplex") {
    return articles({...config, since, match:interesting}, get);
  }
  let year;
  if (adapter === "conan") {
    year = (await get(url)).match(/location\.replace\(['"](20\d\d)\/index\.html/)?.[1];
    if (!year) throw Error("柯南年度电影入口变化");
    url += year + "/news/";
  }
  const index = await get(url);
  const list = listing(adapter,index);
  if (!list.length) throw Error("未找到新闻条目");
  const items = new Map();
  for (const row of list) {
    const date = row.date.replace(/[./]/g,"-");
    if (!/^20\d\d-\d\d-\d\d$/.test(date)) throw Error("新闻日期格式变化");
    const title = plain(row.title);
    if (date <= since || !interesting.test(title) || (config.filter && !config.filter.test(title))) continue;
    const link = new URL(row.href,url);
    // 限定同源详情页。站外新闻仅供人工核对。
    if (link.origin !== new URL(url).origin || !/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9_./?=-]+$/.test(link.href)) {
      items.set(title,{date,title,url,body:"",external:true});
      continue;
    }
    if (items.has(link.href)) continue;
    const page = await get(link.href);
    const body = page.match(/<article\b[^>]*>([^]*?)<\/article>/i)?.[1] ??
      page.match(/<main\b[^>]*>([^]*?)<\/main>/i)?.[1] ?? page;
    items.set(link.href,{date,title,url:link.href,body,year});
  }
  if (year && Number(year)>2026) {
    const home = await get(config.url+year+"/");
    const description = home.match(/<meta name="description" content="([^"]+)"/)?.[1];
    if (!description?.includes("名探偵コナン")) throw Error("无法确认柯南剧场版标题");
    const movie=Number(index.normalize("NFKC").match(/第(\d+)弾/)?.[1]);
    for (const item of items.values()) {
      item.description=description.normalize("NFKC");
      item.movie=movie || undefined;
    }
  }
  return [...items.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
