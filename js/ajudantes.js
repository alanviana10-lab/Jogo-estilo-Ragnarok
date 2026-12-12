// v0.13: ajudantes (mercenários) do Capitão Duarte. Espadachim, Arqueira e Curandeira, por 30 minutos de jogo.
// Estado no save: p.aj = { tipo, nivel, hp, resta (segundos) } ou null. O tempo só corre com o jogo aberto.
(function () {
  'use strict';
  const G = window.G;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.gx - b.gx, a.gy - b.gy);

  G.AJ_DURACAO = 30 * 60;
  G.AJ_NIVEIS = [
    { nivel: 10, minimo: 5, preco: 1000 },
    { nivel: 25, minimo: 20, preco: 5000 },
    { nivel: 40, minimo: 35, preco: 15000 },
  ];
  G.AJUDANTES = {
    espadachim: {
      nome: 'Bruto', papel: 'Espadachim', sprite: 'npcAjEspadachim', alcance: 1.5, atraso: 1300,
      hp: (L) => 150 + L * 30, atk: (L) => 10 + L * 2.2, def: (L) => Math.round(L * 0.8), esq: (L) => L,
      habs: (L) => ['Provocar: os monstros perto passam a atacar ele'].concat(L >= 25 ? ['Golpe Giratório: dano em volta'] : []),
    },
    arqueira: {
      nome: 'Lina', papel: 'Arqueira', sprite: 'npcAjArqueira', alcance: 5, atraso: 1400,
      hp: (L) => 100 + L * 18, atk: (L) => 8 + L * 2.4, def: (L) => Math.round(L * 0.4), esq: (L) => Math.round(L * 1.3),
      habs: (L) => ['Flecha Dupla: dois tiros num golpe'].concat(L >= 25 ? ['Chuva de Flechas: dano em área'] : []),
    },
    curandeira: {
      nome: 'Irmã Rosa', papel: 'Curandeira', sprite: 'npcAjCurandeira', alcance: 1.5, atraso: 1600,
      hp: (L) => 110 + L * 20, atk: (L) => 4 + L, def: (L) => Math.round(L * 0.5), esq: (L) => L,
      cura: (L) => 40 + L * 8,
      habs: (L) => ['Cura: cura você quando o HP cai abaixo de 60%', 'Bênção: +3 de FOR, INT e DES por 2 minutos'].concat(L >= 40 ? ['Proteção: +8 de defesa por 2 minutos'] : []),
    },
  };
  // buff da Proteção (a Bênção usa o buff que já existe)
  G.HABS.protecaoAj = { id: 'protecaoAj', nome: 'Proteção', classe: 'item', sigla: 'PR', cor: '#9fd8ff', tipo: 'passiva', max: 1, resumo: '', desc: () => '' };
  G.precoAj = (nivel) => G.AJ_NIVEIS.find((n) => n.nivel === nivel).preco;

  G.Aj = {
    contratar(c, tipo, nivel) {
      const p = c.p, n = G.AJ_NIVEIS.find((x) => x.nivel === nivel), def = G.AJUDANTES[tipo];
      if (p.nivel < n.minimo) { G.ui.log(`Para um ajudante de nível ${nivel}, você precisa estar no nível ${n.minimo}.`, 'perigo'); return; }
      if (p.dinheiro < n.preco) { G.ui.log(`O contrato custa ${n.preco} moedas.`, 'perigo'); return; }
      if (p.aj) G.Aj.remover(c, null);
      p.dinheiro -= n.preco;
      p.aj = { tipo, nivel, hp: def.hp(nivel), resta: G.AJ_DURACAO };
      G.ui.log(`${def.nome} (${def.papel}, nível ${nivel}) agora luta do seu lado por 30 minutos!`, 'nivel');
      G.Aj.criar(c);
      c.salvar(); G.ui.atualizar();
    },

    criar(c) {
      G.Aj.destruirEnt(c);
      const a = c.p.aj;
      if (!a) return;
      const def = G.AJUDANTES[a.tipo];
      const e = (c.ajE = c.ent(def.sprite, c.h.gx - 0.9, c.h.gy + 0.9, 1, 0.94));
      Object.assign(e, { vel: 3.5, vivo: true, alvo: null, repath: 0, proxAtaque: 0, cds: {}, def });
      e.nome = c.add.text(0, 0, def.nome, { fontFamily: 'Nunito, system-ui, sans-serif', fontSize: '12px', fontStyle: '800', color: '#bfe8ff', stroke: '#2a1d15', strokeThickness: 3, resolution: 2 }).setOrigin(0.5, 0).setDepth(9e5 - 2);
      e.barra = c.add.graphics().setDepth(9e5);
      G.Aj.barra(c);
      c.sync(e);
    },

    destruirEnt(c) {
      const e = c.ajE;
      if (!e) return;
      for (const o of [e.spr, e.sombra, e.nome, e.barra]) o.destroy();
      c.ajE = null;
      for (const m of c.monstros) m.alvoAj = false;
    },

    // motivo: texto do log, ou null para sair calado
    remover(c, motivo) {
      if (motivo) G.ui.log(motivo, 'perigo');
      c.p.aj = null;
      G.Aj.destruirEnt(c);
      c.salvar(); G.ui.atualizar();
    },

    barra(c) {
      const e = c.ajE, a = c.p.aj;
      if (!e || !a) return;
      const r = Math.max(0, a.hp / e.def.hp(a.nivel));
      e.barra.clear();
      e.barra.fillStyle(0x2a1d15, 0.85); e.barra.fillRect(-17, 0, 34, 6);
      e.barra.fillStyle(r > 0.3 ? 0x5ab0ff : 0xe0503c, 1); e.barra.fillRect(-16, 1, 32 * r, 4);
    },

    // Um segundo de jogo: o contrato vai acabando
    tick(c, seg) {
      const a = c.p.aj;
      if (!a) return;
      const r0 = a.resta;
      a.resta -= seg;
      if (r0 > 180 && a.resta <= 180) G.ui.log(`Faltam 3 minutos no contrato de ${G.AJUDANTES[a.tipo].nome}.`, 'perigo');
      if (a.resta <= 0) G.Aj.remover(c, `O contrato de ${G.AJUDANTES[a.tipo].nome} acabou. Para contratar de novo, fale com o Capitão Duarte em Valdora.`);
      else if (c.ajE) {
        a.hp = Math.min(c.ajE.def.hp(a.nivel), a.hp + Math.ceil(c.ajE.def.hp(a.nivel) * 0.01 * seg)); G.Aj.barra(c);
        if (!document.getElementById('janAj').hidden) G.ui.atualizar();
      }
    },

    // Escolhe em quem bater: no alvo do herói, ou em quem está atacando o herói ou ele
    escolherAlvo(c) {
      const h = c.h, e = c.ajE;
      if (h.alvo && h.alvo.vivo && !h.alvo.d.treino && dist(h.alvo, h) < 10) return h.alvo;
      let melhor = null, md = 9;
      for (const m of c.monstros) {
        if (!m.vivo || !m.alvo || m.d.treino) continue;
        const d = Math.min(dist(m, h), dist(m, e));
        if (d < md) { md = d; melhor = m; }
      }
      return melhor;
    },

    atualizar(c, t, dt) {
      const e = c.ajE, a = c.p.aj, h = c.h;
      if (!e || !a || !e.vivo) return;
      if (dist(e, h) > 16) { e.gx = h.gx - 0.9; e.gy = h.gy + 0.9; e.caminho = []; e.alvo = null; }
      const ativo = c.jogando && !c.morto && !c.trocando;
      if (ativo) G.Aj.habilidades(c, t);
      e.alvo = ativo ? G.Aj.escolherAlvo(c) : null;
      const m = e.alvo;
      if (m && m.d.chefe && !(h.alvo === m)) e.alvo = null; // nos chefes, só ajuda quando você luta
      if (e.alvo) {
        const d = dist(e, m);
        if (d <= e.def.alcance) {
          e.caminho = [];
          c.virarPara(e, m);
          if (t >= e.proxAtaque) { e.proxAtaque = t + e.def.atraso; G.Aj.atacar(c, m, 1); }
        } else if (t >= e.repath || !e.caminho.length) {
          e.repath = t + 400;
          e.caminho = G.caminho(e.gx, e.gy, m.gx, m.gy, 500).slice(0, e.def.alcance > 2 ? -3 : -1);
        }
      } else {
        const tx = h.gx - 0.9, ty = h.gy + 0.9, d = Math.hypot(tx - e.gx, ty - e.gy);
        if (d > 1.6 && (t >= e.repath || !e.caminho.length)) { e.repath = t + 500; e.caminho = G.caminho(e.gx, e.gy, h.gx, h.gy, 500).slice(0, -1); }
        else if (d <= 1.2) e.caminho = [];
      }
      const andando = c.mover(e, dt, dist(e, h) > 6 ? 1.5 : 1);
      e.oy = andando ? -Math.abs(Math.sin(t / 120)) * 3 : 0;
      const q = c.sync(e);
      e.nome.setPosition(q.x, q.y + 6);
      e.barra.setPosition(q.x, q.y - e.spr.displayHeight - 4);
    },

    danoEm(c, m, mult) {
      const e = c.ajE, a = c.p.aj;
      const acerto = Math.max(40, 88 - m.d.esq * 0.4 + a.nivel * 0.3);
      if (Math.random() * 100 >= acerto) { c.numero(m, 'Errou', '#e8e8e8', false); return; }
      const atk = e.def.atk(a.nivel);
      const dano = Math.max(1, Math.round(rand(atk * 0.9, atk * 1.1) * mult - (m.d.def || 0) * 0.5));
      if (!m.alvo) { m.alvo = c.h; m.alvoAj = true; }
      c.aplicarDano(m, dano, '#9fd8ff', mult > 1.2);
    },

    atacar(c, m, mult) {
      const e = c.ajE;
      if (e.def.alcance > 2) G.Aj.flecha(c, m, () => G.Aj.danoEm(c, m, mult));
      else { c.golpe(e, m); G.Aj.danoEm(c, m, mult); }
    },

    flecha(c, m, aoChegar) {
      const e = c.ajE, a = G.iso(e.gx, e.gy), b = G.iso(m.gx, m.gy);
      const ay = a.y - 30, by = b.y + m.oy - m.spr.displayHeight * 0.45;
      const img = c.add.image(a.x, ay, 'flecha').setScale(0.5 * G.TX).setDepth(1e6 - 2).setRotation(Math.atan2(by - ay, b.x - a.x));
      c.tweens.add({ targets: img, x: b.x, y: by, duration: Phaser.Math.Clamp(Math.hypot(b.x - a.x, by - ay) * 1.6, 90, 420), onComplete: () => { img.destroy(); if (m.vivo && c.ajE) aoChegar(); } });
    },

    falar(c, txt) { if (c.ajE) c.numero(c.ajE, txt, '#bfe8ff', false); },

    habilidades(c, t) {
      const e = c.ajE, a = c.p.aj, L = a.nivel, cd = e.cds, h = c.h, p = c.p;
      const pronto = (id, ms) => { if ((cd[id] || 0) > t) return false; cd[id] = t + ms; return true; };
      if (a.tipo === 'espadachim') {
        const perto = c.monstros.filter((m) => m.vivo && m.alvo && !m.d.chefe && (dist(m, e) < 4.5 || dist(m, h) < 4.5));
        if (perto.some((m) => !m.alvoAj) && pronto('provocar', 12000)) {
          for (const m of perto) m.alvoAj = true;
          G.Aj.falar(c, 'Provocar!');
        }
        if (L >= 25 && e.alvo && dist(e, e.alvo) < 2 && pronto('giro', 8000)) {
          G.Aj.falar(c, 'Golpe Giratório!');
          for (const m of c.monstros) if (m.vivo && dist(m, e) < 2.2) G.Aj.danoEm(c, m, 1.5);
        }
      } else if (a.tipo === 'arqueira') {
        if (e.alvo && dist(e, e.alvo) <= e.def.alcance) {
          if (L >= 25 && pronto('chuva', 10000)) {
            const alvo = e.alvo;
            G.Aj.falar(c, 'Chuva de Flechas!');
            for (const m of c.monstros) if (m.vivo && dist(m, alvo) < 2.5) G.Aj.flecha(c, m, () => G.Aj.danoEm(c, m, 1.2));
          } else if (pronto('dupla', 6000)) {
            const alvo = e.alvo;
            G.Aj.falar(c, 'Flecha Dupla!');
            G.Aj.flecha(c, alvo, () => G.Aj.danoEm(c, alvo, 1));
            c.time.delayedCall(160, () => { if (alvo.vivo && c.ajE) G.Aj.flecha(c, alvo, () => G.Aj.danoEm(c, alvo, 1)); });
          }
        }
      } else {
        if (p.hp < c.der.hpMax * 0.6 && dist(e, h) < 7 && pronto('cura', 4000)) { G.Aj.falar(c, 'Cura!'); c.curar(e.def.cura(L)); }
        if (!G.buffs.bencao && dist(e, h) < 7 && pronto('bencao', 15000)) { G.Aj.falar(c, 'Bênção!'); c.buff('bencao', 3, 120000); G.ui.log(`${e.def.nome} te abençoou: +3 de FOR, INT e DES por 2 minutos.`, 'info'); }
        if (L >= 40 && !G.buffs.protecaoAj && dist(e, h) < 7 && pronto('protecao', 15000)) { G.Aj.falar(c, 'Proteção!'); c.buff('protecaoAj', 1, 120000); }
      }
    },

    // Um monstro atacou o ajudante
    sofrer(c, m) {
      const e = c.ajE, a = c.p.aj, d = m.d;
      c.golpe(m, e);
      const esquiva = G.clamp(d.prec + 70 - (e.def.esq(a.nivel) + a.nivel), 5, 95);
      if (Math.random() * 100 >= esquiva) { c.numero(e, 'Esquivou', '#9fd8ff', false); return; }
      const dano = Math.max(1, Math.round(rand(d.atk[0], d.atk[1])) - e.def.def(a.nivel));
      a.hp -= dano;
      c.numero(e, dano, '#ff8a6a', false);
      G.Aj.barra(c);
      if (a.hp <= 0) G.Aj.remover(c, `${e.def.nome} caiu em combate. O contrato acabou.`);
      else if (c.p.aj) G.ui.atualizar();
    },
  };

  // ---------- Capitão Duarte ----------
  G.NPCS.duarte = {
    nome: 'Capitão Duarte', sprite: 'npcDuarte',
    falar(c) {
      const p = c.p, a = p.aj;
      const atual = a ? ` Agora você está com ${G.AJUDANTES[a.tipo].nome} (faltam ${Math.ceil(a.resta / 60)} minutos).` : '';
      return {
        texto: `Precisa de reforço? Meus soldados lutam do seu lado por 30 minutos de jogo. Se caírem, o contrato acaba. Você fica com toda a experiência.${atual}`,
        opcoes: Object.keys(G.AJUDANTES).map((tipo) => {
          const d = G.AJUDANTES[tipo];
          return {
            texto: `${d.papel}: ${d.nome}`,
            acao: () => G.ui.dialogo('Capitão Duarte', `${d.nome}, ${d.papel}. ${d.habs(40).join('. ')}.${a ? ' (Contratar outro dispensa o atual.)' : ''}`,
              G.AJ_NIVEIS.map((n) => ({
                texto: `Nível ${n.nivel}: ${n.preco} moedas${p.nivel < n.minimo ? ` (precisa nível ${n.minimo})` : ''}`,
                acao: () => G.Aj.contratar(c, tipo, n.nivel),
              })).concat([{ texto: 'Voltar', acao: () => c.falarCom('duarte') }])),
          };
        }).concat([{ texto: 'Até mais' }]),
      };
    },
  };
})();
