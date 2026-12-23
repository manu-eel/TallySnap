const express = require('express');
const ExcelJS = require('exceljs');
const path = require('path');
const PROMPT = require('./prompt');

const { GEMINI_API_KEY } = process.env;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const LIMIT = Number(process.env.DAILY_LIMIT) || 50;
let day = '', used = 0;

const app = express();
app.use(express.json({ limit: '12mb' }));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.post('/api/read', async (req, res) => {
  const { data, mimeType, notes } = req.body || {};
  const extra = String(notes || '').trim().slice(0, 1000);
  const prompt = extra ? `${PROMPT}
The user describes the layout they want below. Follow it for column names, order and where values go. It never allows inventing or calculating values, or changing the JSON format. Keep any printed value that fits none of their columns in an extra column named "Other".
User layout: ${extra}` : PROMPT;
  if (!data || !/^image\/(png|jpeg|webp)$/.test(mimeType))
    return res.status(400).json({ error: 'Send a PNG, JPG or WebP image.' });
  if (!GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY is not set.' });
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; used = 0; }
  if (used >= LIMIT) return res.status(429).json({ error: 'Daily image limit reached.' });
  used++;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ inline_data: { mime_type: mimeType, data } }, { text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 65536 }
      })
    });
    const out = await r.json();
    if (!r.ok) throw new Error(out.error?.message || `Gemini error ${r.status}`);
    const c = out.candidates?.[0];
    if (c?.finishReason !== 'STOP') throw new Error('Gemini did not finish reading. Try a smaller, clearer image.');
    const parsed = JSON.parse(c.content.parts.filter(p => !p.thought).map(p => p.text || '').join(''));
    if (!parsed.sheets?.length) throw new Error('No table found in that image.');
    res.json(parsed);
  } catch (e) {
    console.error(e.message);
    res.status(502).json({ error: e.message });
  }
});

app.post('/api/excel', async (req, res) => {
  try {
    const wb = new ExcelJS.Workbook();
    req.body.sheets.forEach((s, n) => {
      const name = `${n + 1} ${s.title || 'Sheet'}`.replace(/[\\/?*:[\]']/g, ' ').slice(0, 31);
      const ws = wb.addWorksheet(name);
      const cols = s.columns, width = cols.length;
      [s.title, s.subtitle].forEach((text, i) => {
        ws.getCell(i + 1, 1).value = text || '';
        if (width > 1) ws.mergeCells(i + 1, 1, i + 1, width);
        ws.getCell(i + 1, 1).font = { bold: i === 0, size: i ? 11 : 14 };
        ws.getCell(i + 1, 1).alignment = { horizontal: 'center' };
      });
      // Row 3 holds group headings, row 4 column names
      for (let i = 0; i < width;) {
        let j = i;
        while (cols[i].group && j + 1 < width && cols[j + 1].group === cols[i].group) j++;
        ws.getCell(3, i + 1).value = cols[i].group || cols[i].name;
        if (!cols[i].group) ws.mergeCells(3, i + 1, 4, i + 1);
        else {
          if (j > i) ws.mergeCells(3, i + 1, 3, j + 1);
          for (let k = i; k <= j; k++) ws.getCell(4, k + 1).value = cols[k].name;
        }
        i = j + 1;
      }
      [3, 4].forEach(r => cols.forEach((_, i) => Object.assign(ws.getCell(r, i + 1), {
        font: { bold: true },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F2' } },
        border: { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }
      })));
      s.rows.forEach((row, r) => cols.forEach((col, i) => {
        const cell = ws.getCell(r + 5, i + 1);
        let v = row.cells[i] ?? null;
        if (col.type === 'number' && typeof v === 'number') {
          const refs = (row.sumRows || []).filter(x => x >= 0 && x < r);
          const sum = refs.reduce((a, x) => a + (Number(s.rows[x].cells[i]) || 0), 0);
          if (refs.length && Math.abs(sum - v) < 0.005) {
            const letter = ws.getColumn(i + 1).letter;
            v = { formula: `SUM(${refs.map(x => letter + (x + 5)).join(',')})`, result: v };
          }
          cell.numFmt = '#,##0.00;(#,##0.00)';
        }
        cell.value = v;
        if (row.sumRows?.length) cell.font = { bold: true };
      }));
      cols.forEach((c, i) => {
        const longest = Math.max(c.name.length, ...s.rows.map(r => String(r.cells[i] ?? '').length));
        ws.getColumn(i + 1).width = Math.min(Math.max(longest + 4, 12), 50);
      });
      ws.views = [{ state: 'frozen', ySplit: 4 }];
    });
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(Buffer.from(await wb.xlsx.writeBuffer()));
  } catch (e) {
    console.error(e.message);
    res.status(400).json({ error: 'Could not build the Excel file.' });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Running'));
