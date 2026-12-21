// 데이터 배틀 모드에 미리 수집할 카테고리 우선순위 (GenRank /categories?language=ko의 리프 카테고리 key)
// 125개 — 일일 한도 1,000회(개발 트랙 키) 안에서 한 번에 갱신되도록 6회/카테고리 × 125 = 750회로 맞췄다.
// 순서는 여러 주제를 번갈아 배치해 CATEGORY_LIMIT을 작게 줘도 골고루 담기게 했다.
// 모두 2026-12-21 기준 brands>=2, questions>=1인 리프 카테고리다.

export const PRIORITY_CATEGORY_KEYS = [
  'products-food-instant',        // 라면 및 간편식
  'places-cafes',                 // 카페 및 베이커리
  'products-beauty-skincare',     // 스킨케어
  'products-fashion-shoes',       // 신발 및 스니커즈
  'products-electronics-phones',  // 스마트폰 및 태블릿
  'products-home-appliances-major', // 대형 가전
  'products-health-vitamins',     // 비타민 및 영양제
  'products-pets-dog-food',       // 강아지 사료 및 간식
  'products-baby-dolls',          // 인형 및 피규어
  'products-sports-camping',      // 캠핑 및 등산 장비
  'products-vehicles-cars',       // 승용차 및 세단
  'services-financial-creditcards', // 신용카드
  'places-accommodations',        // 호텔 및 숙박
  'services-beauty-spa',          // 스파 및 마사지
  'services-fitness-gyms',        // 헬스장
  'services-health-mental',       // 정신건강의학과 및 심리상담
  'services-education-coding',    // 코딩 부트캠프
  'services-professional-it',     // IT 서비스 및 지원
  'software-ai-assistants',       // AI 어시스턴트 및 챗봇
  'content-gaming-pc',            // PC 게임
  'animals-dogs',                 // 강아지

  'products-food-snacks',         // 스낵 및 과자
  'services-restaurant-brands',   // 외식 프랜차이즈
  'products-beauty-suncare',      // 선케어 및 자외선 차단제
  'products-fashion-bags',        // 핸드백 및 지갑
  'products-electronics-computers', // 컴퓨터 및 노트북
  'products-home-appliances-small', // 소형 주방가전
  'products-health-otc',          // 일반의약품 및 상비약
  'products-pets-cat-food',       // 고양이 사료 및 간식
  'products-baby-toys',           // 장난감
  'products-sports-running',      // 러닝화 및 러닝 장비
  'products-vehicles-ev',         // 전기차
  'services-financial-banks',     // 은행 및 뱅킹
  'places-campsites',             // 캠핑장 및 글램핑
  'services-beauty-hair',         // 미용실
  'services-fitness-yoga',        // 요가 및 필라테스 스튜디오
  'services-health-dermatology',  // 피부과
  'services-education-language',  // 외국어학원
  'services-professional-marketing', // 마케팅 및 광고 대행사
  'software-ai-image',            // AI 이미지 생성기
  'content-gaming-mobile',        // 모바일 게임
  'animals-plants',               // 식물 및 가드닝

  'products-food-coffee',         // 커피
  'services-food',                // 음식 배달 및 밀키트
  'products-beauty-serum',        // 세럼 및 앰플
  'products-fashion-outerwear',   // 아우터 및 재킷
  'products-electronics-tvs',     // TV 및 디스플레이
  'products-home-vacuums',        // 청소기 및 로봇청소기
  'products-health-massage',      // 마사지 및 리커버리 기기
  'products-pets-toys',           // 반려동물 장난감
  'products-baby-boardgames',     // 보드게임 및 퍼즐
  'products-sports-golf',         // 골프 장비
  'services-financial-insurance', // 보험
  'services-travel-booking',      // 여행사 및 예약 플랫폼
  'services-beauty-nails',        // 네일샵
  'services-fitness-pt',          // PT 스튜디오
  'services-health-dental',       // 치과
  'services-logistics-courier',   // 택배 및 퀵서비스
  'software-ai-writing',          // AI 글쓰기 도구
  'content-gaming-console',       // 콘솔 게임
  'places-travel-attractions',    // 관광 명소
  'products-food-chocolate',      // 초콜릿 및 캔디

  'places-dining-korean',         // 한식당
  'products-beauty-moisturizer',  // 크림 및 로션
  'products-fashion-eyewear',     // 선글라스 및 안경
  'products-electronics-audio',   // 오디오 및 헤드폰
  'products-home-coffee-machines', // 커피머신
  'products-health-sleep',        // 수면 용품
  'services-pets-vets',           // 동물병원
  'products-baby-strollers',      // 유모차 및 카시트
  'products-sports-fitness',      // 홈트레이닝 및 피트니스 기구
  'services-financial-investing', // 투자 및 증권
  'services-travel-airlines',     // 항공사
  'services-health-plastic-surgery', // 성형외과
  'software-ai-coding',           // AI 코딩 어시스턴트
  'content-gaming-esports',       // e스포츠
  'people-creators',              // 디지털 크리에이터
  'products-food-frozen',         // 아이스크림 및 빙과

  'products-beauty-masks',        // 마스크팩
  'products-fashion-watches',     // 시계
  'products-electronics-wearables', // 웨어러블 및 스마트워치
  'products-home-mattresses',     // 매트리스
  'services-pets-grooming',       // 반려동물 미용
  'services-health-obesity',      // 비만 및 다이어트 클리닉
  'software-ai-video',            // AI 비디오 도구
  'content-tv-kdramas',           // K-드라마
  'products-food-softdrinks',     // 탄산음료 및 주스
  'products-beauty-lip',          // 립 메이크업

  'products-electronics-gaming',  // 게이밍 하드웨어
  'products-home-furniture',      // 가구
  'software-entertainment-videostreaming', // 영상 스트리밍 앱
  'content-tv-anime',             // 애니메이션 시리즈
  'products-food-beer',           // 맥주
  'products-beauty-haircare',     // 헤어케어
  'products-electronics-peripherals', // 키보드, 마우스 및 주변기기
  'products-home-cleaning',       // 세제 및 청소용품
  'software-entertainment-musicstreaming', // 음악 스트리밍 앱
  'content-film-korean',          // 한국 영화

  'products-food-wine',           // 와인
  'products-beauty-fragrance',    // 향수
  'software-ecommerce-shopping',  // 쇼핑 앱 및 오픈마켓
  'content-film-hollywood',       // 할리우드
  'products-food-spirits',        // 위스키 및 증류주
  'software-ecommerce-secondhand', // 중고거래 앱
  'content-music-kpop',           // K-Pop
  'products-food-breakfast',      // 시리얼 및 아침식사 식품
  'software-social-networks',     // 소셜 미디어 플랫폼
  'content-music-hiphop',         // 힙합 및 랩 아티스트

  'products-food-condiments',     // 소스 및 조미료
  'software-social-messaging',    // 메신저 앱
  'content-youtube',              // 유튜브 채널
  'products-food-dairy',          // 유제품 및 대체유
  'software-social-dating',       // 데이팅 앱
  'content-webtoons',             // 웹툰
  'products-food-energy-drinks',  // 에너지 및 스포츠 음료
  'software-productivity-notes',  // 메모 및 노트 앱
  'products-food-kimchi',         // 김치
  'software-productivity-office', // 오피스 및 문서 도구

  'products-food-water',          // 생수
  'software-health-fitness',      // 피트니스 및 운동 앱
  'software-education-languages', // 언어 학습 앱
  'software-finance-budgeting',   // 가계부 및 개인 재무 앱
  'software-creative-photo',      // 사진 편집 소프트웨어
  'software-creative-videoediting', // 영상 편집 소프트웨어
  'software-lifestyle-navigation', // 지도 및 내비게이션 앱
];
