import { describe, expect, it } from 'vitest';
import { chunkText } from './chunk.ts';

describe('chunkText', () => {
  it('짧으면 그대로, 비면 없음', () => {
    expect(chunkText('  안녕 ')).toEqual(['안녕']);
    expect(chunkText('   ')).toEqual([]);
  });
  it('문단 경계에서 자른다', () => {
    expect(chunkText('가가가가가가\n\n나나나나', 10)).toEqual(['가가가가가가', '나나나나']);
  });
  it('경계가 없으면 크기대로 자르고 내용은 잃지 않는다', () => {
    const parts = chunkText('x'.repeat(25), 10);
    expect(parts.map(p => p.length)).toEqual([10, 10, 5]);
  });
});
