// Classes, habilidades e testes de mudança de classe.
// Cada habilidade ativa tem efeito(cena, nivel, alvo, ponto); a cena oferece os ajudantes
// (danoFisico, danoMagico, dardos, buff, curar, monstrosEm...). Ver jogo.js.
(function () {
  'use strict';
  const G = window.G;

  // tipo: passiva | alvo (precisa de um monstro) | area (toque no chão) | proprio (em você, na hora)
  //       | buff (efeito com duração em você) | alterna (liga e desliga)
  // alcance: em casas, ou 'arma' (o mesmo alcance do ataque normal)
  // ganha: não se aprende com pontos (vem de missão ou de outra habilidade)
  const H = (o) => Object.assign({
    max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false,
  }, o);
  const pc = (v) => Math.round(v) + '%';

  G.HABS = {
    // ---------------------------------------------------------------- Aprendiz
    basicas: H({
      nome: 'Habilidades Básicas', classe: 'aprendiz', max: 9, sigla: 'HB', cor: '#8a6a44',
      resumo: 'O básico de todo aventureiro. Nv. 3: aprende a Sentar. Nv. 6: poções curam 10% a mais. Nv. 9: pode mudar de classe.',
      desc: (lv) => (lv >= 9 ? 'Sentar, poções +10% e pode mudar de classe.'
        : lv >= 6 ? 'Sentar e poções +10%. No nível 9: pode mudar de classe.'
          : lv >= 3 ? 'Sentar liberado. No nível 6: poções curam 10% a mais.'
            : 'No nível 3: aprende a Sentar.'),
    }),
    sentar: H({
      nome: 'Sentar', classe: 'aprendiz', max: 1, tipo: 'alterna', ganha: true, sigla: 'Se', cor: '#6b8a44',
      resumo: 'Sente-se para recuperar HP e SP duas vezes mais rápido. Andar ou atacar levanta. Vem com Habilidades Básicas nível 3.',
      desc: () => 'Recuperação 2× mais rápida sentado.',
    }),
    primeirosSocorros: H({
      nome: 'Primeiros Socorros', classe: 'aprendiz', max: 1, tipo: 'proprio', ganha: true, sigla: 'PS', cor: '#4fa86a',
      sp: () => 3, recarga: 1000,
      resumo: 'Faz um curativo rápido. Presente da Instrutora Lia ao terminar a missão dela.',
      desc: () => 'Cura 8 de HP.',
      efeito: (c) => c.curar(8),
    }),

    // -------------------------------------------------------------- Espadachim
    maestria: H({
      nome: 'Maestria com Espada', classe: 'espadachim', sigla: 'ME', cor: '#9aa3ad',
      resumo: 'Treino com a espada: mais ataque quando estiver usando uma espada.',
      desc: (lv) => `+${lv * 4} de ataque.`,
    }),
    folego: H({
      nome: 'Fôlego de Ferro', classe: 'espadachim', sigla: 'FF', cor: '#c46a5a',
      resumo: 'O corpo se recupera mais rápido.',
      desc: (lv) => `+${lv * 3} de HP a cada recuperação.`,
    }),
    golpePotente: H({
      nome: 'Golpe Potente', classe: 'espadachim', tipo: 'alvo', alcance: 'arma', sigla: 'GP', cor: '#e07a3a',
      sp: (lv) => (lv <= 5 ? 8 : 15), recarga: 700,
      resumo: 'Um golpe muito forte num monstro, com mais chance de acertar.',
      desc: (lv) => `Dano de ${100 + lv * 30}%, +${lv * 5} de precisão.`,
      efeito: (c, lv, m) => c.danoFisico(m, 1 + lv * 0.3, { acerto: lv * 5, cor: '#ffb347' }),
    }),
    desafio: H({
      nome: 'Grito de Desafio', classe: 'espadachim', tipo: 'alvo', alcance: 9, sigla: 'GD', cor: '#b53a32',
      sp: () => 4, recarga: 1500,
      resumo: 'Provoca um monstro de longe: ele vem até você com a defesa mais baixa.',
      desc: (lv) => `Defesa do monstro −${lv * 5}% por 12 s.`,
      efeito: (c, lv, m) => c.provocar(m, lv),
    }),
    ondaChoque: H({
      nome: 'Onda de Choque', classe: 'espadachim', tipo: 'proprio', req: { golpePotente: 5 }, sigla: 'OC', cor: '#d9a33a',
      sp: () => 15, recarga: 2000,
      resumo: 'Golpeia o chão e acerta todos os monstros em volta, empurrando para longe.',
      desc: (lv) => `Dano de ${100 + lv * 20}% em quem estiver a até 2 casas, e empurra 2 casas.`,
      efeito: (c, lv) => {
        c.efeitoArea(c.h.gx, c.h.gy, 2.2, 0xffd27a);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.2)) {
          c.danoFisico(m, 1 + lv * 0.2, { acerto: 100 });
          c.empurrarMonstro(m, c.h, 2);
        }
      },
    }),
    guardaFirme: H({
      nome: 'Guarda Firme', classe: 'espadachim', tipo: 'buff', sigla: 'GF', cor: '#5a7fb0',
      sp: () => 12, recarga: 1000,
      resumo: 'Firma os pés: recebe menos dano e ninguém te empurra.',
      desc: (lv) => `Dano recebido −${lv * 3}% por 30 s.`,
      efeito: (c, lv) => c.buff('guardaFirme', lv, 30000),
    }),

    // -------------------------------------------------------------------- Mago
    dardosFogo: H({
      nome: 'Dardos de Fogo', classe: 'mago', tipo: 'alvo', alcance: 9, sigla: 'Fo', cor: '#e8552a',
      sp: (lv) => 10 + lv * 2, conj: (lv) => 300 + lv * 200, recarga: 300,
      resumo: 'Lança dardos de fogo, um por nível.',
      desc: (lv) => `${lv} dardo${lv > 1 ? 's' : ''} de fogo. Conjuração de ${((300 + lv * 200) / 1000).toFixed(1).replace('.', ',')} s.`,
      efeito: (c, lv, m) => c.dardos(m, lv, 0xff7a2a, 1),
    }),
    dardosGelo: H({
      nome: 'Dardos de Gelo', classe: 'mago', tipo: 'alvo', alcance: 9, sigla: 'Ge', cor: '#4aa8e0',
      sp: (lv) => 10 + lv * 2, conj: (lv) => 300 + lv * 200, recarga: 300,
      resumo: 'Dardos de gelo que podem congelar o monstro por 3 segundos.',
      desc: (lv) => `${lv} dardo${lv > 1 ? 's' : ''} de gelo. Chance de congelar: ${10 + lv * 3}%.`,
      efeito: (c, lv, m) => c.dardos(m, lv, 0x9fe0ff, 1, { congela: 10 + lv * 3 }),
    }),
    dardosRaio: H({
      nome: 'Dardos de Raio', classe: 'mago', tipo: 'alvo', alcance: 9, sigla: 'Ra', cor: '#d9b62a',
      sp: (lv) => 12 + lv * 2, conj: (lv) => 200 + lv * 80, recarga: 300,
      resumo: 'Dardos de raio: menos fortes que o fogo, mas muito rápidos de conjurar.',
      desc: (lv) => `${lv} dardo${lv > 1 ? 's' : ''} de raio, 80% de dano cada. Conjuração de ${((200 + lv * 80) / 1000).toFixed(1).replace('.', ',')} s.`,
      efeito: (c, lv, m) => c.dardos(m, lv, 0xfff36a, 0.8),
    }),
    menteSerena: H({
      nome: 'Mente Serena', classe: 'mago', sigla: 'MS', cor: '#7a6ad0',
      resumo: 'Recupera SP mais rápido.',
      desc: (lv) => `+${lv * 2} de SP a cada recuperação.`,
    }),
    barreira: H({
      nome: 'Barreira Arcana', classe: 'mago', tipo: 'buff', sigla: 'BA', cor: '#8a7ae0',
      sp: () => 25, conj: () => 1000, recarga: 1000,
      resumo: 'Um escudo mágico que absorve o dano até quebrar.',
      desc: (lv) => `Absorve ${lv * 15} de dano. Dura até 60 s.`,
      efeito: (c, lv) => c.buff('barreira', lv, 60000, { escudo: lv * 15 }),
    }),
    chuvaFaiscas: H({
      nome: 'Chuva de Faíscas', classe: 'mago', tipo: 'area', alcance: 9, req: { dardosFogo: 4 }, sigla: 'CF', cor: '#ff8a3a',
      sp: () => 30, conj: () => 1500, recarga: 2000,
      resumo: 'Faíscas caem sobre uma área por 3 segundos e queimam todos que estiverem nela.',
      desc: (lv) => `${40 + lv * 6}% de dano mágico a cada meio segundo, numa área de 2 casas.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2, 6, 500, 0xff8a3a, (alvo) => c.danoMagico(alvo, 0.4 + lv * 0.06, { cor: '#ffb070', sem: true })),
    }),

    // ------------------------------------------------------------- Patrulheiro
    olhoGaviao: H({
      nome: 'Olho de Gavião', classe: 'patrulheiro', sigla: 'OG', cor: '#6a8a3a',
      resumo: 'Enxerga longe: mais alcance e precisão com o arco.',
      desc: (lv) => `+${Math.floor(lv / 3)} casa${Math.floor(lv / 3) === 1 ? '' : 's'} de alcance e +${lv} de precisão.`,
    }),
    concentracao: H({
      nome: 'Concentração', classe: 'patrulheiro', tipo: 'buff', sigla: 'Co', cor: '#3f9a7a',
      sp: (lv) => 15 + lv * 2, recarga: 1000,
      resumo: 'Foco total: mais agilidade e destreza, e revela monstros disfarçados por perto.',
      desc: (lv) => `+${lv} AGI e +${lv} DES por 60 s.`,
      efeito: (c, lv) => { c.buff('concentracao', lv, 60000); c.revelarPerto(8); },
    }),
    flechaDupla: H({
      precisaArco: true, nome: 'Flecha Dupla', classe: 'patrulheiro', tipo: 'alvo', alcance: 'arma', sigla: 'FD', cor: '#8a9a3a',
      sp: () => 12, recarga: 400,
      resumo: 'Duas flechas num disparo só.',
      desc: (lv) => `2 flechas de ${90 + lv * 10}% de dano cada.`,
      efeito: (c, lv, m) => {
        c.flecha(m, () => c.danoFisico(m, 0.9 + lv * 0.1, { acerto: 10 }));
        c.time.delayedCall(120, () => c.flecha(m, () => c.danoFisico(m, 0.9 + lv * 0.1, { acerto: 10 })));
      },
    }),
    disparoRepelente: H({
      precisaArco: true, nome: 'Disparo Repelente', classe: 'patrulheiro', tipo: 'alvo', alcance: 'arma', sigla: 'DR', cor: '#5a7a9a',
      sp: () => 15, recarga: 1200,
      resumo: 'Uma flecha pesada que joga o monstro para longe.',
      desc: (lv) => `Dano de ${100 + lv * 20}% e empurra 3 casas.`,
      efeito: (c, lv, m) => c.flecha(m, () => { if (c.danoFisico(m, 1 + lv * 0.2, { acerto: 20 })) c.empurrarMonstro(m, c.h, 3); }),
    }),
    chuvaFlechas: H({
      precisaArco: true, nome: 'Chuva de Flechas', classe: 'patrulheiro', tipo: 'area', alcance: 9, req: { flechaDupla: 5 }, sigla: 'CA', cor: '#7a8a5a',
      sp: () => 15, recarga: 1000,
      resumo: 'Flechas caem do céu sobre uma área.',
      desc: (lv) => `${80 + lv * 20}% de dano em todos numa área de 2 casas.`,
      efeito: (c, lv, m, pt) => c.chuva(pt, 2, 1, 0, 0xd8c890, (alvo) => c.danoFisico(alvo, 0.8 + lv * 0.2, { acerto: 100 })),
    }),
    passoLeve: H({
      nome: 'Passo Leve', classe: 'patrulheiro', max: 5, sigla: 'PL', cor: '#4a8a4a',
      resumo: 'Anda mais rápido fora da cidade.',
      desc: (lv) => `+${lv * 4}% de velocidade nos campos.`,
    }),

    // ------------------------------------------------------------------ Vidente
    cura: H({
      nome: 'Cura', classe: 'vidente', tipo: 'proprio', sigla: 'Cu', cor: '#4fc48a',
      sp: (lv) => 10 + lv * 3, recarga: 400,
      resumo: 'Recupera HP. Fica mais forte com o nível de base e a Inteligência.',
      desc: (lv, p) => `Cura ${G.valorCura(lv, p)} de HP.`,
      efeito: (c, lv) => c.curar(G.valorCura(lv, c.p, c.der)),
    }),
    bencao: H({
      nome: 'Bênção', classe: 'vidente', tipo: 'buff', sigla: 'Bê', cor: '#e8c04a',
      sp: (lv) => 24 + lv * 4, recarga: 1000,
      resumo: 'Uma bênção que deixa você mais forte, inteligente e habilidoso.',
      desc: (lv) => `+${lv} FOR, INT e DES por 120 s.`,
      efeito: (c, lv) => c.buff('bencao', lv, 120000),
    }),
    passoDivino: H({
      nome: 'Passo Divino', classe: 'vidente', tipo: 'buff', sigla: 'PD', cor: '#8ad0e8',
      sp: (lv) => 18 + lv * 4, recarga: 1000,
      resumo: 'Pés leves: anda mais rápido e fica mais ágil.',
      desc: (lv) => `+25% de velocidade e +${lv} AGI por 120 s.`,
      efeito: (c, lv) => c.buff('passoDivino', lv, 120000),
    }),
    raioLuz: H({
      nome: 'Raio de Luz', classe: 'vidente', tipo: 'alvo', alcance: 9, sigla: 'RL', cor: '#f0d870',
      sp: () => 15, conj: () => 600, recarga: 400,
      resumo: 'Um raio de luz sagrada que cai sobre o monstro.',
      desc: (lv) => `${100 + lv * 25}% de dano mágico.`,
      efeito: (c, lv, m) => c.raio(m, () => c.danoMagico(m, 1 + lv * 0.25, { cor: '#fff3a0' })),
    }),
    fe: H({
      nome: 'Fé Inabalável', classe: 'vidente', sigla: 'Fé', cor: '#c0a0e0',
      resumo: 'Mais SP máximo.',
      desc: (lv) => `+${lv * 10} de SP máximo.`,
    }),
    purificar: H({
      nome: 'Purificar', classe: 'vidente', tipo: 'proprio', max: 1, sigla: 'Pu', cor: '#a0e0c0',
      sp: () => 10, recarga: 1000,
      resumo: 'Remove lentidão e outros males.',
      desc: () => 'Remove lentidão.',
      efeito: (c) => c.purificar(),
    }),

    // ------------------------------------------------------------------- Sombra
    golpesGemeos: H({
      nome: 'Golpes Gêmeos', classe: 'sombra', sigla: 'GG', cor: '#7a4a6a',
      resumo: 'Com uma adaga em cada mão, às vezes ataca duas vezes.',
      desc: (lv) => `${lv * 5}% de chance de atacar duas vezes.`,
    }),
    esquivaTreinada: H({
      nome: 'Esquiva Treinada', classe: 'sombra', sigla: 'ET', cor: '#5a5a7a',
      resumo: 'Desvia de mais ataques.',
      desc: (lv) => `+${lv * 3} de esquiva.`,
    }),
    laminaEnvenenada: H({
      nome: 'Lâmina Envenenada', classe: 'sombra', tipo: 'alvo', alcance: 'arma', sigla: 'LE', cor: '#6ab03a',
      sp: () => 12, recarga: 600,
      resumo: 'Um corte com veneno. O monstro envenenado perde vida por 8 segundos.',
      desc: (lv) => `Dano de ${100 + lv * 15}%. Chance de envenenar: ${30 + lv * 5}%.`,
      efeito: (c, lv, m) => { if (c.danoFisico(m, 1 + lv * 0.15, { acerto: 10, cor: '#b6f08a' }) && Math.random() * 100 < 30 + lv * 5) c.envenenar(m); },
    }),
    furtar: H({
      nome: 'Furtar', classe: 'sombra', tipo: 'alvo', alcance: 'arma', sigla: 'Fu', cor: '#c9a13a',
      sp: () => 10, recarga: 800,
      resumo: 'Tenta pegar um item do monstro sem precisar derrotá-lo. Só funciona uma vez em cada monstro.',
      desc: (lv) => `Chance base de ${10 + lv * 6}%, maior com Destreza.`,
      efeito: (c, lv, m) => c.furtar(m, lv),
    }),
    sumir: H({
      nome: 'Sumir nas Sombras', classe: 'sombra', tipo: 'alterna', sigla: 'SS', cor: '#3a3a4a',
      sp: () => 10, recarga: 1500,
      resumo: 'Some nas sombras: os monstros perdem você de vista. Andar ou atacar faz você aparecer.',
      desc: (lv) => `Fica escondido por até ${10 + lv * 2} s.`,
      efeito: (c, lv) => c.esconder(10000 + lv * 2000),
    }),
    pedrada: H({
      nome: 'Pedrada', classe: 'sombra', tipo: 'alvo', alcance: 7, max: 1, sigla: 'Pe', cor: '#8a8274',
      sp: () => 2, recarga: 500,
      resumo: 'Atira uma pedra de longe. Ótima para puxar um monstro.',
      desc: () => 'Dano fixo de 30, ignora a defesa.',
      efeito: (c, lv, m) => c.projetil(m, 0xb0a898, () => c.danoFixo(m, 30)),
    }),

    // ----------------------------------------------------------------- Feirante
    carrinho: H({
      nome: 'Carrinho', classe: 'feirante', max: 5, sigla: 'Ca', cor: '#a87a4a',
      resumo: 'Libera o carrinho de feira, que segue você. Precisa dele para o Carrinho de Guerra.',
      desc: (lv) => `Carrinho liberado. +${lv * 10}% de dano no Carrinho de Guerra.`,
    }),
    olhoClinico: H({
      nome: 'Olho Clínico', classe: 'feirante', sigla: 'OC', cor: '#3f8a6a',
      resumo: 'Faro para coisas boas: os monstros deixam cair itens com mais frequência.',
      desc: (lv) => `+${lv * 4}% de chance de drop.`,
    }),
    pechincha: H({
      nome: 'Pechincha', classe: 'feirante', sigla: 'Pc', cor: '#e8c04a',
      resumo: 'Conversa boa: compra mais barato e vende mais caro na loja.',
      desc: (lv) => `Compra ${lv * 2}% mais barato e vende ${lv * 2}% mais caro.`,
    }),
    carrinhoGuerra: H({
      nome: 'Carrinho de Guerra', classe: 'feirante', tipo: 'proprio', req: { carrinho: 1 }, sigla: 'CG', cor: '#c46a3a',
      sp: () => 12, recarga: 1500,
      resumo: 'Gira o carrinho e acerta todos em volta. Quanto mais itens na mochila, mais pesado e mais forte.',
      desc: (lv) => `Dano de ${100 + lv * 10}% (+1% por item na mochila, até +200%), em volta de 2 casas, e empurra.`,
      efeito: (c, lv) => {
        const mult = (1 + lv * 0.1 + Math.min(200, c.totalItens()) / 100) * (1 + c.nivelHab('carrinho') * 0.1);
        c.efeitoArea(c.h.gx, c.h.gy, 2.2, 0xe8b070);
        for (const m of c.monstrosEm(c.h.gx, c.h.gy, 2.2)) { c.danoFisico(m, mult, { acerto: 100 }); c.empurrarMonstro(m, c.h, 2); }
      },
    }),
    gritoFeira: H({
      nome: 'Grito de Feira', classe: 'feirante', tipo: 'buff', max: 5, sigla: 'GF', cor: '#d05a3a',
      sp: () => 8, recarga: 1000,
      resumo: '"Olha a promoção!": o grito anima você para a briga.',
      desc: (lv) => `+${lv} FOR e +${lv * 3} de ataque por 300 s.`,
      efeito: (c, lv) => c.buff('gritoFeira', lv, 300000),
    }),
    avaliar: H({
      nome: 'Avaliar', classe: 'feirante', max: 1, sigla: 'Av', cor: '#6a8ac0',
      resumo: 'Olho de comerciante: ao mirar num monstro, mostra o HP exato e o que ele pode deixar cair.',
      desc: () => 'Mostra HP e drops do alvo.',
    }),
  };
  for (const id in G.HABS) G.HABS[id].id = id;

  // Cura da Vidente: cresce com o nível de base e a INT (com bônus)
  G.valorCura = (lv, p, der) => {
    const int = der ? der.atrEf.int : p.atr.int;
    return Math.floor((p.nivel + int) / 8 + 1) * (4 + lv * 8);
  };

  // testes: o que o mestre pede antes da mudança de classe
  G.CLASSES = {
    aprendiz: {
      nome: 'Aprendiz', hp: 1, sp: 1, aspd: 1, atkArma: 0, max: 10, sprite: 'heroi',
      habs: ['basicas', 'sentar', 'primeirosSocorros'],
    },
    espadachim: {
      nome: 'Espadachim', hp: 1.5, sp: 0.8, aspd: 0.95, atkArma: 10, arma: 'espada', max: 50, sprite: 'heroiEspadachim', mestre: 'mEspadachim',
      foco: 'FOR e VIT', resumo: 'Linha de frente: muito HP, golpes fortes e defesa.',
      habs: ['maestria', 'folego', 'golpePotente', 'desafio', 'ondaChoque', 'guardaFirme'],
      teste: { tipo: 'semPocao', meta: 10, texto: 'Derrote 10 monstros sem usar nenhuma poção. Se usar uma poção ou cair, a contagem recomeça.' },
    },
    mago: {
      nome: 'Mago', hp: 0.8, sp: 2, aspd: 1.15, atkArma: 3, matkArma: 15, arma: 'cajado', max: 50, sprite: 'heroiMago', mestre: 'mMago',
      foco: 'INT e DES', resumo: 'Magia de longe: muito dano, pouco HP.',
      habs: ['dardosFogo', 'dardosGelo', 'dardosRaio', 'menteSerena', 'barreira', 'chuvaFaiscas'],
      teste: { tipo: 'entregar', item: 'esporo', meta: 5, texto: 'Traga 5 Esporos Saltitantes dos Cogumelos Saltadores da Campina, para os meus estudos.' },
    },
    patrulheiro: {
      nome: 'Patrulheiro', hp: 1.05, sp: 1.2, aspd: 1, atkArma: 8, arma: 'arco', distancia: true, max: 50, sprite: 'heroiPatrulheiro', mestre: 'mPatrulheiro',
      foco: 'DES e AGI', resumo: 'Arco: ataca de longe, antes do monstro chegar.',
      habs: ['olhoGaviao', 'concentracao', 'flechaDupla', 'disparoRepelente', 'chuvaFlechas', 'passoLeve'],
      teste: { tipo: 'treino', meta: 5, tempo: 40, texto: 'Acerte os 5 alvos do campo de treino em 40 segundos. Quando estiver pronto, é só me avisar.' },
    },
    vidente: {
      nome: 'Vidente', hp: 1.1, sp: 1.8, aspd: 1.1, atkArma: 6, matkArma: 8, arma: 'maca', max: 50, sprite: 'heroiVidente', mestre: 'mVidente',
      foco: 'INT e VIT', resumo: 'Suporte: cura, bênçãos e luz sagrada.',
      habs: ['cura', 'bencao', 'passoDivino', 'raioLuz', 'fe', 'purificar'],
      teste: { tipo: 'viajantes', meta: 3, texto: 'Três viajantes chegaram feridos e estão espalhados pela cidade. Leve uma Poção Vermelha a cada um deles.' },
    },
    sombra: {
      nome: 'Sombra', hp: 1.2, sp: 1, aspd: 0.85, atkArma: 7, arma: 'adagas', max: 50, sprite: 'heroiSombra', mestre: 'mSombra',
      foco: 'AGI e FOR', resumo: 'Rápida: ataques seguidos, esquiva, veneno e furtos.',
      habs: ['golpesGemeos', 'esquivaTreinada', 'laminaEnvenenada', 'furtar', 'sumir', 'pedrada'],
      teste: { tipo: 'matar', monstro: 'toquinho', meta: 3, texto: 'Os Toquinhos do Bosque Sussurrante se fingem de toco de árvore. Encontre e derrote 3 deles: uma Sombra precisa enxergar o que os outros não veem.' },
    },
    feirante: {
      nome: 'Feirante', hp: 1.35, sp: 0.9, aspd: 1.05, atkArma: 12, arma: 'machado', max: 50, sprite: 'heroiFeirante', mestre: 'mFeirante',
      foco: 'FOR e VIT', resumo: 'Comércio: carrinho, mais drops, preços melhores.',
      habs: ['carrinho', 'olhoClinico', 'pechincha', 'carrinhoGuerra', 'gritoFeira', 'avaliar'],
      teste: { tipo: 'materiais', meta: 10, texto: 'Todo Feirante começa com mercadoria. Traga 10 materiais de monstros, quaisquer que sejam (poções e comida não contam).' },
    },
  };
  G.PRIMEIRAS = ['espadachim', 'mago', 'patrulheiro', 'vidente', 'sombra', 'feirante'];

  G.nivelClasseMax = (p) => G.CLASSES[p.classe].max;
  G.xpClasse = (lv, classe) => (classe && G.CLASSES[classe] && G.CLASSES[classe].base
    ? Math.floor(60 * Math.pow(lv, 1.65) + 60)
    : classe && classe !== 'aprendiz'
    ? Math.floor(40 * Math.pow(lv, 1.6) + 30)
    : Math.floor(15 * Math.pow(lv, 1.5)));

  // Nível efetivo de uma habilidade (as "ganhas" vêm de outras fontes)
  G.nivelHab = (p, id) => {
    if (id === 'sentar') return (p.hab.basicas || 0) >= 3 ? 1 : 0;
    return p.hab[id] || 0;
  };

  // Pode gastar um ponto nesta habilidade? Devolve '' se pode, ou o motivo.
  G.podeAprender = (p, id) => {
    const h = G.HABS[id];
    if (!h || h.ganha) return 'Não se aprende com pontos.';
    if (!G.familia(p.classe).includes(h.classe)) return 'É de outra classe.';
    const lv = p.hab[id] || 0;
    if (lv >= h.max) return 'Nível máximo.';
    if (h.req) for (const r in h.req) if ((p.hab[r] || 0) < h.req[r]) return `Precisa de ${G.HABS[r].nome} nível ${h.req[r]}.`;
    if (p.pontosHab <= 0) return 'Sem pontos de habilidade.';
    return '';
  };

  G.podeMudarClasse = (p) => p.classe === 'aprendiz' && p.nivelClasse >= 10 && (p.hab.basicas || 0) >= 9;
})();
