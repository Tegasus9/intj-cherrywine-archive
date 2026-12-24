// 使用 Node.js 将网页资源打包到一个可离线打开的文件中。
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = path => readFileSync(path, "utf8");
const updates = JSON.parse(read("updates.json"));
const validText = value => typeof value === "string" && value.trim() && !/[\r\n]/.test(value);
if (!Array.isArray(updates) || !updates.length) throw Error("馆藏日志不能为空");
for (const [i, entry] of updates.entries()) {
  const {date, title, items} = entry;
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date || (i && date > updates[i-1].date) ||
      !validText(title) || !Array.isArray(items) || !items.length || !items.every(validText)) {
    throw Error(`请检查第 ${i+1} 条馆藏日志的日期、倒序排列及内容`);
  }
}
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const markdown = ({date, title, items}) =>
  `${date} · ${escape(title)}\n\n${items.map(item => "- " + escape(item)).join("\n")}`;
const sections = updates.map(({date, title, items}) => `    <article>
      <time datetime="${date}">${date.replaceAll("-", ".")}</time>
      <h3>${escape(title)}</h3>
      <ul>
${items.map(item => `        <li>${escape(item)}</li>`).join("\n")}
      </ul>
    </article>`).join("\n");
function insertUpdates(file, content) {
  const source = read(file);
  const region = /<!-- updates:start -->[\s\S]*?<!-- updates:end -->/;
  if (!region.test(source)) throw Error(`${file} 缺少日志标记`);
  const indent = file === "index.html" ? "    " : "";
  return source.replace(region, () => `<!-- updates:start -->\n${content}\n${indent}<!-- updates:end -->`);
}
// 先去掉上次构建的版本号，离线打包仍用原始文件名。
const assetRef = /\b(href|src)="([\w.-]+\.(?:css|js))(?:\?v=[\da-f]+)?"/g;
const template = insertUpdates("index.html", sections).replace(assetRef, '$1="$2"');
const index = template.replace(assetRef, (_, attr, file) => {
  const version = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
  return `${attr}="${file}?v=${version}"`;
});
const readme = insertUpdates("README.md", "\n### " + markdown(updates[0]) + "\n");
const history = updates.map(entry => "## " + markdown(entry)).join("\n\n");
const asData = (file, type) => `data:${type};base64,${readFileSync("assets/" + file).toString("base64")}`;
const art = {};
for (const file of readdirSync("assets")) {
  if (file.endsWith(".webp")) art[file.slice(0, -5)] = asData(file, "image/webp");
}

const css = read("gallery.css").replace("assets/serif-sc.ttf", asData("serif-sc.ttf", "font/ttf"));
const script = [`window.inlineArt = ${JSON.stringify(art)};`, read("characters.js"), read("episodes.js"), read("gallery.js")].join("\n");
const output = template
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
writeFileSync("index.html", index);
writeFileSync("README.md", readme);
writeFileSync("CHANGELOG.md", `# 樱桃酒档案馆 · 馆藏日志\n\n<!-- 由 updates.json 生成，请勿直接修改 -->\n\n${history}\n`);
writeFileSync("dist/INTJ.html", output);
console.log(`打包完成，内嵌 ${Object.keys(art).length} 张插画，文件大小 ${(Buffer.byteLength(output) / 1048576).toFixed(2)} MB。`);
