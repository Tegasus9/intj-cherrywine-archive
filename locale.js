"use strict";

const params = new URLSearchParams(location.search);
function preference(key, allowed, fallback) {
  let saved;
  try { saved = localStorage.getItem("archive." + key); } catch {}
  return [params.get(key), saved].find(x => allowed.includes(x)) || fallback;
}
function remember(key, value) {
  try { localStorage.setItem("archive." + key, value); } catch {}
}
const browserLanguage = navigator.language.split("-")[0];
const lang = preference("lang", ["zh","en","ja"], ["en","ja"].includes(browserLanguage) ? browserLanguage : "zh");
let region = preference("region", ["cn","global"], lang === "zh" ? "cn" : "global");
const choose = (zh, en, ja) => lang === "en" ? en : lang === "ja" ? ja : zh;
const tr = s => lang === "zh" ? s : translations[s]?.[lang === "en" ? 0 : 1] ?? s;
document.documentElement.lang = choose("zh-CN", "en", "ja");

function localizePage() {
  const picker = document.querySelector("#language");
  const trigger = picker.querySelector("summary");
  trigger.title = choose("切换语言", "Change language", "言語を変更");
  for (const button of picker.querySelectorAll("[data-lang]")) {
    const value = button.dataset.lang;
    if (value === lang) button.setAttribute("aria-current", "true");
    button.onclick = () => {
      picker.open = false;
      trigger.focus();
      remember("lang", value);
      if (value === lang) return;
      const url = new URL(location.href);
      url.searchParams.set("lang", value);
      location.replace(url);
    };
  }
  const closeOutside = event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  };
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape" && picker.open) {
      picker.open = false;
      trigger.focus();
    }
  });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.matches("script, style")) continue;
    const key = node.data.trim();
    if (!key) continue;
    const count = key.match(/^(\d+) 条更新$/);
    const value = count ? choose(key, count[1] + (count[1] === "1" ? " update" : " updates"), count[1] + "件") : tr(key);
    if (key !== value) node.data = node.data.replace(key, value);
  }
  document.title = tr(document.title);
  if (lang !== "zh") {
    const description = choose("", "Explore INTJ anime heroines, episode timelines, watch orders and spoiler-protected endings.", "INTJと考察されるヒロインの人物紹介・各話年表・視聴順・結末をネタバレに配慮して展示します。");
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[property="og:image:alt"]').content = document.title;
    document.querySelectorAll('meta[name="description"], meta[property="og:description"]').forEach(el => el.content = description);
  }
  for (const attr of ["aria-label", "aria-roledescription", "placeholder"]) {
    document.querySelectorAll("[" + attr + "]").forEach(el => el.setAttribute(attr, tr(el.getAttribute(attr))));
  }
  const compact = matchMedia("(max-width: 520px), (min-width: 801px) and (max-width: 1040px)");
  const shortLabels = {
    home: choose("展厅","Home","展示室"),
    years: choose("年表","Years","年表"),
    upcoming: choose("即将播出","Soon","公開予定"),
    favorites: choose("收藏","Saved","お気に入り"),
    "journal-open": choose("日志","Log","更新"),
    "about-open": choose("关于","About","案内")
  };
  const links = [...document.querySelectorAll("nav > *")].map(el => [el, el.textContent]);
  function sizeNav() {
    for (const [el, label] of links) {
      el.textContent = compact.matches ? shortLabels[el.dataset.page || el.id] || label : label;
      el.setAttribute("aria-label", label);
    }
  }
  compact.addEventListener("change", sizeNav);
  sizeNav();
  const online = document.querySelector('footer a[href^="https://tegasus9.github.io/"]');
  if (online) online.search = "?lang=" + lang + "&region=" + region;
  for (const c of characters) {
    c.originalWork = c.work;
    c.aliases = [c.aliases, c.roman, c.roman.split(" ").reverse().join(" "), ...[c.name,c.work,c.voice,...c.genres].flatMap(s => [s, ...translations[s] || []])].join(" ");
    for (const key of ["name","work","voice","bio","reading"]) c[key] = tr(c[key]);
    if (c.feature) c.feature = c.feature.map(tr);
    c.endings = c.endings.map(([label, text, url]) => [tr(label), tr(text), url]);
    for (const group of stories[c.id]) {
      group.seasonKey = group.season; // 书签以原始季名区分不同版本，切换语言后仍有效。
      group.season = tr(group.season);
      group.episodes = group.episodes.map(([ep, tags, title, summary, url]) => [ep, tags, tr(title), tr(summary), url]);
    }
  }
}
localizePage();

const seriesIds = {
  homura: "GRDQK39GY", kurisu: "GYWE7W5GY", yukino: "GYNQJ8GXY",
  kaguya: "GRJ0J828Y", kyoko: "GR75N43MY", ai: "G6JQVM3ER",
  victorique: "GYG5GW91Y", elaina: "G79H23VNQ", reina: "GRDQNQW9Y",
  suzune: "GRVN8MNQY", shinobu: "GY5P48XEY"
};
const crunchy = id => "https://www.crunchyroll.com/series/" + id;
const biliSearch = title => "https://search.bilibili.com/bangumi?keyword=" + encodeURIComponent(title);
const shellGuide = "https://theghostintheshell.jp/streaming";
function platforms(c) {
  if (region === "cn") {
    const bili = c.watch.find(([,url]) => url.includes("bilibili.com"));
    return [bili ? [tr(bili[0]), bili[1]] : [choose("B站搜索","Search Bilibili","Bilibili検索"), biliSearch(c.originalWork)],
      [choose("腾讯视频搜索","Search Tencent","騰訊視頻で検索"), "https://v.qq.com/x/search/?q=" + encodeURIComponent(c.originalWork)]];
  }
  return [c.id === "motoko" ? [choose("官方片单","Official guide","公式一覧"), shellGuide] :
    ["Crunchyroll", crunchy(seriesIds[c.id])], ...c.watch.filter(([name]) => name === "Netflix"),
    ...(lang === "ja" ? [["Prime検索", "https://www.amazon.co.jp/s?i=instant-video&k=" + encodeURIComponent(c.work)]] : [])];
}

// Preserve verified deep links within their market. Never present a catalog or search as a playable episode.
function watchTarget(c, id, platform, episode, title) {
  const bili = typeof id === "number" || String(id).startsWith("https://www.bilibili.com/");
  const url = typeof id === "number" ? "https://www.bilibili.com/bangumi/play/" + (episode ? "ep" : "ss") + id
    : id.startsWith("https://") ? id : "https://www.crunchyroll.com/watch/" + id;
  if (["官网","发行页","公告","目录","资料"].includes(platform)) return [url, tr(platform), true];
  if (bili === (region === "cn")) {
    const site = platform || (bili ? "哔哩哔哩" : url.includes("tv.apple.com") ? "Apple TV" : "Crunchyroll");
    return [url, episode ? choose("看本集","Watch","この話") : tr(site), false, tr(site)];
  }
  const search = region === "cn" ? choose("B站搜索","Bili search","Bili検索") : choose("Netflix 搜索","Netflix search","Netflix検索");
  const select = choose("作品页选集","Series","作品ページ");
  if (region === "cn") {
    if (episode) return [biliSearch(title), search, true, "Bilibili"];
    const query = title.startsWith(c.originalWork) || title.startsWith("弹丸论破") ? title : c.originalWork + " " + title;
    return [biliSearch(query), search, true, "Bilibili"];
  }
  if (c.id === "motoko") {
    if (!episode && title === c.originalWork) return [c.watch.find(([name]) => name === "Netflix")[1], "Netflix"];
    if (title.startsWith("SAC_2045 第")) return ["https://www.netflix.com/title/81030224", select, true, "Netflix"];
    if (title.startsWith("ARISE")) return [crunchy("GYDKQX9Z6"), choose("选集","Series","作品ページ"), true, "Crunchyroll"];
    return [shellGuide, choose("官方片单","Guide","公式一覧"), true];
  }
  const series = title.startsWith("魔法纪录") ? "G6QWDD096" : title.startsWith("弹丸论破 3") ? "GR3V5EK46" : seriesIds[c.id];
  if (episode || title === c.originalWork || /^(第.季( · .*)?|魔法纪录.*|弹丸论破|灰原哀初登场|灶门炭治郎立志篇|无限列车篇 · TV 版|游郭篇|刀匠村篇|柱训练篇)$/.test(title))
    return [crunchy(series), select, true, "Crunchyroll"];
  const local = key => translations[key]?.[lang === "ja" ? 1 : 0] || key;
  const query = (c.id === "ai" && lang !== "ja" ? "Detective Conan" : local(c.originalWork)) + " " + local(title);
  if (lang === "ja") return ["https://www.amazon.co.jp/s?i=instant-video&k=" + encodeURIComponent(query), "Prime検索", true, "Prime Video"];
  return ["https://www.netflix.com/search?q=" + encodeURIComponent(query), search, true, "Netflix"];
}
