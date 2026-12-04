/* Experimental V4 network view of the installed V2 asphalt. The V2 app
   keeps its existing navigation and pose owner until this adapter passes
   replay validation. */
var TN=globalThis.TN||{};globalThis.TN=TN;

TN.directedSurfaceNetwork=function(scene,Lanes,{allowsTurn}={}){
  const source=scene.net;
  const byWay=new Map();
  const installed=new Map();
  for(const [cellKey,cell] of scene.cells){
    const mesh=cell.surface;
    if(!mesh||cell.old||mesh.revision!==source.ver)continue;
    installed.set(cell,cellKey);
    const {spans,positions,indices}=mesh;
    for(let i=0;i<spans.length;i+=TN.DRIVABLE_STRIDE){
      const [id,,,,from,to,offset]=spans.subarray(i,i+TN.DRIVABLE_STRIDE);
      const entries=byWay.get(id)||new Map();
      const vertex=at=>{
        const index=indices[offset+at]*3;
        return [positions[index],positions[index+1],positions[index+2]];
      };
      // Order in TN.quad: left start, left end, right end, right start.
      entries.set(from,{from,to,left:vertex(0),leftEnd:vertex(1),right:vertex(5),rightEnd:vertex(2),cell});
      byWay.set(id,entries);
    }
  }

  const records=[],geometry=[];
  for(const [id,entries] of byWay){
    const w=source.ways.get(id);
    if(!w||w.tun)continue;
    const stations=new Map(w.cum.map((distance,i)=>[distance,i]));
    let run=[];
    const emit=()=>{
      if(!run.length)return;
      const first=run[0],last=run.at(-1),i=stations.get(first.from),j=stations.get(last.to);
      const rails=run.map(pair=>[pair.left,pair.right]).concat([[last.leftEnd,last.rightEnd]]);
      for(const sign of w.ow?[Math.sign(w.ow)]:[1,-1]){
        const points=[],heights=[],widths=[],vertices=[];
        for(const section of sign===1?rails:[...rails].reverse()){
          let [left,right]=sign===1?section:[section[1],section[0]];
          if(!w.ow)left=left.map((v,k)=>(v+right[k])*.5);
          points.push((left[0]+right[0])*.5,(left[2]+right[2])*.5);
          heights.push((left[1]+right[1])*.5);
          widths.push(Math.hypot(left[0]-right[0],left[2]-right[2]));
          // Position adapters use the same rail-relative ordering as the
          // experimental tracker. Height queries below use the exact indices.
          vertices.push(left[0],left[1]+.06,left[2],right[0],right[1]+.06,right[2]);
        }
        const key=[id,i,j,sign].join(':');
        const a=sign===1?i:j,b=sign===1?j:i;
        const cells=new Set(run.map(entry=>entry.cell));
        records.push({g:key,wayId:id,sign,twoWay:!w.ow,layer:w.layer||0,
          c:w.cls,s:w.ramp?'link':'',ow:1,ln:Math.max(1,w.ow?(w.lanes||1):Math.floor((w.lanes||2)/2)),
          p:points,h:heights,w:widths[0],wp:widths,kmh:w.lim||undefined,
          from:first.from,to:last.to,start:w.keys[a],end:w.keys[b],cells,successors:[]});
        geometry.push({id:key,vertices});
      }
      run=[];
    };
    for(const segment of [...entries.values()].sort((a,b)=>a.from-b.from)){
      if(!stations.has(segment.from)||!stations.has(segment.to))continue;
      if(run.length&&(run.at(-1).to!==segment.from||
        (source.keys.get(w.keys[stations.get(segment.from)])||[]).some(([other])=>other!==w)))emit();
      run.push(segment);
    }
    emit();
  }

  const starts=new Map();
  for(const road of records){
    if(!starts.has(road.start))starts.set(road.start,[]);
    starts.get(road.start).push(road);
  }
  const net=new Lanes.Net({roads:records});
  const lookup=new Map(records.map(record=>[record.g,record]));
  for(const r of net.roads){r.ends=[[],[]];r.adj.clear();}
  for(const record of records){
    const r=net.roads[net.byG.get(record.g)];
    for(const next of starts.get(record.end)||[]){
      if(next===record||next.wayId===record.wayId&&next.sign!==record.sign||
         Math.abs(record.h.at(-1)-next.h[0])>.45)continue;
      if(record.layer&&next.layer&&record.layer!==next.layer)continue;
      if(allowsTurn?.(record,next)===false)continue;
      const k=net.byG.get(next.g);
      record.successors.push(next.g);
      r.ends[1].push([k,0]);
      r.adj.add(k);net.roads[k].adj.add(r.id);
    }
  }

  const current=()=>scene.net===source&&source.ver===revision;
  const revision=source.ver;
  function at(key,x,z){
    const road=lookup.get(key);
    if(!road||!current())return null;
    const hits=[];
    for(const cell of road.cells){
      if(cell.old||scene.cells.get(installed.get(cell))!==cell)continue;
      const hit=TN.sampleDrivable(cell.surface,x,z,{wayId:road.wayId,direction:road.sign,layer:road.layer});
      if(!hit||hit.ambiguous||hit.station<road.from-.01||hit.station>road.to+.01)continue;
      if(road.twoWay&&(road.sign===1?hit.across<.499:hit.across>.501))continue;
      hits.push(hit);
    }
    return hits.length&&hits.every(hit=>Math.abs(hit.h-hits[0].h)<.05)?hits[0]:null;
  }
  net.surfaceAt=function(pose){
    const road=this.roads[pose?.k];
    if(!road)return null;
    const own=at(road.g,pose.x,pose.z);
    if(own)return own.h;
    if(!pose.junction){
      const p=this.near(pose.x,pose.z,8,road.id)[0];
      if(!p)return null;
      const links=new Set();
      if(p.s<=3)for(const k of road.adj){
        if(this.roads[k].ends[1].some(([to])=>to===road.id))links.add(k);
      }
      if(road.L-p.s<=3)for(const [k] of road.ends[1])links.add(k);
      const hits=[...links].map(k=>at(this.roads[k].g,pose.x,pose.z))
        .filter(hit=>hit&&Math.abs(hit.h-pose.h)<.45);
      return hits.length===1?hits[0].h:null;
    }
    const [from,to]=pose.junction.map(k=>this.roads[k]);
    if(!from?.ends[1].some(([k])=>k===to?.id)||road!==from&&road!==to)return null;
    const paired=at((road===from?to:from).g,pose.x,pose.z);
    return paired&&Math.abs(paired.h-pose.h)<.45?paired.h:null;
  };
  function routePoint(key,x,z){
    const hit=at(key,x,z);
    return hit?{x,z,h:hit.h,road:key,station:hit.station}:null;
  }
  return {net,geometry,records,routePoint,revision};
};

if(typeof module!=='undefined')module.exports=TN;
