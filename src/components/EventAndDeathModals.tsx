import React from 'react';
import { formatRealm } from '../engine/constants';
import { GameState } from '../engine/types';
import { Divider, RealmSeal, Seal, toChineseNum } from '../ui/kit';

interface EventModalProps {
  state: GameState;
  onChoose: (choiceId: string) => void;
}

const RISK_INK: Record<string, { color: string; seal: string }> = {
  狠辣: { color: '#9a2e20', seal: '狠' },
  豪赌: { color: '#9a2e20', seal: '赌' },
  体面: { color: '#3b6a7a', seal: '礼' },
  谨守规矩: { color: '#3b6b54', seal: '守' },
  借势: { color: '#9c6b27', seal: '势' },
  屈辱求生: { color: '#5a4530', seal: '忍' },
};

export const EventModal: React.FC<EventModalProps> = ({ state, onChoose }) => {
  const evt = state.activeEvent;
  if (!evt) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#080605]/82 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="max-w-2xl w-full brocade p-2.5 unroll">
        <div className="paper paper-edge p-6 md:p-8 space-y-5">
          {/* 折页抬头 */}
          <div className="flex items-start justify-between gap-4 border-b border-[#5a4530]/35 pb-4">
            <div>
              <div className="font-kai text-[12px] tracking-[0.25em] text-[#7d2419]">{evt.subtitle}</div>
              <h3 className="font-brush text-[30px] leading-tight text-sepia tracking-wider mt-1">{evt.title}</h3>
            </div>
            <Seal
              text={evt.kind === 'retaliation' ? '血仇' : evt.kind === 'patron_order' ? '法旨' : '变故'}
              size={38}
            />
          </div>

          {/* 正文 */}
          <p className="font-kai text-[15.5px] leading-8 text-sepia indent-[2em] bg-[#f6eedb]/70 border border-[#5a4530]/25 p-4">
            {evt.description}
          </p>

          <Divider tone="sepia" />

          {/* 抉择 */}
          <div className="space-y-2.5">
            {evt.choices.map((ch) => {
              const tag = ch.riskTag ? RISK_INK[ch.riskTag] : null;
              return (
                <button
                  key={ch.id}
                  disabled={ch.disabled}
                  onClick={() => onChoose(ch.id)}
                  className="btn-paper w-full text-left p-3.5 transition cursor-pointer flex items-start gap-3"
                >
                  <Seal
                    text={tag?.seal || '决'}
                    size={26}
                    color={tag?.color || '#5a4530'}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[14.5px] text-sepia">{ch.label}</span>
                      {ch.riskTag && (
                        <span
                          className="text-[11px] px-1.5 py-[1px] border shrink-0 tracking-widest"
                          style={{ color: tag?.color, borderColor: `${tag?.color}77` }}
                        >
                          {ch.riskTag}
                        </span>
                      )}
                    </div>
                    <div className="font-kai text-[12.5px] text-sepia-2 mt-1">{ch.hint}</div>
                  </div>
                </button>
              );
            })}
          </div>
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

  const heirs = over.heirIds.map((id) => state.characters[id]).filter((c) => Boolean(c && c.alive));

  return (
    <div className="fixed inset-0 z-50 bg-[#070605]/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-2xl w-full stele p-6 md:p-8 space-y-6 fade-up">
        {/* 青石碑首 */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-3 text-[12px] tracking-[0.35em] text-dust">
            <span>越历{toChineseNum(state.year)}年</span>
            <span>·</span>
            <span className="text-cinnabar-2">大限已至 · 身死道消</span>
          </div>
          <h2 className="font-brush text-4xl engraved tracking-[0.2em]">
            故{over.deadName}之碑
          </h2>
          <div className="text-[13px] text-gold tracking-widest">{over.realmText}</div>
        </div>

        <Divider />

        {/* 碑文 */}
        <p className="font-kai text-[15px] leading-8 engraved indent-[2em] px-4 py-4 bg-black/25 border border-[#514c44]/70">
          {over.epitaph}
        </p>

        {/* CK3 式传位继任 */}
        {heirs.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Seal text="传位" size={26} />
              <span className="font-brush text-[22px] text-gold-2 tracking-wider">
                择一血脉或亲传弟子继任衣钵（续演此界风云）
              </span>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {heirs.map((h) => (
                <button
                  key={h.id}
                  onClick={() => onInherit(h.id)}
                  className="w-full text-left p-3.5 bg-[#1b1916] hover:bg-[#25211c] border border-[#c9a45c]/35 hover:border-gold-2 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-brush text-[22px] text-gold-2 leading-none">{h.name}</span>
                      <RealmSeal realm={h.realm} subStage={h.subStage} qiPurity={h.qiPurity} size="xs" />
                    </div>
                    <div className="font-kai text-[12px] text-ash mt-1">
                      年岁 {h.age}/{h.maxAge} · 灵窍资质 {h.spiritAptitude} · 性情【{h.personality}】 ·{' '}
                      {formatRealm(h.realm, h.subStage, h.qiPurity)}
                    </div>
                  </div>
                  <span className="btn btn-gold px-3.5 py-1.5 text-[12.5px] shrink-0">继任衣钵</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center font-kai text-[13.5px] text-dust py-2">
            此世无子嗣与亲传留世，香火已绝。
          </div>
        )}

        <div className="pt-3 border-t border-[#514c44]/60 flex justify-center">
          <button onClick={onRestart} className="btn btn-ink px-6 py-2.5 text-[14px]">
            转世重开（另择散修 / 望族 / 金丹后裔）
          </button>
        </div>
      </div>
    </div>
  );
};
