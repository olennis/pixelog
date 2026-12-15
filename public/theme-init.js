// 첫 페인트 전에 테마 클래스를 맞춘다.
// MV3 확장 페이지 CSP(script-src 'self')는 인라인 스크립트를 막으므로 외부 파일로 둔다.
(function () {
  try {
    var light = localStorage.getItem('pixelog-theme') === 'light';
    document.documentElement.classList.toggle('dark', !light);
  } catch (e) {
    /* 저장소 접근 불가 시 기본(다크) 유지 */
  }
})();
