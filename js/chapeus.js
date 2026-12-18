// v0.14: chapéus e visual. Seu Abílio, o Chapeleiro: faz chapéus e enfeites de rosto com materiais
// e tinge a roupa do herói. Estado no save: p.tinta (cor da roupa ou null) · p.semChapeu (esconde o chapéu no desenho)
// v0.22.2: também muda o cabelo (penteado e cor) e a barba: p.visual
(function () {
  'use strict';
  const G = window.G;

  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 0, nArma: 1, bonus: null, loja: false, duasMaos: false }, o);
  const NOVOS = {
    // ----- chapéus -----
    orelhasLebre: E({ nome: 'Orelhas de Lebre', tipo: 'cabeca', def: 1, visual: 'orelhas', bonus: { agi: 1 }, preco: 600, cor: '#f4efe2' }),
    chapeuCogumelo: E({ nome: 'Chapéu de Cogumelo', tipo: 'cabeca', def: 1, nivel: 5, visual: 'cogumelo', bonus: { vit: 2 }, preco: 900, cor: '#d94a3a' }),
    toucaGosma: E({ nome: 'Touca de Gosminha', tipo: 'cabeca', def: 1, visual: 'touca', bonus: { hp: 60 }, preco: 500, cor: '#8fd662' }),
    coroaFlores: E({ nome: 'Coroa de Flores', tipo: 'cabeca', def: 0, nivel: 10, visual: 'flores', bonus: { sor: 2 }, preco: 2200, cor: '#ff9ad2' }),
    antenasVespa: E({ nome: 'Antenas de Vespa', tipo: 'cabeca', def: 1, nivel: 8, visual: 'antenas', bonus: { prec: 5 }, preco: 1600, cor: '#f2c230' }),
    capuzLobo: E({ nome: 'Capuz de Lobo', tipo: 'cabeca', def: 1, nivel: 10, visual: 'lobo', bonus: { atk: 3 }, preco: 2400, cor: '#9a9da7' }),
    chapeuAventureiro: E({ nome: 'Chapéu de Aventureiro', tipo: 'cabeca', def: 1, nivel: 15, visual: 'pena', corPena: '#c2453b', bonus: { des: 2 }, preco: 3500, cor: '#7a4d28' }),
    elmoChifres: E({ nome: 'Elmo de Chifres', tipo: 'cabeca', def: 2, nivel: 18, visual: 'chifres', classes: ['espadachim', 'feirante', 'patrulheiro'], bonus: { for: 2 }, preco: 5000, cor: '#aab1ba' }),
    chapeuEstrelado: E({ nome: 'Chapéu Estrelado', tipo: 'cabeca', def: 1, nivel: 12, visual: 'estrelado', classes: ['mago', 'vidente'], bonus: { int: 2, sp: 20 }, preco: 4000, cor: '#2f3f8a' }),
    lacoGrande: E({ nome: 'Laço Grande', tipo: 'cabeca', def: 0, nivel: 12, visual: 'laco', bonus: { esq: 3 }, preco: 2600, cor: '#e04a6a' }),
    cartola: E({ nome: 'Cartola', tipo: 'cabeca', def: 1, nivel: 15, visual: 'cartola', bonus: { sp: 30 }, preco: 4000, cor: '#2c2a33' }),
    chapeuFesta: E({ nome: 'Chapéu de Festa', tipo: 'cabeca', def: 1, nivel: 10, visual: 'festa', bonus: { for: 1, agi: 1, vit: 1, int: 1, des: 1, sor: 1 }, preco: 10000, cor: '#e8c04a' }),
    // ----- enfeites de rosto (espaço novo) -----
    oculosRedondos: E({ nome: 'Óculos Redondos', tipo: 'rosto', visual: 'oculos', bonus: { int: 1 }, preco: 900, cor: '#c9a13a' }),
    oculosEscuros: E({ nome: 'Óculos Escuros', tipo: 'rosto', nivel: 5, visual: 'escuros', bonus: { des: 1 }, preco: 1300, cor: '#2c2a33' }),
    tapaOlho: E({ nome: 'Tapa-olho', tipo: 'rosto', nivel: 10, visual: 'tapa', bonus: { crit: 2 }, preco: 1400, cor: '#2c2a33' }),
    bigodeFalso: E({ nome: 'Bigode Falso', tipo: 'rosto', visual: 'bigode', bonus: { sor: 1 }, preco: 600, cor: '#4a3020' }),
    mascaraBaile: E({ nome: 'Máscara de Baile', tipo: 'rosto', nivel: 12, visual: 'mascara', bonus: { esq: 2 }, preco: 2500, cor: '#7a3aa0' }),
    lencoBandido: E({ nome: 'Lenço de Bandido', tipo: 'rosto', nivel: 8, visual: 'lencoRosto', bonus: { agi: 1 }, preco: 1200, cor: '#b53a32' }),
  };
  for (const id in NOVOS) { NOVOS[id].id = id; G.EQUIPS[id] = NOVOS[id]; }

  // O Chapéu de Festa só cai dos chefes
  for (const ch of ['reiGosma', 'rainhaVespa', 'colosso', 'serpe']) if (G.MONSTROS[ch]) G.MONSTROS[ch].drops.push(['chapeuFesta', 0.05]);

  G.RECEITAS_CHAPEU = [
    { id: 'toucaGosma', mats: { gosma: 20 }, moedas: 300 },
    { id: 'orelhasLebre', mats: { chifre: 10, cenoura: 5 }, moedas: 300 },
    { id: 'chapeuCogumelo', mats: { esporo: 15 }, moedas: 500 },
    { id: 'antenasVespa', mats: { ferrao: 10, mel: 2 }, moedas: 800 },
    { id: 'capuzLobo', mats: { pelo: 15 }, moedas: 1500 },
    { id: 'coroaFlores', mats: { musgo: 5, poFada: 3 }, moedas: 1200 },
    { id: 'lacoGrande', mats: { teia: 8 }, moedas: 1500 },
    { id: 'chapeuEstrelado', mats: { poFada: 8 }, moedas: 2500 },
    { id: 'chapeuAventureiro', mats: { pena: 5, casca: 5 }, moedas: 2000 },
    { id: 'cartola', mats: { teia: 5, pena: 3 }, moedas: 2500 },
    { id: 'elmoChifres', mats: { galhada: 3, placa: 5 }, moedas: 3000 },
  ];
  G.RECEITAS_ROSTO = [
    { id: 'bigodeFalso', mats: { pelo: 3, gosma: 5 }, moedas: 400 },
    { id: 'oculosRedondos', mats: { casca: 5 }, moedas: 600 },
    { id: 'tapaOlho', mats: { pelo: 5 }, moedas: 800 },
    { id: 'oculosEscuros', mats: { casca: 5, pena: 1 }, moedas: 900 },
    { id: 'lencoBandido', mats: { teia: 3 }, moedas: 700 },
    { id: 'mascaraBaile', mats: { pena: 2, poFada: 2 }, moedas: 1500 },
  ];

  // Tintura: cor principal da roupa
  G.PRECO_TINTA = 1000;
  G.PRECO_CABELO = 800; // v0.22.2: penteado, cor do cabelo ou barba
  G.TINTAS = [
    ['#c2453b', 'Vermelho'], ['#e8893a', 'Laranja'], ['#e8c84a', 'Amarelo'], ['#5f9e58', 'Verde'],
    ['#3d6fb0', 'Azul'], ['#7a4ab0', 'Roxo'], ['#e88ab0', 'Rosa'], ['#3c3a44', 'Preto'],
  ];
  G.nomeTinta = (cor) => { const t = G.TINTAS.find((x) => x[0] === cor); return t ? t[1] : 'Original'; };

  // ---------- Seu Abílio ----------
  const NOME = 'Seu Abílio, o Chapeleiro', tchau = { texto: 'Até mais' };
  G.NPCS.abilio = {
    nome: NOME, sprite: 'npcAbilio', origem: (0.94 * 60 + 12) / 72,
    falar(c) {
      return {
        texto: 'Bem-vindo à chapelaria! Um bom chapéu muda o aventureiro inteiro. Traga materiais de monstros que eu costuro na hora. Também faço enfeites para o rosto, tinjo roupas e arrumo o cabelo.',
        opcoes: [
          { texto: 'Fazer chapéu', acao: () => G.ui.dialogo(NOME, `Escolha o chapéu. Você tem ${c.p.dinheiro} moedas.`, receitas(c, G.RECEITAS_CHAPEU)) },
          { texto: 'Fazer enfeite de rosto', acao: () => G.ui.dialogo(NOME, `Enfeites vão no espaço "Rosto" e combinam com qualquer chapéu. Você tem ${c.p.dinheiro} moedas.`, receitas(c, G.RECEITAS_ROSTO)) },
          { texto: 'Tingir roupa', acao: () => tingir(c) },
          { texto: 'Mudar o cabelo ou a barba', acao: () => cabeleireiro(c) },
          tchau,
        ],
      };
    },
  };

  function receitas(c, lista) {
    const p = c.p;
    return lista.map((r) => {
      const d = G.EQUIPS[r.id];
      const mats = Object.keys(r.mats).map((k) => `${r.mats[k]} ${G.nomeItem(k)}`).join(' + ');
      return {
        texto: `${d.nome}: ${G.textoBonus(d.bonus)} (${mats} + ${r.moedas} moedas)`,
        acao: () => {
          const falta = Object.keys(r.mats).filter((k) => (p.inv[k] || 0) < r.mats[k]);
          if (falta.length || p.dinheiro < r.moedas) { G.ui.log(`Faltam ${falta.length ? falta.map(G.nomeItem).join(', ') : 'moedas'} para: ${d.nome}.`, 'perigo'); return; }
          for (const k in r.mats) { p.inv[k] -= r.mats[k]; if (p.inv[k] <= 0) delete p.inv[k]; }
          p.dinheiro -= r.moedas;
          G.novaPeca(p, r.id);
          if (d.tipo === 'cabeca') p.conq.cont.chapeu = (p.conq.cont.chapeu || 0) + 1;
          G.ui.log(`O Seu Abílio fez: ${d.nome}! Está na aba Equipamentos da Mochila.`, 'item');
          c.salvar(); G.ui.atualizar();
        },
      };
    }).concat([{ texto: 'Voltar', acao: () => c.falarCom('abilio') }]);
  }

  // Tingir: escolhe a cor, vê como fica e só paga se confirmar
  function tingir(c) {
    const p = c.p, atual = p.tinta || null;
    const ops = G.TINTAS.filter((t) => t[0] !== atual).map(([cor, nome]) => ({ texto: nome, acao: () => provar(c, cor) }));
    if (atual) ops.push({ texto: 'Voltar à cor original (grátis)', acao: () => { p.tinta = null; c.atualizarVisualHeroi(); c.salvar(); G.ui.log('Sua roupa voltou à cor original.', 'item'); c.falarCom('abilio'); } });
    ops.push({ texto: 'Voltar', acao: () => c.falarCom('abilio') });
    G.ui.dialogo(NOME, `Escolha a cor e eu mostro como fica antes de você pagar. Cada tintura custa ${G.PRECO_TINTA} moedas. Cor de agora: ${G.nomeTinta(atual)}.`, ops);
  }
  let cenaProva = null;
  // Fechar o diálogo tira a prova (de tinta ou de cabelo) e o herói volta a ser como era
  function ganchoProva() {
    if (G.ui.ganchoTinta) return;
    G.ui.ganchoTinta = true;
    const fechar = G.ui.fecharDialogo;
    G.ui.fecharDialogo = function () {
      fechar();
      if (G.provaTinta || G.provaVisual) { G.provaTinta = null; G.provaVisual = null; if (cenaProva) cenaProva.atualizarVisualHeroi(); }
    };
  }
  // A prova não fica no save: G.provaTinta só vale enquanto o diálogo estiver aberto
  function provar(c, cor) {
    const p = c.p;
    ganchoProva();
    cenaProva = c; G.provaTinta = cor; c.atualizarVisualHeroi();
    G.ui.dialogo(NOME, `Olhe só: ${G.nomeTinta(cor)}! Ficou bom? A tintura custa ${G.PRECO_TINTA} moedas (você tem ${p.dinheiro}).`, [
      { texto: `Tingir de ${G.nomeTinta(cor)} (${G.PRECO_TINTA} moedas)`, acao: () => {
        if (p.dinheiro < G.PRECO_TINTA) { G.ui.log(`Faltam moedas: a tintura custa ${G.PRECO_TINTA}.`, 'perigo'); return; }
        p.dinheiro -= G.PRECO_TINTA; p.tinta = cor; p.conq.cont.tinta = 1;
        c.atualizarVisualHeroi(); c.salvar(); G.ui.atualizar();
        G.ui.log(`Sua roupa agora é ${G.nomeTinta(cor).toLowerCase()}!`, 'item');
      } },
      { texto: 'Ver outra cor', acao: () => tingir(c) },
      { texto: 'Deixar como estava', acao: () => c.falarCom('abilio') },
    ]);
  }

  // v0.22.2: cabelo e barba. Mostra como fica antes de pagar, igual à tintura.
  const PARTES = {
    penteado: { lista: 'penteados', nome: 'penteado', fala: 'Qual penteado?' },
    cabelo: { lista: 'cabelos', nome: 'cor do cabelo', fala: 'Qual cor? A barba muda junto.' },
    barba: { lista: 'barbas', nome: 'barba', fala: 'Como fica a barba?' },
  };
  function provaLimpa(c) { if (G.provaVisual) { G.provaVisual = null; c.atualizarVisualHeroi(); } }
  function cabeleireiro(c) {
    provaLimpa(c);
    const v = c.p.visual;
    G.ui.dialogo(NOME, `Sente-se! Cabelo agora: ${G.nomeAparencia('penteados', v.penteado).toLowerCase()}, ${G.nomeAparencia('cabelos', v.cabelo).toLowerCase()}; ${G.nomeAparencia('barbas', v.barba).toLowerCase()}. Cada mudança custa ${G.PRECO_CABELO} moedas.`, [
      { texto: 'Mudar o penteado', acao: () => escolherParte(c, 'penteado') },
      { texto: 'Mudar a cor do cabelo', acao: () => escolherParte(c, 'cabelo') },
      { texto: 'Mudar a barba', acao: () => escolherParte(c, 'barba') },
      { texto: 'Voltar', acao: () => c.falarCom('abilio') },
    ]);
  }
  function escolherParte(c, parte) {
    provaLimpa(c);
    const P = PARTES[parte], atual = c.p.visual[parte];
    const ops = G.APARENCIA[P.lista].filter((x) => x[0] !== atual).map(([id, nome]) => ({ texto: nome, acao: () => provarCabelo(c, parte, id, nome) }));
    ops.push({ texto: 'Voltar', acao: () => cabeleireiro(c) });
    G.ui.dialogo(NOME, `${P.fala} Eu mostro como fica antes de você pagar.`, ops);
  }
  function provarCabelo(c, parte, id, nome) {
    const p = c.p, P = PARTES[parte];
    ganchoProva();
    cenaProva = c; G.provaVisual = { [parte]: id }; c.atualizarVisualHeroi();
    G.ui.dialogo(NOME, `Que tal? ${nome}. Custa ${G.PRECO_CABELO} moedas (você tem ${p.dinheiro}).`, [
      { texto: `Quero assim (${G.PRECO_CABELO} moedas)`, acao: () => {
        if (p.dinheiro < G.PRECO_CABELO) { G.ui.log(`Faltam moedas: mudar o cabelo custa ${G.PRECO_CABELO}.`, 'perigo'); return; }
        p.dinheiro -= G.PRECO_CABELO; p.visual[parte] = id; G.provaVisual = null;
        c.atualizarVisualHeroi(); c.salvar(); G.ui.atualizar();
        G.ui.log(`Novo visual: ${P.nome} ${nome.toLowerCase()}!`, 'item');
        cabeleireiro(c);
      } },
      { texto: 'Ver outro', acao: () => escolherParte(c, parte) },
      { texto: 'Deixar como estava', acao: () => cabeleireiro(c) },
    ]);
  }
})();
