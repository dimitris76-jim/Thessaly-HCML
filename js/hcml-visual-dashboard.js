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
 render("all");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();