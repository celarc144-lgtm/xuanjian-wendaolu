import React, { useState } from 'react';
import { REALM_INDEX, ZIFU_SHENTONG_SLOTS, getDaoById } from '../engine/constants';
import { GameState } from '../engine/types';
import { DAO_CATEGORY_COLOR, Divider, RealmSeal, Seal, SectionTitle, toChineseNum } from '../ui/kit';

interface LineagePanelProps {
  state: GameState;
  onExportSaveCode: () => string;
  onRestartNewGame: () => void;
}

export const LineagePanel: React.FC<LineagePanelProps> = ({
  state,
  onExportSaveCode,
  onRestartNewGame,
}) => {
  const player = state.characters[state.playerId];
  const dao = getDaoById(player.daoId);
  const [copied, setCopied] = useState(false);

  const bloodlineMembers = Object.values(state.characters)
    .filter((c) => c.isPlayerBloodline && c.id !== player.id)
    .sort((a, b) => Number(b.alive) - Number(a.alive) || REALM_INDEX[b.realm] - REALM_INDEX[a.realm]);

  const handleCopy = () => {
    const code = onExportSaveCode();
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 fade-up">
      {/* 左侧：本尊道途神通与密文存录 */}
      <div className="lg:col-span-6 space-y-5">
        <section className="lacquer p-6 space-y-4">
          <SectionTitle
            title={`${dao.name}一脉 · 道途法谱`}
            sub={`第${toChineseNum(state.lineageCount)}代执掌 · 仙基既定，唯修全五神通方可谋金丹`}
            seal={dao.category.slice(0, 1)}
            right={
              <span
                className="text-[12px] tracking-widest"
                style={{ color: DAO_CATEGORY_COLOR[dao.category] || '#c9a45c' }}
              >
                {dao.category}道统
              </span>
            }
          />

          <p className="font-kai text-[13.5px] leading-6 text-[#c6baa0]">{dao.desc}</p>

          <Divider />

          {/* 五神通牌位 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-gold tracking-widest">紫府五神通牌位</span>
              <span className="text-dust">已炼成 {player.shentongCount} / 5</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {dao.classicSpellNames.map((spell, idx) => {
                const unlocked = idx < player.shentongCount;
                return (
                  <div
                    key={spell}
                    className={`py-3.5 px-1.5 border flex flex-col items-center justify-between gap-2 transition ${
                      unlocked
                        ? 'bg-[#261e2b] border-[#ad85c4]/75 shadow-[inset_0_0_16px_rgba(173,133,196,0.18)]'
                        : 'bg-[#120f0c] border-[#c9a45c]/15 opacity-60'
                    }`}
                  >
                    <span className="text-[10px] text-dust tracking-widest">{ZIFU_SHENTONG_SLOTS[idx]}</span>
                    <span
                      className={`vtext font-brush text-[20px] leading-none py-1 ${
                        unlocked ? 'text-[#e3c483]' : 'text-soot'
                      }`}
                    >
                      {spell}
                    </span>
                    <span
                      className={`text-[10px] tracking-widest ${
                        unlocked ? 'text-[#ad85c4]' : 'text-soot'
                      }`}
                    >
                      {unlocked ? '已成' : '未参'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 破境三要物 */}
          <dl className="grid grid-cols-3 gap-2.5 pt-2 text-[12px]">
            <div className="lacquer-flat p-3">
              <dt className="text-[11px] text-dust tracking-widest">法门清浊</dt>
              <dd
                className={`font-semibold mt-1 ${
                  player.qiPurity === 'zaqi' ? 'text-cinnabar-2' : 'text-[#7fae8a]'
                }`}
              >
                {player.qiPurity === 'zaqi' ? '杂气（无望筑基）' : player.qiPurity === 'zhengfa' ? '正统仙法' : '胎息启灵'}
              </dd>
            </div>
            <div className="lacquer-flat p-3">
              <dt className="text-[11px] text-dust tracking-widest">筑基灵物</dt>
              <dd className={`font-semibold mt-1 ${player.hasZhujiItem ? 'text-[#6aa1b4]' : 'text-soot'}`}>
                {player.hasZhujiItem ? '已握于掌中' : '尚未得手'}
              </dd>
            </div>
            <div className="lacquer-flat p-3">
              <dt className="text-[11px] text-dust tracking-widest">紫府求法</dt>
              <dd className={`font-semibold mt-1 ${player.hasZifuMethod ? 'text-[#ad85c4]' : 'text-soot'}`}>
                {player.hasZifuMethod ? '已受真传' : '尚未得手'}
              </dd>
            </div>
          </dl>
        </section>

        {/* 存录密文与转世 */}
        <section className="lacquer p-6 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <Seal text="卷" size={24} outline />
            <h3 className="font-brush text-[22px] text-gold-2 tracking-wider">卷宗存录与转世</h3>
          </div>
          <p className="font-kai text-[13px] text-ash leading-6">
            此世履历随步自动刻录于本机。亦可抄录 Base64 密文存档码与同道共赏，或随时舍弃此身重择门庭（如直选金丹后裔）。
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button onClick={handleCopy} className="btn btn-gold px-4 py-2 text-[13px]">
              {copied ? '密文已抄入剪贴板' : '抄录存档密文'}
            </button>
            <button onClick={onRestartNewGame} className="btn btn-ink px-4 py-2 text-[13px] text-[#e8a898]">
              舍身重开 · 另择门庭
            </button>
          </div>
        </section>
      </div>

      {/* 右侧：宣纸宗谱（血脉与衣钵传人） */}
      <section className="lg:col-span-6 brocade p-3">
        <div className="paper paper-edge p-5 md:p-6 h-full flex flex-col gap-4">
          <div className="flex items-end justify-between gap-2 border-b border-[#5a4530]/30 pb-3">
            <div className="flex items-center gap-3">
              <Seal text="宗谱" size={30} />
              <div>
                <h2 className="font-brush text-[26px] leading-none text-sepia tracking-[0.14em]">
                  {state.dynastyName} · 衣钵谱系
                </h2>
                <p className="font-kai text-[12.5px] text-sepia-2 mt-1">
                  身死道消后，可择在世子嗣或亲传弟子传位，续演同一越国百年棋局
                </p>
              </div>
            </div>
            <span className="font-kai text-[12px] text-sepia-2 shrink-0">
              在世 {bloodlineMembers.filter((m) => m.alive).length} 人
            </span>
          </div>

          <p className="font-kai text-[13px] text-sepia-2 leading-6 border-l-2 border-[#7d2419]/60 pl-3">
            于「江湖博弈」中结道侣诞育灵窍子嗣，或收低阶修士为亲传弟子，皆录入此谱。唯须切记：枝叶愈茂，软肋愈重，莫轻易把未杀绝的同阶逼成亡命死敌。
          </p>

          {bloodlineMembers.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-14 border border-dashed border-[#5a4530]/35 font-kai text-[14px] text-sepia-2">
              <span>谱上尚无血脉子嗣或亲传衣钵</span>
              <span className="text-[12px] mt-1 opacity-80">若此时身陨，唯余一抔黄土与青石碑铭</span>
            </div>
          ) : (
            <ul className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {bloodlineMembers.map((m) => (
                <li
                  key={m.id}
                  className={`p-3.5 border ${
                    m.alive
                      ? 'bg-[#f4ebd4]/85 border-[#5a4530]/40'
                      : 'bg-[#d8c7a3]/60 border-[#5a4530]/25 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Seal
                        text={`第${toChineseNum(m.generation)}`}
                        size={22}
                        outline={!m.alive}
                        color={m.alive ? '#7d2419' : '#5a4530'}
                      />
                      <span className="font-brush text-[22px] text-sepia leading-none">{m.name}</span>
                      <span className="text-[11px] px-1.5 py-[1px] border border-[#5a4530]/45 bg-[#ebe0c5] text-sepia">
                        <RealmSeal realm={m.realm} subStage={m.subStage} qiPurity={m.qiPurity} size="xs" />
                      </span>
                    </div>
                    <span className={`font-kai text-[12px] font-semibold ${m.alive ? 'text-[#2e5a44]' : 'text-[#7d2419]'}`}>
                      {m.alive ? `在世 · ${m.age}/${m.maxAge}岁` : `已故 · ${m.deathReason || '陨落'}`}
                    </span>
                  </div>
                  <div className="font-kai text-[12.5px] text-sepia-2 mt-1.5">
                    灵窍资质 {m.spiritAptitude} · {getDaoById(m.daoId).name}脉 · 性情【{m.personality}】
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
