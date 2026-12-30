/* UNDERZ — confere a equipe do show: funções, níveis, exigências, rolês, contatos e saves. Uso: node tools/equipe.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const c = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise }; c.globalThis = c; vm.createContext(c);
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
const UZ = c.UZ, Q = UZ.Equipe, P = UZ.Palco, U = UZ.U; UZ.Save.auto = UZ.Save.now = () => {};
let ok = 0, tot = 0; const t = (n, v) => { tot++; if (v) ok++; else console.log('FALHOU', n); };
UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'MC Teste', g: 'm', origin: 'internet', style: 'boombap', zone: 'leste', seed: 1001 });
const S = UZ.S(), p = S.player;
t('funções = cargos do palco', Q.FUNCOES.slice().sort().join() === Object.keys(P.EQUIPE).sort().join());
Q.FUNCOES.forEach((f) => [1, 2, 3].forEach((n) => t(`existe ${f} nível ${n}`, Q.fora((x) => x.palco.f === f && x.palco.n === n).length > 0)));
t('no começo quase não conhece ninguém', Q.conhecidos().length <= 2);
t('ninguém menor de idade', Object.values(S.chars).filter((x) => x.palco && x.role === 'contato').every((x) => x.age >= 18));
// exigências: estáveis entre convite e compromisso, cabem no tamanho e crescem com o porte
const media = [];
for (let tier = 0; tier < 6; tier++) { let soma = 0; const vi = new Set();
  for (let k = 0; k < 300; k++) {
    const d = { tier, poi: 'poi' + (k % 17), date: 40 + k }, a = { id: 'of' + k, data: d }, b = { id: 'cal' + k, day: d.date, data: d }, ex = P.exige(a), eq = {};
    t('convite = compromisso', JSON.stringify(ex) === JSON.stringify(P.exige(b)));
    t('cabe no que o público quer', U.sum(ex, (x) => P.EQUIPE[x.f].g * x.n) <= P.faixa(P.pede(a), tier)[1]);
    t('nível válido', ex.every((x) => x.n >= 1 && x.n <= 3));
    ex.forEach((x) => { vi.add(x.f); eq[x.f] = x.n; }); soma += U.sum(ex, (x) => x.n);
    if (ex.length) t('levar o que pede vale mais que ir sem', P.avalia(b, { set: P.padrao(tier), eq }).mod > P.avalia(b, { set: P.padrao(tier), eq: {} }).mod);
  }
  media.push(soma / 300); if (tier === 3) t('dança também é pedida', vi.has('danca')); }
t('open mic não exige nada', media[0] === 0); t('casas maiores exigem mais', media.every((x, i) => !i || x >= media[i - 1]) && media[5] > media[1] * 3);
console.log('soma de níveis exigida por porte:', media.map((x) => x.toFixed(1)).join(' / '));
// escolher uma pessoa vale o nível dela
const d2 = Q.fora((x) => x.palco.f === 'danca' && x.palco.n === 2)[0]; UZ.Rel.ensure(d2.id, 0.6);
t('conhecida entra na lista', Q.conhecidos('danca').some((x) => x.id === d2.id)); t('nível da pessoa', P.nivel(d2.id) === 2);
t('preço igual ao nível', P.preco('danca', d2.id, 2) === P.preco('danca', 2, 2) && P.custo({ danca: d2.id }, 2) > 0);
t('nome aparece no palco', P.nomes({ danca: d2.id })[0].startsWith(d2.nome));
UZ.Rel.change(d2.id, -3, 'treta', { hostile: true }); t('quem está de treta não vai', !Q.conhecidos('danca').some((x) => x.id === d2.id));
t('evento antigo com número continua valendo', P.qualidade({ som: 2 }) === 5 && P.nomes({ som: 2 }).length === 1);
// rolês mostram gente e ir até lá apresenta
const evs = UZ.World.upcomingEvents(14).filter((e) => !e.own && ['festa', 'show', 'festival', 'encontro', 'openmic'].includes(e.kind));
t('rolês têm gente de palco', evs.length > 0 && evs.every((e) => Q.noRole(e).length > 0)); t('a lista não muda', evs.every((e) => JSON.stringify(Q.noRole(e)) === JSON.stringify(Q.noRole(e))));
const antes = Q.conhecidos().length; for (let k = 0; k < 6; k++) evs.forEach((e) => Q.foiNoRole(e)); t('ir ao rolê apresenta gente', Q.conhecidos().length > antes);
for (let k = 0; k < 200; k++) UZ.World.firstImpression(UZ.Chars.makeStranger()); t('circular 200 vezes sem erro', Q.conhecidos().length > 20);
// show de verdade cobra a equipe e aproxima quem trabalhou
const som = Q.conhecidos('som')[0], e = { id: 'zz', day: S.time.day, where: UZ.DATA.pois.find((x) => x.type === 'casa_show').id, data: { tier: 2, fee: 2000, crowd: 300, prep: { set: P.padrao(2), eq: { som: som.id } } } };
const aff = UZ.Rel.get(som.id).aff, r = UZ.Career.resolveShow(e, 80); t('show cobra pela pessoa', r.eq === P.preco('som', som.id, 2)); t('trabalhar junto aproxima', UZ.Rel.get(som.id).aff > aff);
// saves antigos ganham a turma sem erro
['novo', 'meio', 'topo'].forEach((n) => { UZ.setState(UZ.Save.migrate(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/saves', n + '.json'), 'utf8')))); const l = Q.conhecidos(), ct = UZ.Rel.contacts(), g = Object.values(UZ.S().chars), com = g.filter((x) => x.palco).length, por = {}; l.forEach((x) => { por[x.palco.f] = (por[x.palco.f] || 0) + 1; }); console.log(`save ${n}: ${com} de ${g.length} pessoas têm função; nos contatos, ${l.length} de ${ct.length}: ${JSON.stringify(por)}`); t('maioria sem função: ' + n, com < g.length / 2 && l.length < ct.length / 2); t('save ' + n, Q.FUNCOES.every((f) => Q.fora((x) => x.palco.f === f).length >= 3)); for (let k = 0; k < 10; k++) UZ.Time.advance && 0; });
console.log(`${ok} de ${tot} conferências passaram`); process.exit(ok === tot ? 0 : 1);
