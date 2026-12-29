/* UNDERZ — app do celular: calendário. O mês em cima, o dia tocado embaixo, e o que vem pela frente. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S(), Phone = UZ.Phone, st = Phone.state;
  const WD = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], maius = (t) => t[0].toUpperCase() + t.slice(1);
  const muda = (o) => { Object.assign(st.opt, o); Phone.redraw(); };
  const ST = { feito: 'Feito', perdido: 'Perdeu', ignorado: 'Não foi', andamento: 'Em andamento' };

  Phone.APPS.calendario = {
    titulo: () => 'Calendário',
    render(b) {
      const s = S(), hoje = s.time.day, o = st.opt, base = U.date(hoje);
      const prim = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + (o.mes || 0), 1)), d0 = Math.round((prim - U.date(0)) / 864e5), dim = U.daysInMonth(d0);
      const sel = o.dia != null ? o.dia : hoje, meus = (d) => s.cal.filter((e) => e.day === d && e.status !== 'cancelado'), rua = (d) => (d >= hoje ? UZ.World.eventsOn(d).filter((e) => !meus(d).some((c) => c.ref === e.id || c.ref === e.own)) : []);
      const grade = h('div.cal-mes', WD.map((d) => h('b', { 'aria-label': d }, d[0])));
      for (let i = 0; i < dim; i++) {
        const d = d0 + i, m = meus(d), r = rua(d);
        const c = h('button' + (d === hoje ? '.hoje' : '') + (d === sel ? '.sel' : '') + (d < hoje ? '.foi' : ''), { disabled: d < 0, 'aria-pressed': String(d === sel), 'aria-label': `${i + 1}, ${WD[U.wd(d)]}${m.length ? `, ${m.length} na agenda` : ''}${r.length ? `, ${r.length} na cidade` : ''}`, onclick: () => muda({ dia: d }) }, i + 1, h('span', m.length ? h('i.meu') : null, r.some((e) => ['batalha', 'festival', 'show'].includes(e.kind)) ? h('i') : null));
        if (!i) c.style.gridColumnStart = String(prim.getUTCDay() + 1); grade.append(c);
      }
      const anda = (n) => () => muda({ mes: (o.mes || 0) + n });
      b.append(h('div.cal-nav', h('button', { 'aria-label': 'Mês anterior', disabled: d0 <= 0, onclick: anda(-1) }, icon('back')), h('h3', maius(U.monthName(prim.getUTCMonth())), h('span.mono', prim.getUTCFullYear())), h('button.vai', { 'aria-label': 'Próximo mês', onclick: anda(1) }, icon('back'))), grade);
      const linha = (e) => h('div.cal-item' + (e.status === 'pendente' ? '' : '.passou'), icon((UZ.Time.KIND[e.kind] || { icon: 'cal' }).icon), h('span', h('b', e.title), h('small', [UZ.World.poi(e.where) ? UZ.World.poi(e.where).nome : null, ST[e.status]].filter(Boolean).join(', '))),
        e.status === 'pendente' && e.day === hoje && !e.auto ? h('button.btn.red.sm', { onclick: () => { Phone.close(); UZ.Hub.runCommitment(e.id); } }, 'Ir') : null);
      const m = meus(sel), r = rua(sel);
      b.append(h('h4.cal-dia', `${WD[U.wd(sel)]}, ${U.dom(sel)}`, h('span', sel === hoje ? 'hoje' : U.rel(hoje, sel))));
      if (!m.length && !r.length) b.append(h('p.cal-livre', sel < hoje ? 'Nada nesse dia.' : 'Dia livre.'));
      b.append(...m.map(linha));
      if (r.length) b.append(h('h5.cal-sub', 'Na cidade'), h('div.rol-lista', r.map((e) => UZ.WorldUI.eventRow(e, false, { lugar: true }))));
      const prox = UZ.Time.upcoming(30).filter((e) => e.day !== sel);
      if (prox.length) b.append(h('h4.cal-dia', 'Próximos'), ...prox.slice(0, 20).map((e) => { const l = linha(Object.assign({}, e, { auto: 1 })); l.firstChild.replaceWith(h('span.cal-q', U.dname(e.day), h('b.mono', U.dom(e.day)))); return l; }));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
