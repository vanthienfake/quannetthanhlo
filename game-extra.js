// ═══════════════════════════════════════
// QUÁN NET THÁNH LỌ — game-extra.js
// Seasons · Market · Reviews · Quests · Helpers
// ═══════════════════════════════════════

// ── SEASONS ──
const SEASONS=[
  {id:'spring',name:'Mùa Xuân',icon:'🌸',cls:'season-spring',spawnBonus:1.3,payM:1.0,eventChance:0.8,desc:'Đông khách, sự kiện ít'},
  {id:'summer',name:'Mùa Hè',  icon:'☀️',cls:'season-summer',spawnBonus:1.5,payM:0.9,eventChance:1.2,desc:'Rất đông, nhiều trẻ con'},
  {id:'autumn',name:'Mùa Thu', icon:'🍂',cls:'season-autumn',spawnBonus:1.0,payM:1.1,eventChance:1.0,desc:'Ổn định, rep dễ giữ'},
  {id:'winter',name:'Mùa Đông',icon:'❄️',cls:'season-winter',spawnBonus:0.8,payM:1.3,eventChance:0.7,desc:'Ít khách, nhiều VIP'},
];
window.CURRENT_SEASON=0;

function currentSeason(){return SEASONS[window.CURRENT_SEASON];}

function advanceSeason(){
  if(G.day%7===0){
    window.CURRENT_SEASON=(window.CURRENT_SEASON+1)%4;
    const s=currentSeason();
    showNotif(`${s.icon} ${s.name} đã đến! ${s.desc}`,'info');
    updateSeasonUI();
  }
}

function updateSeasonUI(){
  const s=currentSeason();
  // Body class
  document.body.className='';
  document.body.classList.add(s.cls);
  // HUD badge
  document.getElementById('season-badge').textContent=`${s.icon} ${s.name}`;
  // Season-based HUD color hint
  document.getElementById('season-badge').style.color=
    s.id==='spring'?'#f9a8d4':s.id==='summer'?'#fcd34d':s.id==='autumn'?'#fb923c':'#7dd3fc';
}

function updateSeasonSplash(){
  const s=currentSeason();
  const badge=document.getElementById('current-season-badge');
  if(badge) badge.textContent=`${s.icon} ${s.name} — ${s.desc}`;
}

function getSeasonIcon(){return currentSeason().icon;}
function getSeasonPayMultiplier(){return currentSeason().payM;}

// ── EQUIPMENT MARKET ──
const BASE_PRICES={
  pc_basic:500, pc_gaming:1200, pc_vip:3000,
  up_net:600,   up_ac:1000,    up_cam:800,
  up_ups:1500,  up_av:500,
  drink_si:500, drink_bo:300,  drink_tra:400,
  exp_room:2000,exp_floor:4000,exp_branch:8000,
};

window.MARKET=null;

function initMarket(){
  window.MARKET={};
  Object.keys(BASE_PRICES).forEach(id=>{
    window.MARKET[id]={
      price:BASE_PRICES[id],
      trend:Math.random()>0.5?'bull':'bear',
      history:[BASE_PRICES[id]],
    };
  });
}

function shiftMarket(){
  if(!window.MARKET) return;
  Object.keys(window.MARKET).forEach(id=>{
    const m=window.MARKET[id];
    const base=BASE_PRICES[id];
    // Random walk: ±5%–20%
    const pct=(Math.random()*0.15+0.05)*(m.trend==='bull'?1:-1);
    m.price=Math.max(Math.floor(base*0.5),Math.min(Math.floor(base*2),Math.floor(m.price*(1+pct))));
    m.history.push(m.price);
    if(m.history.length>7) m.history.shift();
    // Flip trend randomly
    if(Math.random()<0.3) m.trend=m.trend==='bull'?'bear':'bull';
  });
  renderMarketPanel(); updateMarketTicker();
}

function getMarketPrice(id){
  if(!window.MARKET||!window.MARKET[id]) return null;
  return window.MARKET[id].price;
}

function renderMarketPanel(){
  const el=document.getElementById('market-content');
  if(!el) return;
  el.innerHTML='<p style="font-size:.75rem;color:var(--text-dim);margin-bottom:.5rem">💡 Giá thay đổi mỗi ngày. Mua sớm khi giá thấp!</p>';
  Object.keys(window.MARKET||{}).forEach(id=>{
    const m=window.MARKET[id];
    const base=BASE_PRICES[id];
    const diff=m.price-base;
    const pct=((diff/base)*100).toFixed(0);
    const isBull=m.trend==='bull';
    const label=id.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
    const bought=G.boughtItems.has(id);
    const canAfford=G.money>=m.price;
    const d=document.createElement('div');d.className='market-item';
    d.innerHTML=`
      <div class="market-item-left">
        <div class="market-item-icon">${getItemIcon(id)}</div>
        <div class="market-item-info">
          <div class="mi-name">${label}</div>
          <div class="mi-desc">Gốc: ${base}đ</div>
        </div>
      </div>
      <div class="market-item-right">
        <div class="mi-price">${m.price}đ</div>
        <div class="mi-trend ${isBull?'bull':'bear'}">${isBull?'▲':'▼'} ${Math.abs(pct)}%</div>
        ${!bought?`<button class="mi-buy-btn" ${!canAfford?'disabled':''} onclick="buyFromMarket('${id}')">
          ${canAfford?'📦 Mua':'❌ Thiếu'}
        </button>`:'<div style="font-size:.68rem;color:#10b981">✅ Đã có</div>'}
      </div>`;
    el.appendChild(d);
  });
}

function buyFromMarket(id){
  const m=window.MARKET&&window.MARKET[id];
  if(!m) return;
  if(G.money<m.price){showNotif('Không đủ tiền!','danger');return;}
  spend(m.price); G.boughtItems.add(id);
  applyShopEffect(id); renderMarketPanel();
  showNotif(`✅ Mua từ thị trường giá ${m.price}đ!`,'success');
}

function updateMarketTicker(){
  const el=document.getElementById('market-items');
  if(!el||!window.MARKET) return;
  el.innerHTML='';
  const keys=Object.keys(window.MARKET).slice(0,4);
  keys.forEach(id=>{
    const m=window.MARKET[id];
    const base=BASE_PRICES[id];
    const up=m.price>=base;
    const d=document.createElement('div');d.className='market-tick-item';
    d.innerHTML=`<span>${getItemIcon(id)}</span><span class="${up?'price-up':'price-down'}">${up?'▲':'▼'} ${m.price}đ</span>`;
    el.appendChild(d);
  });
}

function getMarketSummary(){
  if(!window.MARKET) return '';
  const changes=Object.entries(window.MARKET).slice(0,3).map(([id,m])=>{
    const base=BASE_PRICES[id];
    const diff=m.price-base;
    const sym=diff>0?'▲':'▼';
    const col=diff>0?'var(--danger)':'var(--accent2)';
    return `<div>${getItemIcon(id)} <b style="color:${col}">${sym}${Math.abs(diff)}đ</b></div>`;
  }).join('');
  return `<p style="font-size:.75rem;color:var(--text-dim);margin-bottom:.4rem">📈 Biến Động Thị Trường Hôm Nay</p>${changes}`;
}

function getItemIcon(id){
  const map={pc_basic:'🖥️',pc_gaming:'💻',pc_vip:'🏠',up_net:'📶',up_ac:'❄️',up_cam:'📷',up_ups:'🔋',up_av:'🛡️',drink_si:'🥤',drink_bo:'🥫',drink_tra:'🧋',exp_room:'🏗️',exp_floor:'🏢',exp_branch:'🌐'};
  return map[id]||'📦';
}

// ── REVIEW SYSTEM ──
const REVIEW_COMMENTS={
  5:['Quán xịn vãi! 10/10 sẽ quay lại!','Máy cực mạnh, mạng siêu nhanh 🔥','Có mèo ngồi cạnh thật là dễ thương 😸','Hầu gái phục vụ tận tình, thích!','Quán sạch, điều hòa mát, tuyệt vời!'],
  4:['Khá ổn, máy mạnh, mạng được','Giá hợp lý, môi trường tốt','Nhân viên dễ thương, sẽ quay lại','Mèo Mồn Lèo cute quá 🐱'],
  3:['Tàm tạm, máy đôi khi lag','Bình thường, không có gì đặc biệt','Ổn để chơi game thôi'],
  2:['Máy hay hỏng, khá phiền','Chờ lâu mới có chỗ','Dịch vụ cần cải thiện'],
  1:['PC quá cũ, hỏng liên tục!','Quản lý mất kiểm soát!','Không bao giờ quay lại 😤'],
};

function postReview(customer, amount){
  // Rating based on: rep, wait time, PC health, customer type
  let stars=3;
  if(G.rep>80) stars++;
  if(G.rep>60) stars+=0.5;
  if(G.rep<40) stars--;
  if(customer.hungry) stars-=0.5;
  if(customer.tObj.id==='vip'||customer.tObj.id==='regular') stars+=0.5;
  if(customer.tObj.id==='troll') stars-=1;
  if(G.petOwned) stars+=0.3;
  if(DRINKS.si&&customer.tObj.id==='cosplay') stars+=1;
  stars=Math.round(Math.min(5,Math.max(1,stars)));
  const comments=REVIEW_COMMENTS[stars];
  const comment=comments[Math.floor(Math.random()*comments.length)];
  const review={
    customer:customer.name,emoji:customer.emoji,stars,comment,
    time:`${String(G.hour).padStart(2,'0')}:${String(G.min).padStart(2,'0')} Ngày ${G.day}`
  };
  G.reviews.unshift(review);
  if(G.reviews.length>50) G.reviews.pop();
  // Update average
  const last=G.reviews.slice(0,20);
  G.averageRating=last.reduce((s,r)=>s+r.stars,0)/last.length;
  renderReviewFeed();
  // Rep bonus from good reviews
  if(stars>=4) changeRep(1);
  if(stars<=2) changeRep(-1);
}

function renderReviewFeed(){
  const el=document.getElementById('review-list');
  if(!el) return;
  el.innerHTML='';
  G.reviews.slice(0,5).forEach(r=>{
    const d=document.createElement('div');d.className='review-item';
    d.innerHTML=`<span>${r.emoji}</span><span class="r-stars">${'★'.repeat(r.stars)}</span><span class="r-text">${r.comment}</span>`;
    el.appendChild(d);
  });
  // Update HUD stars
  const stars='★'.repeat(Math.round(G.averageRating))+'☆'.repeat(5-Math.round(G.averageRating));
  const hudStars=document.getElementById('hud-stars');
  if(hudStars) hudStars.textContent=stars;
}

function renderReviewPanel(){
  const el=document.getElementById('review-panel-content');
  if(!el) return;
  const avg=G.averageRating||5;
  el.innerHTML=`
    <div class="overall-rating">
      <div class="or-stars">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5-Math.round(avg))}</div>
      <div class="or-score">${avg.toFixed(1)}/5.0</div>
      <div class="or-count">${G.reviews.length} đánh giá</div>
    </div>`;
  G.reviews.forEach(r=>{
    const d=document.createElement('div');d.className='review-card';
    d.innerHTML=`<div class="review-card-header"><span class="rc-customer">${r.emoji} ${r.customer}</span><span class="rc-stars">${'★'.repeat(r.stars)}</span></div><div class="rc-comment">${r.comment}</div><div class="rc-time">${r.time}</div>`;
    el.appendChild(d);
  });
}

// Intercept review panel open
const _origRPOpen=document.getElementById('review-panel')?.querySelector('button')?.onclick;
document.addEventListener('DOMContentLoaded',()=>{
  const rpBtn=document.getElementById('hud-stars')?.parentElement;
  if(rpBtn){
    rpBtn.style.cursor='pointer';
    rpBtn.addEventListener('click',()=>{
      document.getElementById('review-panel').classList.remove('hidden');
      renderReviewPanel();
    });
  }
});

// ── NPC QUESTS ──
const QUESTS=[
  {npc:'Minh',emoji:'🧑',desc:'Cho Minh chơi liên tục 5 tick, thưởng 300đ',type:'serve',target:5,reward:300,repReward:5},
  {npc:'Streamer Hải',emoji:'🎥',desc:'Phục vụ khách không để máy hỏng trong 10 tick!',type:'nobreak',target:10,reward:500,repReward:10},
  {npc:'Long VIP',emoji:'💎',desc:'Giữ danh tiếng trên 80 trong 3 ngày liên tiếp',type:'rep',target:80,reward:800,repReward:15},
  {npc:'Khoa Pro',emoji:'🎮',desc:'Kiếm 500đ trong 1 ngày, bạn làm được không?',type:'daily_earn',target:500,reward:400,repReward:8},
  {npc:'Cosplay Thảo',emoji:'🌸',desc:'Mua Si Tình và phục vụ 3 khách Cosplay',type:'cosplay',target:3,reward:600,repReward:12},
];

let questProgress={};
let questFailed=false;

function trySpawnQuest(){
  if(G.activeQuest||questFailed) return;
  if(Math.random()<0.15&&G.day>1){
    const q=QUESTS[Math.floor(Math.random()*QUESTS.length)];
    G.activeQuest={...q,progress:0,startDay:G.day};
    const popup=document.getElementById('quest-popup');
    document.getElementById('quest-npc-emoji').textContent=q.emoji;
    document.getElementById('quest-npc-name').textContent=q.npc+' có nhiệm vụ cho bạn!';
    document.getElementById('quest-desc').textContent=q.desc;
    popup.classList.remove('hidden');
    document.getElementById('quest-accept-btn').onclick=()=>{popup.classList.add('hidden');showNotif(`📋 Nhiệm vụ nhận: ${q.desc}`,'info');};
    document.getElementById('quest-skip-btn').onclick=()=>{popup.classList.add('hidden');G.activeQuest=null;};
  }
}

function checkQuestProgress(){
  const q=G.activeQuest;
  if(!q) return;
  q.progress++;
  if(q.type==='serve'&&q.progress>=q.target){completeQuest(q);return;}
  if(q.type==='nobreak'){
    const broken=PCS.some(p=>p.status==='broken');
    if(broken){abandonQuest(q,'Máy bị hỏng!');return;}
    if(q.progress>=q.target){completeQuest(q);return;}
  }
  if(q.type==='rep'&&G.rep<q.target){abandonQuest(q,'Danh tiếng xuống!');return;}
  if(q.type==='daily_earn'&&G.dayEarned>=q.target){completeQuest(q);return;}
  if(q.type==='cosplay'&&G.boughtItems.has('drink_si')){
    const cosplayCount=G.customers.filter(c=>c.tObj.id==='cosplay').length;
    if(cosplayCount>=q.target){completeQuest(q);return;}
  }
  // Expire after 5 days
  if(G.day-q.startDay>5) abandonQuest(q,'Hết thời gian!');
}

function completeQuest(q){
  earn(q.reward,null);changeRep(q.repReward);
  showNotif(`🎉 Hoàn thành nhiệm vụ ${q.npc}! +${q.reward}đ +${q.repReward}rep`,'success');
  floatAt(`✅ QUEST +${q.reward}đ!`,null,'event',window.innerWidth/2,150);
  G.activeQuest=null;
}
function abandonQuest(q,reason){
  showNotif(`❌ Nhiệm vụ thất bại: ${reason}`,'danger');
  changeRep(-3);G.activeQuest=null;questFailed=false;
}

// ── HOOK EXTRA SYSTEMS INTO MAIN TICK ──
const _origTick=gameTick;
window.gameTick=function(){
  _origTick();
  // Quest progress check every 5 ticks
  if(G.dayTick%5===0) checkQuestProgress();
  // Quest spawn check
  if(G.dayTick%30===0) trySpawnQuest();
};

// ── OVERRIDE spawn to apply season bonus ──
const _origSpawn=spawnCustomer;
window.spawnCustomer=function(){
  const s=currentSeason();
  if(Math.random()<1/s.spawnBonus&&s.spawnBonus<1) return; // winter = fewer spawns
  // Summer = more kid spawns
  if(s.id==='summer'&&Math.random()<0.3){
    const kidType=C_TYPES.find(t=>t.id==='kid');
    const name=NAMES[Math.floor(Math.random()*NAMES.length)];
    const dur=kidType.dur[0]+Math.random()*(kidType.dur[1]-kidType.dur[0]);
    const fpc=findFreePC();
    if(fpc||G.waitingQ.length<5){
      const c={id:custId++,name,type:kidType.id,tObj:kidType,emoji:kidType.emoji,
        dur:Math.floor(dur),elapsed:0,patience:kidType.patience,patLeft:kidType.patience,
        pcId:null,hungry:true,hungerTimer:0,paid:false,hasCompanion:false,isRegular:false,visitCount:0};
      G.regularCustomers[name]=(G.regularCustomers[name]||0)+1;
      if(fpc) seat(c,fpc.id); else addWaiting(c);
    }
  }
  _origSpawn();
};

// ── SI TÌNH VISUAL GLOW EFFECT ──
function applySiTinhEffect(){
  if(!G.siTinhOwned) return;
  // Flash the bar every 2 seconds
  const bar=document.getElementById('sitinhbar');
  if(bar){
    bar.classList.add('sitinhglow');
    setTimeout(()=>bar.classList.remove('sitinhglow'),800);
  }
}
setInterval(()=>{if(G.siTinhOwned&&!G.paused) applySiTinhEffect();},2000);

// ─── SOUND EFFECTS (Web Audio API) ───
const AudioCtx=window.AudioContext||window.webkitAudioContext;
let ctx=null;

function playBeep(freq=440,dur=0.15,vol=0.15,type='square'){
  try{
    if(!ctx) ctx=new AudioCtx();
    const osc=ctx.createOscillator();
    const gain=ctx.createGain();
    osc.connect(gain);gain.connect(ctx.destination);
    osc.frequency.value=freq;osc.type=type;
    gain.gain.setValueAtTime(vol,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur);
    osc.start(ctx.currentTime);osc.stop(ctx.currentTime+dur);
  }catch(e){}
}

function playCoin(){playBeep(880,0.1,0.12,'sine');}
function playError(){playBeep(180,0.25,0.1,'sawtooth');}
function playLevelUp(){
  playBeep(523,0.08,0.1,'sine');
  setTimeout(()=>playBeep(659,0.08,0.1,'sine'),80);
  setTimeout(()=>playBeep(784,0.15,0.1,'sine'),160);
}
function playEvent(){playBeep(220,0.3,0.12,'square');}
function playCatMeow(){
  playBeep(600,0.05,0.08,'sine');
  setTimeout(()=>playBeep(800,0.1,0.08,'sine'),60);
}

// Patch earn/changeRep/triggerEvent for sounds
const _origEarn=earn;
window.earn=function(n,el){
  _origEarn(n,el);
  if(n>0) playCoin();
};
const _origChangeRep=changeRep;
window.changeRep=function(d){
  _origChangeRep(d);
  if(d<=-10) playError();
};
const _origTriggerEvent=triggerEvent;
window.triggerEvent=function(){_origTriggerEvent();playEvent();};
// Patch checkLevel for sound
const __cl=checkLevel;
window.checkLevel=function(){
  const prevLv=G.level;__cl();
  if(G.level>prevLv) playLevelUp();
};
// Pet sound
document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('pet-corner')?.addEventListener('click',playCatMeow);
});

// (market/season init already called from game.js DOMContentLoaded)
// Wire review panel click on stars
document.addEventListener('DOMContentLoaded',()=>{
  const starsEl=document.getElementById('hud-stars');
  if(starsEl){
    starsEl.parentElement.style.cursor='pointer';
    starsEl.parentElement.addEventListener('click',()=>{
      document.getElementById('review-panel').classList.remove('hidden');
      renderReviewPanel();
    });
  }
});

// ═══ CHOICE EVENT SYSTEM ═══
// Sự kiện có lựa chọn → dẫn đến câu chuyện khác nhau
const CHOICE_EVENTS=[
  {
    id:'streamer_vip',
    title:'🎥 Streamer Nổi Tiếng Ghé Thăm!',
    story:'Một streamer 500k sub đang quay video review quán net. Họ muốn trải nghiệm thực tế...',
    choices:[
      {label:'🟢 Mời vào phòng VIP miễn phí',
       outcome:'Streamer review cực kỳ tốt! Video viral, quán nổi tiếng!',
       money:-50000, rep:30, next:'Hàng chục khách mới tìm đến sau video!'},
      {label:'💰 Thu tiền bình thường',
       outcome:'Streamer trả tiền và đi. Review trung bình.',
       money:15000, rep:5, next:'Không có gì đặc biệt xảy ra.'},
    ]
  },
  {
    id:'police_extort',
    title:'👮 Cảnh Sát "Thăm Hỏi"...',
    story:'Một cảnh sát viên ghé vào. Anh ta nhìn quanh và nói: "Quán có vẻ ổn nhỉ... cần kiểm tra giấy phép không?"',
    choices:[
      {label:'💸 Bôi trơn 50.000đ',
       outcome:'Anh ta gật đầu và bỏ đi. Không ai biết chuyện gì.',
       money:-50000, rep:2, next:'Mọi thứ yên ắng trở lại.'},
      {label:'📋 Xuất trình giấy phép hợp lệ',
       outcome:'Anh ta kiểm tra kỹ và phát hiện 1 lỗi nhỏ, phạt chính thức!',
       money:-30000, rep:-10, next:'Tin đồn lan ra làm khách hơi e ngại.'},
    ]
  },
  {
    id:'kid_tantrum',
    title:'👶 Trẻ Con Ăn Vạ!',
    story:'Một đứa trẻ khóc toáng vì thua game và đòi chơi tiếp. Bố mẹ đang lúng túng, cả quán nhìn vào.',
    choices:[
      {label:'🎁 Cho thêm 30 phút miễn phí',
       outcome:'Đứa trẻ nín khóc. Bố mẹ cảm ơn rối rít và đặt thêm giờ.',
       money:20000, rep:8, next:'Gia đình trở thành khách quen!'},
      {label:'🚫 Mời ra ngoài khéo léo',
       outcome:'Bố mẹ xin lỗi và dẫn con ra. Quán yên tĩnh trở lại.',
       money:0, rep:3, next:'Khách khác tập trung chơi game tốt hơn.'},
    ]
  },
  {
    id:'black_cat_night',
    title:'🌙 Đêm Muộn Bí Ẩn...',
    story:'2 giờ sáng, một người lạ mặt mái tóc bạch kim vào quán, nhìn xung quanh và hỏi: "Chỗ này có wifi không? Tôi cần upload file 50GB..."',
    choices:[
      {label:'✅ Cho vào, thu giá đặc biệt 200.000đ',
       outcome:'Người lạ trả tiền và ngồi cả đêm. Sáng ra để lại một tờ 500k bonus!',
       money:700000, rep:5, next:'Người bí ẩn đó là hacker white hat đang truy tìm tội phạm mạng!'},
      {label:'❌ Từ chối, quán đã đóng cửa',
       outcome:'Người đó gật đầu và rời đi trong đêm. Sáng hôm sau tin tức về một vụ hack lớn nổ ra...',
       money:0, rep:5, next:'Bạn có lẽ đã từ chối một anh hùng (hoặc tội phạm?) bí ẩn.'},
    ]
  },
  {
    id:'food_supplier',
    title:'🍜 Nhà Cung Cấp Đồ Ăn Đề Nghị',
    story:'Một công ty đồ ăn đến đề nghị: "Chúng tôi cung cấp mì gói, nước ngọt giá sỉ. Nhưng bạn phải cam kết chỉ bán đồ của chúng tôi trong 30 ngày."',
    choices:[
      {label:'🤝 Đồng ý hợp đồng độc quyền',
       outcome:'Hàng hóa đến ngay hôm sau với giá rất tốt!',
       money:100000, rep:0, next:'Khách thấy thực đơn phong phú hơn. Nhưng bạn không thể đổi nhà cung cấp 7 ngày tới.'},
      {label:'🚶 Từ chối, giữ độc lập',
       outcome:'Nhà cung cấp thất vọng bỏ đi. Nhưng bạn vẫn tự do chọn hàng.',
       money:0, rep:2, next:'Thương lái khác nghe tin và đến chào hàng với giá cạnh tranh hơn.'},
    ]
  },
  {
    id:'power_surge',
    title:'⚡ Điện Áp Bất Ổn!',
    story:'Điện áp đang nhảy loạn. Nếu không xử lý ngay, có thể hỏng nhiều máy. Thợ điện có thể đến nhưng mất 30 phút.',
    choices:[
      {label:'🔌 Gọi thợ ngay (80.000đ)',
       outcome:'Thợ đến và sửa an toàn. Không có máy nào hư hỏng.',
       money:-80000, rep:5, next:'Khách hàng ấn tượng vì quán xử lý nhanh và chuyên nghiệp.'},
      {label:'⚡ Tự tắt cầu dao rồi bật lại',
       outcome:'May mắn! Điện ổn định trở lại. Nhưng 1 PC bị hỏng do sốc điện.',
       money:0, rep:-8, next:'Khách PC đó mất dữ liệu game và tức giận.'},
    ]
  },
  {
    id:'rival_cafe',
    title:'🏪 Quán Net Đối Thủ Đến Gây Sự!',
    story:'"Thằng Tàu Net" kề bên cử người đến phá quán: rải truyền đơn xấu trước cửa, nói với khách rằng wifi yếu.',
    choices:[
      {label:'😤 Đáp trả: In tờ rơi tốt hơn và giảm giá',
       outcome:'Khách nhận thấy quán đang có chiến dịch và kéo đến đông hơn!',
       money:-30000, rep:15, next:'Quán Tàu Net tức tối nhưng không dám gây thêm chuyện.'},
      {label:'🕊️ Bỏ qua, tiếp tục phục vụ tốt',
       outcome:'Khách thấy thái độ chuyên nghiệp và tự quay lại.',
       money:0, rep:8, next:'Quán Tàu Net tự mình mất khách vì thái độ xấu.'},
    ]
  },
  {
    id:'celebrity_disguise',
    title:'🕵️ Khách Lạ Có Vẻ Quen Quen...',
    story:'Một người đội mũ và đeo khẩu trang vào quán lúc vắng. Nhân viên nhận ra... đây có vẻ là diễn viên nổi tiếng đang trốn fan!',
    choices:[
      {label:'🤫 Giả vờ không biết, bảo vệ sự riêng tư',
       outcome:'Người nổi tiếng cảm ơn và để lại số điện thoại. "Gọi khi cần helpdesk nhé!"',
       money:200000, rep:20, next:'Quán nhận được deal endorse ngầm! Theo dõi mạng xã hội tăng vọt.'},
      {label:'📸 Nhờ chụp ảnh để đăng lên mạng',
       outcome:'Người nổi tiếng không vui, đăng story phàn nàn về việc lộ thông tin.',
       money:0, rep:-15, next:'Fan của họ tẩy chay quán một thời gian.'},
    ]
  },
];

let choiceEventActive=false;
let choiceEventTimer=null;

function triggerChoiceEvent(){
  if(choiceEventActive||G.paused||G.activeEvent) return;
  if(!G.isOpen||G.customers.length<2) return; // chỉ khi quán đang mở và có khách
  const ev=CHOICE_EVENTS[Math.floor(Math.random()*CHOICE_EVENTS.length)];
  showChoiceEvent(ev);
}

function showChoiceEvent(ev){
  choiceEventActive=true;
  // Create modal
  let modal=document.getElementById('choice-event-modal');
  if(!modal){
    modal=document.createElement('div');
    modal.id='choice-event-modal';
    modal.className='choice-modal-overlay';
    document.body.appendChild(modal);
  }
  modal.innerHTML=`
    <div class="choice-modal">
      <div class="cm-title">${ev.title}</div>
      <div class="cm-story">${ev.story}</div>
      <div class="cm-choices">
        ${ev.choices.map((c,i)=>`<button class="cm-choice-btn" onclick="resolveChoiceEvent(${JSON.stringify(ev).replace(/"/g,'&quot;')}_SPLIT_${i})">${c.label}</button>`).join('')}
      </div>
    </div>`;
  // Fix: pass index separately
  ev.choices.forEach((c,i)=>{
    const btns=modal.querySelectorAll('.cm-choice-btn');
    if(btns[i]) btns[i].onclick=()=>resolveChoiceEvent(ev,i);
  });
  modal.classList.remove('hidden');
  modal.style.display='flex';
  // Auto-resolve after 30s
  clearTimeout(choiceEventTimer);
  choiceEventTimer=setTimeout(()=>resolveChoiceEvent(ev,0),30000);
}

function resolveChoiceEvent(ev,idx){
  clearTimeout(choiceEventTimer);
  choiceEventActive=false;
  const modal=document.getElementById('choice-event-modal');
  const choice=ev.choices[idx];
  if(choice.money>0) earn(choice.money,null);
  else if(choice.money<0) spend(-choice.money);
  if(choice.rep!==0) changeRep(choice.rep);
  // Show outcome
  modal.innerHTML=`
    <div class="choice-modal outcome">
      <div class="cm-title">✅ Kết Quả</div>
      <div class="cm-story"><b>${choice.label}</b><br><br>${choice.outcome}</div>
      <div class="cm-next">${choice.next}</div>
      <div class="cm-effects">${choice.money!==0?(choice.money>0?'💰 +'+choice.money.toLocaleString()+'đ':'💸 -'+Math.abs(choice.money).toLocaleString()+'đ'):''}${choice.rep!==0?' '+(choice.rep>0?'⭐ +'+choice.rep+' Rep':'💔 '+choice.rep+' Rep'):''}</div>
      <button class="cm-close-btn" onclick="closeChoiceModal()">✅ Tiếp Tục</button>
    </div>`;
  modal.style.display='flex';
}

function closeChoiceModal(){
  const modal=document.getElementById('choice-event-modal');
  if(modal) modal.style.display='none';
}

// Trigger choice events periodically (every ~3 min real time)
setInterval(()=>{
  if(!choiceEventActive&&!G.paused&&G.isOpen&&G.customers.length>=2){
    if(Math.random()<0.18) triggerChoiceEvent();
  }
}, 45000);

console.log('🖥️ Quán Net Thánh Lọ — Extra systems loaded (seasons, market, reviews, quests, sound, Si Tình, choice events)');
