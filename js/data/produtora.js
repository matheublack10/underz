/* UNDERZ — dados da PRODUTORA: níveis, equipamentos, estruturas, profissionais, contratos e serviços.
 * Só catálogo e texto; as contas moram em js/systems/produtora.js e os números gerais em UZ.CFG.PROD.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};
  const D = (UZ.DATA.prod = {});

  // ---------- equipamentos: um de cada; vale o melhor da categoria (os outros somam um pouco) ----------
  D.cats = {
    cap: { nome: 'Captação', icon: 'mic', ben: 'Voz gravada' }, mon: { nome: 'Monitoramento', icon: 'sound', ben: 'Voz e mix' },
    pro: { nome: 'Produção musical', icon: 'music', ben: 'Beats feitos em casa' }, com: { nome: 'Computação', icon: 'gear', ben: 'Mix e entrega' },
    av: { nome: 'Audiovisual', icon: 'camera', ben: 'Clipes e serviços' }, luz: { nome: 'Iluminação', icon: 'bolt', ben: 'Clipes e fotos' },
    pos: { nome: 'Pós-produção', icon: 'cinema', ben: 'Clipes e prazo' },
  };
  const eq = (id, cat, nome, preco, nv, q) => ({ id, cat, nome, preco, nv, q });
  D.equip = [
    eq('cap1', 'cap', 'Microfone de entrada e interface', 1800, 1, 38), eq('cap2', 'cap', 'Condensador de estúdio', 6500, 2, 55), eq('cap3', 'cap', 'Pré-amplificador valvulado', 18000, 4, 70), eq('cap4', 'cap', 'Cadeia de captação profissional', 52000, 7, 85), eq('cap5', 'cap', 'Microfones clássicos restaurados', 120000, 9, 95),
    eq('mon1', 'mon', 'Fone fechado de referência', 900, 1, 36), eq('mon2', 'mon', 'Par de monitores', 5200, 2, 56), eq('mon3', 'mon', 'Monitores de três vias', 17000, 5, 73), eq('mon4', 'mon', 'Sistema de monitoramento tratado', 58000, 8, 91),
    eq('pro1', 'pro', 'Controlador MIDI', 1400, 1, 36), eq('pro2', 'pro', 'Sampler e bateria eletrônica', 7800, 2, 55), eq('pro3', 'pro', 'Sintetizadores analógicos', 24000, 5, 73), eq('pro4', 'pro', 'Mesa de mixagem de 32 canais', 78000, 8, 91),
    eq('com1', 'com', 'Notebook e programa de gravação', 4200, 1, 40), eq('com2', 'com', 'Computador de produção', 11000, 3, 60), eq('com3', 'com', 'Estação de trabalho com backup', 32000, 6, 80), eq('com4', 'com', 'Rede de estações do estúdio', 80000, 9, 93),
    eq('av1', 'av', 'Câmera de entrada', 5500, 1, 38), eq('av2', 'av', 'Câmera de cinema compacta e lentes', 19000, 3, 58), eq('av3', 'av', 'Estabilizador e drone', 28000, 5, 72), eq('av4', 'av', 'Kit de câmera de cinema', 95000, 8, 92),
    eq('luz1', 'luz', 'Kit de refletores', 2600, 2, 42), eq('luz2', 'luz', 'Painéis de LED', 9800, 4, 64), eq('luz3', 'luz', 'Iluminação de estúdio completa', 38000, 7, 88),
    eq('pos1', 'pos', 'Computador de edição', 9500, 2, 45), eq('pos2', 'pos', 'Monitores de cor calibrados', 21000, 5, 68), eq('pos3', 'pos', 'Estação de finalização', 64000, 8, 90),
  ];

  // ---------- estrutura: max = quantas dá para construir ----------
  D.estr = [
    { id: 'cabine', nome: 'Cabine de gravação', preco: 14000, nv: 2, dias: 20, man: 260, max: 3, icon: 'mic', ben: 'Mais uma sessão de gravação por dia' },
    { id: 'sala', nome: 'Sala de produção musical', preco: 18000, nv: 2, dias: 25, man: 320, max: 5, icon: 'estudio', ben: 'Mais um projeto ao mesmo tempo' },
    { id: 'social', nome: 'Sala de socialização', preco: 12000, nv: 2, dias: 15, man: 220, max: 1, icon: 'sofa', ben: 'Elenco mais satisfeito, descansa melhor e ganha química nos SETs' },
    { id: 'foto', nome: 'Estúdio fotográfico', preco: 16000, nv: 3, dias: 20, man: 240, max: 1, icon: 'camera', ben: 'Capas e ensaios feitos em casa' },
    { id: 'ensaio', nome: 'Sala de ensaios', preco: 20000, nv: 3, dias: 25, man: 300, max: 1, icon: 'show', ben: 'Shows do elenco rendem mais fãs e cachê 8% maior' },
    { id: 'av', nome: 'Estúdio audiovisual', preco: 34000, nv: 3, dias: 35, man: 620, max: 2, icon: 'cinema', ben: 'Clipes em casa e mais um serviço ao mesmo tempo' },
    { id: 'almox', nome: 'Almoxarifado', preco: 9000, nv: 3, dias: 12, man: 120, max: 2, icon: 'loja', ben: 'Guarda mais 8 equipamentos' },
    { id: 'comercial', nome: 'Escritório comercial', preco: 26000, nv: 4, dias: 25, man: 480, max: 1, icon: 'chart', ben: 'Mais propostas de serviço, patrocínio e licenciamento' },
    { id: 'edicao', nome: 'Ilha de edição', preco: 24000, nv: 4, dias: 20, man: 340, max: 2, icon: 'news', ben: 'Clipes saem mais rápido e com acabamento melhor' },
    { id: 'reuniao', nome: 'Sala de reuniões', preco: 15000, nv: 4, dias: 15, man: 200, max: 1, icon: 'chat', ben: 'Negociações com artistas e produtoras ficam mais fáceis' },
    { id: 'camarim', nome: 'Camarim', preco: 13000, nv: 5, dias: 15, man: 180, max: 1, icon: 'star', ben: 'Shows e gravações cansam menos o elenco' },
    { id: 'admin', nome: 'Escritório administrativo', preco: 30000, nv: 5, dias: 30, man: 520, max: 1, icon: 'casa', ben: 'Cada funcionário dá conta de mais trabalho e você se desgasta menos' },
  ];

  // ---------- funcionários ----------
  D.func = {
    produtor: { nome: 'Produtor musical', icon: 'music', base: 1900, faz: 'Faz beats em casa, ajuda o elenco a evoluir e toca projetos sozinho' },
    engenheiro: { nome: 'Engenheiro de áudio', icon: 'sound', base: 1800, faz: 'Melhora a gravação e faz a mix em casa' },
    empresario: { nome: 'Empresário', icon: 'show', base: 1700, faz: 'Fecha shows para o elenco' },
    marketing: { nome: 'Diretor de marketing', icon: 'chart', base: 2000, faz: 'Cada real de divulgação rende mais' },
    video: { nome: 'Diretor audiovisual', icon: 'cinema', base: 2100, faz: 'Dirige clipes e serviços de vídeo' },
    olheiro: { nome: 'Caça-talentos', icon: 'eye', base: 1500, faz: 'Acha artistas novos e estima o potencial' },
    imprensa: { nome: 'Assessor de imprensa', icon: 'news', base: 1600, faz: 'Dá alcance aos lançamentos e segura crise' },
    executivo: { nome: 'Diretor executivo', icon: 'seta', base: 3200, faz: 'Cuida do dia a dia: treino, descanso e renovações', nv: 4 },
  };

  // ---------- cláusulas ----------
  D.aut = ['Você decide', 'Decisão dividida', 'Artista decide'];
  D.dir = ['Do artista', 'Divididos', 'Da produtora'];
  D.mul = ['Leve', 'Normal', 'Pesada'];
  D.focos = { equilibrio: 'Equilíbrio', som: 'Estúdio', palco: 'Palco', redes: 'Redes' };

  // ---------- peças audiovisuais de um projeto ----------
  D.pecas = {
    ensaio: { nome: 'Ensaio fotográfico', fora: 900, dentro: 200, dias: 4, estr: 'foto', ganho: 'Mais procura no lançamento' },
    live: { nome: 'Live session', fora: 5200, dentro: 1100, dias: 9, estr: 'av', ganho: 'Segunda onda de streams e respeito' },
    doc: { nome: 'Documentário musical', fora: 14000, dentro: 3200, dias: 20, estr: 'av', ganho: 'Respeito e fãs para o artista', grande: true },
  };

  // ---------- serviços para terceiros: base = pagamento com qualidade 50 ----------
  D.servicos = {
    clipe: { nome: 'Videoclipe', tipo: 'av', base: 5200, dias: [12, 22] }, live: { nome: 'Live session', tipo: 'av', base: 4200, dias: [8, 15] },
    show: { nome: 'Registro de apresentação', tipo: 'av', base: 3600, dias: [6, 12] }, campanha: { nome: 'Campanha audiovisual', tipo: 'av', base: 8800, dias: [14, 26] },
    ensaio: { nome: 'Ensaio fotográfico', tipo: 'foto', base: 1900, dias: [5, 9] },
    beat: { nome: 'Produção de beats', tipo: 'som', base: 2300, dias: [7, 14] }, mix: { nome: 'Mix e master de EP', tipo: 'som', base: 2700, dias: [7, 14] },
  };

  // jeito de agir de cada produtora da cena (0 a 1). Nunca aparece como número para o jogador.
  D.tend = {
    lb_concreto: { nv: 6, amb: .5, agr: .45, leal: .85, risco: .4, com: .35, art: .7, prof: .75 },
    lb_marquise: { nv: 4, amb: .35, agr: .15, leal: .8, risco: .55, com: .2, art: .95, prof: .8 },
    lb_lote7: { nv: 6, amb: .85, agr: .8, leal: .35, risco: .75, com: .8, art: .3, prof: .45 },
    lb_fabrica: { nv: 8, amb: .8, agr: .5, leal: .45, risco: .5, com: .95, art: .25, prof: .85 },
    lb_torre: { nv: 9, amb: .95, agr: .6, leal: .25, risco: .45, com: 1, art: .15, prof: .95 },
    lb_quilombo: { nv: 5, amb: .4, agr: .25, leal: .95, risco: .35, com: .25, art: .75, prof: .8 },
    pd_crialab: { nv: 2, amb: .55, agr: .55, leal: .8, risco: .6, com: .4, art: .5, prof: .5 },
    pd_eclipse: { nv: 3, amb: .6, agr: .3, leal: .5, risco: .5, com: .8, art: .35, prof: .75 },
    pd_galpao: { nv: 3, amb: .75, agr: .85, leal: .55, risco: .8, com: .6, art: .3, prof: .3 },
    pd_aurora: { nv: 2, amb: .25, agr: .1, leal: .9, risco: .25, com: .15, art: .8, prof: .7 },
    pd_vidraca: { nv: 4, amb: .55, agr: .2, leal: .6, risco: .45, com: .5, art: .85, prof: .85 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
