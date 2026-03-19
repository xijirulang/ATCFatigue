/**
 * 飞机类 - 管理单架飞机的状态和行为
 */
class Plane {
    constructor(id, x, y, type = 'arrival') {
        this.id = id; // 飞机编号
        this.callsign = this.generateCallsign(); // 呼号
        this.type = type; // 'arrival' 或 'departure'

        // 位置和速度
        this.x = x;
        this.y = y;
        this.speed = 20; // 像素/秒
        this.heading = 0; // 0-359 度
        this.targetHeading = this.heading;

        // 高度管理
        this.altitude = this.type === 'departure' ? 1000 : 8000; // 英尺
        this.targetAltitude = this.altitude;
        this.altitudeChangeRate = 200; // 英尺/秒

        // 飞机状态
        this.status = 'normal'; // 'normal', 'landing', 'landed', 'departed', 'holding'
        this.holdPosition = null; // 如果开启 HOLD，存储盘旋中心位置
        this.sidActive = false; // SID 程序是否激活
        this.sidPhase = null; // SID 阶段: 'descent', 'approach', 'climb', null

        // 着陆相关
        this.approachDistance = null;
        this.approachAngle = null;
        this.targetRunwayHeading = 45; // 跑道方向

        // 历史轨迹 - 用于显示飞行路径
        this.history = [];
        this.historyUpdateCounter = 0;
        this.historyUpdateInterval = 15; // 每15帧记录一次

        // 创建时间戳
        this.createdAt = Date.now();

        // 颜色编码
        this.color = this.type === 'arrival' ? '#22d3ee' : '#10b981';
    }

    /**
     * 生成随机呼号（模拟真实航班）
     */
    generateCallsign() {
        const airlines = ['CCA', 'CHH', 'CES', 'CSN', 'CSC', 'CAI', 'BJS'];
        const airline = airlines[Math.floor(Math.random() * airlines.length)];
        const number = String(Math.floor(Math.random() * 9000) + 100);
        return `${airline}${number}`;
    }

    /**
     * 更新飞机状态（每帧调用）
     */
    update(deltaTime, gameState) {
        if (this.status === 'landed' || this.status === 'departed') {
            return;
        }

        // 如果启用 SID，执行自动程序
        if (this.sidActive) {
            this.executeSID(deltaTime, gameState);
        } else {
            // 手动控制模式
            this.updateManualControl(deltaTime);
        }

        // 更新轨迹历史
        this.updateHistory();
    }

    /**
     * 手动控制模式下的更新
     */
    updateManualControl(deltaTime) {
        // 平滑航向变化
        if (this.targetHeading !== this.heading) {
            const diff = this.targetHeading - this.heading;
            const normalizedDiff = ((diff + 180) % 360) - 180; // 取最小转角
            const maxTurn = 1.2 * deltaTime; // 最大转速
            this.heading += Math.sign(normalizedDiff) * Math.min(Math.abs(normalizedDiff), maxTurn);
            this.heading = ((this.heading % 360) + 360) % 360;
        }

        // 平滑高度变化
        if (this.targetAltitude !== this.altitude) {
            const altDiff = this.targetAltitude - this.altitude;
            const maxAltChange = this.altitudeChangeRate * deltaTime;
            this.altitude += Math.sign(altDiff) * Math.min(Math.abs(altDiff), maxAltChange);
        }

        // 如果启用 HOLD，在原地盘旋
        if (this.status === 'holding' && this.holdPosition) {
            this.x = this.holdPosition.x + Math.cos((this.heading * Math.PI) / 180) * 20;
            this.y = this.holdPosition.y + Math.sin((this.heading * Math.PI) / 180) * 20;
            this.heading = (this.heading + 0.5) % 360; // 缓慢转圈
        } else {
            // 正常移动
            const headingRad = (this.heading * Math.PI) / 180;
            this.x += Math.cos(headingRad) * this.speed * deltaTime;
            this.y += Math.sin(headingRad) * this.speed * deltaTime;
        }
    }

    /**
     * 执行 SID 自动程序
     */
    executeSID(deltaTime, gameState) {
        if (this.type === 'arrival') {
            this.executeLandingSID(deltaTime, gameState);
        } else {
            this.executeDepartureSID(deltaTime, gameState);
        }
    }

    /**
     * 着陆 SID - 自动进近和着陆
     */
    executeLandingSID(deltaTime, gameState) {
        const radarCenterX = gameState.radarCenterX;
        const radarCenterY = gameState.radarCenterY;
        const runwayHeading = gameState.runwayHeading;

        if (this.sidPhase === null) {
            this.sidPhase = 'descent'; // 第一阶段：下降
        }

        // 计算到机场的距离和角度
        const dx = radarCenterX - this.x;
        const dy = radarCenterY - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const angleToAirport = (Math.atan2(dy, dx) * 180) / Math.PI;

        if (this.sidPhase === 'descent') {
            // 下降到 2000 英尺，同时朝向机场
            this.targetHeading = angleToAirport;
            this.targetAltitude = 2000;

            if (this.altitude <= 2100 && distance < 150) {
                this.sidPhase = 'approach';
            }
        } else if (this.sidPhase === 'approach') {
            // 进近阶段：对准跑道，继续下降
            this.targetHeading = runwayHeading;
            this.targetAltitude = 300;

            // 检查是否对准跑道（角度误差 < 10 度）
            const headingDiff = Math.abs(this.heading - runwayHeading);
            const normalizedDiff = headingDiff > 180 ? 360 - headingDiff : headingDiff;

            // 更新进近角度
            this.approachAngle = normalizedDiff;
            this.approachDistance = distance;

            if (
                distance < 50 &&
                this.altitude < 350 &&
                normalizedDiff < 10
            ) {
                // 着陆成功
                this.status = 'landed';
                this.sidActive = false;
                this.sidPhase = null;
                gameState.onPlaneEvent('landing_success', this);
                return;
            }

            // 复飞检测：如果高度太低但没有对准跑道
            if (this.altitude < 200 && normalizedDiff > 15) {
                this.triggerGoAround(gameState);
            }
        }

        // 更新高度和航向
        this.updateManualControl(deltaTime);
    }

    /**
     * 起飞 SID - 自动爬升到 13000 英尺
     */
    executeDepartureSID(deltaTime, gameState) {
        const radarCenterX = gameState.radarCenterX;
        const radarCenterY = gameState.radarCenterY;

        if (this.sidPhase === null) {
            this.sidPhase = 'climb';
        }

        if (this.sidPhase === 'climb') {
            // 远离机场，自动爬升
            const dx = this.x - radarCenterX;
            const dy = this.y - radarCenterY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const angleAwayFromAirport = (Math.atan2(dy, dx) * 180) / Math.PI;

            this.targetHeading = angleAwayFromAirport;
            this.targetAltitude = 13000;

            // 检查是否达到离管制区条件
            if (this.altitude >= 12800 && distance > 200) {
                this.status = 'departed';
                this.sidActive = false;
                this.sidPhase = null;
                gameState.onPlaneEvent('departure_success', this);
                return;
            }
        }

        this.updateManualControl(deltaTime);
    }

    /**
     * 触发复飞
     */
    triggerGoAround(gameState) {
        this.status = 'normal';
        this.sidActive = false;
        this.sidPhase = null;
        this.targetAltitude = 3000; // 重新爬升
        gameState.onPlaneEvent('goAround', this);
    }

    /**
     * 设置目标航向
     */
    setTargetHeading(heading) {
        this.targetHeading = ((heading % 360) + 360) % 360;
    }

    /**
     * 设置目标高度
     */
    setTargetAltitude(altitude) {
        this.targetAltitude = Math.max(0, Math.min(35000, altitude));
    }

    /**
     * 增加/减少高度
     */
    adjustAltitude(delta) {
        this.setTargetAltitude(this.targetAltitude + delta);
    }

    /**
     * 开启 HOLD 指令
     */
    enableHold() {
        if (this.status === 'normal') {
            this.status = 'holding';
            this.holdPosition = { x: this.x, y: this.y };
        }
    }

    /**
     * 关闭 HOLD 指令
     */
    disableHold() {
        if (this.status === 'holding') {
            this.status = 'normal';
            this.holdPosition = null;
        }
    }

    /**
     * 激活 SID 程序
     */
    activateSID() {
        if (this.status === 'normal' || this.status === 'holding') {
            this.sidActive = true;
            if (this.status === 'holding') {
                this.disableHold();
            }
        }
    }

    /**
     * 更新轨迹历史
     */
    updateHistory() {
        this.historyUpdateCounter++;
        if (this.historyUpdateCounter >= this.historyUpdateInterval) {
            this.history.push({ x: this.x, y: this.y });
            if (this.history.length > 8) {
                this.history.shift();
            }
            this.historyUpdateCounter = 0;
        }
    }

    /**
     * 获取飞机信息（用于 UI 显示）
     */
    getInfo() {
        return {
            id: this.id,
            callsign: this.callsign,
            altitude: Math.round(this.altitude),
            targetAltitude: Math.round(this.targetAltitude),
            heading: Math.round(this.heading),
            speed: Math.round(this.speed),
            status: this.status,
            type: this.type
        };
    }

    /**
     * 检查是否超出管制区
     */
    isOutOfBounds(bounds) {
        return (
            this.x < bounds.left - 50 ||
            this.x > bounds.right + 50 ||
            this.y < bounds.top - 50 ||
            this.y > bounds.bottom + 50
        );
    }
}
