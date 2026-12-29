/* UNDERZ — bancos de nomes e textos (todos fictícios). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  UZ.DATA.names = {
    m: ['Lucas', 'Gabriel', 'Rafael', 'Thiago', 'Matheus', 'Bruno', 'Diego', 'Caio', 'Vinícius', 'Wesley', 'Jonathan', 'Kauã', 'Davi', 'Renan', 'Igor', 'Murilo', 'Otávio', 'Felipe', 'Erick', 'Leandro', 'Samuel', 'Anderson', 'Yuri', 'Henrique', 'Josué', 'Ruan', 'Cauê', 'Adriano', 'Márcio', 'Fábio', 'Edson', 'Reginaldo', 'Cláudio', 'Rogério', 'Sérgio', 'Washington', 'Luan', 'Nicolas', 'Breno', 'Elias'],
    f: ['Ana', 'Beatriz', 'Camila', 'Larissa', 'Juliana', 'Fernanda', 'Bianca', 'Letícia', 'Jéssica', 'Tainá', 'Yasmin', 'Raquel', 'Priscila', 'Aline', 'Daniela', 'Mariana', 'Kemilly', 'Sabrina', 'Vitória', 'Luana', 'Isadora', 'Natália', 'Thaís', 'Rebeca', 'Gisele', 'Cristiane', 'Sandra', 'Rosângela', 'Márcia', 'Eliane', 'Simone', 'Regina', 'Paula', 'Débora', 'Joyce', 'Kelly', 'Milena', 'Stephany', 'Lorena', 'Agatha'],
    n: ['Alex', 'Sam', 'Ariel', 'Dani', 'Kim', 'Jordan', 'Cris', 'Rudá', 'Noah', 'Iá'],
    sur: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Ferreira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Araújo', 'Ribeiro', 'Gomes', 'Barbosa', 'Rocha', 'Dias', 'Moreira', 'Cardoso', 'Teixeira', 'Correia', 'Mendes', 'Batista', 'Freitas', 'Pinto', 'Ramos', 'Vieira', 'Moura', 'Cavalcanti', 'Nunes', 'Monteiro', 'Lopes', 'Fonseca', 'Macedo'],
    // partes para apelidos de pessoas comuns
    apelidos: ['Neguinho', 'Baixinho', 'Magrão', 'Japa', 'Cabeça', 'Pretinha', 'Galega', 'Ruivo', 'Tchê', 'Dentinho', 'Paraíba', 'Pezão', 'Tampinha', 'Branquelo', 'Cacheada', 'Mineiro'],
  };

  // ---------- títulos de música ----------
  UZ.DATA.songWords = {
    a: ['Madrugada', 'Concreto', 'Fluxo', 'Quebrada', 'Neblina', 'Marquise', 'Asfalto', 'Laje', 'Vitral', 'Corre', 'Garoa', 'Viela', 'Sereno', 'Fumaça', 'Vidro', 'Ouro', 'Chumbo', 'Prata', 'Faixa', 'Vulto', 'Trilho', 'Ponte', 'Sinal', 'Esquina', 'Tempo', 'Céu', 'Fé', 'Saudade', 'Ressaca', 'Rota', 'Grave', 'Pulso', 'Holofote', 'Silêncio', 'Raiz', 'Muralha', 'Cicatriz', 'Miragem', 'Fronteira', 'Pressão'],
    b: ['de Domingo', 'Azul', 'na Leste', 'em Chamas', 'Sem Freio', 'do Centro', 'Interna', 'Real', 'Pesado', 'de Vidro', 'Lenta', 'Noturna', 'de Ouro', 'na Veia', 'Paulista', 'Aberta', 'Sem Volta', 'Antiga', 'Bruta', 'Leve', 'Vazia', 'do Norte', 'Oeste', 'da Sul', 'em Paz', 'Infinita', 'Diária', 'Fria', 'Quente', 'Solta'],
    solo: ['Contas', 'Disposição', 'Visão', 'Sem Pausa', 'Primeiro Lugar', 'Mãe', 'Família', 'Dois Mil e Pouco', 'Ninguém Viu', 'Plano B', 'Tá Tudo Certo', 'Corre Antes', 'Vários Dias', 'Cena', 'De Onde Eu Vim', 'Liberdade', 'Pódio', 'Teto Solar', 'Mil Graus', 'Depois das Duas', 'Mandamento', 'Dinheiro Novo', 'Velha Guarda', 'Lua Cheia', 'Cento e Dez', 'Isso é Nosso', 'Tô Chegando', 'Me Deixa', 'Saída', 'Recomeço', 'Sem Filtro', 'Respeito', 'Seus Olhos', 'Ateliê', 'Linha 3', 'CEP', 'Rádio Pirata', 'Visto', 'Domingo Cedo', 'Ruído'],
  };
  UZ.DATA.projectWords = ['Retrato Falado', 'Vista da Laje', 'Ouro de Tolo Não', 'Diário de Bordo', 'Concreto Armado', 'Antes do Sol', 'Sem Legenda', 'Cicatrizes', 'Faixa Própria', 'Céu de Cimento', 'Primeira Pessoa', 'Mapa Interno', 'Rua Sem Saída', 'Volume Um', 'Fita Crua', 'Amanhã Talvez', 'Andar de Cima', 'Ecos', 'Pele', 'Maré Alta', 'Gênese', 'Desvio', 'Tudo Nosso', 'Vigília', 'Cartografia'];

  // ---------- estilos e temas ----------
  UZ.DATA.styles = {
    boombap: { nome: 'Boom bap', bpm: [84, 94], cor: '#e0a84a' },
    trap: { nome: 'Trap', bpm: [130, 150], cor: '#c45cff' },
    drill: { nome: 'Drill', bpm: [138, 146], cor: '#4ad3ff' },
    melodico: { nome: 'Melódico / R&B', bpm: [70, 90], cor: '#ff6fa5' },
    funkrap: { nome: 'Funk rap', bpm: [128, 132], cor: '#ffd23f' },
    experimental: { nome: 'Experimental', bpm: [90, 160], cor: '#5bffb0' },
  };
  UZ.DATA.themes = {
    rua: { nome: 'Vivência de rua', hook: 0, resp: 1.0, persona: null, desc: 'Crônica do cotidiano. Respeito da cena.' },
    consciente: { nome: 'Consciente / crítica', hook: -6, resp: 1.4, persona: 'engajado', desc: 'Mensagem forte, alcance menor.' },
    festa: { nome: 'Festa / noite', hook: 9, resp: 0.6, persona: 'comercial', desc: 'Chiclete, toca em rolê.' },
    ostentacao: { nome: 'Ostentação', hook: 7, resp: 0.7, persona: 'extravagante', desc: 'Funciona se o seu Life Style sustenta.' },
    amor: { nome: 'Amor / relacionamento', hook: 6, resp: 0.8, persona: null, desc: 'Alcança público fora da bolha.' },
    introspectivo: { nome: 'Introspectivo', hook: -3, resp: 1.2, persona: 'reservado', desc: 'Fãs fiéis, crescimento lento.' },
    experimental: { nome: 'Experimental', hook: -9, resp: 1.5, persona: 'experimental', desc: 'Divide opiniões; a crítica ama.' },
    diss: { nome: 'Diss / resposta', hook: 4, resp: 1.1, persona: 'polemico', desc: 'Só faz sentido com um alvo.' },
  };

  UZ.DATA.persona = {
    polemico: { nome: 'Polêmico', cor: '#ff4d4d' },
    reservado: { nome: 'Reservado', cor: '#8fa3b8' },
    engajado: { nome: 'Engajado', cor: '#5bffb0' },
    extravagante: { nome: 'Extravagante', cor: '#ffd23f' },
    comercial: { nome: 'Comercial', cor: '#4ad3ff' },
    experimental: { nome: 'Experimental', cor: '#c45cff' },
  };

  // origens na criação de personagem
  UZ.DATA.origins = {
    batalha: { nome: 'Cria das batalhas', desc: 'Cresceu rimando na praça. Mais respeito e improviso, poucos seguidores.', skill: 8, resp: 6, fans: -100, money: 0 },
    internet: { nome: 'Nasceu na internet', desc: 'Já posta som há um tempo. Mais seguidores, menos credibilidade.', skill: 3, resp: -4, fans: 600, money: 0 },
    estudio: { nome: 'Rato de estúdio', desc: 'Sabe produzir o próprio beat. Mais habilidade, pouco dinheiro.', skill: 12, resp: 0, fans: -150, money: -300, flag: 'beatmaker' },
    trampo: { nome: 'Trabalhador', desc: 'Junta dinheiro há meses para começar. Mais grana, menos tempo de prática.', skill: 0, resp: 0, fans: -100, money: 1600 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
