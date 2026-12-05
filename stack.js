// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック（重ね）演出を提供するモジュール

window.CardStack = {
    async run(cards) {
        return new Promise((resolve) => {
            if (!cards || !Array.isArray(cards) || cards.length === 0) {
                resolve();
                return;
            }

            // 演出用のフルスクリーンコンテナを作成
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.top = '0';
            container.style.left = '0';
            container.style.width = '100vw';
            container.style.height = '100vh';
            container.style.backgroundColor = 'rgba(0, 0, 0, 0.85)';
            container.style.zIndex = '2147483647'; // 確実に最前面にする
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.3s ease-in-out';
            
            // ★重要：iOS Safariでdivへのclickを発火させるための指定
            container.style.cursor = 'pointer'; 
            // ユーザーの誤った選択操作やズームを防ぐ
            container.style.userSelect = 'none';
            container.style.webkitUserSelect = 'none';
            container.style.touchAction = 'manipulation';
            
            document.body.appendChild(container);

            // スタック表示用のエリア
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.display = 'flex';
            stackArea.style.justifyContent = 'center';
            stackArea.style.alignItems = 'center';
            stackArea.style.width = '100%'; 
            stackArea.style.height = '60vh'; // カードが収まる十分な高さを確保
            container.appendChild(stackArea);

            // 操作ナビゲーションテキスト
            const message = document.createElement('div');
            message.innerText = '画面をタップしてカードをめくる';
            message.style.color = '#fff';
            message.style.marginTop = '20px';
            message.style.fontSize = '18px';
            message.style.fontWeight = 'bold';
            message.style.animation = 'pulse-opacity 1.5s infinite';
            container.appendChild(message);

            // フェードイン表示
            setTimeout(() => {
                container.style.opacity = '1';
            }, 50);

            // カードをスタック状に配置
            cards.forEach((card, index) => {
                if (!card || !card.style) return; // 不正な要素はスキップ
                
                card.style.position = 'absolute';
                // 親の中央に配置するためtop, leftの固定指定を外す
                card.style.top = 'auto';
                card.style.left = 'auto';
                
                // 厚みを持たせるために少しずつずらす
                card.style.transform = `translate(${index * 2}px, ${index * -2}px) rotate(${Math.random() * 6 - 3}deg)`;
                card.style.transition = 'all 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
                card.style.boxShadow = '-2px 4px 10px rgba(0,0,0,0.5)';
                card.style.zIndex = cards.length - index;
                
                // 元のサイズを維持しつつ最大幅を画面に収める
                card.style.maxWidth = '80vw';
                card.style.maxHeight = '50vh';
                card.style.objectFit = 'contain';
                
                stackArea.appendChild(card);
            });

            let currentIndex = 0;
            let isAnimating = false; // 連打によるバグ防止

            // タップで1枚ずつカードをフリップして画面外へ退場させる処理
            const nextCard = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                
                if (isAnimating) return;
                isAnimating = true;
                
                // すぐに次のタップを受け付けるためのタイマー
                setTimeout(() => { isAnimating = false; }, 150);

                if (currentIndex < cards.length) {
                    const currentCard = cards[currentIndex];
                    if (currentCard && currentCard.style) {
                        const direction = Math.random() > 0.5 ? 1 : -1;
                        // 画面外へ大きく飛ばす
                        currentCard.style.transform = `translate(${direction * 150}vw, -50vh) rotate(${direction * 45}deg) scale(1.2)`;
                        currentCard.style.opacity = '0';
                        currentCard.style.pointerEvents = 'none'; // タップ妨害を防ぐ
                    }
                    currentIndex++;
                } 
                
                if (currentIndex >= cards.length) {
                    // 全てめくり終わったら演出を終了してPromiseを解決
                    container.style.opacity = '0';
                    setTimeout(() => {
                        if (document.body.contains(container)) {
                            document.body.removeChild(container);
                        }
                        
                        // アニメーション用に付与したインラインスタイルをリセット
                        cards.forEach(card => {
                            if (!card || !card.style) return;
                            card.style.position = '';
                            card.style.top = '';
                            card.style.left = '';
                            card.style.transform = '';
                            card.style.transition = '';
                            card.style.boxShadow = '';
                            card.style.zIndex = '';
                            card.style.opacity = '';
                            card.style.maxWidth = '';
                            card.style.maxHeight = '';
                            card.style.objectFit = '';
                            card.style.pointerEvents = '';
                        });
                        
                        resolve(); 
                    }, 300); // フェードアウトを待つ
                }
            };

            // クリックとタッチの両方に対応（iOS対応）
            container.addEventListener('click', nextCard);
            // passive: false にして preventDefault を効かせる
            container.addEventListener('touchstart', nextCard, { passive: false });
        });
    }
};

// ナビゲーション用CSSアニメーションの追加
if (!document.getElementById('stack-animations')) {
    const style = document.createElement('style');
    style.id = 'stack-animations';
    style.innerHTML = `
    @keyframes pulse-opacity {
        0% { opacity: 0.5; }
        50% { opacity: 1; }
        100% { opacity: 0.5; }
    }
    `;
    document.head.appendChild(style);
}
