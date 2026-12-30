/* UNDERZ — confere se nenhum acontecimento que supõe fama aparece para desconhecido. Uso: node tools/fama.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const c = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise }; c.globalThis = c; vm.createContext(c);
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
const UZ = c.UZ, EV = UZ.Events, D = UZ.DATA.events, F = UZ.CFG.EVENTS.fama; UZ.Save = { auto() {}, now() {} };
UZ.Game.newCampaign({ nome: 'Teste Silva', artName: 'MC Teste', g: 'm', origin: 'internet', style: 'boombap', zone: 'leste', seed: 1001 });
const S = UZ.S(), p = S.player; let ok = 0, tot = 0;
const t = (nome, v) => { tot++; if (v) ok++; else console.log('FALHOU', nome); };
Object.keys(F).forEach((id) => { const e = EV.get(id); t('existe: ' + id, !!e); if (e) t('não é gatilho: ' + id, !e.trigger); });
const real = UZ.Music.playerSongs, som = [{ r: 0, t: 'x', q: 60, h: 70, tot: 9e6, id: 'x' }];
const show = (crowd, tier) => ({ reac: 'curtiu', casa: 'certo', tier, crowd, autoral: 1, champion: true, won: 2, rival: 'X', nota: 80, fill: 0.9, seg: 1 });
S.time.day = 200; Object.assign(p.attrs, { pop: 100, resp: 60, skill: 60, inf: 100 }); p.buzz = 20;
// de propósito com atributos altos: só os seguidores e a música seguram
const pode = (fas, songs, cx) => { p.fans = fas; UZ.Music.playerSongs = () => songs; return D.filter((e) => !e.trigger && F[e.id] && EV.famaOk(e.id, S, cx)).map((e) => e.id); };
t('80 seguidores: nenhum', !pode(80, som, show(3000, 3)).length);
[500, 5000, 25000, 49999].forEach((n) => t(n + ' seguidores: nenhum', !pode(n, som, show(3000, 3)).length));
t('50 mil: todos', pode(50000, som, show(3000, 3)).length === Object.keys(F).length);
t('famoso sem música: nada que cite a música', !pode(1e6, [], show(3000, 3)).some((id) => F[id].som));
t('famoso em show pequeno: sem cartaz na grade', !pode(1e6, som, show(45, 0)).includes('sh_cartaz'));
t('famoso em show grande: todos', pode(1e6, som, show(3000, 3)).length === Object.keys(F).length);
// textos que mudam com o tamanho da carreira
const npc = UZ.Chars.activeArtists()[0].id;
['rival_lv1', 'rival_lv2', 'rival_lv3', 'treta_escala', 'diss_repercussao', 'lancamento_sucesso', 'polemica_repercute'].forEach((id) => {
  const e = EV.get(id), tx = (n) => { p.fans = n; return e.text(S, { npc, title: 'X', streams: 900 }); }, a = tx(49999);
  t('texto de desconhecido: ' + id, !/todo mundo|cena inteira|pegando fogo|virou assunto|de olho/i.test(a) && !/undefined/.test(a)); t('texto de famoso: ' + id, !/undefined/.test(tx(1e6)));
});
// quem começa ainda precisa ter o que viver
UZ.Music.playerSongs = real; p.fans = 40000; UZ.Attr.recalc && UZ.Attr.recalc(); Object.assign(p.attrs, { pop: 5, resp: 3, skill: 12, inf: 8 }); p.buzz = 0;
['show', 'batalha', 'role', 'festa', null].forEach((tag) => { const l = D.filter((e) => !e.trigger && (e.tag || null) === tag && EV.eligible(e, S, show(40, 0))); console.log(`desconhecido, ${tag || 'dia a dia'}: ${l.length} possíveis`); if (process.argv.includes('--mostra')) console.log('  ' + l.map((e) => (typeof e.title === 'function' ? e.id : e.title)).join(' | ')); t('variedade no começo: ' + (tag || 'dia'), l.length >= 5); });
console.log(`${ok} de ${tot} conferências passaram`); process.exit(ok === tot ? 0 : 1);
