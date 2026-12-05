// stack.js (iOS完全対応・超リッチ演出版)
// 3D厚みペラペラバグ修正・iOS音声ブロック対応・ド派手なドロー演出

// --- 1. iOS対応：音声データのプール ---
// iOSの厳しいブロックを回避するため、タップ時のイベント内で直接再生できるAudioオブジェクトをプール
const audioUrl = 'https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/%E3%82%AB%E3%83%BC%E3%83%89%E3%82%92%E3%82%81%E3%81%8F%E3%82%8B.mp3';
const audioPool = Array.from({length: 8}, () => {
    const a = new Audio(audioUrl);
    a.preload = 'auto';
    return a;
});

// タップ時に確実に音を鳴らす関数
const playEpicSound = () => {
    // 既存アプリのSndが機能していればそれも鳴らす
    if (window.Snd && typeof window.Snd.flip === 'function') window.Snd.flip();
    
    // 自前のプールから空いているAudioを探して鳴らす
    const audio = audioPool.find(a => a.paused || a.ended) || audioPool[0];
    audio.currentTime = 0;
    audio.volume = 1.0;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
        playPromise.catch(e => console.warn('iOS Audio Blocked:', e));
    }
};

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                return resolve();
            }

            // ==========================================
            // 2. コンテナと3D空間の構築（iOS Safariの3Dバグ対策）
            // ==========================================
            // 大外のコンテナ（フェードイン・アウト用）
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.inset = '0';
            overlay.style.zIndex = '2147483647';
            overlay.style.background = 'radial-gradient(circle at 50% 50%, #151525 0%, #000000 100%)';
            overlay.style.opacity = '0';
            overlay.style.transition = 'opacity 0.4s ease';
            overlay.style.touchAction = 'none'; // スクロール完全禁止
            overlay.style.userSelect = 'none';
            overlay.style.webkitUserSelect = 'none';
            document.body.appendChild(overlay);

            // 3Dパースペクティブ用コンテナ（ここにopacityやfilterを入れるとiOSで3Dが死ぬので分ける）
            const scene = document.createElement('div');
            scene.style.position = 'absolute';
            scene.style.inset = '0';
            scene.style.perspective = '1500px';
            scene.style.webkitPerspective = '1500px';
            scene.style.display = 'flex';
            scene.style.justifyContent = 'center';
            scene.style.alignItems = 'center';
            overlay.appendChild(scene);

            // ==========================================
            // 3. パーティクル（火花）用Canvas
            // ==========================================
            const canvas = document.createElement('canvas');
            canvas.style.position = 'absolute';
            canvas.style.inset = '0';
            canvas.style.pointerEvents = 'none';
            canvas.style.zIndex = '9999'; // 最前面
            overlay.appendChild(canvas);
            
            const ctx = canvas.getContext('2d');
            let w = canvas.width = window.innerWidth;
            let h = canvas.height = window.innerHeight;
            
            const particles = [];
            const spawnBurst = (x, y) => {
                for(let i=0; i<60; i++){
                    const angle = Math.random() * Math.PI * 2;
                    const speed = Math.random() * 30 + 10;
                    particles.push({
                        x: x, y: y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 15, // 上に強く弾ける
                        life: 1.0,
                        decay: Math.random() * 0.03 + 0.015,
                        size: Math.random() * 6 + 2,
                        color: Math.random() > 0.3 ? '#ffcc00' : '#ffffff' // 金と白の火花
                    });
                }
            };

            // ==========================================
            // 4. カード束と厚みの構築（手抜きなし）
            // ==========================================
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(72%, 340px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.transformStyle = 'preserve-3d';
            stackArea.style.webkitTransformStyle = 'preserve-3d';
            scene.appendChild(stackArea);

            // iOS 3Dバグ回避：束全体へのdrop-shadowは避け、背後に2Dの偽影を配置
            const fakeShadow = document.createElement('div');
            fakeShadow.style.position = 'absolute';
            fakeShadow.style.inset = '-10%';
            fakeShadow.style.background = 'rgba(0,0,0,0.8)';
            fakeShadow.style.filter = 'blur(40px)';
            fakeShadow.style.transform = 'translateZ(-200px)';
            stackArea.appendChild(fakeShadow);

            const message = document.createElement('div');
            message.innerText = 'スワイプで傾き / タップでめくる';
            message.style.position = 'absolute';
            message.style.bottom = '15%';
            message.style.width = '100%';
            message.style.textAlign = 'center';
            message.style.color = 'rgba(255,255,255,0.7)';
            message.style.fontSize = '15px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.2em';
            message.style.pointerEvents = 'none';
            message.style.animation = 'pulse-opacity-epic 1.5s infinite';
            overlay.appendChild(message);

            const cardWrappers = [];
            const THICKNESS = 8; // 厚みレイヤーの数
            const LAYER_GAP = 1.2; // 1レイヤーごとのピクセル間隔
            
            results.forEach((res, index) => {
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.webkitTransformStyle = 'preserve-3d';
                wrapper.style.zIndex = results.length - index; 
                
                // カードの初期配置
                const depthZ = index * -(THICKNESS * LAYER_GAP + 2); 
                wrapper.style.transform = `translateZ(${depthZ}px)`;
                
                // 表面コンテナ（ここで初めてcontainer-typeを指定し3D崩れを防ぐ）
                const frontSurface = document.createElement('div');
                frontSurface.style.position = 'absolute';
                frontSurface.style.inset = '0';
                frontSurface.style.transform = 'translateZ(1px)';
                frontSurface.style.containerType = 'inline-size'; 
                wrapper.appendChild(frontSurface);

                // カードデザイン実体
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                frontSurface.appendChild(cardDOM);
                
                // ホログラム反射層（超リッチ）
                const shine = document.createElement('div');
                shine.style.position = 'absolute';
                shine.style.inset = '0';
                shine.style.borderRadius = 'min(4.5cqw, 15px)'; 
                shine.style.background = 'linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.9) 45%, rgba(255,255,255,1) 50%, rgba(255,255,255,0.9) 55%, transparent 80%)';
                shine.style.backgroundSize = '300% 300%';
                shine.style.mixBlendMode = 'color-dodge'; 
                shine.style.pointerEvents = 'none';
                shine.style.opacity = '0'; 
                frontSurface.appendChild(shine);
                wrapper.shineElement = shine;

                // 側面の厚み（ペラペラ解消）
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = 'min(4.5cqw, 15px)';
                    layer.style.background = i === THICKNESS ? '#111' : (i % 2 === 0 ? '#ddd' : '#bbb'); // 紙の重なりを表現
                    layer.style.border = '1px solid rgba(0,0,0,0.2)';
                    layer.style.transform = `translateZ(${-i * LAYER_GAP}px)`;
                    
                    if (i === THICKNESS) {
                        layer.style.boxShadow = 'inset 0 0 20px rgba(0,0,0,0.8)';
                    }
                    wrapper.appendChild(layer);
                }

                stackArea.appendChild(wrapper);
                cardWrappers.push(wrapper);
                
                if (typeof window.fit === 'function') {
                    requestAnimationFrame(() => window.fit(cardDOM));
                }
            });

            // ==========================================
            // 5. インタラクション（スワイプ＆タップ）
            // ==========================================
            let currentRotX = 0, currentRotY = 0;
            let targetRotX = 0, targetRotY = 0;
            let isDragging = false;
            let startX = 0, startY = 0, lastX = 0, lastY = 0;
            let dragDistance = 0;

            const handlePointerDown = (e) => {
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                isDragging = true;
                startX = lastX = clientX;
                startY = lastY = clientY;
                dragDistance = 0;
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                // iOSスクロール防止
                e.preventDefault();
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                
                const dx = clientX - lastX;
                const dy = clientY - lastY;
                lastX = clientX;
                lastY = clientY;
                
                dragDistance += Math.sqrt(dx * dx + dy * dy);
                
                targetRotX -= dy * 0.6; 
                targetRotY += dx * 0.6;
                
                targetRotX = Math.max(-65, Math.min(65, targetRotX));
                targetRotY = Math.max(-65, Math.min(65, targetRotY));
            };

            const handlePointerUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                
                if (dragDistance < 15) {
                    drawEpicCard(lastX, lastY);
                } else {
                    targetRotX = 0;
                    targetRotY = 0;
                }
            };

            overlay.addEventListener('mousedown', handlePointerDown);
            window.addEventListener('mousemove', handlePointerMove, {passive: false});
            window.addEventListener('mouseup', handlePointerUp);
            
            overlay.addEventListener('touchstart', handlePointerDown, {passive: false});
            window.addEventListener('touchmove', handlePointerMove, {passive: false});
            window.addEventListener('touchend', handlePointerUp);

            // ==========================================
            // 6. メインループ（描画・カメラシェイク）
            // ==========================================
            let rafId;
            let cameraShakeX = 0;
            let cameraShakeY = 0;
            
            const loop = (time) => {
                if (overlay.style.opacity === '0' && stackArea.children.length === 1) return; // fakeShadowのみになったら
                
                // スワイプによる回転の補間
                const lerpSpeed = isDragging ? 0.3 : 0.08;
                currentRotX += (targetRotX - currentRotX) * lerpSpeed;
                currentRotY += (targetRotY - currentRotY) * lerpSpeed;
                
                // 画面揺れの減衰
                cameraShakeX *= 0.8;
                cameraShakeY *= 0.8;
                
                // フワフワ感
                const floatY = isDragging ? 0 : Math.sin(time / 400) * 12; 
                
                stackArea.style.transform = `
                    translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, 0) 
                    rotateX(${currentRotX}deg) 
                    rotateY(${currentRotY}deg)
                `;

                // 光の連動
                const tiltIntensity = Math.min(1, (Math.abs(currentRotX) + Math.abs(currentRotY)) / 45);
                const bgPosX = 50 + (currentRotY * 1.5);
                const bgPosY = 50 - (currentRotX * 1.5);
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = isDragging ? tiltIntensity : (Math.sin(time/200)*0.2 + 0.1);
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                // パーティクル処理
                ctx.clearRect(0, 0, w, h);
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.8; // 重力
                    p.vx *= 0.92; // 摩擦
                    p.life -= p.decay;
                    
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, p.life);
                    ctx.fillStyle = p.color;
                    ctx.shadowColor = p.color;
                    ctx.shadowBlur = 15;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                    
                    if (p.life <= 0) particles.splice(i, 1);
                }
                
                rafId = requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);

            // ==========================================
            // 7. ド派手なドロー演出（ペリッ → ドーン！）
            // ==========================================
            let currentIndex = 0;
            let isAnimating = false;

            const drawEpicCard = (x, y) => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;
                isAnimating = true;

                const wrapper = cardWrappers[currentIndex];
                
                // --- Phase 1: 溜め（手前に引き寄せられ、激しく光る） ---
                playEpicSound(); // カチッ（またはシュッ）という音
                wrapper.style.transition = 'transform 0.15s ease-out';
                wrapper.style.transform = `translate3d(0, 0, 150px) scale(1.1)`; // 手前に浮く
                
                if(wrapper.shineElement) {
                    wrapper.shineElement.style.transition = 'opacity 0.1s, background-position 0.1s';
                    wrapper.shineElement.style.opacity = '1';
                    wrapper.shineElement.style.backgroundPosition = '50% 50%';
                }

                // --- Phase 2: 爆発＆飛翔（画面外へ吹っ飛ぶ） ---
                setTimeout(() => {
                    playEpicSound(); // もう一度鳴らして勢いを出す
                    
                    // カメラシェイクとパーティクル大爆発
                    cameraShakeX = (Math.random() - 0.5) * 80;
                    cameraShakeY = (Math.random() - 0.5) * 80;
                    spawnBurst(x || w/2, y || h/2);

                    // 限界突破の吹っ飛びアニメーション
                    wrapper.style.transition = 'transform 0.6s cubic-bezier(0.1, 1.2, 0.2, 1), opacity 0.3s ease-in 0.2s';
                    // 左上に向かって、強烈に回転しながら飛んでいく
                    wrapper.style.transform = `translate3d(-180vw, -120vh, 1000px) rotateY(-180deg) rotateX(60deg) rotateZ(-40deg) scale(2.5)`;
                    wrapper.style.opacity = '0';
                    
                    currentIndex++;
                    setTimeout(() => { isAnimating = false; }, 180); // 連続ドロー間隔
                    
                    // 全て引き終わった時の終了処理
                    if (currentIndex >= cardWrappers.length) {
                        message.style.opacity = '0';
                        setTimeout(() => {
                            overlay.style.opacity = '0';
                            setTimeout(() => {
                                cancelAnimationFrame(rafId);
                                window.removeEventListener('mousemove', handlePointerMove);
                                window.removeEventListener('mouseup', handlePointerUp);
                                window.removeEventListener('touchmove', handlePointerMove);
                                window.removeEventListener('touchend', handlePointerUp);
                                if (document.body.contains(overlay)) document.body.removeChild(overlay);
                                resolve(); 
                            }, 400); 
                        }, 700); // 最後の余韻
                    }
                }, 150); // 溜めの時間
            };

            window.addEventListener('resize', () => {
                w = canvas.width = window.innerWidth;
                h = canvas.height = window.innerHeight;
            });

            setTimeout(() => { overlay.style.opacity = '1'; }, 50);
        });
    }
};

// CSSキーフレーム
if (!document.getElementById('stack-animations-epic')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-epic';
    style.innerHTML = `
    @keyframes pulse-opacity-epic {
        0% { opacity: 0.3; transform: scale(0.98); }
        50% { opacity: 1; transform: scale(1.02); }
        100% { opacity: 0.3; transform: scale(0.98); }
    }
    `;
    document.head.appendChild(style);
}
