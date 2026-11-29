// Lesson export: builds one document model and renders it to Word (.docx)
// or to printable HTML (PDF through the Android print dialog).
import { zipSync, strToU8 } from '../vendor/fflate.js';
import { state, getContent, wordWithNotes } from './store.js';

const LANG_NAME = { en: 'Английский', tr: 'Турецкий', ar: 'Арабский', zh: 'Китайский' };

// ---------- document model ----------
// blocks: {t:'title'|'h1'|'h2'|'p'|'table'|'break', ...}; runs: [{text, lang, b, i, muted, br}]
const R = (text, o = {}) => ({ text: String(text ?? ''), ...o });

function sentenceRuns(e) {
  return [
    R('EN: ', { b: true }), R(e.en), R('', { br: true }),
    R('TR: ', { b: true }), R(e.tr), R('', { br: true }),
    R('AR: ', { b: true }), R(e.ar, { lang: 'ar' }), R(`  (${e.arT})`, { muted: true }), R('', { br: true }),
    R('ZH: ', { b: true }), R(e.zh, { lang: 'zh' }), R(`  (${e.zhT})`, { muted: true }), R('', { br: true }),
    R('UZ: ', { b: true }), R(e.uz),
  ];
}

export function buildDoc(weekNums, opt) {
  const c = getContent();
  const name = state.profile ? state.profile.name : '';
  const blocks = [{ t: 'title', text: 'LinguaCode — уроки для повторения' },
    { t: 'p', runs: [R(`${name ? name + ' · ' : ''}недели ${weekNums.join(', ')} · ${new Date().toLocaleDateString('ru-RU')}`, { muted: true })] }];
  for (const n of weekNums) {
    const wk = c.weeks.find((w) => w.n === n);
    if (!wk) continue;
    blocks.push({ t: 'h1', text: `Неделя ${wk.n}. ${wk.title}` });
    if (opt.grammar && wk.gram) {
      blocks.push({ t: 'h2', text: 'Грамматика недели' });
      for (const k of ['en', 'tr', 'ar', 'zh']) {
        const g = wk.gram[k];
        if (!g) continue;
        blocks.push({ t: 'p', runs: [R(`${LANG_NAME[k]}: `, { b: true }), R(wk.grammar[k] || '', { i: true })] });
        blocks.push({ t: 'p', runs: [R(g.rule)] });
        for (const e of g.ex) blocks.push({ t: 'p', indent: true, runs: [R('• '), R(e.t, { lang: k, b: true }), ...(e.tr ? [R(`  (${e.tr})`, { muted: true })] : []), R(` — ${e.ru}`)] });
      }
    }
    const checkRows = [];
    for (const d of wk.days) {
      blocks.push({ t: 'h2', text: `День ${d.d}. ${d.topic}` });
      const rows = d.words.map((x, i) => {
        const w = wordWithNotes(`${d.d}:${i}`, x);
        checkRows.push(w.ru);
        return [
          [R(w.ru, { b: true })], [R(w.uz || '')], [R(w.en || '')], [R(w.tr || '')],
          [R(w.ar || '', { lang: 'ar' }), ...(x.arT ? [R('', { br: true }), R(x.arT, { muted: true })] : [])],
          [R(w.zh || '', { lang: 'zh' }), ...(x.zhT ? [R('', { br: true }), R(x.zhT, { muted: true })] : [])],
        ];
      });
      if (opt.words) {
        blocks.push({ t: 'table', widths: [17, 16, 16, 16, 18, 17], header: ['RU', 'UZ', 'EN', 'TR', 'AR', 'ZH'], rows });
        const notes = d.words.filter((x) => x.note);
        if (notes.length) blocks.push({ t: 'p', runs: notes.flatMap((x, i) => [...(i ? [R('', { br: true })] : []), R(`${x.ru}: `, { b: true }), R(x.note, { muted: true })]) });
      }
      if (opt.examples) {
        for (const x of d.words) {
          if (!x.use) continue;
          blocks.push({ t: 'p', runs: [R(`${x.ru} — разговорный: `, { b: true }), R(`«${x.use.c.ru}»`, { i: true }), R('', { br: true }), ...sentenceRuns(x.use.c)] });
          blocks.push({ t: 'p', runs: [R(`${x.ru} — письменный: `, { b: true }), R(`«${x.use.f.ru}»`, { i: true }), R('', { br: true }), ...sentenceRuns(x.use.f)] });
        }
        for (const e of d.examples || []) blocks.push({ t: 'p', runs: [R('Пример дня: ', { b: true }), R(`«${e.ru}»`, { i: true }), R('', { br: true }), ...sentenceRuns(e)] });
      }
      if (opt.notes && state.examples[d.d]) blocks.push({ t: 'p', runs: [R('Мои примеры: ', { b: true }), ...String(state.examples[d.d]).split('\n').flatMap((l, i) => [...(i ? [R('', { br: true })] : []), R(l)])] });
    }
    if (opt.check && checkRows.length) {
      blocks.push({ t: 'break' });
      blocks.push({ t: 'h2', text: `Самопроверка · неделя ${wk.n}` });
      blocks.push({ t: 'p', runs: [R('Закройте таблицы выше и впишите перевод от руки. Потом сверьте.', { muted: true })] });
      blocks.push({ t: 'table', widths: [20, 16, 16, 16, 16, 16], header: ['RU', 'EN', 'TR', 'AR', 'ZH', 'UZ'], rows: checkRows.map((ru) => [[R(ru, { b: true })], [], [], [], [], []]), tall: true });
    }
    blocks.push({ t: 'break' });
  }
  if (blocks[blocks.length - 1].t === 'break') blocks.pop();
  return blocks;
}

// ---------- HTML (print / PDF) ----------
const h = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function runsHtml(runs) {
  return runs.map((r) => {
    if (r.br) return '<br>';
    let x = h(r.text);
    if (r.lang === 'ar') x = `<span class="ar" dir="rtl">${x}</span>`;
    if (r.lang === 'zh') x = `<span class="zh">${x}</span>`;
    if (r.b) x = `<b>${x}</b>`;
    if (r.i) x = `<i>${x}</i>`;
    if (r.muted) x = `<span class="mu">${x}</span>`;
    return x;
  }).join('');
}
export function toHtml(blocks) {
  const body = blocks.map((b) => {
    if (b.t === 'title') return `<h1 class="title">${h(b.text)}</h1>`;
    if (b.t === 'h1') return `<h1>${h(b.text)}</h1>`;
    if (b.t === 'h2') return `<h2>${h(b.text)}</h2>`;
    if (b.t === 'p') return `<p${b.indent ? ' class="in"' : ''}>${runsHtml(b.runs)}</p>`;
    if (b.t === 'break') return '<div class="pb"></div>';
    if (b.t === 'table') {
      return `<table${b.tall ? ' class="tall"' : ''}><colgroup>${b.widths.map((w) => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${b.header.map((x) => `<th>${h(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((cell) => `<td>${runsHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    return '';
  }).join('\n');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>LinguaCode</title><style>
@page { size: A4; margin: 14mm; }
body { font-family: "Noto Sans", Roboto, Arial, sans-serif; font-size: 10.5pt; color: #111; line-height: 1.4; }
h1.title { font-size: 18pt; margin: 0 0 4px; }
h1 { font-size: 15pt; margin: 18px 0 6px; color: #312E81; border-bottom: 1px solid #C7D2FE; padding-bottom: 3px; }
h2 { font-size: 12pt; margin: 14px 0 6px; color: #3730A3; }
p { margin: 4px 0 8px; }
p.in { margin-left: 14px; }
.mu { color: #555; }
.ar { font-family: "Noto Naskh Arabic", "Noto Sans Arabic", serif; font-size: 12pt; unicode-bidi: isolate; }
.zh { font-family: "Noto Sans CJK SC", "Noto Sans SC", sans-serif; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 4px 0 8px; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th, td { border: 1px solid #9CA3AF; padding: 4px 5px; vertical-align: top; word-wrap: break-word; }
th { background: #EEF0FF; text-align: left; }
table.tall td { height: 26px; }
.pb { page-break-after: always; }
</style></head><body>${body}</body></html>`;
}

// ---------- DOCX ----------
const x = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
function runXml(r) {
  if (r.br) return '<w:r><w:br/></w:r>';
  // Order of rPr children is fixed by the OOXML schema.
  let pr = '';
  if (r.lang === 'ar') pr += '<w:rFonts w:cs="Arial"/>';
  if (r.lang === 'zh') pr += '<w:rFonts w:hint="eastAsia"/>';
  if (r.b) pr += r.lang === 'ar' ? '<w:b/><w:bCs/>' : '<w:b/>';
  if (r.i) pr += '<w:i/>';
  if (r.muted) pr += '<w:color w:val="555555"/>';
  if (r.lang === 'ar') pr += '<w:sz w:val="24"/><w:szCs w:val="24"/><w:rtl/><w:lang w:bidi="ar-SA"/>';
  if (r.lang === 'zh') pr += '<w:lang w:eastAsia="zh-CN"/>';
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x(r.text)}</w:t></w:r>`;
}
const para = (runs, pPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runs.map(runXml).join('')}</w:p>`;
const PAGE_W = 11906 - 2 * 850; // A4 width minus margins, in twips
function tableXml(b) {
  const cols = b.widths.map((w) => Math.round((PAGE_W * w) / 100));
  const border = '<w:top w:val="single" w:sz="4" w:color="9CA3AF"/><w:left w:val="single" w:sz="4" w:color="9CA3AF"/><w:bottom w:val="single" w:sz="4" w:color="9CA3AF"/><w:right w:val="single" w:sz="4" w:color="9CA3AF"/><w:insideH w:val="single" w:sz="4" w:color="9CA3AF"/><w:insideV w:val="single" w:sz="4" w:color="9CA3AF"/>';
  const cell = (runs, i, head) => `<w:tc><w:tcPr><w:tcW w:w="${cols[i]}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF0FF"/>' : ''}</w:tcPr>${para(runs.length ? runs : [R('')], '<w:spacing w:before="20" w:after="20"/>')}</w:tc>`;
  const head = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${b.header.map((t, i) => cell([R(t, { b: true })], i, true)).join('')}</w:tr>`;
  const rows = b.rows.map((r) => `<w:tr>${b.tall ? '<w:trPr><w:trHeight w:val="520"/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${r.map((runs, i) => cell(runs, i, false)).join('')}</w:tr>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${head}${rows}</w:tbl>${para([R('')], '<w:spacing w:after="0"/>')}`;
}
export function toDocx(blocks) {
  const body = blocks.map((b) => {
    if (b.t === 'title') return para([R(b.text)], '<w:pStyle w:val="Title"/>');
    if (b.t === 'h1') return para([R(b.text)], '<w:pStyle w:val="Heading1"/>');
    if (b.t === 'h2') return para([R(b.text)], '<w:pStyle w:val="Heading2"/>');
    if (b.t === 'p') return para(b.runs, b.indent ? '<w:ind w:left="284"/>' : '');
    if (b.t === 'break') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (b.t === 'table') return tableXml(b);
    return '';
  }).join('');
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="425" w:footer="425" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Microsoft YaHei" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="ru-RU" w:eastAsia="zh-CN" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="80"/></w:pPr><w:rPr><w:b/><w:color w:val="1E1B4B"/><w:sz w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="C7D2FE"/></w:pBdr><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="312E81"/><w:sz w:val="30"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="3730A3"/><w:sz w:val="24"/></w:rPr></w:style>
</w:styles>`;
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'),
    'word/_rels/document.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
    'word/document.xml': strToU8(document),
    'word/styles.xml': strToU8(styles),
    'docProps/core.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>LinguaCode — уроки</dc:title><dc:creator>LinguaCode</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`),
  };
  return zipSync(files, { level: 6 });
}
