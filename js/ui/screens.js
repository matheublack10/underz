/* UNDERZ — Tela inicial, campanhas (carregar, excluir, exportar, importar),
 * criação de personagem e o guia "Como jogar". Visual em css/telas.css (.tl = abertura, .cr = criação, .aj = ajuda).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const avatar = (look, fit, full) => UZ.Art.avatar(look || {}, fit || {}, { full });
  /** troca a tela inteira, preservando a caixa de avisos */
  const limpar = () => [...document.body.children].forEach((c) => { if (!c.classList.contains('toasts')) c.remove(); });
  /** nome comprido encolhe: guarda em --letras o tamanho da maior palavra */
  const medeNome = (el, txt) => { el.textContent = txt; el.style.setProperty('--letras', Math.max(6, ...String(txt).split(/\s+/).map((x) => x.length))); return el; };
  const dataHora = (t) => { const d = new Date(t); return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`; };

  // elenco da capa quando ainda não existe campanha
  const ELENCO = [
    ['f', '#833314', 10, 0, { torso: 203, pernas: 53, calcados: 95, brincos: 139, pescoco: 79 }],
    ['m', '#be5e38', 4, 3, { torso: 1201, pernas: 1055, calcados: 1073, pescoco: 1139 }],
    ['m', '#4a1a07', 1, 0, { torso: 1200, pernas: 1061, calcados: 1065, oculos: 1118 }],
  ].map(([g, pele, tipo, barba, roupas]) => ({ v: 2, g, pele, cabelo: { tipo, cor: '#262223' }, barba: { tipo: barba, cor: '#262223' }, sobrancelha: '', olhos: '#4a2a17', roupas }));

  const Screens = {
    async title() {
      UI.drawHub = null;
      limpar();
      const root = h('main.tl');
      document.body.appendChild(root);
      const list = await UZ.Save.list().catch(() => []);
      if (!root.isConnected) return;
      const [m, ...outras] = list;

      const logo = (cls) => h('img.' + cls, { src: 'assets/ui/logo.webp', alt: '', width: '1150', height: '499' });
      const marca = h('h1.tl-marca', { 'aria-label': 'UNDERZ' }, logo('tl-letras'), logo('tl-escorre'), h('i.tl-jato'));
      const acoes = h('nav.tl-acoes', { 'aria-label': 'Menu inicial' },
        h('p.tl-frase', 'Do quarto da quebrada ao palco do festival. Cada escolha tem um preço, e a cidade lembra de tudo.'),
        h('button.btn.big.tl-nova' + (m ? '' : '.red'), { onclick: () => Screens.creator() }, icon('plus'), 'Nova carreira'),
        h('div.tl-menor',
          h('button.btn', { onclick: () => Screens.importModal() }, icon('save'), 'Importar'),
          h('button.btn', { onclick: () => UZ.HelpUI.open() }, icon('livro'), 'Como jogar')));

      const palco = m
        ? h('section.tl-palco', { 'aria-label': 'Última campanha' },
          h('div.tl-figura', { html: avatar(m.look, null, true) }),
          h('div.tl-ficha',
            medeNome(h('h2.tl-nome'), m.nome),
            h('p.tl-dados.mono', h('span', 'Dia ' + (m.day + 1)), h('span', U.money(m.money)), h('span', U.num(m.fans) + ' seguidores')),
            h('button.btn.ink.big.tl-continuar', { onclick: (e) => Screens.load(m.id, e.currentTarget) }, icon('play'), 'Continuar'),
            h('div.tl-salvo', h('span', 'Salvo em ' + dataHora(m.savedAt)), Screens.botaoExcluir(m))))
        : h('section.tl-palco.tl-vazio', { 'aria-hidden': 'true' }, ELENCO.map((l, i) => h('div.tl-figura.f' + i, { html: avatar(l, null, true) })));

      root.append(h('div.tl-capa' + (m ? '' : '.primeira') + (outras.length ? '.com-lista' : ''), marca, acoes, palco));
      if (outras.length) root.append(h('section.tl-camps',
        h('h2', 'Outras campanhas'),
        h('div.tl-lista', outras.map((c) => h('article.tl-camp',
          h('div.tl-busto', { html: avatar(c.look) }),
          h('h3', c.nome),
          h('p.tl-linha.mono', h('span', `Dia ${c.day + 1}`), h('span', U.money(c.money)), h('span', U.num(c.fans) + ' seguidores')),
          h('p.tl-quando', 'Salvo em ' + dataHora(c.savedAt)),
          h('button.btn.sm.ink', { 'aria-label': 'Continuar ' + c.nome, onclick: (e) => Screens.load(c.id, e.currentTarget) }, 'Continuar'),
          Screens.botaoExcluir(c))))));
      root.append(h('footer.tl-pe', h('p', UZ.Save.persistent ? 'O jogo salva sozinho neste navegador.' : 'Este navegador não permite salvar. Use o código de backup para não perder a campanha.'),
        h('p', 'Artistas e histórias são fictícios. Alguns lugares e marcas de roupa existem de verdade, mas pertencem aos seus donos: o jogo é inventado e não tem ligação nem patrocínio de nenhum deles.')));
    },
    /** logo ao abrir: navegador de outro app, ou que não guarda nada, avisa antes de a pessoa jogar */
    avisoNavegador() {
      const app = UZ.Save.interno(), salva = UZ.Save.persistent;
      if (!app && salva) return;
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), nav = ios ? 'Safari' : 'Chrome', onde = app && app !== 'outro aplicativo' ? `dentro do ${app}` : 'dentro de outro aplicativo';
      UI.modal((box, close) => {
        const link = location.href.split('#')[0], campo = h('input', { type: 'text', readonly: true, value: link, 'aria-label': 'Endereço do jogo', onclick: (e) => e.target.select() });
        box.append(h('h2', `Abra no ${nav}`),
          h('p.lead', app ? `Você abriu o jogo ${onde}. ${salva ? 'Aqui a campanha pode sumir e não aparece no seu navegador.' : 'Aqui a campanha não fica salva.'}` : 'Este navegador não está guardando nada. Se for aba privada, abra numa aba normal.'),
          h('ol.av-passos', app ? [h('li', ios ? 'Toque nos três pontinhos, no compartilhar ou no ícone de bússola.' : 'Toque nos três pontinhos, no canto da tela.'), h('li', `Escolha "Abrir no ${nav}" ou "Abrir no navegador".`)] : [h('li', `Copie o endereço e abra numa aba normal do ${nav}.`)], h('li', 'Se já jogou aqui, exporte o código na engrenagem e importe lá.')),
          campo,
          h('div.tl-botoes', h('button.btn.red', { onclick: async (e) => { const bt = e.currentTarget; try { await navigator.clipboard.writeText(link); bt.replaceChildren(icon('check'), 'Copiado'); } catch (x) { campo.focus(); campo.select(); UI.toast('Segure o endereço para copiar.'); } } }, icon('save'), 'Copiar endereço'),
            h('button.btn.ghost', { onclick: close }, salva ? 'Jogar aqui mesmo' : 'Jogar sem salvar')));
      }, { cls: 'av-nav', locked: true });
    },
    botaoExcluir(m) {
      return h('button.tl-excluir', { 'aria-label': 'Excluir campanha de ' + m.nome, title: 'Excluir campanha', onclick: () => UI.ask('Excluir campanha?', `"${m.nome}" será apagada deste navegador para sempre. Exporte um código antes se quiser guardar.`, async () => { await UZ.Save.remove(m.id); Screens.title(); }, { danger: true, yes: 'Excluir' }) }, icon('close'), h('span', 'Excluir'));
    },
    async load(id, bt) {
      if (bt) bt.disabled = true;
      try {
        const ok = await UZ.Game.load(id);
        if (ok) return UZ.Hub.mount();
        UI.toast('Não foi possível carregar.', 'bad');
      } catch (e) { console.error(e); UI.toast('Save corrompido: ' + e.message, 'bad'); }
      if (bt) bt.disabled = false;
    },

    // ---------- criação ----------
    creator() {
      const V = UZ.Visual;
      const f = { nome: '', artName: '', g: 'm', rom: 'f', look: V.inicial('m', Math.random()), origin: 'batalha', style: 'boombap', zone: 'leste', step: 0 };
      const looks = { m: f.look }; // cada corpo guarda as próprias escolhas
      const corpo = (g) => { f.look = looks[g] || (looks[g] = V.trocaCorpo(f.look, g)); };
      limpar();
      const PASSOS = ['Quem é você', 'Visual', 'Roupas', 'Origem e som', 'Quebrada'], ULT = PASSOS.length - 1;

      // casca fixa: só o miolo do formulário é refeito a cada escolha
      const figura = h('div.cr-figura'), nome = h('b.disp.cr-nome');
      const titulo = h('h1.cr-titulo'), barra = h('ol.cr-passos'), rola = h('div.cr-rola'), pe = h('div.steps-nav');
      const root = h('main.creator.cr',
        h('section.creator-prev.cr-palco', { 'aria-label': 'Prévia do personagem' }, figura, nome),
        h('section.cr-lado',
          h('header.cr-topo', h('button.btn.icon-btn.cr-sair', { 'aria-label': 'Voltar ao início', onclick: () => sair() }, icon('close')), titulo),
          barra, rola, pe));
      document.body.appendChild(root);
      let pintado = '', passoPintado = -1, lugar = 'torso';

      // lê o que está escrito nos campos (cobre preenchimento automático do navegador, que nem sempre avisa)
      const sync = () => {
        const ins = root.querySelectorAll('.creator-form input[data-k]');
        ins.forEach((i) => { f[i.dataset.k] = i.value; });
      };
      const valido = () => f.nome.trim().length >= 2 && f.artName.trim().length >= 2;
      const mostraNome = () => medeNome(nome, f.artName.trim() || 'Seu nome artístico');
      const sair = () => {
        sync();
        if (!f.nome.trim() && !f.artName.trim()) return Screens.title();
        UI.ask('Sair da criação?', 'O personagem que você está montando será descartado.', () => Screens.title(), { danger: true, yes: 'Sair', no: 'Continuar criando' });
      };
      const ir = (n) => {
        sync();
        if (n > 0 && !valido()) { f.step = 0; f.tried = true; draw(); const el = root.querySelector('.f.err input'); if (el) el.focus(); return; }
        root.dataset.sentido = n < f.step ? 'volta' : 'vai';
        f.step = n; draw();
      };

      // blocos do formulário
      const grupo = (t, ...kids) => h('div.f', { role: 'group', 'aria-label': t }, h('span', t), ...kids);
      /** botão de escolha; data-f devolve o foco depois do redesenho */
      const escolha = (cls, k, v, on, fn, attrs, ...kids) => h('button.' + cls + (on ? '.on' : ''), Object.assign({ 'data-f': k + ':' + v, 'aria-pressed': on ? 'true' : 'false', onclick: () => { fn(); draw(); } }, attrs), ...kids);
      const campo = (k, t, max, ex, erro, dica) => {
        const ruim = f.tried && f[k].trim().length < 2;
        const grava = (e) => { f[k] = e.target.value; if (k === 'artName') mostraNome(); };
        return h('label.f' + (ruim ? '.err' : ''), h('span', t),
          h('input', { type: 'text', value: f[k], maxlength: String(max), 'data-k': k, placeholder: ex, enterkeyhint: 'next', 'aria-invalid': ruim ? 'true' : null, onchange: grava, oninput: grava,
            onkeydown: (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (k === 'nome') root.querySelector('input[data-k=artName]').focus(); else { e.target.blur(); ir(1); } } }),
          ruim ? h('small.errmsg', erro) : h('small.muted', dica));
      };
      /** paleta com "outra cor" no fim; primeira = botão extra antes das cores */
      const cores = (key, lista, atual, grava, primeira) => {
        const livre = !(primeira && primeira.on) && !lista.some(([, c]) => c === atual);
        return h('div.cr-cores', primeira ? escolha('cr-igual', key, 'igual', primeira.on, primeira.usa, null, primeira.t) : null,
          lista.map(([n, c], i) => escolha('cr-cor', key, i, !(primeira && primeira.on) && atual === c, () => grava(c), { 'aria-label': n, title: n }, h('i', { style: { background: c } }))),
          key === 'pele' ? null : h('label.cr-cor.cr-livre' + (livre ? '.on' : ''), { title: 'Outra cor' }, h('i', { style: livre ? { background: atual } : {} }),
            h('input', { type: 'color', value: atual, 'aria-label': 'Outra cor', 'data-f': key + ':livre', onchange: (e) => { grava(e.target.value); draw(); } })));
      };
      /** cabeças com cada modelo, nas cores escolhidas */
      const cabecas = (key, nomes) => h('div.cr-caras', nomes.map((l, i) => escolha('cr-cara', key, i, f.look[key].tipo === i, () => { f.look[key].tipo = i; }, null,
        h('span.cr-mini', { html: UZ.Avatar.svg(Object.assign({}, f.look, { roupas: {} }, { [key]: { tipo: i, cor: f.look[key].cor } }), 'cabeca') }), h('span', l))));
      // roupas: um tipo por vez; primeiro as livres, depois as da PicadilhaStore com cadeado
      const LUGARES = { torso: 'Cima', pernas: 'Baixo', calcados: 'Calçado', cabeca: 'Cabeça', oculos: 'Óculos', pescoco: 'Pescoço', brincos: 'Brincos', pulso: 'Pulso' };
      const mini = (id) => h('span.cr-mini', id ? h('img', { src: `avatar/mini/${id}.png`, alt: '' }) : icon('close'));
      const guarda = () => {
        const g = f.look.g, k = lugar, livres = V.INICIO[g][k] || [[0, 'Nada']], gratis = livres.map(([id]) => id), loja = V.vitrine(f.look).filter((it) => it.peca && V.tipo(it.peca) === k && !gratis.includes(it.peca)).sort((a, b) => a.price - b.price);
        return [
          h('div.cr-lugares', { role: 'group', 'aria-label': 'Tipo de peça' }, Object.entries(LUGARES).map(([x, l]) => escolha('cr-lugar', 'lugar', x, k === x, () => { lugar = x; rola.scrollTop = 0; }, null, l))),
          grupo('Para começar', h('div.cr-caras.cr-pecas', livres.map(([id, l]) => escolha('cr-cara', k, id, (f.look.roupas[k] || 0) === id, () => { if (id) f.look.roupas[k] = id; else delete f.look.roupas[k]; }, null, mini(id), h('span', l))))),
          h('div.f', { role: 'group', 'aria-label': 'À venda na PicadilhaStore' }, h('span.cr-loja', icon('cadeado'), 'À venda na PicadilhaStore'),
            h('div.cr-caras.cr-pecas', loja.map((it) => h('button.cr-cara.cr-tranca', { 'data-f': 'loja:' + it.id, 'aria-label': `Bloqueada: ${it.nome}, ${it.marca}, ${U.money(it.price)}`, onclick: () => UI.toast(`${it.nome}, ${it.marca}: compre na PicadilhaStore por ${U.money(it.price)}.`) },
              mini(it.peca), h('i.cr-cadeado', icon('cadeado')), h('span', it.nome), h('small', it.marca), h('b.mono', U.money(it.price)))))),
        ];
      };

      const FORM = [
        () => [
          campo('nome', 'Nome civil', 40, 'Ex.: Janaína Rocha', 'Escreva o nome civil (pelo menos 2 letras).', 'O nome de registro do personagem.'),
          campo('artName', 'Nome artístico', 24, 'Ex.: Jana Concreto', 'Escreva o nome artístico (pelo menos 2 letras).', 'Como a cena vai te conhecer.'),
          grupo('Gênero', h('div.cr-trio', [['m', 'Masculino'], ['f', 'Feminino'], ['n', 'Não binário']].map(([k, l]) => escolha('opt', 'g', k, f.g === k, () => { f.g = k; if (k !== 'n') corpo(k); if (!f.romTouched) f.rom = k === 'm' ? 'f' : k === 'f' ? 'm' : 'a'; }, null, l)))),
          grupo('Interesse romântico', h('div.cr-trio', [['f', 'Mulheres'], ['m', 'Homens'], ['a', 'Ambos']].map(([k, l]) => escolha('opt', 'rom', k, f.rom === k, () => { f.rom = k; f.romTouched = true; }, null, l))), h('small.muted', 'Define quem pode virar crush, flerte e namoro na sua história.')),
          h('p.small.muted', 'Todos os personagens do jogo são fictícios.'),
        ],
        () => { const l = f.look; return [
          f.g === 'n' ? grupo('Corpo', h('div.cr-trio', [['f', 'Feminino'], ['m', 'Masculino']].map(([k, t]) => escolha('opt', 'corpo', k, l.g === k, () => corpo(k), null, t)))) : null,
          grupo('Tom de pele', cores('pele', V.PELES.map((c, i) => [`Tom ${i + 1} de ${V.PELES.length}`, c]), l.pele, (c) => { l.pele = c; })),
          grupo('Cabelo', cabecas('cabelo', V.PENTEADOS[l.g])),
          grupo('Cor do cabelo', cores('corCabelo', V.CABELOS, l.cabelo.cor, (c) => { l.cabelo.cor = c; })),
          l.g === 'm' ? grupo('Barba', cabecas('barba', V.BARBAS)) : null,
          l.g === 'm' && l.barba.tipo ? grupo('Cor da barba', cores('corBarba', V.PELOS, l.barba.cor, (c) => { l.barba.cor = c; })) : null,
          grupo('Sobrancelha', cores('sobrancelha', V.CABELOS, l.sobrancelha || l.cabelo.cor, (c) => { l.sobrancelha = c; }, { t: 'Igual ao cabelo', on: !l.sobrancelha, usa: () => { l.sobrancelha = ''; } })),
          grupo('Olhos', cores('olhos', V.OLHOS, l.olhos, (c) => { l.olhos = c; })),
        ]; },
        guarda,
        () => [
          grupo('Origem', h('div.cr-origens', Object.entries(UZ.DATA.origins).map(([k, o]) => escolha('cr-origem', 'origin', k, f.origin === k, () => { f.origin = k; }, null, h('b.disp', o.nome), h('span', o.desc))))),
          grupo('Estilo musical', h('div.cr-estilos', Object.entries(UZ.DATA.styles).map(([k, s]) => escolha('cr-estilo', 'style', k, f.style === k, () => { f.style = k; }, null, h('b', s.nome), h('span.mono', `${s.bpm[0]} a ${s.bpm[1]} BPM`))))),
        ],
        () => {
          const O = UZ.DATA.origins[f.origin], ST = UZ.CFG.START, z = UZ.DATA.zones[f.zone];
          return [
            grupo('Sua zona, onde mora a família', h('div.cr-mapa', Object.entries(UZ.DATA.zones).map(([k, x]) => escolha('cr-zona.z-' + k, 'zone', k, f.zone === k, () => { f.zone = k; }, null, h('b.disp', x.nome)))),
              h('p.cr-zdesc', { 'aria-live': 'polite' }, h('b', z.nome + '. '), z.desc)),
            h('div.cr-comeco', h('h2', 'Você começa com'),
              h('dl', [['Dinheiro', U.money(ST.money + O.money)], ['Seguidores', U.num(Math.max(80, ST.fans + O.fans))], ['Bem-estar', ST.well + '%', '4 barras de energia'], ['Moradia', 'Quarto', 'na casa da família'], ['Rede', 'Pais e 3 a 4 amigos', 'talvez irmãos e primos; amigos com 3 corações']]
                .map(([a, b, c]) => h('div', h('dt', a), h('dd', h('b', b), c ? h('small', c) : null))))),
          ];
        },
      ];

      const draw = () => {
        sync();
        const novoPasso = passoPintado !== f.step, ativo = document.activeElement;
        const foco = !novoPasso && ativo && ativo.dataset ? ativo.dataset.f : null;
        // prévia: só repinta (com um estalo) quando o visual muda de fato
        const vis = JSON.stringify(f.look);
        if (vis !== pintado) {
          const primeira = !pintado; pintado = vis;
          const poe = () => { if (pintado === vis) figura.replaceChildren(h('div.cr-adesivo' + (primeira ? '.chegou' : '.mudou'), { html: avatar(f.look, null, true) })); };
          if (primeira) poe(); else UZ.Avatar.pronto(JSON.parse(vis), 'corpo').then(poe, () => UI.toast('Não consegui desenhar o personagem. Confira a conexão.', 'bad'));
        }
        mostraNome();
        root.dataset.passo = [0, 1, 'r', 2, 3][f.step];
        titulo.textContent = PASSOS[f.step];
        const y = novoPasso ? 0 : rola.scrollTop;
        rola.replaceChildren(h('div.creator-form' + (novoPasso ? '.entra' : ''), FORM[f.step]()));
        rola.scrollTop = y;
        if (novoPasso) {
          barra.replaceChildren(...PASSOS.map((p, i) => h('li' + (i < f.step ? '.feito' : i === f.step ? '.on' : ''),
            i < f.step ? h('button', { onclick: () => ir(i), 'aria-label': `Voltar ao passo ${i + 1}: ${p}` }, h('span', p)) : h('div', { 'aria-current': i === f.step ? 'step' : null }, h('span', p)))));
          pe.replaceChildren(
            f.step > 0 ? h('button.btn', { onclick: () => ir(f.step - 1) }, 'Anterior') : h('span.cr-conta.mono', 'Passo 1 de 5'),
            f.step < ULT ? h('button.btn.red.big', { onclick: () => ir(f.step + 1) }, 'Próximo', icon('seta'))
              : h('button.btn.red.big', { onclick: () => { sync(); if (!valido()) return ir(1); Screens.start(f); } }, icon('mic'), h('span', 'Começar', h('span.cr-extra', ' a carreira'))));
          passoPintado = f.step;
        }
        if (foco) { const el = rola.querySelector(`[data-f="${foco}"]`); if (el) el.focus({ preventScroll: true }); }
      };
      draw();
      acompanhaTeclado(root, rola);
    },
    start(f) {
      UZ.Game.newCampaign({ nome: f.nome.trim(), artName: f.artName.trim(), g: f.g === 'n' ? 'n' : f.g, romPref: f.rom, look: f.look, origin: f.origin, style: f.style, zone: f.zone });
      UZ.Save.now();
      UZ.Hub.mount();
      UZ.Audio.sfx('perfect');
      setTimeout(() => { if (!UZ.S().flags.seenHelp) { UZ.S().flags.seenHelp = true; UZ.HelpUI.open(true); } }, 400);
    },

    // ---------- backup em texto ----------
    exportModal() {
      const code = UZ.Save.exportCode(UZ.S());
      UI.modal((box, close) => {
        const ta = h('textarea.tl-codigo', { readonly: true, rows: 6, 'aria-label': 'Código de backup', onfocus: () => ta.select() }, code);
        const bt = h('button.btn.red', { onclick: async () => {
          try { await navigator.clipboard.writeText(code); bt.replaceChildren(icon('check'), 'Copiado'); UI.toast('Copiado!', 'good'); } catch (e) { ta.focus(); ta.select(); UI.toast('Selecione e copie manualmente (Ctrl+C).'); }
        } }, 'Copiar código');
        box.append(h('h2', 'Código de backup'), h('p.tl-texto', 'Guarde este texto em um lugar seguro. Para restaurar, use "Importar" na tela inicial.'), ta, h('p.small.muted.mono', `${Math.round(code.length / 1024)} KB`),
          h('div.row-flex.tl-botoes', bt, h('button.btn.ghost', { onclick: close }, 'Fechar')));
      });
    },
    importModal() {
      UI.modal((box, close) => {
        const erro = h('p.errmsg.hide', { role: 'alert' });
        const ta = h('textarea.tl-codigo', { rows: 6, spellcheck: 'false', autocomplete: 'off', placeholder: 'UNDERZ1:...', oninput: () => erro.classList.add('hide') });
        const falha = (t) => { erro.textContent = t; erro.classList.remove('hide'); ta.focus(); };
        box.append(h('h2', 'Importar campanha'), h('label.f.tl-texto', h('span', 'Cole aqui o código que começa com UNDERZ1:'), ta), erro,
          h('div.row-flex.tl-botoes', h('button.btn.red', { onclick: async () => {
            const txt = ta.value.trim();
            if (!txt) return falha('Cole o código antes de importar.');
            let data;
            try { data = UZ.Save.importCode(txt); } catch (e) { return falha(txt.startsWith('UNDERZ1:') ? 'O código está incompleto ou foi alterado. Copie o texto inteiro e cole de novo.' : 'Código inválido. Ele precisa começar com UNDERZ1:'); }
            try {
              UZ.setState(data); UZ.Attr.recalc();
              await UZ.Save.now();
              close(); UZ.Hub.mount(); UI.toast('Campanha importada.', 'good');
            } catch (e) { console.error(e); falha(e.message || 'Código inválido.'); }
          } }, 'Importar'), h('button.btn.ghost', { onclick: close }, 'Cancelar')));
        setTimeout(() => ta.focus(), 60);
      });
    },
  };

  /** Celular: a tela encolhe junto com o teclado (o rodapé sobe e o campo focado continua à vista). */
  function acompanhaTeclado(root, rola) {
    const vv = G.visualViewport;
    if (!vv) return;
    const ajusta = () => {
      if (!root.isConnected) { vv.removeEventListener('resize', ajusta); vv.removeEventListener('scroll', ajusta); return; }
      const ativo = document.activeElement, digitando = root.contains(ativo) && ativo.matches('input');
      const aberto = vv.scale < 1.05 && G.innerHeight - vv.height > 120;
      root.classList.toggle('teclado', digitando && (aberto || vv.height < 330));
      root.style.height = aberto ? vv.height + 'px' : ''; root.style.top = aberto ? vv.offsetTop + 'px' : '';
      if (digitando && root.classList.contains('teclado')) rola.scrollTop += ativo.closest('.f').getBoundingClientRect().top - rola.getBoundingClientRect().top - 8;
    };
    vv.addEventListener('resize', ajusta); vv.addEventListener('scroll', ajusta);
    root.addEventListener('focusin', () => setTimeout(ajusta, 60)); root.addEventListener('focusout', () => setTimeout(ajusta, 60));
  }

  // ---------- como jogar ----------
  // cada página: [título, ícone, frase, [[ícone, termo, explicação]...], extra?]
  const PAGINAS = [
    ['Comece aqui', 'mic', 'Você é artista começando no underground de São Paulo. Não existe caminho certo.', [
      ['trofeu', 'Cresça do seu jeito', 'Nas batalhas, no estúdio, nas redes, com gravadora, independente, com MOB ou com marca própria.'],
      ['bolt', 'Energia', 'Quase tudo gasta barras de energia. Acabou? Avance o dia e elas voltam de manhã.'],
      ['skip', 'Avançar dia', 'O botão fica na tela inicial. O tempo do jogo não segue o relógio do celular.'],
      ['gear', 'Para rever', 'Este guia fica nas Configurações, na engrenagem.']]],
    ['A tela', 'home', 'Cinco botões levam a tudo.', [
      ['mic', 'Sua carreira', 'Músicas, discografia, propostas, gravadoras, MOB, negócios e equipe.'],
      ['foguete', 'Evolução', 'Os atributos do seu personagem.'],
      ['grana', 'Trampos', 'Emprego, vagas e bicos do dia.'],
      ['casa', 'Casa', 'Descansar, praticar ou tirar folga.'],
      ['cidade', 'Cidade', 'O mapa e o que rola hoje. Os próximos dias ficam no Rolê10.']]],
    ['Celular e ambiente', 'phone', 'O celular mostra o mesmo universo do jogo, visto por vários apps.', [
      ['phone', 'Toque no celular', 'Ele cresce e ocupa o lado direito. Em tela pequena, ocupa tudo.'],
      ['chat', 'Os apps', 'Socialgram, Zap, Musicton, YouClip, Notícias, Rolê10, PicadilhaStore, Quarto Andar e MyCar.'],
      ['sino', 'Notificações', 'Saem do celular. Toque em uma para abrir o assunto.'],
      ['lupa', 'Toque no ambiente', 'O lugar onde você está amplia e pode ser arrastado. Os botões somem até você fechar.']]],
    ['Energia e bem-estar', 'bolt', 'O bem-estar define quantas barras de energia você tem por dia.', [
      ['skip', 'Como recuperar', 'Toque em Avançar dia. As barras voltam cheias na manhã seguinte.'],
      ['coracao', 'O que sobe o bem-estar', 'Descanso, folga, parque, família e amigos.'],
      ['risco', 'O que derruba', 'Dívida, solidão, excesso de trabalho e tretas.'],
      ['chat', 'De graça', 'Mensagens e posts não gastam energia, mas têm limite diário de efeito.']], 'energia'],
    ['O tempo', 'clock', 'O dia só passa quando você toca em Avançar dia. A hora do celular não conta.', [
      ['skip', 'Avançar', 'Um dia por vez ou direto até o próximo compromisso.'],
      ['loop', 'Rotina', 'No botão + ao lado de Avançar dia: monte a semana e viva vários dias de uma vez.'],
      ['cal', 'Compromissos', 'Só acontecem na data marcada. Toque na data para abrir o calendário.'],
      ['sino', 'Parada automática', 'O tempo para sozinho quando surge uma decisão importante.']]],
    ['Música', 'disco', 'Em Sua carreira você cria singles, EPs e álbuns.', [
      ['music', 'O caminho', 'Letra, beat, gravação e mix. Também entram feats, capa, clipe e divulgação.'],
      ['chart', 'Qualidade não é sucesso', 'Uma faixa pode ser ótima e vender pouco, ou o contrário.'],
      ['disco', 'Fica para sempre', 'A discografia pode render, ou ressurgir, anos depois.']]],
    ['Atributos', 'foguete', 'Acompanhe tudo em Evolução.', [
      ['users', 'Popularidade', 'Vem do tamanho e do momento do seu público.'],
      ['soco', 'Respeito', 'É volátil: sobe e cai rápido.'],
      ['mic', 'Habilidade', 'É lenta e fica cada vez mais difícil.'],
      ['shirt', 'Life Style', 'Vem do que você exibe, com retorno decrescente.']], 'influencia'],
    ['Minigames', 'show', 'Prefere não jogar? A maioria pode ser resolvida no automático, pela sua habilidade.', [
      ['show', 'Show', 'Jogo de ritmo. As notas vêm das quatro direções até o centro: use setas, W A S D ou toque.'],
      ['mic', 'Batalha de rima', 'Duelo de versos contra o relógio.'],
      ['soco', 'Confronto', 'Luta arcade. Vencer nem sempre é bom.']]],
  ];
  const EXTRA = {
    energia: () => h('table.aj-energia', h('caption.sr', 'Barras de energia por bem-estar'), h('tbody', [['0 a 19%', 2], ['20 a 39%', 3], ['40 a 59%', 4], ['60 a 79%', 5], ['80 a 100%', 6]].map(([a, n]) =>
      h('tr', h('th.mono', { scope: 'row' }, a), h('td', h('span.aj-barras', Array.from({ length: n }, () => h('i'))), h('b.mono', n)))))),
    influencia: () => h('div.aj-influ', h('p', h('b', 'Influência'), ' junta tudo:'), h('div.aj-soma', [['Popularidade', 35], ['Respeito', 30], ['Habilidade', 15], ['Life Style', 15], ['Bem-estar', 5]].map(([l, v]) => h('div', h('span', l), h('i', { style: { width: v * 2.4 + '%' } }), h('b.mono', v + '%'))))),
  };
  const HelpUI = {
    open(first) {
      let i = 0, teclas;
      UI.modal((box, close) => {
        const pagina = h('div.aj-pagina', { tabindex: '-1' }), pe = h('div.aj-pe');
        const guias = PAGINAS.map(([t, ic], n) => h('button.aj-guia', { onclick: () => ir(n), 'aria-label': t }, icon(ic), h('span', t)));
        const ir = (n) => {
          const volta = n < i; i = n;
          const [t, ic, frase, linhas, extra] = PAGINAS[i];
          guias.forEach((g, k) => { g.classList.toggle('on', k === i); if (k === i) g.setAttribute('aria-current', 'step'); else g.removeAttribute('aria-current'); });
          pagina.replaceChildren(h('div.aj-miolo' + (volta ? '.volta' : ''),
            h('div.aj-topo', icon(ic), h('h2', t)), h('p.aj-frase', frase), extra ? EXTRA[extra]() : null,
            h('dl.aj-lista', linhas.map(([a, b, c]) => h('div', icon(a), h('dt', b), h('dd', c))))));
          pagina.scrollTop = 0;
          pe.replaceChildren(h('span.mono.aj-conta', `${i + 1} de ${PAGINAS.length}`),
            i > 0 ? h('button.btn', { onclick: () => { ir(i - 1); pe.querySelector('.btn').focus(); } }, 'Anterior') : '',
            i < PAGINAS.length - 1 ? h('button.btn.red', { onclick: () => { ir(i + 1); pe.querySelector('.red').focus(); } }, 'Próximo') : h('button.btn.red', { onclick: close }, first ? 'Bora!' : 'Fechar'));
        };
        teclas = (e) => { if (e.key === 'ArrowRight' && i < PAGINAS.length - 1) ir(i + 1); else if (e.key === 'ArrowLeft' && i > 0) ir(i - 1); };
        document.addEventListener('keydown', teclas);
        box.append(h('div.aj-guias', h('b.disp', 'Como jogar'), guias), pagina, pe, h('button.aj-fechar', { 'aria-label': 'Fechar', onclick: close }, icon('close')));
        ir(0);
        setTimeout(() => { const b = pe.querySelector('.red'); if (b) b.focus({ focusVisible: false }); }, 60);
      }, { cls: 'aj', onClose: () => document.removeEventListener('keydown', teclas) });
    },
  };

  UZ.Screens = Screens;
  UZ.HelpUI = HelpUI;
})(typeof window !== 'undefined' ? window : globalThis);
