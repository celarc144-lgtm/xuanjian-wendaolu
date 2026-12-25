/* ============================================================================
   小更新 B：CK3 式「择嗣传位 · 续演同一百年世界」
   特性：
     - 主角一世寿尽或战死进入结算界面时，扫描所有在世直系子嗣/孙辈、亲传弟子与本房晚辈；
     - 选择任一后辈继任后，完整保留 G.world（宗门、洞天、果位、天下大能与历史），
       通过精确平移 world.startYear 与全族基准年岁，保证玄鉴历与族人年龄 100% 连贯；
     - 合理继承家业资粮与传世遗物，并将故去先祖写入「历代世系录」可供随时翻阅。
   ============================================================================ */
(() => {
  'use strict';

  const api = window.__XJ_MOD_API;
  if (!api) {
    console.error('[mod-succession] __XJ_MOD_API missing');
    return;
  }

  const CN_GEN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  function fmtGen(n) {
    if (n <= 10) return `第${CN_GEN[n] || n}代`;
    return `第${n}代`;
  }

  // 安全估算某境界对应的起始真元
  function defaultEssenceForRealm(realm) {
    switch (realm) {
      case '胎息': return 60;
      case '练气': return 320;
      case '筑基': return 1800;
      case '紫府': return 12000;
      case '金丹': return 50000;
      case '黄冠': return 400;
      case '服气真人': return 8000;
      default: return 0;
    }
  }

  // 1. 收集所有合法的在世继任人选（严格排除长辈！）
  function collectSuccessionCandidates(G) {
    if (!G) return [];
    const candidates = [];
    const seenIds = new Set();

    let clan = null;
    try {
      clan = api.v45Clan();
    } catch {
      clan = null;
    }

    const oldAge = G.age || 0;

    // A. 直系血脉后裔（子嗣 / 孙辈）
    if (clan && Array.isArray(clan.members)) {
      for (const p of clan.members) {
        if (!p || p.alive === false) continue;
        const pid = String(p.id || p.name);
        if (seenIds.has(pid)) continue;
        const isDirect = api.v56Descendant(p, clan) || p.parentId === 'PLAYER' || p.relation === '子女';
        if (!isDirect) continue;

        const age = Math.max(1, api.v36PersonAge(p));
        const cap = Math.max(80, api.v36PersonCap(p));
        if (age >= cap - 3) continue; // 垂死老人不再列为优先传人

        seenIds.add(pid);
        candidates.push({
          source: 'clan',
          id: pid,
          ref: p,
          kindLabel: p.parentId === 'PLAYER' || p.relation === '子女' ? '直系子嗣' : '直系后裔',
          isDisciple: false,
          name: p.name,
          sex: api.v63Sex(p),
          age,
          realm: p.realm || '凡俗',
          system: p.system || '紫府金丹',
          pathName: p.path || '',
          apt: p.apt || 2,
          aptName: p.aptName || api.APT[p.apt || 2]?.name || '平庸',
          priority: p.parentId === 'PLAYER' ? 1 : 2,
        });
      }
    }

    // B. 亲传弟子（G.students）
    if (Array.isArray(G.students)) {
      for (let i = 0; i < G.students.length; i++) {
        const st = G.students[i];
        if (!st || st.alive === false) continue;
        const sid = String(st.id || `student_${i}_${st.name}`);
        if (seenIds.has(sid)) continue;
        const age = Math.max(12, Math.round(st.age || 18));
        seenIds.add(sid);
        candidates.push({
          source: 'student',
          id: sid,
          ref: st,
          kindLabel: '亲传弟子',
          isDisciple: true,
          name: st.name,
          sex: st.sex || '男',
          age,
          realm: st.realm || '练气',
          system: st.system || G.system || '紫府金丹',
          pathName: st.path || G.path?.name || '',
          apt: st.apt || 3,
          aptName: api.APT[st.apt || 3]?.name || '中资',
          priority: 3,
        });
      }
    }

    // C. 若无直系也无亲传，再补录本房年轻晚辈（过继族侄，必须明显年轻于先祖且非长辈）
    if (candidates.length === 0 && clan && Array.isArray(clan.members)) {
      for (const p of clan.members) {
        if (!p || p.alive === false) continue;
        if (/父|母|叔|伯|姑|祖/.test(p.relation || '')) continue;
        const age = Math.max(1, api.v36PersonAge(p));
        if ((p.generation || 1) < 2 && age >= oldAge - 10) continue;
        const pid = String(p.id || p.name);
        if (seenIds.has(pid)) continue;
        seenIds.add(pid);
        candidates.push({
          source: 'clan',
          id: pid,
          ref: p,
          kindLabel: '过继族侄',
          isDisciple: false,
          name: p.name,
          sex: api.v63Sex(p),
          age,
          realm: p.realm || '凡俗',
          system: p.system || '紫府金丹',
          pathName: p.path || '',
          apt: p.apt || 2,
          aptName: p.aptName || api.APT[p.apt || 2]?.name || '平庸',
          priority: 4,
        });
      }
    }

    candidates.sort(
      (a, b) =>
        a.priority - b.priority ||
        api.v35Tier(b.realm) - api.v35Tier(a.realm) ||
        b.apt - a.apt ||
        a.age - b.age
    );
    return candidates;
  }

  // 2. 执行无损择嗣传位（续演同一百年世界！）
  function performSuccession(candidate) {
    const G = api.G;
    if (!G || !candidate) return false;

    api.stopTimer();
    try { api.clearDecision?.(); } catch {}

    const oldYear = api.worldYear();
    const oldAge = G.age || 0;
    const oldName = G.name;
    const oldRealm = G.realm;
    const oldPathName = G.path?.name || '';
    const oldOriginName = G.origin?.name || '';
    const oldGen = G.modGeneration || 1;
    const oldEpitaph = api.$('#epitaph')?.textContent || `${oldName}终其一世，止步${oldRealm}。`;
    const oldResource = G.resource || 0;
    const oldTier = api.v35Tier(oldRealm);

    // 1) 记录先祖档案
    G.modDynastyArchive = Array.isArray(G.modDynastyArchive) ? G.modDynastyArchive : [];
    G.modDynastyArchive.unshift({
      generation: oldGen,
      name: oldName,
      sex: G.sex || '男',
      realm: oldRealm,
      path: oldPathName || G.system || '未定',
      age: oldAge,
      deathYear: oldYear,
      endReason: G.endReason || '寿尽',
      epitaph: oldEpitaph,
      heirName: candidate.name,
    });

    G.previousLives = Array.isArray(G.previousLives) ? G.previousLives : [];
    G.previousLives.push({
      name: oldName,
      honor: G.honorName || oldName,
      realm: oldRealm,
      path: oldPathName,
      year: oldYear,
      succession: true,
    });

    // 2) 精确计算新主角年龄并平移世界纪年与全族基准年龄（防重复平移同一对象）
    const newRealm = candidate.realm || '凡俗';
    const newCap = Math.max(85, api.baseLifeFor(newRealm));
    const newAge = Math.max(6, Math.min(candidate.age, newCap - 12));
    const delta = oldAge - newAge;

    if (G.world) {
      G.world.startYear = oldYear - newAge;
    }

    // 收集所有家族与社交人员去重后统一平移基准年岁
    const allPeople = new Set();
    let clan = null;
    try {
      clan = api.v45Clan();
    } catch {
      clan = null;
    }
    if (clan) {
      (clan.members || []).forEach((x) => x && allPeople.add(x));
      (clan.spouses || []).forEach((x) => x && allPeople.add(x));
    }
    if (G.social) {
      [
        G.social.father,
        G.social.mother,
        G.social.spouse,
        ...(G.social.siblings || []),
        ...(G.social.kin || []),
        ...(G.social.children || []),
      ].forEach((x) => x && allPeople.add(x));
    }

    for (const p of allPeople) {
      if (p.birthPlayerAge != null) {
        p.birthPlayerAge -= delta;
      } else if (p.ageAtBirth != null) {
        p.ageAtBirth += delta;
      }
    }

    // 3) 调整族谱连接关系：已故主角入先祖位，选中后辈升为 PLAYER
    const ancestorNodeId = `mod-anc-gen${oldGen}-${Date.now()}`;
    if (clan && Array.isArray(clan.members)) {
      const ancestorNode = {
        id: ancestorNodeId,
        name: oldName,
        relation: `第${oldGen}代先祖`,
        generation: Math.max(0, (candidate.ref?.generation || 2) - 1),
        branch: 'main',
        parentId: null,
        birthPlayerAge: newAge - oldAge,
        ageAtBirth: 0,
        alive: false,
        deathAge: oldAge,
        apt: G.apt || 3,
        aptName: G.aptName || '中资',
        realm: oldRealm,
        system: G.system || '紫府金丹',
        path: oldPathName,
        sex: G.sex || '男',
      };

      // 原属于老主角的子嗣重绑为指向先祖节点
      for (const m of clan.members) {
        if (m.parentId === 'PLAYER') {
          m.parentId = ancestorNodeId;
        }
      }

      if (candidate.source === 'clan' && candidate.ref) {
        const heirIdStr = String(candidate.ref.id);
        // 把属于新主角自己的子嗣重绑为 PLAYER
        for (const m of clan.members) {
          if (String(m.parentId) === heirIdStr) {
            m.parentId = 'PLAYER';
            m.relation = '子女';
          }
        }
        // 从族人列表移除已晋升为 PLAYER 的继任者本体
        clan.members = clan.members.filter((m) => String(m.id) !== heirIdStr);
      }

      clan.members.unshift(ancestorNode);
      clan.lastYear = newAge;
      clan.lastBirth = newAge;
    }

    // 若是亲传弟子继任，将其从旧弟子列表移出
    if (candidate.source === 'student' && Array.isArray(G.students)) {
      G.students = G.students.filter((st) => st !== candidate.ref);
    }

    // 更新 G.social 结构，使之符合新主角视角（避免把亲兄弟当成儿子）
    if (G.social) {
      G.social.father = {
        id: ancestorNodeId,
        name: oldName,
        relation: candidate.isDisciple ? '恩师先祖' : '先父/先祖',
        alive: false,
        realm: oldRealm,
        path: oldPathName,
        ageAtBirth: oldAge,
      };
      G.social.spouse = null;
      G.social.children = clan
        ? clan.members.filter((m) => m.parentId === 'PLAYER' && m.alive !== false)
        : [];
    }

    // 4) 家族门第跃迁反映先祖成就（例如寒门先祖证了紫府，后人门第自动晋为真人后裔！）
    let inheritedOrigin = G.origin;
    if (oldTier >= 5) {
      inheritedOrigin = api.ORIGINS.find((o) => o.name === '金丹后裔') || G.origin;
    } else if (oldTier === 4 && (G.origin?.family || 0) < 4) {
      inheritedOrigin = api.ORIGINS.find((o) => o.name === '真人后裔') || G.origin;
    } else if (oldTier === 3 && (G.origin?.family || 0) < 3) {
      inheritedOrigin = api.ORIGINS.find((o) => o.name === '世家支脉') || G.origin;
    }

    // 5) 切换主角本体属性 + 继承合理家业遗产
    const newApt = api.clamp(candidate.apt || 3, 1, 6);
    const newTier = api.v35Tier(newRealm);
    const rawPathObj = candidate.pathName ? api.pathByName(candidate.pathName) : null;
    const newPathObj = rawPathObj || (newTier >= 2 ? (G.path || api.pathByName(G.modJindanOrigin?.ancestorPath) || api.PATHS[0]) : null);

    G.modGeneration = oldGen + 1;
    G.name = candidate.name;
    G.sex = candidate.sex || '男';
    G.age = newAge;
    G.bodyEpochStart = 0;
    G.origin = inheritedOrigin;
    // 个人的差事、代采委托与开坛意愿不沿袭。亲传门人不继承血缘法藏。
    G.modPractice = null;
    G.modClanVault = null;
    G.modQiPath = newPathObj?.name || null;
    if (candidate.isDisciple) {
      G.modJindanOrigin = null;
      G.origin = api.ORIGINS.find(o => o.name === '宗门治下') || { name: '宗门治下', family: 1 };
    }
    if (G.v76) {
      G.v76.materialLastAge = -999;
      G.v76.gatherYears = {};
    }
    G.apt = newApt;
    G.aptName = api.APT[newApt]?.name || candidate.aptName || '中资';
    G.talent = api.talentScore(newApt);
    G.system = candidate.system || '紫府金丹';
    G.routeSeed = G.system;
    G.realm = newRealm;
    G.realmIndex = newTier;
    G.path = newPathObj || null;
    G.qi = newPathObj?.qi || null;
    G.essence = defaultEssenceForRealm(newRealm);
    G.wheels = newTier >= 2 ? 6 : newTier === 1 ? api.rand(2, 5) : 0;
    const firstUpper = newPathObj?.name === '青宣' ? '玄羊子' : (newPathObj?.upper?.[0] || `${newPathObj?.name || '本脉'}真意`);
    G.foundation = newTier >= 3 ? { name: firstUpper, type: '上位', path: newPathObj?.name || '明阳' } : null;
    G.maxLife = Math.max(newAge + 25, newCap);
    G.injury = 0;
    G.alive = true;
    G.endReason = '';
    G.v40Settled = false;
    G.v40PeakRealm = newRealm;
    G.nearDeath = false;
    G.choicePending = false;
    G.v48ManualPaused = false;

    // 个人高阶位格归零（须由新主角自己去证！）
    G.divines = newTier >= 4 ? [{ name: firstUpper, type: '上位', path: newPathObj?.name || '明阳' }] : [];
    G.fiveTechniques = newTier >= 4 ? 1 : 0;
    G.qiuJin = false;
    G.qiuJinFails = 0;
    G.sixGrade = false;
    G.goldType = null;
    G.goldStage = 0;
    G.metalNature = 0;
    G.goldBodyShed = false;
    G.authority = null;
    G.authorityKeys = [];
    G.lifeTreasure = false;
    G.honorName = '';
    G.honorNameKey = '';
    G.highRealm = null;
    G.entered = { [newRealm]: newAge };
    G.hasMentor = newTier >= 1 || oldTier >= 2;
    G.techGrade = Math.min(Math.max(1, newTier + 1), Math.max(1, G.techGrade || 1));

    // 重置前代个人子系统进度，避免影响新主角选道途、定五法或参悟神通
    if (G.v43 && typeof G.v43 === 'object') {
      G.v43.aim = null;
      G.v43.honor = '';
      G.v43.goldName = '';
      G.v43.dual = null;
    }
    if (G.v44 && typeof G.v44 === 'object') {
      G.v44.pathOptions = null;
      G.v44.pathChosen = Boolean(newPathObj);
      G.v44.childhood = newTier >= 1;
      G.v44.jobs = [];
    }
    if (G.v57 && typeof G.v57 === 'object') {
      G.v57.divine = null;
    }
    if (G.v58 && typeof G.v58 === 'object') {
      G.v58.research = null;
      G.v58.lastYear = newAge - 1;
    }
    if (G.v61 && typeof G.v61 === 'object') {
      G.v61.lastYear = newAge;
    }

    // 合理继承灵石、丹药与传世宝物
    G.resource = Math.max(40, Math.round(oldResource * 0.65));
    if (G.pills && typeof G.pills === 'object') {
      Object.keys(G.pills).forEach((k) => {
        G.pills[k] = Math.floor((G.pills[k] || 0) * 0.6);
        if (G.pills[k] <= 0) delete G.pills[k];
      });
    }
    if (Array.isArray(G.treasures) && G.treasures.length > 2) {
      G.treasures = G.treasures.slice(0, 2);
    }

    // 重置各类冷却与状态锚点，防止卡死
    G.lastBreak = -99;
    G.lastTech = -99;
    G.lastDivine = -99;
    G.lastQiuJin = -99;
    G.lastDao = -99;
    G.lastLingWuCheck = -99;
    G.lastRecruitStudentYear = oldYear - 10;
    G.nangongUntil = 0;
    G.lectureUntil = 0;
    G.pillUntil = 0;
    G.cool = {};
    if (G.v45 && typeof G.v45 === 'object') {
      G.v45.lastChild = newAge - 15;
      G.v45.aimReady = 0;
      G.v45.lackLaw = -999;
    }
    if (G.v88 && typeof G.v88 === 'object') {
      G.v88.seasonIndex = -1;
    }
    if (G.modJindanOrigin) {
      G.modJindanOrigin.lastLowTierEventAge = newAge - 20;
      G.modJindanOrigin.lastPurpleEventAge = newAge - 20;
      G.modJindanOrigin.purpleUnlockAnnounced = newTier >= 4;
    }

    // 6) 刷新界面与写入世代交接史册
    const tl = api.$('#timeline');
    if (tl) tl.innerHTML = '';
    G.events = [];

    api.showScreen('game');
    api.addCoreEvent(
      G.age,
      `【衣钵传位 · ${fmtGen(G.modGeneration)}】玄鉴历${oldYear}年，${oldName}（${oldRealm}）终此一世。${candidate.kindLabel}「${G.name}」（${newAge}岁 · ${newRealm}）承接家族与宗脉衣钵，在这座已流转百年的天下继续问道！`,
      '世代更迭'
    );
    api.addEvent(
      G.age,
      'major',
      `你接过先祖「${oldName}」遗留的${G.resource}资粮、旧法与家业，成为${fmtGen(G.modGeneration)}掌家传人。天资「${G.aptName}」，现为${newRealm}${newPathObj ? `（${newPathObj.name}脉）` : ''}。前代所见宗门版图、洞天纪元与当世果位皆原样延续。`,
      '承继衣钵'
    );

    try {
      api.v87StampPathAnchor();
    } catch {
      // ignore
    }

    api.render();
    api.v45Save(true);
    api.setPaused(false);
    api.toast(`已传位予「${G.name}」，${fmtGen(G.modGeneration)}续演玄鉴历${oldYear}年！`);
    return true;
  }

  // 3. 在结算页 #result 注入「择嗣传位」面板
  function renderSuccessionPanel() {
    const G = api.G;
    const resultWrap = api.$('#result .result-wrap');
    if (!resultWrap || !G) return;

    let panel = resultWrap.querySelector('#modSuccessionPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'modSuccessionPanel';
      panel.className = 'mod-succession-panel';
      const actions = resultWrap.querySelector('.result-actions');
      if (actions) actions.before(panel);
      else resultWrap.appendChild(panel);
    }

    const candidates = collectSuccessionCandidates(G);
    const curYear = api.worldYear();
    const curGen = G.modGeneration || 1;
    const liveActors = (G.world?.cultivators || []).filter((c) => c.alive).length;

    panel.innerHTML = `
      <div class="mod-succession-head">
        <h4>血脉传位 · 续演同一百年世界</h4>
        <span class="mod-succession-meta">玄鉴历 ${curYear} 年 · ${fmtGen(curGen)} → ${fmtGen(curGen + 1)} · 当世在世名修 ${liveActors} 位</span>
      </div>
      <p class="mod-succession-note">
        不重置天下！择一在世后辈接过衣钵后，当前演进的宗门兴衰、果位占领、洞天纪元与家业资粮将全部延续至下一代。
      </p>
      ${
        candidates.length > 0
          ? `<div class="mod-heir-list">
              ${candidates
                .map(
                  (c, idx) => `
                <div class="mod-heir-card">
                  <div>
                    <div class="mod-heir-top">
                      <span class="mod-heir-name">${api.v45Esc(c.name)}</span>
                      <span class="mod-heir-kind ${c.isDisciple ? 'kind-disciple' : ''}">${api.v45Esc(c.kindLabel)}</span>
                    </div>
                    <div class="mod-heir-info">
                      ${api.v45Esc(c.sex)} · ${c.age} 岁 · <b>${api.v45Esc(c.realm)}</b><br/>
                      天资「${api.v45Esc(c.aptName)}」 · 道途：${api.v45Esc(c.pathName || '尚未定途')}
                    </div>
                  </div>
                  <button type="button" class="mod-heir-btn" data-heir-idx="${idx}">传位予此人 · 续演此界</button>
                </div>`
                )
                .join('')}
            </div>`
          : `<div class="mod-heir-empty">
              此世人物谱中尚无在世的直系血脉子嗣或亲传弟子，无法传位续演。<br/>
              （下世可在「人物谱 / 家族」中早结道侣延嗣，或筑基/紫府后广收亲传弟子留存香火。）
            </div>`
      }
    `;

    panel.querySelectorAll('[data-heir-idx]').forEach((btn) => {
      btn.onclick = () => {
        const c = candidates[Number(btn.dataset.heirIdx)];
        if (c) performSuccession(c);
      };
    });
  }

  // 4. 游戏内名牌增加「第 N 代 · 世系录」徽标与历代先祖弹窗
  function ensureAncestorModal() {
    let modal = api.$('#modal-mod-ancestors');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'modal-mod-ancestors';
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-card">
        <button class="close" data-close="">×</button>
        <h3>历代先祖世系录</h3>
        <div id="modAncestorBody" class="mod-ancestor-list"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('.close').onclick = () => modal.classList.remove('open');
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.remove('open');
    };
    return modal;
  }

  function openAncestorModal() {
    const G = api.G;
    if (!G) return;
    const modal = ensureAncestorModal();
    const body = modal.querySelector('#modAncestorBody');
    const archive = G.modDynastyArchive || [];
    const curGen = G.modGeneration || 1;
    body.innerHTML = `
      <div class="mod-ancestor-row" style="border-color: var(--jade);">
        <b>${fmtGen(curGen)}（当代）· ${api.v45Esc(G.name)}</b>
        <div class="mod-anc-sub">${api.v45Esc(G.realm)} · ${api.v45Esc(G.path?.name || G.system || '未定')} · 现年 ${G.age} 岁（玄鉴历 ${api.worldYear()} 年）</div>
      </div>
      ${
        archive.length
          ? archive
              .map(
                (a) => `
          <div class="mod-ancestor-row">
            <b>${fmtGen(a.generation)}先祖 · ${api.v45Esc(a.name)}</b>
            <div class="mod-anc-sub">止步 ${api.v45Esc(a.realm)} · ${api.v45Esc(a.path)} · 享年 ${a.age} 岁（卒于玄鉴历 ${a.deathYear} 年） · 传位于「${api.v45Esc(a.heirName)}」</div>
            <p>${api.v45Esc(a.epitaph)}</p>
          </div>`
              )
              .join('')
          : '<div class="mod-heir-empty">尚为初代开山之身，待身后择嗣传位，历代先祖碑铭将陆续录于此卷。</div>'
      }
    `;
    modal.classList.add('open');
  }

  function updateGenerationBadge() {
    const G = api.G;
    const badgeHost = api.$('#worldYearText');
    if (!G || !badgeHost) return;
    let btn = document.getElementById('modGenBadge');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'modGenBadge';
      btn.type = 'button';
      btn.className = 'mod-gen-badge';
      btn.onclick = openAncestorModal;
      badgeHost.after(btn);
    }
    const gen = G.modGeneration || 1;
    btn.textContent = `${fmtGen(gen)} · 世系录`;
  }

  // 挂载到原版结算、读档与渲染钩子
  api.wrap('finishGame', (base) => function (...args) {
    const r = base.apply(this, args);
    renderSuccessionPanel();
    return r;
  });

  api.wrap('v40RenderResultLegacy', (base) => function (...args) {
    const r = base.apply(this, args);
    renderSuccessionPanel();
    return r;
  });

  api.wrap('render', (base) => function (...args) {
    const r = base.apply(this, args);
    updateGenerationBadge();
    return r;
  });

  api.wrap('v45Restore', (base) => function (...args) {
    const r = base.apply(this, args);
    if (r && api.G) {
      updateGenerationBadge();
      if (!api.G.alive) renderSuccessionPanel();
    }
    return r;
  });

  // 兜底：若页面刷新时原版已在加载本 mod 前完成自动续档，立刻补绘徽标与传位面板
  if (api.G) {
    updateGenerationBadge();
    if (!api.G.alive) renderSuccessionPanel();
  }

  // 全局修复弹窗 Escape 关闭 & 关闭按钮委托（排除必须抉择的 #modal-choice）
  function safeCloseModal(modal) {
    if (!modal || modal.id === 'modal-choice') return;
    if (modal.id && modal.id.startsWith('modal-') && typeof api.closeModal === 'function') {
      api.closeModal(modal.id.slice(6));
    }
    modal.classList.remove('open');
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openModals = [...document.querySelectorAll('.modal.open')].filter((m) => m.id !== 'modal-choice');
    const topModal = openModals[openModals.length - 1];
    if (topModal) safeCloseModal(topModal);
  });

  document.addEventListener('click', (e) => {
    const closeBtn = e.target?.closest?.('.modal .close, .modal [data-close]');
    if (!closeBtn) return;
    const modal = closeBtn.closest('.modal');
    if (modal && modal.id !== 'modal-choice') {
      safeCloseModal(modal);
    }
  });

  window.__XJ_MOD_SUCCESSION = {
    version: '1.0',
    collectSuccessionCandidates,
    performSuccession,
    renderSuccessionPanel,
    openAncestorModal,
  };
})();
