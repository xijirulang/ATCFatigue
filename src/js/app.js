/**
 * app.js - 应用主程序入口
 */

let game = null;

// 应用启动
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing ATC Fatigue Detection Platform...');

    // 创建游戏实例
    game = new AtcGame();

    // 添加快捷键支持
    document.addEventListener('keydown', handleKeyboard);

    // 启动游戏
    game.start();

    console.log('Game started!');

    // 添加一些调试信息到控制台
    window.game = game; // 暴露到全局作用域便于调试
    window.gameState = game.gameState;
});

/**
 * 键盘事件处理
 */
function handleKeyboard(e) {
    switch (e.key) {
        case ' ': // 空格 - 暂停/继续
            e.preventDefault();
            game.togglePause();
            break;

        case 'Escape': // ESC - 取消选择
            e.preventDefault();
            game.gameState.selectPlane(null);
            game.uiController.hideControlPanel();
            break;

        case 'ArrowUp': // 上箭头 - 上升
            e.preventDefault();
            if (game.gameState.selectedPlane) {
                game.uiController.increaseAltitudeCommand();
            }
            break;

        case 'ArrowDown': // 下箭头 - 下降
            e.preventDefault();
            if (game.gameState.selectedPlane) {
                game.uiController.decreaseAltitudeCommand();
            }
            break;

        case 'h': // H - HOLD
        case 'H':
            e.preventDefault();
            if (game.gameState.selectedPlane) {
                game.uiController.toggleHoldCommand();
            }
            break;

        case 's': // S - SID
        case 'S':
            e.preventDefault();
            if (game.gameState.selectedPlane) {
                game.uiController.activateSIDCommand();
            }
            break;
    }
}

/**
 * 清理资源（页面卸载时）
 */
window.addEventListener('beforeunload', () => {
    if (game) {
        game.stop();
    }
});

// 添加接收错误处理
window.addEventListener('error', (event) => {
    console.error('Uncaught error:', event.error);
    if (game && game.uiController) {
        game.uiController.addLogEntry(`错误: ${event.error.message}`, 'error');
    }
});
