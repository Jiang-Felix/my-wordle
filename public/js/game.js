class WordleGame {
    constructor() {
        this.currentGuess = '';
        this.currentRow = 0;
        this.gameOver = false;
        this.maxAttempts = 6;
        this.attempts = 0;
        this.gameId = null;
        this.keyboardState = {};

        this.init();
    }

    async init() {
        this.createGrid();
        this.setupEventListeners();
        await this.startNewGame();
        this.updateAttemptCount();
    }

    createGrid() {
        const grid = document.getElementById('word-grid');
        grid.innerHTML = '';

        for (let row = 0; row < this.maxAttempts; row++) {
            const rowElement = document.createElement('div');
            rowElement.className = 'grid-row';
            rowElement.id = `row-${row}`;

            for (let col = 0; col < 5; col++) {
                const tile = document.createElement('div');
                tile.className = 'tile';
                tile.id = `tile-${row}-${col}`;
                rowElement.appendChild(tile);
            }

            grid.appendChild(rowElement);
        }
    }

    async startNewGame() {
        this.currentGuess = '';
        this.currentRow = 0;
        this.gameOver = false;
        this.attempts = 0;
        this.gameId = null;
        this.keyboardState = {};

        // 清除网格
        this.createGrid();

        // 清除消息
        this.showMessage('');

        // 重置键盘颜色
        document.querySelectorAll('.key').forEach(key => {
            key.classList.remove('correct', 'present', 'absent');
        });

        // 获取新游戏
        try {
            const response = await fetch('/api/new-game');
            const data = await response.json();
            this.gameId = data.gameId;
            this.updateAttemptCount();
            this.showMessage('新游戏已开始！猜一个5字母单词', 'info');
            console.log(`新游戏ID: ${this.gameId}`);
        } catch (error) {
            console.error('启动新游戏失败:', error);
            this.showMessage('启动游戏失败，请刷新页面重试', 'error');
        }
    }

    async submitGuess() {
        if (this.gameOver || !this.gameId) {
            this.showMessage('游戏已结束或未开始', 'error');
            return;
        }

        if (this.currentGuess.length !== 5) {
            this.showMessage('请输入5个字母', 'error');
            this.shakeRow();
            return;
        }

        if (this.currentRow >= this.maxAttempts) {
            this.showMessage('已达最大尝试次数', 'error');
            return;
        }

        // 验证单词是否有效
        try {
            const validateResponse = await fetch(`/api/validate/${this.currentGuess}`);
            const validateData = await validateResponse.json();

            if (!validateData.isValid) {
                this.showMessage('单词不在列表中', 'error');
                this.shakeRow();
                return;
            }
        } catch (error) {
            console.error('验证单词失败:', error);
            this.showMessage('验证失败，请重试', 'error');
            return;
        }

        // 提交猜测
        try {
            const response = await fetch('/api/guess', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    guess: this.currentGuess,
                    gameId: this.gameId
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.processResult(data);
            } else {
                this.showMessage(data.error || '提交失败', 'error');
                this.shakeRow();
            }
        } catch (error) {
            console.error('提交猜测失败:', error);
            this.showMessage('网络错误，请重试', 'error');
        }
    }

    processResult(data) {
        const result = data.result;

        // 更新当前行的显示
        for (let i = 0; i < 5; i++) {
            const tile = document.getElementById(`tile-${this.currentRow}-${i}`);
            const resultItem = result[i];

            tile.textContent = resultItem.letter.toUpperCase();
            tile.classList.add('filled');

            // 添加颜色动画
            setTimeout(() => {
                tile.classList.add(resultItem.status);

                // 更新键盘状态
                const key = document.querySelector(`.key[data-key="${resultItem.letter}"]`);
                if (key) {
                    // 确保最高优先级状态（correct > present > absent）
                    if (resultItem.status === 'correct') {
                        key.classList.remove('present', 'absent');
                        key.classList.add('correct');
                        this.keyboardState[resultItem.letter] = 'correct';
                    } else if (resultItem.status === 'present' && this.keyboardState[resultItem.letter] !== 'correct') {
                        key.classList.remove('absent');
                        key.classList.add('present');
                        this.keyboardState[resultItem.letter] = 'present';
                    } else if (resultItem.status === 'absent' &&
                        !this.keyboardState[resultItem.letter]) {
                        key.classList.add('absent');
                        this.keyboardState[resultItem.letter] = 'absent';
                    }
                }
            }, i * 200);
        }

        this.attempts = data.attempts || this.attempts + 1;
        this.updateAttemptCount();

        // 检查游戏结果
        if (data.isCorrect) {
            this.gameOver = true;
            setTimeout(() => {
                this.showMessage(`太棒了！你在 ${this.attempts} 次尝试中猜对了！`, 'success');
            }, 1500);
        } else if (data.gameOver) {
            this.gameOver = true;
            setTimeout(() => {
                this.showMessage(`游戏结束！目标单词是：${data.targetWord.toUpperCase()}`, 'error');
            }, 1500);
        } else {
            this.currentRow++;
            this.currentGuess = '';
            this.showMessage(`继续尝试，还有 ${6 - this.attempts} 次机会`, 'info');
        }
    }

    addLetter(letter) {
        if (this.gameOver || this.currentGuess.length >= 5) return;

        this.currentGuess += letter.toLowerCase();
        this.updateCurrentRow();
    }

    removeLetter() {
        if (this.gameOver || this.currentGuess.length === 0) return;

        this.currentGuess = this.currentGuess.slice(0, -1);
        this.updateCurrentRow();
    }

    updateCurrentRow() {
        // 清除当前行
        for (let i = 0; i < 5; i++) {
            const tile = document.getElementById(`tile-${this.currentRow}-${i}`);
            tile.textContent = '';
            tile.classList.remove('filled', 'correct', 'present', 'absent');
        }

        // 更新显示
        for (let i = 0; i < this.currentGuess.length; i++) {
            const tile = document.getElementById(`tile-${this.currentRow}-${i}`);
            tile.textContent = this.currentGuess[i].toUpperCase();
            tile.classList.add('filled');
        }
    }

    updateAttemptCount() {
        document.getElementById('attempt-count').textContent = this.attempts;
    }

    showMessage(text, type = '') {
        const messageElement = document.getElementById('message');
        messageElement.textContent = text;
        messageElement.className = 'message';

        if (type) {
            messageElement.classList.add(type);
        }

        // 3秒后自动清除消息（除非是游戏结束消息）
        if (text && !(type === 'success' || type === 'error' && text.includes('游戏结束'))) {
            setTimeout(() => {
                if (messageElement.textContent === text) {
                    messageElement.textContent = '';
                    messageElement.className = 'message';
                }
            }, 3000);
        }
    }

    shakeRow() {
        const row = document.getElementById(`row-${this.currentRow}`);
        row.classList.add('shake');

        setTimeout(() => {
            row.classList.remove('shake');
        }, 300);
    }

    setupEventListeners() {
        // 物理键盘输入
        document.addEventListener('keydown', (e) => {
            if (this.gameOver) return;

            if (e.key >= 'a' && e.key <= 'z') {
                this.addLetter(e.key);
            } else if (e.key === 'Backspace') {
                this.removeLetter();
            } else if (e.key === 'Enter') {
                this.submitGuess();
            }
        });

        // 软键盘点击
        document.querySelectorAll('.key[data-key]').forEach(key => {
            key.addEventListener('click', () => {
                if (this.gameOver) return;
                this.addLetter(key.dataset.key);
            });
        });

        // 提交按钮
        document.getElementById('enter').addEventListener('click', () => {
            this.submitGuess();
        });

        // 删除按钮
        document.getElementById('backspace').addEventListener('click', () => {
            this.removeLetter();
        });

        // 新游戏按钮
        document.getElementById('new-game').addEventListener('click', () => {
            this.startNewGame();
        });
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new WordleGame();
});