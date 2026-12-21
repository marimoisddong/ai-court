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
    '오늘 저녁 메뉴 결정권 박탈 🍽️', '이긴 사람이 고른 음료 사 주기 🧋', '다음 데이트 코스는 이긴 사람 마음대로 🗺️',
    '단톡방에 "제가 졌습니다" 공지 올리기 📢', '24시간 동안 "네 말이 다 맞아" 봇 되기 🤖', '이긴 사람 칭찬 3줄 써서 보내기 ✍️',
    '편의점 디저트 쏘기 🍮', '다음 배달 메뉴 선택권 넘기기 🛵', '1시간 동안 존댓말 모드 🙇',
    '프사를 "패소" 짤로 하루 동안 변경 🖼️', '오늘 설거지 당번 🧽', '노래방 첫 곡은 이긴 사람이 골라 주기 🎤',
  ];

  const PRESETS = [
    { t: '부먹 vs 찍먹', na: '민수', a: '부먹이 국룰이지. 소스가 배어들어야 탕수육 완성임 ㅋㅋ', nb: '지수', b: '찍먹이 바삭함 유지돼서 끝까지 맛있음. 각자 취향대로 찍으면 효율적' },
    { t: '여사친 술자리', na: '지수', a: '애인 있으면 여사친이랑 단둘이 술 먹는 건 선 넘은 거지. 내 입장 생각하면 서운함.', nb: '민수', b: '10년 된 친구고 그냥 친구니까 괜찮지. 의심하는 게 더 신뢰 문제 아님?' },
    // 브랜드 이름이 들어 있어 GenRank 실데이터로 자동 연결되는 예시
    { t: '카스 vs 테라 🍺', na: '민수', a: '카스가 국민 맥주지. 어느 식당을 가도 다 있음 ㅋㅋ', nb: '지수', b: '요즘은 테라지. 청량감이 확실히 다르고 다들 테라 시킴', data: true },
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
  const NUM_RO = ['으로', '로', '로', '으로', '로', '로', '으로', '로']; // 영·일·이·삼·사·오·육·칠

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
  const S = { meta: null, models: MODELS_DEFAULT, profiles: [], categories: [], catKeys: new Set(), catCache: {}, index: null, last: null, challenge: null, busy: false, sound: false };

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
      // 말풍선용 짧은 성향 태그 (예: 블로그·커뮤파 77%)
      const SHORT = { official: '공식파', community: '블로그·커뮤파', trend: '영상·뉴스파', shop: '쇼핑파' };
      p.tag = `${SHORT[p.archKey]} ${pct(p.groups[p.archKey])}`;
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
    // 둘 다 이유 없이 이름만 적었는지 (키워드가 하나도 안 걸림)
    const bare = isNameLike(A.text) && isNameLike(B.text) && !Object.values(fa.hits).flat().length && !Object.values(fb.hits).flat().length;
    const R = finalize(votes, A, B, (v) => freeComment(v, A, B, seedBase, used, bare));
    R.bare = bare;
    return R;
  }

  function freeComment(v, A, B, seedBase, used, bare = false) {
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
    if (bare) {
      T.vibe = [
        `이유는 안 적으셨지만… 제 취향은 ${W.label} 쪽.`,
        `근거 0개 vs 근거 0개. 동전 던지기 대신 ${W.label}.`,
        `한 단어 승부네요. 어감으로 ${W.label} 손.`,
        `${p.arch}의 촉으로는 ${W.label}. 다음엔 이유도 한 줄 적어 주세요.`,
        `${J(L.label, '이', '가')} 이유를 한 줄만 붙였어도 결과가 달랐을 거예요. ${W.label}.`,
        `이름만으론 판단 불가… 라고 하고 싶지만 ${W.label}.`,
      ];
    }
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

  // 이름만 적은 짧은 주장인가 (예: '롯데리아', '롯데리아지', '롯데리아가 최고')
  const isNameLike = (t) => { const x = String(t).trim(); return x.replace(/\s/g, '').length <= 12 && x.split(/\s+/).length <= 2; };
  const bareName = (t) => String(t).trim().split(/\s+/)[0].replace(/[!?.~ㅋㅎ]+$/, '').replace(PARTICLE, '') || String(t).trim();

  /** 한쪽 주장만 GenRank 순위권 브랜드이고, 다른 쪽은 이름만 적었는데 어떤 순위에도 없으면 → 부전승 후보 */
  async function findWalkover(textA, textB) {
    const entries = await loadIndex();
    if (!entries.length) return null;
    const ma = findMentions(textA, entries), mb = findMentions(textB, entries);
    const pick = (list) => list.slice().sort((x, y) => x.rank - y.rank)[0];
    if (ma.length && !mb.length && isNameLike(textB)) { const x = pick(ma); return { key: x.key, side: 'A', item: x.item, absent: bareName(textB) }; }
    if (mb.length && !ma.length && isNameLike(textA)) { const y = pick(mb); return { key: y.key, side: 'B', item: y.item, absent: bareName(textA) }; }
    return null;
  }

  /** 부전승 판결: 순위권 브랜드의 AI별 언급률로 투표 (그 AI 답변에도 안 나왔으면 기권) */
  function judgeWalkover(cat, wo, A, B) {
    const it = cat.items.find((x) => x.name === wo.item);
    const topN = cat.items.length;
    const used = new Set();
    const votes = S.profiles.map((p) => {
      const r = it.byModel?.[p.id] ?? it.mentionRate ?? 0;
      return { model: p, side: r > 0 ? wo.side : 'X', conf: r, ra: r };
    });
    const R = finalize(votes, A, B, (v) => {
      const op = pickBy(OPENERS[v.model.id], `${v.model.id}|wo|${cat.key}|${wo.item}`);
      if (v.side === 'X') return { text: `${op} 제 답변엔 ${wo.item}도 ${wo.absent}도 안 나왔어요. 기권합니다.`, quote: null, cite: null };
      const T = [
        `제 답변에서 ${wo.item} 언급률 ${pct(v.ra)}. ${J(wo.absent, '은', '는')} 상위 ${topN}위 안에 이름이 없어요.`,
        `${eunJ(wo.item)} 이번 주 ${it.rank}위인데, ${J(wo.absent, '은', '는')} 순위표에서 찾을 수가 없네요. 부전승.`,
        `데이터가 한쪽에만 있어요. ${wo.item} ${pct(v.ra)} vs ${wo.absent} 순위권 밖.`,
        `${J(wo.absent, '을', '를')} 찾아봤지만 「${cat.name}」 상위 ${topN}위엔 없었어요. ${wo.item} 손.`,
        `AI 답변 속 존재감으로는 ${wo.item} 쪽이 확실합니다 (${pct(v.ra)}).`,
        `${J(wo.absent, '이', '가')} 순위권에 들 때까지는 ${wo.item} 편입니다.`,
      ];
      let i = (S.profiles.indexOf(v.model) + hash(wo.item)) % T.length;
      while (used.has(i)) i = (i + 1) % T.length;
      used.add(i);
      return { text: `${op} ${T[i]}`, quote: excerpt(cat.responses?.[v.model.id], wo.item), cite: cat.citations?.[v.model.id]?.[0]?.domain };
    });
    // 전원 기권이면 순위권에 있는 쪽이 재판장 판결로 승리
    if (R.a + R.b === 0) R.winner = wo.side;
    R.walkover = { ...wo, rank: it.rank, topN };
    R.cat = cat;
    if (wo.side === 'A') { R.ia = it; R.A.item = wo.item; R.B.item = wo.absent; } else { R.ib = it; R.B.item = wo.item; R.A.item = wo.absent; }
    return R;
  }
  const eunJ = (w) => J(w, '은', '는');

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

  // ───────────────────── 표시 도우미 ─────────────────────
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };
  const normText = (t) => String(t).replace(/\s+/g, '').toLowerCase();
  function partyLabel(side, name) { return name || (side === 'A' ? '원고' : '피고'); }
  function caseNo(seed) { return `2026고말 제${String(hash(seed) % 9000 + 1000)}호`; }
  const randPenalty = (not) => { const pool = PENALTIES.filter((p) => p !== not); return pool[Math.floor(Math.random() * pool.length)]; };

  // ── 효과음 (기본 꺼짐, 헤더 🔇 버튼으로 켬) ──
  let actx = null;
  function sfx(kind) {
    if (!S.sound) return;
    try {
      actx ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.connect(g); g.connect(actx.destination);
      if (kind === 'tick') { o.type = 'triangle'; o.frequency.setValueAtTime(880, t); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); o.start(t); o.stop(t + 0.08); }
      else { o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.start(t); o.stop(t + 0.36); }
    } catch {}
  }

  // ── 판결 문구 ──
  function headline(R) {
    const W = R.winner === 'A' ? R.A : R.B;
    const ws = R.winner === 'A' ? R.a : R.b, ls = R.winner === 'A' ? R.b : R.a;
    if (R.walkover) {
      const w = R.walkover;
      return { big: `${W.label} 부전승!`, sub: `${J(w.absent, '은', '는')} 「${R.cat.name}」 상위 ${w.topN}위 밖 · ${ws} 대 ${ls}${R.x ? ` · 기권 ${R.x}` : ''}`, stamp: '부전승', score: [R.a, R.b] };
    }
    if (R.tie) {
      if (R.a + R.b === 0) return { big: `${W.label} 승!`, sub: '배심원 전원 기권 · 재판장 단독 판결', stamp: '판결', score: [R.winner === 'A' ? 1 : 0, R.winner === 'A' ? 0 : 1] };
      return { big: `${W.label} 승!`, sub: `${R.a}:${R.b} 팽팽! 재판장이 한 표 더 던져 ${ws + 1} 대 ${ls}`, stamp: '아슬아슬 승', score: R.winner === 'A' ? [R.a + 1, R.b] : [R.a, R.b + 1] };
    }
    const d = ws - ls;
    const word = ls === 0 && ws >= 4 ? '완승' : d >= 4 ? '압승' : d === 1 ? '신승' : '승';
    const stampWord = word === '신승' ? '아슬아슬 승' : word;
    return { big: `${W.label} ${word}!`, sub: `${ws} 대 ${ls}${R.x ? ` · 기권 ${R.x}` : ''}`, stamp: word === '승' ? '판결' : stampWord, score: [R.a, R.b] };
  }

  // ── 패인 한 줄 ──
  const LOSS = {
    logic: '근거 싸움에서 밀렸어요', heart: '마음을 못 읽었어요', trend: '요즘 분위기를 못 탔어요',
    practical: '실속 계산에서 밀렸어요', norm: '상식선을 넘었어요', rude: '말투에서 감점당했어요', vibe: '한 끗 차 문장력에서 밀렸어요',
  };
  function lossLine(R) {
    const W = R.winner === 'A' ? R.A : R.B, L = R.winner === 'A' ? R.B : R.A;
    if (R.walkover) return `패인: ${L.label}의 「${R.walkover.absent}」는 GenRank 「${R.cat.name}」 이번 주 상위 ${R.walkover.topN}위에 없었어요. AI 답변에 거의 안 나온다는 뜻이에요.`;
    if (R.bare) return '판결 메모: 둘 다 이유 없이 이름만 적어서 배심원 취향으로 갈렸어요. 이유를 한 줄 붙이면 제대로 따져요!';
    if (R.cat) {
      const wi = R.winner === 'A' ? R.ia : R.ib, li = R.winner === 'A' ? R.ib : R.ia;
      const n = R.votes.filter((v) => v.side === R.winner).length;
      return `패인: AI ${n}곳의 실제 답변에서 ${W.item}${J(W.item, '이', '가').slice(W.item.length)} 더 자주 언급됐어요 (4주 평균 ${pct(wi.mentionRate)} vs ${pct(li.mentionRate)})`;
    }
    const pro = R.votes.filter((v) => v.side === R.winner);
    const cnt = {};
    for (const v of pro) cnt[v.reason] = (cnt[v.reason] || 0) + 1;
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 'vibe';
    const kw = pro.find((v) => v.reason === top)?.kws?.[0];
    return `패인: ${J(L.label, '은', '는')} ${LOSS[top] || LOSS.vibe}${kw && top !== 'vibe' ? ` (결정타: '${kw}')` : ''}`;
  }

  // ── 판결 선고 연출 (어두운 법정 → 한 명씩 투표 → 도장 쾅) ──
  let skipCeremony = false;
  function openCourt(msg) {
    const ov = $('#court');
    skipCeremony = false;
    $('#courtMsg').textContent = msg;
    $('#courtScore').hidden = true; $('#courtJury').replaceChildren(); $('#courtStamp').hidden = true;
    ov.hidden = false; requestAnimationFrame(() => ov.classList.add('show'));
  }
  function closeCourt() { const ov = $('#court'); ov.classList.remove('show'); ov.hidden = true; }
  async function ceremony(R) {
    const H = headline(R);
    $('#courtA').textContent = R.A.label; $('#courtB').textContent = R.B.label;
    const sa = $('#courtSA'), sb = $('#courtSB'); sa.textContent = '0'; sb.textContent = '0';
    $('#courtScore').hidden = false;
    $('#courtMsg').textContent = '배심원 6명 투표 중…';
    const row = $('#courtJury');
    const cells = R.votes.map((v) => { const c = el('div', { class: 'cj' }, avatar(v.model), el('small', {}, '…')); row.append(c); return c; });
    const step = async (ms) => { if (!skipCeremony) await wait(ms); };
    await step(450);
    let a = 0, b = 0;
    for (let i = 0; i < R.votes.length; i++) {
      const v = R.votes[i];
      cells[i].classList.add('voted', v.side === 'A' ? 'a' : v.side === 'B' ? 'b' : 'x');
      cells[i].querySelector('small').textContent = v.side === 'X' ? '기권' : (v.side === 'A' ? R.A.label : R.B.label);
      if (v.side === 'A') sa.textContent = ++a; else if (v.side === 'B') sb.textContent = ++b;
      if (!skipCeremony) { sfx('tick'); buzz(8); }
      await step(360);
    }
    if (R.tie) {
      $('#courtMsg').textContent = R.a + R.b === 0 ? '전원 기권! 재판장이 직접 판결합니다…' : `${R.a}:${R.b} 팽팽! 재판장이 한 표 더…`;
      await step(800);
      const judge = el('div', { class: `cj voted judge ${R.winner === 'A' ? 'a' : 'b'}` }, el('span', { class: 'avatar' }, '⚖️'), el('small', {}, '재판장'));
      row.append(judge);
      if (R.winner === 'A') sa.textContent = ++a; else sb.textContent = ++b;
      await step(500);
    }
    $('#courtMsg').textContent = '';
    const st = $('#courtStamp'); st.textContent = H.big; st.classList.toggle('upset', !!R.upset); st.hidden = false;
    $('#court').classList.add('slam');
    sfx('thump'); buzz([30, 40, 90]);
    await step(1150);
    $('#court').classList.remove('slam');
  }

  // ───────────────────── 결과 렌더 ─────────────────────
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

  function renderResult(R, input) {
    const W = R.winner === 'A' ? R.A : R.B, L = R.winner === 'A' ? R.B : R.A;
    const H = headline(R);
    const title = input.mode === 'data' || R.linked || R.walkover ? `${R.A.item} vs ${R.B.item}` : `${clip(R.A.text, 12)} vs ${clip(R.B.text, 12)}`;

    // 안내 (실데이터 연결 / 지난주 링크)
    const ln = $('#linkNote');
    const notes = [];
    if (R.walkover) notes.push(`🔗 「${R.walkover.item}」는 GenRank 「${R.cat.name}」 이번 주 ${R.walkover.rank}위, 「${R.walkover.absent}」는 상위 ${R.walkover.topN}위 밖이라 부전승으로 판결했어요.`);
    if (R.linked) notes.push(`🔗 주장 속 「${R.A.item}」·${J(`「${R.B.item}」`, '을', '를')} GenRank 「${R.cat.name}」 데이터에서 찾아 AI 6곳의 실제 답변으로 판결했어요.`);
    if (input.week && S.meta?.weekStart && input.week !== S.meta.weekStart) notes.push(`🗓 ${input.week} 주차 판결 링크라 최신 ${S.meta.weekStart} 주차 데이터로 다시 계산했어요.`);
    ln.textContent = notes.join(' '); ln.hidden = !notes.length;

    $('#caseNo').textContent = caseNo(JSON.stringify([input.a, input.b, input.cat, input.ia, input.ib]));
    $('#claimsBox').replaceChildren(...[['A', R.A], ['B', R.B]].map(([side, P]) =>
      el('div', { class: `claim ${side.toLowerCase()} ${R.winner === side ? 'win' : 'lose'}` },
        el('b', {}, `${R.winner === side ? '👑 ' : ''}${P.label}`),
        el('p', {}, P.text ?? (() => { const it = side === 'A' ? R.ia : R.ib; return `이번 주 ${it.rank}위${prevRankText(it)} · 4주 언급률 ${pct(it.mentionRate)}`; })()))));
    $('#verdictSub').textContent = `${R.upset ? '🚨 이변! ' : ''}${H.sub}`;
    $('#verdictText').textContent = H.big;
    const dots = R.votes.map((v) => el('span', { class: `dot ${v.side === 'A' ? 'a' : v.side === 'B' ? 'b' : 'x'}`, title: `${v.model.name}: ${v.side === 'X' ? '기권' : v.side === 'A' ? R.A.label : R.B.label}` }, AVATAR[v.model.id]));
    if (R.tie) dots.push(el('span', { class: `dot judge ${R.winner === 'A' ? 'a' : 'b'}`, title: '재판장' }, '⚖️'));
    $('#voteDots').replaceChildren(...dots);
    $('#lossLine').textContent = lossLine(R);
    const stamp = $('#stamp'); const stampRaw = R.upset ? '이변' : H.stamp;
    const stampMulti = stampRaw.length > 2 && /\s/.test(stampRaw);
    stamp.textContent = stampMulti ? stampRaw.replace(/\s+/, '\n') : stampRaw;
    stamp.classList.toggle('long', stampMulti);
    stamp.classList.toggle('upset', !!R.upset);
    stamp.classList.remove('hit'); void stamp.offsetWidth; stamp.classList.add('hit');
    $('#sentence').textContent = `${J(L.label, '은', '는')} 「${input.penalty}」`;

    // 배심원 한 줄 평 (눌러서 자세히)
    $('#jury').replaceChildren(...R.votes.map((v) => {
      const side = v.side === 'A' ? 'a' : v.side === 'B' ? 'b' : 'x';
      const face = v.side === 'X' ? '🤐' : v.side === R.winner ? '😎' : '😭';
      const pick = v.side === 'X' ? '기권' : `${v.side === 'A' ? R.A.label : R.B.label} 편`;
      const extra = [
        v.model.apiName ? el('span', {}, `측정 모델: ${v.model.apiName}`) : null,
        v.quote ? el('blockquote', {}, `“${v.quote}”`) : null,
        v.cite ? el('span', {}, `주요 인용 출처: ${v.cite}`) : null,
      ].filter(Boolean);
      const head = el('div', { class: 'juror-head' },
        el('span', { class: 'face-wrap' }, avatar(v.model), el('i', { class: 'face' }, face)),
        el('div', { class: 'juror-main' },
          el('div', { class: 'juror-top' }, el('b', {}, v.model.name), el('em', { class: 'tag' }, v.model.tag || ''), el('span', { class: `pick ${side}` }, pick)),
          el('p', {}, v.text)));
      return el('li', { class: `juror ${side}` }, extra.length
        ? el('details', {}, el('summary', {}, head), el('div', { class: 'juror-more' }, ...extra))
        : head);
    }));

    // 증거 자료 (실데이터 판결일 때)
    const ev = $('#evidence');
    if (R.cat) {
      const win = R.cat.window ? `${R.cat.window.from_week} ~ ${R.cat.window.to_week}` : '';
      ev.hidden = false;
      ev.replaceChildren(el('summary', {}, `📂 증거 자료 — GenRank 「${R.cat.name}」`),
        ...[R.ia, R.ib].map((it, i) => (it ? el('div', { class: `ev-row ${i ? 'b' : 'a'}` },
          el('div', { class: 'ev-info' }, el('b', {}, it.name), el('span', {}, `전체 ${it.rank}위${prevRankText(it)} · 4주 언급률 ${pct(it.mentionRate)}`)),
          sparkline(it.trend || []))
          : el('div', { class: `ev-row ${i ? 'b' : 'a'}` }, el('div', { class: 'ev-info' }, el('b', {}, R.walkover?.absent || '-'), el('span', {}, `이번 주 상위 ${R.walkover?.topN || 20}위 밖 (순위 데이터 없음)`)), el('span')))),
        el('p', { class: 'hint' }, `질문: “${R.cat.question || R.cat.name}” · 최근 4주(${win}) · 선 = 주별 GenRank 점수`));
    } else ev.hidden = true;

    $('#retrial').hidden = input.mode === 'data';
    $('#form').hidden = true; $('#today').hidden = true;
    $('#result').hidden = false;
    S.last = { R, input, W, L, title, H };
    try { S.ownHash = new URL(shareURL()).hash; history.replaceState(null, '', S.ownHash); } catch {}
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  }

  // ───────────────────── 판결 실행 ─────────────────────
  async function getCategory(key) {
    if (!key) return null;
    if (!S.catCache[key]) S.catCache[key] = getJSON(`data/${encodeURIComponent(key)}.json`).catch((e) => { delete S.catCache[key]; throw e; });
    return S.catCache[key];
  }

  async function run(input, { animate = true, fromLink = false } = {}) {
    if (S.busy) return; // 연타 방지
    const err = $('#formError'); err.textContent = '';
    const fail = (msg) => { err.textContent = msg; if (fromLink) toast(msg); closeCourt(); };
    if (input.mode === 'free') {
      if (input.a.length < 2 || input.b.length < 2) return fail('두 사람의 주장을 모두 적어 주세요.');
      if (normText(input.a) === normText(input.b)) return fail('두 주장이 똑같아요. 서로 다른 주장을 적어 주세요.');
    } else if (!S.catKeys.has(input.cat)) {
      return fail(fromLink ? '이 판결 링크의 카테고리는 이번 주 데이터에 없어요.' : '카테고리를 찾을 수 없어요.');
    }
    input.penalty ||= randPenalty();
    S.busy = true; $$('#judgeBtn, #challengeBtn').forEach((b) => (b.disabled = true));
    const anim = animate && !reduceMotion();
    if (anim) openCourt('사건 접수 중…');
    try {
      let R;
      if (input.mode === 'free') {
        const LA = partyLabel('A', input.nameA), LB = partyLabel('B', input.nameB);
        if (anim) $('#courtMsg').textContent = 'GenRank 데이터에서 증거 찾는 중…';
        const link = await findLink(input.a, input.b).catch(() => null);
        const cat = link ? await getCategory(link.key).catch(() => null) : null;
        if (cat) {
          R = judgeData(cat, { item: link.a, text: input.a, label: LA }, { item: link.b, text: input.b, label: LB });
          R.cat = cat; R.linked = true;
        } else {
          // 한쪽만 GenRank 순위권 브랜드이고 상대는 이름만 적었으면 부전승 판결
          const wo = await findWalkover(input.a, input.b).catch(() => null);
          const wcat = wo ? await getCategory(wo.key).catch(() => null) : null;
          R = wcat ? judgeWalkover(wcat, wo, { text: input.a, label: LA }, { text: input.b, label: LB })
            : judgeFree({ text: input.a, label: LA }, { text: input.b, label: LB });
        }
      } else {
        const cat = await getCategory(input.cat);
        const has = (n) => cat.items.some((x) => x.name === n);
        if (!has(input.ia) || !has(input.ib)) return fail(fromLink ? '이 판결 링크의 대상이 이번 주 순위에서 빠졌어요.' : '대상을 찾을 수 없어요.');
        if (input.ia === input.ib) return fail('서로 다른 대상이어야 해요.');
        // 브랜드 대결은 브랜드 이름이 곧 당사자
        R = judgeData(cat, { item: input.ia, label: input.nameA || input.ia }, { item: input.ib, label: input.nameB || input.ib });
        R.cat = cat;
      }
      if (anim) await ceremony(R);
      closeCourt();
      renderResult(R, input);
    } catch (e) {
      console.error(e);
      fail('판결 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      S.busy = false; $$('#judgeBtn, #challengeBtn').forEach((b) => (b.disabled = false));
    }
  }

  // ───────────────────── 링크 (판결 공유 · 도전장) ─────────────────────
  const b64e = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  const base = () => `${location.origin}${location.pathname}`;

  function shareURL() {
    const i = S.last.input;
    const o = i.mode === 'data'
      ? { m: 'd', c: i.cat, x: i.ia, y: i.ib, na: i.nameA, nb: i.nameB, p: i.penalty, w: S.meta?.weekStart }
      : { m: 'f', a: i.a, b: i.b, na: i.nameA, nb: i.nameB, p: i.penalty, w: S.meta?.weekStart };
    return `${base()}#v=${b64e(o)}`;
  }

  function readHash() {
    const m = location.hash.match(/#([vc])=([\w-]+)/);
    if (!m) return null;
    try {
      const o = b64d(m[2]);
      const s = (x, n) => String(x ?? '').slice(0, n);
      if (m[1] === 'c') return { kind: 'challenge', a: s(o.a, 120), nameA: s(o.na, 8) };
      return o.m === 'd'
        ? { kind: 'verdict', mode: 'data', cat: s(o.c, 80), ia: s(o.x, 80), ib: s(o.y, 80), nameA: s(o.na, 8), nameB: s(o.nb, 8), penalty: s(o.p, 40), week: s(o.w, 10) }
        : { kind: 'verdict', mode: 'free', a: s(o.a, 120), b: s(o.b, 120), nameA: s(o.na, 8), nameB: s(o.nb, 8), penalty: s(o.p, 40), week: s(o.w, 10) };
    } catch { return null; }
  }

  async function shareOrCopy(text, url, okMsg) {
    if (navigator.share) {
      try { await navigator.share({ title: 'AI 6인 말싸움 종결 재판소', text, url }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast(okMsg); return true; }
    catch { prompt('링크를 복사하세요', url); return true; }
  }

  function shareVerdict() {
    const { H, title } = S.last;
    shareOrCopy(`⚖️ [${title}] ${H.big} (${H.sub}) 판결문 보러 가기 👇`, shareURL(), '판결 링크를 복사했어요. 단톡방에 붙여 넣으세요!');
  }

  // 도전장: 내 주장만 담아 상대에게 보내고, 상대가 반박하면 판결
  function sendChallenge() {
    const a = $('#claimA').value.trim(), na = $('#nameA').value.trim();
    if (a.length < 2) { $('#formError').textContent = '내 주장을 먼저 적어 주세요.'; $('#claimA').focus(); return; }
    const url = `${base()}#c=${b64e({ a, na })}`;
    const who = na || '원고';
    $('#sentPreview').textContent = `“${a}”`;
    $('#sent').hidden = false; $('#form').hidden = true; $('#today').hidden = true;
    $('#sentCopy').onclick = () => shareOrCopy(`⚖️ ${who}의 도전장이 도착했어요! 「${clip(a, 40)}」 반박하고 AI 6인 판결 받기 👇`, url, '도전장 링크를 복사했어요. 상대에게 보내세요!');
    $('#sentCopy').click();
  }

  function enterRespond(ch) {
    S.challenge = ch;
    $('#chName').textContent = `📨 ${J(ch.nameA || '원고', '이', '가')} 도전장을 보냈어요`;
    $('#chClaim').textContent = `“${ch.a}”`;
    $('#respond').hidden = false;
    $('#partyA').hidden = true; $('#challengeBtn').hidden = true; $('#presetChips').hidden = true;
    $('#judgeBtn').textContent = '⚖️ 반박하고 판결 받기';
    $('#nameB').placeholder = '✎ 내 이름'; $('#claimB').placeholder = '반박을 1~3줄로 적어 주세요';
    $('#claimB').focus({ preventScroll: true });
  }
  function leaveRespond() {
    S.challenge = null;
    $('#respond').hidden = true; $('#partyA').hidden = false; $('#challengeBtn').hidden = false; $('#presetChips').hidden = false;
    $('#judgeBtn').textContent = '⚖️ 바로 판결';
    $('#nameB').placeholder = '✎ 상대 이름'; $('#claimB').placeholder = '상대 주장 (비워 두고 아래 ‘반박 받기’로 보내도 돼요)';
  }

  function readForm() {
    const ch = S.challenge;
    return {
      mode: 'free',
      a: ch ? ch.a : $('#claimA').value.trim(), nameA: ch ? ch.nameA : $('#nameA').value.trim(),
      b: $('#claimB').value.trim(), nameB: $('#nameB').value.trim(),
    };
  }

  function showHome() {
    $('#result').hidden = true; $('#sent').hidden = true;
    $('#form').hidden = false; $('#today').hidden = !$('#todayList').children.length;
    S.ownHash = ''; history.replaceState(null, '', location.pathname);
  }

  function handleHash() {
    const h = readHash();
    if (!h) return;
    if (h.kind === 'challenge') {
      if (h.a.length < 2) return;
      showHomeKeepHash(); enterRespond(h);
    } else {
      leaveRespond();
      if (h.mode === 'free') { $('#claimA').value = h.a; $('#claimB').value = h.b; $('#nameA').value = h.nameA; $('#nameB').value = h.nameB; }
      run({ ...h }, { animate: false, fromLink: true });
    }
  }
  function showHomeKeepHash() { $('#result').hidden = true; $('#sent').hidden = true; $('#form').hidden = false; }

  // ───────────────────── 오늘의 재판 (이번 주 순위 역전) ─────────────────────
  function renderToday(h) {
    const list = (h?.reversals || []).filter((r) => S.catKeys.has(r.key)).slice(0, 6);
    if (!list.length) return;
    const HOOK = [
      (r) => `👑 ${r.catName} 왕좌 교체! ${J(r.winner, '이', '가')} ${J(r.loser, '을', '를')} 끌어내렸다`,
      (r) => `🔥 ${r.loser}파 긴장해라, ${J(r.winner, '이', '가')} 치고 올라왔다`,
      (r) => `⚔️ 이번 주 순위 뒤집힘: ${r.winner} vs ${r.loser}, 누가 맞아?`,
    ];
    $('#todayList').replaceChildren(...list.map((r, i) => el('button', { type: 'button', class: 'today-card', onclick: () => run({ mode: 'data', cat: r.key, ia: r.winner, ib: r.loser, nameA: '', nameB: '' }) },
      el('span', { class: 'today-cat' }, r.catName),
      el('b', { class: 'today-hook' }, (r.winnerRank === 1 ? HOOK[0] : HOOK[1 + (i % 2)])(r)),
      el('span', { class: 'today-sub' }, `${r.winner} ${r.winnerPrev}→${r.winnerRank}위 · ${r.loser} ${r.loserPrev}→${r.loserRank}위`),
      el('span', { class: 'today-cta' }, '재판 열기 →'))));
    $('#today').hidden = $('#form').hidden;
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
  function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  async function saveImage() {
    await document.fonts?.ready;
    const { R, L, H, input } = S.last;
    const W = 1080, Hh = 1350, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const x = c.getContext('2d'); const F = (w, s) => `${w} ${s}px "Pretendard Variable", Pretendard, system-ui, sans-serif`;
    x.fillStyle = '#14151d'; x.fillRect(0, 0, W, Hh);
    x.fillStyle = '#fbf6ea'; roundRect(x, 50, 50, W - 100, Hh - 100, 36); x.fill();
    x.fillStyle = '#8a7a55'; x.font = F(600, 26); x.fillText(`${$('#caseNo').textContent} · AI 6인 말싸움 종결 재판소`, 100, 120);
    let y = 185;
    for (const [P, col] of [[R.A, '#2b5cd6'], [R.B, '#d6452b']]) {
      x.fillStyle = col; x.font = F(800, 30); x.fillText(`${P === (R.winner === 'A' ? R.A : R.B) ? '👑 ' : ''}${P.label}`, 100, y);
      x.fillStyle = '#3a3b45'; x.font = F(500, 28); y += wrap(x, P.text ?? P.item, 100, y + 42, W - 330, 38, 2) + 52;
    }
    x.fillStyle = '#8a7a55'; x.font = F(700, 30); x.fillText(`${R.upset ? '🚨 이변! ' : ''}${H.sub}`, 100, y + 20);
    x.fillStyle = '#1b1c24'; x.font = F(900, 84); y += wrap(x, H.big, 100, y + 110, W - 200, 96, 2) + 80;
    const dots = [...R.votes.map((v) => [v.side, AVATAR[v.model.id]]), ...(R.tie ? [[R.winner, '⚖️']] : [])];
    dots.forEach(([side, t], i) => {
      x.fillStyle = side === 'A' ? '#2b5cd6' : side === 'B' ? '#d6452b' : '#9a9aa6';
      x.beginPath(); x.arc(136 + i * 92, y, 36, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.font = F(800, 22); x.textAlign = 'center'; x.fillText(t, 136 + i * 92, y + 8); x.textAlign = 'left';
    });
    y += 76;
    x.fillStyle = '#5a5b66'; x.font = F(600, 26); y += wrap(x, lossLine(R), 100, y, W - 200, 34, 2) + 26;
    x.font = F(500, 24);
    for (const v of R.votes) {
      if (y > Hh - 300) break;
      // 이름(굵게)을 먼저 쓰고, 그 폭만큼 띄워서 한 줄 평
      x.fillStyle = v.model.color; x.font = F(800, 24); x.fillText(v.model.name, 100, y);
      const nw = x.measureText(v.model.name).width + 14;
      x.fillStyle = '#3a3b45'; x.font = F(500, 24);
      const used = wrap(x, v.text, 100 + nw, y, W - 200 - nw, 31, 1);
      y += used + 14;
    }
    if (R.cat) { x.fillStyle = '#2f7a52'; x.font = F(700, 22); x.fillText(`🔗 GenRank 「${R.cat.name}」 실데이터 판결`, 100, Hh - 220); }
    x.fillStyle = '#b3261e'; x.font = F(800, 32); wrap(x, `벌칙: ${L.label} → ${input.penalty}`, 100, Hh - 170, W - 200, 40, 1);
    x.fillStyle = '#8a7a55'; x.font = F(500, 22);
    x.fillText(`출처: GenRank.com · 측정 주 ${S.meta?.weekStart || ''} 주차 (최근 4주 집계)${S.meta?.sample ? ' (샘플)' : ''}`, 100, Hh - 110);
    x.fillText('AI가 추천한 순위는 품질이나 판매 순위가 아닙니다.', 100, Hh - 78);
    x.save(); x.translate(W - 200, 230); x.rotate(-0.25); x.strokeStyle = R.upset ? '#e8590c' : '#c8102e'; x.lineWidth = 8;
    x.beginPath(); x.arc(0, 0, 82, 0, Math.PI * 2); x.stroke(); x.fillStyle = x.strokeStyle; x.textAlign = 'center';
    const stampTxt = $('#stamp').textContent;
    const stampLines = stampTxt.split('\n');
    if (stampLines.length > 1) {
      x.font = F(900, 32);
      stampLines.forEach((l, i) => x.fillText(l, 0, -6 + i * 34));
    } else {
      x.font = F(900, 48);
      x.fillText(stampTxt, 0, 16);
    }
    x.restore();

    c.toBlob(async (blob) => {
      const file = new File([blob], 'ai-court-verdict.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: '판결문' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = el('a', { href: URL.createObjectURL(blob), download: 'ai-court-verdict.png' }); a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('판결문 이미지를 저장했어요');
    }, 'image/png');
  }

  // ───────────────────── 초기화 ─────────────────────
  async function init() {
    // 예시 버튼
    $('#presetChips').append(...PRESETS.map((p) => el('button', { type: 'button', class: `chip${p.data ? ' chip-data' : ''}`,
      onclick: () => { $('#nameA').value = p.na; $('#claimA').value = p.a; $('#nameB').value = p.nb; $('#claimB').value = p.b; $('#formError').textContent = ''; } }, p.t)));

    $('#caseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = readForm();
      if (S.challenge && inp.b.length < 2) { $('#formError').textContent = '반박을 적어 주세요.'; return; }
      run(inp).then(() => { if (S.challenge && !$('#result').hidden) { toast('판결 완료! 결과를 단톡방에 공유해 주세요 ⚖️'); $('#shareLink').classList.add('pulse'); } });
    });
    $('#challengeBtn').addEventListener('click', sendChallenge);
    $('#sentBack').addEventListener('click', () => { showHome(); });
    $('#chCancel').addEventListener('click', () => { leaveRespond(); showHome(); });
    $('#shareLink').addEventListener('click', () => { $('#shareLink').classList.remove('pulse'); shareVerdict(); });
    $('#saveImg').addEventListener('click', saveImage);
    $('#rerollPenalty').addEventListener('click', () => {
      const i = S.last.input; i.penalty = randPenalty(i.penalty);
      $('#sentence').textContent = `${J(S.last.L.label, '은', '는')} 「${i.penalty}」`;
      $('#sentence').classList.remove('flip'); void $('#sentence').offsetWidth; $('#sentence').classList.add('flip');
      try { S.ownHash = new URL(shareURL()).hash; history.replaceState(null, '', S.ownHash); } catch {}
      buzz(10);
    });
    $('#customPenalty').addEventListener('click', () => {
      const v = prompt('벌칙을 직접 입력하세요 (40자)', S.last.input.penalty);
      if (v && v.trim()) { S.last.input.penalty = v.trim().slice(0, 40); $('#sentence').textContent = `${J(S.last.L.label, '은', '는')} 「${S.last.input.penalty}」`; try { S.ownHash = new URL(shareURL()).hash; history.replaceState(null, '', S.ownHash); } catch {} }
    });
    $('#fairUp').addEventListener('click', () => toast(pickBy(['인정 접수 완료 🤝 패자는 벌칙 이행하세요!', '깔끔한 승복! 멋진 패자 👏', '배심원 6명이 고개를 끄덕입니다 🧑‍⚖️'], String(Date.now()))));
    $('#fairDown').addEventListener('click', () => {
      toast('억울함 접수 😤 재심 청구로 다시 붙어 보세요!');
      const r = $('#retrial'); if (!r.hidden) { r.classList.remove('pulse'); void r.offsetWidth; r.classList.add('pulse'); }
    });
    // 리매치: 같은 두 사람, 새 주제
    $('#rematch').addEventListener('click', () => {
      leaveRespond(); showHome();
      $('#claimA').value = ''; $('#claimB').value = '';
      if (S.last?.input.mode === 'data') { $('#nameA').value = ''; $('#nameB').value = ''; }
      $('#claimA').focus();
    });
    // 재심 청구: 같은 주제, 패자가 주장을 고쳐서 다시
    $('#retrial').addEventListener('click', () => {
      const { input, R } = S.last;
      leaveRespond(); showHome();
      $('#nameA').value = input.nameA || ''; $('#nameB').value = input.nameB || '';
      $('#claimA').value = input.a; $('#claimB').value = input.b;
      const loserBox = R.winner === 'A' ? $('#claimB') : $('#claimA');
      loserBox.focus(); loserBox.select();
      toast(`${J(R.winner === 'A' ? R.B.label : R.A.label, '은', '는')} 주장을 고쳐서 다시 판결받을 수 있어요`);
    });
    $('#court').addEventListener('click', () => { skipCeremony = true; });
    // 효과음 토글 (기본 꺼짐)
    try { S.sound = localStorage.getItem('court-sound') === '1'; } catch {}
    const sb = $('#soundBtn');
    const paint = () => { sb.textContent = S.sound ? '🔊' : '🔇'; sb.setAttribute('aria-label', S.sound ? '효과음 끄기' : '효과음 켜기'); };
    paint();
    sb.addEventListener('click', () => { S.sound = !S.sound; try { localStorage.setItem('court-sound', S.sound ? '1' : '0'); } catch {} paint(); if (S.sound) sfx('tick'); });

    try {
      const [meta, sources, cats] = await Promise.all([getJSON('data/meta.json'), getJSON('data/sources.json'), getJSON('data/categories.json')]);
      S.meta = meta; if (Array.isArray(meta.models) && meta.models.length === 6) S.models = meta.models;
      S.categories = cats.categories || [];
      S.catKeys = new Set(S.categories.map((c) => c.key));
      S.profiles = buildProfiles(sources);
      const basis = { 'category-citations': `카테고리 ${sources.categories || ''}개 답변의 인용 출처를 도메인 단위로 집계`, 'sources-domains': 'GenRank 전체 인용 상위 도메인을 도메인 단위로 집계' }[sources.basis];
      if (basis) $('#profileHint').textContent = `각 AI가 답변에 인용한 출처를 유형별로 나눈 비중이에요 (${basis}, 합계 100%, genrank.com 제외). 자유 판결에선 이 비중이 각 배심원의 판단 기준이 됩니다.`;
      $('#weekLabel').textContent = meta.weekLabel || `${meta.weekStart} ~ ${meta.weekEnd}`;
      $('#sampleBanner').hidden = !meta.sample;
      getJSON('data/highlights.json').then(renderToday).catch(() => {});
    } catch (e) {
      console.error(e);
      S.profiles = buildProfiles({});
      toast('데이터를 불러오지 못했어요. 기본 성향으로 판결합니다.');
    }
    renderProfiles();

    handleHash();
    window.addEventListener('hashchange', () => { if (location.hash !== S.ownHash) handleHash(); });
    // 첫 판결이 기다리지 않게, 한가할 때 이름 색인 미리 받기 (데이터 절약 모드면 생략)
    if (!navigator.connection?.saveData) (window.requestIdleCallback || ((f) => setTimeout(f, 2500)))(() => loadIndex());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
