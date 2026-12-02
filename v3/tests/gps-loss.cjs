// Run: node v3/tests/gps-loss.cjs
const assert = require('node:assert/strict');
const {Net, Track} = require('../lanes.js');
for (const fps of [15,30,60]) {
  const net = new Net({roads:[{g:1,c:'primary',s:'primary',w:4,ow:true,ln:1,p:[0,0,0,1000],h:[0,0]}]});
  const tr = new Track(net);
  tr.st = {k:0,dir:1,s:100,lane:0,lat:0,v:20,t:0,acc:0};
  let p, settled;
  for(let i=0;i<=fps*30;i++){
    p=tr.pose(i/fps,1/fps);
    assert.ok(Number.isFinite(p.z));
    if(i===fps*20) settled=p.z;
  }
  assert.ok(Math.abs(p.z-120)<0.1, 'position must settle at prediction endpoint');
  assert.ok(Math.abs(p.z-settled)<0.1, 'no sustained drift after GPS loss');
  tr.st.s=125; tr.st.t=30; tr.st.v=5;
  for(let i=1;i<=fps;i++) p=tr.pose(30+i/fps,1/fps);
  assert.ok(p.z>120 && p.z<132,'bounded forward recovery');
  console.log('PASS GPS loss/recovery at '+fps+' FPS');
}
