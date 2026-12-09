# yebon-apps

예본이 쓰는 작은 웹앱 두 개를 GitHub Pages로 여는 공개 저장소입니다.
개인 비서실(`ridex0001/yebon-dex-office`)은 비공개 그대로 따로 있습니다.

| 앱 | 주소 | 설명 |
|---|---|---|
| 💬 우리 3D 단톡방 | https://ridex0001.github.io/yebon-apps/3d-room/ | 5인 3D 캐릭터 · 4가지 방 테마 · 제미나이 토론 |
| 🚗 EV5 내 차 어디? | https://ridex0001.github.io/yebon-apps/ev5-parking/ | 분홍 3D 주차장 · 층별 주차 기록 · 현위치·카카오맵 |

## 구조

```
index.html        두 앱으로 가는 안내 페이지
3d-room/          우리 3D 단톡방 (정적판: 저장은 브라우저 localStorage, AI 토론은 브라우저에서 Gemini 직접 호출)
ev5-parking/      EV5 주차앱 (PWA: manifest.json + sw.js 로 홈 화면 추가·오프라인 동작)
```

- 두 앱 모두 서버가 없습니다. 기록은 각 브라우저의 `localStorage`에만 남습니다.
- 3D 단톡방의 AI 토론은 ⚙️ 설정에서 구글 AI Studio(Gemini) 키를 넣어야 켜집니다. 키도 그 브라우저에만 저장됩니다.
- 주소에 `?key=발급키`를 붙여 열면 키를 한 번에 넣을 수 있습니다. 예: `.../3d-room/?key=AIza...`

## 고칠 때

`/workspace/repos/yebon-apps` 에서 파일을 고치고 `git push origin main` 하면 1~2분 뒤 Pages에 반영됩니다.
