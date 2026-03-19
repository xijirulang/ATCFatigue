/**
 * EventManager - 突发事件管理系统（第一阶段框架）
 */
class EventManager {
    constructor() {
        this.events = [
            {
                id: 1,
                title: '单发失效',
                description: '某架飞机的一个发动机失效，需要立即下降到安全高度',
                options: ['保持高度，继续进近', '立即下降到2000英尺', '转向备降机场', '减速到最小干扰速度'],
                correctOption: 1
            },
            {
                id: 2,
                title: '通讯失效',
                description: '某架飞机无线电通讯中断，无法与管制中心通信',
                options: ['继续确认指令', '按程序自动进近', '转向备降机场', '下降高度以恢复通讯'],
                correctOption: 1
            },
            {
                id: 3,
                title: '气象警报',
                description: '预报显示管制区内将出现强雷暴天气',
                options: ['加速让飞机尽快通过', '改变飞行路线绕过恶劣天气', '继续按计划飞行', '所有飞机立即下降'],
                correctOption: 1
            },
            {
                id: 4,
                title: '液压故障',
                description: '某架飞机报告液压系统异常，不能正常放下起落架',
                options: ['立即着陆', '爬升到10000英尺排放燃油后着陆', '盘旋等待故障恢复', '转移到其他机场'],
                correctOption: 0
            },
            {
                id: 5,
                title: '空速表失效',
                description: '某架飞机空速表失效，无法确切了解飞行速度',
                options: ['基于发动机指示判断速度并继续进近', '立即改出进近', '下降高度获得更多工作时间', '转向备降机场'],
                correctOption: 2
            },
            {
                id: 6,
                title: '跑道异物',
                description: '发现着陆跑道上有异物，需要立即采取措施',
                options: ['安排飞机先继续盘旋', '通知机场立即清理跑道', '改用另一条跑道', '已着陆飞机返回停泊'],
                correctOption: 1
            }
        ];

        this.eventTimer = null;
        this.currentEvent = null;
        this.eventTimeoutDuration = 60; // 秒
        this.isEventActive = false;
        this.eventResult = null;

        // 事件触发间隔：每隔 5 分钟
        this.eventIntervalSeconds = 5 * 60;
        this.lastEventTime = 0;
    }

    /**
     * 检查是否应该触发事件
     */
    shouldTriggerEvent(elapsedTime) {
        if (elapsedTime - this.lastEventTime >= this.eventIntervalSeconds && !this.isEventActive) {
            return true;
        }
        return false;
    }

    /**
     * 触发一个随机事件
     */
    triggerRandomEvent(elapsedTime) {
        if (this.isEventActive) {
            return null;
        }

        const randomEvent = this.events[Math.floor(Math.random() * this.events.length)];
        this.currentEvent = {
            ...randomEvent,
            triggeredAt: Date.now(),
            userChoice: null,
            reactionTime: null
        };

        this.isEventActive = true;
        this.lastEventTime = elapsedTime;

        console.log(`[Event] ${this.currentEvent.title} triggered at ${elapsedTime.toFixed(1)}s`);

        return this.currentEvent;
    }

    /**
     * 用户选择了一个选项
     */
    submitEventChoice(optionIndex) {
        if (!this.isEventActive || !this.currentEvent) {
            return null;
        }

        const reactionTime = Date.now() - this.currentEvent.triggeredAt;
        const isCorrect = optionIndex === this.currentEvent.correctOption;

        this.eventResult = {
            eventId: this.currentEvent.id,
            eventTitle: this.currentEvent.title,
            userChoice: optionIndex,
            correctOption: this.currentEvent.correctOption,
            isCorrect,
            reactionTime,
            success: isCorrect
        };

        this.isEventActive = false;

        console.log(
            `[Event Result] ${this.currentEvent.title}: ${isCorrect ? 'CORRECT' : 'WRONG'} (${reactionTime}ms)`
        );

        return this.eventResult;
    }

    /**
     * 事件超时
     */
    timeoutEvent() {
        if (!this.isEventActive || !this.currentEvent) {
            return null;
        }

        const reactionTime = this.eventTimeoutDuration * 1000;

        this.eventResult = {
            eventId: this.currentEvent.id,
            eventTitle: this.currentEvent.title,
            userChoice: null,
            correctOption: this.currentEvent.correctOption,
            isCorrect: false,
            reactionTime,
            success: false,
            timeout: true
        };

        this.isEventActive = false;

        console.log(`[Event Timeout] ${this.currentEvent.title} timeout`);

        return this.eventResult;
    }

    /**
     * 获取当前事件
     */
    getCurrentEvent() {
        return this.currentEvent;
    }

    /**
     * 获取最后的结果
     */
    getLastResult() {
        return this.eventResult;
    }

    /**
     * 重置事件管理器
     */
    reset() {
        this.currentEvent = null;
        this.isEventActive = false;
        this.eventResult = null;
        this.lastEventTime = 0;
    }
}
