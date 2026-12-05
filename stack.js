// stack.js (Ultimate Edition - Final)
// 上方向（左上・上・右上）へ一直線に飛ばす軌道。
// 音源: カードをめくる.mp3 (GitHubからのFetchではなく、再度確実なBase64埋め込みに戻します)

// ============================================================================
// [1] AUDIO ASSET (Base64 Encoded MP3)
// ============================================================================
// 音声データの取得に失敗しました: <urlopen error [Errno -3] Temporary failure in name resolution>
const FLIP_SOUND_B64 = '';

// ============================================================================
// [2] AUDIO ENGINE (Web Audio API)
// ============================================================================
class UltimateAudioEngine {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.buffer = null;
        this.unlocked = false;
        this.loadAudio();
    }

    async loadAudio() {
        if (!FLIP_SOUND_B64) return;
        try {
            const binaryString = atob(FLIP_SOUND_B64);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            this.buffer = await this.ctx.decodeAudioData(bytes.buffer);
            console.log("[UltimateAudioEngine] Card flip sound loaded successfully from Base64.");
        } catch (e) {
            console.error("[UltimateAudioEngine] Failed to decode base64 audio.", e);
        }
    }

    unlock() {
        if (!this.unlocked && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                this.unlocked = true;
                console.log("[UltimateAudioEngine] Audio context unlocked.");
            });
        }
    }

    play() {
        // app.js側のSndもフォールバックとして呼ぶ
        if (window.Snd && typeof window.Snd.flip === 'function') {
            window.Snd.flip();
        }
        
        if (!this.buffer || this.ctx.state !== 'running') return;

        const source = this.ctx.createBufferSource();
        source.buffer = this.buffer;
        // カードをめくる音を自然にするためのピッチ調整
        source.playbackRate.value = 0.95 + Math.random() * 0.1; 
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = 1.0; 
        
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        source.start(0);
    }
}

const audioEngine = new UltimateAudioEngine();

// ============================================================================
// [3] PHYSICS ENGINE (スワイプ時のスプリング処理)
// ============================================================================
class Spring {
    constructor(stiffness = 0.1, damping = 0.8) {
        this.value = 0;
        this.target = 0;
        this.velocity = 0;
        this.stiffness = stiffness;
        this.damping = damping;
    }
    update() {
        const force = (this.target - this.value) * this.stiffness;
        this.velocity = (this.velocity + force) * this.damping;
        this.value += this.velocity;
        return this.value;
    }
    setTarget(t) {
        this.target = t;
    }
}

// ============================================================================
// [4] PARTICLE SYSTEM (3D Depth)
// ============================================================================
class ParticleSystem {
    constructor(container) {
        this.canvas = document.createElement('canvas');
        this.canvas.style.position = 'absolute';
        this.canvas.style.inset = '0';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '9999';
        container.appendChild(this.canvas);
        
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.width = this.canvas.width = window.innerWidth;
        this.height = this.canvas.height = window.innerHeight;
    }

    // 上方向の直線軌道に合わせたパーティクル
    spawnBurst(x, y, dirX, dirY) {
        for (let i = 0; i < 40; i++) {
            // dirX, dirYの方向を中心に散らす
            const baseAngle = Math.atan2(dirY, dirX);
            const spread = (Math.random() - 0.5) * 1.5; 
            const angle = baseAngle + spread;
            const speed = Math.random() * 40 + 20;
            
            this.particles.push({
                x: x,
                y: y,
                z: Math.random() * 50 - 25,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                vz: (Math.random() - 0.5) * 10,
                life: 1.0,
                decay: Math.random() * 0.03 + 0.015,
                size: Math.random() * 5 + 2,
                color: Math.random() > 0.4 ? '#ffd700' : '#ffffff',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.5
            });
        }
    }

    updateAndDraw() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            
            p.x += p.vx;
            p.y += p.vy;
            p.z += p.vz;
            
            // 直線的な軌道なので重力(vy+=)はかけず、空気抵抗のみ
            p.vx *= 0.92; 
            p.vy *= 0.92;
            p.vz *= 0.92;
            
            p.rotation += p.rotSpeed;
            p.life -= p.decay;
            
            const scale = Math.max(0.1, (p.z + 100) / 100);
            
            this.ctx.save();
            this.ctx.globalAlpha = Math.max(0, p.life);
            this.ctx.fillStyle = p.color;
            this.ctx.shadowColor = p.color;
            this.ctx.shadowBlur = 15 * scale;
            
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate(p.rotation);
            this.ctx.scale(scale, scale);
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, -p.size);
            this.ctx.lineTo(p.size / 2, 0);
            this.ctx.lineTo(0, p.size);
            this.ctx.lineTo(-p.size / 2, 0);
            this.ctx.closePath();
            this.ctx.fill();
            
            this.ctx.restore();
            
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    }
}

// ============================================================================
// [5] MAIN SYSTEM: CARD STACK
// ============================================================================
window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                return resolve();
            }

            // --- STAGE SETUP ---
            const overlay = document.createElement('div');
            overlay.style.position = 'fixed';
            overlay.style.inset = '0';
            overlay.style.zIndex = '2147483647';
            // 背景画像への変更を簡単にできるようコメントを残しています
            overlay.style.background = 'radial-gradient(circle at 50% 30%, #1e1e2d 0%, #030305 70%, #000000 100%)';
            // 背景を画像にしたい場合は上をコメントアウトし、下の行のコメントを外して使ってください
            // overlay.style.backgroundImage = 'url("画像名.jpg")';
            // overlay.style.backgroundSize = 'cover';
            // overlay.style.backgroundPosition = 'center';
            
            overlay.style.opacity = '0';
            overlay.style.transition = 'opacity 0.5s ease-out';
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

            const particleSys = new ParticleSystem(overlay);

            // --- STACK AREA ---
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(72%, 350px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.transformStyle = 'preserve-3d';
            stackArea.style.webkitTransformStyle = 'preserve-3d';
            scene.appendChild(stackArea);

            // iOS 3Dバグ回避用 偽影
            const fakeShadow = document.createElement('div');
            fakeShadow.style.position = 'absolute';
            fakeShadow.style.inset = '-15%';
            fakeShadow.style.background = 'rgba(0,0,0,0.85)';
            fakeShadow.style.filter = 'blur(50px)';
            fakeShadow.style.transform = 'translateZ(-250px)';
            stackArea.appendChild(fakeShadow);

            const message = document.createElement('div');
            message.innerText = 'スワイプで傾き / タップでめくる';
            message.style.position = 'absolute';
            message.style.bottom = '12%';
            message.style.width = '100%';
            message.style.textAlign = 'center';
            message.style.color = 'rgba(255,255,255,0.8)';
            message.style.fontSize = '16px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.25em';
            message.style.pointerEvents = 'none';
            message.style.textShadow = '0 4px 15px rgba(255,255,255,0.5)';
            message.style.animation = 'pulse-opacity-ultimate 1.5s infinite ease-in-out';
            overlay.appendChild(message);

            // --- CARDS GENERATION ---
            const cardWrappers = [];
            const THICKNESS = 4; // ベストな厚み
            const LAYER_GAP = 1.0; 
            
            results.forEach((res, index) => {
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.webkitTransformStyle = 'preserve-3d';
                wrapper.style.zIndex = results.length - index; 
                
                const depthZ = index * -(THICKNESS * LAYER_GAP + 1.5); 
                wrapper.style.transform = `translateZ(${depthZ}px)`;
                
                const frontSurface = document.createElement('div');
                frontSurface.style.position = 'absolute';
                frontSurface.style.inset = '0';
                frontSurface.style.transform = 'translateZ(1px)';
                frontSurface.style.containerType = 'inline-size'; 
                wrapper.appendChild(frontSurface);

                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                frontSurface.appendChild(cardDOM);
                
                const shine = document.createElement('div');
                shine.style.position = 'absolute';
                shine.style.inset = '0';
                shine.style.borderRadius = 'min(4.5cqw, 15px)'; 
                shine.style.background = `
                    linear-gradient(
                        115deg, 
                        transparent 20%, 
                        rgba(255, 255, 255, 0.4) 40%, 
                        rgba(255, 255, 255, 1.0) 50%, 
                        rgba(255, 255, 255, 0.4) 60%, 
                        transparent 80%
                    )
                `;
                shine.style.backgroundSize = '250% 250%';
                shine.style.mixBlendMode = 'color-dodge'; 
                shine.style.pointerEvents = 'none';
                shine.style.opacity = '0'; 
                frontSurface.appendChild(shine);
                wrapper.shineElement = shine;

                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = 'min(4.5cqw, 15px)';
                    layer.style.background = i === THICKNESS ? '#1a1a1a' : (i % 2 === 0 ? '#eeeeee' : '#cccccc');
                    layer.style.border = '1px solid rgba(0,0,0,0.2)';
                    layer.style.transform = `translateZ(${-i * LAYER_GAP}px)`;
                    
                    if (i === THICKNESS) {
                        layer.style.boxShadow = '0 10px 25px rgba(0,0,0,0.8), inset 0 0 15px rgba(0,0,0,0.5)';
                    }
                    wrapper.appendChild(layer);
                }

                stackArea.appendChild(wrapper);
                cardWrappers.push(wrapper);
                
                if (typeof window.fit === 'function') {
                    requestAnimationFrame(() => window.fit(cardDOM));
                }
            });

            // --- INTERACTION ---
            const springX = new Spring(0.1, 0.8);
            const springY = new Spring(0.1, 0.8);
            const springZ = new Spring(0.15, 0.7); 
            
            let isDragging = false;
            let startX = 0, startY = 0, lastX = 0, lastY = 0;
            let dragDistance = 0;

            const handlePointerDown = (e) => {
                audioEngine.unlock(); 
                
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                isDragging = true;
                startX = lastX = clientX;
                startY = lastY = clientY;
                dragDistance = 0;
                
                springZ.setTarget(-60); // 押し込み
            };

            const handlePointerMove = (e) => {
                if (!isDragging) return;
                e.preventDefault(); 
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                
                const dx = clientX - lastX;
                const dy = clientY - lastY;
                lastX = clientX;
                lastY = clientY;
                
                dragDistance += Math.sqrt(dx * dx + dy * dy);
                
                let targetX = springX.target - dy * 0.7; 
                let targetY = springY.target + dx * 0.7;
                
                springX.setTarget(Math.max(-70, Math.min(70, targetX)));
                springY.setTarget(Math.max(-70, Math.min(70, targetY)));
            };

            const handlePointerUp = (e) => {
                if (!isDragging) return;
                isDragging = false;
                
                springZ.setTarget(0); 
                
                if (dragDistance < 15) {
                    drawEpicCard(lastX, lastY);
                } else {
                    springX.setTarget(0);
                    springY.setTarget(0);
                }
            };

            overlay.addEventListener('mousedown', handlePointerDown);
            window.addEventListener('mousemove', handlePointerMove, {passive: false});
            window.addEventListener('mouseup', handlePointerUp);
            
            overlay.addEventListener('touchstart', handlePointerDown, {passive: false});
            window.addEventListener('touchmove', handlePointerMove, {passive: false});
            window.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false}); // 追加: iOSバウンシング防止
            window.addEventListener('touchend', handlePointerUp);

            // --- ANIMATION LOOP ---
            let rafId;
            let cameraShakeX = 0;
            let cameraShakeY = 0;
            let cameraShakeZ = 0;
            
            const loop = (time) => {
                if (overlay.style.opacity === '0' && stackArea.children.length === 1) return; 
                
                const rotX = springX.update();
                const rotY = springY.update();
                const pushZ = springZ.update();
                
                cameraShakeX *= 0.8;
                cameraShakeY *= 0.8;
                cameraShakeZ *= 0.8;
                
                const floatY = isDragging ? 0 : Math.sin(time / 500) * 15; 
                
                stackArea.style.transform = `
                    translate3d(${cameraShakeX}px, ${floatY + cameraShakeY}px, ${pushZ + cameraShakeZ}px) 
                    rotateX(${rotX}deg) 
                    rotateY(${rotY}deg)
                `;

                const tiltIntensity = Math.min(1, (Math.abs(rotX) + Math.abs(rotY)) / 45);
                const bgPosX = 50 + (rotY * 1.5);
                const bgPosY = 50 - (rotX * 1.5);
                
                cardWrappers.forEach((wrapper, i) => {
                    if (wrapper.shineElement && i === currentIndex) {
                        wrapper.shineElement.style.opacity = isDragging ? tiltIntensity + 0.2 : (Math.sin(time/250)*0.2 + 0.15);
                        wrapper.shineElement.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                });

                particleSys.updateAndDraw();
                
                rafId = requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);

            // --- DRAW EPIC CARD (上方向へ一直線に飛ばす) ---
            let currentIndex = 0;
            let isAnimating = false;

            const drawEpicCard = (x, y) => {
                if (isAnimating || currentIndex >= cardWrappers.length) return;
                isAnimating = true;

                const wrapper = cardWrappers[currentIndex];
                
                // ★ Phase 1: 溜め（手前に迫り、光る）
                audioEngine.play(); 
                wrapper.style.transition = 'transform 0.15s cubic-bezier(0.2, 0.8, 0.3, 1.2)';
                wrapper.style.transform = `translate3d(0, 0, 200px) scale(1.15)`; 
                
                if(wrapper.shineElement) {
                    wrapper.shineElement.style.transition = 'opacity 0.1s, background-position 0.1s';
                    wrapper.shineElement.style.opacity = '1';
                    wrapper.shineElement.style.backgroundPosition = '50% 50%';
                }

                // ★ Phase 2: 上方向へ一直線に吹き飛ばす
                setTimeout(() => {
                    audioEngine.play(); 
                    
                    cameraShakeX = (Math.random() - 0.5) * 80;
                    cameraShakeY = (Math.random() - 0.5) * 80;
                    
                    // 方向の決定： -1(左上) 〜 0(真上) 〜 1(右上)
                    const dir = (Math.random() * 2) - 1; 
                    
                    // 飛ばす距離（画面外まで完全に飛ぶように長めに）
                    const throwDistance = Math.max(window.innerWidth, window.innerHeight) * 1.6; 
                    
                    // XとYの移動量
                    const throwX = dir * throwDistance * 0.6; 
                    const throwY = -throwDistance * (1 - Math.abs(dir)*0.3); // マイナス方向が上
                    
                    particleSys.spawnBurst(x || window.innerWidth/2, y || window.innerHeight/2, throwX, throwY);

                    // 直線的な軌道を作るため ease-in に変更（徐々に加速してすっ飛ぶ）
                    wrapper.style.transition = 'transform 0.45s cubic-bezier(0.4, 0, 1, 1)';
                    
                    // 回転しながら手裏剣のように飛ぶ
                    const rotZ = dir * 180 + (Math.random() * 90 - 45); 
                    const rotY = dir * 90;
                    
                    wrapper.style.transform = `translate3d(${throwX}px, ${throwY}px, 300px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(1.3)`;
                    
                    // 消滅(opacity:0)させずに画面外へ飛び去る
                    wrapper.style.opacity = '1'; 
                    
                    currentIndex++;
                    setTimeout(() => { isAnimating = false; }, 130); 
                    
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
                            }, 500); 
                        }, 700); 
                    }
                }, 150); // 溜めの時間
            };

            setTimeout(() => { overlay.style.opacity = '1'; }, 50);
        });
    }
};

if (!document.getElementById('stack-animations-ultimate')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-ultimate';
    style.innerHTML = `
    @keyframes pulse-opacity-ultimate {
        0% { opacity: 0.2; transform: scale(0.97); }
        50% { opacity: 1; transform: scale(1.03); text-shadow: 0 0 20px rgba(255,255,255,0.8); }
        100% { opacity: 0.2; transform: scale(0.97); }
    }
    `;
    document.head.appendChild(style);
}
