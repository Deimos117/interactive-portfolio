# Claude 이어받기 정리본 및 프롬프트 가이드
> 최종 업데이트: 2026-11-29
> 이 문서는 다른 AI 세션(Claude 등)에서 현재 프로젝트를 끊김 없이 이어서 개발할 수 있도록 프로젝트 구조, 현재 진행 상태, 기술 규칙, 바로 붙여넣을 수 있는 프롬프트를 정리한 문서입니다.

---

## 1. 프로젝트 개요 (정리본)

- **프로젝트명**: 인터렉티브 미디어 포트폴리오 웹사이트
- **저장소**: `https://github.com/Deimos117/interactive-portfolio.git` (`main` 브랜치)
- **로컬 경로**: `c:\Users\Bin54\Desktop\작업물\개인 프로젝트\인터렉티브 미디어 포트폴리오\4.5- Antigravity`
- **핵심 컨셉**:
  - **외부 맵**: Paper Mario 스타일의 고정 3/4 등각 투영(Isometric) 40x40 흑백 픽셀 월드 + Follow Camera + WASD 이동 + Space 점프 + 재화 수집
  - **내부 건물**: 건물과 `E` 키로 상호작용하면 500ms 흑백 페이드 아웃/인 트랜지션으로 전환
  - **시네마 (Cinema)**: 2D 횡스크롤 맵 → NPC 상호작용 → 포트폴리오 이미지 팝업 → 스크린 내 `.mp4` 영상 재생
  - **상점 (Shop)**: Undertale / Deltarune 스타일 흑백 RPG 상점 UI (`BUY / SELL / TALK / QUIT`)
- **사용자 성향 / 작업 원칙**:
  - 사용자는 비개발자이므로 설명은 쉽고 명확하게 진행할 것
  - 작업 단위 완료 시 `docs/TODO.md`, `docs/CHANGELOG.md`를 함께 갱신하고 Git 커밋 & GitHub(`origin main`) 푸시까지 수행할 것
  - 개발 환경: **Antigravity IDE + Live Server** (별도 빌드 도구 없이 순수 ES Module 사용)

---

## 2. 기술 스택 및 현재 폴더 구조

- **엔진**: Phaser 3.60.0 (`index.html` CDN 로드, `pixelArt: true`)
- **언어**: Vanilla JavaScript (ES6 Modules, TypeScript/React 미사용)
- **저장소**: 브라우저 `localStorage` (`src/systems/SaveSystem.js`)

```text
📁 4.5- Antigravity/
├── index.html                    # Phaser 3.60 CDN + src/main.js 로드
├── style.css                     # pixelated 렌더링 CSS 설정
├── .gitignore                    # _aistudio_ref/ 제외
│
├── 📁 src/
│   ├── main.js                   # Phaser 게임 설정 (800x600) 및 5개 씬 등록
│   ├── 📁 scenes/
│   │   ├── BootScene.js          # 에셋 로드 + 임시 타일/플레이어/상점중앙모델 텍스처 생성
│   │   ├── TitleScene.js         # menuwall.png 배경 타이틀, CONTINUE / NEW GAME(초기화)
│   │   ├── ExteriorScene.js      # 40x40 Isometric 외부 맵, 아이템 수집, 건물 진입
│   │   ├── CinemaScene.js        # 2D 횡스크롤 시네마, 영상 재생/제어, 하단 상세설명 슬라이드업
│   │   └── ShopScene.js          # Undertale 스타일 RPG 상점 + 중앙 모델 상호작용 애니메이션
│   ├── 📁 objects/
│   │   ├── Player.js             # Container 기반 플레이어 (WASD 이동, Space 점프, Y-sorting)
│   │   └── Item.js               # 다이아몬드 재화 오브젝트 (sin 부유 애니메이션)
│   ├── 📁 ui/
│   │   └── HUD.js                # 외부 맵 고정 UI (ITEM COUNT, BAG, 조작 가이드, [E] 입장 안내)
│   ├── 📁 systems/
│   │   └── SaveSystem.js         # localStorage 통합 관리 (itemCount, inventory, collectedItems)
│   └── 📁 data/
│       ├── shopData.js           # 상점 판매 아이템 목록(SHOP_ITEMS) 및 대화(SHOP_DIALOGUES)
│       └── mediaData.js          # 시네마 작품 목록 및 상세 설명(MEDIA_WORKS)
│
├── 📁 assets/
│   ├── images/
│   │   ├── menuwall.png          # 타이틀 배경 (타이틀 씬 미구현, 추후 사용 예정)
│   │   └── PortfolImage.png      # 시네마 포트폴리오 목록 이미지
│   ├── sprites/                  # 추후 PNG 스프라이트 교체용 폴더
│   └── video/
│       └── LAI.mp4               # 시네마 재생 영상
│
├── 📁 docs/
│   ├── GDD.md                    # 게임 기획 문서 (v0.3)
│   ├── TSD.md                    # 기술 명세 문서 (v0.2)
│   ├── TODO.md                   # Phase 0~5 진행 체크리스트
│   ├── CHANGELOG.md              # 변경 이력
│   └── HANDOFF_CLAUDE.md         # 본 문서 (Claude 이어받기 가이드)
│
└── 📁 _aistudio_ref/             # (Git 미포함) 초기 Google AI Studio React 래퍼런스
```

---

## 3. 현재까지 완료된 단계 & 남은 작업

### ✅ 완료됨
- **Phase 0 (기반)**: 기획/기술 문서화, Git/GitHub 연결
- **타이틀 화면 (`TitleScene.js`)**: `menuwall.png` 배경, `START` / `CONTINUE` / `NEW GAME(초기화)`
- **Phase 1 (외부 맵)**: 40x40 Isometric 타일맵, WASD + Space 점프, 경계/건물 충돌, 다이아몬드 재화 20개 배치 및 수집, `SaveSystem` 저장, HUD(`ITEM COUNT`, `BAG`), 시네마/상점 근접 `[E] 입장` 및 500ms 페이드 전환
- **Phase 2 (시네마)**: 2D 횡스크롤 시네마 씬, 우측 NPC 상호작용(`PortfolImage.png`), `LAI.mp4` 재생 및 컨트롤(`Space`/`R`/`X`), 우측 하단 `[I] 작품 상세 설명 ▲` 슬라이드업 오버레이(`mediaData.js`), 좌측 EXIT 복귀
- **Phase 3 (상점)**: Undertale 스타일 흑백 RPG 상점 씬, `BUY / SELL / TALK / QUIT`, 타자기 대사 효과, 상점 UI 중앙 도형 모델(`shop-center-placeholder`) 상호작용 애니메이션, `SaveSystem` 인벤토리/재화 연동

### ⏳ 남은 작업 (다음 진행 대상)
1. **Phase 4 — 실 브라우저 최종 테스트 및 배포**
   - Live Server에서 전체 흐름 최종 플레이 테스트 및 성능 점검
   - GitHub Pages 배포 설정
2. **그래픽/에셋 교체 예정 지점 (중요!)**
   - **플레이어 PNG 교체**: `BootScene.js`의 `player-placeholder` 생성 코드를 `this.load.image('player-placeholder', ...)`로 교체
   - **상점 중앙 모델 PNG 교체**: `BootScene.js`의 `shop-center-placeholder` 생성 코드를 `this.load.image('shop-center-placeholder', ...)`로 교체 (모든 위치 이동/기울기/점프/흔들림 애니메이션 자동 유지)
   - **시네마 배경 이미지 교체**: `CinemaScene.js`의 `_drawBackground()`를 `this.add.image(0, 0, 'cinema-interior')`로 교체 (주석 가이드 존재)
3. **Phase 5 — 정식 버전 확장 & GDD 미결 사항**
   - 게시판 건물 (방명록 + 그림판, 백엔드 필요)
   - 집 건물 (일기장 프로필 + 턴테이블 음원 재생기 — 상점 구매 앨범과 연동)
   - GDD 미결 사항 확정 (재화 정식 명칭, 상점 아이템/가격, 미디어 아트 목록, 강조색 사용 여부)

---

## 4. Claude에게 바로 붙여넣을 프롬프트 (복사용)

아래 내용을 그대로 복사해서 새 Claude 대화창에 붙여넣으면 됩니다. (필요에 따라 마지막 `[오늘 진행할 작업]` 부분만 수정해서 사용하세요.)

```text
나는 지금 Phaser.js (v3.60, Vanilla ES Modules, CDN 방식)로 "흑백 픽셀아트 기반 인터렉티브 미디어 포트폴리오 웹게임"을 만들고 있어.
개발 지식이 많지 않으니, 작업을 진행하거나 설명할 때는 비개발자도 이해하기 쉽게 핵심 위주로 설명해줘.

먼저 아래 문서들을 읽고 현재 프로젝트 상태와 코드 구조를 파악해줘:
1. docs/HANDOFF_CLAUDE.md
2. docs/GDD.md
3. docs/TSD.md
4. docs/TODO.md
5. src/main.js 및 src/scenes/ 폴더의 파일들

[프로젝트 작업 규칙]
- 별도 빌드 도구(Vite/React/TS)를 쓰지 않고 Antigravity IDE + Live Server 환경에서 순수 JS(ES Modules)로 동작해야 함
- _aistudio_ref/ 폴더는 참고용 React 초안이므로 직접 수정하거나 import하지 말 것
- 추후 PNG 스프라이트나 배경 이미지로 교체하기 쉽도록 구조와 주석을 유지할 것
- 작업이 완료되면 docs/TODO.md 와 docs/CHANGELOG.md 를 업데이트하고, 변경 사항을 git commit 후 origin main 에 push 할 것

[오늘 진행할 작업]
(여기에 원하는 작업을 적어줘. 예: "Phase 4 통합 테스트 및 버그 점검을 진행하고, 타이틀 화면(menuwall.png 활용)이나 시네마 상세 설명 레이어를 추가하고 싶어.")
```
