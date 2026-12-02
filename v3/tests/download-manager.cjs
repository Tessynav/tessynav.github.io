const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('v3/index.html','utf8');
const source=html.slice(html.indexOf('let activeDownloads='),html.indexOf('async function loadTile'));
const tick=()=>new Promise(r=>setImmediate(r));
async function main(){
 const starts=[],pending=[];let clock=0;
 const ctx=vm.createContext({Date:{now:()=>clock,parse:Date.parse},setTimeout:(fn,ms)=>{clock+=ms;queueMicrotask(fn)},R2BASE:'https://r/',PAGESBASE:'https://p/',fetch:async()=>{throw Error('unexpected fetch')}});
 vm.runInContext(source,ctx);
 ctx.stub=url=>{starts.push(url);return new Promise(r=>pending.push(r))};
 vm.runInContext('fetchTileData=stub;downloadFocus={x:0,z:0,T:500}',ctx);
 const submit=k=>vm.runInContext('gunzip('+JSON.stringify('https://r/t/'+k+'.bin.gz')+')',ctx).then(()=> 'ok',e=>e.name);
 const first=['0_0','0_1','1_0','1_1'].map(submit);
 const old=submit('-3_0'),near=submit('2_0'),far=submit('0_2');
 assert.equal(starts.length,4);
 vm.runInContext('downloadFocus={x:1250,z:250,T:500};pruneDownloads()',ctx);
 assert.equal(await old,'ObsoleteTile');
 pending.shift()();await tick();
 assert.equal(starts[4],'https://r/t/2_0.bin.gz');
 while(pending.length){pending.shift()();await tick();}
 assert.deepEqual(await Promise.all([...first,near,far]),Array(6).fill('ok'));
 assert.equal(vm.runInContext('activeDownloads',ctx),0);
 console.log('PASS four-slot limit, dynamic ordering and obsolete queue cancellation');
 const attempts=[];clock=0;
 const c=vm.createContext({Date:{now:()=>clock,parse:Date.parse},setTimeout:(fn,ms)=>{clock+=ms;queueMicrotask(fn)},R2BASE:'https://r/',PAGESBASE:'https://p/',DecompressionStream:class{},Response:class{async arrayBuffer(){return 'decoded'}},fetch:async()=>{attempts.push(clock);return attempts.length===1?{status:429,headers:{get:()=> '3'}}:{status:200,ok:true,body:{pipeThrough:()=>null}}}});
 vm.runInContext(source,c);
 assert.equal(await vm.runInContext("gunzip('https://r/t/0_0.bin.gz')",c),'decoded');
 assert.equal(attempts.length,2);assert.ok(attempts[1]-attempts[0]>=3000);
 console.log('PASS HTTP 429 Retry-After cooldown and recovery');
}
main().catch(e=>{console.error(e);process.exitCode=1});
