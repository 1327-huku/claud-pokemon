// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック演出を超リッチに提供するモジュール

// --- 音声データの確実な事前ロードとプール（スマホの厳しいロック対策） ---
const audioPool = [];
const POOL_SIZE = 7; // 連打対応のために複数用意
const audioUrl = 'https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/%E3%82%AB%E3%83%BC%E3%83%89%E3%82%92%E3%82%81%E3%81%8F%E3%82%8B.mp3';

// HTMLAudioElementを使って確実にロードさせる
for (let i = 0; i < POOL_SIZE; i++) {
    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audioPool.push(audio);
}

let isAudioUnlocked = false;
const unlockAudio = () => {
    if (isAudioUnlocked) return;
    isAudioUnlocked = true;
    // 初回タップ時に一斉にミュート再生してブラウザの音声ロックを解除
    audioPool.forEach(a => {
        a.muted = true;
        a.play().then(() => {
            a.pause();
            a.currentTime = 0;
            a.muted = false;
        }).catch(() => {});
    });
};

const playFlipSound = () => {
    // プールの中から再生可能な（空いている）Audioを探して鳴らす
    const audio = audioPool.find(a => a.paused || a.ended) || audioPool[0];
    audio.currentTime = 0;
    audio.play().catch(e => console.warn('Audio play blocked:', e));
};

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                resolve();
                return;
            }

            // ==========================================
            // 演出用コンテナの構築
            // ==========================================
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.inset = '0';
            container.style.background = 'radial-gradient(circle at 50% 40%, #1e1e2d 0%, #030305 100%)';
            container.style.zIndex = '2147483647';
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.4s ease-out';
            container.style.touchAction = 'none'; // スマホでのスクロールを完全防止
            container.style.userSelect = 'none';
            container.style.perspective = '1500px'; 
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
                constructor(x, y, isBurst = false) {
                    this.x = x; this.y = y;
                    const angle = Math.random() * Math.PI * 2;
                    // バースト時（めくった瞬間）は派手に散らす
                    const speed = isBurst ? Math.random() * 25 + 10 : Math.random() * 5 + 1;
                    this.vx = Math.cos(angle) * speed;
                    this.vy = Math.sin(angle) * speed - (isBurst ? 8 : 2); 
                    this.life = 1.0;
                    this.decay = isBurst ? (Math.random() * 0.03 + 0.02) : (Math.random() * 0.01 + 0.005);
                    this.size = Math.random() * 4 + 2;
                    this.color = Math.random() > 0.4 ? '#ffea70' : '#ffffff'; 
                }
                update() {
                    this.x += this.vx;
                    this.y += this.vy;
                    this.vy += 0.5; // 重力
                    this.vx *= 0.9;  // 空気抵抗
                    this.life -= this.decay;
                }
                draw(ctx) {
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, this.life);
                    ctx.fillStyle = this.color;
                    ctx.shadowColor = this.color;
                    ctx.shadowBlur = 12;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            const spawnParticles = (x, y, count) => {
                for(let i=0; i<count; i++){
                    particles.push(new Particle(x, y, true));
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
            // 3D空間を維持する設定
            stackArea.style.transformStyle = 'preserve-3d';
            // 束全体のダイナミックな影
            stackArea.style.filter = 'drop-shadow(0 40px 50px rgba(0,0,0,0.9))';
            container.appendChild(stackArea);

            const message = document.createElement('div');
            message.innerText = 'スワイプで傾きを確認 / タップでめくる';
            message.style.color = 'rgba(255,255,255,0.7)';
            message.style.marginTop = '120px';
            message.style.fontSize = '14px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.2em';
            message.style.pointerEvents = 'none';
            message.style.textShadow = '0 0 15px rgba(255,255,255,0.6)';
            message.style.animation = 'pulse-opacity-rich 2s infinite';
            container.appendChild(message);

            const cardWrappers = [];
            const THICKNESS = 6; // 1枚あたりの層の数
            const LAYER_GAP = 1.2; // 層の隙間（これで厚みを表現）
            
            results.forEach((res, index) => {
                // 1. 3D回転と軌道を制御する大枠ラッパー
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.zIndex = results.length - index; 
                
                // カードの初期配置（奥に向かって整列）
                const depthZ = index * -(THICKNESS * LAYER_GAP + 2); 
                wrapper.style.transform = `translate3d(0px, 0px, ${depthZ}px)`;
                
                // 2. 表面デザイン用コンテナ（文字サイズの最適化のためここで container-type を設定）
                const frontSurface = document.createElement('div');
                frontSurface.style.position = 'absolute';
                frontSurface.style.inset = '0';
                frontSurface.style.transform = 'translateZ(1px)';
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
                // 角丸はカードデザインに合わせて少し丸める（コンテナクエリやvwで可変に）
                shine.style.borderRadius = 'min(4.5cqw, 15px)'; 
                shine.style.background = 'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.8) 45%, rgba(255,255,255,1) 50%, transparent 55%)';
                shine.style.backgroundSize = '200% 200%';
                shine.style.mixBlendMode = 'color-dodge'; 
                shine.style.pointerEvents = 'none';
                shine.style.opacity = '0'; 
                shine.style.transition = 'opacity 0.2s';
                frontSurface.appendChild(shine);
                wrapper.shineElement = shine;

                // 4. 側面（厚み）の生成
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = 'min(4.5cqw, 15px)';
                    // 側面の質感（複数枚重なっているようにシマシマにする）
                    layer.style.background = i === THICKNESS 
                        ? '#222' 
                        : (i % 2 === 0 ? '#f0f0f0' : '#d0d0d0');
                    layer.style.border = '1px solid rgba(0,0,0,0.15)';
                    layer.style.transform = `translateZ(${-i * LAYER_GAP}px)`;
                    
                    if (i === THICKNESS) {
                        layer.style.boxShadow = '0 15px 30px rgba(0,0,0,0.7), inset 0 0 8px rgba(0,0,0,0.5)';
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
                unlockAudio(); // 音声ロック解除
                isDragging = true;
                startX = lastX = e.clientX;
                startY = lastY = e.clientY;
                dragDistance = 0;
                container.style.cursor = 'grabbing';
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                const dx = e.clientX - lastX;
                const dy = e.clientY - lastY;
                lastX = e.clientX;
                lastY = e.clientY;
                
                dragDistance += Math.sqrt(dx * dx + dy * dy);
                
                // ドラッグで傾きを制御
                targetRotX -= dy * 0.6; 
                targetRotY += dx * 0.6;
                
                targetRotX = Math.max(-60, Math.min(60, targetRotX));
                targetRotY = Math.max(-60, Math.min(60, targetRotY));
            };

            const handlePointerUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                container.style.cursor = 'pointer';
                
                // ドラッグ距離が短い場合はタップとしてドロー処理へ
                if (dragDistance < 15) {
                    drawNextCard(e.clientX, e.clientY);
                } else {
                    // スワイプ終了時はゆっくり正面に戻る
                    targetRotX = 0;
                    targetRotY = 0;
                }
            };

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
            
            const loop = (time) => {
                if (container.style.opacity === '0' && stackArea.children.length === 0) return;
                
                // ★修正箇所：ドラッグ中も常に傾きを更新し、指に吸い付くようにする
                const lerpSpeed = isDragging ? 0.3 : 0.1;
                currentRotX += (targetRotX - currentRotX) * lerpSpeed;
                currentRotY += (targetRotY - currentRotY) * lerpSpeed;
                
                cameraShakeX *= 0.75;
                cameraShakeY *= 0.75;
                
                // フワフワ浮遊感とタップ時の押し込み
                const floatY = isDragging ? 0 : Math.sin(time / 500) * 10; 
                const pushZ = isDragging ? -40 : 0; 
                
                stackArea.style.transform = `
                    translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, ${pushZ}px) 
                    rotateX(${currentRotX}deg) 
                    rotateY(${currentRotY}deg)
                `;

                // ホログラム（Shine）の連動計算
                const tiltIntensity = Math.min(1, (Math.abs(currentRotX) + Math.abs(currentRotY)) / 40);
                const bgPosX = 50 + (currentRotY * 1.5);
                const bgPosY = 50 - (currentRotX * 1.5);
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = isDragging ? tiltIntensity : (Math.sin(time/300)*0.2 + 0.2);
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                // パーティクル描画
                ctx.clearRect(0, 0, width, height);
                // 常時漂う小さな光
                if (Math.random() < 0.1) particles.push(new Particle(Math.random() * width, height + 10));
                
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

            const drawNextCard = (x, y) => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;
                isAnimating = true;

                // 1. サウンドの確実な再生
                playFlipSound();
                
                // 2. 画面揺れ＆タップ位置からパーティクル大爆発
                cameraShakeX = (Math.random() - 0.5) * 60;
                cameraShakeY = (Math.random() - 0.5) * 60;
                spawnParticles(x || width/2, y || height/2, 40);

                const wrapper = cardWrappers[currentIndex];
                
                // 3. ドローアニメーションを超立体的に
                wrapper.style.transition = 'transform 0.6s cubic-bezier(0.2, 1.2, 0.3, 1), opacity 0.5s ease-in 0.1s';
                // 手前に大きく迫ってから、左手前へ飛んで消える軌道
                wrapper.style.transform = `translate3d(-60vw, -30vh, 800px) rotateY(-70deg) rotateX(20deg) rotateZ(-30deg) scale(1.6)`;
                wrapper.style.opacity = '0';
                
                // 引いたカードがキラッと光る
                if(wrapper.shineElement) {
                    wrapper.shineElement.style.transition = 'opacity 0.2s';
                    wrapper.shineElement.style.opacity = '1';
                }
                
                currentIndex++;
                setTimeout(() => { isAnimating = false; }, 150); 
                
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
                    }, 600); 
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
        50% { opacity: 1; transform: scale(1.02); }
        100% { opacity: 0.4; transform: scale(0.98); }
    }
    `;
    document.head.appendChild(style);
}
