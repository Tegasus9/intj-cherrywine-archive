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
const infoDialogs = [about, journal, sourceDialog];
const query = $("#query");
const sort = $("#sort-by");
const storageKey = "intj-gallery.favorites.v1";
let favorites = new Set();
let currentPage;
let genre = filters[0];
let slide = 0;
let requestedSlide = 0;
let slideRequest = 0;
let viewed = [];
let currentProfile;
let toastTimeout;
let shown = [];

try {
  const ids = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(ids)) favorites = new Set(ids);
} catch { /* 收藏仍可在本次浏览中使用。 */ }

function toast(message) {
  const el = $("#toast");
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

// 保留已加载的图片节点，切换时不再给正在显示的图片更换 src。
const heroImages = featured.map((c, i) => {
  const image = i === 0 ? $("#hero-image") : new Image();
  image.alt = "";
  image.dataset.character = c.id;
  if (i !== 0) image.fetchPriority = "low";
  if (!image.hasAttribute("src")) image.src = artwork("hero-" + c.id);
  if (i !== 0) image.decode().catch(() => {}); // 预热失败时允许点击重试
  return image;
});

async function showSlide(index) {
  const target = (index + featured.length) % featured.length;
  requestedSlide = target;
  const request = ++slideRequest;
  const feature = $("#feature");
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
  // 解码完成后在同一次绘制中替换插画、文案、档案和收藏目标。
  image.id = "hero-image";
  $("#hero-image").replaceWith(image);
  slide = target;
  renderSlide();
  feature.removeAttribute("aria-busy");
}

function renderSlide() {
  const c = featured[slide];
  $("#feature").style.cssText = characterTheme(c);
  $("#feature-info").innerHTML = `
    <h1>${c.name}</h1>
    <div class="roman" lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</div>
    <div class="work">${icon("film")}${c.work}<i></i>${c.year}</div>
    <p>${c.feature.join(" <br>")}</p>`;
  $("#feature-heart").dataset.heart = c.id;
  $("#current-slide").textContent = pad(slide + 1);
  $("#track").querySelectorAll("button").forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === slide)));
  syncHearts();
}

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
  return `
    <article class="card" style="${characterTheme(c)}">
      <button class="portrait" data-id="${c.id}" aria-label="${c.name} · ${c.work}">
        ${medallion(c)}
        <span class="caption">
          <strong class="${c.name.length > 6 ? "long" : ""}">${c.name}</strong>
          ${currentPage === "favorites" ? `<small lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</small>
          <span>${c.work} · ${c.year}</span>` : `<span>${c.work}</span>`}
        </span>
      </button>
      ${heartButton(c)}
    </article>`;
}

function timelineEntry(c, index, entries) {
  const sameYear = entries[index - 1]?.year === c.year;
  return `
    <article class="year-entry${sameYear ? " same-year" : ""}" style="${characterTheme(c)}">
      <button class="year-work" data-id="${c.id}">
        <time>${c.year}</time>
        ${medallion(c)}
        <span class="year-copy">
          <strong>${c.work}</strong>
          <span><b>${c.name}</b> · ${tr(guides[c.id].count)}</span>
        </span>
        <small>${c.genres.map(tr).join(" · ")}</small>
        ${icon("chevron")}
      </button>
      ${heartButton(c)}
    </article>`;
}

function resetSearch() {
  query.value = "";
  genre = "全部";
  renderCollection();
}

function navigate() {
  const hash = location.hash.slice(1);
  currentPage = ["years", "upcoming", "favorites"].includes(hash) ? hash : "home";
  document.querySelectorAll("nav a").forEach(a => {
    if (a.dataset.page === currentPage) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  for (const el of [profile, ...infoDialogs]) if (el.open) el.close();
  const timeline = currentPage === "years";
  for (const opt of sort.options) opt.hidden = timeline && ["curated", "name"].includes(opt.value);
  sort.value = timeline ? "oldest" : "curated";
  query.placeholder = currentPage === "upcoming" ? tr("搜索预告、角色或作品") : currentPage === "favorites" ? tr("搜索我的收藏") : tr("搜索角色或作品");
  resetSearch();
  window.scrollTo(0, 0);
}

function externalLink(url, text) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}${icon("link")}</a>`;
}

function playLink(id, label, isEpisode = false, platform, title = "") {
  const [href, text, info, site] = watchTarget(currentProfile, id, platform, isEpisode, title);
  const hint = [site, text, label, choose("新标签页，站外可能含剧透", "New tab, possible spoilers", "新しいタブ・ネタバレ注意")].filter(Boolean).join(" · ");
  return `<a class="play-link${info ? " info-link" : ""}" href="${href}" target="_blank" rel="noopener noreferrer" title="${hint}" aria-label="${hint}"><span aria-hidden="true">${info ? "↗" : "▶"}</span>${text}</a>`;
}

function tvStatus(guide) {
  if (guide.extras?.some(row => row[4] === "连载中")) return tr("新一季连载中");
  if (guide.extras?.some(row => row[4] === "已开播")) return tr("新一季已开播");
  return tr(guide.order.some(row => row[4] === "连载中") ? "TV 正篇连载中" : "收录的 TV 季均已完结");
}

function formatSummary(guide) {
  const labels = guide.count === "TV 长篇连载" ? guide.formats : [guide.count, ...guide.formats];
  const summary = labels.map(label => label === "编号剧场版"
    ? choose(`编号剧场版 ${guide.films.length} 部`, `${guide.films.length} numbered films`, `劇場版${guide.films.length}作`)
    : tr(label));
  return `<span class="format-summary"><span>${tvStatus(guide)}</span>${summary.map(label => `<span>${label}</span>`).join("")}</span>`;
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
    return `<li style="${characterTheme(c)}">
      <a href="${href}" target="_blank" rel="noopener noreferrer">
        <span class="upcoming-date">${delayed ? tr("已延期") : trailerSchedule("", date)}</span>
        ${medallion(c)}
        <strong>${subtitle ? `${c.work} <span>${subtitle}</span>` : fullTitle}</strong>
        <small>${c.name} · ${tr(format)}</small>
        <span class="trailer-link">
          <span aria-hidden="true">▶</span> ${choose("观看预告", "Watch trailer", "予告を見る")} · ${platform} ${icon("link")}
        </span>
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
    <summary>${tr(label)} · ${entries.length}<small>${tr("站外视频可能含剧透")}</small></summary>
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
  const rows = entries => `<ol class="guide-list">${entries.map(([title, info, year, duration, status, id, platform], i) => `
      <li><span class="sequence">${pad(i + 1)}</span>
        <div>
          <div class="guide-title"><strong>${tr(title)}</strong><span>${year ? year + choose(" 年", "", "年") : status === "已取消" ? "" : tr("待定档")}</span><span class="release-status">${tr(status)}</span></div>
          <small>${region === "global" && title === "灰原哀初登场" ? choose("选看 · 原版 129", "Optional · Ep. 129", "任意・第129話") : tr(info)}${duration ? `<span class="runtime">${typeof duration === "number" ? choose("约 ", "~", "約") + duration + choose(" 分钟", " min", "分") : tr(duration)}</span>` : ""}</small>
        </div>
        ${playLink(id, c.work + " · " + tr(title), false, platform, title)}
      </li>`).join("")}</ol>`;
  const supplement = (label, entries) => entries?.length
    ? `<details class="supplement" data-section="${label}"><summary>${label} · ${entries.length}${choose(" 项","","件")}</summary>${rows(entries)}</details>` : "";
  body.innerHTML = `
    <div class="guide-heading"><strong>${tr("推荐观看顺序")}</strong></div>
    ${formatSummary(guide)}
    <div class="trailer-sections"></div>
    <p class="guide-note">${tr(guide.note)}</p>
    ${rows(guide.order)}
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
  return `
    <h3>${tr("角色简介")}</h3>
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
    <button class="story-cta" data-panel="episodes">
      ${icon("path")}<span>${tr("沿时间线看她的故事")}<small>${count}${choose(" 集精选 · 剧情默认隐藏"," episodes · Spoilers hidden","話を厳選・ネタバレ非表示")}</small></span>${icon("arrow")}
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
  body.innerHTML = `
    <div class="format-summary"><span>${tvStatus(guides[c.id])}</span></div>
    <div class="trailer-sections"></div>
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
    <div class="episode-list"></div>`;
  renderTrailers(body.querySelector(".trailer-sections"), guides[c.id]);
  const until = body.querySelector("#until");
  const byEvent = body.querySelector("#by-event");
  const list = body.querySelector(".episode-list");
  let order = 0;
  for (const {season, episodes} of seasons) {
    const group = document.createElement("optgroup");
    group.label = season;
    for (const [ep] of episodes) {
      const prefix = seasons.length > 1 ? season.split(" · ")[0] + " " : "";
      group.append(new Option(`${prefix}${choose("第 " + ep + " 集","Ep. " + ep,"第" + ep + "話")}`, String(++order)));
    }
    until.append(group);
  }
  // 所有人共用相同的事件菜单，不用可选项或数量提前暗示剧情。
  for (const tag of storyTags) byEvent.add(new Option(tr(tag), tag));

  const destinations = [];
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
        const label = `${choose("第 " + ep + " 集","Ep. " + ep,"第" + ep + "話")}`;
        const entry = disclosure(label, () => `
          <div class="scene-title">
            ${tags.map(t => `<span>${tr(t)}</span>`).join("")}<strong>${title}</strong>
          </div>
          <p>${description}</p>${externalLink(url || source, tr("分集资料 · 站外含剧透"))}`,
          !byEvent.value && index <= Number(until.value));
        const number = platformNumbers?.[ep];
        const header = document.createElement("div");
        header.className = "episode-row";
        header.append(entry.querySelector(".reveal"));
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
    body.scrollTop = 0;
    body.querySelector(".episode-hint span").innerHTML = byEvent.value
      ? `${icon("path")}${until.value ? tr("仅查进度内的集数") : tr("仅列匹配集数")}`
      : until.value ? `${icon("path")}${tr("已展开至所选集数")}` : `${icon("off")}${tr("点集数单独展开")}`;
  }
  until.onchange = refresh;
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
  const selected = profile.querySelector(`.profile-tabs [data-panel="${panel}"]`);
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
    const reader = profile.querySelector(".reader");
    if (reader.scrollHeight > reader.clientHeight) {
      reader.scrollTop = profile.querySelector(".profile-art").offsetHeight;
    }
  }
}

function showProfile(c, sequence) {
  if (sequence) viewed = [...sequence];
  currentProfile = c;
  profile.style.cssText = characterTheme(c);
  profile.innerHTML = `
    <button class="round dismiss" aria-label="${tr("关闭档案")}" autofocus>${icon("close")}</button>
    <div class="reader">
      <div class="profile-art">
        ${heartButton(c)}
        <div class="medallion"><img src="${artwork(c.id)}" alt=""></div>
        <h2 id="profile-title" class="${c.name.length > 6 ? "long" : ""}">${c.name}</h2>
        <div class="roman" lang="${lang === "en" ? "ja" : "en"}">${lang === "en" ? c.jp : c.roman}</div>
        <div class="identity-meta">
          <span class="theme-color">${tr("主题色")} <code>${c.themeColor}</code></span>
          <span class="color-source">${externalLink(c.colorSource, tr("取色来源 · 可能剧透"))}</span>
        </div>
      </div>
      <section class="details">
        <div class="identity">
          <div class="work">
            <span class="work-title">${icon("film")}${c.work}</span>
            <div class="facts">${c.year}${choose(c.id === "motoko" ? " 年上映" : " 年开播", "", "年公開")}<i></i>${choose("日语配音　","Voice (JP) · ","声　")}${c.voice}</div>
          </div>
          <label class="region-control">
            <span>${choose("观看平台","Streaming","配信地域")}</span>
            <select id="region">
              <option value="cn">${choose("中国大陆","Mainland China","中国本土")}</option>
              <option value="global">${choose("海外","International","海外")}</option>
            </select>
          </label>
          <div class="profile-tabs" role="group" aria-label="${tr("档案栏目")}">
            <button data-panel="bio">${tr("角色档案")}</button>
            <button data-panel="guide">${tr("观看顺序")}</button>
            <button data-panel="episodes">${tr("剧集时间线")}</button>
            <button data-panel="endings">${tr("故事结局")}</button>
          </div>
        </div>
        <div class="profile-body"></div>
      </section>
      ${viewed.length > 1 ? `<div class="profile-nav">
        <button class="prev">${icon("chevron")}${tr("上一位")}</button>
        <span>${pad(viewed.indexOf(c) + 1)} / ${pad(viewed.length)}</span>
        <button class="next">${tr("下一位")}${icon("chevron")}</button>
      </div>` : ""}
    </div>`;
  const picker = profile.querySelector("#region");
  picker.value = region;
  picker.onchange = () => {
    region = picker.value;
    remember("region", region);
    const url = new URL(location.href);
    url.searchParams.set("region", region);
    try { history.replaceState(history.state, "", url); } catch {}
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
  switchPanel("bio");
  syncHearts();
  if (!profile.open) profile.showModal();
  else profile.querySelector(".dismiss").focus({preventScroll: true});
  profile.scrollTop = 0;
}

function step(delta) {
  if (infoDialogs.some(dialog => dialog.open)) return;
  if (profile.open) {
    if (viewed.length > 1) showProfile(viewed[(viewed.indexOf(currentProfile) + delta + viewed.length) % viewed.length]);
  } else if (!$("#feature").hidden && $("#feature").getBoundingClientRect().bottom > 110) {
    showSlide(requestedSlide + delta);
  }
}

$("#genres").innerHTML = filters.map(g => `<button data-genre="${g}">${tr(g)}</button>`).join("");
$("#feature-open").onclick = () => showProfile(featured[slide], featured);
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
  const data = btn.dataset;
  if (data.page && data.page === currentPage) {
    event.preventDefault();
    navigate();
  }
  if (data.id) showProfile(characters.find(c => c.id === data.id), shown);
  if (data.panel) switchPanel(data.panel, true);
  if (data.heart) toggleFavorite(data.heart);
  if (data.index !== undefined) showSlide(Number(data.index));
  if (data.genre) {
    genre = data.genre;
    renderCollection();
  }
  if (btn.classList.contains("prev")) step(-1);
  if (btn.classList.contains("next")) step(1);
  if (btn.classList.contains("dismiss")) btn.closest("dialog").close();
});

for (const modal of [...infoDialogs, profile]) {
  modal.addEventListener("click", e => {
    if (e.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) modal.close();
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
      if (currentPage === "upcoming") upcomingList.querySelector("a")?.focus();
      else if (shown.length) showProfile(shown[0], shown);
    }
    return;
  }
  if (e.target.matches("select")) return;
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
    clearTimeout(trailerTimer);
    updateEpisodeLinks = null;
    profile.replaceChildren();
  }
});
window.addEventListener("hashchange", navigate);
$("#total-slides").textContent = pad(featured.length);
$("#track").innerHTML = featured.map((item, i) =>
  `<button data-index="${i}" style="${characterTheme(item)}" aria-label="${item.name}"></button>`
).join("");
renderSlide();
navigate();
checkVersion();
