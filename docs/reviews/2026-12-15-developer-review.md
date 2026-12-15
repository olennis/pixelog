# Pixel Log 개발자 리뷰 (2026-12-15)

- 대상: `olennis/pixelog` main, HEAD `c53a302` (작업 트리 clean, 원격 브랜치는 main 하나)
- 관점: 아키텍처/상태 관리, localStorage 데이터 모델, 날짜 처리, MV3 매니페스트, 빌드/배포, 의존성, 타입 안전성, 성능, 테스트, 유지보수성
- 방식: 정적 코드 리뷰만 했다. **`pnpm install`, `tsc`, `vite build`, 확장 로드 같은 실행 검증은 하지 않았다.** 그래서 런타임 동작과 타입체크 통과 여부는 직접 확인하지 못했다. 각 항목에 "확인됨(코드 근거)"과 "미확인"을 나눠 표시했다.
- 읽기 전용으로 쓴 외부 조회: `gh release list` (아래 §6 참고)

---

## 0. 요약

| 등급 | 건수 | 핵심 |
|---|---|---|
| P0 | 1 | 여러 새 탭에서 localStorage 덮어쓰기로 데이터가 조용히 사라짐 |
| P1 | 5 | MV3 CSP 때문에 라이트 테마가 유지되지 않음 / 진행률 계산 이중화·반전 / 주간↔연간 동기화 고아 데이터 / 삭제 버튼 색상 클래스 미생성 / 스토어 버전·마이그레이션 부재 |
| P2 | 다수 | 성능(셀 단위 전체 필터, 셀별 스토어 구독), 휠 줌 버그, 연도 경계, CI/버전 불일치, 죽은 코드, 테스트 없음 |

---

## 1. P0

### P0-1. 여러 탭에서 쓰면 마지막에 저장한 탭이 다른 탭의 기록을 덮어씀 (데이터 손실)
- **확인됨(코드 근거)**
  - 세 영속 스토어 모두 `persist`의 기본 설정만 쓴다. 배열 전체를 키 하나에 직렬화한다: `src/stores/goalStore.ts:58-60` (`yearly-todo-goals`), `src/stores/todoStore.ts:67-69` (`yearly-todo-todos`), `src/stores/weekTaskStore.ts:51` (`pixelog-week-tasks`).
  - 코드 어디에도 `storage` 이벤트 리스너나 `persist.rehydrate()` 호출이 없다(`grep` 결과 없음). 각 탭은 열린 시점의 메모리 상태를 그대로 들고 있다.
- **시나리오**: 탭 A를 9시에 열어 둔다 → 10시에 탭 B를 열고 기록 3건을 추가한다 → A로 돌아가 1건을 추가한다. 이때 A가 가진 오래된 `todos` 배열 + 1건이 키 전체를 덮어써서 B에서 쓴 3건이 사라진다. 새 탭 확장은 여러 탭을 동시에 띄워 두는 게 기본 사용 패턴이라 실제로 자주 일어날 가능성이 높다.
- **미확인**: 실제 브라우저에서 재현은 하지 않았다.
- **방향(구현하지 않음)**: `window.addEventListener('storage', …)`에서 각 스토어의 `persist.rehydrate()`를 부르거나, `chrome.storage.local` + `onChanged`로 옮긴다. 그리고 레코드 단위로 병합한다.

---

## 2. P1

### P1-1. MV3 CSP가 인라인 테마 스크립트를 막아서 라이트 모드가 새로고침 후 유지되지 않음
- **확인됨(코드 근거)**
  - `index.html:2`에 `<html class="dark">`가 하드코딩되어 있다.
  - 테마를 바로잡는 로직은 `index.html:12-18`의 **인라인 `<script>`**뿐이다. MV3 확장 페이지의 CSP는 `script-src 'self'`가 최소값이고 인라인 스크립트를 허용하도록 완화할 수 없다. Vite도 module이 아닌 인라인 스크립트는 그대로 남긴다.
  - `src/stores/uiStore.ts:46`은 `theme`을 localStorage에서 읽기만 하고 `documentElement` 클래스에는 적용하지 않는다. 클래스는 `toggleTheme` 안에서만 바뀐다(`uiStore.ts:93`).
- **결과(추론)**: 라이트를 선택한 사용자가 새 탭을 열면 화면은 다크로 뜨는데 스토어 값은 `light`라서 아이콘이 반대로 표시된다. 한 번 토글하면 `dark`로 저장된다. 개발 서버(`pnpm dev`)에서는 CSP가 없어서 정상처럼 보이니 놓치기 쉽다.
- **미확인**: 확장으로 로드해 콘솔의 CSP 위반 로그를 직접 보지는 않았다.
- **관련**: `index.html:8-9`에서 Pretendard CSS를 jsDelivr CDN으로 불러온다. 오프라인 새 탭에서는 폰트가 없어지고, 매 새 탭마다 외부로 요청이 나간다. 번들에 포함하는 쪽을 권장한다.

### P1-2. 목표 진행률이 두 군데서 따로 계산되고, 한쪽은 부호가 반대
- **확인됨(코드 근거)**
  - 표시 값은 `src/components/goals/GoalItem.tsx:17-20`의 `todoSum || goal.currentValue`다. `todoSum`은 **완료 여부와 상관없이** 모든 todo의 `value`를 더한다. 그래서 체크박스가 진행률에 영향을 주지 않는다.
  - `src/components/todos/TodoItem.tsx:21-23`: `toggleComplete` 전의 `todo.completed`를 기준으로 `delta = completed ? +value : -value`를 계산한다. **완료하면 값이 빠지고 완료를 해제하면 더해진다(반전).** 게다가 `Math.max(0, …)` 클램프(`goalStore.ts:48`) 때문에 값이 비대칭으로 어긋난다.
  - `todoSum`이 0이 아니면 위의 `goal.currentValue`는 화면에 나오지 않는다. 그래서 버그가 가려져 있다가 todoSum이 0이 되는 순간 엉뚱한 값이 보인다.
- **방향**: `currentValue`를 영속 필드에서 빼고 todo에서 파생해 계산한다. 완료된 것만 셀지는 제품에서 결정할 일이다.

### P1-3. 주간 태스크와 연간 todo 동기화가 고아 레코드를 만듦
- **확인됨(코드 근거)** `src/components/week/WeekTaskItem.tsx`
  - 완료 시 `value: 1`인 todo를 새로 만든다(`:43`). 목표 단위가 km면 "1km"로 집계되어 의미가 맞지 않는다.
  - 연결된 todo를 ID가 아니라 `goalId + date + content + completed`로 찾는다(`:29-34`). 내용이 같은 todo가 있으면 엉뚱한 것을 지운다.
  - 완료된 태스크를 다른 날짜로 드래그하거나(`WeekDayColumn.tsx:34-35` → `assignDate`) "해제"하면(`:24-26`) 이전 날짜의 todo가 남는다. 이후 완료를 해제하면 `task.date`가 바뀌었거나 null이라 찾지 못해 영구 고아가 된다.
  - 목표를 삭제할 때 todo만 지우고(`GoalForm.tsx:78-79`) `weekTask.goalId`는 정리하지 않는다. 그 뒤에 해당 태스크를 완료하면 존재하지 않는 목표의 todo가 생긴다.
  - 세 스토어가 서로의 액션을 컴포넌트 안에서 직접 순서대로 부른다. 원자성이 없어서, 앞에서 말한 할당량 초과 같은 예외가 중간에 나면 절반만 반영된다.
- **방향**: `WeekTask`에 `linkedTodoId`를 두고, 교차 스토어 연산을 스토어 계층의 한 액션(또는 단일 스토어)으로 모은다.

### P1-4. `destructive` 색상이 Tailwind 설정에 없어서 삭제 버튼 스타일이 생성되지 않음
- **확인됨(코드 근거)**: `tailwind.config.js`의 `theme.extend.colors`에 `destructive`가 없다. CSS 변수는 `src/index.css:21-22,44-45`에 정의되어 있다. 그래서 `bg-destructive`(`src/components/ui/button.tsx:12`), `text-destructive`·`hover:bg-destructive/20`(`TodoItem.tsx:80-82`, `WeekTaskItem.tsx:115-117`)은 유틸리티가 만들어지지 않는다. 목표 삭제 버튼과 확인 버튼(`GoalForm.tsx:135`, `:163`)이 위험 액션처럼 보이지 않는다.
- 같은 종류: `WeekTaskItem.tsx:82`의 `w-4.5 h-4.5`는 Tailwind 3 기본 스케일에 없다. `TodoForm.tsx:72`의 `ringColor`는 CSS 속성이 아니어서 아무 효과가 없다.
- **미확인**: 빌드된 CSS를 직접 보지는 않았다(빌드 안 함).

### P1-5. 영속 데이터에 버전·마이그레이션·검증이 없음
- **확인됨**: 세 `persist` 설정 모두 `version`/`migrate`가 없다(위 §1 라인). 키 이름도 `yearly-todo-*`와 `pixelog-*`로 섞여 있다. 하이드레이션한 데이터에 런타임 스키마 검증이 없다. 테마 값도 `as Theme` 캐스트만 한다(`uiStore.ts:46`).
- **리스크**: 이미 웹스토어에 1.0.1로 배포됐다(`public/manifest.json:4`). 다음에 `Goal`/`Todo` 형태를 바꾸면 기존 사용자 데이터를 깨뜨리지 않고 옮길 수단이 없다. P1-2를 고치는 순간(예: `currentValue` 제거) 바로 필요해진다.
- **용량/손상(미확인, zustand 4.5 동작 지식 기반)**: `localStorage.setItem`의 `QuotaExceededError`를 잡는 코드가 없다. 메모리 상태는 바뀌었는데 저장은 실패하는 불일치가 생길 수 있다. JSON이 손상되면 기본값(빈 배열)으로 하이드레이션되고, 다음 저장 때 원본을 덮어쓴다. todo 1건은 약 200B라서 5MB 한도에 닿으려면 수만 건이 필요하다. 그래서 용량 자체는 현실적인 위험이 낮다. 다만 내보내기/백업 기능이 전혀 없으니 손상되면 복구할 길이 없다.

---

## 3. P2

### 성능 (그리드 렌더링)
- **확인됨**: `MonthRow.tsx:37-39`가 셀마다 `todos` 전체를 `filter`한다. 372셀 × N건이라 todo 2,000건이면 렌더 1회에 약 74만 번 비교한다. 또 `DayCell.tsx:55,90`이 todo마다 `goals.find`를 한다. 날짜별 Map을 한 번만 만들면 해결된다.
- **확인됨**: `YearGrid.tsx:14`는 todo를 연도로 거르지 않고 전 기간을 그대로 넘긴다.
- **확인됨**: 모든 컴포넌트가 selector 없이 `useUIStore()`로 스토어 전체를 구독한다. 예: `DayCell.tsx:22` × 372셀, `useGridZoom.ts:5`. 사이드바 리사이즈 중 `mousemove` 이벤트마다(`Sidebar.tsx:17`) `sidebarWidth`가 바뀌고 그리드 전체가 다시 렌더된다. 휠 줌도 틱마다 전체를 다시 렌더한다. `memo`도 쓰지 않는다.
- **미확인**: 실제 프로파일링 수치는 없다.

### 휠 줌
- **확인됨**: `useGridZoom.ts:20-24` — React의 `onWheel`은 passive로 등록되기 때문에 `e.preventDefault()`가 무시되고 콘솔 경고가 날 수 있다(미확인). `deltaY === 0`인 순수 가로 스크롤(트랙패드)도 `+0.1` 줌인으로 처리된다. 세로 휠은 항상 줌으로 쓰이고 스크롤로는 쓸 수 없다.

### 날짜 / 윤년 / 연도 경계
- **확인됨(정상)**: `getDaysInMonth`는 `new Date(y, m+1, 0)`이라 윤년 2월 29일이 올바르다(`date.ts:1-3`). `getMonday`/`getWeekDates`는 로컬 시간 기준이고 `setDate` 오버플로로 월·연을 넘어가는 경우도 올바르다(`date.ts:34-51`). 날짜 문자열은 모두 로컬 `YYYY-MM-DD`라 일관된다. `createdAt`만 UTC ISO 문자열이지만 읽는 곳이 없다.
- **확인됨(문제)**: `currentYear`와 `currentWeekStart`는 모듈이 로드될 때 한 번만 계산된다(`uiStore.ts:40,48`). 탭을 12월 31일에서 1월 1일로 넘어가도록 열어 두면 이전 연도가 계속 보인다. `isToday`도 다시 렌더될 때만 갱신된다.
- **확인됨(문제)**: 주간 사이드바는 목표 연도를 **월요일의 연도**로 정한다(`WeekTaskSidebar.tsx:19-20`). 12/29~1/4 주에 2026년 목표를 2027-01-02에 붙이면 todo가 2027 날짜로 생긴다. 2027 연간 그리드는 `yearGoals`에서 그 목표를 찾지 못해 회색(`#888`)으로 표시하고 단위도 빠진다. 반대로 2026 `GoalItem` 합계에는 포함된다(`GoalItem.tsx:17-18`은 연도를 거르지 않음).
- **확인됨(경미)**: 선택된 목표 필터 `selectedGoalId`는 연도를 바꿔도 초기화되지 않는다.

### MV3 매니페스트 / 권한
- **확인됨(양호)**: `manifest_version: 3`이고 `permissions`가 없으며 `chrome_url_overrides.newtab`만 쓴다. 최소 권한이라 좋다.
- **확인됨(문제)**: 명시적 `content_security_policy`가 없다(기본값 적용 → P1-1). `public/icon.svg`는 어디서도 참조하지 않는다. favicon `pixelog_128.png`는 45KB로, 128px 아이콘(1.7KB)과 따로 존재한다.

### 빌드 / zip / 배포 파이프라인
- **확인됨**: `.github/workflows/release.yml`은 main에 push될 때마다 무조건 GitHub Release를 만든다. 태그는 `package.json` 버전(`1.0.0`, `package.json:4`)을 쓰는데 manifest는 `1.0.1`이다(`public/manifest.json:4`). 실제 릴리스 목록도 전부 `v1.0.0-N`이다(`gh release list`: v1.0.0-2 ~ v1.0.0-6, 최신 2026-02-23). 웹스토어 버전과 릴리스 태그를 대조할 수 없다.
- **확인됨**: `pnpm/action-setup@v2`가 `version: 8`인데 `pnpm-lock.yaml:1`은 `lockfileVersion: '9.0'`(pnpm 9 형식)이다. 릴리스가 생성된 걸 보면 빌드는 통과한 듯하지만, lockfile이 실제로 존중됐는지(재현 가능한 설치였는지)는 **미확인**이다. `softprops/action-gh-release@v1`, `action-setup@v2`는 구버전 액션이다.
- **확인됨**: CI에 타입체크 외의 검증(테스트·린트)이 없다. 빌드는 `tsc && vite build`다(`package.json:9`). manifest와 package 버전을 맞추는 단계도 없다.
- **확인됨**: 로컬 `zip` 스크립트(`package.json:10`)는 `zip` 바이너리와 POSIX 셸에 의존한다. README의 설치 절차(`README.md`)는 zip을 만든 다음 정작 `dist` 폴더를 로드하라고 해서 흐름이 어긋난다.

### 의존성 노후도 / 보안 (모두 미확인 — `pnpm audit` 미실행)
- lock 기준 해석 버전: react 18.3.1, zustand 4.5.7, vite 5.4.21, esbuild 0.21.5, typescript 5.9.3, tailwindcss 3.4.19, lucide-react 0.294.0.
- 메이저 기준으로 뒤처졌다(React 19, Zustand 5, Vite 6/7, Tailwind 4). `lucide-react@0.294`는 꽤 오래된 버전이다. esbuild 0.21.x에는 dev 서버 CORS 관련 공지가 알려져 있지만 dev 전용이고 배포물에는 영향이 없다고 판단한다(미확인).
- 런타임 공격 표면은 작다(외부 통신 없음, 권한 없음, 사용자 입력은 React 텍스트 노드로만 렌더). 인라인 `style`에 들어가는 목표 색상은 팔레트에서만 고른다(`constants/colors.ts`). 다만 하이드레이션 데이터를 검증하지 않아 localStorage가 변조되면 임의 문자열이 `backgroundColor`로 들어간다. CSS 문자열 주입이라 영향은 낮다.

### 타입 안전성
- `strict: true`이고 `noUnused*`가 켜져 있어 양호하다(`tsconfig.json`).
- `uiStore.ts:46`은 `as Theme` 캐스트만 한다. `main.tsx:6`의 `!` 단언, `YearGrid.tsx:23`의 CSS 변수 `as React.CSSProperties`는 무난하다.
- `updateGoal(id, Partial<Goal>)`은 `id`/`createdAt`까지 덮어쓸 수 있는 시그니처다(`goalStore.ts:9`).
- 런타임 검증이 없어서 영속 데이터에 대한 타입은 "희망 사항"일 뿐이다(P1-5).

### 테스트 부재
- **확인됨**: 테스트 파일, 테스트 러너, 관련 스크립트가 전혀 없다. 순수 함수(`utils/date.ts`)와 스토어 액션은 테스트하기 쉬운 대상이다. 특히 P1-2/P1-3의 동기화 로직과 연도 경계는 회귀 테스트가 필요하다.

### 죽은 코드 / 유지보수성
- **확인됨(미사용)**: `@radix-ui/react-popover` 의존성(`package.json:20`, src 사용 없음. README "기술 스택"에는 Popover라고 적혀 있음), `UIState` 타입(`types/index.ts:33-39`), `Goal.description`/`Goal.emoji`, `getGoalsByYear`/`getTodosByDate`/`getTodosByGoal`/`updateTodo`(스토어에만 있고 호출처 없음), `public/icon.svg`.
- **확인됨(중복)**: `DayCell.tsx:30-31`이 `setSelectedDate`를 부른 뒤 같은 일을 하는 `openTodoModal(date)`를 또 부른다. 사이드바 리사이즈 로직이 `Sidebar.tsx:10-40`과 `WeekTaskSidebar.tsx:31-60`에 똑같이 복붙되어 있다. 테마 토글 UI도 두 곳에 있다.
- **확인됨**: `GoalForm.tsx:32-41`의 `useEffect` 의존성에서 `resetForm`이 빠졌다(동작상 문제는 없음). `TodoForm`의 초기 목표 선택은 마운트 시점에만 정해진다(`TodoForm.tsx:22`).
- **확인됨**: README에는 주간 뷰 설명이 없다(`9e922d3`에서 추가된 기능).
- **확인됨**: `.claude/skills/react-best-practice/SKILL.md`가 저장소에 커밋되어 있다. 의도한 것인지 확인이 필요하다.

---

## 4. git 상태
- 커밋 11개, 브랜치는 main 하나, 작업 트리 clean. 마지막 커밋은 `c53a302`(2026-02-24, 웹스토어 아이콘 PNG 교체)로, 그 뒤 약 10개월 동안 커밋이 없다.
- 커밋 메시지에서 보이는 큰 변경은 주간 캘린더 추가(`9e922d3`, 스토어 1개와 컴포넌트 4개 추가)다. P1-3 동기화 문제는 이 커밋에서 들어왔다.

## 5. 검증하지 않은 것 (명시)
- `pnpm install` / `tsc` / `vite build` / `pnpm zip` 실행 안 함 → 타입체크 통과 여부, 번들 크기, 생성된 CSS에 `destructive`가 실제로 빠졌는지는 미확인.
- 크롬에 확장 로드 안 함 → CSP 위반, 휠 passive 경고, 멀티탭 덮어쓰기를 런타임에서 재현하지 않음.
- `pnpm audit` 등 취약점 DB 조회 안 함.
- GitHub Actions 실행 로그는 조회하지 않음(`gh run list` 출력이 비어 있었음). 릴리스 목록만 확인.

## 6. 권장 처리 순서
1. P0-1 멀티탭 동기화 (+ 내보내기/가져오기 백업)
2. P1-5 persist 버전 도입 → P1-2 진행률을 파생값으로 바꾸기 → P1-3 링크 ID 기반 동기화
3. P1-1 테마 초기화를 외부 모듈 스크립트로 옮기고 폰트 번들링
4. P1-4 Tailwind 색상 보강
5. 날짜 유틸·스토어 단위 테스트 도입, CI 버전 정합성 맞추기
6. 성능(날짜 인덱스 Map, selector 구독), 죽은 코드 정리
