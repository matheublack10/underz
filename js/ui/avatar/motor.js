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
    const MAIO = [25, 26, 27], BRACELETE = [150, 158], JAQUETA = [1017, 1018, 1019, 1020, 1029, 1030, 1031, 1032],   // manga larga cobre a pulseira
      PRENDE = id => id >= 163 && id <= 186 || id >= 1083 && id <= 1109;
    const MANGA = [202, 203];   // manga comprida justa: esconde o bracelete de braço
    // calça justa entra no cano da bota; nas outras calças o cano fica todo por baixo da barra
    const JUSTA = [31, 33, 51, 1041], CANO = [96, 101, 102, 103, 104, 105, 106, 107, 108, 1071, 1072, 1073, 1074, 1081];
    // ordem de baixo para cima: maiô < calçado < peça de baixo < camisa < cinto < pulso < pescoço < brincos < cabelo < óculos < chapéu
    async function vestir(r) {
      const k = Object.keys(r), v = await Promise.all(k.map(async x => { try { return await roupa(r[x]); } catch (e) { return null; } })), p = Object.fromEntries(k.map((x, i) => [x, v[i]])), so = l => l.filter(Boolean);
      if (MANGA.includes(r.torso) && BRACELETE.includes(r.pulso)) p.pulso = null;
      // encaixes: camisa por dentro quando há cinto; barra da camisa sobre o cós; barra da calça sobre o cano
      const dentro = p.torso && p.pernas && !MAIO.includes(r.torso) && P.temCinto(p.pernas), bota = p.pernas && CANO.includes(r.calcados), justa = bota && JUSTA.includes(r.pernas), meio = r.calcados > 1000 ? 380 : 400;
      if (bota && !justa && p.calcados) p.calcados = P.sobBarra(p.pernas, p.calcados, [[-60, meio, -1, .6], [meio, 900, .6, -1]], .6);
      if (dentro) p.torso = P.porDentro(p.torso, p.pernas, MANGA.includes(r.torso)); else if (p.torso && p.pernas && !MAIO.includes(r.torso)) p.pernas = P.sobBarra(p.torso, p.pernas, [[-60, 900]], .5, await peca(r.torso > 1000 ? 'masculino' : 'feminino'));
      const maio = MAIO.includes(r.torso) || dentro, alto = BRACELETE.includes(r.pulso) || r.pulso >= 1188 && JAQUETA.includes(r.torso);
      return { tras: so([p.torso, p.pernas, p.calcados, p.pulso, p.pescoco, p.brincos, p.oculos, p.cabeca]), frente: so([maio && p.torso, !justa && p.calcados, p.pernas, justa && p.calcados, alto && p.pulso, !maio && p.torso]), cinto: so([p.pernas]), depois: so([!alto && p.pulso, p.pescoco, p.brincos]), oculos: so([p.oculos]), topo: so([p.cabeca]), brinco: p.brincos, chapeu: PRENDE(r.cabeca) ? p.cabeca : null };
    }
    /** e = { genero, pele, cabelo:{tipo,cor}, barba:{tipo,cor}, sobrancelha, olhos, roupas } */
    async function pintar(e, x, y, w, h) {
      const g = e.genero, c = e.cabelo.tipo, b = e.barba.tipo, nada = null;
      const [corpo, som, cab, bar, sc, sb, enf] = await Promise.all([peca(g), peca(g + 's'), c ? peca(g + 'c' + c) : nada, b ? peca(g + 'b' + b) : nada, c ? peca(g + 'sc' + c) : nada, b ? peca(g + 'sb' + b) : nada, c ? peca(g + 'e' + c) : nada]);
      if (som) corpo.sombra = som; if (cab && sc) cab.sombra = sc; if (bar && sb) bar.sombra = sb; if (cab && enf) cab.enfeite = enf;
      const r = e.roupas || {}, ves = await vestir(r);
      ves.cabo = P.caboEscondido(c, r.oculos, g); ves.rente = P.cabeloRente(c, g, r.cabeca); ves.semToco = g === 'masculino'; ves.orelha = P.brincoVisivel(c, g);
      if (g === 'feminino') { ves.caido = P.cabeloCaido(c); ves.borda = P.bordaCabelo(c); }
      const im = new ImageData(w, h); P.pintarAvatar(im.data, w, h, corpo, cab, e.pele, e.cabelo.cor, x, y, bar, e.barba.cor, ves, e.sobrancelha || e.cabelo.cor, e.olhos); return im;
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
  let local = null; const naPagina = (...a) => { if (!local) { const P = {}; window.UZ_PINTURA(P); local = MOTOR(P, fonte, LIMITE); } return local(...a); };
  function operario() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
    try {
      const codigo = `'use strict';const P={};(${window.UZ_PINTURA})(P);const quer={};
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
  const VERSAO = 'a2'; let banco;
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
  // recorte na tela da peça, largura da imagem pronta, borda; [caixa] = medidas do desenho no jogo
  const MODOS = {
    busto: { rec: { feminino: [20, 0, 690, 856], masculino: [20, 0, 690, 856] }, w: 400, borda: 7, caixa: [200, 248], tira: ['pernas', 'calcados', 'pulso'] },
    corpo: { rec: { feminino: [-45, -24, 936, 1966], masculino: [-52, -24, 936, 1966] }, w: 640, borda: 9, caixa: [200, 420], tira: [] },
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
      const p = pedido(v, modo), [w, h] = MODOS[modo].caixa;
      return `<svg class="avt" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar">${p.url ? '' : `<path class="avt-vulto" d="${VULTO[modo]}"/>`}<image data-av="${p.id}" width="${w}" height="${h}"${p.url ? ` href="${p.url}"` : ''}/></svg>`;
    },
    /** só a <image>, para compor cenas (o beijo) */
    imagem(v, modo = 'busto') { const p = pedido(v, modo), [w, h] = MODOS[modo].caixa; return `<image data-av="${p.id}" width="${w}" height="${h}"${p.url ? ` href="${p.url}"` : ''}/>`; },
    /** espera a imagem e devolve o endereço dela */
    pronto: (v, modo = 'busto') => pronto(pedido(v, modo)),
  };
  new MutationObserver(() => { if (!rodando) roda(); }).observe(document.documentElement, { childList: true, subtree: true });
})(typeof window !== 'undefined' ? window : globalThis);
