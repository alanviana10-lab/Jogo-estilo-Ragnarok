// v0.6: 2ª classe do Espadachim, do Mago e do Patrulheiro.
// A 2ª classe continua com as habilidades da 1ª e pode gastar pontos nelas também.
(function () {
  'use strict';
  const G = window.G;
  const H = (o) => Object.assign({
    max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false,
  }, o);
  const s1 = (ms) => (ms / 1000).toFixed(1).replace('.', ',');

  // Atordoar/prender dura menos em monstros de nível alto? Não: chefes são imunes (ver jogo.js).
  Object.assign(G.HABS, {
    // ------------------------------------------------------------ Cavaleiro Rubro
    maestriaMontante: H({
      nome: 'Maestria do Montante', classe: 'cavaleiro', sigla: 'MM', cor: '#b0303a',
      resumo: 'Treino com armas pesadas: mais ataque com espada ou machado de duas mãos.',
      desc: (lv) => `+${lv * 5} de ataque com armas de duas mãos.`,
    }),
    montaria: H({
      nome: 'Montaria', classe: 'cavaleiro', max: 1, tipo: 'alterna', sigla: 'Mo', cor: '#8a5a32',
      resumo: 'Monta (ou desce) da sua montaria. Montado, você anda muito mais rápido. A montaria se troca no Estábulo de Valdora.',
      desc: () => '+35% de velocidade montado.',
      efeito: (c) => c.buff('montaria', 1, Infinity),
    }),
    investida: H({
      nome: 'Investida', classe: 'cavaleiro', tipo: 'alvo', alcance: 6, sigla: 'In', cor: '#d0503a',
      sp: () => 18, recarga: 3000,
      resumo: 'Corre até um monstro distante e acerta um golpe que o joga para trás.',
      desc: (lv) => `Dano de ${150 + lv * 25}% e empurra 2 casas. Alcance de 6 casas.`,
      efeito: (c, lv, m) => c.investida(m, 1.5 + lv * 0.25),
    }),
    laminaGiratoria: H({
      nome: 'Lâmina Giratória', classe: 'cavaleiro', tipo: 'proprio', req: { maestriaMontante: 3 }, sigla: 'LG', cor: '#e07a5a',
      sp: () => 20, recarga: 1500,
      resumo: 'Gira a arma e acerta todos os monstros em volta.',
      desc: (lv) => `Dano de ${120 + lv * 25}% em quem estiver a até 2 casas.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.2, 0xff8a6a);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.2)) c.danoFisico(m, 1.2 + lv * 0.25, { acerto: 100 });
      },
    }),
    perfurar: H({
      nome: 'Perfurar', classe: 'cavaleiro', tipo: 'alvo', alcance: 'arma', sigla: 'Pe', cor: '#a0a8b8',
      sp: () => 12, recarga: 600,
      resumo: 'Um golpe que atravessa a armadura do monstro.',
      desc: (lv) => `Dano de ${100 + lv * 15}% ignorando ${50 + lv * 5}% da defesa.`,
      efeito: (c, lv, m) => c.danoFisico(m, 1 + lv * 0.15, { ignoraDef: 0.5 + lv * 0.05, cor: '#e8eef8' }),
    }),
    gritoGuerra: H({
      nome: 'Grito de Guerra', classe: 'cavaleiro', tipo: 'buff', max: 5, sigla: 'GG', cor: '#c02a2a',
      sp: () => 30, recarga: 1000,
      resumo: 'Um grito de fúria: muito mais ataque, um pouco menos de defesa.',
      desc: (lv) => `+${lv * 6}% de ataque e −${lv * 2} de defesa por 60 s.`,
      efeito: (c, lv) => c.buff('gritoGuerra', lv, 60000),
    }),

    // ------------------------------------------------------------------- Guardião
    maestriaEscudo: H({
      nome: 'Maestria de Escudo', classe: 'guardiao', sigla: 'ME', cor: '#5a7fb0',
      resumo: 'Sabe usar o escudo: mais defesa enquanto estiver com um.',
      desc: (lv) => `+${lv * 2} de defesa com escudo.`,
    }),
    muralhaEscudo: H({
      precisaEscudo: true, nome: 'Muralha de Escudo', classe: 'guardiao', tipo: 'buff', sigla: 'Mu', cor: '#3a5a90',
      sp: () => 25, recarga: 1000,
      resumo: 'Fica atrás do escudo: leva bem menos dano, mas anda mais devagar.',
      desc: (lv) => `Dano recebido −${lv * 5}% e velocidade −30% por 60 s.`,
      efeito: (c, lv) => c.buff('muralhaEscudo', lv, 60000),
    }),
    arremessoEscudo: H({
      precisaEscudo: true, nome: 'Arremesso de Escudo', classe: 'guardiao', tipo: 'alvo', alcance: 7, sigla: 'AE', cor: '#7a9ad0',
      sp: () => 15, recarga: 1500,
      resumo: 'Joga o escudo num monstro de longe. Quanto melhor o escudo, mais dói. Pode deixar o monstro tonto.',
      desc: (lv) => `Dano: ${60 + lv * 10}% do ataque + ${lv * 3}× a defesa do escudo. ${20 + lv * 5}% de chance de atordoar por 2 s.`,
      efeito: (c, lv, m) => c.arremessoEscudo(m, lv),
    }),
    golpeSagrado: H({
      nome: 'Golpe Sagrado', classe: 'guardiao', tipo: 'proprio', sigla: 'GS', cor: '#f0d060',
      sp: () => 22, recarga: 2000,
      resumo: 'Uma explosão de luz em volta. Usa a média do ataque e do ataque mágico, e nunca erra.',
      desc: (lv) => `Dano sagrado de ${100 + lv * 25}% em quem estiver a até 2,5 casas.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.6, 0xfff0a0);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.6)) c.danoSagrado(m, 1 + lv * 0.25);
      },
    }),
    revide: H({
      nome: 'Revide', classe: 'guardiao', tipo: 'buff', sigla: 'Rv', cor: '#a04a3a',
      sp: () => 20, recarga: 1000,
      resumo: 'Quem bate em você também se machuca.',
      desc: (lv) => `Devolve ${lv * 6}% do dano recebido por 60 s.`,
      efeito: (c, lv) => c.buff('revide', lv, 60000),
    }),
    vigorSagrado: H({
      nome: 'Vigor Sagrado', classe: 'guardiao', sigla: 'VS', cor: '#70c080',
      resumo: 'Uma força sagrada fecha as feridas aos poucos.',
      desc: (lv) => `+${lv * 5} de HP a cada recuperação.`,
    }),

    // -------------------------------------------------------------------- Arcanjo
    menteAmpla: H({
      nome: 'Mente Ampla', classe: 'arcanjo', sigla: 'MA', cor: '#9a7ae0',
      resumo: 'A magia flui com mais força.',
      desc: (lv) => `+${lv * 3}% de ataque mágico.`,
    }),
    tempestadeFogo: H({
      nome: 'Tempestade de Fogo', classe: 'arcanjo', tipo: 'area', alcance: 9, sigla: 'TF', cor: '#e8552a',
      sp: () => 40, conj: () => 2000, recarga: 2500,
      resumo: 'Ondas de fogo caem numa área grande.',
      desc: (lv) => `4 ondas de ${80 + lv * 12}% de dano mágico numa área de 2,5 casas.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2.5, 4, 600, 0xff6a2a, (a) => c.danoMagico(a, 0.8 + lv * 0.12, { cor: '#ffb070', sem: true })),
    }),
    nevasca: H({
      nome: 'Nevasca', classe: 'arcanjo', tipo: 'area', alcance: 9, sigla: 'Nv', cor: '#6ac0f0',
      sp: () => 45, conj: () => 2200, recarga: 3000,
      resumo: 'Uma nevasca numa área: machuca e pode congelar.',
      desc: (lv) => `3 ondas de ${70 + lv * 10}% de dano mágico. ${15 + lv * 3}% de chance de congelar a cada onda.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2.5, 3, 700, 0xbfefff, (a) => {
        c.danoMagico(a, 0.7 + lv * 0.1, { cor: '#bfefff', sem: true });
        if (a.vivo && Math.random() * 100 < 15 + lv * 3) c.congelar(a, 3000);
      }),
    }),
    meteoro: H({
      nome: 'Meteoro', classe: 'arcanjo', tipo: 'area', alcance: 9, req: { tempestadeFogo: 5 }, sigla: 'Me', cor: '#c03a1a',
      sp: () => 70, conj: () => 3500, recarga: 6000,
      resumo: 'Demora para conjurar, mas uma pedra em chamas cai do céu com um dano enorme.',
      desc: (lv) => `${300 + lv * 40}% de dano mágico numa área de 3 casas.`,
      efeito: (c, lv, m, pt) => c.meteoro(pt, 3 + lv * 0.4),
    }),
    amplificar: H({
      nome: 'Amplificar', classe: 'arcanjo', tipo: 'buff', max: 5, sigla: 'Am', cor: '#e0a0ff',
      sp: () => 30, recarga: 1000,
      resumo: 'Concentra poder: a próxima habilidade que você usar sai mais forte.',
      desc: (lv) => `A próxima habilidade causa +${lv * 10}% de dano mágico. Espera até 30 s.`,
      efeito: (c, lv) => c.buff('amplificar', lv, 30000),
    }),
    escudoGelo: H({
      nome: 'Escudo de Gelo', classe: 'arcanjo', tipo: 'buff', sigla: 'EG', cor: '#9fe0ff',
      sp: () => 35, conj: () => 1000, recarga: 1000,
      resumo: 'Um escudo de gelo absorve o dano, e quem bate nele pode congelar.',
      desc: (lv) => `Absorve ${lv * 40} de dano por até 60 s. 30% de chance de congelar quem te ataca.`,
      efeito: (c, lv) => c.buff('escudoGelo', lv, 60000, { escudo: lv * 40 }),
    }),

    // ---------------------------------------------------------------------- Sábio
    leituraRapida: H({
      nome: 'Leitura Rápida', classe: 'sabio', sigla: 'LR', cor: '#5a9a6a',
      resumo: 'Lê os feitiços num piscar de olhos: conjura mais rápido.',
      desc: (lv) => `Conjuração −${lv * 5}%.`,
    }),
    silenciar: H({
      nome: 'Silenciar', classe: 'sabio', tipo: 'alvo', alcance: 9, sigla: 'Si', cor: '#6a6ab0',
      sp: () => 20, conj: () => 500, recarga: 3000,
      resumo: 'Cala o monstro: ele para de usar as habilidades dele. Num chefe, ele não chama ajuda nem usa o golpe em área enquanto durar.',
      desc: (lv) => `${40 + lv * 6}% de chance (metade em chefes). Dura ${5 + lv} s.`,
      efeito: (c, lv, m) => c.silenciar(m, lv),
    }),
    runaElemental: H({
      nome: 'Runa Elemental', classe: 'sabio', tipo: 'area', alcance: 9, sigla: 'RE', cor: '#a07ae0',
      sp: () => 35, conj: () => 1200, recarga: 2000,
      resumo: 'Desenha uma runa no chão que machuca quem fica em cima, por 6 segundos.',
      desc: (lv) => `${50 + lv * 8}% de dano mágico por segundo numa área de 2 casas.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2, 6, 1000, 0xc08aff, (a) => c.danoMagico(a, 0.5 + lv * 0.08, { cor: '#d8b0ff', sem: true })),
    }),
    encantarArma: H({
      nome: 'Encantar Arma', classe: 'sabio', tipo: 'buff', sigla: 'EA', cor: '#d08ae0',
      sp: () => 30, recarga: 1000,
      resumo: 'Sua arma brilha com magia: cada ataque normal ganha um dano mágico extra.',
      desc: (lv) => `+${lv * 5}% do ataque mágico em cada ataque, por 180 s.`,
      efeito: (c, lv) => c.buff('encantarArma', lv, 180000),
    }),
    canalizar: H({
      nome: 'Canalizar', classe: 'sabio', tipo: 'proprio', max: 5, sigla: 'Ca', cor: '#4a8ad0',
      sp: () => 0, recarga: 3000,
      resumo: 'Troca um pouco da sua vida por energia mágica.',
      desc: (lv) => `Perde 10% do HP máximo e ganha ${30 + lv * 10}% disso em SP.`,
      efeito: (c, lv) => c.canalizar(lv),
    }),
    dissipar: H({
      nome: 'Dissipar', classe: 'sabio', tipo: 'alvo', alcance: 9, sigla: 'Di', cor: '#e0e0ff',
      sp: () => 25, recarga: 4000,
      resumo: 'Desfaz a magia do monstro. Se o chefe estiver preparando o golpe em área, o golpe é cancelado.',
      desc: (lv) => `${50 + lv * 10}% de dano mágico. Cancela o golpe em área e atrasa o próximo em ${lv} s.`,
      efeito: (c, lv, m) => c.dissipar(m, lv),
    }),

    // -------------------------------------------------------------------- Caçador
    falcao: H({
      nome: 'Falcão', classe: 'cacador', sigla: 'Fa', cor: '#8a6a3a',
      resumo: 'Um companheiro voa com você e ataca sozinho de vez em quando. O companheiro se troca no Estábulo de Valdora.',
      desc: (lv) => `${lv * 3}% de chance, a cada ataque, de o companheiro atacar junto.`,
    }),
    ataqueFalcao: H({
      nome: 'Ataque do Companheiro', classe: 'cacador', tipo: 'alvo', alcance: 9, req: { falcao: 1 }, sigla: 'AC', cor: '#b08a4a',
      sp: () => 20, recarga: 1500,
      resumo: 'Manda o companheiro mergulhar num monstro com força. Usa DES, AGI e INT e nunca erra.',
      desc: (lv) => `Dano de (3×DES + AGI + INT) × ${(1 + lv * 0.2).toFixed(1).replace('.', ',')}.`,
      efeito: (c, lv, m) => c.ataqueAve(m, 1 + lv * 0.2),
    }),
    armadilhaExplosiva: H({
      nome: 'Armadilha Explosiva', classe: 'cacador', tipo: 'area', alcance: 5, sigla: 'AX', cor: '#d0702a',
      sp: () => 15, recarga: 800,
      resumo: 'Põe uma armadilha no chão. Quando um monstro pisa, ela explode. Até 3 armadilhas, que somem em 60 s.',
      desc: (lv) => `Explosão de (2×DES + INT) × ${(1 + lv * 0.25).toFixed(2).replace('.', ',')} numa área de 1,5 casa.`,
      efeito: (c, lv, m, pt) => c.porArmadilha('explosiva', pt, lv),
    }),
    armadilhaLaco: H({
      nome: 'Armadilha de Laço', classe: 'cacador', tipo: 'area', alcance: 5, max: 5, sigla: 'AL', cor: '#8a7a4a',
      sp: () => 12, recarga: 800,
      resumo: 'Uma armadilha que prende o monstro no lugar. Chefes escapam.',
      desc: (lv) => `Prende por ${s1(lv * 1200)} s.`,
      efeito: (c, lv, m, pt) => c.porArmadilha('laco', pt, lv),
    }),
    tiroCerteiro: H({
      precisaArco: true, nome: 'Tiro Certeiro', classe: 'cacador', tipo: 'alvo', alcance: 'arma', sigla: 'TC', cor: '#6a8a3a',
      sp: () => 18, recarga: 1200,
      resumo: 'Uma flecha bem mirada que nunca erra.',
      desc: (lv) => `Dano de ${150 + lv * 20}%, sempre acerta.`,
      efeito: (c, lv, m) => c.flecha(m, () => c.danoFisico(m, 1.5 + lv * 0.2, { sempre: true, cor: '#d8ff9a' })),
    }),
    sentidosAgucados: H({
      nome: 'Sentidos Aguçados', classe: 'cacador', sigla: 'SA', cor: '#4a7a3a',
      resumo: 'Olhos e ouvidos de caçador: mais crítico e mais alcance com o arco.',
      desc: (lv) => `+${(lv * 0.5).toFixed(1).replace('.', ',')}% de crítico e +${Math.floor(lv / 4)} casa${Math.floor(lv / 4) === 1 ? '' : 's'} de alcance.`,
    }),

    // ---------------------------------------------------------------------- Bardo
    maestriaMusical: H({
      nome: 'Maestria Musical', classe: 'bardo', sigla: 'MM', cor: '#c0609a',
      resumo: 'Toca melhor: as canções ficam mais fortes.',
      desc: (lv) => `Canções +${lv * 10}% mais fortes.`,
    }),
    cancaoCoragem: H({
      nome: 'Canção da Coragem', classe: 'bardo', tipo: 'alterna', cancao: true, drena: 3, sigla: 'CC', cor: '#e0603a',
      sp: () => 12,
      resumo: 'Liga e desliga. Uma canção que dá coragem: mais ataque. Gasta SP enquanto toca. Só uma canção por vez.',
      desc: (lv) => `+${lv * 3} de ataque (com a Maestria Musical, mais). Gasta 3 SP a cada 5 s.`,
      efeito: (c, lv) => c.tocar('cancaoCoragem', lv),
    }),
    melodiaVeloz: H({
      nome: 'Melodia Veloz', classe: 'bardo', tipo: 'alterna', cancao: true, drena: 3, sigla: 'MV', cor: '#3aa0d0',
      sp: () => 12,
      resumo: 'Liga e desliga. Uma melodia ligeira: ataca e anda mais rápido. Só uma canção por vez.',
      desc: (lv) => `+${lv * 2}% de velocidade de ataque e de movimento. Gasta 3 SP a cada 5 s.`,
      efeito: (c, lv) => c.tocar('melodiaVeloz', lv),
    }),
    baladaDescanso: H({
      nome: 'Balada do Descanso', classe: 'bardo', tipo: 'alterna', cancao: true, drena: 2, sigla: 'BD', cor: '#60b080',
      sp: () => 10,
      resumo: 'Liga e desliga. Uma balada calma: recupera HP e SP mais rápido. Só uma canção por vez.',
      desc: (lv) => `Recuperação de HP e SP +${lv * 10}%. Gasta 2 SP a cada 5 s.`,
      efeito: (c, lv) => c.tocar('baladaDescanso', lv),
    }),
    flechaSonora: H({
      precisaArco: true, nome: 'Flecha Sonora', classe: 'bardo', tipo: 'alvo', alcance: 'arma', sigla: 'FS', cor: '#d0a03a',
      sp: () => 14, recarga: 900,
      resumo: 'Uma flecha que zune alto e pode deixar o monstro tonto.',
      desc: (lv) => `Dano de ${100 + lv * 15}%. ${lv * 5}% de chance de atordoar por 2 s.`,
      efeito: (c, lv, m) => c.flecha(m, () => { if (c.danoFisico(m, 1 + lv * 0.15, { acerto: 10, cor: '#ffe08a' }) && Math.random() * 100 < lv * 5) c.atordoar(m, 2000); }),
    }),
    notaDissonante: H({
      nome: 'Nota Dissonante', classe: 'bardo', tipo: 'proprio', sigla: 'ND', cor: '#a03a8a',
      sp: () => 18, recarga: 2000,
      resumo: 'Uma nota desafinada que machuca e empurra os monstros em volta.',
      desc: (lv) => `Dano de ${80 + lv * 15}% a até 2,5 casas, e empurra 2 casas.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.6, 0xff9ad2);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.6)) { c.danoFisico(m, 0.8 + lv * 0.15, { acerto: 100 }); c.empurrarMonstro(m, c.h, 2); }
      },
    }),
  });
  for (const id in G.HABS) G.HABS[id].id = id;
  G.CANCOES = Object.keys(G.HABS).filter((id) => G.HABS[id].cancao);

  // ----- classes -----
  Object.assign(G.CLASSES, {
    cavaleiro: {
      nome: 'Cavaleiro Rubro', base: 'espadachim', hp: 1.9, sp: 0.9, aspd: 0.9, max: 50, sprite: 'heroiCavaleiro', mestre: 'mCavaleiro',
      foco: 'FOR e VIT', resumo: 'Ataque pesado com armas de duas mãos, montado a cavalo.',
      habs: ['maestriaMontante', 'montaria', 'investida', 'laminaGiratoria', 'perfurar', 'gritoGuerra'],
      teste: { tipo: 'duelo', tempo: 90, texto: 'Um Cavaleiro Rubro prova o valor em duelo. Vença o meu escudeiro no campo de treino, ao sul da praça, em até 90 segundos.' },
    },
    guardiao: {
      nome: 'Guardião', base: 'espadachim', hp: 2.0, sp: 1.0, aspd: 0.95, max: 50, sprite: 'heroiGuardiao', mestre: 'mGuardiao',
      foco: 'VIT e FOR', resumo: 'Escudo e defesa: aguenta o que ninguém aguenta.',
      habs: ['maestriaEscudo', 'muralhaEscudo', 'arremessoEscudo', 'golpeSagrado', 'revide', 'vigorSagrado'],
      teste: { tipo: 'ondas', tempo: 60, texto: 'Um Guardião não cai. Aguente 60 segundos contra ondas de monstros no campo de treino, sem usar nenhuma poção.' },
    },
    arcanjo: {
      nome: 'Arcanjo', base: 'mago', hp: 0.95, sp: 2.6, aspd: 1.1, max: 50, sprite: 'heroiArcanjo', mestre: 'mArcanjo',
      foco: 'INT e DES', resumo: 'Magias enormes em área: fogo, gelo e meteoros.',
      habs: ['menteAmpla', 'tempestadeFogo', 'nevasca', 'meteoro', 'amplificar', 'escudoGelo'],
      teste: { tipo: 'magia3', meta: 3, texto: 'Derrote 3 monstros com uma única magia. Use uma magia em área num grupo de monstros já machucados.' },
    },
    sabio: {
      nome: 'Sábio', base: 'mago', hp: 1.0, sp: 2.3, aspd: 1.05, max: 50, sprite: 'heroiSabio', mestre: 'mSabio',
      foco: 'INT e DES', resumo: 'Controle: cala monstros, desfaz golpes de chefes e encanta a arma.',
      habs: ['leituraRapida', 'silenciar', 'runaElemental', 'encantarArma', 'canalizar', 'dissipar'],
      teste: { tipo: 'quiz', meta: 3, texto: 'Um Sábio conhece o mundo. Responda certo às minhas 3 perguntas sobre Elúria.' },
    },
    cacador: {
      nome: 'Caçador', base: 'patrulheiro', hp: 1.25, sp: 1.3, aspd: 0.9, max: 50, sprite: 'heroiCacador', mestre: 'mCacador',
      foco: 'DES e AGI', resumo: 'Arco forte, armadilhas e um companheiro que caça junto.',
      habs: ['falcao', 'ataqueFalcao', 'armadilhaExplosiva', 'armadilhaLaco', 'tiroCerteiro', 'sentidosAgucados'],
      teste: { tipo: 'entregarVarios', itens: { pelo: 3, galhada: 3 }, texto: 'Prove que sabe caçar: traga 3 Pelos de Lobo e 3 Galhadas de Cervo.' },
    },
    bardo: {
      nome: 'Bardo', base: 'patrulheiro', hp: 1.2, sp: 1.5, aspd: 0.95, max: 50, sprite: 'heroiBardo', mestre: 'mBardo',
      foco: 'DES e INT', resumo: 'Arco e música: canções que fortalecem você.',
      habs: ['maestriaMusical', 'cancaoCoragem', 'melodiaVeloz', 'baladaDescanso', 'flechaSonora', 'notaDissonante'],
      teste: { tipo: 'musica', meta: 4, texto: 'Vou tocar algumas notas. Repita na mesma ordem, em 4 rodadas.' },
    },
  });
  G.SEGUNDAS = { espadachim: ['cavaleiro', 'guardiao'], mago: ['arcanjo', 'sabio'], patrulheiro: ['cacador', 'bardo'] };
  G.NIVEL_SEGUNDA = 40;

  // Família: a classe e a classe de onde ela veio (o Cavaleiro também é Espadachim)
  G.familia = (c) => (G.CLASSES[c] && G.CLASSES[c].base ? [c, G.CLASSES[c].base] : [c]);
  G.ehSegunda = (c) => !!(G.CLASSES[c] && G.CLASSES[c].base);
  G.podeSegunda = (p, id) => G.CLASSES[id].base === p.classe && p.nivelClasse >= G.NIVEL_SEGUNDA;

  // ----- armas e escudo novos -----
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 3, bonus: null, loja: true, duasMaos: false }, o);
  Object.assign(G.EQUIPS, {
    montante: E({ nome: 'Montante', tipo: 'arma', arma: 'montante', atk: 62, nivel: 30, classes: ['cavaleiro'], duasMaos: true, preco: 12000, cor: '#c8d0da' }),
    escudoTorre: E({ nome: 'Escudo de Torre', tipo: 'escudo', def: 9, nivel: 30, classes: ['guardiao'], bonus: { hp: 150 }, preco: 9000, cor: '#7a9ad0' }),
    cetroArcano: E({ nome: 'Cetro Arcano', tipo: 'arma', arma: 'cajado', atk: 10, matk: 52, nivel: 30, classes: ['arcanjo'], bonus: { int: 3 }, preco: 12000, cor: '#ffd27a' }),
    grimorio: E({ nome: 'Grimório', tipo: 'arma', arma: 'livro', atk: 8, matk: 44, nivel: 30, classes: ['sabio'], bonus: { conj: 10, int: 2 }, preco: 11000, cor: '#4a8a5a' }),
    arcoLongo: E({ nome: 'Arco Longo', tipo: 'arma', arma: 'arco', atk: 52, nivel: 30, classes: ['cacador', 'bardo'], duasMaos: true, bonus: { des: 2 }, preco: 12000, cor: '#6a4424' }),
  });
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;
  G.LOJAS.brigida.itens.push('montante', 'escudoTorre', 'cetroArcano', 'grimorio', 'arcoLongo');
  // Presente do mestre ao mudar de classe
  Object.assign(G.ARMA_INICIAL, { cavaleiro: 'montante', guardiao: 'escudoTorre', arcanjo: 'cetroArcano', sabio: 'grimorio', cacador: 'arcoLongo', bardo: 'arcoLongo' });

  // ----- monstros dos testes -----
  const M = (o) => Object.assign({ def: 0, agressivo: true, visao: 10, voa: false, sombra: 1, ori: 0.94, passo: 10, drops: [], xp: 0, xpc: 0 }, o);
  Object.assign(G.MONSTROS, {
    escudeiro: M({ nome: 'Escudeiro da Dama Rubra', nivel: 38, hp: 3500, atk: [45, 60], def: 20, esq: 30, prec: 90, vel: 2.4, atraso: 1300, duelo: true }),
  });

  // ----- perguntas do Sábio -----
  G.QUIZ = [
    ['Qual monstro se disfarça de toco de árvore?', 'Toquinho', 'Cogumelo Saltador', 'Besouro Rolador'],
    ['Quem refina equipamentos em Valdora?', 'Brígida, a Ferreira', 'Seu Bento', 'Instrutora Lia'],
    ['O que acontece quando um refino depois do +4 falha?', 'A peça quebra', 'Ela volta para +0', 'Nada acontece'],
    ['Onde fica a entrada da Caverna de Âmbar?', 'No norte das Colinas de Âmbar', 'No sul da Campina', 'No meio do Bosque'],
    ['Qual destes monstros pega itens do chão?', 'Corvo Ladrão', 'Lobo da Campina', 'Fada Travessa'],
    ['Qual a chance de um chefe deixar cair a carta dele?', '1 em 100', '1 em 1000', '1 em 10'],
    ['Qual magia do Mago pode congelar?', 'Dardos de Gelo', 'Dardos de Raio', 'Chuva de Faíscas'],
    ['Depois de derrotado, em quanto tempo um chefe volta?', '1 hora', '10 minutos', '1 dia'],
    ['Quem dá os Primeiros Socorros aos aprendizes?', 'Instrutora Lia', 'Irmã Clara, a Curandeira', 'Mestre Kael'],
  ];

  // ----- estábulo: o que se pode escolher -----
  G.MONTARIAS = { cavalo: 'Cavalo', cervo: 'Cervo de Chifres Vermelhos', lobo: 'Lobo Cinzento' };
  G.COMPANHEIROS = { falcao: 'Falcão', coruja: 'Coruja', corvo: 'Corvo' };
})();
