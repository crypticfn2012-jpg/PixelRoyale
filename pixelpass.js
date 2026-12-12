/* PixelRoyale account progression, rotating challenges and 100-tier PixelPass. */
(function () {
"use strict";
const LEVELS=100,PREMIUM_PRICE=8000,tierXP=n=>250+(n-1)*18;
const {TITLES,BANNERS,EMOTES}=window.PR_COSMETICS;
const DAILY=[
{type:"elims",title:"First Contact",desc:"Eliminate 2 opponents",goal:2,xp:150,coins:120},
{type:"elims",title:"Clear the Area",desc:"Get 4 eliminations",goal:4,xp:230,coins:180},
{type:"elims",title:"Hot Drop",desc:"Get 5 eliminations",goal:5,xp:280,coins:210},
{type:"builds",title:"Build Smart",desc:"Place 10 walls",goal:10,xp:150,coins:120},
{type:"builds",title:"Quick Cover",desc:"Place 15 walls",goal:15,xp:190,coins:150},
{type:"builds",title:"Fortify",desc:"Place 20 walls",goal:20,xp:240,coins:180},
{type:"seconds",title:"Stay in the Fight",desc:"Spend 5 minutes in matches",goal:300,xp:180,coins:140},
{type:"seconds",title:"Island Time",desc:"Spend 7 minutes in matches",goal:420,xp:220,coins:170},
{type:"seconds",title:"Keep Moving",desc:"Spend 4 minutes in matches",goal:240,xp:160,coins:125},
{type:"games",title:"Drop In",desc:"Finish 2 matches",goal:2,xp:170,coins:130},
{type:"games",title:"Back for More",desc:"Finish 3 matches",goal:3,xp:220,coins:165},
{type:"games",title:"Warm Up",desc:"Finish 1 match",goal:1,xp:120,coins:90},
{type:"wins",title:"Take the Crown",desc:"Win a match",goal:1,xp:300,coins:240},
{type:"wins",title:"Royal Run",desc:"Win 2 matches",goal:2,xp:420,coins:320},
{type:"top10",title:"Top Ten",desc:"Finish in the top 10",goal:1,xp:200,coins:160},
{type:"top10",title:"Consistent Contender",desc:"Reach the top 10 twice",goal:2,xp:300,coins:225},
{type:"xp",title:"Earn Your Stripes",desc:"Earn 200 account XP",goal:200,xp:180,coins:140},
{type:"xp",title:"Progress Report",desc:"Earn 300 account XP",goal:300,xp:230,coins:175},
{type:"xp",title:"XP Collector",desc:"Earn 400 account XP",goal:400,xp:280,coins:210},
{type:"elims",title:"Target Practice",desc:"Eliminate 3 opponents",goal:3,xp:190,coins:150},
{type:"builds",title:"Builder's Instinct",desc:"Place 12 walls",goal:12,xp:170,coins:135},
{type:"seconds",title:"Long Haul",desc:"Spend 6 minutes in matches",goal:360,xp:200,coins:155},
{type:"games",title:"Three's a Crowd",desc:"Finish 3 matches",goal:3,xp:230,coins:175},
{type:"top10",title:"Survivor's Route",desc:"Reach the top 10 once",goal:1,xp:210,coins:165},
{type:"wins",title:"One More Win",desc:"Win a match",goal:1,xp:290,coins:225},
{type:"xp",title:"Signal Hunter",desc:"Earn 250 account XP",goal:250,xp:210,coins:160}
];
const WEEKLY=[
{type:"elims",title:"Elimination Run",desc:"Get 15 eliminations",goal:15,xp:500,coins:350},
{type:"elims",title:"Island Threat",desc:"Get 25 eliminations",goal:25,xp:680,coins:480},
{type:"elims",title:"Veteran Fighter",desc:"Get 35 eliminations",goal:35,xp:820,coins:580},
{type:"builds",title:"Builder's Week",desc:"Place 45 walls",goal:45,xp:430,coins:325},
{type:"builds",title:"Fortress Engineer",desc:"Place 70 walls",goal:70,xp:600,coins:440},
{type:"builds",title:"Construction Crew",desc:"Place 90 walls",goal:90,xp:720,coins:520},
{type:"seconds",title:"Island Regular",desc:"Spend 30 minutes in matches",goal:1800,xp:550,coins:400},
{type:"seconds",title:"Time Served",desc:"Spend 45 minutes in matches",goal:2700,xp:700,coins:500},
{type:"seconds",title:"All Week Long",desc:"Spend 60 minutes in matches",goal:3600,xp:850,coins:600},
{type:"games",title:"Battle-Hardened",desc:"Finish 8 matches",goal:8,xp:480,coins:350},
{type:"games",title:"No Days Off",desc:"Finish 12 matches",goal:12,xp:650,coins:470},
{type:"games",title:"Full Schedule",desc:"Finish 15 matches",goal:15,xp:760,coins:550},
{type:"wins",title:"Royal Champion",desc:"Win 3 matches",goal:3,xp:700,coins:500},
{type:"wins",title:"Winning Streak",desc:"Win 5 matches",goal:5,xp:900,coins:650},
{type:"top10",title:"Consistent Contender",desc:"Reach the top 10 five times",goal:5,xp:560,coins:425},
{type:"top10",title:"Survival Specialist",desc:"Reach the top 10 eight times",goal:8,xp:760,coins:550},
{type:"xp",title:"Weekly Progress",desc:"Earn 1,500 account XP",goal:1500,xp:600,coins:450},
{type:"xp",title:"XP Marathon",desc:"Earn 2,500 account XP",goal:2500,xp:800,coins:575},
{type:"elims",title:"Pulse Patrol",desc:"Get 20 eliminations",goal:20,xp:600,coins:440},
{type:"builds",title:"Cover Specialist",desc:"Place 55 walls",goal:55,xp:520,coins:390},
{type:"seconds",title:"Lasting Presence",desc:"Spend 40 minutes in matches",goal:2400,xp:650,coins:475},
{type:"games",title:"Queue Regular",desc:"Finish 10 matches",goal:10,xp:560,coins:410}
];
const FS=[3,11,19,27,35,43,49],FH=[4,12,20,28,36,44,50],FT=[6,14,22,30,38,46],FTitle=[2,10,18,26,34,42],FB=[7,15,23,31,39,47],FE=[5,13,21,29,37,45],FX=[8,16,24,32,40,48];
const PS=[2,10,18,26,34,42,50],PH=[4,12,20,28,36,44],PT=[6,14,22,30,38,46],PTitle=[3,11,19,27,35,43],PB=[5,13,21,29,37,45],PE=[7,15,23,31,39,47],PX=[8,16,24,32,40,48];
let activePage="pass",activeTrack="free",adBusy=false,timeCarry=0,survivalCarry=0,saveCarry=0,lastBuildXpAt=0,toastTimer=0;
function state(){
if(!S.progression||typeof S.progression!=="object")S.progression={};
const p=S.progression;p.xp=Math.max(0,Number(p.xp)||0);if(p.passXP===undefined||p.passXP===null||!Number.isFinite(Number(p.passXP)))p.passXP=p.xp;p.passXP=Math.max(0,Number(p.passXP)||0);p.premium=!!p.premium;p.premiumAds=Math.max(0,Math.min(20,Math.floor(Number(p.premiumAds)||0)));if(p.premiumAds>=20)p.premium=true;p.adBonusReadyAt=Math.max(0,Number(p.adBonusReadyAt)||0);
p.freeClaims=Array.isArray(p.freeClaims)?p.freeClaims:[];p.premiumClaims=Array.isArray(p.premiumClaims)?p.premiumClaims:[];p.xpBoosts=Math.max(0,Number(p.xpBoosts)||0);p.boostActive=!!p.boostActive;
p.ownedTitles=Array.isArray(p.ownedTitles)&&p.ownedTitles.length?p.ownedTitles:["Rookie"];p.equippedTitle=p.ownedTitles.includes(p.equippedTitle)?p.equippedTitle:"Rookie";
p.ownedBanners=Array.isArray(p.ownedBanners)&&p.ownedBanners.length?p.ownedBanners:["default"];p.equippedBanner=p.ownedBanners.includes(p.equippedBanner)?p.equippedBanner:"default";
p.ownedEmotes=Array.isArray(p.ownedEmotes)&&p.ownedEmotes.length?p.ownedEmotes:["gg"];p.equippedEmote=p.ownedEmotes.includes(p.equippedEmote)?p.equippedEmote:"gg";
if(!p.ownedTitles.includes("Rookie"))p.ownedTitles.unshift("Rookie");if(!p.ownedBanners.includes("default"))p.ownedBanners.unshift("default");if(!p.ownedEmotes.includes("gg"))p.ownedEmotes.unshift("gg");return p}
function dailyKey(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function weeklyKey(){const d=new Date(),u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));u.setUTCDate(u.getUTCDate()+4-(u.getUTCDay()||7));const y=new Date(Date.UTC(u.getUTCFullYear(),0,1));return u.getUTCFullYear()+"-W"+String(Math.ceil((((u-y)/86400000)+1)/7)).padStart(2,"0")}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
function tasks(pool,key,count,exclude){
let seed=hash(key)||1;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const blocked=new Set((exclude||[]).map(t=>typeof t==="string"?t:t&&t.title).filter(Boolean));
const shuffled=pool.slice();
for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
let chosen=shuffled.filter(t=>!blocked.has(t.title)).slice(0,count);
if(chosen.length<count)chosen=chosen.concat(shuffled.filter(t=>!chosen.includes(t))).slice(0,count);
return{key:key,tasks:chosen.map((t,i)=>({id:key+"-"+i,type:t.type,title:t.title,description:t.desc,goal:t.goal,xp:t.xp,coins:t.coins,progress:0,claimed:false,notified:false}))}
}
function cleanTask(t){const goal=Math.max(1,Number(t.goal)||1);return{id:String(t.id||""),type:String(t.type||"games"),title:String(t.title||"Challenge"),description:String(t.description||""),goal:goal,xp:Math.max(0,Number(t.xp)||0),coins:Math.max(0,Number(t.coins)||0),progress:Math.max(0,Math.min(goal,Number(t.progress)||0)),claimed:!!t.claimed,notified:!!t.notified}}
function init(){
const p=state(),d=dailyKey(),w=weeklyKey();
if(!p.daily||p.daily.key!==d||!Array.isArray(p.daily.tasks)){
const previous=p.daily&&Array.isArray(p.daily.tasks)?p.daily.tasks.map(t=>t&&t.title).filter(Boolean):[];
p.daily=tasks(DAILY,d,3,previous);
}
if(!p.weekly||p.weekly.key!==w||!Array.isArray(p.weekly.tasks)){
const previous=p.weekly&&Array.isArray(p.weekly.tasks)?p.weekly.tasks.map(t=>t&&t.title).filter(Boolean):[];
p.weekly=tasks(WEEKLY,w,5,previous);
}
p.daily.tasks=p.daily.tasks.map(cleanTask);p.weekly.tasks=p.weekly.tasks.map(cleanTask);refreshMenu();save()
}
function accountInfo(xp){let left=Math.max(0,Number(xp)||0),level=1,needed=100;while(level<200&&left>=needed){left-=needed;level++;needed=100+(level-1)*35}return{level:level,into:left,needed:needed,progress:Math.min(1,left/needed)}}
function passInfo(xp){let left=Math.max(0,Number(xp)||0),unlocked=0;while(unlocked<LEVELS&&left>=tierXP(unlocked+1)){left-=tierXP(unlocked+1);unlocked++}if(unlocked>=LEVELS)return{unlocked:LEVELS,into:0,needed:1,progress:1,complete:true};const need=tierXP(unlocked+1);return{unlocked:unlocked,into:left,needed:need,progress:Math.min(1,left/need),complete:false}}
function notify(message,good){let el=document.getElementById("prProgressToast");if(!el){el=document.createElement("div");el.id="prProgressToast";el.setAttribute("role","status");document.body.appendChild(el)}el.className=good===false?"pr-toast pr-toast-warn":"pr-toast";el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>{if(el)el.classList.remove("show")},2600)}
function bump(type,amount,quiet){const p=state();let changed=false,reached=false;[p.daily,p.weekly].forEach(set=>{if(!set||!Array.isArray(set.tasks))return;set.tasks.forEach(t=>{if(t.type!==type||t.claimed||t.progress>=t.goal)return;const before=t.progress;t.progress=Math.min(t.goal,t.progress+Math.max(0,Number(amount)||0));if(t.progress!==before)changed=true;if(t.progress>=t.goal&&!t.notified){t.notified=true;reached=true;if(!quiet)notify("Challenge complete: "+t.title+" — claim your reward.",true)}})});if(changed)updateChallengeUI();return{changed:changed,reached:reached}}
function awardXP(amount,reason,fromMatch){const p=state();let gained=Math.max(0,Math.round(Number(amount)||0));if(!gained)return 0;const oldLevel=accountInfo(p.xp).level,boosted=!!(fromMatch&&p.boostActive);if(boosted)gained=Math.round(gained*1.5);p.xp+=gained;p.passXP+=gained;const newLevel=accountInfo(p.xp).level,levelsGained=Math.max(0,newLevel-oldLevel),levelCoins=levelsGained*100;if(levelCoins)S.coins+=levelCoins;bump("xp",gained,true);save();refreshMenu();if(reason!=="Build"||levelsGained)notify((levelsGained?"LEVEL UP · LEVEL "+newLevel+" · +"+levelCoins+" COINS · ":"")+"+"+gained+" XP"+(reason?" · "+reason:"")+(boosted?" · BOOSTED":""),true);return gained}
function startMatch(){const p=state();timeCarry=0;survivalCarry=0;saveCarry=0;if(G&&Array.isArray(G.P))G.P.forEach(player=>{player.overlordKills=0;player.overlordStage=1});p.boostActive=p.xpBoosts>0;if(p.boostActive){p.xpBoosts--;save();notify("XP Boost activated: +50% match XP",true)}}
function finishMatch(info){const p=state();info=info||{};const box=info.mode==="box",kills=Math.max(0,Number(info.kills)||0),duration=Math.max(0,Number(info.duration)||0),win=!!info.win,place=Math.max(1,Number(info.place)||20);const xp=box?80+kills*28+(win?140:0):70+kills*25+Math.max(0,24-place)*7+(win?160:0)+Math.min(80,Math.floor(duration/30)*4);awardXP(xp,win?"Victory":box?"Box Fights":"Match complete",true);bump("games",1,true);if(win)bump("wins",1,true);if(!box&&place<=10)bump("top10",1,true);p.boostActive=false;save();refreshMenu();updateChallengeUI()}
function onEvent(type,amount){const r=bump(type,amount,false);if(r.changed){if(r.reached)save();else saveCarry++;if(saveCarry>=10){saveCarry=0;save()}}}
function onBuild(){onEvent("builds",1);const now=Date.now();if(now-lastBuildXpAt>=2200){lastBuildXpAt=now;awardXP(3,"Build",true)}}
function onUpdate(dt){ensureEmoteButton();pollEmotePad();if(!G||!G.run||G.over||G.paused||!Number.isFinite(dt)||dt<=0)return;timeCarry+=Math.min(.1,dt);while(timeCarry>=1){timeCarry--;bump("seconds",1,true);if(window.PR_COSMETICS&&typeof ensureDailyPlaytimeRewards==="function")ensureDailyPlaytimeRewards();saveCarry++;if(G.mode!=="box"&&++survivalCarry>=60){survivalCarry=0;awardXP(12,"Survival",true)}if(saveCarry>=10){saveCarry=0;save()}}}
const PASS_SECTIONS=[
{name:"First Contact",sub:"The island is calling.",accent:"#68dff1"},
{name:"Street Legends",sub:"Earn your place in the district.",accent:"#ed725e"},
{name:"Neon District",sub:"Light up the city grid.",accent:"#d55cff"},
{name:"Wasteland",sub:"Built from what remains.",accent:"#c99a5d"},
{name:"Shadow Protocol",sub:"Move unseen. Strike first.",accent:"#777baf"},
{name:"Overdrive",sub:"Push beyond the limit.",accent:"#ff8c45"},
{name:"Elite Division",sub:"Only the best make the cut.",accent:"#e6c77a"},
{name:"Glitch Reality",sub:"The simulation is breaking.",accent:"#71f0d2"},
{name:"Final Frontier",sub:"The last expedition begins.",accent:"#80a9e8"},
{name:"Ultimate Evolution",sub:"Become something greater.",accent:"#a86cff"}
];
const PASS_SPECIAL=[
{offset:3,kind:"title",index:12},{offset:7,kind:"banner",index:13},
{offset:3,kind:"banner",index:14},{offset:7,kind:"emote",index:13},
{offset:3,kind:"emote",index:14},{offset:7,kind:"title",index:13},
{offset:3,kind:"title",index:14},{offset:7,kind:"banner",index:15},
{offset:3,kind:"banner",index:16},{offset:7,kind:"emote",index:15},
{offset:3,kind:"emote",index:16},{offset:7,kind:"title",index:15},
{offset:3,kind:"title",index:16},{offset:7,kind:"banner",index:17},
{offset:3,kind:"banner",index:18},{offset:7,kind:"emote",index:17},
{offset:3,kind:"emote",index:18},{offset:7,kind:"title",index:17},
{offset:3,kind:"title",index:18},{offset:7,kind:"banner",index:19}
];
function passReward(level){
 const section=Math.floor((level-1)/10),offset=(level-1)%10+1;
 if(offset===10)return{kind:"skin",index:32+section,exclusive:true};
 const special=PASS_SPECIAL[section*2+(offset===3?0:1)];
 if(offset===3||offset===7)return{kind:special.kind,index:special.index,exclusive:true};
 if(offset===1||offset===6)return{kind:"hat",index:26+section*2+(offset===6?1:0),exclusive:true};
 if(offset===4)return{kind:"build",index:18+section,exclusive:true};
 return{kind:"coins",amount:(offset===2?90:offset===5?130:offset===8?180:240)+section*45};
}
function reward(level,track){
 if(track!=="premium")return passReward(level);
 let i;
 if(level===50)return{kind:"skin",index:16};
 if((i=PS.indexOf(level))>=0)return{kind:"skin",index:9+i};
 if((i=PH.indexOf(level))>=0)return{kind:"hat",index:9+i};
 if((i=PT.indexOf(level))>=0)return{kind:"trail",index:8+i};
 if((i=PTitle.indexOf(level))>=0)return{kind:"title",index:6+i};
 if((i=PB.indexOf(level))>=0)return{kind:"banner",index:7+i};
 if((i=PE.indexOf(level))>=0)return{kind:"emote",index:7+i};
 if(PX.includes(level))return{kind:"boost",amount:1};
 return{kind:"coins",amount:150+level*30};
}
function rewardName(r){if(r.kind==="coins")return r.amount+" Coins";if(r.kind==="boost")return"XP Boost · +50% match XP";if(r.kind==="skin")return"Skin · "+((SK[r.index]&&SK[r.index][0])||"Special Skin");if(r.kind==="hat")return"Headwear · "+((HT[r.index]&&HT[r.index][0])||"Special Headwear");if(r.kind==="trail")return"Trail · "+((TR[r.index]&&TR[r.index][0])||"Special Trail");if(r.kind==="build")return"Build style · "+((WL[r.index]&&WL[r.index][0])||"Special Build");if(r.kind==="title")return"Title · "+(TITLES[r.index]||"Royal Title");if(r.kind==="banner")return"Profile banner · "+((BANNERS[r.index]&&BANNERS[r.index].name)||"Special Banner");if(r.kind==="emote")return"Quick emote · "+((EMOTES[r.index]&&EMOTES[r.index].name)||"Special Emote");return"PixelPass reward"}
function applyReward(r,level){const p=state();if(r.kind==="coins"){S.coins+=r.amount;return r.amount+" coins added"}if(r.kind==="boost"){p.xpBoosts+=r.amount||1;return"XP Boost added to your inventory"}
if(r.kind==="skin"){if(S.own[r.index]){const n=100+level*3;S.coins+=n;return"Already owned — converted to "+n+" coins"}S.own[r.index]=1;return(SK[r.index]&&SK[r.index][0]||"Skin")+" unlocked"}
if(r.kind==="build"){if(S.ow[r.index]){S.coins+=100+level*2;return"Already owned — converted to coins"}S.ow[r.index]=1;return(WL[r.index]&&WL[r.index][0]||"Build style")+" unlocked"}
if(r.kind==="hat"){if(S.oh[r.index]){const n=90+level*2;S.coins+=n;return"Already owned — converted to "+n+" coins"}S.oh[r.index]=1;return(HT[r.index]&&HT[r.index][0]||"Headwear")+" unlocked"}
if(r.kind==="trail"){if(S.ot[r.index]){const n=80+level*2;S.coins+=n;return"Already owned — converted to "+n+" coins"}S.ot[r.index]=1;return(TR[r.index]&&TR[r.index][0]||"Trail")+" unlocked"}
if(r.kind==="title"){const v=TITLES[r.index];if(!v)return"Reward delivered";if(p.ownedTitles.includes(v)){S.coins+=120;return"Title duplicate — 120 coins added"}p.ownedTitles.push(v);return"Title unlocked: "+v}
if(r.kind==="banner"){const v=BANNERS[r.index];if(!v)return"Reward delivered";if(p.ownedBanners.includes(v.id)){S.coins+=100;return"Banner duplicate — 100 coins added"}p.ownedBanners.push(v.id);return"Banner unlocked: "+v.name}
if(r.kind==="emote"){const v=EMOTES[r.index];if(!v)return"Reward delivered";if(p.ownedEmotes.includes(v.id)){S.coins+=90;return"Emote duplicate — 90 coins added"}p.ownedEmotes.push(v.id);return"Emote unlocked: "+v.name}return"Reward delivered"}
function claim(track,level){const p=state();level=Number(level);const premium=track==="premium",claims=premium?p.premiumClaims:p.freeClaims;if(!Number.isInteger(level)||level<1||level>LEVELS||passInfo(p.passXP).unlocked<level)return notify("Earn more PixelPass XP to unlock this tier.",false);if(premium&&!p.premium)return notify("Unlock the premium track first.",false);if(claims.includes(level))return notify("That reward has already been claimed.",false);const msg=applyReward(reward(level,track),level);claims.push(level);save();refreshMenu();render("pass");notify(msg,true);if(typeof ui==="function")ui()}
function unlockPremiumCoins(){const p=state();if(p.premium)return;if(S.coins<PREMIUM_PRICE)return notify("You need "+PREMIUM_PRICE.toLocaleString()+" coins to unlock Premium.",false);S.coins-=PREMIUM_PRICE;p.premium=true;save();refreshMenu();render("pass");notify("PixelPass Premium unlocked!",true);if(typeof ui==="function")ui()}
function onRewardedAdComplete(){const p=state(),wasPremium=p.premium;p.premiumAds=Math.min(20,p.premiumAds+1);const unlockedNow=!wasPremium&&p.premiumAds>=20;if(unlockedNow)p.premium=true;save();refreshMenu();if(typeof ui==="function")ui();const panel=document.getElementById("pl");if(panel&&!panel.classList.contains("h")&&activePage==="pass")render("pass");if(unlockedNow)notify("PixelPass Premium unlocked after 20 completed rewarded ads!",true);return{count:p.premiumAds,unlocked:unlockedNow,premium:p.premium}}
function watchPremiumAd(){const p=state(),alreadyPremium=p.premium;if(adBusy)return;const wait=Math.max(0,p.adBonusReadyAt-Date.now());if(wait>0)return notify("Your next rewarded XP Boost is available in "+cooldownLabel(wait)+".",false);if(!window.CrazyGames||!window.CrazyGames.SDK||!window.CrazyGames.SDK.ad||typeof window.CrazyGames.SDK.ad.requestAd!=="function"){notify("Rewarded ads aren't available here. Premium can still be unlocked with coins.",false);return}if(typeof sdkReady!=="undefined"&&!sdkReady){notify("The CrazyGames SDK isn't ready yet. Try again or use coins.",false);return}adBusy=true;render("pass");Promise.resolve(typeof ad==="function"?ad("rewarded"):false).then(ok=>{const current=state();if(ok){current.xpBoosts++;current.adBonusReadyAt=Date.now()+180000;save();notify(!alreadyPremium&&current.premium?"PixelPass Premium unlocked! +1 XP Boost added.":"Rewarded ad complete: +1 XP Boost · Premium progress "+current.premiumAds+"/20.",true)}else notify("No reward was granted because the ad did not complete.",false)}).catch(()=>notify("The ad could not be completed. No reward was added.",false)).finally(()=>{adBusy=false;refreshMenu();render("pass")})}
function claimChallenge(which,index){const p=state(),set=which==="weekly"?p.weekly:p.daily,t=set&&set.tasks&&set.tasks[index];if(!t||t.claimed||t.progress<t.goal)return;t.claimed=true;S.coins+=t.coins;awardXP(t.xp,which==="weekly"?"Weekly challenge":"Daily challenge",false);save();refreshMenu();updateChallengeUI();notify("Claimed: +"+t.coins+" coins and "+t.xp+" XP.",true);if(typeof ui==="function")ui()}
function equip(kind,value){const p=state();if(kind==="title"&&p.ownedTitles.includes(value))p.equippedTitle=value;else if(kind==="banner"&&p.ownedBanners.includes(value))p.equippedBanner=value;else if(kind==="emote"&&p.ownedEmotes.includes(value))p.equippedEmote=value;else return notify("Unlock that cosmetic before equipping it.",false);save();refreshMenu();const panel=document.getElementById("pc");if(panel&&panel.classList.contains("pixelpass-panel"))render("pass");notify("Cosmetic equipped.",true)}
function bannerColor(){const b=BANNERS.find(x=>x.id===state().equippedBanner);return b?b.color:BANNERS[0].color}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
function bar(pct){return'<div class="pp-meter"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></div>'}
function cooldownLabel(ms){const seconds=Math.max(0,Math.ceil(ms/1000));return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")}
function nav(){return'<div class="pp-tabs"><button class="b '+(activePage==="pass"?"":"g")+'" data-pp-action="page" data-page="pass">PIXELPASS</button><button class="b '+(activePage==="challenges"?"":"g")+'" data-pp-action="page" data-page="challenges">DAILY &amp; WEEKLY</button></div>'}
function selector(kind,owned,current,label){const opts=owned.map(id=>{let name=id;if(kind==="banner"){const b=BANNERS.find(v=>v.id===id);name=b?b.name:id}if(kind==="emote"){const e=EMOTES.find(v=>v.id===id);name=e?e.name:id}return'<option value="'+esc(id)+'" '+(id===current?"selected":"")+'>'+esc(name)+'</option>'}).join("");return'<label class="pp-equip"><span>'+label+'</span><select data-pp-equip="'+kind+'">'+opts+'</select></label>'}
function icon(r){return{coins:"◉",boost:"XP",skin:"●",hat:"♛",trail:"〰",title:"T",banner:"▰",emote:"☺"}[r.kind]||"★"}
function renderPass(){
 const p=state(),a=accountInfo(p.xp),pass=passInfo(p.passXP),premium=activeTrack==="premium",claims=premium?p.premiumClaims:p.freeClaims;
 activeSection=Math.max(0,Math.min(9,activeSection));const first=activeSection*10+1,last=first+9,section=PASS_SECTIONS[activeSection];
 if(selectedTier<first||selectedTier>last)selectedTier=Math.max(first,Math.min(last,pass.unlocked+1));
 const selected=reward(selectedTier,activeTrack),selectedClaimed=claims.includes(selectedTier),selectedUnlocked=pass.unlocked>=selectedTier;
 const tierCards=Array.from({length:10},(_,i)=>{
  const n=first+i,r=reward(n,activeTrack),unlocked=pass.unlocked>=n,claimed=claims.includes(n),major=r.kind==="skin",isSelected=n===selectedTier;
  const status=claimed?"CLAIMED":unlocked?(premium&&!p.premium?"PREMIUM LOCKED":"AVAILABLE"):"LOCKED";
  return '<article class="pp-node '+(unlocked?'is-unlocked ':'')+(claimed?'is-claimed ':'')+(isSelected?'is-selected ':'')+(major?'is-major':'')+'"><button class="pp-node-select" data-pp-action="select-tier" data-level="'+n+'" aria-label="Preview tier '+n+'"><span class="pp-node-number">'+String(n).padStart(2,"0")+'</span><span class="pp-node-art pp-art-'+r.kind+'">'+(major?'✦':icon(r))+'</span><strong>'+esc(rewardName(r))+'</strong><small>'+status+'</small></button><button class="pp-node-claim" data-pp-action="claim" data-track="'+activeTrack+'" data-level="'+n+'" '+(claimed||!unlocked||(premium&&!p.premium)?'disabled':'')+'>'+(claimed?'CLAIMED':!unlocked?'LOCKED':premium&&!p.premium?'LOCKED':'CLAIM')+'</button></article>';
 }).join("");
 const nextSkin=Array.from({length:10},(_,i)=>(i+1)*10).find(n=>n>pass.unlocked)||100;
 const sectionNav=PASS_SECTIONS.map((s,i)=>'<button class="pp-section-tab '+(i===activeSection?'active':'')+'" data-pp-action="section" data-section="'+i+'"><span>'+(i+1).toString().padStart(2,'0')+'</span>'+esc(s.name)+'</button>').join("");
 const previewColor=selected.kind==="skin"&&SK[selected.index]?SK[selected.index][1]:section.accent;
 const previewTitle=rewardName(selected);
 const previewDesc=selected.kind==="skin"?(selected.index===41?"THE OVERLORD · Four-stage elimination evolution.":"Exclusive Pixel Pass character · Unique outfit and animated details."):selected.kind==="coins"?"Currency reward. Added to your account when claimed.":selected.kind==="build"?"Exclusive construction material for your builds.":selected.kind==="hat"?"Exclusive headwear. Equip it from your locker after claiming.":"Exclusive profile reward. Equip it from your profile collection.";
 const preview='<div class="pp-selected-preview"><div class="pp-preview-art" style="--preview-accent:'+previewColor+'"><canvas id="ppSelectedCanvas" width="180" height="132"></canvas><span>'+(selected.kind==="skin"?"CHARACTER PREVIEW":selected.kind==="build"?"BUILD MATERIAL":"REWARD PREVIEW")+'</span></div><div class="pp-preview-copy"><small>SELECTED REWARD · TIER '+selectedTier+'</small><h3>'+esc(previewTitle)+'</h3><p>'+esc(previewDesc)+'</p>'+(selected.kind==="skin"?'<strong class="pp-exclusive-tag">PIXEL PASS EXCLUSIVE</strong>':'')+'<button class="b '+(selectedClaimed||!selectedUnlocked||(premium&&!p.premium)?'g':'')+'" data-pp-action="claim" data-track="'+activeTrack+'" data-level="'+selectedTier+'" '+(selectedClaimed||!selectedUnlocked||(premium&&!p.premium)?'disabled':'')+'>'+(selectedClaimed?'REWARD CLAIMED':!selectedUnlocked?'REACH TIER '+selectedTier:premium&&!p.premium?'UNLOCK PREMIUM':'CLAIM REWARD')+'</button></div></div>';
 const premiumBox=p.premium?'<div class="pp-premium-unlocked"><strong>PREMIUM UNLOCKED</strong><span>Premium entitlement is saved to this profile. Both reward tracks remain available.</span></div>':'<div class="pp-premium-actions"><div><strong>Pixel Pass Premium</strong><small>Unlock the existing Premium track for '+PREMIUM_PRICE.toLocaleString()+' coins or complete 20 rewarded ads. Progress: '+p.premiumAds+'/20.</small>'+bar(p.premiumAds/20*100)+'</div><button class="b g" data-pp-action="premium-coins">'+PREMIUM_PRICE.toLocaleString()+' COINS</button></div>';
 const adWait=Math.max(0,p.adBonusReadyAt-Date.now());
 return '<div class="pp-rework-head"><div><div class="pp-kicker">SEASON 1 · THE PULSE COLLECTION</div><h2>PIXEL PASS</h2><p>100 tiers. Ten original operatives. One final evolution.</p></div><div class="pp-head-level"><small>YOUR ACCOUNT</small><strong>LEVEL '+a.level+'</strong><span>'+p.xp.toLocaleString()+' XP</span></div></div>'+
 '<div class="pp-hero-strip"><div class="pp-hero-copy"><small>UP NEXT · TIER '+nextSkin+'</small><h3>'+(nextSkin===100?'THE OVERLORD':'PASS EXCLUSIVE SKIN')+'</h3><p>Every tenth tier unlocks a new character. Claim rewards as you progress.</p></div><div class="pp-hero-figure" style="--hero-accent:'+ (nextSkin===100?'#a86cff':SK[31+nextSkin/10]&&SK[31+nextSkin/10][1]||section.accent)+'"><canvas id="ppHeroCanvas" width="160" height="120"></canvas></div></div>'+
 '<div class="pp-progress-row"><div><small>PIXEL PASS PROGRESS</small><strong>'+pass.unlocked+' / 100 TIERS</strong></div><div class="pp-progress-wide">'+bar(pass.progress*100)+'<span>'+(pass.complete?'PASS COMPLETED':Math.floor(pass.into)+' / '+pass.needed+' XP TO TIER '+(pass.unlocked+1))+'</span></div><div><small>XP BOOSTS</small><strong>'+p.xpBoosts+'</strong></div></div>'+
 premiumBox+'<div class="pp-ad-row"><span>Rewarded ads: '+p.premiumAds+'/20 · Optional +1 XP Boost</span><button class="b g" data-pp-action="watch-ad" '+(adBusy||adWait>0?'disabled':'')+'>'+(adBusy?'WAITING':adWait>0?'AVAILABLE IN '+cooldownLabel(adWait):'WATCH AD')+'</button></div>'+
 '<div class="pp-track-tabs"><button class="b '+(activeTrack==="free"?"":"g")+'" data-pp-action="track" data-track="free">STANDARD TRACK</button><button class="b '+(activeTrack==="premium"?"":"g")+'" data-pp-action="track" data-track="premium">PREMIUM TRACK '+(p.premium?'✓':'🔒')+'</button></div>'+
 '<div class="pp-section-heading"><div><small>SECTION '+(activeSection+1)+' OF 10</small><h3>'+esc(section.name)+'</h3><p>'+esc(section.sub)+'</p></div><span class="pp-section-progress">'+Math.max(0,Math.min(10,pass.unlocked-first+1))+'/10 UNLOCKED</span></div>'+
 '<nav class="pp-section-nav">'+sectionNav+'</nav><div class="pp-tier-track">'+tierCards+'</div>'+preview+
 '<div class="pp-section-controls"><button class="b g" data-pp-action="prev-section" '+(activeSection===0?'disabled':'')+'>← PREVIOUS SECTION</button><button class="b g" data-pp-action="next-unclaimed">NEXT UNCLAIMED REWARD →</button><button class="b g" data-pp-action="next-section" '+(activeSection===9?'disabled':'')+'>NEXT SECTION →</button></div>'+
 '<h3 class="pp-subheading">PROFILE LOADOUT</h3><div class="pp-equip-grid">'+selector("title",p.ownedTitles,p.equippedTitle,"Name title")+selector("banner",p.ownedBanners,p.equippedBanner,"Profile banner")+selector("emote",p.ownedEmotes,p.equippedEmote,"Emote")+'</div>';
}
function challengeSet(which,set){const rows=set.tasks.map((t,i)=>{const done=t.progress>=t.goal;return'<div class="pp-challenge"><div class="pp-challenge-top"><div><strong>'+esc(t.title)+'</strong><small>'+esc(t.description)+'</small></div><span class="pp-challenge-xp">+'+t.xp+' XP</span></div>'+bar(t.progress/t.goal*100)+'<div class="pp-challenge-bottom"><span data-challenge-count="'+which+':'+i+'">'+Math.floor(t.progress)+' / '+t.goal+'</span><span><i class="co"></i>'+t.coins+'</span><button class="b '+(done&&!t.claimed?"":"g")+'" id="chbtn-'+which+'-'+i+'" '+(!done||t.claimed?"disabled":"")+' data-pp-action="challenge" data-set="'+which+'" data-index="'+i+'">'+(t.claimed?"CLAIMED":done?"CLAIM REWARD":"IN PROGRESS")+'</button></div></div>'}).join("");return'<section class="pp-challenge-section"><div class="pp-challenge-section-head"><h3>'+which.toUpperCase()+'</h3><span>'+set.tasks.filter(t=>t.claimed).length+' / '+set.tasks.length+' claimed</span></div>'+rows+'</section>'}
function renderChallenges(){const p=state(),a=accountInfo(p.xp);return'<div class="pp-head"><div class="pp-logo pp-logo-small"><img src="./PixelPass.png" alt="PixelPass logo"></div><div><div class="pp-kicker">ROTATING MISSIONS</div><h2>DAILY &amp; WEEKLY CHALLENGES</h2><p>Finish objectives to earn coins and XP for account levels and PixelPass tiers.</p></div></div><div class="pp-stat-grid pp-stat-grid-two"><div class="pp-stat"><small>ACCOUNT LEVEL</small><strong>'+a.level+'</strong>'+bar(a.progress*100)+'<span>'+p.xp.toLocaleString()+' total XP</span></div><div class="pp-stat"><small>MISSION REWARDS</small><strong>XP + COINS</strong><span>Claim each completed mission once before it resets.</span></div></div>'+nav()+'<div class="pp-challenge-scroll">'+challengeSet("daily",p.daily)+challengeSet("weekly",p.weekly)+'</div><div class="pp-footer-note">Daily reset: '+esc(p.daily.key)+' · Weekly reset: '+esc(p.weekly.key)+'. Challenge progress is saved in your profile.</div>'}
function render(page){activePage=page==="challenges"?"challenges":"pass";const panel=document.getElementById("pc");panel.classList.add("pixelpass-panel");panel.innerHTML=(activePage==="pass"?renderPass():renderChallenges())+'<div class="pp-close-row"><button class="b g" onclick="cl()">CLOSE</button></div>';document.getElementById("pl").classList.remove("h");if(activePage==="pass"&&typeof drawPassRewardPreview==="function")drawPassRewardPreview();updateChallengeUI()}
function setTrack(track){activeTrack=track==="premium"?"premium":"free";render("pass")}
function updateChallengeUI(){const p=state();["daily","weekly"].forEach(which=>{const set=which==="daily"?p.daily:p.weekly;if(!set)return;set.tasks.forEach((t,i)=>{const key=which+":"+i,count=document.querySelector('[data-challenge-count="'+key+'"]');if(count)count.textContent=Math.floor(t.progress)+" / "+t.goal;const row=count&&count.closest(".pp-challenge"),meter=row&&row.querySelector(".pp-meter i");if(meter)meter.style.width=Math.max(0,Math.min(100,t.progress/t.goal*100))+"%";const button=document.getElementById("chbtn-"+which+"-"+i);if(button){const done=t.progress>=t.goal;button.disabled=!done||t.claimed;button.textContent=t.claimed?"CLAIMED":done?"CLAIM REWARD":"IN PROGRESS";button.className="b "+(done&&!t.claimed?"":"g")}})})}
function refreshMenu(){try{const p=state(),a=accountInfo(p.xp),label=document.getElementById("lvlBadge"),color=bannerColor();if(label)label.textContent="LVL "+a.level+" · "+p.equippedTitle.toUpperCase();const profile=document.getElementById("pf"),avatar=document.getElementById("av");if(profile){profile.style.borderColor=color;profile.style.backgroundImage="linear-gradient(135deg,"+color+"55,#0c1725 68%)"}if(avatar)avatar.style.borderColor=color;const b=document.getElementById("ppNav");if(b)b.title="PixelPass · Level "+a.level+" · Tier "+passInfo(p.passXP).unlocked+"/100"}catch(_){}}
let activeSection=0,selectedTier=1;
function playEmote(id){if(!G||!G.run||G.over||G.paused||!G.u)return;const p=state(),e=EMOTES.find(v=>v.id===id&&p.ownedEmotes.includes(v.id));if(!e)return;G.u.emoteText=e.text;G.u.emoteId=e.id;G.u.emoteUntil=G.T+2.2;closeEmoteWheel()}
function closeEmoteWheel(){const el=document.getElementById("prEmoteWheel");if(el)el.remove()}
function triggerEmote(){if(!G||!G.run||G.over||G.paused||!G.u)return;if(document.getElementById("prEmoteWheel")){closeEmoteWheel();return}const p=state(),owned=EMOTES.filter(e=>p.ownedEmotes.includes(e.id));if(!owned.length)return;const wheel=document.createElement("div");wheel.id="prEmoteWheel";wheel.className="pr-emote-wheel";wheel.innerHTML='<div class="pr-emote-wheel-head">EMOTE WHEEL <small>Choose an emote · ESC to close</small></div>'+owned.map(e=>'<button type="button" data-emote-id="'+esc(e.id)+'"><span>'+esc(e.text)+'</span><small>'+esc(e.name)+'</small></button>').join("")+'<button type="button" class="pr-emote-close" data-emote-close="1">CLOSE</button>';document.body.appendChild(wheel);wheel.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;if(b.dataset.emoteClose){closeEmoteWheel();return}playEmote(b.dataset.emoteId)})}
function ensureEmoteButton(){let b=document.getElementById("prEmoteToggle");if(!b){b=document.createElement("button");b.id="prEmoteToggle";b.type="button";b.textContent="EMOTES · B";b.addEventListener("click",triggerEmote);document.body.appendChild(b)}b.style.display=G&&G.run&&!G.over?"block":"none"}
let emotePadWasDown=false;
function pollEmotePad(){if(!G||!G.run||G.over)return;try{if(!navigator.getGamepads)return;const pads=navigator.getGamepads();let down=false;for(const pad of pads){if(pad&&pad.connected&&pad.buttons&&pad.buttons[3]&&pad.buttons[3].pressed){down=true;break}}if(down&&!emotePadWasDown)triggerEmote();emotePadWasDown=down}catch(_){}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-pp-action]");if(!b)return;const a=b.dataset.ppAction;if(a==="page")render(b.dataset.page);else if(a==="section"){activeSection=Math.max(0,Math.min(9,Number(b.dataset.section)||0));selectedTier=activeSection*10+1;render("pass")}else if(a==="prev-section"){activeSection=Math.max(0,activeSection-1);selectedTier=activeSection*10+1;render("pass")}else if(a==="next-section"){activeSection=Math.min(9,activeSection+1);selectedTier=activeSection*10+1;render("pass")}else if(a==="select-tier"){selectedTier=Math.max(1,Math.min(100,Number(b.dataset.level)||1));render("pass")}else if(a==="next-unclaimed"){const p=state(),claims=activeTrack==="premium"?p.premiumClaims:p.freeClaims;let n=Array.from({length:100},(_,i)=>i+1).find(v=>!claims.includes(v)&&v<=passInfo(p.passXP).unlocked);if(!n)n=Math.min(100,passInfo(p.passXP).unlocked+1);activeSection=Math.floor((n-1)/10);selectedTier=n;render("pass")}else if(a==="track")setTrack(b.dataset.track);else if(a==="claim")claim(b.dataset.track,Number(b.dataset.level));else if(a==="watch-ad")watchPremiumAd();else if(a==="premium-coins")unlockPremiumCoins();else if(a==="challenge")claimChallenge(b.dataset.set,Number(b.dataset.index))});
document.addEventListener("change",e=>{const el=e.target.closest("[data-pp-equip]");if(el)equip(el.dataset.ppEquip,el.value)});
setInterval(()=>{const b=document.querySelector('[data-pp-action="watch-ad"]');if(!b)return;const p=state(),wait=Math.max(0,p.adBonusReadyAt-Date.now());b.disabled=adBusy||wait>0;b.textContent=adBusy?"WAITING FOR AD":wait>0?"AVAILABLE IN "+cooldownLabel(wait):"WATCH AD · +1 XP BOOST"},1000);
window.addEventListener("keydown",e=>{if(e.code==="Escape"&&document.getElementById("prEmoteWheel")){closeEmoteWheel();return}if(e.code!=="KeyB"||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;triggerEmote()});
window.PixelProgress={init:init,state:state,accountInfo:()=>accountInfo(state().xp),passInfo:()=>passInfo(state().passXP),awardXP:awardXP,startMatch:startMatch,finishMatch:finishMatch,onEvent:onEvent,onBuild:onBuild,onUpdate:onUpdate,onRewardedAdComplete:onRewardedAdComplete,render:render,setTrack:setTrack,claim:claim,unlockPremiumCoins:unlockPremiumCoins,watchPremiumAd:watchPremiumAd,claimChallenge:claimChallenge,equip:equip,refreshMenu:refreshMenu,updateChallengeUI:updateChallengeUI,notify:notify,getBannerColor:bannerColor,getEquippedTitle:()=>state().equippedTitle,getEquippedBanner:()=>state().equippedBanner,getSection:()=>activeSection,passSections:PASS_SECTIONS,getTierReward:(level,track)=>reward(level,track),getActiveTrack:()=>activeTrack,getOverlordStage:k=>Math.min(4,1+(k>=2?1:0)+(k>=5?1:0)+(k>=9?1:0)),playEmote:playEmote,openEmoteWheel:triggerEmote};
init();
})();