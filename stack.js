// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック演出を超リッチに提供するモジュール

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                resolve();
                return;
            }

            // ==========================================
            // 1. 音源のセットアップ（AudioPoolで連打対応）
            // ==========================================
            class AudioPool {
                constructor(src, size = 10) {
                    this.pool = [];
                    for(let i=0; i<size; i++){
                        let a = new Audio(src);
                        a.volume = 0.8;
                        this.pool.push(a);
                    }
                    this.idx = 0;
                }
                play() {
                    const a = this.pool[this.idx];
                    a.currentTime = 0;
                    a.play().catch(e => console.warn('Audio play blocked:', e));
                    this.idx = (this.idx + 1) % this.pool.length;
                }
            }
            // ご指定のGitHub音源をURLエンコードして指定
            const flipSoundUrl = 'https://raw.githubusercontent.com/1327-huku/claud-pokemon/main/%E3%82%AB%E3%83%BC%E3%83%89%E3%82%92%E3%82%81%E3%81%8F%E3%82%8B.mp3';
            const flipAudio = new AudioPool(flipSoundUrl, 10);

            // ==========================================
            // 2. 演出用コンテナの構築
            // ==========================================
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.inset = '0';
            // リッチな背景（放射状のグラデーション）
            container.style.background = 'radial-gradient(circle at 50% 50%, #1a1a2e 0%, #000000 100%)';
            container.style.zIndex = '2147483647';
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.4s ease-out';
            container.style.touchAction = 'none'; 
            container.style.userSelect = 'none';
            container.style.perspective = '1500px'; 
            container.style.overflow = 'hidden';
            document.body.appendChild(container);

            // ==========================================
            // 3. パーティクル（紙吹雪/火花）用Canvas
            // ==========================================
            const canvas = document.createElement('canvas');
            canvas.style.position = 'absolute';
            canvas.style.inset = '0';
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.pointerEvents = 'none';
            canvas.style.zIndex = '10'; // カードの手前
            container.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            let width = canvas.width = window.innerWidth;
            let height = canvas.height = window.innerHeight;
            
            const particles = [];
            class Particle {
                constructor(x, y) {
                    this.x = x; this.y = y;
                    const angle = Math.random() * Math.PI * 2;
                    const speed = Math.random() * 15 + 5;
                    this.vx = Math.cos(angle) * speed;
                    this.vy = Math.sin(angle) * speed;
                    this.life = 1.0;
                    this.decay = Math.random() * 0.02 + 0.015;
                    this.size = Math.random() * 6 + 2;
                    this.color = `hsl(${Math.random() * 60 + 40}, 100%, 70%)`; // 金色〜黄色系
                }
                update() {
                    this.x += this.vx;
                    this.y += this.vy;
                    this.vy += 0.5; // 重力
                    this.vx *= 0.95; // 空気抵抗
                    this.life -= this.decay;
                }
                draw(ctx) {
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, this.life);
                    ctx.fillStyle = this.color;
                    ctx.shadowColor = this.color;
                    ctx.shadowBlur = 10;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            const spawnParticles = () => {
                for(let i=0; i<40; i++){
                    particles.push(new Particle(width/2, height/2));
                }
            };

            // ==========================================
            // 4. カード束とライティングの構築
            // ==========================================
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(66%, 300px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.pointerEvents = 'none'; 
            stackArea.style.transformStyle = 'preserve-3d';
            // 束全体の影（距離によってボケ具合が変わる）
            stackArea.style.filter = 'drop-shadow(0 20px 30px rgba(0,0,0,0.8))';
            container.appendChild(stackArea);

            const message = document.createElement('div');
            message.innerText = 'スワイプで傾きを確認 / タップでめくる';
            message.style.color = 'rgba(255,255,255,0.7)';
            message.style.marginTop = '80px';
            message.style.fontSize = '14px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.15em';
            message.style.pointerEvents = 'none';
            message.style.textShadow = '0 2px 10px rgba(255,255,255,0.3)';
            message.style.animation = 'pulse-opacity-rich 2s ease-in-out infinite';
            container.appendChild(message);

            const cardWrappers = [];
            const THICKNESS = 5; // 束の分厚さの解像度
            const GAP = 1.0;     // 1枚ごとの隙間
            
            results.forEach((res, index) => {
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.containerType = 'inline-size'; 
                wrapper.style.zIndex = results.length - index; 
                
                // カードの初期配置（奥に向かって整列）
                const depthZ = index * -(THICKNESS + GAP); 
                wrapper.style.transform = `translate3d(0px, 0px, ${depthZ}px)`;
                
                // 物理ベースのスワイプアウト用トランジション
                wrapper.style.transition = 'transform 0.5s cubic-bezier(0.2, 0.9, 0.1, 1.1), opacity 0.4s ease-out, filter 0.4s';

                // --- 表面デザイン ---
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                cardDOM.style.transform = 'translateZ(1px)'; // 厚みより前に
                
                // --- ダイナミックライティング（ハイライト）層 ---
                const shine = document.createElement('div');
                shine.style.position = 'absolute';
                shine.style.inset = '0';
                shine.style.borderRadius = '8cqw'; // カードの角丸に合わせる
                shine.style.background = 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0) 100%)';
                shine.style.mixBlendMode = 'overlay';
                shine.style.pointerEvents = 'none';
                shine.style.opacity = '0'; // 傾けた時だけ光る
                shine.style.transition = 'opacity 0.2s';
                cardDOM.appendChild(shine);
                
                // wrapperにshine要素を紐付けて後で操作できるようにする
                wrapper.shineElement = shine;

                wrapper.appendChild(cardDOM);

                // --- 側面（厚み）の生成 ---
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = '8cqw'; 
                    // 側面の質感（銀ホイルのような微細なグラデーション）
                    layer.style.background = i === THICKNESS 
                        ? 'linear-gradient(to bottom, #888, #555)' 
                        : '#e2e2e2';
                    layer.style.border = '1px solid rgba(255,255,255,0.1)';
                    layer.style.transform = `translateZ(${-i}px)`;
                    
                    // 最背面のレイヤーにのみ立体的な影
                    if (i === THICKNESS) {
                        layer.style.boxShadow = '0 10px 20px rgba(0,0,0,0.6), inset 0 0 10px rgba(0,0,0,0.2)';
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
            // 5. 慣性物理ベースのタッチ＆スワイプ処理
            // ==========================================
            // "10連最初は正面"
            let currentRotX = 0; 
            let currentRotY = 0;
            let targetRotX = 0;
            let targetRotY = 0;
            
            // マウス/タッチの状態管理
            let isDragging = false;
            let startX = 0, startY = 0;
            let lastX = 0, lastY = 0;
            let dragDistance = 0;
            let dragStartTime = 0;

            const handlePointerDown = (e) => {
                isDragging = true;
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                startX = lastX = clientX;
                startY = lastY = clientY;
                dragDistance = 0;
                dragStartTime = performance.now();
                container.style.cursor = 'grabbing';
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                
                const dx = clientX - lastX;
                const dy = clientY - lastY;
                lastX = clientX;
                lastY = clientY;
                
                dragDistance += Math.sqrt(dx * dx + dy * dy);
                
                // "ゆっくりスワイプすると傾き"
                // ドラッグ量に応じてターゲット角度を更新（感度調整）
                targetRotX -= dy * 0.4; 
                targetRotY += dx * 0.4;
                
                // 傾きすぎを防止（最大60度）
                targetRotX = Math.max(-60, Math.min(60, targetRotX));
                targetRotY = Math.max(-60, Math.min(60, targetRotY));
            };

            const handlePointerUp = (e) => {
                isDragging = false;
                container.style.cursor = 'pointer';
                const dragDuration = performance.now() - dragStartTime;
                
                // タップ判定：移動距離が10px未満、かつタップ時間が300ms未満なら「タップ」
                if (dragDistance < 10 && dragDuration < 300) {
                    drawNextCard();
                } else {
                    // スワイプ終了時：ゆっくりと正面に戻る（重力を感じる演出）
                    targetRotX = 0;
                    targetRotY = 0;
                }
            };

            // イベントリスナーの登録
            container.addEventListener('mousedown', handlePointerDown);
            window.addEventListener('mousemove', handlePointerMove);
            window.addEventListener('mouseup', handlePointerUp);
            
            container.addEventListener('touchstart', handlePointerDown, {passive: false});
            window.addEventListener('touchmove', handlePointerMove, {passive: false});
            window.addEventListener('touchend', handlePointerUp);

            // ==========================================
            // 6. メインレンダリングループ (requestAnimationFrame)
            // ==========================================
            let rafId;
            let cameraShakeX = 0;
            let cameraShakeY = 0;
            
            const triggerShake = () => {
                cameraShakeX = (Math.random() - 0.5) * 40;
                cameraShakeY = (Math.random() - 0.5) * 40;
            };

            const loop = (time) => {
                if (container.style.opacity === '0' && stackArea.children.length === 0) return;
                
                // 慣性（スプリング）をかけて現在角度をターゲット角度に近づける
                // 指を離した時も滑らかに正面に戻る
                currentRotX += (targetRotX - currentRotX) * 0.08;
                currentRotY += (targetRotY - currentRotY) * 0.08;
                
                // カメラシェイクの減衰
                cameraShakeX *= 0.8;
                cameraShakeY *= 0.8;
                
                // 待機時のフワフワ浮遊感
                const floatY = Math.sin(time / 600) * 10; 
                
                // 束全体の適用
                stackArea.style.transform = `
                    translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, 0) 
                    rotateX(${currentRotX}deg) 
                    rotateY(${currentRotY}deg)
                `;

                // ハイライト（Shine）の連動
                // 傾きが大きいほど光り、角度によって光の筋が移動する
                const tiltIntensity = Math.min(1, (Math.abs(currentRotX) + Math.abs(currentRotY)) / 40);
                const bgPosX = 50 + currentRotY;
                const bgPosY = 50 - currentRotX;
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = tiltIntensity;
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                // パーティクルCanvasの描画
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
            // 7. カードを引く（めくる）アクション
            // ==========================================
            let currentIndex = 0;
            let isAnimating = false;

            const drawNextCard = () => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;

                // 1. 指定の音源を再生
                flipAudio.play();
                
                // 2. 画面揺れ＆パーティクル発生
                triggerShake();
                spawnParticles();

                isAnimating = true;
                setTimeout(() => { isAnimating = false; }, 150); // 連続引きのクールタイム

                const wrapper = cardWrappers[currentIndex];
                
                // 3. ドロー時の超リッチな飛翔アニメーション
                // 手前に大きく迫り出しながら、左斜め上に回転して消えていく
                wrapper.style.transform = `translate3d(-80vw, -50vh, 400px) rotateY(-80deg) rotateX(20deg) scale(1.5)`;
                wrapper.style.opacity = '0';
                wrapper.style.filter = 'blur(10px)'; // 被写界深度（カメラ外れる時にボケる）
                
                currentIndex++;
                
                // 全て引き終わった時の処理
                if (currentIndex >= cardWrappers.length) {
                    message.style.opacity = '0';
                    setTimeout(() => {
                        container.style.opacity = '0';
                        setTimeout(() => {
                            cancelAnimationFrame(rafId);
                            // クリーンアップ
                            window.removeEventListener('mousemove', handlePointerMove);
                            window.removeEventListener('mouseup', handlePointerUp);
                            window.removeEventListener('touchmove', handlePointerMove);
                            window.removeEventListener('touchend', handlePointerUp);
                            if (document.body.contains(container)) {
                                document.body.removeChild(container);
                            }
                            resolve(); 
                        }, 400); // フェードアウト待ち
                    }, 600); // 最後の1枚の余韻
                }
            };

            // ウィンドウリサイズ対応（Canvas用）
            window.addEventListener('resize', () => {
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
            });

            // フェードインして開始
            setTimeout(() => { container.style.opacity = '1'; }, 50);
        });
    }
};

// ==========================================
// 8. 演出用CSSキーフレーム
// ==========================================
if (!document.getElementById('stack-animations-rich')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-rich';
    style.innerHTML = `
    @keyframes pulse-opacity-rich {
        0% { opacity: 0.3; transform: scale(0.98); }
        50% { opacity: 1; transform: scale(1); }
        100% { opacity: 0.3; transform: scale(0.98); }
    }
    `;
    document.head.appendChild(style);
}
