import {
  REALM_INDEX,
  REALM_META,
  SEASON_NAMES,
  ZIFU_SHENTONG_SLOTS,
  formatRealm,
  getDaoById,
  randomName,
} from './constants';
import { checkSeasonalEvent } from './events';
import { getMapNode } from './mapData';
import { Character, GameState, LogEntry, MajorRealm } from './types';
import { calcBasePower, calcDeterrence, linkRelation, nextId } from './worldGen';

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

function addLog(
  state: GameState,
  category: LogEntry['category'],
  title: string,
  content: string,
  important = false
) {
  state.logs.unshift({
    id: nextId('log'),
    year: state.year,
    season: state.season,
    category,
    title,
    content,
    important,
  });
  if (state.logs.length > 160) {
    state.logs.length = 160;
  }
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function refreshStats(char: Character) {
  char.combatPower = calcBasePower(char.realm, char.subStage, char.qiPurity, char.shentongCount);
  char.deterrence = calcDeterrence(char);
  char.patronFavor = Math.max(0, Math.min(100, Math.round(char.patronFavor)));
  char.familySoftSpot = Math.max(0, Math.min(100, Math.round(char.familySoftSpot)));
  char.faceScore = Math.max(-100, Math.min(100, Math.round(char.faceScore)));
  char.injury = Math.max(0, Math.min(100, Math.round(char.injury)));
}

function triggerDeathIfNeeded(state: GameState, cause: string) {
  const player = state.characters[state.playerId];
  if (!player) return;
  player.alive = false;
  player.deathReason = cause;

  const heirs = Object.values(state.characters)
    .filter((c) => c.alive && c.isPlayerBloodline && c.id !== player.id)
    .sort((a, b) => REALM_INDEX[b.realm] - REALM_INDEX[a.realm] || b.spiritAptitude - a.spiritAptitude)
    .map((c) => c.id);

  const realmText = formatRealm(player.realm, player.subStage, player.qiPurity);
  const epitaph = `${player.name}，生于越国风云际会之世，享年${player.age}岁，止步${realmText}。终因「${cause}」身死道消。${
    heirs.length > 0 ? '幸有血脉传人在世，衣钵尚可延续。' : '孤身一世，化作黄土，唯余清风拂过望月湖。'
  }`;

  addLog(state, '家族', `身死道消 · ${player.name}陨落`, epitaph, true);
  state.gameOver = {
    deadName: player.name,
    realmText,
    cause,
    epitaph,
    heirIds: heirs,
  };
}

// === 1. 游历迁徙 ===
export function actionTravel(prev: GameState, targetNodeId: string): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  if (state.ap < 1) return { state: prev, fb: { ok: false, message: '本季行动力已尽，请先推进时间或闭关。' } };
  if (player.locationId === targetNodeId) {
    return { state: prev, fb: { ok: false, message: '你已在当地。' } };
  }
  const currNode = getMapNode(player.locationId);
  const targetNode = getMapNode(targetNodeId);
  const isNeighbor = currNode.neighbors.includes(targetNodeId);
  const apCost = isNeighbor ? 1 : 2;
  if (state.ap < apCost) {
    return { state: prev, fb: { ok: false, message: `跨郡远行至${targetNode.name}需消耗 ${apCost} 点行动力。` } };
  }

  state.ap -= apCost;
  player.locationId = targetNodeId;
  addLog(
    state,
    '修行',
    `御风游历 · 抵${targetNode.name}`,
    `你离开${currNode.name}，抵达${targetNode.name}（${targetNode.factionName}地界，灵氛${targetNode.spiritLevel}阶）。`
  );
  return { state, fb: { ok: true, message: `已抵达 ${targetNode.name}` } };
}

// === 2. 吐纳修炼 / 炼神通 / 疗伤 ===
export function actionCultivate(prev: GameState): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  if (state.ap < 1) return { state: prev, fb: { ok: false, message: '本季行动力不足。' } };

  state.ap -= 1;
  const node = getMapNode(player.locationId);

  if (player.injury > 0) {
    const heal = Math.min(player.injury, 22 + node.spiritLevel * 5);
    player.injury -= heal;
    addLog(state, '修行', '打坐疗伤', `借${node.name}灵气调息，伤势减轻 ${heal}%（当前伤势 ${player.injury}%）。`);
    refreshStats(player);
    return { state, fb: { ok: true, message: `伤势减轻 ${heal}%` } };
  }

  const realmIdx = REALM_INDEX[player.realm];
  const speedBase =
    realmIdx === 0 ? 32 : realmIdx === 1 ? 26 : realmIdx === 2 ? 15 : realmIdx === 3 ? 10 : 7;
  const gain = Math.round(
    speedBase * (0.65 + player.spiritAptitude / 130) * (0.75 + node.spiritLevel * 0.16)
  );
  player.cultivation = Math.min(100, player.cultivation + gain);

  // 紫府期同步参悟原著本道五神通
  let extraMsg = '';
  if (player.realm === 'zifu' && player.shentongCount < 5 && player.cultivation >= 65 && Math.random() < 0.32) {
    player.shentongCount += 1;
    const dao = getDaoById(player.daoId);
    const spellName = dao.classicSpellNames[player.shentongCount - 1] || ZIFU_SHENTONG_SLOTS[player.shentongCount - 1];
    const slotTag = ZIFU_SHENTONG_SLOTS[player.shentongCount - 1] || '神通';
    extraMsg = ` 炼神有所成，竟凝出第 ${player.shentongCount} 门神通【${spellName}】（${slotTag}）！`;
    addLog(
      state,
      '突破',
      `紫府炼神 · 凝成【${spellName}】`,
      `你在${node.name}托举仙基炼神，终成${dao.name}一脉神通【${spellName}】（${slotTag}，当前 ${player.shentongCount}/5）。`,
      true
    );
  } else {
    addLog(
      state,
      '修行',
      `吐纳苦修 · ${formatRealm(player.realm, player.subStage, player.qiPurity)}`,
      `你在${node.name}采气行功，修为进益 +${gain}%（当前进度 ${player.cultivation}%）。`
    );
  }

  refreshStats(player);
  return { state, fb: { ok: true, message: `修为 +${gain}%${extraMsg}` } };
}

// === 3. 叩关突破（严格遵循原著六大境界铁律！）===
export function actionBreakthrough(
  prev: GameState,
  targetFruitionId?: string
): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  const meta = REALM_META[player.realm];

  if (player.cultivation < 100) {
    return { state: prev, fb: { ok: false, message: `当前修为进度 ${player.cultivation}%，尚未圆满。` } };
  }
  if (player.injury >= 35) {
    return { state: prev, fb: { ok: false, message: '重伤在身强行破境必遭反噬，请先疗伤！' } };
  }

  // 小境界突破
  if (player.subStage < meta.maxSubStage) {
    player.subStage += 1;
    player.cultivation = 10;
    refreshStats(player);
    const label = formatRealm(player.realm, player.subStage, player.qiPurity);
    addLog(state, '突破', `小境破关 · ${label}`, `水到渠成，你顺利踏入「${label}」！`, true);
    return { state, fb: { ok: true, message: `突破成功！步入 ${label}` } };
  }

  // === 大境界跃迁 ===
  if (player.realm === 'taixi') {
    // 胎息六轮圆满 -> 练气一层（有正法入正法，无正法只能杂气）
    player.realm = 'lianqi';
    player.subStage = 1;
    player.cultivation = 10;
    if (player.qiPurity === 'none') {
      player.qiPurity = player.factionId ? 'zhengfa' : 'zaqi';
    }
    player.maxAge = Math.max(player.maxAge, REALM_META.lianqi.baseMaxAge);
    refreshStats(player);
    const label = formatRealm(player.realm, player.subStage, player.qiPurity);
    addLog(
      state,
      '突破',
      `采气开海 · 步入${label}`,
      player.qiPurity === 'zaqi'
        ? '你终破胎息六轮步入练气，惜无正法传承只成杂气！若不另谋正法洗练，终生无望筑基。'
        : '你破胎息六轮，服食正法清气开辟气海，真正踏上求道筑基之阶！',
      true
    );
    return { state, fb: { ok: true, message: `破境成功：${label}` } };
  }

  if (player.realm === 'lianqi') {
    if (player.qiPurity !== 'zhengfa') {
      return {
        state: prev,
        fb: {
          ok: false,
          message: '原著铁律：杂气修士终生无望筑基！你必须先在坊市/靠山/历练中夺得「正法」洗练气海！',
        },
      };
    }
    if (!player.hasZhujiItem) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: '缺少「筑基灵物」！需向筑基/紫府靠山讨赏、在坊市高价求购，或从同阶手里抢夺！',
        },
      };
    }
    // 碎六轮筑仙基
    const successRate = Math.min(92, 48 + Math.round(player.spiritAptitude * 0.4) + (player.patronId ? 10 : 0));
    player.hasZhujiItem = false;
    if (Math.random() * 100 <= successRate) {
      player.realm = 'zhuji';
      player.subStage = 1;
      player.cultivation = 8;
      player.maxAge = Math.max(player.maxAge, REALM_META.zhuji.baseMaxAge);
      if (!player.title.includes('道人')) player.title = `${player.name}道人（筑基）`;
      player.faceScore += 20;
      refreshStats(player);
      addLog(
        state,
        '突破',
        `碎六轮筑仙基 · 尊称「道人」！`,
        `你耗尽筑基灵物，轰然粉碎体内胎息六轮化作真元，终成筑基道人，寿增三百载！自此在越国南五郡，你已算上了台面的人物。`,
        true
      );
      return { state, fb: { ok: true, message: '筑基大成！尊称道人，寿三百载！' } };
    } else {
      player.cultivation = 65;
      player.injury += 42;
      player.maxAge -= 12;
      refreshStats(player);
      addLog(
        state,
        '突破',
        '筑基失利 · 仙基崩裂',
        `冲击筑基失利，筑基灵物化为乌有！你经脉受创（伤势+42%），折寿十二载，幸保住一命。`,
        true
      );
      return { state, fb: { ok: false, message: '筑基失利！灵物损毁、身受重伤，需养伤再谋！' } };
    }
  }

  if (player.realm === 'zhuji') {
    if (!player.hasZifuMethod) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: '缺少「紫府求法传承」！须获紫府/金丹靠山赐法，或凭借门阀底蕴方可窥视炼神之门！',
        },
      };
    }
    const successRate = Math.min(86, 40 + Math.round(player.spiritAptitude * 0.38) + (player.patronFavor >= 60 ? 14 : 0));
    player.hasZifuMethod = false;
    if (Math.random() * 100 <= successRate) {
      player.realm = 'zifu';
      player.subStage = 1;
      player.cultivation = 5;
      player.shentongCount = 1;
      player.maxAge = Math.max(player.maxAge, REALM_META.zifu.baseMaxAge);
      player.title = `${player.name}真人（紫府）`;
      player.faceScore += 35;
      refreshStats(player);
      // 晋升紫府后，周边紫府开始把你当人看、忌惮你的核威慑！
      Object.values(state.characters).forEach((c) => {
        if (c.alive && c.id !== player.id && c.realm === 'zifu') {
          const rel = player.relations[c.id];
          if (rel) {
            rel.dread = Math.max(rel.dread, Math.round(player.deterrence * 0.75));
          }
        }
      });
      const firstSpell = getDaoById(player.daoId).classicSpellNames[0] || '命神通';
      addLog(
        state,
        '突破',
        `炼神开紫府 · 凝【${firstSpell}】尊称真人！`,
        `你托举仙基炼神成功，凝成首道本脉神通【${firstSpell}】（命神通），踏入紫府之境，寿约五百载！自此之后，只要站稳阵脚懂规矩，越国诸派紫府皆须把你当人看、与你讲体面！`,
        true
      );
      return { state, fb: { ok: true, message: '证得紫府真人！从此真正踏上越国棋盘！' } };
    } else {
      player.cultivation = 60;
      player.injury += 55;
      player.maxAge -= 28;
      refreshStats(player);
      addLog(
        state,
        '突破',
        '叩紫府失败 · 神魂重创',
        '仙基未能托举神魂，反噬惊人！你呕血重伤、折寿近三十载，求法玉简亦毁于一旦。',
        true
      );
      return { state, fb: { ok: false, message: '紫府叩关失败，重伤折寿！' } };
    }
  }

  if (player.realm === 'zifu') {
    // 严格遵守原著与用户的绝对铁律：紫府成金丹必须五神通俱全 + 成为金丹大人物落子 + 借诸位金丹博弈空出果位/余位/闰位！
    if (player.shentongCount < 5) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: `紫府求金须先炼就五门神通（当前 ${player.shentongCount}/5），请继续闭关炼神！`,
        },
      };
    }
    const patron = player.patronId ? state.characters[player.patronId] : null;
    if (!patron || patron.realm !== 'jindan' || !player.isChosenPiece) {
      return {
        state: prev,
        fb: {
          ok: false,
          message:
            '原著铁律：紫府绝无可能孤身私自证金丹！你必须先拜入某位金丹真君门下、挤掉同阶紫府成为真君「正式落子」，待诸位金丹博弈掣肘时方可求金！',
        },
      };
    }
    const openSeats = state.fruitions.filter((f) => f.holderId === null);
    const chosenSeat =
      openSeats.find((f) => f.id === targetFruitionId) ||
      openSeats.find((f) => f.daoId === player.daoId) ||
      openSeats[0];

    if (!chosenSeat) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: '天下果位、余位、闰位皆满！贸然求金必遭对应金丹真君一指碾杀，请静候棋局变数！',
        },
      };
    }

    // 检查是否有敌对金丹干预风险
    const activeWar = state.jindanSchemes.some((s) => s.progress >= 55);
    const rate = Math.min(82, 42 + Math.round(player.patronFavor * 0.35) + (activeWar ? 15 : -10));
    if (Math.random() * 100 <= rate) {
      player.realm = 'jindan';
      player.subStage = 1;
      player.cultivation = 5;
      player.fruitionId = chosenSeat.id;
      player.maxAge = REALM_META.jindan.baseMaxAge;
      player.title = `${getDaoById(chosenSeat.daoId).name}真君（金丹）`;
      chosenSeat.holderId = player.id;
      chosenSeat.holderName = player.name;
      chosenSeat.factionName = player.factionId ? state.factions[player.factionId]?.name || state.dynastyName : state.dynastyName;
      refreshStats(player);

      addLog(
        state,
        '突破',
        `求金大成 · 证【${chosenSeat.name}】尊称真君！`,
        `在${patron.name}暗中保驾与诸位金丹互相掣肘的微妙夹缝中，你终借五神通求得不朽金性，证得【${chosenSeat.name}（${chosenSeat.rank}）】！一朝跃上云端，从此越国江南紫府见你，皆须俯首称臣！`,
        true
      );
      return { state, fb: { ok: true, message: `惊天伟业！证得【${chosenSeat.name}】，荣登金丹真君！` } };
    } else {
      // 敌对金丹察觉干扰！但有靠山保着未必直接死，重伤跌落
      player.cultivation = 70;
      player.injury += 68;
      player.maxAge -= 60;
      player.isChosenPiece = false;
      refreshStats(player);
      addLog(
        state,
        '突破',
        '求金遇阻 · 敌派真君隔空一击！',
        `你叩关求金之际，敌对金丹真君察觉端倪隔空落下一道威压！幸得${patron.name}顺手拂袖替你挡去大半死劫，你仍惨遭反噬重伤垂死、折寿六十载，落子之位亦被暂撤。`,
        true
      );
      return { state, fb: { ok: false, message: '求金惨遭敌派金丹干预，幸得靠山顺手护住一命！' } };
    }
  }

  return { state: prev, fb: { ok: false, message: '此境已近天地尽头，大道漫漫。' } };
}

// === 4. 社交、站队、抢当狗、同阶暗算（严格分阶层规则！）===
export type SocialActionType =
  | 'befriend'     // 拜山结交（体面往来）
  | 'kneel_patron' // 跪求投效 / 争当走狗与落子
  | 'ask_favor'    // 向靠山求赏（正法/筑基灵物/紫府求法）
  | 'sabotage'     // 同阶排挤 / 抢他当狗名额与功劳
  | 'ambush'       // 同阶伏杀（须注意紫府/金丹坐镇与斩草除根！）
  | 'marry_or_disciple'; // 结道侣开枝散叶 / 收徒立族

export function actionSocial(
  prev: GameState,
  targetId: string,
  kind: SocialActionType
): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  const target = state.characters[targetId];
  if (!target || !target.alive) return { state: prev, fb: { ok: false, message: '此人已不在人世。' } };
  if (state.ap < 1) return { state: prev, fb: { ok: false, message: '本季行动力已耗尽。' } };

  const pIdx = REALM_INDEX[player.realm];
  const tIdx = REALM_INDEX[target.realm];
  const diff = tIdx - pIdx; // >0 对方比我高
  const node = getMapNode(target.locationId);

  if (!player.relations[targetId]) {
    linkRelation(state.characters, player.id, targetId, '相识', '相识', 0, target.deterrence, player.deterrence);
  }
  const relPtoT = player.relations[targetId];
  const relTtoP = target.relations[player.id];

  // --- 绝对铁律拦截：绝不允许筑基算计紫府、紫府算计金丹！---
  if ((kind === 'sabotage' || kind === 'ambush') && (diff >= 2 || (tIdx >= 3 && diff >= 1))) {
    const warn =
      tIdx >= 4
        ? `痴心妄想！${target.name}乃金丹真君，紫府在其眼中尚不如犬马，动一丝恶念便会灰飞烟灭！`
        : `${target.name}乃紫府真人，命神通一念便可篡改筑基以下修士意志！你连算计人家的资格都没有！`;
    return { state: prev, fb: { ok: false, message: warn } };
  }

  // 1) 拜山结交 / 递礼
  if (kind === 'befriend') {
    const giftCost = tIdx >= 4 ? 1200 : tIdx === 3 ? 280 : tIdx === 2 ? 70 : 18;
    if (player.spiritStones < giftCost) {
      return { state: prev, fb: { ok: false, message: `备礼拜山需 ${giftCost} 灵石，囊中羞涩。` } };
    }
    state.ap -= 1;
    player.spiritStones -= giftCost;

    // 阶层判断：如果是金丹后裔拜访越国紫府，人家直接热情捧场；如果散修练气去拜金丹，门都进不去
    if (diff >= 2 && state.originId !== 'origin_jindan_scion') {
      addLog(
        state,
        '博弈',
        `闭门羹 · 拜谒${target.name}未果`,
        `你备礼求见${target.title}，连山门外殿都没迈进去，灵石被守山童子随手收下，只换来一句“上修静修，闲杂退避”。`
      );
      return { state, fb: { ok: true, message: '境界悬殊，连上修的面都没见到……' } };
    }

    const boost =
      state.originId === 'origin_jindan_scion' && tIdx <= 3
        ? 24
        : diff === 0
          ? 16
          : diff === 1
            ? 10
            : 20;
    relPtoT.favor = Math.min(100, relPtoT.favor + boost);
    relTtoP.favor = Math.min(100, relTtoP.favor + boost);
    if (player.patronId === targetId) {
      player.patronFavor = Math.min(100, player.patronFavor + 8);
    }
    player.faceScore += 2;
    refreshStats(player);

    addLog(
      state,
      '博弈',
      `体面往来 · 拜会${target.name}`,
      state.originId === 'origin_jindan_scion' && tIdx === 3
        ? `你携礼拜访${target.title}，对方顾及你金丹门阀血脉，笑脸相迎、极尽体面，双方好感大增（+${boost}）。`
        : `你耗费 ${giftCost} 灵石备礼拜会${target.name}，言谈甚合修仙界规矩体面（好感 +${boost}）。`
    );
    return { state, fb: { ok: true, message: `与 ${target.name} 好感 +${boost}` } };
  }

  // 2) 跪求投效 / 挤破头争当走狗与大人物落子！
  if (kind === 'kneel_patron') {
    if (diff < 1) {
      return { state: prev, fb: { ok: false, message: '只能向境界高于你的上修投效站队！' } };
    }
    if (diff >= 2 && !(state.originId === 'origin_jindan_scion' && target.id === 'jd_yuan')) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: `你目前只是${formatRealm(player.realm, player.subStage)}，连给${target.title}当外围走狗的门槛都够不着！先修到高一境再说。`,
        },
      };
    }

    state.ap -= 1;
    // 检查竞争对手数量（和你同阶且已经在此上修门下的竞争者）
    const rivals = Object.values(state.characters).filter(
      (c) => c.alive && c.id !== player.id && c.patronId === targetId && REALM_INDEX[c.realm] === pIdx
    );

    if (player.patronId === targetId) {
      // 已经是门下，尝试竞争「正式落子」资格（尤其紫府向金丹求落子！）
      if (player.isChosenPiece) {
        return { state: prev, fb: { ok: false, message: `你已是 ${target.name} 钦点的核心落子，静待棋局与契机即可。` } };
      }
      const needFavor = target.realm === 'jindan' ? 75 : 65;
      const rivalPenalty = rivals.length * 12;
      if (player.patronFavor >= needFavor && Math.random() * 100 > rivalPenalty) {
        player.isChosenPiece = true;
        refreshStats(player);
        addLog(
          state,
          '博弈',
          `终入法眼 · 成为${target.name}正式落子！`,
          `在无数同阶挤破头的竞争中，${target.title}终于对你微微颔首，赐下信物钦点你为亲信落子！${
            target.realm === 'jindan' ? '自此你终于握住了紫府叩关求金的入场券！' : '自此在越国站稳山头！'
          }`,
          true
        );
        return { state, fb: { ok: true, message: `大喜！你已正式成为 ${target.name} 钦点落子！` } };
      } else {
        player.patronFavor = Math.min(100, player.patronFavor + 6);
        addLog(
          state,
          '博弈',
          `争位受挫 · ${target.name}未予首肯`,
          `你表露忠心欲求核心落子之位，可${target.name}门下尚有 ${rivals.length} 名同阶竞争者（需垂青≥${needFavor}，当前${player.patronFavor}）。想上位，得先把同阶对手踩下去，或继续替上修卖命立功！`
        );
        return {
          state,
          fb: {
            ok: false,
            message: `上修尚未首肯（垂青 ${player.patronFavor}/${needFavor}，门下有 ${rivals.length} 名同阶竞争者）`,
          },
        };
      }
    }

    // 初次跪求当狗！不是你跪人家就收！
    const acceptChance =
      35 +
      relPtoT.favor * 0.65 +
      player.spiritAptitude * 0.25 -
      rivals.length * 14 -
      (player.faceScore < -20 ? 25 : 0);
    if (Math.random() * 100 <= acceptChance) {
      player.patronId = targetId;
      player.patronFavor = Math.max(22, Math.round(relPtoT.favor * 0.5 + 20));
      player.isChosenPiece = false;
      if (target.factionId && !player.factionId) {
        player.factionId = target.factionId;
      }
      linkRelation(state.characters, player.id, targetId, '靠山', '门下', Math.max(relPtoT.favor, 25), 85, 10);
      refreshStats(player);
      addLog(
        state,
        '博弈',
        `得攀高枝 · 拜入${target.name}门下`,
        `${target.title}淡淡瞥了你一眼，收下了你的投名状，允你做门下外围走狗。多少同阶求之不得的机会，终究落到了你头上！`,
        true
      );
      return { state, fb: { ok: true, message: `投效成功！成为 ${target.name} 门下（垂青 ${player.patronFavor}）` } };
    } else {
      addLog(
        state,
        '博弈',
        `当狗无门 · 被${target.name}冷拒`,
        `你满怀卑微递上投名状，却被${target.name}的管事挡在门外：“真人/真君门下从不缺替死鬼，你先去把好感刷够、或者把同阶竞争者压过一头再来磕头吧。”`
      );
      return { state, fb: { ok: false, message: `人家没看上你！请先刷高好感（当前 ${relPtoT.favor}）或踩掉竞争者。` } };
    }
  }

  // 3) 向靠山求赏（正法、筑基灵物、紫府求法）
  if (kind === 'ask_favor') {
    if (player.patronId !== targetId) {
      return { state: prev, fb: { ok: false, message: '对方并非你的靠山，无权开口求赏。' } };
    }
    state.ap -= 1;

    // 优先给最缺的突破关键资源
    if (player.realm === 'lianqi' && player.qiPurity === 'zaqi') {
      if (player.patronFavor < 40) {
        return { state: prev, fb: { ok: false, message: '靠山垂青不足 40，人家岂会轻易赏你正法传承？' } };
      }
      player.patronFavor -= 28;
      player.qiPurity = 'zhengfa';
      refreshStats(player);
      addLog(state, '突破', `上修赐法 · 脱杂入正！`, `${target.name}赏你一卷正统法门洗练气海，自此摆脱杂气之辱，终于有了望向筑基的资格！`, true);
      return { state, fb: { ok: true, message: '获赐正法！洗脱杂气，可谋筑基！' } };
    }

    if (player.realm === 'lianqi' && !player.hasZhujiItem) {
      if (player.patronFavor < 58) {
        return { state: prev, fb: { ok: false, message: '筑基灵物何等珍贵！需靠山垂青 ≥ 58 方可开口求赏。' } };
      }
      player.patronFavor -= 42;
      player.hasZhujiItem = true;
      addLog(state, '突破', `获赐筑基灵物！`, `${target.name}见你忠心卖命，终从指缝漏出一道筑基灵物赐予你，叮嘱你筑基后仍须为门庭效力。`, true);
      return { state, fb: { ok: true, message: '获赐「筑基灵物」！练气圆满即可破境！' } };
    }

    if (player.realm === 'zhuji' && !player.hasZifuMethod) {
      if (tIdx < 3) {
        return { state: prev, fb: { ok: false, message: '唯有紫府真人或金丹真君手握紫府求法传承，筑基靠山给不了你。' } };
      }
      if (player.patronFavor < 70) {
        return { state: prev, fb: { ok: false, message: '紫府求法乃仙门根基！需靠山垂青 ≥ 70 方可求得。' } };
      }
      player.patronFavor -= 50;
      player.hasZifuMethod = true;
      addLog(state, '突破', `真传赐下 · 获「紫府求法」！`, `${target.title}召你入内室，亲自传下紫府炼神求法秘要，许你搏一搏真人之位！`, true);
      return { state, fb: { ok: true, message: '获赐「紫府求法传承」！' } };
    }

    // 常规赏赐灵石
    if (player.patronFavor < 25) {
      return { state: prev, fb: { ok: false, message: '垂青不足 25，开口讨赏只会惹上修厌弃。' } };
    }
    const reward = tIdx >= 4 ? 1500 : tIdx === 3 ? 420 : 95;
    player.patronFavor -= 15;
    player.spiritStones += reward;
    addLog(state, '博弈', `上修赏赐`, `${target.name}随手赐下 ${reward} 灵石，勉励你继续尽心办事。`);
    return { state, fb: { ok: true, message: `获赏 ${reward} 灵石` } };
  }

  // 4) 同阶排挤 / 抢功下绊子（只针对同阶或低阶！）
  if (kind === 'sabotage') {
    state.ap -= 1;
    const cost = pIdx >= 3 ? 250 : pIdx === 2 ? 75 : 20;
    if (player.spiritStones < cost) {
      return { state: prev, fb: { ok: false, message: `打点设局需 ${cost} 灵石。` } };
    }
    player.spiritStones -= cost;
    const success = Math.random() * 100 < 55 + (player.faceScore > 0 ? 10 : 0) - (target.personality === '多疑冷酷' ? 12 : 0);
    if (success) {
      target.patronFavor = Math.max(0, target.patronFavor - 22);
      target.faceScore -= 12;
      if (target.patronId && target.patronId === player.patronId) {
        player.patronFavor = Math.min(100, player.patronFavor + 14);
      }
      relPtoT.favor = Math.max(-100, relPtoT.favor - 30);
      relTtoP.favor = Math.max(-100, relTtoP.favor - 30);
      relPtoT.type = '劲敌';
      relTtoP.type = '劲敌';
      refreshStats(player);
      addLog(
        state,
        '博弈',
        `暗中排挤 · 踩压${target.name}`,
        `你不动声色截了${target.name}的差事功劳，并在同圈层放了些恰到好处的风声。对方在上修面前失宠（垂青-22），对你恨得咬牙切齿却又找不到明面证据！`,
        true
      );
      return { state, fb: { ok: true, message: `设局成功！踩压了 ${target.name} 的势头！` } };
    } else {
      player.faceScore -= 14;
      relPtoT.favor = Math.max(-100, relPtoT.favor - 45);
      relTtoP.favor = Math.max(-100, relTtoP.favor - 45);
      relPtoT.type = '劲敌';
      relTtoP.type = '劲敌';
      addLog(
        state,
        '博弈',
        `算计败露 · 与${target.name}结怨`,
        `你暗中使绊子被${target.name}当场识破，不仅丢了体面，还彻底得罪了这位同阶！`
      );
      return { state, fb: { ok: false, message: '算计败露，丢了体面并结下深仇！' } };
    }
  }

  // 5) 同阶伏杀（严格体现“紫府/金丹坐镇不敢乱来” + “杀不干净跑掉就天天杀你后辈”！）
  if (kind === 'ambush') {
    // 地点弹压校验：若在金丹显世之地或紫府坐镇之地杀有背景之人，会坏大规矩！
    if (node.hasJindanWatch && pIdx < 4) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: `${node.name}有金丹真君坐镇！在此私下动刀等同自寻死路，绝不可造次！`,
        },
      };
    }
    if (node.hasZifuWatch && pIdx < 3 && target.factionId === node.factionId) {
      return {
        state: prev,
        fb: {
          ok: false,
          message: `${node.name}有紫府真人坐镇，敢在人家山门动其门人，真人一念便能抹杀你！`,
        },
      };
    }

    state.ap -= 1;
    const myEffPower = player.combatPower * (1 - player.injury / 180);
    const enemyEffPower = target.combatPower * (1 - target.injury / 180);
    const ratio = myEffPower / Math.max(1, enemyEffPower);

    // 筑基尤其紫府极难一击秒杀！对方很容易拼命遁走！
    const winProb = Math.max(12, Math.min(88, Math.round(45 * ratio)));
    const killCleanProb =
      tIdx >= 3
        ? Math.max(15, Math.min(55, Math.round(28 * ratio))) // 紫府极难当场绝杀！
        : tIdx === 2
          ? Math.max(25, Math.min(72, Math.round(42 * ratio)))
          : Math.max(45, Math.min(88, Math.round(60 * ratio)));

    const won = Math.random() * 100 <= winProb;

    if (won) {
      const cleanKill = Math.random() * 100 <= killCleanProb;
      if (cleanKill) {
        target.alive = false;
        target.deathReason = `遭${player.name}伏杀身亡`;
        const loot = Math.round(target.spiritStones * 0.72 + 40);
        player.spiritStones += loot;
        let bonusText = '';
        if (target.hasZhujiItem && !player.hasZhujiItem) {
          player.hasZhujiItem = true;
          bonusText += ' 竟从储物袋中搜出一道【筑基灵物】！';
        }
        if (target.qiPurity === 'zhengfa' && player.qiPurity === 'zaqi') {
          player.qiPurity = 'zhengfa';
          bonusText += ' 竟搜出一卷【正法传承】，终得洗脱杂气！';
        }
        if (target.hasZifuMethod && !player.hasZifuMethod) {
          player.hasZifuMethod = true;
          bonusText += ' 竟夺得一份【紫府求法秘要】！';
        }
        player.injury += Math.floor(Math.random() * 16 + 6);
        player.faceScore -= tIdx >= 2 ? 18 : 6;
        refreshStats(player);

        // 若对方有高阶靠山且不是孤狼，可能引来靠山微怒（降好感）
        let patronNote = '';
        if (target.patronId && state.characters[target.patronId]?.alive) {
          const tp = state.characters[target.patronId];
          if (tp.id === player.patronId) {
            patronNote = ` 你暗中抹去了痕迹，上修只当是一场意外损耗。`;
          } else {
            linkRelation(state.characters, player.id, tp.id, '劲敌', '劲敌', -45, 90, 20);
            patronNote = ` 隐患在于：其靠山「${tp.name}」恐已生疑！`;
          }
        }

        addLog(
          state,
          '血仇',
          `斩草除根 · 绝杀${target.name}`,
          `你在${node.name}外痛下杀手，未给${target.name}任何遁走之机，当场将其斩杀灭口！抄得灵石 ${loot}。${bonusText}${patronNote}`,
          true
        );
        return { state, fb: { ok: true, message: `斩草除根！绝杀 ${target.name}，获 ${loot} 灵石！${bonusText}` } };
      } else {
        // 赢了但没能秒杀——对方拼死遁走，酿成最恐怖的核威慑死仇！
        target.injury = Math.min(80, target.injury + 45);
        target.familySoftSpot = Math.max(0, target.familySoftSpot - 30); // 被逼急了变光脚！
        refreshStats(target);
        linkRelation(state.characters, player.id, targetId, '亡命死敌', '亡命死敌', -100, 95, 95);
        player.injury += 18;
        player.faceScore -= 25;
        refreshStats(player);

        addLog(
          state,
          '血仇',
          `大祸临头！${target.name}拼死遁走，结成亡命死敌！`,
          `你虽压制了${target.name}，却未能一击绝杀！对方燃烧精血冲破封锁遁入苍穹，临走前留下毒誓：“你既不讲体面往死里逼我，往后你底下那些小辈，但凡敢出山门一步，我见一个杀一个！”`,
          true
        );
        return {
          state,
          fb: {
            ok: false,
            message: `糟了！未能绝杀，${target.name}遁走成了【亡命死敌】，往后将疯狂报复你家后辈！`,
          },
        };
      }
    } else {
      // 偷袭反被压制
      player.injury += 35 + Math.floor(Math.random() * 20);
      linkRelation(state.characters, player.id, targetId, '亡命死敌', '亡命死敌', -95, 85, 70);
      refreshStats(player);
      if (player.injury >= 96) {
        triggerDeathIfNeeded(state, `伏杀${target.name}反遭反杀`);
        return { state, fb: { ok: false, message: `偷袭失手，反遭 ${target.name} 斩杀！` } };
      }
      addLog(
        state,
        '血仇',
        `偷袭失手 · 负伤逃遁`,
        `你低估了${target.name}的底牌，反被重创（伤势 ${player.injury}%），狼狈遁逃并结下不死血仇！`,
        true
      );
      return { state, fb: { ok: false, message: `偷袭失手！身受重伤狼狈逃回，结下死仇！` } };
    }
  }

  // 6) 结道侣开枝散叶 / 收徒传法（为家族传承和 CK3 传位培养继承人！）
  if (kind === 'marry_or_disciple') {
    if (player.spiritStones < 60) {
      return { state: prev, fb: { ok: false, message: '纳亲/收徒安顿至少需 60 灵石。' } };
    }
    state.ap -= 1;
    player.spiritStones -= 60;

    const isDisciple = diff < 0 || target.gender === player.gender;
    if (isDisciple) {
      // 收对方为亲传弟子（前提对方比你弱且好感不错）
      if (diff >= 0) {
        return { state: prev, fb: { ok: false, message: '对方境界不低于你，岂会拜你为师？' } };
      }
      if (relPtoT.favor < 20) {
        return { state: prev, fb: { ok: false, message: '好感不足 20，对方不愿拜入你门下。' } };
      }
      target.patronId = player.id;
      target.isPlayerBloodline = true;
      target.generation = player.generation + 1;
      linkRelation(state.characters, player.id, targetId, '弟子', '师尊', Math.max(relPtoT.favor, 55), 0, 70);
      player.familySoftSpot = Math.min(100, player.familySoftSpot + 12);
      refreshStats(player);
      addLog(
        state,
        '家族',
        `收徒传衣钵 · ${target.name}拜入座下`,
        `你收${target.name}为亲传弟子，纳入传位衣钵谱系！你多了一分传承，也多了一分软肋（软肋+12）。`,
        true
      );
      return { state, fb: { ok: true, message: `收 ${target.name} 为亲传弟子（可作为身后传位人选）` } };
    } else {
      // 结道侣（或孕育子嗣）
      if (relPtoT.favor < 35) {
        return { state: prev, fb: { ok: false, message: '结为道侣至少需好感 ≥ 35。' } };
      }
      if (relPtoT.type !== '道侣') {
        linkRelation(state.characters, player.id, targetId, '道侣', '道侣', Math.max(relPtoT.favor, 65), 10, 10);
        player.familySoftSpot = Math.min(100, player.familySoftSpot + 15);
        refreshStats(player);
        addLog(
          state,
          '家族',
          `喜结道侣 · 与${target.name}共修大道`,
          `你与${target.name}结为道侣，两脉相系。再次互动可延绵血脉、诞育带有灵窍的子嗣！`,
          true
        );
        return { state, fb: { ok: true, message: `与 ${target.name} 结为道侣！` } };
      } else {
        // 原著设定：境界越高生育越难，但灵窍资质越高！
        const birthProb = pIdx === 0 ? 80 : pIdx === 1 ? 68 : pIdx === 2 ? 48 : pIdx === 3 ? 32 : 18;
        if (Math.random() * 100 <= birthProb) {
          const surname = player.name.slice(0, 1);
          const { name: childName, gender } = randomName(surname);
          const apt = Math.min(98, Math.round(45 + pIdx * 14 + Math.random() * 20));
          const child = {
            id: nextId('heir'),
            name: childName,
            title: `${state.dynastyName}后人`,
            gender,
            age: 14, // 跳过襁褓直达启灵年岁便于培养
            maxAge: REALM_META.taixi.baseMaxAge,
            alive: true,
            realm: 'taixi' as MajorRealm,
            subStage: pIdx >= 2 ? 3 : 1,
            cultivation: 20,
            qiPurity: player.qiPurity === 'zhengfa' ? ('zhengfa' as const) : ('none' as const),
            daoId: player.daoId,
            spiritAptitude: apt,
            combatPower: 18,
            injury: 0,
            shentongCount: 0,
            locationId: player.locationId,
            factionId: player.factionId,
            patronId: player.id,
            patronFavor: 60,
            isChosenPiece: false,
            familySoftSpot: player.familySoftSpot,
            deterrence: 10,
            faceScore: 10,
            personality: player.personality,
            spiritStones: 30,
            hasZhujiItem: false,
            hasZifuMethod: false,
            hasGoldChance: false,
            parentId: player.id,
            generation: player.generation + 1,
            isPlayerBloodline: true,
            relations: {},
            bio: [`${player.name}与${target.name}之血脉后人，天生灵窍资质 ${apt}。`],
          };
          state.characters[child.id] = child;
          linkRelation(state.characters, player.id, child.id, '子嗣', '长辈', 75, 0, 50);
          player.familySoftSpot = Math.min(100, player.familySoftSpot + 14);
          refreshStats(player);
          addLog(
            state,
            '家族',
            `血脉绵延 · 喜得灵窍子嗣「${childName}」`,
            `你与${target.name}诞育后人「${childName}」（已及启灵之龄，资质 ${apt}）！血脉有望延续，同时家业软肋亦增（+14），往后更须谨防仇家报复！`,
            true
          );
          return { state, fb: { ok: true, message: `喜得子嗣 ${childName}（资质 ${apt}），可纳入传位传承！` } };
        } else {
          addLog(
            state,
            '家族',
            '道高嗣难',
            `修为越高、大道愈纯，诞育血脉便愈发艰难。此次未能得子。`
          );
          return { state, fb: { ok: false, message: '修为渐高子嗣艰难，本次未能有孕。' } };
        }
      }
    }
  }

  return { state: prev, fb: { ok: false, message: '未知操作。' } };
}

// === 5. 坊市采买（筑基灵物、正法残篇、疗伤丹药）===
export function actionMarketBuy(
  prev: GameState,
  item: 'pill' | 'zhengfa' | 'zhuji_item'
): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  if (state.ap < 1) return { state: prev, fb: { ok: false, message: '本季行动力已尽。' } };

  if (item === 'pill') {
    if (player.spiritStones < 45) return { state: prev, fb: { ok: false, message: '需 45 灵石。' } };
    state.ap -= 1;
    player.spiritStones -= 45;
    player.injury = Math.max(0, player.injury - 45);
    player.cultivation = Math.min(100, player.cultivation + 12);
    refreshStats(player);
    addLog(state, '修行', '坊市购丹', '服下一瓶培元灵丹，伤势大减、修为精进。');
    return { state, fb: { ok: true, message: '疗伤并精进修为！' } };
  }

  if (item === 'zhengfa') {
    if (player.qiPurity === 'zhengfa') return { state: prev, fb: { ok: false, message: '你本就修习正法，无须再购。' } };
    if (player.spiritStones < 180) return { state: prev, fb: { ok: false, message: '黑市秘售正法残卷需 180 灵石。' } };
    state.ap -= 1;
    player.spiritStones -= 180;
    player.qiPurity = 'zhengfa';
    refreshStats(player);
    addLog(state, '突破', '黑市购得正法！', '你花大价钱在坊市暗桩买到一卷正统法门，洗脱杂气，从此可谋筑基！', true);
    return { state, fb: { ok: true, message: '洗脱杂气，步入正法！' } };
  }

  if (item === 'zhuji_item') {
    if (player.hasZhujiItem) return { state: prev, fb: { ok: false, message: '你手头已有筑基灵物。' } };
    if (player.spiritStones < 680) return { state: prev, fb: { ok: false, message: '拍下筑基灵物需 680 灵石。' } };
    state.ap -= 1;
    player.spiritStones -= 680;
    player.hasZhujiItem = true;
    addLog(state, '突破', '重金购得筑基灵物', '你在仙坊暗拍中豪掷 680 灵石，抢下一道珍稀筑基灵物！', true);
    return { state, fb: { ok: true, message: '获得【筑基灵物】！' } };
  }

  return { state: prev, fb: { ok: false, message: '未知物品。' } };
}

// === 6. 处理弹窗事件抉择 ===
export function resolveEventChoice(prev: GameState, choiceId: string): { state: GameState; fb: ActionFeedback } {
  const state = cloneState(prev);
  const evt = state.activeEvent;
  const player = state.characters[state.playerId];
  if (!evt || !player) return { state: prev, fb: { ok: false, message: '当前无待决事件。' } };

  const npc = evt.npcId ? state.characters[evt.npcId] : null;
  let summary = '';

  switch (choiceId) {
    // 亡命死敌报复处理
    case 'ret_pay_peace': {
      const fee = REALM_INDEX[player.realm] >= 3 ? 900 : 220;
      player.spiritStones = Math.max(0, player.spiritStones - fee);
      player.faceScore -= 15;
      if (npc) {
        linkRelation(state.characters, player.id, npc.id, '劲敌', '劲敌', -40, 60, 40);
      }
      summary = `你忍辱赔付 ${fee} 灵石并递去体面话，总算换回${npc?.name || '死敌'}暂歇截杀，族人勉强敢出门了。`;
      addLog(state, '血仇', '破财消灾 · 暂息报复', summary, true);
      break;
    }
    case 'ret_lockdown': {
      player.spiritStones = Math.max(0, player.spiritStones - 120);
      player.faceScore -= 20;
      summary = '你下令紧闭山门、放弃外围灵田，虽护住直系后辈，但窝囊名声传遍坊市。';
      addLog(state, '血仇', '闭门避祸', summary);
      break;
    }
    case 'ret_hunt': {
      if (npc) {
        const win = Math.random() < 0.52;
        if (win) {
          npc.alive = false;
          npc.deathReason = `被${player.name}设局围杀`;
          player.injury += 24;
          summary = `你豁出性命设局反杀，终于将亡命死敌「${npc.name}」彻底斩草除根，永绝后患！`;
          addLog(state, '血仇', `终绝后患 · 围杀${npc.name}`, summary, true);
        } else {
          player.injury += 40;
          const vicId = evt.payload?.victimId as string | undefined;
          if (vicId && state.characters[vicId]) {
            state.characters[vicId].alive = false;
            state.characters[vicId].deathReason = `遭亡命死敌${npc.name}截杀`;
            summary = `你追杀未果反负重伤，后辈「${state.characters[vicId].name}」不幸死在${npc.name}剑下！`;
          } else {
            summary = `追杀扑空反中埋伏，你带伤退回，死敌仍在暗处冷笑！`;
          }
          addLog(state, '血仇', '反杀失利 · 惨遭毒手', summary, true);
        }
      }
      break;
    }

    // 金丹后裔专属人上人事件
    case 'jd_accept_cool': {
      player.spiritStones += 520;
      player.faceScore += 8;
      if (npc) {
        linkRelation(state.characters, player.id, npc.id, '相识', '相识', 68, 25, 92);
      }
      summary = `你淡然收下${npc?.name || '紫府真人'}的厚礼（+520灵石），对方感恩戴德退下。`;
      addLog(state, '博弈', '天潢贵胄 · 紫府奉礼', summary, true);
      break;
    }
    case 'jd_demand_more': {
      player.spiritStones += 850;
      player.cultivation = Math.min(100, player.cultivation + 16);
      player.faceScore -= 12;
      player.patronFavor = Math.max(0, player.patronFavor - 6);
      summary = '你拿捏架子又榨出一批珍稀丹药与秘要（+850灵石、修为+16%），只是略显跋扈、失了些体面。';
      addLog(state, '博弈', '恃势索利', summary);
      break;
    }
    case 'jd_recruit_dog': {
      player.spiritStones += 260;
      if (npc) {
        linkRelation(state.characters, player.id, npc.id, '门下', '靠山', 72, 20, 95);
      }
      summary = `${npc?.name || '紫府真人'}喜出望外，愿暗中替你奔走越国事务！这就是金丹血脉的分量。`;
      addLog(state, '博弈', '收紫府为羽翼', summary, true);
      break;
    }

    // 上修差事（争当狗）
    case 'order_all_in': {
      player.patronFavor = Math.min(100, player.patronFavor + 18);
      const reward = REALM_INDEX[player.realm] >= 3 ? 600 : REALM_INDEX[player.realm] === 2 ? 220 : 65;
      player.spiritStones += reward;
      player.injury += Math.random() < 0.45 ? 16 : 0;
      summary = `你拼尽全力替${npc?.name || '上修'}办妥差事，上修极为满意（垂青 +18，赏 ${reward} 灵石）！`;
      addLog(state, '博弈', '尽忠立功 · 深得上修垂青', summary, true);
      break;
    }
    case 'order_smart': {
      const fee = REALM_INDEX[player.realm] >= 2 ? 80 : 25;
      player.spiritStones = Math.max(0, player.spiritStones - fee);
      player.patronFavor = Math.min(100, player.patronFavor + 10);
      summary = `你花小钱让同阶替死鬼顶在前面，自己安然揽功（垂青 +10）。`;
      addLog(state, '博弈', '借刀揽功', summary);
      break;
    }
    case 'order_decline': {
      player.patronFavor = Math.max(0, player.patronFavor - 16);
      summary = `你称病推脱，${npc?.name || '上修'}神色转冷，转手把机会赏给了旁边的竞争者（垂青 -16）。`;
      addLog(state, '博弈', '推脱失宠', summary);
      break;
    }

    // 杂气夺正法
    case 'zaqi_kill_take': {
      player.qiPurity = 'zhengfa';
      player.faceScore -= 14;
      player.injury += 12;
      summary = '你心一横了结那散修性命，夺得半卷正法残篇！从此洗脱杂气，有了叩问筑基的可能。';
      addLog(state, '突破', '黑吃黑夺正法！', summary, true);
      break;
    }
    case 'zaqi_report': {
      player.spiritStones += 85;
      player.faceScore += 6;
      summary = '你高声示警帮青池弟子拿人，换得 85 灵石赏赐，可惜与正法失之交臂。';
      addLog(state, '博弈', '邀功领赏', summary);
      break;
    }
    case 'zaqi_trade': {
      const cost = Math.floor(player.spiritStones * 0.5);
      player.spiritStones -= cost;
      player.qiPurity = 'zhengfa';
      player.faceScore += 8;
      summary = `你散尽半数积蓄（${cost}灵石）替其收敛安葬，体面换得正法传承，问心无愧。`;
      addLog(state, '突破', '体面受法 · 洗脱杂气', summary, true);
      break;
    }

    // 山野争灵草
    case 'low_fight': {
      if (Math.random() < 0.62) {
        player.spiritStones += 75;
        player.cultivation = Math.min(100, player.cultivation + 16);
        player.injury += 10;
        summary = '你先发制人击毙一人惊退一人，独吞玄参还摸了尸（+75灵石，修为+16%）。';
      } else {
        player.injury += 28;
        summary = '双拳难敌四手，你负伤遁走，灵草亦落入他人之手。';
      }
      addLog(state, '博弈', '荒山夺宝', summary);
      break;
    }
    case 'low_split': {
      player.cultivation = Math.min(100, player.cultivation + 9);
      player.faceScore += 4;
      summary = '双方各自收手平分灵参，留下一线体面（修为+9%）。';
      addLog(state, '修行', '平分机缘', summary);
      break;
    }
    case 'low_bluff': {
      if (player.patronId || player.faceScore >= 20) {
        player.cultivation = Math.min(100, player.cultivation + 18);
        summary = '你搬出背后靠山名号，那两个泥腿子脸色一变拱手告退，你兵不血刃独吞灵参（修为+18%）！';
      } else {
        player.injury += 18;
        summary = '对方看穿你只是光杆散修，冷笑出手将你打伤赶走！';
      }
      addLog(state, '博弈', '借势惊敌', summary);
      break;
    }

    // 筑基/紫府体面茶会
    case 'mid_respect_deal': {
      const gain = REALM_INDEX[player.realm] >= 3 ? 350 : 140;
      player.spiritStones += gain;
      player.faceScore += 8;
      summary = `大家都是有体面的人，各退半步签下契书，稳落 ${gain} 灵石。`;
      addLog(state, '博弈', '以和为贵 · 体面分利', summary);
      break;
    }
    case 'mid_flex_deterrence': {
      if (player.deterrence >= 68 || state.originId === 'origin_jindan_scion') {
        const gain = REALM_INDEX[player.realm] >= 3 ? 680 : 280;
        player.spiritStones += gain;
        summary = `对方掂量着你的威慑与靠山，怕把你逼急了自家后辈不敢出门，只得陪笑让出六成（+${gain}灵石）！`;
      } else {
        player.faceScore -= 12;
        summary = '你威慑尚不足以压服同阶，谈崩散场，只捞到一肚子晦气。';
      }
      addLog(state, '博弈', '威慑压桌', summary, true);
      break;
    }
    case 'mid_secret_ally': {
      player.patronFavor = Math.min(100, player.patronFavor + 8);
      state.jindanSchemes.forEach((s) => {
        s.progress = Math.min(100, s.progress + 6);
      });
      summary = '你借机摸清了越国三宗与江南金丹的暗中风向，顺带向靠山递上密报（垂青+8）。';
      addLog(state, '大势', '洞悉上层风向', summary);
      break;
    }
  }

  state.activeEvent = null;
  refreshStats(player);
  if (player.injury >= 100) {
    triggerDeathIfNeeded(state, '重伤不治');
  }
  return { state, fb: { ok: true, message: summary || '已作出抉择。' } };
}

// === 7. 时间推进（支持 1 季 / 闭关 1 年 / 闭关 5 年，遇大事自动打断！）===
export function advanceTime(
  prev: GameState,
  quarters: 1 | 4 | 20
): { state: GameState; stoppedEarlyReason?: string } {
  const state = cloneState(prev);
  const player = state.characters[state.playerId];
  if (!player || !player.alive || state.activeEvent) return { state: prev };

  let stoppedEarlyReason: string | undefined;

  for (let step = 0; step < quarters; step++) {
    state.season += 1;
    if (state.season > 4) {
      state.season = 1;
      state.year += 1;

      // 每年年龄增长 + 家族/产业基础灵石收益 + 活态世界演化
      Object.values(state.characters).forEach((c) => {
        if (!c.alive) return;
        c.age += 1;
        // 伤势自然缓和
        if (c.injury > 0) c.injury = Math.max(0, c.injury - 5);

        // 寿元大限检查
        if (c.age >= c.maxAge) {
          c.alive = false;
          c.deathReason = '寿元耗尽，坐化归尘';
          if (c.id === player.id) {
            triggerDeathIfNeeded(state, '寿元耗尽，坐化归尘');
          } else {
            // 若果位金丹坐化，释放果位引发天下震动！
            if (c.fruitionId) {
              const seat = state.fruitions.find((f) => f.id === c.fruitionId);
              if (seat) {
                seat.holderId = null;
                seat.holderName = null;
                seat.factionName = null;
                seat.contested = true;
                addLog(
                  state,
                  '大势',
                  `天崩地裂！${c.title}「${c.name}」坐化，【${seat.name}】空悬！`,
                  `一代金丹真君陨落，天下诸国紫府如群狼闻腥，疯狂向各方真君跪求落子之机！`,
                  true
                );
              }
            } else if (c.realm === 'zifu' || c.isPlayerBloodline || c.id === player.patronId) {
              addLog(
                state,
                '大势',
                `故人坐化 · ${c.name}`,
                `${c.title}「${c.name}」享年 ${c.age} 岁，终未破开大限，坐化于洞府。`,
                c.id === player.patronId || c.isPlayerBloodline
              );
              if (c.id === player.patronId) {
                player.patronId = null;
                player.patronFavor = 0;
                player.isChosenPiece = false;
                stoppedEarlyReason = `你的靠山「${c.name}」寿尽坐化，山头倾覆，必须立刻出关另寻出路！`;
              }
            }
          }
        }
      });

      if (!player.alive) break;

      // 每年基础俸禄/灵田收入
      const pIdx = REALM_INDEX[player.realm];
      const annualIncome =
        (state.originId === 'origin_jindan_scion' ? 320 : 0) +
        (player.factionId ? [18, 45, 160, 520, 2200, 9999][pIdx] : [8, 18, 65, 220, 1200, 5000][pIdx]);
      player.spiritStones += annualIncome;

      // 世界活态事件：金丹棋局推演 + NPC 自主成长/突破/恩怨
      simulateLivingWorldYear(state);
    }

    // 如果是多年闭关模式（quarters > 1），每季自动苦修/疗伤
    if (quarters > 1) {
      const node = getMapNode(player.locationId);
      if (player.injury > 0) {
        player.injury = Math.max(0, player.injury - 12);
      } else if (player.cultivation < 100) {
        const idx = REALM_INDEX[player.realm];
        const base = idx === 0 ? 22 : idx === 1 ? 18 : idx === 2 ? 12 : idx === 3 ? 8 : 6;
        const g = Math.round(base * (0.65 + player.spiritAptitude / 130) * (0.75 + node.spiritLevel * 0.16));
        player.cultivation = Math.min(100, player.cultivation + g);
        if (player.realm === 'zifu' && player.shentongCount < 5 && Math.random() < 0.14) {
          player.shentongCount += 1;
          const dao = getDaoById(player.daoId);
          const spellName = dao.classicSpellNames[player.shentongCount - 1] || ZIFU_SHENTONG_SLOTS[player.shentongCount - 1];
          addLog(
            state,
            '突破',
            `闭关炼神 · 凝成【${spellName}】`,
            `闭关岁月静水流深，你成功凝出第 ${player.shentongCount} 门${dao.name}神通【${spellName}】！`,
            true
          );
        }
      }
      refreshStats(player);

      // 瓶颈打断闭关
      if (player.cultivation >= 100 && step < quarters - 1) {
        stoppedEarlyReason = `你已修至${formatRealm(player.realm, player.subStage, player.qiPurity)}圆满瓶颈，主动出关准备叩关破境！`;
        break;
      }
      // 寿元将尽警告
      if (player.maxAge - player.age <= 6 && step < quarters - 1) {
        stoppedEarlyReason = `大限将至（仅余 ${player.maxAge - player.age} 载寿元），你心生感应提前出关！`;
        break;
      }
    }

    // 检查是否触发高烈度季节事件
    const evt = checkSeasonalEvent(state);
    if (evt) {
      state.activeEvent = evt;
      if (quarters > 1) {
        stoppedEarlyReason = `闭关被打断：触发重大变故「${evt.title}」！`;
      }
      break;
    }

    if (stoppedEarlyReason) break;
  }

  state.ap = state.maxAp;
  if (quarters > 1 && player.alive) {
    addLog(
      state,
      '修行',
      `岁月流转 · 越历${state.year}年${SEASON_NAMES[state.season]}`,
      stoppedEarlyReason || `闭关期满出关，当前修为 ${formatRealm(player.realm, player.subStage, player.qiPurity)}（${player.cultivation}%）。`
    );
  }

  return { state, stoppedEarlyReason };
}

function simulateLivingWorldYear(state: GameState) {
  const player = state.characters[state.playerId];
  const aliveNpcs = Object.values(state.characters).filter((c) => c.alive && c.id !== player.id);

  // 1) 金丹棋局动态推进
  state.jindanSchemes.forEach((sch) => {
    sch.progress = Math.min(100, sch.progress + Math.floor(Math.random() * 8 + 2));
    if (sch.progress >= 85) sch.intensity = '将崩';
    else if (sch.progress >= 60) sch.intensity = '白热';
    else if (sch.progress >= 35) sch.intensity = '试探';

    if (sch.progress >= 100) {
      sch.progress = 25;
      sch.intensity = '暗流';
      const inst = state.characters[sch.instigatorId];
      const rival = state.characters[sch.rivalJindanId];
      addLog(
        state,
        '大势',
        `金丹落子定局 · ${sch.title}`,
        `${inst?.name || '真君'}与${rival?.name || '敌派真君'}暗中交手一合，越国下界两座附庸小族在波及中悄然易主，诸多紫府趁机重新站队！`,
        true
      );
    }
  });

  // 2) 抽样几名活态 NPC 自行修炼、突破、或爆发江湖冲突
  for (let i = 0; i < 4; i++) {
    const npc = aliveNpcs[Math.floor(Math.random() * aliveNpcs.length)];
    if (!npc || !npc.alive) continue;
    const idx = REALM_INDEX[npc.realm];
    npc.cultivation = Math.min(100, npc.cultivation + Math.floor(Math.random() * 18 + 8));

    if (npc.cultivation >= 100 && idx <= 2) {
      const meta = REALM_META[npc.realm];
      if (npc.subStage < meta.maxSubStage) {
        npc.subStage += 1;
        npc.cultivation = 15;
        refreshStats(npc);
      } else if (npc.realm === 'lianqi' && npc.qiPurity === 'zhengfa' && Math.random() < 0.22) {
        npc.realm = 'zhuji';
        npc.subStage = 1;
        npc.cultivation = 10;
        npc.maxAge = REALM_META.zhuji.baseMaxAge;
        npc.title = `${npc.name}道人（筑基）`;
        refreshStats(npc);
        addLog(
          state,
          '大势',
          `江湖新贵 · ${npc.name}破境筑基！`,
          `传闻${getMapNode(npc.locationId).name}的「${npc.name}」成功碎六轮筑仙基，尊称道人！`
        );
      } else if (npc.realm === 'zhuji' && npc.patronId && Math.random() < 0.08) {
        npc.realm = 'zifu';
        npc.subStage = 1;
        npc.cultivation = 5;
        npc.shentongCount = 1;
        npc.maxAge = REALM_META.zifu.baseMaxAge;
        npc.title = `${npc.name}真人（紫府）`;
        refreshStats(npc);
        addLog(
          state,
          '大势',
          `越国震动 · ${npc.name}证得紫府真人！`,
          `${getMapNode(npc.locationId).name}气象大变，「${npc.name}」炼神成功踏入紫府，周边诸族纷纷备厚礼登门拜贺！`,
          true
        );
      }
    }
  }
}

// === 8. CK3 式身后传位继承 ===
export function inheritAsHeir(prev: GameState, heirId: string): GameState {
  const state = cloneState(prev);
  const oldPlayer = state.characters[state.playerId];
  const heir = state.characters[heirId];
  if (!heir || !heir.alive) return prev;

  // 继承部分遗产灵石与突破宝物
  heir.spiritStones += Math.round((oldPlayer?.spiritStones || 0) * 0.65);
  if (oldPlayer?.hasZhujiItem) heir.hasZhujiItem = true;
  if (oldPlayer?.hasZifuMethod) heir.hasZifuMethod = true;
  if (heir.patronId === oldPlayer?.id) {
    heir.patronId = oldPlayer.patronId;
    heir.patronFavor = Math.round((oldPlayer.patronFavor || 0) * 0.5);
  }
  refreshStats(heir);

  state.playerId = heir.id;
  state.lineageCount += 1;
  state.gameOver = null;
  state.activeEvent = null;
  state.ap = state.maxAp;

  addLog(
    state,
    '家族',
    `衣钵相承 · 第${state.lineageCount}代「${heir.name}」执掌道统`,
    `${oldPlayer?.name}故去后，${heir.name}（${formatRealm(heir.realm, heir.subStage, heir.qiPurity)}）接过家族与血脉衣钵，在这张风云变幻的越国棋盘上续写仙途！`,
    true
  );

  return state;
}
