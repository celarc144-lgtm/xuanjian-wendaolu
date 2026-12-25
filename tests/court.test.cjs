// node tests/court.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (mod, file) =>
  mod._compile(
    ts.transpileModule(require('node:fs').readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    file,
  );
const { newTrial, scene, step, pack, unpack, succession } = require('../src/engine/high/court.ts');
function walk(s, ids) {
  for (const id of ids.split(' ')) {
    const k = s.phase + '/' + id;
    const t = step(s, k, s.actions.length);
    assert.notEqual(t, s, k);
    s = t;
  }
  return s;
}
test('天外序列与道胎分离', () => assert.deepEqual(succession.slice(-5), ['金丹', '道胎', '金仙', '仙君', '玄主']));
test('一席独占，必须先受钦点', () => {
  const s = newTrial('purple', 'lake');
  assert.equal(step(s, 'cross/spend', 0), s);
  assert.equal(step(s, 'opening/lake', 1), s);
  const p = walk(s, 'lake safe submit');
  assert.equal(p.chosen, 'self');
  assert.equal(p.moon, null);
  assert.equal(walk(p, 'alone').alive, false);
  assert.equal(walk(p, 'spend').moon, 'self');
  const t = walk(s, 'lake yield cede');
  assert.equal(t.moon, 'chen');
  assert.equal(t.realm, '紫府');
  assert.equal(s.lake, null);
});
test('先后手改变截杀和亲传安危', () => {
  assert.equal(walk(newTrial('purple', 'lake'), 'hide ambush submit').chen, '已伏诛');
  assert.equal(walk(newTrial('purple', 'pass'), 'hide ambush submit').chen, '亡命死敌');
  assert.equal(walk(newTrial('purple', 'lake'), 'lake ambush submit').family, '被截');
});
test('承诺与背约会改变后局', () => {
  const s = walk(newTrial('purple', 'lake'), 'hide trade submit concede keep pick1 agree');
  assert.equal(s.chen, '亡命死敌');
  assert.equal(s.family, '在外');
  assert.equal(walk(s, 'guard abandon').family, '被截');
  assert.equal(walk(s, 'guard rescue').family, '深藏');
});
test('还旧藏与重演', () => {
  const s = walk(
    newTrial('gold', 'pass'),
    'keep pick0 agree guard wait pick1 command desert wait pick2 break agree neutral wait return',
  );
  assert.equal(s.legacy, '归还');
  assert.deepEqual(s.seats, ['ally', 'enemy', 'free']);
  assert.deepEqual(unpack(pack(s)), s);
  assert.throws(() => unpack('{"v":1,"start":"gold","tide":"pass","actions":["cross/spend"]}'));
});
test('1200 局抽样与存档重演', () => {
  let count = 0;
  let endings = new Set();
  for (let seed = 1; seed <= 1200; seed++) {
    let n = seed;
    const rand = () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
    let s = newTrial(seed % 2 ? 'purple' : 'gold', seed % 4 < 2 ? 'lake' : 'pass');
    while (s.phase !== 'end') {
      const opts = scene(s).moves.filter((m) => !m.unavailable);
      assert.ok(opts.length > 0 && s.actions.length < 30, s.phase);
      s = step(s, opts[Math.floor(rand() * opts.length)].id, s.actions.length);
      assert.ok(s.backing >= 0);
      assert.equal(s.moon === 'self', s.realm === '金丹');
      if (s.realm === '金丹') assert.equal(s.chosen, 'self');
    }
    if (s.realm === '金丹') {
      assert.ok(!s.seats.includes('open'));
      count++;
    }
    endings.add(s.ending);
    assert.deepEqual(unpack(pack(s)), s);
  }
  console.log({ goldEnds: count, endings: [...endings] });
  assert.ok(count > 600 && endings.size >= 6);
});

test('同样的先后手在两种局势下结果不同', () => {
  const play = 'keep pick0 agree guard wait pick1 command desert wait pick2';
  assert.equal(walk(newTrial('gold', 'lake'), play).phase, 'offer');
  assert.equal(walk(newTrial('gold', 'pass'), play).phase, 'poach');
});
test('同阶不能强令，先调停再保三家', () => {
  const s = walk(
    newTrial('purple', 'lake'),
    'lake envoy submit yuan keep pick0 agree guard pay pick1 agree ally wait',
  );
  assert.equal(s.phase, 'discord');
  assert.equal(walk(s, 'side0').seats[1], 'free');
  const t = walk(s, 'fund pick2 agree ally wait friend');
  assert.equal(t.ending, '三家奉盟');
  assert.equal(t.legacy, '归还');
  assert.equal(t.backing, 0);
});
test('全点首个选项无法三家奉盟', () => {
  for (const tide of ['lake', 'pass'])
    for (const start of ['gold', 'purple']) {
      let s = newTrial(start, tide);
      while (s.phase !== 'end') {
        const m = scene(s).moves.find((x) => !x.unavailable);
        s = step(s, m.id, s.actions.length);
      }
      assert.notEqual(s.ending, '三家奉盟');
    }
});
