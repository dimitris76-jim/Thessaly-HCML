(function(){
"use strict";
function init(){
 const root=document.getElementById("hcmlVisualDashboard");
 if(!root||root.dataset.ready)return;root.dataset.ready="1";
 const stations=[
  {name:"Gorgogiri",river:"Κεφαλοπόταμος",url:"https://hydro-stations.hcmr.gr/station/gorgogyrh-trikalon/realtime/"},
  {name:"Flamouli",river:"Ληθαίος",url:"https://hydro-stations.hcmr.gr/station/flamouli/realtime/"},
  {name:"Lithaios",river:"Ληθαίος",url:"https://hydro-stations.hcmr.gr/station/lithaios/realtime/"},
  {name:"Raxa Meteo",river:"Ληθαίος · Μετεωρολογικός",url:"https://hydro-stations.hcmr.gr/"},
  {name:"Theopetra",river:"Ληθαίος",url:"https://hydro-stations.hcmr.gr/station/theopetra/realtime/"},
  {name:"Dialexto",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/dialexto/realtime/"},
  {name:"Enipeas",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/enipeas/realtime/"},
  {name:"Farsaliotis",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/farsal/realtime/"},
  {name:"Kalentzis_biol",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/kalentzisbiol/realtime/"},
  {name:"Karla Lake",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/karla-lake/realtime/"},
  {name:"Koutsochero",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/koutsochero/realtime/"},
  {name:"Nomi",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/nomh/realtime/"},
  {name:"Parapotamos",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/parapotamos/realtime/"},
  {name:"Pineios_diver",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/pineios-diver/realtime/"},
  {name:"Tafros_karlas",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/tafroskar/realtime/"},
  {name:"Tempi",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/temph/realtime/"},
  {name:"Vasili",river:"Πηνειός",url:"https://hydro-stations.hcmr.gr/station/vasili/realtime/"}
 ];
 const list=root.querySelector("#hcVisualStations"),tabs=[...root.querySelectorAll(".hc-tab")];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(filter){
  const rows=filter==="all"?stations:stations.filter(s=>filter==="pineios"?s.river==="Πηνειός":filter==="lithaios"?s.river.startsWith("Ληθαίος"):s.river==="Κεφαλοπόταμος");
  list.innerHTML=rows.map(s=>'<article class="hc-station"><div><b>'+esc(s.name)+'</b><small>'+esc(s.river)+'</small></div><a class="hc-link" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">Real time ↗</a></article>').join("");
  root.querySelector("#hcVisualStationCount").textContent=rows.length+" σταθμοί";
 }
 tabs.forEach(t=>t.addEventListener("click",()=>{tabs.forEach(x=>x.setAttribute("aria-pressed",String(x===t)));render(t.dataset.filter)}));
 render("all");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();