import { MEDIA_WORKS } from '../data/mediaData.js';

export class CinemaScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CinemaScene' });
    }

    preload() {
        // 영상은 시네마 씬에 진입할 때만 로드 (성능 최적화)
        if (!this.cache.video.exists('cinema-video')) {
            this.load.video('cinema-video', 'assets/video/LAI.mp4');
        }
    }

    create() {
        // 씬 월드 크기 설정
        this.WORLD_WIDTH  = 1200;
        this.WORLD_HEIGHT = 600;
        this.FLOOR_Y      = 432; // 화면 높이의 72%

        // 카메라 범위 설정 + 페이드 인
        this.cameras.main.setBounds(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);
        this.cameras.main.fadeIn(500, 0, 0, 0);

        // 상태 변수
        this.isNearNPC       = false;
        this.isNearExit      = false;
        this.isPortfolioOpen = false;
        this.isDetailOpen    = false;
        this.isVideoPlaying  = false;
        this.isVideoPaused   = false;
        this.isTransitioning = false;

        // 현재 선택된 작품 정보 (기본 첫 작품)
        this.currentWork = MEDIA_WORKS[0];

        // NPC / 출구 X 좌표 (래퍼런스 동일)
        this.NPC_X  = 1080;
        this.EXIT_X = 70;

        // ───────────────── 그리기 순서 ─────────────────
        this._drawBackground(); // 1. 배경 (나중에 이미지로 대체)
        this._setupScreen();    // 2. 시네마 스크린 + 영상 + 컨트롤바
        this._setupNPC();       // 3. NPC
        this._setupPlayer();    // 4. 플레이어 (카메라 follow 전에 필요)
        this._setupHUD();       // 5. HUD + 하단 상세 설명 레이어 버튼
        this._setupDetailSheet(); // 6. 슬라이드업 상세 설명 오버레이
        this._setupKeys();      // 7. 키 입력

        // 카메라가 플레이어를 좌우로 따라다님 (부드럽게)
        this.cameras.main.startFollow(this.playerSprite, false, 0.08, 0.08);

        // 씬 종료 시 영상 리소스 안전 정리
        this.events.once('shutdown', () => {
            if (this.cinemaVideo) {
                this.cinemaVideo.stop();
            }
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 배경 그리기 (임시 그래픽)
    // ─────────────────────────────────────────────────────────────────────────
    // ⚠️ TODO: 나중에 이미지로 대체합니다.
    // 아래 _drawBackground() 메서드 전체를 삭제하고 다음 코드로 교체하세요:
    //
    //   this.add.image(0, 0, 'cinema-interior').setOrigin(0).setScrollFactor(1);
    //
    // 단, NPC / 스크린 / 출구 오브젝트 위치 좌표는 그대로 유지하면 됩니다.
    // ─────────────────────────────────────────────────────────────────────────
    _drawBackground() {
        const g = this.add.graphics();

        // 전체 배경 (검정)
        g.fillStyle(0x000000, 1);
        g.fillRect(0, 0, this.WORLD_WIDTH, this.WORLD_HEIGHT);

        // 천장 구조물 라인
        g.lineStyle(2, 0x333333, 1);
        g.strokePoints([{ x: 0, y: 60 }, { x: this.WORLD_WIDTH, y: 60 }], false);

        // 천장 조명 (케이블 + 사각형 등)
        g.lineStyle(1, 0x222222, 1);
        for (let lx = 120; lx < this.WORLD_WIDTH; lx += 160) {
            g.strokePoints([{ x: lx, y: 60 }, { x: lx, y: 90 }], false);
            g.fillStyle(0xffffff, 1);
            g.fillRect(lx - 4, 90, 8, 4);
        }

        // 프로젝터 빛줄기 (반투명 삼각형)
        g.fillStyle(0xffffff, 0.05);
        g.fillTriangle(100, 50, 340, 100, 860, 100);

        // 바닥 (짙은 회색)
        g.fillStyle(0x1a1a1a, 1);
        g.fillRect(0, this.FLOOR_Y, this.WORLD_WIDTH, this.WORLD_HEIGHT - this.FLOOR_Y);
        g.lineStyle(1, 0x333333, 1);
        g.strokePoints([{ x: 0, y: this.FLOOR_Y }, { x: this.WORLD_WIDTH, y: this.FLOOR_Y }], false);

        // 출구 도어 (좌측 벽에 그린 문 모양)
        g.fillStyle(0x222222, 1);
        g.fillRect(40, this.FLOOR_Y - 100, 60, 100);
        g.lineStyle(2, 0x555555, 1);
        g.strokeRect(40, this.FLOOR_Y - 100, 60, 100);
        this.add.text(70, this.FLOOR_Y - 110, 'EXIT', {
            fontSize: '9px', fill: '#555555', fontFamily: 'Courier New'
        }).setOrigin(0.5);

        g.setScrollFactor(1);
        g.setDepth(0);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 스크린 + 영상 오브젝트 + 하단 컨트롤 바
    // ─────────────────────────────────────────────────────────────────────────
    _setupScreen() {
        const SX = 280, SY = 80, SW = 560, SH = 220;
        this.screenRect = { x: SX, y: SY, w: SW, h: SH };

        // 스크린 테두리 그래픽
        const sg = this.add.graphics();
        sg.fillStyle(0x111111, 1);
        sg.fillRect(SX, SY, SW, SH);
        sg.lineStyle(2, 0xffffff, 1);
        sg.strokeRect(SX, SY, SW, SH);
        sg.lineStyle(1, 0x444444, 1);
        sg.strokeRect(SX + 6, SY + 6, SW - 12, SH - 12);
        sg.setDepth(1);

        // 대기 텍스트 (영상 미재생 시)
        this.screenIdleText = this.add.text(SX + SW / 2, SY + SH / 2,
            'CINEMA THEATER\n\n[ 우측 NPC에게 E키로 작품 선택 ]', {
                fontSize: '13px', fill: '#666666', fontFamily: 'Courier New',
                align: 'center', lineSpacing: 6
            }
        ).setOrigin(0.5).setDepth(2);

        // Phaser Video 게임 오브젝트
        try {
            this.cinemaVideo = this.add.video(SX + SW / 2, SY + SH / 2, 'cinema-video');
            this.cinemaVideo.setDisplaySize(SW - 12, SH - 12);
            this.cinemaVideo.setVisible(false);
            this.cinemaVideo.setDepth(2);
            this.cinemaVideo.setInteractive({ cursor: 'pointer' });
            this.cinemaVideo.on('pointerup', () => {
                if (this.isVideoPlaying && !this.isPortfolioOpen && !this.isDetailOpen) {
                    this._togglePauseVideo();
                }
            });
        } catch (e) {
            console.warn('[CinemaScene] 영상 로드 실패:', e);
            this.cinemaVideo = null;
        }

        // 스크린 아래 미니 제어 바 (재생 중일 때만 표시)
        const ctrlY = SY + SH + 16;
        this.videoCtrlContainer = this.add.container(SX + SW / 2, ctrlY).setDepth(4).setVisible(false);

        const ctrlBg = this.add.graphics();
        ctrlBg.fillStyle(0x000000, 0.9).lineStyle(1, 0x666666, 1);
        ctrlBg.fillRect(-195, -12, 390, 24).strokeRect(-195, -12, 390, 24);

        this.pauseBtn = this.add.text(-120, 0, '[Space] 일시정지', {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        this.pauseBtn.on('pointerup', () => this._togglePauseVideo());

        const restartBtn = this.add.text(20, 0, '[R] 처음부터', {
            fontSize: '10px', fill: '#cccccc', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        restartBtn.on('pointerup', () => this._restartVideo());

        const stopBtn = this.add.text(135, 0, '[X] 상영 종료', {
            fontSize: '10px', fill: '#cccccc', fontFamily: 'Courier New'
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });
        stopBtn.on('pointerup', () => this._stopVideo());

        this.videoCtrlContainer.add([ctrlBg, this.pauseBtn, restartBtn, stopBtn]);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // NPC (우측, 흰 원 - 래퍼런스 디자인)
    // ─────────────────────────────────────────────────────────────────────────
    _setupNPC() {
        const ng = this.add.graphics();
        ng.fillStyle(0xffffff, 1);
        ng.lineStyle(1, 0x000000, 1);
        ng.fillCircle(0, 0, 8);
        ng.strokeCircle(0, 0, 8);
        ng.setPosition(this.NPC_X, this.FLOOR_Y - 8).setDepth(5);

        this.add.text(this.NPC_X, this.FLOOR_Y - 28, 'NPC', {
            fontSize: '10px', fill: '#888888', fontFamily: 'Courier New'
        }).setOrigin(0.5).setDepth(5);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2D 플레이어 (좌우 이동만)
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
    // HUD + 하단 상세 설명 레이어 버튼
    // ─────────────────────────────────────────────────────────────────────────
    _setupHUD() {
        const W = this.scale.width;
        const H = this.scale.height;
        const D = 110;

        // 씬 이름 (좌상단)
        const topBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, 10);
        topBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
              .fillRect(0, 0, 190, 45).strokeRect(0, 0, 190, 45);
        this.add.text(14, 14, ['시네마 내부 맵', '(2D 횡스크롤)'], {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New', lineSpacing: 4
        }).setScrollFactor(0).setDepth(D + 1);

        // 조작 가이드 (좌하단)
        const guideBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, H - 72);
        guideBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                .fillRect(0, 0, 195, 62).strokeRect(0, 0, 195, 62);
        this.add.text(14, H - 68, ['A / D : 이동', 'E     : 상호작용 / 나가기', 'I     : 작품 상세 설명'], {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New', lineSpacing: 5
        }).setScrollFactor(0).setDepth(D + 1);

        // [E] 프롬프트 (하단 중앙)
        this.eBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(W / 2, H - 50);
        this.eBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                 .fillRect(-85, -20, 170, 36).strokeRect(-85, -20, 170, 36);
        this.eBox.setAlpha(0);

        this.eText = this.add.text(W / 2, H - 50, '', {
            fontSize: '13px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 1).setAlpha(0);

        // ── 하단 레이어 버튼 (우측 하단: 상세 설명 슬라이드업 토글) ────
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
    // 하단 슬라이드업 상세 설명 오버레이 (GDD 4.2)
    // ─────────────────────────────────────────────────────────────────────────
    _setupDetailSheet() {
        const W = this.scale.width;
        const H = this.scale.height;
        const SHEET_H = 270;

        this.detailBackdrop = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55)
            .setScrollFactor(0).setDepth(180).setVisible(false).setInteractive();
        this.detailBackdrop.on('pointerup', () => this._closeDetailSheet());

        // 초기 위치는 화면 아래(H)에 숨겨둠
        this.detailSheet = this.add.container(0, H).setScrollFactor(0).setDepth(185);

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
    update() {
        if (this.isTransitioning || this.isPortfolioOpen || this.isDetailOpen) {
            this.playerSprite.setVelocityX(0);
            this.playerSprite.play('player-idle', true);
            return;
        }

        // 좌우 이동 + 스프라이트 좌우 대칭 & Idle/Walk 애니메이션
        // (원본 스프라이트가 왼쪽을 바라보므로 왼쪽=flipX false, 오른쪽=flipX true)
        if (this.moveKeys.left.isDown) {
            this.playerSprite.setVelocityX(-180);
            this.playerSprite.setFlipX(false);
            this.playerSprite.play('player-walk', true);
        } else if (this.moveKeys.right.isDown) {
            this.playerSprite.setVelocityX(180);
            this.playerSprite.setFlipX(true);
            this.playerSprite.play('player-walk', true);
        } else {
            this.playerSprite.setVelocityX(0);
            this.playerSprite.play('player-idle', true);
        }

        // ── 근접 감지 ──────────────────────────────────────────────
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

    // ─────────────────────────────────────────────────────────────────────────
    // 포트폴리오 목록창 열기 / 닫기
    // ─────────────────────────────────────────────────────────────────────────
    _openPortfolio() {
        this.isPortfolioOpen = true;
        const W = this.scale.width, H = this.scale.height;

        this.pfOverlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.88)
            .setScrollFactor(0).setDepth(200).setInteractive();

        this.pfImage = this.add.image(W / 2, H / 2, 'portfolio-image')
            .setScrollFactor(0).setDepth(201);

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
        ).setOrigin(0.5).setScrollFactor(0).setDepth(202);
    }

    _closePortfolio() {
        this.isPortfolioOpen = false;
        this.pfOverlay?.destroy(); this.pfOverlay = null;
        this.pfImage?.destroy();   this.pfImage   = null;
        this.pfHint?.destroy();    this.pfHint    = null;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 영상 재생 / 일시정지 / 재시작 / 정지
    // ─────────────────────────────────────────────────────────────────────────
    _playVideo() {
        if (!this.cinemaVideo) {
            console.warn('[CinemaScene] 영상 오브젝트 없음');
            return;
        }
        this.isVideoPlaying = true;
        this.isVideoPaused  = false;
        this.screenIdleText.setVisible(false);
        this.cinemaVideo.setVisible(true);
        this.cinemaVideo.play(true);
        this.pauseBtn.setText('[Space] 일시정지');
        this.videoCtrlContainer.setVisible(true);
    }

    _togglePauseVideo() {
        if (!this.cinemaVideo || !this.isVideoPlaying) return;
        this.isVideoPaused = !this.isVideoPaused;
        this.cinemaVideo.setPaused(this.isVideoPaused);
        this.pauseBtn.setText(this.isVideoPaused ? '[Space] 다시재생' : '[Space] 일시정지');
    }

    _restartVideo() {
        if (!this.cinemaVideo || !this.isVideoPlaying) return;
        this.isVideoPaused = false;
        this.cinemaVideo.stop();
        this.cinemaVideo.play(true);
        this.pauseBtn.setText('[Space] 일시정지');
    }

    _stopVideo() {
        if (!this.cinemaVideo) return;
        this.cinemaVideo.stop();
        this.cinemaVideo.setVisible(false);
        this.isVideoPlaying = false;
        this.isVideoPaused  = false;
        this.videoCtrlContainer.setVisible(false);
        this.screenIdleText.setVisible(true);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 나가기 → ExteriorScene 복귀 (페이드 전환)
    // ─────────────────────────────────────────────────────────────────────────
    _exitCinema() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this.playerSprite.setVelocityX(0);

        if (this.cinemaVideo && this.isVideoPlaying) {
            this._stopVideo();
        }

        this._setPrompt('');
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('ExteriorScene', { spawnGX: 9, spawnGY: 33 });
        });
    }
}
