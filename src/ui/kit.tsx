import React from 'react';
import { REALM_META, formatRealm } from '../engine/constants';
import { MajorRealm } from '../engine/types';

/* ---------------- 境界色谱：石色系，克制而有层次 ---------------- */
export const REALM_INK: Record<MajorRealm, { color: string; filled: boolean }> = {
  taixi: { color: '#a39885', filled: false },
  lianqi: { color: '#7fae8a', filled: false },
  zhuji: { color: '#6aa1b4', filled: false },
  zifu: { color: '#ad85c4', filled: false },
  jindan: { color: '#e0bd72', filled: true },
  daotai: { color: '#d4553a', filled: true },
};

export const RealmSeal: React.FC<{
  realm: MajorRealm;
  subStage: number;
  qiPurity?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}> = ({ realm, subStage, qiPurity, size = 'sm', className = '' }) => {
  const ink = REALM_INK[realm];
  const pad = size === 'xs' ? 'px-1 py-[1px] text-[10px]' : size === 'md' ? 'px-2 py-0.5 text-[13px]' : 'px-1.5 py-[2px] text-[11px]';
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap tracking-wider ${pad} ${className}`}
      style={{
        color: ink.filled ? '#1b140c' : ink.color,
        background: ink.filled ? `linear-gradient(180deg, ${ink.color}, ${ink.color}cc)` : `${ink.color}14`,
        border: `1px solid ${ink.color}${ink.filled ? '' : '88'}`,
        boxShadow: ink.filled ? `0 0 12px ${ink.color}55` : undefined,
        borderRadius: 1,
      }}
    >
      <span
        className="inline-block w-1 h-1 rotate-45"
        style={{ background: ink.filled ? '#1b140c' : ink.color }}
      />
      {formatRealm(realm, subStage, qiPurity)}
    </span>
  );
};

export const realmName = (r: MajorRealm) => REALM_META[r].name;

/* ---------------- 朱印 ---------------- */
export const Seal: React.FC<{
  text: string;
  size?: number;
  outline?: boolean;
  vertical?: boolean;
  className?: string;
  color?: string;
}> = ({ text, size = 22, outline, vertical, className = '', color }) => {
  const chars = text.split('');
  const fs = chars.length <= 1 ? size * 0.68 : chars.length <= 2 ? size * 0.42 : size * 0.34;
  return (
    <span
      className={`${outline ? 'seal-outline' : 'seal'} shrink-0 ${className}`}
      style={{
        width: vertical ? size * 0.72 : size,
        height: size,
        fontSize: fs,
        writingMode: chars.length > 1 && vertical ? 'vertical-rl' : undefined,
        ...(color
          ? outline
            ? { color, borderColor: color }
            : { background: color }
          : {}),
      }}
    >
      {chars.length === 4 && !vertical ? (
        <span className="grid grid-cols-2 gap-[1px] leading-none" style={{ direction: 'rtl' }}>
          {chars.map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </span>
      ) : (
        text
      )}
    </span>
  );
};

/* ---------------- 纹饰分隔线 ---------------- */
export const Divider: React.FC<{ className?: string; tone?: 'gold' | 'sepia' }> = ({ className = '', tone = 'gold' }) => {
  const c = tone === 'gold' ? 'rgba(201,164,92,' : 'rgba(90,69,48,';
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden>
      <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, transparent, ${c}0.5))` }} />
      <svg width="34" height="8" viewBox="0 0 34 8">
        <path d="M0 4 H11 M23 4 H34" stroke={`${c}0.6)`} strokeWidth="1" />
        <rect x="13" y="0.5" width="7" height="7" transform="rotate(45 16.5 4)" fill="none" stroke={`${c}0.8)`} />
        <rect x="15.2" y="2.7" width="2.6" height="2.6" transform="rotate(45 16.5 4)" fill={tone === 'gold' ? '#b33a2a' : '#7d2419'} />
      </svg>
      <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${c}0.5), transparent)` }} />
    </div>
  );
};

/* ---------------- 栏目标题：毛笔题签 ---------------- */
export const SectionTitle: React.FC<{
  title: string;
  sub?: string;
  seal?: string;
  right?: React.ReactNode;
  tone?: 'gold' | 'sepia';
  className?: string;
}> = ({ title, sub, seal, right, tone = 'gold', className = '' }) => (
  <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`}>
    <div className="flex items-center gap-3 min-w-0">
      {seal && <Seal text={seal} size={30} />}
      <div className="min-w-0">
        <h2
          className={`font-brush text-[26px] leading-none tracking-[0.12em] ${
            tone === 'gold' ? 'text-gold-2' : 'text-sepia'
          }`}
        >
          {title}
        </h2>
        {sub && (
          <p className={`font-kai text-[12.5px] mt-1.5 ${tone === 'gold' ? 'text-dust' : 'text-sepia-2'}`}>{sub}</p>
        )}
      </div>
    </div>
    {right}
  </div>
);

/* ---------------- 香篆进度条 ---------------- */
export const Incense: React.FC<{ value: number; color?: string; className?: string }> = ({
  value,
  color = '#c9a45c',
  className = '',
}) => (
  <div className={`incense-track ${className}`}>
    <div
      className="incense-fill"
      style={{
        width: `${Math.max(0, Math.min(100, value))}%`,
        background: `linear-gradient(90deg, ${color}33, ${color})`,
        color,
      }}
    />
  </div>
);

/* ---------------- 菱形灵氛品阶 ---------------- */
export const Pips: React.FC<{ value: number; max?: number; color?: string }> = ({ value, max = 5, color = '#c9a45c' }) => (
  <span className="inline-flex items-center gap-[3px]">
    {Array.from({ length: max }).map((_, i) => (
      <span
        key={i}
        className="inline-block w-[7px] h-[7px] rotate-45"
        style={{
          background: i < value ? color : 'transparent',
          border: `1px solid ${i < value ? color : 'rgba(201,164,92,0.35)'}`,
          boxShadow: i < value ? `0 0 6px ${color}88` : undefined,
        }}
      />
    ))}
  </span>
);

/* ---------------- 中文数字（纪年） ---------------- */
const CN_DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function toChineseNum(n: number): string {
  if (!Number.isFinite(n) || n < 0) return String(n);
  if (n < 10) return CN_DIGITS[n];
  if (n >= 10000) return String(n);
  const units = ['', '十', '百', '千'];
  const s = String(Math.floor(n));
  let out = '';
  let zero = false;
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]);
    const u = units[s.length - 1 - i];
    if (d === 0) {
      zero = true;
      continue;
    }
    if (zero && out) out += '〇';
    zero = false;
    out += CN_DIGITS[d] + u;
  }
  if (out.startsWith('一十')) out = out.slice(1);
  return out;
}

/* ---------------- 五行色 ---------------- */
export const DAO_CATEGORY_COLOR: Record<string, string> = {
  阴阳: '#a9b4c8',
  金德: '#d9c48c',
  木德: '#7fae7a',
  水德: '#6aa1b4',
  火德: '#d4664a',
  土德: '#c09a5a',
  释魔: '#b07fa0',
};
