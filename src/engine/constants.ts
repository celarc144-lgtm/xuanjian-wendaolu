import { DaoPathDef, MajorRealm, PersonalityTrait } from './types';

export const SEASON_NAMES = ['', '春', '夏', '秋', '冬'] as const;

export const REALM_ORDER: MajorRealm[] = [
  'taixi',
  'lianqi',
  'zhuji',
  'zifu',
  'jindan',
  'daotai',
];

export const REALM_INDEX: Record<MajorRealm, number> = {
  taixi: 0,
  lianqi: 1,
  zhuji: 2,
  zifu: 3,
  jindan: 4,
  daotai: 5,
};

export const REALM_META: Record<
  MajorRealm,
  {
    name: string;
    honorific: string;
    maxSubStage: number;
    baseMaxAge: number;
    basePower: number;
    color: string;
    badgeClass: string;
    statusDesc: string;
  }
> = {
  taixi: {
    name: '胎息',
    honorific: '凡胎',
    maxSubStage: 6,
    baseMaxAge: 88,
    basePower: 15,
    color: '#9ca3af',
    badgeClass: 'bg-zinc-800/90 text-zinc-300 border-zinc-600/50',
    statusDesc: '凡俗启灵之始，分玄景、承明、周行、青元、玉京、灵初六轮。',
  },
  lianqi: {
    name: '练气',
    honorific: '修士',
    maxSubStage: 9,
    baseMaxAge: 135,
    basePower: 45,
    color: '#3fb89a',
    badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-600/40',
    statusDesc: '服气开海，分九层。正法方可谋筑基，杂气终生困死练气。',
  },
  zhuji: {
    name: '筑基',
    honorific: '道人',
    maxSubStage: 4,
    baseMaxAge: 300,
    basePower: 220,
    color: '#60a5fa',
    badgeClass: 'bg-sky-950/90 text-sky-300 border-sky-500/45',
    statusDesc: '碎六轮筑仙基，寿约三百载，在越国已是执掌一地的体面人物。',
  },
  zifu: {
    name: '紫府',
    honorific: '真人',
    maxSubStage: 4,
    baseMaxAge: 520,
    basePower: 1800,
    color: '#b48bff',
    badgeClass: 'bg-violet-950/90 text-violet-300 border-violet-500/50',
    statusDesc: '炼神孕五门神通，寿约五百载。上修把你当人看，但对金丹仍是棋子。',
  },
  jindan: {
    name: '金丹',
    honorific: '真君',
    maxSubStage: 4,
    baseMaxAge: 1400,
    basePower: 35000,
    color: '#f2cf7e',
    badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-500/60',
    statusDesc: '求金性、证大道果位，一念定一国兴衰，俯瞰紫府如人视犬。',
  },
  daotai: {
    name: '道胎',
    honorific: '道胎',
    maxSubStage: 1,
    baseMaxAge: 9999,
    basePower: 999999,
    color: '#f87171',
    badgeClass: 'bg-rose-950/90 text-rose-200 border-rose-500/60',
    statusDesc: '金丹之后为道胎，再上为金仙、仙君、玄主。金仙及以上通常远赴天外。',
  },
};

export const TAIXI_WHEEL_NAMES = [
  '',
  '玄景轮（一关）',
  '承明轮',
  '周行轮（二关）',
  '青元轮',
  '玉京轮（三关）',
  '灵初轮（圆满）',
];

export const FOUR_STAGE_NAMES = ['', '初期', '中期', '后期', '圆满'];

export const ZIFU_SHENTONG_SLOTS = ['命神通', '术神通', '身神通', '目神通', '灵神通'];

export function formatRealm(realm: MajorRealm, subStage: number, qiPurity?: string): string {
  const meta = REALM_META[realm];
  if (realm === 'taixi') {
    return `胎息 · ${TAIXI_WHEEL_NAMES[subStage] || `${subStage}轮`}`;
  }
  if (realm === 'lianqi') {
    const tag = qiPurity === 'zaqi' ? '（杂气）' : qiPurity === 'zhengfa' ? '（正法）' : '';
    return `练气${subStage}层${tag}`;
  }
  if (realm === 'daotai') {
    return '道胎';
  }
  return `${meta.name}${FOUR_STAGE_NAMES[subStage] || ''}`;
}

// 原著阴阳五行道途与正统神通名录（严格考据自《玄鉴仙族》原著）
export const DAO_PATHS: DaoPathDef[] = [
  {
    id: 'taiyin',
    name: '太阴',
    category: '阴阳',
    desc: '《太阴吐纳养轮经》《月湖映秋诀》一脉，清冷玄寂，擅神魂、破妄与隐匿。望月湖与南五郡颇多残法与夜月凛气。',
    classicSpellNames: ['湖月秋', '仪对影', '结璘章', '夜光府', '诣太素'],
  },
  {
    id: 'mingyang',
    name: '明阳',
    category: '阴阳',
    desc: '《金殿煌元诀》《明华煌元经》一脉，煌煌正大，旧魏皇室与江南明阳道统根基深厚，证「明华煌阳御交性」。',
    classicSpellNames: ['谒天门', '赤断簇', '君蹈危', '帝观元', '天下明'],
  },
  {
    id: 'shaoyang',
    name: '少阳',
    category: '阴阳',
    desc: '阳德生发锐进一脉，青池宗及越国仙门多有涉猎，神通进退有度。',
    classicSpellNames: ['邪绝求', '奉东君', '目骋怀', '相诀观', '扶光耀'],
  },
  {
    id: 'shaoyin',
    name: '阙阴',
    category: '阴阳',
    desc: '上古四阴之一，诡谲幽深，擅掩蔽、疑阵与暗中保命，令同阶极难绝杀。',
    classicSpellNames: ['参疑室', '不紫衣', '不二與', '掩蔽服', '沉阴诏'],
  },
  {
    id: 'lushui',
    name: '渌水',
    category: '水德',
    desc: '水德五道之清浊之水，千年前清池魔君曾证渌水果位，望月湖水域最易接引其灵机，求「渌水午元符语性」。',
    classicSpellNames: ['洞泉声', '如重浊', '丑葵藏', '清夕雨', '洗劫露'],
  },
  {
    id: 'fushui',
    name: '坎水',
    category: '水德',
    desc: '《玄水剑诀》《江河一气诀》一脉，代表江河奔腾、习险坎直，求「甲子坎水千讷性」。',
    classicSpellNames: ['浩瀚海', '溪上翁', '长云暗', '入坎窞', '恨江去'],
  },
  {
    id: 'xiaojin',
    name: '逍金',
    category: '金德',
    desc: '金德锋锐正统，长怀山剑道传承威震越国，兼得逍遥与断岳之利。',
    classicSpellNames: ['望商锋', '逍遥游', '镂金石', '天金胄', '今去故'],
  },
  {
    id: 'duijin',
    name: '兑金',
    category: '金德',
    desc: '金德肃杀一脉，越国世家（如黎夏萧氏）颇喜修习，杀伐凌厉。',
    classicSpellNames: ['金窍心', '位从孚', '君兑隅', '不穷锋', '杀收宫'],
  },
  {
    id: 'zhengmu',
    name: '正木',
    category: '木德',
    desc: '木德正统，常与集木替参，生机绵长、延寿疗伤俱佳，世家最爱用来绵延族运。',
    classicSpellNames: ['背南行', '位从专', '见查语', '木成方', '定元春'],
  },
  {
    id: 'zhenhuo',
    name: '真火',
    category: '火德',
    desc: '火德炽烈正统，常参离火法门，斗法霸道绝伦，越国金羽宗与边燕迟氏多修火德。',
    classicSpellNames: ['雉离行', '天兜火', '治命神', '三昧全', '折焚尽'],
  },
  {
    id: 'qingxuan',
    name: '戊土 · 青宣',
    category: '土德',
    desc: '土德厚重正统，江南袁氏等金丹门阀世代执掌，最重礼法门庭与地脉秩序。',
    classicSpellNames: ['受抚顶', '戊心岩', '仙无漏', '山河镇', '厚土载'],
  },
  {
    id: 'shimodao',
    name: '释魔旁门',
    category: '释魔',
    desc: '西境赵国莲花寺释教（摩诃、法相、世尊）或北疆徐国魔道，与越国紫府金丹仙道殊途。',
    classicSpellNames: ['摩诃印', '法相身', '业火莲', '往生泉', '照夭胎'],
  },
];

export function getDaoById(id: string): DaoPathDef {
  return DAO_PATHS.find((d) => d.id === id) || DAO_PATHS[0];
}

export const PERSONALITIES: PersonalityTrait[] = [
  '狠厉果决',
  '隐忍圆滑',
  '贪婪逐利',
  '体面守礼',
  '多疑冷酷',
  '孤傲倔强',
  '护短念旧',
  '道心纯粹',
];

export const SURNAMES = [
  '李', '萧', '迟', '郁', '白', '袁', '陈', '陆', '宁', '沈',
  '宋', '顾', '孟', '赵', '周', '秦', '谢', '裴', '贺', '司徒',
];

export const GIVEN_NAMES_MALE = [
  '通崖', '项平', '玄锋', '景明', '承渊', '炙云', '行舟', '伯安', '仲远',
  '清衡', '晦明', '昭然', '镇岳', '凌霄', '崇光', '长庚', '守正', '无咎', '修远',
  '渊渟', '子衿', '元晦', '季平', '敬之', '道玄', '鹤龄', '鸣玉', '观澜', '扶风',
];

export const GIVEN_NAMES_FEMALE = [
  '曦治', '清婉', '玄霜', '素月', '玉真', '灵筠', '知微', '云舒', '若水', '绛雪',
  '明月', '青鸾', '凝霜', '徽音', '静姝', '兰馨', '映雪', '挽云', '疏影', '昭华',
];

export function randomName(surname?: string, gender?: '男' | '女'): { name: string; gender: '男' | '女' } {
  const g: '男' | '女' = gender || (Math.random() < 0.65 ? '男' : '女');
  const s = surname || SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
  const pool = g === '男' ? GIVEN_NAMES_MALE : GIVEN_NAMES_FEMALE;
  const given = pool[Math.floor(Math.random() * pool.length)];
  return { name: s + given, gender: g };
}
