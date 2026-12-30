/* UNDERZ — Minigame de BATALHA DE RIMA: duelo verbal em mata-mata.
 * A cada confronto o público grita uma palavra. O adversário manda 4 versos (AABB): uma dupla sobre a palavra e
 * uma dupla te atacando. Você responde com 4 versos: abre com a palavra, fecha rimando; responde o ataque, fecha rimando.
 * Cada verso chega de um JEITO diferente (UZ.MG.jeitos): escolher, montar o verso embaralhado, completar a última
 * palavra, cartas viradas, memória. O público pode trocar de palavra no meio, e placar apertado vai para o tira-teima.
 * Quem nunca batalhou aprende jogando: cada mecânica é explicada na primeira vez que aparece (aula), com o relógio
 * parado e direito a tentar de novo; os jeitos entram um por confronto. Fica em S.flags.batAula {n, visto, fim}.
 * A habilidade dá tempo, mas não escolhe por você. done({rounds, champion, met}) ou done(null) para automático.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h;
  UZ.MG = UZ.MG || {};
  const rnd = Math.random;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const STY = { 'técnico': 'tecnico', tecnico: 'tecnico', agressivo: 'agressivo', narrativo: 'narrativo', humor: 'humor' };
  const ROUND_NAME = ['Primeira fase', 'Semifinal', 'Final'];
  const TEMA = { transporte: 'transporte', dinheiro: 'dinheiro', internet: 'internet', familia: 'família', quebrada: 'quebrada', fama: 'fama', cidade: 'cidade' };
  /** dificuldade do MC: quanto maior o nível, menos tempo para responder */
  const diffOf = (lvl) => (lvl < 32 ? { nome: 'fácil', cls: 'facil' } : lvl < 52 ? { nome: 'médio', cls: 'medio' } : lvl < 72 ? { nome: 'difícil', cls: 'dificil' } : { nome: 'brutal', cls: 'brutal' });
  /** jeitos de receber o verso. t = segundos base; min = nível do adversário a partir do qual aparece */
  const JEITO = {
    escolha: { nome: 'Escolha o verso', t: 9.5 },
    completar: { nome: 'Complete a rima', t: 8, so: 1 },
    ordem: { nome: 'Verso embaralhado', t: 15 },
    viradas: { nome: 'Cartas viradas', t: 13, min: 26 },
    memoria: { nome: 'Memória', t: 8, min: 38 },
  };
  UZ.MG.jeitos = JEITO;
  /** variável CSS (o h() não aceita --x em style) */
  const cssv = (el, k, v) => { el.style.setProperty(k, v); return el; };
  // aquece as peças do kit para os balões não aparecerem sem corpo no primeiro verso
  const aquecer = () => ['fala_branco', 'fala_preto', 'fala_roxo', 'grito', 'faixa_titulo'].forEach((n) => { new Image().src = `assets/ui/${n}.webp`; });
  const seg = (v) => v.toFixed(1).replace('.', ',') + 's';

  // ---------- desenho: MCs e roda de rua em silhueta ----------
  /** MC de perfil com o microfone na boca; tipo: 'bone' | 'capuz' | 'tranca' */
  function mcSvg(tipo) {
    const cabeca = {
      bone: '<path d="M70 66c0-26 17-42 40-42 22 0 36 14 37 34l5 14-7 4v14c0 9-6 14-15 14h-8v14H86V98C76 91 70 80 70 66z"/><path d="M69 62c0-27 18-43 42-43 21 0 35 13 37 33l-46 5-49 14c-9 2-13-5-6-9z"/><path class="corte" d="M71 65l77-14"/>',
      capuz: '<path d="M62 78c-4-36 18-62 50-62 24 0 38 17 39 40l1 34c0 12-8 18-19 18l-6 14H74z"/><path class="furo" d="M112 34c17 0 26 10 26 25v28c0 8-5 12-13 12-14 0-26-14-26-33 0-18 4-32 13-32z"/><path d="M121 56l19 2 6 15-7 4v9c0 6-4 9-10 9-9 0-14-9-14-20z"/>',
      tranca: '<path d="M72 64c0-25 16-41 38-41 23 0 36 14 37 35l5 14-7 4v14c0 9-6 14-15 14h-8v14H86V98C77 91 72 79 72 64z"/><path d="M146 48C140 28 124 17 106 19 78 21 62 42 64 70c1 24-6 42-20 62l14 2-6 18 18-10 2 16 14-22c8-14 8-34 5-52 18-5 30-16 35-32z"/><path class="corte" d="M72 72c0 26-4 44-14 60M84 78c1 24-3 38-10 52"/>',
    }[tipo];
    return `<svg viewBox="0 0 230 420" aria-hidden="true">
      <g class="tras"><path class="membro" d="M64 142L28 192 14 146"/><path d="M1 142L-8 118l7-3 6 9-2-24 8-1 5 22 5-17 7 2-1 22 8-6 4 6-12 20z"/></g>
      <path d="M52 262h100l14 158h-52l-10-104-14 104H34z"/>
      <path d="M46 150c2-24 18-34 42-36h32c24 2 38 14 41 38l5 118c-34 10-86 10-124 0z"/>
      <path class="corte" d="M78 116c8 16 36 18 46 2M66 226h78l6 30M90 134l-2 34M112 134l2 28"/>
      ${cabeca}
      <g><path class="membro contorno" d="M144 144l40 50-14-66"/><path class="membro" d="M144 144l40 50-14-66"/><path class="corte" d="M156 134l28-7"/><path class="micro" d="M178 124L166 92"/><path d="M155 104l24-9 9 9-3 21-22 5-9-12z"/><path class="corte" d="M160 112l20-7M163 121l19-6"/><circle class="micro-b" cx="163" cy="84" r="11"/></g>
    </svg>`;
  }
  /** plateia em silhueta: n pessoas de costas, algumas de braço erguido */
  function plateiaSvg(n, seed, alto) {
    let x = seed, out = '';
    const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    const passo = 1600 / n;
    for (let i = 0; i <= n; i++) {
      const cx = i * passo + (r() - 0.5) * passo * 0.5, y = 78 + r() * 34, e = alto * (0.9 + r() * 0.25), t = r();
      let g = `<ellipse cx="0" cy="0" rx="17" ry="21"/><path d="M-46 86c0-34 12-50 34-54V12h24v20c22 4 34 20 34 54v120h-92z"/>`;
      if (t < 0.22) g += '<path d="M-19-2c-2-34 40-34 38 0l10 5-4 6-44-6z"/>';
      else if (t < 0.4) g += '<circle cx="-3" cy="-25" r="11"/>';
      else if (t < 0.58) g += '<path d="M-24 34c-8-38-6-62 24-62s32 24 24 62z"/>';
      if (t > 0.72) g += '<path class="br" d="M34 52L52 4 40-52"/><path d="M30-56l4-26 7 0 1 12 5-15 6 2-3 32-12 4z"/>';
      else if (t > 0.6) g += '<path class="br" d="M-34 52L-48 2-34-44"/><path class="tela" d="M-44-72h20v32h-20z"/>';
      out += `<g transform="translate(${cx.toFixed(0)} ${y.toFixed(0)}) scale(${e.toFixed(2)})"><g class="gente" style="--d:${(r() * 0.3).toFixed(2)}s">${g}</g></g>`;
    }
    return `<svg viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${out}</svg>`;
  }
  /** praça à noite: prédios, fios e um poste */
  const RUA = `<svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path class="p1" d="M0 210h150v-70h120v90h110V60h170v160h90v-60h140v90h130V90h160v150h120v-80h150v110h100V120h160v580H0z"/>
    <path class="jan" d="M420 110h22v30h-22zM486 170h22v30h-22zM950 130h20v28h-20zM1010 196h20v28h-20zM190 176h18v26h-18zM1490 170h20v30h-20zM1240 200h18v26h-18z"/>
    <path class="luz" d="M770 96h60l330 604H440z"/>
    <path class="fio" d="M0 60Q400 150 800 70T1600 50M0 96Q400 180 800 84T1600 90"/>
    <path class="poste" d="M792 700V60h16v640zM740 78h120v16H740z"/><path class="lamp" d="M760 94h80l-8 12h-64z"/>
  </svg>`;

  UZ.MG.battle = function (setup, done) {
    const p = UZ.S().player, D = UZ.DATA;
    const skill = p.attrs.skill;
    const opps = setup.opponents || [];
    const F = UZ.S().flags, A = (F.batAula = F.batAula || { n: 0, visto: {}, fim: false }), n0 = A.n;
    const novo = (id) => !A.fim && !A.visto[id];
    /** ritmo: multiplica o tempo de cada jeito. MC mais forte aperta, habilidade alivia; os três primeiros confrontos têm folga */
    const ritmo = (o, k) => U.clamp(1.04 + skill * 0.005 - ((o && o.lvl) || 30) * 0.0085, 0.5, 1.25) * (!A.fim && n0 + k < 3 ? 1.35 : 1) * (TQ ? TQ.tempo : 1);
    let passo = 1;
    const TQ = UZ.toque && UZ.toque() ? UZ.CFG.TOQUE.batalha : null; // no dedo, ler e tocar leva mais tempo
    const used = new Set(), palavrasUsadas = new Set();
    // o que saiu nas últimas batalhas fica de fora por um tempo, para não repetir
    const rec = (F.batRec = F.batRec || { w: [], v: [] });
    const lembra = (l, x, max) => { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); l.push(x); if (l.length > max) l.splice(0, l.length - max); };
    /** sorteia preferindo o que não apareceu há pouco */
    const inedito = (l) => { const n = l.filter((d) => !rec.v.includes(d.id) && !used.has(d.id)), d = pick(n.length ? n : l); lembra(rec.v, d.id, 170); return d; };
    const semAc = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    /** o verso fala mesmo da palavra gritada? vale para qualquer verso, não só os escritos para ela */
    const falaDe = (l, w) => l.d.w === w || new RegExp('(^|[^a-z])' + semAc(w) + '($|[^a-z])').test(semAc(l.t));
    const result = { rounds: [], champion: false, met: [] };
    const nomeEu = p.artName || 'Você';
    const mcTipo = (g, k) => (g === 'f' ? 'tranca' : ['capuz', 'bone'][k % 2]);

    // ---------- estrutura ----------
    const root = h('div.mg.bat', { role: 'application', 'aria-label': 'Batalha de rima' });
    const title = h('h2.disp', 'Batalha de rima');
    const hud = h('p.bat-sub');
    const chave = h('div.bat-chave', { role: 'img' });
    const btSair = h('button.btn.sm.bat-sair', { onclick: () => quit() }, 'Sair');
    const palavra = h('div.bat-palavra');
    const ataques = h('div.bat-ataques');
    const topic = h('section.bat-tema', { 'aria-label': 'Palavra da plateia e ataques' }, palavra, ataques);
    const nMe = h('b.mono', '0'), nOp = h('b.mono', '0'), nomeOp = h('span'), fill = h('i');
    const crowd = h('div.bat-publico', { role: 'img' },
      h('div.bat-lado', h('span', 'Você'), nMe),
      h('div.bat-cabo', fill, h('u')),
      h('div.bat-lado.op', nOp, nomeOp));
    const verse = h('div.bat-falas', { 'aria-live': 'polite', tabindex: '0', 'aria-label': 'Versos da rodada' });
    const mcEu = h('div.bat-mc.eu', { html: mcSvg(mcTipo(p.g, 1)) }), mcOp = h('div.bat-mc.op');
    const reacao = h('div.bat-reacao', { 'aria-hidden': 'true' });
    const palco = h('div.bat-palco');
    const arena = h('div.bat-arena',
      h('div.bat-rua', { html: RUA }),
      h('div.bat-plateia.fundo', { html: plateiaSvg(15, 77, 0.95) }),
      mcEu, mcOp, verse,
      h('div.bat-plateia.frente', { html: plateiaSvg(14, 4242, 1) }),
      reacao, palco);
    const segundos = h('b.mono.bat-seg', { 'aria-hidden': 'true' });
    const timer = h('div.bat-tempo', h('i'));
    const prompt = h('div.bat-pedido');
    const opts = h('div.bat-opcoes');
    const turno = h('section.bat-turno', { 'aria-label': 'Seu turno' }, timer, h('div.bat-turno-topo', prompt, segundos), opts);
    root.append(h('header.bat-topo', h('div.bat-titulo', title, hud), chave, btSair), topic, crowd, arena, turno);
    document.body.appendChild(root);

    let alive = true, acabou = false, keyHandler = null, tmr = 0, rafT = 0, som = null, soltaAula = null;
    const wait = (ms) => new Promise((r) => setTimeout(() => r(), ms));
    const fase = (f) => { root.dataset.fase = f; };
    const rolar = () => { verse.scrollTop = verse.scrollHeight; };
    /** separa a última palavra (a rima) para destacar */
    const rimado = (t) => { const m = t.match(/^(.*?)([\p{L}\d-]+)([^\p{L}\d]*)$/u); return m ? [m[1], h('mark', m[2]), m[3]] : [t]; };
    /** além da rima, realça a palavra que a plateia gritou */
    const comPalavra = (t, w) => {
      const [a, m, z] = rimado(t), i = w && m ? a.toLowerCase().indexOf(w.toLowerCase()) : -1;
      return i < 0 ? [a, m, z] : [a.slice(0, i), h('u', a.slice(i, i + w.length)), a.slice(i + w.length), m, z];
    };
    const say = (txt, me, cls, w) => { const el = h('div.bat-fala' + (me ? '.eu' : '.op') + (cls ? '.' + cls : ''), h('p', comPalavra(txt, w))); verse.append(el); rolar(); return el; };
    if (G.ResizeObserver) new ResizeObserver(rolar).observe(verse); // a roda encolhe quando o turno abre: mantém o último verso à vista
    const divisor = (txt) => { verse.append(h('div.bat-divisor', txt)); rolar(); };
    const falando = (quem) => { mcEu.classList.toggle('fala', quem === 'eu'); mcOp.classList.toggle('fala', quem === 'op'); };
    const reagir = (txt, tom) => {
      reacao.innerHTML = '';
      if (txt) reacao.append(h('span.' + tom, txt));
      arena.classList.remove('pula', 'vibra'); void arena.offsetWidth;
      if (tom === 'forte') arena.classList.add('pula'); else if (tom === 'bom') arena.classList.add('vibra');
    };
    const meter = (myPts, oppPts, oppName) => {
      const soma = myPts + oppPts, parte = soma > 0 ? U.clamp(myPts / soma, 0.04, 0.96) : 0.5;
      nMe.textContent = Math.round(myPts); nOp.textContent = Math.round(oppPts); nomeOp.textContent = oppName;
      fill.style.transform = `translateX(${(parte - 1) * 100}%)`;
      crowd.classList.toggle('ganhando', soma > 0 && myPts > oppPts); crowd.classList.toggle('perdendo', soma > 0 && myPts <= oppPts);
      crowd.setAttribute('aria-label', `Público: você ${Math.round(myPts)}, ${oppName} ${Math.round(oppPts)}`);
    };
    const drawChave = (atual) => {
      chave.innerHTML = '';
      opps.forEach((o, k) => { const r = result.rounds[k]; chave.append(h('i' + (r === true ? '.v' : r === false ? '.d' : k === atual ? '.on' : ''))); });
      chave.setAttribute('aria-label', `Rodada ${atual + 1} de ${opps.length}`);
    };

    // ---------- tutorial ----------
    /** explica uma mecânica uma única vez: acende o pedaço da tela, para tudo e espera a pessoa. true = acabou de ensinar */
    function aula(id, alvo, titulo, ...txt) {
      if (!alive || !novo(id)) return Promise.resolve(false);
      A.visto[id] = 1;
      return new Promise((resolve) => {
        const luz = h('div.bat-aula-luz'), ok = h('button.btn.red', { onclick: () => fecha() }, 'Entendi');
        const card = h('div.bat-aula-card', { role: 'dialog', 'aria-label': titulo }, h('h3.disp', titulo), h('p', txt),
          h('div.bat-aula-pe', ok, h('button.bat-aula-pula', { onclick: () => { A.fim = true; fecha(); } }, 'Pular tutorial')));
        const tela = h('div.bat-aula', luz, card);
        const poe = () => {
          const R = root.getBoundingClientRect(), r = alvo.getBoundingClientRect(), t = Math.max(4, r.top - R.top - 6), b = Math.min(R.height - 4, r.bottom - R.top + 6);
          Object.assign(luz.style, { left: Math.max(4, r.left - R.left - 6) + 'px', top: t + 'px', width: Math.min(R.width - 8, r.width + 12) + 'px', height: b - t + 'px' });
          card.style.width = '';
          let a = card.offsetHeight; const cima = t - 12, baixo = R.height - b - 12, esq = r.left - R.left - 30, dir = R.right - r.right - 30;
          if (Math.max(cima, baixo) < a + 8 && Math.max(esq, dir) >= 230) { // celular deitado: o cartão vai para o lado
            card.style.width = Math.min(430, Math.max(esq, dir)) + 'px'; a = card.offsetHeight;
            card.style.left = (esq >= dir ? 12 : r.right - R.left + 18) + 'px'; card.style.top = U.clamp(t, 8, Math.max(8, R.height - a - 8)) + 'px';
            return;
          }
          card.style.top = U.clamp(baixo >= a || baixo > cima ? b + 12 : t - 12 - a, 8, Math.max(8, R.height - a - 8)) + 'px';
          card.style.left = U.clamp(r.left - R.left + r.width / 2 - card.offsetWidth / 2, 12, Math.max(12, R.width - card.offsetWidth - 12)) + 'px';
        };
        const fecha = () => { if (!soltaAula) return; soltaAula = null; window.removeEventListener('resize', poe); tela.remove(); resolve(true); };
        soltaAula = fecha; root.append(tela); poe(); requestAnimationFrame(poe); setTimeout(() => tela.isConnected && poe(), 320); window.addEventListener('resize', poe);
        ok.focus({ preventScroll: true });
      });
    }
    /** por que o verso não serviu, em português claro */
    const porque = (v, q) => {
      const t = v.tags.filter((x) => x[1]).map((x) => x[0]).join(' ');
      if (/frase pronta/.test(t)) return 'Isso é frase pronta: serve para qualquer batalha e o público não liga.';
      if (/ataque|outra coisa/.test(t)) return `Esse não responde o ataque: "${D.battleAttacks[q.atk]}".`;
      if (/palavra/.test(t)) return `Esse não fala de ${q.word.w.toLowerCase()}.`;
      if (/não rimou/.test(t)) return `"${UZ.Rima.ultima(v.txt || '')}" não rima com "${UZ.Rima.ultima(q.ant.t)}".`;
      if (/assunto|sentido/.test(t)) return 'Rima, mas não continua a ideia do verso anterior.';
      return 'A frase ficou fora de ordem.';
    };
    const TXT_JEITO = {
      completar: 'O verso está pronto, só falta a última palavra. Só uma das opções rima: toque nela.',
      ordem: 'O verso veio em pedaços. Comece pelo que tem letra maiúscula e termine no que rima. Para tirar um pedaço, toque nele de novo.',
      viradas: 'Cada carta mostra só um pedaço do verso. O primeiro toque vira a carta, o segundo canta.',
      memoria: 'Leia bem: daqui a pouco os versos somem e ficam só os números. Aí você escolhe de cabeça.',
    };

    function intro() {
      const verde = !A.fim && !A.n;
      const go = h('button.btn.red.big', { onclick: () => { card.remove(); run(); } }, UI.icon('mic'), 'Pegar o microfone');
      const card = h('div.bat-cartaz',
        h('div.bat-cartaz-corpo',
          h('div.bat-versus',
            h('div.bat-mc.eu', { html: mcSvg(mcTipo(p.g, 1)) }),
            h('div.bat-versus-nome', h('h2.disp', nomeEu), h('span.tag-spray', 'versus'))),
          h('div.bat-chaveamento',
            h('p.lead', `${opps.length} adversários no mata-mata. Perdeu, caiu.`),
            h('ol', opps.map((o, k) => { const d = diffOf(o.lvl); return cssv(h('li.' + d.cls,
              h('span.bat-fase-nome', ROUND_NAME[k] || 'Rodada'),
              h('b.disp', o.nome),
              h('span.bat-ficha', h('span', 'Estilo ' + o.estilo), h('em', d.nome), h('span.mono', seg(JEITO.escolha.t * ritmo(o, k)) + ' por verso'))), '--i', k); })),
            verde ? h('ul.bat-regras', h('li', h('b', 'Primeira batalha?'), ' Cada parte é explicada na hora em que aparece, com o tempo parado.')) : h('ul.bat-regras',
              h('li', 'O público grita uma palavra. O adversário rima sobre ela e te ataca.'),
              h('li', h('b', 'Versos 1 e 3'), ' abrem a ideia: fale da palavra, depois responda o ataque.'),
              h('li', h('b', 'Versos 2 e 4'), ' fecham: têm que rimar com o anterior e continuar o assunto.'),
              h('li', 'Cada verso vem de um jeito: embaralhado, com a rima faltando, de cartas viradas...'),
              h('li', 'Frase pronta e silêncio derrubam o público.')))),
        h('div.bat-cartaz-pe', go,
          verde ? null : h('button.btn', { onclick: () => { F.batAula = Object.assign(A, { n: 0, visto: {}, fim: false }); card.remove(); intro(); } }, 'Rever tutorial'),
          h('button.btn', { onclick: () => { cleanup(); done(null); } }, 'Resolver no automático')));
      fase('cartaz'); aquecer();
      root.appendChild(card);
      go.focus({ preventScroll: true });
    }

    async function run() {
      UZ.Audio.init();
      for (let i = 0; i < opps.length && alive; i++) {
        const won = await match(i, opps[i]);
        if (!alive) return;
        result.rounds.push(won); A.n++;
        if (!won) break;
      }
      if (!alive) return;
      result.champion = result.rounds.length === opps.length && result.rounds.every(Boolean);
      finish();
    }

    /** sorteia a palavra sem repetir na mesma batalha */
    function novaPalavra() {
      const l = D.battleWords.filter((w) => !palavrasUsadas.has(w.w)), n = l.filter((w) => !rec.w.includes(w.w)), w = pick(n.length ? n : l.length ? l : D.battleWords);
      palavrasUsadas.add(w.w); lembra(rec.w, w.w, 20); return w;
    }
    const mostraPalavra = (word) => { palavra.replaceChildren(h('span', 'Palavra do público'), h('small', `tema ${TEMA[word.tema] || word.tema}`), cssv(h('b.disp', word.w), '--n', word.w.length)); };
    async function anuncia(word, chamada) {
      const el = h('div.bat-anuncio', h('span', chamada), cssv(h('b.disp', word.w), '--n', Math.max(5, word.w.length)));
      palco.append(el); arena.classList.add('pula'); UZ.Audio.sfx('crowd');
      await wait(2300);
      el.classList.add('saindo'); setTimeout(() => el.remove(), 260);
    }
    /** quatro jeitos para os quatro versos, sem repetir o vizinho e com pelo menos três diferentes */
    function sorteiaJeitos(lvl) {
      // tutorial: um jeito novo por confronto; do quarto em diante, sorteio normal
      if (!A.fim && A.n < 3) return [['escolha', 'escolha', 'escolha', 'escolha'], ['escolha', 'completar', 'escolha', 'completar'], ['ordem', 'completar', 'escolha', 'ordem']][A.n];
      const pode = (k, li) => (JEITO[k].min || 0) <= lvl && !(JEITO[k].so && li % 2 === 0);
      for (let n = 0; n < 60; n++) {
        const l = [0, 1, 2, 3].map((li) => pick(Object.keys(JEITO).filter((k) => pode(k, li))));
        if (l.every((k, i) => !i || k !== l[i - 1]) && new Set(l).size >= 3) return l;
      }
      return ['escolha', 'completar', 'ordem', 'escolha'];
    }

    async function match(i, o) {
      verse.innerHTML = ''; opts.innerHTML = ''; palco.innerHTML = '';
      const style = STY[o.estilo] || 'agressivo';
      let word = novaPalavra();
      passo = ritmo(o, i);
      const dif = diffOf(o.lvl);
      title.textContent = ROUND_NAME[i] || 'Rodada';
      hud.innerHTML = '';
      hud.append(h('span', 'contra ', h('b', o.nome)), h('span', 'estilo ' + o.estilo), h('em.' + dif.cls, dif.nome));
      drawChave(i);
      mcOp.innerHTML = mcSvg(mcTipo(o.g, o.nome.length)); falando(null);
      mostraPalavra(word);
      const listaAtk = (txt) => ataques.replaceChildren(h('span', 'Ataque para responder'), txt ? h('ul', h('li', txt)) : h('p', `Escute o que ${o.nome} vai mandar.`));
      listaAtk('');
      reagir('', ''); meter(0, 0, o.nome);
      const beat = som = UZ.Audio.beat(88 + Math.floor(rnd() * 8), 'boombap', 0.2);
      fase('anuncio');
      await anuncia(word, 'O público grita');
      await aula('palavra', palavra, 'A palavra', 'O público gritou ', h('b', word.w), '. O confronto começa com ela: os dois têm que rimar sobre isso.');
      if (!alive) { beat.stop(); return false; }
      fase('oponente');
      // ---- vez do oponente: dupla sobre a palavra + dupla de ataque ----
      const da = inedito(Object.values(D.battleAtk[style]).flat()), atk = da.resp, dw = inedito(word.dele);
      divisor(`Vez de ${o.nome}`); falando('op');
      await aula('dele', verse, `${o.nome} começa`, 'São quatro versos. Os dois primeiros falam da palavra. ', h('b', 'Os dois últimos são um ataque a você'), ': preste atenção no que vai ser dito.');
      const calma = !A.fim && A.n < 2 ? 1.5 : 1;
      for (const l of [...dw.l, ...da.l]) {
        await wait((1250 + l.t.length * 24) * calma);
        if (!alive) break;
        say(l.t, false, l.d === da ? 'ataque' : '', word.w);
        UZ.Audio.sfx('whoosh');
      }
      if (!alive) { beat.stop(); return false; }
      // nos fáceis o ataque fica anotado; nos difíceis só quem prestou atenção sabe
      listaAtk(o.lvl < 52 ? D.battleAttacks[atk] : 'Você ouviu. Agora responda');
      falando(null);
      const oppScore = U.clamp(39 + o.lvl * 0.58 + (rnd() * 14 - 7), 20, 97);
      meter(0, oppScore, o.nome);
      UZ.Audio.sfx('crowd');
      reagir(`${o.nome} fechou com ${Math.round(oppScore)}`, 'bom');
      ataques.classList.remove('chama'); void ataques.offsetWidth; ataques.classList.add('chama');
      fase('prepara');
      await wait(2200);
      if (!alive) { beat.stop(); return false; }
      await aula('placar', crowd, 'O placar', `${o.nome} fez ${Math.round(oppScore)} pontos. Você também tem quatro versos: `, h('b', 'passe dessa nota'), ' e o confronto é seu.');
      if (!alive) { beat.stop(); return false; }
      // ---- sua vez ----
      const jeitos = sorteiaJeitos(o.lvl), troca = (A.fim || A.n >= 3) && rnd() < U.clamp(0.12 + o.lvl * 0.006, 0, 0.5);
      let soma = 0, seguidos = 0, aggr = 0, alvo = inedito(word.meus), ant = null;
      divisor('Sua vez'); falando('eu'); fase('turno');
      const placar = (n) => U.clamp(soma * 0.85 + skill * 0.15 * (n / 4) + (seguidos >= 4 ? 4 : 0), 0, 100);
      for (let li = 0; li < 4 && alive; li++) {
        if (li === 2) { // segunda dupla: responder o ataque, ou a palavra nova se a plateia trocar
          if (troca) {
            word = novaPalavra(); alvo = inedito(word.meus);
            fase('anuncio'); await anuncia(word, 'O público trocou de palavra');
            if (!alive) break;
            mostraPalavra(word); ataques.replaceChildren(h('span', 'Mudou o assunto'), h('p', 'Fale da palavra nova.')); fase('turno');
            await aula('troca', palavra, 'Trocaram a palavra', 'Esqueça o ataque. Agora o público quer ouvir sobre ', h('b', word.w), '.');
            if (!alive) break;
          } else alvo = inedito(D.battleResp[atk]);
        }
        const quer = { li, alvo, word, atk: li >= 2 && !troca ? atk : null, ant, lvl: o.lvl, nome: o.nome };
        const c = await recebe(jeitos[li], quer);
        if (!alive) break;
        const v = avalia(c, quer);
        const pts = Math.round(v.q * 21 + (v.q >= 0.75 ? c.left * 4 : 0)); // na aula (sem relógio) left fica em 0,5
        soma += pts;
        if (v.q >= 0.75) seguidos++; else seguidos = 0;
        if (quer.atk && v.q >= 0.75) aggr++;
        const forte = pts >= 22;
        if (!c.txt) UZ.Audio.sfx('miss'); else UZ.Audio.sfx(forte ? 'perfect' : v.q >= 0.75 ? 'good' : 'bad');
        say(c.txt || pick(D.battleStall), true, !c.txt ? 'travou' : forte ? 'grito' : v.cls || '', word.w)
          .append(h('small.bat-notas', v.tags.map(([t, ruim]) => h('span' + (ruim ? '.menos' : ''), t)), h('b.mono', `+${pts}`)));
        rolar();
        reagir(!c.txt ? 'A praça vaiou' : forte ? 'A praça explodiu' : v.q >= 0.75 ? 'A praça curtiu' : v.q >= 0.4 ? 'Meia dúzia bateu palma' : 'Silêncio na praça', forte ? 'forte' : v.q >= 0.75 ? 'bom' : 'ruim');
        // o fechamento tem que rimar com o que você disse; se travou, o DJ joga a abertura
        if (li % 2 === 0) {
          ant = c.linha && c.linha.pos === 0 ? c.linha : alvo.l[0];
          alvo = ant.d;
          if (ant !== c.linha) { await wait(500); divisor(`O DJ soltou: "${ant.t}"`); }
        }
        meter(placar(li + 1), oppScore, o.nome);
      }
      if (!alive) { beat.stop(); return false; }
      let meu = placar(4), dele = oppScore;
      // ---- tira-teima: placar colado se decide em três rimas relâmpago ----
      if (Math.abs(meu - dele) <= 5) {
        fase('anuncio'); await anuncia({ w: 'TIRA-TEIMA' }, 'Empatou no grito');
        if (!alive) { beat.stop(); return false; }
        divisor('Tira-teima: três rimas relâmpago'); fase('turno');
        await aula('tira', crowd, 'Tira-teima', 'As notas ficaram quase iguais. São três rimas seguidas, com pouco tempo. ', h('b', `Acerte ${o.lvl >= 60 ? 'as três' : 'duas'} e você leva.`));
        if (!alive) { beat.stop(); return false; }
        let certas = 0;
        for (let k = 0; k < 3 && alive; k++) {
          const w = pick(D.battleWords), d = inedito(w.meus);
          const quer = { li: 1, alvo: d, word: w, ant: d.l[0], lvl: o.lvl, rapido: k + 1 };
          const c = await recebe('completar', quer), ok = c.txt && avalia(c, quer).q >= 0.75;
          if (!alive) break;
          if (ok) certas++;
          say(c.txt || pick(D.battleStall), true, ok ? 'grito' : 'travou', w.w); UZ.Audio.sfx(ok ? 'perfect' : 'miss');
          reagir(ok ? 'Certeira' : 'Perdeu o tempo', ok ? 'forte' : 'ruim');
        }
        if (!alive) { beat.stop(); return false; }
        const venceu = certas >= (o.lvl >= 60 ? 3 : 2);
        if (venceu) meu = Math.max(meu, dele + 1 + certas); else dele = Math.max(dele, meu + 1 + (3 - certas));
      }
      beat.stop();
      falando(null); fase('veredito'); opts.className = 'bat-opcoes'; opts.innerHTML = ''; segundos.textContent = '';
      prompt.replaceChildren(h('p', 'A praça está decidindo...'));
      meter(meu, dele, o.nome);
      await wait(700);
      if (!alive) return false;
      const won = meu > dele;
      UZ.Audio.sfx(won ? 'crowd' : 'bad');
      reagir('', won ? 'forte' : '');
      palco.append(h('div.bat-veredito' + (won ? '.venceu' : '.perdeu'), { role: 'status' },
        h('b.disp', won ? 'A praça escolheu você' : `A praça escolheu ${o.nome}`),
        h('span.mono', `${Math.round(meu)} a ${Math.round(dele)}`)));
      result.met.push({ nome: o.nome, g: o.g, respect: !(aggr >= 2 && rnd() < 0.5) && !(won && aggr >= 1 && rnd() < 0.2) });
      chave.children[i].className = won ? 'v' : 'd';
      await new Promise((res) => {
        prompt.replaceChildren(h('p', won ? (i < opps.length - 1 ? `Você passou. Agora vem ${opps[i + 1].nome}.` : 'Você passou por todo mundo.') : 'Fim da linha nesta batalha.'));
        const b = h('button.btn.red.big', { onclick: res }, won && i < opps.length - 1 ? 'Próxima rodada' : 'Continuar');
        opts.append(b); b.focus({ preventScroll: true });
      });
      return won;
    }

    /** nota de 0 a 1 do que foi dito, com o motivo */
    function avalia(c, q) {
      if (!c.txt) return { q: 0, tags: [['travou', 1]] };
      if (c.nota != null) return { q: c.nota, tags: c.tags, cls: c.nota < 0.3 ? 'cliche' : '' };
      const l = c.linha, tags = [];
      if (l.cliche) return { q: q.li % 2 && l.r === q.ant.r ? 0.3 : 0.12, tags: q.li % 2 && l.r === q.ant.r ? [['rima'], ['frase pronta', 1]] : [['frase pronta', 1]], cls: 'cliche' };
      if (q.li % 2 === 0) {
        if (q.atk) {
          if (l.d.resp === q.atk) return { q: 1, tags: [['resposta certa']] };
          if (falaDe(l, q.word.w)) return { q: 0.5, tags: [[q.word.w.toLowerCase()], ['ignorou o ataque', 1]] };
          return { q: 0.2, tags: [[l.d.resp ? 'respondeu outra coisa' : 'fugiu do ataque', 1]] };
        }
        if (falaDe(l, q.word.w)) return { q: 1, tags: [[q.word.w.toLowerCase()]] };
        if (l.d.tema === q.word.tema) return { q: 0.4, tags: [['passou perto'], ['sem a palavra', 1]] };
        return { q: 0.15, tags: [['fora da palavra', 1]] };
      }
      const rima = l.r === q.ant.r;
      tags.push(rima ? ['rima'] : ['não rimou', 1]);
      const liga = l.d === q.ant.d;
      if (liga) tags.push(['fechou a ideia']); else if (rima) tags.push(['mudou de assunto', 1]);
      return { q: rima ? (liga ? 1 : 0.5) : 0.1, tags };
    }

    /** monta as 4 opções. A errada tem que ser errada de verdade: outro assunto, outro som ou frase pronta */
    function opcoes(q) {
      const todas = D.battleWords.flatMap((w) => w.meus), resp = Object.values(D.battleResp).flat();
      const livres = (l) => shuffle(l.filter((d) => !used.has(d.id)));
      let out;
      if (q.li % 2 === 0) {
        const certa = q.alvo.l[0], tipos = new Set();
        const outrasResp = shuffle(resp.filter((d) => d.resp !== q.atk && (q.atk || !falaDe(d.l[0], q.word.w)))).filter((d) => !tipos.has(d.resp) && tipos.add(d.resp)).map((d) => d.l[0]);
        if (q.atk) out = [certa, ...outrasResp.slice(0, 2), livres(q.word.meus).concat(q.word.meus)[0].l[0]];
        else {
          const extra = q.lvl < 34 ? livres(q.word.meus).filter((d) => d !== q.alvo).slice(0, 1).map((d) => d.l[0]) : [];
          const vizinhas = livres(todas.filter((d) => d.tema === q.word.tema && !falaDe(d.l[0], q.word.w))).map((d) => d.l[0]);
          out = [certa, ...extra, ...vizinhas.slice(0, 2), outrasResp[0], ...vizinhas.slice(2)];
        }
      } else {
        const r = q.ant.r, dele = q.ant.d, base = todas.concat(resp).filter((d) => d !== dele);
        // rima, mas é de outro assunto. Fechamento genérico (solto) serviria de verdade, então não entra
        const outroAssunto = shuffle(base.filter((d) => d.l[1].r === r && !d.l[1].solto && (dele.w ? d.tema !== dele.tema : !d.resp) && !(dele.w && falaDe(d.l[1], dele.w)))).map((d) => d.l[1]);
        // mesmo assunto, mas o final soa diferente
        const semRima = shuffle(base.filter((d) => !UZ.Rima.quase(d.l[1].r, r) && (dele.w ? d.tema === dele.tema : d.resp))).map((d) => d.l[1]);
        const cli = shuffle(D.battleCliche.filter((l) => l.r === r));
        out = [dele.l[1], outroAssunto[0], semRima[0], q.lvl >= 40 && outroAssunto[1] ? outroAssunto[1] : cli[0], ...semRima.slice(1)];
      }
      return shuffle([...new Set(out.filter(Boolean))].slice(0, 4));
    }
    /** palavras para completar: só uma rima. Nos difíceis, as outras têm a mesma vogal forte (calada / calado) */
    function palavras(certa, q) {
      const ult = UZ.Rima.ultima(certa.t), n = q.lvl < 34 ? 3 : 4, vog = (r) => semAc(r)[0];
      const l = shuffle([...new Set(D.battleWords.flatMap((w) => w.meus).flatMap((d) => d.l).filter((x) => !UZ.Rima.quase(x.r, certa.r)).map((x) => UZ.Rima.ultima(x.t)))]).filter((w) => w.length > 3 && w !== ult);
      const perto = l.filter((w) => vog(UZ.Rima.chave(w)) === vog(certa.r)).slice(0, q.lvl < 34 ? 0 : q.lvl < 52 ? 1 : 3);
      return shuffle([ult, ...new Set([...perto, ...l])].slice(0, n + 1));
    }

    /** entrega o verso num dos jeitos e devolve {txt, linha?, nota?, tags?, left} */
    function recebe(jeito, q) {
      const J = JEITO[jeito], fecha = q.li % 2 === 1, certa = q.alvo.l[fecha ? 1 : 0];
      used.add(q.alvo.id);
      return new Promise((resolve) => {
        opts.className = 'bat-opcoes j-' + jeito; opts.innerHTML = '';
        const ms = J.t * passo * 1000 * (q.rapido ? (TQ ? TQ.tiraTeima : 0.62) : 1);
        const oQue = q.rapido ? `Rima ${q.rapido} de 3` : !fecha ? (q.atk ? 'Responda o ataque' : ['Fale de ', h('strong.disp', q.word.w.toLowerCase())]) : ['Rime com ', h('strong.disp', UZ.Rima.ultima(q.ant.t))];
        prompt.replaceChildren(h('span.mono.bat-num', q.rapido ? 'Tira-teima' : `Verso ${q.li + 1}/4`), h('span.bat-jeito', J.nome), h('p', oQue), ...(fecha ? [h('small', rimado(q.ant.t))] : []));
        let fim = false, t0 = performance.now(), travado = false, livre = false, erros = 0, ultimo = null, limpa = null, comeca = null;
        const dica = h('small.bat-dica', { role: 'status' });
        const teclas = [];
        const finda = (r) => {
          if (fim) return;
          if (livre && r.txt) { // na primeira vez, errar não custa: explica e deixa tentar de novo
            const v = avalia(r, q);
            if (v.q < 0.75) {
              erros++; UZ.Audio.sfx('bad'); v.txt = r.txt; dica.textContent = porque(v, q) + (erros < 2 ? (jeito === 'ordem' ? ' Tente de novo.' : ' Tente outro.') : jeito === 'ordem' ? ` O certo é: "${certa.t}"` : ' O certo está marcado.');
              if (limpa) limpa(); else if (ultimo) { ultimo.disabled = true; ultimo.classList.add('nao'); }
              if (erros >= 2) [...opts.children].forEach((b) => b.classList.toggle('certo', !!b.certo));
              return;
            }
          }
          fim = true;
          clearInterval(tmr); cancelAnimationFrame(rafT); document.removeEventListener('keydown', keyHandler);
          resolve(Object.assign({ left: livre ? 0.5 : U.clamp(1 - (performance.now() - t0) / ms, 0, 1) }, r));
        };
        /** botão que responde no toque; 160ms barram o toque duplo do verso anterior */
        const botao = (cls, fn, ...kids) => {
          const nasceu = performance.now(); let dedo = null, feito = -999;
          const b = h('button.' + cls, { onpointerdown: (e) => { if (e.button || performance.now() - nasceu < 160) return; if (e.pointerType === 'touch') { dedo = [e.clientX, e.clientY]; return; } e.preventDefault(); vai(); }, onpointerup: (e) => { const d = dedo; dedo = null; if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) <= UZ.CFG.TOQUE.batalha.desliza) { feito = performance.now(); vai(); } }, onpointercancel: () => { dedo = null; }, onclick: (e) => { if (!e.detail && performance.now() - feito > 500) { ultimo = b; fn(b); } } }, kids);
          const vai = () => { if (b.disabled) return; UZ.Audio.sfx('click'); ultimo = b; fn(b); };
          teclas.push(() => { if (!b.disabled) { ultimo = b; fn(b); } }); return b;
        };
        const kbd = (k) => h('kbd', k + 1), diz = (l) => finda({ txt: l.t, linha: l });

        const marca = (b, sim) => { b.certo = sim; return b; };
        if (jeito === 'escolha') opcoes(q).forEach((l, k) => opts.append(marca(botao('bat-verso', () => diz(l), kbd(k), h('span.bat-txt', rimado(l.t))), l === certa)));

        if (jeito === 'viradas') { // vê só um pedaço; o primeiro toque vira, o segundo canta
          let aberta = null;
          prompt.append(h('small', 'Toque para virar. Toque de novo para cantar.'));
          opcoes(q).forEach((l, k) => {
            const ini = l.t.split(' ').slice(0, 2).join(' '), txt = h('span.bat-txt', fecha ? [ini, '...'] : ['... ', h('mark', UZ.Rima.ultima(l.t))]);
            const b = botao('bat-verso.virada', () => {
              if (aberta === b) return diz(l);
              if (aberta) aberta.fechar();
              aberta = b; b.classList.remove('virada'); b.classList.add('aberta'); txt.replaceChildren(...rimado(l.t));
            }, kbd(k), txt);
            b.fechar = () => { b.classList.add('virada'); b.classList.remove('aberta'); txt.replaceChildren(...(fecha ? [ini, '...'] : ['... ', h('mark', UZ.Rima.ultima(l.t))])); };
            opts.append(marca(b, l === certa));
          });
        }

        if (jeito === 'memoria') { // lê, apaga, escolhe de cabeça
          const ver = U.clamp(5200 * passo, 3200, TQ ? 9000 : 6000); travado = true;
          prompt.append(h('small', 'Decore: os versos vão sumir.'));
          opcoes(q).forEach((l, k) => { const b = botao('bat-verso', () => { if (!travado) diz(l); }, kbd(k), h('span.bat-txt', rimado(l.t))); b.some = () => { b.classList.add('apagada'); b.lastChild.textContent = 'Verso ' + (k + 1); }; opts.append(marca(b, l === certa)); });
          comeca = () => setTimeout(() => { if (fim || !alive) return; travado = false; t0 = performance.now(); [...opts.children].forEach((b) => b.some()); UZ.Audio.sfx('whoosh'); }, ver);
        }

        if (jeito === 'completar') { // falta a última palavra
          const ult = UZ.Rima.ultima(certa.t), lista = palavras(certa, q);
          const corte = certa.t.slice(0, certa.t.toLowerCase().lastIndexOf(ult));
          opts.append(h('p.bat-lacuna', corte, h('i')));
          lista.forEach((w, k) => opts.append(marca(botao('bat-verso.pal', () => {
            finda({ txt: corte + w, nota: w === ult ? 1 : 0.1, tags: w === ult ? [['rima'], ['fechou a ideia']] : [['não rimou', 1]] });
          }, kbd(k), h('span.bat-txt', w)), w === ult)));
        }

        if (jeito === 'ordem') { // pedaços fora de ordem; nos difíceis entra um intruso
          const pedacos = UZ.Rima.pedacos(certa.t, 4), n = pedacos.length;
          const intruso = q.lvl >= 45 ? pick(D.battleIntruso) : null;
          let mix = shuffle(pedacos); while (mix.join() === pedacos.join()) mix = shuffle(pedacos);
          if (intruso) mix.splice(Math.floor(rnd() * (mix.length + 1)), 0, intruso);
          const feito = [], linha = h('p.bat-lacuna.monta', { 'aria-live': 'polite' }, h('i'));
          const canta = () => {
            const l = feito.map((x) => x.p), txt = l.join(' '), item = (p) => /,$/.test(p) && !/^(e|que|mas) /i.test(p);
            const fora = l.map((p, k) => (p === pedacos[k] ? -1 : k)).filter((k) => k >= 0), pontas = l[0] === pedacos[0] && l[n - 1] === pedacos[n - 1];
            // "com bife, com ovo," e "com ovo, com bife," dizem o mesmo: itens de lista podem trocar de lugar
            const ini = new Set(fora.map((k) => l[k].split(' ')[0])); // "na foto, na voz": também é lista
            const ok = !fora.length || (pontas && (ini.size === 1 || fora.every((k) => item(l[k])))), quase = !ok && pontas && !l.includes(intruso), ultOk = l[n - 1] === pedacos[n - 1];
            finda({ txt: maiuscula(txt), linha: ok || quase ? certa : null, nota: ok ? 1 : quase ? 0.6 : ultOk ? 0.45 : 0.12, tags: ok ? [['no lugar'], fecha ? ['rima'] : [q.atk ? 'resposta certa' : q.word.w.toLowerCase()]] : quase ? [['quase'], ['inverteu um pedaço', 1]] : ultOk ? [['rima'], ['embolou', 1]] : [['embolou tudo', 1]] });
          };
          const pinta = () => linha.replaceChildren(...feito.map((x) => h('span', x.p + ' ')), h('i'));
          prompt.append(h('small', intruso ? 'Comece pela letra maiúscula. Um pedaço é intruso.' : 'Comece pela letra maiúscula e termine na rima.'));
          opts.append(linha);
          limpa = () => { feito.splice(0).forEach((x) => x.b.classList.remove('usado')); pinta(); };
          mix.forEach((p, k) => opts.append(botao('bat-verso.pal', (b) => {
            const ja = feito.findIndex((x) => x.b === b);
            if (ja >= 0) { feito.splice(ja, 1); b.classList.remove('usado'); return pinta(); }
            if (feito.length >= n) return; // já fechou o verso: um toque a mais não pode travar
            feito.push({ p, b }); b.classList.add('usado'); pinta();
            if (feito.length === n) setTimeout(() => { if (!fim && feito.length === n) canta(); }, 260);
          }, kbd(k), h('span.bat-txt', p))));
        }

        keyHandler = (e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= teclas.length && !e.repeat && !document.querySelector('.modal-bg') && !soltaAula) { e.preventDefault(); teclas[n - 1](); } if (e.key === 'Escape') quit(); };
        document.addEventListener('keydown', keyHandler);
        const relogio = () => {
          if (fim || !alive) return;
          const f = travado || livre || soltaAula ? 1 : Math.max(0, 1 - (performance.now() - t0) / ms), s = f * ms / 1000;
          timer.firstChild.style.transform = `scaleX(${f})`;
          segundos.classList.toggle('livre', livre); segundos.textContent = soltaAula && !A.visto.tempo ? '' : livre ? 'sem tempo' : s < 3 ? s.toFixed(1).replace('.', ',') : Math.ceil(s);
          const est = f <= 0.3 ? 'fim' : f <= 0.55 ? 'meio' : 'cheio';
          if (turno.dataset.tempo !== est) turno.dataset.tempo = est;
          rafT = requestAnimationFrame(relogio);
        };
        // aulas do que é novo neste verso; o relógio só anda depois da última
        const ensinar = async () => {
          const papel = q.rapido ? null : fecha ? 'rima' : q.atk ? 'ataque' : 'abre', forte = (t) => h('b', t);
          if (papel === 'abre') livre = await aula('abre', turno, 'Sua vez: abra a ideia', 'Escolha um verso que fale de ', forte(q.word.w.toLowerCase()), '. Toque nele para cantar. Está sem tempo: se errar, dá para tentar de novo.');
          if (papel === 'rima') livre = await aula('rima', turno, 'Agora feche rimando', 'A última palavra tem que rimar com ', forte(UZ.Rima.ultima(q.ant.t)), ' e o verso tem que continuar o mesmo assunto.');
          if (papel === 'ataque') {
            livre = await aula('ataque', turno, 'Responda o ataque', forte(`${q.nome} ${D.battleAttacks[q.atk].charAt(0).toLowerCase()}${D.battleAttacks[q.atk].slice(1)}.`), ' Escolha o verso que responde isso. No próximo, feche rimando de novo.');
            if (q.lvl >= 52) await aula('ouvido', ataques, 'Agora é de ouvido', 'Contra MC forte o ataque não fica anotado. Você tem que lembrar do que ouviu.');
          }
          if (TXT_JEITO[jeito]) livre = (await aula('j-' + jeito, turno, J.nome, TXT_JEITO[jeito])) || livre;
          if (jeito === 'ordem' && q.lvl >= 45) await aula('intruso', opts, 'Tem um intruso', 'Um dos pedaços não é desse verso. Deixe ele de fora.');
          if (!livre && !q.rapido) await aula('tempo', turno, 'Agora vale o tempo', 'Se a barra acabar, você trava e não ganha ponto. ', forte('Responder rápido dá pontos a mais.'));
          if (q.rapido || A.fim) livre = false;
          if (livre) prompt.append(dica);
        };
        const jaVai = () => { if (fim || !alive) return; t0 = performance.now(); if (comeca) comeca(); tmr = setInterval(() => { if (!alive || (!travado && !livre && performance.now() - t0 >= ms)) finda({ txt: null }); }, 60); };
        const temAula = [q.rapido ? '' : fecha ? 'rima' : q.atk ? 'ataque' : 'abre', TXT_JEITO[jeito] ? 'j-' + jeito : '', q.rapido ? '' : 'tempo', q.atk && !fecha && q.lvl >= 52 ? 'ouvido' : '', jeito === 'ordem' && q.lvl >= 45 ? 'intruso' : ''].some((x) => x && novo(x));
        if (temAula) { travado = true; relogio(); ensinar().then(() => { travado = jeito === 'memoria'; jaVai(); }); } else { relogio(); jaVai(); }
      });
    }
    const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

    function finish() {
      acabou = true; btSair.classList.add('hide'); fase('fim');
      const w = result.rounds.filter(Boolean).length, n = result.rounds.length;
      const campeao = p.g === 'f' ? 'Campeã' : p.g === 'm' ? 'Campeão' : 'Campeã(o)', fora = p.g === 'f' ? 'Eliminada' : p.g === 'm' ? 'Eliminado' : 'Eliminado(a)';
      const go = h('button.btn.red.big', { onclick: () => { cleanup(); done(result); } }, 'Continuar');
      root.appendChild(h('div.bat-final' + (result.champion ? '.campeao' : ''),
        h('div.bat-plateia.fundo', { html: plateiaSvg(15, 77, 0.95) }),
        h('div.bat-final-corpo',
          h('h2.disp', result.champion ? campeao : w >= 2 ? 'Vice' : w === 1 ? 'Caiu na semi' : fora),
          h('p.lead', `${w} ${w === 1 ? 'vitória' : 'vitórias'} em ${n} ${n === 1 ? 'confronto' : 'confrontos'}.`),
          h('ol', opps.map((o, k) => { const r = result.rounds[k]; return h('li' + (r === true ? '.v' : r === false ? '.d' : ''),
            h('span', ROUND_NAME[k] || 'Rodada'), h('b', o.nome), h('em', r === true ? 'Venceu' : r === false ? 'Perdeu' : 'Não chegou')); })),
          go),
        h('div.bat-plateia.frente', { html: plateiaSvg(14, 4242, 1) })));
      go.focus({ preventScroll: true });
    }
    function quit() {
      if (acabou || document.querySelector('.modal-bg')) return;
      UI.ask('Abandonar a batalha?', 'Sair no meio conta como eliminação na rodada atual.', () => {
        if (acabou) return;
        acabou = true; alive = false; cleanup();
        if (!result.rounds.length || result.rounds[result.rounds.length - 1]) result.rounds.push(false);
        done(result);
      }, { yes: 'Sair', danger: true });
    }
    function cleanup() {
      alive = false; clearInterval(tmr); cancelAnimationFrame(rafT); if (som) som.stop(); if (soltaAula) soltaAula();
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
      root.remove();
    }
    intro();
  };
})(typeof window !== 'undefined' ? window : globalThis);
