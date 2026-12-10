# yebon-apps

구예본(Yebon)의 포트폴리오 겸 미니앱 허브입니다. GitHub Pages로 열리는 공개 저장소예요.
개인 비서실(`ridex0001/yebon-dex-office`)은 비공개로 따로 있습니다.

- 대문(포트폴리오): https://ridex0001.github.io/yebon-apps/
- 가계부: https://ridex0001.github.io/yebon-apps/budget/
- EV5 내 차 어디?: https://ridex0001.github.io/yebon-apps/ev5-parking/
- 3D 치아 타이머: https://ridex0001.github.io/yebon-apps/tooth-timer/
- 이브이 양치 타이머: https://ridex0001.github.io/yebon-apps/eevee-timer/
- 우리 3D 단톡방: https://ridex0001.github.io/yebon-apps/3d-room/

## 구조

```
index.html        포트폴리오 (사이드 프로필 + 벤토 카드 + 카테고리 필터)
styles.css        포트폴리오 스타일
app.js            카드 데이터(DEFAULT_DATA) · 상세 모달 · 관리자 모드
assets/           프로필 아바타와 3D 아이콘 (jpg)
budget/           나만의 가계부 & 다이어리 (PWA, localStorage)
ev5-parking/      EV5 주차 앱 (PWA)
tooth-timer/      3D 치아 양치 타이머
eevee-timer/      이브이 양치 타이머
3d-room/          우리 3D 단톡방 (Gemini 키는 설정에서)
```

## 관리자 모드

포트폴리오 오른쪽 아래 **⚙ 관리자 모드** → 확인을 누르면 편집 화면이 열립니다.

- 프로필(이름·소개·태그·연락처), 카테고리(추가·이름 변경·삭제), 카드(추가·수정·삭제·카테고리 이동)를 고칠 수 있어요.
- 변경 내용은 **그 브라우저의 localStorage**에만 저장됩니다. 방문자 화면과 다른 기기에는 영향이 없어요.
- **설정 내보내기**로 JSON을 복사·저장해 두고, **기본값 복원**으로 처음 상태로 되돌릴 수 있습니다.
- 기본값을 바꿔 모두에게 보이게 하려면 `app.js`의 `DEFAULT_DATA`를 고쳐 커밋하면 됩니다.

## 고칠 때

`/workspace/repos/yebon-apps` 에서 파일을 고치고 `git push origin main` 하면 1~2분 뒤 Pages에 반영됩니다.
가계부를 새 버전으로 올릴 때는 `budget/sw.js`의 `CACHE` 이름(`yebon-budget-v3`)을 한 단계 올리면 확실히 갱신됩니다.
