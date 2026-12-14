import { MEDIA_WORKS } from '../data/mediaData.js';

const CINEMA_MIN_ZOOM = 0.65;
const CINEMA_MAX_ZOOM = 2.5;
const CINEMA_DEFAULT_ZOOM = 1.0;
const SHOW_DEBUG_HUD = false;

export class CinemaScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CinemaScene' });
    }

    create() {
        this.WORLD_WIDTH  = 1200;
        this.WORLD_HEIGHT = 600;
        this.FLOOR_Y      = 432;

        // 상태 변수
        this.isNearNPC       = false;
        this.isNearExit      = false;
        this.isPortfolioOpen = false;
        this.isDetailOpen    = false;
        this.isVideoPlaying  = false;
        this.isVideoPaused   = false;
        this.isVideoMuted    = false;
        this.isTransitioning = false;

        // 카메라 상태
        this.zoomLevel    = CINEMA_DEFAULT_ZOOM;
        this.isCameraFree = false;
        this.isDragging   = false;
        this.dragStart    = { x: 0, y: 0 };
        this.camStart     = { x: 0, y: 0 };

        this.currentWork = MEDIA_WORKS[0];
        this.NPC_X  = 1080;
        this.EXIT_X = 70;

        // ── 월드 오브젝트 생성 ────────────────────────────────────────
        this._drawBackground();
        this._setupScreen();
        this._setupNPC();
        this._setupPlayer();

        // 월드 카메라 설정 (캐릭터 중심 추적)
        this.cameras.main.setBackgroundColor('#000000');
        this.cameras.main.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
        this.cameras.main.setZoom(this.zoomLevel);
        this.cameras.main.startFollow(this.playerSprite, false, 0.08, 0.08);

        // ── UI 오브젝트 생성 + 전용 UI 카메라 분리 ───────────────────
        const worldObjects = [...this.children.list];
        this._setupHUD();
        this._setupDetailSheet();
        const uiObjects = this.children.list.slice(worldObjects.length);

        this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
        this.cameras.main.ignore(uiObjects);
        this.uiCamera.ignore(worldObjects);

        this.cameras.main.fadeIn(500, 0, 0, 0);
        this.uiCamera.fadeIn(500, 0, 0, 0);

        this._setupKeys();
        this._setupCameraControls();

        // 씬 종료 시 영상 및 캔버스 텍스처 안전 정리
        this.events.once('shutdown', () => {
            this._cleanupVideo();
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 배경 그리기 (임시 그래픽)
    // TODO: 이미지 준비 시 아래 메서드를 지우고 아래 한 줄로 교체하세요:
    //   this.add.image(0, 0, 'cinema-interior').setOrigin(0).setScrollFactor(1).setDepth(0);
    // ─────────────────────────────────────────────────────────────────────────
    _drawBackground() {
        const g = this.add.graphics();

        g.fillStyle(0x000000, 1);
        g.fillRect(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);

        g.lineStyle(2, 0x333333, 1);
        g.strokePoints([{ x: 0, y: 60 }, { x: this.WORLD_WIDTH, y: 60 }], false);

        g.lineStyle(1, 0x222222, 1);
        for (let lx = 120; lx < this.WORLD_WIDTH; lx += 160) {
            g.strokePoints([{ x: lx, y: 60 }, { x: lx, y: 90 }], false);
            g.fillStyle(0xffffff, 1);
            g.fillRect(lx - 4, 90, 8, 4);
        }

        g.fillStyle(0xffffff, 0.05);
        g.fillTriangle(100, 50, 340, 100, 860, 100);

        g.fillStyle(0x1a1a1a, 1);
        g.fillRect(0, this.FLOOR_Y, this.WORLD_WIDTH, this.WORLD_HEIGHT - this.FLOOR_Y);
        g.lineStyle(1, 0x333333, 1);
        g.strokePoints([{ x: 0, y: this.FLOOR_Y }, { x: this.WORLD_WIDTH, y: this.FLOOR_Y }], false);

        g.fillStyle(0x222222, 1);
        g.fillRect(40, this.FLOOR_Y - 100, 60, 100);
        g.lineStyle(2, 0x555555, 1);
        g.strokeRect(40, this.FLOOR_Y - 100, 60, 100);
        this.add.text(70, this.FLOOR_Y - 110, 'EXIT', {
            fontSize: '9px', fill: '#555555', fontFamily: 'Courier New'
        }).setOrigin(0.5).setVisible(SHOW_DEBUG_HUD);

        g.setScrollFactor(1).setDepth(0);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 스크린 + HTML5 <video> 기반 CanvasTexture 재생기
    // (Phaser 3.60 Video.setDisplaySize(width=0) 및 XHR Blob 로딩 오류 근본 해결)
    // ─────────────────────────────────────────────────────────────────────────
    _setupScreen() {
        const SX = 280, SY = 80, SW = 560, SH = 220;
        const innerW = SW - 12;
        const innerH = SH - 12;
        this.screenRect = { x: SX, y: SY, w: SW, h: SH, innerW, innerH };

        const sg = this.add.graphics();
        sg.fillStyle(0x111111, 1);
        sg.fillRect(SX, SY, SW, SH);
        sg.lineStyle(2, 0xffffff, 1);
        sg.strokeRect(SX, SY, SW, SH);
        sg.lineStyle(1, 0x444444, 1);
        sg.strokeRect(SX + 6, SY + 6, innerW, innerH);
        sg.setDepth(1);

        this.screenIdleText = this.add.text(SX + SW / 2, SY + SH / 2,
            'CINEMA THEATER\n\n[ 우측 NPC에게 E키로 작품 선택 ]', {
                fontSize: '13px', fill: '#666666', fontFamily: 'Courier New',
                align: 'center', lineSpacing: 6
            }
        ).setOrigin(0.5).setDepth(2);

        // HTML5 <video> 엘리먼트 생성 (스트리밍 재생)
        this.videoEl = document.createElement('video');
        this.videoEl.src = this.currentWork.videoPath;
        this.videoEl.loop = true;
        this.videoEl.playsInline = true;
        this.videoEl.preload = 'auto';
        this.videoEl.addEventListener('error', () => {
            console.error('[CinemaScene] 영상 로드 오류:', this.videoEl?.error);
        });

        // Phaser CanvasTexture 생성
        if (this.textures.exists('cinema-screen-tex')) {
            this.textures.remove('cinema-screen-tex');
        }
        this.screenCanvasTex = this.textures.createCanvas('cinema-screen-tex', innerW, innerH);
        this.videoScreenSprite = this.add.image(SX + SW / 2, SY + SH / 2, 'cinema-screen-tex')
            .setVisible(false)
            .setDepth(2)
            .setInteractive({ cursor: 'pointer' });

        this.videoScreenSprite.on('pointerup', () => {
            if (!this.isDragging && this.isVideoPlaying && !this.isPortfolioOpen && !this.isDetailOpen) {
                this._togglePauseVideo();
            }
        });

        // 스크린 아래 미니 제어 바
        const ctrlY = SY + SH + 16;
        this.videoCtrlContainer = this.add.container(SX + SW / 2, ctrlY).setDepth(4).setVisible(false);

        const ctrlBg = this.add.graphics();
        ctrlBg.fillStyle(0x000000, 0.9).lineStyle(1, 0x666666, 1);
        ctrlBg.fillRect(-235, -12, 470, 24).strokeRect(-235, -12, 470, 24);

        this.pauseBtn = this.add.text(-165, 0, '[Space] 일시정지', {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        this.pauseBtn.on('pointerup', () => this._togglePauseVideo());

        this.muteBtn = this.add.text(-45, 0, '[M] 소리끔', {
            fontSize: '10px', fill: '#cccccc', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        this.muteBtn.on('pointerup', () => this._toggleMuteVideo());

        const restartBtn = this.add.text(65, 0, '[R] 처음부터', {
            fontSize: '10px', fill: '#cccccc', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        restartBtn.on('pointerup', () => this._restartVideo());

        const stopBtn = this.add.text(175, 0, '[X] 상영 종료', {
            fontSize: '10px', fill: '#cccccc', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        stopBtn.on('pointerup', () => this._stopVideo());

        this.videoCtrlContainer.add([ctrlBg, this.pauseBtn, this.muteBtn, restartBtn, stopBtn]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 NPC (NPC_Cinema.png 640x32 -> 32x32 x 20프레임)
    // ─────────────────────────────────────────────────────────────────────────
    _setupNPC() {
        const npc = this.add.sprite(this.NPC_X, this.FLOOR_Y, 'npc-cinema')
            .setOrigin(0.5, 1)
            .setDepth(5);
        if (this.anims.exists('npc-cinema-idle')) {
            npc.play('npc-cinema-idle');
        }

        this.add.text(this.NPC_X, this.FLOOR_Y - 38, 'NPC', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setOrigin(0.5).setDepth(5).setVisible(SHOW_DEBUG_HUD);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2D 플레이어 (좌우 이동 + Idle/Walk 애니메이션 + 좌우 대칭)
    // ─────────────────────────────────────────────────────────────────────────
    _setupPlayer() {
        this.physics.world.setBounds(50, 0, this.WORLD_WIDTH - 50, this.WORLD_HEIGHT);
        this.playerSprite = this.physics.add.sprite(150, this.FLOOR_Y, 'player-idle');
        this.playerSprite.setOrigin(0.5, 1);
        this.playerSprite.body.setAllowGravity(false);
        this.playerSprite.setCollideWorldBounds(true);
        this.playerSprite.setDepth(10);
        this.playerSprite.play('player-idle');
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HUD + 하단 상세 설명 레이어 버튼 (UI 카메라 전용)
    // ─────────────────────────────────────────────────────────────────────────
    _setupHUD() {
        const W = this.scale.width;
        const H = this.scale.height;
        const D = 1000;

        // 씬 이름 (좌상단 디버그 창)
        const topBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, 10);
        topBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
              .fillRect(0, 0, 190, 45).strokeRect(0, 0, 190, 45);
        const topText = this.add.text(14, 14, ['시네마 내부 맵', '(2D 횡스크롤)'], {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New', lineSpacing: 4
        }).setScrollFactor(0).setDepth(D + 1);

        // 카메라 상태 (우상단 디버그 창)
        const camBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(W - 156, 10);
        camBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
              .fillRect(0, 0, 146, 54).strokeRect(0, 0, 146, 54);
        this.camModeText = this.add.text(W - 148, 16, 'CAM  : FOLLOW', {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setScrollFactor(0).setDepth(D + 1);
        this.camZoomText = this.add.text(W - 148, 34, 'ZOOM : 100%  [0]', {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New'
        }).setScrollFactor(0).setDepth(D + 1);

        // 조작 가이드 (좌하단 디버그 창)
        const guideBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, H - 90);
        guideBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                .fillRect(0, 0, 224, 80).strokeRect(0, 0, 224, 80);
        const guideText = this.add.text(16, H - 84, [
            'A / D        : 이동 (카메라 추적)',
            '방향키/드래그 : 시점 자유 이동',
            '휠 / +,- / 0 : 확대·축소·초기화',
            'E : 상호작용  |  I : 상세 설명',
        ], {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New', lineSpacing: 5
        }).setScrollFactor(0).setDepth(D + 1);

        [topBox, topText, camBox, this.camModeText, this.camZoomText, guideBox, guideText]
            .forEach((obj) => obj.setVisible(SHOW_DEBUG_HUD));

        // [E] 프롬프트 (하단 중앙)
        this.eBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(W / 2, H - 50);
        this.eBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                 .fillRect(-85, -20, 170, 36).strokeRect(-85, -20, 170, 36);
        this.eBox.setAlpha(0);

        this.eText = this.add.text(W / 2, H - 50, '', {
            fontSize: '13px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 1).setAlpha(0);

        // 우측 하단 상세 설명 토글 버튼
        this.detailBtnContainer = this.add.container(W - 102, H - 30).setScrollFactor(0).setDepth(D + 2);
        const btnBg = this.add.graphics();
        btnBg.fillStyle(0x000000, 1).lineStyle(2, 0xffffff, 1);
        btnBg.fillRect(-90, -18, 180, 36).strokeRect(-90, -18, 180, 36);

        this.detailBtnText = this.add.text(0, 0, '[I] 작품 상세 설명 ▲', {
            fontSize: '11px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(0.5);

        const btnHit = this.add.rectangle(0, 0, 180, 36, 0x000000, 0).setInteractive({ cursor: 'pointer' });
        btnHit.on('pointerup', () => {
            if (!this.isTransitioning && !this.isPortfolioOpen) {
                this._toggleDetailSheet();
            }
        });

        this.detailBtnContainer.add([btnBg, this.detailBtnText, btnHit]);
    }

    _setPrompt(text) {
        const visible = text.length > 0;
        this.eText.setText(text);
        this.eBox.setAlpha(visible ? 1 : 0);
        this.eText.setAlpha(visible ? 1 : 0);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 카메라 줌 & 자유 시점 팬 조작 (마우스 휠, 드래그, 방향키, +, -, 0, C)
    // ─────────────────────────────────────────────────────────────────────────
    _setupCameraControls() {
        this.camPanKeys = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.UP,
            down: Phaser.Input.Keyboard.KeyCodes.DOWN,
            left: Phaser.Input.Keyboard.KeyCodes.LEFT,
            right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        });

        // 마우스 휠 확대/축소
        this.input.on('wheel', (_pointer, _gameObjects, _deltaX, deltaY) => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            const factor = deltaY < 0 ? 1.1 : 1 / 1.1;
            this._setZoom(this.zoomLevel * factor);
        });

        // 마우스 드래그 시점 이동
        this.input.on('pointerdown', (pointer) => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            this.isDragging = false;
            this.dragStart = { x: pointer.x, y: pointer.y };
            this.camStart  = { x: this.cameras.main.scrollX, y: this.cameras.main.scrollY };
        });

        this.input.on('pointermove', (pointer) => {
            if (!pointer.isDown || this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            const dx = pointer.x - this.dragStart.x;
            const dy = pointer.y - this.dragStart.y;
            if (!this.isDragging && Math.hypot(dx, dy) > 5) {
                this.isDragging = true;
                this._enterFreeCamera();
            }
            if (this.isDragging) {
                this.cameras.main.scrollX = this.camStart.x - dx / this.cameras.main.zoom;
                this.cameras.main.scrollY = this.camStart.y - dy / this.cameras.main.zoom;
                this._clampCameraScroll();
            }
        });

        this.input.on('pointerup', () => {
            // pointerup 직후 버튼 클릭 오작동 방지를 위해 다음 틱에 해제
            this.time.delayedCall(0, () => {
                this.isDragging = false;
            });
        });

        // +, -, 0, C 키
        this.input.keyboard.on('keydown', (event) => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            if (event.key === '+' || event.key === '=') {
                this._setZoom(this.zoomLevel * 1.12);
            } else if (event.key === '-' || event.key === '_') {
                this._setZoom(this.zoomLevel / 1.12);
            } else if (event.key === '0') {
                this._setZoom(CINEMA_DEFAULT_ZOOM);
                this._recenterCameraOnPlayer();
            } else if (event.key.toLowerCase() === 'c') {
                this._recenterCameraOnPlayer();
            }
        });
    }

    _setZoom(targetZoom) {
        this.zoomLevel = Phaser.Math.Clamp(Number(targetZoom.toFixed(2)), CINEMA_MIN_ZOOM, CINEMA_MAX_ZOOM);
        if (this.zoomLevel < 1.0) {
            this.cameras.main.removeBounds();
        } else {
            this.cameras.main.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
        }

        this.tweens.killTweensOf(this.cameras.main);
        this.tweens.add({
            targets: this.cameras.main,
            zoom: this.zoomLevel,
            duration: 120,
            ease: 'Cubic.easeOut',
        });
        this.camZoomText.setText(`ZOOM : ${Math.round(this.zoomLevel * 100)}%  [0]`);
    }

    _enterFreeCamera() {
        if (this.isCameraFree) return;
        this.isCameraFree = true;
        this.cameras.main.stopFollow();
        this.camModeText.setText('CAM  : FREE [C]');
    }

    _recenterCameraOnPlayer() {
        if (!this.isCameraFree) return;
        this.isCameraFree = false;
        this.cameras.main.startFollow(this.playerSprite, false, 0.08, 0.08);
        this.camModeText.setText('CAM  : FOLLOW');
    }

    _clampCameraScroll() {
        if (this.zoomLevel >= 1.0) {
            const cam = this.cameras.main;
            const maxX = Math.max(0, this.WORLD_WIDTH - cam.width);
            const maxY = Math.max(0, this.WORLD_HEIGHT - cam.height);
            cam.scrollX = Phaser.Math.Clamp(cam.scrollX, -200, maxX + 200);
            cam.scrollY = Phaser.Math.Clamp(cam.scrollY, -150, maxY + 150);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 하단 슬라이드업 상세 설명 오버레이 (GDD 4.2)
    // ─────────────────────────────────────────────────────────────────────────
    _setupDetailSheet() {
        const W = this.scale.width;
        const H = this.scale.height;
        const SHEET_H = 270;

        this.detailBackdrop = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55)
            .setScrollFactor(0).setDepth(1080).setVisible(false).setInteractive();
        this.detailBackdrop.on('pointerup', () => this._closeDetailSheet());

        this.detailSheet = this.add.container(0, H).setScrollFactor(0).setDepth(1085);

        const panel = this.add.graphics();
        panel.fillStyle(0x000000, 0.96);
        panel.fillRect(20, 0, W - 40, SHEET_H - 10);
        panel.lineStyle(3, 0xffffff, 1);
        panel.strokeRect(20, 0, W - 40, SHEET_H - 10);
        panel.lineStyle(1, 0x444444, 1);
        panel.lineBetween(38, 66, W - 38, 66);

        const work = this.currentWork;
        const titleTxt = this.add.text(40, 18, work.title, {
            fontSize: '18px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        });
        const metaTxt = this.add.text(40, 44, `${work.subtitle}  |  ${work.year}  |  ${work.medium}`, {
            fontSize: '11px', fill: '#999999', fontFamily: 'Courier New'
        });
        const descTxt = this.add.text(40, 82, work.description, {
            fontSize: '13px', fill: '#dddddd', fontFamily: 'Courier New', lineSpacing: 7,
            wordWrap: { width: W - 84 }
        });

        const closeBtn = this.add.text(W - 44, 24, '[ 닫기 ▼ ]', {
            fontSize: '12px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(1, 0).setInteractive({ cursor: 'pointer' });
        closeBtn.on('pointerup', () => this._closeDetailSheet());

        this.detailSheet.add([panel, titleTxt, metaTxt, descTxt, closeBtn]);
    }

    _toggleDetailSheet() {
        if (this.isDetailOpen) this._closeDetailSheet();
        else this._openDetailSheet();
    }

    _openDetailSheet() {
        if (this.isDetailOpen || this.isTransitioning) return;
        this.isDetailOpen = true;
        this.detailBackdrop.setVisible(true);
        this.detailBtnText.setText('[I] 상세 설명 닫기 ▼');

        this.tweens.killTweensOf(this.detailSheet);
        this.tweens.add({
            targets: this.detailSheet,
            y: this.scale.height - 270,
            duration: 280,
            ease: 'Cubic.easeOut',
        });
    }

    _closeDetailSheet() {
        if (!this.isDetailOpen) return;
        this.isDetailOpen = false;
        this.detailBackdrop.setVisible(false);
        this.detailBtnText.setText('[I] 작품 상세 설명 ▲');

        this.tweens.killTweensOf(this.detailSheet);
        this.tweens.add({
            targets: this.detailSheet,
            y: this.scale.height,
            duration: 240,
            ease: 'Cubic.easeIn',
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 키 입력 설정
    // ─────────────────────────────────────────────────────────────────────────
    _setupKeys() {
        this.moveKeys = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
        });

        this.input.keyboard.on('keydown-E', () => {
            if (this.isTransitioning) return;
            if (this.isDetailOpen) { this._closeDetailSheet(); return; }
            if (this.isPortfolioOpen) { this._closePortfolio(); return; }
            if (this.isNearNPC) this._openPortfolio();
            else if (this.isNearExit) this._exitCinema();
        });

        this.input.keyboard.on('keydown-I', () => {
            if (this.isTransitioning || this.isPortfolioOpen) return;
            this._toggleDetailSheet();
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            if (this.isVideoPlaying) this._togglePauseVideo();
        });

        this.input.keyboard.on('keydown-M', () => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            if (this.isVideoPlaying) this._toggleMuteVideo();
        });

        this.input.keyboard.on('keydown-R', () => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            if (this.isVideoPlaying) this._restartVideo();
        });

        this.input.keyboard.on('keydown-X', () => {
            if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) return;
            if (this.isVideoPlaying) this._stopVideo();
        });

        this.input.keyboard.on('keydown-ESC', () => {
            if (this.isDetailOpen) this._closeDetailSheet();
            else if (this.isPortfolioOpen) this._closePortfolio();
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 메인 게임 루프
    // ─────────────────────────────────────────────────────────────────────────
    update(time, delta) {
        // 1. 영상 프레임 업데이트 (CanvasTexture에 aspect-fit 렌더링)
        if (this.isVideoPlaying && this.videoEl && this.screenCanvasTex) {
            this._renderVideoFrame(time);
        }

        if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) {
            this.playerSprite.setVelocityX(0);
            this.playerSprite.play('player-idle', true);
            return;
        }

        // 2. 좌우 이동 + 스프라이트 대칭 & 애니메이션
        if (this.moveKeys.left.isDown) {
            this.playerSprite.setVelocityX(-180);
            this.playerSprite.setFlipX(false);
            this.playerSprite.play('player-walk', true);
            this._recenterCameraOnPlayer();
        } else if (this.moveKeys.right.isDown) {
            this.playerSprite.setVelocityX(180);
            this.playerSprite.setFlipX(true);
            this.playerSprite.play('player-walk', true);
            this._recenterCameraOnPlayer();
        } else {
            this.playerSprite.setVelocityX(0);
            this.playerSprite.play('player-idle', true);
        }

        // 3. 방향키 카메라 자유 이동
        let panX = 0;
        let panY = 0;
        if (this.camPanKeys.left.isDown)  panX -= 1;
        if (this.camPanKeys.right.isDown) panX += 1;
        if (this.camPanKeys.up.isDown)    panY -= 1;
        if (this.camPanKeys.down.isDown)  panY += 1;

        if (panX !== 0 || panY !== 0) {
            this._enterFreeCamera();
            const panSpeed = 320 / this.cameras.main.zoom;
            const dt = delta / 1000;
            this.cameras.main.scrollX += panX * panSpeed * dt;
            this.cameras.main.scrollY += panY * panSpeed * dt;
            this._clampCameraScroll();
        }

        // 4. NPC / 출구 근접 감지
        const nearNPC  = Math.abs(this.playerSprite.x - this.NPC_X) <= 65;
        const nearExit = this.playerSprite.x <= 140;

        if (nearNPC !== this.isNearNPC || nearExit !== this.isNearExit) {
            this.isNearNPC  = nearNPC;
            this.isNearExit = nearExit;

            if (nearNPC)        this._setPrompt('[E] 포트폴리오 열기');
            else if (nearExit)  this._setPrompt('[E] 나가기');
            else                this._setPrompt('');
        }
    }

    _renderVideoFrame(time) {
        const ctx = this.screenCanvasTex.getContext();
        const { innerW, innerH } = this.screenRect;

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, innerW, innerH);

        if (this.videoEl.readyState >= 2 && this.videoEl.videoWidth > 0) {
            const vAspect = this.videoEl.videoWidth / this.videoEl.videoHeight;
            const tAspect = innerW / innerH;
            let drawW = innerW;
            let drawH = innerH;
            let drawX = 0;
            let drawY = 0;

            if (vAspect > tAspect) {
                drawH = innerW / vAspect;
                drawY = (innerH - drawH) / 2;
            } else {
                drawW = innerH * vAspect;
                drawX = (innerW - drawW) / 2;
            }
            ctx.drawImage(this.videoEl, drawX, drawY, drawW, drawH);
        } else {
            // 버퍼링 중 표시
            const dots = '.'.repeat((Math.floor(time / 300) % 3) + 1);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`LOADING VIDEO${dots}`, innerW / 2, innerH / 2);
        }

        this.screenCanvasTex.refresh();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 포트폴리오 목록창 열기 / 닫기 (UI 카메라 전용)
    // ─────────────────────────────────────────────────────────────────────────
    _openPortfolio() {
        this.isPortfolioOpen = true;
        const W = this.scale.width, H = this.scale.height;

        this.pfOverlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.88)
            .setScrollFactor(0).setDepth(1200).setInteractive();

        this.pfImage = this.add.image(W / 2, H / 2, 'portfolio-image')
            .setScrollFactor(0).setDepth(1201);

        const sx = (W * 0.9) / this.pfImage.width;
        const sy = (H * 0.9) / this.pfImage.height;
        this.pfImage.setScale(Math.min(sx, sy, 1));
        this.pfImage.setInteractive({ cursor: 'pointer' });

        this.pfImage.on('pointerup', () => {
            this._closePortfolio();
            this._playVideo();
        });

        this.pfHint = this.add.text(W / 2, H - 18,
            '[ 클릭 ] 영상 재생   |   [ E / ESC ] 닫기', {
                fontSize: '11px', fill: '#888888', fontFamily: 'Courier New'
            }
        ).setOrigin(0.5).setScrollFactor(0).setDepth(1202);

        // UI 카메라에만 렌더링되도록 메인 카메라에서 제외
        this.cameras.main.ignore([this.pfOverlay, this.pfImage, this.pfHint]);
    }

    _closePortfolio() {
        this.isPortfolioOpen = false;
        this.pfOverlay?.destroy(); this.pfOverlay = null;
        this.pfImage?.destroy();   this.pfImage   = null;
        this.pfHint?.destroy();    this.pfHint    = null;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 영상 재생 / 일시정지 / 음소거 / 재시작 / 정지
    // ─────────────────────────────────────────────────────────────────────────
    _playVideo() {
        if (!this.videoEl) return;
        this.isVideoPlaying = true;
        this.isVideoPaused  = false;
        this.isVideoMuted   = false;
        this.videoEl.muted  = false;
        this.videoEl.currentTime = 0;

        this.screenIdleText.setVisible(false);
        this.videoScreenSprite.setVisible(true);
        this.pauseBtn.setText('[Space] 일시정지');
        this.muteBtn.setText('[M] 소리끔');
        this.videoCtrlContainer.setVisible(true);

        const playPromise = this.videoEl.play();
        if (playPromise !== undefined) {
            playPromise.catch(() => {
                // 브라우저 정책상 유음 자동재생이 차단되면 음소거 후 재생
                this.isVideoMuted = true;
                this.videoEl.muted = true;
                this.muteBtn.setText('[M] 소리켬');
                this.videoEl.play().catch((err) => {
                    console.warn('[CinemaScene] 영상 재생 실패:', err);
                });
            });
        }
    }

    _togglePauseVideo() {
        if (!this.videoEl || !this.isVideoPlaying) return;
        this.isVideoPaused = !this.isVideoPaused;
        if (this.isVideoPaused) {
            this.videoEl.pause();
            this.pauseBtn.setText('[Space] 다시재생');
        } else {
            this.videoEl.play().catch(() => {});
            this.pauseBtn.setText('[Space] 일시정지');
        }
    }

    _toggleMuteVideo() {
        if (!this.videoEl || !this.isVideoPlaying) return;
        this.isVideoMuted = !this.isVideoMuted;
        this.videoEl.muted = this.isVideoMuted;
        this.muteBtn.setText(this.isVideoMuted ? '[M] 소리켬' : '[M] 소리끔');
    }

    _restartVideo() {
        if (!this.videoEl || !this.isVideoPlaying) return;
        this.isVideoPaused = false;
        this.videoEl.currentTime = 0;
        this.videoEl.play().catch(() => {});
        this.pauseBtn.setText('[Space] 일시정지');
    }

    _stopVideo() {
        if (!this.videoEl) return;
        this.videoEl.pause();
        this.videoEl.currentTime = 0;
        this.videoScreenSprite.setVisible(false);
        this.isVideoPlaying = false;
        this.isVideoPaused  = false;
        this.videoCtrlContainer.setVisible(false);
        this.screenIdleText.setVisible(true);
    }

    _cleanupVideo() {
        if (this.videoEl) {
            this.videoEl.pause();
            this.videoEl.removeAttribute('src');
            this.videoEl.load();
            this.videoEl = null;
        }
        if (this.textures.exists('cinema-screen-tex')) {
            this.textures.remove('cinema-screen-tex');
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 나가기 → ExteriorScene 복귀 (페이드 전환)
    // ─────────────────────────────────────────────────────────────────────────
    _exitCinema() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this.playerSprite.setVelocityX(0);
        this.playerSprite.play('player-idle', true);

        if (this.isVideoPlaying) {
            this._stopVideo();
        }

        this._setPrompt('');
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.uiCamera.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('ExteriorScene', { spawnGX: 9, spawnGY: 33 });
        });
    }
}
