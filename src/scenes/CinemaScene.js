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
        this.isVideoPlaying  = false;
        this.isTransitioning = false;

        // NPC / 출구 X 좌표 (래퍼런스 동일)
        this.NPC_X  = 1080;
        this.EXIT_X = 70;

        // ───────────────── 그리기 순서 ─────────────────
        this._drawBackground(); // 1. 배경 (나중에 이미지로 대체)
        this._setupScreen();    // 2. 시네마 스크린 + 영상
        this._setupNPC();       // 3. NPC
        this._setupPlayer();    // 4. 플레이어 (카메라 follow 전에 필요)
        this._setupHUD();       // 5. HUD (카메라 고정 UI)
        this._setupKeys();      // 6. 키 입력

        // 카메라가 플레이어를 좌우로 따라다님 (부드럽게)
        this.cameras.main.startFollow(this.playerSprite, false, 0.08, 0.08);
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
        // 문 테두리 텍스트
        this.add.text(70, this.FLOOR_Y - 110, 'EXIT', {
            fontSize: '9px', fill: '#555555', fontFamily: 'Courier New'
        }).setOrigin(0.5);

        g.setScrollFactor(1);
        g.setDepth(0);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 스크린 + 영상 오브젝트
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
            'CINEMA THEATER\n\n[ NPC에게 E키로 상호작용 ]', {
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
        } catch (e) {
            console.warn('[CinemaScene] 영상 로드 실패:', e);
            this.cinemaVideo = null;
        }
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
        this.playerSprite = this.physics.add.sprite(150, this.FLOOR_Y, 'player-placeholder');
        this.playerSprite.setOrigin(0.5, 1);
        this.playerSprite.body.setAllowGravity(false);
        this.playerSprite.setCollideWorldBounds(true);
        this.playerSprite.setDepth(10);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HUD (카메라 고정 UI 요소들)
    // ─────────────────────────────────────────────────────────────────────────
    _setupHUD() {
        const W = this.scale.width;
        const H = this.scale.height;
        const D = 110; // setDepth 기준

        // 씬 이름 (좌상단)
        const topBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, 10);
        topBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
              .fillRect(0, 0, 190, 45).strokeRect(0, 0, 190, 45);
        this.add.text(14, 14, ['시네마 내부 맵', '(2D 횡스크롤)'], {
            fontSize: '10px', fill: '#ffffff', fontFamily: 'Courier New', lineSpacing: 4
        }).setScrollFactor(0).setDepth(D + 1);

        // 조작 가이드 (좌하단)
        const guideBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(10, H - 65);
        guideBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                .fillRect(0, 0, 165, 55).strokeRect(0, 0, 165, 55);
        this.add.text(14, H - 61, ['A / D : 이동', 'E     : 상호작용 / 나가기'], {
            fontSize: '10px', fill: '#aaaaaa', fontFamily: 'Courier New', lineSpacing: 6
        }).setScrollFactor(0).setDepth(D + 1);

        // [E] 프롬프트 (하단 중앙)
        this.eBox = this.add.graphics().setScrollFactor(0).setDepth(D).setPosition(W / 2, H - 50);
        this.eBox.lineStyle(2, 0xffffff, 1).fillStyle(0x000000, 1)
                 .fillRect(-75, -20, 150, 36).strokeRect(-75, -20, 150, 36);
        this.eBox.setAlpha(0);

        this.eText = this.add.text(W / 2, H - 50, '', {
            fontSize: '13px', fill: '#ffffff', fontFamily: 'Courier New', fontStyle: 'bold'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 1).setAlpha(0);
    }

    _setPrompt(text) {
        const visible = text.length > 0;
        this.eText.setText(text);
        this.eBox.setAlpha(visible ? 1 : 0);
        this.eText.setAlpha(visible ? 1 : 0);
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
            if (this.isPortfolioOpen) { this._closePortfolio(); return; }
            if (this.isNearNPC)   this._openPortfolio();
            else if (this.isNearExit) this._exitCinema();
        });

        this.input.keyboard.on('keydown-ESC', () => {
            if (this.isPortfolioOpen) this._closePortfolio();
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 메인 게임 루프
    // ─────────────────────────────────────────────────────────────────────────
    update() {
        if (this.isTransitioning) {
            this.playerSprite.setVelocityX(0);
            return;
        }
        // 포트폴리오 창 열려 있을 때 이동 불가
        if (this.isPortfolioOpen) {
            this.playerSprite.setVelocityX(0);
            return;
        }

        // 좌우 이동
        if (this.moveKeys.left.isDown)        this.playerSprite.setVelocityX(-180);
        else if (this.moveKeys.right.isDown)  this.playerSprite.setVelocityX(180);
        else                                   this.playerSprite.setVelocityX(0);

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

        // 반투명 오버레이
        this.pfOverlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.88)
            .setScrollFactor(0).setDepth(200).setInteractive();

        // PortfolImage.png 표시
        this.pfImage = this.add.image(W / 2, H / 2, 'portfolio-image')
            .setScrollFactor(0).setDepth(201);

        // 화면에 맞게 스케일 조정 (최대 화면의 90% 크기)
        const sx = (W * 0.9) / this.pfImage.width;
        const sy = (H * 0.9) / this.pfImage.height;
        this.pfImage.setScale(Math.min(sx, sy, 1));
        this.pfImage.setInteractive({ cursor: 'pointer' });

        // 클릭 → 영상 재생 후 창 닫기
        this.pfImage.on('pointerup', () => {
            this._closePortfolio();
            this._playVideo();
        });

        // 하단 힌트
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
    // 영상 재생
    // ─────────────────────────────────────────────────────────────────────────
    _playVideo() {
        if (!this.cinemaVideo) {
            console.warn('[CinemaScene] 영상 오브젝트 없음');
            return;
        }
        this.isVideoPlaying = true;
        this.screenIdleText.setVisible(false);
        this.cinemaVideo.setVisible(true);
        this.cinemaVideo.play(true); // true = 반복 재생
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 시네마 나가기 → ExteriorScene 복귀 (페이드 전환)
    // ─────────────────────────────────────────────────────────────────────────
    _exitCinema() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        // 영상 정지
        if (this.cinemaVideo && this.isVideoPlaying) {
            this.cinemaVideo.stop();
        }

        this._setPrompt('');
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            // 시네마 출구 근처에 스폰 (그리드 9, 33 — 래퍼런스 동일)
            this.scene.start('ExteriorScene', { spawnGX: 9, spawnGY: 33 });
        });
    }
}
