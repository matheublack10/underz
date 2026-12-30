/* UNDERZ — população da cena: artistas, profissionais, gravadoras, produtoras,
 * MOBs e marcas. TODOS FICTÍCIOS. Os números (seguidores, habilidade, etc.)
 * são sorteados a cada campanha pelo Character Manager, então cada campanha
 * tem uma hierarquia diferente da cena.
 *
 * Formato do artista: 'Nome|g|estilo'  (g: m/f/n)
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  UZ.DATA.artistNames = [
    'Vulgo Sereno|m|boombap', 'Kaya Lótus|f|melodico', 'Nego Brisa|m|trap', 'Dama de Copas|f|boombap', 'MC Paçoca|m|funkrap',
    'Lil Garoa|m|trap', 'Jovem Ferrugem|m|drill', 'Bia Concreta|f|boombap', 'Zé Marquise|m|boombap', 'Duda Satélite|f|trap',
    'Kalunga Prime|m|drill', 'Rato Branco|m|experimental', 'Iara Cortês|f|melodico', 'MC Tijolinho|m|funkrap', 'Preta Lumi|f|melodico',
    'Fumaça Fina|m|boombap', 'Jaguar do Norte|m|drill', 'Neném Vândalo|m|trap', 'Sofia Sirene|f|melodico', 'DK Fluxo|m|trap',
    'Bruxa Neon|f|experimental', 'Tavinho Ventania|m|funkrap', 'Cria do Morro Azul|m|boombap', 'Lua Basalto|f|boombap', 'Vertigem MC|m|drill',
    'Caju Fantasma|m|experimental', 'Mano Gelo|m|trap', 'Nina Granito|f|drill', 'Spectro 011|n|experimental', 'Rainha Raiz|f|boombap',
    'Teco Delírio|m|trap', 'Malu Pixação|f|boombap', 'Zumbi Elétrico|m|experimental', 'MC Chapisco|m|funkrap', 'Kiara Vulcão|f|trap',
    'Gordinho Sinistro|m|drill', 'Lírio Selvagem|f|melodico', 'Ruína|n|experimental', 'Pietra Neblina|f|melodico', 'Sabiá Urbano|m|boombap',
    'Tchelo Cimento|m|boombap', 'Dandara Voltagem|f|drill', 'Vinil Rachado|m|boombap', 'MC Pitbull Manso|m|funkrap', 'Ayo Brasa|m|melodico',
    'Juju Diamante|f|trap', 'Tito Labirinto|m|experimental', 'Nanda Ruptura|f|drill', 'Gringo da Leste|m|trap', 'Paola Metrô|f|funkrap',
    'Vulto 13|m|drill', 'Kika Turbina|f|funkrap', 'Biel Asfalto|m|boombap', 'Mel de Fogo|f|melodico', 'Coruja Cinza|m|boombap',
    'Lara Ventura|f|trap', 'Zion Periférico|m|boombap', 'Moça Febre|f|trap', 'Duque Sombra|m|drill', 'Flávia Faísca|f|funkrap',
    'Kauê Cometa|m|trap', 'Dona Rima|f|boombap', 'Jota Alvorada|m|melodico', 'Sereia Torta|f|experimental', 'Lobo Solto|m|drill',
    'Ísis Trovão|f|drill', 'MC Baú|m|funkrap', 'Lumena Cristal|f|melodico', 'Ferro Velho|m|boombap', 'Tati Turbulência|f|trap',
    'Neguin Sorriso|m|melodico', 'Clara Fuligem|f|boombap', 'Pablo Polar|m|trap', 'Jade Rebelde|f|trap', 'Tremor|m|drill',
    'Íris Quebrada|f|experimental', 'Bento Bala|m|drill', 'Cecília Cicatriz|f|boombap', 'MC Fuzuê|m|funkrap', 'Yuna Eclipse|f|melodico',
    'Grilo Falante|m|boombap', 'Raíssa Relâmpago|f|funkrap', 'Sr. Retrovisor|m|boombap', 'Hana Mandacaru|f|experimental', 'Tutu Abismo|m|trap',
    'Vânia Vinil|f|boombap', 'Pretão Calmaria|m|melodico', 'Nix Ourives|n|trap', 'Leco Trem Bala|m|drill', 'Alice Avesso|f|experimental',
    'Dom Cupim|m|boombap', 'Ritinha Rocha|f|funkrap', 'Kobra Mansa|m|trap', 'Estela Estrondo|f|drill', 'Fino Trato|m|melodico',
    'Malandra Zen|f|boombap', 'Ícaro Queda|m|experimental', 'Babi Brutal|f|drill', 'Velho Nordeste|m|boombap', 'Orquídea Negra|f|melodico',
    'MC Faróis|m|funkrap', 'Zezé Zumbido|m|trap', 'Tainá Tormenta|f|drill', 'Joca Ponteiro|m|boombap', 'Rubi Periferia|f|trap',
    'Clone 47|n|experimental', 'Mina Magma|f|trap', 'Pardal Noturno|m|melodico', 'Juninho Cascalho|m|funkrap', 'Luna Lamparina|f|melodico',
    'Breu|m|drill', 'Akin Sol|m|boombap', 'Docinho Ácido|f|trap', 'Torre Fria|m|drill',
  ];

  // nomes reservados para artistas que surgem durante a campanha (revelações)
  UZ.DATA.newcomerParts = {
    pre: ['MC', 'Lil', 'Jovem', 'Vulgo', 'Mano', 'Mina', 'Neguin', 'Nêga', 'Dona', 'Sr.', 'Cria', 'Baby', ''],
    core: ['Pólvora', 'Cristal', 'Sirene', 'Pavio', 'Ladrilho', 'Quasar', 'Tufão', 'Grafite', 'Sussurro', 'Ventoinha', 'Brasa', 'Anzol', 'Mosaico', 'Faísca', 'Nevoeiro', 'Estopim', 'Fagulha', 'Bambu', 'Cobalto', 'Orvalho', 'Cometa', 'Rajada', 'Lanterna', 'Trovoada', 'Engrenagem', 'Pipa', 'Pixel', 'Tamborim', 'Sentinela', 'Aurora'],
    post: ['', '', '', '011', 'da Sul', 'da Norte', 'da Leste', 'do Centro', 'Jr', 'MC', 'Zero', 'Real'],
  };

  // MCs que aparecem apenas nas batalhas (circuito amador)
  UZ.DATA.battleMCs = [
    { nome: 'MC Esquiva', estilo: 'técnico', g: 'm' }, { nome: 'Punchline Preta', estilo: 'agressivo', g: 'f' },
    { nome: 'Saga do Grajaú Novo', estilo: 'narrativo', g: 'm' }, { nome: 'Rimadora X', estilo: 'técnico', g: 'f' },
    { nome: 'Lagartixa', estilo: 'humor', g: 'm' }, { nome: 'Navalha', estilo: 'agressivo', g: 'm' },
    { nome: 'MC Papel Picado', estilo: 'humor', g: 'm' }, { nome: 'Ventania Lírica', estilo: 'narrativo', g: 'f' },
    { nome: 'Bigode Grosso', estilo: 'agressivo', g: 'm' }, { nome: 'Tetris', estilo: 'técnico', g: 'm' },
    { nome: 'Rima Fácil', estilo: 'humor', g: 'f' }, { nome: 'Doutor Verso', estilo: 'técnico', g: 'm' },
    { nome: 'Kamikaze', estilo: 'agressivo', g: 'm' }, { nome: 'Sorriso Torto', estilo: 'humor', g: 'm' },
    { nome: 'Nêga Profecia', estilo: 'narrativo', g: 'f' }, { nome: 'Gatilho Verbal', estilo: 'agressivo', g: 'n' },
    { nome: 'Pequeno Poeta', estilo: 'narrativo', g: 'm' }, { nome: 'MC Calculadora', estilo: 'técnico', g: 'm' },
    { nome: 'Ironia Fina', estilo: 'humor', g: 'f' }, { nome: 'Tormenta Lírica', estilo: 'agressivo', g: 'f' },
  ];

  // ---------- Profissionais musicais ----------
  // role: beatmaker | videomaker | engenheiro | designer | dj | empresario
  // price: valor por beat / por clipe / por faixa mixada / por capa / por apresentação
  UZ.DATA.pros = [
    { nome: 'Kenzo Beats', g: 'm', role: 'beatmaker', skill: 38, price: 180, styles: ['trap', 'drill'], trait: 'Rápido e barato, entrega em poucos dias.' },
    { nome: 'Dona Sampler', g: 'f', role: 'beatmaker', skill: 52, price: 450, styles: ['boombap', 'experimental'], trait: 'Garimpa vinil em sebos; samples únicos.' },
    { nome: 'Thiaguinho 808', g: 'm', role: 'beatmaker', skill: 47, price: 320, styles: ['trap', 'funkrap'], trait: 'Graves que tremem o carro.' },
    { nome: 'Lia Moog', g: 'f', role: 'beatmaker', skill: 63, price: 900, styles: ['melodico', 'experimental'], trait: 'Sintetizadores e melodias de cinema.' },
    { nome: 'Grave Sujo', g: 'm', role: 'beatmaker', skill: 58, price: 700, styles: ['drill', 'trap'], trait: 'Pesado. Só trabalha com quem respeita.' , minResp: 25 },
    { nome: 'Maestro Laje', g: 'm', role: 'beatmaker', skill: 71, price: 1800, styles: ['boombap', 'melodico'], trait: 'Lenda da Sul. Escolhe a dedo.', minResp: 40 },
    { nome: 'Nuvem Roxa', g: 'n', role: 'beatmaker', skill: 79, price: 4200, styles: ['trap', 'melodico'], trait: 'Assinatura dos hits do ano.', minPop: 45 },
    { nome: 'Doutor Kick', g: 'm', role: 'beatmaker', skill: 88, price: 9000, styles: ['trap', 'drill', 'boombap'], trait: 'Produtor de platina. Agenda lotada.', minPop: 60, minResp: 45 },
    { nome: 'Sara Takes', g: 'f', role: 'videomaker', skill: 36, price: 450, trait: 'Clipe no celular com edição esperta.' },
    { nome: 'Bruno Lente', g: 'm', role: 'videomaker', skill: 50, price: 1600, trait: 'Câmera boa, roteiro simples.' },
    { nome: 'Coletivo Olho Vivo', g: 'n', role: 'videomaker', skill: 61, price: 4500, trait: 'Estética documental de quebrada.' },
    { nome: 'Vitória Frame', g: 'f', role: 'videomaker', skill: 72, price: 12000, trait: 'Direção de arte impecável.', minPop: 35 },
    { nome: 'Estúdio Cinemiragem', g: 'n', role: 'videomaker', skill: 84, price: 38000, trait: 'Produção de cinema, drones e figurino.', minPop: 55 },
    { nome: 'Ravi Contraplano', g: 'm', role: 'videomaker', skill: 92, price: 90000, trait: 'Clipes que viram assunto nacional.', minPop: 68 },
    { nome: 'Juca Mixagem', g: 'm', role: 'engenheiro', skill: 44, price: 150, trait: 'Mix honesta, prazos curtos.' },
    { nome: 'Patrícia Decibel', g: 'f', role: 'engenheiro', skill: 60, price: 420, trait: 'Vozes limpas e brilhantes.' },
    { nome: 'Max Master', g: 'm', role: 'engenheiro', skill: 74, price: 1100, trait: 'Masterização de padrão internacional.', minPop: 30 },
    { nome: 'Helena Analógica', g: 'f', role: 'engenheiro', skill: 87, price: 3200, trait: 'Mesa analógica e ouvido absoluto.', minPop: 50 },
    { nome: 'Gabi Capa', g: 'f', role: 'designer', skill: 62, price: 250, trait: 'Capas coloridas e tipografia ousada.' },
    { nome: 'Mosaico Studio', g: 'n', role: 'designer', skill: 85, price: 1500, trait: 'Identidade visual completa.' },
    { nome: 'DJ Agulha', g: 'm', role: 'dj', skill: 50, price: 200, trait: 'Scratch afiado, segura qualquer palco.' },
    { nome: 'DJ Vitrola Preta', g: 'f', role: 'dj', skill: 66, price: 600, trait: 'Conhece toda a cena; abre portas.' },
    { nome: 'DJ Tremelique', g: 'm', role: 'dj', skill: 41, price: 120, trait: 'Funk e rap até o amanhecer.' },
    { nome: 'DJ Órbita', g: 'n', role: 'dj', skill: 78, price: 2200, trait: 'Resident dos maiores festivais.', minPop: 45 },
    { nome: 'Marcela Agenda', g: 'f', role: 'empresario', skill: 55, price: 0.15, trait: 'Empresária: +convites de shows, fica com 15% dos cachês.' },
    { nome: 'Seu Romão Booking', g: 'm', role: 'empresario', skill: 70, price: 0.2, trait: 'Empresário veterano: +convites e cachês maiores, fica com 20%.', minPop: 35 },
  ];

  // ---------- Gravadoras e produtoras ----------
  // share = parte do artista nos royalties; marketing = multiplicador de alcance
  // obligation = lançamentos por ano; control = interferência criativa (0..1)
  UZ.DATA.labels = [
    { id: 'lb_concreto', nome: 'Concreto Records', kind: 'selo', vibe: 'rua', req: { pop: 30, resp: 50, skill: 45 }, advance: [6000, 18000], share: 0.5, marketing: 1.45, obligation: 2, control: 0.2, months: 18, desc: 'Selo independente respeitado. Pouca grana, muita credibilidade.' },
    { id: 'lb_marquise', nome: 'Selo Marquise', kind: 'selo', vibe: 'arte', req: { pop: 22, resp: 45, skill: 52 }, advance: [3000, 10000], share: 0.55, marketing: 1.3, obligation: 1, control: 0.1, months: 12, desc: 'Curadoria artística. Ama discos conceituais.' },
    { id: 'lb_lote7', nome: 'Lote 7 Discos', kind: 'selo', vibe: 'trap', req: { pop: 35, resp: 30, skill: 40 }, advance: [10000, 30000], share: 0.42, marketing: 1.7, obligation: 3, control: 0.35, months: 18, desc: 'Fábrica de hits de trap. Ritmo intenso de lançamentos.' },
    { id: 'lb_fabrica', nome: 'Fábrica Sonora', kind: 'gravadora', vibe: 'comercial', req: { pop: 50, resp: 40, skill: 50 }, advance: [40000, 120000], share: 0.3, marketing: 2.3, obligation: 3, control: 0.55, months: 24, desc: 'Gravadora grande. Rádio, playlists e controle sobre o repertório.' },
    { id: 'lb_torre', nome: 'Torre Music Group', kind: 'gravadora', vibe: 'comercial', req: { pop: 62, resp: 35, skill: 55 }, advance: [150000, 450000], share: 0.22, marketing: 3.0, obligation: 4, control: 0.7, months: 36, desc: 'Multinacional. Torna qualquer um famoso, mas cobra caro.' },
    { id: 'lb_quilombo', nome: 'Quilombo Fonográfico', kind: 'selo', vibe: 'consciente', req: { pop: 28, resp: 60, skill: 50 }, advance: [5000, 15000], share: 0.6, marketing: 1.35, obligation: 1, control: 0.15, months: 18, desc: 'Selo de rap consciente com distribuição nacional.' },
    { id: 'pd_crialab', nome: 'Cria Lab Produções', kind: 'produtora', vibe: 'rua', req: { pop: 14, resp: 18, skill: 24 }, advance: [0, 1500], share: 0.6, marketing: 1.15, obligation: 2, control: 0.2, months: 12, studioQ: 55, desc: 'Produtora de quebrada: banca estúdio e beat em troca de parte dos royalties.' },
    { id: 'pd_eclipse', nome: 'Eclipse Audiovisual', kind: 'produtora', vibe: 'comercial', req: { pop: 25, resp: 20, skill: 30 }, advance: [1000, 4000], share: 0.55, marketing: 1.25, obligation: 2, control: 0.3, months: 12, studioQ: 62, desc: 'Produtora focada em clipes e redes sociais.' },
    { id: 'pd_galpao', nome: 'Galpão 22 Produções', kind: 'produtora', vibe: 'trap', req: { pop: 20, resp: 22, skill: 30 }, advance: [500, 3000], share: 0.55, marketing: 1.2, obligation: 3, control: 0.25, months: 12, studioQ: 58, desc: 'Estúdio próprio aberto 24h. Exige constância.' },
    { id: 'pd_aurora', nome: 'Aurora Cultural', kind: 'produtora', vibe: 'consciente', req: { pop: 12, resp: 30, skill: 28 }, advance: [0, 1000], share: 0.65, marketing: 1.1, obligation: 1, control: 0.1, months: 12, studioQ: 52, desc: 'Produtora ligada a centros culturais e editais.' },
    { id: 'pd_vidraca', nome: 'Vidraça Produções', kind: 'produtora', vibe: 'arte', req: { pop: 30, resp: 35, skill: 45 }, advance: [3000, 8000], share: 0.5, marketing: 1.3, obligation: 2, control: 0.2, months: 18, studioQ: 78, desc: 'Braço de produção do Estúdio Vidraça.' },
  ];

  // ---------- MOBs (coletivos) ----------
  UZ.DATA.mobs = [
    { id: 'mb_ladeira', nome: 'Ladeira Crew', zone: 'norte', vibe: 'rua', req: { pop: 10, resp: 20 }, desc: 'Família da Ladeira, batalha e boom bap.' },
    { id: 'mb_fimdelinha', nome: 'Fim de Linha Gang', zone: 'leste', vibe: 'trap', req: { pop: 18, resp: 15 }, desc: 'Trap da Leste, festas e muita autoestima.' },
    { id: 'mb_caixa', nome: 'Caixa d\'Água MOB', zone: 'sul', vibe: 'rua', req: { pop: 15, resp: 30 }, desc: 'Coletivo histórico da Sul.' },
    { id: 'mb_sirene', nome: 'Sirene Coletivo', zone: 'centro', vibe: 'consciente', req: { pop: 12, resp: 35 }, desc: 'Arte e política no Centro.' },
    { id: 'mb_vidro', nome: 'Vidro Fosco', zone: 'oeste', vibe: 'arte', req: { pop: 20, resp: 30 }, desc: 'Experimental, estética de galeria.' },
    { id: 'mb_drillzone', nome: 'Zona Fria', zone: 'leste', vibe: 'drill', req: { pop: 20, resp: 20 }, desc: 'Drill pesado e fama de encrenca.' },
    { id: 'mb_mel', nome: 'Mel & Veneno', zone: 'oeste', vibe: 'comercial', req: { pop: 30, resp: 15 }, desc: 'R&B e pop urbano, muito engajamento.' },
    { id: 'mb_garoa', nome: 'Garoa Fina Sociedade', zone: 'centro', vibe: 'rua', req: { pop: 25, resp: 40 }, desc: 'Veteranos respeitados do Centro.' },
    { id: 'mb_baile', nome: 'Baile do Concreto', zone: 'norte', vibe: 'festa', req: { pop: 12, resp: 10 }, desc: 'Funk rap e festa todo fim de semana.' },
    { id: 'mb_tijolo', nome: 'Tijolo Baiano Records', zone: 'leste', vibe: 'rua', req: { pop: 8, resp: 15 }, desc: 'Coletivo aberto para quem tá começando.' },
    { id: 'mb_neon', nome: 'Neon Sujo', zone: 'centro', vibe: 'trap', req: { pop: 28, resp: 20 }, desc: 'Trap noturno, roupas caras, polêmicas.' },
    { id: 'mb_raiz', nome: 'Raiz Forte', zone: 'sul', vibe: 'consciente', req: { pop: 10, resp: 28 }, desc: 'Sarau, oficinas e rap de mensagem.' },
    { id: 'mb_orbita', nome: 'Órbita 11', zone: 'oeste', vibe: 'comercial', req: { pop: 40, resp: 25 }, desc: 'A MOB dos números grandes.' },
    { id: 'mb_vulto', nome: 'Vultos da Serra', zone: 'norte', vibe: 'drill', req: { pop: 15, resp: 22 }, desc: 'Drill da Norte, sombrio e técnico.' },
    { id: 'mb_maré', nome: 'Maré Alta', zone: 'sul', vibe: 'festa', req: { pop: 14, resp: 14 }, desc: 'Festa na represa e funk melódico.' },
    { id: 'mb_labirinto', nome: 'Labirinto Lab', zone: 'centro', vibe: 'arte', req: { pop: 16, resp: 32 }, desc: 'Laboratório de som estranho e bonito.' },
  ];

  // ---------- Marcas (publicidade) ----------
  // vibe: com quem a marca combina; conflict: temas/personas que geram crítica
  UZ.DATA.brands = [
    { id: 'br_corre', nome: 'Corre Wear', seg: 'Streetwear', req: { pop: 25, resp: 30, life: 30 }, fee: 500, vibe: 'rua', conflict: [] },
    { id: 'br_lotus', nome: 'Lótus Street', seg: 'Streetwear', req: { pop: 40, resp: 30, life: 55 }, fee: 800, vibe: 'rua', conflict: [] },
    { id: 'br_vapor', nome: 'Vapor Sneakers', seg: 'Tênis', req: { pop: 50, resp: 35, life: 60 }, fee: 2500, vibe: 'esporte', conflict: [] },
    { id: 'br_gelo', nome: 'Gelo Energético', seg: 'Bebida', req: { pop: 35, resp: 10, life: 35 }, fee: 1200, vibe: 'festa', conflict: ['consciente'] },
    { id: 'br_burgao', nome: 'Burgão Lanches', seg: 'Fast-food', req: { pop: 45, resp: 0, life: 20 }, fee: 3000, vibe: 'comercial', conflict: ['consciente', 'experimental'] },
    { id: 'br_pague', nome: 'PagueJá Banco Digital', seg: 'Fintech', req: { pop: 55, resp: 30, life: 40 }, fee: 6000, vibe: 'comercial', conflict: ['consciente'] },
    { id: 'br_aurora', nome: 'Aurora Joias', seg: 'Joalheria', req: { pop: 45, resp: 25, life: 70 }, fee: 4000, vibe: 'ostentacao', conflict: ['consciente'] },
    { id: 'br_maison', nome: 'Maison Garoa', seg: 'Moda de luxo', req: { pop: 60, resp: 40, life: 78 }, fee: 12000, vibe: 'ostentacao', conflict: [] },
    { id: 'br_pinheiral', nome: 'Escola Pinheiral', seg: 'Educação', req: { pop: 30, resp: 50, life: 10 }, fee: 900, vibe: 'consciente', conflict: [] },
    { id: 'br_kaiju', nome: 'Kaiju Motors', seg: 'Automóveis', req: { pop: 65, resp: 40, life: 70 }, fee: 20000, vibe: 'comercial', conflict: [] },
    { id: 'br_zap', nome: 'Operadora Sinal+', seg: 'Telefonia', req: { pop: 70, resp: 35, life: 45 }, fee: 35000, vibe: 'comercial', conflict: ['experimental'] },
  ];

  // venues usados como palco para convites de show (por tier)
  UZ.DATA.awardsName = 'Prêmio Underz da Cena';
})(typeof window !== 'undefined' ? window : globalThis);
