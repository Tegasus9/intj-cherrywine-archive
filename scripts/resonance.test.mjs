import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const load = (name, symbol = name) => runInNewContext(readFileSync(new URL("../" + name + ".js", import.meta.url), "utf8") + "\n" + symbol);
const roster = load("characters");
const { profiles, match, axes, scenes, shortLength, differences, similarities, insight } = load("resonance");
const codes = load("ticket-codes", "ticketCodes");
const translations = load("translations");
const lengths = [shortLength, scenes.length];

test("两种题量均匀覆盖六项，每个位置的分值均衡，题目与票面内容都有三语版本", () => {
  assert.equal(axes.length, 6);
  assert.deepEqual(lengths, [12, 24]);
  assert.equal(new Set(scenes.map(scene => scene.title)).size, scenes.length);
  const keys = [...axes.flat(), ...differences.flat(), ...similarities.flat()];
  for (const {axis, title, options} of scenes) {
    assert(axes.some(([key]) => key === axis));
    assert.deepEqual(Array.from(options, ([value]) => value).sort(), [0,2,4]);
    keys.push(title, ...options.map(([, label]) => label));
  }
  for (const size of lengths) {
    const questions = scenes.slice(0, size);
    for (const [name] of axes) assert.equal(questions.filter(q => q.axis === name).length, size / axes.length);
    for (const n of [0,1,2]) {
      for (const value of [0,2,4]) assert.equal(questions.filter(q => q.options[n][0] === value).length, size/3);
    }
  }
  for (const {id} of roster) {
    const {point, wish} = profiles[id];
    assert.equal(point.length, axes.length);
    assert(point.every(n => Number.isInteger(n) && n >= 0 && n <= 4));
    keys.push(wish);
  }
  assert.deepEqual(Object.keys(codes).sort(), ["quiz", ...roster.map(c => c.id)].sort());
  for (const [size, encoded] of Object.values(codes)) {
    assert.equal(Buffer.from(encoded, "base64").length, Math.ceil(size ** 2 / 8));
  }
  for (const key of keys) assert(translations[key]?.length === 2 && translations[key].every(Boolean), key);
});

// 依选项含义构造答卷，不依赖 A、B、C 的排列方式。
function answersFor(point, size) {
  const remaining = new Map(axes.map(([axis], i) => [axis, point[i] * size / axes.length]));
  return scenes.slice(0, size).map(({axis, options}) => {
    const amount = remaining.get(axis);
    const value = Math.min(4, amount);
    remaining.set(axis, amount - value);
    return options.findIndex(([n]) => n === value);
  });
}

for (const size of lengths) {
  test(`${size} 题连续选 A、B、C，六项和首位角色均能区分，同一答卷可复现`, () => {
    const results = [0,1,2].map(n => {
      const answers = Array(size).fill(n);
      const ranked = match(answers, roster);
      assert.deepEqual(match(answers, roster), ranked);
      return ranked[0];
    });
    assert.equal(new Set(results.map(r => r.point.join())).size, 3);
    assert.equal(new Set(results.map(r => r.character.id)).size, 3);
  });

  test(`${size} 题能准确还原每位角色，只有本人满分`, () => {
    for (const c of roster) {
      const point = profiles[c.id].point;
      const [best, next] = match(answersFor(point, size), roster);
      assert.equal(best.character, c);
      assert.deepEqual(best.point, point);
      assert.equal(best.score, 100);
      assert(next.score < 100);
      assert(translations[insight(best)]);
    }
  });
}

test("轻量版全部 5⁶ 种六项组合按分数、完全一致项数和馆藏顺序排列", () => {
  const wins = new Map(roster.map(c => [c.id, 0]));
  for (let i = 0; i < 5 ** 6; i++) {
    const point = Array.from({length: 6}, (_, n) => Math.floor(i / 5 ** n) % 5);
    const ranked = match(answersFor(point, shortLength), roster);
    assert.deepEqual([...ranked[0].point], point);
    // 两道三选一合成 0–4 分的答法数分别为 1、2、3、2、1。
    const weight = point.reduce((count, n) => count * (3 - Math.abs(n - 2)), 1);
    const winner = ranked[0].character.id;
    wins.set(winner, wins.get(winner) + weight);
    for (const [j, item] of ranked.entries()) {
      assert(item.score >= 0 && item.score <= 100);
      if (!j) continue;
      const prev = ranked[j-1];
      assert(prev.score >= item.score);
      if (prev.score === item.score) {
        assert(prev.exact > item.exact || (prev.exact === item.exact && prev.index < item.index));
      }
    }
  }
  // 防止中间分值再次过于集中。只检查等概率答卷，不限定每个角色的名次。
  assert.equal([...wins.values()].reduce((a,b) => a+b), 3 ** shortLength);
  assert(Math.max(...wins.values()) < 3 ** shortLength / 4);
});

test("深入版保留半分，后十二题参与匹配，分数等于接近度与共同偏好的均值", () => {
  const point = [2.5, 1.5, 2, 2.5, 1, 2.5];
  const ranked = match(answersFor(point, scenes.length), roster);
  assert.deepEqual([...ranked[0].point], point);
  const answers = Array(shortLength).fill(0);
  assert.notDeepEqual(match([...answers, ...answers], roster)[0].point, match(answers, roster)[0].point);
  for (const row of ranked) {
    let overlap = 0, total = 0;
    row.other.forEach((n, i) => {
      const a = point[i] - 2, b = n - 2;
      if (a * b > 0) overlap += Math.min(Math.abs(a), Math.abs(b));
      total += Math.abs(a) + Math.abs(b);
    });
    assert.equal(row.score, Math.round(50 * (1 - row.distance / 24 + 2 * overlap / total)));
    assert(translations[insight(row)]);
  }
  assert.throws(() => match([0, 1, 2], roster), /Incomplete/);
});
