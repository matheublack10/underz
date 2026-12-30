/* UNDERZ — CIDADE: uma janela só, sem rolagem. O mapa noturno de São Paulo
 * arrasta e amplia; ao lado (embaixo, no celular) os rolês de hoje e em breve,
 * ou a ficha do lugar escolhido.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const KIND = { batalha: 'Batalha', openmic: 'Open mic', festa: 'Festa', show: 'Show', festival: 'Festival', encontro: 'Encontro', proprio: 'Seu evento' };
  const KICON = { batalha: 'soco', openmic: 'mic', festa: 'festa', show: 'show', festival: 'flame', encontro: 'users', proprio: 'star' };
  const estreito = () => window.innerWidth < 900;
  const calmo = () => !!document.querySelector('[data-calmo]') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEM_USO = ['estudio', 'empregos', 'gravadora', 'loja'];
  const lista = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  const faixa = (r) => `${U.money(r[0])} a ${U.money(r[1])}`;

  // ---------- desenho do mapa: formato real da cidade (js/data/mapa.js) ----------
  const GEO = UZ.DATA.mapa, L = GEO.L, A = GEO.A;
  // t = nome [x, y, corpo], q = quarteirões [ângulo, escala]
  const ZONAS = {
    norte: { n: 'Norte', cor: '#2a2235', t: [330, 190, 66], q: [-9, 1] },
    oeste: { n: 'Oeste', cor: '#1a1521', t: [168, 622, 38], q: [17, 1.1] },
    centro: { n: 'Centro', cor: '#3d334b', t: [415, 574, 36], q: [38, .62] },
    leste: { n: 'Leste', cor: '#201929', t: [775, 655, 62], q: [6, .95] },
    sul: { n: 'Sul', cor: '#2c2438', t: [325, 1260, 74], q: [-24, 1.05] },
  };
  for (const k in ZONAS) Object.assign(ZONAS[k], { o: GEO.zonas[k], casa: GEO.casa[k] });
  const RIOS = GEO.rios;

  /** pincelada: vira polígono de largura irregular, com fios secos ao lado (sorteio próprio, não mexe no RNG do jogo) */
  function pincel(pts, larg, seed) {
    let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const p = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      const n = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9));
      for (let k = 0; k < n; k++) { const t = k / n, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); p.push([f(0), f(1)]); }
    }
    const lado = (off, w) => {
      const L = [], R = [];
      p.forEach((q, i) => {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m;
        const e = w * (.72 + rnd() * .5), o = off + (rnd() - .5) * .8;
        L.push([q[0] + nx * (o + e), q[1] + ny * (o + e)]); R.push([q[0] + nx * (o - e), q[1] + ny * (o - e)]);
      });
      return [L, R];
    };
    const fecha = (L, R) => 'M' + L.concat(R.reverse()).map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
    let d = fecha(...lado(0, larg / 2));
    [-.86, .9].forEach((o) => { // fios de cerda, falhados
      const [L, R] = lado(o * larg, larg * .07); let i = 0;
      while (i < p.length - 3) { const n = 4 + Math.floor(rnd() * 16); if (rnd() > .42) d += fecha(L.slice(i, i + n), R.slice(i, i + n)); i += n; }
    });
    return d;
  }

  const WorldUI = {
    panel: null, sel: null, view: null,
    open(poiId) {
      const vivo = WorldUI.panel && UI.stack.includes(WorldUI.panel);
      if (!vivo) { WorldUI.sel = null; WorldUI.novo = false; }
      if (!vivo) WorldUI.panel = UI.open({
        title: 'Cidade', cls: 'cidade-ov',
        meta: () => h('div.cid-meta', h('span', icon('bolt'), h('span.sr', 'energia '), `${S().player.energy}/${S().player.energyMax}`), h('span', icon('money'), U.money(Math.round(S().player.money))), UZ.Econ.fare() ? h('span', { title: 'Passagem por deslocamento' }, icon('car'), U.money(UZ.Econ.fare())) : null),
        render: (el) => WorldUI.t_mapa(el),
      });
      if (poiId) WorldUI.go(poiId); else if (vivo) WorldUI.panel.draw();
    },
    act(r) { UI.res(r); UZ.Game.save(); },
    aberto() { return WorldUI.panel && UI.stack.includes(WorldUI.panel); },

    /** escolhe um lugar: abre a ficha e leva o mapa até ele */
    go(id, perto) {
      if (!WorldUI.aberto()) return WorldUI.open(id);
      const mudou = WorldUI.sel !== id;
      WorldUI.sel = id; WorldUI.novo = mudou;
      WorldUI.panel.draw();
      if (id) Mapa.foca(id, perto);
    },
    fecha() { WorldUI.sel = null; WorldUI.panel.draw(); },

    // ===================== MAPA =====================
    t_mapa(el) {
      const legenda = h('div.cid-legenda', h('span', h('i.l-hoje'), 'Hoje'), h('span', h('i.l-meu'), 'Seu compromisso'), h('span', h('i.l-casa'), 'Sua casa'));
      el.append(h('section.cid-topo.cheio', h('div.cid-mapa', Mapa.monta(), legenda), WorldUI.sheet() || WorldUI.roles()));
      WorldUI.novo = false;
      Mapa.atualiza();
    },
    /** coluna de rolês de hoje; os próximos dias ficam no Rolê10 */
    roles() {
      const st = S(), pos = { festival: 0, show: 1, batalha: 2 };
      const l = UZ.World.eventsOn(st.time.day).slice().sort((a, b) => (!!a.done - !!b.done) || (pos[a.kind] ?? 3) - (pos[b.kind] ?? 3));
      const box = h('aside.cid-ficha.cid-roles', h('header.cid-hoje', h('h3', 'Rolando hoje'), h('span.mono', U.fmtDate(st.time.day, { short: true }))),
        l.length ? UI.paginas('cid-hoje', l.map((e) => { const r = WorldUI.eventRow(e, true, { lugar: true, mapa: true }); r.dataset.luz = e.poi; return r; })) : UI.empty('Hoje a cidade está quieta.'));
      WorldUI.luzes(box);
      return box;
    },
    /** qualquer elemento com data-luz acende o ponto correspondente no mapa */
    luzes(raiz) {
      raiz.querySelectorAll('[data-luz]').forEach((x) => {
        const id = x.dataset.luz;
        x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') Mapa.acende(id); });
        x.addEventListener('pointerleave', () => Mapa.acende(null));
        x.addEventListener('focusin', () => Mapa.acende(id)); x.addEventListener('focusout', () => Mapa.acende(null));
      });
    },
    sheet() {
      const st = S(), id = WorldUI.sel;
      if (!id) return null;
      const poi = UZ.World.poi(id), T = UZ.DATA.poiTypes[poi.type], z = UZ.DATA.zones[poi.zone], l = [];
      const topo = h('header.cid-ficha-topo', h('span.cid-carimbo', icon(T.icon)),
        h('div.grow', h('h2', poi.nome), h('p.cid-onde', h('b', T.nome), h('span', z.nome + (poi.zone === st.player.zone ? ', sua zona' : '')))),
        h('button.cid-x', { 'aria-label': 'Fechar ficha', onclick: () => WorldUI.fecha() }, icon('close')));
      const parte = (t, k) => { if (k.length) l.push(h('h3.cid-sub.pag-cola', t), ...k); };
      const today = UZ.World.eventsOn(st.time.day).filter((e) => e.poi === id);
      const next = UZ.World.upcomingEvents(14).filter((e) => e.poi === id && e.day > st.time.day).slice(0, 6);
      const mine = st.cal.filter((e) => e.where === id && !today.concat(next).some((x) => x.id === e.ref) && ((e.status === 'pendente' && e.day >= st.time.day) || (e.status === 'feito' && e.day >= st.time.day - 1 && e.res)));
      const info = poi.studio ? [['Qualidade', poi.studio.q], ['Diária', U.money(poi.studio.price)]] : [poi.cap ? ['Capacidade', U.full(poi.cap)] : null, poi.rent ? ['Aluguel', U.money(poi.rent)] : null].filter(Boolean);
      if (info.length) l.push(UI.nums(info)); if (!info.length || poi.real) l.push(h('p.cid-desc', poi.desc));
      parte('Hoje', today.map((e) => WorldUI.eventRow(e, true)));
      parte('O que fazer', WorldUI.actions(poi));
      parte('Seus compromissos', mine.map((e) => h('div.cid-comp' + (e.status === 'feito' ? '.feito' : ''), WorldUI.data(e.day),
        h('div.grow', h('b', e.title), e.status === 'feito' ? h('span' + (e.res.good ? '.good' : e.res.bad ? '.bad' : ''), e.res.txt) : null), e.status === 'feito' ? h('span.chip.done', '✓ Concluído') : null)));
      parte('Próximos dias', next.map((e) => WorldUI.eventRow(e, false)));
      return h('aside.cid-ficha' + (WorldUI.novo ? '.nova' : ''), { 'aria-label': poi.nome }, topo, UI.paginas('ficha-' + id, l, { cls: 'cid-linhas' }));
    },
    data(day) { return h('span.cid-data', { title: U.fmtDateLong(day) }, h('small', U.dname(day)), h('b', U.dom(day)), h('small', U.mname(day).slice(0, 3))); },

    // ===================== EVENTOS =====================
    /** situação do evento hoje: resultado, etiqueta de estado e botões. Usado pela linha e pelo cartaz. */
    situacao(e, isToday) {
      const st = S(), r = { botoes: [], selo: null, feito: e.done || null };
      const bt = (cls, txt, fn, sub) => r.botoes.push(h('button.btn.sm' + cls, { onclick: fn }, h('span', txt, sub ? h('small', sub) : null)));
      if (e.done) return r;
      if (e.own) { r.selo = ['Seu evento', '.red']; return r; }
      const reg = st.cal.find((c) => c.ref === e.id && c.status === 'pendente');
      const assistir = () => bt('.ghost', 'Assistir', () => WorldUI.act(UZ.World.attend(e.id)), `${UZ.World.roleCost(e)} energia`);
      if (e.kind === 'batalha') {
        const chk = UZ.Career.canEnterBattle(e);
        if (reg && isToday) { r.selo = ['Inscrito(a)', '.green']; bt('.red', 'Batalhar', () => UZ.Hub.runCommitment(reg.id)); }
        else if (reg) r.selo = ['Inscrito(a)', '.green'];
        else if (!chk.ok) r.selo = [chk.msg, '.trava'];
        else bt(isToday ? '.red' : '', isToday ? 'Entrar na batalha' : 'Inscrever-se', () => {
          const res = UZ.Career.enterBattle(e.id);
          if (!res.ok) return UI.toast(res.msg, 'bad');
          if (isToday) { const c = st.cal.find((x) => x.ref === e.id && x.status === 'pendente'); UZ.Hub.runCommitment(c.id); } else WorldUI.act(res);
        });
        if (isToday && !reg) assistir();
      } else if (e.kind === 'openmic' && isToday) {
        bt('.red', 'Subir no palco', () => WorldUI.openMic(e)); assistir();
      } else if (reg) {
        const w = (reg.data && reg.data.with) || [];
        r.selo = ['Na agenda' + (w.length ? ', com ' + lista(w.map(UZ.Chars.name)) : ''), '.green'];
        if (isToday) bt('.red', 'Ir agora', () => UZ.Hub.runCommitment(reg.id));
        else bt('.ghost', 'Chamar mais gente', () => WorldUI.goModal(e, 'agenda'));
      } else if (isToday) bt('.vai', 'Ir', () => WorldUI.goModal(e, 'agora'), `${UZ.World.roleCost(e)} energia`);
      else if (['festa', 'show', 'festival', 'encontro'].includes(e.kind)) bt('', 'Marcar', () => WorldUI.goModal(e, 'agenda'));
      return r;
    },
    custo(e) { const C = UZ.CFG.ENERGY.cost; return e.kind === 'batalha' ? C.batalha : e.kind === 'openmic' ? C.show : UZ.World.roleCost(e); },
    quem(e) { return (e.artists || []).filter((a) => a !== 'player').slice(0, 3).map(UZ.Chars.name); },
    /** quem da equipe técnica vai estar no rolê e ainda não é seu contato */
    tecnica(e) { const l = UZ.Equipe.noRole(e).filter((c) => !UZ.Rel.get(c.id)); return l.length ? h('span.ev-d.ev-tec', icon('user'), 'Vai estar lá: ' + lista(l.map((c) => UZ.Equipe.papel(c)))) : null; },
    /** linha de evento (.ev-linha): serve de 300 a 900px. opt.lugar mostra o nome do local; opt.mapa faz dele um botão (só dentro da Cidade) */
    eventRow(e, isToday, opt) {
      const s = WorldUI.situacao(e, isToday), quem = WorldUI.quem(e), T = e.kind === 'batalha' ? UZ.Career.battleTier(e) : null;
      const lugar = opt && opt.lugar ? UZ.World.poi(e.poi) : null;
      return h('div.ev-linha.k-' + e.kind + (isToday ? '.hoje' : '') + (s.feito ? '.feito' : ''), h('div.ev-c',
        isToday ? h('span.ev-marca', icon(KICON[e.kind] || 'flame')) : h('span.ev-marca.dia', { title: U.fmtDateLong(e.day) }, h('small', U.dname(e.day)), h('b', U.dom(e.day)), h('small', U.mname(e.day))),
        h('div.ev-txt', h('b.ev-nome', e.nome),
          !lugar ? null : opt.mapa ? h('button.ev-lugar', { onclick: () => WorldUI.go(e.poi, true), 'aria-label': 'Ver no mapa: ' + lugar.nome }, icon('map'), lugar.nome) : h('span.ev-d.ev-onde', lugar.nome),
          h('span.ev-d', [KIND[e.kind] || e.kind, e.price ? U.money(e.price) : 'grátis', T && T.nome !== e.nome && T.id ? 'exige ' + WorldUI.exige(T) : null].filter(Boolean).join(' • ')),
          quem.length ? h('span.ev-d', 'com ' + lista(quem)) : null,
          s.feito ? null : WorldUI.tecnica(e),
          s.feito ? h('span.ev-res' + (s.feito.good ? '.good' : s.feito.bad ? '.bad' : ''), s.feito.txt) : null),
        h('div.ev-acoes', s.feito ? h('span.chip.done', '✓ Concluído') : null, s.selo ? h('span.chip' + s.selo[1], s.selo[0]) : null, s.botoes)));
    },
    exige(T) { return [T.req.resp ? 'respeito ' + T.req.resp : null, T.req.wins ? T.req.wins + ' títulos' : null].filter(Boolean).join(' e '); },
    /** ir num rolê (agora ou marcar na agenda) chamando gente do seu ciclo */
    goModal(e, mode) {
      const st = S(), p = st.player, R = UZ.Rel, agora = mode === 'agora';
      const cost = UZ.World.roleCost(e);
      const reg = st.cal.find((c) => c.ref === e.id && c.status === 'pendente');
      const already = (reg && reg.data.with) || [];
      if (agora) {
        if (p.energy < cost) return UI.toast(`Sem energia (precisa de ${cost}).`, 'bad');
        if (e.price && !UZ.Econ.canAfford(e.price)) return UI.toast('Sem grana para o ingresso.', 'bad');
      }
      const inv = st.daily.invited || {};
      const cand = R.contacts().filter((x) => x.c.role !== 'contato' && x.lv >= 1 && !already.includes(x.id) && !inv[x.id] && !(agora && R.seenToday(x.id)))
        .sort((a, b) => (b.r.dating ? 9 : 0) - (a.r.dating ? 9 : 0) || b.lv - a.lv || b.r.aff - a.r.aff).slice(0, 14);
      const sel = new Set();
      const nivel = (id) => { const ch = R.inviteChance(id, e); return ch >= 0.65 ? [3, 'costuma topar'] : ch >= 0.35 ? [2, 'talvez'] : [1, 'difícil']; };
      UI.modal((box, close) => {
        const poi = UZ.World.poi(e.poi);
        const vagas = h('div.cid-vagas', { 'aria-live': 'polite' }), rotulo = h('span'), linhas = new Map();
        const pinta = () => {
          const ids = Array.from(sel);
          vagas.replaceChildren(...[0, 1, 2].map((i) => ids[i]
            ? h('button.cid-vaga.on', { type: 'button', onclick: () => troca(ids[i]), 'aria-label': 'Tirar ' + UZ.Chars.name(ids[i]) }, WorldUI.av(ids[i]), h('b', UZ.Chars.name(ids[i])), icon('close'))
            : h('span.cid-vaga', icon('plus'), h('b', 'Vaga'))));
          linhas.forEach((l, id) => { l.classList.toggle('on', sel.has(id)); l.classList.toggle('cheio', sel.size >= 3 && !sel.has(id)); l.setAttribute('aria-pressed', sel.has(id)); });
          rotulo.textContent = (agora ? 'Ir agora' : reg ? 'Mandar convite' : 'Marcar na agenda') + (ids.length ? ` e chamar ${ids.length}` : '');
        };
        const troca = (id) => { if (sel.has(id)) sel.delete(id); else if (sel.size < 3) sel.add(id); else return UI.toast('Máximo de 3 pessoas.'); pinta(); };
        const gente = UI.paginas('convite-' + e.id, cand.map((x) => {
          const n = nivel(x.id);
          const l = h('button.cid-pessoa', { type: 'button', 'aria-pressed': 'false', onclick: () => troca(x.id) }, WorldUI.av(x.id),
            h('span.grow', h('b', x.c.nome), h('small', x.r.dating ? 'namorando' : UZ.Equipe.papel(x.c) || x.c.sub || x.c.role), UI.hearts(x.lv)),
            h('span.cid-topa.n' + n[0], h('span', h('i'), h('i'), h('i')), n[1]), h('span.cid-chk', icon('check')));
          linhas.set(x.id, l); return l;
        }), { cls: 'cid-gente', alt: () => Math.max(170, innerHeight * .92 - (innerWidth < 641 ? 460 : 430)) });
        box.append(
          h('header.cid-role-topo.k-' + e.kind, h('div.cat', agora ? 'Rolê de hoje' : 'Marcar rolê'), h('h2', e.nome),
            h('p', `${poi.nome}, ${e.day === st.time.day ? 'hoje, ' : ''}${U.fmtDate(e.day, { short: true })}`),
            h('div.cid-tags', WorldUI.tag('ticket', e.price ? U.money(e.price) : 'grátis'), WorldUI.tag('bolt', cost + ' energia'), UZ.Econ.fare() ? WorldUI.tag('car', U.money(UZ.Econ.fare())) : null),
            already.length ? h('p.cid-ja', icon('users'), 'Já vai com ' + lista(already.map(UZ.Chars.name))) : null),
          h('h3', 'Chamar alguém? ', h('small', 'até 3')),
          cand.length ? vagas : null,
          cand.length ? gente : h('div.empty', 'Ninguém disponível pra chamar agora.'),
          h('footer.cid-role-pe', h('button.btn.red', { onclick: () => { close(); const vai = () => WorldUI.goSend(e, mode, Array.from(sel)); if (mode === 'agora') UZ.ItensUI.antes(e.nome, UZ.World.roleCost(e), vai); else vai(); } }, rotulo), h('button.btn.ghost', { onclick: close }, 'Voltar')));
        pinta();
      }, { cls: 'cid-role' });
    },
    av(id) { const n = UZ.Chars.name(id); let x = 0; for (const c of n) x = (x * 31 + c.charCodeAt(0)) >>> 0; return h('span.cid-av.a' + (x % 4), { 'aria-hidden': 'true' }, n.replace(/^MC /i, '').slice(0, 1)); },
    tag(ic, txt, falta) { return h('span.cid-tag' + (falta ? '.falta' : ''), ic ? icon(ic) : null, txt); },
    goSend(e, mode, ids) {
      const answers = ids.map((id) => UZ.Rel.inviteTo(id, e)).map((a, i) => Object.assign({ id: ids[i] }, a)).filter((a) => a.ok);
      const yes = answers.filter((a) => a.yes).map((a) => a.id);
      let r;
      UZ.Hub.hold = true; // decisões que surgirem no rolê aparecem depois do resumo
      if (mode === 'agora') r = UZ.World.attend(e.id, { with: yes });
      else r = UZ.World.scheduleRole(e.id, yes);
      UZ.Game.save();
      const ok = r && r.ok;
      UI.modal((box, close) => {
        box.append(h('div.cat', mode === 'agora' ? 'Rolê' : 'Agenda'), h('h2', e.nome));
        if (answers.length) box.append(h('div.cid-respostas', answers.map((a) => h('div.cid-resp' + (a.yes ? '.sim' : ''), WorldUI.av(a.id),
          h('div.grow', h('p.cid-resp-n', h('b', a.nome), h('span', a.yes ? 'vai com você' : a.ignorou ? 'não respondeu' : 'não vai')), h('p.cid-fala', a.ignorou ? 'Visualizou e ficou por isso.' : a.text)), UI.hearts(UZ.Rel.level(a.id))))));
        box.append(h('div.cid-saldo' + (ok ? '' : '.nao'), icon(ok ? (mode === 'agora' ? 'flame' : 'cal') : 'close'), h('p', (r && r.msg) || '')), h('button.btn.ink.block', { onclick: close }, 'Continuar'));
      }, { cls: 'cid-volta', onClose: () => { UZ.Hub.hold = false; UI.refresh(); UZ.Hub.checkPending(); } });
      UZ.Audio.sfx(ok ? 'good' : 'bad');
    },
    openMic(e) {
      const p = S().player;
      if ((S().daily.attended || []).includes(e.id)) return UI.toast('Você já se apresentou aqui hoje.', 'bad');
      if (p.energy < UZ.CFG.ENERGY.cost.show) return UI.toast('Sem energia (precisa de ' + UZ.CFG.ENERGY.cost.show + ').', 'bad');
      const crowd = U.ri(25, 70), nome = UZ.World.poi(e.poi).nome;
      UZ.PalcoUI.preparar({ titulo: 'Open mic: ' + nome, entry: { id: 'om' + e.poi, day: e.day, data: { tier: 0 } }, crowd, cargos: ['dj', 'apoio', 'som', 'danca'] }, (prep) => UZ.ItensUI.antes('Open mic: ' + nome, UZ.CFG.ENERGY.cost.show, () => { UZ.Hub.hold = true; UZ.MG.rhythm({ tier: 0, crowd, venue: nome, openmic: true, songs: prep.set, eq: prep.eq }, (res) => {
        UZ.Hub.hold = false;
        const r = UZ.World.doOpenMic(e.id, res ? res.perf : null, prep);
        UZ.Hub.resultModal('Open mic', r);
        UZ.Game.save();
        UI.refresh();
      }); }));
    },
    actions(poi) {
      const W = UZ.World, st = S(), p = st.player, C = UZ.CFG.ENERGY.cost;
      /** o: { en: energia, rs: valor em R$ (número confere o saldo, texto só mostra), cls } */
      const b = (label, sub, fn, o = {}) => h('button.cid-acao' + (o.cls || ''), { onclick: fn }, h('span.grow', h('b', label), sub ? h('small', sub) : null),
        o.en || o.rs != null ? h('span.cid-tags', o.en ? WorldUI.tag('bolt', o.en, p.energy < o.en) : null, o.rs != null ? WorldUI.tag(null, typeof o.rs === 'number' ? (o.rs ? U.money(o.rs) : 'grátis') : o.rs, typeof o.rs === 'number' && o.rs > 0 && !UZ.Econ.canAfford(o.rs)) : null, o.en ? h('span.sr', 'de energia') : null) : icon('back', 'cid-seta'));
      const a = [];
      const meet = () => b('Circular e conhecer pessoas', 'Até 2 vezes por dia', () => WorldUI.act(W.meetPeople(poi.id)), { en: C.conhecer, rs: '~R$ 25' });
      const curso = (x, sub) => b(x.nome, sub, () => WorldUI.act(W.study(x.id)), { en: x.energy, rs: x.price });
      switch (poi.type) {
        case 'praca': a.push(b('Treinar freestyle na roda', 'Melhora a habilidade', () => WorldUI.act(W.practice()), { en: C.praticar }), meet()); break;
        case 'casa_show': case 'bar': case 'galpao': case 'rua': case 'vale': case 'galeria': a.push(meet()); break;
        case 'parque': a.push(b('Caminhar e respirar', 'Recupera bem-estar', () => WorldUI.act(W.park(poi.id)), { en: C.parque, rs: 0 })); break;
        case 'escola': UZ.DATA.study.filter((x) => x.where === 'escola').forEach((x) => a.push(curso(x, 'Habilidade'))); break;
        case 'biblioteca': UZ.DATA.study.filter((x) => x.where === 'biblioteca').forEach((x) => a.push(curso(x, 'Habilidade'))); break;
        case 'cultural': UZ.DATA.study.filter((x) => x.where === 'cultural').forEach((x) => a.push(curso(x, 'Habilidade'))); a.push(meet()); break;
        case 'academia': a.push(b('Treinar', (p.academia ? 'Incluído no plano mensal. ' : 'Diária avulsa. ') + 'Recupera bem-estar', () => WorldUI.act(W.gym()), { en: C.academia, rs: p.academia ? 'plano' : 15 }), p.academia ? b('Cancelar plano mensal', 'Hoje você paga R$ 90/mês', () => WorldUI.act(W.toggleGymPlan())) : b('Assinar plano mensal', 'Treino sem pagar diária', () => WorldUI.act(W.toggleGymPlan()), { rs: 'R$ 90/mês' })); break;
        case 'quebrada':
          a.push(b('Pegar um corre', 'Dinheiro alto, risco alto', () => { UZ.TramposUI.open(); UI.vaiAba('trampos', 'corres'); UI.refresh(); }));
          break;
      }
      return a;
    },

  };

  // ===================== MOTOR DO MAPA =====================
  // O nó do mapa é um só e sobrevive aos redesenhos do painel, então zoom e posição nunca se perdem.
  const Mapa = {
    el: null, pts: {}, W: 0, H: 0, k: 1, luz: null,
    monta() {
      if (Mapa.el) return Mapa.el;
      const cam = h('div.cid-pontos');
      const bt = (nome, ic, fn) => h('button', { 'aria-label': nome, title: nome, onclick: fn }, typeof ic === 'string' ? icon(ic) : ic);
      const menos = UI.svgEl('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12h14"/></svg>');
      const el = Mapa.el = h('div.cid-palco', { role: 'group', 'aria-label': 'Mapa de São Paulo. Arraste para mover, use os botões para ampliar.' }, h('div.cid-fundo'), cam,
        h('div.cid-ctl', bt('Ampliar', 'plus', () => Mapa.amplia(1.7)), bt('Afastar', menos, () => Mapa.amplia(1 / 1.7)), bt('Ver sua zona', 'home', () => { const c = Mapa.casa(); Mapa.voa({ z: Math.max(Mapa.v.z, Mapa.zPara(1)), cx: c[0], cy: c[1] }); }), bt('Ver a cidade inteira', 'map', () => Mapa.voa({ z: 1, cx: L / 2, cy: A / 2 }))));
      Object.assign(Mapa, { cam });
      UZ.DATA.pois.forEach((p) => {
        const b = h('button.cid-ponto', { 'data-poi': p.id, onclick: (e) => { WorldUI.go(p.id); if (e.detail === 0) b.focus({ preventScroll: true }); }, onfocus: () => { if (b.matches(':focus-visible')) Mapa.mostra(p); } },
          h('span.cid-selo', icon(UZ.DATA.poiTypes[p.type].icon)), h('span.cid-nome', p.nome));
        Mapa.pts[p.id] = { p, b, nome: b.lastChild }; cam.append(b);
      });
      Mapa.lar = h('div.cid-casa', icon('home'), h('span', 'Sua casa')); cam.append(Mapa.lar);
      Mapa.gestos(el);
      new ResizeObserver(() => { if (el.isConnected) Mapa.aplica(true); }).observe(el);
      return el;
    },
    casa() { return (ZONAS[S().player.zone] || ZONAS.centro).casa; },
    base(minha) {
      const Q = Object.entries(ZONAS);
      const pat = Q.map(([k, z]) => `<pattern id="cidq-${k}" width="132" height="96" patternUnits="userSpaceOnUse" patternTransform="rotate(${z.q[0]}) scale(${z.q[1] * .62})"><g fill="#fff"><path opacity=".05" d="M4 4h36v24H4zM46 4h40v24H46zM4 34h20v26H4zM30 34h56v26H30zM92 50h36v42H92z"/><path opacity=".09" d="M92 4h36v40H92zM4 66h44v26H4z"/><path opacity=".025" d="M54 66h32v26H54z"/></g></pattern>`).join('');
      const corpo = Q.sort((a, b) => (a[0] === minha) - (b[0] === minha)).map(([k, z]) => `<g class="cid-z${k === minha ? ' minha' : ''}"><polygon class="b" points="${z.o}" style="fill:${k === minha ? '#3a0a2e' : z.cor}"/><polygon points="${z.o}" fill="url(#cidq-${k})"/></g>`).join('');
      const nomes = Q.map(([k, z]) => `<text class="cid-zn${k === minha ? ' minha' : ''}" x="${z.t[0]}" y="${z.t[1]}" font-size="${z.t[2]}">${z.n.toUpperCase()}</text>`).join('');
      return `<svg aria-hidden="true"><defs>${pat}<pattern id="cidq-fora" width="132" height="96" patternUnits="userSpaceOnUse" patternTransform="rotate(-14) scale(.8)"><path fill="#fff" opacity=".022" d="M4 4h36v24H4zM46 4h40v24H46zM4 34h20v26H4zM30 34h56v26H30zM92 50h36v42H92zM92 4h36v40H92z"/></pattern><clipPath id="cid-corte">${Q.map(([, z]) => `<polygon points="${z.o}"/>`).join('')}</clipPath></defs>
        <g class="cid-cam"><rect x="-2500" y="-2500" width="6000" height="6000" fill="url(#cidq-fora)"/>${corpo}
        <path class="cid-via" d="${GEO.vias}" clip-path="url(#cid-corte)"/>${GEO.represas.map((r) => `<polygon class="cid-agua" points="${r}"/>`).join('')}<path class="cid-rio-v" d="${pincel(RIOS[0], 22, 11)} ${pincel(RIOS[1], 20, 7)}"/><path class="cid-rio" d="${pincel(RIOS[0], 7.5, 41)} ${pincel(RIOS[1], 6, 97)}"/>${nomes}</g></svg>`;
    },
    /** estado do jogo -> marcadores (sem mexer no enquadramento) */
    atualiza() {
      const st = S(), z = st.player.zone, dia = st.time.day;
      if (Mapa.zona !== z) { Mapa.zona = z; const f = Mapa.el.querySelector('.cid-fundo'); f.innerHTML = Mapa.base(z); Mapa.g = f.querySelector('.cid-cam'); }
      UZ.World.markers().forEach((m) => {
        const o = Mapa.pts[m.poi.id], meu = m.mine.length > 0, sel = WorldUI.sel === m.poi.id;
        const vivo = m.today.some((e) => !e.done) || m.mine.some((e) => e.day === dia);
        o.forte = m.today.length > 0 || meu; o.sel = sel;
        o.fora = !o.forte && !sel && SEM_USO.includes(m.poi.type); o.b.hidden = o.fora; // lugar sem nada para fazer só aparece quando tem rolê ou compromisso
        o.ordem = (sel ? 100 : 0) + (vivo ? 20 : 0) + (meu ? 10 : 0) + (m.today.length ? 5 : 0);
        o.b.className = 'cid-ponto' + (m.today.length ? ' hoje' : '') + (meu ? ' meu' : '') + (vivo ? ' vivo' : '') + (sel ? ' sel' : '') + (Mapa.luz === m.poi.id ? ' luz' : '');
        o.b.style.zIndex = o.ordem;
        o.b.setAttribute('aria-label', m.poi.nome + (m.today.length ? ', rolando hoje: ' + m.today.map((e) => e.nome).join(', ') : '') + (meu ? ', seu compromisso' : ''));
      });
      Mapa.aplica(true);
    },
    acende(id) {
      if (Mapa.luz === id) return;
      if (Mapa.luz) Mapa.pts[Mapa.luz].b.classList.remove('luz');
      Mapa.luz = id; if (id) Mapa.pts[id].b.classList.add('luz');
      if (Mapa.v && Mapa.W) Mapa.nomes();
    },
    zPara(k) { return k / Math.min(Mapa.W / L, Mapa.H / A); },
    prende(v) {
      v.z = U.clamp(v.z, 1, Math.max(1.5, Mapa.zPara(2.6)));
      const k = Math.min(Mapa.W / L, Mapa.H / A) * v.z, x = (t, tam) => { const s = tam / 2 / k, f = 40 / k; return t * k <= tam + 1 ? null : [s - f, t - s + f]; };
      const lx = x(L, Mapa.W), ly = x(A, Mapa.H);
      v.cx = lx ? U.clamp(v.cx, lx[0], lx[1]) : estreito() ? (Mapa.W / 2 - 8) / k : L / 2; v.cy = ly ? U.clamp(v.cy, ly[0], ly[1]) : A / 2;
      return v;
    },
    aplica(mede) {
      if (mede) {
        const w = Mapa.el.clientWidth, a = Mapa.el.clientHeight; if (!w || !a) return;
        const antes = Mapa.k; const tinha = Mapa.W; Mapa.W = w; Mapa.H = estreito() ? a - 34 : a; // no celular a legenda cobre o pé do mapa
        const cobre = estreito() ? Math.max(w / L, Mapa.H / A) / Math.min(w / L, Mapa.H / A) : 1;
        if (!Mapa.v) { const c = Mapa.casa(); Mapa.v = { z: cobre, cx: c[0], cy: c[1] }; }
        else if (tinha && (tinha !== w)) Mapa.v.z = Mapa.v.z > 1.02 ? Mapa.zPara(antes) : cobre;
      }
      const v = Mapa.prende(Mapa.v), k = Mapa.k = Math.min(Mapa.W / L, Mapa.H / A) * v.z;
      const X = Mapa.X = (x) => (x - v.cx) * k + Mapa.W / 2, Y = Mapa.Y = (y) => (y - v.cy) * k + Mapa.H / 2;
      Mapa.g.setAttribute('transform', `translate(${X(0).toFixed(2)} ${Y(0).toFixed(2)}) scale(${k.toFixed(4)})`);
      const mini = U.clamp(k / .36, .55, 1), n = U.clamp(23 * k, 11, 36) * mini; Mapa.n = n; Mapa.f = U.clamp(38 * k, 32, 46) * mini; // cidade inteira no celular: marcas menores
      Mapa.el.style.setProperty('--n', n.toFixed(1) + 'px'); Mapa.el.style.setProperty('--f', Mapa.f.toFixed(1) + 'px');
      Mapa.el.classList.toggle('longe', n < 19); Mapa.el.classList.toggle('perto', k > 1.5);
      for (const id in Mapa.pts) { const o = Mapa.pts[id]; o.x = X(o.p.x); o.y = Y(o.p.y); o.b.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px)`; }
      const c = Mapa.casa(); Mapa.lar.style.transform = `translate(${X(c[0]).toFixed(1)}px, ${Y(c[1]).toFixed(1)}px) scale(${mini.toFixed(2)})`;
      const ct = Mapa.el.querySelectorAll('.cid-ctl button'); ct[1].disabled = v.z <= 1.01; ct[0].disabled = v.z >= Mapa.zPara(2.58);
      Mapa.nomes();
    },
    /** nomes sem sobreposição: tenta embaixo, em cima, direita, esquerda; se não couber, some (aparece no toque/hover) */
    nomes() {
      const todos = Object.values(Mapa.pts), ocup = todos.filter((o) => o.forte || o.sel).map((o) => { const r = (o.sel ? Mapa.f * 1.25 : Mapa.f) / 2; return [o.x - r, o.y - r, o.x + r, o.y + r, o]; });
      const lx = Mapa.X(Mapa.casa()[0]), ly = Mapa.Y(Mapa.casa()[1]); ocup.push([lx - 18, ly - 18, lx + 90, ly + 18, null]);
      ocup.push(estreito() ? [Mapa.W - 196, 0, Mapa.W, 60, null] : [Mapa.W - 64, Mapa.H - 214, Mapa.W, Mapa.H, null]); // botões
      for (const k in ZONAS) { const [x, y, c] = ZONAS[k].t, m = ZONAS[k].n.length * c * .4; ocup.push([Mapa.X(x - m), Mapa.Y(y - c * .75), Mapa.X(x + m), Mapa.Y(y), null]); } // nome da zona fica livre
      const pede = (o) => o.sel || o.p.id === Mapa.luz || o.forte || Mapa.k > 1.5;
      todos.sort((a, b) => (b.p.id === Mapa.luz) - (a.p.id === Mapa.luz) || b.ordem - a.ordem).forEach((o) => {
        let lado = '';
        if (!o.fora && pede(o) && o.x > -40 && o.x < Mapa.W + 40 && o.y > -40 && o.y < Mapa.H + 40) {
          if (!o.lw) o.lw = o.nome.offsetWidth;
          const sel = o.sel || o.p.id === Mapa.luz, w = o.lw * (sel ? 1.12 : 1) + 4, a = sel ? 30 : 24, r = (o.sel ? Mapa.f * 1.25 : o.forte ? Mapa.f : Mapa.n) / 2 + 5;
          const op = { b: [o.x - w / 2, o.y + r, o.x + w / 2, o.y + r + a], c: [o.x - w / 2, o.y - r - a, o.x + w / 2, o.y - r], d: [o.x + r, o.y - a / 2, o.x + r + w, o.y + a / 2], e: [o.x - r - w, o.y - a / 2, o.x - r, o.y + a / 2] };
          for (const q in op) { const R = op[q]; if (R[0] < 2 || R[2] > Mapa.W - 2 || R[1] < 2 || R[3] > Mapa.H - 2) continue; if (ocup.some((z) => z[4] !== o && z[0] < R[2] && z[2] > R[0] && z[1] < R[3] && z[3] > R[1])) continue; lado = q; ocup.push(R.concat(null)); break; }
          if (!lado && sel) lado = o.x > Mapa.W * .6 ? 'e' : o.x < Mapa.W * .4 ? 'd' : 'b';
        }
        o.nome.dataset.lado = lado;
      });
    },
    voa(alvo) {
      cancelAnimationFrame(Mapa.raf);
      const a = Object.assign({}, Mapa.v), b = Mapa.prende(Object.assign({}, a, alvo));
      if (calmo()) { Mapa.v = b; return Mapa.aplica(); }
      const t0 = performance.now();
      const passo = (t) => {
        const q = U.clamp((t - t0) / 460, 0, 1), e = 1 - Math.pow(1 - q, 4);
        Mapa.v = { z: a.z * Math.pow(b.z / a.z, e), cx: a.cx + (b.cx - a.cx) * e, cy: a.cy + (b.cy - a.cy) * e };
        Mapa.aplica(); if (q < 1) Mapa.raf = requestAnimationFrame(passo);
      };
      Mapa.raf = requestAnimationFrame(passo);
    },
    amplia(f) { const c = Mapa.casa(), inteira = f > 1 && Mapa.v.z <= 1.01; Mapa.voa(Object.assign({ z: Mapa.v.z * f }, inteira ? { cx: c[0], cy: c[1] } : null)); },
    mostra(p) { const m = 50, x = Mapa.X(p.x), y = Mapa.Y(p.y); if (x < m || y < m || x > Mapa.W - m || y > Mapa.H - m) Mapa.voa({ cx: p.x, cy: p.y }); },
    /** centraliza um lugar no mapa */
    foca(id, perto) {
      const p = UZ.World.poi(id);
      const z = Math.max(Mapa.v.z, Mapa.zPara(estreito() ? 1 : perto ? 1.15 : .1));
      if (!estreito() && !perto && Mapa.v.z <= 1.01) return Mapa.aplica();
      Mapa.voa({ z, cx: p.x, cy: p.y });
    },
    perto(x, y, raio) { let m = null, d = raio; for (const id in Mapa.pts) { const o = Mapa.pts[id]; if (o.fora) continue; const q = Math.hypot(o.x - x, o.y - y) - (o.forte || o.sel ? 8 : 0); if (q < d) { d = q; m = id; } } return m; },
    gestos(el) {
      const dedos = new Map(); let andou = false, dist = 0;
      const pos = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const emTorno = (f, x, y) => { // amplia mantendo o ponto (x, y) parado
        const v = Mapa.v, wx = (x - Mapa.W / 2) / Mapa.k + v.cx, wy = (y - Mapa.H / 2) / Mapa.k + v.cy, z = U.clamp(v.z * f, 1, Math.max(1.5, Mapa.zPara(2.6))), k = Mapa.k * z / v.z;
        Mapa.v = { z, cx: wx - (x - Mapa.W / 2) / k, cy: wy - (y - Mapa.H / 2) / k }; Mapa.aplica();
      };
      el.addEventListener('pointerdown', (e) => {
        if (e.button || e.target.closest('.cid-ctl')) return;
        cancelAnimationFrame(Mapa.raf); dedos.set(e.pointerId, pos(e)); if (dedos.size === 1) andou = false; else andou = true;
        try { el.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro sintético */ }
        dist = 0;
      });
      el.addEventListener('pointermove', (e) => {
        const p = pos(e), a = dedos.get(e.pointerId);
        if (!a) { if (e.pointerType === 'mouse') { const id = e.target.closest('.cid-ctl') ? null : Mapa.perto(p[0], p[1], 24); Mapa.acende(id); el.classList.toggle('mira', !!id); } return; }
        const dx = p[0] - a[0], dy = p[1] - a[1];
        if (!andou && Math.hypot(dx, dy) < 7) return;
        andou = true; dedos.set(e.pointerId, p); el.classList.add('pega');
        const v = Mapa.v, n = dedos.size;
        v.cx -= dx / Mapa.k / n; v.cy -= dy / Mapa.k / n;
        Mapa.aplica();
        if (n === 2) { const [q, r] = [...dedos.values()], d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (dist) emTorno(d / dist, (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); dist = d; }
      });
      const fim = (e) => {
        if (!dedos.has(e.pointerId)) return;
        const p = pos(e); dedos.delete(e.pointerId); dist = 0;
        if (!dedos.size) el.classList.remove('pega');
        if (e.type !== 'pointerup' || andou || dedos.size) return;
        const id = Mapa.perto(p[0], p[1], e.pointerType === 'mouse' ? 24 : 32);
        if (id) { UZ.Audio.sfx('click'); if (id !== WorldUI.sel) WorldUI.go(id); } else if (WorldUI.sel) WorldUI.fecha();
      };
      el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
      el.addEventListener('pointerleave', () => { if (!dedos.size) { Mapa.acende(null); el.classList.remove('mira'); } });
      el.addEventListener('dblclick', (e) => { const p = pos(e); if (!e.target.closest('.cid-ctl') && !Mapa.perto(p[0], p[1], 24)) emTorno(1.7, p[0], p[1]); });
      el.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); emTorno(Math.exp(-e.deltaY / (e.ctrlKey ? 180 : 420)), p[0], p[1]); }, { passive: false });
    },
  };
  // girar o aparelho ou mudar a janela troca a ficha de lugar
  let era = estreito();
  window.addEventListener('resize', () => { if (era !== estreito()) { era = estreito(); if (WorldUI.aberto()) WorldUI.panel.draw(); } });

  WorldUI.Mapa = Mapa;
  UZ.WorldUI = WorldUI;
})(typeof window !== 'undefined' ? window : globalThis);
