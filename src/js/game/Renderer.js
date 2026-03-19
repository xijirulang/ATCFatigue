/**
 * Renderer - Canvas 绘制引擎
 */
class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        // 颜色主题
        this.colors = {
            background: '#0c2c4a',
            gridLine: '#1a4d6d',
            gridDot: '#0f3a53',
            airport: '#fbbf24',
            runway: '#fcd34d',
            planeArrival: '#22d3ee',
            planeDeparture: '#10b981',
            selectedPlane: '#ff6b6b',
            trajectory: '#22d3ee',
            warning: '#ef4444',
            collision: '#f87171'
        };
    }

    /**
     * 清空画布
     */
    clear() {
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    /**
     * 绘制雷达网格
     */
    drawRadarGrid(centerX, centerY, radius) {
        this.ctx.strokeStyle = this.colors.gridLine;
        this.ctx.lineWidth = 1;

        // 绘制同心圆
        for (let r = radius * 0.25; r <= radius; r += radius * 0.25) {
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        // 绘制径向线
        const lineCount = 8;
        for (let i = 0; i < lineCount; i++) {
            const angle = (i * Math.PI * 2) / lineCount;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;

            this.ctx.beginPath();
            this.ctx.moveTo(centerX, centerY);
            this.ctx.lineTo(x, y);
            this.ctx.stroke();
        }

        // 绘制中心点网格
        this.ctx.fillStyle = this.colors.gridDot;
        const dotSpacing = 20;
        for (let x = 0; x < this.width; x += dotSpacing) {
            for (let y = 0; y < this.height; y += dotSpacing) {
                this.ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    /**
     * 绘制机场
     */
    drawAirport(centerX, centerY, runwayHeading) {
        // 外圆（机场范围）
        this.ctx.strokeStyle = this.colors.airport;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
        this.ctx.stroke();

        // 跑道
        const runwayLength = 50;
        const runwayWidth = 12;
        const angle = (runwayHeading * Math.PI) / 180;

        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(angle);

        this.ctx.fillStyle = this.colors.runway;
        this.ctx.fillRect(-runwayLength / 2, -runwayWidth / 2, runwayLength, runwayWidth);

        // 跑道标记
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([4, 4]);
        this.ctx.beginPath();
        this.ctx.moveTo(-runwayLength / 2, 0);
        this.ctx.lineTo(runwayLength / 2, 0);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.restore();

        // 文字标签
        this.ctx.fillStyle = this.colors.airport;
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('ZBAA', centerX, centerY + 50);
    }

    /**
     * 绘制飞机
     */
    drawPlane(plane, isSelected = false) {
        const { x, y, heading, status } = plane;
        const size = 15;

        // 确定颜色
        let color = plane.type === 'arrival' ? this.colors.planeArrival : this.colors.planeDeparture;
        if (isSelected) {
            color = this.colors.selectedPlane;
        }

        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate((heading * Math.PI) / 180);

        // 绘制飞机三角形
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(size, 0); // 机头
        this.ctx.lineTo(-size / 2, -size / 2); // 左翼
        this.ctx.lineTo(-size / 3, 0); // 机身
        this.ctx.lineTo(-size / 2, size / 2); // 右翼
        this.ctx.closePath();
        this.ctx.fill();

        // 选中时绘制外圆
        if (isSelected) {
            this.ctx.strokeStyle = this.colors.selectedPlane;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, size + 10, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        // 绘制安全距离指示（3NM = 45像素）
        if (isSelected) {
            this.ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
            this.ctx.lineWidth = 1;
            this.ctx.setLineDash([2, 2]);
            this.ctx.beginPath();
            this.ctx.arc(0, 0, 45, 0, Math.PI * 2); // 3NM
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        this.ctx.restore();

        // 绘制飞机标签
        this.drawPlaneLabel(x, y, plane);
    }

    /**
     * 绘制飞机标签
     */
    drawPlaneLabel(x, y, plane) {
        const offsetX = 20;
        const offsetY = -15;

        this.ctx.fillStyle = plane.type === 'arrival' ? this.colors.planeArrival : this.colors.planeDeparture;
        this.ctx.font = 'bold 10px Courier New';
        this.ctx.textAlign = 'left';

        // 呼号
        this.ctx.fillText(plane.callsign, x + offsetX, y + offsetY);

        // 高度
        this.ctx.font = '9px Courier New';
        this.ctx.fillText(`FL${Math.round(plane.altitude / 100)}`, x + offsetX, y + offsetY + 12);

        // 速度
        this.ctx.fillText(`${Math.round(plane.speed)} kt`, x + offsetX, y + offsetY + 24);
    }

    /**
     * 绘制飞机轨迹
     */
    drawTrajectory(plane) {
        if (plane.history.length < 2) return;

        this.ctx.strokeStyle = plane.type === 'arrival' ? this.colors.trajectory : this.colors.planeDeparture;
        this.ctx.lineWidth = 1;
        this.ctx.globalAlpha = 0.5;

        this.ctx.beginPath();
        this.ctx.moveTo(plane.history[0].x, plane.history[0].y);
        for (let i = 1; i < plane.history.length; i++) {
            this.ctx.lineTo(plane.history[i].x, plane.history[i].y);
        }
        this.ctx.stroke();

        this.ctx.globalAlpha = 1.0;
    }

    /**
     * 绘制碰撞警告
     */
    drawCollisionWarning(plane1, plane2) {
        const dx = plane2.x - plane1.x;
        const dy = plane2.y - plane1.y;

        this.ctx.strokeStyle = this.colors.collision;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([4, 4]);

        this.ctx.beginPath();
        this.ctx.moveTo(plane1.x, plane1.y);
        this.ctx.lineTo(plane2.x, plane2.y);
        this.ctx.stroke();

        this.ctx.setLineDash([]);
    }

    /**
     * 绘制所有飞机
     */
    drawAllPlanes(planes, selectedPlaneId) {
        // 先绘制轨迹
        for (const plane of planes) {
            if (plane.status !== 'landed' && plane.status !== 'departed') {
                this.drawTrajectory(plane);
            }
        }

        // 再绘制飞机
        for (const plane of planes) {
            if (plane.status !== 'landed' && plane.status !== 'departed') {
                const isSelected = plane.id === selectedPlaneId;
                this.drawPlane(plane, isSelected);
            }
        }
    }

    /**
     * 绘制间距违规线条
     */
    drawSeparationViolations(violations) {
        for (const { key, durationMs } of violations) {
            // 这里需要从 key 解析出飞机 ID，然后在 planes 中查找
            // 简化版：暂时跳过详细实现
        }
    }

    /**
     * 绘制完整场景
     */
    render(gameState) {
        // 清空画布
        this.clear();

        // 绘制网格
        this.drawRadarGrid(gameState.radarCenterX, gameState.radarCenterY, gameState.radarRadius);

        // 绘制机场
        this.drawAirport(gameState.radarCenterX, gameState.radarCenterY, gameState.runwayHeading);

        // 绘制所有飞机
        const selectedPlaneId = gameState.selectedPlane ? gameState.selectedPlane.id : null;
        this.drawAllPlanes(gameState.planes, selectedPlaneId);

        // 绘制碰撞警告
        const violations = gameState.collisionDetector.getCurrentViolations();
        for (const collisionKey of violations.collisions.keys()) {
            // 简化版：暂时跳过
        }
    }
}
