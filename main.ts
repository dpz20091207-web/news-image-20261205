// THE WORLD IN ONE DAY - Saturday 5 December 2026
// Hand-drawn 1024x1024 newspaper front page, deterministic, no network.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);
type C = [number, number, number];
const INK: C = [24, 28, 44], PAPER: C = [250, 246, 236], NAVY: C = [16, 32, 72];
const RED: C = [196, 38, 44], GOLD: C = [232, 164, 32], TEAL: C = [0, 128, 128];
const GREEN: C = [38, 140, 72], PURPLE: C = [104, 64, 160], SKY: C = [92, 164, 220];
const ORANGE: C = [232, 110, 36], GREY: C = [96, 100, 112], LIGHT: C = [238, 232, 216];
function set(x: number, y: number, c: C) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: C) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, c: C, t = 2) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: C) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++)
    if (i * i + j * j <= r * r) set(cx + i, cy + j, c);
}
function ring(cx: number, cy: number, r: number, c: C, t = 3) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.sqrt(i * i + j * j);
    if (d <= r && d >= r - t) set(cx + i, cy + j, c);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, c: C, t = 2) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) set(x + a, y + b, c);
  }
}
function tri(x: number, y: number, w: number, h: number, c: C) {
  for (let j = 0; j < h; j++) {
    const half = w / 2 * (j / h);
    rect(x + w / 2 - half, y + j, half * 2, 1, c);
  }
}
// 5x7 bitmap font, rows top to bottom, '#' = ink
const F: Record<string, string[]> = {
A:[".###.","#...#","#...#","#####","#...#","#...#","#...#"],
B:["####.","#...#","#...#","####.","#...#","#...#","####."],
C:[".####","#....","#....","#....","#....","#....",".####"],
D:["###..","#..#.","#...#","#...#","#...#","#..#.","###.."],
E:["#####","#....","#....","####.","#....","#....","#####"],
F:["#####","#....","#....","####.","#....","#....","#...."],
G:[".####","#....","#....","#.###","#...#","#...#",".###."],
H:["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
I:["#####","..#..","..#..","..#..","..#..","..#..","#####"],
J:["..###","...#.","...#.","...#.","...#.","#..#.",".##.."],
K:["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],
L:["#....","#....","#....","#....","#....","#....","#####"],
M:["#...#","##.##","#.#.#","#.#.#","#...#","#...#","#...#"],
N:["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
O:[".###.","#...#","#...#","#...#","#...#","#...#",".###."],
P:["####.","#...#","#...#","####.","#....","#....","#...."],
Q:[".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],
R:["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],
S:[".####","#....","#....",".###.","....#","....#","####."],
T:["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
U:["#...#","#...#","#...#","#...#","#...#","#...#",".###."],
V:["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],
W:["#...#","#...#","#...#","#.#.#","#.#.#","##.##","#...#"],
X:["#...#",".#.#.","..#..","..#..","..#..",".#.#.","#...#"],
Y:["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
Z:["#####","....#","...#.","..#..",".#...","#....","#####"],
"0":[".###.","#..##","#.#.#","##..#","#...#","#...#",".###."],
"1":["..#..",".##..","..#..","..#..","..#..","..#..","#####"],
"2":[".###.","#...#","....#","...#.","..#..",".#...","#####"],
"3":["#####","...#.","..#..","...#.","....#","#...#",".###."],
"4":["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
"5":["#####","#....","####.","....#","....#","#...#",".###."],
"6":[".###.","#....","#....","####.","#...#","#...#",".###."],
"7":["#####","....#","...#.","..#..","..#..","..#..","..#.."],
"8":[".###.","#...#","#...#",".###.","#...#","#...#",".###."],
"9":[".###.","#...#","#...#",".####","....#","....#",".###."],
".":[".....",".....",".....",".....",".....",".##..",".##.."],
",":[".....",".....",".....",".....",".##..",".##..",".#..."],
";":[".....",".##..",".##..",".....",".##..",".##..",".#..."],
":":[".....",".##..",".##..",".....",".##..",".##..","....."],
"'":["..#..","..#..",".#...",".....",".....",".....","....."],
"-":[".....",".....",".....","#####",".....",".....","....."],
"/":["....#","....#","...#.","..#..",".#...","#....","#...."],
"%":["##..#","##.#.","....#","...#.","..#..",".#.##","#..##"],
"+":[".....","..#..","..#..","#####","..#..","..#..","....."],
"(":["...#.","..#..",".#...",".#...",".#...","..#..","...#."],
")":[".#...","..#..","...#.","...#.","...#.","..#..",".#..."],
"!":["..#..","..#..","..#..","..#..","..#..",".....","..#.."],
"&":[".##..","#..#.","#.#..",".#...","#.#.#","#..#.",".##.#"],
"?":[".###.","#...#","....#","...#.","..#..",".....","..#.."],
" ":[".....",".....",".....",".....",".....",".....","....."],
};
function text(s: string, x: number, y: number, scale: number, c: C) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = F[ch] || F["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if (g[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
  return cx - x;
}
function textW(s: string, scale: number) { return s.length * 6 * scale - scale; }
function center(s: string, cx: number, y: number, scale: number, c: C) {
  text(s, cx - textW(s, scale) / 2, y, scale, c);
}
function wrap(s: string, x: number, y: number, maxW: number, scale: number, c: C, lh = 0) {
  const words = s.split(" "); let lineS = "", yy = y;
  const step = lh || 9 * scale;
  for (const w of words) {
    const t = lineS ? lineS + " " + w : w;
    if (textW(t, scale) > maxW && lineS) { text(lineS, x, yy, scale, c); yy += step; lineS = w; }
    else lineS = t;
  }
  if (lineS) { text(lineS, x, yy, scale, c); yy += step; }
  return yy;
}
// small pictograms, drawn with shapes only
function icon(kind: number, x: number, y: number, s: number, c: C) {
  const cx = x + s / 2, cy = y + s / 2;
  if (kind % 8 === 0) { ring(cx, cy, s / 2 - 2, c, 3); disc(cx, cy, 4, c); }
  else if (kind % 8 === 1) { tri(x + 3, y + 4, s - 6, s - 8, c); }
  else if (kind % 8 === 2) { for (let i = 0; i < 4; i++) rect(x + 4 + i * (s / 4), y + s - 6 - (i + 1) * (s / 6), s / 6, (i + 1) * (s / 6), c); }
  else if (kind % 8 === 3) { rect(cx - 3, y + 3, 6, s - 6, c); rect(x + 3, cy - 3, s - 6, 6, c); }
  else if (kind % 8 === 4) { disc(cx, cy, s / 3, c); ring(cx, cy, s / 2 - 2, c, 2); }
  else if (kind % 8 === 5) { line(x + 3, y + s - 5, cx, y + 5, c, 3); line(cx, y + 5, x + s - 3, y + s - 5, c, 3); line(x + 3, y + s - 5, x + s - 3, y + s - 5, c, 3); }
  else if (kind % 8 === 6) { rect(x + 5, y + 5, s - 10, s - 10, c); rect(x + 11, y + 11, s - 22, s - 22, PAPER); disc(cx, cy, 4, c); }
  else { for (let i = 0; i < 3; i++) { line(x + 3, y + 8 + i * (s / 3), cx, y + 3 + i * (s / 3), c, 3); line(cx, y + 3 + i * (s / 3), x + s - 3, y + 8 + i * (s / 3), c, 3); } }
}
rect(0, 0, W, H, PAPER);
// masthead
rect(0, 0, W, 118, NAVY);
rect(0, 118, W, 6, GOLD);
center("THE WORLD IN ONE DAY", 512, 8, 6, PAPER);
center("SATURDAY 5 DECEMBER 2026", 512, 56, 4, GOLD);
text("35 STORIES - SIX REGIONS - ONE DATE CHECK: 5 DEC 2026", 512 - textW("35 STORIES - SIX REGIONS - ONE DATE CHECK: 5 DEC 2026", 2) / 2, 100, 2, SKY);
// day in numbers
const nums: [string, string][] = [
  ["62", "DEAD IN PAPUA RIOTS"], ["5", "DEAD AT SAROV"],
  ["6%", "INDIA REPO RATE"], ["-6,000", "US JOBS IN NOV"],
  ["SEK 10BN", "SWEDEN TO UKRAINE"], ["4", "CHEETAH CUBS BORN"],
];
rect(16, 132, 992, 58, LIGHT); frame(16, 132, 992, 58, INK, 2);
nums.forEach((n, i) => {
  const x = 28 + i * 165;
  text(n[0], x, 140, 3, RED);
  wrap(n[1], x, 166, 155, 1, INK, 10);
  if (i) rect(x - 10, 140, 2, 42, GREY);
});
// hero panels
function hero(x: number, w: number, tag: string, head: string, body: string, c: C, draw: () => void) {
  frame(x, 198, w, 252, INK, 3);
  rect(x, 198, w, 26, c);
  text(tag, x + 10, 204, 2, PAPER);
  draw();
  wrap(head, x + 12, 332, w - 24, 3, INK, 27);
  wrap(body, x + 12, 390, w - 24, 2, GREY, 18);
}
hero(16, 330, "AFRICA - PEACE CRACKS", "CONGO-RWANDA FIGHTING RESUMES", "Hours after Washington peace deal, clashes restart.", RED, () => {
  rect(28, 232, 306, 92, [214, 232, 200]);
  disc(120, 278, 34, GREEN); disc(238, 278, 34, GOLD);
  line(154, 278, 204, 278, RED, 5);
  tri(166, 244, 28, 30, RED); text("VS", 172, 292, 2, INK);
  text("KINSHASA", 76, 308, 1, INK); text("KIGALI", 216, 308, 1, INK);
});
hero(354, 330, "RUSSIA - NUCLEAR CENTRE", "BLAST AT SAROV KILLS FIVE", "Munitions blast; officials say no radiation risk.", ORANGE, () => {
  rect(366, 232, 306, 92, [40, 44, 66]);
  disc(519, 282, 30, ORANGE); disc(519, 282, 18, GOLD); disc(519, 282, 8, PAPER);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    line(519, 282, 519 + Math.cos(a) * 52, 282 + Math.sin(a) * 40, GOLD, 3);
  }
  rect(430, 306, 178, 10, GREY); text("SAROV", 492, 308, 1, PAPER);
});
hero(692, 316, "MARKETS - AI JITTERS", "NVIDIA SLIDES, MARKETS FALL", "AI fears hit chips; Trump backs Huang after grilling.", PURPLE, () => {
  rect(704, 232, 292, 92, [232, 228, 246]);
  const pts: [number, number][] = [[720, 252], [780, 244], [830, 266], [880, 258], [930, 292], [980, 306]];
  for (let i = 1; i < pts.length; i++) line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], RED, 4);
  pts.forEach(p => disc(p[0], p[1], 5, NAVY));
  text("AI STOCKS", 724, 308, 1, INK); text("DOWN", 930, 308, 1, RED);
});
// pictured stories grid: 18 stories, 6 columns x 3 rows
const stories: [string, string, C][] = [
  ["LEBANON", "Aoun: Israel talks irreversible", TEAL],
  ["IRAN", "IRGC fires ballistic missiles in drill", RED],
  ["POLAND", "Crypto law veto stands", PURPLE],
  ["GERMANY", "New military service law passed", NAVY],
  ["S KOREA", "US clears nuclear submarines", SKY],
  ["SWEDEN", "Aid cut to 5 nations for Ukraine", GOLD],
  ["INDIA", "Central bank hikes rate to 6%", ORANGE],
  ["PAPUA", "Riots kill at least 62", RED],
  ["HONG KONG", "Abby Choi killers convicted", PURPLE],
  ["JAPAN", "Court backs overseas gay marriage", TEAL],
  ["N KOREA", "Kim home after China visit", NAVY],
  ["CHINA", "US researcher Min Zin jailed", RED],
  ["USA", "Bolton jailed 6 months", NAVY],
  ["USA", "Billie Holiday pardoned posthumously", GOLD],
  ["CUBA", "Leaflet plane condemned over Havana", GREEN],
  ["UKRAINE", "Macron insists allies united", SKY],
  ["SYRIA", "Ex-spy chief builds rival force", ORANGE],
  ["VATICAN", "Report: nuns and friars abused", PURPLE],
];
stories.forEach((s, i) => {
  const col = i % 6, row = (i / 6) | 0;
  const x = 16 + col * 166, y = 458 + row * 108;
  frame(x, y, 158, 100, GREY, 1);
  rect(x, y, 158, 18, s[2]);
  text(s[0], x + 6, y + 4, 1, PAPER);
  icon(i, x + 8, y + 24, 34, s[2]);
  wrap(s[1], x + 48, y + 26, 104, 1, INK, 11);
});
// world map strip with story pins
rect(16, 788, 640, 118, [206, 228, 240]); frame(16, 788, 640, 118, INK, 2);
text("WHERE IT HAPPENED - 5 DECEMBER 2026", 28, 796, 2, NAVY);
// dotted continents (rough blobs)
const blobs: [number, number, number, number][] = [
  [70, 850, 90, 34], [140, 884, 44, 26], [300, 842, 60, 30], [330, 880, 52, 34],
  [430, 846, 120, 36], [520, 888, 56, 24], [590, 892, 40, 18],
];
for (const b of blobs)
  for (let yy = b[1] - b[3] / 2; yy < b[1] + b[3] / 2; yy += 7)
    for (let xx = b[0] - b[2] / 2; xx < b[0] + b[2] / 2; xx += 7) {
      const dx = (xx - b[0]) / (b[2] / 2), dy = (yy - b[1]) / (b[3] / 2);
      if (dx * dx + dy * dy < 1) disc(xx, yy, 2, GREEN);
    }
const pins: [number, number][] = [[110, 848], [330, 878], [318, 838], [470, 850], [545, 862], [150, 892], [605, 895]];
pins.forEach(p => { disc(p[0], p[1], 6, RED); disc(p[0], p[1], 2, PAPER); });
// also-on list: 14 more stories
rect(664, 788, 344, 118, LIGHT); frame(664, 788, 344, 118, INK, 2);
text("ALSO ON 5 DEC", 676, 796, 2, RED);
const also = [
  "US flu surging", "Texas deputies shot",
  "Kennedy Center to close", "Gaza camps flooded",
  "Wong appeals 10 years", "Hasina return by 31 Dec",
  "Syria rejects old debts", "NATO hybrid warning",
  "Europe defence by 2027", "Botswana diamond tours",
  "Billionaires record high", "Yuan 4-year high",
  "Pakistan miners shot", "Chess: Gukesh draws",
];
also.forEach((s, i) => {
  const col = i % 2, row = (i / 2) | 0;
  text("-", 676 + col * 172, 820 + row * 12, 1, RED);
  wrap(s, 686 + col * 172, 820 + row * 12, 158, 1, INK, 11);
});
// footer
rect(0, 914, W, 110, NAVY);
center("ONE DAY, WHOLE PLANET: WAR, MARKETS, SPORT, SCIENCE", 512, 930, 2, PAPER);
center("ALL STORIES REPORTED 5 DECEMBER 2026 - NOT BEFORE, NOT AFTER", 512, 962, 2, GOLD);
center("THE WORLD IN ONE DAY - SATURDAY 5 DECEMBER 2026", 512, 990, 2, SKY);
// PNG encoder (hand-written, zlib deflate for IDAT)
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", png);
console.log("entry.png", png.length, "bytes");
