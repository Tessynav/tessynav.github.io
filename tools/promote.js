#!/usr/bin/env node
/* Promote beta/ -> v2/ (run by .github/workflows/promote-beta-to-v2.yml; locally: node tools/promote.js --check to see what would change).
   1. Guard: files changed straight in v2/ since the last promote (by any commit that isn't a promote) and that now differ from beta/ would
      be overwritten: stop and list them, unless --force. (Data the bots refresh in both folders, like data/montreal-snow.json, is equal in
      both, so it never stops a promote.)
   0. beta/build.json is stamped first (tools/stamp-beta.js: the newest beta change, its short sha, time and summary), so the copy below
      always carries the stamp of the code it copies.
   2. v2/ becomes a copy of beta/ (files only in v2/ are removed, except v2/promote.json); v2/build.json is beta/build.json byte for byte,
      which is what the beta's ⚡ pill compares (the same commit = Live v2 is this beta).
   3. Cache-bust: in index.html, each js/NAME.js?v=N whose file changed gets a number above the one the public had (N stays when beta already
      bumped it); the same numbers are written back to beta/index.html so the two stay identical.
   1b. The v2 production guard: beta/ must still have the address-based channel, the driver-only Settings for v2 and the TN_LAB() gate of
       the testing tools (Environment preview, ?snowsim=1, ?sunTime= and the other testing switches: beta or Admin Mode only) (else exit 4).
   4. v2/promote.json: the promote build number, when, from which commit, who asked and the files that changed (in v2/build.json before Dec 30).
   Writes the commit message to $PROMOTE_MSG (default .promote-msg) and a summary to $GITHUB_STEP_SUMMARY when set. */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),B=path.join(ROOT,'beta'),V=path.join(ROOT,'v2');
const args=process.argv.slice(2),FORCE=args.includes('--force'),CHECK=args.includes('--check');
const git=(...a)=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8',maxBuffer:64<<20}).trim();
const walk=(d,rel='')=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),rel+e.name+'/'):[rel+e.name]):[];
/* (text files are compared without carriage returns: a Windows checkout has CRLF where git and the runner have LF) */
const read=f=>{if(!fs.existsSync(f)) return null;const b=fs.readFileSync(f);return /\.(js|mjs|html|json|css|md|txt|svg|yml)$/i.test(f)?Buffer.from(b.toString("latin1").replace(/\r\n/g,"\n"),"latin1"):b;};
const same=(a,b)=>a===null?b===null:b!==null&&a.equals(b);
const KEEP=new Set(['promote.json']);   /* (v2 only) */
const STAMP=require('./stamp-beta.js');

if(!fs.existsSync(path.join(B,'index.html'))){console.error('beta/index.html is missing');process.exit(1);}

/* 0. the beta stamp (only printed with --check) */
const stamped=CHECK?{b:STAMP.stamp(),changed:false}:STAMP.write();
if(stamped&&stamped.b) console.log('beta/build.json: '+stamped.b.commit+' · '+stamped.b.displayDate+(stamped.changed?' (stamped now)':''));

/* 1. the guard */
let last='';
try{last=git('log','-1','--format=%H','--grep=^promote:','--','v2');}catch(e){}
if(!last) try{last=git('log','-1','--diff-filter=A','--format=%H','--','beta/index.html');}catch(e){}
const direct=new Set();
if(last){
  for(const h of git('log','--format=%H %s',last+'..HEAD','--','v2').split('\n').filter(Boolean)){
    const [sha,...s]=h.split(' ');if(/^promote:/.test(s.join(' '))) continue;
    for(const f of git('diff-tree','--no-commit-id','--name-only','-r',sha,'--','v2').split('\n').filter(Boolean)) direct.add(f.replace(/^v2\//,''));}
}
const conflicts=[...direct].filter(f=>!KEEP.has(f)&&f!=='build.json'&&!same(read(path.join(V,f)),read(path.join(B,f))));
if(conflicts.length){
  const t='These v2/ files were edited straight in v2/ since the last promote and differ from beta/:\n'+conflicts.map(f=>'  v2/'+f).join('\n')+
    '\nCopy those changes into beta/ first (then promote), or promote with force to overwrite them.';
  if(!FORCE){console.error(t);if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Promote stopped\n```\n'+t+'\n```\n');process.exit(2);}
  console.warn('--force: overwriting\n'+t);
}

/* 1b. (Dec 30) the production guard: the public v2 keeps its driver-only Settings because the code goes by the address (release.js
   TN.CHANNEL, settings.js TN.isPublic / TN.SETLAB, ?debug=1 only on beta or in Admin Mode). Stop if beta/ lost one of them, before v2/ is touched. */
{const need=[['js/release.js',/TN\.CHANNEL=\/\\\/beta\\\/\/\.test\(location\.pathname\)/,'TN.CHANNEL from the address'],
    ['js/release.js',/if\(!BETA\) return;   \/\* \(v7/,'?debug=1 only on beta'],
    ['js/settings.js',/TN\.isAdmin=function\(\)\{if\(!location\.pathname\.startsWith\('\/beta'\)\) return false;try\{return localStorage\.getItem\('mk_admin_unlocked_beta'\)==='1';/,'Admin Mode only on beta, its own key (v2 shares its localStorage)'],
    ['js/settings.js',/TN\.setAdmin=function\(on\)\{if\(on&&!location\.pathname\.startsWith\('\/beta'\)\) return;/,'no Admin unlock on v2'],
    ['index.html',/if\(location\.pathname\.startsWith\('\/beta'\)&&localStorage\.getItem\(TN_AKEY\)==='1'/,'the mk-admin class only on beta'],
    ['js/settings.js',/TN\.SETLAB=\[/,'TN.SETLAB (the rendering switches hidden on v2)'],
    ['js/settings.js',/TN\.isPublic=function\(\)\{return !\/\\\/beta\\\/\/\.test\(location\.pathname\);\};/,'TN.isPublic from the address'],
    ['js/settings.js',/TN\.pubSettings\(\)\) for\(const k of TN\.SETLAB\)/,'v2 keeps the rendering switches at their defaults'],
    ['js/settings.js',/\(S\.dev\?'<div class="h">DEVELOPER & TESTING<\/div>'/,'the developer tools only in Admin Mode'],
    /* (Dec 31) the testing tools: TN_LAB() (beta, or Admin Mode on v2) gates the Environment preview and every testing address switch */
    ['index.html',/window\.TN_LAB=function\(\)\{return location\.pathname\.startsWith\('\/beta'\);\};/,'TN_LAB(): testing tools on beta only'],
    ['js/settings.js',/\(TN\.labOn\(\)\?TN\.envHtml\(\):''\)/,'ENVIRONMENT PREVIEW (TESTING) only with TN.labOn()'],
    ['js/settings.js',/TN\.envHtml=function\(\)\{if\(!TN\.labOn\(\)\) return '';/,'envHtml() empty for v2 drivers'],
    /* (Dec 31) 👁️ Preview as Live v2 works only on beta (the public v2 never reads mk_preview_v2) */
    ['index.html',/window\.TN_PV2=false;if\(\/\\\/beta\\\/\/\.test\(location\.pathname\)\)/,'the v2 preview only on beta'],
    ['js/scene.js',/try\{if\(!\(globalThis\.TN_LAB&&TN_LAB\(\)\)\) return o;/,'?sunTime= ?weather= ?ground= ignored for v2 drivers'],
    ['js/incidents.js',/\/\[\?&\]snowsim=1\\b\/\.test\([^;]*\)&&!!\(globalThis\.TN_LAB&&TN_LAB\(\)\);/,'?snowsim=1 (Simulate Snow Removal) ignored for v2 drivers'],
    ['js/incidents.js',/TN\.SNOW_SIM=[^;]*&&!!\(globalThis\.TN_LAB&&TN_LAB\(\)\);/,'?snow=sim ignored for v2 drivers'],
    ['js/parking.js',/\/\[\?&\]parkdemo\/\.test\(location\.search\)&&\(globalThis\.TN_LAB&&TN_LAB\(\)\)/,'?parkdemo ignored for v2 drivers']];
  const miss=need.filter(([f2,re])=>!re.test(String(read(path.join(B,f2))||''))).map(([f2,,w])=>'  beta/'+f2+': '+w);
  if(miss.length){const t='The v2 production Settings guard is missing in beta/:\n'+miss.join('\n')+'\nPut it back in beta/ first (then promote).';
    console.error(t);if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Promote stopped\n```\n'+t+'\n```\n');process.exit(4);}
  console.log('v2 production guard: ok ('+need.length+' checks)');}

/* 2. what changes */
const bf=walk(B),vf=walk(V).filter(f=>!KEEP.has(f)),bset=new Set(bf);
const changed=bf.filter(f=>!same(read(path.join(B,f)),read(path.join(V,f)))),removed=vf.filter(f=>!bset.has(f));

/* 3. cache-bust numbers, from the old v2 index (read before it is replaced) */
const RE=/((?:\.\/)?js\/([A-Za-z0-9._-]+\.js)\?v=)(\d+)/g;
const oldV={};for(const m of String(read(path.join(V,'index.html'))||'').matchAll(RE)) oldV[m[2]]=Math.max(oldV[m[2]]||0,+m[3]);
const bumps=[];
const betaIdx=fs.readFileSync(path.join(B,'index.html'),'utf8').replace(RE,(all,pre,name,n)=>{n=+n;
  if(changed.includes('js/'+name)&&oldV[name]!=null&&n<=oldV[name]){bumps.push(name+' '+n+'→'+(oldV[name]+1));return pre+(oldV[name]+1);}return all;});

const prev=(()=>{for(const n of ['promote.json','build.json']) try{const o=JSON.parse(read(path.join(V,n)));if(o&&o.build) return o;}catch(e){}return {};})();
const head=(()=>{try{return git('rev-parse','HEAD');}catch(e){return '';}})();
/* (Dec 31) the promote build is the number the beta stamp carries (prev + 1): v2/build.json (= beta/build.json) and v2/promote.json say the same N */
/* (Dec 31) nothing to promote: stop before the stamp is renumbered (a re-run used to write build N+1 into beta/build.json, then the
   workflow copied it to v2/build.json while v2/promote.json kept N, and the build check failed even with force) */
const noop=!changed.length&&!removed.length&&!bumps.length;
const bn=noop?Number(prev.build||0):(prev.build||0)+1;
/* (a beta whose newest change is already live but whose files still differ, e.g. a forced promote: the stamp takes this number too) */
if(!noop&&stamped&&stamped.b&&Number(stamped.b.build)!==bn){stamped.b.build=bn;if(!CHECK) fs.writeFileSync(path.join(B,'build.json'),JSON.stringify(Object.assign({build:bn},stamped.b),null,1)+'\n');}
const build={build:bn,at:new Date().toISOString(),from:head,commit:stamped&&stamped.b?stamped.b.commit:'',by:String(process.env.PROMOTE_BY||'').slice(0,40),changed:changed.length,removed:removed.length,
  files:changed.concat(removed.map(f=>'-'+f)).slice(0,200)};
const summary=noop?'v2/ already matches beta/ (build '+bn+'): nothing to promote':'promote: beta → v2 (build '+build.build+'): '+changed.length+' file'+(changed.length===1?'':'s')+' changed'+(removed.length?', '+removed.length+' removed':'')+
  (bumps.length?'; cache-bust '+bumps.join(', '):'')+(build.by?' (by '+build.by+')':'');
console.log(summary);
for(const f of changed.slice(0,60)) console.log('  ~ '+f);for(const f of removed.slice(0,60)) console.log('  - '+f);
if(CHECK) process.exit(0);
if(noop){if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### '+summary+'\n');process.exit(0);}

/* the copy */
if(bumps.length) fs.writeFileSync(path.join(B,'index.html'),betaIdx);
for(const f of bf){const s=path.join(B,f),d=path.join(V,f);if(f==='index.html'||!same(read(s),read(d))){fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(s,d);}}
for(const f of removed) fs.rmSync(path.join(V,f));
fs.writeFileSync(path.join(V,'promote.json'),JSON.stringify(build,null,1)+'\n');
if(!same(read(path.join(B,'build.json')),read(path.join(V,'build.json')))){console.error('v2/build.json is not beta/build.json');process.exit(3);}
if(Number(JSON.parse(read(path.join(V,'build.json'))).build)!==build.build){console.error('v2/build.json build is not '+build.build);process.exit(3);}
const msg=summary+'\n\nFiles:\n'+build.files.slice(0,80).map(f=>'  '+f).join('\n')+'\n';
fs.writeFileSync(process.env.PROMOTE_MSG||path.join(ROOT,'.promote-msg'),msg);
if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### '+summary+'\n```\n'+build.files.join('\n')+'\n```\n');
