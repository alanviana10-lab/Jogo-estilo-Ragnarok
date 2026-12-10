// Equipamentos, cartas e refino.
// Cada equipamento na mochila é uma peça única: { uid, id, ref (refino), cartas: [] }.
// p.equipado guarda o uid da peça em cada espaço.
(function () {
  'use strict';
  const G = window.G;

  G.SLOTS = [
    { id: 'arma', nome: 'Arma' }, { id: 'escudo', nome: 'Escudo' },
    { id: 'cabeca', nome: 'Chapéu' }, { id: 'rosto', nome: 'Rosto' },
    { id: 'corpo', nome: 'Armadura' },
    { id: 'capa', nome: 'Capa' }, { id: 'pes', nome: 'Calçado' },
    { id: 'acess1', nome: 'Acessório' }, { id: 'acess2', nome: 'Acessório' },
  ];
  // Onde cada tipo de peça pode ir (e onde a carta pode ser encaixada)
  const LUGAR = { arma: ['arma'], escudo: ['escudo'], cabeca: ['cabeca'], rosto: ['rosto'], corpo: ['corpo'], capa: ['capa'], pes: ['pes'], acessorio: ['acess1', 'acess2'] };
  G.NOME_LUGAR = { arma: 'Arma', escudo: 'Escudo', cabeca: 'Chapéu', rosto: 'Rosto', corpo: 'Armadura', capa: 'Capa', pes: 'Calçado', acessorio: 'Acessório' };

  // Bônus possíveis: for agi vit int des sor, hp sp atk matk def prec esq crit, aspd (% mais rápido), vel (%), drop (%)
  const BONUS_NOME = {
    for: 'FOR', agi: 'AGI', vit: 'VIT', int: 'INT', des: 'DES', sor: 'SOR',
    hp: 'HP máximo', sp: 'SP máximo', atk: 'ataque', matk: 'ataque mágico', def: 'defesa',
    prec: 'precisão', esq: 'esquiva', crit: '% de crítico', conj: '% de conjuração mais rápida', aspd: '% de velocidade de ataque', vel: '% de velocidade', drop: '% de chance de drop', prepara: '% de chance no preparo de poções',
  };
  G.textoBonus = (b) => Object.keys(b || {}).map((k) => {
    const v = b[k], pct = ['crit', 'aspd', 'vel', 'drop', 'conj', 'prepara'].includes(k);
    return `+${v}${pct ? '' : ' '}${BONUS_NOME[k]}`;
  }).join(', ');

  const PRIMEIRA = ['espadachim', 'mago', 'patrulheiro', 'vidente', 'sombra', 'feirante'];
  // nArma: nível da arma (1 a 3) define quanto ataque cada refino dá
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 0, nArma: 1, bonus: null, loja: true, duasMaos: false }, o);
  G.EQUIPS = {
    // ----- armas -----
    faca: E({ nome: 'Faca', tipo: 'arma', arma: 'faca', atk: 8, enc: 1, classes: ['aprendiz', 'mago', 'sombra', 'feirante'], preco: 50, cor: '#cfd5dc' }),
    adaga: E({ nome: 'Adaga', tipo: 'arma', arma: 'adagas', atk: 11, enc: 1, classes: ['aprendiz', 'mago', 'sombra', 'feirante'], preco: 400, cor: '#dfe4ea' }),
    punhalMusgo: E({ nome: 'Punhal de Musgo', tipo: 'arma', arma: 'adagas', atk: 26, enc: 1, nArma: 2, nivel: 12, classes: ['sombra'], bonus: { agi: 2 }, loja: false, preco: 4000, cor: '#7ab04a' }),
    espadaCurta: E({ nome: 'Espada Curta', tipo: 'arma', arma: 'espada', atk: 15, enc: 1, classes: ['espadachim', 'feirante'], preco: 500, cor: '#dfe4ea' }),
    espadaLonga: E({ nome: 'Espada Longa', tipo: 'arma', arma: 'espada', atk: 32, nArma: 2, nivel: 12, classes: ['espadachim'], preco: 3000, cor: '#c8d0da' }),
    espadaAmbar: E({ nome: 'Espada de Âmbar', tipo: 'arma', arma: 'espada', atk: 48, enc: 1, nArma: 3, nivel: 18, classes: ['espadachim'], bonus: { for: 2 }, loja: false, preco: 9000, cor: '#f0a030' }),
    cajado: E({ nome: 'Cajado de Carvalho', tipo: 'arma', arma: 'cajado', atk: 5, matk: 15, enc: 1, classes: ['mago', 'vidente'], preco: 450, cor: '#8a6038' }),
    cajadoCristal: E({ nome: 'Cajado de Cristal', tipo: 'arma', arma: 'cajado', atk: 8, matk: 32, nArma: 2, nivel: 12, classes: ['mago', 'vidente'], bonus: { int: 2 }, preco: 3200, cor: '#8fd3ff' }),
    arcoCurto: E({ nome: 'Arco Curto', tipo: 'arma', arma: 'arco', atk: 12, enc: 1, classes: ['patrulheiro'], duasMaos: true, preco: 500, cor: '#a8743e' }),
    arcoComposto: E({ nome: 'Arco Composto', tipo: 'arma', arma: 'arco', atk: 28, nArma: 2, nivel: 12, classes: ['patrulheiro'], duasMaos: true, preco: 3000, cor: '#7a4d28' }),
    arcoGalhada: E({ nome: 'Arco de Galhada', tipo: 'arma', arma: 'arco', atk: 42, enc: 1, nArma: 3, nivel: 16, classes: ['patrulheiro'], duasMaos: true, bonus: { des: 2 }, loja: false, preco: 8000, cor: '#efe3c4' }),
    maca: E({ nome: 'Maça', tipo: 'arma', arma: 'maca', atk: 13, matk: 6, enc: 1, classes: ['vidente', 'espadachim', 'feirante'], preco: 450, cor: '#e8dfc4' }),
    macaPesada: E({ nome: 'Maça Pesada', tipo: 'arma', arma: 'maca', atk: 30, matk: 8, nArma: 2, nivel: 12, classes: ['vidente', 'espadachim', 'feirante'], preco: 2800, cor: '#b8b0a0' }),
    machado: E({ nome: 'Machado', tipo: 'arma', arma: 'machado', atk: 15, enc: 1, classes: ['feirante', 'espadachim'], preco: 550, cor: '#cfd5dc' }),
    machadoGuerra: E({ nome: 'Machado de Guerra', tipo: 'arma', arma: 'machado', atk: 40, nArma: 2, nivel: 14, classes: ['feirante', 'espadachim'], duasMaos: true, preco: 3400, cor: '#9aa3ad' }),
    // ----- armaduras -----
    roupaAlgodao: E({ nome: 'Roupa de Algodão', tipo: 'corpo', def: 2, preco: 80, cor: '#e4d1a2' }),
    jaquetaCouro: E({ nome: 'Jaqueta de Couro', tipo: 'corpo', def: 4, enc: 1, nivel: 6, preco: 900, cor: '#9a6838' }),
    cotaMalha: E({ nome: 'Cota de Malha', tipo: 'corpo', def: 7, nivel: 12, classes: ['espadachim', 'feirante', 'patrulheiro'], preco: 3000, cor: '#aab1ba' }),
    tunicaSabio: E({ nome: 'Túnica do Sábio', tipo: 'corpo', def: 3, enc: 1, nivel: 10, classes: ['mago', 'vidente'], bonus: { int: 2, sp: 40 }, preco: 2600, cor: '#5b4a9e' }),
    couracaPedra: E({ nome: 'Couraça de Pedra', tipo: 'corpo', def: 10, enc: 1, nivel: 16, classes: ['espadachim', 'feirante'], bonus: { vit: 2 }, loja: false, preco: 8000, cor: '#a39a88' }),
    // ----- escudos -----
    escudoMadeira: E({ nome: 'Escudo de Madeira', tipo: 'escudo', def: 2, enc: 1, preco: 300, cor: '#a8754a' }),
    escudoFerro: E({ nome: 'Escudo de Ferro', tipo: 'escudo', def: 5, nivel: 12, classes: ['espadachim', 'feirante', 'vidente'], preco: 2400, cor: '#9aa3ad' }),
    // ----- chapéus (aparecem no herói) -----
    chapeuPalha: E({ nome: 'Chapéu de Palha', tipo: 'cabeca', def: 1, visual: 'palha', preco: 150, cor: '#e8c86a' }),
    bandana: E({ nome: 'Bandana Vermelha', tipo: 'cabeca', def: 1, visual: 'bandana', bonus: { agi: 1 }, preco: 600, cor: '#c2453b' }),
    capacete: E({ nome: 'Capacete', tipo: 'cabeca', def: 3, nivel: 10, visual: 'elmo', classes: ['espadachim', 'feirante'], preco: 1800, cor: '#aab1ba' }),
    chapeuPontudo: E({ nome: 'Chapéu Pontudo', tipo: 'cabeca', def: 1, nivel: 8, visual: 'mago', classes: ['mago'], bonus: { int: 2 }, loja: false, preco: 3000, cor: '#3f6ab0' }),
    tiaraLuz: E({ nome: 'Tiara de Luz', tipo: 'cabeca', def: 1, nivel: 8, visual: 'tiara', classes: ['vidente'], bonus: { int: 1, sor: 1 }, preco: 1500, cor: '#e8c04a' }),
    capuzSombrio: E({ nome: 'Capuz Sombrio', tipo: 'cabeca', def: 2, nivel: 8, visual: 'capuz', classes: ['sombra', 'patrulheiro'], bonus: { agi: 1 }, preco: 1500, cor: '#2c2a33' }),
    // ----- capas e calçados -----
    capaLa: E({ nome: 'Capa de Lã', tipo: 'capa', def: 1, enc: 1, preco: 300, cor: '#8a4a3a' }),
    capaPena: E({ nome: 'Capa de Penas', tipo: 'capa', def: 2, nivel: 14, bonus: { esq: 6 }, loja: false, preco: 5000, cor: '#333344' }),
    sandalias: E({ nome: 'Sandálias', tipo: 'pes', def: 1, enc: 1, preco: 200, cor: '#a8754a' }),
    botas: E({ nome: 'Botas de Couro', tipo: 'pes', def: 3, nivel: 10, preco: 1600, cor: '#6b4a2a' }),
    // ----- acessórios (não se refinam) -----
    brincoFlor: E({ nome: 'Brinco de Flor', tipo: 'acessorio', bonus: { sor: 2 }, preco: 900, cor: '#ff9ad2' }),
    luvaCouro: E({ nome: 'Luvas de Couro', tipo: 'acessorio', nivel: 10, bonus: { des: 2 }, preco: 1500, cor: '#9a6838' }),
    anelAmbar: E({ nome: 'Anel de Âmbar', tipo: 'acessorio', enc: 1, nivel: 14, bonus: { for: 2 }, loja: false, preco: 6000, cor: '#f0a030' }),
  };
  for (const id in G.EQUIPS) G.EQUIPS[id].id = id;

  // Primeira arma de cada classe (dada pelo mestre na mudança de classe)
  G.ARMA_INICIAL = { espadachim: 'espadaCurta', mago: 'cajado', patrulheiro: 'arcoCurto', vidente: 'maca', sombra: 'adaga', feirante: 'machado' };

  // ----- cartas: uma por monstro, muito raras (1 em 1000) -----
  G.CHANCE_CARTA = 0.001;
  const CARTAS = {
    gosminha: ['corpo', { hp: 100 }, '#8fd662'], lebrinha: ['pes', { vel: 10 }, '#c9a07a'], cogumelo: ['acessorio', { vit: 3 }, '#d9b77a'],
    besouro: ['escudo', { def: 3 }, '#3fa58c'], lobo: ['capa', { esq: 10 }, '#9a9da7'], vespinha: ['arma', { aspd: 10 }, '#f2c230'],
    toquinho: ['corpo', { def: 2, vit: 2 }, '#9a6a3a'], fada: ['acessorio', { int: 3, sp: 30 }, '#ff9ad2'], aranha: ['arma', { des: 3, prec: 10 }, '#5d8e3a'],
    cervo: ['cabeca', { hp: 200 }, '#efe3c4'], tatu: ['escudo', { def: 5 }, '#a39a88'], gosmaAmbar: ['arma', { atk: 20 }, '#f0a030'],
    corvo: ['acessorio', { drop: 10 }, '#333344'], golem: ['corpo', { def: 6 }, '#6fd2ff'], saqueador: ['arma', { crit: 5 }, '#b53a32'],
  };
  G.cartaDe = (monstro) => 'carta' + monstro[0].toUpperCase() + monstro.slice(1);
  G.criarCarta = (m, lugar, bonus, cor, chance) => {
    const id = G.cartaDe(m);
    G.ITENS[id] = {
      nome: 'Carta ' + G.MONSTROS[m].nome, carta: true, encaixe: lugar, bonus, cor, preco: chance > G.CHANCE_CARTA ? 5000 : 1000,
      desc: `Encaixa em: ${G.NOME_LUGAR[lugar]}. ${G.textoBonus(bonus)}. Depois de encaixada, não sai mais.`,
    };
    G.MONSTROS[m].drops.push([id, chance || G.CHANCE_CARTA]);
  };
  for (const m in CARTAS) G.criarCarta(m, ...CARTAS[m]);

  // ----- pedra de refino e drops novos -----
  G.ITENS.pedraRefino = { nome: 'Pedra de Refino', desc: 'Minério usado pela Ferreira Brígida para refinar equipamentos.', preco: 250 };
  const DROPS = {
    gosminha: [['roupaAlgodao', 0.01]], lebrinha: [['sandalias', 0.01]], cogumelo: [['chapeuPalha', 0.008]],
    besouro: [['escudoMadeira', 0.01]], lobo: [['capaLa', 0.01], ['adaga', 0.006]], vespinha: [['brincoFlor', 0.005]],
    toquinho: [['cajado', 0.008], ['maca', 0.006]], fada: [['chapeuPontudo', 0.005]], aranha: [['luvaCouro', 0.008], ['punhalMusgo', 0.003]],
    cervo: [['arcoGalhada', 0.004], ['pedraRefino', 0.04]], tatu: [['escudoFerro', 0.006], ['pedraRefino', 0.06]],
    gosmaAmbar: [['anelAmbar', 0.004]], corvo: [['capaPena', 0.006]], golem: [['couracaPedra', 0.004], ['pedraRefino', 0.1]],
    saqueador: [['espadaAmbar', 0.004], ['bandana', 0.01], ['pedraRefino', 0.06]],
  };
  for (const m in DROPS) G.MONSTROS[m].drops.push(...DROPS[m]);

  // Lojas: o que cada vendedor tem
  G.LOJAS = {
    bento: { nome: 'Loja do Seu Bento', itens: G.LOJA },
    brigida: { nome: 'Ferraria da Brígida', itens: Object.keys(G.EQUIPS).filter((id) => G.EQUIPS[id].loja).concat(['pedraRefino']) },
  };

  // ----- consultas -----
  G.nomeItem = (id) => (G.EQUIPS[id] || G.ITENS[id]).nome;
  G.peca = (p, uid) => p.equips.find((e) => e.uid === uid) || null;
  G.equipado = (p, slot) => (p.equipado[slot] ? G.peca(p, p.equipado[slot]) : null);
  G.slotDe = (p, uid) => G.SLOTS.map((s) => s.id).find((s) => p.equipado[s] === uid) || null;
  G.nomePeca = (e) => {
    const d = G.EQUIPS[e.id];
    return (e.ref ? `+${e.ref} ` : '') + d.nome + (e.elem ? ` de ${G.ELEMENTOS[e.elem].nome}` : '') + (e.bem ? ` Bem-feita de ${e.bem}` : '') + (G.encPeca(e) ? ` [${G.encPeca(e)}]` : '');
  };
  G.lugares = (tipo) => LUGAR[tipo];
  G.paraClasse = (d, classe) => !d.classes || G.familia(classe).some((c) => d.classes.includes(c));
  G.nomesClasses = (d) => (d.classes ? d.classes.map((c) => G.CLASSES[c].nome).join(', ') : 'todas as classes');

  // Pode vestir esta peça? '' se pode, ou o motivo.
  G.podeEquipar = (p, e) => {
    const d = G.EQUIPS[e.id];
    if (!G.paraClasse(d, p.classe)) return `Só para: ${G.nomesClasses(d)}.`;
    if (p.nivel < d.nivel) return `Precisa do nível de base ${d.nivel}.`;
    if (d.tipo === 'escudo') { const a = G.equipado(p, 'arma'); if (a && G.EQUIPS[a.id].duasMaos) return 'Sua arma usa as duas mãos.'; }
    return '';
  };

  // Refino: até o +4 é seguro; depois pode falhar, e a peça quebra.
  G.REFINO_MAX = 10;
  G.chanceRefino = (ref, extra) => { const c = [100, 100, 100, 100, 60, 45, 35, 25, 15, 10][ref] || 0; return c < 100 ? Math.min(95, c + (extra || 0)) : c; };
  G.custoRefino = (ref) => (ref + 1) * 100;
  G.podeRefinar = (e) => G.EQUIPS[e.id].tipo !== 'acessorio' && e.ref < G.REFINO_MAX;
  G.refinoAtk = (d) => [2, 3, 5][d.nArma - 1];

  // Soma dos bônus de tudo que está vestido (peça, refino e cartas)
  G.bonusEquip = (p) => {
    const t = { atk: 0, matk: 0, def: 0 }, add = (b) => { for (const k in b || {}) t[k] = (t[k] || 0) + b[k]; };
    let arma = null;
    for (const s of G.SLOTS) {
      const e = G.equipado(p, s.id);
      if (!e) continue;
      const d = G.EQUIPS[e.id];
      t.atk += d.atk; t.matk += d.matk; t.def += d.def;
      if (d.tipo === 'escudo') t.escudo = Object.assign({ defTotal: d.def + e.ref }, d);
      if (d.tipo === 'arma') {
        arma = d; t.atk += e.ref * G.refinoAtk(d); if (d.matk) t.matk += e.ref * G.refinoAtk(d);
        if (e.bem) { t.atk += Math.round(d.atk * 0.15); t.matk += Math.round(d.matk * 0.15); } // forjada "Bem-feita"
        if (e.elem) { t.elem = e.elem; if (e.elem === 'raio') t.aspd = (t.aspd || 0) + 5; }
      }
      else t.def += e.ref;
      add(d.bonus);
      for (const c of e.cartas) add(G.ITENS[c].bonus);
    }
    t.arma = arma;
    return t;
  };

  G.novaPeca = (p, id) => {
    p.uidSeq = (p.uidSeq || 0) + 1;
    const e = { uid: p.uidSeq, id, ref: 0, cartas: [] };
    p.equips.push(e);
    return e;
  };
})();
