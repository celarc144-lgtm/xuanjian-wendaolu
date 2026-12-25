import { useEffect, useState } from 'react';
import {
  Trial,
  Tide,
  Start,
  newTrial,
  scene,
  step,
  pack,
  unpack,
  saveKey,
  people,
  succession,
  book,
  enemy,
  nextThreat,
} from '../engine/high/court';
import { getDaoById } from '../engine/constants';
import { Atlas } from './Atlas';
import { Seal } from '../ui/kit';

const status = { ally: '同盟', enemy: '敌盟', free: '自立', open: '待定', vacant: '空悬' };
const read = () => {
  try {
    return unpack(localStorage.getItem(saveKey) || '');
  } catch {
    return null;
  }
};
function Sky() {
  return (
    <details className="sky">
      <summary>修途与天外旧事</summary>
      <p>{succession.join(' → ')}</p>
      <p>金仙及以上通常远赴天外，鲜少直接干预此世。留下的旧藏、故人之约，或可接引转世之身。此卷只演紫府与金丹。</p>
    </details>
  );
}
export function Court({ exit }: { exit: () => void }) {
  const [stored, save] = useState(read);
  const [game, setGame] = useState<Trial | null>(null);
  const [tide, setTide] = useState<Tide>('lake');
  const [warning, warn] = useState('');
  const [confirm, prompt] = useState<Start | null>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [game?.actions.length]);
  function enter(s: Trial) {
    setGame(s);
    prompt(null);
    save(s);
    try {
      localStorage.setItem(saveKey, pack(s));
      warn('');
    } catch {
      warn('本地存档不可用，关闭页面将失去进度。');
    }
  }
  function begin(who: Start) {
    if (stored && stored.phase !== 'end' && confirm !== who) {
      prompt(who);
      return;
    }
    enter(newTrial(who, tide));
  }
  const g = game;
  if (!g)
    return (
      <main className="court welcome">
        <header>
          <button onClick={exit}>‹ 问道录 · 自由出身</button>
          <Atlas small />
        </header>
        <section className="lacquer court-cover">
          <div className="cover-art">
            <Atlas />
          </div>
          <div className="cover-intro">
            <div className="caption">玄鉴仙族　／　问道录　·　推演卷一</div>
            <h1 className="font-brush">湖上争位</h1>
            <p>“你要的那一席，他也要。今夜你去见真君，谁护你门下的弟子过湖？”</p>
            {stored && (
              <button className="continue" onClick={() => enter(stored)}>
                续读{stored.phase === 'end' ? '结局' : '旧局'}　·　{stored.realm}　越历{stored.year}年　→
              </button>
            )}
            <div className="tide">
              {(['lake', 'pass'] as const).map((k) => (
                <button
                  key={k}
                  aria-pressed={tide === k}
                  onClick={() => {
                    setTide(k);
                    prompt(null);
                  }}
                >
                  {k === 'lake' ? '湖上归心' : '边燕绝援'}
                </button>
              ))}
            </div>
            <small>
              {tide === 'lake' ? '修越要望月湖诸族归附，吴国盯上了玉庭。' : '修越要截断边燕山援路，金羽先谋黎夏。'}
            </small>
            <div className="roles">
              <button onClick={() => begin('purple')}>
                <b>紫府 · 争落子</b>
                <small>五通已齐，争一席太阴余位。证金后接掌下局。</small>
              </button>
              <button onClick={() => begin('gold')}>
                <b>金丹 · 执棋</b>
                <small>从太阴真君起步，定三家紫府的前途。</small>
              </button>
            </div>
            {confirm && (
              <div className="warn">
                新局将替换当前试局。自由出身存档不受影响。
                <br />
                <button onClick={() => begin(confirm)}>确认重开</button>
                <button onClick={() => prompt(null)}>取消</button>
              </div>
            )}
          </div>
        </section>
        <Sky />
        <footer>本卷为架空推演，人物际遇及席位依项目设定。试局独立保存。</footer>
      </main>
    );
  const page = scene(g),
    gold = g.realm === '金丹';
  const last = g.records.slice(-2);
  const target = nextThreat(g);
  const place =
    book(g)?.home ||
    (gold && target !== undefined ? people[target].home : g.tide === 'lake' ? '望月湖' : '边燕山');
  return (
    <main className="court">
      <header>
        <button
          onClick={() => {
            setTide(g.tide);
            setGame(null);
          }}
        >
          ‹ 卷首
        </button>
        <span>湖上争位　·　越历{g.year}年</span>
        <Atlas small place={place} />
      </header>
      {warning && (
        <p role="alert" className="warn">
          {warning}
        </p>
      )}
      <div className="court-grid">
        <section>
          <div className="paper court-scroll" aria-live="polite">
            <div className="caption">
              <Seal text={gold ? '金' : '紫'} size={28} /> {gold ? '金丹真君　／　执棋' : '紫府圆满　／　求金'}
              　·　{g.tide === 'lake' ? '湖上归心' : '边燕绝援'}
            </div>
            <h1 className="font-brush">{page.title}</h1>
            <p>{page.body}</p>
            {g.phase !== 'end' && last.length > 0 && (
              <div className="echo">
                {last.map((r, i) => (
                  <p key={i}>
                    <b>{r.title}　</b>
                    {r.body}
                  </p>
                ))}
              </div>
            )}
          </div>
          <div className="mobile-brief">
            {gold
              ? '人情 ' + g.backing + ' 分　·　盟援 ' + g.support.filter(Boolean).length + ' 次'
              : '修越钦点 · ' + owner(g.chosen)}
            　／　顾伯安 · {g.family}
          </div>
          <div className="court-moves" key={g.actions.length}>
            {page.moves.map((m, i) => (
              <button
                key={m.id}
                data-move={m.id}
                disabled={!!m.unavailable}
                onClick={() => {
                  const result = step(g, m.id, g.actions.length);
                  if (result !== g) enter(result);
                }}
              >
                <i>{'壹贰叁肆伍陆'[i]}</i>
                <span>
                  <b>{m.title}</b>
                  <small>
                    {m.hint}
                    {m.unavailable && '　〔' + m.unavailable + '〕'}
                  </small>
                </span>
                <em>›</em>
              </button>
            ))}
          </div>
          {g.phase === 'end' && (
            <div className="roles">
              <button onClick={() => enter(newTrial(g.start, g.tide === 'lake' ? 'pass' : 'lake'))}>
                换一局势重演
              </button>
              <button onClick={() => setGame(null)}>回卷首择境</button>
            </div>
          )}
        </section>
        <aside className="lacquer ledger">
          <div className="caption">
            {gold ? '太阴真君' : '太阴真人'}　·　{g.alive ? '在世' : '陨落'}
          </div>
          <h2 className="font-brush">{gold ? '金丹棋局' : '紫府五通'}</h2>
          <p className="spells">{getDaoById('taiyin').classicSpellNames.join('　')}</p>
          <dl>
            <dt>太阴余位</dt>
            <dd>{g.moon === 'self' ? '你' : g.moon === 'chen' ? '陈晦明' : '空悬'}</dd>
            {!gold && (
              <>
                <dt>玉庭盟书</dt>
                <dd>{owner(g.lake)}</dd>
                <dt>山口关防</dt>
                <dd>{owner(g.pass)}</dd>
                <dt>修越钦点</dt>
                <dd>{owner(g.chosen)}</dd>
              </>
            )}
            {gold && (
              <>
                <dt>可用人情</dt>
                <dd>{g.backing} 分</dd>
                <dt>对局者</dt>
                <dd>{enemy(g)}</dd>
                {g.hostile && (
                  <>
                    <dt>下局敌援</dt>
                    <dd>{g.hostile} · 加一分</dd>
                  </>
                )}
                <dt>天外旧藏</dt>
                <dd>{g.legacy}</dd>
              </>
            )}
            <dt>陈晦明</dt>
            <dd>{g.chen}</dd>
            <dt>弟子 · 顾伯安</dt>
            <dd>{g.family}</dd>
            <dt>旧约</dt>
            <dd>{g.debts.join('、') || '无'}</dd>
          </dl>
          {gold &&
            people.map((person, i) => (
              <div className="seat-row" key={person.seat}>
                <b>
                  {person.seat}　{person.name}
                </b>
                <span>
                  {status[g.seats[i]]}
                  {g.seats[i] === 'open'
                    ? g.visits[i] === 2
                      ? ' · 敌方钦点'
                      : ' · 阻 ' + g.pressure[i]
                    : g.support[i]
                      ? ' · 可援'
                      : ''}
                </span>
              </div>
            ))}
          <Atlas place={place} />
        </aside>
      </div>
      <details className="chronicle" open={g.phase === 'end'}>
        <summary>前尘因果　·　{g.records.length} 则</summary>
        {g.records.map((r, i) => (
          <p key={i}>
            <b>
              越历{r.year}年　{r.title}　
            </b>
            {r.body}
          </p>
        ))}
      </details>
      <Sky />
      <footer>{warning ? '本局未保存' : '本局自动保存'}　·　人物与因果为推演设定</footer>
    </main>
  );
}
function owner(x: Trial['moon']) {
  return x === 'chen' ? '陈晦明' : x === 'self' ? '你' : '未定';
}
