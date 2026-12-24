import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Gift,
  HeartHandshake,
  Shield,
  Skull,
  Swords,
  UserCheck,
  Users,
} from 'lucide-react';
import { REALM_INDEX, REALM_META, formatRealm, getDaoById } from '../engine/constants';
import { getMapNode } from '../engine/mapData';
import { SocialActionType } from '../engine/simulation';
import { Character, GameState } from '../engine/types';

interface SocialPanelProps {
  state: GameState;
  initialSelectedNpcId: string | null;
  onSocialAction: (targetId: string, kind: SocialActionType) => void;
}

type FilterMode = 'local' | 'same_tier' | 'high_ups' | 'relations';

export const SocialPanel: React.FC<SocialPanelProps> = ({
  state,
  initialSelectedNpcId,
  onSocialAction,
}) => {
  const player = state.characters[state.playerId];
  const pIdx = REALM_INDEX[player.realm];

  const [filter, setFilter] = useState<FilterMode>(initialSelectedNpcId ? 'relations' : 'local');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedNpcId);

  const allNpcs = useMemo(
    () => Object.values(state.characters).filter((c) => c.alive && c.id !== player.id),
    [state.characters, player.id]
  );

  const filteredNpcs = useMemo(() => {
    let list: Character[] = [];
    if (filter === 'local') {
      list = allNpcs.filter((c) => c.locationId === player.locationId);
    } else if (filter === 'same_tier') {
      list = allNpcs.filter((c) => Math.abs(REALM_INDEX[c.realm] - pIdx) <= 1 && REALM_INDEX[c.realm] <= Math.max(1, pIdx));
    } else if (filter === 'high_ups') {
      list = allNpcs.filter((c) => REALM_INDEX[c.realm] >= Math.max(2, pIdx + 1));
    } else {
      list = allNpcs.filter((c) => Boolean(player.relations[c.id]) || c.id === player.patronId || c.id === selectedId);
    }
    if (selectedId && !list.some((c) => c.id === selectedId)) {
      const target = state.characters[selectedId];
      if (target && target.alive && target.id !== player.id) list = [target, ...list];
    }
    return list.sort((a, b) => REALM_INDEX[b.realm] - REALM_INDEX[a.realm] || b.combatPower - a.combatPower);
  }, [allNpcs, filter, pIdx, player.locationId, player.relations, player.patronId, selectedId, state.characters]);

  const activeNpc =
    (selectedId && state.characters[selectedId]?.alive ? state.characters[selectedId] : filteredNpcs[0]) || null;

  const renderDetail = (npc: Character) => {
    const tIdx = REALM_INDEX[npc.realm];
    const diff = tIdx - pIdx;
    const rel = player.relations[npc.id];
    const patron = npc.patronId ? state.characters[npc.patronId] : null;
    const node = getMapNode(npc.locationId);
    const cannotSchemeHighUp = diff >= 2 || (tIdx >= 3 && diff >= 1);
    const isMyPatron = player.patronId === npc.id;

    // 统计在此上修门下跟你抢名额的同阶竞争者
    const sameTierRivals =
      diff >= 1
        ? allNpcs.filter((c) => c.patronId === npc.id && REALM_INDEX[c.realm] === pIdx)
        : [];

    return (
      <div className="ink-panel rounded-2xl p-5 space-y-4">
        {/* 头部信息 */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#d4a853]/20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif-cn text-2xl font-bold text-[#f7e7c2]">{npc.name}</h3>
              <span className={`text-xs px-2 py-0.5 rounded border ${REALM_META[npc.realm].badgeClass}`}>
                {formatRealm(npc.realm, npc.subStage, npc.qiPurity)}
              </span>
              {rel && (
                <span
                  className={`text-xs px-2 py-0.5 rounded border ${
                    rel.type === '亡命死敌'
                      ? 'bg-rose-950 text-rose-300 border-rose-500/60'
                      : rel.type === '靠山' || rel.type === '师尊'
                        ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                        : 'bg-[#1a2230] text-[#d9ceb5] border-[#d4a853]/25'
                  }`}
                >
                  {rel.type}
                </span>
              )}
            </div>
            <div className="text-xs text-[#aba28f] mt-1">
              {npc.title} · {getDaoById(npc.daoId).name}一脉 · 性格【{npc.personality}】 · 驻留：{node.name}
            </div>
          </div>
          <div className="text-right text-xs text-[#9c9484]">
            <div>
              年岁：{npc.age} / {npc.maxAge}
            </div>
            <div className="mt-0.5">
              靠山：{patron ? `${patron.name}（${REALM_META[patron.realm].name}）` : '无（孤身/自立）'}
            </div>
          </div>
        </div>

        {/* 核威慑与软肋面板（最核心的玄鉴潜规则可视化！） */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#0f141c] p-3 border border-[#d4a853]/15">
            <div className="text-[#888070]">好感态度</div>
            <div
              className={`text-base font-bold mt-1 ${
                (rel?.favor || 0) >= 30
                  ? 'text-emerald-300'
                  : (rel?.favor || 0) <= -30
                    ? 'text-rose-400'
                    : 'text-[#e8ddc4]'
              }`}
            >
              {rel ? rel.favor : 0}
            </div>
          </div>
          <div className="rounded-xl bg-[#0f141c] p-3 border border-[#d4a853]/15">
            <div className="text-[#888070]">家业软肋</div>
            <div className="text-base font-bold mt-1 text-[#e8ddc4]">
              {npc.familySoftSpot === 0 ? (
                <span className="text-rose-400">0（光脚！）</span>
              ) : (
                `${npc.familySoftSpot}`
              )}
            </div>
          </div>
          <div className="rounded-xl bg-[#0f141c] p-3 border border-[#d4a853]/15">
            <div className="text-[#888070]">同阶威慑</div>
            <div className="text-base font-bold mt-1 text-violet-300">{npc.deterrence}</div>
          </div>
          <div className="rounded-xl bg-[#0f141c] p-3 border border-[#d4a853]/15">
            <div className="text-[#888070]">伤势 / 神通</div>
            <div className="text-base font-bold mt-1 text-[#e8ddc4]">
              {npc.injury}% / {npc.realm === 'zifu' || npc.realm === 'jindan' ? `${npc.shentongCount}神通` : '未炼神'}
            </div>
          </div>
        </div>

        {/* 人物简评与阶层铁律提示 */}
        <div className="rounded-xl bg-[#101620] border border-[#d4a853]/15 p-3.5 text-xs text-[#b8af9c] space-y-1.5">
          {npc.bio.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {npc.familySoftSpot === 0 && tIdx >= 2 && (
            <p className="text-rose-300 flex items-center gap-1.5 pt-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              此人乃光脚无牵挂的{REALM_META[npc.realm].name}！若无十成把握一击绝杀，切勿往死里逼他，否则你家后辈往后寸步难行！
            </p>
          )}
          {diff >= 1 && sameTierRivals.length > 0 && (
            <p className="text-amber-300/90 flex items-center gap-1.5 pt-1">
              <Crown className="w-3.5 h-3.5 shrink-0" />
              其门下已有 {sameTierRivals.length} 名与你同阶的竞争者（
              {sameTierRivals.map((r) => r.name).join('、')}）正在争抢垂青与落子名额！
            </p>
          )}
        </div>

        {/* 行动操作区（严格按阶层规则分化！） */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#d4a853] tracking-wider">交涉与博弈手段（耗 1 行动力）</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => onSocialAction(npc.id, 'befriend')}
              className="p-3 rounded-xl bg-[#17202e] hover:bg-[#1f2b3d] border border-[#d4a853]/25 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#f3e3bd]">
                <Gift className="w-4 h-4 text-[#d4a853]" />
                拜山递礼 · 讲体面往来
              </div>
              <div className="text-[11px] text-[#9b9383] mt-1">
                备灵石厚礼拜会，刷好感、维系修仙界体面。
              </div>
            </button>

            {diff >= 1 && (
              <button
                onClick={() => onSocialAction(npc.id, 'kneel_patron')}
                className="p-3 rounded-xl bg-amber-950/45 hover:bg-amber-900/55 border border-amber-500/45 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-200">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  {isMyPatron ? '跪求钦点 · 争正式落子位' : '递投名状 · 挤破头求当门下'}
                </div>
                <div className="text-[11px] text-amber-200/75 mt-1">
                  {isMyPatron
                    ? `当前垂青 ${player.patronFavor}，挤掉同阶方可得真君/真人钦点！`
                    : '给上修当狗不是施舍，人家看不看得上还得看你价值与好感！'}
                </div>
              </button>
            )}

            {isMyPatron && (
              <button
                onClick={() => onSocialAction(npc.id, 'ask_favor')}
                className="p-3 rounded-xl bg-emerald-950/45 hover:bg-emerald-900/55 border border-emerald-500/40 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-200">
                  <Crown className="w-4 h-4 text-emerald-400" />
                  叩首求赏（正法 / 筑基灵物 / 紫府求法）
                </div>
                <div className="text-[11px] text-emerald-200/75 mt-1">
                  消耗靠山垂青，求上修从指缝漏出破境机缘或灵石。
                </div>
              </button>
            )}

            {diff <= 0 && (
              <button
                onClick={() => onSocialAction(npc.id, 'marry_or_disciple')}
                className="p-3 rounded-xl bg-[#1d1c2f] hover:bg-[#262540] border border-violet-500/35 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-violet-200">
                  <HeartHandshake className="w-4 h-4 text-violet-400" />
                  {diff < 0 || npc.gender === player.gender
                    ? '收为亲传弟子（纳入传位谱系）'
                    : rel?.type === '道侣'
                      ? '共修延嗣（诞育灵窍后人）'
                      : '提亲结为道侣（开枝散叶）'}
                </div>
                <div className="text-[11px] text-violet-200/75 mt-1">
                  绵延血脉可身后传位；但也会增加家业软肋！
                </div>
              </button>
            )}

            {/* 狠辣同阶博弈：遇到紫府以上高阶直接锁死！ */}
            <button
              disabled={cannotSchemeHighUp}
              onClick={() => onSocialAction(npc.id, 'sabotage')}
              className={`p-3 rounded-xl border text-left transition ${
                cannotSchemeHighUp
                  ? 'bg-[#12151c] border-zinc-700/40 opacity-55 cursor-not-allowed'
                  : 'bg-orange-950/35 hover:bg-orange-900/45 border-orange-500/40 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-orange-200">
                <Swords className="w-4 h-4 text-orange-400" />
                暗中排挤 · 踩压抢功
              </div>
              <div className="text-[11px] text-orange-200/75 mt-1">
                {cannotSchemeHighUp
                  ? tIdx >= 4
                    ? '铁律禁行：金丹视紫府如犬马，绝无算计资格！'
                    : '铁律禁行：紫府命神通一念改意志，筑基岂敢造次！'
                  : '截胡同阶差事功劳、败坏其上修垂青，踩着对手上位。'}
              </div>
            </button>

            <button
              disabled={cannotSchemeHighUp}
              onClick={() => onSocialAction(npc.id, 'ambush')}
              className={`p-3 rounded-xl border text-left transition ${
                cannotSchemeHighUp
                  ? 'bg-[#12151c] border-zinc-700/40 opacity-55 cursor-not-allowed'
                  : 'bg-rose-950/45 hover:bg-rose-900/55 border-rose-500/45 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-rose-200">
                <Skull className="w-4 h-4 text-rose-400" />
                痛下杀手 · 伏杀灭口
              </div>
              <div className="text-[11px] text-rose-200/75 mt-1">
                {cannotSchemeHighUp
                  ? '铁律禁行：跨大境界出手等同找死，请先隐忍低头。'
                  : '高危警示：若未能一击绝杀令其遁走，必化作亡命死敌屠你后辈！'}
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 左侧人物名录 */}
      <div className="lg:col-span-5 ink-panel rounded-2xl p-4 flex flex-col space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'local', label: '当地修士' },
            { id: 'same_tier', label: '同阶与下阶' },
            { id: 'high_ups', label: '上修 / 大人物' },
            { id: 'relations', label: '人脉与死敌' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as FilterMode)}
              className={`px-3 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#d4a853]/20 border-[#d4a853] text-[#f6e3b6]'
                  : 'bg-[#111620] border-[#d4a853]/15 text-[#9d9483] hover:text-[#e1d5bc]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {filteredNpcs.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#7e7769]">此筛选下暂无修士。</div>
          ) : (
            filteredNpcs.map((npc) => {
              const rel = player.relations[npc.id];
              const active = activeNpc?.id === npc.id;
              return (
                <button
                  key={npc.id}
                  onClick={() => setSelectedId(npc.id)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    active
                      ? 'bg-[#212939] border-[#d4a853]'
                      : 'bg-[#121721] border-[#d4a853]/15 hover:border-[#d4a853]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-sm text-[#f4e7c6] truncate">{npc.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${REALM_META[npc.realm].badgeClass}`}>
                        {formatRealm(npc.realm, npc.subStage, npc.qiPurity)}
                      </span>
                    </div>
                    {rel && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          rel.type === '亡命死敌'
                            ? 'bg-rose-950 text-rose-300'
                            : rel.type === '靠山'
                              ? 'bg-amber-950 text-amber-300'
                              : 'bg-[#1c2330] text-[#b9b09c]'
                        }`}
                      >
                        {rel.type} {rel.favor >= 0 ? `+${rel.favor}` : rel.favor}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#958d7d] mt-1">
                    <span className="truncate">{npc.title}</span>
                    <span className="shrink-0 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-violet-400/70" />
                      威慑 {npc.deterrence}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 右侧人物交涉详情 */}
      <div className="lg:col-span-7">
        {activeNpc ? (
          renderDetail(activeNpc)
        ) : (
          <div className="ink-panel rounded-2xl p-10 text-center text-sm text-[#8a8272] flex flex-col items-center gap-2">
            <Users className="w-8 h-8 text-[#d4a853]/40" />
            <span>请从左侧选择一名修士查看其背景、软肋与博弈手段。</span>
          </div>
        )}
      </div>
    </div>
  );
};
