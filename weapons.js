/* PixelRoyale weapon registry
 * ADDING A WEAPON: add an object to mainBase, mainPulse, mainBoss, ogWeapons or special.
 * Set id, n, icon (asset filename), all combat stats, modes, and spawnWeight.
 * Main stats: d damage, r spread, s projectile speed, m magazine, rl reload seconds,
 * sp spread growth, p pellets/burst, rg AI range, c projectile colour, v strength score.
 * Keep existing order/IDs stable: saved matches and multiplayer snapshots store numeric indices.
 * Modes: br, box, roulette, og. spawnWeight:0 disables ordinary loot spawning.
 * OG-only fields g and bu preserve the OG weapon rendering geometry.
 */
(function(root){'use strict';
const mainBase=[
{n:'Pistol',d:16,r:.3,s:640,m:12,rl:1.0,sp:.04,p:1,rg:520,c:'#c4cbd6',v:1},
{n:'SMG',d:9,r:.085,s:620,m:30,rl:1.4,sp:.12,p:1,rg:430,c:'#62c8f2',v:2},
{n:'Shotgun',d:10,r:.8,s:560,m:6,rl:1.9,sp:.3,p:6,rg:260,c:'#ffb451',v:2.5},
{n:'Assault Rifle',d:18,r:.16,s:800,m:25,rl:1.7,sp:.05,p:1,rg:680,c:'#79df8a',v:3},
{n:'Sniper',d:75,r:1.3,s:1400,m:4,rl:2.3,sp:0,p:1,rg:1100,c:'#b68cff',v:2.8},
{n:'Pulse Rifle',d:14,r:.13,s:790,m:24,rl:1.8,sp:.035,p:1,rg:690,c:'#4de3d0',v:3.1},
{n:'Flint-Knock',d:54,r:.72,s:1050,m:1,rl:1.35,sp:.018,p:1,rg:570,c:'#f5bd78',v:3.3,knock:105,selfKnock:66},
{n:'The Outlaw',d:34,r:.62,s:980,m:6,rl:1.65,sp:.022,p:1,rg:850,c:'#cf9c69',v:3.15},
{n:'Scout DMR',d:25,r:.34,s:1050,m:10,rl:1.65,sp:.018,p:1,rg:900,c:'#8fb9db',v:3.35},
{n:'Pulse Blaster',d:26,r:.4,s:580,m:10,rl:1.5,sp:.012,p:1,rg:620,c:'#6ff6f0',v:3.05,knock:26},
{n:'Hand Cannon',d:38,r:.48,s:930,m:7,rl:1.5,sp:.025,p:1,rg:620,c:'#e5b86f',v:3.25},
{n:'Buzz SMG',d:7,r:.062,s:650,m:40,rl:1.7,sp:.16,p:1,rg:390,c:'#62c8f2',v:2.4},
{n:'Double Tap',d:7,r:.92,s:560,m:8,rl:2.0,sp:.24,p:10,rg:270,c:'#ffb451',v:2.85},
{n:'Burst AR',d:13,r:.34,s:810,m:30,rl:1.8,sp:.055,p:3,rg:700,c:'#8fb9db',v:3.25}
];
const mainPulse=[
 {...mainBase[0],n:'Pulse Pistol',d:15,r:.28,s:680,m:13,sp:.035,c:'#42efff',v:1.35,pulse:true,perk:'shieldSiphon'},
 {...mainBase[1],n:'Pulse SMG',d:8.5,r:.078,s:650,m:28,rl:1.45,sp:.11,c:'#42efff',v:2.1,pulse:true,perk:'ramp'},
 {...mainBase[2],n:'Pulse Scattergun',d:9,r:.76,s:590,m:6,rl:1.95,sp:.29,p:6,c:'#ff4bc8',v:2.55,pulse:true,perk:'closeBurst'},
 {...mainBase[3],n:'Pulse Assault Rifle',d:17,r:.155,s:830,m:24,rl:1.75,sp:.047,c:'#42efff',v:3.05,pulse:true,perk:'overcharge'},
 {...mainBase[4],n:'Pulse Longshot',d:68,r:1.22,s:1500,m:4,rl:2.4,sp:0,c:'#ff4bc8',v:2.9,pulse:true,perk:'pierce',knock:12},
 {...mainBase[5],n:'Pulsewave Rifle',d:13,r:.125,s:820,m:24,rl:1.85,sp:.03,c:'#42efff',v:3.1,pulse:true,perk:'chain'},
 {...mainBase[6],n:'Pulse Flint',d:50,r:.68,s:1100,m:1,rl:1.4,sp:.016,c:'#ff4bc8',v:3.25,pulse:true,perk:'backblast',knock:130,selfKnock:60},
 {...mainBase[7],n:'Pulse Outlaw',d:32,r:.59,s:1030,m:6,rl:1.7,sp:.02,c:'#42efff',v:3.1,pulse:true,perk:'mark'},
 {...mainBase[8],n:'Pulse Scout',d:24,r:.32,s:1100,m:10,rl:1.7,sp:.014,c:'#42efff',v:3.3,pulse:true,perk:'steady'},
 {...mainBase[9],n:'Pulse Blaster',d:24,r:.38,s:610,m:10,rl:1.55,sp:.01,c:'#ff4bc8',v:3.1,pulse:true,perk:'repulse',knock:48},
 {...mainBase[10],n:'Pulse Hand Cannon',d:36,r:.45,s:970,m:7,rl:1.55,sp:.023,c:'#ff4bc8',v:3.2,pulse:true,perk:'shieldbreak'},
 {...mainBase[11],n:'Pulse Buzz SMG',d:6.5,r:.058,s:690,m:38,rl:1.75,sp:.15,c:'#42efff',v:2.45,pulse:true,perk:'heat'},
 {...mainBase[12],n:'Pulse Double Tap',d:6.5,r:.88,s:590,m:8,rl:2.05,sp:.23,p:10,c:'#ff4bc8',v:2.8,pulse:true,perk:'echo'},
 {...mainBase[13],n:'Pulse Burst AR',d:12.5,r:.32,s:840,m:27,rl:1.85,sp:.052,p:3,c:'#42efff',v:3.2,pulse:true,perk:'ion'}
];
const mainBoss=[
  {n:'Warden Core',d:31,r:.26,s:850,m:22,rl:1.55,sp:.025,p:1,rg:650,c:'#42efff',v:3.7,pulse:true,bossOnly:true,perk:'bossArc'},
  {n:'Ravager Driver',d:12,r:.09,s:760,m:36,rl:1.7,sp:.1,p:2,rg:460,c:'#ff4bc8',v:3.45,pulse:true,bossOnly:true,perk:'bossRift'},
  {n:'Oracle Lance',d:59,r:.95,s:1350,m:5,rl:2.15,sp:.005,p:1,rg:1050,c:'#9d8cff',v:3.85,pulse:true,bossOnly:true,perk:'bossPierce'}
 ];
const pulseSplash={n:'Pulse Splash',d:0,r:.62,s:490,m:3,rl:0,sp:0,p:1,rg:500,c:'#cb62ff',v:.45,pulse:true,pulseSplash:true,id:'pulse-splash',icon:'PulseSplash.png',modes:['br'],spawnWeight:5};
const rouletteKnife={id:'roulette-knife',n:'Combat Knife',icon:null,type:'melee',damage:52,reach:76,cooldown:.48,cone:.92,modes:['roulette'],spawnWeight:0,rouletteOrder:14};
const gn=(n,d,r,s,m,rl,sp,p,rg,c,v,g,bu)=>({n,d,r,s,m,rl,sp,p,rg,c,v,g,bu});
const ogWeapons=[
gn('Pistol',16,.3,640,12,1,.04,1,520,'#ddd',1,[0,22,5,0,0,0]),gn('SMG',9,.085,620,30,1.4,.12,1,430,'#4dc9ff',2,[0,27,7,15,0,0]),
gn('Shotgun',10,.8,560,6,1.9,.3,6,260,'#ff9f1c',2.5,[4,29,7,0,0,0]),gn('Rifle',18,.16,800,25,1.7,.05,1,680,'#5be35b',3,[3,33,6,0,0,0]),
gn('Sniper',75,1.3,1400,4,2.3,0,1,1100,'#d26bff',2.8,[2,42,5,0,18,0]),gn('Hammerhead',34,.5,760,6,2,.02,1,560,'#e8c46a',2.2,[0,24,5,0,0,1]),
gn('Stinger',7,.075,600,24,1.3,.18,1,330,'#ff7aa8',1.6,[0,20,5,10,0,0]),gn('Boomstick',9,1,540,2,2,.26,9,220,'#d98a4a',2.4,[4,30,7,0,0,2]),
gn('Slugger',52,.95,900,5,2.4,.03,1,400,'#c0c0ff',2.6,[4,31,7,0,0,0]),gn('Pulse Carbine',12,.5,900,24,1.8,.04,1,600,'#6cf0ff',2.9,[2,31,6,13,0,0],3),
gn('Marksman',32,.4,1100,10,2.2,.01,1,900,'#9be22b',3.1,[3,36,5,0,12,0]),gn('Frontier',28,.55,900,8,2.6,.02,1,700,'#d6b36a',2.7,[4,34,5,0,0,0]),
gn('Rattler',10,.11,700,50,3.6,.12,1,550,'#c8c8d8',3,[0,31,7,0,0,3]),gn('Arc Rifle',10,.11,1000,40,2.2,.05,1,620,'#b36bff',3,[2,32,6,0,0,0]),
gn('Splitter',8,.35,650,18,1.6,.14,3,400,'#4ff0a0',2.2,[0,26,6,0,0,0])];
const baseWeights=[.046,.14,.151,.186,.082,.081,.058,.105,.093,.035,.005,.006,.006,.006];
const baseIds=['pistol','smg','shotgun','assault-rifle','sniper','pulse-rifle','flint-knock','the-outlaw','scout-dmr','pulse-blaster','hand-cannon','buzz-smg','double-tap','burst-ar'];
const baseIcons=['Pistol.png','SMG.png','Shotgun.png','AR.png','Sniper.png','PulseRifle.png','Flint-Knock.png','TheOutlaw.png','Scout DMR.png','Pulse Blaster.png','Hand Cannon.png','Buzz SMG.png','DoubleTap.png','BurstAR.png'];
const rouletteOrderByBaseIndex={9:0,4:1,10:2,6:3,7:4,8:5,13:6,5:7,3:8,12:9,2:10,11:11,1:12,0:13};
mainBase.forEach((w,i)=>Object.assign(w,{id:baseIds[i],icon:baseIcons[i],modes:['br','box','roulette'],spawnWeight:baseWeights[i]*81,rouletteOrder:rouletteOrderByBaseIndex[i]??null,guaranteedSpawn:i>=7&&i<=11}));
const pulseIds=['pulse-pistol','pulse-smg','pulse-scattergun','pulse-assault-rifle','pulse-longshot','pulsewave-rifle','pulse-flint','pulse-outlaw','pulse-scout','pulse-blaster','pulse-hand-cannon','pulse-buzz-smg','pulse-double-tap','pulse-burst-ar'];
const pulseIcons=['Pistol.png','SMG.png','Shotgun.png','AR.png','Sniper.png','PulseRifle.png','Flint-Knock.png','PulseOutlaw.png','PulseScout.png','PulseBlaster.png','PulseHandCannon.png','PulseBuzzSMG.png','PulseDoubleTap.png','PulseBurstAR.png'];
mainPulse.forEach((w,i)=>Object.assign(w,{id:pulseIds[i],icon:pulseIcons[i],modes:['br','box'],spawnWeight:1}));
mainBoss.forEach((w,i)=>Object.assign(w,{id:['warden-core','ravager-driver','oracle-lance'][i],icon:['WardenCore.png','PulseBlaster.png','WardenCore.png'][i],modes:['br'],spawnWeight:0,bossOnly:true}));
ogWeapons.forEach((w,i)=>Object.assign(w,{id:['og-pistol','og-smg','og-shotgun','og-rifle','og-sniper','og-hammerhead','og-stinger','og-boomstick','og-slugger','og-pulse-carbine','og-marksman','og-frontier','og-rattler','og-arc-rifle','og-splitter'][i],icon:['Pistol.png','SMG.png','Shotgun.png','AR.png','Sniper.png','Hand Cannon.png','Buzz SMG.png','Shotgun.png','Sniper.png','PulseRifle.png','Scout DMR.png','TheOutlaw.png','Buzz SMG.png','PulseBlaster.png','BurstAR.png'][i],modes:['og'],spawnWeight:1}));
const all=[...mainBase,...mainPulse,...mainBoss,pulseSplash];all.forEach((w,i)=>w.index=i);
const byId=Object.fromEntries(all.concat([rouletteKnife]).map(w=>[w.id,w]));
const rouletteOrder=mainBase.filter(w=>w.modes.includes('roulette')&&Number.isInteger(w.rouletteOrder)).sort((a,b)=>a.rouletteOrder-b.rouletteOrder).map(w=>w.index).concat(['knife']);
function forMode(mode,game='main'){const src=game==='og'?ogWeapons:all;return src.filter(w=>Array.isArray(w.modes)&&w.modes.includes(mode))}
function pickIndex(mode='br',rng=Math.random){const pool=all.filter(w=>w.modes.includes(mode)&&w.spawnWeight>0),total=pool.reduce((n,w)=>n+w.spawnWeight,0);if(!pool.length||!total)return 0;let roll=Math.max(0,Math.min(.999999999,rng()))*total;for(const w of pool){roll-=w.spawnWeight;if(roll<0)return w.index}return pool[pool.length-1].index}
root.PR_WEAPON_CATALOG={main:{base:mainBase,pulse:mainPulse,boss:mainBoss,special:[pulseSplash],all,rouletteKnife,rouletteOrder},og:ogWeapons,byId,forMode,pickIndex};
})(window);
