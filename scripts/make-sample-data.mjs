#!/usr/bin/env node
/**
 * API 키 없이 화면을 체험하기 위한 "샘플" 데이터 생성기.
 * 수치는 시드 고정 난수로 만든 가짜 값이며 meta.sample=true 로 표시되어 화면에 배너가 뜬다.
 * 실제 배포 전에는 반드시 fetch-genrank.mjs 로 덮어쓸 것.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { MODELS, SOURCE_TYPES, lastWeekKST } from './models.mjs';

const DATA = new URL('../data/', import.meta.url);
let seed = 20261221;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const r4 = (n) => +n.toFixed(4);

// 모델별 "성향"을 일부러 다르게 잡은 샘플 출처 비중 (실데이터에선 /sources 집계값으로 대체됨)
const BIAS = {
  chatgpt:        { official: 30, encyclopedia: 22, news: 20, blog: 10, community: 8,  video: 4,  commerce: 6 },
  claude:         { official: 34, encyclopedia: 24, news: 18, blog: 9,  community: 7,  video: 2,  commerce: 6 },
  gemini:         { official: 20, encyclopedia: 12, news: 24, blog: 10, community: 10, video: 18, commerce: 6 },
  naver_briefing: { official: 10, encyclopedia: 6,  news: 10, blog: 46, community: 14, video: 4,  commerce: 10 },
  naver_aitab:    { official: 8,  encyclopedia: 8,  news: 8,  blog: 22, community: 38, video: 6,  commerce: 10 },
  google_aio:     { official: 22, encyclopedia: 10, news: 16, blog: 8,  community: 12, video: 8,  commerce: 24 },
};
const DOMAINS = {
  official: ['gov.kr', 'samsung.com', 'lge.co.kr', 'starbucks.co.kr'],
  encyclopedia: ['namu.wiki', 'ko.wikipedia.org', 'terms.naver.com'],
  news: ['yna.co.kr', 'hankyung.com', 'zdnet.co.kr'],
  blog: ['blog.naver.com', 'tistory.com', 'brunch.co.kr'],
  community: ['dcinside.com', 'fmkorea.com', 'theqoo.net', 'cafe.naver.com', 'kin.naver.com'],
  video: ['youtube.com', 'instagram.com'],
  commerce: ['coupang.com', 'danawa.com', 'shopping.naver.com'],
};

const CATS = [
  { key: 'chicken-brand', name: '치킨 브랜드', group: '음식', q: '맛있는 치킨 브랜드 추천해줘', items: ['BBQ', 'BHC', '교촌치킨', '굽네치킨', '처갓집양념치킨', '푸라닭', '노랑통닭'] },
  { key: 'cafe-franchise', name: '카페 프랜차이즈', group: '카페', q: '카페 프랜차이즈 어디가 좋아?', items: ['스타벅스', '메가MGC커피', '컴포즈커피', '투썸플레이스', '이디야커피', '빽다방'] },
  { key: 'ott-service', name: 'OTT 서비스', group: 'OTT', q: 'OTT 하나만 구독한다면 뭐가 좋아?', items: ['넷플릭스', '티빙', '쿠팡플레이', '디즈니+', '웨이브', '왓챠'] },
  { key: 'student-laptop', name: '대학생 노트북', group: '노트북', q: '대학생 노트북 추천해줘', items: ['LG 그램', '삼성 갤럭시북', '맥북 에어', '레노버 아이디어패드', '에이수스 비보북'] },
  { key: 'mobile-rpg', name: '모바일 RPG', group: '게임', q: '요즘 할만한 모바일 RPG 추천', items: ['원신', '블루 아카이브', '메이플스토리M', '승리의 여신: 니케', '리니지M', '붕괴: 스타레일'] },
  { key: 'ramen', name: '라면', group: '음식', q: '제일 맛있는 라면 뭐야?', items: ['신라면', '진라면', '너구리', '안성탕면', '짜파게티', '불닭볶음면'] },
  { key: 'weekend-hobby', name: '주말 취미', group: '취미', q: '주말에 할 만한 취미 추천해줘', items: ['러닝', '클라이밍', '테니스', '필라테스', '볼링', '뜨개질'] },
];

const wk = lastWeekKST();
const weeks = [3, 2, 1, 0].map((n) => {
  const d = new Date(Date.parse(wk.weekStart) - n * 7 * 864e5);
  return d.toISOString().slice(0, 10);
});

await mkdir(DATA, { recursive: true });
const w = (name, obj) => writeFile(new URL(`${name}.json`, DATA), JSON.stringify(obj, null, 1) + '\n');

// sources.json
const models = {};
for (const m of MODELS) {
  const b = BIAS[m.id];
  const sum = Object.values(b).reduce((a, c) => a + c, 0);
  const share = Object.fromEntries(SOURCE_TYPES.map((t) => [t, r4(b[t] / sum)]));
  const total = 800 + Math.round(rnd() * 900);
  const topDomains = SOURCE_TYPES.flatMap((t) => DOMAINS[t].map((d) => ({ domain: d, type: t, count: Math.round(total * share[t] * (0.2 + rnd() * 0.5)) })))
    .sort((a, b) => b.count - a.count).slice(0, 8);
  models[m.id] = { total, share, topDomains };
}
await w('sources', { models });

// 카테고리별
const index = [];
for (const c of CATS) {
  const base = c.items.map(() => 0.15 + rnd() * 0.6).sort((a, b) => b - a);
  const items = c.items.map((name, i) => {
    const byModel = {};
    for (const m of MODELS) byModel[m.id] = r4(Math.min(0.98, Math.max(0.02, base[i] + (rnd() - 0.5) * 0.35)));
    const trend = weeks.map((_, k) => r4(Math.max(0.01, base[i] + (rnd() - 0.5) * 0.12 + (k - 3) * (rnd() - 0.5) * 0.04)));
    trend[3] = r4(base[i]);
    return { name, rank: i + 1, mentionRate: r4(base[i]), byModel, trend };
  });
  const responses = {};
  const citations = {};
  for (const m of MODELS) {
    const order = [...items].sort((a, b) => b.byModel[m.id] - a.byModel[m.id]).map((x) => x.name);
    responses[m.id] = `[샘플 응답] "${c.q}"라는 질문에는 ${order[0]}, ${order[1]}, ${order[2]} 순으로 자주 추천됩니다. ${order[0]}은(는) 인지도와 후기가 많아 무난한 선택이고, ${order[1]}은(는) 가성비 측면에서 많이 언급됩니다.`;
    citations[m.id] = models[m.id].topDomains.slice(0, 3).map((d) => ({ ...d, count: Math.max(1, Math.round(d.count / 40)) }));
  }
  await w(c.key, { key: c.key, name: c.name, group: c.group, question: c.q, week: wk.weekStart, weeks, items, responses, citations });
  index.push({ key: c.key, name: c.name, group: c.group, count: items.length });
}
await w('categories', { categories: index });
await w('meta', {
  sample: true,
  source: 'GenRank.com',
  sourceUrl: 'https://www.genrank.com',
  ...wk,
  generatedAt: new Date().toISOString(),
  totalCategories: 561,
  categoryCount: index.length,
  models: MODELS,
});
console.log(`✔ 샘플 데이터 생성: 카테고리 ${index.length}개 (data/)`);
