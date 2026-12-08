// Dados do jogo: itens, monstros, atributos, fórmulas e salvamento.
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  G.NOME = 'Reinos de Elúria';
  G.VERSAO = '0.2';

  // cura: HP recuperado ao usar
  G.ITENS = {
    pocao: { nome: 'Poção Vermelha', desc: 'Recupera 50 de HP.', usavel: true, cura: 50 },
    pocaoLaranja: { nome: 'Poção Laranja', desc: 'Recupera 120 de HP.', usavel: true, cura: 120 },
    cenoura: { nome: 'Cenoura', desc: 'Crocante. Recupera 20 de HP.', usavel: true, cura: 20 },
    mel: { nome: 'Mel', desc: 'Doce e energético. Recupera 70 de HP.', usavel: true, cura: 70 },
    gosma: { nome: 'Gosma Pegajosa', desc: 'Material grudento deixado pelas Gosminhas.' },
    chifre: { nome: 'Chifre Pequeno', desc: 'Chifre de uma Lebrinha-de-Chifre.' },
    esporo: { nome: 'Esporo Saltitante', desc: 'Um esporo que ainda pula sozinho.' },
    casca: { nome: 'Casca de Besouro', desc: 'Leve e muito dura.' },
    pelo: { nome: 'Pelo de Lobo', desc: 'Pelo cinzento e macio do Lobo da Campina.' },
    ferrao: { nome: 'Ferrão', desc: 'Pontudo. Cuidado ao guardar.' },
    galho: { nome: 'Galho Seco', desc: 'Pedaço de um Toquinho distraído.' },
    poFada: { nome: 'Pó de Fada', desc: 'Brilha no escuro e faz espirrar.' },
    teia: { nome: 'Teia', desc: 'Fios fortes de Aranha-Musgo.' },
    musgo: { nome: 'Musgo', desc: 'Úmido e cheiroso.' },
    galhada: { nome: 'Galhada', desc: 'Chifre ramificado de um Cervo Ancião.' },
    placa: { nome: 'Placa de Pedra', desc: 'Pedaço da couraça de um Tatu-Pedra.' },
    ambar: { nome: 'Âmbar Bruto', desc: 'Resina dourada endurecida.' },
    pena: { nome: 'Pena Negra', desc: 'Pena brilhante de Corvo Ladrão.' },
    nucleo: { nome: 'Núcleo de Pedra', desc: 'Ainda pulsa com uma luz azul.' },
    moeda: { nome: 'Moeda Antiga', desc: 'Moeda de um reino esquecido.' },
  };

  // atk: [mín, máx] · esq: esquiva · prec: precisão · vel: casas/s · atraso: ms entre ataques
  // visao: alcance de agressividade · voa: flutua acima do chão · passo: ritmo da animação
  // Comportamentos: foge, empurra, chamaAjuda, disfarce, lentidao, divide, ladrao, area
  const M = (o) => Object.assign({
    def: 0, agressivo: false, visao: 0, voa: false, sombra: 0.9, ori: 0.9, passo: 9,
  }, o);
  G.MONSTROS = {
    // Campina de Valdora
    gosminha: M({ nome: 'Gosminha', nivel: 1, hp: 30, atk: [3, 5], esq: 2, prec: 8, xp: 12, xpc: 8, vel: 1.4, atraso: 1700,
      drops: [['gosma', 0.6], ['pocao', 0.12]], ori: 0.88, passo: 8 }),
    lebrinha: M({ nome: 'Lebrinha-de-Chifre', nivel: 2, hp: 40, atk: [4, 6], esq: 6, prec: 10, xp: 16, xpc: 11, vel: 2.2, atraso: 1500,
      drops: [['chifre', 0.45], ['cenoura', 0.3]], foge: true, sombra: 0.8, passo: 12 }),
    cogumelo: M({ nome: 'Cogumelo Saltador', nivel: 3, hp: 60, atk: [6, 9], def: 2, esq: 5, prec: 14, xp: 28, xpc: 20, vel: 1.2, atraso: 1600,
      drops: [['esporo', 0.5], ['pocao', 0.15]], sombra: 0.85, ori: 0.92 }),
    besouro: M({ nome: 'Besouro Rolador', nivel: 5, hp: 95, atk: [9, 13], def: 6, esq: 6, prec: 20, xp: 48, xpc: 32, vel: 1.1, atraso: 1700,
      drops: [['casca', 0.45], ['pocao', 0.15]], empurra: true, sombra: 1.1, passo: 10 }),
    lobo: M({ nome: 'Lobo da Campina', nivel: 7, hp: 135, atk: [13, 18], def: 4, esq: 16, prec: 28, xp: 75, xpc: 50, vel: 2.4, atraso: 1300,
      drops: [['pelo', 0.45], ['pocao', 0.2]], agressivo: true, visao: 5, chamaAjuda: true, sombra: 1.4, ori: 0.93, passo: 13 }),
    // Bosque Sussurrante
    vespinha: M({ nome: 'Vespinha', nivel: 6, hp: 85, atk: [10, 14], def: 2, esq: 22, prec: 26, xp: 60, xpc: 42, vel: 2.0, atraso: 1200,
      drops: [['ferrao', 0.45], ['mel', 0.2]], chamaAjuda: true, voa: true, sombra: 0.6, passo: 14 }),
    toquinho: M({ nome: 'Toquinho', nivel: 8, hp: 170, atk: [15, 20], def: 8, esq: 6, prec: 30, xp: 95, xpc: 65, vel: 1.0, atraso: 1800,
      drops: [['galho', 0.55], ['pocao', 0.15]], disfarce: true, sombra: 1.1, ori: 0.94, passo: 8 }),
    fada: M({ nome: 'Fada Travessa', nivel: 10, hp: 150, atk: [16, 22], def: 3, esq: 45, prec: 40, xp: 130, xpc: 90, vel: 2.8, atraso: 1200,
      drops: [['poFada', 0.4], ['pocaoLaranja', 0.08]], voa: true, sombra: 0.6, passo: 6 }),
    aranha: M({ nome: 'Aranha-Musgo', nivel: 12, hp: 260, atk: [22, 30], def: 8, esq: 22, prec: 46, xp: 190, xpc: 130, vel: 2.0, atraso: 1400,
      drops: [['teia', 0.45], ['musgo', 0.3]], agressivo: true, visao: 5, lentidao: true, sombra: 1.4, ori: 0.85, passo: 14 }),
    cervo: M({ nome: 'Cervo Ancião', nivel: 14, hp: 420, atk: [30, 40], def: 10, esq: 18, prec: 50, xp: 260, xpc: 180, vel: 1.6, atraso: 1700,
      drops: [['galhada', 0.35], ['pocaoLaranja', 0.2]], sombra: 1.6, ori: 0.95, passo: 10 }),
    // Colinas de Âmbar
    tatu: M({ nome: 'Tatu-Pedra', nivel: 12, hp: 300, atk: [20, 26], def: 18, esq: 10, prec: 44, xp: 200, xpc: 140, vel: 1.0, atraso: 1700,
      drops: [['placa', 0.45], ['pocao', 0.2]], sombra: 1.2, passo: 9 }),
    gosmaAmbar: M({ nome: 'Gosma de Âmbar', nivel: 14, hp: 340, atk: [26, 34], def: 6, esq: 14, prec: 50, xp: 250, xpc: 170, vel: 1.2, atraso: 1600,
      drops: [['ambar', 0.4], ['gosma', 0.5]], divide: true, sombra: 1.2, ori: 0.88, passo: 7 }),
    corvo: M({ nome: 'Corvo Ladrão', nivel: 16, hp: 330, atk: [30, 38], def: 6, esq: 40, prec: 60, xp: 300, xpc: 210, vel: 3.0, atraso: 1200,
      drops: [['pena', 0.5], ['pocaoLaranja', 0.1]], agressivo: true, visao: 6, ladrao: true, voa: true, sombra: 0.8, passo: 16 }),
    golem: M({ nome: 'Golem de Cascalho', nivel: 18, hp: 650, atk: [40, 55], def: 20, esq: 6, prec: 58, xp: 420, xpc: 290, vel: 0.8, atraso: 2200,
      drops: [['nucleo', 0.3], ['placa', 0.4]], area: true, sombra: 1.7, ori: 0.95, passo: 6 }),
    saqueador: M({ nome: 'Saqueador das Colinas', nivel: 20, hp: 560, atk: [45, 58], def: 14, esq: 30, prec: 70, xp: 480, xpc: 330, vel: 2.3, atraso: 1300,
      drops: [['moeda', 0.4], ['pocaoLaranja', 0.25]], agressivo: true, visao: 6, sombra: 1, ori: 0.94, passo: 12 }),
  };

  G.ATRIBUTOS = [
    { id: 'for', sigla: 'FOR', nome: 'Força', efeito: 'Aumenta o dano dos ataques.' },
    { id: 'agi', sigla: 'AGI', nome: 'Agilidade', efeito: 'Ataques mais rápidos e mais esquiva.' },
    { id: 'vit', sigla: 'VIT', nome: 'Vitalidade', efeito: 'Mais HP, defesa e recuperação de HP.' },
    { id: 'int', sigla: 'INT', nome: 'Inteligência', efeito: 'Mais SP e recuperação de SP.' },
    { id: 'des', sigla: 'DES', nome: 'Destreza', efeito: 'Mais precisão e um pouco de dano.' },
    { id: 'sor', sigla: 'SOR', nome: 'Sorte', efeito: 'Mais chance de golpe crítico.' },
  ];

  G.ATR_MAX = 99;
  G.NIVEL_CLASSE_MAX = 10;
  G.xpBase = (lv) => Math.floor(20 * Math.pow(lv, 1.6));
  G.xpClasse = (lv) => Math.floor(15 * Math.pow(lv, 1.5));
  G.custoAtr = (v) => Math.floor((v - 1) / 10) + 1;
  G.pontosPorNivel = (lv) => 3 + Math.floor(lv / 5);
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  G.derivados = function (p) {
    const s = p.atr, lv = p.nivel;
    const hpMax = Math.floor((40 + lv * 12) * (1 + s.vit * 0.03));
    const spMax = Math.floor((10 + lv * 3) * (1 + s.int * 0.04));
    return {
      hpMax, spMax,
      atk: 4 + s.for * 2 + Math.floor(s.des / 4) + Math.floor(s.sor / 5),
      prec: lv + s.des + 50,
      esq: lv + s.agi,
      crit: Math.round((1 + s.sor * 0.3) * 10) / 10,
      def: Math.floor(s.vit / 2) + Math.floor(lv / 4),
      atraso: Math.max(380, 1300 - s.agi * 14 - s.des * 4),
      regenHp: 1 + Math.floor(hpMax / 100 + s.vit / 5),
      regenSp: 1 + Math.floor(spMax / 100 + s.int / 6),
    };
  };

  G.chanceAcerto = (der, m) => G.clamp(der.prec - m.esq + 30, 5, 95);
  G.chanceSofrer = (der, m) => G.clamp(m.prec + 70 - der.esq, 5, 95);

  // Ponto de partida e de volta à vida
  G.INICIO = { mapa: 'valdora', x: 74, y: 71 };

  G.novoEstado = (nome) => ({
    v: 2, nome: nome || 'Aventureiro',
    nivel: 1, xp: 0, nivelClasse: 1, xpc: 0,
    pontos: 5, pontosHab: 0,
    atr: { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 },
    hp: null, sp: null,
    inv: { pocao: 3 },
    mapa: G.INICIO.mapa, x: G.INICIO.x, y: G.INICIO.y,
    missoes: { lia: 0 }, contaLia: 0,
  });

  const CHAVE = 'eluria-save-v1';
  G.carregar = function () {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (!s || !s.atr || (s.v !== 1 && s.v !== 2)) return null;
      const base = G.novoEstado(s.nome);
      const p = Object.assign(base, s, {
        atr: Object.assign(base.atr, s.atr),
        inv: Object.assign({}, s.inv || {}),
        missoes: Object.assign(base.missoes, s.missoes || {}),
      });
      if (s.v === 1) {
        // O mapa da v0.1 não existe mais: o personagem acorda em Valdora.
        p.v = 2;
        p.mapa = G.INICIO.mapa; p.x = G.INICIO.x; p.y = G.INICIO.y;
      }
      return p;
    } catch (e) {
      return null;
    }
  };
  G.salvar = function (p) {
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch (e) { /* sem armazenamento */ }
  };
  G.apagar = function () {
    try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ }
  };
})();
