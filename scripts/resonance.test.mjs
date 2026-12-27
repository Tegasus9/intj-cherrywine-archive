import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const load = (name, symbol = name) => runInNewContext(readFileSync(new URL("../" + name + ".js", import.meta.url), "utf8") + "\n" + symbol);
const roster = load("characters");
const { profiles, match, axes, scenes, differences } = load("resonance");
const codes = load("ticket-codes", "ticketCodes");
const translations = load("translations");

test("题目、解读与票面内容覆盖所有角色和语言", () => {
  assert.equal(axes.length, 6);
  assert.equal(scenes.length, 2 * axes.length);
  assert(scenes.every(scene => scene.length === 4));
  assert.equal(differences.length, axes.length);
  const keys = [...scenes.flat(), ...axes.flat(), ...differences.flat()];
  for (const {id} of roster) {
    const {point, wish} = profiles[id];
    assert.equal(point.length, axes.length);
    assert(point.every(n => Number.isInteger(n) && n >= 0 && n <= 4));
    const [size, encoded] = codes[id];
    assert.equal(Buffer.from(encoded, "base64").length, Math.ceil(size ** 2 / 8));
    keys.push(wish);
  }
  for (const key of keys) assert(translations[key]?.length === 2 && translations[key].every(Boolean), key);
});

test("全部 5⁶ 种六轴组合都能评分，每位角色都有唯一的满分答卷", () => {
  const first = new Set();
  for (let i = 0; i < 5 ** 6; i++) {
    const point = Array.from({length: 6}, (_, n) => Math.floor(i / 5 ** n) % 5);
    const offset = point.map((value, n) => [2,3].includes(n) ? value - 2 : 2 - value);
    const answers = [...offset.map(n => Math.max(0,n)), ...offset.map(n => Math.max(0,-n))];
    const ranked = match(answers, roster);
    assert.deepEqual([...ranked[0].point], point);
    if (ranked[0].score === 100) {
      first.add(ranked[0].character.id);
      assert(ranked[1].score < 100);
    }
    for (const [j, item] of ranked.entries()) {
      assert(item.score >= 0 && item.score <= 100);
      if (j) assert(ranked[j-1].score >= item.score);
    }
  }
  assert.equal(first.size, roster.length);
});

test("同分先按完全一致项数，再按馆藏顺序，相同答案可复现", () => {
  const answers = Array(12).fill(1);
  const a = match(answers, roster);
  assert.deepEqual(a, match(answers, roster));
  for (const [i, row] of a.entries()) {
    const prev = a[i-1];
    if (prev?.score === row.score) {
      assert(prev.exact > row.exact || (prev.exact === row.exact && prev.index < row.index));
    }
  }
});
