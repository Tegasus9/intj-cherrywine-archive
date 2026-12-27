import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const load = name => runInNewContext(read(name + ".js") + "\n" + name);
const {roster, profileSource} = runInNewContext(read("characters.js") + "\n({roster: characters, profileSource})");
const {calendar} = load("exhibits");
const translations = load("translations");

function translated(key) {
  assert(translations[key]?.length === 2 && translations[key].every(Boolean), key);
}

test("角色档案有三语维基百科词条和 Bangumi 编号，同一位声优共用档案", () => {
  const voices = new Map();
  const characters = new Set();
  for (const {id, voice, bangumi, wikipedia} of roster) {
    for (const key of ["name", "work", "voice"]) {
      const titles = wikipedia[key];
      assert.equal(titles.length, 3, id + " " + key);
      assert(titles.every(title => (key === "name" && title === null) ||
        (typeof title === "string" && title.trim() && !/[?#]/.test(title))), id + " " + key);
    }
    for (const key of ["subject", "person", "character"]) {
      assert(Number.isSafeInteger(bangumi[key]) && bangumi[key] > 0, id + " " + key);
    }
    assert(!characters.has(bangumi.character), id);
    characters.add(bangumi.character);
    const profile = [bangumi.person, ...wikipedia.voice];
    if (voices.has(voice)) assert.deepEqual(profile, voices.get(voice), voice);
    voices.set(voice, profile);
  }
});

test("角色名按语言选择独立词条，作品与声优仍使用维基百科", () => {
  for (const lang of ["zh", "en", "ja"]) {
    const urls = new Set();
    for (const c of roster) {
      const {url} = profileSource(c, "name", lang);
      assert.equal(new URL(url).protocol, "https:");
      assert(!urls.has(url), c.id);
      urls.add(url);
      if (lang === "ja") assert.equal(decodeURI(url), "https://dic.pixiv.net/a/" + c.jp, c.id);
      if (lang === "zh" && c.characterPages?.moegirl) assert.equal(new URL(url).hostname, "zh.moegirl.org.cn", c.id);
      if (lang === "en" && c.characterPages?.myAnimeList) assert.match(c.characterPages.myAnimeList, /^\d+\/[\w-]+$/);
      for (const field of ["work", "voice"]) {
        assert.equal(new URL(profileSource(c, field, lang).url).hostname, lang + ".wikipedia.org");
      }
    }
  }
});

test("已配置作品专属 Wiki 的英文角色名直接使用相应站名和人物页", () => {
  for (const c of roster) {
    const wiki = c.characterPages?.englishWiki;
    if (!wiki) continue;
    assert.deepEqual(profileSource(c, "name", "en"), wiki, c.id);
    assert(wiki.site.trim(), c.id);
    const {hostname, pathname} = new URL(wiki.url);
    assert.notEqual(pathname, "/", c.id);
    if (hostname.endsWith(".fandom.com")) assert.match(pathname, /^\/wiki\/[^/]+$/, c.id);
  }
});

test("缺少角色独立词条时按各语言的资料源顺序取下一项", () => {
  const c = {
    wikipedia: {name: ["中", "EN", "日"]}, bangumi: {character: 1},
    jp: "日本語名", characterPages: {moegirl: "中", myAnimeList: "1/Name", anilist: 2}
  };
  const sites = () => ["zh", "en", "ja"].map(lang => profileSource(c, "name", lang).site);
  assert.deepEqual(sites(), ["萌娘百科", "Wikipedia", "ピクシブ百科事典"]);
  delete c.characterPages.moegirl;
  assert.equal(profileSource(c, "name", "zh").site, "维基百科");
  c.wikipedia.name.fill(null);
  assert.deepEqual(sites(), ["Bangumi", "MyAnimeList", "ピクシブ百科事典"]);
  delete c.characterPages.myAnimeList;
  assert.deepEqual(sites(), ["Bangumi", "AniList", "ピクシブ百科事典"]);
});

test("生日按月日排序，有可核对的来源与三语寄语，未确认的不填日期", () => {
  const {months, unknown} = calendar(roster, new Date(2026, 11, 27));
  assert.equal(months.length, 12);
  assert.deepEqual(Array.from(unknown, c => c.id).sort(), ["ai", "homura", "motoko"]);
  assert.equal(months.flat().length + unknown.length, roster.length);
  const wishes = new Set();
  for (const [i, month] of months.entries()) {
    let last = 0;
    for (const c of month) {
      const b = c.birthday;
      assert.equal(b.month, i + 1);
      assert(Number.isInteger(b.day) && b.day >= last && b.day > 0);
      last = b.day;
      const date = new Date(2028, i, b.day, 23, 59, 59);
      assert.equal(date.getMonth(), i);
      assert(calendar(roster, date).today.includes(c));
      assert.equal(new URL(b.source).protocol, "https:");
      assert(b.publisher);
      translated(b.wish);
      assert(!wishes.has(b.wish));
      wishes.add(b.wish);
    }
  }
});

test("按本地日期跨年轮换，同一天的多人都进入限定特展，过了午夜移除", () => {
  const group = [
    {birthday: {month: 1, day: 3}}, {birthday: {month: 1, day: 1}},
    {birthday: {month: 1, day: 1}}, {}
  ];
  const before = calendar(group, new Date(2026, 11, 31, 23, 59, 59));
  assert.equal(before.days, 1);
  assert.deepEqual([...before.next], group.slice(1, 3));
  assert.equal(before.today.length, 0);
  for (const hour of [0, 12, 23]) {
    const result = calendar(group, new Date(2027, 0, 1, hour));
    assert.deepEqual([...result.today], group.slice(1, 3));
    assert.deepEqual([...result.months[0]], [group[1], group[2], group[0]]);
    assert.deepEqual([...result.unknown], [group[3]]);
  }
  const after = calendar(group, new Date(2027, 0, 2));
  assert.equal(after.today.length, 0);
  assert.deepEqual([...after.next], [group[0]]);
  assert.equal(after.days, 1);
});

test("闰日只在闰年办特展，跨夏令时仍按日历天数倒计时", () => {
  const leap = [{birthday: {month: 2, day: 29}}];
  assert.equal(calendar(leap, new Date(2027, 2, 1)).today.length, 0);
  assert.equal(calendar(leap, new Date(2028, 1, 28)).days, 1);
  assert.equal(calendar(leap, new Date(2028, 1, 29)).today[0], leap[0]);
  assert.equal(calendar(leap, new Date(2097, 0, 1)).next[0], leap[0]);
  for (const month of [3, 11]) {
    const future = [{birthday: {month, day: 15}}];
    assert.equal(calendar(future, new Date(2026, month - 1, 1, 23)).days, 14);
  }
});

test("全馆主题色唯一，取色部位、坐标、官方原图与出处逐条对应 colors.md", () => {
  const record = read("colors.md").split(/\r?\n/);
  const colors = new Set();
  for (const {name, themeColor, colorSample, colorSource} of roster) {
    assert.match(themeColor, /^#[0-9A-F]{6}$/);
    assert(!colors.has(themeColor));
    colors.add(themeColor);
    const {part, x, y, image} = colorSample;
    translated(part);
    for (const n of [x, y]) assert(Number.isInteger(n) && n >= 0);
    for (const url of [image, colorSource]) assert.equal(new URL(url).protocol, "https:");
    const expected = "| " + name + " | `" + themeColor + "` | " + part + ` | [(${x}, ${y})](${image}) | [`;
    assert(record.some(row => row.startsWith(expected) && row.endsWith(`](${colorSource}) |`)), name);
  }
});
