import {readFileSync, writeFileSync} from "node:fs";
import {catalog, collect} from "./catalog.mjs";
import {dates, report} from "./releases.mjs";

const ignore = /実写|舞台化|舞台挨拶|ゲーム|ゲームアプリ|パチスロ|パチンコ|コラボ|グッズ|放送記念|公開記念|再放送|再上映|一挙|リバイバル|コンサート|イベント|上映会|サウンドトラック|商品化|展覧会|ブルーレイ|Blu-ray|次回予告|生放送|配信番組|フィギュア|ミュージカル/i;
const launch = /(?:制作|製作|アニメ化|映画化|放送|公開)(?:が|の)?(?:決定|発表)|新作(?:劇場|アニメ)|完全新作|続編決定|タイトル決定/;
const promo = /予告|特報|PV|トレーラー/i;
const active = /延期|変更|中止|中断|放送開始|公開日|放送日|全国公開|ロードショー/;
const labels = {
  "剧场版":["新剧场版","New film","新作劇場版"],
  "OVA":["新作 OVA","New OVA","新作OVA"],
  "TV 特别篇":["TV 特别篇","TV special","TVスペシャル"],
  "TV":["新作 TV 动画","New TV series","新作TVアニメ"]
};

function classify(title) {
  if (/OVA|OAD/i.test(title)) return "OVA";
  if (/TVスペシャル|テレビスペシャル|特別編|特別アニメ/.test(title)) return "TV 特别篇";
  if (/劇場|映画/.test(title)) return "剧场版";
  if (/TVアニメ|テレビアニメ|新シリーズ/.test(title)) return "TV";
}

function seasonOf(title) {
  const n = title.match(/第([1-9一二三四五六七八九十]|\d{2})期|([1-9]\d?)(?:st|nd|rd|th)\s*Season|Season\s*([1-9]\d?)/i);
  const value = n?.slice(1).find(Boolean);
  return Number(value) || "〇一二三四五六七八九十".indexOf(value);
}

function subtitles(item,format,season) {
  if (season>0) return ["第 "+season+" 季","Season "+season,"第"+season+"期"];
  if (item.year) {
    const jp = item.description.match(/『名探偵コナン ([\p{L}\p{N}ー・ 〜]{1,50})』/u)?.[1];
    if (jp==="ふたりの名探偵") return ["两位名侦探","Two Detectives",jp];
    return [0,1,2].map(()=>jp || item.year);
  }
  const chapter = item.title.match(/第([一二三四五六七八九1-9])章/);
  if (chapter) {
    const n = Number(chapter[1]) || "〇一二三四五六七八九".indexOf(chapter[1]);
    return ["第 "+n+" 章","Chapter "+n,"第"+n+"章"];
  }
  return labels[format];
}

function candidates(body) {
  return [...new Set([...body.matchAll(/(?:https:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})(?![\w-])/g)].map(m=>m[1]))];
}

export function discover(owner, config, initial, news, today, knownVideos = new Set()) {
  const data=structuredClone(initial), reviews=[];
  for (const item of news) {
    const {title,date,url,body}=item;
    const review=reason=>reviews.push({reason,url});
    if (date>today || ignore.test(title) || config.known?.test(title)) continue;
    // 分集预告不代表整季 PV，也不能替换已收录的整季预告。
    if (/第\s*\d+\s*話|各話予告|エピソード\s*\d+/.test(title) && promo.test(title)) continue;
    const videoNews=promo.test(title);
    if (!launch.test(title) && !active.test(title) && !videoNews && !item.year) continue;
    if (item.external) { review("公告指向站外，需确认出处"); continue; }
    const season=seasonOf(title);
    let format=season>0 ? "TV" : classify(title);
    if (season>0 && season<=config.season) continue;
    const owned=Object.values(data).filter(r=>r.owner===owner);
    const fresh=launch.test(title) || Boolean(item.year) || (season>config.season && videoNews)
      || (format==="剧场版" && /第.章/.test(title) && videoNews);
    if (!format && !fresh && owned.length===1 && !/第\d+話/.test(title)) format=owned[0].format;
    if (!format || (format==="TV" && season<1 && !/新作|新シリーズ/.test(title) && fresh)) {
      if (/新作|続編|制作決定|製作決定|劇場版|OVA|特報|本予告|PV公開/.test(title)) review("需确认新作类型或所属版本");
      continue;
    }
    const names=subtitles(item,format,season);
    const key=[owner,format,item.year || names[0]].join(":");
    let row=data[key];
    if (!row && !fresh) {
      const matching=owned.filter(r=>r.format===format);
      if (matching.length!==1 || season>0 || /第.章/.test(title)) {review("预告或档期无法唯一对应版本");continue;}
      row=matching[0];
    }
    if (row && date<row.changed) continue;
    if (row && date>row.added && !item.year && season<1 && !/第.章/.test(title)
        && /(?:制作|製作)(?:が)?決定/.test(title) && row.source!==url) {
      review("同类型已有条目，需确认是否为另一部新作");continue;
    }
    const videos=candidates(body);
    if (videos.length>1 || (videoNews && (!videos.length || /キャラ|主題歌|CM|振り返り/.test(title)))) {
      review("需核对官方预告视频");continue;
    }
    const video=(videoNews || (fresh && !item.year)) ? videos[0] : null;
    if (video && video!==row?.video && (knownVideos.has(video) || Object.values(data).some(r=>r.video===video))) {
      review("该视频已收录，请核对是否为同一作品");continue;
    }
    const text=item.description || title+" "+body.replace(/<[^>]+>/g," ").normalize("NFKC");
    let found;
    try {
      found=[...new Set(dates(text,format==="剧场版"?"film":format==="OVA"?"ova":"tv"))];
    } catch {review("日期无效");continue;}
    const delayed=/延期/.test(title), canceled=/(制作|製作|放送|公開|発売)(?:の)?中止/.test(title);
    if (found.length>1 || (found.length && (delayed || canceled || (videoNews && !item.year && !/全国公開|劇場公開|放送開始|ロードショー|公開日|放送日/.test(text))))) {
      review("需核对正片日期");continue;
    }
    if (item.year && !row && !videoNews && !/タイトル|制作決定|公開決定/.test(title)) continue;
    if (!row) {
      row=data[key]={owner,format,names,video:null,date:null,status:"制作已公布",source:url,added:date,changed:date};
      if (item.movie) row.movie=item.movie;
    }
    if (video && row.video!==video) {
      if (row.video && row.videoDate===date) {review("同日出现多条预告");continue;}
      Object.assign(row,{video,videoDate:date});
    }
    const next=found[0];
    if (canceled || delayed) {
      Object.assign(row,{status:canceled?"已取消":"已延期",date:null,source:url});
    } else if (next && next!==row.date) {
      if ((row.date && next.length<row.date.length) || next.slice(0,4)<date.slice(0,4)) {
        review("档期可能对应旧作");continue;
      }
      Object.assign(row,{date:next,status:"已定档",source:url});
    } else if (!next && /変更|中断|公開日|放送日/.test(title)) review("未能识别新的档期");
    if (row.movie && item.movie && row.movie!==item.movie) review("年度电影编号不一致");
    if (item.movie && !row.movie) row.movie=item.movie;
    if (video || next || canceled || delayed) row.changed=date;
  }
  if (reviews.length) return {data:initial,reviews};
  for (const row of Object.values(data)) {
    if (row.owner===owner && row.status==="已定档" && row.date?.length===10 && row.date<today) {
      row.status=({"TV":"连载中","剧场版":"已上映","OVA":"已发行","TV 特别篇":"已播出"})[row.format];
    }
  }
  return {data,reviews};
}

export function publish(source, translations, updates, data, now) {
  const dict=JSON.parse(translations.split("const translations = ")[1].trim().slice(0,-1));
  const additions={}, newTitles=[];
  for (const row of Object.values(data)) {
    if (!row.owner || row.title) continue;
    const name=catalog[row.owner].name;
    const titles=[name,...dict[name]].map((n,i)=>n+" · "+row.names[i]);
    row.title=titles[0];
    additions[row.title]=titles.slice(1);
    newTitles.push(titles);
  }
  if (newTitles.length) {
    const title="新作加入片单";
    additions[title]=["New announcements in the viewing guide","視聴ガイドに新作を追加"];
    const stamp=new Date(now+8*3600000).toISOString();
    const entry={date:stamp.slice(0,10),time:stamp.slice(11,19),title,items:newTitles.map(t=>t[0])};
    updates=updates.replace(/^\[/,"[\n  "+JSON.stringify(entry,null,2).replaceAll("\n","\n  ")+",");
    const fields=Object.entries(additions).filter(([k])=>!dict[k]).map(([k,v])=>"  "+JSON.stringify(k)+": "+JSON.stringify(v)+",");
    if (fields.length) translations=translations.replace("const translations = {",()=>"const translations = {\n"+fields.join("\n"));
  }
  source=source.replace(/const releaseData = (\{[^]*?\n\});/,()=>"const releaseData = "+JSON.stringify(data,null,2)+";");
  return {"episodes.js":source,"translations.js":translations,"updates.json":updates};
}

if (import.meta.main) {
  const read=f=>readFileSync(f,"utf8");
  const source=read("episodes.js");
  let data=JSON.parse(source.match(/const releaseData = (\{[^]*?\n\});/)[1]);
  const known=new Set([...source.matchAll(/"(?:TV|TV 特别篇|OVA|剧场版)", "([\w-]{11})"/g)].map(m=>m[1]));
  const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
  for (const [id,c] of Object.entries(catalog)) {
    try {
      const news=await collect(c);
      const result=discover(id,c,data,news,today,known);
      console.log(id,news.length,"条近期公告",result.reviews.length,"条待核对");
      if (result.reviews.length) report({name:c.name+" · 新作"},result.reviews);
      data=result.data;
    } catch (e) {
      console.error(id,e.message,e.cause?.message);
      process.exitCode=1;
    }
  }
  const files=publish(source,read("translations.js"),read("updates.json"),data,Date.now());
  for(const [name,text] of Object.entries(files)) if (read(name)!==text) writeFileSync(name,text);
}
