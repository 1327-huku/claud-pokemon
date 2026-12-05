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
            container.style.touchAction = 'none'; // タップ時のズーム等を防止
            container.style.cursor = 'pointer';
            
            document.body.appendChild(container);

            // カード配置エリア
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = 'min(66%, 280px)'; // スマホ画面にフィットする幅
            stackArea.style.aspectRatio = '63/88'; // カードの縦横比
            stackArea.style.pointerEvents = 'none'; // タップ判定は全て背景のcontainerで拾う
            container.appendChild(stackArea);

            // メッセージ
            const message = document.createElement('div');
            message.innerText = 'タップしてカードをめくる';
            message.style.color = '#fff';
            message.style.marginTop = '40px';
            message.style.fontSize = '15px';
            message.style.fontWeight = 'bold';
            message.style.letterSpacing = '0.1em';
            message.style.animation = 'pulse-opacity 1.2s infinite';
            message.style.pointerEvents = 'none';
            container.appendChild(message);

            // 【重要修正】 app.jsから渡されるのはデータ(results)なので、DOM(HTML)を生成する
            const cardElements = [];
            results.forEach((res, index) => {
                // app.jsに定義されている makeCard 関数を使って実際のカード要素を作る
                const cardDOM = typeof window.makeCard === 'function' ? window.makeCard(res.c) : document.createElement('div');
                
                cardDOM.style.position = 'absolute';
                cardDOM.style.inset = '0';
                cardDOM.style.width = '100%';
                cardDOM.style.height = '100%';
                
                // カードを少しずつずらして重ねる
                const angle = (Math.random() - 0.5) * 12; // -6〜+6度
                const offsetX = (Math.random() - 0.5) * 16;
                const offsetY = (Math.random() - 0.5) * 16;
                
                cardDOM.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${angle}deg)`;
                cardDOM.style.transition = 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.15)';
                cardDOM.style.boxShadow = '0 8px 24px rgba(0,0,0,0.6)';
                
                // 後ろに引いたカードほど下（奥）になるように配置
                cardDOM.style.zIndex = results.length - index; 
                
                stackArea.appendChild(cardDOM);
                cardElements.push(cardDOM);
                
                // app.jsの文字サイズ最適化関数を呼び出す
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
                
                // 枠をタップした時の音（Sndが定義されていれば鳴らす）
                if (window.Snd && typeof window.Snd.tap === 'function') {
                    window.Snd.tap();
                }

                isAnimating = true;
                setTimeout(() => { isAnimating = false; }, 120); // 連続タップ制御

                if (currentIndex < cardElements.length) {
                    const cardDOM = cardElements[currentIndex];
                    const dirX = Math.random() > 0.5 ? 1 : -1;
                    const dirY = (Math.random() - 0.2) * 0.5;
                    
                    // 画面外に大きくフリップして飛ばす
                    cardDOM.style.transform = `translate(${dirX * 120}vw, ${dirY * 100}vh) rotate(${dirX * 45}deg) scale(1.1)`;
                    cardDOM.style.opacity = '0';
                    
                    currentIndex++;
                } 
                
                if (currentIndex >= cardElements.length) {
                    // 全てめくり終わったらフェードアウトして終了
                    container.style.opacity = '0';
                    setTimeout(() => {
                        if (document.body.contains(container)) {
                            document.body.removeChild(container);
                        }
                        resolve(); 
                    }, 300);
                }
            };

            // iOS Safariで最も確実な pointerdown を使用
            container.addEventListener('pointerdown', nextCard);
        });
    }
};

// ナビゲーション用CSSアニメーションの追加
if (!document.getElementById('stack-animations')) {
    const style = document.createElement('style');
    style.id = 'stack-animations';
    style.innerHTML = `
    @keyframes pulse-opacity {
        0% { opacity: 0.4; }
        50% { opacity: 1; }
        100% { opacity: 0.4; }
    }
    `;
    document.head.appendChild(style);
}
