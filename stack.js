// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック演出を超リッチに提供するモジュール

// --- 音声データの事前ロード（Web Audio APIによる無遅延・連打対応） ---
let flipAudioBuffer = null;
const AudioContext = window.AudioContext || window.webkitAudioContext;
const actx = new AudioContext();

fetch('https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/%E3%82%AB%E3%83%BC%E3%83%89%E3%82%92%E3%82%81%E3%81%8F%E3%82%8B.mp3')
    .then(res => res.arrayBuffer())
    .then(data => actx.decodeAudioData(data))
    .then(buffer => { flipAudioBuffer = buffer; })
    .catch(e => console.warn('Audio preload failed:', e));

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                resolve();
                return;
            }

            // iOS等での音声ロック解除用フラグ
            let isAudioUnlocked = false;

            // ==========================================
            // 演出用コンテナの構築
            // ==========================================
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.inset = '0';
            container.style.background = 'radial-gradient(circle at 50% 40%, #2a2a3e 0%, #050508 100%)';
            container.style.zIndex = '2147483647';
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.4s ease-out';
            container.style.touchAction = 'none'; 
            container.style.userSelect = 'none';
            container.style.perspective = '1200px'; 
            container.style.overflow = 'hidden';
            document.body.appendChild(container);

            // ==========================================
            // パーティクル（キラキラ効果）用Canvas
            // ==========================================
            const canvas = document.createElement('canvas');
            canvas.style.position = 'absolute';
            canvas.style.inset = '0';
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.pointerEvents = 'none';
            canvas.style.zIndex = '10'; // カードより手前
            container.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            let width = canvas.width = window.innerWidth;
            let height = canvas.height = window.innerHeight;
            
            const particles = [];
            class Particle {
                constructor(x, y) {
                    this.x = x; this.y = y;
                    const angle = Math.random() * Math.PI * 2;
                    const speed = Math.random() * 18 + 5;
                    this.vx = Math.cos(angle) * speed;
                    this.vy = Math.sin(angle) * speed - 5; // 少し上に向かって弾ける
                    this.life = 1.0;
                    this.decay = Math.random() * 0.02 + 0.015;
                    this.size = Math.random() * 5 + 3;
                    this.color = Math.random() > 0.5 ? '#ffd700' : '#ffffff'; // 金と白
                }
                update() {
                    this.x += this.vx;
                    this.y += this.vy;
                    this.vy += 0.8; // 重力
                    this.vx *= 0.92; // 空気抵抗
                    this.life -= this.decay;
                }
                draw(ctx) {
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, this.life);
                    ctx.fillStyle = this.color;
                    ctx.shadowColor = this.color;
                    ctx.shadowBlur = 15;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            const spawnParticles = () => {
                for(let i=0; i<35; i++){
                    particles.push(new Particle(width/2, height/2));
                }
            };

            // ==========================================
            // カード束とライティングの構築
            // ==========================================
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(70%, 320px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.pointerEvents = 'none'; 
            // 3D空間を維持する設定（ここにcontainer-typeを入れると平面に潰れるので注意）
            stackArea.style.transformStyle = 'preserve-3d';
            // 束全体の影
            stackArea.style.filter = 'drop-shadow(0 30px 40px rgba(0,0,0,0.9))';
            container.appendChild(stackArea);

            const message = document.createElement('div');
            message.innerText = 'スワイプで傾きを確認 / タップでめくる';
            message.style.color = 'rgba(255,255,255,0.8)';
            message.style.marginTop = '90px';
            message.style.fontSize = '14px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.15em';
            message.style.pointerEvents = 'none';
            message.style.textShadow = '0 2px 10px rgba(255,255,255,0.4)';
            message.style.animation = 'pulse-opacity-rich 2s ease-in-out infinite';
            container.appendChild(message);

            const cardWrappers = [];
            const THICKNESS = 6; // 束の厚み（1枚あたりのpx）
            const GAP = 1.0;     
            
            results.forEach((res, index) => {
                // 1. 3D回転を制御するラッパー（厚みを維持するためコンテナタイプは設定しない）
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.zIndex = results.length - index; 
                
                // カードの初期配置（奥に向かって整列）
                const depthZ = index * -(THICKNESS + GAP); 
                wrapper.style.transform = `translate3d(0px, 0px, ${depthZ}px)`;
                wrapper.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.2), opacity 0.4s ease-out';

                // 2. 表面デザイン用コンテナ（文字サイズの最適化のためにここで container-type を設定）
                const frontSurface = document.createElement('div');
                frontSurface.style.position = 'absolute';
                frontSurface.style.inset = '0';
                frontSurface.style.transform = 'translateZ(1px)'; // 側面レイヤーより1px前に
                frontSurface.style.containerType = 'inline-size'; 
                wrapper.appendChild(frontSurface);

                // カードデザインの実体
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                frontSurface.appendChild(cardDOM);
                
                // 3. ダイナミックライティング（ホログラム・ハイライト層）
                const shine = document.createElement('div');
                shine.style.position = 'absolute';
                shine.style.inset = '0';
                shine.style.borderRadius = '8cqw'; 
                shine.style.background = 'linear-gradient(115deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.6) 45%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0) 55%)';
                shine.style.backgroundSize = '250% 250%';
                shine.style.backgroundPosition = '100% 100%';
                shine.style.mixBlendMode = 'color-dodge'; // よりキラキラ光らせる
                shine.style.pointerEvents = 'none';
                shine.style.opacity = '0'; 
                shine.style.transition = 'opacity 0.3s';
                frontSurface.appendChild(shine);
                wrapper.shineElement = shine;

                // 4. 側面（厚み）の生成
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = '8cqw'; 
                    // 側面の質感（束が重なっているような色合い）
                    layer.style.background = i === THICKNESS 
                        ? '#555' 
                        : '#dcdcdc';
                    layer.style.border = '1px solid rgba(0,0,0,0.05)';
                    layer.style.transform = `translateZ(${-i}px)`;
                    
                    if (i === THICKNESS) {
                        layer.style.boxShadow = '0 12px 24px rgba(0,0,0,0.7), inset 0 0 10px rgba(0,0,0,0.3)';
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
            // ポインターイベント（タップ＆スワイプ判定）
            // ==========================================
            let currentRotX = 0; 
            let currentRotY = 0;
            let targetRotX = 0;
            let targetRotY = 0;
            
            let isDragging = false;
            let startX = 0, startY = 0;
            let lastX = 0, lastY = 0;
            let dragDistance = 0;

            const handlePointerDown = (e) => {
                // 音声コンテキストのロック解除
                if (!isAudioUnlocked) {
                    if (actx.state === 'suspended') actx.resume();
                    isAudioUnlocked = true;
                }

                isDragging = true;
                startX = lastX = e.clientX;
                startY = lastY = e.clientY;
                dragDistance = 0;
                container.style.cursor = 'grabbing';

                // タップした瞬間に少し束が沈み込む演出（押し込み感）
                stackArea.style.transform = `translateZ(-30px) rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                const dx = e.clientX - lastX;
                const dy = e.clientY - lastY;
                lastX = e.clientX;
                lastY = e.clientY;
                
                dragDistance += Math.sqrt(dx * dx + dy * dy);
                
                // ドラッグで傾きを制御
                targetRotX -= dy * 0.5; 
                targetRotY += dx * 0.5;
                
                targetRotX = Math.max(-55, Math.min(55, targetRotX));
                targetRotY = Math.max(-55, Math.min(55, targetRotY));
            };

            const handlePointerUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                container.style.cursor = 'pointer';
                
                // ドラッグ距離が短い（15px未満）場合はタップとしてドロー処理へ
                if (dragDistance < 15) {
                    drawNextCard();
                } else {
                    // スワイプ終了時はゆっくり正面に戻る
                    targetRotX = 0;
                    targetRotY = 0;
                }
            };

            // pointerイベントでPC・スマホ両対応
            container.addEventListener('pointerdown', handlePointerDown);
            window.addEventListener('pointermove', handlePointerMove);
            window.addEventListener('pointerup', handlePointerUp);
            window.addEventListener('pointercancel', handlePointerUp);

            // ==========================================
            // メインレンダリングループ
            // ==========================================
            let rafId;
            let cameraShakeX = 0;
            let cameraShakeY = 0;
            
            const triggerShake = () => {
                cameraShakeX = (Math.random() - 0.5) * 50;
                cameraShakeY = (Math.random() - 0.5) * 50;
            };

            const loop = (time) => {
                if (container.style.opacity === '0' && stackArea.children.length === 0) return;
                
                currentRotX += (targetRotX - currentRotX) * 0.12;
                currentRotY += (targetRotY - currentRotY) * 0.12;
                
                cameraShakeX *= 0.75;
                cameraShakeY *= 0.75;
                
                // フワフワ浮遊感
                const floatY = Math.sin(time / 600) * 12; 
                
                if (!isDragging) {
                    stackArea.style.transform = `
                        translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, 0) 
                        rotateX(${currentRotX}deg) 
                        rotateY(${currentRotY}deg)
                    `;
                }

                // ホログラム（Shine）の連動計算
                const tiltIntensity = Math.min(1, (Math.abs(currentRotX) + Math.abs(currentRotY)) / 30);
                // 光の反射位置を計算
                const bgPosX = 50 + (currentRotY * 1.5);
                const bgPosY = 50 - (currentRotX * 1.5);
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = tiltIntensity;
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                // パーティクル描画
                ctx.clearRect(0, 0, width, height);
                for (let i = particles.length - 1; i >= 0; i--) {
                    particles[i].update();
                    particles[i].draw(ctx);
                    if (particles[i].life <= 0) particles.splice(i, 1);
                }
                
                rafId = requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);

            // ==========================================
            // カードを引くアクション
            // ==========================================
            let currentIndex = 0;
            let isAnimating = false;

            const drawNextCard = () => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;
                isAnimating = true;

                // 1. 指定音源をWeb Audio APIで直接再生（無遅延）
                if (flipAudioBuffer && actx.state === 'running') {
                    const source = actx.createBufferSource();
                    source.buffer = flipAudioBuffer;
                    source.connect(actx.destination);
                    source.start(0);
                } else if (window.Snd && typeof window.Snd.flip === 'function') {
                    window.Snd.flip(); // フォールバック
                }
                
                // 2. 画面揺れ＆パーティクル
                triggerShake();
                spawnParticles();

                const wrapper = cardWrappers[currentIndex];
                
                // 3. ドロー時の改良アニメーション
                // 一瞬だけ上に「ペリッ」と引っ張られてから、左へシュッと飛んでいく
                wrapper.style.transition = 'transform 0.5s cubic-bezier(0.3, 1.2, 0.2, 1), opacity 0.3s ease-in 0.1s';
                wrapper.style.transform = `translate3d(-100vw, -30vh, 500px) rotateY(-60deg) rotateX(15deg) rotateZ(-20deg) scale(1.4)`;
                wrapper.style.opacity = '0';
                
                currentIndex++;
                setTimeout(() => { isAnimating = false; }, 180); 
                
                if (currentIndex >= cardWrappers.length) {
                    message.style.opacity = '0';
                    setTimeout(() => {
                        container.style.opacity = '0';
                        setTimeout(() => {
                            cancelAnimationFrame(rafId);
                            window.removeEventListener('pointermove', handlePointerMove);
                            window.removeEventListener('pointerup', handlePointerUp);
                            window.removeEventListener('pointercancel', handlePointerUp);
                            if (document.body.contains(container)) {
                                document.body.removeChild(container);
                            }
                            resolve(); 
                        }, 400); 
                    }, 500); 
                }
            };

            window.addEventListener('resize', () => {
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
            });

            setTimeout(() => { container.style.opacity = '1'; }, 50);
        });
    }
};

if (!document.getElementById('stack-animations-rich')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-rich';
    style.innerHTML = `
    @keyframes pulse-opacity-rich {
        0% { opacity: 0.4; transform: scale(0.98); }
        50% { opacity: 1; transform: scale(1); }
        100% { opacity: 0.4; transform: scale(0.98); }
    }
    `;
    document.head.appendChild(style);
}
