/* Behind the screen — scroll story on the village map.
   Map coordinates are the 1920×1080 painting. Each scene sets the camera, the cast, overlays and photos. */
(() => {
const W = 1920, H = 1080;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const world = $('#world'), ov = $('#ov'), actorsEl = $('#actors'), body = document.body;
const NS = 'http://www.w3.org/2000/svg';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- places ---------- */
const OFFICE = [1700, 230], PLAN = [840, 230], CLINIC = [270, 300], TREE = [700, 640], HOME = [1230, 450], TENT = [250, 820], SQUARE = [1000, 900], TRUCK = [1750, 395];
const HOUSES = [ // visible homes: [id, x, y, area]
  ['h1',1505,545,'D'],['h2',1445,650,'D'],['h3',1335,765,'D'],['h4',1240,890,'D'],
  ['h5',1815,585,'D'],['h6',1765,690,'D'],['h7',1712,815,'D'],['h8',1690,925,'D'],
  ['h9',1085,320,'C'],['h10',1190,260,'C'],['h11',1370,375,'C'],['h12',1060,30,'C'],['h13',1160,15,'C'],['h14',1250,45,'C']];
const RUN_ORDER = ['h9','h10','h11','h12','h13','h14','h1','h2','h3','h5','h6','h8']; // h4 & h7 are missed
const AREAS = {
  A: {name:'West', col:'#FFD23F', pts:[[20,140],[520,150],[600,560],[470,1060],[20,1060]], lab:[260,990]},
  B: {name:'Centre', col:'#8FA0FF', pts:[[540,150],[1000,140],[1060,560],[1150,1060],[490,1060],[620,560]], lab:[930,770]},
  C: {name:'Compound & hill', col:'#FF8A80', pts:[[1010,0],[1500,0],[1560,500],[1080,560]], lab:[1290,150]},
  D: {name:'The lanes', col:'#7EE0A1', pts:[[1440,480],[1920,470],[1920,1080],[1170,1080],[1170,700]], lab:[1640,1010]}
};
const POP = {A:[211,384,1240], B:[167,304,980], C:[248,453,1460], D:[360,658,2120]};
const TOT = [986, 1799, 5800];
let tgt = 0;

/* ---------- svg helpers ---------- */
function el(tag, attrs = {}, parent = ov){ const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
function layer(id, on){ return el('g', {id, class:'L', 'data-on':on}); }
function pill(g, x, y, txt, cls = ''){ const p = el('g', {class:'pill ' + cls}, g); const w = txt.length * 15 + 28;
  el('rect', {x:x - w/2, y:y - 22, width:w, height:44, rx:22}, p); const t = el('text', {x, y:y + 8, 'text-anchor':'middle'}, p); t.textContent = txt; return p; }

/* ---------- overlays ---------- */
// x-ray dim + labels
{ const g = layer('xray', 'behind');
  el('rect', {id:'xdim', x:-200, y:-200, width:2320, height:1480}, g);
  [[PLAN[0], 150, 'Planning'], [OFFICE[0], 110, 'Monitoring & data'], [TRUCK[0] - 40, 470, 'Logistics'], [TREE[0], 520, 'People & training'],
   [CLINIC[0], 180, 'Health facilities'], [1600, 650, 'Strategy: where & when'], [TENT[0] + 20, 700, 'Stock & posts'], [SQUARE[0], 1010, 'Money & budgets']]
   .forEach(([x, y, t], i) => pill(g, x, y, t, i % 2 ? 'y' : '')); }
// outbreak
{ const g = layer('outbreak', 'trigger');
  ['', 'd2', 'd3'].forEach(c => el('circle', {class:'pulse ' + c, cx:HOME[0], cy:HOME[1], r:220}, g));
  pill(g, HOME[0], HOME[1] - 230, '14 new cases this week', 'y'); }
// macro: district circle
{ const g = layer('macroL', 'macro');
  el('ellipse', {class:'ring', cx:OFFICE[0], cy:OFFICE[1] + 20, rx:250, ry:190}, g);
  pill(g, OFFICE[0], OFFICE[1] - 190, 'District office', 'y'); }
// areas
const areaNums = {};
{ const g = layer('areas', 'micro1 micro2 micro3 lqas');
  for (const k in AREAS){ const a = AREAS[k];
    el('polygon', {class:'area', points:a.pts.map(p => p.join(',')).join(' '), fill:a.col, stroke:a.col}, g); }
  for (const k in AREAS){ const a = AREAS[k], [x, y] = a.lab, lg = el('g', {class:'area-lab'}, g);
    el('rect', {x:x - 170, y:y - 52, width:340, height:112, rx:14}, lg);
    const t1 = el('text', {x, y:y - 14, 'text-anchor':'middle'}, lg); t1.textContent = 'Area ' + k + ' · ' + a.name;
    const t2 = el('text', {class:'num', x, y:y + 38, 'text-anchor':'middle'}, lg); areaNums[k] = t2; }
}
// logistics (micro3 & run)
{ const g = layer('logi', 'micro3 setup run');
  const d = `M${TRUCK[0]},${TRUCK[1]} C1500,520 1100,420 ${PLAN[0] + 40},${PLAN[1] + 110} S420,600 ${TENT[0] + 80},${TENT[1]} M${PLAN[0] + 40},${PLAN[1] + 110} C600,300 450,330 ${CLINIC[0] + 90},${CLINIC[1] + 120}`;
  el('path', {class:'route', d}, g);
  const dot = el('circle', {class:'dot', r:13}, g);
  if (!still){ const m = el('animateMotion', {dur:'7s', repeatCount:'indefinite', path:`M${TRUCK[0]},${TRUCK[1]} C1500,520 1100,420 ${PLAN[0] + 40},${PLAN[1] + 110} S420,600 ${TENT[0] + 80},${TENT[1]}`}, dot); }
  const lab = layer('logiLab', 'micro3');
  [[PLAN[0], PLAN[1] - 110, 'Storage'], [TENT[0], TENT[1] - 150, 'Fixed post'], [CLINIC[0], CLINIC[1] - 150, 'Adverse-event facility'], [TRUCK[0], TRUCK[1] - 80, 'Vehicle']]
    .forEach(([x, y, t]) => pill(lab, x, y, t)); }
// console (setup)
{ const g = layer('setupL', 'setup'); pill(g, PLAN[0], PLAN[1] - 120, 'Campaign created ✓', 'y'); }
// training

// household pins
const pins = {};
{ const g = layer('pins', 'live anchor run dusk lqas mopup end');
  HOUSES.forEach(([id, x, y]) => { const p = el('g', {class:'pin', transform:`translate(${x},${y - 40})`}, g);
    el('path', {d:'M0,0 C-22,-24 -22,-56 0,-56 C22,-56 22,-24 0,0Z'}, p); el('circle', {cx:0, cy:-36, r:8}, p); pins[id] = p; }); }
// sync arcs (run)
{ const g = layer('sync', 'run');
  ['h2','h6','h10','h12','h3'].forEach(id => { const [, x, y] = HOUSES.find(h => h[0] === id);
    el('path', {class:'arc', d:`M${x},${y - 100} Q${(x + OFFICE[0]) / 2},${Math.min(y, OFFICE[1]) - 220} ${OFFICE[0]},${OFFICE[1] - 60}`}, g); });
  pill(g, OFFICE[0], OFFICE[1] - 120, 'Syncing…', 'y'); }
// anchor badge
{ const g = layer('anchorL', 'anchor');
  el('circle', {class:'ring', cx:1085, cy:300, r:110}, g); pill(g, 1085, 150, 'Household 77 · found', 'y'); }
// dusk meeting
{ const g = layer('duskL', 'dusk'); pill(g, TREE[0], 430, 'End-of-day review', 'y'); }
// report
{ const g = layer('reportL', 'report');
  [['Ministry', 1450, 560], ['Partners', 1610, 660], ['Finance', 1780, 620], ['District team', 1800, 500]].forEach(([t, x, y], i) => {
    el('path', {class:'arc', d:`M${OFFICE[0]},${OFFICE[1] + 80} Q${(x + OFFICE[0]) / 2},${y - 40} ${x},${y - 20}`}, g); pill(g, x, y, t, i % 2 ? '' : 'y'); }); }
// LQAS marks
const marks = {};
{ const g = layer('surveyL', 'lqas mopup');
  const S = [['h2', true], ['h4', false], ['h7', false], ['h9', true], ['h11', true], ['h13', true]];
  S.forEach(([id, ok]) => { const [, x, y] = HOUSES.find(h => h[0] === id), m = el('g', {class:'mark', transform:`translate(${x + 44},${y - 120})`}, g);
    el('circle', {r:26, fill: ok ? '#2E9E5B' : '#E5484D'}, m); const t = el('text', {y:12, 'text-anchor':'middle'}, m); t.textContent = ok ? '✓' : '✗'; marks[id] = m; }); }
// mop-up
{ const g = layer('mopL', 'mopup'); pill(g, 1480, 1030, 'Mop-up: Lot D', 'y'); }

// ---- part two: use-case traces ----
{ const g = layer('uc1L', 'uc1'); pill(g, 1690, 120, 'Polio drive · 12–16 May', ''); pill(g, 1690, 175, 'Net campaign · 14–20 May', ''); pill(g, 1690, 480, 'Same week, same staff', 'y'); }
{ const g = layer('uc2L', 'uc2');
  ['', 'd2', 'd3'].forEach(c => el('circle', {class:'pulse ' + c, cx:1160, cy:55, r:190}, g));
  pill(g, 1160, 250, 'Not on the map', 'y'); }
{ const g = layer('uc3L', 'uc3'); pill(g, 1240, 300, 'Two records. Same child, or twins?', 'y'); }
{ const g = layer('uc4L', 'uc4');
  el('path', {d:'M1560,520 L1470,640 L1360,760 L1260,890', fill:'none', stroke:'#E5484D', 'stroke-width':10, 'stroke-dasharray':'18 12', 'stroke-linecap':'round'}, g);
  pill(g, 1400, 610, 'Skipped lane', 'y'); }
{ const g = layer('uc5L', 'uc5');
  [['Request sent', 1540, 470], ['In the queue', 1560, 560], ['Script in a notebook', 1700, 650], ['Report… day 3', 1760, 540]].forEach(([t, x, y], i) => pill(g, x, y, t, i === 3 ? 'y' : ''));
  el('path', {class:'arc', d:'M1600,380 Q1460,420 1480,450'}, g); }
{ const g = layer('uc6L', 'uc6');
  [['Tiles', 430, 470], ['Tables', 620, 470], ['Map', 810, 470]].forEach(([t, x, y]) => pill(g, x, y, t, ''));
  pill(g, 620, 395, 'Nothing written down', 'y'); }

{ const g = layer('uc7L', 'uc7'); pill(g, 1230, 330, 'One home, three separate visits', 'y'); }
{ const g = layer('uc8L', 'uc8');
  [['Flutter', 1560, 120], ['React 17', 1700, 120], ['React 19', 1840, 120]].forEach(([t, x, y]) => pill(g, x, y, t, ''));
  pill(g, 1690, 480, 'One fix, built three times', 'y'); }
{ const g = layer('uc9L', 'uc9');
  pill(g, 840, 95, 'Programme SOP', ''); pill(g, 840, 150, 'Retyped into the HCM Console', ''); pill(g, 840, 450, 'Checked by hand, if at all', 'y'); }

function setArea(){ for (const k in POP) areaNums[k].textContent = POP[k][tgt].toLocaleString() + ' to reach';
  $('#denNum').textContent = TOT[tgt].toLocaleString(); $('#covD').textContent = TOT[tgt].toLocaleString(); }
setArea();
$$('#target button').forEach(b => b.onclick = () => { tgt = +b.dataset.t; $$('#target button').forEach(x => x.classList.toggle('on', x === b)); setArea(); });

/* ---------- cast ---------- */
const SPR = {mom:'baby', twins:'twins', nurse:'nurse', officer:'officer', planner:'laptop', sup:'sup', cdd:'cdd', cdd2:'cdd', cdd3:'cdd', cdd4:'cdd', elder:'elder', basket:'basket', bowl:'bowl'};
const A = {};
for (const id in SPR){ const d = document.createElement('div'); d.className = 'actor jump';
  d.innerHTML = `<div class="body"><img src="img/cast/${SPR[id]}.png" alt=""></div><div class="say"></div><div class="lab"></div>`;
  actorsEl.appendChild(d); A[id] = {el:d, x:null, y:null, on:false}; }
function place(id, x, y, o = {}){
  const a = A[id], d = a.el, wasOn = a.on && a.x != null;
  d.classList.toggle('jump', !wasOn);
  const moved = wasOn && (Math.abs(a.x - x) > 4 || Math.abs(a.y - y) > 4);
  const face = o.f != null ? o.f : (moved ? Math.sign(x - a.x) : (a.face || 1));
  a.face = face; d.classList.toggle('flip', face < 0);
  d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.zIndex = Math.round(y);
  d.querySelector('.lab').textContent = o.l || ''; d.querySelector('.lab').className = 'lab' + (o.lc ? ' cream' : '');
  const say = d.querySelector('.say'); if ((o.s || '') !== say.textContent){ say.textContent = o.s || ''; say.style.animation = 'none'; void say.offsetWidth; say.style.animation = ''; }
  if (moved){ d.classList.add('walk'); clearTimeout(a.t); a.t = setTimeout(() => d.classList.remove('walk'), 1500); }
  a.x = x; a.y = y; a.on = true; d.classList.add('on');
}
function hide(id){ const a = A[id]; a.on = false; a.el.classList.remove('on', 'walk'); }

/* ---------- photos ---------- */
const P = f => 'img/photos/' + f;
const WALL = ['hcm-child.jpg','hcm-polio.jpg','hcm-net.jpg','post2.jpg','hcm-vaccinator.jpg','door2.jpg','hcm-smc-kids.jpg','hcm-caregiver.jpg','hcm-register.jpg','post3.jpg','dist1.jpg','door3.jpg'];
$('#wall').innerHTML = WALL.map((f, i) => `<div style="background-image:url(${P(f)});animation-delay:-${i * 1.7}s"></div>`).join('');

/* ---------- scenes ---------- */
const S = {
  open:   {cam:[960,540,1]},
  front1: {cam:[1000,860,2.3], ph:[['post2.jpg','A vaccination post, set up for the day']],
           cast:{officer:[1000,905,{s:'Vaccination drive\nthis week!', l:'MOBILISER'}], mom:[1095,935,{f:-1}], elder:[915,925], twins:[1160,890,{f:-1}], basket:[850,965]}},
  front2: {cam:[640,600,1.45], cast:{officer:[1000,905], mom:[480,480,{l:'MOTHER', lc:1}], elder:[915,925], twins:[1160,890,{f:-1}], basket:[850,965]}},
  front3: {cam:[330,390,2.5], ph:[['hcm-polio.jpg','Polio drops, door to door'],['hcm-vaccinator.jpg','A vaccinator at work']],
           cast:{nurse:[300,440,{l:'NURSE', lc:1}], mom:[385,455,{f:-1,l:'MOTHER', lc:1}]}},
  front4: {cam:[330,390,2.5], ph:[['hcm-child.jpg','One child, one record']],
           cast:{nurse:[300,440,{s:'All done!'}], mom:[385,455,{f:-1}]}},
  behind: {cam:[960,540,1], dim:1,
           cast:{nurse:[300,440], planner:[810,310], officer:[1660,345], sup:[700,800], cdd:[1560,640], mom:[385,455,{f:-1}], elder:[915,925], twins:[1160,890,{f:-1}], basket:[1600,990]}},
  trigger:{cam:[1230,420,1.9], stage:'trigger',
           cast:{mom:[1190,530], twins:[1265,505,{f:-1, s:'Malaria…'}], elder:[1330,545,{f:-1}], nurse:[1080,560,{l:'HEALTH WORKER'}]}},
  macro:  {cam:[1690,270,2.1], stage:'macro', ph:[['plan1.jpg','Planning workshop'],['plan4.jpg','Agreeing the scope']],
           cast:{officer:[1630,360,{l:'PROGRAM MANAGER'}], planner:[1740,370,{f:-1, l:'PLANNER'}]}},
  micro1: {cam:[960,540,1], stage:'micro', me:1, ph:[['hall1.jpg','Microplanning, district by district']],
           cast:{planner:[800,320,{l:'MICROPLANNER'}]}},
  micro2: {cam:[960,540,1], stage:'micro', me:1,
           cast:{cdd:[300,700,{l:'TEAM 1'}], cdd2:[860,1000,{l:'TEAM 2'}], cdd3:[1300,480,{l:'TEAM 3'}], cdd4:[1580,860,{l:'TEAM 4'}], sup:[1010,620,{l:'SUPERVISOR', lc:1}], planner:[800,320]}},
  micro3: {cam:[960,540,1.02], stage:'micro', me:1, ph:[['wh1.jpg','Stock in the warehouse'],['truck3.jpg','Vehicles for the campaign']],
           cast:{nurse:[300,440], cdd:[360,880,{f:-1}], planner:[800,320]}},
  me:     {cam:[1690,270,2.1], stage:'micro', me:1, ph:[['dash-llin.jpg','Dashboards set up before day one'],['hcm-analysts.jpg','The data team']],
           cast:{officer:[1630,360,{l:'M&E OFFICER'}], planner:[1740,370,{f:-1}]}},
  setup:  {cam:[840,280,2.2], stage:'setup', me:1, ph:[['dash-microplan.jpg','The microplan, loaded in the HCM Console']],
           cast:{planner:[800,330,{l:'CAMPAIGN MANAGER'}], officer:[900,340,{f:-1}]}},
  train:  {cam:[620,680,1.9], stage:'train', me:1, ph:[['class4.jpg','Volunteer training'],['ptrain1.jpg','First steps on the phone']],
           cast:{sup:[590,800,{l:'TRAINER', lc:1, s:'Tap here to\nregister'}], cdd:[720,805,{f:-1}], cdd2:[800,770,{f:-1}], basket:[770,880,{f:-1}], bowl:[650,880], cdd3:[860,850,{f:-1}]}},
  live:   {cam:[1170,420,2.3], stage:'live', me:1, ph:[['door1.jpg','At the door'],['hcm-register.jpg','Registering the household']],
           cast:{cdd:[1150,560,{l:'DISTRIBUTOR'}], mom:[1240,540,{f:-1}], twins:[1295,520,{f:-1}], elder:[1340,550,{f:-1}]}},
  anchor: {cam:[1160,380,2.1], stage:'live', me:1,
           cast:{cdd:[1150,560], mom:[1240,540,{f:-1}], twins:[1295,520,{f:-1}], elder:[1340,550,{f:-1}]}},
  run:    {cam:[1380,520,1.3], stage:'run', me:1, ph:[['cont1.jpg','Stock arriving'],['door3.jpg','Delivery, recorded on the spot']],
           cast:{cdd:[1420,700,{l:'TEAM 4'}], cdd2:[1120,110,{l:'TEAM 3'}], sup:[1560,560,{l:'SUPERVISOR', lc:1}], cdd3:[1700,880]}},
  dusk:   {cam:[620,680,1.9], stage:'run', me:1, dusk:1, ph:[['super1.jpg','Supervisor check-in']],
           cast:{sup:[600,800,{l:'SUPERVISOR', lc:1, s:'Lanes first\ntomorrow.'}], cdd:[720,805,{f:-1}], cdd2:[800,770,{f:-1}], cdd3:[770,880,{f:-1}], cdd4:[650,880]}},
  report: {cam:[1640,420,1.55], stage:'report', me:1, ph:[['hcm-analysts.jpg','Turning data into reports'],['dash-llin.jpg','Stock and coverage, end to end']],
           cast:{officer:[1630,360,{l:'M&E OFFICER'}], planner:[1740,370,{f:-1}]}},
  lqas:   {cam:[1360,480,1.3], stage:'lqas', me:1,
           cast:{officer:[1500,700,{l:'SURVEYOR'}], elder:[1560,690,{f:-1}]}},
  mopup:  {cam:[1500,760,1.75], stage:'lqas', me:1, ph:[['carry1.jpg','Going back for the ones we missed']],
           cast:{cdd:[1290,900,{l:'MOP-UP', f:-1}], cdd2:[1660,850,{l:'MOP-UP'}], elder:[1560,690,{f:-1}]}},
  end:    {cam:[1000,760,1.25],
           cast:{officer:[860,900], mom:[1110,930,{f:-1}], twins:[1180,900,{f:-1}], nurse:[930,950], cdd:[1040,880], cdd2:[1250,960,{f:-1}], sup:[800,960], elder:[980,990], basket:[1320,920,{f:-1}], bowl:[720,910], planner:[1150,1000,{f:-1}]}},
  eco:    {cam:[960,540,1], p2:1, nostage:1},
  where:  {cam:[960,540,1], p2:1, nostage:1},
  uc1:    {cam:[1690,300,1.6], p2:1, cast:{officer:[1600,360,{l:'POLIO PROGRAM'}], planner:[1700,380,{l:'FUNDER'}], sup:[1790,360,{f:-1, l:'NET PARTNER'}]}},
  uc2:    {cam:[1160,230,1.5], p2:1, cast:{planner:[860,330,{l:'CORE TEAM'}]}},
  uc3:    {cam:[1240,430,1.9], p2:1, cast:{cdd:[1150,560,{l:'DISTRIBUTOR'}], twins:[1295,520,{f:-1}], mom:[1240,540,{f:-1}]}},
  uc4:    {cam:[1520,740,1.45], p2:1, cast:{sup:[1600,1000,{l:'SUPERVISOR', lc:1, s:'Nobody saw\nthis lane'}], cdd:[1840,760,{f:-1}]}},
  uc5:    {cam:[1660,420,1.55], p2:1, cast:{officer:[1630,360,{l:'DATA OFFICER', s:'Just need it\nby village…'}], planner:[1740,370,{f:-1}]}},
  uc6:    {cam:[620,640,1.7], p2:1, dusk:1, cast:{sup:[600,800,{l:'SUPERVISOR', lc:1, s:'So what do we\ndo tomorrow?'}], cdd:[720,805,{f:-1}], cdd2:[800,770,{f:-1}], cdd3:[770,880,{f:-1}], cdd4:[650,880]}},
  uc7:    {cam:[1230,450,1.9], p2:1, cast:{cdd:[1130,540,{l:'POLIO TEAM'}], cdd2:[1235,575,{l:'SMC TEAM'}], cdd3:[1335,540,{f:-1, l:'NET TEAM'}], mom:[1230,470]}},
  uc8:    {cam:[1690,300,1.6], p2:1, cast:{officer:[1640,360,{l:'ADMIN · WEB'}], cdd:[1800,390,{f:-1, l:'FIELD · ANDROID'}]}},
  uc9:    {cam:[840,300,1.7], p2:1, cast:{planner:[800,320,{l:'IMPLEMENTER'}]}},
  north:  {cam:[960,540,1], p2:1, nostage:1}
};

/* ---------- rail ---------- */
const STAGES = [['trigger','Trigger'],['macro','Macro plan'],['micro','Micro plan'],['setup','Setup'],['train','Training'],['live','Go live'],['run','Run & monitor'],['report','Report'],['lqas','LQAS & mop-up']];
const FIRST = {trigger:'trigger', macro:'macro', micro:'micro1', setup:'setup', train:'train', live:'live', run:'run', report:'report', lqas:'lqas'};
$('#rail').innerHTML = STAGES.map(([k, t], i) => `<button class="st ${i >= 2 ? 'mi' : ''}" data-k="${k}">${t}<span class="me"></span></button>`).join('');
$$('.st').forEach(b => b.onclick = () => go(FIRST[b.dataset.k]));

/* ---------- camera ---------- */
let cur = null;
function frame(){
  const sc = S[cur] || S.open, [x, y, z] = sc.cam, mob = innerWidth < 820;
  if (sc.p2){ const st = $('#stage'), w = st.clientWidth, h = st.clientHeight, s = Math.max(w / W, h / H) * Math.max(1, z * .7) * (mob ? 1.8 : 1);
    let tx = w / 2 - x * s, ty = h / 2 - y * s; tx = Math.min(0, Math.max(w - W * s, tx)); ty = Math.min(0, Math.max(h - H * s, ty));
    world.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; world.style.setProperty('--k', Math.min(2.6, Math.max(1, .95 / s)).toFixed(2)); world.style.setProperty('--inv', ((mob ? .5 : .75) / s).toFixed(2)); return; }
  const vw = innerWidth, vh = innerHeight;
  const cover = Math.max(vw / W, vh / H), contain = Math.min(vw / W, vh / H);
  const wide = z <= 1.05;
  const s = mob ? (wide ? (vw / W) * z * 1.7 : Math.max((vw / W) * z * 2.1, vh / H)) : (wide ? contain : Math.max(contain, cover * .8)) * z;
  const fx = mob || wide ? .5 : .56, fy = mob ? .36 : .52;
  let tx = fx * vw - x * s, ty = fy * vh - y * s;
  const fit = (t, v, m) => m <= v ? (v - m) / 2 : Math.min(0, Math.max(v - m, t));
  tx = fit(tx, vw, W * s); ty = fit(ty, vh, H * s);
  world.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
  world.style.setProperty('--k', Math.min(2.6, Math.max(1, .95 / s)).toFixed(2));
}
addEventListener('resize', frame);

/* ---------- photo overlays ---------- */
let phKey = '';
function photos(list = []){
  const key = list.map(p => p[0]).join(); if (key === phKey) return; phKey = key;
  const box = $('#photos');
  [...box.children].forEach(c => { c.classList.add('out'); c.classList.remove('in'); setTimeout(() => c.remove(), 700); });
  list.forEach(([f, cap], i) => { const fig = document.createElement('figure'); fig.className = 'pol p' + i;
    fig.innerHTML = `<img src="${P(f)}" alt="${cap}"><figcaption>${cap}</figcaption>`; box.appendChild(fig);
    setTimeout(() => fig.classList.add('in'), 500 + i * 350); });
}

/* ---------- pins ---------- */
function pinState(id, st){ const p = pins[id]; const was = p.getAttribute('class'); const now = 'pin' + (st ? ' ' + st : '');
  if (was.replace(' pop', '') !== now){ p.setAttribute('class', now + (st === 'done' || st === 'reg' ? ' pop' : '')); } }
function pinsFor(id, p = 1){
  HOUSES.forEach(([h]) => pinState(h, ''));
  if (id === 'live'){ const st = PH.step; if (st >= 1) pinState('h9', st >= 3 ? 'done' : 'reg'); }
  if (id === 'anchor'){ pinState('h9', 'done'); }
  if (id === 'uc2'){ HOUSES.forEach(([h]) => { if (!['h12','h13','h14'].includes(h)) pinState(h, 'reg'); }); }
  if (id === 'uc3'){ pinState('h9', 'reg'); }
  if (id === 'uc4'){ ['h5','h6','h7','h8'].forEach(h => pinState(h, 'done')); }
  if (id === 'run' || id === 'dusk' || id === 'lqas' || id === 'mopup' || id === 'end'){
    const n = id === 'run' ? Math.round(p * RUN_ORDER.length) : RUN_ORDER.length;
    HOUSES.forEach(([h]) => pinState(h, 'todo'));
    RUN_ORDER.forEach((h, i) => { if (i < n) pinState(h, 'done'); });
    if (id === 'lqas' || id === 'dusk'){ pinState('h4', 'todo'); pinState('h7', 'todo'); }
    if (id === 'lqas' && lqDone){ pinState('h4', 'miss'); pinState('h7', 'miss'); }
    if (id === 'mopup'){ pinState('h4', 'miss'); pinState('h7', 'miss'); clearTimeout(mopT); mopT = setTimeout(() => { if (cur === 'mopup'){ pinState('h4', 'done'); pinState('h7', 'done'); $('#mopPct').textContent = '98%'; } }, 2200); }
    if (id === 'end'){ pinState('h4', 'done'); pinState('h7', 'done'); }
  }
}
let mopT, lqDone = false;

/* ---------- run progress ---------- */
function runProgress(){
  const sec = $('section[data-id="run"]'), r = sec.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight * .5 - r.top) / (r.height - innerHeight * .6)));
  const pct = Math.round(p * 91), den = TOT[tgt];
  $('#covPct').textContent = pct + '%'; $('#covN').textContent = Math.round(den * pct / 100).toLocaleString();
  $('#thInv').style.width = (100 - p * 86) + '%'; $('#thInvT').textContent = Math.round(100 - p * 86) + '% in stock';
  $('#thLog').style.width = p * 100 + '%'; $('#thLogT').textContent = Math.round(p * 18) + ' trips';
  $('#thCov').style.width = pct + '%'; $('#thCovT').textContent = pct + '% covered';
  $('#thTeam').style.width = '100%';
  // move team 4 down the lane
  const lane = [[1520,600],[1440,705],[1330,820],[1250,950]], k = p * (lane.length - 1), i = Math.min(lane.length - 2, Math.floor(k)), f = k - i;
  const x = lane[i][0] + (lane[i + 1][0] - lane[i][0]) * f, y = lane[i][1] + (lane[i + 1][1] - lane[i][1]) * f;
  const a = A.cdd; a.el.classList.add('jump'); a.el.style.left = (x - 70) + 'px'; a.el.style.top = (y + 40) + 'px'; a.x = x - 70; a.y = y + 40; a.el.style.zIndex = Math.round(y);
  a.el.classList.add('walk'); clearTimeout(a.t); a.t = setTimeout(() => a.el.classList.remove('walk'), 300);
  pinsFor('run', p);
}

/* ---------- phone (go live) ---------- */
const PH = {step:0};
const STEPS = [
  {t:'Find household', b:`<div class="row"><span>Search nearby</span><b>No match</b></div><div class="row"><span>Location</span><b>Kalo compound</b></div>`, btn:'Register household'},
  {t:'Household 77', b:`<div class="row"><span>Head</span><b>Amina K.</b></div><div class="row"><span>GPS</span><b class="ok">Captured ✓</b></div>`, btn:'Add members'},
  {t:'Members (4)', b:`<div class="row"><span>Amina, 34</span><span>Yusuf, 61</span></div><div class="row"><span>Zara, 1</span><span>Musa, 3</span></div><div class="row"><span>Eligible</span><b>2 children</b></div>`, btn:'Record delivery'},
  {t:'Delivered', b:`<div class="row"><span>Zara</span><b class="ok">Dose given ✓</b></div><div class="row"><span>Musa</span><b class="ok">Dose given ✓</b></div>`, btn:'Sync'},
  {t:'Synced ✓', b:`<div class="row"><span>Counted against</span><b>the denominator</b></div><div class="row"><span>Visible on</span><b>dashboards</b></div>`, btn:'Next household ↺'}
];
function drawPhone(){ const s = STEPS[PH.step];
  $('#phone').innerHTML = `<div class="ph-head"><span>HCM app</span><span>${PH.step === 4 ? 'online' : 'offline ok'}</span></div><div class="ph-steps">${STEPS.map((_, i) => `<i class="${i <= PH.step ? 'on' : ''}"></i>`).join('')}</div><div class="ph-title">${s.t}</div><div class="ph-body">${s.b}</div><button class="btn ${PH.step === 4 ? 'y' : ''}" id="phBtn">${s.btn}</button>`;
  $('#phBtn').onclick = () => { PH.step = (PH.step + 1) % STEPS.length; drawPhone(); if (cur === 'live') pinsFor('live'); }; }
drawPhone();

/* ---------- training tabs ---------- */
const TRAIN = [['Using a smartphone','Using the app','What to do in the field','Recording a delivery','Syncing data'],
               ['Filling checklists','Taking attendance','Closing the day','Following up data quality'],
               ['Configuring the campaign','Reading dashboards','Managing teams & stock']];
function drawTabs(k){ $$('#tabs button').forEach(b => b.classList.toggle('on', +b.dataset.k === k)); $('#tabbody').innerHTML = TRAIN[k].map(t => `<span>${t}</span>`).join(''); }
$$('#tabs button').forEach(b => b.onclick = () => drawTabs(+b.dataset.k)); drawTabs(0);

/* ---------- LQAS ---------- */
function showMarks(on){ Object.values(marks).forEach(m => m.classList.toggle('on', on)); }
$('#survey').onclick = () => { lqDone = true; $('#lots').hidden = false; $('#survey').textContent = 'Lot D fails → send mop-up ↓'; $('#survey').classList.add('y');
  Object.values(marks).forEach((m, i) => setTimeout(() => m.classList.add('on'), i * 250)); pinsFor('lqas'); };

/* ---------- scene switch ---------- */
function setScene(id){
  if (id === cur) return; cur = id; const sc = S[id];
  body.className = body.className.replace(/\bs-\S+/g, '').trim();
  body.classList.add('s-' + id); if (/^front/.test(id)) body.classList.add('s-front');
  body.classList.toggle('dusk', !!sc.dusk); body.classList.toggle('mev', !!sc.me);
  const wasP2 = body.classList.contains('p2');
  body.classList.toggle('p2', !!sc.p2); body.classList.toggle('nostage', !!sc.nostage);
  if (wasP2 !== !!sc.p2) setTimeout(frame, 950);
  $$('.ucbar').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  $$('#ov .L').forEach(g => g.classList.toggle('on', g.dataset.on.split(' ').includes(id)));
  for (const a in A) if (!(sc.cast && sc.cast[a])) hide(a);
  if (sc.cast) for (const a in sc.cast){ const [x, y, o] = sc.cast[a]; place(a, x, y, o || {}); }
  const si = STAGES.findIndex(s => s[0] === sc.stage);
  $$('.st').forEach((b, i) => { b.classList.toggle('now', i === si); b.classList.toggle('done', si > -1 && i < si); });
  photos(sc.ph);
  showMarks(id === 'mopup' || (id === 'lqas' && lqDone));
  pinsFor(id);
  if (id === 'run') runProgress();
  $$('section').forEach(s => s.classList.toggle('act', s.dataset.id === id));
  frame();
}


/* ---------- part two: use cases ---------- */
const UC = [
 {n:'01', t:'Shared Campaign Calendars', st:[1,4], who:'Partners, funders and programs', img:'uc01-persona.jpg', moment:'uc01-moment.jpg',
  line:'No one sees every campaign, so they clash and miss chances to combine.',
  ctx:'Ministries, donors and NGOs plan campaigns in separate tools, spreadsheets and emails. Two can land on the same district in the same week, and both pull the same health staff.',
  mt:'Two campaigns, one district, one week', md:'Both need the clinic staff, so routine care stops.',
  q:'Needs one view of every campaign planned across programs and partners, with clashes flagged in time to combine or move them.', qa:'Partners, funders and program managers',
  facts:[['9','campaigns in one year in a single region (Cameroon’s Far North)'],['−70%','antenatal care in the busiest campaign periods (about)'],['97%','coverage when Tanzania combined campaigns, by luck']],
  hmw:'give every implementer one view of what’s planned, so campaigns stop colliding and start combining?'},
 {n:'02', t:'Smart Microplanning', st:[2,3], who:'Core planning team', img:'uc02-persona.jpg', moment:'uc02-moment.jpg',
  line:'Denominators built by hand, and people left off the map.',
  ctx:'Microplans arrive as P3B templates, Excel or CSV and are cleaned and reconciled by hand, often over 3–4 weeks. Population sources rarely agree.',
  mt:'The settlement that isn’t on the map', md:'No dataset agrees it’s there, so it gets no denominator, no team and no doses.',
  q:'Every campaign we start again in Excel. Three to four weeks of formulas, and we still can’t tell who we’ve left off the map.', qa:'Core planning team',
  facts:[['+38%','more settlements found when Kano recounted households'],['6.1M → 2.8M','target children after the same recount'],['3 of 31','Zambian district-years claiming 85%+ coverage truly reached it']],
  hmw:'turn the files teams already have into a microplan they can trust, and show who it misses before the field does?'},
 {n:'03', t:'Fewer Duplicate Records', st:[4,5], who:'Mohamed, Community Drug Distributor', img:'uc03-persona.jpg', moment:'uc03-moment.jpg',
  line:'The same person registered twice, so denominators and coverage lie.',
  ctx:'The distributor gives the dose correctly, but finding the family in the app takes longer than registering them again. One person becomes two records: a missed dose and a new registration.',
  mt:'Twins, not a duplicate', md:'Same home, same age, similar names. Merge them and a real child disappears from the record.',
  q:'I gave the dose. Finding the family in the app took longer than registering them again, so I registered them again.', qa:'Mohamed, Community Drug Distributor',
  facts:[['Pattern','not a person: duplicates are spread across the area, not a few workers'],['Cycles','worst in multi-dose campaigns, as people are re-registered each round'],['Twins','are not duplicates: merging would delete a real child']],
  hmw:'make finding an existing person faster than creating a new one, and catch the repeats that still slip through?'},
 {n:'04', t:'User Activity & Anomaly Flagging', st:[4,4], who:'Joseph, Field Supervisor', img:'uc04-persona.jpg', moment:'uc04-moment.jpg',
  line:'Odd deliveries, wrong places and skipped areas found too late.',
  ctx:'Delivery data, GPS pings, sync records and beneficiary records all exist in HCM, but supervisors see them as separate reports, after the fact.',
  mt:'The skipped lane', md:'Houses marked on one side, none on the other, and no one knows until the campaign is over.',
  q:'My teams are spread across villages I can’t all see. By the time a report shows a skipped lane, they’ve moved on.', qa:'Joseph, Field Supervisor',
  facts:[['Same spot','many deliveries logged at the same coordinates'],['Off-area','deliveries outside the assigned boundary'],['Unsynced','devices that haven’t sent data in days']],
  hmw:'show supervisors what’s unusual in the field while there’s still time to send a team back?', note:'A flag is a signal for review, not proof of wrongdoing.'},
 {n:'05', t:'Agentic Reporting Layer', st:[4,5], who:'Daniel, District Data Officer', img:'uc05-persona.jpg', moment:'uc05-moment.jpg',
  line:'Every report waits for a script, a preset or a technical team.',
  ctx:'Reports drive daily decisions, passing from field supervisors to district, state and national teams and partners. Anything outside the standard reports is written as Python in a notebook, one request at a time.',
  mt:'The report chain', md:'Requests go up, scripts run, reports come back down: too slow for a live campaign.',
  q:'Every new question means a request to the technical team and a wait. By the time the report comes, the decision’s been made.', qa:'Daniel, District Data Officer',
  facts:[['Slow','anything non-standard waits in a queue'],['Narrow','reporting depends on a few skilled people'],['Unused','much of the data is never looked at']],
  hmw:'help anyone in the campaign get the report they need just by asking for it?'},
 {n:'06', t:'Supervisor Next Best Actions', st:[4,4], who:'Kadiatu, Community Health Supervisor', img:'uc06-persona.jpg', moment:'uc06-moment.jpg',
  line:'Supervisors turn dashboards into tomorrow’s moves by hand.',
  ctx:'Every campaign day ends with a meeting. The dashboard shows indicators; the supervisor turns tiles, tables and a map into tomorrow’s plan. Stock moves as a separate stream.',
  mt:'The end-of-day meeting', md:'What’s agreed tonight leaves no trace, so tomorrow no one knows what each area was told.',
  q:'At the end of the day I have a dashboard, a map and tired teams. I have to turn that into tomorrow’s plan before anyone goes home.', qa:'Kadiatu, Community Health Supervisor',
  facts:[['No trace','decisions from the meeting aren’t recorded'],['By login','actions follow a login, not a place'],['Split','stock data arrives separately from coverage']],
  hmw:'help supervisors walk into the end-of-day meeting with a ranked list of what to do tomorrow, and why?'},
 {n:'07', t:'Integrated Health Campaigns', st:[2,4], draft:1, moment:null,
  line:'Several programmes, the same households, the same teams, and no combined view.',
  ctx:'Programmes deliver to the same households through the same field teams, but each has its own eligibility, supply chain and boundary hierarchy. HCM sets each up as its own project, and nothing combines them. Planning together happens in a room, and every change sends everyone back to it.',
  mt:'Fifteen households, different mixes', md:'One needs polio, one SMC, one a bed net; another SMC and a net. The unit of work is the household and what it needs, not the campaign.',
  facts:[['97% / 93%','coverage when Tanzania combined three campaigns, because they happened to coincide'],['9','campaigns in one year in Cameroon’s Far North; antenatal care fell about 70%'],['Hard to undo','merging campaigns into one project loses each one’s own coverage reporting']],
  users:[['Field teams','one visit flow for every campaign in their area, eligibility checked for them'],['Supervisors','all their campaigns in one view, on the map, in delivery and on dashboards'],['Campaign managers','a way to say at setup which campaigns run together, and where'],['Programme managers','coverage per campaign and combined, at any boundary level'],['Donors and owners','their campaign’s own results, kept separate even when delivery is combined']],
  hyp:'Integration works better as a delivery system than as a joint campaign. Each programme stays its own project and posts requests; the system turns them into household tasks, matched to people with the skills, transport and supplies to deliver them.',
  build:['A layer over separate campaigns: each keeps its own project and ID','Integration set at setup, by place','A combined view on every screen','Combined delivery, separate records','Coverage per campaign and combined, at any level'],
  goal:'Polio, SMC and bed nets post requests for the same 15 households. The system assigns tasks to three workers over three days by what each can do and carry; a vaccine task goes only to someone with cold chain. Each worker sees one task list, and each delivery is saved against its own programme.',
  hmw:'let separate programmes deliver as one, household by household, while each keeps its own eligibility, supplies and results?'},
 {n:'08', t:'One Framework, One HCM App', st:[1,5], draft:1, moment:null,
  line:'Three UI stacks and three copies of one design system, so every feature and fix is built more than once.',
  ctx:'Field workers use a Flutter app. Campaign managers, administrators and supervisors use a React web console that sits in two trees, React 17 and React 19. Each stack has its own design system, routing, data handling and build.',
  mt:'The field app, drawn twice', md:'The console previews field screens in React; the field app draws the same configuration in Flutter. A new field type has to be built for both.',
  facts:[['3','UI stacks in two languages'],['6 + 5','app shells and build variants, each upgraded separately'],['3','versions of the DIGIT UI design system']],
  users:[['Engineering teams','one language, one design system and one set of libraries to upgrade; a fix lands once'],['Country teams and partners','one app to deploy, theme and localise, instead of many shells and a separate APK']],
  hyp:'One framework can serve every HCM user, from a field worker offline on a low-end Android phone to an administrator on a laptop. With one design system and one configuration renderer, a feature is built once and works everywhere.',
  build:['Choose one framework, on evidence','One design system, themed once','One role-based app for field, supervisor and admin','One renderer for configuration, so the preview is the real screen','A migration path, one module at a time'],
  goal:'One codebase builds an Android app and a web app. A field worker registers a household offline on a low-end phone and syncs; a campaign manager edits that same flow in the console, and the preview is the real screen.',
  hmw:'build each HCM feature once, so it reaches every user on every device?'},
 {n:'09', t:'Programme SOP to Automated Tests', st:[3,4], draft:1, moment:null,
  line:'Campaigns are configured, and checked against programme SOPs, by hand, if at all.',
  ctx:'Every campaign is configured from a programme SOP written in prose: who is eligible, what dose at what age, which products, how many cycles. Someone reads it and retypes each rule into the HCM Console. Nothing checks the result against the SOP.',
  mt:'A wrong age band', md:'A setup error goes straight to the household. A child gets the wrong dose, or an eligible child is turned away.',
  facts:[['Twice','the same rule is read by the console and the field app, with separate code'],['None','end-to-end tests on the web console, and none against programme rules'],['More','setup options with every release: more combinations to test']],
  users:[['Programme managers and SOP owners','proof, clause by clause, that the campaign matches the SOP before launch'],['Campaign implementers','setup mistakes caught when they save, not in the field'],['QA and UAT teams','tests written and run for them'],['Ministries and country teams','a sign-off report they can read without opening the app'],['Field workers','screens that apply the right eligibility and dose']],
  hyp:'SOP rules can be turned into clear, testable rules, with a person confirming each one. Every campaign can then be checked against its SOP in minutes, whenever its setup or the software changes.',
  build:['SOP reader: each rule linked to its source text','Human review of every rule','Setup check against confirmed rules','Tests for each rule, including edge ages','One-click run, through to the field app','Sign-off report by SOP clause'],
  goal:'Someone uploads the SMC SOP. The system pulls out its rules, a reviewer confirms them, and one click checks the setup and runs the tests. A wrong age band planted in the setup is caught and traced to the clause it breaks.',
  hmw:'turn a programme SOP into a one-click check of the campaign, before a single child is reached?'}
];
const STG = ['Trigger','Macro planning','Micro planning','Live campaign','Coverage review'];
const U = f => 'img/uc/' + f;
const strip = ([a, b]) => `<div class="lc">${STG.map((t, i) => `<span class="${i + 1 >= a && i + 1 <= b ? 'on' : ''}">${t}</span>`).join('')}</div>`;
$('#p2').innerHTML = `
<section data-id="eco" class="p2 wide">
  <div class="pg">
    <h2 class="big">It takes a whole ecosystem.</h2>
    <p class="lede">Governments, partners, planners, field teams, supply chains, data teams and communities, each with their own tools, all serving one campaign.</p>
    <img class="eco" src="${U('ecosystem.jpg')}" alt="Rural health campaign ecosystem: partners and funders, government, data and technology, campaign planning, field operations, supply chain, and community, around one health campaign">
  </div>
</section>
<section data-id="where" class="p2 wide">
  <div class="pg">
    <span class="tag">Where it gets hard</span>
    <h2 class="big">Nine problems, across the campaign.</h2>
    <p class="lede">Each bar spans the stages its problem touches. Every one protects coverage.</p>
    <div class="bars">
      <div class="bh"><i></i>${STG.map(t => `<span>${t}</span>`).join('')}</div>
      ${UC.map(u => `<button class="ucbar" data-go="uc${+u.n}" style="--a:${u.st[0]};--b:${u.st[1]}"><span class="ucname"><b>${u.n}</b> ${u.t}</span><span class="uctrack"><span class="ucfill"></span></span></button>`).join('')}
    </div>
  </div>
</section>
${UC.map(u => `
<section data-id="uc${+u.n}" class="p2 uc">
  <div class="pg">
    ${strip(u.st)}
    <div class="num">${u.n} / 09</div>
    <h2 class="big">${u.t}</h2>
    <p class="lede">${u.line}</p>
    <p>${u.ctx}</p>
    <figure class="moment">${u.moment ? `<img src="${U(u.moment)}" alt="${u.mt}">` : ''}<figcaption><small>The moment it breaks</small><b>${u.mt}</b>${u.md}</figcaption></figure>
    <div class="facts">${u.facts.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    ${u.q ? `<blockquote><img src="${U(u.img)}" alt="${u.who}"><div><p>“${u.q}”</p><cite>${u.qa}${u.n === '01' ? '' : ' · a representative voice'}</cite></div></blockquote>` : ''}
    ${u.users ? `<div class="ux"><small>Who it serves</small><dl>${u.users.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>` : ''}
    ${u.hyp ? `<div class="ux"><small>Hypothesis</small><p>${u.hyp}</p></div>` : ''}
    ${u.build ? `<div class="ux"><small>What to build</small><ol>${u.build.map(b => `<li>${b}</li>`).join('')}</ol></div>` : ''}
    ${u.goal ? `<div class="ux"><small>What success looks like</small><p>${u.goal}</p></div>` : ''}
    ${u.draft ? `<p class="persona-tbd">Persona and field photo to be added.</p>` : ''}
    ${u.note ? `<p class="note">${u.note}</p>` : ''}
    <div class="hmw"><small>How might we…</small>${u.hmw}</div>
  </div>
</section>`).join('')}
<section data-id="north" class="p2 center">
  <div class="card big">
    <span class="tag yellow">The North Star</span>
    <h1>Nine problems. One goal: coverage.</h1>
    <p>Every one of them decides whether the next child is reached.</p>
    <p class="fine">Quotes are representative voices from the use-case briefs. Figures are from the briefs’ cited studies.</p>
  </div>
</section>`;
$$('.ucbar').forEach(b => b.onclick = () => go(b.dataset.go));

/* ---------- scroll ---------- */
const secs = $$('section');
function pick(){ const mid = innerHeight * .5; let best = secs[0];
  for (const s of secs){ const r = s.getBoundingClientRect(); if (r.top <= mid) best = s; }
  setScene(best.dataset.id); if (cur === 'run') runProgress(); }
addEventListener('scroll', () => requestAnimationFrame(pick), {passive:true});

function go(id){ const s = $(`section[data-id="${id}"]`); if (s) scrollTo({top: s.offsetTop + (s.dataset.id === 'run' ? 0 : Math.max(0, (s.offsetHeight - innerHeight) / 2)), behavior: still ? 'auto' : 'smooth'}); }
addEventListener('keydown', e => {
  if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  const i = secs.findIndex(s => s.dataset.id === cur);
  if (['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)){ e.preventDefault(); if (i < secs.length - 1) go(secs[i + 1].dataset.id); }
  else if (['ArrowUp','ArrowLeft','PageUp'].includes(e.key)){ e.preventDefault(); if (i > 0) go(secs[i - 1].dataset.id); }
  else if (e.key === 'p' || e.key === 'P') body.classList.toggle('nophotos');
});

pick(); frame();
})();
