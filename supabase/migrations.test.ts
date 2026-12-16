// 마이그레이션을 실제 Postgres(WASM)에 적용해 "원장만" 규칙을 검증한다.
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

let db: PGlite;

async function as(email: string | null, provider = 'google') {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claims', $1, false)`,
    [email ? JSON.stringify({ email, app_metadata: { provider } }) : '']);
  await db.exec(`set role ${email ? 'authenticated' : 'anon'}`);
}
const add = () => db.query(`insert into kb_documents(title) values ('t')`);
const count = async () => (await db.query('select * from kb_documents')).rows.length;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    grant usage on schema auth, public to anon, authenticated;
  `);
  const dir = new URL('./migrations/', import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  await db.exec(`insert into kb_owners values ('owner@example.com')`);
}, 60_000);

describe('원장 전용 접근', () => {
  it('원장은 쓰고 읽는다 (이메일 대소문자 무시)', async () => {
    await as('Owner@Example.com');
    await add();
    expect(await count()).toBe(1);
  });

  it('다른 구글 계정은 보지도 쓰지도 못한다', async () => {
    await as('other@example.com');
    expect(await count()).toBe(0);
    await expect(add()).rejects.toThrow(/row-level security/);
    await expect(db.query('select * from kb_owners')).rejects.toThrow(/permission denied/);
  });

  it('같은 이메일이라도 구글 로그인이 아니면 거부한다', async () => {
    await as('owner@example.com', 'email');
    expect(await count()).toBe(0);
  });

  it('로그인하지 않으면 접근할 수 없다', async () => {
    await as(null);
    await expect(db.query('select * from kb_documents')).rejects.toThrow(/permission denied/);
  });
});
