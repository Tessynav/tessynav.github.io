#!/usr/bin/env node
/* Stamp beta/build.json with the latest beta change (run after every commit that changes beta/; also run by promote.js and by the
   stamp-beta-build workflow, so it is never left behind).
     node tools/stamp-beta.js           write beta/build.json and the build meta in beta/index.html (nothing written when they already match)
     node tools/stamp-beta.js --commit  also commit it on its own: "beta build: <sha> <summary>"
     node tools/stamp-beta.js --check   print it, write nothing
   beta/build.json = {build, commit, timestamp, displayDate, summary} (build: the integer promote build, see live() below): the short sha, the commit time (ISO-8601), the same time written out in
   Montreal time (America/Toronto, "Dec 30, 2026 · 11:35 AM EST") and the first line of the message of the newest commit that changed beta/.
   Not counted as a beta change: beta/build.json itself, beta/data/ (the data bots write the same file to v2/data/), and the commits made
   by a promote ("promote:"), a data bot ("data:") or this tool ("beta build:").
   A promote copies beta/build.json into v2/build.json byte for byte, so the beta's ⚡ pill compares the two `commit` values: equal = Live v2
   is this beta, different = beta has a change v2 does not. Deterministic: the same git history always gives the same file. */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),F=path.join(ROOT,'beta','build.json'),IDX=path.join(ROOT,'beta','index.html');
/* (Dec 31) the integer promote build: v2/promote.json {build, commit} is the last promote. The beta stamp carries that number while it is
   the commit live v2 has, and the next one (build + 1) as soon as beta has a newer change; the promote gives v2 that same number, so
   the beta app compares Number(beta.build) > Number(v2.build) and is equal the moment the promote lands */
const live=()=>{try{const o=JSON.parse(fs.readFileSync(path.join(ROOT,'v2','promote.json'),'utf8'));return {build:Number(o.build)||0,commit:String(o.commit||'')};}catch(e){return {build:0,commit:''};}};
const args=process.argv.slice(2),COMMIT=args.includes('--commit'),CHECK=args.includes('--check');
const git=(...a)=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8',maxBuffer:64<<20}).trim();

function stamp(){
  const out=git('log','-1','--format=%h%x00%H%x00%cI%x00%s','--abbrev=7','--invert-grep','--grep=^promote:','--grep=^data:','--grep=^beta build:',
    '--','beta',':(exclude)beta/build.json',':(exclude)beta/data');
  if(!out) return null;
  const [commit,,iso,subj]=out.split('\0');
  const d=new Date(iso),tz='America/Toronto';
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true,timeZoneName:'short'})
    .formatToParts(d).map(x=>[x.type,x.value]));
  const summary=subj.length>200?subj.slice(0,199).replace(/\s+\S*$/,'')+'…':subj;
  const v=live(),build=v.commit&&v.commit===commit?v.build:v.build+1;
  return {build,commit,timestamp:d.toISOString(),displayDate:p.month+' '+p.day+', '+p.year+' · '+p.hour+':'+p.minute+' '+p.dayPeriod+' '+p.timeZoneName,summary};
}
/* (Dec 31) the same commit in beta/index.html, <meta name="mapkoon-build" content="<sha>">: each page knows the build it is, and app.js
   updates by itself when build.json on the site says another one (a promote copies both to v2). Not a beta change itself: it is written
   in the "beta build:" commit, which the stamp skips */
function meta(sha){let h;try{h=fs.readFileSync(IDX,'utf8');}catch(e){return false;}
  const tag='<meta name="mapkoon-build" content="'+sha+'">',re=/<meta name="mapkoon-build" content="[0-9a-f]*">/;
  const n=re.test(h)?h.replace(re,tag):h.replace(/(<meta charset="utf-8">)(\r?\n)/,'$1$2'+tag+'$2');
  if(n===h) return false;fs.writeFileSync(IDX,n);return true;}
module.exports={stamp,write:function(){const b=stamp();if(!b) return null;const t=JSON.stringify(b,null,1)+'\n';
  let old='';try{old=fs.readFileSync(F,'utf8').replace(/\r\n/g,'\n');}catch(e){}
  if(old!==t) fs.writeFileSync(F,t);const m=meta(b.commit);return {b,changed:old!==t||m};}};

if(require.main===module){
  if(CHECK){console.log(JSON.stringify(stamp(),null,1));process.exit(0);}
  const r=module.exports.write();
  if(!r){console.error('no beta commit found');process.exit(1);}
  console.log((r.changed?'beta/build.json → ':'beta/build.json already at ')+r.b.commit+' · '+r.b.displayDate+' · '+r.b.summary.slice(0,90));
  if(COMMIT&&r.changed){git('add','beta/build.json','beta/index.html');execFileSync('git',['commit','-q','-m','beta build: '+r.b.commit+' '+r.b.summary.slice(0,120)],{cwd:ROOT,stdio:'inherit'});}
}
