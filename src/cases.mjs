import { projects, stations } from "./content.mjs";
import { cover } from "./covers.mjs";
import { icon } from "./icons.mjs";

const attr = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");

export function workCard(p, root, t, wide = false) {
  return `<a class="work-card${wide ? " wide" : ""}" href="${root}projects/${p.id}/" data-category="${attr(p.category[1])}">
    <div class="work-cover">${cover(p)}</div>
    <div class="work-body">
      <div class="work-top"><span>${p.no} / ${t(...p.category)}</span><span>${t(...p.period)}</span></div>
      <h3>${t(...p.title)}</h3>
      <p class="work-name">${t(...p.name)}</p>
      <p class="work-summary">${t(...p.summary)}</p>
      <div class="work-foot">
        <span class="work-stack">${p.stack.slice(0, 3).join(" · ")}</span>
        <span class="work-go">${t("阅读手记", "Read note")} ${icon("arrow")}</span>
      </div>
    </div>
  </a>`;
}

function flowMap(p, t) {
  const steps = p.flow.map((step, i) => {
    const label = t(step[0], step[2]);
    const detail = t(step[1], step[3]);
    return `<button type="button" class="flow-step" data-flow-step="${i}" data-title="${attr(label)}" data-detail="${attr(detail)}" aria-pressed="${i === 0}">
      <span class="flow-num">${String(i + 1).padStart(2, "0")}</span>
      <b>${label}</b>
    </button>`;
  });
  return `<figure class="flow-map" data-flow>
    <div class="flow-head"><span class="eyebrow">${t("处理流程", "How it works")}</span><figcaption>${t("选择一个步骤，查看处理细节", "Choose a step to see how it works")}</figcaption></div>
    <div class="flow-track">${steps.join("")}</div>
    <div class="flow-readout" aria-live="polite">
      <span class="flow-readout-no" data-flow-number>01</span>
      <div><b data-flow-title>${t(p.flow[0][0], p.flow[0][2])}</b><p data-flow-detail>${t(p.flow[0][1], p.flow[0][3])}</p></div>
    </div>
  </figure>`;
}

function demo(kind, t) {
  const label = `<small>${t("互动演示 · 示例数据", "Interactive demo · sample data")}</small>`;
  const button = (cls = "") =>
    `<button type="button" class="demo-btn${cls ? " " + cls : ""}"`;

  if (kind === "parts") {
    const parts = [1, 2, 3, 4, 5, 6]
      .map(
        (n) =>
          `<span class="part${n === 3 || n === 5 ? " missing" : ""}" data-part="${n}"><i></i>${String(n).padStart(2, "0")}</span>`,
      )
      .join("");
    const before = t("6 片中有 4 片已确认。试试重连，看看第 03 和 05 片会怎样。", "Four of six parts are confirmed. Reconnect to see what happens to parts 03 and 05.");
    return `<figure class="demo" data-demo="parts" data-label-before="${attr(t("模拟重连", "Reconnect"))}" data-label-after="${attr(t("重置", "Reset"))}" data-status-before="${attr(before)}" data-status-after="${attr(t("只补传了 03 和 05。6 片全部确认后，就可以合并文件，再调用 complete 提交录音信息。", "Only 03 and 05 went back over the network. All six parts are confirmed. The client can now merge the file and call complete with the recording details."))}">
    <figcaption>${label}<b>${t("重新连接，要从头上传吗？", "Does reconnecting mean starting over?")}</b></figcaption>
    <div class="part-grid" aria-hidden="true">${parts}</div>
    <p class="demo-status" aria-live="polite">${before}</p>
    ${button()} data-demo-toggle>${t("模拟重连", "Reconnect")}</button>
  </figure>`;
  }

  if (kind === "memory") {
    return `<figure class="demo" data-demo="memory">
    <figcaption>${label}<b>${t("多加两个字，搜索方式就变了", "How two extra characters change the search")}</b></figcaption>
    <div class="demo-controls">
      <button type="button" class="chip-btn" data-query="short" aria-pressed="true">${t("搜「报销」", "报销 · Expenses")}</button>
      <button type="button" class="chip-btn" data-query="long" aria-pressed="false">${t("搜「差旅报销」", "差旅报销 · Travel expenses")}</button>
      <label class="switch"><input type="checkbox" data-semantic><span>${t("同时搜意思相近的内容", "Include semantic matches")}</span></label>
    </div>
    <div class="mode-chips" aria-hidden="true">
      <span data-chip="fts">FTS5 · trigram</span><span data-chip="like">LIKE</span><span data-chip="rrf">RRF · k=60</span>
    </div>
    <p class="demo-status" aria-live="polite"></p>
    <div class="hit-list">
      <div class="hit"><b>${t("差旅报销 · 9 月 12 日", "Travel expenses · Sep 12")}</b><span>${t("邮件摘录：十月一起提交，发票还没收齐。", "Mail excerpt: submit together in October; receipts still missing.")}</span></div>
      <div class="hit" data-short-hit><b>${t("报销流程 · 8 月 30 日", "Expense process · Aug 30")}</b><span>${t("待办完成事件：补充报销标准说明。", "Task completion: add the reimbursement policy note.")}</span></div>
    </div>
  </figure>`;
  }

  if (kind === "cursor") {
    const seqs = [10, 11, 12, 13, 14, 15]
      .map(
        (n) =>
          `<span class="seq${n <= 12 ? " known" : n > 12 ? " pending" : ""}" data-seq="${n}"><i></i>${n}</span>`,
      )
      .join("");
    return `<figure class="demo" data-demo="cursor">
    <figcaption>${label}<b>${t("离线期间，手机错过了三条消息", "Catching up on three missed events")}</b></figcaption>
    <div class="seq-track" aria-hidden="true">${seqs}</div>
    <p class="demo-status" aria-live="polite">${t("手机最后看到第 12 条事件。重新连上时，订阅会带上 afterSeq = 12。", "The phone last saw event 12. On reconnect it subscribes with afterSeq = 12.")}</p>
    <div class="demo-controls">
      <button type="button" class="chip-btn" data-cursor="replay">${t("补收消息", "Replay events")}</button>
      <button type="button" class="chip-btn" data-cursor="expired">${t("模拟记录过期", "Expire history")}</button>
    </div>
  </figure>`;
  }

  if (kind === "mix") {
    const tracks = [
      ["voice", "V", t("人声", "Vocal")],
      ["guitar", "G", t("吉他", "Guitar")],
      ["beat", "B", t("节拍", "Beat")],
    ]
      .map(
        ([id, letter, name]) =>
          `<button type="button" class="track-btn" data-track="${id}" aria-pressed="true"><i>${letter}</i><span>${name}</span></button>`,
      )
      .join("");
    const bars = [36, 58, 44, 72, 50, 64, 82, 54, 70, 46, 60, 38]
      .map((h) => `<i style="--h:${h}"></i>`)
      .join("");
    return `<figure class="demo" data-demo="mix" data-unit-zh="轨发声，混音幅度" data-unit-en="tracks active · amplitude">
    <figcaption>${label}<b>${t("假设三轨信号相同，试着关掉一轨", "Mute one of three identical signals")}</b></figcaption>
    <div class="track-switches">${tracks}</div>
    <div class="mix-stage" aria-hidden="true"><div class="mix-bars" style="--level:1">${bars}</div><span class="mix-scale">×1.00</span></div>
    <p class="demo-status" aria-live="polite"><b data-mix-level>3 / 3</b> ${t("轨发声，混音幅度 ×1.00", "tracks active · amplitude ×1.00")}</p>
  </figure>`;
  }

  if (kind === "ota") {
    const chunks = Array.from({ length: 8 }, (_, i) => `<i data-chunk="${i}"></i>`).join("");
    return `<figure class="demo" data-demo="ota">
    <figcaption>${label}<b>${t("传到第 4 块时，设备忙了", "What if the device is busy on chunk four?")}</b></figcaption>
    <div class="ota-track" aria-hidden="true">${chunks}</div>
    <p class="demo-status" aria-live="polite">${t("共 8 块。设备每确认一块，进度条才前进一格。", "Eight chunks to send. The bar advances only when the device confirms a chunk.")}</p>
    ${button()} data-ota-start>${t("开始传输", "Start transfer")}</button>
  </figure>`;
  }

  if (kind === "radar") {
    return `<figure class="demo" data-demo="radar">
    <figcaption>${label}<b>${t("评分过了线，就值得做吗？", "Is a passing score enough?")}</b></figcaption>
    <div class="demo-controls">
      <button type="button" class="chip-btn" data-verdict-case="0" aria-pressed="true">${t("分数过线", "Passing score")}</button>
      <button type="button" class="chip-btn" data-verdict-case="1" aria-pressed="false">${t("搜索量未知", "Missing volume")}</button>
      <button type="button" class="chip-btn" data-verdict-case="2" aria-pressed="false">${t("竞争激烈", "Strong rivals")}</button>
    </div>
    <div class="verdict-stack">
      <div class="verdict-panel" data-verdict-panel="0">
        <span class="verdict build">Build</span><b>${t("分数 61 · KD 18 · 首页弱站 2 个", "Score 61 · KD 18 · 2 weak results")}</b>
        <ul><li>${t("分数 ≥ 55，实测 KD ≤ 25", "Score ≥ 55 and measured KD ≤ 25")}</li><li>${t("已查过首页排名，也评估了开发工时", "First-page rankings and development time checked")}</li><li>${t("六种成本和收入估算中，五种能过关", "Five of six cost and revenue scenarios pass")}</li></ul>
      </div>
      <div class="verdict-panel" data-verdict-panel="1" hidden>
        <span class="verdict unmeasured">Unmeasured</span><b>${t("Google Ads 没有返回搜索量", "Google Ads returned no volume data")}</b>
        <ul><li>${t("需求未知，分数只决定先查哪个词", "The score only sets the order for further checks")}</li><li>${t("暂不开发，也不列入观察名单", "Neither Build nor Watch is available yet")}</li><li>${t("下次再查，仍无数据就移出候选列表", "Try once more in the next batch, then drop it if the data is still missing")}</li></ul>
      </div>
      <div class="verdict-panel" data-verdict-panel="2" hidden>
        <span class="verdict watch">Watch</span><b>${t("分数 58，但首页 0 个弱站、KD 31", "Score 58, but zero weak results and KD 31")}</b>
        <ul><li>${t("KD 高于 25，封顶 Watch", "KD above 25 caps the verdict at Watch")}</li><li>${t("首页没有弱站可以切入", "Page one showed no weak result to target")}</li><li>${t("继续观察，这周先不做", "Keep watching, but leave it off this week’s build list")}</li></ul>
      </div>
    </div>
  </figure>`;
  }

  if (kind === "facts") {
    return `<figure class="demo" data-demo="facts">
    <figcaption>${label}<b>${t("缺一项数据，报告就不能发布吗？", "Can a report pass with missing data?")}</b></figcaption>
    <div class="audit-list">
      <div class="audit-row bad" data-audit-row="bad"><span class="audit-mark">!</span><div><b>${t("第 17 项 · 公开数据缺失", "Check 17 · public data missing")}</b><p>${t("年报没有披露这项数据。", "The annual report doesn’t disclose this figure.")}</p></div></div>
      <div class="audit-row good" data-audit-row="good" hidden><span class="audit-mark">✓</span><div><b>${t("第 17 项 · 公开数据缺失", "Check 17 · public data missing")}</b><p>${t("第 7 节第 2 条记录了原因：年报没有披露这个口径。校验通过。", "Section 7 item 2 records why: the annual report does not disclose it. Validation passes.")}</p></div></div>
    </div>
    <p class="demo-status" aria-live="polite" data-audit-status>${t("校验错误 1 条：缺失项在第七节没有对应的说明。", "1 validation error: the missing item has no matching gap explanation.")}</p>
    <div class="demo-controls">
      <button type="button" class="demo-btn" data-audit-toggle aria-pressed="false">${t("补上原因", "Explain the gap")}</button>
    </div>
  </figure>`;
  }

  return "";
}

export function casePage(p, root, t) {
  const index = projects.indexOf(p);
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  const station = stations.find((s) => s[10] === p.id);
  const toc = p.sections
    .map(
      (s) =>
        `<a href="#${p.id}-${s.id}" data-toc-link="${p.id}-${s.id}">${t(...s.title)}</a>`,
    )
    .join("");
  const sections = p.sections
    .map((s, i) => {
      const demoMarkup =
        typeof p.demoAfter === "number" && p.demoAfter === i && p.demo ? demo(p.demo, t) : "";
      return `<section id="${p.id}-${s.id}" data-toc-section="${p.id}-${s.id}">
        <span class="section-kicker">${String(i + 1).padStart(2, "0")} <i>/</i> ${String(p.sections.length).padStart(2, "0")}</span>
        <h2>${t(...s.title)}</h2>
        ${s.paragraphs.map(([zh, en]) => `<p>${t(zh, en)}</p>`).join("")}
        ${demoMarkup ? `<div id="demo" tabindex="-1">${demoMarkup}</div>` : ""}
      </section>`;
    })
    .join("");
  const facts = p.facts
    .map(
      ([value, zh, en]) =>
        `<div class="fact"><b>${Array.isArray(value) ? t(...value) : value}</b><span>${t(zh, en)}</span></div>`,
    )
    .join("");
  const demoNames = {
    parts: t("试试断点续传", "Try resuming an upload"),
    memory: t("试试短词搜索", "Try a short query"),
    cursor: t("模拟手机重连", "Simulate reconnecting"),
    radar: t("试着判断一个关键词", "Compare keyword decisions"),
    mix: t("试试三轨混音", "Try the three-track mixer"),
    ota: t("模拟固件升级", "Simulate a firmware update"),
    facts: t("试试报告校验", "Try validating a report"),
  };
  const tags = p.stack.map((tech) => `<span>${tech}</span>`).join("");
  const links = p.links
    ? `<div class="aside-link-list">${p.links.map(([name, url]) => `<a href="${url}" rel="noopener">${Array.isArray(name) ? t(...name) : name} ${icon("external")}</a>`).join("")}</div>`
    : "";
  const listen = station
    ? `<a class="aside-listen" href="${root}?fm=${station[0]}">${icon("headphones")}<span>${t("调到这个项目的频道", "Tune in to this project")} <small>FM ${station[0]}</small></span></a>`
    : "";
  return `<article class="case-study" style="--case:${p.color}" data-case-study>
    <div class="read-progress" aria-hidden="true"><i data-read-progress></i></div>
    <header class="study-hero wrap">
      <div class="study-copy">
        <a class="return" href="${root}projects/">← ${t("全部项目", "All projects")}</a>
        <div class="eyebrow">${t("项目手记", "Project note")} ${p.no} <i></i> ${t(...p.category)}</div>
        <h1>${t(...p.title)}</h1>
        <p class="study-summary">${t(...p.summary)}</p>
        <div class="study-tags">${tags}</div>
        ${demoNames[p.demo] ? `<a class="demo-link" href="#demo">${demoNames[p.demo]} ${icon("arrow")}</a>` : ""}
      </div>
      <figure class="study-art">
        <div class="study-cover">${cover(p)}</div>
        <figcaption>${t(...p.name)} <span>· ${t(...p.period)}</span></figcaption>
      </figure>
    </header>
    <div class="wrap">
      <div class="fact-row">${facts}</div>
      ${flowMap(p, t)}
    </div>
    <div class="study-layout wrap">
      <aside class="study-aside">
        <div class="aside-sticky">
          <nav class="toc" aria-label="${t("本文目录", "Contents")}">
            <span class="eyebrow">${t("本文目录", "Contents")}</span>
            <div class="toc-links">${toc}</div>
          </nav>
          ${listen}
          ${links}
        </div>
      </aside>
      <div class="prose">
        ${sections}
        <aside class="limits">
          <span>${t("使用限制", "Limitations")}</span>
          <p>${t(...p.limits)}</p>
        </aside>
      </div>
    </div>
    <nav class="turn wrap" aria-label="${t("项目导航", "Project navigation")}">
      <a href="${root}projects/${prev.id}/"><small>${t("上一个", "Previous")}</small><b>${t(...prev.name)}</b></a>
      <a class="turn-next" href="${root}projects/${next.id}/"><small>${t("下一个", "Next")}</small><b>${t(...next.name)}</b></a>
    </nav>
  </article>`;
}
