/**
 * CollisionDetector - 碰撞和间距检测
 */
class CollisionDetector {
    constructor() {
        this.separationViolations = new Map(); // 记录间距违规的飞机对
        this.collisions = new Map(); // 记录发生碰撞的飞机对

        // 安全标准
        this.minHorizontalDistance = 3; // NM
        this.minVerticalDistance = 1000; // 英尺

        // 像素与 NM 的转换比例（根据雷达缩放）
        this.pixelsPerNM = 15; // 1 NM = 15 像素
    }

    /**
     * 检测所有飞机之间的碰撞和间距
     * @param {Plane[]} planes - 所有飞机数组
     * @returns {object} { collisions: [], separationViolations: [], clearViolations: [] }
     */
    detectAll(planes) {
        const result = {
            newCollisions: [],
            ongoingCollisions: [],
            newSeparationViolations: [],
            ongoingSeparationViolations: [],
            clearedViolations: []
        };

        const currentViolationPairs = new Set();
        const currentCollisionPairs = new Set();

        // 检查所有飞机对
        for (let i = 0; i < planes.length; i++) {
            for (let j = i + 1; j < planes.length; j++) {
                const plane1 = planes[i];
                const plane2 = planes[j];

                // 跳过已着陆或已离开的飞机
                if (
                    plane1.status === 'landed' ||
                    plane1.status === 'departed' ||
                    plane2.status === 'landed' ||
                    plane2.status === 'departed'
                ) {
                    continue;
                }

                const pairKey = this.getPairKey(plane1.id, plane2.id);

                // 检测碰撞
                const isColliding = this.checkCollision(plane1, plane2);
                if (isColliding) {
                    currentCollisionPairs.add(pairKey);

                    if (!this.collisions.has(pairKey)) {
                        // 新碰撞
                        result.newCollisions.push({ plane1, plane2 });
                        this.collisions.set(pairKey, {
                            startTime: Date.now(),
                            durationMs: 0
                        });
                    } else {
                        // 持续碰撞
                        const collision = this.collisions.get(pairKey);
                        collision.durationMs = Date.now() - collision.startTime;
                        result.ongoingCollisions.push({ plane1, plane2, collision });
                    }
                } else {
                    // 检测间距违规
                    const isSeparationViolation = this.checkSeparationViolation(plane1, plane2);
                    if (isSeparationViolation) {
                        currentViolationPairs.add(pairKey);

                        if (!this.separationViolations.has(pairKey)) {
                            // 新间距违规
                            result.newSeparationViolations.push({ plane1, plane2 });
                            this.separationViolations.set(pairKey, {
                                startTime: Date.now(),
                                durationMs: 0
                            });
                        } else {
                            // 持续间距违规
                            const violation = this.separationViolations.get(pairKey);
                            violation.durationMs = Date.now() - violation.startTime;
                            result.ongoingSeparationViolations.push({ plane1, plane2, violation });
                        }
                    }
                }
            }
        }

        // 检测已清除的违规
        for (const [pairKey, violation] of this.separationViolations) {
            if (!currentViolationPairs.has(pairKey) && !currentCollisionPairs.has(pairKey)) {
                // 间距恢复正常
                result.clearedViolations.push({
                    pairKey,
                    violation,
                    type: 'separation'
                });
                this.separationViolations.delete(pairKey);
            }
        }

        for (const [pairKey, collision] of this.collisions) {
            if (!currentCollisionPairs.has(pairKey)) {
                // 碰撞已解除
                result.clearedViolations.push({
                    pairKey,
                    collision,
                    type: 'collision'
                });
                this.collisions.delete(pairKey);
            }
        }

        return result;
    }

    /**
     * 检测两架飞机是否碰撞
     */
    checkCollision(plane1, plane2) {
        const dx = plane1.x - plane2.x;
        const dy = plane1.y - plane2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // 硬碰撞阈值：50 像素
        const collisionThreshold = 50;

        return distance < collisionThreshold;
    }

    /**
     * 检测两架飞机是否违反间距标准
     */
    checkSeparationViolation(plane1, plane2) {
        const dx = plane1.x - plane2.x;
        const dy = plane1.y - plane2.y;
        const horizontalDistancePx = Math.sqrt(dx * dx + dy * dy);

        // 转换为 NM
        const horizontalDistanceNM = horizontalDistancePx / this.pixelsPerNM;

        // 垂直距离 (英尺)
        const verticalDistance = Math.abs(plane1.altitude - plane2.altitude);

        // 判断是否违规
        const horizontalViolation = horizontalDistanceNM < this.minHorizontalDistance;
        const verticalViolation = verticalDistance < this.minVerticalDistance;

        return horizontalViolation || verticalViolation;
    }

    /**
     * 生成飞机对的唯一键
     */
    getPairKey(id1, id2) {
        const [minId, maxId] = id1 < id2 ? [id1, id2] : [id2, id1];
        return `${minId}_${maxId}`;
    }

    /**
     * 获取当前所有违规
     */
    getCurrentViolations() {
        return {
            separationViolations: Array.from(this.separationViolations.entries()).map(([key, data]) => ({
                key,
                ...data
            })),
            collisions: Array.from(this.collisions.entries()).map(([key, data]) => ({
                key,
                ...data
            }))
        };
    }

    /**
     * 重置检测器
     */
    reset() {
        this.separationViolations.clear();
        this.collisions.clear();
    }
}
