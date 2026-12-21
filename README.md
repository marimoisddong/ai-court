# ⚖️ AI 6인 말싸움 종결 재판소

**단톡방·커플·친구끼리 말싸움이 붙은 바로 그 순간, 결론이 안 나는 논쟁을 3초 만에 끝내고 웃으며 벌칙으로 넘어가고 싶은 사람이 쓰는 웹앱입니다.**

지금은 카톡에서 "니가 맞냐 내가 맞냐"로 끝까지 가거나 목소리 큰 쪽·눈치로 정하지만, 이 서비스는 원고(A)·피고(B)가 주장을 1~3줄씩 적기만 하면 GenRank.com의 실제 AI 인용·언급 데이터로 무장한 AI 배심원 6명(ChatGPT · Claude · Gemini · 네이버 AI 브리핑 · 네이버 AI탭 · 구글 AI 개요)이 각자 한 표씩 던져 **"4 대 2로 원고 승!"** 판결문과 근거, 패자 벌칙까지 대신 내려 줍니다.

- **배포 주소**: https://marimoisddong.github.io/ai-court/
- **저장소**: https://github.com/marimoisddong/ai-court
- **출처**: [GenRank.com](https://www.genrank.com) · **AI가 추천한 순위는 품질이나 판매 순위가 아닙니다.**

## 두 가지 모드

### 🔥 자유 말싸움 모드
원고·피고의 주장만으로 판결합니다. AI 배심원마다 **GenRank.com 한국어 인덱스 `GET /sources`** 가 집계한 **인용 출처 유형 비중**이 다르고, 이 비중이 4가지 판단축 가중치가 됩니다.

- **계산법**
  1. AI별 **인용 출처 비중**: 각 AI가 답변에 인용한 사이트를 **도메인 단위 인용 수**로 세어 7유형(공식·공공 / 백과·참고 / 뉴스·포털 / 블로그·리뷰 / 커뮤니티 / 영상·SNS / 쇼핑)으로 나눕니다. 합계는 100%입니다. 도메인 규칙(`scripts/models.mjs`)이 API의 `type`보다 우선합니다. 예를 들어 `blog.naver.com`은 API에서 `portal`로 오지만 **블로그·리뷰**로 셉니다. 측정 주체인 `genrank.com`은 순환 인용이라 뺍니다. 주간 수집 때는 `/sources`의 상위 도메인으로, 키 없이 다시 만들 때는 `node scripts/rebuild-sources.mjs`로 카테고리별 `citations`를 합쳐 계산합니다. 현재 `sources.json`은 카테고리 111개(제외 정책 적용 후)의 인용을 집계한 값입니다.
  2. 배심원 **성향 라벨**은 비중이 가장 큰 유형이 아니라 **6명 평균 대비 가장 두드러진 출처군**으로 정합니다. 그래서 네이버 AI탭은 쇼핑이 평균의 약 4배라 "쇼핑·실속형"이 됩니다. 심사평에서 "출처 41%인 제가…"처럼 수치를 내세우는 문장은 그 출처군이 해당 AI의 강점(6명 평균 이상)일 때만 씁니다.
  3. 배심원별 4축 가중치: 논리(공식+백과+뉴스×0.5), 공감(블로그+커뮤니티×0.5), 트렌드(커뮤니티×0.6+영상+뉴스×0.5), 실속(쇼핑+블로그×0.3). 각 가중치는 6명 평균과의 차이를 4배로 키워 개성을 살립니다(최소 0.05).
  4. 각 주장은 키워드 사전으로 논리·공감·트렌드·실속·관계규범 점수(0~1)를 받고, 문장 명확성 보너스, 과격 표현·느낌표 남발 감점, 입력 문장으로 고정된 배심원 취향(±0.25)을 더합니다. 배심원은 점수가 높은 쪽에 한 표를 던집니다. 3:3이면 점수 차 합이 큰 쪽이 이깁니다(재판장 직권). 한 판결 안에서는 같은 심사평 문장과 같은 키워드를 두 번 쓰지 않습니다.
  5. 같은 입력이면 항상 같은 판결이 나옵니다(FNV-1a 해시 기반 결정적 난수).

### 🏆 데이터 배틀 모드
카테고리를 고르면 그 카테고리의 **실제 GenRank 데이터 5종**으로 AI 6명이 브랜드 2개 중 하나에 투표합니다. 수집 대상은 2026-12-21 기준 전체 622개 중 데이터가 충분한 리프 카테고리입니다. 우선순위는 `scripts/category-priority.mjs`에 있고, 의료·금융·실존 인물은 제외합니다. 현재 111개이며 화면에는 "주간 인기 N개 · GenRank 전체 622개 중"으로 표기합니다.

- **계산법 및 출처 데이터**
  - `GET /categories/{key}/rankings?language=ko&limit=20` → 최신 주 순위·GenRank 점수·**전주 대비 순위 변동(`previous_rank`)**.
  - `GET /categories/{key}/matrix?language=ko&limit=20` → **최근 4주(예: 2026-11-29 ~ 2026-12-20) 서비스별 언급률**: `cells[].mentions / trials`를 그 AI의 언급률(`byModel`)로, `total.mentions / total.trials`를 전체 언급률(`mentionRate`)로 씁니다. 배심원은 자기 서비스의 언급률이 높은 쪽에 투표하고, **같으면 기권**합니다(언급률이 5% 단위라 동률이 잦은데, 예전처럼 순위가 높은 쪽에 몰아주면 상위 순위가 97.7% 이기는 뻔한 게임이 됨). 표가 같으면 GenRank 종합 점수(`score`)로 가리고, **순위가 낮은 쪽이 이기면 "🚨 이변!"** 으로 표시합니다. 현재 데이터로 가능한 23,750개 조합 중 이변은 약 10.7%입니다.
  - `GET /categories/{key}/history?language=ko&weeks=4&top=20` → **최근 4주 주별 순위·점수 추이**(`rankTrend`·`trend`). 심사평에 "최근 4주 2위→1위 ▲1"처럼 표시하고 증거 카드에 점수 추이 선 그래프를 그립니다.
  - `GET /categories/{key}/questions?language=ko&limit=20` → 대표 질문(활성 질문 중 `rank.score` 최고) 선택 → `GET /questions/results?language=ko&slugs=...`로 **AI 6개의 실제 답변 발췌(`response_text`)** 를 심사평에 인용합니다.
  - `GET /categories/{key}/citations?language=ko&limit=15&urls=0` → 이 카테고리에서 그 AI가 가장 많이 인용한 **대표 인용 도메인**을 심사평 하단에 표시합니다.
- 순위·언급률·인용 도메인·측정 주는 위 API 응답 값을 그대로 쓰고, 언급률은 비율 계산만 합니다. 직접 계산한 값은 세 가지입니다: AI 성향 비중(도메인 인용 수 집계), 이번 주 순위 역전(`rank`와 `previous_rank` 비교), 판결(위 규칙). 계산 방법은 이 문서에 모두 적어 두었습니다.
- 심사평 문장은 데이터와 규칙으로 만든 템플릿이며 각 AI가 직접 한 말이 아닙니다. 화면에도 이 점을 표시하고, 따옴표 안 문장만 GenRank `response_text` 실제 답변 발췌입니다.
- 원고·피고 자리를 바꿔도 같은 주장이 이기도록, 배심원별 취향 값은 자리(A/B)가 아니라 주장 내용에 묶어 계산합니다.

- **AI 도구 사용 범위**: 이 레포의 코드·문구 초안은 Claude(Anthropic)로 작성한 뒤 사람이 검토·수정했습니다. **서비스 실행 중에는 어떤 생성형 AI API도 호출하지 않습니다.** 판결과 심사평은 GenRank API 데이터와 위 계산식, 미리 작성한 문장 템플릿으로만 만들어집니다. 브라우저는 `data/*.json`만 읽고 GenRank API를 직접 부르지 않습니다(키 없음·CORS 없음).

### 🔗 자유 모드 ↔ 실데이터 자동 연결
원고와 피고의 주장에서 **같은 카테고리에 속한 서로 다른 브랜드**가 발견되면 키워드 판결 대신 그 카테고리의 GenRank 실데이터(데이터 배틀과 같은 계산)로 판결합니다. 예를 들어 "카스가 국민 맥주" vs "요즘은 테라"는 「맥주」 데이터로 판결합니다.
- 이름 색인 `data/items-index.json`은 `scripts/build-derived.mjs`가 만듭니다. 별칭은 전체 이름, 괄호 안/밖 이름, 여러 단어면 마지막 단어(예: "농심 신라면" → "신라면")입니다.
- 한글 2자 이하 이름("테라", "다짐")은 조사를 뗀 **토큰이 정확히 같을 때만** 맞춥니다. 그래서 "테라스", "다짐했으면" 같은 일반 단어는 걸리지 않습니다. 약칭은 이름 앞부분과 3자 이내로만 다를 때 낮은 우선순위로 맞춥니다(예: "불닭" → "불닭볶음면").
- 양쪽 주장이 같은 카테고리여야 연결되므로, 한쪽에서만 우연히 이름이 걸리는 경우는 판결에 영향이 없습니다.

### 🔥 이번 주 순위 역전 재판
`data/highlights.json`은 이번 주 상위 6위 안에서 **전주 대비 순위가 뒤집힌 쌍**입니다(`rank` < 상대, `previous_rank` > 상대). 1위 탈환과 순위 상승 폭이 큰 순으로 고르고, 카테고리와 그룹이 겹치지 않게 3개를 첫 화면 카드로 보여 줍니다. 카드를 누르면 바로 데이터 배틀이 열립니다.

### 카테고리 검색 · 🎲 랜덤 매치업
- 데이터 배틀에서 카테고리명이나 브랜드명으로 검색할 수 있습니다. 예를 들어 "신라면"을 검색하면 「라면 및 간편식」 카테고리가 선택되고 원고가 "농심 신라면"으로 자동 선택됩니다.
- 🎲 버튼은 무작위 카테고리의 상위 8개 중 두 개를 골라 바로 판결합니다.

### 제외 카테고리 (`scripts/category-policy.mjs`)
말싸움·벌칙 게임과 맞지 않는 **의료 서비스·건강 및 웰빙 제품(영양제·상비약 등)·금융 서비스·실존 인물** 카테고리는 수집·색인·화면에서 모두 뺍니다. 판결이 의료·금융 상품 추천처럼 읽히거나 실존 인물에게 "패소·벌칙"을 매기는 일을 막기 위해서입니다.

### 파생 데이터 다시 만들기 (키 불필요)
```bash
node scripts/build-derived.mjs     # 제외 정책 적용 + items-index.json + highlights.json
node scripts/rebuild-sources.mjs   # 카테고리 인용으로 sources.json(AI 성향) 재계산
```
주간 수집(`fetch-genrank.mjs`)은 끝에서 `build-derived`를 자동으로 호출합니다.

### 공유 미리보기
`og.png`(1200×630)와 `og:image`·`og:url`·`twitter:card` 태그를 넣어 카카오톡·X·슬랙에 링크를 보내면 썸네일이 뜹니다. 판결 공유 링크(`#v=…`)도 같은 미리보기를 씁니다. 판결 내용은 링크를 열면 다시 계산됩니다.

공유 링크에는 측정 주가 함께 담깁니다. 다른 주에 열면 "최신 주 데이터로 다시 계산했어요"라고 안내합니다. 링크 속 대상이 이번 주 순위에서 빠졌거나 카테고리가 사라졌으면 오류 대신 다시 고르라고 안내합니다. 이미 열린 탭에서 다른 판결 링크를 열어도(카카오톡 인앱 브라우저 등) 새 판결로 바뀝니다.

**호환성**: iOS 16.3 이하 사파리가 해석하지 못하는 정규식 lookbehind 같은 문법은 쓰지 않습니다. 쓰면 `app.js` 전체가 실행되지 않습니다.

## 화면 하단 표기·라이선스

- 모든 화면 하단과 저장한 판결문 이미지에 **"출처: GenRank.com" 링크**, **측정 주**(`meta.json`의 `weekLabel`: 예 `2026-12-20 주차 · 최근 4주(2026-11-29 ~ 2026-12-20) 집계`), **"AI가 추천한 순위는 품질이나 판매 순위가 아닙니다."** 고지를 표시합니다.
- GenRank.com Data 라이선스(Terms of Service §3)에 따라 GenRank.com을 출처로 밝히고, 가공된 순위를 GenRank.com의 발견인 양 내보내거나 인덱스 자체를 재배포하지 않습니다. API 키는 GitHub Actions Secret(서버 측)에서만 쓰이고 저장소·화면·`data/*.json`·로그에 없습니다.

## 폴더 구조

```
.
├── index.html                  # 단일 페이지 (모바일 우선)
├── app.js                      # 판결 엔진 + 렌더 + 이미지 저장/링크 공유 (바닐라 JS)
├── style.css
├── data/                       # 프론트가 읽는 유일한 데이터 (Actions가 매주 갱신)
│   ├── meta.json               # 측정 주·최근 4주 창·방법론 버전·패널·생성 시각·sample 여부
│   ├── sources.json            # AI별 인용 출처 7유형 비중 + 상위 인용 도메인 → 성향 프로필
│   ├── categories.json         # 수집된 카테고리 인덱스 (key, name, group, count) — 의료·금융·실존 인물 제외
│   ├── items-index.json        # 브랜드 이름 색인 (자유 모드 자동 연결·검색용, build-derived 생성)
│   ├── highlights.json         # 이번 주 순위 역전 대결 (build-derived 생성)
│   └── <key>.json              # 카테고리별 순위·4주 추이·서비스별 언급률·대표 답변·인용 도메인
├── scripts/
│   ├── fetch-genrank.mjs       # GenRank API v2 수집 (Node 20, 의존성 없음, 이어받기 지원)
│   ├── models.mjs              # 6개 모델·API model_id 매핑, 출처 유형 매핑, 주 계산
│   ├── category-priority.mjs   # 미리 수집할 카테고리 125개 우선순위
│   ├── category-policy.mjs     # 제외 카테고리 규칙 (의료·건강제품·금융·실존 인물)
│   ├── build-derived.mjs       # 제외 정책 적용 + items-index.json + highlights.json 생성 (키 불필요)
│   ├── rebuild-sources.mjs     # API 키 없이 data/<카테고리>.json의 citations로 sources.json 재집계
│   └── make-sample-data.mjs    # API 키 없이 체험용 샘플 데이터 생성
├── .github/workflows/refresh-data.yml   # 매주 월 06:00 KST 자동 갱신 + 수동 실행
├── og.png                      # 공유 미리보기 이미지 (1200×630)
├── package.json
└── .nojekyll
```

## 데이터 갱신 구조 (GitHub Actions가 서버 역할)

GenRank API는 브라우저에서 직접 부를 수 없고(CORS 없음) 키를 페이지에 넣으면 공개되므로, **GitHub Actions가 주 1회 API를 호출해 `data/*.json`으로 커밋하고 GitHub Pages가 그 JSON을 읽습니다.**

1. `.github/workflows/refresh-data.yml` — 매주 월요일 06:00 KST(`cron: '0 21 * * 0'`, UTC 일요일 21:00) + `workflow_dispatch` 수동 실행.
2. `GENRANK_API_KEY`는 Repository Secret → `env`로만 전달됩니다.
3. 스크립트가 먼저 `GET /runs?language=ko&scope=national&weeks=4`로 최신 주 실행이 `completed`인지 확인하고, 아니면 기존 데이터를 그대로 둡니다.
4. 카테고리별로 5회(`rankings`·`matrix`·`history`·`citations`·`questions`) + 대표 질문 1개(`/questions/results`, 질문당 1회 한도 차감) = **6회/카테고리**. 125개 × 6 = **750회/주**로, 개발 트랙 키 한도(분당 30·하루 1,000·한 달 10,000회, ~2027-01-19) 안에서 갱신됩니다. `X-RateLimit-Limit`에 맞춰 요청 간격을 자동 조절(60초/한도 × 1.08)하고, 429/5xx는 `Retry-After`를 지켜 최대 4회 재시도합니다.
5. 이미 그 주(`week_start`) 데이터가 있는 카테고리는 건너뛰므로, 중간에 끊겨도 다음 실행에서 이어받습니다(`TIME_BUDGET_MS`, `CATEGORY_LIMIT` 환경변수). 모든 카테고리 성공 후에만 선택 밖 파일을 정리하고, 이번에 시도한 카테고리 절반 이상이 실패하면 기존 데이터를 덮어쓰지 않습니다.
6. GitHub Pages: `main` 브랜치 `/` 루트, `.nojekyll` 포함. `data/`가 커밋되면 자동 재배포됩니다.

### 로컬에서 실행

```bash
# 실제 데이터 수집 (Node 20+, 키는 셸 환경변수로만 — 파일·저장소에 쓰지 않음)
GENRANK_API_KEY=... node scripts/fetch-genrank.mjs          # 기본 125개 (약 22분, 30회/분)
CATEGORY_LIMIT=5 GENRANK_API_KEY=... node scripts/fetch-genrank.mjs   # 앞 5개만 테스트
TIME_BUDGET_MS=200000 GENRANK_API_KEY=... node scripts/fetch-genrank.mjs  # 시간 제한 뒤 이어받기
node scripts/fetch-genrank.mjs --probe                      # 첫 카테고리 원본 응답을 .raw/probe/에 덤프
DRY_RUN=1 CATEGORY_LIMIT=2 GENRANK_API_KEY=... node scripts/fetch-genrank.mjs  # data/ 대신 .raw/dryrun/에 출력

# 키 없이 화면만 (가짜 수치, 상단에 "샘플 데이터" 배너 표시)
npm run sample
npm run dev        # http://localhost:8080
```

`CATEGORY_LIMIT=0`은 적격 리프 카테고리 전체(498개)를 뜻하며 한도 때문에 여러 날 이어서 받아야 합니다. `CATEGORY_LIMIT`을 지정하지 않으면 큐레이션 125개, `MAX_ITEMS` 기본 20개.

### 보안·안전장치

- API 키는 Actions Secret → 환경변수로만 전달하며 `data/*.json`·로그·프론트에 기록되지 않습니다. 오류 로그에는 응답 본문·헤더 원문을 출력하지 않습니다.
- 공유 링크에는 사용자가 입력한 주장 텍스트만 해시(`#v=`)로 담기며 서버로 전송되지 않습니다. 렌더링은 전부 `textContent`로 처리해 XSS를 막습니다.
- 빈 결과·API 오류·응답 지연에도 화면이 깨지지 않고 안내 문구를 보여 줍니다(출처 통계가 없는 모델은 6명 평균값으로 대체).
