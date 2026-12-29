/* Confere o banco das batalhas: toda dupla rima? fala da palavra da plateia? Uso: node tools/rimas.js */
global.window = global; require('../js/minigames/battle_data.js');
const D = UZ.DATA, N = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let err = 0, n = 0; const fam = {};
const ve = (d, onde) => { n++; const [a, b] = d.l; if (d.l.length !== 2 || a.r !== b.r) { err++; console.log('NÃO RIMA', onde, a.t, '/', b.t, a.r, b.r); } if (UZ.Rima.ultima(a.t) === UZ.Rima.ultima(b.t)) { err++; console.log('PALAVRA REPETIDA', onde, a.t); } fam[a.r] = (fam[a.r] || 0) + 1; };
D.battleWords.forEach((w) => w.meus.concat(w.dele).forEach((d) => { ve(d, w.w); if (!N(d.l[0].t + d.l[1].t).includes(N(w.w))) { err++; console.log('SEM A PALAVRA', w.w, d.l[0].t); } }));
Object.values(D.battleResp).flat().forEach((d) => ve(d, "resposta")); Object.values(D.battleAtk).forEach((s) => Object.values(s).flat().forEach((d) => ve(d, 'ataque')));
D.battleCliche.forEach((l) => { if (!fam[l.r]) { err++; console.log('CLICHÊ SOLTO', l.t, l.r); } });
console.log(n, 'duplas,', err, 'problemas', fam); process.exit(err ? 1 : 0);
