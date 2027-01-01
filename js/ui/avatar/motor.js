/* UNDERZ — motor do avatar: monta as peças e devolve a imagem pronta.
 * MOTOR roda em segundo plano (Worker) para não travar o jogo; onde isso não existe, roda na própria página.
 * vestir() e pintar() vêm do painel de personalização: ordem das camadas e encaixes já aprovados, não mexer.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});

  function MOTOR(P, fonte, limite) {
    const tela = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const abre = async (s) => {
      if (typeof document !== 'undefined') { const im = new Image(); im.src = s; await im.decode(); return im; }
      const b = atob(s.slice(s.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return createImageBitmap(new Blob([u], { type: s.slice(5, s.indexOf(';')) }));
    };
    const pecas = new Map(); // só as últimas peças abertas ficam na memória; os corpos ficam sempre
    const peca = (nome) => {
      let p = pecas.get(nome); if (p) { pecas.delete(nome); pecas.set(nome, p); return p; }
      p = (async () => {
        const q = await fonte(nome); if (!q) return null;
        const [x, y, w, h, src, corte] = q, l = await Promise.all([src].flat().map(abre)), m = corte && await abre(corte);
        const c = tela(l[0].width, m ? h * 2 : l[0].height), g = c.getContext('2d', { willReadFrequently: true }); for (const im of l) g.drawImage(im, 0, 0); if (m) g.drawImage(m, 0, h);
        return { x, y, w, h, d: g.getImageData(0, 0, c.width, c.height).data };
      })();
      pecas.set(nome, p); p.catch(() => pecas.delete(nome));
      for (const k of pecas.keys()) { if (pecas.size <= limite) break; if (k !== 'feminino' && k !== 'masculino') pecas.delete(k); }
      return p;
    };
    const roupa = (id) => (id ? peca('r' + id) : null);
    const MAIO = [25, 26, 27], BRACELETE = [150, 158], JAQUETA = [1017, 1018, 1019, 1020, 1029, 1030, 1031, 1032, 1204, 1206, 1207, 1210, 1211, 1213, 1217, 1218, 1219, 1223, 1224, 1225, 1230, 1232, 1233, 1234],   // manga larga cobre a pulseira
      PRENDE = id => id >= 163 && id <= 186 || id === 247 || id >= 1083 && id <= 1109 || id >= 1265 && id <= 1272;
    const MANGA = [202, 203, 211, 212, 214, 215, 217, 218, 223, 224, 225, 1017, 1018, 1019, 1020, 1029, 1030, 1031, 1032, 1202, 1203, 1219, 1232, 1233];   // manga comprida: esconde o bracelete de braço
    // manga larga encostada no tronco: limites do tronco [y, esquerda, direita]; por dentro da calça com cinto só o tronco é cortado
    const TRONCO = {
      1204: [[900, 210, 535], [940, 216, 530], [970, 215, 528], [990, 212, 530], [1010, 208, 535], [1030, 200, 550]],
      1206: [[900, 193, 540], [940, 193, 549], [960, 193, 552], [1020, 193, 550], [1030, 193, 552], [1045, 196, 556], [1048, 196, 556], [1053, 186, 557], [1090, 186, 560]],
      1207: [[900, 198, 530], [940, 198, 538], [970, 198, 543], [990, 198, 538], [1010, 198, 535], [1060, 210, 542]],
      1210: [[900, 200, 516], [920, 210, 520], [937, 216, 521], [945, 212, 522], [955, 208, 519], [965, 201, 521], [970, 202, 522], [980, 205, 527], [985, 203, 530], [995, 200, 535], [1000, 199, 537], [1010, 196, 542], [1015, 196, 545], [1030, 196, 550], [1060, 196, 552]],
      1211: [[900, 197, 531], [930, 198, 529], [960, 203, 528], [980, 206, 531], [1000, 207, 537], [1060, 208, 540]],
      1213: [[900, 204, 526], [920, 206, 530], [940, 207, 532], [960, 209, 532], [970, 210, 531], [975, 210, 530], [1010, 208, 532]],
      1217: [[900, 203, 558], [925, 198, 561], [945, 204, 563], [950, 205, 564], [965, 208, 567], [985, 204, 570], [1000, 196, 573], [1015, 191, 576], [1040, 196, 580], [1055, 192, 584], [1060, 175, 585], [1070, 140, 720]],
      1218: [[900, 207, 535], [920, 204, 537], [930, 208, 538], [935, 210, 534], [940, 212, 530], [950, 215, 522], [955, 217, 523], [970, 210, 525], [980, 206, 526], [990, 202, 528], [1000, 201, 530], [1010, 200, 530]],
      1223: [[900, 212, 552], [930, 217, 548], [950, 222, 540], [965, 221, 530], [970, 220, 528], [980, 212, 524], [990, 200, 526], [1000, 199, 528], [1020, 196, 535]],
      1224: [[900, 198, 532], [940, 199, 537], [975, 199, 536], [990, 200, 538], [1020, 200, 541], [1035, 196, 543], [1060, 200, 545]],
      1225: [[900, 208, 534], [920, 212, 540], [940, 217, 544], [960, 221, 548], [980, 221, 552], [1000, 216, 555], [1015, 210, 555], [1045, 205, 555], [1050, 200, 555], [1055, 195, 578], [1060, 177, 600], [1070, 140, 600]],
      1230: [[900, 201, 535], [920, 201, 532], [940, 201, 531], [960, 203, 530], [980, 201, 536], [985, 200, 538], [1000, 200, 543], [1060, 206, 550]],
      1234: [[900, 214, 542], [930, 216, 545], [950, 222, 549], [980, 224, 552], [1000, 218, 558], [1015, 213, 558], [1020, 213, 558], [1030, 214, 554], [1040, 216, 550], [1050, 218, 549], [1060, 205, 548], [1070, 175, 555], [1075, 160, 555]],
       212: [[960, 250, 556], [980, 238, 556], [1000, 232, 552], [1020, 243, 550], [1040, 257, 553], [1060, 262, 552], [1100, 262, 552]], 214: [[940, 255, 516], [980, 245, 532], [1000, 240, 541], [1020, 240, 549], [1040, 241, 556], [1060, 241, 562], [1080, 237, 565], [1092, 243, 572], [1120, 245, 574]], 215: [[950, 246, 519], [1030, 250, 516], [1040, 250, 505]], 217: [[900, 268, 516]], 218: [[900, 268, 520]],
      219: [[940, 228, 560], [1000, 216, 567], [1050, 206, 575], [1054, 150, 640]], 223: [[900, 266, 497]], 224: [[940, 246, 540], [980, 240, 549], [1000, 238, 552], [1020, 234, 552], [1040, 231, 553], [1058, 230, 560], [1068, 222, 560], [1078, 218, 561], [1100, 219, 562], [1115, 223, 566]] };
    // bonés virados para trás, com o vão da regulagem na testa: o cabelo aparece por ele
    const VIRADO = [1265, 1266];
    // ordem de baixo para cima: maiô < calçado < peça de baixo < camisa < cinto < pulso < pescoço < brincos < cabelo < óculos < chapéu
    // sapatos abertos: o peito do pé aparece
    const ABERTO = [111, 112];
    async function vestir(r) {
      const k = Object.keys(r), v = await Promise.all(k.map(async x => { try { return await roupa(r[x]); } catch (e) { return null; } })), p = Object.fromEntries(k.map((x, i) => [x, v[i]])), so = l => l.filter(Boolean);
      if (MANGA.includes(r.torso) && BRACELETE.includes(r.pulso)) p.pulso = null;
      // encaixes: camisa por dentro quando há cinto; barra da camisa sobre o cós; calça para dentro do cano
      const dentro = p.torso && p.pernas && !MAIO.includes(r.torso) && P.temCinto(p.pernas), cano = p.pernas && p.calcados && P.ABERTURA[r.calcados], gen = r.calcados > 1000 ? 'masculino' : 'feminino', meio = gen === 'masculino' ? 380 : 400;
      // cada calça comprida tem o seu lugar para cada calçado; em short e calça curta ele fica alinhado ao pé e ao calcanhar
      const lugar = p.calcados && p.pernas && P.ENCAIXE[r.pernas]?.[r.calcados]; if (lugar) p.calcados = P.moveCalcado(p.calcados, lugar, gen);
      // bota e cano alto ficam inteiros, por cima: a calça é que entra no cano
      if (cano) p.pernas = P.calcaNaBota(p.pernas, p.calcados, cano, meio, gen === 'masculino' ? 1185 : 1240); const naBota = cano && !!p.pernas.pernas;
      if (dentro) p.torso = P.porDentro(p.torso, p.pernas, TRONCO[r.torso] || MANGA.includes(r.torso)); else if (p.torso && p.pernas && !MAIO.includes(r.torso)) { const g = r.torso > 1000 ? 'masculino' : 'feminino'; p.pernas = P.sobBarra(p.torso, p.pernas, await peca(g)); }
      const maio = MAIO.includes(r.torso) || dentro, alto = BRACELETE.includes(r.pulso) || r.pulso >= 1188 && JAQUETA.includes(r.torso) || !!TRONCO[r.torso];   // vai por baixo da manga
      if (p.cabeca) p.cabeca.virado = VIRADO.includes(r.cabeca);
      return { semPe: naBota ? P.pernaNaBota(p.pernas, meio) : p.calcados && !ABERTO.includes(r.calcados) ? P.peEscondido(p.calcados, !!lugar, gen) : lugar ? P.pernaEscondida(p.pernas, 380) : null, moveu: lugar && ABERTO.includes(r.calcados) ? lugar : null, tras: so([p.torso, p.pernas, p.calcados, p.pulso, p.pescoco, p.brincos, p.oculos, p.cabeca]), frente: so([alto && maio && p.pulso, maio && p.torso, !naBota && p.calcados, p.pernas, naBota && p.calcados, alto && !maio && p.pulso, !maio && p.torso]), cinto: so([p.pernas]), depois: so([!alto && p.pulso, p.pescoco, p.brincos]), oculos: so([p.oculos]), topo: so([p.cabeca]), brinco: p.brincos, chapeu: PRENDE(r.cabeca) ? p.cabeca : null };
    }
    /** e = { genero, pele, cabelo:{tipo,cor}, barba:{tipo,cor}, sobrancelha, olhos, roupas } */
    async function pintar(e, x, y, w, h) {
      const g = e.genero, c = e.cabelo.tipo, b = e.barba.tipo, nada = null;
      const [corpo, som, cab, bar, sc, sb, enf] = await Promise.all([peca(g), peca(g + 's'), c ? peca(g + 'c' + c) : nada, b ? peca(g + 'b' + b) : nada, c ? peca(g + 'sc' + c) : nada, b ? peca(g + 'sb' + b) : nada, c ? peca(g + 'e' + c) : nada]);
      if (som) corpo.sombra = som; if (cab && sc) cab.sombra = sc; if (bar && sb) bar.sombra = sb; if (cab && enf) cab.enfeite = enf;
      const r = e.roupas || {}, ves = await vestir(r);
      ves.cabo = P.caboEscondido(c, r.oculos, g); ves.rente = P.cabeloRente(c, g, r.cabeca); ves.semToco = g === 'masculino'; ves.orelha = P.brincoVisivel(c, g);
      if (g === 'feminino') { ves.caido = P.cabeloCaido(c); ves.borda = P.bordaCabelo(c); }
      const im = new ImageData(w, h); P.pintarAvatar(im.data, w, h, ves.moveu ? P.moveCorpo(corpo, ves.moveu, g) : corpo, cab, e.pele, e.cabelo.cor, x, y, bar, e.barba.cor, ves, e.sobrancelha || e.cabelo.cor, e.olhos); return im;
    }
    /** pinta o recorte [x, y, w, h], reduz para sw de largura e põe a borda branca de adesivo */
    return async function (e, rec, sw, borda) {
      const [x, y, w, h] = rec, im = await pintar(e, x, y, w, h), sh = Math.round(sw * h / w);
      const a = tela(w, h); a.getContext('2d').putImageData(im, 0, 0);
      const f = tela(sw, sh), gf = f.getContext('2d'); gf.imageSmoothingQuality = 'high'; gf.drawImage(a, 0, 0, sw, sh);
      const s = tela(sw, sh), gs = s.getContext('2d');
      if (borda) { for (let i = 0; i < 28; i++) { const t = i * Math.PI / 14; gs.drawImage(f, Math.cos(t) * borda, Math.sin(t) * borda); } gs.globalCompositeOperation = 'source-in'; gs.fillStyle = '#fff'; gs.fillRect(0, 0, sw, sh); gs.globalCompositeOperation = 'source-over'; }
      gs.drawImage(f, 0, 0);
      return s.convertToBlob ? s.convertToBlob({ type: 'image/webp', quality: .9 }) : new Promise((ok) => s.toBlob(ok, 'image/webp', .9));
    };
  }

  // ---------- de onde vêm as peças (um <script> por arquivo: funciona também abrindo o index.html direto) ----------
  const V = '?v=' + ((/[?&]v=(\w+)/.exec((document.currentScript || {}).src || '') || [])[1] || '');
  const scripts = {};
  const script = (src) => scripts[src] || (scripts[src] = new Promise((ok, erro) => {
    const s = document.createElement('script'); s.src = src + V; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { delete scripts[src]; s.remove(); erro(new Error('avatar: ' + src)); }; document.head.appendChild(s);
  }));
  async function fonte(nome) {
    if (nome[0] === 'r') { // roupa: o arquivo sai da memória depois de entregue
      const id = nome.slice(1), src = 'avatar/roupas/' + id + '.js'; await script(src);
      const R = window.ROUPAS || {}, q = R[id]; delete R[id]; delete scripts[src]; return q || null;
    }
    const [, g, k, n] = /^(feminino|masculino)(sc|sb|s|c|b|e)?(\d*)$/.exec(nome);
    await script('avatar/' + g + '.js'); const A = window.AVATARES[g];
    return (!k ? A.corpo : k === 's' ? A.sombra : (A[{ c: 'cabelos', b: 'barbas', sc: 'sombraCabelos', sb: 'sombraBarbas', e: 'enfeites' }[k]] || {})[n]) || null;
  }

  // ---------- segundo plano ----------
  const pouca = (navigator.deviceMemory || 8) <= 4 || /iPhone|iPad|Android/i.test(navigator.userAgent), LIMITE = pouca ? 16 : 34;
  let local = null; const naPagina = (...a) => { if (!local) { const P = {}; window.UZ_PINTURA(P); P.ENCAIXE = window.ENCAIXE; P.ABERTURA = window.ABERTURA; local = MOTOR(P, fonte, LIMITE); } return local(...a); };
  function operario() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
    try {
      const codigo = `'use strict';const P={};(${window.UZ_PINTURA})(P);P.ENCAIXE=${JSON.stringify(window.ENCAIXE)};P.ABERTURA=${JSON.stringify(window.ABERTURA)};const quer={};
        const fonte=(nome)=>new Promise((ok,erro)=>{(quer[nome]=quer[nome]||[]).push([ok,erro]);postMessage({quer:nome});});
        const pinta=(${MOTOR})(P,fonte,${LIMITE});
        onmessage=async({data:m})=>{ if(m.nome){(quer[m.nome]||[]).splice(0).forEach(([ok,erro])=>m.erro?erro(new Error(m.erro)):ok(m.q));return;}
          try{postMessage({id:m.id,blob:await pinta(...m.a)});}catch(e){postMessage({id:m.id,erro:String(e&&e.message||e)});} };`;
      const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })), w = new Worker(url), espera = {}; let n = 0, morto = false;
      w.onmessage = ({ data: m }) => {
        if (m.quer) return void fonte(m.quer).then((q) => w.postMessage({ nome: m.quer, q }), (e) => w.postMessage({ nome: m.quer, erro: String(e.message) }));
        const p = espera[m.id]; delete espera[m.id]; if (p) (m.erro ? p.erro(new Error(m.erro)) : p.ok(m.blob));
      };
      w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); morto = true; Object.values(espera).forEach((p) => p.erro(new Error('segundo plano indisponível'))); w.terminate(); };
      return (...a) => (morto ? Promise.reject(new Error('segundo plano indisponível')) : new Promise((ok, erro) => { const id = ++n; espera[id] = { ok, erro }; w.postMessage({ id, a }); }));
    } catch (e) { return null; }
  }
  let fundo; // undefined = ainda não tentou; null = não existe aqui
  async function pinta(...a) {
    if (fundo === undefined) fundo = operario();
    if (fundo) { try { return await fundo(...a); } catch (e) { if (/avatar:/.test(e.message)) throw e; fundo = null; } }
    return naPagina(...a);
  }

  // ---------- imagens prontas guardadas no aparelho ----------
  const VERSAO = 'a3'; let banco;
  const abreBanco = () => banco || (banco = new Promise((ok) => {
    try {
      const r = indexedDB.open('underz-avatar', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('img');
      r.onsuccess = () => { const db = r.result; try { const s = db.transaction('img', 'readwrite').objectStore('img'), c = s.count(); c.onsuccess = () => { if (c.result > 700) s.clear(); }; } catch (e) { /* ok */ } ok(db); };
      r.onerror = r.onblocked = () => ok(null);
    } catch (e) { ok(null); }
  }));
  const banca = async (modo, f) => { const db = await abreBanco(); if (!db) return null; return new Promise((ok) => { try { const r = f(db.transaction('img', modo).objectStore('img')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }); };

  // ---------- pedidos ----------
  // recorte na tela da peça, largura da imagem pronta, borda; [caixa] = medidas do desenho no jogo; sobra = quanto a imagem passa da caixa de cada lado (calçados e mangas largas) sem encolher o personagem
  const MODOS = {
    busto: { rec: { feminino: [20, 0, 690, 856], masculino: [20, 0, 690, 856] }, w: 400, borda: 7, caixa: [200, 248], tira: ['pernas', 'calcados', 'pulso'] },
    corpo: { rec: { feminino: [-123, -24, 1092, 1966], masculino: [-130, -24, 1092, 1966] }, w: 747, borda: 9, caixa: [200, 420], sobra: 16.7, tira: [] },
    cabeca: { rec: { feminino: [30, 0, 680, 680], masculino: [40, 0, 640, 640] }, w: 240, borda: 4, caixa: [200, 200], tira: ['torso', 'pernas', 'calcados', 'pulso', 'pescoco'] },
  };
  const porChave = new Map(), lista = [];
  /** registra um visual e devolve o pedido { id, url } (url só quando a imagem já está pronta) */
  function pedido(v, modo) {
    const M = MODOS[modo], r = {}; for (const k of UZ.Visual.TIPOS) if (v.roupas[k] && !M.tira.includes(k)) r[k] = v.roupas[k];
    const e = { genero: v.g === 'f' ? 'feminino' : 'masculino', pele: v.pele, cabelo: { tipo: v.cabelo.tipo, cor: v.cabelo.cor }, barba: v.barba.tipo ? { tipo: v.barba.tipo, cor: v.barba.cor } : { tipo: 0, cor: '#262223' }, sobrancelha: v.sobrancelha || '', olhos: v.olhos, roupas: r };
    const chave = VERSAO + modo + JSON.stringify(e); let p = porChave.get(chave);
    if (!p) { p = { id: lista.length, chave, e, modo, url: '' }; lista.push(p); porChave.set(chave, p); }
    return p;
  }
  function pronto(p) {
    if (p.url) return Promise.resolve(p.url);
    return p.fila || (p.fila = (async () => {
      let b = await banca('readonly', (s) => s.get(p.chave));
      if (!(b instanceof Blob)) { const M = MODOS[p.modo]; b = await pinta(p.e, M.rec[p.e.genero], M.w, M.borda); banca('readwrite', (s) => s.put(b, p.chave)); }
      return (p.url = URL.createObjectURL(b));
    })().catch((e) => { p.fila = null; p.falhas = (p.falhas || 0) + 1; throw e; }));
  }
  const preenche = (im, p) => { im.setAttribute('href', p.url); const v = im.parentNode && im.parentNode.querySelector('.avt-vulto'); if (v) v.remove(); };
  // lista de festa tem centenas de rostos em páginas escondidas: só entra na fila o que está perto de aparecer
  const perto = new WeakMap(), olho = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((l) => {
    for (const x of l) { perto.set(x.target, x.isIntersecting); if (!x.target.isConnected || !x.target.querySelector('image[data-av]:not([href])')) olho.unobserve(x.target); }
    if (!rodando) roda();
  }, { rootMargin: '150px' });
  let rodando = false;
  /** pinta um por vez só o que está na página, começando pelo que está à vista */
  async function roda() {
    if (rodando) return; rodando = true;
    try {
      for (;;) {
        const vazias = [...document.querySelectorAll('image[data-av]:not([href])')], falta = [];
        for (const im of vazias) {
          const p = lista[+im.dataset.av], svg = im.ownerSVGElement; if (!p || !svg) continue;
          if (p.url) preenche(im, p); else if (!olho || perto.get(svg)) { if ((p.falhas || 0) < 3) falta.push(p); } else if (!perto.has(svg)) { perto.set(svg, false); olho.observe(svg); }
        }
        if (!falta.length) break;
        try { await pronto(falta[0]); } catch (e) { console.warn(e.message); }
      }
    } finally { rodando = false; }
  }
  const VULTO = { busto: 'M100 34a46 52 0 0 1 24 96v22q46 8 52 96H24q6-88 52-96v-22a46 52 0 0 1 24-96z', corpo: 'M100 20a42 48 0 0 1 20 90l34 24 8 110-24 4-4 150H66l-4-150-24-4 8-110 34-24a42 48 0 0 1 20-90z', cabeca: 'M100 40a52 58 0 1 1-.1 0z' };

  UZ.Avatar = {
    MODOS,
    /** texto SVG com lugar reservado; a imagem entra sozinha quando fica pronta */
    svg(v, modo = 'busto') {
      const p = pedido(v, modo), [w, h] = MODOS[modo].caixa, s = MODOS[modo].sobra || 0;
      return `<svg class="avt" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar"${s ? ' style="overflow:visible"' : ''}>${p.url ? '' : `<path class="avt-vulto" d="${VULTO[modo]}"/>`}<image data-av="${p.id}"${s ? ` x="${-s}"` : ''} width="${w + 2 * s}" height="${h}"${p.url ? ` href="${p.url}"` : ''}/></svg>`;
    },
    /** só a <image>, para compor cenas (o beijo) */
    imagem(v, modo = 'busto') { const p = pedido(v, modo), [w, h] = MODOS[modo].caixa; return `<image data-av="${p.id}" width="${w}" height="${h}"${p.url ? ` href="${p.url}"` : ''}/>`; },
    /** espera a imagem e devolve o endereço dela */
    pronto: (v, modo = 'busto') => pronto(pedido(v, modo)),
  };
  new MutationObserver(() => { if (!rodando) roda(); }).observe(document.documentElement, { childList: true, subtree: true });
})(typeof window !== 'undefined' ? window : globalThis);
