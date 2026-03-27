// ═══════════════════════════════════════
// QUÁN NET THÁNH LỌ — game.js (Core)
// ═══════════════════════════════════════

// ── STATE ──
const G={money:50000,rep:100,day:1,hour:7,min:0,paused:false,speed:1,level:1,
  totalEarned:0,totalServed:0,totalRepaired:0,dayEarned:0,dayServed:0,
  activeEvent:null,staff:[],customers:[],waitingQ:[],
  tickInt:null,spawnInt:null,evtInt:null,dayTick:0,
  survivalMode:false,survivalDifficulty:1,
  maxPCs:6,
  regularCustomers:{}, // name -> visitCount
  companions:[], // active companions on floor
  petOwned:false, petMood:100,
  siTinhOwned:false,
  reviews:[], averageRating:5,
  activeQuest:null,
  boughtItems:new Set(),
  isOpen:false, // cửa đóng mở
};

// ── CONSTANTS ──
const TICK_MS=500, REPAIR_COST=5000;
// Giá: 5.000đ/giờ = 5000/30 đ/tick (~167đ/tick mỗi giờ game = 2 phút/tick)
const PRICE_PER_HOUR=5000; // đồng Việt Nam
const NAMES=['Minh','Nam','Hùng','Tuấn','Long','Khoa','Đức','Tú','Bảo','Hải','Linh','An','Thảo','Hà','Mai','Phúc','Dũng','Sơn','Việt','Quân'];

const C_TYPES=[
  {id:'normal',   name:'Khách thường',  emoji:'😊',spawnW:35,patience:25,payM:1,  dur:[6,14],repD:0,  hungry:0.2},
  {id:'demanding',name:'Khó tính',      emoji:'😤',spawnW:18,patience:10,payM:1.2,dur:[5,10],repD:-2, hungry:0.15},
  {id:'kid',      name:'Trẻ con',       emoji:'👶',spawnW:12,patience:8, payM:0.7,dur:[4,8], repD:1,  hungry:0.35},
  {id:'vip',      name:'Khách VIP',     emoji:'💎',spawnW:7, patience:30,payM:2.5,dur:[10,20],repD:3, hungry:0.05},
  {id:'progamer', name:'Pro Gamer',     emoji:'🎮',spawnW:10,patience:20,payM:1.5,dur:[15,25],repD:2, hungry:0.1},
  {id:'troll',    name:'Troll',         emoji:'🧌',spawnW:6, patience:12,payM:1,  dur:[5,12],repD:-5, hungry:0},
  {id:'regular',  name:'Khách quen',    emoji:'👑',spawnW:5, patience:35,payM:1.8,dur:[10,20],repD:4, hungry:0.1},
  {id:'cosplay',  name:'Cosplay',       emoji:'🌸',spawnW:4, patience:28,payM:2,  dur:[8,18],repD:5,  hungry:0.08},
];

const EVENTS=[
  {id:'raid',    name:'🚨 Công An Bố Ráp!',      desc:'Phải nộp phạt ngay!',                 cost:200,repD:-10,icon:'👮',btn:'Nộp 200đ', autoRepD:-15},
  {id:'brawl',   name:'⚔️ Ẩu Đả Bùng Phát!',    desc:'Can ngăn trước khi hỏng đồ!',         cost:0,  repD:-15,icon:'⚔️',btn:'Can ngay!', autoRepD:-20},
  {id:'power',   name:'🔌 Cúp Điện!',            desc:'Gọi thợ hoặc chờ 5 ticks!',           cost:100,repD:-20,icon:'🔌',btn:'Gọi thợ 100đ',autoRepD:-25},
  {id:'virus',   name:'🦠 Virus Tấn Công!',      desc:'Diệt virus ngay kẻo hỏng máy!',       cost:80, repD:-8, icon:'🦠',btn:'Diệt 80đ',  autoRepD:-12},
  {id:'hunger',  name:'🍜 Khách Đói Cả Quán!',   desc:'Phục vụ ngay nếu không họ bỏ đi!',    cost:0,  repD:-5, icon:'🍜',btn:'Phục vụ ngay!',autoRepD:-8},
  {id:'thief',   name:'💸 Khách Quỵt Tiền!',     desc:'Chặn lại ngay!',                      cost:0,  repD:-10,icon:'💸',btn:'Chặn lại!', autoRepD:-12},
  {id:'fire',    name:'🔥 Cháy PC!',             desc:'Dập tắt trước khi lan rộng!',          cost:150,repD:-5, icon:'🔥',btn:'Dập 150đ',  autoRepD:-20},
  {id:'vipvisit',name:'⭐ Streamer Ghé Thăm!',   desc:'Chào đón nhiệt tình để lên rep!',      cost:-200,repD:20,icon:'⭐',btn:'Chào đón!', autoRepD:-5},
  {id:'inspect', name:'📋 Thanh Tra Vệ Sinh!',   desc:'Cần phí kiểm tra vệ sinh.',            cost:120,repD:-5, icon:'📋',btn:'Nộp 120đ',  autoRepD:-15},
  {id:'league',  name:'🏆 Giải Đấu Local!',      desc:'Tổ chức giải đấu thu hút Pro Gamer!',  cost:-300,repD:15,icon:'🏆',btn:'Tổ chức!',  autoRepD:0},
  {id:'catmood', name:'😺 Mồn Lèo Nhảy Lên Bàn!',desc:'Con mèo đang phá phách!',             cost:0,  repD:-3, icon:'🐱',btn:'Dỗ mèo!',   autoRepD:-5},
  {id:'drink',   name:'🥤 Hết Si Tình!',          desc:'Khách đang hỏi Si Tình, cần nhập thêm!',cost:50, repD:-3,icon:'🥤',btn:'Nhập thêm 50đ',autoRepD:-6},
];

const SHOP_ITEMS={
  pcs:[
    {id:'pc_basic', name:'PC Cơ Bản',     icon:'🖥️',desc:'Mở thêm 1 PC trống',          cost:50000,  once:false},
    {id:'pc_gaming',name:'PC Gaming',      icon:'💻',desc:'Nâng 1 PC thường → Gaming (+30% tiền)',cost:120000, once:false},
    {id:'pc_vip',   name:'Phòng VIP',      icon:'🏠',desc:'Mở PC VIP: khách VIP x2.5',   cost:300000, once:false},
  ],
  food:[
    {id:'food_mi',  name:'Mì Hảo Hảo',    icon:'🍜',desc:'Bán 5.000đ/gói, giữ khách lâu +15%',  cost:20000, once:true},
    {id:'food_ga',  name:'Gà Rán KFC',     icon:'🍗',desc:'Bán 35.000đ/phần, VIP thích +rep',    cost:80000, once:true},
    {id:'food_pizza',name:'Pizza Giao Tận',icon:'🍕',desc:'Bán 60.000đ/pizz, khách ở lâu +25%',  cost:120000, once:true},
  ],
  drink:[
    {id:'drink_bo', name:'Bò Húc',         icon:'🥫',desc:'Bán 8.000đ/lon, tăng tập trung',      cost:15000, once:true},
    {id:'drink_si', name:'Si Tình 🔴',    icon:'🥤',desc:'Bán 10.000đ/chai, nước ngọt đỏ đặc biệt, hút cosplay!',cost:30000,once:true},
    {id:'drink_tra',name:'Trà Sữa Gongcha',icon:'🧋',desc:'Bán 45.000đ/ly, hút khách nữ & VIP', cost:50000, once:true},
  ],
  upgrade:[
    {id:'up_net',   name:'Nâng Net 1Gbps', icon:'📶',desc:'Giảm khách khó tính -30%',  cost:200000, once:true},
    {id:'up_ac',    name:'Điều Hòa Daikin', icon:'❄️',desc:'+10 rep, khách ở lâu hơn', cost:350000,once:true},
    {id:'up_cam',   name:'Camera An Ninh',  icon:'📷',desc:'Raid & brawl giảm 50%',    cost:150000, once:true},
    {id:'up_ups',   name:'Bộ Lưu Điện UPS', icon:'🔋',desc:'Miễn dịch cúp điện',     cost:400000,once:true},
    {id:'up_av',    name:'Diệt Virus Kaspersky',icon:'🛡️',desc:'Virus giảm 70%',     cost:80000, once:true},
  ],
  service:[
    {id:'svc_buddy',name:'Thuê Bạn Chơi',  icon:'🎮',desc:'250.000đ/tháng, +30% doanh thu/giờ',cost:250000, once:false},
    {id:'svc_maid', name:'Cosplay Hầu Gái',icon:'🌸',desc:'500.000đ/tháng, hút VIP +rep/tick',  cost:500000,once:false},
    {id:'svc_cat',  name:'Thú Cưng Mồn Lèo',icon:'🐱',desc:'Mèo anh lông ngắn, passive +rep',   cost:2000000, once:true},
  ],
  deco:[
    {id:'deco_led', name:'Đèn LED Gaming', icon:'💡',desc:'+8 rep, ít Troll hơn',      cost:80000, once:true},
    {id:'deco_sign',name:'Bảng Neon',      icon:'🔆',desc:'+VIP spawn rate +5%',       cost:200000,once:true},
    {id:'deco_flag',name:'Banner Quán',    icon:'🎌',desc:'+5 rep ngay',               cost:30000, once:true},
  ],
  expand:[
    {id:'exp_room', name:'Mở Rộng Phòng',  icon:'🏗️',desc:'Thêm 4 chỗ PC',            cost:300000,once:false},
    {id:'exp_floor',name:'Thêm Tầng',       icon:'🏢',desc:'Thêm 6 chỗ PC',            cost:600000,once:false},
    {id:'exp_branch',name:'Chi Nhánh 2',    icon:'🌐',desc:'+5.000đ/tick thu nhập thụ động',cost:2000000,once:true},
  ],
};

const STAFF_TYPES=[
  {id:'tech',    name:'Kỹ Thuật Viên',emoji:'👨‍🔧',desc:'Tự sửa PC miễn phí',     salary:30,cost:300},
  {id:'cashier', name:'Thu Ngân',      emoji:'👩‍💼',desc:'Thu tiền nhanh, ít quỵt',salary:25,cost:250},
  {id:'security',name:'Bảo Vệ',       emoji:'💂', desc:'Raid & brawl -40%',       salary:35,cost:350},
  {id:'cleaner', name:'Tạp Vụ',       emoji:'🧹', desc:'+1 rep mỗi 4 tick',       salary:20,cost:200},
];

const UPGRADES={net:false,ac:false,cam:false,ups:false,av:false,led:false,sign:false,flag:false};
const FOODS={mi:false,ga:false,pizza:false};
const DRINKS={bo:false,si:false,tra:false};
let PCS=[], custId=0, currentTab='pcs';

// ── PC SYSTEM ──
function initPCs(n){
  PCS=[];
  const grid=document.getElementById('pc-grid');
  grid.innerHTML='';
  for(let i=0;i<20;i++){
    const locked=i>=n;
    const pc={id:i,status:'idle',health:100,customer:null,locked,tier:'basic',el:null};
    PCS.push(pc);
    const el=document.createElement('div');
    el.className='pc-station'+(locked?' locked':'');
    el.id='pc-'+i;
    el.innerHTML=`<div class="pc-monitor">${locked?'🔒':'🖥️'}</div><div class="pc-status">${locked?'Chưa mở':'Trống'}</div>${!locked?'<div class="pc-health"><div class="pc-health-bar" style="width:100%"></div></div>':''}<div class="pc-action-overlay"></div>`;
    if(!locked) el.addEventListener('click',()=>clickPC(i));
    pc.el=el; grid.appendChild(el);
  }
}

function clickPC(id){
  if(G.paused) return;
  const pc=PCS[id];
  if(pc.locked) return;
  if(pc.status==='broken'){repairPC(id);return;}
  if(pc.status==='busy'&&pc.customer){
    if(Math.random()<0.07&&!hasStaff('cashier')){
      showNotif(`💸 ${pc.customer.name} cố quỵt tiền!`,'danger');
      changeRep(-3);
    } else collectPayment(id);
  }
}

function repairPC(id){
  const cost=hasStaff('tech')?0:REPAIR_COST;
  if(G.money<cost){showNotif('Không đủ tiền!','danger');return;}
  spend(cost); PCS[id].status='idle'; PCS[id].health=100; PCS[id].customer=null;
  G.totalRepaired++; updatePC(id);
  showNotif(`🔧 PC #${id+1} sửa xong!`,'success');
  floatAt('+Sửa!',PCS[id].el,'rep-up');
}

function updatePC(id){
  const pc=PCS[id], el=pc.el;
  if(!el) return;
  el.className='pc-station';
  if(pc.locked){el.className+=' locked';return;}
  if(pc.status==='busy') el.className+=' busy';
  if(pc.status==='broken') el.className+=' broken';
  if(pc.tier==='vip') el.className+=' vip-tier';
  const isRegular = pc.customer && G.regularCustomers[pc.customer.name] >= 3;
  if(isRegular) el.className+=' regular';
  const mon=el.querySelector('.pc-monitor');
  const stat=el.querySelector('.pc-status');
  const hbar=el.querySelector('.pc-health-bar');
  const act=el.querySelector('.pc-action-overlay');
  if(mon) mon.textContent=pc.tier==='vip'?'🏠':pc.tier==='gaming'?'💻':'🖥️';
  if(stat) stat.textContent=pc.status==='idle'?'Trống':pc.status==='broken'?'💥 Hỏng':pc.customer?.name||'';
  if(hbar){hbar.style.width=pc.health+'%';hbar.style.background=pc.health>60?'#10b981':pc.health>30?'#f59e0b':'#ef4444';}
  // hunger badge
  let hunger=el.querySelector('.pc-hunger-badge');
  if(pc.customer?.hungry){if(!hunger){hunger=document.createElement('div');hunger.className='pc-hunger-badge';el.appendChild(hunger);}hunger.textContent='🍽️';}
  else if(hunger) hunger.remove();
  // companion badge
  let cb=el.querySelector('.pc-companion-badge');
  if(pc.customer?.hasCompanion){if(!cb){cb=document.createElement('div');cb.className='pc-companion-badge';el.appendChild(cb);}cb.textContent='🎮';}
  else if(cb) cb.remove();
  if(act){
    if(pc.status==='broken') act.innerHTML=`<span>🔧</span><span>Sửa${hasStaff('tech')?' Miễn phí':' '+REPAIR_COST+'đ'}</span>`;
    else if(pc.status==='busy') act.innerHTML=`<span>💰</span><span>Thu tiền</span>`;
    else act.innerHTML=`<span>➕</span><span>Trống</span>`;
  }
}

function findFreePC(){return PCS.find(p=>!p.locked&&p.status==='idle');}

function addPC(tier='basic'){
  const p=PCS.find(p=>p.locked);
  if(!p){showNotif('Hết chỗ mở PC!','warning');return;}
  p.locked=false; p.tier=tier; p.el.className='pc-station';
  p.el.querySelector('.pc-monitor').textContent='🖥️';
  p.el.querySelector('.pc-status').textContent='Trống';
  if(!p.el.querySelector('.pc-health')){
    const h=document.createElement('div');h.className='pc-health';
    const b=document.createElement('div');b.className='pc-health-bar';b.style.width='100%';
    h.appendChild(b);p.el.appendChild(h);
  }
  if(!p.el.querySelector('.pc-action-overlay')){
    const a=document.createElement('div');a.className='pc-action-overlay';p.el.appendChild(a);
  }
  p.el.addEventListener('click',()=>clickPC(p.id));
  G.maxPCs++; showNotif(`✅ Mở PC #${p.id+1}!`,'success'); updatePC(p.id);
}

// ── CUSTOMER SYSTEM ──
function pickType(){
  // Peak hours bonus: more demanding
  const isPeak=isPeakHour();
  const sv=G.survivalMode;
  let types=[...C_TYPES];
  if(isPeak){types=types.map(t=>t.id==='demanding'?{...t,spawnW:t.spawnW+15}:t);}
  if(sv){types=types.map(t=>t.id==='troll'?{...t,spawnW:t.spawnW+G.survivalDifficulty*3}:t);}
  if(DRINKS.si){types=types.map(t=>t.id==='cosplay'?{...t,spawnW:t.spawnW+8}:t);}
  if(UPGRADES.sign){types=types.map(t=>t.id==='vip'?{...t,spawnW:t.spawnW+5}:t);}
  const total=types.reduce((s,t)=>s+t.spawnW,0);
  let r=Math.random()*total;
  for(const t of types){r-=t.spawnW;if(r<=0) return t;}
  return types[0];
}

function isPeakHour(){return (G.hour>=12&&G.hour<14)||(G.hour>=18&&G.hour<22);}

function spawnCustomer(){
  if(G.paused||!G.isOpen) return; // không spawn khi cửa đóng
  const fpc=findFreePC();
  if(!fpc&&G.waitingQ.length>=5) return;
  const type=pickType();
  const name=NAMES[Math.floor(Math.random()*NAMES.length)];
  const visitCnt=(G.regularCustomers[name]||0);
  // Bump to regular if visited 3+ times
  const effectiveType = visitCnt>=3 ? C_TYPES.find(t=>t.id==='regular') : type;
  const dur=effectiveType.dur[0]+Math.random()*(effectiveType.dur[1]-effectiveType.dur[0]);
  // Companion boost
  const hasCompanion= G.companions.some(c=>c.type==='buddy'||c.type==='maid');
  const c={id:custId++,name,type:effectiveType.id,tObj:effectiveType,emoji:effectiveType.emoji,
    dur:Math.floor(dur*(UPGRADES.ac?1.2:1)*(FOODS.pizza?1.25:FOODS.mi?1.15:1)),
    elapsed:0,patience:effectiveType.patience+(UPGRADES.ac?5:0),patLeft:effectiveType.patience+(UPGRADES.ac?5:0),
    pcId:null,hungry:false,hungerTimer:0,paid:false,hasCompanion,isRegular:visitCnt>=3,
    visitCount:visitCnt
  };
  G.regularCustomers[name]=(visitCnt+1);
  if(fpc) seat(c,fpc.id);
  else addWaiting(c);
}

function seat(c,pcId){
  const pc=PCS[pcId]; pc.status='busy'; pc.customer=c; c.pcId=pcId;
  G.customers.push(c); G.totalServed++; G.dayServed++;
  updatePC(pcId);
  const reg=c.isRegular?' (Khách quen 👑)':'';
  showNotif(`${c.emoji} ${c.name}${reg} vào PC #${pcId+1}`,'info');
  updateHUD();
}

function addWaiting(c){
  G.waitingQ.push(c); renderWaiting();
}

function renderWaiting(){
  const el=document.getElementById('waiting-queue'); el.innerHTML='';
  G.waitingQ.forEach((c,i)=>{
    const pct=(c.patLeft/c.patience*100).toFixed(0);
    const col=pct>60?'#10b981':pct>30?'#f59e0b':'#ef4444';
    const d=document.createElement('div'); d.className='waiting-customer';
    d.innerHTML=`<div class="wc-emoji">${c.emoji}</div><div class="wc-info"><div class="wc-name">${c.name}</div><div class="wc-type">${c.tObj.name}</div></div><div class="wc-patience"><div class="wc-patience-bar" style="width:${pct}%;background:${col}"></div></div>`;
    d.addEventListener('click',()=>{
      const fp=findFreePC();
      if(fp){G.waitingQ.splice(i,1);seat(c,fp.id);renderWaiting();}
      else showNotif('Không có PC trống!','warning');
    });
    el.appendChild(d);
  });
}

function collectPayment(pcId){
  const pc=PCS[pcId]; const c=pc.customer;
  if(!c||c.paid) return;
  // 5.000đ/giờ. 1 tick = 2 phút game. 30 ticks = 1 giờ game
  const hoursPlayed=c.elapsed/30;
  const tierM=pc.tier==='vip'?2:pc.tier==='gaming'?1.3:1;
  const compM=c.hasCompanion?1.3:1;
  const siM=DRINKS.si&&c.tObj.id==='cosplay'?1.5:1;
  const regM=c.isRegular?1.2:1;
  const seasonM=getSeasonPayMultiplier();
  const levelM=1+G.level*0.05;
  const amt=Math.floor(hoursPlayed*PRICE_PER_HOUR*c.tObj.payM*tierM*compM*siM*regM*seasonM*levelM);
  earn(Math.max(1000,amt),pc.el); c.paid=true;
  if(c.tObj.repD>0) changeRep(c.tObj.repD);
  showNotif(`💰 ${c.name} trả ${amt}đ!`,'success');
  // Post review
  postReview(c, amt);
  removeFromPC(pcId);
}

function removeFromPC(pcId){
  const pc=PCS[pcId]; const c=pc.customer;
  if(c) G.customers=G.customers.filter(x=>x.id!==c.id);
  pc.status='idle'; pc.customer=null; updatePC(pcId);
  if(G.waitingQ.length>0){const next=G.waitingQ.shift();seat(next,pcId);renderWaiting();}
}

// ── RANDOM EVENTS ──
let eventTimerPct=100, eventTimerInt=null;

function triggerEvent(){
  if(G.activeEvent||G.paused) return;
  // Filter: only cat event if pet owned, drink event if si tinh owned
  let pool=EVENTS.filter(e=>{
    if(e.id==='catmood'&&!G.petOwned) return false;
    if(e.id==='drink'&&!G.siTinhOwned) return false;
    return true;
  });
  if(G.survivalMode) pool=[...pool,...pool.slice(0,3)]; // more events in survival
  const ev=pool[Math.floor(Math.random()*pool.length)];
  G.activeEvent=ev; eventTimerPct=100;
  const banner=document.getElementById('event-banner');
  document.getElementById('event-icon').textContent=ev.icon;
  document.getElementById('event-name').textContent=ev.name;
  document.getElementById('event-text').textContent=ev.desc;
  document.getElementById('event-resolve-btn').textContent=ev.btn;
  document.getElementById('event-resolve-btn').onclick=()=>resolveEvent(ev);
  document.getElementById('event-timer-fill').style.width='100%';
  banner.classList.remove('hidden');
  showNotif(ev.name,'danger');
  // Auto-penalize after 12s
  const delay=12000/G.speed;
  clearInterval(eventTimerInt);
  let elapsed=0; const step=200;
  eventTimerInt=setInterval(()=>{
    elapsed+=step; eventTimerPct=Math.max(0,100-(elapsed/delay*100));
    document.getElementById('event-timer-fill').style.width=eventTimerPct+'%';
    if(elapsed>=delay){clearInterval(eventTimerInt);penalizeEvent(ev,true);}
  },step);
}

function resolveEvent(ev){
  if(!G.activeEvent) return;
  clearInterval(eventTimerInt);
  const cam=UPGRADES.cam&&['raid','brawl','inspect'].includes(ev.id);
  const ups=UPGRADES.ups&&ev.id==='power';
  const av=UPGRADES.av&&ev.id==='virus';
  const sec=hasStaff('security')&&['raid','brawl'].includes(ev.id);
  const red=(cam||sec)?0.5:(ups||av)?0:1;
  const cost=ev.cost<0?ev.cost:Math.floor(Math.max(0,ev.cost)*red);
  if(cost<0){earn(-cost,document.getElementById('event-banner'));changeRep(ev.repD);showNotif(`${ev.icon} Thành công! +${-cost}đ`,'success');}
  else{
    if(G.money<cost){showNotif('Không đủ tiền!','danger');penalizeEvent(ev,false);return;}
    spend(cost);
    if(ev.repD>0) changeRep(ev.repD);
    if(ev.repD<0) changeRep(Math.abs(ev.repD)*0.3); // partial recovery
    showNotif(`${ev.icon} Đã giải quyết! -${cost}đ`,'warning');
  }
  dismissEvent();
}

function penalizeEvent(ev,auto){
  if(!G.activeEvent||G.activeEvent.id!==ev.id) return;
  changeRep(ev.autoRepD||(ev.repD-5));
  if(ev.id==='power') PCS.filter(p=>p.status==='busy').forEach(p=>{p.status='broken';updatePC(p.id);});
  if(ev.id==='brawl'){const b=PCS.filter(p=>p.status==='busy');if(b.length){b[0].status='broken';updatePC(b[0].id);}}
  if(auto) showNotif(`⚠️ ${ev.name} không được xử lý!`,'danger');
  dismissEvent();
}

function dismissEvent(){
  G.activeEvent=null; clearInterval(eventTimerInt);
  document.getElementById('event-banner').classList.add('hidden');
}

// ── MỞ / ĐÓNG CỬA ──
function openCafe(){
  if(G.hour>=22){showNotif('Đã 22h rồi! Hôm nay đóng cửa rồi 😴','warning');return;}
  G.isOpen=true;
  updateDoorBtn();
  showNotif('🟢 Mở cửa! Khách bắt đầu vào được rồi!','success');
  floatAt('🟢 MỞ CỬA!',null,'event',window.innerWidth/2,150);
}
function closeCafe(){
  G.isOpen=false;
  updateDoorBtn();
  // Kick all waiting customers
  G.waitingQ=[];renderWaiting();
  // Notify customers to finish
  if(G.customers.length>0){
    showNotif(`🔴 Đóng cửa! ${G.customers.length} khách đang hoàn thành phiên.`,'warning');
    // Finish paying all active customers
    setTimeout(()=>{
      [...PCS].forEach(pc=>{
        if(pc.status==='busy'&&pc.customer&&!pc.customer.paid) collectPayment(pc.id);
      });
    },1500/G.speed);
  } else showNotif('🔴 Đóng cửa! Quán vắng rồi!','info');
  if(G.hour>=22) floatAt('🔴 ĐÓNG CỬA 22H!',null,'event',window.innerWidth/2,150);
}
function toggleCafe(){
  if(G.isOpen) closeCafe(); else openCafe();
}
function updateDoorBtn(){
  const btn=document.getElementById('door-btn');
  if(!btn) return;
  if(G.isOpen){
    btn.textContent='🔴 Đóng Cửa';
    btn.style.background='rgba(239,68,68,0.15)';
    btn.style.borderColor='rgba(239,68,68,0.5)';
    btn.style.color='#ef4444';
  } else {
    btn.textContent='🟢 Mở Cửa';
    btn.style.background='rgba(16,185,129,0.15)';
    btn.style.borderColor='rgba(16,185,129,0.5)';
    btn.style.color='#10b981';
  }
}

// ── MONEY & REP ──
function earn(n,el){
  G.money+=n; G.totalEarned+=n; G.dayEarned+=n; updateHUD();
  if(el){const r=el.getBoundingClientRect();floatAt(`+${n}đ`,null,'money',r.left+r.width/2,r.top);}
}
function spend(n){G.money=Math.max(0,G.money-n);updateHUD();}
function changeRep(d){
  G.rep=Math.min(100,Math.max(0,G.rep+d)); updateHUD();
  if(d<0) floatAt(`${d} Rep`,null,'rep-down',window.innerWidth/2,90);
  if(d>0) floatAt(`+${d} Rep`,null,'rep-up',window.innerWidth/2,90);
  if(G.rep<=0) gameOver('Danh tiếng về 0! Khách không còn tin tưởng quán!');
}

// ── STAFF ──
function hasStaff(t){return G.staff.some(s=>s.id===t);}

function hireStaff(t){
  if(hasStaff(t)){showNotif('Đã có nhân viên này!','warning');return;}
  const st=STAFF_TYPES.find(s=>s.id===t);
  if(!st) return;
  if(G.money<st.cost){showNotif('Không đủ tiền!','danger');return;}
  spend(st.cost); G.staff.push({...st}); showNotif(`✅ Thuê ${st.emoji} ${st.name}!`,'success');
  changeRep(3); renderStaff();
}
function fireStaff(t){
  const i=G.staff.findIndex(s=>s.id===t);
  if(i===-1) return;
  const st=G.staff.splice(i,1)[0];
  showNotif(`👋 Sa thải ${st.emoji} ${st.name}`,'warning'); renderStaff();
}

function renderStaff(){
  const el=document.getElementById('staff-content'); el.innerHTML='';
  if(G.staff.length){
    el.innerHTML+='<p style="font-size:.78rem;color:var(--text-dim);margin-bottom:.4rem">👷 Nhân Viên Hiện Tại</p>';
    G.staff.forEach(s=>{
      const d=document.createElement('div');d.className='staff-card';
      d.innerHTML=`<div class="staff-avatar">${s.emoji}</div><div class="staff-info"><div class="staff-name">${s.name}</div><div class="staff-role">${s.desc} · Lương ${s.salary}đ/ngày</div></div><div class="staff-actions"><button class="fire-btn" onclick="fireStaff('${s.id}')">Sa thải</button></div>`;
      el.appendChild(d);
    });
  }
  el.innerHTML+='<p style="font-size:.78rem;color:var(--text-dim);margin:.7rem 0 .4rem">💼 Tuyển Dụng</p>';
  STAFF_TYPES.forEach(s=>{
    if(hasStaff(s.id)) return;
    const d=document.createElement('div');d.className='staff-card hire-card';
    d.innerHTML=`<div class="staff-avatar">${s.emoji}</div><div class="staff-info"><div class="staff-name">${s.name}</div><div class="staff-role">${s.desc}</div><div class="staff-role" style="color:var(--accent)">Thuê ${s.cost}đ · Lương ${s.salary}đ/ngày</div></div><div class="staff-actions"><button onclick="hireStaff('${s.id}')">Thuê</button></div>`;
    el.appendChild(d);
  });
}

// ── SHOP ──
function renderShop(tab){
  currentTab=tab;
  const items=SHOP_ITEMS[tab]||[];
  const el=document.getElementById('shop-content'); el.innerHTML='';
  items.forEach(item=>{
    const bought=G.boughtItems.has(item.id);
    const mPrice=getMarketPrice(item.id)||item.cost;
    const canAfford=G.money>=mPrice;
    const disabled=(bought&&item.once)||!canAfford;
    const d=document.createElement('div');d.className='shop-item';
    const chg=mPrice!==item.cost?`<div class="price-change ${mPrice>item.cost?'down':'up'}">${mPrice>item.cost?'▲':'▼'} Thị trường</div>`:'';
    d.innerHTML=`<div class="shop-item-icon">${item.icon}</div><div class="shop-item-info"><div class="shop-item-name">${item.name}${bought&&item.once?' ✅':''}</div><div class="shop-item-desc">${item.desc}</div></div><div class="shop-item-price"><div class="price">${mPrice}đ</div>${chg}<button ${disabled?'disabled':''} onclick="buyItem('${item.id}')">${bought&&item.once?'✅ Đã có':canAfford?'Mua':'❌ Thiếu'}</button></div>`;
    el.appendChild(d);
  });
}

function buyItem(id){
  const all=[...Object.values(SHOP_ITEMS)].flat();
  const item=all.find(i=>i.id===id);
  if(!item) return;
  const cost=getMarketPrice(id)||item.cost;
  if(G.money<cost){showNotif('Không đủ tiền!','danger');return;}
  spend(cost); G.boughtItems.add(id);
  applyShopEffect(id); renderShop(currentTab);
  showNotif(`✅ Đã mua ${item.name}!`,'success');
}

function applyShopEffect(id){
  if(id==='pc_basic') addPC('basic');
  else if(id==='pc_gaming'){const p=PCS.find(p=>!p.locked&&p.status==='idle'&&p.tier==='basic');if(p){p.tier='gaming';updatePC(p.id);}}
  else if(id==='pc_vip') addPC('vip');
  else if(id==='food_mi') FOODS.mi=true;
  else if(id==='food_ga') FOODS.ga=true;
  else if(id==='food_pizza') FOODS.pizza=true;
  else if(id==='drink_bo') DRINKS.bo=true;
  else if(id==='drink_si'){DRINKS.si=true;G.siTinhOwned=true;document.getElementById('sitinhbar').classList.remove('hidden');showNotif('🥤 Si Tình đã sẵn sàng! Khách Cosplay sẽ ùa vào!','pink');}
  else if(id==='drink_tra') DRINKS.tra=true;
  else if(id==='up_net') UPGRADES.net=true;
  else if(id==='up_ac'){UPGRADES.ac=true;changeRep(10);}
  else if(id==='up_cam') UPGRADES.cam=true;
  else if(id==='up_ups') UPGRADES.ups=true;
  else if(id==='up_av') UPGRADES.av=true;
  else if(id==='deco_led'){UPGRADES.led=true;changeRep(8);}
  else if(id==='deco_sign') UPGRADES.sign=true;
  else if(id==='deco_flag'){UPGRADES.flag=true;changeRep(5);}
  else if(id==='svc_buddy') addCompanion('buddy','🎮','Bạn Chơi');
  else if(id==='svc_maid') addCompanion('maid','🌸','Hầu Gái');
  else if(id==='svc_cat'){G.petOwned=true;document.getElementById('pet-corner').classList.remove('hidden');showNotif('🐱 Mồn Lèo đã về nhà! Mèo anh lông ngắn siêu cute!','pink');}
  else if(id==='exp_room') for(let i=0;i<4;i++) addPC('basic');
  else if(id==='exp_floor') for(let i=0;i<6;i++) addPC('basic');
  else if(id==='exp_branch'){G.branchIncome=50;showNotif('🌐 Chi nhánh 2 hoạt động! +50đ/tick','success');}
}

// ── COMPANIONS ──
function addCompanion(type,emoji,name){
  if(G.companions.some(c=>c.type===type)){showNotif(`${emoji} ${name} đã có rồi!`,'warning');return;}
  G.companions.push({type,emoji,name});
  renderCompanions();
  showNotif(`${emoji} ${name} bắt đầu làm việc! Khách sẽ ở lâu hơn +30%`,'pink');
}

function renderCompanions(){
  const zone=document.getElementById('companion-zone');
  const list=document.getElementById('companion-list');
  if(G.companions.length===0){zone.classList.add('hidden');return;}
  zone.classList.remove('hidden'); list.innerHTML='';
  G.companions.forEach(c=>{
    const d=document.createElement('div');d.className='companion-card';
    d.innerHTML=`<div class="c-emoji">${c.emoji}</div><div><div class="c-name">${c.name}</div><div class="c-type">${c.type==='buddy'?'🎮 Gaming Buddy':'🌸 Cosplay Maid'}</div></div>`;
    list.appendChild(d);
  });
}

// ── HUD ──
function updateHUD(){
  document.getElementById('money-display').textContent=G.money.toLocaleString()+'đ';
  document.getElementById('rep-display').textContent=G.rep;
  const bar=document.getElementById('rep-bar');
  bar.style.width=G.rep+'%';
  bar.style.background=G.rep>60?'linear-gradient(90deg,#10b981,#34d399)':G.rep>30?'linear-gradient(90deg,#f59e0b,#fbbf24)':'linear-gradient(90deg,#ef4444,#f87171)';
  document.getElementById('customers-display').textContent=G.customers.length;
  document.getElementById('level-badge').textContent='LV '+G.level;
  const H=String(G.hour).padStart(2,'0'), M=String(G.min).padStart(2,'0');
  document.getElementById('time-display').textContent=`${H}:${M}`;
  document.getElementById('day-display').textContent=`Ngày ${G.day}`;
  document.getElementById('peak-badge').classList.toggle('hidden',!isPeakHour());
  // Update stars HUD
  const stars='★'.repeat(Math.round(G.averageRating))+'☆'.repeat(5-Math.round(G.averageRating));
  document.getElementById('hud-stars').textContent=stars;
}

// ── NOTIFICATIONS ──
function showNotif(msg,type='info'){
  const c=document.getElementById('notif-container');
  const n=document.createElement('div');n.className=`notif ${type}`;n.textContent=msg;
  c.appendChild(n);
  if(c.children.length>5) c.removeChild(c.firstChild);
  setTimeout(()=>n.remove(),3200);
}

function floatAt(msg,el,cls,x,y){
  if(el){const r=el.getBoundingClientRect();x=r.left+r.width/2;y=r.top;}
  const d=document.createElement('div');d.className=`float-text ${cls}`;
  d.textContent=msg;d.style.left=x+'px';d.style.top=y+'px';
  document.body.appendChild(d);setTimeout(()=>d.remove(),1300);
}

// ── GAME TICK ──
function gameTick(){
  if(G.paused) return;
  G.min+=2; if(G.min>=60){G.min-=60;G.hour++;}
  G.dayTick++;
  // Branch income
  if(G.branchIncome&&G.dayTick%2===0) earn(G.branchIncome,null);
  // Customer ticks
  [...G.customers].forEach(c=>{
    c.elapsed++;
    const pc=PCS[c.pcId];
    if(!pc) return;
    // hunger
    if(!c.hungry&&Math.random()<(c.tObj.hungry||0)*0.05){c.hungry=true;updatePC(c.pcId);showNotif(`🍽️ ${c.name} đang đói!`,'warning');}
    // time's up
    if(c.elapsed>=c.dur){
      if(!c.paid){
        if(Math.random()<0.12&&!hasStaff('cashier')){showNotif(`💸 ${c.name} quỵt tiền!`,'danger');changeRep(-5);removeFromPC(c.pcId);}
        else collectPayment(c.pcId);
      }
      return;
    }
    // PC degradation
    const deg=c.tObj.id==='troll'?2.5:0.4;
    pc.health-=deg;
    if(pc.health<=0){
      pc.health=0;pc.status='broken';
      showNotif(`💥 PC #${c.pcId+1} hỏng!`,'danger');changeRep(-3);
      G.customers=G.customers.filter(x=>x.id!==c.id);pc.customer=null;
      if(hasStaff('tech')) setTimeout(()=>repairPC(pc.id),1500/G.speed);
      else updatePC(pc.id); return;
    }
    updatePC(c.pcId);
  });
  // Waiting patience
  G.waitingQ.forEach((c,i)=>{
    c.patLeft--;
    if(c.patLeft<=0){
      showNotif(`😠 ${c.emoji} ${c.name} bỏ đi vì chờ lâu!`,'danger');
      changeRep(-(c.tObj.repD||0)-2);
      G.waitingQ.splice(i,1);renderWaiting();
    }
  });
  renderWaiting();
  // Cleaner
  if(hasStaff('cleaner')&&G.dayTick%4===0) changeRep(1);
  // Pet passive
  if(G.petOwned&&G.dayTick%6===0){changeRep(1);updatePetMood();}
  // Companion passive
  if(G.companions.some(c=>c.type==='maid')&&G.dayTick%4===0) changeRep(1);
  // Level
  checkLevel();
  // Auto-close at 22:00
  if(G.hour>=22&&G.isOpen){
    closeCafe();
  }
  // Day end
  if(G.hour>=23){endDay();return;}
  updateHUD();
  // Update season/market ticker
  updateMarketTicker();
}

function checkLevel(){
  const th=[0,1000,3000,7000,15000,30000,60000];
  for(let i=th.length-1;i>=0;i--){
    if(G.totalEarned>=th[i]&&G.level<i+1){
      G.level=i+1;changeRep(10);
      showNotif(`🎉 Lên cấp ${G.level}! +10 Rep!`,'success');
      floatAt(`⬆️ LEVEL ${G.level}!`,null,'event',window.innerWidth/2,window.innerHeight/2);
    }
  }
}

// ── DAY END ──
function endDay(){
  pauseGame2(); clearInts();
  const sal=G.staff.reduce((s,st)=>s+st.salary,0);
  spend(sal);
  const repB=G.rep>80?10:G.rep>50?5:0;
  if(repB) changeRep(repB);
  // Season transition every 7 days
  advanceSeason();
  // Market shift at day end
  shiftMarket();
  const sc=document.getElementById('day-complete-screen');
  document.getElementById('day-complete-title').textContent=`${getSeasonIcon()} Kết Thúc Ngày ${G.day}!`;
  document.getElementById('day-icon').textContent=getSeasonIcon();
  document.getElementById('day-summary').innerHTML=`
    <div>💰 Doanh thu: <b style="color:var(--accent)">${G.dayEarned}đ</b></div>
    <div>👥 Khách: <b>${G.dayServed}</b></div>
    <div>👑 Khách quen: <b>${Object.values(G.regularCustomers).filter(v=>v>=3).length}</b></div>
    <div>🔧 Sửa PC: <b>${G.totalRepaired}</b></div>
    <div>💼 Lương NV: <b style="color:var(--danger)">-${sal}đ</b></div>
    <div>⭐ Bonus rep: <b style="color:#34d399">+${repB}</b></div>
    <div>💵 Tổng tiền: <b style="color:var(--accent)">${G.money}đ</b></div>
  `;
  document.getElementById('day-market-change').innerHTML=getMarketSummary();
  sc.classList.remove('hidden');
  saveGame();
}

function startNextDay(){
  document.getElementById('day-complete-screen').classList.add('hidden');
  G.day++;G.hour=7;G.min=0;G.dayTick=0;G.dayEarned=0;G.dayServed=0;
  if(G.survivalMode) G.survivalDifficulty=Math.min(G.day*0.3+1,5);
  G.customers.forEach(c=>{if(c.pcId!==null){PCS[c.pcId].status='idle';PCS[c.pcId].customer=null;updatePC(c.pcId);}});
  G.customers=[];G.waitingQ=[];renderWaiting();
  G.paused=false; document.getElementById('pause-overlay').classList.add('hidden');
  startInts(); updateHUD(); updateSeasonUI();
}

// ── GAME OVER ──
function gameOver(reason){
  clearInts();G.paused=true;
  document.getElementById('go-reason').textContent=reason;
  const rcs=Object.entries(G.regularCustomers).filter(([,v])=>v>=3).map(([n,v])=>`<span>${n}(${v}lần)</span>`).join(' ');
  document.getElementById('go-regular-customers').innerHTML=rcs?`<div class="go-regular-section">👑 Khách quen: ${rcs}</div>`:'';
  document.getElementById('go-stats').innerHTML=`
    <div>💰 Tổng doanh thu: ${G.totalEarned}đ</div>
    <div>📅 Tồn tại: ${G.day} ngày</div>
    <div>👥 Tổng khách: ${G.totalServed}</div>
    <div>📊 Đánh giá TB: ${'★'.repeat(Math.round(G.averageRating))}</div>
    <div>🏆 Cấp đạt: ${G.level}</div>
    ${G.survivalMode?`<div>💀 Survival: ${G.survivalDifficulty.toFixed(1)}x khó</div>`:''}
  `;
  document.getElementById('gameover-screen').classList.remove('hidden');
  const prev=parseInt(localStorage.getItem('qntl_hs')||'0');
  if(G.totalEarned>prev){localStorage.setItem('qntl_hs',G.totalEarned);showNotif('🏆 Kỷ lục mới!','success');}
}

// ── SPEED/PAUSE ──
function setSpeed(s){
  G.speed=s; document.querySelectorAll('.sp-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('sp'+s).classList.add('active');
  clearInts(); startInts();
}
function togglePause(){G.paused?resumeGame():pauseGame();}
function pauseGame(){G.paused=true;document.getElementById('pause-overlay').classList.remove('hidden');}
function pauseGame2(){G.paused=true;} // silent pause
function resumeGame(){G.paused=false;document.getElementById('pause-overlay').classList.add('hidden');}

function startInts(){
  const ms=TICK_MS/G.speed;
  G.tickInt=setInterval(gameTick,ms);
  const spawnMs=(G.survivalMode?2500:4500)/G.speed;
  G.spawnInt=setInterval(spawnCustomer,spawnMs+Math.random()*2000/G.speed);
  G.evtInt=setInterval(()=>{
    const chance=G.survivalMode?0.5:0.25;
    if(Math.random()<chance) triggerEvent();
  },18000/G.speed);
}
function clearInts(){clearInterval(G.tickInt);clearInterval(G.spawnInt);clearInterval(G.evtInt);}

// ── PANELS ──
function openShop(){
  document.getElementById('pause-overlay').classList.add('hidden');
  document.getElementById('shop-panel').classList.remove('hidden');
  renderShop(currentTab);
}
function closeShop(){document.getElementById('shop-panel').classList.add('hidden');}
function openStaff(){document.getElementById('staff-panel').classList.remove('hidden');renderStaff();}
function closeStaff(){document.getElementById('staff-panel').classList.add('hidden');}
function openMarket(){document.getElementById('market-panel').classList.remove('hidden');renderMarketPanel();}
function closeMarket(){document.getElementById('market-panel').classList.add('hidden');}

// ── SAVE/LOAD ──
function saveGame(){
  localStorage.setItem('qntl_save',JSON.stringify({
    money:G.money,rep:G.rep,day:G.day,level:G.level,
    totalEarned:G.totalEarned,totalServed:G.totalServed,
    staff:G.staff,boughtItems:[...G.boughtItems],
    upgrades:UPGRADES,foods:FOODS,drinks:DRINKS,
    regularCustomers:G.regularCustomers,companions:G.companions,
    petOwned:G.petOwned,siTinhOwned:G.siTinhOwned,
    reviews:G.reviews.slice(-20),averageRating:G.averageRating,
    maxPCs:G.maxPCs,
    pcTiers:PCS.map(p=>({locked:p.locked,tier:p.tier})),
    survivalMode:G.survivalMode,survivalDifficulty:G.survivalDifficulty,
    currentSeason:window.CURRENT_SEASON||0,
    market:window.MARKET||null,
    branchIncome:G.branchIncome||0,
  }));
}

function loadGame(){
  const raw=localStorage.getItem('qntl_save');
  if(!raw) return false;
  try{
    const sv=JSON.parse(raw);
    Object.assign(G,{money:sv.money,rep:sv.rep,day:sv.day,level:sv.level,
      totalEarned:sv.totalEarned,totalServed:sv.totalServed,
      staff:sv.staff||[],regularCustomers:sv.regularCustomers||{},
      companions:sv.companions||[],petOwned:sv.petOwned||false,
      siTinhOwned:sv.siTinhOwned||false,reviews:sv.reviews||[],
      averageRating:sv.averageRating||5,maxPCs:sv.maxPCs||6,
      survivalMode:sv.survivalMode||false,survivalDifficulty:sv.survivalDifficulty||1,
      branchIncome:sv.branchIncome||0,
    });
    G.boughtItems=new Set(sv.boughtItems||[]);
    Object.assign(UPGRADES,sv.upgrades||{});
    Object.assign(FOODS,sv.foods||{});
    Object.assign(DRINKS,sv.drinks||{});
    if(sv.pcTiers) sv.pcTiers.forEach((t,i)=>{if(PCS[i]){PCS[i].locked=t.locked;PCS[i].tier=t.tier;}});
    PCS.forEach(p=>updatePC(p.id));
    if(sv.currentSeason!==undefined) window.CURRENT_SEASON=sv.currentSeason;
    if(sv.market) window.MARKET=sv.market;
    return true;
  }catch(e){return false;}
}

// ── GAME START ──
function startNewGame(survival=false){
  localStorage.removeItem('qntl_save');
  Object.assign(G,{money:50000,rep:100,day:1,hour:7,min:0,level:1,paused:false,speed:1,
    totalEarned:0,totalServed:0,totalRepaired:0,dayEarned:0,dayServed:0,
    activeEvent:null,staff:[],customers:[],waitingQ:[],dayTick:0,
    survivalMode:survival,survivalDifficulty:1,maxPCs:6,
    regularCustomers:{},companions:[],
    petOwned:false,siTinhOwned:false,reviews:[],averageRating:5,branchIncome:0,
    isOpen:false,
  });
  G.boughtItems=new Set();
  Object.keys(UPGRADES).forEach(k=>UPGRADES[k]=false);
  Object.keys(FOODS).forEach(k=>FOODS[k]=false);
  Object.keys(DRINKS).forEach(k=>DRINKS[k]=false);
  window.CURRENT_SEASON=0; initMarket();
  showGameScreen(); initPCs(6);
  G.customers=[];G.waitingQ=[];
  if(survival){document.getElementById('survival-badge').classList.remove('hidden');showNotif('💀 SURVIVAL MODE! Mọi thứ sẽ khó hơn mỗi ngày!','danger');}
  else document.getElementById('survival-badge').classList.add('hidden');
  updateHUD(); updateSeasonUI(); clearInts(); startInts();
  document.getElementById('gameover-screen').classList.add('hidden');
  document.getElementById('day-complete-screen').classList.add('hidden');
  renderCompanions();
}

function continueGame(){
  showGameScreen(); initPCs(20);
  if(loadGame()){PCS.forEach(p=>updatePC(p.id));}
  G.customers=[];G.waitingQ=[];G.paused=false;
  renderWaiting(); updateHUD(); updateSeasonUI(); renderCompanions();
  renderReviewFeed(); updateMarketTicker();
  if(G.petOwned) document.getElementById('pet-corner').classList.remove('hidden');
  if(G.siTinhOwned) document.getElementById('sitinhbar').classList.remove('hidden');
  if(G.survivalMode) document.getElementById('survival-badge').classList.remove('hidden');
  clearInts(); startInts();
}

function showGameScreen(){
  document.getElementById('splash-screen').classList.add('hidden');
  document.getElementById('howto-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
}

function goToMenu(){
  clearInts(); saveGame();
  ['game-screen','gameover-screen','day-complete-screen','pause-overlay','shop-panel','staff-panel','market-panel','review-panel'].forEach(id=>document.getElementById(id).classList.add('hidden'));
  document.getElementById('splash-screen').classList.remove('hidden');
  initSplash();
}

function initSplash(){
  const hs=localStorage.getItem('qntl_hs');
  const hasSave=!!localStorage.getItem('qntl_save');
  document.getElementById('btn-continue').style.display=hasSave?'inline-block':'none';
  document.getElementById('splash-highscore').textContent=hs?`🏆 Kỷ lục: ${parseInt(hs).toLocaleString()}đ`:'';
  updateSeasonSplash();
}

function hideHowTo(){
  document.getElementById('howto-screen').classList.add('hidden');
  document.getElementById('splash-screen').classList.remove('hidden');
}

function updatePetMood(){
  G.petMood=Math.max(20,G.petMood+(Math.random()>0.5?5:-3));
  const mood=G.petMood>70?'😸':G.petMood>40?'😺':'😿';
  document.getElementById('pet-mood').textContent=mood;
}

// ── INIT ──
document.addEventListener('DOMContentLoaded',()=>{
  initSplash(); initMarket();
  document.getElementById('btn-new-game').addEventListener('click',()=>startNewGame(false));
  document.getElementById('btn-continue').addEventListener('click',continueGame);
  document.getElementById('btn-survival').addEventListener('click',()=>startNewGame(true));
  document.getElementById('btn-how-to').addEventListener('click',()=>{
    document.getElementById('splash-screen').classList.add('hidden');
    document.getElementById('howto-screen').classList.remove('hidden');
  });
  document.getElementById('btn-shop').addEventListener('click',openShop);
  document.getElementById('btn-staff').addEventListener('click',openStaff);
  document.getElementById('btn-market').addEventListener('click',openMarket);
  document.getElementById('btn-pause').addEventListener('click',togglePause);
  document.getElementById('btn-next-day').addEventListener('click',startNextDay);
  // Shop tabs
  document.querySelectorAll('.shop-tab').forEach(btn=>{
    btn.addEventListener('click',()=>{
      document.querySelectorAll('.shop-tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active'); renderShop(btn.dataset.tab);
    });
  });
  // Pet click
  document.getElementById('pet-corner').addEventListener('click',()=>{
    const msgs=['😸 Mồn Lèo cọ đầu vào tay bạn!','😺 Mồn Lèo kêu gừ gừ...','🐱 Mồn Lèo nhảy lên tường!','😸 Mồn Lèo đang ngủ ngon!'];
    showNotif(msgs[Math.floor(Math.random()*msgs.length)],'pink');
    changeRep(1);
  });
  // Stubs for game-extra
  if(typeof initMarket==='undefined') window.initMarket=()=>{};
});
