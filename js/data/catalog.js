/* UNDERZ — Catálogos das lojas: PicadilhaStore (roupas), Quarto Andar (imóveis),
 * MyCar (veículos) e equipamentos de home studio. As roupas com peça no avatar vêm de js/data/roupas.js.
 * ls = valor de imagem (Life Style) antes dos ganhos decrescentes.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  UZ.DATA.clothingCats = {
    camiseta: 'Camisetas e tops', praia: 'Corsets e praia', moletom: 'Moletons', jaqueta: 'Jaquetas', calca: 'Calças e bermudas', saia: 'Saias e shorts', tenis: 'Calçados',
    bone: 'Bonés e gorros', corrente: 'Correntes e lenços', relogio: 'Relógios e pulseiras', oculos: 'Óculos', bolsa: 'Bolsas e pochetes', anel: 'Brincos e anéis',
  };

  const C = (id, nome, cat, marca, price, ls, tag, cor) => ({ id, nome, cat, marca, price, ls, tag, cor });
  // Roupas antigas: só continuam à venda as que não têm peça no avatar (as outras ficam aqui para quem já comprou)
  UZ.DATA.clothes = [
    C('c01', 'Camiseta básica preta', 'camiseta', 'Feira Livre', 39, 1, 'rua', '#222'),
    C('c02', 'Camiseta estampa pichação', 'camiseta', 'Corre Wear', 89, 3, 'rua', '#e8e8e8'),
    C('c03', 'Camiseta oversized tie-dye', 'camiseta', 'Lótus Street', 149, 4, 'rua', '#7d5cff'),
    C('c04', 'Camiseta de time retrô', 'camiseta', 'Várzea FC', 179, 4, 'esporte', '#1d8f3f'),
    C('c05', 'Camiseta premium logo bordado', 'camiseta', 'Maison Garoa', 690, 8, 'luxo', '#f4f0e6'),
    C('c06', 'Camiseta grife italiana', 'camiseta', 'Vettore Milano', 2400, 12, 'luxo', '#0f0f0f'),
    C('c07', 'Moletom canguru cinza', 'moletom', 'Feira Livre', 119, 2, 'rua', '#8a8a8a'),
    C('c08', 'Moletom "Quebrada Global"', 'moletom', 'Corre Wear', 259, 5, 'rua', '#ff6f3c'),
    C('c09', 'Moletom puff print', 'moletom', 'Lótus Street', 420, 6, 'rua', '#c6ff3d'),
    C('c10', 'Hoodie edição limitada', 'moletom', 'Maison Garoa', 1450, 10, 'luxo', '#2b2b38'),
    C('c11', 'Corta-vento refletivo', 'jaqueta', 'Vapor', 320, 5, 'esporte', '#4ad3ff'),
    C('c12', 'Jaqueta jeans destroyed', 'jaqueta', 'Brechó Augusta', 180, 4, 'vintage', '#3a5a8c'),
    C('c13', 'Puffer metalizada', 'jaqueta', 'Lótus Street', 890, 8, 'rua', '#c0c0c0'),
    C('c14', 'Jaqueta de couro', 'jaqueta', 'Vettore Milano', 5800, 14, 'luxo', '#1a1210'),
    C('c15', 'Bermuda tactel', 'calca', 'Feira Livre', 59, 1, 'rua', '#333'),
    C('c16', 'Calça cargo', 'calca', 'Corre Wear', 229, 4, 'rua', '#4a4a32'),
    C('c17', 'Calça jeans baggy', 'calca', 'Brechó Augusta', 160, 3, 'vintage', '#2d4d7a'),
    C('c18', 'Calça de alfaiataria street', 'calca', 'Maison Garoa', 980, 8, 'luxo', '#111'),
    C('c19', 'Chinelo slide', 'tenis', 'Feira Livre', 49, 1, 'rua', '#000'),
    C('c20', 'Tênis de lona', 'tenis', 'Passo Firme', 159, 2, 'rua', '#fff'),
    C('c21', 'Tênis de corrida', 'tenis', 'Vapor', 499, 5, 'esporte', '#ff4d4d'),
    C('c22', 'Tênis cano alto clássico', 'tenis', 'Vapor', 899, 7, 'rua', '#e8e8e8'),
    C('c23', 'Tênis collab colecionável', 'tenis', 'Vapor x Lótus', 2300, 11, 'luxo', '#c6ff3d'),
    C('c24', 'Tênis de passarela', 'tenis', 'Vettore Milano', 13500, 15, 'luxo', '#fafafa'),
    C('c25', 'Boné aba reta', 'bone', 'Corre Wear', 89, 2, 'rua', '#111'),
    C('c26', 'Gorro canelado', 'bone', 'Feira Livre', 45, 1, 'rua', '#ff6f3c'),
    C('c27', 'Boné trucker vintage', 'bone', 'Brechó Augusta', 120, 3, 'vintage', '#6b4c2e'),
    C('c28', 'Boné monograma', 'bone', 'Maison Garoa', 780, 7, 'luxo', '#c8b27a'),
    C('c29', 'Corrente de aço', 'corrente', 'Feira Livre', 79, 2, 'rua', '#aaa'),
    C('c30', 'Corrente prata 925', 'corrente', 'Aurora Joias', 650, 6, 'luxo', '#ddd'),
    C('c31', 'Corrente cartier ouro 18k', 'corrente', 'Aurora Joias', 24000, 16, 'luxo', '#ffd23f'),
    C('c32', 'Pingente personalizado cravejado', 'corrente', 'Aurora Joias', 140000, 22, 'luxo', '#fff6b0'),
    C('c33', 'Relógio digital', 'relogio', 'Passo Firme', 129, 2, 'esporte', '#222'),
    C('c34', 'Relógio analógico de aço', 'relogio', 'Tempo Certo', 890, 6, 'luxo', '#bbb'),
    C('c35', 'Relógio suíço automático', 'relogio', 'Helvetia & Fils', 75000, 18, 'luxo', '#e2c37a'),
    C('c36', 'Relógio cravejado "gelo"', 'relogio', 'Helvetia & Fils', 480000, 24, 'luxo', '#e8f7ff'),
    C('c37', 'Óculos espelhado de camelô', 'oculos', 'Feira Livre', 35, 1, 'rua', '#4ad3ff'),
    C('c38', 'Óculos juliet', 'oculos', 'Vapor', 380, 5, 'esporte', '#ff6f3c'),
    C('c39', 'Óculos de grife', 'oculos', 'Vettore Milano', 2900, 11, 'luxo', '#111'),
    C('c40', 'Pochete transversal', 'bolsa', 'Corre Wear', 139, 3, 'rua', '#000'),
    C('c41', 'Shoulder bag refletiva', 'bolsa', 'Lótus Street', 360, 5, 'rua', '#c0c0c0'),
    C('c42', 'Bolsa de couro monograma', 'bolsa', 'Maison Garoa', 4800, 12, 'luxo', '#7a5230'),
    C('c43', 'Brinco de argola de aço', 'anel', 'Feira Livre', 30, 1, 'rua', '#aaa'),
    C('c44', 'Anel de prata', 'anel', 'Aurora Joias', 290, 4, 'luxo', '#ddd'),
    C('c45', 'Grillz de prata', 'anel', 'Aurora Joias', 2200, 9, 'luxo', '#e8e8e8'),
    C('c46', 'Grillz de ouro com pedras', 'anel', 'Aurora Joias', 58000, 17, 'luxo', '#ffd23f'),
    C('c47', 'Conjunto de tactel retrô', 'moletom', 'Várzea FC', 340, 5, 'esporte', '#1d4fbf'),
    C('c48', 'Camisa de botão floral', 'camiseta', 'Brechó Augusta', 95, 3, 'vintage', '#ff8fb1'),
    C('c49', 'Jaqueta varsity bordada', 'jaqueta', 'Corre Wear', 640, 7, 'rua', '#7a1f2b'),
    C('c50', 'Calça de couro', 'calca', 'Vettore Milano', 4300, 12, 'luxo', '#0b0b0b'),
    C('c51', 'Tênis skate surrado', 'tenis', 'Brechó Augusta', 90, 2, 'vintage', '#8a7a62'),
    C('c52', 'Bandana estampada', 'bone', 'Feira Livre', 25, 1, 'rua', '#c22'),
    C('c53', 'Moletom de banda vintage', 'moletom', 'Brechó Augusta', 210, 4, 'vintage', '#333'),
    C('c54', 'Corta-vento Picadilha 10 anos', 'jaqueta', 'Picadilha', 560, 7, 'rua', '#c6ff3d'),
  ];

  // ---------- Casas (Quarto Andar) ----------
  // nomes e legendas são do autor do jogo: não "corrigir". scene = imagem em assets/ambientes; comfort entra na linha de base do bem-estar
  // roupas = peças no guarda-roupa; vagas = carros (moto e bicicleta não ocupam); festa = convidados; clima = quanto a casa melhora a festa; studio = estúdio incluso
  UZ.DATA.homes = [
    { id: 'h_familia', scene: 'quarto', kind: 'familia', nome: 'QUARTO', rent: 0, ls: 3, comfort: 3, roupas: 16, vagas: 0, festa: 10, clima: 0, desc: 'A casa do seus pais inicial, você ainda é um fudido' },
    { id: 'h_barraco', scene: 'barraco', kind: 'aluguel', nome: 'BARRACO', rent: 650, ls: 5, comfort: 2, roupas: 20, vagas: 0, festa: 14, clima: 0, desc: 'barraco simples de 1 cômodo, cê continuas um fudido, mas com liberdade' },
    { id: 'h_kitnet', scene: 'kitnet', kind: 'aluguel', nome: 'KITNET DAORA', rent: 1300, ls: 9, comfort: 4, roupas: 35, vagas: 0, festa: 20, clima: 0, desc: 'Uma casa simples com 3 cômodos, finalmente um lugar descente' },
    { id: 'h_goma', scene: 'goma', kind: 'aluguel', nome: 'GOMA DE ARTISTA', rent: 3200, ls: 17, comfort: 6, roupas: 55, vagas: 1, festa: 35, clima: 0, desc: 'Agora você pode ter um carro, essa goma é bonita e tem uma garagem' },
    { id: 'h_foda', scene: 'foda', kind: 'aluguel', nome: 'CASA FODA', rent: 6500, ls: 25, comfort: 8, roupas: 80, vagas: 2, festa: 60, clima: 0, desc: 'Agora você pode ter 2 carros, a casa... é quase a mesma coisa, mas é FODA' },
    { id: 'h_casarao', scene: 'casarao', kind: 'aluguel', nome: 'CASARÃO', rent: 20000, ls: 33, comfort: 9, roupas: 220, vagas: 3, festa: 130, clima: 8, studio: 70, desc: 'AGORA TU VIROU PATRÃO DE VERDADE. Casa enorme, com 3 espaços pra carros, closet e um lugar onde suas festas ganharão outro sentido!' },
    { id: 'h_mansao', scene: 'mansao', kind: 'aluguel', nome: 'MANSÃO DE ARTISTA', rent: 60000, ls: 40, comfort: 10, roupas: 600, vagas: 4, festa: 200, clima: 12, studio: 80, desc: 'CARALHO! PERDEU A HUMILDADE? Essa casa tem 4 espaços pra carro, uma piscina e um closet ENORME, você finalmente alcançou o pódio.' },
  ];

  // ---------- Veículos (MyCar) ----------
  const V = (id, nome, cat, price, ls, fuel, perk) => ({ id, nome, cat, price, ls, fuel, perk });
  UZ.DATA.vehicles = [
    V('v01', 'Bicicleta urbana Pedal', 'Bicicleta', 1300, 1, 10, 'Sem tarifa de transporte'),
    V('v02', 'Patinete elétrico Zumbi', 'Elétrico leve', 3900, 2, 20, 'Sem tarifa de transporte'),
    V('v03', 'Moto 125 usada Tamura', 'Moto', 9800, 3, 90, 'Libera entregas de moto'),
    V('v04', 'Moto 160 nova Tamura', 'Moto', 19500, 5, 110, 'Libera entregas de moto'),
    V('v05', 'Hatch popular 2014 Fiorini', 'Carro', 29000, 5, 260, ''),
    V('v06', 'Hatch novo Fiorini Uno-X', 'Carro', 86000, 9, 300, ''),
    V('v07', 'Kombi reformada Volga', 'Clássico', 98000, 10, 320, 'Cara de turnê independente'),
    V('v08', 'Sedan médio Lince', 'Carro', 145000, 11, 340, ''),
    V('v09', 'Clássico restaurado Volga 78', 'Clássico', 168000, 14, 300, 'Respeito da velha guarda'),
    V('v10', 'Van de turnê Bravo', 'Utilitário', 195000, 6, 420, 'Shows rendem +8% (logística própria)'),
    V('v11', 'Jipe Kaiju Trail', 'SUV', 215000, 13, 380, ''),
    V('v12', 'SUV Lince Urban', 'SUV', 235000, 15, 380, ''),
    V('v13', 'Elétrico Zumbi Volt', 'Elétrico', 265000, 16, 120, 'Imagem moderna'),
    V('v14', 'Picape Bravo Ranch', 'Picape', 285000, 14, 450, ''),
    V('v15', 'Esportivo usado Kaiju R', 'Esportivo', 330000, 17, 480, ''),
    V('v16', 'Moto custom Fera 1200', 'Moto', 78000, 11, 180, ''),
    V('v17', 'Sedan alemão Bergmann S', 'Luxo', 460000, 19, 500, ''),
    V('v18', 'SUV luxo Bergmann X7', 'Luxo', 720000, 22, 560, ''),
    V('v19', 'Esportivo Kaiju GT', 'Esportivo', 2100000, 24, 650, ''),
    V('v20', 'Conversível Lince Spyder', 'Esportivo', 4200000, 25, 700, ''),
    V('v21', 'Supercarro Vettore Furia', 'Supercarro', 12500000, 26, 900, ''),
    V('v22', 'Moto esportiva Tamura RR', 'Moto', 120000, 13, 200, ''),
  ];

  // ---------- Equipamentos de home studio (nível 0–80) ----------
  UZ.DATA.studioGear = [
    { id: 'sg_mic', nome: 'Microfone condensador de entrada', price: 420, lvl: 12 },
    { id: 'sg_int', nome: 'Interface de áudio 2 canais', price: 590, lvl: 12 },
    { id: 'sg_fone', nome: 'Fone fechado de referência', price: 350, lvl: 8 },
    { id: 'sg_midi', nome: 'Controlador MIDI + plugins', price: 1100, lvl: 10 },
    { id: 'sg_acust', nome: 'Tratamento acústico do quarto', price: 1800, lvl: 12 },
    { id: 'sg_monit', nome: 'Par de monitores de referência', price: 4900, lvl: 12 },
    { id: 'sg_valv', nome: 'Microfone valvulado', price: 7900, lvl: 14 },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
