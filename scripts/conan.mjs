import { readFileSync, writeFileSync } from "node:fs";

const url = "https://www.ytv.co.jp/conan/trailer/";
const day = 86400000;
const jst = 9 * 3600000;

export function nextBroadcast(html, now = Date.now()) {
  const blocks = [...html.matchAll(/<div\s+class=["']trailer_movie_date["'][^>]*>([\s\S]*?)<\/div>/gi)];
  if (blocks.length !== 1) throw Error("未找到唯一的读卖电视台下集时间");
  const text = blocks[0][1].replace(/<[^>]*>/g, "").normalize("NFKC").replace(/\s|&nbsp;/g, "");
  const match = text.match(/^(\d{1,2})月(\d{1,2})日\(([日月火水木金土])\)(よる|夜|夕方|午後|午前|朝|あさ)?(\d{1,2}):(\d{2})[~〜]?放送[!。]?$/);
  if (!match) throw Error("预告日期格式变化，请检查 " + url);
  const [, m, d, weekday, period, h, min] = match;
  let hour = Number(h);
  if (min > 59 || hour > 23 || (period && hour > 12) || (!period && hour <= 12)) {
    throw Error("播出时刻无效或不明确");
  }
  if (period) hour = hour % 12 + (/午前|朝|あさ/.test(period) ? 0 : 12);
  // 官网没有年份。只接受未来六周内的日期，允许刚播完的页面暂未轮换。
  const year = new Date(now + jst).getUTCFullYear();
  for (const y of [year - 1, year, year + 1]) {
    const local = new Date(Date.UTC(y, m - 1, Number(d), hour, Number(min)));
    const delta = local.getTime() - jst - now;
    if (delta < -day || delta > 42 * day) continue;
    if (local.getUTCMonth() + 1 !== Number(m) || local.getUTCDate() !== Number(d) ||
        "日月火水木金土"[local.getUTCDay()] !== weekday) continue;
    return delta <= 0 ? null : local.toISOString().slice(0, 19) + "+09:00";
  }
  throw Error("预告日期超出范围或与星期不符");
}

export function updateGuide(source, next) {
  const target = /"https:\/\/www\.ytv\.co\.jp\/conan\/trailer\/",\s*"预计播出",\s*"(\d{4}-\d\d-\d\dT\d\d:\d\d:00\+09:00)"/g;
  const matches = [...source.matchAll(target)];
  if (matches.length !== 1) throw Error("请检查 episodes.js 中的柯南下集预告");
  return next ? source.replace(target, (row, previous) => row.replace(previous, next)) : source;
}

if (import.meta.main) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error" });
  if (!response.ok) throw Error("ytv HTTP " + response.status);
  const next = nextBroadcast(await response.text());
  const file = new URL("../episodes.js", import.meta.url);
  const source = readFileSync(file, "utf8");
  const updated = updateGuide(source, next);
  console.log(next ?? "本集已播，等待电视台更新");
  if (updated !== source) writeFileSync(file, updated);
}
