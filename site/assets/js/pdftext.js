// Reads text out of a PDF in the browser with pdf.js (loaded from a public CDN on first use).
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs';
const WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
let lib;
async function pdfjs() {
  if (!lib) { lib = await import(PDFJS); lib.GlobalWorkerOptions.workerSrc = WORKER; }
  return lib;
}

// Returns { text, pages, items:[{page,x,y,w,str,font}], images }
export async function extractPdf(file) {
  const { getDocument, OPS } = await pdfjs();
  const doc = await getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const items = []; let text = ''; let images = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    let lastY = null, line = '';
    for (const it of content.items) {
      if (!('str' in it)) continue;
      const x = it.transform[4], y = vp.height - it.transform[5];
      items.push({ page: p, x, y, w: it.width, h: Math.abs(it.transform[3]) || it.height || 0, str: it.str, font: it.fontName, pageWidth: vp.width, pageHeight: vp.height });
      if (lastY !== null && Math.abs(y - lastY) > 2) { text += line.trimEnd() + '\n'; line = ''; }
      line += it.str + (it.hasEOL ? '' : '');
      if (it.hasEOL) { text += line.trimEnd() + '\n'; line = ''; lastY = null; continue; }
      lastY = y;
    }
    if (line) text += line.trimEnd() + '\n';
    text += '\n';
    try {
      const ops = await page.getOperatorList();
      for (const fn of ops.fnArray) if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) images++;
    } catch {}
  }
  return { text: text.replace(/\n{3,}/g, '\n\n').trim(), pages: doc.numPages, items, images };
}
