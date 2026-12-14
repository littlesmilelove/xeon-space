import { projects, stations, origin, github, social, tools, earlier } from "./content.mjs";
import { icon } from "./icons.mjs";
import { radio } from "./radio.mjs";
import { casePage, workCard } from "./cases.mjs";

function toolCard([id, name, cn, en, href, tag], t, withId = false) {
  return `<a class="tool-card"${withId ? ` id="${id}"` : ""} href="${href}" rel="noopener">
    <span class="tool-mark" aria-hidden="true">${name.slice(0, 2).toUpperCase()}</span>
    <span class="tool-copy">
      <small>${t(...tag)}</small>
      <b>${name}</b>
      <span>${t(cn, en)}</span>
    </span>
    ${icon("external")}
  </a>`;
}

export function render(page, lang) {
  const zh = lang === "zh";
  const t = (a, b) => (zh ? a : b);
  const home = page === "home";
  const works = page === "projects";
  const project = projects.find((p) => p.id === page);
  const root = t("/", "/en/");
  const suffix = project ? `projects/${project.id}/` : works ? "projects/" : "";
  const url = origin + root + suffix;
  const title = project
    ? `${t(...project.title)} · ${t(...project.name)} | Xeon FM`
    : home
      ? t("Xeon FM · 广州全栈开发者 Xeon 的个人电台", "Xeon FM · Xeon, full-stack developer in Guangzhou")
      : works
        ? t("项目手记 · Xeon FM", "Projects · Xeon FM")
        : "404 · Xeon FM";
  const intro = page === "404" ? t("找不到这个页面。", "Page not found.") : project
    ? t(...project.summary)
    : home
      ? t(
          "我是 Xeon，在广州做全栈开发。我把个人主页做成了一台收音机。转动旋钮，听听用代码写的旋律，读读我做录音软件、桌面搜索和跨端编程助手的故事。",
          "I’m Xeon, a full-stack developer in Guangzhou. Tune this radio to hear music I wrote in code and read how I built an Android recording studio, desktop search and a remote coding console.",
        )
      : t(
          "Xeon 的七篇项目手记。看看会议断网时怎样保住录音、两个字的中文词为什么搜不到，以及手机怎样接上电脑里的编程任务。每篇都有可以动手试的演示。",
          "Seven projects by Xeon, with interactive demos. Try resuming an upload, searching for short Chinese words or catching up on a coding session from a phone.",
        );
  const me = {
    "@type": "Person",
    "@id": origin + "/#xeon",
    name: "Xeon",
    alternateName: "littlesmilelove",
    url: origin + "/",
    jobTitle: t("全栈开发者", "Full-stack developer"),
    description: t(
      "广州全栈开发者，做音频软件、桌面应用和开发工具。",
      "A full-stack developer in Guangzhou building audio software, desktop apps and developer tools.",
    ),
    sameAs: [github, social],
    homeLocation: { "@type": "City", name: t("广州", "Guangzhou") },
  };
  const schema = {
    "@context": "https://schema.org",
    "@type": project ? "TechArticle" : home ? "ProfilePage" : "CollectionPage",
    url,
    name: title,
    description: intro,
    inLanguage: t("zh-CN", "en"),
    image: origin + "/art/social.jpg",
    ...(home ? { mainEntity: me } : { author: me }),
    ...(project
      ? {
          headline: t(...project.title),
          keywords: project.stack,
          articleSection: t(...project.category),
          about: t(...project.name),
          mainEntityOfPage: url,
        }
      : {
          hasPart: (home ? projects.slice(0, 3) : projects).map((p) => ({
            "@type": "TechArticle",
            headline: t(...p.title),
            name: t(...p.name),
            description: t(...p.summary),
            url: origin + root + "projects/" + p.id + "/",
            author: { "@id": me["@id"] },
          })),
        }),
  };

  const heroTitle = (text) => (zh ? text.replace("，", "，<br>") : text.replace(". ", ".<br>"));
  const presets = stations.map(
    ([freq, year, cn, en, head, heading, leadZh, leadEn, copyZh, copyEn, slug]) => ({
      freq,
      year,
      name: t(cn, en),
      title: heroTitle(t(head, heading)).replace("Xeon", "<em>Xeon</em>"),
      intro: t(leadZh, leadEn),
      copy: t(copyZh, copyEn),
      slug,
    }),
  );

  const workSection = (selected) => `<section class="wrap work-section" id="projects">
    <div class="section-head">
      <div>
        <span class="eyebrow">${t("精选", "Selected work")}</span>
        <h2>${t("项目手记", "Project notes")}</h2>
      </div>
      <a class="section-link" href="${root}projects/">${t("全部项目", "All projects")} <sup>${String(projects.length).padStart(2, "0")}</sup> ${icon("arrow")}</a>
    </div>
    <div class="work-grid featured">${selected
      .map((p, i) => workCard(p, root, t, i === 0))
      .join("")}</div>
  </section>`;

  const toolSection = (compact = false) => `<section class="wrap tools-section${compact ? " compact" : ""}" id="tools">
    <div class="section-head">
      <div>
        <span class="eyebrow">${t("浏览器工具", "Web apps")}</span>
        <h2>${t("随手用的小工具", "Tools for everyday tasks")}</h2>
      </div>
      <p class="section-note">${t("点开就能用，不用安装。", "Runs in your browser. No install needed.")}</p>
    </div>
    <div class="tool-grid">${tools.map((tool) => toolCard(tool, t, !compact)).join("")}</div>
  </section>`;

  const deck = `<section class="deck wrap" id="radio" aria-label="Xeon FM">
    <div class="stage">
      <div class="intro">
        <div class="eyebrow">
          <span class="on-air"><i></i><span data-playback aria-live="polite" data-idle="${t("已调至", "Tuned to")}" data-live="${t("播放中", "On air")}">${t("已调至", "Tuned to")}</span></span>
          <span id="band">FM 87.5</span><span class="sep">/</span><span id="station">${presets[0].name}</span>
        </div>
        <div class="copy" aria-live="polite" aria-atomic="true">
          <h1 id="title">${presets[0].title}</h1>
          <div class="station-descriptions">
            ${presets.map((p, i) => `<p aria-hidden="${i !== 0}"><strong>${p.intro}</strong>${p.copy}</p>`).join("")}
          </div>
        </div>
        <div class="playbar">
          <button type="button" data-action="play" class="listen" aria-pressed="false">${icon("play")}${icon("pause")}<span data-start="${t("播放音乐", "Play music")}" data-stop="${t("暂停音乐", "Pause music")}">${t("播放音乐", "Play music")}</span></button>
          <button type="button" data-action="prev" class="round" aria-label="${t("上一频道", "Previous channel")}">${icon("prev")}</button>
          <button type="button" data-action="next" class="round" aria-label="${t("下一频道", "Next channel")}">${icon("next")}</button>
          <label class="volume">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg>
            <input type="range" min="0" max="100" value="65" aria-label="${t("音乐音量", "Music volume")}" data-volume>
          </label>
        </div>
        <a class="station-link" href="${root}projects/" data-base="${root}projects/" data-case="${t("读这篇手记", "Read the project note")}" data-all="${t("浏览全部项目", "Browse all projects")}"><span>${t("浏览全部项目", "Browse all projects")}</span>${icon("arrow")}</a>
      </div>
      <div class="radio-wrap">${radio(t)}</div>
    </div>
    <div class="presets" role="group" aria-label="${t("频道列表", "Stations")}">
      <div class="ruler" aria-hidden="true"><i></i></div>
      ${presets
        .map(
          (p, i) =>
            `<button type="button" data-station="${i}" aria-pressed="${i === 0}" aria-label="FM ${p.freq} · ${p.year} · ${p.name}"><span>FM ${p.freq}</span><b>${p.name}</b></button>`,
        )
        .join("")}
    </div>
    <script type="application/json" id="stations">${JSON.stringify(presets.map(({ freq, year, name, title, slug }) => ({ freq, year, name, title, slug })))}</script>
    <noscript><div class="static-stations">${presets
      .slice(1)
      .map((p) => `<article><span>FM ${p.freq} · ${p.year}</span><h2>${p.title}</h2><p>${p.intro} ${p.copy}</p></article>`)
      .join("")}</div></noscript>
  </section>`;

  const about = `<section class="wrap about" id="about">
    <div class="about-label"><span class="eyebrow">${t("关于", "About")}</span><img width="84" height="84" alt="Xeon" src="/art/avatar.jpg"></div>
    <div class="about-copy">
      <h2>${t("从一家小商店到一台收音机", "From a little shop to this radio")}</h2>
      <p>${t(
        '2016 年，我把第一个 <a href="' + github + '/SportsStore">MVC 小商店</a>传到了 GitHub。后来有一阵子，我天天跟声音打交道：在 Android 上写混音器，琢磨怎样让刚录好的人声跟伴奏对上拍。',
        'In 2016 I put my first little <a href="' + github + '/SportsStore">MVC storefront</a>, on GitHub. A few years later I was writing an Android mixer, trying to get a vocal take to land on the beat.',
      )}</p>
      <p>${t(
        "现在我也做桌面搜索和编程工具。这次重做主页，又想玩点声音，就画了这台收音机。你听到的每个音符，都是浏览器现场合成的。想聊聊其中哪个项目，在 X 上找我就好。",
        "These days I also build desktop search and coding tools. Redesigning this site gave me an excuse to play with sound again. I drew the radio in SVG, and your browser synthesizes every note as it plays. If you’d like to talk about a project, you can find me on X.",
      )}</p>
      <div class="about-foot">
        <div class="social"><a href="${github}" rel="me">GitHub ${icon("external")}</a><a href="${social}" rel="me">X @xeon_roam ${icon("external")}</a></div>
        <span class="about-stack">Kotlin · C# · TypeScript · Python · C++</span>
      </div>
    </div>
  </section>`;

  const categories = [...new Map(projects.map((p) => [p.category[1], p.category])).values()];
  const listing = `<section class="wrap listing-head">
      <a class="return" href="${root}">← ${t("回到电台", "Back to radio")}</a>
      <div class="eyebrow">${t("项目索引", "Project index")} <i></i> ${String(projects.length).padStart(2, "0")}</div>
      <h1>${t("项目手记", "Project notes")}</h1>
      <p>${t(
        "断网后要重传多少录音？静音的轨道为什么会改变音量？每篇都挑了一个我写代码时遇到的问题，做成可以动手试的小演示。",
        "How much audio needs to be sent again after a dropout? Why does a silent track change the mix? Each note includes a small demo so you can try the problem yourself.",
      )}</p>
    </section>
    <div class="wrap filter-row">
      <div class="filter-chips" role="group" aria-label="${t("按领域筛选", "Filter by domain")}">
        <button type="button" data-filter="all" aria-pressed="true">${t("全部", "All")} <sup>${projects.length}</sup></button>
        ${categories
          .map(
            (cat) =>
              `<button type="button" data-filter="${cat[1]}" aria-pressed="false">${t(cat[0], cat[1])} <sup>${projects.filter((p) => p.category[1] === cat[1]).length}</sup></button>`,
          )
          .join("")}
      </div>
      <p class="filter-status" aria-live="polite" data-filter-status>${t(`共 ${projects.length} 篇`, `${projects.length} notes`)}</p>
    </div>
    <section class="wrap work-section listing" id="projects">
      <div class="work-grid all">${projects.map((p, i) => workCard(p, root, t, i === 0)).join("")}</div>
    </section>
    ${toolSection(false)}
    <section class="wrap extras" id="more">
      <div class="extra-col">
        <div class="section-head small"><div><span class="eyebrow">${t("命令行", "CLI")}</span><h2>${t("开发小工具", "Developer tools")}</h2></div></div>
        <div class="extra-list">
          <a id="wtx" href="${github}/worktree.ps">${icon("external")}<div><b>Worktree.ps</b><span>${t("编程助手还在跑任务？另开一个 Git 工作目录修 bug，不用切走当前分支。", "Open a second Git worktree to fix a bug without switching branches under a running coding agent.")}</span></div></a>
        </div>
      </div>
      <div class="extra-col">
        <div class="section-head small"><div><span class="eyebrow">${t("存档", "Archive")}</span><h2>${t("早期项目", "Earlier projects")}</h2></div></div>
        <div class="extra-list passive">
          ${earlier
            .map(
              ([cn, en, descZh, descEn]) =>
                `<div><span class="extra-dot"></span><div><b>${t(cn, en)}</b><span>${t(descZh, descEn)}</span></div></div>`,
            )
            .join("")}
        </div>
      </div>
    </section>`;

  const main = home
    ? deck + workSection(projects.slice(0, 3)) + toolSection(true) + about
    : works
      ? listing
      : project
        ? casePage(project, root, t)
        : `<section class="wrap listing-head"><div class="eyebrow">404</div><h1>${t("这个频道没有信号。", "No signal here.")}</h1><p>${t("找不到这个页面，可能是旧链接。", "This page doesn’t exist. The link may be out of date.")}</p><p><a class="section-link" href="${root}">← ${t("回到电台", "Back to radio")}</a></p></section>`;

  const bodyClass = home ? "home" : project ? "inner case-page" : "inner";
  const langTarget = t("/en/", "/") + suffix;

  return `<!doctype html>
<html lang="${t("zh-CN", "en")}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${intro}">
  <meta name="author" content="Xeon">
  <meta name="theme-color" content="#f3eee3">
  <link rel="icon" href="/art/icon.svg" type="image/svg+xml">
  ${zh ? '<link rel="preload" href="/fonts/xeon-sans.woff2" as="font" type="font/woff2" crossorigin>\n  <link rel="preload" href="/fonts/xeon-serif.woff2" as="font" type="font/woff2" crossorigin>' : '<link rel="preload" href="/fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>'}
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/site.js"></script>
  ${
    page === "404"
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="zh-CN" href="${origin}/${suffix}">
  <link rel="alternate" hreflang="en" href="${origin}/en/${suffix}">
  <link rel="alternate" hreflang="x-default" href="${origin}/${suffix}">
  <link rel="alternate" type="application/rss+xml" href="${root}rss.xml" title="Xeon FM">
  <meta property="og:type" content="${project ? "article" : "website"}">
  <meta property="og:locale" content="${t("zh_CN", "en_US")}">
  <meta property="og:site_name" content="Xeon FM">
  <meta property="og:title" content="${title}">
  <meta property="og:url" content="${url}">
  <meta property="og:description" content="${intro}">
  <meta property="og:image" content="${origin}/art/social.jpg">
  <meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:creator" content="@xeon_roam">
  <script type="application/ld+json">${JSON.stringify(schema)}</script>`
  }
</head>
<body class="${bodyClass}" id="top">
  <a class="skip" href="#main">${t("跳到正文", "Skip to content")}</a>
  <header class="wrap mast">
    <a class="brand" href="${root}" aria-label="Xeon FM">${icon("mark")}<span class="brand-word">Xeon</span><span class="brand-fm">FM</span></a>
    <nav aria-label="${t("主导航", "Primary navigation")}">
      <a href="${root}" ${home ? 'aria-current="page"' : ""}>${t("电台", "Radio")}</a>
      <a href="${root}projects/" ${works || project ? 'aria-current="page"' : ""}>${t("项目", "Projects")}</a>
      <a href="${home || works ? "#tools" : root + "projects/#tools"}">${t("工具", "Tools")}</a>
      <a href="${home ? "#about" : root + "#about"}">${t("关于", "About")}</a>
    </nav>
    <div class="utils">
      <span class="clock">${t("广州", "Guangzhou")} <time>UTC+8</time></span>
      <a class="github" href="${github}" rel="me" aria-label="GitHub">${icon("github")}</a>
      <a href="${langTarget}" class="language" lang="${t("en", "zh-CN")}" data-language>${icon("globe")}<span>${t("EN", "中文")}</span></a>
    </div>
  </header>
  <main id="main">${main}</main>
  <footer class="wrap">
    <span>© Xeon FM · ${t("广州", "Guangzhou")}</span>
    <span class="footer-mid">${t("用 SVG 画的电台，用代码写的旋律", "Drawn in SVG. Played with Web Audio.")}</span>
    <a href="#top">${t("回到顶部", "Back to top")} ↑</a>
  </footer>
  <noscript><style>.playbar,.presets,.hint,.knob,.hitkeys,.filter-row{display:none!important}.static-stations{display:grid}.flow-map,.demo-link,.demo,.station-descriptions [aria-hidden="true"]{display:none!important}</style></noscript>
</body>
</html>`;
}
