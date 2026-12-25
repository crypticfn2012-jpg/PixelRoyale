/* PixelRoyale accessibility and unified input layer.
   This module intentionally routes device input into the existing game loop;
   it does not change multiplayer packets or server-authoritative state. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const identity = [1,0,0, 0,1,0, 0,0,1];
  const visionMatrices = {
    protanopia:[.567,.433,0,.558,.442,0,0,.242,.758],
    deuteranopia:[.625,.375,0,.7,.3,0,0,.3,.7],
    tritanopia:[.95,.05,0,0,.433,.567,0,.475,.525]
  };
  const profiles = {
    normal:{label:'Normal vision / Disabled',matrix:identity},
    protanopia:{label:'Protanopia',matrix:visionMatrices.protanopia},
    protanomaly:{label:'Protanomaly',matrix:visionMatrices.protanopia,factor:.5},
    deuteranopia:{label:'Deuteranopia',matrix:visionMatrices.deuteranopia},
    deuteranomaly:{label:'Deuteranomaly',matrix:visionMatrices.deuteranopia,factor:.5},
    tritanopia:{label:'Tritanopia',matrix:visionMatrices.tritanopia},
    tritanomaly:{label:'Tritanomaly',matrix:visionMatrices.tritanopia,factor:.5}
  };
  const defaults = {
    graphicsQuality:'high',textureQuality:'high',fpsLimit:0,vsync:true,mouseSensitivity:1,visualSoundEffects:false,settingsTab:'graphics',
    colorblindProfile:'normal',colorblindIntensity:100,
    hudScale:1,hudOpacity:1,showKillFeed:true,showDamageNumbers:true,showDamageFlash:true,showCrosshair:true,showHitMarkers:true,crosshairSize:1,crosshairColor:'#ffffff',
    controller:{deadzone:0.16,sensitivity:1,horizontalSensitivity:1,verticalSensitivity:1,invertX:false,invertY:false,vibration:true,vibrationIntensity:.55,preset:'standard',buttonMap:{}},
    mobile:{buttonScale:1,buttonOpacity:.92,joystickScale:1,layoutPhone:null,layoutTablet:null,layoutDevice:null}
  };
  Object.assign(DEFAULT_GAME_SETTINGS, defaults);
  S.settings = Object.assign({}, defaults, S.settings || {});
  S.settings.controller = Object.assign({}, defaults.controller, S.settings.controller || {});
  S.settings.mobile = Object.assign({}, defaults.mobile, S.settings.mobile || {});
  S.settings.controller.buttonMap = Object.assign({}, S.settings.controller.buttonMap || {});

  const svgNS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(svgNS,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  const filter=document.createElementNS(svgNS,'filter');
  filter.setAttribute('id','prVisionFilter');
  filter.setAttribute('color-interpolation-filters','sRGB');
  const matrix=document.createElementNS(svgNS,'feColorMatrix');
  matrix.setAttribute('type','matrix');
  filter.appendChild(matrix);svg.appendChild(filter);document.body.appendChild(svg);
  const css=document.createElement('style');
  css.textContent=`
    canvas#g,#mm{filter:url(#prVisionFilter)}
    :root{--pr-health:#45d879;--pr-shield:#42bfff;--pr-enemy:#ff626d;--pr-team:#48e4cb;--pr-build:#55baff;--pr-crosshair:#fff}
    .hp i{background:linear-gradient(#9bf2b5,var(--pr-health))!important}
    .sh i{background:linear-gradient(#a7e8ff,var(--pr-shield))!important}
    #prInputToast{position:fixed;z-index:80;top:calc(58px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);padding:8px 13px;background:#101c30ed;border:1px solid #4b668a;border-radius:8px;color:#edf5ff;font:800 11px system-ui;pointer-events:none;opacity:0;transition:opacity .18s}
    #prInputToast.show{opacity:1}
    #mb.pr-touch-layout{width:138px;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
    #mb.pr-touch-layout .b{min-height:30px!important;opacity:var(--pr-touch-opacity,.92);transform:scale(var(--pr-touch-scale,1));transform-origin:center}
    #mb.pr-touch-layout #bf{grid-column:1/-1}
    .pr-preview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0;padding:10px;background:#091426;border:1px solid #30445f;border-radius:10px}
    .pr-swatch{min-width:0;padding:8px 5px;border-radius:7px;text-align:center;font-size:10px;font-weight:900;color:#07111e;text-shadow:none}
    .pr-swatch small{display:block;color:#102033;font-size:9px}
    .pr-settings-shell{min-width:0}.pr-settings-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:10px 0 14px;position:sticky;top:0;z-index:4;padding:6px 0;background:#091426}.pr-settings-tab{min-width:0!important;padding:9px 4px;font-size:10px;white-space:nowrap}.pr-settings-tab.active{background:linear-gradient(135deg,#ffb451,#e98b35);color:#241608;border-color:#ffd18e;box-shadow:0 2px 0 #9c5724}.pr-settings-panel[hidden]{display:none!important}.pr-settings-panel{min-width:0}

    #prSoundViz{position:fixed;inset:0;width:100%;height:100%;z-index:19;pointer-events:none}
    #prHudStage{position:relative;width:100%;aspect-ratio:16/9;max-height:42vh;overflow:hidden;background:linear-gradient(135deg,#101d32,#1b2d49);border:1px solid #4a6384;border-radius:10px;touch-action:none}
    #prHudStage:before{content:'PIXELROYALE · LANDSCAPE PREVIEW';position:absolute;left:8px;top:7px;color:#8fa8c8;font:800 8px system-ui;letter-spacing:.12em;pointer-events:none}
    .pr-layout-item{position:absolute;display:grid;place-items:center;min-width:22px;min-height:18px;padding:2px;background:#172b45e8;border:1px solid #8bb1d8;border-radius:6px;color:#fff;font:900 8px system-ui;touch-action:none;user-select:none;cursor:grab}
    .pr-layout-item.selected{border:2px solid #ffb451;box-shadow:0 0 0 2px #ffb45155}
    .pr-layout-item.pad{border-radius:50%;background:#3c6b8b88;border:1px dashed #b9e6ff}
    .pr-layout-item.fire{background:#a63838e8;border-color:#ffb5a9}
    .pr-layout-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
    /* Keep the game's own visibility state in control. A saved custom layout must not force touch controls on in menus or settings. */
    #mb.pr-custom-layout{position:fixed;inset:0;width:100%;height:100%;right:auto;bottom:auto;pointer-events:none;z-index:8}
    #mb.pr-custom-layout .b{position:absolute;pointer-events:auto;grid-column:auto;min-width:0!important;max-width:none;margin:0;box-sizing:border-box}
    @media(max-width:600px){.pr-preview{grid-template-columns:repeat(2,minmax(0,1fr))}.pr-settings-tabs{gap:3px}.pr-settings-tab{font-size:9px;padding:8px 2px}}
  `;
  document.head.appendChild(css);

  function applyVision(){
    const q=S.settings,profile=profiles[q.colorblindProfile]||profiles.normal;
    const strength=clamp((Number(q.colorblindIntensity)||0)/100*(profile.factor||1),0,1);
    const m=identity.map((v,i)=>v+(profile.matrix[i]-v)*strength);
    matrix.setAttribute('values',m[0]+' '+m[1]+' '+m[2]+' 0 0 '+m[3]+' '+m[4]+' '+m[5]+' 0 0 '+m[6]+' '+m[7]+' '+m[8]+' 0 0 0 0 0 1 0');
    const root=document.documentElement;
    const palettes={
      normal:['#45d879','#42bfff','#ff626d','#48e4cb','#55baff'],
      protanopia:['#f0d34f','#35c9e8','#d85bb8','#48e4cb','#4b9fff'],
      protanomaly:['#d9d05a','#3dc5e8','#d66b9d','#48e4cb','#4b9fff'],
      deuteranopia:['#f2cf4a','#43bfff','#ef6c9c','#40d9ef','#5b9bff'],
      deuteranomaly:['#d7d35a','#42bfff','#e96d86','#43dce8','#5b9bff'],
      tritanopia:['#54d98b','#e4a84b','#ed6478','#40c5d8','#b18cff'],
      tritanomaly:['#4fd58b','#d8b052','#e86d79','#43cbd9','#a78bfa']
    };
    const p=palettes[q.colorblindProfile]||palettes.normal;
    ['--pr-health','--pr-shield','--pr-enemy','--pr-team','--pr-build'].forEach((k,i)=>root.style.setProperty(k,p[i]));
  }
  function persist(){save();applyVision()}
  window.setPRVision=(profile,value)=>{
    if(!profiles[profile])return;
    S.settings.colorblindProfile=profile;
    if(value!==undefined)S.settings.colorblindIntensity=clamp(Number(value)||0,0,100);
    persist();
    const out=$('prVisionValue');if(out)out.textContent=S.settings.colorblindIntensity+'%';
    const preview=$('prVisionPreview');if(preview)preview.innerHTML=previewMarkup();
  };
  function previewMarkup(){
    const p=getPalette();
    return [['Health',p[0]],['Shield',p[1]],['Enemy',p[2]],['Teammate',p[3]],['Build',p[4]],['Loot / marker','#e7bd58']].map(x=>'<div class="pr-swatch" style="background:'+x[1]+'">'+x[0]+'<small>Preview</small></div>').join('');
  }
  function getPalette(){const p={normal:['#45d879','#42bfff','#ff626d','#48e4cb','#55baff'],protanopia:['#f0d34f','#35c9e8','#d85bb8','#48e4cb','#4b9fff'],protanomaly:['#d9d05a','#3dc5e8','#d66b9d','#48e4cb','#4b9fff'],deuteranopia:['#f2cf4a','#43bfff','#ef6c9c','#40d9ef','#5b9bff'],deuteranomaly:['#d7d35a','#42bfff','#e96d86','#43dce8','#5b9bff'],tritanopia:['#54d98b','#e4a84b','#ed6478','#40c5d8','#b18cff'],tritanomaly:['#4fd58b','#d8b052','#e86d79','#43cbd9','#a78bfa']};return p[S.settings.colorblindProfile]||p.normal}
  function visionMarkup(){
    const opts=Object.entries(profiles).map(([k,v])=>'<option value="'+k+'" '+(S.settings.colorblindProfile===k?'selected':'')+'>'+v.label+'</option>').join('');
    return '<div class="settings-section" id="pr-colourblind"><h3>Colour vision accessibility</h3><p class="settings-note">Colour correction is applied to the game canvas and minimap, with a separate high-contrast interface palette. Use the preview to check important information before playing.</p><label class="setting-line"><span>Colour vision profile</span><select class="graphics-select" onchange="setPRVision(this.value)">'+opts+'</select></label><label class="setting-line"><span>Correction intensity<small>Adjust the strength of the selected profile.</small><output id="prVisionValue" class="setting-value">'+S.settings.colorblindIntensity+'%</output></span><input type="range" min="0" max="100" step="5" value="'+S.settings.colorblindIntensity+'" oninput="setPRVision(S.settings.colorblindProfile,this.value)"></label><div class="pr-preview" id="prVisionPreview">'+previewMarkup()+'</div><button class="b g" onclick="setPRVision(\'normal\',100)">Reset colourblind settings</button></div>';
  }
  const buttonLabels=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2','Back / Share','Start / Options','Left stick click','Right stick click','D-pad Up','D-pad Down','D-pad Left','D-pad Right'];
  function controllerBindingsMarkup(){
    return actionNames.map(name=>{
      const selected=Number(S.settings.controller.buttonMap[name]??standardMap[name]);
      return '<label class="setting-line"><span>'+name.charAt(0).toUpperCase()+name.slice(1)+'</span><select class="graphics-select" onchange="setPRControllerButton(\''+name+'\',this.value)">'+buttonLabels.map((label,i)=>'<option value="'+i+'" '+(selected===i?'selected':'')+' '+([6,7].includes(i)?'disabled':'')+'>'+label+'</option>').join('')+'</select></label>';
    }).join('');
  }
  const controllerPresets={
    standard:{pickup:2,build:1,edit:3,reload:0,med:4,shield:5,chug:10,pause:9,next:15,previous:14,dash:11},
    alternate:{pickup:0,build:2,edit:1,reload:3,med:5,shield:4,chug:10,pause:9,next:14,previous:15,dash:11}
  };
  window.setPRControllerPreset=preset=>{
    if(preset==='custom'){S.settings.controller.preset='custom';persist();pn('settings');return}
    const map=controllerPresets[preset];if(!map)return;
    S.settings.controller.buttonMap=Object.assign({},map);S.settings.controller.preset=preset;persist();pn('settings');
  };
  window.setPRControllerButton=(name,value)=>{
    if(!actionNames.includes(name))return;
    const index=Number(value),current=S.settings.controller.buttonMap||{};
    if(index===6||index===7){notify('LT and RT are reserved for fire controls');pn('settings');return}
    const used=actionNames.find(other=>other!==name&&Number(current[other]??standardMap[other])===index);
    if(used){notify('That button is already assigned to '+used);pn('settings');return}
    current[name]=index;S.settings.controller.buttonMap=current;S.settings.controller.preset='custom';persist();pn('settings');
  };
  function controllerMarkup(){
    const c=S.settings.controller;
    return '<div class="settings-section" id="pr-controller"><h3>Controller</h3><p class="settings-note">Standard-mapped gamepads are supported through the browser Gamepad API. Controller input works in matches as well as menus; native desktop support depends on the desktop wrapper exposing the browser Gamepad API.</p>'+
      '<label class="setting-line"><span>Right-stick sensitivity</span><input type="range" min=".3" max="2.5" step=".05" value="'+c.sensitivity+'" oninput="setPRController(\'sensitivity\',this.value)"></label>'+
      '<label class="setting-line"><span>Stick deadzone<small>Ignore small accidental stick movement.</small></span><input type="range" min="0" max=".4" step=".01" value="'+c.deadzone+'" oninput="setPRController(\'deadzone\',this.value)"></label>'+
      '<label class="setting-line"><span>Horizontal look sensitivity</span><input type="range" min=".3" max="2.5" step=".05" value="'+c.horizontalSensitivity+'" oninput="setPRController(\'horizontalSensitivity\',this.value)"></label>'+
      '<label class="setting-line"><span>Vertical look sensitivity</span><input type="range" min=".3" max="2.5" step=".05" value="'+c.verticalSensitivity+'" oninput="setPRController(\'verticalSensitivity\',this.value)"></label>'+
      '<label class="setting-line"><span>Invert horizontal look</span><input type="checkbox" '+(c.invertX?'checked':'')+' onchange="setPRController(\'invertX\',this.checked)"></label>'+
      '<label class="setting-line"><span>Invert vertical look</span><input type="checkbox" '+(c.invertY?'checked':'')+' onchange="setPRController(\'invertY\',this.checked)"></label>'+
      '<label class="setting-line"><span>Controller vibration</span><input type="checkbox" '+(c.vibration?'checked':'')+' onchange="setPRController(\'vibration\',this.checked)"></label>'+
      '<label class="setting-line"><span>Vibration intensity</span><input type="range" min="0" max="1" step=".05" value="'+c.vibrationIntensity+'" oninput="setPRController(\'vibrationIntensity\',this.value)"></label>'+
      '<div class="settings-section"><h3>Button mapping</h3><p class="settings-note">Choose a preset or assign a standard gamepad button to each action. Conflicting assignments and fire-trigger conflicts are rejected.</p><label class="setting-line"><span>Controller preset</span><select class="graphics-select" onchange="setPRControllerPreset(this.value)"><option value="standard" '+(c.preset==='standard'?'selected':'')+'>Standard</option><option value="alternate" '+(c.preset==='alternate'?'selected':'')+'>Alternate</option><option value="custom" '+(c.preset==='custom'?'selected':'')+'>Custom</option></select></label>'+controllerBindingsMarkup()+'</div>'+
      '<p class="settings-note" id="prGamepadStatus">Searching for a controller…</p><button class="b g" onclick="resetPRController()">Reset controller settings</button></div>';
  }
  window.setPRController=(name,value)=>{
    if(!(name in defaults.controller))return;
    const bool=['invertX','invertY','vibration'].includes(name);
    S.settings.controller[name]=bool?!!value:Number(value);
    persist();
  };
  window.resetPRController=()=>{S.settings.controller=Object.assign({},defaults.controller);persist();pn('settings')};
  window.resetPRHud=()=>{S.settings.hudScale=1;S.settings.hudOpacity=1;S.settings.showKillFeed=true;S.settings.showDamageNumbers=true;S.settings.showDamageFlash=true;S.settings.showCrosshair=true;S.settings.showHitMarkers=true;S.settings.crosshairSize=1;S.settings.crosshairColor='#ffffff';persist();applyHudStyle();pn('settings')};
  window.setPRHud=(name,value)=>{
    if(!['hudScale','hudOpacity','showKillFeed','showDamageNumbers','showDamageFlash','showCrosshair','showHitMarkers','crosshairSize','crosshairColor'].includes(name))return;
    if(name==='hudScale')S.settings.hudScale=clamp(Number(value)||1,.7,1.25);
    else if(name==='hudOpacity')S.settings.hudOpacity=clamp(Number(value)||0,.35,1);
    else if(name==='crosshairSize')S.settings.crosshairSize=clamp(Number(value)||1,.6,2);
    else if(name==='crosshairColor')S.settings.crosshairColor=['#ffffff','#55d6c2','#ffb451','#ff5ab7','#a8f06a'].includes(value)?value:'#ffffff';
    else S.settings[name]=!!value;
    persist();applyHudStyle();
  };
  function applyHudStyle(){
    const q=S.settings,scale=clamp(Number(q.hudScale)||1,.7,1.25),opacity=clamp(Number(q.hudOpacity)||0,.35,1);
    ['tl','zt','feed','mm','bars','wp','tip'].forEach(id=>{const el=$(id);if(!el)return;el.style.zoom=String(scale);el.style.opacity=String(opacity)});
    const feed=$('feed');if(feed)feed.style.display=q.showKillFeed===false?'none':'';
    const flash=$('dm');if(flash)flash.style.display=q.showDamageFlash===false?'none':'';
  }
  window.setPRMobile=(name,value)=>{
    if(!(name in defaults.mobile))return;
    S.settings.mobile[name]=Number(value);persist();applyMobileStyle();
  };
  window.resetPRMobile=()=>{S.settings.mobile=Object.assign({},defaults.mobile);persist();applyMobileStyle();pn('settings')};
  const layoutBase={
    movePad:{x:3,y:62,w:15,h:32,label:'MOVE',pad:true},
    aimPad:{x:67,y:62,w:15,h:32,label:'AIM',pad:true},
    bprev:{x:81,y:39,w:8,h:9,label:'PREV'},
    bnext:{x:89,y:39,w:8,h:9,label:'NEXT'},
    bw:{x:81,y:50,w:8,h:9,label:'BUILD'},
    bt:{x:89,y:50,w:8,h:9,label:'EDIT'},
    bpk:{x:81,y:61,w:8,h:9,label:'PICKUP'},
    br:{x:89,y:61,w:8,h:9,label:'RELOAD'},
    bm:{x:81,y:72,w:8,h:9,label:'MED'},
    bj:{x:89,y:72,w:8,h:9,label:'SHIELD'},
    bch:{x:81,y:83,w:8,h:9,label:'CHUG'},
    bs:{x:89,y:83,w:8,h:9,label:'SWAP'},
    bpd:{x:93,y:82,w:6,h:9,label:'DASH'},
    bf:{x:84,y:88,w:14,h:10,label:'FIRE',fire:true},
    bpause:{x:93,y:5,w:5,h:8,label:'PAUSE'}
  };
  let selectedLayoutItem='bf',layoutDrag=null,layoutDraft=null;
  const layoutKey=()=>S.settings.mobile.layoutDevice==='tablet'?'layoutTablet':S.settings.mobile.layoutDevice==='phone'?'layoutPhone':innerWidth>=900?'layoutTablet':'layoutPhone';
  function currentLayout(){return Object.assign({},...Object.keys(layoutBase).map(id=>({[id]:Object.assign({},layoutBase[id],(S.settings.mobile||{} )[layoutKey()]&&S.settings.mobile[layoutKey()][id]||{})})))}
  function saveCurrentLayout(layout){S.settings.mobile[layoutKey()]=layout;persist();applySavedLayout()}
  function applySavedLayout(){
    const m=S.settings.mobile||defaults.mobile,layout=m[layoutKey()],mb=$('mb');
    if(!mb)return;
    if(!layout){
      mb.classList.remove('pr-custom-layout');
      Object.keys(layoutBase).forEach(id=>{const el=$(id);if(!el)return;['position','left','top','right','bottom','width','height','aspect-ratio','min-height','padding','font-size','display'].forEach(k=>el.style.removeProperty(k))});
      return;
    }
    mb.classList.add('pr-custom-layout');
    Object.keys(layoutBase).forEach(id=>{
      const el=$(id);if(!el)return;const p=layout[id]||layoutBase[id];
      if(id==='movePad'||id==='aimPad'){
        el.style.left=clamp(p.x,0,100-p.w)+'%';el.style.top=clamp(p.y,0,100-p.h)+'%';el.style.right='auto';el.style.bottom='auto';
        el.style.width=clamp(p.w,9,22)+'%';el.style.height='auto';el.style.aspectRatio='1';
      }else{
        el.style.position='absolute';el.style.left=clamp(p.x,0,100-p.w)+'%';el.style.top=clamp(p.y,0,100-p.h)+'%';el.style.right='auto';el.style.bottom='auto';
        el.style.width=clamp(p.w,4,20)+'%';el.style.height=clamp(p.h,5,16)+'%';el.style.minHeight='24px';el.style.padding='2px';el.style.fontSize='clamp(7px,1.1vw,11px)';
        el.style.display=p.hidden?'none':'';
      }
    });
  }
  function applyMobileStyle(){
    const m=S.settings.mobile||defaults.mobile,mb=$('mb');
    if(mb){mb.style.setProperty('--pr-touch-scale',String(clamp(Number(m.buttonScale)||1,.75,1.3)));mb.style.setProperty('--pr-touch-opacity',String(clamp(Number(m.buttonOpacity)||.92,.35,1)))}
    ['movePad','aimPad'].forEach(id=>{const el=$(id);if(el)el.style.transform='scale('+clamp(Number(m.joystickScale)||1,.75,1.35)+')'});
    applySavedLayout();
  }
  function renderHudLayoutEditor(){
    const stage=$('prHudStage');if(!stage)return;
    const layout=currentLayout();stage.innerHTML='';
    Object.entries(layout).forEach(([id,p])=>{
      const item=document.createElement('div');item.className='pr-layout-item'+(p.pad?' pad':'')+(p.fire?' fire':'')+(id===selectedLayoutItem?' selected':'');
      item.dataset.layoutId=id;item.textContent=p.label;item.style.left=p.x+'%';item.style.top=p.y+'%';item.style.width=p.w+'%';item.style.height=p.h+'%';item.style.display=p.hidden?'none':'grid';
      item.addEventListener('pointerdown',e=>{
        e.preventDefault();selectedLayoutItem=id;layoutDraft=currentLayout();
        layoutDrag={id,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,originX:p.x,originY:p.y};
        item.setPointerCapture(e.pointerId);
        stage.querySelectorAll('.pr-layout-item').forEach(n=>n.classList.toggle('selected',n.dataset.layoutId===id));
        updateLayoutTools(layoutDraft);
      });
      item.addEventListener('pointermove',e=>{
        if(!layoutDrag||layoutDrag.id!==id||layoutDrag.pointer!==e.pointerId)return;
        const r=stage.getBoundingClientRect(),q=layoutDraft[id];
        q.x=clamp(layoutDrag.originX+(e.clientX-layoutDrag.startX)/r.width*100,0,100-q.w);
        q.y=clamp(layoutDrag.originY+(e.clientY-layoutDrag.startY)/r.height*100,0,100-q.h);
        item.style.left=q.x+'%';item.style.top=q.y+'%';
      });
      const end=e=>{if(layoutDrag&&layoutDrag.id===id&&layoutDrag.pointer===e.pointerId){layoutDrag=null;saveCurrentLayout(layoutDraft);layoutDraft=null;renderHudLayoutEditor()}};
      item.addEventListener('pointerup',end);item.addEventListener('pointercancel',end);
      stage.appendChild(item);
    });
    const device=$('prLayoutDevice');if(device)device.value=S.settings.mobile.layoutDevice|| (innerWidth>=900?'tablet':'phone');
    const select=$('prLayoutSelect');if(select)select.value=selectedLayoutItem;
    updateLayoutTools(layout);
  }
  function updateLayoutTools(layout){
    const p=layout[selectedLayoutItem]||layoutBase[selectedLayoutItem],size=$('prLayoutSize'),out=$('prLayoutSizeValue'),hide=$('prLayoutHide');
    if(size)size.value=Math.round(p.w*10);if(out)out.textContent=Math.round(p.w*10)+'%';
    if(hide){hide.checked=!!p.hidden;hide.disabled=!['bprev','bnext','bpause','bpd'].includes(selectedLayoutItem)}
  }
  window.selectPRLayoutItem=id=>{if(!layoutBase[id])return;selectedLayoutItem=id;renderHudLayoutEditor()};
  window.setPRLayoutSize=value=>{const l=currentLayout(),p=l[selectedLayoutItem];if(!p)return;const w=clamp(Number(value)/10,4,20),ratio=p.h/(p.w||1);p.w=w;p.h=clamp(w*ratio,5,16);saveCurrentLayout(l);renderHudLayoutEditor()};
  window.setPRLayoutHidden=value=>{const l=currentLayout(),p=l[selectedLayoutItem];if(!p||!['bprev','bnext','bpause','bpd'].includes(selectedLayoutItem))return;p.hidden=!!value;saveCurrentLayout(l);renderHudLayoutEditor()};
  window.resetPRHudLayout=()=>{S.settings.mobile[layoutKey()]=null;persist();applyMobileStyle();renderHudLayoutEditor()};
  window.selectPRLayoutDevice=value=>{S.settings.mobile.layoutDevice=value;selectedLayoutItem='bf';persist();applyMobileStyle();renderHudLayoutEditor()};
  window.resetPRMobile=()=>{S.settings.mobile=Object.assign({},defaults.mobile);persist();applyMobileStyle();pn('settings')};
  const baseSettingsMarkup=settingsMarkup;
  function settingRow(label,control,desc=''){
    return '<label class="setting-line"><span>'+label+(desc?'<small>'+desc+'</small>':'')+'</span>'+control+'</label>';
  }
  function settingSelect(name,value,options,onchange){
    return '<select class="graphics-select" onchange="'+onchange+'">'+options.map(([v,l])=>'<option value="'+v+'" '+(String(value)===String(v)?'selected':'')+'>'+l+'</option>').join('')+'</select>';
  }
  function settingCheck(name,label,checked,handler,desc=''){
    return settingRow(label,'<input name="'+name+'" type="checkbox" '+(checked?'checked':'')+' onchange="'+handler+'">',desc);
  }
  function settingsTab(tab){
    const panels=[...document.querySelectorAll('.pr-settings-panel')];
    panels.forEach(p=>p.hidden=p.dataset.tab!==tab);
    document.querySelectorAll('.pr-settings-tab').forEach(b=>{
      const active=b.dataset.tab===tab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));
    });
    S.settings.settingsTab=tab;save();
    if(tab==='mobile')requestAnimationFrame(renderHudLayoutEditor);
  }
  window.switchPRSettingsTab=settingsTab;
  settingsMarkup=function(){
    const q=S.settings,c=q.controls||DEFAULT_GAME_SETTINGS.controls,m=q.mobile||defaults.mobile;
    const base=baseSettingsMarkup();
    const keys=[['pickup','Pick up item'],['build','Build wall'],['edit','Edit wall'],['reload','Reload'],['med','Use medkit'],['shield','Use shield'],['chug','Use Chug Jug'],['pause','Pause']];
    const binds=keys.map(([id,label])=>'<div class="bind-row"><span>'+label+'</span><button class="b g" id="bind-'+id+'" data-key="'+id+'" onclick="beginRebind(this.dataset.key)">'+String(c[id]||DEFAULT_GAME_SETTINGS.controls[id]).toUpperCase()+'</button></div>').join('');
    const graphics='<div class="settings-section"><h3>Graphics quality</h3>'+
      settingRow('Quality',settingSelect('graphicsQuality',q.graphicsQuality,[['low','Low'],['medium','Medium'],['high','High']],'setGraphicsQuality(this.value)'),'Lower settings reduce effects and improve performance.')+
      settingRow('Texture quality','<select name="textureQuality" class="graphics-select" onchange="setPRTextureQuality(this.value)">'+[['low','Low'],['medium','Medium'],['high','High']].map(([v,l])=>'<option value="'+v+'" '+((q.textureQuality||'high')===v?'selected':'')+'>'+l+'</option>').join('')+'</select>','Controls the detail level used for game-world effects and textures.')+
      settingRow('FPS limit','<select name="fpsLimit" class="graphics-select" onchange="setPRGraphics(this.name,this.value)">'+[[0,'Unlimited'],[30,'30 FPS'],[60,'60 FPS'],[90,'90 FPS'],[120,'120 FPS'],[144,'144 FPS'],[165,'165 FPS'],[240,'240 FPS']].map(([v,l])=>'<option value="'+v+'" '+(Number(q.fpsLimit||0)===v?'selected':'')+'>'+l+'</option>').join('')+'</select>')+
      settingCheck('vsync','VSync',q.vsync!==false,'setPRGraphics(this.name,this.checked)','Use display-synchronised animation scheduling where available.')+
      settingRow('UI scale','<input type="range" min=".7" max="1.25" step=".05" value="'+(q.hudScale||1)+'" oninput="setPRHud(\'hudScale\',this.value)"><output class="setting-value">'+Math.round((q.hudScale||1)*100)+'%</output>','Adjust the size of the in-game HUD.')+
      '</div>'+visionMarkup()+
      '<div class="settings-section"><h3>Interface</h3>'+
      settingRow('HUD opacity','<input type="range" min=".35" max="1" step=".05" value="'+q.hudOpacity+'" oninput="setPRHud(\'hudOpacity\',this.value)">')+
      settingCheck('showMinimap','Minimap',q.showMinimap!==false,'setGameSetting(this.name,this.checked)')+
      settingCheck('showFps','FPS counter',!!q.showFps,'setGameSetting(this.name,this.checked)')+
      settingCheck('enemyHealthBars','Enemy health bars',q.enemyHealthBars!==false,'setGameSetting(this.name,this.checked)')+
      settingCheck('particles','Particle effects',q.particles!==false,'setGameSetting(this.name,this.checked)','Toggle impact sparks and ambient combat particles.')+
      settingCheck('showKillFeed','Kill feed',q.showKillFeed!==false,'setPRHud(this.name,this.checked)')+
      settingCheck('showDamageNumbers','Damage numbers',q.showDamageNumbers!==false,'setPRHud(this.name,this.checked)')+
      settingCheck('showDamageFlash','Damage flash',q.showDamageFlash!==false,'setPRHud(this.name,this.checked)')+
      settingCheck('showCrosshair','Crosshair',q.showCrosshair!==false,'setPRHud(this.name,this.checked)')+
      settingCheck('showHitMarkers','Hit markers',q.showHitMarkers!==false,'setPRHud(this.name,this.checked)')+
      settingCheck('screenShake','Screen shake',!!q.screenShake,'setGameSetting(this.name,this.checked)')+
      settingRow('Crosshair size','<input type="range" min=".6" max="2" step=".1" value="'+q.crosshairSize+'" oninput="setPRHud(\'crosshairSize\',this.value)">')+
      settingRow('Crosshair colour','<select class="graphics-select" onchange="setPRHud(\'crosshairColor\',this.value)">'+[['White','#ffffff'],['Mint','#55d6c2'],['Amber','#ffb451'],['Pink','#ff5ab7'],['Lime','#a8f06a']].map(([n,v])=>'<option value="'+v+'" '+(q.crosshairColor===v?'selected':'')+'>'+n+'</option>').join('')+'</select>')+
      '<button class="b g" onclick="resetPRHud()">Reset interface settings</button></div>';
    const controls='<div class="settings-section"><h3>Keyboard &amp; mouse</h3><p class="settings-note">Select a key to rebind it. Movement remains WASD and aiming follows your mouse.</p><div class="bind-grid">'+binds+'</div>'+
      settingRow('Mouse sensitivity','<input name="mouseSensitivity" type="range" min=".25" max="2.5" step=".05" value="'+(q.mouseSensitivity||1)+'" oninput="setPRGraphics(this.name,this.value)"><output class="setting-value">'+Math.round((q.mouseSensitivity||1)*100)+'%</output>','Adjust how far your aim moves from the centre of the screen.')+
      settingCheck('editOnRelease','Edit on release',!!q.editOnRelease,'setGameSetting(this.name,this.checked)','Automatically confirm a wall edit when you release the left mouse button.')+
      '</div>';
    const mobile='<div class="settings-section"><h3>Mobile controls</h3><p class="settings-note">Drag controls in the preview to position them. Phone and tablet layouts are saved separately.</p>'+
      '<div class="pr-layout-tools"><label>Preview size <select id="prLayoutDevice" class="graphics-select" onchange="selectPRLayoutDevice(this.value)"><option value="phone">Phone</option><option value="tablet">Tablet</option></select></label><button class="b g" onclick="resetPRHudLayout()">Reset layout</button></div>'+
      '<div id="prHudStage" aria-label="Draggable mobile HUD layout preview"></div><div class="pr-layout-tools"><label>Selected control <select id="prLayoutSelect" class="graphics-select" onchange="selectPRLayoutItem(this.value)">'+Object.keys(layoutBase).map(id=>'<option value="'+id+'">'+layoutBase[id].label+'</option>').join('')+'</select></label><label>Selected control size <input id="prLayoutSize" type="range" min="40" max="200" step="5" value="80" onchange="setPRLayoutSize(this.value)"><output id="prLayoutSizeValue">80%</output></label><label><input id="prLayoutHide" type="checkbox" onchange="setPRLayoutHidden(this.checked)"> Hide optional selected button</label></div>'+
      settingRow('Button size','<input type="range" min=".75" max="1.3" step=".05" value="'+m.buttonScale+'" oninput="setPRMobile(\'buttonScale\',this.value)">')+
      settingRow('Button opacity','<input type="range" min=".35" max="1" step=".05" value="'+m.buttonOpacity+'" oninput="setPRMobile(\'buttonOpacity\',this.value)">')+
      settingRow('Joystick size','<input type="range" min=".75" max="1.35" step=".05" value="'+m.joystickScale+'" oninput="setPRMobile(\'joystickScale\',this.value)">')+
      '<button class="b g" onclick="resetPRMobile()">Reset mobile controls</button></div>';
    const audio='<div class="settings-section"><h3>Audio</h3>'+
      settingRow('Sound volume','<input name="volume" type="range" min="0" max="100" step="5" value="'+q.volume+'" oninput="setGameSetting(this.name,this.value)"><output id="volumeValue" class="setting-value">'+q.volume+'%</output>')+
      settingCheck('sound','Sound effects',q.sound!==false,'setGameSetting(this.name,this.checked)','Enable or mute gameplay sound effects.')+
      settingCheck('visualSoundEffects','Visual sound effects',!!q.visualSoundEffects,'setPRGraphics(this.name,this.checked)','Show directional visual indicators for nearby enemy fire, even when audio is muted.')+
      '</div>';
    const tabs=[['graphics','Graphics'],['controls','Controls'],['mobile','Mobile'],['controller','Controller'],['audio','Audio']];
    const panels={graphics,controls,mobile,controller:controllerMarkup(),audio};
    const active=tabs.some(([id])=>id===q.settingsTab)?q.settingsTab:'graphics';
    return '<h2>SETTINGS</h2><div class="pr-settings-shell"><div class="pr-settings-tabs" role="tablist" aria-label="Settings categories">'+tabs.map(([id,label])=>'<button type="button" class="b g pr-settings-tab '+(id===active?'active':'')+'" role="tab" aria-selected="'+(id===active)+'" data-tab="'+id+'" onclick="switchPRSettingsTab(\''+id+'\')">'+label+'</button>').join('')+'</div>'+
      tabs.map(([id])=>'<section class="pr-settings-panel" role="tabpanel" data-tab="'+id+'" '+(id===active?'':'hidden')+'>'+panels[id]+'</section>').join('')+
      '<div class="settings-section"><div class="settings-legal"><a href="./terms.html" target="_blank" rel="noopener noreferrer">Terms of Use</a><a href="./privacy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a></div><div class="row"><button class="b g" onclick="resetGameSettings()">Restore defaults</button><button class="b" onclick="cl()">Done</button></div></div>'+
      '<div class="settings-section"><h3>Get PixelRoyale</h3><p class="settings-note">Download the desktop version of PixelRoyale from itch.io.</p><a class="b itch-download" style="display:block;width:100%;text-align:center;text-decoration:none" href="https://ron-dev.itch.io/pixelroyale" target="_blank" rel="noopener noreferrer">Download on itch.io</a></div></div>';
  };
  window.setPRGraphics=(name,value)=>{
    if(name==='fpsLimit')S.settings.fpsLimit=Math.max(0,Number(value)||0);
    else if(name==='mouseSensitivity')S.settings.mouseSensitivity=clamp(Number(value)||1,.25,2.5);
    else if(name==='textureQuality')S.settings.textureQuality=['low','medium','high'].includes(value)?value:'high';
    else if(name==='vsync')S.settings.vsync=!!value;
    else if(name==='visualSoundEffects')S.settings.visualSoundEffects=!!value;
    save();
  };
  window.setPRTextureQuality=value=>setPRGraphics('textureQuality',value);


  const toast=document.createElement('div');toast.id='prInputToast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
  let toastTimer=0;
  function notify(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),1700)}
  let activePad=null,lastInput='keyboard',lastPadId='',previousButtons=[],lastRumble=0,padPollTimer=0;
  const actionNames=['pickup','build','edit','reload','med','shield','chug','pause','next','previous','dash'];
  const standardMap={pickup:2,build:1,edit:3,reload:0,med:4,shield:5,chug:10,pause:9,next:15,previous:14,dash:11};
  function gamepadButton(g,name){const idx=Number(S.settings.controller.buttonMap[name]??standardMap[name]);return !!(g.buttons[idx]&&g.buttons[idx].pressed)}
  function pressed(g,name){return gamepadButton(g,name)}
  function triggerRumble(g){
    const c=S.settings.controller,now=performance.now();if(!c.vibration||now-lastRumble<450)return;lastRumble=now;
    try{const actuator=g.vibrationActuator;if(actuator&&actuator.playEffect)actuator.playEffect('dual-rumble',{duration:90,strongMagnitude:clamp(c.vibrationIntensity,0,1)*.35,weakMagnitude:clamp(c.vibrationIntensity,0,1)*.2})}catch(_){}
  }
  function runAction(name){
    if(!G||!G.run||G.paused||!G.u||!G.u.alive)return;
    if(name==='pickup')pickupNearby(G.u);
    else if(name==='build')toggleBuildMode();
    else if(name==='edit'){if(G.edit)finishEdit();else{beginEdit(G.u.x+Math.cos(G.u.ang)*90,G.u.y+Math.sin(G.u.ang)*90);if(G.edit){editTileAt(G.u.x+Math.cos(G.u.ang)*90,G.u.y+Math.sin(G.u.ang)*90);}}}
    else if(name==='reload')rld(G.u);
    else if(name==='med')useI(G.u,'h');
    else if(name==='shield')useI(G.u,'s');
    else if(name==='chug')useI(G.u,'j');
    else if(name==='pause')pz();
    else if(name==='next')swap(G.u,(G.u.cur+1)%G.u.guns.length);
    else if(name==='previous')swap(G.u,(G.u.cur+G.u.guns.length-1)%G.u.guns.length);
    else if(name==='dash')usePulseDash(G.u);
  }
  function sampleGamepad(){
    let pads=[];try{pads=Array.from(navigator.getGamepads?navigator.getGamepads():[]).filter(Boolean)}catch(_){}
    const g=pads[0]||null;
    if(!g){
      if(activePad){activePad=null;lastPadId='';tc['pr-pad-move']=null;tc['pr-pad-aim']=null;delete tc['pr-pad-move'];delete tc['pr-pad-aim'];touchFire=0;ms.b=0;previousButtons=[];notify('Controller disconnected');if($('prGamepadStatus'))$('prGamepadStatus').textContent='No controller connected.'}
      return;
    }
    if(!activePad||g.id!==lastPadId){activePad=g;lastPadId=g.id;previousButtons=[];notify('Controller connected · '+g.id);if($('prGamepadStatus'))$('prGamepadStatus').textContent='Connected: '+g.id}
    if(!G||!G.run){
      const focusable=[...document.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)')].filter(el=>el.getClientRects().length);
      const moveFocus=(direction)=>{if(!focusable.length)return;let index=focusable.indexOf(document.activeElement);index=(index+direction+focusable.length)%focusable.length;focusable[index].focus()};
      const menuEdges=[['menuUp',12,()=>moveFocus(-1)],['menuDown',13,()=>moveFocus(1)],['menuLeft',14,()=>moveFocus(-1)],['menuRight',15,()=>moveFocus(1)],['menuConfirm',0,()=>{if(document.activeElement&&document.activeElement.click)document.activeElement.click()}],['menuBack',1,()=>{const panel=$('pl');if(panel&&!panel.classList.contains('h'))cl();else if($('pz')&&!$('pz').classList.contains('h'))rs()}]];
      for(const [name,index,action] of menuEdges){const down=!!(g.buttons[index]&&g.buttons[index].pressed);if(down&&!previousButtons[name])action();previousButtons[name]=down}
      return;
    }
    const c=S.settings.controller,dead=clamp(Number(c.deadzone)||0,0,.4);
    const dz=v=>Math.abs(v)<dead?0:Math.sign(v)*(Math.abs(v)-dead)/(1-dead);
    const lx=dz(g.axes[0]||0),ly=dz(g.axes[1]||0),rx=dz(g.axes[2]||0),ry=dz(g.axes[3]||0);
    tc['pr-pad-move']={s:'m',ox:0,oy:0,x:lx*100,y:ly*100};
    if(Math.abs(rx)+Math.abs(ry)>.025){
      tc['pr-pad-aim']={s:'a',ox:0,oy:0,x:(c.invertX?-1:1)*rx*180*clamp(c.sensitivity,.3,2.5),y:(c.invertY?-1:1)*ry*180*clamp(c.sensitivity,.3,2.5)};
      const px=(G&&G.u&&G.run)?(G.u.x-cam.x)*Z:innerWidth/2,py=(G&&G.u&&G.run)?(G.u.y-cam.y)*Z:innerHeight/2;
      const sx=(c.invertX?-1:1)*rx*180*clamp(c.sensitivity,.3,2.5)*clamp(c.horizontalSensitivity,.3,2.5),sy=(c.invertY?-1:1)*ry*180*clamp(c.sensitivity,.3,2.5)*clamp(c.verticalSensitivity,.3,2.5);
      ms.x=clamp(px+sx,0,innerWidth);ms.y=clamp(py+sy,0,innerHeight);
      if(lastInput!=='controller'){lastInput='controller';notify('Controller input')}
    }
    const rt=!!(g.buttons[7]&&g.buttons[7].pressed),lt=!!(g.buttons[6]&&g.buttons[6].pressed);
    touchFire=rt?1:0;ms.b=lt?2:0;
    for(const name of actionNames){const down=pressed(g,name),was=!!previousButtons[name];if(down&&!was)runAction(name);previousButtons[name]=down}
    if(rt&&!previousButtons.fire){triggerRumble(g)}previousButtons.fire=rt;
  }
  function schedulePadPoll(delay){if(padPollTimer)clearTimeout(padPollTimer);padPollTimer=setTimeout(()=>{padPollTimer=0;padFrame()},delay)}
  function padFrame(){sampleGamepad();schedulePadPoll(document.hidden?1000:activePad?(G&&G.run&&!G.paused?1000/30:100):750)}
  document.addEventListener('visibilitychange',()=>schedulePadPoll(document.hidden?1000:0));
  addEventListener('gamepadconnected',e=>{activePad=e.gamepad;lastPadId=e.gamepad.id;notify('Controller connected');schedulePadPoll(0)});
  addEventListener('gamepaddisconnected',()=>{activePad=null;lastPadId='';delete tc['pr-pad-move'];delete tc['pr-pad-aim'];touchFire=0;ms.b=0;previousButtons=[];if($('prGamepadStatus'))$('prGamepadStatus').textContent='No controller connected.';notify('Controller disconnected');schedulePadPoll(750)});
  const originalUpd=upd;
  upd=function(dt){
    if(activePad&&G&&G.run&&!G.paused){
      const gpMove=tc['pr-pad-move'];if(gpMove)tc['pr-pad-move']=gpMove;
    }
    originalUpd(dt);
  };

  function addMobileButtons(){
    const mb=$('mb');if(!mb)return;mb.classList.add('pr-touch-layout');
    const extra=[['bprev','PREV','previous'],['bnext','NEXT','next'],['bpause','PAUSE','pause']];
    for(const [id,label,action] of extra){
      if($(id))continue;
      const b=document.createElement('button');b.type='button';b.className='b g';b.id=id;b.textContent=label;b.setAttribute('aria-label',label);
      b.addEventListener('pointerdown',e=>{if(!MOB||!G||!G.run||G.paused)return;e.preventDefault();e.stopPropagation();runAction(action)});
      mb.appendChild(b);
    }
    const actionMap={bpk:'pickup',bw:'build',bt:'edit',br:'reload',bm:'med',bj:'shield',bch:'chug',bs:'next',bpd:'dash'};
    Object.entries(actionMap).forEach(([id,action])=>{const b=$(id);if(!b||b.dataset.prBound)return;b.dataset.prBound='1';b.addEventListener('pointerdown',e=>{if(!MOB||!G||!G.run||G.paused)return;e.preventDefault();e.stopPropagation();runAction(action)})});
    applyMobileStyle();
  }
  addMobileButtons();
  const originalMenu=menu;
  menu=function(){delete tc['pr-pad-move'];delete tc['pr-pad-aim'];touchFire=0;ms.b=0;originalMenu()};
  const originalPause=pz;
  pz=function(){delete tc['pr-pad-move'];delete tc['pr-pad-aim'];touchFire=0;ms.b=0;originalPause()};
  const soundViz=document.createElement('canvas');soundViz.id='prSoundViz';document.body.appendChild(soundViz);const soundCtx=soundViz.getContext('2d');
  function renderVisualSoundEffects(){
    const w=innerWidth,h=innerHeight,dpr=Math.min(1.5,devicePixelRatio||1);
    if(!G||!G.run||G.paused||!G.u){soundCtx.clearRect(0,0,soundViz.width,soundViz.height);soundViz.style.display='none';return}
    soundViz.style.display='block';
    if(soundViz.width!==Math.round(w*dpr)||soundViz.height!==Math.round(h*dpr)){soundViz.width=Math.round(w*dpr);soundViz.height=Math.round(h*dpr)}
    soundCtx.setTransform(dpr,0,0,dpr,0,0);soundCtx.clearRect(0,0,w,h);
    if(S.settings.visualSoundEffects){
      const now=performance.now(),events=G.visualSoundEvents||[],cx=w/2,cy=h/2;
      G.visualSoundEvents=events.filter(e=>now-e.t<1050);
      for(const e of G.visualSoundEvents){
        const age=Math.max(0,now-e.t),foot=e.type==='footstep',life=foot?1050:850,fade=Math.max(0,1-age/life),dx=e.x-G.u.x,dy=e.y-G.u.y,angle=Math.atan2(dy,dx),dist=Math.hypot(dx,dy),radius=foot?108:94,pulse=1+Math.sin(age*.018)*.035;
        if(dist>1100)continue;
        soundCtx.save();soundCtx.translate(cx,cy);soundCtx.rotate(angle);soundCtx.globalAlpha=fade*(foot?.9:1);
        soundCtx.strokeStyle=foot?'#69e7d1':'#ffad62';soundCtx.fillStyle=foot?'#bafff0':'#ffe1b7';soundCtx.lineWidth=foot?3:4;soundCtx.lineCap='round';
        soundCtx.beginPath();soundCtx.arc(0,0,radius*pulse,foot?-.17:-.24,foot?.17:.24);soundCtx.stroke();
        soundCtx.beginPath();soundCtx.moveTo(radius+11,0);soundCtx.lineTo(radius-2,foot?-7:-9);soundCtx.lineTo(radius-2,foot?7:9);soundCtx.closePath();soundCtx.fill();
        if(foot){
          soundCtx.globalAlpha*=.9;soundCtx.lineWidth=2.2;
          soundCtx.beginPath();soundCtx.arc(radius+20,-5,4,0,Math.PI*2);soundCtx.arc(radius+27,5,3,0,Math.PI*2);soundCtx.stroke();
        }else{
          soundCtx.globalAlpha*=.92;soundCtx.lineWidth=2;
          soundCtx.beginPath();soundCtx.arc(radius+21,0,5,-.9,.9);soundCtx.stroke();
        }
        soundCtx.restore();
      }
    }
    if(S.settings.showCrosshair){
      const size=9*(Number(S.settings.crosshairSize)||1),x=MOB||(!ms.x&&!ms.y)?w/2:Math.max(0,Math.min(w,ms.x)),y=MOB||(!ms.x&&!ms.y)?h/2:Math.max(0,Math.min(h,ms.y));
      soundCtx.save();soundCtx.strokeStyle=S.settings.crosshairColor||'#ffffff';soundCtx.lineWidth=2;soundCtx.lineCap='round';soundCtx.shadowColor='#000';soundCtx.shadowBlur=2;
      soundCtx.beginPath();soundCtx.moveTo(x-size,y);soundCtx.lineTo(x-size*.35,y);soundCtx.moveTo(x+size*.35,y);soundCtx.lineTo(x+size,y);soundCtx.moveTo(x,y-size);soundCtx.lineTo(x,y-size*.35);soundCtx.moveTo(x,y+size*.35);soundCtx.lineTo(x,y+size);soundCtx.stroke();soundCtx.restore();
    }
    if(S.settings.showHitMarkers&&G.lastHitMarker&&G.T<G.lastHitMarker.until){
      const hit=G.lastHitMarker,x=(hit.x-cam.x)*Z,y=(hit.y-cam.y)*Z;
      if(x>=-30&&x<=w+30&&y>=-30&&y<=h+30){const s=8;soundCtx.save();soundCtx.globalAlpha=Math.max(0,Math.min(1,(hit.until-G.T)/.2));soundCtx.strokeStyle='#fff';soundCtx.lineWidth=2.5;soundCtx.lineCap='round';soundCtx.shadowColor='#000';soundCtx.shadowBlur=2;soundCtx.beginPath();soundCtx.moveTo(x-s,y-s);soundCtx.lineTo(x-s*.25,y-s*.25);soundCtx.moveTo(x+s,y-s);soundCtx.lineTo(x+s*.25,y-s*.25);soundCtx.moveTo(x-s,y+s);soundCtx.lineTo(x-s*.25,y+s*.25);soundCtx.moveTo(x+s,y+s);soundCtx.lineTo(x+s*.25,y+s*.25);soundCtx.stroke();soundCtx.restore()}
    }
  }
  const originalDraw=draw;
  draw=function(){
    const fx=G&&G.fx;
    if(fx&&S.settings.showDamageNumbers===false){const keep=G.fx;G.fx=keep.filter(f=>!(f&&((typeof f.t==='number'&&Number.isFinite(f.t))||(typeof f.t==='string'&&/^\d+$/.test(f.t)))));try{originalDraw()}finally{G.fx=keep}}
    else originalDraw();
    renderVisualSoundEffects();
  };
  const originalLoadS=loadS;
  loadS=function(){originalLoadS();S.settings.controller=Object.assign({},defaults.controller,S.settings.controller||{});S.settings.mobile=Object.assign({},defaults.mobile,S.settings.mobile||{});S.settings.controller.buttonMap=Object.assign({},S.settings.controller.buttonMap||{});applyVision();applyMobileStyle();applyHudStyle()};
  const originalPn=pn;
  pn=function(t){originalPn(t);if(t==='settings')renderHudLayoutEditor()};
  applyVision();applyMobileStyle();applyHudStyle();
  padFrame();
})();