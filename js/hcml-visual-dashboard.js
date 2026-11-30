(function(){
"use strict";
function init(){
 const root=document.getElementById("hcmlVisualDashboard");
 if(!root||root.dataset.ready)return;root.dataset.ready="1";
 const stations=[
  {name:"Gorgogiri",river:"Κεφαλοπόταμος",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/gorgogyrh-trikalon/realtime/"},
  {name:"Flamouli",river:"Ληθαίος",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/flamouli/realtime/"},
  {name:"Lithaios",river:"Ληθαίος",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/lithaios/realtime/"},
  {name:"Raxa Meteo",river:"Μετεωρολογικός",kind:"meteo",url:"https://hydro-stations.hcmr.gr/"},
  {name:"Theopetra",river:"Ληθαίος",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/theopetra/realtime/"},
  {name:"Dialexto",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/dialexto/realtime/"},
  {name:"Enipeas",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/enipeas/realtime/"},
  {name:"Farsaliotis",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/farsal/realtime/"},
  {name:"Kalentzis_biol",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/kalentzisbiol/realtime/"},
  {name:"Karla Lake",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/karla-lake/realtime/"},
  {name:"Koutsochero",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/koutsochero/realtime/"},
  {name:"Nomi",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/nomh/realtime/"},
  {name:"Parapotamos",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/parapotamos/realtime/"},
  {name:"Pineios_diver",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/pineios-diver/realtime/"},
  {name:"Tafros_karlas",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/tafroskar/realtime/"},
  {name:"Tempi",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/temph/realtime/"},
  {name:"Vasili",river:"Πηνειός",kind:"hydro",url:"https://hydro-stations.hcmr.gr/station/vasili/realtime/"}
 ];
 const list=root.querySelector("#hcVisualStations"),tabs=[...root.querySelectorAll(".hc-tab")],search=root.querySelector("#hcVisualSearch");
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(filter){
  const q=(search?.value||"").trim().toLocaleLowerCase("el");
  const rows=stations.filter(s=>{
   const match=filter==="all"||(filter==="pineios"&&s.river==="Πηνειός")||(filter==="lithaios"&&s.river==="Ληθαίος")||(filter==="kefalopotamos"&&s.river==="Κεφαλοπόταμος")||(filter==="meteo"&&s.kind==="meteo");
   return match&&(!q||(s.name+" "+s.river).toLocaleLowerCase("el").includes(q));
  });
  list.innerHTML=rows.length?rows.map(s=>'<article class="hc-station"><div><b>'+esc(s.name)+'</b><small>'+esc(s.river)+(s.kind==="meteo"?" · Μετεωρολογικός σταθμός":" · Υδρολογικός σταθμός")+'</small></div><a class="hc-link" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">Επίσημη σελίδα ↗</a></article>').join(""):'<div class="hc-chart-empty">Δεν βρέθηκαν σταθμοί με αυτά τα κριτήρια.</div>';
  root.querySelector("#hcVisualStationCount").textContent=rows.length+" / "+stations.length+" σταθμοί";
 }
 tabs.forEach(t=>t.addEventListener("click",()=>{tabs.forEach(x=>x.setAttribute("aria-pressed",String(x===t)));render(t.dataset.filter)}));
 search?.addEventListener("input",()=>render(root.querySelector('.hc-tab[aria-pressed="true"]')?.dataset.filter||"all"));

 const liveSelect=root.querySelector("#hcmlLiveStationSelect"),liveFrame=root.querySelector("#hcmlLiveStationFrame"),liveOpen=root.querySelector("#hcmlLiveStationOpen");
 if(liveSelect&&liveFrame&&liveOpen){liveSelect.addEventListener("change",()=>{const url=liveSelect.value;if(!/^https:\/\/hydro-stations\\.hcmr\\.gr\/station\/[a-z0-9-]+\/realtime\/$/i.test(url))return;liveFrame.src=url;liveFrame.title="Επίσημη σελίδα πραγματικού χρόνου σταθμού "+liveSelect.options[liveSelect.selectedIndex].text+" – ΕΛΚΕΘΕ";liveOpen.href=url;});}
 const summary=root.querySelector("#hcVisualObservationSummary"),chart=root.querySelector("#hcVisualChart"),chartStatus=root.querySelector("#hcVisualChartStatus"),importedKpi=root.querySelector("#hcVisualKpiImported");
 function renderObservations(items){
  const data=Array.isArray(items)?items:[];
  importedKpi.textContent=String(data.length);
  if(!data.length){summary.className="hc-chart-empty";summary.textContent="Δεν έχουν εισαχθεί ακόμη μετρήσεις. Επίλεξε σταθμό και CSV από την ενότητα THESSALY FLOOD MONITOR.";chart.classList.remove("is-visible");chart.innerHTML="";chartStatus.textContent="ΑΝΑΜΟΝΗ CSV";return;}
  summary.className="hc-observation-summary";
  summary.innerHTML='<b>Τελευταίες εισαγόμενες παρατηρήσεις</b><table class="hc-observation-table"><thead><tr><th>Σταθμός</th><th>Τελευταία τιμή*</th><th>Χρόνος</th><th>Ηλικία</th><th>Τάση</th></tr></thead><tbody>'+data.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.lastValue)+'</td><td>'+esc(x.latestTimestamp)+'</td><td>'+esc(x.ageMinutes)+' λεπτά</td><td>'+esc(x.trend)+'</td></tr>').join("")+'</tbody></table><div class="hc-section-note">*Μονάδες όπως παρέχονται στο αρχικό CSV. Οι τιμές δεν ενοποιούνται μεταξύ διαφορετικών τύπων αισθητήρων.</div>';
  const all=data.flatMap(x=>(x.points||[]).map(p=>({timestamp:p.timestamp,value:p.value,name:x.name})));
  chart.classList.add("is-visible");
  if(all.length<2){chart.innerHTML='<div class="hc-chart-empty">Χρειάζονται τουλάχιστον δύο έγκυρες εγγραφές για γράφημα.</div>';chartStatus.textContent="ΜΕΤΡΗΣΗ ΕΙΣΗΧΘΗ";return;}
  const min=Math.min(...all.map(x=>x.value)),max=Math.max(...all.map(x=>x.value)),span=(max-min)||1;
  const sorted=all.sort((a,b)=>a.timestamp-b.timestamp),W=760,H=230,L=54,R=18,T=18,B=34;
  const points=sorted.map((p,i)=>{const x=L+i*(W-L-R)/Math.max(1,sorted.length-1),y=T+(max-p.value)/span*(H-T-B);return x.toFixed(1)+","+y.toFixed(1)}).join(" ");
  const grid=[0,1,2,3].map(i=>{const y=T+i*(H-T-B)/3,val=max-i*span/3;return '<line x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'" stroke="#24465c"/><text x="'+(L-8)+'" y="'+(y+4)+'" text-anchor="end" fill="#9bb2c2" font-size="10">'+val.toFixed(2)+'</text>';}).join("");
  chart.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Χρονοσειρά των εισαγόμενων παρατηρήσεων CSV"><title>Εισαγόμενες μετρήσεις CSV</title>'+grid+'<polyline points="'+points+'" fill="none" stroke="#54c7e8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><text x="'+L+'" y="'+(H-8)+'" fill="#9bb2c2" font-size="10">'+new Date(sorted[0].timestamp).toLocaleString("el-GR")+'</text><text x="'+(W-R)+'" y="'+(H-8)+'" text-anchor="end" fill="#9bb2c2" font-size="10">'+new Date(sorted[sorted.length-1].timestamp).toLocaleString("el-GR")+'</text></svg><div class="hc-section-note">Χρονοσειρά αρχείων που εισήχθησαν στη συγκεκριμένη συνεδρία. Αν περιλαμβάνονται διαφορετικοί σταθμοί/μονάδες, οι τιμές απεικονίζονται μαζί μόνο ως οπτική επισκόπηση και όχι ως συγκρίσιμη φυσική κλίμακα.</div>';
  chartStatus.textContent="CSV · "+data.length+" ΣΤΑΘΜΟΙ";
 }
 window.addEventListener("hcml:observations-updated",e=>renderObservations(e.detail?.observations||[]));
 render("all");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();