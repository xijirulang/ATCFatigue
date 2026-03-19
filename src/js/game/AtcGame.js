/**
 * AtcGame - ATC 游戏主类
 */
class AtcGame {
    constructor() {
        this.canvas = document.getElementById('radarCanvas');
        this.gameState = new GameState();
        this.renderer = new Renderer(this.canvas);
        this.uiController = new UIController(this.gameState, this.renderer);
        this.eventManager = new EventManager();

        this.isInitialized = false;
        this.lastFrameTime = 0;
        this.fps = 0;
        this.frameCount = 0;

        this.setupEventCircle();
    }

    /**
     * 设置事件循环和回调
     */
    setupEventCircle() {
        // 游戏事件触发的计分回调已通过 GameState 处理

        // 设置 UI 事件的特殊处理
        const self = this;

        // 检测突发事件
        setInterval(() => {
            if (!this.gameState.isRunning) return;

            if (this.eventManager.shouldTriggerEvent(this.gameState.elapsedTime)) {
                const event = this.eventManager.triggerRandomEvent(this.gameState.elapsedTime);
                if (event) {
                    this.showEventModal(event);
                }
            }
        }, 1000); // 每秒检查一次
    }

    /**
     * 初始化游戏
     */
    initialize() {
        if (this.isInitialized) return;

        this.gameState.initialize();
        this.eventManager.reset();
        this.isInitialized = true;

        // 生成初始飞机
        this.gameState.spawnPlane();
        this.gameState.spawnPlane();

        console.log('Game initialized');
    }

    /**
     * 启动游戏
     */
    start() {
        if (!this.isInitialized) {
            this.initialize();
        }

        this.gameState.isRunning = true;
        this.lastFrameTime = Date.now();

        this.uiController.addLogEntry('游戏开始！', 'info');

        this.gameLoop();
    }

    /**
     * 暂停/继续游戏
     */
    togglePause() {
        this.gameState.isPaused = !this.gameState.isPaused;
        if (this.gameState.isPaused) {
            this.uiController.addLogEntry('游戏暂停', 'info');
        } else {
            this.uiController.addLogEntry('游戏继续', 'info');
        }
    }

    /**
     * 停止游戏
     */
    stop() {
        this.gameState.isRunning = false;
        this.isInitialized = false;

        const stats = this.gameState.getFinalStats();
        console.log('Game ended', stats);

        this.uiController.addLogEntry('游戏已停止', 'info');
    }

    /**
     * 游戏主循环
     */
    gameLoop() {
        if (!this.gameState.isRunning) {
            return;
        }

        const currentTime = Date.now();
        const deltaTime = Math.min((currentTime - this.lastFrameTime) / 1000, 0.1); // 限制最大步长
        this.lastFrameTime = currentTime;

        // 更新游戏状态
        this.gameState.update(deltaTime);

        // 更新 UI
        this.uiController.updateDisplay();

        // 渲染场景
        this.renderer.render(this.gameState);

        // 计算 FPS
        this.frameCount++;
        if (this.frameCount % 60 === 0) {
            this.fps = Math.round(1 / deltaTime);
            // console.log(`FPS: ${this.fps}`);
        }

        // 继续循环
        requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * 显示突发事件弹窗
     */
    showEventModal(event) {
        const modal = document.getElementById('eventModal');
        const eventTitle = document.getElementById('eventTitle');
        const eventDescription = document.getElementById('eventDescription');
        const eventTimer = document.getElementById('eventTimer');

        eventTitle.textContent = event.title;
        eventDescription.textContent = event.description;

        // 更新选项按钮
        for (let i = 0; i < 4; i++) {
            const optionElement = document.getElementById(`option${i}`);
            const optionBtn = document.querySelectorAll('.event-option')[i];
            optionElement.textContent = event.options[i];

            optionBtn.onclick = () => this.handleEventChoice(i, event);
        }

        // 显示弹窗
        modal.classList.remove('hidden');

        // 倒计时
        let remainingTime = this.eventManager.eventTimeoutDuration;
        const timerInterval = setInterval(() => {
            remainingTime--;
            eventTimer.textContent = `${remainingTime}s`;

            if (remainingTime <= 0) {
                clearInterval(timerInterval);

                // 事件超时
                const result = this.eventManager.timeoutEvent();
                if (result) {
                    this.handleEventResult(result);
                }

                modal.classList.add('hidden');
            }
        }, 1000);

        // 保存 timerInterval 以便后续清除
        this.currentEventTimerInterval = timerInterval;
    }

    /**
     * 处理事件选择
     */
    handleEventChoice(optionIndex, event) {
        const modal = document.getElementById('eventModal');

        // 清除计时器
        if (this.currentEventTimerInterval) {
            clearInterval(this.currentEventTimerInterval);
        }

        // 提交选择
        const result = this.eventManager.submitEventChoice(optionIndex);
        if (result) {
            this.handleEventResult(result);
        }

        // 隐藏弹窗
        modal.classList.add('hidden');
    }

    /**
     * 处理事件结果
     */
    handleEventResult(result) {
        if (result.success) {
            this.gameState.scoringEngine.updateScore('event_success', null);
            this.uiController.addLogEntry(`✓ ${result.eventTitle} 处置成功 +15分 (反应时间: ${Math.round(result.reactionTime / 1000)}s)`, 'success');
        } else {
            this.gameState.scoringEngine.updateScore('event_failure', null);
            const reason = result.timeout ? '超时' : '选择错误';
            this.uiController.addLogEntry(`✗ ${result.eventTitle} 处置失败 (${reason}) -15分`, 'error');
        }
    }

    /**
     * 获取最终统计
     */
    getStats() {
        return this.gameState.getFinalStats();
    }
}
