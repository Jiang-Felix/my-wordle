const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// 读取单词文件
const wordsFilePath = path.join(__dirname, '../public/word.txt');
let wordList = [];

try {
    const data = fs.readFileSync(wordsFilePath, 'utf8');
    wordList = data.split('\n')
        .map(word => word.trim().toLowerCase())
        .filter(word => word.length === 5 && /^[a-z]+$/.test(word));
    console.log(`成功加载 ${wordList.length} 个单词`);
} catch (err) {
    console.error('读取单词文件失败:', err);
    // 默认单词列表作为后备
    wordList = ['apple', 'brave', 'cloud', 'dream', 'earth', 'flash', 'grape', 'heart', 'irony', 'jolly'];
}

// 存储游戏状态（在实际应用中应使用数据库）
const games = new Map();

// 获取随机单词
function getRandomWord() {
    const randomIndex = Math.floor(Math.random() * wordList.length);
    return wordList[randomIndex];
}

// 验证单词是否在列表中
function isValidWord(word) {
    return wordList.includes(word.toLowerCase());
}

// 比较猜测与目标单词
function compareWords(guess, target) {
    const result = [];
    const targetLetters = target.split('');
    const guessLetters = guess.split('');
    const letterCounts = {};

    // 统计目标单词中每个字母的数量
    for (const letter of targetLetters) {
        letterCounts[letter] = (letterCounts[letter] || 0) + 1;
    }

    // 第一遍：标记正确位置（绿色）
    for (let i = 0; i < 5; i++) {
        if (guessLetters[i] === targetLetters[i]) {
            result[i] = { letter: guessLetters[i], status: 'correct' };
            letterCounts[guessLetters[i]]--;
        }
    }

    // 第二遍：标记错误位置（黄色）或不存在（灰色）
    for (let i = 0; i < 5; i++) {
        if (!result[i]) {
            if (letterCounts[guessLetters[i]] > 0) {
                result[i] = { letter: guessLetters[i], status: 'present' };
                letterCounts[guessLetters[i]]--;
            } else {
                result[i] = { letter: guessLetters[i], status: 'absent' };
            }
        }
    }

    return result;
}

// 清理过期的游戏（24小时后）
function cleanupExpiredGames() {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;

    for (const [gameId, gameData] of games.entries()) {
        if (now - gameData.createdAt > oneDay) {
            games.delete(gameId);
        }
    }
}

// 定时清理过期游戏（每小时一次）
setInterval(cleanupExpiredGames, 60 * 60 * 1000);

// API端点：获取新游戏
app.get('/api/new-game', (req, res) => {
    const targetWord = getRandomWord();
    const gameId = `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    games.set(gameId, {
        targetWord,
        guesses: [],
        createdAt: Date.now(),
        attempts: 0
    });

    console.log(`新游戏创建: ${gameId}, 目标单词: ${targetWord}`);

    res.json({
        gameId,
        message: '新游戏已创建'
    });
});

// API端点：提交猜测
app.post('/api/guess', (req, res) => {
    const { guess, gameId } = req.body;

    if (!gameId) {
        return res.status(400).json({ error: '缺少游戏ID' });
    }

    if (!guess || guess.length !== 5) {
        return res.status(400).json({ error: '请输入5个字母的单词' });
    }

    const guessLower = guess.toLowerCase();

    if (!isValidWord(guessLower)) {
        return res.status(400).json({ error: '单词不在列表中' });
    }

    const gameData = games.get(gameId);

    if (!gameData) {
        return res.status(404).json({ error: '游戏不存在或已过期' });
    }

    if (gameData.attempts >= 6) {
        return res.status(400).json({ error: '游戏已结束，已达最大尝试次数' });
    }

    const targetWord = gameData.targetWord;
    const result = compareWords(guessLower, targetWord);
    const isCorrect = guessLower === targetWord;

    // 更新游戏状态
    gameData.guesses.push({
        word: guessLower,
        result: result,
        timestamp: Date.now()
    });
    gameData.attempts++;

    games.set(gameId, gameData);

    const response = {
        result,
        isCorrect,
        attempts: gameData.attempts,
        remainingAttempts: 6 - gameData.attempts
    };

    // 如果游戏结束，返回目标单词
    if (isCorrect || gameData.attempts >= 6) {
        response.gameOver = true;
        response.targetWord = targetWord;
    }

    console.log(`游戏 ${gameId}: 猜测 "${guessLower}", 目标 "${targetWord}", 结果 ${isCorrect ? '正确' : '错误'}`);

    res.json(response);
});

// API端点：验证单词
app.get('/api/validate/:word', (req, res) => {
    const word = req.params.word.toLowerCase();
    res.json({ isValid: isValidWord(word) });
});

// API端点：获取游戏状态（用于调试）
app.get('/api/game/:gameId', (req, res) => {
    const gameData = games.get(req.params.gameId);

    if (!gameData) {
        return res.status(404).json({ error: '游戏不存在' });
    }

    res.json({
        targetWord: gameData.targetWord,
        guesses: gameData.guesses,
        attempts: gameData.attempts,
        createdAt: new Date(gameData.createdAt).toISOString()
    });
});

// API端点：获取当前游戏数量（用于调试）
app.get('/api/games-count', (req, res) => {
    res.json({ count: games.size });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log(`请确保 public/word.txt 文件存在并包含5字母单词`);
});