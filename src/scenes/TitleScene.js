import { SaveSystem } from '../systems/SaveSystem.js';

const SHOW_DEBUG_HUD = false;

/**
 * 타이틀 화면 씬
 * - assets/images/menuwall.png 배경 활용
 * - 저장 데이터가 있으면 CONTINUE / NEW GAME(초기화) 제공
 * - 없을 때는 START 버튼 제공
 */
export class TitleScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TitleScene' });
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        this.isTransitioning = false;
        this.isConfirmingReset = false;
        this.menuIndex = 0;
        this.confirmIndex = 1; // 실수 방지를 위해 기본값 '아니오'

        this.cameras.main.setBackgroundColor('#000000');
        this.cameras.main.fadeIn(500, 0, 0, 0);

        // ── 배경 이미지 (menuwall.png) ───────────────────────────────
        if (this.textures.exists('menuwall')) {
            const bg = this.add.image(W / 2, H / 2, 'menuwall');
            const scale = Math.max(W / bg.width, H / bg.height);
            bg.setScale(scale).setDepth(0);
        }

        // 가독성을 위한 은은한 어두운 오버레이
        this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.35).setDepth(1);

        // ── 타이틀 로고 박스 (상단~중앙) ────────────────────────────
        this.add.text(W / 2, 165, 'INTERACTIVE MEDIA\nPORTFOLIO', {
            fontSize: '34px',
            fill: '#ffffff',
            fontFamily: 'Courier New',
            fontStyle: 'bold',
            align: 'center',
            lineSpacing: 12,
            stroke: '#000000',
            strokeThickness: 6,
        }).setOrigin(0.5).setDepth(2);

        this.add.text(W / 2, 248, 'MONOCHROME PROTOTYPE VER.', {
            fontSize: '12px',
            fill: '#cccccc',
            fontFamily: 'Courier New',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5).setDepth(2).setVisible(SHOW_DEBUG_HUD);

        // ── 세이브 여부 확인 ─────────────────────────────────────────
        const save = SaveSystem.load();
        const hasSave =
            save.itemCount > 0 ||
            save.collectedItems.length > 0 ||
            Object.keys(save.inventory).length > 0;

        this.menuOptions = hasSave
            ? [
                  { label: 'CONTINUE', action: () => this._startGame() },
                  { label: 'NEW GAME', action: () => this._openResetConfirm() },
              ]
            : [{ label: 'START', action: () => this._startGame() }];

        if (hasSave && SHOW_DEBUG_HUD) {
            const bagTotal = Object.values(save.inventory).reduce((s, q) => s + q, 0);
            this.add.text(W / 2, 305, `SAVED DATA  |  ITEM: ${save.itemCount}  ·  BAG: ${bagTotal}`, {
                fontSize: '12px',
                fill: '#ffffff',
                backgroundColor: '#000000',
                padding: { x: 10, y: 5 },
                fontFamily: 'Courier New',
            }).setOrigin(0.5).setDepth(2);
        }

        // ── 메뉴 버튼 생성 ───────────────────────────────────────────
        this.menuObjects = [];
        this.menuCursor = this.add.text(0, 0, '◆', {
            fontSize: '20px',
            fill: '#ffffff',
            fontFamily: 'Courier New',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5).setDepth(3);

        this.menuOptions.forEach((opt, idx) => {
            const y = (hasSave ? 385 : 405) + idx * 54;
            const box = this.add.graphics().setDepth(2);
            box.fillStyle(0x000000, 0.85);
            box.lineStyle(2, 0xffffff, 1);
            box.fillRect(W / 2 - 125, y - 20, 250, 40);
            box.strokeRect(W / 2 - 125, y - 20, 250, 40);

            const txt = this.add.text(W / 2, y, opt.label, {
                fontSize: '20px',
                fill: '#ffffff',
                fontFamily: 'Courier New',
                fontStyle: 'bold',
            }).setOrigin(0.5).setDepth(3).setInteractive({ cursor: 'pointer' });

            txt.on('pointerover', () => {
                if (this.isConfirmingReset || this.isTransitioning) return;
                this.menuIndex = idx;
                this._renderMenuCursor();
            });
            txt.on('pointerup', () => {
                if (this.isConfirmingReset || this.isTransitioning) return;
                this.menuIndex = idx;
                opt.action();
            });

            this.menuObjects.push({ box, txt, y });
        });

        this._renderMenuCursor();

        // 하단 조작 안내
        this.add.text(W / 2, H - 30, 'W/S 또는 ↑/↓ : 선택   |   ENTER / SPACE / CLICK : 시작', {
            fontSize: '11px',
            fill: '#cccccc',
            fontFamily: 'Courier New',
            stroke: '#000000',
            strokeThickness: 4,
        }).setOrigin(0.5).setDepth(2).setVisible(SHOW_DEBUG_HUD);

        // 키보드 입력
        ['UP', 'W'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._moveVertical(-1)));
        ['DOWN', 'S'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._moveVertical(1)));
        ['LEFT', 'A'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._moveHorizontal(-1)));
        ['RIGHT', 'D'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._moveHorizontal(1)));
        ['ENTER', 'SPACE', 'E'].forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._confirm()));
        this.input.keyboard.on('keydown-ESC', () => {
            if (this.isConfirmingReset) this._closeResetConfirm();
        });
    }

    _renderMenuCursor() {
        const target = this.menuObjects[this.menuIndex];
        if (!target) return;
        this.menuCursor.setPosition(this.scale.width / 2 - 98, target.y);
        this.menuObjects.forEach((item, idx) => {
            item.txt.setColor(idx === this.menuIndex ? '#ffffff' : '#888888');
        });
    }

    _moveVertical(dir) {
        if (this.isTransitioning || this.isConfirmingReset) return;
        const len = this.menuOptions.length;
        this.menuIndex = (this.menuIndex + len + dir) % len;
        this._renderMenuCursor();
    }

    _moveHorizontal(dir) {
        if (this.isTransitioning || !this.isConfirmingReset) return;
        this.confirmIndex = (this.confirmIndex + 2 + dir) % 2;
        this._renderResetConfirmSelection();
    }

    _confirm() {
        if (this.isTransitioning) return;
        if (this.isConfirmingReset) {
            if (this.confirmIndex === 0) {
                SaveSystem.reset();
                this._closeResetConfirm();
                this._startGame();
            } else {
                this._closeResetConfirm();
            }
            return;
        }
        this.menuOptions[this.menuIndex].action();
    }

    _openResetConfirm() {
        this.isConfirmingReset = true;
        this.confirmIndex = 1;
        const W = this.scale.width;
        const H = this.scale.height;

        this.resetUi = [];
        this.resetUi.push(
            this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.78).setDepth(20).setInteractive()
        );

        const box = this.add.graphics().setDepth(21);
        box.fillStyle(0x000000, 1).lineStyle(3, 0xffffff, 1);
        box.fillRect(W / 2 - 210, H / 2 - 80, 420, 160);
        box.strokeRect(W / 2 - 210, H / 2 - 80, 420, 160);
        this.resetUi.push(box);

        this.resetUi.push(
            this.add.text(W / 2, H / 2 - 34, '저장된 재화와 인벤토리를\n초기화하고 새로 시작할까요?', {
                fontSize: '15px',
                fill: '#ffffff',
                fontFamily: 'Courier New',
                align: 'center',
                lineSpacing: 6,
            }).setOrigin(0.5).setDepth(22)
        );

        this.resetOptionTexts = ['예 (초기화)', '아니오'].map((label, idx) => {
            const x = W / 2 - 90 + idx * 180;
            const y = H / 2 + 38;
            const txt = this.add.text(x, y, label, {
                fontSize: '15px',
                fill: '#ffffff',
                fontFamily: 'Courier New',
                fontStyle: 'bold',
            }).setOrigin(0.5).setDepth(22).setInteractive({ cursor: 'pointer' });

            txt.on('pointerover', () => {
                this.confirmIndex = idx;
                this._renderResetConfirmSelection();
            });
            txt.on('pointerup', () => {
                this.confirmIndex = idx;
                this._confirm();
            });
            this.resetUi.push(txt);
            return txt;
        });

        this._renderResetConfirmSelection();
    }

    _renderResetConfirmSelection() {
        if (!this.resetOptionTexts) return;
        this.resetOptionTexts.forEach((txt, idx) => {
            const base = idx === 0 ? '예 (초기화)' : '아니오';
            const active = idx === this.confirmIndex;
            txt.setText(active ? `◆ ${base}` : `  ${base}`);
            txt.setColor(active ? '#ffffff' : '#777777');
        });
    }

    _closeResetConfirm() {
        this.isConfirmingReset = false;
        if (this.resetUi) {
            this.resetUi.forEach((o) => o.destroy());
            this.resetUi = null;
        }
        this.resetOptionTexts = null;
    }

    _startGame() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('ExteriorScene');
        });
    }
}
