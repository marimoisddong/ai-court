// AI 6인 배심원 공통 정의 + GenRank API v2 모델/출처 유형 매핑 (수집 스크립트·샘플 생성기 공용)
//
// GenRank 한국어 인덱스 패널(2026-12-20 주차, GET /models?language=ko 기준 6개):
//   openai/gpt-6-luna · serpapi/naver-ai-overview · anthropic/claude-haiku-5.5 ·
//   google/gemini-3.5-flash-lite · serpapi/google-ai-overview · serpapi/naver-ai-mode
// 화면에는 익숙한 이름(ChatGPT·Claude…)을 쓰고, meta.json의 panel에 실제 model_id·이름·가중치를 적는다.

export const MODELS = [
  { id: 'chatgpt',        name: 'ChatGPT',          color: '#10a37f' },
  { id: 'claude',         name: 'Claude',           color: '#d97757' },
  { id: 'gemini',         name: 'Gemini',           color: '#4f7cff' },
  { id: 'naver_briefing', name: '네이버 AI 브리핑', color: '#03c75a' },
  { id: 'naver_aitab',    name: '네이버 AI탭',      color: '#00a39a' },
  { id: 'google_aio',     name: '구글 AI 개요',     color: '#f5a623' },
];

/**
 * API가 주는 model_id·서비스 이름을 6개 id 중 하나로 맞춘다.
 * 예: 'serpapi/naver-ai-overview' → naver_briefing, 'serpapi/naver-ai-mode' → naver_aitab,
 *     'serpapi/google-ai-overview' → google_aio  (※ 'ai_overview'만 보고 google로 오인하지 않도록 naver를 먼저 본다)
 */
export function normModel(raw) {
  if (raw == null) return null;
  const rawS = String(raw).trim();
  if (!rawS) return null;
  const s = rawS.toLowerCase().replace(/[\s\-./]+/g, '_');

  // 1) 실제 model_id / 영문 이름
  if (s.includes('naver')) {
    if (s.includes('overview') || s.includes('briefing')) return 'naver_briefing';
    if (s.includes('mode') || s.includes('tab')) return 'naver_aitab';
  }
  if (s.includes('google') && (s.includes('ai_overview') || s.includes('aio') || s.includes('overview'))) return 'google_aio';
  if (s.includes('gpt') || s.includes('openai') || s.includes('chatgpt')) return 'chatgpt';
  if (s.includes('claude') || s.includes('anthropic')) return 'claude';
  if (s.includes('gemini') || s.includes('bard')) return 'gemini';

  // 2) 한글 표기·별칭
  if (rawS.includes('브리핑')) return 'naver_briefing';
  if (rawS.includes('AI탭') || rawS.includes('ai탭')) return 'naver_aitab';
  if (rawS.includes('개요')) return 'google_aio';
  if (rawS.includes('챗지피티') || rawS.includes('챗GPT')) return 'chatgpt';
  if (rawS.includes('클로드')) return 'claude';
  if (rawS.includes('제미나이')) return 'gemini';
  return null;
}

// 화면의 7개 출처 유형 (index.html·app.js의 TYPE_LABEL과 같은 순서·키)
export const SOURCE_TYPES = ['official', 'encyclopedia', 'news', 'blog', 'community', 'video', 'commerce'];

// GenRank API의 9개 source type → 화면의 7개 유형.
// 'other'(미분류)는 어느 유형으로도 억지로 넣지 않고 비중 계산에서 뺀다(그 뒤 7유형 합=1로 정규화됨).
export const API_TYPE_TO_BUCKET = {
  public: 'official',        // 공공기관·정부
  reference: 'encyclopedia', // 백과·사전
  media: 'news',             // 언론
  portal: 'news',            // 포털(네이버·다음·구글 등) → 뉴스·포털
  directory: 'blog',         // 지도·예약·리뷰 목록(place.naver, diningcode 등) → 블로그·리뷰
  community: 'community',    // 카페·커뮤니티
  social: 'video',           // 유튜브·인스타·SNS → 영상·SNS
  shopping: 'commerce',      // 쇼핑
};

// 도메인 규칙은 API 유형 힌트보다 우선한다 (예: blog.naver.com은 API에서 'portal'로 오지만 실제로는 블로그).
const DOMAIN_RULES = [
  ['community',    /dcinside|fmkorea|theqoo|ruliweb|clien|ppomppu|instiz|reddit|cafe\.naver|cafe\.daum|kin\.naver|inven|arca\.live|mlbpark|bobaedream|todayhumor|quora|everytime/],
  ['blog',         /blog\.naver|tistory|brunch|velog|medium\.com|blogspot|wordpress|post\.naver|blog\./],
  // 지도·예약·리뷰 목록(API 'directory'·'portal')은 '블로그·리뷰' 버킷으로
  ['blog',         /map\.naver|place\.naver|m\.place|map\.kakao|place\.map\.kakao|diningcode|catchtable|mangoplate|siksin|daangn|tripadvisor|yelp|modoodoc|goodoc/],
  ['encyclopedia', /wikipedia|namu\.wiki|terms\.naver|doopedia|encykorea|britannica|wiki/],
  ['video',        /youtube|youtu\.be|tiktok|instagram|tv\.naver|chzzk|twitch/],
  ['commerce',     /coupang|11st|gmarket|auction\.co|danawa|ssg\.com|musinsa|shopping\.naver|smartstore|amazon|oliveyoung|kurly|baemin|yogiyo|29cm/],
  ['news',         /news|chosun|joongang|joins|donga|hani\.co|yna\.co|yonhap|khan\.co|mk\.co|hankyung|sbs\.co|kbs\.co|imbc|ytn|zdnet|etnews|bloter|edaily|mt\.co|hankookilbo|nocutnews|newsis|news1/],
];

/**
 * 출처 분류: 도메인 규칙 → (없으면) API가 준 type 힌트 → 기본 'official'.
 * @param {string} domain
 * @param {string} [apiType] GenRank API의 type (portal, social, community, directory, shopping, media, reference, public, other)
 */
export function classifySource(domain, apiType) {
  const d = String(domain || '').toLowerCase();
  for (const [type, re] of DOMAIN_RULES) if (re.test(d)) return type;
  const hint = String(apiType || '').toLowerCase().trim();
  if (API_TYPE_TO_BUCKET[hint]) return API_TYPE_TO_BUCKET[hint];
  if (SOURCE_TYPES.includes(hint)) return hint;
  return 'official';
}

/** YYYY-MM-DD에 일수를 더한 날짜 문자열 (UTC 기준 달력 계산) */
export function addDays(ymd, days) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** GenRank 주간 판(week_start = 일요일 시작)의 끝(토요일) 날짜 */
export function genrankWeekEnd(weekStart) {
  return addDays(weekStart, 6);
}

/** 최근 측정 주(월~일, KST) 계산 — 샘플 데이터 생성기(make-sample-data)용 */
export function lastWeekKST(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600e3);
  const dow = (kst.getUTCDay() + 6) % 7; // 월=0
  const thisMon = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - dow));
  const start = new Date(thisMon.getTime() - 7 * 864e5);
  const end = new Date(thisMon.getTime() - 864e5);
  const f = (d) => d.toISOString().slice(0, 10);
  return {
    weekStart: f(start),
    weekEnd: f(end),
    weekLabel: `${f(start)} ~ ${f(end)}`,
  };
}

// 성향 프로필에서 뺄 도메인: 측정 주체 자신(GenRank)은 순환 인용이라 제외
export const PROFILE_EXCLUDE = /(^|\.)genrank\.(com|io|app)$/;

/**
 * 인용 행 목록 → 모델별 출처 유형 비중 (인용 수 기준, 합계 = 1)
 * rows: [{ model: '6개 id 중 하나', domain, type(API 힌트), count }]
 * 도메인 규칙이 API 유형보다 우선한다 (blog.naver.com이 'portal'로 와도 블로그로 집계).
 */
export function profileFromCitations(rows) {
  const acc = {};
  for (const r of rows) {
    const dom = String(r.domain || '').toLowerCase().replace(/^www\./, '');
    if (!r.model || !dom || PROFILE_EXCLUDE.test(dom)) continue;
    const cnt = Number(r.count) || 0;
    if (cnt <= 0) continue;
    const type = classifySource(dom, r.type);
    const m = (acc[r.model] ??= { total: 0, byType: {}, domains: new Map() });
    m.total += cnt;
    m.byType[type] = (m.byType[type] || 0) + cnt;
    const d = m.domains.get(dom) || { domain: dom, type, count: 0 };
    d.count += cnt;
    m.domains.set(dom, d);
  }
  const out = {};
  for (const [id, m] of Object.entries(acc)) {
    const share = {};
    for (const t of SOURCE_TYPES) share[t] = Math.round(((m.byType[t] || 0) / m.total) * 1e4) / 1e4;
    out[id] = {
      total: m.total,
      share,
      topDomains: [...m.domains.values()].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain)).slice(0, 8),
    };
  }
  return out;
}
