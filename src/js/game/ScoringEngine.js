/**
 * ScoringEngine - 游戏计分系统
 */
class ScoringEngine {
    constructor() {
        this.totalScore = 0;
        this.scoringHistory = []; // 记录每次计分事件
    }

    /**
     * 更新分数
     * @param {string} eventType - 事件类型
     * @param {Plane} plane - 涉及的飞机对象
     * @param {object} context - 额外上下文信息
     */
    updateScore(eventType, plane, context = {}) {
        let scoreChange = 0;
        let eventName = '';

        switch (eventType) {
            case 'landing_success':
                scoreChange = 10;
                eventName = `${plane.callsign} 成功着陆 +10`;
                break;

            case 'departure_success':
                scoreChange = 5;
                eventName = `${plane.callsign} 成功离开管制区 +5`;
                break;

            case 'event_success':
                scoreChange = 15;
                eventName = `突发事件处置成功 +15`;
                break;

            case 'separation_violation':
                scoreChange = -5;
                eventName = `间距违规 -5`;
                break;

            case 'goAround':
                scoreChange = -10;
                eventName = `${plane.callsign} 复飞 -10`;
                break;

            case 'departure_fail':
                scoreChange = -10;
                eventName = `${plane.callsign} 离管制区失败 -10`;
                break;

            case 'event_failure':
                scoreChange = -15;
                eventName = `突发事件处置失败 -15`;
                break;

            case 'collision':
                scoreChange = -10;
                eventName = `碰撞 -10/秒`;
                break;

            default:
                return 0;
        }

        // 计算新分数（不低于 0）
        const newScore = Math.max(0, this.totalScore + scoreChange);
        const actualChange = newScore - this.totalScore;
        this.totalScore = newScore;

        // 记录到历史
        this.scoringHistory.push({
            timestamp: Date.now(),
            eventType,
            eventName,
            scoreChange: actualChange,
            totalScore: this.totalScore,
            plane: plane ? plane.callsign : null
        });

        return actualChange;
    }

    /**
     * 获取总分
     */
    getScore() {
        return this.totalScore;
    }

    /**
     * 重置分数
     */
    reset() {
        this.totalScore = 0;
        this.scoringHistory = [];
    }

    /**
     * 获取计分历史
     */
    getHistory() {
        return this.scoringHistory;
    }

    /**
     * 获取最近的计分事件
     */
    getRecentEvents(count = 10) {
        return this.scoringHistory.slice(-count);
    }

    /**
     * 统计不同类型的事件数
     */
    getEventStats() {
        const stats = {};
        for (const event of this.scoringHistory) {
            stats[event.eventType] = (stats[event.eventType] || 0) + 1;
        }
        return stats;
    }
}
