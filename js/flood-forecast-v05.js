/* THESSALY-HCML — Flood Forecast Engine v0.5
 * 72-hour rainfall-forcing pilot for Pamisos and Pineios.
 * Experimental decision support only; not an operational flood forecast.
 */
(function (global) {
  "use strict";
  const VERSION = "0.5.1";
  const HORIZON_HOURS = 72;
  const API = "https://api.open-meteo.com/v1/forecast";

  // Coordinates and basin areas copied from the existing RIVERS_V3 entries
  // in index.html. A single coordinate is NOT a basin-average rainfall field.
  const BASINS = {
    pamisos: {
      id: "pamisos", name: "Πάμισος", areaKm2: 146.8,
      latitude: 39.38, longitude: 21.72,
      runoff: { low: 0.25, central: 0.40, high: 0.60 },
      initialLossMm: { low: 8, central: 5, high: 2 },
      calibration: "PARTIAL_DANIEL_2023",
      caveat: "Οι συντελεστές απορροής είναι προσωρινοί. Το σημείο βροχής δεν αντιπροσωπεύει χωρικό μέσο όρο λεκάνης."
    },
    pineios: {
      id: "pineios", name: "Πηνειός", areaKm2: 6500,
      latitude: 39.55, longitude: 22.05,
      runoff: { low: 0.15, central: 0.30, high: 0.50 },
      initialLossMm: { low: 10, central: 6, high: 3 },
      calibration: "NOT_CALIBRATED",
      caveat: "Η λεκάνη είναι μεγάλη και απαιτεί χωρική ολοκλήρωση βροχής/υπολεκάνες. Το σημείο Νομή δεν αντιπροσωπεύει όλη τη λεκάνη."
    }
  };

  function assertBasin(id) {
    const basin = BASINS[id];
    if (!basin) throw new Error("Άγνωστη λεκάνη: " + id);
    return basin;
  }

  function buildUrl(basin) {
    const params = new URLSearchParams({
      latitude: String(basin.latitude),
      longitude: String(basin.longitude),
      hourly: "precipitation,soil_moisture_0_to_7cm",
      forecast_days: "4",
      past_hours: "0",
      timezone: "UTC"
    });
    return API + "?" + params.toString();
  }

  function toValidNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function parseApiTimestamp(value) {
    if (typeof value !== "string") return NaN;
    // Open-Meteo returns timezone-naive strings when timezone=UTC.
    // Append Z explicitly so parsing is independent of the visitor's locale.
    const normalized = /(?:Z|[+-]\\d{2}:?\\d{2})$/i.test(value) ? value : value + "Z";
    return Date.parse(normalized);
  }

  function makeRows(times, precipitation, soilMoisture, now) {
    const rows = [];
    for (let i = 0; i < times.length; i++) {
      const timestamp = parseApiTimestamp(times[i]);
      const rain = toValidNumber(precipitation[i]);
      if (!Number.isFinite(timestamp) || rain === null) continue;
      if (timestamp < now - 60 * 60 * 1000 ||
          timestamp > now + HORIZON_HOURS * 3600000) continue;
      rows.push({
        timestamp: timestamp,
        precipitationMm: Math.max(0, rain),
        soilMoisture: toValidNumber((soilMoisture || [])[i])
      });
    }
    return rows;
  }

  function cumulativeRunoff(basin, cumulativeRainMm, scenario) {
    const coefficient = basin.runoff[scenario];
    const initialLoss = basin.initialLossMm[scenario];
    const effectiveRain = Math.max(0, cumulativeRainMm - initialLoss);
    const volume = effectiveRain / 1000 * basin.areaKm2 * 1e6 * coefficient;
    return {
      cumulativeEffectiveRainMm: Number(effectiveRain.toFixed(1)),
      cumulativeRunoffVolumeM3: Math.round(volume)
    };
  }

  function aggregate(basin, rows, now) {
    const buckets = [
      { label: "0–6 ώρες", hours: 6 },
      { label: "6–12 ώρες", hours: 6 },
      { label: "12–24 ώρες", hours: 12 },
      { label: "24–48 ώρες", hours: 24 },
      { label: "48–72 ώρες", hours: 24 }
    ];
    let offset = 0;
    let cumulativeRain = 0;
    const previousCumulativeVolume = { low: 0, central: 0, high: 0 };

    return buckets.map(function (bucket) {
      const end = offset + bucket.hours;
      const selected = rows.filter(function (row) {
        const hour = (row.timestamp - now) / 3600000;
        return hour >= offset && hour < end;
      });
      const rain = selected.reduce(function (sum, row) {
        return sum + row.precipitationMm;
      }, 0);
      cumulativeRain += rain;

      const soilValues = selected.map(function (row) {
        return row.soilMoisture;
      }).filter(function (value) { return value !== null; });
      const meanSoil = soilValues.length
        ? soilValues.reduce(function (a, b) { return a + b; }, 0) / soilValues.length
        : null;

      const scenarios = {};
      ["low", "central", "high"].forEach(function (name) {
        const cumulative = cumulativeRunoff(basin, cumulativeRain, name);
        const incremental = Math.max(
          0, cumulative.cumulativeRunoffVolumeM3 - previousCumulativeVolume[name]
        );
        previousCumulativeVolume[name] = cumulative.cumulativeRunoffVolumeM3;
        scenarios[name] = {
          incrementalScenarioRunoffVolumeM3: incremental,
          cumulativeScenarioRunoffVolumeM3: cumulative.cumulativeRunoffVolumeM3,
          cumulativeEffectiveRainMm: cumulative.cumulativeEffectiveRainMm,
          runoffCoefficient: basin.runoff[name],
          initialLossMm: basin.initialLossMm[name],
          status: "UNVALIDATED_SCENARIO_NOT_DISCHARGE_FORECAST"
        };
      });

      const result = {
        period: bucket.label,
        hoursFromNow: [offset, end],
        pointRainfallMm: Number(rain.toFixed(1)),
        cumulativePointRainfallMm: Number(cumulativeRain.toFixed(1)),
        meanTopsoilMoistureM3M3: meanSoil === null ? null : Number(meanSoil.toFixed(3)),
        runoffScenarios: scenarios,
        dataPoints: selected.length
      };
      offset = end;
      return result;
    });
  }

  async function forecast(basinId, options) {
    const basin = assertBasin(basinId);
    const opts = options || {};
    const fetcher = opts.fetch || global.fetch;
    const now = Number.isFinite(opts.now) ? opts.now : Date.now();
    if (typeof fetcher !== "function") {
      throw new Error("Δεν υπάρχει διαθέσιμη λειτουργία fetch.");
    }

    const response = await fetcher(buildUrl(basin), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: opts.signal
    });
    if (!response.ok) throw new Error("Open-Meteo HTTP " + response.status);

    const data = await response.json();
    if (!data.hourly || !Array.isArray(data.hourly.time) ||
        !Array.isArray(data.hourly.precipitation)) {
      throw new Error("Μη έγκυρη απάντηση ωριαίας πρόγνωσης.");
    }

    const rows = makeRows(
      data.hourly.time,
      data.hourly.precipitation,
      data.hourly.soil_moisture_0_to_7cm,
      now
    );
    if (!rows.length) throw new Error("Δεν επιστράφηκαν έγκυρα ωριαία δεδομένα.");

    return {
      engine: "THESSALY-HCML FLOOD FORECAST ENGINE",
      version: VERSION,
      generatedAt: new Date(now).toISOString(),
      source: "Open-Meteo forecast API",
      sourceTimezone: "UTC",
      horizonHours: HORIZON_HOURS,
      basin: {
        id: basin.id,
        name: basin.name,
        areaKm2: basin.areaKm2,
        calibration: basin.calibration
      },
      status: "EXPERIMENTAL_RAINFALL_FORCING",
      windows: aggregate(basin, rows, now),
      limitations: [
        "Οι ώρες API ζητούνται σε UTC ώστε να αποφεύγεται μετατόπιση τοπικής ώρας κατά την ανάλυση.",
        "Η βροχόπτωση προέρχεται από ένα σημείο και όχι από χωρικό μέσο όρο λεκάνης.",
        "Οι όγκοι απορροής είναι αθροιστικά σενάρια με προσωρινούς συντελεστές και αρχικές απώλειες, όχι βαθμονομημένες προβλέψεις.",
        "Δεν υπολογίζονται στάθμη, παροχή αιχμής, χρόνος άφιξης ή έκταση κατάκλυσης.",
        "Δεν παράγονται επιχειρησιακά επίπεδα L0–L4 και δεν υποκαθίστανται επίσημες προειδοποιήσεις ή εντολές."
      ],
      basinCaveat: basin.caveat
    };
  }

  global.ThessalyFloodForecastV05 = {
    version: VERSION,
    basins: BASINS,
    forecast: forecast
  };

  if (global.dispatchEvent && typeof global.CustomEvent === "function") {
    global.dispatchEvent(new global.CustomEvent("thessaly-flood-forecast-v05-ready", {
      detail: { version: VERSION, basins: Object.keys(BASINS) }
    }));
  }
})(window);