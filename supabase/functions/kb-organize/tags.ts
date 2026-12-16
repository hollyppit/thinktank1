// 태그 갈래. AI 정리 함수와 화면이 함께 쓴다.
// values 가 있는 갈래는 그 안에서만 고른다(나중에 걸러 보기 쉽게). 항목을 늘리려면 여기만 고치고 함수를 다시 배포한다.
export interface Facet { key: string; label: string; values?: string[]; guide: string }

export const FACETS: Facet[] = [
  {
    key: 'field', label: '분야', guide: '1~3개',
    values: ['연애심리', '관계·소통', '성격심리', '사회심리', '대중심리', '인지심리', '발달심리', '임상·상담', '소비자심리', '마케팅', '조직·직장', '기타'],
  },
  {
    key: 'target', label: '대상', guide: '1~4개. 남성·여성은 자료가 성별을 말할 때만 고르고, 아니면 성별 무관',
    values: ['남성', '여성', '성별 무관', '10대', '20대', '30대', '40대 이상', '미혼', '연애 중', '기혼', '부모', '직장인', '소비자'],
  },
  { key: 'use', label: '용도', guide: '1~3개', values: ['상담', '마케팅', '콘텐츠'] },
  { key: 'situation', label: '상황', guide: '1~6개. 예: 썸 단계, 이별 직후, 갈등 중 연락 두절, 첫 구매 망설임' },
  { key: 'mind', label: '감정·욕구', guide: '1~6개. 예: 불안, 인정 욕구, 손실 회피, 질투, 소속감' },
  { key: 'keyword', label: '주제어', guide: '3~10개. 이론 이름, 행동, 현상 등 검색에 걸릴 낱말' },
];
