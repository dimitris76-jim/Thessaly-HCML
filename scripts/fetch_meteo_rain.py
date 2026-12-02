#!/usr/bin/env python3
"""Fetch and parse meteo.gr's live rain observations for the static dashboard.

The browser reads the generated JSON from the same GitHub Pages origin, avoiding
third-party CORS proxies. No model or forecast data is used as a fallback.
"""
import json
import re
import sys
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

SOURCE = "https://www.meteo.gr/israiningnow.cfm"
OUTPUT = Path("data/meteo-rain.json")
STATIONS = [
    "ΠΕΡΤΟΥΛΙ", "ΤΡΙΓΓΙΑ ΤΡΙΚΑΛΩΝ", "ΤΡΙΓΓΙΑ", "ΤΡΙΚΑΛΑ", "ΤΡΙΚΑΛΩΝ",
    "ΚΑΛΑΜΠΑΚΑ", "ΛΑΡΙΣΑ", "ΚΑΡΔΙΤΣΑ", "ΒΟΛΟΣ", "ΕΛΑΣΣΟΝΑ", "ΦΑΡΣΑΛΑ",
    "ΑΛΜΥΡΟΣ", "ΜΟΥΖΑΚΙ", "ΣΟΦΑΔΕΣ", "ΤΥΡΝΑΒΟΣ", "ΑΓΙΑ", "ΠΗΛΙΟ",
    "ΣΚΙΑΘΟΣ", "ΣΚΟΠΕΛΟΣ", "ΑΛΟΝΝΗΣΟΣ", "ΛΙΜΝΗ ΠΛΑΣΤΗΡΑ",
    "ΝΕΟΧΩΡΙ ΤΡΙΚΑΛΩΝ", "ΠΑΛΑΜΑΣ", "ΜΑΚΡΙΝΙΤΣΑ",
]
RATE_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*MM\s*/\s*H(?:R)?", re.I)
NO_RAIN_RE = re.compile(r"ΔΕΝ\s+ΥΠΑΡΧΟΥΝ\s+ΚΑΤΑΓΡΑΦΕΣ\s+ΣΤΑΘΜΩΝ\s+ΠΟΥ\s+ΔΕΙΧΝΟΥΝ\s+ΒΡΟΧΗ", re.I)

def norm(value):
    import unicodedata
    value = unicodedata.normalize("NFD", value or "")
    value = "".join(ch for ch in value if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", value).upper().strip()

class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.rows = []
        self.capture = []
        self.depth = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        cls = (attrs.get("class") or "").lower()
        ident = (attrs.get("id") or "").lower()
        if tag in ("tr", "li", "article") or "station" in cls or "station" in ident:
            if self.depth == 0:
                self.capture = []
            self.depth += 1
        if tag in ("br", "p", "div", "tr", "li"):
            self.parts.append("\n")
            if self.depth:
                self.capture.append(" ")
    def handle_endtag(self, tag):
        if self.depth and tag in ("tr", "li", "article", "div"):
            self.depth -= 1
            if self.depth == 0:
                line = " ".join(self.capture)
                if line.strip():
                    self.rows.append(line)
                self.capture = []
        if tag in ("p", "div", "tr", "li"):
            self.parts.append("\n")
    def handle_data(self, data):
        if data.strip():
            self.parts.append(data)
            if self.depth:
                self.capture.append(data)

def write(payload):
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def main():
    now = datetime.now(timezone.utc).isoformat()
    request = Request(SOURCE, headers={"User-Agent": "Mozilla/5.0 (compatible; ThessalyHCML/1.0)", "Accept": "text/html"})
    try:
        with urlopen(request, timeout=20) as response:
            html = response.read().decode(response.headers.get_content_charset() or "utf-8", errors="replace")
        if len(html) < 100:
            raise RuntimeError("Empty or unexpectedly short response")
        parser = PageText()
        parser.feed(html)
        raw_text = "".join(parser.parts)
        full_text = norm(raw_text)
        if not re.search(r"ΤΩΡΑ\s+ΒΡΕΧΕΙ|ISRainingNow|ΕΝΤΑΣΗ\s+ΒΡΟΧΟΠΤΩΣΗΣ|ΡΥΘΜΟΣ\s+ΒΡΟΧΟΠΤΩΣΗΣ", full_text, re.I):
            raise RuntimeError("Response is not a recognized meteo.gr live-rain page")

        hits = {}
        # Keep HTML block boundaries: never parse the whole page as one station row.
        candidates = parser.rows + re.split(r"[\r\n]+", raw_text)
        for row in candidates:
            row_norm = norm(row)
            if not row_norm:
                continue
            for station in STATIONS:
                station_norm = norm(station)
                if station_norm not in row_norm:
                    continue
                match = RATE_RE.search(row_norm)
                # A station row must carry a numeric rain rate. Do not infer rain
                # from nearby page text or from a forecast.
                if not match:
                    continue
                rate = float(match.group(1).replace(",", "."))
                if rate <= 0:
                    continue
                hits[station] = {"station": station, "rate": rate}

        if hits:
            stations = sorted(hits.values(), key=lambda item: item["rate"], reverse=True)
            payload = {"status": "rain", "stations": stations, "fetchedAt": now, "source": SOURCE, "message": "Πραγματικές καταγραφές σταθμών meteo.gr"}
        elif NO_RAIN_RE.search(full_text):
            payload = {"status": "dry", "stations": [], "fetchedAt": now, "source": SOURCE, "message": "Το meteo.gr δεν εμφανίζει σταθμούς με καταγεγραμμένη βροχή"}
        else:
            payload = {"status": "unavailable", "stations": [], "fetchedAt": now, "source": SOURCE, "message": "Η σελίδα meteo.gr φορτώθηκε, αλλά δεν αναγνωρίστηκαν εγγραφές σταθμών"}
        write(payload)
        print(json.dumps(payload, ensure_ascii=False))
    except Exception as exc:
        payload = {"status": "unavailable", "stations": [], "fetchedAt": now, "source": SOURCE, "message": "Αποτυχία ανάκτησης meteo.gr", "error": str(exc)}
        write(payload)
        print(json.dumps(payload, ensure_ascii=False))
        # A failed source fetch is a valid unavailable state, not a workflow crash.
if __name__ == "__main__":
    main()
