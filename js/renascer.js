// v0.17: Renascimento, as Ruínas Celestes e as 6 primeiras classes transcendentes.
// Estado no save: p.renasc = { de: 2ª classe antes de renascer, base: 1ª classe, quando } ou null.
// Caminho: 2ª classe (base 60, classe 50) + Lágrima da Fonte → Aprendiz Renascido → a mesma 1ª classe
// → (nível de classe 40 e o teste da Anciã Selene) → classe transcendente (nível de classe até 70).
(function () {
  'use strict';
  const G = window.G;

  G.NIVEL_RENASCER = 60;
  G.CLASSE_RENASCER = 50;
  G.NIVEL_TRANS = 40; // nível de classe da 1ª classe (de novo) para virar transcendente
  G.NIVEL_RUINAS = 45;
  G.PONTOS_RENASCIDO = 100;
  G.BONUS_RENASCIDO = 0.25; // +25% de HP e SP máximos

  // Família: a classe, a de onde ela veio, e assim por diante (Lorde Rubro → Cavaleiro Rubro → Espadachim)
  G.familia = (c) => {
    const f = [];
    while (c && G.CLASSES[c] && f.length < 4) { f.push(c); c = G.CLASSES[c].base; }
    return f.length ? f : [c];
  };
  G.ehTrans = (c) => !!(G.CLASSES[c] && G.CLASSES[c].trans);
  G.nomeClasse = (p) => (p.classe === 'aprendiz' && p.renasc ? 'Aprendiz Renascido' : G.CLASSES[p.classe].nome);

  // ---------- itens ----------
  Object.assign(G.ITENS, {
    lagrimaFonte: { nome: 'Lágrima da Fonte', desc: 'Uma gota de luz que nunca seca. Só o Titã da Fonte a guarda. A Anciã Selene precisa dela para o renascimento.', preco: 20000 },
    pedraCeleste: { nome: 'Pedra Celeste', desc: 'Pedra branca com veios de ouro, morna ao toque.', preco: 1400 },
    // v0.19.4: feita pela Transmutação; o refino que falha com ela não quebra a peça
    pedraEncantada: { nome: 'Pedra Encantada', desc: 'Pedra de refino feita pela Transmutação. Se o refino falhar, a peça não quebra.', preco: 1200 },
    penaHarpia: { nome: 'Pena de Harpia', desc: 'Longa, azul como o céu da manhã.', preco: 1600 },
    runaAntiga: { nome: 'Runa Antiga', desc: 'Um símbolo esquecido gravado em pedra. Ainda vibra.', preco: 2000 },
    essenciaEspectral: { nome: 'Essência Espectral', desc: 'Fumaça fria presa num vidrinho.', preco: 2200 },
    jubaQuimera: { nome: 'Juba de Quimera', desc: 'Grossa, dourada, e cheira a trovão.', preco: 2600 },
    fragArmadura: { nome: 'Fragmento de Armadura', desc: 'Pedaço da armadura de um cavaleiro que caiu há séculos.', preco: 3000 },
  });

  // ---------- monstros das Ruínas Celestes ----------
  const M = (o) => Object.assign({ def: 0, agressivo: false, visao: 0, voa: false, sombra: 0.9, ori: 0.9, passo: 9 }, o);
  Object.assign(G.MONSTROS, {
    sentinela: M({ nome: 'Sentinela de Pedra', nivel: 45, hp: 2400, atk: [90, 110], def: 40, esq: 18, prec: 105, xp: 1300, xpc: 900, vel: 1.0, atraso: 1800,
      drops: [['pedraCeleste', 0.45], ['pocaoLaranja', 0.2]], empurra: true, sombra: 1.4, ori: 0.95, passo: 6 }),
    harpia: M({ nome: 'Harpia Celeste', nivel: 50, hp: 2200, atk: [95, 118], def: 18, esq: 62, prec: 115, xp: 1500, xpc: 1050, vel: 3.0, atraso: 1150,
      drops: [['penaHarpia', 0.45], ['pocaoAzul', 0.08]], agressivo: true, visao: 6, chamaAjuda: true, voa: true, sombra: 0.8, passo: 14 }),
    golemRunico: M({ nome: 'Golem Rúnico', nivel: 55, hp: 4200, atk: [115, 140], def: 55, esq: 10, prec: 120, xp: 1900, xpc: 1300, vel: 0.8, atraso: 2100,
      drops: [['runaAntiga', 0.4], ['pedraRefino', 0.1]], area: true, sombra: 1.7, ori: 0.95, passo: 6 }),
    espectro: M({ nome: 'Espectro Antigo', nivel: 60, hp: 3400, atk: [125, 150], def: 22, esq: 58, prec: 130, xp: 2100, xpc: 1450, vel: 2.2, atraso: 1400,
      drops: [['essenciaEspectral', 0.4], ['pocaoAzul', 0.1]], agressivo: true, visao: 6, voa: true, lentidao: true, sombra: 0.6, ori: 0.92, passo: 8 }),
    quimera: M({ nome: 'Quimera Alada', nivel: 65, hp: 5200, atk: [140, 170], def: 40, esq: 40, prec: 140, xp: 2500, xpc: 1750, vel: 2.6, atraso: 1300,
      drops: [['jubaQuimera', 0.4], ['pocaoLaranja', 0.3]], agressivo: true, visao: 6, chamaAjuda: true, sombra: 1.6, ori: 0.93, passo: 12 }),
    cavaleiroCaido: M({ nome: 'Cavaleiro Caído', nivel: 70, hp: 6400, atk: [155, 190], def: 55, esq: 45, prec: 150, xp: 2900, xpc: 2000, vel: 2.0, atraso: 1350,
      drops: [['fragArmadura', 0.4], ['pedraRefino', 0.12]], agressivo: true, visao: 6, sombra: 1, ori: 0.94, passo: 9 }),
    // chefe: volta em 1 hora, sempre deixa a Lágrima da Fonte
    tita: M({ nome: 'Titã da Fonte', nivel: 75, hp: 70000, atk: [210, 260], def: 60, esq: 25, prec: 170, xp: 60000, xpc: 42000, vel: 1.0, atraso: 1900,
      drops: [['lagrimaFonte', 1], ['coroaCeleste', 0.12], ['pedraRefino', 1], ['pedraCeleste', 1]],
      chefe: true, agressivo: true, visao: 9, area: true, sombra: 3.2, ori: 0.95, passo: 5,
      invoca: { id: 'sentinela', n: 2, cada: 20000 }, pisao: { dano: [320, 400], raio: 3, cada: 7000, nome: 'Fúria da Fonte' },
      premio: [['pedraRefino', 6]] }),
  });
  G.criarCarta('sentinela', 'corpo', { def: 4, hp: 150 }, '#e8e4d8');
  G.criarCarta('harpia', 'pes', { agi: 3, vel: 5 }, '#8ac8f0');
  G.criarCarta('golemRunico', 'escudo', { def: 5, vit: 3 }, '#9a7ae0');
  G.criarCarta('espectro', 'capa', { int: 3, esq: 8 }, '#c8c0ff');
  G.criarCarta('quimera', 'arma', { atk: 15, for: 2 }, '#f0a840');
  G.criarCarta('cavaleiroCaido', 'cabeca', { for: 3, crit: 3 }, '#6a6a7a');
  G.criarCarta('tita', 'acessorio', { for: 3, int: 3, vit: 3, hp: 300 }, '#ffe48a', G.CHANCE_CARTA_CHEFE);

  // ---------- peças novas ----------
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 3, bonus: null, loja: true, duasMaos: false }, o);
  const PECAS = {
    coroaCeleste: E({ nome: 'Coroa Celeste', tipo: 'cabeca', def: 4, nivel: 60, visual: 'aureola', bonus: { vit: 3, int: 3, hp: 200, sp: 50 }, preco: 40000, cor: '#ffe48a', loja: false, nArma: 1 }),
    montanteRubro: E({ nome: 'Montante Rubro', tipo: 'arma', arma: 'montante', atk: 98, nivel: 60, classes: ['lorde'], duasMaos: true, bonus: { for: 3, crit: 3 }, preco: 30000, cor: '#e04050' }),
    egideSagrada: E({ nome: 'Égide Sagrada', tipo: 'escudo', def: 15, nivel: 60, classes: ['baluarte'], bonus: { vit: 3, hp: 300 }, preco: 26000, cor: '#f0d060' }),
    cetroCeleste: E({ nome: 'Cetro Celeste', tipo: 'arma', arma: 'cajado', atk: 14, matk: 88, nivel: 60, classes: ['arquimago'], bonus: { int: 4, sp: 60 }, preco: 30000, cor: '#a0d8ff' }),
    tomoArcano: E({ nome: 'Tomo Arcano', tipo: 'arma', arma: 'livro', atk: 12, matk: 76, nivel: 60, classes: ['erudito'], bonus: { int: 3, conj: 15 }, preco: 29000, cor: '#7a4ab0' }),
    arcoReal: E({ nome: 'Arco Real', tipo: 'arma', arma: 'arco', atk: 86, nivel: 60, classes: ['falcoeiro'], duasMaos: true, bonus: { des: 3, crit: 2 }, preco: 30000, cor: '#c89a40' }),
    arcoMelodico: E({ nome: 'Arco Melódico', tipo: 'arma', arma: 'arco', atk: 80, nivel: 60, classes: ['menestrel'], duasMaos: true, bonus: { des: 2, int: 2, sp: 40 }, preco: 29000, cor: '#d070b0' }),
  };
  for (const id in PECAS) { PECAS[id].id = id; G.EQUIPS[id] = PECAS[id]; }
  G.LOJAS.brigida.itens.push('montanteRubro', 'egideSagrada', 'cetroCeleste', 'tomoArcano', 'arcoReal', 'arcoMelodico');
  Object.assign(G.ARMA_INICIAL, { lorde: 'montanteRubro', baluarte: 'egideSagrada', arquimago: 'cetroCeleste', erudito: 'tomoArcano', falcoeiro: 'arcoReal', menestrel: 'arcoMelodico' });

  // ---------- habilidades transcendentes ----------
  const H = (o) => Object.assign({ max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false }, o);
  const pct = (v) => Math.round(v * 100);
  Object.assign(G.HABS, {
    // ----- Lorde Rubro -----
    investidaRubra: H({
      nome: 'Investida Rubra', classe: 'lorde', tipo: 'alvo', alcance: 7, sigla: 'IR', cor: '#e03a3a',
      sp: () => 30, recarga: 4000,
      resumo: 'Avança como um raio vermelho: um golpe enorme que empurra e pode deixar o monstro tonto.',
      desc: (lv) => `Dano de ${pct(2.5 + lv * 0.3)}%, empurra 2 casas. ${30 + lv * 3}% de chance de atordoar por 2 s. Alcance de 7 casas.`,
      efeito: (c, lv, m) => { c.investida(m, 2.5 + lv * 0.3); c.time.delayedCall(220, () => { if (m.vivo && Math.random() * 100 < 30 + lv * 3) c.atordoar(m, 2000); }); },
    }),
    furiaLorde: H({
      nome: 'Fúria do Lorde', classe: 'lorde', tipo: 'buff', max: 5, sigla: 'FL', cor: '#ff6a3a',
      sp: () => 50, recarga: 1000,
      resumo: 'A fúria de um lorde em batalha: mais ataque e ataques mais rápidos.',
      desc: (lv) => `+${lv * 4}% de ataque e +${lv * 3}% de velocidade de ataque por 60 s.`,
      efeito: (c, lv) => c.buff('furiaLorde', lv, 60000),
    }),
    lancaEspiral: H({
      nome: 'Lança Espiral', classe: 'lorde', tipo: 'alvo', alcance: 4, req: { investidaRubra: 3 }, sigla: 'LE', cor: '#c8d0e0',
      sp: () => 35, recarga: 2000,
      resumo: 'Gira a arma como uma lança e atravessa a armadura. Quem estiver colado no alvo também sente.',
      desc: (lv) => `Dano de ${pct(3 + lv * 0.4)}% ignorando 70% da defesa. Metade disso em quem estiver a 1,5 casa do alvo.`,
      efeito: (c, lv, m) => {
        const mult = 3 + lv * 0.4;
        c.golpe(c.h, m);
        c.efeitoArea(m.gx, m.gy, 1.6, 0xe8eef8);
        for (const o of c.monstrosEm(m.gx, m.gy, 1.5)) if (o !== m) c.danoFisico(o, mult / 2, { ignoraDef: 0.7, acerto: 30 });
        c.danoFisico(m, mult, { ignoraDef: 0.7, acerto: 30, cor: '#e8eef8' });
      },
    }),
    // ----- Baluarte Sagrado -----
    escudoRefletor: H({
      precisaEscudo: true, nome: 'Escudo Refletor', classe: 'baluarte', tipo: 'buff', sigla: 'ER', cor: '#f0d060',
      sp: () => 35, recarga: 1000,
      resumo: 'O escudo brilha: você leva menos dano e devolve uma parte para quem bateu.',
      desc: (lv) => `Dano recebido −${lv * 2}% e devolve ${lv * 8}% do dano por 60 s.`,
      efeito: (c, lv) => c.buff('escudoRefletor', lv, 60000),
    }),
    auraProtetora: H({
      nome: 'Aura Protetora', classe: 'baluarte', tipo: 'buff', sigla: 'AP', cor: '#a0e0a0',
      sp: () => 40, recarga: 1000,
      resumo: 'Uma aura sagrada em volta de você: mais defesa e as feridas fecham mais rápido.',
      desc: (lv) => `+${lv * 3} de defesa e +${lv * 8} de HP a cada recuperação, por 90 s.`,
      efeito: (c, lv) => c.buff('auraProtetora', lv, 90000),
    }),
    julgamento: H({
      nome: 'Julgamento', classe: 'baluarte', tipo: 'proprio', req: { auraProtetora: 3 }, sigla: 'Ju', cor: '#fff0a0',
      sp: () => 45, recarga: 3000,
      resumo: 'Uma coluna de luz cai à sua volta. Dano sagrado que nunca erra e pode atordoar.',
      desc: (lv) => `Dano sagrado de ${pct(2 + lv * 0.35)}% a até 3 casas. 25% de chance de atordoar por 2 s.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 3.2, 0xfff0a0);
        c.cameras.main.flash(160, 255, 245, 200);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 3.2)) { c.danoSagrado(m, 2 + lv * 0.35); if (m.vivo && Math.random() < 0.25) c.atordoar(m, 2000); }
      },
    }),
    // ----- Arquimago Celeste -----
    chuvaCometas: H({
      nome: 'Chuva de Cometas', classe: 'arquimago', tipo: 'area', alcance: 9, sigla: 'CC', cor: '#ff8a3a',
      sp: () => 80, conj: () => 3000, recarga: 7000,
      resumo: 'Cometas caem do céu, um atrás do outro, numa área enorme.',
      desc: (lv) => `5 ondas de ${pct(1.1 + lv * 0.15)}% de dano mágico numa área de 3 casas.`,
      efeito: (c, lv, m, pt) => { c.cameras.main.shake(900, 0.004); c.chuva(pt, 3, 5, 500, 0xff9a40, (a) => c.danoMagico(a, 1.1 + lv * 0.15, { cor: '#ffc080', sem: true })); },
    }),
    zeroAbsoluto: H({
      nome: 'Zero Absoluto', classe: 'arquimago', tipo: 'area', alcance: 9, sigla: 'ZA', cor: '#bfefff',
      sp: () => 60, conj: () => 2000, recarga: 5000,
      resumo: 'O ar congela de uma vez: muito dano e congela todos na área (chefes resistem).',
      desc: (lv) => `${pct(2 + lv * 0.2)}% de dano mágico numa área de 2,5 casas e congela por 4 s.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2.5, 1, 0, 0xbfefff, (a) => { c.danoMagico(a, 2 + lv * 0.2, { cor: '#dff6ff' }); if (a.vivo) c.congelar(a, 4000); }),
    }),
    menteCelestial: H({
      nome: 'Mente Celestial', classe: 'arquimago', sigla: 'MC', cor: '#a0b8ff',
      resumo: 'A mente toca o céu: mais ataque mágico e magias mais rápidas.',
      desc: (lv) => `+${lv * 3}% de ataque mágico e conjuração −${lv * 2}%.`,
    }),
    // ----- Erudito Arcano -----
    duploFeitico: H({
      nome: 'Duplo Feitiço', classe: 'erudito', tipo: 'buff', max: 5, sigla: 'DF', cor: '#d8b0ff',
      sp: () => 40, recarga: 1000,
      resumo: 'Os Dardos (de Fogo, de Gelo e de Raio) podem sair duas vezes de graça.',
      desc: (lv) => `${lv * 10}% de chance de os Dardos repetirem sozinhos, por 60 s.`,
      efeito: (c, lv) => c.buff('duploFeitico', lv, 60000),
    }),
    campoElemental: H({
      nome: 'Campo Elemental', classe: 'erudito', tipo: 'area', alcance: 9, sigla: 'CE', cor: '#8ad0a0',
      sp: () => 50, conj: () => 1500, recarga: 3000,
      resumo: 'Os elementos tomam conta do chão por 8 segundos: quem fica em cima apanha sem parar.',
      desc: (lv) => `${pct(0.6 + lv * 0.1)}% de dano mágico por segundo, por 8 s, numa área de 2,5 casas.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2.5, 8, 1000, 0x8af0c0, (a) => c.danoMagico(a, 0.6 + lv * 0.1, { cor: '#b0ffd8', sem: true })),
    }),
    absorverMagia: H({
      nome: 'Absorver Magia', classe: 'erudito', tipo: 'alvo', alcance: 9, req: { duploFeitico: 1 }, sigla: 'AM', cor: '#6a8ae0',
      sp: () => 10, recarga: 4000,
      resumo: 'Puxa a energia do monstro: machuca e você recupera SP.',
      desc: (lv) => `${pct(1.5 + lv * 0.2)}% de dano mágico. Recupera em SP ${10 + lv * 2}% do dano causado.`,
      efeito: (c, lv, m) => c.raio(m, () => {
        const d = c.danoMagico(m, 1.5 + lv * 0.2, { cor: '#a0b8ff' });
        const ganho = Math.round(d * (0.1 + lv * 0.02));
        if (ganho > 0) { c.p.sp = Math.min(c.der.spMax, c.p.sp + ganho); c.numero(c.h, '+' + ganho + ' SP', '#8ac8ff', false); G.ui.atualizar(); }
      }),
    }),
    // ----- Falcoeiro Real -----
    ataqueReal: H({
      nome: 'Ataque Real', classe: 'falcoeiro', tipo: 'alvo', alcance: 9, req: { falcao: 1 }, sigla: 'AR', cor: '#e8c04a',
      sp: () => 35, recarga: 2500,
      resumo: 'O companheiro mergulha com tudo e atinge o alvo e quem estiver perto. Nunca erra.',
      desc: (lv) => `Dano de (3×DES + AGI + INT) × ${(2 + lv * 0.3).toFixed(1).replace('.', ',')} no alvo e metade em quem estiver a até 2 casas.`,
      efeito: (c, lv, m) => {
        const mult = 2 + lv * 0.3, s = c.der.atrEf, v = Math.round((s.des * 3 + s.agi + s.int) * mult / 2);
        c.ataqueAve(m, mult);
        c.time.delayedCall(240, () => { c.efeitoArea(m.gx, m.gy, 2, 0xffe08a); for (const o of c.monstrosEm(m.gx, m.gy, 2)) if (o !== m) c.danoFixo(o, v); });
      },
    }),
    flechaPerfurante: H({
      precisaArco: true, nome: 'Flecha Perfurante', classe: 'falcoeiro', tipo: 'alvo', alcance: 'arma', sigla: 'FP', cor: '#a8e08a',
      sp: () => 25, recarga: 1500,
      resumo: 'Uma flecha que atravessa a armadura e quem estiver logo atrás. Sempre acerta.',
      desc: (lv) => `Dano de ${pct(2 + lv * 0.25)}% ignorando 60% da defesa. 60% disso em quem estiver a 1,5 casa do alvo.`,
      efeito: (c, lv, m) => c.flecha(m, () => {
        const mult = 2 + lv * 0.25;
        for (const o of c.monstrosEm(m.gx, m.gy, 1.5)) if (o !== m) c.danoFisico(o, mult * 0.6, { sempre: true, ignoraDef: 0.6 });
        c.danoFisico(m, mult, { sempre: true, ignoraDef: 0.6, cor: '#d8ff9a' });
      }),
    }),
    olhoAguia: H({
      nome: 'Olho de Águia', classe: 'falcoeiro', tipo: 'buff', sigla: 'OA', cor: '#c8a050',
      sp: () => 30, recarga: 1000,
      resumo: 'Enxerga como uma águia: mais crítico, mais precisão e mais alcance com o arco.',
      desc: (lv) => `+${lv}% de crítico, +${lv * 3} de precisão e +${1 + Math.floor(lv / 5)} casa de alcance por 120 s.`,
      efeito: (c, lv) => c.buff('olhoAguia', lv, 120000),
    }),
    // ----- Menestrel -----
    cancaoBravura: H({
      nome: 'Canção da Bravura', classe: 'menestrel', tipo: 'alterna', cancao: true, drena: 4, sigla: 'CB', cor: '#e8803a',
      sp: () => 15,
      resumo: 'Liga e desliga. A canção dos heróis: mais ataque e mais defesa. Só uma canção por vez.',
      desc: (lv) => `+${lv * 3} de ataque e +${lv * 2} de defesa (com a Maestria Musical, mais). Gasta 4 SP a cada 5 s.`,
      efeito: (c, lv) => c.tocar('cancaoBravura', lv),
    }),
    acordeAtordoante: H({
      nome: 'Acorde Atordoante', classe: 'menestrel', tipo: 'proprio', sigla: 'AA', cor: '#c050a0',
      sp: () => 30, recarga: 4000,
      resumo: 'Um acorde tão forte que deixa tontos os monstros em volta.',
      desc: (lv) => `Dano de ${pct(0.8 + lv * 0.15)}% a até 2,8 casas e ${30 + lv * 5}% de chance de atordoar por 2,5 s.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.9, 0xff9ad2);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.8)) { c.danoFisico(m, 0.8 + lv * 0.15, { acerto: 100 }); if (m.vivo && Math.random() * 100 < 30 + lv * 5) c.atordoar(m, 2500); }
      },
    }),
    melodiaCurativa: H({
      nome: 'Melodia Curativa', classe: 'menestrel', tipo: 'proprio', sigla: 'MC', cor: '#7ad8a0',
      sp: () => 40, recarga: 5000,
      resumo: 'Uma melodia que fecha as feridas na hora.',
      desc: (lv) => `Recupera ${80 + lv * 40} de HP mais metade do seu ataque mágico.`,
      efeito: (c, lv) => c.curar(Math.round(80 + lv * 40 + c.der.matk * 0.5)),
    }),
  });
  for (const id in G.HABS) G.HABS[id].id = id;
  G.CANCOES = Object.keys(G.HABS).filter((id) => G.HABS[id].cancao);
  G.DARDOS = ['dardosFogo', 'dardosGelo', 'dardosRaio'];

  // ---------- classes transcendentes ----------
  const teste = { tipo: 'entregarVarios', itens: { nucleo: 3, asaMorcego: 3, fragCristal: 3 }, botao: 'Entregar e transcender',
    texto: 'Prove que conhece Elúria de novo: traga 3 Núcleos de Pedra (Golem de Cascalho), 3 Asas de Morcego e 3 Fragmentos de Cristal (Caverna de Âmbar).' };
  const T = (o) => Object.assign({ trans: true, max: 70, mestre: 'selene', teste }, o);
  Object.assign(G.CLASSES, {
    lorde: T({ nome: 'Lorde Rubro', base: 'cavaleiro', hp: 2.1, sp: 1.0, aspd: 0.88, sprite: 'heroiLorde', foco: 'FOR e VIT',
      resumo: 'O Cavaleiro Rubro transcendente: investidas devastadoras e uma fúria que ninguém segura.',
      habs: ['investidaRubra', 'furiaLorde', 'lancaEspiral'] }),
    baluarte: T({ nome: 'Baluarte Sagrado', base: 'guardiao', hp: 2.25, sp: 1.1, aspd: 0.93, sprite: 'heroiBaluarte', foco: 'VIT e FOR',
      resumo: 'O Guardião transcendente: o escudo devolve os golpes e a luz julga os inimigos.',
      habs: ['escudoRefletor', 'auraProtetora', 'julgamento'] }),
    arquimago: T({ nome: 'Arquimago Celeste', base: 'arcanjo', hp: 1.05, sp: 2.9, aspd: 1.08, sprite: 'heroiArquimago', foco: 'INT e DES',
      resumo: 'O Arcanjo transcendente: cometas do céu e um frio que para tudo.',
      habs: ['chuvaCometas', 'zeroAbsoluto', 'menteCelestial'] }),
    erudito: T({ nome: 'Erudito Arcano', base: 'sabio', hp: 1.1, sp: 2.6, aspd: 1.03, sprite: 'heroiErudito', foco: 'INT e DES',
      resumo: 'O Sábio transcendente: feitiços em dobro e magia que não acaba.',
      habs: ['duploFeitico', 'campoElemental', 'absorverMagia'] }),
    falcoeiro: T({ nome: 'Falcoeiro Real', base: 'cacador', hp: 1.4, sp: 1.45, aspd: 0.88, sprite: 'heroiFalcoeiro', foco: 'DES e AGI',
      resumo: 'O Caçador transcendente: flechas que atravessam tudo e um companheiro de caça real.',
      habs: ['ataqueReal', 'flechaPerfurante', 'olhoAguia'] }),
    menestrel: T({ nome: 'Menestrel', base: 'bardo', hp: 1.35, sp: 1.7, aspd: 0.93, sprite: 'heroiMenestrel', foco: 'DES e INT',
      resumo: 'O Bardo transcendente: a canção dos heróis, acordes que atordoam e melodias que curam.',
      habs: ['cancaoBravura', 'acordeAtordoante', 'melodiaCurativa'] }),
  });
  // 2ª classe → transcendente (as outras 6 chegam na v0.18)
  G.TRANS = { cavaleiro: 'lorde', guardiao: 'baluarte', arcanjo: 'arquimago', sabio: 'erudito', cacador: 'falcoeiro', bardo: 'menestrel' };

  // ---------- regras ----------
  const pronto = (p) => G.ehSegunda(p.classe) && !G.ehTrans(p.classe) && !p.renasc;
  G.Renasc = {
    // O que falta para renascer (lista vazia: pode)
    falta(p) {
      const f = [];
      if (p.nivel < G.NIVEL_RENASCER) f.push(`chegar ao nível de base ${G.NIVEL_RENASCER} (você está no ${p.nivel})`);
      if (!pronto(p)) f.push('ser de uma 2ª classe');
      else if (p.nivelClasse < G.CLASSE_RENASCER) f.push(`chegar ao nível de classe ${G.CLASSE_RENASCER} (você está no ${p.nivelClasse})`);
      if (!(p.inv.lagrimaFonte > 0)) f.push('trazer a Lágrima da Fonte, que só o Titã da Fonte deixa cair, no fundo das Ruínas Celestes');
      return f;
    },
    pode: (p) => pronto(p) && !!G.TRANS[p.classe] && !G.Renasc.falta(p).length,
    // Renascido na 1ª classe certa e com nível para o teste
    podeTrans: (p) => !!(p.renasc && G.TRANS[p.renasc.de] && p.classe === p.renasc.base && p.nivelClasse >= G.NIVEL_TRANS),
    destino: (p) => p.renasc && G.TRANS[p.renasc.de],

    renascer(c) {
      const p = c.p;
      if (!G.Renasc.pode(p)) return;
      const de = p.classe, base = G.CLASSES[de].base;
      p.inv.lagrimaFonte--; if (p.inv.lagrimaFonte <= 0) delete p.inv.lagrimaFonte;
      p.renasc = { de, base, quando: Date.now() };
      p.classe = 'aprendiz';
      p.nivel = 1; p.xp = 0; p.nivelClasse = 1; p.xpc = 0;
      p.atr = { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 };
      p.pontos = G.PONTOS_RENASCIDO; p.hab = {}; p.pontosHab = 0;
      p.teste = null; p.esferas = 0;
      p.barra = p.barra.map((b) => (b && b.startsWith('h:') ? null : b));
      if (p.retorno && p.retorno.mapa === 'ruinas') p.retorno = null;
      G.buffs = {}; c.modo = null; G.ui.modoHab(null);
      if (c.treino) c.fimTreino(false, true);
      // peças de nível alto voltam para a mochila
      let guardadas = 0;
      for (const s of G.SLOTS) {
        const e = G.equipado(p, s.id);
        if (e && (G.EQUIPS[e.id].nivel || 1) > p.nivel) { p.equipado[s.id] = null; guardadas++; }
      }
      c.conferirEquipamento();
      if (!G.equipado(p, 'arma')) {
        let faca = p.equips.find((e) => e.id === 'faca');
        if (!faca) faca = G.novaPeca(p, 'faca');
        p.equipado.arma = faca.uid;
      }
      c.recalcular();
      p.hp = c.der.hpMax; p.sp = c.der.spMax;
      c.atualizarVisualHeroi(); c.atualizarTitulo(); c.atualizarCarrinho(); c.atualizarAve();
      G.Renasc.aura(c);
      c.cameras.main.flash(900, 255, 240, 190);
      c.efeitoNivel('Renascido!', '#ffd23f');
      const q = G.iso(c.h.gx, c.h.gy);
      for (let k = 0; k < 3; k++) {
        const b = c.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * G.TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe48a);
        c.tweens.add({ targets: b, scale: (3 + k) * G.TX, alpha: 0, delay: k * 250, duration: 1200, onComplete: () => b.destroy() });
      }
      G.ui.log(`A Fonte te envolve em luz… Você renasceu! Agora é Aprendiz Renascido, com ${G.PONTOS_RENASCIDO} pontos de atributo e +25% de HP e SP para sempre.`, 'nivel');
      G.ui.log(`Faça de novo o caminho de ${G.CLASSES[base].nome}. No nível de classe ${G.NIVEL_TRANS}, a Anciã Selene leva você a ${G.CLASSES[G.TRANS[de]].nome}.`, 'nivel');
      if (guardadas) G.ui.log(`${guardadas} peça${guardadas > 1 ? 's foram guardadas' : ' foi guardada'} na mochila: ainda são de nível alto para você.`, 'info');
      if (G.Conq && G.Conq.evento) G.Conq.evento(c, 'renascer');
      c.atualizarMarcadoresNpc();
      G.ui.atualizar();
      c.salvar();
    },

    // Brilho dourado no chão, embaixo do herói renascido
    aura(c) {
      if (c.aura) { c.aura.destroy(); c.aura = null; }
      if (!c.p.renasc || !c.h) return;
      c.aura = c.add.image(0, 0, 'brilho').setScale(1.1 * G.TX, 0.5 * G.TX).setDepth(-4.4e4).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd86a).setAlpha(0.45);
      c.tweens.add({ targets: c.aura, alpha: 0.2, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const p = G.iso(c.h.gx, c.h.gy);
      c.aura.setPosition(p.x, p.y);
    },
  };

  // ---------- Anciã Selene, Guardiã da Fonte ----------
  const tchau = { texto: 'Até mais' };
  const NOME = 'Anciã Selene, Guardiã da Fonte';
  const comoFunciona = 'Quem renasce volta ao nível 1 como Aprendiz Renascido, com 100 pontos de atributo e +25% de HP e SP para sempre. '
    + 'Você continua com itens, equipamentos, moedas, baú, bichinho, ajudantes, chapéus, conquistas e missões. Níveis, atributos e habilidades recomeçam. '
    + 'Depois, refaz a sua 1ª classe e, no nível de classe 40, eu guio você à classe transcendente: a sua 2ª classe mais forte, com nível de classe até 70 e 3 habilidades novas.';
  const voltar = (cena) => ({ texto: 'Voltar', acao: () => { const f = G.NPCS.selene.falar(cena); G.ui.dialogo(NOME, f.texto, f.opcoes); } });
  G.NPCS.selene = {
    nome: NOME, sprite: 'npcSelene',
    aviso: (p) => G.Renasc.pode(p) || (G.Renasc.podeTrans(p) && (!p.teste || p.teste.classe === G.Renasc.destino(p))),
    falar(cena) {
      const p = cena.p, como = { texto: 'Como funciona o renascimento?', acao: () => G.ui.dialogo(NOME, comoFunciona, [voltar(cena), tchau]) };
      if (G.ehTrans(p.classe)) return { texto: `${G.CLASSES[p.classe].nome}… A luz da Fonte corre em você. Treine: o seu nível de classe vai até 70.`, opcoes: [tchau] };
      if (p.renasc) {
        const base = G.CLASSES[p.renasc.base], dest = G.Renasc.destino(p), cd = dest && G.CLASSES[dest];
        if (p.classe === 'aprendiz') return { texto: `Renascido! Refaça o caminho de ${base.nome}: no nível de classe 10, com as Habilidades Básicas no nível 9, fale com ${G.NPCS[base.mestre].nome}.`, opcoes: [tchau] };
        if (!cd) return { texto: 'A Fonte ainda está decidindo o seu caminho transcendente. Volte em breve.', opcoes: [tchau] };
        if (p.classe !== p.renasc.base) return { texto: 'O seu caminho é outro. A Fonte não responde.', opcoes: [tchau] };
        const ver = { texto: `Como é ${cd.nome}?`, acao: () => G.ui.dialogo(NOME, `${cd.nome}: ${cd.resumo} Atributos mais importantes: ${cd.foco}. Habilidades novas: ${cd.habs.map((h) => G.HABS[h].nome).join(', ')}. Você ganha também todas as habilidades de ${G.CLASSES[cd.base].nome}.`, [voltar(cena), tchau]) };
        if (p.nivelClasse < G.NIVEL_TRANS) return { texto: `Treine como ${base.nome} até o nível de classe ${G.NIVEL_TRANS} (você está no ${p.nivelClasse}). Então eu guio você a ${cd.nome}.`, opcoes: [ver, tchau] };
        const t = cd.teste, te = p.teste;
        if (te && te.classe === dest) {
          const falta = Object.keys(t.itens).filter((k) => (p.inv[k] || 0) < t.itens[k]);
          if (!falta.length) {
            return { texto: `Você trouxe tudo. Entregue e se torne ${cd.nome}. Depois não dá para voltar atrás.`,
              opcoes: [{ texto: t.botao, acao: () => { cena.entregarTeste(t); cena.mudarClasse(dest); } }, { texto: 'Ainda não' }] };
          }
          return { texto: `${t.texto} Você tem: ${Object.keys(t.itens).map((k) => `${p.inv[k] || 0}/${t.itens[k]} ${G.nomeItem(k)}`).join(', ')}.`, opcoes: [ver, tchau] };
        }
        const outro = te ? ` (Você vai desistir do teste de ${G.CLASSES[te.classe].nome}.)` : '';
        return { texto: `Chegou a hora, ${base.nome}. Para se tornar ${cd.nome}, passe no meu teste: ${t.texto}${outro}`,
          opcoes: [{ texto: 'Aceitar o teste', acao: () => cena.comecarTeste(dest) }, ver, { texto: 'Agora não' }] };
      }
      const intro = 'A Fonte do Renascimento guarda uma segunda vida para os maiores aventureiros.';
      if (pronto(p) && !G.TRANS[p.classe]) return { texto: `${intro} Mas a Fonte ainda não responde ao caminho de ${G.CLASSES[p.classe].nome}. Volte em breve.`, opcoes: [como, tchau] };
      const falta = G.Renasc.falta(p);
      if (falta.length) return { texto: `${intro} Para renascer, você precisa ${falta.join(', ')}.`, opcoes: [como, tchau] };
      const cd = G.CLASSES[G.TRANS[p.classe]];
      return {
        texto: `${intro} Você está pronto, ${G.CLASSES[p.classe].nome}. Quer entregar a Lágrima da Fonte e renascer? Depois, o seu caminho leva a ${cd.nome}.`,
        opcoes: [
          { texto: 'Renascer', acao: () => G.ui.dialogo(NOME, `Tem certeza? Você volta ao nível 1 e recomeça atributos e habilidades. Os itens, as moedas e o resto continuam com você.`, [
            { texto: 'Sim, renascer!', acao: () => G.Renasc.renascer(cena) }, { texto: 'Ainda não' }]) },
          como, { texto: 'Agora não' },
        ],
      };
    },
  };
  // A estrada do sul agora leva às Ruínas
  G.NPCS.guardaSul.falar = () => ({ texto: `A estrada do sul leva às Ruínas Celestes. Lá vivem monstros dos níveis 45 a 70 e, no fundo, o Titã da Fonte. Só deixo passar quem tem nível de base ${G.NIVEL_RUINAS} ou mais.`, opcoes: [tchau] });
  G.TELEPORTES.push({ id: 'ruinas', nome: 'Ruínas Celestes', x: 80, y: 150, preco: 600, nivel: G.NIVEL_RUINAS });
})();

// v0.18: Renascimento, parte 2 — as transcendentes da Vidente, da Sombra e do Feirante.
(function () {
  'use strict';
  const G = window.G;
  const H = (o) => Object.assign({ max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false }, o);
  const pct = (v) => Math.round(v * 100);
  G.MILAGRE_RECARGA = 5 * 60 * 1000;

  // ---------- itens ----------
  G.ITENS.pocaoSuprema = { nome: 'Poção Suprema', desc: 'Recupera 1.200 de HP e 200 de SP. Só um Grão-Alquimista sabe preparar.', usavel: true, cura: 1200, sp: 200, preco: 4000 };
  G.RECEITAS.pocao.push({ id: 'pocaoSuprema', mats: { jubaQuimera: 1, essenciaEspectral: 1, mel: 3 }, nivel: 1, hab: 'pocaoSuprema' });

  // ---------- habilidades ----------
  Object.assign(G.HABS, {
    // ----- Sumo Sacerdote -----
    milagre: H({
      nome: 'Milagre', classe: 'sumo', max: 5, sigla: 'Mi', cor: '#fff6c0',
      resumo: 'Quando você cairia, a luz te levanta de novo, com muita vida e o SP cheio. Funciona separado da Graça Divina, uma vez a cada 5 minutos.',
      desc: (lv) => `Levanta com ${30 + lv * 14}% do HP e todo o SP. Uma vez a cada 5 minutos.`,
    }),
    hinoSagrado: H({
      nome: 'Hino Sagrado', classe: 'sumo', tipo: 'buff', sigla: 'HS', cor: '#f0e08a',
      sp: () => 40, recarga: 1000,
      resumo: 'Um hino que renova as forças: HP e SP voltam bem mais rápido.',
      desc: (lv) => `Recuperação de HP e SP +${lv * 15}% por 120 s.`,
      efeito: (c, lv) => c.buff('hinoSagrado', lv, 120000),
    }),
    cruzSagrada: H({
      nome: 'Cruz Sagrada', classe: 'sumo', tipo: 'area', alcance: 9, req: { hinoSagrado: 1 }, sigla: 'CS', cor: '#ffe060',
      sp: () => 45, conj: () => 1200, recarga: 3000,
      resumo: 'Uma cruz de luz se acende no chão: dano mágico em quem estiver nela. Monstros sombrios levam o dobro.',
      desc: (lv) => `${pct(2 + lv * 0.3)}% de dano mágico numa cruz de 3 casas para cada lado.`,
      efeito: (c, lv, m, pt) => {
        for (const [dx, dy] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [3, 0], [-3, 0], [0, 3], [0, -3]]) c.efeitoArea(pt.gx + dx, pt.gy + dy, 1, 0xfff0a0);
        for (const a of c.monstrosEm(pt.gx, pt.gy, 3.6)) {
          const dx = Math.abs(a.gx - pt.gx), dy = Math.abs(a.gy - pt.gy);
          if (Math.min(dx, dy) <= 0.9) c.danoMagico(a, (2 + lv * 0.3) * (a.d.sombrio ? 2 : 1), { cor: '#fff3a0' });
        }
      },
    }),
    // ----- Mestre Asceta -----
    punhoFinal: H({
      nome: 'Punho Final', classe: 'asceta', tipo: 'alvo', alcance: 'arma', req: { esferas: 1 }, sigla: 'PF', cor: '#ff6a2a',
      sp: () => 10, recarga: 5000,
      resumo: 'Põe tudo num golpe só: gasta todas as esferas e todo o SP que sobrou. Quanto mais esferas e SP, maior o dano.',
      desc: (lv) => `Dano de ${pct(3 + lv * 0.3)}% + ${pct(0.9)}% por esfera + 1% por SP gasto, ignorando 50% da defesa. Precisa de 1 esfera.`,
      efeito: (c, lv, m) => {
        const n = c.p.esferas || 0;
        if (!n) { c.numero(c.h, 'Sem esferas', '#ffd27a', false); return; }
        const sp = c.p.sp; c.p.sp = 0; c.p.esferas = 0; c.recalcular();
        c.golpe(c.h, m);
        c.efeitoArea(m.gx, m.gy, 2, 0xff8a3a);
        c.cameras.main.shake(260, 0.01); c.cameras.main.flash(120, 255, 200, 120);
        c.danoFisico(m, 3 + lv * 0.3 + n * 0.9 + sp / 100, { ignoraDef: 0.5, sempre: true, cor: '#ffb040' });
        G.ui.atualizar();
      },
    }),
    esferasCelestes: H({
      nome: 'Esferas Celestes', classe: 'asceta', max: 5, sigla: 'EC', cor: '#ffe08a',
      resumo: 'Você junta 2 esferas a mais, e elas voltam sozinhas com o tempo, mesmo lutando.',
      desc: (lv) => `+2 esferas no máximo. Ganha 1 esfera a cada ${12 - lv * 2} s.`,
    }),
    chuvaGolpes: H({
      nome: 'Chuva de Golpes', classe: 'asceta', tipo: 'proprio', sigla: 'CG', cor: '#e88a3a',
      sp: () => 35, recarga: 3000,
      resumo: 'Uma sequência de 5 socos em volta: acerta todos os monstros perto.',
      desc: (lv) => `5 golpes de ${pct(0.5 + lv * 0.08)}% em quem estiver a até 2 casas.`,
      efeito: (c, lv) => {
        for (let k = 0; k < 5; k++) c.time.delayedCall(k * 120, () => {
          c.efeitoArea(c.h.gx, c.h.gy, 2.1, 0xffb070);
          for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.1)) { c.golpe(c.h, m); c.danoFisico(m, 0.5 + lv * 0.08, { acerto: 50 }); }
        });
      },
    }),
    // ----- Lâmina Fantasma -----
    corteSonico: H({
      nome: 'Corte Sônico', classe: 'fantasma', tipo: 'alvo', alcance: 'arma', sigla: 'CS', cor: '#c8c0ff',
      sp: () => 40, recarga: 3000,
      resumo: 'Oito cortes tão rápidos que mal dá para ver.',
      desc: (lv) => `8 golpes de ${pct(0.6 + lv * 0.08)}% cada.`,
      efeito: (c, lv, m) => {
        for (let k = 0; k < 8; k++) c.time.delayedCall(k * 75, () => { if (m.vivo) { c.golpe(c.h, m); c.danoFisico(m, 0.6 + lv * 0.08, { acerto: 30, cor: '#e0d8ff' }); } });
      },
    }),
    venenoMortal: H({
      nome: 'Veneno Mortal', classe: 'fantasma', tipo: 'buff', max: 5, sigla: 'VM', cor: '#5ab02a',
      sp: () => 35, recarga: 1000,
      resumo: 'Um veneno terrível na lâmina: envenena mais, dói mais, e às vezes derruba na hora um monstro comum (chefes resistem).',
      desc: (lv) => `30% de chance de envenenar a cada golpe. Veneno +${lv * 20}% mais forte e ${lv}% de chance por segundo de derrubar o monstro envenenado. 60 s.`,
      efeito: (c, lv) => c.buff('venenoMortal', lv, 60000),
    }),
    ataqueSombras: H({
      nome: 'Ataque das Sombras', classe: 'fantasma', tipo: 'alvo', alcance: 7, req: { corteSonico: 3 }, sigla: 'AS', cor: '#6a5ab0',
      sp: () => 30, recarga: 3000,
      resumo: 'Some e aparece atrás do monstro com um golpe crítico garantido.',
      desc: (lv) => `Salta para trás do alvo e acerta ${pct(2.5 + lv * 0.3)}%, sempre crítico. Alcance de 7 casas.`,
      efeito: (c, lv, m) => { c.saltar(m, true); c.danoFisico(m, 2.5 + lv * 0.3, { crit: 1000 }); },
    }),
    // ----- Vigarista Mestre -----
    chuvaMoedas: H({
      nome: 'Chuva de Moedas', classe: 'vigarista', tipo: 'area', alcance: 7, sigla: 'CM', cor: '#ffd23f',
      sp: () => 30, recarga: 3000,
      resumo: 'Joga um punhado de moedas com força: dói muito, mas custa caro.',
      desc: (lv) => `Gasta ${lv * 60} moedas. Dano de ${lv * 120} + 4× SOR em todos numa área de 2,5 casas, sem errar.`,
      efeito: (c, lv, m, pt) => {
        const custo = lv * 60;
        if (c.p.dinheiro < custo) { G.ui.log(`A Chuva de Moedas precisa de ${custo} moedas.`, 'perigo'); return; }
        c.p.dinheiro -= custo;
        c.chuva(pt, 2.5, 1, 0, 0xffd23f, (a) => c.danoFixo(a, Math.round(lv * 120 + c.der.atrEf.sor * 4)));
        G.ui.atualizar();
      },
    }),
    golpeSorte: H({
      nome: 'Golpe de Sorte', classe: 'vigarista', tipo: 'alvo', alcance: 'arma', sigla: 'GS', cor: '#7ad07a',
      sp: () => 25, recarga: 1500,
      resumo: 'Um golpe que depende da sorte, e por isso nunca falha: sempre crítico.',
      desc: (lv) => `Dano de ${pct(1.5 + lv * 0.2)}% + 2% por ponto de SOR, sempre crítico.`,
      efeito: (c, lv, m) => {
        const mult = 1.5 + lv * 0.2 + c.der.atrEf.sor * 0.02;
        if (c.der.arco) c.flecha(m, () => c.danoFisico(m, mult, { crit: 1000 }));
        else { c.golpe(c.h, m); c.danoFisico(m, mult, { crit: 1000 }); }
      },
    }),
    mestreDisfarces: H({
      nome: 'Mestre dos Disfarces', classe: 'vigarista', tipo: 'buff', max: 5, sigla: 'MD', cor: '#8a6a9a',
      sp: () => 30, recarga: 3000,
      resumo: 'Disfarçado, os monstros não prestam atenção em você. O disfarce cai quando você ataca.',
      desc: (lv) => `Monstros não atacam sozinhos por até ${30 + lv * 15} s, e +${lv * 4} de esquiva enquanto durar.`,
      efeito: (c, lv) => c.buff('mestreDisfarces', lv, (30 + lv * 15) * 1000),
    }),
    // ----- Mestre Forjador -----
    forjaMestra: H({
      nome: 'Forja Mestra', classe: 'mestreForjador', max: 5, req: { forjarArmas: 1 }, sigla: 'FM', cor: '#e8a040',
      resumo: 'Mãos de mestre na forja: mais chance de dar certo, de sair Bem-feita e de a arma ganhar um encaixe a mais.',
      desc: (lv) => `Forja +${lv * 2}% de chance. Bem-feita +${lv * 4}%. ${lv * 4}% de chance de +1 encaixe.`,
    }),
    marteloSismico: H({
      nome: 'Martelo Sísmico', classe: 'mestreForjador', tipo: 'proprio', sigla: 'MS', cor: '#b0703a',
      sp: () => 40, recarga: 3000,
      resumo: 'Bate o martelo com tanta força que o chão treme longe: machuca e atordoa.',
      desc: (lv) => `Dano de ${pct(2 + lv * 0.3)}% a até 3,2 casas. ${40 + lv * 4}% de chance de atordoar por 2,5 s.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 3.3, 0xd8a060);
        c.cameras.main.shake(300, 0.012);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 3.2)) if (c.danoFisico(m, 2 + lv * 0.3, { acerto: 100 }) && m.vivo && Math.random() * 100 < 40 + lv * 4) c.atordoar(m, 2500);
      },
    }),
    fogoForja: H({
      nome: 'Fogo da Forja', classe: 'mestreForjador', tipo: 'buff', max: 5, sigla: 'FF', cor: '#ff5a2a',
      sp: () => 35, recarga: 1000,
      resumo: 'A arma fica em brasa: vira elemento Fogo e bate mais forte.',
      desc: (lv) => `Arma de Fogo (+10% de dano) e +${lv * 5}% de ataque por 60 s.`,
      efeito: (c, lv) => c.buff('fogoForja', lv, 60000),
    }),
    // ----- Grão-Alquimista -----
    bombaAcida: H({
      nome: 'Bomba Ácida', classe: 'graoAlquimista', tipo: 'area', alcance: 7, sigla: 'BA', cor: '#a0e040',
      sp: () => 40, recarga: 3000,
      resumo: 'Uma bomba de ácido: o dano ignora a defesa, e a armadura dos monstros fica fraca por um tempo.',
      desc: (lv) => `${pct(1.8 + lv * 0.25)}% de dano ignorando a defesa, numa área de 2,2 casas. Defesa −30% por 8 s.`,
      efeito: (c, lv, m, pt) => {
        c.efeitoArea(pt.gx, pt.gy, 2.3, 0xb0f040);
        for (const a of c.monstrosEm(pt.gx, pt.gy, 2.2)) {
          c.danoFisico(a, 1.8 + lv * 0.25, { ignoraDef: 1, sempre: true, cor: '#c8f070' });
          if (a.vivo) { a.defRed = 0.3; a.defRedAte = Date.now() + 8000; }
        }
      },
    }),
    pocaoSuprema: H({
      nome: 'Poção Suprema', classe: 'graoAlquimista', max: 1, sigla: 'PS', cor: '#f0f0ff',
      resumo: 'Ensina a receita da Poção Suprema no laboratório (Preparar Poções): 1 Juba de Quimera, 1 Essência Espectral e 3 Mel.',
      desc: () => 'A Poção Suprema recupera 1.200 de HP e 200 de SP.',
    }),
    transmutar: H({
      nome: 'Transmutação', classe: 'graoAlquimista', tipo: 'proprio', max: 5, sigla: 'Tr', cor: '#c08ae0',
      sp: () => 20, recarga: 1000,
      resumo: 'Transforma 10 materiais iguais de nível alto (que valem 1.000 moedas ou mais) em 1 Pedra Encantada: com ela, o refino que falha não quebra a peça.',
      desc: (lv) => `10 materiais iguais viram 1 Pedra Encantada (o refino que falha com ela não quebra a peça). ${lv * 6}% de chance de sair 2.`,
      efeito: (c, lv) => G.Renasc.abrirTransmutar(c, lv),
    }),
  });
  for (const id in G.HABS) G.HABS[id].id = id;

  // ---------- armas do nível 60 ----------
  const E = (o) => Object.assign({ classes: null, nivel: 60, atk: 0, matk: 0, def: 0, enc: 1, nArma: 3, bonus: null, loja: true, duasMaos: false }, o);
  const PECAS = {
    macaAurora: E({ nome: 'Maça da Aurora', tipo: 'arma', arma: 'maca', atk: 70, matk: 60, classes: ['sumo'], bonus: { int: 3, sp: 60 }, preco: 29000, cor: '#fff0b0' }),
    manoplasCelestes: E({ nome: 'Manoplas Celestes', tipo: 'arma', arma: 'manoplas', atk: 88, classes: ['asceta'], bonus: { agi: 3, crit: 3 }, preco: 29000, cor: '#ffd84a' }),
    katarFantasma: E({ nome: 'Katar Fantasma', tipo: 'arma', arma: 'katar', atk: 96, classes: ['fantasma'], duasMaos: true, bonus: { crit: 5 }, preco: 30000, cor: '#c8c0ff' }),
    arcoFortuna: E({ nome: 'Arco da Fortuna', tipo: 'arma', arma: 'arco', atk: 80, classes: ['vigarista'], duasMaos: true, bonus: { sor: 4, agi: 2 }, preco: 29000, cor: '#e8c04a' }),
    marteloMestre: E({ nome: 'Martelo Mestre', tipo: 'arma', arma: 'martelo', atk: 98, classes: ['mestreForjador'], duasMaos: true, bonus: { for: 3, des: 2 }, preco: 30000, cor: '#e8a040' }),
    espadaFilosofal: E({ nome: 'Espada Filosofal', tipo: 'arma', arma: 'espada', atk: 66, matk: 40, classes: ['graoAlquimista'], bonus: { int: 3, prepara: 10 }, preco: 29000, cor: '#c08ae0' }),
  };
  for (const id in PECAS) { PECAS[id].id = id; G.EQUIPS[id] = PECAS[id]; }
  G.LOJAS.brigida.itens.push(...Object.keys(PECAS));
  Object.assign(G.ARMA_INICIAL, { sumo: 'macaAurora', asceta: 'manoplasCelestes', fantasma: 'katarFantasma', vigarista: 'arcoFortuna', mestreForjador: 'marteloMestre', graoAlquimista: 'espadaFilosofal' });
  for (const id of ['arcoCurto', 'arcoComposto']) if (G.EQUIPS[id] && G.EQUIPS[id].classes) G.EQUIPS[id].classes.push('vigarista');

  // ---------- classes ----------
  const base = G.CLASSES.lorde;
  const T = (o) => Object.assign({ trans: true, max: 70, mestre: 'selene', teste: base.teste }, o);
  Object.assign(G.CLASSES, {
    sumo: T({ nome: 'Sumo Sacerdote', base: 'sacerdote', hp: 1.45, sp: 2.7, aspd: 0.98, sprite: 'heroiSumo', foco: 'INT e VIT',
      resumo: 'O Sacerdote transcendente: milagres, hinos que renovam e a Cruz Sagrada.', habs: ['milagre', 'hinoSagrado', 'cruzSagrada'] }),
    asceta: T({ nome: 'Mestre Asceta', base: 'monge', hp: 1.8, sp: 1.8, aspd: 0.82, sprite: 'heroiAsceta', foco: 'FOR e AGI',
      resumo: 'O Monge transcendente: esferas que não acabam e o Punho Final.', habs: ['punhoFinal', 'esferasCelestes', 'chuvaGolpes'] }),
    fantasma: T({ nome: 'Lâmina Fantasma', base: 'lamina', hp: 1.5, sp: 1.35, aspd: 0.77, sprite: 'heroiFantasma', foco: 'AGI e FOR',
      resumo: 'A Lâmina Oculta transcendente: cortes velozes, veneno mortal e ataques pelas costas.', habs: ['corteSonico', 'venenoMortal', 'ataqueSombras'] }),
    vigarista: T({ nome: 'Vigarista Mestre', base: 'trapaceiro', hp: 1.4, sp: 1.45, aspd: 0.88, sprite: 'heroiVigarista', foco: 'DES, AGI e SOR',
      resumo: 'O Trapaceiro transcendente: sorte, disfarces e uma chuva de moedas.', habs: ['chuvaMoedas', 'golpeSorte', 'mestreDisfarces'] }),
    mestreForjador: T({ nome: 'Mestre Forjador', base: 'forjador', hp: 1.8, sp: 1.35, aspd: 0.93, sprite: 'heroiMestreForjador', foco: 'FOR e DES',
      resumo: 'O Forjador transcendente: forja de mestre, martelo que faz o chão tremer e arma em brasa.', habs: ['forjaMestra', 'marteloSismico', 'fogoForja'] }),
    graoAlquimista: T({ nome: 'Grão-Alquimista', base: 'alquimista', hp: 1.45, sp: 1.8, aspd: 0.98, sprite: 'heroiGraoAlquimista', foco: 'INT e DES',
      resumo: 'O Alquimista transcendente: bomba ácida, a Poção Suprema e a Transmutação.', habs: ['bombaAcida', 'pocaoSuprema', 'transmutar'] }),
  });
  Object.assign(G.TRANS, { sacerdote: 'sumo', monge: 'asceta', lamina: 'fantasma', trapaceiro: 'vigarista', forjador: 'mestreForjador', alquimista: 'graoAlquimista' });

  // ---------- regras que precisam do jogo ----------
  // Encaixes de uma peça (a Forja Mestra pode dar +1)
  G.encPeca = (e) => ((G.EQUIPS[e.id] && G.EQUIPS[e.id].enc) || 0) + (e.encExtra || 0);
  const chanceFab0 = G.chanceFab;
  G.chanceFab = (tipo, p, der) => Math.min(95, chanceFab0(tipo, p, der) + (tipo === 'forja' ? (p.hab.forjaMestra || 0) * 2 : 0));
  G.maxEsferas = (c) => c.nivelHab('esferas') + (c.nivelHab('esferasCelestes') ? 2 : 0);
  G.HABS.esferas.efeito = (c) => c.ganharEsfera(G.maxEsferas(c));

  Object.assign(G.Renasc, {
    // Milagre do Sumo Sacerdote: ao cair, levanta (uma vez a cada 5 minutos, separado da Graça Divina)
    milagre(c) {
      const lv = c.nivelHab('milagre'), agora = Date.now();
      if (!lv || (G.recargas.milagre || 0) > agora) return false;
      G.recargas.milagre = agora + G.MILAGRE_RECARGA;
      c.p.hp = Math.max(1, Math.round(c.der.hpMax * Math.min(1, 0.3 + lv * 0.14)));
      c.p.sp = c.der.spMax;
      c.efeitoNivel('Milagre!', '#fff6c0');
      c.cameras.main.flash(400, 255, 250, 220);
      G.ui.log('Um Milagre levantou você! Ele volta a funcionar em 5 minutos.', 'nivel');
      G.ui.atualizar();
      return true;
    },
    // A cada segundo: esferas que voltam sozinhas
    tick(c, dt) {
      const ec = c.nivelHab('esferasCelestes');
      if (!ec || c.morto) return;
      c.tEsfera = (c.tEsfera || 0) + dt;
      if (c.tEsfera >= 12 - ec * 2) {
        c.tEsfera = 0;
        const max = G.maxEsferas(c);
        if (max && (c.p.esferas || 0) < max) { c.p.esferas = (c.p.esferas || 0) + 1; c.recalcular(); }
      }
    },
    // Transmutação: materiais de nível alto (10 iguais) → Pedra Encantada (v0.19.4; antes era Pedra de Refino, que a Brígida vende barato)
    transmutaveis(p) {
      return Object.keys(p.inv).filter((k) => {
        const it = G.ITENS[k];
        return it && !it.usavel && !it.carta && !it.missao && (it.preco || 0) >= 1000 && !['lagrimaFonte', 'poEstrela', 'pedraRefino', 'pedraEncantada'].includes(k) && p.inv[k] >= 10;
      });
    },
    abrirTransmutar(c, lv) {
      const p = c.p, nome = 'Transmutação', lista = G.Renasc.transmutaveis(p);
      if (!lista.length) { G.ui.dialogo(nome, 'Você precisa de 10 materiais iguais que valham 1.000 moedas ou mais (das Ruínas Celestes, da Caverna de Âmbar…).', [{ texto: 'Fechar' }]); return; }
      G.ui.dialogo(nome, 'Escolha o material: 10 deles viram 1 Pedra Encantada. Com ela, o refino que falha não quebra a peça.', lista.map((k) => ({
        texto: `${G.nomeItem(k)} (você tem ${p.inv[k]})`,
        acao: () => {
          if ((p.inv[k] || 0) < 10) return;
          p.inv[k] -= 10; if (p.inv[k] <= 0) delete p.inv[k];
          const n = Math.random() * 100 < lv * 6 ? 2 : 1;
          c.ganharItem('pedraEncantada', n);
          c.efeitoFab(true, false);
          G.ui.log(`Transmutação: 10 ${G.nomeItem(k)} viraram ${n > 1 ? '2 Pedras Encantadas' : '1 Pedra Encantada'}!`, 'nivel');
          G.ui.atualizar(); c.salvar();
          G.Renasc.abrirTransmutar(c, lv);
        },
      })).concat([{ texto: 'Fechar' }]));
    },
  });
})();
