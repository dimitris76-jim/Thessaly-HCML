/* THESSALY-HCML v1.4 — Offline station data quality gate.
 * Processes only files explicitly selected by the user after authorised HCMR download.
 * No scraping, polling, credentials, API calls or automatic alerts.
 */
(function(global){
  "use strict";
  const VERSION="0.9.0";
  const REQUIRED=["timestamp","value"];
  function normalizeHeader(s){
    return String(s||"").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
  }
  function parseCSV(text){
    const rows=[]; let row=[], cell="", quoted=false;
    const input=String(text||"").replace(/^\uFEFF/,"");
    for(let i=0;i<input.length;i++){
      const c=input[i], n=input[i+1];
      if(quoted){
        if(c==='"'&&n==='"'){cell+='"';i++;}
        else if(c==='"') quoted=false;
        else cell+=c;
      }else if(c==='"') quoted=true;
      else if(c===","){row.push(cell);cell="";}
      else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
      else if(c!=="\r") cell+=c;
    }
    if(quoted) throw new Error("Μη κλειστό εισαγωγικό σε CSV.");
    if(cell.length||row.length){row.push(cell);rows.push(row);}
    if(rows.length<2) throw new Error("Το CSV δεν περιέχει γραμμές δεδομένων.");
    const headers=rows.shift().map(normalizeHeader);
    const timestampIndex=headers.findIndex(h=>["timestamp","datetime","date_time","date","time","ημερομηνια","ημερομηνια_ωρα"].includes(h));
    const valueIndex=headers.findIndex(h=>["value","level","stage","water_level","value_m","τιμη","σταθμη"].includes(h));
    if(timestampIndex<0||valueIndex<0) throw new Error("Απαιτούνται στήλες ημερομηνίας/ώρας και τιμής. Ελέγξτε τις επικεφαλίδες του CSV.");
    return rows.filter(r=>r.some(v=>String(v||"").trim())).map((r,index)=>({
      sourceRow:index+2,
      timestampRaw:String(r[timestampIndex]||"").trim(),
      valueRaw:String(r[valueIndex]||"").trim().replace(",",".")
    }));
  }
  function analyseCSV(text,options){
    const opts=options||{}, now=Number.isFinite(opts.now)?opts.now:Date.now();
    const rows=parseCSV(text), valid=[], issues=[];
    rows.forEach(r=>{
      const t=Date.parse(r.timestampRaw);
      const v=Number(r.valueRaw);
      if(!Number.isFinite(t)){issues.push({row:r.sourceRow,type:"INVALID_TIMESTAMP"});return;}
      if(!r.valueRaw||!Number.isFinite(v)){issues.push({row:r.sourceRow,type:"INVALID_VALUE"});return;}
      valid.push({timestamp:t,value:v,sourceRow:r.sourceRow});
    });
    valid.sort((a,b)=>a.timestamp-b.timestamp);
    let duplicates=0, gaps=0, spikes=0;
    for(let i=1;i<valid.length;i++){
      const dt=valid[i].timestamp-valid[i-1].timestamp;
      if(dt===0){duplicates++;issues.push({row:valid[i].sourceRow,type:"DUPLICATE_TIMESTAMP"});}
      else if(dt>90*60*1000){gaps++;issues.push({row:valid[i].sourceRow,type:"TIME_GAP_OVER_90_MIN"});}
      const delta=Math.abs(valid[i].value-valid[i-1].value);
      if(Number.isFinite(opts.spikeDelta)&&delta>opts.spikeDelta){
        spikes++;issues.push({row:valid[i].sourceRow,type:"LARGE_STEP_REVIEW_REQUIRED",delta:Number(delta.toFixed(3))});
      }
    }
    const last=valid.length?valid[valid.length-1].timestamp:null;
    const ageMinutes=last===null?null:Math.round((now-last)/60000);
    return {
      version:VERSION,recordCount:rows.length,validCount:valid.length,invalidCount:rows.length-valid.length,
      duplicateTimestamps:duplicates,gapsOver90Minutes:gaps,largeSteps:spikes,
      latestTimestamp:last===null?null:new Date(last).toISOString(),
      ageMinutes,
      freshness:ageMinutes===null?"NO_VALID_DATA":ageMinutes<0?"FUTURE_TIMESTAMP":ageMinutes<=90?"RECENT":"STALE",
      issues,
      status:"QUALITY_SCREENING_ONLY_NOT_OPERATIONAL",
      limitations:["Απαιτείται χειροκίνητη εξαγωγή αρχείου με δικαιώματα χρήσης από τον φορέα δεδομένων.","Δεν ελέγχονται μονάδες, υψομετρικό datum, βαθμονόμηση αισθητήρα ή φυσική ορθότητα.","Τα μεγάλα βήματα είναι ενδείξεις προς διερεύνηση, όχι αυτόματες απορρίψεις.","Δεν υπολογίζονται επίπεδα συναγερμού, πρόγνωση πλημμύρας ή επιχειρησιακές εντολές."]
    };
  }

  function analyseTrend(records){
    const points=(records||[]).filter(p=>Number.isFinite(p.timestamp)&&Number.isFinite(p.value)).slice().sort((a,b)=>a.timestamp-b.timestamp);
    if(points.length<2) return {count:points.length,change:null,ratePerHour:null,trend:"INSUFFICIENT_DATA",min:null,max:null};
    const first=points[0],last=points[points.length-1],hours=(last.timestamp-first.timestamp)/3600000;
    const change=last.value-first.value,ratePerHour=hours>0?change/hours:null,values=points.map(p=>p.value);
    return {count:points.length,first:new Date(first.timestamp).toISOString(),last:new Date(last.timestamp).toISOString(),
      change:Number(change.toFixed(4)),ratePerHour:ratePerHour===null?null:Number(ratePerHour.toFixed(4)),
      trend:ratePerHour===null?"INSUFFICIENT_TIME":ratePerHour>1e-9?"RISING":ratePerHour< -1e-9?"FALLING":"STABLE",
      min:Math.min.apply(null,values),max:Math.max.apply(null,values),durationHours:Number(hours.toFixed(2))};
  }
  function buildSeries(csvText){
    const rows=parseCSV(csvText),points=[],issues=[];
    rows.forEach(r=>{const timestamp=Date.parse(r.timestampRaw),value=Number(r.valueRaw);
      if(!Number.isFinite(timestamp)||!r.valueRaw||!Number.isFinite(value)){issues.push({row:r.sourceRow,type:"INVALID_RECORD"});return;}
      points.push({timestamp,value,sourceRow:r.sourceRow});
    });
    points.sort((a,b)=>a.timestamp-b.timestamp);
    return {points,issues,trend:analyseTrend(points)};
  }

  function compareRainfallLevel(rainCsv,levelCsv){
    const rainSeries=buildSeries(rainCsv), levelSeries=buildSeries(levelCsv);
    const countByTimestamp=points=>{
      const counts=new Map();
      points.forEach(p=>counts.set(p.timestamp,(counts.get(p.timestamp)||0)+1));
      return counts;
    };
    const rainCounts=countByTimestamp(rainSeries.points);
    const levelCounts=countByTimestamp(levelSeries.points);
    const rainDuplicates=[...rainCounts.values()].filter(n=>n>1).length;
    const levelDuplicates=[...levelCounts.values()].filter(n=>n>1).length;
    const rainUnique=rainSeries.points.filter(p=>rainCounts.get(p.timestamp)===1);
    const levelUnique=levelSeries.points.filter(p=>levelCounts.get(p.timestamp)===1);
    const levelByTime=new Map(levelUnique.map(p=>[p.timestamp,p.value]));
    const pairs=rainUnique.filter(p=>levelByTime.has(p.timestamp))
      .map(p=>({timestamp:p.timestamp,rainfall:p.value,level:levelByTime.get(p.timestamp)}));
    const diagnostics={
      rainRecordCount:rainSeries.points.length,
      levelRecordCount:levelSeries.points.length,
      rainDuplicateTimestampGroups:rainDuplicates,
      levelDuplicateTimestampGroups:levelDuplicates,
      matchedUniqueTimestamps:pairs.length,
      matchingRate:rainUnique.length?Number((pairs.length/rainUnique.length).toFixed(4)):null,
      duplicatePolicy:"EXCLUDE_AMBIGUOUS_TIMESTAMPS"
    };
    if(pairs.length<5) return {count:pairs.length,correlation:null,status:"INSUFFICIENT_MATCHED_TIMESTAMPS",diagnostics,pairs};
    const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
    const x=pairs.map(p=>p.rainfall),y=pairs.map(p=>p.level),mx=mean(x),my=mean(y);
    const numerator=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0);
    const dx=Math.sqrt(x.reduce((s,v)=>s+(v-mx)*(v-mx),0));
    const dy=Math.sqrt(y.reduce((s,v)=>s+(v-my)*(v-my),0));
    const correlation=dx===0||dy===0?null:numerator/(dx*dy);
    return {count:pairs.length,correlation:correlation===null?null:Number(correlation.toFixed(4)),
      status:correlation===null?"NO_VARIATION":"DESCRIPTIVE_ZERO_LAG_CORRELATION",diagnostics,pairs};
  }
  global.ThessalyStationQA={version:VERSION,parseCSV,analyseCSV,analyseTrend,buildSeries,compareRainfallLevel};
})(window);