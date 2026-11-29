const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("js/station-data-quality-v07.js", "utf8");
const sandbox = { window: {}, Date, Number, Math, String, Array, Object, Error };
vm.runInNewContext(source, sandbox);
const qa = sandbox.window.ThessalyStationQA;

test("exposes offline QA module v0.7", () => {
  assert.equal(qa.version, "0.9.0");
});

test("parses quoted CSV fields and decimal comma values", () => {
  const rows = qa.parseCSV('timestamp,value,station\n2026-11-28T10:00:00Z,"1,25","Nomi, Pineios"\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].valueRaw, "1.25");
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

test("builds ordered hydrograph series and computes observed trend", () => {
  const csv = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,1.0",
    "2026-11-28T09:00:00Z,1.5",
    "2026-11-28T10:00:00Z,2.0"
  ].join("\n");
  const series = qa.buildSeries(csv);
  assert.equal(series.points.length, 3);
  assert.equal(series.trend.trend, "RISING");
  assert.equal(series.trend.change, 1);
  assert.equal(series.trend.ratePerHour, 0.5);
  assert.equal(series.trend.durationHours, 2);
});

test("identifies falling and stable observed series", () => {
  const falling = qa.analyseTrend([
    { timestamp: 0, value: 4 },
    { timestamp: 3600000, value: 2 }
  ]);
  const stable = qa.analyseTrend([
    { timestamp: 0, value: 2 },
    { timestamp: 3600000, value: 2 }
  ]);
  assert.equal(falling.trend, "FALLING");
  assert.equal(stable.trend, "STABLE");
});

test("does not claim a trend from a single observation", () => {
  const result = qa.analyseTrend([{ timestamp: 0, value: 1 }]);
  assert.equal(result.trend, "INSUFFICIENT_DATA");
  assert.equal(result.ratePerHour, null);
});

test("compares rainfall and level only at exactly matching timestamps", () => {
  const rain = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,2",
    "2026-11-28T09:00:00Z,4",
    "2026-11-28T10:00:00Z,6",
    "2026-11-28T11:00:00Z,8",
    "2026-11-28T12:00:00Z,10"
  ].join("\n");
  const level = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,1",
    "2026-11-28T09:00:00Z,2",
    "2026-11-28T10:00:00Z,3",
    "2026-11-28T11:00:00Z,4",
    "2026-11-28T12:00:00Z,5",
    "2026-11-28T13:00:00Z,100"
  ].join("\n");
  const result = qa.compareRainfallLevel(rain, level);
  assert.equal(result.count, 5);
  assert.equal(result.correlation, 1);
  assert.equal(result.status, "DESCRIPTIVE_ZERO_LAG_CORRELATION");
});

test("requires at least five exact timestamp matches and rejects constant series", () => {
  const rain = "timestamp,value\n2026-11-28T08:00:00Z,1\n2026-11-28T09:00:00Z,2";
  const level = "timestamp,value\n2026-11-28T08:00:00Z,3\n2026-11-28T09:00:00Z,4";
  assert.equal(qa.compareRainfallLevel(rain, level).status, "INSUFFICIENT_MATCHED_TIMESTAMPS");
  const constantRain = ["timestamp,value", ...Array.from({length:5},(_,i)=>"2026-11-28T"+String(8+i).padStart(2,"0")+":00:00Z,2")].join("\n");
  const constantLevel = ["timestamp,value", ...Array.from({length:5},(_,i)=>"2026-11-28T"+String(8+i).padStart(2,"0")+":00:00Z,3")].join("\n");
  assert.equal(qa.compareRainfallLevel(constantRain, constantLevel).status, "NO_VARIATION");
});

test("excludes ambiguous duplicate timestamps from rainfall-level matching", () => {
  const rain = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,2",
    "2026-11-28T09:00:00Z,4",
    "2026-11-28T09:00:00Z,40",
    "2026-11-28T10:00:00Z,6",
    "2026-11-28T11:00:00Z,8",
    "2026-11-28T12:00:00Z,10"
  ].join("\\n");
  const level = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,1",
    "2026-11-28T09:00:00Z,2",
    "2026-11-28T10:00:00Z,3",
    "2026-11-28T11:00:00Z,4",
    "2026-11-28T12:00:00Z,5"
  ].join("\\n");
  const result = qa.compareRainfallLevel(rain, level);
  assert.equal(result.count, 4);
  assert.equal(result.diagnostics.rainDuplicateTimestampGroups, 1);
  assert.equal(result.diagnostics.levelDuplicateTimestampGroups, 0);
  assert.equal(result.diagnostics.matchedUniqueTimestamps, 4);
  assert.equal(result.diagnostics.duplicatePolicy, "EXCLUDE_AMBIGUOUS_TIMESTAMPS");
  assert.equal(result.status, "INSUFFICIENT_MATCHED_TIMESTAMPS");
});

test("reports the matching rate against unique rainfall timestamps", () => {
  const rain = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,2",
    "2026-11-28T09:00:00Z,4",
    "2026-11-28T10:00:00Z,6",
    "2026-11-28T11:00:00Z,8",
    "2026-11-28T12:00:00Z,10"
  ].join("\\n");
  const level = [
    "timestamp,value",
    "2026-11-28T08:00:00Z,1",
    "2026-11-28T09:00:00Z,2",
    "2026-11-28T10:00:00Z,3",
    "2026-11-28T11:00:00Z,4"
  ].join("\\n");
  const result = qa.compareRainfallLevel(rain, level);
  assert.equal(result.diagnostics.matchingRate, 0.8);
  assert.equal(result.count, 4);
});
