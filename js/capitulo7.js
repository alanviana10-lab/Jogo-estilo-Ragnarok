// v0.18.1: Capítulo 7 "A Fonte Esquecida" e as missões das Ruínas Celestes (Explorador Ravi).
(function () {
  'use strict';
  const G = window.G;
  const M = (o) => Object.assign({ meta: 1, nivel: 1, premio: {} }, o);
  const CAP = 'Capítulo 7: A Fonte Esquecida';

  // ---------- itens e peças ----------
  Object.assign(G.ITENS, {
    brasaoCavaleiro: { nome: 'Brasão do Cavaleiro', desc: 'Um brasão de prata amassado, com uma fonte gravada. Por baixo da ferrugem, um brilho vermelho que não sai.', preco: 0, missao: true },
    segundoBilhete: { nome: 'Segundo Bilhete do Colecionador', desc: '"A Fonte acordou o meu pedaço. Obrigado por manter o Titã ocupado, herói. Se quiser me encontrar, atravesse o Mar de Névoa. — C."', preco: 0, missao: true },
  });
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 0, nArma: 1, bonus: null, loja: false, duasMaos: false, preco: 10 }, o);
  Object.assign(G.EQUIPS, {
    coroaPenas: E({ nome: 'Coroa de Penas Celestes', tipo: 'cabeca', visual: 'penasCelestes', def: 3, nivel: 60, enc: 1, bonus: { agi: 2, des: 2, sp: 40 }, cor: '#8fd3ff' }),
    amuletoFonte: E({ nome: 'Amuleto da Fonte', tipo: 'acessorio', nivel: 50, bonus: { hp: 150, sp: 50, for: 2, agi: 2, vit: 2, int: 2, des: 2, sor: 2 }, cor: '#6fd2ff' }),
  });
  for (const id of ['coroaPenas', 'amuletoFonte']) G.EQUIPS[id].id = id;

  // ---------- lugares antigos (aparecem durante "Pedras que Lembram") ----------
  Object.assign(G.PONTOS, {
    altarQuebrado: { mapa: 'ruinas', x: 30, y: 44, sprite: 'altarQuebrado', nome: 'Altar Quebrado', missao: 'h7_pedras',
      texto: 'Um altar partido ao meio. Na pedra, uma fonte esculpida e as palavras: "A Fonte devolve a vida a quem chega puro. A quem chega com fome, ela devolve a fome, mil vezes maior."' },
    estatuaSemRosto: { mapa: 'ruinas', x: 134, y: 130, sprite: 'estatuaSemRosto', nome: 'Estátua sem Rosto', missao: 'h7_pedras',
      texto: 'Uma guerreira de pedra com escudo e lança. O rosto foi raspado com cuidado, de propósito. Na base: "Ao Cavaleiro da Fonte, que jurou guardá-la até o fim."' },
    muralPedra: { mapa: 'ruinas', x: 92, y: 72, sprite: 'muralPedra', nome: 'Mural de Pedra', missao: 'h7_pedras',
      texto: 'Um mural antigo mostra a Fonte, o Titã dormindo ao lado dela... e, riscada por cima com tinta nova, uma figura de capa segurando um cristal vermelho. Embaixo, uma letra só: "C."' },
  });
  for (const k of ['altarQuebrado', 'estatuaSemRosto', 'muralPedra']) {
    const pt = G.PONTOS[k];
    G.NPCS['ponto_' + k] = {
      nome: pt.nome, sprite: pt.sprite,
      visivel: (p) => !!(p.miss && p.miss.ativas[pt.missao] && !(p.miss.ativas[pt.missao].vistos || {})[k]),
      falar: (c) => ({ texto: pt.texto, opcoes: [{ texto: 'Examinar', acao: () => G.Miss.visitar(c, k) }] }),
    };
  }
  G.NPCS_EXTRA.ruinas = (G.NPCS_EXTRA.ruinas || []).concat([{ id: 'ravi', x: 86, y: 150 }]);

  // ---------- missões ----------
  const NOVAS = {
    h7_rumores: M({
      historia: true, cap: CAP, nome: 'Rumores do Sul', de: 'mSabio', para: 'ravi', tipo: 'falar', nivel: 45,
      dica: 'Quando tiver nível 45, vá às Ruínas Celestes (estrada do sul de Valdora) e fale com o Explorador Ravi, no acampamento da entrada.',
      fim: 'Você veio por causa do homem de capa? Então somos dois. Eu acampo aqui faz semanas, estudando as Ruínas, e vi ele passar: capa roxa, um cristal vermelho na mão, e os monstros saindo da frente dele como se tivessem medo. Ele foi direto para o fundo, onde dorme o Titã. Antes de ir atrás, precisamos entender o que esse lugar é.',
      premio: { xp: 20000, xpc: 10000 }, prox: 'h7_pedras',
    }),
    h7_pedras: M({
      historia: true, cap: CAP, nome: 'Pedras que Lembram', de: 'ravi', tipo: 'explorar', pontos: ['altarQuebrado', 'estatuaSemRosto', 'muralPedra'], nivel: 47,
      dica: 'Examine o Altar Quebrado, a Estátua sem Rosto e o Mural de Pedra (marcados no mini-mapa das Ruínas) e volte para o Ravi.',
      fim: '"A quem chega com fome, ela devolve a fome, mil vezes maior"... E ele riscou o próprio sinal no mural, como quem assina um quadro. O Colecionador não veio só olhar: ele usou a Fonte. E a estátua... o Cavaleiro da Fonte. Será que é aquele que anda pelas Ruínas, todo de armadura caída?',
      premio: { xp: 60000, xpc: 30000, moedas: 8000 }, prox: 'h7_brasao',
    }),
    h7_brasao: M({
      historia: true, cap: CAP, nome: 'O Brasão do Cavaleiro', de: 'ravi', tipo: 'drop', alvo: 'cavaleiroCaido', item: 'brasaoCavaleiro', meta: 1, chance: 0.2, nivel: 58,
      dica: 'Derrote Cavaleiros Caídos (no norte das Ruínas) até um deixar cair o Brasão do Cavaleiro, e leve para o Ravi.',
      fim: '(Ravi limpa o brasão com a manga.) É a mesma fonte da estátua. Os Cavaleiros Caídos eram os guardiões da Fonte! E olha esse brilho vermelho preso no metal: é a luz do pedaço do Coração. Ele corrompeu os guardiões para passar. As runas das Ruínas devem contar o resto, mas eu não sei ler isso. A Anciã Selene, em Valdora, sabe.',
      premio: { xp: 90000, xpc: 45000, itens: [['pedraRefino', 3]] }, prox: 'h7_runas',
    }),
    h7_runas: M({
      historia: true, cap: CAP, nome: 'Runas para Decifrar', de: 'ravi', para: 'selene', tipo: 'coletar', itens: { runaAntiga: 5 }, nivel: 58,
      dica: 'Junte 5 Runas Antigas (dos Golens Rúnicos das Ruínas) e leve para a Anciã Selene, em Valdora.',
      fim: '(Selene passa os dedos pelas runas, de olhos fechados.) "O ladrão de capa deu ao Titã uma lágrima vermelha, e a Fonte chorou ao contrário"... Ele derramou o pedaço do Coração na Fonte, herói. A Fonte deveria dar uma segunda vida às pessoas; ele a usou para dar uma segunda vida ao pedaço. Por isso o Titã acordou furioso: a Fonte está ferida, e ele sente a dor dela. Vá até o Titã. Se o Colecionador deixou algum rastro, está lá.',
      premio: { xp: 100000, xpc: 50000, moedas: 15000 }, prox: 'h7_tita',
    }),
    h7_tita: M({
      historia: true, cap: CAP, nome: 'A Fúria do Titã', de: 'selene', tipo: 'chefe', alvo: 'tita', nivel: 70, ganha: 'segundoBilhete',
      dica: 'Derrote o Titã da Fonte, no fundo das Ruínas Celestes, e volte para a Anciã Selene.',
      fim: '(Selene lê o bilhete que você achou ao lado do Titã.) "A Fonte acordou o meu pedaço. Obrigado por manter o Titã ocupado, herói. Se quiser me encontrar, atravesse o Mar de Névoa. — C."... O Mar de Névoa. Ninguém volta de lá faz cem anos. Herói, o Titã vai dormir de novo, e a Fonte vai sarar com o tempo. Mas o pedaço que ele levou agora está vivo. Fique com esta coroa: as Harpias deixaram as penas mais bonitas no ninho do Titã. Um dia, você vai precisar dela do outro lado da névoa.',
      premio: { xp: 250000, xpc: 120000, moedas: 40000, itens: [['coroaPenas', 1], ['pedraRefino', 5]] },
      aoEntregar: (c) => G.Miss.fimCap7(c),
    }),
    // ----- missões do Ravi (uma vez cada) -----
    ravi_sentinelas: M({
      nome: 'Limpar a Entrada', de: 'ravi', tipo: 'cacar', alvo: 'sentinela', meta: 15, nivel: 45, requer: 'h7_rumores',
      texto: 'As Sentinelas de Pedra ficam rondando o meu acampamento. De dia eu aguento, mas de noite não consigo dormir com elas batendo os pés. Derrota 15 delas?',
      dica: 'Derrote 15 Sentinelas de Pedra nas Ruínas Celestes e volte para o Explorador Ravi.',
      fim: 'Silêncio, finalmente! Tome, a recompensa da minha última expedição. Fica melhor com você.', premio: { xp: 15000, xpc: 8000, moedas: 6000, itens: [['pedraRefino', 2]] },
    }),
    ravi_espectros: M({
      nome: 'Assombração no Acampamento', de: 'ravi', tipo: 'cacar', alvo: 'espectro', meta: 12, nivel: 58, requer: 'ravi_sentinelas',
      texto: 'Os Espectros Antigos andam entrando na minha barraca de noite. Eles não fazem nada, só ficam me olhando... e isso é pior! Derrota 12, por favor.',
      dica: 'Derrote 12 Espectros Antigos nas Ruínas Celestes e volte para o Explorador Ravi.',
      fim: 'Ufa. Acho que eles também eram guardiões, um dia. Que descansem. Isto aqui é para você.', premio: { xp: 28000, xpc: 15000, moedas: 10000, itens: [['pedraRefino', 2]] },
    }),
    ravi_suprimentos: M({
      nome: 'Suprimentos', de: 'ravi', tipo: 'coletar', itens: { penaHarpia: 5, jubaQuimera: 3 }, nivel: 62, requer: 'ravi_espectros',
      texto: 'O inverno chega cedo aqui em cima. Com 5 Penas de Harpia e 3 Jubas de Quimera eu faço um cobertor que aguenta qualquer frio. Traz para mim?',
      dica: 'Traga 5 Penas de Harpia e 3 Jubas de Quimera para o Explorador Ravi.',
      fim: 'Perfeito! Agora eu fico aqui até o fim da pesquisa. Você me ajudou mais do que qualquer um. Tome o meu amuleto: achei no fundo da Fonte, no primeiro dia. Ele guarda um pouco da luz dela.', premio: { xp: 40000, xpc: 20000, moedas: 12000, itens: [['amuletoFonte', 1]] },
    }),
  };
  for (const id in NOVAS) { NOVAS[id].id = id; G.MISSOES[id] = NOVAS[id]; }
  G.MISSOES.h6_festa.prox = 'h7_rumores';
  G.MISSOES_RUINAS = Object.keys(NOVAS);

  G.CAPITULOS.push({ nome: CAP, ultima: 'h7_tita', resumo: 'O Explorador Ravi viu o Colecionador passar pelas Ruínas Celestes. As pedras antigas contaram que os Cavaleiros Caídos eram os guardiões da Fonte, corrompidos pela luz do pedaço do Coração. A Anciã Selene leu nas runas que o Colecionador derramou o pedaço na Fonte para lhe dar uma segunda vida. Ao lado do Titã furioso, você achou o segundo bilhete: "atravesse o Mar de Névoa".' });

  // A história continua: o Capítulo 7 é o fim (por enquanto)
  G.Miss.fimCap7 = (c) => {
    G.ui.melodia && G.ui.melodia();
    setTimeout(() => G.ui.dialogo('Fim do Capítulo 7... por enquanto',
      'O pedaço do Coração está vivo, e o Colecionador foi para além do Mar de Névoa. A história continua numa próxima expansão do jogo. Até lá, as Ruínas são suas: treine, renasça e fique forte.',
      [{ texto: 'Continuar a aventura' }]), 1200);
  };
  G.historiaAcabou = (p) => !!(p.miss && p.miss.feitas.h7_tita);

  // ---------- Explorador Ravi ----------
  G.NPCS.ravi = {
    nome: 'Explorador Ravi', sprite: 'npcRavi',
    falar: (c) => {
      const p = c.p, f = p.miss ? p.miss.feitas : {};
      let t;
      if (!f.h7_rumores) t = 'Opa, um aventureiro! Cuidado por aqui: estas Ruínas são mais velhas que Valdora, e nem tudo que anda nelas está vivo. Fique perto da fogueira e descanse um pouco.';
      else if (!f.h7_tita) t = 'O Colecionador passou por aqui e ninguém viu. Enquanto ele não aparece, eu continuo anotando tudo: cada pedra destas Ruínas conta um pedaço da história.';
      else t = 'O Mar de Névoa... Se um dia alguém montar uma expedição para lá, me chama. Eu levo o caderno e o cobertor!';
      return { texto: t, opcoes: [{ texto: 'Até mais' }] };
    },
  };
  // Objetos do acampamento na entrada das Ruínas
  const gerar0 = G.MAPAS.ruinas.gerar;
  G.MAPAS.ruinas.gerar = function (m) {
    gerar0.call(this, m);
    m.objs = m.objs.filter((o) => {
      const tira = ['arvore', 'pinheiro', 'arbusto', 'pedra'].includes(o.tipo) && Math.hypot(o.x - 87, o.y - 150) < 5;
      if (tira) { m.bloq[o.y * m.W + o.x] = 0; m.obj[o.y * m.W + o.x] = 0; }
      return !tira;
    });
    G.gerador.por(m, 89, 148, 'barraca', { forcar: true });
    G.gerador.por(m, 86, 152, 'fogueira', { forcar: true });
    G.gerador.por(m, 90, 151, 'caixote', { forcar: true });
  };
})();
