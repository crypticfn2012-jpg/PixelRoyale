/* PixelRoyale — single source of truth for every weapon.
 *
 * ADDING / EDITING WEAPONS
 * Add one complete object to the appropriate array below. Every entry owns its ID,
 * display name, icon filename, combat stats, allowed modes and loot weight.
 * modes: 'br', 'box', 'roulette', 'og'. spawnWeight:0 disables random loot.
 * rouletteOrder sets a Roulette stage. guaranteedSpawn enables BR floor placement.
 *
 * Standard gun stats: d=damage, r=spread, s=projectile speed, m=magazine,
 * rl=reload seconds, sp=spread growth, p=pellets/burst, rg=AI range,
 * c=projectile colour, v=weapon strength score.
 * Melee entries additionally use type:'melee', reach, cooldown and cone.
 * Keep existing numeric order stable: matches and snapshots refer to weapon indices.
 * OG weapons retain g/bu for their original OG rendering geometry.
 */
(function(root){'use strict';
const mainBase=[
  {
    "n": "Pistol",
    "d": 16,
    "r": 0.3,
    "s": 640,
    "m": 12,
    "rl": 1,
    "sp": 0.04,
    "p": 1,
    "rg": 520,
    "c": "#c4cbd6",
    "v": 1,
    "id": "pistol",
    "icon": "Pistol.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 3.726,
    "rouletteOrder": 13,
    "guaranteedSpawn": false,
    "index": 0
  },
  {
    "n": "SMG",
    "d": 9,
    "r": 0.085,
    "s": 620,
    "m": 30,
    "rl": 1.4,
    "sp": 0.12,
    "p": 1,
    "rg": 430,
    "c": "#62c8f2",
    "v": 2,
    "id": "smg",
    "icon": "SMG.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 11.340000000000002,
    "rouletteOrder": 12,
    "guaranteedSpawn": false,
    "index": 1
  },
  {
    "n": "Shotgun",
    "d": 10,
    "r": 0.8,
    "s": 560,
    "m": 6,
    "rl": 1.9,
    "sp": 0.3,
    "p": 6,
    "rg": 260,
    "c": "#ffb451",
    "v": 2.5,
    "id": "shotgun",
    "icon": "Shotgun.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 12.231,
    "rouletteOrder": 10,
    "guaranteedSpawn": false,
    "index": 2
  },
  {
    "n": "Assault Rifle",
    "d": 18,
    "r": 0.16,
    "s": 800,
    "m": 25,
    "rl": 1.7,
    "sp": 0.05,
    "p": 1,
    "rg": 680,
    "c": "#79df8a",
    "v": 3,
    "id": "assault-rifle",
    "icon": "AR.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 15.066,
    "rouletteOrder": 8,
    "guaranteedSpawn": false,
    "index": 3
  },
  {
    "n": "Sniper",
    "d": 75,
    "r": 1.3,
    "s": 1400,
    "m": 4,
    "rl": 2.3,
    "sp": 0,
    "p": 1,
    "rg": 1100,
    "c": "#b68cff",
    "v": 2.8,
    "id": "sniper",
    "icon": "Sniper.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 6.642,
    "rouletteOrder": 1,
    "guaranteedSpawn": false,
    "index": 4
  },
  {
    "n": "Pulse Rifle",
    "d": 14,
    "r": 0.13,
    "s": 790,
    "m": 24,
    "rl": 1.8,
    "sp": 0.035,
    "p": 1,
    "rg": 690,
    "c": "#4de3d0",
    "v": 3.1,
    "id": "pulse-rifle",
    "icon": "PulseRifle.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 6.561,
    "rouletteOrder": 7,
    "guaranteedSpawn": false,
    "index": 5
  },
  {
    "n": "Flint-Knock",
    "d": 54,
    "r": 0.72,
    "s": 1050,
    "m": 1,
    "rl": 1.35,
    "sp": 0.018,
    "p": 1,
    "rg": 570,
    "c": "#f5bd78",
    "v": 3.3,
    "knock": 105,
    "selfKnock": 66,
    "id": "flint-knock",
    "icon": "Flint-Knock.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 4.698,
    "rouletteOrder": 3,
    "guaranteedSpawn": false,
    "index": 6
  },
  {
    "n": "The Outlaw",
    "d": 34,
    "r": 0.62,
    "s": 980,
    "m": 6,
    "rl": 1.65,
    "sp": 0.022,
    "p": 1,
    "rg": 850,
    "c": "#cf9c69",
    "v": 3.15,
    "id": "the-outlaw",
    "icon": "TheOutlaw.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 8.504999999999999,
    "rouletteOrder": 4,
    "guaranteedSpawn": true,
    "index": 7
  },
  {
    "n": "Scout DMR",
    "d": 25,
    "r": 0.34,
    "s": 1050,
    "m": 10,
    "rl": 1.65,
    "sp": 0.018,
    "p": 1,
    "rg": 900,
    "c": "#8fb9db",
    "v": 3.35,
    "id": "scout-dmr",
    "icon": "Scout DMR.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 7.533,
    "rouletteOrder": 5,
    "guaranteedSpawn": true,
    "index": 8
  },
  {
    "n": "Pulse Blaster",
    "d": 26,
    "r": 0.4,
    "s": 580,
    "m": 10,
    "rl": 1.5,
    "sp": 0.012,
    "p": 1,
    "rg": 620,
    "c": "#6ff6f0",
    "v": 3.05,
    "knock": 26,
    "id": "pulse-blaster",
    "icon": "Pulse Blaster.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 2.8350000000000004,
    "rouletteOrder": 0,
    "guaranteedSpawn": true,
    "index": 9
  },
  {
    "n": "Hand Cannon",
    "d": 38,
    "r": 0.48,
    "s": 930,
    "m": 7,
    "rl": 1.5,
    "sp": 0.025,
    "p": 1,
    "rg": 620,
    "c": "#e5b86f",
    "v": 3.25,
    "id": "hand-cannon",
    "icon": "Hand Cannon.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 0.405,
    "rouletteOrder": 2,
    "guaranteedSpawn": true,
    "index": 10
  },
  {
    "n": "Buzz SMG",
    "d": 7,
    "r": 0.062,
    "s": 650,
    "m": 40,
    "rl": 1.7,
    "sp": 0.16,
    "p": 1,
    "rg": 390,
    "c": "#62c8f2",
    "v": 2.4,
    "id": "buzz-smg",
    "icon": "Buzz SMG.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 0.486,
    "rouletteOrder": 11,
    "guaranteedSpawn": true,
    "index": 11
  },
  {
    "n": "Double Tap",
    "d": 7,
    "r": 0.92,
    "s": 560,
    "m": 8,
    "rl": 2,
    "sp": 0.24,
    "p": 10,
    "rg": 270,
    "c": "#ffb451",
    "v": 2.85,
    "id": "double-tap",
    "icon": "DoubleTap.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 0.486,
    "rouletteOrder": 9,
    "guaranteedSpawn": false,
    "index": 12
  },
  {
    "n": "Burst AR",
    "d": 13,
    "r": 0.34,
    "s": 810,
    "m": 30,
    "rl": 1.8,
    "sp": 0.055,
    "p": 3,
    "rg": 700,
    "c": "#8fb9db",
    "v": 3.25,
    "id": "burst-ar",
    "icon": "BurstAR.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 0.486,
    "rouletteOrder": 6,
    "guaranteedSpawn": false,
    "index": 13
  }
];
const mainPulse=[
  {
    "n": "Pulse Pistol",
    "d": 15,
    "r": 0.28,
    "s": 680,
    "m": 13,
    "rl": 1,
    "sp": 0.035,
    "p": 1,
    "rg": 520,
    "c": "#42efff",
    "v": 1.35,
    "pulse": true,
    "perk": "shieldSiphon",
    "id": "pulse-pistol",
    "icon": "Pistol.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 14,
    "index": 14
  },
  {
    "n": "Pulse SMG",
    "d": 8.5,
    "r": 0.078,
    "s": 650,
    "m": 28,
    "rl": 1.45,
    "sp": 0.11,
    "p": 1,
    "rg": 430,
    "c": "#42efff",
    "v": 2.1,
    "pulse": true,
    "perk": "ramp",
    "id": "pulse-smg",
    "icon": "SMG.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 15,
    "index": 15
  },
  {
    "n": "Pulse Scattergun",
    "d": 9,
    "r": 0.76,
    "s": 590,
    "m": 6,
    "rl": 1.95,
    "sp": 0.29,
    "p": 6,
    "rg": 260,
    "c": "#ff4bc8",
    "v": 2.55,
    "pulse": true,
    "perk": "closeBurst",
    "id": "pulse-scattergun",
    "icon": "Shotgun.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 16,
    "index": 16
  },
  {
    "n": "Pulse Assault Rifle",
    "d": 17,
    "r": 0.155,
    "s": 830,
    "m": 24,
    "rl": 1.75,
    "sp": 0.047,
    "p": 1,
    "rg": 680,
    "c": "#42efff",
    "v": 3.05,
    "pulse": true,
    "perk": "overcharge",
    "id": "pulse-assault-rifle",
    "icon": "AR.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 17,
    "index": 17
  },
  {
    "n": "Pulse Longshot",
    "d": 68,
    "r": 1.22,
    "s": 1500,
    "m": 4,
    "rl": 2.4,
    "sp": 0,
    "p": 1,
    "rg": 1100,
    "c": "#ff4bc8",
    "v": 2.9,
    "pulse": true,
    "perk": "pierce",
    "knock": 12,
    "id": "pulse-longshot",
    "icon": "Sniper.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 18,
    "index": 18
  },
  {
    "n": "Pulsewave Rifle",
    "d": 13,
    "r": 0.125,
    "s": 820,
    "m": 24,
    "rl": 1.85,
    "sp": 0.03,
    "p": 1,
    "rg": 690,
    "c": "#42efff",
    "v": 3.1,
    "pulse": true,
    "perk": "chain",
    "id": "pulsewave-rifle",
    "icon": "PulseRifle.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 19,
    "index": 19
  },
  {
    "n": "Pulse Flint",
    "d": 50,
    "r": 0.68,
    "s": 1100,
    "m": 1,
    "rl": 1.4,
    "sp": 0.016,
    "p": 1,
    "rg": 570,
    "c": "#ff4bc8",
    "v": 3.25,
    "knock": 130,
    "selfKnock": 60,
    "pulse": true,
    "perk": "backblast",
    "id": "pulse-flint",
    "icon": "Flint-Knock.png",
    "modes": [
      "br",
      "box",
      "roulette"
    ],
    "spawnWeight": 1,
    "rouletteOrder": 20,
    "index": 20
  },
  {
    "n": "Pulse Outlaw",
    "d": 32,
    "r": 0.59,
    "s": 1030,
    "m": 6,
    "rl": 1.7,
    "sp": 0.02,
    "p": 1,
    "rg": 850,
    "c": "#42efff",
    "v": 3.1,
    "pulse": true,
    "perk": "mark",
    "id": "pulse-outlaw",
    "icon": "PulseOutlaw.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 21
  },
  {
    "n": "Pulse Scout",
    "d": 24,
    "r": 0.32,
    "s": 1100,
    "m": 10,
    "rl": 1.7,
    "sp": 0.014,
    "p": 1,
    "rg": 900,
    "c": "#42efff",
    "v": 3.3,
    "pulse": true,
    "perk": "steady",
    "id": "pulse-scout",
    "icon": "PulseScout.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 22
  },
  {
    "n": "Pulse Blaster",
    "d": 24,
    "r": 0.38,
    "s": 610,
    "m": 10,
    "rl": 1.55,
    "sp": 0.01,
    "p": 1,
    "rg": 620,
    "c": "#ff4bc8",
    "v": 3.1,
    "knock": 48,
    "pulse": true,
    "perk": "repulse",
    "id": "pulse-blaster",
    "icon": "PulseBlaster.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 23
  },
  {
    "n": "Pulse Hand Cannon",
    "d": 36,
    "r": 0.45,
    "s": 970,
    "m": 7,
    "rl": 1.55,
    "sp": 0.023,
    "p": 1,
    "rg": 620,
    "c": "#ff4bc8",
    "v": 3.2,
    "pulse": true,
    "perk": "shieldbreak",
    "id": "pulse-hand-cannon",
    "icon": "PulseHandCannon.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 24
  },
  {
    "n": "Pulse Buzz SMG",
    "d": 6.5,
    "r": 0.058,
    "s": 690,
    "m": 38,
    "rl": 1.75,
    "sp": 0.15,
    "p": 1,
    "rg": 390,
    "c": "#42efff",
    "v": 2.45,
    "pulse": true,
    "perk": "heat",
    "id": "pulse-buzz-smg",
    "icon": "PulseBuzzSMG.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 25
  },
  {
    "n": "Pulse Double Tap",
    "d": 6.5,
    "r": 0.88,
    "s": 590,
    "m": 8,
    "rl": 2.05,
    "sp": 0.23,
    "p": 10,
    "rg": 270,
    "c": "#ff4bc8",
    "v": 2.8,
    "pulse": true,
    "perk": "echo",
    "id": "pulse-double-tap",
    "icon": "PulseDoubleTap.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 26
  },
  {
    "n": "Pulse Burst AR",
    "d": 12.5,
    "r": 0.32,
    "s": 840,
    "m": 27,
    "rl": 1.85,
    "sp": 0.052,
    "p": 3,
    "rg": 700,
    "c": "#42efff",
    "v": 3.2,
    "pulse": true,
    "perk": "ion",
    "id": "pulse-burst-ar",
    "icon": "PulseBurstAR.png",
    "modes": [
      "br",
      "box"
    ],
    "spawnWeight": 1,
    "index": 27
  }
];
const mainBoss=[
  {
    "n": "Warden Core",
    "d": 31,
    "r": 0.26,
    "s": 850,
    "m": 22,
    "rl": 1.55,
    "sp": 0.025,
    "p": 1,
    "rg": 650,
    "c": "#42efff",
    "v": 3.7,
    "pulse": true,
    "bossOnly": true,
    "perk": "bossArc",
    "id": "warden-core",
    "icon": "WardenCore.png",
    "modes": [
      "br"
    ],
    "spawnWeight": 0,
    "index": 28
  },
  {
    "n": "Ravager Driver",
    "d": 12,
    "r": 0.09,
    "s": 760,
    "m": 36,
    "rl": 1.7,
    "sp": 0.1,
    "p": 2,
    "rg": 460,
    "c": "#ff4bc8",
    "v": 3.45,
    "pulse": true,
    "bossOnly": true,
    "perk": "bossRift",
    "id": "ravager-driver",
    "icon": "PulseBlaster.png",
    "modes": [
      "br"
    ],
    "spawnWeight": 0,
    "index": 29
  },
  {
    "n": "Oracle Lance",
    "d": 59,
    "r": 0.95,
    "s": 1350,
    "m": 5,
    "rl": 2.15,
    "sp": 0.005,
    "p": 1,
    "rg": 1050,
    "c": "#9d8cff",
    "v": 3.85,
    "pulse": true,
    "bossOnly": true,
    "perk": "bossPierce",
    "id": "oracle-lance",
    "icon": "WardenCore.png",
    "modes": [
      "br"
    ],
    "spawnWeight": 0,
    "index": 30
  }
];
const mainSpecial=[
  {
    "n": "Pulse Splash",
    "d": 0,
    "r": 0.62,
    "s": 490,
    "m": 3,
    "rl": 0,
    "sp": 0,
    "p": 1,
    "rg": 500,
    "c": "#cb62ff",
    "v": 0.45,
    "pulse": true,
    "pulseSplash": true,
    "id": "pulse-splash",
    "icon": "PulseSplash.png",
    "modes": [
      "br"
    ],
    "spawnWeight": 5,
    "index": 31
  },
  {
    "id": "roulette-knife",
    "n": "Combat Knife",
    "icon": "Knife.svg",
    "type": "melee",
    "d": 52,
    "r": 0,
    "s": 0,
    "m": 1,
    "rl": 0.48,
    "sp": 0,
    "p": 1,
    "rg": 76,
    "c": "#d8e6ef",
    "v": 3.6,
    "reach": 76,
    "cooldown": 0.48,
    "cone": 0.92,
    "modes": [
      "roulette"
    ],
    "spawnWeight": 0,
    "rouletteOrder": 21,
    "index": 32
  },
  {
    "id": "pixel-rifle",
    "n": "Pixel Rifle",
    "icon": "PixelRifle.svg",
    "type": "gun",
    "d": 24,
    "r": 0.12,
    "s": 900,
    "m": 24,
    "rl": 1.4,
    "sp": 0.035,
    "p": 1,
    "rg": 650,
    "c": "#ff6b6b",
    "v": 3,
    "modes": ["br", "box"],
    "spawnWeight": 3,
    "guaranteedSpawn": true
  },
  {
    "id": "pixel-smg",
    "n": "Pixel SMG",
    "icon": "PixelSMG.svg",
    "type": "gun",
    "d": 8.5,
    "r": 0.075,
    "s": 660,
    "m": 32,
    "rl": 1.35,
    "sp": 0.105,
    "p": 1,
    "rg": 440,
    "c": "#ff8a66",
    "v": 2.4,
    "modes": ["br", "box"],
    "spawnWeight": 2.4
  },
  {
    "id": "pixel-shotgun",
    "n": "Pixel Shotgun",
    "icon": "PixelShotgun.svg",
    "type": "gun",
    "d": 9,
    "r": 0.78,
    "s": 570,
    "m": 6,
    "rl": 1.8,
    "sp": 0.28,
    "p": 7,
    "rg": 275,
    "c": "#ffc16b",
    "v": 2.7,
    "modes": ["br", "box"],
    "spawnWeight": 2.1
  },
  {
    "id": "pixel-dmr",
    "n": "Pixel DMR",
    "icon": "PixelDMR.svg",
    "type": "gun",
    "d": 30,
    "r": 0.28,
    "s": 1120,
    "m": 10,
    "rl": 1.65,
    "sp": 0.018,
    "p": 1,
    "rg": 880,
    "c": "#ff7777",
    "v": 3.2,
    "modes": ["br", "box"],
    "spawnWeight": 1.5
  }
];
const ogWeapons=[
  {
    "n": "Pistol",
    "d": 16,
    "r": 0.3,
    "s": 640,
    "m": 12,
    "rl": 1,
    "sp": 0.04,
    "p": 1,
    "rg": 520,
    "c": "#ddd",
    "v": 1,
    "g": [
      0,
      22,
      5,
      0,
      0,
      0
    ],
    "id": "og-pistol",
    "icon": "Pistol.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "SMG",
    "d": 9,
    "r": 0.085,
    "s": 620,
    "m": 30,
    "rl": 1.4,
    "sp": 0.12,
    "p": 1,
    "rg": 430,
    "c": "#4dc9ff",
    "v": 2,
    "g": [
      0,
      27,
      7,
      15,
      0,
      0
    ],
    "id": "og-smg",
    "icon": "SMG.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Shotgun",
    "d": 10,
    "r": 0.8,
    "s": 560,
    "m": 6,
    "rl": 1.9,
    "sp": 0.3,
    "p": 6,
    "rg": 260,
    "c": "#ff9f1c",
    "v": 2.5,
    "g": [
      4,
      29,
      7,
      0,
      0,
      0
    ],
    "id": "og-shotgun",
    "icon": "Shotgun.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Rifle",
    "d": 18,
    "r": 0.16,
    "s": 800,
    "m": 25,
    "rl": 1.7,
    "sp": 0.05,
    "p": 1,
    "rg": 680,
    "c": "#5be35b",
    "v": 3,
    "g": [
      3,
      33,
      6,
      0,
      0,
      0
    ],
    "id": "og-rifle",
    "icon": "AR.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Sniper",
    "d": 75,
    "r": 1.3,
    "s": 1400,
    "m": 4,
    "rl": 2.3,
    "sp": 0,
    "p": 1,
    "rg": 1100,
    "c": "#d26bff",
    "v": 2.8,
    "g": [
      2,
      42,
      5,
      0,
      18,
      0
    ],
    "id": "og-sniper",
    "icon": "Sniper.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Hammerhead",
    "d": 34,
    "r": 0.5,
    "s": 760,
    "m": 6,
    "rl": 2,
    "sp": 0.02,
    "p": 1,
    "rg": 560,
    "c": "#e8c46a",
    "v": 2.2,
    "g": [
      0,
      24,
      5,
      0,
      0,
      1
    ],
    "id": "og-hammerhead",
    "icon": "Hand Cannon.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Stinger",
    "d": 7,
    "r": 0.075,
    "s": 600,
    "m": 24,
    "rl": 1.3,
    "sp": 0.18,
    "p": 1,
    "rg": 330,
    "c": "#ff7aa8",
    "v": 1.6,
    "g": [
      0,
      20,
      5,
      10,
      0,
      0
    ],
    "id": "og-stinger",
    "icon": "Buzz SMG.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Boomstick",
    "d": 9,
    "r": 1,
    "s": 540,
    "m": 2,
    "rl": 2,
    "sp": 0.26,
    "p": 9,
    "rg": 220,
    "c": "#d98a4a",
    "v": 2.4,
    "g": [
      4,
      30,
      7,
      0,
      0,
      2
    ],
    "id": "og-boomstick",
    "icon": "Shotgun.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Slugger",
    "d": 52,
    "r": 0.95,
    "s": 900,
    "m": 5,
    "rl": 2.4,
    "sp": 0.03,
    "p": 1,
    "rg": 400,
    "c": "#c0c0ff",
    "v": 2.6,
    "g": [
      4,
      31,
      7,
      0,
      0,
      0
    ],
    "id": "og-slugger",
    "icon": "Sniper.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Pulse Carbine",
    "d": 12,
    "r": 0.5,
    "s": 900,
    "m": 24,
    "rl": 1.8,
    "sp": 0.04,
    "p": 1,
    "rg": 600,
    "c": "#6cf0ff",
    "v": 2.9,
    "g": [
      2,
      31,
      6,
      13,
      0,
      0
    ],
    "bu": 3,
    "id": "og-pulse-carbine",
    "icon": "PulseRifle.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Marksman",
    "d": 32,
    "r": 0.4,
    "s": 1100,
    "m": 10,
    "rl": 2.2,
    "sp": 0.01,
    "p": 1,
    "rg": 900,
    "c": "#9be22b",
    "v": 3.1,
    "g": [
      3,
      36,
      5,
      0,
      12,
      0
    ],
    "id": "og-marksman",
    "icon": "Scout DMR.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Frontier",
    "d": 28,
    "r": 0.55,
    "s": 900,
    "m": 8,
    "rl": 2.6,
    "sp": 0.02,
    "p": 1,
    "rg": 700,
    "c": "#d6b36a",
    "v": 2.7,
    "g": [
      4,
      34,
      5,
      0,
      0,
      0
    ],
    "id": "og-frontier",
    "icon": "TheOutlaw.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Rattler",
    "d": 10,
    "r": 0.11,
    "s": 700,
    "m": 50,
    "rl": 3.6,
    "sp": 0.12,
    "p": 1,
    "rg": 550,
    "c": "#c8c8d8",
    "v": 3,
    "g": [
      0,
      31,
      7,
      0,
      0,
      3
    ],
    "id": "og-rattler",
    "icon": "Buzz SMG.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Arc Rifle",
    "d": 10,
    "r": 0.11,
    "s": 1000,
    "m": 40,
    "rl": 2.2,
    "sp": 0.05,
    "p": 1,
    "rg": 620,
    "c": "#b36bff",
    "v": 3,
    "g": [
      2,
      32,
      6,
      0,
      0,
      0
    ],
    "id": "og-arc-rifle",
    "icon": "PulseBlaster.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  },
  {
    "n": "Splitter",
    "d": 8,
    "r": 0.35,
    "s": 650,
    "m": 18,
    "rl": 1.6,
    "sp": 0.14,
    "p": 3,
    "rg": 400,
    "c": "#4ff0a0",
    "v": 2.2,
    "g": [
      0,
      26,
      6,
      0,
      0,
      0
    ],
    "id": "og-splitter",
    "icon": "BurstAR.png",
    "modes": [
      "og"
    ],
    "spawnWeight": 1
  }
];
const all=[...mainBase,...mainPulse,...mainBoss,...mainSpecial];
all.forEach((weapon,index)=>{weapon.index=index});
const rouletteOrder=all.filter(weapon=>weapon.modes.includes('roulette')&&Number.isInteger(weapon.rouletteOrder)).sort((a,b)=>a.rouletteOrder-b.rouletteOrder).map(weapon=>weapon.index);
const byId=Object.fromEntries(all.map(weapon=>[weapon.id,weapon]));
function forMode(mode,game='main'){const source=game==='og'?ogWeapons:all;return source.filter(weapon=>Array.isArray(weapon.modes)&&weapon.modes.includes(mode))}
function pickIndex(mode='br',rng=Math.random){const pool=all.filter(weapon=>weapon.modes.includes(mode)&&weapon.spawnWeight>0),total=pool.reduce((sum,weapon)=>sum+weapon.spawnWeight,0);if(!pool.length||!total)return 0;let roll=Math.max(0,Math.min(.999999999,rng()))*total;for(const weapon of pool){roll-=weapon.spawnWeight;if(roll<0)return weapon.index}return pool[pool.length-1].index}
root.PR_WEAPON_CATALOG={main:{base:mainBase,pulse:mainPulse,boss:mainBoss,special:mainSpecial,all,rouletteKnife:byId['roulette-knife'],rouletteOrder},og:ogWeapons,byId,forMode,pickIndex};
})(window);
