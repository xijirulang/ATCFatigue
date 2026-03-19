/**
 * UIController - UI 和交互控制
 */
class UIController {
    constructor(gameState, renderer) {
        this.gameState = gameState;
        this.renderer = renderer;

        // DOM 元素
        this.scoreDisplay = document.getElementById('scoreDisplay');
        this.planeCountDisplay = document.getElementById('planeCountDisplay');
        this.timeDisplay = document.getElementById('timeDisplay');
        this.controlPanel = document.getElementById('controlPanel');
        this.closePanel = document.getElementById('closePanel');
        this.eventLog = document.getElementById('eventLog');
        this.warningsContainer = document.getElementById('warningsContainer');

        // 控制面板元素
        this.planeLabel = document.getElementById('planeLabel');
        this.altitudeValue = document.getElementById('altitudeValue');
        this.speedValue = document.getElementById('speedValue');
        this.headingValue = document.getElementById('headingValue');

        // 控制按钮
        this.increaseAltitude = document.getElementById('increaseAltitude');
        this.decreaseAltitude = document.getElementById('decreaseAltitude');
        this.increaseSpeed = document.getElementById('increaseSpeed');
        this.decreaseSpeed = document.getElementById('decreaseSpeed');
        this.holdButton = document.getElementById('holdButton');
        this.sidButton = document.getElementById('sidButton');

        this.setupEventListeners();
        this.logEntries = [];
        this.maxLogEntries = 10;
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 飞机选择
        this.renderer.canvas.addEventListener('click', (e) => this.onCanvasClick(e));

        // 飞机拖动
        this.renderer.canvas.addEventListener('mousemove', (e) => this.onCanvasMouseMove(e));

        // 关闭控制面板
        this.closePanel.addEventListener('click', () => this.hideControlPanel());

        // 高度控制
        this.increaseAltitude.addEventListener('click', () => this.increaseAltitudeCommand());
        this.decreaseAltitude.addEventListener('click', () => this.decreaseAltitudeCommand());

        // 速度控制
        this.increaseSpeed.addEventListener('click', () => this.increaseSpeedCommand());
        this.decreaseSpeed.addEventListener('click', () => this.decreaseSpeedCommand());

        // HOLD 和 SID 指令
        this.holdButton.addEventListener('click', () => this.toggleHoldCommand());
        this.sidButton.addEventListener('click', () => this.activateSIDCommand());

        // 游戏事件
        this.gameState.on('landingSuccess', (data) => this.onLandingSuccess(data));
        this.gameState.on('departureSuccess', (data) => this.onDepartureSuccess(data));
        this.gameState.on('collision', (data) => this.onCollision(data));
        this.gameState.on('separationViolation', (data) => this.onSeparationViolation(data));
        this.gameState.on('goAround', (data) => this.onGoAround(data));
        this.gameState.on('gameEnd', (data) => this.onGameEnd(data));
    }

    /**
     * Canvas 点击事件 - 选择飞机
     */
    onCanvasClick(e) {
        const rect = this.renderer.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // 查找点击范围内的飞机
        for (const plane of this.gameState.planes) {
            const dx = plane.x - mouseX;
            const dy = plane.y - mouseY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 20) {
                this.gameState.selectPlane(plane.id);
                this.showControlPanel(plane);
                return;
            }
        }

        // 没有选中任何飞机
        this.hideControlPanel();
        this.gameState.selectPlane(null);
    }

    /**
     * Canvas 鼠标移动事件 - 拖动规划路线
     */
    onCanvasMouseMove(e) {
        if (e.buttons !== 1) return; // 不是左键按下
        if (!this.gameState.selectedPlane) return;

        const rect = this.renderer.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const dx = mouseX - this.gameState.selectedPlane.x;
        const dy = mouseY - this.gameState.selectedPlane.y;

        // 计算目标航向
        const targetHeading = (Math.atan2(dy, dx) * 180) / Math.PI;
        this.gameState.selectedPlane.setTargetHeading(targetHeading);
    }

    /**
     * 显示控制面板
     */
    showControlPanel(plane) {
        this.controlPanel.classList.remove('hidden');
        this.updateControlPanel(plane);
    }

    /**
     * 隐藏控制面板
     */
    hideControlPanel() {
        this.controlPanel.classList.add('hidden');
    }

    /**
     * 更新控制面板显示
     */
    updateControlPanel(plane) {
        this.planeLabel.textContent = plane.callsign;
        this.altitudeValue.textContent = Math.round(plane.altitude);
        this.speedValue.textContent = Math.round(plane.speed);
        this.headingValue.textContent = Math.round(plane.heading);

        // 更新 HOLD 按钮状态
        if (plane.status === 'holding') {
            this.holdButton.textContent = '取消 HOLD';
            this.holdButton.classList.add('active');
        } else {
            this.holdButton.textContent = 'HOLD（盘旋等待）';
            this.holdButton.classList.remove('active');
        }

        // 更新 SID 按钮状态
        if (plane.sidActive) {
            this.sidButton.textContent = '取消 SID';
            this.sidButton.classList.add('active');
        } else {
            this.sidButton.textContent = 'SID（自动程序）';
            this.sidButton.classList.remove('active');
        }
    }

    /**
     * 上升指令
     */
    increaseAltitudeCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            plane.adjustAltitude(1000);
            this.updateControlPanel(plane);
            this.addLogEntry(`${plane.callsign} 上升到 ${Math.round(plane.targetAltitude)} ft`);
        }
    }

    /**
     * 下降指令
     */
    decreaseAltitudeCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            plane.adjustAltitude(-1000);
            this.updateControlPanel(plane);
            this.addLogEntry(`${plane.callsign} 下降到 ${Math.round(plane.targetAltitude)} ft`);
        }
    }

    /**
     * 加速指令
     */
    increaseSpeedCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            plane.speed = Math.min(plane.speed + 50, 450);
            this.updateControlPanel(plane);
            this.addLogEntry(`${plane.callsign} 加速到 ${Math.round(plane.speed)} kt`, 'info');
        }
    }

    /**
     * 减速指令
     */
    decreaseSpeedCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            plane.speed = Math.max(plane.speed - 50, 150);
            this.updateControlPanel(plane);
            this.addLogEntry(`${plane.callsign} 减速到 ${Math.round(plane.speed)} kt`, 'info');
        }
    }

    /**
     * 切换 HOLD 指令
     */
    toggleHoldCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            if (plane.status === 'holding') {
                plane.disableHold();
                this.addLogEntry(`${plane.callsign} 取消 HOLD`, 'info');
            } else {
                plane.enableHold();
                this.addLogEntry(`${plane.callsign} 开启 HOLD`, 'info');
            }
            this.updateControlPanel(plane);
        }
    }

    /**
     * 激活 SID 指令
     */
    activateSIDCommand() {
        const plane = this.gameState.selectedPlane;
        if (plane) {
            if (!plane.sidActive) {
                plane.activateSID();
                const procedure = plane.type === 'arrival' ? '进近' : '起飞';
                this.addLogEntry(`${plane.callsign} 激活 SID (${procedure})`, 'success');
            }
            this.updateControlPanel(plane);
        }
    }

    /**
     * 更新 UI 显示
     */
    updateDisplay() {
        // 更新分数
        this.scoreDisplay.textContent = this.gameState.scoringEngine.getScore();

        // 更新飞机数
        this.planeCountDisplay.textContent = this.gameState.planes.length;

        // 更新时间
        const minutes = Math.floor(this.gameState.elapsedTime / 60);
        const seconds = Math.floor(this.gameState.elapsedTime % 60);
        this.timeDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        // 更新控制面板
        if (this.gameState.selectedPlane) {
            this.updateControlPanel(this.gameState.selectedPlane);
        }
    }

    /**
     * 添加日志条目
     */
    addLogEntry(message, type = 'info') {
        this.logEntries.unshift({
            message,
            type,
            timestamp: new Date().toLocaleTimeString()
        });

        if (this.logEntries.length > this.maxLogEntries) {
            this.logEntries.pop();
        }

        this.refreshLogDisplay();
    }

    /**
     * 刷新日志显示
     */
    refreshLogDisplay() {
        this.eventLog.innerHTML = '';
        for (const entry of this.logEntries) {
            const div = document.createElement('div');
            div.className = `log-entry ${entry.type}`;
            div.textContent = `[${entry.timestamp}] ${entry.message}`;
            this.eventLog.appendChild(div);
        }
    }

    /**
     * 显示警告
     */
    showWarning(message, type = 'warning') {
        const warning = document.createElement('div');
        warning.className = `warning warning-${type}`;
        warning.textContent = message;
        this.warningsContainer.appendChild(warning);

        setTimeout(() => {
            warning.remove();
        }, 5000);
    }

    /**
     * 游戏事件回调
     */
    onLandingSuccess(data) {
        this.addLogEntry(`✓ ${data.plane.callsign} 成功着陆 +10分`, 'success');
    }

    onDepartureSuccess(data) {
        this.addLogEntry(`✓ ${data.plane.callsign} 成功离开管制区 +5分`, 'success');
    }

    onCollision(data) {
        this.addLogEntry(`✗ 碰撞: ${data.plane1.callsign} 与 ${data.plane2.callsign} -10/秒`, 'error');
        this.showWarning('碰撞！', 'collision');
    }

    onSeparationViolation(data) {
        this.addLogEntry(`⚠ 间距违规: ${data.plane1.callsign} 与 ${data.plane2.callsign} -5/秒`, 'warning');
        this.showWarning('间距不足！', 'separation');
    }

    onGoAround(data) {
        this.addLogEntry(`${data.plane.callsign} 复飞 -10分`, 'warning');
    }

    onGameEnd(data) {
        this.addLogEntry(`游戏结束! 最终分数: ${data.finalScore}`, 'info');
    }
}
