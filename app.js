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
    gemini: ['영상·뉴스파로서 말하자면,', '제 출처 성향으로 보면,', '판단해 보면,'],
    naver_briefing: ['블로그파로서 말하자면,', '네이버 브리핑입니다.', '후기 감성으로 보면,'],
    naver_aitab: ['실속파 AI탭 의견:', 'AI탭이 정리했어요:', '현실적으로 보면,'],
    google_aio: ['AI 개요:', '요약하면 —', '한 줄로 정리하면,'],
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
    // 브랜드 이름이 들어 있어 GenRank 실데이터로 자동 연결되는 예시
    { t: '카스 vs 테라 🍺', a: '카스가 국민 맥주지. 어느 식당을 가도 다 있음 ㅋㅋ', b: '요즘은 테라지. 청량감이 확실히 다르고 다들 테라 시킴', data: true },
    { t: '스타벅스 vs 메가커피 ☕', a: '공부할 땐 스타벅스가 최고. 자리 넓고 분위기가 다름', b: '메가커피가 가성비 압승. 같은 돈이면 두 잔 마심', data: true },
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
  const S = { mode: 'free', meta: null, models: MODELS_DEFAULT, profiles: [], categories: [], catKeys: new Set(), catCache: {}, index: null, last: null };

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
      return { ...m, share, groups, raw4, topDomains: raw[m.id]?.topDomains || [], real: !!raw[m.id] };
    });
    const ARCH = { official: '공식·백과형', community: '커뮤니티·블로그형', trend: '트렌드·영상형', shop: '쇼핑·실속형' };
    const gMean = {};
    for (const k of Object.keys(ARCH)) gMean[k] = base.reduce((a, p) => a + p.groups[k], 0) / base.length;
    for (const p of base) {
      // 상대적으로 가장 튀는 출처군 = 그 AI의 '성향' (비중 / 6명 평균)
      p.strong = Object.fromEntries(Object.keys(ARCH).map((k) => [k, p.groups[k] >= gMean[k]]));
      p.archKey = Object.keys(ARCH).sort((x, y) => p.groups[y] / (gMean[y] || 1) - p.groups[x] / (gMean[x] || 1))[0];
      p.arch = ARCH[p.archKey];
    }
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
        el('div', { class: 'prof-head' }, avatar(p), el('b', {}, p.name, p.apiName ? el('small', { class: 'api' }, ` ${p.apiName}`) : null), el('span', { class: 'arch' }, p.arch)),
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
    const seedBase = [A.text, B.text].sort().join('|'); // 순서와 무관한 시드
    const keys = ['logic', 'heart', 'trend', 'practical', 'norm'];
    const votes = S.profiles.map((p) => {
      const score = (an, side) => {
        let s = an.clarity - an.shout - an.rude * (p.id === 'claude' ? 0.45 : 0.25);
        for (const k of keys) s += p.w[k] * an.f[k];
        // 배심원 개인 취향(결정적 난수): 자리(A/B)가 아니라 '이 주장 vs 저 주장'에 묶어 순서를 바꿔도 같은 값
        return s + (seeded(`${p.id}|${side === 'A' ? A.text : B.text}|vs|${side === 'A' ? B.text : A.text}`) - 0.5) * 0.5;
      };
      const sa = score(fa, 'A'), sb = score(fb, 'B');
      // 완전 동점이면 주장 텍스트로 정해서 자리와 무관하게
      const side = sa !== sb ? (sa > sb ? 'A' : 'B') : (A.text <= B.text ? 'A' : 'B');
      const [win, lose] = side === 'A' ? [fa, fb] : [fb, fa];
      // 이 배심원이 결정적으로 본 포인트
      let best = 'vibe', bestV = 0.06;
      for (const k of keys) { const v = p.w[k] * (win.f[k] - lose.f[k]); if (v > bestV) { best = k; bestV = v; } }
      if (lose.rude && !win.rude) best = 'rude';
      const kws = [...new Set([...(win.hits[best] || []), ...Object.values(win.hits).flat()])];
      return { model: p, side, conf: Math.abs(sa - sb), reason: best, kws };
    });
    const used = { tpl: new Set(), kw: new Set() }; // 한 판결 안에서 같은 문장·같은 키워드 반복 금지
    return finalize(votes, A, B, (v) => freeComment(v, A, B, seedBase, used));
  }

  function freeComment(v, A, B, seedBase, used) {
    const p = v.model;
    const W = v.side === 'A' ? A : B, L = v.side === 'A' ? B : A;
    const s = `${p.id}|c|${seedBase}`;
    const op = pickBy(OPENERS[p.id] || ['판결합니다.'], s + 'o');
    // 아직 다른 배심원이 안 짚은 키워드를 우선
    const kwRaw = v.kws.find((k) => !used.kw.has(k)) || v.kws[0] || null;
    if (kwRaw) used.kw.add(kwRaw);
    const kw = kwRaw ? `'${kwRaw}'` : '그 한마디';
    const g = p.groups;
    const top = p.topDomains[0]?.domain;
    const T = {
      logic: [
        `${L.label} 쪽은 감정은 알겠는데 근거가 안 보여요. 인용의 ${pct(g.official)}를 공식·백과에서 가져오는 저는 ${kw}에 한 표.`,
        `${kw}처럼 기준을 세운 쪽이 이깁니다. 출처 ${pct(g.official)}가 공식·백과인 제 눈엔 ${W.label} 논리가 더 단단해요.`,
        `주장은 근거로 하는 겁니다. ${J(kw, '이', '가')} 들어간 순간 ${W.label} 쪽으로 기울었어요.`,
        `팩트 체크 결과 ${W.label} 승. ${kw} 하나가 ${L.label} 세 줄보다 무겁습니다.`,
      ],
      heart: [
        `맞는 말 대잔치보다 마음이 먼저죠. ${kw} 이 부분에서 ${W.label} 손 들어줍니다.`,
        `후기 읽어 보면 결국 ${kw}에서 싸움이 납니다. 그 마음을 짚은 ${W.label} 승.`,
        `인용의 ${pct(g.community)}가 블로그·커뮤니티 후기인 저는 사람 마음 편이에요. ${kw} → ${W.label}.`,
        `${L.label} 말이 틀린 건 아닌데, ${kw}에 담긴 서운함이 더 크게 들립니다. ${W.label} 쪽.`,
      ],
      trend: [
        `요즘 분위기 모르세요? 댓글창 여론은 이미 ${W.label}. ${kw}, 이게 국룰입니다.`,
        `뉴스·영상 출처 ${pct(g.trend)}인 제가 보기에 ${J(kw, '은', '는')} 지금 대세 키워드. ${W.label} 판정승.`,
        `유행은 거스르는 게 아니죠. ${kw} 한마디에서 ${W.label}의 시대감각이 보입니다.`,
        `${L.label}, 그건 작년 감성이에요. 지금은 ${kw}. ${W.label} 승.`,
      ],
      practical: [
        `결국 시간·돈 덜 드는 쪽이 이깁니다. ${kw} 한 단어로 ${W.label} 실속 승.`,
        `쇼핑·리뷰 출처 ${pct(g.shop)}인 실속파로서, ${kw} 따지는 ${W.label} 편.`,
        `가성비로 계산기 두드려 보면 답 나옵니다. ${kw} 기준 ${W.label} 승.`,
        `낭만은 ${L.label}, 현실은 ${W.label}. ${kw}에서 갈렸어요.`,
      ],
      norm: [
        `${kw} — 이건 선의 문제예요. 상식선에서 ${J(W.label, '이', '가')} 더 설득력 있습니다.`,
        `관계엔 룰이 있죠. ${J(kw, '을', '를')} 짚은 ${W.label} 승, ${J(L.label, '은', '는')} 한 번만 더 생각해 보세요.`,
        `역지사지 해 보면 ${kw}에서 답이 나옵니다. ${W.label} 쪽이 매너 있어요.`,
        `둘이 정한 약속이 우선입니다. ${kw} 기준으로 ${W.label} 승.`,
      ],
      rude: [
        `말이 세지면 지는 겁니다. 표현에서 감점, ${W.label} 승.`,
        `${L.label}, 내용 이전에 말투가 패인입니다. ${W.label} 손.`,
        `흥분한 쪽이 집니다. 차분하게 말한 ${W.label} 승.`,
      ],
      vibe: [
        `솔직히 둘 다 근거는 비슷한데, 문장 한 줄의 설득력에서 ${W.label} 판정승.`,
        `데이터로 갈리진 않네요. 그래도 제 취향은 ${W.label} 쪽입니다. 반박 시 ${L.label} 말이 맞음.`,
        `박빙입니다. ${p.arch}인 제 감으로는 ${W.label}.`,
        top ? `제가 제일 많이 인용하는 곳이 ${top}인데, 거기 분위기라면 ${W.label} 편일 거예요.` : `동전 던지기 직전까지 갔지만 ${W.label}.`,
        `결정적 한 방은 없지만 ${W.label} 쪽 문장이 더 자신감 있어 보여요.`,
        `${L.label}도 일리 있음. 근데 한 표만 줘야 하니까 ${W.label}.`,
      ],
    };
    // 아직 안 쓴 템플릿 중에서 고르고, 다 썼으면 vibe에서, 그것도 다 썼으면 아무거나
    // 수치를 내세우는 문장(%)은 그 출처군이 이 AI의 강점(6명 평균 이상)일 때만 쓴다
    const STAT = { logic: 'official', heart: 'community', trend: 'trend', practical: 'shop' };
    const okStat = (key, t) => !/\d+%/.test(t) || !STAT[key] || p.strong?.[STAT[key]];
    const pool = (key) => (T[key] || []).map((t, i) => ({ t, id: `${key}${i}` })).filter((x) => !used.tpl.has(x.id) && okStat(key, x.t));
    let cand = pool(v.reason);
    if (!cand.length) cand = pool('vibe');
    if (!cand.length) cand = (T[v.reason] || T.vibe).map((t, i) => ({ t, id: `${v.reason}${i}` })).filter((x) => okStat(v.reason, x.t));
    if (!cand.length) cand = T.vibe.map((t, i) => ({ t, id: `vibe${i}` }));
    const pick = cand[hash(s) % cand.length];
    used.tpl.add(pick.id);
    return `${op} ${pick.t}`;
  }

  // ───────────────────── 브랜드 이름 색인 (자유 모드 자동 연결 · 검색) ─────────────────────
  // data/items-index.json: [[별칭, 카테고리 key, 항목 이름, 순위], ...] (긴 별칭부터 정렬)
  function loadIndex() {
    if (!S.index) {
      S.index = getJSON('data/items-index.json')
        .then((j) => {
          let entries = j.entries || [];
          if (j.v === 2) {
            entries = [];
            for (const [ci, name, rank, extra] of j.items || []) {
              const key = j.cats[ci];
              entries.push([name, key, name, rank]);
              for (const a of extra || []) entries.push([a, key, name, rank]);
            }
          }
          // 긴 별칭부터 매칭
          return entries.filter((e) => S.catKeys.has(e[1])).sort((x, y) => y[0].length - x[0].length || x[3] - y[3]);
        })
        .catch(() => { S.index = null; return []; });
    }
    return S.index;
  }
  // 짧은 이름(한글 2자·영문 3자 이하)은 '다짐'·'라인' 같은 일반 단어 오탐을 막기 위해 토큰 단위로만 맞춘다
  const PARTICLE = /(이랑|랑|하고|보다|에서|으로|로|이가|이는|이지|이냐|이|가|은|는|을|를|도|만|의|파|지|임|냐|야|요|쪽)$/;
  function findMentions(text, entries) {
    const lower = text.toLowerCase();
    const tokSet = new Set();
    for (const t of text.split(/[\s,.!?~·…"'“”‘’()\[\]/]+/).filter(Boolean)) {
      let u = t.toLowerCase(); tokSet.add(u);
      for (let i = 0; i < 2; i++) { const v = u.replace(PARTICLE, ''); if (v === u || v.length < 2) break; u = v; tokSet.add(u); }
    }
    const hangulToks = [...tokSet].filter((t) => /^[가-힣]{2,}$/.test(t));
    const out = [], seen = new Set();
    for (const [alias, key, item, rank] of entries) {
      const a = alias.toLowerCase();
      const short = /[가-힣]/.test(alias) ? alias.length <= 2 : alias.length <= 3;
      let weak = false;
      let hit = short ? tokSet.has(a) : lower.includes(a);
      // 약칭: 토큰이 이름의 앞부분이고 차이가 3자 이내 (불닭 → 불닭볶음면, 메가 → 메가커피)
      if (!hit && /^[가-힣]/.test(a)) hit = weak = hangulToks.some((t) => a.startsWith(t) && a.length - t.length <= 3);
      if (!hit) continue;
      const id = `${key}|${item}`;
      if (!seen.has(id)) { seen.add(id); out.push({ key, item, rank: rank + (weak ? 15 : 0), id }); }
    }
    return out;
  }
  /** 원고·피고 주장에서 같은 카테고리의 서로 다른 브랜드를 찾으면 { key, a, b } */
  async function findLink(textA, textB) {
    const entries = await loadIndex();
    if (!entries.length) return null;
    const ma = findMentions(textA, entries), mb = findMentions(textB, entries);
    const inA = new Set(ma.map((x) => x.id)), inB = new Set(mb.map((x) => x.id));
    let best = null;
    for (const x of ma) for (const y of mb) {
      if (x.key !== y.key || x.item === y.item) continue;
      // 양쪽 주장에 다 나오는 이름은 누구 편인지 애매하므로 뒤로 미룸
      const sc = (inB.has(x.id) ? 50 : 0) + (inA.has(y.id) ? 50 : 0) + x.rank + y.rank;
      if (!best || sc < best.sc) best = { key: x.key, a: x.item, b: y.item, sc };
    }
    return best;
  }

  // ───────────────────── 데이터 배틀 판결 엔진 ─────────────────────
  // GenRank 실제 answer_text에서 해당 브랜드가 나오는 문장을 찾아 발췌한다.
  // 전체 이름이 없으면 가장 긴 낱말(예: '농심 신라면' → '신라면')로 한 번 더 찾는다.
  function excerpt(text, name) {
    if (!text) return null;
    const clean = String(text).replace(/^\[샘플 응답\]\s*/, '');
    // (주의) lookbehind 정규식은 iOS 16.3 이하 사파리에서 문법 오류 → 앱 전체가 안 뜸. 쓰지 말 것
    const sents = clean.replace(/([.!?。])\s+/g, '$1\n').split(/\n+/).map((x) => x.trim()).filter(Boolean);
    let hit = sents.find((x) => x.includes(name)) || null;
    if (!hit) {
      const toks = String(name).split(/\s+/).filter((t) => t.length >= 2).sort((a, b) => b.length - a.length);
      for (const t of toks) { hit = sents.find((x) => x.includes(t)) || null; if (hit) break; }
    }
    if (!hit) return null;
    const tidy = hit.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\[강조 표시 (?:시작|끝)\]/g, '').replace(/^[\s*\-•·]+/, '').replace(/\s*\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
    // 대상 이름이 문장 뒤쪽에 있으면 이름 앞 20자부터 보여 줘서 이름이 잘리지 않게
    const toks = [name, ...String(name).split(/\s+/).filter((t) => t.length >= 2)];
    const at = Math.max(-1, ...toks.map((t) => tidy.indexOf(t)).filter((i) => i >= 0).slice(0, 1));
    const start = at > 30 ? at - 20 : 0;
    return (start ? '…' : '') + clip(tidy.slice(start), 90);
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
      // 언급률이 같으면 억지로 순위 높은 쪽에 주지 않고 기권 (예전엔 동률 18%가 전부 상위 순위 표였음)
      const side = ra > rb ? 'A' : rb > ra ? 'B' : 'X';
      return { model: p, side, conf: Math.abs(ra - rb), ra, rb };
    });
    const scoreOf = (it) => (typeof it.score === 'number' ? it.score : -it.rank);
    const usedAngles = new Set(); // 한 판결 안에서 같은 각도 반복 금지
    return finalize(votes, A, B, (v) => {
      const op = pickBy(OPENERS[v.model.id], `${v.model.id}|${cat.key}|${A.item}|${B.item}`);
      if (v.side === 'X') {
        const ABST = [
          `${op} 제 답변에선 ${A.item}·${B.item} 둘 다 언급률 ${pct(v.ra)}로 똑같았어요. 이번 판결은 기권합니다.`,
          `${op} ${A.item} ${pct(v.ra)} vs ${B.item} ${pct(v.rb)}, 완전 동률이라 한쪽 손을 들 수가 없네요. 기권.`,
        ];
        const t = v.ra === 0 ? `${op} 제 답변에는 ${A.item}도 ${B.item}도 한 번도 안 나왔어요. 판단할 근거가 없어 기권합니다.` : pickBy(ABST, `${v.model.id}|x|${cat.key}`);
        return { text: t, quote: null, cite: null };
      }
      const W = v.side === 'A' ? A : B, Lo = v.side === 'A' ? B : A;
      const wi = v.side === 'A' ? ia : ib, li = v.side === 'A' ? ib : ia;
      const wr = v.side === 'A' ? v.ra : v.rb, lr = v.side === 'A' ? v.rb : v.ra;
      const w = W.item, l = Lo.item, n = pct(wr), m = pct(lr);
      const gap = Math.round(Math.abs(wr - lr) * 100);
      // 최근 4주 순위 추이 (GenRank /history의 rankTrend: 주별 순위)
      const rt = (wi.rankTrend || []).filter((x) => typeof x === 'number');
      const r0 = rt.length >= 2 ? rt[0] : null, rN = rt.length >= 2 ? rt[rt.length - 1] : null;
      const q = excerpt(cat.responses?.[v.model.id], w);
      const cite = cat.citations?.[v.model.id]?.[0]?.domain;
      const ga = (x) => J(x, '이', '가'), eun = (x) => J(x, '은', '는');

      // 배심원마다 다른 근거(각도)로 말하게: 언급률 격차 / 순위 추이 / 전주 대비 / 전체 평균 대비 / 0회 언급 / 성향
      const ANGLES = [
        () => (gap >= 15 ? `비교가 안 돼요. ${w} ${n}, ${l} ${m}로 ${gap}%p 차이입니다.`
          : gap <= 5 ? `근소합니다. ${w} ${n} vs ${l} ${m}, ${gap}%p 차이로 ${w} 손.`
          : `제 답변에서 ${w} ${n} vs ${l} ${m}, ${gap}%p 차이로 ${ga(w)} 앞섭니다.`),
        () => (r0 == null ? null
          : rN < r0 ? `${eun(w)} 최근 4주 ${r0}위→${rN}위로 올라오는 중이에요. 제 답변에서도 ${w} ${n} vs ${l} ${m}.`
          : rN > r0 ? `${eun(w)} 최근 4주 ${r0}위→${rN}위로 주춤하지만, 제 답변에선 여전히 ${w} ${n} vs ${l} ${m}로 우세합니다.`
          : `${eun(w)} 최근 4주 내내 ${rN}위를 지켰고, 제 답변에서도 ${w} ${n} vs ${l} ${m}로 앞섭니다.`),
        () => (wi.previousRank == null ? null
          : wi.rank > li.rank ? `이번 주 순위는 ${ga(l)} ${li.rank}위로 위지만(${w} ${wi.rank}위), 제 답변에선 ${w} ${n} vs ${l} ${m}로 뒤집힙니다.`
          : `${eun(w)} 이번 주 ${wi.rank}위(전주 ${wi.previousRank}위), ${eun(l)} ${li.rank}위예요. 제 답변에서도 ${w} ${n} vs ${l} ${m}.`),
        () => {
          const ow = wi.mentionRate ?? 0, ol = li.mentionRate ?? 0;
          if (ow < ol) return `AI 6곳 전체로는 ${l} ${pct(ol)} vs ${w} ${pct(ow)}로 ${ga(l)} 앞서지만, 제 답변에선 ${w} ${n} vs ${m}로 반대예요.`;
          const og = Math.round((ow - ol) * 100);
          return `AI 6곳 전체로는 ${w} ${pct(ow)} vs ${l} ${pct(ol)}인데, 제 답변에선 ${n} vs ${m}로 ${gap > og ? '차이가 더 벌어졌어요' : gap < og ? '차이가 좁지만 그래도' : '같은 흐름이에요'}. ${w} 지지.`;
        },
        () => (lr === 0 ? `제 답변엔 ${ga(l)} 한 번도 안 나왔어요. ${w} ${n}로 완승.` : null),
        () => `${v.model.arch ? `${v.model.arch}인 ` : ''}제 답변 기준으로는 ${w} ${n}, ${l} ${m}. ${w} 지지합니다.`,
        // 예비 각도 (위 각도가 데이터가 없어 빠질 때)
        () => `한 줄 판결: ${w} ${n}, ${l} ${m}. 숫자가 ${w} 편입니다.`,
        () => `${l}도 선전했지만(${m}), 제 답변 속 존재감은 ${w}(${n}) 쪽이 더 큽니다.`,
      ];
      const idx = Math.max(0, S.profiles.indexOf(v.model));
      // 0회 언급이면 그 각도를 먼저 시도, 아니면 배심원 순서+대결별 시드로 시작 각도를 돌림
      const order = [];
      if (lr === 0) order.push(4);
      const start = (idx + hash(`${cat.key}|${A.item}|${B.item}`)) % ANGLES.length;
      for (let k = 0; k < ANGLES.length; k++) order.push((start + k) % ANGLES.length);
      let text = null;
      for (const ai of order) {
        if (usedAngles.has(ai)) continue;
        const t = ANGLES[ai]();
        if (t) { usedAngles.add(ai); text = t; break; }
      }
      if (!text) text = ANGLES[0]();
      return { text: `${op} ${text}`, quote: q, cite };
    }, {
      ia, ib,
      // 표가 같으면 GenRank 종합 점수로 결정
      tiebreak: () => ({ winner: scoreOf(ia) >= scoreOf(ib) ? 'A' : 'B', reason: 'GenRank 종합 점수로' }),
      // 순위가 낮은 쪽이 이기면 '이변'
      upset: (w) => (w === 'A' ? ia.rank > ib.rank : ib.rank > ia.rank),
    });
  }

  // ───────────────────── 공통: 집계 ─────────────────────
  function finalize(votes, A, B, commentFn, extra = {}) {
    const { tiebreak, upset: upsetFn, ...rest } = extra;
    const a = votes.filter((v) => v.side === 'A').length;
    const b = votes.filter((v) => v.side === 'B').length;
    const x = votes.length - a - b; // 기권
    let winner, tie = false, tieReason = '';
    if (a !== b) winner = a > b ? 'A' : 'B';
    else {
      tie = true;
      if (tiebreak) ({ winner, reason: tieReason } = tiebreak());
      else {
        const ca = votes.filter((v) => v.side === 'A').reduce((s, v) => s + v.conf, 0);
        const cb = votes.filter((v) => v.side === 'B').reduce((s, v) => s + v.conf, 0);
        winner = ca !== cb ? (ca > cb ? 'A' : 'B') : (String(A.text ?? A.item) <= String(B.text ?? B.item) ? 'A' : 'B');
        tieReason = '재판장 직권(점수 차)으로';
      }
    }
    for (const v of votes) {
      const c = commentFn(v);
      Object.assign(v, typeof c === 'string' ? { text: c } : c);
    }
    const upset = upsetFn ? upsetFn(winner) : false;
    return { votes, a, b, x, winner, tie, tieReason, upset, A, B, ...rest };
  }

  // ───────────────────── 렌더 ─────────────────────
  function partyLabel(side, name) { return name ? `${side === 'A' ? '원고' : '피고'} ${name}` : side === 'A' ? '원고(A)' : '피고(B)'; }

  function caseNo(seed) { return `2026고말 제${String(hash(seed) % 9000 + 1000)}호`; }

  async function renderResult(R, input) {
    const W = R.winner === 'A' ? R.A : R.B, L = R.winner === 'A' ? R.B : R.A;
    const wScore = R.winner === 'A' ? R.a : R.b, lScore = R.winner === 'A' ? R.b : R.a;
    const title = input.mode === 'data'
      ? `${input.catName}: ${R.A.item} vs ${R.B.item}`
      : input.topic || (R.linked ? `${R.A.item} vs ${R.B.item}` : `${clip(R.A.text, 14)} vs ${clip(R.B.text, 14)}`);
    const ln = $('#linkNote');
    ln.hidden = !R.linked;
    const staleWeek = input.week && S.meta?.weekStart && input.week !== S.meta.weekStart;
    if (staleWeek) ln.hidden = false;
    if (R.linked) ln.textContent = `🔗 주장 속 「${R.A.item}」·${J(`「${R.B.item}」`, '을', '를')} GenRank 「${R.cat.name}」 데이터에서 찾았어요. AI 6곳의 실제 답변 데이터로 판결합니다.`;
    if (staleWeek) ln.textContent = `${R.linked ? `${ln.textContent} ` : ''}🗓 ${input.week} 주차에 공유된 판결이라 최신 ${S.meta.weekStart} 주차 데이터로 다시 계산했어요. 결과가 달라졌을 수 있어요.`;

    $('#caseNo').textContent = caseNo(JSON.stringify(input));
    $('#caseTitle').textContent = `사건: ${title}`;
    const cb = $('#claimsBox'); cb.replaceChildren(
      el('div', { class: `claim a ${R.winner === 'A' ? 'win' : 'lose'}` }, el('b', {}, R.A.label), el('p', {}, R.A.text ?? R.A.item)),
      el('div', { class: `claim b ${R.winner === 'B' ? 'win' : 'lose'}` }, el('b', {}, R.B.label), el('p', {}, R.B.text ?? R.B.item)));
    const abst = R.x ? ` (기권 ${R.x})` : '';
    $('#verdictText').textContent = (R.upset ? '🚨 이변! ' : '') + (R.tie
      ? (R.a + R.b === 0 ? `전원 기권! ${R.tieReason} ${W.label} 승` : `${R.a} 대 ${R.b} 동률${abst}! ${R.tieReason} ${W.label} 승`)
      : `${wScore} 대 ${lScore}${NUM_RO[lScore]} ${W.label} 승!${abst}`);
    const sideCls = (v) => (v.side === 'A' ? 'a' : v.side === 'B' ? 'b' : 'x');
    const dots = $('#voteDots'); dots.replaceChildren(...R.votes.map((v) =>
      el('span', { class: `dot ${sideCls(v)}`, title: `${v.model.name} → ${v.side === 'X' ? '기권' : v.side}` }, AVATAR[v.model.id])));
    $('#sentence').textContent = `패자 ${J(L.label, '은', '는')} 「${input.penalty}」 벌칙에 처한다.`;
    $('#stamp').textContent = R.upset ? '이변' : wScore - lScore >= 4 ? '압승' : R.tie ? '신승' : '판결';
    $('#stamp').classList.toggle('upset', !!R.upset);

    // 증거 자료 (데이터 모드)
    const ev = $('#evidence');
    if (R.cat) {
      ev.hidden = false;
      const win = R.cat.window ? `${R.cat.window.from_week} ~ ${R.cat.window.to_week}` : '';
      ev.replaceChildren(el('h3', {}, '📂 증거 자료'),
        ...[R.ia, R.ib].map((it, i) => el('div', { class: `ev-row ${i ? 'b' : 'a'}` },
          el('div', { class: 'ev-info' },
            el('b', {}, it.name),
            el('span', {}, `전체 ${it.rank}위${prevRankText(it)} · 4주 언급률 ${pct(it.mentionRate)}`)),
          sparkline(it.trend || []))),
        el('p', { class: 'hint' }, `질문: “${R.cat.question || R.cat.name}” · GenRank 최근 4주(${win}) 순위·점수 추이 · 선 그래프 = 주별 GenRank 점수`));
    } else ev.hidden = true;

    // 배심원 말풍선 (순차 등장)
    const jury = $('#jury'); jury.replaceChildren();
    R.votes.forEach((v, i) => {
      const side = v.side === 'A' ? R.A : R.B;
      const li = el('li', { class: `bubble ${sideCls(v)}`, style: `animation-delay:${i * 0.12}s` },
        avatar(v.model),
        el('div', { class: 'bubble-body' },
          el('div', { class: 'bubble-head' }, el('b', {}, v.model.name, v.model.apiName ? el('small', { class: 'api' }, ` ${v.model.apiName}`) : null), el('span', { class: `pick ${sideCls(v)}` }, v.side === 'X' ? '기권' : `${side.label} 지지`)),
          el('p', {}, v.text),
          v.quote ? el('blockquote', {}, `“${v.quote}”`) : null,
          v.cite ? el('small', {}, `주요 인용 출처: ${v.cite}`) : null));
      jury.append(li);
    });

    $('#result').hidden = false;
    S.last = { R, input, W, L, title };
    try { S.ownHash = new URL(shareURL()).hash; history.replaceState(null, '', S.ownHash); } catch {}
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

  async function getCategory(key) {
    if (!key) return null;
    if (!S.catCache[key]) S.catCache[key] = getJSON(`data/${encodeURIComponent(key)}.json`).catch((e) => { delete S.catCache[key]; throw e; });
    return S.catCache[key];
  }

  let catFillSeq = 0;
  async function loadCategory(key) {
    const seq = ++catFillSeq;
    const cat = await getCategory(key);
    if (!cat || seq !== catFillSeq) return cat; // 뒤늦게 끝난 이전 요청이 선택을 덮어쓰지 않게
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

  const normText = (t) => String(t).replace(/\s+/g, '').toLowerCase();

  async function run(input, { animate = true, fromLink = false } = {}) {
    if (S.busy) return; // 판결 버튼 연타·카드 연타 방지
    const err = $('#formError'); err.textContent = '';
    const d = $('#deliberation');
    const fail = (msg) => { err.textContent = msg; if (fromLink) toast(msg); d.hidden = true; };

    // 네트워크 없이 바로 끝나는 검증
    if (input.mode === 'free') {
      if (input.a.length < 2 || input.b.length < 2) return fail('원고와 피고 주장을 모두 적어주세요.');
      if (normText(input.a) === normText(input.b)) return fail('원고와 피고 주장이 똑같아요. 서로 다른 주장을 적어주세요.');
    } else if (!S.catKeys.has(input.cat)) {
      return fail(fromLink ? '이 판결 링크의 카테고리는 이번 주 데이터에 없어요.' : '카테고리를 골라주세요.');
    }

    S.busy = true; $('#judgeBtn').disabled = true;
    // 심의 화면부터 띄운다 (느린 네트워크에서 데이터 받는 동안에도 바로 반응)
    if (animate) {
      $('#result').hidden = true; d.hidden = false;
      $('#delibText').textContent = '사건 접수 중…';
      d.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    try {
      let R;
      if (input.mode === 'free') {
        const LA = partyLabel('A', input.nameA), LB = partyLabel('B', input.nameB);
        if (animate) $('#delibText').textContent = 'GenRank 데이터에서 증거 찾는 중…';
        // 주장에 같은 카테고리의 브랜드가 양쪽에 있으면 GenRank 실데이터로 판결
        const link = await findLink(input.a, input.b).catch(() => null);
        const cat = link ? await getCategory(link.key).catch(() => null) : null;
        if (cat) {
          input.catName = cat.name;
          R = judgeData(cat, { item: link.a, text: input.a, label: LA }, { item: link.b, text: input.b, label: LB });
          R.cat = cat; R.linked = true;
        } else {
          R = judgeFree({ text: input.a, label: LA }, { text: input.b, label: LB });
        }
      } else {
        const cat = await loadCategory(input.cat);
        if (!cat) return fail('카테고리를 불러오지 못했어요.');
        const has = (n) => cat.items.some((x) => x.name === n);
        if (input.ia || input.ib) {
          // 공유 링크의 대상이 이번 주 상위 순위에서 빠졌으면 (주간 갱신으로 흔히 생김)
          if (!has(input.ia) || !has(input.ib)) return fail(fromLink ? '이 판결 링크의 대상이 이번 주 순위에서 빠졌어요. 대상을 다시 골라 주세요.' : '대상을 다시 골라주세요.');
          $('#itemA').value = input.ia; $('#itemB').value = input.ib;
        }
        input.ia = $('#itemA').value; input.ib = $('#itemB').value;
        if (input.ia === input.ib) return fail('서로 다른 대상을 골라주세요.');
        input.catName = cat.name;
        R = judgeData(cat, { item: input.ia, label: partyLabel('A', input.nameA) }, { item: input.ib, label: partyLabel('B', input.nameB) });
        R.cat = cat;
      }
      if (animate) {
        for (const m of S.profiles) { $('#delibText').textContent = `${m.name} 심의 중…`; await new Promise((r) => setTimeout(r, 230)); }
      }
      d.hidden = true;
      await renderResult(R, input);
    } catch (e) {
      console.error(e);
      fail('판결 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      S.busy = false; $('#judgeBtn').disabled = false;
    }
  }

  // ───────────────────── 공유 링크 ─────────────────────
  const b64e = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

  function shareURL() {
    const i = S.last.input;
    const o = i.mode === 'data'
      ? { m: 'd', c: i.cat, x: i.ia, y: i.ib, na: i.nameA, nb: i.nameB, p: i.penalty, w: S.meta?.weekStart }
      : { m: 'f', t: i.topic, a: i.a, b: i.b, na: i.nameA, nb: i.nameB, p: i.penalty, w: S.meta?.weekStart };
    return `${location.origin}${location.pathname}#v=${b64e(o)}`;
  }

  function fromHash() {
    const m = location.hash.match(/#v=([\w-]+)/);
    if (!m) return null;
    try {
      const o = b64d(m[1]);
      const s = (x, n) => String(x ?? '').slice(0, n);
      return o.m === 'd'
        ? { mode: 'data', cat: s(o.c, 80), ia: s(o.x, 80), ib: s(o.y, 80), nameA: s(o.na, 10), nameB: s(o.nb, 10), penalty: s(o.p, 40) || PENALTIES[0], week: s(o.w, 10) }
        : { mode: 'free', topic: s(o.t, 40), a: s(o.a, 120), b: s(o.b, 120), nameA: s(o.na, 10), nameB: s(o.nb, 10), penalty: s(o.p, 40) || PENALTIES[0], week: s(o.w, 10) };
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
    x.font = F(600, 30); x.fillStyle = '#2b5cd6'; y += wrap(x, `${R.A.label}: ${R.A.text || R.A.item}`, 100, y + 20, W - 200, 40, 2) + 10;
    x.fillStyle = '#d6452b'; y += wrap(x, `${R.B.label}: ${R.B.text || R.B.item}`, 100, y + 20, W - 200, 40, 2) + 40;
    x.fillStyle = '#1b1c24'; x.font = F(900, 52); y += wrap(x, $('#verdictText').textContent, 100, y + 50, W - 200, 64, 2) + 50;
    R.votes.forEach((v, i) => {
      x.fillStyle = v.side === 'A' ? '#2b5cd6' : v.side === 'B' ? '#d6452b' : '#9a9aa6';
      x.beginPath(); x.arc(130 + i * 95, y, 36, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.font = F(800, 22); x.textAlign = 'center'; x.fillText(AVATAR[v.model.id], 130 + i * 95, y + 8); x.textAlign = 'left';
    });
    y += 80;
    // 배심원 한 줄 평: 이름(색) + 본문을 같은 폰트로 이어 쓰고 이름만 덧칠 → 최대 2줄
    y = Math.max(y, 0) + 10;
    x.font = F(600, 24);
    for (const v of R.votes) {
      if (y > H - (R.cat ? 290 : 250)) break;
      x.fillStyle = '#3a3b45'; const used = wrap(x, `${v.model.name}  ${v.text}`, 100, y, W - 200, 31, 2);
      x.fillStyle = v.model.color; x.fillText(v.model.name, 100, y);
      y += used + 16;
    }
    if (R.cat) { x.fillStyle = '#2f7a52'; x.font = F(700, 22); x.fillText(`🔗 GenRank 「${R.cat.name}」 실데이터 판결`, 100, H - 212); }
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
  function renderCatOptions(list) {
    const groups = {};
    for (const c of list) (groups[c.group || '기타'] ??= []).push(c);
    $('#catSelect').replaceChildren(...Object.entries(groups).map(([g, cs]) =>
      el('optgroup', { label: g }, ...cs.map((c) => el('option', { value: c.key }, c.name)))));
  }

  // 카테고리 이름·그룹 + 브랜드 이름으로 검색
  async function searchCategories(qRaw) {
    const q = qRaw.trim().toLowerCase();
    const msg = $('#searchMsg');
    if (!q) { renderCatOptions(S.categories); msg.textContent = ''; return; }
    const byCat = S.categories.filter((c) => `${c.name} ${c.group}`.toLowerCase().includes(q));
    const best = new Map(); // key → { item, sc } (정확히 일치 우선, 다음은 순위)
    if (q.length >= 2) {
      for (const [alias, key, item, rank] of await loadIndex()) {
        const a = alias.toLowerCase();
        if (!a.includes(q)) continue;
        const sc = (a === q ? 0 : 1000) + rank;
        if (!best.has(key) || sc < best.get(key).sc) best.set(key, { item, sc });
      }
    }
    const brandHits = new Map([...best].map(([k, v]) => [k, v.item]));
    if (qRaw.trim().toLowerCase() !== $('#catSearch').value.trim().toLowerCase()) return; // 늦게 끝난 이전 검색 무시
    const keys = new Set([...byCat.map((c) => c.key), ...brandHits.keys()]);
    const list = S.categories.filter((c) => keys.has(c.key));
    if (!list.length) { msg.textContent = `'${qRaw.trim()}' 검색 결과가 없어요`; return; }
    renderCatOptions(list);
    const first = [...brandHits.keys()].find((k) => keys.has(k)) || list[0].key;
    $('#catSelect').value = first;
    await loadCategory(first);
    if (brandHits.has(first) && !byCat.some((c) => c.key === first)) $('#itemA').value = brandHits.get(first);
    if ($('#itemA').value === $('#itemB').value) {
      const other = [...$('#itemB').options].find((o) => o.value !== $('#itemA').value);
      if (other) $('#itemB').value = other.value;
    }
    msg.textContent = `카테고리 ${list.length}개${brandHits.size ? ` · 브랜드 일치 ${brandHits.size}개` : ''}`;
  }

  async function startMatch(key, a, b) {
    if (S.busy) return; // 판결 중에는 폼을 바꾸지 않음
    $('#catSearch').value = ''; $('#searchMsg').textContent = '';
    renderCatOptions(S.categories);
    $('#catSelect').value = key;
    setMode('data');
    await loadCategory(key);
    $('#itemA').value = a; $('#itemB').value = b;
    run(readInput());
  }

  async function randomMatch() {
    if (!S.categories.length || S.busy) return;
    const c = S.categories[Math.floor(Math.random() * S.categories.length)];
    const cat = await loadCategory(c.key);
    const pool = cat.items.slice(0, Math.min(8, cat.items.length)).map((x) => x.name);
    const i = Math.floor(Math.random() * pool.length);
    let j = Math.floor(Math.random() * (pool.length - 1)); if (j >= i) j++;
    toast(`🎲 ${cat.name}: ${pool[i]} vs ${pool[j]}`);
    await startMatch(c.key, pool[i], pool[j]);
  }

  function renderHighlights(h) {
    const list = (h?.reversals || []).filter((r) => S.catKeys.has(r.key)).slice(0, 3);
    if (!list.length) return;
    $('#hotWeek').textContent = S.meta?.weekStart ? `${S.meta.weekStart} 주차` : '';
    $('#hotList').replaceChildren(...list.map((r) => el('button', { type: 'button', class: 'hot-card', onclick: () => startMatch(r.key, r.winner, r.loser) },
      el('span', { class: 'hot-cat' }, r.catName),
      el('span', { class: 'hot-main' }, el('b', {}, `${r.winnerRank === 1 ? '👑 ' : '⬆️ '}${r.winner}`), el('em', {}, ` ${r.winnerPrev}위→${r.winnerRank}위`)),
      el('span', { class: 'hot-sub' }, `제친 상대: ${r.loser} (${r.loserPrev}위→${r.loserRank}위)`),
      el('span', { class: 'hot-cta' }, '재판 열기 →'))));
    $('#hot').hidden = false;
  }

  async function init() {
    // 프리셋 칩
    $('#presetChips').append(...PRESETS.map((p) => el('button', { type: 'button', class: `chip${p.data ? ' chip-data' : ''}`, onclick: () => { $('#topic').value = p.t.replace(/\s*[🍺☕]$/u, ''); $('#claimA').value = p.a; $('#claimB').value = p.b; } }, p.t)));
    let st;
    $('#catSearch').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => searchCategories(e.target.value).catch(() => {}), 220); });
    $('#catSearch').addEventListener('focus', () => loadIndex(), { once: true });
    $('#catSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
    $('#randomMatch').addEventListener('click', () => randomMatch().catch(() => toast('랜덤 매치업 실패')));
    $$('.tab').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
    $$('input[name=pmode]').forEach((r) => r.addEventListener('change', () => { $('#penaltyCustom').hidden = r.value !== 'custom' || !r.checked; }));
    $('#catSelect').addEventListener('change', (e) => loadCategory(e.target.value).catch(() => toast('카테고리 로드 실패')));
    $('#caseForm').addEventListener('submit', (e) => { e.preventDefault(); run(readInput()); });
    $('#saveImg').addEventListener('click', saveImage);
    $('#shareLink').addEventListener('click', share);
    $('#retry').addEventListener('click', () => { $('#result').hidden = true; S.ownHash = ''; history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    try {
      const [meta, sources, cats] = await Promise.all([getJSON('data/meta.json'), getJSON('data/sources.json'), getJSON('data/categories.json')]);
      S.meta = meta; if (Array.isArray(meta.models) && meta.models.length === 6) S.models = meta.models;
      S.categories = cats.categories || [];
      S.catKeys = new Set(S.categories.map((c) => c.key));
      S.profiles = buildProfiles(sources);
      const basis = { 'category-citations': `카테고리 ${sources.categories || ''}개 답변의 인용 출처를 도메인 단위로 집계`, 'sources-domains': 'GenRank 전체 인용 상위 도메인을 도메인 단위로 집계' }[sources.basis];
      if (basis) $('#profileHint').textContent = `각 AI가 답변에 인용한 출처를 유형별로 나눈 비중입니다 (${basis}, 합계 100%, genrank.com 제외). 자유 모드에선 이 비중이 각 배심원의 판단 기준이 됩니다.`;
      $('#weekLabel').textContent = meta.weekLabel || `${meta.weekStart} ~ ${meta.weekEnd}`;
      $('#sampleBanner').hidden = !meta.sample;
      $('#catCount').textContent = `(주간 인기 ${S.categories.length}개${meta.totalCategories ? ` · GenRank 전체 ${meta.totalCategories}개 중` : ''})`;
      getJSON('data/highlights.json').then(renderHighlights).catch(() => {});
    } catch (e) {
      console.error(e);
      S.profiles = buildProfiles({});
      toast('데이터를 불러오지 못했어요. 기본 성향으로 판결합니다.');
    }
    // 카테고리 셀렉트 (그룹별)
    renderCatOptions(S.categories);
    if (!S.categories.length) $$('.tab')[1].disabled = true;
    renderProfiles();

    const shared = fromHash();
    if (shared) { fillInput(shared); run(shared, { animate: false, fromLink: true }); }
    // 자유 모드 첫 판결이 기다리지 않게, 한가할 때 이름 색인 미리 받기 (데이터 절약 모드면 생략)
    if (!navigator.connection?.saveData) (window.requestIdleCallback || ((f) => setTimeout(f, 2500)))(() => loadIndex());
    // 이미 열린 탭에서 다른 판결 링크를 열면 해시만 바뀌므로 다시 판결 (카톡 인앱 브라우저 등)
    window.addEventListener('hashchange', () => {
      if (location.hash === S.ownHash) return;
      const next = fromHash();
      if (next) { fillInput(next); run(next, { animate: false, fromLink: true }); }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
