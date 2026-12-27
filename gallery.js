"use strict";

const $ = selector => document.querySelector(selector);
const themeToggle = $("#theme-toggle");
function syncTheme() {
  const light = document.documentElement.dataset.theme === "light";
  const label = light
    ? choose("切换到深色主题", "Switch to dark mode", "ダークモードに切り替える")
    : choose("切换到亮色主题", "Switch to light mode", "ライトモードに切り替える");
  themeToggle.title = label;
  themeToggle.setAttribute("aria-label", label);
  $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
}
themeToggle.onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  remember("theme", root.dataset.theme);
  syncTheme();
};
syncTheme();

const build = JSON.parse($("#site-build")?.textContent || "{}");
function artwork(id) {
  if (window.inlineArt?.[id]) return window.inlineArt[id];
  const hash = build.images?.[id];
  return `assets/${id}.webp` + (hash ? "?v=" + hash : "");
}

async function checkVersion() {
  if (!build.version || !/^https?:$/.test(location.protocol)) return;
  const url = new URL(location.href);
  // 每次访问最多自动跳转一次，兼容部署期间首页与版本文件短暂不同步。
  if (url.searchParams.has("_archive")) {
    url.searchParams.delete("_archive");
    history.replaceState(history.state, "", url);
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch("version.json?t=" + Date.now(), {
      cache: "no-store", signal: controller.signal
    });
    if (!response.ok) return;
    const {version} = await response.json();
    if (typeof version !== "string" || !/^[a-f0-9]{12}$/.test(version) || version === build.version) return;
    const target = new URL(location.href);
    target.searchParams.set("_archive", version);
    location.replace(target);
  } catch { /* 网络异常时继续使用当前页面。 */ }
  finally { clearTimeout(timer); }
}
const icon = (symbol, cls = "") => `<svg class="icon ${cls}" aria-hidden="true"><use href="#${symbol}"/></svg>`;
const pad = n => String(n).padStart(2, "0");
const featured = characters.filter(c => c.feature);
const filters = ["全部", "科幻", "奇幻", "校园", "悬疑", "恋爱"];
const profile = $("#profile");
const about = $("#about");
const journal = $("#journal");
const sourceDialog = $("#sources");
const finder = $("#finder");
const infoDialogs = [about, journal, sourceDialog, $("#quiz"), $("#ticket"), finder, $("#birthdays"), $("#colors")];
const query = $("#query");
const sort = $("#sort-by");
const storageKey = "intj-gallery.favorites.v1";
const bookmarkKey = id => "intj-gallery.bookmark.v1." + id;
const bookmarks = new Map();
let favorites = new Set();
let currentPage;
let genre = filters[0];
let slide = 0;
let requestedSlide = 0;
let slideRequest = 0;
let viewed = [];
let currentProfile;
let regionChanged = false;
let toastTimeout;
let shown = [];

try {
  const ids = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(ids)) favorites = new Set(ids);
} catch { /* 收藏仍可在本次浏览中使用。 */ }

function episodeLabel(ep) {
  return choose("第 " + ep + " 集", "Ep. " + ep, "第" + ep + "話");
}

// 只用季和原版集号定位，不保存剧情、筛选条件或分集外链。数据增删后仍只认原来的集数。
function episodeMark(c, group, ep) {
  const episode = episodeLabel(ep);
  return {
    key: JSON.stringify([group.seasonKey, ep]),
    label: stories[c.id].length > 1 ? group.season + " · " + episode : episode
  };
}
for (const c of characters) {
  let saved;
  try { saved = localStorage.getItem(bookmarkKey(c.id)); } catch { continue; }
  if (!saved) continue;
  for (const group of stories[c.id]) {
    for (const [ep] of group.episodes) {
      const mark = episodeMark(c, group, ep);
      if (mark.key === saved) bookmarks.set(c.id, mark);
    }
  }
}

function saveBookmark(c, mark) {
  if (mark) bookmarks.set(c.id, mark);
  else bookmarks.delete(c.id);
  let message = mark
    ? choose("已保存追番书签", "Episode bookmarked", "しおりを保存しました")
    : choose("已移除追番书签", "Bookmark removed", "しおりを削除しました");
  try {
    if (mark) localStorage.setItem(bookmarkKey(c.id), mark.key);
    else localStorage.removeItem(bookmarkKey(c.id));
  } catch {
    message += tr("，仅本次浏览有效");
  }
  if (currentPage === "favorites") renderCollection();
  toast(message);
}

function toast(message) {
  const el = profile.open ? profile.querySelector(".profile-toast") : $("#toast");
  $(".visible[role=status]")?.classList.remove("visible");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove("visible"), 1900);
}

function syncHearts() {
  document.querySelectorAll("[data-heart]").forEach(btn => {
    const id = btn.dataset.heart;
    const selected = favorites.has(id);
    const name = characters.find(c => c.id === id).name;
    const label = (selected ? tr("取消收藏") : tr("收藏")) + name;
    btn.setAttribute("aria-pressed", String(selected));
    btn.setAttribute("aria-label", label);
    btn.title = label;
  });
  // 浏览器前进也能重开一份已移出收藏的推荐，换片时只允许选择仍在收藏的路线。
  const roll = profile.querySelector("#random-next");
  if (roll && currentPage === "favorites") {
    const current = recommendation(currentProfile);
    roll.disabled = !randomPool.some(entry => entry !== current && favorites.has(entry.id));
  }
}

function toggleFavorite(id) {
  const removing = favorites.has(id);
  if (removing) favorites.delete(id);
  else favorites.add(id);
  let feedback = removing ? tr("已取消收藏") : tr("已加入我的收藏");
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch {
    feedback += tr("，仅本次浏览有效");
  }
  if (currentPage === "favorites") renderCollection();
  syncHearts();
  toast(feedback);
}

// 以固定色号为准。深色底上的小字按需混白，实色色块保留原色。
function characterTheme({ themeColor }) {
  const rgb = themeColor.slice(1).match(/../g).map(hex => parseInt(hex, 16));
  function luminance(channels) {
    const [r, g, b] = channels.map(n => n / 255)
      .map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  }
  const ink = luminance(rgb) > .18 ? "#0c0b13" : "#fff";
  let text = rgb;
  for (let step = 1; luminance(text) < .39; step++) {
    text = rgb.map(n => Math.round(n + (255 - n) * step / 100));
  }
  let deep = rgb;
  for (let step = 1; luminance(deep) > .105; step++) {
    deep = rgb.map(n => Math.round(n * (1 - step / 100)));
  }
  return `--deep:rgb(${deep.join(",")});--theme:${themeColor};--bright:rgb(${text.join(",")});--theme-ink:${ink}`;
}

// 复用三张插画，淡入新横幅期间保留原图。
const feature = $("#feature");
const heroImages = featured.map((c, i) => {
  const image = i === 0 ? $("#hero-image") : new Image();
  image.className = "hero-art";
  image.alt = "";
  image.dataset.character = c.id;
  if (i !== 0) image.fetchPriority = "low";
  if (!image.hasAttribute("src")) image.src = artwork("hero-" + c.id);
  if (i !== 0) feature.insertBefore(image, feature.querySelector(".hero-inner"));
  return image;
});

async function showSlide(index) {
  const target = (index + featured.length) % featured.length;
  requestedSlide = target;
  const request = ++slideRequest;
  if (target === slide) {
    feature.removeAttribute("aria-busy");
    return;
  }
  const image = heroImages[target];
  feature.setAttribute("aria-busy", "true");
  if (image.complete && !image.naturalWidth) image.src = artwork("hero-" + featured[target].id);
  try {
    await image.decode();
  } catch {
    if (request !== slideRequest) return;
    requestedSlide = slide;
    feature.removeAttribute("aria-busy");
    toast(tr("特展插画加载失败，请重试"));
    return;
  }
  if (request !== slideRequest) return;
  heroImages[slide].removeAttribute("id");
  image.id = "hero-image";
  slide = target;
  renderSlide();
  feature.removeAttribute("aria-busy");
}

function renderSlide() {
  const c = featured[slide];
  feature.style.cssText = characterTheme(c);
  $("#feature-info").innerHTML = `
    <h1>${c.name}</h1>
    <div class="roman" lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</div>
    <div class="work">${icon("film")}${c.work}<i></i>${c.year}</div>
    <p>${c.feature.join(" <br>")}</p>`;
  $("#feature-heart").dataset.heart = c.id;
  $("#feature-open").href = profileHash(c);
  $("#feature-open").dataset.id = c.id;
  $("#current-slide").textContent = pad(slide + 1);
  $("#track").querySelectorAll("button").forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === slide)));
  syncHearts();
}

// 只接管横幅空白处的单指横滑，保留纵向滚动、双指缩放和按钮点击。
let swipeStart;
feature.addEventListener("pointerdown", event => {
  swipeStart = event.isPrimary && event.pointerType === "touch" && !event.target.closest("button, a")
    ? {x: event.clientX, y: event.clientY, id: event.pointerId} : null;
});
feature.addEventListener("pointercancel", () => { swipeStart = null; });
feature.addEventListener("pointerup", event => {
  if (swipeStart?.id !== event.pointerId) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.6)) step(dx < 0 ? 1 : -1);
});

function normalize(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
}

const searchIndex = new Map(characters.map(c => [
  c.id, normalize([c.name, c.roman, c.roman.split(" ").reverse().join(" "), c.jp,
    c.aliases, c.work, c.year, c.voice, c.id, c.themeColor, ...c.genres].join(" "))
]));

function renderCollection() {
  const keyword = query.value.trim();
  $("#feature").hidden = currentPage !== "home" || !!keyword;
  $("#clear-query").hidden = !query.value;
  $(".searchbox kbd").hidden = !!query.value;
  const previews = currentPage === "upcoming";
  $("#upcoming-page").hidden = !previews;
  $(".archive").hidden = previews;
  clearTimeout(upcomingTimer);
  if (previews) return renderUpcoming();

  const isTimeline = currentPage === "years";
  const isFavorites = currentPage === "favorites";
  const scoped = characters.filter(c => !isFavorites || favorites.has(c.id));
  const emptyShelf = isFavorites && !scoped.length;
  $("#genres").hidden = $(".sorting").hidden = emptyShelf;
  const terms = keyword.split(/\s+/).map(normalize);
  shown = scoped.filter(c => (genre === "全部" || c.genres.includes(genre))
    && terms.every(term => searchIndex.get(c.id).includes(term)));
  $("#random-open").disabled = !starters.some(entry => shown.includes(entry.character));
  $("#random-open").title = $("#random-open").disabled
    ? tr("暂时没有符合条件的入门路线。")
    : choose("从当前列表随机推荐一部", "Pick a title from this list", "この一覧からランダムに1作品を選ぶ");
  if (sort.value === "newest") shown.sort((a, b) => b.year - a.year);
  if (sort.value === "oldest") shown.sort((a, b) => a.year - b.year);
  if (sort.value === "name") shown.sort((a, b) => a.name.localeCompare(b.name, document.documentElement.lang));

  $("#gallery-title").textContent = isTimeline ? tr("作品年表") : isFavorites ? tr("我的收藏") : keyword ? tr("搜索结果") : tr("角色图鉴");
  $("#count").textContent = shown.length;
  $("#count").setAttribute("aria-label", `${shown.length} ${$("#gallery-title").textContent}`);
  $("#sort-label").textContent = sort.selectedOptions[0].text;
  document.querySelectorAll("[data-genre]").forEach(btn => {
    btn.setAttribute("aria-pressed", String(genre === btn.dataset.genre));
  });
  const collection = $("#collection");
  collection.className = isTimeline ? "timeline" : isFavorites ? "wall favorites" : "wall";
  if (!shown.length) {
    collection.innerHTML = `
      <div class="empty">
        ${emptyShelf ? `<div class="empty-portraits" aria-hidden="true">${featured.slice(0, 3).map(medallion).join("")}${icon("heart")}</div>` : icon("search")}
        <h3>${emptyShelf ? tr("还没有收藏的角色") : tr("没有找到匹配的角色")}</h3>
        <p>${emptyShelf ? tr("在角色画像上点亮爱心，就能在这里再见到她。") : tr("试试别的名字，或切换作品类型。")}</p>
        <button id="reset">${emptyShelf ? tr("前往展览大厅") : tr("清除搜索与筛选")}${icon("arrow")}</button>
      </div>`;
    $("#reset").onclick = () => emptyShelf ? location.hash = "home" : resetSearch();
    return;
  }
  collection.innerHTML = shown.map(isTimeline ? timelineEntry : card).join("");
  syncHearts();
}

function heartButton(c) {
  return `<button class="round heart" data-heart="${c.id}">${icon("heart")}</button>`;
}

function medallion(c) {
  return `<span class="medallion"><img src="${artwork(c.id)}" alt="" loading="lazy" width="555" height="693"></span>`;
}

function card(c) {
  const mark = currentPage === "favorites" && bookmarks.get(c.id);
  return `
    <article class="card" style="${characterTheme(c)}">
      <a class="portrait" href="${profileHash(c)}" data-id="${c.id}" aria-haspopup="dialog" aria-label="${c.name} · ${c.work}">
        ${medallion(c)}
        <span class="caption">
          <strong class="${c.name.length > 6 ? "long" : ""}">${c.name}</strong>
          ${currentPage === "favorites" ? `<small lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</small>
          <span>${c.work} · ${c.year}</span>` : `<span>${c.work}</span>`}
        </span>
      </a>
      ${heartButton(c)}
      ${mark ? `<a class="saved-episode" href="${profileHash(c, "episodes")}" data-id="${c.id}" data-section="episodes" data-resume aria-haspopup="dialog" aria-label="${c.name} · ${mark.label}">${icon("bookmark")}${mark.label}</a>` : ""}
    </article>`;
}

function timelineEntry(c, index, entries) {
  const sameYear = entries[index - 1]?.year === c.year;
  return `
    <article class="year-entry${sameYear ? " same-year" : ""}" style="${characterTheme(c)}">
      <a class="year-work" href="${profileHash(c)}" data-id="${c.id}" aria-haspopup="dialog">
        <time>${c.year}</time>
        ${medallion(c)}
        <span class="year-copy">
          <strong>${c.work}</strong>
          <span><b>${c.name}</b> · ${tr(guides[c.id].count)}</span>
        </span>
        <small>${c.genres.map(tr).join(" · ")}</small>
        ${icon("chevron")}
      </a>
      ${heartButton(c)}
    </article>`;
}

function resetSearch() {
  query.value = "";
  genre = "全部";
  renderCollection();
}

// 给窄屏留出输入空间，读屏软件仍会读出完整的搜索范围。
function fitSearchHint() {
  if (query.clientWidth < 120) query.placeholder = choose("搜索", "Search", "検索");
  else if (currentPage === "upcoming") query.placeholder = choose("搜索预告", "Search trailers", "予告を検索");
  else if (lang === "en" && currentPage !== "favorites" && query.clientWidth < 160) query.placeholder = "Title or name";
  else query.placeholder = query.getAttribute("aria-label");
}
new ResizeObserver(fitSearchHint).observe(query);

function showPage(page) {
  currentPage = page;
  document.querySelectorAll("nav a").forEach(a => {
    if (a.dataset.page === currentPage) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  for (const el of [profile, ...infoDialogs]) if (el.open) el.close();
  const timeline = currentPage === "years";
  $(".explore").hidden = currentPage !== "home";
  const randomButton = $("#random-open");
  if (currentPage === "favorites") $("#count").after(randomButton);
  else $(".explore-side").after(randomButton);
  for (const opt of sort.options) opt.hidden = timeline && ["curated", "name"].includes(opt.value);
  sort.value = timeline ? "oldest" : "curated";
  query.setAttribute("aria-label", currentPage === "upcoming" ? tr("搜索预告、角色或作品") : currentPage === "favorites" ? tr("搜索我的收藏") : tr("搜索角色或作品"));
  fitSearchHint();
  resetSearch();
  window.scrollTo(0, 0);
}

// 打开档案只新增一条历史记录。切换角色、栏目直接更新该条，返回即回到原列表。
const galleryTitle = document.title;
function profileHash(c, panel = "bio") {
  return "#profile/" + c.id + (panel === "bio" ? "" : "/" + panel);
}

function readProfile() {
  const route = /^#profile\/([a-z0-9-]+)(?:\/(bio|guide|episodes|endings))?$/.exec(location.hash);
  const character = route && characters.find(c => c.id === route[1]);
  return character ? {character, panel: route[2] || "bio"} : null;
}

function openProfile(c, panel = "bio") {
  history.pushState({fromGallery: currentPage}, "", profileHash(c, panel));
  showProfile(c, shown.includes(c) ? shown : characters, panel);
}

function closeProfile() {
  if (history.state?.fromGallery && readProfile()) {
    history.back();
  } else {
    // 从分享链接直接进入时没有站内前一页，关闭留在展馆。
    history.replaceState(null, "", "#" + currentPage);
    profile.close();
  }
}

function syncRegionUrl() {
  if (!regionChanged) return;
  const url = new URL(location.href);
  if (url.searchParams.get("region") === region) return;
  url.searchParams.set("region", region);
  try { history.replaceState(history.state, "", url); } catch {}
}

function regionControl(id) {
  return `<label class="region-control">
    <span>${choose("观看平台","Streaming","配信地域")}</span>
    <select id="${id}">
      <option value="cn">${choose("中国大陆","Mainland China","中国本土")}</option>
      <option value="global">${choose("海外","International","海外")}</option>
    </select>
  </label>`;
}

function setRegion(value) {
  region = value;
  remember("region", region);
  regionChanged = true;
  syncRegionUrl();
}

function navigate() {
  syncRegionUrl();
  const route = readProfile();
  const hash = route ? history.state?.fromGallery : location.hash.slice(1);
  const page = ["years", "upcoming", "favorites"].includes(hash) ? hash : "home";
  if (currentPage !== page) showPage(page);
  if (route) {
    if (!profile.open || currentProfile !== route.character || $(".reader").dataset.panel !== route.panel) {
      const sequence = recommendation(route.character) ? randomRoster(route.character) : shown.includes(route.character) ? shown : characters;
      showProfile(route.character, sequence, route.panel);
    }
  } else if (profile.open) {
    profile.close();
  }
}

async function copyProfileLink() {
  // 离线阅读也只分享公网地址，不传本地路径、进度和筛选条件。
  const url = new URL($('meta[property="og:url"]').content);
  url.searchParams.set("lang", lang);
  url.searchParams.set("region", region);
  url.hash = profileHash(currentProfile, $(".reader").dataset.panel);
  const box = profile.querySelector(".link-fallback");
  try {
    await navigator.clipboard.writeText(url.href);
    toast(choose("已复制当前档案链接", "Profile link copied", "リンクをコピーしました"));
  } catch {
    if (!box.isConnected) return;
    box.hidden = false;
    box.value = url.href;
    box.select();
    box.onblur = () => { box.hidden = true; };
  }
}

function externalLink(url, text, label) {
  const hint = label ? ` aria-label="${label}" title="${label}"` : "";
  return `<a href="${url}" target="_blank" rel="noopener noreferrer"${hint}>${text}${icon("link")}</a>`;
}

function referenceLink(url, text, source) {
  const notice = choose("新标签页，可能剧透", "New tab, possible spoilers", "新しいタブ・ネタバレ注意");
  return externalLink(url, text, `${text} · ${source} · ${notice}`);
}

function profileReference(c, field) {
  const title = choose(...c.wikipedia[field]);
  if (field === "name" && !title) {
    return referenceLink(`https://bgm.tv/character/${c.bangumi.character}`, c.name, "Bangumi");
  }
  return referenceLink(`https://${lang}.wikipedia.org/wiki/${encodeURI(title.replaceAll(" ", "_"))}`, c[field],
    choose("维基百科", "Wikipedia", "ウィキペディア"));
}

function playLink(id, label, isEpisode = false, platform, title = "", character) {
  const [href, text, info, site] = watchTarget(character ?? currentProfile, id, platform, isEpisode, title);
  const hint = [site, text, label, choose("新标签页，站外可能含剧透", "New tab, possible spoilers", "新しいタブ・ネタバレ注意")].filter(Boolean).join(" · ");
  const destination = character && info && site === "Crunchyroll" ? site + " · " + text : text;
  return `<a class="play-link${info ? " info-link" : ""}" href="${href}" target="_blank" rel="noopener noreferrer" title="${hint}" aria-label="${hint}"><span aria-hidden="true">${info ? "↗" : "▶"}</span>${destination}</a>`;
}

let dailyTimer;
function renderDaily() {
  clearTimeout(dailyTimer);
  const now = new Date();
  const { character: c, wish } = picks.today(characters, now);
  const daily = $("#daily");
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join("-");
  if (daily.querySelector("time")?.dateTime !== date) {
    exhibits.refreshDay(now);
    daily.href = profileHash(c);
    daily.dataset.id = c.id;
    daily.style.cssText = characterTheme(c);
    daily.innerHTML = `${medallion(c)}<span>
      <small>${tr("今日樱桃酒")} <time datetime="${date}">${date.slice(5).replace("-", ".")}</time></small>
      <strong>${c.name}</strong><span>${tr(wish)}</span>
    </span>${icon("chevron")}`;
  }
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  dailyTimer = setTimeout(renderDaily, midnight - now);
}
exhibits.init();
renderDaily();
window.addEventListener("pageshow", renderDaily);
document.addEventListener("visibilitychange", () => { if (!document.hidden) renderDaily(); });

const starters = picks.catalog(characters, guides);
let randomPool = [], lastPick;
function randomRoster(current) {
  const roster = [...new Set(randomPool.map(entry => entry.character))];
  return currentPage === "favorites" ? roster.filter(c => c === current || favorites.has(c.id)) : roster;
}

// 只在当前页面记住候选路线。切换作品沿用同一条历史记录，分享仍是公开的观看顺序。
function recommendation(c) {
  return randomPool.find(entry => entry.character === c && entry.title === history.state?.starter);
}

function recommend(entries, character) {
  if (currentPage === "favorites") entries = entries.filter(entry => favorites.has(entry.id));
  const pool = character ? entries.filter(entry => entry.character === character) : entries;
  const entry = picks.random(pool, lastPick);
  if (!entry) return;
  randomPool = entries;
  lastPick = entry;
  const action = profile.open ? "replaceState" : "pushState";
  history[action]({fromGallery: currentPage, starter: entry.title}, "", profileHash(entry.character, "guide"));
  showProfile(entry.character, randomRoster(entry.character), "guide");
}

$("#random-open").onclick = () => {
  recommend(shown.flatMap(c => starters.filter(entry => entry.character === c)));
};

const finderControls = [
  ["genre", "题材", filters.slice(1).map(g => [g, tr(g)])],
  ["length", "入门篇幅", Object.entries(picks.lengths).map(([key, label]) => [key, tr(label)])],
  ["time", "可用时间", [5, 15, 25, 30, 60, 90, 120, 150].map(n => [n, n + choose(" 分钟", " min", "分")])],
  ["taste", "观看偏好", picks.tastes.map(t => [t, tr(t)])]
];
$("#finder-market").innerHTML = regionControl("finder-region");
$("#finder-controls").innerHTML = finderControls.map(([key, label, options]) => `
  <label>${tr(label)}<select id="finder-${key}">
    <option value="">${tr("不限")}</option>
    ${options.map(([value, name]) => `<option value="${value}">${name}</option>`).join("")}
  </select></label>`).join("");

function starterLink({character, row: [title, , , , , id, platform]}) {
  return playLink(id, character.work + " · " + tr(title), false, platform, title, character);
}

function starterText(entry, time = 0) {
  const { character: c, reason, start, row: [title, info, year, duration] } = entry;
  const runtime = typeof duration === "number" ? choose("整片约 ", "~", "全編約") + duration + choose(" 分钟", " min total", "分") : tr(duration);
  const edition = title === c.originalWork ? tr(info) : tr(title) + " · " + tr(info);
  const n = time ? picks.fits(entry, time) : 0;
  const session = n > 1 ? choose(` · 这次约看 ${n} 集`, ` · Time for ~${n} episodes`, `・今回は約${n}話`) : "";
  return `<small class="starter-meta">${year} · ${edition} · ${runtime}${session}</small>
    <p>${tr(reason)}</p>
    <p class="starter-order"><b>${tr("入门顺序")}</b> ${tr(start)}</p>`;
}

function starterItem(entry, time) {
  const c = entry.character;
  return `<article style="${characterTheme(c)}">
    ${medallion(c)}
    <div class="starter-copy">
      <h3>${c.work}</h3>
      ${starterText(entry, time)}
      <div class="starter-links">
        <a href="${profileHash(c, "guide")}" data-id="${c.id}" data-section="guide" aria-haspopup="dialog">${tr("观看顺序")} ${icon("arrow")}</a>
        ${starterLink(entry)}
      </div>
    </div>
  </article>`;
}

function renderFinder(linksOnly = false) {
  $("#finder-region").value = region;
  const filters = Object.fromEntries(finderControls.map(([key]) => [key, $("#finder-" + key).value]));
  const results = $("#finder-results");
  const entries = picks.select(starters, filters);
  if (linksOnly) {
    results.querySelectorAll(".play-link").forEach((link, i) => link.outerHTML = starterLink(entries[i]));
    return;
  }
  $("#finder-count").textContent = choose("入门路线", "Matches", "入門ルート") + " · " + entries.length;
  $("#finder-random").disabled = !entries.length;
  $("#finder-random").onclick = () => recommend(entries);
  results.scrollTop = 0;
  if (entries.length) {
    results.innerHTML = entries.map(entry => starterItem(entry, filters.time)).join("");
    return;
  }
  const alternatives = finderControls.filter(([key]) =>
    filters[key] && picks.select(starters, {...filters, [key]: ""}).length);
  results.innerHTML = `<div class="finder-empty">
    <p>${tr("暂时没有符合条件的入门路线。")}</p>
    ${alternatives.map(([key, label]) => `<button data-relax="${key}">${tr(label)} · ${tr("不限")}</button>`).join("")}
    <button data-relax="">${tr("重置筛选")}</button>
  </div>`;
  for (const btn of results.querySelectorAll("button")) {
    btn.onclick = () => {
      const key = btn.dataset.relax;
      if (!key) return $("#finder-reset").click();
      const input = $("#finder-" + key);
      input.value = "";
      input.focus();
      renderFinder();
    };
  }
}
$("#finder-reset").onclick = () => {
  for (const [key] of finderControls) $("#finder-" + key).value = "";
  $("#finder-genre").focus();
  renderFinder();
};
$("#finder-controls").onchange = () => renderFinder();
$("#finder-region").onchange = event => {
  setRegion(event.target.value);
  renderFinder(true);
};
$("#finder-open").onclick = () => {
  renderFinder();
  finder.showModal();
  finder.scrollTop = 0;
  $("#finder-title").focus({preventScroll: true});
};

function tvStatus(guide) {
  if (guide.extras?.some(row => row[4] === "连载中")) return tr("新一季连载中");
  if (guide.extras?.some(row => row[4] === "已开播")) return tr("新一季已开播");
  return tr(guide.order.some(row => row[4] === "连载中") ? "TV 正篇连载中" : "收录的 TV 季均已完结");
}

function formatSummary(guide, includeStatus = true) {
  const labels = guide.count === "TV 长篇连载" ? guide.formats : [guide.count, ...guide.formats];
  const summary = labels.map(label => label === "编号剧场版"
    ? choose(`编号剧场版 ${guide.films.length} 部`, `${guide.films.length} numbered films`, `劇場版${guide.films.length}作`)
    : tr(label));
  if (includeStatus) summary.unshift(tvStatus(guide));
  return `<span class="format-summary">${summary.map(label => `<span>${label}</span>`).join("")}</span>`;
}

function listHeading(label, count, guide) {
  return `<div class="guide-heading">
    <h3>${label} <span>${count}</span></h3>
    <small>${tvStatus(guide)}</small>
  </div>`;
}

function trailerSchedule(label, date) {
  if (label === "已取消") return tr(label);
  const prefix = label ? tr(label) + " · " : "";
  if (!date) return prefix + tr("待定档");
  const season = date.match(/^(\d{4})-(春|夏|秋|冬)$/);
  if (season) {
    const [year, name] = season.slice(1);
    return prefix + choose(year + " 年" + name + "季", tr(name + "季") + " " + year, year + "年" + name);
  }
  const timed = date.includes("T");
  // 电视台的下集预告会轮换，播出后不再沿用旧档期。
  if (timed && Date.now() >= Date.parse(date)) return tr("最新时间见电视台预告页");
  const options = { year: "numeric", timeZone: "Asia/Tokyo" };
  if (date.length > 4) options.month = "short";
  if (date.length > 7) options.day = "numeric";
  if (timed) Object.assign(options, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const formatted = new Date(date).toLocaleString(lang, options);
  return `${prefix}<time datetime="${date}">${formatted}${timed && label ? " JST" : ""}</time>`;
}

function trailerStart(date) {
  if (/^\d{4}-\d\d-\d\d$/.test(date)) return Date.parse(date + "T00:00:00+09:00");
  return date?.includes("T") ? Date.parse(date) : Infinity;
}

// 模糊档期排在同一时段的明确日期之后，仅用于排序，不用来判断是否已播。
function trailerOrder([, , , label, date, status]) {
  if (!date || label === "已延期" || status === "已延期") return Infinity;
  const start = trailerStart(date);
  if (Number.isFinite(start)) return start;
  const [year, period] = date.split("-");
  const month = {冬:3, 春:6, 夏:9, 秋:12}[period] ?? Number(period || 12);
  return Date.UTC(Number(year), month, 1, -9) - (period ? 2 : 1);
}

function groupTrailers(trailers, now) {
  const upcoming = [], history = [];
  let nextChange = Infinity;
  for (const entry of trailers) {
    const [, format, video, label, date, status] = entry;
    if (status === "已取消" || label === "已取消") continue;
    // 只公布年、季或月时等待明确档期，不推算首日。
    const start = trailerStart(date);
    const delayed = status === "已延期" || label === "已延期";
    const released = ["已上映","已开播","已播出","已发行","连载中","已完结"].includes(status);
    if (!delayed && (released || start <= now)) {
      // ytv 的链接随下集轮换，并非可回看的旧视频。
      if (video === "https://www.ytv.co.jp/conan/trailer/") continue;
      const actual = format === "剧场版" ? "日本上映" : format === "OVA" ? "日本发行" : "日本首播";
      history.push([entry[0], format, video, actual, date, status]);
    } else {
      upcoming.push(entry);
      if (!delayed && start < nextChange) nextChange = start;
    }
  }
  upcoming.sort((a,b) => trailerOrder(a) - trailerOrder(b));
  history.sort((a,b) => (b[4] ?? "").localeCompare(a[4] ?? ""));
  return {upcoming, history, nextChange};
}

function trailerLink(video) {
  return video.startsWith("https://") ? [video, "ytv"] : ["https://www.youtube.com/watch?v=" + video, "YouTube"];
}

const upcomingList = $("#upcoming-list");
let upcomingTimer;
function renderUpcoming() {
  clearTimeout(upcomingTimer);
  const terms = query.value.trim().split(/\s+/).map(normalize);
  const owners = new Map();
  for (const c of characters) {
    for (const row of guides[c.id].trailers) {
      const [title, format, , , date] = row;
      if (format === "TV 单集") continue;
      const text = searchIndex.get(c.id) + normalize([title, tr(title), tr(format), date || tr("待定档")].join(" "));
      if (terms.every(term => text.includes(term))) owners.set(row, c);
    }
  }
  const {upcoming, nextChange} = groupTrailers(owners.keys(), Date.now());
  shown = [...new Set(upcoming.map(row => owners.get(row)))];
  $("#upcoming-count").textContent = upcoming.length;

  upcomingList.innerHTML = upcoming.map(row => {
    const c = owners.get(row);
    const [title, format, video, label, date, status] = row;
    const [href, platform] = trailerLink(video);
    const delayed = label === "已延期" || status === "已延期";
    const fullTitle = tr(title);
    // 仅在译名以完整作品名开头时，才把季数或副标题另起一行。
    const subtitle = fullTitle.startsWith(c.work + " ")
      ? fullTitle.slice(c.work.length).replace(/^ (?:· )?/, "") : "";
    return `<li class="upcoming-item" style="${characterTheme(c)}">
        <span class="upcoming-date">${delayed ? tr("已延期") : trailerSchedule("", date)}</span>
        <a class="upcoming-profile" href="${profileHash(c)}" data-id="${c.id}" aria-haspopup="dialog" aria-label="${tr("查看档案")} · ${c.name}" title="${tr("查看档案")} · ${c.name}">${medallion(c)}</a>
        <strong>${subtitle ? `${c.work} <span>${subtitle}</span>` : fullTitle}</strong>
        <small>${c.name} · ${tr(format)}</small>
        <a class="trailer-link" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${choose("观看预告", "Watch trailer", "予告を見る")} · ${fullTitle} · ${platform} · ${tr("站外视频可能含剧透")}">
          <span aria-hidden="true">▶</span> ${choose("观看预告", "Watch trailer", "予告を見る")} · ${platform} ${icon("link")}
        </a>
    </li>`;
  }).join("");
  if (!upcoming.length) {
    const message = query.value.trim() ? tr("没有匹配的预告") : tr("暂无即将播出的预告");
    upcomingList.innerHTML = `<li class="empty">${icon("film")}<h3>${message}</h3></li>`;
  }
  if (Number.isFinite(nextChange)) {
    upcomingTimer = setTimeout(renderUpcoming, Math.min(2147483647, Math.max(0, nextChange - Date.now())));
  }
}

function trailerSection(key, label, entries, open) {
  if (!entries.length) return "";
  return `<details class="supplement trailers" data-section="${key}"${open ? " open" : ""}>
    <summary><span>${tr(label)} · ${entries.length}</span><small>${tr("站外视频可能含剧透")}</small>${icon("chevron")}</summary>
    ${entries.map(([title, format, video, label, date]) => {
      const [href, platform] = trailerLink(video);
      return `<a href="${href}" target="_blank" rel="noopener noreferrer">
        <span><span class="trailer-heading">
          <span class="trailer-format">${tr(format)}</span>
          <span class="trailer-title">${tr(title)}</span>
        </span>
          <span class="trailer-date">${trailerSchedule(label, date)}</span></span>
        <small>${platform} ↗</small>
      </a>`;
    }).join("")}
  </details>`;
}

let trailerTimer;
function renderTrailers(container, guide) {
  clearTimeout(trailerTimer);
  const {upcoming, history, nextChange} = groupTrailers(guide.trailers, Date.now());
  const opened = key => container.querySelector(`[data-section="${key}"]`)?.open;
  container.innerHTML = trailerSection("upcoming", "即将播出", upcoming, opened("upcoming") ?? true)
    + trailerSection("history", "历史预告", history, opened("history") ?? false);
  if (Number.isFinite(nextChange)) {
    // 浏览器定时器有上限。仅重绘预告，保持剧集进度和剧透开合。
    trailerTimer = setTimeout(() => renderTrailers(container, guide),
      Math.min(2147483647, Math.max(0, nextChange - Date.now())));
  }
}

function showGuide(body, c) {
  const guide = guides[c.id];
  const entry = recommendation(c);
  const alternate = entry && entry.row !== guide.order[0];
  const rows = entries => `<ol class="guide-list">${entries.map(([title, info, year, duration, status, id, platform], i) => `
      <li><span class="sequence">${pad(i + 1)}</span>
        <div>
          <div class="guide-title"><strong>${tr(title)}</strong><span>${year ? year + choose(" 年", "", "年") : status === "已取消" ? "" : tr("待定档")}</span><span class="release-status">${tr(status)}</span></div>
          <small>${region === "global" && title === "灰原哀初登场" ? choose("选看 · 原版 129", "Optional · Ep. 129", "任意・第129話") : tr(info)}${duration ? `<span class="runtime">${typeof duration === "number" ? choose("约 ", "~", "約") + duration + choose(" 分钟", " min", "分") : tr(duration)}</span>` : ""}</small>
        </div>
        ${playLink(id, c.work + " · " + tr(title), false, platform, title)}
      </li>`).join("")}</ol>`;
  const supplement = (label, entries) => entries?.length
    ? `<details class="supplement" data-section="${label}"><summary>${label} · ${entries.length}${choose(" 项","","件")}${icon("chevron")}</summary>${rows(entries)}</details>` : "";
  body.innerHTML = `
    ${entry ? `<div class="random-pick" role="region" aria-label="${tr("今天看什么？")} · ${c.work}">
      ${starterText(entry, finder.open ? $("#finder-time").value : 0)}
      <div class="starter-links">${starterLink(entry)}<small>${tr("外部平台可能含剧透，播放受地区与会员限制。")}</small></div>
    </div>` : ""}
    ${listHeading(tr(alternate ? "常规观看顺序" : "推荐观看顺序"), guide.order.length, guide)}
    ${formatSummary(guide, false)}
    <p class="guide-note">${tr(guide.note)}</p>
    ${rows(guide.order)}
    <div class="trailer-sections"></div>
    ${supplement(tr("编号剧场版 · 按上映顺序"), guide.films)}
    ${supplement(tr("少年 Sunday OVA · 按发行顺序"), guide.ovas)}
    ${supplement(tr("补充片单与发行信息"), guide.extras)}
    <small class="watch-note">${tr("年份按日本首播或首发时间标注，时长按正片估算，各平台剪辑可能不同。▶ 前往播放平台，地区和会员限制以平台为准。↗ 查看发行或作品资料。站外可能含剧透。")}</small>`;
  renderTrailers(body.querySelector(".trailer-sections"), guide);
}

function typeSource(url) {
  const domain = new URL(url).hostname.replace(/^www\./, "");
  return ({
    "personality-database.com": "Personality Database",
    "blonderj.wordpress.com": "Blonde RJ",
    "typologycentral.com": "Typology Central",
    "mypersonality.net": "MyPersonality",
    "comingsoon.net": "ComingSoon"
  })[domain] || domain;
}

function biography(c) {
  const count = stories[c.id].reduce((sum, group) => sum + group.episodes.length, 0);
  const mark = bookmarks.get(c.id);
  return `
    <h3 class="reading-title">${tr("角色简介")}
      <span class="bangumi-links">Bangumi
        ${referenceLink(`https://bgm.tv/subject/${c.bangumi.subject}`, choose("作品档案", "Anime", "作品情報"), `Bangumi · ${c.work}`)}
        ${referenceLink(`https://bgm.tv/person/${c.bangumi.person}`, choose("声优档案", "Voice actor", "声優情報"), `Bangumi · ${c.voice}`)}
      </span>
    </h3>
    <p>${c.bio}</p>
    <h3 class="reading-title">${tr("INTJ 解读")} <span>${tr("参考")} ${externalLink(c.typeUrl, typeSource(c.typeUrl))} · ${tr("可能剧透")}</span></h3>
    <p>${c.reading}</p>
    <button class="guide-shortcut" data-panel="guide">
      <span class="format-title">${tr("作品构成")}<span>${tr("推荐观看顺序")} ${icon("chevron")}</span></span>
      ${formatSummary(guides[c.id])}
    </button>
    ${c.watch?.length ? `<div class="watch-links" role="group" aria-label="${tr("正版观看")}">
      ${platforms(c).map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer"
        aria-label="${name} · ${c.work}"><span aria-hidden="true">${url.includes("search") || url.includes("amazon.co.jp/s?") || url === shellGuide ? "↗" : "▶"}</span>${name}${icon("link")}</a>`).join("")}
    </div>
    <small class="watch-note">${tr("播放权限因地区和会员资格而异 · 站外可能含剧透")}</small>` : ""}
    <button class="story-cta" data-panel="episodes"${mark ? " data-resume" : ""}>
      ${icon(mark ? "bookmark" : "path")}<span>${mark ? choose("回到书签", "Go to bookmark", "しおりへ移動") : tr("沿时间线看她的故事")}<small>${mark ? mark.label : count + choose(" 集精选 · 剧情默认隐藏"," episodes · Spoilers hidden","話を厳選・ネタバレ非表示")}</small></span>${icon("arrow")}
    </button>`;
}

// 未打开的剧情不放进页面，避免浏览器查找、读屏或预览时意外显示。
function disclosure(label, content, expanded = false) {
  const item = document.createElement("div");
  item.className = "disclosure";
  const toggle = document.createElement("button");
  toggle.className = "reveal";
  item.append(toggle);
  function display(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.innerHTML = `<span>${label}</span>${open ? "" : icon("off")}${icon("chevron", "down")}`;
    if (open) item.insertAdjacentHTML("beforeend", `<div class="revelation">${content()}</div>`);
    else item.querySelector(".revelation")?.remove();
  }
  display(expanded);
  toggle.onclick = () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    display(open);
    if (open) item.scrollIntoView({block: "nearest"});
  };
  return item;
}

function showEndings(body, c) {
  body.innerHTML = `<p class="spoiler-note">${icon("off")}${tr("含结局剧透。点选一个版本，只展开该版本。")}</p>`;
  for (const [title, ending, url] of c.endings) {
    body.append(disclosure(title, () => `<p>${ending}</p>${externalLink(url, tr("剧情资料"))}`));
  }
}

function showEpisodes(body, c) {
  const seasons = stories[c.id];
  const count = seasons.reduce((sum, group) => sum + group.episodes.length, 0);
  const removeLabel = choose("移除书签", "Remove bookmark", "しおりを削除");
  const markLabel = choose("看到这里", "Bookmark this episode", "ここにしおりを付ける");
  body.innerHTML = `
    ${listHeading(choose("精选剧集", "Selected episodes", "厳選エピソード"), count, guides[c.id])}
    <div class="bookmark-row" hidden>
      <button class="jump-to-mark">${icon("bookmark")}<span></span>${icon("arrow")}</button>
      <button class="clear-mark" title="${removeLabel}" aria-label="${removeLabel}">${icon("close")}</button>
    </div>
    <div class="episode-controls">
      <div class="episode-hint">
        <span>${icon("off")}${tr("点集数单独展开")}</span>
        <button class="hide-all">${tr("全部隐藏")}</button>
      </div>
      <div class="episode-actions">
        <label><select id="until" aria-label="${tr("按进度展开至所选集数")}"><option value="">${tr("按进度展开")}</option></select>${icon("chevron", "down")}</label>
        <label><select id="by-event" aria-label="${tr("按事件找集，含剧透")}"><option value="">${tr("按事件找集 · 剧透")}</option></select>${icon("chevron", "down")}</label>
      </div>
    </div>
    <div class="episode-list"></div>
    <div class="trailer-sections"></div>`;
  renderTrailers(body.querySelector(".trailer-sections"), guides[c.id]);
  const until = body.querySelector("#until");
  const byEvent = body.querySelector("#by-event");
  const list = body.querySelector(".episode-list");
  const marks = [];
  for (const section of seasons) {
    const group = document.createElement("optgroup");
    group.label = section.season;
    for (const [ep] of section.episodes) {
      const mark = episodeMark(c, section, ep);
      marks.push(mark);
      group.append(new Option(mark.label, String(marks.length)));
    }
    until.append(group);
  }
  // 所有人共用相同的事件菜单，不用可选项或数量提前暗示剧情。
  for (const tag of storyTags) byEvent.add(new Option(tr(tag), tag));

  const destinations = [];
  const savedRow = body.querySelector(".bookmark-row");
  const jump = savedRow.querySelector(".jump-to-mark");
  function syncMarks() {
    const saved = bookmarks.get(c.id);
    savedRow.hidden = !saved;
    jump.querySelector("span").textContent = saved
      ? choose("回到书签", "Go to bookmark", "しおりへ移動") + " · " + saved.label : "";
    for (const button of list.querySelectorAll(".mark-episode")) {
      const mark = marks[button.dataset.order];
      const active = saved?.key === mark.key;
      button.setAttribute("aria-pressed", String(active));
      button.title = (active ? removeLabel : markLabel) + " · " + mark.label;
      button.setAttribute("aria-label", button.title);
    }
  }
  function setMark(mark) {
    saveBookmark(c, mark);
    syncMarks();
  }
  savedRow.querySelector(".clear-mark").onclick = () => {
    setMark(null);
    until.focus({preventScroll: true});
  };
  jump.onclick = () => {
    // 定位只滚动，不恢复上一次展开过的剧情。
    if (byEvent.value) {
      until.value = byEvent.value = "";
      refresh();
    }
    const row = list.querySelector('.mark-episode[aria-pressed="true"]')?.closest(".disclosure");
    if (!row) return;
    const button = row.querySelector(".reveal");
    button.focus({preventScroll: true});
    const bounds = button.getBoundingClientRect();
    const controls = body.querySelector(".episode-controls").getBoundingClientRect();
    const header = profile.querySelector(".identity").getBoundingClientRect();
    const bottom = Math.min(body.getBoundingClientRect().bottom, profile.getBoundingClientRect().bottom);
    if (bounds.top < Math.max(header.bottom, controls.bottom) || bounds.bottom > bottom) {
      row.scrollIntoView({block: "center"});
    }
  };
  function refresh() {
    destinations.length = 0;
    list.replaceChildren();
    let index = 0;
    for (const {season, source, episodes, playback, platformNumbers} of seasons) {
      const group = document.createElement("section");
      group.className = "episode-group";
      group.innerHTML = `<h3>${season}</h3>`;
      for (const [ep, types, title, description, url] of episodes) {
        index++;
        const tags = types.split(" ");
        if (byEvent.value && (!tags.includes(byEvent.value) || (until.value && index > Number(until.value)))) continue;
        const label = episodeLabel(ep);
        const entry = disclosure(label, () => `
          <div class="scene-title">
            <strong>${title}</strong>${tags.map(t => `<span>${tr(t)}</span>`).join("")}
          </div>
          <p>${description}</p>${externalLink(url || source, tr("分集资料 · 站外含剧透"))}`,
          !byEvent.value && index <= Number(until.value));
        const number = platformNumbers?.[ep];
        const header = document.createElement("div");
        header.className = "episode-row";
        const bookmark = document.createElement("button");
        const mark = marks[index - 1];
        bookmark.className = "mark-episode";
        bookmark.dataset.order = index - 1;
        bookmark.innerHTML = icon("bookmark");
        bookmark.onclick = () => setMark(bookmarks.get(c.id)?.key === mark.key ? null : mark);
        header.append(entry.querySelector(".reveal"), bookmark);
        entry.prepend(header);
        const work = c.id === "kyoko" && season !== seasons[0].season ? "弹丸论破 3"
          : c.id === "kurisu" && season === seasons[2].season ? "命运石之门 0" : c.originalWork;
        const updateLink = () => {
          header.querySelector(".play-link")?.remove();
          entry.querySelector(".split-number")?.remove();
          header.insertAdjacentHTML("beforeend", playLink(playback[ep], `${c.work} · ${season} · ${label}`, true, undefined, work));
          if (number && region === "cn") header.insertAdjacentHTML("afterend", `<small class="split-number">Bilibili · ${number}</small>`);
        };
        updateLink();
        destinations.push(updateLink);
        group.append(entry);
      }
      if (group.childElementCount > 1) list.append(group);
    }
    if (!list.childElementCount) {
      list.innerHTML = `<p class="no-events">${tr("当前范围内没有匹配的记录。")}<br>${tr("换个事件，或点「全部隐藏」返回完整时间线。")}</p>`;
    }
    syncMarks();
    body.scrollTop = 0;
    body.querySelector(".episode-hint span").innerHTML = byEvent.value
      ? `${icon("path")}${until.value ? tr("仅查进度内的集数") : tr("仅列匹配集数")}`
      : until.value ? `${icon("path")}${tr("已展开至所选集数")}` : `${icon("off")}${tr("点集数单独展开")}`;
  }
  until.onchange = () => {
    if (until.value) saveBookmark(c, marks[Number(until.value) - 1]);
    refresh();
  };
  byEvent.onchange = refresh;
  body.querySelector(".hide-all").onclick = () => {
    until.value = byEvent.value = "";
    refresh();
  };
  refresh();
  return () => destinations.forEach(update => update());
}

let updateEpisodeLinks;
function switchPanel(panel, focus = false) {
  clearTimeout(trailerTimer);
  const body = profile.querySelector(".profile-body");
  const reader = profile.querySelector(".reader");
  reader.dataset.panel = panel;
  const selected = profile.querySelector(`.profile-tabs [data-panel="${panel}"]`);
  document.title = `${currentProfile.name} · ${selected.textContent} | ${galleryTitle}`;
  profile.querySelector(".link-fallback").hidden = true;
  for (const tab of profile.querySelectorAll(".profile-tabs button")) {
    tab.setAttribute("aria-pressed", String(tab === selected));
  }
  updateEpisodeLinks = null;
  if (panel === "episodes") updateEpisodeLinks = showEpisodes(body, currentProfile);
  else if (panel === "guide") showGuide(body, currentProfile);
  else if (panel === "endings") showEndings(body, currentProfile);
  else body.innerHTML = biography(currentProfile);
  body.scrollTop = 0;
  if (focus) {
    selected.focus({preventScroll: true});
    if (reader.scrollHeight > reader.clientHeight) {
      const offset = profile.querySelector(".profile-art").offsetHeight;
      reader.scrollTop = reader.scrollHeight - reader.clientHeight >= offset - 1 ? offset : 0;
    }
  }
}

function showProfile(c, sequence, panel = "bio") {
  if (sequence) viewed = [...sequence];
  currentProfile = c;
  const motif = profileBackdrop(c.id);
  const entry = recommendation(c);
  const copyLabel = choose("复制当前档案链接", "Copy link to this section", "この欄のリンクをコピー");
  const nameLink = profileReference(c, "name");
  profile.style.cssText = characterTheme(c);
  profile.innerHTML = `
    <button class="round dismiss" aria-label="${tr("关闭档案")}" autofocus>${icon("close")}</button>
    <div class="reader">
      <div class="profile-art">
        ${motif.base}
        ${heartButton(c)}
        <div class="profile-frame">${motif.top}${medallion(c)}</div>
        <h2 id="profile-title" class="${c.name.length > 6 ? "long" : ""}">${nameLink}</h2>
        <div class="roman" lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</div>
        <div class="identity-meta">
          <span class="theme-color">${tr("主题色")} <code>${c.themeColor}</code></span>
          <span class="color-source">${externalLink(c.colorSource, tr("取色来源 · 可能剧透"))}</span>
        </div>
        <button id="profile-ticket" aria-haspopup="dialog">${icon("ticket-icon")}${tr("领取纪念票")}</button>
      </div>
      <section class="details">
        <div class="identity">
          <div class="work">
            <div class="work-title">${icon("film")}${profileReference(c, "work")}
              <button class="copy-link" title="${copyLabel}" aria-label="${copyLabel}">${icon("chain")}</button>
            </div>
            <div class="facts">
              <span class="mobile-name">${nameLink}</span>
              <span>${c.year}${choose(c.id === "motoko" ? " 年上映" : " 年开播", "", "年公開")}</span>
              <span class="cast">${choose("日语配音　","Voice (JP) · ","声　")}${profileReference(c, "voice")}</span>
            </div>
          </div>
          ${regionControl("region")}
          <input class="link-fallback" type="text" readonly hidden aria-label="${copyLabel}">
          <div class="profile-tabs" role="group" aria-label="${tr("档案栏目")}">
            <button data-panel="bio">${tr("角色档案")}</button>
            <button data-panel="guide">${tr("观看顺序")}</button>
            <button data-panel="episodes">${tr("剧集时间线")}</button>
            <button data-panel="endings">${tr("故事结局")}</button>
          </div>
          ${entry ? `<div class="random-head">
            <strong>${icon("shuffle-icon")} ${tr("今天看什么？")}</strong>
            ${viewed.length > 1 || randomPool.some(route => route.character === c && route !== entry)
              ? `<button id="random-next">${tr(viewed.length > 1 ? "换一部" : "换条路线")} ${icon("arrow")}</button>`
              : `<small>${tr("仅此一条路线")}</small>`}
          </div>` : ""}
        </div>
        <div class="profile-body"></div>
      </section>
      ${viewed.length > 1 ? `<div class="profile-nav">
        <button class="prev">${icon("chevron")}${tr("上一位")}</button>
        <span>${pad(viewed.indexOf(c) + 1)} / ${pad(viewed.length)}</span>
        <button class="next">${tr("下一位")}${icon("chevron")}</button>
      </div>` : ""}
    </div>
    <div class="profile-toast" role="status"></div>`;
  profile.querySelector(".copy-link").onclick = copyProfileLink;
  const roll = profile.querySelector("#random-next");
  if (roll) roll.onclick = () => {
    recommend(randomPool);
    $("#random-next")?.focus({preventScroll: true});
  };
  const picker = profile.querySelector("#region");
  picker.value = region;
  picker.onchange = () => {
    setRegion(picker.value);
    if (finder.open) renderFinder(true);
    const panel = profile.querySelector(".profile-tabs [aria-pressed=true]").dataset.panel;
    if (panel === "endings") return;
    const body = profile.querySelector(".profile-body");
    const scroll = body.scrollTop;
    if (panel === "episodes") updateEpisodeLinks();
    else if (panel === "guide") {
      const opened = new Map([...body.querySelectorAll("details")].map(el => [el.dataset.section, el.open]));
      showGuide(body, c);
      body.querySelectorAll("details").forEach(el => el.open = opened.get(el.dataset.section) ?? el.open);
    } else switchPanel(panel);
    body.scrollTop = scroll;
  };
  syncHearts();
  if (!profile.open) profile.showModal();
  else profile.querySelector(".dismiss").focus({preventScroll: true});
  switchPanel(panel, panel !== "bio");
  profile.scrollTop = 0;
}

function step(delta) {
  if (infoDialogs.some(dialog => dialog.open && dialog.contains(document.activeElement))) return;
  if (profile.open) {
    if (viewed.length > 1) {
      const next = viewed[(viewed.indexOf(currentProfile) + delta + viewed.length) % viewed.length];
      if (recommendation(currentProfile)) return recommend(randomPool, next);
      history.replaceState(history.state, "", profileHash(next));
      showProfile(next);
    }
  } else if (!$("#feature").hidden && $("#feature").getBoundingClientRect().bottom > 110) {
    showSlide(requestedSlide + delta);
  }
}

$("#genres").innerHTML = filters.map(g => `<button data-genre="${g}">${tr(g)}</button>`).join("");
function sourceLink(c, url) {
  return `<span class="source-entry" style="${characterTheme(c)}">${externalLink(url, medallion(c) + `<span>${c.name}</span>`)}</span>`;
}

const sources = new Map();
for (const c of characters) {
  const name = typeSource(c.typeUrl);
  if (!sources.has(name)) sources.set(name, []);
  sources.get(name).push(sourceLink(c, c.typeUrl));
}
$("#type-sources").innerHTML = [...sources].map(([name, links]) =>
  `<div><dt>${name}</dt><dd class="source-links">${links.join("")}</dd></div>`).join("");
// 雪乃和蝴蝶忍的肖像与主题色取自不同页面。
const portraitSources = {
  yukino: "https://oregairu.mages.co.jp/2nd/character/yukinoshitayukino/",
  shinobu: "https://game.kimetsu.com/hinokami/character/"
};
$("#art-sources").innerHTML = characters.map(c => sourceLink(c, portraitSources[c.id] || c.colorSource)).join("");
$(".about-sky").src = artwork("hero-homura");
$("#about-open").onclick = () => {
  about.showModal();
  $(".about-reader").scrollTop = 0;
};
$("#sources-open").onclick = () => {
  sourceDialog.showModal();
  sourceDialog.querySelector("section").scrollTop = 0;
};
const journalLists = [$("#visitor-log"), $("#developer-log")];
const journalSwitch = $("#journal-switch");
function showJournal(developer) {
  journalLists[0].hidden = developer;
  journalLists[1].hidden = !developer;
  $("#journal-title span").textContent = developer ? tr("开发者日志") : tr("馆藏日志");
  journalSwitch.textContent = developer ? tr("← 返回馆藏日志") : tr("开发者日志 →");
}
journalSwitch.onclick = () => {
  showJournal(journalLists[1].hidden);
  $("#journal-title").focus({preventScroll: true});
};
$("#journal-open").onclick = () => {
  showJournal(false);
  journal.showModal();
  for (const list of journalLists) {
    list.querySelectorAll("details").forEach((day, i) => day.open = i === 0);
    list.scrollTop = 0;
  }
};
$("#back-top").onclick = () => window.scrollTo(0, 0);
$("#clear-query").onclick = () => {
  query.value = "";
  renderCollection();
  query.focus();
};
query.oninput = () => {
  window.scrollTo(0, 0);
  renderCollection();
};
sort.onchange = renderCollection;
document.addEventListener("click", event => {
  const btn = event.target.closest("button, a");
  if (!btn) return;
  if (btn.matches("a") && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  const data = btn.dataset;
  if (data.page && data.page === currentPage) {
    event.preventDefault();
    showPage(currentPage);
  }
  if (data.id) {
    event.preventDefault();
    openProfile(characters.find(c => c.id === data.id), data.section);
  }
  if (data.panel) {
    history.replaceState(history.state, "", profileHash(currentProfile, data.panel));
    switchPanel(data.panel, true);
  }
  if (data.resume !== undefined) profile.querySelector(".jump-to-mark").click();
  if (data.heart) toggleFavorite(data.heart);
  if (data.index !== undefined) showSlide(Number(data.index));
  if (data.genre) {
    genre = data.genre;
    renderCollection();
  }
  if (btn.classList.contains("prev")) step(-1);
  if (btn.classList.contains("next")) step(1);
  if (btn.classList.contains("dismiss")) dismiss(btn.closest("dialog"));
});

function dismiss(modal) {
  if (modal === profile) closeProfile();
  else modal.close();
}

profile.addEventListener("cancel", event => {
  event.preventDefault();
  closeProfile();
});
for (const modal of [...infoDialogs, profile]) {
  modal.addEventListener("click", e => {
    if (e.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dismiss(modal);
  });
}

document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.target === query) {
    if (e.key === "Escape") {
      e.preventDefault();
      query.value = "";
      renderCollection();
      query.blur();
    }
    if (e.key === "Enter") {
      if (currentPage === "upcoming") upcomingList.querySelector(".trailer-link")?.focus();
      else if (shown.length) openProfile(shown[0]);
    }
    return;
  }
  if (e.target.matches("select, input")) return;
  if (e.key === "/" && !profile.open && !infoDialogs.some(dialog => dialog.open)) {
    e.preventDefault();
    query.focus();
    query.select();
  }
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});

profile.addEventListener("close", () => {
  if (!profile.open) {
    document.title = galleryTitle;
    clearTimeout(trailerTimer);
    updateEpisodeLinks = null;
    profile.replaceChildren();
  }
});
window.addEventListener("popstate", navigate);
window.addEventListener("hashchange", navigate);
$("#total-slides").textContent = pad(featured.length);
$("#track").innerHTML = featured.map((item, i) =>
  `<button data-index="${i}" style="${characterTheme(item)}" aria-label="${item.name}" title="${item.name}" aria-controls="feature-info">${medallion(item)}</button>`
).join("");
renderSlide();
navigate();
checkVersion();
