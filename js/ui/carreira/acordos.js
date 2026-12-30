/* UNDERZ — SUA CARREIRA: propostas, gravadoras, MOB, negócios e equipe.
 * As telas leem dos managers a cada desenho. O objeto `R` só guarda rascunho de
 * formulário e seleção (nunca regra), para nada se perder quando o painel redesenha.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const CareerUI = UZ.CareerUI;
  const KIND = { gravadora: 'Gravadora', produtora: 'Produtora', selo: 'Selo' };
  const VIBES = ['rua', 'consciente', 'festa', 'arte', 'comercial'];
  const ROLES = { empresario: 'Empresários', beatmaker: 'Beatmakers', engenheiro: 'Engenheiros de mix', videomaker: 'Videomakers', designer: 'Designers', dj: 'DJs' };

  // ---------- rascunhos ----------
  let R = {};
  const rasc = () => (R.st === S() ? R : (R = { st: S(), marca: '', prod: '', mob: '', vibe: 'rua', drop: null, ev: null }));

  // ---------- peças comuns ----------
  const act = (r) => { UI.res(r); UZ.Game.save(); return r; };
  const plural = (n, um, varios) => `${U.full(n)} ${n === 1 ? um : varios}`;
  const dias = (n) => plural(n, 'dia', 'dias');
  const pc = (v) => Math.round(v * 100) + '%';
  const vezes = (v) => String(v).replace('.', ',') + 'x';
  const data = (d) => U.fmtDate(d);
  const dia = (d) => U.fmtDate(d, { short: true });
  function rosto(c, cls) {
    const p = S().player;
    const eu = c === 'player';
    return h('span.aco-rosto' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', html: eu ? UZ.Art.avatar(p.look, UZ.Art.outfit(p)) : UZ.Art.avatar(c.look) });
  }
  const sigla = (nome) => h('span.aco-sigla', { 'aria-hidden': 'true' }, nome.split(/\s+/).filter((x) => x.length > 2 || /\d/.test(x)).slice(0, 2).map((x) => x[0]).join(''));
  const barra = (v, max, cls) => h('span.aco-barra' + (cls ? '.' + cls : ''), h('i', { style: { transform: `scaleX(${U.clamp(max ? v / max : 1, 0, 1)})` } }));
  /** um requisito por linha: quanto você tem, quanto pede e quanto falta */
  function medidor(req) {
    const p = S().player;
    return h('ul.aco-req', Object.keys(req || {}).filter((k) => req[k]).map((k) => {
      const tem = k === 'money' ? p.money : p.attrs[k], pede = req[k], ok = tem >= pede;
      const f = k === 'money' ? U.money : (v) => String(Math.floor(v));
      return h('li' + (ok ? '.ok' : ''),
        h('span.aco-req-n', ok ? icon('check') : null, k === 'money' ? 'Dinheiro' : UZ.Attr.LABELS[k]),
        h('span.aco-req-v', h('b', f(tem)), ` de ${f(pede)}`),
        barra(Math.max(0, tem), pede, ok ? 'ok' : ''),
        h('span.aco-req-f', ok ? 'Cumprido' : `Falta ${k === 'money' ? U.money(Math.ceil(pede - tem)) : Math.ceil(pede - Math.floor(tem))}`));
    }));
  }
  const dado = (k, v, cls) => h('div.aco-dado' + (cls ? '.' + cls : ''), h('dt', k), h('dd', v));
  const dados = (...l) => h('dl.aco-dados', l.filter(Boolean));
  const aviso = (t, tom) => h('p.aco-aviso' + (tom ? '.' + tom : ''), icon('risco'), h('span', t));
  const dito = (o) => o.text.replace(/\s—\s/g, ', ');
  /** campo numérico com − e + de toque */
  function passo(rotulo, o) {
    const inp = h('input', { type: 'number', inputmode: 'numeric', min: String(o.min), step: String(o.step || 1), value: String(o.v), oninput: () => o.on(+inp.value || 0) });
    const anda = (s) => { inp.value = String(Math.max(o.min, (+inp.value || 0) + s * o.pulo)); o.on(+inp.value); };
    return Object.assign(h('div.aco-campo', h('label', { for: 'aco-' + o.id }, rotulo), h('div.aco-passo',
      h('button', { type: 'button', 'aria-label': 'Diminuir ' + rotulo.toLowerCase(), onclick: () => anda(-1) }, '−'),
      (inp.id = 'aco-' + o.id, inp),
      h('button', { type: 'button', 'aria-label': 'Aumentar ' + rotulo.toLowerCase(), onclick: () => anda(1) }, icon('plus')))), { inp });
  }
  const nomeia = (id, rotulo, dica, v, on, max) => h('div.aco-campo', h('label', { for: 'aco-' + id }, rotulo), h('input', { id: 'aco-' + id, type: 'text', maxlength: String(max || 24), placeholder: dica, value: v, autocomplete: 'off', oninput: (e) => on(e.target.value) }));
  /** decisão séria: mostra o que muda antes do sim */
  function decide(titulo, texto, linhas, sim, rotulo, perigo) {
    UI.modal((box, close) => box.append(h('h2', titulo), h('p.lead', texto),
      linhas && linhas.length ? h('dl.aco-efeitos', linhas.map(([k, v, tom]) => h('div', h('dt', k), h('dd' + (tom ? '.' + tom : ''), v)))) : '',
      h('div.aco-acoes', h('button.btn' + (perigo ? '' : '.red'), { onclick: () => { close(); sim(); } }, rotulo), h('button.btn.ghost', { onclick: close }, 'Cancelar'))), { cls: 'aco-modal' + (perigo ? '.perigo' : '') });
  }
  Object.assign(CareerUI, {
    // ===================== PROPOSTAS =====================
    t_propostas(el) {
      const offers = UZ.Career.offers().slice().sort((a, b) => a.exp - b.exp);
      const past = S().offers.filter((o) => o.status !== 'aberta').slice(0, 30);
      const abertas = () => offers.length ? UI.paginas('propostas', offers.map((o) => h('div.aco', CareerUI.offerCard(o))), { cls: 'aco-mesa' })
        : h('div.aco.aco-vazio', h('h3', 'Nenhuma proposta aberta'), h('p', 'Shows chegam às segundas, feats às quintas.'));
      el.append(UI.abas('propostas', [{ id: 'abertas', t: 'Abertas', n: offers.length, render: abertas },
        past.length ? { id: 'hist', t: 'Histórico', render: () => UI.paginas('prop-hist', past.map((o) => h('li.' + o.status, h('span', dito(o)), h('b', o.status))), { tag: 'ul', cls: 'aco-hist' }) } : null]));
    },
    offerCard(o) {
      if (o.kind === 'label') return CareerUI.contrato(o);
      const C = UZ.Career, st = S(), p = st.player, d = o.data, custo = UZ.CFG.ENERGY.cost;
      const cheio = UZ.Time.busyDay(d.date);
      let tipo, titulo, sub, fatos = [], nota = null, valor, ganho, sim, rotulo, arte;
      if (o.kind === 'show') {
        const T = UZ.CFG.SHOWS.tiers[d.tier], v = UZ.World.poi(d.poi), crew = UZ.CFG.SHOWS.crewCost[d.tier];
        const emp = p.manager ? st.chars[p.manager].pro.price : 0;
        tipo = 'Show'; titulo = v ? v.nome : 'Show'; sub = `${T.nome}, público de cerca de ${U.full(d.crowd)}`; arte = 'show';
        valor = U.money(d.fee); ganho = `Sobra cerca de ${U.money(d.fee - Math.round(d.fee * crew) - Math.round(d.fee * emp))} para você`;
        fatos = [['Equipe leva', `${pc(crew)} do cachê`], emp ? ['Empresário(a) leva', pc(emp)] : null, ['Energia no dia', String(d.tier >= 4 ? custo.festival : custo.show)]];
        
        sim = () => C.acceptShow(o.id); rotulo = 'Aceitar';
      } else if (o.kind === 'feat_req') {
        const c = st.chars[d.artistId];
        tipo = 'Feat'; titulo = c.nome; sub = `${UZ.Chars.tierName(c)}, ${U.num(c.art.fans)} fãs`; arte = h('span.aco-dupla', rosto('player'), rosto(c));
        valor = d.fee ? U.money(d.fee) : 'Sem cachê'; ganho = d.fee ? 'Cachê pago na gravação' : 'Mas expõe você ao público dele(a)';
        fatos = [['Sua relação', UI.hearts(UZ.Rel.level(c.id))], ['Energia no dia', String(custo.gravacao)]];
        
        sim = () => C.acceptFeatReq(o.id); rotulo = 'Aceitar feat';
      } else {
        const b = st.orgs[d.brandId], top = UZ.Attr.topPersona(1)[0];
        const choca = (b.conflict || []).some((c) => top && ((c === 'consciente' && top.k === 'engajado') || (c === 'experimental' && top.k === 'experimental')));
        tipo = 'Publicidade'; titulo = b.nome; sub = b.seg; arte = 'marca';
        valor = U.money(d.fee); ganho = 'Pago no dia da gravação';
        fatos = [['Energia no dia', String(custo.publicidade)]];
        nota = choca ? ['Não combina com sua imagem: custa 3 de respeito.', 'ruim'] : null;
        sim = () => C.acceptAd(o.id); rotulo = 'Fechar campanha';
      }
      return h('article.aco-prop.' + o.kind,
        h('div.aco-canhoto', h('span', U.dname(d.date)), h('b', String(U.dom(d.date)).padStart(2, '0')), h('span', U.mname(d.date))),
        h('div.aco-corpo',
          h('header', typeof arte === 'string' ? h('span.aco-ic', icon(arte)) : arte, h('div', h('h3', titulo), h('p', h('b', tipo), ', ' + sub))),
          dados(...fatos.filter(Boolean).map(([k, v]) => dado(k, v))),
          cheio ? aviso('Você já tem compromisso nesse dia.', 'ruim') : nota ? aviso(...nota) : null),
        h('div.aco-lado',
          h('div.aco-valor', h('b', valor), h('span', ganho)),
          h('div.aco-acoes', h('button.btn.red' + (cheio ? '.off' : ''), { onclick: () => act(sim()) }, rotulo), h('button.btn.ghost', { onclick: () => act(C.decline(o.id)) }, 'Recusar'))),
        CareerUI.pavio(o));
    },
    pavio(o) {
      const falta = o.exp - S().time.day; // régua fixa de 10 dias: dá para comparar as propostas entre si
      return h('div.aco-pavio' + (falta <= 1 ? '.fim' : ''), icon('clock'),
        h('span', falta <= 0 ? 'Expira hoje' : falta === 1 ? 'Expira amanhã' : `Expira em ${falta} dias (${U.fmtDate(o.exp, { short: true })})`), barra(Math.max(.04, falta / 10), 1));
    },
    contrato(o) {
      const C = UZ.Career, st = S(), l = st.orgs[o.data.labelId], t = o.data.terms, preso = !!st.player.labelDeal;
      const clausula = (nome, v, expl, pede, rot) => h('li', h('div', h('h4', nome), expl ? h('p', expl) : null), h('b', v),
        pede ? h('button.aco-pede', { onclick: () => act(C.counter(o.id, pede)) }, rot) : h('span.aco-fixo', 'Fixo'));
      const pac = o.data.patience;
      return h('article.aco-contrato',
        h('header', sigla(l.nome), h('div', h('h3', l.nome), h('p', `${l.kind === 'gravadora' ? 'Gravadora (grande)' : l.kind === 'produtora' ? 'Produtora' : 'Selo independente'} quer te contratar`)),
          h('div.aco-pac', { role: 'img', 'aria-label': `Paciência para negociar: ${pac} de 3` }, h('span', 'Paciência para negociar'), h('span.aco-pips', [0, 1, 2].map((i) => h('i' + (i < pac ? '.on' : '')))))),
        h('ul.aco-clausulas',
          clausula('Adiantamento', U.money(t.advance), 'Sai dos seus royalties futuros', 'advance', 'Pedir + adiantamento'),
          clausula('Sua parte dos royalties', pc(t.share), null, 'share', 'Pedir + royalties'),
          clausula('Lançamentos por ano', String(t.obligation), null, 'obligation', 'Menos obrigações'),
          clausula('Controle criativo deles', pc(t.control), null, 'control', 'Mais liberdade'),
          clausula('Duração', t.months + ' meses', `até ${data(st.time.day + t.months * 30)}`),
          clausula('Marketing', vezes(t.marketing), null)),
        
        preso ? aviso('Você já tem contrato.', 'ruim') : null,
        h('div.aco-assina',
          h('button.btn.red.big' + (preso ? '.off' : ''), { onclick: () => preso ? UI.toast('Você já tem contrato.', 'bad') : decide('Assinar contrato?', `${l.nome}: ${t.months} meses, ${t.obligation} lançamento(s)/ano. Rescindir depois custa multa.`, [
            ['Entra agora', '+' + U.money(t.advance), 'good'], ['Você fica com', pc(t.share) + ' dos royalties'], ['Fim do contrato', data(st.time.day + t.months * 30)], ['Multa se sair no começo', U.money(Math.round(t.advance * 1.2)), 'bad']],
          () => act(C.signLabel(o.id)), 'Assinar') }, 'Assinar'),
          h('button.aco-nega', { onclick: () => act(C.decline(o.id)) }, 'Recusar')),
        CareerUI.pavio(o));
    },

    // ===================== GRAVADORAS =====================
    t_selos(el) {
      const p = S().player, falta = (l) => U.sum(Object.keys(l.req), (k) => Math.max(0, l.req[k] - p.attrs[k]));
      const list = UZ.Career.labelsList().slice().sort((a, b) => falta(a) - falta(b) || b.advance[1] - a.advance[1]);
      const todas = () => UI.mestre('selos', { volta: 'Gravadoras', ficha: (id) => h('div.aco', CareerUI.ficha(list.find((l) => l.id === id))), itens: list.map((l) => {
        const f = falta(l);
        return { id: l.id, cls: f ? '' : 'ok', linha: [sigla(l.nome), h('span.grow', h('b', l.nome), h('small', KIND[l.kind] || 'Selo')), h('span.fim', f ? `faltam ${Math.ceil(f)}` : 'atende')] };
      }) });
      el.append(UI.abas('selos', [p.labelDeal ? { id: 'meu', t: 'Seu contrato', render: () => h('div.aco', CareerUI.vigente()) } : null, { id: 'todas', t: 'Gravadoras', render: todas }]));
    },
    vigente() {
      const st = S(), d = st.player.labelDeal, l = st.orgs[d.labelId], hoje = st.time.day;
      const multa = Math.round(d.recoup + d.advance * 0.2), rec = Math.max(0, Math.round(d.recoup));
      const alvo = Math.max(1, Math.round((d.end - d.start) / 365 * d.obligation));
      const linha = (n, v, pct, expl, cls) => h('div.aco-anda', h('span', n), h('b', v), barra(pct, 1, cls), h('small', expl));
      return h('article.aco-contrato.vigente',
        h('header', sigla(l.nome), h('div', h('h3', l.nome), h('p', `Seu contrato, de ${data(d.start)} a ${data(d.end)}`))),
        h('div.aco-andamento',
          linha('Tempo', `Faltam ${dias(Math.max(0, d.end - hoje))}`, (hoje - d.start) / Math.max(1, d.end - d.start), `Acaba em ${data(d.end)}`),
          linha('Adiantamento a recuperar', U.money(rec), d.advance ? 1 - rec / d.advance : 1, rec ? `de ${U.money(d.advance)}` : 'Quitado', rec ? '' : 'ok'),
          linha('Lançamentos entregues', String(d.delivered), d.delivered / alvo, `de ${alvo} no contrato`, d.delivered >= alvo ? 'ok' : '')),
        dados(dado('Royalties seus', pc(d.share)), dado('Marketing', vezes(d.marketing)), dado('Controle criativo deles', pc(d.control || 0)), dado('Multa se sair hoje', U.money(multa), 'forte')),
        h('div.aco-assina', h('button.aco-nega', { onclick: () => decide('Rescindir contrato?', `Multa: ${U.money(multa)}.`, [
          ['Você paga agora', U.money(multa), 'bad'], ['Seu saldo', U.money(st.player.money), st.player.money < multa ? 'bad' : ''], ['Royalties futuros', '100% seus', 'good'], ['Respeito', '+1', 'good']], () => act(UZ.Career.breakContract()), 'Rescindir', true) }, 'Rescindir contrato')));
    },
    ficha(l) {
      const st = S(), p = st.player, C = UZ.Career, meets = UZ.Attr.meets(l.req);
      const cd = (p.demoSent || {})[l.id];
      const wait = cd != null && st.time.day - cd < 45 ? 45 - (st.time.day - cd) : 0;
      const conhece = l.roster.map((id) => st.chars[id]).filter((c) => c && UZ.Rel.get(c.id));
      const seu = p.labelDeal && p.labelDeal.labelId === l.id;
      const lancou = UZ.Music.playerSongs().length;
      return h('div.aco-ficha',
        h('header', h('div', h('h3', l.nome), h('p', l.desc || ''))),
        h('div.aco-ficha-c',
          h('div', h('h4', 'O que pede'), medidor(l.req)),
          h('div', h('h4', 'O que oferece'), dados(
            dado('Adiantamento', `${U.money(l.advance[0])} a ${U.money(l.advance[1])}`, 'largo'), dado('Sua parte dos royalties', '~' + pc(l.share)), dado('Lançamentos por ano', String(l.obligation)),
            dado('Duração', l.months + ' meses'), dado('Marketing', vezes(l.marketing)), dado('Controle criativo deles', pc(l.control)), dado('Elenco', plural(l.roster.length, 'artista', 'artistas'))))),
        h('div.aco-conhece', conhece.length ? h('span.aco-fila', conhece.slice(0, 5).map((c) => rosto(c, 'mini'))) : null,
          h('p', conhece.length ? `Você conhece ${conhece.length === 1 ? conhece[0].nome : `${conhece.length} artistas`} do elenco` : 'Você não conhece ninguém do elenco')),
        h('div.aco-envio',
          p.labelDeal ? h('p', seu ? 'Seu contrato atual' : 'Você já tem contrato') : [
            h('button.btn' + (wait || !lancou ? '.off' : '.red'), { onclick: () => wait ? UI.toast(`Espere ${wait} dias.`, 'bad') : act(C.sendDemo(l.id)) }, icon('send'), wait ? `Aguarde ${dias(wait)}` : 'Mandar material'),
            wait ? null : h('p', !lancou ? 'Lance uma música antes' : meets.ok ? 'Resposta em 3 a 9 dias' : 'Abaixo do que pedem: chance pequena')]));
    },

    // ===================== MOB =====================
    t_mob(el) {
      const st = S(), p = st.player, Mob = UZ.Mob, m = Mob.mine(), own = m && m.owner === 'player';
      const outras = Mob.all().filter((x) => x.id !== p.mobId);
      const ficha = (id) => {
        const x = outras.find((y) => y.id === id), ok = UZ.Attr.meets(x.req).ok, lider = st.chars[x.leader];
        return h('div.aco', h('article.aco-ficha',
          h('header', h('div', h('h3', x.nome), h('p', x.desc || ''))),
          dados(dado('Reputação', String(Math.round(x.rep))), lider ? dado('Líder', lider.nome) : null, dado('Integrantes', String(x.members.length))),
          h('span.aco-fila', Mob.members(x).slice().sort((a) => (a.id === x.leader ? -1 : 1)).slice(0, 6).map((c) => rosto(c, 'mini'))),
          h('div', h('h4', 'O que pede'), medidor(x.req)),
          !p.mobId ? h('button.btn' + (ok && !st.daily.mobReq ? '.red' : '.off'), { onclick: () => act(Mob.requestJoin(x.id)) }, st.daily.mobReq ? 'Pedido de hoje já enviado' : 'Pedir para entrar') : null));
      };
      const cidade = () => UI.mestre('mobs', { volta: 'MOBs', ficha, itens: outras.map((x) => ({ id: x.id, cls: UZ.Attr.meets(x.req).ok ? 'ok' : '', linha: [h('span.grow', h('b', x.nome), h('small', plural(x.members.length, 'integrante', 'integrantes'))), h('span.fim', 'rep. ' + Math.round(x.rep))] })) });
      el.append(UI.abas('mob', [m ? { id: 'minha', t: 'Sua MOB', render: () => CareerUI.bonde(m) } : null, own ? { id: 'conv', t: 'Convidar', render: () => CareerUI.mobInvite(m, act) } : null,
        outras.length ? { id: 'cidade', t: 'MOBs da cidade', n: outras.length, render: cidade } : null, m ? null : { id: 'fundar', t: 'Criar a sua MOB', render: () => h('div.aco', CareerUI.fundar()) }]));
    },
    bonde(m) {
      const st = S(), p = st.player, Mob = UZ.Mob, own = m.owner === 'player';
      const gente = Mob.members(m).filter((c) => c.id !== 'player').sort((a, b) => (b.id === m.leader) - (a.id === m.leader) || (b.art ? b.art.fans : 0) - (a.art ? a.art.fans : 0));
      const soma = Mob.fansOf(m), uniao = gente.length ? U.avg(gente, (c) => UZ.Rel.level(c.id)) : 0;
      const eu = h('li.eu', rosto('player'), h('h4', p.artName), h('span.aco-cargo', own ? 'Líder (você)' : 'Você'), h('p', `${U.num(p.fans)} fãs`));
      const cara = (c) => {
        const lv = UZ.Rel.level(c.id), lider = c.id === m.leader;
        const risco = !own ? (lider && lv < 0 ? 'Pode te expulsar' : null) : c.art && c.art.fans > p.fans * 1.6 ? 'Maior que você: risco de ego' : lv <= 0 ? 'Sem afinidade: pode sair' : null;
        return h('li' + (lider ? '.lider' : ''), rosto(c), h('h4', c.nome), h('span.aco-cargo', lider ? 'Líder' : 'Integrante'), h('p', c.art ? `${UZ.Chars.tierName(c)}, ${U.num(c.art.fans)} fãs` : ''), UI.hearts(lv),
          risco ? h('span.aco-risco', risco) : null,
          own ? h('button.btn.sm.ghost', { onclick: () => decide('Expulsar?', c.nome + ' vai ficar bravo(a).', [['Relação com ' + c.nome, 'Cai mais de 2 corações', 'bad'], ['Público somado', '-' + U.num(c.art ? c.art.fans : 0), 'bad']], () => act(Mob.kick(c.id)), 'Expulsar', true) }, 'Expulsar') : null);
      };
      const sair = own
        ? h('button.btn.sm.ghost', { onclick: () => decide('Encerrar a MOB?', 'Todos os integrantes ficam chateados.', [['Integrantes sem MOB', String(gente.length), 'bad'], ['Reputação perdida', String(Math.round(m.rep)), 'bad']], () => act(Mob.disband()), 'Encerrar', true) }, 'Encerrar MOB')
        : h('button.btn.sm.ghost', { onclick: () => decide('Sair da MOB?', 'O líder e os integrantes vão lembrar disso.', [['Respeito', '-1', 'bad'], ['Relação com o(a) líder', 'Cai mais de 1 coração', 'bad']], () => act(Mob.leave()), 'Sair', true) }, 'Sair da MOB');
      return [h('header.aco.aco-bonde', h('h3', m.nome), h('div.aco-sair', sair)),
        UI.nums([['Reputação', Math.round(m.rep)], ['Público somado', U.num(soma)], ['Sua parte', pc(soma ? p.fans / soma : 0)], ['União com você', gente.length ? UZ.Rel.label(Math.round(uniao)) : 'Só você']]),
        UI.paginas('tropa', own ? [eu, ...gente.map(cara)] : [...gente.slice(0, 1).map(cara), eu, ...gente.slice(1).map(cara)], { tag: 'ul', cls: 'aco-tropa' })];
    },
    fundar() {
      const D = rasc(), B = UZ.CFG.BIZ.mob, ok = UZ.Attr.meets(B.req).ok && UZ.Econ.canAfford(B.cost);
      return h('section.aco-abre',
        h('div', h('h3', 'Criar sua MOB'), medidor(Object.assign({}, B.req, { money: B.cost }))),
        h('div.aco-form', nomeia('mob', 'Nome da MOB', 'Ex.: Família do Viaduto', D.mob, (v) => { D.mob = v; }),
          h('div.aco-campo', h('span.aco-rot', 'Vibe'), escolhe(VIBES.map((v) => [v, v]), D.vibe, (v) => { D.vibe = v; })),
          h('button.btn.red.block' + (ok ? '' : '.off'), { onclick: () => { if (act(UZ.Mob.create(D.mob, D.vibe)).ok) D.mob = ''; } }, `Fundar MOB por ${U.money(B.cost)}`)));
    },
    mobInvite(m, act) {
      const st = S(), cands = UZ.Rel.contacts().filter((x) => x.c.art && x.lv >= 2 && !x.c.art.mobId);
      if (!cands.length) return UI.empty('Ninguém para chamar: precisa de artistas sem MOB com 2 corações.');
      return UI.paginas('mob-conv', cands.map((x) => {
        const ja = st.daily['mobinv_' + x.id];
        return h('li', rosto(x.c), h('div', h('b', x.c.nome), h('small', `${UZ.Chars.tierName(x.c)}, ${U.num(x.c.art.fans)} fãs`), UI.hearts(x.lv)), h('button.btn.sm' + (ja ? '.off' : ''), { onclick: () => act(UZ.Mob.invite(x.id)) }, ja ? 'Já convidou hoje' : 'Convidar'));
      }), { tag: 'ul', cls: 'aco-gente' });
    },

    // ===================== NEGÓCIOS =====================
    t_negocios(el) {
      const st = S(), p = st.player, marca = p.brand && !p.brand.closed ? p.brand : null, prod = UZ.Econ.myProdutora();
      const cx = (k) => () => h('div.aco.aco-area', k());
      el.append(UI.abas('negocios', [{ id: 'marca', t: marca ? marca.nome : 'Marca', render: cx(() => CareerUI.marca(marca)) },
        { id: 'prod', t: prod ? prod.nome : 'Produtora', render: () => (prod ? CareerUI.produtora(prod) : h('div.aco', CareerUI.produtora(null))) }],
      { abre: !marca && prod ? 'prod' : 'marca' }));
    },
    meusEventos(evs) {
      return UI.paginas('meus-eventos', evs.slice().reverse().map((e) => { const v = UZ.World.poi(e.poi); return h('li' + (e.status === 'vendendo' ? '.vivo' : ''), h('span.aco-data', U.dname(e.day), h('b', String(U.dom(e.day)).padStart(2, '0')), U.mname(e.day)), h('div', h('b', e.nome), h('small', v ? v.nome : '')),
        h('span.aco-fim', e.status === 'realizado' ? [`${U.full(e.att)} pessoas`, h('b' + (e.profit >= 0 ? '.good' : '.bad'), U.money(e.profit)), e.custo ? `${e.profit >= 0 ? '+' : ''}${Math.round(e.profit / e.custo * 100)}% do que gastou` : null] : e.status === 'vendendo' ? [h('b', U.full(e.sold)), 'ingressos vendidos'] : e.status)); }), { tag: 'ul', cls: 'aco-bilhetes' });
    },
    marca(b) {
      const D = rasc(), E = UZ.Econ, B = UZ.CFG.BIZ.brand, p = S().player;
      if (!b) return h('section.aco-abre',
        h('div', h('h3', 'Abrir marca própria'), medidor(Object.assign({}, B.req, { money: B.cost }))),
        h('div.aco-form', nomeia('marca', 'Nome da marca', 'Ex.: Corre Certo', D.marca, (v) => { D.marca = v; }), dados(dado('Abertura', U.money(B.cost)), dado('Operação', U.money(B.opMonthly) + '/mês')),
          h('button.btn.red.block' + (UZ.Attr.meets(B.req).ok && p.money >= B.cost ? '' : '.off'), { onclick: () => { if (act(E.createBrand(D.marca)).ok) D.marca = ''; } }, 'Abrir marca')));
      const active = b.drops.find((d) => d.active), hoje = S().time.day, velhos = b.drops.filter((d) => !d.active).slice(-3).reverse();
      return h('section.aco-negocio',
        h('header', dados(dado('Reputação', String(Math.round(b.rep))), dado('Faturamento total', U.money(b.revenue)), dado('Operação', U.money(B.opMonthly + Math.round((b.rep || 0) * 15)) + '/mês'))),
        active ? h('div.aco-drop',
          h('div.aco-drop-t', h('h4', E.dropTiers[active.tier].nome), h('p', `${U.money(active.price)} cada, até ${U.fmtDate(active.end, { short: true })} (${dias(Math.max(0, active.end - hoje))})`)),
          h('div.aco-estoque', h('b', String(active.sold)), h('span', `de ${active.units} vendidas`), barra(active.sold, active.units)),
          dados(dado('Receita', U.money(active.revenue)), dado('Custo de produção', U.money(active.cost)), dado('Resultado até agora', U.money(active.revenue - active.cost), active.revenue >= active.cost ? 'ok' : 'ruim')),
          active.revenue >= active.cost ? null : h('p.aco-dica', `Faltam ${plural(Math.ceil((active.cost - active.revenue) / active.price), 'peça', 'peças')} para se pagar`)) : E.dropEspera() ? h('div.aco-novo', h('h4', 'Novo drop'), h('p.aco-dica', `Próxima coleção em ${dias(E.dropEspera())}`)) : CareerUI.novoDrop(),
        velhos.length ? h('div.aco-velhos', h('h4', 'Drops anteriores'), h('ul', velhos.map((d) => h('li', h('span', E.dropTiers[d.tier].nome), h('span', `${d.sold}/${d.units} vendidas`), h('span', `Receita ${U.money(d.revenue)}, custo ${U.money(d.cost)}`), h('b' + (d.revenue >= d.cost ? '.good' : '.bad'), U.money(d.revenue - d.cost)))))) : null,
        h('div.aco-sair', h('button.btn.sm.ghost', { onclick: () => decide('Fechar a marca?', 'Sem volta.', [['Reputação perdida', String(Math.round(b.rep)), 'bad'], active ? ['Peças encalhadas', String(active.units - active.sold), 'bad'] : null, ['Operação mensal', 'Deixa de ser cobrada', 'good']].filter(Boolean), () => act(E.closeBrand()), 'Fechar marca', true) }, 'Fechar marca')));
    },
    novoDrop() {
      const D = rasc(), E = UZ.Econ, f = (D.drop = D.drop || { tier: 'basica', units: 100, price: E.dropTiers.basica.price });
      const res = h('div.aco-conta'), ir = h('button.btn.red.block', { onclick: () => { if (act(E.launchDrop(f.tier, f.units, f.price)).ok) D.drop = null; } }, 'Lançar drop');
      const upd = () => {
        const t = E.dropTiers[f.tier], n = Math.max(30, Math.round(f.units)), pr = Math.max(20, Math.round(f.price)), custo = n * t.unit, money = S().player.money, emp = Math.ceil(custo / pr);
        const proc = Math.round(E.dropProcura(f.tier, pr));
        res.replaceChildren(dados(dado('Seu público compra', `~${plural(proc, 'peça', 'peças')}`, n > proc * 1.15 ? 'ruim' : 'ok'), dado('Custo de produção', U.money(custo), money < custo ? 'ruim' : 'forte'), dado('Se vender tudo', U.money(n * pr - custo), n * pr >= custo ? 'ok' : 'ruim'), dado('Para se pagar', emp > n ? 'Não se paga' : plural(emp, 'peça', 'peças'), emp > n ? 'ruim' : '')),
          h('p.aco-dica', money < custo ? `Faltam ${U.money(custo - money)} para produzir.` : ''));
        ir.classList.toggle('off', money < custo);
      };
      const preco = passo('Preço de venda (R$)', { id: 'preco', v: f.price, min: 20, pulo: 10, on: (v) => { f.price = v; upd(); } });
      const linhas = h('div.aco-linhas', { role: 'radiogroup', 'aria-label': 'Linha' }, Object.entries(E.dropTiers).map(([k, t]) => h('button' + (f.tier === k ? '.on' : ''), { role: 'radio', 'aria-checked': String(f.tier === k), onclick: (e) => {
        f.tier = k; f.price = t.price; preco.inp.value = String(t.price); [...linhas.children].forEach((x) => { const on = x === e.currentTarget; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }); upd();
      } }, h('b', t.nome), h('small', `${U.money(t.unit)} por peça para produzir`), h('small', `Preço justo ~${U.money(t.price)}`))));
      upd();
      return h('div.aco-novo', h('h4', 'Novo drop'), linhas, h('div.aco-par', passo('Peças', { id: 'pecas', v: f.units, min: 30, pulo: 10, on: (v) => { f.units = v; upd(); } }), preco), res, ir);
    },
    produtora(prod) {
      const st = S(), p = st.player, D = rasc(), E = UZ.Econ, B = UZ.CFG.BIZ.produtora;
      if (!prod) return h('section.aco-abre',
        h('div', h('h3', 'Abrir sua produtora'), medidor(Object.assign({}, B.req, { money: B.cost }))),
        h('div.aco-form', nomeia('prod', 'Nome da produtora', 'Ex.: Fundo de Quintal Beats', D.prod, (v) => { D.prod = v; }), dados(dado('Abertura', U.money(B.cost)), dado('Operação', U.money(B.opMonthly) + '/mês'), dado('Por artista', U.money(B.artistSupport) + '/mês'), dado('Sua fatia do elenco', pc(B.share)), dado('Estúdio próprio', 'Qualidade ' + B.studioQ)),
          h('button.btn.red.block' + (UZ.Attr.meets(B.req).ok && p.money >= B.cost ? '' : '.off'), { onclick: () => { if (act(E.createProdutora(D.prod)).ok) D.prod = ''; } }, 'Abrir produtora')));
      const maxPop = B.popMax(p.attrs.inf), livres = UZ.Chars.activeArtists().filter((c) => { const x = UZ.Chars.artistPop(c); return !c.art.labelId && x >= B.popMin && x <= maxPop && UZ.Rel.level(c.id) < 1; }).length;
      const cands = UZ.Chars.activeArtists().filter((c) => !c.art.labelId && UZ.Chars.artistPop(c) >= B.popMin && UZ.Rel.level(c.id) >= 1).sort((a, b) => (UZ.Chars.artistPop(a) > maxPop) - (UZ.Chars.artistPop(b) > maxPop)).slice(0, 8);
      const elenco = prod.roster.map((id) => { const c = st.chars[id]; return h('li', rosto(c), h('div', h('b', c.nome), h('small', `${UZ.Chars.tierName(c)}, ${U.num(c.art.fans)} fãs`)), h('button.btn.sm.ghost', { onclick: () => act(E.releaseFromProdutora(id)) }, 'Liberar')); });
      const novos = cands.map((c) => { const grande = UZ.Chars.artistPop(c) > maxPop; return h('li', rosto(c), h('div', h('b', c.nome), h('small', grande ? `Popularidade ${Math.round(UZ.Chars.artistPop(c))}, você contrata até ${Math.round(maxPop)}` : `${UZ.Chars.tierName(c)}, ${U.num(c.art.fans)} fãs`), UI.hearts(UZ.Rel.level(c.id))), h('button.btn.sm' + (grande ? '.off' : ''), { onclick: () => act(E.signToProdutora(c.id)) }, 'Contratar')); });
      const col = (t, chave, l, vazio) => h('div', h('h4', t), vazio ? h('p.aco-dica', vazio) : null, l.length ? UI.paginas(chave, l, { tag: 'ul', cls: 'aco-gente' }) : null);
      return [UI.nums([['Custo por mês', U.money(B.opMonthly + prod.roster.length * B.artistSupport)], ['Por artista', U.money(B.artistSupport)], ['Sua fatia dos royalties', pc(B.share)], ['A receber', U.money(Math.round(prod.pendingShare || 0))], ['Estúdio próprio', 'Q. ' + B.studioQ]]),
        h('div.aco-lados', col(`Elenco (${prod.roster.length})`, 'elenco', elenco, elenco.length ? null : 'Ninguém assinado ainda.'), col('Sem contrato', 'sem-contrato', novos, `Para contratar: 1 coração com o artista, sem contrato, popularidade de ${B.popMin} a ${Math.round(maxPop)} (sobe com a sua influência). ${livres ? `${livres} ${livres === 1 ? 'artista serve e ainda não te conhece' : 'artistas servem e ainda não te conhecem'}: elogie no Socialgram ou encontre nos rolês.` : 'Hoje ninguém mais na cena cabe nisso.'}`)),
        h('div.aco.aco-sair', h('button.btn.sm.ghost', { onclick: () => decide('Fechar produtora?', 'O elenco fica sem contrato.', [['Artistas liberados', String(prod.roster.length), prod.roster.length ? 'bad' : ''], ['Investimento de abertura', 'Não volta', 'bad'], ['Custo mensal', 'Deixa de ser cobrado', 'good']], () => act(E.closeProdutora()), 'Fechar produtora', true) }, 'Fechar produtora'))];
    },
    /** Trampos > Criar evento: local, atrações, equipe e serviços em abas; o cartaz ao lado faz a conta */
    criarEvento() {
      const st = S(), C = UZ.Career, D = rasc(), p = st.player, P = UZ.Palco, PR = UZ.Producao, min = st.time.day + UZ.CFG.BIZ.event.minLead;
      const f = (D.ev = D.ev || { poi: C.eventVenues().slice().sort((a, b) => a.cap - b.cap)[0].id, day: min, price: 20, promo: 0, lineup: [], nome: '', eq: {}, serv: [] });
      if (f.day < min) f.day = min;
      if (!f.visto) { f.visto = true; for (let d = min; d < min + 40; d++) if (U.wd(d) === 5 && !UZ.Time.busyDay(d) && !PR.trava(d)) { f.day = d; break; } } // abre já numa sexta livre
      f.lineup = f.lineup.filter((id) => st.chars[id]);
      const previa = h('aside.evt-conta'), ir = h('button.btn.red.big.block', { onclick: () => { if (act(C.createEvent(f)).ok) { D.ev = null; UI.vaiAba('trampos', 'seus'); UI.refresh(); } } }, 'Criar evento');
      const dica = h('small.evt-dica'), folego = h('small.evt-dica'), dias = h('div.evt-dias', { role: 'img' });
      const tier = () => C.eventTier(UZ.World.poi(f.poi));
      const upd = () => {
        const r = C.eventForecast(f), v = UZ.World.poi(f.poi), cache = U.sum(f.lineup, (id) => C.lineupFee(st.chars[id])), ct = PR.conta(f, r.exp, cache), sinal = ct.sinal;
        const ruim = PR.conta(f, Math.round(r.exp * 0.82), cache).saldo, boa = PR.conta(f, Math.min(r.cap, Math.round(r.exp * 1.1)), cache).saldo, lo = Math.min(ruim, boa), hi = Math.max(ruim, boa);
        dica.textContent = f.price > r.justo * 1.1 ? `Caro: esse público acha justo até ~${U.money(Math.round(r.justo))}` : `Esse público acha justo até ~${U.money(Math.round(r.justo))}`;
        dica.classList.toggle('bad', f.price > r.justo * 1.1);
        dias.replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map((w) => h('span' + (w === U.wd(f.day) ? '.on' : ''), h('i', { style: `--v:${PR.DIA[w]}` }), ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][w])));
        dias.setAttribute('aria-label', `Movimento: ${Math.round(r.dia * 100)}% do melhor dia. Sexta e sábado são os mais fortes.`);
        folego.textContent = r.folego < 0.97 ? `Festa sua demais em pouco tempo: ${Math.round((1 - r.folego) * 100)}% do público vai pular essa.` : 'Sexta e sábado enchem mais. É um evento por semana.';
        const trava = v.tier >= 4 && p.attrs.inf < 45 ? 'Esse palco só aluga para quem tem influência 45+.' : PR.trava(f.day) || (UZ.Time.busyDay(f.day) ? 'Você já tem compromisso nesse dia.' : null) || (p.money < sinal ? `Faltam ${U.money(sinal - p.money)} para o sinal.` : null);
        const l = (k, x, c) => h('div' + (c ? '.' + c : ''), h('dt', k), h('dd', x));
        previa.replaceChildren(h('div.evt-pub', h('b.mono', '~' + U.full(r.exp)), h('span', `de ${U.full(r.cap)} pessoas`), barra(r.exp, r.cap)),
          h('dl', l('Agora', '-' + U.money(sinal)), l('No dia', '-' + U.money(ct.resto)), l('Ingressos', '+' + U.money(ct.ingressos)), l('Serviços', '+' + U.money(ct.servicos)), l('Resultado', `${U.money(lo)} a ${U.money(hi)}`, hi < 0 ? 'tot.ruim' : lo < 0 ? 'tot' : 'tot.ok')),
          ...(trava ? [h('p.evt-trava', trava)] : []), ir);
        ir.classList.toggle('off', !!trava);
      };
      const local = () => h('div.aco.evt-form',
        nomeia('evnome', 'Nome', 'Festa ' + p.artName, f.nome, (v) => { f.nome = v; upd(); }, 36),
        h('div.aco-campo', h('label', { for: 'aco-data' }, 'Data'), h('select', { id: 'aco-data', onchange: (e) => { f.day = +e.target.value; upd(); } }, Array.from({ length: 40 }, (_, i) => min + i).map((d) => h('option', { value: String(d), selected: d === f.day }, `${U.dname(d)}, ${U.fmtDate(d, { short: true }).replace(/^\S+,? /, '')}` + (PR.trava(d) ? ' (já tem evento)' : UZ.Time.busyDay(d) ? ' (ocupado)' : ''))))),
        passo('Ingresso (R$)', { id: 'ingresso', v: f.price, min: 0, pulo: 5, on: (v) => { f.price = v; upd(); } }), passo('Divulgação (R$)', { id: 'promo', v: f.promo, min: 0, step: 50, pulo: 50, on: (v) => { f.promo = v; upd(); } }), h('div.evt-largo', dica),
        h('div.aco-campo.evt-largo', h('label', { for: 'aco-local' }, 'Local'), h('select', { id: 'aco-local', onchange: (e) => { f.poi = e.target.value; upd(); } }, C.eventVenues().slice().sort((a, b) => a.cap - b.cap).map((v) => h('option', { value: v.id, selected: v.id === f.poi }, `${v.nome}: até ${U.full(v.cap)} pessoas, ${U.money(v.rent)}`)))),
        h('div.evt-largo.evt-sem', dias, folego));
      const gente = (chave, l) => UI.paginas(chave, l.map((c) => { const on = () => f.lineup.includes(c.id); return h('button' + (on() ? '.on' : ''), { 'aria-pressed': String(on()), onclick: (e) => { const i = f.lineup.indexOf(c.id); if (i >= 0) f.lineup.splice(i, 1); else f.lineup.push(c.id); e.currentTarget.classList.toggle('on', on()); e.currentTarget.setAttribute('aria-pressed', String(on())); upd(); } }, rosto(c, 'mini'), h('span', h('b', c.nome), h('small', c.art ? `${U.num(c.art.fans)} fãs` : 'nível ' + Math.round(c.pro.skill))), h('em.mono', U.money(C.lineupFee(c)))); }), { cls: 'evt-gente' });
      const at = C.atracoes(), dois = innerWidth >= 900;
      const serv = () => h('div.evt-serv', Object.entries(P.SERVICOS).map(([k, s]) => h('button' + (f.serv.includes(k) ? '.on' : ''), { 'aria-pressed': String(f.serv.includes(k)), onclick: (e) => { const i = f.serv.indexOf(k); if (i >= 0) f.serv.splice(i, 1); else f.serv.push(k); e.currentTarget.classList.toggle('on', i < 0); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); upd(); } }, icon(s.icon), h('b', s.nome), h('small', s.diz), h('em.mono', U.money(PR.monta({ poi: f.poi, serv: [k] }))))));
      upd();
      return h('div.evt', UI.abas('evento', [{ id: 'local', t: 'Local', render: local }, { id: 'cant', t: dois ? 'Cantores e MCs' : 'Artistas', render: () => gente('evt-art', at.art) }, { id: 'dj', t: 'DJs', render: () => gente('evt-dj', at.dj) },
        { id: 'eq', t: 'Equipe', render: () => UI.paginas('evt-eq', UZ.PalcoUI.equipe(f.eq, ['som', 'luz', 'piro'], tier(), upd), { cls: 'pal-equipe' }) }, { id: 'serv', t: 'Serviços', render: serv }]), previa);
    },

    // ===================== EQUIPE =====================
    t_equipe(el) {
      const p = S().player, E = UZ.Econ, nivel = E.studioLevel();
      const pros = (r) => UI.paginas('pros-' + r, UZ.Chars.pros(r).slice().sort((a, b) => (b.id === p.manager) - (a.id === p.manager) || a.pro.skill - b.pro.skill).map((c) => h('div.aco', CareerUI.pro(c))), { cls: 'aco-pros' });
      const M = UZ.CFG.MUSIC, sk = p.attrs.skill, ef = (n) => [M.selfBeatQ(sk, n), M.selfVocalQ(sk, n), M.selfMixQ(sk, n)].map((x) => Math.round(U.clamp(x, 5, 95))), hoje = ef(nivel);
      const ganho = (g) => { const d = ef(Math.min(80, Math.max(nivel, nivel + (UZ.Econ.home().studio ? 0 : g.lvl)))).map((x, i) => x - hoje[i]); return ['beat', 'voz', 'mix'].map((n, i) => (d[i] > 0 ? `${n} +${d[i]}` : null)).filter(Boolean).join(', ') || 'não muda nada agora'; };
      const curso = E.studioCurso();
      const estudio = () => [h('div.aco', h('div.aco-nivel', h('b', String(nivel)), h('span', 'nível, de 80' + (curso ? ` (curso de produção: +${curso})` : '')), barra(nivel, 80)), UI.nums([['Beat em casa', hoje[0]], ['Voz em casa', hoje[1]], ['Mix em casa', hoje[2]]])), UI.paginas('gear', UZ.DATA.studioGear.map((g) => {
        const tem = p.gear.includes(g.id), da = p.money >= g.price;
        return h('li' + (tem ? '.tem' : ''), h('div', h('b', g.nome), h('small', tem ? `+${g.lvl} de nível` : `+${g.lvl} de nível: ${ganho(g)}`)), tem ? h('span.aco-tem', icon('check'), 'Tem') : h('button.btn.sm' + (da ? '' : '.off'), { 'aria-label': `Comprar ${g.nome} por ${U.money(g.price)}`, onclick: () => act(E.buyGear(g.id)) }, U.money(g.price)));
      }), { tag: 'ul', cls: 'aco-estudio' })];
      el.append(UI.abas('equipe', Object.entries(ROLES).map(([r, n]) => ({ id: r, t: n, render: () => pros(r) })).concat({ id: 'estudio', t: 'Home studio', render: estudio })));
    },
    pro(c) {
      const p = S().player, r = c.pro.role, chefe = r === 'empresario', av = UZ.Music.proAvailable(c), lv = UZ.Rel.level(c.id), cheio = c.pro.price, preco = chefe ? cheio : UZ.Music.proPrice(c), seu = p.manager === c.id;
      const pede = {}; if (c.pro.minPop && p.attrs.pop < c.pro.minPop) pede.pop = c.pro.minPop; if (c.pro.minResp && p.attrs.resp < c.pro.minResp) pede.resp = c.pro.minResp;
      const semLaco = chefe && av.ok && c.pro.minPop && lv < 1;
      return h('article.aco-pro' + (av.ok ? '' : '.preso') + (seu ? '.seu' : ''),
        rosto(c), h('div.aco-pro-n', h('h4', c.nome), h('p', c.pro.trait || ''), UI.hearts(lv)),
        h('div.aco-pro-v', h('span', 'Nível ', h('b', String(c.pro.skill))), h('strong', chefe ? pc(preco) : U.money(preco)), chefe ? h('small', `comissão, +50% de convites e cachê +${pc(cheio * .5)}`) : preco < cheio ? h('small', h('s', U.money(cheio)), ' com desconto') : null),
        !av.ok ? h('div.aco-pro-x', h('p', av.msg), Object.keys(pede).length ? medidor(pede) : null) : semLaco && !seu ? h('div.aco-pro-x', h('p', 'Precisa conhecer melhor (1 coração).')) : null,
        chefe ? (seu ? h('button.btn.sm.ghost', { onclick: () => decide('Dispensar?', `${c.nome} deixa de cuidar da sua agenda.`, [['Relação', '-1 coração', 'bad'], ['Convites de show', 'Voltam ao normal', 'bad'], ['Comissão', 'Deixa de ser cobrada', 'good']], () => act(UZ.Career.fireManager()), 'Dispensar', true) }, 'Dispensar') : h('button.btn.sm' + (av.ok && !semLaco ? '.red' : '.off'), { onclick: () => act(UZ.Career.hireManager(c.id)) }, p.manager ? 'Trocar por este(a)' : 'Contratar')) : null);
    },
  });

  function escolhe(ops, v, on) {
    const g = h('div.aco-ops', { role: 'radiogroup' }, ops.map(([k, n]) => h('button' + (k === v ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(k === v), onclick: (e) => { on(k); [...g.children].forEach((x) => { const s = x === e.currentTarget; x.classList.toggle('on', s); x.setAttribute('aria-checked', String(s)); }); } }, n)));
    return g;
  }
})(typeof window !== 'undefined' ? window : globalThis);
