import { receiver } from "./music.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const zh = document.documentElement.lang === "zh-CN";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const languageLink = $("[data-language]");
const syncLanguage = (hash = location.hash) => {
  languageLink.search = location.search;
  languageLink.hash = hash;
};
syncLanguage();
addEventListener("hashchange", () => syncLanguage());

// Keep the selected station or filter shareable without adding a history entry per click.
function setSelection(key, value) {
  const url = new URL(location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  url.hash = "";
  history.replaceState(history.state, "", url);
  syncLanguage();
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  hourCycle: "h23",
  timeStyle: "medium",
});
const timeEl = $(".clock time");
if (timeEl) {
  const tick = () => {
    timeEl.textContent = clock.format(new Date());
  };
  tick();
  setInterval(tick, 1000);
}

function setupRadio() {
  const stationData = $("#stations");
  if (!stationData) return;
  const stations = JSON.parse(stationData.textContent);
  const dial = $(".knob");
  const names = $$("[data-station]");
  const radio = $(".radio");
  const copy = $(".copy");
  const descriptions = $$(".station-descriptions p", copy);
  const btn = $(".listen");
  const bars = $$(".meter rect");
  const last = stations.length - 1;
  const volume = $("[data-volume]");
  const playback = $("[data-playback]");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const playerKey = $('.hitkeys [data-action="play"]');
  const updateVolume = () => {
    receiver.setVolume(volume.valueAsNumber / 100);
    volume.style.setProperty("--level", volume.value + "%");
    volume.setAttribute("aria-valuetext", volume.value + "%");
  };
  updateVolume();
  volume.addEventListener("input", updateVolume);
  let index = 0;
  let animation;
  let frame;
  let drag;

  function tune(next, initial = false) {
    const target = (next + stations.length) % stations.length;
    if (!initial && target === index) return;
    index = target;
    const station = stations[index];
    dial.value = index;
    dial.setAttribute("aria-valuetext", `${station.freq} MHz · ${station.year} · ${station.name}`);
    names.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    radio.style.setProperty("--angle", `${(index / last) * 270 - 135}deg`);
    radio.style.setProperty("--shift", `${(index / last) * 292}px`);
    $(".presets").style.setProperty("--pos", ((index + 0.5) * 100) / stations.length + "%");
    $("#freq").textContent = station.freq;
    $("#freq").setAttribute("font-size", station.freq.length > 4 ? "44" : "54");
    $("#band").textContent = `FM ${station.freq}`;
    $("#station").textContent = station.name;
    $("#title").innerHTML = station.title;
    descriptions.forEach((item, i) => item.setAttribute("aria-hidden", String(i !== index)));
    const link = $(".station-link");
    link.href = station.slug ? link.dataset.base + station.slug + "/" : link.dataset.base;
    link.querySelector("span").textContent = station.slug ? link.dataset.case : link.dataset.all;
    if (!initial && !still.matches) {
      animation?.cancel();
      animation = copy.animate(
        [
          { opacity: 0.25, transform: "translateY(7px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
    if (!initial) {
      setSelection("fm", index ? station.freq : "");
      receiver.tune(index);
    }
  }

  function meter() {
    cancelAnimationFrame(frame);
    if (!receiver.playing || still.matches || document.hidden) {
      for (const bar of bars) bar.style.removeProperty("transform");
      return;
    }
    const bins = receiver.spectrum();
    bars.forEach(
      (bar, i) => (bar.style.transform = `scaleY(${0.23 + bins[1 + Math.floor(i * 1.5)] / 190})`),
    );
    frame = requestAnimationFrame(meter);
  }

  let pending = false;
  async function play() {
    if (pending) return;
    pending = true;
    const label = btn.querySelector("span");
    try {
      const requested = index;
      await receiver.toggle(requested);
      if (requested !== index) receiver.tune(index);
      const active = receiver.playing;
      label.textContent = active ? label.dataset.stop : label.dataset.start;
      btn.setAttribute("aria-pressed", String(active));
      playerKey.setAttribute("aria-label", label.textContent);
      playback.textContent = active ? playback.dataset.live : playback.dataset.idle;
      document.body.classList.toggle("playing", active);
      meter();
    } catch {
      label.textContent = zh ? "音频不可用" : "Audio unavailable";
    } finally {
      pending = false;
    }
  }

  for (const button of $$("[data-action]")) {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "play") play();
      else tune(index + (action === "next" ? 1 : -1));
    });
  }
  names.forEach((button, i) => button.addEventListener("click", () => tune(i)));
  dial.addEventListener("input", () => tune(+dial.value));

  const angle = (event) =>
    (Math.atan2(event.clientX - drag.cx, drag.cy - event.clientY) * 180) / Math.PI;
  dial.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    dial.setPointerCapture(event.pointerId);
    const box = dial.getBoundingClientRect();
    drag = {
      cx: box.x + box.width / 2,
      cy: box.y + box.height / 2,
      x: event.clientX,
      y: event.clientY,
      i: index,
      size: box.width,
    };
    drag.arc = Math.hypot(event.clientX - drag.cx, event.clientY - drag.cy) > 0.27 * box.width;
    drag.start = angle(event);
    drag.degrees = 0;
  });
  dial.addEventListener("pointermove", (event) => {
    if (!drag || !dial.hasPointerCapture(event.pointerId)) return;
    let value = drag.i;
    if (drag.arc) {
      const current = angle(event);
      drag.degrees += ((current - drag.start + 540) % 360) - 180;
      drag.start = current;
      value += (drag.degrees * last) / 270;
    } else {
      value += ((event.clientX - drag.x + drag.y - event.clientY) / drag.size) * last;
    }
    const next = Math.max(0, Math.min(last, Math.round(value)));
    if (index !== next) tune(next);
  });
  dial.addEventListener("pointerup", (event) => {
    if (drag && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) tune(index + 1);
    drag = null;
  });
  dial.addEventListener("pointercancel", () => {
    drag = null;
  });
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.matches("input, textarea, select, [contenteditable]")) return;
    if (event.target !== document.body && !event.target.closest("#radio")) return;
    if ($("#radio").getBoundingClientRect().bottom < 160) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      tune(index + (event.key === "ArrowLeft" ? -1 : 1));
      if (event.target.matches("[data-station]")) names[index].focus({ preventScroll: true });
    }
  });

  const requestedFreq = new URLSearchParams(location.search).get("fm");
  const start = stations.findIndex((station) => station.freq === requestedFreq);
  tune(Math.max(0, start), true);
  document.addEventListener("visibilitychange", meter);
  still.addEventListener("change", meter);
}

if ($("#stations")) setupRadio();

function setupFlow() {
  for (const map of $$("[data-flow]")) {
    const steps = $$(".flow-step", map);
    const number = $("[data-flow-number]", map);
    const title = $("[data-flow-title]", map);
    const detail = $("[data-flow-detail]", map);
    steps.forEach((step, i) =>
      step.addEventListener("click", () => {
        steps.forEach((item, j) => item.setAttribute("aria-pressed", String(i === j)));
        number.textContent = String(i + 1).padStart(2, "0");
        title.textContent = step.dataset.title;
        detail.textContent = step.dataset.detail;
      }),
    );
    map.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const i = steps.indexOf(event.target);
      if (i < 0) return;
      const target = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: steps.length - 1 }[event.key];
      if (target == null) return;
      event.preventDefault();
      const step = steps[(target + steps.length) % steps.length];
      step.focus();
      step.click();
    });
  }
}

function setupFilters() {
  const group = $(".filter-chips");
  if (!group) return;
  const cards = $$(".work-grid.all .work-card");
  const status = $("[data-filter-status]");
  const buttons = $$("button", group);
  const apply = (filter) => {
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.filter === filter)));
    const matches = cards.filter((card) => filter === "all" || card.dataset.category === filter);
    cards.forEach((card) => {
      card.hidden = !matches.includes(card);
      card.classList.toggle("wide", card === matches[0] && matches.length % 2 === 1);
    });
    status.textContent = zh ? `共 ${matches.length} 篇` : `${matches.length} ${matches.length === 1 ? "note" : "notes"}`;
  };
  const category = new URLSearchParams(location.search).get("category");
  apply(buttons.some((item) => item.dataset.filter === category) ? category : "all");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      apply(filter);
      setSelection("category", filter === "all" ? "" : filter);
    });
  }
}

function setupReading() {
  const article = $("[data-case-study]");
  if (!article) return;
  const bar = $("[data-read-progress]");
  const sections = $$("[data-toc-section]", article);
  const links = $$("[data-toc-link]", article);
  const demo = $("#demo", article);
  let active;
  const update = () => {
    const box = article.getBoundingClientRect();
    const distance = Math.max(box.height - innerHeight, 1);
    const current = sections.findLastIndex((section) => section.getBoundingClientRect().top <= innerHeight * 0.3);
    bar.style.width = Math.min(Math.max(-box.top / distance, 0), 1) * 100 + "%";
    const demoBox = demo?.getBoundingClientRect();
    const inDemo = demoBox && demoBox.top < innerHeight * 0.4 && demoBox.bottom > innerHeight * 0.3;
    const hash = inDemo ? "#demo" : current < 0 ? "" : "#" + sections[current].id;
    if (languageLink.hash !== hash) syncLanguage(hash);
    if (current === active) return;
    active = current;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

function setupDemos() {
  for (const figure of $$(".demo")) {
    const kind = figure.dataset.demo;

    if (kind === "parts") {
      const button = $("[data-demo-toggle]", figure);
      const status = $(".demo-status", figure);
      button.addEventListener("click", () => {
        const changed = figure.classList.toggle("changed");
        status.textContent = changed ? figure.dataset.statusAfter : figure.dataset.statusBefore;
        button.textContent = changed ? figure.dataset.labelAfter : figure.dataset.labelBefore;
      });
    }

    if (kind === "memory") {
      const queryButtons = $$("[data-query]", figure);
      const semantic = $("[data-semantic]", figure);
      const status = $(".demo-status", figure);
      const chips = Object.fromEntries($$("[data-chip]", figure).map((chip) => [chip.dataset.chip, chip]));
      let query = "short";
      const update = () => {
        const long = query === "long";
        const vector = semantic.checked;
        $("[data-short-hit]", figure).hidden = long && !vector;
        chips.fts.toggleAttribute("data-on", long);
        chips.like.toggleAttribute("data-on", !long);
        chips.rrf.toggleAttribute("data-on", vector);
        let text;
        if (zh) {
          text = long
            ? "「差旅报销」能切成「差旅报」和「旅报销」两个 trigram，走 FTS5。"
            : "「报销」只有两个字，切不出 trigram，在过滤后的候选集里用 LIKE 做子串匹配。";
          if (vector)
            text += " 开启语义搜索后，意思相近的条目也能入选。两份排名按 1/(60+rank) 合并，再根据标题、时间和状态调整顺序。";
        } else {
          text = long
            ? "差旅报销 splits into the trigrams 差旅报 and 旅报销, so it goes through FTS5."
            : "报销 has only two characters, so it cannot form a trigram and uses LIKE substring matching over the filtered candidates.";
          if (vector)
            text += " Semantic search adds related matches. RRF combines the two rankings using 1/(60+rank), then adjusts for title, date and status.";
        }
        status.textContent = text;
      };
      queryButtons.forEach((button) =>
        button.addEventListener("click", () => {
          query = button.dataset.query;
          queryButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
          update();
        }),
      );
      semantic.addEventListener("change", update);
      update();
    }

    if (kind === "cursor") {
      const status = $(".demo-status", figure);
      const seqs = $$("[data-seq]", figure);
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      let timers = [];
      const clear = () => {
        timers.forEach(clearTimeout);
        timers = [];
        seqs.forEach((seq) => seq.classList.remove("arrived"));
      };
      $('[data-cursor="replay"]', figure).addEventListener("click", () => {
        clear();
        figure.classList.remove("expired");
        const pending = seqs.filter((seq) => +seq.dataset.seq > 12);
        pending.forEach((seq, i) =>
          timers.push(
            setTimeout(() => {
              seq.classList.add("arrived");
            }, still.matches ? 0 : 160 + i * 220),
          ),
        );
        status.textContent = zh
          ? "手机收到了第 13、14、15 条消息。电脑上的任务一直在跑，不需要重新开始。"
          : "The phone receives events 13, 14 and 15 in order. The job keeps running on the computer without a restart.";
      });
      $('[data-cursor="expired"]', figure).addEventListener("click", () => {
        clear();
        figure.classList.add("expired");
        status.textContent = zh
          ? "游标 12 已经比窗口里最早的事件还旧。服务端返回 REPLAY_UNAVAILABLE；手机把游标推到最新，重新读会话详情，再订阅实时流。"
          : "Cursor 12 predates the window, so the server returns REPLAY_UNAVAILABLE. The phone advances its cursor, reloads session detail and subscribes to the live stream again.";
      });
    }

    if (kind === "mix") {
      const buttons = $$("[data-track]", figure);
      const levelEl = $(".mix-bars", figure);
      const scaleEl = $(".mix-scale", figure);
      const status = $(".demo-status", figure);
      const unit = zh ? figure.dataset.unitZh : figure.dataset.unitEn;
      const update = () => {
        const active = buttons.filter((button) => button.getAttribute("aria-pressed") === "true").length;
        const level = active / 3;
        levelEl.style.setProperty("--level", String(level));
        scaleEl.textContent = `×${level.toFixed(2)}`;
        status.innerHTML = `<b data-mix-level>${active} / 3</b> ${unit} ×${level.toFixed(2)}`;
      };
      buttons.forEach((button) =>
        button.addEventListener("click", () => {
          const on = button.getAttribute("aria-pressed") === "true";
          button.setAttribute("aria-pressed", String(!on));
          update();
        }),
      );
      update();
    }

    if (kind === "ota") {
      const button = $("[data-ota-start]", figure);
      const status = $(".demo-status", figure);
      const chunks = $$("[data-chunk]", figure);
      let running = false;
      button.addEventListener("click", async () => {
        if (running) return;
        running = true;
        button.disabled = true;
        chunks.forEach((chunk) => (chunk.className = ""));
        button.textContent = zh ? "传输中…" : "Transferring…";
        status.textContent = zh
          ? "发出 BEGIN，把总长度和 SHA-256 交给设备，等它给出分块大小。"
          : "BEGIN sent with total size and SHA-256; waiting for the negotiated chunk size.";
        await sleep(320);
        for (let i = 0; i < chunks.length; i++) {
          if (i === 3) {
            chunks[i].className = "busy";
            status.textContent = zh
              ? "设备返回 Busy，等 500 ms 后重试第 4 块（偏移量 24,576）。"
              : "Device returned Busy: wait 500 ms, then retry chunk 04 at offset 24,576.";
            await sleep(520);
          }
          chunks[i].className = "active";
          status.textContent = zh
            ? `正在发送第 ${i + 1} 块（共 8 块），偏移量 ${(i * 8192).toLocaleString()}，等设备确认后再发下一片。`
            : `Sending chunk 0${i + 1} / 08 at offset ${(i * 8192).toLocaleString()}; progress advances only after acknowledgement.`;
          await sleep(280);
          chunks[i].className = "done";
        }
        status.textContent = zh
          ? "8 块全部确认。设备收到 END 后完成校验，固件传输成功。"
          : "All chunks acknowledged. END asks the device to verify and finalize; only then is the transfer complete.";
        button.textContent = zh ? "重新传输" : "Run again";
        button.disabled = false;
        running = false;
      });
    }

    if (kind === "radar") {
      const buttons = $$("[data-verdict-case]", figure);
      const panels = $$("[data-verdict-panel]", figure);
      buttons.forEach((button) =>
        button.addEventListener("click", () => {
          const selected = button.dataset.verdictCase;
          buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
          panels.forEach((panel) => {
            panel.hidden = panel.dataset.verdictPanel !== selected;
          });
        }),
      );
    }

    if (kind === "facts") {
      const button = $("[data-audit-toggle]", figure);
      const bad = $('[data-audit-row="bad"]', figure);
      const good = $('[data-audit-row="good"]', figure);
      const status = $("[data-audit-status]", figure);
      let fixed = false;
      button.addEventListener("click", () => {
        fixed = !fixed;
        button.setAttribute("aria-pressed", String(fixed));
        bad.hidden = fixed;
        good.hidden = !fixed;
        button.textContent = fixed
          ? zh
            ? "撤掉说明"
            : "Remove explanation"
          : zh
            ? "补上原因"
            : "Explain the gap";
        status.textContent = fixed
          ? zh
            ? "校验通过：这一项仍标为“公开数据缺失”，第七节写明了原因。"
            : "Validation passes: the item stays marked unavailable and section 7 records why."
          : zh
            ? "校验错误 1 条：缺失项在第七节没有对应的说明。"
            : "1 validation error: the missing item has no matching gap explanation.";
      });
    }
  }
}

setupFlow();
setupFilters();
setupReading();
setupDemos();
