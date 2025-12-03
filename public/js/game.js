const Game = (() => {
    // 游戏配置
    const CONFIG = {
        WORD_LENGTH: 5,
        MAX_ATTEMPTS: 6
    };

    // 游戏状态
    let state = {
        wordList: [],          // 单词库
        targetWord: '',        // 目标单词
        currentRow: 0,         // 当前行索引
        currentLetters: [],    // 当前行输入的字母
        gameOver: false,       // 游戏是否结束
        isWon: false           // 是否获胜
    };

    // DOM 元素
    const elements = {
        board: document.querySelector('.game-board'),
        message: document.querySelector('.message'),
        resetBtn: document.querySelector('.reset-btn')
    };

    // 初始化游戏
    const init = async () => {
        // 读取单词库
        await loadWordList();
        // 生成目标单词
        setTargetWord();
        // 渲染游戏面板
        renderBoard();
        // 绑定事件
        bindEvents();
    };

    // 读取 word.txt 单词库
    const loadWordList = async () => {
        try {
            const response = await fetch('word.txt');
            if (!response.ok) throw new Error('单词库加载失败');
            const text = await response.text();
            state.wordList = text.split('\n')
                .map(word => word.trim().toLowerCase())
                .filter(word => word.length === CONFIG.WORD_LENGTH);
            
            if (state.wordList.length === 0) throw new Error('单词库为空，请检查 word.txt');
        } catch (error) {
            elements.message.textContent = error.message;
            console.error(error);
        }
    };

    // 随机设置目标单词
    const setTargetWord = () => {
        state.targetWord = state.wordList[Math.floor(Math.random() * state.wordList.length)];
        console.log('目标单词：', state.targetWord); // 调试用，可删除
    };

    // 渲染游戏面板（6行5列）
    const renderBoard = () => {
        elements.board.innerHTML = '';
        for (let row = 0; row < CONFIG.MAX_ATTEMPTS; row++) {
            const rowEl = document.createElement('div');
            rowEl.className = 'row';
            
            for (let col = 0; col < CONFIG.WORD_LENGTH; col++) {
                const cellEl = document.createElement('div');
                cellEl.className = 'cell';
                // 填充已输入的字母
                if (row < state.currentRow && state.currentLetters[row]) {
                    cellEl.textContent = state.currentLetters[row][col] || '';
                    // 添加颜色反馈
                    const status = getLetterStatus(row, col);
                    if (status) cellEl.classList.add(status);
                }
                rowEl.appendChild(cellEl);
            }
            elements.board.appendChild(rowEl);
        }
    };

    // 获取字母状态（correct/present/absent）
    const getLetterStatus = (row, col) => {
        const letter = state.currentLetters[row][col];
        const target = state.targetWord;

        if (letter === target[col]) return 'correct';
        if (target.includes(letter)) return 'present';
        return 'absent';
    };

    // 处理字母输入
    const handleLetterInput = (letter) => {
        if (state.gameOver) return;
        if (state.currentLetters[state.currentRow]?.length >= CONFIG.WORD_LENGTH) return;

        // 初始化当前行字母数组
        if (!state.currentLetters[state.currentRow]) {
            state.currentLetters[state.currentRow] = [];
        }

        // 添加字母并更新 UI
        state.currentLetters[state.currentRow].push(letter);
        updateCurrentRowUI();
    };

    // 处理删除操作
    const handleDelete = () => {
        if (state.gameOver) return;
        const currentLetters = state.currentLetters[state.currentRow] || [];
        if (currentLetters.length === 0) return;

        // 删除最后一个字母并更新 UI
        currentLetters.pop();
        updateCurrentRowUI();
    };

    // 处理提交操作
    const handleSubmit = () => {
        if (state.gameOver) return;
        const currentLetters = state.currentLetters[state.currentRow] || [];

        // 检查是否输入完整
        if (currentLetters.length !== CONFIG.WORD_LENGTH) {
            elements.message.textContent = '请输入5个字母';
            return;
        }

        // 检查单词是否在单词库中
        const inputWord = currentLetters.join('').toLowerCase();
        if (!state.wordList.includes(inputWord)) {
            elements.message.textContent = '单词不存在';
            return;
        }

        // 清空提示信息
        elements.message.textContent = '';

        // 标记当前行字母颜色
        markRowColors();

        // 检查是否获胜
        if (inputWord === state.targetWord) {
            state.gameOver = true;
            state.isWon = true;
            elements.message.textContent = `恭喜！正确答案是 ${state.targetWord.toUpperCase()}`;
            return;
        }

        // 检查是否用完所有机会
        if (state.currentRow === CONFIG.MAX_ATTEMPTS - 1) {
            state.gameOver = true;
            elements.message.textContent = `游戏结束！正确答案是 ${state.targetWord.toUpperCase()}`;
            return;
        }

        // 进入下一行
        state.currentRow++;
    };

    // 标记当前行字母颜色
    const markRowColors = () => {
        const rowEl = elements.board.children[state.currentRow];
        const cells = rowEl.querySelectorAll('.cell');
        
        // 同步更新软键盘颜色
        const inputWord = state.currentLetters[state.currentRow].join('');
        Keyboard.updateKeyColors(inputWord, state.targetWord);

        // 逐字母添加颜色（带动画效果）
        cells.forEach((cell, index) => {
            setTimeout(() => {
                const status = getLetterStatus(state.currentRow, index);
                cell.classList.add(status);
            }, index * 150);
        });
    };

    // 更新当前行 UI
    const updateCurrentRowUI = () => {
        const rowEl = elements.board.children[state.currentRow];
        const cells = rowEl.querySelectorAll('.cell');
        const currentLetters = state.currentLetters[state.currentRow] || [];

        cells.forEach((cell, index) => {
            cell.textContent = currentLetters[index] || '';
        });
    };

    // 重置游戏
    const resetGame = () => {
        state = {
            ...state,
            currentRow: 0,
            currentLetters: [],
            gameOver: false,
            isWon: false
        };
        setTargetWord();
        renderBoard();
        Keyboard.resetKeyColors();
        elements.message.textContent = '';
    };

    // 绑定事件
    const bindEvents = () => {
        // 重新游玩按钮
        elements.resetBtn.addEventListener('click', resetGame);

        // 键盘输入支持（物理键盘）
        document.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            if (key >= 'a' && key <= 'z') {
                handleLetterInput(key.toUpperCase());
            } else if (key === 'backspace') {
                handleDelete();
            } else if (key === 'enter') {
                handleSubmit();
            }
        });
    };

    // 暴露公共方法
    return {
        init,
        handleLetterInput,
        handleDelete,
        handleSubmit
    };
})();