'use strict';
/* =========================================================
   データ・定数設定
   ========================================================= */
const gachaPool = [
  { id:1,  rarity:'UR',  weight:5, style:'emperor', fx:'god',    text:'実川？\n誰だこれ' },
  { id:2,  rarity:'UR',  weight:5, style:'psycho',  image:true,  text:'今日のテスト|どうだった？\nこれ👍️？ |これ👎️？\nこれの人は|いないよね\n（※スッ…と\n親指で首を切る|ポーズ）？' },
  { id:3,  rarity:'UR',  weight:5, style:'horror',  fx:'horror', text:'消して' },
  { id:4,  rarity:'UR',  weight:5, style:'gold',    text:'めっちゃ強い\n（枝様）' },
  { id:5,  rarity:'SR',  weight:5, style:'rainbow', text:'1234' },
  { id:6,  rarity:'SR',  weight:5, style:'rainbow', text:'リテラ|リテラ' },
  { id:7,  rarity:'SR',  weight:5, style:'rainbow', text:'それじゃあ\n始めよぉう' },
  { id:8,  rarity:'SR',  weight:5, style:'rainbow', text:'某国際会議|行ったんだよね\n（G7サミット！？）' },
  { id:9,  rarity:'SR',  weight:5, style:'rainbow', text:'そうか....\n(枝様)' },
  { id:10, rarity:'SR',  weight:5, style:'rainbow', text:'モーリー|ファンタジー' },
  { id:11, rarity:'N',   weight:5, style:'silver',  fx:'fake',   text:'飯がまずくなる\nだろぉ！！' },
  { id:12, rarity:'N',   weight:6, style:'silver',  text:'お前ら\n頭悪いな！！' },
  { id:13, rarity:'N',   weight:6, style:'silver',  text:'これわりと\n間違えやすいので\n気をつけて' },
  { id:14, rarity:'N',   weight:6, style:'silver',  text:'はいじゃあ|場合分け|しよう' },
  { id:15, rarity:'N',   weight:6, style:'silver',  text:'ごめん|トラブルバスター\nいってた' },
  { id:16, rarity:'N',   weight:6, style:'taunt',   text:'中学の時|理科の勉強\nしてこなかった|かぁ....' },
  { id:17, rarity:'N',   weight:5, style:'silver',  text:'ダメだよね！' },
  { id:18, rarity:'N',   weight:5, style:'silver',  text:'アニメーション' },
  { id:19, rarity:'N.K', weight:5, style:'dasa',    text:'鐘のなる前には\n席ついて' },
  { id:20, rarity:'UR',  weight:5, style:'gold',    text:'たまにさ\nガチでやばい奴\nいるんだよね\n人のものなのに\n勝手に\n食っちゃうとか' },
  { id:21, rarity:'UR',  weight:5, style:'dasa',    text:'体育の余事象' },
  { id:22, rarity:'SR',  weight:5, style:'dasa',    text:'黒板消しとけよ\n😡😡😠😡😡' },
  { id:23, rarity:'N',   weight:5, style:'dasa',    text:'チャイム鳴る\n前に座れよ\n😡😠😡' }
];

const BGM_LIST = [
  'うどんスープジャズ.mp3',
  'うどんスープw.mp3',
  ''
];

const IMPACT_SOUNDS = [
  'Onoma-Impact20-1(Light).mp3',
  'Onoma-Impact20-2(Heavy).mp3',
  'Onoma-Impact20-3(Light).mp3',
  'Onoma-Impact20-4(Heavy).mp3'
];

const TAP_SOUNDS = [
  '決定ボタンを押す9.mp3',
  '決定ボタンを押す19.mp3',
  '決定ボタンを押す23.mp3',
  '決定ボタンを押す35.mp3',
  '決定ボタンを押す41.mp3',
  '決定ボタンを押す44.mp3'
];

const ALL_SE_FILES = [
  'レアアイテムゲット.mp3',
  '不気味な出現③.mp3',
  'Horror_Accent14-1.mp3',
  ...IMPACT_SOUNDS,
  ...TAP_SOUNDS
];

const AURA = {
  emperor:['rgba(255,200,60,.95)','rgba(255,40,40,.8)'], psycho:['rgba(255,0,40,.9)','rgba(110,0,0,.9)'],
  horror:['rgba(130,0,0,.65)','rgba(50,0,0,.6)'], gold:['rgba(255,215,70,.95)','rgba(255,250,200,.8)'],
  rainbow:['rgba(255,90,205,.85)','rgba(60,235,255,.85)'], silver:['rgba(190,210,255,.45)','rgba(255,255,255,.3)'],
  taunt:['rgba(190,60,255,.75)','rgba(230,255,0,.65)'], dasa:['transparent','transparent']
};
const RANK = {UR:3,SR:2,N:1,'N.K':0};

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; };
const rand = (a,b) => a + Math.random()*(b-a);

function fileCandidates(name) {
  const nfc = name.normalize('NFC');
  const nfd = name.normalize('NFD');
  const list = [encodeURI(nfc)];
  if (nfd !== nfc) list.push(encodeURI(nfd));
  list.push('https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/' + encodeURI(nfc));
  if (nfd !== nfc) list.push('https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/' + encodeURI(nfd));
  return list;
}

/* ---------- セーブ・ステート管理 ---------- */
const KEY = 'literaGacha.v2';
const TEST = Number(new URLSearchParams(location.search).get('test')) || 0;
let state = { count:0, owned:{}, custom:[], muted:false, nextId:24, bgm:0, overrides:{} };

try{
  const s = JSON.parse(localStorage.getItem(KEY));
  if(s && typeof s==='object'){
    state = Object.assign(state, s);
    if(!state.owned) state.owned={};
    if(!state.overrides) state.overrides={};
    if(typeof state.bgm!=='number' || state.bgm<0 || state.bgm>=BGM_LIST.length) state.bgm=0;
    state.custom = (Array.isArray(state.custom)?state.custom:[]).filter(c=>c && typeof c.text==='string');
  }
}catch(e){}

function save(){
  if(TEST) return true;
  try{
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  }catch(e){
    toast('保存容量が上限に近づいています。不要な画像を減らしてください', 3500);
    return false;
  }
}

const allCards = ({ includeDisabled = false } = {}) => {
  const defaults = gachaPool.map(c => Object.assign({}, c, state.overrides[c.id] || {}));
  const customs = state.custom.map((c,i) => ({...c, no:24+i, isCustom:true}));
  const merged = defaults.concat(customs);
  return includeDisabled ? merged : merged.filter(c => c.weight > 0);
};

const pad = n => String(n).padStart(2,'0');

function draw(){
  const cards = allCards();
  if(TEST){ const f=cards.find(c=>c.id===TEST || c.no===TEST); if(f) return f; }
  let total = cards.reduce((s,c)=>s+c.weight, 0);
  if(total <= 0) return cards[0] || gachaPool[0];
  let r = Math.random() * total;
  for(const c of cards){ r-=c.weight; if(r<0) return c; }
  return cards[cards.length-1];
}
function acquire(c){
  const isNew = !state.owned[c.id];
  state.owned[c.id] = (state.owned[c.id]||0)+1;
  return isNew;
}

/* =========================================================
   サウンド（Web Audio API AudioBuffer による実MP3再生）
   ========================================================= */
const Snd = {
  ctx: null,
  master: null,
  buffers: {},
  loading: {},
  activeNodes: [],

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = this.ctx = new AC();
      this.master = c.createGain();
      this.master.gain.value = state.muted ? 0 : 0.85;
      this.master.connect(c.destination);
      try {
        const silent = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = silent;
        src.connect(c.destination);
        src.start(0);
      } catch (e) {}
      this.preloadAll();
    }
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  },

  async loadBuffer(name) {
    if (this.buffers[name]) return this.buffers[name];
    if (this.loading[name]) return this.loading[name];
    if (!this.ctx) this.init();

    this.loading[name] = (async () => {
      const urls = fileCandidates(name);
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const arr = await res.arrayBuffer();
          const buf = await this.ctx.decodeAudioData(arr);
          this.buffers[name] = buf;
          return buf;
        } catch (e) {}
      }
      return null;
    })();
    return this.loading[name];
  },

  preloadAll() {
    ALL_SE_FILES.forEach(name => this.loadBuffer(name));
  },

  async play(name, { vol = 1.0, rate = 1.0, delay = 0, track = true } = {}) {
    if (state.muted || !name) return;
    if (!this.init()) return;
    if (this.ctx.state !== 'running') {
      await this.ctx.resume().catch(() => {});
    }
    const buf = await this.loadBuffer(name);
    if (!buf || state.muted) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;

    const gain = this.ctx.createGain();
    gain.gain.value = Math.min(1.5, Math.max(0, vol));

    src.connect(gain);
    gain.connect(this.master);

    const startAt = this.ctx.currentTime + delay;
    src.start(startAt);

    if (track) {
      this.activeNodes.push(src);
      src.onended = () => {
        this.activeNodes = this.activeNodes.filter(n => n !== src);
      };
    }
  },

  stopAll() {
    this.activeNodes.forEach(src => {
      try { src.stop(); } catch (e) {}
    });
    this.activeNodes = [];
  },

  noise({ dur = 0.08, vol = 0.3, f = 2000, to = 0, q = 1, type = 'bandpass', att = 0.002 } = {}) {
    if (state.muted) return;
    if (!this.init()) return;
    try {
      const c = this.ctx;
      if (c.state !== 'running') c.resume().catch(() => {});
      if (!this.noiseBuf) {
        const len = c.sampleRate;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      const t0 = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = c.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(Math.max(20, f), t0);
      if (to > 0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
      filter.Q.value = q;

      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.min(1.2, Math.max(0.001, vol)), t0 + att);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + dur + 0.02);
    } catch (e) {}
  },

  tone(freq = 440, { dur = 0.3, vol = 0.2, to = 0, type = 'sine', att = 0.005 } = {}) {
    if (state.muted) return;
    if (!this.init()) return;
    try {
      const c = this.ctx;
      if (c.state !== 'running') c.resume().catch(() => {});
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (to > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);

      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.min(1.2, Math.max(0.001, vol)), t0 + att);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  },

  tap() {
    const file = TAP_SOUNDS[Math.floor(Math.random() * TAP_SOUNDS.length)];
    this.play(file, { vol: 0.7, track: false });
  },

  charge() {
    this.play(IMPACT_SOUNDS[0], { vol: 0.75 });
    this.play(IMPACT_SOUNDS[2], { vol: 0.85, delay: 0.45 });
  },

  burst() {
    this.play(IMPACT_SOUNDS[1], { vol: 1.0 });
  },

  reveal(c) {
    if (c.rarity === 'UR' || c.style === 'emperor' || c.style === 'gold' || c.style === 'psycho') {
      this.play('レアアイテムゲット.mp3', { vol: 1.0 });
    } else if (c.rarity === 'SR' || c.style === 'rainbow') {
      this.play('レアアイテムゲット.mp3', { vol: 0.85, rate: 1.06 });
    } else if (c.style === 'dasa') {
      this.play(IMPACT_SOUNDS[0], { vol: 0.7, rate: 0.75 });
    } else if (c.style === 'taunt') {
      this.play('決定ボタンを押す44.mp3', { vol: 0.85, rate: 0.85 });
    } else {
      this.play('決定ボタンを押す35.mp3', { vol: 0.85 });
    }
  },

  thunder() {
    this.play(IMPACT_SOUNDS[3], { vol: 1.1 });
  },

  fanfare() {
    this.play('レアアイテムゲット.mp3', { vol: 1.0, delay: 0.25 });
  },

  gan() {
    [0, 0.22, 0.44, 0.66].forEach((at, i) => {
      this.play(IMPACT_SOUNDS[i % 2 === 0 ? 1 : 3], { vol: 0.9, delay: at });
    });
  },

  horror() {
    this.play('不気味な出現③.mp3', { vol: 1.0 });
    this.play('Horror_Accent14-1.mp3', { vol: 1.0, delay: 0.45 });
  }
};

function tapSound() {
  Snd.tap();
}

/* ---------- BGM ---------- */
const bgm = $('#bgm-player');
let bgmHold = false;
let bgmCandidates = [];
let bgmCandIdx = 0;

bgm.addEventListener('error', () => {
  if (bgmCandIdx + 1 < bgmCandidates.length) {
    bgmCandIdx++;
    bgm.src = bgmCandidates[bgmCandIdx];
    bgm.load();
    if (!state.muted && !bgmHold) {
      bgm.play().catch(() => {});
    }
  }
});

function setBgm(idx, autoplay = false) {
  const name = BGM_LIST[idx];
  bgm.pause();
  bgm.currentTime = 0;
  if (!name) {
    bgmCandidates = [];
    bgm.removeAttribute('src');
    return;
  }
  bgmCandidates = fileCandidates(name);
  bgmCandIdx = 0;
  bgm.src = bgmCandidates[0];
  bgm.volume = 0.45;
  bgm.load();
  if (autoplay) bgmPlay();
}
setBgm(state.bgm, false);

function bgmPlay() {
  if (bgmHold || state.muted || document.hidden || !bgm.getAttribute('src')) return;
  bgm.muted = false;
  bgm.volume = 0.45;
  if (bgm.paused) {
    const p = bgm.play();
    if (p && p.catch) p.catch(() => {});
  }
}

function bgmDuck() {
  bgmHold = true;
  if (!bgm.paused) bgm.pause();
}

function bgmResume() {
  if (bgmHold) {
    bgmHold = false;
    bgmPlay();
  }
}

function unlockAudioOnGesture() {
  Snd.init();
  if (!state.muted) {
    bgmPlay();
  }
}

['touchstart', 'pointerdown', 'click', 'keydown'].forEach(ev => {
  document.addEventListener(ev, unlockAudioOnGesture, { passive: true });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    bgm.pause();
    if (Snd.ctx) Snd.ctx.suspend().catch(() => {});
  } else {
    if (Snd.ctx) Snd.ctx.resume().catch(() => {});
    bgmPlay();
  }
});

function syncMute() {
  $('#soundBtn').textContent = state.muted ? '🔇' : '🔊';
  $('#bgmSel').value = String(state.bgm);
  bgm.muted = state.muted;
  if (Snd.master) Snd.master.gain.value = state.muted ? 0 : 0.85;
  if (state.muted) {
    bgm.pause();
    Snd.stopAll();
  } else {
    Snd.init();
    bgmPlay();
  }
}

/* =========================================================
   パーティクルエフェクト
   ========================================================= */
const FX = (()=>{
  const cv=$('#fx'), g=cv.getContext('2d');
  let W=0,H=0,ps=[],bolts=[],raf=0,last=0;
  function resize(){ const d=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; cv.width=W*d; cv.height=H*d; g.setTransform(d,0,0,d,0,0); }
  addEventListener('resize',resize); resize();
  function run(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(loop); } }
  function shape(p){
    const s=p.s; g.fillStyle=p.c; g.beginPath();
    if(p.t==='star'){ for(let i=0;i<10;i++){ const a=i*Math.PI/5, r=i%2?s*.42:s; g.lineTo(Math.sin(a)*r,-Math.cos(a)*r); } g.fill(); }
    else if(p.t==='diamond'){ g.moveTo(0,-s); g.lineTo(s*.62,0); g.lineTo(0,s); g.lineTo(-s*.62,0); g.fill(); }
    else if(p.t==='feather'){
      g.moveTo(0,-s*1.7); g.bezierCurveTo(s*.85,-s*.8,s*.65,s*.7,0,s*1.2); g.bezierCurveTo(-s*.6,s*.5,-s*.7,-s*.8,0,-s*1.7); g.fill();
      g.strokeStyle='#fff8d8'; g.lineWidth=1.2; g.beginPath(); g.moveTo(0,-s*1.5); g.quadraticCurveTo(s*.1,0,0,s*1.9); g.stroke();
    } else { g.arc(0,0,s*.45,0,7); g.fill(); }
  }
  function loop(now){
    const dt=Math.min((now-last)/16.67,3); last=now;
    g.clearRect(0,0,W,H);
    ps=ps.filter(p=>{
      p.life-=dt; if(p.life<=0||p.y>H+60) return false;
      p.vy+=p.g*dt; p.vx*=p.drag; p.vy*=p.drag; p.x+=(p.vx+(p.sway?Math.sin(p.life*.045)*p.sway:0))*dt; p.y+=p.vy*dt; p.r+=p.vr*dt;
      g.save(); g.translate(p.x,p.y); g.rotate(p.t==='feather'?Math.sin(p.life*.045)*.8:p.r); g.globalAlpha=Math.min(1,p.life/30);
      if(p.t!=='feather'){ g.globalCompositeOperation='lighter'; g.fillStyle=p.c; g.globalAlpha*=.22; g.beginPath(); g.arc(0,0,p.s*1.7,0,7); g.fill(); g.globalAlpha/=.22; }
      shape(p); g.restore(); return true;
    });
    bolts=bolts.filter(b=>{
      b.life-=dt; if(b.life<=0) return false;
      g.save(); g.globalAlpha=Math.min(1,b.life/10)*(Math.random()<.25?.4:1); g.lineJoin='round';
      [[12,'rgba(120,170,255,.35)'],[5,'rgba(255,230,140,.85)'],[2,'#fff']].forEach(([w,c])=>{ g.lineWidth=w; g.strokeStyle=c; g.beginPath(); b.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.stroke(); });
      g.restore(); return true;
    });
    if(ps.length||bolts.length) raf=requestAnimationFrame(loop); else { raf=0; g.clearRect(0,0,W,H); }
  }
  const add=o=>{ if(ps.length<420) ps.push(Object.assign({vx:0,vy:0,g:0,drag:1,r:rand(0,6),vr:rand(-.08,.08),life:90,sway:0},o)); };
  return {
    spark(x,y,colors,n=5){
      for(let i=0;i<n;i++) add({t:i%3?'dot':'star',x,y,vx:rand(-5,5),vy:rand(-8,2),g:.3,drag:.96,s:rand(2,6),c:colors[i%colors.length],life:rand(22,48)});
      run();
    },
    explode(colors,n=90,y=H*.46){
      if(!colors || colors.length === 0) return;
      for(let i=0;i<n;i++){ const a=rand(0,6.283), v=rand(3,15);
        add({t:['star','diamond','dot'][i%3],x:W/2,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.1,drag:.955,s:rand(3,11),c:colors[i%colors.length],life:rand(45,100)}); }
      run();
    },
    feathers(n=55){
      for(let i=0;i<n;i++) add({t:'feather',x:rand(0,W),y:rand(-H*.9,-20),vy:rand(1,2.4),s:rand(7,15),c:['#ffd34d','#ffe99a','#e7a81c'][i%3],life:700,sway:rand(.4,1.6),vr:0});
      run();
    },
    lightning(n=5){
      for(let k=0;k<n;k++){
        let x=rand(W*.1,W*.9), y=-10; const pts=[[x,y]], end=H*rand(.6,1.05);
        while(y<end){ y+=rand(18,55); x+=rand(-42,42); pts.push([x,y]); }
        bolts.push({pts,life:rand(18,45)});
      }
      run();
    },
    clear(){ ps=[]; bolts=[]; }
  };
})();
const burstColors = c => ({
  emperor:['#ffd34d','#fff3b0','#ff5a3c'], gold:['#ffd34d','#fff6c0','#ffae00'], psycho:['#ff0030','#8a0015','#ff6b7d'],
  rainbow:['#ff6bd0','#5ee8ff','#fff27a','#8dff9e'], silver:['#fff','#cfe0ff'], taunt:['#eaff00','#ff2fd0','#a33bff'], dasa:[], horror:['#600']
})[c.style] || [];


/* =========================================================
   カード描画
   ========================================================= */
function makeCard(c){
  const classes = ['card', 's-' + c.style];
  if (['rainbow','gold','emperor','psycho'].includes(c.style)) classes.push('has-shine');
  if (c.font && c.font !== 'gothic') classes.push('font-' + c.font);
  if (c.textColor && c.textColor !== 'auto') classes.push('tc-' + c.textColor);

  const root = el('div', classes.join(' '));
  root.dataset.fontScale = c.fontScale || 100;

  const face = el('div','face'), inner = el('div','inner');
  face.append(inner); root.append(face);

  const dasa = c.style === 'dasa';
  const mode = c.photoMode || (c.image && c.photo ? 'image' : 'text');
  const fitClass = c.photoFit === 'contain' ? 'art' : 'art art-cover';

  if (mode === 'image' && c.photo) {
    if (c.photoFit === 'contain') {
      const back = el('img','art art-back'); back.src = c.photo; back.alt = '';
      inner.append(back);
    }
    const art = el('img', fitClass);
    art.src = c.photo; art.alt = 'カード画像';
    inner.append(art);
  } else {
    if (c.photo && mode === 'overlay') {
      root.classList.add('has-photo');
      if (c.photoFit === 'contain') {
        const back = el('img','art art-back'); back.src = c.photo; back.alt = '';
        inner.append(back);
      }
      const art = el('img', fitClass);
      art.src = c.photo; art.alt = '';
      inner.append(art, el('div', 'photo-dim'));
    }

    if (!dasa) {
      const head = el('div','head');
      head.append(el('span','rar',c.rarity), el('span','','No.'+pad(c.no || c.id)));
      inner.append(head);
    }

    if (c.style === 'emperor') {
      const d = el('div','dust');
      for(let i=0;i<18;i++){
        const p = el('i');
        p.style.cssText = `left:${(i*53)%100}%;animation-duration:${2.4+(i%5)*.6}s;animation-delay:${-(i*.43)}s`;
        d.append(p);
      }
      inner.append(d);
    }

    if (c.style === 'taunt') {
      for(let i=0;i<16;i++){
        const q = el('span','qm',i%3?'？':'?');
        q.style.cssText = `left:${(i%4)*25+(i%8>3?9:1)}%;top:${Math.floor(i/4)*24+4}%;font-size:${9+(i*7)%12}cqw;rotate:${(i*47)%60-30}deg`;
        inner.append(q);
      }
    }

    if (mode === 'poster' && c.photo) {
      const frame = el('div', 'poster-frame');
      const img = el('img');
      img.src = c.photo;
      img.alt = '';
      if (c.photoFit === 'contain') img.style.objectFit = 'contain';
      frame.append(img);
      inner.append(frame);
    }

    const bodyCls = ['body'];
    if (mode === 'poster' && c.photo) bodyCls.push('poster-body');
    if (c.textAlign === 'top') bodyCls.push('align-top');
    else if (c.textAlign === 'bottom') bodyCls.push('align-bottom');

    const body = el('div', bodyCls.join(' ')), q = el('div','quote');
    c.text.split('\n').forEach((line,i)=>{
      if(i) q.append('\n');
      line.split('|').forEach(part=>q.append(el('span','',part)));
    });
    body.append(q); inner.append(body);

    if (dasa) {
      inner.append(el('div','nk',c.rarity));
    } else {
      const foot = el('div','foot');
      const rightLabel = (c.subLabel && c.subLabel.trim()) ? c.subLabel.trim() : (c.isCustom ? 'ORIGINAL' : 'MEIGEN PACK');
      foot.append(el('span','','LITERA'), el('span','',rightLabel));
      inner.append(foot);
    }
  }

  root.append(el('div','shine'), el('div','glare'));
  return root;
}

function fit(root){
  const q = root.querySelector('.quote'); if(!q) return;
  const body = q.parentElement, w = root.clientWidth; if(!w) return;
  const scale = (Number(root.dataset.fontScale) || 100) / 100;
  const lines = q.textContent.split('\n');
  const longest = Math.max(...lines.map(l=>[...l].length));
  const max = w * (q.textContent.length<=5?.27:longest<=5?.19:.135);
  const ok = () => q.scrollWidth <= body.clientWidth + 1 && q.scrollHeight <= body.clientHeight * .96;
  const search = () => {
    let lo = 1, hi = max;
    for(let i=0;i<12;i++){ const m=(lo+hi)/2; q.style.fontSize=m+'px'; ok()?lo=m:hi=m; }
    q.style.fontSize = (lo * scale) + 'px';
    return lo;
  };
  q.style.whiteSpace = 'pre';
  q.querySelectorAll('span').forEach(s=>s.style.display='inline');
  if (search() >= w * .088) return;
  q.style.whiteSpace = 'pre-wrap';
  q.querySelectorAll('span').forEach(s=>s.style.display='inline-block');
  search();
}
const fitAll = box => box.querySelectorAll('.card').forEach(fit);

const circleSVG = color => {
  let t=''; for(let i=0;i<24;i++) t+=`<path d="M100 8 L103 16 L100 24 L97 16Z" transform="rotate(${i*15} 100 100)"/>`;
  return `<svg viewBox="0 0 200 200" fill="none" stroke="${color}" stroke-width="1"><circle cx="100" cy="100" r="97"/><circle cx="100" cy="100" r="92" stroke-dasharray="2 5" stroke-width="3"/><circle cx="100" cy="100" r="74"/><path d="M100 26L164 137H36Z M100 174L36 63H164Z"/><circle cx="100" cy="100" r="37" stroke-dasharray="9 4"/><g fill="${color}" stroke="none">${t}</g></svg>`;
};


/* =========================================================
   3D鑑賞
   ========================================================= */
const viewer=$('#viewer'), tilt=$('#tilt');
let cur={rx:0,ry:0,mx:50,my:30}, tgt=null, drag=false, dragMoved=false, lastDragEnd=0, start=null, vRaf=0, openedAt=0;
function vLoop(t){
  if(viewer.hidden){ vRaf=0; return; }
  const idle={rx:Math.sin(t/1300)*4,ry:Math.cos(t/1700)*7,mx:50+Math.cos(t/1700)*30,my:35+Math.sin(t/1300)*18};
  const goal=tgt||idle;
  for(const k in cur) cur[k]+=(goal[k]-cur[k])*(drag?.35:.08);
  tilt.style.transform=`rotateX(${cur.rx}deg) rotateY(${cur.ry}deg)`;
  const card=tilt.firstElementChild;
  if(card){ card.style.setProperty('--mx',cur.mx+'%'); card.style.setProperty('--my',cur.my+'%'); }
  vRaf=requestAnimationFrame(vLoop);
}
function point(e){
  const r=$('#holder').getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)), y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
  tgt={rx:(.5-y)*44, ry:(x-.5)*44, mx:x*100, my:y*100};
}
viewer.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')) return;
  start={x:e.clientX,y:e.clientY,onCard:!!e.target.closest('#holder')}; dragMoved=false;
  drag=true; if(start.onCard) point(e);
  try{ viewer.setPointerCapture(e.pointerId); }catch(_){}
});
viewer.addEventListener('pointermove',e=>{
  if(!drag) { if(e.pointerType==='mouse') point(e); return; }
  if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>8) dragMoved=true;
  point(e);
});
function endDrag(e){
  if(!drag) return; drag=false; tgt=null;
  if(dragMoved){ lastDragEnd=performance.now(); return; }
  const now=performance.now();
  if(e.type==='pointerup' && !start.onCard && now-lastDragEnd>350 && now-openedAt>600) closeViewer();
}
viewer.addEventListener('pointerup',endDrag);
viewer.addEventListener('pointercancel',endDrag);
viewer.addEventListener('pointerleave',()=>{ if(!drag) tgt=null; });

function openViewer(c,{pulled=false,isNew=false,isTest=false}={}){
  const fx=$('#vFx'), [a1,a2]=AURA[c.style] || AURA.silver;
  viewer.style.setProperty('--a1',a1); viewer.style.setProperty('--a2',a2);
  viewer.style.background = c.style==='dasa' ? '#3b3b36' : c.style==='horror' ? '#020000' : '';
  fx.innerHTML='';
  if(c.style!=='dasa'){
    fx.innerHTML='<div class="aura"></div>';
    if(c.style==='emperor' || c.fx==='god') fx.innerHTML+=`<div id="pillar"></div><div class="circle">${circleSVG('#ffd45a')}</div><div class="circle two">${circleSVG('#fff0b0')}</div>`;
    fx.innerHTML+='<div class="glow"></div>';
  }
  const info=$('#vInfo'); info.innerHTML='';
  const label = isTest ? '演出テストプレビュー' : `No.${pad(c.no||c.id)}　${c.rarity}　所持 ×${state.owned[c.id]||0}`;
  const em=el('em','glass',label); info.append(em);
  if(isNew) em.append(el('span','new','NEW!'));
  const card=makeCard(c); tilt.innerHTML=''; tilt.append(card);
  const btns=$('#vBtns'); btns.innerHTML='';
  const back=el('button','glass',isTest?'エディターへ戻る':pulled?'ホームへ':'閉じる');
  back.onclick=closeViewer; btns.append(back);
  if(pulled && !isTest){
    const again=el('button','cta','もう1回引く');
    again.onclick=()=>{ closeViewer(); pull(); };
    btns.append(again);
  }
  viewer.hidden=false; openedAt=performance.now(); tgt=null; drag=false;
  fit(card);
  const en=$('#enter'); en.style.animation='none'; void en.offsetWidth; en.style.animation='';
  if(!vRaf) vRaf=requestAnimationFrame(vLoop);
}

function closeViewer(){
  tapSound();
  viewer.hidden=true; $('#vFx').innerHTML=''; tilt.innerHTML='';
  FX.clear(); Snd.stopAll();
  if($('#ten').hidden && $('#dex').hidden && $('#maker').hidden) bgmResume();
}


/* =========================================================
   開封シーケンス
   ========================================================= */
let busy=false;
const wait = ms => new Promise(r=>setTimeout(r,ms));

function flash(){ const f=$('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shake(){ const a=$('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }

function startCharge(){
  $('#app').classList.add('summoning');
  $('#bg').classList.add('boost');
  $('#sunburst').classList.add('go');
  const w=el('div','wave'); $('#fxUnder').append(w); setTimeout(()=>w.remove(),800);
  if(!(window.Tear && Tear.charge())) $('#pack').classList.add('escalate');
  shake(); Snd.charge();
  if(navigator.vibrate) navigator.vibrate(60);
}

function endCharge(){
  $('#app').classList.remove('summoning','shake');
  $('#bg').classList.remove('boost');
  $('#sunburst').classList.remove('go');
  $('#pack').classList.remove('escalate');
  if(window.Tear) Tear.close();
}

function showBands(){
  const b=$('#bands'); b.innerHTML=''; b.hidden=false;
  [[18,0],[42,.1],[66,.2]].forEach(([top,delay])=>{ const d=el('div','band','ガンガンガンガンッ'); d.style.top=top+'%'; d.style.animationDelay=delay+'s'; b.append(d); });
  Snd.gan(); shake();
  setTimeout(()=>b.hidden=true,1450);
}

async function godSequence(){
  const god=$('#god');
  bgmDuck(); Snd.stopAll();
  god.className=''; god.innerHTML=''; god.hidden=false;
  await wait(1100);
  god.classList.add('open'); god.append(el('b','','神 降 臨'));
  flash(); shake(); FX.lightning(7); Snd.thunder(); Snd.fanfare();
  if(navigator.vibrate) navigator.vibrate([120,60,220]);
  await wait(350); FX.lightning(4);
  await wait(900);
  god.hidden=true; flash();
}

function horrorSequence(){
  return new Promise(resolve=>{
    const h=$('#horror'), cv=h.querySelector('canvas'), g=cv.getContext('2d'), text=h.querySelector('b'), hint=h.querySelector('small');
    bgmDuck(); Snd.stopAll(); Snd.horror();
    text.textContent=''; hint.classList.remove('on'); h.hidden=false;
    void h.offsetWidth; text.textContent='消して';
    const img=g.createImageData(cv.width,cv.height);
    const noise=setInterval(()=>{
      for(let i=0;i<img.data.length;i+=4){ const v=Math.random()*255; img.data[i]=img.data[i+1]=img.data[i+2]=v; img.data[i+3]=255; }
      g.putImageData(img,0,0);
    },80);
    let ready=false;
    const t=setTimeout(()=>{ ready=true; hint.classList.add('on'); },3500);
    h.onclick=()=>{
      if(!ready) return;
      tapSound();
      clearInterval(noise); clearTimeout(t); h.onclick=null; h.hidden=true; Snd.stopAll(); resolve();
    };
  });
}

async function playRevealSequence(c, { isNew = false, isTest = false } = {}) {
  const isGod = c.style === 'emperor' || c.fx === 'god';
  if (c.fx === 'fake') { await wait(400); showBands(); await wait(1250); }
  else if (c.fx === 'horror') { await wait(850); }
  else if (isGod) { await wait(880); }
  else await wait(1130);

  if (c.fx === 'horror') {
    await horrorSequence();
    endCharge(); bgmResume();
  } else {
    if (isGod) await godSequence();
    else flash();

    endCharge();
    openViewer(c, { pulled: !isTest, isNew, isTest });
    Snd.burst();
    if (!isGod) setTimeout(() => Snd.reveal(c), 150);

    const bColors = burstColors(c);
    if (bColors && bColors.length) FX.explode(bColors, c.rarity === 'N' ? 35 : c.rarity === 'SR' ? 90 : 150);
    if (isGod) FX.feathers();
  }
}

async function pull(){
  if(busy || !viewer.hidden) return;
  busy=true;
  Snd.init();
  tapSound();
  if(window.Tear && !await Tear.run()){ busy=false; return; }

  const c=draw(), isNew=acquire(c); state.count++; save();
  startCharge();
  await playRevealSequence(c, { isNew, isTest: false });
  refresh();
  busy=false;
}

async function pullTen(){
  if(busy) return;
  busy=true; Snd.init(); tapSound();
  $('#ten').hidden=true; FX.clear(); bgmResume();

  if(window.Tear && !await Tear.run({label:'10連：'})){ busy=false; return; }

  const results=Array.from({length:10},()=>{ const c=draw(); return {c,isNew:acquire(c)}; });
  state.count+=10; save();

  startCharge();
  if(results.some(r=>r.c.fx==='fake')){ await wait(400); showBands(); await wait(1250); } else await wait(1130);

  const hasGod=results.some(r=>r.c.style==='emperor' || r.c.fx==='god');
  if(results.some(r=>r.c.fx==='horror')){ await horrorSequence(); if(!hasGod) bgmResume(); }
  if(hasGod) await godSequence(); else flash();

  endCharge();

  const grid=$('#tenGrid'); grid.innerHTML='';
  results.forEach(({c,isNew},i)=>{
    const b=el('button','cell pop'); b.style.animationDelay=i*.08+'s'; b.append(makeCard(c));
    if(isNew) b.append(el('span','tag','NEW'));
    b.onclick=()=>view(c);
    grid.append(b);
  });

  $('#ten').hidden=false; $('#ten .scroll').scrollTop=0; fitAll(grid);
  Snd.burst();

  const best=results.map(r=>r.c).sort((a,b)=>RANK[b.rarity]-RANK[a.rarity])[0];
  if(!hasGod) setTimeout(()=>Snd.reveal(best),150);

  FX.explode(['#ffd34d','#5ee8ff','#ff6bd0','#fff'],110);
  if(hasGod) FX.feathers(35);

  refresh();
  busy=false;
}

function view(c){
  tapSound();
  if(c.fx==='horror'||c.style==='emperor'||c.fx==='god') bgmDuck();
  openViewer(c);
  if(c.style==='emperor'||c.fx==='god') FX.feathers(30);
}

/* =========================================================
   UI・画面遷移・図鑑
   ========================================================= */
let toastT=0;
function toast(msg,ms=2500){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,ms); }
function ask(msg,yes){
  tapSound();
  $('#dlgMsg').textContent=msg; $('#dialog').hidden=false;
  $('#dlgYes').onclick=()=>{ tapSound(); $('#dialog').hidden=true; yes(); };
  $('#dlgNo').onclick=()=>{ tapSound(); $('#dialog').hidden=true; };
}

function refresh(){
  const cards=allCards(), have=cards.filter(c=>state.owned[c.id]).length;
  $('#dexNum').textContent=`${have}/${cards.length}`;
  $('#countLbl').textContent=`累計 ${state.count} 回`;
}

function renderDex(){
  const cards=allCards(), have=cards.filter(c=>state.owned[c.id]).length, pct=cards.length?Math.floor(have/cards.length*100):0;
  $('#dexRate').textContent=`コンプ率 ${pct}%（${have} / ${cards.length}）`;
  $('#dexBar').style.width=pct+'%';
  const grid=$('#dexGrid'); grid.innerHTML='';
  cards.forEach(c=>{
    if(state.owned[c.id]){
      const b=el('button','cell'); b.append(makeCard(c), el('span','tag n','×'+state.owned[c.id])); b.onclick=()=>view(c); grid.append(b);
    }else{
      const d=el('div','locked'); d.append(el('span','','No.'+pad(c.no||c.id)), el('b','','？'), el('span','',c.rarity)); grid.append(d);
    }
  });
  fitAll(grid);
}

/* =========================================================
   トリミング・画像加工スタジオ（Cropper）
   ========================================================= */
const Cropper = (() => {
  const modal = $('#cropper');
  const area = $('#cropArea');
  const cv = $('#cropCanvas');
  const g = cv.getContext('2d');

  let baseImg = null;
  let workingImg = null;
  let isCutout = false;
  let aspectMode = 'card'; // 'card' (63:88) or 'poster' (100:73)
  let panX = 0, panY = 0, zoom = 1, rot = 0, flipX = false;
  let bright = 100, contrast = 100, sat = 100, preset = 'normal';
  let frame = { x: 0, y: 0, w: 200, h: 280 };

  let pointers = new Map();
  let lastSingle = null;
  let lastPinchDist = 0;

  function setSegButtons() {
    $('#cropAspectBtn').textContent = aspectMode === 'poster' ? '📐 枠比率: トレカ上枠' : '📐 枠比率: カード全面';
  }

  function resetParams() {
    panX = 0; panY = 0; zoom = 1; rot = 0; flipX = false;
    bright = 100; contrast = 100; sat = 100; preset = 'normal';
    $('#cZoom').value = '1'; $('#cZoomNum').textContent = '1.0x';
    $('#cBright').value = '100'; $('#cBrightNum').textContent = '100%';
    $('#cContrast').value = '100'; $('#cContrastNum').textContent = '100%';
    $('#cSat').value = '100'; $('#cSatNum').textContent = '100%';
    document.querySelectorAll('#cropPresets button').forEach(b => b.classList.toggle('active', b.dataset.preset === 'normal'));
    setSegButtons();
  }

  function applyPreset(p) {
    preset = p;
    const map = {
      normal: [100, 100, 100],
      vivid:  [105, 124, 145],
      gold:   [112, 125, 140],
      horror: [80,  155, 30],
      mono:   [102, 135, 0],
      retro:  [105, 92,  75]
    };
    const [b, c, s] = map[p] || [100, 100, 100];
    bright = b; contrast = c; sat = s;
    $('#cBright').value = String(b); $('#cBrightNum').textContent = b + '%';
    $('#cContrast').value = String(c); $('#cContrastNum').textContent = c + '%';
    $('#cSat').value = String(s); $('#cSatNum').textContent = s + '%';
    document.querySelectorAll('#cropPresets button').forEach(btn => btn.classList.toggle('active', btn.dataset.preset === p));
    draw();
  }

  function open(img, { defaultAspect = 'card' } = {}) {
    baseImg = img;
    workingImg = img;
    isCutout = false;
    $('#cropCutout').textContent = '🪄 背景透過';
    aspectMode = defaultAspect;
    resetParams();
    modal.hidden = false;
    requestAnimationFrame(() => {
      resize();
      fitInitialZoom();
      draw();
    });
  }

  function close() {
    modal.hidden = true;
    pointers.clear();
  }

  function resize() {
    if (modal.hidden) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = area.clientWidth, H = area.clientHeight;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ratio = aspectMode === 'poster' ? (100 / 73) : (63 / 88);
    const maxW = W * 0.78, maxH = H * 0.82;
    let fw = maxW, fh = fw / ratio;
    if (fh > maxH) { fh = maxH; fw = fh * ratio; }
    frame = { x: (W - fw) / 2, y: (H - fh) / 2, w: fw, h: fh };
  }

  function fitInitialZoom() {
    if (!workingImg) return;
    const swapped = (rot % 180) !== 0;
    const iw = swapped ? workingImg.naturalHeight : workingImg.naturalWidth;
    const ih = swapped ? workingImg.naturalWidth : workingImg.naturalHeight;
    const baseScale = Math.max(frame.w / iw, frame.h / ih);
    zoom = 1;
    $('#cZoom').value = '1';
    $('#cZoomNum').textContent = '1.0x';
    panX = 0; panY = 0;
    return baseScale;
  }

  function buildFilterString() {
    let f = `brightness(${bright}%) contrast(${contrast}%) saturate(${sat}%)`;
    if (preset === 'gold') f += ' sepia(35%)';
    else if (preset === 'retro') f += ' sepia(48%)';
    return f;
  }

  function renderToContext(ctx, targetW, targetH, scaleFactor) {
    if (!workingImg) return;
    const swapped = (rot % 180) !== 0;
    const iw = swapped ? workingImg.naturalHeight : workingImg.naturalWidth;
    const ih = swapped ? workingImg.naturalWidth : workingImg.naturalHeight;
    const baseScale = Math.max(frame.w / iw, frame.h / ih);
    const totalScale = baseScale * zoom * scaleFactor;

    ctx.save();
    ctx.translate(targetW / 2 + panX * scaleFactor, targetH / 2 + panY * scaleFactor);
    ctx.rotate((rot * Math.PI) / 180);
    if (flipX) ctx.scale(-1, 1);
    ctx.filter = buildFilterString();
    ctx.drawImage(
      workingImg,
      (-workingImg.naturalWidth * totalScale) / 2,
      (-workingImg.naturalHeight * totalScale) / 2,
      workingImg.naturalWidth * totalScale,
      workingImg.naturalHeight * totalScale
    );
    ctx.restore();

    if (preset === 'horror') {
      const vg = ctx.createRadialGradient(targetW/2, targetH/2, targetW*0.2, targetW/2, targetH/2, targetH*0.75);
      vg.addColorStop(0, 'rgba(80,0,0,0.08)');
      vg.addColorStop(1, 'rgba(15,0,0,0.68)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, targetW, targetH);
    } else if (preset === 'gold') {
      const gg = ctx.createLinearGradient(0, 0, targetW, targetH);
      gg.addColorStop(0, 'rgba(255,230,120,0.18)');
      gg.addColorStop(1, 'rgba(255,170,20,0.12)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, targetW, targetH);
    }
  }

  function draw() {
    if (modal.hidden || !workingImg) return;
    const W = area.clientWidth, H = area.clientHeight;
    g.clearRect(0, 0, W, H);

    // チェッカーボード背景（透過確認用）
    const sz = 14;
    for (let y = frame.y; y < frame.y + frame.h; y += sz) {
      for (let x = frame.x; x < frame.x + frame.w; x += sz) {
        g.fillStyle = ((Math.floor(x / sz) + Math.floor(y / sz)) % 2 === 0) ? '#1c2142' : '#12162e';
        g.fillRect(x, y, Math.min(sz, frame.x + frame.w - x), Math.min(sz, frame.y + frame.h - y));
      }
    }

    // 全体を薄く描画
    g.save();
    g.globalAlpha = 0.32;
    g.translate(frame.x, frame.y);
    renderToContext(g, frame.w, frame.h, 1);
    g.restore();

    // 枠内を鮮明にクリップ描画
    g.save();
    g.beginPath();
    g.rect(frame.x, frame.y, frame.w, frame.h);
    g.clip();
    g.translate(frame.x, frame.y);
    renderToContext(g, frame.w, frame.h, 1);
    g.restore();

    // 枠線と3分割グリッド
    g.save();
    g.strokeStyle = '#ffe38a';
    g.lineWidth = 2;
    g.strokeRect(frame.x, frame.y, frame.w, frame.h);

    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i <= 2; i++) {
      const gx = frame.x + (frame.w * i) / 3;
      const gy = frame.y + (frame.h * i) / 3;
      g.moveTo(gx, frame.y); g.lineTo(gx, frame.y + frame.h);
      g.moveTo(frame.x, gy); g.lineTo(frame.x + frame.w, gy);
    }
    g.stroke();
    g.restore();
  }

  function exportCroppedDataUrl() {
    const outW = aspectMode === 'poster' ? 560 : 540;
    const outH = aspectMode === 'poster' ? 409 : 754;
    const scaleFactor = outW / frame.w;
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    if (!isCutout) {
      ctx.fillStyle = '#080b1e';
      ctx.fillRect(0, 0, outW, outH);
    }
    renderToContext(ctx, outW, outH, scaleFactor);
    return isCutout ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.84);
  }

  // ポインター操作（1本指ドラッグ & 2本指ピンチ）
  area.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { area.setPointerCapture(e.pointerId); } catch (_) {}
    if (pointers.size === 1) {
      lastSingle = { x: e.clientX, y: e.clientY };
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  area.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1 && lastSingle) {
      panX += e.clientX - lastSingle.x;
      panY += e.clientY - lastSingle.y;
      lastSingle = { x: e.clientX, y: e.clientY };
      draw();
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 10) {
        const ratio = dist / lastPinchDist;
        zoom = Math.min(4, Math.max(0.4, zoom * ratio));
        $('#cZoom').value = zoom.toFixed(2);
        $('#cZoomNum').textContent = zoom.toFixed(1) + 'x';
        draw();
      }
      lastPinchDist = dist;
    }
  });

  function upPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const rem = [...pointers.values()][0];
      lastSingle = { x: rem.x, y: rem.y };
    } else {
      lastSingle = null;
      lastPinchDist = 0;
    }
  }
  area.addEventListener('pointerup', upPointer);
  area.addEventListener('pointercancel', upPointer);

  $('#cropAspectBtn').onclick = () => {
    tapSound();
    aspectMode = aspectMode === 'card' ? 'poster' : 'card';
    setSegButtons();
    resize();
    draw();
  };

  $('#cropRotate').onclick = () => {
    tapSound();
    rot = (rot + 90) % 360;
    draw();
  };

  $('#cropFlip').onclick = () => {
    tapSound();
    flipX = !flipX;
    draw();
  };

  $('#cropCutout').onclick = () => {
    tapSound();
    if (!baseImg) return;
    if (isCutout) {
      workingImg = baseImg;
      isCutout = false;
      $('#cropCutout').textContent = '🪄 背景透過';
      draw();
      toast('元の画像に戻しました');
      return;
    }
    const cutUrl = cutout(baseImg);
    if (!cutUrl) {
      toast('単色背景が見つからなかったため透過できませんでした');
      return;
    }
    const img = new Image();
    img.onload = () => {
      workingImg = img;
      isCutout = true;
      $('#cropCutout').textContent = '↩️ 透過解除';
      draw();
      toast('背景を透過しました！');
    };
    img.src = cutUrl;
  };

  $('#cropReset').onclick = () => {
    tapSound();
    workingImg = baseImg;
    isCutout = false;
    $('#cropCutout').textContent = '🪄 背景透過';
    resetParams();
    resize();
    draw();
  };

  document.querySelectorAll('#cropPresets button').forEach(btn => {
    btn.onclick = () => {
      tapSound();
      applyPreset(btn.dataset.preset);
    };
  });

  $('#cZoom').oninput = e => {
    zoom = Number(e.target.value);
    $('#cZoomNum').textContent = zoom.toFixed(1) + 'x';
    draw();
  };
  $('#cBright').oninput = e => {
    bright = Number(e.target.value);
    $('#cBrightNum').textContent = bright + '%';
    draw();
  };
  $('#cContrast').oninput = e => {
    contrast = Number(e.target.value);
    $('#cContrastNum').textContent = contrast + '%';
    draw();
  };
  $('#cSat').oninput = e => {
    sat = Number(e.target.value);
    $('#cSatNum').textContent = sat + '%';
    draw();
  };

  $('#cropCancel').onclick = () => {
    tapSound();
    close();
  };

  window.addEventListener('resize', () => {
    if (!modal.hidden) { resize(); draw(); }
  });

  return { open, close, exportCroppedDataUrl, getAspectMode: () => aspectMode };
})();

/* =========================================================
   カード作成スタジオ（エディター）
   ========================================================= */
let currentEditId = 'new';
let photoDataUrl = null;
let rawSourceImg = null;
let currentPhotoFit = 'cover';
let currentTextAlign = 'center';
let listFilter = 'ALL';

function setSegValue(containerId, val) {
  document.querySelectorAll(`#${containerId} .seg-btn`).forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === val);
  });
}

function updatePhotoUI() {
  const has = !!photoDataUrl;
  $('#mPhotoClear').hidden = !has;
  $('#mCropOpen').hidden = !has && !rawSourceImg;
  const mode = $('#mPhotoMode').value;
  $('#mFitWrap').hidden = !has || mode === 'text';
}

function initMaker() {
  currentEditId = 'new';
  photoDataUrl = null;
  rawSourceImg = null;
  currentPhotoFit = 'cover';
  currentTextAlign = 'center';

  $('#mTarget').value = 'new';
  $('#mText').value = '';
  $('#mRarity').value = 'SR';
  $('#mStyle').value = 'rainbow';
  $('#mPhotoMode').value = 'text';
  $('#mFont').value = 'gothic';
  $('#mTextColor').value = 'auto';
  $('#mFontScale').value = '100';
  $('#mFontScaleNum').textContent = '100%';
  $('#mSubLabel').value = '';
  $('#mFx').value = '';
  $('#mWeight').value = '5';
  $('#mPhoto').value = '';
  $('#mResetCard').hidden = true;

  setSegValue('mPhotoFitSeg', 'cover');
  setSegValue('mAlignSeg', 'center');
  updatePhotoUI();
  renderMine();
  renderPreview();
}

function loadCardToMaker(c) {
  currentEditId = c.id;
  $('#mTarget').value = String(c.id);
  $('#mText').value = c.text || '';
  $('#mRarity').value = c.rarity || 'SR';
  $('#mStyle').value = c.style || 'rainbow';
  $('#mWeight').value = String(c.weight ?? 5);
  $('#mFont').value = c.font || 'gothic';
  $('#mTextColor').value = c.textColor || 'auto';
  $('#mFontScale').value = String(c.fontScale || 100);
  $('#mFontScaleNum').textContent = (c.fontScale || 100) + '%';
  $('#mSubLabel').value = c.subLabel || '';
  $('#mFx').value = c.fx || '';

  currentPhotoFit = c.photoFit || 'cover';
  currentTextAlign = c.textAlign || 'center';
  setSegValue('mPhotoFitSeg', currentPhotoFit);
  setSegValue('mAlignSeg', currentTextAlign);

  photoDataUrl = c.photo || null;
  rawSourceImg = null;
  if (photoDataUrl) {
    const img = new Image();
    img.onload = () => { rawSourceImg = img; updatePhotoUI(); };
    img.src = photoDataUrl;
    $('#mPhotoMode').value = c.photoMode || (c.image ? 'image' : 'overlay');
  } else {
    $('#mPhotoMode').value = 'text';
  }
  $('#mResetCard').hidden = !!c.isCustom;
  updatePhotoUI();
  renderPreview();
}

const formCard = () => {
  const isNew = currentEditId === 'new';
  const existing = isNew ? null : allCards({ includeDisabled: true }).find(c => c.id === currentEditId);
  const no = isNew ? 24 + state.custom.length : existing?.no;
  return {
    id: isNew ? 'preview' : currentEditId,
    no: no || '??',
    isCustom: isNew || !!existing?.isCustom,
    text: $('#mText').value.trim() || 'ここに名言',
    rarity: $('#mRarity').value,
    style: $('#mStyle').value,
    weight: Number($('#mWeight').value),
    photo: photoDataUrl,
    photoMode: $('#mPhotoMode').value,
    photoFit: currentPhotoFit,
    font: $('#mFont').value,
    textColor: $('#mTextColor').value,
    textAlign: currentTextAlign,
    fontScale: Number($('#mFontScale').value),
    subLabel: $('#mSubLabel').value.trim(),
    fx: $('#mFx').value
  };
};

function renderPreview(){
  const c = formCard();
  const box = $('#preview'); box.innerHTML = '';
  const card = makeCard(c); box.append(card); fit(card);

  const cards = allCards();
  const baseTotal = cards.reduce((s,x)=> x.id === c.id ? s : s + x.weight, 0);
  const newTotal = baseTotal + c.weight;

  $('#mWeightNum').textContent = c.weight;
  $('#mPct').textContent = c.weight === 0 ? '（排出停止中）' : `（排出率 約${newTotal > 0 ? (c.weight/newTotal*100).toFixed(1) : 0}%）`;
}

// ライブプレビューの3Dチルト操作
const previewWrap = $('#previewWrap');
previewWrap.addEventListener('pointermove', e => {
  const r = previewWrap.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  const rx = (0.5 - y) * 28, ry = (x - 0.5) * 28;
  const pv = $('#preview');
  pv.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  const card = pv.firstElementChild;
  if (card) {
    card.style.setProperty('--mx', (x * 100) + '%');
    card.style.setProperty('--my', (y * 100) + '%');
  }
});
previewWrap.addEventListener('pointerleave', () => {
  $('#preview').style.transform = 'none';
});

function renderMine(){
  const list=$('#mList'); list.innerHTML='';
  const cards = allCards({ includeDisabled: true });
  $('#mTarget').innerHTML = '<option value="new">✨ 新しいカードを作成</option>';

  cards.forEach(c => {
    const opt = el('option', '', `No.${pad(c.no||c.id)} ${c.isCustom?'[自作]':'[既存]'} ${c.text.split('\n')[0].substring(0,12)}`);
    opt.value = c.id;
    $('#mTarget').append(opt);

    const matchFilter =
      listFilter === 'ALL' ? true :
      listFilter === 'CUSTOM' ? !!c.isCustom :
      c.rarity === listFilter;

    if (!matchFilter) return;

    const row=el('div','mine');
    const status = c.weight === 0 ? '停止中' : `重み:${c.weight}`;
    const photoTag = c.photo ? '📷' : '';
    row.append(el('span','',`No.${pad(c.no||c.id)} [${c.rarity}] ${photoTag}${c.text.replace(/\n/g,' ')}（${status}）`));

    const btns = el('div', 'mine-btns');
    const editBtn = el('button','','編集');
    editBtn.onclick = () => {
      tapSound();
      loadCardToMaker(c);
      $('#maker .scroll').scrollTo({ top: 0, behavior: 'smooth' });
    };
    btns.append(editBtn);

    if(c.isCustom){
      const delBtn = el('button','del','削除');
      delBtn.onclick=()=>ask('この自作カードを削除しますか？',()=>{
        state.custom = state.custom.filter(x=>x.id!==c.id);
        delete state.owned[c.id];
        save(); refresh(); initMaker(); renderDex();
      });
      btns.append(delBtn);
    }
    row.append(btns);
    list.append(row);
  });
  $('#mTarget').value = String(currentEditId);
}

$('#mTarget').onchange = e => {
  tapSound();
  const id = e.target.value;
  if(id === 'new') { initMaker(); return; }
  const c = allCards({ includeDisabled: true }).find(x => String(x.id) === id);
  if(c) loadCardToMaker(c);
};

$('#mRarity').onchange = e => {
  $('#mStyle').value = {UR:'gold',SR:'rainbow',N:'silver','N.K':'dasa'}[e.target.value];
  renderPreview();
};

['mText','mStyle','mWeight','mFont','mTextColor','mSubLabel','mFx'].forEach(id => {
  $('#'+id).addEventListener('input', renderPreview);
});

$('#mFontScale').oninput = e => {
  $('#mFontScaleNum').textContent = e.target.value + '%';
  renderPreview();
};

$('#mPhotoMode').onchange = () => {
  updatePhotoUI();
  renderPreview();
};

document.querySelectorAll('#mPhotoFitSeg .seg-btn').forEach(btn => {
  btn.onclick = () => {
    tapSound();
    currentPhotoFit = btn.dataset.val;
    setSegValue('mPhotoFitSeg', currentPhotoFit);
    renderPreview();
  };
});

document.querySelectorAll('#mAlignSeg .seg-btn').forEach(btn => {
  btn.onclick = () => {
    tapSound();
    currentTextAlign = btn.dataset.val;
    setSegValue('mAlignSeg', currentTextAlign);
    renderPreview();
  };
});

document.querySelectorAll('#mFilterTabs button').forEach(btn => {
  btn.onclick = () => {
    tapSound();
    listFilter = btn.dataset.filter;
    document.querySelectorAll('#mFilterTabs button').forEach(b => b.classList.toggle('active', b === btn));
    renderMine();
  };
});

$('#mPhoto').onchange = e => {
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      rawSourceImg = img;
      const defaultAsp = $('#mPhotoMode').value === 'poster' ? 'poster' : 'card';
      Cropper.open(img, { defaultAspect: defaultAsp });
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
};

$('#mCropOpen').onclick = () => {
  tapSound();
  if (!rawSourceImg) return;
  const defaultAsp = $('#mPhotoMode').value === 'poster' ? 'poster' : 'card';
  Cropper.open(rawSourceImg, { defaultAspect: defaultAsp });
};

$('#cropApply').onclick = () => {
  tapSound();
  photoDataUrl = Cropper.exportCroppedDataUrl();
  const asp = Cropper.getAspectMode();
  if ($('#mPhotoMode').value === 'text') {
    $('#mPhotoMode').value = asp === 'poster' ? 'poster' : 'overlay';
  } else if (asp === 'poster' && $('#mPhotoMode').value !== 'poster') {
    $('#mPhotoMode').value = 'poster';
  }
  Cropper.close();
  updatePhotoUI();
  renderPreview();
  toast('画像をトリミングしました！');
};

$('#mPhotoClear').onclick = () => {
  tapSound();
  photoDataUrl = null;
  rawSourceImg = null;
  $('#mPhoto').value = '';
  $('#mPhotoMode').value = 'text';
  updatePhotoUI();
  renderPreview();
};

$('#mDuplicate').onclick = () => {
  tapSound();
  const copy = formCard();
  currentEditId = 'new';
  $('#mTarget').value = 'new';
  $('#mResetCard').hidden = true;
  if (!copy.subLabel) $('#mSubLabel').value = 'CUSTOM';
  renderPreview();
  toast('現在の設定をコピーしました。編集して保存できます');
};

$('#mTestAnim').onclick = async () => {
  if (busy) return;
  busy = true;
  Snd.init();
  tapSound();
  const c = formCard();
  startCharge();
  await playRevealSequence(c, { isNew: true, isTest: true });
  busy = false;
};

$('#mSave').onclick = () => {
  tapSound();
  if(!$('#mText').value.trim() && !photoDataUrl) return toast('テキストか画像を入力してください');
  const c = formCard();

  if (currentEditId === 'new') {
    c.id = state.nextId++;
    state.custom.push(c);
    if (!save()) { state.custom.pop(); return; }
    currentEditId = c.id;
    toast('ガチャに新しいカードを追加しました！');
  } else {
    const isCustom = state.custom.find(x => x.id === currentEditId);
    if (isCustom) {
      const idx = state.custom.findIndex(x => x.id === currentEditId);
      const prev = state.custom[idx];
      state.custom[idx] = c;
      if (!save()) { state.custom[idx] = prev; return; }
    } else {
      const prev = state.overrides[currentEditId];
      state.overrides[currentEditId] = {
        text: c.text, rarity: c.rarity, style: c.style,
        weight: c.weight, photo: c.photo, photoMode: c.photoMode,
        photoFit: c.photoFit, font: c.font, textColor: c.textColor,
        textAlign: c.textAlign, fontScale: c.fontScale,
        subLabel: c.subLabel, fx: c.fx
      };
      if (!save()) { state.overrides[currentEditId] = prev; return; }
    }
    toast('カードの内容を更新しました！');
  }
  refresh(); renderMine(); renderPreview();
  if(c.weight > 0) Snd.reveal(c);
};

$('#mResetCard').onclick = () => {
  ask('このカードを初期状態に戻しますか？', () => {
    delete state.overrides[currentEditId];
    save(); refresh();
    const def = gachaPool.find(x => x.id === currentEditId);
    if(def) loadCardToMaker(def);
    renderMine();
    toast('初期状態にリセットしました');
  });
};

/* ---------- イベント紐付け ---------- */
$('#pullBtn').onclick=pull;
$('#pack').onclick=pull;
$('#tenBtn').onclick=pullTen;
$('#tenAgain').onclick=pullTen;

$('#dexBtn').onclick=()=>{ tapSound(); $('#dex').hidden=false; renderDex(); };
$('#makerBtn').onclick=()=>{ tapSound(); $('#dex').hidden=true; $('#maker').hidden=false; initMaker(); };
$('#dexMaker').onclick=()=>{ tapSound(); $('#dex').hidden=true; $('#maker').hidden=false; initMaker(); };

document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{
  tapSound();
  $('#'+b.dataset.close).hidden=true;
  FX.clear(); bgmResume();
});

$('#bgmSel').onchange=e=>{
  state.bgm=Number(e.target.value)||0;
  save();
  Snd.init();
  setBgm(state.bgm, true);
  tapSound();
};

$('#soundBtn').onclick=()=>{
  state.muted=!state.muted;
  save();
  syncMute();
  if(!state.muted) tapSound();
};

$('#resetBtn').onclick=()=>ask('図鑑・累計回数・編集データ・自作カードをすべて消します。元に戻せません。',()=>{
  state={count:0,owned:{},custom:[],muted:state.muted,nextId:24,bgm:state.bgm,overrides:{}};
  save(); refresh(); renderDex(); toast('リセットしました');
});

/* ---------- 初期化（画像の自動フォールバック検出） ---------- */
const AUTO_CUTOUT = true;
function cutout(img){
  const k=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*k)), h=Math.max(1,Math.round(img.naturalHeight*k));
  const cv=el('canvas'); cv.width=w; cv.height=h;
  const g=cv.getContext('2d'); g.drawImage(img,0,0,w,h);
  const data=g.getImageData(0,0,w,h), d=data.data;
  const corners=[0,w-1,(h-1)*w,h*w-1].map(p=>p*4);
  if(corners.some(i=>d[i+3]<250)) return null;
  const bg=[0,1,2].map(n=>corners.reduce((s,i)=>s+d[i+n],0)/4);
  const dist=i=>Math.max(Math.abs(d[i]-bg[0]),Math.abs(d[i+1]-bg[1]),Math.abs(d[i+2]-bg[2]));
  if(corners.some(i=>dist(i)>24)) return null;
  const seen=new Uint8Array(w*h), stack=[];
  const visit=p=>{ if(!seen[p] && dist(p*4)<=30){ seen[p]=1; stack.push(p); } };
  for(let x=0;x<w;x++){ visit(x); visit((h-1)*w+x); }
  for(let y=0;y<h;y++){ visit(y*w); visit(y*w+w-1); }
  let removed=0, x0=w, y0=h, x1=0, y1=0;
  while(stack.length){
    const p=stack.pop(), x=p%w; d[p*4+3]=0; removed++;
    if(x>0) visit(p-1); if(x<w-1) visit(p+1); if(p>=w) visit(p-w); if(p<w*(h-1)) visit(p+w);
  }
  if(removed>w*h*.85) return null;
  for(let p=0;p<w*h;p++) if(!seen[p]){ const x=p%w, y=(p-x)/w; x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); }
  g.putImageData(data,0,0);
  const out=el('canvas'); out.width=x1-x0+1; out.height=y1-y0+1;
  out.getContext('2d').drawImage(cv,x0,y0,out.width,out.height,0,0,out.width,out.height);
  return out.toDataURL('image/png');
}

function loadFirstAvailable(names, onSuccess, onFail) {
  const candidates = names.flatMap(n => fileCandidates(n));
  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) { if (onFail) onFail(); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => onSuccess(img);
    img.onerror = () => { idx++; tryNext(); };
    img.src = candidates[idx];
  }
  tryNext();
}

loadFirstAvailable(
  ['HEIF画像.jpeg', 'IMG_4887.jpeg', '被写体.png'],
  (packImg) => {
    let url = packImg.src;
    if(AUTO_CUTOUT){ try{ url=cutout(packImg)||url; }catch(e){} }
    const i = new Image(); i.src = url; i.alt = 'パック';
    $('#packArt').replaceChildren(i);
  },
  () => {
    $('#packArt').innerHTML='<div class="cssPack"><span class="gem">💎</span><strong>LITERA</strong><small>名言収録パック</small></div>';
  }
);

loadFirstAvailable(
  ['D8A01BF8-3749-401D-B9E8-57EA44EDFF6A.png', 'IMG_4887.jpeg'],
  (bgImg) => {
    $('#bg').style.backgroundImage = `url("${bgImg.src}")`;
  }
);

if(TEST){ const b=$('#testBadge'); b.hidden=false; b.textContent=`テスト中：No.${pad(TEST)}固定（保存なし）`; }
syncMute(); refresh();

/* ---------- PWA・オフライン対応 ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => reg.update()).catch(()=>{});
  });
  if (!navigator.onLine) $('#offlineBadge').hidden = false;
  window.addEventListener('offline', () => $('#offlineBadge').hidden = false);
  window.addEventListener('online', () => $('#offlineBadge').hidden = true);
}
