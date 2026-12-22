// Dados do jogo: itens, monstros, atributos, fórmulas e salvamento.
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  G.NOME = 'Reinos de Elúria';
  G.VERSAO = '0.24.0';

  // cura: HP recuperado ao usar · sp: SP recuperado · preco: preço na loja (vende-se pela metade)
  G.ITENS = {
    pocao: { nome: 'Poção Vermelha', desc: 'Recupera 50 de HP.', usavel: true, cura: 50, preco: 50 },
    pocaoLaranja: { nome: 'Poção Laranja', desc: 'Recupera 120 de HP.', usavel: true, cura: 120, preco: 200 },
    pocaoAzul: { nome: 'Poção Azul', desc: 'Recupera 40 de SP.', usavel: true, sp: 40, preco: 400 },
    penaRetorno: { nome: 'Pena de Retorno', desc: 'Leva você de volta à praça de Valdora.', usavel: true, retorno: true, preco: 120 },
    cenoura: { nome: 'Cenoura', desc: 'Crocante. Recupera 20 de HP.', usavel: true, cura: 20, preco: 12 },
    mel: { nome: 'Mel', desc: 'Doce e energético. Recupera 70 de HP e 10 de SP.', usavel: true, cura: 70, sp: 10, preco: 80 },
    gosma: { nome: 'Gosma Pegajosa', desc: 'Material grudento deixado pelas Gosminhas.', preco: 8 },
    chifre: { nome: 'Chifre Pequeno', desc: 'Chifre de uma Lebrinha-de-Chifre.', preco: 14 },
    esporo: { nome: 'Esporo Saltitante', desc: 'Um esporo que ainda pula sozinho.', preco: 20 },
    casca: { nome: 'Casca de Besouro', desc: 'Leve e muito dura.', preco: 36 },
    pelo: { nome: 'Pelo de Lobo', desc: 'Pelo cinzento e macio do Lobo da Campina.', preco: 50 },
    ferrao: { nome: 'Ferrão', desc: 'Pontudo. Cuidado ao guardar.', preco: 44 },
    galho: { nome: 'Galho Seco', desc: 'Pedaço de um Toquinho distraído.', preco: 70 },
    poFada: { nome: 'Pó de Fada', desc: 'Brilha no escuro e faz espirrar.', preco: 110 },
    teia: { nome: 'Teia', desc: 'Fios fortes de Aranha-Musgo.', preco: 150 },
    musgo: { nome: 'Musgo', desc: 'Úmido e cheiroso.', preco: 120 },
    galhada: { nome: 'Galhada', desc: 'Chifre ramificado de um Cervo Ancião.', preco: 260 },
    placa: { nome: 'Placa de Pedra', desc: 'Pedaço da couraça de um Tatu-Pedra.', preco: 180 },
    ambar: { nome: 'Âmbar Bruto', desc: 'Resina dourada endurecida.', preco: 240 },
    pena: { nome: 'Pena Negra', desc: 'Pena brilhante de Corvo Ladrão.', preco: 300 },
    nucleo: { nome: 'Núcleo de Pedra', desc: 'Ainda pulsa com uma luz azul.', preco: 500 },
    moeda: { nome: 'Moeda Antiga', desc: 'Moeda de um reino esquecido. Os comerciantes pagam bem por ela.', preco: 800 },
  };
  // O que a loja de Valdora vende
  G.LOJA = ['pocao', 'pocaoLaranja', 'pocaoAzul', 'penaRetorno', 'cenoura'];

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
      drops: [['poFada', 0.4], ['pocaoAzul', 0.06]], voa: true, sombra: 0.6, passo: 6 }),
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
    // Campo de treino de Valdora (teste do Patrulheiro): não anda nem ataca
    alvoTreino: M({ nome: 'Alvo de Treino', nivel: 1, hp: 1, atk: [0, 0], esq: 0, prec: 0, xp: 0, xpc: 0, vel: 0, atraso: 1e9,
      drops: [], treino: true, sombra: 0.6, ori: 0.92 }),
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
  G.xpBase = (lv) => Math.floor(20 * Math.pow(lv, 1.6));
  G.custoAtr = (v) => Math.floor((v - 1) / 10) + 1;
  G.pontosPorNivel = (lv) => 3 + Math.floor(lv / 5);
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Valores derivados: atributos + classe + habilidades passivas + efeitos ativos (buffs)
  G.derivados = function (p, buffs) {
    buffs = buffs || {};
    const c = G.CLASSES[p.classe] || G.CLASSES.aprendiz, lv = p.nivel;
    const hab = (id) => p.hab[id] || 0, bf = (id) => (buffs[id] ? buffs[id].lv : 0);
    const eq = G.bonusEquip(p), b = (k) => eq[k] || 0;
    const s = Object.assign({}, p.atr);
    for (const k of ['for', 'agi', 'vit', 'int', 'des', 'sor']) s[k] += b(k);
    s.for += bf('bencao') + bf('gritoFeira');
    s.int += bf('bencao');
    s.des += bf('bencao') + bf('concentracao');
    s.agi += bf('concentracao') + bf('passoDivino');
    const musica = 1 + hab('maestriaMusical') * 0.1; // canções do Bardo
    const tipoArma = eq.arma ? eq.arma.arma : null, pesada = !!(eq.arma && eq.arma.duasMaos && ['espada', 'machado', 'montante'].includes(tipoArma));
    const ren = p.renasc ? 1 + G.BONUS_RENASCIDO : 1; // v0.17: renascido tem +25% de HP e SP
    const hpMax = Math.floor((40 + lv * 12 * c.hp) * (1 + s.vit * 0.03) * ren) + b('hp');
    const spMax = Math.floor((10 + lv * 3 * c.sp) * (1 + s.int * 0.04) * ren) + hab('fe') * 10 + b('sp');
    // Arco: ataca de longe e o dano vem da Destreza; nas outras armas, da Força
    const arco = !!(eq.arma && eq.arma.arma === 'arco');
    const forte = arco ? s.des : s.for, fraco = arco ? s.for : s.des;
    return {
      atrEf: s, hpMax, spMax,
      atk: Math.round((4 + forte * 2 + Math.floor(fraco / 4) + Math.floor(s.sor / 5) + b('atk')
        + (tipoArma === 'espada' || tipoArma === 'montante' ? hab('maestria') * 4 : 0)
        + (tipoArma === 'maca' ? hab('maestriaMaca') * 4 : 0) + (tipoArma === 'martelo' || tipoArma === 'machado' ? hab('maestriaMartelo') * 4 : 0) + bf('elixirAmbar') * 20 + (tipoArma === 'katar' ? hab('maestriaKatar') * 4 : 0) + (p.esferas || 0) * 3 + bf('gritoFeira') * 3
        + (pesada ? hab('maestriaMontante') * 5 : 0) + Math.round(bf('cancaoCoragem') * 3 * musica) + Math.round(bf('cancaoBravura') * 3 * musica)) * (1 + bf('gritoGuerra') * 0.06) * (1 + bf('furiaLorde') * 0.04) * (1 + bf('fogoForja') * 0.05)),
      matk: Math.round((2 + s.int * 2 + Math.pow(Math.floor(s.int / 7), 2) + b('matk')) * (1 + hab('menteAmpla') * 0.03 + hab('menteCelestial') * 0.03)),
      prec: lv + s.des + 50 + (arco ? hab('olhoGaviao') : 0) + b('prec') + bf('olhoAguia') * 3,
      esq: lv + s.agi + hab('esquivaTreinada') * 3 + b('esq') + bf('mestreDisfarces') * 4,
      crit: Math.round((1 + s.sor * 0.3 + b('crit') + hab('sentidosAgucados') * 0.5 + bf('olhoAguia') + (tipoArma === 'katar' ? hab('maestriaKatar') * 0.5 : 0)) * 10) / 10,
      def: Math.max(0, Math.floor(s.vit / 2) + Math.floor(lv / 4) + b('def') + (eq.escudo ? hab('maestriaEscudo') * 2 : 0) - bf('gritoGuerra') * 2 + bf('corpoFerro') * 6 + bf('revestir') * 5 + bf('protecaoAj') * 8 + bf('auraProtetora') * 3 + Math.round(bf('cancaoBravura') * 2 * musica)),
      atraso: Math.round(Math.max(300, (1300 - s.agi * 14 - s.des * 4) * c.aspd * (1 - b('aspd') / 100) * (1 - bf('melodiaVeloz') * 0.02 * musica) * (1 - bf('furiaFerreiro') * 0.04) * (1 - bf('furiaLorde') * 0.03))),
      alcance: arco ? 5 + Math.floor(hab('olhoGaviao') / 3) + Math.floor(hab('sentidosAgucados') / 4) + (buffs.olhoAguia ? 1 + Math.floor(bf('olhoAguia') / 5) : 0) : 1.45,
      escudo: eq.escudo || null,
      conj: Math.max(0.3, 1 - hab('leituraRapida') * 0.05 - hab('menteCelestial') * 0.02 - b('conj') / 100),
      arco, drop: b('drop'), elem: eq.elem || (buffs.fogoForja ? 'fogo' : null),
      regenHp: Math.round((1 + Math.floor(hpMax / 100 + s.vit / 5) + hab('folego') * 3 + hab('vigorSagrado') * 5 + bf('auraProtetora') * 8) * (1 + bf('baladaDescanso') * 0.1 * musica + bf('hinoSagrado') * 0.15)),
      regenSp: Math.round((1 + Math.floor(spMax / 100 + s.int / 6) + hab('menteSerena') * 2) * (1 + bf('baladaDescanso') * 0.1 * musica + bf('hinoSagrado') * 0.15)),
      vel: 3.4 * (bf('passoDivino') ? 1.25 : 1) * (1 + b('vel') / 100) * (buffs.montaria ? 1.35 : 1) * (buffs.muralhaEscudo ? 0.7 : 1) * (1 + bf('melodiaVeloz') * 0.02 * musica) * (buffs.corpoFerro ? 0.8 : 1) * (1 + bf('fugaRapida') * 0.1 + (buffs.fugaRapida ? 0.4 : 0)),
    };
  };

  G.chanceAcerto = (der, m) => G.clamp(der.prec - m.esq + 30, 5, 95);
  G.chanceSofrer = (der, m) => G.clamp(m.prec + 70 - der.esq, 5, 95);

  // Ponto de partida e de volta à vida
  G.INICIO = { mapa: 'valdora', x: 74, y: 71 };

  // v0.22.2: aparência do herói (escolhida ao criar; o Seu Abílio muda o cabelo depois). Vale para todas as classes.
  G.APARENCIA = {
    peles: [['#f8dcc2', 'Bem clara'], ['#f0c6a0', 'Clara'], ['#e2ad80', 'Morena clara'], ['#c88a5c', 'Morena'], ['#9a6442', 'Escura'], ['#6e4429', 'Bem escura']],
    penteados: [['curto', 'Curto'], ['espetado', 'Espetado'], ['longo', 'Longo'], ['rabo', 'Rabo de cavalo'], ['coque', 'Coque'], ['trancas', 'Tranças']],
    cabelos: [['#2a1d15', 'Preto'], ['#6b3e22', 'Castanho'], ['#a8703e', 'Castanho claro'], ['#e9c060', 'Loiro'], ['#c4522a', 'Ruivo'], ['#d8d6d0', 'Prateado'], ['#4a6ac0', 'Azul'], ['#e07aa8', 'Rosa']],
    barbas: [['sem', 'Sem barba'], ['curta', 'Barba curta'], ['longa', 'Barba longa']],
  };
  G.visualPadrao = () => ({ pele: '#f0c6a0', cabelo: '#6b3e22', penteado: 'curto', barba: 'sem' });
  // só aceita o que está nas listas; o que faltar volta ao padrão
  G.visualValido = function (v) {
    const o = v && typeof v === 'object' ? v : {}, pad = G.visualPadrao(), A = G.APARENCIA, tem = (lista, x) => lista.some((i) => i[0] === x);
    return {
      pele: tem(A.peles, o.pele) ? o.pele : pad.pele,
      cabelo: tem(A.cabelos, o.cabelo) ? o.cabelo : pad.cabelo,
      penteado: tem(A.penteados, o.penteado) ? o.penteado : pad.penteado,
      barba: tem(A.barbas, o.barba) ? o.barba : pad.barba,
    };
  };
  G.nomeAparencia = (lista, x) => { const i = G.APARENCIA[lista].find((a) => a[0] === x); return i ? i[1] : ''; };

  G.novoEstado = (nome, visual) => ({
    v: 10, nome: nome || 'Aventureiro',
    nivel: 1, xp: 0, nivelClasse: 1, xpc: 0,
    pontos: 5, pontosHab: 0,
    atr: { for: 5, agi: 5, vit: 5, int: 5, des: 5, sor: 5 },
    hp: null, sp: null,
    inv: { pocao: 3 }, dinheiro: 100,
    classe: 'aprendiz', hab: {},
    barra: ['i:pocao', null, null, null, null, null],
    equips: [{ uid: 1, id: 'faca', ref: 0, cartas: [] }, { uid: 2, id: 'roupaAlgodao', ref: 0, cartas: [] }], uidSeq: 2,
    equipado: { arma: 1, escudo: null, cabeca: null, rosto: null, corpo: 2, capa: null, pes: null, acess1: null, acess2: null },
    teste: null,
    mapa: G.INICIO.mapa, x: G.INICIO.x, y: G.INICIO.y,
    missoes: { lia: 0 }, contaLia: 0,
    miss: G.novoMiss ? G.novoMiss() : null, // v0.9: missões e história
    aj: null, // v0.13: ajudante contratado
    pet: null, ovos: [], // v0.12: bichinho solto e ovos guardados
    bau: { itens: {}, equips: [] }, visitados: { valdora: 1 }, retorno: null, // v0.11: armazém, teleporte e ponto de retorno
    conq: G.novoConq ? G.novoConq() : null, // v0.15: conquistas
    tinta: null, semChapeu: false, // v0.14: cor da roupa e chapéu escondido no desenho
    visual: G.visualValido(visual), // v0.22.2: pele, cabelo, penteado e barba
    renasc: null, // v0.17: { de, base, quando } depois de renascer
    titulo: null, // v0.10: "Herói de Elúria" no fim da história
    chefes: {}, // quando cada chefe pode voltar (Date.now())
    montaria: 'cavalo', companheiro: 'falcao', // escolhidos no Estábulo
  });

  // v0.22.1: 3 espaços de personagem. O espaço 1 usa a chave de sempre (o save de antes vira o espaço 1).
  G.ESPACOS = 3;
  G.chaveEspaco = (n) => (n === 1 ? 'eluria-save-v1' : 'eluria-save-v1-' + n);
  const CHAVE_ESP = 'eluria-espaco', CHAVE_QUANDO = 'eluria-espacos';
  const ler = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const quandoEspacos = () => { try { return JSON.parse(ler(CHAVE_QUANDO)) || {}; } catch (e) { return {}; } };
  G.espacoTemSave = (n) => !!ler(G.chaveEspaco(n));
  // o espaço em uso: o último jogado; se ele estiver vazio, o espaço com save jogado há menos tempo
  G.espaco = (() => {
    const n = Number(ler(CHAVE_ESP));
    if (n >= 1 && n <= G.ESPACOS && G.espacoTemSave(n)) return n;
    const q = quandoEspacos();
    let melhor = 0;
    for (let i = 1; i <= G.ESPACOS; i++) if (G.espacoTemSave(i) && (!melhor || (q[i] || 0) > (q[melhor] || 0))) melhor = i;
    return melhor || (n >= 1 && n <= G.ESPACOS ? n : 1);
  })();
  G.usarEspaco = function (n) {
    G.espaco = n;
    try { localStorage.setItem(CHAVE_ESP, String(n)); } catch (e) { /* sem armazenamento */ }
  };
  // Resumo dos espaços para a tela inicial: [{ n, p (personagem ou null), quando (ms) }]
  G.resumoEspacos = function () {
    const q = quandoEspacos(), lista = [];
    for (let n = 1; n <= G.ESPACOS; n++) {
      const t = ler(G.chaveEspaco(n));
      lista.push({ n, p: t ? G.carregar(t) : null, quando: q[n] || 0, quebrado: !!t && !G.carregar(t) });
    }
    return lista;
  };
  G.espacoLivre = function () {
    if (!G.espacoTemSave(G.espaco)) return G.espaco;
    for (let n = 1; n <= G.ESPACOS; n++) if (!G.espacoTemSave(n)) return n;
    return 0;
  };
  // texto: um personagem vindo de arquivo (v0.19.3); sem ele, lê o do espaço em uso
  G.carregar = function (texto) {
    try {
      const s = JSON.parse(texto != null ? texto : ler(G.chaveEspaco(G.espaco)));
      if (!s || !s.atr || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(s.v)) return null;
      const base = G.novoEstado(s.nome);
      const p = Object.assign(base, s, {
        atr: Object.assign(base.atr, s.atr),
        inv: Object.assign({}, s.inv || {}),
        missoes: Object.assign(base.missoes, s.missoes || {}),
        hab: Object.assign({}, s.hab || {}),
        equips: s.v >= 4 ? s.equips : base.equips,
        equipado: Object.assign(base.equipado, s.v >= 4 ? s.equipado : {}),
        chefes: Object.assign({}, s.chefes || {}),
        bau: s.bau && s.bau.itens ? s.bau : { itens: {}, equips: [] },
        visitados: Object.assign({ valdora: 1 }, s.visitados || {}),
        ovos: Array.isArray(s.ovos) ? s.ovos : [],
        conq: Object.assign(G.novoConq(), s.conq || {}),
      });
      if (s.v === 1) {
        // O mapa da v0.1 não existe mais: o personagem acorda em Valdora.
        p.mapa = G.INICIO.mapa; p.x = G.INICIO.x; p.y = G.INICIO.y;
      }
      if (s.v < 3) {
        // v0.3: classes e habilidades. Quem já terminou a missão da Lia ganha os Primeiros Socorros.
        if (p.missoes.lia >= 2) p.hab.primeirosSocorros = 1;
        if (p.inv.pocaoLaranja > 0) p.barra[1] = 'i:pocaoLaranja';
      }
      if (!G.CLASSES[p.classe]) p.classe = 'aprendiz';
      if (s.v < 4 && p.classe !== 'aprendiz') {
        // v0.4: armas viraram equipamento. Quem já tem classe ganha a primeira arma dela.
        const e = G.novaPeca(p, G.ARMA_INICIAL[p.classe]);
        p.equipado.arma = e.uid;
      }
      if (!Array.isArray(p.barra) || p.barra.length !== 6) p.barra = base.barra;
      if (s.v < 7 || !p.miss) {
        // v0.9: a missão da Lia vira o começo da história "O Coração de Elúria".
        p.miss = G.novoMiss();
        if (p.missoes.lia >= 2) {
          p.miss.feitas.h0_gosminhas = 1;
          delete p.miss.ativas.h0_gosminhas;
          p.miss.historia = 'h0_clara';
          p.miss.ativas.h0_clara = { conta: 0, vistos: {} };
          p.inv.pedraBrilhante = 1;
        } else if (p.missoes.lia === 1) { p.miss.ativas.h0_gosminhas.conta = Math.min(5, p.contaLia || 0); p.miss.viuLia = 1; }
        if (p.miss.ativas.h0_gosminhas && p.miss.ativas.h0_gosminhas.conta >= 5) p.inv.pedraBrilhante = 1;
      }
      p.miss.ativas = p.miss.ativas || {}; p.miss.feitas = p.miss.feitas || {}; p.miss.mural = p.miss.mural || [];
      if (!p.miss.historia && p.miss.feitas.h3_rainha && !p.miss.feitas.h4_gusmao) {
        // v0.10: quem terminou o Capítulo 3 na v0.9 continua no Capítulo 4
        p.miss.historia = 'h4_gusmao';
        p.miss.ativas.h4_gusmao = { conta: 0, vistos: {} };
      }
      if (!p.miss.historia && p.miss.feitas.h6_festa && !p.miss.feitas.h7_rumores && G.MISSOES.h7_rumores) {
        // v0.18.1: quem já terminou o Capítulo 6 começa o Capítulo 7
        p.miss.historia = 'h7_rumores';
        p.miss.ativas.h7_rumores = { conta: 0, vistos: {} };
      }
      p.conq.cont = Object.assign({ abates: 0, mural: 0, tempo: 0, m: {} }, p.conq.cont);
      p.conq.feitas = p.conq.feitas || {}; p.conq.premios = p.conq.premios || {};
      G.limparSave(p);
      p.v = 10;
      return p;
    } catch (e) {
      return null;
    }
  };
  // v0.19.3: confere o personagem depois de migrar. Tira o que o jogo não conhece (peça, carta, item,
  // missão, habilidade, bichinho, ajudante...) e conserta números estragados: um save ruim nunca trava o jogo.
  G.limparSave = function (p) {
    const inteiro = (v, min, padrao) => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.floor(n)) : padrao; };
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    // números
    p.nome = String(p.nome || 'Aventureiro').slice(0, 24);
    p.visual = G.visualValido(p.visual);
    p.nivel = inteiro(p.nivel, 1, 1);
    p.xp = inteiro(p.xp, 0, 0); p.xpc = inteiro(p.xpc, 0, 0);
    p.pontos = inteiro(p.pontos, 0, 0); p.pontosHab = inteiro(p.pontosHab, 0, 0);
    p.dinheiro = inteiro(p.dinheiro, 0, 0);
    for (const k of ['for', 'agi', 'vit', 'int', 'des', 'sor']) p.atr[k] = inteiro(p.atr[k], 1, 5);
    p.nivelClasse = Math.min(inteiro(p.nivelClasse, 1, 1), G.CLASSES[p.classe].max || 99);
    if (!(typeof p.hp === 'number' && p.hp > 0)) p.hp = null; // vazio = vida cheia
    if (!(typeof p.sp === 'number' && p.sp >= 0)) p.sp = null;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) { p.mapa = G.INICIO.mapa; p.x = G.INICIO.x; p.y = G.INICIO.y; }
    // itens (mochila e baú)
    const itens = (inv) => { const r = {}; for (const [k, v] of Object.entries(obj(inv))) { const n = inteiro(v, 0, 0); if (G.ITENS[k] && n > 0) r[k] = n; } return r; };
    p.inv = itens(p.inv);
    // peças: só as que existem, com cartas e elemento que existem; número repetido ganha um novo
    const pecas = (lista) => (Array.isArray(lista) ? lista : []).filter((e) => {
      if (!e || typeof e !== 'object' || !G.EQUIPS[e.id]) return false;
      e.ref = Math.min(inteiro(e.ref, 0, 0), G.REFINO_MAX);
      e.cartas = (Array.isArray(e.cartas) ? e.cartas : []).filter((c) => G.ITENS[c] && G.ITENS[c].carta);
      if (e.elem && !G.ELEMENTOS[e.elem]) delete e.elem;
      return true;
    });
    p.equips = pecas(p.equips);
    p.bau = { itens: itens(p.bau && p.bau.itens), equips: pecas(p.bau && p.bau.equips) };
    const todas = p.equips.concat(p.bau.equips), vistos = new Set();
    p.uidSeq = Math.max(inteiro(p.uidSeq, 0, 0), ...todas.map((e) => (Number.isFinite(e.uid) ? e.uid : 0)));
    for (const e of todas) {
      if (!Number.isFinite(e.uid) || vistos.has(e.uid)) e.uid = ++p.uidSeq;
      vistos.add(e.uid);
    }
    const equipado = obj(p.equipado);
    p.equipado = {};
    for (const s of G.SLOTS) {
      const e = G.peca(p, equipado[s.id]), tipo = e && G.EQUIPS[e.id].tipo;
      const ok = e && (tipo === 'acessorio' ? s.id === 'acess1' || s.id === 'acess2' : tipo === s.id) && G.slotDe(p, e.uid) === null;
      p.equipado[s.id] = ok ? e.uid : null;
    }
    // habilidades e barra de atalhos
    const hab = {};
    for (const [k, v] of Object.entries(obj(p.hab))) { const n = inteiro(v, 0, 0); if (G.HABS[k] && n > 0) hab[k] = Math.min(n, G.HABS[k].max || n); }
    p.hab = hab;
    p.barra = p.barra.map((x) => (typeof x === 'string' && ((x.startsWith('h:') && G.HABS[x.slice(2)]) || (x.startsWith('i:') && G.ITENS[x.slice(2)])) ? x : null));
    // missões: as que o jogo conhece e os pedidos do mural que fazem sentido
    const m = p.miss;
    m.mural = (Array.isArray(m.mural) ? m.mural : []).filter((d) => d && d.id && (!d.alvo || G.MONSTROS[d.alvo]) && Object.keys(obj(d.itens)).every((i) => G.ITENS[i]));
    m.ativas = obj(m.ativas); m.feitas = obj(m.feitas);
    for (const id of Object.keys(m.ativas)) {
      if (!G.defMissao(p, id)) delete m.ativas[id];
      else { const at = (m.ativas[id] = obj(m.ativas[id])); if (!Number.isFinite(at.conta)) at.conta = 0; }
    }
    if (m.historia && !G.MISSOES[m.historia]) {
      // história perdida: volta para o primeiro capítulo que ainda não foi feito
      m.historia = null;
      for (let h = 'h0_gosminhas'; h && G.MISSOES[h]; h = G.MISSOES[h].prox) if (!m.feitas[h]) { m.historia = h; break; }
      if (m.historia && !m.ativas[m.historia]) m.ativas[m.historia] = { conta: 0, vistos: {} };
    }
    // bichinho, ovos, ajudante, montaria, companheiro e teste de classe
    if (p.pet && !(G.PETS[p.pet.tipo])) p.pet = null;
    p.ovos = p.ovos.filter((o) => o && G.PETS[o.tipo]);
    for (const b of [p.pet, ...p.ovos]) if (b) { b.fome = G.clamp(inteiro(b.fome, 0, 70), 0, 100); b.intim = G.clamp(inteiro(b.intim, 0, 250), 0, 1000); b.nome = String(b.nome || G.PETS[b.tipo].nome); }
    if (p.aj && !(G.AJUDANTES[p.aj.tipo])) p.aj = null;
    if (p.aj) { p.aj.nivel = inteiro(p.aj.nivel, 1, 1); p.aj.hp = inteiro(p.aj.hp, 1, 1); p.aj.resta = inteiro(p.aj.resta, 0, 0); }
    if (!G.MONTARIAS[p.montaria]) p.montaria = 'cavalo';
    if (!G.COMPANHEIROS[p.companheiro]) p.companheiro = 'falcao';
    if (p.teste && !(G.CLASSES[p.teste.classe])) p.teste = null;
    if (p.renasc && typeof p.renasc !== 'object') p.renasc = null;
    p.chefes = obj(p.chefes); p.visitados = obj(p.visitados);
    return p;
  };
  G.salvar = function (p) {
    if (G.importando) return; // v0.19.2: um personagem vindo de arquivo está entrando no lugar
    try {
      localStorage.setItem(G.chaveEspaco(G.espaco), JSON.stringify(p));
      const q = quandoEspacos(); q[G.espaco] = Date.now(); localStorage.setItem(CHAVE_QUANDO, JSON.stringify(q));
    } catch (e) { /* sem armazenamento */ }
  };
  G.apagar = function (n = G.espaco) {
    try {
      localStorage.removeItem(G.chaveEspaco(n));
      const q = quandoEspacos(); delete q[n]; localStorage.setItem(CHAVE_QUANDO, JSON.stringify(q));
    } catch (e) { /* sem armazenamento */ }
  };
  // ---------- v0.19.2: opções (volume e letra), guardadas fora do personagem ----------
  const CHAVE_OPC = 'eluria-opcoes';
  G.opcoes = { volume: 0.8, mudo: false, letra: 'normal', efeitos: 0.8, musica: 0.5 };
  try { Object.assign(G.opcoes, JSON.parse(localStorage.getItem(CHAVE_OPC)) || {}); } catch (e) { /* padrão */ }
  G.aplicarLetra = function () {
    const r = document.documentElement;
    r.classList.toggle('letra-p', G.opcoes.letra === 'pequena');
    r.classList.toggle('letra-g', G.opcoes.letra === 'grande');
  };
  G.aplicarLetra();
  G.salvarOpcoes = function () {
    try { localStorage.setItem(CHAVE_OPC, JSON.stringify(G.opcoes)); } catch (e) { /* sem armazenamento */ }
  };
  // Volume final dos sons (0 a 1)
  G.volume = () => (G.opcoes.mudo ? 0 : Math.max(0, Math.min(1, +G.opcoes.volume || 0)));

  // ---------- v0.19.2: guardar o personagem num arquivo ----------
  // Confere se um texto é um personagem válido. Devolve o objeto ou null.
  G.lerArquivoSave = function (texto) {
    try {
      const s = JSON.parse(texto);
      if (!s || typeof s !== 'object' || !s.atr || typeof s.nome !== 'string' || !s.nome) return null;
      if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(s.v) || !(s.nivel >= 1)) return null;
      if (!G.carregar(texto)) return null; // v0.19.3: só aceita se abrir de verdade
      return s;
    } catch (e) { return null; }
  };
  // Guarda o personagem do arquivo no espaço n (o espaço em uso, se não disser) e passa a usar esse espaço.
  // O jogo recarrega depois.
  G.importarSave = function (s, n = G.espaco) {
    G.importando = true;
    try {
      localStorage.setItem(G.chaveEspaco(n), JSON.stringify(s));
      const q = quandoEspacos(); q[n] = Date.now(); localStorage.setItem(CHAVE_QUANDO, JSON.stringify(q));
      G.usarEspaco(n);
      return true;
    } catch (e) { G.importando = false; return false; }
  };
  G.nomeArquivoSave = function (p, d) {
    d = d || new Date();
    const limpo = String(p.nome || 'heroi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'heroi';
    const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return `eluria-${limpo}-${dia}.json`;
  };
})();
