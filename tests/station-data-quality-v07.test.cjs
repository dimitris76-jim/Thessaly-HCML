const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("js/station-data-quality-v07.js", "utf8");
const sandbox = { window: {}, Date, Number, Math, String, Array, Object, Error };
vm.runInNewContext(source, sandbox);
const qa = sandbox.window.ThessalyStationQA;

test("exposes offline QA module v0.7", () => {
  assert.equal(qa.version, "0.7.0");
});

test("parses quoted CSV fields and decimal comma values", () => {
  const rows = qa.parseCSV('timestamp,value,station\n2026-11-28T10:00:00Z,"1,25","Nomi, Pineios"\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].valueRaw, "1,25");
});

test("flags invalid rows, duplicate timestamps, gaps and large steps", () => {
  const csv = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,1.0",
    "2026-11-28T08:00:00Z,1.1",
    "2026-11-28T10:00:00Z,4.0",
    "bad-date,2.0",
    "2026-11-28T11:00:00Z,"
  ].join("\n");
  const result = qa.analyseCSV(csv, { now: Date.parse("2026-11-28T11:05:00Z"), spikeDelta: 1 });
  assert.equal(result.duplicateTimestamps, 1);
  assert.equal(result.gapsOver90Minutes, 1);
  assert.ok(result.largeSteps >= 1);
  assert.equal(result.invalidCount, 2);
  assert.equal(result.freshness, "RECENT");
  assert.equal(result.status, "QUALITY_SCREENING_ONLY_NOT_OPERATIONAL");
});

test("marks old and future data explicitly", () => {
  const old = qa.analyseCSV("timestamp,value\n2026-11-27T00:00:00Z,1", {
    now: Date.parse("2026-11-28T00:00:00Z")
  });
  const future = qa.analyseCSV("timestamp,value\n2026-11-29T00:00:00Z,1", {
    now: Date.parse("2026-11-28T00:00:00Z")
  });
  assert.equal(old.freshness, "STALE");
  assert.equal(future.freshness, "FUTURE_TIMESTAMP");
});

test("rejects CSV without required timestamp and value headers", () => {
  assert.throws(() => qa.parseCSV("station,flow\nNomi,12"), /Απαιτούνται στήλες/);
});
