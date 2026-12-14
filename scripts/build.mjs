import { mkdirSync, cpSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { projects, origin, github, tools } from "../src/content.mjs";
import { render } from "../src/page.mjs";

const urls = [];
function write(path, contents) {
  const file = "dist/" + path;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

rmSync("dist", { force: true, recursive: true });
cpSync("public", "dist", { recursive: true });

for (const lang of ["zh", "en"]) {
  const prefix = lang === "zh" ? "" : "en/";
  const base = origin + "/" + prefix;
  const index = lang === "zh" ? 0 : 1;
  for (const page of ["home", "projects", ...projects.map((p) => p.id)]) {
    const tail = page === "home" ? "" : page === "projects" ? "projects/" : `projects/${page}/`;
    write(prefix + tail + "index.html", render(page, lang));
    urls.push(base + tail);
  }
  const items = projects.map(
    (p) =>
      `<item><title>${p.title[index]} · ${p.name[index]}</title><link>${base}projects/${p.id}/</link><guid>${base}projects/${p.id}/</guid><category>${p.category[index]}</category><description><![CDATA[${p.summary[index]}]]></description></item>`,
  );
  write(
    prefix + "rss.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Xeon FM</title><link>${base}</link><language>${lang === "zh" ? "zh-CN" : "en"}</language><description>${lang === "zh" ? "Xeon 的工程案例与系统笔记" : "Engineering case files and system notes by Xeon"}</description>${items.join("")}</channel></rss>`,
  );
}

write("404.html", render("404", "zh"));
write(
  "robots.txt",
  `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`,
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`,
);
write(
  "llms.txt",
  `# Xeon FM

> Xeon (littlesmilelove) is a full-stack developer based in Guangzhou, China. This is a portfolio of engineering case files, presented as a small interactive radio with original browser-synthesized music. The notes are written from source, including failure paths, trade-offs and unresolved limits.

- [中文主页](${origin}/) · [English profile](${origin}/en/)
- [中文作品集](${origin}/projects/) · [Project directory](${origin}/en/projects/)
- [GitHub](${github})

## Engineering case files

${projects
  .map(
    (p) =>
      `- [${p.name[0]}](${origin}/projects/${p.id}/) · [${p.name[1]}](${origin}/en/projects/${p.id}/): ${p.summary[1]} (${p.stack.join(", ")})`,
  )
  .join("\n")}

## Smaller tools

${tools.map(([, name, cn, en, href]) => `- [${name}](${href}): ${en} / ${cn}`).join("\n")}
`,
);
console.log(`Generated ${urls.length} localized pages and 404 in dist/`);
