import React from 'react';
import { MapNode } from '../../engine/types';

/* ==========================================================================
   越国 · 江南舆图 —— 绢本青绿山水地形层（纯装饰，静态 memo）
   坐标系与 engine/mapData 一致：viewBox 0 0 960 620
   ========================================================================== */

export const BRUSH_FONT = '"Ma Shan Zheng", "STXingkai", "STKaiti", "KaiTi", serif';
export const KAI_FONT = '"STKaiti", "KaiTi", "Kaiti SC", "Noto Serif SC", serif';
export const SERIF_FONT = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';

export const MAP_W = 960;
export const MAP_H = 620;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type PeakVariant = 'qinglu' | 'sharp' | 'far' | 'ash' | 'ochre' | 'jade';
type PeakDef = [x: number, base: number, w: number, h: number, v: PeakVariant];

const PEAKS: PeakDef[] = [
  // 远山（最远处，淡）
  [40, 72, 96, 40, 'far'], [128, 64, 110, 48, 'far'], [226, 74, 90, 36, 'far'], [326, 60, 120, 44, 'far'],
  [868, 74, 100, 38, 'far'], [948, 66, 90, 34, 'far'], [420, 48, 90, 30, 'far'],
  // 赵国 · 赭石高原
  [95, 128, 72, 50, 'ochre'], [162, 134, 60, 36, 'ochre'], [56, 184, 92, 46, 'ochre'], [150, 192, 70, 32, 'ochre'], [26, 244, 70, 30, 'ochre'],
  // 长怀仙山
  [300, 142, 52, 46, 'qinglu'], [340, 128, 72, 88, 'qinglu'], [396, 124, 84, 106, 'qinglu'], [444, 138, 60, 64, 'qinglu'], [474, 148, 46, 40, 'qinglu'],
  // 鸺葵岭
  [150, 276, 52, 40, 'qinglu'], [188, 270, 62, 54, 'qinglu'], [228, 278, 56, 44, 'qinglu'], [262, 286, 46, 32, 'jade'],
  // 越京 · 修越仙山
  [478, 240, 58, 56, 'qinglu'], [526, 236, 98, 112, 'qinglu'], [578, 244, 62, 58, 'qinglu'],
  // 金羽绝峰
  [646, 286, 40, 50, 'sharp'], [670, 276, 40, 96, 'sharp'], [700, 274, 36, 116, 'sharp'], [728, 284, 40, 62, 'sharp'],
  [702, 186, 48, 30, 'qinglu'],
  // 青池仙山
  [515, 366, 58, 58, 'qinglu'], [556, 362, 72, 78, 'qinglu'], [598, 372, 52, 44, 'qinglu'],
  // 大黎山（西南巨岭）
  [70, 474, 62, 56, 'qinglu'], [30, 522, 60, 60, 'qinglu'], [130, 510, 74, 72, 'qinglu'], [88, 564, 92, 112, 'qinglu'],
  [152, 592, 104, 124, 'qinglu'], [58, 614, 84, 70, 'qinglu'], [210, 608, 74, 58, 'qinglu'],
  // 边燕山
  [378, 574, 56, 44, 'jade'], [420, 568, 62, 58, 'qinglu'], [462, 578, 50, 36, 'jade'],
  // 翠微灵谷两侧
  [148, 422, 50, 38, 'jade'], [236, 424, 50, 34, 'jade'],
  // 徐国废土 · 焦岩
  [520, 102, 40, 32, 'ash'], [552, 96, 46, 40, 'ash'], [664, 98, 46, 42, 'ash'], [700, 106, 36, 28, 'ash'], [742, 92, 40, 34, 'ash'],
  // 吴国丘陵
  [818, 252, 50, 32, 'jade'], [900, 264, 60, 38, 'jade'], [932, 204, 50, 30, 'jade'],
  // 江南低丘
  [700, 480, 52, 26, 'jade'], [822, 490, 56, 28, 'jade'], [782, 412, 40, 22, 'jade'],
  // 散丘
  [630, 562, 60, 30, 'jade'], [560, 604, 70, 34, 'jade'], [292, 612, 60, 28, 'jade'], [252, 192, 40, 26, 'jade'],
  [612, 452, 40, 20, 'jade'], [440, 432, 36, 18, 'jade'],
];

const GRAD_BY_VARIANT: Record<PeakVariant, string> = {
  qinglu: 'url(#g-qinglu)',
  sharp: 'url(#g-sharp)',
  far: 'url(#g-far)',
  ash: 'url(#g-ash)',
  ochre: 'url(#g-ochre)',
  jade: 'url(#g-jade)',
};

function Peak({ def, seed }: { def: PeakDef; seed: number }) {
  const [x, base, w, h, v] = def;
  const r = mulberry32(seed);
  const sharp = v === 'sharp';
  const soft = v === 'jade' || v === 'far' || v === 'ochre';
  const tx = (r() - 0.5) * w * 0.2;
  const topX = x + tx;
  const topY = base - h;
  const hw = w / 2;
  const s1 = sharp ? 0.18 : soft ? 0.6 : 0.42;
  const s2 = sharp ? 0.05 : soft ? 0.32 : 0.16;
  const capW = sharp ? 1.5 : soft ? hw * 0.32 : hw * 0.12;

  const outline = `M ${x - hw} ${base}
    C ${x - hw * (1 - s1)} ${base - h * 0.3}, ${topX - hw * s2 - capW} ${topY + h * 0.22}, ${topX - capW} ${topY + 2}
    Q ${topX} ${topY - (soft ? 4 : 2)} ${topX + capW} ${topY + 2}
    C ${topX + hw * s2 + capW} ${topY + h * 0.24}, ${x + hw * (1 - s1)} ${base - h * 0.32}, ${x + hw} ${base} Z`;

  // 阴面
  const shade = `M ${topX + capW * 0.4} ${topY + 2}
    C ${topX + hw * s2 + capW} ${topY + h * 0.24}, ${x + hw * (1 - s1)} ${base - h * 0.32}, ${x + hw} ${base}
    L ${topX + hw * 0.15} ${base}
    C ${topX + hw * 0.25} ${base - h * 0.45}, ${topX - 2} ${topY + h * 0.4}, ${topX + capW * 0.4} ${topY + 2} Z`;

  const strokes: string[] = [];
  const n = v === 'far' ? 0 : Math.max(2, Math.round(w / 18));
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 1);
    const sx = topX + (t - 0.5) * capW * 2;
    const sy = topY + 4 + r() * h * 0.12;
    const ex = x + (t - 0.5) * w * 0.85 + (r() - 0.5) * 6;
    const ey = base - h * (0.18 + r() * 0.25);
    const cx = (sx + ex) / 2 + (t < 0.5 ? -6 : 6);
    const cy = (sy + ey) / 2;
    strokes.push(`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
  }

  const dots: Array<[number, number, number]> = [];
  if (v !== 'far' && v !== 'ash') {
    const nd = Math.round(w / 14);
    for (let i = 0; i < nd; i++) {
      dots.push([topX + (r() - 0.5) * hw * 0.9, topY + 3 + r() * h * 0.3, 0.8 + r() * 1.1]);
    }
  }

  const inkStroke = v === 'far' ? '#6f7f7a' : v === 'ash' ? '#2a1d18' : v === 'ochre' ? '#5a3f22' : '#24372f';

  return (
    <g>
      <path d={outline} fill={GRAD_BY_VARIANT[v]} />
      {v !== 'far' && <path d={shade} fill="#14211c" fillOpacity={v === 'ash' ? 0.25 : 0.16} />}
      <path
        d={outline}
        fill="none"
        stroke={inkStroke}
        strokeOpacity={v === 'far' ? 0.25 : 0.7}
        strokeWidth={v === 'far' ? 0.7 : 1.05}
        strokeLinejoin="round"
        mask="url(#m-fadeBottom)"
      />
      {strokes.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={inkStroke} strokeOpacity={0.32} strokeWidth={0.8} strokeLinecap="round" />
      ))}
      {dots.map(([dx, dy, dr], i) => (
        <circle key={i} cx={dx} cy={dy} r={dr} fill="#1f3029" fillOpacity={0.65} />
      ))}
    </g>
  );
}

/* ---------------- 树 ---------------- */
type TreeKind = 'pine' | 'broad' | 'willow' | 'dead';
type TreeCluster = [x: number, y: number, n: number, spread: number, kind: TreeKind];

const TREES: TreeCluster[] = [
  [150, 444, 5, 18, 'pine'], [236, 446, 5, 18, 'pine'],
  [706, 502, 4, 16, 'willow'], [824, 514, 5, 18, 'willow'], [792, 432, 3, 12, 'willow'],
  [240, 300, 4, 14, 'broad'], [462, 318, 3, 10, 'broad'],
  [292, 588, 5, 16, 'pine'], [842, 292, 4, 14, 'broad'],
  [560, 58, 3, 20, 'dead'], [694, 62, 3, 20, 'dead'], [626, 112, 2, 12, 'dead'],
  [60, 262, 3, 14, 'broad'], [430, 190, 4, 14, 'pine'], [604, 300, 4, 12, 'pine'],
  [452, 488, 4, 14, 'broad'], [612, 486, 4, 16, 'broad'], [262, 380, 3, 10, 'willow'],
  [106, 380, 4, 16, 'pine'], [380, 520, 3, 12, 'broad'],
];

function Tree({ x, y, s, kind }: { x: number; y: number; s: number; kind: TreeKind }) {
  const ink = '#2b3a2f';
  if (kind === 'dead') {
    return (
      <g stroke="#2a1d18" strokeOpacity={0.75} strokeWidth={0.9} fill="none" strokeLinecap="round">
        <path d={`M ${x} ${y} L ${x} ${y - 9 * s} M ${x} ${y - 5 * s} L ${x - 4 * s} ${y - 9 * s} M ${x} ${y - 7 * s} L ${x + 4 * s} ${y - 11 * s} M ${x - 2 * s} ${y - 7 * s} L ${x - 3 * s} ${y - 11 * s}`} />
      </g>
    );
  }
  if (kind === 'willow') {
    return (
      <g>
        <path d={`M ${x} ${y} Q ${x - 1} ${y - 5 * s} ${x + 1} ${y - 9 * s}`} stroke={ink} strokeWidth={1} fill="none" />
        <path
          d={`M ${x + 1} ${y - 9 * s} q -5 2 -6 9 M ${x + 1} ${y - 9 * s} q -2 3 -2.5 10 M ${x + 1} ${y - 9 * s} q 3 3 3.5 9 M ${x + 1} ${y - 9 * s} q 6 2 6.5 8`}
          stroke="#4d7458"
          strokeOpacity={0.8}
          strokeWidth={0.7}
          fill="none"
        />
      </g>
    );
  }
  if (kind === 'pine') {
    return (
      <g>
        <line x1={x} y1={y} x2={x} y2={y - 10 * s} stroke={ink} strokeWidth={0.9} />
        <ellipse cx={x} cy={y - 9.5 * s} rx={4.2 * s} ry={1.6 * s} fill="#2f4a3a" fillOpacity={0.85} />
        <ellipse cx={x - 0.5} cy={y - 6.5 * s} rx={5.4 * s} ry={1.8 * s} fill="#2f4a3a" fillOpacity={0.8} />
        <ellipse cx={x + 0.5} cy={y - 3.6 * s} rx={4.4 * s} ry={1.5 * s} fill="#2f4a3a" fillOpacity={0.7} />
      </g>
    );
  }
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - 6 * s} stroke={ink} strokeWidth={0.9} />
      <circle cx={x - 2 * s} cy={y - 7 * s} r={2.8 * s} fill="#46684f" fillOpacity={0.75} />
      <circle cx={x + 2 * s} cy={y - 7.5 * s} r={3 * s} fill="#3a5a44" fillOpacity={0.8} />
      <circle cx={x} cy={y - 10 * s} r={2.8 * s} fill="#557a5c" fillOpacity={0.75} />
    </g>
  );
}

/* ---------------- 祥云 ---------------- */
function Cloud({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path
        d="M0 0 C -6 -10 6 -18 14 -10 C 18 -21 35 -21 39 -8 C 47 -15 60 -8 55 2 C 63 4 63 14 53 14 L -2 14 C -12 14 -12 2 0 0 Z"
        fill="#f3e8cc"
        fillOpacity={0.88}
        stroke="#7a5f42"
        strokeOpacity={0.55}
        strokeWidth={0.8}
      />
      <path
        d="M14 -10 C 10 -3 19 1 23 -4 M39 -8 C 36 -2 43 2 46 -2 M0 0 C 4 5 12 4 12 0 M53 14 C 72 14 84 9 104 12 M-2 14 C -14 15 -26 11 -40 13"
        fill="none"
        stroke="#7a5f42"
        strokeOpacity={0.5}
        strokeWidth={0.8}
        strokeLinecap="round"
      />
    </g>
  );
}

/* ---------------- 共享 defs ---------------- */
export const MapDefs: React.FC = () => (
  <defs>
    <radialGradient id="g-silk" cx="48%" cy="45%" r="75%">
      <stop offset="0%" stopColor="#e7d8b0" />
      <stop offset="55%" stopColor="#d6c093" />
      <stop offset="100%" stopColor="#a9895a" />
    </radialGradient>
    <radialGradient id="g-vignette" cx="50%" cy="50%" r="72%">
      <stop offset="60%" stopColor="#3b2610" stopOpacity="0" />
      <stop offset="100%" stopColor="#3b2610" stopOpacity="0.55" />
    </radialGradient>

    <linearGradient id="g-qinglu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2c5a5b" />
      <stop offset="32%" stopColor="#467a70" />
      <stop offset="62%" stopColor="#8b9468" stopOpacity="0.85" />
      <stop offset="100%" stopColor="#c8ad7c" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-sharp" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1f4447" />
      <stop offset="40%" stopColor="#3c6c66" />
      <stop offset="75%" stopColor="#8d8f62" stopOpacity="0.75" />
      <stop offset="100%" stopColor="#c8ad7c" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-jade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#55806a" />
      <stop offset="55%" stopColor="#8fa077" stopOpacity="0.8" />
      <stop offset="100%" stopColor="#c8ad7c" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#8ea39c" stopOpacity="0.65" />
      <stop offset="100%" stopColor="#cdbb92" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-ash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3a2a25" />
      <stop offset="55%" stopColor="#6b5141" stopOpacity="0.8" />
      <stop offset="100%" stopColor="#b89a70" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-ochre" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#9a6a35" />
      <stop offset="55%" stopColor="#c09359" stopOpacity="0.8" />
      <stop offset="100%" stopColor="#d6c093" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="g-fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#fff" />
      <stop offset="60%" stopColor="#fff" />
      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
    </linearGradient>
    <mask id="m-fadeBottom" maskContentUnits="objectBoundingBox">
      <rect x="0" y="0" width="1" height="1" fill="url(#g-fade)" />
    </mask>

    <radialGradient id="g-lake" cx="45%" cy="45%" r="60%">
      <stop offset="0%" stopColor="#9fbcae" />
      <stop offset="70%" stopColor="#7da196" />
      <stop offset="100%" stopColor="#5f877e" />
    </radialGradient>
    <linearGradient id="g-sea" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#87a69c" stopOpacity="0.7" />
      <stop offset="100%" stopColor="#5e8580" />
    </linearGradient>

    <radialGradient id="g-gold-halo">
      <stop offset="0%" stopColor="#f6d98f" stopOpacity="0.85" />
      <stop offset="55%" stopColor="#e2b85e" stopOpacity="0.28" />
      <stop offset="100%" stopColor="#e2b85e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="g-violet-halo">
      <stop offset="0%" stopColor="#b68ad0" stopOpacity="0.5" />
      <stop offset="100%" stopColor="#b68ad0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="g-ground">
      <stop offset="0%" stopColor="#3b2a19" stopOpacity="0.35" />
      <stop offset="100%" stopColor="#3b2a19" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="g-label-halo">
      <stop offset="0%" stopColor="#efe2c0" stopOpacity="0.9" />
      <stop offset="100%" stopColor="#efe2c0" stopOpacity="0" />
    </radialGradient>

    <pattern id="p-ripple" width="18" height="10" patternUnits="userSpaceOnUse">
      <path d="M0 8 Q 4.5 4 9 8 T 18 8" fill="none" stroke="#2f5a5a" strokeOpacity="0.32" strokeWidth="0.7" />
      <path d="M-9 3 Q -4.5 -1 0 3 T 9 3 T 18 3 T 27 3" fill="none" stroke="#2f5a5a" strokeOpacity="0.2" strokeWidth="0.6" />
    </pattern>
    <pattern id="p-sea" width="24" height="14" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#24484f" strokeOpacity="0.38" strokeWidth="0.7">
        <path d="M0 14 A12 12 0 0 1 24 14" />
        <path d="M4 14 A8 8 0 0 1 20 14" />
        <path d="M8 14 A4 4 0 0 1 16 14" />
        <path d="M-12 7 A12 12 0 0 1 12 7 M12 7 A12 12 0 0 1 36 7" />
      </g>
    </pattern>

    <filter id="f-rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <filter id="f-blur6" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" />
    </filter>
    <filter id="f-blur16" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="16" />
    </filter>
    <filter id="f-fiber" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.55" numOctaves="2" seed="3" />
      <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.1  0 0 0 0.22 0" />
    </filter>
    <filter id="f-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="11" />
      <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 0.16 0" />
    </filter>
  </defs>
);

/* ---------------- 地形主体 ---------------- */
const LAKE = 'M 230 346 C 234 310 290 296 340 300 C 402 296 456 318 450 352 C 446 386 400 402 345 400 C 284 405 226 386 230 346 Z';
const SEA = 'M 960 290 C 935 318 912 352 922 396 C 932 440 902 472 898 512 C 894 556 922 590 904 620 L 960 620 Z';
const RIVER_BIG = 'M 728 0 C 716 80 792 140 776 222 C 764 290 702 330 692 392 C 682 452 640 520 612 620';
const RIVER_MEICHI = 'M 120 470 C 170 490 200 552 262 552 C 318 554 312 500 318 474 C 324 448 330 425 340 400';
const RIVER_NORTH = 'M 296 150 C 276 200 300 260 300 304';
const RIVER_OUTLET = 'M 448 352 C 490 380 530 398 590 405 C 630 410 660 400 692 392';

const BORDERS = [
  'M 0 222 C 60 214 118 226 162 204 C 204 182 238 158 248 104 C 256 60 244 30 262 0',
  'M 455 0 C 470 52 522 130 600 132 C 672 134 722 108 760 60 C 778 36 790 14 800 0',
  'M 800 0 C 788 80 812 150 798 222 C 788 290 822 330 806 378 C 832 362 880 350 916 352',
  'M 640 620 C 642 560 612 500 642 452 C 668 410 700 398 726 382 C 760 362 786 368 806 378',
];

function River({ d, w, label }: { d: string; w: number; label?: string }) {
  return (
    <g filter="url(#f-rough)">
      <path d={d} fill="none" stroke="#9cb7a8" strokeWidth={w + 3} strokeLinecap="round" strokeOpacity={0.55} />
      <path d={d} fill="none" stroke="#6f958a" strokeWidth={w} strokeLinecap="round" strokeOpacity={0.85} />
      <path d={d} fill="none" stroke="#2f5550" strokeWidth={0.6} strokeOpacity={0.55} strokeDasharray="10 6" />
    </g>
  );
}

const MapTerrainInner: React.FC = () => {
  const sortedPeaks = PEAKS.map((p, i) => ({ p, i })).sort((a, b) => a.p[1] - b.p[1]);

  const treeEls: React.ReactNode[] = [];
  TREES.forEach(([cx, cy, n, spread, kind], ci) => {
    const r = mulberry32(1000 + ci * 17);
    const pts = Array.from({ length: n }, () => [cx + (r() - 0.5) * spread * 2, cy + (r() - 0.5) * spread * 0.8, 0.8 + r() * 0.5] as const);
    pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([x, y, s], k) => treeEls.push(<Tree key={`t${ci}-${k}`} x={x} y={y} s={s} kind={kind} />));
  });

  return (
    <g>
      {/* 绢底 */}
      <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#g-silk)" />
      <rect x="0" y="0" width={MAP_W} height={MAP_H} filter="url(#f-fiber)" />

      {/* 计里画方 */}
      <g stroke="#5a4128" strokeOpacity="0.07" strokeWidth="0.6">
        {Array.from({ length: Math.floor(MAP_W / 48) }).map((_, i) => (
          <line key={`gx${i}`} x1={(i + 1) * 48} y1={0} x2={(i + 1) * 48} y2={MAP_H} />
        ))}
        {Array.from({ length: Math.floor(MAP_H / 48) }).map((_, i) => (
          <line key={`gy${i}`} x1={0} y1={(i + 1) * 48} x2={MAP_W} y2={(i + 1) * 48} />
        ))}
      </g>

      {/* 区域晕染 */}
      <g filter="url(#f-blur16)">
        <ellipse cx="80" cy="110" rx="150" ry="110" fill="#b98b4e" fillOpacity="0.28" />
        <ellipse cx="630" cy="48" rx="210" ry="72" fill="#3b2a24" fillOpacity="0.32" />
        <ellipse cx="885" cy="170" rx="110" ry="130" fill="#6e8f86" fillOpacity="0.16" />
        <ellipse cx="785" cy="520" rx="160" ry="110" fill="#7aa07a" fillOpacity="0.2" />
        <ellipse cx="335" cy="360" rx="190" ry="115" fill="#6f9a86" fillOpacity="0.16" />
        <ellipse cx="526" cy="200" rx="130" ry="85" fill="#e9c97f" fillOpacity="0.28" />
        <ellipse cx="120" cy="560" rx="150" ry="90" fill="#4f7b6e" fillOpacity="0.12" />
      </g>

      {/* 岁月污渍 */}
      <g filter="url(#f-blur16)" fill="#6b4a22">
        <ellipse cx="880" cy="600" rx="70" ry="40" fillOpacity="0.12" />
        <ellipse cx="40" cy="300" rx="40" ry="60" fillOpacity="0.08" />
        <ellipse cx="470" cy="610" rx="90" ry="24" fillOpacity="0.08" />
      </g>

      {/* 徐国焦土裂纹 */}
      <g stroke="#2a1b15" strokeOpacity="0.38" strokeWidth="0.7" fill="none" strokeLinejoin="bevel">
        <path d="M 520 40 L 548 52 L 560 44 L 590 58 L 604 50" />
        <path d="M 640 30 L 652 46 L 676 44 L 690 60 L 716 56" />
        <path d="M 560 120 L 584 112 L 596 124" />
        <path d="M 730 120 L 744 108 L 770 112" />
      </g>

      {/* 东海 */}
      <g>
        <path d={SEA} fill="url(#g-sea)" filter="url(#f-rough)" />
        <path d={SEA} fill="url(#p-sea)" />
        <path d={SEA} fill="none" stroke="#2c4a46" strokeOpacity="0.6" strokeWidth="1.2" filter="url(#f-rough)" />
      </g>

      {/* 江河 */}
      <River d={RIVER_BIG} w={7} />
      <River d={RIVER_OUTLET} w={3.2} />
      <River d={RIVER_MEICHI} w={3.4} />
      <River d={RIVER_NORTH} w={2.4} />

      {/* 望月湖 */}
      <g>
        <path d={LAKE} fill="#b9cbb7" fillOpacity="0.6" transform="translate(-4 3) scale(1.012)" filter="url(#f-blur6)" />
        <path d={LAKE} fill="url(#g-lake)" filter="url(#f-rough)" />
        <path d={LAKE} fill="url(#p-ripple)" />
        <path d={LAKE} fill="none" stroke="#2c4a46" strokeOpacity="0.65" strokeWidth="1.3" filter="url(#f-rough)" />
        {/* 月影 */}
        <ellipse cx="410" cy="330" rx="9" ry="3" fill="#f6efd8" fillOpacity="0.55" />
        <ellipse cx="404" cy="337" rx="5" ry="1.6" fill="#f6efd8" fillOpacity="0.4" />
        {/* 玉庭洲 */}
        <ellipse cx="352" cy="362" rx="30" ry="11" fill="#c9b789" stroke="#5a4530" strokeOpacity="0.55" strokeWidth="0.8" />
        <ellipse cx="352" cy="360" rx="22" ry="6" fill="#9cae85" fillOpacity="0.7" />
      </g>

      {/* 山峦（远近排序） */}
      {sortedPeaks.map(({ p, i }) => (
        <Peak key={`pk${i}`} def={p} seed={i * 7919 + 13} />
      ))}

      {/* 烟岚 */}
      <g filter="url(#f-blur6)" fill="#f1e6c9">
        <ellipse cx="380" cy="150" rx="120" ry="9" fillOpacity="0.6" />
        <ellipse cx="110" cy="545" rx="120" ry="12" fillOpacity="0.55" />
        <ellipse cx="530" cy="262" rx="100" ry="8" fillOpacity="0.55" />
        <ellipse cx="690" cy="296" rx="70" ry="7" fillOpacity="0.5" />
        <ellipse cx="200" cy="290" rx="90" ry="7" fillOpacity="0.5" />
        <ellipse cx="560" cy="384" rx="70" ry="7" fillOpacity="0.5" />
        <ellipse cx="160" cy="612" rx="140" ry="10" fillOpacity="0.55" />
      </g>

      {/* 林木 */}
      {treeEls}

      {/* 国界：朱线 */}
      <g fill="none" stroke="#9a2f20" strokeOpacity="0.55" strokeWidth="1.3" strokeDasharray="7 3 1.5 3" filter="url(#f-rough)">
        {BORDERS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>

      {/* 地名题字 */}
      <g fontFamily={BRUSH_FONT} style={{ pointerEvents: 'none' }}>
        <text x="40" y="34" fontSize="30" fill="#6b4320" fillOpacity="0.55" style={{ writingMode: 'vertical-rl' }}>
          赵国
        </text>
        <text x="642" y="36" fontSize="22" fill="#3b221a" fillOpacity="0.55" textAnchor="middle" letterSpacing="10">
          徐国废土
        </text>
        <text x="866" y="36" fontSize="28" fill="#2f4a46" fillOpacity="0.5" style={{ writingMode: 'vertical-rl' }}>
          吴国
        </text>
        <text x="858" y="392" fontSize="26" fill="#355a3c" fillOpacity="0.5" style={{ writingMode: 'vertical-rl' }}>
          江南道
        </text>
        <text x="612" y="140" fontSize="40" fill="#5a3a1c" fillOpacity="0.2" style={{ writingMode: 'vertical-rl' }}>
          越国
        </text>
        <text x="22" y="430" fontSize="20" fill="#24372f" fillOpacity="0.75" style={{ writingMode: 'vertical-rl' }}>
          大黎山
        </text>
        <text x="752" y="300" fontSize="16" fill="#24484f" fillOpacity="0.7" style={{ writingMode: 'vertical-rl' }}>
          大江
        </text>
        <text x="944" y="440" fontSize="17" fill="#e9efe6" fillOpacity="0.75" style={{ writingMode: 'vertical-rl' }}>
          东海
        </text>
      </g>
      <g fontFamily={KAI_FONT} style={{ pointerEvents: 'none' }}>
        <text x="250" y="334" fontSize="14" fill="#1f3d3c" fillOpacity="0.7" letterSpacing="6">
          望月湖
        </text>
        <text x="300" y="512" fontSize="11" fill="#24484f" fillOpacity="0.75" style={{ writingMode: 'vertical-rl' }}>
          眉尺河
        </text>
      </g>

      {/* 祥云 */}
      <g className="drift" style={{ pointerEvents: 'none' }}>
        <Cloud x={420} y={92} s={0.9} />
        <Cloud x={640} y={520} s={0.8} flip />
      </g>
      <g className="drift-slow" style={{ pointerEvents: 'none' }}>
        <Cloud x={175} y={336} s={0.7} />
        <Cloud x={880} y={318} s={0.75} flip />
      </g>

      {/* 题签 · 卷名 */}
      <g style={{ pointerEvents: 'none' }}>
        <rect x="904" y="14" width="42" height="196" fill="#efe4c6" stroke="#5a4530" strokeWidth="1" />
        <rect x="908" y="18" width="34" height="188" fill="none" stroke="#5a4530" strokeOpacity="0.5" strokeWidth="0.6" />
        <text x="925" y="32" fontSize="22" fontFamily={BRUSH_FONT} fill="#2b2118" style={{ writingMode: 'vertical-rl' }}>
          越国江南舆图
        </text>
        <rect x="910" y="216" width="30" height="30" fill="#a8321f" rx="2" />
        <rect x="912.5" y="218.5" width="25" height="25" fill="none" stroke="#f3d9c4" strokeOpacity="0.7" strokeWidth="0.8" />
        <text x="925" y="230" fontSize="10.5" fontFamily={BRUSH_FONT} fill="#f6e4cf" textAnchor="middle">
          玄鉴
        </text>
        <text x="925" y="242" fontSize="10.5" fontFamily={BRUSH_FONT} fill="#f6e4cf" textAnchor="middle">
          藏图
        </text>
      </g>

      {/* 罗盘方位 */}
      <g transform="translate(930 578)" style={{ pointerEvents: 'none' }}>
        <circle r="19" fill="#efe4c6" fillOpacity="0.85" stroke="#2b2118" strokeOpacity="0.7" />
        <circle r="15" fill="none" stroke="#2b2118" strokeOpacity="0.35" strokeWidth="0.6" />
        <path d="M0 -15 L3 0 L0 15 L-3 0 Z" fill="#2b2118" fillOpacity="0.75" />
        <path d="M0 -15 L3 0 L-3 0 Z" fill="#a8321f" />
        <path d="M-15 0 L0 -2 L15 0 L0 2 Z" fill="#2b2118" fillOpacity="0.45" />
        <text y="-23" fontSize="11" textAnchor="middle" fontFamily={BRUSH_FONT} fill="#7d2419">
          北
        </text>
      </g>

      {/* 比例尺 */}
      <g transform="translate(470 606)" style={{ pointerEvents: 'none' }} fontFamily={KAI_FONT}>
        <rect x="0" y="0" width="30" height="4" fill="#2b2118" fillOpacity="0.7" />
        <rect x="30" y="0" width="30" height="4" fill="none" stroke="#2b2118" strokeOpacity="0.7" strokeWidth="0.8" />
        <rect x="60" y="0" width="30" height="4" fill="#2b2118" fillOpacity="0.7" />
        <text x="96" y="5" fontSize="10" fill="#2b2118" fillOpacity="0.8">
          三百里
        </text>
      </g>

      {/* 纸纹与暗角 */}
      <rect x="0" y="0" width={MAP_W} height={MAP_H} filter="url(#f-grain)" style={{ mixBlendMode: 'multiply' }} />
      <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#g-vignette)" style={{ pointerEvents: 'none' }} />
    </g>
  );
};

export const MapTerrain = React.memo(MapTerrainInner);

/* ==========================================================================
   地点图标：按 tier 绘制界画小景
   ========================================================================== */
const INK = '#2b2118';
const PAPER = '#efe3c4';
const ROOF = '#3a3027';
const LACQ = '#a8321f';

export const NodeIcon: React.FC<{ tier: MapNode['tier'] }> = ({ tier }) => {
  switch (tier) {
    case '村落':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <rect x={-10} y={-1} width={8} height={7} fill={PAPER} />
          <path d="M -12 0 L -6 -6 L 0 0 Z" fill={ROOF} />
          <rect x={1} y={0} width={9} height={7} fill={PAPER} />
          <path d="M -1 1 L 5.5 -6 L 12 1 Z" fill="#5a4a36" />
          <path d="M -13 8 L 13 8" strokeOpacity={0.6} />
          <path d="M -12 8 L -12 5 M -9 8 L -9 5 M 10 8 L 10 5 M 13 8 L 13 5" strokeOpacity={0.6} strokeWidth={0.7} />
        </g>
      );
    case '坊市':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <rect x={-10} y={-8} width={2.4} height={16} fill={LACQ} />
          <rect x={7.6} y={-8} width={2.4} height={16} fill={LACQ} />
          <rect x={-8} y={-5} width={16} height={2.5} fill={PAPER} />
          <path d="M -15 -8 Q -8 -10 -5 -14 L 5 -14 Q 8 -10 15 -8 Z" fill={ROOF} />
          <circle cx={-4} cy={0} r={1.8} fill="#d4553a" strokeWidth={0.5} />
          <circle cx={4} cy={0} r={1.8} fill="#d4553a" strokeWidth={0.5} />
          <path d="M -14 8 H 14" strokeOpacity={0.6} />
        </g>
      );
    case '灵地':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <rect x={-10} y={5} width={20} height={3} fill={PAPER} />
          <path d="M -7 -4 V 5 M -2.5 -4 V 5 M 2.5 -4 V 5 M 7 -4 V 5" stroke={LACQ} strokeWidth={1.3} />
          <path d="M -14 -3 Q -7 -5 -3 -12 L 0 -16 L 3 -12 Q 7 -5 14 -3 Q 0 -6 -14 -3 Z" fill={ROOF} />
          <circle cx={0} cy={-17} r={1.4} fill="#e0bd72" />
        </g>
      );
    case '世家':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <path d="M -9 -1 L -12 -1 Q -6 -4 -4 -10 L 4 -10 Q 6 -4 12 -1 L 9 -1 Z" fill={ROOF} />
          <rect x={-7} y={-1} width={14} height={4} fill={PAPER} />
          <rect x={-14} y={3} width={28} height={6} fill={PAPER} />
          <path d="M -14 3 H 14" strokeWidth={1.6} />
          <rect x={-2.5} y={4.5} width={5} height={4.5} fill={LACQ} />
        </g>
      );
    case '仙门':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <path d="M -10 8 H 10 M -8 10.5 H 8" strokeOpacity={0.7} />
          <rect x={-8} y={-2} width={16} height={10} fill={PAPER} />
          <path d="M -5 -2 V 8 M 5 -2 V 8" stroke={LACQ} strokeWidth={1.6} />
          <path d="M -15 -1 Q -8 -3 -6 -7 L 6 -7 Q 8 -3 15 -1 Z" fill={ROOF} />
          <rect x={-5} y={-11} width={10} height={4} fill={PAPER} />
          <path d="M -10 -10 Q -5 -12 -3 -16 L 3 -16 Q 5 -12 10 -10 Z" fill={ROOF} />
          <path d="M 0 -16 V -20" />
        </g>
      );
    case '仙宗': {
      const tiers = [0, 1, 2, 3, 4];
      return (
        <g stroke={INK} strokeWidth={0.85} strokeLinejoin="round">
          <rect x={-9} y={6} width={18} height={3} fill={PAPER} />
          {tiers.map((i) => {
            const hw = 8 - i * 1.3;
            const y = 6 - i * 6;
            return (
              <g key={i}>
                <rect x={-hw + 1.5} y={y - 3.6} width={(hw - 1.5) * 2} height={3.6} fill={PAPER} />
                <path
                  d={`M ${-hw - 3.5} ${y - 3.2} Q ${-hw} ${y - 4.2} ${-hw + 1.5} ${y - 6.2} L ${hw - 1.5} ${y - 6.2} Q ${hw} ${y - 4.2} ${hw + 3.5} ${y - 3.2} Z`}
                  fill={ROOF}
                />
              </g>
            );
          })}
          <path d="M 0 -24 V -31" strokeWidth={1.1} />
          <circle cx={0} cy={-32} r={1.8} fill="#e0bd72" />
        </g>
      );
    }
    case '险地':
      return (
        <g strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={0} cy={6} rx={13} ry={4} fill="#2a1b15" fillOpacity={0.45} />
          <path
            d="M 0 7 L 0 -6 M 0 -2 L -6 -9 M -6 -9 L -9 -8 M -6 -9 L -6 -13 M 0 -6 L 5 -12 M 5 -12 L 9 -12 M 5 -12 L 4 -16"
            stroke="#1f1410"
            strokeWidth={1.4}
            fill="none"
          />
          <path d="M -12 -16 l 2 -1.5 l 2 1.5 M 8 -20 l 2 -1.5 l 2 1.5" stroke="#1f1410" strokeWidth={0.9} fill="none" />
          <circle cx={0} cy={3} r={1.6} fill="#a8321f" />
        </g>
      );
    case '释魔大派':
      return (
        <g stroke={INK} strokeWidth={0.9} strokeLinejoin="round">
          <rect x={-11} y={5} width={22} height={4} fill={PAPER} />
          <rect x={-8} y={1} width={16} height={4} fill={PAPER} />
          <path d="M -8 1 Q -8 -10 0 -10 Q 8 -10 8 1 Z" fill="#f4ecd6" />
          <rect x={-2} y={-14} width={4} height={4} fill={PAPER} />
          <path d="M 0 -14 V -22 M -3 -16 H 3 M -2.4 -18 H 2.4 M -1.8 -20 H 1.8" />
          <path d="M -5 -22 Q 0 -25 5 -22" fill="none" />
          <circle cx={0} cy={-4} r={1.6} fill={LACQ} strokeWidth={0} />
        </g>
      );
    default:
      return <circle r={6} fill={PAPER} stroke={INK} />;
  }
};

/* 原名过长时的舆图题名（仅展示用） */
export const MAP_LABELS: Record<string, [string, string?]> = {
  lijing_village: ['黎泾村', '大黎山'],
  wangyue_lake: ['玉庭', '望月湖'],
  xiuyue_capital: ['越京', '修越仙山'],
  jiangnan_qingxuan: ['青宣城', '江南道'],
  wu_taihu: ['吴国', '四宗九姓'],
  xu_wasteland: ['徐国废土', '北疆'],
  zhao_lianhua: ['莲花寺', '西境 · 赵国'],
};

export function mapLabel(node: MapNode): [string, string | undefined] {
  const o = MAP_LABELS[node.id];
  if (o) return [o[0], o[1]];
  return [node.name, undefined];
}
