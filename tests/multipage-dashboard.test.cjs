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
  assert.match(html, /--cat-ops:\s*#94a3b8/);
  assert.match(html, /section\.card\[data-cat="ops"\]/);
  assert.match(html, /qn-group\[data-cat="ops"\] \.qn-label/);
});


test("flood page explains the difference between observations, model estimates and scenarios", () => {
  assert.match(html, /id="floodDataProvenance" data-cat="flood"/);
  assert.match(html, /ΠΡΑΓΜΑΤΙΚΕΣ ΠΑΡΑΤΗΡΗΣΕΙΣ/);
  assert.match(html, /ΜΟΝΤΕΛΑ \/ ΠΡΟΓΝΩΣΕΙΣ/);
  assert.match(html, /ΧΕΙΡΟΚΙΝΗΤΕΣ ΠΑΡΑΤΗΡΗΣΕΙΣ/);
  assert.match(html, /Η ώρα ανάκτησης από το dashboard δεν είναι κατ’ ανάγκη η ώρα της μέτρησης/);
});

test("Open-Meteo rainfall points are clearly model estimates on the flood page", () => {
  assert.match(html, /id="rainGaugesSection" data-cat="flood"/);
  assert.doesNotMatch(html, /id="rainGaugesSection" data-cat="weather"/);
  assert.match(html, /OPEN-METEO · 17 ΣΗΜΕΙΑ ΑΝΑΦΟΡΑΣ/);
  assert.match(html, /Μέγ\. μοντελικός υετός ώρας/);
  assert.match(html, /μοντελικά σημεία αναφοράς/);
  assert.match(html, /if\(rateSub\) rateSub\.textContent[\s\S]*μοντελικό Open-Meteo/);
  assert.match(html, /if\(opsStatus\)\{opsStatus\.textContent='ΕΚΤΙΜΗΣΗ — όχι επιβεβαιωμένη πραγματική βροχή'/);
});

test("meteo.gr observation parser distinguishes no report from unavailable data", () => {
  assert.match(html, /Έλεγχος σελίδας παρατηρήσεων meteo\.gr/);
  assert.match(html, /ΠΑΡΑΤΗΡΗΣΗ — ένδειξη υετού σε/);
  assert.match(html, /ΧΩΡΙΣ ΕΝΔΕΙΞΗ — δεν εμφανίζονται σταθμοί με βροχή/);
  assert.match(html, /Αυτό δεν τεκμηριώνει απουσία βροχής σε όλη τη Θεσσαλία/);
  assert.match(html, /Η κατάσταση είναι μη διαθέσιμη — όχι «δεν βρέχει»/);
});

test("GloFAS tables and warning labels identify model output rather than measurements", () => {
  assert.match(html, /GloFAS \/ ECMWF ποτάμια<\/b><span class="badge badge-manual">ΜΟΝΤΕΛΟ/);
  assert.match(html, /Μοντελική ημερήσια παροχή · όχι μετρημένη στάθμη ή παροχή/);
  assert.match(html, /Ημερήσια παροχή μοντέλου \(m³\/s\)/);
  assert.match(html, /ΙΣΧΥΡΟ ΜΟΝΤΕΛΙΚΟ ΣΗΜΑ GloFAS/);
  assert.match(html, /δεν αποδεικνύει απουσία πλημμυρικού κινδύνου/);
});

test("forecast engine labels Open-Meteo and GloFAS inputs as modelled data", () => {
  assert.match(html, /Αυτόματη ανάκτηση μοντελικών δεδομένων \(GloFAS \+ Open-Meteo\)/);
  assert.match(html, /μοντέλο: υετός προηγούμενων ωρών/);
  assert.match(html, /Open-Meteo 3h:[\s\S]*mm \(μοντέλο\)/);
  assert.match(html, /GloFAS ημερήσια \(μοντέλο\)/);
});

test("HCMR table never substitutes stations from other river basins for Thessaly", () => {
  assert.match(html, /const list = thess;/);
  assert.doesNotMatch(html, /const list = thess\.length \? thess : rows\.slice/);
  assert.match(html, /Δεν εμφανίζονται σταθμοί άλλων περιοχών ως υποκατάστατο/);
});

test("HCMR station table distinguishes fresh from stale measurement timestamps", () => {
  assert.match(html, /const measuredAt = r\.ts \? Date\.parse\(r\.ts\) : NaN/);
  assert.match(html, /const fresh = Number\.isFinite\(measuredAt\) && ageMin >= -5 && ageMin <= 180/);
  assert.match(html, /παλιά\/χωρίς έγκυρο χρόνο · δεν χρησιμοποιείται για Q–h/);
});

test("HCMR observed water level is distinguished from Q-h derived discharge", () => {
  assert.match(html, /Στάθμη \(m\)/);
  assert.match(html, /εκτίμηση από καμπύλη στάθμης–παροχής \(Q–h\), όχι άμεση μέτρηση παροχής/);
  assert.match(html, /στάθμη .* → Q≈[\s\S]*εκτίμηση από Q–h καμπύλη/);
});

test("manual CSV observations are explicitly session-only and not automatic telemetry", () => {
  assert.match(html, /χειροκίνητα εισαγόμενων παρατηρήσεων/);
  assert.match(html, /δεν αποτελούν αυτόματη τηλεμετρία/);
});


test("GloFAS refresh clears stale values and reports model coverage/cache", () => {
  assert.match(html, /Never retain previous model values when a new point fetch fails/);
  assert.match(html, /successfulPointCount: count/);
  assert.match(html, /totalPointCount: Object\.keys\(floodPoints\)\.length/);
  assert.match(html, /cacheUsed: cacheUsed/);
  assert.match(html, /Διαθέσιμα σημεία μοντέλου:/);
  assert.match(html, /σημεία από cache:/);
  assert.ok(html.includes('Οι παρατηρήσεις HCMR προβάλλονται αποκλειστικά στην επίσημη πλατφόρμα του ΕΛΚΕΘΕ.'));
});


test("compiles all classic inline JavaScript blocks in the dashboard", () => {
  const vm = require("node:vm");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/.test(match[1]))
    .filter(match => !/\btype\s*=\s*["'](?:application\/json|application\/ld\+json|module)["']/i.test(match[1]))
    .map(match => match[2].trim())
    .filter(Boolean);
  assert.ok(scripts.length > 0, "no inline classic JavaScript blocks found");
  scripts.forEach((source, index) => {
    assert.doesNotThrow(() => new vm.Script(source, { filename: "dashboard-inline-" + index + ".js" }));
  });
});


test("HCMR automatic stage import is disabled while Q-h estimates remain age-gated", () => {
  assert.match(html, /function applyHcmrToStageAlerts\(rows\)\{[\s\S]*?not automatically imported into stage alerts/);
  assert.match(html, /const measuredAt = h\.ts \? Date\.parse\(h\.ts\) : NaN/);
  assert.match(html, /ageMs > 180\*60\*1000/);
  assert.match(html, /Δεν γίνεται αυτόματη συμπλήρωση ειδοποιήσεων ή υπολογισμών Q–h από HCMR/);
});

test("HCMR data is labelled as-is and requires independent verification", () => {
  assert.match(html, /Τα δεδομένα στην επίσημη πηγή παρέχονται «ως έχουν»/);
  assert.match(html, /δεν έχουν ανεξάρτητο ποιοτικό έλεγχο από το HCML/);
  assert.match(html, /ανεξάρτητη επιβεβαίωση πριν από αποφάσεις ασφάλειας/);
});

test("flood indicator engine excludes stale or un-timestamped HCMR observations", () => {
  assert.match(html, /const measuredAt = h\.ts \? Date\.parse\(h\.ts\) : NaN/);
  assert.match(html, /ageMs > 180\*60\*1000\) return/);
});

test("GloFAS model signals are displayed separately and cannot escalate observation levels", () => {
  assert.match(html, /source: 'GloFAS · ΜΟΝΤΕΛΟ'/);
  assert.match(html, /level: 0, modelBand: modelBand/);
  assert.match(html, /const isModel = it\.source === 'GloFAS · ΜΟΝΤΕΛΟ'/);
});

test("HCMR stage readings are manual-only and legacy automatic imports are cleared", () => {
  assert.ok(html.includes("saved.stations = saved.stations.map(function(st){"));
  assert.ok(html.includes("reading:null, readingTs:null, autoHcmr:false"));
  assert.ok(!html.includes("if(s.autoHcmr)"));
  assert.ok(html.includes("HCMR observations are not automatically imported into stage alerts."));
});

test("saving stage alert thresholds cannot preserve automatic HCMR provenance", () => {
  assert.ok(!html.includes("keepAutoHcmr"));
  assert.ok(html.includes("autoHcmr: false"));
  assert.ok(html.includes('data-auto-hcmr="0"'));
  assert.ok(html.includes("' · τοπική / χειροκίνητη'"));
});

test("HCMR automated Grafana/API ingestion is disabled pending source authorization clarification", () => {
  assert.ok(html.includes("async function fetchHcmrGrafanaTable(){\n  throw new Error('Η αυτόματη ανάκτηση Grafana είναι απενεργοποιημένη"));
  assert.ok(html.includes("function getPpRssProxyBase(){"));
  assert.ok(html.includes("localStorage.getItem('hcmrProxyUrl')"));
  assert.ok(html.includes("typeof getPpRssProxyBase==='function' ? getPpRssProxyBase() : ''"));
  assert.ok(!html.includes("localStorage.removeItem('hcmrProxyUrl')"));
  assert.ok(html.includes("function setHcmrAutoRefresh(on){"));
  assert.doesNotMatch(html, /grafana\.ath\.hcmr\.gr\/api\/public\/dashboards/);
  assert.doesNotMatch(html, /hcmr-proxy\.tsaknaki8\.workers\.dev/);
  assert.doesNotMatch(html, /id="hcmrWlChangeFrame"/);
  assert.doesNotMatch(html, /id="hcmlLiveStationFrame"/);
  assert.doesNotMatch(html, /id="hcmrFrame"/);
  assert.ok(!html.includes('ρυθμισμένου Worker/proxy'));
  assert.match(html, /ΕΞΩΤΕΡΙΚΗ ΠΗΓΗ/);
  assert.ok(html.includes('ΑΠΕΝΕΡΓΟΠΟΙΗΜΕΝΗ</span> Δεν εκτελούνται αιτήματα Grafana/API ή proxy'));
  assert.match(html, /ΑΝΕΝΕΡΓΗ.*Δεν αποθηκεύονται μετρήσεις HCMR/);
  assert.ok(html.includes('https://grafana.ath.hcmr.gr/d/XUhqfszIk'));
  assert.match(html, /Άνοιγμα επίσημης πηγής ΕΛΚΕΘΕ/);
});

test("HCMR automatic readings and cache are cleared and cannot populate stage alerts", () => {
  assert.ok(html.includes("function applyHcmrToStageAlerts(rows){"));
  assert.ok(html.includes("HCMR observations are not automatically imported into stage alerts."));
  assert.ok(html.includes("localStorage.removeItem(window.HCMR_CACHE_KEY)"));
  assert.ok(html.includes("reading:null, readingTs:null, autoHcmr:false"));
  assert.ok(html.includes("autoHcmr: false"));
  assert.ok(!html.includes('if(s.autoHcmr)'));
  assert.ok(html.includes('data-auto-hcmr="0"'));
  assert.match(html, /Δεν γίνεται αυτόματη συμπλήρωση ειδοποιήσεων ή υπολογισμών Q–h από HCMR/);
});


test("HCMR station selector updates the official external link without embedding station data", () => {
  assert.match(html, /id="hcmlLiveStationSelect" class="hc-live-select" onchange="document\.getElementById\('hcmlLiveStationOpen'\)\.href=this\.value"/);
  assert.match(html, /id="hcmlLiveStationOpen" href="https:\/\/hydro-stations\.hcmr\.gr\/station\/nomh\/realtime\//);
  assert.doesNotMatch(html, /Η ζωντανή προβολή του Nomi εμφανίζεται παραπάνω/);
  assert.doesNotMatch(html, /Η προβολή φορτώνει την επίσημη σελίδα του επιλεγμένου σταθμού/);
});


test("HCMR Floods section has no misleading live-data or embedded Grafana placeholder", () => {
  assert.ok(html.includes('Δεν γίνεται αυτόματη ανάκτηση. Άνοιξε την επίσημη πλατφόρμα ΕΛΚΕΘΕ'));
  assert.ok(html.includes('Το HCML δεν πραγματοποιεί αυτόματη λήψη, αποθήκευση ή αναδημοσίευση'));
  assert.ok(!html.includes('Φόρτωση πραγματικών μετρήσεων…'));
  assert.ok(!html.includes('Οι αριθμοί στον πίνακα πάνω προέρχονται από το δημόσιο Grafana panel'));
});
