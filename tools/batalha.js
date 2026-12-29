/* Sorteia milhares de turnos da batalha e confere se as opções são justas. Uso: node tools/batalha.js [n]
 * Roda as funções do próprio js/minigames/battle.js (opcoes, palavras), sem navegador. */
global.window = global; const fs = require('fs'); require('../js/minigames/battle_data.js');
const D = UZ.DATA, Ri = UZ.Rima, src = fs.readFileSync(__dirname + '/../js/minigames/battle.js', 'utf8').replace(/\r/g, '');
const pega = (ini, fim) => { const a = src.indexOf(ini), b = src.indexOf(fim, a); if (a < 0 || b < 0) throw new Error('não achei ' + ini); return src.slice(a, b); };
const T = new Function('D', 'UZ', `const rnd = Math.random; ${pega('  const pick = ', '  const STY')} const used = new Set();
  ${pega('    const semAc = ', '    const result = ')} ${pega('    /** monta as 4', '    /** entrega o verso')} ${pega('    function avalia(', '    /** monta as 4')} return { opcoes, palavras, avalia, used, falaDe, pick };`)(D, UZ);
let N = +process.argv[2] || 8000, err = {}; const E = (k, x) => { (err[k] = err[k] || []).push(x); };
const pares = new Map();
for (let i = 0; i < N; i++) {
  if (i % 9 === 0) T.used.clear();
  const lvl = 5 + Math.random() * 90, word = T.pick(D.battleWords), atk = Math.random() < 0.5 ? T.pick(Object.keys(D.battleResp)) : null, alvo = T.pick(atk ? D.battleResp[atk] : word.meus);
  T.used.add(alvo.id);
  const q = { li: atk ? 2 : 0, alvo, word, atk, ant: null, lvl }, a = T.opcoes(q), na = a.map((l) => T.avalia({ txt: l.t, linha: l }, q).q);
  if (a.length !== 4) E('abertura sem 4 opções', a.length);
  if (!a.includes(alvo.l[0])) E('abertura sem a certa', alvo.l[0].t);
  if (na.filter((x) => x >= 0.75).length > (atk || lvl >= 34 ? 1 : 2)) E('abertura com certas demais', word.w + ': ' + a.map((l) => l.t).join(' / '));
  const abriu = T.pick(a.filter((l) => l.pos === 0)), p = { li: q.li + 1, alvo: abriu.d, word, atk, ant: abriu, lvl }, b = T.opcoes(p), c = abriu.d.l[1];
  if (b.length !== 4) E('fechamento sem 4 opções', abriu.t + ' ' + b.length);
  if (!b.includes(c)) E('fechamento sem a certa', c.t);
  b.forEach((l) => { if (l === c) return; const s = T.avalia({ txt: l.t, linha: l }, p).q; if (s >= 0.75) E('errada valendo', l.t);
    if (l.r === c.r) { if (l.solto) E('genérica como errada', l.t); if (!l.cliche) pares.set(abriu.t + ' | ' + l.t, 1); } else if (Ri.quase(l.r, c.r)) E('quase rima', l.t + ' ~ ' + c.t); });
  const w = T.palavras(c, p), r = w.filter((x) => Ri.chave(x) === c.r);
  if (r.length !== 1 || r[0] !== Ri.ultima(c.t)) E('completar com rima errada', c.t + ': ' + w); if (w.length < 4 || new Set(w).size !== w.length) E('completar com poucas', String(w));
}
const linhas = D.battleWords.flatMap((w) => w.meus).concat(Object.values(D.battleResp).flat()).flatMap((d) => d.l);
linhas.forEach((l) => { const p = Ri.pedacos(l.t, 4); if (p.join(' ') !== l.t || p.length < 3 || p.length > 4) E('pedaços', l.t); if (new Set(p).size !== p.length) E('pedaço repetido', l.t); });
D.battleWords.forEach((w) => w.meus.forEach((d) => { if (!T.falaDe({ t: d.l[0].t, d: {} }, w.w)) E('abertura não diz a palavra', w.w + ': ' + d.l[0].t); }));
console.log(N, 'turnos,', Object.keys(err).length, 'tipos de problema'); for (const k in err) console.log(k, err[k].length, [...new Set(err[k])].slice(0, 5));
if (process.argv[3] === 'pares') [...pares.keys()].sort(() => Math.random() - 0.5).slice(0, 70).forEach((x) => console.log(x));
process.exit(Object.keys(err).length ? 1 : 0);
