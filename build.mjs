// 使用 Node.js 将网页资源打包到一个可离线打开的文件中。
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = path => readFileSync(path, "utf8");
const asData = (file, type) => `data:${type};base64,${readFileSync("assets/" + file).toString("base64")}`;
const art = {};
for (const file of readdirSync("assets")) {
  if (file.endsWith(".webp")) art[file.slice(0, -5)] = asData(file, "image/webp");
}

const css = read("gallery.css").replace("assets/serif-sc.ttf", asData("serif-sc.ttf", "font/ttf"));
const script = [`window.inlineArt = ${JSON.stringify(art)};`, read("characters.js"), read("episodes.js"), read("gallery.js")].join("\n");
const output = read("index.html")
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
writeFileSync("dist/INTJ.html", output);
console.log(`打包完成，内嵌 ${Object.keys(art).length} 张插画，文件大小 ${(Buffer.byteLength(output) / 1048576).toFixed(2)} MB。`);
