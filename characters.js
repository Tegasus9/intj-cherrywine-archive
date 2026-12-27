// 顺序决定图鉴中的展位。年份和配音以所列动画的日语版为准。
// wikipedia 按中、英、日排列，角色没有独立词条时填 null。characterPages 单独保留各站的实际条目名。
// bangumi 的 subject 和 person 对应所列动画及其日语声优。
// 生日只录有出处的月日，寄语由本馆撰写。取色点按官方原图左上角为原点，详见 colors.md。
const characters = [
  {
    id: "homura", themeColor: "#978FBF", colorSource: "https://madokamagicausa.com/chara/",
    colorSample: { part: "虹膜", x: 389, y: 333, image: "https://madokamagicausa.com/assets/img/chara/main_homura_1.png" },
    name: "晓美焰", roman: "Akemi Homura", jp: "暁美ほむら",
    work: "魔法少女小圆", year: 2011, voice: "斋藤千和", genres: ["奇幻", "悬疑"],
    wikipedia: {
      name: ["晓美焰", "Homura Akemi", "暁美ほむら"],
      work: ["魔法少女小圓", "Puella Magi Madoka Magica", "魔法少女まどか☆マギカ"],
      voice: ["斋藤千和", "Chiwa Saitō", "斎藤千和"]
    },
    characterPages: {
      moegirl: "晓美焰",
      englishWiki: { site: "Puella Magi Wiki", url: "https://wiki.puella-magi.net/Homura_Akemi" }
    },
    bangumi: { subject: 9717, person: 4249, character: 10440 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss2539"],
      ["Netflix", "https://www.netflix.com/title/70302572"]
    ],
    aliases: "小焰 吼姆拉 晓美炎 魔法少女小圓 魔圆 Puella Magi Madoka Magica xiaomeiyan",
    feature: ["明明是初次见面，她却像认识小圆很久了。", "去保健室的那段路上，她为什么会说出那样的警告？"],
    bio: "见泷原中学的新转学生。自我介绍时，她只在黑板上写下名字，转眼就在课堂和体育场上引起了轰动。她最关心的事，却是阻止鹿目圆与丘比签订契约。",
    reading: "焰总能比别人早几步到达危险现场。她观察对手，准备工具，计算介入的时机。她很少解释自己的计划，可一旦小圆遇险，无论隔得多远，她都会赶来。",
    typeUrl: "https://www.personality-database.com/zh-HK/profile/1312/homura-akemi-mahou-shoujo-madokamagica-mbti-personality-type",
    endings: [
      ["TV 版 · 第 12 话", "小圆许愿消去所有即将诞生的魔女，自己成为了超越时间的「圆环之理」。在被改写的世界里，焰依然记得小圆。她系上小圆留下的红丝带，拿起弓，继续与魔兽战斗。", "https://wiki.puella-magi.net/Madoka_Magica_Episode_12%3A_My_Best_Friend"],
      ["剧场版 · 叛逆的物语", "小圆前来接引她时，焰抓住了那双手，把作为普通少女的鹿目圆从圆环之理中分离出来。她以「恶魔」自称，再次改写世界。这一回，转学进教室的人换成了小圆。", "https://en.wikipedia.org/wiki/Puella_Magi_Madoka_Magica%3A_Rebellion"]
    ]
  },
  {
    id: "kurisu", themeColor: "#9F1618", colorSource: "https://steinsgate.jp/phenogram/story/makise.html",
    colorSample: { part: "领带", x: 196, y: 291, image: "https://steinsgate.jp/phenogram/story/images/story05-img-01.png" },
    birthday: { month: 7, day: 25, publisher: "MAGES.", source: "https://prtimes.jp/main/html/rd/p/000000184.000046985.html",
      wish: "实验先暂停。今天的蜡烛，等你许完愿再吹灭。" },
    name: "牧濑红莉栖", roman: "Makise Kurisu", jp: "牧瀬紅莉栖",
    work: "命运石之门", year: 2011, voice: "今井麻美", genres: ["科幻", "悬疑"],
    wikipedia: {
      name: [null, null, null],
      work: ["命運石之門", "Steins;Gate (TV series)", "STEINS;GATE (アニメ)"],
      voice: ["今井麻美", "Asami Imai", "今井麻美"]
    },
    characterPages: {
      moegirl: "牧濑红莉栖", myAnimeList: "34470/Kurisu_Makise",
      englishWiki: { site: "Steins;Gate Wiki", url: "https://steins-gate.fandom.com/wiki/Kurisu_Makise" }
    },
    bangumi: { subject: 10380, person: 4061, character: 12393 },
    watch: [
      ["Crunchyroll", "https://www.crunchyroll.com/series/GYWE7W5GY/steinsgate"],
      ["Netflix", "https://www.netflix.com/title/80005874"]
    ],
    aliases: "助手 克里斯蒂娜 克莉丝蒂娜 牧濑红莉西 Steins;Gate SG mulaihongliqi mulaihonglixi musehongliqi 牧瀨紅莉栖",
    feature: ["她能当场驳倒一整套时间机器理论，", "也愿意为一个解释不了的实验结果，留在秋叶原的夏天。"],
    bio: "十八岁的脑科学研究者，未来道具研究所的 004 号成员。冈部伦太郎给她起了好几个外号，她每次都要纠正。至于那台能把短信发到过去的微波炉，她决定亲自弄清楚。",
    reading: "红莉栖最有趣的地方是她改变主意的速度。一旦数据推翻原来的判断，她立刻开始设计下一次实验。面对冈部难以启齿的经历，她也用同样的耐心，先听完，再想验证的办法。",
    typeUrl: "https://www.personality-database.com/profile/2681/kurisu-makise-steins-gate-mbti-personality-type",
    endings: [
      ["TV 版 · 第 24 话", "冈部让过去的自己看见了红莉栖倒在血泊中的景象，同时救下了她。他抵达红莉栖与真由理都能活下来的世界线。后来，在秋叶原的街头，一直寻找救命恩人的红莉栖终于与他重逢。", "https://en.wikipedia.org/wiki/List_of_Steins%3BGate_episodes"]
    ]
  },
  {
    id: "yukino", themeColor: "#9AB7C7", colorSource: "https://www.tbs.co.jp/anime/oregairu/character/chara02.html",
    colorSample: { part: "虹膜", x: 537, y: 369, image: "https://www.tbs.co.jp/anime/oregairu/character/img/chara_img_02.jpg" },
    birthday: { month: 1, day: 3, publisher: "TBS", source: "https://www.tbs.co.jp/anime/oregairu/1st/chara/",
      wish: "今天的委托只有一件。请部长坐下来，趁热喝杯红茶。" },
    name: "雪之下雪乃", roman: "Yukinoshita Yukino", jp: "雪ノ下雪乃",
    work: "我的青春恋爱物语果然有问题", year: 2013, voice: "早见沙织", genres: ["校园", "恋爱"],
    wikipedia: {
      name: ["雪之下雪乃", null, null],
      work: ["果然我的青春戀愛喜劇搞錯了。 (動畫)", "My Youth Romantic Comedy Is Wrong, as I Expected", "やはり俺の青春ラブコメはまちがっている。 (アニメ)"],
      voice: ["早見沙織", "Saori Hayami", "早見沙織"]
    },
    characterPages: {
      moegirl: "雪之下雪乃", myAnimeList: "67067/Yukino_Yukinoshita",
      englishWiki: { site: "OreGairu Wiki", url: "https://oregairu.fandom.com/wiki/Yukino_Yukinoshita" }
    },
    bangumi: { subject: 54433, person: 4895, character: 19040 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss1539"],
      ["Netflix", "https://www.netflix.com/title/81465193"]
    ],
    aliases: "春物 大春物 雪乃 侍奉部 果青 Oregairu My Teen Romantic Comedy SNAFU xuezhixiaxuenai",
    bio: "总武高中侍奉部部长。比企谷八幡被带到那间放学后的教室时，雪乃是唯一的部员。她喜欢猫和潘先生，也习惯用一句毫不留情的话拆穿委托人的借口。",
    reading: "有人来求助，雪乃首先想的是，怎样让对方下次能自己处理。她希望每个人都能独立，轮到自己时，却常常把开口求助也当成了失败。",
    typeUrl: "https://www.personality-database.com/ja/profile/4951/yukinoshita-yukino-yahari-ore-no-seishun-love-comedy-wa-machigatteiru-oregairu-mbti-personality-type",
    endings: [
      ["TV 第三季「完」· 第 12 话", "雪乃与八幡合力办完联合舞会。收拾会场时，她终于当面说出了喜欢。新学期，结衣带着一份关于自己、喜欢的人和挚友的委托走进侍奉部，三个人又坐回了那间教室。", "https://beneaththetangles.com/2020/09/24/oregairu-season-3-my-teen-romantic-comedy-snafu-climax-episode-12-this-is-goodbye-then/"]
    ]
  },
  {
    id: "kaguya", themeColor: "#AC0017", colorSource: "https://kaguyasama-anime.com/character/",
    colorSample: { part: "虹膜", x: 271, y: 102, image: "https://kaguyasama-anime.com/assets/3rd/t/img/chara/img_chara01.png" },
    birthday: { month: 1, day: 1, publisher: "动画官网", source: "https://kaguya.love/1st/character/",
      wish: "新年的第一封邀请函，留给想一起走回家的人。" },
    name: "四宫辉夜", roman: "Shinomiya Kaguya", jp: "四宮かぐや",
    work: "辉夜大小姐想让我告白", year: 2019, voice: "古贺葵", genres: ["恋爱", "校园"],
    wikipedia: {
      name: [null, "Kaguya Shinomiya", null],
      work: ["輝夜姬想讓人告白～天才們的戀愛頭腦戰～", "Kaguya-sama: Love Is War", "かぐや様は告らせたい〜天才たちの恋愛頭脳戦〜"],
      voice: ["古賀葵", "Aoi Koga", "古賀葵"]
    },
    characterPages: {
      moegirl: "四宫辉夜",
      englishWiki: { site: "Kaguya-sama wa Kokurasetai Wikia", url: "https://kaguyasama-wa-kokurasetai.fandom.com/wiki/Kaguya_Shinomiya" }
    },
    bangumi: { subject: 248175, person: 19606, character: 66899 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss26274"],
      ["Netflix", "https://www.netflix.com/title/81061754"]
    ],
    aliases: "四宮輝夜 辉夜姬 天才们的恋爱头脑战 Kaguya-sama Love Is War sigonghuiye",
    bio: "秀知院学园学生会副会长，四宫家的千金。她在弓道、音乐和学业上都游刃有余，却会为怎样和白银御行一起回家，提前布置一整套偶遇计划。",
    reading: "辉夜很擅长倒推条件。她先想象白银主动邀请自己的画面，再安排时间、道具和旁观者。推演里最常漏掉的变量，恰好是她自己会害羞。",
    typeUrl: "https://www.personality-database.com/zh-CN/profile/24666/kaguya-shinomiya-kaguyasama-wa-kokurasetai-tensaitachi-no-renai-zunousen-mbti-personality-type",
    endings: [
      ["TV 第三季 · 文化祭篇", "成片的心形气球从钟楼上升起。辉夜得知白银即将赴美留学，也听到了他邀请自己同行的心意。两人在钟楼上接吻，这场告白比赛终于有了意料之外的答案。", "https://en.wikipedia.org/wiki/Kaguya_Shinomiya"],
      ["剧场版 · 初吻不会结束", "圣诞夜，白银送出了一份他觉得拿不出手的礼物。辉夜想要的恰恰是这样笨拙而普通的瞬间。两人坦白了各自怕被看见的那一面，再次接吻，随后正式开始交往。", "https://en.wikipedia.org/wiki/Kaguya-sama%3A_Love_Is_War_%E2%80%93_The_First_Kiss_That_Never_Ends"]
    ]
  },
  {
    id: "kyoko", themeColor: "#E3DBE6", colorSource: "https://www.nbcuni.co.jp/rondorobe/anime/danganronpa/contents/hp0007/index00040000.html",
    colorSample: { part: "头发", x: 160, y: 111, image: "https://www.nbcuni.co.jp/rondorobe/anime/danganronpa/core_sys/images/main/cont/character/chara04.png" },
    birthday: { month: 10, day: 6, publisher: "Anime! Anime!", source: "https://animeanime.jp/article/2022/09/30/72414.html",
      wish: "蛋糕藏在哪里，你大概已经知道了。拆礼物的惊喜还在。" },
    name: "雾切响子", roman: "Kirigiri Kyoko", jp: "霧切響子",
    work: "弹丸论破 希望的学园与绝望高中生", year: 2013, voice: "日笠阳子", genres: ["悬疑", "校园"],
    wikipedia: {
      name: [null, null, null],
      work: ["槍彈辯駁 希望學園與絕望高中生", "Danganronpa: The Animation", "ダンガンロンパ 希望の学園と絶望の高校生"],
      voice: ["日笠陽子", "Yoko Hikasa", "日笠陽子"]
    },
    characterPages: {
      moegirl: "雾切响子", myAnimeList: "63845/Kyouko_Kirigiri",
      englishWiki: { site: "Danganronpa Wiki", url: "https://danganronpa.fandom.com/wiki/Kyoko_Kirigiri" }
    },
    bangumi: { subject: 56093, person: 5119, character: 12887 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ep605596"],
      ["Netflix", "https://www.netflix.com/title/80145301"]
    ],
    aliases: "弹丸论破 弹丸轮舞 枪弹辩驳 Danganronpa Kyouko 超高校级 霧切響子 wuqiexiangzi",
    bio: "希望之峰学园的学生，总戴着一副黑手套。被困在校园里的同学都顶着「超高校级」的头衔，唯独她的才能一栏是空白。调查开始时，她往往已经独自去过了现场。",
    reading: "响子会刻意留下一个问题，等苗木自己发现证词之间的矛盾。这样一来，她在追查案件的同时，也在判断身边谁能独立思考、值得信任。",
    typeUrl: "https://www.personality-database.com/zh-CN/profile/10239/kyko-kirigiri-danganronpa-trigger-happy-havoc-mbti-personality-type",
    endings: [
      ["TV 版 · 第 13 话", "在最后一场学级裁判中，雾切与苗木等人揭穿江之岛盾子的计划。即使校门外的世界可能已经毁坏，六名幸存者还是选择打开大门，一起走出去。", "https://en.wikipedia.org/wiki/List_of_Danganronpa%3A_The_Animation_episodes"],
      ["弹丸论破 3 · 希望篇", "雾切曾因触犯禁行事项而中毒。希望篇揭晓，忌村静子留下的药让她撑到了罪木蜜柑施救。她活了下来，并在重建的希望之峰学园与苗木再次并肩。", "https://en.wikipedia.org/wiki/Danganronpa_3%3A_The_End_of_Hope%27s_Peak_High_School"]
    ]
  },
  {
    id: "ai", themeColor: "#825A49", colorSource: "https://www.ytv.co.jp/conan/character/haibara/",
    colorSample: { part: "头发", x: 144, y: 63, image: "https://www.ytv.co.jp/conan/character/haibara/images/main_pprfvia7njn2d3do8wjj8l97anysnn.png" },
    name: "灰原哀", roman: "Haibara Ai", jp: "灰原哀",
    work: "名侦探柯南", year: 1996, voice: "林原惠美", genres: ["悬疑", "科幻"],
    wikipedia: {
      name: ["灰原哀", null, "灰原哀"],
      work: ["名偵探柯南 (動畫)", "Case Closed (TV series)", "名探偵コナン (アニメ)"],
      voice: ["林原惠", "Megumi Hayashibara", "林原めぐみ"]
    },
    characterPages: {
      moegirl: "灰原哀", myAnimeList: "1743/Ai_Haibara",
      englishWiki: { site: "Detective Conan Wiki", url: "https://www.detectiveconanworld.com/wiki/Ai_Haibara" }
    },
    bangumi: { subject: 899, person: 3919, character: 7043 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss33378"],
      ["Netflix", "https://www.netflix.com/title/80090370"]
    ],
    feature: ["柯南追着线索往前跑。", "灰原哀回过头，看看有没有人跟上来。"],
    aliases: "小哀 宫野志保 雪莉 Sherry Shiho Miyano Conan Detective Conan huiyuanai",
    bio: "寄住在阿笠博士家的转学生，放学后常和少年侦探团一起行动。她有着远超同龄人的化学知识，偶尔一句冷幽默，就能让正要大显身手的柯南哑口无言。",
    reading: "每当柯南准备追上去，灰原往往先想到追踪会留下什么痕迹、会把谁卷进来。她对危险有近乎本能的敏感，却愿意一遍遍为同伴重新计算风险。",
    typeUrl: "https://www.personality-database.com/profile/2318/ai-haibara-detective-conan-mbti-personality-type",
    endings: [
      ["剧场版 · 黑铁的鱼影（2023）", "灰原与直美从潜艇逃出，跨龄识别系统指向她身份的线索也受到干扰。危机末尾，她潜回海中找到失去意识的柯南，为他做人工呼吸，两个人牵着手游向水面。这里记录的是本片的结尾。", "https://www.detectiveconanworld.com/wiki/Black_Iron_Submarine"]
    ]
  },
  {
    id: "victorique", themeColor: "#E5D1AC", colorSource: "https://www.tv-tokyo.co.jp/anime/gosick/chara/",
    colorSample: { part: "头发", x: 85, y: 65, image: "https://www.tv-tokyo.co.jp/anime/gosick/images/chara_01.png" },
    birthday: { month: 12, day: 25, publisher: "Anime! Anime!", source: "https://animeanime.jp/article/2018/01/09/36445_2.html",
      wish: "图书塔顶备好了点心，还有一道只写给你的谜题。" },
    name: "维多利加·德·布洛瓦", roman: "Victorique de Blois", jp: "ヴィクトリカ・ド・ブロワ",
    work: "GOSICK", year: 2011, voice: "悠木碧", genres: ["悬疑", "恋爱"],
    wikipedia: {
      name: [null, null, null],
      work: ["GOSICK", "Gosick", "GOSICK -ゴシック-"],
      voice: ["悠木碧", "Aoi Yūki", "悠木碧"]
    },
    characterPages: {
      moegirl: "维多利加·德·布洛瓦", myAnimeList: "20170/Victorique_de_Blois",
      englishWiki: { site: "Gosick Wiki", url: "https://gosick.fandom.com/wiki/Victorique_de_Blois" }
    },
    bangumi: { subject: 9781, person: 5076, character: 10564 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss856"],
      ["Netflix", "https://www.netflix.com/title/80209888"]
    ],
    aliases: "维多利亚 维多莉加 维多利嘉 维多利加 哥特萝莉侦探事件簿 gosick weiduolijia",
    bio: "圣玛格丽特学园图书馆顶层有座玻璃花园。久城一弥爬上长长的楼梯，在那里遇见了被书堆围住的金发少女。维多利加最怕无聊，一桩离奇的传闻就能让她放下手里的甜点。",
    reading: "她把零碎线索叫作混沌的碎片。别人还在讨论一件怪事有多离奇时，她已经找出了能同时解释所有细节的那条因果链。久城带来的，恰好是书本里缺少的现场。",
    typeUrl: "https://blonderj.wordpress.com/tag/mbti/",
    endings: [
      ["TV 版 · 第 24 话", "战火把两人分隔在不同的国家。维多利加逃离了父亲的掌控，一头金发变成银白，也因此躲过追捕。她辗转来到日本，终于等到从战场归来的久城。", "https://en.wikipedia.org/wiki/Gosick"]
    ]
  },
  {
    id: "elaina", themeColor: "#EEF0F3", colorSource: "https://majotabi.jp/",
    colorSample: { part: "银发", x: 990, y: 258, image: "https://majotabi.jp/assets/character/c1.png?0701" },
    birthday: { month: 10, day: 17, publisher: "ソレオス", source: "https://soreosu.com/news/619/",
      wish: "旅行日记翻到新的一页，今天从一块刚出炉的面包写起。" },
    name: "伊蕾娜", roman: "Elaina", jp: "イレイナ",
    work: "魔女之旅", year: 2020, voice: "本渡枫", genres: ["奇幻"],
    wikipedia: {
      name: [null, null, null],
      work: ["魔女之旅", "Wandering Witch: The Journey of Elaina", "魔女の旅々"],
      voice: ["本渡楓", "Kaede Hondo", "本渡楓"]
    },
    characterPages: {
      moegirl: "伊蕾娜", myAnimeList: "151335/Elaina",
      englishWiki: { site: "Wandering Witch Wiki", url: "https://wandering-witch.fandom.com/wiki/Elaina" }
    },
    bangumi: { subject: 292970, person: 19560, character: 72355 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss34412"],
      ["Netflix", "https://www.netflix.com/title/81333300"]
    ],
    aliases: "伊雷娜 灰之魔女 魔女旅途 Wandering Witch Majo no Tabitabi yileina",
    bio: "因为迷上了《妮可的冒险谭》，年幼的伊蕾娜下定决心成为旅行的魔女。戴上宽檐帽、别好星形胸针，她骑着扫帚造访一个又一个国家，也不忘在日记里夸一夸自己。",
    reading: "伊蕾娜出发前就给自己定下了旅行的边界。她会先弄懂一座城的规矩，再决定要不要插手。她能转身离开，也会在许久以后继续想起某个没能帮到的人。",
    typeUrl: "https://www.personality-database.com/zh-CN/profile/74656/elaina-majo-no-tabitabi-mbti-personality-type",
    endings: [
      ["TV 第一季 · 第 12 话", "在能实现愿望的国度，伊蕾娜遇到了走过不同旅程的自己，也与那个始终困在痛苦回忆里的自己和解。大家决定合写一本书，把各自的日记编成《魔女之旅》。离开这里，她还有下一站。", "https://en.wikipedia.org/wiki/Wandering_Witch%3A_The_Journey_of_Elaina"]
    ]
  },
  {
    id: "reina", themeColor: "#861C3F", colorSource: "https://tv2nd.anime-eupho.com/sp/character/reina/",
    colorSample: { part: "制服领结", x: 157, y: 211, image: "https://tv2nd.anime-eupho.com/img/character/figure/reina01.png" },
    birthday: { month: 5, day: 15, publisher: "动画官网", source: "https://tv2nd.anime-eupho.com/character/reina/",
      wish: "今晚的生日歌，第一声交给山顶的小号。" },
    name: "高坂丽奈", roman: "Kosaka Reina", jp: "高坂麗奈",
    work: "吹响吧！上低音号", year: 2015, voice: "安济知佳", genres: ["校园"],
    wikipedia: {
      name: [null, null, null],
      work: ["吹響吧！上低音號", "Sound! Euphonium", "響け!ユーフォニアム (アニメ)"],
      voice: ["安濟知佳", "Chika Anzai", "安済知佳"]
    },
    characterPages: {
      moegirl: "高坂丽奈", myAnimeList: "120017/Reina_Kousaka",
      englishWiki: { site: "Hibike! Euphonium Wiki", url: "https://hibike-euphonium.fandom.com/wiki/Reina_Kousaka" }
    },
    bangumi: { subject: 115908, person: 11485, character: 29285 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ep28919"],
      ["Netflix", "https://www.netflix.com/title/81681760"]
    ],
    aliases: "京吹 吹响吧上低音号 吹响悠风号 Hibike Euphonium Sound Euphonium Kousaka Reina gaobanlinai",
    bio: "北宇治高中吹奏乐部的小号手。初中最后一场比赛结束，别人都在庆祝拿到金奖，她却为没能晋级而落泪。她想成为特别的人，也想让人一听就认出她的声音。",
    reading: "丽奈很早就想好了自己要吹出怎样的小号声。排练、选拔，甚至和朋友意见相左的时候，她都坚持用同一把尺衡量自己和别人，哪怕那个决定会让自己难过。",
    typeUrl: "https://www.typologycentral.com/threads/hibike-euphonium-mbti.76851/",
    endings: [
      ["TV 第三季 · 第 13 话", "北宇治终于在全国大赛拿下金奖。高中毕业后，丽奈前往美国继续学习小号。久美子走上了另一条路，多年后以老师的身份回到北宇治，带领新一届吹奏乐部。", "https://rabujoi.wordpress.com/2024/06/30/hibike-euphonium-3-13-fin-a-new-breath/"]
    ]
  },
  {
    id: "motoko", themeColor: "#877CFE", colorSource: "https://www.ghostintheshell-sac2045.jp/characters/season1.html",
    colorSample: { part: "头发", x: 720, y: 302, image: "https://www.ghostintheshell-sac2045.jp/M8bxz6AT/wp-content/themes/sac2045_tpl_v7/assets/img/characters/0/main.jpg" },
    name: "草薙素子", roman: "Kusanagi Motoko", jp: "草薙素子",
    work: "攻壳机动队", year: 1995, voice: "田中敦子", genres: ["科幻", "悬疑"],
    wikipedia: {
      name: ["草薙素子", "Motoko Kusanagi", "草薙素子"],
      work: ["攻殼機動隊 (1995年電影)", "Ghost in the Shell (1995 film)", "GHOST IN THE SHELL / 攻殻機動隊"],
      voice: ["田中敦子", "Atsuko Tanaka", "田中敦子 (声優)"]
    },
    characterPages: {
      moegirl: "草薙素子",
      englishWiki: { site: "Ghost in the Shell Wiki", url: "https://ghostintheshell.fandom.com/wiki/Motoko_Kusanagi" }
    },
    bangumi: { subject: 237, person: 3873, character: 84 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ep81216"],
      ["Netflix", "https://www.netflix.com/title/540533"]
    ],
    aliases: "少佐 攻殻機動隊 Ghost in the Shell GITS caotisuzi",
    bio: "公安九课的少佐，全身义体化的行动指挥官。追查能入侵人类记忆的「傀儡师」之余，她喜欢潜入海中，体验浮出水面时仿佛变成了另一个人的感觉。",
    reading: "追捕中，素子反复追问对方真正想得到什么。她愿意为了验证一个猜想，重新审视自己的记忆、身体，甚至审视公安九课交给她的任务。",
    typeUrl: "https://mypersonality.net/blog/article/intj-anime-characters",
    endings: [
      ["押井守剧场版 · 1995", "素子接受傀儡师的提议，与它融合为全新的意识。巴特为她找来一具小女孩外形的义体。她从安全屋醒来，向巴特告别，独自走向与广阔网络相连的城市。", "https://en.wikipedia.org/wiki/Ghost_in_the_Shell_%281995_film%29"]
    ]
  },
  {
    id: "suzune", themeColor: "#A14047", colorSource: "https://you-zitsu.com/1st/character/",
    colorSample: { part: "制服外套", x: 144, y: 254, image: "https://you-zitsu.com/1st/assets/character/2.png" },
    birthday: { month: 2, day: 15, publisher: "动画官网", source: "https://you-zitsu.com/3rd/character.html",
      wish: "把今天的计划表空出一格，给一顿慢慢吃的午饭。" },
    name: "堀北铃音", roman: "Horikita Suzune", jp: "堀北鈴音",
    work: "欢迎来到实力至上主义的教室", year: 2017, voice: "鬼头明里", genres: ["校园", "悬疑"],
    wikipedia: {
      name: ["堀北鈴音", null, "堀北鈴音"],
      work: ["歡迎來到實力至上主義的教室", "Classroom of the Elite", "ようこそ実力至上主義の教室へ"],
      voice: ["鬼頭明里", "Akari Kitō", "鬼頭明里"]
    },
    characterPages: {
      moegirl: "堀北铃音", myAnimeList: "128910/Suzune_Horikita",
      englishWiki: { site: "You-Zitsu Wiki", url: "https://you-zitsu.fandom.com/wiki/Suzune_Horikita" }
    },
    bangumi: { subject: 214272, person: 19339, character: 53767 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ep113353"],
      ["Netflix", "https://www.netflix.com/title/80193178"]
    ],
    aliases: "堀北玲音 实教 欢迎来到实力至上主义教室 Classroom of the Elite Youkoso kubeilingyin",
    bio: "高度育成高中的 D 班学生，坐在绫小路清隆旁边。她入学时就给自己定下了升入 A 班的目标，却很快发现，学校把个人成绩以外的东西也算进了分数。",
    reading: "铃音习惯把考试规则读到最后一行，找出真正决定胜负的条件。起初她把同伴当成计划里难以预测的部分，后来才逐渐看清每个人手里不同的筹码。",
    typeUrl: "https://www.comingsoon.net/anime/features/1591303-classroom-of-the-elite-what-is-suzune-horikitas-mbti-type",
    endings: [
      ["TV 第三季 · 一年级篇", "哥哥堀北学毕业时，铃音剪短了为迎合他而留的长发，赶到校门口送行。两人终于好好道别。她依然想带班级升上 A 班，接下来却要自己决定该成为什么样的人。", "https://en.wikipedia.org/wiki/Classroom_of_the_Elite_season_3"]
    ]
  },
  {
    id: "shinobu", themeColor: "#8162B0", colorSource: "https://demonslayer-anime.com/infinitycastle/character/",
    colorSample: { part: "发梢", x: 601, y: 210, image: "https://demonslayer-anime.com/infinitycastle/assets_1st/img/chara/img_chara_shinobu.jpg" },
    birthday: { month: 2, day: 24, publisher: "动画官网", source: "https://kimetsu.com/anime/news/?id=69610",
      wish: "蝶屋的茶已经沏好。这一次，换大家来照顾你。" },
    name: "蝴蝶忍", roman: "Kocho Shinobu", jp: "胡蝶しのぶ",
    work: "鬼灭之刃", year: 2019, voice: "早见沙织", genres: ["奇幻"],
    wikipedia: {
      name: [null, null, null],
      work: ["鬼滅之刃 (動畫)", "Demon Slayer: Kimetsu no Yaiba (TV series)", "鬼滅の刃 (アニメ)"],
      voice: ["早見沙織", "Saori Hayami", "早見沙織"]
    },
    characterPages: {
      moegirl: "胡蝶忍", myAnimeList: "146736/Shinobu_Kochou",
      englishWiki: { site: "Kimetsu no Yaiba Wiki", url: "https://kimetsu-no-yaiba.fandom.com/wiki/Shinobu_Kocho" }
    },
    bangumi: { subject: 245665, person: 4895, character: 57310 },
    watch: [
      ["哔哩哔哩", "https://www.bilibili.com/bangumi/play/ss26801"],
      ["Netflix", "https://www.netflix.com/title/81091393"]
    ],
    aliases: "胡蝶忍 蟲柱 虫柱 蝶屋 鬼滅之刃 早見沙織 hudieren Shinobu Kocho Kochou Shinobu Demon Slayer Kimetsu no Yaiba",
    bio: "鬼杀队的虫柱，蝶屋的主人。她披着蝶翼般的羽织，说话总带着笑意。受伤的队士在蝶屋接受治疗，也在这里重新练习呼吸，直到身体跟得上手中的刀。",
    reading: "忍很早就看清了自己的力量极限。她把药学、刀的形状和突刺的速度放在一起考虑，为自己设计了一套独特的剑术。她也善于观察别人，面对同样想放弃训练的两个人，她知道谁听得进鼓励，谁更吃激将法。",
    typeUrl: "https://www.personality-database.com/profile/47069/shinobu-kocho-kimetsu-no-yaiba-mbti-personality-type",
    endings: [
      ["TV · 柱训练篇", "忍决定把对付杀害姐姐的鬼的方法告诉香奈乎。无惨现身后，忍与其他柱一同赶往产屋敷宅邸。脚下的门突然打开，她和队士们一起坠入无限城。", "https://en.wikipedia.org/wiki/Demon_Slayer:_Kimetsu_no_Yaiba_season_4"],
      ["剧场版 · 无限城篇 第一章", "忍在无限城遇到了杀害姐姐香奈惠的上弦之贰童磨。她身受重伤，仍以最后一次突刺把童磨钉上天花板。童磨分解了毒素，杀死并吸收了忍。香奈乎赶到时，战斗还没有结束。", "https://www.gamesradar.com/entertainment/anime-movies/demon-slayer-infinity-castle-ending-explained/"]
    ]
  }
];

// 按已核对的条目选站，离线浏览时无需请求站外服务。
function profileSource(c, field, language) {
  const { moegirl, englishWiki, myAnimeList, anilist } = c.characterPages ?? {};
  if (field === "name" && language === "en" && englishWiki) return englishWiki;
  if (field === "name" && language === "ja") {
    return { site: "ピクシブ百科事典", url: "https://dic.pixiv.net/a/" + encodeURIComponent(c.jp) };
  }
  if (field === "name" && language === "zh" && moegirl) {
    return { site: "萌娘百科", url: "https://zh.moegirl.org.cn/" + encodeURIComponent(moegirl) };
  }
  const index = { zh: 0, en: 1, ja: 2 }[language];
  const title = c.wikipedia[field][index];
  if (title) {
    const site = ["维基百科", "Wikipedia", "ウィキペディア"][index];
    return { site, url: `https://${language}.wikipedia.org/wiki/${encodeURI(title.replaceAll(" ", "_"))}` };
  }
  if (field !== "name") return null;
  if (language === "en") {
    if (myAnimeList) return { site: "MyAnimeList", url: "https://myanimelist.net/character/" + myAnimeList };
    if (anilist) return { site: "AniList", url: "https://anilist.co/character/" + anilist };
    return null;
  }
  return { site: "Bangumi", url: "https://bgm.tv/character/" + c.bangumi.character };
}
