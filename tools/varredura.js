/* Varredura: abre cada tela, aperta cada botão (estado zerado a cada clique) e depois a ação principal do modal que abrir.
 * window.PARTE de window.PARTES divide o trabalho. Uso com tools/shot.js --jsfile. */
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), ach = {}, BASE = JSON.stringify(UZ.S()); let onde = '', n = 0; document.documentElement.dataset.calmo = '';
const nota = (t) => { ach[t] = ach[t] || onde; };
window.addEventListener('error', (e) => nota('EXC ' + e.message)); const oe = console.error; console.error = (...a) => { nota('ERR ' + a.map((x) => (x && x.stack) || x).join(' ').slice(0, 260)); };
const V = {};
['geral', 'projetos', 'disco', 'propostas', 'selos', 'mob', 'negocios', 'equipe', 'financas'].forEach((t) => { V['carreira/' + t] = () => UZ.CareerUI.open(t); });
Object.assign(V, { cidade: () => UZ.WorldUI.open(), evolucao: () => UZ.EvolucaoUI.open(), trampos: () => UZ.TramposUI.open(), casa: () => UZ.CasaUI.open(), conquistas: () => UZ.ConquistasUI.open(), agenda: () => UZ.AgendaUI.open(), rotina: () => UZ.AgendaUI.routine(), config: () => UZ.ConfigUI.open(), hud: () => {}, ajuda: () => UZ.HelpUI.open() });
Object.keys(UZ.Phone.APPS).forEach((a) => { V['fone/' + a] = () => UZ.Phone.open(a); const T = UZ.Phone.APPS[a].tabs; if (T) T().slice(1).forEach((t) => { V['fone/' + a + '/' + t.id] = () => { UZ.Phone.open(a); UZ.Phone.state.tab = t.id; UZ.Phone.redraw(); }; }); });
UZ.Rel.contacts().slice(0, 60).filter((x, i, l) => l.findIndex((y) => y.c.role === x.c.role && !!y.r.dating === !!x.r.dating) === i).forEach((x) => { V['chat/' + x.c.role + (x.r.dating ? '+' : '')] = () => UZ.Phone.open('zap', { chat: x.id }); });
Object.values(UZ.S().projects).filter((p) => p.status === 'producao').slice(0, 2).forEach((p, i) => { V['projeto' + i] = () => { UZ.CareerUI.open('projetos'); UZ.CareerUI.panel.sub = p.id; UZ.CareerUI.panel.draw(); }; });
const T2 = (id, sub) => () => { UZ.TramposUI.open(); UZ.UI.vaiAba('trampos', id); if (sub) UZ.UI.vaiAba('evento', sub); UZ.UI.refresh(); };
['local', 'cant', 'dj', 'eq', 'serv'].forEach((k) => { V['nova/evento-' + k] = T2('evento', k); }); V['nova/corres'] = T2('corres');
const show = (tier) => ({ titulo: 'Casa Teste', entry: { id: 'z' + tier, day: 1, data: { tier } }, crowd: 200, fee: 900 });
[1, 3, 5].forEach((t) => { V['nova/palco' + t] = () => UZ.PalcoUI.preparar(show(t), () => {}); }); V['nova/openmic'] = () => UZ.PalcoUI.preparar(Object.assign(show(0), { soMusica: true }), () => {});
V['nova/festa'] = () => UZ.CasaUI.festa(); V['nova/festa-porta'] = () => { UZ.CasaUI.festa(); document.querySelectorAll('.festa-ov .sub-aba')[1].click(); }; V['nova/festa-clima'] = () => { UZ.CasaUI.festa(); document.querySelectorAll('.festa-ov .sub-aba')[2].click(); };
const posta = (o) => () => { UZ.Phone.open('socialgram'); UZ.Phone.state.tab = 'postar'; UZ.Phone.state.opt = o; UZ.Phone.redraw(); };
V['nova/post-texto'] = posta({ forma: 'texto' }); V['nova/treta'] = posta({ treta: 1 }); Object.keys(UZ.Social.TIPOS).forEach((k) => { V['nova/post-' + k] = posta({ novo: k }); });
const limpa = () => { document.querySelectorAll('.modal-bg, .mg, .overlay').forEach((x) => x.remove()); UZ.UI.stack.length = 0; UZ.Phone.aberto = false; UZ.setState(JSON.parse(BASE)); UZ.S().pending = []; UZ.Attr.recalc(); UZ.Hub.hold = false; UZ.Hub.mount(); };
const modalTopo = () => [...document.querySelectorAll('.modal-bg:not(.saindo)')].pop();
const raiz = () => modalTopo() || document.querySelector('.mg') || (UZ.Phone.aberto && document.querySelector('.hud-fone')) || [...document.querySelectorAll('.overlay:not(.saindo)')].pop() || document.querySelector('#app');
const ok = (e) => { const r = e.getBoundingClientRect(); return r.width > 3 && !e.closest('[inert],.saindo') && !/menu inicial/i.test(e.textContent); };
const bts = () => [...(/^nova.(post|treta)/.test(onde) && raiz().querySelector('.abody') || raiz()).querySelectorAll('button, [role=button]')].filter(ok);
const ver = async () => { const q = raiz(), m = (q.innerText || '').match(/.{0,40}(\bundefined\b|\bNaN\b|\[object|Erro ao desenhar|Erro:|\bnull\b).{0,40}/); if (m) nota('TEXTO ' + m[0].replace(/\n/g, ' '));
  [...q.querySelectorAll('.pbody, .abody, .modal')].forEach((x) => { if (x.scrollWidth > x.clientWidth + 3) { const lim = x.getBoundingClientRect().right, c = [...x.querySelectorAll('*')].find((y) => y.getBoundingClientRect().right > lim + 3); nota('LARGURA +' + (x.scrollWidth - x.clientWidth) + ' ' + (c ? c.className : '')); } });
  q.querySelectorAll('button').forEach((b) => { const r = b.getBoundingClientRect(); if (r.width > 3 && (r.height < 43 || r.width < 40) && innerWidth < 500) nota('TOQUE ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + b.className); }); };
const ks = Object.keys(V).reverse().filter((k) => !window.SO || new RegExp(window.SO).test(k)).filter((k, i) => i % (window.PARTES || 1) === (window.PARTE || 0)), fim = Date.now() + 50000; let parou = '';
for (const k of ks) {
  onde = k; limpa(); V[k](); await zz(60); await ver(); const tot = bts().length, vistos = {};
  for (let i = 0; i < tot; i++) {
    if (Date.now() > fim) { parou = k + ' ' + i + '/' + tot; break; }
    limpa(); V[k](); await zz(25); const b = bts()[i]; if (!b) continue; const cls = String(b.className); vistos[cls] = (vistos[cls] || 0) + 1; if (vistos[cls] > (window.REP || 5)) continue;
    onde = k + ' > ' + (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 45); const antes = modalTopo(); b.click(); n++; await zz(70); await ver();
    for (let p = 0; p < 3 && modalTopo() && modalTopo() !== antes; p++) { const l = bts().filter((x) => !x.classList.contains('ghost')); const a = l.find((x) => x.classList.contains('red')) || l[0]; if (!a) break; onde += ' >> ' + a.textContent.trim().slice(0, 30); a.click(); n++; await zz(60); await ver(); }
  }
  if (parou) break;
}
return JSON.stringify({ telas: ks.length, cliques: n, parou, ach }, null, 1);
