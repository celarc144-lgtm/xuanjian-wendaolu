import React, { useState } from 'react';
import { BookOpen, Compass, Crown, Dice5, Flame, Lock, Sparkles, Upload } from 'lucide-react';
import { DAO_PATHS, formatRealm, randomName } from '../engine/constants';
import { ORIGIN_PRESETS } from '../engine/origins';

interface StartScreenProps {
  hasSavedGame: boolean;
  onStartNew: (opts: {
    playerName: string;
    playerGender: '男' | '女';
    originId: string;
    daoId: string;
  }) => void;
  onContinueSave: () => void;
  onImportSaveCode: (code: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  hasSavedGame,
  onStartNew,
  onContinueSave,
  onImportSaveCode,
}) => {
  const [playerName, setPlayerName] = useState('李项平');
  const [playerGender, setPlayerGender] = useState<'男' | '女'>('男');
  const [originId, setOriginId] = useState(ORIGIN_PRESETS[1].id);
  const [daoId, setDaoId] = useState('taiyin');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  const selectedOrigin = ORIGIN_PRESETS.find((o) => o.id === originId) || ORIGIN_PRESETS[0];
  const selectedDao = DAO_PATHS.find((d) => d.id === daoId) || DAO_PATHS[0];

  const handleRollName = () => {
    const surname = originId === 'origin_lijing' ? '李' : originId === 'origin_jindan_scion' ? '袁' : originId === 'origin_sect_noble' ? '萧' : undefined;
    const res = randomName(surname, playerGender);
    setPlayerName(res.name);
  };

  const difficultyColor = (d: string) => {
    if (d === '极难') return 'bg-rose-950/90 text-rose-300 border-rose-500/40';
    if (d === '硬核') return 'bg-orange-950/90 text-orange-300 border-orange-500/40';
    if (d === '适中') return 'bg-sky-950/90 text-sky-300 border-sky-500/40';
    if (d === '优渥') return 'bg-violet-950/90 text-violet-300 border-violet-500/40';
    return 'bg-amber-950/90 text-amber-300 border-amber-400/60';
  };

  return (
    <div className="min-h-screen px-4 py-8 md:px-10 flex flex-col items-center justify-center">
      <div className="max-w-6xl w-full space-y-6">
        {/* 标题横幅 */}
        <div className="ink-panel rounded-2xl p-6 md:p-8 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#d4a853]/10 blur-3xl pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs tracking-[0.25em] text-[#d4a853] uppercase mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>越国南五郡 · 紫府金丹道 · CK3式暗黑修仙博弈</span>
              </div>
              <h1 className="font-serif-cn text-3xl md:text-5xl font-black tracking-wider text-[#f4e6c3]">
                玄鉴仙族 <span className="text-[#d4a853]">·</span> 问道录
              </h1>
              <p className="mt-3 text-sm md:text-base text-[#b6ad99] max-w-3xl leading-relaxed">
                筑基以下泥潭互咬，紫府往上讲体面、重站队，金丹真君俯瞰紫府如人视犬。
                既可白手起家挣扎于大黎山眉尺河，亦可直投江南金丹门阀生来为人上人——身陨后若有血脉传人，更可传位续演百年棋局。
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {hasSavedGame && (
                <button
                  onClick={onContinueSave}
                  className="px-4 py-2.5 rounded-xl bg-emerald-900/70 hover:bg-emerald-800/80 border border-emerald-500/40 text-emerald-100 text-sm font-medium transition cursor-pointer"
                >
                  续接上次存档
                </button>
              )}
              <button
                onClick={() => setShowImport(!showImport)}
                className="px-4 py-2.5 rounded-xl bg-[#1c2330] hover:bg-[#242e3f] border border-[#d4a853]/30 text-[#e4d5b3] text-sm flex items-center gap-1.5 transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                导入存档码
              </button>
            </div>
          </div>

          {showImport && (
            <div className="mt-4 pt-4 border-t border-[#d4a853]/20 flex flex-col sm:flex-row gap-2">
              <input
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="粘贴此前导出的 Base64 存档码..."
                className="flex-1 bg-[#0b0e13] border border-[#d4a853]/30 rounded-lg px-3 py-2 text-sm text-[#e8e1d1] focus:outline-none focus:border-[#d4a853]"
              />
              <button
                onClick={() => importText.trim() && onImportSaveCode(importText.trim())}
                className="px-4 py-2 rounded-lg bg-[#d4a853] hover:bg-[#e5ba62] text-[#11151d] font-semibold text-sm cursor-pointer"
              >
                读取存档
              </button>
            </div>
          )}
        </div>

        {/* 主设定网格：左侧选出身，右侧选姓名/道途/确认开局 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 五大自由出身 */}
          <div className="lg:col-span-7 ink-panel rounded-2xl p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-cn text-xl font-bold text-[#f2dfaf] flex items-center gap-2">
                <Crown className="w-5 h-5 text-[#d4a853]" />
                一、择定出身（跨越阶层的截然体验）
              </h2>
              <span className="text-xs text-[#9c9484]">可从泥潭散修，直选金丹后裔</span>
            </div>

            <div className="space-y-3">
              {ORIGIN_PRESETS.map((o) => {
                const active = o.id === originId;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setOriginId(o.id);
                      if (o.id === 'origin_jindan_scion') {
                        setDaoId('qingxuan');
                        if (!playerName.startsWith('袁')) setPlayerName('袁行舟');
                      } else if (o.id === 'origin_lijing') {
                        setDaoId('taiyin');
                        if (!playerName.startsWith('李')) setPlayerName('李项平');
                      } else if (o.id === 'origin_sect_noble') {
                        setDaoId('duijin');
                        if (!playerName.startsWith('萧')) setPlayerName('萧景明');
                      }
                    }}
                    className={`w-full text-left rounded-xl p-4 border transition cursor-pointer ${
                      active
                        ? 'bg-[#232b3a] border-[#d4a853] shadow-[0_0_20px_rgba(212,168,83,0.16)]'
                        : 'bg-[#131821]/80 border-[#d4a853]/15 hover:border-[#d4a853]/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-serif-cn text-base md:text-lg font-bold text-[#f6e7c4]">
                        {o.name}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 rounded bg-[#0c1017] border border-[#d4a853]/25 text-[#c8bda6]">
                          {formatRealm(o.startRealm, o.startSubStage, o.qiPurity)}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded border ${difficultyColor(o.difficulty)}`}>
                          {o.difficulty}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-[#d4a853]/90 mt-1">{o.tagline}</div>
                    <p className="text-xs text-[#a9a08d] mt-2 leading-relaxed">{o.desc}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#8d8676]">
                      <span>灵石：{o.spiritStones}</span>
                      <span>资质：{o.aptitude}</span>
                      <span>家业软肋：{o.familySoftSpot === 0 ? '无（光脚威慑高）' : o.familySoftSpot}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 右侧：姓名、道途考据、DLC预留与启程 */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="ink-panel rounded-2xl p-5 md:p-6 space-y-4">
              <h2 className="font-serif-cn text-xl font-bold text-[#f2dfaf] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#d4a853]" />
                二、名讳与所修道途
              </h2>

              <div className="grid grid-cols-12 gap-2.5">
                <div className="col-span-8">
                  <label className="text-xs text-[#9e9686] block mb-1">修士姓名</label>
                  <div className="flex gap-1.5">
                    <input
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      maxLength={8}
                      className="w-full bg-[#0c1017] border border-[#d4a853]/30 rounded-lg px-3 py-2 text-sm text-[#f4e8cd] focus:outline-none focus:border-[#d4a853]"
                    />
                    <button
                      type="button"
                      onClick={handleRollName}
                      title="随机古风姓名"
                      className="px-2.5 rounded-lg bg-[#1d2432] hover:bg-[#283246] border border-[#d4a853]/30 text-[#d4a853] cursor-pointer"
                    >
                      <Dice5 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="col-span-4">
                  <label className="text-xs text-[#9e9686] block mb-1">性别</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['男', '女'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setPlayerGender(g)}
                        className={`py-2 rounded-lg text-sm border cursor-pointer transition ${
                          playerGender === g
                            ? 'bg-[#d4a853]/20 border-[#d4a853] text-[#f5dfab]'
                            : 'bg-[#0c1017] border-[#d4a853]/20 text-[#9c9484]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-[#9e9686] block mb-2">
                  主修道途（决定仙基与未来紫府五神通）
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {DAO_PATHS.filter((d) => d.id !== 'shimodao').map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDaoId(d.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs border text-left transition cursor-pointer ${
                        daoId === d.id
                          ? 'bg-[#252e3f] border-[#d4a853] text-[#f7e5bc]'
                          : 'bg-[#0f141c] border-[#d4a853]/15 text-[#aba28f] hover:border-[#d4a853]/40'
                      }`}
                    >
                      <div className="font-semibold">{d.name}</div>
                      <div className="text-[10px] text-[#837b6c]">{d.category}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#0e131b] border border-[#d4a853]/20 p-3.5 space-y-2">
                <div className="text-xs font-semibold text-[#e6c77c]">
                  【{selectedDao.name}一脉】原著正统紫府神通谱：
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDao.classicSpellNames.map((sp) => (
                    <span
                      key={sp}
                      className="text-[11px] px-2 py-0.5 rounded bg-[#1b2230] border border-[#d4a853]/25 text-[#dfd2b5]"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#9c9484] leading-relaxed">{selectedDao.desc}</p>
              </div>
            </div>

            {/* 预留 DLC / 金手指插槽说明 */}
            <div className="ink-panel rounded-2xl p-4 border-dashed border-[#d4a853]/25">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#c6bba5]">
                  <Lock className="w-4 h-4 text-[#d4a853]/70" />
                  <span>外挂 / 金手指扩展槽（DLC 预留）</span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-[#1b212d] text-[#9c9484]">
                  当前：主体纯净版
                </span>
              </div>
              <p className="text-[11px] text-[#827b6c] mt-1.5 leading-relaxed">
                已按你的规划先做原汁原味的主体沙盒（残破青鉴 / 趋吉避凶等金手指后续可作为独立 DLC 模块直接挂载）。
              </p>
            </div>

            {/* 语录与开局按钮 */}
            <div className="ink-panel rounded-2xl p-5 space-y-4">
              <p className="font-serif-cn text-sm italic text-[#d9c598] border-l-2 border-[#d4a853] pl-3">
                {selectedOrigin.flavorQuote}
              </p>
              <button
                type="button"
                onClick={() =>
                  onStartNew({
                    playerName: playerName.trim() || '李项平',
                    playerGender,
                    originId,
                    daoId,
                  })
                }
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#b98a35] via-[#d4a853] to-[#b98a35] hover:brightness-110 text-[#12161f] font-serif-cn font-bold text-lg tracking-widest flex items-center justify-center gap-2 shadow-[0_6px_24px_rgba(212,168,83,0.3)] transition cursor-pointer"
              >
                <Compass className="w-5 h-5" />
                踏入越国仙途
              </button>
              <div className="flex items-center justify-center gap-2 text-[11px] text-[#8b8373]">
                <Flame className="w-3.5 h-3.5 text-rose-400/80" />
                <span>自动本地存档 · 随时支持传位或转世重开</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
