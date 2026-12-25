import test from "node:test";
import assert from "node:assert/strict";
import { nextBroadcast, updateGuide } from "./conan.mjs";

const page = text => `<div class="trailer_movie_date">${text}</div>`;
const current = page("<span>12</span>月<span>26</span>日（土）よる<span>6:00</span>～放送！");
const now = Date.parse("2026-12-25T19:00:00+09:00");
const date = "2026-12-26T18:00:00+09:00";

test("官方格式、时区、已播未轮换", () => {
  assert.equal(nextBroadcast(current, now), date);
  assert.equal(nextBroadcast(current, Date.parse(date)), null);
  assert.equal(nextBroadcast(current, Date.parse("2026-12-26T23:00:00Z")), null);
});

test("跨年、停播一周和特别时段", () => {
  assert.equal(nextBroadcast(page("１月９日（土）午後５：３０～放送！"), now), "2027-01-09T17:30:00+09:00");
});

test("拒绝缺失、歧义、错星期、过旧及无效时间", () => {
  for (const html of ["", current + current, page("12月26日（土）6:00放送"),
    page("12月26日（日）よる6:00放送"), page("12月26日（土）よる6:99放送"),
    page("12月19日（土）よる6:00放送"), page("12月33日（土）よる6:00放送")]) {
    assert.throws(() => nextBroadcast(html, now));
  }
});

test("仅更新目标时间，重复执行不产生差异", () => {
  const source = `["https://www.ytv.co.jp/conan/trailer/", "预计播出", "${date}"] "${date}"`;
  const next = "2027-01-09T18:00:00+09:00";
  const updated = updateGuide(source, next);
  assert.equal(updated, source.replace(date, next));
  assert.equal(updateGuide(updated, next), updated);
  assert.equal(updateGuide(source, null), source);
  assert.throws(() => updateGuide(source + source, next));
});
