// v0.5: chefes de campo, a Caverna de Âmbar e seus monstros.
// Cada chefe tem um covil fixo (definido no mapa) e volta 1 hora depois de derrotado.
(function () {
  'use strict';
  const G = window.G;
  const M = (o) => Object.assign({
    def: 0, agressivo: false, visao: 0, voa: false, sombra: 0.9, ori: 0.9, passo: 9,
  }, o);

  G.RENASCER_CHEFE = 60 * 60 * 1000; // 1 hora

  // ----- itens novos (materiais da caverna) -----
  Object.assign(G.ITENS, {
    asaMorcego: { nome: 'Asa de Morcego', desc: 'Fina como papel e fria ao toque.', preco: 600 },
    candeia: { nome: 'Candeia Apagada', desc: 'A luz de um mineiro que nunca saiu da caverna.', preco: 900 },
    fragCristal: { nome: 'Fragmento de Cristal', desc: 'Brilha sozinho no escuro.', preco: 1200 },
  });

  // ----- monstros da Caverna de Âmbar -----
  Object.assign(G.MONSTROS, {
    morcego: M({ nome: 'Morcego das Grutas', nivel: 22, hp: 520, atk: [42, 54], def: 6, esq: 48, prec: 72, xp: 520, xpc: 360, vel: 3.0, atraso: 1100,
      drops: [['asaMorcego', 0.45], ['pocaoLaranja', 0.15]], agressivo: true, visao: 6, chamaAjuda: true, voa: true, sombra: 0.7, passo: 16 }),
    mineiro: M({ nome: 'Mineiro Perdido', nivel: 25, hp: 900, atk: [55, 70], def: 16, esq: 26, prec: 78, xp: 700, xpc: 480, vel: 1.6, atraso: 1500,
      drops: [['candeia', 0.4], ['moeda', 0.2], ['pedraRefino', 0.08]], agressivo: true, visao: 5, sombra: 0.9, ori: 0.94, passo: 7 }),
    cristalino: M({ nome: 'Caranguejo de Cristal', nivel: 30, hp: 1400, atk: [70, 88], def: 30, esq: 20, prec: 86, xp: 1000, xpc: 700, vel: 1.2, atraso: 1600,
      drops: [['fragCristal', 0.45], ['pocaoLaranja', 0.2]], empurra: true, sombra: 1.3, passo: 10 }),

    // ----- chefes -----
    // invoca: chama ajudantes de tempos em tempos · pisao: golpe em área com aviso no chão (dá para sair de baixo)
    reiGosma: M({ nome: 'Rei Gosma', nivel: 15, hp: 4000, atk: [30, 42], def: 10, esq: 10, prec: 60, xp: 4000, xpc: 2800, vel: 1.5, atraso: 1500,
      drops: [['coroaGosma', 0.15], ['pedraRefino', 0.6], ['pocaoLaranja', 0.8], ['gosma', 1]],
      chefe: true, agressivo: true, visao: 8, sombra: 2.4, ori: 0.9, passo: 6,
      invoca: { id: 'gosminha', n: 3, cada: 14000 }, pisao: { dano: [60, 80], raio: 2.5, cada: 9000, nome: 'Esmagão' },
      premio: [['pedraRefino', 2]] }),
    rainhaVespa: M({ nome: 'Rainha Vespa', nivel: 22, hp: 8000, atk: [50, 64], def: 12, esq: 40, prec: 80, xp: 9000, xpc: 6300, vel: 2.2, atraso: 1100,
      drops: [['brocheRainha', 0.12], ['ferraoReal', 0.1], ['mel', 1], ['pedraRefino', 0.6]],
      chefe: true, agressivo: true, visao: 8, voa: true, sombra: 1.8, passo: 14,
      invoca: { id: 'vespinha', n: 4, cada: 12000 }, pisao: { dano: [90, 120], raio: 2.5, cada: 8000, nome: 'Chuva de Ferrões' },
      premio: [['pedraRefino', 3]] }),
    colosso: M({ nome: 'Colosso de Âmbar', nivel: 30, hp: 16000, atk: [80, 100], def: 30, esq: 10, prec: 90, xp: 18000, xpc: 12600, vel: 1.0, atraso: 2000,
      drops: [['escudoColosso', 0.15], ['espadaAmbar', 0.1], ['anelAmbar', 0.1], ['ambar', 1]],
      chefe: true, agressivo: true, visao: 8, area: true, sombra: 3, ori: 0.95, passo: 5,
      invoca: { id: 'gosmaAmbar', n: 2, cada: 18000 }, pisao: { dano: [150, 200], raio: 3, cada: 8000, nome: 'Terremoto' },
      premio: [['pedraRefino', 4]] }),
    serpe: M({ nome: 'Serpe de Cristal', nivel: 40, hp: 30000, atk: [110, 140], def: 35, esq: 30, prec: 110, xp: 40000, xpc: 28000, vel: 1.6, atraso: 1500,
      drops: [['mantoCristal', 0.15], ['cajadoCristal', 0.3], ['arcoGalhada', 0.1], ['couracaPedra', 0.1], ['fragCristal', 1]],
      chefe: true, agressivo: true, visao: 9, sombra: 3, ori: 0.9, passo: 8,
      invoca: { id: 'cristalino', n: 2, cada: 20000 }, pisao: { dano: [220, 280], raio: 3, cada: 7000, nome: 'Explosão de Cristais' },
      premio: [['pedraRefino', 6]] }),
  });

  // ----- peças que só os chefes deixam cair -----
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 1, bonus: null, loja: false, duasMaos: false }, o);
  Object.assign(G.EQUIPS, {
    coroaGosma: E({ nome: 'Coroa Gelatinosa', tipo: 'cabeca', def: 2, nivel: 12, visual: 'coroa', bonus: { vit: 3, hp: 200 }, preco: 10000, cor: '#8fd662' }),
    ferraoReal: E({ nome: 'Ferrão Real', tipo: 'arma', arma: 'adagas', atk: 45, nArma: 3, nivel: 20, classes: ['sombra', 'feirante'], bonus: { agi: 3, aspd: 5 }, preco: 14000, cor: '#f2c230' }),
    brocheRainha: E({ nome: 'Broche da Rainha', tipo: 'acessorio', enc: 0, nivel: 18, bonus: { agi: 3, esq: 8 }, preco: 12000, cor: '#f2c230' }),
    escudoColosso: E({ nome: 'Escudo do Colosso', tipo: 'escudo', def: 8, nivel: 25, bonus: { vit: 3, hp: 300 }, preco: 20000, cor: '#f0a030' }),
    mantoCristal: E({ nome: 'Manto de Cristal', tipo: 'capa', def: 4, nivel: 32, bonus: { int: 3, des: 3, esq: 8 }, preco: 30000, cor: '#9fe0ff' }),
  });
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;

  // ----- cartas: monstros da caverna (1 em 1000) e chefes (1 em 100) -----
  G.CHANCE_CARTA_CHEFE = 0.01;
  G.criarCarta('morcego', 'pes', { agi: 2, vel: 5 }, '#6a5a7a');
  G.criarCarta('mineiro', 'cabeca', { def: 3, hp: 100 }, '#9fc8d8');
  G.criarCarta('cristalino', 'escudo', { def: 4, vit: 2 }, '#9fe0ff');
  G.criarCarta('reiGosma', 'acessorio', { vit: 4, hp: 200 }, '#8fd662', G.CHANCE_CARTA_CHEFE);
  G.criarCarta('rainhaVespa', 'arma', { aspd: 15, agi: 2 }, '#f2c230', G.CHANCE_CARTA_CHEFE);
  G.criarCarta('colosso', 'escudo', { def: 8, vit: 3 }, '#f0a030', G.CHANCE_CARTA_CHEFE);
  G.criarCarta('serpe', 'capa', { int: 4, des: 4, esq: 10 }, '#9fe0ff', G.CHANCE_CARTA_CHEFE);

  // peças comuns que também caem na caverna
  G.MONSTROS.morcego.drops.push(['capaPena', 0.004]);
  G.MONSTROS.mineiro.drops.push(['capacete', 0.008], ['couracaPedra', 0.004]);
  G.MONSTROS.cristalino.drops.push(['cajadoCristal', 0.006], ['escudoFerro', 0.008], ['pedraRefino', 0.1]);

  // Quanto falta para um chefe voltar (ms, 0 se já pode aparecer)
  G.faltaChefe = (p, id) => Math.max(0, ((p.chefes || {})[id] || 0) - Date.now());
  G.textoTempo = (ms) => {
    const min = Math.ceil(ms / 60000);
    return min <= 1 ? 'menos de 1 minuto' : `${min} minutos`;
  };
})();
