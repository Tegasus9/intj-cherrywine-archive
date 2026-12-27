"use strict";

// 生日历与色彩馆共享图鉴的肖像、主题色、档案链接和弹窗行为。
const exhibits = (() => {
  // 用本地月日确定今天，按 UTC 日序计算天数，避免夏令时影响倒计时。
  function calendar(roster, now) {
    const year = now.getFullYear();
    const current = Date.UTC(year, now.getMonth(), now.getDate());
    const months = Array.from({length: 12}, () => []);
    const unknown = [], today = [], next = [];
    let days = Infinity;
    for (const c of roster) {
      if (!c.birthday) {
        unknown.push(c);
        continue;
      }
      const {month, day} = c.birthday;
      months[month - 1].push(c);
      // 只在真正的 2 月 29 日办特展，不挪到平年的 3 月 1 日。
      for (let y = year; y <= year + 8; y++) {
        const date = Date.UTC(y, month - 1, day);
        if (date < current || new Date(date).getUTCMonth() !== month - 1) continue;
        const distance = (date - current) / 86400000;
        if (!distance) today.push(c);
        else {
          if (distance < days) {
            days = distance;
            next.length = 0;
          }
          if (distance === days) next.push(c);
        }
        break;
      }
    }
    for (const month of months) month.sort((a, b) => a.birthday.day - b.birthday.day);
    return {months, today, next, days, unknown};
  }

  const monthName = month => new Date(2000, month - 1, 1).toLocaleString(lang, {month: "short"});
  function birthdayDate({month, day}) {
    return `<time datetime="${pad(month)}-${pad(day)}">${pad(month)}.${pad(day)}</time>`;
  }
  const profileAttrs = c => `href="${profileHash(c)}" data-id="${c.id}" aria-haspopup="dialog"`;
  const source = (c, url, label) => externalLink(url, tr(label), `${c.name} · ${tr(label)} · ${tr("可能剧透")}`);

  function birthdayFeature(c) {
    return `<a class="birthday-feature exhibit-theme" style="${characterTheme(c)}" ${profileAttrs(c)}>
      <span class="exhibit-portrait">${profileBackdrop(c.id).top}${medallion(c)}</span>
      <span class="birthday-copy">
        <small>${icon("spark")} ${tr("生日限定特展")} · ${birthdayDate(c.birthday)}</small>
        <strong>${c.name}</strong>
        <span>${tr(c.birthday.wish)}</span>
      </span>
      <span class="exhibit-link">${tr("查看档案")} ${icon("arrow")}</span>
    </a>`;
  }

  let dates, selectedMonth = 0;
  function refreshDay(now) {
    dates = calendar(characters, now);
    const show = $("#birthday-show");
    show.hidden = !dates.today.length;
    show.innerHTML = dates.today.map(birthdayFeature).join("");
    if ($("#birthdays").open) renderCalendar();
  }

  function renderCalendar() {
    const {today, next, days, unknown, months} = dates;
    const focus = $("#birthday-focus");
    focus.innerHTML = today.map(birthdayFeature).join("");
    if (!today.length && next.length) {
      const countdown = choose(`还有 ${days} 天`, days === 1 ? "Tomorrow" : `In ${days} days`, `あと${days}日`);
      focus.innerHTML = `<span>${tr("下一个生日")} · ${countdown}</span>
        <strong>${birthdayDate(next[0].birthday)}
          ${next.map(c => `<a ${profileAttrs(c)}>${c.name} ${icon("arrow")}</a>`).join(" / ")}
        </strong>`;
    }
    $("#birthday-unknown").textContent = unknown.length
      ? tr("日期待核实") + " · " + unknown.map(c => c.name).join(" / ") : "";
    const picker = $("#birthday-months");
    if (!picker.childElementCount) {
      picker.innerHTML = `<button data-month="0">${tr("全年")}</button>` + months.map((entries, i) =>
        `<button data-month="${i + 1}" class="${entries.length ? "has-dates" : ""}">${monthName(i + 1)}</button>`).join("");
      picker.onclick = e => {
        const button = e.target.closest("button");
        if (!button) return;
        selectedMonth = Number(button.dataset.month);
        renderMonths();
      };
    }
    renderMonths();
  }

  function renderMonths() {
    for (const btn of document.querySelectorAll("#birthday-months button")) {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.month) === selectedMonth));
    }
    const list = $("#birthday-list");
    list.innerHTML = dates.months.map((entries, i) => {
      if (!entries.length || (selectedMonth && selectedMonth !== i + 1)) return "";
      return `<section>
        <h3>${monthName(i + 1)}</h3>
        ${entries.map(c => `<div class="birthday-row exhibit-theme" style="${characterTheme(c)}">
          <a ${profileAttrs(c)}>
            ${birthdayDate(c.birthday)}${medallion(c)}
            <strong>${c.name}</strong>
          </a>
          ${source(c, c.birthday.source, c.birthday.publisher)}
        </div>`).join("")}
      </section>`;
    }).join("") || `<p role="status">${tr("这个月暂无已核实的生日。")}</p>`;
  }

  // 按 HSL 明度由深到浅排列。色条和复制值始终使用原色。
  function lightness(c) {
    const rgb = c.themeColor.slice(1).match(/../g).map(v => parseInt(v, 16));
    return Math.max(...rgb) + Math.min(...rgb);
  }

  function showColor(c) {
    const detail = $("#color-detail");
    const {part, x, y, image} = c.colorSample;
    for (const btn of document.querySelectorAll("#spectrum button")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.color === c.id));
    }
    detail.style.cssText = characterTheme(c);
    detail.innerHTML = `
      <a class="exhibit-portrait" ${profileAttrs(c)} aria-label="${tr("查看档案")} · ${c.name}">
        ${profileBackdrop(c.id).top}${medallion(c)}
      </a>
      <div class="color-copy">
        <h3><a ${profileAttrs(c)}>${c.name} ${icon("arrow")}</a></h3>
        <p>${c.work}</p>
        <div class="color-value">
          <input aria-label="${tr("主题色")} HEX" readonly value="${c.themeColor}">
          <button id="copy-color">${icon("copy-icon")} ${tr("复制色号")}</button>
        </div>
        <span id="copy-status" role="status"></span>
        <div class="sample-point">${tr("取色部位")} · ${tr(part)} <code>(${x}, ${y})</code></div>
        <div class="sample-links">${source(c, image, "查看原图")} ${source(c, c.colorSource, "官方出处")}</div>
      </div>`;
    const input = detail.querySelector("input");
    const status = $("#copy-status");
    input.onclick = () => input.select();
    $("#copy-color").onclick = async () => {
      try {
        await navigator.clipboard.writeText(input.value);
        status.textContent = tr("已复制色号") + " " + input.value;
      } catch {
        if (!input.isConnected || !$("#colors").open) return;
        input.focus();
        input.select();
        status.textContent = tr("已选中色号，请手动复制。");
      }
    };
  }

  function renderSpectrum() {
    const spectrum = $("#spectrum");
    const palette = [...characters].sort((a, b) => lightness(a) - lightness(b));
    spectrum.innerHTML = palette.map(c => `
      <button data-color="${c.id}" style="${characterTheme(c)}" aria-controls="color-detail"
        title="${c.name} · ${c.themeColor}" aria-label="${c.name} · ${c.themeColor}">
        ${medallion(c)}${icon("spark")}
      </button>`).join("");
    const buttons = [...spectrum.children];
    buttons.forEach((button, i) => {
      button.onclick = () => showColor(palette[i]);
      button.onkeydown = e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const next = (i + (e.key === "ArrowLeft" ? -1 : 1) + buttons.length) % buttons.length;
        buttons[next].focus();
        buttons[next].click();
      };
    });
    showColor(characters[0]);
  }

  function init() {
    function open(id) {
      const dialog = $(id);
      dialog.showModal();
      dialog.querySelector(".exhibit-scroll").scrollTop = 0;
      dialog.querySelector("h2").focus({preventScroll: true});
    }
    $("#birthdays-open").onclick = () => {
      selectedMonth = 0;
      renderCalendar();
      open("#birthdays");
    };
    $("#colors-open").onclick = () => {
      renderSpectrum();
      open("#colors");
    };
  }

  return {calendar, refreshDay, init};
})();
