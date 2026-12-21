#!/usr/bin/env node
/**
 * data/<카테고리>.json → 파생 파일 생성 (API 호출 없음, 키 불필요)
 *  - categories.json   : 제외 정책(의료·금융·실존 인물) 적용
 *  - items-index.json  : 자유 모드에서 주장 속 브랜드명을 찾아 실데이터로 연결하기 위한 이름 색인
 *  - highlights.json   : 이번 주 순위 역전 대결 (전주 대비 순위가 뒤집힌 쌍)
 *
 *   node scripts/build-derived.mjs
 * fetch-genrank.mjs 가 수집을 마친 뒤 자동으로 호출한다.
 */
import { readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isExcludedCategory } from './category-policy.mjs';

export const DERIVED_FILES = ['items-index.json', 'highlights.json'];
// 오늘의 재판 우선 카테고리 (커플·친구 말싸움 소재)
const DAILY_PREFIXES = ['products-food-', 'places-cafes', 'places-dining-', 'services-restaurant-', 'products-home-coffee', 'software-entertainment-', 'content-tv-', 'content-film-korean', 'content-music-kpop'];
const SYSTEM = new Set(['meta.json', 'sources.json', 'categories.json', ...DERIVED_FILES]);

/** 이름 → 검색용 별칭들: 전체 이름, 괄호 안/밖, 여러 단어면 마지막 단어(3자 이상) */
function aliasesOf(name) {
  const out = new Set();
  const n = String(name).trim();
  out.add(n);
  const paren = n.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (paren) { out.add(paren[1].trim()); out.add(paren[2].trim()); }
  for (const base of [...out]) {
    const words = base.split(/\s+/);
    if (words.length > 1) {
      const last = words[words.length - 1];
      if ((/[가-힣]/.test(last) && last.length >= 3) || last.length >= 5) out.add(last);
    }
  }
  // 1글자, 영문 2글자 이하는 오탐이 많아 제외
  return [...out].filter((a) => (/[가-힣]/.test(a) ? a.length >= 2 : a.length >= 3));
}

export async function buildDerived(dataDir) {
  const catPath = path.join(dataDir, 'categories.json');
  const cats = JSON.parse(await readFile(catPath, 'utf8')).categories || [];

  // 1) 제외 정책
  const kept = [], removed = [];
  for (const c of cats) (isExcludedCategory(c) ? removed : kept).push(c);
  for (const c of removed) {
    const fp = path.join(dataDir, `${c.key}.json`);
    if (existsSync(fp)) await unlink(fp);
  }
  // 목록에 없는 고아 파일 중 제외 대상도 정리
  for (const f of await readdir(dataDir)) {
    if (!f.endsWith('.json') || SYSTEM.has(f)) continue;
    const key = f.replace(/\.json$/, '');
    if (isExcludedCategory({ key })) await unlink(path.join(dataDir, f));
  }
  await writeFile(catPath, JSON.stringify({ categories: kept }) + '\n');
  const metaPath = path.join(dataDir, 'meta.json');
  if (existsSync(metaPath)) {
    const meta = JSON.parse(await readFile(metaPath, 'utf8'));
    meta.categoryCount = kept.length;
    meta.excludedPolicy = '의료·금융·실존 인물 카테고리 제외';
    await writeFile(metaPath, JSON.stringify(meta, null, 1) + '\n');
  }

  // 2) 이름 색인 + 3) 순위 역전
  // 색인 v2: { cats: [key...], items: [[카테고리 번호, 이름, 순위, [추가 별칭...]]] } — 키 반복을 없애 용량 절반 이하
  const catKeys = [];
  const items = [];
  const reversals = [];
  for (const c of kept) {
    const fp = path.join(dataDir, `${c.key}.json`);
    if (!existsSync(fp)) continue;
    const d = JSON.parse(await readFile(fp, 'utf8'));
    const list = d.items || [];
    const ci = catKeys.push(c.key) - 1;
    for (const it of list) {
      const extra = aliasesOf(it.name).filter((a) => a !== it.name);
      items.push(extra.length ? [ci, it.name, it.rank, extra] : [ci, it.name, it.rank]);
    }

    // 이번 주 순위가 뒤집힌 쌍: a가 b를 제쳤다 (이번 주 a<b, 지난주 a>b), 상위 6위 안에서만
    const top = list.filter((x) => x.rank <= 6 && typeof x.previousRank === 'number');
    for (const a of top) for (const b of top) {
      if (a.rank < b.rank && a.previousRank > b.previousRank) {
        const jump = a.previousRank - a.rank;
        // 말싸움 소재로 잘 먹히는 일상 카테고리(음식·카페·음료·외식·OTT)를 우선
        const daily = DAILY_PREFIXES.some((p) => c.key.startsWith(p)) ? 1000 : 0;
        const score = daily + (a.rank === 1 ? 100 : 0) + jump * 10 - a.rank * 3 - (b.rank - a.rank);
        reversals.push({
          key: c.key, catName: d.name || c.name, group: d.group || c.group,
          winner: a.name, winnerRank: a.rank, winnerPrev: a.previousRank,
          loser: b.name, loserRank: b.rank, loserPrev: b.previousRank, score,
        });
      }
    }
  }
  await writeFile(path.join(dataDir, 'items-index.json'), JSON.stringify({ v: 2, cats: catKeys, items }) + '\n');

  // 카테고리·그룹이 겹치지 않게 상위 몇 개만
  reversals.sort((x, y) => y.score - x.score || x.key.localeCompare(y.key));
  const picked = [], seenKey = new Set(), seenGroup = new Map();
  for (const r of reversals) {
    if (seenKey.has(r.key) || (seenGroup.get(r.group) || 0) >= 2) continue;
    picked.push(r); seenKey.add(r.key); seenGroup.set(r.group, (seenGroup.get(r.group) || 0) + 1);
    if (picked.length === 6) break;
  }
  await writeFile(path.join(dataDir, 'highlights.json'), JSON.stringify({ reversals: picked }, null, 1) + '\n');

  const aliasCount = items.reduce((n, it) => n + 1 + (it[3]?.length || 0), 0);
  return { kept: kept.length, removed: removed.map((c) => c.key), aliases: aliasCount, reversals: reversals.length, picked: picked.length };
}

// 단독 실행
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
  const r = await buildDerived(dataDir);
  console.log(`✔ 카테고리 ${r.kept}개 유지 (제외 ${r.removed.length}개: ${r.removed.join(', ') || '-'})`);
  console.log(`✔ items-index.json 별칭 ${r.aliases}개 · highlights.json 역전 ${r.picked}건 (후보 ${r.reversals})`);
}
