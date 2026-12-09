// v0.12: bichinhos de estimação. Domar, ovos, fome e intimidade (do jeito clássico: se passar fome demais, foge).
// Estado no save: p.pet = { tipo, nome, fome, intim } ou null · p.ovos = [ { tipo, nome, fome, intim } ]
// A fome só cai com o jogo aberto e o bichinho solto.
(function () {
  'use strict';
  const G = window.G;

  // fome: 100 cheio → 0 · intimidade: 0 a 1000
  G.PET_INTIM = [[0, 'Arisco'], [100, 'Tímido'], [250, 'Normal'], [600, 'Amigo'], [900, 'Leal']];
  G.PET_FOME_SEG = 100 / (50 * 60); // de cheio a vazio em ~50 minutos de jogo
  G.PETS = {
    gosminha: { nome: 'Gosminha', domar: 'biscoitoGosma', comida: 'geleia', bonus: { hp: 40 }, texto: '+40 de HP máximo' },
    lebrinha: { nome: 'Lebrinha', domar: 'cenouraDourada', comida: 'cenoura', bonus: { vel: 3 }, texto: '+3% de velocidade' },
    cogumelo: { nome: 'Cogumelo', domar: 'regadorMagico', comida: 'aguaFresca', bonus: { vit: 2 }, texto: '+2 de VIT' },
    vespinha: { nome: 'Vespinha', domar: 'poteNectar', comida: 'mel', bonus: { prec: 5 }, texto: '+5 de precisão' },
    lobo: { nome: 'Lobo', domar: 'ossoSuculento', comida: 'carneAssada', bonus: { atk: 3, crit: 1 }, texto: '+3 de ataque e +1% de crítico' },
    fada: { nome: 'Fada', domar: 'florCintilante', comida: 'torraoAcucar', bonus: { sp: 20, int: 2 }, texto: '+20 de SP e +2 de INT' },
  };

  Object.assign(G.ITENS, {
    biscoitoGosma: { nome: 'Biscoito de Gosma', desc: 'Use numa Gosminha para tentar domá-la. Quanto mais machucada, maior a chance.', usavel: true, domar: 'gosminha', preco: 150 },
    cenouraDourada: { nome: 'Cenoura Dourada', desc: 'Use numa Lebrinha-de-Chifre para tentar domá-la. Quanto mais machucada, maior a chance.', usavel: true, domar: 'lebrinha', preco: 300 },
    regadorMagico: { nome: 'Regador Mágico', desc: 'Use num Cogumelo Saltador para tentar domá-lo. Quanto mais machucado, maior a chance.', usavel: true, domar: 'cogumelo', preco: 400 },
    poteNectar: { nome: 'Pote de Néctar', desc: 'Use numa Vespinha para tentar domá-la. Quanto mais machucada, maior a chance.', usavel: true, domar: 'vespinha', preco: 900 },
    ossoSuculento: { nome: 'Osso Suculento', desc: 'Use num Lobo da Campina para tentar domá-lo. Quanto mais machucado, maior a chance.', usavel: true, domar: 'lobo', preco: 1300 },
    florCintilante: { nome: 'Flor Cintilante', desc: 'Use numa Fada Travessa para tentar domá-la. Quanto mais machucada, maior a chance.', usavel: true, domar: 'fada', preco: 2000 },
    geleia: { nome: 'Geleia', desc: 'Comida preferida das Gosminhas.', preco: 30 },
    aguaFresca: { nome: 'Água Fresca', desc: 'Comida (e bebida) dos Cogumelos.', preco: 20 },
    carneAssada: { nome: 'Carne Assada', desc: 'Comida preferida dos Lobos.', preco: 60 },
    torraoAcucar: { nome: 'Torrão de Açúcar', desc: 'Comida preferida das Fadas.', preco: 80 },
  });
  G.LOJAS.florinda = { nome: 'Dona Florinda, a Criadora', itens: ['geleia', 'aguaFresca', 'carneAssada', 'torraoAcucar', 'cenoura', 'mel'] };

  // Receitas dos itens de domar
  G.RECEITAS_DOMAR = [
    { id: 'biscoitoGosma', mats: { gosma: 5 }, moedas: 100 },
    { id: 'cenouraDourada', mats: { cenoura: 5, chifre: 5 }, moedas: 200 },
    { id: 'regadorMagico', mats: { esporo: 5 }, moedas: 300 },
    { id: 'poteNectar', mats: { ferrao: 5, mel: 2 }, moedas: 600 },
    { id: 'ossoSuculento', mats: { pelo: 5 }, moedas: 1000 },
    { id: 'florCintilante', mats: { poFada: 4, musgo: 2 }, moedas: 1500 },
  ];

  G.nivelIntim = (v) => { let r = 0; G.PET_INTIM.forEach(([min], i) => { if (v >= min) r = i; }); return r; };
  G.nomeIntim = (v) => G.PET_INTIM[G.nivelIntim(v)][1];
  G.chanceDomar = (m) => Math.round(20 + 50 * (1 - Math.max(0, m.hp) / m.d.hp));
  G.novoPet = (tipo) => ({ tipo, nome: G.PETS[tipo].nome, fome: 70, intim: 250 });

  // Bônus do bichinho solto: Amigo = normal, Leal = dobro
  G.bonusPet = (p) => {
    if (!p.pet) return null;
    const n = G.nivelIntim(p.pet.intim);
    if (n < 3) return null;
    const mult = n === 4 ? 2 : 1, b = {};
    for (const k in G.PETS[p.pet.tipo].bonus) b[k] = G.PETS[p.pet.tipo].bonus[k] * mult;
    return b;
  };
  const bonusEquip = G.bonusEquip;
  G.bonusEquip = function (p) {
    const t = bonusEquip(p), b = G.bonusPet(p);
    if (b) for (const k in b) t[k] = (t[k] || 0) + b[k];
    return t;
  };

  // ---------- ações (usadas pela cena e pela janela) ----------
  G.Pet = {
    // Comer: com fome, a intimidade sobe; cheio demais, cai
    alimentar(c) {
      const p = c.p, pet = p.pet;
      if (!pet) return;
      const def = G.PETS[pet.tipo], com = def.comida;
      if (!(p.inv[com] > 0)) { G.ui.log(`Você não tem ${G.nomeItem(com)}. Compre com a Dona Florinda, na praça de Valdora.`, 'info'); return; }
      p.inv[com]--; if (p.inv[com] <= 0) delete p.inv[com];
      let d;
      if (pet.fome > 90) { d = -50; G.ui.log(`${pet.nome} já estava cheio e comeu à força. Ficou chateado.`, 'perigo'); c.balaoPet('…'); }
      else if (pet.fome >= 75) { d = 5; G.ui.log(`${pet.nome} beliscou um pouco.`, 'info'); c.balaoPet('♪'); }
      else { d = pet.fome < 25 ? 50 : 30; G.ui.log(`${pet.nome} comeu tudo, todo feliz!`, 'item'); c.balaoPet('♥'); }
      pet.fome = Math.min(100, pet.fome + 30);
      G.Pet.mudarIntim(c, d);
      c.salvar(); G.ui.atualizar();
    },
    mudarIntim(c, d) {
      const pet = c.p.pet, antes = G.nivelIntim(pet.intim);
      pet.intim = G.clamp(pet.intim + d, 0, 1000);
      const depois = G.nivelIntim(pet.intim);
      if (depois !== antes) {
        G.ui.log(`${pet.nome} agora é: ${G.PET_INTIM[depois][1]}.${depois >= 3 && antes < 3 ? ' O bônus dele está ativo!' : ''}${depois === 4 ? ' Bônus em dobro!' : ''}`, depois > antes ? 'nivel' : 'perigo');
        c.recalcular();
      }
      if (pet.intim <= 0) G.Pet.fugir(c);
    },
    fugir(c) {
      const pet = c.p.pet;
      G.ui.log(`${pet.nome} passou fome demais e fugiu... Ele não vai voltar.`, 'perigo');
      c.p.pet = null;
      c.atualizarPet(); c.recalcular(); c.salvar(); G.ui.atualizar();
    },
    guardar(c) {
      const p = c.p;
      if (!p.pet) return;
      p.ovos.push(p.pet);
      G.ui.log(`${p.pet.nome} voltou para o ovo.`, 'info');
      p.pet = null;
      c.atualizarPet(); c.recalcular(); c.salvar(); G.ui.atualizar();
    },
    chocar(c, i) {
      const p = c.p, ovo = p.ovos[i];
      if (!ovo) return;
      if (p.pet) p.ovos.push(p.pet);
      p.ovos.splice(i, 1);
      p.pet = ovo;
      G.ui.log(`${ovo.nome} saiu do ovo e está seguindo você!`, 'item');
      c.atualizarPet(); c.recalcular(); c.salvar(); G.ui.atualizar();
    },
    renomear(c, nome) {
      const pet = c.p.pet;
      nome = String(nome || '').replace(/[<>]/g, '').trim().slice(0, 14);
      if (!pet || !nome) return;
      pet.nome = nome;
      c.atualizarPet(true); c.salvar(); G.ui.atualizar();
    },
    // Um segundo de jogo com o bichinho solto
    tick(c, seg) {
      const pet = c.p.pet;
      if (!pet) return;
      const f0 = pet.fome;
      pet.fome = Math.max(0, pet.fome - G.PET_FOME_SEG * seg);
      if (f0 >= 25 && pet.fome < 25) { G.ui.log(`${pet.nome} está com fome. Dê ${G.nomeItem(G.PETS[pet.tipo].comida)} para ele (toque nele).`, 'perigo'); c.balaoPet('!'); }
      if (f0 > 0 && pet.fome === 0) { G.ui.log(`${pet.nome} está faminto! A intimidade dele está caindo. Se chegar a zero, ele foge!`, 'perigo'); c.balaoPet('!'); }
      pet.tIntim = (pet.tIntim || 0) + seg;
      if (pet.tIntim >= 60) {
        pet.tIntim = 0;
        if (pet.fome === 0) {
          const i0 = pet.intim;
          G.Pet.mudarIntim(c, -10);
          if (c.p.pet && ((i0 >= 100 && pet.intim < 100) || (i0 >= 50 && pet.intim < 50))) G.ui.log(`${pet.nome} está quase fugindo de fome! Alimente-o já!`, 'perigo');
          if (c.p.pet) c.balaoPet('!');
        } else if (pet.fome >= 50) G.Pet.mudarIntim(c, 2); // bem cuidado, vai gostando de você
      }
    },
  };

  // ---------- Dona Florinda ----------
  const tchau = { texto: 'Até mais' };
  G.NPCS.florinda = {
    nome: 'Dona Florinda, a Criadora', sprite: 'npcFlorinda',
    falar(c) {
      const p = c.p;
      return {
        texto: 'Ah, um amante de bichinhos! Use um item de domar num monstro machucado: quanto menos vida ele tiver, maior a chance de virar um ovo. Bichinho bem alimentado fica seu amigo e te ajuda. Mas cuidado: com fome demais, ele foge!',
        opcoes: [
          { texto: 'Fazer item de domar', acao: () => G.ui.dialogo('Dona Florinda, a Criadora', `Traga os materiais e eu faço na hora. Você tem ${p.dinheiro} moedas.`, opcoesReceitas(c)) },
          { texto: 'Comprar comida', acao: () => G.ui.abrirLoja('comprar', 'florinda') },
          { texto: 'Meus bichinhos', acao: () => G.ui.abrirPet() },
          tchau,
        ],
      };
    },
  };
  function opcoesReceitas(c) {
    const p = c.p;
    return G.RECEITAS_DOMAR.map((r) => {
      const mats = Object.keys(r.mats).map((k) => `${r.mats[k]} ${G.nomeItem(k)}`).join(' + ');
      return {
        texto: `${G.nomeItem(r.id)} (${mats} + ${r.moedas} moedas)`,
        acao: () => {
          const falta = Object.keys(r.mats).filter((k) => (p.inv[k] || 0) < r.mats[k]);
          if (falta.length || p.dinheiro < r.moedas) { G.ui.log(`Faltam ${falta.length ? falta.map(G.nomeItem).join(', ') : 'moedas'} para o ${G.nomeItem(r.id)}.`, 'perigo'); return; }
          for (const k in r.mats) { p.inv[k] -= r.mats[k]; if (p.inv[k] <= 0) delete p.inv[k]; }
          p.dinheiro -= r.moedas;
          c.ganharItem(r.id, 1);
          G.ui.log(`A Dona Florinda fez: ${G.nomeItem(r.id)}. Use num ${G.MONSTROS[G.ITENS[r.id].domar].nome} machucado.`, 'item');
          c.salvar(); G.ui.atualizar();
        },
      };
    }).concat([{ texto: 'Voltar', acao: () => c.falarCom('florinda') }]);
  }
})();
