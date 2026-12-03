// A small PDF writer for the report, so nothing is fetched from anywhere.
// The report canvas is cut into A4 pages at the row lines it marks
// (canvas.breaks), each slice is stored as a JPEG image, and the pages are
// written as a plain PDF 1.4 file.

const A4 = { w: 595.28, h: 841.89 }; // points
const TOP = 28; // top margin on pages after the first, points

const enc = new TextEncoder();
const jpeg = (canvas) => new Promise((r) => canvas.toBlob(async (b) => r(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', 0.92));

// where to cut: as far down as fits, but only on a marked row line
export function pageSlices(height, width, breaks = []) {
  const k = A4.w / width; // points per canvas px
  const slices = []; let start = 0;
  while (start < height - 1) {
    const room = (A4.h - (slices.length ? TOP : 0)) / k;
    let end = start + room;
    if (end >= height) end = height;
    else {
      const ok = breaks.filter((b) => b > start + room * 0.5 && b <= end);
      if (ok.length) end = Math.max(...ok);
    }
    slices.push([Math.round(start), Math.round(end)]);
    start = Math.round(end);
  }
  return slices;
}

export async function reportPdf(canvas, { title = 'Bad Day Lens report' } = {}) {
  const k = A4.w / canvas.width;
  const pages = [];
  for (const [y0, y1] of pageSlices(canvas.height, canvas.width, canvas.breaks)) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = y1 - y0;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(canvas, 0, y0, c.width, c.height, 0, 0, c.width, c.height);
    pages.push({ data: await jpeg(c), w: c.width, h: c.height, first: pages.length === 0 });
  }
  // objects: 1 catalog, 2 pages, 3 info, then per page: page, contents, image
  const parts = [], offsets = [];
  let length = 0;
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); length += b.length; };
  const obj = (n, body, stream) => {
    offsets[n] = length;
    push(`${n} 0 obj\n${body}\n`);
    if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
    push('endobj\n');
  };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  const esc = (t) => t.replace(/[\\()]/g, (m) => '\\' + m);
  obj(3, `<< /Title (${esc(title)}) /Producer (Bad Day Lens) >>`);
  pages.forEach((p, i) => {
    const n = 4 + i * 3, dw = A4.w, dh = p.h * k, top = p.first ? 0 : TOP;
    const content = enc.encode(`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} 0 ${(A4.h - top - dh).toFixed(2)} cm /Im0 Do Q`);
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${content.length} >>`, content);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.data.length} >>`, p.data);
  });
  const count = 4 + pages.length * 3, xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
