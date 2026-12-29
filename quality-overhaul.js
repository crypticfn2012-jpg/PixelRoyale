/* PixelRoyale quality pass: extra cosmetics, map readability and CrazyGames room integration. */
(function(){
"use strict";

/* Append compatible skins, trails and build styles without reintroducing the removed headwear system. */
SK.push(
  ["Arctic Recon","#a9e9f5",5200],["Rustline","#c56b45",5600],["Signal Runner","#50e5e0",6100],
  ["Deep Current","#287f9e",6600],["Solar Flare","#ffb45b",7100],["Night Circuit","#6378bd",7600],
  ["Rift Walker","#a16cff",8200],["Containment Gold","#d8bd78",8800]
);
TR.push(
  ["Arctic Wake","#b8f3ff",5200],["Signal Trace","#50e5e0",5700],["Rift Spark","#a16cff",6200],
  ["Solar Dust","#ffc36b",6800],["Night Circuit","#7388d8",7400],["Containment Glow","#e3d0ff",8000]
);
WL.push(
  ["Arctic Alloy","#a9dce8",5000],["Rustline Steel","#b87553",5500],["Signal Glass","#52e9dc",6100],
  ["Riftstone","#8762d8",6700],["Containment Gold","#d4b66e",7300]
);
S.own=SK.map((_,i)=>i===0||!!(S.own&&S.own[i])?1:0);
S.ot=TR.map((_,i)=>i===0||!!(S.ot&&S.ot[i])?1:0);
S.ow=WL.map((_,i)=>i===0||!!(S.ow&&S.ow[i])?1:0);
/* Existing progress is left untouched; the expanded arrays are included on the next normal save. */

/* Add contrast to collision footprints and natural ground detail without changing collision data. */
function polishMap(){
 if(!MAP||!MAP.getContext)return;
 const x=MAP.getContext("2d");x.save();x.lineJoin="round";
 // Every solid collision object gets a readable outline; scenery trees remain soft and unoutlined.
 for(const o of OB){
  if(!o||![o.x,o.y,o.w,o.h].every(Number.isFinite))continue;
  if(o.kind==="rock")continue; // rocks are drawn with their own bold silhouette in the base map
  x.fillStyle="rgba(9,18,22,.18)";x.fillRect(o.x+4,o.y+5,o.w,o.h);
  x.strokeStyle="rgba(25,35,38,.82)";x.lineWidth=Math.max(2.5,Math.min(5,Math.min(o.w,o.h)*.08));
  x.strokeRect(o.x+1.5,o.y+1.5,o.w-3,o.h-3);
  x.strokeStyle="rgba(255,245,210,.72)";x.lineWidth=1.5;x.strokeRect(o.x+4,o.y+4,Math.max(1,o.w-8),Math.max(1,o.h-8));
 }
 const clear=(px,py,r)=>!OB.some(o=>px+r>o.x&&px-r<o.x+o.w&&py+r>o.y&&py-r<o.y+o.h);
 function placeLandmark(cx,cy,w,h,kind){
  for(let ring=0;ring<9;ring++)for(let n=0;n<18;n++){
   const angle=n*Math.PI/9+ring*.17,d=ring*28,x0=cx+Math.cos(angle)*d-w/2,y0=cy+Math.sin(angle)*d-h/2;
   if(Math.hypot(x0+w/2-C,y0+h/2-C)>IR-100||!clear(x0+w/2,y0+h/2,Math.max(w,h)*.58))continue;
   OB.push({x:x0,y:y0,w,h,kind:"landmark"});
   x.save();x.translate(x0,y0);
   const edge=kind==="relay"?"#1b5364":kind==="radar"?"#4a6474":kind==="dock"?"#744b35":kind==="forest"?"#315d3c":"#72552d";
   const fill=kind==="relay"?"#49b8c5":kind==="radar"?"#8eb4c5":kind==="dock"?"#c78a55":kind==="forest"?"#6da75a":"#e0b45d";
   x.fillStyle="rgba(16,28,30,.28)";x.beginPath();x.ellipse(w/2+5,h/2+7,w*.48,h*.4,0,0,Math.PI*2);x.fill();
   x.fillStyle=fill;x.strokeStyle=edge;x.lineWidth=4;
   if(kind==="relay"){
    x.beginPath();x.roundRect(5,h*.52,w-10,h*.4,8);x.fill();x.stroke();
    x.strokeStyle="#e0ffff";x.lineWidth=3;x.beginPath();x.moveTo(w/2,h*.58);x.lineTo(w/2,h*.1);x.stroke();
    x.fillStyle="#ff72cf";x.beginPath();x.arc(w/2,h*.1,5,0,Math.PI*2);x.fill();
    x.strokeStyle="#d8ffff";x.lineWidth=2;x.beginPath();x.arc(w/2,h*.18,10,Math.PI,Math.PI*2);x.stroke();
   }else if(kind==="radar"){
    x.beginPath();x.roundRect(4,h*.55,w-8,h*.34,8);x.fill();x.stroke();
    x.fillStyle="#d5eff2";x.beginPath();x.ellipse(w/2,h*.52,w*.34,h*.32,0,Math.PI,Math.PI*2);x.fill();x.stroke();
    x.strokeStyle="#f8ffff";x.lineWidth=2;x.beginPath();x.moveTo(w/2,h*.52);x.lineTo(w*.73,h*.24);x.stroke();
    x.fillStyle="#ff75d0";x.beginPath();x.arc(w*.73,h*.24,3.5,0,Math.PI*2);x.fill();
   }else if(kind==="dock"){
    x.beginPath();x.moveTo(5,h*.24);x.lineTo(w-5,h*.24);x.lineTo(w-10,h*.84);x.lineTo(10,h*.84);x.closePath();x.fill();x.stroke();
    x.strokeStyle="#f4c68a";x.lineWidth=2;for(let yy=h*.38;yy<h*.78;yy+=9){x.beginPath();x.moveTo(10,yy);x.lineTo(w-10,yy);x.stroke()}
    x.fillStyle="#405a68";x.beginPath();x.roundRect(w*.37,h*.34,w*.26,h*.3,4);x.fill();
   }else if(kind==="forest"){
    x.fillStyle="#76513a";x.beginPath();x.roundRect(w*.43,h*.48,w*.16,h*.42,4);x.fill();
    x.fillStyle="#438b49";x.strokeStyle="#245638";x.lineWidth=3;
    for(const [tx,ty,r] of [[w*.38,h*.36,w*.23],[w*.62,h*.38,w*.24],[w*.5,h*.22,w*.26]]){x.beginPath();x.arc(tx,ty,r,0,Math.PI*2);x.fill();x.stroke()}
    x.fillStyle="#83c96b";x.beginPath();x.arc(w*.39,h*.27,5,0,Math.PI*2);x.arc(w*.57,h*.2,4,0,Math.PI*2);x.fill();
   }else{
    x.beginPath();x.roundRect(w*.36,h*.35,w*.28,h*.56,6);x.fill();x.stroke();
    x.fillStyle="#fff0bd";x.beginPath();x.arc(w/2,h*.28,Math.min(8,w*.14),0,Math.PI*2);x.fill();
    x.strokeStyle="#fff0bd";x.lineWidth=3;x.beginPath();x.moveTo(w/2,h*.28);x.lineTo(w/2,2);x.stroke();
    x.fillStyle="#ff72cf";x.beginPath();x.arc(w/2,2,4,0,Math.PI*2);x.fill();
   }
   x.restore();return;
  }
 }
 // Distinctive little POI landmarks; their drawn footprints match their collision boxes.
 placeLandmark(POI[5][1],POI[5][2],58,58,"relay");
 placeLandmark(POI[2][1],POI[2][2],68,58,"radar");
 placeLandmark(POI[3][1],POI[3][2],82,54,"dock");
 placeLandmark(POI[1][1],POI[1][2],62,48,"forest");
 placeLandmark(POI[4][1],POI[4][2],54,68,"tower");
 // Keep ground texture deliberate and low-noise so players and collision props stand out.
 for(let i=0;i<460;i++){
  const angle=rnd()*Math.PI*2,d=Math.sqrt(rnd())*(IR-38),px=C+Math.cos(angle)*d,py=C+Math.sin(angle)*d;
  if(!clear(px,py,13)||POI.some(p=>Math.hypot(p[1]-px,p[2]-py)<155))continue;
  if(i%4===0){x.fillStyle="rgba(226,197,126,.22)";x.beginPath();x.ellipse(px,py,4+rnd()*4,2+rnd()*2,rnd()*3,0,Math.PI*2);x.fill()}
  else{x.strokeStyle=i%2?"rgba(29,91,47,.38)":"rgba(183,213,118,.42)";x.lineWidth=1.6;x.beginPath();x.moveTo(px-2,py+3);x.lineTo(px,py-3-rnd()*3);x.lineTo(px+2,py+2);x.stroke()}
 }
 x.setLineDash([20,24]);x.strokeStyle="rgba(255,247,207,.42)";x.lineWidth=5;x.beginPath();x.arc(C,C,IR+24,0,Math.PI*2);x.stroke();
 x.setLineDash([]);x.restore();
}
const originalBuildMap=buildMap;
buildMap=function(){originalBuildMap();polishMap()};
/* The boot sequence creates MAP before this script is parsed. Polish that first
   map too; later rebuilds pass through the wrapper above. */
polishMap();

/* Keep the renderer in sync when a portal resizes the iframe without a full window resize. */
if(typeof onGameViewportResize==="function"){
  addEventListener("resize",onGameViewportResize,{passive:true});
  if(window.visualViewport)visualViewport.addEventListener("resize",onGameViewportResize,{passive:true});
  requestAnimationFrame(onGameViewportResize);
}

/* CrazyGames room data is a portal layer over the same Worker rooms used by the Windows client. */
function crazyReady(){return !!(sdkReady&&CG&&CG.environment!=="disabled"&&CG.game)}
function crazyUpdateRoom(joinable){
  if(!crazyReady()||!mpPrivate||!mpRoomCode||typeof CG.game.updateRoom!=="function")return;
  try{
    const result=CG.game.updateRoom({
      roomId:"pixelroyale-"+String(mpRoomCode).toUpperCase(),
      isJoinable:!!joinable,
      inviteParams:{room:String(mpRoomCode).toUpperCase()}
    });
    if(result&&typeof result.catch==="function")result.catch(e=>console.warn("CrazyGames room update unavailable",e));
  }catch(e){console.warn("CrazyGames room update unavailable",e)}
}
function crazyLeaveRoom(){
  if(!crazyReady()||typeof CG.game.leftRoom!=="function")return;
  try{const result=CG.game.leftRoom();if(result&&typeof result.catch==="function")result.catch(()=>{})}catch(_){}
}
const originalMpDisconnect=mpDisconnect;
mpDisconnect=function(){try{originalMpDisconnect()}finally{crazyLeaveRoom()}};
const originalMpConnect=mpConnect;
mpConnect=function(params){
  originalMpConnect(params);
  const socket=mpSocket;
  if(!socket||typeof socket.addEventListener!=="function")return;
  socket.addEventListener("message",event=>{
    let packet;try{packet=JSON.parse(event.data)}catch(_){return}
    if(packet.type==="room_joined"&&mpPrivate)crazyUpdateRoom(true);
    else if(packet.type==="game_start")crazyUpdateRoom(false);
    else if(packet.type==="kicked")crazyLeaveRoom();
  });
  socket.addEventListener("close",crazyLeaveRoom,{once:true});
};
const originalHostStart=mpHostStart;
mpHostStart=function(){originalHostStart();crazyUpdateRoom(false)};

function joinCrazyInvite(params){
  const room=params&&(params.room||params.roomCode||params.code);
  if(!room)return false;
  const code=String(room).toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);
  if(code.length!==6)return false;
  const field=$("mpRoomCode");if(field)field.value=code;
  joinPrivateRoom();
  return true;
}
let crazyEntryHandled=false,crazyJoinListenerAdded=false,crazyPolls=0;
const crazyEntryPoll=setInterval(()=>{
  crazyPolls++;
  if(!crazyReady()){
    if(crazyPolls>=100)clearInterval(crazyEntryPoll);
    return;
  }
  if(!crazyJoinListenerAdded&&typeof CG.game.addJoinRoomListener==="function"){
    try{CG.game.addJoinRoomListener(joinCrazyInvite);crazyJoinListenerAdded=true}catch(e){console.warn("CrazyGames join listener unavailable",e)}
  }
  if(!crazyEntryHandled){
    crazyEntryHandled=true;
    const params=CG.game.inviteParams||null;
    if(!joinCrazyInvite(params)&&CG.game.isInstantMultiplayer===true){
      selectedMode=selectedMode||"br";
      createPrivateRoom();
    }
  }
  if(crazyEntryHandled)clearInterval(crazyEntryPoll);
},250);

console.info("PixelRoyale quality layer loaded · shared Worker multiplayer enabled");
})();