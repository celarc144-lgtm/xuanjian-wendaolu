import React, { useState } from 'react';
import { BookMarked, Check, Copy, Download, Sparkles, Users } from 'lucide-react';
import { REALM_INDEX, REALM_META, ZIFU_SHENTONG_SLOTS, formatRealm, getDaoById } from '../engine/constants';
import { GameState } from '../engine/types';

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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 左侧：本尊道途、原著五神通与关键宝物 */}
      <div className="lg:col-span-6 space-y-5">
        <div className="ink-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-cn text-lg font-bold text-[#f5e3b6] flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-[#d4a853]" />
              本尊道途 · {dao.name}一脉
            </h2>
            <span className="text-xs text-[#9b9382]">第 {state.lineageCount} 代执掌</span>
          </div>

          <p className="text-xs text-[#aaa18e] leading-relaxed">{dao.desc}</p>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#d4a853]">
              紫府五神通谱（修全五道方可借金丹棋局求金 · 当前 {player.shentongCount}/5）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {dao.classicSpellNames.map((spell, idx) => {
                const unlocked = idx < player.shentongCount;
                return (
                  <div
                    key={spell}
                    className={`rounded-xl p-2.5 border text-center ${
                      unlocked
                        ? 'bg-violet-950/60 border-violet-400/60 text-violet-100'
                        : 'bg-[#0e131b] border-[#d4a853]/15 text-[#6d675b]'
                    }`}
                  >
                    <div className="text-[10px] opacity-75">{ZIFU_SHENTONG_SLOTS[idx]}</div>
                    <div className="font-serif-cn font-bold text-sm mt-0.5">{spell}</div>
                    <div className="text-[10px] mt-1">{unlocked ? '已炼成' : '未参悟'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-2 text-xs">
            <div className="rounded-xl bg-[#0e131b] p-3 border border-[#d4a853]/15">
              <div className="text-[#877f70]">正法 / 杂气</div>
              <div className={`font-bold mt-1 ${player.qiPurity === 'zaqi' ? 'text-rose-400' : 'text-emerald-300'}`}>
                {player.qiPurity === 'zaqi' ? '杂气（无望筑基）' : player.qiPurity === 'zhengfa' ? '正统仙法' : '胎息启灵'}
              </div>
            </div>
            <div className="rounded-xl bg-[#0e131b] p-3 border border-[#d4a853]/15">
              <div className="text-[#877f70]">筑基灵物</div>
              <div className={`font-bold mt-1 ${player.hasZhujiItem ? 'text-sky-300' : 'text-[#7b7466]'}`}>
                {player.hasZhujiItem ? '已握在手' : '未获取'}
              </div>
            </div>
            <div className="rounded-xl bg-[#0e131b] p-3 border border-[#d4a853]/15">
              <div className="text-[#877f70]">紫府求法</div>
              <div className={`font-bold mt-1 ${player.hasZifuMethod ? 'text-violet-300' : 'text-[#7b7466]'}`}>
                {player.hasZifuMethod ? '已得真传' : '未获取'}
              </div>
            </div>
          </div>
        </div>

        {/* 存档分享与转世重开 */}
        <div className="ink-panel rounded-2xl p-5 space-y-3">
          <div className="text-sm font-serif-cn font-bold text-[#edd9ac] flex items-center gap-2">
            <Download className="w-4 h-4 text-[#d4a853]" />
            存档码分享 / 重开新人生
          </div>
          <p className="text-xs text-[#938b7c]">
            游戏每一步均自动保存在浏览器本地。你可以随时复制 Base64 存档码发给朋友或换设备导入，也可直接重开体验其他出身（例如金丹后裔）。
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl bg-[#1a2230] hover:bg-[#232e42] border border-[#d4a853]/35 text-[#f2dfaf] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '存档码已复制到剪贴板！' : '复制当前存档码'}
            </button>
            <button
              onClick={onRestartNewGame}
              className="px-4 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-rose-200 text-xs font-medium cursor-pointer"
            >
              放弃此世 · 转世重选出身
            </button>
          </div>
        </div>
      </div>

      {/* 右侧：CK3 式血脉与衣钵传人谱系 */}
      <div className="lg:col-span-6 ink-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-cn text-lg font-bold text-[#f5e3b6] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#d4a853]" />
            血脉与亲传衣钵（身后可传位人选）
          </h2>
          <span className="text-xs text-[#9c9484]">名号：{state.dynastyName}</span>
        </div>

        <div className="rounded-xl bg-[#0f141c] border border-[#d4a853]/20 p-3.5 text-xs text-[#aba28f] flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-[#d4a853] shrink-0 mt-0.5" />
          <span>
            在【江湖博弈】中与同阶/下阶修士结为道侣延绵子嗣，或收低阶修士为亲传弟子，皆会纳入下方谱系。
            待你寿尽坐化或意外陨落时，即可择一活着的后辈<strong className="text-[#f3dfa9]">传位续演</strong>！
            （但注意：后辈越多，你的家业软肋越重，越要防备没杀绝的亡命死敌！）
          </span>
        </div>

        {bloodlineMembers.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#807869] border border-dashed border-[#d4a853]/20 rounded-xl">
            当前尚无血脉子嗣或亲传弟子。若此时身陨，只能结算碑铭转世重开。
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {bloodlineMembers.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl border ${
                  m.alive
                    ? 'bg-[#141b26] border-[#d4a853]/25'
                    : 'bg-[#101318] border-zinc-700/40 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-serif-cn font-bold text-base text-[#f5e6c2]">{m.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${REALM_META[m.realm].badgeClass}`}>
                      {formatRealm(m.realm, m.subStage, m.qiPurity)}
                    </span>
                    <span className="text-[11px] text-[#9b9382]">第 {m.generation} 代</span>
                  </div>
                  <span className={`text-xs ${m.alive ? 'text-emerald-300' : 'text-rose-400'}`}>
                    {m.alive ? `在世（${m.age}/${m.maxAge}岁）` : `已故（${m.deathReason || '陨落'}）`}
                  </span>
                </div>
                <div className="text-xs text-[#9c9484] mt-1">
                  灵窍资质：{m.spiritAptitude} · 道途：{getDaoById(m.daoId).name} · 性格：{m.personality}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
