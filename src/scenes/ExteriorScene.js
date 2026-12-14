import { Player } from '../objects/Player.js';
import { Item } from '../objects/Item.js';
import { HUD } from '../ui/HUD.js';
import { SaveSystem } from '../systems/SaveSystem.js';

// ── 맵 설정 ───────────────────────────────────────────────────────────────
const MAP_SIZE = 40;
const TILE_W = 64;
const TILE_H = 32;
const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;

const ORIGIN_X = 0;
const ORIGIN_Y = -(MAP_SIZE * HALF_H);

// ── 카메라 줌 설정 ────────────────────────────────────────────────────────
const DEFAULT_ZOOM = 1.2;
const MIN_ZOOM     = 0.5;
const MAX_ZOOM     = 2.5;

// ── 아이템 배치 (20개, 래퍼런스 동일) ────────────────────────────────────
const INITIAL_ITEM_POSITIONS = [
    { x: 10, y: 10 }, { x: 12, y: 22 }, { x: 16, y: 14 }, { x: 14, y: 30 },
    { x: 22, y: 8 },  { x: 25, y: 18 }, { x: 28, y: 28 }, { x: 30, y: 12 },
    { x: 18, y: 24 }, { x: 24, y: 32 }, { x: 8, y: 16 },  { x: 32, y: 24 },
    { x: 20, y: 12 }, { x: 12, y: 8 },  { x: 26, y: 34 }, { x: 15, y: 35 },
    { x: 35, y: 18 }, { x: 22, y: 26 }, { x: 7, y: 20 },  { x: 29, y: 7 },
];

// ── 건물 배치 (각 5x5 특수 구역 중앙에 128x128 건물 1채씩 배치) ──────────
const BUILDINGS = [
    { name: 'cinema', gx: 6.5,  gy: 34.5, tex: 'building-cinema' },
    { name: 'shop',   gx: 34.5, gy: 6.5,  tex: 'building-shop'   },
];

const BUILDING_PROXIMITY = 3.8;
const ITEM_COLLECT_DIST  = 0.7;

// 일반 바닥 타일 랜덤 풀 (01 기본 타일 비중을 높여 자연스러운 바닥 패턴 구성)
const FLOOR_TILE_POOL = ['map-tile-01', 'map-tile-01', 'map-tile-02', 'map-tile-03'];

function gridToIso(gx, gy) {
    return {
        x: ORIGIN_X + (gx - gy) * HALF_W,
        y: ORIGIN_Y + (gx + gy) * HALF_H,
    };
}

function isSpecialZone(gx, gy) {
    const inCinema = Math.abs(gx - 6) <= 2 && Math.abs(gy - 34) <= 2;
    const inShop   = Math.abs(gx - 34) <= 2 && Math.abs(gy - 6) <= 2;
    return inCinema || inShop;
}

export class ExteriorScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ExteriorScene' });
        this.itemCount        = 0;
        this.items            = [];
        this.isNearBuilding   = false;
        this.nearBuildingType = null;
        this.isTransitioning  = false;
    }

    // data: { spawnGX, spawnGY } — CinemaScene 등에서 복귀 시 전달
    create(data) {
        this.isTransitioning  = false;
        this.isNearBuilding   = false;
        this.nearBuildingType = null;
        this.zoomLevel        = DEFAULT_ZOOM;

        this.cameras.main.setBackgroundColor('#111111');
        this.cameras.main.setZoom(this.zoomLevel);

        // ── 타일 맵 렌더링 (depth 0.000 ~ 0.078: 항상 바닥 최하위) ────
        this.wallBodies = [];

        for (let gy = 0; gy < MAP_SIZE; gy++) {
            for (let gx = 0; gx < MAP_SIZE; gx++) {
                const { x: isoX, y: isoY } = gridToIso(gx, gy);
                const isBorder  = gx === 0 || gx === MAP_SIZE - 1 || gy === 0 || gy === MAP_SIZE - 1;
                const isSpecial = isSpecialZone(gx, gy);

                const tileKey = (isBorder || isSpecial)
                    ? 'map-tile-01'
                    : Phaser.Utils.Array.GetRandom(FLOOR_TILE_POOL);

                const tile = this.add.image(isoX, isoY, tileKey);
                tile.setDepth((gx + gy) * 0.001);

                if (isBorder) {
                    tile.setTint(0x333333);
                    this._addWall(isoX, isoY);
                } else if (isSpecial) {
                    tile.setTint((gx + gy) % 2 === 0 ? 0x777777 : 0x444444);
                    this._addWall(isoX, isoY);
                }
            }
        }

        // ── 건물 오브젝트 (128x128 픽셀아트 스프라이트) ───────────────
        for (const b of BUILDINGS) {
            const { x: bx, y: by } = gridToIso(b.gx, b.gy);
            const building = this.add.image(bx, by, b.tex);
            building.setOrigin(0.5, 1);
            building.setDepth(20 + (by + 800) * 0.001);
        }

        // ── 아이템 배치 (아직 수집하지 않은 아이템만 스폰) ────────────
        this.items = [];
        INITIAL_ITEM_POSITIONS.forEach((pos, idx) => {
            const itemKey = `item_${idx}`;
            if (!SaveSystem.isItemCollected(itemKey)) {
                this._spawnItem(pos.x, pos.y, itemKey);
            }
        });

        // ── 플레이어 (depth 100+: 타일/아이템/건물보다 항상 가장 앞에 표시) ─
        const spawnGX = (data && data.spawnGX !== undefined) ? data.spawnGX : 20;
        const spawnGY = (data && data.spawnGY !== undefined) ? data.spawnGY : 20;
        const { x: startX, y: startY } = gridToIso(spawnGX, spawnGY);
        this.player = new Player(this, startX, startY, 'player-idle');
        this.physics.add.collider(this.player, this.wallBodies);

        // ── 메인 카메라: 캐릭터 중심 추적 ────────────────────────────
        this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

        // ── HUD 생성 + 전용 UI 카메라 분리 (줌 시 HUD 크기 고정) ──────
        const worldObjects = [...this.children.list];
        this.hud = new HUD(this);
        const hudObjects = this.children.list.slice(worldObjects.length);

        this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
        this.cameras.main.ignore(hudObjects);
        this.uiCamera.ignore(worldObjects);

        this.cameras.main.fadeIn(500, 0, 0, 0);
        this.uiCamera.fadeIn(500, 0, 0, 0);

        // ── 마우스 휠 / 키보드(+,-,0) 카메라 줌 조작 ─────────────────
        this.input.on('wheel', (_pointer, _gameObjects, _deltaX, deltaY) => {
            if (this.isTransitioning) return;
            const factor = deltaY < 0 ? 1.1 : 1 / 1.1;
            this._setZoom(this.zoomLevel * factor);
        });

        this.input.keyboard.on('keydown', (event) => {
            if (this.isTransitioning) return;
            if (event.key === '+' || event.key === '=') {
                this._setZoom(this.zoomLevel * 1.12);
            } else if (event.key === '-' || event.key === '_') {
                this._setZoom(this.zoomLevel / 1.12);
            } else if (event.key === '0') {
                this._setZoom(DEFAULT_ZOOM);
            }
        });

        // ── E 키: 건물 입장 (동일한 페이드 전환 애니메이션) ─────────
        this.input.keyboard.on('keydown-E', () => {
            if (!this.isNearBuilding || this.isTransitioning) return;
            this.isTransitioning = true;
            this.player.body.setVelocity(0);
            this.player.sprite.play('player-idle', true);
            this.hud.showEnterPrompt(false);

            this.cameras.main.fadeOut(500, 0, 0, 0);
            this.uiCamera.fadeOut(500, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                if (this.nearBuildingType === 'cinema') {
                    this.scene.start('CinemaScene');
                } else if (this.nearBuildingType === 'shop') {
                    this.scene.start('ShopScene');
                }
            });
        });

        // ── localStorage 복구 (SaveSystem 연동) ──────────────────────
        const save = SaveSystem.load();
        this.itemCount = save.itemCount;
        const bagTotal = Object.values(save.inventory).reduce((sum, q) => sum + q, 0);
        this.hud.setItemCount(this.itemCount);
        this.hud.setBagCount(bagTotal);
        this.hud.setZoom(this.zoomLevel);
    }

    _setZoom(targetZoom) {
        this.zoomLevel = Phaser.Math.Clamp(Number(targetZoom.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
        this.tweens.killTweensOf(this.cameras.main);
        this.tweens.add({
            targets: this.cameras.main,
            zoom: this.zoomLevel,
            duration: 120,
            ease: 'Cubic.easeOut',
        });
        this.hud.setZoom(this.zoomLevel);
    }

    _spawnItem(gx, gy, itemKey) {
        const { x: isoX, y: isoY } = gridToIso(gx, gy);
        const item = new Item(this, isoX, isoY, gx, gy);
        item.itemKey = itemKey;
        this.items.push(item);
    }

    _addWall(isoX, isoY) {
        const wall = this.add.rectangle(isoX, isoY, 32, 16, 0x000000, 0);
        this.physics.add.existing(wall, true);
        this.wallBodies.push(wall);
    }

    _playerGridPos() {
        const px = this.player.x;
        const py = this.player.y;
        const gx = ((px - ORIGIN_X) / HALF_W + (py - ORIGIN_Y) / HALF_H) / 2;
        const gy = ((py - ORIGIN_Y) / HALF_H - (px - ORIGIN_X) / HALF_W) / 2;
        return { gx, gy };
    }

    update(time) {
        if (!this.player || this.isTransitioning) return;
        this.player.update();

        for (const item of this.items) item.update(time);

        // ── 아이템 수집 판정 ─────────────────────────────────────────
        const { gx: pgx, gy: pgy } = this._playerGridPos();
        const collected = [];
        const remaining = [];

        for (const item of this.items) {
            const dist = Math.hypot(pgx - item.gridX, pgy - item.gridY);
            if (dist < ITEM_COLLECT_DIST) collected.push(item);
            else remaining.push(item);
        }

        if (collected.length > 0) {
            for (const item of collected) {
                SaveSystem.markItemCollected(item.itemKey);
                item.destroy();
            }
            this.items = remaining;
            this.itemCount = SaveSystem.addItemCount(collected.length);
            this.hud.setItemCount(this.itemCount);
        }

        // ── 건물 근접 감지 ───────────────────────────────────────────
        let nearBuilding = false;
        let nearType     = null;

        for (const b of BUILDINGS) {
            const dist = Math.hypot(pgx - b.gx, pgy - b.gy);
            if (dist <= BUILDING_PROXIMITY) {
                nearBuilding = true;
                nearType     = b.name;
                break;
            }
        }

        if (nearBuilding !== this.isNearBuilding || nearType !== this.nearBuildingType) {
            this.isNearBuilding   = nearBuilding;
            this.nearBuildingType = nearType;
            const promptLabel = nearType === 'cinema'
                ? '[E] 시네마 입장'
                : nearType === 'shop'
                    ? '[E] 상점 입장'
                    : '[E] 입장';
            this.hud.showEnterPrompt(nearBuilding, promptLabel);
        }
    }
}
