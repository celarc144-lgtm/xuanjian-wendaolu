// 问道扩充 · 修持、供养与开坛决断。结算仍由原运行时执行。
(() => {
  'use strict';
  const api = window.__XJ_MOD_API, rules = api.practice;
  const clan = window.__XJ_MOD_ORIGINS, clock = window.__XJ_RUNTIME_API;
  const esc = api.v45Esc, pct = n => (100 * n).toFixed(1) + '%';
  const active = () => api.G?.alive && api.G.system === '紫府金丹';
  const purple = () => active() && api.G.realm === '紫府';
  const goldLord = () => api.G?.alive && ['金丹', '真君羽士'].includes(api.G.realm);
  const state = () => api.G.modPractice ||= {};
  const patron = () => ['真人后裔', '金丹后裔'].includes(api.G.origin?.name)
    ? '族人' : rules.inSect() ? '门人' : '';

  // 逐道合计，避免四门本道与一门闰法混用库存。
  function stocks() {
    const g = api.G, byPath = new Map();
    for (const d of g.divines) {
      const path = d.path || g.path?.name;
      if (!path || !Number.isFinite(d.v76NextUpkeep)) continue;
      if (!byPath.has(path)) byPath.set(path, {
        path, next: Infinity, due: 0, have: g.v76?.pathMaterials?.[path] ?? 0,
        wait: Math.max(0, (g.v76?.gatherYears?.[path] ?? -999) + 12 - g.age)
      });
      const row = byPath.get(path), left = Math.max(0, d.v76NextUpkeep - g.age);
      row.next = Math.min(row.next, left);
      if (left < 12) row.due++;
    }
    return [...byPath.values()].sort((a,b) => a.next - b.next);
  }
  const urgent = r => r.have <= 1 && r.next <= 10;
  function beforeUpkeep() {
    if (!purple() || !state().auto || !patron()) return;
    for (const row of stocks()) {
      if (api.G.resource < 20) break;
      if (!row.wait && (urgent(row) || row.due > row.have)) rules.gather(row.path, true);
    }
  }

  function foundation() {
    const g = api.G, missing = [], aim = g.v43?.aim;
    const wait = Math.max(g.lastBreak + 3, g.v45?.aimReady || 0) - g.age;
    if (g.techGrade < 4) missing.push('缺四品根本法');
    if (g.essence < rules.threshold('紫府')) missing.push('真元差' + Math.ceil(rules.threshold('紫府') - g.essence));
    if (!aim) missing.push('待定五法');
    else if (wait > 0) missing.push(wait + '年后叩关');
    return '叩紫府 · ' + (missing.join(' · ') || '将自动叩关') + ' · 成算' + pct(rules.chance('purple'));
  }

  function gold() {
    const g = api.G, missing = [], aim = g.v43?.aim;
    const full = g.divines.length === 5;
    const s = full ? rules.structure() : aim && {type: aim.type, resultPath: aim.path, manifest: aim.path};
    if (!full) missing.push('神通' + g.divines.length + '/5');
    if (g.techGrade < 5 || g.fiveTechniques < 5) missing.push('五品映射' + (g.fiveTechniques || 0) + '/5');
    const study = full && (!g.qiuJin || !g.sixGrade) && rules.research();
    const qiuYears = study && !study.reason && study.rate > 0 ? Math.max(1, Math.ceil((100 - study.progress) / study.rate)) : 0;
    const sixYears = study && !study.reason && study.sixRate > 0 ? Math.max(1, Math.ceil((100 - (g.qiuJin ? study.progress : 0)) / study.sixRate)) : 0;
    if (!g.qiuJin) missing.push('缺求金法' + (study && !study.reason ? `（推演${Math.floor(study.progress)}%，约${qiuYears}年成）` : ''));
    if (!g.sixGrade) missing.push('缺六品主法' + (study && !study.reason ? (g.qiuJin ? `（贯通${Math.floor(study.progress)}%，约${sixYears}年成）` : '（求金法成后自动贯通）') : ''));
    const gap = Math.ceil(rules.threshold('金丹') - g.essence);
    if (gap > 0) missing.push('真元差' + gap);
    if (g.lastBreak + 8 > g.age) missing.push('再候' + (g.lastBreak + 8 - g.age) + '年');
    let seat = '待定五法';
    if (!s || s.type === '无门') missing.push(full ? '五法不合位序' : seat);
    else {
      const check = rules.seat(s);
      seat = (s.resultPath || g.path.name) + s.type + (check.ok ? '有空席' : '无空席 · ' + (check.holder || '已有主'));
      if (!check.ok) missing.push(seat);
    }
    return { ready: !missing.length, seat, missing };
  }

  function risk() {
    const obstruction = rules.risk();
    return '自身成算' + pct(rules.chance('gold')) + '，失败则五法崩毁、反噬身亡。' +
      (obstruction ? '成算通过后仍有' + pct(obstruction) + '概率遭异道真君阻道，或重伤退生，或身陨。'
        : '眼下无可出手阻道的异道真君。');
  }

  let settleGold, settleDaoTai;
  function confirmGold() {
    if (!purple() || clock.pending || api.G.v59?.sectChoice || !gold().ready) return;
    const g = api.G;
    state().asking = true;
    rules.choose('求金决断', gold().seat + '。五法、六品、求金法与十二万真元俱足。' + risk(), [
      { title: '开坛求金', desc: '当下决生死，果位一经占据便不可再取。', fn() {
        if (api.G !== g || !purple()) return;
        state().asking = false;
        const now = gold();
        if (!now.ready) {
          api.addEvent(g.age, '', '收坛待时。' + now.missing.join('、'), '求金暂缓');
          return;
        }
        state().deferred = false;
        api.addEvent(g.age, 'major', now.seat + '，' + risk(), '开坛求金');
        settleGold();
      }},
      { title: '暂缓积蓄', desc: '岁序照行，不占空席。日后从纪事上方的「重议求金」重新开坛。', fn() {
        state().asking = false;
        state().deferred = true;
        api.addEvent(g.age, '', '暂收金机，仍须供养神通。席位随世局流转，可随时重议求金。', '求金暂缓');
      }}
    ]);
  }

  function daoReadyInfo() {
    if (!goldLord() || typeof rules.daoInfo !== 'function') return null;
    const d = rules.daoInfo();
    return { ...d, ready: !d.missing.length };
  }

  function confirmDaoTai() {
    const info = daoReadyInfo();
    if (!info || !info.ready || clock.pending || panel.open) return;
    const g = api.G;
    state().daoAsking = true;
    const merit = g.highRealm?.merit || 0;
    const summary = `高境积行已满650年，天地功绩 ${merit}/1800，当前执掌本道权柄 ${info.native} 道、外来权柄 ${info.foreign} 道。此番求道胎成算 ${pct(info.chance)}（上限28%），失败则金性崩毁、神魂俱灭；亦可暂缓积蓄，继续夺柄与洞天著法后再重议开坛。`;
    rules.choose('求道胎决断', summary, [
      { title: '开坛求道胎', desc: `以当前 ${pct(info.chance)} 成算直叩道胎，成败皆无退路。`, fn() {
        if (api.G !== g || !goldLord()) return;
        state().daoAsking = false;
        const now = daoReadyInfo();
        if (!now?.ready) {
          api.addEvent(g.age, '', '道胎法坛暂缓：' + (now?.missing?.join('、') || '条件未备'), '道胎暂缓');
          return;
        }
        state().daoDeferred = false;
        settleDaoTai();
      }},
      { title: '暂缓积蓄', desc: '暂不叩关，继续夺取权柄、洞天著法提升道慧命数；随时可在「重议求道胎」重新开坛。', fn() {
        state().daoAsking = false;
        state().daoDeferred = true;
        api.addEvent(g.age, '', '你暂缓叩问道胎，收束金性继续积蓄权柄与道慧。日后可从纪事上方「重议求道胎」随时重开法坛。', '道胎暂缓');
      }}
    ]);
  }

  // 年度结算末尾再询问，避免同年神通失养或其他决策覆盖弹窗。
  api.wrap('attemptGold', base => {
    settleGold = base;
    return function (...args) {
      if (!purple()) return base.apply(this, args);
      if (state().deferred) return;
      // 原来的法序不合或席位已满会收坛八年，仍交给原判定处理。
      if (!gold().ready) {
        const s = rules.structure();
        if (s.type === '无门' || !rules.seat(s).ok) return base.apply(this, args);
        return;
      }
      state().asking = true;
    };
  });
  api.wrap('v38TryDaoTai', base => {
    settleDaoTai = base;
    return function (...args) {
      if (!goldLord()) return base.apply(this, args);
      const info = daoReadyInfo();
      if (!info || !info.ready) return false;
      if (state().daoDeferred) return false;
      state().daoAsking = true;
      return false;
    };
  });
  api.wrap('currentGateText', base => function (...args) {
    if (active() && api.G.realm === '筑基') return foundation();
    if (purple() && api.G.divines.length === 5) {
      const plan = gold();
      return '求金 · ' + (plan.ready ? (state().deferred ? '暂缓中，可重议' : '待开坛决断') : plan.missing.join(' · '));
    }
    if (goldLord()) {
      const d = daoReadyInfo();
      if (d?.ready) return '求道胎 · ' + (state().daoDeferred ? '暂缓积蓄中（可重议开坛）' : '条件俱足 · 待开坛决断') + ' · 成算' + pct(d.chance);
    }
    return base.apply(this, args);
  });

  api.wrap('finishGame', base => function (...args) {
    const g = api.G, reason = g?.endReason || '';
    let report = '';
    if (g?.system === '紫府金丹' && !args[0]) {
      if (reason.includes('叩紫府失败')) {
        report = '叩紫府未成 · 四品法与真元俱足，开府成算' + pct(rules.chance('purple')) + '。仙基未能承住法意，叩关时崩解。';
      } else if (reason.includes('求金失败')) {
        report = '金性反噬 · 五法与空席均已核实，自身成算' + pct(rules.chance('gold')) + '。凝丹未成，尚未进入异道阻道判定。';
      } else if (reason.includes('求金') && reason.includes('阻道')) {
        report = '上修阻道 · 自身凝丹已过，异道真君出手截断金机，未能护住玄府。' + reason;
      } else if (reason.includes('求道胎失败')) {
        const d = typeof rules.daoInfo === 'function' ? rules.daoInfo() : null;
        report = '成胎未竟 · 高境岁月与天地功绩俱足' + (d ? `（执掌本道权柄${d.native}道、外来${d.foreign}道，成算${pct(d.chance)}）` : '') + '，金性在成胎关头崩毁，神魂俱灭。';
      }
    }
    const result = base.apply(this, args);
    if (report) api.$('#epitaph').textContent = report;
    return result;
  });

  const bar = document.createElement('div');
  bar.id = 'modPracticeBar';
  bar.innerHTML = '<button id="modPrepare" type="button"></button>';
  api.$('#game .timeline-top').prepend(bar);
  const alert = document.createElement('button');
  alert.id = 'modSupplyAlert';
  alert.setAttribute('aria-live', 'polite');
  api.$('#game .timeline-top').prepend(alert);
  const panel = document.createElement('dialog');
  panel.id = 'modPracticePanel';
  document.body.append(panel);
  const prepare = api.$('#modPrepare');
  let resume = false;
  function refresh() {
    const on = (active() && ['筑基','紫府'].includes(api.G.realm)) || goldLord();
    bar.hidden = !on;
    if (!on) { alert.hidden = true; return; }
    const g = api.G;
    const danger = purple() ? stocks().filter(urgent) : [];
    alert.hidden = !danger.length;
    if (danger.length) {
      alert.textContent = '灵髓告急 · ' + danger.map(r => r.path + '余' + r.have + '份／' + r.next + '年').join('、') + ' › 搜灵';
    }
    let label = '';
    if (goldLord()) {
      const d = daoReadyInfo();
      label = state().daoDeferred && d?.ready
        ? `重议求道胎 · 成算${pct(d.chance)}`
        : d?.ready
          ? `求道胎决断 · 成算${pct(d.chance)}`
          : `求道胎筹备 · 功绩${g.highRealm?.merit || 0}/1800`;
    } else if (!purple()) {
      label = '叩紫府准备 · 失败身陨';
    } else {
      label = (state().deferred ? '重议求金' : g.divines.length === 3 ? '参紫准备（三通→四通）' : '求金准备') +
        ' · ' + (state().auto ? '代采' + (g.resource < 20 || !patron() ? '暂停' : '中') : '搜灵') +
        (g.origin?.name === '金丹后裔' ? ' · 族藏' : '');
    }
    if (prepare.textContent !== label) prepare.textContent = label;
  }

  function supplyHtml() {
    const g = api.G, who = patron(), auto = state().auto;
    const rows = stocks().map(r => `<div class="mp-row">
      <span class="${urgent(r) ? 'mp-red' : ''}">${esc(r.path)}灵髓 · 余${r.have}份 · ${r.next}年后消耗</span>
      <button data-gather="${esc(r.path)}" ${r.wait || g.resource < 16 ? 'disabled' : ''}>
        ${r.wait ? '再候' + r.wait + '年' : g.resource < 16 ? '缺资粮' : '搜灵 · 16资粮'}</button></div>`).join('');
    return `<section><h3>神通供养</h3>${rows}
      <p>灵髓耗尽，到期神通即散。每次得2份，有灵脉得3份。每道手采与代采共用12年冷却。</p>
      <button id="modDelegate" aria-pressed="${!!auto}" ${!auto && (!who || g.resource < 20) ? 'disabled' : ''}>
      ${auto ? '停止代采' : '遣' + (who || '门人或族人') + '代为搜灵'} · 每次20资粮</button>
      <p>${!who ? '须入宗门，或有真人、金丹血脉。' : g.resource < 20 ? '资粮不足，补足20方能代采。' : '告急或十二年内供养不足时自动搜灵。'}</p></section>`;
  }

  function vaultHtml() {
    if (api.G.origin?.name !== '金丹后裔') return '';
    const v = clan.vault(), funds = api.G.resource;
    if (v.locked) return '<section><h3>真君法藏</h3>' + esc(v.locked) + '</section>';
    return `<section><h3>${esc(api.G.path.name)}族藏 · 已记${v.merit}功</h3>
      ${v.offers.map(o => `<div class="mp-row"><span>${o.kind === 'five' ? '五品映射 · ' : ''}${esc(o.name)}</span>
      <button data-book="${esc(o.name)}" data-kind="${o.kind}" data-pay="merit" ${v.merit < o.merit ? 'disabled' : ''}>${o.merit}功</button>
      <button data-book="${esc(o.name)}" data-kind="${o.kind}" data-pay="resource" ${funds < o.cost ? 'disabled' : ''}>${o.cost}资粮</button></div>`).join('') || '<p>当前可用法卷已齐，仍须自行修持。</p>'}
      <p>只授下一门可修的本道映射，仍须满足真元与沉淀年限。求金法不授六品，不留果位。</p>
      ${v.due != null ? '奉命巡脉，尚余' + (v.due - api.G.age) + '年复命' :
        v.offers.length ? '<button id="modCommission" ' + (funds < 40 ? 'disabled' : '') + '>领老祖差事 · 耗40资粮巡脉18年，记1功</button>' : ''}</section>`;
  }

  function lawGuideHtml() {
    const g = api.G;
    if (!purple() || (g.qiuJin && g.sixGrade)) return '';
    const study = rules.research();
    const sources = typeof rules.lawSources === 'function' ? rules.lawSources() : null;
    const pathName = g.path?.name || '本道';
    let autoText = '';
    if (study && !study.reason) {
      if (!g.qiuJin) {
        const y1 = Math.max(1, Math.ceil((100 - study.progress) / study.rate));
        const y2 = Math.max(1, Math.ceil(100 / study.sixRate));
        autoText = `自动推演：当前「求金法推演」${study.progress.toFixed(1)}%（每年 +${study.rate.toFixed(2)}%，约 ${y1} 年成）；满 100% 后自动开启「六品贯通」（每年 +${study.sixRate.toFixed(2)}%，约 ${y2} 年得六品主法），贯通期间亦有坊市/洞天/游历提前得六品机缘。`;
      } else {
        const y2 = Math.max(1, Math.ceil((100 - study.progress) / study.sixRate));
        autoText = `自动贯通：当前「六品贯通」${study.progress.toFixed(1)}%（每年 +${study.sixRate.toFixed(2)}%，约 ${y2} 年成）；期间每年亦有概率于坊市（120资粮）/洞天/遗府/师门提前得六品主法。`;
      }
    } else {
      autoText = `自动推演：凑齐五神通与五部五品映射法后自动启动——先推求金法至 100%，成后自动以 1.4 倍速贯通六品主法。`;
    }
    let sectText = '';
    if (sources?.sects?.length) {
      const top = sources.sects.slice(0, 6).map(s => {
        const tags = s.six ? '六品220贡献·直赠求金法' : '求金法120贡献';
        return `${esc(s.name)}${s.isCurrent ? '（本宗）' : ''}〔${tags}〕`;
      }).join('、');
      sectText = `宗门藏经阁直换：${top}${sources.sects.length > 6 ? ` 等共 ${sources.sects.length} 家` : ''}。可在「宗门 · 经营」择宗换法，已得法卷转宗不失。`;
    } else {
      sectText = `宗门藏经阁：当世诸宗暂未收录「${esc(pathName)}」高境法藏，可安心挂机待自动推演贯通；成法后会自动回存族藏与宗门法库，惠及后代。`;
    }
    const famText = (sources?.familySix || sources?.familyGold)
      ? `<p>家族法藏：本族已留存「${esc(pathName)}」${sources.familySix ? '求金法与六品主法' : '求金法'}，五神通与五品映射齐备后将自动承继。</p>`
      : '';
    return `<div class="mp-guide"><p class="mp-guide-title">求金法与六品主法途径</p><p>${autoText}</p><p>${sectText}</p>${famText}</div>`;
  }

  function planHtml() {
    if (goldLord()) {
      const d = daoReadyInfo();
      const merit = api.G.highRealm?.merit || 0;
      const years = Math.max(0, api.G.age - (api.G.highRealm?.startedAge ?? api.G.age));
      return `<section><h3>求道胎筹备 · 成算 ${d ? pct(d.chance) : '—'}</h3>
        <p>高境积行：${years} / 650 年 · 天地功绩：${merit} / 1800 · 权柄：本道 ${d?.native || 0} 道 / 外来 ${d?.foreign || 0} 道。</p>
        <p>${d?.missing?.length ? '尚缺：' + esc(d.missing.join(' · ')) : '叩关条件已俱足。可随时开坛，亦可暂缓继续夺柄与洞天著法提升成算。'}。</p>
        <p>提示：求道胎成算上限 28%，失败将金性崩毁、神魂俱灭；未点「开坛求道胎」前不会强行自动叩关。</p>
        ${d?.ready ? '<button id="modReopenDao">重议求道胎</button>' : ''}</section>`;
    }
    if (!purple()) return '<section><h3>' + foundation() + '</h3>四品根本法、两万四千真元齐备后定五法，三年后自动叩关。失败则仙基崩解，身死道消。</section>';
    const plan = gold(), div = rules.divine();
    return `<section>${div ? `<h3>${div.n === 4 ? '参紫 · 三通至四通' : '第' + div.n + '神通'}</h3>
        <p>${esc(div.reason || '法与真元已足')} · 参悟${Math.floor(div.progress)}% · 尚须沉淀${div.remaining}年。此关只待参悟，不掷生死。</p>` : ''}
      <h3>求金 · ${esc(plan.seat)}</h3><p>${esc(plan.missing.filter(x => x !== plan.seat).join(' · ') || (plan.ready ? '开坛条件俱备' : '须另候空席'))}。</p>
      ${lawGuideHtml()}
      <p>${risk()}</p>${plan.ready ? '<button id="modReopen">重议求金</button>' : ''}</section>`;
  }

  function draw() {
    panel.innerHTML = `<header><b>修行筹备 · 资粮 ${Math.floor(api.G.resource)}</b><button id="modDone">返回</button></header>
      ${purple() ? supplyHtml() : ''}${planHtml()}${purple() ? vaultHtml() : ''}`;
  }
  function open() {
    if ((!active() && !goldLord()) || clock.pending || panel.open) return;
    resume = !clock.paused;
    api.setPaused(true);
    draw();
    panel.showModal();
    panel.scrollTop = 0;
  }
  function close() {
    panel.close();
    if (resume && !clock.pending && api.G?.alive) api.setPaused(false);
  }
  alert.onclick = prepare.onclick = open;
  panel.oncancel = e => { e.preventDefault(); close(); };
  panel.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || !panel.open) return;
    if (b.id === 'modDone') return close();
    if (b.id === 'modReopenDao') {
      close();
      confirmDaoTai();
      return;
    }
    if (!purple()) return;
    const { gather, book, kind, pay } = b.dataset;
    if (b.id === 'modReopen') {
      close();
      confirmGold();
      return;
    }
    if (gather && stocks().some(r => r.path === gather)) rules.gather(gather);
    if (b.id === 'modDelegate' && (state().auto || (patron() && api.G.resource >= 20))) {
      state().auto = !state().auto;
      beforeUpkeep();
    }
    if (b.id === 'modCommission') clan.commission();
    if (book) clan.redeem(kind, book, pay);
    api.render();
    api.v45Save(true);
    draw();
  };

  api.wrap('render', base => function (...args) {
    const result = base.apply(this, args);
    refresh();
    return result;
  });
  for (const hook of ['tick', 'v45Restore']) api.wrap(hook, base => function (...args) {
    const age = api.G?.age, result = base.apply(this, args);
    if (age !== api.G?.age || hook === 'v45Restore') refresh();
    if (purple() && state().asking && !clock.pending && !panel.open) confirmGold();
    if (goldLord() && state().daoAsking && !clock.pending && !panel.open) confirmDaoTai();
    return result;
  });
  window.__XJ_MOD_PRACTICE = { beforeUpkeep };
  // runtime 的自动读档微任务可能早于独立插件加载。
  refresh();
  if (purple() && state().asking && !clock.pending) confirmGold();
  if (goldLord() && state().daoAsking && !clock.pending) confirmDaoTai();
})();
