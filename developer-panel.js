/* PixelRoyale Developer Panel — client-side offline test tools.
   Authorisation is confirmed by the Cloudflare Worker using a verified Firebase ID token.
   These tools never send gameplay commands to the Worker. */
(function () {
  "use strict";
  const style = document.createElement("style");
  style.textContent = `
    #prDevLauncher{position:fixed;right:14px;top:58px;z-index:40;display:none;padding:8px 12px;border:1px solid #55d6c2;border-radius:9px;background:#102b31;color:#b8fff3;font:900 10px Inter,"Segoe UI",sans-serif;letter-spacing:.12em;cursor:pointer;box-shadow:0 5px 18px #0006}
    #prDevPanel{position:fixed;z-index:10000;top:84px;right:18px;width:min(330px,calc(100vw - 24px));max-height:calc(100vh - 110px);overflow:auto;background:linear-gradient(155deg,#17263b,#0c1727);border:1px solid #4d6b85;border-radius:13px;box-shadow:0 18px 55px #000a;color:#edf3fc;font:600 12px Inter,"Segoe UI",sans-serif;display:none;touch-action:pan-y}
    #prDevPanel *{box-sizing:border-box}#prDevPanel .prdh{position:sticky;top:0;display:flex;align-items:center;gap:8px;padding:11px 12px;background:#1b3048;border-bottom:1px solid #405873;border-radius:12px 12px 0 0;cursor:move;touch-action:none}
    #prDevPanel .prdh strong{color:#8df2df;font-size:12px;letter-spacing:.12em;flex:1}
    #prDevPanel button{border:1px solid #526b85;border-radius:7px;background:#20364e;color:#eaf4ff;padding:6px 9px;font:800 10px Inter,"Segoe UI",sans-serif;cursor:pointer}
    #prDevPanel .prdbody{padding:11px;display:grid;gap:9px}
    #prDevPanel .prdsection{padding:9px;background:#0c192a;border:1px solid #2c435d;border-radius:9px;display:grid;gap:8px}
    #prDevPanel .prdlabel{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#d8e6f6}
    #prDevPanel .prdlabel small{color:#9db1c8;font-size:10px}
    #prDevPanel input[type=range]{width:100%;accent-color:#55d6c2}
    #prDevPanel input[type=color]{width:36px;height:25px;padding:0;border:0;background:transparent}
    #prDevPanel .prdrow{display:flex;gap:7px;flex-wrap:wrap}
    #prDevPanel .prdrow button{flex:1}
    #prDevPanel .prdtoggle{display:flex;align-items:center;gap:8px;color:#d8e6f6}
    #prDevPanel input[type=checkbox]{accent-color:#55d6c2}
    #prDevPanel .prdstatus{color:#93a9c2;font-size:10px;line-height:1.4}
    #prDevPanel.min{width:205px;overflow:hidden}#prDevPanel.min .prdbody{display:none}
    @media(max-width:600px){#prDevPanel{top:54px;right:8px;width:min(310px,calc(100vw - 16px));max-height:calc(100vh - 65px)}#prDevLauncher{top:54px;right:8px}}
  `;
  document.head.appendChild(style);
  let authorized = false, esp = false, aim = false, noclip = false, speed = 1, espColor = "#55d6c2";
  let panel, launcher, body, status, header, minimized = false, drag = null;
  function offlineMatch() {
    return !!(authorized && typeof G !== "undefined" && G && G.run && G.u &&
      (G.mode === "br" || G.mode === "box") && Array.isArray(G.P) &&
      G.P.some(p => p && p.bot) && typeof mpOnline !== "undefined" && !mpOnline &&
      typeof mpSocket !== "undefined" && (!mpSocket || mpSocket.readyState !== WebSocket.OPEN) &&
      typeof mpMatchId !== "undefined" && !mpMatchId);
  }
  function setStatus(message) { if (status) status.textContent = message; }
  function stopTools() { esp = false; aim = false; noclip = false; speed = 1; if (panel) syncControls(); }
  function closePanel() { if (panel) panel.style.display = "none"; stopTools(); }
  function syncControls() {
    if (!panel) return;
    panel.querySelector("#prDevEsp").checked = esp;
    panel.querySelector("#prDevAim").checked = aim;
    panel.querySelector("#prDevNoclip").checked = noclip;
    panel.querySelector("#prDevSpeed").value = String(speed);
    panel.querySelector("#prDevSpeedValue").textContent = speed.toFixed(1) + "x";
    panel.querySelector("#prDevColor").value = espColor;
  }
  function ensurePanel() {
    if (panel) return;
    launcher = document.createElement("button");
    launcher.id = "prDevLauncher";
    launcher.type = "button";
    launcher.textContent = "DEVELOPER";
    launcher.addEventListener("click", openPanel);
    document.body.appendChild(launcher);
    panel = document.createElement("aside");
    panel.id = "prDevPanel";
    panel.setAttribute("aria-label", "PixelRoyale Developer Panel");
    panel.innerHTML = `
      <div class="prdh" id="prDevDrag"><strong>PIXELROYALE · DEV</strong><button id="prDevMin" type="button">MIN</button><button id="prDevClose" type="button">×</button></div>
      <div class="prdbody">
        <div class="prdsection">
          <label class="prdtoggle"><input id="prDevEsp" type="checkbox"> Bot ESP</label>
          <label class="prdtoggle"><input id="prDevAim" type="checkbox"> Aim at nearest bot</label>
          <label class="prdtoggle"><input id="prDevNoclip" type="checkbox"> Noclip</label>
          <label class="prdlabel">ESP colour <input id="prDevColor" type="color" value="#55d6c2"></label>
        </div>
        <div class="prdsection">
          <label class="prdlabel">Speed multiplier <b id="prDevSpeedValue">1.0x</b></label>
          <input id="prDevSpeed" type="range" min="1" max="3" step="0.1" value="1">
        </div>
        <div class="prdsection">
          <div class="prdtoggle">BOT ACTIONS</div>
          <div class="prdrow"><button id="prDevTeleport" type="button">TELEPORT TO NEAREST</button></div>
          <div class="prdrow"><button id="prDevKillOne" type="button">ELIMINATE NEAREST</button><button id="prDevKillAll" type="button">ELIMINATE ALL</button></div>
        </div>
        <div class="prdstatus" id="prDevStatus">Offline bot match tools only. No multiplayer commands are sent.</div>
      </div>`;
    document.body.appendChild(panel);
    body = panel.querySelector(".prdbody");
    status = panel.querySelector("#prDevStatus");
    header = panel.querySelector("#prDevDrag");
    panel.querySelector("#prDevClose").addEventListener("click", closePanel);
    panel.querySelector("#prDevMin").addEventListener("click", () => {
      minimized = !minimized; panel.classList.toggle("min", minimized);
      panel.querySelector("#prDevMin").textContent = minimized ? "OPEN" : "MIN";
    });
    panel.querySelector("#prDevEsp").addEventListener("change", e => { if (!offlineMatch()) return closePanel(); esp = e.target.checked; });
    panel.querySelector("#prDevAim").addEventListener("change", e => { if (!offlineMatch()) return closePanel(); aim = e.target.checked; });
    panel.querySelector("#prDevNoclip").addEventListener("change", e => { if (!offlineMatch()) return closePanel(); noclip = e.target.checked; });
    panel.querySelector("#prDevSpeed").addEventListener("input", e => { if (!offlineMatch()) return closePanel(); speed = Math.max(1, Math.min(3, Number(e.target.value) || 1)); syncControls(); });
    panel.querySelector("#prDevColor").addEventListener("input", e => { espColor = /^#[0-9a-f]{6}$/i.test(e.target.value) ? e.target.value : "#55d6c2"; });
    panel.querySelector("#prDevTeleport").addEventListener("click", teleportNearest);
    panel.querySelector("#prDevKillOne").addEventListener("click", () => eliminateBots(false));
    panel.querySelector("#prDevKillAll").addEventListener("click", () => eliminateBots(true));
    header.addEventListener("pointerdown", e => {
      if (e.target.closest("button")) return;
      const rect = panel.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      panel.style.left = rect.left + "px"; panel.style.top = rect.top + "px";
      panel.style.right = "auto"; header.setPointerCapture(e.pointerId);
    });
    header.addEventListener("pointermove", e => {
      if (!drag) return;
      const left = Math.max(4, Math.min(innerWidth - panel.offsetWidth - 4, drag.left + e.clientX - drag.x));
      const top = Math.max(4, Math.min(innerHeight - 44, drag.top + e.clientY - drag.y));
      panel.style.left = left + "px"; panel.style.top = top + "px";
    });
    const release = () => { drag = null; };
    header.addEventListener("pointerup", release); header.addEventListener("pointercancel", release);
    syncControls();
  }
  function nearestBot() {
    if (!offlineMatch()) return null;
    return G.P.filter(p => p && p !== G.u && p.bot && p.alive)
      .sort((a, b) => Math.hypot(a.x - G.u.x, a.y - G.u.y) - Math.hypot(b.x - G.u.x, b.y - G.u.y))[0] || null;
  }
  async function openPanel() {
    const account = window.PRAccount;
    if (!account || typeof account.verifyDeveloperAccess !== "function" ||
        !await account.verifyDeveloperAccess(true)) { authorized = false; closePanel(); return; }
    authorized = true;
    if (!offlineMatch()) { ensurePanel(); launcher.style.display = "none"; setStatus("Start an offline Battle Royale or Box Fights match with bots to use these tools."); return; }
    ensurePanel(); launcher.style.display = "block"; panel.style.display = "block";
    minimized = false; panel.classList.remove("min"); syncControls();
    setStatus("Offline match confirmed · " + G.P.filter(p => p && p.bot && p.alive).length + " living bots.");
  }
  function teleportNearest() {
    if (!offlineMatch()) return closePanel();
    const bot = nearestBot(); if (!bot) return setStatus("No living bots found.");
    const base = Math.atan2(G.u.y - bot.y, G.u.x - bot.x);
    let point = null;
    for (let i = 0; i < 24; i++) {
      const a = base + i * Math.PI / 12, x = bot.x + Math.cos(a) * 48, y = bot.y + Math.sin(a) * 48;
      if (!hit(x, y, 13)) { point = { x, y }; break; }
    }
    if (!point) return setStatus("No safe teleport position near that bot.");
    G.u.x = point.x; G.u.y = point.y; G.u.lx = point.x; G.u.ly = point.y;
    setStatus("Teleported near " + bot.n + ".");
  }
  function eliminateBots(all) {
    if (!offlineMatch()) return closePanel();
    const bots = G.P.filter(p => p && p.bot && p.alive);
    if (!bots.length) return setStatus("No living bots remain.");
    const targets = all ? bots : [nearestBot()].filter(Boolean);
    for (const bot of targets) kill(bot, G.u);
    setStatus((all ? "Eliminated " + targets.length : "Eliminated " + targets[0].n) + " bot" + (targets.length === 1 ? "" : "s") + ".");
  }
  function drawEsp() {
    if (!esp || !offlineMatch() || !G.u.alive) return;
    const sx = cv.width / Math.max(1, innerWidth), sy = cv.height / Math.max(1, innerHeight);
    const px = (G.u.x - cam.x) * Z * sx, py = (G.u.y - cam.y) * Z * sy;
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.lineWidth = Math.max(1, 1.5 * sx);
    for (const bot of G.P) {
      if (!bot || !bot.bot || !bot.alive) continue;
      const x = (bot.x - cam.x) * Z * sx, y = (bot.y - cam.y) * Z * sy;
      const bw = 36 * Z * sx, bh = 30 * Z * sy;
      cx.strokeStyle = espColor; cx.fillStyle = espColor + "20";
      cx.strokeRect(x - bw / 2, y - bh / 2, bw, bh); cx.fillRect(x - bw / 2, y - bh / 2, bw, bh);
      cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x, y); cx.stroke();
      cx.fillStyle = "#07111d"; cx.fillRect(x - 31 * sx, y - 31 * sy, 62 * sx, 5 * sy);
      cx.fillStyle = bot.hp / Math.max(1, bot.mh) > .4 ? "#63e68b" : "#ff667d";
      cx.fillRect(x - 30 * sx, y - 30 * sy, 60 * sx * Math.max(0, bot.hp) / Math.max(1, bot.mh), 3 * sy);
      cx.font = "900 " + Math.max(9, 10 * sx) + "px Segoe UI,Arial"; cx.textAlign = "center";
      cx.lineWidth = 3 * sx; cx.strokeStyle = "#07111d"; cx.strokeText(bot.n, x, y - 39 * sy);
      cx.fillStyle = "#f1f6ff"; cx.fillText(bot.n, x, y - 39 * sy);
    }
    cx.restore();
  }
  const baseMove = mv;
  mv = function (player, dx, dy) {
    if (player !== G?.u || !offlineMatch()) return baseMove(player, dx, dy);
    dx *= speed; dy *= speed;
    if (!noclip) return baseMove(player, dx, dy);
    let x = player.x + dx, y = player.y + dy;
    if (G.mode === "box") {
      x = Math.max(C - 600, Math.min(C + 600, x));
      y = Math.max(C - 360, Math.min(C + 360, y));
    } else {
      const d = Math.hypot(x - C, y - C);
      if (d > IR - 14) { x = C + (x - C) * (IR - 14) / d; y = C + (y - C) * (IR - 14) / d; }
    }
    player.x = x; player.y = y;
    return;
  };
  const baseUpdate = upd;
  upd = function (dt) {
    baseUpdate(dt);
    if (!offlineMatch()) { if (esp || aim || noclip || speed !== 1) { closePanel(); if (launcher) launcher.style.display = "none"; } return; }
    if (aim && G.u.alive) {
      const bot = nearestBot();
      if (bot) G.u.ang = Math.atan2(bot.y - G.u.y, bot.x - G.u.x);
    }
    if (launcher && authorized) launcher.style.display = "block";
  };
  const baseDraw = draw;
  draw = function () { baseDraw(); drawEsp(); };
  window.addEventListener("pr-developer-auth-changed", e => {
    authorized = !!(e.detail && e.detail.authorized);
    if (!authorized) { closePanel(); if (launcher) launcher.style.display = "none"; }
    else { ensurePanel(); launcher.style.display = offlineMatch() ? "block" : "none"; }
  });
  if (window.PRAccount && window.PRAccount.isDeveloper) {
    authorized = true; ensurePanel(); launcher.style.display = offlineMatch() ? "block" : "none";
  }
  window.addEventListener("beforeunload", closePanel);
  window.openPRDeveloperPanel = openPanel;
  window.closePRDeveloperPanel = closePanel;
})();