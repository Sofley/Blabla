// Avatars (6 directions × 3) and themed backgrounds, drawn as inline SVG/CSS.
import { esc } from './util.js';

const MONO = "'JetBrains Mono', ui-monospace, monospace";
export const AVATARS = {
  it1: { bg: '#04140A', glyph: '{ }', font: MONO, color: '#4ADE80', r: 0.3, pat: 'rain', pc: '#22C55E', cap: '', label: 'Код-дождь' },
  it2: { bg: '#0F172A', glyph: '>_', font: MONO, color: '#E2E8F0', r: 0.34, pat: 'grid', pc: '#334155', label: 'Терминал' },
  it3: { bg: '#0B1220', glyph: '01', font: MONO, color: '#38BDF8', r: 0.3, pat: 'circuit', pc: '#0EA5E9', label: 'Схема' },
  ar1: { bg: '#0E3B43', glyph: 'علم', font: "'Reem Kufi', serif", color: '#F5C451', r: 0.34, pat: 'stars', pc: '#5EB8B0', label: 'ʿilm · знание', rtl: true },
  ar2: { bg: '#F6EEDC', glyph: 'اقرأ', font: "'Aref Ruqaa', serif", color: '#1F2937', r: 0.32, pat: '', pc: '', label: 'iqraʾ · читай', border: '#B08D57', rtl: true },
  ar3: { bg: '#3B0D1A', glyph: 'حكمة', font: "'Amiri', serif", color: '#F5C451', r: 0.3, pat: 'stars', pc: '#9F5A6B', label: 'ḥikma · мудрость', rtl: true },
  zh1: { bg: '#F7F1E3', glyph: '学', font: "'Ma Shan Zheng', serif", color: '#111827', r: 0.5, pat: 'seal', cap: 'xué · учиться', capColor: '#4B5563', label: 'xué · учиться' },
  zh2: { bg: '#B91C1C', glyph: '知', font: "'Ma Shan Zheng', serif", color: '#FDE68A', r: 0.5, pat: '', cap: 'zhī · знать', capColor: '#FEF3C7', label: 'zhī · знать' },
  zh3: { bg: '#111827', glyph: '智', font: "'Ma Shan Zheng', serif", color: '#F9FAFB', r: 0.48, pat: 'seal', cap: 'zhì · мудрость', capColor: '#D1D5DB', label: 'zhì · мудрость' },
  uz1: { bg: '#1E3A8A', glyph: 'Ilm', font: 'Lora, serif', color: '#FFFFFF', r: 0.22, pat: 'stars', pc: '#67E8F9', label: 'Майолика · Ilm' },
  uz2: { bg: '#1F2937', glyph: '', font: 'Lora, serif', color: '#FFFFFF', r: 0.2, pat: 'ikat', label: 'Икат' },
  uz3: { bg: '#0E7490', glyph: 'Ziyo', font: 'Lora, serif', color: '#FFFFFF', r: 0.2, pat: 'rosette', pc: '#A5F3FC', label: 'Ziyo · свет' },
  tr1: { bg: '#F8FAFC', glyph: '', font: 'Lora, serif', color: '#0F766E', r: 0.2, pat: 'tulip', label: 'Изникский тюльпан', border: '#0891B2' },
  tr2: { bg: '#0F766E', glyph: 'İlim', font: 'Lora, serif', color: '#FFFFFF', r: 0.22, pat: 'stars', pc: '#5EEAD4', label: 'İlim · знание' },
  tr3: { bg: '#9F1239', glyph: 'Oku', font: 'Lora, serif', color: '#FFFFFF', r: 0.26, pat: 'rosette', pc: '#FDA4AF', label: 'Oku · читай' },
  en1: { bg: '#FBFBF7', glyph: 'Aa', font: 'Lora, serif', color: '#1E3A8A', r: 0.36, pat: 'notebook', label: 'Тетрадь', border: '#CBD5E1' },
  en2: { bg: '#1E3A8A', glyph: 'Learn', font: 'Lora, serif', color: '#FFFFFF', r: 0.2, pat: 'grid', pc: '#3B5BB5', label: 'Learn' },
  en3: { bg: '#FDE68A', glyph: 'ABC', font: 'Inter, sans-serif', color: '#111827', r: 0.26, pat: '', label: 'ABC' },
};
export const AVATAR_GROUPS = [
  ['IT и программирование', ['it1', 'it2', 'it3']],
  ['Арабская каллиграфия', ['ar1', 'ar2', 'ar3']],
  ['Китайские иероглифы', ['zh1', 'zh2', 'zh3']],
  ['Узбекский узор', ['uz1', 'uz2', 'uz3']],
  ['Турецкий стиль', ['tr1', 'tr2', 'tr3']],
  ['Английский', ['en1', 'en2', 'en3']],
];

function pattern(a) {
  const pc = a.pc || '#FFFFFF';
  switch (a.pat) {
    case 'stars':
      return `<g fill="none" stroke="${pc}" stroke-width="1.4" opacity=".6"><rect x="28" y="28" width="44" height="44"/><rect x="28" y="28" width="44" height="44" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="40"/><rect x="-16" y="-16" width="32" height="32" transform="rotate(45 0 0)"/><rect x="84" y="-16" width="32" height="32" transform="rotate(45 100 0)"/><rect x="-16" y="84" width="32" height="32" transform="rotate(45 0 100)"/><rect x="84" y="84" width="32" height="32" transform="rotate(45 100 100)"/></g>`;
    case 'rain': {
      const g = '01{};=<>#';
      return [8, 22, 36, 50, 64, 78, 92].map((x, i) => {
        const txt = [0, 1, 2, 3, 4, 5].map((j) => `<text x="${x}" y="${j * 11}" opacity="${(0.25 + j * 0.15).toFixed(2)}">${esc(g[(i * 5 + j * 3) % g.length])}</text>`).join('');
        return `<g fill="${pc}" font-family="JetBrains Mono, monospace" font-size="9"><animateTransform attributeName="transform" type="translate" from="0 -60" to="0 110" dur="${(2.2 + (i % 3) * 0.7).toFixed(1)}s" begin="${(-0.4 * i).toFixed(1)}s" repeatCount="indefinite"/>${txt}</g>`;
      }).join('');
    }
    case 'grid':
      return `<g stroke="${pc}" stroke-width=".6" opacity=".5">${[20, 40, 60, 80].map((v) => `<line x1="0" y1="${v}" x2="100" y2="${v}"/><line x1="${v}" y1="0" x2="${v}" y2="100"/>`).join('')}</g>`;
    case 'circuit':
      return `<g fill="none" stroke="${pc}" stroke-width="1.4" opacity=".7"><polyline points="0,22 26,22 34,30 34,44"/><polyline points="100,30 72,30 64,22 64,8"/><polyline points="0,78 20,78 30,68 42,68"/><polyline points="100,74 76,74 68,82 68,100"/></g><g fill="${pc}"><circle cx="34" cy="46" r="2.4"/><circle cx="64" cy="6" r="2.4"/><circle cx="44" cy="68" r="2.4"/><circle cx="68" cy="98" r="2.4"/></g>`;
    case 'ikat':
      return `<polygon points="0,0 14,0 20,12 14,25 20,37 14,50 20,62 14,75 20,87 14,100 0,100" fill="#C026D3"/><polygon points="30,0 44,0 38,12 44,25 38,37 44,50 38,62 44,75 38,87 44,100 30,100 36,87 30,75 36,62 30,50 36,37 30,25 36,12" fill="#FACC15"/><polygon points="56,0 70,0 64,12 70,25 64,37 70,50 64,62 70,75 64,87 70,100 56,100 62,87 56,75 62,62 56,50 62,37 56,25 62,12" fill="#16A34A"/><polygon points="86,0 100,0 100,100 86,100 80,87 86,75 80,62 86,50 80,37 86,25 80,12" fill="#C026D3"/>`;
    case 'tulip':
      return `<path d="M50 58 L50 84" stroke="#0F766E" stroke-width="2.6" stroke-linecap="round"/><path d="M50 76 C40 72 34 64 32 56 C42 60 48 66 50 76 Z" fill="#0F766E"/><path d="M50 76 C60 72 66 64 68 56 C58 60 52 66 50 76 Z" fill="#0F766E"/><path d="M50 20 C44 28 38 34 38 44 C38 53 43 58 50 58 C57 58 62 53 62 44 C62 34 56 28 50 20 Z" fill="#DC2626"/><path d="M50 30 C47 38 46 46 50 58 C54 46 53 38 50 30 Z" fill="#991B1B"/><circle cx="50" cy="50" r="46" fill="none" stroke="#0891B2" stroke-width="2"/>`;
    case 'rosette':
      return `<g fill="none" stroke="${pc}" stroke-width="1.4" opacity=".75">${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<ellipse cx="50" cy="30" rx="8" ry="20" transform="rotate(${r} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="44"/></g>`;
    case 'notebook':
      return `<g stroke="#93C5FD" stroke-width=".8">${[24, 38, 52, 66, 80].map((y) => `<line x1="0" y1="${y}" x2="100" y2="${y}"/>`).join('')}<line x1="20" y1="0" x2="20" y2="100" stroke="#F87171"/></g>`;
    case 'seal':
      return '<rect x="70" y="64" width="13" height="13" rx="1.5" fill="#DC2626"/>';
    default:
      return '';
  }
}

export function avatarHTML(kind, size, photo) {
  if (photo) return `<span class="av" style="width:${size}px;height:${size}px"><img src="${photo}" alt="Фото профиля"></span>`;
  const a = AVATARS[kind] || AVATARS.ar1;
  const showCap = a.cap && size >= 96;
  const border = a.border ? `box-shadow: inset 0 0 0 ${Math.max(2, Math.round(size / 40))}px ${a.border};` : '';
  return `<span class="av" role="img" aria-label="Аватар: ${esc(a.label)}" style="width:${size}px;height:${size}px;background:${a.bg};flex-direction:column;${border}">
    <svg class="pat" viewBox="0 0 100 100" aria-hidden="true">${pattern(a)}</svg>
    ${a.glyph ? `<span class="g" style="font-family:${a.font};color:${a.color};font-size:${Math.round(size * a.r)}px;${a.rtl ? 'direction:rtl;' : ''}${showCap ? `margin-top:-${Math.round(size * 0.08)}px;` : ''}">${esc(a.glyph)}</span>` : ''}
    ${showCap ? `<span class="c" style="font-size:${Math.max(10, Math.round(size * 0.09))}px;color:${a.capColor};margin-top:${Math.round(size * 0.04)}px">${esc(a.cap)}</span>` : ''}
  </span>`;
}

// ---- themed backgrounds ----
export const THEMES = [
  { id: 'none', label: 'Без темы', dark: false },
  { id: 'it', label: 'IT · код-дождь', dark: true },
  { id: 'ar', label: 'Арабский · куфи', dark: true },
  { id: 'zh', label: 'Китайский · тушь', dark: false },
  { id: 'uz', label: 'Узбекский · майолика', dark: true },
  { id: 'tr', label: 'Турецкий · Изник', dark: false },
  { id: 'en', label: 'Английский · тетрадь', dark: false },
];

export function themeLayer(id, big = true) {
  const s = big ? 1 : 0.5;
  switch (id) {
    case 'it': {
      const g = '01{}<>=;#';
      const cols = Array.from({ length: big ? 14 : 8 }, (_, i) => {
        const t = Array.from({ length: 14 }, (_, j) => g[(i * 7 + j * 4) % g.length]).join('\n');
        return `<span style="white-space:pre;opacity:${(0.25 + (i % 3) * 0.15).toFixed(2)};animation:lc-rain ${(5 + (i % 4) * 1.3).toFixed(1)}s linear ${(-0.9 * i).toFixed(1)}s infinite">${esc(t)}</span>`;
      }).join('');
      return { bg: '#04140A', html: `<div class="pat" style="display:flex;justify-content:space-around;font-family:var(--mono);font-size:${Math.round(14 * s)}px;line-height:1.3;color:#22C55E">${cols}</div>` };
    }
    case 'ar':
      return { bg: '#0E3B43', html: `<svg class="pat" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#5EB8B0" stroke-width=".7" opacity=".5"><rect x="30" y="45" width="40" height="40"/><rect x="30" y="45" width="40" height="40" transform="rotate(45 50 65)"/><circle cx="50" cy="65" r="34"/><rect x="-14" y="1" width="28" height="28" transform="rotate(45 0 15)"/><rect x="86" y="1" width="28" height="28" transform="rotate(45 100 15)"/><rect x="-14" y="101" width="28" height="28" transform="rotate(45 0 115)"/><rect x="86" y="101" width="28" height="28" transform="rotate(45 100 115)"/></g><text x="50" y="72" text-anchor="middle" font-family="Reem Kufi, serif" font-size="22" fill="#F5C451" opacity=".22">علم</text></svg>` };
    case 'zh':
      return { bg: '#F7F1E3', html: `<div class="pat"><span style="position:absolute;right:8%;top:6%;font-family:'Ma Shan Zheng',serif;font-size:${Math.round(26 * s)}px;line-height:1.15;color:#374151;opacity:.35;writing-mode:vertical-rl">学而时习之</span><span style="position:absolute;left:6%;bottom:10%;font-family:'Ma Shan Zheng',serif;font-size:${Math.round(220 * s)}px;line-height:1;color:#111827;opacity:.08">学</span></div>` };
    case 'uz':
      return { bg: '#1E3A8A', html: `<svg class="pat" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#67E8F9" stroke-width=".8" opacity=".45"><rect x="25" y="25" width="50" height="50"/><rect x="25" y="25" width="50" height="50" transform="rotate(45 50 50)"/><rect x="35" y="35" width="30" height="30"/><rect x="35" y="35" width="30" height="30" transform="rotate(45 50 50)"/></g><g fill="none" stroke="#FFFFFF" stroke-width=".6" opacity=".3"><path d="M0 100 L100 100 M0 108 L100 108 M0 116 L100 116"/><path d="M0 104 L8 96 L16 104 L24 96 L32 104 L40 96 L48 104 L56 96 L64 104 L72 96 L80 104 L88 96 L96 104"/></g></svg>` };
    case 'tr': {
      const tulip = (x, y) => `<g transform="translate(${x} ${y}) scale(.9)" opacity=".35"><path d="M0 10 L0 26" stroke="#0F766E" stroke-width="1.6"/><path d="M0 22 C-6 20 -9 15 -10 10 C-4 12 -1 16 0 22 Z" fill="#0F766E"/><path d="M0 22 C6 20 9 15 10 10 C4 12 1 16 0 22 Z" fill="#0F766E"/><path d="M0 -10 C-4 -5 -7 -1 -7 4 C-7 9 -4 11 0 11 C4 11 7 9 7 4 C7 -1 4 -5 0 -10 Z" fill="#DC2626"/></g>`;
      return { bg: '#F8FAFC', html: `<svg class="pat" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[22, 22], [72, 22], [47, 62], [22, 100], [72, 100]].map(([x, y]) => tulip(x, y)).join('')}</svg>` };
    }
    case 'en':
      return { bg: '#FBFBF7', html: `<svg class="pat" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><g stroke="#93C5FD" stroke-width=".4">${[20, 32, 44, 56, 68, 80, 92, 104, 116].map((y) => `<line x1="0" y1="${y}" x2="100" y2="${y}"/>`).join('')}</g><line x1="12" y1="0" x2="12" y2="130" stroke="#F87171" stroke-width=".5"/></svg>` };
    default:
      return null;
  }
}
