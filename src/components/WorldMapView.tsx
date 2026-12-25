import React, { useMemo, useState } from 'react';
import { Atlas } from './Atlas';
import { WORLD_MAP_NODES, getMapNode } from '../engine/mapData';
import { GameState, MapNode } from '../engine/types';
import { Divider, Pips, RealmSeal, Seal } from '../ui/kit';
import { MAP_H, MAP_W, MapDefs, MapTerrain, NodeIcon, SERIF_FONT, BRUSH_FONT, mapLabel } from './map/MapArt';

interface WorldMapViewProps {
  state: GameState;
  onTravel: (nodeId: string) => void;
  onMarketBuy: (item: 'pill' | 'zhengfa' | 'zhuji_item') => void;
  onSelectNpcToSocial: (npcId: string) => void;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function routePath(a: MapNode, b: MapNode) {
  const [p, q] = a.id < b.id ? [a, b] : [b, a];
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const sign = hash(p.id + q.id) % 2 === 0 ? 1 : -1;
  const off = len * 0.11 * sign;
  const cx = mx + (-dy / len) * off;
  const cy = my + (dx / len) * off;
  return `M ${p.x} ${p.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${q.x} ${q.y}`;
}

const TIER_SEAL: Record<MapNode['tier'], string> = {
  村落: '村',
  坊市: '市',
  灵地: '灵',
  世家: '族',
  仙门: '门',
  仙宗: '宗',
  险地: '险',
  释魔大派: '寺',
};

export const WorldMapView: React.FC<WorldMapViewProps> = ({ state, onTravel, onMarketBuy, onSelectNpcToSocial }) => {
  const player = state.characters[state.playerId];
  const [selectedNodeId, setSelectedNodeId] = useState<string>(player.locationId);

  const selectedNode = getMapNode(selectedNodeId);
  const currentNode = getMapNode(player.locationId);
  const isHere = selectedNode.id === player.locationId;
  const isNeighbor = currentNode.neighbors.includes(selectedNode.id);
  const cost = isNeighbor ? 1 : 2;

  const countByNode = useMemo(() => {
    const m: Record<string, number> = {};
    Object.values(state.characters).forEach((c) => {
      if (c.alive && c.id !== player.id) m[c.locationId] = (m[c.locationId] || 0) + 1;
    });
    return m;
  }, [state.characters, player.id]);

  const npcsAtNode = Object.values(state.characters)
    .filter((c) => c.alive && c.id !== player.id && c.locationId === selectedNode.id)
    .sort((a, b) => b.combatPower - a.combatPower);

  const edges = useMemo(() => {
    const out: Array<{ key: string; a: MapNode; b: MapNode; d: string }> = [];
    const seen = new Set<string>();
    WORLD_MAP_NODES.forEach((n) => {
      n.neighbors.forEach((nbId) => {
        const key = [n.id, nbId].sort().join('--');
        if (seen.has(key)) return;
        seen.add(key);
        const nb = getMapNode(nbId);
        out.push({ key, a: n, b: nb, d: routePath(n, nb) });
      });
    });
    return out;
  }, []);

  const surname = player.name.slice(0, 1);

  return (
    <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_330px] gap-5 fade-up">
      {/* ======================= 舆图 ======================= */}
      <div className="brocade p-2.5 md:p-3.5">
        <div className="flex items-center justify-between pb-3"><span className="font-kai text-gold-2">越国江南 · 行走图</span>
          <Atlas small place={({wangyue_lake:'望月湖',qingchi_mountain:'青池宗',lixia_county:'黎夏',bianyan_mountain:'边燕山',zhao_lianhua:'赵国',xu_wasteland:'北疆',jiangnan_qingxuan:'江南',wu_taihu:'吴国'} as Record<string,string>)[selectedNode.id]||'越国'}/>
        </div>
        <div className="relative border border-[#5a4530]/70 overflow-hidden" style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.6)' }}>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block w-full h-auto select-none" role="img" aria-label="越国江南舆图">
            <MapDefs />
            <MapTerrain />

            {/* 驿路 */}
            <g fill="none" strokeLinecap="round">
              {edges.map(({ key, a, b, d }) => {
                const fromHere = a.id === player.locationId || b.id === player.locationId;
                const toSel = fromHere && (a.id === selectedNode.id || b.id === selectedNode.id);
                return (
                  <g key={key}>
                    <path d={d} stroke="#f0e4c4" strokeOpacity={0.55} strokeWidth={fromHere ? 4 : 3} />
                    <path
                      d={d}
                      stroke={fromHere ? '#a8321f' : '#5a4128'}
                      strokeOpacity={fromHere ? (toSel ? 0.95 : 0.7) : 0.55}
                      strokeWidth={toSel ? 2.2 : fromHere ? 1.6 : 1.1}
                      strokeDasharray={fromHere ? '7 4' : '1.2 4'}
                      className={fromHere ? 'march' : undefined}
                    />
                  </g>
                );
              })}
            </g>

            {/* 地点 */}
            {WORLD_MAP_NODES.map((node) => {
              const here = node.id === player.locationId;
              const sel = node.id === selectedNode.id;
              const count = countByNode[node.id] || 0;
              const [main, sub] = mapLabel(node);
              const big = node.tier === '仙宗' || node.tier === '释魔大派';
              const labelY = node.y + (big ? 22 : 21);
              return (
                <g key={node.id} className="map-node" onClick={() => setSelectedNodeId(node.id)}>
                  <title>{node.name}</title>
                  <circle cx={node.x} cy={node.y} r={26} fill="transparent" />
                  <ellipse cx={node.x} cy={node.y + 8} rx={20} ry={6} fill="url(#g-ground)" />

                  {node.hasJindanWatch && (
                    <g transform={`translate(${node.x} ${node.y - 4})`} style={{ pointerEvents: 'none' }}>
                      <circle r={30} fill="url(#g-gold-halo)" />
                      <g className="spin-slow">
                        {Array.from({ length: 16 }).map((_, i) => {
                          const ang = (i / 16) * Math.PI * 2;
                          const r1 = 17;
                          const r2 = i % 2 === 0 ? 29 : 24;
                          return (
                            <line
                              key={i}
                              x1={Math.cos(ang) * r1}
                              y1={Math.sin(ang) * r1}
                              x2={Math.cos(ang) * r2}
                              y2={Math.sin(ang) * r2}
                              stroke="#b8862f"
                              strokeOpacity={0.55}
                              strokeWidth={0.8}
                            />
                          );
                        })}
                      </g>
                    </g>
                  )}
                  {!node.hasJindanWatch && node.hasZifuWatch && (
                    <g transform={`translate(${node.x} ${node.y - 2})`} style={{ pointerEvents: 'none' }}>
                      <circle r={20} fill="url(#g-violet-halo)" />
                      <circle r={17} fill="none" stroke="#6b3d80" strokeOpacity={0.55} strokeWidth={0.9} strokeDasharray="2 3" />
                    </g>
                  )}

                  {here && (
                    <g transform={`translate(${node.x} ${node.y})`} style={{ pointerEvents: 'none' }}>
                      <circle r={16} fill="none" stroke="#a8321f" strokeWidth={1.4} className="ink-ripple" />
                      <circle r={16} fill="none" stroke="#a8321f" strokeWidth={1.1} className="ink-ripple ink-ripple-delay" />
                    </g>
                  )}

                  <g className="node-icon" transform={`translate(${node.x} ${node.y}) scale(${big ? 1.12 : 1})`}>
                    <NodeIcon tier={node.tier} />
                  </g>

                  {sel && (
                    <path
                      d={`M ${node.x - 25} ${node.y + 3} A 25 23 0 1 1 ${node.x - 19} ${node.y + 15}`}
                      fill="none"
                      stroke="#a8321f"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeOpacity={0.9}
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {here && (
                    <g transform={`translate(${node.x + 13} ${node.y - 8})`} style={{ pointerEvents: 'none' }}>
                      <line x1={0} y1={10} x2={0} y2={-26} stroke="#2b2118" strokeWidth={1.2} />
                      <path d="M 0 -26 H 17 L 13.5 -19.5 L 17 -13 H 0 Z" fill="#a8321f" stroke="#5a1a10" strokeWidth={0.6} />
                      <text x={7.6} y={-16} fontSize={9.5} textAnchor="middle" fill="#f6e4cf" fontFamily={BRUSH_FONT}>
                        {surname}
                      </text>
                    </g>
                  )}

                  {count > 0 && (
                    <g transform={`translate(${node.x - 17} ${node.y - 12})`} style={{ pointerEvents: 'none' }}>
                      <rect x={-7} y={-6.5} width={14} height={13} fill="#2b2118" stroke="#efe3c4" strokeWidth={0.8} rx={1} />
                      <text y={3.2} fontSize={9} textAnchor="middle" fill="#efe3c4" fontFamily={SERIF_FONT} fontWeight={700}>
                        {count}
                      </text>
                    </g>
                  )}

                  <text
                    className="node-label"
                    x={node.x}
                    y={labelY}
                    textAnchor="middle"
                    fontFamily={SERIF_FONT}
                    fontSize={big ? 13.5 : 12.5}
                    fontWeight={sel || here ? 900 : 700}
                    fill={here ? '#7d2419' : '#2b2118'}
                    stroke="#efe3c4"
                    strokeWidth={3.4}
                    strokeOpacity={0.92}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    letterSpacing={1}
                  >
                    {main}
                  </text>
                  {sub && (
                    <text
                      x={node.x}
                      y={labelY + 12}
                      textAnchor="middle"
                      fontFamily={SERIF_FONT}
                      fontSize={9}
                      fill="#5a4128"
                      stroke="#efe3c4"
                      strokeWidth={2.6}
                      strokeOpacity={0.85}
                      paintOrder="stroke"
                      letterSpacing={1}
                    >
                      {sub}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* 图例 · 装裱下沿 */}
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 px-1 pt-3 text-[11.5px] text-ash">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 h-[2px]" style={{ background: 'repeating-linear-gradient(90deg,#d4553a 0 6px,transparent 6px 9px)' }} />
              可达驿路
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full" style={{ background: 'radial-gradient(#f6d98f, #e2b85e00 70%)', boxShadow: '0 0 0 1px #b8862f66' }} />
              金丹显世
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full border border-dashed border-[#ad85c4]" />
              紫府坐镇
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 bg-[#2b2118] border border-[#efe3c4]/70 text-[8px] leading-[10px] text-center text-paper">
                n
              </span>
              驻留修士
            </span>
          </div>
          <span className="font-kai text-dust">点选地点观其地志 · 邻地御风耗一行动 · 跨郡远行耗二</span>
        </div>
      </div>

      {/* ======================= 地志 ======================= */}
      <aside className="flex flex-col gap-4 min-w-0">
        <div className="lacquer p-5" key={selectedNode.id}>
          <div className="flex items-start gap-3 fade-up">
            <Seal text={TIER_SEAL[selectedNode.tier]} size={40} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] tracking-[0.3em] text-gold-dim">
                {selectedNode.region} · {selectedNode.tier}
              </div>
              <h3 className="font-brush text-[30px] leading-tight text-gold-2 tracking-wider mt-0.5">{selectedNode.name}</h3>
            </div>
          </div>

          <div className="flex items-center justify-between mt-3 text-[12px]">
            <span className="text-dust tracking-widest">灵氛</span>
            <span className="flex items-center gap-2">
              <Pips value={selectedNode.spiritLevel} />
              <span className="text-gold font-semibold">{selectedNode.spiritLevel} 阶</span>
            </span>
          </div>

          <Divider className="my-3.5" />

          <p className="font-kai text-[14px] leading-7 text-[#cfc3a8] indent-[2em]">{selectedNode.desc}</p>

          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[12.5px]">
            <dt className="text-dust tracking-widest">实控</dt>
            <dd className="text-bone">{selectedNode.factionName}</dd>
            <dt className="text-dust tracking-widest">威压</dt>
            <dd>
              {selectedNode.hasJindanWatch ? (
                <span className="text-[#e0bd72]">金丹真君显世</span>
              ) : selectedNode.hasZifuWatch ? (
                <span className="text-[#ad85c4]">紫府真人坐镇</span>
              ) : (
                <span className="text-[#7fae8a]">无紫府常驻</span>
              )}
            </dd>
            <dt className="text-dust tracking-widest">驿程</dt>
            <dd className="text-bone">
              {isHere ? '身在此地' : isNeighbor ? `与${currentNode.name}相邻` : '跨郡远行'}
            </dd>
          </dl>

          {(selectedNode.hasJindanWatch || selectedNode.hasZifuWatch) && (
            <div className="mt-4 flex gap-2.5 items-start border-l-2 border-cinnabar bg-cinnabar/10 px-3 py-2.5 text-[12px] leading-relaxed text-[#e8c9b5]">
              <span className="font-brush text-cinnabar-2 text-base leading-none mt-0.5">禁</span>
              <span>
                {selectedNode.hasJindanWatch
                  ? '此地有金丹真君坐镇！金丹以下严禁私自动刀坏规矩，违者灰飞烟灭。'
                  : '此地有紫府真人坐镇，筑基以下在此动其门人等同自寻死路。'}
              </span>
            </div>
          )}

          <div className="mt-5">
            {!isHere ? (
              <button onClick={() => onTravel(selectedNode.id)} className="btn btn-cinnabar w-full py-3 text-[15px]">
                御风启程
                <span className="text-[12px] opacity-85 tracking-normal">· 耗 {cost} 行动</span>
              </button>
            ) : (
              <div className="text-center py-2.5 border border-[#7fae8a]/35 bg-[#7fae8a]/8 text-[#9cc7a6] text-[13px] tracking-[0.2em]">
                此身正在 {selectedNode.name}
              </div>
            )}
          </div>
        </div>

        {isHere && (
          <div className="lacquer p-5">
            <div className="flex items-baseline justify-between">
              <h4 className="font-brush text-[22px] text-gold-2 tracking-wider">坊市暗桩</h4>
              <span className="text-[11px] text-dust">每次采买耗一行动</span>
            </div>
            <div className="mt-3 divide-y divide-[#c9a45c]/12">
              <MarketRow name="培元灵丹" note="疗伤四成半 · 修为一成二" price={45} onClick={() => onMarketBuy('pill')} />
              {player.qiPurity !== 'zhengfa' && (
                <MarketRow name="黑市正法残卷" note="洗脱杂气，可谋筑基" price={180} accent="#ad85c4" onClick={() => onMarketBuy('zhengfa')} />
              )}
              {!player.hasZhujiItem && player.realm === 'lianqi' && (
                <MarketRow name="仙坊暗拍 · 筑基灵物" note="破筑基必备" price={680} accent="#6aa1b4" onClick={() => onMarketBuy('zhuji_item')} />
              )}
            </div>
          </div>
        )}

        <div className="lacquer p-5 flex-1 min-h-0">
          <div className="flex items-baseline justify-between">
            <h4 className="font-brush text-[22px] text-gold-2 tracking-wider">此地人物</h4>
            <span className="text-[11px] text-dust">{npcsAtNode.length} 人 · 点选入交涉</span>
          </div>
          {npcsAtNode.length === 0 ? (
            <div className="font-kai text-[13px] text-dust py-6 text-center">此地暂无有名有姓的修士露面。</div>
          ) : (
            <ul className="mt-3 space-y-1 max-h-72 overflow-y-auto pr-1">
              {npcsAtNode.map((npc) => (
                <li key={npc.id}>
                  <button
                    onClick={() => onSelectNpcToSocial(npc.id)}
                    className="group w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 border-l-2 border-transparent hover:border-cinnabar hover:bg-white/[0.03] transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold text-bone truncate">{npc.name}</span>
                        <RealmSeal realm={npc.realm} subStage={npc.subStage} qiPurity={npc.qiPurity} size="xs" />
                      </div>
                      <div className="text-[11px] text-dust truncate mt-0.5">
                        {npc.title} · {npc.personality}
                      </div>
                    </div>
                    <span className="text-[12px] text-gold-dim group-hover:text-gold-2 tracking-widest shrink-0">交涉 ›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
};

const MarketRow: React.FC<{ name: string; note: string; price: number; accent?: string; onClick: () => void }> = ({
  name,
  note,
  price,
  accent = '#e3c483',
  onClick,
}) => (
  <button onClick={onClick} className="group w-full py-2.5 flex items-center gap-2 text-left cursor-pointer">
    <span className="min-w-0">
      <span className="block text-[13.5px] font-semibold group-hover:underline underline-offset-4" style={{ color: accent }}>
        {name}
      </span>
      <span className="block text-[11px] text-dust mt-0.5">{note}</span>
    </span>
    <span className="flex-1 border-b border-dotted border-[#c9a45c]/25 mx-1 translate-y-1" />
    <span className="shrink-0 text-[13px] text-gold-2 font-semibold tabular-nums">
      {price}
      <span className="text-[11px] text-dust ml-0.5">灵石</span>
    </span>
  </button>
);
