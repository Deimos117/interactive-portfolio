import { SHOP_ITEMS, SHOP_DIALOGUES } from '../data/shopData.js';
import { SaveSystem } from '../systems/SaveSystem.js';

/**
 * Undertale / Deltarune 스타일 RPG 상점 씬
 * - 흑백 모노크롬 레트로 감성
 * - 메뉴: BUY / SELL / TALK / QUIT
 * - 키보드(W/S/A/D, 방향키, E/Enter/Space, ESC) 및 마우스 클릭 모두 지원
 */
export class ShopScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ShopScene' });
    }

    create() {
        this.isTransitioning = false;

        // 상태 머신: 'MAIN' | 'BUY_LIST' | 'BUY_CONFIRM' | 'SELL_LIST' | 'SELL_CONFIRM' | 'TALK_LIST' | 'TALK_DIALOGUE' | 'NOTICE'
        this.uiState = 'MAIN';
        this.noticeReturnState = 'MAIN';

        // 커서 인덱스
        this.mainIndex = 0;      // 0: BUY, 1: SELL, 2: TALK, 3: QUIT
        this.subIndex = 0;       // 서브 메뉴 리스트 인덱스
        this.confirmIndex = 0;   // 0: 예, 1: 아니오

        // 대화/타자기 상태
        this.fullText = '';
        this.visibleChars = 0;
        this.typeTimer = 0;
        this.typeSpeedMs = 22;
        this.isTyping = false;

        // Talk 다중 페이지 상태
        this.talkLines = [];
        this.talkPage = 0;

        // 선택된 거래 대상
        this.selectedItem = null;
        this.sellableEntries = [];

        // 동적 서브 UI 컨테이너 그룹
        this.subUiObjects = [];

        // 진입 페이드 인 (ExteriorScene / CinemaScene과 동일한 500ms 흑백 페이드)
        this.cameras.main.setBackgroundColor('#000000');
        this.cameras.main.fadeIn(500, 0, 0, 0);

        this._drawStage();
        this._createCenterModel();
        this._createTopHUD();
        this._createPanels();
        this._setupInput();

        this._refreshCurrencyHUD();
        this._enterMainMenu(SHOP_DIALOGUES.greeting);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 상단 상점 배경 및 카운터 (흑백 픽셀 스타일)
    // ─────────────────────────────────────────────────────────────────────────
    _drawStage() {
        const g = this.add.graphics();

        // 뒷벽 선반 실루엣 (좌/우)
        g.fillStyle(0x111111, 1);
        g.fillRect(0, 0, 800, 336);

        // 진열대 선반 (좌측)
        g.lineStyle(2, 0x333333, 1);
        g.strokeRect(48, 76, 170, 150);
        g.lineBetween(48, 126, 218, 126);
        g.lineBetween(48, 176, 218, 176);

        // 좌측 선반 위 소품 (음반/상자 실루엣)
        g.fillStyle(0x444444, 1);
        g.fillRect(66, 94, 24, 30);
        g.fillRect(102, 100, 32, 24);
        g.fillRect(148, 90, 26, 34);
        g.fillRect(72, 146, 36, 28);
        g.fillRect(126, 142, 28, 32);

        // 진열대 선반 (우측)
        g.strokeRect(582, 76, 170, 150);
        g.lineBetween(582, 126, 752, 126);
        g.lineBetween(582, 176, 752, 176);

        g.fillStyle(0x444444, 1);
        g.fillRect(602, 96, 28, 28);
        g.fillRect(646, 92, 24, 32);
        g.fillRect(690, 102, 38, 22);
        g.fillRect(610, 144, 30, 30);
        g.fillRect(662, 148, 42, 26);

        // 중앙 스포트라이트 원뿔
        g.fillStyle(0xffffff, 0.04);
        g.fillTriangle(400, 18, 260, 260, 540, 260);

        // 상점 카운터 테이블 (y: 256 ~ 336)
        g.fillStyle(0x0a0a0a, 1);
        g.fillRect(0, 256, 800, 80);
        g.lineStyle(3, 0xffffff, 1);
        g.lineBetween(0, 256, 800, 256);
        g.lineStyle(1, 0x444444, 1);
        g.lineBetween(0, 266, 800, 266);

        // 카운터 장식 (중앙 문양)
        g.lineStyle(1, 0x555555, 1);
        g.strokeRect(360, 280, 80, 36);
        g.setDepth(1);

        this.add.text(400, 298, 'WELCOME', {
            fontSize: '11px', fill: '#666666', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(2);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 상점 UI 중앙 인터렉티브 모델 (추후 PNG 파일로 교체 가능)
    // - 텍스처 키 'shop-center-placeholder' 를 BootScene 에서 PNG 로 교체하면
    //   아래의 모든 위치 이동 / 기울기 / 바운스 / 흔들림 애니메이션이 그대로 적용됩니다.
    // ─────────────────────────────────────────────────────────────────────────
    _createCenterModel() {
        this.centerModelContainer = this.add.container(400, 178).setDepth(3);
        this.centerModelSprite = this.add.sprite(0, 0, 'shop-center-placeholder');
        this.centerModelSprite.setInteractive({ cursor: 'pointer' });

        // 모델 직접 클릭 시에도 가벼운 반응 애니메이션
        this.centerModelSprite.on('pointerup', () => {
            if (this.isTransitioning) return;
            this._playCenterModelSuccess();
        });

        this.centerModelContainer.add(this.centerModelSprite);
    }

    _tweenCenterModel({
        x = 400,
        y = 178,
        scaleX = 1,
        scaleY = 1,
        angle = 0,
        alpha = 1,
        duration = 200,
        ease = 'Cubic.easeOut',
    }) {
        if (!this.centerModelContainer) return;
        this.tweens.killTweensOf(this.centerModelContainer);
        this.tweens.add({
            targets: this.centerModelContainer,
            x,
            y,
            scaleX,
            scaleY,
            angle,
            alpha,
            duration,
            ease,
        });
    }

    _animateModelForMainCursor() {
        switch (this.mainIndex) {
            case 0: // BUY: 왼쪽 아래로 살짝 기울며 다가옴
                this._tweenCenterModel({ x: 372, y: 170, scaleX: 1.06, scaleY: 1.06, angle: -4 });
                break;
            case 1: // SELL: 오른쪽으로 살짝 이동하며 살피는 포즈
                this._tweenCenterModel({ x: 428, y: 174, scaleX: 1.02, scaleY: 1.02, angle: 5 });
                break;
            case 2: // TALK: 중앙 정면 집중 포즈
                this._tweenCenterModel({ x: 400, y: 166, scaleX: 1.08, scaleY: 1.08, angle: 0 });
                break;
            case 3: // QUIT: 뒤로 살짝 물러남
                this._tweenCenterModel({ x: 400, y: 190, scaleX: 0.92, scaleY: 0.92, angle: 0, alpha: 0.8 });
                break;
        }
    }

    _animateModelForBrowse(index) {
        const offsetX = ((index % 3) - 1) * 18;
        const tilt = ((index % 3) - 1) * 3;
        this._tweenCenterModel({
            x: 400 + offsetX,
            y: 172,
            scaleX: 1.04,
            scaleY: 1.04,
            angle: tilt,
            duration: 160,
        });
    }

    _animateModelForConfirm() {
        if (this.confirmIndex === 0) {
            this._tweenCenterModel({ x: 400, y: 164, scaleX: 1.12, scaleY: 1.12, angle: 0, duration: 160 });
        } else {
            this._tweenCenterModel({ x: 412, y: 184, scaleX: 0.95, scaleY: 0.95, angle: -6, duration: 160 });
        }
    }

    _playCenterModelSuccess() {
        if (!this.centerModelContainer) return;
        this.tweens.killTweensOf(this.centerModelContainer);
        this.centerModelContainer.setPosition(400, 178);
        this.centerModelContainer.setAngle(0);
        this.tweens.add({
            targets: this.centerModelContainer,
            y: 146,
            scaleX: 1.18,
            scaleY: 1.18,
            angle: 8,
            duration: 150,
            yoyo: true,
            ease: 'Back.easeOut',
            onComplete: () => {
                if (this.centerModelContainer) {
                    this.centerModelContainer.setAngle(0);
                }
            },
        });
    }

    _playCenterModelReject() {
        if (!this.centerModelContainer) return;
        this.tweens.killTweensOf(this.centerModelContainer);
        this.centerModelContainer.setPosition(388, 180);
        this.tweens.add({
            targets: this.centerModelContainer,
            x: 412,
            duration: 50,
            yoyo: true,
            repeat: 3,
            ease: 'Linear',
            onComplete: () => {
                if (this.centerModelContainer) {
                    this._tweenCenterModel({ x: 400, y: 178, duration: 120 });
                }
            },
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 상단 HUD (씬 이름, 보유 재화, 가방 요약)
    // ─────────────────────────────────────────────────────────────────────────
    _createTopHUD() {
        const D = 20;

        // 좌상단 씬 표시
        const titleBox = this.add.graphics().setDepth(D);
        titleBox.fillStyle(0x000000, 1).lineStyle(2, 0xffffff, 1);
        titleBox.fillRect(16, 14, 175, 44).strokeRect(16, 14, 175, 44);
        this.add.text(26, 22, 'MONOCHROME SHOP', {
            fontSize: '12px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setDepth(D + 1);
        this.add.text(26, 39, 'Undertale Style UI', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setDepth(D + 1);

        // 우상단 재화 및 인벤토리 요약
        const statusBox = this.add.graphics().setDepth(D);
        statusBox.fillStyle(0x000000, 1).lineStyle(2, 0xffffff, 1);
        statusBox.fillRect(614, 14, 170, 56).strokeRect(614, 14, 170, 56);

        this.hudCurrencyText = this.add.text(626, 22, 'ITEM : 0', {
            fontSize: '14px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setDepth(D + 1);

        this.hudBagText = this.add.text(626, 44, 'BAG  : 0', {
            fontSize: '12px', fill: '#aaaaaa', fontFamily: 'Courier New'
        }).setDepth(D + 1);
    }

    _refreshCurrencyHUD() {
        const data = SaveSystem.load();
        const totalOwned = Object.values(data.inventory).reduce((sum, q) => sum + q, 0);
        this.hudCurrencyText.setText(`ITEM : ${data.itemCount}`);
        this.hudBagText.setText(`BAG  : ${totalOwned}`);
        if (this.rightCurrencyText) {
            this.rightCurrencyText.setText(`보유 재화: ${data.itemCount} ITEM`);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 하단 Undertale 스타일 2분할 박스
    // ─────────────────────────────────────────────────────────────────────────
    _createPanels() {
        const D = 10;
        const g = this.add.graphics().setDepth(D);

        // 왼쪽 대화 / 리스트 박스 (x: 16..532, y: 342..584)
        g.fillStyle(0x000000, 1);
        g.fillRect(16, 342, 516, 242);
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(16, 342, 516, 242);

        // 대화창 클릭으로도 타자기 스킵 / 다음 페이지 진행 가능
        const dialogueClickZone = this.add.rectangle(274, 463, 516, 242, 0x000000, 0)
            .setDepth(D + 1)
            .setInteractive();
        dialogueClickZone.on('pointerup', () => {
            if (this.isTransitioning) return;
            if (this.isTyping || this.uiState === 'TALK_DIALOGUE' || this.uiState === 'NOTICE') {
                this._onConfirm();
            }
        });

        // 오른쪽 메뉴 박스 (x: 544..784, y: 342..584)
        g.fillStyle(0x000000, 1);
        g.fillRect(544, 342, 240, 242);
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(544, 342, 240, 242);

        // 왼쪽 메인 대화 텍스트 객체
        this.dialogueText = this.add.text(38, 366, '', {
            fontSize: '16px',
            fill: '#ffffff',
            fontFamily: 'Courier New',
            lineSpacing: 10,
            wordWrap: { width: 472 }
        }).setDepth(D + 2);

        // 타자기 다음 페이지 힌트
        this.dialogueHint = this.add.text(514, 566, '', {
            fontSize: '11px', fill: '#888888', fontFamily: 'Courier New'
        }).setOrigin(1, 1).setDepth(D + 2);

        // 오른쪽 메뉴 항목 (Buy / Sell / Talk / Quit)
        this.menuLabels = ['BUY', 'SELL', 'TALK', 'QUIT'];
        this.menuTexts = [];

        this.menuLabels.forEach((label, idx) => {
            const y = 368 + idx * 36;
            const txt = this.add.text(586, y, label, {
                fontSize: '18px',
                fill: '#ffffff',
                fontFamily: 'Courier New',
                fontStyle: 'bold'
            }).setDepth(D + 2).setInteractive({ cursor: 'pointer' });

            txt.on('pointerover', () => {
                if (this.uiState !== 'MAIN' || this.isTransitioning) return;
                this.mainIndex = idx;
                this._renderMainMenuCursor();
            });
            txt.on('pointerup', () => {
                if (this.uiState !== 'MAIN' || this.isTransitioning) return;
                this.mainIndex = idx;
                this._renderMainMenuCursor();
                this._activateMainMenu();
            });

            this.menuTexts.push(txt);
        });

        // 오른쪽 메뉴 커서 (◆)
        this.mainCursor = this.add.text(564, 368, '◆', {
            fontSize: '16px', fill: '#ffffff', fontFamily: 'Courier New'
        }).setDepth(D + 2);

        // 오른쪽 하단 구분선 + 보유 재화 / 조작 안내
        g.lineStyle(1, 0x444444, 1);
        g.lineBetween(558, 514, 770, 514);

        this.rightCurrencyText = this.add.text(562, 524, '보유 재화: 0 ITEM', {
            fontSize: '12px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setDepth(D + 2);

        this.add.text(562, 548, 'W/S:이동  E/Enter:선택\nESC:뒤로', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New', lineSpacing: 4
        }).setDepth(D + 2);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 키 입력 설정
    // ─────────────────────────────────────────────────────────────────────────
    _setupInput() {
        const upKeys = ['UP', 'W'];
        const downKeys = ['DOWN', 'S'];
        const leftKeys = ['LEFT', 'A'];
        const rightKeys = ['RIGHT', 'D'];
        const confirmKeys = ['E', 'ENTER', 'SPACE'];

        upKeys.forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._onUp()));
        downKeys.forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._onDown()));
        leftKeys.forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._onHorizontal(-1)));
        rightKeys.forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._onHorizontal(1)));
        confirmKeys.forEach((k) => this.input.keyboard.on(`keydown-${k}`, () => this._onConfirm()));
        this.input.keyboard.on('keydown-ESC', () => this._onCancel());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 상태 전환 & 메뉴 렌더링
    // ─────────────────────────────────────────────────────────────────────────
    _clearSubUI() {
        for (const obj of this.subUiObjects) {
            obj.destroy();
        }
        this.subUiObjects = [];
        this.dialogueText.setText('');
        this.dialogueHint.setText('');
    }

    _trackSub(obj) {
        this.subUiObjects.push(obj);
        return obj;
    }

    _enterMainMenu(message = SHOP_DIALOGUES.greeting) {
        this.uiState = 'MAIN';
        this._clearSubUI();
        this._renderMainMenuCursor();
        this._startTypewriter(message);
    }

    _renderMainMenuCursor() {
        const inMain = this.uiState === 'MAIN';
        this.mainCursor.setVisible(inMain);
        this.mainCursor.setY(368 + this.mainIndex * 36);

        this.menuTexts.forEach((txt, idx) => {
            if (!inMain) {
                txt.setColor(idx === this.mainIndex ? '#aaaaaa' : '#444444');
            } else {
                txt.setColor(idx === this.mainIndex ? '#ffffff' : '#999999');
            }
        });

        if (inMain) {
            this._animateModelForMainCursor();
        }
    }

    _startTypewriter(text, hint = '') {
        this.fullText = text;
        this.visibleChars = 0;
        this.typeTimer = 0;
        this.isTyping = true;
        this.dialogueText.setText('');
        this.dialogueHint.setText(hint);
    }

    _finishTypewriterImmediately() {
        if (!this.isTyping) return false;
        this.isTyping = false;
        this.visibleChars = this.fullText.length;
        this.dialogueText.setText(this.fullText);
        if (this.centerModelSprite) this.centerModelSprite.setScale(1, 1);
        return true;
    }

    _activateMainMenu() {
        switch (this.mainIndex) {
            case 0: // BUY
                this._openBuyList();
                break;
            case 1: // SELL
                this._openSellList();
                break;
            case 2: // TALK
                this._openTalkList();
                break;
            case 3: // QUIT
                this._quitShop();
                break;
        }
    }

    // ── BUY ──────────────────────────────────────────────────────────────────
    _openBuyList() {
        this.uiState = 'BUY_LIST';
        this.subIndex = 0;
        this._renderMainMenuCursor();
        this._renderBuyList();
    }

    _renderBuyList() {
        this._clearSubUI();
        this._animateModelForBrowse(this.subIndex);
        const inventory = SaveSystem.getInventory();
        const myCoins = SaveSystem.getItemCount();

        this._trackSub(this.add.text(36, 356, 'BUY — 구매할 아이템을 선택하세요', {
            fontSize: '12px', fill: '#888888', fontFamily: 'Courier New'
        }).setDepth(12));

        // 아이템 목록 (최대 4개 + 돌아가기 1줄 = 5줄)
        const totalRows = SHOP_ITEMS.length + 1;
        for (let i = 0; i < totalRows; i++) {
            const y = 384 + i * 28;
            const selected = i === this.subIndex;
            const prefix = selected ? '◆ ' : '  ';

            if (i < SHOP_ITEMS.length) {
                const item = SHOP_ITEMS[i];
                const owned = inventory[item.id] || 0;
                const canAfford = myCoins >= item.buyPrice;
                const ownedLabel = owned > 0 ? ` [보유:${owned}]` : '';
                const rowLabel = `${prefix}${item.name}${ownedLabel}`;
                const priceLabel = `${item.buyPrice} ITEM`;

                const rowTxt = this._trackSub(this.add.text(36, y, rowLabel, {
                    fontSize: '14px',
                    fill: selected ? '#ffffff' : (canAfford ? '#aaaaaa' : '#555555'),
                    fontFamily: 'Courier New',
                    fontStyle: selected ? 'bold' : 'normal'
                }).setDepth(12).setInteractive({ cursor: 'pointer' }));

                const priceTxt = this._trackSub(this.add.text(512, y, priceLabel, {
                    fontSize: '14px',
                    fill: selected ? (canAfford ? '#ffffff' : '#777777') : (canAfford ? '#aaaaaa' : '#555555'),
                    fontFamily: 'Courier New'
                }).setOrigin(1, 0).setDepth(12));

                rowTxt.on('pointerover', () => {
                    if (this.uiState !== 'BUY_LIST') return;
                    this.subIndex = i;
                    this._renderBuyList();
                });
                rowTxt.on('pointerup', () => {
                    if (this.uiState !== 'BUY_LIST') return;
                    this.subIndex = i;
                    this._selectBuyItem();
                });
                priceTxt.setInteractive({ cursor: 'pointer' }).on('pointerup', () => {
                    if (this.uiState !== 'BUY_LIST') return;
                    this.subIndex = i;
                    this._selectBuyItem();
                });
            } else {
                const backTxt = this._trackSub(this.add.text(36, y, `${prefix}돌아가기`, {
                    fontSize: '14px',
                    fill: selected ? '#ffffff' : '#888888',
                    fontFamily: 'Courier New'
                }).setDepth(12).setInteractive({ cursor: 'pointer' }));

                backTxt.on('pointerover', () => {
                    if (this.uiState !== 'BUY_LIST') return;
                    this.subIndex = i;
                    this._renderBuyList();
                });
                backTxt.on('pointerup', () => {
                    if (this.uiState !== 'BUY_LIST') return;
                    this._enterMainMenu(SHOP_DIALOGUES.greeting);
                });
            }
        }

        // 하단 설명 영역
        const sep = this._trackSub(this.add.graphics().setDepth(12));
        sep.lineStyle(1, 0x444444, 1).lineBetween(32, 524, 516, 524);

        const desc = this.subIndex < SHOP_ITEMS.length
            ? SHOP_ITEMS[this.subIndex].description
            : '상점 메인 메뉴로 돌아갑니다.';

        this._trackSub(this.add.text(36, 532, desc, {
            fontSize: '12px', fill: '#cccccc', fontFamily: 'Courier New', lineSpacing: 5,
            wordWrap: { width: 476 }
        }).setDepth(12));
    }

    _selectBuyItem() {
        if (this.subIndex >= SHOP_ITEMS.length) {
            this._enterMainMenu(SHOP_DIALOGUES.greeting);
            return;
        }
        const item = SHOP_ITEMS[this.subIndex];
        const myCoins = SaveSystem.getItemCount();

        if (myCoins < item.buyPrice) {
            this._playCenterModelReject();
            this._showNotice(SHOP_DIALOGUES.notEnoughGold, 'BUY_LIST');
            return;
        }

        this.selectedItem = item;
        this.confirmIndex = 0; // 기본 '예'
        this.uiState = 'BUY_CONFIRM';
        this._renderConfirmDialog(
            `[${item.name}]`,
            `가격: ${item.buyPrice} ITEM\n정말 구매하시겠습니까?`,
            () => this._confirmBuy(),
            () => this._openBuyListKeepIndex()
        );
    }

    _openBuyListKeepIndex() {
        this.uiState = 'BUY_LIST';
        this._renderMainMenuCursor();
        this._renderBuyList();
    }

    _confirmBuy() {
        if (!this.selectedItem) return;
        const item = this.selectedItem;
        if (SaveSystem.getItemCount() < item.buyPrice) {
            this._showNotice(SHOP_DIALOGUES.notEnoughGold, 'BUY_LIST');
            return;
        }

        SaveSystem.addItemCount(-item.buyPrice);
        SaveSystem.addInventoryItem(item.id, 1);
        this._refreshCurrencyHUD();
        this._playCenterModelSuccess();
        this._showNotice(SHOP_DIALOGUES.buySuccess(item.name), 'BUY_LIST');
    }

    // ── SELL ─────────────────────────────────────────────────────────────────
    _openSellList() {
        const inventory = SaveSystem.getInventory();
        this.sellableEntries = SHOP_ITEMS
            .filter((item) => (inventory[item.id] || 0) > 0)
            .map((item) => ({ ...item, qty: inventory[item.id] }));

        if (this.sellableEntries.length === 0) {
            this._playCenterModelReject();
            this._showNotice(SHOP_DIALOGUES.sellEmpty, 'MAIN');
            return;
        }

        this.uiState = 'SELL_LIST';
        this.subIndex = 0;
        this._renderMainMenuCursor();
        this._renderSellList();
    }

    _renderSellList() {
        this._clearSubUI();
        this._animateModelForBrowse(this.subIndex);

        this._trackSub(this.add.text(36, 356, 'SELL — 판매할 보유 아이템을 선택하세요', {
            fontSize: '12px', fill: '#888888', fontFamily: 'Courier New'
        }).setDepth(12));

        const totalRows = this.sellableEntries.length + 1;
        for (let i = 0; i < totalRows; i++) {
            const y = 384 + i * 28;
            const selected = i === this.subIndex;
            const prefix = selected ? '◆ ' : '  ';

            if (i < this.sellableEntries.length) {
                const entry = this.sellableEntries[i];
                const rowTxt = this._trackSub(this.add.text(36, y, `${prefix}${entry.name} x${entry.qty}`, {
                    fontSize: '14px',
                    fill: selected ? '#ffffff' : '#aaaaaa',
                    fontFamily: 'Courier New',
                    fontStyle: selected ? 'bold' : 'normal'
                }).setDepth(12).setInteractive({ cursor: 'pointer' }));

                this._trackSub(this.add.text(512, y, `+${entry.sellPrice} ITEM`, {
                    fontSize: '14px',
                    fill: selected ? '#ffffff' : '#aaaaaa',
                    fontFamily: 'Courier New'
                }).setOrigin(1, 0).setDepth(12));

                rowTxt.on('pointerover', () => {
                    if (this.uiState !== 'SELL_LIST') return;
                    this.subIndex = i;
                    this._renderSellList();
                });
                rowTxt.on('pointerup', () => {
                    if (this.uiState !== 'SELL_LIST') return;
                    this.subIndex = i;
                    this._selectSellItem();
                });
            } else {
                const backTxt = this._trackSub(this.add.text(36, y, `${prefix}돌아가기`, {
                    fontSize: '14px',
                    fill: selected ? '#ffffff' : '#888888',
                    fontFamily: 'Courier New'
                }).setDepth(12).setInteractive({ cursor: 'pointer' }));

                backTxt.on('pointerover', () => {
                    if (this.uiState !== 'SELL_LIST') return;
                    this.subIndex = i;
                    this._renderSellList();
                });
                backTxt.on('pointerup', () => {
                    if (this.uiState !== 'SELL_LIST') return;
                    this._enterMainMenu(SHOP_DIALOGUES.greeting);
                });
            }
        }

        const sep = this._trackSub(this.add.graphics().setDepth(12));
        sep.lineStyle(1, 0x444444, 1).lineBetween(32, 524, 516, 524);

        const desc = this.subIndex < this.sellableEntries.length
            ? this.sellableEntries[this.subIndex].description
            : '상점 메인 메뉴로 돌아갑니다.';

        this._trackSub(this.add.text(36, 532, desc, {
            fontSize: '12px', fill: '#cccccc', fontFamily: 'Courier New', lineSpacing: 5,
            wordWrap: { width: 476 }
        }).setDepth(12));
    }

    _selectSellItem() {
        if (this.subIndex >= this.sellableEntries.length) {
            this._enterMainMenu(SHOP_DIALOGUES.greeting);
            return;
        }
        const entry = this.sellableEntries[this.subIndex];
        this.selectedItem = entry;
        this.confirmIndex = 0;
        this.uiState = 'SELL_CONFIRM';
        this._renderConfirmDialog(
            `[${entry.name}] (보유: ${entry.qty})`,
            `판매가: +${entry.sellPrice} ITEM\n정말 판매하시겠습니까?`,
            () => this._confirmSell(),
            () => this._openSellList()
        );
    }

    _confirmSell() {
        if (!this.selectedItem) return;
        const item = this.selectedItem;
        SaveSystem.removeInventoryItem(item.id, 1);
        SaveSystem.addItemCount(item.sellPrice);
        this._refreshCurrencyHUD();
        this._playCenterModelSuccess();
        this._showNotice(SHOP_DIALOGUES.sellSuccess(item.name, item.sellPrice), 'SELL_LIST');
    }

    // ── 확인 다이얼로그 (공용) ────────────────────────────────────────────────
    _renderConfirmDialog(title, body, onYes, onNo) {
        this._clearSubUI();
        this._animateModelForConfirm();
        this._confirmCallbacks = { onYes, onNo };

        this._trackSub(this.add.text(38, 368, title, {
            fontSize: '16px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setDepth(12));

        this._trackSub(this.add.text(38, 404, body, {
            fontSize: '15px', fill: '#cccccc', fontFamily: 'Courier New', lineSpacing: 8
        }).setDepth(12));

        const options = ['예 (YES)', '아니오 (NO)'];
        options.forEach((label, idx) => {
            const x = 110 + idx * 180;
            const y = 505;
            const selected = idx === this.confirmIndex;
            const txt = this._trackSub(this.add.text(x, y, `${selected ? '◆ ' : '  '}${label}`, {
                fontSize: '16px',
                fill: selected ? '#ffffff' : '#888888',
                fontFamily: 'Courier New',
                fontStyle: selected ? 'bold' : 'normal'
            }).setDepth(12).setInteractive({ cursor: 'pointer' }));

            txt.on('pointerover', () => {
                this.confirmIndex = idx;
                this._renderConfirmDialog(title, body, onYes, onNo);
            });
            txt.on('pointerup', () => {
                if (idx === 0) onYes();
                else onNo();
            });
        });
    }

    // ── TALK ─────────────────────────────────────────────────────────────────
    _openTalkList() {
        this.uiState = 'TALK_LIST';
        this.subIndex = 0;
        this._renderMainMenuCursor();
        this._renderTalkList();
    }

    _renderTalkList() {
        this._clearSubUI();
        this._animateModelForBrowse(this.subIndex);
        const topics = SHOP_DIALOGUES.talkTopics;

        this._trackSub(this.add.text(36, 356, 'TALK — 대화 주제를 선택하세요', {
            fontSize: '12px', fill: '#888888', fontFamily: 'Courier New'
        }).setDepth(12));

        const totalRows = topics.length + 1;
        for (let i = 0; i < totalRows; i++) {
            const y = 392 + i * 34;
            const selected = i === this.subIndex;
            const prefix = selected ? '◆ ' : '  ';
            const label = i < topics.length ? topics[i].label : '돌아가기';

            const txt = this._trackSub(this.add.text(42, y, `${prefix}${label}`, {
                fontSize: '16px',
                fill: selected ? '#ffffff' : '#999999',
                fontFamily: 'Courier New',
                fontStyle: selected ? 'bold' : 'normal'
            }).setDepth(12).setInteractive({ cursor: 'pointer' }));

            txt.on('pointerover', () => {
                if (this.uiState !== 'TALK_LIST') return;
                this.subIndex = i;
                this._renderTalkList();
            });
            txt.on('pointerup', () => {
                if (this.uiState !== 'TALK_LIST') return;
                this.subIndex = i;
                this._selectTalkTopic();
            });
        }
    }

    _selectTalkTopic() {
        const topics = SHOP_DIALOGUES.talkTopics;
        if (this.subIndex >= topics.length) {
            this._enterMainMenu(SHOP_DIALOGUES.greeting);
            return;
        }
        this.talkLines = topics[this.subIndex].lines;
        this.talkPage = 0;
        this.uiState = 'TALK_DIALOGUE';
        this._clearSubUI();
        this._startTypewriter(this.talkLines[0], '[E / Enter] 계속');
    }

    // ── 안내 메시지 (구매/판매 결과, 잔액 부족 등) ────────────────────────────
    _showNotice(message, returnState) {
        this.uiState = 'NOTICE';
        this.noticeReturnState = returnState;
        this._clearSubUI();
        this._startTypewriter(message, '[E / Enter] 확인');
    }

    // ── QUIT (CinemaScene과 동일한 500ms 흑백 페이드 전환) ─────────────────────
    _quitShop() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this._clearSubUI();
        this._tweenCenterModel({ x: 400, y: 196, scaleX: 0.88, scaleY: 0.88, alpha: 0.5, duration: 350 });
        this._startTypewriter(SHOP_DIALOGUES.farewell);

        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            // 상점 구역(34, 6) 앞쪽 이동 가능 타일(31, 9)에 스폰
            this.scene.start('ExteriorScene', { spawnGX: 31, spawnGY: 9 });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 키보드 입력 처리
    // ─────────────────────────────────────────────────────────────────────────
    _onUp() {
        if (this.isTransitioning) return;
        if (this.uiState === 'MAIN') {
            this.mainIndex = (this.mainIndex + 3) % 4;
            this._renderMainMenuCursor();
        } else if (this.uiState === 'BUY_LIST') {
            const len = SHOP_ITEMS.length + 1;
            this.subIndex = (this.subIndex + len - 1) % len;
            this._renderBuyList();
        } else if (this.uiState === 'SELL_LIST') {
            const len = this.sellableEntries.length + 1;
            this.subIndex = (this.subIndex + len - 1) % len;
            this._renderSellList();
        } else if (this.uiState === 'TALK_LIST') {
            const len = SHOP_DIALOGUES.talkTopics.length + 1;
            this.subIndex = (this.subIndex + len - 1) % len;
            this._renderTalkList();
        }
    }

    _onDown() {
        if (this.isTransitioning) return;
        if (this.uiState === 'MAIN') {
            this.mainIndex = (this.mainIndex + 1) % 4;
            this._renderMainMenuCursor();
        } else if (this.uiState === 'BUY_LIST') {
            const len = SHOP_ITEMS.length + 1;
            this.subIndex = (this.subIndex + 1) % len;
            this._renderBuyList();
        } else if (this.uiState === 'SELL_LIST') {
            const len = this.sellableEntries.length + 1;
            this.subIndex = (this.subIndex + 1) % len;
            this._renderSellList();
        } else if (this.uiState === 'TALK_LIST') {
            const len = SHOP_DIALOGUES.talkTopics.length + 1;
            this.subIndex = (this.subIndex + 1) % len;
            this._renderTalkList();
        }
    }

    _onHorizontal(dir) {
        if (this.isTransitioning) return;
        if (this.uiState === 'BUY_CONFIRM' || this.uiState === 'SELL_CONFIRM') {
            this.confirmIndex = (this.confirmIndex + (dir > 0 ? 1 : 1)) % 2;
            if (this.uiState === 'BUY_CONFIRM' && this.selectedItem) {
                this._renderConfirmDialog(
                    `[${this.selectedItem.name}]`,
                    `가격: ${this.selectedItem.buyPrice} ITEM\n정말 구매하시겠습니까?`,
                    () => this._confirmBuy(),
                    () => this._openBuyListKeepIndex()
                );
            } else if (this.uiState === 'SELL_CONFIRM' && this.selectedItem) {
                this._renderConfirmDialog(
                    `[${this.selectedItem.name}] (보유: ${this.selectedItem.qty})`,
                    `판매가: +${this.selectedItem.sellPrice} ITEM\n정말 판매하시겠습니까?`,
                    () => this._confirmSell(),
                    () => this._openSellList()
                );
            }
        }
    }

    _onConfirm() {
        if (this.isTransitioning) return;

        // 타자기 애니메이션 중이면 즉시 끝까지 표시
        if (this._finishTypewriterImmediately()) {
            return;
        }

        switch (this.uiState) {
            case 'MAIN':
                this._activateMainMenu();
                break;
            case 'BUY_LIST':
                this._selectBuyItem();
                break;
            case 'BUY_CONFIRM':
                if (this.confirmIndex === 0) this._confirmBuy();
                else this._openBuyListKeepIndex();
                break;
            case 'SELL_LIST':
                this._selectSellItem();
                break;
            case 'SELL_CONFIRM':
                if (this.confirmIndex === 0) this._confirmSell();
                else this._openSellList();
                break;
            case 'TALK_LIST':
                this._selectTalkTopic();
                break;
            case 'TALK_DIALOGUE':
                this.talkPage += 1;
                if (this.talkPage < this.talkLines.length) {
                    this._startTypewriter(this.talkLines[this.talkPage], '[E / Enter] 계속');
                } else {
                    this._openTalkList();
                }
                break;
            case 'NOTICE':
                if (this.noticeReturnState === 'BUY_LIST') {
                    this._openBuyListKeepIndex();
                } else if (this.noticeReturnState === 'SELL_LIST') {
                    this._openSellList();
                } else {
                    this._enterMainMenu(SHOP_DIALOGUES.greeting);
                }
                break;
        }
    }

    _onCancel() {
        if (this.isTransitioning) return;

        switch (this.uiState) {
            case 'BUY_CONFIRM':
                this._openBuyListKeepIndex();
                break;
            case 'SELL_CONFIRM':
                this._openSellList();
                break;
            case 'TALK_DIALOGUE':
                this._openTalkList();
                break;
            case 'BUY_LIST':
            case 'SELL_LIST':
            case 'TALK_LIST':
            case 'NOTICE':
                this._enterMainMenu(SHOP_DIALOGUES.greeting);
                break;
            case 'MAIN':
                this._quitShop();
                break;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 매 프레임 업데이트 (타자기 효과 & 중앙 모델 부유/대화 애니메이션)
    // ─────────────────────────────────────────────────────────────────────────
    update(time, delta) {
        // 중앙 모델 기본 부유 호흡 움직임
        if (this.centerModelSprite) {
            this.centerModelSprite.y = Math.sin(time * 0.003) * 3;
            if (this.isTyping) {
                this.centerModelSprite.scaleY = 1 + Math.abs(Math.sin(time * 0.02)) * 0.08;
            } else if (Math.abs(this.centerModelSprite.scaleY - 1) > 0.002) {
                this.centerModelSprite.scaleY += (1 - this.centerModelSprite.scaleY) * 0.2;
            }
        }

        // 타자기 텍스트 출력
        if (this.isTyping) {
            this.typeTimer += delta;
            while (this.typeTimer >= this.typeSpeedMs && this.visibleChars < this.fullText.length) {
                this.typeTimer -= this.typeSpeedMs;
                this.visibleChars += 1;
                this.dialogueText.setText(this.fullText.slice(0, this.visibleChars));
            }

            if (this.visibleChars >= this.fullText.length) {
                this.isTyping = false;
                if (this.centerModelSprite) this.centerModelSprite.setScale(1, 1);
            }
        }
    }
}
