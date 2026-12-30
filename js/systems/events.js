/* UNDERZ — EVENT MANAGER
 * Motor de acontecimentos: elegibilidade, pesos, intervalos mínimos,
 * variações narrativas, decisões e consequências (imediatas ou futuras).
 *
 * Modelo de evento (UZ.DATA.events):
 *  { id, cat, title, text(S,c), cond(S,c), bind(S) -> ctx|null, weight,
 *    cooldown, once, trigger (só por gatilho), notice (sem escolha),
 *    choices: [{ t, req(S,c) -> true|'motivo', fx(S,c) -> texto }] }
 * Instâncias pendentes guardam apenas id + contexto (serializável).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  UZ.DATA = UZ.DATA || {};
  UZ.DATA.events = UZ.DATA.events || [];

  const LBL = { resp: 'Respeito', pop: 'Popularidade', well: 'Bem-estar', skill: 'Habilidade', fans: 'Seguidores', buzz: 'Hype' };

  // ---------- helpers de efeitos usados pelos eventos ----------
  const X = {
    /** já é conhecido(a) fora da própria bolha? muda o texto de tretas e repercussões */
    conhecido: () => UZ.S().player.fans >= UZ.CFG.EVENTS.famaMin,
    /** aplica efeitos e devolve resumo legível */
    /** valor de um acontecimento acompanhando a sua fama (forca 1 = cresce como o cachê) */
    fama(v, forca = 1) { const k = UZ.CFG.SHOWS.feeBase, x = Math.pow(k(UZ.S().player.attrs.inf) / k(35), forca); return U.arred(v * U.clamp(x, 1, 12)); },
    /** pedido de gente próxima acompanhando o quanto você tem */
    bolso(v) { return U.arred(v * U.clamp(Math.pow(Math.max(0, UZ.S().player.money) / 12000, 0.55), 1, 8)); },
    fx(o, src) {
      const S = UZ.S(), out = [];
      src = src || 'Evento';
      ['resp', 'pop', 'well', 'skill', 'buzz'].forEach((k) => {
        if (o[k]) { const v = k === 'resp' && o[k] > 0 ? o[k] * U.clamp(1.05 - S.player.attrs.resp / 110, 0.3, 1) : o[k], d = UZ.Attr.change(k, v, src); if (k !== 'buzz' && Math.abs(d) >= 0.05) out.push(`${LBL[k]} ${U.signed(d, 1)}`); }
      });
      if (o.fans) { const before = S.player.fans; const fv = o.fans > 0 ? Math.min(o.fans, 120 + Math.sqrt(S.player.fans) * 6) : o.fans; UZ.Attr.change('fans', Math.round(fv), src); out.push(`Seguidores ${U.signed(Math.round(S.player.fans - before))}`); }
      if (o.money) {
        const [v, cat, desc] = Array.isArray(o.money) ? o.money : [o.money, 'outros', src];
        UZ.Econ.tx(v, cat || 'outros', desc || src);
        out.push(`${v > 0 ? '+' : ''}${U.money(v)}`);
      }
      if (o.persona) Object.keys(o.persona).forEach((k) => UZ.Attr.persona(k, o.persona[k]));
      if (o.rel) o.rel.forEach(([id, d, hostile]) => {
        if (!id) return;
        const b = UZ.Rel.level(id);
        UZ.Rel.change(id, d, o.why || src, { hostile: !!hostile, silent: true });
        const a = UZ.Rel.level(id);
        out.push(`${UZ.Chars.name(id)}: ${a !== b ? UZ.Rel.label(b) + ' → ' + UZ.Rel.label(a) : (d > 0 ? 'relação melhorou' : 'relação piorou')}`);
      });
      if (o.mood) UZ.Attr.addMood(o.mood[0], o.mood[1], o.mood[2]);
      if (o.energy) { const p = S.player; p.energy = U.clamp(p.energy + o.energy, 0, 8); out.push(`Energia ${U.signed(o.energy)}`); }
      return out.join(' · ');
    },
    roll(p) { return U.chance(U.clamp(p, 0, 1)); },
    // escolhe um contato por filtro
    contact(f) { const l = UZ.Rel.contacts().filter(f); return l.length ? U.pick(l) : null; },
    fam(sub) { return X.contact((x) => x.c.role === 'familia' && (!sub || x.c.sub === sub)); },
    parent() { return X.contact((x) => x.c.role === 'familia' && (x.c.sub === 'mãe' || x.c.sub === 'pai')); },
    friend(min = 2) { return X.contact((x) => x.c.role === 'amigo' && x.lv >= min); },
    n: (id) => UZ.Chars.name(id),
    p: () => UZ.S().player,
    a: () => UZ.S().player.attrs,
    since: (k) => UZ.S().time.day - ((UZ.S().player.last || {})[k] ?? -999),
    monthly: () => UZ.Econ.monthlyCosts().total,
    later(days, id, ctx) { UZ.Time.after(days, 'eventFollow', { id, ctx }); },
  };
  UZ.EX = X;

  const Events = {
    get: (id) => UZ.DATA.events.find((e) => e.id === id),
    lastFired(id) { const l = UZ.S().eventLog[id]; return l ? l.d : -9999; },
    eligible(t, S, ctx) {
      if (t.once && S.eventLog[t.id]) return false;
      const cd = t.cooldown == null ? UZ.CFG.EVENTS.defaultCooldown : t.cooldown;
      if (S.time.day - Events.lastFired(t.id) < cd) return false;
      if (S.pending.some((p) => p.id === t.id)) return false;
      if (!Events.famaOk(t.id, S, ctx)) return false;
      try { return !t.cond || !!t.cond(S, ctx); } catch (e) { console.error('cond', t.id, e); return false; }
    },
    /** acontecimento que supõe gente te conhecendo só sai com público de verdade (tabela em CFG.EVENTS.fama) */
    famaOk(id, S, ctx) {
      const o = UZ.CFG.EVENTS.fama[id];
      if (!o) return true;
      if (S.player.fans < UZ.CFG.EVENTS.famaMin) return false;
      if (o.som && !UZ.Music.playerSongs().length) return false;
      return !o.plateia || !ctx || ctx.crowd == null || ctx.crowd >= o.plateia;
    },
    /** dispara um evento por id (gatilho sistêmico) */
    trigger(id, ctx = {}, force) {
      const S = UZ.S(), t = Events.get(id);
      if (!t) { console.warn('evento inexistente', id); return false; }
      if (!force && !Events.eligible(t, S, ctx)) return false;
      if (ctx.npc && !UZ.Chars.allows(ctx.npc, t.cat)) return false; // limites narrativos de artistas reais
      return Events.fire(t, ctx);
    },
    fire(t, ctx) {
      const S = UZ.S();
      if (t.bind) {
        const b = t.bind(S, ctx);
        if (!b) return false;
        ctx = Object.assign({}, ctx, b);
      }
      if (t.valor) ctx = Object.assign({}, ctx, { v: t.valor(S, ctx) }); // fixado aqui: texto, botão e efeito mostram o mesmo número
      S.eventLog[t.id] = { d: S.time.day, n: ((S.eventLog[t.id] || {}).n || 0) + 1 };
      const inst = { iid: U.uid('ev'), id: t.id, ctx, day: S.time.day };
      let text;
      try { text = typeof t.text === 'function' ? t.text(S, ctx) : U.tpl(t.text, ctx); } catch (e) { console.error(e); text = ''; }
      inst.text = text;
      inst.title = typeof t.title === 'function' ? t.title(S, ctx) : t.title;
      if (t.notice) {
        // acontecimento sem decisão: aplica e notifica
        let r = '';
        try { r = t.fx ? t.fx(S, ctx) || '' : ''; } catch (e) { console.error(e); }
        UZ.Media.note(t.app || 'sistema', `${inst.title}: ${text}${r ? ' (' + r + ')' : ''}`, { tone: t.tone || 'info' });
        (S.eventHistory = S.eventHistory || []).unshift({ d: S.time.day, title: inst.title, r });
        if (S.eventHistory.length > 60) S.eventHistory.length = 60;
        return true;
      }
      S.pending.push(inst);
      UZ.bus.emit('pending', inst);
      return true;
    },
    // escolhas renderizáveis de uma instância
    choicesOf(inst) {
      const S = UZ.S(), t = Events.get(inst.id);
      if (!t) return [];
      return t.choices.map((c, i) => {
        let ok = true, why = '';
        if (c.req) { const r = c.req(S, inst.ctx); if (r !== true) { ok = false; why = typeof r === 'string' ? r : 'Indisponível'; } }
        return { i, t: typeof c.t === 'function' ? c.t(S, inst.ctx) : c.t, ok, why, hint: c.hint || '' };
      });
    },
    choose(iid, idx) {
      const S = UZ.S();
      const k = S.pending.findIndex((p) => p.iid === iid);
      if (k < 0) return null;
      const inst = S.pending[k], t = Events.get(inst.id);
      const ch = t && t.choices[idx];
      if (!ch) return null;
      if (ch.req && ch.req(S, inst.ctx) !== true) return null;
      S.pending.splice(k, 1);
      const rotulo = typeof ch.t === 'function' ? ch.t(S, inst.ctx) : ch.t; // antes do efeito: ele pode mudar quem está no texto
      let res;
      try { res = ch.fx(S, inst.ctx); } catch (e) { console.error('fx', t.id, e); res = ''; }
      const out = typeof res === 'object' && res ? res : { text: res || '' };
      (S.eventHistory = S.eventHistory || []).unshift({ d: S.time.day, title: inst.title, choice: rotulo, r: out.text });
      if (S.eventHistory.length > 60) S.eventHistory.length = 60;
      UZ.bus.emit('resolved', { inst, out });
      return out;
    },
    // ao avançar dias, decisões não tomadas expiram com a primeira opção "passiva"
    expireOld() {
      const S = UZ.S();
      S.pending.filter((p) => S.time.day - p.day > 3).forEach((p) => {
        const t = Events.get(p.id);
        const idx = t && t.choices.findIndex((c) => c.passive);
        Events.choose(p.iid, idx >= 0 ? idx : t ? t.choices.length - 1 : 0);
      });
    },
    // sorteio diário (evento com tag só sai na hora: depois de um show, festa, rolê, corre...)
    daily(day) {
      const S = UZ.S();
      Events.expireOld();
      if (day < 2) return;
      if (S.pending.length >= 2) return;
      if (!U.chance(UZ.CFG.EVENTS.dailyChance)) return;
      const pool = UZ.DATA.events.filter((t) => !t.trigger && !t.tag && Events.eligible(t, S, {}));
      for (let tries = 0; tries < 4 && pool.length; tries++) {
        const t = U.pickW(pool, (t) => (typeof t.weight === 'function' ? t.weight(S) : t.weight || 1) * Events.novidade(t));
        if (!t) return;
        if (Events.fire(t, {})) return;
        pool.splice(pool.indexOf(t), 1);
      }
    },
    novidade: (t) => 1 / (1 + ((UZ.S().eventLog[t.id] || {}).n || 0) * UZ.CFG.EVENTS.cansa),
    // ganchos contextuais (ex.: depois de um rolê)
    maybe(tag, ctx) {
      const S = UZ.S();
      if (!U.chance(UZ.CFG.EVENTS.tagChance) || S.pending.length >= 2) return;
      const pool = UZ.DATA.events.filter((t) => t.tag === tag && Events.eligible(t, S, ctx));
      for (let k = 0; k < 3 && pool.length; k++) {
        const t = U.pickW(pool, (x) => (x.weight || 1) * Events.novidade(x));
        if (Events.fire(t, Object.assign({}, ctx))) return;
        pool.splice(pool.indexOf(t), 1);
      }
    },
  };

  UZ.Events = Events;
})(typeof window !== 'undefined' ? window : globalThis);
