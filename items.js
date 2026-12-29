/* PixelRoyale — single source of truth for non-weapon pickups.
 *
 * Add/edit consumables and shard pickups here. Keep lootKey stable: the game
 * uses h/s/j as compact runtime inventory keys for backwards compatibility.
 * lootWeight controls random floor-loot frequency; 0 means boss/special only.
 */
(function(root){'use strict';
const consumables=[
 {id:'medkit',name:'Medkit',kind:'consumable',category:'healing',lootKey:'h',icon:'assets/Medkit.png',color:'#ff5a5a',particleColor:'#5be35b',maxStack:3,lootWeight:12,useKey:'med',useTime:2.2,heal:60,shield:0,tip:'Medkit (H to use)'},
 {id:'shield-potion',name:'Shield Potion',kind:'consumable',category:'shield',lootKey:'s',icon:'assets/ShieldPotion.png',color:'#4dc9ff',particleColor:'#4dc9ff',maxStack:3,lootWeight:13,useKey:'shield',useTime:1.6,heal:0,shield:50,tip:'Shield potion (J to use)'},
 {id:'chug-jug',name:'Chug Jug',kind:'consumable',category:'healing',lootKey:'j',icon:'assets/Chug Jug.png',color:'#54d6a8',particleColor:'#54d6a8',maxStack:1,lootWeight:12,useKey:'chug',useTime:12.5,heal:100,shield:100,tip:'Chug Jug (K to use)',fullRestore:true}
];
const shards=[
 {id:'overdrive',name:'Overdrive Shard',color:'#42efff',duration:6,cooldown:18,damageMult:1.18,incomingDamageMult:1.1,tradeoff:'Deal 18% more damage, but take 10% more damage'},
 {id:'phase',name:'Phase Shard',color:'#ff4bc8',duration:2.5,cooldown:16,speedMult:1.45,damageMult:.9,tradeoff:'Move 45% faster, deal 10% less damage'},
 {id:'aegis',name:'Aegis Shard',color:'#9d8cff',duration:5,cooldown:20,shield:24,speedMult:.88,tradeoff:'Gain 24 shield, move 12% slower'},
 {id:'vitalflow',name:'Vitalflow Shard',color:'#6cffb1',duration:8,cooldown:24,healPerSec:3,shieldPerSec:2,tradeoff:'Regenerate health and shield over 8 seconds'},
 {id:'dashcore',name:'Dashcore Shard',duration:0,cooldown:0,color:'#d88bff',dashRecharge:5,tradeoff:'Hold up to 3 Pulse Dashes; recharge one every 5 seconds'},
 {id:'pulseSurge',name:'Pulse Surge Shard',color:'#48eaff',duration:7,cooldown:21,pulseDamageMult:1.16,tradeoff:'Pulse weapons deal 16% more damage'},
 {id:'quickcycle',name:'Quickcycle Shard',color:'#ffd166',duration:7,cooldown:20,reloadMult:.78,tradeoff:'Reload 22% faster'},
 {id:'deadeye',name:'Deadeye Shard',color:'#ff9b68',duration:6,cooldown:20,accuracyMult:.72,tradeoff:'Weapon spread reduced by 28%'},
 {id:'kinetic',name:'Kinetic Shard',color:'#70d9ff',duration:5,cooldown:19,speedMult:1.2,tradeoff:'Move 20% faster'},
 {id:'bulwark',name:'Bulwark Shard',color:'#a6b6ff',duration:6,cooldown:22,incomingDamageMult:.82,tradeoff:'Take 18% less damage'},
 {id:'capacitor',name:'Capacitor Shard',color:'#ffdf70',duration:6,cooldown:20,fireRateMult:.88,tradeoff:'Fire 12% faster'},
 {id:'medwave',name:'Medwave Shard',color:'#8dffcf',duration:0,cooldown:24,instantHeal:30,tradeoff:'Instantly restore 30 health'},
 {id:'shieldwave',name:'Shieldwave Shard',color:'#78caff',duration:0,cooldown:24,shield:35,tradeoff:'Instantly restore up to 35 shield'},
 {id:'pulseguard',name:'Pulseguard Shard',color:'#bd8bff',duration:6,cooldown:22,pulseDamageMult:1.1,incomingDamageMult:.92,tradeoff:'Pulse weapons deal 10% more damage; take 8% less damage'},
 {id:'riftstep',name:'Riftstep Shard',color:'#ff70d2',duration:0,cooldown:18,grantDash:1,tradeoff:'Instantly gain one Pulse Dash, up to 3'},
 {id:'overclock',name:'Overclock Shard',color:'#ffb15e',duration:5,cooldown:23,fireRateMult:.92,reloadMult:.9,tradeoff:'Fire and reload 8–10% faster'}
];
const all=[...consumables,...shards.map(shard=>({...shard,kind:'shard',category:'ability',lootKey:'shard',lootWeight:0}))];
const byId=Object.fromEntries(all.map(item=>[item.id,item]));
const byLootKey=Object.fromEntries(consumables.map(item=>[item.lootKey,item]));
function forMode(mode){return consumables.filter(item=>item.lootWeight>0&&(!item.modes||item.modes.includes(mode)))}
function pickLoot(mode='br',rng=Math.random){
 const pool=forMode(mode),total=pool.reduce((sum,item)=>sum+item.lootWeight,0);
 if(!pool.length||!total)return pool[0]||consumables[0];
 let roll=Math.max(0,Math.min(.999999999,rng()))*total;
 for(const item of pool){roll-=item.lootWeight;if(roll<0)return item}
 return pool[pool.length-1];
}
root.PR_ITEM_CATALOG={consumables,shards,all,byId,byLootKey,forMode,pickLoot};
})(window);
