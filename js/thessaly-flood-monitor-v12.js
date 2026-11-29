/* THESSALY-HCML v1.2 — local, session-only observation monitor.
 * Manual CSV selection only. No network requests, persistence, alerting or risk classification.
 */
(function(){
"use strict";
const stations=[{"id":"gorgogiri","name":"Gorgogiri","river":"Κεφαλοπόταμος","category":"water_level_and_quality"},{"id":"flamouli","name":"Flamouli","river":"Ληθαίος","category":"water_level"},{"id":"lithaios","name":"Lithaios","river":"Ληθαίος","category":"water_level"},{"id":"raxa-meteo","name":"Raxa Meteo","river":"Ληθαίος","category":"meteorological"},{"id":"theopetra","name":"Theopetra","river":"Ληθαίος","category":"water_level"},{"id":"dialexto","name":"Dialexto","river":"Πηνειός","category":"water_level"},{"id":"enipeas","name":"Enipeas","river":"Πηνειός","category":"water_level"},{"id":"farsaliotis","name":"Farsaliotis","river":"Πηνειός","category":"water_level"},{"id":"kalentzis-biol","name":"Kalentzis_biol","river":"Πηνειός","category":"water_level"},{"id":"karla-lake","name":"Karla Lake","river":"Πηνειός","category":"water_level_and_quality"},{"id":"koutsochero","name":"Koutsochero","river":"Πηνειός","category":"water_level"},{"id":"nomi","name":"Nomi","river":"Πηνειός","category":"water_level_and_quality"},{"id":"parapotamos","name":"Parapotamos","river":"Πηνειός","category":"water_level"},{"id":"pineios-diver","name":"Pineios_diver","river":"Πηνειός","category":"water_level"},{"id":"tafros-karlas","name":"Tafros_karlas","river":"Πηνειός","category":"water_level"},{"id":"tempi","name":"Tempi","river":"Πηνειός","category":"water_level_and_quality"},{"id":"vasili","name":"Vasili","river":"Πηνειός","category":"water_level"}];
function init(){
 const root=document.getElementById("thessalyFloodMonitor");if(!root)return;
 const $=id=>root.querySelector("#"+id);
 const select=$("floodMonitorStation"),file=$("floodMonitorFile"),add=$("floodMonitorAdd"),clear=$("floodMonitorClear"),status=$("floodMonitorStatus"),cards=$("floodMonitorCards");
 if(!select||!file||!add||!clear||!status||!cards)return;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 stations.forEach(s=>{const o=document.createElement("option");o.value=s.id;o.textContent=s.name+" — "+s.river;select.appendChild(o);});
 const session=new Map();
 function render(){
  const values=Array.from(session.values()),recent=values.filter(x=>x.freshness==="RECENT").length;
  $("floodMonitorCount").textContent=String(values.length);
  $("floodMonitorRecent").textContent=String(recent);
  $("floodMonitorStale").textContent=String(values.length-recent);
  cards.innerHTML=values.map(x=>'<article class="mini-kpi" style="padding:12px"><b>'+esc(x.station.name)+'</b><div class="live-sub">'+esc(x.station.river)+' · '+esc(x.station.category)+'</div><div style="margin-top:8px"><b>'+esc(x.lastValue)+'</b> <span class="live-sub">μονάδες αρχικού CSV</span></div><div class="live-sub">Τελευταία εγγραφή: '+esc(x.latestTimestamp)+'</div><div class="live-sub">Ηλικία: '+esc(x.ageMinutes)+' λεπτά · '+(x.freshness==="RECENT"?"Πρόσφατη":x.freshness==="FUTURE_TIMESTAMP"?"Μελλοντική χρονοσήμανση":"Παλιά")+'</div><div class="live-sub">Τάση αρχείου: '+esc(x.trend)+'</div><div class="live-sub">Έγκυρες εγγραφές: '+esc(x.validCount)+' / '+esc(x.recordCount)+' · Ζητήματα ποιότητας: '+esc(x.issues)+'</div></article>').join("");
 }
 add.addEventListener("click",async()=>{
  const station=stations.find(s=>s.id===select.value),chosen=file.files&&file.files[0];
  if(!station||!chosen){status.textContent="Επίλεξε σταθμό και αρχείο CSV.";return;}
  if(chosen.size>10*1024*1024){status.textContent="Το αρχείο πρέπει να είναι έως 10 MB.";return;}
  if(!window.ThessalyStationQA){status.textContent="Δεν φορτώθηκε το module ελέγχου CSV.";return;}
  add.disabled=true;status.textContent="Τοπική ανάλυση αρχείου…";
  try{
   const csv=await chosen.text(),qa=window.ThessalyStationQA.analyseCSV(csv),series=window.ThessalyStationQA.buildSeries(csv);
   if(!series.points.length)throw new Error("Δεν βρέθηκαν εγγραφές με έγκυρη ημερομηνία και αριθμητική τιμή.");
   const last=series.points[series.points.length-1],age=Math.round((Date.now()-last.timestamp)/60000);
   const freshness=age<0?"FUTURE_TIMESTAMP":age<=90?"RECENT":"STALE";
   session.set(station.id,{station,lastValue:last.value,latestTimestamp:new Date(last.timestamp).toLocaleString("el-GR"),ageMinutes:age,freshness,trend:series.trend.trend,validCount:qa.validCount,recordCount:qa.recordCount,issues:qa.issues.length});
   render();status.textContent="Η ανάλυση ολοκληρώθηκε τοπικά. Τα δεδομένα ισχύουν μόνο για την τρέχουσα συνεδρία και δεν αποθηκεύτηκαν.";
  }catch(e){status.textContent="Αδυναμία ανάλυσης: "+(e&&e.message?e.message:"Άγνωστο σφάλμα");}
  finally{add.disabled=false;}
 });
 clear.addEventListener("click",()=>{session.clear();render();status.textContent="Τα δεδομένα της τρέχουσας συνεδρίας καθαρίστηκαν.";file.value="";});
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
