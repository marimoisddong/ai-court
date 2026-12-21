#!/usr/bin/env node
/**
 * GenRank API v2 → data/*.json 수집 스크립트 (Node 20+, 의존성 없음)
 * 실제 API 문서: https://www.genrank.com/api/v2/docs.md (v2.11.2, 2026-12-20 기준)
 *
 * 사용하는 실제 엔드포인트 (모두 GET, language=ko):
 *   /runs?scope=national&weeks=4                         최신 주 completed 확인 (-week_start)
 *   /categories?limit=1000                               622개 카테고리 트리(평면)
 *   /models                                              한국어 패널 6개 서비스
 *   /sources?limit=100                                   전체 인용 출처 유형 비중(서비스별) + 상위 도메인
 *   /categories/{key}/rankings?limit=20                  최신 판 순위·previous_rank
 *   /categories/{key}/matrix?limit=20                    4주 창 서비스별 trials/mentions (언급률)
 *   /categories/{key}/history?weeks=4&top=20             최근 4주 주별 순위·점수
 *   /categories/{key}/citations?limit=15&urls=0          이 카테고리에서 서비스별 인용 도메인
 *   /categories/{key}/questions?limit=20                 대표 질문 찾기
 *   /questions/results?slugs=a,b,...                     대표 질문의 실제 AI 답변 발췌(질문당 1회 한도 차감, ≤50개 묶음)
 *
 * 실행 예:
 *   GENRANK_API_KEY=... node scripts/fetch-genrank.mjs             # 기본: 큐레이션 125개
 *   CATEGORY_LIMIT=20 ... node scripts/fetch-genrank.mjs           # 앞의 20개만
 *   CATEGORY_LIMIT=0 ... node scripts/fetch-genrank.mjs            # 적격 리프 카테고리 전체(498개, 여러 날 이어받기)
 *   TIME_BUDGET_MS=200000 ... node scripts/fetch-genrank.mjs       # 시간 제한 뒤 이어받기(이미 받은 주는 건너뜀)
 *   node scripts/fetch-genrank.mjs --probe                         # 첫 카테고리 원본 응답을 .raw/probe/에 저장
 *   DRY_RUN=1 ... node scripts/fetch-genrank.mjs                   # data/ 대신 .raw/dryrun/ 에 출력
 *
 * API 키는 환경변수로만 받는다. 생성되는 data/*.json·로그·오류 메시지에 키를 쓰지 않는다.
 */
import { mkdir, writeFile, readFile, readdir, unlink, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MODELS, SOURCE_TYPES, normModel, classifySource, API_TYPE_TO_BUCKET,
  genrankWeekEnd,
} from './models.mjs';
import { PRIORITY_CATEGORY_KEYS } from './category-priority.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BASE = (process.env.GENRANK_BASE_URL || 'https://www.genrank.com/api/v2').replace(/\/$/, '');
const KEY = process.env.GENRANK_API_KEY;
const LANG = 'ko';
const PROBE = process.argv.includes('--probe');
const FORCE = process.argv.includes('--force');
const MAX_ITEMS = Math.min(50, Math.max(2, Number(process.env.MAX_ITEMS || 20)));
const HISTORY_WEEKS = 4;
// 기본 125개: 큐레이션 목록 길이. 0이면 적격 리프 카테고리 전체.
const LIMIT = process.env.CATEGORY_LIMIT === undefined || process.env.CATEGORY_LIMIT === ''
  ? PRIORITY_CATEGORY_KEYS.length
  : Number(process.env.CATEGORY_LIMIT);
const TIME_BUDGET_MS = Number(process.env.TIME_BUDGET_MS || 0);
const QUOTA_RESERVE = Number(process.env.QUOTA_RESERVE || 20);
const DRY_RUN = process.env.DRY_RUN === '1';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(ROOT, process.env.DATA_DIR)
  : (DRY_RUN ? path.join(ROOT, '.raw', 'dryrun') : path.join(ROOT, 'data'));
const RAW_DIR = path.join(ROOT, '.raw');
const CATS_CACHE = path.join(RAW_DIR, 'categories.json');
const CATS_CACHE_MAX_AGE_MS = 12 * 3600e3;
const RESERVED = new Set(['meta', 'sources', 'categories']);

if (!KEY) {
  console.error('✖ GENRANK_API_KEY 환경변수가 없습니다. (GitHub Actions에서는 Repository Secret으로 주입)');
  console.error('  키 없이 화면만 보려면: node scripts/make-sample-data.mjs');
  process.exit(1);
}

// ───────────────────────── HTTP (속도 제한 준수) ─────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let intervalMs = 2200;          // 첫 응답 전 기본값. 이후 X-RateLimit-Limit에 맞춰 60초/한도×1.08로 조정
let nextRequestAt = 0;
let lastQuota = null;           // X-Quota-Remaining (일일 한도 잔여)
let lastMonthQuota = null;      // X-Quota-Month-Remaining
let authChecked = false;
const stats = { requests: 0, retries: 0 };

const quotaLeft = () => (lastQuota == null ? 1000 : lastQuota);

async function pace() {
  const now = Date.now();
  if (nextRequestAt > now) await sleep(nextRequestAt - now);
  nextRequestAt = Date.now() + intervalMs;
}

async function api(route, { params = {}, optional = false, rawName = null } = {}) {
  const url = new URL(BASE + route);
  if (!url.searchParams.has('language')) url.searchParams.set('language', LANG);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));

  for (let attempt = 1; attempt <= 5; attempt++) {
    await pace();
    stats.requests++;
    let res;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(30_000),
      });
    } catch (e) {
      if (attempt === 5) throw new Error(`네트워크 오류 (${route}): ${e.name === 'TimeoutError' ? '시간 초과' : '연결 실패'}`);
      await sleep(1000 * attempt);
      continue;
    }

    // 한도 헤더 반영 (헤더 값만 읽고 절대 출력하지 않음)
    const lim = Number(res.headers.get('x-ratelimit-limit'));
    if (Number.isFinite(lim) && lim > 0) intervalMs = Math.ceil((60_000 / lim) * 1.08);
    const q = res.headers.get('x-quota-remaining');
    if (q !== null && q !== '') lastQuota = Number(q);
    const mq = res.headers.get('x-quota-month-remaining');
    if (mq !== null && mq !== '') lastMonthQuota = Number(mq);
    authChecked = true;

    if (res.ok) {
      const data = await res.json();
      if (PROBE && rawName) {
        const dir = path.join(RAW_DIR, 'probe');
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, `${rawName}.json`), JSON.stringify(data, null, 2));
      }
      return data;
    }

    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get('retry-after'));
      let code = '', msg = '';
      try { const b = await res.json(); code = b.code || ''; msg = String(b.error || ''); } catch {}
      if (code === 'QUOTA_EXCEEDED') {
        throw new Error(`일일/월간 한도 소진 (429 QUOTA_EXCEEDED · 남은 일일 한도 ${lastQuota ?? '?'})`);
      }
      if (attempt < 5) {
        stats.retries++;
        const wait = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 65_000) : 1500 * attempt;
        const hint = msg ? ` (${code || 'retry'})` : '';
        console.warn(`  · HTTP ${res.status}${hint} — ${Math.ceil(wait / 1000)}초 뒤 재시도 ${attempt}/4`);
        await sleep(wait);
        continue;
      }
    }
    if (optional && (res.status === 404 || res.status === 400)) return null;

    let code = '';
    try { const b = await res.json(); code = b.code || ''; } catch {}
    if (res.status === 401) throw new Error('인증 실패 (401 UNAUTHORIZED) — API 키가 유효한지 확인하세요');
    if (res.status === 403) throw new Error('접근 거부 (403 FORBIDDEN)');
    throw new Error(`HTTP ${res.status}${code ? ' ' + code : ''} (${route})`); // 응답 본문은 출력하지 않음
  }
}

// ───────────────────────── 정규화 헬퍼 ─────────────────────────
const round4 = (n) => Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;
const ratio = (num, den) => (den > 0 ? round4(num / den) : 0);

/** /categories 평면 목록 → key/name/group/isLeaf/root 정보 */
function buildCatIndex(categories) {
  const byKey = new Map(categories.map((c) => [c.key, c]));
  const children = new Map();
  for (const c of categories) {
    if (c.parent_key && byKey.has(c.parent_key)) {
      const arr = children.get(c.parent_key) || [];
      arr.push(c.key);
      children.set(c.parent_key, arr);
    }
  }
  const info = new Map();
  for (const c of categories) {
    const anc = [];
    let p = c.parent_key, guard = 0;
    while (p && byKey.has(p) && guard++ < 10) { const pc = byKey.get(p); anc.unshift(pc); p = pc.parent_key; }
    const root = anc[0] || c;
    // optgroup 이름: 상위 2단계(예: 식품 및 음료), 없으면 최상위(예: 서비스)
    const group = anc.length > 1 ? anc[anc.length - 1].name_ko : root.name_ko;
    info.set(c.key, {
      ...c,
      key: c.key,
      name: c.name_ko || c.name_en || c.key,
      group: group || '기타',
      rootKey: root.key,
      rootName: root.name_ko,
      isLeaf: !(children.get(c.key)?.length),
    });
  }
  return info;
}

/** 수집 대상 선택: ① 큐레이션 우선순위 → ② 부족하면 루트별 균형(질문·브랜드 많은 순) → LIMIT개 */
function selectCategories(catsRes, limitOverride = LIMIT) {
  const categories = catsRes.categories || [];
  const info = buildCatIndex(categories);
  const eligible = categories
    .map((c) => info.get(c.key))
    .filter((x) => x.isLeaf && Number(x.brands || 0) >= 2 && Number(x.questions || 0) >= 1 && !RESERVED.has(x.key));
  const eligibleByKey = new Map(eligible.map((x) => [x.key, x]));
  const picked = [];
  const seen = new Set();
  const add = (x) => { if (x && !seen.has(x.key)) { seen.add(x.key); picked.push(x); } };
  const LIMIT = limitOverride;

  if (LIMIT === 0) {
    const roots = [...new Set(eligible.map((x) => x.rootKey))];
    for (const r of roots) {
      eligible.filter((x) => x.rootKey === r)
        .sort((a, b) => (b.questions - a.questions) || (b.brands - a.brands) || a.key.localeCompare(b.key))
        .forEach(add);
    }
    return picked;
  }

  for (const key of PRIORITY_CATEGORY_KEYS) add(eligibleByKey.get(key));
  if (picked.length < LIMIT) {
    const remaining = eligible.filter((x) => !seen.has(x.key));
    const byRoot = new Map();
    for (const x of remaining) { const arr = byRoot.get(x.rootKey) || []; arr.push(x); byRoot.set(x.rootKey, arr); }
    for (const arr of byRoot.values()) arr.sort((a, b) => (b.questions - a.questions) || (b.brands - a.brands) || a.key.localeCompare(b.key));
    while (picked.length < LIMIT) {
      let added = false;
      for (const arr of byRoot.values()) {
        const next = arr.shift();
        if (next && picked.length < LIMIT) { add(next); added = true; }
      }
      if (!added) break;
    }
  }
  return picked.slice(0, LIMIT);
}

/** /sources 응답 → sources.json (모델별 7유형 비중 + 상위 인용 도메인) */
function buildSourceProfile(src) {
  const answers = {};
  for (const s of src?.surfaces || []) {
    const id = normModel(s.model_id);
    if (id) answers[id] = Number(s.answers) || 0;
  }
  const bucketResp = {};
  for (const t of src?.types || []) {
    const bucket = API_TYPE_TO_BUCKET[t.type];
    if (!bucket) continue; // 'other'(미분류)는 7유형 비중에서 제외
    for (const bm of t.by_model || []) {
      const id = normModel(bm.model_id);
      if (!id) continue;
      bucketResp[id] = bucketResp[id] || {};
      bucketResp[id][bucket] = (bucketResp[id][bucket] || 0) + (Number(bm.responses) || 0);
    }
  }
  const domainMap = {};
  for (const d of src?.domains || []) {
    const type = classifySource(d.domain, d.type);
    for (const bm of d.by_model || []) {
      const id = normModel(bm.model_id);
      const cnt = Number(bm.responses) || 0;
      if (!id || cnt <= 0) continue;
      const m = (domainMap[id] ??= new Map());
      const cur = m.get(d.domain) || { domain: d.domain, type, count: 0 };
      cur.count += cnt;
      m.set(d.domain, cur);
    }
  }
  const models = {};
  for (const m of MODELS) {
    const ans = answers[m.id] || 0;
    const share = {};
    for (const t of SOURCE_TYPES) share[t] = ans > 0 ? round4((bucketResp[m.id]?.[t] || 0) / ans) : 0;
    const sum = Object.values(share).reduce((a, b) => a + b, 0);
    if (sum <= 0) continue; // 데이터 없는 모델은 프론트에서 평균으로 대체
    const topDomains = [...(domainMap[m.id]?.values() || [])]
      .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain))
      .slice(0, 8);
    models[m.id] = { total: ans, share, topDomains };
  }
  return { models, weekStart: src?.week_start || null, scope: src?.scope || null };
}

/** /categories/{key}/citations → { 모델id: [{domain,type,count}] } (상위 5개) */
function buildCatCitations(cit) {
  const out = {};
  for (const d of cit?.domains || []) {
    const type = classifySource(d.domain, d.type);
    for (const bm of d.by_model || []) {
      const id = normModel(bm.model_id);
      const cnt = Number(bm.responses) || 0;
      if (!id || cnt <= 0) continue;
      (out[id] ??= []).push({ domain: d.domain, type, count: cnt });
    }
  }
  for (const id of Object.keys(out)) {
    out[id] = out[id].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain)).slice(0, 5);
  }
  return out;
}

const QUESTION_STOP = new Set(['및', '용품', '서비스', '기구', '앱', '플랫폼', '클리닉', '업체', '브랜드', '제품', '추천', '기타', '관련', '전문']);
function categoryTokens(name) {
  return String(name || '').split(/[\s,/·&]+|및/).map((t) => t.trim()).filter((t) => t.length >= 2 && !QUESTION_STOP.has(t));
}

/** 대표 질문: 활성 질문 중 ① 카테고리 이름 낱말이 들어간 질문 ② rank.score가 높은 질문 */
function pickTopQuestion(qRes, categoryName) {
  const all = (qRes?.questions || []).filter(Boolean);
  const active = all.filter((q) => q.status === 'active');
  const pool = active.length ? active : all;
  if (!pool.length) return null;
  const toks = categoryTokens(categoryName);
  const scoreOf = (q) => (typeof q.rank?.score === 'number' ? q.rank.score : -1);
  const relevant = (q) => scoreOf(q) > 0 && toks.some((t) => String(q.text || '').includes(t));
  return [...pool].sort((a, b) => {
    const ra = relevant(a) ? 1 : 0, rb = relevant(b) ? 1 : 0;
    if (ra !== rb) return rb - ra;
    return (scoreOf(b) - scoreOf(a)) || String(a.slug).localeCompare(String(b.slug));
  })[0];
}

function buildResponses(result) {
  const out = {};
  for (const r of result?.responses || []) {
    const id = normModel(r.model_id);
    if (!id || r.status !== 'ok') continue;
    const text = String(r.response_text || '').trim();
    if (text && !out[id]) out[id] = text.slice(0, 1500);
  }
  return out;
}

/** rankings + matrix + history + citations + 대표 질문 → 카테고리 JSON 문서 */
function buildCategoryDoc(c, rk, mx, hi, ct, topQ) {
  const weeks = (hi?.weeks || []).map((w) => w.week_start);
  const pointByEntity = new Map();
  for (const p of hi?.points || []) {
    if (!pointByEntity.has(p.entity_id)) pointByEntity.set(p.entity_id, new Map());
    pointByEntity.get(p.entity_id).set(p.week_start, p);
  }
  const mxById = new Map();
  const mxBySlug = new Map();
  for (const r of mx?.rows || []) { if (r.id) mxById.set(r.id, r); if (r.slug) mxBySlug.set(r.slug, r); }

  const items = (rk?.rankings || []).slice(0, MAX_ITEMS).map((row) => {
    const m = mxById.get(row.id) || mxBySlug.get(row.slug) || null;
    const byModel = {};
    if (m) {
      for (const cell of m.cells || []) {
        const id = normModel(cell.model_id);
        if (id) byModel[id] = ratio(cell.mentions, cell.trials);
      }
    }
    const mentionRate = m ? ratio(m.total?.mentions || 0, m.total?.trials || 0) : 0;
    const pm = pointByEntity.get(row.id) || null;
    const trend = weeks.map((w) => {
      const p = pm?.get(w);
      return p && typeof p.score === 'number' ? round4(p.score) : null;
    });
    const rankTrend = weeks.map((w) => {
      const p = pm?.get(w);
      return p && typeof p.rank === 'number' ? p.rank : null;
    });
    return {
      id: row.id,
      slug: row.slug,
      name: String(row.name),
      rank: Number(row.rank),
      previousRank: row.previous_rank == null ? null : Number(row.previous_rank),
      score: typeof row.score === 'number' ? round4(row.score) : null,
      mentionRate,
      byModel,
      trend,
      rankTrend,
    };
  }).sort((a, b) => a.rank - b.rank);

  const window = mx?.window
    ? { from_week: mx.window.from_week, to_week: mx.window.to_week }
    : (weeks.length ? { from_week: weeks[0], to_week: weeks[weeks.length - 1] } : null);

  return {
    key: c.key,
    name: c.name,
    group: c.group,
    root: c.rootName,
    question: topQ?.text || null,
    questionSlug: topQ?.slug || null,
    questionIntent: topQ?.intent || null,
    week: rk?.week_start || null,
    previousWeek: rk?.previous_week || null,
    methodologyVersion: rk?.methodology_version || null,
    weeks,
    window,
    items,
    responses: {},
    responsesFetched: false,
    citations: buildCatCitations(ct),
  };
}

// ───────────────────────── 캐시·파일 ─────────────────────────
async function loadCategories() {
  try {
    const st = await stat(CATS_CACHE);
    if (Date.now() - st.mtimeMs < CATS_CACHE_MAX_AGE_MS) {
      const cached = JSON.parse(await readFile(CATS_CACHE, 'utf8'));
      if (Array.isArray(cached?.categories) && cached.categories.length) return cached;
    }
  } catch {}
  const res = await api('/categories', { params: { limit: 1000 }, rawName: 'categories' });
  if (!Array.isArray(res?.categories)) throw new Error('/categories 응답에 categories 배열이 없습니다');
  await mkdir(RAW_DIR, { recursive: true });
  await writeFile(CATS_CACHE, JSON.stringify(res));
  return res;
}

async function loadWeeklyMeta(editionWeek) {
  const cacheFile = path.join(RAW_DIR, `weekly-${editionWeek}.json`);
  let cached = null;
  if (!FORCE && existsSync(cacheFile)) {
    try {
      const c = JSON.parse(await readFile(cacheFile, 'utf8'));
      if (c && c.editionWeek === editionWeek && c.panel && c.sourceProfile) cached = c;
    } catch {}
  }
  if (cached) {
    applyPanelToModels(cached.panel);
    return cached;
  }
  const modelsRes = await api('/models', { rawName: 'models' });
  const panel = (modelsRes?.models || []).map((m) => ({
    id: normModel(m.model_id), modelId: m.model_id, name: m.name, provider: m.provider, weight: m.weight,
  }));
  applyPanelToModels(panel);
  const srcRes = await api('/sources', { params: { limit: 100 }, rawName: 'sources' });
  const sourceProfile = buildSourceProfile(srcRes);
  if (!Object.keys(sourceProfile.models || {}).length) throw new Error('/sources 응답에서 모델별 출처 비중을 만들지 못했습니다');
  const out = { editionWeek, panel, sourceProfile, savedAt: new Date().toISOString() };
  await mkdir(RAW_DIR, { recursive: true });
  await writeFile(cacheFile, JSON.stringify(out));
  return out;
}

// 다음 주 패널이 바뀌어도 6개 매핑이 유지되도록 MODELS에 실제 model_id·이름·가중치 기록
function applyPanelToModels(panel) {
  for (const m of MODELS) {
    const p = (panel || []).find((x) => x.id === m.id);
    if (p) { m.apiModelId = p.modelId; m.apiName = p.name; m.apiWeight = p.weight; }
  }
}

async function writeDoc(key, doc) {
  await writeFile(path.join(DATA_DIR, `${key}.json`), JSON.stringify(doc, null, 1) + '\n');
}

async function finalize(selected, catsRes, editionWeek, sourceProfile, panel, fullKeys) {
  const index = [];
  const keep = new Set(['meta.json', 'sources.json', 'categories.json']);
  let windowFrom = null, windowTo = null, methodologyVersion = catsRes?.meta?.methodology_version || null, weekFromDocs = null;

  for (const c of selected) {
    const fp = path.join(DATA_DIR, `${c.key}.json`);
    if (!existsSync(fp)) continue;
    try {
      const d = JSON.parse(await readFile(fp, 'utf8'));
      if (d && d.week === editionWeek && !d.sample) {
        index.push({ key: c.key, name: d.name || c.name, group: d.group || c.group, count: (d.items || []).length });
        keep.add(`${c.key}.json`);
        if (!windowFrom && d.window) { windowFrom = d.window.from_week; windowTo = d.window.to_week; }
        if (!weekFromDocs) weekFromDocs = d.week;
        if (d.methodologyVersion) methodologyVersion = d.methodologyVersion;
      }
    } catch {}
  }
  index.sort((a, b) => a.group.localeCompare(b.group, 'ko') || a.name.localeCompare(b.name, 'ko'));

  await writeFile(path.join(DATA_DIR, 'categories.json'), JSON.stringify({ categories: index }) + '\n');
  await writeFile(path.join(DATA_DIR, 'sources.json'), JSON.stringify({ models: sourceProfile.models, weekStart: sourceProfile.weekStart }) + '\n');

  const weekEnd = genrankWeekEnd(editionWeek);
  const meta = {
    sample: false,
    source: 'GenRank.com',
    sourceUrl: 'https://www.genrank.com',
    weekStart: editionWeek,
    weekEnd,
    weekLabel: `${editionWeek} 주차 · 최근 4주(${windowFrom || '?'} ~ ${windowTo || editionWeek}) 집계`,
    editionWeek,
    windowFrom,
    windowTo,
    methodologyVersion,
    generatedAt: new Date().toISOString(),
    totalCategories: catsRes?.total ?? catsRes?.categories?.length ?? null,
    categoryCount: index.length,
    plannedCount: selected.length,
    models: MODELS,
    panel,
  };
  await writeFile(path.join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');

  // 정리: 큐레이션 대상이 아닌 파일(이전 샘플 데이터 포함)은 삭제 — DRY_RUN에서는 삭제 안 함
  if (!DRY_RUN) {
    for (const f of await readdir(DATA_DIR)) {
      if (!f.endsWith('.json') || keep.has(f)) continue;
      const keyOf = f.replace(/\.json$/, '');
      if (!fullKeys.has(keyOf)) await unlink(path.join(DATA_DIR, f));
    }
  }
  return { index, meta };
}

// ───────────────────────── 카테고리 1개 수집 ─────────────────────────
async function fetchOne(c) {
  const k = encodeURIComponent(c.key);
  const rk = await api(`/categories/${k}/rankings`, { params: { limit: MAX_ITEMS }, rawName: `${c.key}.rankings` });
  const mx = await api(`/categories/${k}/matrix`, { params: { limit: MAX_ITEMS }, rawName: `${c.key}.matrix` });
  const hi = await api(`/categories/${k}/history`, { params: { weeks: HISTORY_WEEKS, top: MAX_ITEMS }, rawName: `${c.key}.history` });
  const ct = await api(`/categories/${k}/citations`, { params: { limit: 15, urls: 0 }, optional: true, rawName: `${c.key}.citations` });
  const qr = await api(`/categories/${k}/questions`, { params: { limit: 20 }, optional: true, rawName: `${c.key}.questions` });
  const topQ = pickTopQuestion(qr, c.name);
  const doc = buildCategoryDoc(c, rk, mx, hi, ct, topQ);
  if (!doc.items || doc.items.length < 2) throw new Error('순위 항목 2개 미만');
  return { doc, topQ };
}

// ───────────────────────── 실행 ─────────────────────────
async function main() {
  const t0 = Date.now();
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(RAW_DIR, { recursive: true });
  console.log(`▶ GenRank API v2 수집 시작 — ${BASE} (language=${LANG}, data=${path.relative(ROOT, DATA_DIR) || '.'}, ${DRY_RUN ? 'DRY RUN' : '배포 데이터'})`);

  // 1) 카테고리 목록(캐시 12시간) + 최신 실행 상태(항상 새로 확인: 한도 헤더도 여기서 갱신)
  const catsRes = await loadCategories();
  console.log(`  카테고리 목록: 전체 ${catsRes.total ?? catsRes.categories.length}개`);

  const runsRes = await api('/runs', { params: { scope: 'national', weeks: 4 }, rawName: 'runs' });
  const runs = (runsRes?.runs || []).filter((r) => r && r.scope === 'national' && (r.language === 'ko' || r.language == null));
  const latest = runs[0] || null;
  if (!latest) throw new Error('/runs 응답에 national 실행이 없습니다');
  if (latest.status !== 'completed' && process.env.ALLOW_RUNNING !== '1') {
    console.log(`  ⏳ 최신 주(${latest.week_start}) 실행 상태가 "${latest.status}" — 아직 completed가 아니어서 기존 데이터를 유지합니다.`);
    return;
  }
  const editionWeek = latest.week_start;
  console.log(`  최신 완료 주: ${editionWeek} (status=${latest.status}, 질문 ${latest.questions_completed}/${latest.questions_total})`);

  // 2) 패널(/models) + 전체 인용 출처(/sources) — 같은 주에는 한 번만
  const weekly = await loadWeeklyMeta(editionWeek);
  const { panel, sourceProfile } = weekly;
  const missingModels = MODELS.filter((m) => !panel.some((p) => p.id === m.id));
  if (missingModels.length) console.warn(`  ⚠ 패널에서 매핑되지 않은 모델: ${missingModels.map((m) => m.name).join(', ')}`);
  const haveModels = Object.keys(sourceProfile.models || {});
  const profMissing = MODELS.filter((m) => !haveModels.includes(m.id));
  if (profMissing.length) console.warn(`  ⚠ 출처 통계에 없는 모델: ${profMissing.map((m) => m.name).join(', ')}`);

  // 3) 수집 대상 선택 + 이미 최신인 파일 건너뛰기
  const selected = selectCategories(catsRes);
  // 큐레이션 전체(기본 125개) 키 — 정리 단계에서 이 목록 밖 파일(샘플 등)만 지운다
  const fullKeys = new Set(selectCategories(catsRes, LIMIT === 0 ? 0 : Math.max(LIMIT, PRIORITY_CATEGORY_KEYS.length)).map((x) => x.key));
  console.log(`  수집 대상: ${selected.length}개 (큐레이션 ${PRIORITY_CATEGORY_KEYS.length}개, CATEGORY_LIMIT=${LIMIT}, 최대 항목 ${MAX_ITEMS})`);

  const pendingAll = [];
  const needResponses = [];
  for (const c of selected) {
    const fp = path.join(DATA_DIR, `${c.key}.json`);
    if (!FORCE && existsSync(fp)) {
      try {
        const d = JSON.parse(await readFile(fp, 'utf8'));
        if (d && d.week === editionWeek && !d.sample) {
          // 이전 실행이 대표 질문 답변을 받기 전에 끊겼다면 그 부분만 이어서 받는다
          if (d.questionSlug && d.responsesFetched === false) needResponses.push({ key: c.key, slug: d.questionSlug, doc: d });
          continue;
        }
      } catch {}
    }
    pendingAll.push(c);
  }
  console.log(`  이미 최신(${editionWeek}): ${selected.length - pendingAll.length}개(답변만 남음 ${needResponses.length}) · 이번에 받을 카테고리: ${pendingAll.length}개 · 남은 일일 한도: ${lastQuota ?? '?'}`);

  let ok = 0, fail = 0, stopReason = '';
  const batch = []; // 이번 실행에서 새로 받은 것 + 답변만 남은 것

  for (const c of pendingAll) {
    if (PROBE && ok >= 1) break;
    if (TIME_BUDGET_MS > 0 && Date.now() - t0 > TIME_BUDGET_MS) { stopReason = `시간 예산(${Math.round(TIME_BUDGET_MS / 1000)}초)`; break; }
    // 카테고리 1개 비용: rankings·matrix·history·citations·questions = 5회 + questions/results 1질문 = 6회
    if (quotaLeft() - 6 <= QUOTA_RESERVE) { stopReason = `남은 일일 한도(${quotaLeft()}) 보호`; break; }
    try {
      const { doc } = await fetchOne(c);
      if (!PROBE) await writeDoc(c.key, doc); // 중간에 끊겨도 이 카테고리는 저장되도록 바로 기록
      batch.push({ key: c.key, slug: doc.questionSlug, doc, isNew: true });
      ok++;
    } catch (e) {
      fail++;
      console.warn(`  ✖ ${c.key}: ${e.message}`);
      if (/한도 소진|인증 실패|접근 거부/.test(e.message)) { stopReason = e.message; break; }
    }
    if ((ok + fail) % 10 === 0) console.log(`  … ${ok + fail}/${pendingAll.length} 처리 (성공 ${ok}, 실패 ${fail}, 남은 한도 ${lastQuota ?? '?'})`);
  }

  if (PROBE) {
    console.log(`✔ probe 완료 — .raw/probe/ 의 원본 응답을 확인하세요. (요청 ${stats.requests}회, 재시도 ${stats.retries}회)`);
    return;
  }

  // 안전장치: 이번에 시도한 카테고리 절반 이상이 실패하면 기존 데이터를 덮어쓰지 않는다
  if (ok + fail >= 2 && fail > (ok + fail) / 2) {
    throw new Error(`실패가 너무 많음 (성공 ${ok}, 실패 ${fail}) — 기존 데이터를 유지합니다.`);
  }
  if (pendingAll.length > 0 && ok === 0 && fail > 0) {
    throw new Error(`이번 실행 성공 0 · 실패 ${fail} — 기존 데이터를 유지합니다.`);
  }

  // 4) 대표 질문의 실제 AI 답변 — /questions/results (질문 1개당 1회 한도 차감, 최대 50개 묶음)
  for (const nr of needResponses) batch.push({ ...nr, isNew: false });
  const answerQueue = batch.filter((b) => b.slug && b.doc.items && b.doc.items.length >= 2);
  const affordable = Math.max(0, Math.floor((quotaLeft() - QUOTA_RESERVE)));
  const chosen = answerQueue.slice(0, affordable);
  for (let i = 0; i < chosen.length; i += 50) {
    const chunk = chosen.slice(i, i + 50);
    const slugs = [...new Set(chunk.map((b) => b.slug))];
    try {
      const qres = await api('/questions/results', { params: { slugs: slugs.join(',') } });
      const bySlug = new Map((qres?.results || []).map((r) => [r.question?.slug, r]));
      for (const b of chunk) {
        const r = bySlug.get(b.slug);
        if (r) b.doc.responses = buildResponses(r);
        b.doc.responsesFetched = true;
        await writeDoc(b.key, b.doc);
      }
      // 응답이 없더라도 플래그를 켜 두어 다음 실행에서 같은 질문을 다시 세지 않게 한다
      for (const b of chunk) if (b.doc.responsesFetched !== true) { b.doc.responsesFetched = true; await writeDoc(b.key, b.doc); }
    } catch (e) {
      console.warn(`  ⚠ 대표 질문 답변(/questions/results) 실패: ${e.message}`);
      if (/한도 소진|인증 실패|접근 거부/.test(e.message)) { stopReason = e.message; break; }
    }
  }
  const notChosen = answerQueue.slice(chosen.length);
  if (notChosen.length) console.log(`  · 한도 보호로 답변을 받지 못한 카테고리 ${notChosen.length}개 — 다음 실행에서 이어받습니다.`);

  // 5) 인덱스·메타 저장
  const { index, meta } = await finalize(selected, catsRes, editionWeek, sourceProfile, panel, fullKeys);
  const remaining = selected.length - index.length;
  console.log(`✔ 저장 완료: 이번 실행 성공 ${ok} · 실패 ${fail} · 답변 이어받기 ${needResponses.length} · 데이터 ${index.length}/${selected.length}개${remaining ? ` (남음 ${remaining})` : ''}`);
  console.log(`  측정 주 ${editionWeek}${meta.windowFrom ? ` · 최근 4주 ${meta.windowFrom} ~ ${meta.windowTo}` : ''} · 방법론 ${meta.methodologyVersion || '?'} · 요청 ${stats.requests}회/재시도 ${stats.retries}회 · 남은 일일 한도 ${lastQuota ?? '?'}${lastMonthQuota != null ? ` · 월간 ${lastMonthQuota}` : ''}`);
  if (stopReason) console.log(`  ⏸ 중단 사유: ${stopReason}`);
}

main().catch((e) => { console.error('✖', e.message); process.exit(1); });
