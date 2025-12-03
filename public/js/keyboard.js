const Keyboard = (() => {
    // 软键盘布局
    const KEYBOARD_LAYOUT = [
        ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
        ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
        ['enter', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'backspace']
    ];

    // DOM 元素
    const keyboardEl = document.querySelector('.keyboard');

    // 初始化软键盘
    const init = () => {
        renderKeyboard();
        bindKeyEvents();
    };

    // 渲染软键盘
    const renderKeyboard = () => {
        keyboardEl.innerHTML = '';

        KEYBOARD_LAYOUT.forEach(row => {
            const rowEl = document.createElement('div');
            rowEl.className = 'key-row';

            row.forEach(key => {
                const keyEl = document.createElement('button');
                keyEl.className = 'key';
                keyEl.textContent = key.toUpperCase();
                keyEl.dataset.key = key;

                // 给特殊键添加样式
                if (key === 'enter' || key === 'backspace') {
                    keyEl.classList.add('large');
                    keyEl.textContent = key === 'enter' ? 'ENTER' : 'DEL';
                }

                rowEl.appendChild(keyEl);
            });

            keyboardEl.appendChild(rowEl);
        });
    };

    // 绑定按键事件
    const bindKeyEvents = () => {
        const keys = keyboardEl.querySelectorAll('.key');
        keys.forEach(key => {
            key.addEventListener('click', () => {
                const keyValue = key.dataset.key;
                switch (keyValue) {
                    case 'enter':
                        Game.handleSubmit();
                        break;
                    case 'backspace':
                        Game.handleDelete();
                        break;
                    default:
                        Game.handleLetterInput(keyValue.toUpperCase());
                        break;
                }
            });
        });
    };

    // 更新按键颜色
    const updateKeyColors = (inputWord, targetWord) => {
        const keys = keyboardEl.querySelectorAll('.key');

        keys.forEach(key => {
            const keyValue = key.dataset.key;
            if (keyValue === 'enter' || keyValue === 'backspace') return;

            // 已标记正确的跳过
            if (key.classList.contains('correct')) return;

            // 检查字母状态
            if (targetWord.includes(keyValue)) {
                if (inputWord.split('')[inputWord.indexOf(keyValue)] === targetWord[targetWord.indexOf(keyValue)]) {
                    key.classList.add('correct');
                } else if (!key.classList.contains('present')) {
                    key.classList.add('present');
                }
            } else if (!key.classList.contains('present') && !key.classList.contains('correct')) {
                key.classList.add('absent');
            }
        });
    };

    // 重置按键颜色
    const resetKeyColors = () => {
        const keys = keyboardEl.querySelectorAll('.key');
        keys.forEach(key => {
            key.classList.remove('correct', 'present', 'absent');
        });
    };

    // 暴露公共方法
    return {
        init,
        updateKeyColors,
        resetKeyColors
    };
})();