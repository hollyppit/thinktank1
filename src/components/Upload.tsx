import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { chunkText } from '../lib/chunk.ts';
import { errorText } from '../lib/errors.ts';

interface Doc { id: string; title: string; chunks: { id: string; idx: number; status: string }[] }

export function Upload({ sb }: { sb: SupabaseClient }) {
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [text, setText] = useState('');
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const r = await sb.from('kb_documents').select('id, title, chunks:kb_chunks(id, idx, status)').order('created_at', { ascending: false });
    if (r.error) setError(errorText(r.error.message));
    else setDocs(r.data as Doc[]);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);

  async function readFile(file: File | undefined) {
    if (!file) return;
    setError(''); setBusy('파일 읽는 중…');
    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf');
      const body = isPdf ? await (await import('../lib/pdf.ts')).pdfText(file) : await file.text();
      if (!body.trim()) setError('글자를 찾지 못했습니다. 스캔한 PDF는 글자를 뽑을 수 없습니다.');
      setText(body);
      setTitle(t => t || file.name.replace(/\.[^.]+$/, ''));
    } catch {
      setError('파일을 읽지 못했습니다.');
    }
    setBusy('');
  }

  // 조각을 하나씩 처리한다. 중간에 멈춰도 "이어서 정리"로 남은 것만 다시 한다.
  async function organize(doc: Doc) {
    setError('');
    const todo = doc.chunks.filter(c => c.status !== 'done').sort((a, b) => a.idx - b.idx);
    for (let i = 0; i < todo.length; i++) {
      setBusy(`AI 정리 중… ${i + 1}/${todo.length} (창을 닫지 마세요)`);
      const r = await sb.functions.invoke('kb-organize', { body: { chunk_id: todo[i].id } });
      if (r.error) {
        const detail = await (r.error as { context?: Response }).context?.json?.().catch(() => null);
        setError(errorText(detail?.error ?? r.error.message));
        break;
      }
    }
    setBusy('');
    await load();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parts = chunkText(text);
    if (!parts.length) return setError('내용이 비어 있습니다.');
    setError(''); setBusy('저장 중…');
    const d = await sb.from('kb_documents').insert({ title, source_note: source }).select('id').single();
    if (d.error) { setBusy(''); return setError(errorText(d.error.message)); }
    const c = await sb.from('kb_chunks').insert(parts.map((content, idx) => ({ document_id: d.data.id, idx, content })))
      .select('id, idx, status');
    if (c.error) {
      await sb.from('kb_documents').delete().eq('id', d.data.id);
      setBusy(''); return setError(errorText(c.error.message));
    }
    const doc = { id: d.data.id as string, title, chunks: c.data as Doc['chunks'] };
    setTitle(''); setSource(''); setText('');
    await load();
    await organize(doc);
  }

  return (
    <>
      <form className="form" onSubmit={submit}>
        <label>파일 (PDF, TXT, MD)
          <input type="file" accept=".pdf,.txt,.md" onChange={e => void readFile(e.target.files?.[0])} />
        </label>
        <label>제목<input required value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>출처 메모 (저자, 연도 등)<input value={source} onChange={e => setSource(e.target.value)} /></label>
        <label>내용 (붙여넣기도 가능){text && ` · ${text.length.toLocaleString()}자, AI 정리 ${chunkText(text).length}회`}
          <textarea rows={8} required value={text} onChange={e => setText(e.target.value)} />
        </label>
        <button className="prim" disabled={!!busy}>저장하고 AI 정리</button>
      </form>
      {busy && <p role="status">{busy}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <h2>올린 자료</h2>
      {docs.length === 0 && <p className="meta">아직 올린 자료가 없습니다.</p>}
      <ul className="list">
        {docs.map(d => {
          const done = d.chunks.filter(c => c.status === 'done').length;
          return (
            <li key={d.id} className="card">
              <h3>{d.title}</h3>
              <div className="row">
                <span className="meta">정리 {done}/{d.chunks.length}</span>
                {done < d.chunks.length && <button disabled={!!busy} onClick={() => void organize(d)}>이어서 정리</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
