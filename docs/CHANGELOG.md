# 변경 이력 (CHANGELOG)
> 인터렉티브 미디어 포트폴리오 웹사이트
> 형식: [날짜] — 버전 | 변경 내용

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

> 이후 개발이 진행되면 아래에 날짜순으로 추가합니다.
> 형식 예시:
> ## YYYY-MM-DD — [버전 또는 단계명]
> ### 추가 / 수정 / 삭제 / 버그수정
> - 변경 내용 서술
