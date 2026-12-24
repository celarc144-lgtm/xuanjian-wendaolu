import React from 'react';
import { AlertOctagon, Crown, RotateCcw, ScrollText, Users } from 'lucide-react';
import { REALM_META, formatRealm } from '../engine/constants';
import { GameState } from '../engine/types';

interface EventModalProps {
  state: GameState;
  onChoose: (choiceId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ state, onChoose }) => {
  const evt = state.activeEvent;
  if (!evt) return null;

  const tagStyle = (tag?: string) => {
    if (tag === '狠辣' || tag === '豪赌') return 'bg-rose-950/90 text-rose-300 border-rose-500/50';
    if (tag === '体面' || tag === '谨守规矩') return 'bg-sky-950/90 text-sky-300 border-sky-500/50';
    if (tag === '借势') return 'bg-amber-950/90 text-amber-300 border-amber-500/50';
    return 'bg-zinc-900 text-zinc-300 border-zinc-600/50';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-2xl w-full ink-panel rounded-2xl p-6 space-y-5 border-[#d4a853]/45 shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
        <div className="space-y-1 border-b border-[#d4a853]/20 pb-3.5">
          <div className="flex items-center gap-2 text-xs text-[#d4a853] tracking-widest">
            <ScrollText className="w-4 h-4" />
            <span>{evt.subtitle}</span>
          </div>
          <h3 className="font-serif-cn text-2xl font-bold text-[#f7e7c2]">{evt.title}</h3>
        </div>

        <p className="text-sm text-[#d6ccb7] leading-relaxed bg-[#0d1118] p-4 rounded-xl border border-[#d4a853]/15">
          {evt.description}
        </p>

        <div className="space-y-2.5">
          {evt.choices.map((ch) => (
            <button
              key={ch.id}
              disabled={ch.disabled}
              onClick={() => onChoose(ch.id)}
              className="w-full text-left p-4 rounded-xl bg-[#161e2b] hover:bg-[#1f2a3c] border border-[#d4a853]/25 hover:border-[#d4a853]/70 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-[#f5e6c3]">{ch.label}</span>
                {ch.riskTag && (
                  <span className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${tagStyle(ch.riskTag)}`}>
                    {ch.riskTag}
                  </span>
                )}
              </div>
              <div className="text-xs text-[#9b9382] mt-1">{ch.hint}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface DeathModalProps {
  state: GameState;
  onInherit: (heirId: string) => void;
  onRestart: () => void;
}

export const DeathModal: React.FC<DeathModalProps> = ({ state, onInherit, onRestart }) => {
  const over = state.gameOver;
  if (!over) return null;

  const heirs = over.heirIds
    .map((id) => state.characters[id])
    .filter((c) => Boolean(c && c.alive));

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="max-w-2xl w-full ink-panel rounded-2xl p-6 md:p-8 space-y-5 border-rose-500/40">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs text-rose-400 tracking-[0.2em]">
            <AlertOctagon className="w-4 h-4" />
            <span>大限已至 · 身死道消</span>
          </div>
          <h2 className="font-serif-cn text-3xl font-black text-[#f5e5c0]">
            {over.deadName} · {over.realmText}
          </h2>
          <p className="text-sm text-[#bfb6a2] leading-relaxed bg-[#0c1017] p-4 rounded-xl border border-[#d4a853]/20 text-left">
            {over.epitaph}
          </p>
        </div>

        {heirs.length > 0 ? (
          <div className="space-y-3">
            <div className="text-sm font-serif-cn font-bold text-[#f2dfaf] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#d4a853]" />
              择定血脉子嗣 / 亲传弟子传位（续演同一越国江湖！）
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {heirs.map((h) => (
                <button
                  key={h.id}
                  onClick={() => onInherit(h.id)}
                  className="w-full text-left p-3.5 rounded-xl bg-[#18202e] hover:bg-[#232e42] border border-[#d4a853]/35 hover:border-[#d4a853] transition flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif-cn font-bold text-base text-[#f6e7c4]">{h.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${REALM_META[h.realm].badgeClass}`}>
                        {formatRealm(h.realm, h.subStage, h.qiPurity)}
                      </span>
                    </div>
                    <div className="text-xs text-[#9c9484] mt-0.5">
                      年岁 {h.age}/{h.maxAge} · 资质 {h.spiritAptitude} · 性格【{h.personality}】
                    </div>
                  </div>
                  <span className="text-xs px-3 py-1.5 rounded-lg bg-[#d4a853] text-[#11151d] font-bold flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    传位继任
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center text-xs text-[#9a9282] py-2">
            此世无血脉子嗣与亲传弟子留世，衣钵已断。
          </div>
        )}

        <div className="pt-2 border-t border-[#d4a853]/20 flex justify-center">
          <button
            onClick={onRestart}
            className="px-6 py-2.5 rounded-xl bg-[#1c2433] hover:bg-[#273247] border border-[#d4a853]/40 text-[#f3e1b4] text-sm font-medium flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            转世重开（可任选散修 / 望族 / 金丹后裔）
          </button>
        </div>
      </div>
    </div>
  );
};
