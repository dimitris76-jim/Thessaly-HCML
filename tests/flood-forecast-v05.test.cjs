const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("js/flood-forecast-v05.js", "utf8");
const sandbox = {
  window: {},
  URLSearchParams,
  Date,
  Number,
  Math,
  Object,
  Array,
  Error,
  CustomEvent: function CustomEvent(name, init) { this.type = name; this.detail = init.detail; }
};
sandbox.window.fetch = undefined;
vm.runInNewContext(source, sandbox);
const engine = sandbox.window.ThessalyFloodForecastV05;

function makePayload(startIso, rainValues, soilValues) {
  const start = Date.parse(startIso);
  const times = rainValues.map((_, i) => new Date(start + i * 3600000).toISOString().slice(0, 16));
  return {
    timezone: "UTC",
    hourly: {
      time: times,
      precipitation: rainValues,
      soil_moisture_0_to_7cm: soilValues || rainValues.map(() => 0.25)
    }
  };
}

test("exposes only the two pilot basins and a 72-hour horizon", () => {
  assert.deepEqual(Object.keys(engine.basins).sort(), ["pamisos", "pineios"]);
  assert.equal(engine.version, "0.5.1");
});

test("rejects unknown basin IDs", async () => {
  await assert.rejects(() => engine.forecast("unknown", { now: Date.UTC(2026, 0, 1) }), /Άγνωστη λεκάνη/);
});

test("keeps null rainfall as missing rather than converting it to zero", async () => {
  const now = Date.UTC(2026, 0, 1, 0, 0);
  const payload = makePayload("2026-01-01T00:00", [null, 2, 0, 0, 0, 0, 0, 0]);
  const result = await engine.forecast("pamisos", {
    now,
    fetch: async () => ({ ok: true, json: async () => payload })
  });
  assert.equal(result.windows[0].dataPoints, 5);
  assert.equal(result.windows[0].pointRainfallMm, 2);
});

test("runoff scenario volumes are cumulative and do not reset between windows", async () => {
  const now = Date.UTC(2026, 0, 1, 0, 0);
  const rain = Array.from({ length: 73 }, () => 5);
  const payload = makePayload("2026-01-01T00:00", rain);
  const result = await engine.forecast("pamisos", {
    now,
    fetch: async () => ({ ok: true, json: async () => payload })
  });
  const windows = result.windows;
  assert.equal(windows.length, 5);
  assert.ok(windows[1].runoffScenarios.central.cumulativeScenarioRunoffVolumeM3 >=
    windows[0].runoffScenarios.central.cumulativeScenarioRunoffVolumeM3);
  assert.ok(windows[4].cumulativePointRainfallMm >= windows[0].cumulativePointRainfallMm);
  assert.equal(windows[4].runoffScenarios.central.status, "UNVALIDATED_SCENARIO_NOT_DISCHARGE_FORECAST");
});

test("surfaces API errors without fabricating a forecast", async () => {
  await assert.rejects(() => engine.forecast("pineios", {
    now: Date.UTC(2026, 0, 1),
    fetch: async () => ({ ok: false, status: 503 })
  }), /Open-Meteo HTTP 503/);
});
