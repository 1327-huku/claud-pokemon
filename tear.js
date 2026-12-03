'use strict';
/* =========================================================
   パックを指で破る演出
   index.html の Snd（音）と FX（粒子）を利用します
   ========================================================= */
window.Tear = (() => {
  /* ---- 調整ポイント ---- */
  const LINE = 0.14;       // 裂ける位置（パック上端からの割合）
  const GOAL = 0.9;        // ここまでなぞると開封
  const REACH = 0.28;      // 指が先に進める幅（端から順になぞらせるため）

  const css = `
  #tear{position:absolute;inset:0;z-index:25;touch-action:none;overflow:hidden}
  #tear .dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 48%,rgba(35,30,90,.72),rgba(3,3,18,.95));transition:opacity .5s;animation:tearIn .25s ease-out}
  #tear canvas{position:absolute;pointer-events:none}
  #tearOver{inset:0;width:100%;height:100%}
  #tearPack{filter:drop-shadow(0 20px 22px rgba(0,0,0,.6))}
  #tearPack.enter{animation:tearPackIn .4s cubic-bezier(.2,1.4,.4,1)}
  #tearPack.escalate{animation:packEscalate 1.15s cubic-bezier(.5,0,.8,.4) forwards}
  #tearMsg{position:absolute;top:calc(env(safe-area-inset-top) + 26px);width:100%;text-align:center;font-size:17px;letter-spacing:.12em;text-shadow:0 0 12px #7fd4ff,0 2px 4px #000;pointer-events:none}
  #tearBtns{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 20px);display:flex;justify-content:center;gap:12px}
  #tearBtns button{padding:11px 20px;font-size:13px}
  #tear.gone .dim{opacity:0}
  #tear.gone #tearMsg,#tear.gone #tearBtns{visibility:hidden}
  #app.tearing #packZone,#app.tearing #top,#app.tearing #bottom,#app.tearing #title,#app.tearing #tenBtn{visibility:hidden}
  @keyframes tearIn{from{opacity:0}}
  @keyframes tearPackIn{from{transform:scale(.6) translateY(30px);opacity:0}}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

  let root, body, over, bg, og, msg;
  let tex, box, line, W, H, dpr;
  let p, shown, dir, dragging, phase, flap, raf, done, lastX, lastRip, lastStep, t0, openedAt;

  /* ---------- パックの絵柄を用意 ---------- */
  function drawnPack() {
    const c = document.createElement('canvas'); c.width = 600; c.height = 880;
    const g = c.getContext('2d');
    g.beginPath(); g.moveTo(0, 26);
    for (let i = 1; i <= 20; i++) g.lineTo(i * 30, i % 2 ? 0 : 26);
    g.lineTo(600, 854);
    for (let i = 19; i >= 0; i--) g.lineTo(i * 30, i % 2 ? 880 : 854);
    g.closePath(); g.clip();
    const grad = g.createLinearGradient(0, 0, 600, 880);
    [['#1b2370', 0], ['#6a3fd1', .38], ['#e8b84b', .7], ['#23123f', 1]].forEach(([col, at]) => grad.addColorStop(at, col));
    g.fillStyle = grad; g.fillRect(0, 0, 600, 880);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath(); g.moveTo(90, 0); g.lineTo(230, 0); g.lineTo(40, 880); g.lineTo(-100, 880); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.shadowColor = '#000'; g.shadowBlur = 14;
    g.font = '120px serif'; g.fillText('💎', 300, 340);
    g.font = '800 90px Cinzel, serif'; g.fillText('LITERA', 300, 500);
    g.font = '700 34px sans-serif'; g.fillText('名 言 収 録 パ ッ ク', 300, 580);
    return c;
  }
  /* 画像の透明な余白を除いた範囲を測る */
  function texture() {
    const img = document.querySelector('#packArt img');
    const src = img && img.complete && img.naturalWidth ? img : drawnPack();
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    const k = Math.min(1, 900 / Math.max(sw, sh));
    const c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    const g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height);
    let x0 = 0, y0 = 0, x1 = c.width - 1, y1 = c.height - 1, left = 0, right = 1;
    try {
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const solid = (x, y) => d[(y * c.width + x) * 4 + 3] > 40;
      let a = c.width, b = c.height, e = -1, f = -1;
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2)
        if (solid(x, y)) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); }
      if (e > a && f > b) { x0 = a; y0 = b; x1 = e; y1 = f; }
      const ly = Math.round(y0 + (y1 - y0) * LINE);
      let l = -1, r = -1;
      for (let x = x0; x <= x1; x++) if (solid(x, ly)) { if (l < 0) l = x; r = x; }
      if (r > l) { left = (l - x0) / (x1 - x0); right = (r - x0) / (x1 - x0); }
    } catch (e) { /* 読み取れない環境では画像全体を使う */ }
    return { c, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, left, right };
  }

  /* ---------- 配置 ---------- */
  function layout() {
    const dprNow = Math.min(devicePixelRatio || 1, 2); dpr = dprNow;
    W = root.clientWidth; H = root.clientHeight;
    const aspect = tex.w / tex.h;
    const h = Math.min(H * .62, W * .76 / aspect), w = h * aspect;
    box = { x: (W - w) / 2, y: H * .5 - h / 2, w, h };
    body.width = Math.round(w * dpr); body.height = Math.round(h * dpr);
    Object.assign(body.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: h + 'px' });
    over.width = Math.round(W * dpr); over.height = Math.round(H * dpr);
    // ギザギザの裂け目（パック内の座標）
    const y = h * LINE, a = w * tex.left, b = w * tex.right, n = 44;
    line = { y, a, b, pts: [] };
    for (let i = 0; i <= n; i++) line.pts.push([a + (b - a) * i / n, y + (i % 2 ? 1 : -1) * h * .004 + (Math.random() - .5) * h * .009]);
    line.pts[0][0] = -4; line.pts[n][0] = w + 4;
  }
  /* 裂け目より上（top）か下を切り抜いてパックを描く */
  function piece(g, top, from, to) {
    const edge = top ? -10 : box.h + 10;
    g.save();
    g.beginPath(); g.rect(from, -20, to - from, box.h + 40); g.clip();
    g.beginPath(); g.moveTo(-10, edge);
    g.lineTo(-10, line.pts[0][1]);
    line.pts.forEach(q => g.lineTo(q[0], q[1] + (top ? .6 : -.6)));
    g.lineTo(box.w + 10, line.pts[line.pts.length - 1][1]);
    g.lineTo(box.w + 10, edge);
    g.closePath(); g.clip();
    g.drawImage(tex.c, tex.x, tex.y, tex.w, tex.h, 0, 0, box.w, box.h);
    g.restore();
  }
  const cutX = v => dir > 0 ? line.a + (line.b - line.a) * v : line.b - (line.b - line.a) * v;
  const hue = v => v < .3 ? '#2ea8ff' : v < .55 ? '#ff3355' : v < .8 ? '#ffcb2e' : '#8dfff0';
  const lineAt = x => line.pts.reduce((best, q) => Math.abs(q[0] - x) < Math.abs(best[0] - x) ? q : best)[1];

  /* ---------- 描画 ---------- */
  function render(now) {
    raf = requestAnimationFrame(render);
    const time = (now - t0) / 1000;
    shown += (p - shown) * .45;
    const v = shown, x = cutX(v);

    bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.clearRect(0, 0, box.w, box.h);
    piece(bg, false, -10, box.w + 10);
    if (phase === 'tear') {
      if (v < .002) piece(bg, true, -10, box.w + 10);
      else if (dir > 0) piece(bg, true, x, box.w + 10);
      else piece(bg, true, -10, x);
    }
    // ホログラムの照り返し
    bg.save(); bg.globalCompositeOperation = 'source-atop';
    const sx = ((time * .55) % 2 - .5) * box.w;
    const sh = bg.createLinearGradient(sx - 60, 0, sx + 60, 60);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.3)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    bg.fillStyle = sh; bg.fillRect(0, 0, box.w, box.h); bg.restore();

    og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, W, H);
    if (root.classList.contains('gone')) return;
    og.save(); og.translate(box.x, box.y);

    // 裂け目から漏れる光
    if (v > .01) {
      const from = dir > 0 ? line.a : x, to = dir > 0 ? x : line.b;
      const color = hue(v), rise = box.h * (.1 + v * .32) * (phase === 'tear' ? 1 : 1.9);
      og.save(); og.globalCompositeOperation = 'lighter';
      const beam = og.createLinearGradient(0, line.y, 0, line.y - rise);
      beam.addColorStop(0, color); beam.addColorStop(1, 'rgba(0,0,0,0)');
      og.fillStyle = beam; og.globalAlpha = .55 + Math.sin(time * 22) * .08;
      og.beginPath(); og.moveTo(from, line.y); og.lineTo(to, line.y);
      og.lineTo(to + rise * .35, line.y - rise); og.lineTo(from - rise * .35, line.y - rise); og.fill();
      for (let i = 0; i < 7; i++) {            // 光の筋
        const rx = from + (to - from) * (i + .5) / 7, lean = (rx - box.w / 2) * .55 + Math.sin(time * 3 + i) * 12;
        og.globalAlpha = .25 + .2 * Math.sin(time * 7 + i * 2);
        og.beginPath(); og.moveTo(rx - 3, line.y); og.lineTo(rx + 3, line.y);
        og.lineTo(rx + lean + 9, line.y - rise * 1.5); og.lineTo(rx + lean - 9, line.y - rise * 1.5); og.fill();
      }
      og.globalAlpha = 1; og.shadowColor = color; og.shadowBlur = 24; og.lineJoin = 'round';
      [[7, color], [2.5, '#fff']].forEach(([width, c]) => {
        og.lineWidth = width; og.strokeStyle = c; og.beginPath(); let first = true;
        line.pts.forEach(q => {
          const qx = Math.max(line.a, Math.min(line.b, q[0]));
          if (qx >= from - 1 && qx <= to + 1) { first ? og.moveTo(qx, q[1]) : og.lineTo(qx, q[1]); first = false; }
        });
        og.stroke();
      });
      og.restore();
    }

    if (phase === 'tear' && v >= .002) {      // めくれていく上部
      const py = lineAt(x), angle = dir * (.1 + v * .3);
      og.save(); og.translate(x, py); og.rotate(angle); og.translate(-x, -py - v * 5);
      og.shadowColor = 'rgba(0,0,0,.45)'; og.shadowBlur = 10;
      dir > 0 ? piece(og, true, -10, x) : piece(og, true, x, box.w + 10);
      og.restore();
    } else if (phase === 'fly') {             // 飛んでいく上部
      flap.x += flap.vx; flap.y += flap.vy; flap.vy += .75; flap.r += flap.vr;
      og.save(); og.translate(box.w / 2 + flap.x, line.y / 2 + flap.y); og.rotate(flap.r); og.translate(-box.w / 2, -line.y / 2);
      piece(og, true, -10, box.w + 10); og.restore();
    }

    if (phase === 'tear') {
      if (p < .02) guide(time);
      else {                                   // 指先の輝き
        const gx = x, gy = lineAt(x), r = dragging ? 38 : 22 + Math.sin(time * 6) * 6;
        const glow = og.createRadialGradient(gx, gy, 0, gx, gy, r);
        glow.addColorStop(0, '#fff'); glow.addColorStop(.3, hue(v)); glow.addColorStop(1, 'rgba(0,0,0,0)');
        og.globalCompositeOperation = 'lighter'; og.fillStyle = glow;
        og.beginPath(); og.arc(gx, gy, r, 0, 7); og.fill();
      }
    }
    og.restore();
  }
  function guide(time) {
    const y = line.y, k = (time % 1.7) / 1.7, e = Math.min(1, k * 1.25);
    og.save();
    og.setLineDash([9, 7]); og.lineDashOffset = -time * 34; og.lineWidth = 3;
    og.strokeStyle = '#fff'; og.shadowColor = '#4fd2ff'; og.shadowBlur = 12;
    og.beginPath(); og.moveTo(line.a, y); og.lineTo(line.b, y); og.stroke();
    og.setLineDash([]);
    og.globalAlpha = k > .85 ? (1 - k) / .15 : Math.min(1, k * 7);
    og.font = '38px sans-serif'; og.textAlign = 'center'; og.textBaseline = 'top';
    og.fillText('👆', line.a + (line.b - line.a) * (e * e * (3 - 2 * e)), y + 2);
    og.restore();
  }

  /* ---------- 操作 ---------- */
  const local = e => { const r = root.getBoundingClientRect(); return { x: e.clientX - r.left - box.x, y: e.clientY - r.top - box.y }; };
  function down(e) {
    if (phase !== 'tear' || e.target.closest('button')) return;
    const q = local(e);
    if (Math.abs(q.y - line.y) > Math.max(70, box.h * .2) && p < .02) return;
    if (p < .02) dir = q.x < box.w / 2 ? 1 : -1;
    dragging = true; lastX = q.x;
    try { root.setPointerCapture(e.pointerId); } catch (_) {}
    advance(q, e);
  }
  function move(e) { if (dragging && phase === 'tear') advance(local(e), e); }
  function up() { dragging = false; }
  function advance(q, e) {
    const reach = (dir > 0 ? q.x - line.a : line.b - q.x) / (line.b - line.a);
    const moved = Math.abs(q.x - lastX); lastX = q.x;
    // 端から順に進める。素早いスワイプは、今の裂け目より手前から来ていれば認める
    const from = reach - moved / (line.b - line.a);
    if (reach <= p || from > p + REACH) return;
    const next = Math.min(1, reach);
    rip(next - p, next);
    p = next;
    const r = root.getBoundingClientRect();
    FX.spark(r.left + box.x + cutX(p), r.top + box.y + lineAt(cutX(p)), [hue(p), '#fff'], 5);
    if (p >= GOAL) complete();
  }
  function rip(amount, v) {
    const now = performance.now();
    if (now - lastRip > 32) {
      lastRip = now;
      Snd.noise({ dur: .07, vol: Math.min(.6, .2 + amount * 3), f: 1800 + v * 4200 + Math.random() * 900, q: .8, att: .002 });
      Snd.noise({ dur: .025, vol: .35, f: 5500, type: 'highpass', att: .001 });
    }
    const step = Math.floor(v * 4);
    if (step > lastStep) {                    // 光の色が変わる合図
      lastStep = step;
      Snd.tone([523, 659, 784, 1047][Math.min(3, step - 1)], { dur: .35, vol: .16, type: 'triangle', rev: true });
      if (navigator.vibrate) navigator.vibrate(18);
    }
  }
  function complete() {
    if (phase !== 'tear') return;
    phase = 'fly'; dragging = false; p = 1;
    root.querySelector('#tearBtns').style.visibility = 'hidden';
    msg.textContent = '';
    flap = { x: 0, y: 0, r: 0, vx: dir * 7, vy: -13, vr: dir * .11 };
    Snd.noise({ dur: .35, vol: .75, f: 5200, to: 700, q: .6, att: .002, rev: true });
    Snd.tone(150, { dur: .4, vol: .6, to: 40 });
    if (navigator.vibrate) navigator.vibrate(50);
    const r = root.getBoundingClientRect();
    for (let i = 0; i <= 6; i++) FX.spark(r.left + box.x + line.a + (line.b - line.a) * i / 6, r.top + box.y + line.y, ['#fff', '#ffe27a', '#8dfff0'], 12);
    const finish = done; done = null;
    setTimeout(() => finish(true), 520);
  }
  /* ボタンで開ける（なぞれない時用） */
  function auto() {
    if (phase !== 'tear' || performance.now() - openedAt < 250) return;
    if (p < .02) dir = 1;
    const step = () => {
      if (phase !== 'tear' || dragging) return;
      const next = Math.min(1, p + .06);
      rip(next - p, next); p = next;
      const r = root.getBoundingClientRect();
      FX.spark(r.left + box.x + cutX(p), r.top + box.y + line.y, [hue(p), '#fff'], 4);
      p >= GOAL ? complete() : setTimeout(step, 24);
    };
    step();
  }

  /* ---------- 公開する操作 ---------- */
  function close() {
    if (!root) return;
    cancelAnimationFrame(raf);
    removeEventListener('resize', layout);
    root.remove(); root = null;
    document.getElementById('app').classList.remove('tearing');
  }
  /* 破り終えたら true、やめたら false。true の後は close() まで画面に残る */
  function run({ label = '' } = {}) {
    close();
    root = document.createElement('section'); root.id = 'tear';
    root.innerHTML = `<div class="dim"></div><canvas id="tearPack" class="enter"></canvas><canvas id="tearOver"></canvas>
      <div id="tearMsg"></div>
      <div id="tearBtns"><button class="glass" data-act="cancel">やめる</button><button class="glass" data-act="auto">ワンタップで開ける</button></div>`;
    const app = document.getElementById('app');
    app.append(root); app.classList.add('tearing');
    body = root.querySelector('#tearPack'); over = root.querySelector('#tearOver'); msg = root.querySelector('#tearMsg');
    bg = body.getContext('2d'); og = over.getContext('2d');
    msg.textContent = label + '線にそって指で破る';
    body.addEventListener('animationend', e => { if (e.animationName === 'tearPackIn') body.classList.remove('enter'); });

    tex = texture(); layout();
    p = shown = 0; dir = 1; dragging = false; phase = 'tear'; lastRip = 0; lastStep = 0;
    t0 = openedAt = performance.now();
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.querySelector('[data-act=auto]').onclick = auto;
    addEventListener('resize', layout);
    raf = requestAnimationFrame(render);

    return new Promise(resolve => {
      done = resolve;
      root.querySelector('[data-act=cancel]').onclick = () => {
        if (phase !== 'tear' || performance.now() - openedAt < 250) return;
        done = null; Snd.tap(); close(); resolve(false);
      };
    });
  }
  /* 開いたパックを光らせて、カード出現へつなぐ */
  function charge() {
    if (!root) return false;
    root.classList.add('gone');
    body.classList.remove('enter'); body.classList.add('escalate');
    return true;
  }

  return { run, charge, close };
})();

