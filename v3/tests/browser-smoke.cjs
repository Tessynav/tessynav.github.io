const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const context=await browser.newContext({viewport:{width:1280,height:800},geolocation:{latitude:45.465,longitude:-73.544,accuracy:5},permissions:['geolocation']});
// Test-only proxy: preserve the published map bytes without changing production CORS.
await context.route('https://map.mapkoon.com/**',async route=>{
 const response=await route.fetch();
 await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'http://127.0.0.1:8765'}});
});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR',m.text())});
page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
try{await page.goto('http://127.0.0.1:8765/v3/',{waitUntil:'domcontentloaded',timeout:60000});
await page.locator('#load').waitFor({state:'detached',timeout:120000});
await page.locator('#bStats').click();
for(let i=0;i<8;i++){await context.setGeolocation({latitude:45.465+i*.000025,longitude:-73.544,accuracy:5});await page.waitForTimeout(1000);}
console.log('BROWSER STATS',await page.locator('#stats').innerText());console.log('GPS',await page.locator('#gps').innerText());
assert.ok(await page.locator('canvas').count(),'canvas missing');assert.deepEqual(errors,[]);console.log('PASS Chromium startup and simulated GPS');
}finally{await page.screenshot({path:'browser-smoke.png'}).catch(()=>{});}
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
