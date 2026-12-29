/* UNDERZ — São Paulo estilizada: zonas, pontos de interesse, empregos e bicos.
 * Coordenadas no mapa SVG (1000 x 760). Todos os locais são fictícios.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  UZ.DATA.zones = {
    norte: { nome: 'Zona Norte', cor: '#4ad3ff', desc: 'Circuitos locais, eventos de bairro e muita gente nova chegando.', label: [500, 95] },
    sul: { nome: 'Zona Sul', cor: '#ff6f3c', desc: 'Coletivos, batalhas, festas independentes e estúdios.', label: [470, 690] },
    leste: { nome: 'Zona Leste', cor: '#c6ff3d', desc: 'Batalhas, coletivos e festivais periféricos.', label: [850, 360] },
    oeste: { nome: 'Zona Oeste', cor: '#c45cff', desc: 'Produtoras, estúdios, marcas e casas de show.', label: [140, 360] },
    centro: { nome: 'Centro', cor: '#ffd23f', desc: 'Festivais, noite, networking e diversidade cultural.', label: [500, 360] },
  };

  // type -> atividades possíveis (resolvidas no World Manager)
  UZ.DATA.poiTypes = {
    praca: { nome: 'Praça', icon: 'praca' },
    estudio: { nome: 'Estúdio', icon: 'estudio' },
    casa_show: { nome: 'Casa de show', icon: 'show' },
    bar: { nome: 'Bar', icon: 'bar' },
    galpao: { nome: 'Galpão / festa', icon: 'festa' },
    parque: { nome: 'Parque', icon: 'parque' },
    escola: { nome: 'Escola de música', icon: 'escola' },
    biblioteca: { nome: 'Biblioteca', icon: 'livro' },
    cultural: { nome: 'Centro cultural', icon: 'cultural' },
    empregos: { nome: 'Central de empregos', icon: 'trampo' },
    gravadora: { nome: 'Escritório', icon: 'selo' },
    academia: { nome: 'Academia', icon: 'academia' },
    loja: { nome: 'Loja', icon: 'loja' },
    quebrada: { nome: 'Contato', icon: 'risco' },
  };

  UZ.DATA.pois = [
    // ---- Centro ----
    { id: 'p_se', nome: 'Praça do Relógio Torto', zone: 'centro', type: 'praca', x: 505, y: 345, desc: 'Ponto de encontro histórico. Batalha toda quinta.' },
    { id: 'p_galeria', nome: 'Galeria Subsolo', zone: 'centro', type: 'loja', x: 470, y: 318, desc: 'Galeria de lojas de rua: roupas, discos e tatuagem.' },
    { id: 'p_viaduto', nome: 'Baixo do Viaduto Lume', zone: 'centro', type: 'galpao', x: 545, y: 378, desc: 'Festas gratuitas e encontros de skate e rap.', cap: 400, rent: 2500 },
    { id: 'p_teatrao', nome: 'Teatro Operário', zone: 'centro', type: 'casa_show', x: 530, y: 310, tier: 3, cap: 900, rent: 14000, desc: 'Casa histórica que virou palco da cena.' },
    { id: 'p_biblio', nome: 'Biblioteca Lima Barreto', zone: 'centro', type: 'biblioteca', x: 488, y: 392, desc: 'Silêncio, internet grátis e acervo de teoria musical.' },
    { id: 'p_cat', nome: 'Central do Trampo', zone: 'centro', type: 'empregos', x: 455, y: 360, desc: 'Vagas CLT e bicos do dia.' },
    { id: 'p_casarao', nome: 'Casarão Cultural Aurora', zone: 'centro', type: 'cultural', x: 560, y: 340, desc: 'Oficinas baratas, sarau e muita gente da cena.' },
    { id: 'p_boate', nome: 'Clube Neon 22', zone: 'centro', type: 'casa_show', x: 515, y: 410, tier: 2, cap: 450, rent: 6000, desc: 'Noite eletrônica e rap às sextas.' },
    // ---- Zona Sul ----
    { id: 's_praca', nome: 'Praça da Caixa d\'Água', zone: 'sul', type: 'praca', x: 430, y: 610, desc: 'Berço de várias lendas da rima. Batalha às terças.' },
    { id: 's_estudio', nome: 'Estúdio Laje Sonora', zone: 'sul', type: 'estudio', x: 520, y: 640, studio: { q: 52, price: 180 }, desc: 'Estúdio de quebrada, preço justo, fila de espera.' },
    { id: 's_bar', nome: 'Bar do Seu Tião', zone: 'sul', type: 'bar', x: 470, y: 575, desc: 'Open mic de domingo. Cerveja barata.' },
    { id: 's_galpao', nome: 'Galpão Fundão', zone: 'sul', type: 'galpao', x: 395, y: 660, cap: 350, rent: 1800, desc: 'Festas independentes até o sol nascer.' },
    { id: 's_parque', nome: 'Parque da Represa', zone: 'sul', type: 'parque', x: 360, y: 705, desc: 'Verde, água e silêncio. Descanso grátis.' },
    { id: 's_cultural', nome: 'Sarau do Beco', zone: 'sul', type: 'cultural', x: 555, y: 595, desc: 'Poesia, rap e literatura marginal.' },
    { id: 's_contato', nome: 'Esquina do Vulgo', zone: 'sul', type: 'quebrada', x: 590, y: 680, desc: 'Lugar onde "oportunidades" aparecem. Alto risco.' },
    // ---- Zona Leste ----
    { id: 'l_praca', nome: 'Praça do Metrô Fim de Linha', zone: 'leste', type: 'praca', x: 860, y: 300, desc: 'A batalha mais lotada da cidade, aos sábados.' },
    { id: 'l_praca2', nome: 'Quadra da Vila Esperança', zone: 'leste', type: 'praca', x: 780, y: 420, desc: 'Batalha de domingo e campeonato de basquete.' },
    { id: 'l_festival', nome: 'Arena Periferia Viva', zone: 'leste', type: 'casa_show', x: 900, y: 400, tier: 4, cap: 6000, rent: 60000, desc: 'Palco de festivais periféricos.' },
    { id: 'l_estudio', nome: 'Estúdio Tijolo Baiano', zone: 'leste', type: 'estudio', x: 820, y: 360, studio: { q: 48, price: 140 }, desc: 'Barato, equipamento antigo mas honesto.' },
    { id: 'l_galpao', nome: 'Galpão Coletivo Leste', zone: 'leste', type: 'galpao', x: 720, y: 330, cap: 500, rent: 2200, desc: 'Sede de coletivos e festas de MOB.' },
    { id: 'l_academia', nome: 'Academia Ferro Velho', zone: 'leste', type: 'academia', x: 745, y: 260, desc: 'Treino barato. Saúde mental agradece.' },
    { id: 'l_parque', nome: 'Parque do Carmo Novo', zone: 'leste', type: 'parque', x: 940, y: 470, desc: 'Gramado enorme para respirar.' },
    // ---- Zona Norte ----
    { id: 'n_praca', nome: 'Praça da Ladeira', zone: 'norte', type: 'praca', x: 560, y: 160, desc: 'Batalha de quarta, público fiel do bairro.' },
    { id: 'n_bar', nome: 'Bar Esquina 13', zone: 'norte', type: 'bar', x: 440, y: 135, desc: 'Open mic na sexta e muito funk rap.' },
    { id: 'n_cultural', nome: 'Fábrica de Cultura Norte', zone: 'norte', type: 'cultural', x: 610, y: 215, desc: 'Cursos gratuitos e eventos do bairro.' },
    { id: 'n_casa', nome: 'Casa Serra Azul', zone: 'norte', type: 'casa_show', x: 500, y: 200, tier: 2, cap: 380, rent: 5000, desc: 'Casa pequena com som muito bom.' },
    { id: 'n_parque', nome: 'Horto da Serra', zone: 'norte', type: 'parque', x: 410, y: 70, desc: 'Trilhas e ar puro no pé da serra.' },
    { id: 'n_estudio', nome: 'Estúdio Garagem 9', zone: 'norte', type: 'estudio', x: 665, y: 140, studio: { q: 56, price: 220 }, desc: 'Garagem convertida com um engenheiro detalhista.' },
    // ---- Zona Oeste ----
    { id: 'o_estudio', nome: 'Estúdio Vidraça', zone: 'oeste', type: 'estudio', x: 200, y: 330, studio: { q: 78, price: 900 }, desc: 'Estúdio profissional, sala acústica, café bom.' },
    { id: 'o_estudio2', nome: 'Cápsula Records Studio', zone: 'oeste', type: 'estudio', x: 150, y: 420, studio: { q: 90, price: 2400 }, desc: 'Onde gravam os grandes. Caro e disputado.' },
    { id: 'o_casa', nome: 'Casa Ritmo Oeste', zone: 'oeste', type: 'casa_show', x: 250, y: 280, tier: 3, cap: 1100, rent: 16000, desc: 'Casa média mais desejada da cena.' },
    { id: 'o_escola', nome: 'Escola Livre de Música Pinheiral', zone: 'oeste', type: 'escola', x: 300, y: 380, desc: 'Cursos de produção, canto e teoria.' },
    { id: 'o_escrit', nome: 'Edifício das Gravadoras', zone: 'oeste', type: 'gravadora', x: 180, y: 250, desc: 'Escritórios de selos e produtoras.' },
    { id: 'o_shopping', nome: 'Rua das Marcas', zone: 'oeste', type: 'loja', x: 330, y: 300, desc: 'Lojas conceito e showrooms de streetwear.' },
    { id: 'o_club', nome: 'Club Fábrica 40', zone: 'oeste', type: 'casa_show', x: 120, y: 340, tier: 2, cap: 500, rent: 7000, desc: 'Pista lotada de quinta a sábado.' },
    { id: 'o_parque', nome: 'Parque das Corujas', zone: 'oeste', type: 'parque', x: 250, y: 450, desc: 'Praça arborizada cheia de artistas.' },
    { id: 'o_estadio', nome: 'Pavilhão Oeste Arena', zone: 'oeste', type: 'casa_show', x: 80, y: 260, tier: 5, cap: 20000, rent: 220000, desc: 'Palco dos grandes festivais.' },
  ];

  // dias fixos das batalhas semanais (0=domingo)
  UZ.DATA.weeklyBattles = [
    { poi: 's_praca', wd: 2, nome: 'Batalha da Caixa' },
    { poi: 'n_praca', wd: 3, nome: 'Batalha da Ladeira' },
    { poi: 'p_se', wd: 4, nome: 'Batalha do Relógio' },
    { poi: 'l_praca', wd: 6, nome: 'Batalha Fim de Linha' },
    { poi: 'l_praca2', wd: 0, nome: 'Batalha da Esperança' },
  ];
  UZ.DATA.weeklyOpenMics = [
    { poi: 's_bar', wd: 0, nome: 'Open mic do Tião' },
    { poi: 'n_bar', wd: 5, nome: 'Microfone Aberto 13' },
    { poi: 's_cultural', wd: 3, nome: 'Sarau do Beco' },
    { poi: 'p_casarao', wd: 1, nome: 'Segunda Aberta Aurora' },
  ];

  // ---------- Empregos CLT ----------
  // energy = barras consumidas por dia útil; stress = penalidade na linha de base do bem-estar
  UZ.DATA.jobs = [
    { id: 'j_fastfood', nome: 'Atendente de lanchonete', salario: 1720, energy: 2, stress: 5, req: {}, perk: 'Vale-refeição: custo de vida -R$ 250/mês', costCut: 250 },
    { id: 'j_mercado', nome: 'Repositor de supermercado', salario: 1810, energy: 2, stress: 4, req: {}, perk: 'Cesta básica: custo de vida -R$ 200/mês', costCut: 200 },
    { id: 'j_tele', nome: 'Operador de telemarketing (6h)', salario: 1380, energy: 1, stress: 6, req: {}, perk: 'Meio período, mas estressante' },
    { id: 'j_estoque', nome: 'Estoquista de loja', salario: 1900, energy: 2, stress: 3, req: {}, perk: '' },
    { id: 'j_barista', nome: 'Barista em cafeteria', salario: 1650, energy: 2, stress: 3, req: { life: 15 }, perk: 'Conhece gente da Oeste (+chance de contatos)', contacts: true },
    { id: 'j_vendedor', nome: 'Vendedor em loja de streetwear', salario: 1760, energy: 2, stress: 3, req: { life: 20 }, perk: '30% de desconto na PicadilhaStore', discount: 0.3 },
    { id: 'j_admin', nome: 'Auxiliar administrativo', salario: 2250, energy: 2, stress: 5, req: { skill: 0, resp: 0, study: 1 }, perk: 'Salário melhor, rotina rígida' },
    { id: 'j_meio', nome: 'Atendente meio período', salario: 1050, energy: 1, stress: 2, req: {}, perk: 'Mais tempo livre, menos dinheiro' },
    { id: 'j_som', nome: 'Técnico de som em casa de show', salario: 2400, energy: 2, stress: 3, req: { skill: 32 }, perk: 'Conhece artistas e produtores', contacts: true, music: true },
    { id: 'j_oficina', nome: 'Educador em oficina de rima', salario: 1600, energy: 1, stress: 1, req: { resp: 38, skill: 30 }, perk: 'Respeito +, meio período', music: true, respPerMonth: 1 },
    { id: 'j_motorista', nome: 'Motorista de entregas', salario: 2600, energy: 3, stress: 5, req: { vehicle: true }, perk: 'Exige veículo; paga melhor' },
    { id: 'j_designer', nome: 'Assistente de design em agência', salario: 2900, energy: 2, stress: 4, req: { life: 35, study: 3 }, perk: 'Ambiente criativo' },
  ];

  // ---------- Bicos (renda sob demanda) ----------
  UZ.DATA.gigs = [
    { id: 'g_entrega', nome: 'Entregas por aplicativo', energy: 1, pay: [45, 75], well: -1.5, needs: null },
    { id: 'g_entrega_moto', nome: 'Entregas de moto', energy: 1, pay: [70, 115], well: -1.5, needs: 'vehicle' },
    { id: 'g_panfleto', nome: 'Panfletagem no farol', energy: 1, pay: [40, 55], well: -1 },
    { id: 'g_garcom', nome: 'Garçom em festa', energy: 2, pay: [110, 170], well: -1.5, contacts: true },
    { id: 'g_carga', nome: 'Carga e descarga de evento', energy: 2, pay: [120, 180], well: -3 },
    { id: 'g_freela_beat', nome: 'Vender beat para MC iniciante', energy: 1, pay: [60, 220], well: 0, req: { skill: 30 } },
    { id: 'g_freela_mix', nome: 'Mixar som de iniciante', energy: 1, pay: [80, 260], well: 0, req: { skill: 42, studio: 30 } },
    { id: 'g_flyer', nome: 'Arte de flyer para festa', energy: 1, pay: [70, 140], well: 0, req: { life: 25 } },
    { id: 'g_seguranca', nome: 'Apoio de produção em show', energy: 2, pay: [130, 200], well: -2, contacts: true },
    { id: 'g_oficina', nome: 'Oficina de rima em escola', energy: 1, pay: [150, 300], well: 1, req: { resp: 30 } },
  ];

  // ---------- Estudos ----------
  UZ.DATA.study = [
    { id: 'st_livre', nome: 'Estudar teoria e referências (grátis)', where: 'biblioteca', price: 0, energy: 1, skill: 0.4 },
    { id: 'st_oficina', nome: 'Oficina de escrita e rima', where: 'cultural', price: 50, energy: 1, skill: 0.65 },
    { id: 'st_canto', nome: 'Aula de técnica vocal', where: 'escola', price: 140, energy: 2, skill: 1.1 },
    { id: 'st_prod', nome: 'Curso intensivo de produção musical', where: 'escola', price: 220, energy: 2, skill: 1.2, studioXp: 3 },
    { id: 'st_palco', nome: 'Workshop de presença de palco', where: 'escola', price: 180, energy: 2, skill: 1.0, stage: 1 },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
