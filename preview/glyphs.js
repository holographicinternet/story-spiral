// Shared with the Medicine Theater archive: palette, pictograms and word helpers.
const norm = w => w.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}']/gu, '').replace(/'s$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = s => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h}:${String(m % 60).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}` : `${m}:${String(s % 60).padStart(2,'0')}`; };
function tokens(text) { const out = []; const re = /\S+/g; let m; while ((m = re.exec(text))) out.push({raw: m[0], i: m.index, n: norm(m[0])}); return out; }
let spiral = null;
const CATS = [
  {k:'place', name:'Landscape', c:'#62A8E5'},
  {k:'character', name:'Character', c:'#FF48B0'},
  {k:'object', name:'Object', c:'#65E849'},
  {k:'theme', name:'Theme', c:'#FFE800'},
];
const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));
// Riso-style palette
const P = {royal:'#3255A4', sky:'#62A8E5', teal:'#008D91', turq:'#00B5B0', green:'#009E49', fgreen:'#65E849', yellow:'#FFE800', sun:'#FFBF00', orange:'#FF48B0', scarlet:'#F02832', pink:'#FF48B0', orchid:'#BC75D1', purple:'#7652A2', burgundy:'#91405C', paper:'#F5EFDF', ink:'#1a1714'};
// Each glyph: 24x24 viewBox, flat shapes. c = its own colour, b = the band behind it when it appears on its own.
const GLYPHS = {
  leaf:   {c:P.green,  b:P.fgreen, d:'<path d="M3 20C4 9 11 3 22 3c0 11-7 18-19 17z" fill="C"/><path d="M5 18L17 7" stroke="#1a1714" stroke-width="1.4"/>'},
  door:   {c:P.royal,  b:P.sky,    d:'<path d="M5 22V10a7 7 0 0114 0v12z" fill="C"/><circle cx="15" cy="15" r="1.4" fill="#FFE800"/>'},
  bird:   {c:P.scarlet,b:P.sun,    d:'<path d="M2 15l7-2 5-8 3 6 5-1-4 5c-2 4-8 6-16 0z" fill="C"/><circle cx="17" cy="9.5" r="1.1" fill="#1a1714"/>'},
  person: {c:P.scarlet,b:P.pink,   d:'<circle cx="12" cy="7" r="5" fill="C"/><path d="M3 23c0-6 4-9 9-9s9 3 9 9z" fill="C"/><path d="M10 6v2M14 6v2" stroke="#1a1714" stroke-width="1.4"/>'},
  crown:  {c:P.yellow, b:P.green,  d:'<path d="M2 19L3 6l5 6 4-8 4 8 5-6 1 13z" fill="C"/>'},
  drop:   {c:P.royal,  b:P.sky,    d:'<path d="M12 2c4 6 7 9.5 7 13a7 7 0 01-14 0c0-3.5 3-7 7-13z" fill="C"/>'},
  moon:   {c:P.yellow, b:P.royal,  d:'<path d="M13 2.1A10 10 0 1021.9 11 7.8 7.8 0 0113 2.1z" fill="C"/>'},
  sun:    {c:P.orange, b:P.yellow, d:'<circle cx="12" cy="12" r="6" fill="C"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="C" stroke-width="2.4"/>'},
  star:   {c:P.yellow, b:P.orchid, d:'<path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="C"/><circle cx="12" cy="12" r="1.6" fill="#1a1714"/>'},
  flame:  {c:P.scarlet,b:P.sun,    d:'<path d="M12 1c1 5 7 7 7 14a7 7 0 01-14 0c0-4 2-6 3-7 0 3 2 4 2 4 0-5 1-8 2-11z" fill="C"/><path d="M12 13c1 2 3 3 3 5a3 3 0 01-6 0c0-1.5 1-2.5 3-5z" fill="#FFE800"/>'},
  seed:   {c:P.green,  b:P.fgreen, d:'<ellipse cx="12" cy="13" rx="6.5" ry="9" fill="C" transform="rotate(-30 12 13)"/><path d="M8 18c2-4 5-7 8-9" stroke="#1a1714" stroke-width="1.2" fill="none"/>'},
  world:  {c:P.royal,  b:P.turq,   d:'<circle cx="12" cy="12" r="8.5" fill="C"/><ellipse cx="12" cy="12" rx="11.5" ry="3.6" fill="none" stroke="#FFE800" stroke-width="1.6"/>'},
  mountain:{c:P.teal,  b:P.fgreen, d:'<path d="M1 21L9 6l4 7 3-4 7 12z" fill="C"/><path d="M7.4 9L9 6l1.7 3z" fill="#F5EFDF"/>'},
  house:  {c:P.burgundy,b:P.sun,   d:'<path d="M3 11L12 3l9 8v11H3z" fill="C"/><rect x="10" y="14" width="4" height="8" fill="#FFE800"/>'},
  serpent:{c:P.green,  b:P.yellow, d:'<path d="M2 16c3-6 5-6 7 0s4 6 7 0 4-7 6-4" stroke="C" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="21" cy="11.5" r="1" fill="#1a1714"/>'},
  trail:  {c:P.orange, b:P.sun,    d:'<path d="M3 21c4-1 5-5 9-6s5-5 4-8 2-5 5-5" stroke="C" stroke-width="2.6" fill="none" stroke-dasharray="3 2.6" stroke-linecap="round"/><circle cx="21" cy="2.5" r="1.6" fill="#1a1714"/>'},
  compass:{c:P.scarlet,b:P.sky,    d:'<circle cx="12" cy="12" r="10" fill="C"/><path d="M12 4l2.4 8H9.6z" fill="#1a1714"/><path d="M12 20l-2.4-8h4.8z" fill="#F5EFDF"/>'},
  cloud:  {c:P.paper,  b:P.sky,    d:'<path d="M6 19a5 5 0 01-.6-10A6.5 6.5 0 0118 7.5 5.8 5.8 0 0118 19z" fill="C" stroke="#1a1714" stroke-width="1.2"/>'},
  key:    {c:P.sun,    b:P.orchid, d:'<circle cx="7" cy="12" r="5" fill="C"/><path d="M11 11h11v3h-2v3h-3v-3h-6z" fill="C"/><circle cx="7" cy="12" r="1.8" fill="#1a1714"/>'},
  heart:  {c:P.scarlet,b:P.pink,   d:'<path d="M12 21S2 14.5 2 8a5 5 0 0110-1 5 5 0 0110 1c0 6.5-10 13-10 13z" fill="C"/>'},
  eye:    {c:P.royal,  b:P.turq,   d:'<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="C"/><circle cx="12" cy="12" r="3.4" fill="#1a1714"/>'},
  stone:  {c:P.burgundy,b:P.orchid,d:'<path d="M3 17l3-9 7-4 7 5 1 8-8 4z" fill="C"/>'},
  drum:   {c:P.burgundy,b:P.sun,   d:'<ellipse cx="12" cy="7" rx="9" ry="3.5" fill="#F5EFDF" stroke="#1a1714" stroke-width="1.2"/><path d="M3 7v10c0 2 4 3.5 9 3.5s9-1.5 9-3.5V7c0 2-4 3.5-9 3.5S3 9 3 7z" fill="C"/>'},
  tree: {c:P.green, b:P.fgreen, d:'<circle cx="12" cy="9" r="7.5" fill="C"/><rect x="10.6" y="14" width="2.8" height="9" fill="#1a1714"/>'},
  flower: {c:P.pink, b:P.yellow, d:'<g fill="C"><circle cx="12" cy="5.5" r="4"/><circle cx="18.2" cy="10" r="4"/><circle cx="15.8" cy="17.3" r="4"/><circle cx="8.2" cy="17.3" r="4"/><circle cx="5.8" cy="10" r="4"/></g><circle cx="12" cy="12" r="3.2" fill="#FFE800"/>'},
  mushroom: {c:P.scarlet, b:P.sun, d:'<path d="M2 12a10 9 0 0120 0z" fill="C"/><rect x="9.5" y="12" width="5" height="10" rx="2" fill="#F5EFDF" stroke="#1a1714" stroke-width="1"/><circle cx="8" cy="8" r="1.5" fill="#F5EFDF"/><circle cx="15" cy="6.5" r="1.3" fill="#F5EFDF"/>'},
  wave: {c:P.royal, b:P.turq, d:'<path d="M1 10c3-4 6-4 8 0s5 4 7 0 5-4 7 0v12H1z" fill="C"/>'},
  spiral: {c:P.purple, b:P.yellow, d:'<path d="M12 12c0-1.2 1.6-1.6 2.3-.6 1 1.4-.4 3.4-2.3 3.2-2.8-.2-3.8-3.6-2-5.6 2.6-2.8 7.2-1.4 7.8 2.2.7 4.2-3.4 7.4-7.6 6.4C5 16.6 3.4 11 6.4 7.4 9.6 3.6 15.8 3.8 19 7.6" stroke="C" stroke-width="2.4" fill="none" stroke-linecap="round"/>'},
  portal: {c:P.pink, b:P.sky, d:'<circle cx="12" cy="12" r="10.5" fill="C"/><circle cx="12" cy="12" r="7" fill="#F5EFDF"/><circle cx="12" cy="12" r="4" fill="C"/><circle cx="12" cy="12" r="1.5" fill="#F5EFDF"/>'},
  mirror: {c:P.royal, b:P.orchid, d:'<ellipse cx="12" cy="9" rx="7" ry="8" fill="C"/><ellipse cx="12" cy="9" rx="4.6" ry="5.6" fill="#F5EFDF"/><rect x="10.8" y="16.5" width="2.4" height="6.5" fill="C"/><path d="M9.5 7l2.5-2" stroke="C" stroke-width="1.4"/>'},
  mask: {c:P.orchid, b:P.yellow, d:'<path d="M2 6c4-2 16-2 20 0 0 8-4 14-10 14S2 14 2 6z" fill="C"/><path d="M6 10c1-1.4 3-1.4 4 0M14 10c1-1.4 3-1.4 4 0" stroke="#1a1714" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M9 15c2 1.5 4 1.5 6 0" stroke="#1a1714" stroke-width="1.6" fill="none" stroke-linecap="round"/>'},
  hand: {c:P.scarlet, b:P.sky, d:'<path d="M7 22v-8l-3-4c-.8-1.2 1-2.6 2-1.4L8 11V3.5a1.5 1.5 0 013 0V10V2.5a1.5 1.5 0 013 0V10V3.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v9c0 4-2 7-5 7z" fill="C"/>'},
  feather: {c:P.teal, b:P.yellow, d:'<path d="M20 2C10 3 5 10 5 18l-2 4 3-2c8 0 14-6 14-18z" fill="C"/><path d="M5 19L16 7" stroke="#1a1714" stroke-width="1.2"/>'},
  fish: {c:P.royal, b:P.sun, d:'<path d="M2 12c4-6 12-6 16 0-4 6-12 6-16 0z" fill="C"/><path d="M17 12l5-5v10z" fill="C"/><circle cx="7" cy="11" r="1.2" fill="#F5EFDF"/>'},
  butterfly: {c:P.pink, b:P.sky, d:'<path d="M12 12C9 4 2 3 2 8s5 5 10 4zM12 12c3-8 10-9 10-4s-5 5-10 4zM12 12c-3 2-7 4-6 8s5 0 6-8zM12 12c3 2 7 4 6 8s-5 0-6-8z" fill="C"/><rect x="11.2" y="6" width="1.6" height="13" rx=".8" fill="#1a1714"/>'},
  cat: {c:P.purple, b:P.sun, d:'<path d="M4 22V9L3 2l5 4h8l5-4-1 7v13z" fill="C"/><circle cx="9" cy="12" r="1.3" fill="#FFE800"/><circle cx="15" cy="12" r="1.3" fill="#FFE800"/><path d="M11 15h2l-1 1.2z" fill="#1a1714"/>'},
  skull: {c:P.paper, b:P.orchid, d:'<path d="M12 2a9 9 0 00-9 9c0 3 1.5 5 3.5 6v4h11v-4c2-1 3.5-3 3.5-6a9 9 0 00-9-9z" fill="C" stroke="#1a1714" stroke-width="1"/><circle cx="8.5" cy="11" r="2.3" fill="#1a1714"/><circle cx="15.5" cy="11" r="2.3" fill="#1a1714"/><path d="M10 21v-3M14 21v-3" stroke="#1a1714" stroke-width="1.2"/>'},
  candle: {c:P.paper, b:P.purple, d:'<rect x="8" y="10" width="8" height="13" fill="C" stroke="#1a1714" stroke-width="1"/><path d="M12 1c1.5 3 3 4 3 6a3 3 0 01-6 0c0-2 1.5-3 3-6z" fill="#FFBF00"/>'},
  bowl: {c:P.teal, b:P.sun, d:'<path d="M2 10h20a10 10 0 01-20 0z" fill="C"/><rect x="8" y="19" width="8" height="3" fill="C"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" stroke="C" stroke-width="1.6" fill="none" stroke-linecap="round"/>'},
  boat: {c:P.royal, b:P.turq, d:'<path d="M1 15h22l-4 6H5z" fill="C"/><path d="M12 3v11h7z" fill="C"/><rect x="11" y="2" width="1.6" height="13" fill="C"/>'},
  bridge: {c:P.burgundy, b:P.sky, d:'<path d="M1 10h22v3H1z" fill="C"/><path d="M2 22c0-6 4-10 10-10s10 4 10 10h-3c0-4-3-7-7-7s-7 3-7 7z" fill="C"/>'},
  ladder: {c:P.burgundy, b:P.yellow, d:'<path d="M6 1v22M18 1v22M6 5h12M6 10h12M6 15h12M6 20h12" stroke="C" stroke-width="2.4"/>'},
  crystal: {c:P.purple, b:P.turq, d:'<path d="M12 1l7 7-7 15-7-15z" fill="C"/><path d="M5 8h14M12 1v22M9 8l3 15 3-15" stroke="#F5EFDF" stroke-width="1" fill="none"/>'},
  shell: {c:P.pink, b:P.sun, d:'<path d="M12 21L2 11a10 8 0 0120 0z" fill="C"/><path d="M12 21L6 6M12 21V4M12 21l6-15" stroke="#1a1714" stroke-width="1.2"/>'},
  book: {c:P.royal, b:P.yellow, d:'<path d="M1 4c4-1 8-1 11 1v17c-3-2-7-2-11-1z" fill="C"/><path d="M23 4c-4-1-8-1-11 1v17c3-2 7-2 11-1z" fill="#62A8E5"/>'},
  arrow: {c:P.scarlet, b:P.yellow, d:'<path d="M2 12h16M13 6l7 6-7 6" stroke="C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'},
  bolt: {c:P.yellow, b:P.royal, d:'<path d="M14 1L4 14h7l-2 9 11-14h-7z" fill="C"/>'},
  rainbow: {c:P.scarlet, b:P.sky, d:'<path d="M1.5 20a10.5 10.5 0 0121 0" stroke="#F02832" stroke-width="2.8" fill="none"/><path d="M5 20a7 7 0 0114 0" stroke="#FFE800" stroke-width="2.8" fill="none"/><path d="M8.5 20a3.5 3.5 0 017 0" stroke="#3255A4" stroke-width="2.8" fill="none"/>'},
  wind: {c:P.royal, b:P.turq, d:'<path d="M2 8h13a3 3 0 10-3-3M2 13h18a3 3 0 11-3 3M2 18h9" stroke="C" stroke-width="2.2" fill="none" stroke-linecap="round"/>'},
  sound: {c:P.purple, b:P.yellow, d:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="C"/><path d="M15 8c2 2 2 6 0 8M18 5c4 4 4 10 0 14" stroke="C" stroke-width="2" fill="none" stroke-linecap="round"/>'},
  infinity: {c:P.pink, b:P.sky, d:'<path d="M12 12c-3-4-9-4-9 0s6 4 9 0 9-4 9 0-6 4-9 0z" stroke="C" stroke-width="2.8" fill="none"/>'},
  // category shapes, used when the words have no picture of their own
  place:  {c:P.royal,  b:P.sky,    d:'<path d="M12 2l10 19H2z" fill="C"/>'},
  character:{c:P.scarlet,b:P.pink, d:'<circle cx="12" cy="8" r="5.5" fill="C"/><path d="M4 23c0-5 3.5-8 8-8s8 3 8 8z" fill="C"/>'},
  object: {c:P.teal,   b:P.fgreen, d:'<rect x="5" y="5" width="14" height="14" fill="C" transform="rotate(45 12 12)"/>'},
  theme:  {c:P.orange, b:P.yellow, d:'<path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="C"/>'},
};
const WORDGLYPH = {};
// Words that get a pictogram on their own, everywhere they appear (concrete, story-ish nouns only).
[['tree','tree trees forest forests wood woods grove jungle'],
 ['leaf','leaf leaves garden gardens plant plants vine vines herb herbs'],
 ['flower','flower flowers blossom blossoms bloom rose roses lotus'],
 ['mushroom','mushroom mushrooms fungi'],
 ['door','door doors gate gates arch'],
 ['portal','portal portals doorway threshold'],
 ['mirror','mirror mirrors reflection reflections'],
 ['mask','mask masks costume'],
 ['hand','hand hands palm palms'],
 ['bird','bird birds wing wings crow crows raven owl dove eagle'],
 ['feather','feather feathers'],
 ['fish','fish'],
 ['butterfly','butterfly butterflies moth moths'],
 ['cat','cat cats jaguar tiger lion'],
 ['person','queen king woman man child mother father girl boy elder elders stranger priestess witch prince princess goddess god shaman healer ancestor ancestors ferryman characters'],
 ['crown','crown crowns throne'],
 ['drop','river rivers water waters rain lake tear tears stream'],
 ['wave','wave waves sea ocean tide'],
 ['spiral','spiral vortex whirlpool dance dancing'],
 ['boat','boat boats ferry canoe ship'],
 ['bridge','bridge bridges'],
 ['ladder','ladder stairs'],
 ['moon','moon moons night'],
 ['sun','sun dawn sunrise sunset'],
 ['star','star stars'],
 ['flame','fire flame flames fires campfire smoke'],
 ['seed','seed seeds egg eggs pearl'],
 ['crystal','crystal crystals gem gems jewel'],
 ['shell','shell shells'],
 ['skull','skull skulls'],
 ['candle','candle candles'],
 ['bowl','bowl cup chalice cauldron'],
 ['book','book books scroll'],
 ['arrow','arrow arrows'],
 ['bolt','lightning storm thunder'],
 ['rainbow','rainbow'],
 ['wind','wind breath air'],
 ['sound','sound sounds song songs voice voices music'],
 ['infinity','infinite infinity forever'],
 ['world','world worlds planet earth globe universe'],
 ['mountain','mountain mountains hill hills cave caves cliff landscape'],
 ['house','house temple castle tower village city town towns tent'],
 ['serpent','snake snakes serpent dragon'],
 ['trail','trail trails path paths road roads journey'],
 ['compass','compass map'],
 ['cloud','sky skies cloud clouds heaven'],
 ['key','key keys lock'],
 ['heart','heart'],
 ['eye','eye eyes vision dream dreams'],
 ['stone','stone stones rock rocks bone bones'],
 ['drum','drum drums bell bells'],
].forEach(([g, ws]) => ws.split(' ').forEach(w => WORDGLYPH[w] = g));

// When the words have no picture of their own, each category draws from its own family,
// so different topics get different pictograms (the same words always get the same one).
const FAMILY = {
  place: ['mountain', 'tree', 'wave', 'house', 'portal', 'bridge', 'cloud', 'place'],
  character: ['person', 'mask', 'cat', 'bird', 'fish', 'butterfly', 'character'],
  object: ['key', 'crystal', 'bowl', 'candle', 'book', 'shell', 'stone', 'object'],
  theme: ['star', 'spiral', 'heart', 'eye', 'sun', 'moon', 'wind', 'infinity', 'theme'],
};
function glyphFor(label, cat) {
  const ws = label.split(/\s+/).map(norm).reverse();
  for (const w of ws) if (WORDGLYPH[w]) return WORDGLYPH[w];
  const fam = FAMILY[cat] || FAMILY.theme;
  let h = 0; for (const ch of label.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return fam[h % fam.length];
}
// The glyph's own colour, unless it would vanish into the band behind it.
function glyphColor(g, band) {
  const c = (GLYPHS[g] || GLYPHS.theme).c;
  return band && c.toLowerCase() === band.toLowerCase() ? '#1a1714' : c;
}
function glyphSVG(g, color, cls = 'g') {
  const G = GLYPHS[g] || GLYPHS.theme;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${G.d.replace(/"C"/g, `"${color}"`)}</svg>`;
}
// canvas versions of glyphs, cached as images
const glyphImgs = {};
function glyphImg(g, color) {
  const key = g + color;
  if (!glyphImgs[key]) {
    const im = new Image();
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">${(GLYPHS[g]||GLYPHS.theme).d.replace(/"C"/g, `"${color}"`)}</svg>`);
    im.onload = () => window.__redrawSpiral && window.__redrawSpiral();
    glyphImgs[key] = im;
  }
  return glyphImgs[key];
}


// pictogram marks for words that have one of their own
function autoMarks(toks) { return toks.map(tk => { const g = WORDGLYPH[tk.n]; return g ? {g, band: GLYPHS[g].b} : null; }); }
