# UNDERZ — Arquitetura e sistemas

## Princípios

- **Estado único** (`UZ.S()`): tudo que define a campanha mora em um objeto serializável. Telas nunca
  guardam regra de jogo; elas consultam os managers e chamam suas ações.
- **Managers** expõem ações que devolvem `{ ok, msg, ... }`. A interface só mostra o resultado.
- **Barramento** (`UZ.bus`): `money`, `note`, `attrs`, `delta`, `cal`, `pending`, `zap`, `feed`, `goal`…
  A interface se redesenha a partir desses avisos.
- **RNG determinístico** (mulberry32) com estado salvo no save: recarregar continua a mesma linha do
  tempo. Minigames usam `Math.random` só para efeitos visuais e geração de notas, sem afetar a campanha.
- **IDs únicos** por campanha (`U.uid`), transações com id para impedir contagem dupla
  (`S.txIds`).
- **Configuração centralizada** em `js/core/config.js` (ver BALANCEAMENTO.md).

## Managers

| Manager | Arquivo | Responsabilidade |
|---|---|---|
| Time | systems/time.js | calendário, energia diária, compromissos (só executáveis na data), faltas, avanço (dia, até compromisso, rotina), temporizadores |
| Character | systems/character.js | NPCs (artistas, profissionais, família, amigos, desconhecidos), geração do mundo, carreira autônoma dos artistas, aposentadoria e novatos |
| Relationship | systems/relationship.js | afinidade −5…+5 (corações/capetinhas), memória, mensagens, visitas, encontros, namoro, rivalidades em níveis, iniciativa dos NPCs; MOBs |
| Economy | systems/economy.js | extrato, contas mensais, salário, royalties, moradia (só aluguel), vagas de garagem, roupas, veículos, empregos, marca |
| Prod | systems/produtora.js | produtora do jogador: nível e XP, caixa, contratos, satisfação, projetos (single, EP, álbum, SET), funcionários, loja, serviços, shows do elenco, calendário |
| ProdIA | systems/produtora_ia.js | produtoras concorrentes, relações de -100 a 100 com causas, conflitos, alianças, ranking |
| Music | systems/music.js | projetos (single/EP/álbum), produção por faixa, lançamentos, streams diários, parada semanal, tendências, viralização, ressurgimento, premiação anual |
| Career | systems/career.js | shows (convites, cachê, equipe), batalhas, open mic, gravadoras e negociação, feats, publicidade, eventos próprios, empresário |
| Media | systems/media.js | notificações, Socialgram (posts, comentários, respostas), Zap, Notícias, repercussão |
| Events | systems/events.js | 128 modelos de eventos com condições, peso, cooldown, variações e consequências; fila de decisões pendentes |
| Attribute | systems/attribute.js | popularidade (a partir de seguidores + buzz), respeito, habilidade (retorno decrescente), Life Style (retorno decrescente), bem-estar (linha de base + humores), influência, persona pública |
| World | systems/world.js | São Paulo fictícia: 5 zonas, 36 locais, agenda da cidade, estudo, prática, descanso, bicos, rolês, corre (atividade ilícita abstrata) e rotina |
| Game | systems/game.js | orquestrador: nova campanha, início/conclusão de compromissos com minigames, metas, avanço do tempo, resumo |
| Persistência | core/persistence.js | adaptadores IndexedDB/localStorage/memória, lista, carga, exclusão, migração, exportação/importação em texto |
| Plataforma | core/platform.js | contratos para login, nuvem, versão completa e afiliados — nesta versão tudo local, sem cobrança e sem telas comerciais |

## Regras centrais

**Energia:** barras por dia conforme o bem-estar — 0–19%: 2 • 20–39%: 3 • 40–59%: 4 • 60–79%: 5 •
80–100%: 6. Emprego CLT reserva barras nos dias úteis. Mensagens e posts não gastam energia, mas
têm limite diário de efeito.

**Influência** = 0,35·Popularidade + 0,30·Respeito + 0,15·Habilidade + 0,15·Life Style + 0,05·Bem-estar,
recalculada sempre que algo muda.

**Popularidade** deriva do tamanho do público (escala logarítmica) e do buzz recente, por isso tem
inércia: uma polêmica derruba o buzz e uma parte dos seguidores, nunca a base inteira. Inatividade
faz o público encolher aos poucos.

**Respeito** é volátil e tem tetos por nível de palco/batalha: dominar a praça não te torna referência
nacional.

**Habilidade** cresce com estudo, prática, palco e escrita, com saturação diária e retorno
decrescente perto do topo.

**Bem-estar** desliza para uma linha de base (moradia, dinheiro, vínculos, namoro, cansaço, saúde);
descanso e alegrias empurram acima dela temporariamente. Recuperar é acessível mesmo sem dinheiro
(parque, família, descanso).

**Música:** qualidade técnica (letra, beat, voz, mix, feat) é separada do potencial comercial
(refrão, tendência, tema, divulgação, clipe, base de fãs, gravadora). A discografia é permanente;
músicas antigas podem ressurgir por evento ou viralização.

**Zap:** uma conversa por dia com cada pessoa (e um encontro pessoal por dia). Cada tom (papo,
zoeira, apoio, música) puxa um assunto coerente com quem é a pessoa (família, namoro, profissional,
artista, MC de batalha) e com o que está acontecendo (seu lançamento, o lançamento dela, show
recente, dívida, batalha vencida); a resposta vem no clima da relação e com o jeito da pessoa.
Mensagens recebidas podem ser respondidas. Textos em `js/data/conversas.js`.

**Romance:** pode virar romance quem tem ❤ ao lado do nome no Zap: a maioria das pessoas
conhecidas nos rolês, ~12% dos artistas e 1 (às vezes 2) dos amigos do começo. Cada pessoa tem uma
química própria com você, somada ao seu Life Style, popularidade e bem-estar. Com 1 coração libera
"Flertar" (conta como a conversa do dia): pode rolar clima, a pessoa pode desconversar ou cortar.
Com 2 corações libera encontros, que também podem gerar clima. Pedido de namoro exige 4 corações e
clima 2; o próprio chat mostra o que falta. Flertar com outra pessoa estando num namoro pode dar ciúmes.

**Rolês com companhia:** NPCs convidam para eventos reais da cidade (festa, show, festival,
encontro, batalha). Aceitar marca o rolê na agenda; faltar é dar bolo. Ao ir num rolê (ou marcá-lo)
você pode chamar até 3 pessoas; quem topa vai junto, rende bem mais relação que mensagem e pode te
apresentar gente da cena.

**Socialgram:** além das reações a acontecimentos, todo dia saem 4–8 posts de artistas, gente
que você conhece, fãs, páginas, lojas e casas de show (com a agenda real).

**Relações:** pais, irmãos/primos possíveis e 3–4 amigos começam com 3 corações; novos contatos
começam neutros (ou negativos após primeira impressão ruim). Visitas a partir de 2 corações; pedido
de namoro a partir de 5, sem garantia. Níveis: Simpatia, Afinidade, Confiança, Cumplicidade, Vínculo máximo; e, no negativo, Antipatia, Desavença, Conflito, Hostilidade, Guerra declarada. Inimizades de 1 a 5 capetinhas geram farpas, indiretas,
diss, boicote e confronto.

**Mundo autônomo:** ~110–200 artistas com carreiras próprias (lançam, crescem, brigam, assinam,
se aposentam, novatos surgem), parada semanal, tendências que mudam, premiação anual, MOBs com
festas e rachas.

**Atividade ilícita:** existe apenas como mecânica abstrata de risco (renda alta, "calor" crescente,
flagrante, multa, processo, escândalo e reação da família). Nenhum procedimento real é descrito.

## Minigames

- **Show (ritmo):** as notas vêm de cima, da direita, de baixo e da esquerda até o círculo central,
  no tempo de um beat sintetizado no estilo do artista. Aperte a seta (ou W A S D) da nota quando ela
  entrar no círculo: ERRO, OK, BOM e PERFEITO. Cada show sorteia uma condição (noite normal, som
  redondo, público exigente, microfone falhando, casa lotada, DJ acelerou o beat) que muda velocidade,
  quantidade de notas e margem de erro; as difíceis dão bônus na nota. A habilidade alarga as janelas.
- **Batalha:** a palavra do público, o tema e os ataques ficam fixos no topo. Cada MC tem dificuldade
  (fácil, médio, difícil, brutal) que define o tempo por verso (de ~9 s a 4,5 s). Toda escolha tem
  pelo menos 2 versos ligados à palavra (📣).
- **Interesse romântico:** escolhido na criação (mulheres, homens ou ambos). Só quem combina vira
  crush, flerte e namoro; um dos amigos iniciais sempre combina.
- **Batalha de rima:** mata-mata de 3 confrontos. Palavra do público (associação), 4 versos do
  adversário com ataques tipados, e você monta 4 versos (AABB) contra o relógio. Pontuam rima,
  tema, resposta ao ataque, agressividade e velocidade; clichê e travar custam pontos. Habilidade
  dá mais tempo e mais opções fortes, sem escolher por você.
- **Confronto:** luta arcade com fôlego, esquiva com contra-ataque, defesa e especial. Sair de cena é
  sempre possível. As consequências (respeito, imagem, processo, família, contrato, marcas) dependem
  de quem começou e se havia público — vencer não é automaticamente bom.

## Extensão

- Novos eventos: adicionar objetos em `js/data/events_*.js` com `id`, `cat`, `w`, `cd`, `when`,
  `text`, `choices` (cada escolha com `t`, `req` e `fx`).
- Novos locais/lojas/veículos/roupas: apenas dados em `js/data/`.
- Artistas reais licenciados no futuro: `UZ.StartModes.real` + `UZ.DATA.realArtists`
  (campo `kind`/`limits` dos personagens já existe).
- Salvamento remoto: registrar um adaptador em `UZ.Save.registerAdapter` com `list/load/put/remove`.

## v32: palco, social, corres, festa
- `UZ.Palco` (js/systems/palco.js): repertório, equipe em 3 níveis, o que a casa pede (`pede`, `faixa`, `tamanho`) e serviços de evento. A preparação fica em `entry.data.prep = { set, eq }`; sem ela, vale o repertório padrão (modo automático e campanhas antigas).
- `UZ.Social` (js/systems/social.js): `TIPOS` de post (mídia e texto), `TEMAS` de opinião, `TRETA`, `curtir`, `comentar`. `nota(id)` é a chance de um artista te notar.
- `UZ.Corre` (mesmo arquivo): atividade ilícita sempre abstrata, com risco, ganho e calor. Nunca descrever procedimento.
- `UZ.Festa` (js/systems/festa.js): lotação por casa em `CABE` (10 a 200).
- `Rel.ignora(id)`: chance de um artista visualizar e não responder no Zap.
- `Events.maybe(tag, ctx)`: tags `show`, `batalha`, `meuevento`, `role`, `festa`, `corre`. Eventos em js/data/events_rua.js.
- Batalha: duplas "abertura | fechamento" em js/minigames/battle_data.js. Rodar `node tools/rimas.js` depois de mexer nos versos.

## Produtora (v49)
Os projetos da produtora ficam em `S.prodProjects` com `pj.org` e usam o mesmo `UZ.Music` e as mesmas janelas de `js/ui/carreira/projetos.js` dos projetos pessoais; `UZ.Music.proj(id)` acha os dois. Dados da casa em `org.pd`; relações e conflitos em `S.cena`. Dados em `js/data/produtora.js`, acontecimentos `pd_*` em `js/data/events_produtora.js`, tela em `js/ui/produtora.js`. Todo dinheiro passa por `Prod.tx`, que recusa a mesma origem duas vezes. O save v4 converte a produtora antiga sem tirar ninguém do elenco.

## Avatares (v55)
- `js/systems/visual.js` (`UZ.Visual`): dono do visual. `look` v2 = `{ g (corpo m/f), pele, cabelo, barba, sobrancelha, olhos, roupas }`. `Visual.de(c)` sorteia pela semente id+nome (sempre igual) combinando com idade, papel e família; `Visual.migra` converte saves anteriores ao v6; `Visual.normal` aceita look antigo em qualquer tela.
- `Visual.INICIO`: peças livres na criação. Todas as 521 estão à venda, menos as que o jogador escolheu na criação: `js/data/roupas.js`, item `'p' + número`, com marca real e preço por pesquisa (as sem marca ou fictícias, por estimativa); `ls` sai do preço (`CURVA`). `Visual.vitrine(look)` = o que a PicadilhaStore vende; a criação mostra com cadeado as que não são livres. `Visual.LOJA` só serve às roupas antigas `cNN` de quem já comprou; delas, seguem à venda as sem peça (bolsas, anel, grillz, chinelo). `player.veste[lugar]` = uid vestido ou `'base'` (roupa da criação); comprar já veste.
- `js/ui/avatar/pintura.js` e `motor.js`: cópia do painel de personalização; **não mudar ordem de camadas nem encaixes**. Pinta em Worker (sem ele, na página), um por vez, só o que está perto de aparecer; imagens prontas ficam no IndexedDB `underz-avatar`. Mudou a pintura ou uma peça? Suba `VERSAO` em motor.js.
- `js/ui/avatar/encaixe.js` (v64): lugar de cada calçado em cada calça comprida (`ENCAIXE`) e boca do cano de botas e tênis de cano alto (`ABERTURA`). Gerado no painel, não editar à mão. Bota e cano alto por cima da calça; calçado baixo segue a boca da calça; em short e saia fica no pé.
- `MODOS.corpo.sobra`: a imagem de corpo inteiro é mais larga que a caixa 200x420 e passa dela dos dois lados, para não cortar calçados sem encolher o personagem (o svg tem overflow visível).
- `avatar/`: corpos, cabelos e 521 peças (`roupas/<id>.js`, carregadas sob demanda por `<script>`, funciona em file://) e `mini/` com as miniaturas usadas na loja e na criação.
- `UZ.Art.avatar(look, peças, {full})` continua devolvendo texto SVG: um lugar reservado que se preenche sozinho.
- Guarda-roupa (`js/ui/guarda.js`, aberto por CASA): mostra, veste e vende as peças; a PicadilhaStore só vende. `homes[].roupas` = quantas peças cabem; `Econ.guarda()` devolve `{ tem, cabe, cheio }` e `buyClothes` recusa quando está cheio. Mudar para um lugar menor não tira peça. As roupas da criação aparecem lá sem ocupar vaga e não se vendem.
- Teste: `node tools/visual.js`.

## Conversas do Zap (v56)
- `js/data/conversas.js`: em `npc`, cada mensagem recebida tem as próprias respostas (`N(texto, ['o que você diz => reação | outra'], 'quando cabe')`). `segue` continua a conversa quando a fala da pessoa termina em pergunta; `quando` diz em que caso cabe cada assunto que você puxa. As regras ficam em `Media.vale` (longe, mora, som, show, post, sumiu, c1..c5...).
- `Media.pendingFrom(id)` acha a mensagem pelo texto (`achaFala`), então saves antigos também funcionam. `Media.respostas(id)` = opções na tela; `Rel.message(id, 'responder', i)` responde com a opção i. Responder de novo no mesmo dia continua o papo sem render relação.
- Mensagem nova do sistema: crie uma entrada em `npc` com respostas e mande com `Media.zapLine(tipo, c)`.
- Teste: `node tools/conversas.js` (`--mostra` imprime amostras).

## Acontecimentos e fama (v57)
- `CFG.EVENTS.fama` lista os acontecimentos que supõem fama; todos exigem `CFG.EVENTS.famaMin` (50 mil seguidores) (`som`: precisa ter música lançada; `plateia`: público mínimo do show). `Events.famaOk` confere antes do sorteio. Acontecimento novo com fã, foto, imprensa ou rede: ponha uma linha na tabela.
- Os que podem acontecer com qualquer um (tretas, post polêmico, estreia boa) usam `X.conhecido()` para trocar o texto.
- Teste: `node tools/fama.js`.

## Equipe do show com gente de verdade (v59)
- `js/systems/equipe.js`: toda pessoa de palco tem `c.palco = { f: função, n: nível 1 a 3 }`. Funções em `Palco.EQUIPE` (som, luz, piro, dj, apoio, backing, banda, danca). `Equipe.garante()` cria a turma da cidade uma vez por campanha, inclusive em saves antigos.
- `prep.eq` guarda o id da pessoa em cada função; `Palco.nivel(v)` converte para nível (números de eventos antigos continuam valendo). Só dá para chamar contato sem treta (`Equipe.conhecidos`).
- `Palco.exige(entry)` diz as funções e níveis que a casa pede, igual no convite e no dia. Faltar tira 4 pontos da nota, nível abaixo tira 1,5 por nível, cumprir tudo dá 3.
- Onde se conhece: rolês (`Equipe.noRole`, mostrado na ficha), circulando (`makeStranger`), bastidores (`Equipe.depois`).
- Teste: `node tools/equipe.js`.

## Balão do MyLarica (v60)
- `js/ui/dica.js`: na primeira vez em que há compromisso hoje e a energia não basta, um balão apresenta o MyLarica e abre o app. Uma vez por campanha (`S.flags.dicaLarica`). Conferido em `Hub.checkPending`, então nunca aparece por cima de decisão, resultado ou minigame.

## Capa da abertura (v61)
- `assets/ui/capa.webp` dentro de `.tl-arte` (lado direito; nasce do fundo preto em degradê, variável `--some`). Passa por trás do letreiro e, no celular, também dos botões. Passeia para o lado em 56 s (`tl-passeio`), sem parar; com movimento reduzido fica parada no centro. Com campanha salva, `.tl-arte::after` escurece a ilustração e o avatar ganha contorno claro.
- Casas (`UZ.DATA.homes`, `js/data/catalog.js`): QUARTO (pais) + 6 para alugar no Quarto Andar. Nomes e legendas são do autor, não corrigir; sem localização. `vagas` = carros (moto e bicicleta não ocupam, `Econ.vagas()`), `festa` = lotação, `clima` = bônus de nota e efeito da festa, `estudio` = pontos na qualidade final das suas músicas no lançamento (casarão 6, mansão 10; `Music.estudioCasa`, não vale para projeto da produtora). Não se muda para casa com menos vaga que carros (`Econ.semVaga`), a não ser por despejo. Não existe mais compra de imóvel: a v7 do save devolve o preço pago e troca a morada pela mais próxima. Teste: `node tools/casas.js`.
- Home studio: removido na v66 (compra de equipamento, nível, curso e o acontecimento Arrombamento). Beat, voz e mix por conta própria são feitos no celular e dependem só da habilidade. A v8 do save devolve o que foi pago.
