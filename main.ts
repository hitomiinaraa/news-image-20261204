import { mkdirSync, writeFileSync } from "node:fs";
// A calm masthead lets the eye settle before the smaller blocks begin.
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
const NAVY = rgb("#102A4C");
const NAVY2 = rgb("#1B3A66");
const GOLD = rgb("#C9A227");
const PAPER = rgb("#F7F2E3");
const WHITE = rgb("#FFFFFF");
const INK = rgb("#14181F");
const RED = rgb("#B42318");
const ORANGE = rgb("#E86A17");
const TEAL = rgb("#0E7C7B");
const BLUE = rgb("#2456A6");
const GREEN = rgb("#2E7D32");
const SKY = rgb("#DCE9F7");
const CREAM = rgb("#FFF8E6");

function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPx(i, j, c);
}
function strokeRect(x, y, w, h, t, c) {
  fillRect(x, y, w, t, c); fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
}
function fillCircle(cx, cy, r, c) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(x, y, c);
}
function ringCircle(cx, cy, r, t, c) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (d <= r && d >= r - t) setPx(x, y, c);
    }
}
function thickLine(x0, y0, x1, y1, t, c) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (x1 - x0) * s / steps);
    const y = Math.round(y0 + (y1 - y0) * s / steps);
    fillCircle(x, y, Math.floor(t / 2), c);
  }
}
function fillPoly(pts, c) {
  let minY = H, maxY = 0;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(Math.round(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])));
      }
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = xs[k]; x <= xs[k + 1]; x++) setPx(x, y, c);
  }
}

const FONT = {
  "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  "C": [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  "D": ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  "G": [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  "I": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "J": ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  "K": ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  "Q": [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  "V": ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  "W": ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  "X": ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  "Y": ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  "Z": ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ":": [".....", "..#..", "..#..", ".....", "..#..", "..#..", "....."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."]
};
function textW(s, scale) { return s.length * 6 * scale - scale; }
function drawText(x, y, s, scale, c) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] || FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "#") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function centerText(cx, y, s, scale, c) {
  drawText(Math.round(cx - textW(s, scale) / 2), y, s, scale, c);
}

function globe(cx, cy, r, c) {
  ringCircle(cx, cy, r, 4, c);
  thickLine(cx - r, cy, cx + r, cy, 3, c);
  thickLine(cx, cy - r, cx, cy + r, 3, c);
  ringCircle(cx, cy, Math.floor(r * 0.62), 3, c);
  fillCircle(cx + Math.floor(r * 0.45), cy - Math.floor(r * 0.4), 5, GOLD);
  fillCircle(cx - Math.floor(r * 0.5), cy + Math.floor(r * 0.3), 5, GOLD);
}
function shieldIcon(cx, cy) {
  fillPoly([[cx - 34, cy - 42], [cx + 34, cy - 42], [cx + 34, cy + 6], [cx, cy + 46], [cx - 34, cy + 6]], NAVY2);
  fillPoly([[cx - 26, cy - 34], [cx + 26, cy - 34], [cx + 26, cy + 2], [cx, cy + 36], [cx - 26, cy + 2]], SKY);
  fillCircle(cx, cy + 10, 13, ORANGE);
  fillPoly([[cx - 10, cy + 8], [cx, cy - 22], [cx + 10, cy + 8]], ORANGE);
  fillCircle(cx, cy + 12, 6, GOLD);
}
function columnsIcon(cx, cy) {
  fillPoly([[cx - 42, cy - 22], [cx, cy - 44], [cx + 42, cy - 22]], NAVY2);
  fillRect(cx - 44, cy - 20, 88, 7, NAVY2);
  for (let i = 0; i < 4; i++) fillRect(cx - 36 + i * 20, cy - 10, 9, 38, TEAL);
  fillRect(cx - 44, cy + 30, 88, 8, NAVY2);
  fillRect(cx - 50, cy + 40, 100, 6, GOLD);
}
function heartIcon(cx, cy) {
  fillCircle(cx - 15, cy - 12, 15, RED);
  fillCircle(cx + 15, cy - 12, 15, RED);
  fillPoly([[cx - 29, cy - 6], [cx + 29, cy - 6], [cx, cy + 34]], RED);
  thickLine(cx + 38, cy + 34, cx + 38, cy - 20, 4, GOLD);
  fillCircle(cx + 30, cy - 14, 7, GOLD);
  fillCircle(cx + 46, cy - 14, 7, GOLD);
  fillCircle(cx + 30, cy - 1, 7, GOLD);
  fillCircle(cx + 46, cy - 1, 7, GOLD);
  fillCircle(cx + 38, cy - 27, 7, GOLD);
}
function flagsIcon(cx, cy) {
  fillRect(cx - 40, cy - 42, 5, 84, INK);
  fillRect(cx + 36, cy - 42, 5, 84, INK);
  fillRect(cx - 35, cy - 42, 34, 24, RED);
  fillCircle(cx - 26, cy - 32, 5, GOLD);
  fillRect(cx + 2, cy - 42, 34, 24, BLUE);
  fillRect(cx + 2, cy - 26, 34, 4, WHITE);
  thickLine(cx - 20, cy + 30, cx + 20, cy + 30, 6, GOLD);
  fillCircle(cx, cy + 30, 8, GOLD);
}
function thermoIcon(cx, cy) {
  fillRect(cx - 38, cy - 44, 16, 66, WHITE);
  strokeRect(cx - 38, cy - 44, 16, 66, 3, NAVY2);
  fillRect(cx - 34, cy - 18, 8, 38, RED);
  fillCircle(cx - 30, cy + 28, 15, RED);
  ringCircle(cx - 30, cy + 28, 15, 3, NAVY2);
  for (let x = 0; x <= 64; x += 4) {
    const y = Math.round(cy + 18 + Math.sin(x / 10) * 10);
    fillCircle(cx + 2 + x, y, 4, BLUE);
    const y2 = Math.round(cy + 34 + Math.sin(x / 10 + 1) * 8);
    fillCircle(cx + 2 + x, y2, 3, TEAL);
  }
}
function knightIcon(cx, cy) {
  fillPoly([[cx - 22, cy + 34], [cx - 20, cy + 4], [cx - 8, cy - 8], [cx - 14, cy - 26], [cx - 2, cy - 38], [cx + 16, cy - 30], [cx + 26, cy - 12], [cx + 14, cy - 2], [cx + 24, cy + 12], [cx + 18, cy + 34]], INK);
  fillRect(cx - 28, cy + 34, 58, 8, INK);
  fillCircle(cx + 6, cy - 22, 3, WHITE);
  fillRect(cx + 34, cy - 6, 18, 18, WHITE);
  strokeRect(cx + 34, cy - 6, 18, 18, 3, INK);
  fillRect(cx + 34, cy + 14, 18, 18, INK);
}

function panel(x, y, w, h, accent) {
  fillRect(x, y, w, h, WHITE);
  strokeRect(x, y, w, h, 4, NAVY);
  fillRect(x, y, w, 12, accent);
}

fillRect(0, 0, W, H, PAPER);
fillRect(0, 0, W, 162, NAVY);
fillRect(0, 162, W, 8, GOLD);
globe(54, 81, 36, SKY);
globe(970, 81, 36, SKY);
centerText(512, 42, "WORLD NEWS", 11, WHITE);
centerText(512, 186, "FRIDAY 4 DECEMBER 2026", 5, NAVY);
fillRect(24, 232, 976, 4, NAVY);

panel(24, 248, 976, 188, RED);
shieldIcon(130, 342);
centerText(590, 286, "KYIV MOURNS", 6, INK);
centerText(590, 342, "AFTER STRIKES", 6, INK);
fillRect(250, 404, 680, 6, GOLD);

panel(24, 452, 478, 204, TEAL);
columnsIcon(263, 508);
centerText(263, 556, "INDIA PASSES", 5, INK);
centerText(263, 602, "WOMEN'S BILLS", 5, INK);

panel(522, 452, 478, 204, ORANGE);
heartIcon(742, 500);
centerText(761, 538, "UN: $2.8B FOR", 5, INK);
centerText(761, 576, "HORN OF AFRICA", 5, INK);
centerText(761, 614, "HUNGER", 5, INK);

panel(24, 672, 478, 204, BLUE);
flagsIcon(263, 730);
centerText(263, 776, "KIM-XI TALKS", 5, INK);
centerText(263, 822, "END IN BEIJING", 5, INK);

panel(522, 672, 478, 204, RED);
thermoIcon(750, 728);
centerText(761, 776, "EL NINO", 5, INK);
centerText(761, 822, "SET TO PEAK", 5, INK);

panel(24, 892, 976, 108, NAVY2);
knightIcon(92, 946);
centerText(590, 908, "GUKESH DRAWS GAME 7", 5, INK);
centerText(578, 958, "TURKEY QUAKE 5.5 - CHIP SCRUTINY IN WASHINGTON", 3, NAVY2);

const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0))
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
