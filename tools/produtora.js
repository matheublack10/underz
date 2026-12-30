/* UNDERZ — simulador da produtora (Node): cria uma campanha, abre a empresa e joga anos com um dono-robô.
 * Uso: node tools/produtora.js [anos=3] [partidas=3] [estilo: equilibrado|audiovisual|elenco|passivo|sozinho]
 * elenco = só contrata artista e empresário, sem loja; sozinho = nenhum funcionário
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
let erros = 0;
function boot() {
  const con = Object.assign({}, console, { error: (...a) => { erros++; if (erros < 15) console.log('  ERRO', a[0], a[1] || '', a[2] && a[2].stack ? a[2].stack.split('\n').slice(0, 3).join(' | ') : a[2] || ''); } });
  const ctx = { console: con, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise }; ctx.globalThis = ctx; vm.createContext(ctx);
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })); ctx.UZ.Save = Object.assign(ctx.UZ.Save || {}, { auto() {}, now() {} }); return ctx.UZ;
}
const [anos, n, so] = [+(process.argv[2] || 3), +(process.argv[3] || 3), process.argv[4]];

function dono(UZ, est) {
  const P = UZ.Prod, U = UZ.U, S = UZ.S(), o = P.minha(); if (!o) return; const pd = o.pd, d = S.time.day, folgaCx = () => pd.caixa - P.custos().total * 1.2, conta = (r) => { if (r && r.ok) S._u[r._] = 1; return r; };
  S.player.energy = Math.max(S.player.energy, 2);
  if (est === 'passivo') return;
  // elenco
  const alvo = est === 'audiovisual' ? 2 : 20;
  if (o.roster.length < Math.min(alvo, P.limArt()) && d % 3 === 0) { const l = P.prospectos().filter((x) => !P.travaContrato(x.c)).slice(0, 8); for (const x of l) { const t = P.proposta(x.c); if (t.adv > folgaCx() * 0.35) continue; let r = P.negocia(x.c.id, t, { semEnergia: true }); if (r.st === 'contra' && r.contra.adv < folgaCx() * 0.4) r = P.negocia(x.c.id, r.contra, { semEnergia: true }); if (r.st === 'aceita') break; } }
  o.roster.forEach((id) => { const c = S.chars[id], k = pd.contratos[id]; if (!k) return; if (k.fim - d < 24 && d - (k.negDia || 0) > 5) { const t = P.proposta(c); t.adv = Math.round(t.adv * 0.6); if (t.adv < pd.caixa * 0.6) { let r = P.negocia(id, t, { semEnergia: true }); if (r.st === 'contra' && r.contra.adv < pd.caixa * 0.6) P.negocia(id, r.contra, { semEnergia: true }); } } if (k.cans > 72 && !(k.folga > d)) P.folga(id); if (k.mes < k.inv && folgaCx() > 2500 && d % 5 === 0) { if (!P.treina(id).ok) P.divulga(id, Math.min(folgaCx() * 0.15, Math.max(400, k.inv - k.mes))); } });
  // equipe
  const ordem = est === 'audiovisual' ? ['video', 'engenheiro', 'marketing', 'empresario'] : est === 'elenco' ? ['empresario'] : ['produtor', 'empresario', 'engenheiro', 'marketing', 'video', 'imprensa', 'olheiro', 'executivo'];
  if (est !== 'sozinho' && d % 10 === 0 && pd.func.length < P.limFunc()) { const f = ordem.find((r) => !P.func(r).length) || (P.cobre('empresario') < o.roster.length ? 'empresario' : null), v = f && P.vagas().filter((x) => x.role === f).sort((a, b) => b.skill - a.skill)[0]; const r = P.resumo(); if (v && pd.caixa > v.sal * 5 && (r.lucro > v.sal * 0.6 || pd.caixa > v.sal * 14)) P.contrataFunc(v.id); }
  // loja
  if (est !== 'elenco' && d % 7 === 0) { const D = UZ.DATA.prod, cx = folgaCx(); const e = D.equip.filter((x) => !pd.equip.includes(x.id) && x.nv <= pd.nivel && x.preco < cx * 0.35 && x.q > P.cat(x.cat)).sort((a, b) => (est === 'audiovisual' ? (b.cat === 'av') - (a.cat === 'av') : 0) || a.preco - b.preco)[0]; if (e) P.compraEquip(e.id); const es = D.estr.filter((x) => pd.estr.filter((y) => y.id === x.id).length < x.max && P.nivelEstr(x.id) <= pd.nivel && P.precoEstr(x.id) < cx * 0.45).sort((a, b) => (est === 'audiovisual' ? (b.id === 'av') - (a.id === 'av') : 0) || P.precoEstr(a.id) - P.precoEstr(b.id))[0]; if (es) P.constroi(es.id); }
  // projetos
  P.ativos().filter((p) => p.status === 'producao').forEach((p) => { if (!p.auto) { p.auto = pd.caixa > 25000 ? 'caprichado' : 'enxuto'; } P.toca(p); });
  if (P.ocupando() < P.capProj() && d % 4 === 0) { const l = o.roster.filter((id) => !P.travaProjeto([id]) && d - (pd.contratos[id].ult ?? -99) > 45).sort((a, b) => S.chars[b].art.fans - S.chars[a].art.fans); if (l.length) { const set = l.length >= 3 && d - (pd._set || -99) > 90; if (set) pd._set = d; const id = U.pick(l.slice(0, 4)), tp = set ? 'set' : pd.caixa > 30000 && U.chance(0.25) ? 'album' : pd.caixa > 9000 && U.chance(0.4) ? 'ep' : 'single'; P.criaProjeto(tp, set ? l.slice(0, 4) : [id], UZ.Music.projectTitle(), U.pick(['rua', 'amor', 'introspectivo', 'festa']), S.chars[id].art.style, { single: 1, set: 1, ep: 4, album: 9 }[tp]); } }
  // cena
  if (d % 20 === 0) { const x = U.pick(UZ.ProdIA.npcs()), l = UZ.ProdIA.acoes(x).filter((a) => !a.bloq && a.id !== 'romper'); if (l.length && folgaCx() > 8000) { const a = U.pick(l); UZ.ProdIA.fazer(x.id, a.id, a.id === 'passe' ? (UZ.ProdIA.transferiveis(x)[0] || { c: {} }).c.id : a.id === 'contratar' ? (P.ativos().find((p) => !p.clip) || {}).id : null); } }
}
function decide(UZ) { const S = UZ.S(), U = UZ.U; let g = 0; while (S.pending.length && g++ < 9) { const i = S.pending[0], ch = UZ.Events.choicesOf(i).filter((c) => c.ok), t = i.id; S._ev[t] = (S._ev[t] || 0) + 1; const e = UZ.Events.get(t); if (/undefined|NaN|\[object/.test(i.text + i.title)) { erros++; console.log('  TEXTO', t, i.text); } const c = U.chance(0.6) ? ch[0] : U.pick(ch), out = UZ.Events.choose(i.iid, c ? c.i : 0); if (!out) { S.pending.shift(); continue; } if (/^pd_/.test(t) && /undefined|NaN|\[object/.test(out.text)) { erros++; console.log('  TEXTO', t, out.text); } if (out.minigame) { const m = UZ.Game.eventMinigame(out.minigame); if (m) UZ.Game.complete(m.id, null); } } }

for (const est of so ? [so] : ['equilibrado', 'audiovisual', 'passivo']) for (let k = 0; k < n; k++) {
  const UZ = boot(), U = UZ.U; UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'Robô', origin: 'estudio', style: 'trap', seed: 4000 + k });
  const S = UZ.S(), p = S.player; Object.defineProperty(S, '_ev', { value: {}, enumerable: false }); Object.defineProperty(S, '_u', { value: {}, enumerable: false });
  p.fans = 30000; p.attrs.resp = 45; p.money = 60000; UZ.Attr.recalc();
  const r = UZ.Prod.funda('Casa Teste'); if (!r.ok) { console.log('não abriu', r.msg); continue; }
  const P = UZ.Prod, lin = []; let aporte = 0;
  for (let d = 1; d <= anos * 365; d++) {
    dono(UZ, est); UZ.Time.advanceDay(); decide(UZ); const o = P.minha();
    if (!o) { lin.push(`fechou no dia ${d}`); break; }
    if (d % 180 === 0) { const x = P.resumo(); lin.push(`${(d / 365).toFixed(1)}a nv${o.pd.nivel} xp${o.pd.xp} cx${Math.round(o.pd.caixa / 1000)}k L${Math.round(x.lucro / 1000)}k(+${Math.round(x.entra / 1000)}) art${o.roster.length} fun${o.pd.func.length} pos${o.pd.pos} fãs${Math.round(U.avg(o.roster, (id) => S.chars[id].art.fans) / 1000)}k sat${Math.round(U.avg(o.roster, (id) => (o.pd.contratos[id] || {}).sat || 0))} ${JSON.stringify(x.por).replace(/["{}]/g, '')}`); }
  }
  console.log(`\n${est} #${k}`); lin.forEach((x) => console.log('  ' + x)); const o = P.minha(); if (o) { const x = P.resumo(); console.log('  receitas', JSON.stringify(x.por)); console.log('  lançados', Object.values(S.prodProjects).filter((q) => q.status === 'lancado').reduce((a, q) => ({ ...a, [q.type]: (a[q.type] || 0) + 1 }), {}), 'serviços', o.pd.feitos || 0, 'KB', Math.round(JSON.stringify(S).length / 1024)); }
  console.log('  ranking', UZ.ProdIA.lista().map((x) => `${x.nome.split(' ')[0]}${x.owner === 'player' ? '*' : ''} n${x.pd.nivel} ${x.pd.score.toFixed(0)} cx${Math.round(x.pd.caixa / 1000)}k r${x.roster.length}`).join(' | '));
  console.log('  eventos', Object.entries(S._ev).filter(([x]) => /^pd_/.test(x)).map(([a, b]) => a.slice(3) + b).join(' '));
}
console.log('\nerros:', erros);
