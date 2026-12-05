// V2 -> V3 road schema adapter, isolated from production.
function convertRoad(w,TN){
 if(!w||!Array.isArray(w.pts)||w.pts.length<2)throw Error('Invalid road points');
 const p=w.pts.flatMap(q=>[q[0],q[1]]),width=TN.width(w);
 const h=w.pts.map((q,i)=>TN.heightAt(w,w.cum[i]));
 if(!p.every(Number.isFinite)||!h.every(Number.isFinite)||!(width>0))throw Error('Invalid road geometry');
 const total=w.lanes||Math.max(w.ow?1:2,Math.round(width/3.5));
 return {g:w.id,p,h,w:width,ow:!!w.ow,ln:w.ow?total:Math.max(1,Math.floor(total/2)),c:w.cls,s:w.ramp?'link':w.service||w.cls};
}
module.exports=convertRoad;
