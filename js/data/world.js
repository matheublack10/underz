/* UNDERZ — São Paulo estilizada: zonas, pontos de interesse, empregos e bicos.
 * A posição no mapa (x, y) vem de js/data/mapa.js. Os locais com real: true existem
 * de verdade (preço, lotação e agenda são do jogo); os outros são fictícios.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  UZ.DATA.zones = {
    norte: { nome: 'Zona Norte', cor: '#4ad3ff', desc: 'Circuitos locais, eventos de bairro e muita gente nova chegando.' },
    sul: { nome: 'Zona Sul', cor: '#ff6f3c', desc: 'Coletivos, batalhas, festas independentes e estúdios.' },
    leste: { nome: 'Zona Leste', cor: '#c6ff3d', desc: 'Batalhas, coletivos e festivais periféricos.' },
    oeste: { nome: 'Zona Oeste', cor: '#c45cff', desc: 'Produtoras, estúdios, marcas e casas de show.' },
    centro: { nome: 'Centro', cor: '#ffd23f', desc: 'Festivais, noite, networking e diversidade cultural.' },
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
    rua: { nome: 'Rua de rolê', icon: 'cidade' },
    vale: { nome: 'Espaço aberto', icon: 'show' },
    galeria: { nome: 'Galeria', icon: 'loja' },
  };

  UZ.DATA.pois = [
    // ---- Centro ----
    { id: 'p_se', nome: 'Praça do Relógio Torto', zone: 'centro', type: 'praca', desc: 'Ponto de encontro histórico. Batalha toda quinta.' },
    { id: 'p_galeria', nome: 'Galeria Subsolo', zone: 'centro', type: 'loja', desc: 'Galeria de lojas de rua: roupas, discos e tatuagem.' },
    { id: 'p_viaduto', nome: 'Baixo do Viaduto Lume', zone: 'centro', type: 'galpao', desc: 'Festas gratuitas e encontros de skate e rap.', cap: 400, rent: 2500 },
    { id: 'p_teatrao', nome: 'Teatro Operário', zone: 'centro', type: 'casa_show', tier: 3, cap: 900, rent: 14000, desc: 'Casa histórica que virou palco da cena.' },
    { id: 'p_biblio', nome: 'Biblioteca Lima Barreto', zone: 'centro', type: 'biblioteca', desc: 'Silêncio, internet grátis e acervo de teoria musical.' },
    { id: 'p_cat', nome: 'Central do Trampo', zone: 'centro', type: 'empregos', desc: 'Vagas CLT e bicos do dia.' },
    { id: 'p_casarao', nome: 'Casarão Cultural Aurora', zone: 'centro', type: 'cultural', desc: 'Oficinas baratas, sarau e muita gente da cena.' },
    { id: 'p_boate', nome: 'Clube Neon 22', zone: 'centro', type: 'casa_show', tier: 2, cap: 450, rent: 6000, desc: 'Noite eletrônica e rap às sextas.' },
    // ---- Zona Sul ----
    { id: 's_praca', nome: 'Praça da Caixa d\'Água', zone: 'sul', type: 'praca', desc: 'Berço de várias lendas da rima. Batalha às terças.' },
    { id: 's_estudio', nome: 'Estúdio Laje Sonora', zone: 'sul', type: 'estudio', studio: { q: 52, price: 180 }, desc: 'Estúdio de quebrada, preço justo, fila de espera.' },
    { id: 's_bar', nome: 'Bar do Seu Tião', zone: 'sul', type: 'bar', cap: 80, rent: 300, desc: 'Open mic de domingo. Cerveja barata.' },
    { id: 's_galpao', nome: 'Galpão Fundão', zone: 'sul', type: 'galpao', cap: 350, rent: 1800, desc: 'Festas independentes até o sol nascer.' },
    { id: 's_parque', nome: 'Parque da Represa', zone: 'sul', type: 'parque', desc: 'Verde, água e silêncio. Descanso grátis.' },
    { id: 's_cultural', nome: 'Sarau do Beco', zone: 'sul', type: 'cultural', desc: 'Poesia, rap e literatura marginal.' },
    { id: 's_contato', nome: 'Esquina do Vulgo', zone: 'sul', type: 'quebrada', desc: 'Lugar onde "oportunidades" aparecem. Alto risco.' },
    // ---- Zona Leste ----
    { id: 'l_praca', nome: 'Praça do Metrô Fim de Linha', zone: 'leste', type: 'praca', desc: 'A batalha mais lotada da cidade, aos sábados.' },
    { id: 'l_praca2', nome: 'Quadra da Vila Esperança', zone: 'leste', type: 'praca', desc: 'Batalha de domingo e campeonato de basquete.' },
    { id: 'l_festival', nome: 'Arena Periferia Viva', zone: 'leste', type: 'casa_show', tier: 4, cap: 6000, rent: 60000, desc: 'Palco de festivais periféricos.' },
    { id: 'l_estudio', nome: 'Estúdio Tijolo Baiano', zone: 'leste', type: 'estudio', studio: { q: 48, price: 140 }, desc: 'Barato, equipamento antigo mas honesto.' },
    { id: 'l_galpao', nome: 'Galpão Coletivo Leste', zone: 'leste', type: 'galpao', cap: 500, rent: 2200, desc: 'Sede de coletivos e festas de MOB.' },
    { id: 'l_academia', nome: 'Academia Ferro Velho', zone: 'leste', type: 'academia', desc: 'Treino barato. Saúde mental agradece.' },
    { id: 'l_parque', nome: 'Parque do Carmo Novo', zone: 'leste', type: 'parque', desc: 'Gramado enorme para respirar.' },
    // ---- Zona Norte ----
    { id: 'n_praca', nome: 'Praça da Ladeira', zone: 'norte', type: 'praca', desc: 'Batalha de quarta, público fiel do bairro.' },
    { id: 'n_bar', nome: 'Bar Esquina 13', zone: 'norte', type: 'bar', cap: 120, rent: 500, desc: 'Open mic na sexta e muito funk rap.' },
    { id: 'n_cultural', nome: 'Fábrica de Cultura Norte', zone: 'norte', type: 'cultural', desc: 'Cursos gratuitos e eventos do bairro.' },
    { id: 'n_casa', nome: 'Casa Serra Azul', zone: 'norte', type: 'casa_show', tier: 2, cap: 380, rent: 5000, desc: 'Casa pequena com som muito bom.' },
    { id: 'n_parque', nome: 'Horto da Serra', zone: 'norte', type: 'parque', desc: 'Trilhas e ar puro no pé da serra.' },
    { id: 'n_estudio', nome: 'Estúdio Garagem 9', zone: 'norte', type: 'estudio', studio: { q: 56, price: 220 }, desc: 'Garagem convertida com um engenheiro detalhista.' },
    // ---- Zona Oeste ----
    { id: 'o_estudio', nome: 'Estúdio Vidraça', zone: 'oeste', type: 'estudio', studio: { q: 78, price: 900 }, desc: 'Estúdio profissional, sala acústica, café bom.' },
    { id: 'o_estudio2', nome: 'Cápsula Records Studio', zone: 'oeste', type: 'estudio', studio: { q: 90, price: 2400 }, desc: 'Onde gravam os grandes. Caro e disputado.' },
    { id: 'o_casa', nome: 'Casa Ritmo Oeste', zone: 'oeste', type: 'casa_show', tier: 3, cap: 1100, rent: 16000, desc: 'Casa média mais desejada da cena.' },
    { id: 'o_escola', nome: 'Escola Livre de Música Pinheiral', zone: 'oeste', type: 'escola', desc: 'Cursos de produção, canto e teoria.' },
    { id: 'o_escrit', nome: 'Edifício das Gravadoras', zone: 'oeste', type: 'gravadora', desc: 'Escritórios de selos e produtoras.' },
    { id: 'o_shopping', nome: 'Rua das Marcas', zone: 'oeste', type: 'loja', desc: 'Lojas conceito e showrooms de streetwear.' },
    { id: 'o_club', nome: 'Club Fábrica 40', zone: 'oeste', type: 'casa_show', tier: 2, cap: 500, rent: 7000, desc: 'Pista lotada de quinta a sábado.' },
    { id: 'o_parque', nome: 'Parque das Corujas', zone: 'oeste', type: 'parque', desc: 'Praça arborizada cheia de artistas.' },
    { id: 'o_estadio', nome: 'Pavilhão Oeste Arena', zone: 'oeste', type: 'casa_show', tier: 5, cap: 20000, rent: 220000, desc: 'Palco dos grandes festivais.' },
  ];

  // ---- Rolês reais de São Paulo ----
  UZ.DATA.pois.push(
    { id: 'p_vale', nome: 'Vale do Anhangabaú', zone: 'centro', type: 'vale', real: true, desc: 'O chão mais famoso do Centro. Palco da Virada Cultural e de roda de rima debaixo do viaduto.' },
    { id: 'p_joia', nome: 'Cine Joia', zone: 'centro', type: 'casa_show', real: true, tier: 3, cap: 1200, rent: 18000, desc: 'Cinema antigo da Liberdade que virou casa de show.' },
    { id: 'p_rock', nome: 'Galeria do Rock', zone: 'centro', type: 'galeria', real: true, desc: 'Andares de disco, tênis, camiseta e tatuagem. A cena se cruza na escada.' },
    { id: 'p_roosevelt', nome: 'Praça Roosevelt', zone: 'centro', type: 'praca', real: true, desc: 'Skate, teatro, bar em volta e roda de rima no concreto.' },
    { id: 'p_augusta', nome: 'Rua Augusta', zone: 'centro', type: 'rua', real: true, desc: 'Uma balada atrás da outra. A noite começa na calçada e ninguém sabe onde termina.' },
    { id: 'p_ccsp', nome: 'Centro Cultural São Paulo', zone: 'centro', type: 'cultural', real: true, desc: 'Ensaio de dança no corredor, biblioteca, shows e oficinas do lado do metrô Vergueiro.' },
    { id: 's_vibra', nome: 'Vibra São Paulo', zone: 'sul', type: 'casa_show', real: true, tier: 4, cap: 7000, rent: 70000, desc: 'Palco das grandes turnês na Zona Sul.' },
    { id: 's_tokio', nome: 'Tokio Marine Hall', zone: 'sul', type: 'casa_show', real: true, tier: 4, cap: 4000, rent: 48000, desc: 'Casa grande de Santo Amaro, pista cheia em noite de rap.' },
    { id: 's_interlagos', nome: 'Autódromo de Interlagos', zone: 'sul', type: 'casa_show', real: true, tier: 5, cap: 60000, desc: 'Onde a cidade recebe os maiores festivais do país.' },
    { id: 's_santacruz', nome: 'Metrô Santa Cruz', zone: 'sul', type: 'praca', real: true, desc: 'A calçada que formou gerações de MCs. Batalha toda segunda.' },
    { id: 's_anarosa', nome: 'Largo Ana Rosa', zone: 'sul', type: 'praca', real: true, desc: 'Do lado do metrô. Batalha toda quinta, sempre lotada.' },
    { id: 's_ibira', nome: 'Parque Ibirapuera', zone: 'sul', type: 'parque', real: true, desc: 'O parque da cidade inteira: marquise, lago e gente de todo canto.' },
    { id: 's_mboi', nome: 'Casa de Cultura M\'Boi Mirim', zone: 'sul', type: 'cultural', real: true, desc: 'Oficinas, samba, rap e sarau no Jardim São Luís.' },
    { id: 'l_quimica', nome: 'Neo Química Arena', zone: 'leste', type: 'casa_show', real: true, tier: 5, cap: 48000, desc: 'O estádio de Itaquera. Show aqui é para quem chegou lá.' },
    { id: 'l_penha', nome: 'Centro Cultural da Penha', zone: 'leste', type: 'cultural', real: true, desc: 'Teatro, biblioteca e estúdio público na Zona Leste.' },
    { id: 'l_tiradentes', nome: 'Centro Cultural Cidade Tiradentes', zone: 'leste', type: 'cultural', real: true, desc: 'Cinema, oficinas e palco no extremo leste.' },
    { id: 'n_ccj', nome: 'Centro Cultural da Juventude', zone: 'norte', type: 'cultural', real: true, desc: 'O CCJ da Cachoeirinha: oficinas grátis, estúdio e shows de rap.' },
    { id: 'n_anhembi', nome: 'Sambódromo do Anhembi', zone: 'norte', type: 'casa_show', real: true, tier: 5, cap: 30000, desc: 'Do carnaval aos festivais, a avenida vira plateia.' },
    { id: 'o_meretriz', nome: 'Meretriz', zone: 'oeste', type: 'rua', real: true, desc: 'Rua de bares perto do metrô Faria Lima. Tem o bar principal, mas o rolê é a rua inteira, com gente na calçada até de manhã.' },
    { id: 'o_natura', nome: 'Casa Natura Musical', zone: 'oeste', type: 'casa_show', real: true, tier: 3, cap: 700, rent: 12000, desc: 'Casa de Pinheiros que abre espaço para som novo.' },
    { id: 'o_carioca', nome: 'Carioca Club', zone: 'oeste', type: 'casa_show', real: true, tier: 3, cap: 1200, rent: 15000, desc: 'Pista clássica de Pinheiros: rap, samba e baile.' },
    { id: 'o_audio', nome: 'Audio', zone: 'oeste', type: 'casa_show', real: true, tier: 3, cap: 3000, rent: 35000, desc: 'Barra Funda. Rap e trap até de madrugada.' },
    { id: 'o_unimed', nome: 'Espaço Unimed', zone: 'oeste', type: 'casa_show', real: true, tier: 4, cap: 8000, rent: 80000, desc: 'Um dos maiores palcos fechados da cidade, na Barra Funda.' },
    { id: 'o_dedge', nome: 'D-Edge', zone: 'oeste', type: 'casa_show', real: true, tier: 2, cap: 500, rent: 9000, desc: 'Balada de luz no teto e grave no peito, na Barra Funda.' },
    { id: 'o_sesc', nome: 'Sesc Pompeia', zone: 'oeste', type: 'cultural', real: true, desc: 'Fábrica que virou centro cultural. Shows, oficinas e exposições.' },
  );
  UZ.DATA.pois.forEach((p) => { [p.x, p.y] = UZ.DATA.mapa.lugares[p.id]; });

  // dias fixos das batalhas semanais (0=domingo)
  UZ.DATA.weeklyBattles = [
    { poi: 's_praca', wd: 2, nome: 'Batalha da Caixa' },
    { poi: 'n_praca', wd: 3, nome: 'Batalha da Ladeira' },
    { poi: 'p_se', wd: 4, nome: 'Batalha do Relógio' },
    { poi: 'l_praca', wd: 6, nome: 'Batalha Fim de Linha' },
    { poi: 'l_praca2', wd: 0, nome: 'Batalha da Esperança' },
    { poi: 's_santacruz', wd: 1, nome: 'Batalha do Santa Cruz', real: true },
    { poi: 's_anarosa', wd: 4, nome: 'Batalha do Ana Rosa', real: true },
  ];
  // rolê de rua: entrada livre. wd = dias em que pode rolar, ch = chance
  UZ.DATA.roleRua = [
    { poi: 'o_meretriz', wd: [4, 5, 6], ch: 0.6, nomes: ['Noite na Meretriz', 'Esquenta na Meretriz', 'After na Meretriz'] },
    { poi: 'p_augusta', wd: [5, 6], ch: 0.45, nomes: ['Noite na Augusta', 'Augusta de ponta a ponta'] },
    { poi: 'p_roosevelt', wd: [5, 0], ch: 0.35, nomes: ['Roda na Roosevelt', 'Som na Roosevelt'] },
    { poi: 'p_vale', wd: [6, 0], ch: 0.3, nomes: ['Baile no Vale', 'Roda no Anhangabaú'] },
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
