import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { origin, projects, stations } from "../src/content.mjs";

const read = (file) => readFileSync("dist/" + file, "utf8");
const paths = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

const checkLink = (link, base) => {
  const url = new URL(link, origin + base);
  if (url.origin !== origin) return;
  const file = url.pathname.slice(1) + (url.pathname.endsWith("/") ? "index.html" : "");
  assert.ok(existsSync("dist/" + file), `Missing ${link} on ${base}`);
  if (url.hash) assert.ok(read(file).includes(`id="${url.hash.slice(1)}"`), `${link} → missing anchor on ${base}`);
};

test("Case data is complete in both languages", () => {
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length);
  for (const p of projects) {
    assert.ok(p.sections.length >= 4, `${p.id}: expected at least four sections`);
    assert.ok(p.flow.length === 4, `${p.id}: flow map needs four stages`);
    assert.equal(p.facts.length, 3, `${p.id}: three facts expected`);
    for (const section of p.sections) {
      assert.ok(section.id && section.title[0].length > 4 && section.title[1].length > 4);
      assert.ok(section.paragraphs.length >= 2, `${p.id}/${section.id}: needs multiple paragraphs`);
      for (const [zh, en] of section.paragraphs) {
        assert.ok(zh.length > 80, `${p.id}/${section.id}: Chinese paragraph too thin`);
        assert.ok(en.length > 160, `${p.id}/${section.id}: English paragraph too thin`);
      }
    }
    assert.ok(p.limits[0].length > 30 && p.limits[1].length > 60, `${p.id}: limits missing`);
    for (const key of ["name", "title", "summary", "category", "limits"]) {
      assert.ok(Array.isArray(p[key]) && p[key].length === 2, `${p.id}.${key} must be bilingual`);
    }
  }
});

test("Radio presets and project shortcuts match their localized pages", () => {
  for (const prefix of ["", "en/"]) {
    const home = read(prefix + "index.html");
    const presets = JSON.parse(home.match(/id="stations">(.*?)<\/script>/s)[1]);
    assert.deepEqual(presets.map(({ freq }) => freq), stations.map(([freq]) => freq));
    assert.equal(new Set(presets.map(({ freq }) => freq)).size, stations.length);
    assert.equal([...home.matchAll(/<p aria-hidden="(?:true|false)">/g)].length, stations.length);
    assert.ok(home.includes(`class="station-link" href="/${prefix}projects/"`));
    for (const p of projects) {
      const html = read(prefix + "projects/" + p.id + "/index.html");
      assert.ok(html.includes('class="demo-link" href="#demo"'));
      assert.ok(html.includes(`data-demo="${p.demo}"`));
      const facts = html.match(/class="fact-row">(.*?)<\/div>\s*<figure/s)[1];
      if (prefix) assert.doesNotMatch(facts, /\p{Script=Han}/u);
      const station = presets.find(({ slug }) => slug === p.id);
      if (station) assert.ok(html.includes(`href="/${prefix}?fm=${station.freq}"`));
    }
  }
});

test("Fonts and generated artwork are present", () => {
  for (const font of ["xeon-serif.woff2", "xeon-sans.woff2", "newsreader.woff2", "jetbrains-mono.woff2", "type.woff2"]) {
    const file = "dist/fonts/" + font;
    assert.ok(existsSync(file), `Missing font ${font}`);
    assert.ok(statSync(file).size > 8_000, `${font} looks empty`);
  }
  for (const asset of ["art/social.jpg", "art/avatar.jpg", "art/icon.svg"]) assert.ok(existsSync("dist/" + asset));
});

test("Sitemap and RSS cover each localized entry", () => {
  assert.equal(new Set(paths).size, 2 * (projects.length + 2));
  for (const prefix of ["", "en/"]) {
    const rss = read(prefix + "rss.xml");
    for (const p of projects) {
      assert.ok(rss.includes(origin + "/" + prefix + "projects/" + p.id + "/"));
      assert.ok(rss.includes("<category>"));
    }
    const home = read(prefix + "index.html");
    assert.equal([...home.matchAll(/data-station=/g)].length, stations.length);
    assert.doesNotMatch(home, /失去的技能|littlesmilelove.github.io|Field notes/);
    for (const project of projects)
      assert.ok(read(prefix + "projects/index.html").includes("/" + prefix + "projects/" + project.id + "/"));
    for (const station of stations)
      if (station[10]) assert.ok(projects.some((p) => p.id === station[10]));
  }
});

for (const path of paths)
  test("Metadata, links and images: " + path, () => {
    const html = read(path.slice(1) + "index.html");
    const en = path.startsWith("/en/");
    const slug = en ? path.slice(3) : path;
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
    assert.ok(html.includes(`<html lang="${en ? "en" : "zh-CN"}"`));
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
    for (const [lang, target] of [
      ["en", "/en" + slug],
      ["zh-CN", slug],
      ["x-default", slug],
    ]) {
      assert.ok(html.includes(`hreflang="${lang}" href="${origin}${target}"`));
    }
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(data.url, origin + path);
    assert.ok(data.description.length > 20);
    if (data["@type"] === "TechArticle") {
      assert.ok(data.keywords.length >= 4);
      assert.ok(data.articleSection);
      assert.ok(html.includes("data-case-study"));
      assert.ok(html.includes('class="flow-map"'));
      assert.ok(html.includes('class="prose"'));
      const project = projects.find((p) => path.includes("/" + p.id + "/"));
      assert.ok(project, "case path maps to project");
      assert.equal([...html.matchAll(/data-toc-section=/g)].length, project.sections.length);
      assert.equal([...html.matchAll(/class="demo"/g)].length, 1);
    }
    checkLink(data.image, path);
    assert.doesNotMatch(html, /\{\{demo\}\}|\bundefined\b|MORE_PROJECTS/);
    for (const m of html.matchAll(/(?:src|href)="(.*?)"/g)) checkLink(m[1], path);
  });

test("Old URLs point to existing resources", () => {
  for (const row of read("_redirects").trim().split(/\r?\n/)) checkLink(row.split(" ")[1], "/");
});
