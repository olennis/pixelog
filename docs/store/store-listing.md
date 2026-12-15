# Pixel Log — Chrome 웹스토어 등록 문구

> 기준 코드: main `3d5b6a8` (v1.1.0). 2026-12-15 작성.
> 아래 "사실"은 코드에서 확인한 내용이다. 빌드나 실행으로 확인하지는 않았다. 웹스토어 대시보드의 필드명과 정책은 작성 시점의 일반 지식에 따른 것으로, 제출할 때 화면과 대조해야 한다 **[미확인]**.

## 0. 근거가 된 코드 사실

| 항목 | 사실 | 근거 |
|---|---|---|
| 권한 | `permissions`, `host_permissions`, `optional_permissions`가 모두 없다 | `public/manifest.json` |
| 새 탭 대체 | `chrome_url_overrides.newtab = index.html` | `public/manifest.json` |
| 저장소 | 브라우저 `localStorage`만 사용한다. 키: `pixelog-data`(본 데이터), `pixelog-theme`(테마), `pixelog-backup-*`(가져오기 전·손상 시 자동 백업), 구버전 키 `yearly-todo-goals`/`yearly-todo-todos`/`pixelog-week-tasks`(마이그레이션 후에도 원본 보존) | `src/stores/dataStore.ts:16-22, 50, 488`, `src/stores/uiStore.ts:7` |
| 네트워크 | 소스에 `fetch`/`XMLHttpRequest`/외부 URL이 없다. 외부 폰트 CDN은 v1.1.0에서 제거되었다 | `index.html`, `src/` grep 결과 |
| 원격 코드 | 외부 스크립트가 없다. 테마 스크립트도 패키지 안의 `public/theme-init.js`다 | `index.html:8` |
| 내보내기 | Blob → `<a download>`로 사용자 기기에 JSON 파일을 저장한다 | `src/components/layout/SidebarFooter.tsx:26-38` |
| 가져오기 | 사용자가 고른 파일을 `file.text()`로 읽는다. 적용 전에 현재 데이터를 로컬 백업 키에 저장한다 | `SidebarFooter.tsx:41-67` |
| 언어 | UI가 한국어 하드코딩이고 `_locales`/`default_locale`이 없다 | `public/manifest.json` |

---

## 1. 짧은 설명 (Summary, 132자 이내)

> ⚠️ 스토어의 짧은 설명은 **`manifest.json`의 `description` 값이 그대로 쓰인다** [미확인: 대시보드에서 확인]. 현재 값은 `"연간 목표 달성 트래커"`(12자)다. 아래 문구를 쓰려면 개발 쪽에서 manifest를 바꾸고 다시 빌드해야 한다. 이번 패스는 문서만 쓰므로 코드는 바꾸지 않았다. → 체크리스트 0단계의 결정 항목 참고.

**한국어 (71자)**
```
연간 목표를 12개월×31일 픽셀 그리드에 기록하는 새 탭. 한 해의 달성을 한눈에 보고, 데이터는 내 브라우저에만 저장됩니다.
```

**English (130 chars)**
```
Track yearly goals on a 12×31 pixel grid in your new tab. Log what you did each day and see your year at a glance. Stored locally.
```

글자 수는 Python `len()`(유니코드 코드포인트 기준)으로 셌다. `×`는 1자다.

> 영어 문구를 별도 언어로 노출하려면 `_locales/en`, `_locales/ko`와 `default_locale`이 필요하다 [미확인]. 그 전까지는 **한국어를 단일 기본 언어로** 등록하고, 영어는 상세 설명 하단에 병기하는 방식을 권한다.

---

## 2. 상세 설명 (Description)

대시보드의 "설명" 칸에 아래 블록을 **통째로** 붙여 넣는다(한국어 → 영어 순서).

```
Pixel Log — 한 해를 한 화면에 담는 목표 기록장

새 탭을 열 때마다 올해의 12개월 × 31일 그리드가 보입니다.
오늘 한 일을 날짜 칸에 기록하면 그 칸이 목표 색으로 채워지고,
한 해가 쌓여 가는 모습을 한눈에 볼 수 있습니다.

■ 주요 기능
• 연간 픽셀 그리드: 12개월 × 31일, 기록한 날은 목표 색으로 채워짐
• 목표별 진행률: 단위가 있는 목표(예: 1000km 달리기)는 기록 수치의 합, 단위가 없는 목표는 기록 횟수로 계산
• 기록 수정과 삭제 되돌리기(Undo)
• 주간 뷰: 할 일을 날짜에 끌어다 놓고, 목표에 연결된 일을 완료하면 연간 그리드에 자동 기록
• 새해 이어가기: 새해 첫 진입 시 작년 목표를 골라 올해 목표로 복제
• JSON 백업: 내보내기 / 가져오기
• 다크 / 라이트 모드, Ctrl(⌘) + 휠 확대, 방향키 + Enter 키보드 이동

■ 사용법
1. 설치 후 새 탭을 엽니다.
2. 왼쪽 사이드바에서 목표를 추가합니다(이름, 색, 선택적으로 목표 수치와 단위).
3. 그리드에서 날짜 칸을 클릭하고 그날 한 일을 기록합니다.
4. 사이드바에서 목표별 진행률을 확인합니다.
5. 정기적으로 사이드바 하단의 "내보내기"로 백업 파일을 저장해 두세요.

■ 새 탭을 대체합니다
이 확장 프로그램은 Chrome의 새 탭 페이지를 Pixel Log 화면으로 바꿉니다.
설치 후 Chrome이 "변경사항을 유지할지" 물으면 "유지"를 선택해야 계속 사용할 수 있습니다.
원래 새 탭으로 돌아가려면 확장 프로그램을 끄거나 삭제하면 됩니다.

■ 데이터는 내 기기에만 저장됩니다
• 모든 기록은 이 브라우저의 로컬 저장소(localStorage)에만 저장됩니다.
• 회원가입, 로그인, 서버, 분석 도구, 광고가 없으며 어떤 데이터도 외부로 전송하지 않습니다.
• 기기·브라우저 간 자동 동기화는 지원하지 않습니다. 다른 기기로 옮기려면 내보내기/가져오기를 사용하세요.
• 확장 프로그램을 삭제하면 저장된 데이터도 함께 삭제됩니다. 삭제 전에 꼭 내보내기로 백업하세요.
• 요구하는 권한이 없습니다.

개인정보처리방침: https://github.com/olennis/pixelog/blob/main/docs/privacy-policy.md
문의: olennis0217@gmail.com

────────────────────────

Pixel Log — your whole year on one screen

Every new tab shows this year as a 12-month × 31-day grid.
Log what you did on a day and that cell fills with your goal's color,
so you can watch your year add up at a glance.

■ Features
• Yearly pixel grid: 12 months × 31 days; logged days fill with the goal's color
• Goal progress: sum of logged values for goals with a unit (e.g. "Run 1000 km"), or number of logs for goals without one
• Edit logs, undo deletions
• Weekly view: drag tasks onto days; completing a task linked to a goal adds a log to the yearly grid
• New-year carry-over: on your first visit of the year, pick last year's goals to copy into the new year
• JSON backup: export / import
• Dark / light mode, Ctrl(⌘) + wheel zoom, arrow keys + Enter navigation

■ How to use
1. Install and open a new tab.
2. Add a goal in the left sidebar (name, color, optional target and unit).
3. Click a day cell and log what you did.
4. Check each goal's progress in the sidebar.
5. Export a backup file regularly from the bottom of the sidebar.

■ Replaces your New Tab page
This extension replaces Chrome's New Tab page with Pixel Log.
If Chrome asks whether to keep the change, choose "Keep it".
To get the default New Tab back, disable or remove the extension.

■ Your data stays on your device
• Everything is stored only in this browser's local storage (localStorage).
• No account, no server, no analytics, no ads. Nothing is ever sent anywhere.
• No automatic sync across devices or browsers. Use export/import to move your data.
• Removing the extension deletes its data. Export a backup first.
• Requests no permissions.

Note: the user interface is currently in Korean only.

Privacy policy: https://github.com/olennis/pixelog/blob/main/docs/privacy-policy.md
Contact: olennis0217@gmail.com
```

> "UI는 한국어만 지원" 문구는 영어권 사용자가 설치 후 실망하는 것을 막기 위한 것이다. 다국어를 지원하면 지운다.

---

## 3. 카테고리

- **추천: 생산성(Productivity) → 하위 "워크플로 및 계획(Workflow & Planning)"** [미확인: 현재 대시보드의 카테고리 체계와 대조 필요]
  - 이유: 핵심 기능이 목표 설정, 일별 기록, 주간 계획이다. 사용자도 "goal tracker / habit tracker / planner"로 검색한다. 새 탭 대체는 *형태*일 뿐 *목적*이 아니다.
- 대안: 생산성 → "도구(Tools)". 위 하위 카테고리가 없으면 이것을 쓴다.
- 비추천: "라이프스타일(Lifestyle)"이나 "기타". 경쟁 습관 트래커와 비교되는 검색 맥락에서 빠지게 된다.

---

## 4. 단일 목적 (Single purpose)

대시보드 "개인정보 보호" 탭의 단일 목적 칸에 붙여 넣는다.

**한국어**
```
새 탭 페이지를 연간 목표 기록 그리드로 대체하여, 사용자가 연간 목표를 만들고 날짜별 활동을 기록하며 진행 상황을 한눈에 확인하도록 돕습니다.
```

**English (대시보드는 영어 입력 권장)**
```
Pixel Log replaces the New Tab page with a yearly goal grid where users create yearly goals, log daily activities toward them, and view their progress at a glance.
```

---

## 5. 권한 선언

- **요청 권한: 없음.** `manifest.json`에 `permissions`, `host_permissions`, `optional_permissions`가 없다.
- `chrome_url_overrides.newtab`은 권한이 아니라 매니페스트 키다. 대시보드가 사유를 물으면 아래 문장을 쓴다.

**권한 사유 (권한 칸이 나타나지 않으면 비워 둔다)**
```
No permissions are requested. The extension only overrides the New Tab page (chrome_url_overrides) to show the user's yearly goal grid. All data is stored in the extension page's localStorage; no Chrome APIs, host access, or network requests are used.
```

> 백업 내보내기는 Blob + `<a download>`, 가져오기는 `<input type="file">`을 쓰므로 `downloads`나 `storage` 권한 없이 동작한다 (`SidebarFooter.tsx:26-67`). 앞으로 `chrome.storage`나 동기화 기능을 넣으면 이 섹션과 개인정보 답변을 반드시 함께 고쳐야 한다.

---

## 6. 개인정보 보호 탭 답변안

| 대시보드 항목 | 선택/입력값 | 근거 |
|---|---|---|
| 단일 목적 설명 | §4 영어 문장 | — |
| 권한 사유 | 해당 없음 (권한 없음). 칸이 있으면 §5 문장 | `manifest.json` |
| **원격 코드 사용 여부** | **"아니요, 원격 코드를 사용하지 않습니다 (No, I am not using remote code)"** | 외부 `<script>`·`eval`·CDN 없음, `theme-init.js`는 패키지 포함 (`index.html:8`) |
| **데이터 사용 — 수집 항목** | **아무 항목도 체크하지 않음** (개인 식별 정보, 건강 정보, 금융·결제 정보, 인증 정보, 개인 커뮤니케이션, 위치, 웹 기록, 사용자 활동, 웹사이트 콘텐츠 → 모두 미체크) | 데이터가 기기 밖으로 나가지 않는다. 목표 기록(예: 달리기 km)은 사용자 기기에만 머물고 개발자가 받지 않는다 |
| 인증 1: 승인된 사용 사례 외 판매·전송하지 않음 | ✅ 체크 | 전송 자체가 없음 |
| 인증 2: 핵심 기능과 무관한 목적으로 사용·전송하지 않음 | ✅ 체크 | 동일 |
| 인증 3: 신용도 판단·대출 목적으로 사용·전송하지 않음 | ✅ 체크 | 동일 |
| **개인정보처리방침 URL** | `https://github.com/olennis/pixelog/blob/main/docs/privacy-policy.md` | — |

**"건강 정보" 항목 판단 메모**: 사용자가 운동 기록을 적을 수는 있다. 하지만 Chrome 웹스토어의 데이터 공개 항목은 *개발자가 수집·전송하는* 데이터를 묻는다 [미확인: 정책 원문 재확인 권장]. 로컬에만 저장되고 개발자가 접근할 수 없으므로 "미체크"가 맞다고 판단한다. 심사에서 문의가 오면 "데이터는 사용자 기기의 localStorage에만 저장되며 외부로 전송되지 않는다"고 답한다.
