/* Confere as conversas do Zap: node tools/conversas.js
 * toda mensagem tem respostas próprias, pergunta no fim tem continuação, nenhum texto sobra com {chave}, e campanhas de amostra conversam sem furo de contexto. */
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..');
const FILES = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="([^"]+)"/g).map((s) => s.match(/src="([^"?]+)/)[1]).filter((f) => f.startsWith('js/') && !f.startsWith('js/ui') && !f.startsWith('js/minigames'));
const c = { console, Math, Date, JSON, setTimeout: () => 0, clearTimeout: () => 0, Promise, atob, btoa, escape, unescape }; c.globalThis = c; vm.createContext(c); FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c, { filename: f }));
const UZ = c.UZ, M = UZ.Media, R = UZ.Rel, C = UZ.DATA.conv; let ruim = 0, n = 0; const falhas = {}; const ok = (t, x, d) => { n++; if (!x) { ruim++; if (!falhas[t]) console.log('FALHOU  ' + t, d === undefined ? '' : d); falhas[t] = 1; } };
const enche = (t) => t.replace(/\{\w+\}/g, 'Zé'), pergunta = /\?\s*(k{2,}|❤|😂|😅)?$/i;
const ops = (l, de) => { ok('2 ou 3 respostas: ' + de, l.length >= 2 && l.length <= 3); l.forEach((o) => { ok('reação: ' + o.me, o.me && o.re.length >= 1 && o.re.every((r) => r && !pergunta.test(r) && !M.achaFala({ t: enche(r) })), o.re); }); };
Object.entries(C.npc).forEach(([k, l]) => l.forEach((x) => { ops(x.ops, x.t); const a = M.achaFala({ t: enche(x.t), k }); ok('acha: ' + x.t, a && a.ops === x.ops); }));
Object.entries(C.segue).forEach(([t, l]) => { ops(l, t); const a = M.achaFala({ t }); ok('continua: ' + t, a && a.segue); });
const topicos = []; const anda = (o) => { if (o && o.me && o.q) topicos.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(anda); }; ['topics', 'flerte', 'flertePar', 'family', 'sibling', 'partner', 'pro', 'artist', 'battle', 'ctx'].forEach((k) => anda(C[k]));
topicos.forEach((t) => ['q', 'n', 'f'].forEach((k) => (t[k] || []).forEach((r) => ok('pergunta sem continuação: ' + r, !pergunta.test(r) || C.segue[r]))));
Object.keys(C.quando).forEach((t) => ok('regra solta: ' + t, topicos.some((x) => x.me === t)));
Object.keys(C.segue).forEach((t) => ok('continuação solta: ' + t, topicos.some((x) => ['q', 'n', 'f'].some((k) => (x[k] || []).includes(t)))));
const mostra = process.argv.includes('--mostra');
for (const s of ['novo', 'meio', 'topo']) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/saves', s + '.json'), 'utf8')); UZ.setState(data);
  const S = UZ.S(), dia = S.time.day; UZ.U.seed && UZ.U.seed(7);
  for (let i = 0; i < 1500; i++) { for (const k in S.zap) delete S.zap[k]; R.npcInitiative(dia);
    for (const id in S.zap) { const m = S.zap[id][0]; if (!m || m.me || m.inv) continue; const p = M.pendingFrom(id); ok('recebida tem resposta', p && p.ops !== C.geral, m.t); if (!p) continue;
      const l = M.respostas(id), j = i % l.length, x = M.replyTo(id, p, j, 0.1); ok('sem chave sobrando', !/\{\w+\}/.test(m.t + l.join('') + x.reply), [m.t, l]); ok('escolhida é a dita', x.me === l[j]); ok('um som que existe', !/último som|teu som/.test(m.t) || UZ.Music.playerSongs().length); ok('mora junto', !(S.chars[id].role === 'familia' && S.player.homeId === 'h_familia') || !/Passa aqui|alagou|volta pra casa/.test(m.t), m.t);
      if (mostra && i % 100 === 0) console.log(s, '|', m.t, '>>', x.me, '>>', x.reply); } }
  R.contacts().slice(0, 120).forEach((x) => ['papo', 'zoeira', 'apoio', 'musica'].forEach((t) => { const e = M.convo(x.id, t, 0.1); ok('puxada sem chave', !/\{\w+\}/.test(e.me + e.reply), e); if (x.c.art) ok('artista sem pergunta de trampo', !/Tá trampando/.test(e.me)); if (mostra && UZ.U.chance(0.04)) console.log(s, x.c.role, x.c.sub, x.lv, '|', e.me, '>>', e.reply); }));
}
console.log(`${n - ruim} de ${n} conferências passaram`); process.exit(ruim ? 1 : 0);
