export function rowsToCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const esc = (val: string | number): string => {
    const s = String(val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJson(filename: string, data: unknown): void {
  downloadTextFile(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
}

export function downloadCsv(filename: string, csv: string): void {
  downloadTextFile(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}

export function downloadSvgElement(svgEl: SVGSVGElement, filename: string): void {
  const serializer = new XMLSerializer();
  let source = serializer.serializeToString(svgEl);
  if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
    source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  downloadTextFile(filename, source, 'image/svg+xml;charset=utf-8');
}

export async function downloadSvgAsPng(
  svgEl: SVGSVGElement,
  filename: string,
  scale = 2,
  backgroundColor = '#ffffff',
): Promise<void> {
  const serializer = new XMLSerializer();
  let source = serializer.serializeToString(svgEl);
  if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
    source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  const viewBox = svgEl.viewBox?.baseVal;
  const width = viewBox && viewBox.width > 0 ? viewBox.width : svgEl.clientWidth || 640;
  const height = viewBox && viewBox.height > 0 ? viewBox.height : svgEl.clientHeight || 260;

  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png'),
    );
    if (!pngBlob) return;

    const pngUrl = URL.createObjectURL(pngBlob);
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface PrintableReportSection {
  heading: string;
  keyValues?: Array<{ label: string; value: string }>;
  table?: { headers: string[]; rows: Array<Array<string | number>> };
  note?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPrintableHtmlReport(
  title: string,
  subtitle: string,
  sections: PrintableReportSection[],
  svgMarkup?: string,
): string {
  const generatedAt = new Date().toLocaleString();

  const bodySections = sections
    .map((sec) => {
      const kvHtml = sec.keyValues?.length
        ? `<div class="kv-grid">${sec.keyValues
            .map(
              (kv) =>
                `<div class="kv"><div class="kv-label">${escapeHtml(kv.label)}</div><div class="kv-val">${escapeHtml(kv.value)}</div></div>`,
            )
            .join('')}</div>`
        : '';

      const tableHtml = sec.table
        ? `<table><thead><tr>${sec.table.headers
            .map((h) => `<th>${escapeHtml(h)}</th>`)
            .join('')}</tr></thead><tbody>${sec.table.rows
            .map(
              (row) =>
                `<tr>${row.map((cell) => `<td>${escapeHtml(String(cell))}</td>`).join('')}</tr>`,
            )
            .join('')}</tbody></table>`
        : '';

      const noteHtml = sec.note ? `<p class="note">${escapeHtml(sec.note)}</p>` : '';
      return `<section><h2>${escapeHtml(sec.heading)}</h2>${kvHtml}${tableHtml}${noteHtml}</section>`;
    })
    .join('\n');

  const diagramHtml = svgMarkup
    ? `<section><h2>Devre Şeması / Circuit Schematic</h2><div class="svg-wrap">${svgMarkup}</div></section>`
    : '';

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} — DirençLab</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Inter, system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #ffffff; line-height: 1.45; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f766e; padding-bottom: 14px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    .sub { color: #475569; font-size: 13px; margin-top: 4px; }
    .meta { font-family: Consolas, monospace; font-size: 11px; color: #64748b; text-align: right; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #0f766e; margin: 22px 0 10px; }
    .kv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
    .kv { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; }
    .kv-label { font-size: 11px; color: #64748b; }
    .kv-val { font-family: Consolas, monospace; font-size: 14px; font-weight: 600; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    td { font-family: Consolas, monospace; }
    .svg-wrap { border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; display: flex; justify-content: center; background: #f8fafc; }
    .note { font-size: 12px; color: #475569; background: #f8fafc; border-left: 3px solid #0f766e; padding: 8px 12px; }
    footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>DirençLab — ${escapeHtml(title)}</h1>
      <div class="sub">${escapeHtml(subtitle)}</div>
    </div>
    <div class="meta">${escapeHtml(generatedAt)}<br/>Bilal Kurtul · DirençLab</div>
  </header>
  ${bodySections}
  ${diagramHtml}
  <footer>
    <span>DirençLab — Open-source resistor calculation, circuit analysis and component optimization toolkit.</span>
    <span>MIT License</span>
  </footer>
</body>
</html>`;
}

export function downloadPrintableReport(
  filename: string,
  title: string,
  subtitle: string,
  sections: PrintableReportSection[],
  svgMarkup?: string,
): void {
  const html = buildPrintableHtmlReport(title, subtitle, sections, svgMarkup);
  downloadTextFile(filename, html, 'text/html;charset=utf-8');
}
