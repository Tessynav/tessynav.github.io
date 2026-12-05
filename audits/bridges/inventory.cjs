'use strict';
const fs=require('node:fs');
const path=require('node:path');

const [output,base,overlay,mtmdPath]=process.argv.slice(2);
if(!output||!base)throw Error('Usage: node inventory.cjs OUTPUT_JSON BASE_PACK_DIRECTORY [OVERLAY_PACK_DIRECTORY] [MTMD_GEOJSON]');
const sources=[base,overlay].filter(Boolean);
const chosen=new Map();
for(const dir of sources){
  for(const file of fs.readdirSync(dir).filter(n=>/^-?\d+_-?\d+\.json$/.test(n)).sort())chosen.set(file,path.join(dir,file));
}
const rad=Math.PI/180;
function length(a,b){
  const h=Math.sin((b[1]-a[1])*rad/2)**2+
    Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2;
  return 12742017.6*Math.asin(Math.min(1,Math.sqrt(h)));
}
function bearing(a,b){
  const lon=(b[0]-a[0])*rad,lat=a[1]*rad,end=b[1]*rad;
  return (Math.atan2(Math.sin(lon)*Math.cos(end),Math.cos(lat)*Math.sin(end)-Math.sin(lat)*Math.cos(end)*Math.cos(lon))/rad+360)%360;
}

const seen=new Map(),rejected=[];
let tunnels=0,raw=0;
for(const [file,location] of chosen){
  const pack=JSON.parse(fs.readFileSync(location));
  for(const w of pack.b??[]){
    if(w[12]==='t'){tunnels++;continue;}
    if(w[12]!=='b')continue;
    raw++;
    const coordinates=w[8];
    if(!Array.isArray(coordinates)||coordinates.length<4||coordinates.length%2||
      coordinates.some(v=>!Number.isFinite(v))||!Number.isSafeInteger(w[0])){
      rejected.push({pack:file,wayId:w[0]});continue;
    }
    const [wayId,roadClass,direction,width,name,,,,flat,layer,ramp,structure]=w;
    const existing=seen.get(wayId);
    // The development pack wins if a way appears at the overlay boundary.
    if(existing&&(existing.overlay||!overlay||!location.startsWith(overlay+path.sep)))continue;
    const points=[];
    for(let i=0;i<flat.length;i+=2)points.push([flat[i],flat[i+1]]);
    const first=points[0],last=points.at(-1);
    const isRail=roadClass==='rail'||roadClass==='transit';
    const requiresResearch=['Samuel-De Champlain','Jacques-Cartier','Victoria'].some(x=>name?.includes(x));
    seen.set(wayId,{
      id:'osm:way:'+wayId,associatedRoadIds:isRail?[]:[wayId],mappedName:name||null,officialName:null,
      coordinates:{start:first,end:last,bbox:[
        Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),
        Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]},
      lengthMeters:Math.round(points.slice(1).reduce((sum,p,i)=>sum+length(points[i],p),0)*10)/10,
      packedWidthMeters:width||null,orientationDegrees:Math.round(bearing(first,last)*10)/10,
      structuralClass:structure||null,deckCount:null,roadClass,direction:direction||0,
      lanes:isRail?null:w[7]||null,tracks:isRail?w[7]||null:null,ramp:!!ramp,
      elevation:{packedLayer:layer,surveyedMeters:null},renderer:isRail?'V2 drawRem when retained as REM':
        name?.includes('Victoria')?'V2 drawWay and drawTruss':name?.includes('Jacques-Cartier')?'V2 drawWay and drawJC':'V2 drawWay',
      knownDefects:[],sources:['https://www.openstreetmap.org/way/'+wayId],researchPriority:requiresResearch?'major':'pending',
      verification:'pack-record-only',implementation:'existing-v2',tests:[],
      sourcePack:file,overlay:!!overlay&&location.startsWith(overlay+path.sep)
    });
  }
}
const bridges=[...seen.values()].sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
const mtmd=[];
if(mtmdPath){
  const data=JSON.parse(fs.readFileSync(mtmdPath));
  for(const {properties:p,geometry:g} of data.features){
    const [lng,lat]=g?.coordinates??[];
    if(lng< -79.6||lng> -64.2||lat<44.98||lat>49.4||!Number.isFinite(lng)||!Number.isFinite(lat)||
       !/Pont|Viaduc/i.test(p.code_des_t||'')||!/Actif/i.test(p.code_des_s||''))continue;
    mtmd.push({id:'mtmd:'+p.num_dossr,officialName:p.nom_strct||null,location:[lng,lat],
      associatedRoadIds:null,route:p.num_route||null,structuralClass:p.code_des_t,
      dimensionsSourceValues:{length:p.val_longr,width:p.val_largr_,unit:'raw MTMD source values'},
      lanes:p.nbr_voie||null,deckCount:null,elevation:null,
      sources:['https://www.donneesquebec.ca/recherche/dataset/structure'],
      verification:'government inventory point only; not joined to road mesh',
      implementation:'not independently implemented or validated',tests:[]});
  }
  mtmd.sort((a,b)=>a.id.localeCompare(b.id));
}
fs.writeFileSync(output,JSON.stringify({
  scope:{packsScanned:chosen.size,productionManifestPackCount:52046,
    coverage:'Greater Montréal archive plus refreshed Montréal development overlay',
    censusUnit:'Unique OSM bridge way records. Physical structures can contain multiple records; generic footways may be missing.',
    archivedBase:'Tessynav/tessynav-roads tiles@65de005',archivedOverlay:'Tessynav/tessynav-roads preview-parking-data@d961c5d'},
  totals:{rawBridgeRecords:raw,uniqueBridgeWays:bridges.length,railBridgeWays:bridges.filter(b=>b.roadClass==='rail'||b.roadClass==='transit').length,
    namedWays:bridges.filter(b=>b.mappedName).length,tunnelRecordsExcluded:tunnels,invalid:rejected.length},
  rejected,bridges,
  mtmdBridgePoints:mtmd,
  mtmdTotal:mtmd.length,
  note:'OSM ways and official structures are separate inventories; do not add the totals.'
},null,1)+'\n');
