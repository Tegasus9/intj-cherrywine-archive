import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { targets } from "./targets.mjs";

const clean = html => html.replace(/<[^>]*>/g, " ").normalize("NFKC").replace(/\s+/g, " ").trim();
const signal = /公開日|公開時期|全国公開|ロードショー|放送日|放送時期|放送開始|放送決定|延期|変更|予告|特報|PV|公開中|放送中|年.*(?:放送|公開)/i;
const unrelated = /イベント|再放送|舞台挨拶|先行上映|上映会|生放送|発売記念|グッズ|コラボ|パチンコ|パチスロ|一挙放送|配信番組/;

export async function fetchPage(url) {
  const request = () => fetch(url, {redirect: "error", signal: AbortSignal.timeout(20000)});
  const res = await request().catch(request);
  if (!res.ok) throw Error("HTTP " + res.status);
  return res.text();
}

export async function articles(target, get = fetchPage) {
  const html = await get(target.url);
  const items = [];
  if (target.adapter === "aniplex") {
    const path = new URL(target.url).pathname;
    for (const [, href, title, date] of html.matchAll(/<a href="([^"]+)" class="p-news-article">\s*<div class="p-news-article__title">([^]*?)<\/div>\s*<div class="p-news-article__date">([\d.]+)<\/div>/g)) {
      if (!href.startsWith(path) || !/^detail\/\?id=\d+$/.test(href.slice(path.length))) continue;
      items.push({date, title: clean(title), url: new URL(href, target.url).href});
    }
  } else {
    for (const [, id, body] of html.matchAll(/<article id="(news-[\d-]+)"[^>]*>([^]*?)<\/article>/g)) {
      const date = body.match(/class="entry-date"[^]*?<span>([\d.]+)<\/span>/)?.[1];
      const title = body.match(/class="entry-title"[^]*?<span>([^]*?)<\/span>/)?.[1];
      if (!date || !title) throw Error("新闻字段变化");
      items.push({date, title: clean(title), body, url: target.url + "#" + id});
    }
  }
  if (!items.length) throw Error("未识别到公告列表");
  for (const item of items) {
    item.date = item.date.split(".").map(n => n.padStart(2, "0")).join("-");
    if (!/^20\d\d-\d\d-\d\d$/.test(item.date)) throw Error("公告日期格式变化");
    if (!item.body && item.date > target.since && (target.match.test(item.title) || signal.test(item.title))) {
      const detail = await get(item.url);
      item.body = detail.match(/class="p-news-single__text">([^]*?)<\/div>\s*<\/div>/)?.[1];
      if (!item.body) throw Error("未识别到公告正文");
    }
  }
  return items.filter(a => a.date > target.since && a.body).sort((a,b) => a.date.localeCompare(b.date));
}

// 只解析紧贴“上映/开播”的日期，不把新闻发布日期、售票日或 PV 发布日当成档期。
export function dates(text, type) {
  const end = type === "film" ? "(?:全国)?(?:劇場)?(?:公開|ロードショー)" :
    type === "ova" ? "(?:発売|リリース)" : "(?:TV)?放送(?:開始|決定|予定)?";
  const re = new RegExp("(20\\d{2})年(?:([春夏秋冬])|(\\d{1,2})月(?:(\\d{1,2})日(?:\\([月火水木金土日](?:・祝)?\\))?)?)?(?:より|から|に|スタート)?"+end, "g");
  return [...text.replace(/\s/g,"").matchAll(re)].map(([,y,season,m,d]) => {
    if (season) return y + "-" + season;
    if (!m) return y;
    const value = y + "-" + m.padStart(2,"0") + (d ? "-" + d.padStart(2,"0") : "");
    if (m < 1 || m > 12 || (d && new Date(value).toISOString().slice(0,10) !== value)) throw Error("无效日期");
    return value;
  });
}

export function inspect(target, item) {
  const {title, body} = item;
  const text = title + " " + clean(body);
  if (unrelated.test(title) || target.exclude?.test(title)) return {};
  if (!target.match.test(text) && !target.videoMarker?.test(body)) {
    return signal.test(title) ? {review: "公告未明确对应版本"} : {};
  }
  const change = {};
  const videoNews = /予告|特報|PV|トレーラー/i.test(title) ||
    (/制作決定/.test(title) && /youtube\.com\/embed\//.test(body));
  if (videoNews) {
    const ids = new Set([...body.matchAll(/(?:https:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/g)].map(m => m[1]));
    if (ids.size === 1 && !/キャラクター|主題歌|CM|振り返り|次回予告/.test(title)) change.video = [...ids][0];
    else change.review = "请核对新预告视频";
  }
  const postponed = /(?:公開|放送)(?:日|時期|開始)?(?:の|を)?延期/.test(text);
  let found;
  try {
    found = [...new Set(dates(text,target.type))];
  } catch {
    return {review:"无效日期"};
  }
  if (found.length && /予告|特報|PV|トレーラー/i.test(title) && !/全国公開|ロードショー|劇場公開|放送開始|公開日|放送日/.test(text)) {
    return {review:"请区分预告发布时间和正片档期"};
  }
  if (found.length > 1 || (postponed && found.length)) return {review:"存在多个档期或延期前后日期"};
  if (/(?:制作|製作|放送|公開)(?:の)?中止/.test(title)) Object.assign(change,{status:"已取消", date:null});
  else if (postponed) Object.assign(change,{status:"已延期", date:null});
  else if (found.length) Object.assign(change,{status:"已定档", date:found[0]});
  else if ((target.type === "film" ? /大?好評公開中|本日公開/ : /好評放送中|本日放送開始/).test(title)) {
    change.status = target.type === "film" ? "已上映" : "已开播";
  } else if (signal.test(title) && (!videoNews || /延期|変更|公開日|放送日|放送開始/.test(title))) {
    change.review = "请核对未能确定的档期";
  }
  return change;
}

export function reconcile(target, previous, items, today) {
  const state = {...previous};
  const reviews = [];
  for (const item of items) {
    if (item.date > today) continue;
    const change = inspect(target, item);
    if (Object.keys(change).length === 1 && change.review && item.date < state.statusAsOf) continue;
    const review = reason => reviews.push({reason,url:item.url});
    if (change.review) review(change.review);
    for (const field of ["video","status"]) {
      const stamp = field + "AsOf";
      if (!change[field] || item.date < (state[stamp] ?? target.since)) continue;
      if (field === "status" && change.date && change.date === state.date &&
          ["已上映","已开播"].includes(state.status)) continue;
      const different = change[field] !== state[field] || (field === "status" && change.date !== undefined && change.date !== state.date);
      if (!different) continue;
      if (item.date === state[stamp]) { review("同一天存在不同公告"); continue; }
      if (field === "status") {
        if (change.date && (change.date.slice(0,4) < item.date.slice(0,4) ||
          (state.date && change.date.length < state.date.length && state.date.startsWith(change.date)))) {
          review("新日期可能指向旧作或精度较低"); continue;
        }
        if (change.date !== undefined) state.date = change.date;
        state.source = item.url;
      }
      state[field] = change[field];
      state[stamp] = item.date;
    }
  }
  // 只有精确到日且已过日本首播日的档期才自动转为已播。遇到疑点保持原值。
  if (reviews.length) return {state:previous, reviews};
  if (state.status === "已定档" && state.date?.length === 10 && state.date < today) {
    state.status = target.type === "film" ? "已上映" : "已开播";
    state.statusAsOf = today;
  }
  return {state,reviews};
}

export function report(target, reviews) {
  const title = "核对动画公告 · " + target.name;
  const body = reviews.map(r => "- " + r.reason + " " + r.url).join("\n");
  console.warn(title, body);
  if (!process.env.GITHUB_ACTIONS || !process.env.GH_TOKEN) return;
  const gh = (...args) => execFileSync("gh",args,{encoding:"utf8"}).trim();
  const api = "repos/{owner}/{repo}/issues";
  const list = JSON.parse(gh("api",api+"?state=open&creator=github-actions%5Bbot%5D&per_page=100"));
  const issue = list.find(i => i.title === title && !i.pull_request);
  if (!issue) gh("api",api,"-f","title="+title,"-f","body="+body);
  else if (issue.body !== body) gh("api",api+"/"+issue.number,"-X","PATCH","-f","body="+body);
}

if (import.meta.main) {
  const file = new URL("../episodes.js",import.meta.url);
  const source = readFileSync(file,"utf8");
  const block = /const releaseData = (\{[^]*?\n\});/;
  const data = JSON.parse(source.match(block)[1]);
  const today = new Date(Date.now()+9*3600000).toISOString().slice(0,10);
  for (const [key,target] of Object.entries(targets)) {
    try {
      if (!data[key]) throw Error("缺少档期配置");
      const items = await articles(target);
      const {state,reviews} = reconcile(target,data[key],items,today);
      console.log(key,items.length,"条近期公告",JSON.stringify(state));
      if (reviews.length) report(target,reviews);
      data[key] = state;
    } catch (error) {
      console.error(key, error.message);
      process.exitCode = 1;
    }
  }
  const output = source.replace(block, () => "const releaseData = " + JSON.stringify(data,null,2) + ";");
  if (source !== output) writeFileSync(file,output);
}
