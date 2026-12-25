import React, { useEffect, useState } from 'react';
import { Court } from './components/Court';
import { DeathModal, EventModal } from './components/EventAndDeathModals';
import { FruitionBoard } from './components/FruitionBoard';
import { LineagePanel } from './components/LineagePanel';
import { SocialPanel } from './components/SocialPanel';
import { StartScreen } from './components/StartScreen';
import { WorldMapView } from './components/WorldMapView';
import { SEASON_NAMES, getDaoById } from './engine/constants';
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
import { Divider, Incense, RealmSeal, Seal, SectionTitle, toChineseNum } from './ui/kit';

const SAVE_STORAGE_KEY = 'xuanjian_wendaolu_save_v1';

type TabKey = 'map' | 'social' | 'fruition' | 'lineage' | 'logs';

export function App() {
  const [court,showCourt]=useState(()=>window.location.hash==='#court');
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
    }, 4200);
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
    showToast(true, `越历三百十二年春，${opts.playerName}踏入越国仙途。`);
  };

  const handleContinueSave = () => {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GameState;
        setGameState(parsed);
        setActiveTab('map');
        showToast(true, '已启封旧卷，续接越国仙途。');
      }
    } catch {
      showToast(false, '旧卷损毁，请重开新档。');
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
      showToast(true, '密文存档启封成功。');
    } catch {
      showToast(false, '密文残缺有误，请查验是否抄录完整。');
    }
  };

  if (!gameState && court) return <Court exit={()=>{showCourt(false);window.history.replaceState(null,'',location.pathname+location.search)}}/>;
  if (!gameState) {
    return (
      <StartScreen
        onCourt={()=>{showCourt(true);window.history.replaceState(null,'','#court')}}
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
      showToast(true, `时至越历${toChineseNum(state.year)}年${SEASON_NAMES[state.season]}，行动已复。`);
    } else {
      showToast(true, `闭关出山，岁月已至越历${toChineseNum(state.year)}年${SEASON_NAMES[state.season]}。`);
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
    showToast(true, `衣钵相承！第${toChineseNum(next.lineageCount)}代续写越国仙途。`);
  };

  const tabs: Array<{ key: TabKey; seal: string; label: string }> = [
    { key: 'map', seal: '舆', label: '越国舆图' },
    { key: 'social', seal: '交', label: '江湖博弈' },
    { key: 'fruition', seal: '果', label: '果位天榜' },
    { key: 'lineage', seal: '谱', label: '道途传位' },
    { key: 'logs', seal: '史', label: `编年邸报（${gameState.logs.length}）` },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* ======================= 墨漆卷首名帖 ======================= */}
      <header className="sticky top-0 z-30 bg-[#110e0b]/95 backdrop-blur-md border-b border-[#c9a45c]/30 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 pt-3 pb-2.5 space-y-2.5">
          {/* 上栏：人物名帖 + 节气行动印台 */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* 左：朱印 + 名讳境界 + 关键数理 */}
            <div className="flex items-center gap-3.5 min-w-0">
              <Seal text={player.name.slice(0, 1)} size={42} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-brush text-[28px] leading-none text-gold-2 tracking-wider">
                    {player.name}
                  </span>
                  <RealmSeal realm={player.realm} subStage={player.subStage} qiPurity={player.qiPurity} size="sm" />
                  <span className="font-kai text-[12.5px] text-ash hidden sm:inline">
                    {getDaoById(player.daoId).name}脉 · {currNode.name}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-dust mt-1.5 tabular-nums">
                  <span className="text-gold">
                    越历{toChineseNum(gameState.year)}年 · {SEASON_NAMES[gameState.season]}
                  </span>
                  <span>
                    寿元{' '}
                    <strong className={player.maxAge - player.age <= 12 ? 'text-cinnabar-2' : 'text-bone'}>
                      {player.age}/{player.maxAge}
                    </strong>
                  </span>
                  <span>
                    灵石 <strong className="text-gold-2">{player.spiritStones}</strong>
                  </span>
                  <span>
                    伤势{' '}
                    <strong className={player.injury > 0 ? 'text-cinnabar-2' : 'text-[#7fae8a]'}>
                      {player.injury}%
                    </strong>
                  </span>
                  <span>
                    威慑 <strong className="text-[#ad85c4]">{player.deterrence}</strong> / 软肋{' '}
                    <strong className="text-bone">{player.familySoftSpot}</strong>
                  </span>
                  <span>
                    靠山{' '}
                    <strong className="text-gold-2">
                      {patron
                        ? `${patron.name}（垂青${player.patronFavor}${player.isChosenPiece ? ' · 落子' : ''}）`
                        : '无'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* 右：行动灯火 + 苦修/破境 + 推演岁月 */}
            <div className="flex flex-wrap items-center gap-2">
              {/* 行动灯火 */}
              <div
                className="flex items-center gap-2 px-3 py-1.5 border border-[#c9a45c]/25 bg-[#17130f]"
                title="本季剩余行动力"
              >
                <span className="text-[11px] text-dust tracking-widest">行动</span>
                <span className="flex items-center gap-1.5">
                  {Array.from({ length: gameState.maxAp }).map((_, i) => {
                    const lit = i < gameState.ap;
                    return (
                      <span
                        key={i}
                        className={`inline-block w-2.5 h-2.5 rotate-45 border ${
                          lit ? 'bg-[#e3c483] border-[#f6e2ae] lamp-on' : 'bg-transparent border-[#4f473b]'
                        }`}
                        style={lit ? { boxShadow: '0 0 8px rgba(227,196,131,0.75)' } : undefined}
                      />
                    );
                  })}
                </span>
              </div>

              <button onClick={handleCultivate} className="btn btn-ink px-3.5 py-1.5 text-[12.5px]">
                {player.injury > 0 ? '打坐疗伤' : `吐纳苦修（${player.cultivation}%）`}
              </button>

              {canBreakthrough && (
                <button
                  onClick={() => handleBreakthrough()}
                  className="btn btn-cinnabar breath px-4 py-1.5 text-[13px] font-bold"
                >
                  叩关破境
                </button>
              )}

              <span className="h-5 w-px bg-[#c9a45c]/20 mx-0.5 hidden sm:inline-block" />

              <button onClick={() => handleAdvance(1)} className="btn btn-gold px-3.5 py-1.5 text-[12.5px]">
                推进一季
              </button>
              <button
                onClick={() => handleAdvance(4)}
                title="闭关一年，遇瓶颈、上修召见或死敌报复自动出关"
                className="btn btn-ink px-3 py-1.5 text-[12px]"
              >
                闭关一载
              </button>
              <button
                onClick={() => handleAdvance(20)}
                title="闭关五年，筑基/紫府长寿期专用，遇大事自动出关"
                className="btn btn-ink px-3 py-1.5 text-[12px]"
              >
                闭关五载
              </button>
            </div>
          </div>

          {/* 下栏：古籍书签式分页 + 香篆境满细条 */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#c9a45c]/15">
            <nav className="flex flex-wrap items-center gap-1">
              {tabs.map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    className={`px-3.5 py-1.5 text-[13px] tracking-widest flex items-center gap-2 border-b-2 transition cursor-pointer ${
                      active
                        ? 'border-cinnabar text-gold-2 bg-[#211b14]'
                        : 'border-transparent text-ash hover:text-bone hover:bg-white/[0.02]'
                    }`}
                  >
                    <Seal
                      text={t.seal}
                      size={18}
                      outline={!active}
                      color={active ? '#a8321f' : '#8a6f3e'}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 text-[11px] text-dust w-full sm:w-60">
              <span className="tracking-widest shrink-0">境满</span>
              <Incense
                value={player.cultivation}
                color={canBreakthrough ? '#d4553a' : '#c9a45c'}
                className="flex-1"
              />
              <span className="tabular-nums text-gold shrink-0">{player.cultivation}%</span>
            </div>
          </div>
        </div>
      </header>

      {/* 批注浮条（Toast） */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-40 max-w-md fade-up">
          <div
            className={`px-4 py-3 border shadow-[0_14px_34px_rgba(0,0,0,0.8)] text-[13px] flex items-start gap-2.5 ${
              toast.ok
                ? 'bg-[#1a1611]/96 border-[#c9a45c]/65 text-bone'
                : 'bg-[#251210]/96 border-[#d4553a]/75 text-[#f6d5cb]'
            }`}
          >
            <Seal text={toast.ok ? '记' : '警'} size={20} color={toast.ok ? '#8a6f3e' : '#a8321f'} className="mt-0.5" />
            <span className="font-kai leading-6">{toast.text}</span>
          </div>
        </div>
      )}

      {/* 主卷区 */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 space-y-5">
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
          <div className="lacquer p-6 space-y-4 fade-up">
            <SectionTitle
              title="越国编年史 · 江湖邸报"
              sub="一纸墨痕，记此身及历代血脉在越国与江南的兴衰沉浮"
              seal="史卷"
            />
            <Divider />
            <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
              {gameState.logs.map((log) => (
                <article
                  key={log.id}
                  className={`p-4 border-l-2 ${
                    log.important
                      ? 'border-cinnabar bg-[#1d1812]'
                      : 'border-[#c9a45c]/30 bg-[#14110d]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Seal text={log.category.slice(0, 1)} size={20} outline={!log.important} />
                      <h4 className="font-brush text-[20px] text-gold-2 tracking-wider leading-none">
                        {log.title}
                      </h4>
                    </div>
                    <span className="font-kai text-[12px] text-dust">
                      越历{toChineseNum(log.year)}年 · {SEASON_NAMES[log.season]}
                    </span>
                  </div>
                  <p className="font-kai text-[13.5px] text-[#c5b9a0] mt-2 leading-6">{log.content}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* 底部常驻近期邸报速览 */}
        {activeTab !== 'logs' && (
          <footer className="lacquer px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Seal text="报" size={20} outline />
                <span className="font-brush text-[19px] text-gold-2 tracking-widest">近期江湖风声</span>
              </div>
              <button
                onClick={() => setActiveTab('logs')}
                className="btn btn-ghost text-[12px] px-2 py-0.5"
              >
                展阅全卷编年 ›
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {gameState.logs.slice(0, 3).map((log) => (
                <div
                  key={log.id}
                  className="lacquer-flat px-3.5 py-2.5 border-l-2 border-l-[#c9a45c]/45"
                >
                  <div className="flex items-center justify-between text-[11px] text-dust">
                    <span className="text-gold">{log.category}</span>
                    <span>
                      越历{toChineseNum(log.year)}年{SEASON_NAMES[log.season]}
                    </span>
                  </div>
                  <div className="text-[13.5px] font-semibold text-bone truncate mt-1">{log.title}</div>
                  <div className="font-kai text-[12px] text-ash line-clamp-2 mt-0.5 leading-5">
                    {log.content}
                  </div>
                </div>
              ))}
            </div>
          </footer>
        )}
      </main>

      {/* 宣纸密信事件弹窗 & 青石碑铭传位弹窗 */}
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
