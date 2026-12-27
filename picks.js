"use strict";

// 入门路线只取片单的公开元数据，不读取时间线和结局。
const picks = (() => {
  const wishes = {
    homura: "今天也给自己留一段不用赶路的时间。",
    kurisu: "把那个「为什么」写下来，也许明天就用得上。",
    yukino: "今天的难题，试着只分一半给自己。",
    kaguya: "要不要见一面？这句话就够当邀请函了。",
    kyoko: "再看一眼被划掉的那行字，也许有新发现。",
    ai: "回家绕一点路，去看看傍晚亮起的第一盏灯。",
    victorique: "让今天读到的两句话，在书页间聊一会儿。",
    elaina: "今天走一条陌生的小路，给日记添一行。",
    reina: "挑一小节你喜欢的旋律，照自己的心意再奏一次。",
    motoko: "把通知静音一会儿，听听自己正在想什么。",
    suzune: "把目标拆到足够小，今天就能走出第一步。",
    shinobu: "照顾了那么多人，下一杯热茶留给自己吧。"
  };

  // 按设备本地日历换日。只把年月日转换成连续的日序，夏令时不影响轮换。
  function today(roster, now) {
    const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
    const character = roster[((day % roster.length) + roster.length) % roster.length];
    return { character, wish: wishes[character.id] };
  }

  const lengths = {short: "迷你短篇", season: "12–13 集", series: "24–26 集", ongoing: "长篇连载", film: "电影"};
  const tastes = ["解谜推理", "人物关系", "轻松幽默", "视听氛围", "热血动作", "挑战与成长"];
  const routes = [
    { id: "homura", title: "魔法少女小圆", length: "season", tastes: ["解谜推理", "视听氛围"],
      reason: "童话般的色彩里藏着许多值得留意的细节。", start: "先看 TV 版全 12 集，再接新篇电影。" },
    { id: "kurisu", title: "命运石之门", length: "series", tastes: ["解谜推理", "人物关系"],
      reason: "喜欢慢慢拼线索，也喜欢听伙伴们拌嘴，可以从这里开始。", start: "先看本篇 1–24 集。第 25 集是 OVA，《0》留到后面。" },
    { id: "yukino", title: "第一季", length: "season", tastes: ["人物关系", "挑战与成长"],
      reason: "对白里的停顿和没说出口的话，值得慢慢听。", start: "第一季第 1 集起，接《续》与《完》。OVA 可选看。" },
    { id: "kaguya", title: "第一季", length: "season", tastes: ["人物关系", "轻松幽默"],
      reason: "短篇节奏明快，日常对话也能演出斗智的架势。", start: "从第一季第 1 集开始，按季看完前三季。" },
    { id: "kyoko", title: "弹丸论破", length: "season", tastes: ["解谜推理"],
      reason: "喜欢在群像对白里找矛盾，可以试试这部快节奏推理。", start: "先看初代 13 集，了解游戏《2》后再看动画《3》。" },
    { id: "ai", title: "名侦探柯南", length: "ongoing", tastes: ["解谜推理"],
      reason: "想慢慢追一部长篇，可以跟着一个个案件练习观察。", start: "从日本原版第 1 集起。遇到加长特别篇请多留时间。" },
    { id: "victorique", title: "GOSICK", length: "series", tastes: ["解谜推理", "人物关系"],
      reason: "古典氛围、谜题与两个人的默契，适合一起慢慢品。", start: "从第 1 集看到第 24 集，按顺序看完一季。" },
    { id: "elaina", title: "魔女之旅", length: "season", tastes: ["视听氛围"],
      reason: "每到一座城就换一种风景，适合喜欢短篇旅行故事的人。", start: "从 TV 第 1 集开始，按播出顺序看完 12 集。" },
    { id: "reina", title: "第一季", length: "season", tastes: ["人物关系", "视听氛围", "挑战与成长"],
      reason: "戴上耳机，听个人的音色怎样融进一支乐队。", start: "第一季第 1 集起，第二季后再接高二的电影。" },
    { id: "motoko", title: "攻壳机动队", length: "film", tastes: ["解谜推理", "视听氛围", "热血动作"],
      reason: "想用一个晚上沉进未来都市，可以选这条独立电影路线。", start: "先看 1995 年电影，之后可接《无罪》。无需先看 TV 版。" },
    { id: "suzune", title: "第一季", length: "season", tastes: ["解谜推理", "挑战与成长"],
      reason: "如果你爱琢磨规则和策略，这所学校很适合你。", start: "从第一季第 1 集开始，前三季看完再进二年级篇。" },
    { id: "shinobu", title: "灶门炭治郎立志篇", length: "series", tastes: ["视听氛围", "热血动作", "挑战与成长"],
      reason: "想看招式的节奏和色彩一起发力，就从这部开始。", start: "先看立志篇 26 集，再选无限列车篇 TV 版或电影版。" },
    { id: "motoko", title: "S.A.C. 第一季", length: "series", tastes: ["解谜推理", "热血动作"],
      reason: "想用一集的时间进入科幻警探剧，可以走 TV 路线。", start: "从 S.A.C. 第一季第 1 集开始，再看 2nd GIG。与电影独立。" },
    { id: "reina", title: "欢迎来到北宇治高中吹奏乐部", length: "film", tastes: ["视听氛围", "挑战与成长"],
      reason: "想先听一场浓缩的合奏，可以选第一季总集篇。", start: "这是第一季的电影剪辑版。接着看第二季即可。" },
    { id: "homura", title: "起始的物语", length: "film", tastes: ["视听氛围", "解谜推理"],
      reason: "想用电影节奏看奇幻悬疑，可以选这套上下篇。", start: "先看《起始的物语》，再接《永远的物语》，两部可代替 TV 版。时长只算前篇。" },
    { id: "shinobu", title: "鬼灭学园物语", length: "short", tastes: ["轻松幽默"],
      reason: "只想轻松看几分钟，可以试试平行世界的校园短篇。", start: "从情人节篇第 1 集起，共 4 集。正篇另从立志篇开始。" }
  ];

  function catalog(roster, guides) {
    return routes.flatMap(route => {
      const character = roster.find(c => c.id === route.id);
      const {order = [], extras = []} = guides[route.id] || {};
      const row = [...order, ...extras].find(([title]) => title === route.title);
      if (!character || !row) return [];
      const duration = row[3];
      // 数字为整部电影，文字为单集。区间使用常规集的上限，特别篇不计入。
      const minutes = typeof duration === "number" ? duration
        : Number(duration?.match(/约 (?:\d+–)?(\d+) 分钟/)?.[1]);
      if (!minutes) return [];
      const count = route.length === "ongoing" ? Infinity : Number(row[1].match(/(\d+) 集/)?.[1] || 1);
      return [{ ...route, character, row, minutes, count }];
    });
  }

  function select(entries, {genre, length, time, taste}) {
    const results = entries.filter(entry =>
      (!genre || entry.character.genres.includes(genre)) &&
      (!length || entry.length === length) &&
      (!time || entry.minutes <= time) &&
      (!taste || entry.tastes.includes(taste)));
    // 时间充裕时把能一口气看完的电影排在前面。
    if (time) results.sort((a, b) => Number(b.length === "film") - Number(a.length === "film"));
    return results;
  }
  function fits(entry, time) {
    return Math.min(entry.count, Math.floor(time / entry.minutes));
  }

  // 先抽角色，再抽该角色的入门路线。有两条路线的作品不会因此多一倍机会。
  function random(entries, previous, roll = Math.random) {
    if (!entries.length) return;
    const ids = [...new Set(entries.map(entry => entry.id))];
    const pool = ids.length > 1 ? ids.filter(id => id !== previous?.id) : ids;
    const chooseOne = items => items[Math.floor(roll() * items.length)];
    const id = chooseOne(pool);
    const routes = entries.filter(entry => entry.id === id);
    return chooseOne(routes.length > 1 ? routes.filter(route => route !== previous) : routes);
  }
  return { today, lengths, tastes, catalog, select, fits, random };
})();
