// 调试功能：查看游戏状态
async function debugGameInfo() {
    const game = window.wordleGame;
    if (!game || !game.gameId) {
        console.log('没有活跃的游戏');
        return;
    }

    try {
        const response = await fetch(`/api/game/${game.gameId}`);
        const data = await response.json();
        console.log('游戏状态:', data);

        // 显示目标单词（仅用于调试）
        if (confirm(`调试信息：目标单词是 "${data.targetWord}"。要显示在页面上吗？`)) {
            const messageDiv = document.getElementById('message');
            messageDiv.textContent = `调试：目标单词是 ${data.targetWord.toUpperCase()}`;
            messageDiv.className = 'message info';
        }
    } catch (error) {
        console.error('获取游戏状态失败:', error);
    }
}

// 调试功能：查看活跃游戏数量
async function debugGamesCount() {
    try {
        const response = await fetch('/api/games-count');
        const data = await response.json();
        console.log(`活跃游戏数量: ${data.count}`);
        alert(`活跃游戏数量: ${data.count}`);
    } catch (error) {
        console.error('获取游戏数量失败:', error);
    }
}

// 将游戏实例暴露给控制台用于调试
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.wordleGame = new WordleGame();
        console.log('Wordle游戏已初始化，可通过 window.wordleGame 访问');
        console.log('调试命令: debugGameInfo(), debugGamesCount()');
    }, 1000);
});