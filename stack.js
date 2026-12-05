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
            // 3D空間のパースペクティブを設定（ポケポケのような立体感のベース）
            container.style.perspective = '1200px'; 
            
            document.body.appendChild(container);

            // カード配置エリア（束全体を回転させるための親コンテナ）
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(66%, 280px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.pointerEvents = 'none'; 
            // 子要素の3D空間を維持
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
            
            // カードの生成と配置（厚みの追加）
            results.forEach((res, index) => {
                // 個別のカードを包む3Dラッパー
                const wrapper = document.createElement('div');
                wrapper.style.position = 'absolute';
                wrapper.style.inset = '0';
                wrapper.style.transformStyle = 'preserve-3d';
                // app.jsの cqw 単位を機能させるため、ラッパーをコンテナにする
                wrapper.style.containerType = 'inline-size'; 

                // カードの位置決め（ポケポケのように重なるごとに奥へずらす）
                const depthX = index * -0.5; 
                const depthY = index * 1.0;  
                const depthZ = index * -7; // 7pxの奥行きを持たせて束感を強調
                
                wrapper.style.transform = `translate3d(${depthX}px, ${depthY}px, ${depthZ}px)`;
                wrapper.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.15), opacity 0.3s ease-out';
                wrapper.style.zIndex = results.length - index; 

                // 1. 表面のカードDOM（実際のデザイン）
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                // 厚みより1px前に出して最前面にする
                cardDOM.style.transform = 'translateZ(1px)';
                wrapper.appendChild(cardDOM);

                // 2. カードの「厚み（側面）」を表現するフェイク3Dレイヤー
                const THICKNESS = 4; // カード1枚あたりの厚み
                for (let i = 0; i <= THICKNESS; i++) {
                    const layer = document.createElement('div');
                    layer.style.position = 'absolute';
                    layer.style.inset = '0';
                    // app.jsのカードと同じ丸みをつける
                    layer.style.borderRadius = '8cqw'; 
                    // 側面の紙の色（銀・白っぽいグレー）
                    layer.style.backgroundColor = i === THICKNESS ? '#999' : '#e4e4e4';
                    layer.style.border = '1px solid rgba(0,0,0,0.03)';
                    layer.style.transform = `translateZ(${-i}px)`;
                    // 一番下のレイヤーには影を落としてリアリティを出す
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

            // ----------------------------------------------------
            // 束全体のインタラクティブな傾き（ジャイロ風）＋ 浮遊感
            // ----------------------------------------------------
            let currentRotX = 25; // 初期状態で側面が見えるように少し傾けておく
            let currentRotY = -25;
            let targetRotX = 25;
            let targetRotY = -25;
            let rafId;

            // なぞった位置に応じて傾き（ターゲット角度）を変える
            const handlePointerMove = (e) => {
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                // 画面中心を0とした -0.5 〜 0.5 の値
                const x = (clientX / window.innerWidth) - 0.5;
                const y = (clientY / window.innerHeight) - 0.5;
                
                targetRotX = -y * 50; 
                targetRotY = x * 50;
            };

            container.addEventListener('mousemove', handlePointerMove);
            container.addEventListener('touchmove', handlePointerMove, {passive: true});

            // アニメーションループ（慣性をつけながらターゲット角度に追従）
            const loop = (time) => {
                if (container.style.opacity === '0' && stackArea.children.length === 0) return;
                
                currentRotX += (targetRotX - currentRotX) * 0.08;
                currentRotY += (targetRotY - currentRotY) * 0.08;
                
                // フワフワと上下に浮遊する動き
                const floatY = Math.sin(time / 500) * 8; 
                
                stackArea.style.transform = `translateY(${floatY}px) rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
                
                rafId = requestAnimationFrame(loop);
            };
            requestAnimationFrame(loop);

            // フェードイン
            setTimeout(() => { container.style.opacity = '1'; }, 50);

            // ----------------------------------------------------
            // フリップ（めくる）処理
            // ----------------------------------------------------
            let currentIndex = 0;
            let isAnimating = false;

            const nextCard = (e) => {
                if (e) e.preventDefault();
                if (isAnimating) return;
                
                if (window.Snd && typeof window.Snd.tap === 'function') {
                    window.Snd.tap();
                }

                isAnimating = true;
                setTimeout(() => { isAnimating = false; }, 120); 

                if (currentIndex < cardWrappers.length) {
                    const wrapper = cardWrappers[currentIndex];
                    
                    // ポケポケのように、左上に向かってシュッとダイナミックに飛ばす
                    wrapper.style.transform = `translate3d(-120vw, -30vh, 200px) rotateY(-40deg) rotateZ(-15deg)`;
                    wrapper.style.opacity = '0';
                    
                    currentIndex++;
                } 
                
                if (currentIndex >= cardWrappers.length) {
                    container.style.opacity = '0';
                    setTimeout(() => {
                        cancelAnimationFrame(rafId); // ループ停止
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

// CSSアニメーションの追加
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
