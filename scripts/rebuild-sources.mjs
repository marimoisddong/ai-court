#!/usr/bin/env node
/**
 * data/<카테고리>.json 의 모델별 인용 출처(citations)를 합쳐 data/sources.json 을 다시 만든다.
 * API 호출 없음 (키 불필요). 집계 방식은 fetch-genrank.mjs 와 같은 profileFromCitations
 * (도메인 규칙 우선, 인용 수 기준 합계 100%, genrank.com 제외).
 *
 *   node scripts/rebuild-sources.mjs
 */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELS, profileFromCitations } from './models.mjs';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const SKIP = new Set(['meta.json', 'sources.json', 'categories.json', 'items-index.json', 'highlights.json']);
const ids = new Set(MODELS.map((m) => m.id));

const rows = [];
let files = 0, week = null;
for (const f of await readdir(DATA)) {
  if (!f.endsWith('.json') || SKIP.has(f)) continue;
  const d = JSON.parse(await readFile(path.join(DATA, f), 'utf8'));
  if (d.sample) continue;
  files++;
  week ??= d.week || null;
  for (const [model, list] of Object.entries(d.citations || {})) {
    if (!ids.has(model)) continue;
    for (const c of list || []) rows.push({ model, domain: c.domain, type: c.type, count: c.count });
  }
}
const models = profileFromCitations(rows);
if (Object.keys(models).length < 3) { console.error('✖ 인용 데이터가 부족합니다'); process.exit(1); }
await writeFile(path.join(DATA, 'sources.json'), JSON.stringify({ models, weekStart: week, basis: 'category-citations', categories: files }) + '\n');
for (const m of MODELS) {
  const s = models[m.id];
  if (!s) { console.log(`  ${m.name}: 데이터 없음`); continue; }
  const top = Object.entries(s.share).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, v]) => `${t} ${Math.round(v * 100)}%`).join(', ');
  console.log(`  ${m.name.padEnd(12)} 인용 ${s.total}건 · ${top}`);
}
console.log(`✔ sources.json 재생성 (카테고리 ${files}개 인용 집계)`);
