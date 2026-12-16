import { useEffect, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { errorText } from './lib/errors.ts';
import { Upload } from './components/Upload.tsx';
import { Items } from './components/Items.tsx';

const TABS = [['upload', '자료 올리기'], ['draft', '검토하기'], ['approved', '지식 검색']] as const;

export function App({ sb }: { sb: SupabaseClient }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  if (session === undefined) return <p className="wrap">불러오는 중…</p>;
  if (!session) return <Login sb={sb} />;
  return <Admin key={session.user.id} sb={sb} email={session.user.email ?? ''} />;
}

function Login({ sb }: { sb: SupabaseClient }) {
  const [error, setError] = useState('');
  async function google() {
    const res = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (res.error) setError(errorText(res.error.message));
  }
  return (
    <main className="wrap">
      <h1>지식 창고</h1>
      <div className="form">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="prim" onClick={() => void google()}>Google 계정으로 로그인</button>
      </div>
    </main>
  );
}

function Admin({ sb, email }: { sb: SupabaseClient; email: string }) {
  const [owner, setOwner] = useState<boolean | undefined>(undefined);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('upload');

  useEffect(() => {
    void sb.rpc('kb_is_owner').then(r => (r.error ? setError(errorText(r.error.message)) : setOwner(r.data === true)));
  }, [sb]);

  const logout = <button onClick={() => void sb.auth.signOut()}>로그아웃</button>;
  if (owner !== true) {
    return (
      <main className="wrap">
        <p role="status">{error || (owner === false ? `${email} 계정은 권한이 없습니다.` : '확인 중…')}</p>
        {logout}
      </main>
    );
  }
  return (
    <main className="wrap">
      <header><h1>지식 창고</h1>{logout}</header>
      <nav style={{ marginTop: 16 }}>
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {tab === 'upload' ? <Upload sb={sb} /> : <Items key={tab} sb={sb} status={tab} />}
    </main>
  );
}
