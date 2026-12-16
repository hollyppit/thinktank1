# 지식 창고

개발 원칙은 `CLAUDE.md` 참고.

## 처음 설정
1. Google Cloud OAuth 클라이언트의 승인된 리디렉션 URI 에 추가: `https://cxuhyaouqtnnebijuxcp.supabase.co/auth/v1/callback`
2. Supabase `mantrahome1` → Authentication → Google 켜기, URL Configuration 의 Redirect URLs 에 배포 주소 추가(Site URL 은 그대로)
3. 허용 이메일 등록(SQL Editor): `insert into kb_owners(email) values ('소문자 구글 이메일');`
4. Edge Functions → Secrets → `ANTHROPIC_API_KEY`
5. Cloudflare Workers 프로젝트(`thinktank1`)에 GitHub 레포 연결, Build variables 에 `.env` 의 두 값 추가
6. 첫 로그인 후 새 가입 끄기(홈페이지 테이블은 로그인 사용자면 쓰기가 가능함)
