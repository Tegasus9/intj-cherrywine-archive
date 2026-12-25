import test from "node:test";
import assert from "node:assert/strict";
import { articles, inspect, reconcile } from "./releases.mjs";
import { targets } from "./targets.mjs";

const {kaguyaFinal: film, elite5: tv, elainaFilm: witch} = targets;
const previous = {date:null, status:"制作已公布", video:"abcdefghijk"};
const news = (title, body="", date="2026-12-26") => ({title, body, date, url:film.url});
const run = (items, state=previous, today="2026-12-27") => reconcile(film,state,items,today);

test("按公告分隔，只接受当前作品的日期，支持全角数字及季、月、日", async () => {
  const html = '<article id="news-261226-1"><div class="entry-date"><span>2026.12.26</span></div><h2 class="entry-title"><span>新作劇場版 ２０２７年４月３日（土）全国公開！</span></h2></article>';
  const items = await articles(witch,async()=>html);
  assert.equal(inspect(witch,items[0]).date,"2027-04-03");
  assert.equal(inspect(tv,news("5th Season 2027年春放送決定")).date,"2027-春");
  assert.equal(inspect(tv,news("5th Season 2027年10月より放送開始")).date,"2027-10");
  assert.deepEqual(inspect(tv,news("5th Season 後半 2027年10月放送開始")),{});
  assert.deepEqual(inspect(film,news("完結編 先行上映会 2027年1月1日公開")),{});
  assert.ok(inspect(film,news("2027年公開決定")).review);
  await assert.rejects(articles(witch,async()=>"missing"));
});

test("Aniplex 仅访问同作品的公告详情，读取唯一的官方预告",async()=>{
  const html = '<a href="/lineup/kaguya05/news/detail/?id=123" class="p-news-article"><div class="p-news-article__title">完結編 本予告公開</div><div class="p-news-article__date">2026.12.26</div></a>';
  const detail = '<div class="p-news-single__text"><iframe src="https://www.youtube.com/embed/Abcde-123_4"></iframe></div></div>';
  const items=await articles(film,async url=>url===film.url?html:detail);
  assert.equal(run(items).state.video,"Abcde-123_4");
  assert.ok(inspect(film,news("完結編 特報",detail+" https://youtu.be/abcdefghijk")).review);
  assert.ok(inspect(film,news("完結編 本予告 2027年3月1日公開",detail)).review);
});

test("延期取消旧日期，重新定档后不回退，播出后更新状态",()=>{
  const first=news("完結編 2027年1月1日公開");
  const delayed=news("完結編 公開延期のお知らせ","","2026-12-27");
  const reset=news("完結編 2027年2月3日全国公開","","2026-12-28");
  const items=[first,delayed,reset];
  const postponed=run(items).state;
  assert.equal(postponed.status,"已延期");
  assert.equal(postponed.date,null);
  const scheduled=run(items,postponed,"2026-12-29").state;
  assert.equal(scheduled.date,"2027-02-03");
  assert.deepEqual(run(items,scheduled,"2026-12-30").state,scheduled);
  const released=run(items,scheduled,"2027-02-04").state;
  assert.equal(released.status,"已上映");
  assert.deepEqual(run(items,released,"2027-02-05").state,released);
  assert.equal(reconcile(tv,scheduled,[],"2027-02-04").state.status,"已开播");
  assert.equal(run([],{status:"已定档",date:"2027-春"},"2027-06-01").state.status,"已定档");
});

test("同日冲突、错误日期及模糊公告保留原值并请求核对",()=>{
  for(const items of [
    [news("完結編 2027年公開"),news("完結編 2028年公開")],
    [news("完結編 2027年2月29日公開")],
    [news("完結編 公開日変更のお知らせ")],
    [news("完結編 2027年1月1日公開延期 2027年5月1日公開")]
  ]) {
    const result=run(items);
    assert.deepEqual(result.state,previous);
    assert.ok(result.reviews.length);
  }
});
