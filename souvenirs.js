"use strict";

(() => {
  const quiz = $("#quiz");
  const ticket = $("#ticket");
  const { scenes, shortLength, axes, match, profiles, insight } = resonance;
  const answers = [];
  let total = shortLength;
  let matches = [];
  const close = () => `<button class="round dismiss" aria-label="${tr("关闭")}">${icon("close")}</button>`;
  const note = tr("仅供娱乐 · 答案只在本页使用");
  const method = tr("每题按选项含义计 0、2 或 4 分，每项取 2 题或 4 题的平均值。共鸣度一半看六项有多接近（1 − 总分差 ÷ 24），一半看偏好有多重合（1 − 总分差 ÷ 双方离中点 2 的总距离）。分差均取绝对值，双方全为中点时重合度为 100%。四舍五入后同分，先看完全一致的项数，再按图鉴顺序排列。角色分值来自馆内解读，仅供娱乐。");

  function display(html) {
    quiz.innerHTML = close() + html;
    if (!quiz.open) quiz.showModal();
    quiz.scrollTop = 0;
    $("#quiz-title").focus({preventScroll: true});
  }

  function welcome() {
    display(`
      <div class="quiz-welcome">
        <div class="quiz-emblem" aria-hidden="true">${$("#quiz-open .compass").outerHTML}</div>
        <h2 id="quiz-title" tabindex="-1" aria-describedby="quiz-intro quiz-privacy">${tr("灵魂共鸣测试")}</h2>
        <p id="quiz-intro">${tr("凭直觉选择，看看你和哪三位角色最合拍。")}</p>
        <div class="quiz-modes" role="radiogroup" aria-label="${tr("选择题量")}">
          ${[shortLength, scenes.length].map((count, i) => `
            <label><input type="radio" name="quiz-length" value="${count}" ${total === count ? "checked" : ""}>
              <strong>${tr(i ? "深入版" : "轻量版")}</strong>
              <span>${tr(i ? "24 题 · 夜展与巡展" : "12 题 · 夜展")}</span>
            </label>`).join("")}
        </div>
        <div id="quiz-privacy">
          <strong>
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/></svg>
            ${tr("请放心作答")}
          </strong>
          <p>${tr("本馆不收集你的答案或测评结果。匹配在浏览器内完成，刷新页面就会清空本次记录。")}</p>
        </div>
        <button class="souvenir-primary" id="quiz-start">${tr("开始测评")}${icon("arrow")}</button>
        <small>${tr("本测评仅供娱乐")}</small>
      </div>`);
    $("#quiz-start").onclick = () => {
      total = Number(quiz.querySelector("input:checked").value);
      answers.length = 0;
      ask(0);
    };
  }

  function ask(i) {
    const { title, options } = scenes[i];
    display(`
      <div class="quiz-kicker">${icon("spark")} ${tr(total === shortLength ? "轻量版" : "深入版")} <b>${pad(i+1)} / ${total}</b></div>
      <progress value="${i+1}" max="${total}" aria-label="${tr("灵魂共鸣测试")}"></progress>
      <h2 id="quiz-title" tabindex="-1">${tr(title)}</h2>
      <div class="quiz-options">${options.map(([, option], n) => `
        <button aria-pressed="${answers[i] === n}"><b>${"ABC"[n]}</b>${tr(option)}${icon("chevron")}</button>`).join("")}
      </div>
      <div class="quiz-bottom">
        <button id="quiz-back">← ${tr(i ? "上一题" : "切换题量")}</button>
        <small>${note}</small>
      </div>`);
    $("#quiz-back").onclick = i ? () => ask(i - 1) : welcome;
    quiz.querySelectorAll(".quiz-options button").forEach((button, n) => {
      button.onclick = () => {
        answers[i] = n;
        if (i + 1 < total) ask(i + 1);
        else results(match(answers, characters).slice(0, 3));
      };
    });
  }

  function results(top) {
    matches = top;
    display(`
      <h2 id="quiz-title" tabindex="-1">${tr("你的共鸣角色")}</h2>
      <div class="matches">${top.map(({character: c, score}, i) => `
        <button style="${characterTheme(c)}" aria-controls="match-info">
          ${medallion(c)}<b>${c.name}</b><span>${pad(i+1)} · ${score}%</span>
        </button>`).join("")}
      </div>
      <div id="match-info" aria-live="polite"></div>
      ${total === shortLength ? `<button id="quiz-more">${tr("续答 12 题，查看深入版结果")} ${icon("arrow")}</button>` : ""}
      <div class="quiz-bottom"><button id="quiz-reset">↻ ${tr("重新测试")}</button><small>${note}</small></div>`);
    const tabs = [...quiz.querySelectorAll(".matches button")];
    function select(i) {
      tabs.forEach((b, n) => b.setAttribute("aria-pressed", String(i === n)));
      const { character: c, gaps, point, other, score } = top[i];
      const near = gaps.indexOf(Math.min(...gaps));
      const far = gaps.lastIndexOf(Math.max(...gaps));
      const comparison = tr(resonance.differences[far][Number(point[far] > other[far])]);
      const reading = tr(insight(top[i]));
      const axis = n => `<div class="axis">
        <b>${tr(axes[n][0])}</b>
        <span>${tr(axes[n][1])}</span>
        <div class="scale" role="img" aria-label="${tr("你")} ${point[n]} / 4 · ${tr("她")} ${other[n]} / 4">
          <i style="left:${point[n]*25}%"></i><i style="left:${other[n]*25}%"></i>
        </div><span>${tr(axes[n][2])}</span></div>`;
      $("#match-info").innerHTML = `
        <div class="match-copy">
          <strong>${tr("共鸣度")} ${score}%</strong>
          <p>${reading} ${gaps[far] && reading !== comparison ? comparison : ""}</p>
          <div class="match-notes">${gaps[far] === 0 ? tr("六项选择完全一致") : gaps[near] === gaps[far] ? tr("六项差距相同") :
            `<span>${tr("最接近")} · ${tr(axes[near][0])}</span><span>${tr("差异最大")} · ${tr(axes[far][0])}</span>`}</div>
        </div>
        <details>
          <summary>${tr("查看六项对照与计分方式")}</summary>
          <div class="legend"><i></i>${tr("你")} <i></i>${c.name}</div>
          ${axes.map((_, n) => axis(n)).join("")}
          <p>${c.reading}</p>
          <p>${method}</p>
        </details>
        <div class="match-actions">
          <button class="souvenir-primary" id="match-share" aria-haspopup="dialog">${icon("share-icon")}${tr("分享共鸣卡")}</button>
          <button id="match-ticket" aria-haspopup="dialog">${icon("ticket-icon")}${tr("领取纪念票")}</button>
          <button data-id="${c.id}">${tr("查看档案")} ${icon("arrow")}</button>
        </div>`;
      $("#match-share").onclick = () => openTicket(c, score, reading);
      $("#match-ticket").onclick = () => openTicket(c, score);
    }
    tabs.forEach((tab, i) => tab.onclick = () => select(i));
    select(0);
    if (total === shortLength) $("#quiz-more").onclick = () => {
      total = scenes.length;
      matches = [];
      ask(shortLength);
    };
    $("#quiz-reset").onclick = () => { answers.length = 0; matches = []; welcome(); };
  }

  // 关闭后可从大厅继续。刷新时丢弃答题数据，不写入网址、书签或本地存储。
  const openQuiz = () => quiz.childElementCount ? quiz.showModal() : welcome();
  $("#quiz-open").onclick = openQuiz;
  function visitQuiz() {
    if (location.hash === "#quiz" && !quiz.open) openQuiz();
  }
  window.addEventListener("hashchange", visitQuiz);
  quiz.addEventListener("close", () => {
    if (location.hash === "#quiz" && !quiz.open) history.replaceState(null, "", "#home");
  });
  visitQuiz();
  profile.addEventListener("click", e => {
    if (!e.target.closest("#profile-ticket")) return;
    const result = quiz.open && matches.find(item => item.character === currentProfile);
    openTicket(currentProfile, result?.score);
  });
  profile.addEventListener("close", () => { if (ticket.open) ticket.close(); });

  let localPortraits;
  async function portraitURL(id) {
    if (location.protocol !== "file:" || window.inlineArt) return artwork(id);
    localPortraits ??= new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "dist/portraits.js?v=" + build.version;
      script.onload = () => resolve(window.ticketPortraits);
      script.onerror = () => { localPortraits = null; reject(new Error(script.src)); };
      document.head.append(script);
    });
    return (await localPortraits)[id];
  }

  async function picture(src) {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }

  // 二维码预先编码，只包含固定的公开档案或测试地址。每格按整数像素绘制，留白也在矩阵内。
  function drawCode(ctx, id, centerX, centerY) {
    const [width, encoded] = ticketCodes[id];
    const bits = atob(encoded);
    const unit = Math.floor(250 / width);
    const size = width * unit;
    const x = centerX - Math.floor(size / 2), y = centerY - Math.floor(size / 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#161021";
    for (let i = 0; i < width * width; i++) {
      if (bits.charCodeAt(i >> 3) & (128 >> (i % 8))) {
        ctx.fillRect(x + (i % width) * unit, y + Math.floor(i / width) * unit, unit, unit);
      }
    }
  }

  async function makeTicket(canvas, c, heading, scanHint, reading) {
    const motif = profileBackdrop(c.id).top.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" color="#ffe6b1" ');
    const [portrait, pattern] = await Promise.all([
      portraitURL(c.id).then(picture),
      picture("data:image/svg+xml;charset=utf-8," + encodeURIComponent(motif)),
      document.fonts.load('600 72px "Gallery Song"', c.name)
    ]);
    const now = new Date();
    const date = [now.getFullYear(), pad(now.getMonth()+1), pad(now.getDate())].join(".");
    const number = pad(characters.indexOf(c)+1) + "–" + date.replaceAll(".", "") + "–" + pad(now.getHours()) + pad(now.getMinutes());
    const ctx = canvas.getContext("2d");
    const cream = "#fff8ea", gold = "#ebcf98", ink = "#281d36";
    const serif = '"Gallery Song", Georgia, "Yu Mincho", SimSun, serif';
    const font = 'system-ui, "Microsoft YaHei", sans-serif';
    function text(value, x, y, size, color, family = font, width = 900, align = "center") {
      ctx.font = `${family === serif ? 600 : 500} ${size}px ${family}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(value, x, y, width);
    }
    // 长句分两行，英文按词拆分，中日文优先在靠近中间的标点后换行。
    function verse(value, x, y, size, width, color, align = "center") {
      ctx.font = `500 ${size}px ${font}`;
      const measure = line => ctx.measureText(line).width;
      if (measure(value) <= width) return text(value, x, y, size, color, font, width, align);
      const joiner = lang === "en" ? " " : "";
      const units = value.split(joiner);
      let lines = [value], best = Infinity;
      for (let i = 1; i < units.length; i++) {
        if (/^[。，、！？]/.test(units[i])) continue;
        const left = units.slice(0, i).join(joiner), right = units.slice(i).join(joiner);
        const longest = Math.max(measure(left), measure(right));
        const cost = longest - (longest <= width && /[，、,]$/.test(left) ? width / 4 : 0);
        if (cost < best) {
          lines = [left, right];
          best = cost;
        }
      }
      const fit = Math.min(size, Math.floor(size * width / Math.max(...lines.map(measure))));
      lines.forEach((line, i) => text(line, x, y + (i - .5) * size * 1.36, fit, color, font, width, align));
    }
    function ring(r, color, weight) {
      ctx.beginPath();
      ctx.arc(540, 564, r, 0, Math.PI * 2);
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    const light = ctx.createRadialGradient(540, 505, 170, 540, 505, 775);
    light.addColorStop(0, c.themeColor);
    light.addColorStop(1, "#161020");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 1080, 1240);
    ctx.fillStyle = "#120c216b";
    ctx.fillRect(0, 0, 1080, 1240);
    ctx.globalAlpha = .48;
    ctx.drawImage(pattern, 0, 0, 1080, 1080);
    ctx.globalAlpha = 1;
    const shade = ctx.createLinearGradient(0, 0, 0, 330);
    shade.addColorStop(0, "#130e23e6");
    shade.addColorStop(1, "#130e2300");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1080, 330);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(31, 31, 1018, 1558);
    ctx.lineWidth = 1;
    ctx.strokeRect(43, 43, 994, 1534);
    text("C H E R R Y W I N E    A R C H I V E", 540, 117, 37, gold, "Georgia");
    text(heading + "   ✦   INTJ", 540, 179, 32, cream);
    ring(329, gold, 2);
    ring(310, c.themeColor, 18);
    ring(304, cream, 4);
    ctx.save();
    ctx.clip();
    const w = 608 * 1.58, h = w * portrait.height / portrait.width;
    ctx.drawImage(portrait, 540 - w/2, 564 - h*.38, w, h);
    ctx.restore();
    text(c.name, 540, 1001, 82, cream, serif, 882);
    text(lang === "en" ? c.jp : c.roman.toUpperCase(), 540, 1064, 35, gold, "Georgia");
    verse(tr(profiles[c.id].wish), 540, 1161, 40, 900, cream);
    ctx.fillStyle = "#fff5df";
    ctx.fillRect(0, 1240, 1080, 380);
    ctx.fillStyle = c.themeColor;
    ctx.fillRect(0, 1592, 1080, 28);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#98734a";
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.moveTo(0, 1240);
    ctx.lineTo(1080, 1240);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalCompositeOperation = "destination-out";
    for (const x of [0, 1080]) {
      ctx.beginPath();
      ctx.arc(x, 1240, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    const codeX = 866;
    drawCode(ctx, reading ? "quiz" : c.id, codeX, 1390);
    text(scanHint, codeX, 1562, 36, ink, font, 350);
    if (reading) {
      // 分享卡不印票号、日期和昵称。
      verse(reading, 83, 1498, 39, 615, ink, "left");
      return (_, score) => {
        ctx.fillStyle = "#fff5df";
        ctx.fillRect(65, 1280, 658, 125);
        text(score === undefined ? tr("灵魂共鸣测试") : tr("共鸣度") + "  " + score + "%",
          83, 1382, 62, ink, serif, 615, "left");
      };
    }
    text("Nº  " + number, 83, 1520, 35, "#765538", "monospace", 615, "left");
    return (nickname, score) => {
      ctx.fillStyle = "#fff5df";
      ctx.fillRect(65, 1280, 658, 206);
      const stub = score === undefined ? "ADMIT ONE" : tr("共鸣度") + " " + score + "%";
      text(stub + "    /    " + date, 83, 1350, 40, ink, font, 610, "left");
      text(nickname.trim() || tr("匿名观众"), 83, 1449, 61, ink, serif, 620, "left");
    };
  }

  async function openTicket(c, score, reading) {
    const heading = tr(reading ? "共鸣分享卡" : "观展纪念票");
    const scanHint = tr(reading ? "扫码测一测" : "扫码领同款纪念票");
    ticket.innerHTML = close() + `
      <div class="ticket-layout">
        <canvas width="1080" height="1620" role="img"></canvas>
        <div class="ticket-form">
          <h2 id="ticket-title">${heading}</h2>
          ${reading ? "" : `<label for="ticket-name">${tr("昵称（选填）")}</label>
          <input id="ticket-name" autocomplete="off" maxlength="18" placeholder="${tr("匿名观众")}">`}
          ${score === undefined ? "" : `<label class="print-score"><input type="checkbox" checked>${tr(reading ? "显示共鸣度" : "票面显示共鸣度")} · ${score}%</label>`}
          <p>${tr(reading ? "卡片展示角色和一句匹配解读。二维码只会打开空白测试，不含答案、分数或个人记录。" : "朋友也想领同款？扫码打开角色档案，点「领取纪念票」就行。昵称留空可匿名，链接里不含昵称或测试结果。")}</p>
          <button class="souvenir-primary" disabled>${tr("图片准备中…")}</button>
        </div>
      </div>`;
    const name = $("#ticket-name");
    const printScore = ticket.querySelector(".print-score input");
    const canvas = ticket.querySelector("canvas");
    const save = ticket.querySelector(".souvenir-primary");
    ticket.showModal();
    ticket.scrollTop = 0;
    try {
      const sign = await makeTicket(canvas, c, heading, scanHint, reading);
      if (!canvas.isConnected) return;
      const preview = () => {
        sign(name?.value, printScore?.checked ? score : undefined);
        canvas.setAttribute("aria-label", [c.name, tr(profiles[c.id].wish),
          printScore?.checked ? score + "%" : "", reading || name.value.trim() || tr("匿名观众"), scanHint].join(" "));
      };
      if (name) name.oninput = preview;
      if (printScore) printScore.onchange = preview;
      preview();
      save.disabled = false;
      save.textContent = tr("保存高清 PNG");
      save.onclick = () => {
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = "Cherrywine-" + (reading ? "match-" : "") + c.id + ".png";
        link.click();
      };
    } catch (error) {
      console.error(error);
      save.textContent = tr("图片生成失败，请重新打开。");
    }
  }
  ticket.addEventListener("close", () => { if (!ticket.open) ticket.replaceChildren(); });
})();
