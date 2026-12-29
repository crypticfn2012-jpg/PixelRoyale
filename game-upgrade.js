/* PixelRoyale upgrade layer.
   Add as the LAST script in index.html:  <script src="game-upgrade.js"></script>
   It wraps existing functions at runtime, so nothing in index.html is edited and removing the tag reverts everything. */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- OG mode: open the real og/index.html ---------- */
  enterOGMode = function () {
    try { mpDisconnect(); } catch (e) {}
    try { if (G && G.run) { G.run = 0; G.paused = 0; } } catch (e) {}
    try { gp(0); } catch (e) {}
    location.href = './og/index.html';
  };

  /* ---------- Ranked ladder: persistent RP, divisions, streaks and seasonal-ready stats ---------- */
  const mmr = () => Number.isFinite(S.mmr) ? S.mmr : 1000;
  const RANKS = [
    {name:'Rookie',min:0,color:'#a9b3c2',icon:'I'},
    {name:'Bronze',min:100,color:'#cd8b55',icon:'II'},
    {name:'Silver',min:250,color:'#c7d3e3',icon:'III'},
    {name:'Gold',min:450,color:'#ffd166',icon:'IV'},
    {name:'Platinum',min:700,color:'#57e4d4',icon:'V'},
    {name:'Diamond',min:1000,color:'#67a9ff',icon:'VI'},
    {name:'Pulse',min:1400,color:'#d58aff',icon:'VII'},
    {name:'Royal',min:1850,color:'#ffcf70',icon:'VIII'}
  ];
  const rp = () => Math.max(0, Number(S.rankPoints ?? (Number.isFinite(S.mmr) ? S.mmr - 400 : 0)) || 0);
  const rankInfo = points => { let r=RANKS[0]; for(const x of RANKS) if(points>=x.min) r=x; return r; };
  const nextRank = points => RANKS.find(r=>r.min>points)||null;
  let adMatches = 0, adLast = 0;
  const _ms = matchSkill;
  matchSkill = function () { return clamp(.7 * (mmr() - 1000) / 160 + .3 * _ms(), -3, 3); }; // bot difficulty follows SR
  const _rec = recordMatchResult;
  recordMatchResult = function (win) {
    const box = G && G.mode === 'box', u = G && G.u, place = win ? 1 : (G && G.place) || 24;
    const score = box ? (win ? 1 : 0) : (24 - place) / 23 * .8 + Math.min(.2, ((u && u.k) || 0) * .04);
    const delta = Math.round(34 * (score - .43) * 2);
    S.lastDelta = delta;
    S.rankDelta = delta;
    S.rankPoints = clamp(rp() + delta, 0, 2400);
    S.mmr = clamp(400 + S.rankPoints, 400, 2800);
    S.rankMatches = (Number(S.rankMatches)||0) + 1;
    S.rankWins = (Number(S.rankWins)||0) + (win ? 1 : 0);
    S.rankBest = Math.max(Number(S.rankBest)||0, S.rankPoints);
    S.rankStreak = delta >= 0 ? Math.max(0,Number(S.rankStreak)||0)+1 : Math.min(0,Number(S.rankStreak)||0)-1;
    save();
    adMatches++;
    _rec(win);
  };
  const note = () => {
    const e = $('ec');
    if (e && S.lastDelta != null) {
      const points=rp(), rank=rankInfo(points), next=nextRank(points), progress=next?Math.round((points-rank.min)/(next.min-rank.min)*100):100;
      e.innerHTML += '<br><span style="color:'+rank.color+';font-weight:900">RANKED · '+rank.name.toUpperCase()+' '+rank.icon+' · '+points+' RP ('+(S.lastDelta>=0?'+':'')+S.lastDelta+')</span>'
        + (next ? '<br><small style="color:#aebbd0">'+progress+'% to '+next.name+'</small>' : '<br><small style="color:#ffcf70">TOP RANK REACHED</small>');
      save();
    }
  };
  const _fin = finish;
  finish = function () { _fin(); if (G && G.mode !== 'box') note(); };
  const _fbm = finishBoxMatch;
  finishBoxMatch = function () { const was = G && G.over; _fbm(); if (!was) note(); };
  // Online queue sends the SR bucket; the Worker must use it to pair similar players (see notes).
  const _mc = mpConnect;
  mpConnect = function (p) { if (p && p.mode) { p.skill = Math.floor(mmr() / 200); p.mmr = mmr(); } return _mc(p); };
  const lb = $('lvlBadge');
  if (lb && lb.parentNode) { const s = document.createElement('small'); s.id = 'srBadge'; lb.parentNode.appendChild(s); }
  const _ui = ui;
  ui = function () {
    _ui();
    const points=rp(), rank=rankInfo(points), next=nextRank(points), s=$('srBadge');
    if (s) {
      s.textContent = rank.name.toUpperCase()+' '+rank.icon+' · '+points+' RP';
      s.style.color=rank.color;
      s.title=next ? Math.max(0,next.min-points)+' RP to '+next.name : 'Top rank reached';
    }
    const badge=$('lvlBadge');
    if (badge) badge.title='Ranked: '+rank.name+' · '+points+' RP'+(next?' · '+(next.min-points)+' RP to '+next.name:'');
  };

  /* ---------- Make Pulse shards feel like meaningful tactical power spikes ---------- */
  const shardBuffs = {
    overdrive:{duration:8,damageMult:1.28,incomingDamageMult:1.05,tradeoff:'Deal 28% more damage, take 5% more damage'},
    phase:{duration:3.5,speedMult:1.7,damageMult:.95,tradeoff:'Move 70% faster for 3.5s'},
    aegis:{duration:7,shield:35,speedMult:.94,tradeoff:'Gain 35 shield, move 6% slower'},
    vitalflow:{duration:10,healPerSec:5,shieldPerSec:3,tradeoff:'Restore health and shield over 10s'},
    pulseSurge:{duration:9,pulseDamageMult:1.28,tradeoff:'Pulse weapons deal 28% more damage'},
    quickcycle:{duration:9,reloadMult:.65,tradeoff:'Reload 35% faster'},
    deadeye:{duration:8,accuracyMult:.55,tradeoff:'Weapon spread reduced by 45%'},
    kinetic:{duration:7,speedMult:1.3,tradeoff:'Move 30% faster'},
    bulwark:{duration:8,incomingDamageMult:.68,tradeoff:'Take 32% less damage'},
    capacitor:{duration:8,fireRateMult:.78,tradeoff:'Fire 22% faster'},
    pulseguard:{duration:8,pulseDamageMult:1.2,incomingDamageMult:.84,tradeoff:'Pulse weapons deal 20% more damage and take 16% less damage'},
    overclock:{duration:7,fireRateMult:.82,reloadMult:.78,tradeoff:'Fire 18% faster and reload 22% faster'}
  };
  for (const sc of SHARD_CONFIG) if (shardBuffs[sc.id]) Object.assign(sc,shardBuffs[sc.id]);
  const _activateShard = activateShard;
  activateShard = function(p) {
    const before = p && p.shardCooldownUntil;
    _activateShard(p);
    if (!p || p !== G.u || !p.shardType || p.shardCooldownUntil === before) return;
    const sc=SHARD_CONFIG.find(q=>q.id===p.shardType);
    if(sc) { G.tip=sc.name+' ACTIVE · '+(sc.tradeoff||'Pulse power unleashed'); G.tt=2.2; }
    if (sc && sc.id==='phase') {
      p.pulseDashes=Math.min(3,(p.pulseDashes||0)+1);
      G.tip='PHASE BURST · SPEED + DASH'; G.tt=2.2;
    }
    if (sc && sc.id==='aegis') {
      p.sh=Math.min(100,p.sh+35);
      for(let i=0;i<14;i++) G.fx.push({x:p.x,y:p.y,vx:(R()-.5)*150,vy:(R()-.5)*150,l:.45,c:sc.color});
    }
    if (sc && sc.id==='medwave') p.hp=Math.min(p.mh,p.hp+30);
    if (sc && sc.id==='shieldwave') p.sh=Math.min(100,p.sh+35);
    save();
  };

  /* ---------- Wall editing: one edit per wall, edit again to reset ---------- */
  function applyEdit(w, sel) {
    const at = G.W.indexOf(w);
    if (at < 0) return false;
    const keep = wallSections(w).filter(p => !sel.includes(p.index));
    const grp = { o: { x: w.x, y: w.y, w: w.w, h: w.h }, maxHp: w.maxHp, ang: w.ang, own: w.o, n: keep.length, t: G.T };
    G.W.splice(at, 1, ...keep.map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h, hp: w.hp, maxHp: w.maxHp, o: w.o, type: 'wall', ang: w.ang, grp, edited: true })));
    return true;
  }
  function resetEdit(w, by) {
    const g = w.grp; if (!g) return false;
    const say = m => { if (by === G.u) { G.tip = m; G.tt = 1.4; } };
    const ps = G.W.filter(x => x.grp === g);
    if (ps.length !== g.n) { say('Edit too damaged to reset'); return false; }
    const o = g.o;
    for (const q of G.P) if (q.alive && q.x > o.x - 16 && q.x < o.x + o.w + 16 && q.y > o.y - 16 && q.y < o.y + o.h + 16) { say('Space occupied'); return false; }
    const hp = ps.reduce((s, x) => s + x.hp, 0) / ps.length;
    for (const x of ps) G.W.splice(G.W.indexOf(x), 1);
    G.W.push({ x: o.x, y: o.y, w: o.w, h: o.h, hp, maxHp: g.maxHp, o: g.own, type: 'wall', ang: g.ang });
    say('Edit reset');
    return true;
  }
  beginEdit = function (wx, wy) {
    if (!G || !G.run || G.paused) return;
    G.buildMode = false; $('bw').textContent = 'BUILD'; $('bf').textContent = 'FIRE'; touchFire = 0;
    const u = G.u; let t = null, best = Infinity;
    for (const w of G.W) {
      if (w.o !== u) continue;
      const x = w.x + w.w / 2, y = w.y + w.h / 2, dc = Math.hypot(x - wx, y - wy), dp = Math.hypot(x - u.x, y - u.y);
      if (dp > 290) continue;
      const s = dc < 110 ? dc : dp + 100;
      if (s < best) { best = s; t = w; }
    }
    if (!t || best > 205) { G.tip = 'Aim at one of your walls to edit it'; G.tt = 1.4; return; }
    if (t.edited) { resetEdit(t, u); return; } // already edited: edit key resets it instead
    G.edit = { wall: t, selected: [] };
    G.tip = MOB ? 'Tap one tile or two touching tiles, then tap EDIT to confirm' : 'Select one tile or two touching tiles, then press ' + controlKey('edit', 'v').toUpperCase();
    G.tt = 2;
  };
  finishEdit = function () {
    if (!G || !G.edit) return;
    const e = G.edit, sel = e.selected.slice(); G.edit = null;
    if (!sel.length) { G.tip = 'Edit cancelled'; G.tt = 1; return; }
    if (applyEdit(e.wall, sel)) { G.tip = 'Edited · press edit on it again to reset'; snd(320, .07, 'triangle', .04); } else G.tip = 'That wall was destroyed';
    G.tt = 1.4;
  };

  /* ---------- Smarter bots: lead their shots, build in fights, peek through edits, reset when hurt ---------- */
  function vel(t) {
    const T = G.T;
    if (t._vt === undefined || T - t._vt > .5) { t._px = t.x; t._py = t.y; t._vt = T; t._vx = 0; t._vy = 0; }
    else if (T - t._vt > .1) { const d = T - t._vt; t._vx = (t.x - t._px) / d; t._vy = (t.y - t._py) / d; t._px = t.x; t._py = t.y; t._vt = T; }
    return [t._vx, t._vy];
  }
  function botEdit(b) {
    b.actionFaceAngle = null;
    const t = b.tg;
    if (t && t.alive && b.td < 300 && b.bc <= 0 && b.wc <= 0 && G.mode !== 'box' && b.hp < b.mh * .8 && !G.W.some(w => w.o === b && Math.hypot(w.x - b.x, w.y - b.y) < 100)) {
      const angle = Math.atan2(t.y - b.y, t.x - b.x);
      if (Math.abs(Math.atan2(Math.sin(angle-b.ang),Math.cos(angle-b.ang))) > .17) { b.actionFaceAngle = angle; return; }
      build(b, angle); b.actionFaceAngle = null; b.bc = 3 + R() * 2; return;
    }
    const own = G.W.filter(w => w.o === b); if (!own.length) return;
    for (const w of own) if (w.grp && (G.T - w.grp.t > 3.2 || b.hp < b.mh * .4)) { const angle=Math.atan2(w.y+w.h/2-b.y,w.x+w.w/2-b.x); if(Math.abs(Math.atan2(Math.sin(angle-b.ang),Math.cos(angle-b.ang)))>.17){b.actionFaceAngle=angle;return} if (resetEdit(w, b)) return; }
    if (!t || !t.alive || (b.edCd || 0) > G.T || b.hp < b.mh * .5) return;
    const d = Math.hypot(t.x - b.x, t.y - b.y); if (d > 520 || d < 1) return;
    const ux = (t.x - b.x) / d, uy = (t.y - b.y) / d;
    for (const w of own) {
      if (w.edited) continue;
      const wx = w.x + w.w / 2, wy = w.y + w.h / 2, al = (wx - b.x) * ux + (wy - b.y) * uy, off = Math.abs((wx - b.x) * uy - (wy - b.y) * ux);
      if (al < 10 || al > 140 || off > 45) continue;
      let bi = 0, bd = 1e9;
      for (const p of wallSections(w)) { const o = Math.abs((p.x + p.w / 2 - b.x) * uy - (p.y + p.h / 2 - b.y) * ux); if (o < bd) { bd = o; bi = p.index; } }
      const editAngle = Math.atan2(t.y - b.y, t.x - b.x);
      if (Math.abs(Math.atan2(Math.sin(editAngle-b.ang),Math.cos(editAngle-b.ang))) > .17) { b.actionFaceAngle = editAngle; return; }
      if (applyEdit(w, [bi])) b.edCd = G.T + 4 + R() * 3;
      b.actionFaceAngle = null;
      return;
    }
  }
  /* ---------- Collision-aware bot navigation and deliberate action facing ---------- */
  const _mv = mv;
  mv = function (p, dx, dy) {
    if (!p || !p.bot || !G || !p.alive || Math.hypot(dx, dy) < .001) return _mv(p, dx, dy);
    const distance = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
    // A bot can occasionally be left overlapping a collider after knockback or a wall edit.
    // Nudge it to the nearest genuinely free point before planning its next step.
    if (hit(p.x, p.y, 13)) {
      let escape = null, escapeScore = Infinity;
      for (const radius of [16, 22, 30, 40, 52]) for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8, x = p.x + Math.cos(angle) * radius, y = p.y + Math.sin(angle) * radius;
        if (hit(x, y, 13)) continue;
        const score = radius + Math.abs(Math.atan2(Math.sin(angle-base),Math.cos(angle-base))) * 3;
        if (score < escapeScore) { escapeScore = score; escape = {x,y}; }
      }
      if (escape) { p.x = escape.x; p.y = escape.y; p.lx = p.x; p.ly = p.y; }
    }
    const clearPath = (angle, length) => {
      const steps = Math.max(2, Math.ceil(length / 10));
      for (let i = 1; i <= steps; i++) {
        const d = length * i / steps;
        if (hit(p.x + Math.cos(angle) * d, p.y + Math.sin(angle) * d, 13)) return false;
      }
      return true;
    };
    if (clearPath(base, distance)) {
      p.navBlockedFor = Math.max(0, (p.navBlockedFor || 0) - .08);
      p.navAngle = base;
      return _mv(p, dx, dy);
    }
    p.navBlockedFor = (p.navBlockedFor || 0) + Math.min(.05, distance / Math.max(1, p.sp || 1));
    const goal = p.tg && p.tg.alive ? p.tg : p.li || (p.wp ? {x:p.wp[0],y:p.wp[1]} : null);
    const before = goal ? Math.hypot(goal.x - p.x, goal.y - p.y) : 0;
    const offsets = [0.42,-0.42,0.82,-0.82,1.22,-1.22,1.68,-1.68,2.18,-2.18,Math.PI];
    let best = null, bestScore = Infinity;
    for (const offset of offsets) {
      const angle = base + offset;
      if (!clearPath(angle, distance)) continue;
      const nx = p.x + Math.cos(angle) * distance, ny = p.y + Math.sin(angle) * distance;
      const progress = goal ? Math.hypot(goal.x - nx, goal.y - ny) - before : 0;
      const turnCost = Math.abs(offset) * 16;
      const continuity = p.navAngle == null ? 0 : Math.abs(Math.atan2(Math.sin(angle-p.navAngle),Math.cos(angle-p.navAngle))) * 24;
      const score = progress + turnCost + continuity;
      if (score < bestScore) { bestScore = score; best = {angle,nx,ny}; }
    }
    if (best) {
      p.navAngle = best.angle;
      _mv(p, Math.cos(best.angle) * distance, Math.sin(best.angle) * distance);
      return;
    }
    // When boxed in, probe short exits rather than repeatedly pushing into the same collider.
    for (const offset of [0.9,-0.9,1.6,-1.6,Math.PI]) {
      const angle = base + offset, step = Math.min(12, distance);
      if (clearPath(angle, step)) {
        p.navAngle = angle;
        _mv(p, Math.cos(angle) * step, Math.sin(angle) * step);
        return;
      }
    }
    p.navBlockedFor = Math.min(2, p.navBlockedFor);
  };
  function botTurnToward(p, angle, dt, speed=9) {
    if (!p || !Number.isFinite(angle)) return false;
    const delta = Math.atan2(Math.sin(angle - p.ang), Math.cos(angle - p.ang));
    p.ang += delta * Math.min(1, Math.max(0, dt) * speed);
    return Math.abs(delta) < .17;
  }

  const _ai = ai;
  ai = function (b, dt) {
    if (!b || !G || !b.alive) return;
    // Recover malformed/stale bot state before the base AI reads its weapon or target.
    if (!Array.isArray(b.guns) || !b.guns.length) { b.guns = [{ t: 0, a: GUNS[0].m, r: 0 }]; b.cur = 0; }
    b.cur = clamp(Number.isInteger(b.cur) ? b.cur : 0, 0, b.guns.length - 1);
    if (!b.guns[b.cur] || !GUNS[b.guns[b.cur].t]) b.guns[b.cur] = { t: 0, a: GUNS[0].m, r: 0 };
    if (b.tg && (!b.tg.alive || (!G.P.includes(b.tg) && !(G.B || []).includes(b.tg)))) { b.tg = null; b.td = 1e9; b.bf = false; b.bt = 0; }
    const oldX = b.x, oldY = b.y;
    _ai(b, dt);
    // Keep the character facing its build/edit target while the action is prepared.
    if (b.actionFaceAngle != null) {
      if (botTurnToward(b, b.actionFaceAngle, dt, 20)) b.actionFaceAngle = null;
    }
    // Collision-aware stuck recovery: bots otherwise keep steering into the same
    // wall/obstacle forever because their desired direction never changes.
    if (b.alive && G.mode !== 'box' && b.tg && b.tg.alive) {
      const moved = Math.hypot(b.x - oldX, b.y - oldY);
      if (moved < Math.max(.35, (b.sp || 150) * dt * .035)) b.stuckFor = (b.stuckFor || 0) + dt;
      else b.stuckFor = Math.max(0, (b.stuckFor || 0) - dt * 2);
      if (b.stuckFor > 1.05 && G.T >= (b.stuckRecoverAt || 0)) {
        const target = b.tg, base = Math.atan2(target.y - b.y, target.x - b.x);
        let best = null, bestDistance = Math.hypot(target.x - b.x, target.y - b.y);
        for (const radius of [30, 44, 60]) for (const offset of [-1.1, 1.1, -1.7, 1.7, -2.35, 2.35, Math.PI]) {
          const a = base + offset, x = b.x + Math.cos(a) * radius, y = b.y + Math.sin(a) * radius;
          const d = Math.hypot(target.x - x, target.y - y);
          if (d < bestDistance && !hit(x, y, 13)) { best = { x, y }; bestDistance = d; }
        }
        if (best) { b.navAngle=Math.atan2(best.y-b.y,best.x-b.x); b.navNextCheckAt=G.T+.3; mv(b, best.x - b.x, best.y - b.y); b.stuckFor = .15; }
        else { b.sd = -(b.sd || 1); b.sdt = .9; b.navNextCheckAt=0; b.wp = null; b.stuckFor = .25; }
        b.stuckRecoverAt = G.T + .7;
      }
    } else if (b) b.stuckFor = 0;
    if (b.alive && G && G.mode !== 'box' && G.T > 12) {
      /* Bosses are side objectives, not the bots' permanent target. Prefer nearby
         living players and only let a minority of bots stay on a boss at a time. */
      const target = b.tg;
      const isBossTarget = target && target.alive && target.bossOnly;
      if (isBossTarget) {
        const nearby = G.P.filter(p => p !== b && p.alive && !p.bot &&
          Math.hypot(p.x - b.x, p.y - b.y) < 760 && los(b, p))
          .sort((a, z) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(z.x - b.x, z.y - b.y));
        if (nearby.length && R() < .88) {
          b.tg = nearby[0];
          b.td = Math.hypot(nearby[0].x - b.x, nearby[0].y - b.y);
          b.bossFocusUntil = G.T + 5 + R() * 4;
        }
      }
      /* If a bot is already fighting a player, don't let the boss AI steal focus
         every quarter-second. Retarget only when the player target is gone or far away. */
      if (b.tg && !b.tg.bossOnly && (!b.tg.alive || Math.hypot(b.tg.x - b.x, b.tg.y - b.y) > 920)) {
        b.tg = null; b.td = 1e9;
      }
    }
    if (b.alive && !b.use && ((b.edT = (b.edT || 0) - dt) <= 0)) {
      b.edT = .5 + R() * .4; botEdit(b);
    }
  };

  /* ---------- Gun feel: bloom, kick, shells, layered sound, crosshair, hit markers, banners ---------- */
  function gunNoise(w, loud) {
    if (muted || !sndOn || !S.settings.sound || S.settings.volume <= 0 || loud <= 0) return;
    try {
      ac = ac || new AudioContext();
      const dur = w.p > 1 ? .16 : .09, n = ac.sampleRate * dur | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; f.type = 'bandpass'; f.frequency.value = w.pulse ? 2600 : w.d > 40 ? 900 : 1500;
      g.gain.value = .22 * loud * S.settings.volume / 100;
      s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
    } catch (e) {}
  }
  const _fire = fire;
  fire = function (p, alt) {
    const g = p.guns && p.guns[p.cur]; if (!g) return _fire(p, alt);
    const before = g.a, a0 = p.ang, e0 = p.err, w = GUNS[g.t], me = p === G.u;
    if (p.bot && p.tg && p.tg.x != null && w && w.s) { // lead moving targets (accuracy scales with SR)
      const t = p.tg, d = Math.hypot(t.x - p.x, t.y - p.y), v = vel(t), tt = d / w.s * clamp(.45 + matchSkill() * .14, .15, .9);
      const a = Math.atan2(t.y + v[1] * tt - p.y, t.x + v[0] * tt - p.x), df = Math.atan2(Math.sin(a - p.ang), Math.cos(a - p.ang));
      if (Math.abs(df) < .5) p.ang += df;
    }
    if (me) p.err = e0 + (p.bloom || 0);
    _fire(p, alt);
    p.ang = a0; p.err = e0;
    if (w && !w.pulseSplash && g.a < before) {
      gunNoise(w, me ? 1 : clamp(1 - Math.hypot(p.x - G.u.x, p.y - G.u.y) / 500, 0, 1) * .5);
      if (S.settings.particles && G.fx.length < 260) G.fx.push({ x: p.x + Math.cos(a0 + 1.57) * 8, y: p.y + Math.sin(a0 + 1.57) * 8, vx: Math.cos(a0 + 1.4) * (60 + R() * 60), vy: Math.sin(a0 + 1.4) * (60 + R() * 60), l: .35, c: '#e8c15a', r: 1.6 });
      if (me) {
        if (w.r < .6) p.bloom = Math.min(.05, (p.bloom || 0) + Math.min(.02, .006 + .0006 / (w.r + .05)));
        if (S.settings.screenShake) G.kick = Math.min(4, (G.kick || 0) + Math.min(3, .6 + w.d * w.p * .035));
      }
    }
  };
  const _upd = upd;
  upd = function (dt) { _upd(dt); if (!G || !G.u) return; G.u.bloom = Math.max(0, (G.u.bloom || 0) - dt * .07); G.kick = Math.max(0, (G.kick || 0) - dt * 14); };
  const _dmg = dmg;
  dmg = function (p, d, o) {
    const was = p.alive; _dmg(p, d, o);
    if (was && G && o === G.u && p !== o) { const k = !p.alive; G.hm = { t: G.T, k }; snd(k ? 700 : 1300, .05, 'square', .035); }
  };
  const _bd = bossDamage;
  bossDamage = function (b, a, o) { _bd(b, a, o); if (G && o === G.u && a > 0) G.hm = { t: G.T, k: !b.alive }; };
  const _kill = kill;
  kill = function (p, o) {
    const was = p.alive; _kill(p, o);
    if (was && !p.alive && G && o === G.u && p !== o) {
      const c = (G.T - (G.lk || -99) < 6 ? (G.combo || 0) : 0) + 1; G.combo = c; G.lk = G.T;
      G.banner = { t: G.T, a: 'ELIMINATED ' + String(p.n).toUpperCase(), b: c > 4 ? 'RAMPAGE' : ['', '', 'DOUBLE ELIM', 'TRIPLE ELIM', 'QUAD ELIM'][c] };
    }
  };
  function overlay() {
    const u = G.u; if (!u.alive || G.paused) return;
    const T = G.T, sx = cv.width / innerWidth, W2 = cv.width, H2 = cv.height;
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.lineCap = 'round'; cx.shadowColor = '#000'; cx.shadowBlur = 3;
    if (!MOB) {
      const showCrosshair = S.settings.showCrosshair !== false;
      cv.style.cursor = showCrosshair ? 'none' : 'crosshair';
      const x = ms.x * sx, y = ms.y * sx;
      if (showCrosshair) {
        const scale = Math.max(.6, Math.min(2, Number(S.settings.crosshairSize) || 1));
        const gap = (7 + (u.bloom || 0) * 160) * scale;
        const colour = /^#[0-9a-f]{6}$/i.test(String(S.settings.crosshairColor || '')) ? S.settings.crosshairColor : '#ffffff';
        cx.strokeStyle = colour; cx.lineWidth = 2 * scale; cx.beginPath();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(x + a * gap, y + b * gap); cx.lineTo(x + a * (gap + 7 * scale), y + b * (gap + 7 * scale)); }
        cx.stroke(); cx.fillStyle = colour; cx.beginPath(); cx.arc(x, y, 1.5 * scale, 0, 7); cx.fill();
      }
      if (S.settings.showHitMarkers !== false && G.hm && T - G.hm.t < .18) {
        const k = G.hm.k, r = k ? 14 : 10; cx.strokeStyle = k ? '#ff4d4d' : '#fff'; cx.lineWidth = k ? 3 : 2; cx.beginPath();
        for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { cx.moveTo(x + a * 5, y + b * 5); cx.lineTo(x + a * r, y + b * r); }
        cx.stroke();
      }
    }
    if (G.banner && T - G.banner.t < 2.2) {
      const f = T - G.banner.t; cx.globalAlpha = Math.min(1, f * 6, (2.2 - f) * 2); cx.textAlign = 'center';
      cx.font = '900 22px Segoe UI,Arial'; cx.fillStyle = '#ffd447'; cx.fillText(G.banner.a, W2 / 2, H2 * .22);
      if (G.banner.b) { cx.font = '900 14px Segoe UI,Arial'; cx.fillStyle = '#ff8a5a'; cx.fillText(G.banner.b, W2 / 2, H2 * .22 + 24); }
      cx.globalAlpha = 1;
    }
    if (!S.tutDone) {
      if (T < 3) {
        const key = name => controlKey(name, ({build:'f',edit:'v',pickup:'e',reload:'r',med:'h',shield:'j',chug:'k',pause:'escape'})[name] || name).toUpperCase();
        const L = MOB
          ? ['Left stick MOVE · right stick AIM · hold FIRE', 'Build, edit, reload and items use the touch buttons']
          : ['WASD MOVE · MOUSE AIM & SHOOT · ' + key('reload') + ' RELOAD',
             key('pickup') + ' PICK UP · ' + key('build') + ' BUILD · ' + key('edit') + ' EDIT',
             key('med') + ' MEDKIT · ' + key('shield') + ' SHIELD · ' + key('chug') + ' CHUG · Q SHARD · SHIFT DASH'];
        const fade = T > 2.35 ? Math.max(0, (3 - T) / .65) : 1;
        cx.globalAlpha = fade; cx.shadowBlur = 0; cx.fillStyle = 'rgba(7,12,22,.78)';
        cx.fillRect(W2 / 2 - 230, H2 * .6, 460, 18 + L.length * 22); cx.fillStyle = '#eaf2ff'; cx.textAlign = 'center'; cx.font = '800 13px Segoe UI,Arial';
        L.forEach((s, i) => cx.fillText(s, W2 / 2, H2 * .6 + 26 + i * 22));
      } else { S.tutDone = 1; save(); }
    }
    cx.restore();
  }
  const _draw = draw;
  draw = function () {
    const u = G.u, k = S.settings.screenShake && G.kick > .05 ? G.kick : 0, kx = (R() - .5) * k, ky = (R() - .5) * k;
    u.x += kx; u.y += ky;
    try { _draw(); } finally { u.x -= kx; u.y -= ky; }
    overlay();
  };
  const _menu = menu;
  menu = function () { cv.style.cursor = ''; _menu(); };

  /* ---------- Ads: one midgame break after every 2 matches (3 min apart); rewarded ads stay opt-in ---------- */
  $('en').addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    const txt = b.textContent.trim(), again = txt === 'PLAY AGAIN';
    if (!again && txt !== 'MENU') return;
    if (adMatches < 2 || Date.now() - adLast < 180000) return;
    e.stopPropagation(); e.preventDefault();
    adLast = Date.now(); adMatches = 0; b.disabled = true;
    ad('midgame').then(function () { b.disabled = false; if (again) play(G && G.mode || 'br'); else menu(); });
  }, true);

  /* ---------- Menu polish: controls hint + one-click PLAY ---------- */
  if (!$('menuHint')) { const d = document.createElement('div'); d.id = 'menuHint'; $('mn').appendChild(d); }

  /* ---------- Weapon Roulette: pure gun progression, respawns, first-to-finish ---------- */
  const ROULETTE_GUN_ORDER = PR_WEAPON_CATALOG.main.rouletteOrder;
  const ROULETTE_KNIFE = PR_WEAPON_CATALOG.main.rouletteKnife;
  let rouletteActive = false;
  const rouletteWeaponName = stage => GUNS[ROULETTE_GUN_ORDER[Math.min(stage,ROULETTE_GUN_ORDER.length-1)]].n.toUpperCase();
  function rouletteEquip(p, stage) {
    if (!p) return;
    p.rouletteStage = Math.max(0, Math.min(stage, ROULETTE_GUN_ORDER.length - 1));
    const t = ROULETTE_GUN_ORDER[p.rouletteStage];
    const base = GUNS[t];
    p.rouletteKnife = base.type === 'melee';
    p.guns = [{ t, a: base.m || 1, r: 2 }];
    p.cur = 0; p.rl = 0; p.use = 0; p.cd = 0; p.knifeSwingUntil = 0; p.rouletteKnifeConfig = p.rouletteKnife ? base : null;
  }
  function rouletteHud() {
    if (!rouletteActive || !G || !G.u || G.mode !== 'roulette') return;
    cx.save(); const hudScale=Number.isFinite(renderScale)&&renderScale>0?renderScale:1;
    // Draw in CSS-pixel coordinates even when the game canvas backing store is scaled.
    const w = Math.max(1, Math.min(innerWidth, 420)), x = innerWidth / 2, y = 18;
    cx.setTransform(hudScale,0,0,hudScale,0,0);
    const hx=x/hudScale, hy=y/hudScale, hw=w/hudScale;
    cx.fillStyle = 'rgba(7,15,30,.88)'; cx.strokeStyle = '#53e7e7'; cx.lineWidth = 2;
    cx.beginPath(); cx.roundRect(hx-hw/2,hy,hw,70/hudScale,12/hudScale); cx.fill(); cx.stroke();
    cx.textAlign='center'; cx.textBaseline='middle'; cx.fillStyle='#66f4f0'; cx.font='900 11px Segoe UI,Arial'; cx.fillText('WEAPON ROULETTE',hx,hy+14/hudScale);
    cx.fillStyle='#fff'; cx.font='900 17px Segoe UI,Arial';
    cx.fillText('WEAPON '+(G.u.rouletteStage+1)+' / '+ROULETTE_GUN_ORDER.length,hx,hy+36/hudScale);
    cx.fillStyle='#c7d7e8'; cx.font='700 11px Segoe UI,Arial';
    cx.fillText(rouletteWeaponName(G.u.rouletteStage),hx,hy+55/hudScale);
    cx.restore();
  }
  function addRouletteMenuOption() {
    const picker = $('modePicker');
    if (!picker || $('optionRoulette')) return;
    const b = document.createElement('button');
    b.className='mode-option'; b.id='optionRoulette';
    b.innerHTML='<img src="assets/weaponroulette.jpg" alt="Weapon Roulette"><b>WEAPON ROULETTE</b><small>Strongest to weakest · First to finish wins</small><span>SELECT</span>';
    b.addEventListener('click',()=>selectMode('roulette'));
    picker.appendChild(b);
    picker.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
  }
  const _selectModeRoulette = selectMode;
  selectMode = function(mode) {
    if (mode !== 'roulette') return _selectModeRoulette(mode);
    selectedMode='roulette';
    $('selectedModeName').textContent='WEAPON ROULETTE';
    $('selectedModeDesc').textContent='Start with powerful guns. Every elimination moves you to a weaker weapon.';
    $('playModeName').textContent='WEAPON ROULETTE';
    $('mpStatus').textContent='Solo matchmaking with bots · Respawns · No building or abilities.';
    [['optionBr','br'],['optionBox','box'],['optionOg','og'],['optionRoulette','roulette']].forEach(([id,value])=>{
      const el=$(id); if(!el)return;
      const active=value===mode;el.classList.toggle('active',active);
      const span=el.querySelector('span');if(span)span.textContent=active?'SELECTED':'SELECT';
    });
    $('modePicker').classList.add('h');
  };
  addRouletteMenuOption();
  const _launchSelectedModeRoulette = launchSelectedMode;
  launchSelectedMode = function() {
    if (selectedMode !== 'roulette') return _launchSelectedModeRoulette();
    if (typeof mpDisconnect==='function') mpDisconnect();
    rouletteActive=true;
    play('roulette');
  };
  const _playRoulette = play;
  play = function(mode='br') {
    if (mode !== 'roulette') { rouletteActive=false; return _playRoulette(mode); }
    rouletteActive=true;
    _playRoulette('br');
    if (!G || !G.P || !G.u) { rouletteActive=false; return; }
    G.mode='roulette'; G.P=G.P.slice(0,6); G.box=null; G.B=[]; G.W=[]; G.bl=[]; G.L=[]; G.buildMode=false; G.edit=null;
    G.fin=0; G.dead=0; G.over=0; G.rouletteWinner=null; G.rouletteStartedAt=G.T; if(G.z){G.z.x=C;G.z.y=C;G.z.sx=C;G.z.sy=C;G.z.tx=C;G.z.ty=C;G.z.r=820;G.z.sr=820;G.z.tr=820;G.z.ph=0;G.z.shr=0;G.z.t=99999;G.z.T=99999;}
    for (const p of G.P) {
      p.k=0; p.alive=1; p.hp=p.mh=100; p.sh=0; p.med=0; p.shd=0; p.chug=0;
      p.shardType=null; p.shardActiveUntil=0; p.pulseDashes=0; p.buildMode=false;
      const spawn=rouletteSafePoint(p); p.x=spawn.x; p.y=spawn.y; p.lx=p.x; p.ly=p.y; p.rouletteStuck=0;
      p.rouletteRespawnAt=0; rouletteEquip(p,0);
    }
    G.alive=G.P.length;
    G.tip='Get eliminations to advance through weaker weapons. First to finish wins!';
    G.tt=4;
    $('hud').classList.remove('h'); $('en').classList.add('h');
  };
  const _killRoulette = kill;
  kill = function(p,o) {
    if (!rouletteActive || !G || G.mode!=='roulette') return _killRoulette(p,o);
    if (!p || !p.alive) return;
    p.alive=0; p.use=0; p.rl=0; p.rouletteRespawnAt=G.T+0.85;
    if (o && o!==p) {
      o.k=(o.k||0)+1;
      // Roulette siphon: restore up to 25 total, health first, then shield.
      // Both resources remain capped at their normal maximums.
      let siphon=25;
      const healthGain=Math.min(siphon,Math.max(0,(o.mh||100)-(o.hp||0)));
      o.hp=(o.hp||0)+healthGain; siphon-=healthGain;
      if(siphon>0) o.sh=Math.min(100,(o.sh||0)+siphon);
      o.rouletteStage=(o.rouletteStage||0)+1;
      G.feed.push([o.n+' eliminated '+p.n,G.T]);
      if (o===G.u && window.PixelProgress) window.PixelProgress.onEvent('elims',1);
      if (o.rouletteStage>=ROULETTE_GUN_ORDER.length) {
        G.rouletteWinner=o; G.fin=G.T; G.rouletteWon=o===G.u;
      } else rouletteEquip(o,o.rouletteStage);
    } else G.feed.push([p.n+' was eliminated',G.T]);
    G.alive=G.P.filter(q=>q.alive).length;
    snd(120,.18,'sawtooth',.05);
  };
  const _fireRoulette = fire;
  fire = function(p,altFire=false) {
    if(!rouletteActive||!G||G.mode!=='roulette'||!p||!p.rouletteKnife) return _fireRoulette(p,altFire);
    if(p.cd>0||p.rl>0||!p.alive)return;
    const knife=p.rouletteKnifeConfig||ROULETTE_KNIFE,cooldown=knife.cooldown??knife.rl??.48,damage=knife.d??52;
    p.cd=cooldown;p.knifeSwingUntil=G.T+Math.min(.24,cooldown*.5);
    const reach=knife.reach??knife.rg??76,halfArc=knife.cone??.92;let target=null,best=reach;
    for(const q of G.P){if(q===p||!q.alive)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>best)continue;const a=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(a-p.ang),Math.cos(a-p.ang));if(Math.abs(delta)>halfArc||!los(p,q))continue;best=d;target=q}
    if(target){dmg(target,damage,p);if(G.fx.length<300)for(let i=0;i<5;i++)G.fx.push({x:target.x,y:target.y,vx:(R()-.5)*95,vy:(R()-.5)*95,l:.22,c:'#f0e2c8',r:2+R()*2})}
    if(p===G.u){snd(target?190:115,.12,'triangle',.07);G.tip=target?'KNIFE HIT · '+damage:'KNIFE · GET CLOSER';G.tt=.45}
  };
  const _wantRoulette = want;
  want = function(b,l) {
    if (rouletteActive && G && G.mode==='roulette') return false;
    return _wantRoulette(b,l);
  };

  /* Roulette movement/spawn safety: clear blocked spawn points and recover stuck fighters. */
  function rouletteSafePoint(p, preferredAngle) {
    if (!G) return {x:C,y:C};
    const tries=28;
    for(let i=0;i<tries;i++){
      const a=(preferredAngle==null?R()*Math.PI*2:preferredAngle)+(i?i*2.399963229728653:0);
      const radius=260+(i%7)*58;
      const x=C+Math.cos(a)*radius, y=C+Math.sin(a)*radius;
      // Roulette has no building: remove any wall obstructing the spawn pocket.
      G.W=G.W.filter(w=>Math.hypot(w.x+w.w/2-x,w.y+w.h/2-y)>115);
      if(!hit(x,y,22)) return {x,y};
    }
    // Last-resort rescue: clear the immediate area and use a known central position.
    G.W=G.W.filter(w=>Math.hypot(w.x+w.w/2-C,w.y+w.h/2-C)>190);
    return {x:C,y:C};
  }
  const _mvRoulette = mv;
  mv = function(p,dx,dy) {
    if(!rouletteActive||!G||G.mode!=='roulette') return _mvRoulette(p,dx,dy);
    const ox=p.x, oy=p.y;
    _mvRoulette(p,dx,dy);
    const moved=Math.hypot(p.x-ox,p.y-oy);
    if(moved<.4 && Math.hypot(dx,dy)>.8) p.rouletteStuck=(p.rouletteStuck||0)+Math.min(.05,Math.hypot(dx,dy)/Math.max(1,p.sp||1));
    else p.rouletteStuck=Math.max(0,(p.rouletteStuck||0)-.12);
    if((p.rouletteStuck||0)>1.8){
      const target=p.tg&&p.tg.alive?p.tg:null;
      const a=target?Math.atan2(p.y-target.y,p.x-target.x):R()*Math.PI*2;
      const spot=rouletteSafePoint(p,a);
      p.x=spot.x;p.y=spot.y;p.lx=spot.x;p.ly=spot.y;p.rouletteStuck=0;
      p.tg=null;p.th=0;p.fl=0;
    }
  };

  /* E ability: a short, collision-safe forward burst while holding the Roulette knife. */
  window.tryRouletteKnifeDash = function() {
    if (!rouletteActive || !G || G.mode !== 'roulette' || !G.run || G.over || G.paused) return false;
    const p=G.u;
    if (!p || !p.alive || !p.rouletteKnife) return false;
    const now=G.T||0;
    if (now < (p.rouletteDashReadyAt||0)) {
      if (p===G.u) { G.tip='KNIFE DASH · '+Math.max(0,p.rouletteDashReadyAt-now).toFixed(1)+'s'; G.tt=.35; }
      return true;
    }
    const distance=54, steps=7, step=distance/steps, angle=p.ang||0;
    let travelled=0;
    for(let i=0;i<steps;i++){
      const ox=p.x,oy=p.y;
      mv(p,Math.cos(angle)*step,Math.sin(angle)*step);
      travelled+=Math.hypot(p.x-ox,p.y-oy);
      if(Math.hypot(p.x-ox,p.y-oy)<.2) break;
    }
    p.rouletteDashReadyAt=now+1.15;
    p.rouletteDashUntil=now+.16;
    if(G.fx&&G.fx.length<290){
      for(let i=0;i<5;i++)G.fx.push({x:p.x-Math.cos(angle)*i*5,y:p.y-Math.sin(angle)*i*5,vx:0,vy:0,l:.18,c:'#b9e8ff',r:3-i*.25});
    }
    if(p===G.u){snd(310,.09,'triangle',.045);G.tip=travelled>5?'KNIFE DASH':'BLOCKED';G.tt=.4}
    return true;
  };
  const _buildRoulette = build;
  build = function(p,a) {
    if(rouletteActive&&G&&G.mode==='roulette') return;
    return _buildRoulette(p,a);
  };

  const _drawRoulette = draw;
  draw = function() {
    if (rouletteActive && G && G.mode==='roulette' && G.run) {
      for (const p of G.P) if (!p.alive && p.rouletteRespawnAt && G.T>=p.rouletteRespawnAt && !G.rouletteWinner) {
        const a=R()*Math.PI*2, r=220+R()*180;
        const spot=rouletteSafePoint(p,a); p.x=spot.x; p.y=spot.y; p.lx=p.x; p.ly=p.y; p.rouletteStuck=0;
        p.hp=100; p.sh=0; p.alive=1; p.rouletteRespawnAt=0; p.fl=0; p.use=0;
      }
      G.alive=G.P.filter(p=>p.alive).length;
    }
    _drawRoulette();
    rouletteHud();
  };
  const _finishRoulette = finish;
  finish = function() {
    if (!rouletteActive || !G || G.mode!=='roulette') return _finishRoulette();
    if (G.over) return;
    const u=G.u, won=G.rouletteWinner===u;
    G.over=1; G.run=0; G.paused=0; gp(0);
    const coins=Math.max(20,(u.k||0)*12+(won?100:0));
    S.games++; S.kills+=(u.k||0); if(won)S.wins++; S.coins+=coins; G.c=coins;
    recordMatchResult(won);
    if(window.PixelProgress)window.PixelProgress.finishMatch({mode:'roulette',win:won,kills:u.k||0,duration:G.T});
    $('et').textContent=won?'ROULETTE WON!':'MATCH OVER';
    $('et').style.color=won?'#65f3e7':'#ff8aa9';
    $('ec').innerHTML='<div style="font-size:26px;color:#65f3e7">'+(won?'ALL WEAPONS MASTERED':'WEAPON '+Math.min(ROULETTE_GUN_ORDER.length,u.rouletteStage+1)+' / '+ROULETTE_GUN_ORDER.length)+'</div>Eliminations: '+(u.k||0)+'<br>Time: '+(G.T|0)+'s<br><span style="color:#ffd447">+'+coins+' coins</span>';
    $('x2').classList.add('h'); $('lg2').style.display='none'; $('en').classList.remove('h');
    $('hud').classList.add('h');
  };

  /* ---------- Desktop edition reward ---------- */
  // The Electron launcher adds ?desktop=1. This unlock is stored in the same
  // local game save used by the desktop app and is not granted on the web build.
  const isDesktopBuild = new URLSearchParams(location.search).get('desktop') === '1';
  if (isDesktopBuild) {
    window.PIXELROYALE_DESKTOP = true;
    const desktopSkinName = 'Desktop Royal';
    let desktopSkinIndex = SK.findIndex(x => x[0] === desktopSkinName);
    if (desktopSkinIndex < 0) {
      SK.push([desktopSkinName, '#ffc45c', 0]);
      desktopSkinIndex = SK.length - 1;
    }
    S.own = Array.isArray(S.own) ? S.own : [];
    S.own.length = Math.max(S.own.length, SK.length);
    S.own[desktopSkinIndex] = 1;
    save();
  }

  /* ---------- Windows-themed Desktop Royal skin ---------- */
  // Give the exclusive desktop skin its own readable Windows-inspired chest emblem.
  // body() is the shared top-down fighter renderer, so this appears in actual matches.
  if (isDesktopBuild) {
    const originalBody = body;
    body = function (col, hat, ang, gt, fl, rarity) {
      originalBody(col, hat, ang, gt, fl, rarity);
      if (S.skin !== desktopSkinIndex) return;
      cx.save();
      // Four blue panes with a slight perspective, like the Windows mark.
      cx.translate(-2.2, 0);
      cx.rotate(-0.08);
      cx.fillStyle = 'rgba(8,24,48,.9)';
      cx.strokeStyle = '#fff2cf';
      cx.lineWidth = 0.65;
      cx.beginPath(); cx.roundRect(-4.1, -3.8, 3.55, 3.25, 0.45); cx.fill(); cx.stroke();
      cx.beginPath(); cx.roundRect(0.35, -3.8, 3.55, 3.25, 0.45); cx.fill(); cx.stroke();
      cx.beginPath(); cx.roundRect(-4.1, 0.45, 3.55, 3.25, 0.45); cx.fill(); cx.stroke();
      cx.beginPath(); cx.roundRect(0.35, 0.45, 3.55, 3.25, 0.45); cx.fill(); cx.stroke();
      cx.fillStyle = '#27a8ff';
      cx.fillRect(-3.65, -3.35, 2.65, 2.35); cx.fillRect(0.8, -3.35, 2.65, 2.35);
      cx.fillRect(-3.65, 0.9, 2.65, 2.35); cx.fillRect(0.8, 0.9, 2.65, 2.35);
      cx.restore();
    };
  }

  selectMode('br');
})();
