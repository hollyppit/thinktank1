// PDF 에서 글자를 브라우저 안에서 뽑는다(원본 파일은 서버로 보내지 않는다).
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export async function pdfText(file: File): Promise<string> {
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    pages.push(content.items.map(i => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join(''));
  }
  return pages.join('\n\n').trim();
}
