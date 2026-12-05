// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック（重ね）演出を提供するモジュール

window.CardStack = {
    async run(results) {
        return new Promise((resolve) => {
            if (!results || !Array.isArray(results) || results.length === 0) {
                resolve();
                return;
            }

            // 演出用フルスクリーンコンテナ
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.inset = '0';
            container.style.backgroundColor = 'rgba(0, 0, 0, 0.88)';
            container.style.zIndex = '2147483647';
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.25s';
            container.style.touchAction = 'none'; 
            container.style.cursor = 'pointer';
            // 3D空間のパースペクティブを設定
            container.style.perspective = '1200px'; 
            
            document.body.appendChild(container);

            // カード配置エリア（束全体を回転させるための親コンテナ）
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(66%, 280px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.pointerEvents = 'none'; 
            stackArea.style.transformStyle = 'preserve-3d';
            container.appendChild(stackArea);

            // メッセージ
            const message = document.createElement('div');
            message.innerText = 'タップしてカードをめくる';
            message.style.color = '#fff';
            message.style.marginTop = '60px';
            message.style.fontSize = '15px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.1em';
            message.style.pointerEvents = 'none';
            message.style.animation = 'pulse-opacity 1.2s infinite';
            container.appendChild(message);

            const cardWrappers = [];
            
            // カードの生成と配置
            results.forEach((res, index) => {
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                wrapper.style.containerType = 'inline-size'; 

                const depthX = index * -0.5; 
                const depthY = index * 1.0;  
                const depthZ = index * -7; 
                
                wrapper.style.transform = `translate3d(${depthX}px, ${depthY}px, ${depthZ}px)`;
                wrapper.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.15), opacity 0.3s ease-out';
                wrapper.style.zIndex = results.length - index; 

                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                cardDOM.style.transform = 'translateZ(1px)';
                wrapper.appendChild(cardDOM);

                const THICKNESS = 4; 
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    layer.style.borderRadius = '8cqw'; 
                    layer.style.backgroundColor = i === THICKNESS ? '#999' : '#e4e4e4';
                    layer.style.border = '1px solid rgba(0,0,0,0.03)';
                    layer.style.transform = `translateZ(${-i}px)`;
                    if (i === THICKNESS) {
                        layer.style.boxShadow = '0 6px 12px rgba(0,0,0,0.5)';
                    }
                    wrapper.appendChild(layer);
                }

                stackArea.appendChild(wrapper);
                cardWrappers.push(wrapper);
                
                if (typeof window.fit === 'function') {
                    requestAnimationFrame(() => window.fit(cardDOM));
                }
            });

            // 束全体のインタラクティブな傾き＋浮遊感
            let currentRotX = 25; 
            let currentRotY = -25;
            let targetRotX = 25;
            let targetRotY = -25;
            let rafId;

            const handlePointerMove = (e) => {
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                const x = (clientX / window.innerWidth) - 0.5;
                const y = (clientY / window.innerHeight) - 0.5;
                
                targetRotX = -y * 50; 
                targetRotY = x * 50;
            };

            container.addEventListener('mousemove', handlePointerMove);
            container.addEventListener('touchmove', handlePointerMove, {passive: true});

            const loop = (time) => {
                if (container.style.opacity === '0' && stackArea.children.length === 0) return;
                
                currentRotX += (targetRotX - currentRotX) * 0.08;
                currentRotY += (targetRotY - currentRotY) * 0.08;
                
                const floatY = Math.sin(time / 500) * 8; 
                
                stackArea.style.transform = `translateY(${floatY}px) rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
                
                rafId = requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);

            setTimeout(() => { container.style.opacity = '1'; }, 50);

            // フリップ（めくる）処理
            let currentIndex = 0;
            let isAnimating = false;

            const nextCard = (e) => {
                if (e) e.preventDefault();
                if (isAnimating) return;
                
                // 【修正】タップ音ではなく、カードをめくる音（flip等）を優先して鳴らす
                if (window.Snd) {
                    if (typeof window.Snd.flip === 'function') {
                        window.Snd.flip();
                    } else if (typeof window.Snd.swipe === 'function') {
                        window.Snd.swipe();
                    } else if (typeof window.Snd.draw === 'function') {
                        window.Snd.draw();
                    } else if (typeof window.Snd.tap === 'function') {
                        window.Snd.tap(); // フォールバック
                    }
                }

                isAnimating = true;
                setTimeout(() => { isAnimating = false; }, 120); 

                if (currentIndex < cardWrappers.length) {
                    const wrapper = cardWrappers[currentIndex];
                    
                    wrapper.style.transform = `translate3d(-120vw, -30vh, 200px) rotateY(-40deg) rotateZ(-15deg)`;
                    wrapper.style.opacity = '0';
                    
                    currentIndex++;
                } 
                
                if (currentIndex >= cardWrappers.length) {
                    container.style.opacity = '0';
                    setTimeout(() => {
                        cancelAnimationFrame(rafId);
                        if (document.body.contains(container)) {
                            document.body.removeChild(container);
                        }
                        resolve(); 
                    }, 300);
                }
            };

            container.addEventListener('pointerdown', nextCard);
        });
    }
};

if (!document.getElementById('stack-animations-v3')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-v3';
    style.innerHTML = `
    @keyframes pulse-opacity {
        0% { opacity: 0.4; }
        50% { opacity: 1; }
        100% { opacity: 0.4; }
    }
    `;
    document.head.appendChild(style);
}
