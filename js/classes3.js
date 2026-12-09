// v0.7: 2ª classe da Vidente (Sacerdote, Monge) e da Sombra (Lâmina Oculta, Trapaceiro).
(function () {
  'use strict';
  const G = window.G;
  const H = (o) => Object.assign({
    max: 10, tipo: 'passiva', sp: () => 0, recarga: 0, conj: () => 0, alcance: 0, req: null, ganha: false,
  }, o);

  Object.assign(G.HABS, {
    // ------------------------------------------------------------------ Sacerdote
    maestriaMaca: H({
      nome: 'Maestria da Maça', classe: 'sacerdote', sigla: 'MM', cor: '#c9a13a',
      resumo: 'Treino com a maça: mais ataque com ela.',
      desc: (lv) => `+${lv * 4} de ataque com maça.`,
    }),
    santuario: H({
      nome: 'Santuário', classe: 'sacerdote', tipo: 'proprio', sigla: 'Sa', cor: '#f0e08a',
      sp: (lv) => 30 + lv * 3, recarga: 12000,
      resumo: 'Abençoa o chão em volta por 10 segundos: cura você enquanto estiver dentro e machuca os monstros que entrarem.',
      desc: (lv, p) => `Cura ${Math.round(G.valorCura(lv, p) * 0.3)} de HP por segundo e causa ${30 + lv * 6}% de dano sagrado por segundo, numa área de 2,5 casas.`,
      efeito: (c, lv) => c.santuario(lv),
    }),
    aspersao: H({
      nome: 'Aspersão Sagrada', classe: 'sacerdote', tipo: 'area', alcance: 9, sigla: 'AS', cor: '#fff0a0',
      sp: () => 30, conj: () => 1000, recarga: 2000,
      resumo: 'Água benta cai numa área e machuca todos os monstros nela.',
      desc: (lv) => `${100 + lv * 20}% de dano sagrado numa área de 2,5 casas.`,
      efeito: (c, lv, m, pt) => {
        c.efeitoArea(pt.gx, pt.gy, 2.5, 0xfff6c0);
        for (const a of c.monstrosEm(pt.gx, pt.gy, 2.5)) c.danoSagrado(a, 1 + lv * 0.2);
      },
    }),
    escudoFe: H({
      nome: 'Escudo da Fé', classe: 'sacerdote', tipo: 'buff', sigla: 'EF', cor: '#a0c8f0',
      sp: () => 35, recarga: 1000,
      resumo: 'Uma luz protege você e absorve o dano até se apagar.',
      desc: (lv) => `Absorve ${100 + lv * 60} de dano (mais com a Inteligência). Dura até 120 s.`,
      efeito: (c, lv) => c.buff('escudoFe', lv, 120000, { escudo: 100 + lv * 60 + c.der.atrEf.int * 3 }),
    }),
    exorcismo: H({
      nome: 'Exorcismo', classe: 'sacerdote', tipo: 'alvo', alcance: 9, req: { aspersao: 3 }, sigla: 'Ex', cor: '#ffe060',
      sp: () => 35, conj: () => 1500, recarga: 2500,
      resumo: 'Uma luz fortíssima. Contra monstros sombrios (Morcego das Grutas e Mineiro Perdido), o dano dobra.',
      desc: (lv) => `${200 + lv * 30}% de dano mágico (dobra contra monstros sombrios).`,
      efeito: (c, lv, m) => c.raio(m, () => c.danoMagico(m, (2 + lv * 0.3) * (m.d.sombrio ? 2 : 1), { cor: '#fff3a0' })),
    }),
    gracaDivina: H({
      nome: 'Graça Divina', classe: 'sacerdote', max: 5, sigla: 'GD', cor: '#ffffff',
      resumo: 'Quando você cai, uma graça levanta você na hora. Só acontece uma vez a cada 5 minutos.',
      desc: (lv) => `Ao cair, volta com ${10 + lv * 4}% do HP. Uma vez a cada 5 minutos.`,
    }),

    // ---------------------------------------------------------------------- Monge
    esferas: H({
      nome: 'Esferas de Energia', classe: 'monge', tipo: 'proprio', max: 5, sigla: 'EE', cor: '#f0b040',
      sp: () => 8, recarga: 500,
      resumo: 'Junta energia numa esfera que gira em volta de você. Cada esfera dá um pouco de ataque e fortalece a Palma Explosiva.',
      desc: (lv) => `Cria 1 esfera (até ${lv}). Cada esfera dá +3 de ataque.`,
      efeito: (c, lv) => c.ganharEsfera(lv),
    }),
    punhoTriplo: H({
      nome: 'Punho Triplo', classe: 'monge', sigla: 'PT', cor: '#d07a3a',
      resumo: 'Às vezes solta três golpes rápidos de uma vez.',
      desc: (lv) => `${lv * 3}% de chance de golpear 3 vezes (${60 + lv * 5}% cada).`,
    }),
    palmaExplosiva: H({
      nome: 'Palma Explosiva', classe: 'monge', tipo: 'alvo', alcance: 'arma', req: { esferas: 1 }, sigla: 'PE', cor: '#ff8a2a',
      sp: () => 25, recarga: 1500,
      resumo: 'Gasta todas as esferas num golpe só. Quanto mais esferas, maior o estrago. Ignora parte da defesa.',
      desc: (lv) => `Dano de 150% + ${80 + lv * 10}% por esfera, ignorando 30% da defesa. Precisa de pelo menos 1 esfera.`,
      efeito: (c, lv, m) => c.palmaExplosiva(m, lv),
    }),
    passoRelampago: H({
      nome: 'Passo Relâmpago', classe: 'monge', tipo: 'alvo', alcance: 7, sigla: 'PR', cor: '#9ad0ff',
      sp: () => 14, recarga: 2500,
      resumo: 'Aparece num instante do lado do monstro e já acerta um golpe.',
      desc: (lv) => `Salta até 7 casas e causa ${100 + lv * 15}% de dano.`,
      efeito: (c, lv, m) => { c.saltar(m, false); c.danoFisico(m, 1 + lv * 0.15, { acerto: 20 }); },
    }),
    corpoFerro: H({
      nome: 'Corpo de Ferro', classe: 'monge', tipo: 'buff', max: 5, sigla: 'CF', cor: '#8a8a9a',
      sp: () => 30, recarga: 1000,
      resumo: 'Endurece o corpo: muito mais defesa, mas anda mais devagar.',
      desc: (lv) => `+${lv * 6} de defesa e −20% de velocidade por 60 s.`,
      efeito: (c, lv) => c.buff('corpoFerro', lv, 60000),
    }),
    meditacao: H({
      nome: 'Meditação', classe: 'monge', max: 5, sigla: 'Md', cor: '#c0a0e0',
      resumo: 'Sentado, você medita: ganha esferas sozinho e recupera SP mais rápido.',
      desc: (lv) => `Sentado: 1 esfera a cada ${6 - lv} s e +${lv * 20}% de SP recuperado.`,
    }),

    // --------------------------------------------------------------- Lâmina Oculta
    maestriaKatar: H({
      nome: 'Maestria do Katar', classe: 'lamina', sigla: 'MK', cor: '#7a2f3a',
      resumo: 'Treino com o katar, a lâmina de punho: mais ataque e mais críticos com ele.',
      desc: (lv) => `+${lv * 4} de ataque e +${lv * 0.5} de crítico com katar.`.replace('.5', ',5'),
    }),
    emboscada: H({
      nome: 'Emboscada', classe: 'lamina', sigla: 'Em', cor: '#4a3a5a',
      resumo: 'O primeiro golpe saindo do Sumir nas Sombras pega o monstro de surpresa.',
      desc: (lv) => `O golpe que tira você das sombras causa ${200 + lv * 10}% de dano e nunca erra.`,
    }),
    armaEnvenenada: H({
      nome: 'Arma Envenenada', classe: 'lamina', tipo: 'buff', sigla: 'AE', cor: '#6ab03a',
      sp: () => 25, recarga: 1000,
      resumo: 'Passa veneno na lâmina: os ataques podem envenenar.',
      desc: (lv) => `${20 + lv * 5}% de chance de envenenar a cada ataque, por 60 s.`,
      efeito: (c, lv) => c.buff('armaEnvenenada', lv, 60000),
    }),
    passoFantasma: H({
      nome: 'Passo Fantasma', classe: 'lamina', tipo: 'alvo', alcance: 7, sigla: 'PF', cor: '#5a5a8a',
      sp: () => 18, recarga: 3000,
      resumo: 'Some e aparece atrás do monstro com um golpe certeiro.',
      desc: (lv) => `Salta para trás do monstro e causa ${120 + lv * 15}% de dano, com +${lv * 3}% de chance de crítico.`,
      efeito: (c, lv, m) => { c.saltar(m, true); c.danoFisico(m, 1.2 + lv * 0.15, { acerto: 30, crit: lv * 3 }); },
    }),
    nuvemVenenosa: H({
      nome: 'Nuvem Venenosa', classe: 'lamina', tipo: 'area', alcance: 7, req: { armaEnvenenada: 3 }, sigla: 'NV', cor: '#8ad04a',
      sp: () => 30, recarga: 8000,
      resumo: 'Solta uma nuvem de veneno no chão por 8 segundos. Quem ficar dentro é envenenado.',
      desc: (lv) => `Nuvem de 2,5 casas: envenena e causa ${20 + lv * 6}% de dano por segundo.`,
      efeito: (c, lv, m, pt) => c.nuvemVenenosa(pt, lv),
    }),
    rastroOculto: H({
      nome: 'Rastro Oculto', classe: 'lamina', max: 5, sigla: 'RO', cor: '#3a3a4a',
      resumo: 'Você aprende a andar escondido: andar não tira mais você do Sumir nas Sombras.',
      desc: (lv) => `Anda escondido, com ${lv * 10}% a mais de velocidade.`,
    }),

    // ------------------------------------------------------------------ Trapaceiro
    maosLeves: H({
      nome: 'Mãos Leves', classe: 'trapaceiro', sigla: 'ML', cor: '#c9a13a',
      resumo: 'Furtar acerta mais, e às vezes você pega umas moedas junto.',
      desc: (lv) => `+${lv * 3}% de chance no Furtar e ${lv * 5}% de chance de pegar moedas junto.`,
    }),
    roubarMoedas: H({
      nome: 'Roubar Moedas', classe: 'trapaceiro', tipo: 'alvo', alcance: 'arma', sigla: 'RM', cor: '#e8c04a',
      sp: () => 12, recarga: 800,
      resumo: 'Tira moedas do bolso do monstro. Só funciona uma vez em cada monstro.',
      desc: (lv) => `Rouba até ${lv * 4}× o nível do monstro em moedas. Chance de ${40 + lv * 4}%.`,
      efeito: (c, lv, m) => c.roubarMoedas(m, lv),
    }),
    areiaOlhos: H({
      nome: 'Areia nos Olhos', classe: 'trapaceiro', tipo: 'alvo', alcance: 3, sigla: 'AO', cor: '#d8c08a',
      sp: () => 14, recarga: 4000,
      resumo: 'Joga areia na cara do monstro: ele erra quase todos os ataques por um tempo. Chefes não caem nessa.',
      desc: (lv) => `Cega por ${3 + lv * 0.5} s: o monstro erra 75% dos ataques.`.replace('.5', ',5'),
      efeito: (c, lv, m) => c.cegar(m, 3000 + lv * 500),
    }),
    desarmar: H({
      nome: 'Desarmar', classe: 'trapaceiro', tipo: 'alvo', alcance: 'arma', sigla: 'De', cor: '#a0a8b8',
      sp: () => 16, recarga: 2000,
      resumo: 'Arranca a arma (ou as garras) do monstro: ele bate bem mais fraco.',
      desc: (lv) => `O monstro causa ${30 + lv * 3}% menos dano por ${10 + lv} s.`,
      efeito: (c, lv, m) => c.desarmar(m, lv),
    }),
    fugaRapida: H({
      nome: 'Fuga Rápida', classe: 'trapaceiro', tipo: 'proprio', max: 5, sigla: 'FR', cor: '#5a8a5a',
      sp: () => 15, recarga: 8000,
      resumo: 'Some e corre: os monstros perdem você de vista.',
      desc: (lv) => `Fica invisível por 2 s e corre ${40 + lv * 10}% mais rápido por ${2 + lv} s.`,
      efeito: (c, lv) => { c.buff('fugaRapida', lv, 2000 + lv * 1000); c.esconder(2000); },
    }),
    tiroTraicoeiro: H({
      precisaArco: true, nome: 'Tiro Traiçoeiro', classe: 'trapaceiro', tipo: 'alvo', alcance: 'arma', sigla: 'TT', cor: '#7a5a3a',
      sp: () => 15, recarga: 900,
      resumo: 'Uma flecha traiçoeira. Num monstro cego ou desarmado, o dano aumenta muito.',
      desc: (lv) => `Dano de ${120 + lv * 15}%. +60% se o monstro estiver cego ou desarmado.`,
      efeito: (c, lv, m) => c.flecha(m, () => {
        const agora = Date.now(), extra = m.cegoAte > agora || m.desarmadoAte > agora ? 1.6 : 1;
        c.danoFisico(m, (1.2 + lv * 0.15) * extra, { acerto: 15, cor: extra > 1 ? '#ffb070' : '#ffffff' });
      }),
    }),
  });
  for (const id in G.HABS) G.HABS[id].id = id;

  // ----- classes -----
  Object.assign(G.CLASSES, {
    sacerdote: {
      nome: 'Sacerdote', base: 'vidente', hp: 1.3, sp: 2.4, aspd: 1.0, max: 50, sprite: 'heroiSacerdote', mestre: 'mSacerdote',
      foco: 'INT e VIT', resumo: 'Cura forte, luz sagrada e proteção. Difícil de derrubar.',
      habs: ['maestriaMaca', 'santuario', 'aspersao', 'escudoFe', 'exorcismo', 'gracaDivina'],
      teste: { tipo: 'altares', meta: 4, texto: 'Faça a Peregrinação: toque os 4 altares escondidos, um na Campina, um no Bosque, um nas Colinas e um na Caverna de Âmbar.' },
    },
    monge: {
      nome: 'Monge', base: 'vidente', hp: 1.6, sp: 1.6, aspd: 0.85, max: 50, sprite: 'heroiMonge', mestre: 'mMonge',
      foco: 'FOR e AGI', resumo: 'Luta com os punhos: golpes rápidos, esferas de energia e a Palma Explosiva.',
      habs: ['esferas', 'punhoTriplo', 'palmaExplosiva', 'passoRelampago', 'corpoFerro', 'meditacao'],
      teste: { tipo: 'semArma', meta: 10, texto: 'Um Monge confia nas próprias mãos. Derrote 10 monstros sem nenhuma arma equipada.' },
    },
    lamina: {
      nome: 'Lâmina Oculta', base: 'sombra', hp: 1.35, sp: 1.2, aspd: 0.8, max: 50, sprite: 'heroiLamina', mestre: 'mLamina',
      foco: 'AGI e FOR', resumo: 'Ataca das sombras com o katar e com veneno.',
      habs: ['maestriaKatar', 'emboscada', 'armaEnvenenada', 'passoFantasma', 'nuvemVenenosa', 'rastroOculto'],
      teste: { tipo: 'emboscada', meta: 5, texto: 'Derrote 5 monstros que você atacou saindo do Sumir nas Sombras. Esconda-se, toque num monstro e ataque de surpresa.' },
    },
    trapaceiro: {
      nome: 'Trapaceiro', base: 'sombra', hp: 1.25, sp: 1.3, aspd: 0.9, max: 50, sprite: 'heroiTrapaceiro', mestre: 'mTrapaceiro',
      foco: 'DES e AGI', resumo: 'Truques sujos: rouba, cega, desarma e atira com arco.',
      habs: ['maosLeves', 'roubarMoedas', 'areiaOlhos', 'desarmar', 'fugaRapida', 'tiroTraicoeiro'],
      teste: { tipo: 'bolsa', itens: { bolsaBento: 1 }, texto: 'Um Corvo Ladrão das Colinas roubou a bolsa do Seu Bento. Use Furtar nos Corvos Ladrões até achar a bolsa, e traga para mim.' },
    },
  });
  Object.assign(G.SEGUNDAS, { vidente: ['sacerdote', 'monge'], sombra: ['lamina', 'trapaceiro'] });

  // ----- armas novas -----
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 1, nArma: 3, bonus: null, loja: true, duasMaos: false }, o);
  Object.assign(G.EQUIPS, {
    macaSagrada: E({ nome: 'Maça Sagrada', tipo: 'arma', arma: 'maca', atk: 44, matk: 30, nivel: 30, classes: ['sacerdote'], bonus: { int: 2, sp: 40 }, preco: 11000, cor: '#f4e8b0' }),
    manoplas: E({ nome: 'Manoplas', tipo: 'arma', arma: 'manoplas', atk: 50, nivel: 30, classes: ['monge'], bonus: { agi: 2 }, preco: 11000, cor: '#e8b040' }),
    katar: E({ nome: 'Katar', tipo: 'arma', arma: 'katar', atk: 58, nivel: 30, classes: ['lamina'], duasMaos: true, bonus: { crit: 3 }, preco: 12000, cor: '#c8d0da' }),
    arcoTrapaceiro: E({ nome: 'Arco do Trapaceiro', tipo: 'arma', arma: 'arco', atk: 46, nivel: 30, classes: ['trapaceiro'], duasMaos: true, bonus: { agi: 2 }, preco: 11000, cor: '#5a4a3a' }),
  });
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;
  // o Trapaceiro também usa os arcos comuns
  for (const id of ['arcoCurto', 'arcoComposto']) G.EQUIPS[id].classes.push('trapaceiro');
  G.LOJAS.brigida.itens.push('macaSagrada', 'manoplas', 'katar', 'arcoTrapaceiro');
  Object.assign(G.ARMA_INICIAL, { sacerdote: 'macaSagrada', monge: 'manoplas', lamina: 'katar', trapaceiro: 'arcoTrapaceiro' });

  // ----- item do teste do Trapaceiro -----
  G.ITENS.bolsaBento = { nome: 'Bolsa do Seu Bento', desc: 'Uma bolsa de couro com as iniciais "B." bordadas.', preco: 0, missao: true };

  // ----- monstros sombrios (o Exorcismo dobra) -----
  for (const id of ['morcego', 'mineiro']) if (G.MONSTROS[id]) G.MONSTROS[id].sombrio = true;

  // ----- altares da Peregrinação (teste do Sacerdote) -----
  G.ALTARES = { campina: [70, 62], bosque: [60, 140], colinas: [140, 138], caverna1: [86, 62] };
  G.GRACA_RECARGA = 5 * 60 * 1000;
})();
