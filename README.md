# 마스토덱

여러 마스토돈 계정을 한 화면에서 나란히 보는 웹 덱입니다.

**열기:** https://sio8610-blip.github.io/mastodeck/
**소개·개인정보 안내:** https://sio8610-blip.github.io/mastodeck/about.html

- 계정별 컬럼(홈, 댓글, 답장 안 한 댓글, DM)과 모든 계정 통합 컬럼
- 실시간 업데이트, 여러 계정으로 글쓰기, 다른 계정으로 부스트·좋아요
- 프로필과 팔로워 목록(게시물 수, 최근 활동)
- 휴대폰 화면, 홈 화면에 추가, 푸시 알림

## 개인정보

서버가 없습니다. 로그인 토큰과 설정은 브라우저(localStorage)에만 저장되고, 앱은 여러분의 마스토돈 서버와만 통신합니다. 자세한 내용은 [개인정보 안내](https://sio8610-blip.github.io/mastodeck/about.html#privacy)를 보세요.

## 구조

빌드 과정 없는 정적 파일입니다.

| 파일 | 내용 |
|---|---|
| `index.html` | 화면과 스타일, 보안 정책(CSP) |
| `app.js` | 앱 동작 전체 |
| `sw.js` | 푸시 알림을 띄우는 서비스 워커 |
| `about.html` | 소개·개인정보 안내 |
| `manifest.json`, `icon-*.png` | 홈 화면 앱 정보 |

새 버전을 올릴 때는 `index.html`의 `<meta name="build">` 값과 `app.js?v=` 값을 같이 올립니다. 열려 있는 앱이 이 값을 보고 새 버전으로 바뀝니다.

마스토덱은 비공식 앱이며 Mastodon gGmbH와 관계가 없습니다.
