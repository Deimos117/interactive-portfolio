# 변경 이력 (CHANGELOG)
> 인터렉티브 미디어 포트폴리오 웹사이트
> 형식: [날짜] — 버전 | 변경 내용

---

## 2026-12-14 — 디버그 디스플레이 요소 숨김 처리

### 변경
- `src/ui/HUD.js`: `SHOW_DEBUG_HUD = false` 적용으로 외부 맵 우상단 상태창(`ITEM COUNT`/`BAG`/`ZOOM`) 및 좌하단 조작 가이드 숨김 (`[E]` 상호작용 안내만 유지)
- `src/scenes/CinemaScene.js`: `SHOW_DEBUG_HUD = false` 적용으로 좌상단 씬 정보창, 우상단 카메라 상태창, 좌하단 조작 가이드, `NPC`/`EXIT` 라벨 숨김 (`[I] 작품 상세 설명 ▲` 및 슬라이드업 작품 설명 란, `[E]` 상호작용 안내는 유지)
- `src/scenes/TitleScene.js`: `SHOW_DEBUG_HUD = false` 적용으로 프로토타입 부제, 저장 데이터 요약 줄, 하단 조작 가이드 숨김
- `src/scenes/ShopScene.js`: 상점 UI 전체 유지

---

## 2026-12-14 — 건물/아이템/NPC 스프라이트 적용 · 카메라 줌/이동 · 타일 겹침 및 영상 재생 오류 수정

### 추가
- `assets/sprites/Map/Map_building_Cinema.png`, `Map_building_Shop.png` (`128x128` 아이소메트릭 건물) 적용
- `assets/sprites/Items/Item_burger.png` (`24x24` 수집 재화 스프라이트) 적용
- `assets/sprites/NPC/NPC_Cinema.png` (`640x32` = `32x32` x 20프레임 시네마 NPC 애니메이션) 적용
- **카메라 확대/축소 및 시점 조작** (`ExteriorScene`, `CinemaScene`):
  - 두 씬 모두 전용 `uiCamera`를 분리하여 카메라 확대/축소 중에도 HUD/팝업 크기 고정
  - 마우스 휠 및 `+`, `-`, `0` 키로 캐릭터 중심 확대/축소 지원
  - `CinemaScene` 내 방향키(`↑↓←→`) / 마우스 드래그로 자유 시점 이동 및 `C`/`0`/`A`/`D` 입력 시 플레이어 추적 복귀

### 수정 / 버그수정
- **타일이 플레이어를 가리던 깊이(Depth) 오류 수정**:
  - 바닥 타일을 `depth = 0~0.08`, 아이템 `10+`, 건물 `20+`, 플레이어 `100+` 로 분리하여 캐릭터가 항상 가장 앞에 렌더링되도록 수정 (`ExteriorScene.js`, `Player.js`, `Item.js`, `HUD.js`)
- **시네마 `LAI.mp4` 미재생 오류 해결 (`CinemaScene.js`)**:
  - Phaser 3.60 `Video.setDisplaySize` 초기 width=0(`Infinity`) 스케일 오류 및 XHR Blob 프리로드 문제를 제거하고, HTML5 `<video>` 스트리밍 + Phaser `CanvasTexture` aspect-fit 렌더링으로 교체
  - 유음 자동재생 차단 시 자동 음소거 폴백 및 `[M]` 음소거 토글 버튼 추가

---

## 2026-12-09 — Map 타일 및 Player 스프라이트 시트 적용 (Phase 3.5)

### 추가
- `assets/sprites/Map/Map_tile_01.png`, `Map_tile_02.png`, `Map_tile_03.png` (`64x32` 흑백 마름모 타일) 적용
- `assets/sprites/Player/Player_Idle.png`, `Player_walk.png` (`288x32` = `32x32` x 9프레임 스프라이트 시트) 적용

### 변경
- `src/scenes/BootScene.js`: 임시 `iso-tile`, `player-placeholder` 도형 생성 제거 후 실제 Map PNG 3종 및 Player 스프라이트 시트 로드 + 전역 애니메이션(`player-idle`, `player-walk`) 등록
- `src/objects/Player.js`:
  - 이동/정지 상태에 따라 `player-walk` / `player-idle` 자동 전환
  - 원본 스프라이트가 좌측(`←`) 기준이므로 왼쪽 이동 시 `flipX=false`, 오른쪽 이동 시 `flipX=true` 좌우 대칭 적용
  - 흰 바닥 타일 위 시인성과 점프 높이 표현을 위해 발밑 그림자(`shadow`) 추가
- `src/scenes/ExteriorScene.js`: 일반 바닥 타일에 `Map_tile_01~03` 랜덤 배치(외곽/특수구역은 `01` + `setTint`), 플레이어 텍스처 `player-idle` 적용
- `src/scenes/CinemaScene.js`: 시네마 내부 2D 플레이어에도 `player-idle` / `player-walk` 애니메이션 및 A/D 좌우 대칭(`flipX`) 적용
- `docs/TODO.md`, `docs/ASSETS_GUIDE.md`, `docs/HANDOFF_CLAUDE.md`: 적용 완료 항목 체크 및 최신 상태 반영

---

## 2026-12-09 — Aseprite 그래픽 가이드 작성 및 문서 최신화

### 추가
- `docs/ASSETS_GUIDE.md`: Aseprite 픽셀아트 제작 규격(타일 마름모 `64x32`, 플레이어 `32x64`, 건물, 아이템, 상점 중앙 모델 `112x112`, 시네마 배경 `1200x600`/NPC `32x64`) 및 코드 교체 방법 문서화

### 변경
- `docs/TODO.md`: Phase 3.5(아트 에셋 교체) 및 다음 해야 할 일 우선순위 로드맵 추가, 타이틀 화면 결정 항목 체크
- `docs/TSD.md`: 현재 구현된 5개 씬·`SaveSystem`·데이터 파일 구조 및 Git 설치 완료 상태 반영(v0.3)
- `docs/HANDOFF_CLAUDE.md`: 최신 문서 목록(`ASSETS_GUIDE.md`) 및 Phase 3.5 로드맵 반영

---

## 2026-11-29 — Phase 2-3 보완 · 타이틀 화면 · 상점 중앙 모델 애니메이션 (Phase 4 점검)

### 추가
- `src/scenes/TitleScene.js`: `assets/images/menuwall.png` 배경의 타이틀 화면 구현
  - 저장 데이터가 있으면 `CONTINUE` / `NEW GAME(초기화 확인)`, 없으면 `START` 표시
- `src/data/mediaData.js`: 시네마 작품 메타데이터(`MEDIA_WORKS`) 분리
- `ShopScene` 중앙 PNG 교체용 임의 도형 모델(`shop-center-placeholder`) 및 상호작용 애니메이션 추가
  - `BUY / SELL / TALK / QUIT` 선택, 목록 탐색, 확인(`예/아니오`), 거래 성공(점프 바운스), 실패(좌우 흔들림), 대화 타자기 출력에 맞춰 위치·기울기·스케일이 반응

### 변경
- `src/scenes/BootScene.js`: `menuwall` 이미지 로드, `shop-center-placeholder` 도형 텍스처 생성(PNG 1줄 교체 가이드 주석 포함), 시작 씬을 `TitleScene`으로 변경
- `src/scenes/CinemaScene.js`:
  - 우측 하단 `[I] 작품 상세 설명 ▲` 버튼 및 슬라이드업 상세 설명 오버레이 추가
  - 영상 미니 컨트롤 바(`[Space] 일시정지`, `[R] 처음부터`, `[X] 상영 종료`) 및 `shutdown` 영상 정리 추가
- `src/scenes/ExteriorScene.js` & `src/ui/HUD.js`: 우측 상단 HUD에 `BAG` 보유 수량 표시, 씬 전환 시 플레이어 정지 처리
- `src/main.js`: `TitleScene` 등록

---

## 2026-11-29 — Phase 3 완료 (Undertale 스타일 RPG 상점 + Claude 이어받기 정리본)

### 추가
- `src/scenes/ShopScene.js`: Undertale / Deltarune 스타일 흑백 RPG 상점 씬 구현
  - 상점 배경 선반/카운터 + 상점 주인 NPC (호흡 및 대화 입 움직임, 추후 PNG 교체 가이드 포함)
  - 하단 2분할 레트로 RPG 텍스트 박스 + 타자기 대화 출력
  - `BUY`: 판매 목록, 가격/설명 미리보기, 구매 확인 다이얼로그, 잔액 부족 안내
  - `SELL`: 보유 아이템 목록, 판매 확인 다이얼로그, 재화 환급 및 인벤토리 차감
  - `TALK`: 3개 대화 주제 선택 및 다중 페이지 대화
  - `QUIT`: 500ms 흑백 페이드 전환으로 `ExteriorScene` 상점 앞(`31, 9`) 복귀
  - 키보드(W/S/A/D, 방향키, E/Enter/Space, ESC) 및 마우스 호버/클릭 동시 지원
- `src/data/shopData.js`: 상점 아이템 4종(`SHOP_ITEMS`) 및 상점 주인 대사(`SHOP_DIALOGUES`) 데이터 분리
- `src/systems/SaveSystem.js`: `localStorage` 통합 관리 (`itemCount`, `inventory`, `collectedItems`, 기존 `itemCount` 마이그레이션 포함)
- `docs/HANDOFF_CLAUDE.md`: Claude 세션 이어받기용 프로젝트 정리본 및 복사용 프롬프트 작성

### 변경
- `src/main.js`: `ShopScene` 등록
- `src/scenes/ExteriorScene.js`:
  - 상점 건물 상호작용 시 `CinemaScene`과 동일한 500ms 흑백 페이드 트랜지션으로 `ShopScene` 전환 연결
  - `SaveSystem` 연동 (재화 및 수집 완료 아이템 상태 유지)
  - 씬 재진입 시 `isNearBuilding` / `nearBuildingType` 초기화 버그 수정
- `src/ui/HUD.js`: 건물 종류에 따라 `[E] 시네마 입장` / `[E] 상점 입장` 라벨 구분 표시
- `docs/TODO.md`: Phase 1-5 및 Phase 3 완료 항목 체크
- `docs/CHANGELOG.md`: 중복 기재되었던 2026-11-25 항목 정리

---

## 2026-11-25 — Phase 2 완료 (시네마 내부 맵 프로토타입)

### 추가
- `src/scenes/CinemaScene.js`: 시네마 내부 2D 횡스크롤 씬 전체 구현
  - 배경: 임시 그래픽 (이미지 교체 준비 완료, 주석 가이드 포함)
  - NPC (흰 원), 출구 (좌측 문), 시네마 스크린, [E] 프롬프트 HUD
  - 포트폴리오 목록창 (PortfolImage.png 오버레이, 클릭 시 영상 재생)
  - Phaser Video 오브젝트로 LAI.mp4 재생 (반복)
  - 출구 → ExteriorScene 복귀 (그리드 9,33 스폰)

### 변경
- `src/scenes/ExteriorScene.js`: 씬 전환 개선
  - `create(data)` 파라미터 추가 → 복귀 시 스폰 위치 복원
  - E키 → 페이드 아웃 → CinemaScene 전환
  - 진입 시 페이드 인 추가
  - 건물 이름 라벨 추가 (CINEMA / SHOP)
- `src/scenes/BootScene.js`: `portfolio-image` 에셋 preload 추가
- `src/main.js`: CinemaScene 등록

### 조건 반영
- 시네마 내부 2D 배경은 이후 이미지 파일로 교체 가능하도록 설계
  - `_drawBackground()` 메서드 삭제 후 `this.add.image(0,0,'cinema-interior')` 로 교체

---

## 2026-11-25 — Phase 1 완료 (외부 맵 프로토타입)

### 추가
- `src/objects/Item.js`: 재화 아이템 오브젝트 (다이아몬드 형태, 부유 애니메이션)
- `src/ui/HUD.js`: HUD 클래스 (아이템 카운터, [E] 입장 안내, 조작 가이드)
- `assets/images/menuwall.png`, `PortfolImage.png`: 래퍼런스 에셋 이전
- `assets/video/LAI.mp4`: 시네마 영상 에셋 이전
- `assets/sprites/`: 플레이어/NPC 스프라이트 폴더 생성

### 변경
- `ExteriorScene.js` 전면 개편: 아이템 20개 배치, 수집 판정, 건물 근접 감지(E키), HUD 연동
- 건물 오브젝트 시각화 개선: 삼각형 모델(래퍼런스 반영), 체크 패턴 특수 구역

### 결정
- 아이템 수집 거리: 0.7 그리드 단위 (래퍼런스 동일)
- 건물 근접 감지 거리: 3.6 그리드 단위 (래퍼런스 동일)
- 재화 보유량 localStorage 자동 저장

---

## 2026-10-07 — 문서화 단계

### 추가
- GDD v0.3 작성 완료 (게임 기획 문서)
- TSD v0.2 작성 완료 (기술 명세 문서)
- TODO 초안 작성 완료 (할 일 목록)
- CHANGELOG 초기화

### 결정 사항
- 아트 스타일: 픽셀아트 (흑백 모노크롬)
- 조작: WASD 이동 + Space 점프
- 세이브: localStorage
- 게임 엔진: Phaser.js v3
- 개발 환경: Antigravity IDE + Live Server

---

> 이후 개발이 진행되면 아래에 날짜순으로 추가합니다.
> 형식 예시:
> ## YYYY-MM-DD — [버전 또는 단계명]
> ### 추가 / 수정 / 삭제 / 버그수정
> - 변경 내용 서술
