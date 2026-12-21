/* AI 6인 말싸움 종결 재판소 — 바닐라 JS, data/*.json 만 읽음 */
(() => {
  'use strict';

  // ───────────────────── 기본 정의 ─────────────────────
  const MODELS_DEFAULT = [
    { id: 'chatgpt', name: 'ChatGPT', color: '#10a37f' },
    { id: 'claude', name: 'Claude', color: '#d97757' },
    { id: 'gemini', name: 'Gemini', color: '#4f7cff' },
    { id: 'naver_briefing', name: '네이버 AI 브리핑', color: '#03c75a' },
    { id: 'naver_aitab', name: '네이버 AI탭', color: '#00a39a' },
    { id: 'google_aio', name: '구글 AI 개요', color: '#f5a623' },
  ];
  const AVATAR = { chatgpt: 'GPT', claude: 'C', gemini: 'G', naver_briefing: 'N브', naver_aitab: 'N탭', google_aio: 'AIO' };
  const TYPE_LABEL = { official: '공식·공공', encyclopedia: '백과·참고', news: '뉴스·포털', blog: '블로그·리뷰', community: '커뮤니티', video: '영상·SNS', commerce: '쇼핑' };
  const TYPE_COLOR = { official: '#6c7ae0', encyclopedia: '#9b8cff', news: '#4fb3d9', blog: '#3cc47c', community: '#ff8a5c', video: '#ff5c8a', commerce: '#f5c542' };

  // 말투(오프닝) — 모델 고유 캐릭터
  const OPENERS = {
    chatgpt: ['정리해 드릴게요.', '핵심만 말하면,', '결론부터 말씀드리면,'],
    claude: ['양쪽 다 일리는 있지만,', '조심스럽게 말하자면,', '두 분 입장 모두 이해하지만,'],
    gemini: ['검색해 보니,', '여러 출처를 종합하면,', '최신 자료 기준으로,'],
    naver_briefing: ['블로그 후기 종합 결과,', '네이버 브리핑입니다.', '후기 수백 개를 읽어 보니,'],
    naver_aitab: ['카페·지식iN 여론상,', 'AI탭이 정리했어요:', '커뮤니티 반응 보면,'],
    google_aio: ['AI 개요:', '요약하면 —', '웹 전반을 보면,'],
  };

  const PENALTIES = [
    '다음 만남 커피 쏘기 ☕', '단톡방에 "제가 졌습니다" 공지 올리기', '상대 칭찬 3줄 써서 보내기',
    '편의점 아이스크림 쏘기 🍦', '다음 배달 메뉴 선택권 넘기기', '1시간 동안 존댓말 쓰기',
    '오늘 설거지 담당 🍽️', '노래방 첫 곡 상대가 고른 노래 부르기', '프사를 "패소" 사진으로 24시간 변경',
    '상대 주장 큰 소리로 세 번 읽기', '다음 약속 장소 상대 동네로 가기', '"판사님 제가 틀렸습니다" 음성메시지 보내기',
  ];

  const PRESETS = [
    { t: '여사친 술자리', a: '애인 있으면 여사친이랑 단둘이 술 먹는 건 선 넘은 거지. 내 입장 생각하면 서운함.', b: '10년 된 친구고 그냥 친구니까 괜찮지. 의심하는 게 더 신뢰 문제 아님?' },
    { t: '겐지 vs 트레이서', a: '겐지가 낫지. 튕겨내기로 궁 받아치는 맛, 요즘 메타에서도 근본 딜러임 ㅋㅋ', b: '트레이서가 픽률·승률 데이터상 더 안정적. 점멸이랑 역행으로 생존력 자체가 다름.' },
    { t: '부먹 vs 찍먹', a: '부먹이 국룰이지. 소스가 배어들어야 탕수육 완성임 ㅋㅋ', b: '찍먹이 바삭함 유지돼서 끝까지 맛있음. 각자 취향대로 찍어 먹으면 효율적이고 편함.' },
  ];

  // 자유 모드 키워드 사전 (논쟁 성향 분석)
  const LEX = {
    logic: ['통계', '연구', '공식', '규정', '법', '원래', '정의', '사실', '팩트', '데이터', '기준', '상식', '논리', '객관', '증거', '근거', '과학', '성분', '스펙', '성능', '수치', '순위', '티어', '딜량', '승률', '픽률', '확률', '평균', '전문가'],
    heart: ['서운', '기분', '감정', '마음', '배려', '존중', '사랑', '상처', '이해', '입장', '속상', '외롭', '질투', '신뢰', '믿', '미안', '고마', 'ㅠ', 'ㅜ', '섭섭', '불안', '의심', '걱정'],
    trend: ['요즘', '다들', '국룰', 'ㅋㅋ', '레전드', '대세', '밈', '유행', '인싸', '근본', '찐', '국민', '여론', '커뮤', '짤', '유튜브', '틱톡', '인스타', '메타', '핫', '트렌드', '맛', '완성'],
    practical: ['가성비', '돈', '비용', '가격', '시간', '편하', '편해', '편함', '효율', '실용', '간편', '빠르', '귀찮', '설거지', '칼로리', '건강', '안전', '현실', '생존', '안정', '바삭', '유지'],
    norm: ['단둘이', '여사친', '남사친', '선 넘', '선넘', '매너', '예의', '도리', '약속', '규칙', '친구니까', '당연', '애인', '연애', '10년'],
  };
  const RUDE = ['ㅅㅂ', '시발', '씨발', '존나', '졸라', '미친', '병신', '닥쳐', '꺼져'];

  // ───────────────────── 유틸 ─────────────────────
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  };
  const pct = (v) => `${Math.round((v || 0) * 100)}%`;
  // FNV-1a 해시 → 같은 입력이면 같은 판결 (공유 링크 재현성)
  const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  const seeded = (s) => hash(s) / 2 ** 32;
  const pickBy = (arr, s) => arr[hash(s) % arr.length];
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b; };
  // 라벨 뒤 조사: '원고(A)'·'피고(B)'는 모음(에이/비)으로 읽으므로 받침 없음 처리
  const J = (w, a, b) => { const t = w.replace(/['"」\s]+$/, ''); return w + (/\)$/.test(t) || /[A-Za-z]$/.test(t) ? b : josa(t, a, b)); };
  const NUM_RO = ['으로', '로', '로', '으로', '로', '로', '으로']; // 영·일·이·삼·사·오·육

  async function getJSON(path) {
    const r = await fetch(path, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${path} ${r.status}`);
    return r.json();
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ───────────────────── 상태 ─────────────────────
  const S = { mode: 'free', meta: null, models: MODELS_DEFAULT, profiles: [], categories: [], catCache: {}, last: null };

  // ───────────────────── AI 성향 프로필 ─────────────────────
  function buildProfiles(sources) {
    const raw = sources?.models || {};
    const types = Object.keys(TYPE_LABEL);
    const avg = Object.fromEntries(types.map((t) => [t, 0]));
    const have = S.models.filter((m) => raw[m.id]);
    for (const m of have) for (const t of types) avg[t] += (raw[m.id].share?.[t] || 0) / have.length;

    const base = S.models.map((m) => {
      const share = { ...avg, ...(raw[m.id]?.share || {}) };
      const tot = types.reduce((a, t) => a + (share[t] || 0), 0) || 1;
      for (const t of types) share[t] = (share[t] || 0) / tot;
      const groups = {
        official: share.official + share.encyclopedia,
        community: share.community + share.blog,
        trend: share.news + share.video,
        shop: share.commerce,
      };
      const raw4 = {
        logic: share.official + share.encyclopedia + share.news * 0.5,
        heart: share.blog + share.community * 0.5,
        trend: share.community * 0.6 + share.video + share.news * 0.5,
        practical: share.commerce + share.blog * 0.3,
      };
      const archKey = Object.entries(groups).sort((a, b) => b[1] - a[1])[0][0];
      const ARCH = { official: '공식·백과형', community: '커뮤니티·블로그형', trend: '트렌드·뉴스형', shop: '쇼핑·실속형' };
      return { ...m, share, groups, raw4, arch: ARCH[archKey], archKey, topDomains: raw[m.id]?.topDomains || [], real: !!raw[m.id] };
    });
    // 6명 평균 대비 편차를 키워서 개성을 살림 → 가중치
    const keys = ['logic', 'heart', 'trend', 'practical'];
    const mean = Object.fromEntries(keys.map((k) => [k, base.reduce((a, p) => a + p.raw4[k], 0) / base.length]));
    for (const p of base) {
      p.w = Object.fromEntries(keys.map((k) => [k, Math.max(0.05, 0.5 + (p.raw4[k] - mean[k]) * 4)]));
      p.w.norm = (p.w.logic + p.w.heart) / 2;
    }
    return base;
  }

  function renderProfiles() {
    const box = $('#profiles'); box.replaceChildren();
    for (const p of S.profiles) {
      const bar = el('div', { class: 'stack' }, ...Object.keys(TYPE_LABEL).map((t) =>
        el('i', { style: `width:${(p.share[t] * 100).toFixed(1)}%;background:${TYPE_COLOR[t]}`, title: `${TYPE_LABEL[t]} ${pct(p.share[t])}` })));
      box.append(el('div', { class: 'prof' },
        el('div', { class: 'prof-head' }, avatar(p), el('b', {}, p.name), el('span', { class: 'arch' }, p.arch)),
        bar,
        el('div', { class: 'prof-meta' },
          `공식·백과 ${pct(p.groups.official)} · 커뮤·블로그 ${pct(p.groups.community)} · 뉴스·영상 ${pct(p.groups.trend)} · 쇼핑 ${pct(p.groups.shop)}`,
          p.topDomains[0] ? ` · 최다 인용 ${p.topDomains[0].domain}` : '')));
    }
    box.append(el('div', { class: 'legend' }, ...Object.keys(TYPE_LABEL).map((t) => el('span', {}, el('i', { style: `background:${TYPE_COLOR[t]}` }), TYPE_LABEL[t]))));
  }

  const avatar = (m) => el('span', { class: 'avatar', style: `background:${m.color}` }, AVATAR[m.id] || m.name[0]);

  // ───────────────────── 자유 모드 판결 엔진 ─────────────────────
  function analyze(text) {
    const f = { logic: 0, heart: 0, trend: 0, practical: 0, norm: 0 };
    const hits = {};
    for (const [k, words] of Object.entries(LEX)) {
      const found = words.filter((w) => text.includes(w));
      if (k === 'logic' && /\d/.test(text)) found.push(text.match(/\d+[%a-zA-Z가-힣]*/)[0]);
      hits[k] = found;
      f[k] = Math.min(found.length, 3) / 3;
    }
    const len = text.replace(/\s/g, '').length;
    const clarity = len < 6 ? -0.15 : len <= 70 ? 0.12 : 0.04;
    const shout = (text.match(/[!?]{3,}/g) || []).length * 0.12;
    const rude = RUDE.filter((w) => text.includes(w)).length;
    return { f, hits, clarity, shout, rude };
  }

  function judgeFree(A, B) {
    const fa = analyze(A.text), fb = analyze(B.text);
    const seedBase = `${A.text}|${B.text}`;
    const keys = ['logic', 'heart', 'trend', 'practical', 'norm'];
    const votes = S.profiles.map((p) => {
      const score = (an, side) => {
        let s = an.clarity - an.shout - an.rude * (p.id === 'claude' ? 0.45 : 0.25);
        for (const k of keys) s += p.w[k] * an.f[k];
        return s + (seeded(`${p.id}|${side}|${seedBase}`) - 0.5) * 0.5; // 배심원 개인 취향(결정적 난수)
      };
      const sa = score(fa, 'A'), sb = score(fb, 'B');
      const side = sa >= sb ? 'A' : 'B';
      const [win, lose] = side === 'A' ? [fa, fb] : [fb, fa];
      // 이 배심원이 결정적으로 본 포인트
      let best = 'vibe', bestV = 0.06;
      for (const k of keys) { const v = p.w[k] * (win.f[k] - lose.f[k]); if (v > bestV) { best = k; bestV = v; } }
      if (lose.rude && !win.rude) best = 'rude';
      const kw = (win.hits[best] || [])[0] || (Object.values(win.hits).flat()[0]) || null;
      return { model: p, side, conf: Math.abs(sa - sb), reason: best, kw };
    });
    return finalize(votes, A, B, (v) => freeComment(v, A, B, seedBase));
  }

  function freeComment(v, A, B, seedBase) {
    const p = v.model;
    const W = v.side === 'A' ? A : B, L = v.side === 'A' ? B : A;
    const s = `${p.id}|c|${seedBase}`;
    const op = pickBy(OPENERS[p.id] || ['판결합니다.'], s + 'o');
    const kw = v.kw ? `'${v.kw}'` : '그 한마디';
    const g = p.groups;
    const T = {
      logic: [
        `${L.label} 쪽은 감정은 알겠는데 근거가 안 보여요. 저는 인용의 ${pct(g.official)}를 공식·백과에서 가져오는 AI라서 ${kw}에 한 표.`,
        `${kw}처럼 기준을 세운 쪽이 이깁니다. 출처 ${pct(g.official)}가 공식·백과인 제 눈엔 ${W.label} 논리가 더 단단해요.`,
      ],
      heart: [
        `맞는 말 대잔치보다 마음이 먼저죠. ${kw} 이 부분에서 ${W.label} 손 들어줍니다. (제 출처 ${pct(g.community)}가 커뮤·블로그 후기예요)`,
        `후기 읽어 보면 결국 ${kw}에서 싸움이 납니다. 그 마음을 짚은 ${W.label} 승.`,
      ],
      trend: [
        `요즘 분위기 모르세요? 댓글창 여론은 이미 ${W.label}. ${kw} 이게 국룰입니다.`,
        `뉴스·영상 출처 ${pct(g.trend)}인 제가 보기에 ${J(kw, '은', '는')} 지금 대세 키워드. ${W.label} 판정승.`,
      ],
      practical: [
        `결국 시간·돈 덜 드는 쪽이 이깁니다. ${kw} 한 단어로 ${W.label} 실속 승.`,
        `쇼핑·리뷰 출처 ${pct(g.shop)}인 실속파로서, ${kw} 따지는 ${W.label} 편.`,
      ],
      norm: [
        `${kw} — 이건 선의 문제예요. 상식선에서 ${J(W.label, '이', '가')} 더 설득력 있습니다.`,
        `관계엔 룰이 있죠. ${J(kw, '을', '를')} 짚은 ${W.label} 승, ${J(L.label, '은', '는')} 한 번만 더 생각해 보세요.`,
      ],
      rude: [
        `말이 세지면 지는 겁니다. 표현에서 감점, ${W.label} 승.`,
        `${L.label}, 내용 이전에 말투가 패인입니다. ${W.label} 손.`,
      ],
      vibe: [
        `솔직히 둘 다 근거는 비슷한데, 문장 한 줄의 설득력에서 ${W.label} 판정승.`,
        `데이터로 갈리진 않네요. 그래도 제 취향은 ${W.label} 쪽입니다. 반박 시 ${L.label} 말이 맞음.`,
        `박빙입니다. ${p.arch}인 제 감으로는 ${W.label}.`,
      ],
    };
    return `${op} ${pickBy(T[v.reason] || T.vibe, s)}`;
  }

  // ───────────────────── 데이터 배틀 판결 엔진 ─────────────────────
  // GenRank 실제 answer_text에서 해당 브랜드가 나오는 문장을 찾아 발췌한다.
  // 전체 이름이 없으면 가장 긴 낱말(예: '농심 신라면' → '신라면')로 한 번 더 찾는다.
  function excerpt(text, name) {
    if (!text) return null;
    const clean = String(text).replace(/^\[샘플 응답\]\s*/, '');
    const sents = clean.split(/(?<=[.!?。])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    let hit = sents.find((x) => x.includes(name)) || null;
    if (!hit) {
      const toks = String(name).split(/\s+/).filter((t) => t.length >= 2).sort((a, b) => b.length - a.length);
      for (const t of toks) { hit = sents.find((x) => x.includes(t)) || null; if (hit) break; }
    }
    if (!hit) return null;
    const tidy = hit.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\[강조 표시 (?:시작|끝)\]/g, '').replace(/\s+/g, ' ').trim();
    return clip(tidy, 90);
  }

  // 전주 대비 순위 변동 표기 (GenRank rankings.previous_rank)
  function prevRankText(it) {
    const p = it.previousRank;
    if (p == null) return ' (전주 비교 없음)';
    if (p > it.rank) return ` (전주 ${p}위 ↑${p - it.rank})`;
    if (p < it.rank) return ` (전주 ${p}위 ↓${it.rank - p})`;
    return ' (전주와 같은 순위)';
  }

  function judgeData(cat, A, B) {
    const ia = cat.items.find((x) => x.name === A.item), ib = cat.items.find((x) => x.name === B.item);
    const votes = S.profiles.map((p) => {
      const ra = ia.byModel?.[p.id] ?? ia.mentionRate, rb = ib.byModel?.[p.id] ?? ib.mentionRate;
      const side = ra > rb ? 'A' : rb > ra ? 'B' : (ia.rank <= ib.rank ? 'A' : 'B');
      return { model: p, side, conf: Math.abs(ra - rb), ra, rb };
    });
    return finalize(votes, A, B, (v) => {
      const W = v.side === 'A' ? A : B;
      const wi = v.side === 'A' ? ia : ib;
      const op = pickBy(OPENERS[v.model.id], `${v.model.id}|${cat.key}|${A.item}|${B.item}`);
      // 최근 4주 순위 추이 (GenRank /history의 rankTrend: 주별 순위)
      const rt = (wi.rankTrend || []).filter((x) => typeof x === 'number');
      const r0 = rt.length >= 2 ? rt[0] : null, rN = rt.length >= 2 ? rt[rt.length - 1] : null;
      const trTxt = r0 == null ? '최근 4주 추이 데이터 없음'
        : r0 === rN ? `최근 4주 ${rN}위 유지`
        : rN < r0 ? `최근 4주 ${r0}위→${rN}위 ▲${r0 - rN}`
        : `최근 4주 ${r0}위→${rN}위 ▼${rN - r0}`;
      const q = excerpt(cat.responses?.[v.model.id], W.item);
      const cite = cat.citations?.[v.model.id]?.[0]?.domain;
      return {
        text: `${op} 최근 4주 답변에서 ${A.item} 언급률 ${pct(v.ra)} vs ${B.item} ${pct(v.rb)} — ${W.item}${josa(W.item, '이', '가')} 앞섭니다 (${trTxt}).`,
        quote: q, cite,
      };
    }, { ia, ib });
  }

  // ───────────────────── 공통: 집계 ─────────────────────
  function finalize(votes, A, B, commentFn, extra = {}) {
    const a = votes.filter((v) => v.side === 'A').length, b = 6 - a;
    let winner, tie = false;
    if (a !== b) winner = a > b ? 'A' : 'B';
    else {
      tie = true;
      const ca = votes.filter((v) => v.side === 'A').reduce((s, v) => s + v.conf, 0);
      const cb = votes.filter((v) => v.side === 'B').reduce((s, v) => s + v.conf, 0);
      winner = ca >= cb ? 'A' : 'B';
    }
    for (const v of votes) {
      const c = commentFn(v);
      Object.assign(v, typeof c === 'string' ? { text: c } : c);
    }
    return { votes, a, b, winner, tie, A, B, ...extra };
  }

  // ───────────────────── 렌더 ─────────────────────
  function partyLabel(side, name) { return name ? `${side === 'A' ? '원고' : '피고'} ${name}` : side === 'A' ? '원고(A)' : '피고(B)'; }

  function caseNo(seed) { return `2026고말 제${String(hash(seed) % 9000 + 1000)}호`; }

  async function renderResult(R, input) {
    const W = R.winner === 'A' ? R.A : R.B, L = R.winner === 'A' ? R.B : R.A;
    const wScore = R.winner === 'A' ? R.a : R.b, lScore = 6 - wScore;
    const title = input.mode === 'data'
      ? `${input.catName}: ${R.A.item} vs ${R.B.item}`
      : input.topic || `${clip(R.A.text, 14)} vs ${clip(R.B.text, 14)}`;

    $('#caseNo').textContent = caseNo(JSON.stringify(input));
    $('#caseTitle').textContent = `사건: ${title}`;
    const cb = $('#claimsBox'); cb.replaceChildren(
      el('div', { class: `claim a ${R.winner === 'A' ? 'win' : 'lose'}` }, el('b', {}, R.A.label), el('p', {}, input.mode === 'data' ? R.A.item : R.A.text)),
      el('div', { class: `claim b ${R.winner === 'B' ? 'win' : 'lose'}` }, el('b', {}, R.B.label), el('p', {}, input.mode === 'data' ? R.B.item : R.B.text)));
    $('#verdictText').textContent = R.tie
      ? `3 대 3 동률! 확신도 합산으로 ${W.label} 승`
      : `${wScore} 대 ${lScore}${NUM_RO[lScore]} ${W.label} 승!`;
    const dots = $('#voteDots'); dots.replaceChildren(...R.votes.map((v) =>
      el('span', { class: `dot ${v.side === 'A' ? 'a' : 'b'}`, title: `${v.model.name} → ${v.side}` }, AVATAR[v.model.id])));
    $('#sentence').textContent = `패자 ${J(L.label, '은', '는')} 「${input.penalty}」 벌칙에 처한다.`;
    $('#stamp').textContent = wScore >= 5 ? '압승' : R.tie ? '신승' : '판결';

    // 증거 자료 (데이터 모드)
    const ev = $('#evidence');
    if (input.mode === 'data') {
      ev.hidden = false;
      const win = R.cat.window ? `${R.cat.window.from_week} ~ ${R.cat.window.to_week}` : '';
      ev.replaceChildren(el('h3', {}, '📂 증거 자료'),
        ...[R.ia, R.ib].map((it, i) => el('div', { class: `ev-row ${i ? 'b' : 'a'}` },
          el('b', {}, it.name),
          el('span', {}, `전체 ${it.rank}위${prevRankText(it)} · 4주 언급률 ${pct(it.mentionRate)}`),
          sparkline(it.trend || []))),
        el('p', { class: 'hint' }, `질문: “${R.cat.question || R.cat.name}” · GenRank 최근 4주(${win}) 순위·점수 추이 · 선 그래프 = 주별 GenRank 점수`));
    } else ev.hidden = true;

    // 배심원 말풍선 (순차 등장)
    const jury = $('#jury'); jury.replaceChildren();
    R.votes.forEach((v, i) => {
      const side = v.side === 'A' ? R.A : R.B;
      const li = el('li', { class: `bubble ${v.side === 'A' ? 'a' : 'b'}`, style: `animation-delay:${i * 0.12}s` },
        avatar(v.model),
        el('div', { class: 'bubble-body' },
          el('div', { class: 'bubble-head' }, el('b', {}, v.model.name), el('span', { class: `pick ${v.side === 'A' ? 'a' : 'b'}` }, `${side.label} 지지`)),
          el('p', {}, v.text),
          v.quote ? el('blockquote', {}, `“${v.quote}”`) : null,
          v.cite ? el('small', {}, `주요 인용 출처: ${v.cite}`) : null));
      jury.append(li);
    });

    $('#result').hidden = false;
    S.last = { R, input, W, L, title };
    $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function sparkline(vals) {
    const arr = Array.isArray(vals) ? vals : [];
    const ptsv = arr.map((v, i) => ({ v, i })).filter((o) => typeof o.v === 'number' && Number.isFinite(o.v));
    if (ptsv.length < 2) return el('span');
    const w = 80, h = 24, mx = Math.max(...ptsv.map((o) => o.v)), mn = Math.min(...ptsv.map((o) => o.v));
    const pts = ptsv.map(({ v, i }) => `${(i / Math.max(1, arr.length - 1)) * w},${h - 2 - ((v - mn) / Math.max(0.01, mx - mn)) * (h - 4)}`).join(' ');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('class', 'spark');
    const pl = document.createElementNS(ns, 'polyline'); pl.setAttribute('points', pts); svg.append(pl);
    return svg;
  }

  // ───────────────────── 입력 처리 ─────────────────────
  function setMode(mode) {
    S.mode = mode;
    $$('.tab').forEach((t) => { const on = t.dataset.mode === mode; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
    $$('.mode-free').forEach((n) => (n.hidden = mode !== 'free'));
    $$('.mode-data').forEach((n) => (n.hidden = mode !== 'data'));
    $('#formError').textContent = '';
    if (mode === 'data' && !$('#itemA').options.length) loadCategory($('#catSelect').value);
  }

  async function loadCategory(key) {
    if (!key) return null;
    if (!S.catCache[key]) S.catCache[key] = await getJSON(`data/${encodeURIComponent(key)}.json`);
    const cat = S.catCache[key];
    for (const [id, def] of [['#itemA', 0], ['#itemB', 1]]) {
      const s = $(id); const prev = s.value;
      s.replaceChildren(...cat.items.map((it) => el('option', { value: it.name }, `${it.rank}위 ${it.name}`)));
      s.value = cat.items.some((x) => x.name === prev) ? prev : cat.items[Math.min(def, cat.items.length - 1)].name;
    }
    return cat;
  }

  function readInput() {
    const pm = $('input[name=pmode]:checked').value;
    const custom = $('#penaltyCustom').value.trim();
    return {
      mode: S.mode,
      nameA: $('#nameA').value.trim(), nameB: $('#nameB').value.trim(),
      topic: $('#topic').value.trim(),
      a: $('#claimA').value.trim(), b: $('#claimB').value.trim(),
      cat: $('#catSelect').value, ia: $('#itemA').value, ib: $('#itemB').value,
      penalty: pm === 'custom' && custom ? custom : PENALTIES[Math.floor(Math.random() * PENALTIES.length)],
    };
  }

  function fillInput(i) {
    if (i.cat && [...$('#catSelect').options].some((o) => o.value === i.cat)) $('#catSelect').value = i.cat;
    setMode(i.mode === 'data' ? 'data' : 'free');
    $('#nameA').value = i.nameA || ''; $('#nameB').value = i.nameB || '';
    $('#topic').value = i.topic || ''; $('#claimA').value = i.a || ''; $('#claimB').value = i.b || '';
    if (i.cat) $('#catSelect').value = i.cat;
  }

  async function run(input, { animate = true } = {}) {
    const err = $('#formError'); err.textContent = '';
    let R;
    if (input.mode === 'free') {
      if (input.a.length < 2 || input.b.length < 2) { err.textContent = '원고와 피고 주장을 모두 적어주세요.'; return; }
      R = judgeFree({ text: input.a, label: partyLabel('A', input.nameA) }, { text: input.b, label: partyLabel('B', input.nameB) });
    } else {
      const cat = await loadCategory(input.cat);
      if (input.ia) $('#itemA').value = input.ia;
      if (input.ib) $('#itemB').value = input.ib;
      input.ia = $('#itemA').value; input.ib = $('#itemB').value;
      if (!cat) { err.textContent = '카테고리를 불러오지 못했어요.'; return; }
      if (input.ia === input.ib) { err.textContent = '서로 다른 대상을 골라주세요.'; return; }
      input.catName = cat.name;
      R = judgeData(cat, { item: input.ia, label: partyLabel('A', input.nameA) }, { item: input.ib, label: partyLabel('B', input.nameB) });
      R.cat = cat;
    }
    if (animate) {
      $('#result').hidden = true;
      const d = $('#deliberation'); d.hidden = false; d.scrollIntoView({ behavior: 'smooth', block: 'center' });
      for (const m of S.profiles) { $('#delibText').textContent = `${m.name} 심의 중…`; await new Promise((r) => setTimeout(r, 230)); }
      d.hidden = true;
    }
    await renderResult(R, input);
  }

  // ───────────────────── 공유 링크 ─────────────────────
  const b64e = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

  function shareURL() {
    const i = S.last.input;
    const o = i.mode === 'data'
      ? { m: 'd', c: i.cat, x: i.ia, y: i.ib, na: i.nameA, nb: i.nameB, p: i.penalty }
      : { m: 'f', t: i.topic, a: i.a, b: i.b, na: i.nameA, nb: i.nameB, p: i.penalty };
    return `${location.origin}${location.pathname}#v=${b64e(o)}`;
  }

  function fromHash() {
    const m = location.hash.match(/#v=([\w-]+)/);
    if (!m) return null;
    try {
      const o = b64d(m[1]);
      const s = (x, n) => String(x ?? '').slice(0, n);
      return o.m === 'd'
        ? { mode: 'data', cat: s(o.c, 80), ia: s(o.x, 80), ib: s(o.y, 80), nameA: s(o.na, 10), nameB: s(o.nb, 10), penalty: s(o.p, 40) || PENALTIES[0] }
        : { mode: 'free', topic: s(o.t, 40), a: s(o.a, 120), b: s(o.b, 120), nameA: s(o.na, 10), nameB: s(o.nb, 10), penalty: s(o.p, 40) || PENALTIES[0] };
    } catch { return null; }
  }

  async function share() {
    const url = shareURL();
    const text = `⚖️ ${S.last.title} — ${$('#verdictText').textContent}`;
    if (navigator.share) { try { await navigator.share({ title: 'AI 6인 말싸움 종결 재판소', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('판결 링크를 복사했어요'); }
    catch { prompt('링크를 복사하세요', url); }
  }

  // ───────────────────── 이미지 저장 (캔버스 직접 렌더) ─────────────────────
  function wrap(ctx, text, x, y, maxW, lh, maxLines) {
    const lines = []; let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW) { lines.push(line); line = ch; if (lines.length === maxLines) break; } else line += ch;
    }
    if (lines.length < maxLines && line) lines.push(line);
    else if (lines.length === maxLines && line) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return lines.length * lh;
  }

  async function saveImage() {
    await document.fonts?.ready;
    const { R, title, L } = S.last;
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); const F = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, system-ui, sans-serif`;
    x.fillStyle = '#14151d'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fbf6ea'; roundRect(x, 50, 50, W - 100, H - 100, 36); x.fill();
    x.fillStyle = '#8a7a55'; x.font = F(600, 28); x.fillText(`${$('#caseNo').textContent} · AI 6인 말싸움 종결 재판소`, 100, 120);
    x.fillStyle = '#1b1c24'; x.font = F(800, 46); let y = 190 + wrap(x, `사건: ${title}`, 100, 190, W - 400, 58, 2);
    x.font = F(600, 30); x.fillStyle = '#2b5cd6'; y += wrap(x, `${R.A.label}: ${R.A.item || R.A.text}`, 100, y + 20, W - 200, 40, 2) + 10;
    x.fillStyle = '#d6452b'; y += wrap(x, `${R.B.label}: ${R.B.item || R.B.text}`, 100, y + 20, W - 200, 40, 2) + 40;
    x.fillStyle = '#1b1c24'; x.font = F(900, 52); y += wrap(x, $('#verdictText').textContent, 100, y + 50, W - 200, 64, 2) + 50;
    R.votes.forEach((v, i) => {
      x.fillStyle = v.side === 'A' ? '#2b5cd6' : '#d6452b';
      x.beginPath(); x.arc(130 + i * 95, y, 36, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.font = F(800, 22); x.textAlign = 'center'; x.fillText(AVATAR[v.model.id], 130 + i * 95, y + 8); x.textAlign = 'left';
    });
    y += 80;
    // 배심원 한 줄 평: 이름(색) + 본문을 같은 폰트로 이어 쓰고 이름만 덧칠 → 최대 2줄
    y = Math.max(y, 0) + 10;
    x.font = F(600, 24);
    for (const v of R.votes) {
      if (y > H - 250) break;
      x.fillStyle = '#3a3b45'; const used = wrap(x, `${v.model.name}  ${v.text}`, 100, y, W - 200, 31, 2);
      x.fillStyle = v.model.color; x.fillText(v.model.name, 100, y);
      y += used + 16;
    }
    x.fillStyle = '#b3261e'; x.font = F(700, 30); wrap(x, `벌칙: ${L.label} → ${S.last.input.penalty}`, 100, H - 170, W - 200, 38, 1);
    x.fillStyle = '#8a7a55'; x.font = F(500, 22);
    x.fillText(`출처: GenRank.com · 측정 주 ${S.meta?.weekStart || ''} 주차 (최근 4주 집계)${S.meta?.sample ? ' (샘플)' : ''}`, 100, H - 110);
    x.fillText('AI가 추천한 순위는 품질이나 판매 순위가 아닙니다.', 100, H - 78);
    // 도장
    x.save(); x.translate(W - 190, 200); x.rotate(-0.25); x.strokeStyle = '#c8102e'; x.lineWidth = 8;
    x.beginPath(); x.arc(0, 0, 80, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#c8102e'; x.font = F(900, 52); x.textAlign = 'center';
    x.fillText($('#stamp').textContent, 0, 18); x.restore();

    c.toBlob(async (blob) => {
      const file = new File([blob], 'ai-court-verdict.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: '판결문' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = el('a', { href: URL.createObjectURL(blob), download: 'ai-court-verdict.png' }); a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('판결문 이미지를 저장했어요');
    }, 'image/png');
  }
  function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  // ───────────────────── 초기화 ─────────────────────
  async function init() {
    // 프리셋 칩
    $('#presetChips').append(...PRESETS.map((p) => el('button', { type: 'button', class: 'chip', onclick: () => { $('#topic').value = p.t; $('#claimA').value = p.a; $('#claimB').value = p.b; } }, p.t)));
    $$('.tab').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
    $$('input[name=pmode]').forEach((r) => r.addEventListener('change', () => { $('#penaltyCustom').hidden = r.value !== 'custom' || !r.checked; }));
    $('#catSelect').addEventListener('change', (e) => loadCategory(e.target.value).catch(() => toast('카테고리 로드 실패')));
    $('#caseForm').addEventListener('submit', (e) => { e.preventDefault(); run(readInput()); });
    $('#saveImg').addEventListener('click', saveImage);
    $('#shareLink').addEventListener('click', share);
    $('#retry').addEventListener('click', () => { $('#result').hidden = true; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    try {
      const [meta, sources, cats] = await Promise.all([getJSON('data/meta.json'), getJSON('data/sources.json'), getJSON('data/categories.json')]);
      S.meta = meta; if (Array.isArray(meta.models) && meta.models.length === 6) S.models = meta.models;
      S.categories = cats.categories || [];
      S.profiles = buildProfiles(sources);
      $('#weekLabel').textContent = meta.weekLabel || `${meta.weekStart} ~ ${meta.weekEnd}`;
      $('#sampleBanner').hidden = !meta.sample;
      $('#catCount').textContent = `(${S.categories.length}${meta.totalCategories ? ` / 전체 ${meta.totalCategories}` : ''}개)`;
    } catch (e) {
      console.error(e);
      S.profiles = buildProfiles({});
      toast('데이터를 불러오지 못했어요. 기본 성향으로 판결합니다.');
    }
    // 카테고리 셀렉트 (그룹별)
    const groups = {};
    for (const c of S.categories) (groups[c.group || '기타'] ??= []).push(c);
    $('#catSelect').replaceChildren(...Object.entries(groups).map(([g, cs]) =>
      el('optgroup', { label: g }, ...cs.map((c) => el('option', { value: c.key }, c.name)))));
    if (!S.categories.length) $$('.tab')[1].disabled = true;
    renderProfiles();

    const shared = fromHash();
    if (shared) { fillInput(shared); run(shared, { animate: false }); }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
