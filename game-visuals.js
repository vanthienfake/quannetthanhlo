// ═══════════════════════════════════════
// QUÁN NET THÁNH LỌ — game-visuals.js
// Sprites · BGM · SFX · Themes
// ═══════════════════════════════════════

// ═══════════════ THEME SYSTEM ═══════════════
const THEMES=['default','retro','cyberpunk','vietnam'];
let currentTheme='default';
const THEME_LABELS={'default':'🌌 Mặc Định','retro':'👾 8-Bit Retro','cyberpunk':'⚡ Cyberpunk','vietnam':'🇻🇳 Cổ Điển VN'};

function applyTheme(name){
  THEMES.forEach(t=>document.body.classList.remove('theme-'+t));
  document.body.classList.add('theme-'+name);
  currentTheme=name;
  document.querySelectorAll('.theme-card').forEach(c=>{
    c.classList.toggle('active-theme',c.dataset.theme===name);
  });
  if(name==='retro') switchBGMStyle('chiptune');
  else if(name==='cyberpunk') switchBGMStyle('synthwave');
  else switchBGMStyle('lofi');
  localStorage.setItem('qntl_theme',name);
  showNotif(`${THEME_LABELS[name]} đã áp dụng!`,'info');
}

function openThemePanel(){
  document.getElementById('theme-panel').classList.remove('hidden');
}

// Wire theme button
document.addEventListener('DOMContentLoaded',()=>{
  const btn=document.getElementById('btn-theme');
  if(btn) btn.addEventListener('click',openThemePanel);
  // Restore saved theme
  const saved=localStorage.getItem('qntl_theme');
  if(saved) applyTheme(saved);
  else applyTheme('default');
});

// ═══════════════ PIXEL SPRITE SYSTEM ═══════════════
// Draws small pixel-art characters that walk to PC stations
const SPRITE_COLORS={
  normal:'#60a5fa', demanding:'#f87171', kid:'#fbbf24',
  vip:'#f59e0b', progamer:'#a78bfa', troll:'#6b7280',
  regular:'#c4b5fd', cosplay:'#f472b6'
};

// Sprite frame data: 8x8 pixel art body parts as arrays
// We'll draw them on canvas using colored rectangles
const SPRITE_W=12, SPRITE_H=16;

class CustomerSprite {
  constructor(customer, targetEl){
    this.c=customer;
    // Spawn at the door (bottom-left of cafe)
    this.x=5; this.y=90;
    this.targetX=this.x; this.targetY=this.y;
    this.moving=true; this.arrived=false;
    this.frame=0; this.frameTimer=0;
    this.dir=1;
    this.color=SPRITE_COLORS[customer.type]||'#60a5fa';
    this.hairColor=randHairColor();
    this.walkPhase=Math.random()*Math.PI*2;
    this.opacity=1;
    this.exiting=false; // walking out
    this.exitX=5; this.exitY=95; // door position
    this.dead=false;
    if(targetEl) this.setTarget(targetEl);
  }
  setTarget(el){
    const canvas=document.getElementById('sprite-canvas');
    if(!canvas||!el) return;
    const cr=canvas.getBoundingClientRect();
    const er=el.getBoundingClientRect();
    this.targetX=((er.left-cr.left+er.width/2)/cr.width)*100;
    this.targetY=((er.top-cr.top+er.height/2)/cr.height)*100;
    this.dir=this.targetX>this.x?1:-1;
  }
  startExit(){
    // Walk back toward door at bottom-left
    this.exiting=true;
    this.arrived=false;
    this.targetX=this.exitX;
    this.targetY=this.exitY;
    this.dir=-1;
  }
  update(dt){
    if(this.dead) return;
    if(!this.arrived){
      const dx=this.targetX-this.x, dy=this.targetY-this.y;
      const dist=Math.sqrt(dx*dx+dy*dy);
      if(dist<2){
        this.arrived=true; this.x=this.targetX; this.y=this.targetY;
        if(this.exiting) this.dead=true; // remove after reaching door
      } else {
        const spd=8*dt;
        this.x+=dx/dist*spd; this.y+=dy/dist*spd;
        this.dir=dx>0?1:-1;
      }
    }
    // Fade out when exiting near door
    if(this.exiting){
      this.opacity=Math.max(0,this.opacity-dt*1.5);
    }
    this.walkPhase+=dt*(this.arrived&&!this.exiting?0.5:6);
  }
  draw(ctx, cw, ch){
    if(this.dead) return;
    ctx.save();
    ctx.globalAlpha=this.opacity;
    const px=(this.x/100)*cw, py=(this.y/100)*ch;
    const scale=Math.max(1,Math.floor(Math.min(cw,ch)/200));
    drawPixelSprite(ctx, px, py, scale, this.color, this.hairColor,
      this.dir, this.walkPhase, this.arrived&&!this.exiting, this.c.type);
    ctx.restore();
  }
}

function randHairColor(){
  const h=['#1a1a1a','#4a3000','#8b4513','#ffd700','#ff69b4','#1a1a4a'];
  return h[Math.floor(Math.random()*h.length)];
}

// Draw a minimal pixel-art person on canvas
function drawPixelSprite(ctx, x, y, scale=2, bodyCol, hairCol, dir, walkPhase, idle, type){
  const S=scale;
  const legOff=idle?0:Math.sin(walkPhase)*2*S;
  const armSwi=idle?0:Math.sin(walkPhase)*1.5*S;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if(dir===-1) ctx.scale(-1,1);

  // Shadow
  ctx.fillStyle='rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0,8*S,6*S,2*S,0,0,Math.PI*2);
  ctx.fill();

  // Legs
  ctx.fillStyle=type==='cosplay'?'#f9a8d4':type==='kid'?'#93c5fd':'#374151';
  ctx.fillRect(-3*S,4*S,2*S,4*S-legOff);  // left leg
  ctx.fillRect(1*S,4*S,2*S,4*S+legOff);   // right leg

  // Special shoe color
  ctx.fillStyle='#1f2937';
  ctx.fillRect(-3*S,8*S-legOff,3*S,2*S);
  ctx.fillRect(1*S,8*S+legOff,3*S,2*S);

  // Body
  const bodyCol2=bodyCol||'#60a5fa';
  ctx.fillStyle=bodyCol2;
  ctx.fillRect(-3*S,-1*S,6*S,6*S);

  // Arms
  ctx.fillStyle=type==='vip'?'#f59e0b':bodyCol2;
  ctx.fillRect(-5*S,0*S,2*S,4*S-armSwi);  // left arm
  ctx.fillRect(3*S,0*S,2*S,4*S+armSwi);   // right arm

  // Head
  const skinTone='#fcd9a0';
  ctx.fillStyle=skinTone;
  ctx.fillRect(-3*S,-6*S,6*S,6*S);

  // Hair
  ctx.fillStyle=hairCol||'#1a1a1a';
  ctx.fillRect(-3*S,-7*S,6*S,3*S);  // top hair
  if(type==='cosplay'){
    ctx.fillStyle='#f472b6';
    ctx.fillRect(3*S,-8*S,2*S,4*S); // side ahoge
  }
  if(type==='kid'){
    ctx.fillStyle='#fbbf24';
    ctx.fillRect(-4*S,-8*S,2*S,3*S); // little ears
    ctx.fillRect(3*S,-8*S,2*S,3*S);
  }
  if(type==='vip'){
    // Top hat
    ctx.fillStyle='#1f2937';
    ctx.fillRect(-3*S,-10*S,6*S,3*S);
    ctx.fillRect(-4*S,-7*S,8*S,1*S);
  }
  if(type==='troll'|| type==='demanding'){
    // Angry eyebrows
    ctx.fillStyle='#ef4444';
    ctx.fillRect(-3*S,-5*S,2*S,1*S);
    ctx.fillRect(1*S,-5*S,2*S,1*S);
  }

  // Eyes
  ctx.fillStyle='#1f2937';
  ctx.fillRect(-2*S,-4*S,1*S,1*S);
  ctx.fillRect(1*S,-4*S,1*S,1*S);

  // Emoji helper above head for type
  if(type==='vip'||type==='regular'||type==='cosplay'){
    ctx.restore();
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.font=`${8*S}px sans-serif`;
    ctx.textAlign='center';
    ctx.fillText(type==='vip'?'💎':type==='regular'?'👑':'🌸',-0,-8*S);
  }
  ctx.restore();
}

// Active sprites map: customerId -> CustomerSprite
const SPRITES={};
let lastSpriteTime=performance.now();

function spawnSprite(customer){
  const el=document.getElementById('pc-'+customer.pcId);
  SPRITES[customer.id]=new CustomerSprite(customer, el);
}
function removeSprite(customerId){
  const s=SPRITES[customerId];
  if(s){
    s.startExit(); // walk back to door first
    // Clean up after fade out
    setTimeout(()=>{ delete SPRITES[customerId]; }, 2000);
  }
}

// Canvas render loop
function spriteLoop(){
  const canvas=document.getElementById('sprite-canvas');
  if(!canvas) return;
  const ci=document.getElementById('cafe-interior');
  if(!ci) return;
  const r=ci.getBoundingClientRect();
  canvas.width=r.width; canvas.height=r.height;
  const ctx=canvas.getContext('2d');
  const now=performance.now();
  const dt=Math.min((now-lastSpriteTime)/1000,0.1);
  lastSpriteTime=now;
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // Draw door indicator at bottom left
  ctx.save();
  ctx.fillStyle='rgba(16,185,129,0.15)';
  ctx.fillRect(0, canvas.height*0.88, canvas.width*0.12, canvas.height*0.12);
  ctx.fillStyle='rgba(16,185,129,0.6)';
  ctx.font=`${Math.max(10,canvas.width/50)}px sans-serif`;
  ctx.textAlign='center';
  ctx.fillText('🚪', canvas.width*0.06, canvas.height*0.97);
  ctx.restore();

  if(!G.paused){
    Object.values(SPRITES).forEach(s=>{ s.update(dt); });
    if(typeof window._catUpdate==='function') window._catUpdate(dt);
  }
  Object.values(SPRITES).forEach(s=>s.draw(ctx,canvas.width,canvas.height));

  // Draw cat via hook from game-floor.js
  if(typeof window._catDraw==='function') window._catDraw(ctx,canvas.width,canvas.height);

  // Waiting queue sprites at right edge (walking in place)
  (G.waitingQ||[]).forEach((c,i)=>{
    const px=canvas.width-22, py=50+i*30;
    const col=SPRITE_COLORS[c.type]||'#60a5fa';
    const phase=performance.now()/1000*4;
    drawPixelSprite(ctx,px,py,1,col,'#1a1a1a',-1, phase, false, c.type);
  });

  requestAnimationFrame(spriteLoop);
}

// Hook sprite spawn/remove into game
const _origSeat=seat;
window.seat=function(c,pcId){
  _origSeat(c,pcId);
  setTimeout(()=>spawnSprite(c), 50);
};
const _origRemove=removeFromPC;
window.removeFromPC=function(pcId){
  const pc=PCS[pcId];
  if(pc&&pc.customer) removeSprite(pc.customer.id); // walk-out then fade
  _origRemove(pcId);
};

// Start canvas loop on game start
const _origShowGame=showGameScreen;
window.showGameScreen=function(){
  _origShowGame();
  requestAnimationFrame(spriteLoop);
};

// ═══════════════ BGM SYSTEM ═══════════════
let bgmCtx=null, bgmEnabled=true;
let bgmInterval=null, bgmNodes=[];
let currentBGMStyle='lofi';

function getBgmCtx(){
  if(!bgmCtx) bgmCtx=new (window.AudioContext||window.webkitAudioContext)();
  return bgmCtx;
}

// Lofi chord progression: Am → F → C → G
const LOFI_CHORDS=[
  [220,277,330], [175,220,262], [131,165,196], [196,247,294]
];
// Chiptune: C major arpeggio
const CHIP_NOTES=[261,330,392,523,392,330,261,196];
// Synthwave: e minor pentatonic bass
const SYNTH_BASS=[82,110,123,110,82,73,82,110];

let bgmStep=0, bgmChordIdx=0;

function playBGMNote(){
  if(!bgmEnabled||G.paused) return;
  const ctx2=getBgmCtx();
  const isPeak=typeof isPeakHour==='function'&&isPeakHour();

  if(currentBGMStyle==='lofi'){
    // Soft lofi: gentle chord pads + soft bass
    const chord=LOFI_CHORDS[bgmChordIdx%LOFI_CHORDS.length];
    chord.forEach((freq,i)=>{
      const o=ctx2.createOscillator(), g=ctx2.createGain();
      o.type='sine'; o.frequency.value=freq*(isPeak?1.5:1);
      g.gain.setValueAtTime(0,ctx2.currentTime);
      g.gain.linearRampToValueAtTime(isPeak?0.04:0.02,ctx2.currentTime+0.1);
      g.gain.linearRampToValueAtTime(0,ctx2.currentTime+1.4);
      o.connect(g); g.connect(ctx2.destination);
      o.start(ctx2.currentTime); o.stop(ctx2.currentTime+1.5);
    });
    // Soft bass note
    const bass=ctx2.createOscillator(), bassG=ctx2.createGain();
    bass.type='triangle'; bass.frequency.value=chord[0]/2;
    bassG.gain.setValueAtTime(isPeak?0.08:0.04,ctx2.currentTime);
    bassG.gain.linearRampToValueAtTime(0,ctx2.currentTime+0.8);
    bass.connect(bassG); bassG.connect(ctx2.destination);
    bass.start(ctx2.currentTime); bass.stop(ctx2.currentTime+0.9);
    bgmChordIdx++;
    bgmStep=(bgmStep+1)%8;

  } else if(currentBGMStyle==='chiptune'){
    // 8-bit arpeggio
    const note=CHIP_NOTES[bgmStep%CHIP_NOTES.length];
    const o=ctx2.createOscillator(), g=ctx2.createGain();
    o.type='square'; o.frequency.value=note*(isPeak?2:1);
    g.gain.setValueAtTime(0.06,ctx2.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx2.currentTime+0.18);
    o.connect(g); g.connect(ctx2.destination);
    o.start(ctx2.currentTime); o.stop(ctx2.currentTime+0.2);
    bgmStep++;

  } else if(currentBGMStyle==='synthwave'){
    // Pulsing synth bass + high arp
    const bass=ctx2.createOscillator(), bassG=ctx2.createGain();
    const bNote=SYNTH_BASS[bgmStep%SYNTH_BASS.length];
    bass.type='sawtooth'; bass.frequency.value=bNote;
    bassG.gain.setValueAtTime(isPeak?0.07:0.04,ctx2.currentTime);
    bassG.gain.linearRampToValueAtTime(0,ctx2.currentTime+0.25);
    bass.connect(bassG); bassG.connect(ctx2.destination);
    bass.start(ctx2.currentTime); bass.stop(ctx2.currentTime+0.3);
    // High synth arp on odd steps
    if(bgmStep%2===0){
      const arp=ctx2.createOscillator(), arpG=ctx2.createGain();
      arp.type='square'; arp.frequency.value=bNote*4;
      arpG.gain.setValueAtTime(isPeak?0.05:0.03,ctx2.currentTime);
      arpG.gain.linearRampToValueAtTime(0,ctx2.currentTime+0.15);
      arp.connect(arpG); arpG.connect(ctx2.destination);
      arp.start(ctx2.currentTime); arp.stop(ctx2.currentTime+0.2);
    }
    bgmStep++;
  }
}

function startBGM(){
  stopBGM();
  const tempo = (typeof isPeakHour==='function'&&isPeakHour()) ? 280 : 450;
  bgmInterval=setInterval(playBGMNote, tempo);
}
function stopBGM(){ clearInterval(bgmInterval); bgmInterval=null; }

function toggleBGM(){
  bgmEnabled=!bgmEnabled;
  const btn=document.getElementById('bgm-toggle-btn');
  const status=document.getElementById('bgm-status');
  if(bgmEnabled){
    startBGM();
    if(btn) btn.textContent='🔇 Tắt Nhạc';
    if(status) status.textContent='🎵 Đang phát nhạc nền...';
  } else {
    stopBGM();
    if(btn) btn.textContent='🔊 Bật Nhạc';
    if(status) status.textContent='🔇 Nhạc nền đã tắt';
  }
}

function switchBGMStyle(style){
  currentBGMStyle=style; bgmStep=0;
  if(bgmEnabled){ stopBGM(); startBGM(); }
}

// Auto-switch BGM tempo based on peak hour
setInterval(()=>{
  if(!bgmEnabled) return;
  if(typeof isPeakHour==='function') { stopBGM(); startBGM(); }
}, 30000);

// ═══════════════ EXTRA SFX ═══════════════
let sfxCtx=null;
function getSfxCtx(){
  if(!sfxCtx) sfxCtx=new (window.AudioContext||window.webkitAudioContext)();
  return sfxCtx;
}

// Keyboard typing sound: random short high clicks
let typingInterval=null;
function startTypingSFX(){
  if(typingInterval) return;
  typingInterval=setInterval(()=>{
    if(G.paused||!G.customers.length) return;
    const ctx2=getSfxCtx();
    const o=ctx2.createOscillator(), g=ctx2.createGain();
    o.type='square';
    o.frequency.value=800+Math.random()*400;
    g.gain.setValueAtTime(0.025,ctx2.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx2.currentTime+0.05);
    o.connect(g); g.connect(ctx2.destination);
    o.start(ctx2.currentTime); o.stop(ctx2.currentTime+0.06);
  }, 120+Math.random()*80);
}

// Scream / shouting sound (brawl event)
function playSFX_Scream(){
  const ctx2=getSfxCtx();
  [0,0.08,0.16].forEach(delay=>{
    const o=ctx2.createOscillator(), g=ctx2.createGain();
    o.type='sawtooth';
    o.frequency.setValueAtTime(300+Math.random()*200,ctx2.currentTime+delay);
    o.frequency.linearRampToValueAtTime(150,ctx2.currentTime+delay+0.3);
    g.gain.setValueAtTime(0.12,ctx2.currentTime+delay);
    g.gain.linearRampToValueAtTime(0,ctx2.currentTime+delay+0.35);
    o.connect(g); g.connect(ctx2.destination);
    o.start(ctx2.currentTime+delay); o.stop(ctx2.currentTime+delay+0.4);
  });
}

// Power cut sound: low hum -> silence cutoff
function playSFX_PowerCut(){
  const ctx2=getSfxCtx();
  const o=ctx2.createOscillator(), g=ctx2.createGain();
  o.type='sine'; o.frequency.setValueAtTime(120,ctx2.currentTime);
  o.frequency.linearRampToValueAtTime(20,ctx2.currentTime+0.6);
  g.gain.setValueAtTime(0.18,ctx2.currentTime);
  g.gain.linearRampToValueAtTime(0,ctx2.currentTime+0.6);
  o.connect(g); g.connect(ctx2.destination);
  o.start(ctx2.currentTime); o.stop(ctx2.currentTime+0.65);
  // Static crackle
  const buf=ctx2.createBuffer(1,ctx2.sampleRate*0.3,ctx2.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*0.08;
  const src=ctx2.createBufferSource();
  src.buffer=buf;
  const crG=ctx2.createGain();
  crG.gain.setValueAtTime(0,ctx2.currentTime);
  crG.gain.linearRampToValueAtTime(1,ctx2.currentTime+0.05);
  crG.gain.linearRampToValueAtTime(0,ctx2.currentTime+0.3);
  src.connect(crG); crG.connect(ctx2.destination);
  src.start(ctx2.currentTime);
}

// Clock bell: ding sound at hour change
function playSFX_Bell(){
  const ctx2=getSfxCtx();
  [0,0.25].forEach(delay=>{
    const o=ctx2.createOscillator(), g=ctx2.createGain();
    o.type='sine'; o.frequency.value=880;
    g.gain.setValueAtTime(0.15,ctx2.currentTime+delay);
    g.gain.exponentialRampToValueAtTime(0.001,ctx2.currentTime+delay+0.8);
    o.connect(g); g.connect(ctx2.destination);
    o.start(ctx2.currentTime+delay); o.stop(ctx2.currentTime+delay+0.9);
    // Overtone
    const o2=ctx2.createOscillator(), g2=ctx2.createGain();
    o2.type='sine'; o2.frequency.value=1320;
    g2.gain.setValueAtTime(0.07,ctx2.currentTime+delay);
    g2.gain.exponentialRampToValueAtTime(0.001,ctx2.currentTime+delay+0.6);
    o2.connect(g2); g2.connect(ctx2.destination);
    o2.start(ctx2.currentTime+delay); o2.stop(ctx2.currentTime+delay+0.7);
  });
}

// Hook SFX into events
const _origResolveEvent=resolveEvent;
window.resolveEvent=function(ev){
  if(ev.id==='power') playSFX_PowerCut();
  if(ev.id==='brawl') playSFX_Scream();
  _origResolveEvent(ev);
};

// Hook SFX into hour change — ring bell every hour
let lastHour=-1;
setInterval(()=>{
  if(G.paused||typeof G.hour==='undefined') return;
  if(G.hour!==lastHour && G.min===0){
    lastHour=G.hour;
    playSFX_Bell();
    // Day/night track switch
    if(G.hour>=18) switchBGMStyle(currentTheme==='retro'?'chiptune':'synthwave'); // tense evening
    else if(G.hour>=7) switchBGMStyle(currentTheme==='retro'?'chiptune':'lofi');   // calm day
  }
}, 600);

// Start keyboard typing sounds when game starts
const _origStartGame=startNewGame;
window.startNewGame=function(survival=false){
  _origStartGame(survival);
  startBGM();
  startTypingSFX();
};
const _origContinue=continueGame;
window.continueGame=function(){
  _origContinue();
  startBGM();
  startTypingSFX();
};
window.goToMenu=function(){
  stopBGM();
  clearInterval(typingInterval); typingInterval=null;
  // Call original goToMenu
  clearInts(); saveGame();
  ['game-screen','gameover-screen','day-complete-screen','pause-overlay',
   'shop-panel','staff-panel','market-panel','review-panel'].forEach(id=>{
    const el=document.getElementById(id); if(el) el.classList.add('hidden');
  });
  document.getElementById('splash-screen').classList.remove('hidden');
  if(typeof initSplash==='function') initSplash();
};

console.log('🎨 game-visuals.js loaded — sprites, BGM, SFX, themes ready');

// ═══ MỒN LÈO — Pixel Cat 🐱 ═══
const CAT = {
  x: 50, y: 70,        // % of canvas
  targetX: 50, targetY: 70,
  dir: 1,              // 1=right, -1=left
  walkPhase: 0,
  tailPhase: 0,
  idle: true,
  idleTimer: 0,
  meow: false,
  meowTimer: 0,
};

function catPickNewTarget(){
  CAT.targetX = 8 + Math.random() * 84;
  CAT.targetY = 15 + Math.random() * 65;
  CAT.idle = false;
}

window._catUpdate = function(dt){
  if(!G.petOwned) return;
  CAT.tailPhase += dt * 3;
  CAT.meowTimer -= dt;
  if(CAT.meowTimer < 0) CAT.meow = false;

  if(!CAT.idle){
    const dx = CAT.targetX - CAT.x;
    const dy = CAT.targetY - CAT.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if(dist < 1.5){
      CAT.idle = true;
      CAT.idleTimer = 1.5 + Math.random() * 3;
      // Occasionally meow
      if(Math.random() < 0.3){ CAT.meow = true; CAT.meowTimer = 1.2; }
    } else {
      const spd = 5 * dt;
      CAT.x += dx/dist * spd;
      CAT.y += dy/dist * spd;
      CAT.dir = dx > 0 ? 1 : -1;
      CAT.walkPhase += dt * 8;
    }
  } else {
    CAT.idleTimer -= dt;
    if(CAT.idleTimer <= 0) catPickNewTarget();
    CAT.walkPhase += dt * 0.5; // slow tail sway
  }
};

window._catDraw = function(ctx, cw, ch){
  if(!G.petOwned) return;
  const px = (CAT.x/100)*cw;
  const py = (CAT.y/100)*ch;
  const S = Math.max(2, Math.floor(Math.min(cw,ch)/150)); // bigger than humans

  ctx.save();
  ctx.translate(Math.round(px), Math.round(py));
  if(CAT.dir === -1) ctx.scale(-1, 1);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 5*S, 5*S, 1.5*S, 0, 0, Math.PI*2);
  ctx.fill();

  // Tail (drawn behind body)
  const tailWag = Math.sin(CAT.tailPhase) * 3 * S;
  ctx.strokeStyle = '#b0b0b0';
  ctx.lineWidth = S;
  ctx.beginPath();
  ctx.moveTo(2*S, 1*S);
  ctx.quadraticCurveTo(6*S, -2*S + tailWag, 4*S, -5*S + tailWag);
  ctx.stroke();
  // Tail tip
  ctx.fillStyle = '#d0d0d0';
  ctx.fillRect(3*S, -6*S + tailWag, 2*S, 2*S);

  // Body
  ctx.fillStyle = '#9ca3af'; // grey (British Shorthair)
  ctx.fillRect(-4*S, -1*S, 8*S, 5*S);

  // Head
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(-3*S, -5*S, 6*S, 5*S);

  // Ears
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(-3*S, -7*S, 2*S, 3*S); // left ear
  ctx.fillRect(1*S, -7*S, 2*S, 3*S);  // right ear
  // Inner ears
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(-2*S, -6*S, 1*S, 2*S);
  ctx.fillRect(1*S, -6*S, 1*S, 2*S);

  // Eyes (amber)
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-2*S, -4*S, 2*S, 2*S);
  ctx.fillRect(1*S, -4*S, 2*S, 2*S);
  // Pupils
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-1*S, -4*S, 1*S, 2*S);
  ctx.fillRect(1*S, -4*S, 1*S, 2*S);

  // Nose
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(-0.5*S, -2.5*S, S, S);

  // Legs (walk bounce)
  const legBounce = CAT.idle ? 0 : Math.sin(CAT.walkPhase) * 1.5 * S;
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(-3*S, 4*S, 2*S, 2*S - legBounce);
  ctx.fillRect(-1*S, 4*S, 2*S, 2*S + legBounce);
  ctx.fillRect(1*S,  4*S, 2*S, 2*S - legBounce);

  ctx.restore();

  // Meow bubble
  if(CAT.meow){
    ctx.save();
    ctx.font = `bold ${Math.max(9,S*4)}px sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    const bx = px + (CAT.dir > 0 ? 20 : -20);
    const by = py - 20;
    ctx.fillText('Meo~', bx, by);
    ctx.restore();
  }

  // Name badge
  ctx.save();
  ctx.font = `bold ${Math.max(8, S*3)}px 'Nunito',sans-serif`;
  ctx.fillStyle = '#f9a8d4';
  ctx.textAlign = 'center';
  ctx.fillText('Mồn Lèo', px, py + 8*S);
  ctx.restore();
};

// Start cat wandering
catPickNewTarget();
setInterval(()=>{
  if(G.petOwned && CAT.idle) catPickNewTarget();
}, 3000 + Math.random()*2000);
