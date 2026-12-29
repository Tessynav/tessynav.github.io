/* Build the original V3 spatial index and joins away from the render loop. */
'use strict';
const engineVersion=new URLSearchParams(self.location.search).get('engine');
importScripts('lanes-v3.js?v='+encodeURIComponent(engineVersion||'1'));
let pending=null;
self.onmessage=({data})=>{
 try{
  if(data.cancel){
   if(pending?.id===data.id)pending=null;
   return;
  }
  if(pending?.id!==data.id)pending={id:data.id,roads:[]};
  pending.roads.push(...data.roads);
  if(!data.complete)return;
  const {roads}=pending;
  pending=null;
  const net=new self.MKLanes.Net({roads});
  const transfer=[];
  for(const road of net.roads)transfer.push(road.P.buffer,road.cs.buffer);
  self.postMessage({id:data.id,net},transfer);
 }catch(error){
  pending=null;
  self.postMessage({id:data.id,error:String(error)});
 }
};
