import React, { useMemo, useState } from 'react';
import { REALM_INDEX, REALM_META, formatRealm, getDaoById } from '../engine/constants';
import { getMapNode } from '../engine/mapData';
import { SocialActionType } from '../engine/simulation';
import { Character, GameState } from '../engine/types';
import { Divider, Incense, RealmSeal, Seal, SectionTitle } from '../ui/kit';

interface SocialPanelProps {
  state: GameState;
  initialSelectedNpcId: string | null;
  onSocialAction: (targetId: string, kind: SocialActionType) => void;
}

type FilterMode = 'local' | 'same_tier' | 'high_ups' | 'relations';

const REL_COLOR: Record<string, string> = {
  亡命死敌: '#d4553a',
  劲敌: '#c9884a',
  靠山: '#e0bd72',
  师尊: '#e0bd72',
  道侣: '#c48cb3',
  子嗣: '#7fae8a',
  弟子: '#7fae8a',
  长辈: '#c9a45c',
  门下: '#6aa1b4',
  盟友: '#6f9c8a',
  相识: '#a99d86',
};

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

    const sameTierRivals =
      diff >= 1 ? allNpcs.filter((c) => c.patronId === npc.id && REALM_INDEX[c.realm] === pIdx) : [];

    const favorVal = rel ? rel.favor : 0;
    const relColor = rel ? REL_COLOR[rel.type] || '#a99d86' : '#a99d86';

    return (
      <div className="lacquer p-6 space-y-5 fade-up" key={npc.id}>
        {/* 人物名帖抬头 */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <Seal
              text={npc.name.slice(0, 1)}
              size={44}
              color={rel?.type === '亡命死敌' ? '#9a2e20' : undefined}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-brush text-[32px] leading-none text-gold-2 tracking-wider">{npc.name}</h3>
                <RealmSeal realm={npc.realm} subStage={npc.subStage} qiPurity={npc.qiPurity} size="sm" />
                {rel && (
                  <span
                    className="text-[11px] px-2 py-[2px] border tracking-widest"
                    style={{ color: relColor, borderColor: `${relColor}77`, background: `${relColor}14` }}
                  >
                    {rel.type}
                  </span>
                )}
              </div>
              <div className="font-kai text-[13px] text-ash mt-1.5">
                {npc.title} · {getDaoById(npc.daoId).name}脉 · 性情【{npc.personality}】 · 驻留：{node.name}
              </div>
            </div>
          </div>

          <dl className="text-right text-[12px] text-dust space-y-1">
            <div>
              年岁 <span className="text-bone tabular-nums">{npc.age} / {npc.maxAge}</span>
            </div>
            <div>
              靠山{' '}
              <span className="text-gold">
                {patron ? `${patron.name}（${REALM_META[patron.realm].name}）` : '无（孤身 / 自立）'}
              </span>
            </div>
          </dl>
        </div>

        <Divider />

        {/* 四维体面与威慑指标（香篆细线） */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricBlock
            label="往来好感"
            value={favorVal >= 0 ? `+${favorVal}` : `${favorVal}`}
            pct={Math.max(0, Math.min(100, (favorVal + 100) / 2))}
            color={favorVal >= 25 ? '#7fae8a' : favorVal <= -25 ? '#d4553a' : '#c9a45c'}
          />
          <MetricBlock
            label="家业软肋"
            value={npc.familySoftSpot === 0 ? '零（光脚）' : `${npc.familySoftSpot}`}
            pct={npc.familySoftSpot}
            color={npc.familySoftSpot === 0 ? '#d4553a' : '#c9a45c'}
          />
          <MetricBlock
            label="同阶威慑"
            value={`${npc.deterrence}`}
            pct={npc.deterrence}
            color="#ad85c4"
          />
          <MetricBlock
            label="伤势 / 炼神"
            value={`${npc.injury}% · ${npc.realm === 'zifu' || npc.realm === 'jindan' ? `${npc.shentongCount}通` : '未炼'}`}
            pct={Math.max(0, 100 - npc.injury)}
            color="#6aa1b4"
          />
        </div>

        {/* 宣纸简评与警示批注 */}
        <div className="lacquer-flat p-4 space-y-2">
          {npc.bio.map((line, i) => (
            <p key={i} className="font-kai text-[13.5px] leading-6 text-[#cfc3a8]">
              {line}
            </p>
          ))}
          {npc.familySoftSpot === 0 && tIdx >= 2 && (
            <div className="mt-2 flex gap-2.5 items-start border-l-2 border-cinnabar bg-cinnabar/10 px-3 py-2 text-[12px] text-[#ebbdb0]">
              <span className="font-brush text-cinnabar-2 text-base leading-none mt-0.5">警</span>
              <span>
                此人乃光脚无牵挂的{REALM_META[npc.realm].name}！若无十成把握一击绝杀，切勿往死里逼他，否则一旦遁走，你家后辈往后休想踏出山门一步。
              </span>
            </div>
          )}
          {diff >= 1 && sameTierRivals.length > 0 && (
            <div className="mt-2 flex gap-2.5 items-start border-l-2 border-gold bg-gold/8 px-3 py-2 text-[12px] text-[#e6d1a1]">
              <span className="font-brush text-gold-2 text-base leading-none mt-0.5">争</span>
              <span>
                其门下尚有 {sameTierRivals.length} 名与你同阶之竞争者（
                {sameTierRivals.map((r) => r.name).join('、')}）正在争抢垂青与落子名额。
              </span>
            </div>
          )}
        </div>

        {/* 交涉与博弈手段 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-brush text-[20px] text-gold-2 tracking-widest">交涉与博弈</span>
            <span className="text-[11px] text-dust">每行一事耗一行动</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ActionTile
              seal="礼"
              title="拜山递礼 · 讲体面往来"
              desc="备灵石厚礼拜会，维系修仙界体面与香火情分。"
              onClick={() => onSocialAction(npc.id, 'befriend')}
            />

            {diff >= 1 && (
              <ActionTile
                seal={isMyPatron ? '棋' : '投'}
                tone="gold"
                title={isMyPatron ? '跪求钦点 · 争正式落子' : '递投名状 · 挤破头求当门下'}
                desc={
                  isMyPatron
                    ? `当前垂青 ${player.patronFavor}，挤掉同阶方可得真君 / 真人钦点。`
                    : '给上修当狗不是施舍，人家收不收全看你价值与好感。'
                }
                onClick={() => onSocialAction(npc.id, 'kneel_patron')}
              />
            )}

            {isMyPatron && (
              <ActionTile
                seal="赏"
                tone="jade"
                title="叩首求赏（正法 / 灵物 / 求法）"
                desc="消耗靠山垂青，求上修从指缝漏出破境机缘或灵石。"
                onClick={() => onSocialAction(npc.id, 'ask_favor')}
              />
            )}

            {diff <= 0 && (
              <ActionTile
                seal="脉"
                tone="violet"
                title={
                  diff < 0 || npc.gender === player.gender
                    ? '收为亲传弟子（入传位谱系）'
                    : rel?.type === '道侣'
                      ? '共修延嗣（诞育灵窍后人）'
                      : '提亲结为道侣（开枝散叶）'
                }
                desc="绵延血脉可身后传位；然枝叶愈繁，家业软肋亦愈重。"
                onClick={() => onSocialAction(npc.id, 'marry_or_disciple')}
              />
            )}

            <ActionTile
              seal={cannotSchemeHighUp ? '禁' : '挤'}
              tone="warn"
              disabled={cannotSchemeHighUp}
              title="暗中排挤 · 踩压抢功"
              desc={
                cannotSchemeHighUp
                  ? tIdx >= 4
                    ? '铁律禁行：金丹真君视紫府如犬马，绝无算计资格。'
                    : '铁律禁行：紫府命神通一念改意志，筑基岂敢造次。'
                  : '截胡同阶差事功劳、败坏其上修垂青，踩着对手上位。'
              }
              onClick={() => onSocialAction(npc.id, 'sabotage')}
            />

            <ActionTile
              seal={cannotSchemeHighUp ? '禁' : '杀'}
              tone="danger"
              disabled={cannotSchemeHighUp}
              title="痛下杀手 · 伏杀灭口"
              desc={
                cannotSchemeHighUp
                  ? '铁律禁行：跨大境界出手等同找死，请先隐忍低头。'
                  : '切记斩草除根！若令其拼死遁走，必化亡命死敌专屠你家后辈。'
              }
              onClick={() => onSocialAction(npc.id, 'ambush')}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 fade-up">
      {/* 左侧人物花名册 */}
      <aside className="lg:col-span-5 lacquer p-5 flex flex-col gap-3.5">
        <SectionTitle title="江湖名录" sub="知彼靠山软肋，方敢谈体面与刀兵" seal="录" />

        <div className="flex flex-wrap gap-1.5 border-b border-[#c9a45c]/15 pb-3">
          {[
            { id: 'local', label: '此地人物' },
            { id: 'same_tier', label: '同阶下阶' },
            { id: 'high_ups', label: '上修大能' },
            { id: 'relations', label: '人脉死敌' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as FilterMode)}
                className={`px-3 py-1 text-[12px] tracking-widest border transition cursor-pointer ${
                  active
                    ? 'bg-cinnabar/25 border-cinnabar text-bone'
                    : 'bg-transparent border-[#c9a45c]/20 text-dust hover:text-gold-2 hover:border-[#c9a45c]/50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <ul className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
          {filteredNpcs.length === 0 ? (
            <li className="font-kai text-center py-12 text-[13px] text-dust">此卷名录下暂无修士。</li>
          ) : (
            filteredNpcs.map((npc) => {
              const rel = player.relations[npc.id];
              const active = activeNpc?.id === npc.id;
              const relColor = rel ? REL_COLOR[rel.type] || '#a99d86' : '#a99d86';
              return (
                <li key={npc.id}>
                  <button
                    onClick={() => setSelectedId(npc.id)}
                    className={`w-full text-left px-3 py-2.5 border-l-2 transition cursor-pointer ${
                      active
                        ? 'border-cinnabar bg-[#241e16] shadow-[inset_0_0_0_1px_rgba(201,164,92,0.28)]'
                        : 'border-transparent hover:border-gold-dim hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[14.5px] font-semibold text-bone truncate">{npc.name}</span>
                        <RealmSeal realm={npc.realm} subStage={npc.subStage} qiPurity={npc.qiPurity} size="xs" />
                      </div>
                      {rel && (
                        <span className="text-[11px] shrink-0" style={{ color: relColor }}>
                          {rel.type} {rel.favor >= 0 ? `+${rel.favor}` : rel.favor}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-dust mt-1">
                      <span className="truncate">{npc.title}</span>
                      <span className="shrink-0 tabular-nums">
                        威慑 {npc.deterrence} · 软肋 {npc.familySoftSpot}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

      {/* 右侧名帖交涉 */}
      <section className="lg:col-span-7">
        {activeNpc ? (
          renderDetail(activeNpc)
        ) : (
          <div className="lacquer p-12 text-center font-kai text-dust text-[14px]">
            请从左侧名录择一人，观其靠山、软肋与往来体面。
          </div>
        )}
      </section>
    </div>
  );
};

const MetricBlock: React.FC<{ label: string; value: string; pct: number; color: string }> = ({
  label,
  value,
  pct,
  color,
}) => (
  <div className="lacquer-flat px-3 py-2.5 space-y-1.5">
    <div className="flex items-baseline justify-between text-[11px]">
      <span className="text-dust tracking-widest">{label}</span>
      <span className="font-semibold tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
    <Incense value={pct} color={color} />
  </div>
);

const ActionTile: React.FC<{
  seal: string;
  title: string;
  desc: string;
  tone?: 'default' | 'gold' | 'jade' | 'violet' | 'warn' | 'danger';
  disabled?: boolean;
  onClick: () => void;
}> = ({ seal, title, desc, tone = 'default', disabled, onClick }) => {
  const toneBorder =
    tone === 'gold'
      ? 'border-[#e0bd72]/45 hover:border-[#e0bd72]'
      : tone === 'jade'
        ? 'border-[#7fae8a]/40 hover:border-[#7fae8a]'
        : tone === 'violet'
          ? 'border-[#ad85c4]/40 hover:border-[#ad85c4]'
          : tone === 'warn'
            ? 'border-[#c9884a]/40 hover:border-[#c9884a]'
            : tone === 'danger'
              ? 'border-[#b33a2a]/55 hover:border-[#d4553a]'
              : 'border-[#c9a45c]/25 hover:border-[#e3c483]/70';

  const sealColor =
    disabled
      ? '#4f473b'
      : tone === 'gold'
        ? '#9e762d'
        : tone === 'jade'
          ? '#3b6b54'
          : tone === 'violet'
            ? '#6c4982'
            : tone === 'warn'
              ? '#9a5a26'
              : tone === 'danger'
                ? '#a8321f'
                : '#5a4530';

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`text-left p-3.5 border bg-[#15120e]/90 transition flex items-start gap-3 ${
        disabled ? 'border-[#3d3428]/50 opacity-45 cursor-not-allowed' : `${toneBorder} hover:bg-[#1e1913] cursor-pointer`
      }`}
    >
      <Seal text={seal} size={28} color={sealColor} />
      <div className="min-w-0">
        <div className="text-[13.5px] font-semibold text-bone tracking-wider">{title}</div>
        <div className="font-kai text-[12px] text-ash mt-1 leading-5">{desc}</div>
      </div>
    </button>
  );
};
