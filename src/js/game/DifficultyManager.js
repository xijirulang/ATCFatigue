/**
 * DifficultyManager - 根据得分动态调整难度
 */
class DifficultyManager {
    constructor() {
        // 难度等级定义
        this.difficulties = [
            {
                scoreMin: 0,
                scoreMax: 30,
                maxPlanes: 3,
                spawnIntervalBase: 15, // 秒
                spawnIntervalMin: 12
            },
            {
                scoreMin: 30,
                scoreMax: 80,
                maxPlanes: 5,
                spawnIntervalBase: 12,
                spawnIntervalMin: 8
            },
            {
                scoreMin: 80,
                scoreMax: 150,
                maxPlanes: 7,
                spawnIntervalBase: 10,
                spawnIntervalMin: 5
            },
            {
                scoreMin: 150,
                scoreMax: Infinity,
                maxPlanes: 10,
                spawnIntervalBase: 8,
                spawnIntervalMin: 3
            }
        ];

        this.currentDifficulty = this.difficulties[0];
        this.planeSpawnCounter = 0;
        this.currentSpawnInterval = this.currentDifficulty.spawnIntervalBase;
    }

    /**
     * 根据当前分数更新难度级别
     * @param {number} score - 当前分数
     * @param {number} activePlaneCount - 当前在空飞机数
     */
    updateDifficulty(score, activePlaneCount) {
        const newDifficulty = this.getDifficultyByScore(score);

        if (newDifficulty !== this.currentDifficulty) {
            console.log(
                `[Difficulty] Score ${score}: ${this.currentDifficulty.maxPlanes} -> ${newDifficulty.maxPlanes} planes`
            );
            this.currentDifficulty = newDifficulty;
            this.planeSpawnCounter = 0;
        }

        // 计算当前生成间隔
        // 在该难度段内，间隔从 base 逐渐缩短到 min
        const progress = (activePlaneCount / this.currentDifficulty.maxPlanes) * 0.9; // 到达 90% 时达到最小间隔
        const interval = this.currentDifficulty.spawnIntervalBase -
            (this.currentDifficulty.spawnIntervalBase - this.currentDifficulty.spawnIntervalMin) * progress;
        this.currentSpawnInterval = Math.max(this.currentDifficulty.spawnIntervalMin, interval);
    }

    /**
     * 根据分数获取难度级别
     */
    getDifficultyByScore(score) {
        for (const diff of this.difficulties) {
            if (score >= diff.scoreMin && score < diff.scoreMax) {
                return diff;
            }
        }
        return this.difficulties[this.difficulties.length - 1];
    }

    /**
     * 获取当前最大飞机数
     */
    getMaxPlanes() {
        return this.currentDifficulty.maxPlanes;
    }

    /**
     * 获取当前生成间隔（秒）
     */
    getCurrentSpawnInterval() {
        return this.currentSpawnInterval;
    }

    /**
     * 获取当前难度信息
     */
    getCurrentDifficultyInfo() {
        return {
            maxPlanes: this.currentDifficulty.maxPlanes,
            spawnInterval: this.currentSpawnInterval,
            scoreRange: `${this.currentDifficulty.scoreMin}-${this.currentDifficulty.scoreMax}`
        };
    }

    /**
     * 重置难度管理器
     */
    reset() {
        this.currentDifficulty = this.difficulties[0];
        this.planeSpawnCounter = 0;
        this.currentSpawnInterval = this.currentDifficulty.spawnIntervalBase;
    }
}
