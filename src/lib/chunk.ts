// 긴 자료를 AI 한 번에 처리할 크기로 나눈다. 가능하면 문단·문장 경계에서 자른다.
export function chunkText(text: string, size = 12000): string[] {
  const out: string[] = [];
  let rest = text.replace(/\r\n/g, '\n').trim();
  while (rest.length > size) {
    const head = rest.slice(0, size);
    const cut = [head.lastIndexOf('\n\n'), head.lastIndexOf('\n'), head.lastIndexOf('. ') + 1, head.lastIndexOf(' ')]
      .find(i => i > size / 2) ?? size;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
