"use strict";

// 档案扉页的单色线稿。主纹样以肖像为圆心，底景独立对齐页脚。
// 坐标只决定纹样的构图，颜色与浓淡由 CSS 根据角色和亮暗主题决定。
const profileBackdrop = (() => {
  const repeat = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join("");
  const place = (shape, x, y, size = 1, angle = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">${shape}</g>`;
  const scatter = (shape, points) => points.map(p => place(shape, ...p)).join("");
  const solid = d => `<path d="${d}" stroke="none" fill="currentColor"/>`;
  const line = d => `<path d="${d}"/>`;
  const faint = shape => `<g opacity=".43">${shape}</g>`;
  const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const star = solid("M0-8 Q.7-.7 6 0 Q.7.7 0 8 Q-.7.7-6 0 Q-.7-.7 0-8");
  const glints = scatter(star, [[38,70,1.1],[66,55,.45],[104,21,.52],[282,53,.66],[328,98,.8],[302,271,.6],[28,238,.58]]);
  const skyline = solid("M0 87V53H6V38H9V35H17V38H21V57H28V44H43V70H52V56H63V66H77V75H88V63H100V72H110V78H126V72H140V80H212V76H238V67H248V73H264V61H278V67H283V53H296V69H302V48H312V60H318V42H328V27H344V52H352V49H360V90H0Z");
  const windows = line("M11 44v8m5-8v8m16-2v12m6-12v12M288 58v7m4-7v7m40-32v19m4-19v19m4-19v19");
  const hills = solid("M0 45 18 38 28 42 60 34 78 53 99 57 141 80 200 84 252 65 272 67 290 51 316 45 337 46 360 32V90H0Z");
  const trace = line("M0 61H28L37 52H60L71 63H90L98 71H125L139 85H216L233 68H258L268 58H307L333 32H360");
  const drawings = {
    // 晓美焰 · 夜空中的罗马数码钟面
    homura() {
      const numerals = ["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
      const dial = repeat(60, i => `<g transform="rotate(${i * 6} 180 180)">
        <path d="M180 7v${i % 5 ? 4 : 10}"/>
        ${i % 5 ? "" : `<text x="180" y="34" text-anchor="middle" font-size="16" font-family="Georgia,serif" stroke="none" fill="currentColor">${numerals[i / 5]}</text>`}
      </g>`);
      return [
        faint(circle(180,180,177) + circle(180,180,167) + circle(180,180,139)) + circle(180,180,143) + dial + glints,
        faint(skyline) + windows + line("M0 63Q22 62 46 42Q96 88 180 83Q264 88 314 42Q338 62 360 63M46 84V37m-4 47V39m272 45V37m4 47V39M0 84H360") +
          faint(repeat(9, i => `<path d="M${52+i*9} ${50+i*6-i*i*.32}V84 M${308-i*9} ${50+i*6-i*i*.32}V84"/>`)) +
          scatter(star,[[25,25,.6],[72,47,.45],[305,26,.7],[354,13,.4]])
      ];
    },

    // 牧濑红莉栖 · 辉光管与多条交汇的世界线
    kurisu() {
      const tube = digit => `<path d="M-15 0v-40Q-15-52-4-54L0-60 4-54Q15-52 15-40V0Z M-17 0h34v6h-34z M-9 6v7m6-7v7m6-7v7m6-7v7 M-11-38v23"/>
        <text x="0" y="-11" font-family="Georgia,serif" font-size="33" stroke-width=".8" text-anchor="middle">${digit}</text>`;
      const curves = repeat(7, i => line(`M-40 ${55+i*20} C80 ${5+i*9} 150 ${40-i*5} 210 115 S313 ${226-i*25} 400 ${40+i*6}`));
      return [
        faint(curves + place(curves,360,366,1,180)) + glints +
          place(tube("0"),32,201,1.05) + place(tube("0"),75,84,.72) + place(tube("4"),322,143,.95),
        faint(trace + repeat(8, i=>line(`M${i*50} 55v35`))) +
          line("M0 68H49L54 64 58 71 64 19 70 85 76 50 81 68H115L120 60 127 76 130 68H245L250 66 255 72 260 68H360") +
          [0,0,4].map((n,i) => place(tube(n),288+i*26,68,.68)).join("")
      ];
    },

    // 雪之下雪乃 · 雪晶与冬日窗棂
    yukino() {
      const flake = repeat(6,i => place(line("M0 0V-24M-5-19 0-14 5-19M-7-14 0-8 7-14M-3-5 0-8 3-5"),0,0,1,60*i));
      const snow = repeat(28, i => circle(i*97%361, i*151%308, i%3*.6+.5));
      return [
        faint(line("M20 0V360M25 0V360M335 0V360M340 0V360M0 91H360M0 95H360M0 231H360M0 235H360") + snow) +
          scatter(flake, [[51,101,1.2,15],[94,40,.6,-10],[289,55,.9,20],[327,160,.58],[25,226,.66],[314,263,1.4,25]]) + glints,
        faint(hills) + line("M0 71Q45 56 100 77T232 79T360 66M0 84Q32 72 80 84M240 91Q277 71 360 84") +
          scatter(flake,[[25,42,.85],[63,64,.4],[331,28,.7,15],[302,48,.33]])
      ];
    },

    // 四宫辉夜 · 月与竹
    kaguya() {
      const bamboo = line("M0 145Q14 44 6-13M4 108l8-1M7 55l7-1M6 5l7-1M10 56Q26 38 50 37M10 90Q-9 66-23 59") +
        solid("M24 44Q26 21 44 9Q38 31 24 44M34 39Q50 25 76 28Q56 39 34 39M39 39Q63 46 72 65Q53 56 39 39M24 45Q46 54 47 84Q29 64 24 45M-5 75Q-11 47-32 38Q-19 59-5 75M-4 76Q-31 78-45 92Q-21 92-4 76");
      const moon = solid("M0-30A30 30 0 1 0 30 0A25 25 0 0 1 0-30");
      return [
        place(moon,274,41,1.06,-12) + faint(circle(274,41,39) + circle(274,41,48)) +
          scatter(bamboo, [[21,26,.87,13],[355,238,1.04,174],[36,301,.81,192]]) + glints,
        place(bamboo,10,-13,.9,-9) + place(bamboo,362,2,.92,32) +
          faint(line("M0 72H115a6 6 0 0 0 0-12H78a5 5 0 0 1 0-10H94M24 79H150M215 80H360M259 72H311a5 5 0 0 0 0-10H232"))
      ];
    },

    // 雾切响子 · 放大镜、指纹与线索
    kyoko() {
      const print = repeat(8,i=>line(`M${-24+i*3} 12a${26-i*3} ${30-i*3} 0 1 1 ${52-i*6} -12q-1 16 -10 32`)) +
        line("M0 4q0 14-12 23M-4 3q0 12-11 19M4 5q0 18-11 25M9 4q0 15-10 28");
      const glass = circle(0,0,42) + circle(0,0,38) + line("M30 30l8 8m3-3 29 29q2 4-5 6L35 41Z") + place(print,0,0,.96,12);
      const pin = circle(0,0,4) + circle(0,0,1);
      return [
        faint(line("M-8 208 45 124 21 41 170 19 309 62 352 169 315 244 227 293 21 41M45 124 309 62 315 244 170 19")) +
          scatter(pin,[[45,124],[21,41],[170,19],[309,62],[315,244]]) +
          place(glass,42,211,.95,-6) + place(print,295,69,.78,-23),
        faint(line("M0 52 55 31 175 91M360 54 313 26 239 82M31 90 68 65 224 90 313 26")) +
          scatter(pin,[[55,31],[313,26],[68,65]]) + place(glass,300,66,.63,-91) + place(print,20,48,.75,28)
      ];
    },

    // 灰原哀 · 六边形分子结构和实验器皿
    ai() {
      const hex = line("M0-29 25-14.5V14.5L0 29-25 14.5V-14.5Z M-20-11 0-23M19-10V10M-20 11 0 23");
      const molecule = hex + place(hex,50,0) + line("M-25-14.5l-23-13M0 29v22M50-29v-22M75 14.5l22 13") +
        circle(-52,-30,5) + circle(0,56,5) + circle(50,-56,5) + circle(102,30,5);
      const flask = line("M-10 0H10V4H7V27L26 64Q29 71 20 71H-20Q-29 71-26 64L-7 27V4H-10ZM-7 4H7M-16 45Q-8 39 0 45T16 45M-12 51h7m-10 6h7m-10 6h7") + circle(6,36,2.4) + circle(-1,22,2);
      return [
        scatter(molecule,[[68,45,.82,20],[302,75,1,-55],[18,233,.87,-60],[334,210,1.1,95]]) +
          faint(circle(96,48,92)+circle(96,48,98)+glints),
        place(flask,38,17,.88) + place(flask,83,41,.55) + place(molecule,291,53,.68,-18) +
          faint(line("M0 80H125M240 80H360M32 26V5M28 5h8M328 34V9M324 9h8"))
      ];
    },

    // 维多利加 · 玻璃花园的穹顶与藏书
    victorique() {
      const ribs = repeat(9,i => line(`M180 16Q${190+i*44} 34 ${180+i*24} 202M180 16Q${170-i*44} 34 ${180-i*24} 202`));
      const arch = line("M0 310V170Q7 34 180 16Q353 34 360 170V310M12 283V180Q11 64 180 43Q349 64 348 180V283M180 0v37M144 23H216M162 12h36M0 113H360M0 119H360M0 195H360M0 248H360");
      const book = line("M-6 0v-56q6-3 12 0V0ZM-6-50H6M-6-45H6M-6-7H6M-6-11H6M0-39v23");
      const shelf = [1,.86,.77,1.08].map((s,i)=>place(book,8+i*13,84,s)).join("") + place(book,77,83,.93,-19);
      return [
        faint(ribs + circle(180,180,164)) + arch + place(star,180,17,1.7) + glints,
        shelf + `<g transform="translate(360) scale(-1 1)">${shelf}</g>` + line("M0 84H360M0 88H360M87 84V70H146Q151 77 146 84M92 70V59H133Q138 64 133 70M217 84V72H265V84")
      ];
    },

    // 伊蕾娜 · 罗盘与山间航路
    elaina() {
      const compass = circle(0,0,33) + circle(0,0,28) + repeat(8,i=>place(
        line("M0-45 6-6 0 0-6-6Z") + solid("M0-45V0L-6-6Z"),0,0,i%2 ? .53 : 1,i*45));
      const route = '<path stroke-dasharray="3 6" d="M-5 203Q42 217 49 112T147 27C210 61 257 16 296 65S370 116 325 163S350 240 310 295"/>';
      return [
        route + glints + place(compass,300,68,1,-16) + place(compass,44,198,.78,17) +
          faint(line("M4 105 83 6M10 110 59 46M304 311 355 247")) + place(star,9,110,1.1),
        faint(hills) + line("M-2 77 51 17 82 55 105 37 163 90M34 36 46 33 50 44 55 34 69 39M233 80 269 51 292 61 325 27 366 78M306 46 322 43 328 51 333 39") +
          solid("M0 86 18 72 40 69 86 88 121 76 156 90H0ZM193 90 234 82 269 74V62H274V53L278 42 282 53V63H292V71L320 67 360 72V90Z")
      ];
    },

    // 高坂丽奈 · 弧形五线谱与小号
    reina() {
      const staff = repeat(5, i => line(`M-30 ${160+i*10} C100 ${-100+i*17} 268 ${170+i*9} 399 ${9+i*9}`));
      const horn = line("M-8 2H8V8H-8ZM8 3H82Q112 3 125-10V21Q112 7 82 7H8ZM83 9Q103 12 91 28Q88 32 78 32H30Q18 32 18 21Q18 10 28 10H74Q81 10 81 18Q81 25 74 25H28") +
        repeat(3,i=>place(line("M0 30V-4H5V30M-2-5H7"),37+12*i,0));
      return [
        staff + faint(place(staff,360,360,1,180)) + place(horn,202,18,.83,18) + glints +
          scatter(star,[[89,80,.9],[38,188,.45],[322,159,1.3],[305,254,.85]]),
        place(horn,17,60,.88,-15) + faint(repeat(5,i=>line(`M-10 ${52+i*6}Q71 ${66+i*7} 152 ${83+i*5}T389 ${5+i*10}`))) + place(star,314,31)
      ];
    },

    // 草薙素子 · 光学刻度、线路与夜城
    motoko() {
      const circuit = repeat(4,i=>place(trace,0,i*8-23)) + circle(125,48,3) + circle(304,49,3);
      const scale = repeat(80,i=>place(line(`M0-162v${i%5?4:13}`),180,180,1,i*4.5));
      return [
        faint(circuit + place(circuit,360,360,1,180) + scale) +
          '<circle cx="180" cy="180" r="147" stroke-dasharray="47 8 120 26" stroke-width="2"/>' +
          line("M22 151H5V202H22M338 151H355V202H338M6 176H42M318 176H354M180 12V39") + circle(15,110,4) + circle(345,234,4),
        faint(skyline) + windows + circuit + line("M6 61V11M21 63V29M324 60V17M345 43V8")
      ];
    },

    // 堀北铃音 · 棋盘、棋子与课本
    suzune() {
      const board = repeat(6, y=>repeat(6,x=>(x+y)%2 ? solid(`M${x*16} ${y*16}h16v16h-16Z`) : ""));
      const rook = line("M-21 0V7H21V0L15-5H-15ZM-15-5V-9L-10-15V-38L-17-43V-58H-9V-51H-4V-58H4V-51H9V-58H17V-43L10-38V-15L15-9V-5M-17-43H17M-10-38H10M-15-9H15");
      const pawn = circle(0,-26,8) + line("M-6-18H6L4-14Q4-5 11-3V1H-11V-3Q-4-5-4-14Z");
      return [
        faint(place(board,39,6,1,33) + place(board,321,327,1,213)) +
          place(rook,296,100,1.1,18) + place(pawn,46,262,1.1,-12) +
          line("M0 203 203 0M0 211 211 0M158 360 360 158M151 360 360 151") + glints,
        place(rook,39,74,.91) + place(pawn,78,80,1.13) +
          line("M223 79V66Q256 55 283 69Q310 55 346 66V79M283 69V85Q310 72 346 79M283 85Q254 72 223 79M218 69V84H282M283 84H351V69") + faint(place(board,324,21,.8,18))
      ];
    },

    // 蝴蝶忍 · 蝶翼与垂藤
    shinobu() {
      const wing = line("M0 1Q6-23 33-27Q41-25 33-10Q30-3 17 1Q32 6 23 18Q16 26 12 19L8 25Q1 19 0 1M0 1Q20-2 33-27M10-7 19-20M8-3Q19-9 29-6M0 1Q18 7 23 18M0 1Q3-18 11-17") +
        faint(solid("M2 3Q12-16 29-21Q19-4 2 3M1 3Q6 10 12 19L8 25Q1 19 1 3"));
      const butterfly = wing + `<g transform="scale(-1 1)">${wing}</g>` + solid("M0-8Q4 4 0 16Q-4 4 0-8");
      const sprig = line("M0 0Q6 46 0 93") + repeat(9,i=>place(solid("M0 0Q-15 2-9 18Q-2 14 0 0M3 0Q19 2 11 17Q4 14 3 0"),i<6 ? 2:0,i*10,1-i*.075,i%2?14:-16));
      return [
        scatter(butterfly,[[285,69,.98,24],[37,187,.74,-35],[309,255,.48,21],[144,37,.38,-20]]) +
          faint(scatter(sprig, [[12,-15,1.56],[44,-9,1.18,5],[84,-9,.77],[351,-24,1.6,4],[323,-24,.71]])) + glints,
        scatter(butterfly,[[43,46,.84,-29],[91,69,.38,6],[311,62,.68,22]]) +
          faint(line("M0 84Q109 50 183 94M150 92Q280 75 360 11") + place(sprig,348,20,.83,8) + place(sprig,326,35,.48))
      ];
    }
  };

  function draw(layer, height, body) {
    return `<svg class="motif ${layer}" aria-hidden="true" viewBox="0 0 360 ${height}" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  }
  return id => {
    const [top, base] = drawings[id]?.() || [glints, faint(hills)];
    return {top: draw("motif-top", 360, top), base: draw("motif-base", 90, base)};
  };
})();
