# Imagens dos ambientes

Coloque aqui a imagem de cada lugar onde o personagem mora. Enquanto não houver imagem, o jogo mostra um espaço vazio e tudo continua funcionando.

## Como preparar a imagem

- **Formato:** WebP (mais leve) ou PNG.
- **Tamanho recomendado:** 1746 x 1334 pixels. É o dobro do espaço que ela ocupa na tela, para continuar nítida quando a pessoa ampliar. O mínimo é 873 x 667.
- **Fundo:** transparente, de preferência. Fundo preto puro também serve: o jogo mistura esse preto com o preto da tela.
- **Enquadramento:** só o quarto, centralizado, quase encostando nas bordas. Não mande a tela inteira de 1920 x 1080 com o quarto no meio, senão ele aparece pequeno.
- **Peso:** tente ficar abaixo de 500 KB por imagem.

## Nome de cada arquivo

Use letras minúsculas, sem acento e sem espaço.

| Arquivo | Chave | Onde aparece |
|---|---|---|
| `familia.webp` | `familia` | Casa da família (começo do jogo) |
| `republica.webp` | `republica` | Quarto em república |
| `kitnet.webp` | `kitnet` | Kitnets da Vila Esperança e do viaduto |
| `apto.webp` | `apto` | Aptos da Ladeira, da Caixa d'Água e da Norte |
| `apto_bom.webp` | `apto_bom` | Apto com varanda no Centro e alto padrão na Oeste |
| `loft.webp` | `loft` | Studio no Pinheiral e loft no Centro |
| `cobertura.webp` | `cobertura` | Coberturas da Oeste |
| `casa.webp` | `casa` | Casa térrea na Leste |
| `sobrado.webp` | `sobrado` | Sobrado na Sul |
| `mansao.webp` | `mansao` | Mansão com estúdio na Serra |

## Como ligar a imagem no jogo

1. Salve o arquivo nesta pasta (`assets/ambientes/`).
2. Abra `js/ui/ambiente.js` e ache a linha que começa com `const CENAS`.
3. Troque o `null` da chave pelo caminho, entre aspas. Exemplo:

   `familia: null` vira `familia: 'assets/ambientes/familia.webp'`

4. Salve e recarregue o jogo.

Pode ligar uma imagem de cada vez. Se o ambiente continuar vazio, confira se o nome do arquivo está igual ao escrito no código, inclusive a terminação (`.webp` ou `.png`).
