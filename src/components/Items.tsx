// status='draft' 는 검토(수정·승인·버림), 'approved' 는 검색
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { FACETS } from '../../supabase/functions/kb-organize/tags.ts';
import { errorText } from '../lib/errors.ts';

interface Item {
  id: string; kind: 'concept' | 'rule' | 'technique'; title: string; body: string;
  applies_when: string; caution: string; tags: Record<string, string[]>; documents: { title: string; source_note: string };
}
const KIND = { concept: '개념', rule: '판정 규칙', technique: '기법' };
const PAGE = 30;

export function Items({ sb, status }: { sb: SupabaseClient; status: 'draft' | 'approved' }) {
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    let req = sb.from('kb_items')
      .select('id, kind, title, body, applies_when, caution, tags, documents:kb_documents(title, source_note)', { count: 'exact' })
      .eq('status', status).order('created_at').limit(PAGE);
    // 검색어의 필터 문법 문자는 제거
    const word = query.replace(/[%_,()"\\{}]/g, ' ').trim();
    if (word) req = req.or(`title.ilike.%${word}%,body.ilike.%${word}%,applies_when.ilike.%${word}%,tag_text.ilike.%${word}%`);
    for (const [k, v] of Object.entries(pick)) if (v) req = req.contains('tags', { [k]: [v] });
    const r = await req;
    if (r.error) return setError(errorText(r.error.message));
    setItems(r.data as unknown as Item[]);
    setTotal(r.count ?? 0);
  }, [sb, status, query, pick]);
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
      <div className="row" style={{ marginTop: 10 }}>
        {FACETS.filter(f => f.values).map(f => (
          <select key={f.key} aria-label={f.label} style={{ width: 'auto', minHeight: 44 }} value={pick[f.key] ?? ''} onChange={e => setPick(p => ({ ...p, [f.key]: e.target.value }))}>
            <option value="">{f.label} 전체</option>
            {f.values!.map(v => <option key={v}>{v}</option>)}
          </select>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="meta">{total}건{total > PAGE && ` 중 ${PAGE}건 표시`}</p>
      <ul className="list">
        {items.map(i => <Card key={i.id} item={i} draft={status === 'draft'} save={save} find={t => { setQ(t); setQuery(t); }} />)}
      </ul>
    </>
  );
}

function Card({ item, draft, save, find }: {
  item: Item; draft: boolean; save: (id: string, p: Partial<Item> & { status?: string }) => Promise<void>; find: (tag: string) => void;
}) {
  const [edit, setEdit] = useState<Pick<Item, 'title' | 'body' | 'applies_when' | 'caution'> | null>(null);
  // 태그는 쉼표로 고쳐 쓴다
  const [tags, setTags] = useState<Record<string, string>>({});
  const split = () => Object.fromEntries(FACETS.map(f => [f.key, (tags[f.key] ?? '').split(',').map(t => t.trim()).filter(Boolean)]));
  const startEdit = () => {
    setTags(Object.fromEntries(FACETS.map(f => [f.key, (item.tags[f.key] ?? []).join(', ')])));
    setEdit({ title: item.title, body: item.body, applies_when: item.applies_when, caution: item.caution });
  };
  const source = [item.documents.title, item.documents.source_note].filter(Boolean).join(' · ');

  if (edit) {
    const field = (k: keyof typeof edit, label: string) => (
      <label>{label}<textarea rows={k === 'body' ? 6 : 2} value={edit[k]} onChange={e => setEdit({ ...edit, [k]: e.target.value })} /></label>
    );
    return (
      <li className="card form" style={{ margin: 0 }}>
        {field('title', '제목')}{field('body', '내용')}{field('applies_when', '적용 조건')}{field('caution', '주의·반대 근거')}
        {FACETS.map(f => (
          <label key={f.key}>{f.label} 태그 (쉼표로 구분)<input value={tags[f.key] ?? ''} onChange={e => setTags(t => ({ ...t, [f.key]: e.target.value }))} /></label>
        ))}
        <div className="row">
          <button className="prim" onClick={() => void save(item.id, { ...edit, tags: split() }).then(() => setEdit(null))}>저장</button>
          <button onClick={() => setEdit(null)}>취소</button>
        </div>
      </li>
    );
  }
  return (
    <li className="card">
      <div className="row"><span className="tag">{KIND[item.kind]}</span></div>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
      {item.applies_when && <p><b>적용 조건</b> {item.applies_when}</p>}
      {item.caution && <p><b>주의</b> {item.caution}</p>}
      {FACETS.filter(f => item.tags[f.key]?.length).map(f => (
        <div key={f.key} className="row tags">
          <span className="meta">{f.label}</span>
          {item.tags[f.key].map(t => <button type="button" key={t} className="tag" onClick={() => find(t)}>{t}</button>)}
        </div>
      ))}
      <span className="meta">출처: {source}</span>
      <div className="row">
        {draft && <button className="prim" onClick={() => void save(item.id, { status: 'approved' })}>승인</button>}
        <button onClick={startEdit}>수정</button>
        <button onClick={() => void save(item.id, { status: draft ? 'rejected' : 'draft' })}>{draft ? '버리기' : '검토로 되돌리기'}</button>
      </div>
    </li>
  );
}
