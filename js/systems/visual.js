/* UNDERZ — VISUAL: o que cada personagem veste e como é por fora.
 * look = { v:2, g:'m'|'f' (corpo), pele, cabelo:{tipo,cor}, barba:{tipo,cor}, sobrancelha ('' = cor do cabelo), olhos, roupas:{ torso, pernas, ... } }
 * As peças são números do painel de personalização: femininas de 1 a 247, masculinas de 1001 a 1274. Quem pinta é js/ui/avatar/motor.js.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});

  const TIPOS = ['torso', 'pernas', 'calcados', 'pulso', 'pescoco', 'brincos', 'cabeca', 'oculos'];
  const PELES = ['#2e0d00', '#4a1a07', '#67260d', '#833314', '#a04826', '#be5e38', '#db734a', '#e48859', '#ed9d68', '#f6b277', '#ffc786', '#ffc996', '#ffcba5', '#ffd9bc', '#ffe6d3'];
  const PELOS = [['Preto', '#262223'], ['Castanho escuro', '#3d2415'], ['Castanho', '#5f3820'], ['Castanho claro', '#8a5a34'], ['Acaju', '#6e2a1b'], ['Ruivo', '#b5481d'], ['Ruivo claro', '#d9803a'], ['Loiro escuro', '#b98a45'], ['Loiro', '#e3b653'], ['Platinado', '#f0e2b8'], ['Grisalho', '#8e8f92'], ['Branco', '#ececea']];
  const CABELOS = [...PELOS, ['Vermelho', '#c8242b'], ['Azul', '#2c62c9'], ['Verde', '#2f9a4e'], ['Rosa', '#e0609a'], ['Verde neon', '#5bffb0'], ['Roxo', '#c45cff'], ['Amarelo', '#ffd23f']];
  const OLHOS = [['Branco', '#ffffff'], ['Castanho escuro', '#4a2a17'], ['Castanho', '#7d4a24'], ['Mel', '#c98a2e'], ['Verde escuro', '#2f6b3c'], ['Verde', '#5fae57'], ['Azul escuro', '#2450a0'], ['Azul claro', '#6db7ea'], ['Cinza', '#9aa3ad'], ['Violeta', '#8a55c4'], ['Vermelho', '#c8242b'], ['Rosa', '#ee7fb4']];
  const PENTEADOS = {
    f: ['Careca', 'Rabo cacheado', 'Solto ondulado', 'Black power', 'Lateral raspada', 'Curto cacheado', 'Raspado', 'Liso com franja', 'Rabo curto', 'Coque', 'Tranças', 'Tranças de lado', 'Rabo longo'],
    m: ['Careca', 'Flat top', 'Topete', 'Curto crespo', 'Degradê', 'Máquina baixa', 'Comprido', 'Franja', 'Cacheado cheio', 'Espetado', 'Nagô', 'Twists', 'Curto cacheado'],
  };
  const BARBAS = ['Sem barba', 'Bigode e mosca', 'Bigode', 'Cavanhaque', 'Queixo', 'Cavanhaque cheio', 'Barba cheia'];

  // de qual tipo é cada peça, pelo número
  const FAIXAS = [[1, 30, 0], [31, 60, 1], [61, 77, 7], [78, 92, 4], [93, 112, 2], [113, 142, 5], [143, 162, 3], [163, 192, 6], [193, 199, 7], [200, 205, 0], [1001, 1032, 0], [1033, 1062, 1], [1063, 1082, 2], [1083, 1112, 6], [1113, 1137, 7], [1138, 1157, 4], [1158, 1177, 5], [1178, 1197, 3], [1198, 1203, 0],
    [206, 225, 0], [226, 240, 1], [241, 244, 2], [245, 245, 4], [246, 247, 6], [1204, 1234, 0], [1235, 1253, 1], [1254, 1260, 2], [1261, 1261, 3], [1262, 1264, 4], [1265, 1272, 6], [1273, 1274, 7]];
  const tipo = (id) => { const f = FAIXAS.find(([a, b]) => id >= a && id <= b); return f ? TIPOS[f[2]] : null; };

  // roupas antigas da loja -> [peça masculina, peça feminina]; as novas têm peça própria (js/data/roupas.js, item 'p' + número)
  const LOJA = {
    c01: [1201, 204], c02: [1024, 24], c03: [1004, 5], c04: [1025, 9], c05: [1008, 17], c06: [1021, 19], c48: [1027, 13],
    c07: [1018, 203], c08: [1020, 18], c09: [1203, 21], c10: [1202, 202], c47: [1017, 6], c53: [1002, 4],
    c11: [1032, 8], c12: [1028, 3], c13: [1030, 22], c14: [1031, 16], c49: [1029, 10], c54: [1019, 7],
    c15: [1053, 55], c16: [1038, 36], c17: [1058, 35], c18: [1055, 52], c50: [1040, 47],
    c20: [1073, 96], c21: [1080, 98], c22: [1071, 101], c23: [1078, 97], c24: [1081, 111], c51: [1065, 95],
    c25: [1089, 163], c26: [1107, 169], c27: [1096, 165], c28: [1104, 178], c52: [1112, 192],
    c29: [1143, 79], c30: [1141, 82], c31: [1138, 78], c32: [1149, 84],
    c33: [1182, 145], c34: [1179, 143], c35: [1178, 144], c36: [1184, 153],
    c37: [1121, 63], c38: [1113, 74], c39: [1124, 67], c43: [1163, 134],
  };

  // roupas simples, livres na criação do personagem [peça, nome]; 0 = nada
  const NADA = [0, 'Nada'];
  const INICIO = {
    f: {
      torso: [[204, 'Cropped preto'], [205, 'Cropped branco'], [202, 'Manga longa preta'], [203, 'Manga longa branca']],
      pernas: [[53, 'Baggy areia'], [54, 'Moletom cinza'], [51, 'Legging preta'], [52, 'Flare café'], [55, 'Ciclista preto'], [57, 'Bermuda taupe'], [56, 'Short creme'], [58, 'Mini grafite'], [59, 'Plissada marfim'], [60, 'Midi cacau']],
      calcados: [[96, 'Converse Chuck Taylor'], [95, 'Vans Knu Skool'], [93, 'Nike Air Force 1'], [109, 'Dr. Martens 1461']],
      cabeca: [NADA, [192, 'Faixa BUFF'], [163, 'Boné adidas'], [169, 'Gorro Carhartt'], [183, 'Chapéu Columbia']],
      oculos: [NADA, [194, 'Grau retangular'], [199, 'Grau redondo'], [198, 'Grau tartaruga'], [71, 'Escuro cinza']],
      pescoco: [NADA, [79, 'Cruz prata'], [83, 'Pérolas'], [91, 'Fita violeta'], [88, 'Bandana vermelha']],
      brincos: [NADA, [134, 'Argola prata'], [139, 'Argola ouro'], [133, 'Ponto prata'], [130, 'Pérola']],
    },
    m: {
      torso: [[1200, 'Camiseta branca'], [1201, 'Camiseta preta'], [1198, 'Regata branca'], [1199, 'Regata preta'], [1202, 'Manga longa preta'], [1203, 'Manga longa branca']],
      pernas: [[1055, 'Baggy grafite'], [1056, 'Baggy areia'], [1058, 'Jeans retalhos'], [1053, 'Short preto'], [1054, 'Short cinza'], [1061, 'Cargo camuflado']],
      calcados: [[1073, 'Converse Chuck Taylor'], [1065, 'Vans Old Skool'], [1063, 'Nike Air Force 1'], [1074, 'Dr. Martens 1460']],
      cabeca: [NADA, [1083, 'Boné Lacoste'], [1092, 'Boina Kangol'], [1101, 'Bucket Kangol'], [1112, 'Faixa Supreme']],
      oculos: [NADA, [1133, 'Grau Ray-Ban'], [1134, 'Grau Ray-Ban redondo'], [1135, 'Grau Persol'], [1118, 'Ray-Ban Wayfarer']],
      pescoco: [NADA, [1139, 'Corrente prata'], [1145, 'Estrela'], [1143, 'Plaquetas'], [1150, 'Bandana vermelha']],
      brincos: [NADA, [1163, 'Argola prata'], [1164, 'Argola ouro'], [1160, 'Estrela prata'], [1162, 'Ponto preto']],
    },
  };

  // guarda-roupa da cidade, por jeito de vestir
  const faixa = (a, b, menos = []) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => !menos.includes(x));
  const CIDADE = {
    m: {
      rua: { torso: [...faixa(1001, 1032), ...faixa(1198, 1234, [1211])], pernas: [...faixa(1033, 1062), ...faixa(1235, 1253)], calcados: [...faixa(1063, 1082), ...faixa(1254, 1260)] },
      sobrio: { torso: [1003, 1007, 1008, 1025, 1028, 1031, 1200, 1201, 1202, 1203], pernas: [1034, 1036, 1039, 1055, 1056], calcados: [1063, 1064, 1074, 1075, 1076] },
      cabeca: [...faixa(1083, 1112), ...faixa(1265, 1272)], oculos: [...faixa(1113, 1137), 1273, 1274], grau: faixa(1133, 1137), pescoco: [...faixa(1138, 1157), ...faixa(1262, 1264)], brincos: faixa(1158, 1177), pulso: [...faixa(1178, 1197), 1261],
    },
    f: {
      rua: { torso: [...faixa(1, 24, [12]), ...faixa(202, 225)], pernas: [...faixa(31, 60, [39, 41]), ...faixa(226, 240)], calcados: [...faixa(93, 112), ...faixa(241, 244)] },
      sobrio: { torso: [6, 17, 202, 203], pernas: [32, 49, 51, 52, 53, 60], calcados: [93, 94, 109, 112] },
      jovem: { torso: [1, 2, 3, 4, 5, 6, 7, 8, 9, 17, 20, 202, 203, 208, 209, 212, 215, 219, 220, 222, 223, 224], pernas: [32, 35, 36, 37, 38, 42, 43, 44, 53, 54, 57, 228, 231, 232, 236, 238, 239, 240], calcados: [93, 94, 95, 96, 97, 98, 99, 100, 242, 244] },
      cabeca: [...faixa(163, 192), 246, 247], oculos: [...faixa(61, 77), ...faixa(193, 199)], grau: faixa(193, 199), pescoco: [...faixa(78, 92), 245], brincos: faixa(113, 142), pulso: faixa(143, 162),
    },
  };

  /** sorteio próprio: a mesma semente dá sempre o mesmo visual, sem mexer no sorteio do jogo */
  function sorteio(semente) {
    let a = 2166136261; for (const x of String(semente)) { a ^= x.codePointAt(0); a = Math.imul(a, 16777619); }
    const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < 4; i++) r();
    return { r, um: (l) => l[Math.floor(r() * l.length)], sim: (p) => r() < p };
  }
  /** corpo de quem é não binário: segue o nome quando ele só existe numa das listas; senão, sorteia */
  const corpoDe = (g, S, nome) => {
    if (g === 'f' || g === 'm') return g;
    const a = S.um(['f', 'm']), n = String(nome || '').split(' ')[0], N = (UZ.DATA && UZ.DATA.names) || {}, f = (N.f || []).includes(n), m = (N.m || []).includes(n);
    return f === m ? a : f ? 'f' : 'm';
  };

  function roupasDe(g, c, S) {
    const C = CIDADE[g], idade = c.age || 25, arte = !!c.art || /artista|mc\b/i.test((c.role || '') + ' ' + (c.sub || ''));
    const sobrio = !arte && (idade >= 42 || /jornalista|A&R|advog|empres|contador|gerente|mãe|pai/i.test(c.sub || ''));
    const P = idade < 18 && C.jovem ? C.jovem : sobrio ? C.sobrio : C.rua, r = {};
    for (const k of ['torso', 'pernas', 'calcados']) r[k] = S.um(P[k]);
    const poe = (k, p, l = C[k]) => { const x = S.um(l); if (S.sim(p)) r[k] = x; };
    if (sobrio) { poe('oculos', 0.4, C.grau); poe('pulso', 0.4); if (g === 'f') poe('brincos', 0.6); return r; }
    poe('cabeca', arte ? 0.36 : 0.24); poe('oculos', arte ? 0.3 : 0.16); poe('pescoco', arte ? 0.6 : 0.25); poe('brincos', g === 'f' ? 0.65 : 0.3); poe('pulso', arte ? 0.55 : 0.3);
    return r;
  }

  const Visual = {
    TIPOS, PELES, PELOS, CABELOS, OLHOS, PENTEADOS, BARBAS, INICIO, LOJA, tipo,

    /** visual novo; c = quem é (idade, papel) para combinar; familia = tom de pele de referência */
    novo(g, semente, c = {}, pele) {
      const S = sorteio(semente), b = corpoDe(g, S, c.realName || c.nome), idade = c.age || 25;
      const i = PELES.indexOf(pele), tom = i < 0 ? PELES[S.um([1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9, 10, 12, 13])] : PELES[Math.max(0, Math.min(PELES.length - 1, i + S.um([-1, 0, 0, 1])))];
      const escuro = PELES.indexOf(tom) < 6, crespo = b === 'f' ? [1, 3, 5, 6, 8, 9, 10, 11] : [1, 3, 4, 5, 8, 10, 11, 12], liso = b === 'f' ? [2, 4, 7, 12, 1, 8, 5] : [2, 4, 5, 6, 7, 9, 12, 8];
      let cor = S.um(['#262223', '#262223', '#262223', '#3d2415', '#3d2415', '#5f3820', escuro ? '#262223' : '#8a5a34', escuro ? '#3d2415' : '#b98a45']);
      const tinta = S.um(['#c8242b', '#2c62c9', '#2f9a4e', '#e0609a', '#f0e2b8', '#c45cff', '#e3b653']), natural = cor;
      if (idade < 40 && S.sim(c.art ? 0.2 : 0.08)) cor = tinta;
      if (idade >= 44 && S.sim(idade >= 54 ? 0.75 : 0.35)) cor = S.um(['#8e8f92', '#8e8f92', '#ececea']);
      const velho = cor === '#8e8f92' || cor === '#ececea';
      const l = { v: 2, g: b, pele: tom, cabelo: { tipo: S.um(escuro ? crespo : liso), cor }, barba: { tipo: 0, cor: velho ? cor : natural }, sobrancelha: cor === natural || velho ? '' : natural, olhos: S.um(['#4a2a17', '#4a2a17', '#7d4a24', '#7d4a24', '#c98a2e', escuro ? '#4a2a17' : '#5fae57', escuro ? '#7d4a24' : '#6db7ea']), roupas: {} };
      if (b === 'm' && idade >= 40 && S.sim(0.15)) l.cabelo.tipo = 0;
      if (b === 'm' && g !== 'n' && idade >= 20 && S.sim(idade >= 40 ? 0.75 : 0.5)) l.barba.tipo = S.um([1, 2, 3, 4, 5, 6]);
      l.roupas = roupasDe(b, c, S);
      return l;
    },

    /** aceita qualquer look (antigo, novo ou vazio) e devolve um visual completo. c = personagem, quando for um */
    normal(look, c) {
      if (look && look.v === 2) return look;
      const o = look || {}, semente = c ? c.id + '|' + c.nome : JSON.stringify([o.skin, o.hair, o.hs, o.top, o.acc, o.g]);
      const S = sorteio(semente), G0 = c ? c.g : o.g, l = Visual.novo(G0, semente, c || {}), g = l.g;
      const peles = { '#f1c7a5': '#ffcba5', '#e0a87e': '#f6b277', '#c98b5e': '#e48859', '#a86b43': '#be5e38', '#8a5232': '#a04826', '#6b3e24': '#833314', '#4a2a18': '#4a1a07' };
      const pelos = { '#111': '#262223', '#2b1a10': '#3d2415', '#4a2c17': '#5f3820', '#7a4a22': '#8a5a34', '#c9a15a': '#e3b653', '#b33': '#c8242b', '#ddd': '#f0e2b8' };
      if (peles[o.skin]) l.pele = peles[o.skin];
      const grisalho = (c && c.age >= 44) && (l.cabelo.cor === '#8e8f92' || l.cabelo.cor === '#ececea');
      if (o.hair && !grisalho) { l.cabelo.cor = pelos[o.hair] || (/^#[0-9a-f]{6}$/i.test(o.hair) ? o.hair : '#262223'); const tingido = ['#c8242b', '#f0e2b8', '#5bffb0', '#c45cff', '#ffd23f'].includes(l.cabelo.cor); l.barba.cor = tingido ? '#3d2415' : l.cabelo.cor; l.sobrancelha = tingido ? '#3d2415' : ''; }
      const jeito = { f: [[5, 6, 8], [2, 1], [3], [12, 7], [4], [10, 11, 9]], m: [[3, 4, 5, 12], [7, 2], [8, 1], [6, 11], [9], [10]] }[g][o.hs];
      if (jeito && l.cabelo.tipo) l.cabelo.tipo = S.um(jeito);
      if (!c) { // jogador: mantém o que ele tinha escolhido
        const I = INICIO[g], claro = /^#(e8e8e8|c6ff3d|ffd23f|4ad3ff)$/i.test(o.top || '');
        l.barba.tipo = 0; l.olhos = '#4a2a17';
        l.roupas = { torso: g === 'f' ? (claro ? 205 : 204) : claro ? 1200 : 1201, pernas: I.pernas[0][0], calcados: I.calcados[0][0] };
        const k = [null, 'cabeca', 'oculos', 'pescoco', 'brincos'][o.acc]; if (k) l.roupas[k] = { cabeca: g === 'f' ? 163 : 1083, oculos: g === 'f' ? 71 : 1118, pescoco: g === 'f' ? 79 : 1139, brincos: g === 'f' ? 139 : 1164 }[k];
      }
      return l;
    },

    /** personagem recém-criado; a família puxa o tom de pele do jogador */
    de(c, jogador) {
      const pele = c.role === 'familia' && jogador && jogador.look && jogador.look.v === 2 ? jogador.look.pele : null;
      return Visual.novo(c.g, c.id + '|' + c.nome, c, pele);
    },
    /** começo do jogador na criação */
    inicial(g, semente) {
      const l = Visual.novo(g, semente), I = INICIO[l.g];
      l.barba.tipo = 0; l.roupas = { torso: I.torso[0][0], pernas: I.pernas[0][0], calcados: I.calcados[0][0] };
      return l;
    },
    /** troca o corpo na criação sem perder pele, cores e olhos */
    trocaCorpo(l, g) {
      if (l.g === g) return l;
      const n = Visual.inicial(g, l.pele + g); return Object.assign(n, { pele: l.pele, sobrancelha: l.sobrancelha, olhos: l.olhos, cabelo: { tipo: n.cabelo.tipo, cor: l.cabelo.cor }, barba: { tipo: 0, cor: l.barba.cor } });
    },

    // ---------- roupas compradas ----------
    /** peça que a roupa da loja mostra no corpo g (0 = não aparece) */
    peca(itemId, g) {
      const x = LOJA[itemId]; if (x) return x[g === 'f' ? 1 : 0];
      const n = /^p\d+$/.test(itemId) ? +itemId.slice(1) : 0; return n && (n > 1000) === (g !== 'f') ? n : 0;
    },
    /** roupas à venda para o visual l: as peças do corpo dele, menos as que ele escolheu na criação, e o que não tem peça (bolsas, anel, grillz, chinelo) */
    vitrine(l) { const suas = Object.values(l.roupas); return UZ.DATA.clothes.filter((c) => (c.peca ? (c.peca > 1000) === (l.g !== 'f') && !suas.includes(c.peca) : !LOJA[c.id])); },
    /** onde a roupa da loja vai no corpo (null = não aparece) */
    lugar(itemId, g) { return tipo(Visual.peca(itemId, g)); },
    /** a peça do armário que está no corpo em cada lugar: a que o jogador vestiu ou, sem escolha, a comprada mais cara */
    vestindo(p) {
      const g = Visual.normal(p.look).g, veste = p.veste || {}, r = {};
      for (const k of TIPOS) {
        if (veste[k] === 'base') continue;
        const l = (p.wardrobe || []).filter((w) => Visual.lugar(w.itemId, g) === k), preco = (w) => (UZ.DATA.clothes.find((c) => c.id === w.itemId) || {}).price || 0;
        const w = l.find((x) => x.uid === veste[k]) || l.filter((x) => x.day >= 0).sort((a, b) => preco(b) - preco(a))[0];
        if (w) r[k] = w;
      }
      return r;
    },
    /** roupas do jogador por cima do visual da criação */
    roupasDo(p) { const g = Visual.normal(p.look).g, r = {}; Object.entries(Visual.vestindo(p)).forEach(([k, w]) => { r[k] = Visual.peca(w.itemId, g); }); return r; },
    /** veste a peça; se ela já está no corpo, volta para a roupa da criação */
    vestir(p, uid) {
      const w = p.wardrobe.find((x) => x.uid === uid), k = w && Visual.lugar(w.itemId, Visual.normal(p.look).g); if (!k) return false;
      const atual = Visual.vestindo(p)[k]; p.veste = p.veste || {}; p.veste[k] = atual && atual.uid === uid ? 'base' : uid; return true;
    },
    /** volta para a roupa da criação naquele lugar do corpo */
    vestirBase(p, k) { (p.veste = p.veste || {})[k] = 'base'; },
    /** saves antigos: converte o jogador e todo mundo */
    migra(data) {
      const p = data.player; if (p) p.look = Visual.normal(p.look);
      const troca = (c) => { if (c && c.look && c.look.v !== 2) { c.look = Visual.normal(c.look, c); if (c.role === 'familia' && p) c.look.pele = Visual.de(c, p).pele; } };
      Object.values(data.chars || {}).forEach(troca);
      // candidatos e equipe da produtora guardam o próprio visual
      const anda = (o, n) => { if (!o || typeof o !== 'object' || n > 7) return; if (o.look && o.look.skin && o.nome) troca(o); for (const k in o) if (k !== 'look') anda(o[k], n + 1); };
      anda(data.orgs, 0); anda(data.pd, 0);
    },
  };
  UZ.Visual = Visual;
})(typeof window !== 'undefined' ? window : globalThis);
