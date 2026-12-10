// v0.15: conquistas, títulos com bônus pequeno e prêmios por pontos.
// Estado no save: p.conq = { feitas: { id: data }, cont: { abates, mural, tempo, m: { monstro: n } }, premios: { pontos: 1 }, novas: n }
// O título escolhido continua em p.titulo (o nome), como na v0.10.
(function () {
  'use strict';
  const G = window.G;

  G.novoConq = () => ({ feitas: {}, cont: { abates: 0, mural: 0, tempo: 0, m: {} }, premios: {}, novas: 0 });

  const abates = (p) => p.conq.cont.abates;
  const mortos = (p, id) => (p.conq.cont.m[id] || 0);
  const chefe = (id) => (p) => [mortos(p, id) > 0 || p.chefes[id] ? 1 : 0, 1];
  const CHEFES = ['reiGosma', 'rainhaVespa', 'colosso', 'serpe'];
  const moradores = () => Object.keys(G.MISSOES).filter((id) => !G.MISSOES[id].historia);
  const chapeusDiferentes = (p) => new Set(p.equips.concat(p.bau.equips || []).filter((e) => G.EQUIPS[e.id] && G.EQUIPS[e.id].tipo === 'cabeca').map((e) => e.id)).size;
  const RUINAS = ['sentinela', 'harpia', 'golemRunico', 'espectro', 'quimera', 'cavaleiroCaido'];
  const segunda = (p) => !!(G.CLASSES[p.classe] && G.CLASSES[p.classe].base);

  // prog(p) → [atual, meta] · pts: pontos · titulo: [nome, bônus] · secreta: aparece como "???"
  const C = (grupo, nome, desc, prog, pts, titulo, secreta) => ({ grupo, nome, desc, prog, pts, titulo: titulo || null, secreta: !!secreta });
  G.CONQUISTAS = {
    // ----- caça -----
    abate1: C('Caça', 'Primeira Vitória', 'Derrote seu primeiro monstro.', (p) => [abates(p), 1], 10),
    abate100: C('Caça', 'Caçador Iniciante', 'Derrote 100 monstros.', (p) => [abates(p), 100], 10, ['Caçador', { prec: 3 }]),
    abate1000: C('Caça', 'Caçador Experiente', 'Derrote 1.000 monstros.', (p) => [abates(p), 1000], 20, ['Caçador Veterano', { atk: 4 }]),
    abate5000: C('Caça', 'Lenda da Caça', 'Derrote 5.000 monstros.', (p) => [abates(p), 5000], 30, ['Lenda da Caça', { atk: 6, prec: 5 }]),
    gosminha200: C('Caça', 'Fim da Gosmaria', 'Derrote 200 Gosminhas.', (p) => [mortos(p, 'gosminha'), 200], 10, ['Caçador de Gosmas', { hp: 50 }]),
    lebrinha100: C('Caça', 'Orelhudo', 'Derrote 100 Lebrinhas-de-Chifre.', (p) => [mortos(p, 'lebrinha'), 100], 10, ['Pé de Lebre', { vel: 2 }], true),
    lobo100: C('Caça', 'Uivo Silenciado', 'Derrote 100 Lobos da Campina.', (p) => [mortos(p, 'lobo'), 100], 20, ['Caçador de Lobos', { agi: 1, atk: 2 }]),
    corvo50: C('Caça', 'Ninguém Rouba Mais', 'Derrote 50 Corvos Ladrões.', (p) => [mortos(p, 'corvo'), 50], 20, ['Pega-Ladrão', { esq: 4 }]),
    noturnos50: C('Caça', 'Coruja da Noite', 'Derrote 50 monstros noturnos.', (p) => [p.conq.cont.noturnos || 0, 50], 20, ['Coruja da Noite', { esq: 3, prec: 3 }]),
    saqueador30: C('Caça', 'Justiça nas Colinas', 'Derrote 30 Saqueadores.', (p) => [mortos(p, 'saqueador'), 30], 20, ['Guarda das Colinas', { def: 2 }]),
    // ----- chefes -----
    reiGosma: C('Chefes', 'Coroa Caída', 'Derrote o Rei Gosma.', chefe('reiGosma'), 20),
    rainhaVespa: C('Chefes', 'Colmeia em Paz', 'Derrote a Rainha Vespa.', chefe('rainhaVespa'), 20),
    colosso: C('Chefes', 'Âmbar Partido', 'Derrote o Colosso de Âmbar.', chefe('colosso'), 20),
    serpe: C('Chefes', 'Brilho Apagado', 'Derrote a Serpe de Cristal.', chefe('serpe'), 30),
    todosChefes: C('Chefes', 'Matador de Reis', 'Derrote os quatro chefes.', (p) => [CHEFES.filter((id) => mortos(p, id) > 0 || p.chefes[id]).length, 4], 30, ['Matador de Reis', { for: 2, atk: 5 }]),
    reiGosma10: C('Chefes', 'Gosma Real', 'Derrote o Rei Gosma 10 vezes.', (p) => [mortos(p, 'reiGosma'), 10], 20, ['Rei das Gosmas', { vit: 1, hp: 80 }], true),
    // ----- progresso -----
    nivel10: C('Progresso', 'Pé na Estrada', 'Chegue ao nível de base 10.', (p) => [p.nivel, 10], 10),
    nivel30: C('Progresso', 'Aventureiro de Verdade', 'Chegue ao nível de base 30.', (p) => [p.nivel, 30], 10),
    nivel50: C('Progresso', 'Experiência de Sobra', 'Chegue ao nível de base 50.', (p) => [p.nivel, 50], 20, ['Aventureiro Experiente', { hp: 100 }]),
    nivel60: C('Progresso', 'No Topo', 'Chegue ao nível de base 60.', (p) => [p.nivel, 60], 30, ['Mestre Aventureiro', { hp: 150, sp: 30 }]),
    classe2: C('Progresso', 'Segundo Caminho', 'Mude para uma segunda classe.', (p) => [segunda(p) ? 1 : 0, 1], 20),
    classe50: C('Progresso', 'Mestre do Ofício', 'Chegue ao nível de classe 50 numa segunda classe.', (p) => [segunda(p) ? p.nivelClasse : 0, 50], 20, ['Mestre do Ofício', { sp: 40 }]),
    tempo5h: C('Progresso', 'Incansável', 'Jogue por 5 horas.', (p) => [Math.floor(p.conq.cont.tempo / 60), 300], 10, ['Incansável', { sp: 20 }], true),
    // ----- aventura -----
    mapas: C('Aventura', 'Andarilho', 'Visite todos os lugares de Elúria.', (p) => [Object.keys(G.MAPAS).filter((m) => p.visitados[m]).length, Object.keys(G.MAPAS).length], 10, ['Andarilho', { vel: 3 }]),
    caverna: C('Aventura', 'Nas Profundezas', 'Chegue ao andar de baixo da Caverna de Âmbar.', (p) => [p.visitados.caverna2 ? 1 : 0, 1], 10),
    eventos10: C('Aventura', 'Sempre Presente', 'Participe de 10 eventos.', (p) => [p.conq.cont.eventos || 0, 10], 20, ['Sempre Presente', { sor: 1, hp: 50 }]),
    dourada: C('Aventura', 'Ouro Puro', 'Derrote a Gosminha Dourada.', (p) => [mortos(p, 'gosminhaDourada'), 1], 20, null, true),
    teleporte: C('Aventura', 'Num Piscar de Olhos', 'Use o teleporte de uma Guardiã.', (p) => [p.conq.cont.teleporte ? 1 : 0, 1], 10),
    historia: C('Aventura', 'Herói de Elúria', 'Termine a história "O Coração de Elúria".', (p) => [p.miss && p.miss.feitas.h6_festa ? 1 : 0, 1], 30, ['Herói de Elúria', { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 }]),
    mural10: C('Aventura', 'Sempre Prestativo', 'Cumpra 10 pedidos do Mural de Valdora.', (p) => [p.conq.cont.mural, 10], 20, ['Prestativo', { sor: 2 }]),
    moradores: C('Aventura', 'Amigo de Valdora', 'Faça todas as missões dos moradores.', (p) => { const l = moradores(); return [l.filter((id) => p.miss && p.miss.feitas[id]).length, l.length]; }, 20, ['Amigo de Valdora', { vit: 2 }]),
    // ----- ofícios -----
    carta: C('Ofícios', 'Carta na Manga', 'Encaixe uma carta num equipamento.', (p) => [p.equips.some((e) => e.cartas && e.cartas.length) || p.conq.cont.carta ? 1 : 0, 1], 10),
    refino7: C('Ofícios', 'Mão Firme', 'Tenha um equipamento refinado até +7.', (p) => [Math.max(0, ...p.equips.map((e) => e.ref || 0)) >= 7 ? 1 : 0, 1], 20, ['Mão Firme', { des: 2 }]),
    chapeu: C('Ofícios', 'Primeiro Chapéu', 'Encomende um chapéu ao Seu Abílio.', (p) => [p.conq.cont.chapeu ? 1 : 0, 1], 10),
    chapeus10: C('Ofícios', 'Chapeleiro Nato', 'Tenha 10 chapéus diferentes (na mochila ou no baú).', (p) => [chapeusDiferentes(p), 10], 20, ['Chapeleiro Nato', { sor: 1, esq: 2 }]),
    tinta: C('Ofícios', 'Cor Própria', 'Tinja sua roupa com o Seu Abílio.', (p) => [p.tinta || p.conq.cont.tinta ? 1 : 0, 1], 10, null, true),
    fabricar: C('Ofícios', 'Mãos à Obra', 'Forje uma arma ou prepare uma poção.', (p) => [p.conq.cont.fabricar ? 1 : 0, 1], 10),
    // ----- companhia -----
    domar: C('Companhia', 'Novo Amigo', 'Dome um bichinho de estimação.', (p) => [p.pet || (p.ovos && p.ovos.length) ? 1 : 0, 1], 10),
    leal: C('Companhia', 'Amizade Verdadeira', 'Deixe um bichinho com intimidade Leal.', (p) => [p.pet && p.pet.intim >= 900 ? 1 : 0, 1], 20, ['Amigo dos Bichos', { hp: 60, sp: 15 }]),
    ajudante: C('Companhia', 'Reforços', 'Contrate um ajudante com o Capitão Duarte.', (p) => [p.aj ? 1 : 0, 1], 10),
    moedas: C('Companhia', 'Milionário', 'Junte 100.000 moedas.', (p) => [p.dinheiro, 100000], 20, ['Milionário', { sor: 3 }], true),
    // ----- renascimento (v0.18) -----
    renascer: C('Progresso', 'Segunda Vida', 'Renasça na Fonte do Renascimento.', (p) => [p.renasc ? 1 : 0, 1], 20, ['Renascido', { hp: 20, sp: 20 }]),
    trans: C('Progresso', 'Transcendente', 'Torne-se uma classe transcendente.', (p) => [G.ehTrans && G.ehTrans(p.classe) ? 1 : 0, 1], 30, ['Transcendente', { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 }]),
    apice: C('Progresso', 'Ápice', 'Chegue ao nível de classe 70 numa classe transcendente.', (p) => [G.ehTrans && G.ehTrans(p.classe) ? p.nivelClasse : 0, 70], 40, ['Lenda Viva', { for: 2, int: 2 }]),
    ruinas300: C('Caça', 'Céu Limpo', 'Derrote 300 monstros nas Ruínas Celestes.', (p) => [RUINAS.reduce((s, id) => s + mortos(p, id), 0), 300], 20, ['Guardião Celeste', { def: 5 }]),
    tita5: C('Chefes', 'Quebra-Titã', 'Derrote o Titã da Fonte 5 vezes.', (p) => [mortos(p, 'tita'), 5], 30, ['Quebra-Titã', { atk: 5 }]),
    lagrimas3: C('Chefes', 'Lágrima de Ouro', 'Tenha 3 Lágrimas da Fonte ao mesmo tempo.', (p) => [p.inv.lagrimaFonte || 0, 3], 20, null, true),
    segredosRuinas: C('Aventura', 'Segredos das Ruínas', 'Termine as 8 missões das Ruínas Celestes (o Capítulo 7 e as do Explorador Ravi).', (p) => { const l = G.MISSOES_RUINAS || []; return [l.filter((id) => p.miss && p.miss.feitas[id]).length, 8]; }, 30, ['Explorador Celeste', { agi: 2, des: 2 }]),
    queda: C('Companhia', 'Levanta e Sacode a Poeira', 'Caia em combate pela primeira vez.', (p) => [p.conq.cont.queda ? 1 : 0, 1], 10, ['Teimoso', { vit: 1, hp: 30 }], true),
  };
  G.GRUPOS_CONQ = ['Caça', 'Chefes', 'Progresso', 'Aventura', 'Ofícios', 'Companhia'];
  G.TITULOS = {};
  for (const id in G.CONQUISTAS) { const t = G.CONQUISTAS[id].titulo; if (t) G.TITULOS[t[0]] = { bonus: t[1], conq: id }; }
  G.PONTOS_TOTAIS = Object.values(G.CONQUISTAS).reduce((s, c) => s + c.pts, 0);

  // ----- prêmio exclusivo -----
  G.EQUIPS.coroaConquistador = Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 3, enc: 1, nArma: 1, loja: false, duasMaos: false }, {
    id: 'coroaConquistador', nome: 'Coroa do Conquistador', tipo: 'cabeca', visual: 'coroa', bonus: { for: 2, agi: 2, vit: 2, int: 2, des: 2, sor: 2, hp: 100 }, preco: 20000, cor: '#8a4ab0',
  });
  // pontos: prêmio (itens: [id, qtd])
  G.PREMIOS_CONQ = [
    { pts: 50, moedas: 1000, itens: [['pocaoLaranja', 10]] },
    { pts: 100, moedas: 3000, itens: [['pedraRefino', 3], ['penaRetorno', 5]] },
    { pts: 200, moedas: 5000, itens: [['pocaoAzul', 10]] },
    { pts: 300, moedas: 8000, itens: [['pedraRefino', 5]] },
    { pts: 400, moedas: 15000, itens: [['pocaoLaranja', 20], ['pocaoAzul', 10]] },
    { pts: 500, moedas: 25000, itens: [['coroaConquistador', 1]] },
  ];
  G.textoPremioConq = (r) => [r.moedas ? `${r.moedas} moedas` : '', ...r.itens.map(([i, q]) => `${q > 1 ? q + ' ' : ''}${G.nomeItem(i)}`)].filter(Boolean).join(', ');

  G.pontosConq = (p) => Object.keys(p.conq.feitas).reduce((s, id) => s + (G.CONQUISTAS[id] ? G.CONQUISTAS[id].pts : 0), 0);
  G.premiosProntos = (p) => G.PREMIOS_CONQ.filter((r) => G.pontosConq(p) >= r.pts && !p.conq.premios[r.pts]).length;

  // Bônus do título em uso
  const bonusEquip = G.bonusEquip;
  G.bonusEquip = function (p) {
    const t = bonusEquip(p), ti = p.titulo && G.TITULOS[p.titulo];
    if (ti && p.conq && p.conq.feitas[ti.conq]) for (const k in ti.bonus) t[k] = (t[k] || 0) + ti.bonus[k];
    return t;
  };

  // Pedidos do Mural cumpridos
  const entregar = G.Miss.entregar;
  G.Miss.entregar = function (c, id) {
    const d = G.defMissao(c.p, id), conta = d && d.mural && G.missaoPronta(c.p, id);
    entregar.call(this, c, id);
    if (conta) G.Conq.evento(c, 'mural');
  };

  G.Conq = {
    // Contadores (chamados pela cena)
    abate(c, m) {
      const k = c.p.conq.cont;
      k.abates++; k.m[m.id] = (k.m[m.id] || 0) + 1;
      if (m.d && m.d.noturno) k.noturnos = (k.noturnos || 0) + 1;
      G.Conq.checar(c);
    },
    evento(c, tipo) {
      const k = c.p.conq.cont;
      k[tipo] = (k[tipo] || 0) + 1;
      G.Conq.checar(c);
    },
    tick(c, seg) { c.p.conq.cont.tempo += seg; },
    // Confere tudo; avisa das novas
    checar(c, quieto) {
      const p = c.p, novas = [];
      for (const id in G.CONQUISTAS) {
        if (p.conq.feitas[id]) continue;
        const [a, meta] = G.CONQUISTAS[id].prog(p);
        if (a >= meta) { p.conq.feitas[id] = Date.now(); novas.push(id); }
      }
      if (!novas.length) return;
      p.conq.novas = (p.conq.novas || 0) + novas.length;
      if (!quieto) {
        for (const id of novas) {
          const d = G.CONQUISTAS[id];
          G.ui.log(`Conquista: ${d.nome}! (+${d.pts} pontos)${d.titulo ? ` Título liberado: «${d.titulo[0]}».` : ''}`, 'nivel');
        }
        G.ui.avisoConquista(novas.map((id) => G.CONQUISTAS[id].nome));
        if (G.premiosProntos(p)) G.ui.log('Você tem prêmio de conquistas para receber! Abra o Diário, aba Conquistas.', 'item');
      }
      c.salvar(); G.ui.atualizar();
    },
    usarTitulo(c, nome) {
      const p = c.p;
      if (nome && !(G.TITULOS[nome] && p.conq.feitas[G.TITULOS[nome].conq])) return;
      p.titulo = nome || null;
      G.ui.log(nome ? `Agora você usa o título «${nome}».` : 'Você tirou o título.', 'info');
      c.atualizarTitulo(); c.recalcular(); c.salvar(); G.ui.atualizar();
    },
    receber(c, pts) {
      const p = c.p, r = G.PREMIOS_CONQ.find((x) => x.pts === pts);
      if (!r || p.conq.premios[pts] || G.pontosConq(p) < pts) return;
      p.conq.premios[pts] = 1;
      p.dinheiro += r.moedas || 0;
      for (const [i, q] of r.itens) {
        if (G.EQUIPS[i]) for (let k = 0; k < q; k++) G.novaPeca(p, i); else c.ganharItem(i, q);
      }
      G.ui.log(`Prêmio de ${pts} pontos: ${G.textoPremioConq(r)}!`, 'nivel');
      c.efeitoNivel('Prêmio!', '#ffd23f');
      c.salvar(); G.ui.atualizar();
    },
  };
})();
