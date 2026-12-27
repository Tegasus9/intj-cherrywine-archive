# 樱桃酒档案馆 · Codex 项目指南

本文件适用于整个仓库。默认用简体中文沟通。新会话先看用户当前要求，再运行 `git status -sb` 和 `git log -3 --oneline`，了解未提交的改动及最近进展。按需查看 [README](README.md)、[更新记录](CHANGELOG.md) 和相关源码。下列约定可由用户当前的具体要求调整。

## 项目定位

- [在线展馆](https://tegasus9.github.io/intj-cherrywine-archive/) · [GitHub 仓库](https://github.com/Tegasus9/intj-cherrywine-archive) · 主分支 `master`。
- 「樱桃酒」是本馆对 INTJ 的昵称。收录热门动画女主角和群像作品中的主要女性角色。人格分类是观众解读，社区投票可能变化。保留页脚的来源目录和每份档案里的讨论链接，避免写成官方定论。
- 三语版首次上线时（`73588d1`）有 12 位角色、133 个片单条目、98 集精选剧情、16 条结局。数字会变化，增删时以数据文件为准，同步三份 README 的统计和角色表。第 12 位为蝴蝶忍。莉露·梅亚已按要求暂时移出，除非用户要求恢复，否则不要重新加入。
- 保留深色紫调、人物插画、克制的文字层级和移动端体验。代码采用 GPL-3.0-only，字体授权见 [OFL](assets/OFL.txt)，原画出处与重绘说明见 [artwork.md](artwork.md)。角色及原作权利归相应权利人。

## 常用工作流

1. 先区分用户要讨论、修改、预览还是发布。修改前查看现有实现，保留用户未提交的工作。只处理本次范围内的文件。
2. 做完网页改动后运行 `node build.mjs`，验证在线入口和离线文件。回复中给出**可直接点击的本地 HTML 链接**，用当前工作区的绝对路径指向 `dist/INTJ.html`。不要只给文字路径、代码片段或尚未更新的线上地址。
3. 通常先本地预览，用户说「同步到 GitHub」「发布」或已明确授权时直接执行，不必重复确认。用户已要求发布时，不要停在预览步骤。默认通过 GitHub Pages 更新，不为日常更新创建 Release。
4. 纯文档维护可以只提交文档。项目约定发生长期变化时，顺手更新本文件。避免写入私人对话、机器路径、凭据、临时任务状态或整段历史日志。
5. 展馆功能的固定编号、范围和进度见 [功能路线图](ROADMAP.md)。按用户指定的编号或名称开展工作，随进展更新对应行和子项。推荐顺序不代表已安排实施或发布。

## 修改入口与构建

这是无框架的静态站，直接打开 `index.html` 即可预览。构建只需 Node.js，无需安装依赖。

| 文件 | 用途与注意事项 |
| --- | --- |
| [index.html](index.html)、[gallery.css](gallery.css)、[gallery.js](gallery.js) | 页面结构、样式、搜索收藏、档案及剧透交互。首页同时是构建输入，保留日志标记和 `site-build`。 |
| [vignettes.js](vignettes.js) | 按角色 ID 绘制档案肖像周围和底部的 SVG 纹样。由 CSS 调整手机布局和亮暗配色，图案记录在 [artwork.md](artwork.md)。 |
| [resonance.js](resonance.js)、[souvenirs.js](souvenirs.js) | 12 题夜展与 24 题巡展共用前 12 题。每个选项绑定分值，六项分别取平均。答题、对照、纪念票和共鸣分享卡在本页完成，答案和昵称不持久化。 |
| [picks.js](picks.js) | 今日寄语按设备本地日期轮换。选番助手用角色 ID 和原始片名关联片单，只展示无剧透的入门资料，按单集时长上限或整片分钟数筛选。「今天看什么？」从当前列表或选番结果中先随机选角色，再选路线。 |
| [exhibits.js](exhibits.js) | 生日历和色彩馆共用档案肖像。生日特展与今日寄语共用本地换日定时器。生日有可靠来源才填 `birthday` 的月日、发布方、网址和馆方寄语，未知时省略该字段。 |
| [characters.js](characters.js) | 角色资料、别名、作品、配音、特展、人格解读与出处、观看入口、分版本结局。稳定的 `id` 关联插画、时间线和收藏，避免改名。 |
| [episodes.js](episodes.js) | `guides` 管片单，`stories` 管精选时间线，`storyTags` 管统一事件选项。文件内有字段顺序说明。 |
| [translations.js](translations.js)、[locale.js](locale.js) | 中文原文对应英文和日文的词典，以及语言、地区、平台路由。动态界面也使用 `tr` 和 `choose`。 |
| [updates.json](updates.json) | 观众与开发者日志共用的数据源。 |
| [build.mjs](build.mjs) | 更新首页资源版本、三份 README 最新动态、完整日志和单文件离线版。 |

- 不手改 `dist/INTJ.html`、`version.json`、`CHANGELOG.md` 或首页和 README 的自动生成区。README 其余正文需分别维护 [中文](README.md)、[英文](README.en.md)、[日文](README.ja.md)。常规构建不刷新 `dist/*.png`。需要刷新三语预览图时，在有 Playwright 和 Chromium 的环境运行 `node scripts/previews.mjs`，使用本机 Edge 时加 `--edge`。
- 构建按首页 `<script defer src="文件名.js"></script>` 的顺序自动内嵌本地脚本。改动后检查离线版没有遗漏本地依赖。构建生成的 `dist/portraits.js` 仅供直接打开本地 index.html 导出票根时加载，不手改。
- 增删角色时同步更新 resonance.js 的 profiles、picks.js 的寄语和入门路线以及相应翻译。增删角色或迁移线上地址时，用装有 zxing-cpp 3 的 Python 运行 `python scripts/ticket-codes.py` 更新 ticket-codes.js。纪念票二维码只指向公开档案，分享卡只指向公开测试 `#quiz`。常规构建不依赖 Python。
- 档案地址使用 `#profile/<id>`，其他栏目追加 `/guide`、`/episodes` 或 `/endings`。切换栏目与角色只替换当前历史记录，返回保留原列表筛选及滚动位置。分享链接不包含个人进度。每位角色的书签用未翻译的季名和原版集号定位，改季名时注意旧书签。回到书签只定位，不能自动展开剧情。
- CSS、JS、WebP 按内容生成版本。在线首页检查 `version.json`，发现变化时保留查询参数和栏目并重载一次。本地文件跳过检查。不要手填版本号或为每次访问强制清空缓存。

## 内容和剧透边界

- 每位角色在 `characters.js` 中固定一个不重复的 `themeColor`（`#RRGGBB`）。从动画或游戏官方发布的原图取色，填写官方页面 `colorSource`，在 `colorSample` 和 [取色记录](colors.md) 同步标注原图、部位和坐标。不要从馆内 AI 插画取色。档案色块和特展主按钮使用原色 `--theme`，深底文字使用 `characterTheme` 自动提亮的 `--accent`。
- 新角色使用唯一英文 ID，补全三语资料、检索别名、来源、观看顺序和时间线。肖像为 `assets/<id>.webp`，采用 4∶5 圆框肖像，按头部整体轮廓居中，保留下巴与圆框之间的空隙。在 artwork.md 和「关于本馆」同步标明出处及 AI 重绘情况。特展另加 `hero-<id>.webp`，建议 3∶1、人物居右，并配两行特展文案。
- 在 `characters.js` 的 `wikipedia.name`、`work` 和 `voice` 中按中、英、日填写角色、作品和声优词条原名。角色没有独立词条或重定向到列表、作品页时，填 `null`。`characterPages` 记录已核对的各站条目名或编号。中文依次选萌娘百科、中文维基百科、Bangumi，英文优先在 `characterPages.englishWiki` 填写该作品英文百科的 `site` 和角色独立页 `url`，缺少时依次选英文维基百科、MyAnimeList、AniList，日文角色名统一使用ピクシブ百科事典，按 `jp` 核对条目名。Bangumi 角色编号用 `bangumi.character`。「角色简介」旁的独立入口使用 `bangumi.subject` 和 `bangumi.person`。按年份核对动画版本，再按角色核对日语声优，避免同名条目。
- 用官网、发行目录、正版平台和分集资料交叉核对。标明日本首播或首发年、单集或整片时长，区分 TV、电影、OVA、特别篇、总集篇和独立路线。保留可选内容，避免重复计算季数。例如《命运石之门》本篇第 25 集是 OVA。
- 剧情和结局默认收起。未展开的标题、事件、正文和出处不要提前写入页面 DOM。所有角色使用相同的事件菜单，筛选仅列匹配集数，遵守已选进度。单集只写截至该集的内容，结局按版本分开，站外链接提示剧透。
- 时间线沿用标明版本的原版集号。柯南按日本编号，国内拆集用 `platformNumbers` 标注并链接第一段。辉夜第三季按 13 集版，素子的 S.A.C. 时间线与 1995 年电影分开。切换观看地区保留展开状态和进度，切换角色或档案栏目则重置。
- 柯南下集预告由 `.github/workflows/conan.yml` 定期读取读卖电视台，只有档期变化才提交。调整 `guides.ai.trailers` 的字段、网址或时间格式时同步修改 `scripts/conan.mjs`，运行 `node --test scripts/conan.test.mjs`。日期使用日本时间，不按周推算。

- 新增角色时在 [全馆监测配置](scripts/catalog.mjs) 注册官方新闻来源。已知版本另有 [监测配置](scripts/targets.mjs)，共用 `episodes.js` 的 `releaseData`。接入作品、处理核对 Issue、更新来源时参照 [维护说明](scripts/README.md)。三语 README 片单条目数随构建更新。提交前执行 `node --test scripts/*.test.mjs`。

- 「即将播出」独立页只汇总整季和整部作品，按日本档期排序，待定档放最后。「TV 单集」预告只在角色档案中展示。观看顺序和时间线共用预告分栏。即将播出默认展开，历史预告默认收起。按日本首日或具体播出时刻归档，只有年、季或月时等明确消息。电视台下集链接过期即隐藏，不归档轮换地址。

## 多语言和平台

- 右上角地球菜单切换 `lang=zh|en|ja`。角色档案和选番助手共用独立的地区选择 `region=cn|global`。优先使用 URL 参数，再用浏览器保存的偏好。首次中文默认中国大陆，英文和日文默认海外。测试交叉组合，如 `?lang=zh&region=global` 和 `?lang=ja&region=cn`。
- 改中文时同步修改词典的完整键和 `[英文, 日文]`，包括两类日志、剧情和片单。漏译会回退到中文。构建会解析 `const translations = ` 后的 JSON 对象，请保留双引号、末尾分号，对象内不要加注释或尾逗号。
- 国内优先哔哩哔哩，可用腾讯视频搜索。海外提供 Crunchyroll、Netflix 等入口，日文另有 Prime 搜索。检查角色档案、片单、分集三处。B 站数字在片单中是季号，在分集中是 ep 号。Crunchyroll 作品 ID 和视频 ID 用途不同。
- 优先核实直链。只有作品页、平台搜索或发行信息时，明确标注实际去向，避免写成「看本集」。海外模式不应把观众引向 B 站分集或显示其拆分编号。不要保证所有地区都能播放。

## 日志、验证与发布

1. 写日志时在 `updates.json` 顶部添加记录，按北京时间倒序，`date` 为 YYYY-MM-DD，`time` 为 HH:mm:ss，另填 `title` 和非空 `items` 数组。观众能直接使用的功能、角色和片单放馆藏日志。构建、缓存、样式微调等用 `"audience": "developer"`。同日记录由网页分组折叠，README 仅展示最新观众更新。
2. 运行 `node build.mjs` 后检查 `git diff --stat` 和 `git diff --check`。对改过的脚本运行 `node --check 文件名`。按改动测试桌面和手机、三语长标题、搜索收藏、地区链接及剧透开合。断网打开 `dist/INTJ.html`，确认插画、翻译和交互可用。外部链接仍需联网。
3. 发布时连同相关生成物一起提交，检查 `git diff --cached --check`。不要强推或混入无关改动。保持 `archive/`、`tmp/` 及环境文件不入库。核实当前分支与远端后推送到 `origin master`。
4. 推送后核对远端提交。网页变更还要确认 Pages 构建对应本次提交，可用 `gh api repos/Tegasus9/intj-cherrywine-archive/pages/builds/latest`。用带新查询参数的线上首页核对构建版本和实际改动，区分已推送与已上线。回复附提交及相关页面链接，并说明未验证的部分。
