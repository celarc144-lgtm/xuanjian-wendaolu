import React, { useState } from 'react';
import { DAO_PATHS, randomName } from '../engine/constants';
import { ORIGIN_PRESETS } from '../engine/origins';
import { DAO_CATEGORY_COLOR, Divider, RealmSeal, Seal } from '../ui/kit';

interface StartScreenProps {
  onCourt: () => void;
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

const DIFF_INK: Record<string, { color: string; seal: string }> = {
  极难: { color: '#d4553a', seal: '绝' },
  硬核: { color: '#c9884a', seal: '艰' },
  适中: { color: '#6aa1b4', seal: '常' },
  优渥: { color: '#ad85c4', seal: '贵' },
  人上人: { color: '#e3c483', seal: '尊' },
};

export const StartScreen: React.FC<StartScreenProps> = ({
  onCourt,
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
    const surname =
      originId === 'origin_lijing'
        ? '李'
        : originId === 'origin_jindan_scion'
          ? '袁'
          : originId === 'origin_sect_noble'
            ? '萧'
            : undefined;
    const res = randomName(surname, playerGender);
    setPlayerName(res.name);
  };

  return (
    <div className="min-h-screen px-4 py-8 md:px-10 md:py-10 flex flex-col items-center justify-center fade-up">
      <div className="max-w-6xl w-full space-y-6">
        {/* 卷首题跋 */}
        <header className="lacquer px-6 py-7 md:px-10 md:py-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex items-start gap-5">
              <div className="hidden sm:flex flex-col items-center gap-2 pt-1">
                <Seal text="玄鉴" size={42} />
                <span className="vtext font-kai text-[11px] text-gold-dim tracking-[0.25em]">越历三百十二年</span>
              </div>
              <div>
                <div className="text-[11px] tracking-[0.35em] text-gold-dim mb-2">
                  越国南五郡 · 紫府金丹道 · 世家与落子博弈
                </div>
                <h1 className="font-brush text-4xl md:text-6xl text-gold-2 tracking-[0.14em] leading-none">
                  玄鉴仙族 <span className="text-cinnabar-2 text-3xl md:text-5xl">·</span> 问道录
                </h1>
                <p className="font-kai mt-3.5 text-[14.5px] leading-7 text-[#c6baa0] max-w-3xl">
                  筑基以下泥潭互咬，紫府往上讲体面、重站队，金丹真君俯瞰紫府如人视犬。
                  既可白手起家挣扎于大黎山眉尺河，亦可直投江南金丹门阀生来为人上人——身陨后若有血脉传人，更可传位续演百年棋局。
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasSavedGame && (
                <button onClick={onContinueSave} className="btn btn-gold px-5 py-2.5 text-[14px]">
                  续接旧档
                </button>
              )}
              <button onClick={() => setShowImport(!showImport)} className="btn btn-ink px-4 py-2.5 text-[13px]">
                录读密文存档
              </button>
            </div>
          </div>

          {showImport && (
            <div className="mt-5 pt-4 border-t border-[#c9a45c]/20 flex flex-col sm:flex-row gap-3">
              <input
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="粘贴此前抄录的 Base64 密文存档码……"
                className="ink-input flex-1 px-3 py-2 text-[13px]"
              />
              <button
                onClick={() => importText.trim() && onImportSaveCode(importText.trim())}
                className="btn btn-cinnabar px-5 py-2 text-[13px]"
              >
                启封读档
              </button>
            </div>
          )}
        </header>

        <button onClick={onCourt} className="lacquer w-full text-left px-6 py-5 flex flex-wrap justify-between gap-3 items-center cursor-pointer hover:border-gold">
          <span><span className="font-brush text-gold-2 text-3xl tracking-widest">湖上争位</span>
          <span className="block text-sm mt-1 text-[#cebc9f]">紫府五通争一席太阴，或从金丹起步，亲定三家前程。独立试局。</span></span>
          <span className="btn btn-cinnabar px-5 py-2">入局　→</span>
        </button>
        {/* 主设定：左选出身名帖，右定名讳道途 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 五等出身 */}
          <section className="lg:col-span-7 lacquer p-6 space-y-4">
            <div className="flex items-end justify-between border-b border-[#c9a45c]/20 pb-3">
              <div className="flex items-center gap-3">
                <Seal text="壹" size={28} />
                <div>
                  <h2 className="font-brush text-[26px] leading-none text-gold-2 tracking-[0.12em]">择定出身</h2>
                  <p className="font-kai text-[12px] text-dust mt-1">同是一方越国，泥腿子与真君嫡孙所见天壤之别</p>
                </div>
              </div>
              <span className="font-kai text-[12px] text-gold-dim">五等门庭</span>
            </div>

            <div className="space-y-2.5">
              {ORIGIN_PRESETS.map((o) => {
                const active = o.id === originId;
                const diff = DIFF_INK[o.difficulty] || DIFF_INK['适中'];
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
                    className={`w-full text-left px-4 py-3.5 border transition cursor-pointer relative ${
                      active
                        ? 'bg-[#241e16] border-[#e3c483]/80 shadow-[inset_3px_0_0_#b33a2a]'
                        : 'bg-[#13100c]/80 border-[#c9a45c]/16 hover:border-[#c9a45c]/45 hover:bg-[#1a1510]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Seal text={diff.seal} size={22} outline={!active} color={active ? undefined : diff.color} />
                        <span className="font-brush text-[21px] tracking-wider text-gold-2">{o.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <RealmSeal realm={o.startRealm} subStage={o.startSubStage} qiPurity={o.qiPurity} size="xs" />
                        <span
                          className="text-[11px] px-1.5 py-[1px] border tracking-widest"
                          style={{ color: diff.color, borderColor: `${diff.color}66` }}
                        >
                          {o.difficulty}
                        </span>
                      </div>
                    </div>

                    <div className="text-[12px] text-gold mt-1.5 tracking-wider">{o.tagline}</div>
                    <p className="font-kai text-[13px] text-[#b4a891] mt-1.5 leading-6">{o.desc}</p>
                    <div className="mt-2 pt-2 border-t border-[#c9a45c]/10 flex flex-wrap gap-5 text-[11.5px] text-dust">
                      <span>灵石 {o.spiritStones}</span>
                      <span>灵窍资质 {o.aptitude}</span>
                      <span>
                        家业软肋：{o.familySoftSpot === 0 ? '无（光脚威慑高）' : `${o.familySoftSpot}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 右侧：名讳、道途谱、金手指预留与朱印启程 */}
          <section className="lg:col-span-5 flex flex-col gap-5">
            <div className="lacquer p-6 space-y-5">
              <div className="flex items-center gap-3 border-b border-[#c9a45c]/20 pb-3">
                <Seal text="贰" size={28} />
                <div>
                  <h2 className="font-brush text-[26px] leading-none text-gold-2 tracking-[0.12em]">名讳与道途</h2>
                  <p className="font-kai text-[12px] text-dust mt-1">胎息采气既定，便系日后仙基与紫府五神通</p>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-3 items-end">
                <div className="col-span-8">
                  <label className="block text-[11px] tracking-[0.25em] text-dust mb-1.5">道号 / 姓名</label>
                  <div className="flex items-center gap-2">
                    <input
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      maxLength={8}
                      className="ink-input w-full px-2.5 py-2 text-[16px] tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={handleRollName}
                      className="btn btn-ink px-3 py-2 text-[12px] shrink-0"
                      title="随机古风名讳"
                    >
                      卜名
                    </button>
                  </div>
                </div>
                <div className="col-span-4">
                  <label className="block text-[11px] tracking-[0.25em] text-dust mb-1.5">乾坤</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['男', '女'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setPlayerGender(g)}
                        className={`py-2 text-[13px] border transition cursor-pointer ${
                          playerGender === g
                            ? 'bg-cinnabar/25 border-cinnabar text-bone'
                            : 'bg-[#120f0c] border-[#c9a45c]/20 text-dust hover:text-bone'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] tracking-[0.25em] text-dust">主修道途（阴阳五行）</span>
                  <span
                    className="text-[11px] tracking-widest"
                    style={{ color: DAO_CATEGORY_COLOR[selectedDao.category] || '#c9a45c' }}
                  >
                    {selectedDao.category} · {selectedDao.name}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DAO_PATHS.filter((d) => d.id !== 'shimodao').map((d) => {
                    const active = d.id === daoId;
                    const catColor = DAO_CATEGORY_COLOR[d.category] || '#c9a45c';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDaoId(d.id)}
                        className={`px-2.5 py-2 border text-left transition cursor-pointer ${
                          active
                            ? 'bg-[#251f17] border-[#e3c483] text-gold-2'
                            : 'bg-[#120f0c] border-[#c9a45c]/15 text-ash hover:border-[#c9a45c]/45'
                        }`}
                      >
                        <div className="text-[13px] font-semibold leading-tight">{d.name}</div>
                        <div className="text-[10px] mt-0.5" style={{ color: catColor }}>
                          {d.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 宣纸神通谱签 */}
              <div className="paper paper-edge p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-brush text-[19px] text-sepia tracking-wider">
                    {selectedDao.name}一脉 · 紫府五神通谱
                  </span>
                  <Seal text={selectedDao.category.slice(0, 1)} size={20} outline />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDao.classicSpellNames.map((sp) => (
                    <span
                      key={sp}
                      className="text-[12px] px-2 py-0.5 border border-[#5a4530]/45 bg-[#f7efd9]/70 text-sepia font-semibold tracking-wider"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
                <p className="font-kai text-[13px] text-sepia-2 leading-6 pt-1">{selectedDao.desc}</p>
              </div>
            </div>

            {/* 语录与启程朱印 */}
            <div className="lacquer p-5 space-y-4">
              <p className="font-kai text-[14.5px] leading-7 text-gold-2 border-l-2 border-cinnabar pl-3.5">
                {selectedOrigin.flavorQuote}
              </p>

              <Divider />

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
                className="btn btn-cinnabar breath w-full py-3.5 text-[18px] font-brush tracking-[0.25em]"
              >
                落子入局 · 踏入越国
              </button>

              <div className="flex items-center justify-between text-[11px] text-dust pt-1">
                <span>外挂 / 金手指扩展位：主体纯净（DLC 预留）</span>
                <span>自动存录本地</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
