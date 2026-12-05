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

            // カード配置エリア（束全体）
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(66%, 280px)'; 
            stackArea.style.aspectRatio = '63/88'; 
            stackArea.style.pointerEvents = 'none'; 
            stackArea.style.transformStyle = 'preserve-3d';
            // ポケポケのようなフワフワ浮遊感を全体に追加
            stackArea.style.animation = 'float-stack 4s ease-in-out infinite';
            container.appendChild(stackArea);

            // メッセージ
            const message = document.createElement('div');
            message.innerText = 'タップしてカードをめくる';
            message.style.color = '#fff';
            message.style.marginTop = '60px';
            message.style.fontSize = '15px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.1em';
            message.style.animation = 'pulse-opacity 1.2s infinite';
            message.style.pointerEvents = 'none';
            container.appendChild(message);

            // カードの生成と配置
            const cardElements = [];
            results.forEach((res, index) => {
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                
                // 【ポケポケ風の厚みと整列】
                // 乱数でのバラつきを無くし、少しずつ「左下・奥」にずらしてソリッドな束を作る
                const depthX = index * -1.5; 
                const depthY = index * 1.5;  
                const depthZ = index * -4;   
                
                cardDOM.style.transform = `translate3d(${depthX}px, ${depthY}px, ${depthZ}px)`;
                
                // スワイプアウト時のアニメーション設定（キュービックベジェで気持ちよく飛ばす）
                cardDOM.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.1), opacity 0.3s ease-out';
                
                // カードの「フチ（断面）」を表現するハイライトと、束の影
                cardDOM.style.boxShadow = '-1px 1px 1px rgba(255,255,255,0.4), -2px 3px 5px rgba(0,0,0,0.5)';
                cardDOM.style.borderRadius = '5%'; // カードの角丸を明示
                
                // 後ろに引いたカードほど下（奥）になるように配置
                cardDOM.style.zIndex = results.length - index; 
                
                stackArea.appendChild(cardDOM);
                cardElements.push(cardDOM);
                
                if (typeof window.fit === 'function') {
                    requestAnimationFrame(() => window.fit(cardDOM));
                }
            });

            // フェードイン
            setTimeout(() => { container.style.opacity = '1'; }, 50);

            let currentIndex = 0;
            let isAnimating = false;

            const nextCard = (e) => {
                if (e) e.preventDefault();
                if (isAnimating) return;
                
                if (window.Snd && typeof window.Snd.tap === 'function') {
                    window.Snd.tap();
                }

                isAnimating = true;
                setTimeout(() => { isAnimating = false; }, 100); // めくるスピードを少し早く

                if (currentIndex < cardElements.length) {
                    const cardDOM = cardElements[currentIndex];
                    
                    // ポケポケっぽく、左上に向かってシュッとスワイプされるように飛ばす
                    cardDOM.style.transform = `translate3d(-100vw, -40vh, 100px) rotate(-15deg)`;
                    cardDOM.style.opacity = '0';
                    
                    currentIndex++;
                } 
                
                if (currentIndex >= cardElements.length) {
                    container.style.opacity = '0';
                    setTimeout(() => {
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

// ナビゲーションと浮遊感用CSSアニメーションの追加
if (!document.getElementById('stack-animations-v2')) {
    const style = document.createElement('style');
    style.id = 'stack-animations-v2';
    style.innerHTML = `
    @keyframes pulse-opacity {
        0% { opacity: 0.4; }
        50% { opacity: 1; }
        100% { opacity: 0.4; }
    }
    @keyframes float-stack {
        0% { transform: translateY(0px); }
        50% { transform: translateY(-8px); }
        100% { transform: translateY(0px); }
    }
    `;
    document.head.appendChild(style);
}
