// v0.9/v0.10: missões. História principal "O Coração de Elúria", missões dos moradores e o Mural de Valdora.
// Estado no save: p.miss = { ativas: { id: { conta, vistos } }, feitas: { id: 1 }, historia: id, mural: [defs], seq }
(function () {
  'use strict';
  const G = window.G;
  const LIMITE = 5; // missões ativas ao mesmo tempo (a da história não conta)

  // ---------- itens e peças das missões ----------
  Object.assign(G.ITENS, {
    pedraBrilhante: { nome: 'Pedrinha Brilhante', desc: 'Caiu de uma Gosminha. Pulsa com uma luz fraca, como um coração.', preco: 0, missao: true },
    lascaCoracao: { nome: 'Lasca do Coração', desc: 'Um pedaço de cristal que brilha sozinho. Parece querer voltar para algum lugar.', preco: 0, missao: true },
    cartaTonico: { nome: 'Carta do Tonico', desc: 'Uma carta lacrada para o Fazendeiro Joca, na Campina.', preco: 0, missao: true },
    cartaColecionador: { nome: 'Carta do Colecionador', desc: 'Papel caro, letra caprichada. Assinada só com um "C.".', preco: 0, missao: true },
    pedacoMapa: { nome: 'Pedaço de Mapa', desc: 'Um pedaço de mapa do 2º andar da Caverna, desenhado por um mineiro.', preco: 0, missao: true },
    bilheteColecionador: { nome: 'Bilhete do Colecionador', desc: '"Chegou tarde, herói. Já levei o que eu precisava. Nos vemos em breve. — C."', preco: 0, missao: true },
  });
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 0, nArma: 1, bonus: null, loja: false, duasMaos: false, preco: 0 }, o);
  Object.assign(G.EQUIPS, {
    pingenteRachado: E({ nome: 'Pingente Rachado', tipo: 'acessorio', bonus: { sor: 2, sp: 20 }, cor: '#bfe8ff', preco: 10 }),
    machadinhaLenhador: E({ nome: 'Machadinha do Lenhador', tipo: 'arma', arma: 'machado', atk: 30, nivel: 8, enc: 1, nArma: 2, preco: 1200, cor: '#cfd5dc' }),
    bandanaGuarda: E({ nome: 'Bandana do Guarda', tipo: 'cabeca', visual: 'bandana', def: 3, nivel: 12, bonus: { vit: 2 }, enc: 1, preco: 2000, cor: '#3d6fb0' }),
    lanternaCristal: E({ nome: 'Lanterna de Cristal', tipo: 'acessorio', nivel: 25, bonus: { prec: 5, int: 1 }, cor: '#ffe9a0', preco: 10 }),
    amuletoEco: E({ nome: 'Amuleto do Eco', tipo: 'acessorio', nivel: 35, bonus: { for: 2, agi: 2, vit: 2, int: 2, des: 2, sor: 2 }, cor: '#ff8ad2', preco: 10 }),
    botasAndarilho: E({ nome: 'Botas do Andarilho', tipo: 'pes', def: 2, nivel: 5, bonus: { vel: 10 }, enc: 1, preco: 1500, cor: '#7a4d28' }),
  });
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;

  // ---------- lugares para explorar ----------
  // Aparecem no mapa (e no mini-mapa) só enquanto a missão deles estiver ativa.
  G.PONTOS = {
    tabua: { mapa: 'bosque', x: 150, y: 62, sprite: 'tabuaAntiga', nome: 'Tábua Antiga', missao: 'h3_tabua',
      texto: 'Uma tábua de pedra coberta de musgo, com letras antigas. Dá para ler: "...o Coração, partido, chamará os seus pedaços. Quem os juntar terá o poder do selo..."' },
    mirante1: { mapa: 'campina', x: 120, y: 150, sprite: 'mirante', nome: 'Mirante da Campina', missao: 'joca_mirantes', texto: 'Daqui se vê a Campina inteira, até os muros de Valdora.' },
    mirante2: { mapa: 'bosque', x: 40, y: 110, sprite: 'mirante', nome: 'Mirante do Bosque', missao: 'joca_mirantes', texto: 'As copas das árvores parecem um mar verde.' },
    diario: { mapa: 'caverna1', x: 20, y: 30, sprite: 'diarioMineiro', nome: 'Diário do Mineiro', missao: 'h5_diario',
      texto: 'Um caderno velho, preso debaixo de uma pedra. A última página diz: "Cavamos fundo demais. Achamos um cristal enorme, vermelho como um coração. Ele canta à noite. Os outros já não sabem o próprio nome... eu também estou esquecendo."' },
    coracao: { mapa: 'caverna2', x: 60, y: 5, sprite: 'coracaoEluria', nome: 'Coração de Elúria', missao: 'h6_serpe', fixo: true,
      texto: 'Um cristal enorme, rachado de cima a baixo, pulsa como um coração. Três buracos na rachadura têm o formato exato das suas lascas.' },
    mirante3: { mapa: 'colinas', x: 110, y: 60, sprite: 'mirante', nome: 'Mirante das Colinas', missao: 'joca_mirantes', texto: 'Ao norte, a boca escura da Caverna de Âmbar.' },
  };

  // NPCs novos fora da cidade (o lugar exato é a casa livre mais perto)
  G.NPCS_EXTRA = {
    campina: [{ id: 'joca', x: 18, y: 92 }],
    bosque: [{ id: 'tiao', x: 92, y: 184 }],
  };

  // ---------- as missões ----------
  // tipo: cacar (alvo, meta) · coletar (itens) · entregar (item levado a 'para') · explorar (pontos)
  //       chefe (alvo) · classe (virar uma 1ª classe) · falar (só conversar com 'para')
  // de: quem dá · para: onde entregar ('mestre' = o mestre da sua 1ª classe) · nivel: recomendado
  const M = (o) => Object.assign({ meta: 1, nivel: 1, premio: {} }, o);
  G.MISSOES = {
    // ===================== HISTÓRIA: O Coração de Elúria =====================
    h0_gosminhas: M({
      historia: true, cap: 'Prólogo: A Chegada', nome: 'Gosminhas Demais', de: 'lia', tipo: 'cacar', alvo: 'gosminha', meta: 5,
      dica: 'Derrote 5 Gosminhas na Campina de Valdora (portão leste) e volte para a Instrutora Lia.',
      fim: 'Muito bem! Tome a sua recompensa: 5 Poções Vermelhas e a técnica de Primeiros Socorros. ...Espera. O que é isso brilhando na sua mochila? Uma Gosminha deixou cair? Que estranho... Leve isso para a Irmã Clara, no templo. Ela entende dessas coisas.',
      ganha: 'pedraBrilhante', premio: { xp: 150, xpc: 60, itens: [['pocao', 5]] },
      aoEntregar: (c) => { c.p.missoes.lia = 2; c.aprenderGanha('primeirosSocorros'); }, prox: 'h0_clara',
    }),
    h0_clara: M({
      historia: true, cap: 'Prólogo: A Chegada', nome: 'A Pedra que Pulsa', de: 'lia', para: 'curandeira', tipo: 'entregar', item: 'pedraBrilhante',
      dica: 'Leve a Pedrinha Brilhante para a Irmã Clara, a Curandeira, no templo de Valdora.',
      fim: '(A Irmã Clara empalidece.) Isso não devia existir... É uma lasca de cristal antigo. Os monstros que tocam numa dessas crescem e ficam bravos. Tome este pingente: era da minha mestra, e brilha perto dessas lascas. Você vai precisar ficar mais forte para descobrir de onde elas vêm.',
      premio: { xp: 200, xpc: 80, itens: [['pingenteRachado', 1]] }, prox: 'h1_classe',
    }),
    h1_classe: M({
      historia: true, cap: 'Capítulo 1: O Caminho', nome: 'Escolher um Caminho', de: 'curandeira', para: 'mestre', tipo: 'classe', nivel: 10,
      dica: 'Vire uma 1ª classe com um dos mestres da praça (nível de classe 10 e Habilidades Básicas no 9). Depois fale com o seu mestre.',
      fim: 'Agora você é um dos nossos! A Irmã Clara me contou da pedra. ...Eu já vi uma dessas, anos atrás: o Fazendeiro Joca, da Campina, me trouxe uma, tirada de dentro de uma gosma. Vá falar com ele. Fica logo depois do portão leste.',
      premio: { xp: 800, xpc: 400, itens: [['pedraRefino', 2]] }, prox: 'h2_joca',
    }),
    h2_joca: M({
      historia: true, cap: 'Capítulo 2: O Rei da Campina', nome: 'O Fazendeiro Joca', de: 'mestre', para: 'joca', tipo: 'falar', nivel: 10,
      dica: 'Fale com o Fazendeiro Joca, logo na entrada da Campina de Valdora.',
      fim: 'Uma pedra que brilha? Ah, eu conheço bem! Tem uma gosma do tamanho de uma casa no canto nordeste da Campina, e dá para ver uma pedra brilhando lá dentro dela. Comeu metade da minha plantação! Se você der um jeito nela, eu fico te devendo essa.',
      premio: { xp: 300, xpc: 100 }, prox: 'h2_rei',
    }),
    h2_rei: M({
      historia: true, cap: 'Capítulo 2: O Rei da Campina', nome: 'O Rei Gosma', de: 'joca', tipo: 'chefe', alvo: 'reiGosma', nivel: 15,
      dica: 'Derrote o Rei Gosma, no canto nordeste da Campina (o ponto roxo no mini-mapa), e volte para o Joca.',
      fim: 'Você conseguiu! Minha plantação está salva! E olha só o que sobrou da gosma... uma pedra igual à sua, só que maior. Uma Lasca do Coração, como diria o meu avô. Leve para o Velho Teodoro, o Sábio da praça. Ele sabe de todas as lendas.',
      premio: { xp: 3000, xpc: 1500, moedas: 2000, itens: [['lascaCoracao', 1]] }, prox: 'h3_teodoro',
    }),
    h3_teodoro: M({
      historia: true, cap: 'Capítulo 3: A Lenda do Bosque', nome: 'A Lenda', de: 'joca', para: 'mSabio', tipo: 'falar', nivel: 15,
      dica: 'Mostre a Lasca do Coração ao Velho Teodoro, o Sábio, na praça de Valdora.',
      fim: '(Teodoro segura a lasca com as mãos tremendo.) O Coração de Elúria... Então a lenda é verdade. Os fundadores de Valdora selaram um cristal enorme debaixo das Colinas. Se há lascas por aí, o selo está rachando. Eles deixaram uma tábua de pedra no Bosque Sussurrante, que dizia para onde as lascas iriam. Encontre a tábua!',
      premio: { xp: 600, xpc: 300 }, prox: 'h3_tabua',
    }),
    h3_tabua: M({
      historia: true, cap: 'Capítulo 3: A Lenda do Bosque', nome: 'A Tábua Antiga', de: 'mSabio', tipo: 'explorar', pontos: ['tabua'], nivel: 18,
      dica: 'Encontre a Tábua Antiga no leste do Bosque Sussurrante (marcada no mini-mapa) e volte para o Teodoro.',
      fim: '"Quem os juntar terá o poder do selo"... Isso me assusta. A tábua também fala da rainha das abelhas do norte: as lascas atraem os monstros mais fortes. A Rainha Vespa deve estar guardando uma delas. Tenha cuidado.',
      premio: { xp: 1500, xpc: 700 }, prox: 'h3_rainha',
    }),
    h3_rainha: M({
      historia: true, cap: 'Capítulo 3: A Lenda do Bosque', nome: 'A Rainha Vespa', de: 'mSabio', tipo: 'chefe', alvo: 'rainhaVespa', nivel: 22,
      dica: 'Derrote a Rainha Vespa, no extremo norte do Bosque Sussurrante, e volte para o Teodoro.',
      fim: 'Duas lascas... O selo está mesmo rachando, e rápido. Precisamos saber quem mais está atrás delas. Descanse um pouco, aventureiro: quando voltar, procure o Velho Gusmão, perto da ferraria. Ele entende de cristais como ninguém.',
      premio: { xp: 8000, xpc: 4000, moedas: 4000, itens: [['lascaCoracao', 1]] }, prox: 'h4_gusmao',
    }),
    h4_gusmao: M({
      historia: true, cap: 'Capítulo 4: O Colecionador', nome: 'O Velho Gusmão', de: 'mSabio', para: 'mForjador', tipo: 'falar', nivel: 22,
      dica: 'Mostre as lascas ao Velho Gusmão, perto da ferraria de Valdora.',
      fim: '(Gusmão olha as lascas com uma lupa.) Cristal do Coração, sem dúvida. E sabe o que é estranho? Semana passada um sujeito de capa veio aqui perguntar se eu comprava "pedras que brilham sozinhas". Pagava em ouro. Depois disso os Saqueadores das Colinas começaram a atacar todo mundo que passa... Isso não é coincidência. Vá ver o que esses Saqueadores carregam.',
      premio: { xp: 2000, xpc: 1000 }, prox: 'h4_carta',
    }),
    h4_carta: M({
      historia: true, cap: 'Capítulo 4: O Colecionador', nome: 'O Que os Saqueadores Carregam', de: 'mForjador', tipo: 'drop', alvo: 'saqueador', item: 'cartaColecionador', meta: 1, chance: 0.25, nivel: 24,
      dica: 'Derrote Saqueadores nas Colinas de Âmbar até achar alguma pista, e leve para o Velho Gusmão.',
      fim: '(Gusmão lê a carta em voz alta.) "Tragam todas as lascas que acharem. O Colosso de Âmbar guarda uma delas no sul das Colinas: quando ele cair, ela é minha. — C." ...Um Colecionador de lascas! Se ele juntar todas, terá o poder do selo, igual à tábua dizia. Chegue ao Colosso antes dele!',
      premio: { xp: 6000, xpc: 3000 }, prox: 'h4_colosso',
    }),
    h4_colosso: M({
      historia: true, cap: 'Capítulo 4: O Colecionador', nome: 'O Colosso de Âmbar', de: 'mForjador', tipo: 'chefe', alvo: 'colosso', nivel: 30,
      dica: 'Derrote o Colosso de Âmbar, no sul das Colinas de Âmbar (o ponto roxo no mini-mapa), e volte para o Velho Gusmão.',
      fim: 'Três lascas! E o Colecionador ficou de mãos vazias desta vez. Olha só como elas brilham juntas... Me dá uma hora. (Gusmão martela, sopra e martela.) Pronto: uma Lanterna de Cristal. A luz das lascas atravessa qualquer escuridão. Com ela, você enxerga longe dentro da Caverna de Âmbar.',
      premio: { xp: 20000, xpc: 10000, moedas: 6000, itens: [['lascaCoracao', 1], ['lanternaCristal', 1]] }, prox: 'h5_diario',
      aoEntregar: () => G.ui.log('Equipe a Lanterna de Cristal (acessório) para enxergar mais longe nas cavernas.', 'info'),
    }),
    h5_diario: M({
      historia: true, cap: 'Capítulo 5: Fundo da Terra', nome: 'O Diário do Mineiro', de: 'mForjador', para: 'mSabio', tipo: 'explorar', pontos: ['diario'], nivel: 30,
      dica: 'Use a Lanterna de Cristal e procure o Diário do Mineiro no oeste do 1º andar da Caverna de Âmbar. Depois leve para o Velho Teodoro.',
      fim: '(Teodoro lê o diário em silêncio.) Os Mineiros Perdidos... eram homens de Valdora, enfeitiçados pelo canto do Coração. O selo precisa ser refeito lá embaixo, com as lascas no lugar. Mas quem chegar perto do Coração vai ouvir o mesmo canto. Só alguém muito forte aguenta.',
      premio: { xp: 12000, xpc: 6000 }, prox: 'h5_forca',
    }),
    h5_forca: M({
      historia: true, cap: 'Capítulo 5: Fundo da Terra', nome: 'Força para Resistir', de: 'mSabio', tipo: 'nivel', meta: 35, nivel: 35,
      dica: 'Fique mais forte: chegue ao nível de base 35 e volte para o Velho Teodoro.',
      fim: 'Sinto a sua força daqui. Você está pronto. Agora falta o caminho: o 2º andar da Caverna é um labirinto. Os Mineiros Perdidos ainda carregam pedaços do mapa que fizeram. Junte 4 pedaços.',
      premio: { xp: 5000, xpc: 2500 }, prox: 'h5_mapa',
    }),
    h5_mapa: M({
      historia: true, cap: 'Capítulo 5: Fundo da Terra', nome: 'O Mapa dos Mineiros', de: 'mSabio', tipo: 'drop', alvo: 'mineiro', item: 'pedacoMapa', meta: 4, chance: 0.3, nivel: 35,
      dica: 'Derrote Mineiros Perdidos na Caverna de Âmbar até juntar 4 Pedaços de Mapa, e leve para o Velho Teodoro.',
      fim: '(Teodoro junta os pedaços.) Aqui! O Coração fica no fundo do 2º andar, no norte. E olha este desenho... uma serpe enrolada nele. A Serpe de Cristal. Derrote-a, encaixe as lascas no Coração, e o selo volta a fechar. Elúria inteira conta com você.',
      premio: { xp: 15000, xpc: 7500 }, prox: 'h6_serpe',
    }),
    h6_serpe: M({
      historia: true, cap: 'Capítulo 6: O Coração de Elúria', nome: 'A Serpe de Cristal', de: 'mSabio', para: 'ponto_coracao', tipo: 'chefe', alvo: 'serpe', nivel: 40,
      dica: 'Derrote a Serpe de Cristal, no fundo do 2º andar da Caverna de Âmbar, e encaixe as lascas no Coração de Elúria, logo atrás dela.',
      fim: 'Você encaixa as três lascas na rachadura. O Coração solta um clarão, o canto para, e a rachadura se fecha devagar, como uma ferida sarando. O selo voltou! ...Mas há um quarto buraco vazio na rachadura, e um bilhete no chão, preso por uma pedra.',
      premio: { xp: 30000, xpc: 15000, itens: [['bilheteColecionador', 1]] }, prox: 'h6_festa',
      aoEntregar: (c) => { delete c.p.inv.lascaCoracao; G.ui.log('Bilhete do Colecionador: "Chegou tarde, herói. Já levei o que eu precisava. Nos vemos em breve. — C."', 'perigo'); },
    }),
    h6_festa: M({
      historia: true, cap: 'Capítulo 6: O Coração de Elúria', nome: 'A Volta do Herói', de: 'ponto_coracao', para: 'mSabio', tipo: 'falar', nivel: 40,
      dica: 'Volte para Valdora e conte tudo ao Velho Teodoro.',
      fim: 'Você conseguiu! O selo está firme de novo, e Valdora inteira sabe disso: olhe a praça! (Fogos estouram no céu.) ...Mas esse bilhete me preocupa. Um quarto pedaço, levado antes de você chegar. O Colecionador não queria o Coração inteiro: queria só um pedaço. Para quê? Essa resposta vai ter que esperar. Por hoje, herói, comemore. Você merece.',
      premio: { xp: 40000, xpc: 20000, moedas: 20000, itens: [['amuletoEco', 1]] },
      aoEntregar: (c) => G.Miss.final(c),
    }),

    // ===================== MORADORES (uma vez cada) =====================
    bento_mel: M({
      nome: 'Estoque de Mel', de: 'vendedor', tipo: 'coletar', itens: { mel: 5 }, nivel: 6,
      texto: 'Meus doces de mel são os mais vendidos de Valdora, mas o estoque acabou! As Vespinhas do Bosque guardam um mel ótimo. Traz 5 para mim?',
      dica: 'Traga 5 Mel (das Vespinhas do Bosque) para o Seu Bento.',
      fim: 'Que maravilha! A partir de hoje, você tem 5% de desconto em tudo aqui na minha loja.', premio: { xp: 400, xpc: 200, moedas: 600 },
    }),
    clara_remedio: M({
      nome: 'Remédio do Bosque', de: 'curandeira', tipo: 'coletar', itens: { musgo: 4, poFada: 2 }, nivel: 10, requer: 'h0_clara',
      texto: 'Os feridos não param de chegar. Para o meu remédio preciso de 4 Musgos e 2 Pós de Fada, do Bosque Sussurrante.',
      dica: 'Traga 4 Musgos e 2 Pós de Fada para a Irmã Clara.',
      fim: 'Deus te abençoe! Fique com estas poções, você vai precisar mais do que eu.', premio: { xp: 700, xpc: 350, itens: [['pocaoLaranja', 5]] },
    }),
    brigida_pedra: M({
      nome: 'Carvão e Pedra', de: 'ferreira', tipo: 'coletar', itens: { placa: 6 }, nivel: 16,
      texto: 'A forja está com fome! As Placas de Pedra dos Tatus das Colinas são perfeitas para reforçar a bigorna. Traz 6?',
      dica: 'Traga 6 Placas de Pedra para a Brígida, na ferraria.',
      fim: 'Agora sim, a bigorna aguenta! Tome estas Pedras de Refino, por minha conta.', premio: { xp: 1500, xpc: 700, itens: [['pedraRefino', 3]] },
    }),
    joca_lebres: M({
      nome: 'Praga de Lebres', de: 'joca', tipo: 'cacar', alvo: 'lebrinha', meta: 12, nivel: 3,
      texto: 'As Lebrinhas-de-Chifre estão comendo todas as minhas cenouras! Espanta 12 delas daqui, por favor?',
      dica: 'Derrote 12 Lebrinhas-de-Chifre e volte para o Fazendeiro Joca.',
      fim: 'Minhas cenouras agradecem! Tome, este chapéu de palha é dos bons, já vem até reforçado.', premio: { xp: 350, xpc: 150, moedas: 800, itens: [['chapeuPalha', 1, 3]] },
    }),
    joca_mirantes: M({
      nome: 'Mapa da Região', de: 'joca', tipo: 'explorar', pontos: ['mirante1', 'mirante2', 'mirante3'], nivel: 8,
      texto: 'Quando eu era moço, subi nos três mirantes da região: um na Campina, um no Bosque e um nas Colinas. Que vista! Vá ver também, e depois me conte.',
      dica: 'Visite os 3 mirantes (Campina, Bosque e Colinas, marcados no mini-mapa) e volte para o Joca.',
      fim: 'Viu como Elúria é bonita? Tome as minhas botas velhas de andarilho: com elas se anda longe.', premio: { xp: 1200, xpc: 600, itens: [['botasAndarilho', 1]] },
    }),
    tiao_toquinhos: M({
      nome: 'Toquinhos Teimosos', de: 'tiao', tipo: 'cacar', alvo: 'toquinho', meta: 6, nivel: 9,
      texto: 'Eu vou cortar um toco e ele sai andando! São os Toquinhos, monstros disfarçados. Derrote 6 deles para eu poder trabalhar em paz.',
      dica: 'Derrote 6 Toquinhos no Bosque Sussurrante e volte para o Lenhador Tião.',
      fim: 'Agora sim dá para trabalhar! Fique com a minha machadinha reserva, é afiada que só.', premio: { xp: 800, xpc: 400, itens: [['machadinhaLenhador', 1]] },
    }),
    guarda_saqueadores: M({
      nome: 'Saqueadores na Estrada', de: 'guardaOeste', tipo: 'cacar', alvo: 'saqueador', meta: 10, nivel: 18,
      texto: 'Os Saqueadores das Colinas estão atacando os viajantes. A guarda não dá conta sozinha. Derrote 10 deles e Valdora vai te recompensar.',
      dica: 'Derrote 10 Saqueadores nas Colinas de Âmbar e volte para o Guarda do portão oeste.',
      fim: 'A estrada está mais segura graças a você. Aqui está a recompensa da guarda, e uma bandana do nosso uniforme.', premio: { xp: 4000, xpc: 2000, moedas: 3000, itens: [['bandanaGuarda', 1]] },
    }),
    madre_morcego: M({
      nome: 'Asas para o Incenso', de: 'mSacerdote', tipo: 'coletar', itens: { asaMorcego: 5 }, nivel: 24,
      texto: 'O incenso do templo leva Asa de Morcego moída. Os morcegos da Caverna de Âmbar têm as melhores. Traz 5 para mim, filho?',
      dica: 'Traga 5 Asas de Morcego (da Caverna de Âmbar) para a Madre Celeste.',
      fim: 'O templo agradece. Que a luz te guarde, e estas poções também.', premio: { xp: 6000, xpc: 3000, itens: [['pocaoBranca', 3]] },
    }),
    gusmao_cristal: M({
      nome: 'Cristal para a Forja', de: 'mForjador', tipo: 'coletar', itens: { fragCristal: 3 }, nivel: 28,
      texto: 'Quero testar uma liga nova com Fragmento de Cristal, aqueles que os Golens e os Cristalinos da caverna deixam cair. Me traz 3?',
      dica: 'Traga 3 Fragmentos de Cristal para o Velho Gusmão.',
      fim: 'Belezura! Tome uma Pedra de Refino e um Âmbar Bruto, de presente de um velho ferreiro.', premio: { xp: 7000, xpc: 3500, itens: [['pedraRefino', 1], ['ambar', 1]] },
    }),
    tonico_carta: M({
      nome: 'Carta para a Fazenda', de: 'estabulo', para: 'joca', tipo: 'entregar', item: 'cartaTonico', nivel: 2,
      texto: 'Pode me fazer um favor? Leve esta carta para o meu primo, o Fazendeiro Joca, logo na entrada da Campina.',
      dica: 'Leve a carta do Tonico para o Fazendeiro Joca, na Campina.',
      fim: 'Uma carta do Tonico! Obrigado, aventureiro. Tome umas moedinhas pelo trabalho.', premio: { xp: 120, xpc: 50, moedas: 300 },
      aoAceitar: (c) => { c.ganharItem('cartaTonico', 1); },
    }),
  };
  for (const id in G.MISSOES) G.MISSOES[id].id = id;

  // ---------- consultas ----------
  G.novoMiss = () => ({ ativas: { h0_gosminhas: { conta: 0 } }, feitas: {}, historia: 'h0_gosminhas', mural: [], seq: 0 });
  G.defMissao = (p, id) => G.MISSOES[id] || p.miss.mural.find((d) => d.id === id) || null;
  G.mestreDe = (p) => { const f = G.familia(p.classe), b = f[f.length - 1]; return G.CLASSES[b] && G.CLASSES[b].mestre; };
  const npcReal = (p, id) => (id === 'mestre' ? G.mestreDe(p) : id);
  G.paraMissao = (p, d) => npcReal(p, d.para || d.de);
  G.nomeNpc = (p, id) => { const r = npcReal(p, id); return r && G.NPCS[r] ? G.NPCS[r].nome : 'o seu mestre'; };

  G.textoVolta = (p, d) => ((d.para || '').startsWith('ponto_') ? 'Pronta! Vá até o ' : d.tipo === 'falar' || d.tipo === 'entregar' ? 'Vá falar com ' : 'Pronta! Volte para ') + G.nomeNpc(p, d.para || d.de);
  G.missaoPronta = (p, id) => {
    const d = G.defMissao(p, id), a = p.miss.ativas[id];
    if (!d || !a) return false;
    switch (d.tipo) {
      case 'cacar': case 'chefe': return (a.conta || 0) >= d.meta;
      case 'coletar': return Object.keys(d.itens).every((k) => (p.inv[k] || 0) >= d.itens[k]);
      case 'entregar': return (p.inv[d.item] || 0) > 0;
      case 'explorar': return d.pontos.every((k) => (a.vistos || {})[k]);
      case 'classe': return p.classe !== 'aprendiz';
      case 'drop': return (p.inv[d.item] || 0) >= d.meta;
      case 'nivel': return p.nivel >= d.meta;
      default: return true; // falar
    }
  };

  G.progressoMissao = (p, id) => {
    const d = G.defMissao(p, id), a = p.miss.ativas[id] || {};
    if (G.missaoPronta(p, id)) return G.textoVolta(p, d) + '.';
    switch (d.tipo) {
      case 'cacar': return `${G.MONSTROS[d.alvo].nome}: ${a.conta || 0} de ${d.meta}`;
      case 'chefe': return `${G.MONSTROS[d.alvo].nome}: ainda não derrotado`;
      case 'coletar': return Object.keys(d.itens).map((k) => `${G.nomeItem(k)}: ${Math.min(p.inv[k] || 0, d.itens[k])} de ${d.itens[k]}`).join(' · ');
      case 'explorar': return `Lugares: ${d.pontos.filter((k) => (a.vistos || {})[k]).length} de ${d.pontos.length}`;
      case 'drop': return `${G.nomeItem(d.item)}: ${p.inv[d.item] || 0} de ${d.meta}`;
      case 'nivel': return `Nível de base: ${p.nivel} de ${d.meta}`;
      default: return '';
    }
  };

  const disponivel = (p, d) => !d.historia && !p.miss.feitas[d.id] && !p.miss.ativas[d.id] && (!d.requer || p.miss.feitas[d.requer]) && p.nivel >= Math.max(1, d.nivel - 6);

  // Marcador em cima do NPC: '?' (entregar), '!' (missão nova), '…' (em andamento) ou null
  G.marcaNpc = (p, npcId) => {
    if (!p.miss) return null;
    if (npcId === 'lia' && p.miss.ativas.h0_gosminhas && !p.miss.viuLia && !G.missaoPronta(p, 'h0_gosminhas')) return '!';
    let andamento = false;
    for (const id in p.miss.ativas) {
      const d = G.defMissao(p, id);
      if (!d || G.paraMissao(p, d) !== npcId) continue;
      if (G.missaoPronta(p, id)) return '?';
      andamento = true;
    }
    if (npcId === 'mural' && (p.miss.mural.length < 3 || p.miss.mural.some((d) => !p.miss.ativas[d.id]))) return '!';
    for (const id in G.MISSOES) if (G.MISSOES[id].de === npcId && disponivel(p, G.MISSOES[id])) return '!';
    return andamento ? '…' : null;
  };

  // ---------- mural: pedidos sorteados pelo nível ----------
  const NAO_MURAL = ['alvoTreino', 'escudeiro'];
  G.gerarPedido = (p) => {
    const lv = p.nivel;
    let mons = Object.keys(G.MONSTROS).filter((k) => { const d = G.MONSTROS[k]; return !d.chefe && !d.treino && !d.duelo && !NAO_MURAL.includes(k) && d.xp > 0; });
    let perto = mons.filter((k) => G.MONSTROS[k].nivel >= lv - 8 && G.MONSTROS[k].nivel <= lv + 3);
    if (perto.length < 2) perto = mons.sort((a, b) => Math.abs(G.MONSTROS[a].nivel - lv) - Math.abs(G.MONSTROS[b].nivel - lv)).slice(0, 4);
    const usados = p.miss.mural.map((d) => d.alvo || Object.keys(d.itens || {})[0]);
    const ops = perto.filter((k) => !usados.includes(k));
    const k = (ops.length ? ops : perto)[Math.floor(Math.random() * (ops.length || perto.length))], m = G.MONSTROS[k];
    p.miss.seq = (p.miss.seq || 0) + 1;
    const id = 'mu' + p.miss.seq;
    const mats = m.drops.filter(([i, ch]) => G.ITENS[i] && !G.ITENS[i].usavel && !G.ITENS[i].carta && !G.ITENS[i].missao && i !== 'pedraRefino' && ch >= 0.2);
    if (Math.random() < 0.25 && !p.miss.mural.some((d) => d.para)) {
      // levar poções para um morador da cidade
      const [pocao, n] = lv < 15 ? ['pocao', 5] : lv < 30 ? ['pocaoLaranja', 3] : ['pocaoBranca', 2];
      const quem = ['lia', 'curandeira', 'estabulo', 'guardaNorte', 'guardaSul', 'guardaLeste'][Math.floor(Math.random() * 6)];
      return { id, mural: true, nome: `Entrega: ${G.nomeItem(pocao)}`, de: 'mural', para: quem, tipo: 'coletar', itens: { [pocao]: n }, nivel: lv, meta: n,
        dica: `Leve ${n}× ${G.nomeItem(pocao)} para ${G.NPCS[quem].nome}, em Valdora.`,
        fim: 'Ah, as poções que eu pedi no mural! Muito obrigado. Aqui está o pagamento combinado.',
        premio: { xp: lv * 40, xpc: lv * 20, moedas: Math.round(G.ITENS[pocao].preco * n * 1.6) } };
    }
    if (mats.length && Math.random() < 0.4) {
      const [item] = mats[Math.floor(Math.random() * mats.length)], n = 4 + Math.floor(Math.random() * 4);
      return { id, mural: true, nome: `Pedido: ${G.nomeItem(item)}`, de: 'mural', tipo: 'coletar', itens: { [item]: n }, nivel: m.nivel, meta: n,
        dica: `Traga ${n}× ${G.nomeItem(item)} (de ${m.nome}) e entregue no Mural de Valdora.`,
        fim: 'Pedido cumprido! O morador que fez o pedido deixou a recompensa no mural.',
        premio: { xp: Math.round(m.xp * n * 1.2), xpc: Math.round(m.xpc * n * 1.2), moedas: Math.round(G.ITENS[item].preco * n * 1.5) } };
    }
    const n = 8 + Math.floor(Math.random() * 8);
    return { id, mural: true, nome: `Caça: ${m.nome}`, de: 'mural', tipo: 'cacar', alvo: k, meta: n, nivel: m.nivel,
      dica: `Derrote ${n}× ${m.nome} e volte ao Mural de Valdora.`,
      fim: 'Caça cumprida! O morador que fez o pedido deixou a recompensa no mural.',
      premio: { xp: Math.round(m.xp * n * 0.6), xpc: Math.round(m.xpc * n * 0.6), moedas: m.nivel * n * 6 } };
  };
  G.encherMural = (p) => { while (p.miss.mural.length < 3) p.miss.mural.push(G.gerarPedido(p)); };

  // ---------- ações (usadas pelos NPCs, pelo diário e pela cena) ----------
  const textoPremio = (pr) => [pr.xp ? `${pr.xp} XP` : '', pr.moedas ? `${pr.moedas} moedas` : '', ...(pr.itens || []).map(([i, q, r]) => `${q > 1 ? q + '× ' : ''}${r ? '+' + r + ' ' : ''}${G.nomeItem(i)}`)].filter(Boolean).join(', ');
  G.textoPremio = textoPremio;

  G.Miss = {
    ativasComuns: (p) => Object.keys(p.miss.ativas).filter((id) => !(G.defMissao(p, id) || {}).historia).length,

    aceitar(c, id) {
      const p = c.p, d = G.defMissao(p, id);
      if (!d.historia && G.Miss.ativasComuns(p) >= LIMITE) { G.ui.log(`Você já tem ${LIMITE} missões. Termine ou abandone uma no Diário.`, 'perigo'); return; }
      p.miss.ativas[id] = { conta: 0, vistos: {} };
      if (d.aoAceitar) d.aoAceitar(c);
      G.ui.log(`Missão aceita: ${d.nome}. ${d.dica}`, 'nivel');
      c.atualizarMarcadoresNpc(); c.salvar(); G.ui.atualizar();
    },

    entregar(c, id) {
      const p = c.p, d = G.defMissao(p, id);
      if (!G.missaoPronta(p, id)) return;
      if (d.tipo === 'coletar') for (const k in d.itens) { p.inv[k] -= d.itens[k]; if (p.inv[k] <= 0) delete p.inv[k]; }
      if (d.tipo === 'entregar') { p.inv[d.item]--; if (p.inv[d.item] <= 0) delete p.inv[d.item]; }
      if (d.tipo === 'drop') delete p.inv[d.item];
      delete p.miss.ativas[id];
      const pr = d.premio || {};
      if (pr.moedas) p.dinheiro += pr.moedas;
      for (const [i, q, r] of pr.itens || []) {
        if (G.EQUIPS[i]) { for (let k = 0; k < q; k++) { const e = G.novaPeca(p, i); if (r) e.ref = r; } } else c.ganharItem(i, q);
      }
      if (d.mural) { p.miss.mural = p.miss.mural.filter((x) => x.id !== id); G.encherMural(p); } else p.miss.feitas[id] = 1;
      G.ui.log(`Missão concluída: ${d.nome}!${textoPremio(pr) ? ' Recompensa: ' + textoPremio(pr) + '.' : ''}`, 'nivel');
      c.efeitoNivel('Missão concluída!', '#ffd23f');
      if (d.aoEntregar) d.aoEntregar(c);
      if (pr.xp || pr.xpc) c.ganharXp(pr.xp || 0, pr.xpc || 0);
      if (d.historia) {
        p.miss.historia = d.prox || null;
        if (d.prox) {
          const n = G.MISSOES[d.prox];
          p.miss.ativas[d.prox] = { conta: 0, vistos: {} };
          G.ui.log(`História — ${n.cap}: ${n.dica}`, 'nivel');
        }
      }
      c.atualizarMarcadoresNpc(); c.salvar(); G.ui.atualizar();
    },

    // Fim de "O Coração de Elúria": título, festa e o aviso de que a história continua
    final(c) {
      const p = c.p;
      p.titulo = 'Herói de Elúria';
      p.miss.festa = {};
      c.atualizarTitulo();
      if (c.m.id === 'valdora') c.fogos();
      G.ui.melodia && G.ui.melodia();
      G.ui.log('Você ganhou o título "Herói de Elúria"!', 'nivel');
      setTimeout(() => G.ui.dialogo('Fim de "O Coração de Elúria"... por enquanto',
        'Parabéns! Você selou o Coração e salvou Elúria. Mas o Colecionador fugiu com um pedaço do Coração, e ninguém sabe o que ele pretende fazer com isso. A história continua no Capítulo 7, "A Fonte Esquecida", nas Ruínas Celestes (a partir do nível 45). Até lá, Valdora está em festa: converse com os moradores!',
        [{ texto: 'Continuar a aventura' }]), 1200);
    },

    abandonar(c, id) {
      const p = c.p, d = G.defMissao(p, id);
      if (!d || d.historia) return;
      delete p.miss.ativas[id];
      if (d.tipo === 'entregar' && p.inv[d.item]) delete p.inv[d.item];
      G.ui.log(`Missão abandonada: ${d.nome}.`, 'info');
      c.atualizarMarcadoresNpc(); c.salvar(); G.ui.atualizar();
    },

    // um monstro (ou chefe) foi derrotado
    matou(c, m) {
      const p = c.p;
      for (const id in p.miss.ativas) {
        const d = G.defMissao(p, id), a = p.miss.ativas[id];
        if (d && d.tipo === 'drop' && d.alvo === m.id && (p.inv[d.item] || 0) < d.meta && Math.random() < d.chance) {
          c.ganharItem(d.item, 1);
          G.ui.log(`${m.d.nome} deixou cair: ${G.nomeItem(d.item)}!${d.meta > 1 ? ` (${p.inv[d.item]} de ${d.meta})` : ''}`, 'item');
          if (G.missaoPronta(p, id)) G.ui.log(`Missão pronta: ${d.nome}! ${G.textoVolta(p, d)}.`, 'nivel');
          c.atualizarMarcadoresNpc();
          continue;
        }
        if (!d || (d.tipo !== 'cacar' && d.tipo !== 'chefe') || d.alvo !== m.id || a.conta >= d.meta) continue;
        a.conta++;
        if (a.conta >= d.meta) {
          if (d.ganha) { c.ganharItem(d.ganha, 1); G.ui.log(`Uma ${m.d.nome} deixou cair: ${G.nomeItem(d.ganha)}!`, 'item'); }
          G.ui.log(`Missão pronta: ${d.nome}! ${G.textoVolta(p, d)}.`, 'nivel');
          c.atualizarMarcadoresNpc();
        } else G.ui.log(`${d.nome}: ${a.conta} de ${d.meta}.`, 'nivel');
      }
    },

    visitar(c, ponto) {
      const p = c.p, pt = G.PONTOS[ponto], a = p.miss.ativas[pt.missao];
      if (!a) return;
      a.vistos = a.vistos || {};
      a.vistos[ponto] = 1;
      const d = G.defMissao(p, pt.missao);
      G.ui.log(G.missaoPronta(p, pt.missao) ? `Missão pronta: ${d.nome}! ${G.textoVolta(p, d)}.` : `${d.nome}: ${G.progressoMissao(p, pt.missao)}.`, 'nivel');
      c.efeitoNivel(pt.nome, '#fff0a0');
      c.atualizarMarcadoresNpc(); c.salvar(); G.ui.atualizar();
    },

    // Opções extras na conversa com um NPC (entregar missões e missões novas)
    opcoes(c, npcId) {
      const p = c.p, ops = [];
      if (!p.miss) return ops;
      for (const id in p.miss.ativas) {
        const d = G.defMissao(p, id);
        if (!d || G.paraMissao(p, d) !== npcId || !G.missaoPronta(p, id)) continue;
        ops.push({
          texto: `✔ ${d.historia ? 'História' : 'Missão'}: ${d.nome}`,
          acao: () => G.ui.dialogo(G.NPCS[npcId].nome, d.fim, [{ texto: d.premio && textoPremio(d.premio) ? 'Receber recompensa' : 'Continuar', acao: () => G.Miss.entregar(c, id) }]),
        });
      }
      for (const id in G.MISSOES) {
        const d = G.MISSOES[id];
        if (d.de !== npcId || !disponivel(p, d)) continue;
        ops.push({
          texto: `! Missão: ${d.nome}`,
          acao: () => G.ui.dialogo(G.NPCS[npcId].nome, `${d.texto} (Recompensa: ${textoPremio(d.premio)}.)`, [{ texto: 'Aceitar', acao: () => G.Miss.aceitar(c, id) }, { texto: 'Agora não' }]),
        });
      }
      return ops;
    },

    // Onde fica o destino da missão rastreada, neste mapa: [x, y] ou null
    destino(c) {
      const p = c.p, id = G.Miss.rastreada(p);
      if (!id) return null;
      const d = G.defMissao(p, id);
      if (!G.missaoPronta(p, id)) {
        if (d.tipo === 'explorar') { const k = d.pontos.find((q) => !(p.miss.ativas[id].vistos || {})[q] && G.PONTOS[q].mapa === c.m.id); if (k) { const e = c.npcs.find((n) => n.id === 'ponto_' + k); if (e) return [e.gx, e.gy]; } }
        if (d.tipo === 'chefe' && c.m.def.chefe && c.m.def.chefe.id === d.alvo) return [c.m.def.chefe.x, c.m.def.chefe.y];
        if (d.tipo !== 'falar' && d.tipo !== 'entregar') return null;
      }
      const alvo = G.paraMissao(p, d), e = c.npcs.find((n) => n.id === alvo);
      return e ? [e.gx, e.gy] : null;
    },

    // A missão mostrada no rastreador: a escolhida no diário, ou a da história
    rastreada(p) {
      if (p.miss.rastro && p.miss.ativas[p.miss.rastro]) return p.miss.rastro;
      if (p.miss.historia && p.miss.ativas[p.miss.historia]) return p.miss.historia;
      return Object.keys(p.miss.ativas)[0] || null;
    },
  };

  // Livro da história: o resumo de cada capítulo aparece no Diário quando ele termina
  G.CAPITULOS = [
    { nome: 'Prólogo: A Chegada', ultima: 'h0_clara', resumo: 'Você chegou a Valdora para ser aventureiro. Ajudando a Instrutora Lia com as Gosminhas, achou uma pedrinha que pulsava como um coração. A Irmã Clara reconheceu ali um cristal antigo, que deixa os monstros bravos, e te deu o pingente da mestra dela.' },
    { nome: 'Capítulo 1: O Caminho', ultima: 'h1_classe', resumo: 'Você escolheu a sua classe. O seu mestre lembrou que o Fazendeiro Joca já tinha visto uma pedra igual, dentro de uma gosma.' },
    { nome: 'Capítulo 2: O Rei da Campina', ultima: 'h2_rei', resumo: 'Na Campina, o Rei Gosma devorava a plantação do Joca. Ao derrotá-lo, você encontrou a primeira Lasca do Coração.' },
    { nome: 'Capítulo 3: A Lenda do Bosque', ultima: 'h3_rainha', resumo: 'O Velho Teodoro contou a lenda do Coração de Elúria, selado debaixo das Colinas. A Tábua Antiga avisou: quem juntar as lascas terá o poder do selo. A Rainha Vespa guardava a segunda lasca.' },
    { nome: 'Capítulo 4: O Colecionador', ultima: 'h4_colosso', resumo: 'Alguém estava comprando lascas. Uma carta nos Saqueadores revelou o Colecionador, que assina só "C.". Você chegou antes dele ao Colosso de Âmbar, e o Velho Gusmão fez a Lanterna de Cristal com a luz das três lascas.' },
    { nome: 'Capítulo 5: Fundo da Terra', ultima: 'h5_mapa', resumo: 'O Diário do Mineiro mostrou que os Mineiros Perdidos foram enfeitiçados pelo canto do Coração. Você ficou forte o bastante para resistir e juntou o mapa do 2º andar da Caverna.' },
    { nome: 'Capítulo 6: O Coração de Elúria', ultima: 'h6_festa', resumo: 'Você derrotou a Serpe de Cristal e refez o selo com as lascas. Valdora fez festa para o Herói de Elúria. Mas um quarto pedaço do Coração já tinha sido levado: o Colecionador continua solto, e a pista dele leva às Ruínas Celestes.' },
  ];

  // Falas da festa, depois do fim da história (cada morador fala uma vez)
  G.FALAS_FESTA = {
    lia: 'Eu sabia! Desde a primeira Gosminha eu sabia que você ia longe. Todos os aprendizes querem ser como você agora!',
    curandeira: 'O pingente da minha mestra parou de tremer. O Coração está calmo de novo. Obrigada, de verdade.',
    vendedor: 'O herói de Elúria comprou na minha loja! Vou pendurar uma placa: "Aqui compra o Herói".',
    ferreira: 'Meu pai não para de contar para todo mundo que foi ele quem fez a sua lanterna. Deixa ele, está feliz.',
    mForjador: 'Hehe, a lanterna aguentou! Sabia que aguentava. Mas esse tal Colecionador... fique de olho, viu?',
    estabulo: 'Até os cavalos estão mais calmos desde que o selo fechou. E o meu primo Joca não para de falar de você!',
    joca: 'Minha plantação nunca esteve tão bonita! Tem cenoura de graça para você pelo resto da vida.',
    tiao: 'Os Toquinhos andam tão calminhos que um até me ajudou a carregar lenha. Coisa de herói, isso.',
    guardaLeste: 'Herói! (O guarda bate continência.) A guarda de Valdora está às suas ordens.',
    guardaOeste: 'Os Saqueadores sumiram das estradas. Dizem que o chefe deles fugiu para longe... com um tal de "C.".',
    mSabio: 'Vou escrever tudo isso num livro. Mas vou deixar umas páginas em branco: algo me diz que essa história não acabou.',
  };

  // ---------- NPCs das missões ----------
  const tchau = { texto: 'Até mais' };
  Object.assign(G.NPCS, {
    joca: { nome: 'Fazendeiro Joca', sprite: 'npcJoca', falar: () => ({ texto: 'Bom dia! Cuidado com as lebres: elas parecem fofinhas, mas esses chifres doem.', opcoes: [tchau] }) },
    tiao: { nome: 'Lenhador Tião', sprite: 'npcTiao', falar: () => ({ texto: 'Ô, aventureiro! Madeira boa é a do Bosque Sussurrante. Só tome cuidado com os tocos que andam.', opcoes: [tchau] }) },
    mural: {
      nome: 'Mural de Valdora', sprite: 'mural',
      falar: (c) => {
        const p = c.p;
        G.encherMural(p);
        const livres = p.miss.mural.filter((d) => !p.miss.ativas[d.id]);
        return {
          texto: livres.length ? 'Pedidos dos moradores de Valdora. Escolha um: quando terminar, volte aqui para receber a recompensa.' : 'Você já pegou todos os pedidos do mural. Termine algum e volte para ver os novos.',
          opcoes: livres.map((d) => ({
            texto: d.nome + ` (${d.tipo === 'cacar' ? d.meta + '×' : d.meta + ' itens'})`,
            acao: () => G.ui.dialogo('Mural de Valdora', `${d.dica} Recompensa: ${textoPremio(d.premio)}.`, [{ texto: 'Pegar o pedido', acao: () => G.Miss.aceitar(c, d.id) }, { texto: 'Voltar', acao: () => c.falarCom('mural') }]),
          })).concat([tchau]),
        };
      },
    },
  });
  for (const k in G.PONTOS) {
    const pt = G.PONTOS[k];
    const ativo = (p) => !!(p.miss && p.miss.ativas[pt.missao] && !(p.miss.ativas[pt.missao].vistos || {})[k]);
    G.NPCS['ponto_' + k] = {
      nome: pt.nome, sprite: pt.sprite, visivel: ativo,
      auto: pt.fixo ? (p) => G.missaoPronta(p, pt.missao) : null,
      falar: (c) => ({ texto: pt.texto + (pt.fixo && !G.missaoPronta(c.p, pt.missao) ? ' Mas a Serpe de Cristal está bem ali. Primeiro, derrote-a.' : ''), opcoes: pt.fixo ? [{ texto: 'Afastar-se' }] : [{ texto: 'Examinar', acao: () => G.Miss.visitar(c, k) }] }),
    };
  }
})();
