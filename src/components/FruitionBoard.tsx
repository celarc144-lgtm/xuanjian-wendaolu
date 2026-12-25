import React from 'react';
import { REALM_META, getDaoById } from '../engine/constants';
import { GameState } from '../engine/types';
import { DAO_CATEGORY_COLOR, Divider, Incense, Seal, SectionTitle } from '../ui/kit';

interface FruitionBoardProps {
  state: GameState;
  onAttemptGoldBreakthrough: (fruitionId: string) => void;
}

const RANK_STYLE: Record<string, { color: string; seal: string }> = {
  正果: { color: '#9c6b27', seal: '正' },
  余位: { color: '#6c4982', seal: '余' },
  闰位: { color: '#3b6a7a', seal: '闰' },
};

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

  const patron = player.patronId ? state.characters[player.patronId] : null;
  const isJindanPiece = Boolean(player.isChosenPiece && patron && patron.realm === 'jindan');

  return (
    <div className="space-y-6 fade-up">
      {/* 宣纸金榜卷首 */}
      <div className="lacquer p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <SectionTitle
            title="大道金性 · 果位天榜"
            sub="紫府只炼五通，无资格占果位；唯入真君棋局为落子，方敢趁诸金丹掣肘叩关求金"
            seal="果位"
          />
        </div>

        <div className="lacquer-flat px-5 py-3.5 shrink-0 grid grid-cols-2 gap-6 text-[12.5px]">
          <div>
            <div className="text-[11px] text-dust tracking-widest">紫府五通</div>
            <div className="font-brush text-[24px] text-[#ad85c4] leading-tight mt-0.5">
              {player.shentongCount} / 5
            </div>
          </div>
          <div>
            <div className="text-[11px] text-dust tracking-widest">真君落子资格</div>
            <div className={`font-semibold mt-1.5 ${isJindanPiece ? 'text-gold-2' : 'text-cinnabar-2'}`}>
              {isJindanPiece ? `已钦点（${patron?.name}）` : '尚未入法眼'}
            </div>
          </div>
        </div>
      </div>

      {/* 果位天榜（宣纸金榜牌位） */}
      <div className="brocade p-3 md:p-4">
        <div className="paper paper-edge p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#5a4530]/30 pb-3">
            <div className="flex items-center gap-3">
              <Seal text="金榜" size={30} />
              <div>
                <h3 className="font-brush text-[26px] leading-none text-sepia tracking-[0.15em]">
                  天下果位名录（正果 · 余位 · 闰位）
                </h3>
                <p className="font-kai text-[12.5px] text-sepia-2 mt-1">
                  果位既占则如天道锁死；唯空悬余位、闰位，或真君坐化腾出正果，方见一线生机
                </p>
              </div>
            </div>
            <span className="font-kai text-[12px] text-sepia-2">
              空悬 {state.fruitions.filter((f) => !f.holderId).length} / 共 {state.fruitions.length} 席
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {state.fruitions.map((seat) => {
              const dao = getDaoById(seat.daoId);
              const occupied = Boolean(seat.holderId);
              const rStyle = RANK_STYLE[seat.rank] || RANK_STYLE['正果'];
              return (
                <div
                  key={seat.id}
                  className={`p-4 border transition flex flex-col justify-between ${
                    occupied
                      ? 'bg-[#e6d7b7]/75 border-[#5a4530]/35'
                      : 'bg-[#f4ebd4] border-[#7d2419]/60 shadow-[inset_0_0_0_2px_rgba(125,36,25,0.12)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-brush text-[21px] text-sepia leading-tight tracking-wider">
                          {seat.name}
                        </div>
                        <div className="text-[11.5px] text-sepia-2 mt-0.5">
                          道途：{dao.name}（{dao.category}）
                        </div>
                      </div>
                      <Seal text={rStyle.seal} size={24} color={rStyle.color} />
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#5a4530]/20 text-[12.5px]">
                      {occupied ? (
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sepia-2">执掌真君</span>
                          <span className="font-semibold text-sepia">
                            {seat.holderName}
                            <span className="text-[11px] text-sepia-2 font-normal ml-1">· {seat.factionName}</span>
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[#7d2419] font-semibold">
                          <span>果位空悬</span>
                          <span className="font-kai text-[12px]">可借真君暗棋谋夺</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {!occupied && canTryGold && (
                    <button
                      onClick={() => onAttemptGoldBreakthrough(seat.id)}
                      className="btn btn-cinnabar w-full py-2 mt-3 text-[13px]"
                    >
                      借靠山大势 · 叩关求此金性
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 诸位金丹真君暗中棋局 */}
      <section className="lacquer p-6 space-y-4">
        <SectionTitle
          title="云端棋局 · 诸真君暗斗"
          sub="棋局愈烈，真君愈急需紫府充当刀刃，亦愈难腾手截杀敌派求金者"
          seal="棋局"
        />

        <Divider />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {state.jindanSchemes.map((sch) => {
            const inst = state.characters[sch.instigatorId];
            const rival = state.characters[sch.rivalJindanId];
            const dao = getDaoById(sch.daoId);
            const intenseColor =
              sch.intensity === '将崩'
                ? '#d4553a'
                : sch.intensity === '白热'
                  ? '#e0bd72'
                  : sch.intensity === '试探'
                    ? '#ad85c4'
                    : '#7fae8a';
            return (
              <div key={sch.id} className="lacquer-flat p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-brush text-[20px] text-gold-2 leading-tight tracking-wider">{sch.title}</h4>
                    <span
                      className="text-[11px] px-2 py-[1px] border shrink-0 tracking-widest"
                      style={{ color: intenseColor, borderColor: `${intenseColor}66` }}
                    >
                      {sch.intensity}
                    </span>
                  </div>

                  <div className="text-[12px] text-gold flex items-center gap-2">
                    <span>
                      {inst?.name}（{inst ? REALM_META[inst.realm].name : ''}）
                    </span>
                    <span className="text-cinnabar-2 font-brush text-sm">对弈</span>
                    <span>{rival?.name}</span>
                  </div>

                  <div className="text-[11px]" style={{ color: DAO_CATEGORY_COLOR[dao.category] || '#c9a45c' }}>
                    牵涉道统：{dao.name}一脉
                  </div>

                  <p className="font-kai text-[13px] text-[#bfb39a] leading-6">{sch.desc}</p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#c9a45c]/12">
                  <div className="flex justify-between text-[11px] text-dust">
                    <span>棋势激化</span>
                    <span className="tabular-nums text-gold">{sch.progress}%</span>
                  </div>
                  <Incense value={sch.progress} color={intenseColor} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
