// Offline replay telemetry comparator. No trip data is stored in this repository.
const fs=require('node:fs');
function metrics(d){
 const a=d.samples;if(!d.complete||!Array.isArray(a)||a.length<2)throw Error('Incomplete replay');
 let max=0,events=[],changes=0,losses=0,dist=0;
 for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i],dt=(q.t-p.t)/1000;if(!(dt>0))throw Error('Nonmonotonic time');
 const dx=q.x-p.x,dz=q.z-p.z,h=p.hd*Math.PI/180;
 const side=Math.abs(dx*Math.cos(h)+dz*Math.sin(h));dist+=Math.hypot(dx,dz);
 if(p.w!==q.w)changes++;if(p.on&&!q.on)losses++;
 max=Math.max(max,side);if(side>0.5)events.push({t:q.t,side,dt,from:p.w,to:q.w});
 }
 return {samples:a.length,duration:a.at(-1).t-a[0].t,maxSide:max,events:events.length,changes,losses,distance:dist,worst:events.sort((a,b)=>b.side-a.side).slice(0,10)};
}
if(process.argv[2]==='--self-test'){const assert=require('node:assert/strict');const d={complete:true,samples:[{t:0,x:0,z:0,hd:0,w:1,on:true},{t:100,x:0,z:-1,hd:0,w:1,on:true},{t:200,x:2,z:-2,hd:0,w:2,on:false}]};const m=metrics(d);assert.equal(m.maxSide,2);assert.equal(m.changes,1);assert.equal(m.losses,1);assert.equal(m.events,1);console.log('PASS');}else if(require.main===module){for(const f of process.argv.slice(2))console.log(JSON.stringify({file:f,...metrics(JSON.parse(fs.readFileSync(f,'utf8')))},null,2));}
module.exports=metrics;
