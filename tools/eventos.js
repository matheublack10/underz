/* UNDERZ — balanço dos eventos próprios. Para cada tamanho de fama procura o MELHOR plano possível
 * (local, preço, divulgação, atrações, equipe, serviços, sexta-feira, público descansado) e roda milhares de noites.
 * Uso: node tools/eventos.js [noites=4000]
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const ctx = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise }; ctx.globalThis = ctx; vm.createContext(ctx);
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const UZ = ctx.UZ, U = UZ.U; UZ.Save = { auto() {}, now() {} };
UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'MC Teste', g: 'm', origin: 'internet', style: 'boombap', zone: 'leste', seed: 1001 });
const S = UZ.S(), p = S.player, C = UZ.Career, PR = UZ.Producao, N = +process.argv[2] || 4000;
const arts = UZ.Chars.activeArtists().sort((a, b) => a.art.fans - b.art.fans), djs = UZ.Chars.pros('dj');
const SV = Object.keys(UZ.Palco.SERVICOS), fee = (l) => U.sum(l, (id) => C.lineupFee(S.chars[id]));
let sexta = S.time.day + 12; while (U.wd(sexta) !== 5) sexta++;
S.cityEvents.length = 0; S.ownEvents = [];
const saldo = (o) => { const r = PR.previsao(o), k = PR.conta(o, r.exp, fee(o.lineup)); return { exp: r.exp, cap: r.cap, justo: r.justo, lucro: k.saldo, custo: k.custo, roi: k.saldo / k.custo }; };
function melhor(alvo, vs) {
  let top = null;
  const pop = p.attrs.pop, cand = arts.filter((c) => UZ.Chars.artistPop(c) < pop + 22).slice(-14).concat(djs).map((c) => c.id);
  vs.forEach((v) => {
    let o = { poi: v.id, day: sexta, price: 30, promo: 300, lineup: [], eq: {}, serv: [] }, b = saldo(o);
    for (let volta = 0; volta < 5; volta++) {
      const tenta = (n) => { const r = saldo(n); if (r[alvo] > b[alvo] + 1e-9) { o = n; b = r; } };
      for (let x = 5; x <= 160; x += 5) tenta({ ...o, price: x });
      [0, 300, 800, 1500, 3000, 6000, 12000, 25000, 50000].forEach((x) => tenta({ ...o, promo: x }));
      SV.forEach((k) => tenta({ ...o, serv: o.serv.includes(k) ? o.serv.filter((y) => y !== k) : o.serv.concat(k) }));
      ['som', 'luz', 'piro'].forEach((k) => [0, 1, 2, 3].forEach((n) => tenta({ ...o, eq: { ...o.eq, [k]: n } })));
      cand.forEach((id) => tenta({ ...o, lineup: o.lineup.includes(id) ? o.lineup.filter((y) => y !== id) : o.lineup.concat(id) }));
    }
    if (!top || b[alvo] > top.b[alvo]) top = { o, b, v };
  });
  return top;
}
const noites = (o) => { const l = [], e = PR.previsao(o).exp, cap = PR.previsao(o).cap, f = fee(o.lineup); for (let i = 0; i < N; i++) { const h = PR.historica(e, cap, 85), a = Math.min(cap, Math.round(e * PR.noite() * (h ? 1.12 : 1))), k = PR.conta(o, a, f), z = PR.imprevisto(k.custo), c = k.custo + (z ? z.v : 0), r = k.ingressos + Math.round(k.servicos * U.rf(0.82, 1.08) * U.rf(0.98, 1.06) * (h ? 1.28 : 1)); l.push((r - c) / c); } return l.sort((a, b) => a - b); };
const pc = (x) => (x * 100).toFixed(0) + '%', k = (x) => Math.round(x).toLocaleString('pt-BR');
const linha = (t, m) => { const l = noites(m.o); console.log(`  ${t}: ${m.v.nome} ${m.b.exp}/${m.b.cap} R$${m.o.price} (justo ${m.b.justo.toFixed(0)}) promo ${m.o.promo} atr ${m.o.lineup.length} eq ${JSON.stringify(m.o.eq)} serv ${m.o.serv.length} | custo ${k(m.b.custo)} lucro ${k(m.b.lucro)} | ROI meio ${pc(l[N >> 1])} pior5 ${pc(l[N * .05 | 0])} top1 ${pc(l[N * .99 | 0])} max ${pc(l[N - 1])} | >=100%: ${(l.filter((x) => x >= 1).length / N * 100).toFixed(2)}% prejuízo: ${pc(l.filter((x) => x < 0).length / N)}`); return l; };
[[500, 5, 10], [5000, 15, 25], [30000, 30, 40], [150000, 45, 50], [1e6, 65, 65], [1e7, 85, 80], [6e7, 100, 100]].forEach(([fans, pop, resp]) => {
  p.fans = fans; Object.assign(p.attrs, { pop, resp, inf: pop });
  const vs = C.eventVenues().filter((v) => !(v.tier >= 4 && pop < 45));
  console.log(`${k(fans)} fãs, pop ${pop}`);
  linha('maior lucro', melhor('lucro', vs)); const m = melhor('roi', vs); linha('maior ROI  ', m);
  const med = (dia, n) => { const o = { ...m.o, day: sexta + dia }; S.ownEvents = Array.from({ length: n }, (_, i) => ({ id: 'x' + i, day: sexta - 7 * (i + 1), status: 'realizado' })); const r = saldo(o); S.ownEvents = []; return pc(r.roi); };
  console.log(`  mesmo plano: dom ${med(2, 0)} seg ${med(3, 0)} ter ${med(4, 0)} qua ${med(5, 0)} qui ${med(6, 0)} sex ${med(0, 0)} sáb ${med(1, 0)} | 5 semanas seguidas ${med(0, 5)}`);
});
// ---- pelo jogo de verdade: 104 semanas criando e fazendo o melhor evento, toda semana e a cada 3 semanas
const tx = []; const tx0 = UZ.Econ.tx; UZ.Econ.tx = (v, ...r) => { tx.push(v); return tx0(v, ...r); };
const zera = () => { S.ownEvents = []; S.cityEvents.length = 0; S.cal.length = 0; S.pending.length = 0; };
const faz = (o) => { p.money = 1e8; const r = C.createEvent(o); if (!r.ok) return r; const e = S.ownEvents[S.ownEvents.length - 1], ent = S.cal.find((x) => x.ref === e.id), hj = S.time.day; S.time.day = o.day; const out = C.doEvent(ent, 85); S.time.day = hj; S.pending.length = 0; out.e = e; return out; };
[[150000, 45, 50], [1e6, 65, 65], [6e7, 100, 100]].forEach(([fans, pop, resp]) => [1, 3].forEach((cada) => {
  zera(); let soma = 0, custo = 0, n = 0, cem = 0, conf = 0; const vs = C.eventVenues();
  Object.assign(p.attrs, { pop, resp, inf: pop }); p.fans = fans; const plano = melhor('lucro', vs).o, ini = S.time.day;
  for (let w = 0; w < 104; w += cada) { p.fans = fans; Object.assign(p.attrs, { pop, resp, inf: pop }); S.time.day = ini + w * 7; const antes = p.money = 1e8; tx.length = 0; const r = faz({ ...plano, eq: { ...plano.eq }, day: sexta + w * 7 }); if (!r.ok || r.e == null) { console.log('ERRO', r.msg); break; } if (Math.abs(U.sum(tx, (x) => x) - r.profit) > 2) conf++; soma += r.profit; custo += r.e.custo; n++; if (r.profit >= r.e.custo) cem++; }
  S.time.day = ini; console.log(`2 anos, ${k(fans)} fãs, um a cada ${cada} semana(s): ${n} eventos, lucro total R$ ${k(soma)}, ROI ${pc(soma / custo)}, >=100%: ${cem}, caixa divergente: ${conf}`);
}));
zera(); p.attrs.inf = 100; const b0 = { poi: 'l_galpao', day: sexta, price: 25, promo: 0, lineup: [], eq: {}, serv: [] };
console.log('1º na semana:', C.createEvent(b0).ok, '| sábado da mesma semana:', C.createEvent({ ...b0, day: sexta + 1 }).msg, '| sexta seguinte:', C.createEvent({ ...b0, day: sexta + 7 }).ok);
zera(); [500, 5000, 1e6, 1e9].forEach((price) => { zera(); const r = faz({ ...b0, price }); console.log(`ingresso R$ ${k(price)}: ${r.att} pessoas, lucro ${k(r.profit)}`); });
zera(); C.createEvent(b0); const velho = S.ownEvents[0]; delete velho.v2; velho.price = 1e6; velho.expected = 500; velho.serv = null; const ent = S.cal.find((x) => x.ref === velho.id); console.log('evento antigo abusivo:', k(C.doEvent(ent, 90).profit));
