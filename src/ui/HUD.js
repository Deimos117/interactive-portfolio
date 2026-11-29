/**
 * HUD (Heads-Up Display) - 화면에 고정되는 UI 요소들
 * - 재화(아이템) 카운터
 * - 건물 근접 시 [E] 입장 안내
 * - 조작 가이드
 */
export class HUD {
    constructor(scene) {
        this.scene = scene;

        // ── 재화 카운터 (우측 상단) ──────────────────────────────────
        const counterBox = scene.add.graphics();
        counterBox.lineStyle(2, 0xffffff, 1);
        counterBox.fillStyle(0x000000, 1);
        counterBox.fillRect(0, 0, 130, 60);
        counterBox.strokeRect(0, 0, 130, 60);
        counterBox.setScrollFactor(0).setDepth(100);
        counterBox.setPosition(scene.scale.width - 140, 10);

        scene.add.text(scene.scale.width - 135, 15, 'ITEM COUNT', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setScrollFactor(0).setDepth(101);

        this.itemCountText = scene.add.text(scene.scale.width - 135, 30, '0', {
            fontSize: '20px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(101);

        // ── 조작 가이드 (좌측 하단) ──────────────────────────────────
        const guideBox = scene.add.graphics();
        guideBox.lineStyle(2, 0xffffff, 1);
        guideBox.fillStyle(0x000000, 1);
        guideBox.fillRect(0, 0, 160, 80);
        guideBox.strokeRect(0, 0, 160, 80);
        guideBox.setScrollFactor(0).setDepth(100);
        guideBox.setPosition(10, scene.scale.height - 90);

        scene.add.text(14, scene.scale.height - 86, [
            'WASD  : MOVE',
            'SPACE : JUMP',
            'E     : INTERACT',
        ], {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New', lineSpacing: 6
        }).setScrollFactor(0).setDepth(101);

        // ── [E] 건물 근접 안내 (화면 하단 중앙) ─────────────────────
        this.eKeyBox = scene.add.graphics();
        this.eKeyBox.lineStyle(2, 0xffffff, 1);
        this.eKeyBox.fillStyle(0x000000, 1);
        this.eKeyBox.fillRect(-75, -20, 150, 36);
        this.eKeyBox.strokeRect(-75, -20, 150, 36);
        this.eKeyBox.setScrollFactor(0).setDepth(100);
        this.eKeyBox.setPosition(scene.scale.width / 2, scene.scale.height - 50);
        this.eKeyBox.setAlpha(0); // 기본적으로 숨김

        this.eKeyText = scene.add.text(scene.scale.width / 2, scene.scale.height - 50,
            '[E] 입장', {
                fontSize: '13px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
            }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(101);
        this.eKeyText.setAlpha(0);
    }

    setItemCount(count) {
        this.itemCountText.setText(String(count));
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
