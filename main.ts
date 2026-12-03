// news-image-20261203 — "The World in One Day"
// A Node 22 program (standard library only) that draws one image summing up
// Thursday 3 December 2026 world news and writes it to /output/entry.png.
// No network at runtime, no clock, no randomness: two runs write identical bytes.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
function hex(h: string): RGB {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
const PAPER = hex('#F6F1E3');
const INK = hex('#191512');
const NAVY = hex('#10233F');
const OCEAN = hex('#21486E');
const LAND = hex('#E9DFC6');
const RED = hex('#B3261E');
const GOLD = hex('#C9A227');
const BLUE = hex('#1D4E89');
const CARD = hex('#FFFFFF');
const BORDER = hex('#D9D2BE');
const GREY = hex('#6B6455');
const SOFT = hex('#EFE8D3');
const WHITE = hex('#FFFFFF');

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      i += 3;
    }
  }
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = -ry; y <= ry; y++) {
    const span = Math.floor((rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))) || 0);
    for (let x = -span; x <= span; x++) setPx(cx + x, cy + y, c);
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  fillEllipse(cx, cy, r, r, c);
}
function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPx(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
  }
}

// ---------------------------------------------------------------- font
// A 5x7 bitmap font, drawn by hand for this image. '#' is ink, '.' is blank.
const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['###..', '#..#.', '#...#', '#...#', '#...#', '#..#.', '###..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  a: ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####'],
  b: ['#....', '#....', '##.#.', '#..##', '#...#', '#...#', '####.'],
  c: ['.....', '.....', '.###.', '#....', '#....', '#...#', '.###.'],
  d: ['....#', '....#', '.##.#', '#..##', '#...#', '#...#', '.####'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
  f: ['..##.', '.#..#', '.#...', '####.', '.#...', '.#...', '.#...'],
  g: ['.....', '.####', '#...#', '#...#', '.####', '....#', '.###.'],
  h: ['#....', '#....', '##.#.', '#..##', '#...#', '#...#', '#...#'],
  i: ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.'],
  j: ['...#.', '.....', '..##.', '...#.', '...#.', '...#.', '.##..'],
  k: ['#....', '#....', '#..#.', '#.#..', '##...', '#.#..', '#..#.'],
  l: ['.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#'],
  n: ['.....', '.....', '##.#.', '#..##', '#...#', '#...#', '#...#'],
  o: ['.....', '.....', '.###.', '#...#', '#...#', '#...#', '.###.'],
  p: ['.....', '.....', '##.#.', '#..##', '#...#', '####.', '#....'],
  q: ['.....', '.....', '.##.#', '#..##', '#...#', '.####', '....#'],
  r: ['.....', '.....', '##.#.', '#..##', '#....', '#....', '#....'],
  s: ['.....', '.....', '.####', '#....', '.###.', '....#', '####.'],
  t: ['.#...', '.#...', '###..', '.#...', '.#...', '.#...', '..##.'],
  u: ['.....', '.....', '#...#', '#...#', '#...#', '#..##', '.##.#'],
  v: ['.....', '.....', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  w: ['.....', '.....', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  x: ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  y: ['.....', '.....', '#...#', '#...#', '.####', '....#', '.###.'],
  z: ['.....', '.....', '#####', '...#.', '..#..', '.#...', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.####', '.....', '.....', '.....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.....', '.....', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  'x': ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '[': ['.###.', '.#...', '.#...', '.#...', '.#...', '.#...', '.###.'],
  ']': ['.###.', '...#.', '...#.', '...#.', '...#.', '...#.', '.###.'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '~': ['.....', '.....', '.#..#', '##.##', '.....', '.....', '.....'],
  '*': ['.....', '.#.#.', '..#..', '#####', '..#..', '.#.#.', '.....'],
  '>': ['#....', '.#...', '..#..', '...#.', '..#..', '.#...', '#....'],
  '<': ['....#', '...#.', '..#..', '.#...', '..#..', '...#.', '....#'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.###.'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
};

// A bullet drawn as a small square; the 'o' glyph is not used for it.
function drawChar(x: number, y: number, ch: string, s: number, c: RGB, bold: boolean): void {
  const g = GLYPHS[ch] ?? GLYPHS['?']!;
  for (let r = 0; r < 7; r++) {
    const row = g[r]!;
    for (let col = 0; col < 5; col++) {
      if (row[col] === '#') {
        fillRect(x + col * s, y + r * s, s, s, c);
        if (bold) fillRect(x + col * s + 1, y + r * s, s, s, c);
      }
    }
  }
}
function charAdvance(s: number): number {
  return 6 * s;
}
function textWidth(t: string, s: number): number {
  if (t.length === 0) return 0;
  return t.length * charAdvance(s) - s;
}
function drawText(x: number, y: number, t: string, s: number, c: RGB, bold = false): void {
  for (let i = 0; i < t.length; i++) drawChar(x + i * charAdvance(s), y, t[i]!, s, c, bold);
}
function drawTextCentered(cx: number, y: number, t: string, s: number, c: RGB, bold = false): void {
  drawText(cx - Math.floor(textWidth(t, s) / 2), y, t, s, c, bold);
}
// Word-wrap to a pixel width; words longer than the width are hard-split.
function wrap(t: string, maxW: number, s: number): string[] {
  const lines: string[] = [];
  const words = t.split(' ');
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, s) <= maxW) {
      cur = trial;
      continue;
    }
    if (cur !== '') lines.push(cur);
    if (textWidth(w, s) <= maxW) {
      cur = w;
    } else {
      // hard-split one overlong word
      let part = '';
      for (const ch of w) {
        if (textWidth(part + ch, s) <= maxW) part += ch;
        else {
          lines.push(part);
          part = ch;
        }
      }
      cur = part;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines.length === 0 ? [''] : lines;
}
function drawPara(x: number, y: number, t: string, s: number, c: RGB, maxW: number, lh: number, bold = false): number {
  const lines = wrap(t, maxW, s);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lh, lines[i]!, s, c, bold);
  return lines.length;
}

// ---------------------------------------------------------------- content
// Every story below was checked against a real report published 2-3 Dec 2026
// (BBC, Reuters, AP, NYT, NASA, OHCHR, FIDE, national outlets). Dates are the
// UTC report time; items from 1 Dec are kept out of the main count and are
// named in the "Still leading" strip with their true date.

type Story = { t: string; d: string };
type Region = { name: string; stories: Story[] };

const LEADS: { kicker: string; head: string; body: string; icon: string }[] = [
  {
    kicker: 'LEAD - UKRAINE',
    head: 'DRONE STORM\nHITS KYIV',
    body: 'At least 24 killed across Ukraine. German embassy and opera house damaged.',
    icon: 'burst',
  },
  {
    kicker: 'LEAD - SPACE',
    head: 'CLIPPER SWINGS\nPAST EARTH',
    body: 'Europa Clipper flies by at 20:14 UTC, 3,200 km up, bound for Jupiter.',
    icon: 'orbit',
  },
  {
    kicker: 'LEAD - KOREA',
    head: 'KIM HEADS HOME\nAFTER BEIJING',
    body: 'First state visit to China in 44 years ends; train leaves Tianjin for home.',
    icon: 'train',
  },
];

const LEADS2: { kicker: string; head: string; body: string }[] = [
  {
    kicker: 'AFRICA - MIGRATION',
    head: '224 DEAD OFF MAURITANIA',
    body: 'Migrant boat from Senegal capsizes off Nouadhibou; 395 aboard, 171 survived.',
  },
  {
    kicker: 'USA - DEFENCE',
    head: '$1.5 TRILLION DEMAND',
    body: "Trump tells Congress the defence budget 'cannot be cut', citing China.",
  },
  {
    kicker: 'USA - SPACE',
    head: 'CHINA SPACE WEAPON',
    body: 'Pentagon confirms Beijing tested an orbiting kinetic weapon in late October.',
  },
];

const REGIONS: Region[] = [
  {
    name: 'UKRAINE & E. EUROPE',
    stories: [
      { t: 'KHARKIV BUS HIT', d: '6 killed in morning strike on terminal' },
      { t: 'UK SUMMONS ENVOY', d: "Shrapnel hits envoy's Kyiv home" },
      { t: 'RUSSIA SUMMONS PAIR', d: 'Albanian, Libyan envoys summoned' },
      { t: 'NATO MEETS', d: 'Rubio: war risks spreading further' },
    ],
  },
  {
    name: 'MIDDLE EAST',
    stories: [
      { t: '6 OUTPOSTS RAZED', d: 'Israel razes sites; 13 held' },
      { t: 'HASSAN EXTRADITED', d: 'Assad aide flown to Paris over sarin' },
      { t: 'HEZBOLLAH PROTESTS', d: '2nd night of protests in Beirut' },
      { t: 'SYRIA AID CLEARED', d: 'Trump: Syria can get US military aid' },
    ],
  },
  {
    name: 'EAST ASIA',
    stories: [
      { t: 'NVIDIA CHIPS LEAK', d: '400 top Nvidia servers in China' },
      { t: 'CHINA CAR BAN BILL', d: 'US House votes on ban to 2042' },
      { t: 'UK SUMMONS CHINA', d: 'Envoy called over stun-baton incident' },
      { t: "ASML CURBS 'UNWISE'", d: 'Dutch PM hits back at US export plan' },
    ],
  },
  {
    name: 'SOUTH ASIA',
    stories: [
      { t: 'SHEHBAZ MEETS PUTIN', d: 'Pakistan PM holds talks in Moscow' },
      { t: 'QUAKE HITS PAKISTAN', d: 'Tremors jolt Swat, Shangla, Lower Dir' },
      { t: 'AAP MLAS QUIT', d: 'Two more quit, join BJP in Punjab' },
      { t: 'RTI ACTIVIST SHOT', d: "BJP MLA's son accused at wedding" },
    ],
  },
  {
    name: 'WESTERN EUROPE',
    stories: [
      { t: 'GERMANY SPACE PLAN', d: 'Berlin plans 6.7bn euro space defence' },
      { t: 'NOBEL CHIEF OUSTED', d: 'Nobel chair denied 2nd term' },
      { t: 'SMART GLASSES BAN', d: 'Banned in UK from 7 Dec' },
      { t: 'FRANCE POVERTY HIGH', d: 'Poverty at 20-year high' },
    ],
  },
  {
    name: 'NORTH AMERICA',
    stories: [
      { t: 'EPSTEIN BILL PASSES', d: 'Senate sends files bill to Trump' },
      { t: 'EPSTEIN $35M DEAL', d: "Judge OKs $35m payout to accusers" },
      { t: 'AR-15 CASE HEARD', d: 'Court weighs bans, sceptical' },
      { t: 'CALIFORNIA STORM', d: 'Heavy rain, flood risk threaten south' },
    ],
  },
  {
    name: 'AFRICA',
    stories: [
      { t: 'SENEGAL V TIKTOK', d: 'Wants migrant-boat posts removed' },
      { t: 'UAE QUITS QUAD', d: 'Abu Dhabi quits Sudan peace group' },
      { t: 'CANARY RECORD', d: '8,200+ arrived in 12 days in Nov' },
      { t: '2ND BOAT FEARED', d: '143 feared dead off Mauritania' },
    ],
  },
  {
    name: 'UN & LATIN AMERICA',
    stories: [
      { t: 'UN SG RACE STUCK', d: 'Nusseibeh gains as rivals stall' },
      { t: 'ECUADOR QUITS RACE', d: 'Espinosa pulls out of UN chief contest' },
      { t: 'UNIFIL ENDS', d: '50-year force ends with no plan' },
      { t: 'DISABILITY DAY', d: 'Day of Persons with Disabilities' },
    ],
  },
  {
    name: 'SPACE & SCIENCE',
    stories: [
      { t: 'SPACEX BOOSTER NEXT', d: '15th booster flight targeted for 4 Dec' },
      { t: 'OPENAI PASSES TEST', d: "Models solve UK's hardest test" },
      { t: 'ANCIENT MOUNTAINS', d: 'Bigger than any range today' },
      { t: 'HERITAGE LIST GROWS', d: 'Christmas Eve traditions added' },
    ],
  },
  {
    name: 'SPORT & CULTURE',
    stories: [
      { t: 'CHESS: GAME 7 DRAW', d: 'Leads 4.5-2.5; Game 8 today' },
      { t: 'SA BEAT BANGLADESH', d: 'Proteas win 1st ODI by six wickets' },
      { t: 'VATICAN WARNS', d: "Christians in Holy Land 'in danger'" },
      { t: 'GEMINIDS COMING', d: 'Peak 13-14 Dec; supermoon 23rd' },
    ],
  },
];

const STILL_LEADING =
  'BUFFETT DIES AT 96 (TRIBUTES CONTINUE)  -  UN: WAR CRIMES IN LEBANON  -  INDIA PASSES DELIMITATION BILL  -  ESTONIA SHUTS RUSSIA BORDER';

const TIMELINE: { at: number; label: string; above: boolean }[] = [
  { at: 0.45, label: '00:27 KYIV TOLL REPORTED', above: true },
  { at: 6, label: 'THU AM KIM DUE HOME', above: false },
  { at: 14, label: '14:00 HASSAN FLIGHT LEAVES BEIRUT', above: true },
  { at: 19.57, label: '19:34 TRUMP $1.5T POST', above: false },
  { at: 20.23, label: '20:14 CLIPPER FLYBY', above: true },
];

const STORY_COUNT = LEADS.length + LEADS2.length + REGIONS.reduce((n, r) => n + r.stories.length, 0);

// ---------------------------------------------------------------- png
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, 'ascii'), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(buf.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- layout
const M = 12; // outer margin
const COL_W = 496;
const GAP = 8;

function drawIcon(kind: string, x: number, y: number, c: RGB): void {
  if (kind === 'burst') {
    for (let a = 0; a < 8; a++) {
      const rad = (a * Math.PI) / 4;
      drawLine(
        x + 22 + Math.round(8 * Math.cos(rad)),
        y + 18 + Math.round(8 * Math.sin(rad)),
        x + 22 + Math.round(20 * Math.cos(rad)),
        y + 18 + Math.round(20 * Math.sin(rad)),
        c,
      );
    }
    fillCircle(x + 22, y + 18, 6, c);
  } else if (kind === 'orbit') {
    for (let a = 0; a < 360; a += 6) {
      const rad = (a * Math.PI) / 180;
      setPx(x + 22 + Math.round(20 * Math.cos(rad)), y + 18 + Math.round(9 * Math.sin(rad)), c);
    }
    fillCircle(x + 40, y + 12, 4, c);
    fillCircle(x + 6, y + 26, 2, GOLD);
    fillCircle(x + 30, y + 30, 2, GOLD);
  } else if (kind === 'train') {
    fillRect(x + 2, y + 8, 40, 16, c);
    fillRect(x + 6, y + 12, 7, 6, PAPER);
    fillRect(x + 17, y + 12, 7, 6, PAPER);
    fillRect(x + 28, y + 12, 7, 6, PAPER);
    fillCircle(x + 12, y + 27, 3, c);
    fillCircle(x + 32, y + 27, 3, c);
    drawLine(x, y + 31, x + 44, y + 31, c);
  }
}

function drawMap(x0: number, y0: number): void {
  fillRect(x0, y0, 276, 72, OCEAN);
  // continents as overlapping ellipses (stylised equirectangular map)
  const cx = (dx: number, dy: number, rx: number, ry: number) => fillEllipse(x0 + dx, y0 + dy, rx, ry, LAND);
  cx(52, 22, 34, 16); // N America
  cx(78, 52, 14, 20); // S America
  cx(150, 18, 16, 10); // Europe
  cx(158, 46, 18, 24); // Africa
  cx(205, 20, 55, 16); // Asia
  cx(235, 48, 12, 6); // SE Asia
  cx(240, 58, 16, 8); // Australia
  const dots: [number, number, string][] = [
    [45, 20, '6'],
    [82, 50, '8'],
    [148, 16, '5'],
    [165, 14, '1'],
    [172, 30, '2'],
    [158, 48, '7'],
    [200, 32, '4'],
    [215, 22, '3'],
  ];
  for (const [dx, dy, n] of dots) {
    fillCircle(x0 + dx, y0 + dy, 6, RED);
    drawText(x0 + dx - 2, y0 + dy - 3, n, 1, WHITE, true);
  }
}

function drawHeader(): void {
  fillRect(0, 0, W, 78, NAVY);
  fillRect(0, 78, W, 3, GOLD);
  drawText(M, 10, 'THE WORLD IN ONE DAY', 5, WHITE, true);
  drawText(M, 50, 'THURSDAY 3 DECEMBER 2026', 2, GOLD, true);
  drawText(M, 68, `${STORY_COUNT} STORIES - 10 REGIONS - ALL TIMES UTC`, 1, WHITE);
  drawMap(736, 6);
}

function drawLeadCard(x: number, y: number, w: number, h: number, l: (typeof LEADS)[number]): void {
  fillRect(x, y, w, h, CARD);
  fillRect(x, y, w, 6, RED);
  drawLine(x, y + h - 1, x + w, y + h - 1, BORDER);
  drawLine(x, y, x, y + h, BORDER);
  drawLine(x + w - 1, y, x + w - 1, y + h, BORDER);
  drawText(x + 12, y + 14, l.kicker, 1, RED, true);
  const headLines = l.head.split('\n');
  for (let i = 0; i < headLines.length; i++) drawText(x + 12, y + 30 + i * 22, headLines[i]!, 3, INK, true);
  drawPara(x + 12, y + 30 + headLines.length * 22 + 6, l.body, 2, INK, w - 24 - 56, 15);
  drawIcon(l.icon, x + w - 56, y + 30, BLUE);
}

function drawLeadCard2(x: number, y: number, w: number, h: number, l: (typeof LEADS2)[number]): void {
  fillRect(x, y, w, h, CARD);
  fillRect(x, y, w, 4, BLUE);
  drawLine(x, y + h - 1, x + w, y + h - 1, BORDER);
  drawLine(x, y, x, y + h, BORDER);
  drawLine(x + w - 1, y, x + w - 1, y + h, BORDER);
  drawText(x + 12, y + 11, l.kicker, 1, BLUE, true);
  drawText(x + 12, y + 26, l.head, 2, INK, true);
  drawPara(x + 12, y + 46, l.body, 2, GREY, w - 24, 14);
}

function drawTimeline(y: number): void {
  const x0 = M;
  const x1 = W - M;
  const lineY = y + 22;
  drawLine(x0, lineY, x1, lineY, INK);
  for (let h = 0; h <= 24; h += 6) {
    const tx = x0 + Math.round(((x1 - x0) * h) / 24);
    drawLine(tx, lineY - 3, tx, lineY + 3, INK);
    const lab = h === 24 ? '24:00' : `${String(h).padStart(2, '0')}:00`;
    const lx = h === 24 ? x1 - textWidth(lab, 1) : tx - 6;
    drawText(lx, lineY + 6, lab, 1, GREY);
  }
  for (const m of TIMELINE) {
    const mx = x0 + Math.round(((x1 - x0) * m.at) / 24);
    fillCircle(mx, lineY, 4, RED);
    const lw = textWidth(m.label, 1);
    const lx = Math.max(M, Math.min(W - M - lw, mx - Math.floor(lw / 2)));
    drawText(lx, m.above ? y + 2 : y + 12, m.label, 1, INK, true);
  }
}

function drawRegion(x: number, y: number, idx: number, r: Region): void {
  fillRect(x, y, COL_W, 110, CARD);
  drawLine(x, y + 109, x + COL_W, y + 109, BORDER);
  drawLine(x, y, x, y + 110, BORDER);
  drawLine(x + COL_W - 1, y, x + COL_W - 1, y + 110, BORDER);
  fillRect(x, y, COL_W, 18, NAVY);
  fillCircle(x + 12, y + 9, 7, GOLD);
  drawText(x + 10, y + 6, String(idx + 1), 1, NAVY, true);
  drawText(x + 26, y + 4, r.name, 2, WHITE, true);
  drawText(x + COL_W - 30, y + 4, `${r.stories.length}`, 2, GOLD, true);
  for (let i = 0; i < r.stories.length; i++) {
    const s = r.stories[i]!;
    const cx = x + 8 + (i % 2) * 244;
    const cy = y + 21 + Math.floor(i / 2) * 43;
    const titleLines = wrap(s.t, 236, 2);
    for (let k = 0; k < titleLines.length; k++) drawText(cx, cy + k * 14, titleLines[k]!, 2, INK, true);
    const detailLines = wrap(s.d, 236, 2);
    const maxDetail = 3 - titleLines.length;
    for (let j = 0; j < Math.min(detailLines.length, maxDetail); j++) {
      drawText(cx, cy + titleLines.length * 14 + j * 14, detailLines[j]!, 2, GREY);
    }
  }
}

function drawStrip(y: number): void {
  fillRect(M, y, W - 2 * M, 40, SOFT);
  drawLine(M, y, W - M, y, GOLD);
  drawLine(M, y + 39, W - M, y + 39, GOLD);
  drawText(M + 8, y + 3, 'STILL LEADING - FROM 1 DEC:', 1, RED, true);
  drawPara(M + 8, y + 12, STILL_LEADING, 2, INK, W - 2 * M - 16, 13);
}

function drawFooter(y: number): void {
  drawText(
    M,
    y,
    'DATE CHECK: EVERY STORY DATED BY ITS UTC REPORT TIME - 1 DEC ITEMS MARKED ABOVE.',
    2,
    INK,
    true,
  );
  drawText(
    M,
    y + 14,
    `${STORY_COUNT} STORIES - 10 REGIONS - SOURCES: BBC, REUTERS, AP, NYT, NASA, OHCHR, FIDE`,
    2,
    GREY,
  );
}

// Build-time invariant: every region title must fit one line (<=19 chars at
// scale 2 in a 236px cell) and every detail must wrap to at most two lines,
// so nothing is ever silently truncated at draw time.
for (const r of REGIONS) {
  for (const s of r.stories) {
    if (wrap(s.t, 236, 2).length > 1) throw new Error(`title wraps: ${s.t}`);
    if (wrap(s.d, 236, 2).length > 2) throw new Error(`detail wraps to 3 lines: ${s.d}`);
  }
}

// ---------------------------------------------------------------- main
fillRect(0, 0, W, H, PAPER);
drawHeader();

let y = 84;
for (let i = 0; i < 3; i++) drawLeadCard(M + i * (328 + GAP), y, 328, 152, LEADS[i]!);
y = 242;
for (let i = 0; i < 3; i++) drawLeadCard2(M + i * (328 + GAP), y, 328, 96, LEADS2[i]!);
y = 342;
drawTimeline(y);
y = 384;
for (let i = 0; i < REGIONS.length; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  drawRegion(M + col * (COL_W + GAP), y + row * 113, i, REGIONS[i]!);
}
y = 952;
drawStrip(y);
y = 994;
drawFooter(y);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
const again = encodePNG();
if (!png.equals(again)) {
  console.error('NON-DETERMINISTIC: two encodes differ');
  process.exit(1);
}
console.error(`entry.png: ${png.length} bytes, ${W}x${H}, ${STORY_COUNT} stories, deterministic OK`);
if (png.length > 1048576) {
  console.error('picture cap: entry.png exceeds 1 MiB');
  process.exit(1);
}
