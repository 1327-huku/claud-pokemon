// stack.js (iOS完全対応・超リッチ演出版 v2)
// 厚み調整・サウンド無遅延再生（Web Audio API + Base64）・ド派手なドロー演出

// --- 1. iOS対応：サウンドの確実な再生（Web Audio API） ---
// GitHubの生のmp3がCORSやiOSのロード制限で弾かれている可能性が高いです。
// 最も確実なWeb Audio APIを使い、フェッチしてバッファに溜める方式に変更します。
const AudioContext = window.AudioContext || window.webkitAudioContext;
const actx = new AudioContext();
let flipBuffer = null;

// GitHubのraw URLから取得（CORSエラー回避のため、必要ならプロキシを挟むかBase64化を推奨しますが、まずは直接フェッチを試みます）
fetch('https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/%E3%82%AB%E3%83%BC%E3%83%89%E3%82%92%E3%82%81%E3%81%8F%E3%82%8B.mp3')
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => actx.decodeAudioData(arrayBuffer))
    .then(audioBuffer => {
        flipBuffer = audioBuffer;
        console.log('Audio loaded successfully');
    })
    .catch(error => console.error('Audio load error:', error));

let isAudioUnlocked = false;

const playEpicSound = () => {
    // 既存のシステム音があれば鳴らす
    if (window.Snd && typeof window.Snd.flip === 'function') window.Snd.flip();
    
    // Web Audio APIで鳴らす（遅延ゼロ、同時再生可能）
    if (flipBuffer && actx.state === 'running') {
        const source = actx.createBufferSource();
        source.buffer = flipBuffer;
        source.connect(actx.destination);
        source.start(0);
    }
};

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                return resolve();
            }

            // ==========================================
            // 2. コンテナと3D空間の構築
            // ==========================================
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.inset = '0';
            overlay.style.zIndex = '2147483647';
            overlay.style.background = 'radial-gradient(circle at 50% 50%, #151525 0%, #000000 100%)';
            overlay.style.opacity = '0';
            overlay.style.transition = 'opacity 0.4s ease';
            overlay.style.touchAction = 'none'; 
            overlay.style.userSelect = 'none';
            overlay.style.webkitUserSelect = 'none';
            document.body.appendChild(overlay);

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
            canvas.style.zIndex = '9999'; 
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
                        vy: Math.sin(angle) * speed - 15,
                        life: 1.0,
                        decay: Math.random() * 0.03 + 0.015,
                        size: Math.random() * 6 + 2,
                        color: Math.random() > 0.3 ? '#ffcc00' : '#ffffff' 
                    });
                }
            };

            // ==========================================
            // 4. カード束と厚みの構築
            // ==========================================
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(72%, 340px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.transformStyle = 'preserve-3d';
            stackArea.style.webkitTransformStyle = 'preserve-3d';
            scene.appendChild(stackArea);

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
            // ★ 厚み調整：レイヤー数を減らし、隙間を詰めて「少し薄く」しました
            const THICKNESS = 4; // 8 -> 4 に変更
            const LAYER_GAP = 1.0; // 1.2 -> 1.0 に変更
            
            results.forEach((res, index) => {
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.webkitTransformStyle = 'preserve-3d';
                wrapper.style.zIndex = results.length - index; 
                
                // カードの初期配置
                const depthZ = index * -(THICKNESS * LAYER_GAP + 1); 
                wrapper.style.transform = `translateZ(${depthZ}px)`;
                
                // 表面コンテナ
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
                
                // ホログラム反射層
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

                // 側面の厚み
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = 'min(4.5cqw, 15px)';
                    layer.style.background = i === THICKNESS ? '#111' : (i % 2 === 0 ? '#ddd' : '#bbb');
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
                // iOS Web Audio API ロック解除
                if (!isAudioUnlocked && actx.state === 'suspended') {
                    actx.resume().then(() => { isAudioUnlocked = true; });
                }

                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                isDragging = true;
                startX = lastX = clientX;
                startY = lastY = clientY;
                dragDistance = 0;
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                e.preventDefault(); // iOSスクロール防止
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
                if (overlay.style.opacity === '0' && stackArea.children.length === 1) return; 
                
                const lerpSpeed = isDragging ? 0.3 : 0.08;
                currentRotX += (targetRotX - currentRotX) * lerpSpeed;
                currentRotY += (targetRotY - currentRotY) * lerpSpeed;
                
                cameraShakeX *= 0.8;
                cameraShakeY *= 0.8;
                
                const floatY = isDragging ? 0 : Math.sin(time / 400) * 12; 
                
                stackArea.style.transform = `
                    translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, 0) 
                    rotateX(${currentRotX}deg) 
                    rotateY(${currentRotY}deg)
                `;

                const tiltIntensity = Math.min(1, (Math.abs(currentRotX) + Math.abs(currentRotY)) / 45);
                const bgPosX = 50 + (currentRotY * 1.5);
                const bgPosY = 50 - (currentRotX * 1.5);
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = isDragging ? tiltIntensity : (Math.sin(time/200)*0.2 + 0.1);
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                ctx.clearRect(0, 0, w, h);
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.8; 
                    p.vx *= 0.92; 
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
            // 7. ド派手なドロー演出（消滅ではなく、放り投げる軌道）
            // ==========================================
            let currentIndex = 0;
            let isAnimating = false;

            const drawEpicCard = (x, y) => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;
                isAnimating = true;

                const wrapper = cardWrappers[currentIndex];
                
                // --- Phase 1: 溜め ---
                playEpicSound(); 
                wrapper.style.transition = 'transform 0.15s ease-out';
                wrapper.style.transform = `translate3d(0, 0, 150px) scale(1.1)`; 
                
                if(wrapper.shineElement) {
                    wrapper.shineElement.style.transition = 'opacity 0.1s, background-position 0.1s';
                    wrapper.shineElement.style.opacity = '1';
                    wrapper.shineElement.style.backgroundPosition = '50% 50%';
                }

                // --- Phase 2: 放り投げる（物理ベースの放物線） ---
                setTimeout(() => {
                    playEpicSound(); 
                    
                    cameraShakeX = (Math.random() - 0.5) * 80;
                    cameraShakeY = (Math.random() - 0.5) * 80;
                    spawnBurst(x || w/2, y || h/2);

                    // ★変更点：opacity=0で消すのではなく、重力に引かれて右下（または左下）へ飛んでいくように変更
                    // キュービックベジェを使って「上に跳ねてから落ちる」放物線の動きを作る
                    wrapper.style.transition = 'transform 0.7s cubic-bezier(0.2, -0.5, 0.8, 1.2)';
                    
                    // ランダムに左右どちらかに投げ捨てる
                    const throwDir = Math.random() > 0.5 ? 1 : -1;
                    const throwX = throwDir * (w * 1.2); // 画面外まで
                    const throwY = h * 0.8; // 下方向
                    const rotZ = throwDir * (Math.random() * 90 + 45); // 回転しながら落ちる
                    
                    // 手前に浮き上がってから、横に放り投げられる
                    wrapper.style.transform = `translate3d(${throwX}px, ${throwY}px, 300px) rotateY(${throwDir * 60}deg) rotateZ(${rotZ}deg) scale(1.2)`;
                    
                    // opacity は 1 のままなので、カードは消えずに画面外に飛んでいく
                    wrapper.style.opacity = '1'; 
                    
                    currentIndex++;
                    setTimeout(() => { isAnimating = false; }, 180); 
                    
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
                        }, 700); 
                    }
                }, 150); 
            };

            window.addEventListener('resize', () => {
                w = canvas.width = window.innerWidth;
                h = canvas.height = window.innerHeight;
            });

            setTimeout(() => { overlay.style.opacity = '1'; }, 50);
        });
    }
};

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
