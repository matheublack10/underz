# UNDERZ

Simulador de carreira musical no underground de São Paulo, para navegador. Você cria um(a) artista e
vive anos de carreira: compõe, grava e lança músicas; encara batalhas de rima, shows e confrontos;
administra dinheiro, relações, imagem pública e bem-estar. Os artistas e organizações são
fictícios. Alguns lugares famosos de São Paulo aparecem com o nome real, sem ligação com os
estabelecimentos: lotação, preço e agenda são do jogo. As marcas de roupa pertencem aos seus donos; o
jogo não tem ligação nem patrocínio de nenhuma delas.

**Jogue agora:** https://matheublack10.github.io/underz/

## Como jogar

**Opção 1 — direto no navegador:** abra `index.html` com duplo clique. Funciona sem servidor e sem
internet (com internet as fontes do Google carregam; sem ela o jogo usa fontes do sistema).

**Opção 2 — servidor local (recomendado para testes):**

```powershell
node tools/serve.js 5177
```

Depois abra `http://localhost:5177`.

Controles dos minigames:

| Minigame | Teclado | Toque |
|---|---|---|
| Show (ritmo) | setas ou W A S D | direcional na tela |
| Batalha de rima | 1–4 escolhem o verso | toque no verso |
| Confronto | A golpe, S esquiva, D defesa (segure), F especial | botões na base |

Esc abre a opção de sair de um minigame. Todos podem ser resolvidos no automático (o resultado usa
os atributos do personagem).

## Salvamento

Salvamento automático no navegador (IndexedDB → localStorage → memória, o que estiver disponível).
A tela inicial lista as campanhas para continuar ou excluir. O menu (engrenagem) permite salvar na hora
e **exportar um código de backup** em texto; a tela inicial importa esse código. Nenhum serviço
pago, login ou API externa de IA é necessário.

## Estrutura

```
index.html              página única; ordem de carregamento dos scripts
css/                    base (cores, fontes, componentes do kit) e um arquivo por área da interface
assets/ui/              peças do kit UNDERZ e a logo (webp)
assets/ambientes/       imagens dos lugares; o LEIA-ME de lá explica como adicionar
js/core/                util (RNG determinístico, datas, formatação), config (balanceamento),
                        store (estado único + barramento), persistence (saves), platform (extensões futuras)
js/data/                conteúdo: nomes, mundo (zonas, 36 locais, empregos, bicos, estudos),
                        catálogo (roupas, imóveis, veículos, equipamento), cena (artistas, profissionais,
                        gravadoras, MOBs, marcas), 128 modelos de eventos narrativos
js/systems/             managers: Attribute, Character, Relationship (+MOB), Economy, Music, Career,
                        Media, Events, Time, World e o orquestrador Game
js/minigames/           áudio sintetizado, ritmo (show), batalha de rima (+ banco de versos), confronto
js/ui/                  interface: hub (tela principal), ambiente, phone e apps/ (8 aplicativos), career e carreira/,
                        world (cidade), casa, trampos, evolucao, conquistas, agenda, config, acontecimentos,
                        screens (abertura e criação), dom, art, icons, main
tools/sim.js            simulador de campanhas longas sem interface (balanceamento e testes)
tools/serve.js          servidor estático para testes locais
tools/shot.js, lab.html fotos e testes automáticos da interface com partidas prontas (tools/saves)
tools/macaco.js         cliques ao acaso procurando erro; tools/varredura.js aperta botão por botão
docs/UI_GUIA.md         guia visual da interface
docs/SISTEMAS.md        arquitetura e regras dos sistemas
docs/BALANCEAMENTO.md   parâmetros de balanceamento e resultados das simulações
```

## Simulações

```powershell
node tools/sim.js 3 1 musico
```

Argumentos: anos, número de campanhas, estratégia (`musico`, `clt`, `batalha`, `comercial`,
`parado`, `exploit`, ou omitido para todas). O relatório mostra evolução a cada 90 dias, renda por
categoria, eventos mais frequentes, erros de execução e se o save sobrevive a um ciclo JSON.

## Mapa

O formato da cidade e a divisão das zonas vêm dos dados abertos do [GeoSampa](https://geosampa.prefeitura.sp.gov.br), da Prefeitura de São Paulo. O Centro aparece ampliado para caberem os lugares do jogo. Para gerar de novo: `tools/mapa.js`.
