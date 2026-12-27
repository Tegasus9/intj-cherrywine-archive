import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import guides from "../episodes.js";

const load = name => runInNewContext(readFileSync(new URL("../" + name + ".js", import.meta.url), "utf8") + "\n" + name);
const roster = load("characters");
const {today, catalog, select, fits, lengths, tastes} = load("picks");
const entries = catalog(roster, guides);
const translations = load("translations");

function translated(key) {
  assert(translations[key]?.length === 2 && translations[key].every(Boolean), key);
}

test("每日推荐以本地日历为准，跨年、闰日正常轮换，所有角色都有独立寄语", () => {
  for (const [year, month, start] of [[2026,11,28], [2028,1,26], [2026,2,5], [2026,9,29]]) {
    const seen = new Set(), wishes = new Set();
    for (let n = 0; n < roster.length; n++) {
      const pick = today(roster, new Date(year, month, start+n));
      assert.deepEqual(today(roster, new Date(year, month, start+n, 23, 59, 59)), pick);
      translated(pick.wish);
      seen.add(pick.character.id);
      wishes.add(pick.wish);
    }
    assert.equal(seen.size, roster.length);
    assert.equal(wishes.size, roster.length);
    assert.equal(today(roster, new Date(year, month, start)).character,
      today(roster, new Date(year, month, start + roster.length)).character);
  }
});

test("每部作品至少有一个入门选择，推荐理由、顺序与版本说明均有译文", () => {
  assert.deepEqual(new Set(entries.map(e => e.id)), new Set(roster.map(c => c.id)));
  assert.equal(new Set(entries.map(e => e.id + "/" + e.title)).size, entries.length);
  for (const label of [...Object.values(lengths), ...tastes]) translated(label);
  for (const {id, row, title, length, minutes, reason, start, tastes: tags} of entries) {
    assert([...guides[id].order, ...(guides[id].extras || [])].includes(row));
    assert(row[5] && row[0] === title);
    assert(lengths[length] && tags.length && tags.every(t => tastes.includes(t)));
    assert(Number.isFinite(minutes) && minutes > 0);
    assert.equal(typeof row[3] === "number", length === "film");
    for (const key of [title, row[1], reason, start]) translated(key);
    if (typeof row[3] === "string") translated(row[3]);
  }
});

test("时长按单集上限或整片计，电影和独立 TV 路线分别匹配", () => {
  for (const entry of entries) {
    assert(!select(entries, {time: entry.minutes-1}).includes(entry));
    assert(select(entries, {time: entry.minutes}).includes(entry));
  }
  assert.equal(select(entries, {time: 25}).some(e => e.id === "homura"), false);
  assert.equal(select(entries, {time: 26}).find(e => e.id === "homura").title, "魔法少女小圆");
  const movie = {genre: "科幻", length: "film", taste: "视听氛围"};
  assert.equal(select(entries, {...movie, time: 82}).length, 0);
  assert.equal(select(entries, {...movie, time: 83})[0].row[2], 1995);
  assert.equal(select(entries, {genre: "科幻", length: "series", time: 26, taste: "热血动作"})[0].title, "S.A.C. 第一季");
  assert.equal(select(entries, {time: 5})[0].title, "鬼灭学园物语");
  assert.equal(select(entries, {length: "film", time: 30}).length, 0);
  assert.equal(select(entries, {}).length, entries.length);
});

test("估算可看集数不超过入门季总数，时间充足时电影优先，不改变原列表", () => {
  assert.equal(entries.length, 16);
  const list = select(entries, {time: 90});
  assert.equal(list[0].title, "攻壳机动队");
  assert.equal(fits(list[0], 90), 1);
  assert.equal(fits(entries.find(e => e.id === "ai"), 60), 2);
  assert.equal(fits(entries.find(e => e.length === "short"), 30), 4);
  assert.equal(entries[0].title, "魔法少女小圆");
});
