/* UNDERZ — acontecimentos: executar compromissos, avançar o tempo, decisões pendentes, resultados e abrir notificações. Estende UZ.Hub. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const Hub = UZ.Hub, S0 = () => UZ.S();
  // o que está na frente do jogador agora: nada mais pode abrir por cima
  let inMinigame = false, eventOpen = false, resultOpen = false, passando = null, resumoGuardado = null;

  // categoria do evento -> nome, ícone e cena (css/acontecimentos.css: .dec-<cena>)
  const CAT = {
    familia: ['Família', 'home', 'papo'], amor: ['Amor', 'heart', 'papo'], amizade: ['Amizade', 'users', 'papo'],
    financeiro: ['Dinheiro', 'money', 'grana'], dinheiro: ['Dinheiro', 'money', 'grana'], negocio: ['Negócios', 'chart', 'grana'],
    viagem: ['Viagem', 'eye', 'papo'], saude: ['Saúde', 'flame', 'risco'], ilicito: ['Risco', 'risco', 'risco'], rival: ['Rivalidade', 'soco', 'treta'],
    carreira: ['Carreira', 'star', 'palco'], musica: ['Música', 'music', 'palco'], midia: ['Mídia', 'news', 'palco'], mob: ['MOB', 'feat', 'palco'],
  };
  const calmo = () => 'calmo' in document.documentElement.dataset || (G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sinal = (v, txt) => (v > 0 ? '+' : '') + txt;

  // ---------- ganhos e perdas ----------
  const ATTR = { resp: 'Respeito', pop: 'Popularidade', well: 'Bem-estar', skill: 'Habilidade' };
  /** retrato dos números do jogador; use antes e depois de uma ação */
  function medir() {
    const p = UZ.S().player, m = { money: p.money, fans: p.fans, buzz: p.buzz || 0 };
    Object.keys(ATTR).forEach((k) => { m[k] = p.attrs[k]; });
    return m;
  }
  /** diferença entre dois retratos -> [{n: nome, v: texto, bom}] */
  function diferenca(a, b) {
    const out = [], poe = (n, d, v) => out.push({ n, v: sinal(d, v), bom: d > 0 });
    const dm = Math.round(b.money - a.money), df = Math.round(b.fans - a.fans);
    if (dm) poe('Dinheiro', dm, U.money(dm));
    if (df) poe('Seguidores', df, U.num(df));
    Object.keys(ATTR).forEach((k) => { const d = U.round(b[k] - a[k], 1); if (Math.abs(d) >= 0.1) poe(ATTR[k], d, String(d).replace('.', ',')); });
    const hy = U.round(b.buzz - a.buzz, 1); if (Math.abs(hy) >= 0.1) poe('Hype', hy, String(hy).replace('.', ','));
    return out;
  }
  // o motor devolve "Respeito +1 · Seguidores +30 · Fulano: Confiança → Afinidade. Frase": separa números da história, sem perder nada
  const NIVEIS = UZ.Rel.NEG.slice(1).reverse().concat(UZ.Rel.POS); // do pior ao melhor, sempre os mesmos nomes do sistema
  const NV = NIVEIS.slice().sort((a, b) => b.length - a.length).join('|');
  const NUM = 'Respeito|Popularidade|Bem-estar|Habilidade|Seguidores|Energia|Hype';
  const RX = {
    corte: new RegExp(`([.!?]) (?=(?:${NUM}) [+-]?\\d|[+-]\\s?R\\$)`, 'g'), // sem lookbehind: Safari antigo não entende
    num: new RegExp(`^(${NUM}) ([+-]?\\d+(?:[.,]\\d+)?)([\\s\\S]*)$`),
    grana: /^([+-]?\s?R\$\s?-?\d[\d.]*(?:,\d+)?)([\s\S]*)$/,
    rel: new RegExp(`^([^:.!?]{1,40}): (?:(${NV}) → (${NV})|relação (melhorou|piorou))([\\s\\S]*)$`),
  };
  function lerDesfecho(texto) {
    const saldo = [], fala = [];
    const sobra = (s) => { s = s.replace(/^[\s.·]+/, '').trim(); if (!s) return; s = s[0].toUpperCase() + s.slice(1); fala.push(/[.!?…"”)]$/.test(s) ? s : s + '.'); };
    String(texto || '').replace(RX.corte, '$1 · ').split(' · ').forEach((ped) => {
      let m;
      if ((m = ped.match(RX.num))) { const v = parseFloat(m[2].replace(',', '.')); if (v) saldo.push({ n: m[1], v: m[2].replace('.', ','), bom: v > 0 }); sobra(m[3]); }
      else if ((m = ped.match(RX.grana))) { saldo.push({ n: 'Dinheiro', v: m[1], bom: !m[1].includes('-') }); sobra(m[2]); }
      else if ((m = ped.match(RX.rel))) { saldo.push({ n: m[1], v: m[4] ? (m[4] === 'melhorou' ? 'Mais perto' : 'Mais longe') : `${m[2]} → ${m[3]}`, bom: m[4] ? m[4] === 'melhorou' : NIVEIS.indexOf(m[3]) > NIVEIS.indexOf(m[2]), gente: true }); sobra(m[5]); }
      else sobra(ped);
    });
    return { saldo, fala: fala.join(' ') };
  }
  function saldoEl(list) {
    if (!list || !list.length) return null;
    const col = (t, l, cls) => (l.length ? h('div.res-col.' + cls, h('h3', t), h('ul', l.map((x) => h('li' + (x.gente ? '.gente' : ''), h('b.mono', x.v), h('span', x.n))))) : null);
    return h('div.res-saldo', col('Ganhou', list.filter((x) => x.bom), 'mais'), col('Perdeu', list.filter((x) => !x.bom), 'menos'));
  }

  // ---------- quem está na cena ----------
  function elenco(ctx) {
    const S = UZ.S(), vistos = [];
    ['npc', 'np', 'm', 'f', 'pai', 'r', 'a', 'b', 'from', 'to'].forEach((k) => { const id = ctx && ctx[k]; if (typeof id === 'string' && S.chars[id] && !vistos.includes(id)) vistos.push(id); });
    return vistos.slice(0, 2).map((id) => S.chars[id]);
  }
  function papel(c) {
    const r = UZ.Rel.get(c.id), nivel = r ? UZ.Rel.label(UZ.Rel.level(c.id)) : '';
    if (r && r.dating) return 'Seu par';
    const quem = UZ.Equipe.papel(c) || c.sub || (c.art ? 'artista' : '');
    return [quem && quem[0].toUpperCase() + quem.slice(1), nivel].filter(Boolean).join(' • ');
  }
  function cena(gente, ic) {
    if (!gente.length) return h('div.dec-quem.sem', h('div.dec-simbolo', icon(ic)));
    return h('div.dec-quem' + (gente.length > 1 ? '.dupla' : ''), gente.map((c) => h('figure.dec-pessoa',
      h('div.dec-foto', c.look ? h('div.dec-rosto', { html: UZ.Art.avatar(c.look, {}) }) : h('b.dec-inicial.disp', (c.nome || '?')[0])),
      h('figcaption', h('b', c.nome), h('span', papel(c))))));
  }
  // "Consertar a tela (R$ 380)" -> texto e custo separados
  function custo(t) { const m = String(t).match(/^(.*\S)\s*\(([^()]*(?:R\$|energia)[^()]*)\)$/); return m && m[2].length <= 16 ? [m[1], m[2]] : [t, '']; }
  const opcao = (t, sub, attrs, cls = '') => { const [nome, preco] = custo(t); return h('button.dec-op' + cls, attrs, h('span.dec-op-t', nome, sub ? h('small', sub) : null), preco ? h('b.dec-op-preco.mono', preco) : null); };
  // evita que o toque que avançou o dia escolha sem querer
  const guarda = () => { const t0 = Date.now(); return (fn) => () => { if (Date.now() - t0 > 380) fn(); }; };

  Object.assign(Hub, {
    medir, diferenca, saldoEl,

    /** linha de compromisso. ao(): chamado quando o jogador vai ou desmarca (ex.: fechar o modal do dia) */
    commitItem(e, isToday, ao = () => {}) {
      const K = UZ.Time.KIND[e.kind] || { icon: 'cal', nome: '' };
      const com = e.data && e.data.with && e.data.with.length ? 'com ' + e.data.with.map(UZ.Chars.name).join(', ') : '';
      const det = [e.where ? UZ.World.poi(e.where).nome : '', com, e.energy ? `${e.energy} energia` : '', e.auto ? 'automático' : '', e.optional ? 'opcional' : ''].filter(Boolean).join(' • ');
      const it = h('div.age-comp' + (isToday ? '.hoje' : ''),
        h('div.age-data', isToday ? [h('b.disp', 'Hoje'), h('span', U.fmtDate(e.day, { short: true }))] : [h('b.mono', String(U.dom(e.day)).padStart(2, '0')), h('span', `${U.dname(e.day)}, ${U.mname(e.day)}`)]),
        h('div.age-info', h('b', icon(K.icon), e.title), h('span', det), e.kind === 'show' ? UZ.PalcoUI.pede(e) : null));
      if (isToday && !e.auto) {
        const chk = UZ.Game.canDo(e.id);
        it.append(h('button.btn.sm.red' + (chk.ok ? '' : '.off'), { onclick: () => { if (!chk.ok) { UI.toast(chk.msg, 'bad'); return Hub.checkPending(); } ao(); Hub.runCommitment(e.id); } }, 'Ir agora'));
        if (!chk.ok) it.append(h('p.age-aviso', chk.msg));
      } else if (!e.auto && e.kind !== 'premiacao') {
        it.append(h('button.age-x', { 'aria-label': 'Desmarcar ' + e.title, title: 'Desmarcar', onclick: () => UI.ask('Desmarcar compromisso?', `"${e.title}". Desmarcar com menos de 3 dias de antecedência tem consequências maiores.`, () => { UI.res(UZ.Time.cancel(e.id)); ao(); }, { danger: true, yes: 'Desmarcar', no: 'Manter' }) }, icon('close'), h('span', 'Desmarcar')));
      }
      return it;
    },

    // executa um compromisso (com minigame quando houver)
    runCommitment(id) {
      // show e evento próprio passam antes pela preparação; desistir ali não gasta nada
      const pre = UZ.Game.entry(id), chk = UZ.Game.canDo(id);
      if (pre && chk.ok && pre.kind === 'show') return UZ.PalcoUI.preparar({ titulo: pre.title.replace(/^Show: /, ''), entry: pre, crowd: pre.data.crowd || 50, fee: pre.data.fee }, (prep) => { pre.data.prep = prep; Hub.executar(id); });
      if (pre && chk.ok && pre.kind === 'evento') { const ev = S0().ownEvents.find((x) => x.id === pre.ref); if (ev) return UZ.PalcoUI.preparar({ titulo: ev.nome, entry: { id: pre.id, day: pre.day, data: { tier: 2 } }, crowd: ev.expected, soMusica: true }, (prep) => { ev.set = prep.set; Hub.executar(id); }); }
      Hub.executar(id);
    },
    executar(id) {
      const pre = UZ.Game.entry(id), chk = UZ.Game.canDo(id);
      if (pre && chk.ok && ['show', 'evento', 'batalha', 'role'].includes(pre.kind)) return UZ.ItensUI.antes(pre.title, pre.energy || 0, () => Hub.comecar(id));
      Hub.comecar(id);
    },
    comecar(id) {
      const b = UZ.Game.begin(id);
      if (!b.ok) return UI.toast(b.msg, 'bad');
      const done = (result) => {
        inMinigame = false;
        Hub.concluir(id, b.e, result);
      };
      if (b.mg && UZ.MG && UZ.MG[b.mg]) {
        inMinigame = true;
        UZ.MG[b.mg](b.setup, done);
      } else done(null);
    },
    concluir(id, e, result) {
      const antes = medir();
      resultOpen = true; // decisões que nascerem do resultado esperam ele fechar
      try {
        const r = UZ.Game.complete(id, result);
        Hub.resultModal(e.title, r, { kind: e.kind, res: e.res, luta: e.kind === 'confronto' ? result : null, saldo: diferenca(antes, medir()) });
      } catch (err) { resultOpen = false; throw err; }
      UI.refresh();
    },
    /** carimbo do resultado: só o que os dados dizem */
    veredito(r, op = {}) {
      const x = (r && r.r) || {}, res = op.res || {};
      if (r && r.ok === false) return ['Não rolou', 'derrota'];
      if (op.luta) return op.luta.fled ? ['Saiu fora', 'neutro'] : op.luta.win ? ['Levou a melhor', 'vitoria'] : ['Levou a pior', 'derrota'];
      if (x.won != null) return x.won >= 3 || res.good ? ['Campeã(o)', 'gloria'] : [['Caiu na 1ª', 'derrota'], ['Caiu na semi', 'neutro'], ['Vice', 'vitoria']][x.won];
      if (x.final != null) return x.final >= 82 ? ['Explodiu', 'gloria'] : x.final >= 66 ? ['Curtiram', 'vitoria'] : x.final >= 46 ? ['Morno', 'neutro'] : ['Noite difícil', 'derrota'];
      if (op.kind === 'premiacao') return res.good ? ['Levou o prêmio', 'gloria'] : ['Não foi hoje', 'neutro'];
      if (op.kind === 'evento' && r) return r.profit > 0 ? ['Deu lucro', 'vitoria'] : r.profit < 0 ? ['Prejuízo', 'derrota'] : ['Empatou', 'neutro'];
      if (res.bad) return ['Deu ruim', 'derrota'];
      return [{ gravacao: 'Gravado', feat: 'Gravado', publicidade: 'Gravado', encontro: 'Rolou', role: 'Rolou' }[op.kind] || 'Feito', 'vitoria'];
    },
    /** r: {ok,msg,r?}. op (opcional): { kind, res, luta, saldo } */
    resultModal(title, r, op = {}) {
      const [selo, tom] = Hub.veredito(r, op), x = (r && r.r) || {};
      let saldo = op.saldo || [];
      if (!op.saldo && x.fans) saldo = [{ n: 'Seguidores', v: sinal(x.fans, U.num(x.fans)), bom: x.fans > 0 }];
      resultOpen = true;
      UI.modal((box, close) => {
        const ir = guarda();
        box.append(
          h('div.res-topo', h('h2.res-selo', selo), x.final != null ? h('div.res-nota', h('b.mono', Math.round(x.final)), h('span', 'nota')) : null),
          h('div.res-corpo', h('h3', title), h('p.lead', (r && r.msg) || 'Concluído.'), saldoEl(saldo)),
          h('div.res-pe', h('button.btn.big.block' + (tom === 'derrota' ? '.ink' : '.red'), { onclick: ir(close) }, 'Continuar')));
      }, { cls: `res.res-${tom}`, onClose: () => { resultOpen = false; Hub.checkPending(); } });
      UZ.Audio.sfx(tom === 'derrota' ? 'bad' : 'good');
    },

    // ---------- tempo ----------
    advance(mode, opt = {}) {
      const S = UZ.S();
      if (S.pending.length) return Hub.checkPending();
      const today = UZ.Time.today().filter((e) => !e.auto && e.status === 'pendente');
      if (today.length && !opt.force) {
        UI.modal((box, close) => {
          box.append(h('h2', 'Compromisso hoje'),
            h('div.dec-texto', h('p', `Você tem: ${today.map((e) => e.title).join(', ')}. Se avançar, conta como falta.`)),
            h('div.dec-ops', today.map((e) => opcao('Ir agora: ' + e.title, '', { onclick: () => { close(); Hub.runCommitment(e.id); } }, '.forte')),
              opcao('Avançar mesmo assim (faltar)', '', { onclick: () => { close(); Hub.advance(mode, { force: true }); } }),
              opcao('Voltar', '', { onclick: close }, '.leve')));
        }, { cls: 'dec.dec-risco.dec-curta' });
        return;
      }
      const de = S.time.day, solta = Hub.segurar();
      const r = UZ.Game.advance(mode, { force: true, days: 7 });
      if (!r.ok) { solta(); UI.toast(r.msg, 'bad'); return Hub.checkPending(); }
      UZ.Audio.sfx('day');
      const bits = [];
      if (r.days > 1) bits.push(`${r.days} dias se passaram.`);
      if (r.delta.money) bits.push(sinal(r.delta.money, U.money(r.delta.money)));
      if (r.delta.fans) bits.push(`${sinal(r.delta.fans, U.num(r.delta.fans))} seguidores`);
      const resumo = [U.fmtDate(S.time.day), bits.join(' • ')].filter(Boolean).join('. ');
      UI.refresh();
      Hub.passarDia(de, r, () => {
        solta();
        // com decisão na tela, o resumo espera ela acabar
        if (S.pending.length) resumoGuardado = resumo; else UI.toast(resumo, 'good');
        if (r.delta.teto) UI.toast(r.delta.teto, 'bad');
        Hub.checkPending();
      });
    },
    /** impede decisões de abrirem durante a passagem do dia; devolve a função que solta */
    segurar() { const eu = {}; passando = eu; return () => { if (passando === eu) passando = null; }; },
    /** transição do dia: 0,8s, um toque ou tecla pula, não intercepta cliques. fim() sempre roda, uma vez */
    passarDia(de, r, fim) {
      if (calmo()) return fim();
      const S = UZ.S(), ate = S.time.day, n = h('b.dia-passa-n.disp', U.full(r.days > 1 ? de + 1 : ate + 1));
      const d = (v, t) => (v ? h('span' + (v > 0 ? '.mais' : '.menos'), t) : null);
      const el = h('div.dia-passa' + (ate >= 999 ? '.longo' : ''), { 'aria-hidden': 'true' },
        h('div.dia-passa-faixa'),
        h('div.dia-passa-meio', h('div.dia-passa-linha', h('span.disp', 'Dia'), n), h('div.dia-passa-data.mono', U.fmtDateLong(ate)),
          h('div.dia-passa-saldo.mono', d(r.delta.money, sinal(r.delta.money, U.money(r.delta.money))), d(r.delta.fans, `${sinal(r.delta.fans, U.num(r.delta.fans))} seguidores`))));
      let acabou = false, conta = 0;
      const tchau = () => {
        if (acabou) return; acabou = true;
        clearTimeout(tempo); clearInterval(conta);
        document.removeEventListener('pointerdown', tchau, true); document.removeEventListener('keydown', tchau, true);
        el.remove(); fim();
      };
      const tempo = setTimeout(tchau, 800);
      if (r.days > 1) { let i = 0; const passos = Math.min(r.days, 9); conta = setInterval(() => { i++; n.textContent = U.full(Math.round(de + 1 + ((ate - de) * i) / passos)); if (i >= passos) clearInterval(conta); }, 380 / passos); }
      document.addEventListener('pointerdown', tchau, true); document.addEventListener('keydown', tchau, true);
      document.body.append(el);
    },

    // ---------- decisões pendentes ----------
    checkPending() {
      const S = UZ.S();
      if (!S || inMinigame || eventOpen || resultOpen || passando || Hub.hold) return;
      if (S.pending.length) return Hub.eventModal(S.pending[0]);
      if (resumoGuardado) { UI.toast(resumoGuardado, 'good'); resumoGuardado = null; }
      UZ.Dica.confere();
    },
    eventModal(inst) {
      eventOpen = true;
      UZ.Audio.sfx('event');
      const S = UZ.S(), t = UZ.Events.get(inst.id) || {};
      const [nome, ic, tipo] = CAT[t.cat] || ['Acontecimento', 'bolt', 'palco'];
      const gente = elenco(inst.ctx), ir = guarda();
      const cabeca = () => h('header.dec-cab', h('span.dec-cat.mono', icon(ic), nome), h('h2', inst.title));
      UI.modal((box, close) => {
        const pinta = (...meio) => box.replaceChildren(cena(gente, ic), h('div.dec-corpo', cabeca(), ...meio.filter(Boolean)));
        const escolher = (c) => {
          const out = UZ.Events.choose(inst.iid, c.i);
          UZ.Attr.recalc();
          const d = lerDesfecho((out && out.text) || 'Feito.');
          const go = h('button.btn.big.red.dec-segue', { onclick: () => {
            close();
            if (out && out.minigame) {
              const e = UZ.Game.eventMinigame(out.minigame);
              if (e) { inMinigame = true; UZ.MG.fight(e.data, (r) => { inMinigame = false; Hub.concluir(e.id, e, r); }); }
            }
            if (out && out.projeto) UZ.CareerUI.projeto(out.projeto);
          } }, out && out.minigame ? 'Encarar' : 'Continuar');
          const ganhou = d.saldo.filter((x) => x.bom).length, perdeu = d.saldo.length - ganhou;
          box.classList.add('dec-fim', perdeu > ganhou ? 'pesou' : 'valeu');
          pinta(h('p.dec-feito', h('span.sr', 'Você escolheu: '), icon('check'), custo(c.t)[0]), d.fala ? h('div.dec-texto', h('p', d.fala)) : null, saldoEl(d.saldo), go);
          box.scrollTop = 0;
          go.focus({ preventScroll: true });
          UZ.Audio.sfx('click');
          UZ.Game.save();
          UI.refresh();
        };
        const ops = UZ.Events.choicesOf(inst).map((c) => opcao(c.t, c.ok ? c.hint : c.why, {
          'aria-disabled': c.ok ? null : 'true', onclick: ir(() => (c.ok ? escolher(c) : UI.toast(c.why, 'bad'))),
        }, c.ok ? '' : '.off'));
        // evento que não existe mais (save antigo): deixa seguir em vez de prender
        if (!ops.length) ops.push(opcao('Continuar', '', { onclick: () => { S.pending = S.pending.filter((p) => p.iid !== inst.iid); close(); UI.refresh(); } }));
        pinta(h('div.dec-texto', h('p', inst.text)), h('div.dec-ops', ops));
      }, { cls: `dec.dec-${tipo}`, locked: true, onClose: () => { eventOpen = false; setTimeout(Hub.checkPending, 150); } });
    },

    openNote(n) {
      if (n.go === 'bem') { UI.vaiAba('evolucao', 'bem'); return UZ.EvolucaoUI.open(); }
      if (n.offer) return UZ.CareerUI.open('propostas');
      if (n.char) return UZ.Phone.open('zap', { chat: n.char });
      const map = { musicton: 'musicton', youclip: 'youclip', noticias: 'noticias', zap: 'zap', socialgram: 'socialgram' };
      if (map[n.app]) return UZ.Phone.open(map[n.app]);
      if (n.app === 'sistema') return UZ.ConquistasUI.open();
      if (n.app === 'carreira') return UZ.CareerUI.open();
      if (n.app === 'agenda') return UZ.AgendaUI.open();
      UI.refresh();
    },
  });

  // peças do kit que aparecem de repente: já ficam no cache
  setTimeout(() => ['fala_branco', 'grito', 'modal_alerta', 'cartao_info', 'claro', 'moldura_retrato', 'quadrado', 'halftone_roxo', 'bordas_pichadas', 'cartaz_rasgado', 'nevoa_magenta', 'interruptor_on', 'interruptor_off', 'seta_esquerda', 'seta_direita', 'respingos_brancos'].forEach((n) => { new Image().src = `assets/ui/${n}.webp`; }), 1500);

  ['pending', 'energy', 'cal'].forEach((e) => UZ.bus.on(e, () => setTimeout(Hub.checkPending, e === 'pending' ? 200 : 600)));
})(typeof window !== 'undefined' ? window : globalThis);
