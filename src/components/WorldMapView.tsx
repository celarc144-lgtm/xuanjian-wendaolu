import React, { useState } from 'react';
import { Compass, Eye, ShieldAlert, ShoppingBag, Sparkles, Users } from 'lucide-react';
import { REALM_META, formatRealm } from '../engine/constants';
import { WORLD_MAP_NODES, getMapNode } from '../engine/mapData';
import { GameState } from '../engine/types';

interface WorldMapViewProps {
  state: GameState;
  onTravel: (nodeId: string) => void;
  onMarketBuy: (item: 'pill' | 'zhengfa' | 'zhuji_item') => void;
  onSelectNpcToSocial: (npcId: string) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state,
  onTravel,
  onMarketBuy,
  onSelectNpcToSocial,
}) => {
  const player = state.characters[state.playerId];
  const [selectedNodeId, setSelectedNodeId] = useState<string>(player.locationId);

  const selectedNode = getMapNode(selectedNodeId);
  const currentNode = getMapNode(player.locationId);
  const isHere = selectedNode.id === player.locationId;
  const isNeighbor = currentNode.neighbors.includes(selectedNode.id);

  const npcsAtNode = Object.values(state.characters)
    .filter((c) => c.alive && c.id !== player.id && c.locationId === selectedNode.id)
    .sort((a, b) => b.combatPower - a.combatPower);

  // 去重绘制路线
  const edges: Array<{ from: (typeof WORLD_MAP_NODES)[0]; to: (typeof WORLD_MAP_NODES)[0] }> = [];
  const seen = new Set<string>();
  WORLD_MAP_NODES.forEach((n) => {
    n.neighbors.forEach((nbId) => {
      const key = [n.id, nbId].sort().join('--');
      if (!seen.has(key)) {
        seen.add(key);
        const nb = getMapNode(nbId);
        edges.push({ from: n, to: nb });
      }
    });
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* 左侧：古风水墨 SVG 舆图 */}
      <div className="xl:col-span-8 ink-panel rounded-2xl p-4 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-serif-cn text-lg font-bold text-[#f3e1b4] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#d4a853]" />
              越国南五郡 · 三宗七门 · 江南诸国舆图
            </h2>
            <p className="text-xs text-[#968e7e]">
              点击各地查看坐镇紫府/金丹与停留修士；相邻迁徙耗 1 行动力，跨郡远行耗 2 行动力
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#b4ab98]">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3fb89a] inline-block" /> 自身所在
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#b48bff] inline-block" /> 紫府坐镇
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#f2cf7e] bg-[#f2cf7e]/30 inline-block" /> 金丹显世
            </span>
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-[#d4a853]/20 bg-[#0c1017]">
          <svg viewBox="0 0 960 620" className="w-full h-auto select-none">
            <defs>
              <radialGradient id="lakeGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1c4a58" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#0f232c" stopOpacity="0.1" />
              </radialGradient>
              <radialGradient id="mistGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#d4a853" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0b0e13" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* 区域水墨底晕 */}
            <rect x="0" y="0" width="960" height="620" fill="#0d1118" />
            <ellipse cx="350" cy="355" rx="108" ry="62" fill="url(#lakeGrad)" />
            <ellipse cx="525" cy="225" rx="180" ry="120" fill="url(#mistGrad)" />

            {/* 水墨地形文字水印 */}
            <text x="85" y="585" fill="#d4a853" fillOpacity="0.14" fontSize="28" className="font-serif-cn">
              越国 · 南五郡
            </text>
            <text x="435" y="185" fill="#d4a853" fillOpacity="0.13" fontSize="26" className="font-serif-cn">
              越国三宗腹地
            </text>
            <text x="720" y="575" fill="#d4a853" fillOpacity="0.14" fontSize="24" className="font-serif-cn">
              江南道
            </text>
            <text x="580" y="52" fill="#c93b3b" fillOpacity="0.2" fontSize="20" className="font-serif-cn">
              北疆 · 徐国废土
            </text>
            <text x="35" y="88" fill="#a478ff" fillOpacity="0.18" fontSize="19" className="font-serif-cn">
              西境 · 赵国
            </text>
            <text x="805" y="155" fill="#60a5fa" fillOpacity="0.18" fontSize="20" className="font-serif-cn">
              东邻 · 吴国
            </text>

            {/* 眉尺河与大黎山装饰曲线 */}
            <path
              d="M 225 565 Q 285 505 345 475 T 350 355"
              fill="none"
              stroke="#3fb89a"
              strokeOpacity="0.22"
              strokeWidth="4"
              strokeDasharray="6 4"
            />

            {/* 节点交通连线 */}
            {edges.map(({ from, to }) => {
              const highlight =
                from.id === player.locationId ||
                to.id === player.locationId ||
                from.id === selectedNode.id ||
                to.id === selectedNode.id;
              return (
                <line
                  key={`${from.id}-${to.id}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={highlight ? '#d4a853' : '#576071'}
                  strokeOpacity={highlight ? 0.5 : 0.25}
                  strokeWidth={highlight ? 1.8 : 1.1}
                  strokeDasharray={highlight ? undefined : '4 4'}
                />
              );
            })}

            {/* 地图节点 */}
            {WORLD_MAP_NODES.map((node) => {
              const isPlayerHere = node.id === player.locationId;
              const isSelected = node.id === selectedNode.id;
              const count = Object.values(state.characters).filter(
                (c) => c.alive && c.id !== player.id && c.locationId === node.id
              ).length;

              const radius = node.hasJindanWatch ? 14 : node.hasZifuWatch ? 11 : 8.5;
              const fill = isPlayerHere
                ? '#3fb89a'
                : node.hasJindanWatch
                  ? '#382a12'
                  : node.hasZifuWatch
                    ? '#231b38'
                    : '#18202c';
              const stroke = isSelected
                ? '#fff1c1'
                : node.hasJindanWatch
                  ? '#f2cf7e'
                  : node.hasZifuWatch
                    ? '#b48bff'
                    : '#7b879c';

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer group"
                >
                  {isPlayerHere && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + 8}
                      fill="none"
                      stroke="#3fb89a"
                      strokeWidth="1.5"
                      strokeOpacity="0.65"
                      className="animate-pulse-glow"
                    />
                  )}
                  {isSelected && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + 5}
                      fill="none"
                      stroke="#f6df9d"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={node.hasJindanWatch ? 2.6 : 1.8}
                  />
                  {/* 人数小角标 */}
                  {count > 0 && (
                    <g transform={`translate(${node.x + radius + 2}, ${node.y - radius - 2})`}>
                      <circle r="7.5" fill="#131924" stroke="#d4a853" strokeOpacity="0.5" strokeWidth="1" />
                      <text
                        textAnchor="middle"
                        dy="3.2"
                        fontSize="9"
                        fill="#e8d6ac"
                        fontWeight="bold"
                      >
                        {count}
                      </text>
                    </g>
                  )}
                  {/* 节点文字 */}
                  <text
                    x={node.x}
                    y={node.y + radius + 15}
                    textAnchor="middle"
                    fontSize={node.hasJindanWatch ? '12.5' : '11.5'}
                    fontWeight={isSelected || isPlayerHere ? 'bold' : 'normal'}
                    fill={isSelected ? '#fff3cc' : isPlayerHere ? '#74ebd0' : '#d5ccb9'}
                    className="font-serif-cn"
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 右侧：选中地点详情、迁徙、坊市采买与当地人物 */}
      <div className="xl:col-span-4 space-y-4">
        <div className="ink-panel rounded-2xl p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] text-[#d4a853] tracking-wider">
                {selectedNode.region} · {selectedNode.tier}
              </span>
              <h3 className="font-serif-cn text-xl font-bold text-[#f7e7c2] mt-0.5">
                {selectedNode.name}
              </h3>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-[#192130] border border-[#d4a853]/30 text-[#ebd298]">
              {selectedNode.spiritLevel}阶灵氛
            </span>
          </div>

          <p className="text-xs text-[#aba28f] leading-relaxed">{selectedNode.desc}</p>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[#0f141c] p-2.5 border border-[#d4a853]/15">
              <div className="text-[11px] text-[#847c6d]">实控势力</div>
              <div className="text-[#e7dbc2] font-medium mt-0.5">{selectedNode.factionName}</div>
            </div>
            <div className="rounded-lg bg-[#0f141c] p-2.5 border border-[#d4a853]/15">
              <div className="text-[11px] text-[#847c6d]">高修威压</div>
              <div className="mt-0.5 font-medium">
                {selectedNode.hasJindanWatch ? (
                  <span className="text-amber-300">金丹真君显世</span>
                ) : selectedNode.hasZifuWatch ? (
                  <span className="text-violet-300">紫府真人坐镇</span>
                ) : (
                  <span className="text-emerald-300">无紫府常驻</span>
                )}
              </div>
            </div>
          </div>

          {(selectedNode.hasJindanWatch || selectedNode.hasZifuWatch) && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-950/35 border border-amber-500/30 p-2.5 text-[11px] text-amber-200/90">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                {selectedNode.hasJindanWatch
                  ? '此地有金丹真君坐镇！金丹以下严禁私自动刀坏规矩，违者灰飞烟灭。'
                  : '此地有紫府真人坐镇，筑基以下在此动其门人等同自寻死路。'}
              </span>
            </div>
          )}

          {!isHere ? (
            <button
              onClick={() => onTravel(selectedNode.id)}
              className="w-full py-2.5 rounded-xl bg-[#d4a853]/20 hover:bg-[#d4a853]/30 border border-[#d4a853]/60 text-[#f5dfab] font-medium text-sm transition cursor-pointer"
            >
              御风前往此地（消耗 {isNeighbor ? 1 : 2} 行动力）
            </button>
          ) : (
            <div className="text-center text-xs py-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300">
              你当前正身处 {selectedNode.name}
            </div>
          )}
        </div>

        {/* 坊市与仙城采买（在身处当地时可用） */}
        {isHere && (
          <div className="ink-panel rounded-2xl p-4 space-y-2.5">
            <div className="text-sm font-serif-cn font-bold text-[#edd9ac] flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-[#d4a853]" />
              坊市暗桩采买（每次耗 1 行动力）
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => onMarketBuy('pill')}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#151c27] hover:bg-[#1e2736] border border-[#d4a853]/20 text-xs transition cursor-pointer"
              >
                <span className="text-[#e6dac0]">培元灵丹（疗伤 -45%，修为 +12%）</span>
                <span className="text-amber-300 font-semibold">45 灵石</span>
              </button>
              {player.qiPurity !== 'zhengfa' && (
                <button
                  onClick={() => onMarketBuy('zhengfa')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1c1a2a] hover:bg-[#27233a] border border-violet-500/35 text-xs transition cursor-pointer"
                >
                  <span className="text-violet-200">黑市正法残卷（洗脱杂气，可谋筑基！）</span>
                  <span className="text-amber-300 font-semibold">180 灵石</span>
                </button>
              )}
              {!player.hasZhujiItem && player.realm === 'lianqi' && (
                <button
                  onClick={() => onMarketBuy('zhuji_item')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#1a2230] hover:bg-[#232f42] border border-sky-500/35 text-xs transition cursor-pointer"
                >
                  <span className="text-sky-200">仙坊暗拍 · 筑基灵物（破筑基必备）</span>
                  <span className="text-amber-300 font-semibold">680 灵石</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 当地停留修士快览 */}
        <div className="ink-panel rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-serif-cn font-bold text-[#edd9ac] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#d4a853]" />
              此地修士（{npcsAtNode.length}）
            </div>
            <span className="text-[11px] text-[#8d8575]">点击直入社交博弈</span>
          </div>

          {npcsAtNode.length === 0 ? (
            <div className="text-xs text-[#7c7567] py-4 text-center">此地暂无有名有姓的修士露面。</div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {npcsAtNode.map((npc) => (
                <button
                  key={npc.id}
                  onClick={() => onSelectNpcToSocial(npc.id)}
                  className="w-full text-left p-2.5 rounded-xl bg-[#131924] hover:bg-[#1c2434] border border-[#d4a853]/15 hover:border-[#d4a853]/45 transition flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#f1e5ca] truncate">{npc.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${REALM_META[npc.realm].badgeClass}`}>
                        {formatRealm(npc.realm, npc.subStage, npc.qiPurity)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#968e7d] truncate mt-0.5">
                      {npc.title} · {npc.personality}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#d4a853] shrink-0">
                    <Eye className="w-3.5 h-3.5" />
                    <span>交涉</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
