# 2026 금융·세금 계산기 (money-calc-hub)

2026년 기준 세법·보험료율·금융 규제를 반영한 정적 계산기 5종입니다.
서버·빌드 도구·외부 라이브러리 없이 HTML/CSS/JS만으로 동작하며, GitHub Pages에 그대로 올릴 수 있습니다.

## 계산기

| 페이지 | 내용 |
| --- | --- |
| `salary.html` | 2026 연봉 실수령액 (4대보험·근로소득세·지방소득세·비과세 식대) |
| `yearend.html` | 2026 연말정산 계산기 — 자녀세액공제·신용/체크카드 소득공제·보육수당 비과세·월세·예체능 학원비·고향사랑기부금·표준세액공제 택일 자동 선택, 사례 페이지 프리필(`?gross=&children=`) 지원 |
| `loan.html` | 주담대 DSR·월 상환액·대출 한도 (원리금균등/원금균등, 스트레스 DSR) |
| `fee.html` | 전월세 중개보수·부가세·중도해지 안분·묵시적 갱신 |
| `dividend.html` | 배당소득세 15.4%, 금융소득종합과세, 고배당기업 분리과세 |

## 배포 (GitHub Pages)

1. 저장소를 만듭니다.
   ```bash
   gh repo create <계정>/money-calc-hub --public --source=. --remote=origin --push
   ```
2. 저장소 → Settings → Pages → Source를 **Deploy from a branch**, Branch를 `main` / `/ (root)`로 저장합니다.
3. 1~2분 뒤 `https://<계정>.github.io/money-calc-hub/` 에서 열립니다.

웹 UI로도 됩니다: 새 저장소 생성 → 이 폴더의 파일 전체 업로드 → Settings → Pages에서 `main` 브랜치 선택.

### 주소를 바꿀 때

`index.html` 등 모든 HTML의 `<link rel="canonical">`, `og:url`, `og:image`, `sitemap.xml`, `robots.txt`에 들어 있는
`https://lov2hj.github.io/money-calc-hub/` 를 새 주소로 바꿔 주세요. 검색엔진 중복 색인을 막기 위한 표준 URL입니다.

## 파일 구조

```
index.html            허브
salary.html · yearend.html · loan.html · fee.html · dividend.html
about.html · privacy.html · 404.html
favicon.svg
robots.txt · sitemap.xml
assets/css/style.css
assets/js/calc-core.js      계산 엔진 (2026 요율·세율·공제식)
assets/js/common.js         테마·메뉴·입력 칩·복사
assets/js/page-*.js         페이지별 UI 바인딩
```

## 요율·세법을 갱신할 때

- 보험료율·상하한: `assets/js/calc-core.js` 의 `INS`
- 소득세율·근로소득공제·세액공제: 같은 파일의 `BRACKETS`, `earnedDeduction`, `earnedCredit`
- 자녀세액공제 나이 기준: `childEligible` (2026년은 9세 이상, 2017년생 제외)
- 카드 소득공제 한도·공제율: `cardDeduction`
- 중개보수 요율: `brokerRate`
- 스트레스 금리 선택지: `loan.html` 의 `#loan-stress` 옵션
- 각 페이지 상단·하단의 기준일 문구도 함께 수정하세요.

## 광고(AdSense)

각 페이지의 `<div class="ad-slot">` 자리에 승인 후 받은 광고 코드를 넣으면 됩니다. 슬롯은 레이아웃을 해치지 않도록 고정 높이로 잡혀 있습니다.

## 검증

소스 작업 폴더의 `_verify/verify.py` 가 헤드리스 Chromium(Playwright)으로 5종 계산기의 입력·결과, 3개 뷰포트(1440×900·768×1024·390×844), 콘솔/페이지 오류 0건을 확인하고 스크린샷을 저장합니다.

```bash
python3 _verify/verify.py
```

## 주의

계산 결과는 참고용 추정치이며 법적·세무적 효력이 없습니다. 기준일은 2026-12-20입니다.
