/* UNDERZ — casas do jogador: aluguel, garagem, festa, despejo e saves antigos (Node). Uso: node tools/casas.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const c = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise }; c.globalThis = c; vm.createContext(c);
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
const UZ = c.UZ, E = UZ.Econ, H = UZ.DATA.homes, migra = UZ.Save.migrate; UZ.Save.auto = UZ.Save.now = () => {};
let ok = 0, tot = 0; const t = (nome, v, x) => { tot++; if (v) ok++; else console.log('FALHOU', nome, x === undefined ? '' : x); };
UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'MC Teste', g: 'm', origin: 'internet', style: 'boombap', zone: 'leste', seed: 1001 });
const S = UZ.S(), p = S.player;
t('começa no QUARTO', E.home().nome === 'QUARTO');
t('6 casas para alugar', H.filter((h) => h.kind === 'aluguel').map((h) => h.nome).join() === 'BARRACO,KITNET DAORA,GOMA DE ARTISTA,CASA FODA,CASARÃO,MANSÃO DE ARTISTA');
t('vagas', H.map((h) => h.vagas).join() === '0,0,0,1,2,3,4');
t('sem localização', H.every((h) => !('zone' in h)));
t('imagem de cada casa', H.every((h) => fs.existsSync(path.join(ROOT, 'assets/ambientes', h.scene + '.webp'))));
t('cada casa melhora a anterior', H.slice(1).every((h, i) => h.ls > H[i].ls && h.rent > H[i].rent && h.roupas > H[i].roupas && h.festa > H[i].festa));
p.money = 1e7;
t('sem garagem não compra carro', !E.buyVehicle('v05').ok && p.vehicles.length === 0);
t('moto não ocupa vaga', E.buyVehicle('v03').ok && E.vagas().tem === 0);
H.slice(1).forEach((h) => {
  const a = p.money, r = E.rentHome(h.id); t('aluga ' + h.nome, r.ok && E.home() === h && a - p.money === h.rent * 2, r);
  while (E.vagas().tem < h.vagas) t('compra carro em ' + h.nome, E.buyVehicle('v05').ok);
  t('garagem cheia em ' + h.nome, !E.buyVehicle('v05').ok && E.vagas().tem === h.vagas);
  t('aluguel nas contas', E.monthlyCosts().parts.find((x) => x.l === 'Aluguel').v === h.rent);
  const z = p.zone; t('mudar de casa não muda a sua zona', z === 'leste');
});
t('não muda para casa com menos vaga que carros', !E.rentHome('h_goma').ok && p.homeId === 'h_mansao');
E.sellVehicle(p.vehicles.find((v) => E.ocupaVaga(v.id)).uid); t('com 3 carros cabe no casarão', E.rentHome('h_casarao').ok);
// despejo leva para outro lugar mesmo com carros
const ev = UZ.Events.get('despejo'); ev.choices[1].fx(S, {}); t('despejo: barraco', p.homeId === 'h_barraco'); t('carros continuam, sem comprar outro', E.vagas().tem === 3 && !E.buyVehicle('v05').ok);
t('com carros a mais ainda pode trocar entre casas sem vaga', E.rentHome('h_kitnet').ok);
// festa
const media = (id) => { p.homeId = id; let n = 0; for (let i = 0; i < 300; i++) { p.last.festa = null; p.energy = 9; p.money = 1e6; S.pending = []; n += UZ.Festa.dar({ tipo: 'resenha', mesa: 1, gente: [], abertos: 20 }).nota; } return n / 300; };
t('lotação', (p.homeId = 'h_casarao', UZ.Festa.cabe() === 130));
const base = H.find((h) => h.id === 'h_casarao'), cl = base.clima, com = media('h_casarao'); base.clima = 0; const sem = media('h_casarao'); base.clima = cl; t('casarão melhora a festa', com > sem + 4, [com, sem]);
// saves antigos
const antigo = (homeId, owned) => { const d = JSON.parse(JSON.stringify(S)); d.meta.version = 6; d.player.homeId = homeId; d.player.ownedHomes = owned; d.player.money = 1000; return migra(d); };
[['h_republica', 'h_barraco'], ['h_kit_leste', 'h_kitnet'], ['h_apto_sul', 'h_goma'], ['h_varanda', 'h_foda'], ['h_cob_aluguel', 'h_casarao'], ['h_familia', 'h_familia'], ['h_xyz', 'h_familia']].forEach(([a, b]) => { const d = antigo(a, []); t('save antigo ' + a, d.player.homeId === b && d.player.money === 1000 && d.meta.version === UZ.CFG.SAVE_VERSION); });
{ const d = antigo('h_mansao', [{ homeId: 'h_mansao', price: 38000000 }, { homeId: 'h_loft', price: 790000 }]); t('imóvel comprado volta em dinheiro', d.player.money === 1000 + 38790000 && d.player.homeId === 'h_mansao' && !d.player.ownedHomes && d.ledger[0].v === 38790000); t('migrar de novo não paga outra vez', migra(d).player.money === 1000 + 38790000); }
// home studio: saiu do jogo na v8 do save
{ const d = JSON.parse(JSON.stringify(S)); Object.assign(d.player, { money: 1000, beatmaker: true, gear: ['sg_mic', 'sg_int', 'sg_monit'], studioXp: 6 }); d.meta.version = 7; migra(d); t('equipamento volta em dinheiro', d.player.money === 1000 + 590 + 4900 && !d.player.gear && !('studioXp' in d.player)); t('devolve uma vez só', migra(d).player.money === 6490); }
t('home studio saiu', !E.buyGear && !E.studioLevel && !UZ.DATA.studioGear && !UZ.Events.get('equipamento_roubado') && !('gear' in p));
{ const M = UZ.CFG.MUSIC, pior = 48; [5, 30, 60, 100].forEach((k) => t('estúdio pago ganha do celular com habilidade ' + k, k * 0.72 + pior * 0.32 > M.selfVocalQ(k), [k * 0.72 + pior * 0.32, M.selfVocalQ(k)])); }
t('estúdio das casas', H.map((h) => h.estudio || 0).join() === '0,0,0,0,0,6,10');
{ const q = (casa) => { p.homeId = casa; let n = 0; for (let i = 0; i < 200; i++) { n += lanca(); } return n / 200; };
  const lanca = () => { const pj = { id: 'pt', type: 'single', theme: Object.keys(UZ.DATA.themes)[0], style: 'trap', title: 'T', promo: 0, status: 'producao', tracks: [{ id: 't', title: 'T', lyr: 50, beat: { q: 50, status: 'pronto' }, vocal: 50, mix: { q: 50, status: 'pronto' } }] }; S.projects.pt = pj; const r = UZ.Music.release('pt'); delete S.projects.pt; return r.q; };
  const a = q('h_foda'), b = q('h_casarao'), c2 = q('h_mansao'); t('casarão soma 6 e mansão soma 10', Math.abs(b - a - 6) < 1.2 && Math.abs(c2 - a - 10) < 1.2, [a, b, c2]); t('produtora não usa o estúdio da casa', UZ.Music.estudioCasa({ org: 'x' }) === 0); }
for (let i = 0; i < 40; i++) { S.pending = []; p.energy = 9; UZ.Time.advanceDay(); } t('40 dias sem erro', true);
console.log(`${ok} de ${tot} conferências passaram`); process.exit(ok === tot ? 0 : 1);
