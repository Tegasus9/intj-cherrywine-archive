import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import guides from "../episodes.js";
import {catalog,collect} from "./catalog.mjs";
import {discover,publish} from "./discovery.mjs";

const video='<iframe src="https://www.youtube.com/embed/Test-ID_123"></iframe>';
const news=(title,body="",date="2027-01-01")=>({title,body,date,url:catalog.yukino.url});
const run=(items,data={},today="2027-01-10")=>discover("yukino",catalog.yukino,data,items,today);
test("全馆作品都已配置，年份和版本过滤",()=>{
  assert.deepEqual(Object.keys(catalog).sort(),Object.keys(guides).sort());
  const ignored=["実写映画化決定","TVアニメ第3期 制作決定","ゲーム新作制作決定","劇場版コラボ決定","TVアニメ第4期 再放送決定"];
  assert.deepEqual(run(ignored.map(t=>news(t))).data,{});
  assert.deepEqual(run([news("TVアニメ第4期制作決定","","2028-01-02")]).data,{});
});
test("先公布制作、再添加 PV 和档期，重复运行不重复添加",()=>{
  const first=news("TVアニメ第4期制作決定!");
  const second=news("第4期 本PV公開！",video,"2027-01-02");
  const third=news("第4期 2027年4月3日放送開始","","2027-01-03");
  const {data}=run([first]);
  assert.equal(Object.values(data)[0].video,null);
  const rows=[first,second,third];
  const result=run(rows,data);
  assert.deepEqual(result.reviews,[]);
  const [row]=Object.values(result.data);
  assert.equal(row.video,"Test-ID_123");
  const episode = news("第4期 第2話 予告公開",video.replace("Test-ID_123","Test-ID_456"),"2027-01-04");
  assert.deepEqual(run([episode],result.data),result);
  assert.equal(row.date,"2027-04-03");
  assert.deepEqual(run(rows,result.data),result);
  assert.equal(Object.values(run(rows,result.data,"2027-04-04").data)[0].status,"连载中");
  assert.equal(Object.values(run([news("第4期 放送延期","","2027-01-08")],result.data).data)[0].status,"已延期");
  assert.equal(Object.values(run([news("第4期 制作中止","","2027-01-09")],result.data).data)[0].status,"已取消");
});
test("剧场版、OVA、特别篇，三语和日志只生成一次",()=>{
  const {data}=run([news("新作劇場版制作決定"),news("新作OVA制作決定","2027年3月15日発売"),news("TVスペシャル放送決定")]);
  assert.deepEqual(Object.values(data).map(r=>r.format),["剧场版","OVA","TV 特别篇"]);
  assert.equal(Object.values(data)[1].date,"2027-03-15");
  const read=f=>readFileSync(f,"utf8");
  const out=publish(read("episodes.js"),read("translations.js"),read("updates.json"),data,Date.now());
  assert.equal(JSON.parse(out["updates.json"])[0].items.length,3);
  const dict=JSON.parse(out["translations.js"].split("const translations = ")[1].trim().slice(0,-1));
  for (const row of Object.values(data)) assert.equal(dict[row.title].length,2);
  assert.deepEqual(publish(out["episodes.js"],out["translations.js"],out["updates.json"],data,Date.now()),out);
});
test("同源限制、歧义视频和已有视频不入库",async()=>{
  const html='<p class="newsall-date">2027.01.02</p><h3 class="newsall-title"><a href="https://example.org/">新作OVA制作決定</a></h3>';
  const items=await collect(catalog.yukino,async url=>{assert.equal(url,catalog.yukino.url);return html});
  assert.equal(run(items).reviews.length,1);
  const title="第4期 本PV公開";
  assert.ok(run([news(title,video+" https://youtu.be/Xbcdefghijk")]).reviews.length);
  assert.ok(discover("yukino",catalog.yukino,{},[news(title,video)],"2027-01-02",new Set(["Test-ID_123"])).reviews.length);
});
test("年度剧场版按官网跳转和编号解析，保留既往条目",async()=>{
  const pages=["location.replace('2028/index.html')",'<a href="271201.html" class="news-card"><time datetime="2027-12-01"><p class="news-card__title">劇場版『名探偵コナン』第31弾 特報解禁</p>',video,'<meta name="description" content="劇場版『名探偵コナン テスト』2028年4月1日公開">'];
  const items=await collect(catalog.ai,async()=>pages.shift());
  const {data}=discover("ai",catalog.ai,{},items,"2027-12-02");
  assert.equal(data["ai:剧场版:2028"].movie,31);
  assert.equal(data["ai:剧场版:2028"].date,"2028-04-01");
});
