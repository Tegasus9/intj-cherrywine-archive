// 使用 Node.js 将网页资源打包到一个可离线打开的文件中。
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import guides from "./episodes.js";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = path => readFileSync(path, "utf8");
const updates = JSON.parse(read("updates.json"));
const validText = value => typeof value === "string" && value.trim() && !/[\r\n]/.test(value);
if (!Array.isArray(updates) || !updates.length) throw Error("馆藏日志不能为空");
for (const [i, entry] of updates.entries()) {
  const {date, time, title, items} = entry;
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time) ||
      (i && date + time > updates[i-1].date + updates[i-1].time) ||
      ![undefined, "visitor", "developer"].includes(entry.audience) ||
      !validText(title) || !Array.isArray(items) || !items.length || !items.every(validText)) {
    throw Error(`请检查第 ${i+1} 条馆藏日志的日期、时间、倒序排列及内容`);
  }
}
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const visitor = updates.filter(entry => entry.audience !== "developer");
const developer = updates.filter(entry => entry.audience === "developer");
function byDay(entries) {
  const days = new Map();
  for (const entry of entries) {
    if (!days.has(entry.date)) days.set(entry.date, []);
    days.get(entry.date).push(entry);
  }
  return [...days];
}
const article = ({date, time, title, items}) => `        <article>
          <h3>${escape(title)}<time datetime="${date}T${time}+08:00">${time}</time></h3>
          <ul>
${items.map(item => `            <li>${escape(item)}</li>`).join("\n")}
          </ul>
        </article>`;
function logPanel(name, entries) {
  const days = byDay(entries).map(([date, records], i) => `      <details${i === 0 ? " open" : ""}>
        <summary><time datetime="${date}">${date.replaceAll("-", ".")}</time><span>${records.length} 条更新</span></summary>
${records.map(article).join("\n")}
      </details>`);
  return `    <div id="${name}-log" class="journal-list"${name === "developer" ? " hidden" : ""}>
${days.join("\n") || "      <p>暂无更新</p>"}
    </div>`;
}
const sections = logPanel("visitor", visitor) + "\n" + logPanel("developer", developer);
const entryCount = Object.values(guides).reduce((sum, guide) =>
  sum + ["order","extras","films","ovas"].reduce((n,key) => n + (guide[key]?.length ?? 0), 0), 0);
function insertUpdates(file, content) {
  const source = read(file).replace(/\d+(?=\*\* 个片单条目| viewing guide entries|項目・厳選)/, String(entryCount));
  const region = /<!-- updates:start -->[\s\S]*?<!-- updates:end -->/;
  if (!region.test(source)) throw Error(`${file} 缺少日志标记`);
  const indent = file === "index.html" ? "    " : "";
  return source.replace(region, () => `<!-- updates:start -->\n${content}\n${indent}<!-- updates:end -->`);
}
// 先去掉上次构建的版本号，离线打包仍用原始文件名。
const digest = data => createHash("sha256").update(data).digest("hex").slice(0, 12);
const assetRef = /\b(href|src)="([\w.-]+\.(?:css|js)|assets\/[\w-]+\.webp)(?:\?v=[\da-f]+)?"/g;
const buildTag = /<script id="site-build" type="application\/json">.*?<\/script>/;
const template = insertUpdates("index.html", sections).replace(assetRef, '$1="$2"').replace(buildTag, "<!-- site-build -->");
if (!template.includes("<!-- site-build -->")) throw Error("首页缺少版本标记");
const page = template.replace(assetRef, (_, attr, file) =>
  `${attr}="${file}?v=${digest(readFileSync(file))}"`);
const markdown = ({time, title, items}) =>
  `${time} · ${escape(title)}\n\n${items.map(item => "- " + escape(item)).join("\n")}`;
const latest = visitor[0];
const readme = insertUpdates("README.md", latest ? `\n### ${latest.date} ${markdown(latest)}\n` : "暂无更新");
const archive = entries => byDay(entries).map(([day, records]) =>
  `## ${day}（北京时间）\n\n${records.map(r => "### " + markdown(r)).join("\n\n")}`).join("\n\n");
const dictionary = JSON.parse(read("translations.js").split("const translations = ")[1].trim().slice(0, -1));
for (const [i, lang] of ["en", "ja"].entries()) {
  const file = `README.${lang}.md`;
  const translate = key => dictionary[key]?.[i] ?? key;
  const entry = latest && {...latest, title: translate(latest.title), items: latest.items.map(translate)};
  writeFileSync(file, insertUpdates(file, entry ? `\n### ${entry.date} ${markdown(entry)}\n` : ""));
}
const history = archive(visitor) + `\n\n<details>\n<summary>开发者日志</summary>\n\n${archive(developer)}\n\n</details>`;
const asData = (file, type) => `data:${type};base64,${readFileSync("assets/" + file).toString("base64")}`;
const art = {};
const images = {};
for (const file of readdirSync("assets").sort()) {
  if (!file.endsWith(".webp")) continue;
  const id = file.slice(0, -5);
  images[id] = digest(readFileSync("assets/" + file));
  art[id] = asData(file, "image/webp");
}
const version = digest(page + JSON.stringify(images));
const metadata = JSON.stringify({version, images}).replaceAll("<", "\\u003c");
const index = page.replace("<!-- site-build -->", () => `<script id="site-build" type="application/json">${metadata}</script>`);

const css = read("gallery.css").replace("assets/serif-sc.ttf", asData("serif-sc.ttf", "font/ttf"));
const scripts = [...template.matchAll(/<script defer src="([\w.-]+\.js)"><\/script>/g)].map(match => read(match[1]));
const script = [`window.inlineArt = ${JSON.stringify(art)};`, ...scripts].join("\n");
const output = template
  .replace(/\s*<!-- site-build -->/, "")
  .replace("</head>", () => `<!-- Project code © 2026 Tegasus9 · SPDX-License-Identifier: GPL-3.0-only\n${read("LICENSE")}-->\n</head>`)
  .replace('<a href="dist/INTJ.html" download="INTJ.html">下载离线版</a>',
    '<a href="https://tegasus9.github.io/intj-cherrywine-archive/" target="_blank" rel="noopener">在线展馆 ↗</a>')
  .replaceAll("assets/mark.svg", asData("mark.svg", "image/svg+xml"))
  .replace(/\s*<link rel="preload"[^>]+>/g, "")
  .replace(' src="assets/hero-homura.webp"', "")
  .replace('<link rel="stylesheet" href="gallery.css">', () => `<style>\n/* ${read("assets/OFL.txt")} */\n${css}\n</style>`)
  .replace(/\s*<script defer[^>]+><\/script>/g, "")
  .replace("</body>", () => `<script>\n${script}\n</script>\n</body>`);

mkdirSync("dist", {recursive: true});
// 仅供双击 index.html 时按需加载。file: 下直接绘制本地 WebP 会阻止画布导出。
const portraits = Object.fromEntries(Object.entries(art).filter(([id]) => !id.startsWith("hero-")));
writeFileSync("dist/portraits.js", `window.ticketPortraits = ${JSON.stringify(portraits)};\n`);
writeFileSync("index.html", index);
writeFileSync("version.json", JSON.stringify({version}) + "\n");
writeFileSync("README.md", readme);
writeFileSync("CHANGELOG.md", `# 樱桃酒档案馆 · 馆藏日志\n\n<!-- 由 updates.json 生成，请勿直接修改 -->\n\n${history}\n`);
writeFileSync("dist/INTJ.html", output);
console.log(`打包完成，内嵌 ${Object.keys(art).length} 张插画，文件大小 ${(Buffer.byteLength(output) / 1048576).toFixed(2)} MB。`);
