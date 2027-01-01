# UNDERZ — Parâmetros de balanceamento

Todos os números vivem em `js/core/config.js` (`UZ.CFG`). Nenhum sistema usa número mágico de
balanceamento fora dele (exceto efeitos pontuais de cada evento, que ficam no próprio modelo).

## Início (`START`)

| Parâmetro | Valor | Comentário |
|---|---|---|
| Data | 04/01/2027 | segunda-feira |
| Saldo | R$ 900 | + R$ 300/mês de ajuda da família enquanto mora com ela |
| Seguidores | 500 | Socialgram |
| Bem-estar | 50% | 4 barras de energia |
| Respeito | 12 | |
| Habilidade | 14 + bônus da origem | |

## Energia (`ENERGY`)

Barras = mín(6, 2 + piso(bem-estar/20)) → 2/3/4/5/6 nas faixas do GDD.
Custos: bico 1, estudar curso 2, estudar livre 1, praticar 1, compor 1, visitar 1, encontro 2,
conhecer gente 2, rolê 2, batalha 2, show 2, festival 3, gravação 2, evento próprio 3, corre 2,
clipe 2, descansar 1, procurar emprego 1. Ações gratuitas com limite diário: 3 posts, 8 mensagens
(no máximo 1 conversa por pessoa por dia, +0,09 coração), 1 encontro pessoal por pessoa por dia,
2 práticas com benefício, 3 entrevistas de emprego. Rolê junto: +0,42 coração (+0,48 com quem você namora).

## Atributos (`ATTR`)

- **Influência**: pesos 0,35 / 0,30 / 0,15 / 0,15 / 0,05.
- **Popularidade**: 21 pontos por década de seguidores a partir de 200 (500 → ~8, 10 mil → ~36,
  100 mil → ~57, 1 milhão → ~78) + até 10 pontos de buzz (decai 6%/dia).
- **Habilidade**: ganho × (1 − skill/100)^1,7 ÷ (1 + carga recente/6,5). A carga cai 10% ao dia,
  então estudar 8 horas por dia rende pouco mais que estudar 2.
- **Respeito**: ganho × (1 − resp/125); perdas escalam com o respeito atual (0,55 + resp/160).
- **Seguidores**: ganho × (1 + fãs/250 mil)^−0,5 × (1 − fãs/12 mi) (artistas da cena seguem em 60 mil e −0,6). Perda diária 0,04% base,
  0,22% em inatividade (sem lançar 60 dias, sem show 30, sem post 10), maior para perfis enormes.
- **Bem-estar**: deriva 10%/dia para a linha de base. Base 48 + vínculos (−8…+15) + namoro (+6/−4)
  + inimizades (−2 cada, até −8) + dívida (−8 −1,2 por mil, até −18) + reserva (+4) / aperto (−3)
  + pressão da fama (−0,3 por ponto de popularidade acima de 40, até −14)
  + cansaço (−2,2 por dia de energia zerada seguida, até −12) + casa + humores temporários.
  Ganhos acima da base perdem força até zerar 30 pontos acima.
- **Life Style**: roupas (peso decrescente 1 / 0,45 / 0,2…, teto 38, perdem frescor em 18 meses),
  casa (teto 40), veículos (teto 26), marca própria e extras.

## Economia (`ECON`)

| Parâmetro | Valor |
|---|---|
| Custo de vida mensal | 520 + LS² × 1,15 (morando com a família paga 45%) |
| Transporte | R$ 9 por saída sem veículo |
| Cheque especial | 6% a.m., incidindo no máximo sobre R$ 8 mil |
| Limite de crédito | −R$ 2.500 (compras bloqueadas abaixo) |
| Despejo | dívida de −R$ 4.000 em imóvel alugado |
| Aluguel por mês | barraco R$ 650, kitnet R$ 1.300, goma R$ 3.200, casa foda R$ 6.500, casarão R$ 20.000, mansão R$ 60.000 (entrada de 2 aluguéis) |
| Royalties | R$ 0,018 por stream (pagos dia 15) |
| Revenda | roupas 25%, veículos depreciam 13%/ano |
| Manutenção | veículo 0,65% do valor/mês (1,4% na parte acima de R$ 500 mil) |

## Música (`MUSIC`)

Qualidade = beat 30% + letra 30% + voz 25% + mix 15% (+ feat). Potencial comercial separado:
refrão/hook, tendência do estilo, tema, divulgação (5,5 ouvintes por R$ na 1ª semana), clipe
(até +25% no pico), alcance (33% dos seguidores no pico), gravadora. Decaimento diário 0,885 com
cauda longa de 2,8%. Chances: viral 0,1%/dia, ressurgir 0,07%/semana, radar de curadoria 35% para
qualidade ≥ 70.

## Shows (`SHOWS`) e batalhas (`BATTLES`)

Cachê base = 90 × e^(0,075 × influência) × multiplicador do nível, limitado por teto do nível.
Equipe consome 0–40% do cachê. Faltar custa −5 de respeito.

| Nível | Público | Exige (pop/resp/hab) | Teto de cachê |
|---|---|---|---|
| Open mic | 25–70 | — | — |
| Bar / sarau | 60–160 | 12/14/15 | R$ 650 |
| Casa pequena | 150–400 | 24/24/25 | R$ 2.200 |
| Casa média | 400–1.200 | 38/35/35 | R$ 9.000 |
| Festival | 1.500–6.000 | 35/50/40 | R$ 30.000 |
| Arena | 8.000–30.000 | 72/55/60 | R$ 110.000 |

Batalhas: praça (R$ 80–250), seletiva (resp 22, R$ 400–900), estadual (resp 40 + 4 títulos,
R$ 2.500–4.000), nacional (resp 55 + 10 títulos, R$ 9–15 mil).

Minigame de batalha: nota = pontos dos versos × 0,55 + habilidade × 0,3; adversário = nível × 1,1
+ 8 ± 8. Um bom jogador com habilidade baixa vence a praça; para a final nacional é preciso jogar
bem **e** ter habilidade.

## Relações (`REL`)

Família e amigos começam com 3,2 corações. Visita ≥ 2. Namoro: 4 corações, 3 climas
e 21 dias desde o primeiro clima. Quanto mais perto, menos cada gesto rende (×1 até 2 corações, 0,85, 0,65
e 0,4 acima de 4), e com 4 ou mais a relação esfria em dobro. Esfriamento após carência
(40 dias com 1 coração… 12 dias com 5) a 0,018 coração/dia. Amizade que zera tem 35% de chance
de virar inimizade.

## Mundo (`WORLD`)

112 artistas iniciais, ~1,6 novatos por mês, até ~165 ativos (os esquecidos se aposentam),
parada com 50 músicas, premiação em dezembro.

## Resultados das simulações (3 anos, robôs jogando todos os dias)

`node tools/sim.js 3 1 <estratégia>` — 0 erros de execução e save íntegro em todas.

| Estratégia | Saldo final | Seguidores | Pop | Resp | Hab | Observação |
|---|---|---|---|---|---|---|
| músico | R$ 112 mil | 130 mil | 68 | 54 | 78 | 16 lançamentos, profissionais caros |
| CLT + música | R$ 243 mil | 76 mil | 62 | 38 | 76 | cresce mais devagar, sobrecarga pesa no bem-estar |
| batalha | R$ 321 mil | 101 mil | 66 | 60 | 79 | respeito alto, poucos lançamentos |
| comercial | R$ 410 mil | 137 mil | 67 | 76 | 78 | shows grandes; gasta muito com equipe |
| parado | −R$ 53 mil | 1,7 mil | 19 | 19 | 31 | só eventos: dívida, juros e agiota |
| exploit | R$ 60 mil | 129 mil | 68 | 13 | 76 | corre ilícito: R$ 218 mil entrando, R$ 156 mil em multas, respeito destruído por polêmicas |

Leitura: o primeiro semestre é de sobrevivência (saldo de R$ 2–5 mil); o primeiro ano fecha
entre R$ 4 mil e R$ 50 mil conforme o caminho; ninguém fica milionário em semanas. Os robôs
jogam de forma incansável e ótima — um jogador humano progride mais devagar. Caminhos diferentes
chegam a perfis diferentes (respeito × dinheiro × alcance), sem uma estratégia dominante em
todos os eixos.

## Longo prazo (10 anos, robô comercial)

| Ano | Saldo | Seguidores | Pop | Resp |
|---|---|---|---|---|
| 1 | R$ 43 mil | 13 mil | 44 | 33 |
| 3 | R$ 325 mil | 136 mil | 69 | 84 |
| 5 | R$ 1,75 mi | 399 mil | 79 | 80 |
| 10 | R$ 7 mi | 1,18 mi | 88 | 89 |

O primeiro milhão chega por volta do 5º ano jogando de forma ótima todos os dias, já no topo da
cena (arenas, publicidade, royalties de um catálogo de ~50 lançamentos). O robô nunca compra
imóvel nem carro, então acumula tudo; um jogador que investe em patrimônio e Life Style tem saldo
bem menor. Os maiores artistas fictícios ficam na faixa de 0,9–1,8 mi de seguidores.

## Tamanho do save

~2 MB em 3 anos e ~4 MB em 10 anos, a maior parte o catálogo de músicas dos ~160 artistas.
IndexedDB (padrão) comporta isso; no modo localStorage os decimais são arredondados e, se o
navegador recusar por falta de espaço, o jogo avisa e o backup em texto continua disponível.

## v32
`EVENTS.dailyChance` 0,5 e `EVENTS.tagChance` 0,55. Respeito ganho em evento diminui conforme o respeito atual. Robô de 1 ano (músico, uma campanha): popularidade 50, respeito 45, habilidade 58.

## v47
Tudo em `js/core/config.js`.
- **`CASA`**: descanso 4 / 2 / 1 por dia (depois não rende), folga 3,4 por energia e zera o cansaço, treino 0,5 a 0,7 bruto.
- **`TOQUE`** (só tela de toque): batalha com tempo × 1,6; setas com janela × 1,5, viagem × 1,35, menos notas, sem duplas.
- **`NOTAS`**: dias até uma notificação comum vencer; propostas, faltas e avisos do sistema duram 30.
- **`MUSIC`**: `promoTeto(inf)` vai de R$ 30 mil a R$ 3 mi pela influência; acima de `promoCheia` o real rende cada vez menos; `postAlcance` 5% dos seguidores dão play num post de divulgação; `capaCelular` para em 45; `selfBeatQ`, `selfVocalQ` e `selfMixQ` (sozinho, no celular) dependem só da habilidade e têm teto baixo.
- **`SHOWS`**: `fansConv` e `fansEvento` definem quantos do público passam a seguir. O dinheiro não mudou.
- Preços do topo (roupa, carro, imóvel) em `js/data/catalog.js`. Quem já tinha paga custo e revende pelo preço que pagou.

## Marca de roupa (`BIZ.brand`)

Uma coleção a cada 30 dias. O público compra, na coleção inteira, 700 × (seguidores / 1 milhão)^0,55 peças
básicas, vezes estilo de vida, respeito, reputação da marca, buzz e preço (preço justo^1,6). Moletons e
jaquetas saem 30% disso e peças limitadas 6%. A tela mostra a estimativa antes de lançar.

## Produtora (`PROD` e `BIZ.produtora`), v49
- **`xp`**: total para cada nível. O XP vem de projeto lançado, marcos de streams, primeira compra de cada item, obra pronta e serviço aprovado. Resultado ruim não tira XP. Cada fonte paga uma vez.
- **`artistas`**: 2 por nível, teto 20. **`funcionarios`**: nível + 1. Projetos ao mesmo tempo dependem das salas.
- **`stream`** e **`show`**: as duas maiores fontes. `show.ritmo` faz quem está há mais de 90 dias sem lançar ser menos chamado, para show não virar renda parada. `show.cache` é o ajuste geral do cachê.
- **Serviços de vídeo, foto e som**: tabela em `js/data/produtora.js`; a chance semanal cresce com diretor audiovisual, estúdio audiovisual, sala comercial e serviços já entregues.
- **`falencia`**: 75 dias no vermelho abaixo de -12 mil fecha a casa.
- Caixa da produtora e dinheiro pessoal só se misturam por Colocar e Retirar.

Medir: `node tools/produtora.js [anos] [partidas] [equilibrado|audiovisual|elenco|passivo|sozinho]`. Conferir regras: `node tools/produtora_teste.js`.
Referência em 3 anos: equilibrado no nível 9 e 4º lugar; vídeo no nível 6 e 11º, com 2 ou 3 artistas; quem não faz nada fecha.

## v50: reequilíbrio depois das campanhas de 2 e 3 anos
- **Royalties**: `ECON.royaltyPerStream` de 0,008 para 0,018.
- **Eventos próprios** (`Producao.PORTE`): operação mais barata por pessoa, alcance `fãs^0,6` e preço justo crescendo mais com a popularidade. Travas em `node tools/eventos.js`.
- **Marca**: custo por peça maior (46 / 160 / 560) e cada coleção sorteia aceitação entre 0,55 e 1,2 (`dropSorte`); a tela mostra a faixa.
- **Bem-estar** (`WELL`): fama pesa mais; `ritmo*` cobra agenda cheia (compromissos recentes, open mic e batalha valem metade, caem 7% ao dia; folga corta 40%).
- **Aposta**: paga 1.500 + 6 × fãs^0,7; tira de 3% a 10% dos fãs, mais a cada repetição.
- **Valores dos acontecimentos**: `valor()` no evento fixa `ctx.v`. `EX.fama(v, força)` acompanha a influência, `EX.bolso(v)` acompanha o dinheiro.
- **Repetição**: `EVENTS.cansa` reduz o peso de quem já apareceu; eventos de rua descansam 65 dias.
- **Produtora**: começa com R$ 15 mil em caixa, `PROD.carencia` 90 dias sem aluguel, `PROD.reserva` é a quantia sugerida na tela.

## v51: YouClip (`YOUCLIP`)
- Todo clipe pronto entra sozinho (`Music.makeSong`, `clipDelivered`). Vive em `song.yc`; o canal do jogador em `S.canal`. Artistas da cena gravam conforme `npc`.
- Visualizações do dia: streams do dia × `segue` × qualidade, mais a estreia (`fas`, `pico`, `cai`) e a recomendação de clipes antigos (`cauda`).
- Anúncios: pedido com 1.000 inscritos e 1.500 horas, 5 dias de análise. Paga `rpm` por mil visualizações conforme qualidade, tema, mês e quantidade de anúncios, nunca abaixo de `rpmMin` (Musicton: R$ 18 por mil). Cai dia 21, a partir de R$ 100. Gravadora leva a mesma fatia e abate adiantamento.
- Clipe do elenco da produtora rende para a casa pela mesma fatia do contrato.
