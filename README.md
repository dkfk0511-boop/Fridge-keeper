# 냉장고지기

보관기한 알림 + 영수증 인식 냉장고 관리 웹앱 (PWA)

## 이 프로젝트가 바뀐 점 (Claude.ai 아티팩트 버전 대비)

- `window.storage` → 브라우저 `localStorage` (데이터가 이 기기의 브라우저에 저장됨)
- Claude API 직접 호출 → `/api/parse-receipt` 서버리스 함수를 통한 프록시 호출 (API 키를 브라우저에 노출하지 않음)
- 로컬 OCR(Tesseract.js) → CDN 우회 로딩 대신 정식 npm 패키지로 설치
- PWA 매니페스트 + 아이콘 추가 (홈 화면에 추가 시 전용 아이콘/스플래시로 실행)

## 1. 로컬에서 실행해보기

```bash
npm install
npm run dev
```

터미널에 뜨는 주소(보통 http://localhost:5173)를 브라우저로 열면 UI 확인 가능합니다.
단, 로컬 실행 중에는 `/api/parse-receipt`가 없어서 영수증 인식(AI)은 동작하지 않고,
텍스트 붙여넣기의 로컬 사전 인식과 UI는 정상 동작합니다.

## 2. Vercel에 배포하기 (추천 — 서버리스 함수가 그대로 붙습니다)

1. [vercel.com](https://vercel.com) 가입 (GitHub 계정으로 가능)
2. 이 폴더를 GitHub 저장소로 올리기
   ```bash
   git init
   git add .
   git commit -m "init"
   git remote add origin <내 GitHub 저장소 주소>
   git push -u origin main
   ```
3. Vercel 대시보드 → **Add New Project** → 방금 올린 저장소 선택 → **Deploy**
   (Framework Preset은 Vite로 자동 인식됩니다)
4. 배포 완료 후 **Project Settings → Environment Variables**로 이동해서 추가:
   - Key: `ANTHROPIC_API_KEY`
   - Value: [console.anthropic.com](https://console.anthropic.com)에서 발급받은 본인 API 키
5. 환경 변수 등록 후 **Deployments → 우측 "..." → Redeploy** (환경 변수는 재배포해야 반영됩니다)
6. 발급된 주소(예: `https://fridge-keeper.vercel.app`)로 접속해서 확인

## 3. 아이폰 홈 화면에 앱처럼 추가하기

1. 위에서 배포한 주소를 아이폰 **Safari**로 열기
2. 하단 공유 버튼 → **홈 화면에 추가**
3. 이제 주소창 없이, 전용 아이콘으로 실행되는 진짜 PWA 앱이 됩니다

## 4. API 키 관련 주의사항

- `ANTHROPIC_API_KEY`는 절대 `src/` 코드나 GitHub 저장소에 직접 적지 마세요. 반드시 Vercel의
  Environment Variables 기능으로만 등록해야 안전합니다 (이 프로젝트는 이미 그렇게 구성되어 있습니다).
- Claude API는 사용량에 따라 과금됩니다. 요금은 https://console.anthropic.com 에서 확인 가능합니다.
- 비용을 낮추고 싶다면 `src/App.jsx`에서 `model: "claude-sonnet-5"` 부분을
  `model: "claude-haiku-4-5-20251001"`로 바꾸면 더 저렴하고 빠르게 동작합니다 (정확도는 약간 낮아질 수 있음).

## 5. 폴더 구조

```
fridge-keeper-app/
├── api/
│   └── parse-receipt.js   # Claude API 프록시 (서버리스 함수)
├── public/
│   ├── icon-192.png
│   └── icon-512.png
├── src/
│   ├── App.jsx            # 앱 전체 로직/화면
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js         # PWA 매니페스트 설정 포함
```

## 6. 알려진 제한사항

- 예약 푸시 알림(예: "폐기 하루 전 알림")은 PWA만으로는 아이폰에서 제한적입니다.
  완전한 백그라운드 알림이 필요하면 Capacitor로 감싸서 네이티브 앱으로 만드는 것을 추천합니다.
- 로컬 OCR(Tesseract.js)은 한글 인식 정확도가 Claude Vision보다 낮습니다. 정확도가
  중요하면 텍스트 붙여넣기 방식을 우선 사용하세요.
