// Custom architectural house + shield icon for kr-jeonse-guard (Muji slate-green & warm paper).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const s = n / 100;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / s;
      const py = (y + 0.5) / s;

      // Outer house roof + walls outline
      const dRoofL = distToSegment(px, py, 20, 46, 50, 20);
      const dRoofR = distToSegment(px, py, 50, 20, 80, 46);
      const dWallL = distToSegment(px, py, 27, 41, 27, 78);
      const dWallR = distToSegment(px, py, 73, 41, 73, 78);
      const dBase = distToSegment(px, py, 27, 78, 73, 78);

      // Inner checkmark representing safety verification
      const dChk1 = distToSegment(px, py, 39, 57, 47, 65);
      const dChk2 = distToSegment(px, py, 47, 65, 62, 48);

      const stroke = Math.min(dRoofL, dRoofR, dWallL, dWallR, dBase) < 4.2;
      const check = Math.min(dChk1, dChk2) < 4.0;

      const color = check ? 0xd9c79e : stroke ? 0xf5f3ec : 0x345747;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
