/* ============================================================================
   小更新 A：开局自由择出身 + 严格原著版「金丹后裔」
   核心原著铁律：
     - 不到紫府不算人！金丹后裔在凡俗/胎息/练气/筑基期，紫府大修绝不会跑来巴结你，
       只享有优渥族库、正统启蒙、同阶/底层敬畏，并面临门阀嫡庶内卷；
     - 唯待你亲证紫府，既有真人体量又背靠在世金丹老祖，外宗紫府方会真正递帖巴结，
       同时也可能卷入老祖棋局与金丹道争！
   ============================================================================ */
(() => {
  'use strict';

  const api = window.__XJ_MOD_API;
  if (!api) {
    console.error('[mod-origins] __XJ_MOD_API missing');
    return;
  }

  const STORAGE_KEY = 'xj_mod_selected_origin_v1';

  // 1. 向原版 ORIGINS 注入「金丹后裔」（严格保持 family=4 兼容原版数组边界）
  const JINDAN_ORIGIN = {
    name: '金丹后裔',
    desc: '直系老祖乃执掌果位的在世金丹真君。未入紫府前尚不算云端人物，只享优渥族库与下修敬畏；待亲证紫府，方真正倚真君余威令诸派真人递帖结交。',
    res: 240,
    fortune: 18,
    wisdom: 12,
    mentor: 0.86,
    family: 4,
    rare: true,
    jindanBloodline: true,
    apt: [0, 2, 11, 27, 35, 25],
  };

  if (!api.ORIGINS.some((o) => o.name === JINDAN_ORIGIN.name)) {
    api.ORIGINS.push(JINDAN_ORIGIN);
  }

  // 读取记忆出身
  try {
    window.__XJ_SELECTED_ORIGIN = localStorage.getItem(STORAGE_KEY) || '__RANDOM__';
  } catch {
    window.__XJ_SELECTED_ORIGIN = '__RANDOM__';
  }

  function setSelectedOrigin(name) {
    window.__XJ_SELECTED_ORIGIN = name || '__RANDOM__';
    try {
      localStorage.setItem(STORAGE_KEY, window.__XJ_SELECTED_ORIGIN);
    } catch {
      // ignore
    }
  }

  // 2. 在「择命入世」弹窗中插入自由出身选择器
  function ensureOriginSelectorDom() {
    const modal = api.$('#modal-setup');
    if (!modal) return null;
    let box = modal.querySelector('#modOriginSelector');
    if (!box) {
      box = document.createElement('div');
      box.id = 'modOriginSelector';
      box.className = 'mod-origin-box';
      box.addEventListener('click', (e) => {
        const btn = e.target?.closest?.('button[data-origin]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        setSelectedOrigin(btn.getAttribute('data-origin'));
        renderOriginSelector();
      });
      const talentHead = modal.querySelector('.talent-head');
      if (talentHead) {
        talentHead.before(box);
      } else {
        modal.querySelector('.setup-card')?.appendChild(box);
      }
    }
    return box;
  }

  function renderOriginSelector() {
    const box = ensureOriginSelectorDom();
    if (!box) return;
    const current = window.__XJ_SELECTED_ORIGIN || '__RANDOM__';

    const items = [
      {
        key: '__RANDOM__',
        name: '随缘天命',
        tag: '原版随机',
        sub: '依玩家等级权重掷定',
        desc: '<strong>随缘天命</strong>：完全按原版 v0.8.9 权重随机出身，等级越高越易出世家支脉、真人后裔或金丹后裔。',
        isJindan: false,
      },
      ...api.ORIGINS.map((o) => ({
        key: o.name,
        name: o.name,
        tag: o.name === '金丹后裔' ? '人上人' : o.rare ? '稀世' : o.family >= 3 ? '望族' : o.family === 0 ? '泥潭' : '小门',
        sub: `资粮 ${o.res} · 命数+${o.fortune}`,
        desc: `<strong>${o.name}</strong>：${o.desc}`,
        isJindan: o.name === '金丹后裔',
      })),
    ];

    const activeItem = items.find((x) => x.key === current) || items[0];

    box.innerHTML = `
      <div class="mod-origin-head">
        <b>择定门第出身</b>
        <small>可随缘随机，亦可自选寒门或金丹门阀</small>
      </div>
      <div class="mod-origin-grid">
        ${items
          .map(
            (it) => `
          <button type="button" class="mod-origin-btn ${it.key === current ? 'active' : ''} ${it.isJindan ? 'is-jindan' : ''}" data-origin="${api.v45Esc(it.key)}">
            <span class="mod-origin-name">
              ${api.v45Esc(it.name)}
              <span class="mod-origin-tag ${it.key === '山野散户' ? 'tag-red' : ''}">${api.v45Esc(it.tag)}</span>
            </span>
            <span class="mod-origin-sub">${api.v45Esc(it.sub)}</span>
          </button>`
          )
          .join('')}
      </div>
      <div class="mod-origin-desc">${activeItem.desc}</div>
    `;
  }

  // 包装原版打开与渲染设置弹窗
  api.wrap('v40OpenSetup', (base) => function (...args) {
    const r = base.apply(this, args);
    renderOriginSelector();
    return r;
  });

  api.wrap('v40RenderSetup', (base) => function (...args) {
    const r = base.apply(this, args);
    renderOriginSelector();
    return r;
  });

  // 重新绑定按钮以确保包装后的 v40OpenSetup 生效
  api.rebindSetupButtons();

  // 3. 「金丹后裔」开局血亲装配（绑定真实的在世金丹老祖 + 紫府族叔）
  function ensureJindanAncestor() {
    const G = api.G;
    if (!G || G.origin?.name !== '金丹后裔') return;
    if (G.modJindanOrigin?.initialized) return;

    const surname = api.v36Surname();
    const worldGold = (G.world?.cultivators || []).find(
      (c) => c.alive && c.realm === '金丹'
    );

    const pathObj = (worldGold?.path && api.pathByName(worldGold.path)) || api.pick(api.PATHS.filter((p) => ['明阳', '太阴', '青宣', '逍金', '府水', '正木', '真火'].includes(p.name))) || api.PATHS[0];
    const ancestorName = surname + (api.randomPersonName().slice(1) || '承渊');
    const ancestorAge = api.rand(260, 440);

    // 写入家族亲缘 G.social.kin
    if (G.social?.kin) {
      const ancKin = api.v36SocialPerson('真君老祖', ancestorAge, {
        realm: '金丹',
        system: '紫府金丹',
        path: pathObj.name,
        note: `执掌${pathObj.name}道统的金丹真君，高坐云端，庇荫全族数百年`,
      });
      ancKin.name = ancestorName;
      ancKin.ageAtBirth = ancestorAge;
      ancKin.maxLife = 100000;
      ancKin.modIsJindanAncestor = true;
      G.social.kin.unshift(ancKin);

      // 确保有紫府族叔掌理族库（未入紫府前主要接触这位长辈）
      if (!G.social.kin.some((k) => k.alive && k.realm === '紫府')) {
        const uncle = api.v36SocialPerson('掌库族叔', api.rand(185, 290), {
          realm: '紫府',
          system: '紫府金丹',
          path: pathObj.name,
          note: '替老祖执掌族库与族学，考核后辈功课甚严',
        });
        uncle.name = surname + (api.randomPersonName().slice(1) || '景明');
        uncle.ageAtBirth = api.rand(185, 290);
        G.social.kin.splice(1, 0, uncle);
      }
    }

    // 同步在大世界修士列表里落地这位金丹真君（让他真的参与世界风云与生死！）
    let worldActorId = null;
    if (Array.isArray(G.world?.cultivators)) {
      const sectStr = typeof G.sect === 'string' ? G.sect : (G.sect?.name || `${surname}氏门阀`);
      const actor = {
        id: 'mod_jindan_anc_' + Date.now(),
        name: ancestorName,
        realm: '金丹',
        realmIndex: 5,
        system: '紫府金丹',
        path: pathObj.name,
        age: ancestorAge,
        maxLife: 100000,
        alive: true,
        sect: sectStr,
        faction: sectStr,
        apt: 6,
        daoHui: 112,
        fortune: 108,
        authorities: [],
        studentIds: [],
        note: `${surname}氏直系金丹真君老祖`,
        modIsPlayerAncestor: true,
      };
      G.world.cultivators.unshift(actor);
      worldActorId = actor.id;
    }

    G.modJindanOrigin = {
      initialized: true,
      ancestorName,
      ancestorPath: pathObj.name,
      worldActorId,
      ancestorAlive: true,
      notifiedFall: false,
      purpleUnlockAnnounced: false,
      lastLowTierEventAge: -20,
      lastPurpleEventAge: -20,
      purpleVisitCount: 0,
    };

    api.addEvent(
      0,
      'good',
      `你生于显赫的金丹门阀，直系老祖「${ancestorName}真君」执掌${pathObj.name}道统威震一方。然真君高悬云端，岂会亲自过问凡胎小辈；你眼下只享族库厚资与下修敬畏，须待亲证紫府，方算真正上桌见客。`,
      '金丹门阀'
    );
  }

  api.wrap('newGame', (base) => function (...args) {
    const r = base.apply(this, args);
    const G = api.G;
    if (G && G.origin?.name === '金丹后裔') {
      ensureJindanAncestor();
      api.render();
      api.v45Save(true);
    }
    return r;
  });

  // 4. 分阶层原著风味流年事件（严格铁律：未入紫府紫府不巴结；证紫府后群紫府主动递帖！）
  function getAncestorStatus(G) {
    const info = G?.modJindanOrigin;
    if (!info) return { alive: false, info: null };
    const kinAnc = G.social?.kin?.find((k) => k.modIsJindanAncestor || k.name === info.ancestorName);
    const worldAnc = G.world?.cultivators?.find((c) => c.id === info.worldActorId || c.name === info.ancestorName);
    const alive = info.ancestorAlive !== false && kinAnc?.alive !== false && worldAnc?.alive !== false;
    // 双向同步死亡状态
    if (!alive) {
      if (kinAnc) kinAnc.alive = false;
      if (worldAnc) worldAnc.alive = false;
      info.ancestorAlive = false;
    }
    return { alive, info };
  }

  // 功劳归个人，同道只授法，不授神通、六品或席位。
  function sameLineage() {
    const g = api.G, path = g?.modJindanOrigin?.ancestorPath;
    return !!path && g.origin?.name === '金丹后裔' && g.system === '紫府金丹'
      && g.path?.name === path && (g.modQiPath || g.path.name) === path;
  }

  function vaultAccess() {
    const g = api.G;
    if (!g?.alive || g.origin?.name !== '金丹后裔') return '非真君血亲';
    if (g.realm !== '紫府') return '亲证紫府后方可请法';
    if (!sameLineage()) return '须采气修习老祖本道';
    const { alive, info } = getAncestorStatus(g);
    const elder = g.world?.cultivators?.find(c => info.worldActorId
      ? c.id === info.worldActorId : c.name === info.ancestorName);
    if (!alive || !elder?.alive || elder.realm !== '金丹'
        || (elder.path?.name || elder.path) !== info.ancestorPath) return '同道金丹老祖已不在位，族藏封存';
    return '';
  }

  function vault() {
    const g = api.G, locked = vaultAccess();
    if (locked) return { locked };
    const state = g.modClanVault ||= { merit: 0, due: null };
    const books = api.practice.manuals();
    const next = g.divines.length < 5 && api.practice.options().find(o =>
      o.path === g.path.name && !books.some(b => b.kind === 'five' && b.path === o.path && b.name === o.name));
    const offers = [];
    if (next && !api.practice.divine()?.book) {
      offers.push({ kind: 'five', name: next.name, cost: 160, merit: 1 });
    }
    if (!g.qiuJin) offers.push({ kind: 'gold', name: g.path.name + '求金法', cost: 480, merit: 3 });
    return { ...state, offers };
  }

  function commission() {
    const g = api.G, v = vault();
    if (v.locked || v.due != null || g.resource < 40 || !v.offers.length) return false;
    g.resource -= 40;
    g.modClanVault.due = g.age + 18;
    api.addEvent(g.age, '', '奉老祖法旨巡守族中灵脉，备资粮40，十八年后复命。', '奉命巡脉');
    return true;
  }

  function settleCommission() {
    const g = api.G, v = g.modClanVault;
    if (v?.due == null || g.age < v.due) return;
    v.due = null;
    if (vaultAccess()) {
      api.addEvent(g.age, '', '巡脉归来，族藏已封，未得记功。', '差事中止');
      return;
    }
    v.merit++;
    api.addEvent(g.age, 'good', '巡护灵脉满十八年，掌库族老记功一笔，可回族中请法。', '巡脉复命');
  }

  function redeem(kind, name, payment) {
    const g = api.G, v = vault();
    const offer = v.offers?.find(o => o.kind === kind && o.name === name);
    if (!offer || !['merit', 'resource'].includes(payment)) return false;
    const merit = payment === 'merit', price = merit ? offer.merit : offer.cost;
    if ((merit ? v.merit : g.resource) < price) return false;
    const path = g.path.name;
    if (kind === 'gold' && !api.practice.learnGold('本族真君法藏')) return false;
    if (merit) g.modClanVault.merit -= price;
    else g.resource -= price;
    const books = api.practice.manuals();
    if (!books.some(b => b.path === path && b.name === name && b.kind === kind)) {
      books.push({ key: ['祖传', path, kind, name].join('|'), kind, path, name });
    }
    if (kind === 'five') {
      if (g.techGrade < 5) { g.techGrade = 5; g.techName = path + '五品真篇'; }
      const known = new Set(g.divines.filter(d => d.path === path).map(d => d.name));
      for (const b of books) if (b.path === path && b.kind === 'five') known.add(b.name);
      g.fiveTechniques = Math.max(g.fiveTechniques || 0, Math.min(5, known.size));
    }
    api.addEvent(g.age, 'good', `以${price}${merit ? '功' : '资粮'}从族库请得「${name}」。`, '族藏请法');
    return true;
  }

  function runJindanBloodlinePulse() {
    const G = api.G;
    if (!G || !G.alive || !G.modJindanOrigin) return;
    const { alive, info } = getAncestorStatus(G);
    const tier = api.v35Tier(G.realm);

    // 情况 1：老祖在大劫或寿尽中崩落 -> 门阀动荡
    if (!alive && !info.notifiedFall) {
      info.notifiedFall = true;
      G.goldAid = Math.max(0, (G.goldAid || 0) - 0.04);
      api.addCoreEvent(
        G.age,
        `【真君崩落】直系老祖「${info.ancestorName}真君」终究淡出尘世。昔日对门阀敬畏有加的周边势力顿时眼神生变，门庭气象骤然转寒。`,
        '门阀剧变'
      );
      api.addEvent(
        G.age,
        'bad',
        `老祖「${info.ancestorName}」既去，门阀失了定海神针。${
          tier >= 4
            ? '昔日笑脸递帖的几位外宗紫府顿改口风，暗中开始试探你能否稳住这副烂摊子。'
            : '族中长辈连夜收拢产业、闭门自守，再无人敢拿真君名号在外招摇。'
        }`,
        '大厦将倾'
      );
      return;
    }

    if (!alive) return;

    // 情况 2：未入紫府前（凡俗/胎息/练气/筑基，tier < 4）—— 严守“不到紫府不算人”！
    if (tier < 4) {
      if (G.age < 12 || G.age - (info.lastLowTierEventAge || 0) < 16) return;
      if (!api.chance(0.11)) return;
      info.lastLowTierEventAge = G.age;

      const roll = api.rand(1, 3);
      if (roll === 1) {
        // 底层/筑基敬畏，但紫府根本不理你
        const bonus = tier >= 3 ? api.rand(26, 48) : api.rand(12, 24);
        G.resource += bonus;
        const scenes = [
          `你在坊市采买灵材，驻防的筑基执事认出你腰间${info.ancestorPath}门阀玉佩，立刻赔笑免去抽成并奉上${bonus}灵石份例；可楼阁上一位外宗紫府真人只是淡淡掠过一眼，连眼皮都未多抬——不到紫府，在真人眼里终究不算人物。`,
          `附庸小族的练气族老登门呈上岁贡，对你这真君血脉极尽谦卑（资粮+${bonus}）。掌库族叔却冷冷敲打你：“莫被泥腿子捧昏了头，你一日不成紫府，老祖连你的名讳都未必记得全。”`,
        ];
        api.addEvent(G.age, 'good', api.pick(scenes), '门阀余荫');
      } else if (roll === 2) {
        // 门阀嫡庶内卷
        const gain = api.rand(2, 4);
        G.daoHui = (G.daoHui || 0) + gain;
        G.wisdom = G.daoHui;
        if (tier === 3) G.purpleAid = Math.min(0.24, (G.purpleAid || 0) + 0.03);
        api.addEvent(
          G.age,
          '',
          `族中数位筑基堂兄暗中争夺掌库紫府名下的求法配额，唇枪舌剑步步紧逼。你在门阀倾轧中早早看透人情冷暖，道慧精进（+${gain}）${tier === 3 ? '，并争得一分叩紫府助力（+3%）' : ''}。`,
          '嫡庶争锋'
        );
      } else if (tier >= 2) {
        // 族库厚资补益修行
        const essGain = tier === 3 ? api.rand(220, 420) : api.rand(65, 120);
        G.essence += essGain;
        api.addEvent(
          G.age,
          'good',
          `掌库族叔验过你近十年功课，见你根基扎实未堕门风，准你入族中灵泉闭关一季，真元大进（+${essGain}）。`,
          '族库赐养'
        );
      }
      return;
    }

    // 情况 3：亲证紫府后（tier === 4）—— 终于算人上桌！解锁外派紫府主动巴结！
    if (tier === 4) {
      if (!info.purpleUnlockAnnounced) {
        info.purpleUnlockAnnounced = true;
        info.lastPurpleEventAge = G.age;
        G.resource += 180;
        G.goldAid = Math.min(0.24, (G.goldAid || 0) + 0.04);
        api.addCoreEvent(
          G.age,
          `【真君嫡脉成紫府】${G.name}终登紫府仙槛！既有紫府真人之体面，背后又立着在世金丹「${info.ancestorName}真君」，诸派紫府纷纷备礼递帖，不敢再视作寻常晚辈。`,
          '登堂上桌'
        );
        api.addEvent(
          G.age,
          'major',
          `你一朝证得紫府，才真正体会到“金丹后裔”四字的分量！往日对你视若无睹的周边诸派紫府真人，今朝皆亲派使者奉上重礼贺帖（资粮+180，求金助力+4%），言辞间已将你视作平起平坐、甚至须敬三分的云端人物。`,
          '紫府贺帖'
        );
        return;
      }

      if (G.age - (info.lastPurpleEventAge || 0) < 20) return;
      if (!api.chance(0.14)) return;
      info.lastPurpleEventAge = G.age;
      info.purpleVisitCount = (info.purpleVisitCount || 0) + 1;

      // 优先抓当前大世界里真实在世的外派紫府真人！
      const liveZifu = (G.world?.cultivators || []).filter(
        (c) => c.alive && c.realm === '紫府' && c.name !== G.name
      );
      const guest = liveZifu.length ? api.pick(liveZifu) : null;
      const guestSect = guest ? (guest.sect || guest.faction || '') : '';
      const guestLabel = guest
        ? `${guestSect ? guestSect + '的' : ''}「${guest.name}真人」`
        : '邻境一位老牌紫府真人';

      const roll = api.rand(1, 3);
      if (roll <= 2) {
        const gift = api.rand(85, 165);
        G.resource += gift;
        G.fortune = (G.fortune || 0) + api.rand(2, 4);
        const lines = [
          `${guestLabel}亲携灵茶秘录登门拜会，同为紫府真人却对你极尽礼数，席间奉上${gift}灵石厚礼，隐晦恳请你在「${info.ancestorName}真君」面前替其山门美言几句。`,
          `你赴湖上紫府茶会，${guestLabel}主动让出主位并赠你一匣罕见灵物（资粮+${gift}）。唯有自己坐上了紫府席位，旁人才真肯把你当能通天的贵人来巴结。`,
        ];
        api.addEvent(G.age, 'good', api.pick(lines), '紫府结交');
      } else {
        G.goldAid = Math.min(0.24, (G.goldAid || 0) + 0.03);
        G.daoHui = (G.daoHui || 0) + 3;
        G.wisdom = G.daoHui;
        api.addEvent(
          G.age,
          'major',
          `老祖「${info.ancestorName}真君」罕见降下一道法旨召你入云台问话，将一桩制衡敌派真君的暗棋交你执掌。既得真君青睐（求金助力+3%、道慧+3），亦意味着你已正式踏入云端道争的刀锋之上。`,
          '真君垂询'
        );
      }
    }
  }

  api.wrap('yearlyMaintenance', (base) => function (...args) {
    const r = base.apply(this, args);
    try {
      runJindanBloodlinePulse();
      settleCommission();
    } catch (e) {
      console.warn('[mod-origins] pulse err:', e);
    }
    return r;
  });

  window.__XJ_MOD_ORIGINS = {
    version: '1.1',
    sameLineage, vault, commission, redeem,
    renderOriginSelector,
    setSelectedOrigin,
  };
})();
