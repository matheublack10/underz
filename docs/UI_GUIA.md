# UNDERZ — guia da interface (leia inteiro antes de mexer)

**Ideia:** o jogo é um muro preto à noite. O que importa é pichado em branco-tinta e magenta; o resto é chapado, reto e fácil de ler. Referência: a logo (`assets/ui/logo.webp`) e o kit do criador do jogo (`assets/ui/*.webp`). Não reaproveitar NADA do visual antigo (papel, bege, amarelo, sombra dura deslocada, retícula).

## Regras visuais
- Cores só pelos tokens de `css/base.css`. Preto + branco + UM magenta. Verde/vermelho/âmbar só para estado (ganhou/perdeu/atenção). Texto magenta usa `--mag-claro`; magenta `--mag` é fundo com texto branco.
- Títulos: `.disp`/h2 (Archivo 125% 900, caixa alta), grandes e com contraste forte de escala. Números, datas, preços: `.mono` (Chakra Petch). `.tag-spray` (pichação) no máximo uma vez por tela e nunca com informação necessária.
- Formas: cantos retos, corte diagonal (`--corte`), inclinação (`skewX(-14deg)`). Nada de cantos arredondados (exceto o aparelho do celular), glassmorphism, brilho neon, gradiente decorativo, sombra difusa, borda arredondada colorida de um lado só em cartão, emoji como ícone, rótulo minúsculo em caixa alta acima de título.
- Kit com parcimônia: **uma** peça forte por tela (moldura, pincelada, escorrido, respingo). Texturas nunca atrás de texto corrido. Use `border-image` (9-slice) para molduras; `background` para texturas.
- Hierarquia por tamanho e espaço, não por caixa dentro de caixa. Evite grade de cartões iguais: varie o desenho conforme o conteúdo (tabela, linha, pôster, ingresso, capa de disco, ficha).
- Texto em português do Brasil, curto, com acento certo; não invente funções novas nem prometa o que o jogo não faz. Não use travessão. Mantenha todos os textos informativos (custos, requisitos, consequências).

## Híbrido PC e celular (obrigatório)
- Alvos de toque ≥ 44px (preferir 48). Corpo ≥ 16px; mínimo absoluto 13px. Contraste AA.
- Conferir em 1440x810, 1920x1080, 390x844 (`--mobile`) e, se for tela cheia, 844x390 deitado. Sem rolagem horizontal da página, sem texto cortado. Respeitar `--st/--sb`.
- Hover só dentro de `@media (hover: hover)`; tudo que o hover revela precisa existir também no toque. `:active` e `:focus-visible` sempre.

## Movimento
- Animar só `transform`, `opacity`, `clip-path`, `background-position`. Durações pelos tokens; entrada com `--sai`, estalo com `--mola`.
- O jogo redesenha painéis a cada mudança: animação de ENTRADA só sob `.abrindo` ou `.troca` (classes que `UI.open`/`UI.troca(el)` põem por ~1s). Nunca animar entrada em seletor solto dentro de painel, senão pisca a cada clique.
- `prefers-reduced-motion` e `[data-calmo]` já são tratados na base; não depender de animação para mostrar conteúdo. Loops infinitos: raros e discretos.

## Código
- JS puro, sem build, sem dependência. `UI.h('tag.classe', {attrs}, ...filhos)`; `UI.icon(nome)`. Telas leem do estado e chamam os managers; **não mudar regra de jogo, sistemas (`js/systems`, `js/data`, `js/core`) nem nomes públicos** (`UZ.X.open`, etc.).
- Cada agente só edita os arquivos da sua área. Precisa de algo na base? Faça no seu CSS com prefixo da sua área e anote em `docs/UI_MURAL.md`. Prefixe classes novas com a sua área para não colidir; escope com a classe do painel (`.carreira-ov`, `.cidade-ov`...).
- Componentes prontos em `css/base.css`: .btn (.red .ink .ghost .choice .sm .big .block), .card (.tape), .item, .chip, .badge, .bar, .kv, .stats, .tabs, .opts, .f, .modal, .sec-title. Pode reestilizar dentro do seu escopo.
- Não crie estilo inline fixo no JS (só valores dinâmicos); troque os que existirem na sua área por classe.
- Ícones extras existentes: foguete, grana, casa, cidade, mic, gear, star e todos os nomes antigos.

## Como ver e testar (não use o navegador do app; o usuário está nele)
`node tools/shot.js "tools/lab.html?save=meio" "<pasta temporária>/x.png" [--mobile] [--w 1920 --h 1080] --js "UZ.CareerUI.open('mob')" --js "..."`
Saves: `novo` (dia 2), `meio` (1 ano, contrato, namoro), `topo` (5 anos, rico, muita coisa). Sem `save` = tela inicial. `&pend=1` mantém decisões. O servidor já está em localhost:5177: não inicie nem pare. Cada `--js` gera uma foto e imprime o retorno; o fim lista erros de console. Abra as fotos com Read e critique como diretor de arte: refaça até ficar bom.
