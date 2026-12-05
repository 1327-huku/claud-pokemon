// stack.js
// 10連ガチャなどの複数枚ドロー時のスタック（重ね）演出を提供するモジュール

window.CardStack = {
    async run(cards) {
        return new Promise((resolve) => {
            // 演出用のフルスクリーンコンテナを作成
            const container = document.createElement('div');
            container.style.position = 'fixed';
            container.style.top = '0';
            container.style.left = '0';
            container.style.width = '100vw';
            container.style.height = '100vh';
            container.style.backgroundColor = 'rgba(0, 0, 0, 0.85)';
            container.style.zIndex = '9999';
            container.style.display = 'flex';
            container.style.justifyContent = 'center';
            container.style.alignItems = 'center';
            container.style.flexDirection = 'column';
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.3s ease-in-out';
            document.body.appendChild(container);

            // スタック表示用のエリア
            const stackArea = document.createElement('div');
            stackArea.style.position = 'relative';
            stackArea.style.width = '200px'; // カードサイズに合わせて調整
            stackArea.style.height = '300px';
            container.appendChild(stackArea);

            // 操作ナビゲーションテキスト
            const message = document.createElement('div');
            message.innerText = '画面をタップしてカードをめくる';
            message.style.color = '#fff';
            message.style.marginTop = '40px';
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
                // DOMのコピーではなく元の要素を操作（app.js側でのグリッド追加前に演出するため）
                card.style.position = 'absolute';
                card.style.top = '0';
                card.style.left = '0';
                // 厚みを持たせるために少しずつずらす
                card.style.transform = `translate(${index * 2}px, ${index * -2}px) rotate(${Math.random() * 6 - 3}deg)`;
                card.style.transition = 'all 0.4s cubic-bezier(0.25, 1, 0.5, 1)';
                card.style.boxShadow = '-2px 4px 10px rgba(0,0,0,0.5)';
                // 上から順番にめくれるようにz-indexを設定（最後尾の要素が一番上）
                card.style.zIndex = cards.length - index;
                
                stackArea.appendChild(card);
            });

            let currentIndex = 0;

            // タップで1枚ずつカードをフリップして画面外へ退場させる処理
            const nextCard = () => {
                if (currentIndex < cards.length) {
                    const currentCard = cards[currentIndex];
                    // 左または右にランダムにスワイプアウトするような演出
                    const direction = Math.random() > 0.5 ? 1 : -1;
                    currentCard.style.transform = `translate(${direction * 150}px, -100px) rotate(${direction * 45}deg) scale(1.2)`;
                    currentCard.style.opacity = '0';
                    
                    currentIndex++;
                } 
                
                if (currentIndex >= cards.length) {
                    // 全てめくり終わったら演出を終了してPromiseを解決
                    container.style.opacity = '0';
                    setTimeout(() => {
                        document.body.removeChild(container);
                        
                        // アニメーション用に付与したインラインスタイルをリセット
                        cards.forEach(card => {
                            card.style.position = '';
                            card.style.top = '';
                            card.style.left = '';
                            card.style.transform = '';
                            card.style.transition = '';
                            card.style.boxShadow = '';
                            card.style.zIndex = '';
                            card.style.opacity = '';
                        });
                        
                        resolve(); // app.jsに制御を戻す
                    }, 300); // フェードアウトを待つ
                }
            };

            container.addEventListener('click', nextCard);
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
