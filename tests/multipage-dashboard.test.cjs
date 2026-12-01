const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");

const expectedPages = ["overview", "flood", "fire", "weather", "seismic", "ops"];

test("renders exactly six primary dashboard navigation pages", () => {
  const items = [...html.matchAll(/<button[^>]*data-page="([^"]+)"[^>]*>/g)]
    .map(match => match[1]);
  assert.deepEqual(items, expectedPages);
});

test("defines a title and description for every page", () => {
  for (const page of expectedPages) {
    assert.match(html, new RegExp(page + ":\\{title:"));
    assert.match(html, new RegExp(page + ":\\{title:[^}]*description:"));
  }
});

test("every page has at least one categorized dashboard section", () => {
  const categories = [...html.matchAll(/<section\b([^>]*)>/gi)]
    .map(match => (match[1].match(/data-cat="([^"]+)"/) || [])[1] || "overview");
  for (const page of expectedPages) {
    assert.ok(categories.includes(page), "missing section category: " + page);
  }
});

test("operational resource map belongs only to the operational page", () => {
  assert.match(html, /id="opsMapSection" data-cat="ops"/);
  assert.match(html, /class="qn-group" data-cat="ops"/);
  assert.match(html, /href="#opsMapSection"/);
  assert.match(html, /Όριο επιχειρησιακής εικόνας/);
});

test("supports direct page links and browser back/forward navigation", () => {
  assert.match(html, /searchParams\.get\("page"\)/);
  assert.match(html, /searchParams\.set\("page",page\)/);
  assert.match(html, /addEventListener\("popstate"/);
});

test("filters dashboard sections and quick navigation by selected page", () => {
  assert.match(html, /section\.hidden=\(section\.dataset\.cat\|\|"overview"\)!==page/);
  assert.match(html, /group\.hidden=group\.dataset\.cat!==page/);
  assert.match(html, /setAttribute\("aria-pressed"/);
});

test("keeps the existing dashboard scripts and common alert banners", () => {
  for (const script of [
    "js/flood-forecast-v05.js",
    "js/station-data-quality-v07.js",
    "js/thessaly-flood-monitor-v12.js"
  ]) assert.ok(html.includes(script), "missing existing script: " + script);

  for (const banner of [
    "riverAlertBanner",
    "stageAlertBanner",
    "floodWarningBanner",
    "rainAlertBanner"
  ]) assert.ok(html.includes('id="' + banner + '"'), "missing common banner: " + banner);
});

test("uses the multi-hazard dashboard title and mobile browser metadata", () => {
  assert.ok(html.includes("<title>THESSALY CIVIL PROTECTION INTELLIGENCE</title>"));
  assert.match(html, /name="description"/);
  assert.match(html, /name="theme-color" content="#07101c"/);
});

test("styles the operational page and its quick-navigation category", () => {
  assert.match(html, /--cat-ops:\\s*#94a3b8/);
  assert.match(html, /section\\.card\\[data-cat="ops"\\]/);
  assert.match(html, /qn-group\\[data-cat="ops"\\] \\.qn-label/);
});
