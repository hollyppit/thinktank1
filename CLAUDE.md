# 지식 창고

원장 1인이 심리학 자료를 올리면 AI 가 지식 항목(초안)으로 정리하고, 승인한 것만 다른 사업(상담 앱 판정, 만트라 포춘 마케팅 등)의 근거로 쓴다.

## 원칙
1. 업로드·승인은 원장만. 허용 이메일은 DB `kb_owners` 테이블에 직접 넣고 저장소에 적지 않는다. Google 로그인만 인정(`kb_is_owner()`).
2. **내담자 정보는 이 DB 에 넣지 않는다.** 상담 앱 DB 와 분리한다.
3. 다른 사업은 `status = 'approved'` 항목만 읽는다(읽기 API 는 아직 없음).
4. 원문을 옮기지 않고 요약한다. 심리검사 문항·채점표·규준은 넣지 않는다. 자료 원본과 내용은 저장소에 넣지 않는다.

## 구성
- Vite + React, Cloudflare Workers 정적 자산(`wrangler.jsonc`)
- Supabase `mantrahome1`(홈페이지와 공유, 비용 절약): 테이블·함수는 `kb_` / `kb-` 접두사만 쓰고 기존 테이블은 건드리지 않는다(예외: 2026-12-16 보안 조치 `supabase/homepage-lockdown.sql`). `supabase db push` 금지(SQL Editor 로 적용). Edge Function `supabase/functions/kb-organize`
- AI: Claude API(`claude-opus-5-5`), 키는 Supabase Edge Function Secret `ANTHROPIC_API_KEY`
- PDF 글자는 브라우저에서 뽑고 원본 파일은 저장하지 않는다
- 테스트 `npm test`
