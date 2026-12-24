import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Coins,
  Compass,
  Crown,
  FastForward,
  Flame,
  HeartPulse,
  ScrollText,
  Shield,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { DeathModal, EventModal } from './components/EventAndDeathModals';
import { FruitionBoard } from './components/FruitionBoard';
import { LineagePanel } from './components/LineagePanel';
import { SocialPanel } from './components/SocialPanel';
import { StartScreen } from './components/StartScreen';
import { WorldMapView } from './components/WorldMapView';
import { REALM_META, SEASON_NAMES, formatRealm, getDaoById } from './engine/constants';
import { getMapNode } from './engine/mapData';
import {
  SocialActionType,
  actionBreakthrough,
  actionCultivate,
  actionMarketBuy,
  actionSocial,
  actionTravel,
  advanceTime,
  inheritAsHeir,
  resolveEventChoice,
} from './engine/simulation';
import { GameState } from './engine/types';
import { createNewWorld } from './engine/worldGen';

const SAVE_STORAGE_KEY = 'xuanjian_wendaolu_save_v1';

type TabKey = 'map' | 'social' | 'fruition' | 'lineage' | 'logs';

export function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('map');
  const [selectedNpcId, setSelectedNpcId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) setHasSavedGame(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (gameState && gameState.started) {
      try {
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(gameState));
        setHasSavedGame(true);
      } catch {
        // ignore quota errors
      }
    }
  }, [gameState]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    window.clearTimeout((window as unknown as { __xjToast?: number }).__xjToast);
    (window as unknown as { __xjToast?: number }).__xjToast = window.setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  const handleStartNew = (opts: {
    playerName: string;
    playerGender: '男' | '女';
    originId: string;
    daoId: string;
  }) => {
    const fresh = createNewWorld(opts);
    setGameState(fresh);
    setActiveTab('map');
    setSelectedNpcId(null);
    showToast(true, `越历三百十二年，${opts.playerName}踏入仙途！`);
  };

  const handleContinueSave = () => {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GameState;
        setGameState(parsed);
        setActiveTab('map');
        showToast(true, '已续接上次越国仙途存档。');
      }
    } catch {
      showToast(false, '存档读取失败，请开启新档。');
    }
  };

  const handleExportSaveCode = (): string => {
    if (!gameState) return '';
    const json = JSON.stringify(gameState);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  };

  const handleImportSaveCode = (code: string) => {
    try {
      const bin = atob(code);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json) as GameState;
      if (!parsed.playerId || !parsed.characters) throw new Error('invalid');
      setGameState(parsed);
      setActiveTab('map');
      showToast(true, '存档码导入成功！');
    } catch {
      showToast(false, '存档码格式无效，请检查是否复制完整。');
    }
  };

  if (!gameState) {
    return (
      <StartScreen
        hasSavedGame={hasSavedGame}
        onStartNew={handleStartNew}
        onContinueSave={handleContinueSave}
        onImportSaveCode={handleImportSaveCode}
      />
    );
  }

  const player = gameState.characters[gameState.playerId];
  const patron = player.patronId ? gameState.characters[player.patronId] : null;
  const currNode = getMapNode(player.locationId);
  const canBreakthrough = player.cultivation >= 100;

  const handleTravel = (nodeId: string) => {
    const { state, fb } = actionTravel(gameState, nodeId);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleCultivate = () => {
    const { state, fb } = actionCultivate(gameState);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleBreakthrough = (fruitionId?: string) => {
    const { state, fb } = actionBreakthrough(gameState, fruitionId);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleSocial = (targetId: string, kind: SocialActionType) => {
    const { state, fb } = actionSocial(gameState, targetId, kind);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleMarketBuy = (item: 'pill' | 'zhengfa' | 'zhuji_item') => {
    const { state, fb } = actionMarketBuy(gameState, item);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleAdvance = (quarters: 1 | 4 | 20) => {
    const { state, stoppedEarlyReason } = advanceTime(gameState, quarters);
    setGameState(state);
    if (stoppedEarlyReason) {
      showToast(true, stoppedEarlyReason);
    } else if (quarters === 1) {
      showToast(true, `步入越历 ${state.year} 年${SEASON_NAMES[state.season]}，行动力已恢复。`);
    } else {
      showToast(true, `闭关结束，时光已至越历 ${state.year} 年${SEASON_NAMES[state.season]}。`);
    }
  };

  const handleEventChoice = (choiceId: string) => {
    const { state, fb } = resolveEventChoice(gameState, choiceId);
    setGameState(state);
    showToast(fb.ok, fb.message);
  };

  const handleInherit = (heirId: string) => {
    const next = inheritAsHeir(gameState, heirId);
    setGameState(next);
    setActiveTab('map');
    showToast(true, `衣钵相承！第 ${next.lineageCount} 代续写仙途！`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* 顶部常驻状态栏 */}
      <header className="sticky top-0 z-30 bg-[#0d1118]/95 backdrop-blur-md border-b border-[#d4a853]/25 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          {/* 第一行：身份、境界、核心政治数值与时间推进 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif-cn text-xl font-black text-[#f6e6c1]">{player.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded border ${REALM_META[player.realm].badgeClass}`}>
                    {formatRealm(player.realm, player.subStage, player.qiPurity)}
                  </span>
                  <span className="text-xs text-[#9b9382] hidden sm:inline">
                    {getDaoById(player.daoId).name}脉 · {currNode.name}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9e9685] mt-1">
                  <span>越历 {gameState.year} 年{SEASON_NAMES[gameState.season]}</span>
                  <span>
                    寿元 <strong className={player.maxAge - player.age <= 12 ? 'text-rose-400' : 'text-[#e8dcc1]'}>{player.age}/{player.maxAge}</strong>
                  </span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <Coins className="w-3.5 h-3.5" /> {player.spiritStones}
                  </span>
                  <span className="flex items-center gap-1">
                    <HeartPulse className={`w-3.5 h-3.5 ${player.injury > 0 ? 'text-rose-400' : 'text-emerald-400'}`} />
                    伤势 {player.injury}%
                  </span>
                  <span className="flex items-center gap-1 text-violet-300">
                    <Shield className="w-3.5 h-3.5" /> 威慑 {player.deterrence} / 软肋 {player.familySoftSpot}
                  </span>
                  <span>
                    靠山：
                    <strong className="text-[#ebd397]">
                      {patron ? `${patron.name}(垂青${player.patronFavor}${player.isChosenPiece ? '·落子' : ''})` : '无'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* 快捷行动与智能时间流速 */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-2.5 py-1.5 rounded-lg bg-[#151c27] border border-[#d4a853]/30 text-xs text-[#ebd298] flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#d4a853]" />
                行动力 <strong>{gameState.ap}/{gameState.maxAp}</strong>
              </div>

              <button
                onClick={handleCultivate}
                className="px-3 py-1.5 rounded-lg bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-500/45 text-emerald-200 text-xs font-medium flex items-center gap-1 cursor-pointer transition"
              >
                <Activity className="w-3.5 h-3.5" />
                {player.injury > 0 ? '调息疗伤' : `苦修(${player.cultivation}%)`}
              </button>

              {canBreakthrough && (
                <button
                  onClick={() => handleBreakthrough()}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-violet-500 hover:brightness-110 text-white text-xs font-bold flex items-center gap-1 animate-pulse-glow cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  叩关破境！
                </button>
              )}

              <div className="h-5 w-px bg-[#d4a853]/20 mx-0.5 hidden sm:block" />

              <button
                onClick={() => handleAdvance(1)}
                className="px-3 py-1.5 rounded-lg bg-[#d4a853] hover:bg-[#e4b961] text-[#11151d] text-xs font-bold flex items-center gap-1 cursor-pointer transition"
              >
                <FastForward className="w-3.5 h-3.5" />
                推进一季
              </button>
              <button
                onClick={() => handleAdvance(4)}
                title="自动闭关修炼一年，遇瓶颈、上修召见或死敌报复自动出关"
                className="px-2.5 py-1.5 rounded-lg bg-[#1b2332] hover:bg-[#253044] border border-[#d4a853]/30 text-[#e8d6ac] text-xs cursor-pointer transition"
              >
                闭关1年
              </button>
              <button
                onClick={() => handleAdvance(20)}
                title="自动闭关五年（筑基/紫府长寿期专用），遇大事自动打断"
                className="px-2.5 py-1.5 rounded-lg bg-[#1b2332] hover:bg-[#253044] border border-[#d4a853]/30 text-[#e8d6ac] text-xs cursor-pointer transition"
              >
                闭关5年
              </button>
            </div>
          </div>

          {/* 第二行：五大主面板导航 + 修为进度细条 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#d4a853]/15">
            <nav className="flex flex-wrap gap-1.5">
              {[
                { key: 'map', label: '越国舆图', icon: Compass },
                { key: 'social', label: '江湖博弈与站队', icon: Users },
                { key: 'fruition', label: '果位天榜与金丹棋局', icon: Crown },
                { key: 'lineage', label: '道途神通与传位谱系', icon: BookOpen },
                { key: 'logs', label: `越国编年史 (${gameState.logs.length})`, icon: ScrollText },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key as TabKey)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition cursor-pointer ${
                      active
                        ? 'bg-[#d4a853]/20 border-[#d4a853] text-[#f7e7c2]'
                        : 'bg-transparent border-transparent text-[#9f9685] hover:bg-[#171e2b] hover:text-[#e6dac0]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 text-[11px] text-[#9c9484] w-full sm:w-56">
              <span className="shrink-0">境满</span>
              <div className="flex-1 h-1.5 rounded-full bg-[#1a2230] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#3fb89a] to-[#d4a853] transition-all duration-300"
                  style={{ width: `${player.cultivation}%` }}
                />
              </div>
              <span className="shrink-0 text-[#e8d5a8]">{player.cultivation}%</span>
            </div>
          </div>
        </div>
      </header>

      {/* Toast 反馈条 */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-40 max-w-md">
          <div
            className={`px-4 py-3 rounded-xl border shadow-2xl text-xs md:text-sm backdrop-blur-md flex items-center gap-2 ${
              toast.ok
                ? 'bg-[#122026]/95 border-[#3fb89a]/60 text-emerald-100'
                : 'bg-[#2a1318]/95 border-rose-500/60 text-rose-100'
            }`}
          >
            <Flame className={`w-4 h-4 shrink-0 ${toast.ok ? 'text-emerald-400' : 'text-rose-400'}`} />
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* 主视图区域 */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-5">
        {activeTab === 'map' && (
          <WorldMapView
            state={gameState}
            onTravel={handleTravel}
            onMarketBuy={handleMarketBuy}
            onSelectNpcToSocial={(npcId) => {
              setSelectedNpcId(npcId);
              setActiveTab('social');
            }}
          />
        )}

        {activeTab === 'social' && (
          <SocialPanel
            state={gameState}
            initialSelectedNpcId={selectedNpcId}
            onSocialAction={handleSocial}
          />
        )}

        {activeTab === 'fruition' && (
          <FruitionBoard
            state={gameState}
            onAttemptGoldBreakthrough={(seatId) => handleBreakthrough(seatId)}
          />
        )}

        {activeTab === 'lineage' && (
          <LineagePanel
            state={gameState}
            onExportSaveCode={handleExportSaveCode}
            onRestartNewGame={() => setGameState(null)}
          />
        )}

        {activeTab === 'logs' && (
          <div className="ink-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#d4a853]/20 pb-3">
              <h2 className="font-serif-cn text-lg font-bold text-[#f5e3b6] flex items-center gap-2">
                <ScrollText className="w-5 h-5 text-[#d4a853]" />
                越国修仙编年史与江湖邸报
              </h2>
              <span className="text-xs text-[#91897a]">记录你此世及历代血脉的兴衰轨迹</span>
            </div>
            <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
              {gameState.logs.map((log) => (
                <div
                  key={log.id}
                  className={`p-3.5 rounded-xl border ${
                    log.important
                      ? 'bg-[#19202e] border-[#d4a853]/40'
                      : 'bg-[#10151e] border-[#d4a853]/15'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#1d2534] text-[#d4a853] text-[10px]">
                        {log.category}
                      </span>
                      <span className="font-serif-cn font-bold text-sm text-[#f4e5c0]">{log.title}</span>
                    </div>
                    <span className="text-[11px] text-[#837b6c]">
                      越历 {log.year} 年{SEASON_NAMES[log.season]}
                    </span>
                  </div>
                  <p className="text-xs text-[#b5ac99] mt-1.5 leading-relaxed">{log.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 底部常驻近期邸报速览（在非日志页显示最近 3 条，防止错过大事） */}
        {activeTab !== 'logs' && (
          <div className="ink-panel rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-serif-cn font-bold text-[#d4a853] tracking-wider">
                近期江湖风声与日志
              </span>
              <button
                onClick={() => setActiveTab('logs')}
                className="text-[11px] text-[#9b9382] hover:text-[#f2dfaf] cursor-pointer"
              >
                查看全部编年史 →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {gameState.logs.slice(0, 3).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[#0f141c] border border-[#d4a853]/15 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-[#888070]">
                    <span className="text-[#d4a853]">{log.category}</span>
                    <span>
                      越历{log.year}年{SEASON_NAMES[log.season]}
                    </span>
                  </div>
                  <div className="font-semibold text-[#efe2c4] truncate mt-0.5">{log.title}</div>
                  <div className="text-[11px] text-[#9c9484] line-clamp-2 mt-0.5">{log.content}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 事件抉择弹窗 & 身陨传位弹窗 */}
      <EventModal state={gameState} onChoose={handleEventChoice} />
      <DeathModal
        state={gameState}
        onInherit={handleInherit}
        onRestart={() => setGameState(null)}
      />
    </div>
  );
}

export default App;
