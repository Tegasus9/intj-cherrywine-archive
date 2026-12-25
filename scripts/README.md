# 动画预告维护

[工作流](../.github/workflows/conan.yml) 每天北京时间 06:17 检查新作和柯南，周六 17:47、20:47 单独加查柯南。可从 GitHub Actions 手动运行。任务只在数据变化时构建、提交并请求 Pages 发布。抓取失败会保留该作品的数据，其他来源仍可更新。

## 全馆新作发现

[catalog.mjs](catalog.mjs) 按角色 ID 配置各系列的官方新闻列表。新增角色时复制一个使用相同网站结构的配置，例如

```js
yukino: {
  name: "我的青春恋爱物语果然有问题", season: 3,
  adapter: "tbs", url: "https://www.tbs.co.jp/anime/oregairu/news/",
  since: "2026-12-24"
}
```

- `name` 使用词典已有的三语作品键，`season` 为已人工收录的最高季数。按日本日期从 `since` 的次日开始检查，默认从 2026-12-25 开始。共享的公司新闻页用 `filter` 限定作品，`known` 排除已单独跟踪的版本。
- 在 [discovery.mjs](discovery.mjs) 中按作品、类型和季数或篇章去重。跨年柯南电影从官方年度入口取片名、档期、编号和预告。其他作品按三语系列名和季数、篇章或类型生成基础名称。确定正式副标题后可人工更新 `releaseData` 的 `title` 和词典。
- 已确认的制作公告可以先入补充片单，等有唯一可匹配的 YouTube 预告时再显示视频。已有播放顺序和剧情时间线仍由人工维护。自动入馆会写入馆藏日志，构建时统计全部片单条目。
- 未覆盖的 HTML 结构要在 `listing` 或 `articles` 增加解析和测试。监测只覆盖配置的新闻列表，旧站停更、换站、新作独立开站或仅在社交平台发布都可能漏报。遇到核对 Issue 时，先确认同一系列的其他变更，再更新配置中的 `since`。
- 本地运行 `node --test scripts/*.test.mjs`、`node scripts/discovery.mjs`、`node build.mjs`，复查差异。重复运行应当没有额外入馆记录。GitHub Actions 按相同配置运行，不必每增加一个系列就新建工作流。

## 单独追踪已知版本

1. 从官方公告核对版本、预告视频和日本档期。给每个版本分配一个唯一键，例如 `elite5`。
2. 在 [targets.mjs](targets.mjs) 复制一个相同结构的配置。填写作品名、官方新闻列表网址、`type`（`tv` 或 `film`）、用于识别版本的 `match` 和已完整核对的最后一天 `since`（日本日期，检查该日之后的新闻）。需要时用 `exclude` 排除其他篇章，用 `videoMarker` 识别预告缩略图。默认解析带有 `news-*` 文章的页面，Aniplex 分页详情用 `adapter: "aniplex"`。其他 HTML 结构需要在 [releases.mjs](releases.mjs) 的 `articles` 中增加解析并测试。
3. 在 [episodes.js](../episodes.js) 的 `releaseData` 中用同一个键填写 `video`（YouTube ID）、`source`（官方公告网址）、`date` 和 `status`。未定档用 `null` 和「制作已公布」。已公布的时间可写成 `2027`、`2027-春`、`2027-04` 或 `2027-04-03` 形式的字符串。不要把季度折算成具体日期。
4. 在角色的 `trailers` 中使用 `releaseTrailer("elite5", "完整片名", "TV")`，在 `order` 或 `extras` 中使用 `releaseEntry("elite5", "片名", "版本说明")`。同步三语标题、季数和片单统计。影片类型用「剧场版」。
5. 运行 `node --test scripts/*.test.mjs`，再运行 `node scripts/releases.mjs` 并检查差异。此命令会写入本地档期，只有工作流会创建核对 Issue。完成后运行 `node build.mjs`。

## 核对公告

仅在明确对应作品、档期或单一预告视频时自动写入。延期未公布新日期时清空旧档期。精确到日的档期过后，下一次成功检查会按日本日期标为已开播或已上映。只有年份、季节或月份时不会推算首日。开播不代表完结。

遇到冲突或信息不足时，工作流保留该作品当前值并创建或更新核对 Issue。核对链接和同一天其他公告后，手工修正 `releaseData`，把该作品的 `since` 推进至最后完整核对的日期，再关闭 Issue。仅关闭 Issue 会再次触发提醒。官网迁移或改版时检查站点地址和解析器。柯南的轮换预告仍由 [conan.mjs](conan.mjs) 单独处理。
