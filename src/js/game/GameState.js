/**
 * GameState - 游戏状态管理
 */
class GameState {
    constructor() {
        // 基础状态
        this.isRunning = false;
        this.isPaused = false;
        this.startTime = null;
        this.elapsedTime = 0; // 秒
        this.totalDuration = 30 * 60; // 30 分钟

        // 飞机管理
        this.planes = [];
        this.nextPlaneId = 1;
        this.selectedPlane = null;

        // 计分和难度
        this.scoringEngine = new ScoringEngine();
        this.difficultyManager = new DifficultyManager();
        this.collisionDetector = new CollisionDetector();

        // 雷达配置
        this.radarCenterX = 400;
        this.radarCenterY = 300;
        this.radarRadius = 300; // 像素
        this.runwayHeading = 45; // 度

        // 边界定义
        this.bounds = {
            left: 100,
            right: 700,
            top: 0,
            bottom: 600
        };

        // 生成计数
        this.spawnTimer = 0;
        this.arrivalSpawnChance = 0.6; // 60% 概率生成进近飞机

        // 事件统计
        this.eventStats = {
            landingsSuccessful: 0,
            departuresSuccessful: 0,
            collisions: 0,
            separationViolations: 0,
            goArounds: 0
        };

        // 时间采样数据（每3分钟）
        this.samplingInterval = 3 * 60; // 秒
        this.lastSampleTime = 0;
        this.samples = [];

        // 事件回调
        this.eventCallbacks = {};
    }

    /**
     * 初始化游戏状态
     */
    initialize() {
        this.isRunning = true;
        this.isPaused = false;
        this.startTime = Date.now();
        this.elapsedTime = 0;
        this.planes = [];
        this.nextPlaneId = 1;
        this.selectedPlane = null;
        this.spawnTimer = 0;
        this.lastSampleTime = 0;

        this.scoringEngine.reset();
        this.difficultyManager.reset();
        this.collisionDetector.reset();

        this.eventStats = {
            landingsSuccessful: 0,
            departuresSuccessful: 0,
            collisions: 0,
            separationViolations: 0,
            goArounds: 0
        };

        this.samples = [];
    }

    /**
     * 更新游戏状态（每帧调用）
     */
    update(deltaTime) {
        if (!this.isRunning || this.isPaused) return;

        // 更新经过时间
        this.elapsedTime = (Date.now() - this.startTime) / 1000;

        // 检查游戏是否结束
        if (this.elapsedTime >= this.totalDuration) {
            this.isRunning = false;
            this.triggerEvent('gameEnd', { finalScore: this.scoringEngine.getScore() });
            return;
        }

        // 生成新飞机
        this.updatePlaneGeneration(deltaTime);

        // 更新所有飞机
        for (const plane of this.planes) {
            plane.update(deltaTime, this);
        }

        // 检测碰撞和间距
        this.detectCollisionsAndSeparations();

        // 检查飞机是否离开管制区或着陆
        this.checkOutOfBounds();

        // 更新难度
        this.difficultyManager.updateDifficulty(this.scoringEngine.getScore(), this.planes.length);

        // 采样数据
        this.sampleData();
    }

    /**
     * 更新飞机生成
     */
    updatePlaneGeneration(deltaTime) {
        const maxPlanes = this.difficultyManager.getMaxPlanes();

        // 如果在空飞机已达上限，不生成新飞机
        if (this.planes.length >= maxPlanes) {
            return;
        }

        this.spawnTimer += deltaTime;
        const spawnInterval = this.difficultyManager.getCurrentSpawnInterval();

        if (this.spawnTimer >= spawnInterval) {
            this.spawnPlane();
            this.spawnTimer = 0;
        }
    }

    /**
     * 生成一架新飞机
     */
    spawnPlane() {
        const isArrival = Math.random() < this.arrivalSpawnChance;
        const type = isArrival ? 'arrival' : 'departure';

        let x, y;
        if (isArrival) {
            // 进近飞机：从四周进入雷达
            const side = Math.floor(Math.random() * 4);
            switch (side) {
                case 0: // 顶部
                    x = Math.random() * 600 + 100;
                    y = 0;
                    break;
                case 1: // 底部
                    x = Math.random() * 600 + 100;
                    y = 600;
                    break;
                case 2: // 左侧
                    x = 0;
                    y = Math.random() * 600;
                    break;
                case 3: // 右侧
                    x = 800;
                    y = Math.random() * 600;
                    break;
            }
        } else {
            // 起飞飞机：从机场出发
            x = this.radarCenterX + (Math.random() - 0.5) * 20;
            y = this.radarCenterY + (Math.random() - 0.5) * 20;
        }

        const plane = new Plane(this.nextPlaneId++, x, y, type);
        this.planes.push(plane);

        console.log(`[Spawn] ${plane.callsign} (${type})`);
    }

    /**
     * 检测碰撞和间距
     */
    detectCollisionsAndSeparations() {
        const result = this.collisionDetector.detectAll(this.planes);

        // 处理新碰撞
        for (const { plane1, plane2 } of result.newCollisions) {
            this.onCollisionEvent(plane1, plane2);
        }

        // 处理持续碰撞（每秒扣分）
        for (const { plane1, plane2 } of result.ongoingCollisions) {
            this.scoringEngine.updateScore('collision', plane1);
            this.scoringEngine.updateScore('collision', plane2);
        }

        // 处理新间距违规
        for (const { plane1, plane2 } of result.newSeparationViolations) {
            this.onSeparationViolationEvent(plane1, plane2);
        }

        // 处理持续间距违规（每秒扣分）
        for (const { plane1, plane2 } of result.ongoingSeparationViolations) {
            this.scoringEngine.updateScore('separation_violation', plane1);
            this.scoringEngine.updateScore('separation_violation', plane2);
        }

        // 处理已清除的违规
        for (const { type } of result.clearedViolations) {
            if (type === 'separation') {
                this.triggerEvent('separationCleared');
            }
        }
    }

    /**
     * 检查飞机是否离开管制区或完成着陆/起飞
     */
    checkOutOfBounds() {
        const planesToRemove = [];

        for (const plane of this.planes) {
            if (plane.status === 'landed' || plane.status === 'departed') {
                // 已完成任务，移除飞机
                planesToRemove.push(plane);
            } else if (plane.isOutOfBounds(this.bounds)) {
                // 在指定任务前离开管制区
                if (plane.type === 'departure') {
                    // 起飞飞机未达 13000ft 就离开了
                    if (plane.altitude < 12800) {
                        this.scoringEngine.updateScore('departure_fail', plane);
                        this.eventStats.goArounds++;
                    }
                }
                planesToRemove.push(plane);
            }
        }

        // 移除完成或越界的飞机
        for (const plane of planesToRemove) {
            const index = this.planes.indexOf(plane);
            if (index > -1) {
                this.planes.splice(index, 1);
                console.log(`[Remove] ${plane.callsign} (status: ${plane.status})`);
            }
        }
    }

    /**
     * 碰撞事件处理
     */
    onCollisionEvent(plane1, plane2) {
        this.eventStats.collisions++;
        this.triggerEvent('collision', { plane1, plane2 });
    }

    /**
     * 间距违规事件处理
     */
    onSeparationViolationEvent(plane1, plane2) {
        this.eventStats.separationViolations++;
        this.triggerEvent('separationViolation', { plane1, plane2 });
    }

    /**
     * 外部飞机事件处理（着陆成功、起飞成功等）
     */
    onPlaneEvent(eventType, plane) {
        switch (eventType) {
            case 'landing_success':
                this.scoringEngine.updateScore('landing_success', plane);
                this.eventStats.landingsSuccessful++;
                this.triggerEvent('landingSuccess', { plane });
                break;

            case 'departure_success':
                this.scoringEngine.updateScore('departure_success', plane);
                this.eventStats.departuresSuccessful++;
                this.triggerEvent('departureSuccess', { plane });
                break;

            case 'goAround':
                this.scoringEngine.updateScore('goAround', plane);
                this.eventStats.goArounds++;
                this.triggerEvent('goAround', { plane });
                break;
        }
    }

    /**
     * 采样数据（每 3 分钟一次）
     */
    sampleData() {
        if (this.elapsedTime - this.lastSampleTime >= this.samplingInterval) {
            const sample = {
                timestamp: this.elapsedTime,
                score: this.scoringEngine.getScore(),
                activePlanes: this.planes.length,
                maxPlanes: this.difficultyManager.getMaxPlanes(),
                stats: { ...this.eventStats },
                collisions: this.collisionDetector.collisions.size,
                separationViolations: this.collisionDetector.separationViolations.size
            };

            this.samples.push(sample);
            this.lastSampleTime = this.elapsedTime;

            console.log(`[Sample] t=${sample.timestamp.toFixed(1)}s, score=${sample.score}, planes=${sample.activePlanes}`);
        }
    }

    /**
     * 选择飞机
     */
    selectPlane(planeId) {
        this.selectedPlane = this.planes.find(p => p.id === planeId) || null;
    }

    /**
     * 获取选中的飞机
     */
    getSelectedPlane() {
        return this.selectedPlane;
    }

    /**
     * 注册事件回调
     */
    on(eventName, callback) {
        if (!this.eventCallbacks[eventName]) {
            this.eventCallbacks[eventName] = [];
        }
        this.eventCallbacks[eventName].push(callback);
    }

    /**
     * 触发事件
     */
    triggerEvent(eventName, data) {
        if (this.eventCallbacks[eventName]) {
            for (const callback of this.eventCallbacks[eventName]) {
                callback(data);
            }
        }
    }

    /**
     * 获取所有样本数据
     */
    getSamples() {
        return this.samples;
    }

    /**
     * 获取最终统计
     */
    getFinalStats() {
        return {
            finalScore: this.scoringEngine.getScore(),
            elapsedTime: this.elapsedTime,
            stats: this.eventStats,
            samples: this.samples,
            scoringHistory: this.scoringEngine.getHistory()
        };
    }
}
