// v0.8: 2ª classe do Feirante (Forjador, Alquimista) e a fabricação de armas e poções.
(function () {
  'use strict';
  const G = window.G;
  const H = (o) => Object.assign({
    max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false,
  }, o);

  Object.assign(G.HABS, {
    // ------------------------------------------------------------------- Forjador
    forjarArmas: H({
      nome: 'Forjar Armas', classe: 'forjador', tipo: 'proprio', sigla: 'FA', cor: '#c46a3a',
      resumo: 'Abre a forja: fabrica armas com materiais de monstros. Mais nível libera receitas novas e aumenta a chance de dar certo. Se falhar, os materiais se perdem.',
      desc: (lv) => `+${lv * 4}% de chance na forja. Receitas até o nível ${lv}.`,
      efeito: () => G.ui.abrirFab('forja'),
    }),
    forjaElemental: H({
      nome: 'Forja Elemental', classe: 'forjador', max: 3, req: { forjarArmas: 3 }, sigla: 'FE', cor: '#e8552a',
      resumo: 'Na forja, junte 1 material a mais e a arma sai com um elemento: Âmbar Bruto (Fogo), Fragmento de Cristal (Gelo) ou Pó de Fada (Raio).',
      desc: (lv) => ['', 'Libera Fogo (+10% de dano).', 'Libera Fogo e Gelo (5% de chance de congelar).', 'Libera Fogo, Gelo e Raio (+5% de velocidade de ataque).'][lv],
    }),
    maestriaMartelo: H({
      nome: 'Maestria do Martelo', classe: 'forjador', sigla: 'MM', cor: '#8a6038',
      resumo: 'Anos batendo na bigorna: mais ataque com martelo ou machado.',
      desc: (lv) => `+${lv * 4} de ataque com martelo ou machado.`,
    }),
    golpeMartelo: H({
      nome: 'Golpe de Martelo', classe: 'forjador', tipo: 'proprio', sigla: 'GM', cor: '#a0703a',
      sp: () => 20, recarga: 2000,
      resumo: 'Bate o martelo no chão: machuca e pode atordoar os monstros em volta. Chefes não ficam atordoados.',
      desc: (lv) => `Dano de ${100 + lv * 20}% a até 2,5 casas. ${20 + lv * 5}% de chance de atordoar por 2 s.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.6, 0xd8a060);
        c.cameras.main.shake(140, 0.005);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.6)) {
          if (c.danoFisico(m, 1 + lv * 0.2, { acerto: 100 }) && m.vivo && Math.random() * 100 < 20 + lv * 5) c.atordoar(m, 2000);
        }
      },
    }),
    furiaFerreiro: H({
      nome: 'Fúria do Ferreiro', classe: 'forjador', tipo: 'buff', max: 5, sigla: 'FF', cor: '#d04a2a',
      sp: () => 30, recarga: 1000,
      resumo: 'O ritmo da forja no combate: ataca bem mais rápido.',
      desc: (lv) => `+${lv * 4}% de velocidade de ataque por 60 s.`,
      efeito: (c, lv) => c.buff('furiaFerreiro', lv, 60000),
    }),
    maosFirmes: H({
      nome: 'Mãos Firmes', classe: 'forjador', max: 5, sigla: 'MF', cor: '#c9a13a',
      resumo: 'Você mesmo refina as suas peças, pela janela da forja, em qualquer lugar e com mais chance que a Brígida.',
      desc: (lv) => `Refino pela forja com +${lv * 3}% de chance (nos refinos arriscados).`,
    }),

    // ----------------------------------------------------------------- Alquimista
    prepararPocoes: H({
      nome: 'Preparar Poções', classe: 'alquimista', tipo: 'proprio', sigla: 'PP', cor: '#4ab07a',
      resumo: 'Abre o laboratório: prepara poções com materiais de monstros. Mais nível libera receitas novas e aumenta a chance. Se falhar, os materiais se perdem.',
      desc: (lv) => `+${lv * 4}% de chance no preparo. Receitas até o nível ${lv}.`,
      efeito: () => G.ui.abrirFab('pocao'),
    }),
    lancarAcido: H({
      nome: 'Lançar Ácido', classe: 'alquimista', tipo: 'alvo', alcance: 7, sigla: 'LA', cor: '#a0d040',
      sp: () => 18, recarga: 1000,
      resumo: 'Joga um frasco de ácido: o dano ignora toda a defesa do monstro.',
      desc: (lv) => `Dano de ${100 + lv * 20}%, ignorando a defesa.`,
      efeito: (c, lv, m) => c.projetil(m, 0xb0f040, () => c.danoFisico(m, 1 + lv * 0.2, { ignoraDef: 1, sempre: true, cor: '#c8f070' })),
    }),
    frascoFogo: H({
      nome: 'Frasco de Fogo', classe: 'alquimista', tipo: 'area', alcance: 7, sigla: 'FF', cor: '#e8702a',
      sp: () => 25, recarga: 6000,
      resumo: 'Um frasco que estoura em chamas: o chão queima por 6 segundos.',
      desc: (lv) => `Área de 2 casas que causa ${30 + lv * 8}% de dano por segundo.`,
      efeito: (c, lv, m, pt) => c.criarZona(pt.gx, pt.gy, 2, 6000, 0xff7a2a, (z) => {
        for (const a of c.monstrosEm(z.gx, z.gy, z.r)) c.danoFisico(a, 0.3 + lv * 0.08, { sempre: true, ignoraDef: 0.5, cor: '#ffb070' });
      }),
    }),
    plantaAliada: H({
      nome: 'Planta Aliada', classe: 'alquimista', tipo: 'proprio', max: 5, sigla: 'PA', cor: '#5aa83a',
      sp: () => 40, recarga: 20000,
      resumo: 'Planta uma flor carnívora do seu lado. Ela morde os monstros que chegarem perto, por 30 segundos.',
      desc: (lv) => `A flor morde quem estiver a até 4 casas, com ${60 + lv * 15}% do seu ataque.`,
      efeito: (c, lv) => c.plantar(lv),
    }),
    potencia: H({
      nome: 'Potência', classe: 'alquimista', sigla: 'Po', cor: '#d63c3c',
      resumo: 'Você conhece bem as poções: todas curam mais.',
      desc: (lv) => `Poções recuperam +${lv * 10}% de HP e SP.`,
    }),
    revestir: H({
      nome: 'Revestir', classe: 'alquimista', tipo: 'buff', max: 5, sigla: 'Re', cor: '#7a9ad0',
      sp: () => 25, recarga: 1000,
      resumo: 'Passa uma resina protetora na armadura: mais defesa.',
      desc: (lv) => `+${lv * 5} de defesa por 60 s.`,
      efeito: (c, lv) => c.buff('revestir', lv, 60000),
    }),

    // efeito do Elixir Âmbar (item; não aparece em nenhuma classe)
    elixirAmbar: H({ nome: 'Elixir Âmbar', classe: 'item', sigla: 'EA', cor: '#f0a030', resumo: '', desc: () => '' }),
  });
  for (const id in G.HABS) G.HABS[id].id = id;

  // ----- classes -----
  Object.assign(G.CLASSES, {
    forjador: {
      nome: 'Forjador', base: 'feirante', hp: 1.6, sp: 1.2, aspd: 0.95, max: 50, sprite: 'heroiForjador', mestre: 'mForjador',
      foco: 'FOR e DES', resumo: 'Forja as próprias armas, refina sozinho e bate forte com o martelo.',
      habs: ['forjarArmas', 'forjaElemental', 'maestriaMartelo', 'golpeMartelo', 'furiaFerreiro', 'maosFirmes'],
      teste: {
        tipo: 'forja', itens: { placa: 5, nucleo: 2 }, botao: 'Forjar a primeira peça',
        texto: 'Todo Forjador começa com a primeira peça. Traga 5 Placas de Pedra e 2 Núcleos de Pedra, dos Golens das Colinas, e forje uma espada aqui, na minha frente.',
      },
    },
    alquimista: {
      nome: 'Alquimista', base: 'feirante', hp: 1.3, sp: 1.6, aspd: 1.0, max: 50, sprite: 'heroiAlquimista', mestre: 'mAlquimista',
      foco: 'INT e DES', resumo: 'Prepara poções mais baratas, joga ácido e fogo e planta uma flor carnívora aliada.',
      habs: ['prepararPocoes', 'lancarAcido', 'frascoFogo', 'plantaAliada', 'potencia', 'revestir'],
      teste: {
        tipo: 'frascos', itens: { mel: 3, musgo: 3, poFada: 2 }, botao: 'Preparar as poções',
        texto: 'Um Alquimista começa no laboratório. Traga 3 Mel, 3 Musgos e 2 Pós de Fada, e vamos preparar as poções juntos.',
      },
    },
  });
  Object.assign(G.SEGUNDAS, { feirante: ['forjador', 'alquimista'] });

  // ----- armas -----
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 3, bonus: null, loja: true, duasMaos: false }, o);
  Object.assign(G.EQUIPS, {
    martelo: E({ nome: 'Martelo de Forja', tipo: 'arma', arma: 'martelo', atk: 58, nivel: 30, classes: ['forjador'], duasMaos: true, bonus: { for: 2 }, preco: 11000, cor: '#9aa3ad' }),
    espadaAlquimia: E({ nome: 'Espada de Alquimia', tipo: 'arma', arma: 'espada', atk: 40, matk: 20, nivel: 30, classes: ['alquimista'], bonus: { int: 2, prepara: 5 }, preco: 11000, cor: '#7ad0a0' }),
    // forjadas (não se compram: só o Forjador fabrica)
    adagaFerrao: E({ nome: 'Adaga de Ferrão', tipo: 'arma', arma: 'adagas', atk: 40, nArma: 2, nivel: 20, classes: ['sombra'], loja: false, preco: 3600, cor: '#f2c230' }),
    espadaPedra: E({ nome: 'Espada de Pedra', tipo: 'arma', arma: 'espada', atk: 46, nArma: 2, nivel: 20, classes: ['espadachim'], loja: false, preco: 4000, cor: '#a39a88' }),
    arcoTeia: E({ nome: 'Arco de Teia', tipo: 'arma', arma: 'arco', atk: 42, nArma: 2, nivel: 20, classes: ['patrulheiro', 'trapaceiro'], duasMaos: true, loja: false, preco: 4000, cor: '#5d8e3a' }),
    macaMusgo: E({ nome: 'Maça de Musgo', tipo: 'arma', arma: 'maca', atk: 40, matk: 16, nArma: 2, nivel: 20, classes: ['vidente', 'feirante'], loja: false, preco: 3800, cor: '#6a9a4a' }),
    machadoAmbar: E({ nome: 'Machado de Âmbar', tipo: 'arma', arma: 'machado', atk: 62, nArma: 3, nivel: 25, classes: ['feirante', 'espadachim'], duasMaos: true, loja: false, preco: 6000, cor: '#f0a030' }),
    cajadoCristalPuro: E({ nome: 'Cajado de Cristal Puro', tipo: 'arma', arma: 'cajado', atk: 10, matk: 50, nArma: 3, nivel: 25, classes: ['mago', 'vidente'], bonus: { int: 3 }, loja: false, preco: 6500, cor: '#bfe8ff' }),
  });
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;
  G.LOJAS.brigida.itens.push('martelo', 'espadaAlquimia');
  Object.assign(G.ARMA_INICIAL, { forjador: 'martelo', alquimista: 'espadaAlquimia' });

  // ----- poções novas -----
  Object.assign(G.ITENS, {
    pocaoBranca: { nome: 'Poção Branca', desc: 'Recupera 400 de HP. Só um Alquimista sabe preparar.', usavel: true, cura: 400, preco: 900 },
    elixirAmbar: { nome: 'Elixir Âmbar', desc: '+20 de ataque por 3 minutos. Só um Alquimista sabe preparar.', usavel: true, buff: 'elixirAmbar', duracao: 180000, preco: 1400 },
  });

  // ----- receitas -----
  // nivel: nível de Forjar Armas / Preparar Poções que libera a receita
  G.RECEITAS = {
    forja: [
      { id: 'adagaFerrao', mats: { ferrao: 6, casca: 2 }, nivel: 1 },
      { id: 'espadaPedra', mats: { placa: 5, nucleo: 1 }, nivel: 1 },
      { id: 'arcoTeia', mats: { teia: 6, galhada: 3 }, nivel: 3 },
      { id: 'macaMusgo', mats: { musgo: 6, placa: 2 }, nivel: 3 },
      { id: 'machadoAmbar', mats: { ambar: 4, galho: 3, nucleo: 2 }, nivel: 5 },
      { id: 'cajadoCristalPuro', mats: { fragCristal: 4, poFada: 2 }, nivel: 7 },
    ],
    pocao: [
      { id: 'pocao', mats: { cenoura: 2, gosma: 1 }, nivel: 1 }, // v0.19.3: a gosma impede o lucro infinito (cenoura da loja → poção vendida)
      { id: 'pocaoLaranja', mats: { mel: 2, musgo: 1 }, nivel: 2 },
      { id: 'pocaoAzul', mats: { poFada: 2, musgo: 1 }, nivel: 4 },
      { id: 'pocaoBranca', mats: { mel: 2, esporo: 2, asaMorcego: 1 }, nivel: 6 },
      { id: 'elixirAmbar', mats: { ambar: 2, candeia: 1 }, nivel: 8 },
    ],
  };
  // Forja Elemental: o material extra e o nível que libera cada elemento
  G.ELEMENTOS = {
    fogo: { nome: 'Fogo', mat: 'ambar', nivel: 1, cor: '#e8552a' },
    gelo: { nome: 'Gelo', mat: 'fragCristal', nivel: 2, cor: '#6ac0f0' },
    raio: { nome: 'Raio', mat: 'poFada', nivel: 3, cor: '#e8c04a' },
  };
  G.CHANCE_BEM_FEITA = 0.1;

  // Chance de fabricar (%)
  G.chanceFab = (tipo, p, der) => {
    const lv = p.hab[tipo === 'forja' ? 'forjarArmas' : 'prepararPocoes'] || 0;
    const atr = tipo === 'forja' ? der.atrEf.des : der.atrEf.int;
    const extra = tipo === 'pocao' ? (G.bonusEquip(p).prepara || 0) : 0;
    return Math.min(95, Math.round(50 + lv * 4 + atr / 5 + extra));
  };
})();
