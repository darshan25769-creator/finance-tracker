#!/usr/bin/env node
/**
 * Generates PWA icons using Node.js built-ins only — no npm dependencies.
 * Outputs: public/pwa-192x192.png  public/pwa-512x512.png
 *          public/apple-touch-icon.png (180×180)
 */
import { deflateSync }        from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname }   from 'node:path';
import { fileURLToPath }      from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '..', 'public');

// ── CRC-32 ────────────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const tb = Buffer.from(type, 'ascii');
  const lb = Buffer.allocUnsafe(4); lb.writeUInt32BE(data.length);
  const cb = Buffer.allocUnsafe(4); cb.writeUInt32BE(crc32(Buffer.concat([tb, data])));
  return Buffer.concat([lb, tb, data, cb]);
}

// ── Pixel drawing ─────────────────────────────────────────────────────────────
function rasterise(W) {
  const px = new Uint8Array(W * W * 4);

  // Background: #0a0a0f
  for (let i = 0; i < W * W; i++) {
    px[i*4]=10; px[i*4+1]=10; px[i*4+2]=15; px[i*4+3]=255;
  }

  // Rounded corners (20% radius)
  const R = Math.round(W * 0.2);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const corners = [
      x < R && y < R        && (x-R)**2+(y-R)**2         > R*R,
      x >= W-R && y < R     && (x-(W-R))**2+(y-R)**2     > R*R,
      x < R && y >= W-R     && (x-R)**2+(y-(W-R))**2     > R*R,
      x >= W-R && y >= W-R  && (x-(W-R))**2+(y-(W-R))**2 > R*R,
    ];
    if (corners.some(Boolean)) px[(y*W+x)*4+3] = 0;
  }

  // ₹ glyph in #00e5a0
  const G = [0, 229, 160];
  const set = (x, y) => {
    x=Math.round(x); y=Math.round(y);
    if (x<0||x>=W||y<0||y>=W) return;
    const i=(y*W+x)*4; px[i]=G[0]; px[i+1]=G[1]; px[i+2]=G[2]; px[i+3]=255;
  };
  const fill = (x1,y1,x2,y2) => {
    for (let y=Math.round(y1); y<=Math.round(y2); y++)
      for (let x=Math.round(x1); x<=Math.round(x2); x++) set(x,y);
  };
  const stroke = (x0,y0,x1,y1,t) => {
    const [dx,dy]=[x1-x0,y1-y0], len=Math.hypot(dx,dy);
    const [nx,ny]=[-dy/len,dx/len];
    for (let s=0; s<=len; s+=0.4) {
      const [bx,by]=[x0+dx*s/len, y0+dy*s/len];
      for (let d=-t/2; d<=t/2; d+=0.4) set(bx+nx*d, by+ny*d);
    }
  };

  // Layout constants (designed at 512px, scaled)
  const cx=W*0.50, cy=W*0.50;
  const sw=W*0.055;   // stroke width
  const bw=W*0.30;    // bar half-width

  fill(cx-bw,       cy-W*0.38, cx-bw+sw,   cy+W*0.38);  // vertical stem
  fill(cx-bw,       cy-W*0.38, cx+bw*0.6,  cy-W*0.38+sw); // top bar
  fill(cx-bw,       cy-W*0.10, cx+bw*0.65, cy-W*0.10+sw); // upper crossbar
  fill(cx-bw,       cy+W*0.08, cx+bw*0.40, cy+W*0.08+sw); // lower crossbar
  stroke(cx+bw*0.40, cy+W*0.08+sw*0.5, cx+bw*0.60, cy+W*0.38, sw); // diagonal

  return px;
}

// ── PNG encoder ───────────────────────────────────────────────────────────────
function buildPNG(W) {
  const pixels = rasterise(W);
  const rows = [];
  for (let y = 0; y < W; y++) {
    const row = Buffer.allocUnsafe(W*4+1);
    row[0] = 0; // filter: None
    for (let x = 0; x < W; x++) {
      const s=(y*W+x)*4;
      row[1+x*4]=pixels[s]; row[2+x*4]=pixels[s+1];
      row[3+x*4]=pixels[s+2]; row[4+x*4]=pixels[s+3];
    }
    rows.push(row);
  }
  const idat = deflateSync(Buffer.concat(rows), { level: 6 });
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(W,0); ihdr.writeUInt32BE(W,4);
  ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── Output ────────────────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
const icons = [
  ['pwa-192x192.png',     192],
  ['pwa-512x512.png',     512],
  ['apple-touch-icon.png',180],
];
for (const [name, size] of icons) {
  const out = resolve(OUT, name);
  writeFileSync(out, buildPNG(size));
  console.log(`✓  ${name}  (${size}×${size})`);
}
console.log('\nPWA icons generated.');
