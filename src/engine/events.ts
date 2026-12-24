import { REALM_INDEX, formatRealm, getDaoById } from './constants';
import { getMapNode } from './mapData';
import { ActiveEvent, Character, GameState } from './types';
import { nextId } from './worldGen';

export function checkSeasonalEvent(state: GameState): ActiveEvent | null {
  const player = state.characters[state.playerId];
  if (!player || !player.alive) return null;

  const pIdx = REALM_INDEX[player.realm];
  const node = getMapNode(player.locationId);

  // 1. 最高优先级：亡命死敌疯狂报复你家后辈！（核威慑反噬）
  const deadlyEnemies = Object.values(state.characters).filter(
    (c) =>
      c.alive &&
      c.id !== player.id &&
      player.relations[c.id]?.type === '亡命死敌' &&
      REALM_INDEX[c.realm] >= Math.max(1, pIdx - 1)
  );
  if (deadlyEnemies.length > 0 && player.familySoftSpot >= 18 && Math.random() < 0.42) {
    const enemy = deadlyEnemies[Math.floor(Math.random() * deadlyEnemies.length)];
    const bloodlineHeirs = Object.values(state.characters).filter(
      (c) => c.alive && c.isPlayerBloodline && c.id !== player.id && REALM_INDEX[c.realm] < REALM_INDEX[enemy.realm]
    );
    const victim = bloodlineHeirs[0];
    return {
      id: nextId('evt'),
      kind: 'retaliation',
      npcId: enemy.id,
      title: `暗箭难防 · 亡命死敌「${enemy.name}」截杀后辈`,
      subtitle: `${formatRealm(enemy.realm, enemy.subStage)}的亡命报复`,
      description: victim
        ? `当初你未能将${enemy.name}当场绝杀，如今这光脚亡命之徒潜伏在${node.name}外山道上，竟直接截住了你家外出的后辈「${victim.name}」！${enemy.name}传音讥笑：“你既坏了规矩不留活口，你底下的人以后也别想出山门一步！”`
        : `你昔日未曾杀绝的死敌「${enemy.name}」潜伏在外，暗中毁掉你两处灵田商队，并斩杀了几名外门管事。坊间都在议论：招惹了一个光脚跑掉的${formatRealm(enemy.realm, enemy.subStage)}，真是无穷后患！`,
      payload: victim ? { victimId: victim.id } : {},
      choices: [
        {
          id: 'ret_pay_peace',
          label: '咬牙破财递话，低头赔罪求停战（耗灵石与体面）',
          hint: '修仙界讲体面，给足赔礼或许能买回族人出门的安宁。',
          riskTag: '屈辱求生',
        },
        {
          id: 'ret_lockdown',
          label: '收缩族地闭门不出，忍痛弃掉外围产业',
          hint: '保住直系后辈性命，但灵石受损、名声跌落，家族窝囊度日。',
          riskTag: '谨守规矩',
        },
        {
          id: 'ret_hunt',
          label: '亲自设局追杀到底，不死不休！',
          hint: '同阶死斗，胜则永绝后患，败则重伤甚至陨落！',
          riskTag: '狠辣',
        },
      ],
    };
  }

  // 2. 金丹后裔专属“人上人”事件：越国紫府主动登门拜见送灵物！
  if (state.originId === 'origin_jindan_scion' && pIdx <= 3 && Math.random() < 0.28) {
    const zfVisitor = Object.values(state.characters).find(
      (c) => c.alive && c.realm === 'zifu' && c.factionId !== player.factionId && Math.random() < 0.5
    );
    if (zfVisitor) {
      return {
        id: nextId('evt'),
        kind: 'narrative',
        npcId: zfVisitor.id,
        title: `紫府登门 · ${zfVisitor.name}备厚礼求见`,
        subtitle: '金丹门阀天潢贵胄的体面',
        description: `你在越国素以威严著称的${zfVisitor.title}「${zfVisitor.name}」竟亲自登门拜谒。尽管对方已是炼神紫府，见了你这青宣真君嫡系血脉，依然拱手赔笑称一声“贤侄”，双手奉上一匣灵石与道统心得，隐晦恳请你在真君老祖面前为他美言几句。`,
        choices: [
          {
            id: 'jd_accept_cool',
            label: '淡然收下厚礼，许诺“得空会向老祖提起”',
            hint: '白拿大笔灵石与一份紫府人情，不粘锅、显贵气。',
            riskTag: '体面',
          },
          {
            id: 'jd_demand_more',
            label: '故意拿捏架子，索要其门下珍藏的求法秘要',
            hint: '可榨出极高好处，但若太贪婪会失体面，老祖知晓也会皱眉。',
            riskTag: '狠辣',
          },
          {
            id: 'jd_recruit_dog',
            label: '敲打一番，暗示他若肯替我办事便可引荐给老祖',
            hint: '让他成为你的暗中羽翼，日后在越国多一位紫府帮你干活！',
            riskTag: '借势',
          },
        ],
      };
    }
  }

  // 3. 上修差事 / 靠山征召（挤破头争当狗的关键契机！）
  if (player.patronId && state.characters[player.patronId]?.alive && Math.random() < 0.28) {
    const patron = state.characters[player.patronId];
    const isJindan = patron.realm === 'jindan';
    const isZifu = patron.realm === 'zifu';
    return {
      id: nextId('evt'),
      kind: 'patron_order',
      npcId: patron.id,
      title: isJindan
        ? `真君法旨 · ${patron.name}暗传棋令`
        : isZifu
          ? `真人召见 · ${patron.name}派发险差`
          : `执事差遣 · ${patron.name}要你办事`,
      subtitle: '给上修当狗的机会，多少同阶挤破头都求不来',
      description: isJindan
        ? `${patron.title}「${patron.name}」一道神念隔空落下，震得你神魂欲裂。真君正在与敌对金丹暗中博弈，点名要你去剪除对方在越国边缘的一枚同阶棋子——办成了，真君许你一线垂青；办砸了，自生自灭。`
        : isZifu
          ? `${patron.title}「${patron.name}」在洞府召见门下。真人淡淡扫视众人，说有一桩去险地查探敌派灵脉、顺便替山门收缴孝敬的差事。周围几名同阶个个眼冒绿光、争着往前凑，都在抢这露脸的机会。`
          : `${patron.name}把你叫到跟前，丢来一块令牌：让你带人去催缴山脚几个穷酸小族的灵米供奉，顺便试探一下郁氏最近的小动作。`,
      choices: [
        {
          id: 'order_all_in',
          label: '抢先跪领苦差，不惜代价办得滴水不漏！',
          hint: '大幅提升上修垂青度，有机会获赐灵物/求法，但可能负伤或得罪同阶。',
          riskTag: '豪赌',
        },
        {
          id: 'order_smart',
          label: '接下差事，暗中把脏活推给同阶炮灰去扛',
          hint: '保自身周全，稳赚功劳，但需花点灵石打点、且易惹同阶怨恨。',
          riskTag: '借势',
        },
        {
          id: 'order_decline',
          label: '称伤势未愈推脱退让',
          hint: '最安全，但上修垂青度骤降——你不愿当狗，有的是人抢着当！',
          riskTag: '屈辱求生',
        },
      ],
    };
  }

  // 4. 底层泥潭事件（胎息/练气）
  if (pIdx <= 1 && Math.random() < 0.3) {
    if (player.qiPurity === 'zaqi') {
      return {
        id: nextId('evt'),
        kind: 'narrative',
        title: '坊市暗巷 · 染血的正法残页',
        subtitle: '杂气终生无望筑基，这是你唯一的翻身缝隙',
        description: `你在${node.name}偏僻茶寮歇脚时，见一名重伤垂死的练气散修躲在柴堆后，怀里死死捂着半卷散发清润道韵的「${getDaoById(player.daoId).name}正法」残篇！门外隐约传来两名青池外门弟子的搜捕脚步声。`,
        choices: [
          {
            id: 'zaqi_kill_take',
            label: '趁他病要他命！夺了正法残篇立刻远遁',
            hint: '直接洗去杂气桎梏、改修正法！但会沾染因果、折损体面。',
            riskTag: '狠辣',
          },
          {
            id: 'zaqi_report',
            label: '大喊一声引来青池弟子，替上宗抓贼邀功',
            hint: '错失正法，但能换一笔灵石与青池执事的几分好感。',
            riskTag: '借势',
          },
          {
            id: 'zaqi_trade',
            label: '倾囊掏出灵石与疗伤药，和他做一笔死前交易',
            hint: '花光半数灵石，换取体面受法与对方临终托付。',
            riskTag: '体面',
          },
        ],
      };
    }

    return {
      id: nextId('evt'),
      kind: 'narrative',
      title: '山野灵机 · 同阶争抢夜月凛气',
      subtitle: '筑基以下皆为泥腿子，谁拳头硬谁活',
      description: `你在${node.name}外荒山古潭偶遇一缕凝而不散的「夜月凛气」与几株青木灵草，正欲采气入轮，斜刺里冲出两名练气散修亮出下品法器喝道：“道友，见者有份！不如留下一半灵机，免得伤了和气！”`,
      choices: [
        {
          id: 'low_fight',
          label: '废话少说！直接祭出法术抢杀夺宝',
          hint: '凭同阶战力硬拼，赢了独吞灵参+摸尸，输了负伤破财。',
          riskTag: '狠辣',
        },
        {
          id: 'low_split',
          label: '讲个体面，平分灵参各走各路',
          hint: '稳妥落袋一半机缘，不结死仇。',
          riskTag: '体面',
        },
        {
          id: 'low_bluff',
          label: '搬出靠山/大宗名号狐假虎威吓退对方',
          hint: '有靠山或高体面时大概率空手套白狼，吹破了直接开打。',
          riskTag: '借势',
        },
      ],
    };
  }

  // 5. 筑基/紫府圈层事件：体面分利与站队风向
  if (pIdx >= 2 && pIdx <= 3 && Math.random() < 0.28) {
    return {
      id: nextId('evt'),
      kind: 'narrative',
      title: pIdx === 3 ? '紫府茶会 · 站队风向生变' : '灵脉之争 · 同阶道人登门论体面',
      subtitle: pIdx === 3 ? '诸位真君暗潮涌动，紫府亦须择木而栖' : '到了筑基，大家都要先讲规矩再谈刀兵',
      description:
        pIdx === 3
          ? `越国两位紫府道友邀你赴望月湖茶会。席间酒过三巡，有人压低声音透露：修越宗与金羽宗最近在南五郡暗斗升级，某道「余位」隐隐有松动迹象——席上人人都在试探你究竟押哪位真君的宝。`
          : `邻近一处新冒头的二阶灵泉引发归属争议。对面那位筑基道人没有直接打上门，而是递来拜帖邀你茶叙，笑眯眯道：“道友也有家业后辈，我也拖家带口，何必打生打死让旁人捡便宜？不如三七分账。”`,
      choices: [
        {
          id: 'mid_respect_deal',
          label: '顺坡下驴讲体面，各退一步稳分利益',
          hint: '保体面、不结亡命死敌，稳拿灵石与修为进益。',
          riskTag: '体面',
        },
        {
          id: 'mid_flex_deterrence',
          label: '亮出靠山或光脚威慑，反逼对方让出六成！',
          hint: '若你威慑极高或背景够硬，对方只能捏着鼻子认栽；否则彻底交恶！',
          riskTag: '豪赌',
        },
        {
          id: 'mid_secret_ally',
          label: '暗中结盟探听上层金丹风向',
          hint: '少拿眼前小利，换取珍贵的金丹棋局消息与人脉把柄。',
          riskTag: '借势',
        },
      ],
    };
  }

  return null;
}
