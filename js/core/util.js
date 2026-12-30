/* UNDERZ — utilitários básicos (sem dependência de DOM).
 * Todos os arquivos do jogo se registram no namespace global UZ.
 * O gerador aleatório é determinístico e seu estado fica salvo na campanha,
 * então carregar um save continua a mesma "linha do tempo" de sorteios.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});

  // ---------- RNG determinístico (mulberry32) ----------
  const RNG = {
    s: 123456789,
    seed(n) { this.s = (n >>> 0) || 1; },
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
  UZ.RNG = RNG;

  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const DIAS_LONGO = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  const U = {
    r: () => RNG.next(),
    ri: (a, b) => a + Math.floor(RNG.next() * (b - a + 1)),
    rf: (a, b) => a + RNG.next() * (b - a),
    chance: (p) => RNG.next() < p,
    pick: (arr) => (arr && arr.length ? arr[Math.floor(RNG.next() * arr.length)] : undefined),
    pickW(arr, wfn) {
      let tot = 0;
      const ws = arr.map((x) => { const w = Math.max(0, wfn(x) || 0); tot += w; return w; });
      if (tot <= 0) return undefined;
      let r = RNG.next() * tot;
      for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
      return arr[arr.length - 1];
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RNG.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    sample(arr, n) { return U.shuffle(arr).slice(0, n); },
    gauss(m = 0, sd = 1) {
      const u = 1 - RNG.next(), v = RNG.next();
      return m + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    /** arredonda como gente fala: de 50 em 50, de 100 em 100, de 1.000 em 1.000 */
    arred(v) { const p = v < 1000 ? 50 : v < 10000 ? 100 : 1000; return Math.max(50, Math.round(v / p) * p); },
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    sum: (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0),
    avg: (arr, f = (x) => x) => (arr.length ? U.sum(arr, f) / arr.length : 0),
    by: (k, desc) => (a, b) => (desc ? b[k] - a[k] : a[k] - b[k]),
    round: (v, d = 0) => { const m = Math.pow(10, d); return Math.round(v * m) / m; },
    // id único global por campanha (o contador mora no state)
    uid(prefix = 'x') {
      const S = UZ.S && UZ.S();
      const n = S ? ++S.meta.nextId : Math.floor(Math.random() * 1e9);
      return prefix + n.toString(36);
    },
    clone: (o) => JSON.parse(JSON.stringify(o)),
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    // substitui {chave} por valores do contexto
    tpl(str, ctx) {
      if (Array.isArray(str)) str = U.pick(str);
      return String(str).replace(/\{(\w+)\}/g, (m, k) => {
        if (ctx && ctx[k] != null) return ctx[k];
        const low = k.toLowerCase();
        if (k.length === 1 && ctx && ctx[low] != null) { const v = String(ctx[low]); return v.charAt(0).toUpperCase() + v.slice(1); }
        return m;
      });
    },

    // ---------- Formatação ----------
    money(v, cents) {
      const neg = v < 0; v = Math.abs(v);
      const s = v.toLocaleString('pt-BR', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
      return (neg ? '-' : '') + 'R$ ' + s;
    },
    num(v) {
      v = Math.round(v);
      if (Math.abs(v) >= 1e6) return (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
      if (Math.abs(v) >= 1e4) return (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
      return v.toLocaleString('pt-BR');
    },
    full: (v) => Math.round(v).toLocaleString('pt-BR'),
    pct: (v) => Math.round(v) + '%',
    signed: (v, d = 0) => (v > 0 ? '+' : '') + U.round(v, d),

    // ---------- Calendário ----------
    // dia 0 = data de início configurada; cálculos em UTC para não sofrer fuso
    date(day) {
      const base = UZ.CFG ? UZ.CFG.START.date : '2027-01-04';
      const [y, m, d] = base.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d + day));
    },
    wd: (day) => U.date(day).getUTCDay(), // 0 = domingo
    dom: (day) => U.date(day).getUTCDate(),
    month: (day) => U.date(day).getUTCMonth(),
    year: (day) => U.date(day).getUTCFullYear(),
    isWeekend: (day) => { const w = U.wd(day); return w === 0 || w === 6; },
    fmtDate(day, opt = {}) {
      const d = U.date(day);
      const base = `${String(d.getUTCDate()).padStart(2, '0')} ${MESES[d.getUTCMonth()]}`;
      if (opt.seco) return base; // sem dia da semana: só onde ele já aparece ao lado
      if (opt.short) return `${DIAS[d.getUTCDay()]}, ${base}`;
      return `${DIAS[d.getUTCDay()]}, ${base} ${d.getUTCFullYear()}`;
    },
    fmtDateLong(day) {
      const d = U.date(day);
      return `${DIAS_LONGO[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES_LONGO[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
    },
    monthName: (m) => MESES_LONGO[m],
    monthShort: (m) => MESES[m],
    dayName: (w) => DIAS[w],
    dayNameLong: (w) => DIAS_LONGO[w],
    dname: (day) => DIAS[U.wd(day)],
    // preposição certa antes do nome de um lugar: 'na Casa X', 'no Bar Y'
    noNa: (nome) => (/^(Praça|Galeria|Biblioteca|Central|Esquina|Quadra|Arena|Academia|Fábrica|Casa|Cápsula|Escola|Rua|Laje|Feira|Ocupação|Estação|Vila|Associação|Tenda|Sala|Usina|Meretriz|Audio|Vibra|D-Edge|Neo)\b/.test(nome) ? 'na ' : 'no ') + nome,
    // dia como se fala numa conversa: hoje, amanhã, sábado, quinta
    fala: (day) => { const t = UZ.S ? UZ.S().time.day : null; if (day === t) return 'hoje'; if (day === t + 1) return 'amanhã'; return DIAS_LONGO[U.wd(day)].replace('-feira', ''); },
    mname: (day) => MESES[U.month(day)],
    since: (day) => U.ago(UZ.S().time.day, day),
    rel(dayFrom, dayTo) {
      const d = dayTo - dayFrom;
      if (d === 0) return 'hoje';
      if (d === 1) return 'amanhã';
      if (d === -1) return 'ontem';
      if (d > 0) return `em ${d} dias`;
      return `há ${-d} dias`;
    },
    ago(dayNow, day) {
      const d = dayNow - day;
      if (d <= 0) return 'hoje';
      if (d === 1) return 'ontem';
      if (d < 7) return d + 'd';
      if (d < 60) return Math.floor(d / 7) + 'sem';
      if (d < 730) return Math.floor(d / 30) + 'm';
      return Math.floor(d / 365) + 'a';
    },
    // primeiro dia (índice) do mês seguinte
    daysInMonth(day) { const d = U.date(day); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); },
  };
  UZ.U = U;
})(typeof window !== 'undefined' ? window : globalThis);
