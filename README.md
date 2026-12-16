# Pixel Log

연간 목표 달성을 시각적으로 추적하는 크롬 익스텐션입니다.

**설치**: [Chrome 웹 스토어에서 설치하기](https://chromewebstore.google.com/detail/ecljfjafnpognfonoaahigmlhdjdnhci)

## 주요 기능

- **연간 픽셀 그리드**: 12개월 × 31일. 한 일을 날짜 칸에 기록하면 칸이 목표 색으로 채워집니다
- **진행률 = 기록 합**: 단위가 있는 목표는 기록 수치의 합, 없는 목표는 기록 횟수
- **주간 뷰**: 계획(태스크)을 날짜에 배치하고, 목표에 연결된 태스크를 완료하면 연간 기록이 생깁니다
- **새해 이어가기**: 새해 첫 진입 시 작년 목표를 골라 올해 목표로 복제 (진행률 0부터)
- **백업**: 사이드바 하단에서 JSON 내보내기/가져오기
- **다크/라이트 모드**, **Ctrl/⌘ + 휠 줌**, 키보드 그리드 이동(방향키 + Enter)
- **로컬 저장**: 모든 데이터는 브라우저 localStorage(`pixelog-data`)에 저장. 여러 탭에서 동시에 써도 서로 덮어쓰지 않습니다

## 설치 방법

### 개발 환경

```bash
# 의존성 설치
pnpm install

# 개발 서버 실행
pnpm dev

# 테스트
pnpm test

# 빌드
pnpm build

# 빌드 + zip 생성
pnpm zip
```

### 크롬 익스텐션으로 설치

1. `pnpm build` 실행하여 `dist` 생성 (웹스토어 업로드용 zip은 `pnpm zip`)
2. 크롬에서 `chrome://extensions` 접속
3. 우측 상단 "개발자 모드" 활성화
4. "압축해제된 확장 프로그램을 로드합니다" 클릭
5. `dist` 폴더 선택

설치 후 새 탭을 열면 Pixel Log가 표시됩니다.

## 기술 스택

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Zustand (상태 관리)
- Radix UI (Dialog)
- Vitest (테스트)

## 라이선스

MIT
