import {
  DAO_PATHS,
  PERSONALITIES,
  REALM_INDEX,
  REALM_META,
  randomName,
} from './constants';
import { ORIGIN_PRESETS } from './origins';
import {
  Character,
  Faction,
  FruitionSeat,
  GameState,
  JinDanScheme,
  LogEntry,
  MajorRealm,
  PersonalityTrait,
  QiPurity,
  RelationEntry,
} from './types';

let uidCounter = 1000;
export function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 1000)}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function calcBasePower(realm: MajorRealm, subStage: number, qiPurity: QiPurity, shentongCount: number): number {
  const base = REALM_META[realm].basePower;
  const subBonus = 1 + (subStage - 1) * 0.16;
  const purityMul = realm === 'lianqi' && qiPurity === 'zaqi' ? 0.68 : 1;
  const stMul = realm === 'zifu' ? 1 + shentongCount * 0.14 : 1;
  return Math.round(base * subBonus * purityMul * stMul);
}

export function calcDeterrence(char: Character): number {
  const idx = REALM_INDEX[char.realm];
  if (idx <= 1) return Math.min(25, Math.round(char.combatPower / 5));
  if (idx === 2) {
    // 筑基道人：光脚有一定威慑，拖家带口则顾忌大
    const raw = 38 + char.subStage * 7 + (100 - char.familySoftSpot) * 0.28;
    return Math.max(15, Math.min(82, Math.round(raw)));
  }
  if (idx === 3) {
    // 紫府真人：逃脱后报复后辈的能力堪称核威慑！
    const raw = 68 + char.subStage * 6 + char.shentongCount * 3 + (100 - char.familySoftSpot) * 0.22;
    return Math.max(55, Math.min(99, Math.round(raw)));
  }
  return 100; // 金丹以上绝对威压
}

function makeChar(params: {
  id?: string;
  name: string;
  title: string;
  gender: '男' | '女';
  age: number;
  realm: MajorRealm;
  subStage: number;
  qiPurity?: QiPurity;
  daoId: string;
  locationId: string;
  factionId: string | null;
  patronId?: string | null;
  patronFavor?: number;
  isChosenPiece?: boolean;
  familySoftSpot: number;
  personality?: PersonalityTrait;
  spiritStones?: number;
  aptitude?: number;
  shentongCount?: number;
  fruitionId?: string;
  parentId?: string;
  generation?: number;
  isPlayerBloodline?: boolean;
  hasZhujiItem?: boolean;
  hasZifuMethod?: boolean;
  hasGoldChance?: boolean;
  bio?: string[];
}): Character {
  const qiPurity: QiPurity =
    params.qiPurity ??
    (params.realm === 'taixi' ? 'none' : 'zhengfa');
  const shentongCount =
    params.shentongCount ??
    (params.realm === 'zifu' ? Math.min(5, params.subStage + 1) : params.realm === 'jindan' ? 5 : 0);
  const maxAge = REALM_META[params.realm].baseMaxAge + Math.floor(Math.random() * 25 - 8);
  const char: Character = {
    id: params.id || nextId('npc'),
    name: params.name,
    title: params.title,
    gender: params.gender,
    age: params.age,
    maxAge: Math.max(params.age + 25, maxAge),
    alive: true,
    realm: params.realm,
    subStage: params.subStage,
    cultivation: Math.floor(Math.random() * 55 + 15),
    qiPurity,
    daoId: params.daoId,
    spiritAptitude: params.aptitude ?? Math.floor(Math.random() * 35 + 50),
    combatPower: calcBasePower(params.realm, params.subStage, qiPurity, shentongCount),
    injury: 0,
    shentongCount,
    fruitionId: params.fruitionId,
    locationId: params.locationId,
    factionId: params.factionId,
    patronId: params.patronId ?? null,
    patronFavor: params.patronFavor ?? 0,
    isChosenPiece: params.isChosenPiece ?? false,
    familySoftSpot: params.familySoftSpot,
    deterrence: 0,
    faceScore: Math.floor(Math.random() * 25 + 15),
    personality: params.personality ?? pick(PERSONALITIES),
    spiritStones:
      params.spiritStones ??
      (params.realm === 'jindan'
        ? 50000
        : params.realm === 'zifu'
          ? 6000
          : params.realm === 'zhuji'
            ? 800
            : 90),
    hasZhujiItem: params.hasZhujiItem ?? false,
    hasZifuMethod: params.hasZifuMethod ?? false,
    hasGoldChance: params.hasGoldChance ?? false,
    parentId: params.parentId,
    generation: params.generation ?? 1,
    isPlayerBloodline: params.isPlayerBloodline ?? false,
    relations: {},
    bio: params.bio ?? [],
  };
  char.deterrence = calcDeterrence(char);
  return char;
}

export function linkRelation(
  chars: Record<string, Character>,
  aId: string,
  bId: string,
  typeAtoB: RelationEntry['type'],
  typeBtoA: RelationEntry['type'],
  favor: number,
  dreadAtoB = 0,
  dreadBtoA = 0,
  leverageAtoB = 0
) {
  const a = chars[aId];
  const b = chars[bId];
  if (!a || !b) return;
  a.relations[bId] = {
    targetId: bId,
    type: typeAtoB,
    favor,
    dread: dreadAtoB,
    leverage: leverageAtoB,
  };
  b.relations[aId] = {
    targetId: aId,
    type: typeBtoA,
    favor,
    dread: dreadBtoA,
    leverage: 0,
  };
}

export function createNewWorld(options: {
  playerName: string;
  playerGender: '男' | '女';
  originId: string;
  daoId: string;
}): GameState {
  const origin = ORIGIN_PRESETS.find((o) => o.id === options.originId) || ORIGIN_PRESETS[0];
  const characters: Record<string, Character> = {};
  const factions: Record<string, Faction> = {};

  // === 1. 先创造六位高悬云端的金丹真君与释教大德 ===
  const jdChanghuai = makeChar({
    id: 'jd_changhuai',
    name: '司徒玄锋',
    title: '长怀剑君（金丹）',
    gender: '男',
    age: 680,
    realm: 'jindan',
    subStage: 3,
    daoId: 'xiaojin',
    locationId: 'changhuai_mountain',
    factionId: 'fac_changhuai',
    familySoftSpot: 55,
    personality: '多疑冷酷',
    fruitionId: 'fr_xiaojin_main',
    bio: ['执掌逍金正果，坐镇长怀仙山六百载，视越国诸紫府为棋盘棋子。'],
  });
  const jdXiuyue = makeChar({
    id: 'jd_xiuyue',
    name: '公孙昭阳',
    title: '修越真君（金丹）',
    gender: '男',
    age: 740,
    realm: 'jindan',
    subStage: 3,
    daoId: 'mingyang',
    locationId: 'xiuyue_capital',
    factionId: 'fac_xiuyue',
    familySoftSpot: 60,
    personality: '体面守礼',
    fruitionId: 'fr_mingyang_main',
    bio: ['修越宗定海神针，主掌越国明阳道统，与吴国金丹在江南屡有暗斗。'],
  });
  const jdJinyu = makeChar({
    id: 'jd_jinyu',
    name: '贺赤霄',
    title: '金羽真君（金丹）',
    gender: '男',
    age: 590,
    realm: 'jindan',
    subStage: 2,
    daoId: 'zhenhuo',
    locationId: 'jinyu_peak',
    factionId: 'fac_jinyu',
    familySoftSpot: 45,
    personality: '狠厉果决',
    fruitionId: 'fr_zhenhuo_main',
    bio: ['金羽宗真君，执真火果位，性情霸道，素喜在下界培植狠辣落子。'],
  });
  const jdYuan = makeChar({
    id: 'jd_yuan',
    name: '袁承渊',
    title: '青宣真君（金丹）',
    gender: '男',
    age: 820,
    realm: 'jindan',
    subStage: 4,
    daoId: 'qingxuan',
    locationId: 'jiangnan_qingxuan',
    factionId: 'fac_jiangnan_yuan',
    familySoftSpot: 85,
    personality: '隐忍圆滑',
    fruitionId: 'fr_qingxuan_main',
    bio: ['江南青宣袁氏老祖，执掌青宣正果，门阀枝叶遍布江南越吴，威震一方。'],
  });
  const jdWu = makeChar({
    id: 'jd_wu',
    name: '陆沧溟',
    title: '太湖府水真君（金丹）',
    gender: '男',
    age: 630,
    realm: 'jindan',
    subStage: 2,
    daoId: 'fushui',
    locationId: 'wu_taihu',
    factionId: 'fac_wu_alliance',
    familySoftSpot: 70,
    personality: '贪婪逐利',
    fruitionId: 'fr_fushui_main',
    bio: ['吴国四宗九姓之水德真君，虎视越国望月湖与江南灵脉。'],
  });
  const jdZhao = makeChar({
    id: 'jd_zhao',
    name: '慧空法相',
    title: '莲花寺大德（法相/金丹）',
    gender: '男',
    age: 770,
    realm: 'jindan',
    subStage: 3,
    daoId: 'shimodao',
    locationId: 'zhao_lianhua',
    factionId: 'fac_zhao_buddha',
    familySoftSpot: 40,
    personality: '多疑冷酷',
    fruitionId: 'fr_shimo_main',
    bio: ['西境赵国莲花寺大德，与越国仙道素有旧怨，频频在西疆暗布闲棋。'],
  });

  [jdChanghuai, jdXiuyue, jdJinyu, jdYuan, jdWu, jdZhao].forEach((c) => {
    characters[c.id] = c;
  });

  // === 2. 原著果位天榜（只属于金丹！分正果、余位、闰位）===
  const fruitions: FruitionSeat[] = [
    {
      id: 'fr_mingyang_main',
      daoId: 'mingyang',
      name: '明阳正果',
      rank: '正果',
      holderId: jdXiuyue.id,
      holderName: jdXiuyue.name,
      factionName: '修越宗',
      contested: true,
    },
    {
      id: 'fr_xiaojin_main',
      daoId: 'xiaojin',
      name: '逍金正果',
      rank: '正果',
      holderId: jdChanghuai.id,
      holderName: jdChanghuai.name,
      factionName: '长怀山',
      contested: false,
    },
    {
      id: 'fr_zhenhuo_main',
      daoId: 'zhenhuo',
      name: '真火正果',
      rank: '正果',
      holderId: jdJinyu.id,
      holderName: jdJinyu.name,
      factionName: '金羽宗',
      contested: false,
    },
    {
      id: 'fr_qingxuan_main',
      daoId: 'qingxuan',
      name: '青宣正果',
      rank: '正果',
      holderId: jdYuan.id,
      holderName: jdYuan.name,
      factionName: '江南青宣袁氏',
      contested: false,
    },
    {
      id: 'fr_fushui_main',
      daoId: 'fushui',
      name: '府水正果',
      rank: '正果',
      holderId: jdWu.id,
      holderName: jdWu.name,
      factionName: '吴国四宗九姓',
      contested: true,
    },
    {
      id: 'fr_shimo_main',
      daoId: 'shimodao',
      name: '莲台法相果位',
      rank: '正果',
      holderId: jdZhao.id,
      holderName: jdZhao.name,
      factionName: '赵国莲花寺',
      contested: false,
    },
    {
      id: 'fr_taiyin_yu',
      daoId: 'taiyin',
      name: '太阴余位（残缺）',
      rank: '余位',
      holderId: null,
      holderName: null,
      factionName: null,
      contested: true,
    },
    {
      id: 'fr_lushui_yu',
      daoId: 'lushui',
      name: '渌水余位（望月虚席）',
      rank: '余位',
      holderId: null,
      holderName: null,
      factionName: null,
      contested: true,
    },
    {
      id: 'fr_shaoyang_run',
      daoId: 'shaoyang',
      name: '少阳闰位（三正二替）',
      rank: '闰位',
      holderId: null,
      holderName: null,
      factionName: null,
      contested: true,
    },
    {
      id: 'fr_duijin_run',
      daoId: 'duijin',
      name: '兑金闰位（杀伐旁支）',
      rank: '闰位',
      holderId: null,
      holderName: null,
      factionName: null,
      contested: false,
    },
  ];

  // === 3. 创造十位坐镇一方的紫府真人（把同阶当人看，在金丹面前争当狗！）===
  const zfQingchi = makeChar({
    id: 'zf_qingchi',
    name: '李清衡',
    title: '青池掌门（紫府真人）',
    gender: '男',
    age: 285,
    realm: 'zifu',
    subStage: 3,
    daoId: 'shaoyang',
    locationId: 'qingchi_mountain',
    factionId: 'fac_qingchi',
    patronId: jdXiuyue.id,
    patronFavor: 62,
    isChosenPiece: false,
    familySoftSpot: 78,
    personality: '隐忍圆滑',
    shentongCount: 4,
    bio: ['执掌青池宗，统御越国南五郡，表面威严体面，实则日夜揣摩修越宗真君心思。'],
  });
  const zfQingchi2 = makeChar({
    id: 'zf_qingchi_2',
    name: '陈晦明',
    title: '青池太上（紫府真人）',
    gender: '男',
    age: 340,
    realm: 'zifu',
    subStage: 2,
    daoId: 'taiyin',
    locationId: 'qingchi_mountain',
    factionId: 'fac_qingchi',
    patronId: jdJinyu.id,
    patronFavor: 48,
    familySoftSpot: 72,
    personality: '多疑冷酷',
    shentongCount: 3,
    bio: ['青池四家之一陈氏老祖，与掌门暗中别苗头，私下向金羽宗频频示好。'],
  });
  const zfXiao = makeChar({
    id: 'zf_xiao',
    name: '萧初庭',
    title: '黎夏紫府（真人）',
    gender: '男',
    age: 215,
    realm: 'zifu',
    subStage: 2,
    daoId: 'duijin',
    locationId: 'lixia_county',
    factionId: 'fac_xiao',
    patronId: jdChanghuai.id,
    patronFavor: 58,
    familySoftSpot: 80,
    personality: '狠厉果决',
    shentongCount: 3,
    bio: ['早年出自青池治下，证紫府后立黎夏萧氏门户，极擅在三宗间走钢丝。'],
  });
  const zfWangyue = makeChar({
    id: 'zf_wangyue',
    name: '白素月',
    title: '玉庭真人（紫府）',
    gender: '女',
    age: 260,
    realm: 'zifu',
    subStage: 2,
    daoId: 'lushui',
    locationId: 'wangyue_lake',
    factionId: 'fac_wangyue',
    patronId: jdWu.id,
    patronFavor: 44,
    familySoftSpot: 55,
    personality: '体面守礼',
    shentongCount: 3,
    bio: ['盘踞望月湖玉庭的水德紫府，手握湖上灵机，各方世家既眼红又不敢轻易撕破脸。'],
  });
  const zfZiyan = makeChar({
    id: 'zf_ziyan',
    name: '孟观澜',
    title: '紫烟真人（上七门）',
    gender: '男',
    age: 310,
    realm: 'zifu',
    subStage: 4,
    daoId: 'mingyang',
    locationId: 'ziyan_cave',
    factionId: 'fac_ziyan',
    patronId: jdXiuyue.id,
    patronFavor: 74,
    isChosenPiece: true,
    familySoftSpot: 82,
    personality: '体面守礼',
    shentongCount: 5,
    bio: ['紫烟门老牌紫府圆满，已修成五门神通，正拼死替修越真君卖命以求一线金丹契机。'],
  });
  const zfXiukui = makeChar({
    id: 'zf_xiukui',
    name: '周鹤龄',
    title: '鸺葵真人（上七门）',
    gender: '男',
    age: 295,
    realm: 'zifu',
    subStage: 3,
    daoId: 'zhengmu',
    locationId: 'xiukui_ridge',
    factionId: 'fac_xiukui',
    patronId: jdChanghuai.id,
    patronFavor: 55,
    familySoftSpot: 75,
    personality: '护短念旧',
    shentongCount: 4,
    bio: ['极护短的木德紫府，曾因仇家伤其门徒而孤身堵门十年，越国诸派皆不愿轻易惹他。'],
  });
  const zfYuan = makeChar({
    id: 'zf_yuan',
    name: '袁景明',
    title: '青宣家主（紫府圆满）',
    gender: '男',
    age: 330,
    realm: 'zifu',
    subStage: 4,
    daoId: 'qingxuan',
    locationId: 'jiangnan_qingxuan',
    factionId: 'fac_jiangnan_yuan',
    patronId: jdYuan.id,
    patronFavor: 85,
    isChosenPiece: true,
    familySoftSpot: 92,
    personality: '体面守礼',
    shentongCount: 5,
    bio: ['青宣真君嫡系子孙，江南大族当家人，手握丰厚灵资，越国紫府皆敬他三分。'],
  });
  const zfRogue = makeChar({
    id: 'zf_rogue',
    name: '宁无咎',
    title: '孤狼散修（紫府）',
    gender: '男',
    age: 245,
    realm: 'zifu',
    subStage: 2,
    daoId: 'shaoyin',
    locationId: 'xu_wasteland',
    factionId: null,
    patronId: null,
    familySoftSpot: 0, // 光脚紫府！超级核威慑！
    personality: '孤傲倔强',
    shentongCount: 3,
    bio: ['无族无派的散修紫府！因毫无家业后辈软肋，越国诸门对其极度忌惮，从不敢往死里逼他。'],
  });
  const zfXuDemon = makeChar({
    id: 'zf_xudemon',
    name: '血煞老祖',
    title: '徐国魔修（紫府）',
    gender: '男',
    age: 300,
    realm: 'zifu',
    subStage: 3,
    daoId: 'shimodao',
    locationId: 'xu_wasteland',
    factionId: 'fac_xu_demon',
    patronId: jdZhao.id,
    patronFavor: 40,
    familySoftSpot: 18,
    personality: '狠厉果决',
    shentongCount: 4,
    bio: ['盘踞北疆废土的魔道紫府，专接各大势力见不得光的黑活。'],
  });

  [zfQingchi, zfQingchi2, zfXiao, zfWangyue, zfZiyan, zfXiukui, zfYuan, zfRogue, zfXuDemon].forEach((c) => {
    characters[c.id] = c;
  });

  // === 4. 创造 15 个势力档案 ===
  const factionList: Faction[] = [
    {
      id: 'fac_lijing',
      name: '黎泾李氏',
      tier: '小族',
      region: '越国南五郡',
      homeNodeId: 'lijing_village',
      leaderId: '',
      daoId: 'taiyin',
      desc: '大黎山脚下的寒门小族，靠着几亩薄田与半卷正法在缝隙中苦苦求生。',
      overlordId: 'fac_qingchi',
      rivalFactionIds: ['fac_yu'],
      allyFactionIds: [],
    },
    {
      id: 'fac_yu',
      name: '翠微郁氏',
      tier: '筑基世家',
      region: '越国南五郡',
      homeNodeId: 'cuiwei_valley',
      leaderId: '',
      daoId: 'zhengmu',
      desc: '紧邻大黎山的灵药世家，族中有筑基道人坐镇，素来瞧不上山脚小族。',
      overlordId: 'fac_qingchi',
      rivalFactionIds: ['fac_lijing', 'fac_chi'],
      allyFactionIds: [],
    },
    {
      id: 'fac_chi',
      name: '边燕迟氏',
      tier: '筑基世家',
      region: '越国南五郡',
      homeNodeId: 'bianyan_mountain',
      leaderId: '',
      daoId: 'zhenhuo',
      desc: '青池治下悍勇世家，因边燕山要冲之利常被宗门征调打头阵。',
      overlordId: 'fac_qingchi',
      rivalFactionIds: ['fac_yu'],
      allyFactionIds: ['fac_xiao'],
    },
    {
      id: 'fac_xiao',
      name: '黎夏萧氏',
      tier: '紫府仙门',
      region: '越国南五郡',
      homeNodeId: 'lixia_county',
      leaderId: zfXiao.id,
      daoId: 'duijin',
      desc: '萧初庭证紫府后立起的显赫门阀，既敬长怀山又与青池维系体面。',
      overlordId: 'fac_changhuai',
      rivalFactionIds: ['fac_wangyue'],
      allyFactionIds: ['fac_chi'],
    },
    {
      id: 'fac_wangyue',
      name: '望月玉庭',
      tier: '紫府仙门',
      region: '越国南五郡',
      homeNodeId: 'wangyue_lake',
      leaderId: zfWangyue.id,
      daoId: 'lushui',
      desc: '独占望月湖核心水脉的紫府势力，南五郡各方皆垂涎其灵地。',
      overlordId: 'fac_wu_alliance',
      rivalFactionIds: ['fac_xiao', 'fac_qingchi'],
      allyFactionIds: [],
    },
    {
      id: 'fac_qingchi',
      name: '青池宗',
      tier: '紫府仙门',
      region: '越国南五郡',
      homeNodeId: 'qingchi_mountain',
      leaderId: zfQingchi.id,
      daoId: 'shaoyang',
      desc: '统辖越国南五郡的庞大仙门，实为青池诸家共掌，内部派系林立。',
      overlordId: 'fac_xiuyue',
      rivalFactionIds: ['fac_wangyue'],
      allyFactionIds: ['fac_ziyan'],
    },
    {
      id: 'fac_ziyan',
      name: '紫烟门',
      tier: '紫府仙门',
      region: '越国腹地',
      homeNodeId: 'ziyan_cave',
      leaderId: zfZiyan.id,
      daoId: 'mingyang',
      desc: '越国上七门之首，紫府传承稳固，紧跟修越宗步伐。',
      overlordId: 'fac_xiuyue',
      rivalFactionIds: ['fac_xiukui'],
      allyFactionIds: ['fac_qingchi'],
    },
    {
      id: 'fac_xiukui',
      name: '鸺葵门',
      tier: '紫府仙门',
      region: '越国腹地',
      homeNodeId: 'xiukui_ridge',
      leaderId: zfXiukui.id,
      daoId: 'zhengmu',
      desc: '越国上七门之一，门风护短，在越西与赵国边陲颇具威慑。',
      overlordId: 'fac_changhuai',
      rivalFactionIds: ['fac_ziyan'],
      allyFactionIds: [],
    },
    {
      id: 'fac_xiuyue',
      name: '修越宗',
      tier: '金丹仙宗',
      region: '越国腹地',
      homeNodeId: 'xiuyue_capital',
      leaderId: jdXiuyue.id,
      daoId: 'mingyang',
      desc: '越国三宗之首，明阳金丹真君坐镇，掌控越国大部正统气运。',
      overlordId: null,
      rivalFactionIds: ['fac_wu_alliance', 'fac_jinyu'],
      allyFactionIds: [],
    },
    {
      id: 'fac_changhuai',
      name: '长怀山',
      tier: '金丹仙宗',
      region: '越国腹地',
      homeNodeId: 'changhuai_mountain',
      leaderId: jdChanghuai.id,
      daoId: 'xiaojin',
      desc: '越国三宗之一，逍金剑道威震诸国，行事冷酷算无遗策。',
      overlordId: null,
      rivalFactionIds: ['fac_zhao_buddha'],
      allyFactionIds: [],
    },
    {
      id: 'fac_jinyu',
      name: '金羽宗',
      tier: '金丹仙宗',
      region: '越国腹地',
      homeNodeId: 'jinyu_peak',
      leaderId: jdJinyu.id,
      daoId: 'zhenhuo',
      desc: '越国三宗之一，真火真君坐镇，暗中收拢各方失意紫府作为暗棋。',
      overlordId: null,
      rivalFactionIds: ['fac_xiuyue'],
      allyFactionIds: [],
    },
    {
      id: 'fac_jiangnan_yuan',
      name: '江南青宣袁氏',
      tier: '金丹仙宗',
      region: '江南与诸国',
      homeNodeId: 'jiangnan_qingxuan',
      leaderId: jdYuan.id,
      daoId: 'qingxuan',
      desc: '江南道最顶级的金丹门阀，家学渊源，子弟生来便是人上人。',
      overlordId: null,
      rivalFactionIds: ['fac_wu_alliance'],
      allyFactionIds: ['fac_xiuyue'],
    },
    {
      id: 'fac_wu_alliance',
      name: '吴国四宗九姓',
      tier: '金丹仙宗',
      region: '江南与诸国',
      homeNodeId: 'wu_taihu',
      leaderId: jdWu.id,
      daoId: 'fushui',
      desc: '东邻大邦，门阀森严，频频向越国望月湖与江南渗透水德道统。',
      overlordId: null,
      rivalFactionIds: ['fac_xiuyue', 'fac_jiangnan_yuan'],
      allyFactionIds: [],
    },
    {
      id: 'fac_xu_demon',
      name: '徐国魔妖诸部',
      tier: '释魔大派',
      region: '江南与诸国',
      homeNodeId: 'xu_wasteland',
      leaderId: zfXuDemon.id,
      daoId: 'shimodao',
      desc: '北疆仙道废土中的魔修妖王，视规矩体面为无物。',
      overlordId: null,
      rivalFactionIds: ['fac_changhuai', 'fac_xiuyue'],
      allyFactionIds: [],
    },
    {
      id: 'fac_zhao_buddha',
      name: '赵国莲花寺',
      tier: '释魔大派',
      region: '江南与诸国',
      homeNodeId: 'zhao_lianhua',
      leaderId: jdZhao.id,
      daoId: 'shimodao',
      desc: '西境释教圣地，法相大德坐镇，常暗中与越国诸宗争夺灵机。',
      overlordId: null,
      rivalFactionIds: ['fac_changhuai'],
      allyFactionIds: [],
    },
  ];
  factionList.forEach((f) => {
    factions[f.id] = f;
  });

  // === 5. 筑基道人与底层活态同阶修士（构成越国真实江湖生态）===
  const zjQingchiMarket = makeChar({
    id: 'zj_qingchi_market',
    name: '顾伯安',
    title: '青池坊市执事（筑基道人）',
    gender: '男',
    age: 112,
    realm: 'zhuji',
    subStage: 2,
    daoId: 'shaoyang',
    locationId: 'meichi_market',
    factionId: 'fac_qingchi',
    patronId: zfQingchi.id,
    patronFavor: 54,
    familySoftSpot: 62,
    personality: '贪婪逐利',
    hasZhujiItem: true,
    bio: ['青池宗派驻眉尺河坊市的筑基执事，手握南五郡散修与小族的生杀大权，最喜收受孝敬。'],
  });
  const zjYu = makeChar({
    id: 'zj_yu_head',
    name: '郁长庚',
    title: '郁氏家主（筑基道人）',
    gender: '男',
    age: 138,
    realm: 'zhuji',
    subStage: 2,
    daoId: 'zhengmu',
    locationId: 'cuiwei_valley',
    factionId: 'fac_yu',
    patronId: zfQingchi2.id,
    patronFavor: 50,
    familySoftSpot: 76,
    personality: '狠厉果决',
    bio: ['翠微郁氏家主，一直盘算着吞并大黎山与周边灵田，依附青池陈氏一脉。'],
  });
  const zjChi = makeChar({
    id: 'zj_chi_head',
    name: '迟炙云',
    title: '迟氏家主（筑基道人）',
    gender: '男',
    age: 96,
    realm: 'zhuji',
    subStage: 3,
    daoId: 'zhenhuo',
    locationId: 'bianyan_mountain',
    factionId: 'fac_chi',
    patronId: zfQingchi.id,
    patronFavor: 56,
    familySoftSpot: 70,
    personality: '护短念旧',
    bio: ['边燕山迟氏当代家主，悍勇好战，极重家族体面与宗门军功。'],
  });
  const zjXiaoElder = makeChar({
    id: 'zj_xiao_elder',
    name: '萧仲远',
    title: '萧氏长老（筑基圆满）',
    gender: '男',
    age: 155,
    realm: 'zhuji',
    subStage: 4,
    daoId: 'duijin',
    locationId: 'lixia_county',
    factionId: 'fac_xiao',
    patronId: zfXiao.id,
    patronFavor: 68,
    familySoftSpot: 82,
    personality: '体面守礼',
    hasZifuMethod: true,
    bio: ['黎夏萧氏实权筑基圆满，正全力谋划宗族下一尊紫府名额。'],
  });
  const zjQingchiRival = makeChar({
    id: 'zj_qingchi_rival',
    name: '沈凌霄',
    title: '青池真传（筑基后期）',
    gender: '男',
    age: 84,
    realm: 'zhuji',
    subStage: 3,
    daoId: 'shaoyang',
    locationId: 'qingchi_mountain',
    factionId: 'fac_qingchi',
    patronId: zfQingchi.id,
    patronFavor: 70,
    familySoftSpot: 58,
    personality: '多疑冷酷',
    bio: ['青池掌门座下得意筑基弟子，视所有觊觎紫府求法名额的同门为眼中钉。'],
  });
  const zjWangyue = makeChar({
    id: 'zj_wangyue',
    name: '白若水',
    title: '玉庭护法（筑基中期）',
    gender: '女',
    age: 92,
    realm: 'zhuji',
    subStage: 2,
    daoId: 'lushui',
    locationId: 'wangyue_lake',
    factionId: 'fac_wangyue',
    patronId: zfWangyue.id,
    patronFavor: 65,
    familySoftSpot: 50,
    personality: '隐忍圆滑',
    bio: ['玉庭真人亲信，常年巡视望月湖水域，对南五郡各小族态度冷淡而体面。'],
  });
  const zjYuanRival = makeChar({
    id: 'zj_yuan_rival',
    name: '袁崇光',
    title: '青宣嫡子（筑基圆满）',
    gender: '男',
    age: 78,
    realm: 'zhuji',
    subStage: 4,
    daoId: 'qingxuan',
    locationId: 'jiangnan_qingxuan',
    factionId: 'fac_jiangnan_yuan',
    patronId: zfYuan.id,
    patronFavor: 76,
    familySoftSpot: 88,
    personality: '孤傲倔强',
    bio: ['江南青宣袁氏嫡长一脉天骄，自视甚高，正争夺老祖钦点的紫府灵地。'],
  });
  const zjRogue = makeChar({
    id: 'zj_rogue_wolf',
    name: '秦晦',
    title: '独行道人（筑基散修）',
    gender: '男',
    age: 144,
    realm: 'zhuji',
    subStage: 3,
    daoId: 'shaoyin',
    locationId: 'meichi_market',
    factionId: null,
    patronId: null,
    familySoftSpot: 0,
    personality: '狠厉果决',
    bio: ['常在越国南五郡游荡的筑基散修，光脚无牵挂，连郁氏和迟氏见了都要客气三分。'],
  });

  [
    zjQingchiMarket,
    zjYu,
    zjChi,
    zjXiaoElder,
    zjQingchiRival,
    zjWangyue,
    zjYuanRival,
    zjRogue,
  ].forEach((c) => {
    characters[c.id] = c;
  });

  factions['fac_yu'].leaderId = zjYu.id;
  factions['fac_chi'].leaderId = zjChi.id;

  // 黎泾村老族长
  const lqLijingElder = makeChar({
    id: 'lq_lijing_elder',
    name: '李通崖',
    title: '黎泾执事（练气七层）',
    gender: '男',
    age: 46,
    realm: 'lianqi',
    subStage: 7,
    qiPurity: 'zhengfa',
    daoId: 'taiyin',
    locationId: 'lijing_village',
    factionId: 'fac_lijing',
    patronId: zjQingchiMarket.id,
    patronFavor: 28,
    familySoftSpot: 75,
    personality: '狠厉果决',
    bio: ['大黎山李氏中坚人物，行事狠辣果决，极有政治远见，一心想带家族杀出山沟。'],
  });
  characters[lqLijingElder.id] = lqLijingElder;
  factions['fac_lijing'].leaderId = lqLijingElder.id;

  // 批量生成 18 名各处活跃的练气/胎息/筑基同阶 NPC，让江湖真正热闹
  const ambientConfigs: Array<{
    loc: string;
    fac: string | null;
    realm: MajorRealm;
    sub: number;
    purity: QiPurity;
    patron?: string;
    soft: number;
    surname?: string;
  }> = [
    { loc: 'meichi_market', fac: null, realm: 'taixi', sub: 5, purity: 'none', soft: 5 },
    { loc: 'meichi_market', fac: null, realm: 'lianqi', sub: 3, purity: 'zaqi', soft: 0 },
    { loc: 'meichi_market', fac: null, realm: 'lianqi', sub: 6, purity: 'zhengfa', patron: zjQingchiMarket.id, soft: 15 },
    { loc: 'meichi_market', fac: 'fac_yu', realm: 'lianqi', sub: 5, purity: 'zhengfa', patron: zjYu.id, soft: 50, surname: '郁' },
    { loc: 'lijing_village', fac: 'fac_lijing', realm: 'taixi', sub: 5, purity: 'none', soft: 45, surname: '李' },
    { loc: 'lijing_village', fac: 'fac_lijing', realm: 'lianqi', sub: 3, purity: 'zhengfa', soft: 50, surname: '李' },
    { loc: 'cuiwei_valley', fac: 'fac_yu', realm: 'lianqi', sub: 7, purity: 'zhengfa', patron: zjYu.id, soft: 60, surname: '郁' },
    { loc: 'bianyan_mountain', fac: 'fac_chi', realm: 'lianqi', sub: 8, purity: 'zhengfa', patron: zjChi.id, soft: 55, surname: '迟' },
    { loc: 'wangyue_lake', fac: 'fac_wangyue', realm: 'lianqi', sub: 8, purity: 'zhengfa', patron: zjWangyue.id, soft: 45, surname: '白' },
    { loc: 'lixia_county', fac: 'fac_xiao', realm: 'lianqi', sub: 9, purity: 'zhengfa', patron: zjXiaoElder.id, soft: 68, surname: '萧' },
    { loc: 'qingchi_mountain', fac: 'fac_qingchi', realm: 'lianqi', sub: 9, purity: 'zhengfa', patron: zfQingchi.id, soft: 55 },
    { loc: 'qingchi_mountain', fac: 'fac_qingchi', realm: 'zhuji', sub: 1, purity: 'zhengfa', patron: zfQingchi2.id, soft: 64 },
    { loc: 'ziyan_cave', fac: 'fac_ziyan', realm: 'zhuji', sub: 2, purity: 'zhengfa', patron: zfZiyan.id, soft: 66 },
    { loc: 'xiukui_ridge', fac: 'fac_xiukui', realm: 'zhuji', sub: 2, purity: 'zhengfa', patron: zfXiukui.id, soft: 65 },
    { loc: 'xiuyue_capital', fac: 'fac_xiuyue', realm: 'zifu', sub: 2, purity: 'zhengfa', patron: jdXiuyue.id, soft: 78 },
    { loc: 'changhuai_mountain', fac: 'fac_changhuai', realm: 'zifu', sub: 3, purity: 'zhengfa', patron: jdChanghuai.id, soft: 74 },
    { loc: 'jiangnan_qingxuan', fac: 'fac_jiangnan_yuan', realm: 'zhuji', sub: 2, purity: 'zhengfa', patron: zfYuan.id, soft: 80, surname: '袁' },
    { loc: 'xu_wasteland', fac: 'fac_xu_demon', realm: 'zhuji', sub: 2, purity: 'zhengfa', patron: zfXuDemon.id, soft: 10 },
  ];

  ambientConfigs.forEach((cfg) => {
    const { name, gender } = randomName(cfg.surname);
    const daoId = cfg.fac && factions[cfg.fac] ? factions[cfg.fac].daoId : pick(DAO_PATHS).id;
    const facName = cfg.fac && factions[cfg.fac] ? factions[cfg.fac].name : '散修';
    const title =
      cfg.realm === 'zifu'
        ? `${facName}长老（紫府真人）`
        : cfg.realm === 'zhuji'
          ? `${facName}${cfg.fac ? '执事' : ''}（筑基道人）`
          : `${facName}${cfg.purity === 'zaqi' ? '杂气修士' : '子弟'}`;
    const age =
      cfg.realm === 'zifu'
        ? 210 + Math.floor(Math.random() * 90)
        : cfg.realm === 'zhuji'
          ? 70 + Math.floor(Math.random() * 60)
          : 22 + Math.floor(Math.random() * 25);
    const c = makeChar({
      name,
      title,
      gender,
      age,
      realm: cfg.realm,
      subStage: cfg.sub,
      qiPurity: cfg.purity,
      daoId,
      locationId: cfg.loc,
      factionId: cfg.fac,
      patronId: cfg.patron || null,
      patronFavor: cfg.patron ? 42 + Math.floor(Math.random() * 28) : 0,
      familySoftSpot: cfg.soft,
      bio: [`活跃于越国江湖的${title}，正在谋求更高一步。`],
    });
    characters[c.id] = c;
  });

  // === 6. 创建玩家主角（依五大出身精准定制世界关系！）===
  const playerId = 'player_main';
  const startAge =
    origin.startRealm === 'zhuji' ? (origin.id === 'origin_jindan_scion' ? 36 : 42) : origin.startRealm === 'lianqi' ? 24 : 18;

  let patronId: string | null = null;
  let patronFavor = 0;
  let hasZhujiItem = false;
  let hasZifuMethod = false;
  let dynastyName = '散人';
  let title = '游方修士';

  if (origin.id === 'origin_rogue') {
    dynastyName = `${options.playerName}一脉`;
    title = '眉尺散修';
  } else if (origin.id === 'origin_lijing') {
    dynastyName = '大黎黎泾李氏';
    title = '黎泾后生';
  } else if (origin.id === 'origin_sect_noble') {
    dynastyName = '黎夏萧氏支脉';
    title = '萧氏正法子弟';
    patronId = zjXiaoElder.id;
    patronFavor = 45;
  } else if (origin.id === 'origin_zifu_heir') {
    dynastyName = '青池少主脉';
    title = '青池亲传道人';
    patronId = zfQingchi.id;
    patronFavor = 58;
    hasZhujiItem = false;
  } else if (origin.id === 'origin_jindan_scion') {
    dynastyName = '江南青宣袁氏';
    title = '青宣真君嫡孙（筑基道人）';
    patronId = jdYuan.id;
    patronFavor = 65;
    hasZifuMethod = true;
  }

  const player = makeChar({
    id: playerId,
    name: options.playerName,
    title,
    gender: options.playerGender,
    age: startAge,
    realm: origin.startRealm,
    subStage: origin.startSubStage,
    qiPurity: origin.qiPurity,
    daoId: options.daoId,
    locationId: origin.startLocationId,
    factionId: origin.startFactionId,
    patronId,
    patronFavor,
    isChosenPiece: origin.id === 'origin_jindan_scion',
    familySoftSpot: origin.familySoftSpot,
    personality: '狠厉果决',
    spiritStones: origin.spiritStones,
    aptitude: origin.aptitude,
    hasZhujiItem,
    hasZifuMethod,
    generation: 1,
    isPlayerBloodline: true,
    bio: [`越历三百十二年，以「${origin.name}」出身踏入残酷仙途。`],
  });
  characters[playerId] = player;

  // 依据出身建立初始关系网（尤其金丹后裔的人上人待遇！）
  if (origin.id === 'origin_lijing') {
    linkRelation(characters, playerId, lqLijingElder.id, '长辈', '子嗣', 58, 15, 0);
    lqLijingElder.isPlayerBloodline = true;
  } else if (origin.id === 'origin_sect_noble') {
    linkRelation(characters, playerId, zjXiaoElder.id, '靠山', '门下', 46, 35, 0);
    linkRelation(characters, playerId, zfXiao.id, '长辈', '门下', 25, 85, 0);
  } else if (origin.id === 'origin_zifu_heir') {
    linkRelation(characters, playerId, zfQingchi.id, '师尊', '弟子', 60, 80, 0);
    linkRelation(characters, playerId, zjQingchiRival.id, '劲敌', '劲敌', -35, 30, 30);
  } else if (origin.id === 'origin_jindan_scion') {
    // 真正的人上人！祖上是金丹真君，越国紫府见了都要陪笑结善缘！
    linkRelation(characters, playerId, jdYuan.id, '长辈', '子嗣', 68, 100, 0);
    linkRelation(characters, playerId, zfYuan.id, '长辈', '子嗣', 62, 65, 25);
    linkRelation(characters, playerId, zjYuanRival.id, '劲敌', '劲敌', -42, 35, 45);
    // 越国诸紫府听闻青宣真君嫡孙大名，天然高好感+极度忌惮老祖威压！
    [zfQingchi, zfXiao, zfWangyue, zfZiyan].forEach((zf) => {
      linkRelation(characters, playerId, zf.id, '相识', '相识', 48, 30, 88);
    });
    // 给金丹后裔一名同血脉年幼堂弟/子弟作为备选传人
    const cousin = makeChar({
      name: '袁清晏',
      title: '青宣支脉后辈',
      gender: '男',
      age: 19,
      realm: 'lianqi',
      subStage: 6,
      qiPurity: 'zhengfa',
      daoId: 'qingxuan',
      locationId: 'jiangnan_qingxuan',
      factionId: 'fac_jiangnan_yuan',
      patronId: playerId,
      familySoftSpot: 80,
      generation: 2,
      isPlayerBloodline: true,
      bio: ['江南青宣袁氏年轻一辈，对你马首是瞻。'],
    });
    characters[cousin.id] = cousin;
    linkRelation(characters, playerId, cousin.id, '子嗣', '长辈', 65, 0, 50);
  }

  // === 7. 天下金丹棋局（紫府求金必须顺势入局当落子！）===
  const jindanSchemes: JinDanScheme[] = [
    {
      id: 'sch_wangyue_water',
      title: '望月湖渌水余位之争',
      instigatorId: jdWu.id,
      targetFactionId: 'fac_wangyue',
      rivalJindanId: jdXiuyue.id,
      daoId: 'lushui',
      progress: 42,
      intensity: '试探',
      desc: '吴国府水真君欲借玉庭真人渗透越国南五郡，修越明阳真君冷眼旁观，正物色越国紫府作刀剪除吴国羽翼。',
    },
    {
      id: 'sch_qingchi_split',
      title: '青池南五郡易帜暗流',
      instigatorId: jdJinyu.id,
      targetFactionId: 'fac_qingchi',
      rivalJindanId: jdXiuyue.id,
      daoId: 'shaoyang',
      progress: 34,
      intensity: '暗流',
      desc: '金羽真君暗中扶植青池陈氏一脉，意在撬动修越宗在南五郡的根基，少阳闰位因此隐隐松动。',
    },
    {
      id: 'sch_west_buddha',
      title: '越西释仙道争',
      instigatorId: jdZhao.id,
      targetFactionId: 'fac_xiukui',
      rivalJindanId: jdChanghuai.id,
      daoId: 'xiaojin',
      progress: 50,
      intensity: '试探',
      desc: '赵国莲花寺借徐国魔修试探长怀山边防，司徒剑君亟需狠辣紫府替其扫荡西疆。',
    },
  ];

  const initLogs: LogEntry[] = [
    {
      id: nextId('log'),
      year: 312,
      season: 1,
      category: '大势',
      title: `越历三百十二年 · ${origin.name}`,
      content: `${options.playerName}以「${origin.name}」踏入越国修仙界。${origin.desc}`,
      important: true,
    },
    {
      id: nextId('log'),
      year: 312,
      season: 1,
      category: '大势',
      title: '修仙界铁律铭心',
      content:
        '筑基以下泥潭互咬，紫府往上讲究体面与站队；莫轻易把能捏死你后辈的同阶逼上绝路而不斩草除根；更切记不可对高一大境的上修心怀不轨——紫府命神通改筑基意志如翻掌，金丹真君视紫府如人视犬！',
    },
  ];

  return {
    started: true,
    year: 312,
    season: 1,
    ap: 3,
    maxAp: 3,
    playerId,
    originId: origin.id,
    dynastyName,
    lineageCount: 1,
    characters,
    factions,
    fruitions,
    jindanSchemes,
    logs: initLogs,
    activeEvent: null,
    gameOver: null,
    dlcFlags: {
      goldenFingerEnabled: false,
      activeGoldenFinger: null,
    },
  };
}
