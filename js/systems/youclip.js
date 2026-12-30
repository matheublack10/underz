/* UNDERZ — YouClip: os clipes, as visualizações e o dinheiro dos anúncios.
 * O clipe mora na própria música: s.yc = { q, r, v, d7, w, x, pk, best, g }
 *   q qualidade, r dia em que entrou, v visualizações, d7/w semana, x empurrão de post, g quanto já rendeu a você.
 * Seu canal mora em S.canal. Musicton continua dono dos streams; aqui só se lê s.y (streams do dia).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, S = () => UZ.S(), C = () => UZ.CFG.YOUCLIP;
  const qf = (q) => 0.45 + (q / 100) * 0.9; // clipe bom segura quem abriu

  const YC = {
    vazio: () => ({ subs: 0, horas: 0, estado: '', ate: 0, ads: 1, pend: 0, total: 0, ganhos: [], placa: 0 }),
    canal: () => S().canal,
    lista: () => Object.values(S().songs).filter((s) => s.yc),
    de: (id) => YC.lista().filter((s) => s.a === id),
    dur: (s) => { let x = 11; for (const c of String(s.id)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return 130 + (x % 150); }, // segundos

    /** todo clipe pronto entra sozinho no canal de quem canta */
    publica(s, q, quieto) {
      if (!s || s.yc) return;
      const A = UZ.Music.artistObj(s.a), day = S().time.day;
      s.yc = { q: Math.round(q), r: quieto ? s.r : day, v: 0, d7: [0, 0, 0, 0, 0, 0, 0], w: 0, pk: Math.round(((A ? A.fans : 0) * C().fas + s.pk * C().pico) * qf(q)), best: 0 };
      if (s.a === 'player' && !quieto) UZ.Media.note('youclip', `O clipe de "${s.t}" já está no seu canal.`, { tone: 'good' });
    },
    /** artistas da cena também gravam clipe; os grandes, quase sempre */
    npc(s, c, quieto) {
      const t = c.art.tier; if (s.yc || !U.chance(C().npc[Math.min(t, C().npc.length - 1)])) return;
      YC.publica(s, U.clamp(U.gauss(c.art.skill * 0.55 + (4 - Math.min(4, t)) * 9 + 8, 9), 10, 97), quieto);
      if (quieto) s.yc.v = Math.round(s.tot * C().segue * qf(s.yc.q));
    },
    /** post de divulgação do clipe */
    divulga(s, dim) {
      if (!s || !s.yc || S().daily['yc_' + s.id]) return 0;
      S().daily['yc_' + s.id] = 1;
      const n = Math.round((UZ.Music.artistObj(s.a).fans * C().post + 5) * (dim == null ? 1 : dim)); s.yc.x = (s.yc.x || 0) + n; return n;
    },

    // ======================= ANÚNCIOS =======================
    /** quanto pagam por mil visualizações: qualidade, tema, época do ano e quantidade de anúncios */
    rpm(s, day) {
      const K = C(), m = U.month(day == null ? S().time.day : day), a = K.anuncios[YC.canal().ads];
      return Math.max(K.rpmMin, K.rpm * (0.85 + s.yc.q / 330) * (K.tema[s.th] || 1) * K.mes[m] * (s.a === 'player' ? a.paga : 1));
    },
    falta() { const c = YC.canal(), R = C().req; return { subs: Math.max(0, R.subs - c.subs), horas: Math.max(0, R.horas - c.horas) }; },
    podePedir() { const f = YC.falta(); return !YC.canal().estado && f.subs < 1 && f.horas < 1; },
    pedir() {
      const c = YC.canal();
      if (c.estado) return { ok: false, msg: c.estado === 'ativo' ? 'Seu canal já ganha com anúncios.' : 'O pedido já está em análise.' };
      if (!YC.podePedir()) return { ok: false, msg: 'Seu canal ainda não tem os números mínimos.' };
      c.estado = 'analise'; c.ate = S().time.day + C().analise;
      return { ok: true, msg: `Pedido enviado. A resposta sai em ${U.fmtDate(c.ate, { short: true })}.` };
    },
    setAds(i) { if (C().anuncios[i]) YC.canal().ads = i; return { ok: true, msg: `Anúncios: ${C().anuncios[i].nome.toLowerCase()}.` }; },
    paga(day) {
      const s = S(), p = s.player, c = YC.canal(); let v = Math.floor(c.pend); if (v < C().minimo) return;
      c.pend -= v;
      const deal = p.labelDeal;
      if (deal && deal.recoup > 0) { const r = Math.min(deal.recoup, v); deal.recoup -= r; v -= r; UZ.Media.note('carreira', `${U.money(r)} do YouClip abateram o adiantamento (faltam ${U.money(deal.recoup)}).`); }
      if (v > 0) { UZ.Econ.tx(v, 'youclip', 'Anúncios do YouClip', 'yc_' + day); UZ.Media.note('youclip', `Os anúncios do mês renderam ${U.money(v)}.`, { tone: 'good' }); }
    },

    // ======================= DIA A DIA =======================
    tick(day) {
      const s = S(), K = C(), c = YC.canal(), idx = ((day % 7) + 7) % 7, prod = UZ.Econ.myProdutora();
      if (U.dom(day) === K.dia) YC.paga(day);
      if (c.estado === 'analise' && day >= c.ate) { c.estado = 'ativo'; UZ.Media.note('youclip', 'Canal aprovado! Seus clipes agora ganham com anúncios.', { tone: 'good' }); }
      const an = K.anuncios[c.ads]; let hoje = 0, grana = 0;
      YC.lista().forEach((x) => {
        const y = x.yc, A = UZ.Music.artistObj(x.a), eu = x.a === 'player', idade = day - y.r; if (!A || idade < 0) return;
        const v = Math.max(0, Math.round(((x.y || 0) * K.segue * qf(y.q) + y.pk * Math.pow(K.cai, idade) + Math.pow(y.v, 0.6) * K.cauda * (y.q / 100) + (y.x || 0)) * U.rf(0.86, 1.14) * (eu && c.estado === 'ativo' ? an.alcance : 1)));
        if (y.x) delete y.x;
        y.w += v - y.d7[idx]; y.d7[idx] = v; y.v += v;
        if (eu) {
          hoje += v; c.total += v; c.horas += (v * YC.dur(x) * (0.35 + y.q / 250)) / 3600;
          c.subs += v * K.inscreve * qf(y.q) * Math.max(0, 1 - c.subs / (s.player.fans * K.teto + 200));
          if (c.estado === 'ativo') { const g = (v / 1000) * YC.rpm(x, day) * x.share; y.g = (y.g || 0) + g; grana += g; }
        } else if (prod && x.lb === prod.id) UZ.Prod.clipe(x, (v / 1000) * YC.rpm(x, day));
      });
      c.pend += grana; c.ganhos.push(Math.round(hoje)); if (c.ganhos.length > 30) c.ganhos.shift();
      if (!c.avisou && YC.podePedir()) { c.avisou = 1; UZ.Media.note('youclip', 'Seu canal já pode ganhar com anúncios. Faça o pedido no YouClip.', { tone: 'good', imp: 1 }); }
      const pl = K.placas[c.placa];
      if (pl && c.subs >= pl.n) { c.placa++; UZ.Attr.change('well', 4, 'Placa do YouClip'); UZ.Attr.change('buzz', 3, 'Placa do YouClip'); UZ.Media.note('youclip', `Chegou a placa de ${pl.nome}: ${U.num(pl.n)} inscritos!`, { tone: 'good', imp: 1 }); UZ.Media.news('marco', `${s.player.artName} recebe a placa de ${pl.nome} do YouClip`, `O canal passou de ${U.num(pl.n)} inscritos.`); }
      if (U.wd(day) === 1) YC.parada();
    },
    /** top 50 da semana, junto com a parada do Musicton */
    parada(quieto) {
      const s = S(), antes = {}; (s.charts.clipes || []).forEach((e) => { antes[e.sid] = e.pos; });
      const top = YC.lista().filter((x) => x.yc.w > 0).sort((a, b) => b.yc.w - a.yc.w).slice(0, 50);
      s.charts.clipes = top.map((x, i) => ({ sid: x.id, pos: i + 1, prev: antes[x.id] || 0, w: x.yc.w }));
      top.forEach((x, i) => {
        x.yc.best = x.yc.best ? Math.min(x.yc.best, i + 1) : i + 1;
        if (quieto || x.a !== 'player') return;
        if (!antes[x.id]) UZ.Media.note('youclip', `O clipe de "${x.t}" entrou no top 50 em #${i + 1}!`, { tone: 'good' });
        if (!i && antes[x.id] !== 1) { UZ.Media.news('parada', `${s.player.artName} tem o clipe mais visto da semana`, `"${x.t}" lidera o YouClip.`); UZ.Attr.change('buzz', 4, 'Clipe #1 da semana'); }
      });
    },
    /** save de antes do YouClip: os clipes que já existiam entram com as visualizações que teriam; nada é pago para trás */
    migra(d) {
      if (!d.player) return;
      d.canal = YC.vazio();
      const atual = S(), rng = UZ.RNG.s; UZ.setState(d); UZ.RNG.s = (d.meta.seed || 7) + d.time.day;
      try {
        Object.values(d.songs).forEach((s) => {
          const c = d.chars[s.a];
          if (s.clip) YC.publica(s, s.clip, true); else if (c && c.art) YC.npc(s, c, true);
          if (!s.yc) return;
          const k = C().segue * qf(s.yc.q); s.yc.v = Math.round(s.tot * k); s.yc.d7 = (s.d7 || []).map((n) => Math.round((n || 0) * k)); while (s.yc.d7.length < 7) s.yc.d7.push(0); s.yc.w = U.sum(s.yc.d7);
          if (s.a === 'player') { d.canal.total += s.yc.v; d.canal.horas += (s.yc.v * YC.dur(s) * (0.35 + s.yc.q / 250)) / 3600; }
        });
        d.canal.subs = Math.min(d.player.fans * C().teto * 0.6, d.canal.total * C().inscreve);
        while (C().placas[d.canal.placa] && d.canal.subs >= C().placas[d.canal.placa].n) d.canal.placa++;
        if (d.charts && (d.charts.week || []).length) { YC.parada(true); d.charts.clipes.forEach((e) => { e.prev = e.pos; }); }
      } finally { UZ.setState(atual); UZ.RNG.s = rng; }
    },
  };
  UZ.YouClip = YC;
})(typeof window !== 'undefined' ? window : globalThis);
