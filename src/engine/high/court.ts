// 望月湖推演。金丹以后的境界只记录世界位置，不虚构各阶寿元与战力。
import { REALM_META, REALM_ORDER } from '../constants';
export const succession = [...REALM_ORDER.map((r) => REALM_META[r].name), '金仙', '仙君', '玄主'];
export const outside = ['金仙', '仙君', '玄主'] as const;
export const people = [
  {
    name: '白素月',
    home: '望月湖',
    seat: '渌水余位',
    wish: '湖上的船，仍由玉庭自管。',
    price: '留出西岸泊地',
    reward: '玉庭为你封湖，可抵两分护道人情。',
  },
  {
    name: '李清衡',
    home: '青池宗',
    seat: '少阳闰位',
    wish: '青池的旧账，到我这一代就该结了。',
    price: '允青池自行择主',
    reward: '青池交出往来密信，可抵两分护道人情。',
  },
  {
    name: '萧初庭',
    home: '黎夏',
    seat: '兑金闰位',
    wish: '事成之后，不许旁人拿黎夏小辈抵债。',
    price: '为黎夏挡一次征调',
    reward: '萧氏护送你门下后人，免去一次追杀。',
  },
] as const;
export type Start = 'purple' | 'gold';
export type Tide = 'lake' | 'pass';
type Stage =
  | 'opening'
  | 'reply'
  | 'judgment'
  | 'cross'
  | 'legacy'
  | 'discord'
  | 'poach'
  | 'select'
  | 'offer'
  | 'counter'
  | 'aftermath'
  | 'legacyDue'
  | 'end';
type Holder = 'self' | 'chen' | null;
type Result = 'open' | 'ally' | 'enemy' | 'vacant' | 'free';
type Debt = '白素月' | '宁无咎' | '陈晦明' | '青宣袁氏';
export type Trial = {
  start: Start;
  tide: Tide;
  phase: Stage;
  year: number;
  actions: string[];
  realm: '紫府' | '金丹';
  alive: boolean;
  chosen: Holder;
  moon: Holder;
  lake: Holder;
  pass: Holder;
  family: '在外' | '深藏' | '被截' | '归山';
  chen: '同门争位' | '有约在先' | '亡命死敌' | '退居山门' | '已伏诛' | '证金';
  debts: Debt[];
  backing: number;
  legacy: '未启' | '代守' | '谢绝' | '归还' | '失约';
  hostile: '让地' | '袁氏' | null;
  seats: Result[];
  pressure: number[];
  visits: number[];
  truce: boolean;
  current: number;
  promise: boolean;
  support: boolean[];
  records: { year: number; title: string; body: string }[];
  ending: string;
};
export const saveKey = 'xuanjian_lake_trial_v1';
export const newTrial = (start: Start, tide: Tide): Trial => ({
  start,
  tide,
  actions: [],
  phase: start === 'purple' ? 'opening' : 'legacy',
  year: start === 'purple' ? 312 : 342,
  realm: start === 'purple' ? '紫府' : '金丹',
  alive: true,
  chosen: start === 'purple' ? null : 'self',
  moon: start === 'purple' ? null : 'self',
  lake: null,
  pass: null,
  family: '在外',
  chen: start === 'purple' ? '同门争位' : '退居山门',
  debts: [],
  backing: 3,
  legacy: '未启',
  hostile: null,
  seats: people.map(() => 'open'),
  pressure: [0, 0, 0],
  visits: [0, 0, 0],
  truce: false,
  current: -1,
  promise: false,
  support: [false, false, false],
  records: [],
  ending: '',
});
export const mandate = (s: Trial) => (s.tide === 'lake' ? '保住望月湖诸族的归附' : '封住边燕山的吴国援路');
export const token = (s: Trial) => (s.tide === 'lake' ? '玉庭盟书' : '山口关防');
export const hasMandate = (s: Trial) => s[s.tide] === 'self';
export const enemy = (s: Trial) => (s.tide === 'lake' ? '吴国真君' : '金羽真君');
export const ward = (s: Trial) => s.family === '深藏' || s.family === '归山';
export const nextThreat = (s: Trial, except = -1) =>
  (s.tide === 'lake' ? [0, 1, 2] : [2, 1, 0]).find((i) => s.seats[i] === 'open' && i !== except);
export const allies = (s: Trial) => s.seats.filter((x) => x === 'ally').length;
export const cost = (s: Trial) => 1 + (s.pressure[s.current] || 0) + Number(s.hostile !== null) + Number(!s.promise);
export const book = (s: Trial) => people[s.current];
const add = (s: Trial, title: string, body: string) => {
  s.records.push({ year: s.year, title, body });
};
function close(s: Trial, title: string, reason: string) {
  s.phase = 'end';
  s.ending = title;
  add(s, title, reason);
}
function finish(s: Trial) {
  const n = allies(s),
    lost = s.seats.filter((x) => x === 'enemy').length;
  const fate =
    s.family === '被截'
      ? '顾伯安负伤，门下再无人敢独自过湖。'
      : ward(s)
        ? '顾伯安带着同门回山复命。'
        : '顾伯安自坊市捎信报了平安。';
  const title =
    s.legacy === '失约'
      ? '旧诺成空'
      : n === 3
        ? '三家奉盟'
        : n >= 2
          ? '湖山易主'
          : lost >= 2
            ? '孤悬一席'
            : s.seats.every((x) => x === 'vacant')
              ? '三道俱寂'
              : '各守一方';
  close(
    s,
    title,
    '三番求金，与你同席者 ' +
      n +
      ' 人，归向' +
      enemy(s) +
      '者 ' +
      lost +
      ' 人。' +
      fate +
      (s.debts.length ? ' 尚有旧约未清，债主是' + s.debts.join('、') + '。' : ' 旧账至此已清。') +
      (s.legacy === '归还' ? ' 那个来取卷的少年，已携旧藏远去。' : ''),
  );
}
function pledge(s: Trial, d: Debt) {
  if (!s.debts.includes(d)) s.debts.push(d);
}
function paid(s: Trial, d: Debt) {
  s.debts = s.debts.filter((k) => k !== d);
}
function settle(s: Trial, result: Result, why: string) {
  const who = book(s);
  s.seats[s.current] = result;
  add(s, who.seat + ' · ' + { ally: '入盟', free: '自立', enemy: '易帜', vacant: '空悬', open: '' }[result], why);
  if (result === 'ally') s.support[s.current] = true;
  const target = nextThreat(s);
  if (target !== undefined) {
    s.pressure[target]++;
    s.visits[target]++;
    add(
      s,
      enemy(s) + '抢先一步',
      s.visits[target] === 2
        ? people[target].name + '两度等不到你，已接下别家的信物。不先拆盟，你只能阻道或旁观。'
        : '趁你分神，来使已住进' +
            people[target].home +
            '。若再搁置十年，' +
            people[target].name +
            '将先受对方钦点。',
    );
  }
  s.promise = false;
  s.year += 10;
  s.phase = 'aftermath';
}
function next(s: Trial) {
  s.current = -1;
  if (!s.truce && allies(s) >= 2) s.phase = 'discord';
  else if (s.seats.includes('open')) s.phase = 'select';
  else if (s.legacy === '代守') s.phase = 'legacyDue';
  else finish(s);
}
type Move = { id: string; title: string; hint: string; unavailable?: string; apply: (s: Trial) => void };
export type Scene = { title: string; body: string; moves: Move[] };
export function scene(s: Trial): Scene {
  const moves: Move[] = [];
  const offer = (id: string, title: string, hint: string, apply: Move['apply'], unavailable?: string) =>
    moves.push({ id: s.phase + '/' + id, title, hint, apply, unavailable });
  const show = (title: string, body: string) => ({ title, body, moves });
  const foe = enemy(s),
    want = token(s),
    p = book(s);
  const lack = (n: number) => (s.backing < n ? '还缺 ' + (n - s.backing) + ' 分人情' : undefined);
  switch (s.phase) {
    case 'opening': {
      offer('lake', '先见白素月', '取玉庭盟书。她要你成金之后，先保她求渌水余位。', (t) => {
        t.lake = 'self';
        t.pass = 'chen';
        pledge(t, '白素月');
        add(t, '湖上盟书', '白素月把盟书推到你手边。陈晦明见湖上无隙，转身占了边燕山。');
        t.phase = 'reply';
      });
      offer('pass', '请宁无咎封山', '取山口关防。此人无家可累，日后要你庇护他一次。', (t) => {
        t.pass = 'self';
        t.lake = 'chen';
        pledge(t, '宁无咎');
        add(t, '山道已绝', '宁无咎独坐山口，来往飞舟尽折返。陈晦明已抢先与白素月立约。');
        t.phase = 'reply';
      });
      offer('hide', '先送门人远行', '亲传顾伯安隐去行迹。陈晦明会先取真君所求。', (t) => {
        t.family = '深藏';
        t[t.tide] = 'chen';
        t[t.tide === 'lake' ? 'pass' : 'lake'] = 'self';
        add(t, '空山无人', '顾伯安携诸弟子迁走。陈晦明先取了' + want + '，余下一处由你接手。');
        t.phase = 'reply';
      });
      return show(
        '两封拜帖，一席太阴',
        '你与青池陈晦明皆已炼齐五通，太阴余位只空一席。修越真君只肯保一人。侍者捎来一句话：“' +
          mandate(s) +
          '。谁办妥，谁来见我。”',
      );
    }
    case 'reply': {
      if (hasMandate(s)) {
        offer('safe', '把顾伯安送走', '留住凭据，门人免受牵连。人一走，青宣的引荐也就断了。', (t) => {
          t.family = '深藏';
          add(t, '门下避祸', '顾伯安已入深山。陈晦明找不到人，只得转向别家递帖。');
          t.phase = 'judgment';
        });
        offer('envoy', '让顾伯安走一趟江南', '换青宣袁氏牵制阻道者，但行踪会暴露。', (t) => {
          pledge(t, '青宣袁氏');
          add(t, '江南回书', '袁氏允在你求金时出面。陈晦明的人跟着顾伯安，已经摸清回山的路。');
          t.phase = 'judgment';
        });
      } else {
        offer('trade', '拿另一处与陈晦明换', '你得所需，他要你许下不动青池陈氏的承诺。', (t) => {
          t[t.tide] = 'self';
          t[t.tide === 'lake' ? 'pass' : 'lake'] = 'chen';
          t.chen = '有约在先';
          pledge(t, '陈晦明');
          add(t, '两家换契', '陈晦明收了另一处，逼你在保全陈氏的书上落印，才交还' + want + '。');
          t.phase = 'judgment';
        });
      }
      offer('ambush', '在山门外截陈晦明', '只对同阶出手。守山越严，他越容易脱身，逃走后会找你的弟子。', (t) => {
        const caught = t.pass === 'self' && t.family === '深藏';
        t[t.tide] = 'self';
        if (t.lake === 'chen') t.lake = null;
        if (t.pass === 'chen') t.pass = null;
        t.chen = caught ? '已伏诛' : '亡命死敌';
        add(
          t,
          caught ? '山口截杀' : '真人遁走',
          caught
            ? '关防在手，门人又早已迁走。陈晦明无路可退，盟书落入你手。'
            : '陈晦明弃了凭据遁走。他奈何不了真君，却记得你门下弟子的名字。',
        );
        t.phase = 'judgment';
      });
      offer('yield', '不再争这一步', '让陈晦明带着凭据去见真君。太阴这一席可能永远失去。', (t) => {
        t[t.tide] = 'chen';
        add(t, '退让', '陈晦明接过' + want + '，独自往修越去。');
        t.phase = 'judgment';
      });
      return show(
        '山门之外',
        hasMandate(s)
          ? '所求已经到手。陈晦明不敢在山中发难，却在打听你那名筑基弟子几时出门。'
          : '陈晦明捏着' + want + '。“你若肯替我陈氏留一条路，此事也未必不能谈。”',
      );
    }
    case 'judgment': {
      if (hasMandate(s)) {
        offer('submit', '独自应召', '凭实绩得真君钦点。若有世仇，门人将在此时遇袭。', (t) => {
          t.chosen = 'self';
          t.phase = 'cross';
          if (t.chen === '同门争位') t.chen = '退居山门';
          add(t, '修越落子', '凭' + want + '，你得真君一诺。此刻仍是紫府，尚不占果位。');
          if (t.chen === '亡命死敌' && !ward(t)) {
            t.family = '被截';
            add(t, '归舟带血', '顾伯安被陈晦明截伤，青宣回书也被夺去。袁氏不能再替你出面。');
            paid(t, '青宣袁氏');
          }
        });
      }
      if (s.chen !== '已伏诛' && s.chen !== '亡命死敌')
        offer('cede', '让陈晦明去求金', '以本次机会换门人平安，自己止于紫府。', (t) => {
          t.chosen = 'chen';
          t.chen = '证金';
          t.moon = 'chen';
          t.family = '归山';
          close(t, '湖上换主', '修越护持陈晦明证太阴余位。你仍是紫府，来年门人过湖，须先拜陈氏。');
        });
      offer(
        'retreat',
        '封山不出',
        '断开这一局。无人奉命，余位空悬。',
        (t) => close(t, '余位待人', '修越撤了邀帖，你没有在此局叩金。'),
        !hasMandate(s) ? '陈晦明已有凭据，封山也拦不住他' : undefined,
      );
      return show(
        '真君座下',
        hasMandate(s)
          ? '侍者来取' + want + '。一旦呈上，这一番因果便要由你担了。'
          : '门已经开了，侍者只接持有' + want + '的人。陈晦明正等你表态。',
      );
    }
    case 'cross': {
      const rise = (t: Trial, why: string) => {
        if (t.chosen !== 'self' || t.moon !== null || !t.alive) throw Error('席位不可用');
        t.moon = 'self';
        t.realm = '金丹';
        t.phase = 'legacy';
        add(t, '证太阴余位', why + ' 太阴五通相合，金性既成。三十年后，换旁人来求你护道。');
        t.year += 30;
      };
      if (s.debts.includes('青宣袁氏'))
        offer('yuan', '请青宣兑现承诺', '两家真君相互牵制。保留三分人情，袁氏此后会来索还。', (t) =>
          rise(t, '青宣出面，' + foe + '只得罢手。'),
        );
      offer('concede', '请修越让出一处利益', '借真君间的交易成金。此后敌方在第一场求金中先占一着。', (t) => {
        t.hostile = '让地';
        rise(t, '修越割让一处灵地，换' + foe + '收手。');
      });
      offer(
        'spend',
        '求修越再请一位真君',
        '用尽两分人情，保全地利。金丹初立时只余一分可用。',
        (t) => {
          t.backing -= 2;
          rise(t, '修越邀长怀牵制，替你争来一瞬。');
        },
        lack(2),
      );
      offer('alone', '不等援手，强叩金关', '阻道者尚在。独自叩关必死，真君亦来不及救你。', (t) => {
        t.alive = false;
        t.chosen = null;
        close(t, '身死道消', '你五通虽全，终究仍在紫府。' + foe + '一念压下，太阴余位仍空。');
      });
      return show('金关有人阻道', '修越已许你求金，' + foe + '却横在关前。你能左右的只有自己愿意许下的代价。');
    }
    case 'legacy': {
      offer('keep', '代守旧藏', '取库中两分人情。三局后须有门人另带一分人情，或留一次盟援接引转世之身。', (t) => {
        t.backing += 2;
        t.legacy = '代守';
        add(t, '启旧库', '封缄里的两张旧帖仍有人认。卷尾留着半枚印记，等来人拿另一半来对。');
        t.phase = 'select';
      });
      offer('refuse', '将旧藏原封退回', '不取旧帖，也不替天外之人承担来世的因果。', (t) => {
        t.legacy = '谢绝';
        add(t, '谢绝旧托', '旧库仍然封着。来日若有转世之人，自有人另作安排。');
        t.phase = 'select';
      });
      return show(
        '天外留书',
        '太阴余位已定。一个老仆来交还山中旧藏。原主证金仙后远赴天外，行前托人留下这卷功法，以备转世重修。封皮上只有一行字：“若认得此印，劳送我入门。”',
      );
    }
    case 'discord': {
      const [a, b] = s.seats.map((r, i) => (r === 'ally' ? i : -1)).filter((i) => i >= 0);
      const left = people[a],
        right = people[b];
      const matter =
        a === 0
          ? b === 1
            ? '湖上新泊地该由玉庭管，还是由青池派人收税'
            : '黎夏护送族人过湖，玉庭要逐船查验'
          : '青池欲从黎夏征调弟子，萧氏不肯交人';
      for (const [i, j] of [
        [a, b],
        [b, a],
      ]) {
        offer(
          'side' + i,
          '支持' + people[i].name + '，交出另一家的盟书',
          people[j].name + '保留果位，从此自立。可收回两分人情，留给未定之局。',
          (t) => {
            t.truce = true;
            t.seats[j] = 'free';
            t.support[j] = false;
            t.backing += 2;
            add(
              t,
              '盟书退回',
              people[i].name + '得了你一句准话。' + people[j].name + '未多言，只将那一纸盟书烧成了灰。',
            );
            next(t);
          },
        );
      }
      offer(
        'fund',
        '你自己出面补偿',
        '付两分人情，各自保留颜面。此后无论谁再入盟，都照今日的规矩办。',
        (t) => {
          t.truce = true;
          t.backing -= 2;
          add(t, '两家议定', '你让出手中利益，换两家金丹各退一步。');
          next(t);
        },
        lack(2),
      );
      offer(
        'joint',
        '用两家的援手换停争',
        '用掉双方尚未兑现的盟援，换两家共同立约。此后再遇阻道，二人都不必出手。',
        (t) => {
          t.truce = true;
          t.support[a] = false;
          t.support[b] = false;
          add(t, '援约改盟书', '两尊金丹收回先前许给你的援手，立下互不侵夺的盟书。');
          next(t);
        },
        !s.support[a] || !s.support[b] ? '已有一方还过人情' : undefined,
      );
      return show(
        '两位真君，一桩旧账',
        left.name +
          '与' +
          right.name +
          '同时登门。' +
          matter +
          '。两人如今都与你同境，谁也不肯再听一句吩咐。' +
          (s.seats.includes('open') ? '最后一家还在等你。' : '最后一席已经落定。'),
      );
    }
    case 'poach': {
      offer(
        'block',
        '截断这次求金',
        '花一分人情亲自阻道。' + p.name + '退回紫府，敌方也拿不到盟友。',
        (t) => {
          t.backing--;
          settle(t, 'vacant', '你出手拦下' + enemy(t) + '。' + p.name + '不敢相争，撤法保命。');
        },
        lack(1),
      );
      offer(
        'break',
        '请已成金的盟友拆约',
        '用一次盟援换回谈判机会，免去对手两次提前布局的阻力。',
        (t) => {
          const i = t.support.indexOf(true);
          t.support[i] = false;
          t.pressure[t.current] -= 2;
          t.visits[t.current] = 0;
          add(
            t,
            '两家递话',
            people[i].name + '与' + enemy(t) + '另有一桩买卖。旧信物退回，' + p.name + '这才敢到你跟前。',
          );
          t.phase = 'offer';
        },
        !s.support.includes(true) ? '没有可用盟援' : undefined,
      );
      offer('leave', '让对方成事', '不动人情。' + p.name + '将在对方护持下证金。', (t) =>
        settle(t, 'enemy', foe + '护道十年，今天终于把' + p.name + '迎入席中。'),
      );
      return show(
        '信物早已易手',
        '前两次遣来的门人都没能见到你。' + p.name + '已经接受' + foe + '的庇护，你再许好处也迟了。',
      );
    }
    case 'select': {
      const focus = nextThreat(s);
      people.forEach((who, i) => {
        if (s.seats[i] !== 'open') return;
        const overdue = s.debts.includes('白素月') && s.seats[0] === 'open' && i !== 0;
        offer(
          'pick' + i,
          who.name + ' · ' + who.seat,
          (s.visits[i] === 2 ? '已经受敌方钦点，须拆约或阻道。' : who.home + '来书。' + who.wish) +
            (overdue ? ' 先选此人会失信于白素月。' : '') +
            (s.pressure[i] ? ' 对手已添 ' + s.pressure[i] + ' 重阻力。' : ''),
          (t) => {
            if (overdue) {
              paid(t, '白素月');
              t.pressure[0]++;
              add(t, '玉庭失约', '白素月等不到你，另向' + foe + '递了一封拜帖。');
            }
            t.current = i;
            t.phase = t.visits[i] === 2 ? 'poach' : 'offer';
            add(
              t,
              '召见' + who.name,
              '你先拆了' + who.home + '的拜帖。' + who.name + '所求的是' + who.seat + '。',
            );
          },
        );
      });
      return show(
        '谁先入席',
        '三家紫府各有所求。' +
          foe +
          '正往' +
          (focus !== undefined ? people[focus].home : '湖上') +
          '派人。若同一家两次被抢先，便会接下敌方信物。',
      );
    }
    case 'offer': {
      const other = nextThreat(s, s.current);
      const conflict = s.current === 1 && s.debts.includes('陈晦明');
      const oath = s.current === 0 && s.debts.includes('白素月');
      offer(
        'agree',
        '应下条件 · ' + p.price,
        (oath ? '还白素月旧约，取回一分人情。' : conflict ? '违背保全陈氏的旧约，陈晦明会报复。' : '') +
          (other === undefined ? '不再另收代价。' : '你让出的利益会让' + people[other].name + '多一重阻力。'),
        (t) => {
          t.promise = true;
          if (oath) {
            t.backing++;
            paid(t, '白素月');
          }
          if (conflict) {
            paid(t, '陈晦明');
            t.chen = '亡命死敌';
            t.family = '在外';
          }
          if (other !== undefined) t.pressure[other]++;
          add(
            t,
            '许下护持',
            p.name +
              '当面叩谢。你已答应' +
              p.price +
              '。' +
              (conflict ? '陈晦明一脉失去庇护，自此不再守旧约。' : ''),
          );
          t.phase = 'counter';
        },
      );
      offer(
        'command',
        '只许护道，不许别的',
        '省下让步，但此人会留一手。护道多耗一分人情。' + (oath ? '旧约仍在。' : ''),
        (t) => {
          t.promise = false;
          add(t, '留有余地', p.name + '收下了你的信物，却仍留一人在' + foe + '门外。');
          t.phase = 'counter';
        },
      );
      offer(
        'cut',
        '抢先阻道，宁可留空',
        '花一分人情封住此次机会。对方不能得人，你也少一位盟友。',
        (t) => {
          t.backing--;
          settle(t, 'vacant', '你抢在' + foe + '之前出手。' + p.name + '见势撤法，保住性命，十年之内不再求金。');
        },
        lack(1),
      );
      return show(
        p.home + '的条件',
        p.name + '在阶下等了半日，才开口道：“' + p.wish + '” 若能助其成金并结盟，' + p.reward,
      );
    }
    case 'counter': {
      const n = cost(s);
      const shield = s.support.findIndex((ok, i) => ok && i !== 2);
      const facing = s.current === 0 ? '湖上的援舟' : '山外的援手';
      const win = (t: Trial, how: string) => {
        if (t.current === 0) paid(t, '白素月');
        settle(t, 'ally', how + ' ' + p.name + '得你护持，证得' + p.seat + '，自此可与你平坐论事。');
      };
      offer(
        'guard',
        '亲自护道 · ' + n + ' 分人情',
        '调动各家牵制' + foe + '。' + p.reward,
        (t) => {
          t.backing -= n;
          win(t, '你将旧帖一一用去，拦下' + facing + '。');
        },
        lack(n),
      );
      if (shield !== -1) {
        const due = Math.max(0, n - 2);
        offer(
          'ally',
          '请' + people[shield].name + '还情',
          '耗去这次盟援，抵两分人情。另付 ' + due + ' 分。',
          (t) => {
            t.backing -= due;
            t.support[shield] = false;
            win(t, people[shield].name + (shield === 0 ? '封住湖面，敌援迟至。' : '交出密信，来使半途折返。'));
          },
          lack(due),
        );
      }
      if (s.debts.includes('宁无咎'))
        offer(
          'ning',
          '给宁无咎一处山门',
          '还他旧约。他只截同阶来使，不能替你对付真君。减一分消耗。',
          (t) => {
            paid(t, '宁无咎');
            t.backing -= n - 1;
            win(t, '宁无咎截下来使，你亲自拦下' + foe + '。');
          },
          lack(n - 1),
        );
      offer(
        'neutral',
        '两家各退一步',
        '让此人自立，双方同时收手，由你保其成金。花一分人情，不能再请他相助。',
        (t) => {
          t.backing--;
          settle(
            t,
            'free',
            '你许下两不相帮之约，' + foe + '默认了此事。' + p.name + '受你护持成金，却不再听命于任何一家。',
          );
        },
        !s.promise ? '未答应对方条件，谈不成此约' : lack(1),
      );
      offer('desert', '撤回信物', '对手接手。回收一分人情，' + p.name + '将归向' + foe + '。', (t) => {
        t.backing++;
        settle(t, 'enemy', foe + '接过此局，保下' + p.name + '。今后这张席位上坐着的是别家的盟友。');
      });
      return show(
        foe + '出手',
        '护住' +
          p.name +
          '本需一分人情。' +
          (s.pressure[s.current] ? '对手提前落子，另需 ' + s.pressure[s.current] + ' 分。' : '') +
          (s.hostile === '让地'
            ? '先前割让的灵地如今驻了敌援，另加一分。'
            : s.hostile === '袁氏'
              ? '袁氏转而支持对手，再加一分。'
              : '') +
          (!s.promise ? '未允条件，对方有二心，再加一分。' : ''),
      );
    }
    case 'aftermath': {
      if (s.chen === '亡命死敌' && !ward(s) && s.family !== '被截') {
        offer(
          'rescue',
          '亲往收拢门人',
          '动用一分人情转移弟子，放走陈晦明。',
          (t) => {
            t.backing--;
            t.family = '深藏';
            add(t, '门人远遁', '陈晦明赶到时，山中只剩空屋。');
            next(t);
          },
          lack(1),
        );
        offer('abandon', '保全眼前棋局', '顾伯安负伤。若未能及时治好，他就无法替你接引转世之身。', (t) => {
          t.family = '被截';
          add(t, '山下伏击', '顾伯安被陈晦明截伤，往后只能留在山中养伤。');
          next(t);
        });
        if (s.support[2])
          offer('help', '请萧氏护送', '兑现一次黎夏盟援，保住弟子。', (t) => {
            t.support[2] = false;
            t.family = '归山';
            add(t, '黎夏还情', '萧氏把门人送回洞府。');
            next(t);
          });
        return show('山下的死敌', '你已经是金丹，陈晦明自然避开你。可你那名筑基弟子今日得送一批人过山。');
      }
      if (s.debts.includes('青宣袁氏')) {
        offer(
          'pay',
          '照约替袁氏出面',
          '还一分人情。',
          (t) => {
            t.backing--;
            paid(t, '青宣袁氏');
            add(t, '江南旧账', '袁氏得你出面，取走当年的回书。');
            next(t);
          },
          lack(1),
        );
        offer('deny', '让来使回去', '袁氏转而相助对手，下一次护道多耗一分。', (t) => {
          t.hostile = '袁氏';
          paid(t, '青宣袁氏');
          add(t, '旧盟已散', '青宣袁氏的使者改换舟头，向' + foe + '去了。');
          next(t);
        });
        return show('故人索偿', '当年求金，青宣替你拦过一次阻道。如今他们也要你出面。');
      }
      if (s.family === '被截')
        offer(
          'heal',
          '接回顾伯安',
          '用一分人情求医，恢复弟子接引之能。',
          (t) => {
            t.backing--;
            t.family = '归山';
            add(t, '门人归来', '顾伯安伤愈，重回山门。');
            next(t);
          },
          lack(1),
        );
      if (s.support[2] && !ward(s))
        offer('escort', '请黎夏接人', '兑现盟援，门人平安归山。', (t) => {
          t.support[2] = false;
          t.family = '归山';
          add(t, '萧氏来人', '黎夏护送顾伯安回山。');
          next(t);
        });
      const pending = s.seats.includes('open');
      if (pending && !ward(s) && s.family !== '被截')
        offer(
          'move',
          '接门人入洞府',
          '花一分人情保住顾伯安的行踪。',
          (t) => {
            t.backing--;
            t.family = '深藏';
            add(t, '护住家门', '顾伯安此后不必替旁人奔波。');
            next(t);
          },
          lack(1),
        );
      offer(
        'wait',
        pending ? '再看别家拜帖' : '合上果位簿',
        pending ? '保留人情，下一家已在殿外候着。' : '清点盟约和门下得失。',
        (t) => next(t),
      );
      return show(
        '局定之后',
        p.name + '一事已有定论。' + (pending ? '余下的拜帖有了新的分量。' : '三家都已走完这一步。'),
      );
    }
    case 'legacyDue': {
      offer(
        'return',
        '让顾伯安送还旧藏',
        '再付一分人情，对印授卷，天外所留后手到此用尽。',
        (t) => {
          t.backing--;
          t.legacy = '归还';
          add(t, '故印相合', '顾伯安领那少年入门。交还的只有旧藏，不是前世的境界。');
          finish(t);
        },
        s.family === '被截' ? '顾伯安负伤，无法下山' : lack(1),
      );
      const i = s.support.indexOf(true);
      if (i >= 0)
        offer('friend', '托' + people[i].name + '接引', '耗一次盟援送卷，留门人在山中。', (t) => {
          t.legacy = '归还';
          t.support[i] = false;
          add(t, '盟友代送', people[i].name + '验过两枚印，带人去取旧卷。');
          finish(t);
        });
      offer('fail', '闭门不见', '留下旧藏，来人失去这一世的接引。', (t) => {
        t.legacy = '失约';
        finish(t);
      });
      return show(
        '半枚旧印',
        '一个凡俗少年从湖畔上山。他手里的那半枚印，与当年所托分毫不差。天外没有传来第二道旨意。',
      );
    }
    case 'end':
      return show(s.ending, s.records[s.records.length - 1].body);
  }
}

// 存档只记开局和合法指令。载入时从头重演，不能靠改数值夺席。
export function step(s: Trial, id: string, turn: number): Trial {
  if (turn !== s.actions.length) return s;
  const m = scene(s).moves.find((x) => x.id === id);
  if (!m || m.unavailable) return s;
  const t: Trial = JSON.parse(JSON.stringify(s));
  const before = t.records.length;
  m.apply(t);
  if (t.phase === 'aftermath') t.hostile = null;
  if (t.records.length === before && id !== 'aftermath/wait') add(t, m.title, m.hint);
  t.actions.push(id);
  return t;
}
export function pack(s: Trial) {
  return JSON.stringify({ v: 1, start: s.start, tide: s.tide, actions: s.actions });
}
export function unpack(raw: string): Trial {
  const x = JSON.parse(raw);
  if (
    x.v !== 1 ||
    !['purple', 'gold'].includes(x.start) ||
    !['lake', 'pass'].includes(x.tide) ||
    !Array.isArray(x.actions) ||
    x.actions.length > 50
  )
    throw Error('旧卷无法识别');
  let s = newTrial(x.start, x.tide);
  for (const id of x.actions) {
    const t = step(s, id, s.actions.length);
    if (t === s) throw Error('旧卷中有无效的落子');
    s = t;
  }
  return s;
}
