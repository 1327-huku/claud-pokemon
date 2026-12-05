'use strict';
/* =========================================================
   ポケポケ風 10枚束 3Dめくり演出 (stack.js)
   ========================================================= */
const CardStack = (() => {
  let resolveCurrent = null;
  const container = document.createElement('div');
  container.id = 'stackContainer';
  Object.assign(container.style, {
    position: 'fixed', inset: '0', zIndex: '45',
    background: 'radial-gradient(ellipse at 50% 45%,rgba(30,28,80,.93),rgba(3,3,16,.98))',
    display: 'none', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    touchAction: 'none', perspective: '1200px'
  });

  // UI要素
  const uiTop = document.createElement('div');
  Object.assign(uiTop.style, {
    position: 'absolute', top: 'calc(env(safe-area-inset-top) + 20px)', width: '100%',
    display: 'flex', justifyContent: 'center', gap: '8px', zIndex: '50'
  });
  const counter = document.createElement('div');
  Object.assign(counter.style, {
    padding: '6px 16px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.3)',
    borderRadius: '99px', fontSize: '14px', fontWeight: 'bold', color: '#fff',
    backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)'
  });
  uiTop.appendChild(counter);

  const uiBottom = document.createElement('div');
  Object.assign(uiBottom.style, {
    position: 'absolute', bottom: 'calc(env(safe-area-inset-bottom) + 30px)', width: '100%',
    display: 'flex', justifyContent: 'center', zIndex: '50'
  });
  const skipBtn = document.createElement('button');
  skipBtn.textContent = 'スキップ ⏩';
  Object.assign(skipBtn.style, {
    padding: '12px 24px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)',
    borderRadius: '99px', fontSize: '14px', fontWeight: 'bold', color: '#fff', cursor: 'pointer'
  });
  uiBottom.appendChild(skipBtn);

  // 束のラッパー
  const holder = document.createElement('div');
  Object.assign(holder.style, {
    position: 'relative', width: 'min(70%,300px,40vh)', aspectRatio: '63/88',
    transformStyle: 'preserve-3d', transition: 'transform 0.1s ease-out'
  });

  container.appendChild(uiTop);
  container.appendChild(holder);
  container.appendChild(uiBottom);
  document.body.appendChild(container);

  let cards = [];
  let currentIndex = 0;
  let domNodes = [];

  // 音周り
  let noiseNode = null;
  function startDragSound() {
    if (!Snd.ctx || state.muted) return;
    try {
      if (Snd.ctx.state !== 'running') Snd.ctx.resume();
      if (!Snd.noiseBuf) {
        const len = Snd.ctx.sampleRate;
        const buf = Snd.ctx.createBuffer(1, len, Snd.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i=0; i<len; i++) data[i] = Math.random()*2-1;
        Snd.noiseBuf = buf;
      }
      const src = Snd.ctx.createBufferSource();
      src.buffer = Snd.noiseBuf;
      src.loop = true;
      const f = Snd.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 4000; f.Q.value = 1.5;
      const g = Snd.ctx.createGain();
      g.gain.value = 0.05; // 小さめの摩擦音
      src.connect(f); f.connect(g); g.connect(Snd.master);
      src.start(0);
      noiseNode = { src, gain: g };
    } catch(e){}
  }
  function stopDragSound() {
    if (noiseNode) {
      try { noiseNode.src.stop(); } catch(e){}
      noiseNode = null;
    }
  }
  function playSwipeSound() {
    Snd.play('カードをめくる.mp3', { vol: 1.5, track: false });
  }

  // 側面の光り方定義
  const edgeColors = {
    emperor: 'linear-gradient(90deg, #ffd34d, #fff3b0, #ff5a3c, #ffd34d)',
    gold: 'linear-gradient(90deg, #ffd34d, #fff6c0, #ffae00, #ffd34d)',
    rainbow: 'linear-gradient(90deg, #ff7ad9, #ffd36e, #8dff9e, #6ee7ff, #a58bff, #ff7ad9)',
    psycho: 'linear-gradient(90deg, #ff0030, #8a0015, #ff6b7d, #ff0030)',
    taunt: 'repeating-linear-gradient(45deg, #7a00c8 0 4px, #eaff00 4px 8px)',
    horror: '#fff', // 擬態
    dasa: '#8a5a2e',
    silver: '#e6eaf2' // N標準
  };

  function updateCounter() {
    counter.innerHTML = '';
    for(let i=0; i<cards.length; i++) {
      const dot = document.createElement('span');
      dot.textContent = '●';
      dot.style.color = i < currentIndex ? 'rgba(255,255,255,0.2)' : (i === currentIndex ? '#fff' : 'rgba(255,255,255,0.6)');
      dot.style.margin = '0 2px';
      dot.style.fontSize = i === currentIndex ? '16px' : '12px';
      dot.style.transition = 'all 0.2s';
      counter.appendChild(dot);
    }
  }

  function buildStack(results) {
    cards = results;
    currentIndex = 0;
    holder.innerHTML = '';
    domNodes = [];

    // Z軸に積み重ねる (10枚目が一番下: Z=-9px, 1枚目が一番上: Z=0px)
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i].c;
      const wrap = document.createElement('div');
      Object.assign(wrap.style, {
        position: 'absolute', inset: '0',
        transformStyle: 'preserve-3d',
        transform: `translateZ(${-i * 1.5}px)`, // 1枚あたり1.5pxの厚み
        transition: 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.3s'
      });

      // 実体 (makeCard)
      const el = window.makeCard(c);
      window.fit(el); // テキストサイズ調整
      el.style.pointerEvents = 'none';
      el.style.boxShadow = i === cards.length - 1 ? '0 10px 30px rgba(0,0,0,0.8)' : 'none'; // 一番下だけ影
      wrap.appendChild(el);

      // 厚み (側面) 表現のためのエッジレイヤー (右と下)
      const eColor = edgeColors[c.style] || edgeColors.silver;
      
      const rightEdge = document.createElement('div');
      Object.assign(rightEdge.style, {
        position: 'absolute', right: '0', top: '2%', bottom: '2%', width: '2px',
        transformOrigin: 'right', transform: 'rotateY(90deg)',
        background: eColor, backgroundSize: '200% 100%',
        boxShadow: c.rarity !== 'N' && c.rarity !== 'N.K' ? '0 0 4px ' + (c.style==='rainbow'?'#fff':'#ffd34d') : 'none'
      });
      if(c.style === 'rainbow' || c.style === 'gold' || c.style === 'emperor') {
        rightEdge.style.animation = 'sweep 2s linear infinite';
      }

      const bottomEdge = document.createElement('div');
      Object.assign(bottomEdge.style, {
        position: 'absolute', left: '2%', right: '2%', bottom: '0', height: '2px',
        transformOrigin: 'bottom', transform: 'rotateX(-90deg)',
        background: eColor, backgroundSize: '200% 100%'
      });

      wrap.appendChild(rightEdge);
      wrap.appendChild(bottomEdge);

      holder.appendChild(wrap);
      domNodes.unshift({ wrap, card: el, data: cards[i], isFlipped: false });
    }
    updateCounter();
  }

  // ポインター操作
  let drag = false;
  let startX = 0, startY = 0;
  let currentX = 0, currentY = 0;
  let holderRotX = 0, holderRotY = 0;
  let animFrame = 0;

  function loop() {
    if (!container.hidden && !drag && currentIndex < domNodes.length) {
      // アイドル時のゆっくりした揺れ
      const t = performance.now();
      holderRotX += (Math.sin(t/1000)*3 - holderRotX) * 0.05;
      holderRotY += (Math.cos(t/1300)*4 - holderRotY) * 0.05;
      holder.style.transform = `rotateX(${holderRotX}deg) rotateY(${holderRotY}deg)`;
    }
    animFrame = requestAnimationFrame(loop);
  }

  container.addEventListener('pointerdown', e => {
    if (e.target === skipBtn) return;
    if (currentIndex >= domNodes.length) return;
    drag = true;
    startX = e.clientX; startY = e.clientY;
    currentX = e.clientX; currentY = e.clientY;
    try { container.setPointerCapture(e.pointerId); } catch(_) {}
    startDragSound();
  });

  container.addEventListener('pointermove', e => {
    if (!drag || currentIndex >= domNodes.length) return;
    currentX = e.clientX; currentY = e.clientY;
    const dx = currentX - startX;
    const dy = currentY - startY;

    // 束全体のチルト (大きくドラッグするほど傾く)
    holderRotX = -dy * 0.15;
    holderRotY = dx * 0.15;
    // 制限
    holderRotX = Math.max(-45, Math.min(45, holderRotX));
    holderRotY = Math.max(-60, Math.min(60, holderRotY));
    
    holder.style.transform = `rotateX(${holderRotX}deg) rotateY(${holderRotY}deg)`;

    // トップのカードを指に追従させる
    const topNode = domNodes[currentIndex];
    const cardDx = dx * 0.8;
    const cardDy = dy * 0.8;
    const rotZ = dx * 0.05; // 少し扇状に回る
    
    topNode.wrap.style.transition = 'none'; // ドラッグ中は即時反映
    topNode.wrap.style.transform = `translateZ(0px) translate(${cardDx}px, ${cardDy}px) rotateZ(${rotZ}deg)`;
    
    // こすれ音のピッチ変化
    if(noiseNode && Math.abs(dx) > 10) {
      noiseNode.gain.value = Math.min(0.2, 0.05 + Math.abs(dx)/1000);
    }
  });

  async function flipCurrentCard(dx, dy) {
    if (currentIndex >= domNodes.length) return;
    const topNode = domNodes[currentIndex];
    topNode.isFlipped = true;
    
    playSwipeSound();
    
    // 飛んでいくアニメーション
    const dirX = dx > 0 ? 1 : -1;
    topNode.wrap.style.transition = 'transform 0.5s cubic-bezier(0.1, 0.9, 0.2, 1), opacity 0.4s';
    topNode.wrap.style.transform = `translateZ(50px) translate(${dirX * window.innerWidth * 0.8}px, ${dy}px) rotateZ(${dirX * 45}deg)`;
    topNode.wrap.style.opacity = '0';

    currentIndex++;
    updateCounter();

    // 次のカードがある場合、一番上になるのでZ軸を0にする
    if (currentIndex < domNodes.length) {
      const nextNode = domNodes[currentIndex];
      nextNode.wrap.style.transition = 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)';
      nextNode.wrap.style.transform = `translateZ(0px)`;
      
      const c = nextNode.data.c;
      // レアなら音と光
      setTimeout(() => {
        Snd.reveal(c);
        if (c.style === 'emperor' || c.fx === 'god' || c.style === 'rainbow' || c.style === 'gold') {
           const [a1, a2] = AURA[c.style] || AURA.silver;
           container.style.background = `radial-gradient(ellipse at 50% 45%, ${a1}, rgba(3,3,16,0.98))`;
           setTimeout(()=> container.style.background = 'radial-gradient(ellipse at 50% 45%,rgba(30,28,80,.93),rgba(3,3,16,.98))', 800);
        }
      }, 150);

      // カットイン割り込み
      if (c.fx === 'god') {
        drag = false; // 操作ロック
        await window.godSequence();
      } else if (c.fx === 'fake') {
        drag = false;
        window.showBands();
        await new Promise(r => setTimeout(r, 1450));
      } else if (c.fx === 'horror') {
        drag = false;
        await window.horrorSequence();
        container.style.display = 'flex'; // ホラー後は再表示
      }
    } else {
      // 終了
      setTimeout(finish, 600);
    }
  }

  container.addEventListener('pointerup', e => {
    if (!drag) return;
    drag = false;
    stopDragSound();
    
    if (currentIndex >= domNodes.length) return;

    const dx = currentX - startX;
    const dy = currentY - startY;

    // フリック/スワイプ判定 (横に一定距離移動したか)
    if (Math.abs(dx) > window.innerWidth * 0.2 || Math.hypot(dx,dy) > 150) {
      flipCurrentCard(dx, dy);
    } else {
      // 戻る
      const topNode = domNodes[currentIndex];
      topNode.wrap.style.transition = 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
      topNode.wrap.style.transform = `translateZ(0px) translate(0px, 0px) rotateZ(0deg)`;
      holderRotX = 0; holderRotY = 0;
    }
  });

  skipBtn.onclick = () => {
    Snd.tap();
    finish();
  };

  function finish() {
    cancelAnimationFrame(animFrame);
    stopDragSound();
    container.style.display = 'none';
    if (resolveCurrent) resolveCurrent();
  }

  return {
    run: async (results) => {
      return new Promise(resolve => {
        resolveCurrent = resolve;
        buildStack(results);
        container.style.display = 'flex';
        container.style.opacity = '0';
        // フェードイン
        requestAnimationFrame(() => {
          container.style.transition = 'opacity 0.4s';
          container.style.opacity = '1';
        });
        animFrame = requestAnimationFrame(loop);
      });
    }
  };
})();
