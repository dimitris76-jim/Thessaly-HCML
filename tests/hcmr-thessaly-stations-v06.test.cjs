const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const directory = JSON.parse(fs.readFileSync("data/hcmr-thessaly-stations-v0.6.json", "utf8"));

test("HCMR Thessaly directory contains 17 catalogue entries", () => {
  assert.equal(directory.stations.length, 17);
  assert.equal(directory.summary.totalListed, 17);
  assert.equal(directory.summary.waterMonitoring, 16);
  assert.equal(directory.summary.meteorological, 1);
});

test("station names are unique and each belongs to a documented Thessaly catchment", () => {
  const ids = directory.stations.map((station) => station.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const station of directory.stations) {
    assert.ok(["Πηνειός", "Ληθαίος", "Κεφαλοπόταμος"].includes(station.river));
    assert.ok(["water_level", "water_level_and_quality", "meteorological"].includes(station.category));
  }
});

test("all direct links are HTTPS HCMR links and optional daily links are valid", () => {
  for (const station of directory.stations) {
    for (const field of ["realtimeUrl", "dailyUrl"]) {
      const value = station[field];
      if (value === null || value === undefined) continue;
      const url = new URL(value);
      assert.equal(url.protocol, "https:");
      assert.equal(url.hostname, "hydro-stations.hcmr.gr");
    }
  }
});

test("Peloponnese Pamisos stations are explicitly excluded from Thessaly", () => {
  assert.ok(directory.exclusions.some((item) => /Pamisos Up/.test(item.name)));
  assert.equal(directory.stations.some((station) => /pamisos/i.test(station.name)), false);
});

test("Raxa Meteo is not misclassified as a water-level station or given an unverified deep link", () => {
  const station = directory.stations.find((item) => item.id === "raxa-meteo");
  assert.ok(station);
  assert.equal(station.category, "meteorological");
  assert.equal(station.realtimeUrl, null);
});
