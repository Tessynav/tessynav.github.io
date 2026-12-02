const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib');
async function routePoints(){
 const base='https://map.mapkoon.com/';
 async function get(p){const r=await fetch(base+p,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(p+' HTTP '+r.status);return Buffer.from(await r.arrayBuffer());}
 const idx=JSON.parse(await get('index.json'));
 const roads=JSON.parse(gunzipSync(await get('n/2_-2.json.gz'))).roads;
 const candidates=[];
 for(const r of roads){
 if(!['primary','secondary','tertiary','residential','motorway','trunk'].includes(r.s)&&!['primary','secondary','tertiary','residential','motorway','trunk'].includes(r.c))continue;
 const pts=[];let L=0;
 for(let i=0;i<r.p.length;i+=2){const x=r.p[i],z=r.p[i+1];if(Math.floor(x/idx.T)!==2||Math.floor(z/idx.T)!==-2){if(L>=25)candidates.push({r,pts:pts.slice(),L});pts.length=0;L=0;continue;}if(pts.length)L+=Math.hypot(x-pts.at(-1).x,z-pts.at(-1).z);pts.push({x,z,d:L});}
 if(L>=25)candidates.push({r,pts:pts.slice(),L});
 }
 candidates.sort((a,b)=>b.L-a.L);
 console.log('ROAD CLASSES',JSON.stringify([...new Set(roads.map(r=>r.c+'/'+r.s))]));
 const q=candidates[0];if(!q)throw Error('No suitable connected road polyline');
 console.log('SIMULATED ROAD',q.r.g,q.r.c,q.r.s,q.L);
 const length=Math.min(q.L-2,70),start=(q.L-length)/2;
 return Array.from({length:8},(_,i)=>{const d=start+length*i/7;const j=q.pts.findIndex(p=>p.d>=d);const b=q.pts[j],a=q.pts[j-1];const f=(d-a.d)/(b.d-a.d);return {latitude:idx.lat0-(a.z+(b.z-a.z)*f)/idx.ky,longitude:idx.lon0+(a.x+(b.x-a.x)*f)/idx.kx,accuracy:3};});
}
(async()=>{const points=process.env.FIELD_TEST==='1'?[[45.4440,-73.4392],[45.44454,-73.43848],[45.44560,-73.43691],[45.44751,-73.43368]].map(([latitude,longitude])=>({latitude,longitude,accuracy:3})):await routePoints();const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const context=await browser.newContext({viewport:{width:1280,height:800},geolocation:points[0],permissions:['geolocation']});
// Test-only proxy: preserve the published map bytes without changing production CORS.
let injected=false,failedUrl=null,recovered=false;
await context.route('https://map.mapkoon.com/**',async route=>{
 const url=route.request().url();
 if(process.env.FAIL_TILE==='1'&&!injected&&url.endsWith('/t/2_-2.bin.gz')){injected=true;failedUrl=url;console.log('INJECTED TILE 404',url);return route.fulfill({status:404,headers:{'access-control-allow-origin':'*'},body:''});}
 const response=await route.fetch();
 if(url===failedUrl&&response.ok()){recovered=true;console.log('RECOVERED TILE',url);}
 await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'http://127.0.0.1:8765'}});
});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR',m.text())});
page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
try{await page.goto('http://127.0.0.1:8765/v3/'+(process.env.LAND?'?land='+process.env.LAND:''),{waitUntil:'domcontentloaded',timeout:60000});
await page.locator('#load').waitFor({state:'detached',timeout:120000});
await page.locator('#bStats').click();
if(process.env.FAIL_TILE==='1'){await context.setGeolocation(points[0]);await page.waitForFunction(()=>document.querySelector('#stats')?.innerText.includes('Tile 2_-2: ready'),{},{timeout:90000});assert.ok(injected,'no tile failure injected');assert.ok(recovered,'failed tile not fetched successfully again');console.log('PASS tile retry after injected 404 and scene attachment');}
for(let i=0;i<points.length;i++){await context.setGeolocation(points[i]);await page.waitForTimeout(1500);console.log('ROAD SAMPLE',i,JSON.stringify(points[i]),await page.locator('#stats').innerText());}
console.log('BROWSER STATS',await page.locator('#stats').innerText());console.log('GPS',await page.locator('#gps').innerText());
assert.ok(await page.locator('canvas').count(),'canvas missing');assert.deepEqual(errors,[]);console.log('PASS Chromium startup and simulated GPS');
}finally{await page.screenshot({path:'browser-smoke'+(process.env.FIELD_TEST==='1'?'-field-'+(process.env.LAND||'normal'):'')+'.png'}).catch(()=>{});}
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
