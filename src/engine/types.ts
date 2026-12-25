// 《玄鉴仙族 · 问道录》核心数据结构

export type MajorRealm =
  | 'taixi'    // 胎息境（六轮）
  | 'lianqi'   // 练气境（九层，正法/杂气）
  | 'zhuji'    // 筑基境（道人）
  | 'zifu'     // 紫府境（真人，五神通）
  | 'jindan'   // 金丹境（真君，果位/余位/闰位）
  | 'daotai';  // 道胎境；其上金仙、仙君、玄主不参与常规人间演算

export type QiPurity = 'none' | 'zaqi' | 'zhengfa'; // 未入练气 / 杂气（终生无望筑基） / 正法

export type DaoCategory = '阴阳' | '金德' | '木德' | '水德' | '火德' | '土德' | '释魔';

export type FruitionRank = '正果' | '余位' | '闰位';

export type PersonalityTrait =
  | '狠厉果决'
  | '隐忍圆滑'
  | '贪婪逐利'
  | '体面守礼'
  | '多疑冷酷'
  | '孤傲倔强'
  | '护短念旧'
  | '道心纯粹';

export type RelationType =
  | '道侣'
  | '子嗣'
  | '长辈'
  | '师尊'
  | '弟子'
  | '靠山'
  | '门下'
  | '盟友'
  | '劲敌'
  | '亡命死敌'
  | '相识';

export interface DaoPathDef {
  id: string;
  name: string;
  category: DaoCategory;
  desc: string;
  classicSpellNames: string[]; // 对应神通/法门意象
}

export interface FruitionSeat {
  id: string;
  daoId: string;
  name: string;        // 如「明阳正果」「渌水正果」
  rank: FruitionRank;  // 正果 / 余位 / 闰位
  holderId: string | null; // 当前占据的金丹真君 ID，null 为空缺
  holderName: string | null;
  factionName: string | null;
  contested: boolean;  // 是否处于道争动荡中
}

export interface MapNode {
  id: string;
  name: string;
  region: '越国南五郡' | '越国腹地' | '江南与诸国';
  x: number; // SVG 0..1000
  y: number; // SVG 0..640
  spiritLevel: 1 | 2 | 3 | 4 | 5; // 灵氛品阶
  factionId: string;
  factionName: string;
  tier: '村落' | '坊市' | '灵地' | '世家' | '仙门' | '仙宗' | '险地' | '释魔大派';
  desc: string;
  neighbors: string[];
  hasZifuWatch: boolean;   // 是否有紫府坐镇（压制筑基及以下乱来）
  hasJindanWatch: boolean; // 是否有金丹显世（绝对天威）
}

export interface Faction {
  id: string;
  name: string;
  tier: '小族' | '筑基世家' | '紫府仙门' | '金丹仙宗' | '释魔大派';
  region: string;
  homeNodeId: string;
  leaderId: string;
  daoId: string;
  desc: string;
  overlordId: string | null; // 依附的上宗/宗主势力
  rivalFactionIds: string[];
  allyFactionIds: string[];
}

export interface RelationEntry {
  targetId: string;
  type: RelationType;
  favor: number;      // 好感 -100..100
  dread: number;      // 忌惮 0..100（核威慑：怕你逃了杀他后辈！）
  leverage: number;   // 把柄/人情 0..100
}

export interface Character {
  id: string;
  name: string;
  title: string;        // 尊号/身份，如「青池执事」「道人」「真人」「真君」
  gender: '男' | '女';
  age: number;
  maxAge: number;
  alive: boolean;
  deathReason?: string;

  // 修行属性
  realm: MajorRealm;
  subStage: number;     // 胎息1-6轮 / 练气1-9层 / 筑基1-4 / 紫府1-4 / 金丹1-4
  cultivation: number;  // 当前层进度 0..100
  qiPurity: QiPurity;   // 练气正法/杂气
  daoId: string;        // 主修道途
  spiritAptitude: number; // 灵窍资质 1..100
  combatPower: number;  // 同阶战力系数（绝不能凭它跨大境界！）
  injury: number;       // 伤势 0..100（重伤降低战力与寿元）
  shentongCount: number; // 紫府炼就神通数 0..5（满5方有资格求金）
  fruitionId?: string;  // 若为金丹，占据的果位ID

  // 政治、性格与社会网络
  locationId: string;
  factionId: string | null;
  patronId: string | null;       // 直接靠山/效忠的上修 ID
  patronFavor: number;           // 上修垂青度 0..100（争当狗/落子核心数值）
  isChosenPiece: boolean;        // 是否已成为大人物正式落子
  familySoftSpot: number;        // 软肋/家业拖累 0..100（0=光脚无牵挂，高=拖家带口怕被报复）
  deterrence: number;            // 对同阶威慑力 0..100（光脚紫府/筑基极高）
  faceScore: number;             // 体面与名声 -100..100（太低会坏规矩遭公讨）
  personality: PersonalityTrait;
  spiritStones: number;          // 灵石/资源
  hasZhujiItem: boolean;         // 是否握有筑基灵物
  hasZifuMethod: boolean;        // 是否握有紫府求法传承
  hasGoldChance: boolean;        // 是否获金丹大人物默许的求金契机

  // 关系与家谱
  parentId?: string;
  generation: number;
  isPlayerBloodline: boolean;    // 是否属于玩家血脉/传人池（可传位）
  relations: Record<string, RelationEntry>;
  bio: string[];
}

export interface JinDanScheme {
  id: string;
  title: string;
  instigatorId: string;   // 执棋金丹真君
  targetFactionId: string;
  rivalJindanId: string;  // 对弈的另一位金丹真君
  daoId: string;
  progress: number;       // 0..100
  intensity: '暗流' | '试探' | '白热' | '将崩';
  desc: string;
}

export interface LogEntry {
  id: string;
  year: number;
  season: number; // 1春 2夏 3秋 4冬
  category: '修行' | '博弈' | '大势' | '血仇' | '家族' | '突破';
  title: string;
  content: string;
  important?: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  riskTag?: '体面' | '狠辣' | '屈辱求生' | '豪赌' | '借势' | '谨守规矩';
  disabled?: boolean;
  disabledReason?: string;
}

export interface ActiveEvent {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  npcId?: string;
  choices: EventChoice[];
  kind: 'narrative' | 'encounter' | 'retaliation' | 'patron_order' | 'jindan_wave';
  payload?: Record<string, string | number>;
}

export interface OriginPreset {
  id: string;
  name: string;
  tagline: string;
  difficulty: '极难' | '硬核' | '适中' | '优渥' | '人上人';
  startRealm: MajorRealm;
  startSubStage: number;
  qiPurity: QiPurity;
  startLocationId: string;
  startFactionId: string | null;
  spiritStones: number;
  aptitude: number;
  familySoftSpot: number;
  hasPatronRole: 'none' | 'zhuji' | 'zifu' | 'jindan_ancestor';
  desc: string;
  flavorQuote: string;
}

export interface GameState {
  started: boolean;
  year: number;          // 越历纪年
  season: number;        // 1..4
  ap: number;            // 本季剩余行动力
  maxAp: number;
  playerId: string;
  originId: string;
  dynastyName: string;   // 家族/名号，如「大黎李氏」或「散人」
  lineageCount: number;  // 第几代主角（支持传位）

  characters: Record<string, Character>;
  factions: Record<string, Faction>;
  fruitions: FruitionSeat[];
  jindanSchemes: JinDanScheme[];

  logs: LogEntry[];
  activeEvent: ActiveEvent | null;
  gameOver: {
    deadName: string;
    realmText: string;
    cause: string;
    epitaph: string;
    heirIds: string[]; // 可选传位的子嗣或亲传弟子
  } | null;

  // 预留 DLC/金手指扩展位（当前主体纯净关闭）
  dlcFlags: {
    goldenFingerEnabled: boolean;
    activeGoldenFinger: string | null;
  };
}
