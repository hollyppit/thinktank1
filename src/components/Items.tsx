// status='draft' 는 검토(수정·승인·버림), 'approved' 는 검색
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { errorText } from '../lib/errors.ts';

interface Item {
  id: string; kind: 'concept' | 'rule' | 'technique'; title: string; body: string;
  applies_when: string; caution: string; topics: string[]; documents: { title: string; source_note: string };
}
const KIND = { concept: '개념', rule: '판정 규칙', technique: '기법' };
const PAGE = 30;

export function Items({ sb, status }: { sb: SupabaseClient; status: 'draft' | 'approved' }) {
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    let req = sb.from('kb_items')
      .select('id, kind, title, body, applies_when, caution, topics, documents:kb_documents(title, source_note)', { count: 'exact' })
      .eq('status', status).order('created_at').limit(PAGE);
    // 검색어의 필터 문법 문자는 제거
    const word = query.replace(/[%_,()"\\{}]/g, ' ').trim();
    if (word) req = req.or(`title.ilike.%${word}%,body.ilike.%${word}%,applies_when.ilike.%${word}%,topics.cs.{"${word}"}`);
    const r = await req;
    if (r.error) return setError(errorText(r.error.message));
    setItems(r.data as unknown as Item[]);
    setTotal(r.count ?? 0);
  }, [sb, status, query]);
  useEffect(() => { void load(); }, [load]);

  async function save(id: string, patch: Partial<Item> & { status?: string }) {
    setError('');
    const r = await sb.from('kb_items').update(patch).eq('id', id);
    if (r.error) setError(errorText(r.error.message));
    else await load();
  }

  return (
    <>
      <form className="row" style={{ marginTop: 18, flexWrap: 'nowrap' }} onSubmit={(e: FormEvent) => { e.preventDefault(); setQuery(q); }}>
        <input aria-label="검색어" placeholder="제목·내용·주제어 검색" value={q} onChange={e => setQ(e.target.value)} />
        <button style={{ whiteSpace: 'nowrap' }}>검색</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="meta">{total}건{total > PAGE && ` 중 ${PAGE}건 표시`}</p>
      <ul className="list">
        {items.map(i => <Card key={i.id} item={i} draft={status === 'draft'} save={save} />)}
      </ul>
    </>
  );
}

function Card({ item, draft, save }: { item: Item; draft: boolean; save: (id: string, p: Partial<Item> & { status?: string }) => Promise<void> }) {
  const [edit, setEdit] = useState<Pick<Item, 'title' | 'body' | 'applies_when' | 'caution'> | null>(null);
  const source = [item.documents.title, item.documents.source_note].filter(Boolean).join(' · ');

  if (edit) {
    const field = (k: keyof typeof edit, label: string) => (
      <label>{label}<textarea rows={k === 'body' ? 6 : 2} value={edit[k]} onChange={e => setEdit({ ...edit, [k]: e.target.value })} /></label>
    );
    return (
      <li className="card form" style={{ margin: 0 }}>
        {field('title', '제목')}{field('body', '내용')}{field('applies_when', '적용 조건')}{field('caution', '주의·반대 근거')}
        <div className="row">
          <button className="prim" onClick={() => void save(item.id, edit).then(() => setEdit(null))}>저장</button>
          <button onClick={() => setEdit(null)}>취소</button>
        </div>
      </li>
    );
  }
  return (
    <li className="card">
      <div className="row"><span className="tag">{KIND[item.kind]}</span>{item.topics.map(t => <span key={t} className="meta">#{t}</span>)}</div>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
      {item.applies_when && <p><b>적용 조건</b> {item.applies_when}</p>}
      {item.caution && <p><b>주의</b> {item.caution}</p>}
      <span className="meta">출처: {source}</span>
      <div className="row">
        {draft && <button className="prim" onClick={() => void save(item.id, { status: 'approved' })}>승인</button>}
        <button onClick={() => setEdit({ title: item.title, body: item.body, applies_when: item.applies_when, caution: item.caution })}>수정</button>
        <button onClick={() => void save(item.id, { status: draft ? 'rejected' : 'draft' })}>{draft ? '버리기' : '검토로 되돌리기'}</button>
      </div>
    </li>
  );
}
