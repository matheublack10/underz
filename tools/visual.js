/* Confere os avatares: node tools/visual.js
 * peças ligadas à loja e à criação existem, mesmo personagem = mesmo visual, saves antigos convertem todo mundo. */
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const c = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise, atob, btoa, escape, unescape }; c.globalThis = c; vm.createContext(c); FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
const UZ = c.UZ, V = UZ.Visual; let ruim = 0, n = 0; const ok = (t, x, d) => { n++; if (!x) { ruim++; console.log('FALHOU  ' + t, d === undefined ? '' : d); } };
const tem = (id, mini) => fs.existsSync(path.join(ROOT, 'avatar/roupas', id + '.js')) && (!mini || fs.existsSync(path.join(ROOT, 'avatar/mini', id + '.png')));
Object.entries(V.LOJA).forEach(([k, [m, f]]) => { ok('loja ' + k, UZ.DATA.clothes.some((x) => x.id === k) && m > 1000 && f < 1000 && V.tipo(m) === V.tipo(f) && tem(m, 1) && tem(f, 1)); });
for (const g of ['f', 'm']) for (const [k, l] of Object.entries(V.INICIO[g])) l.forEach(([id]) => ok('criação ' + id, !id || (V.tipo(id) === k && tem(id, 1))));
{ // toda peça do painel está à venda uma vez só; a escolhida na criação sai da vitrine
  const todas = fs.readdirSync(path.join(ROOT, 'avatar/roupas')).map((f) => parseInt(f, 10)), venda = UZ.DATA.clothes.filter((x) => x.peca);
  ok('521 peças', todas.length === 521, todas.length); ok('ids da loja sem repetir', new Set(UZ.DATA.clothes.map((x) => x.id)).size === UZ.DATA.clothes.length);
  todas.forEach((id) => ok('peça ' + id + ' à venda', venda.filter((x) => x.peca === id).length === 1 && tem(id, 1)));
  venda.forEach((x) => { const g = x.peca > 1000 ? 'm' : 'f'; ok('item ' + x.id, x.price > 0 && x.ls >= 1 && x.ls <= 25 && x.nome && x.marca && UZ.DATA.clothingCats[x.cat] && V.peca(x.id, g) === x.peca && !V.peca(x.id, g === 'm' ? 'f' : 'm') && V.vitrine({ g, roupas: {} }).includes(x) && !V.vitrine({ g, roupas: { a: x.peca } }).includes(x) && !V.vitrine({ g: g === 'm' ? 'f' : 'm', roupas: {} }).includes(x), x); });
}
const certo = (l) => l && l.v === 2 && 'fm'.includes(l.g) && V.PELES.includes(l.pele) && l.cabelo.tipo < 13 && l.barba.tipo < (l.g === 'm' ? 7 : 1) && ['torso', 'pernas', 'calcados'].every((k) => l.roupas[k]) && Object.entries(l.roupas).every(([k, id]) => V.tipo(id) === k && tem(id) && (id > 1000) === (l.g === 'm'));
for (let i = 0; i < 4000; i++) { const p = { id: 'x' + i, nome: 'N' + i, g: 'mfn'[i % 3], age: 12 + i % 60, art: i % 2 ? {} : null }, a = V.de(p); ok('sorteio', certo(a) && JSON.stringify(a) === JSON.stringify(V.de(p)), a); }
const le = (f) => (f.endsWith('.txt') ? decodeURIComponent(escape(atob(fs.readFileSync(path.join(ROOT, f), 'utf8').trim().slice(8)))) : fs.readFileSync(path.join(ROOT, f), 'utf8'));
for (const f of ['tools/saves/novo.json', 'tools/saves/meio.json', 'tools/saves/topo.json', 'save-rico.txt', 'save-maximo.txt']) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;
  const a = UZ.Save.migrate(JSON.parse(le(f))), b = UZ.Save.migrate(JSON.parse(le(f))), cs = Object.values(a.chars);
  ok(f + ' versão', a.meta.version === UZ.CFG.SAVE_VERSION); ok(f + ' jogador', certo(a.player.look), a.player.look);
  ok(f + ' personagens', cs.every((x) => !x.look || certo(x.look)), cs.filter((x) => x.look && !certo(x.look)).slice(0, 2).map((x) => x.look));
  ok(f + ' sempre igual', cs.filter((x) => x.role !== 'pro' || x.look).every((x) => JSON.stringify(x.look) === JSON.stringify(b.chars[x.id] && b.chars[x.id].look)));
  ok(f + ' nenhum visual antigo', !/"look":\{"skin"/.test(JSON.stringify(a)));
}
console.log(`${n - ruim} de ${n} conferências passaram`); process.exit(ruim ? 1 : 0);
