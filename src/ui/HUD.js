/**
 * HUD (Heads-Up Display) - 화면에 고정되는 UI 요소들
 * - 재화(아이템) & 가방 카운터 + 현재 카메라 줌 표시
 * - 건물 근접 시 [E] 입장 안내
 * - 조작 가이드
 */
export class HUD {
    constructor(scene) {
        this.scene = scene;
        const D = 1000;

        // ── 재화 & 가방 & 줌 카운터 (우측 상단) ────────────────────────
        const counterBox = scene.add.graphics();
        counterBox.lineStyle(2, 0xffffff, 1);
        counterBox.fillStyle(0x000000, 1);
        counterBox.fillRect(0, 0, 140, 92);
        counterBox.strokeRect(0, 0, 140, 92);
        counterBox.setScrollFactor(0).setDepth(D);
        counterBox.setPosition(scene.scale.width - 150, 10);

        scene.add.text(scene.scale.width - 142, 16, 'ITEM COUNT', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setScrollFactor(0).setDepth(D + 1);

        this.itemCountText = scene.add.text(scene.scale.width - 142, 30, '0', {
            fontSize: '20px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(D + 1);

        this.bagCountText = scene.add.text(scene.scale.width - 142, 58, 'BAG  : 0', {
            fontSize: '11px', fill: '#aaaaaa', fontFamily: 'Courier New'
        }).setScrollFactor(0).setDepth(D + 1);

        this.zoomText = scene.add.text(scene.scale.width - 142, 76, 'ZOOM : 120%', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setScrollFactor(0).setDepth(D + 1);

        // ── 조작 가이드 (좌측 하단) ──────────────────────────────────
        const guideBox = scene.add.graphics();
        guideBox.lineStyle(2, 0xffffff, 1);
        guideBox.fillStyle(0x000000, 1);
        guideBox.fillRect(0, 0, 185, 86);
        guideBox.strokeRect(0, 0, 185, 86);
        guideBox.setScrollFactor(0).setDepth(D);
        guideBox.setPosition(10, scene.scale.height - 96);

        scene.add.text(16, scene.scale.height - 90, [
            'WASD  : MOVE',
            'SPACE : JUMP',
            'E     : INTERACT',
            'WHEEL : ZOOM (+/-, 0)',
        ], {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New', lineSpacing: 5
        }).setScrollFactor(0).setDepth(D + 1);

        // ── [E] 건물 근접 안내 (화면 하단 중앙) ─────────────────────
        this.eKeyBox = scene.add.graphics();
        this.eKeyBox.lineStyle(2, 0xffffff, 1);
        this.eKeyBox.fillStyle(0x000000, 1);
        this.eKeyBox.fillRect(-75, -20, 150, 36);
        this.eKeyBox.strokeRect(-75, -20, 150, 36);
        this.eKeyBox.setScrollFactor(0).setDepth(D);
        this.eKeyBox.setPosition(scene.scale.width / 2, scene.scale.height - 50);
        this.eKeyBox.setAlpha(0);

        this.eKeyText = scene.add.text(scene.scale.width / 2, scene.scale.height - 50,
            '[E] 입장', {
                fontSize: '13px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
            }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(D + 1);
        this.eKeyText.setAlpha(0);
    }

    setItemCount(count) {
        this.itemCountText.setText(String(count));
    }

    setBagCount(count) {
        this.bagCountText.setText(`BAG  : ${count}`);
    }

    setZoom(zoom) {
        this.zoomText.setText(`ZOOM : ${Math.round(zoom * 100)}%`);
    }

    showEnterPrompt(visible, label = '[E] 입장') {
        const alpha = visible ? 1 : 0;
        if (visible) {
            this.eKeyText.setText(label);
        }
        this.eKeyBox.setAlpha(alpha);
        this.eKeyText.setAlpha(alpha);
    }
}
