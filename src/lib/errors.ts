const MESSAGES: [RegExp, string][] = [
  [/no_api_key/, 'AI 키가 아직 없습니다. Supabase → Edge Functions → Secrets 에 ANTHROPIC_API_KEY 를 넣어 주세요.'],
  [/bad_api_key/, 'AI 키가 올바르지 않습니다.'],
  [/rate_limit/, 'AI 요청이 많습니다. 잠시 뒤 "이어서 정리"를 눌러 주세요.'],
  [/refusal/, 'AI 가 이 조각의 정리를 거절했습니다.'],
  [/too_long/, '이 조각의 정리 결과가 너무 길어 잘렸습니다.'],
  [/not_owner|row-level security/, '이 계정은 권한이 없습니다.'],
  [/provider is not enabled/i, 'Google 로그인이 아직 켜지지 않았습니다.'],
  [/failed to fetch|networkerror/i, '서버에 연결하지 못했습니다.'],
];
export const errorText = (m: string) => MESSAGES.find(([re]) => re.test(m))?.[1] ?? `처리하지 못했습니다. (${m})`;
