# 樱桃酒档案馆 · INTJ 女主博览馆

**INTJ Cherry Wine Archive** · GitHub 仓库名 `intj-cherrywine-archive`

「樱桃酒」是本馆对 INTJ 的昵称。馆内收录了 11 位动漫女主角和主要女性角色的故事。你可以从一张肖像开始，沿着 87 个精选集数，回看她们在故事里做过的选择。

用浏览器直接打开 [dist/INTJ.html](dist/INTJ.html) 即可离线参观。单文件版内嵌肖像、3 张特展横幅、标题字体和文字。开发时可直接打开 [index.html](index.html)。

[桌面预览](dist/preview.png) · [手机预览](dist/mobile.png) · [无剧透时间线预览](dist/timeline.png)

## 查找剧情

- 进入角色档案，切到「剧集时间线」。初始只显示版本和集数。点一项才会显示这一集的事件标签、标题、正文和资料链接。
- 「按进度展开」按列表顺序展开到选中的集数，含排在前面的季和篇章。选项仅列已收录的关键集。进度落在两项之间时，选最近看过的一项。
- 「按事件找集」会泄露匹配集数。想避开后续剧透，请先选进度，再查发糖、告白等事件。筛选只列出匹配集数，点击才显示详情。没有匹配结果只说明选集里暂无记录。
- 「死亡」仅指角色本人在对应故事线中的死亡。未确认的情况另标「生死未卜」。「发糖」是对亲密互动的观众解读。
- 点击「全部隐藏」可重置进度和筛选。切换栏目、关闭档案或换人时也会收起剧情。「故事结局」按具体版本单独展开。
- 集数按标明的电视动画版本排列。《名侦探柯南》沿用日本原版编号。《辉夜大小姐》第三季使用 13 集拆分版。《攻壳机动队》的 TV 时间线选用 S.A.C. 第一季，与 1995 年剧场版分别阅读。

## 观展与收藏

- 「作品年表」使用所列动画的开播或上映年份，角色可能在之后的集数登场。
- 按 `/` 搜索姓名、别名、作品或配音演员。回车打开第一项。左右方向键切换特展或档案，`Esc` 关闭档案。
- 收藏保存在当前浏览器。更换设备、浏览器、文件路径或清除网站数据后，收藏可能不再可见。外部资料需要联网，可能含剧透。

## 增加角色

1. 在 [characters.js](characters.js) 中复制一份角色记录，修改唯一的英文 `id`、基本资料、简介、解读及依据。题材从 [gallery.js](gallery.js) 的 `filters` 中选取。每个 `endings` 条目按「版本名、结局简介、资料链接」填写。
2. 在 [episodes.js](episodes.js) 的 `stories` 中用相同的 `id` 添加时间线。各季按播出顺序排列，`season` 为版本名，`source` 为分集资料地址。每行 `episodes` 依次填入集数、空格分隔的标签、事件标题、截至当集的描述、可选的单集链接。若未填写全季来源则应提供单集链接。
3. 在 [assets](assets/) 放入 `id.webp`，建议竖版 4∶5。特展角色另加 `hero-id.webp`，建议横版 3∶1、人物居右，并填写两行 `feature`。标题字体使用了字形子集，新增汉字由系统字体补齐。
4. 刷新 `index.html` 预览。运行 `node build.mjs` 重新生成单文件版。构建仅使用 Node.js 内置模块。

## 资料与署名

INTJ 是观众的解读。选角包括女主角和群像中的主要女性角色。各档案的「站外讨论」链接到人格解读，展开剧情后可从「分集资料」和「剧情资料」查看分集梗概、作品资料或剧评。相似站点有 [Personality Database 的 INTJ 动漫角色目录](https://www.personality-database.com/type/15/intj-anime-characters) 和 [AniBase 中文人物档案](https://anibase.net/zh-hans/character/mw0Yn/%E7%89%A7%E6%BF%91%E7%BA%A2%E8%8E%89%E6%A0%96)。

角色和配音资料还参考了[《魔法少女小圆》](https://www.madoka-magica.com/tv/youtube-streaming/character/)、[《命运石之门》](https://steinsgate.jp/sgflash.html)、[《春物》](https://www.tbs.co.jp/anime/oregairu/character/chara02.html)、[《辉夜大小姐》](https://kaguya.love/1st/character/)、[《弹丸论破》](https://www.nbcuni.co.jp/rondorobe/anime/danganronpa/contents/hp0011/index00220004.html)、[《名侦探柯南》](https://www.ytv.co.jp/conan/character/haibara/)、[《GOSICK》](https://mhasac.static.jp/voice/prg/0699.htm)、[《魔女之旅》](https://www.youtube.com/watch?v=3zStBd6qVbw)、[《吹响吧！上低音号》](https://movie3.anime-eupho.com/character/)、[《攻壳机动队》](https://www.bnfw.co.jp/eye/works/809/)和[《欢迎来到实力至上主义的教室》](https://you-zitsu.com/1st/character/)的作品页和角色资料。

网页插画是 AI 生成的同人作品。详见[生成提示词与文件清单](artwork.md)。标题字体使用 [Noto Serif SC](https://fonts.google.com/specimen/Noto+Serif+SC) 子集，授权文件见 [OFL.txt](assets/OFL.txt)。
