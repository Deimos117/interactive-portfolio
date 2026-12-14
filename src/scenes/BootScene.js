export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        console.log('BootScene: preloading assets...');

        // ── 이미지 에셋 ──────────────────────────────────────────────
        this.load.image('menuwall', 'assets/images/menuwall.png');
        this.load.image('portfolio-image', 'assets/images/PortfolImage.png');

        // ── 바닥 타일 & 건물 에셋 ────────────────────────────────────
        this.load.image('map-tile-01', 'assets/sprites/Map/Map_tile_01.png');
        this.load.image('map-tile-02', 'assets/sprites/Map/Map_tile_02.png');
        this.load.image('map-tile-03', 'assets/sprites/Map/Map_tile_03.png');
        this.load.image('building-cinema', 'assets/sprites/Map/Map_building_Cinema.png');
        this.load.image('building-shop', 'assets/sprites/Map/Map_building_Shop.png');

        // ── 수집 아이템 에셋 (24x24) ─────────────────────────────────
        this.load.image('item-burger', 'assets/sprites/Items/Item_burger.png');

        // ── 플레이어 스프라이트 시트 (288x32 = 32x32 x 9프레임) ──────
        this.load.spritesheet('player-idle', 'assets/sprites/Player/Player_Idle.png', {
            frameWidth: 32,
            frameHeight: 32,
        });
        this.load.spritesheet('player-walk', 'assets/sprites/Player/Player_walk.png', {
            frameWidth: 32,
            frameHeight: 32,
        });

        // ── 시네마 NPC 스프라이트 시트 (640x32 = 32x32 x 20프레임) ──
        this.load.spritesheet('npc-cinema', 'assets/sprites/NPC/NPC_Cinema.png', {
            frameWidth: 32,
            frameHeight: 32,
        });

        // ---------------------------------------------------------
        // 상점 UI 중앙용 임의 도형 모델 생성 (112x112 흑백 기하학 모델)
        // [조건 반영] 추후 PNG 파일 추가 시 아래 그래픽 코드를 삭제하고 다음 한 줄로 대체하면
        // ShopScene 의 모든 위치 이동/애니메이션이 PNG에 그대로 적용됩니다:
        // this.load.image('shop-center-placeholder', 'assets/sprites/shop_model.png');
        // ---------------------------------------------------------
        const shopModelG = this.add.graphics();
        shopModelG.fillStyle(0xffffff, 1);
        shopModelG.lineStyle(2, 0x000000, 1);
        shopModelG.beginPath();
        shopModelG.moveTo(56, 6);
        shopModelG.lineTo(104, 38);
        shopModelG.lineTo(88, 102);
        shopModelG.lineTo(24, 102);
        shopModelG.lineTo(8, 38);
        shopModelG.closePath();
        shopModelG.fillPath();
        shopModelG.strokePath();

        shopModelG.fillStyle(0x111111, 1);
        shopModelG.beginPath();
        shopModelG.moveTo(56, 22);
        shopModelG.lineTo(86, 54);
        shopModelG.lineTo(56, 86);
        shopModelG.lineTo(26, 54);
        shopModelG.closePath();
        shopModelG.fillPath();

        shopModelG.fillStyle(0xffffff, 1);
        shopModelG.fillRect(42, 46, 8, 14);
        shopModelG.fillRect(62, 46, 8, 14);
        shopModelG.fillRect(48, 68, 16, 4);

        shopModelG.generateTexture('shop-center-placeholder', 112, 112);
        shopModelG.destroy();
    }

    create() {
        // ── 전역 스프라이트 애니메이션 등록 ────────────────────────────
        if (!this.anims.exists('player-idle')) {
            this.anims.create({
                key: 'player-idle',
                frames: this.anims.generateFrameNumbers('player-idle', { start: 0, end: 8 }),
                frameRate: 8,
                repeat: -1,
            });
        }

        if (!this.anims.exists('player-walk')) {
            this.anims.create({
                key: 'player-walk',
                frames: this.anims.generateFrameNumbers('player-walk', { start: 0, end: 8 }),
                frameRate: 12,
                repeat: -1,
            });
        }

        if (!this.anims.exists('npc-cinema-idle')) {
            this.anims.create({
                key: 'npc-cinema-idle',
                frames: this.anims.generateFrameNumbers('npc-cinema', { start: 0, end: 19 }),
                frameRate: 8,
                repeat: -1,
            });
        }

        console.log('BootScene: starting TitleScene');
        this.scene.start('TitleScene');
    }
}
