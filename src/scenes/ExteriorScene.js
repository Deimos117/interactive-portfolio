import { Player } from '../objects/Player.js';
import { Item } from '../objects/Item.js';
import { HUD } from '../ui/HUD.js';

// ── 맵 설정 ───────────────────────────────────────────────────────────────
const MAP_SIZE = 40;
const TILE_W = 64;
const TILE_H = 32;
const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;

// 맵 렌더링 기준 오프셋 (화면 중앙 기준)
const ORIGIN_X = 0;
const ORIGIN_Y = -(MAP_SIZE * HALF_H);

// ── 아이템 배치 (래퍼런스 로직 그대로 반영: 20개 위치) ──────────────────
const INITIAL_ITEM_POSITIONS = [
    { x: 10, y: 10 }, { x: 12, y: 22 }, { x: 16, y: 14 }, { x: 14, y: 30 },
    { x: 22, y: 8 },  { x: 25, y: 18 }, { x: 28, y: 28 }, { x: 30, y: 12 },
    { x: 18, y: 24 }, { x: 24, y: 32 }, { x: 8, y: 16 },  { x: 32, y: 24 },
    { x: 20, y: 12 }, { x: 12, y: 8 },  { x: 26, y: 34 }, { x: 15, y: 35 },
    { x: 35, y: 18 }, { x: 22, y: 26 }, { x: 7, y: 20 },  { x: 29, y: 7 },
];

// ── 건물 배치 (래퍼런스 로직 반영: 시네마 / 상점 위치) ──────────────────
const BUILDINGS = [
    { name: 'cinema', gx: 6,  gy: 34 },
    { name: 'cinema', gx: 8,  gy: 36 },
    { name: 'shop',   gx: 34, gy: 6  },
    { name: 'shop',   gx: 36, gy: 8  },
];

// 건물 근접 감지 거리 (그리드 단위, 래퍼런스와 동일)
const BUILDING_PROXIMITY = 3.6;
// 아이템 수집 판정 거리 (그리드 단위, 래퍼런스와 동일)
const ITEM_COLLECT_DIST = 0.7;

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
        this.itemCount = 0;
        this.items = [];
        this.isNearBuilding = false;
        this.nearBuildingType = null;
    }

    create() {
        this.cameras.main.setBackgroundColor('#111111');

        // ── 타일 맵 렌더링 ───────────────────────────────────────────
        this.wallBodies = [];

        for (let gy = 0; gy < MAP_SIZE; gy++) {
            for (let gx = 0; gx < MAP_SIZE; gx++) {
                const { x: isoX, y: isoY } = gridToIso(gx, gy);
                const tile = this.add.image(isoX, isoY, 'iso-tile');
                tile.setDepth(isoY);

                const isBorder  = gx === 0 || gx === MAP_SIZE - 1 || gy === 0 || gy === MAP_SIZE - 1;
                const isSpecial = isSpecialZone(gx, gy);

                if (isBorder) {
                    tile.setTint(0x333333);
                    this._addWall(isoX, isoY);
                } else if (isSpecial) {
                    // 체크 패턴처럼 보이도록 번갈아 색상 적용
                    tile.setTint((gx + gy) % 2 === 0 ? 0x777777 : 0x444444);
                    this._addWall(isoX, isoY);
                }
            }
        }

        // ── 건물 오브젝트 (삼각형 모델, 래퍼런스 디자인 반영) ────────
        for (const b of BUILDINGS) {
            const { x: bx, y: by } = gridToIso(b.gx, b.gy);
            const g = this.add.graphics();
            // 그림자 다이아몬드
            g.fillStyle(0x111111, 1);
            g.beginPath();
            g.moveTo(0, -4); g.lineTo(10, 0); g.lineTo(0, 4); g.lineTo(-10, 0);
            g.closePath(); g.fillPath();
            // 삼각형 모델 본체 (흰색)
            g.fillStyle(0xffffff, 1);
            g.lineStyle(1, 0x000000, 1);
            g.beginPath();
            g.moveTo(0, -28); g.lineTo(HALF_W, 0); g.lineTo(-HALF_W, 0);
            g.closePath(); g.fillPath(); g.strokePath();
            g.setPosition(bx, by);
            g.setDepth(by + 1);
        }

        // ── 아이템 배치 ───────────────────────────────────────────────
        this.items = [];
        for (const pos of INITIAL_ITEM_POSITIONS) {
            this._spawnItem(pos.x, pos.y);
        }

        // ── 플레이어 (맵 중앙 20,20) ─────────────────────────────────
        const { x: startX, y: startY } = gridToIso(20, 20);
        this.player = new Player(this, startX, startY, 'player-placeholder');
        this.physics.add.collider(this.player, this.wallBodies);

        // ── 카메라 ────────────────────────────────────────────────────
        this.cameras.main.startFollow(this.player, true, 0.05, 0.05);

        // ── HUD ───────────────────────────────────────────────────────
        this.hud = new HUD(this);

        // ── E 키: 건물 입장 ───────────────────────────────────────────
        this.input.keyboard.on('keydown-E', () => {
            if (this.isNearBuilding) {
                console.log(`입장 시도: ${this.nearBuildingType}`);
                // TODO: 씬 전환 (Phase 1-5에서 구현)
                // this.scene.start('CinemaScene') 등
            }
        });

        // ── localStorage 복구 ─────────────────────────────────────────
        const saved = localStorage.getItem('itemCount');
        if (saved) {
            this.itemCount = parseInt(saved, 10) || 0;
            this.hud.setItemCount(this.itemCount);
        }
    }

    // 아이템 스폰 헬퍼
    _spawnItem(gx, gy) {
        const { x: isoX, y: isoY } = gridToIso(gx, gy);
        const item = new Item(this, isoX, isoY, gx, gy);
        this.items.push(item);
    }

    // 정적 충돌체 헬퍼
    _addWall(isoX, isoY) {
        const wall = this.add.rectangle(isoX, isoY, 32, 16, 0x000000, 0);
        this.physics.add.existing(wall, true);
        this.wallBodies.push(wall);
    }

    // 플레이어의 그리드 좌표를 역산
    _playerGridPos() {
        const px = this.player.x;
        const py = this.player.y;
        // 역 아이소메트릭 변환
        const gx = ((px - ORIGIN_X) / HALF_W + (py - ORIGIN_Y) / HALF_H) / 2;
        const gy = ((py - ORIGIN_Y) / HALF_H - (px - ORIGIN_X) / HALF_W) / 2;
        return { gx, gy };
    }

    update(time) {
        if (!this.player) return;
        this.player.update();

        // 아이템 위아래 흔들림 애니메이션
        for (const item of this.items) {
            item.update(time);
        }

        // ── 아이템 수집 판정 (래퍼런스 로직: 거리 0.7 그리드 이내) ─
        const { gx: pgx, gy: pgy } = this._playerGridPos();
        const collected = [];
        const remaining = [];

        for (const item of this.items) {
            const dist = Math.hypot(pgx - item.gridX, pgy - item.gridY);
            if (dist < ITEM_COLLECT_DIST) {
                collected.push(item);
            } else {
                remaining.push(item);
            }
        }

        if (collected.length > 0) {
            for (const item of collected) {
                item.destroy();
            }
            this.items = remaining;
            this.itemCount += collected.length;
            this.hud.setItemCount(this.itemCount);
            localStorage.setItem('itemCount', String(this.itemCount));
        }

        // ── 건물 근접 감지 (E 키 안내 표시) ────────────────────────
        let nearBuilding = false;
        let nearType = null;

        for (const b of BUILDINGS) {
            const dist = Math.hypot(pgx - b.gx, pgy - b.gy);
            if (dist <= BUILDING_PROXIMITY) {
                nearBuilding = true;
                nearType = b.name;
                break;
            }
        }

        if (nearBuilding !== this.isNearBuilding) {
            this.isNearBuilding = nearBuilding;
            this.nearBuildingType = nearType;
            this.hud.showEnterPrompt(nearBuilding);
        }
    }
}
