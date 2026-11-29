# HCMR Thessaly station network — v0.6

## Purpose
Create a traceable station directory for the THESSALY-HCML dashboard, prioritising verified HCMR water-monitoring stations in Thessaly.

## Verified station groups
The HCMR catalogue lists stations in Thessaly under:
- Pineios: Dialexto, Enipeas, Farsaliotis, Kalentzis_biol, Karla Lake, Koutsochero, Nomi, Parapotamos, Pineios_diver, Tafros_karlas, Tempi, Vasili.
- Kefalopotamos: Gorgogiri.
- Lithaios: Flamouli, Lithaios, Theopetra; Raxa Meteo is listed as meteorological.

The station catalogue distinguishes water-level stations, water-level/quality stations and meteorological stations. The attached JSON records that classification and the verified direct real-time links available at retrieval time.

## Important basin disambiguation
The HCMR catalogue places Pamisos Up, Pamisos_ekv and Pamisos_mavr under Peloponnese > Pamisos. These are NOT stations on the Thessalian Pamisos near Mouzaki. They are explicitly excluded from the Thessaly station network. The Thessalian Pamisos model must use independently verified local observations or another documented source.

## Forecast model status
HCMR provides an experimental 72-hour WRF-Hydro flood-risk pilot for the Pineios. This is an external research forecast and must be treated as an independent cross-check, not as an API feed or as ground truth.

## Data quality, licence and attribution
HCMR states that its monitoring data are not quality-controlled and are used at the user's responsibility. The stated licence is Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0). Before redistributing measured values inside this dashboard, preserve attribution and check that the planned use remains within the non-commercial licence. No live measurements are copied into this repository in v0.6; this release supplies links only.

Suggested attribution:
> Hellenic Centre for Marine Research (HCMR), Institute of Marine Biological Resources and Inland Waters (IMBRIW), water data from the automatic inland water monitoring network, https://hydro-stations.hcmr.gr/

## Metadata limitations
Coordinates are not populated for all stations. The JSON includes published coordinates only for Nomi and Tempi from a peer-reviewed study, and marks them for verification against current station metadata. Do not infer missing coordinates from station names or map screenshots.

## Next validation gates
1. Confirm station metadata, coordinates, sensor datum and measurement units with HCMR.
2. Obtain and document an approved machine-readable data endpoint or download workflow.
3. Build a quality-control layer: timestamp freshness, missing values, spikes, sensor outages and datum checks.
4. Only then derive station-specific trends, thresholds or model evaluation metrics.
5. Calibrate/validate hydrological forecasts against observed hydrographs; never equate a rainfall scenario with a river-stage forecast.

## Sources
- HCMR station catalogue: https://hydro-stations.hcmr.gr/κατάλογος-σταθμών/
- HCMR about/data policy: https://hydro-stations.hcmr.gr/σχετικά/
- HCMR experimental Pineios WRF-Hydro pilot: https://hydro-stations.hcmr.gr/wrf/?basin=PINIOS
- Kourgialas et al. (2021), *Assessment of Automatically Monitored Water Levels and Water Quality Indicators in Rivers with Different Hydromorphological Conditions and Pollution Levels in Greece*, Table 1: https://www.mdpi.com/2306-5338/8/2/86


## Dashboard integration in v0.6

The HCMR directory is rendered inside the existing HCMR section of the dashboard, grouped by the catalogue's catchments: Pineios, Lithaios and Kefalopotamos. Each station links to its HCMR real-time page; daily links are shown only where the catalogue provides them. The Raxa Meteo entry is identified as meteorological and points users to the general catalogue because a direct URL was not verified.

The dashboard fetches only its own static JSON directory file. It does not fetch HCMR measurement data. If the local JSON cannot load, the panel falls back to the official HCMR station catalogue.

The catalogue currently lists 17 Thessaly entries in this directory snapshot: 16 water-monitoring entries and one meteorological entry. This is a catalogue snapshot, not a guarantee that every sensor is currently online or returning valid measurements.


## v0.7 — offline CSV quality screening

The dashboard now includes a browser-local CSV screening tool. The user manually selects a CSV file previously downloaded through the official HCMR download form. The file is read with the browser File API and is not uploaded to the dashboard server.

The first-pass checks report invalid timestamps/values, duplicate timestamps, gaps longer than 90 minutes, large consecutive changes (only when a threshold is explicitly configured), and the age of the latest record. The result is a screening report only; it does not validate units, sensor datum, calibration, hydrological plausibility or operational thresholds.

### HCMR download terms — mandatory

The HCMR data-download terms specify:
- maximum 5 export requests per calendar day;
- maximum generated file size 10 MB;
- generated files remain available for 24 hours;
- no automated, bulk or continuous export requests through bots, scripts or other mechanisms bypassing the interface, limits or safeguards;
- the account is personal and credentials must not be shared;
- data are licensed CC BY-NC 4.0, with clear attribution; commercial use requires prior written permission;
- the data may contain gaps, discontinuities, extreme/erroneous values, calibration deviations, timestamp shifts or transmission/processing errors;
- data must not be used without independent confirmation for human/infrastructure safety, flood warnings or other critical operational decisions.

The dashboard therefore does not poll, scrape, automate downloads, use account credentials, or automatically generate alerts from HCMR records. The user must download data manually in accordance with the current official terms and select a local file for screening.

Official terms:
https://hydro-stations.hcmr.gr/όροι-χρήσης-και-λήψης-δεδομένων/

Official download page:
https://hydro-stations.hcmr.gr/λήψη-δεδομένων/

Contact for clarification / commercial permission:
elias@hcmr.gr

### Release status
v0.7 is a development-branch feature pending review. Automated tests cover parser and screening behavior only; they do not establish hydrological accuracy or fitness for operational use.


## v0.8 — observed hydrograph and trend analysis

The local CSV tool now also builds a chronological series from valid timestamp/value rows and displays a simple hydrograph. It reports the first-to-last observed change, the average rate of change per hour in the original file's units, minimum and maximum values, and the observation period. The direction is classified as rising, falling, stable, or insufficient data.

### Interpretation safeguards
- The dashboard does not assume that the source values are centimetres or metres. Rate is therefore displayed as "file units per hour" until the CSV metadata and station-specific measurement units are confirmed.
- This is a descriptive calculation over the selected historical observations, not a forecast or extrapolation.
- No alert thresholds, flood levels, discharge conversion, rating curves, or operational categories are inferred.
- Data quality flags remain screening indicators and require expert review.
- The CSV is still selected manually and processed locally; no automated HCMR download or polling is introduced.

### Release status
v0.8 is on the development branch and awaits CI completion and browser review. The feature remains a decision-support prototype, not an operational warning system.


## v0.9 — paired rainfall / water-level comparison

A local-only comparison panel accepts two manually selected CSV files: one rainfall series and one water-level series. Both files must contain timestamp and value columns. The calculation pairs records only when their timestamps match exactly, and requires at least five matched observations with variation in both series.

The tool reports the number of matched timestamps and the Pearson correlation coefficient at zero time lag. It does not search for an optimal lag, interpolate missing records, aggregate rainfall, convert units, or infer catchment response.

### Interpretation safeguards
- Correlation is descriptive and does not establish causation.
- Rainfall and stage observations may represent different locations, spatial scales, units, sampling intervals, or catchment response times.
- A zero-lag correlation can be misleading where runoff response is delayed.
- The result is not a forecast, flood warning, threshold, or operational recommendation.
- Both files are selected manually and processed in the browser. No automatic HCMR download, polling, scraping, or upload is introduced.
- The CSV timestamp and value format must be checked against the actual exports before interpreting results.

### Release status
v0.9 is a development-branch prototype. Automated tests cover exact timestamp matching and basic correlation edge cases; they do not establish hydrological validity.


## v1.0 — searchable Thessaly station directory

The dashboard now displays a searchable and filterable directory based on the 17 records in `data/hcmr-thessaly-stations-v0.6.json`: 16 water-monitoring entries and one meteorological entry. Users can filter by river (Kefalopotamos, Lithaios, Pineios), station category, or search by station/river name. Each available official real-time or daily page is linked directly.

### Data and mapping safeguards
- The directory reproduces the current checked-in catalogue; it is not a live synchronisation with HCMR.
- It does not retrieve, cache, scrape, or automatically refresh measurement data.
- No coordinates are inferred. The source catalogue has only two literature-derived coordinate pairs, each explicitly marked as needing verification against current station metadata. Therefore this release does not plot a full station map.
- Catalogue entries without a real-time or daily URL are shown without a fabricated link.
- HCMR's stated data-quality and CC BY-NC 4.0 conditions remain applicable.

### Release status
v1.0 station directory is committed to the development branch. It requires browser review and CI validation before merge to main.


## v1.2 — local station observation monitor

A new dashboard panel allows the user to select a station from the checked-in HCMR catalogue and manually load its authorised CSV export. The file is analysed in the browser using the existing CSV quality and time-series functions. The panel displays the latest recorded value (in the source file's units), timestamp, elapsed minutes, descriptive trend, valid/total row counts, and quality-issue count.

### Session and interpretation safeguards
- Imported observations exist only in an in-memory JavaScript Map for the current page session. They are not written to local storage, cookies, a server, or a remote API.
- The user must manually select each CSV. There is no scraping, polling, automated download, background refresh, or credential use.
- The 90-minute "recent" label describes timestamp age only. It is not a flood threshold, risk level, or assurance that the sensor is functioning correctly.
- Trend is calculated from the selected file's first and last valid observations. It is descriptive, not a forecast.
- Values are shown in the source file's units; the dashboard does not harmonise units, vertical datums, station calibration, or catchment context.
- No alerts, risk categories, flood thresholds, or operational instructions are generated.
- The panel is a local decision-support prototype and requires validation with representative, authorised station exports and browser testing.

### Release status
v1.2 is committed to the development branch. CI and manual browser validation are required before merge to main.


## v1.3 — session report and CSV export

The local Flood Monitor can generate a text report grouped by the catalogue's river field and export the currently loaded station observations as CSV. The report includes the last imported value in source-file units, timestamp, timestamp age, descriptive file trend, valid/total row counts, and quality-issue count.

### Scope and safeguards
- The report reflects only manually imported files in the current browser session.
- The grouping is by the station catalogue's river label; it is not a catchment delineation or hydrological basin model.
- Export contains the currently loaded session summary only; it is not a raw-data archive or official monitoring feed.
- No live data, flood thresholds, risk classes, forecast, alert, or operational recommendation is generated.
- Values retain source-file units; no conversion, datum harmonisation, or station calibration is performed.
