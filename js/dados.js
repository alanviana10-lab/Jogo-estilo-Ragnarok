// Dados do jogo: itens, monstros, atributos, fórmulas e salvamento.
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  G.NOME = 'Reinos de Elúria';
  G.VERSAO = '0.1';

  G.ITENS = {
    pocao: { nome: 'Poção Vermelha', desc: 'Recupera 50 de HP.', usavel: true, cura: 50 },
    gosma: { nome: 'Gosma Pegajosa', desc: 'Material grudento deixado pelas Gosminhas.' },
    esporo: { nome: 'Esporo Saltitante', desc: 'Um esporo que ainda pula sozinho.' },
    pelo: { nome: 'Pelo de Lobo', desc: 'Pelo cinzento e macio do Lobo da Campina.' },
  };

  // atk: [mín, máx] · esq: esquiva · prec: precisão · vel: casas por segundo
  // atraso: ms entre ataques · zona: onde nasce · qtd: quantos ficam no mapa
  G.MONSTROS = {
    gosminha: {
      nome: 'Gosminha', nivel: 1, hp: 30, atk: [3, 5], def: 0, esq: 2, prec: 8,
      xp: 12, xpc: 8, vel: 1.4, atraso: 1700, agressivo: false, visao: 0,
      drops: [['gosma', 0.6], ['pocao', 0.15]], zona: 'centro', qtd: 10,
      sombra: 0.9, ori: 0.88, passo: 8,
    },
    cogumelo: {
      nome: 'Cogumelo Saltador', nivel: 3, hp: 60, atk: [6, 9], def: 2, esq: 5, prec: 14,
      xp: 28, xpc: 20, vel: 1.2, atraso: 1600, agressivo: false, visao: 0,
      drops: [['esporo', 0.5], ['pocao', 0.2]], zona: 'meio', qtd: 8,
      sombra: 0.85, ori: 0.92, passo: 9,
    },
    lobo: {
      nome: 'Lobo da Campina', nivel: 6, hp: 120, atk: [12, 17], def: 4, esq: 14, prec: 24,
      xp: 70, xpc: 45, vel: 2.4, atraso: 1300, agressivo: true, visao: 5,
      drops: [['pelo', 0.45], ['pocao', 0.25]], zona: 'borda', qtd: 6,
      sombra: 1.4, ori: 0.93, passo: 13,
    },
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

  // Valores derivados dos atributos.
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

  // Chance (%) de o jogador acertar um monstro e de um monstro acertar o jogador.
  G.chanceAcerto = (der, m) => G.clamp(der.prec - m.esq + 30, 5, 95);
  G.chanceSofrer = (der, m) => G.clamp(m.prec + 70 - der.esq, 5, 95);

  G.novoEstado = (nome) => ({
    v: 1, nome: nome || 'Aventureiro',
    nivel: 1, xp: 0, nivelClasse: 1, xpc: 0,
    pontos: 5, pontosHab: 0,
    atr: { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 },
    hp: null, sp: null,
    inv: { pocao: 3 },
    x: 24, y: 24,
  });

  const CHAVE = 'eluria-save-v1';
  G.carregar = function () {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      if (!s || s.v !== 1 || !s.atr) return null;
      const base = G.novoEstado(s.nome);
      return Object.assign(base, s, {
        atr: Object.assign(base.atr, s.atr),
        inv: Object.assign({}, s.inv || {}),
      });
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
