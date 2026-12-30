/* UNDERZ — simulador de campanhas (Node, sem navegador).
 * Carrega os mesmos arquivos do jogo e joga campanhas inteiras com
 * "bots" de estratégias diferentes, para testar economia, ritmo,
 * caminhos alternativos, exploits e estabilidade em vários anos.
 *
 * Uso:  node tools/sim.js [anos=3] [campanhas por estratégia=3] [estratégia]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1])
  .filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));

function boot() {
  const ctx = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  ctx.UZ.Save = { auto() {}, now() {} };
  return ctx.UZ;
}

// ---------------- estratégias ----------------
const STRATS = {
  // foco total na música independente
  musico(UZ, S, log) { return generic(UZ, S, { work: false, battles: true, release: 'often', biz: false, social: 0.6 }); },
  // trabalha CLT e faz música no tempo livre
  clt(UZ, S) { return generic(UZ, S, { work: true, battles: true, release: 'slow', biz: false, social: 0.5 }); },
  // vive de batalha e respeito
  batalha(UZ, S) { return generic(UZ, S, { work: false, battles: 'max', release: 'slow', biz: false, social: 0.4 }); },
  // comercial: assina com gravadora, aceita publicidade
  comercial(UZ, S) { return generic(UZ, S, { work: false, battles: false, release: 'often', biz: true, label: true, ads: true, social: 0.8 }); },
  // preguiçoso: quase não faz nada (teste de recuperação e de piso econômico)
  parado(UZ, S) { return generic(UZ, S, { idle: true }); },
  // explorador: tenta abusar de posts, corre, bicos
  exploit(UZ, S) { return generic(UZ, S, { exploit: true, work: false, battles: true, release: 'often', social: 1 }); },
};

function generic(UZ, S, o) {
  const U = UZ.U, p = S.player, day = S.time.day;
  const W = UZ.World, M = UZ.Music, C = UZ.Career, E = UZ.Econ;
  // 1) decisões pendentes: escolhe uma opção disponível aleatória
  while (S.pending.length) {
    const inst = S.pending[0];
    const ch = UZ.Events.choicesOf(inst).filter((c) => c.ok);
    const pick = ch.length ? U.pick(ch).i : 0;
    const out = UZ.Events.choose(inst.iid, pick);
    if (!out) { S.pending.shift(); continue; }
    if (out.minigame) { const e = UZ.Game.eventMinigame(out.minigame); if (e) UZ.Game.complete(e.id, null); }
  }
  // 2) ofertas
  C.offers().forEach((of) => {
    if (o.idle) return;
    if (of.kind === 'show') C.acceptShow(of.id);
    if (of.kind === 'feat_req' && U.chance(0.7)) C.acceptFeatReq(of.id);
    if (of.kind === 'ad' && (o.ads || U.chance(0.3))) C.acceptAd(of.id);
    if (of.kind === 'label') { if (o.label || U.chance(0.25)) C.signLabel(of.id); else C.decline(of.id); }
  });
  // 3) compromissos de hoje
  UZ.Time.today().filter((e) => !e.auto).forEach((e) => {
    if (o.idle && e.kind !== 'premiacao') return;
    const r = UZ.Game.quick(e.id);
    if (!r.ok && UZ.Time.skipWork().ok) UZ.Game.quick(e.id);
  });
  if (o.idle) { if (U.chance(0.3)) W.rest(false); return; }
  // 4) trabalho
  if (o.work && !p.job && day % 7 === 1) {
    const jobs = UZ.DATA.jobs.filter((j) => E.jobReqOk(j).ok !== false);
    if (jobs.length) E.applyJob(U.pick(jobs).id);
  }
  // 5) projeto musical
  let pj = Object.values(S.projects).find((x) => x.status === 'producao');
  const sinceRel = day - (p.last.release == null ? -999 : p.last.release);
  if (!pj && !Object.values(S.projects).some((x) => x.status === 'agendado') && sinceRel > (o.release === 'often' ? 25 : 60)) {
    const rel = (S.stats.lancamentos || 0);
    const type = rel >= 6 && p.money > 15000 ? 'album' : rel >= 2 && p.money > 3000 ? 'ep' : 'single';
    const themes = Object.keys(UZ.DATA.themes).filter((t) => t !== 'diss');
    pj = M.createProject(type, M.projectTitle(), U.pick(themes), p.style, type === 'single' ? 1 : type === 'ep' ? 4 : 9);
  }
  if (pj) {
    for (const t of pj.tracks) {
      const st = M.trackStage(t);
      if (st === 'letra' && p.energy >= 1) M.writeLyrics(pj.id, t.id);
      else if (st === 'beat') {
        const pros = UZ.Chars.pros('beatmaker').filter((c) => M.proAvailable(c).ok && M.proPrice(c) < p.money * 0.15);
        const fr = Object.values(S.chars).find((c) => c.pro && c.pro.friend);
        if (pros.length && p.money > 2500) M.beatOrder(pj.id, t.id, U.pick(pros).id);
        else if (fr && !(t.beat)) M.beatOrder(pj.id, t.id, fr.id);
        else if (p.money > 200) M.beatInternet(pj.id, t.id);
      }
    }
    const rec = M.recordableTracks(pj).filter((t) => !t.booked);
    if (rec.length) {
      const st = M.studios().filter((s) => s.price * rec.length < p.money * 0.4 || s.id === 'home');
      const s = st.sort((a, b) => b.q - a.q)[0];
      if (s && s.id === 'home') M.recordHome(pj.id, rec.slice(0, 3).map((t) => t.id));
      else if (s) { const d = C.freeDay(day, 1, 6); if (d != null) M.scheduleRecording(pj.id, rec.slice(0, 3).map((t) => t.id), s.id, d); }
    }
    pj.tracks.forEach((t) => { if (M.trackStage(t) === 'mix') { if (p.money > 3000) { const eng = UZ.Chars.pros('engenheiro').filter((c) => M.proAvailable(c).ok); if (eng.length) M.mixOrder(pj.id, t.id, U.pick(eng).id); else M.mixSelf(pj.id, t.id); } else M.mixSelf(pj.id, t.id); } });
    if (M.projectReady(pj)) {
      if (!pj.cover) M.coverSelf(pj.id);
      if (p.money > 8000 && !pj.clip) { const vm2 = UZ.Chars.pros('videomaker').filter((c) => M.proAvailable(c).ok); if (vm2.length) M.clipOrder(pj.id, U.pick(vm2).id); }
      if (!pj.clip || pj.clip.status === 'pronto') {
        M.setPromo(pj.id, Math.max(0, Math.min(p.money * 0.15, 5000)));
        M.scheduleRelease(pj.id, day + 5);
      }
    }
  }
  // 6) atividades do dia com a energia restante
  let guard = 0;
  while (p.energy > 0 && guard++ < 8) {
    const evs = W.eventsOn(day);
    const bat = UZ.World.upcomingEvents(10).find((e) => e.kind === 'batalha' && C.canEnterBattle(e).ok && !S.cal.some((c) => c.ref === e.id));
    if (o.battles && bat && (o.battles === 'max' || U.chance(0.25))) C.enterBattle(bat.id);
    const om = evs.find((e) => e.kind === 'openmic');
    if (om && U.chance(0.5) && W.doOpenMic(om.id, null).ok) continue;
    if (p.attrs.well < 35 && W.rest(false).ok) continue;
    if (o.exploit && UZ.Media.playerPost(U.pick(['dia', 'polemica', 'fas'])).ok && (S.daily.posts || 0) < 6) continue;
    if (o.exploit && U.chance(0.3)) { const r = W.corre(); if (r.ok) continue; }
    const r = U.r();
    if (r < 0.25) { const g = W.gigsToday().find((x) => !x.done); if (g && W.doGig(g.id).ok) continue; }
    if (r < 0.45 && W.study(p.money > 600 ? 'st_oficina' : 'st_livre').ok) continue;
    if (r < 0.6 && W.practice().ok) continue;
    if (r < 0.75) { const f = UZ.Rel.contacts().filter((x) => x.lv >= 2).sort((a, b) => a.r.last - b.r.last)[0]; if (f && UZ.Time.spend(1)) { UZ.Rel.visit(f.id); continue; } }
    if (r < 0.85) { const e = evs.find((e) => ['festa', 'show', 'encontro'].includes(e.kind) && !e.own); if (e && W.attend(e.id).ok) continue; }
    if (W.rest(false).ok) continue;
    break;
  }
  // 7) social
  if (U.chance(o.social || 0.4)) UZ.Media.playerPost(U.pick(['dia', 'divulgacao', 'bastidores', 'fas', 'opiniao']));
  UZ.Rel.contacts().filter((x) => x.lv >= 3).slice(0, 2).forEach((x) => UZ.Rel.message(x.id, 'papo'));
  // romance: flerta com quem pode virar algo, sai e pede em namoro quando dá
  if (o.romance !== false) {
    const cand = UZ.Rel.contacts().filter((x) => UZ.Rel.isRomantic(x.id) && x.lv >= 1 && !x.r.ex).sort((a, b) => b.lv - a.lv)[0];
    if (cand && !UZ.Rel.talkedToday(cand.id) && U.chance(0.5)) UZ.Rel.message(cand.id, 'flerte');
    if (cand && cand.lv >= 2 && !UZ.Rel.seenToday(cand.id) && p.money > 800 && U.chance(0.12) && !UZ.Encontro.motivo(cand.id)) UZ.Encontro.auto(cand.id);
    if (cand && UZ.Rel.canAskOut(cand.id) && U.chance(0.3)) UZ.Rel.askOut(cand.id);
  }
  // convites: responde metade, conversa com quem mandou mensagem
  UZ.Rel.contacts().forEach((x) => { if (UZ.Rel.pendingInvite(x.id) && U.chance(0.5)) UZ.Rel.answerInvite(x.id, U.chance(0.6)); else if (UZ.Media.pendingFrom(x.id) && U.chance(0.5)) UZ.Rel.message(x.id, 'responder'); });
  // 8) compras e negócios
  if (p.money > 4000 && U.chance(0.05)) { const c = UZ.Visual.vitrine(UZ.Visual.normal(p.look)).filter((c) => c.price < p.money * 0.05); if (c.length) E.buyClothes(U.pick(c).id); }
  if (p.homeId === 'h_familia' && p.money > 6000 && U.chance(0.05)) { const h = UZ.DATA.homes.filter((h) => h.kind === 'aluguel' && h.rent * 6 < p.money); if (h.length) E.rentHome(h[0].id); }
  if (o.biz && !p.brand && UZ.Attr.meets(UZ.CFG.BIZ.brand.req).ok && p.money > UZ.CFG.BIZ.brand.cost * 1.5) E.createBrand('Marca ' + p.artName, 'rua');
  if (!p.mobId && p.attrs.resp > 25 && U.chance(0.02)) { const m = UZ.Mob.all().find((m) => UZ.Attr.meets(m.req).ok && m.owner !== 'player'); if (m) UZ.Mob.requestJoin(m.id); }
}

// ---------------- execução ----------------
function run(strat, years, seed) {
  const UZ = boot();
  const t0 = Date.now();
  UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'MC Teste', g: 'm', origin: ['batalha', 'internet', 'estudio', 'trampo'][seed % 4], style: 'boombap', zone: 'leste', seed: 1000 + seed });
  const S = UZ.S();
  const snaps = [];
  const errs = [];
  const origErr = console.error;
  console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 300)); };
  const days = Math.round(years * 365);
  const deltas = {};
  UZ.bus.on('delta', (x) => { const k = x.k + ':' + x.src; deltas[k] = (deltas[k] || 0) + x.d; });
  let minMoney = Infinity, maxMoney = -Infinity, belowCredit = 0;
  for (let d = 0; d < days; d++) {
    try { STRATS[strat](UZ, S); } catch (e) { errs.push('STRAT ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    try {
      while (S.pending.length) { const inst = S.pending[0]; const ch = UZ.Events.choicesOf(inst).filter((c) => c.ok); const out = UZ.Events.choose(inst.iid, ch.length ? ch[0].i : 0); if (!out) S.pending.shift(); else if (out.minigame) { const e = UZ.Game.eventMinigame(out.minigame); if (e) UZ.Game.complete(e.id, null); } }
      const r = UZ.Game.advance('day', { force: true });
      if (!r.ok) errs.push('advance blocked ' + r.blocked);
    } catch (e) { errs.push('ADV ' + e.stack.split('\n').slice(0, 4).join(' | ')); break; }
    const p = S.player;
    minMoney = Math.min(minMoney, p.money); maxMoney = Math.max(maxMoney, p.money);
    if (p.money < UZ.CFG.ECON.creditLimit) belowCredit++;
    for (const k of ['pop', 'resp', 'skill', 'life', 'well', 'inf']) if (!Number.isFinite(p.attrs[k])) errs.push('NaN attr ' + k + ' day ' + S.time.day);
    if (!Number.isFinite(p.money) || !Number.isFinite(p.fans)) { errs.push('NaN money/fans day ' + S.time.day); break; }
    if (S.time.day % 90 === 0) snaps.push({ d: S.time.day, $: Math.round(p.money), fans: Math.round(p.fans), pop: Math.round(p.attrs.pop), resp: Math.round(p.attrs.resp), sk: Math.round(p.attrs.skill), ls: Math.round(p.attrs.life), well: Math.round(p.attrs.well), inf: Math.round(p.attrs.inf), rel: S.stats.lancamentos || 0 });
  }
  console.error = origErr;
  // persistência: ida e volta pelo JSON preserva tudo
  UZ.syncRng();
  const json = JSON.stringify(S);
  const back = JSON.parse(json);
  const same = JSON.stringify(back) === json;
  const evCount = {};
  Object.entries(S.eventLog).forEach(([k, v]) => { evCount[k] = v.n; });
  const topEv = Object.entries(evCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const inc = {};
  Object.values(S.ledgerMonthly).forEach((m) => { Object.entries(m.in).forEach(([k, v]) => { inc['+' + k] = (inc['+' + k] || 0) + v; }); Object.entries(m.out).forEach(([k, v]) => { inc['-' + k] = (inc['-' + k] || 0) + v; }); });
  return {
    strat, seed, ms: Date.now() - t0, errs: [...new Set(errs)].slice(0, 12), errN: errs.length, snaps, minMoney: Math.round(minMoney), maxMoney: Math.round(maxMoney), belowCredit,
    stats: S.stats, saveKB: Math.round(json.length / 1024), roundtrip: same, topEv, evKinds: Object.keys(evCount).length,
    income: Object.fromEntries(Object.entries(inc).map(([k, v]) => [k, Math.round(v)]).sort((a, b) => b[1] - a[1])),
    npcTop: UZ.Chars.activeArtists().sort((a, b) => b.art.fans - a.art.fans).slice(0, 3).map((c) => c.nome + ' ' + Math.round(c.art.fans)),
    artists: UZ.Chars.activeArtists().length, songs: Object.keys(S.songs).length, chart: S.charts.week.slice(0, 3).map((e) => S.songs[e.sid] && S.songs[e.sid].t),
    deltas: Object.entries(deltas).filter(([k]) => new RegExp(process.env.DK || '^(skill|resp|fans|buzz)').test(k)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 22).map(([k, v]) => k + ' ' + v.toFixed(1)),
    wellBase: UZ.Attr.wellBaseline(),
    goals: Object.keys(S.flags.goals || {}).length, labelDeal: !!S.player.labelDeal, mob: !!S.player.mobId, home: S.player.homeId,
  };
}

const years = +process.argv[2] || 3, n = +process.argv[3] || 2, only = process.argv[4];
const out = [];
for (const s of Object.keys(STRATS)) {
  if (only && s !== only) continue;
  for (let i = 0; i < n; i++) {
    const r = run(s, years, i);
    out.push(r);
    console.log(`\n=== ${s} #${i}  (${r.ms} ms, save ${r.saveKB} KB, roundtrip ${r.roundtrip}) erros:${r.errN}`);
    r.errs.forEach((e) => console.log('  ERR', e));
    console.table(r.snaps.filter((x, k) => k % 2 === 1 || k === r.snaps.length - 1));
    console.log('  $min', r.minMoney, '$max', r.maxMoney, 'dias abaixo do limite', r.belowCredit, '| metas', r.goals, '| contrato', r.labelDeal, '| mob', r.mob, '| casa', r.home);
    console.log('  stats', JSON.stringify(r.stats));
    console.log('  renda/gasto', JSON.stringify(r.income));
    console.log('  eventos distintos', r.evKinds, 'mais frequentes', JSON.stringify(r.topEv));
    console.log('  well base', JSON.stringify(r.wellBase));
    console.log('  deltas', r.deltas.join(' | '));
    console.log('  artistas', r.artists, 'músicas', r.songs, 'top NPC', r.npcTop.join(' | '), 'parada', r.chart.join(' / '));
  }
}
