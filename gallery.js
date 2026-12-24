"use strict";

const $ = selector => document.querySelector(selector);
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
    const label = (selected ? "取消收藏" : "收藏") + name;
    btn.setAttribute("aria-pressed", String(selected));
    btn.setAttribute("aria-label", label);
    btn.title = label;
  });
}

function toggleFavorite(id) {
  const removing = favorites.has(id);
  if (removing) favorites.delete(id);
  else favorites.add(id);
  let feedback = removing ? "已取消收藏" : "已加入我的收藏";
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch {
    feedback += "，仅本次浏览有效";
  }
  if (currentPage === "favorites") renderCollection();
  syncHearts();
  toast(feedback);
}

function showSlide(index) {
  slide = (index + featured.length) % featured.length;
  const c = featured[slide];
  $("#hero-image").src = artwork("hero-" + c.id);
  $("#feature-info").innerHTML = `
    <h1>${c.name}</h1>
    <div class="roman" lang="en">${c.roman}</div>
    <div class="work">${icon("film")}${c.work}<i></i>${c.year}</div>
    <p>${c.feature.join("<br>")}</p>`;
  $("#feature-heart").dataset.heart = c.id;
  $("#current-slide").textContent = pad(slide + 1);
  $("#total-slides").textContent = pad(featured.length);
  $("#track").innerHTML = featured.map((item, i) =>
    `<button data-index="${i}" aria-label="切换至${item.name}" aria-pressed="${i === slide}"></button>`
  ).join("");
  syncHearts();
}

function normalize(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
}

const searchIndex = new Map(characters.map(c => [
  c.id, normalize([c.name, c.roman, c.roman.split(" ").reverse().join(" "), c.jp,
    c.aliases, c.work, c.year, c.voice, c.id, ...c.genres].join(" "))
]));

function renderCollection() {
  const keyword = query.value.trim();
  const isTimeline = currentPage === "years";
  const isFavorites = currentPage === "favorites";
  const scoped = characters.filter(c => !isFavorites || favorites.has(c.id));
  const terms = keyword.split(/\s+/).map(normalize);
  shown = scoped.filter(c => (genre === "全部" || c.genres.includes(genre))
    && terms.every(term => searchIndex.get(c.id).includes(term)));
  if (sort.value === "newest") shown.sort((a, b) => b.year - a.year);
  if (sort.value === "oldest") shown.sort((a, b) => a.year - b.year);
  if (sort.value === "name") shown.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));

  $("#feature").hidden = currentPage !== "home" || !!keyword;
  $("#gallery-title").textContent = isTimeline ? "作品年表" : isFavorites ? "我的收藏" : keyword ? "搜索结果" : "角色图鉴";
  $("#count").textContent = shown.length;
  $("#count").setAttribute("aria-label", `共 ${shown.length} 位角色`);
  $("#clear-query").hidden = !query.value;
  $(".searchbox kbd").hidden = !!query.value;
  $("#sort-label").textContent = sort.selectedOptions[0].text;
  document.querySelectorAll("[data-genre]").forEach(btn => {
    btn.setAttribute("aria-pressed", String(genre === btn.dataset.genre));
  });
  const collection = $("#collection");
  collection.className = isTimeline ? "timeline" : "wall";
  if (!shown.length) {
    const empty = isFavorites && !scoped.length;
    collection.innerHTML = `
      <div class="empty">
        ${icon(empty ? "heart" : "search")}
        <h3>${empty ? "还没有收藏的角色" : "没有找到匹配的角色"}</h3>
        <p>${empty ? "在角色画像上点亮爱心，就能在这里再见到她。" : "试试别的名字，或切换作品类型。"}</p>
        <button class="primary" id="reset">${empty ? "前往展览大厅" : "清除搜索与筛选"}</button>
      </div>`;
    $("#reset").onclick = () => empty ? location.hash = "home" : resetSearch();
    return;
  }
  collection.innerHTML = shown.map(c => isTimeline ? timelineEntry(c) : card(c)).join("");
  syncHearts();
}

function heartButton(c) {
  return `<button class="round heart" data-heart="${c.id}">${icon("heart")}</button>`;
}

function card(c) {
  return `
    <article class="card">
      <button class="portrait" data-id="${c.id}" aria-label="查看${c.name}的档案，${c.work}">
        <img src="${artwork(c.id)}" alt="" loading="lazy" width="555" height="693">
        <span class="caption">
          <strong class="${c.name.length > 6 ? "long" : ""}">${c.name}</strong>
          <span>${c.work}</span>
        </span>
        ${icon("arrow", "card-arrow")}
      </button>
      ${heartButton(c)}
    </article>`;
}

function timelineEntry(c) {
  return `
    <article class="year-entry">
      <button data-id="${c.id}">
        <time>${c.year}</time>
        <img src="${artwork(c.id)}" alt="" loading="lazy">
        <span><strong>${c.work}</strong><span>${c.name} · ${guides[c.id].count}</span></span>
        <small>${c.genres.join(" · ")}</small>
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
  currentPage = ["years", "favorites"].includes(hash) ? hash : "home";
  document.querySelectorAll("nav a").forEach(a => {
    if (a.dataset.page === currentPage) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  for (const el of [profile, ...infoDialogs]) if (el.open) el.close();
  const timeline = currentPage === "years";
  for (const opt of sort.options) opt.hidden = timeline && ["curated", "name"].includes(opt.value);
  sort.value = timeline ? "oldest" : "curated";
  query.placeholder = currentPage === "favorites" ? "搜索我的收藏" : "搜索角色或作品";
  resetSearch();
  window.scrollTo(0, 0);
}

function externalLink(url, text) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}${icon("link")}</a>`;
}

function playLink(id, label, isEpisode = false, platform) {
  const bili = typeof id === "number";
  const site = platform || (bili ? "哔哩哔哩" : id.startsWith("https://tv.apple.com/") ? "Apple TV" : "Crunchyroll");
  const href = bili ? "https://www.bilibili.com/bangumi/play/" + (isEpisode ? "ep" : "ss") + id
    : id.startsWith("https://") ? id : "https://www.crunchyroll.com/watch/" + id;
  const text = isEpisode ? "看本集" : site;
  const hint = `${site} · ${label}（新标签页，站外可能含剧透）`;
  const info = ["官网", "发行页", "公告", "目录", "资料"].includes(site);
  return `<a class="play-link${info ? " info-link" : ""}" href="${href}" target="_blank" rel="noopener noreferrer" title="${hint}" aria-label="${hint}"><span aria-hidden="true">${info ? "↗" : "▶"}</span>${text}</a>`;
}

function formatSummary(guide) {
  return `<span class="format-summary">${[guide.count, ...guide.formats].map(label => `<span>${label}</span>`).join("")}</span>`;
}

function showGuide(body, c) {
  const guide = guides[c.id];
  const rows = entries => `<ol class="guide-list">${entries.map(([title, info, year, duration, id, platform], i) => `
      <li><span class="sequence">${pad(i + 1)}</span>
        <div>
          <div class="guide-title"><strong>${title}</strong><span>${year ? year + " 年" : "待定档"}</span></div>
          <small>${info}${duration ? `<span class="runtime">${typeof duration === "number" ? "约 " + duration + " 分钟" : duration}</span>` : ""}</small>
        </div>
        ${playLink(id, c.work + " · " + title, false, platform)}
      </li>`).join("")}</ol>`;
  const supplement = (label, entries) => entries?.length
    ? `<details class="supplement"><summary>${label} · ${entries.length} 项</summary>${rows(entries)}</details>` : "";
  body.innerHTML = `
    <div class="guide-heading"><strong>推荐观看顺序</strong></div>
    ${formatSummary(guide)}
    <p class="guide-note">${guide.note}</p>
    ${rows(guide.order)}
    ${supplement("编号剧场版 · 按上映顺序", guide.films)}
    ${supplement("少年 Sunday OVA · 按发行顺序", guide.ovas)}
    ${supplement("补充片单与发行信息", guide.extras)}
    <small class="watch-note">年份按日本首播或首发时间标注，时长按正片估算，各平台剪辑可能不同。▶ 前往播放平台，地区和会员限制以平台为准。↗ 查看发行或作品资料。站外可能含剧透。</small>`;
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
    <div class="work">
      <span class="work-title">${icon("film")}${c.work}</span>
      ${c.watch?.length ? `<div class="watch-links" role="group" aria-label="正版观看">
        ${c.watch.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer"
          aria-label="在${name}观看《${c.work}》（新窗口）"><span aria-hidden="true">▶</span>${name}${icon("link")}</a>`).join("")}
      </div>` : ""}
    </div>
    ${c.watch?.length ? '<small class="watch-note">播放权限因地区和会员资格而异 · 站外可能含剧透</small>' : ""}
    <div class="facts">${c.year} 年${c.id === "motoko" ? "上映" : "开播"}<i></i>日语配音　${c.voice}</div>
    <button class="guide-shortcut" data-panel="guide">
      <span class="format-title">作品构成<span>推荐观看顺序 ${icon("chevron")}</span></span>
      ${formatSummary(guides[c.id])}
    </button>
    <h3>角色简介</h3>
    <p>${c.bio}</p>
    <h3 class="reading-title">INTJ 解读 <span>参考 ${externalLink(c.typeUrl, typeSource(c.typeUrl))} · 可能剧透</span></h3>
    <p>${c.reading}</p>
    <button class="story-cta" data-panel="episodes">
      ${icon("path")}<span>沿时间线看她的故事<small>精选 ${count} 集 · 剧情默认隐藏</small></span>${icon("arrow")}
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
  body.innerHTML = `<p class="spoiler-note">${icon("off")}含结局剧透。点选一个版本，只展开该版本。</p>`;
  for (const [title, ending, url] of c.endings) {
    body.append(disclosure(title, () => `<p>${ending}</p>${externalLink(url, "剧情资料")}`));
  }
}

function showEpisodes(body, c) {
  const seasons = stories[c.id];
  body.innerHTML = `
    <div class="episode-controls">
      <div class="episode-hint">
        <span>${icon("off")}点集数单独展开</span>
        <button class="hide-all">全部隐藏</button>
      </div>
      <div class="episode-actions">
        <label><select id="until" aria-label="按进度展开至所选集数"><option value="">按进度展开</option></select>${icon("chevron", "down")}</label>
        <label><select id="by-event" aria-label="按事件找集，含剧透"><option value="">按事件找集 · 剧透</option></select>${icon("chevron", "down")}</label>
      </div>
    </div>
    <div class="episode-list"></div>`;
  const until = body.querySelector("#until");
  const byEvent = body.querySelector("#by-event");
  const list = body.querySelector(".episode-list");
  let order = 0;
  for (const {season, episodes} of seasons) {
    const group = document.createElement("optgroup");
    group.label = season;
    for (const [ep] of episodes) {
      const prefix = seasons.length > 1 ? season.split(" · ")[0] + " " : "";
      group.append(new Option(`${prefix}第 ${ep} 集`, String(++order)));
    }
    until.append(group);
  }
  // 所有人共用相同的事件菜单，不用可选项或数量提前暗示剧情。
  for (const tag of storyTags) byEvent.add(new Option(tag, tag));

  function refresh() {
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
        const label = `第 ${ep} 集`;
        const entry = disclosure(label, () => `
          <div class="scene-title">
            ${tags.map(t => `<span>${t}</span>`).join("")}<strong>${title}</strong>
          </div>
          <p>${description}</p>${externalLink(url || source, "分集资料 · 站外含剧透")}`,
          !byEvent.value && index <= Number(until.value));
        const number = platformNumbers?.[ep];
        const header = document.createElement("div");
        header.className = "episode-row";
        header.append(entry.querySelector(".reveal"));
        header.insertAdjacentHTML("beforeend", playLink(playback[ep], `${c.work} · ${season} · ${label}`, true));
        entry.prepend(header);
        if (number) header.insertAdjacentHTML("afterend", `<small class="split-number">哔哩哔哩第 ${number} 集</small>`);
        group.append(entry);
      }
      if (group.childElementCount > 1) list.append(group);
    }
    if (!list.childElementCount) {
      list.innerHTML = '<p class="no-events">当前范围内没有匹配的记录。<br>换个事件，或点「全部隐藏」返回完整时间线。</p>';
    }
    body.scrollTop = 0;
    body.querySelector(".episode-hint span").innerHTML = byEvent.value
      ? `${icon("path")}${until.value ? "仅查进度内的集数" : "仅列匹配集数"}`
      : until.value ? `${icon("path")}已展开至所选集数` : `${icon("off")}点集数单独展开`;
  }
  until.onchange = refresh;
  byEvent.onchange = refresh;
  body.querySelector(".hide-all").onclick = () => {
    until.value = byEvent.value = "";
    refresh();
  };
  refresh();
}

function switchPanel(panel, focus = false) {
  const body = profile.querySelector(".profile-body");
  const selected = profile.querySelector(`.profile-tabs [data-panel="${panel}"]`);
  for (const tab of profile.querySelectorAll(".profile-tabs button")) {
    tab.setAttribute("aria-pressed", String(tab === selected));
  }
  if (panel === "episodes") showEpisodes(body, currentProfile);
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
  profile.innerHTML = `
    <button class="round dismiss" aria-label="关闭档案" autofocus>${icon("close")}</button>
    <div class="reader">
      <div class="profile-art">
        <img src="${artwork(c.id)}" alt="${c.name}的同人插画" class="art-${c.id}">
        ${heartButton(c)}
      </div>
      <section class="details">
        <div class="identity">
          <h2 id="profile-title">${c.name}</h2>
          <div class="roman" lang="en">${c.roman}</div>
          <div class="profile-tabs" role="group" aria-label="档案栏目">
            <button data-panel="bio">角色档案</button>
            <button data-panel="guide">观看顺序</button>
            <button data-panel="episodes">剧集时间线</button>
            <button data-panel="endings">故事结局</button>
          </div>
        </div>
        <div class="profile-body"></div>
        ${viewed.length > 1 ? `<div class="profile-nav">
          <button class="prev">${icon("chevron")}上一位</button>
          <span>${pad(viewed.indexOf(c) + 1)} / ${pad(viewed.length)}</span>
          <button class="next">下一位${icon("chevron")}</button>
        </div>` : ""}
      </section>
    </div>`;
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
    showSlide(slide + delta);
  }
}

$("#genres").innerHTML = filters.map(g => `<button data-genre="${g}">${g}</button>`).join("");
$("#feature-open").onclick = () => showProfile(featured[slide], featured);
const sources = new Map();
for (const c of characters) {
  const name = typeSource(c.typeUrl);
  if (!sources.has(name)) sources.set(name, []);
  sources.get(name).push(externalLink(c.typeUrl, c.name));
}
$("#type-sources").innerHTML = [...sources].map(([name, links]) =>
  `<dt>${name}</dt><dd>${links.join("")}</dd>`).join("");
$("#about-open").onclick = () => {
  about.showModal();
  about.scrollTop = 0;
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
  $("#journal-title span").textContent = developer ? "开发者日志" : "馆藏日志";
  journalSwitch.textContent = developer ? "← 返回馆藏日志" : "开发者日志 →";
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
    if (e.key === "Enter" && shown.length) showProfile(shown[0], shown);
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
  if (!profile.open) profile.replaceChildren();
});
window.addEventListener("hashchange", navigate);
showSlide(0);
navigate();
checkVersion();
