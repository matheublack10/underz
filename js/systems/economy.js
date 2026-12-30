/* UNDERZ — ECONOMY MANAGER
 * Saldo, receitas, despesas, histórico, compras, patrimônio, emprego CLT,
 * marca própria e produtora. Toda movimentação passa por Econ.tx(), que
 * registra no livro-caixa com id único (uma compra/pagamento nunca é contado
 * duas vezes: tx com id repetido é ignorada).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const E = () => UZ.CFG.ECON;

  const CAT = {
    salario: 'Salário', bico: 'Bicos', batalha: 'Batalhas', show: 'Shows', royalties: 'Royalties', publicidade: 'Publicidade',
    marca: 'Marca própria', produtora: 'Produtora', evento: 'Eventos', familia: 'Família', venda: 'Vendas', adiantamento: 'Adiantamentos',
    ilicito: 'Corres', moradia: 'Moradia', custo_vida: 'Custo de vida', transporte: 'Transporte', roupas: 'Roupas', imoveis: 'Imóveis',
    veiculos: 'Veículos', producao: 'Produção musical', profissionais: 'Profissionais', clipe: 'Videoclipes', divulgacao: 'Divulgação',
    negocios: 'Negócios', estudo: 'Estudos', lazer: 'Lazer', comida: 'Comida', paradas: 'Paradas', juros: 'Juros', multa: 'Multas', equipamento: 'Equipamento', saude: 'Saúde', outros: 'Outros',
  };

  const Econ = {
    CAT,
    /** registra uma movimentação. id opcional garante idempotência. */
    tx(amount, cat, desc, id) {
      const S = UZ.S(), p = S.player;
      amount = Math.round(amount);
      if (!amount) return true;
      if (id) { if (S.txIds[id]) return false; S.txIds[id] = S.time.day; }
      const t = { id: id || U.uid('t'), d: S.time.day, v: amount, c: cat, desc };
      p.money += amount;
      S.ledger.unshift(t);
      if (S.ledger.length > 500) S.ledger.length = 500;
      const key = U.year(S.time.day) + '-' + String(U.month(S.time.day) + 1).padStart(2, '0');
      const m = (S.ledgerMonthly[key] = S.ledgerMonthly[key] || { in: {}, out: {} });
      const side = amount > 0 ? m.in : m.out;
      side[cat] = (side[cat] || 0) + Math.abs(amount);
      if (amount > 0) S.stats.earned = (S.stats.earned || 0) + amount;
      UZ.bus.emit('money', t);
      return true;
    },
    // permite usar o limite do cheque especial (creditLimit) para gastos pequenos
    canAfford(v) { return UZ.S().player.money - v >= E().creditLimit; },
    canSpendCash(v) { return UZ.S().player.money >= v; },
    // limpa ids antigos para o save não crescer
    pruneTx() { const S = UZ.S(); Object.keys(S.txIds).forEach((k) => { if (S.time.day - S.txIds[k] > 120) delete S.txIds[k]; }); },

    // ---------- moradia ----------
    home() { const p = UZ.S().player; return UZ.DATA.homes.find((h) => h.id === p.homeId) || UZ.DATA.homes[0]; },
    ownsHome(id) { return (UZ.S().player.ownedHomes || []).some((h) => h.homeId === id); },
    rentHome(id) {
      const S = UZ.S(), p = S.player, h = UZ.DATA.homes.find((x) => x.id === id);
      if (!h || h.kind !== 'aluguel') return { ok: false };
      if (p.homeId === id) return { ok: false, msg: 'Você já mora aqui.' };
      const deposit = h.rent * 2;
      if (p.money < deposit) return { ok: false, msg: `Precisa de ${U.money(deposit)} (caução de 2 aluguéis).` };
      Econ.tx(-deposit, 'moradia', 'Caução + 1º aluguel: ' + h.nome, U.uid('rent'));
      const from = Econ.home();
      p.homeId = id; p.rentSince = S.time.day;
      Econ._moved(from, h);
      return { ok: true, msg: `Você se mudou para: ${h.nome}.` };
    },
    buyHome(id) {
      const S = UZ.S(), p = S.player, h = UZ.DATA.homes.find((x) => x.id === id);
      if (!h || h.kind !== 'compra') return { ok: false };
      if (Econ.ownsHome(id)) return { ok: false, msg: 'Você já tem esse imóvel.' };
      if (p.money < h.price) return { ok: false, msg: 'Saldo insuficiente.' };
      Econ.tx(-h.price, 'imoveis', 'Compra: ' + h.nome, U.uid('home'));
      p.ownedHomes.push({ homeId: id, day: S.time.day, price: h.price });
      S.stats.imoveis = (S.stats.imoveis || 0) + 1;
      UZ.Media.news('vida', `${p.artName} compra imóvel: ${h.nome}`, 'Conquista registrada nas redes.', { minInf: 25 });
      return Econ.moveTo(id, true);
    },
    sellHome(id) {
      const S = UZ.S(), p = S.player, i = p.ownedHomes.findIndex((h) => h.homeId === id);
      if (i < 0) return { ok: false };
      const h = UZ.DATA.homes.find((x) => x.id === id);
      const val = Math.round(Math.min(h.price, p.ownedHomes[i].price || h.price) * E().propertyResale * U.rf(0.95, 1.08));
      p.ownedHomes.splice(i, 1);
      Econ.tx(val, 'venda', 'Venda: ' + h.nome, U.uid('sellh'));
      if (p.homeId === id) { p.homeId = 'h_familia'; Econ._moved(h, UZ.DATA.homes[0]); }
      UZ.Attr.recalc();
      return { ok: true, msg: `Imóvel vendido por ${U.money(val)}.` };
    },
    moveTo(id, silent) {
      const S = UZ.S(), p = S.player;
      const h = UZ.DATA.homes.find((x) => x.id === id);
      if (!h) return { ok: false };
      if (id === 'h_familia') {
        const pais = UZ.Rel.contacts().filter((x) => x.c.role === 'familia' && (x.c.sub === 'mãe' || x.c.sub === 'pai'));
        if (!pais.some((x) => x.lv >= 2)) return { ok: false, msg: 'Sua família não está aceitando você de volta agora.' };
      } else if (h.kind === 'compra' && !Econ.ownsHome(id)) return { ok: false };
      const from = Econ.home();
      p.homeId = id;
      Econ._moved(from, h);
      return { ok: true, msg: `Você está morando em: ${h.nome}.` };
    },
    _moved(from, to) {
      const S = UZ.S(), p = S.player;
      S.stats.mudancas = (S.stats.mudancas || 0) + 1;
      if (to.zone) p.zone = to.zone;
      if (from.id === 'h_familia' && to.id !== 'h_familia') {
        UZ.Attr.change('well', 4, 'Independência');
        UZ.Rel.contacts().filter((x) => x.c.role === 'familia').forEach((x) => UZ.Rel.touch(x.id));
      }
      UZ.Attr.recalc();
      UZ.bus.emit('home', to);
    },

    // ---------- roupas ----------
    clothesPrice(item) {
      const j = UZ.S().player.job && UZ.DATA.jobs.find((x) => x.id === UZ.S().player.job.id);
      return Math.round(item.price * (1 - (j && j.discount ? j.discount : 0)));
    },
    buyClothes(itemId) {
      const S = UZ.S(), p = S.player, it = UZ.DATA.clothes.find((c) => c.id === itemId);
      const price = Econ.clothesPrice(it);
      if (!Econ.canAfford(price)) return { ok: false, msg: 'Saldo insuficiente.' };
      const before = p.attrs.life;
      Econ.tx(-price, 'roupas', it.nome, U.uid('buy'));
      p.wardrobe.push({ uid: U.uid('w'), itemId, day: S.time.day, price });
      if (it.tag === 'luxo') UZ.Attr.persona('extravagante', Math.min(6, price / 1500));
      UZ.Attr.recalc();
      S.stats.compras = (S.stats.compras || 0) + 1;
      return { ok: true, msg: `Comprado: ${it.nome}. Life Style ${U.signed(p.attrs.life - before, 1)}.` };
    },
    /** no brechó vale uma fração do que foi pago, nunca do preço novo da loja */
    clothesValue(w) { const it = UZ.DATA.clothes.find((c) => c.id === w.itemId) || { price: 0 }; return Math.round(Math.min(it.price, w.price == null ? it.price : w.price) * E().clothesResale); },
    sellClothes(uid) {
      const p = UZ.S().player, i = p.wardrobe.findIndex((w) => w.uid === uid);
      if (i < 0) return { ok: false };
      const it = UZ.DATA.clothes.find((c) => c.id === p.wardrobe[i].itemId);
      const val = Econ.clothesValue(p.wardrobe[i]);
      p.wardrobe.splice(i, 1);
      Econ.tx(val, 'venda', 'Brechó: ' + it.nome, 'sellw_' + uid);
      UZ.Attr.recalc();
      return { ok: true, msg: `Vendido no brechó por ${U.money(val)}.` };
    },

    // ---------- veículos ----------
    vehicleValue(v) {
      const base = UZ.DATA.vehicles.find((x) => x.id === v.id);
      const yrs = (UZ.S().time.day - v.day) / 365;
      return Math.round(v.price * Math.pow(1 - E().vehicleDepreciationYear, yrs) * (base.cat === 'Clássico' ? 1.15 : 1));
    },
    buyVehicle(id) {
      const S = UZ.S(), p = S.player, v = UZ.DATA.vehicles.find((x) => x.id === id);
      if (p.money < v.price) return { ok: false, msg: 'Saldo insuficiente.' };
      Econ.tx(-v.price, 'veiculos', 'Compra: ' + v.nome, U.uid('veh'));
      p.vehicles.push({ uid: U.uid('v'), id, day: S.time.day, price: v.price });
      if (v.price > 300000) UZ.Attr.persona('extravagante', 6);
      UZ.Attr.recalc();
      if (v.price >= 150000) UZ.Media.post({ author: 'player', text: `Nova nave na garagem: ${v.nome}. Quem viu, viu.`, kind: 'ostentacao' });
      return { ok: true, msg: `${v.nome} é seu!` };
    },
    sellVehicle(uid) {
      const p = UZ.S().player, i = p.vehicles.findIndex((v) => v.uid === uid);
      if (i < 0) return { ok: false };
      const val = Econ.vehicleValue(p.vehicles[i]);
      const v = UZ.DATA.vehicles.find((x) => x.id === p.vehicles[i].id);
      p.vehicles.splice(i, 1);
      Econ.tx(val, 'venda', 'Venda: ' + v.nome, 'sellv_' + uid);
      UZ.Attr.recalc();
      return { ok: true, msg: `Vendido por ${U.money(val)}.` };
    },
    hasVehicle(motorOnly) {
      const p = UZ.S().player;
      return p.vehicles.some((v) => !motorOnly || !['v01', 'v02'].includes(v.id));
    },
    fare() { return Econ.hasVehicle() ? 0 : E().transportFare; },
    payFare(where) { const f = Econ.fare(); if (f) Econ.tx(-f, 'transporte', 'Transporte' + (where ? ': ' + where : '')); },

    // ---------- equipamento ----------
    buyGear(id) {
      const p = UZ.S().player, g = UZ.DATA.studioGear.find((x) => x.id === id);
      if (p.gear.includes(id)) return { ok: false, msg: 'Você já tem.' };
      if (p.money < g.price) return { ok: false, msg: 'Saldo insuficiente.' };
      Econ.tx(-g.price, 'equipamento', g.nome, 'gear_' + id);
      p.gear.push(id);
      return { ok: true, msg: `${g.nome} instalado. Home studio nível ${Econ.studioLevel()}.` };
    },
    /** o curso de produção também conta para o nível */
    studioCurso() { return Math.min(9, UZ.S().player.studioXp || 0); },
    studioLevel() {
      const p = UZ.S().player;
      const gear = U.sum(p.gear.map((id) => UZ.DATA.studioGear.find((g) => g.id === id)), (g) => g.lvl);
      const h = Econ.home();
      return Math.min(80, Math.max(gear + 6 + Econ.studioCurso(), h.studio || 0));
    },

    // ---------- emprego CLT ----------
    job() { const p = UZ.S().player; return p.job ? UZ.DATA.jobs.find((j) => j.id === p.job.id) : null; },
    jobReqOk(j) {
      const p = UZ.S().player, r = j.req || {};
      if (r.vehicle && !Econ.hasVehicle(true)) return { ok: false, msg: 'Exige veículo motorizado.' };
      if (r.study && (p.studied || 0) < r.study) return { ok: false, msg: `Exige ${r.study} estudo(s) concluído(s).` };
      const chk = UZ.Attr.meets({ skill: r.skill, resp: r.resp, life: r.life });
      return chk.ok ? { ok: true } : { ok: false, msg: 'Requisitos: ' + UZ.Attr.reqText({ skill: r.skill, resp: r.resp, life: r.life }) };
    },
    applyJob(id) {
      const S = UZ.S(), p = S.player, j = UZ.DATA.jobs.find((x) => x.id === id);
      if (p.job) return { ok: false, msg: 'Você já tem um emprego. Peça demissão antes.' };
      const ok = Econ.jobReqOk(j);
      if (!ok.ok) return ok;
      if ((S.daily.applied || 0) >= 3) return { ok: false, msg: 'Você já fez entrevistas demais hoje.' };
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.procurarEmprego, 'Entrevista')) return { ok: false, msg: 'Sem energia para a entrevista.' };
      const chance = U.clamp(0.45 + p.attrs.life / 200 + p.attrs.well / 300 - (p.attrs.resp < 10 ? 0 : 0) + (p.flags.firedRecently ? -0.2 : 0), 0.2, 0.9);
      S.daily.applied = (S.daily.applied || 0) + 1;
      if (!U.chance(chance)) return { ok: true, hired: false, msg: `A entrevista para ${j.nome} não rolou. Tente outra vaga ou outro dia.` };
      p.job = { id, since: S.time.day, abs: [], worked: 0, warned: 0 };
      S.stats.empregos = (S.stats.empregos || 0) + 1;
      return { ok: true, hired: true, msg: `Contratado(a): ${j.nome}. Começa amanhã. Dias úteis consomem ${j.energy} barra(s).` };
    },
    quitJob(fired) {
      const S = UZ.S(), p = S.player, j = Econ.job();
      if (!j) return { ok: false };
      // paga proporcional
      const due = Math.round((j.salario / 22) * (p.job.worked || 0));
      if (due > 0) Econ.tx(due, 'salario', 'Acerto: ' + j.nome, 'acerto_' + p.job.since);
      p.job = null;
      if (fired) { p.flags.firedRecently = S.time.day; UZ.Attr.change('well', -5, 'Demissão'); }
      return { ok: true, msg: fired ? `Você foi demitido(a) de ${j.nome}.` : `Você pediu demissão de ${j.nome}. Acerto: ${U.money(due)}.` };
    },
    workdaysInMonth(year, month) {
      let n = 0; const dim = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      for (let d = 1; d <= dim; d++) { const w = new Date(Date.UTC(year, month, d)).getUTCDay(); if (w !== 0 && w !== 6) n++; }
      return n;
    },

    // ---------- custos mensais ----------
    faixa(v, taxa, luxo) { return Math.min(v, luxo[0]) * taxa + Math.max(0, v - luxo[0]) * luxo[1]; },
    iptu(v) { return Econ.faixa(v, E().propertyUpkeepMonthly, E().propertyLuxury); },
    manutencao(v) { return Econ.faixa(v, E().vehicleUpkeepMonthly, E().vehicleLuxury); },
    monthlyCosts() {
      const S = UZ.S(), p = S.player, h = Econ.home();
      const parts = [];
      // morando com a família, a comida e as contas da casa são divididas
      const living = E().costOfLiving(p.attrs.life) * (h.id === 'h_familia' ? E().familyLivingShare : 1);
      const j = Econ.job();
      parts.push({ l: 'Custo de vida (padrão)', v: Math.round(living - (j && j.costCut ? j.costCut : 0)) });
      if (h.id === 'h_familia' && p.money > 0) parts.push({ l: 'Ajuda em casa', v: UZ.CFG.START.familyContribution });
      if (h.kind === 'aluguel') parts.push({ l: 'Aluguel', v: h.rent });
      const propUp = U.sum(p.ownedHomes, (o) => Econ.iptu(o.price));
      if (propUp) parts.push({ l: 'IPTU / condomínio / manutenção', v: Math.round(propUp) });
      const vehUp = U.sum(p.vehicles, (v) => Econ.manutencao(Econ.vehicleValue(v)) + UZ.DATA.vehicles.find((x) => x.id === v.id).fuel);
      if (vehUp) parts.push({ l: 'Veículos (manutenção, IPVA, combustível)', v: Math.round(vehUp) });
      if (p.brand && !p.brand.closed) parts.push({ l: 'Operação da marca', v: UZ.CFG.BIZ.brand.opMonthly + Math.round((p.brand.rep || 0) * 15) });
      const prod = Econ.myProdutora();
      if (prod) parts.push({ l: 'Operação da produtora', v: UZ.CFG.BIZ.produtora.opMonthly + prod.roster.length * UZ.CFG.BIZ.produtora.artistSupport });
      if (p.academia) parts.push({ l: 'Mensalidade da academia', v: 90 });
      return { parts, total: U.sum(parts, (x) => x.v) };
    },
    netWorth() {
      const p = UZ.S().player;
      return p.money + U.sum(p.ownedHomes, (o) => o.price * E().propertyResale) + U.sum(p.vehicles, (v) => Econ.vehicleValue(v)) + U.sum(p.wardrobe, (w) => Econ.clothesValue(w));
    },

    // ---------- tick diário ----------
    tick(day) {
      const S = UZ.S(), p = S.player, dom = U.dom(day), wd = U.wd(day);
      const mc = Econ.monthlyCosts();
      const living = mc.parts[0].v;
      if (wd === 1) Econ.tx(-Math.round(living / 4.33), 'custo_vida', 'Custo de vida da semana', 'cv_' + day);
      if (dom === E().billsDay) {
        mc.parts.slice(1).forEach((x) => {
          const cat = /Aluguel|casa|IPTU/.test(x.l) ? 'moradia' : /Veículos/.test(x.l) ? 'veiculos' : /academia/.test(x.l) ? 'lazer' : 'negocios';
          Econ.tx(-x.v, cat, x.l, 'bill_' + day + '_' + x.l);
        });
        if (p.money < 0) Econ.tx(Math.round(Math.max(p.money, E().interestCap) * E().overdraftInterest), 'juros', 'Juros do cheque especial', 'juros_' + day);
      }
      if (dom === E().salaryDay && p.job) {
        const j = Econ.job();
        const prev = U.date(day - 10);
        const wdays = Econ.workdaysInMonth(prev.getUTCFullYear(), prev.getUTCMonth());
        const pay = Math.round(j.salario * Math.min(1, (p.job.worked || 0) / wdays));
        if (pay > 0) Econ.tx(pay, 'salario', 'Salário: ' + j.nome, 'sal_' + day);
        p.job.worked = 0;
        if (j.respPerMonth) UZ.Attr.change('resp', j.respPerMonth, 'Oficinas de rima');
      }
      if (dom === E().royaltyDay && p.royaltyPending > 0) {
        Econ.payRoyalties(day);
      }
      // marca: vendas diárias do drop ativo
      if (p.brand && !p.brand.closed) Econ.brandTick(day);
      // despejo por dívida
      if (p.money < E().evictionDebt && Econ.home().kind === 'aluguel' && !S.flags.evictionWarned) {
        S.flags.evictionWarned = day;
        UZ.Events.trigger('despejo', {});
      }
      if (S.flags.evictionWarned && p.money >= 0) S.flags.evictionWarned = 0;
      if (dom === 1) Econ.pruneTx();
    },
    payRoyalties(day) {
      const S = UZ.S(), p = S.player;
      let gross = Math.round(p.royaltyPending);
      p.royaltyPending = 0;
      const deal = p.labelDeal;
      if (deal && deal.recoup > 0) {
        const r = Math.min(deal.recoup, gross);
        deal.recoup -= r; gross -= r;
        UZ.Media.note('carreira', `${U.money(r)} dos royalties abateram o adiantamento (faltam ${U.money(deal.recoup)}).`);
      }
      if (gross > 0) Econ.tx(gross, 'royalties', 'Royalties Musicton', 'roy_' + day);
      const prod = Econ.myProdutora();
      if (prod && prod.pendingShare > 0) {
        Econ.tx(Math.round(prod.pendingShare), 'produtora', 'Participação nos royalties do elenco', 'prodroy_' + day);
        prod.pendingShare = 0;
      }
    },

    // ======================= MARCA PRÓPRIA =======================
    createBrand(nome) {
      const S = UZ.S(), p = S.player, B = UZ.CFG.BIZ.brand;
      if (p.brand && !p.brand.closed) return { ok: false, msg: 'Você já tem uma marca.' };
      const chk = UZ.Attr.meets(B.req);
      if (!chk.ok) return { ok: false, msg: 'Para criar marca: ' + UZ.Attr.reqText(B.req) };
      if (p.money < B.cost) return { ok: false, msg: 'Investimento inicial: ' + U.money(B.cost) };
      nome = (nome || '').trim().slice(0, 24);
      if (nome.length < 2) return { ok: false, msg: 'Dê um nome à marca.' };
      Econ.tx(-B.cost, 'negocios', 'Abertura da marca ' + nome, 'brand_' + S.time.day);
      p.brand = { nome, founded: S.time.day, rep: 15, drops: [], revenue: 0 };
      UZ.Attr.persona('comercial', 5);
      UZ.Media.news('negocios', `${p.artName} lança a marca ${nome}`, 'Primeira coleção prometida para breve.');
      return { ok: true, msg: `Marca ${nome} criada. Lance o primeiro drop.` };
    },
    dropTiers: {
      basica: { nome: 'Camisetas e bonés', unit: 38, price: 99, q: 45, sai: 1 },
      premium: { nome: 'Moletons e jaquetas', unit: 120, price: 349, q: 65, sai: 0.3 },
      luxo: { nome: 'Peças limitadas', unit: 420, price: 1290, q: 85, sai: 0.06 },
    },
    /** dias até poder lançar outra coleção (0 = já pode) */
    dropEspera() {
      const S = UZ.S(), l = ((S.player.brand || {}).drops || []).slice(-1)[0];
      return l ? Math.max(0, l.start + UZ.CFG.BIZ.brand.intervalo - S.time.day) : 0;
    },
    /** peças que o seu público compraria na coleção inteira, nesse preço */
    dropProcura(tier, price) {
      const S = UZ.S(), p = S.player, a = p.attrs, B = UZ.CFG.BIZ.brand, t = Econ.dropTiers[tier], rep = (p.brand || {}).rep || 15;
      const estilo = U.clamp(0.5 + a.life / 120, 0.5, 1.3) * (tier === 'luxo' ? U.clamp((a.life - 45) / 30, 0.2, 1) : 1);
      const nome = (0.6 + a.resp / 200) * (0.6 + rep / 150) * (1 + Math.max(0, p.buzz) / 60);
      return B.procura * t.sai * Math.pow(p.fans / B.procuraFas, B.procuraExp) * estilo * nome * Math.pow(t.price / Math.max(1, price), 1.6);
    },
    launchDrop(tier, units, price) {
      const S = UZ.S(), p = S.player, b = p.brand;
      if (!b || b.closed) return { ok: false };
      if (b.drops.some((d) => d.active)) return { ok: false, msg: 'Há um drop em andamento.' };
      const falta = Econ.dropEspera();
      if (falta) return { ok: false, msg: `Próxima coleção em ${falta} ${falta === 1 ? 'dia' : 'dias'}.` };
      const t = Econ.dropTiers[tier];
      units = Math.max(30, Math.round(units)); price = Math.max(20, Math.round(price));
      const cost = units * t.unit;
      if (p.money < cost) return { ok: false, msg: 'Produção custa ' + U.money(cost) };
      Econ.tx(-cost, 'marca', `Produção do drop (${units} peças)`, U.uid('drop'));
      const id = U.uid('dr');
      b.drops.push({ id, tier, units, price, sold: 0, start: S.time.day, end: S.time.day + 30, active: true, revenue: 0, cost });
      UZ.Media.post({ author: 'player', text: `Drop novo da ${b.nome} no ar. ${t.nome}. Corre que é limitado.`, kind: 'divulgacao' });
      return { ok: true, msg: `Drop lançado: ${units} peças a ${U.money(price)}.` };
    },
    brandTick(day) {
      const S = UZ.S(), p = S.player, b = p.brand;
      const d = b.drops.find((x) => x.active);
      if (!d) return;
      const t = Econ.dropTiers[d.tier];
      const age = day - d.start;
      const q = UZ.CFG.BIZ.brand.esfria;
      const demand = Econ.dropProcura(d.tier, d.price) * (1 - q) * Math.pow(q, age - 1) * U.rf(0.6, 1.4);
      const sold = Math.min(d.units - d.sold, Math.floor(demand + (U.r() < demand % 1 ? 1 : 0)));
      if (sold > 0) {
        d.sold += sold; d.revenue += sold * d.price; b.revenue += sold * d.price;
        Econ.tx(sold * d.price, 'marca', `Vendas ${b.nome}`, 'drop_' + d.id + '_' + day);
      }
      if (d.sold >= d.units || day >= d.end) {
        d.active = false;
        const st = d.sold / d.units;
        b.rep = U.clamp(b.rep + (st > 0.9 ? 8 : st > 0.6 ? 3 : st > 0.3 ? -2 : -6) + (t.q - 55) / 20, 0, 100);
        UZ.Media.note('carreira', `Drop encerrado: ${d.sold}/${d.units} vendidas (${Math.round(st * 100)}%). Reputação da marca: ${Math.round(b.rep)}.`, { tone: st > 0.6 ? 'good' : 'bad' });
        if (st >= 1) UZ.Media.news('negocios', `Drop da ${b.nome} esgota`, `${p.artName} prova força comercial.`, { minInf: 20 });
        UZ.Attr.recalc();
      }
    },
    closeBrand() {
      const p = UZ.S().player;
      if (!p.brand) return { ok: false };
      p.brand.closed = true;
      UZ.Attr.recalc();
      return { ok: true, msg: 'Marca encerrada. Sem mais custos de operação.' };
    },

    // ======================= PRODUTORA PRÓPRIA =======================
    myProdutora() { return Object.values(UZ.S().orgs).find((o) => o.owner === 'player' && o.type === 'label' && !o.closed) || null; },
    createProdutora(nome) {
      const S = UZ.S(), p = S.player, B = UZ.CFG.BIZ.produtora;
      if (Econ.myProdutora()) return { ok: false, msg: 'Você já tem uma produtora.' };
      const chk = UZ.Attr.meets(B.req);
      if (!chk.ok) return { ok: false, msg: 'Para abrir produtora: ' + UZ.Attr.reqText(B.req) };
      if (p.money < B.cost) return { ok: false, msg: 'Investimento (estúdio, CNPJ, equipe): ' + U.money(B.cost) };
      nome = (nome || '').trim().slice(0, 26);
      if (nome.length < 2) return { ok: false, msg: 'Dê um nome à produtora.' };
      Econ.tx(-B.cost, 'negocios', 'Abertura da produtora ' + nome, 'prod_' + S.time.day);
      const id = U.uid('pd');
      S.orgs[id] = { id, type: 'label', kind: 'produtora', owner: 'player', nome, roster: [], req: { pop: 0, resp: 0, skill: 0 }, share: 1 - B.share, marketing: 1.25, studioQ: B.studioQ, pendingShare: 0, founded: S.time.day, desc: 'Sua produtora.' };
      UZ.Media.news('negocios', `${p.artName} abre a produtora ${nome}`, 'Estúdio próprio e olho em novos talentos.');
      return { ok: true, msg: `${nome} aberta! Estúdio próprio liberado e você pode contratar artistas.` };
    },
    signToProdutora(charId) {
      const S = UZ.S(), pr = Econ.myProdutora(), c = S.chars[charId];
      if (!pr || !c || !c.art) return { ok: false };
      if (c.art.labelId) return { ok: false, msg: `${c.nome} já tem contrato.` };
      if (UZ.Chars.artistPop(c) > UZ.CFG.BIZ.produtora.popMax(S.player.attrs.inf)) return { ok: false, msg: 'Artista grande demais para a produtora agora.' };
      if (UZ.Rel.level(charId) < 1) return { ok: false, msg: 'Construa uma relação primeiro (1 coração).' };
      const chance = 0.4 + UZ.Rel.level(charId) * 0.1 + (S.player.attrs.inf - 40) / 100;
      if (!U.chance(U.clamp(chance, 0.1, 0.9))) {
        UZ.Media.zap(charId, 'Agradeço, mas vou seguir independente por enquanto.', false);
        return { ok: true, msg: `${c.nome} recusou a proposta.` };
      }
      c.art.labelId = pr.id; pr.roster.push(charId);
      c.art.activity = Math.max(22, Math.round(c.art.activity * 0.8));
      UZ.Rel.change(charId, 0.5, 'Assinou com sua produtora');
      UZ.Media.news('negocios', `${c.nome} assina com a ${pr.nome}`, `Aposta de ${S.player.artName} no futuro da cena.`);
      return { ok: true, msg: `${c.nome} assinou com a ${pr.nome}!` };
    },
    releaseFromProdutora(charId) {
      const S = UZ.S(), pr = Econ.myProdutora(), c = S.chars[charId];
      if (!pr || !c) return { ok: false };
      pr.roster = pr.roster.filter((x) => x !== charId); c.art.labelId = null;
      UZ.Rel.change(charId, -0.6, 'Saiu da produtora');
      return { ok: true, msg: `${c.nome} saiu da produtora.` };
    },
    closeProdutora() {
      const S = UZ.S(), pr = Econ.myProdutora();
      if (!pr) return { ok: false };
      pr.roster.forEach((id) => { const c = S.chars[id]; if (c) c.art.labelId = null; });
      pr.roster = []; pr.closed = true;
      return { ok: true, msg: 'Produtora encerrada.' };
    },
  };

  UZ.Econ = Econ;
})(typeof window !== 'undefined' ? window : globalThis);
