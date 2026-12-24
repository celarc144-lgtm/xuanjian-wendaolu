import React from 'react';
import { Crown, Flame, Scale, Sparkles } from 'lucide-react';
import { REALM_META, getDaoById } from '../engine/constants';
import { GameState } from '../engine/types';

interface FruitionBoardProps {
  state: GameState;
  onAttemptGoldBreakthrough: (fruitionId: string) => void;
}

export const FruitionBoard: React.FC<FruitionBoardProps> = ({
  state,
  onAttemptGoldBreakthrough,
}) => {
  const player = state.characters[state.playerId];
  const canTryGold =
    player.realm === 'zifu' &&
    player.subStage === 4 &&
    player.cultivation >= 100 &&
    player.shentongCount >= 5;

  const rankBadge = (rank: string) => {
    if (rank === '正果') return 'bg-amber-950/90 text-amber-300 border-amber-400/60';
    if (rank === '余位') return 'bg-violet-950/90 text-violet-300 border-violet-400/50';
    return 'bg-sky-950/90 text-sky-300 border-sky-400/50';
  };

  return (
    <div className="space-y-5">
      {/* 顶部世界观铁律提示 */}
      <div className="ink-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif-cn text-xl font-bold text-[#f5e3b6] flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#d4a853]" />
            大道金性 · 果位天榜（唯金丹真君可证）
          </h2>
          <p className="text-xs text-[#a9a08d] leading-relaxed max-w-3xl">
            紫府只修五门神通，无资格占果位。唯炼神圆满、修全五通，并成为某位金丹大人物棋盘上的「正式落子」，
            方可在诸位真君互相掣肘的缝隙里，搏一席空悬的<strong className="text-violet-300">余位</strong>、
            <strong className="text-sky-300">闰位</strong>乃至真君陨落腾出的<strong className="text-amber-300">正果</strong>！
          </p>
        </div>
        <div className="shrink-0 rounded-xl bg-[#0e131b] border border-[#d4a853]/25 px-4 py-3 text-xs space-y-1">
          <div className="text-[#968e7e]">当前求金前置</div>
          <div className="text-[#efe2c4]">
            紫府神通：<span className="text-violet-300 font-bold">{player.shentongCount} / 5</span>
          </div>
          <div className="text-[#efe2c4]">
            金丹落子身份：
            {player.isChosenPiece && player.patronId && state.characters[player.patronId]?.realm === 'jindan' ? (
              <span className="text-amber-300 font-bold">已钦点（{state.characters[player.patronId].name}）</span>
            ) : (
              <span className="text-rose-300">尚未获真君钦点</span>
            )}
          </div>
        </div>
      </div>

      {/* 果位天榜网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {state.fruitions.map((seat) => {
          const dao = getDaoById(seat.daoId);
          const occupied = Boolean(seat.holderId);
          return (
            <div
              key={seat.id}
              className={`rounded-2xl p-4 border transition ${
                occupied
                  ? 'bg-[#131822] border-[#d4a853]/20'
                  : 'bg-gradient-to-br from-[#1d1830] to-[#121722] border-violet-400/40 shadow-[0_0_20px_rgba(164,120,255,0.1)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-serif-cn text-base font-bold text-[#f7e7c2]">{seat.name}</div>
                  <div className="text-[11px] text-[#9b9382] mt-0.5">
                    道途：{dao.name}（{dao.category}）
                  </div>
                </div>
                <span className={`text-[11px] px-2 py-0.5 rounded border ${rankBadge(seat.rank)}`}>
                  {seat.rank}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-[#d4a853]/15 flex items-center justify-between text-xs">
                {occupied ? (
                  <div>
                    <span className="text-[#8a8272]">执掌真君：</span>
                    <span className="text-amber-200 font-semibold">{seat.holderName}</span>
                    <span className="text-[#8a8272] ml-1.5">({seat.factionName})</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>果位空悬 · 可借金丹棋局谋夺！</span>
                  </div>
                )}
              </div>

              {!occupied && canTryGold && (
                <button
                  onClick={() => onAttemptGoldBreakthrough(seat.id)}
                  className="mt-3 w-full py-2 rounded-lg bg-gradient-to-r from-amber-600/80 to-violet-600/80 hover:brightness-110 text-white text-xs font-bold cursor-pointer transition"
                >
                  借靠山大势 · 叩关求此金性！
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* 诸位金丹大人物暗中棋局 */}
      <div className="ink-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-cn text-lg font-bold text-[#f3e1b4] flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#d4a853]" />
            诸位金丹真君 · 越国与江南暗棋
          </h3>
          <span className="text-xs text-[#958d7d]">棋局越白热，真君越急需紫府落子，求金窗口越大</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {state.jindanSchemes.map((sch) => {
            const inst = state.characters[sch.instigatorId];
            const rival = state.characters[sch.rivalJindanId];
            return (
              <div
                key={sch.id}
                className="rounded-xl bg-[#10151e] border border-[#d4a853]/20 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-serif-cn font-bold text-sm text-[#f4e5c0]">{sch.title}</div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded border ${
                      sch.intensity === '将崩'
                        ? 'bg-rose-950 text-rose-300 border-rose-500/50'
                        : sch.intensity === '白热'
                          ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                          : 'bg-[#1b2230] text-[#b4ab98] border-[#d4a853]/20'
                    }`}
                  >
                    {sch.intensity}
                  </span>
                </div>
                <div className="text-[11px] text-amber-200/80 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    {inst?.name}（{inst ? REALM_META[inst.realm].name : ''}） ⚔ {rival?.name}
                  </span>
                </div>
                <p className="text-xs text-[#9c9483] leading-relaxed">{sch.desc}</p>
                <div className="pt-1">
                  <div className="flex justify-between text-[10px] text-[#847c6d] mb-1">
                    <span>棋局激化度</span>
                    <span>{sch.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1c2330] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#d4a853] to-rose-500 transition-all"
                      style={{ width: `${sch.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
