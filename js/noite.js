// v0.16: dia e noite pelo relógio do celular, monstros noturnos e eventos de 30 em 30 minutos.
// Nada disso vai para o save: a hora vem do relógio e o evento é da sessão.
(function () {
  'use strict';
  const G = window.G;

  // ---------- relógio ----------
  // G.horaTeste (número de horas, ex.: 20.5) permite testar sem esperar
  G.agora = () => {
    if (G.horaTeste == null) return new Date();
    const d = new Date(); d.setHours(Math.floor(G.horaTeste), Math.round((G.horaTeste % 1) * 60), 0, 0); return d;
  };
  G.FASES = {
    amanhecer: { nome: 'Amanhecer', icone: '☀' },
    dia: { nome: 'Dia', icone: '☀' },
    entardecer: { nome: 'Entardecer', icone: '☀' },
    noite: { nome: 'Noite', icone: '☾' },
  };
  // 6h–7h amanhecer · 7h–17h dia · 17h–18h entardecer · 18h–6h noite
  G.faseDia = (d) => {
    d = d || G.agora();
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 6 && h < 7) return 'amanhecer';
    if (h >= 7 && h < 17) return 'dia';
    if (h >= 17 && h < 18) return 'entardecer';
    return 'noite';
  };
  G.ehNoite = () => G.faseDia() === 'noite';

  // ---------- materiais e monstros noturnos ----------
  Object.assign(G.ITENS, {
    luzVagalume: { nome: 'Luz de Vaga-lume', desc: 'Uma luzinha verde que não apaga nunca.', preco: 60 },
    penaCoruja: { nome: 'Pena de Coruja', desc: 'Macia e silenciosa. Só cai à noite.', preco: 140 },
    peloPrateado: { nome: 'Pelo Prateado', desc: 'Brilha como a lua. Vem do Lobo da Lua.', preco: 120 },
    palhaEncantada: { nome: 'Palha Encantada', desc: 'Palha que se mexe sozinha. Arrepiante.', preco: 260 },
    poEstrela: { nome: 'Pó de Estrela', desc: 'Restos de uma estrela cadente. Muito raro: o Seu Abílio sabe usar.', preco: 1500 },
  });
  const M = (o) => Object.assign({ def: 0, agressivo: false, visao: 0, voa: false, sombra: 0.9, ori: 0.9, passo: 9, noturno: true }, o);
  Object.assign(G.MONSTROS, {
    vagalume: M({ nome: 'Vaga-lume Gigante', nivel: 4, hp: 70, atk: [6, 9], def: 1, esq: 12, prec: 16, xp: 36, xpc: 26, vel: 1.6, atraso: 1500,
      drops: [['luzVagalume', 0.5], ['pocao', 0.15]], voa: true, sombra: 0.6, passo: 10 }),
    loboLua: M({ nome: 'Lobo da Lua', nivel: 9, hp: 180, atk: [16, 22], def: 5, esq: 20, prec: 34, xp: 105, xpc: 72, vel: 2.6, atraso: 1250,
      drops: [['peloPrateado', 0.45], ['pelo', 0.3], ['pocaoLaranja', 0.06]], agressivo: true, visao: 6, chamaAjuda: true, sombra: 1.4, ori: 0.93, passo: 13 }),
    corujaSombria: M({ nome: 'Coruja Sombria', nivel: 13, hp: 280, atk: [24, 32], def: 6, esq: 36, prec: 50, xp: 220, xpc: 150, vel: 2.6, atraso: 1300,
      drops: [['penaCoruja', 0.45], ['pocaoAzul', 0.06]], agressivo: true, visao: 6, voa: true, sombra: 0.7, passo: 12 }),
    espantalho: M({ nome: 'Espantalho Assombrado', nivel: 19, hp: 720, atk: [42, 56], def: 16, esq: 8, prec: 62, xp: 470, xpc: 320, vel: 0.9, atraso: 1900,
      drops: [['palhaEncantada', 0.4], ['pocaoLaranja', 0.2]], agressivo: true, visao: 5, lentidao: true, sombra: 1.1, ori: 0.95, passo: 6 }),
    // evento: foge rápido, dá muitas moedas (não é noturno)
    gosminhaDourada: M({ nome: 'Gosminha Dourada', nivel: 10, hp: 600, atk: [1, 2], def: 10, esq: 40, prec: 10, xp: 300, xpc: 200, vel: 3.2, atraso: 3000,
      drops: [['moeda', 1], ['pedraRefino', 0.5]], foge: true, noturno: false, ori: 0.88, passo: 12 }),
  });
  G.criarCarta('vagalume', 'acessorio', { sor: 2, prec: 5 }, '#c8f060');
  G.criarCarta('loboLua', 'arma', { atk: 8, crit: 2 }, '#c8d0e8');
  G.criarCarta('corujaSombria', 'cabeca', { int: 2, esq: 5 }, '#6a5a8a');
  G.criarCarta('espantalho', 'corpo', { vit: 3, def: 2 }, '#d8b860');

  // onde aparecem (só à noite)
  G.NOTURNOS = {
    campina: [{ id: 'vagalume', qtd: 16, faixa: [0.08, 0.6] }, { id: 'loboLua', qtd: 10, faixa: [0.55, 1], grupo: 2 }],
    bosque: [{ id: 'corujaSombria', qtd: 14, faixa: [0.3, 1] }],
    colinas: [{ id: 'espantalho', qtd: 12, faixa: [0.3, 1] }],
  };
  for (const k in G.NOTURNOS) for (const e of G.NOTURNOS[k]) e.noturno = true;

  // ---------- chapéus noturnos (Seu Abílio) ----------
  const E = (o) => Object.assign({ classes: null, nivel: 1, atk: 0, matk: 0, def: 0, enc: 0, nArma: 1, bonus: null, loja: false, duasMaos: false }, o);
  const NOVOS = {
    capuzCoruja: E({ nome: 'Capuz da Coruja', tipo: 'cabeca', def: 2, nivel: 14, visual: 'coruja', bonus: { int: 1, esq: 4 }, preco: 4500, cor: '#6a5a8a' }),
    chapeuEspantalho: E({ nome: 'Chapéu do Espantalho', tipo: 'cabeca', def: 2, nivel: 18, visual: 'espantalho', bonus: { vit: 2, hp: 80 }, preco: 5000, cor: '#c8a050' }),
    tiaraEstelar: E({ nome: 'Tiara Estelar', tipo: 'cabeca', def: 1, nivel: 10, visual: 'estelar', bonus: { int: 1, sor: 2, sp: 20 }, preco: 9000, cor: '#ffe48a' }),
  };
  for (const id in NOVOS) { NOVOS[id].id = id; G.EQUIPS[id] = NOVOS[id]; }
  G.RECEITAS_CHAPEU.push(
    { id: 'capuzCoruja', mats: { penaCoruja: 8, luzVagalume: 5 }, moedas: 2500 },
    { id: 'chapeuEspantalho', mats: { palhaEncantada: 8, peloPrateado: 5 }, moedas: 2500 },
    { id: 'tiaraEstelar', mats: { poEstrela: 6 }, moedas: 3000 },
  );

  // ---------- Mercador Viajante ----------
  G.LOJAS.mercador = { nome: 'Mercador Viajante', itens: ['pedraRefino', 'poFada', 'galhada', 'pena', 'nucleo', 'poEstrela', 'pocaoAzul', 'mel'] };
  G.NPCS.mercador = {
    nome: 'Mercador Viajante', sprite: 'npcMercador',
    visivel: () => !!(G.evento && G.evento.tipo === 'mercador'),
    falar(c) {
      G.Eventos.participar(c);
      return {
        texto: 'Psiu! Venho de longe, e só fico um pouquinho. Tenho coisas que você não acha nas lojas de Valdora... até Pó de Estrela!',
        opcoes: [{ texto: 'Ver mercadorias', acao: () => G.ui.abrirLoja('comprar', 'mercador') }, { texto: 'Até mais' }],
      };
    },
  };

  // ---------- eventos ----------
  const MIN = 60000;
  G.EVENTOS = {
    invasao: { nome: 'Invasão de Gosminhas', dur: 5 * MIN, mapas: ['campina'], quando: 'sempre', meta: 30,
      texto: (e) => `Uma horda de Gosminhas invadiu a ${G.MAPAS[e.mapa].nome}, perto de Valdora! Derrote 30 em 5 minutos.` },
    dourada: { nome: 'Gosminha Dourada', dur: 10 * MIN, mapas: ['campina', 'bosque', 'colinas'], quando: 'sempre',
      texto: (e) => `Uma Gosminha Dourada foi vista: ${G.MAPAS[e.mapa].nome}! Ela foge rápido e some em 10 minutos.` },
    mercador: { nome: 'Mercador Viajante', dur: 10 * MIN, mapas: ['valdora'], quando: 'dia',
      texto: () => 'Um Mercador Viajante chegou à praça de Valdora! Ele vai embora em 10 minutos.' },
    estrelas: { nome: 'Chuva de Estrelas', dur: 6 * MIN, mapas: ['campina', 'colinas'], quando: 'noite',
      texto: (e) => `Estrelas cadentes estão caindo: ${G.MAPAS[e.mapa].nome}! Junte o Pó de Estrela antes que suma.` },
    hora: { nome: 'Hora Dourada', dur: 10 * MIN, mapas: [null], quando: 'sempre',
      texto: () => 'Hora Dourada! Todos ganham +50% de XP por 10 minutos.' },
  };
  G.evento = null;
  const slotAgora = () => Math.floor(G.agora().getTime() / (30 * MIN));

  G.Eventos = {
    ultimoSlot: null, // meia hora do relógio em que o último evento foi decidido
    multXp() { return G.evento && G.evento.tipo === 'hora' && Date.now() < G.evento.fim ? 1.5 : 1; },
    // De 30 em 30 minutos pelo relógio (às :00 e às :30)
    tick(c) {
      const s = slotAgora();
      if (G.Eventos.ultimoSlot == null) G.Eventos.ultimoSlot = s;
      if (G.evento && Date.now() >= G.evento.fim) G.Eventos.terminar(c, false);
      if (s !== G.Eventos.ultimoSlot) { G.Eventos.ultimoSlot = s; if (!G.evento) G.Eventos.iniciar(c); }
      if (G.evento && G.evento.tipo === 'estrelas' && c.m.id === G.evento.mapa) G.Eventos.chuva(c);
      if (G.evento && G.evento.tipo === 'invasao' && c.m.id === G.evento.mapa) {
        const vivos = c.monstros.filter((m) => m.vivo && m.evento).length;
        const faltam = G.evento.meta - G.evento.conta;
        if (vivos < Math.min(faltam, 12)) G.Eventos.spawnInvasao(c, Math.min(faltam, 12) - vivos);
      }
      G.ui.atualizarEvento();
    },
    iniciar(c, tipo) {
      const noite = G.ehNoite();
      const tipos = Object.keys(G.EVENTOS).filter((k) => { const q = G.EVENTOS[k].quando; return q === 'sempre' || (q === 'noite') === noite; });
      tipo = tipo || tipos[Math.floor(Math.random() * tipos.length)];
      const d = G.EVENTOS[tipo];
      G.evento = { tipo, mapa: d.mapas[Math.floor(Math.random() * d.mapas.length)], fim: Date.now() + d.dur, conta: 0, meta: d.meta || 0, participou: false };
      G.ui.log(d.texto(G.evento), 'nivel');
      G.ui.aviso('Evento!', d.nome);
      G.Eventos.entrar(c);
      if (tipo === 'mercador') c.atualizarMarcadoresNpc();
      G.ui.atualizarEvento();
    },
    // Chamado quando a cena começa (ou o evento começa): põe o que for deste mapa
    entrar(c) {
      const e = G.evento;
      if (!e || e.mapa !== c.m.id) return;
      if (e.tipo === 'dourada' && !e.morta) {
        const pt = G.pontoNaFaixa([0.15, 0.85], c.h, 12);
        const m = pt && c.gerarMonstro('gosminhaDourada', { id: 'gosminhaDourada', faixa: [0.15, 0.85] }, false, pt, true);
        if (m) { m.evento = true; e.monstro = m; }
      }
    },
    spawnInvasao(c, n) {
      const pts = [];
      for (let i = 0; i < 40 && pts.length < n; i++) {
        const v = G.livreProximo(Math.round(c.h.gx + (Math.random() - 0.5) * 16), Math.round(c.h.gy + (Math.random() - 0.5) * 16), 3);
        if (v && Math.hypot(v.x - c.h.gx, v.y - c.h.gy) > 4) pts.push(v);
      }
      for (const v of pts) { const m = c.gerarMonstro('gosminha', { id: 'gosminha', faixa: [0, 0.5] }, false, v, true); if (m) { m.evento = true; m.alvo = c.h; } }
    },
    chuva(c) {
      const e = G.evento;
      e.tChuva = (e.tChuva || 0) + 1;
      if (e.tChuva < 6) return;
      e.tChuva = 0;
      for (let k = 0; k < 2; k++) {
        const v = G.livreProximo(Math.round(c.h.gx + (Math.random() - 0.5) * 12), Math.round(c.h.gy + (Math.random() - 0.5) * 12), 3);
        if (v) c.estrelaCadente(v.x, v.y);
      }
    },
    matou(c, m) {
      const e = G.evento;
      if (!e || !m.evento) return;
      if (e.tipo === 'invasao') {
        e.conta++;
        G.Eventos.participar(c);
        if (e.conta >= e.meta) {
          c.p.dinheiro += 3000; c.ganharItem('pocaoLaranja', 10);
          G.ui.log('Invasão contida! Os moradores agradecem: 3000 moedas e 10 Poções Laranja.', 'nivel');
          c.efeitoNivel('Invasão contida!', '#ffd23f');
          G.Eventos.terminar(c, true);
        }
      }
      if (e.tipo === 'dourada') {
        e.morta = true;
        c.p.dinheiro += 5000;
        G.ui.log('Você derrotou a Gosminha Dourada! +5000 moedas.', 'nivel');
        c.efeitoNivel('Ouro!', '#ffd23f');
        G.Eventos.participar(c);
        G.Eventos.terminar(c, true);
      }
      c.salvar(); G.ui.atualizar();
    },
    participar(c) {
      if (!G.evento || G.evento.participou) return;
      G.evento.participou = true;
      G.Conq.evento(c, 'eventos');
    },
    terminar(c, venceu) {
      const e = G.evento;
      if (!e) return;
      G.evento = null;
      const d = G.EVENTOS[e.tipo];
      if (!venceu) {
        if (e.tipo === 'invasao') G.ui.log(`A Invasão de Gosminhas acabou: ${e.conta} de ${e.meta} derrotadas. Fica para a próxima!`, 'info');
        else if (e.tipo === 'dourada') G.ui.log('A Gosminha Dourada sumiu...', 'info');
        else G.ui.log(`${d.nome} terminou.`, 'info');
      }
      // some com o que sobrou
      for (const m of c.monstros.slice()) if (m.vivo && m.evento) c.sumirMonstro(m);
      if (e.tipo === 'mercador') c.atualizarMarcadoresNpc();
      G.ui.atualizarEvento();
    },
    marcas(c) {
      const e = G.evento;
      if (!e || e.mapa !== c.m.id) return [];
      if (e.tipo === 'dourada' && e.monstro && e.monstro.vivo) return [[e.monstro.gx, e.monstro.gy]];
      if (e.tipo === 'mercador') { const n = c.npcs.find((x) => x.id === 'mercador'); return n ? [[n.gx, n.gy]] : []; }
      return [];
    },
  };

  // ---------- noite na cena ----------
  G.Noite = {
    // Chamado a cada segundo e quando a cena começa
    atualizar(c, inicio) {
      const f = G.faseDia(), escuro = !!c.m.def.escuro;
      G.ui.fase(escuro ? null : f);
      if (!inicio && f === c.fase) return;
      const eraNoite = c.fase === 'noite';
      c.fase = f;
      if (inicio) { if (f === 'noite') G.Noite.popular(c); G.Noite.luzes(c); return; }
      if (f === 'noite' && !eraNoite) {
        if (!escuro) G.ui.log('A noite caiu sobre Elúria. Cuidado: monstros noturnos saem para caçar.', 'perigo');
        G.Noite.popular(c); G.Noite.luzes(c);
      } else if (f !== 'noite' && eraNoite) {
        if (!escuro) G.ui.log('O sol nasceu. Os monstros noturnos fugiram.', 'info');
        for (const m of c.monstros.slice()) if (m.vivo && m.d.noturno) c.sumirMonstro(m);
        G.Noite.luzes(c);
      }
    },
    popular(c) {
      for (const ent of G.NOTURNOS[c.m.id] || []) {
        let n = c.monstros.filter((m) => m.vivo && m.id === ent.id).length;
        while (n < ent.qtd) {
          const pt = G.pontoNaFaixa(ent.faixa, c.h, 10);
          if (!pt) break;
          c.gerarMonstro(ent.id, ent, true, pt); n++;
          if (ent.grupo > 1 && n < ent.qtd) { const v = G.livreProximo(pt.x + 1, pt.y + 1, 3); if (v) { c.gerarMonstro(ent.id, ent, true, v); n++; } }
        }
      }
    },
    // Lampiões acesos em Valdora à noite
    luzes(c) {
      for (const l of c.luzes || []) l.destroy();
      c.luzes = [];
      if (c.fase !== 'noite' || c.m.def.escuro) return;
      for (const o of c.m.objs) {
        if (o.tipo !== 'lanterna') continue;
        const p = G.iso(o.x, o.y);
        const l = c.add.image(p.x, p.y - 22, 'brilhoQuente').setScale(0.9 * G.TX).setDepth(p.y + 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.75);
        c.tweens.add({ targets: l, alpha: 0.55, duration: 900 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        c.luzes.push(l);
      }
    },
  };
})();
