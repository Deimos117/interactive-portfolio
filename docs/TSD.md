# 기술 명세 문서 (Technical Specification Document)
> 인터렉티브 미디어 포트폴리오 웹사이트
> 최초 작성일: 2026-10-07 | 최종 업데이트: 2026-12-09 | 버전: 0.3 (프로토타입 구현 반영)

---

## 1. 기술 스택 (사용할 기술 목록)

> **기술 스택**이란: 이 프로젝트를 만들기 위해 사용하는 도구들의 조합

### 1.1 핵심 기술

| 기술 | 역할 | 선택 이유 |
|------|------|-----------|
| **HTML5** | 웹 페이지 뼈대 | 모든 웹 브라우저의 표준 언어 |
| **CSS3** | 스타일/레이아웃 | 픽셀아트 선명화(`image-rendering: pixelated`) |
| **JavaScript (ES6+)** | 게임 로직 전체 | 별도 빌드 도구 없이 브라우저에서 바로 실행 가능 |
| **Phaser.js (v3.60.0)** | 게임 엔진 (CDN) | 씬 관리, 물리 충돌, 카메라 추적, 비디오·트윈 애니메이션 기본 제공 |

### 1.2 개발 도구 현황

| 도구 | 역할 | 상태 |
|------|------|------|
| **Antigravity (AGY)** | AI 코딩 어시스턴트 + 코드 편집기 | ✅ 사용 중 |
| **Live Server** | 코드 저장 시 브라우저 자동 새로고침 | ✅ 설치 완료 |
| **Git** | 버전 관리 (변경 이력 추적) | ✅ 설치 완료 |
| **GitHub** | 코드 온라인 저장 (`Deimos117/interactive-portfolio`) | ✅ 연결 완료 |
| **Aseprite** | 픽셀아트 스프라이트/타일/배경 디자인 | ⏳ 에셋 제작 및 교체 예정 |
| **GitHub Pages** | 무료 웹사이트 배포 호스팅 | ⏳ Phase 4 배포 예정 |

---

## 2. 프로젝트 폴더 구조 (현재 기준)

```text
📁 프로젝트 루트/
│
├── 📄 index.html                  ← 게임 시작점 (Phaser 3.60 CDN + src/main.js)
├── 📄 style.css                   ← 픽셀아트 선명도 CSS 설정
├── 📄 .gitignore                  ← _aistudio_ref/ 제외
│
├── 📁 src/                        ← 소스 코드 폴더 (ES6 Modules)
│   ├── 📄 main.js                 ← Phaser 게임 설정 (800x600) 및 5개 씬 등록
│   │
│   ├── 📁 scenes/                 ← 각 씬(장면) 코드
│   │   ├── 📄 BootScene.js        (에셋 로드 + 임시 도형 텍스처 생성)
│   │   ├── 📄 TitleScene.js       (타이틀 화면: START / CONTINUE / NEW GAME)
│   │   ├── 📄 ExteriorScene.js    (40x40 Isometric 외부 맵, 재화 수집, 건물 진입)
│   │   ├── 📄 CinemaScene.js      (시네마 내부 2D 맵, 영상 재생, 상세설명 슬라이드업)
│   │   └── 📄 ShopScene.js        (Undertale 스타일 RPG 상점 + 중앙 모델 애니메이션)
│   │
│   ├── 📁 objects/                ← 게임 오브젝트 코드
│   │   ├── 📄 Player.js           (Container 기반 플레이어: WASD 이동, Space 점프)
│   │   └── 📄 Item.js             (재화 아이템 오브젝트: 부유 애니메이션)
│   │
│   ├── 📁 ui/                     ← UI 컴포넌트 코드
│   │   └── 📄 HUD.js              (ITEM COUNT, BAG, 조작 가이드, [E] 입장 프롬프트)
│   │
│   ├── 📁 systems/                ← 게임 시스템 코드
│   │   └── 📄 SaveSystem.js       (localStorage 통합 저장/불러오기/초기화)
│   │
│   └── 📁 data/                   ← 게임 데이터 (코드와 콘텐츠 분리)
│       ├── 📄 shopData.js         (상점 판매 아이템 목록, 대사)
│       └── 📄 mediaData.js        (시네마 작품 메타데이터 및 상세 설명)
│
├── 📁 assets/                     ← 리소스 파일 폴더
│   ├── 📁 images/                 ← 큰 배경/목록 이미지 (menuwall.png, PortfolImage.png)
│   ├── 📁 sprites/                ← Aseprite 픽셀아트 PNG 배치 예정 폴더
│   └── 📁 video/                  ← 시네마 영상 파일 (LAI.mp4)
│
└── 📁 docs/                       ← 기획/기술/진행 문서 폴더
    ├── 📄 GDD.md
    ├── 📄 TSD.md
    ├── 📄 TODO.md
    ├── 📄 CHANGELOG.md
    ├── 📄 ASSETS_GUIDE.md         (Aseprite 제작 규격 및 교체 가이드)
    └── 📄 HANDOFF_CLAUDE.md       (다른 AI 세션 이어받기 가이드)
```

---

## 3. 씬(Scene) 구조 및 전환 흐름

| 씬 이름 | 파일 | 설명 |
|---------|------|------|
| **BootScene** | `BootScene.js` | 이미지 에셋 로드 및 임시 도형 텍스처 생성 |
| **TitleScene** | `TitleScene.js` | `menuwall.png` 배경 시작 화면, 저장 데이터 확인 및 초기화 |
| **ExteriorScene** | `ExteriorScene.js` | 40x40 Isometric 외부 맵, 메인 탐험 및 아이템 수집 |
| **CinemaScene** | `CinemaScene.js` | 시네마 내부 2D 횡스크롤 맵, 포트폴리오 선택 및 영상 재생 |
| **ShopScene** | `ShopScene.js` | 상점 RPG UI (`BUY / SELL / TALK / QUIT`) |

```text
BootScene (로딩)
    ↓
TitleScene (START / CONTINUE / NEW GAME)
    ↓ (500ms 흑백 페이드)
ExteriorScene (외부 맵) ──[E] 시네마 입장──▶ CinemaScene
                        └──[E] 상점 입장──▶ ShopScene
CinemaScene / ShopScene ──[E] 나가기 / QUIT──▶ ExteriorScene (건물 앞 스폰 복원)
```

---

## 4. 핵심 기술 시스템

### 4.1 Isometric 렌더링
- 타일 크기: `64 x 32` px (`HALF_W = 32`, `HALF_H = 16`), 맵 크기 `40 x 40`
- 격자 ↔ 화면 좌표 변환(`gridToIso`, `_playerGridPos`) 및 Y 좌표 기반 깊이 정렬(`setDepth`)
- 플레이어는 `Container` + `Sprite` 구조로 구현하여 점프 시 그림자/충돌 히트박스(`32x16`)는 바닥에 고정

### 4.2 씬 전환
- 모든 씬 전환에 `this.cameras.main.fadeOut(500, 0, 0, 0)` + `fadeIn(500, 0, 0, 0)` 일원화 적용
- 전환 중 플레이어 입력/이동 차단으로 오작동 방지

### 4.3 localStorage 세이브 시스템 (`SaveSystem.js`)
저장 키: `interactive_portfolio_save_v1` (기존 `itemCount` 키 하위 호환 마이그레이션 지원)
```json
{
  "itemCount": 12,
  "inventory": {
    "album_monochrome": 1,
    "cinema_pass": 2
  },
  "collectedItems": ["item_0", "item_3"]
}
```
- 재화 수집, 상점 구매/판매 시 자동 저장
- `TitleScene`의 `NEW GAME`에서 확인 창을 거쳐 `SaveSystem.reset()` 호출 가능

### 4.4 영상 재생 (시네마 — `CinemaScene.js`)
- Phaser 3 내장 Video 오브젝트(`this.add.video`)로 스크린 영역(`280, 80, 560x220`)에 직접 렌더링
- 미니 컨트롤 바(`[Space]` 일시정지/재생, `[R]` 처음부터, `[X]` 상영 종료) 및 씬 종료(`shutdown`) 시 자동 정지
- 하단 레이어 버튼(`[I] 작품 상세 설명 ▲`)으로 `mediaData.js` 기반 슬라이드업 오버레이 표시

### 4.5 상점 UI (`ShopScene.js`)
- Phaser Graphics + Text로 구현한 흑백 2분할 레트로 RPG UI + 타자기 대사 효과
- 중앙 `shop-center-placeholder` 스프라이트에 Phaser Tween 기반 상호작용 애니메이션 적용 (메뉴 선택, 목록 탐색, 확인, 성공 바운스, 실패 흔들림, 대사 반응)

---

## 5. 배포 계획

| 항목 | 내용 |
|------|------|
| **플랫폼** | GitHub Pages (무료) |
| **도메인** | `https://deimos117.github.io/interactive-portfolio/` (배포 설정 후 활성화) |
| **CDN** | Phaser.js는 CDN에서 직접 로드 (별도 설치 불필요) |
