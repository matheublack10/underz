/* UNDERZ — app do celular: zap
 * Lista de conversas e conversa. A conversa tem três camadas: ficha da pessoa (gruda no topo),
 * mensagens por dia, e a bandeja de ações no rodapé (abas: mensagem, rolê, romance, mais). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state, act = Phone.act;

  const GRUPOS = { recentes: 'Recentes', familia: 'Família', amigo: 'Amigos', artist: 'Artistas', outros: 'Outros' };
  const grupo = (x) => (x.c.role === 'familia' ? 'familia' : x.c.art ? 'artist' : x.c.role === 'amigo' || (x.r && x.r.dating) ? 'amigo' : 'outros');
  const comPapo = (x) => (S().zap[x.id] || []).length > 0;
  const TONS = [['papo', 'Puxar papo', 'chat'], ['zoeira', 'Zoeira', 'festa'], ['apoio', 'Apoiar', 'feat'], ['musica', 'Falar de música', 'music']];
  const foto = (c, cls = '') => h('span.zap-foto' + cls, c.look ? { html: UZ.Art.avatar(c.look), 'aria-hidden': 'true' } : { 'aria-hidden': 'true' }, c.look ? null : c.nome.slice(0, 1));
  const quando = (d) => { const n = S().time.day - d; return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : n < 7 ? U.dname(d) : U.fmtDate(d, { short: true }); };
  const papel = (c) => UZ.Equipe.papel(c) || c.sub || ({ familia: 'família', amigo: 'amizade', artist: 'artista', contato: 'contato', pessoa: 'da cena', pro: 'profissional' }[c.role] || c.role);

  // ---------------- ZAP ----------------
  APPS.zap = {
    tabs() {
      const l = UZ.Rel.contacts(), tem = new Set(l.map(grupo)); if (l.some(comPapo)) tem.add('recentes');
      return Object.entries(GRUPOS).filter(([g]) => tem.has(g)).map(([id, label]) => ({ id, label }));
    },
    render(b) {
      const s = S();
      if (st.opt.chat && s.chars[st.opt.chat]) return APPS.zap.chat(b, st.opt.chat);
      const unread = {};
      const contacts = UZ.Rel.contacts();
      contacts.forEach((x) => { unread[x.id] = UZ.Media.zapUnread(x.id); });
      contacts.sort((a, c) => (unread[c.id] - unread[a.id]) || (APPS.zap.lastMsg(c.id) - APPS.zap.lastMsg(a.id)) || (c.lv - a.lv));
      const q = st.opt.q || '', ql = q.trim().toLowerCase();
      b.append(h('label.zap-busca', icon('lupa'), h('input', { type: 'search', placeholder: 'Buscar contato', 'aria-label': 'Buscar contato', value: q, 'data-foco': 'zap', oninput: (e) => { st.opt.q = e.target.value; clearTimeout(APPS.zap._t); APPS.zap._t = setTimeout(() => { if (st.app === 'zap' && !st.opt.chat) Phone.redraw(); }, 200); } })));
      if (!contacts.length) return b.append(UI.empty('Sem contatos ainda.'));
      const list = ql ? contacts.filter((x) => x.c.nome.toLowerCase().includes(ql)) : contacts.filter((x) => (st.tab === 'recentes' ? comPapo(x) : grupo(x) === st.tab));
      if (!list.length) return b.append(UI.empty(`Ninguém com "${q}" nos seus contatos.`));
      b.append(UI.paginas('fone-zap-' + (ql || st.tab), Phone.corta(list).map((x) => APPS.zap.linha(x, unread[x.id])), { cls: 'zap-lista' }));
    },
    linha(x, un) {
      const th = S().zap[x.id] || [], last = th[th.length - 1], rom = UZ.Rel.isRomantic(x.id), namoro = x.r && x.r.dating;
      return h('button.zap-linha' + (un ? '.nova' : '') + (last ? '' : '.mudo') + (namoro ? '.amor' : ''), { onclick: () => { st.opt = { chat: x.id }; Phone.redraw(); } },
        foto(x.c),
        h('span.zap-quem', h('b', x.c.nome), rom ? h('span.zap-rom', { title: namoro ? 'Namoro' : 'Pode rolar romance' }, icon('heart'), namoro ? 'namoro' : h('span.sr', 'pode rolar romance')) : null),
        h('span.zap-previa', last ? [last.me ? h('i', 'Você: ') : null, last.t] : papel(x.c)),
        last ? h('span.zap-hora.mono', quando(last.d)) : null,
        h('span.zap-fim', x.lv || last ? [UI.hearts(x.lv), x.lv ? h('span.zap-cor.mono', { 'aria-hidden': 'true' }, icon(x.lv > 0 ? 'heart' : 'devil'), Math.abs(x.lv)) : null] : null, un ? h('span.badge', { 'aria-label': un + ' não lidas' }, un) : null));
    },
    pickEvent(id) {
      const s = S(), c = s.chars[id];
      if ((s.daily.invited || {})[id]) return UI.toast(`Você já chamou ${c.nome} hoje.`, 'bad');
      const evs = UZ.World.upcomingEvents(7).filter((e) => !e.own && ['festa', 'show', 'festival', 'encontro'].includes(e.kind) && e.day >= s.time.day).slice(0, 14);
      UI.modal((box, close) => {
        box.append(h('div.cat', 'Chamar ' + c.nome), h('h2.disp', 'Pra qual rolê?'));
        if (!evs.length) box.append(UI.empty('Nenhum rolê nos próximos dias.'));
        
        box.append(UI.paginas('zap-role', evs.map((e) => h('button.item', { onclick: () => {
          close();
          const a = UZ.Rel.inviteTo(id, e);
          if (!a.ok) return UI.toast(a.msg, 'bad');
          let r = { ok: true, msg: a.ignorou ? `${c.nome} visualizou e não respondeu.` : `${c.nome}: "${a.text}"` };
          if (a.yes) { const sr = UZ.World.scheduleRole(e.id, [id]); r = { ok: sr.ok, msg: `${c.nome} topou! ` + sr.msg }; }
          act(r); Phone.redraw();
        } }, h('span.when', h('b', U.dname(e.day)), ` ${U.dom(e.day)} ${U.mname(e.day)}`), h('div.grow', h('div.t', e.nome), h('div.d', `${UZ.World.poi(e.poi).nome} • ${e.price ? U.money(e.price) : 'grátis'}`)))), { cls: 'list', alt: () => Math.max(200, innerHeight * .88 - 230) }),
          h('button.btn.ghost.block.zap-voltar', { onclick: close }, 'Voltar'));
      }, { cls: 'zap-modal' });
    },
    lastMsg(id) { const th = S().zap[id] || []; return th.length ? th[th.length - 1].d : -1; },

    // ---------- conversa ----------
    chat(b, id) {
      const s = S(), c = s.chars[id], R = UZ.Rel, r = R.get(id) || R.ensure(id, 0, { silent: true }), o = st.opt;
      const th = s.zap[id] || [];
      // onde começam as não lidas: decidido uma vez, ao abrir
      if (o.novas === undefined) { const k = th.findIndex((m) => m.u && !m.me); o.novas = k < 0 ? null : th[k]; }
      const antes = o.ultima; // última mensagem já desenhada: o que vier depois entra animado
      const ult = th[th.length - 1] || null;
      if (antes !== undefined && antes !== ult) { o.estalo = th.slice(th.indexOf(antes) + 1); o.ate = Date.now() + 1300; }
      if (o.ate && Date.now() > o.ate) o.estalo = null;
      if (antes === undefined || antes !== ult) o.rolar = true;
      o.ultima = ult;
      UZ.Media.zapRead(id);

      b.append(APPS.zap.ficha(id, c, r));
      const chat = h('div.zap-chat');
      const msgs = th.slice(-25), pi = R.pendingInvite(id);
      const vivo = ult ? ult.d : -1; // o dia mais recente é "tinta fresca" (balões do kit); os antigos são chapados
      msgs.forEach((m, i) => {
        const ant = msgs[i - 1], prox = msgs[i + 1];
        if (!ant || ant.d !== m.d) chat.append(h('div.zap-dia', h('span.mono', quando(m.d))));
        if (m === o.novas) chat.append(h('div.zap-novas', h('span', 'Mensagens novas')));
        const nv = o.estalo ? o.estalo.indexOf(m) : -1;
        const fimBloco = !prox || prox.me !== m.me || prox.d !== m.d;
        chat.append(h('div.zap-msg' + (m.me ? '.me' : '') + (m.d === vivo ? '.fresca' : '') + (fimBloco ? '.rabo' : '') + (nv >= 0 ? '.chegou' : ''), nv >= 0 ? { style: { animationDelay: Math.min(nv, 2) * 420 + 'ms' } } : null,
          h('span.sr', m.me ? 'Você: ' : c.nome + ': '), m.t, m.visto ? h('small.zap-visto', 'Visto') : null,
          m.inv && !(pi && pi.msg === m) ? h('span.zap-conv' + (m.inv.st === 'aceito' ? '.ok' : ''), icon('ticket'), { pendente: 'Convite', aceito: 'Convite aceito', recusado: 'Convite recusado', expirado: 'Convite venceu' }[m.inv.st]) : null));
        if (m.tab != null && m.tab === s.time.day) chat.append(UZ.ItensUI.tabela());
      });
      if (!msgs.length) chat.append(h('div.zap-vazio', h('b.disp', 'Sem papo ainda'), h('p', `Mande a primeira mensagem para ${c.nome}.`)));
      if (pi) chat.append(APPS.zap.ingresso(id, c, pi.ev));
      if (id === UZ.Itens.contato()) return b.append(chat, UZ.ItensUI.zapBandeja());
      b.append(chat, APPS.zap.bandeja(id, c, r));
    },
    /** chamado pela casca depois de desenhar: abrir a conversa ou receber mensagem rola para o fim */
    depois(corpo) { if (corpo && st.opt.chat && st.opt.rolar) { st.opt.rolar = false; corpo.scrollTop = corpo.scrollHeight; const t = corpo.querySelector('.itn-tab'); if (t) corpo.scrollTop -= Math.max(0, corpo.getBoundingClientRect().top + 130 - t.getBoundingClientRect().top); } },

    /** ficha da pessoa: afeto, clima e o que ela lembra de você */
    ficha(id, c, r) {
      const R = UZ.Rel, lv = R.level(id), o = st.opt, mem = r.mem && r.mem.length, dica = R.romanceHint(id);
      const topo = [foto(c),
        h('span.zap-ficha-txt',
          h('span.zap-afeto', UI.hearts(lv), h('b', R.label(lv)), dica ? h('span.zap-rom', icon('heart'), dica) : null),
          h('span.zap-sub', [papel(c), c.art ? UZ.Chars.tierName(c) + ', ' + U.num(c.art.fans) + ' fãs' : null].filter(Boolean).join(' • '))),
        mem ? h('span.zap-seta' + (o.mem ? '.on' : ''), icon('back')) : null];
      return h('div.zap-ficha' + (r.dating ? '.amor' : ''),
        mem ? h('button.zap-ficha-topo', { 'aria-expanded': o.mem ? 'true' : 'false', title: 'O que essa pessoa lembra de você', onclick: () => { o.mem = !o.mem; Phone.redraw(); } }, topo) : h('div.zap-ficha-topo', topo),
        mem && o.mem ? h('div.zap-mem', h('h4', 'O que essa pessoa lembra de você'), r.mem.slice(0, 6).map((m) => h('div', h('span.mono', U.since(m.d)), h('span', m.t), h('b.mono.' + (m.v > 0 ? 'good' : m.v < 0 ? 'bad' : 'muted'), (m.v > 0 ? '+' : '') + String(m.v).replace('.', ','))))) : null);
    },

    /** convite pendente: um ingresso com canhoto */
    ingresso(id, c, ev) {
      const poi = UZ.World.poi(ev.poi), R = UZ.Rel, hoje = ev.day === S().time.day;
      return h('div.zap-ing', { role: 'group', 'aria-label': 'Convite de ' + c.nome },
        h('div.zap-ing-data', h('span.mono', (hoje ? 'hoje, ' : '') + U.dname(ev.day)), h('b.mono', U.dom(ev.day)), h('span.mono', U.mname(ev.day))),
        h('div.zap-ing-txt', h('span', c.nome + ' te chamou'), h('h3', ev.nome), h('span', poi.nome),
          h('span.zap-ing-custo.mono', h('b', ev.price ? U.money(ev.price) : 'Grátis'), h('b', `${UZ.World.roleCost(ev)} energia no dia`))),
        h('div.zap-ing-acao',
          h('button.btn.red', { onclick: () => { act(R.answerInvite(id, true)); Phone.redraw(); } }, ev.kind === 'batalha' ? 'Aceitar e se inscrever' : 'Aceitar rolê'),
          h('button.zap-recusa', { onclick: () => { act(R.answerInvite(id, false)); Phone.redraw(); } }, 'Recusar')));
    },

    // ---------- bandeja de ações ----------
    bandeja(id, c, r) {
      const R = UZ.Rel, o = st.opt, sent = R.talkedToday(id), pend = UZ.Media.pendingFrom(id);
      const abas = [['msg', 'Mensagem', 'chat'], ['role', 'Rolê', 'ticket']];
      if (R.isRomantic(id) || r.dating || R.canAskOut(id)) abas.push(['amor', r.dating ? 'Namoro' : 'Romance', 'heart']);
      abas.push(['mais', 'Mais', 'plus']);
      if (o.aba === undefined) o.aba = G.innerHeight < 470 ? null : 'msg'; // celular deitado: abre com a conversa à vista
      const corpo = o.aba ? APPS.zap['b_' + o.aba](id, c, r) : null;
      return h('div.afoot.zap-bandeja' + (o.aba ? '' : '.fechada'),
        h('div.zap-abas', { role: 'group', 'aria-label': 'O que fazer com ' + c.nome }, abas.map(([k, l, ic]) => h('button.zap-aba' + (o.aba === k ? '.on' : '') + (k === 'msg' && pend ? '.aviso' : ''), {
          'aria-expanded': o.aba === k ? 'true' : 'false',
          onclick: (e) => { const a = e.currentTarget.closest('.abody'); o.rolar = !!a && a.scrollHeight - a.scrollTop - a.clientHeight < 40; o.aba = o.aba === k ? null : k; o.abriu = Date.now(); Phone.redraw(); },
        }, icon(ic), h('span', l)))),
        corpo ? h('div.zap-gaveta' + (o.abriu && Date.now() - o.abriu < 400 ? '.abriu' : ''), { 'data-rola': 'gaveta-' + o.aba }, corpo) : null);
    },
    b_msg(id, c, r) {
      const R = UZ.Rel, s = S(), o = st.opt, lv = R.level(id), sent = R.talkedToday(id), pend = UZ.Media.pendingFrom(id);
      const lim = UZ.CFG.ENERGY.freeLimits.mensagens, usadas = s.daily.msgCount || 0, cheio = !sent && usadas >= lim;
      if (lv < -1) return [h('div.zap-trava', icon('cadeado'), h('span', h('b', 'Sem clima pra conversa'), `${c.nome} não quer papo com você. Em "Mais" dá pra pedir desculpas.`))];
      const say = (t, i) => {
        const res = R.message(id, t, i);
        if (!res.ok) return UI.toast(res.msg, 'bad');
        UZ.Game.save(); o.muda = false;
        if (res.segue) return Phone.redraw();
        if (t === 'flerte') UI.toast(res.msg, res.gain > 0 ? 'good' : res.gain < 0 ? 'bad' : '');
        else if (res.ignorou) UI.toast(`${c.nome} visualizou e não respondeu.`, 'bad');
        else if (res.gain <= 0) UI.toast(res.gain < 0 ? 'Clima frio.' : 'Conversa sem efeito.'); // a resposta já está na conversa
        Phone.redraw();
      };
      // tem mensagem esperando: você escolhe o que responder
      if (pend && (sent || !cheio) && !(o.muda && !sent)) return [h('div.zap-resps', { role: 'group', 'aria-label': 'Escolha sua resposta' }, UZ.Media.respostas(id).map((t, i) => h('button.zap-resp', { onclick: () => say('responder', i) }, t))),
        sent ? null : h('button.zap-muda', { onclick: () => { o.muda = true; Phone.redraw(); } }, 'Mudar de assunto')];
      const tl = TONS.slice();
      const tf = R.travaFlerte(id);
      if (tf !== false) tl.push(['flerte', r.dating ? 'Mimar' : 'Flertar', tf ? 'cadeado' : 'heart']);
      const off = sent || cheio;
      const aviso = sent ? h('div.zap-trava', icon('check'), h('span', h('b', 'Conversa de hoje feita'), tf === null ? 'Flertar também conta como a conversa do dia. Amanhã tem mais.' : 'Vocês já conversaram hoje. Amanhã tem mais assunto.'))
        : cheio ? h('div.zap-trava', icon('cadeado'), h('span', h('b', 'Chega de celular por hoje'), `Você já conversou com ${lim} pessoas. Amanhã você responde o resto.`))
          : null;
      return [aviso,
        pend && !off ? h('button.zap-muda', { onclick: () => { o.muda = false; Phone.redraw(); } }, 'Voltar para a resposta') : null,
        off ? null : h('div.zap-tons.n' + tl.length, tl.map(([t, l, ic]) => t === 'flerte' && tf ? h('button.zap-tom.off', { 'aria-disabled': 'true', onclick: () => UI.toast(`${c.nome}: ${tf.charAt(0).toLowerCase() + tf.slice(1)}.`) }, icon(ic), h('span', l, h('small', tf))) : h('button.zap-tom' + (t === 'flerte' ? '.amor' : ''), { onclick: () => say(t) }, icon(ic), h('span', l)))),
        off ? null : h('span.sr', `${usadas} de ${lim} conversas hoje`)];
    },
    /** linha de ação da bandeja. trava = motivo do bloqueio (o clique explica) */
    acao(ic, label, sub, fn, trava, cls = '') {
      return h('button.zap-acao' + cls + (trava ? '.off' : ''), { 'aria-disabled': trava ? 'true' : null, onclick: () => (trava ? UI.toast(trava, 'bad') : fn()) },
        icon(trava ? 'cadeado' : ic), h('span', h('b', label), trava || sub ? h('small', trava || sub) : null));
    },
    b_role(id, c, r) {
      const R = UZ.Rel, s = S(), C = UZ.CFG.ENERGY.cost, lv = R.level(id), seen = R.seenToday(id), A = APPS.zap.acao, en = s.player.energy;
      const visto = 'Vocês já se viram hoje';
      const cost = UZ.Encontro.custo();
      const semEn = (n) => (en < n ? `Precisa de ${n} de energia (tem ${en})` : null);
      return [h('div.zap-acoes',
        A('home', c.role === 'familia' ? 'Visitar' : 'Encontrar pessoalmente', `${C.visitar} energia + transporte`, () => {
          if (R.seenToday(id)) return UI.toast('Vocês já se viram hoje.', 'bad');
          if (!UZ.Time.spend(C.visitar, 'Visita')) return UI.toast('Sem energia.', 'bad');
          UZ.Econ.payFare('visita'); act(R.visit(id)); Phone.redraw();
        }, !R.canVisit(id) || lv <= 0 ? `Precisa de ${UZ.CFG.REL.visitMin} corações (tem ${Math.max(0, lv)})` : seen ? visto : semEn(C.visitar)),
        A('ticket', 'Chamar pra um rolê', 'Uma vez por dia', () => APPS.zap.pickEvent(id),
          c.role === 'contato' ? 'Contato só de trabalho' : lv < 1 ? 'Precisa de 1 coração' : (s.daily.invited || {})[id] ? `Você já chamou ${c.nome} hoje` : null),
        R.isRomantic(id) ? A('heart', r.dating ? 'Sair com quem você namora' : 'Chamar para um encontro', `${C.encontro} energia + ${U.money(cost)}`, () => {
          const m = UZ.Encontro.motivo(id); if (m) return UI.toast(m + '.', 'bad');
          UI.encontro(id, () => Phone.redraw());
        }, UZ.Encontro.motivo(id), '.amor') : null)];
    },
    b_amor(id, c, r) {
      const R = UZ.Rel, RC = UZ.CFG.REL, lv = R.level(id), cl = R.clima(id), A = APPS.zap.acao, par = R.partner();
      if (r.dating) return [h('div.zap-acoes',
        A('close', 'Terminar o namoro', 'Machuca os dois', () => UI.ask('Terminar?', `Terminar com ${c.nome}?`, () => { R.breakUp(id, 'Você terminou'); UI.refresh(); Phone.redraw(); }, { danger: true, yes: 'Terminar' })))];
      const pode = R.canAskOut(id), outro = par && par.id !== id;
      const passo = (ok, nome, v, max, dica) => h('li' + (ok ? '.ok' : ''), icon(ok ? 'check' : 'cadeado'), h('span', h('b', nome), h('small', dica)), max ? h('span.zap-passos', { 'aria-label': `${v} de ${max}` }, Array.from({ length: max }, (_, i) => h('i' + (i < v ? '.on' : ''))), h('b.mono', `${Math.min(v, max)}/${max}`)) : null);
      return [h('h4.zap-gtit', 'Caminho pro namoro'),
        h('ul.zap-caminho',
          passo(lv >= RC.datingMin, 'Corações', Math.max(0, lv), RC.datingMin, 'Conversas, rolês e encontros'),
          passo(cl >= RC.climaMin, 'Clima entre vocês', cl, RC.climaMin, 'Flerte correspondido ou encontro com beijo'),
          passo(R.paquera(id) >= RC.paqueraDias, 'Dias de paquera', 0, 0, cl ? `${Math.min(R.paquera(id), RC.paqueraDias)} de ${RC.paqueraDias} dias desde o primeiro clima` : `${RC.paqueraDias} dias a partir do primeiro clima`),
          passo(!par, par ? `Você está namorando ${outro ? par.c.nome : ''}` : 'Livre pra namorar', 0, 0, par ? `Dá pra flertar e sair mesmo assim, mas ${par.c.nome} pode descobrir` : 'Você não está namorando ninguém')),
        h('button.btn.block' + (pode ? '.red' : '.off'), { 'aria-disabled': pode ? null : 'true', onclick: () => { act(R.askOut(id)); Phone.redraw(); } }, icon('heart'), h('span', 'Pedir em namoro', h('small', pode ? 'Pode ser recusado' : 'Ainda falta caminho')))];
    },
    b_mais(id, c, r) {
      const R = UZ.Rel, s = S(), lv = R.level(id), A = APPS.zap.acao, f = r.flags || {}, dia = s.time.day;
      const fam = c.role === 'familia', feudo = lv < 0 || (r.mem || []).some((m) => m.v < 0);
      const cd = UZ.CFG.ECON.familyLoanCooldown;
      return [h('div.zap-acoes',
        A('money', 'Pedir ajuda com dinheiro', 'Custa um pouco da relação', () => { act(R.askMoney(id)); Phone.redraw(); },
          !fam && lv < 4 ? `Fora da família, só com 4 corações (tem ${Math.max(0, lv)})` : f.loan && dia - f.loan < cd ? `${c.nome} já te ajudou recentemente` : lv < 3 ? `Precisa de 3 corações (tem ${Math.max(0, lv)})` : null),
        feudo ? A('mao', 'Pedir desculpas', '1 vez por semana', () => { act(R.apologize(id)); Phone.redraw(); }, f.apol && dia - f.apol < 7 ? 'Você já tentou se desculpar esta semana' : null) : null,
        c.art && !fam ? A('soco', 'Provocar publicamente', 'Gera buzz e rivalidade', () => UI.ask('Provocar?', `Uma indireta pública para ${c.nome}. Rivalidades crescem sozinhas.`, () => { act(R.provoke(id)); Phone.redraw(); }, { danger: true, yes: 'Provocar' }), null, '.perigo') : null)];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
