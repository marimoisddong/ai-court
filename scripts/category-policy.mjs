// 말싸움·벌칙 게임에 어울리지 않는 카테고리 제외 규칙 (수집·인덱스·화면 공통)
// - 의료(병원·클리닉·상비약·영양제 등): 판결이 의료 추천처럼 읽힐 수 있음
// - 금융(보험·카드·은행·투자): 판결이 금융 상품 권유처럼 읽힐 수 있음
// - 실존 인물(크리에이터): 실존 인물을 '패소'시키고 벌칙을 매기는 구조는 부적절
export const EXCLUDED_KEY_PREFIXES = ['services-health-', 'products-health-', 'services-financial-', 'people-'];
export const EXCLUDED_GROUPS = ['의료 서비스', '건강 및 웰빙 제품', '금융 서비스', '인물'];

export function isExcludedCategory(c) {
  const key = String(c?.key || '');
  const group = String(c?.group || c?.parentName || '');
  return EXCLUDED_KEY_PREFIXES.some((p) => key.startsWith(p)) || EXCLUDED_GROUPS.includes(group);
}
