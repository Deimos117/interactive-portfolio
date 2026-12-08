# Aseprite 그래픽 제작 및 교체 가이드
> 최종 업데이트: 2026-12-09
> 이 문서는 현재 임시 도형으로 구현된 요소들을 **Aseprite 픽셀아트(`.png`)**로 디자인하고 코드에 교체 적용하는 방법을 정리한 가이드입니다.

---

## 1. Aseprite 공통 제작 규칙

| 항목 | 권장 설정 | 이유 |
|------|-----------|------|
| **Color Mode** | `RGBA` (투명 배경) | 캐릭터·타일·오브젝트 주변 배경이 비쳐야 겹침이 자연스러움 |
| **색감** | 흑백 모노크롬 (`#000000` ~ `#ffffff` 무채색) | 프로젝트 전체 아트 컨셉 (`GDD.md`) |
| **내보내기 형식** | `.png` (1배율 / `100%`) | `main.js`에 `pixelArt: true` 및 `style.css`에 `image-rendering: pixelated`가 켜져 있어 1:1 도트 크기가 가장 선명함 |
| **파일명 규칙** | 영문 소문자 + 언더스코어 (띄어쓰기 금지) | 예: `player.png`, `tile_floor.png`, `shop_model.png` |
| **저장 위치** | 캐릭터/타일/소품 → `assets/sprites/`<br>큰 배경 이미지 → `assets/images/` | 폴더 구조 규칙 (`TSD.md`) |

---

## 2. 요소별 필수 규격 (크기 · 형태 · 기준점)

| 대상 | 텍스처/파일명(예시) | 권장 크기 (px) | 형태 및 그리는 핵심 규칙 | 정렬 기준 (Origin) |
|------|---------------------|----------------|--------------------------|--------------------|
| **바닥 타일** | `assets/sprites/tile_floor.png` | **`64 x 32`** | **반드시 2:1 정마름모**로 그려야 함 (네 모서리는 투명 처리, 꼭짓점: 상 `(32,0)`, 우 `(63,16)`, 하 `(32,31)`, 좌 `(0,16)`) | 중앙 `(0.5, 0.5)` |
| **플레이어 (정지)** | `assets/sprites/player.png` | **`32 x 64`** | 가로 32px는 충돌 박스(`32x16`)와 일치. **발바닥이 캔버스 맨 아랫줄(`y=63`)에 닿게** 그리기 | 하단 중앙 `(0.5, 1)` |
| **플레이어 (애니메이션)** | `assets/sprites/player_sheet.png` | 프레임당 `32 x 64` | 추후 걷기/점프 추가 시 가로 스프라이트 시트로 Export (예: 4프레임 = `128 x 64`) | 하단 중앙 `(0.5, 1)` |
| **외부 맵 건물 (시네마/상점)** | `assets/sprites/building_cinema.png`<br>`assets/sprites/building_shop.png` | **`96 x 96`** 또는 **`128 x 128`** | 건물 밑바닥이 **이미지 하단 중앙**에 닿게 그리기 (아이소메트릭 각도 권장) | 하단 중앙 `(0.5, 1)` |
| **수집 아이템 (재화)** | `assets/sprites/item.png` | **`16 x 16`** 또는 **`24 x 24`** | 중앙에 그려야 위아래 부유 애니메이션 시 어색하지 않음 | 중앙 `(0.5, 0.5)` |
| **상점 UI 중앙 모델** | `assets/sprites/shop_model.png` | **`112 x 112`** (최대 `140 x 140`) | 카운터(`y=256`) 위, 상단 HUD 아래 공간에서 점프·기울기 애니메이션이 동작하므로 캔버스 중앙 배치 | 중앙 `(0.5, 0.5)` |
| **시네마 내부 배경** | `assets/images/cinema_bg.png` | **`1200 x 600`** | **바닥선 `y=432`**, 스크린 `x=280~840, y=80~300`, 좌측 출구 `x=40~100, y=332~432` 위치 맞추기 | 좌상단 `(0, 0)` |
| **시네마 NPC** | `assets/sprites/cinema_npc.png` | **`32 x 64`** | 플레이어와 비율 통일, **발끝이 캔버스 맨 아래**에 닿게 그리기 | 하단 중앙 `(0.5, 1)` |

### ⚠️ 바닥 타일 마름모 주의사항
- `ExteriorScene.js`는 타일을 `HALF_W = 32`, `HALF_H = 16` 간격으로 격자 배치합니다.
- PNG 파일은 사각형이므로, **`64 x 32` 사각형을 꽉 채우지 말고 중앙의 마름모 영역만 채색**해야 타일이 서로 겹쳐 가리지 않습니다.
- 현재 코드에서는 외곽 경계 타일과 시네마/상점 구역 타일에 `tile.setTint(...)`로 어두운 색조를 입히고 있습니다. 기본 타일을 **밝은 회색~흰색 계열**로 그리면 `setTint`가 자연스럽게 반영됩니다. (구역별 타일 이미지를 아예 따로 분리할 수도 있습니다.)

---

## 3. 코드 교체 방법 (파일별 위치 안내)

### 3-1. 바닥 타일 · 플레이어 · 상점 중앙 모델 (`src/scenes/BootScene.js`)
`BootScene.js`의 `preload()` 안에는 이미 각 임시 그래픽을 만드는 블록이 분리되어 있습니다.

1. **바닥 타일 교체** (`13~30줄` 삭제 후 아래 1줄로 대체):
   ```js
   this.load.image('iso-tile', 'assets/sprites/tile_floor.png');
   ```
2. **플레이어 교체** (`38~44줄` 삭제 후 아래 1줄로 대체):
   ```js
   this.load.image('player-placeholder', 'assets/sprites/player.png');
   ```
   > ℹ️ `ExteriorScene`과 `CinemaScene` 모두 `'player-placeholder'` 키를 쓰므로 한 번만 바꿔도 두 곳에 동시에 적용됩니다.
3. **상점 중앙 모델 교체** (`52~80줄` 삭제 후 아래 1줄로 대체):
   ```js
   this.load.image('shop-center-placeholder', 'assets/sprites/shop_model.png');
   ```
   > ℹ️ `ShopScene.js`의 이동·기울기·바운스·흔들림 애니메이션이 **코드 수정 없이** 새 PNG에 그대로 적용됩니다.

---

### 3-2. 외부 맵 건물 (`src/scenes/BootScene.js` + `src/scenes/ExteriorScene.js`)
현재 `ExteriorScene.js`는 건물을 코드로 삼각형으로 직접 그리고 있습니다(`90~102줄`).

1. `BootScene.js` `preload()`에 이미지 로드 추가:
   ```js
   this.load.image('building-cinema', 'assets/sprites/building_cinema.png');
   this.load.image('building-shop', 'assets/sprites/building_shop.png');
   ```
2. `ExteriorScene.js`의 `90~102줄` 삼각형 `graphics` 코드를 지우고 아래로 교체:
   ```js
   const key = b.name === 'cinema' ? 'building-cinema' : 'building-shop';
   this.add.image(bx, by, key).setOrigin(0.5, 1).setDepth(by + 1);
   ```
   *(필요 시 `by - 36` 위치의 `CINEMA`/`SHOP` 텍스트 라벨 높이도 건물 키에 맞게 조정)*

---

### 3-3. 수집 아이템 (`src/scenes/BootScene.js` + `src/objects/Item.js`)
현재 `Item.js`는 바닥 그림자(`shadow`)와 다이아몬드 본체(`this.diamond`)를 그래픽으로 그립니다.

1. `BootScene.js` `preload()`에 추가:
   ```js
   this.load.image('collectible-item', 'assets/sprites/item.png');
   ```
2. `src/objects/Item.js` `21~33줄`의 `this.diamond` 생성 코드를 아래 1줄로 교체:
   ```js
   this.diamond = scene.add.sprite(0, -8, 'collectible-item');
   ```
   > ℹ️ 바닥 그림자와 위아래 흔들림(`bob`) 애니메이션은 그대로 유지됩니다.

---

### 3-4. 시네마 배경 & NPC (`src/scenes/BootScene.js` + `src/scenes/CinemaScene.js`)
1. `BootScene.js` `preload()`에 추가:
   ```js
   this.load.image('cinema-interior', 'assets/images/cinema_bg.png');
   this.load.image('cinema-npc', 'assets/sprites/cinema_npc.png');
   ```
2. `src/scenes/CinemaScene.js`의 `_drawBackground()`(`71~111줄`) 내용을 지우고 아래 1줄로 교체:
   ```js
   this.add.image(0, 0, 'cinema-interior').setOrigin(0).setScrollFactor(1).setDepth(0);
   ```
3. `src/scenes/CinemaScene.js`의 `_setupNPC()`(`184~190줄`) 흰 원 그래픽을 아래 1줄로 교체:
   ```js
   this.add.image(this.NPC_X, this.FLOOR_Y, 'cinema-npc').setOrigin(0.5, 1).setDepth(5);
   ```
