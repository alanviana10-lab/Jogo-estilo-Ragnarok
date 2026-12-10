// v0.19: equilíbrio — experiência no ritmo médio, monstros que fecham o buraco dos níveis 30 a 45,
// Ruínas mais fortes, armaduras novas na Brígida, Poção Branca no Bento e preços revistos.
(function () {
  'use strict';
  const G = window.G;

  // ---------- experiência ----------
  // Até o nível 10 fica igual; depois, cada nível pede 8% a mais por nível acima do 10
  // (nível 30 ≈ 2,6×, 45 ≈ 3,8×, 70 ≈ 5,8× o que pedia antes).
  G.fatorXp = (lv) => 1 + Math.max(0, lv - 10) * 0.08;
  const xpBase0 = G.xpBase, xpClasse0 = G.xpClasse;
  G.xpBase = (lv) => Math.floor(xpBase0(lv) * G.fatorXp(lv));
  G.xpClasse = (lv, classe) => Math.floor(xpClasse0(lv, classe) * G.fatorXp(lv));

  // ---------- materiais novos ----------
  Object.assign(G.ITENS, {
    presaAmbar: { nome: 'Presa de Âmbar', desc: 'Um dente amarelado e duro como pedra.', preco: 900 },
    ferraoCristal: { nome: 'Ferrão de Cristal', desc: 'Transparente e afiado. Ainda pinga um pouco de veneno.', preco: 1100 },
    nucleoMineral: { nome: 'Núcleo Mineral', desc: 'O coração de pedra de um Guardião. Pesa como chumbo.', preco: 1300 },
  });

  // ---------- 3 monstros no 2º andar da Caverna de Âmbar ----------
  const M = (o) => Object.assign({ def: 0, agressivo: false, visao: 0, voa: false, sombra: 0.9, ori: 0.9, passo: 9 }, o);
  Object.assign(G.MONSTROS, {
    morcegoAmbar: M({ nome: 'Morcego de Âmbar', nivel: 33, hp: 1300, atk: [78, 96], def: 14, esq: 60, prec: 95, xp: 1080, xpc: 750, vel: 3.0, atraso: 1150,
      drops: [['presaAmbar', 0.45], ['pocaoLaranja', 0.15]], agressivo: true, visao: 6, voa: true, sombra: 0.7, passo: 14 }),
    escorpiao: M({ nome: 'Escorpião de Cristal', nivel: 37, hp: 1800, atk: [84, 104], def: 32, esq: 30, prec: 100, xp: 1180, xpc: 820, vel: 1.8, atraso: 1400,
      drops: [['ferraoCristal', 0.45], ['fragCristal', 0.08]], agressivo: true, visao: 5, veneno: true, sombra: 1.2, ori: 0.85, passo: 10 }),
    guardiaoMineral: M({ nome: 'Guardião Mineral', nivel: 41, hp: 2800, atk: [100, 124], def: 48, esq: 12, prec: 104, xp: 1260, xpc: 880, vel: 0.9, atraso: 1900,
      drops: [['nucleoMineral', 0.4], ['pedraRefino', 0.08]], area: true, sombra: 1.6, ori: 0.95, passo: 6 }),
  });
  G.criarCarta('morcegoAmbar', 'pes', { agi: 2, esq: 5 }, '#e8b040');
  G.criarCarta('escorpiao', 'arma', { atk: 10, crit: 2 }, '#9fe0ff');
  G.criarCarta('guardiaoMineral', 'corpo', { def: 3, vit: 2, hp: 100 }, '#8a7a6a');
  G.MAPAS.caverna2.monstros.push(
    { id: 'morcegoAmbar', qtd: 14, faixa: [0.3, 0.9], grupo: 2 },
    { id: 'escorpiao', qtd: 14, faixa: [0.45, 0.95] },
    { id: 'guardiaoMineral', qtd: 12, faixa: [0.6, 1] },
  );

  // ---------- Ruínas mais fortes: +20% de ataque ----------
  for (const id of ['sentinela', 'harpia', 'golemRunico', 'espectro', 'quimera', 'cavaleiroCaido']) {
    const d = G.MONSTROS[id];
    d.atk = d.atk.map((v) => Math.round(v * 1.2));
  }

  // ---------- armaduras novas na Brígida ----------
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 1, bonus: null, loja: true, duasMaos: false }, o);
  const PECAS = {
    casacoExplorador: E({ nome: 'Casaco do Explorador', tipo: 'corpo', def: 10, nivel: 25, bonus: { hp: 80 }, preco: 8000, cor: '#7a5a3a' }),
    chapeuExplorador: E({ nome: 'Chapéu do Explorador', tipo: 'cabeca', def: 4, nivel: 25, visual: 'pena', corPena: '#e8c04a', bonus: { des: 1 }, preco: 5000, cor: '#6a4a2a' }),
    botasExplorador: E({ nome: 'Botas do Explorador', tipo: 'pes', def: 5, nivel: 25, bonus: { vel: 5 }, preco: 5000, cor: '#5a3a22' }),
    capaExplorador: E({ nome: 'Capa do Explorador', tipo: 'capa', def: 3, nivel: 25, bonus: { esq: 3 }, preco: 4000, cor: '#4a6a4a' }),
    mantoCeleste: E({ nome: 'Manto Celeste', tipo: 'corpo', def: 15, nivel: 45, bonus: { hp: 200, sp: 30 }, preco: 22000, cor: '#e8f0ff' }),
    elmoCeleste: E({ nome: 'Elmo Celeste', tipo: 'cabeca', def: 6, nivel: 45, visual: 'elmo', bonus: { vit: 2 }, preco: 14000, cor: '#d8e4f4' }),
    grevasCelestes: E({ nome: 'Grevas Celestes', tipo: 'pes', def: 8, nivel: 45, bonus: { agi: 2 }, preco: 14000, cor: '#b8c8e0' }),
    capaCeleste: E({ nome: 'Capa Celeste', tipo: 'capa', def: 5, nivel: 45, bonus: { esq: 5 }, preco: 11000, cor: '#7a9ad0' }),
  };
  for (const id in PECAS) { PECAS[id].id = id; G.EQUIPS[id] = PECAS[id]; }
  G.LOJAS.brigida.itens.push(...Object.keys(PECAS));

  // ---------- Poção Branca no Bento ----------
  if (!G.LOJAS.bento.itens.includes('pocaoBranca')) G.LOJAS.bento.itens.push('pocaoBranca');

  // ---------- preços ----------
  for (const id in G.EQUIPS) {
    const e = G.EQUIPS[id];
    if (!e.loja || PECAS[id] || (e.tipo !== 'arma' && e.tipo !== 'escudo')) continue;
    if (e.nivel === 30) e.preco = Math.round(e.preco * 1.5);
    else if (e.nivel === 60) e.preco = e.preco * 2;
  }
  G.ITENS.pedraRefino.preco = 400;
})();
