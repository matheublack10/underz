/* UNDERZ — app do celular: PicadilhaStore (roupas).
 * Também guarda UZ.Lojas: simulação "antes e depois" e a folha de confirmação usadas por Quarto Andar e MyCar.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state, act = Phone.act;

  // ======================================================================
  // Comum às três lojas
  // ======================================================================
  const n1 = (v) => (Math.round(v * 10) / 10 || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const s1 = (v) => (Math.round(v * 10) / 10 > 0 ? '+' : '') + n1(v);

  function foto() {
    const s = S(), p = s.player, real = p.attrs.life;
    const life = U.clamp(Object.values(UZ.Attr.lifeParts(p, s.time.day)).reduce((a, b) => a + b, 0), 0, 100);
    p.attrs.life = life; // o custo de vida depende do Life Style
    const mes = UZ.Econ.monthlyCosts().total;
    p.attrs.life = real;
    return { life, mes, grana: p.money };
  }
  /** Calcula o efeito de uma mudança sem aplicar nada: muda cópias, lê os managers e devolve tudo ao lugar. */
  function simula(muda) {
    const p = S().player, antes = foto();
    const g = { homeId: p.homeId, ownedHomes: p.ownedHomes, vehicles: p.vehicles, wardrobe: p.wardrobe, money: p.money };
    try {
      p.ownedHomes = [...p.ownedHomes]; p.vehicles = [...p.vehicles]; p.wardrobe = [...p.wardrobe];
      muda(p);
      return { antes, depois: foto() };
    } finally { Object.assign(p, g); }
  }

  /** Folha de confirmação: título, desenho, tabela "Hoje / Depois", avisos. */
  function confirma({ titulo, nome, arte, sim, notas, botao, ok, aprox }) {
    const { antes: a, depois: d } = sim;
    const linha = (r, x, y, tom) => h('tr', h('th', { scope: 'row' }, r), h('td', x), h('td' + (tom ? '.' + tom : ''), y));
    UI.modal((box, close) => {
      box.append(h('h2.disp', titulo), h('p.loj-nome', nome));
      if (arte) box.append(arte);
      box.append(
        h('table.loj-conta',
          h('thead', h('tr', h('td'), h('th', { scope: 'col' }, 'Hoje'), h('th', { scope: 'col' }, 'Depois'))),
          h('tbody',
            linha('Seu dinheiro', U.money(Math.round(a.grana)), (aprox ? '~' : '') + U.money(Math.round(d.grana)), d.grana < 0 ? 'bad' : ''),
            linha('Contas do mês', U.money(a.mes), U.money(d.mes), d.mes > a.mes ? 'loj-sobe' : d.mes < a.mes ? 'good' : ''),
            linha('Life Style', n1(a.life), n1(d.life), d.life - a.life > 0.05 ? 'good' : a.life - d.life > 0.05 ? 'bad' : ''))),
        h('ul.loj-notas', (notas || []).filter(Boolean).map((t) => h('li', t))),
        h('div.loj-acoes',
          h('button.btn.red', { onclick: () => { close(); ok(); } }, botao),
          h('button.btn.ghost', { onclick: close }, 'Cancelar')));
    }, { cls: 'loj-modal' });
  }

  // cascata de entrada quando o próprio app troca de prateleira (a casca só cuida das abas)
  let entra = false;
  const L = (UZ.Lojas = {
    n1, s1, simula, confirma,
    svg: (caixa, miolo, cls) => h('span.' + cls, { 'aria-hidden': 'true', html: `<svg viewBox="${caixa}" xmlns="http://www.w3.org/2000/svg">${miolo}</svg>` }),
    trocar(chave, v) { st.opt[chave] = v; entra = true; Phone.redraw(); },
    /** devolve true uma única vez após trocar() */
    entrou() { const e = entra; entra = false; return e; },
    cascata(el) { if (L.entrou()) { el.classList.add('loj-entra'); setTimeout(() => el.classList.remove('loj-entra'), 900); } [...el.children].forEach((c, i) => c.style.setProperty('--i', i)); return el; },
    falta: (v) => `Faltam ${U.money(Math.ceil(v))}`,
  });

  // ======================================================================
  // Desenhos das peças (120 x 120): corpo na cor da peça, detalhe claro ou escuro conforme o tom
  // ======================================================================
  function luz(cor) {
    const x = cor.replace('#', ''), f = x.length === 3 ? [...x].map((c) => c + c).join('') : x;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
    return 0.3 * r + 0.59 * g + 0.11 * b;
  }
  const R = (d, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="var(--d)" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
  const D = (d) => `<path d="${d}" fill="var(--d)"/>`;
  const B = (d) => `<path d="${d}" fill="var(--c)"/>`;
  const LN = (d, w, extra = '') => `<path d="${d}" fill="none" stroke="var(--c)" stroke-width="${w}" ${extra}/>`;
  const PONTOS = (xs) => xs.map(([x, y, r = 3]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--d)"/>`).join('');

  const CAMISETA = B('M42 14Q60 28 78 14L106 28 96 54 85 49V108H35V49L24 54 14 28Z') + R('M42 14Q60 32 78 14', 3);
  const MOLETOM = B('M40 24Q42 6 60 6T80 24L98 32 110 96 95 99 87 62V110H33V62L25 99 10 96 22 32Z') + R('M43 27Q60 46 77 27M53 34V52M67 34V50', 3) + R('M33 102H87', 3);
  const JAQUETA = B('M44 12H76L98 24 110 94 95 98 87 58V108H33V58L25 98 10 94 22 24Z') + R('M44 12L60 24 76 12M60 24V108', 3);
  const CALCA = (barra, larg = 0) => B(`M36 10H84L${92 + larg} ${barra}H66L60 46 54 ${barra}H${28 - larg}Z`) + R('M35 20H85M60 20V44', 3);
  const TENIS = B('M14 50Q24 58 36 48L48 38 74 62Q104 66 108 82V86H12Z') + D('M10 88H110V95Q110 98 106 98H14Q10 98 10 95Z');
  const ALTO = B('M22 22H50L53 46 76 64Q104 68 108 82V86H18Z') + D('M14 88H110V95Q110 98 106 98H18Q14 98 14 95Z');
  const BONE = B('M20 74Q20 30 58 30T94 70L116 78Q114 88 94 85L20 82Z') + R('M58 30Q46 48 46 80M94 71Q60 62 20 74', 3) + D('M53 24h10v7H53z');
  const CORRENTE = (w, d) => LN('M26 10Q20 84 60 92 100 84 94 10', w, `stroke-dasharray="${d}"`);
  const RELOGIO = B('M44 8H76L80 38H40ZM40 82H80L76 112H44Z') + `<circle cx="60" cy="60" r="29" fill="var(--c)"/><circle cx="60" cy="60" r="21" fill="var(--d)"/>`;
  const PONTEIRO = '<path d="M60 46V60L70 66" fill="none" stroke="var(--c)" stroke-width="4"/><path d="M89 56h6v8h-6z" fill="var(--c)"/>';
  const DENTES = B('M14 40Q60 28 106 40L102 74Q60 90 18 74Z') + R('M32 36V80M46 33V83M60 32V84M74 33V83M88 36V80', 3);

  const PECAS = {
    c01: CAMISETA,
    c02: CAMISETA + R('M42 62L50 46 54 72 62 50 66 72 78 48M42 82Q60 74 80 84', 4),
    c03: CAMISETA + R('M60 68m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M60 68m-16 0a16 16 0 1 0 32 0a16 16 0 1 0-32 0M36 60Q38 96 60 94T84 60', 4, 'stroke-dasharray="9 3"'),
    c04: CAMISETA + D('M35 62H85V72H35Z') + R('M50 82V98M60 82H70V98H60Z', 4),
    c05: CAMISETA + D('M66 44h12v3H66zM70 38h4v15h-4z') + R('M35 100H85', 2),
    c06: CAMISETA + D('M57 30H63V108H57ZM35 54H85V57H35Z'),
    c48: CAMISETA + R('M60 26V108') + PONTOS([[46, 56, 5], [74, 62, 5], [48, 84, 5], [73, 92, 5], [30, 38], [90, 38], [46, 70, 2], [74, 78, 2]]) + D('M48 14L60 28 50 36ZM72 14L60 28 70 36Z'),
    c07: MOLETOM + R('M46 76H74L80 96H40Z'),
    c08: MOLETOM + D('M40 60H80V68H40ZM46 72H74V78H46Z'),
    c09: MOLETOM + D('M60 54L65 67 79 67 68 76 72 90 60 82 48 90 52 76 41 67 55 67Z'),
    c10: MOLETOM + R('M60 38V102M44 80V94M76 80V94') + D('M68 58h12v7H68z'),
    c47: MOLETOM + D('M24 36L30 34 24 98 17 97ZM96 36L90 34 96 98 103 97Z') + R('M60 38V102', 3) + D('M33 70H87V78H33Z'),
    c53: MOLETOM + D('M66 52L46 78H58L52 98 76 70H63Z'),
    c11: JAQUETA + D('M33 58L87 36V48L33 70Z') + R('M42 84V96M78 84V96'),
    c12: JAQUETA + R('M40 44H54V58H40ZM66 44H80V58H66ZM36 80L52 76M38 86L50 84M70 90L84 84', 3),
    c13: JAQUETA + R('M31 38H89M33 54H87M33 70H87M33 86H87M20 46L31 50M17 64L29 68M14 80L27 84M100 46L89 50M103 64L91 68M106 80L93 84', 3),
    c14: JAQUETA + D('M44 12L60 24 52 48 36 30ZM76 12L60 24 68 48 84 30Z') + R('M66 52L54 108M72 78L84 72M36 78L46 82', 3),
    c49: JAQUETA + D('M12 86L27 90 25 98 10 94ZM108 86L93 90 95 98 110 94ZM33 100H87V108H33Z') + R('M42 44V56Q42 62 47 62T52 56V44', 5),
    c54: JAQUETA + R('M33 52L60 70 87 52M33 66L60 84 87 66', 6),
    c15: CALCA(66, 4) + R('M44 20V32M76 20V32M30 58H54M66 58H90', 3),
    c16: CALCA(110, 1) + R('M30 56H48V76H30ZM72 56H90V76H72ZM30 62H48M72 62H90', 3),
    c17: CALCA(110, 9) + R('M38 20Q40 34 50 34M82 20Q80 34 70 34M27 102H54M66 102H93', 3),
    c18: CALCA(110, -3) + R('M46 24L42 108M74 24L78 108', 2),
    c50: CALCA(110, -4) + D('M40 40L48 38 45 80 39 82ZM74 40L80 42 81 82 76 78Z'),
    c19: LN('M52 74Q56 46 78 48T100 74', 15) + B('M8 70Q12 66 24 70L60 76H108Q114 77 112 88 110 92 102 92H16Q6 90 8 70Z') + R('M10 83H111', 3),
    c20: TENIS + R('M46 46L38 58M54 52L46 64M62 58L54 70M84 86Q84 70 104 72', 3),
    c21: TENIS + D('M30 84L66 66 72 71 44 84Z') + R('M48 44L42 52M55 50L49 58', 3),
    c22: ALTO + R('M50 34L40 38M52 44L42 48M58 52L48 58M66 58L56 66M86 86Q84 74 102 74', 3) + `<circle cx="34" cy="34" r="6" fill="var(--d)"/>`,
    c23: ALTO + D('M22 22H50L51 32H21ZM40 84L50 56 58 62 64 84Z') + R('M70 62L82 84M80 66L92 84', 3),
    c24: B('M14 44Q24 52 36 42L48 32 74 56Q104 60 108 74V78H12Z') + D('M8 80H112L108 90 112 100H92L88 94H40L34 100H8L12 90Z') + R('M46 40L40 50M54 47L48 57M62 54L56 64', 4),
    c51: TENIS + R('M26 84L38 64 48 78 60 62', 4) + R('M84 86Q84 70 104 72M48 44L42 52', 3),
    c25: BONE + D('M64 44H82V50H64ZM64 54H78V59H64Z'),
    c27: BONE + R('M24 52H46M22 62H46M28 42V78M36 36V78', 2) + D('M60 44H84V62H60Z'),
    c28: BONE + PONTOS([[32, 50], [32, 64], [60, 44], [60, 58], [72, 52], [72, 64], [84, 58]]),
    c26: B('M24 76Q20 22 60 20T96 76Z') + D('M20 74H100V96H20Z') + R('M42 26L36 74M60 20V74M78 26L84 74', 3),
    c52: B('M8 46Q46 26 86 44L84 74Q46 58 10 76ZM84 46L100 44 102 72 84 74Z') + B('M98 56L116 78 104 82 92 66ZM92 66L100 104 86 100 84 70Z') + R('M86 46V72M13 53Q48 36 82 50M14 69Q48 52 80 66', 2) + PONTOS([[24, 58, 4], [40, 54, 4], [56, 54, 4], [72, 57, 4]]),
    c29: CORRENTE(6, '9 4'),
    c30: CORRENTE(9, '5 3'),
    c31: CORRENTE(13, '16 4') + `<path d="M26 10Q20 84 60 92 100 84 94 10" fill="none" stroke="var(--d)" stroke-width="3" stroke-dasharray="8 12" stroke-dashoffset="-4"/>`,
    c32: `<path d="M28 6Q24 56 60 62 96 56 92 6" fill="none" stroke="var(--c)" stroke-width="8" stroke-dasharray="7 3"/>` + B('M60 54L84 72 76 104H44L36 72Z') + R('M50 72V88Q50 94 60 94T70 88V72', 6) + PONTOS([[60, 63, 3], [43, 74, 2], [77, 74, 2], [49, 100, 2], [71, 100, 2]]),
    c33: B('M44 6H76L78 34H42ZM42 86H78L76 114H44ZM32 34H88V86H32Z') + D('M40 44H80V74H40Z') + '<path d="M47 50V68M55 50H62V59H55V68H62M68 50V59H75V50M75 59V68" fill="none" stroke="var(--c)" stroke-width="3"/>',
    c34: RELOGIO + PONTEIRO,
    c35: RELOGIO + PONTEIRO + '<circle cx="60" cy="74" r="4" fill="none" stroke="var(--c)" stroke-width="2"/><path d="M42 60h4M74 60h4M60 41v4" stroke="var(--c)" stroke-width="3"/>' + R('M42 24H78M42 96H78', 3),
    c36: RELOGIO + PONTEIRO + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<circle cx="${(60 + Math.cos(a) * 25).toFixed(1)}" cy="${(60 + Math.sin(a) * 25).toFixed(1)}" r="2" fill="var(--d)"/>`; }).join('') + PONTOS([[52, 18, 2], [60, 18, 2], [68, 18, 2], [52, 28, 2], [60, 28, 2], [68, 28, 2], [52, 92, 2], [60, 92, 2], [68, 92, 2], [52, 102, 2], [60, 102, 2], [68, 102, 2]]),
    c37: B('M8 48H112V56L104 58Q102 80 82 80T62 58H58Q58 80 38 80T16 58L8 56Z') + R('M26 72L38 54M74 72L86 54', 4),
    c38: B('M6 50L18 42Q40 38 56 50H64Q80 38 102 42L114 50 104 70Q82 82 66 62H54Q38 82 16 70Z') + D('M20 50Q36 44 48 54 38 70 22 64ZM100 50Q84 44 72 54 82 70 98 64Z'),
    c39: B('M6 38H114V48L108 50V74Q106 84 96 84H76Q66 84 65 74L64 54H56L55 74Q54 84 44 84H24Q14 84 12 74V50L6 48Z') + D('M20 46H48V74H22ZM72 46H100L98 74H72Z'),
    c40: LN('M22 62Q30 14 98 22 108 40 98 62', 6) + B('M16 54H104Q110 82 88 94H32Q10 82 16 54Z') + R('M24 66H96', 4) + D('M84 66h6v14h-6z'),
    c41: LN('M32 48Q34 8 60 8T88 48', 6) + B('M24 44H96V108H24Z') + R('M24 62H96M34 74H86V98H34Z', 3) + D('M54 56h12v12H54z'),
    c42: LN('M42 40Q42 12 60 12T78 40', 7) + B('M22 38H98L108 106H12Z') + R('M20 58Q60 78 100 58', 4) + D('M54 62h12v14H54z') + PONTOS([[32, 80], [32, 96], [46, 88], [74, 88], [88, 80], [88, 96], [60, 98]]),
    c43: LN('M60 30A32 32 0 1 1 59 30', 9) + B('M56 10H64V32H56Z'),
    c44: LN('M60 46A30 30 0 1 1 59 46', 12) + B('M46 22H74L82 34 60 52 38 34Z') + R('M38 34H82M52 34L60 50 68 34', 2),
    c45: DENTES,
    c46: DENTES + PONTOS([[25, 50], [39, 48], [53, 46], [67, 46], [81, 48], [95, 50], [25, 64], [39, 66], [53, 68], [67, 68], [81, 66], [95, 64]]),
  };
  // peça nova sem desenho próprio usa a primeira da categoria
  const MODELO = { camiseta: 'c01', moletom: 'c07', jaqueta: 'c11', calca: 'c16', tenis: 'c20', bone: 'c25', corrente: 'c30', relogio: 'c34', oculos: 'c39', bolsa: 'c40', anel: 'c44' };
  function peca(it) {
    const el = L.svg('0 0 120 120', PECAS[it.id] || PECAS[MODELO[it.cat]] || CAMISETA, 'pic-peca');
    el.style.setProperty('--c', it.cor);
    el.style.setProperty('--d', luz(it.cor) > 0.45 ? '#050407' : '#c9c3d1');
    return el;
  }
  const fundo = (it) => (luz(it.cor) > 0.45 ? 'pic-escuro' : 'pic-claro');

  // ======================================================================
  // PICADILHASTORE
  // ======================================================================
  const TAG = { rua: 'Rua', esporte: 'Esporte', vintage: 'Vintage', luxo: 'Luxo' };

  function prateleiras(atual, comTudo) {
    const p = S().player, conta = {};
    p.wardrobe.forEach((w) => { const it = UZ.DATA.clothes.find((c) => c.id === w.itemId); if (it) conta[it.cat] = (conta[it.cat] || 0) + 1; });
    const b = (k, l, n, arte) => h('button.pic-prat' + (atual === k ? '.on' : ''), { 'aria-pressed': atual === k ? 'true' : 'false', onclick: () => L.trocar('cat', k) }, arte, h('span', l, n ? h('small', n) : null));
    return h('nav.pic-prats', { 'data-rola': 'pic-prats', 'aria-label': 'Tipos de peça' },
      comTudo ? b('tudo', 'Tudo', p.wardrobe.length, h('span.pic-peca', icon('shirt'))) : null,
      Object.entries(UZ.DATA.clothingCats).filter(([k]) => !comTudo || conta[k]).map(([k, l]) => {
        const arte = L.svg('0 0 120 120', PECAS[MODELO[k]] || CAMISETA, 'pic-peca');
        return b(k, l, comTudo ? conta[k] : 0, arte);
      }));
  }

  function comprar(it, preco) {
    const E = UZ.Econ, p = S().player;
    if (!E.canAfford(preco)) return act({ ok: false, msg: `Saldo insuficiente para ${it.nome}: faltam ${U.money(preco - p.money - -UZ.CFG.ECON.creditLimit)}, já contando o cheque especial.` });
    if (p.money - preco >= 0) return act(E.buyClothes(it.id));
    const sim = simula((x) => { x.wardrobe.push({ uid: '_', itemId: it.id, day: S().time.day }); x.money -= preco; });
    confirma({
      titulo: 'Entrar no vermelho?', nome: `${it.nome}, ${U.money(preco)}`, sim, botao: 'Comprar mesmo assim',
      notas: [`Você usa o cheque especial. Juros de ${Math.round(UZ.CFG.ECON.overdraftInterest * 100)}% ao mês sobre o saldo negativo.`, `O limite é ${U.money(UZ.CFG.ECON.creditLimit)}. Dali em diante, as compras ficam bloqueadas.`],
      ok: () => act(E.buyClothes(it.id)),
    });
  }

  function loja(b, p, E) {
    const cat = st.opt.cat || 'camiseta', hoje = S().time.day;
    b.append(prateleiras(cat));
    const itens = UZ.DATA.clothes.filter((c) => c.cat === cat).sort((x, y) => x.price - y.price);
    const grade = UI.paginas('fone-pic-' + cat, itens.map((it) => {
      const tem = p.wardrobe.filter((w) => w.itemId === it.id).length, preco = E.clothesPrice(it);
      const sim = simula((x) => x.wardrobe.push({ uid: '_', itemId: it.id, day: hoje })), ganho = sim.depois.life - sim.antes.life;
      const falta = preco - (p.money - UZ.CFG.ECON.creditLimit), pode = E.canAfford(preco);
      return h('article.pic-prod',
        h('div.pic-placa.' + fundo(it), peca(it), tem ? h('span.pic-tem', icon('check'), tem > 1 ? `Tem ${tem}` : 'Você tem') : null),
        h('div.pic-info',
          h('h4', it.nome),
          h('p.pic-marca', `${it.marca} · ${TAG[it.tag] || it.tag}`),
          h('p.pic-preco', U.money(preco), preco < it.price ? h('s', U.money(it.price)) : null),
          h('p.pic-ganho', h('b', s1(ganho)), ' de Life Style'),
          h('button.btn.sm' + (pode ? '' : '.off'), { 'aria-label': `${pode ? 'Comprar' : L.falta(falta)}: ${it.nome}`, onclick: () => comprar(it, preco) },
            !pode ? L.falta(falta) : preco > p.money ? h('span', 'Comprar', h('small', 'entra no vermelho')) : 'Comprar')));
    }), { cls: 'pic-vitrine' });
    const j = E.job();
    b.append(j && j.discount ? h('p.pic-desc', `Desconto de funcionário: ${Math.round(j.discount * 100)}%`) : '', grade);
  }

  function armario(b, p, E) {
    if (!p.wardrobe.length) { b.append(UI.empty('Armário vazio.')); return; }
    const cfg = UZ.CFG.LIFE, hoje = S().time.day;
    const novo = (w) => Math.max(cfg.freshnessFloor, 1 - (hoje - w.day) / cfg.freshnessDays);
    const pecas = p.wardrobe.map((w) => ({ w, it: UZ.DATA.clothes.find((c) => c.id === w.itemId), f: novo(w) })).filter((x) => x.it);
    const cats = Object.keys(UZ.DATA.clothingCats).filter((k) => pecas.some((x) => x.it.cat === k));
    let cat = st.opt.cat || 'tudo';
    if (cat !== 'tudo' && !cats.includes(cat)) cat = 'tudo';
    b.append(prateleiras(cat, true));
    const linhas = [];
    (cat === 'tudo' ? cats : [cat]).forEach((k) => {
      const grupos = new Map();
      pecas.filter((x) => x.it.cat === k).sort((x, y) => y.it.ls * y.f - x.it.ls * x.f).forEach((x, i) => {
        if (!grupos.has(x.it.id)) grupos.set(x.it.id, { it: x.it, itens: [], pos: i });
        grupos.get(x.it.id).itens.push(x);
      });
      linhas.push(cat === 'tudo' ? h('h3.pic-arara.pag-cola', UZ.DATA.clothingCats[k]) : null,
        ...[...grupos.values()].map(({ it, itens, pos }) => {
          const velha = itens[itens.length - 1], vale = Math.round(it.price * UZ.CFG.ECON.clothesResale);
          const sim = simula((x) => { x.wardrobe = x.wardrobe.filter((w) => w.uid !== velha.w.uid); }), perde = sim.depois.life - sim.antes.life;
          return h('div.pic-peca-linha' + (pos === 0 ? '.pic-usa' : ''),
            h('div.pic-placa.' + fundo(it), peca(it)),
            h('div.pic-quem',
              h('b', it.nome, itens.length > 1 ? h('span.chip', `${itens.length} iguais`) : null),
              h('span.pic-det', `${it.marca} · impacto ${Math.round(itens[0].f * 100)}%`),
              h('span.pic-det', Math.abs(perde) < 0.05 ? 'Vender não muda seu estilo' : `Vender tira ${n1(-perde)} de Life Style`)),
            h('button.btn.sm', { 'aria-label': `Vender ${it.nome} por ${U.money(vale)}`, onclick: () => act(E.sellClothes(velha.w.uid)) }, h('span', 'Vender', h('small', U.money(vale)))));
        }));
    });
    b.append(UI.paginas('fone-pic-arm-' + cat, linhas, { cls: 'pic-armario' }));
  }

  APPS.picadilha = {
    tabs: () => [{ id: 'loja', label: 'Loja' }, { id: 'armario', label: 'Seu armário' }],
    render(b) {
      const p = S().player, E = UZ.Econ;
      (st.tab === 'armario' ? armario : loja)(b, p, E);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
