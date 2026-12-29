/* UNDERZ — app do celular: role10 (agenda da cidade em ingressos) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const UI = UZ.UI;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state;

  const TIPO = { batalhas: ['batalha'], shows: ['show', 'festival'], festas: ['festa', 'encontro', 'openmic'] };

  // ---------------- ROLÊ10 ----------------
  // o que rola hoje fica na Cidade e o que já está marcado fica no Calendário; aqui é o que vem pela frente
  APPS.role10 = {
    tabs: () => [{ id: 'todos', label: 'Todos' }, { id: 'batalhas', label: 'Batalhas' }, { id: 'shows', label: 'Shows' }, { id: 'festas', label: 'Festas' }],
    render(b) {
      const s = S(), T = TIPO[st.tab], list = UZ.World.upcomingEvents(21).filter((e) => e.day > s.time.day && (!T || T.includes(e.kind)));
      if (!list.length) return b.append(UI.empty('Nada marcado para os próximos dias.'));
      b.append(UI.paginas('fone-rol-' + st.tab, list.map((e) => UZ.WorldUI.eventRow(e, false, { lugar: true })), { cls: 'rol-lista' }));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
