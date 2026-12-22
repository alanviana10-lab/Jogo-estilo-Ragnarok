// Cena principal: mapa atual, herói, NPCs, monstros, combate, itens, portais e progressão.
(function () {
  'use strict';
  const G = window.G;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  // Escala das texturas: 1 no celular; 2/3 nas telas grandes, onde os desenhos são feitos com 3 pontos por unidade (texturas.js)
  const TX = G.TX || 1;
  const dist = (a, b) => Math.hypot(a.gx - b.gx, a.gy - b.gy);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const ALCANCE_MONSTRO = 1.25, ALCANCE_NPC = 1.8;
  const RAIO_ATIVO = 30; // monstros mais longe que isso "dormem"
  const RAIO_VISIVEL = 24; // e mais longe que isso nem são desenhados
  const FONTE = 'Nunito, system-ui, sans-serif';

  // Como cada objeto simples fica em pé: origem vertical, tamanho da sombra, deslocamento
  const OBJ = {
    arvore: { ori: 0.95, sombra: 1.05 }, pinheiro: { ori: 0.95, sombra: 0.9 },
    pedra: { ori: 0.85, sombra: 0.6 }, rochedo: { ori: 0.92, sombra: 1.4 },
    arbusto: { ori: 0.85, sombra: 0.6 }, arbustoSeco: { ori: 0.9, sombra: 0 },
    canteiro: { ori: 0.6, sombra: 0, dy: 0 }, lanterna: { ori: 0.96, sombra: 0.3 },
    barricada: { ori: 0.9, sombra: 0.9 },
    coluna: { ori: 0.95, sombra: 0.7 }, colunaQuebrada: { ori: 0.9, sombra: 0.7 },
    barraca: { ori: 0.9, sombra: 1.2 }, fogueira: { ori: 0.8, sombra: 0 }, caixote: { ori: 0.88, sombra: 0.6 },
    paredeCaverna: { ori: 0.92, sombra: 0 }, estalagmite: { ori: 0.92, sombra: 0.4 }, cristal: { ori: 0.9, sombra: 0 },
  };
  G.OBJ = OBJ; // v0.19.4: a pasta de assets mostra onde ficam os pés de cada objeto

  // ---------- pedaços do mapa: só o que está perto da câmera existe ----------
  class Pedacos {
    constructor(cena) { this.c = cena; this.vivos = new Map(); this.ultimo = null; }

    limites(cx, cy) {
      const P = G.PEDACO, m = G.mapa;
      const x0 = cx * P, y0 = cy * P, x1 = Math.min(x0 + P, m.W) - 1, y1 = Math.min(y0 + P, m.H) - 1;
      const t = G.iso(x0 - 0.5, y0 - 0.5), l = G.iso(x0 - 0.5, y1 + 0.5), r = G.iso(x1 + 0.5, y0 - 0.5), b = G.iso(x1 + 0.5, y1 + 0.5);
      return { x0: l.x - 30, x1: r.x + 30, y0: t.y - 120, y1: b.y + 10 };
    }

    atualizar(forcar) {
      const v = this.c.cameras.main.worldView;
      const u = this.ultimo;
      if (!forcar && u && Math.abs(v.x - u.x) < 24 && Math.abs(v.y - u.y) < 24 && v.width === u.w && v.height === u.h) return;
      this.ultimo = { x: v.x, y: v.y, w: v.width, h: v.height };
      const M = 56;
      const vx0 = v.x - M, vx1 = v.x + v.width + M, vy0 = v.y - M, vy1 = v.y + v.height + M;
      const P = G.PEDACO, m = G.mapa;
      const cantos = [G.grade(vx0, vy0), G.grade(vx1, vy0), G.grade(vx0, vy1), G.grade(vx1, vy1)];
      const gx = cantos.map((q) => q.gx), gy = cantos.map((q) => q.gy);
      const cx0 = Math.max(0, Math.floor((Math.min(...gx) - 3) / P)), cx1 = Math.min(Math.ceil(m.W / P) - 1, Math.floor((Math.max(...gx) + 3) / P));
      const cy0 = Math.max(0, Math.floor((Math.min(...gy) - 3) / P)), cy1 = Math.min(Math.ceil(m.H / P) - 1, Math.floor((Math.max(...gy) + 3) / P));
      const precisa = new Set();
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
        const b = this.limites(cx, cy);
        if (b.x1 < vx0 || b.x0 > vx1 || b.y1 < vy0 || b.y0 > vy1) continue;
        const k = cy * 1000 + cx;
        precisa.add(k);
        if (!this.vivos.has(k)) this.carregar(cx, cy, k);
      }
      for (const [k, lista] of this.vivos) {
        if (precisa.has(k)) continue;
        for (const o of lista) o.destroy();
        this.vivos.delete(k);
      }
    }

    // O chão de um pedaço vira uma única imagem (RenderTexture em resolução 2×),
    // em vez de 144 imagens soltas: muito menos trabalho por quadro.
    carregar(cx, cy, k) {
      const c = this.c, m = G.mapa, P = G.PEDACO, lista = [];
      const xa = cx * P, xb = Math.min(xa + P, m.W) - 1, ya = cy * P, yb = Math.min(ya + P, m.H) - 1;
      const x0 = G.iso(xa, yb).x - 36, x1 = G.iso(xb, ya).x + 36;
      const y0 = G.iso(xa, ya).y - 20, y1 = G.iso(xb, yb).y + 20;
      const rt = c.add.renderTexture(x0, y0, Math.ceil((x1 - x0) * 2), Math.ceil((y1 - y0) * 2))
        .setOrigin(0, 0).setScale(0.5).setDepth(-1e5); // o chão fica sempre em 2× (G.KTEX não vale aqui)
      rt.beginDraw();
      for (let y = ya; y <= yb; y++) {
        for (let x = xa; x <= xb; x++) {
          const i = y * m.W + x, p = G.iso(x, y);
          rt.batchDrawFrame('chao', G.quadroChao(m.tipo[i], m.vari[i]), (p.x - 34 - x0) * 2, (p.y - 18 - y0) * 2);
        }
      }
      // v0.20.2: bordas onduladas onde um tipo de chão encosta em outro (e espuma na água)
      for (let y = ya; y <= yb; y++) {
        for (let x = xa; x <= xb; x++) {
          const bs = G.bordasChao(m, x, y);
          if (!bs) continue;
          const p = G.iso(x, y);
          for (const q of bs) rt.batchDrawFrame('bordas', q, (p.x - 36 - x0) * 2, (p.y - 20 - y0) * 2);
        }
      }
      // manchas largas de sombra, soltas da grade. "Multiplicar" só escurece o que já tem chão, então a parte
      // transparente do pedaço continua transparente e a mancha não dobra onde dois pedaços se encostam.
      // (Só no WebGL: no modo canvas o "multiply" do navegador pintaria também a parte vazia.)
      const ren = c.sys.renderer;
      if (ren.type === Phaser.WEBGL) {
        const [mw, mh, esc] = G.MANCHA, MULT = Phaser.BlendModes.MULTIPLY;
        for (const b of G.manchasChao(m, x0, y0, x1, y1)) {
          rt.stamp('mancha', undefined, (b.x - mw / 2 - x0) * 2, (b.y - mh / 2 - y0) * 2, { alpha: b.a, tint: b.cor, blendMode: MULT, originX: 0, originY: 0, scale: esc, skipBatch: true });
        }
        ren.setBlendMode(Phaser.BlendModes.NORMAL); // a cópia final do endDraw usa a mistura atual: tem de voltar ao normal
      }
      rt.endDraw();
      lista.push(rt);
      for (const o of m.porPedaco.get(k) || []) c.criarObjeto(o, lista);
      this.vivos.set(k, lista);
    }
  }

  class Mundo extends Phaser.Scene {
    constructor() { super('mundo'); }
    init(dados) { this.dados = dados || {}; }

    create() {
      if (!G.texturasProntas) { G.criarTexturas(this); G.texturasProntas = true; }
      if (!G.estado) {
        const s = G.carregar();
        G.temSave = !!s;
        G.estado = s || G.novoEstado();
        G.espacoCarregado = G.espaco; // v0.22.1: de qual espaço é o personagem que a cena tem
      }
      const p = (this.p = G.estado);
      const idMapa = this.dados.mapa || p.mapa || G.INICIO.mapa;
      const m = (this.m = G.obterMapa(G.MAPAS[idMapa] ? idMapa : G.INICIO.mapa));
      G.definirMapa(m);
      p.mapa = m.id;
      if (p.visitados) p.visitados[m.id] = 1;
      let x = this.dados.x != null ? this.dados.x : p.x, y = this.dados.y != null ? this.dados.y : p.y;
      if (!G.alcancavel(x, y)) {
        const q = G.livreProximo(Math.round(x), Math.round(y), 6);
        if (q) { x = q.x; y = q.y; } else { x = m.def.spawn[0]; y = m.def.spawn[1]; }
      }
      G.buffs = G.buffs || {};
      G.recargas = G.recargas || {};
      this.recalcular();
      this.jogando = !!G.jogando;
      this.morto = false;
      this.trocando = false;
      this.cdItem = 0;
      this.conj = null; this.modo = null; this.treino = null;
      this.tRegenHp = 0; this.tRegenSp = 0; this.tSalvar = 0; this.tMini = 0; this.tBuffs = 0; this.tBarra = 0; this.tChefe = 0;

      this.pedacos = new Pedacos(this);
      this.criarHeroi(x, y);
      this.aura = null; G.Renasc.aura(this);
      this.npcs = []; this.criarNpcs();
      this.criarPortais();
      this.monstros = []; this.itens = [];
      this.popularMonstros();
      this.chefe = null;
      this.verificarChefe(true);

      this.barraConj = this.add.graphics().setDepth(1e6 - 3).setVisible(false);
      this.atualizarCarrinho();
      this.armadilhas = []; this.zonas = []; this.gEsferas = null; this.planta = null; this.tSom = 0; this.tDrena = 0; this.ave = null;
      this.atualizarAve();
      this.petE = null; this.tPet = 0; this.atualizarPet();
      this.ajE = null; G.Aj.criar(this);

      this.anel = this.add.image(0, 0, 'anel').setScale(0.5 * TX).setDepth(-4e4).setVisible(false);
      this.tweens.add({ targets: this.anel, alpha: 0.45, duration: 480, yoyo: true, repeat: -1 });

      const cam = this.cameras.main;
      cam.setBackgroundColor(m.def.escuro ? '#0d0b12' : '#1d2a1a');
      cam.setBounds(0, 0, G.larguraMundo(), G.alturaMundo());
      this.ajustarZoom();
      cam.centerOn(this.h.sombra.x, this.h.sombra.y);
      cam.startFollow(this.h.sombra, false, 0.14, 0.14);
      this.pedacos.atualizar(true);
      this.configurarToque();
      cam.fadeIn(350, 0, 0, 0);
      G.ui.vincular(this);
      if (this.jogando) G.ui.banner(m.nome);
      this.fase = null; this.luzes = []; G.Noite.atualizar(this, true); G.Eventos.entrar(this); // v0.16
    }

    // ---------- montagem ----------
    criarObjeto(o, lista) {
      const arte = o.arte || o.tipo; // v0.20.5: o mesmo tipo pode ter outro desenho (trechos da muralha)
      const pr = G.predios[arte];
      if (pr) {
        // Prédio em tiras: cada tira tem a profundidade da borda da frente do prédio naquela coluna
        const md = pr.md;
        const B = G.iso(o.x + o.w - 0.5, o.y + o.h - 0.5);
        const ox = B.x - md.B[0], oy = B.y - md.B[1];
        const Lx = ox + md.L[0], Ly = oy + md.L[1], Rx = ox + md.R[0];
        for (let i = 0; i < pr.tiras; i++) {
          const sx = ox + i * 32;
          const meio = Phaser.Math.Clamp(sx + 16, Lx, Rx);
          const frente = meio <= B.x ? Ly + (meio - Lx) * 0.5 : B.y - (meio - B.x) * 0.5;
          lista.push(this.add.image(sx, oy, arte, 't' + i).setOrigin(0, 0).setScale(0.5 * TX).setDepth(frente - 2));
        }
        return;
      }
      const conf = OBJ[o.tipo] || { ori: 0.9, sombra: 0.8 };
      const p = G.iso(o.x, o.y), esc = o.esc || 1;
      if (conf.sombra) lista.push(this.add.image(p.x, p.y + 2, 'sombra').setScale(conf.sombra * esc * TX).setDepth(-5e4));
      lista.push(this.add.image(p.x + (o.dx || 0), p.y + (conf.dy == null ? 4 : conf.dy), o.tipo)
        .setOrigin(0.5, conf.ori).setScale(0.5 * esc * TX).setDepth(p.y));
    }

    ent(chave, gx, gy, escSombra, origemY) {
      const sombra = this.add.image(0, 0, 'sombra').setScale(0.5 * escSombra * TX).setDepth(-4.5e4);
      const spr = this.add.image(0, 0, chave).setOrigin(0.5, origemY).setScale(0.5 * TX);
      const e = { gx, gy, spr, sombra, caminho: [], vel: 2, oy: 0, lx: 0, ly: 0, lunge: 0, fase: Math.random() * 6 };
      this.sync(e);
      return e;
    }

    criarHeroi(x, y) {
      const h = (this.h = this.ent(G.texturaHeroi(this, this.p), x, y, 1, G.origemHeroi(!!(G.buffs && G.buffs.montaria))));
      Object.assign(h, {
        vel: 3.4, alvo: null, alvoItem: null, alvoNpc: null, habPendente: null, proxAtaque: 0, repath: 0, lentoAte: 0, rapidoAte: 0,
        sentado: false, escondido: false, escondidoAte: 0,
      });
      this.nomeTxt = this.add.text(0, 0, this.nomeComTitulo(), {
        align: 'center', fontFamily: FONTE, fontSize: '13px', fontStyle: '800', color: '#ffffff',
        stroke: '#2a1d15', strokeThickness: 3, resolution: 2,
      }).setOrigin(0.5, 0).setDepth(9e5);
      this.marca = this.add.image(0, 0, 'marca').setScale(0.5 * TX).setDepth(-4e4).setAlpha(0);
    }

    criarNpcs() {
      const m = this.m, lista = m.npcs.slice();
      const al = G.ALTARES && G.ALTARES[m.id];
      if (al) { const q = G.livreProximo(al[0], al[1], 8); if (q) lista.push({ id: 'altar', x: q.x, y: q.y }); }
      const extra = (G.NPCS_EXTRA[m.id] || []).slice();
      for (const k in G.PONTOS) if (G.PONTOS[k].mapa === m.id) extra.push({ id: 'ponto_' + k, x: G.PONTOS[k].x, y: G.PONTOS[k].y });
      for (const n of extra) { const q = G.livreProximo(n.x, n.y, 8); if (q) lista.push({ id: n.id, x: q.x, y: q.y }); }
      for (const n of lista) {
        const def = G.NPCS[n.id];
        if (!def) continue;
        const e = this.ent(def.sprite, n.x, n.y, 1, def.origem || G.origemSprite(def.sprite));
        e.npc = def; e.id = n.id;
        m.bloq[n.y * m.W + n.x] = 1;
        const p = G.iso(n.x, n.y);
        e.rotulo = this.add.text(p.x, p.y + 6, def.nome, {
          fontFamily: FONTE, fontSize: '12px', fontStyle: '800', color: '#fff2b8',
          stroke: '#2a1d15', strokeThickness: 3, resolution: 2,
        }).setOrigin(0.5, 0).setDepth(9e5 - 1);
        this.tweens.add({ targets: e.spr, scaleY: 0.51 * TX, duration: 1100 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        {
          e.aviso = this.add.text(p.x, p.y - 66, '!', {
            fontFamily: FONTE, fontSize: '26px', fontStyle: '900', color: '#ffd23f', stroke: '#2a1d15', strokeThickness: 5, resolution: 2,
          }).setOrigin(0.5).setDepth(1e6);
          this.tweens.add({ targets: e.aviso, y: p.y - 72, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
        this.npcs.push(e);
      }
      this.atualizarMarcadoresNpc();
    }

    atualizarMarcadoresNpc() {
      const p = this.p, m = this.m;
      for (const e of this.npcs) {
        const vis = !e.npc.visivel || e.npc.visivel(p);
        if (e.visivel !== vis) {
          e.visivel = vis;
          for (const o of [e.spr, e.sombra, e.rotulo]) o.setVisible(vis);
          m.bloq[Math.round(e.gy) * m.W + Math.round(e.gx)] = vis ? 1 : 0;
        }
        if (e.aviso) {
          let t = G.marcaNpc(p, e.id);
          if (!t && e.npc.aviso && e.npc.aviso(p)) t = '!';
          if (t) e.aviso.setText(t).setColor(t === '…' ? '#c8c8c8' : '#ffd23f');
          e.aviso.setVisible(vis && !!t);
        }
      }
      G.ui.atualizarRastro();
    }

    // Toca o NPC de um lugar a explorar quando o herói chega perto
    checarPontos() {
      for (const e of this.npcs) {
        if (!e.id.startsWith('ponto_') || !e.visivel || (e.npc.auto && !e.npc.auto(this.p))) continue;
        if (Math.hypot(e.gx - this.h.gx, e.gy - this.h.gy) < 2.2 && !e.tocado) { e.tocado = true; this.falar(e); }
        else if (Math.hypot(e.gx - this.h.gx, e.gy - this.h.gy) > 4) e.tocado = false;
      }
    }

    nomeComTitulo() { const n = (this.p.renasc ? '★ ' : '') + this.p.nome; return this.p.titulo ? `${n}\n« ${this.p.titulo} »` : n; }
    atualizarTitulo() {
      this.nomeTxt.setText(this.nomeComTitulo()).setAlign('center');
      G.ui.atualizar();
    }

    // Fogos de artifício em volta do herói (festa do fim da história)
    fogos() {
      const cores = [0xffd23f, 0xff5a8a, 0x5ad0ff, 0x9aff6a, 0xffffff, 0xff9a3a];
      for (let i = 0; i < 14; i++) {
        this.time.delayedCall(i * 380, () => {
          const c = G.iso(this.h.gx + (Math.random() - 0.5) * 12, this.h.gy + (Math.random() - 0.5) * 12);
          const y = c.y - 140 - Math.random() * 80, cor = cores[i % cores.length];
          const sobe = this.add.circle(c.x, c.y, 3, 0xfff0c0).setDepth(1e6);
          this.tweens.add({ targets: sobe, y, duration: 500, ease: 'Quad.easeOut', onComplete: () => {
            sobe.destroy();
            for (let k = 0; k < 16; k++) {
              const a = (k / 16) * Math.PI * 2, r = 50 + Math.random() * 25;
              const f = this.add.circle(c.x, y, 3.5, cor).setDepth(1e6);
              this.tweens.add({ targets: f, x: c.x + Math.cos(a) * r, y: y + Math.sin(a) * r + 20, alpha: 0, scale: 0.4 * TX, duration: 900, ease: 'Quad.easeOut', onComplete: () => f.destroy() });
            }
          } });
        });
      }
    }

    falarCom(id) {
      const e = this.npcs.find((n) => n.id === id);
      if (e) this.falar(e);
    }

    criarPortais() {
      this.portais = this.m.portais;
      for (const pt of this.portais) {
        const cx = (pt.x0 + pt.x1) / 2, cy = (pt.y0 + pt.y1) / 2, p = G.iso(cx, cy);
        const img = this.add.image(p.x, p.y, 'portal').setScale(0.5 * TX).setDepth(-4e4).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: img, scale: 0.58 * TX, alpha: 0.7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.text(p.x, p.y - 48, '→ ' + pt.rotulo, {
          fontFamily: FONTE, fontSize: '13px', fontStyle: '800', color: '#dff4ff', stroke: '#14304a', strokeThickness: 4, resolution: 2,
        }).setOrigin(0.5).setDepth(9e5);
        this.time.addEvent({
          delay: 160, loop: true, callback: () => {
            if (Math.abs(p.x - this.h.sombra.x) > 700 || Math.abs(p.y - this.h.sombra.y) > 700) return;
            const b = this.add.image(p.x + rand(-26, 26), p.y + rand(-8, 8), 'bolha').setScale(0.5 * TX).setDepth(p.y).setBlendMode(Phaser.BlendModes.ADD);
            this.tweens.add({ targets: b, y: b.y - rand(30, 60), alpha: 0, duration: 1100, onComplete: () => b.destroy() });
          },
        });
      }
    }

    popularMonstros() {
      if (this.m.def.seguro) return;
      for (const ent of this.m.def.monstros) {
        let n = 0;
        while (n < ent.qtd) {
          const pt = G.pontoNaFaixa(ent.faixa, this.h, 10);
          if (!pt) break;
          this.gerarMonstro(ent.id, ent, true, pt); n++;
          if (ent.grupo > 1 && n < ent.qtd) {
            const v = G.livreProximo(pt.x + 1, pt.y + 1, 3);
            if (v) { this.gerarMonstro(ent.id, ent, true, v); n++; }
          }
        }
      }
    }

    gerarMonstro(id, ent, inicial, pt, temp) {
      if (ent && ent.noturno && !G.ehNoite()) return null; // de dia, os noturnos não voltam
      const d = G.MONSTROS[id];
      pt = pt || G.pontoNaFaixa(ent.faixa, this.h, 14);
      if (!pt) return null;
      const m = this.ent(d.disfarce ? 'toquinhoToco' : id, pt.x, pt.y, d.sombra, d.ori);
      Object.assign(m, {
        id, d, ent, hp: d.hp, casa: { x: pt.x, y: pt.y }, alvo: null, timer: rand(0.5, 4),
        proxAtaque: 0, repath: 0, vivo: true, voltando: false, temp: !!temp,
        disfarcado: !!d.disfarce, fugindo: 0, proxLadrao: 0, itemAlvo: null,
      });
      m.vel = d.vel;
      m.barra = this.add.graphics().setDepth(9e5).setVisible(false);
      if (d.chefe) {
        m.nomeTxt = this.add.text(0, 0, d.nome, {
          fontFamily: FONTE, fontSize: '14px', fontStyle: '900', color: '#ffd23f', stroke: '#2a1d15', strokeThickness: 4, resolution: 2,
        }).setOrigin(0.5, 1).setDepth(9e5);
        m.filhos = [];
        this.posNome(m, G.iso(m.gx, m.gy));
      }
      this.monstros.push(m);
      if (!inicial) {
        m.spr.setAlpha(0); m.sombra.setAlpha(0);
        this.tweens.add({ targets: [m.spr, m.sombra], alpha: 1, duration: 600 });
      }
      return m;
    }

    // Chefe do mapa: aparece no covil se já passou o tempo de voltar
    verificarChefe(entrando) {
      const def = this.m.def.chefe;
      if (!def || (this.chefe && this.chefe.vivo)) return;
      const d = G.MONSTROS[def.id], falta = G.faltaChefe(this.p, def.id);
      if (falta > 0) {
        if (entrando && this.jogando) G.ui.log(`${d.nome} foi derrotado há pouco. Volta em ${G.textoTempo(falta)}.`, 'info');
        return;
      }
      const pt = G.livreProximo(def.x, def.y, 8);
      if (!pt) return;
      this.chefe = this.gerarMonstro(def.id, { faixa: [0, 1] }, entrando, pt);
      if (!this.jogando) return;
      if (entrando) G.ui.log(`Um chefe ronda este lugar: ${d.nome}!`, 'perigo');
      else { G.ui.log(`${d.nome} voltou ao covil!`, 'perigo'); G.ui.banner(`${d.nome} apareceu!`); }
    }

    habilidadesChefe(m, t, dh) {
      const d = m.d;
      if (m.silencioAte > Date.now()) return;
      if (!m.proxInvoca) { m.proxInvoca = t + 4000; m.proxPisao = t + 5000; }
      if (d.invoca && t >= m.proxInvoca) {
        m.proxInvoca = t + d.invoca.cada;
        m.filhos = m.filhos.filter((f) => f.vivo);
        const n = Math.min(d.invoca.n, d.invoca.n * 2 - m.filhos.length);
        let feitos = 0;
        for (let k = 0; k < n; k++) {
          const v = G.livreProximo(Math.round(m.gx + rand(-2, 2)), Math.round(m.gy + rand(-2, 2)), 3);
          const f = v && this.gerarMonstro(d.invoca.id, m.ent, false, v, true);
          if (f) { f.alvo = this.h; f.casa = { x: m.casa.x, y: m.casa.y }; m.filhos.push(f); feitos++; }
        }
        if (feitos) this.numero(m, 'Guardas!', '#ffb0ff', true);
      }
      if (d.pisao && t >= m.proxPisao && dh <= d.pisao.raio + 2) {
        m.proxPisao = t + d.pisao.cada;
        this.pisao(m);
      }
    }

    // Golpe em área: um círculo vermelho avisa onde vai acertar; dá tempo de sair de baixo
    pisao(m) {
      const ps = m.d.pisao, cx = m.gx, cy = m.gy, p = G.iso(cx, cy);
      const rx = (ps.raio * G.TW) / Math.SQRT2, ry = (ps.raio * G.TH) / Math.SQRT2;
      const g = this.add.graphics().setDepth(-3.9e4).setPosition(p.x, p.y);
      const prog = { v: 0 };
      m.paradoAte = Date.now() + 1200;
      m.caminho = [];
      this.numero(m, ps.nome + '!', '#ff8a6a', true);
      m.aviso = { g };
      m.aviso.tw = this.tweens.add({
        targets: prog, v: 1, duration: 1200,
        onUpdate: () => {
          g.clear();
          g.fillStyle(0xff3a2a, 0.16); g.fillEllipse(0, 0, rx * 2, ry * 2);
          g.lineStyle(2, 0xff5a3a, 0.9); g.strokeEllipse(0, 0, rx * 2, ry * 2);
          g.fillStyle(0xff3a2a, 0.32); g.fillEllipse(0, 0, rx * 2 * prog.v, ry * 2 * prog.v);
        },
        onComplete: () => {
          g.destroy(); m.aviso = null;
          if (!m.vivo || this.trocando) return;
          this.efeitoArea(cx, cy, ps.raio * 1.6, 0xff8a5a);
          this.cameras.main.shake(220, 0.008);
          if (!this.morto && Math.hypot(this.h.gx - cx, this.h.gy - cy) <= ps.raio) this.sofrer(m, randi(ps.dano[0], ps.dano[1]) - this.der.def);
        },
      });
    }

    // Dano que não dá para esquivar (golpes em área dos chefes)
    sofrer(m, dano) {
      const p = this.p, h = this.h;
      dano = Math.max(1, dano);
      const gf = G.buffs.guardaFirme;
      if (gf) dano = Math.max(1, Math.round(dano * (1 - gf.lv * 0.03)));
      const mu = G.buffs.muralhaEscudo;
      if (mu) dano = Math.max(1, Math.round(dano * (1 - mu.lv * 0.05)));
      const eg = G.buffs.escudoGelo;
      if (eg) {
        const abs = Math.min(eg.escudo, dano);
        eg.escudo -= abs; dano -= abs;
        if (eg.escudo <= 0) { delete G.buffs.escudoGelo; G.ui.log('O Escudo de Gelo quebrou.', 'info'); }
        if (dano <= 0) { this.numero(h, 'Bloqueou', '#bfefff', false); G.som.tocar('bloqueio'); G.ui.atualizar(); return; }
      }
      dano = this.absorverFe(dano);
      if (dano <= 0) { this.numero(h, 'Bloqueou', '#c8e0ff', false); G.som.tocar('bloqueio'); G.ui.atualizar(); return; }
      const ba = G.buffs.barreira;
      if (ba) {
        const abs = Math.min(ba.escudo, dano);
        ba.escudo -= abs; dano -= abs;
        if (ba.escudo <= 0) { delete G.buffs.barreira; G.ui.log('A Barreira Arcana quebrou.', 'info'); }
        if (dano <= 0) { this.numero(h, 'Bloqueou', '#c8b8ff', false); G.som.tocar('bloqueio'); G.ui.atualizar(); return; }
      }
      p.hp = Math.max(0, p.hp - dano);
      G.som.tocar('dor');
      this.piscar(h.spr, 0xff7060);
      this.numero(h, dano, '#ff6b5b', true);
      if (this.conj) this.cancelarConj('Interrompido!');
      this.levantar();
      G.ui.atualizar();
      if (p.hp <= 0) this.morrer(m);
    }

    ajustarZoom() {
      const w = window.innerWidth;
      const base = w < 520 ? 0.8 : w < 900 ? 0.95 : 1.2;
      this.cameras.main.setZoom(DPR * base);
      if (this.pedacos) this.pedacos.atualizar(true);
    }

    // ---------- entrada ----------
    configurarToque() {
      const cam = this.cameras.main;
      this.input.on('pointerdown', (ptr) => {
        if (!this.jogando || this.morto || this.trocando) return;
        const w = ptr.positionToCamera(cam);
        if (this.modo) {
          const hab = G.HABS[this.modo.id];
          this.modo = null; G.ui.modoHab(null);
          if (hab.tipo === 'alvo') {
            const alvo = this.monstroEm(w.x, w.y);
            if (alvo) { this.mirar(alvo); this.prepararHab(hab.id, alvo, null); }
            return;
          }
          const g = G.grade(w.x, w.y);
          this.prepararHab(hab.id, null, { gx: g.gx, gy: g.gy });
          return;
        }
        if (this.petE && Math.hypot(w.x - this.petE.spr.x, w.y - (this.petE.spr.y - 12)) < 26) { G.ui.abrirPet(); return; }
        if (this.ajE && Math.hypot(w.x - this.ajE.spr.x, w.y - (this.ajE.spr.y - 24)) < 26) { G.ui.abrirAj(); return; }
        const npc = this.npcEm(w.x, w.y);
        if (npc) { this.irAteNpc(npc); return; }
        const m = this.monstroEm(w.x, w.y);
        if (m) { this.mirar(m); G.ui.fecharDialogo(); return; }
        const it = this.itemEm(w.x, w.y);
        if (it) {
          this.mirar(null);
          G.ui.fecharDialogo();
          this.h.alvoNpc = null;
          this.levantar(); this.aparecer();
          this.h.alvoItem = it;
          this.h.caminho = G.caminho(this.h.gx, this.h.gy, it.gx, it.gy);
          return;
        }
        this.andarPara(w.x, w.y, true);
        this.segurando = true;
        this.proxSegurar = this.time.now + 280;
      });
      this.input.on('pointermove', (ptr) => {
        if (!this.segurando || !ptr.isDown || this.morto || this.trocando || this.time.now < this.proxSegurar) return;
        const w = ptr.positionToCamera(cam);
        this.andarPara(w.x, w.y, false);
        this.proxSegurar = this.time.now + 250;
      });
      const soltar = () => { this.segurando = false; };
      this.input.on('pointerup', soltar);
      this.input.on('pointerupoutside', soltar);
    }

    escolherPerto(lista, x, y, raioMin) {
      let melhor = null, md = Infinity;
      for (const e of lista) {
        if (e.vivo === false || e.visivel === false) continue;
        const cx = e.spr.x, cy = e.spr.y - e.spr.displayHeight * 0.45;
        const d = Math.hypot(x - cx, y - cy);
        if (d < Math.max(raioMin, e.spr.displayWidth * 0.62) && d < md) { md = d; melhor = e; }
      }
      return melhor;
    }
    monstroEm(x, y) { return this.escolherPerto(this.monstros, x, y, 30); }
    npcEm(x, y) { return this.escolherPerto(this.npcs, x, y, 26); }

    itemEm(x, y) {
      let melhor = null, md = 26;
      for (const it of this.itens) {
        const d = Math.hypot(x - it.spr.x, y - (it.spr.y - 6));
        if (it.vivo && d < md) { md = d; melhor = it; }
      }
      return melhor;
    }

    mirar(m) {
      const h = this.h;
      h.alvo = m; h.alvoItem = null; h.alvoNpc = null; h.habPendente = null; h.repath = 0;
      if (m) this.levantar();
      this.anel.setVisible(!!m);
      if (m) this.desenharBarra(m);
      G.ui.alvo(m);
    }

    irAteNpc(npc) {
      const h = this.h;
      this.mirar(null);
      this.levantar();
      h.alvoNpc = npc;
      if (dist(h, npc) > ALCANCE_NPC) h.caminho = G.caminho(h.gx, h.gy, npc.gx, npc.gy);
    }

    andarPara(x, y, marcar) {
      const g = G.grade(x, y);
      const h = this.h;
      if (h.alvo) this.mirar(null);
      h.alvoItem = null; h.alvoNpc = null; h.habPendente = null;
      if (this.conj) this.cancelarConj('Cancelado');
      this.levantar();
      if (!this.nivelHab('rastroOculto')) this.aparecer();
      G.ui.fecharDialogo();
      h.caminho = G.caminho(h.gx, h.gy, g.gx, g.gy);
      if (marcar && h.caminho.length) {
        const [fx, fy] = h.caminho[h.caminho.length - 1];
        const p = G.iso(fx, fy);
        this.marca.setPosition(p.x, p.y).setAlpha(1).setScale(0.7 * TX);
        this.tweens.killTweensOf(this.marca);
        this.tweens.add({ targets: this.marca, alpha: 0, scale: 0.45 * TX, duration: 600, ease: 'Quad.easeOut' });
      }
    }

    // ---------- movimento ----------
    sync(e) {
      const p = G.iso(e.gx, e.gy);
      e.sombra.setPosition(p.x, p.y);
      e.spr.setPosition(p.x + e.lx * e.lunge, p.y + e.oy + e.ly * e.lunge).setDepth(p.y + 1);
      return p;
    }

    virar(e, sx) { if (Math.abs(sx) > 0.02) e.spr.setFlipX(sx < 0); }
    virarPara(e, alvo) { this.virar(e, alvo.gx - e.gx - (alvo.gy - e.gy)); }

    mover(e, dt, mult) {
      if (!e.caminho.length) return false;
      let passo = e.vel * dt * (mult || 1);
      while (passo > 0 && e.caminho.length) {
        const [tx, ty] = e.caminho[0];
        const dx = tx - e.gx, dy = ty - e.gy, d = Math.hypot(dx, dy);
        this.virar(e, dx - dy);
        if (d <= passo) { e.gx = tx; e.gy = ty; e.caminho.shift(); passo -= d; }
        else { e.gx += (dx / d) * passo; e.gy += (dy / d) * passo; passo = 0; }
      }
      return true;
    }

    golpe(e, alvo) {
      const a = G.iso(e.gx, e.gy), b = G.iso(alvo.gx, alvo.gy);
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      e.lx = (dx / d) * 8; e.ly = (dy / d) * 8;
      this.tweens.add({ targets: e, lunge: 1, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    }

    // ---------- laço ----------
    update(t, ms) {
      const dt = Math.min(ms, 50) / 1000;
      this.atualizarHeroi(t, dt);
      for (let i = this.monstros.length - 1; i >= 0; i--) this.atualizarMonstro(this.monstros[i], t, dt);
      if (this.h.alvo && this.h.alvo.vivo) {
        const p = G.iso(this.h.alvo.gx, this.h.alvo.gy);
        this.anel.setPosition(p.x, p.y);
      }
      this.atualizarItens(t);
      this.pedacos.atualizar(false);
      this.tMini += dt;
      if (this.tMini > 0.25) { this.tMini = 0; G.ui.miniAtualizar(this); }
      this.tAmb = (this.tAmb || 0) + dt;
      if (this.tAmb > 0.5) { // v0.21.3 e v0.21.4; na tela inicial (v0.22.1), só a música de abertura
        this.tAmb = 0;
        if (this.jogando) { G.som.ambiente(this.m.id, G.faseDia(), this.aguaPerto(), !!this.m.escuro); G.som.musica(this.temaMusica()); } else { G.som.ambiente(null); G.som.musica('titulo'); }
      }
      if (!this.jogando || this.morto || this.trocando) return;

      this.verificarPortais();
      this.checarPontos();
      this.atualizarConj();
      this.tChefe += dt;
      if (this.tChefe > 3) { this.tChefe = 0; this.verificarChefe(false); }
      this.tBuffs += dt;
      this.tPet += dt;
      if (this.tPet >= 1) { G.Pet.tick(this, this.tPet); G.Aj.tick(this, this.tPet); G.Conq.tick(this, this.tPet); G.Conq.checar(this); G.Noite.atualizar(this); G.Eventos.tick(this); G.Renasc.tick(this, this.tPet); this.tPet = 0; }
      if (this.tBuffs > 0.25) { this.tBuffs = 0; this.verificarBuffs(); }
      this.tBarra += dt;
      if (this.tBarra > 0.1) { this.tBarra = 0; G.ui.tickBarra(); }
      if (this.treino && Date.now() > this.treino.fim) this.fimTreino(this.treino.tipo === 'ondas');
      if (this.treino && this.treino.tipo === 'ondas' && Date.now() >= this.treino.prox) this.ondaTeste();
      if (this.armadilhas.length) this.verificarArmadilhas();
      this.tickCancoes(dt);
      if (this.zonas.length) this.tickZonas();
      if (this.planta) this.tickPlanta();
      this.tickMeditacao(dt);
      if (this.h.escondido && Date.now() > this.h.escondidoAte) this.aparecer();
      this.tRegenHp += dt; this.tRegenSp += dt; this.tSalvar += dt;
      const p = this.p, der = this.der;
      const cidade = (this.m.def.seguro ? 2 : 1) * (this.h.sentado ? 2 : 1);
      if (this.tRegenHp >= 5 / cidade) {
        this.tRegenHp = 0;
        if (p.hp < der.hpMax) { p.hp = Math.min(der.hpMax, p.hp + der.regenHp); G.ui.atualizar(); }
      }
      if (this.tRegenSp >= 6 / cidade / (this.h.sentado ? 1 + this.nivelHab('meditacao') * 0.2 : 1)) {
        this.tRegenSp = 0;
        if (p.sp < der.spMax) { p.sp = Math.min(der.spMax, p.sp + der.regenSp); G.ui.atualizar(); }
      }
      if (this.tSalvar >= 10) this.salvar();
    }

    atualizarHeroi(t, dt) {
      const h = this.h;
      h.vel = this.der.vel * this.multPasso * (h.escondido ? 1 + this.nivelHab('rastroOculto') * 0.1 : 1);
      if (!this.morto && !this.trocando && this.conj) {
        // conjurando: fica parado
      } else if (!this.morto && !this.trocando) {
        if (h.habPendente) {
          const hp = h.habPendente, hab = G.HABS[hp.id], alvo = hp.alvo || hp.pt;
          if (hp.alvo && !hp.alvo.vivo) h.habPendente = null;
          else if (!alvo || dist(h, alvo) <= this.alcanceHab(hab)) {
            h.caminho = []; h.habPendente = null;
            if (alvo) this.virarPara(h, alvo);
            this.iniciarConj(hp);
          } else if (t >= h.repath || !h.caminho.length) {
            h.caminho = G.caminho(h.gx, h.gy, Math.round(alvo.gx), Math.round(alvo.gy), 4000);
            h.repath = t + 350;
            if (!h.caminho.length) { h.habPendente = null; G.ui.log('Não dá para chegar lá.', 'info'); }
          }
        } else if (h.alvo) {
          const m = h.alvo;
          if (!m.vivo) this.mirar(null);
          else if (dist(h, m) <= this.der.alcance) {
            h.caminho = [];
            this.virarPara(h, m);
            if (t >= h.proxAtaque) { this.heroiAtaca(m, t); h.proxAtaque = t + this.der.atraso; }
          } else if (t >= h.repath || !h.caminho.length) {
            h.caminho = G.caminho(h.gx, h.gy, m.gx, m.gy, 4000);
            h.repath = t + 350;
          }
        } else if (h.alvoItem) {
          const it = h.alvoItem;
          if (!it.vivo) h.alvoItem = null;
          else if (dist(h, it) < 0.75) { h.alvoItem = null; h.caminho = []; this.pegar(it); }
          else if (!h.caminho.length) h.caminho = G.caminho(h.gx, h.gy, it.gx, it.gy);
        } else if (h.alvoNpc) {
          const n = h.alvoNpc;
          if (dist(h, n) <= ALCANCE_NPC) {
            h.caminho = []; h.alvoNpc = null;
            this.virarPara(h, n); this.virarPara(n, h);
            this.falar(n);
          } else if (!h.caminho.length) {
            h.caminho = G.caminho(h.gx, h.gy, n.gx, n.gy);
            if (!h.caminho.length) h.alvoNpc = null;
          }
        }
      }
      let mult = t < h.lentoAte ? 0.55 : 1;
      if (t < h.rapidoAte) mult = 4;
      const andando = !this.morto && !this.trocando && !this.conj && this.mover(h, dt, mult);
      h.oy = andando ? -Math.abs(Math.sin(t / 70)) * 3 : h.sentado ? 4 : 0;
      if (andando) this.somPasso(h, dt); else h.passoAcum = 0.5;
      const p = this.sync(h);
      this.nomeTxt.setPosition(p.x, p.y + 6);
      // v0.19.1: o nome do NPC some quando o herói está bem perto (para não cobrir o nome do herói)
      for (const e of this.npcs) if (e.rotulo && e.visivel !== false) { const perto = Math.abs(e.gx - h.gx) < 1.6 && Math.abs(e.gy - h.gy) < 1.6; e.rotulo.setAlpha(perto ? 0 : 1); }
      if (this.aura) this.aura.setPosition(p.x, p.y);
      if (this.carro) this.moverCarrinho();
      if (this.ave && !this.ave.ocupada) this.moverAve(t);
      if (this.petE) this.moverPet(t, dt);
      if (this.ajE) G.Aj.atualizar(this, t, dt);
      this.desenharEsferas(t, p);
      if (this.conj) this.desenharConj(p);
      if (andando) for (const it of this.itens) if (it.vivo && dist(h, it) < 0.45) this.pegar(it);
    }

    verificarPortais() {
      const h = this.h, x = Math.round(h.gx), y = Math.round(h.gy);
      for (const pt of this.portais) {
        if (x >= pt.x0 && x <= pt.x1 && y >= pt.y0 && y <= pt.y1) {
          if (pt.nivel && this.p.nivel < pt.nivel) {
            // v0.17: as Ruínas Celestes pedem nível mínimo
            if (Date.now() > (this.avisoPortal || 0)) { G.ui.log(`${pt.rotulo}: só a partir do nível de base ${pt.nivel}.`, 'perigo'); this.numero(h, `Nível ${pt.nivel}`, '#ff8a6a', true); }
            this.avisoPortal = Date.now() + 2500;
            h.caminho = G.caminho(h.gx, h.gy, x, pt.y0 > 70 ? pt.y0 - 3 : pt.y1 + 3);
            return;
          }
          G.som.tocar('portal');
          this.trocarMapa(pt.para, pt.chegada[0], pt.chegada[1]);
          return;
        }
      }
    }

    trocarMapa(destino, x, y) {
      if (this.trocando) return;
      this.trocando = true;
      this.h.caminho = [];
      this.mirar(null);
      this.conj = null; this.barraConj.setVisible(false);
      this.modo = null; G.ui.modoHab(null);
      if (this.treino) { this.treino = null; G.ui.contagem(null); }
      G.ui.fecharDialogo();
      const p = this.p;
      p.mapa = destino; p.x = x; p.y = y;
      G.salvar(p);
      const cam = this.cameras.main;
      cam.once('camerafadeoutcomplete', () => this.scene.restart({ mapa: destino, x, y }));
      cam.fadeOut(280, 0, 0, 0);
    }

    atualizarMonstro(m, t, dt) {
      if (!m.vivo) return;
      const d = m.d, h = this.h;
      const dh = dist(m, h);
      const perto = dh < RAIO_VISIVEL;
      if (m.spr.visible !== perto) { m.spr.setVisible(perto); m.sombra.setVisible(perto); if (m.nomeTxt) m.nomeTxt.setVisible(perto); }
      if (dh > RAIO_ATIVO && !m.alvo) return;
      const agora = Date.now();
      this.tingirMonstro(m, agora);
      if (d.treino) { this.sync(m); return; }
      if (m.venenoAte > agora && agora >= m.proxVeneno) {
        m.proxVeneno += 1000;
        const vm = G.buffs.venenoMortal;
        this.aplicarDano(m, Math.max(3, Math.round(d.hp * 0.02 * (vm ? 1 + vm.lv * 0.2 : 1))), '#9be36a', false, true);
        if (m.vivo && vm && !d.chefe && Math.random() * 100 < vm.lv) { this.numero(m, 'Fatal!', '#b6f08a', true); this.aplicarDano(m, m.hp, '#b6f08a', true); }
        if (!m.vivo) return;
      }
      if (m.congeladoAte > agora || m.paradoAte > agora || m.presoAte > agora) { m.caminho = []; this.sync(m); return; }
      // escondido (Sumir nas Sombras) conta como fora de combate para os monstros
      const ativo = this.jogando && !this.morto && !this.trocando && !h.escondido;

      if (m.disfarcado) {
        if (ativo && dh < 2.3) this.revelar(m);
        else { this.sync(m); return; }
      }

      const longeDeCasa = Math.hypot(m.gx - m.casa.x, m.gy - m.casa.y);
      if (m.alvo && (!ativo || dh > (d.chefe ? 18 : 12) || longeDeCasa > (d.chefe ? 22 : 16))) {
        m.alvo = null; m.voltando = true; m.fugindo = 0;
        m.caminho = G.caminho(m.gx, m.gy, m.casa.x, m.casa.y, 900);
      }
      if (!m.alvo && !m.voltando && !m.fugindo && d.agressivo && ativo && dh <= d.visao && !G.buffs.mestreDisfarces) {
        m.alvo = h;
        this.numero(m, '!', '#ffd23f', false);
        G.som.voz(m.id, 'alerta', d.chefe);
        if (d.chamaAjuda) this.chamarAjuda(m);
      }
      if (d.foge && m.alvo && !m.fugindo && m.hp < d.hp * 0.4) {
        m.fugindo = t + 4000; m.alvo = null;
        const dx = m.gx - h.gx, dy = m.gy - h.gy, n = Math.hypot(dx, dy) || 1;
        m.caminho = G.caminho(m.gx, m.gy, m.gx + (dx / n) * 7, m.gy + (dy / n) * 7, 600);
        this.numero(m, '!!', '#ffffff', false);
      }
      if (m.fugindo && t > m.fugindo) m.fugindo = 0;

      if (m.alvo) {
        if (d.chefe) this.habilidadesChefe(m, t, dh);
        // v0.13: provocado pelo ajudante, o monstro vai atrás dele
        const vaiAj = m.alvoAj && this.ajE && this.ajE.vivo, tg = vaiAj ? this.ajE : h, dt2 = vaiAj ? dist(m, tg) : dh;
        if (m.paradoAte > Date.now()) { /* preparando o golpe em área */ } else if (dt2 <= ALCANCE_MONSTRO) {
          m.caminho = [];
          this.virarPara(m, tg);
          if (t >= m.proxAtaque) { if (vaiAj) G.Aj.sofrer(this, m); else this.monstroAtaca(m, t); m.proxAtaque = t + d.atraso; }
        } else if (t >= m.repath) {
          m.caminho = G.caminho(m.gx, m.gy, tg.gx, tg.gy, 700);
          m.repath = t + 500;
        }
      } else if (m.voltando) {
        if (!m.caminho.length) { m.voltando = false; m.hp = d.hp; m.barra.setVisible(false); }
      } else if (!m.fugindo) {
        if (d.ladrao && !(m.silencioAte > agora)) this.corvoProcura(m, t);
        m.timer -= dt;
        if (m.timer <= 0 && !m.caminho.length && !m.itemAlvo) {
          m.timer = rand(2, 6);
          const tx = Math.round(m.casa.x + rand(-4, 4)), ty = Math.round(m.casa.y + rand(-4, 4));
          if (G.livre(tx, ty)) m.caminho = G.caminho(m.gx, m.gy, tx, ty, 300);
        }
      }

      const mult = m.alvo ? 1.15 : m.voltando ? 1.3 : m.fugindo ? 1.5 : m.itemAlvo ? 1 : 0.6;
      const andando = this.mover(m, dt, mult);
      this.animarMonstro(m, andando, dt);
      const p = this.sync(m);
      m.barra.setPosition(p.x, p.y + 5);
      this.posNome(m, p);
    }

    posNome(m, p) {
      if (m.nomeTxt) m.nomeTxt.setPosition(p.x, p.y + m.oy - m.spr.displayHeight * m.d.ori - 2);
    }

    animarMonstro(m, andando, dt) {
      const d = m.d;
      m.fase += dt * (andando ? d.passo : 2.5);
      const voo = d.voa ? -14 + Math.sin(m.fase * 1.3) * 3 : 0;
      if (m.id === 'gosminha' || m.id === 'gosmaAmbar' || m.id === 'reiGosma') {
        const s = Math.abs(Math.sin(m.fase));
        m.oy = -s * (andando ? 7 : 2);
        const q = Math.cos(m.fase * 2) * (andando ? 0.07 : 0.04);
        m.spr.setScale(0.5 * TX * (1 + q), 0.5 * TX * (1 - q));
      } else if (m.id === 'cogumelo' || m.id === 'lebrinha') {
        m.oy = andando ? -Math.abs(Math.sin(m.fase)) * 5 : 0;
      } else if (d.voa) {
        m.oy = voo;
      } else {
        m.oy = andando ? -Math.abs(Math.sin(m.fase)) * 2.5 : Math.sin(m.fase) * 0.6;
      }
    }

    revelar(m) {
      if (!m.disfarcado) return;
      m.disfarcado = false;
      m.spr.setTexture(m.id);
      this.numero(m, '!', '#ffd23f', false);
      this.tweens.add({ targets: m.spr, scaleY: 0.62 * TX, duration: 120, yoyo: true });
    }

    corvoProcura(m, t) {
      if (m.itemAlvo) {
        const it = m.itemAlvo;
        if (!it.vivo) { m.itemAlvo = null; return; }
        if (dist(m, it) < 0.7) {
          it.vivo = false;
          this.tweens.add({ targets: it.spr, alpha: 0, y: it.spr.y - 20, duration: 250, onComplete: () => it.spr.destroy() });
          this.numero(m, 'Peguei!', '#ffd23f', false);
          m.itemAlvo = null;
        } else if (!m.caminho.length) m.caminho = G.caminho(m.gx, m.gy, it.gx, it.gy, 300);
        return;
      }
      if (t < m.proxLadrao) return;
      m.proxLadrao = t + 1500;
      for (const it of this.itens) {
        if (it.vivo && dist(m, it) < 6) { m.itemAlvo = it; m.caminho = G.caminho(m.gx, m.gy, it.gx, it.gy, 300); return; }
      }
    }

    chamarAjuda(m) {
      if (m.silencioAte > Date.now()) return;
      for (const o of this.monstros) {
        if (o !== m && o.vivo && o.id === m.id && !o.alvo && dist(o, m) < 7) { o.alvo = this.h; o.voltando = false; }
      }
    }

    atualizarItens(t) {
      for (let i = this.itens.length - 1; i >= 0; i--) {
        const it = this.itens[i];
        if (!it.vivo) { this.itens.splice(i, 1); continue; }
        const resta = it.expira - t;
        if (resta <= 0) { it.vivo = false; it.spr.destroy(); this.itens.splice(i, 1); }
        else if (resta < 5000) it.spr.setAlpha(Math.floor(t / 200) % 2 ? 0.35 : 1);
      }
    }

    // v0.21.2: um passo a cada ~0,9 quadrado (trote a cada ~0,75, montado)
    somPasso(h, dt) {
      const montado = !!(G.buffs && G.buffs.montaria), mapa = G.mapa;
      h.passoAcum = (h.passoAcum || 0) + h.vel * dt;
      if (h.passoAcum < (montado ? 0.75 : 0.9)) return;
      h.passoAcum = 0;
      const x = Math.round(h.gx), y = Math.round(h.gy);
      const letra = mapa && mapa.tipo ? G.TIPOS[mapa.tipo[y * mapa.W + x]] : 'g';
      G.som.passo(letra, montado);
    }

    // v0.21.4: qual música toca agora. Um chefe atrás do herói muda para a luta, e ela fica mais 4 s depois.
    temaMusica() {
      const agora = Date.now(), id = this.m.id;
      if (!this.morto && this.monstros.some((m) => m.vivo && m.d.chefe && m.alvo === this.h)) this.lutaChefeAte = agora + 4000;
      if (agora < (this.lutaChefeAte || 0)) return 'chefe';
      if (this.m.escuro || id.startsWith('caverna')) return 'caverna';
      if (id === 'ruinas') return 'ruinas';
      if (G.ehNoite()) return 'noite';
      return id === 'valdora' ? 'cidade' : 'campos';
    }

    // v0.21.3: quanta água há perto do herói (0 a 1), para o som da água
    aguaPerto() {
      const mapa = G.mapa, h = this.h;
      if (!mapa || !mapa.tipo) return 0;
      const A = G.TIPOS.indexOf('a'), x0 = Math.round(h.gx), y0 = Math.round(h.gy);
      let n = 0;
      for (let y = y0 - 4; y <= y0 + 4; y++) for (let x = x0 - 4; x <= x0 + 4; x++) if (x >= 0 && y >= 0 && x < mapa.W && mapa.tipo[y * mapa.W + x] === A) n++;
      return Math.min(1, n / 14);
    }

    // v0.21.2: tipo da arma equipada (null: mãos vazias)
    tipoArma() {
      const a = G.equipado(this.p, 'arma');
      return a && G.EQUIPS[a.id] ? G.EQUIPS[a.id].arma : null;
    }

    // ---------- combate ----------
    heroiAtaca(m, t) {
      const deSombra = this.h.escondido;
      this.aparecer(); this.levantar();
      if (deSombra) m.emboscado = true; // conta para o teste da Lâmina Oculta
      const em = this.nivelHab('emboscada');
      const fa = this.nivelHab('falcao');
      if (fa && this.ave && !this.ave.ocupada && Math.random() * 100 < fa * 3) this.ataqueAve(m, 0.6 + fa * 0.05);
      if (this.der.arco) {
        G.som.tocar('arco');
        this.flecha(m, () => this.danoFisico(m, 1));
        return;
      }
      this.golpe(this.h, m);
      G.som.golpe(this.tipoArma());
      const feito = deSombra && em ? this.danoFisico(m, 2 + em * 0.1, { sempre: true, cor: '#d0a0ff' }) : this.danoFisico(m, 1);
      if (deSombra && em && feito) this.numero(m, 'Emboscada!', '#d0a0ff', true);
      const ae = G.buffs.armaEnvenenada;
      if (ae && feito && m.vivo && Math.random() * 100 < 20 + ae.lv * 5) this.envenenar(m);
      if (G.buffs.venenoMortal && feito && m.vivo && Math.random() < 0.3) this.envenenar(m);
      const pt = this.nivelHab('punhoTriplo');
      if (pt && m.vivo && Math.random() * 100 < pt * 3) {
        this.numero(this.h, 'Punho Triplo!', '#ffb070', false);
        for (let k = 1; k <= 2; k++) this.time.delayedCall(110 * k, () => { if (m.vivo) { this.golpe(this.h, m); this.danoFisico(m, 0.6 + pt * 0.05, { sempre: true }); } });
      }
      const gg = this.nivelHab('golpesGemeos');
      if (gg && Math.random() * 100 < gg * 5) this.time.delayedCall(140, () => { if (m.vivo) { this.golpe(this.h, m); this.danoFisico(m, 1); } });
    }

    defMonstro(m) { return m.d.def * (m.defRedAte > Date.now() ? 1 - m.defRed : 1); }

    // O monstro percebe quem bateu nele
    acordar(m) {
      if (m.d.treino) return;
      if (G.buffs.mestreDisfarces) { delete G.buffs.mestreDisfarces; this.recalcular(); G.ui.log('O disfarce caiu.', 'info'); }
      if (m.disfarcado) this.revelar(m);
      if (!m.fugindo) { m.alvo = this.h; m.voltando = false; }
      if (m.d.chamaAjuda) this.chamarAjuda(m);
    }

    // Dano físico: pode errar e pode ser crítico. Devolve o dano causado (0 se errou).
    danoFisico(m, mult, o = {}) {
      if (!m.vivo) return 0;
      const der = this.der, d = m.d;
      this.acordar(m);
      const crit = Math.random() * 100 < der.crit + (o.crit || 0);
      const acerta = crit || o.sempre || Math.random() * 100 < G.chanceAcerto(der, d) + (o.acerto || 0);
      if (!acerta) { this.numero(m, 'Errou', '#e8e8e8', false); G.som.tocar('errou'); return 0; }
      let dano = der.atk * rand(0.9, 1.1) * mult * (der.elem === 'fogo' ? 1.1 : 1);
      dano = crit ? dano * 1.4 : dano - this.defMonstro(m) * (1 - (o.ignoraDef || 0));
      const feito = this.aplicarDano(m, Math.max(1, Math.round(dano)), crit ? '#ffd23f' : o.cor || (der.elem ? G.ELEMENTOS[der.elem].cor : '#ffffff'), crit);
      if (der.elem === 'gelo' && m.vivo && Math.random() < 0.05) this.congelar(m, 2000);
      const enc = G.buffs.encantarArma;
      if (enc && m.vivo) this.aplicarDano(m, Math.max(1, Math.round(der.matk * enc.lv * 0.05)), '#e0a0ff', false, true);
      return feito;
    }

    // Dano mágico: sempre acerta, a defesa conta pela metade
    danoMagico(m, mult, o = {}) {
      if (!m.vivo) return 0;
      this.acordar(m);
      if (Date.now() < (this.ampAte || 0)) mult *= this.ampMult;
      m.tMagico = Date.now();
      const dano = this.der.matk * rand(0.9, 1.1) * mult - this.defMonstro(m) / 2;
      return this.aplicarDano(m, Math.max(1, Math.round(dano)), o.cor || '#d8c8ff', false, o.sem);
    }

    // Dano sagrado do Guardião: média do ataque e do ataque mágico, nunca erra
    danoSagrado(m, mult) {
      if (!m.vivo) return 0;
      this.acordar(m);
      const dano = ((this.der.atk + this.der.matk) / 2) * rand(0.9, 1.1) * mult - this.defMonstro(m) / 2;
      return this.aplicarDano(m, Math.max(1, Math.round(dano)), '#fff0a0', false);
    }

    danoFixo(m, v) { if (!m.vivo) return 0; this.acordar(m); return this.aplicarDano(m, v, '#ffffff', false); }

    aplicarDano(m, dano, cor, grande, semFaisca) {
      if (!m.vivo) return 0;
      m.hp -= dano;
      this.piscar(m.spr, 0xffffff, m);
      if (!semFaisca) this.faiscas(m, grande ? 6 : 3);
      this.numero(m, dano, cor, grande); // v0.23.2: o dano forte é só maior e de outra cor, sem "!"
      if (!semFaisca) G.som.tocar(grande ? 'critico' : 'acerto');
      this.desenharBarra(m);
      if (this.h.alvo === m) G.ui.alvo(m);
      if (m.hp <= 0) this.matar(m);
      return dano;
    }

    tingirMonstro(m, agora) {
      if (m.piscaAte > agora) return;
      const cor = m.congeladoAte > agora ? 0x9fdfff : m.presoAte > agora ? 0xfff0a0 : m.cegoAte > agora ? 0xd8c8a0 : m.silencioAte > agora ? 0xc8c0ff : m.venenoAte > agora ? 0xb8f090 : m.defRedAte > agora ? 0xffb0a0 : 0;
      if (cor !== (m.tinta || 0)) { m.tinta = cor; if (cor) m.spr.setTint(cor); else m.spr.clearTint(); }
    }

    monstroAtaca(m, t) {
      if (this.morto) return;
      const d = m.d, der = this.der, p = this.p, h = this.h;
      this.golpe(m, h);
      if (!h.alvo && !h.caminho.length && !h.alvoItem && !h.alvoNpc && !h.habPendente) this.mirar(m);
      if (d.area) this.onda(m);
      if (Math.random() * 100 >= G.chanceSofrer(der, d)) { this.numero(h, 'Esquivou', '#9fd8ff', false); G.som.tocar('esquiva'); return; }
      if (m.cegoAte > Date.now() && Math.random() < 0.75) { this.numero(m, 'Errou', '#e8e8e8', false); return; }
      let dano = Math.max(1, randi(d.atk[0], d.atk[1]) - der.def);
      if (m.desarmadoAte > Date.now()) dano = Math.max(1, Math.round(dano * (1 - m.desarme)));
      const gf = G.buffs.guardaFirme;
      if (gf) dano = Math.max(1, Math.round(dano * (1 - gf.lv * 0.03)));
      const mu = G.buffs.muralhaEscudo;
      if (mu) dano = Math.max(1, Math.round(dano * (1 - mu.lv * 0.05)));
      const er = G.buffs.escudoRefletor;
      if (er) dano = Math.max(1, Math.round(dano * (1 - er.lv * 0.02)));
      const eg = G.buffs.escudoGelo;
      if (eg) {
        const abs = Math.min(eg.escudo, dano);
        eg.escudo -= abs; dano -= abs;
        if (Math.random() < 0.3) this.congelar(m, 2000);
        if (eg.escudo <= 0) { delete G.buffs.escudoGelo; G.ui.log('O Escudo de Gelo quebrou.', 'info'); G.ui.atualizar(); }
        if (dano <= 0) { this.numero(h, 'Bloqueou', '#bfefff', false); G.som.tocar('bloqueio'); return; }
      }
      dano = this.absorverFe(dano);
      if (dano <= 0) { this.numero(h, 'Bloqueou', '#c8e0ff', false); G.som.tocar('bloqueio'); return; }
      const ba = G.buffs.barreira;
      if (ba) {
        const abs = Math.min(ba.escudo, dano);
        ba.escudo -= abs; dano -= abs;
        if (ba.escudo <= 0) { delete G.buffs.barreira; G.ui.log('A Barreira Arcana quebrou.', 'info'); G.ui.atualizar(); }
        if (dano <= 0) { this.numero(h, 'Bloqueou', '#c8b8ff', false); G.som.tocar('bloqueio'); return; }
      }
      p.hp = Math.max(0, p.hp - dano);
      G.som.tocar('dor');
      if (Math.random() < 0.35) G.som.voz(m.id, 'ataque', d.chefe);
      this.piscar(h.spr, 0xff7060);
      this.numero(h, dano, '#ff6b5b', false);
      if (this.conj) this.cancelarConj('Interrompido!');
      this.levantar();
      if (d.lentidao && t >= h.lentoAte) { h.lentoAte = t + 3000; this.numero(h, 'Lento', '#b6f08a', false); }
      if (d.empurra && !gf && !mu && p.hp > 0) this.empurrar(h, m, t);
      if (d.veneno && p.hp > 0 && !(h.venenoAte > t) && Math.random() < 0.25) this.envenenarHeroi(m, dano, t);
      const rv = G.buffs.revide;
      if (rv && m.vivo) this.aplicarDano(m, Math.max(1, Math.round(dano * rv.lv * 0.06)), '#ffb070', false, true);
      if (er && m.vivo) this.aplicarDano(m, Math.max(1, Math.round(dano * er.lv * 0.08)), '#fff0a0', false, true);
      G.ui.atualizar();
      if (p.hp <= 0) this.morrer(m);
    }

    empurrar(h, m, t) {
      const dx = h.gx - m.gx, dy = h.gy - m.gy, n = Math.hypot(dx, dy) || 1;
      const nx = Math.round(h.gx + dx / n), ny = Math.round(h.gy + dy / n);
      if (!G.livre(nx, ny)) return;
      h.caminho = [[nx, ny]];
      h.rapidoAte = t + 200;
    }

    matar(m) {
      m.vivo = false;
      G.som.tocar('derrota');
      m.barra.destroy();
      if (this.h.alvo === m) this.mirar(null);
      const d = m.d, p = this.p;
      if (!d.treino) G.som.voz(m.id, 'morte', d.chefe);
      if (d.treino) {
        this.tweens.add({ targets: [m.spr, m.sombra], alpha: 0, duration: 300, onComplete: () => { m.spr.destroy(); m.sombra.destroy(); } });
        this.monstros.splice(this.monstros.indexOf(m), 1);
        if (this.treino) {
          this.treino.restam--;
          if (this.treino.restam <= 0) this.fimTreino(true);
          else G.ui.log(`Alvo acertado! ${this.treino.restam === 1 ? 'Falta 1' : `Faltam ${this.treino.restam}`}.`, 'nivel');
        }
        return;
      }
      if (d.duelo) {
        this.tweens.add({ targets: [m.spr, m.sombra], alpha: 0, duration: 400, onComplete: () => { m.spr.destroy(); m.sombra.destroy(); } });
        this.monstros.splice(this.monstros.indexOf(m), 1);
        G.ui.log('Você venceu o duelo!', 'nivel');
        if (this.treino && this.treino.tipo === 'duelo') this.fimTreino(true);
        return;
      }
      G.ui.log(`Você venceu: ${d.nome}. +${d.xp} XP base, +${d.xpc} XP classe.`, 'xp');
      this.ganharXp(d.xp, d.xpc);
      this.progressoTeste(m);
      G.Miss.matou(this, m);
      G.Conq.abate(this, m);
      G.Eventos.matou(this, m);
      G.ui.atualizarRastro();
      if (d.chefe) {
        p.chefes[m.id] = Date.now() + G.RENASCER_CHEFE;
        if (m.nomeTxt) m.nomeTxt.destroy();
        if (this.chefe === m) this.chefe = null;
        this.cameras.main.shake(450, 0.012);
        this.efeitoNivel('Chefe derrotado!', '#ffd23f');
        G.ui.log(`Você derrotou o chefe ${d.nome}! Ele volta em 1 hora.`, 'nivel');
        for (const [item, q] of d.premio || []) { this.ganharItem(item, q); G.ui.log(`Prêmio do chefe: ${q}× ${G.nomeItem(item)}.`, 'nivel'); }
      }
      const sorte = 1 + this.nivelHab('olhoClinico') * 0.04 + this.der.drop / 100;
      for (const [item, chance] of d.drops) {
        if (Math.random() >= chance * sorte) continue;
        this.soltarItem(item, m.gx + (d.chefe ? rand(-1.2, 1.2) : 0), m.gy + (d.chefe ? rand(-1.2, 1.2) : 0));
        if (G.ITENS[item] && G.ITENS[item].carta) { G.ui.log(`Uma carta caiu! ${G.ITENS[item].nome}!`, 'nivel'); this.efeitoNivel('Carta!', '#ffd23f'); }
        else if (G.EQUIPS[item]) G.ui.log(`Caiu um equipamento: ${G.EQUIPS[item].nome}!`, 'nivel');
      }
      if (d.divide) {
        for (let k = 0; k < 2; k++) {
          const v = G.livreProximo(Math.round(m.gx) + (k ? 1 : -1), Math.round(m.gy), 2);
          if (v) { const f = this.gerarMonstro('gosminha', m.ent, false, v, true); if (f) { f.alvo = this.h; } }
        }
        this.numero(m, 'Dividiu!', '#ffd27a', false);
      }
      this.tweens.add({ targets: m.spr, alpha: 0, scaleY: 0.08 * TX, scaleX: 0.7 * TX, duration: 360, onComplete: () => m.spr.destroy() });
      this.tweens.add({ targets: m.sombra, alpha: 0, duration: 360, onComplete: () => m.sombra.destroy() });
      this.monstros.splice(this.monstros.indexOf(m), 1);
      if (d.chefe) this.salvar();
      else if (!m.temp) this.time.delayedCall(randi(9000, 16000), () => this.gerarMonstro(m.id, m.ent, false));
    }

    morrer(m) {
      if (this.graca() || G.Renasc.milagre(this)) return;
      this.morto = true;
      G.som.tocar('desmaio');
      G.Conq.evento(this, 'queda');
      const h = this.h;
      h.caminho = []; this.mirar(null);
      if (this.conj) this.cancelarConj(null);
      this.modo = null; G.ui.modoHab(null);
      this.levantar(); this.aparecer();
      G.buffs = {}; this.p.esferas = 0; this.recalcular(); this.atualizarVisualHeroi();
      if (this.treino) this.fimTreino(false);
      const te = this.p.teste;
      if (te && te.classe === 'espadachim' && !te.ok && te.conta > 0) { te.conta = 0; G.ui.log('Teste do Espadachim: a contagem recomeçou.', 'perigo'); }
      h.spr.setTint(0x9a9a9a).setAngle(h.spr.flipX ? 80 : -80);
      G.ui.log(`Você foi derrotado por ${m.d.nome}.`, 'perigo');
      G.ui.fecharDialogo();
      G.ui.morte(true);
    }

    // v0.19: monstros venenosos (Escorpião de Cristal): 5 picadas de veneno, uma por segundo
    envenenarHeroi(m, dano, t) {
      const h = this.h, p = this.p, v = Math.max(1, Math.round(dano * 0.1 + this.der.hpMax * 0.02));
      h.venenoAte = t + 5000;
      this.numero(h, 'Envenenado', '#9ae05a', false);
      for (let k = 1; k <= 5; k++) this.time.delayedCall(k * 1000, () => {
        if (this.morto || p.hp <= 0) return;
        p.hp = Math.max(1, p.hp - v);
        this.numero(h, v, '#9ae05a', false);
        G.ui.atualizar();
      });
    }

    reviver() {
      const p = this.p, h = this.h;
      const perda = Math.floor(G.xpBase(p.nivel) * 0.01);
      p.xp = Math.max(0, p.xp - perda);
      p.hp = Math.round(this.der.hpMax * 0.6);
      p.sp = Math.max(p.sp, Math.round(this.der.spMax * 0.5));
      h.spr.clearTint().setAngle(0);
      G.ui.morte(false);
      const r = G.pontoRetorno(p);
      G.som.tocar('reviver');
      G.ui.log(`Você voltou à vida: ${G.nomeRetorno(p)}.`, 'info');
      G.ui.atualizar();
      if (this.m.id !== r.mapa) {
        this.morto = false;
        this.trocarMapa(r.mapa, r.x, r.y);
        return;
      }
      h.gx = r.x; h.gy = r.y; h.caminho = [];
      this.morto = false;
      this.salvar();
    }

    curarTudo() {
      const p = this.p;
      p.hp = this.der.hpMax; p.sp = this.der.spMax;
      const h = this.h, q = G.iso(h.gx, h.gy);
      const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xb0ffd0);
      this.tweens.add({ targets: b, scale: 1.8 * TX, alpha: 0, duration: 800, onComplete: () => b.destroy() });
      G.ui.log('Irmã Clara curou todos os seus ferimentos.', 'info');
      G.ui.atualizar();
    }

    // ---------- progressão ----------
    recalcular() {
      const p = this.p;
      this.der = G.derivados(p, G.buffs);
      this.multPasso = !this.m.def.seguro ? 1 + G.nivelHab(p, 'passoLeve') * 0.04 : 1;
      if (p.hp == null) p.hp = this.der.hpMax;
      if (p.sp == null) p.sp = this.der.spMax;
      p.hp = Math.min(p.hp, this.der.hpMax);
      p.sp = Math.min(p.sp, this.der.spMax);
    }

    ganharXp(base, classe) {
      const p = this.p, mx = G.Eventos.multXp();
      if (mx > 1 && (base || classe)) { base = Math.round(base * mx); classe = Math.round((classe || 0) * mx); G.Eventos.participar(this); }
      p.xp += base;
      let subiu = false;
      while (p.xp >= G.xpBase(p.nivel)) {
        p.xp -= G.xpBase(p.nivel);
        p.nivel++;
        const pts = G.pontosPorNivel(p.nivel);
        p.pontos += pts;
        subiu = true;
        G.ui.log(`Nível de base ${p.nivel}! Você ganhou ${pts} pontos de atributo.`, 'nivel');
      }
      const maxC = G.nivelClasseMax(p);
      if (p.nivelClasse < maxC) {
        p.xpc += classe;
        while (p.nivelClasse < maxC && p.xpc >= G.xpClasse(p.nivelClasse, p.classe)) {
          p.xpc -= G.xpClasse(p.nivelClasse, p.classe);
          p.nivelClasse++;
          p.pontosHab++;
          G.ui.log(`Nível de classe ${p.nivelClasse}! +1 ponto de habilidade.`, 'nivel');
          this.efeitoNivel('Nível de classe!', '#7ff0c4');
        }
        if (p.nivelClasse >= maxC) p.xpc = 0;
        if (G.podeMudarClasse(p)) this.atualizarMarcadoresNpc();
      }
      this.recalcular();
      if (subiu) {
        p.hp = this.der.hpMax; p.sp = this.der.spMax;
        this.efeitoNivel('Nível de base!', '#ffd23f');
        if (p.miss) this.atualizarMarcadoresNpc();
        this.salvar();
      }
      G.ui.atualizar();
    }

    subirAtr(id) {
      const p = this.p, v = p.atr[id], custo = G.custoAtr(v);
      if (p.pontos < custo || v >= G.ATR_MAX) return;
      p.pontos -= custo;
      p.atr[id] = v + 1;
      this.recalcular();
      G.ui.atualizar();
      this.salvar();
    }

    // ---------- habilidades ----------
    nivelHab(id) { return G.nivelHab(this.p, id); }

    alcanceHab(hab) {
      if (hab.alcance === 'arma') return this.der.alcance + 0.05;
      return hab.alcance || 0;
    }

    usarAtalho(i) {
      const ref = this.p.barra[i];
      if (!ref) return;
      if (ref.startsWith('i:')) this.usarItem(ref.slice(2));
      else this.usarHab(ref.slice(2));
    }

    usarHab(id) {
      if (!this.jogando || this.morto || this.trocando) return;
      const hab = G.HABS[id], p = this.p, lv = this.nivelHab(id);
      if (!hab || lv <= 0) { G.ui.log(`Você ainda não aprendeu ${hab ? hab.nome : 'essa habilidade'}.`, 'info'); return; }
      if (hab.tipo === 'passiva') { G.ui.log(`${hab.nome} é passiva: funciona sozinha.`, 'info'); return; }
      if (id === 'sentar') { this.alternarSentar(); return; }
      if (id === 'sumir' && this.h.escondido) { this.aparecer(); return; }
      if (hab.precisaArco && !this.der.arco) { G.ui.log(`${hab.nome} precisa de um arco equipado.`, 'perigo'); return; }
      if (hab.precisaEscudo && !this.der.escudo) { G.ui.log(`${hab.nome} precisa de um escudo equipado.`, 'perigo'); return; }
      if (hab.tipo === 'alterna' && G.buffs[id]) { this.desligar(id); return; }
      if (this.conj) return;
      const agora = Date.now();
      if ((G.recargas[id] || 0) > agora || (G.recargas._g || 0) > agora) return;
      if (p.sp < hab.sp(lv)) { G.ui.log('SP insuficiente.', 'perigo'); this.numero(this.h, 'Sem SP', '#8ac4ff', false); return; }
      if (hab.tipo === 'alvo') {
        const m = this.h.alvo && this.h.alvo.vivo ? this.h.alvo : null;
        if (m) this.prepararHab(id, m, null);
        else { this.modo = { id }; G.ui.modoHab(hab.nome, 'toque num monstro'); }
        return;
      }
      if (hab.tipo === 'area') { this.modo = { id }; G.ui.modoHab(hab.nome, 'toque no chão'); return; }
      this.prepararHab(id, null, null);
    }

    prepararHab(id, alvo, pt) {
      this.levantar();
      if (id !== 'sumir') this.aparecer();
      const h = this.h;
      h.alvoItem = null; h.alvoNpc = null;
      h.habPendente = { id, alvo, pt };
      h.repath = 0;
    }

    iniciarConj(hp) {
      const hab = G.HABS[hp.id], lv = this.nivelHab(hp.id);
      if (this.p.sp < hab.sp(lv)) { G.ui.log('SP insuficiente.', 'perigo'); return; }
      const ms = Math.round(hab.conj(lv) * this.der.conj);
      if (ms > 0) {
        this.conj = Object.assign({ lv, ini: Date.now(), fim: Date.now() + ms }, hp);
        G.som.tocar('conjurar');
        this.numero(this.h, hab.nome, '#e8dcff', false);
        return;
      }
      this.finalizarHab(Object.assign({ lv }, hp));
    }

    atualizarConj() {
      const c = this.conj;
      if (!c) return;
      if (c.alvo && !c.alvo.vivo) { this.cancelarConj(null); return; }
      if (Date.now() >= c.fim) { this.conj = null; this.barraConj.setVisible(false); this.finalizarHab(c); }
    }

    desenharConj(p) {
      const c = this.conj, g = this.barraConj, r = G.clamp((Date.now() - c.ini) / (c.fim - c.ini), 0, 1);
      g.clear().setPosition(p.x, p.y - 72).setVisible(true);
      g.fillStyle(0x2a1d15, 0.9); g.fillRect(-21, 0, 42, 7);
      g.fillStyle(0xb48cff, 1); g.fillRect(-20, 1, 40 * r, 5);
    }

    cancelarConj(texto) {
      this.conj = null;
      this.barraConj.setVisible(false);
      if (texto) this.numero(this.h, texto, '#ffb0a6', false);
    }

    finalizarHab(c) {
      const hab = G.HABS[c.id], p = this.p, custo = hab.sp(c.lv);
      if (p.sp < custo) { G.ui.log('SP insuficiente.', 'perigo'); return; }
      if (c.alvo && !c.alvo.vivo) return;
      p.sp -= custo;
      const agora = Date.now();
      G.recargas[c.id] = agora + hab.recarga;
      G.recargas._g = agora + 300;
      if (!hab.conj(c.lv)) this.numero(this.h, hab.nome, '#fff2b8', false);
      const amp = G.buffs.amplificar;
      if (amp && c.id !== 'amplificar') { this.ampMult = 1 + amp.lv * 0.1; this.ampAte = agora + 4000; delete G.buffs.amplificar; }
      hab.efeito(this, c.lv, c.alvo, c.pt);
      G.som.hab(c.id, hab.tipo);
      const df = G.buffs.duploFeitico;
      if (df && c.alvo && G.DARDOS.includes(c.id) && Math.random() * 100 < df.lv * 10) {
        this.time.delayedCall(380, () => { if (c.alvo.vivo) { this.numero(this.h, 'Duplo Feitiço!', '#d8b0ff', false); hab.efeito(this, c.lv, c.alvo, c.pt); } });
      }
      if (c.id === 'montaria') this.atualizarVisualHeroi();
      if (c.alvo && c.alvo.vivo && hab.id !== 'furtar') {
        // depois da habilidade, continua atacando o mesmo monstro
        this.h.alvo = c.alvo; this.anel.setVisible(true); G.ui.alvo(c.alvo);
        this.h.proxAtaque = Math.max(this.h.proxAtaque, this.time.now + 350);
      }
      G.ui.atualizar();
    }

    // --- ajudantes usados pelas habilidades (classes.js) ---
    monstrosEm(gx, gy, r) { return this.monstros.filter((m) => m.vivo && !m.d.treino && Math.hypot(m.gx - gx, m.gy - gy) <= r); }

    projetil(m, cor, aoChegar, textura) {
      const a = G.iso(this.h.gx, this.h.gy), b = G.iso(m.gx, m.gy);
      const ay = a.y - 30, by = b.y + m.oy - m.spr.displayHeight * 0.45;
      const img = this.add.image(a.x, ay, textura || 'bola').setScale(0.5 * TX).setDepth(1e6 - 2);
      if (textura) img.setRotation(Math.atan2(by - ay, b.x - a.x));
      else img.setTint(cor).setBlendMode(Phaser.BlendModes.ADD);
      const dur = G.clamp(Math.hypot(b.x - a.x, by - ay) * 1.6, 90, 420);
      this.tweens.add({ targets: img, x: b.x, y: by, duration: dur, onComplete: () => { img.destroy(); if (m.vivo) aoChegar(); } });
    }

    flecha(m, aoChegar) { this.projetil(m, 0, aoChegar, 'flecha'); }

    dardos(m, n, cor, mult, o = {}) {
      for (let i = 0; i < n; i++) {
        this.time.delayedCall(i * 110, () => {
          if (!m.vivo) return;
          this.projetil(m, cor, () => {
            this.danoMagico(m, mult, { cor: '#' + cor.toString(16).padStart(6, '0') });
            if (o.congela && m.vivo && Math.random() * 100 < o.congela) this.congelar(m, 3000);
          });
        });
      }
    }

    raio(m, aoChegar) {
      const p = G.iso(m.gx, m.gy);
      const f = this.add.image(p.x, p.y, 'feixe').setOrigin(0.5, 1).setScale(0.5 * TX, 0).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: f, scaleY: 0.5 * TX, duration: 140, onComplete: () => {
        if (m.vivo) aoChegar();
        this.tweens.add({ targets: f, alpha: 0, duration: 300, onComplete: () => f.destroy() });
      } });
    }

    efeitoArea(gx, gy, raio, cor) {
      const p = G.iso(gx, gy);
      const o = this.add.image(p.x, p.y, 'onda').setScale(0.2 * TX).setDepth(-3e4).setTint(cor);
      this.tweens.add({ targets: o, scale: raio * 0.55 * TX, alpha: 0, duration: 420, onComplete: () => o.destroy() });
      this.cameras.main.shake(100, 0.003);
    }

    chuva(pt, raio, vezes, intervalo, cor, cada) {
      const p = G.iso(pt.gx, pt.gy);
      const area = this.add.image(p.x, p.y, 'area').setScale(raio * 0.5 * TX).setDepth(-3e4).setTint(cor).setAlpha(0.75);
      for (let k = 0; k < vezes; k++) {
        this.time.delayedCall(220 + k * intervalo, () => {
          for (let i = 0; i < 6; i++) {
            const q = G.iso(pt.gx + rand(-raio, raio) * 0.8, pt.gy + rand(-raio, raio) * 0.8);
            const s = this.add.image(q.x, q.y - 90, vezes > 1 ? 'faisca' : 'flecha').setScale(0.5 * TX).setDepth(1e6 - 2).setTint(cor);
            if (vezes === 1) s.setRotation(Math.PI / 2).clearTint();
            this.tweens.add({ targets: s, y: q.y, duration: 200, onComplete: () => s.destroy() });
          }
          for (const m of this.monstrosEm(pt.gx, pt.gy, raio)) cada(m);
        });
      }
      this.tweens.add({ targets: area, alpha: 0, delay: 220 + vezes * Math.max(intervalo, 1) , duration: 400, onComplete: () => area.destroy() });
    }

    empurrarMonstro(m, de, casas) {
      if (!m.vivo || m.d.treino || m.d.chefe) return;
      const dx = m.gx - de.gx, dy = m.gy - de.gy, n = Math.hypot(dx, dy) || 1;
      let nx = m.gx, ny = m.gy;
      for (let k = 1; k <= casas; k++) {
        const tx = m.gx + (dx / n) * k, ty = m.gy + (dy / n) * k;
        if (!G.livre(Math.round(tx), Math.round(ty))) break;
        nx = tx; ny = ty;
      }
      m.caminho = [];
      this.tweens.add({ targets: m, gx: nx, gy: ny, duration: 180, ease: 'Quad.easeOut' });
    }

    // ---------- v0.6: ajudantes da 2ª classe ----------
    desligar(id) {
      delete G.buffs[id];
      this.recalcular();
      G.ui.log(id === 'montaria' ? 'Você desceu da montaria.' : `${G.HABS[id].nome} parou.`, 'info');
      if (id === 'montaria') this.atualizarVisualHeroi();
      G.ui.atualizar();
    }

    atordoar(m, ms, texto) {
      if (!m.vivo) return;
      if (m.d.chefe) { this.numero(m, 'Imune', '#fff0a0', false); return; }
      m.presoAte = Date.now() + ms;
      m.caminho = [];
      this.numero(m, texto || 'Tonto!', '#fff0a0', false);
    }

    silenciar(m, lv) {
      if (!m.vivo) return;
      this.acordar(m);
      const chance = (40 + lv * 6) * (m.d.chefe ? 0.5 : 1);
      if (Math.random() * 100 >= chance) { this.numero(m, 'Resistiu', '#e8e8e8', false); return; }
      m.silencioAte = Date.now() + (5 + lv) * 1000;
      this.numero(m, 'Silêncio!', '#c8c0ff', true);
    }

    dissipar(m, lv) {
      if (!m.vivo) return;
      this.raio(m, () => {
        this.danoMagico(m, 0.5 + lv * 0.1, { cor: '#ffffff' });
        if (!m.vivo) return;
        if (m.aviso) {
          m.aviso.tw.stop(); m.aviso.g.destroy(); m.aviso = null;
          m.paradoAte = 0;
          this.numero(m, 'Cancelado!', '#ffffff', true);
        }
        if (m.d.pisao) m.proxPisao = (m.proxPisao || 0) + lv * 1000;
      });
    }

    canalizar(lv) {
      const p = this.p, perda = Math.round(this.der.hpMax * 0.1);
      if (p.hp <= perda) { G.ui.log('Seu HP está baixo demais para Canalizar.', 'perigo'); return; }
      const ganho = Math.round(perda * (0.3 + lv * 0.1));
      p.hp -= perda; p.sp = Math.min(this.der.spMax, p.sp + ganho);
      this.numero(this.h, '-' + perda, '#ff6b5b', false);
      this.time.delayedCall(250, () => this.numero(this.h, '+' + ganho + ' SP', '#8ac4ff', false));
      G.ui.atualizar();
    }

    investida(m, mult) {
      const h = this.h, dx = h.gx - m.gx, dy = h.gy - m.gy, n = Math.hypot(dx, dy) || 1;
      let tx = m.gx + dx / n, ty = m.gy + dy / n;
      if (!G.livre(Math.round(tx), Math.round(ty))) { tx = h.gx; ty = h.gy; }
      h.caminho = [];
      this.tweens.add({
        targets: h, gx: tx, gy: ty, duration: 170, ease: 'Quad.easeIn',
        onComplete: () => {
          if (!m.vivo) return;
          this.golpe(h, m);
          this.faiscas(m, 6);
          if (this.danoFisico(m, mult, { acerto: 20 })) this.empurrarMonstro(m, h, 2);
        },
      });
    }

    arremessoEscudo(m, lv) {
      const esc = this.der.escudo;
      if (!esc) return;
      this.projetil(m, 0, () => {
        const v = Math.round(this.der.atk * (0.6 + lv * 0.1) + esc.defTotal * lv * 3);
        if (this.danoFixo(m, v) && m.vivo && Math.random() * 100 < 20 + lv * 5) this.atordoar(m, 2000);
      }, esc.id);
    }

    meteoro(pt, mult) {
      const p = G.iso(pt.gx, pt.gy);
      const area = this.add.image(p.x, p.y, 'area').setScale(1.5 * TX).setDepth(-3e4).setTint(0xff5a2a).setAlpha(0.8);
      const b = this.add.image(p.x + 160, p.y - 360, 'brilho').setScale(1.2 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff7a3a);
      this.tweens.add({
        targets: b, x: p.x, y: p.y - 10, duration: 520, ease: 'Quad.easeIn',
        onComplete: () => {
          b.destroy();
          this.tweens.add({ targets: area, alpha: 0, duration: 500, onComplete: () => area.destroy() });
          this.efeitoArea(pt.gx, pt.gy, 5.5, 0xff8a3a);
          this.cameras.main.shake(350, 0.012);
          for (const m of this.monstrosEm(pt.gx, pt.gy, 3)) this.danoMagico(m, mult, { cor: '#ffb070' });
        },
      });
    }

    // Armadilhas do Caçador (até 3 no chão, somem em 60 s)
    porArmadilha(tipo, pt, lv) {
      if (this.armadilhas.length >= 3) this.armadilhas.shift().img.destroy();
      const p = G.iso(pt.gx, pt.gy);
      const img = this.add.image(p.x, p.y, tipo === 'laco' ? 'laco' : 'armadilha').setScale(0.5 * TX).setDepth(-3.5e4);
      this.armadilhas.push({ tipo, gx: pt.gx, gy: pt.gy, lv, img, ate: Date.now() + 60000 });
    }

    verificarArmadilhas() {
      const agora = Date.now(), der = this.der;
      for (let i = this.armadilhas.length - 1; i >= 0; i--) {
        const a = this.armadilhas[i];
        if (a.ate <= agora) { a.img.destroy(); this.armadilhas.splice(i, 1); continue; }
        const m = this.monstros.find((o) => o.vivo && !o.d.treino && Math.hypot(o.gx - a.gx, o.gy - a.gy) < 0.9);
        if (!m) continue;
        a.img.destroy(); this.armadilhas.splice(i, 1);
        if (a.tipo === 'laco') { this.acordar(m); this.atordoar(m, a.lv * 1200, 'Preso!'); continue; }
        this.efeitoArea(a.gx, a.gy, 2, 0xff9a3a);
        const v = Math.round((der.atrEf.des * 2 + der.atrEf.int) * (1 + a.lv * 0.25));
        for (const o of this.monstrosEm(a.gx, a.gy, 1.6)) this.danoFixo(o, v);
      }
    }

    // Companheiro do Caçador (falcão, coruja ou corvo): voa junto e ataca
    // ---------- bichinho de estimação (v0.12) ----------
    atualizarPet(soNome) {
      const pet = this.p.pet;
      if (soNome && this.petE) { this.petE.nome.setText(pet.nome); return; }
      if (this.petE) { for (const o of [this.petE.spr, this.petE.sombra, this.petE.nome]) o.destroy(); if (this.petE.balao) this.petE.balao.destroy(); this.petE = null; }
      if (!pet) return;
      const d = G.MONSTROS[pet.tipo];
      const e = (this.petE = this.ent(pet.tipo, this.h.gx + 0.8, this.h.gy + 0.8, d.sombra * 0.7, d.ori));
      e.spr.setScale(0.36 * TX); e.vel = 3.6; e.repath = 0;
      e.nome = this.add.text(0, 0, pet.nome, { fontFamily: FONTE, fontSize: '11px', fontStyle: '800', color: '#ffd9f0', stroke: '#2a1d15', strokeThickness: 3, resolution: 2 }).setOrigin(0.5, 0).setDepth(9e5 - 2);
      this.sync(e);
    }

    moverPet(t, dt) {
      const e = this.petE, h = this.h;
      const d = Math.hypot(h.gx - e.gx, h.gy - e.gy);
      if (d > 14) { e.gx = h.gx + 0.8; e.gy = h.gy + 0.8; e.caminho = []; }
      else if (d > 1.8) {
        e.repath -= dt;
        if (e.repath <= 0 || !e.caminho.length) { e.repath = 0.5; e.caminho = G.caminho(e.gx, e.gy, h.gx, h.gy).slice(0, -1); }
        this.mover(e, dt, d > 5 ? 1.6 : 1);
      } else e.caminho = [];
      e.oy = e.caminho.length ? -Math.abs(Math.sin(t / 110)) * 4 : 0;
      const p = this.sync(e);
      e.spr.setScale(0.36 * TX);
      e.nome.setPosition(p.x, p.y + 4);
      if (e.balao) e.balao.setPosition(p.x, p.y - e.spr.displayHeight - 10);
    }

    balaoPet(txt) {
      const e = this.petE;
      if (!e) return;
      if (e.balao) e.balao.destroy();
      e.balao = this.add.text(e.spr.x, e.spr.y - e.spr.displayHeight - 10, txt, { fontFamily: FONTE, fontSize: '20px', fontStyle: '900', color: txt === '♥' ? '#ff5a8a' : txt === '!' ? '#5ab0ff' : '#ffffff', stroke: '#2a1d15', strokeThickness: 4, resolution: 2 }).setOrigin(0.5).setDepth(1e6);
      const b = e.balao;
      this.time.delayedCall(1800, () => { if (b.active) b.destroy(); if (e.balao === b) e.balao = null; });
    }

    // Usar um item de domar no monstro mirado
    tentarDomar(id) {
      const p = this.p, item = G.ITENS[id], alvo = this.h.alvo, nome = G.MONSTROS[item.domar].nome;
      if (!alvo || !alvo.vivo || alvo.id !== item.domar) { G.ui.log(`Toque num ${nome} primeiro (de preferência bem machucado) e depois use o ${item.nome}.`, 'info'); return; }
      if (Math.hypot(alvo.gx - this.h.gx, alvo.gy - this.h.gy) > 6) { G.ui.log(`Chegue mais perto do ${nome}.`, 'info'); return; }
      const chance = G.chanceDomar(alvo);
      p.inv[id]--; if (p.inv[id] <= 0) delete p.inv[id];
      this.cdItem = this.time.now + 800;
      if (Math.random() * 100 < chance) {
        alvo.vivo = false;
        for (const o of [alvo.spr, alvo.sombra, alvo.barra]) o.destroy();
        this.monstros.splice(this.monstros.indexOf(alvo), 1);
        this.mirar(null);
        p.ovos.push(G.novoPet(item.domar));
        this.efeitoNivel('Domado!', '#ff8ad2');
        G.ui.log(`Deu certo (${chance}% de chance)! Você ganhou um Ovo de ${G.PETS[item.domar].nome}. Abra "Meus bichinhos" (tecla P, ou na Mochila) para chocar.`, 'nivel');
        if (alvo.nomeTxt) alvo.nomeTxt.destroy();
        if (!alvo.temp) this.time.delayedCall(randi(9000, 16000), () => this.gerarMonstro(alvo.id, alvo.ent, false));
      } else {
        G.ui.log(`O ${nome} recusou o ${item.nome} (chance era ${chance}%). Machuque mais ele e tente de novo.`, 'perigo');
        this.numero(alvo, 'Recusou!', '#ffb0d0', false);
      }
      this.salvar(); G.ui.atualizar();
    }

    atualizarAve() {
      const tem = G.familia(this.p.classe).includes('cacador') && this.nivelHab('falcao') > 0;
      const tex = 'ave' + this.p.companheiro[0].toUpperCase() + this.p.companheiro.slice(1);
      if (this.ave && (!tem || this.ave.tex !== tex)) { this.ave.spr.destroy(); this.ave.sombra.destroy(); this.ave = null; }
      if (tem && !this.ave) {
        this.ave = this.ent(tex, this.h.gx - 0.7, this.h.gy - 0.7, 0.4, 0.5);
        this.ave.tex = tex; this.ave.vel = 6;
      }
    }

    moverAve(t) {
      const a = this.ave, h = this.h;
      const tx = h.gx - 0.7, ty = h.gy - 0.7, dx = tx - a.gx, dy = ty - a.gy, d = Math.hypot(dx, dy);
      if (d > 0.05) { const k = Math.min(1, 0.12 + d * 0.05); a.gx += dx * k; a.gy += dy * k; this.virar(a, dx - dy); }
      a.oy = -48 + Math.sin(t / 260) * 4;
      this.sync(a);
    }

    ataqueAve(m, mult) {
      const s = this.der.atrEf, v = Math.round((s.des * 3 + s.agi + s.int) * mult);
      const a = this.ave;
      if (!a) { this.danoFixo(m, v); return; }
      a.ocupada = true;
      this.tweens.add({
        targets: a, gx: m.gx, gy: m.gy, oy: -14, duration: 220, ease: 'Quad.easeIn', onUpdate: () => this.sync(a),
        onComplete: () => {
          if (m.vivo) { this.danoFixo(m, v); this.faiscas(m, 4); }
          this.tweens.add({ targets: a, gx: this.h.gx - 0.7, gy: this.h.gy - 0.7, oy: -48, duration: 320, onUpdate: () => this.sync(a), onComplete: () => { a.ocupada = false; } });
        },
      });
    }

    // Canções do Bardo: só uma por vez, gastam SP enquanto tocam
    tocar(id, lv) {
      for (const c of G.CANCOES) if (c !== id && G.buffs[c]) delete G.buffs[c];
      this.buff(id, lv, Infinity);
      G.ui.log(`Tocando: ${G.HABS[id].nome}.`, 'info');
    }

    tickCancoes(dt) {
      const ativa = G.CANCOES.find((c) => G.buffs[c]);
      if (!ativa) return;
      this.tSom += dt; this.tDrena += dt;
      if (this.tSom > 0.7) {
        this.tSom = 0;
        const q = G.iso(this.h.gx, this.h.gy);
        const n = this.add.image(q.x + rand(-14, 14), q.y - 50, 'nota').setScale(0.5 * TX).setDepth(1e6 - 2).setTint(Phaser.Display.Color.HexStringToColor(G.HABS[ativa].cor).color);
        this.tweens.add({ targets: n, y: n.y - 34, x: n.x + rand(-12, 12), alpha: 0, duration: 1100, onComplete: () => n.destroy() });
      }
      if (this.tDrena >= 5) {
        this.tDrena = 0;
        const custo = G.HABS[ativa].drena;
        if (this.p.sp < custo) { this.desligar(ativa); G.ui.log('Seu SP acabou e a música parou.', 'perigo'); return; }
        this.p.sp -= custo;
        G.ui.atualizar();
      }
    }

    // ---------- v0.7: Sacerdote, Monge, Lâmina Oculta, Trapaceiro ----------
    absorverFe(dano) {
      const ef = G.buffs.escudoFe;
      if (!ef || dano <= 0) return dano;
      const abs = Math.min(ef.escudo, dano);
      ef.escudo -= abs;
      if (ef.escudo <= 0) { delete G.buffs.escudoFe; G.ui.log('O Escudo da Fé se apagou.', 'info'); G.ui.atualizar(); }
      return dano - abs;
    }

    // Graça Divina: ao cair, levanta na hora (uma vez a cada 5 minutos)
    graca() {
      const lv = this.nivelHab('gracaDivina'), agora = Date.now();
      if (!lv || (G.recargas.gracaDivina || 0) > agora) return false;
      G.recargas.gracaDivina = agora + G.GRACA_RECARGA;
      this.p.hp = Math.max(1, Math.round(this.der.hpMax * (0.1 + lv * 0.04)));
      this.efeitoNivel('Graça Divina!', '#ffffff');
      this.cameras.main.flash(250, 255, 255, 230);
      G.ui.log('A Graça Divina levantou você! Ela volta a funcionar em 5 minutos.', 'nivel');
      G.ui.atualizar();
      return true;
    }

    // Áreas no chão que fazem efeito a cada segundo (Santuário, Nuvem Venenosa)
    criarZona(gx, gy, r, ms, cor, cada) {
      const q = G.iso(gx, gy);
      const g = this.add.ellipse(q.x, q.y, r * 2 * 32 * 1.42, r * 2 * 16 * 1.42, cor, 0.28).setStrokeStyle(2, cor, 0.8).setDepth(q.y - 40);
      this.tweens.add({ targets: g, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
      const z = { gx, gy, r, ate: Date.now() + ms, prox: Date.now() + 300, cada, g };
      this.zonas.push(z);
      return z;
    }

    tickZonas() {
      const agora = Date.now();
      for (let i = this.zonas.length - 1; i >= 0; i--) {
        const z = this.zonas[i];
        if (agora >= z.ate) { z.g.destroy(); this.zonas.splice(i, 1); continue; }
        if (agora >= z.prox) { z.prox += 1000; z.cada(z); }
      }
    }

    limparZonas() { for (const z of this.zonas) z.g.destroy(); this.zonas = []; }

    santuario(lv) {
      const cura = Math.max(1, Math.round(G.valorCura(lv, this.p, this.der) * 0.3));
      this.criarZona(this.h.gx, this.h.gy, 2.5, 10000, 0xfff0a0, (z) => {
        if (Math.hypot(this.h.gx - z.gx, this.h.gy - z.gy) <= z.r && this.p.hp < this.der.hpMax) this.curar(cura);
        for (const m of this.monstrosEm(z.gx, z.gy, z.r)) this.danoSagrado(m, 0.3 + lv * 0.06);
      });
    }

    nuvemVenenosa(pt, lv) {
      this.criarZona(pt.gx, pt.gy, 2.5, 8000, 0x8ad04a, (z) => {
        for (const m of this.monstrosEm(z.gx, z.gy, z.r)) {
          if (!(m.venenoAte > Date.now())) this.envenenar(m);
          this.danoFisico(m, 0.2 + lv * 0.06, { sempre: true, cor: '#b6f08a' });
        }
      });
    }

    // Esferas do Monge
    ganharEsfera(max) {
      const p = this.p;
      if ((p.esferas || 0) >= max) { this.numero(this.h, 'Esferas no máximo', '#ffd27a', false); return; }
      p.esferas = (p.esferas || 0) + 1;
      this.recalcular();
    }

    desenharEsferas(t, q) {
      const n = this.p.esferas || 0;
      if (!this.gEsferas) this.gEsferas = this.add.graphics().setDepth(1e6 - 3);
      const g = this.gEsferas;
      g.clear();
      if (!n || this.morto) return;
      for (let i = 0; i < n; i++) {
        const a = t / 500 + (i * Math.PI * 2) / n;
        const x = q.x + Math.cos(a) * 18, y = q.y - 26 + Math.sin(a) * 8;
        g.fillStyle(0xffb040, 0.35); g.fillCircle(x, y, 5);
        g.fillStyle(0xfff0a0, 1); g.fillCircle(x, y, 2.6);
      }
    }

    tickMeditacao(dt) {
      const lv = this.nivelHab('meditacao'), max = G.maxEsferas(this);
      if (!lv || !max || !this.h.sentado) { this.tMedita = 0; return; }
      this.tMedita = (this.tMedita || 0) + dt;
      if (this.tMedita >= 6 - lv) { this.tMedita = 0; if ((this.p.esferas || 0) < max) { this.ganharEsfera(max); this.numero(this.h, '+1 esfera', '#ffd27a', false); G.ui.atualizar(); } }
    }

    palmaExplosiva(m, lv) {
      const n = this.p.esferas || 0;
      if (!n) { this.numero(this.h, 'Sem esferas', '#ffd27a', false); G.ui.log('A Palma Explosiva precisa de pelo menos 1 esfera.', 'info'); return; }
      this.p.esferas = 0; this.recalcular();
      this.golpe(this.h, m);
      this.efeitoArea(m.gx, m.gy, 1.2, 0xffa040);
      this.cameras.main.shake(150, 0.004 + n * 0.001);
      this.danoFisico(m, 1.5 + n * (0.8 + lv * 0.1), { ignoraDef: 0.3, sempre: true, cor: '#ffb040' });
    }

    // Salta até o monstro (do lado, ou atrás dele)
    saltar(m, atras) {
      const h = this.h;
      let dx = m.gx - h.gx, dy = m.gy - h.gy;
      const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      const lado = atras ? 1 : -1;
      const v = G.livreProximo(Math.round(m.gx + dx * lado), Math.round(m.gy + dy * lado), 2);
      if (!v) return;
      const q0 = G.iso(h.gx, h.gy);
      const rastro = this.add.image(q0.x, q0.y - 26, 'brilho').setScale(0.6 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(atras ? 0x8a7ad0 : 0x9ad0ff);
      this.tweens.add({ targets: rastro, alpha: 0, scale: 1.4 * TX, duration: 400, onComplete: () => rastro.destroy() });
      h.gx = v.x; h.gy = v.y; h.caminho = [];
      this.sync(h);
      this.virarPara(h, m);
    }

    roubarMoedas(m, lv) {
      if (!m.vivo) return;
      this.acordar(m);
      if (m.roubado) { this.numero(m, 'Bolso vazio', '#e8e8e8', false); return; }
      if (Math.random() * 100 >= 40 + lv * 4) { this.numero(m, 'Falhou', '#e8e8e8', false); return; }
      m.roubado = true;
      const q = Math.max(1, Math.round(m.d.nivel * lv * 4 * (0.5 + Math.random() * 0.5)));
      this.p.dinheiro += q;
      this.numero(m, `+${q} moedas`, '#ffd23f', false);
      G.ui.log(`Você roubou ${q} moedas.`, 'item');
    }

    cegar(m, ms) {
      if (!m.vivo) return;
      this.acordar(m);
      if (m.d.chefe) { this.numero(m, 'Imune', '#e8e8e8', false); return; }
      m.cegoAte = Date.now() + ms;
      this.numero(m, 'Cego!', '#d8c08a', false);
      this.faiscas(m, 5);
    }

    desarmar(m, lv) {
      if (!m.vivo) return;
      this.acordar(m);
      m.desarme = 0.3 + lv * 0.03; m.desarmadoAte = Date.now() + (10 + lv) * 1000;
      this.numero(m, 'Desarmado!', '#c8d0da', false);
    }

    tocarAltar() {
      const p = this.p, te = p.teste;
      if (!te || te.classe !== 'sacerdote' || te.ok) return;
      te.feitos = te.feitos || {};
      te.feitos[this.m.id] = 1;
      const n = Object.keys(te.feitos).length;
      this.efeitoNivel(`Altar ${n} de 4`, '#fff0a0');
      if (n >= 4) this.passouTeste();
      else { G.ui.log(`Peregrinação: ${n} de 4 altares.`, 'nivel'); this.atualizarMarcadoresNpc(); this.salvar(); }
    }

    // ---------- v0.8: fabricação (Forjador e Alquimista) ----------
    // Devolve '' se dá para fabricar, ou o motivo
    motivoFab(tipo, r, elem) {
      const p = this.p, lv = this.nivelHab(tipo === 'forja' ? 'forjarArmas' : 'prepararPocoes');
      if (lv < r.nivel) return `Precisa do nível ${r.nivel} na habilidade.`;
      if (r.hab && !this.nivelHab(r.hab)) return `Precisa da habilidade ${G.HABS[r.hab].nome}.`;
      for (const k in r.mats) if ((p.inv[k] || 0) < r.mats[k]) return 'Faltam materiais.';
      if (elem) {
        const el = G.ELEMENTOS[elem];
        if (this.nivelHab('forjaElemental') < el.nivel) return `Precisa de Forja Elemental nível ${el.nivel}.`;
        if ((p.inv[el.mat] || 0) < (r.mats[el.mat] || 0) + 1) return `Falta 1 ${G.nomeItem(el.mat)} para o elemento.`;
      }
      return '';
    }

    fabricar(tipo, idx, elem) {
      const p = this.p, r = G.RECEITAS[tipo][idx];
      if (!r || this.motivoFab(tipo, r, elem)) return null;
      const gasto = Object.assign({}, r.mats);
      if (elem) gasto[G.ELEMENTOS[elem].mat] = (gasto[G.ELEMENTOS[elem].mat] || 0) + 1;
      for (const k in gasto) { p.inv[k] -= gasto[k]; if (p.inv[k] <= 0) delete p.inv[k]; }
      const ok = Math.random() * 100 < G.chanceFab(tipo, p, this.der);
      this.efeitoFab(ok, tipo === 'forja');
      if (!ok) {
        G.ui.log(tipo === 'forja' ? 'A forja falhou! O metal rachou e os materiais se perderam.' : 'O preparo falhou! A mistura virou fumaça e os materiais se perderam.', 'perigo');
      } else if (tipo === 'forja') {
        const e = G.novaPeca(p, r.id);
        if (elem) e.elem = elem;
        const fm = this.nivelHab('forjaMestra');
        if (Math.random() < G.CHANCE_BEM_FEITA + fm * 0.04) e.bem = p.nome;
        if (fm && G.EQUIPS[r.id].enc && Math.random() * 100 < fm * 4) { e.encExtra = 1; G.ui.log('Forja Mestra: a arma ganhou um encaixe a mais!', 'nivel'); }
        G.ui.log(`Você forjou: ${G.nomePeca(e)}!${e.bem ? ' Saiu Bem-feita!' : ''}`, 'nivel');
        if (e.bem) this.efeitoNivel('Bem-feita!', '#ffd23f');
      } else {
        this.ganharItem(r.id, 1);
        G.ui.log(`Você preparou: ${G.nomeItem(r.id)}.`, 'item');
      }
      if (ok) G.Conq.evento(this, 'fabricar');
      G.ui.atualizar();
      this.salvar();
      return ok;
    }

    efeitoFab(ok, forja = true) {
      G.som.tocar(forja ? (ok ? 'forja' : 'forjaFalha') : ok ? 'pocao' : 'pocaoFalha'); // v0.21.3
      const q = G.iso(this.h.gx, this.h.gy);
      this.golpe(this.h, { gx: this.h.gx + 0.5, gy: this.h.gy });
      const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(ok ? 0xffe080 : 0x8a8a8a);
      this.tweens.add({ targets: b, scale: (ok ? 1.8 : 1) * TX, alpha: 0, duration: 700, onComplete: () => b.destroy() });
      if (ok) this.faiscas(this.h, 6);
      else this.cameras.main.shake(150, 0.004);
    }

    // Planta Aliada do Alquimista
    plantar(lv) {
      if (this.planta) this.tirarPlanta();
      const v = G.livreProximo(Math.round(this.h.gx + 1), Math.round(this.h.gy), 2) || { x: Math.round(this.h.gx), y: Math.round(this.h.gy) };
      const e = this.ent('florCarnivora', v.x, v.y, 0.8, 0.9);
      e.spr.setScale(0.1 * TX);
      this.tweens.add({ targets: e.spr, scale: 0.5 * TX, duration: 400, ease: 'Back.easeOut' });
      this.planta = { e, lv, ate: Date.now() + 30000, prox: Date.now() + 800 };
      G.ui.log('Uma flor carnívora brotou do seu lado!', 'info');
    }

    tickPlanta() {
      const pl = this.planta, agora = Date.now();
      if (agora >= pl.ate) { this.tirarPlanta(); return; }
      if (agora < pl.prox) return;
      const alvos = this.monstrosEm(pl.e.gx, pl.e.gy, 4);
      if (!alvos.length) return;
      pl.prox = agora + 1100;
      const m = alvos.sort((a, b) => dist(a, pl.e) - dist(b, pl.e))[0];
      this.virarPara(pl.e, m);
      this.tweens.add({ targets: pl.e.spr, scaleX: 0.62 * TX, scaleY: 0.42 * TX, duration: 110, yoyo: true });
      this.acordar(m);
      this.aplicarDano(m, Math.max(1, Math.round(this.der.atk * (0.6 + pl.lv * 0.15) * rand(0.9, 1.1) - this.defMonstro(m) / 2)), '#b6f08a', false);
    }

    tirarPlanta() {
      const e = this.planta.e;
      this.planta = null;
      this.tweens.add({ targets: [e.spr, e.sombra], alpha: 0, duration: 300, onComplete: () => { e.spr.destroy(); e.sombra.destroy(); } });
    }

    congelar(m, ms) {
      if (m.d.chefe) { this.numero(m, 'Imune', '#bfefff', false); return; }
      m.congeladoAte = Date.now() + ms;
      m.caminho = [];
      this.numero(m, 'Congelou!', '#bfefff', false);
    }

    envenenar(m) {
      if (!m.vivo) return;
      const agora = Date.now();
      if (!(m.venenoAte > agora)) m.proxVeneno = agora + 1000;
      m.venenoAte = agora + 8000;
      this.numero(m, 'Envenenado', '#9be36a', false);
    }

    provocar(m, lv) {
      if (!m.vivo) return;
      m.defRed = lv * 0.05; m.defRedAte = Date.now() + 12000;
      this.acordar(m);
      this.numero(m, 'Desafio!', '#ff9a7a', false);
    }

    furtar(m, lv) {
      if (!m.vivo) return;
      this.acordar(m);
      const furtaveis = m.d.drops.filter(([i]) => G.ITENS[i] && !G.ITENS[i].carta);
      if (m.furtado || !furtaveis.length) { this.numero(m, 'Nada', '#e8e8e8', false); G.ui.log('Não há mais nada para furtar deste monstro.', 'info'); return; }
      const ml = this.nivelHab('maosLeves');
      const chance = 10 + lv * 6 + ml * 3 + (this.der.atrEf.des - m.d.nivel) / 2;
      if (Math.random() * 100 >= chance) { this.numero(m, 'Falhou', '#e8e8e8', false); return; }
      m.furtado = true;
      const te = this.p.teste;
      if (te && te.classe === 'trapaceiro' && !this.p.inv.bolsaBento && m.id === 'corvo' && Math.random() < 0.4) {
        this.ganharItem('bolsaBento', 1);
        this.numero(m, 'A bolsa!', '#ffd23f', true);
        G.ui.log('Você achou a Bolsa do Seu Bento! Leve para Dona Mirela, em Valdora.', 'nivel');
        this.atualizarMarcadoresNpc(); this.salvar();
        return;
      }
      if (ml && Math.random() * 100 < ml * 5) { const q = m.d.nivel * (2 + Math.floor(Math.random() * 4)); this.p.dinheiro += q; G.ui.log(`Junto veio um punhado de moedas: +${q}.`, 'item'); }
      const [id] = furtaveis[Math.floor(Math.random() * furtaveis.length)];
      this.ganharItem(id, 1);
      this.numero(m, 'Furtou!', '#ffd23f', false);
      G.ui.log(`Você furtou: ${G.nomeItem(id)}.`, 'item');
    }

    revelarPerto(r) {
      for (const m of this.monstros) if (m.vivo && m.disfarcado && dist(m, this.h) <= r) this.revelar(m);
    }

    curar(qtd) {
      const p = this.p;
      p.hp = Math.min(this.der.hpMax, p.hp + qtd);
      this.numero(this.h, '+' + qtd, '#7dff8a', false);
      const q = G.iso(this.h.gx, this.h.gy);
      const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xb0ffd0);
      this.tweens.add({ targets: b, scale: 1.3 * TX, alpha: 0, duration: 600, onComplete: () => b.destroy() });
      G.ui.atualizar();
    }

    purificar() {
      this.h.lentoAte = 0;
      this.numero(this.h, 'Purificado', '#c8fff0', false);
    }

    buff(id, lv, ms, extra) {
      G.buffs[id] = Object.assign({ lv, ate: Date.now() + ms }, extra || {});
      this.recalcular();
      const q = G.iso(this.h.gx, this.h.gy);
      const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0a0);
      this.tweens.add({ targets: b, scale: 1.6 * TX, alpha: 0, duration: 700, onComplete: () => b.destroy() });
      G.ui.atualizar();
    }

    verificarBuffs() {
      const agora = Date.now();
      let mudou = false;
      for (const id in G.buffs) {
        if (G.buffs[id].ate <= agora) { delete G.buffs[id]; mudou = true; G.ui.log(`${G.HABS[id].nome} acabou.`, 'info'); }
      }
      if (mudou) { this.recalcular(); G.ui.atualizar(); }
      G.ui.buffs();
    }

    alternarSentar() {
      const h = this.h;
      if (h.sentado) { this.levantar(); return; }
      if (h.alvo) this.mirar(null);
      h.caminho = []; h.habPendente = null;
      h.sentado = true;
      h.spr.setScale(0.5 * TX, 0.4 * TX);
      G.ui.log('Você se sentou. A recuperação de HP e SP fica 2× mais rápida.', 'info');
    }

    levantar() {
      const h = this.h;
      if (!h || !h.sentado) return;
      h.sentado = false;
      h.spr.setScale(0.5 * TX);
    }

    esconder(ms) {
      const h = this.h;
      if (h.alvo) this.mirar(null);
      h.caminho = [];
      h.escondido = true; h.escondidoAte = Date.now() + ms;
      h.spr.setAlpha(0.3); h.sombra.setAlpha(0.3); this.nomeTxt.setAlpha(0.4);
      for (const m of this.monstros) if (m.alvo === h) { m.alvo = null; m.voltando = true; m.caminho = G.caminho(m.gx, m.gy, m.casa.x, m.casa.y, 900); }
    }

    aparecer() {
      const h = this.h;
      if (!h || !h.escondido) return;
      h.escondido = false;
      h.spr.setAlpha(1); h.sombra.setAlpha(1); this.nomeTxt.setAlpha(1);
      G.recargas.sumir = Date.now() + G.HABS.sumir.recarga;
    }

    aprenderHab(id) {
      const p = this.p, motivo = G.podeAprender(p, id);
      if (motivo) { G.ui.log(motivo, 'info'); return; }
      const hab = G.HABS[id];
      p.hab[id] = (p.hab[id] || 0) + 1;
      p.pontosHab--;
      if (p.hab[id] === 1 && hab.tipo !== 'passiva') this.porNaBarraLivre('h:' + id);
      if (id === 'basicas' && p.hab.basicas === 3) { G.ui.log('Você aprendeu a Sentar!', 'nivel'); this.porNaBarraLivre('h:sentar'); }
      if (id === 'basicas' && p.hab.basicas === 9) { G.ui.log('Habilidades Básicas no máximo! No nível de classe 10, fale com um mestre na praça.', 'nivel'); this.atualizarMarcadoresNpc(); }
      if (id === 'carrinho' && p.hab.carrinho === 1) this.atualizarCarrinho();
      if (id === 'falcao' && p.hab.falcao === 1) this.atualizarAve();
      this.recalcular();
      G.ui.atualizar();
      this.salvar();
    }

    aprenderGanha(id) {
      this.p.hab[id] = 1;
      G.ui.log(`Você aprendeu ${G.HABS[id].nome}!`, 'nivel');
      this.porNaBarraLivre('h:' + id);
    }

    porNaBarraLivre(ref) {
      const b = this.p.barra;
      if (b.includes(ref)) return;
      const i = b.indexOf(null);
      if (i >= 0) b[i] = ref;
      G.ui.atualizar();
    }

    // ---------- carrinho do Feirante ----------
    atualizarCarrinho() {
      const tem = G.familia(this.p.classe).includes('feirante') && this.nivelHab('carrinho') > 0;
      if (tem && !this.carro) {
        this.carro = this.ent('carrinho', this.h.gx - 0.8, this.h.gy, 0.8, 0.85);
      } else if (!tem && this.carro) {
        this.carro.spr.destroy(); this.carro.sombra.destroy(); this.carro = null;
      }
    }

    moverCarrinho() {
      const c = this.carro, h = this.h;
      const dx = h.gx - c.gx, dy = h.gy - c.gy, d = Math.hypot(dx, dy);
      if (d > 0.85) {
        c.gx += (dx / d) * (d - 0.85); c.gy += (dy / d) * (d - 0.85);
        this.virar(c, dx - dy);
        c.oy = -Math.abs(Math.sin(this.time.now / 60)) * 1.5;
      } else c.oy = 0;
      this.sync(c);
    }

    // ---------- testes de classe ----------
    comecarTeste(id) {
      const p = this.p;
      if (this.treino) this.fimTreino(false, true);
      p.teste = { classe: id, conta: 0, ok: false, feitos: {} };
      G.ui.log(`Teste de ${G.CLASSES[id].nome}: ${G.CLASSES[id].teste.texto}`, 'nivel');
      this.atualizarMarcadoresNpc();
      this.salvar();
    }

    passouTeste() {
      const te = this.p.teste, c = G.CLASSES[te.classe];
      te.ok = true;
      G.ui.log(`Teste completo! Volte para ${G.NPCS[c.mestre].nome} em Valdora.`, 'nivel');
      this.efeitoNivel('Teste completo!', '#ffd23f');
      this.atualizarMarcadoresNpc();
      this.salvar();
    }

    progressoTeste(m) {
      const te = this.p.teste;
      if (!te || te.ok) return;
      const t = G.CLASSES[te.classe].teste;
      if (t.tipo === 'magia3' && m.tMagico && Date.now() - m.tMagico < 600) {
        const agora = Date.now();
        te.janela = (te.janela || []).filter((x) => agora - x < 5000);
        te.janela.push(agora);
        if (te.janela.length >= t.meta) this.passouTeste();
        else G.ui.log(`Teste do Arcanjo: ${te.janela.length} de ${t.meta} com a mesma magia.`, 'nivel');
        return;
      }
      if (t.tipo === 'semPocao' || (t.tipo === 'matar' && m.id === t.monstro)
        || (t.tipo === 'semArma' && !G.equipado(this.p, 'arma')) || (t.tipo === 'emboscada' && m.emboscado)) {
        te.conta = (te.conta || 0) + 1;
        if (te.conta >= t.meta) this.passouTeste();
        else G.ui.log(`Teste de ${G.CLASSES[te.classe].nome}: ${te.conta} de ${t.meta}.`, 'nivel');
      }
    }

    entregarTeste(t) {
      const inv = this.p.inv;
      if (t.tipo === 'entregar') { inv[t.item] -= t.meta; if (inv[t.item] <= 0) delete inv[t.item]; return; }
      if (t.itens) {
        for (const k in t.itens) { inv[k] -= t.itens[k]; if (inv[k] <= 0) delete inv[k]; }
        if (t.tipo === 'forja') {
          const e = G.novaPeca(this.p, 'espadaPedra');
          e.bem = this.p.nome;
          this.efeitoFab(true);
          G.ui.log(`Você forjou a sua primeira peça: ${G.nomePeca(e)}! Guarde de lembrança, ou venda.`, 'nivel');
        }
        if (t.tipo === 'frascos') {
          this.ganharItem('pocaoLaranja', 2); this.ganharItem('pocaoAzul', 1);
          this.efeitoFab(true, false);
          G.ui.log('Vocês prepararam 2 Poções Laranja e 1 Poção Azul. São suas!', 'nivel');
        }
        return;
      }
      let falta = t.meta;
      const ids = Object.keys(inv).filter((k) => this.ehMaterial(k) && inv[k] > 0).sort((a, b) => inv[b] - inv[a]);
      for (const k of ids) {
        const q = Math.min(falta, inv[k]);
        inv[k] -= q; falta -= q;
        if (inv[k] <= 0) delete inv[k];
        if (!falta) break;
      }
    }

    ajudarViajante(k) {
      const p = this.p, te = p.teste;
      if (!(p.inv.pocao > 0) || !te) return;
      p.inv.pocao--;
      te.feitos[k] = 1;
      const n = Object.keys(te.feitos).length;
      G.ui.log(`Você ajudou um viajante (${n} de 3).`, 'nivel');
      if (n >= 3) this.passouTeste();
      else { this.atualizarMarcadoresNpc(); this.salvar(); }
      G.ui.atualizar();
    }

    iniciarTreino(t) {
      if (this.treino) return;
      const alvos = G.ALVOS_TREINO.map(([x, y]) => this.gerarMonstro('alvoTreino', null, false, { x, y }, true));
      this.treino = { fim: Date.now() + t.tempo * 1000, restam: alvos.length, alvos, avisou: false };
      G.ui.log(`O treino começou! Acerte os ${alvos.length} alvos no campo de terra, ao sul da praça, em ${t.tempo} segundos.`, 'nivel');
      G.ui.contagem(t.tempo);
    }

    // Teste do Cavaleiro: duelo com o escudeiro no campo de treino
    iniciarDuelo(t) {
      if (this.treino) return;
      const pt = G.livreProximo(63, 88, 4);
      const m = this.gerarMonstro('escudeiro', { faixa: [0, 1] }, false, pt, true);
      m.alvo = this.h;
      this.treino = { tipo: 'duelo', fim: Date.now() + t.tempo * 1000, restam: 1, alvos: [m] };
      G.ui.log(`O duelo começou! Vença o escudeiro em ${t.tempo} segundos.`, 'nivel');
      G.ui.contagem(t.tempo);
    }

    // Teste do Guardião: aguentar ondas de monstros sem poção
    iniciarOndas(t) {
      if (this.treino) return;
      this.treino = { tipo: 'ondas', fim: Date.now() + t.tempo * 1000, restam: 0, alvos: [], prox: 0 };
      G.ui.log(`Aguente ${t.tempo} segundos! Sem poções.`, 'nivel');
      G.ui.contagem(t.tempo);
    }

    ondaTeste() {
      const tr = this.treino;
      tr.prox = Date.now() + 9000;
      const tipos = ['lobo', 'aranha', 'saqueador'];
      for (let k = 0; k < 3; k++) {
        const v = G.livreProximo(Math.round(63 + rand(-4, 4)), Math.round(88 + rand(-4, 4)), 4);
        const m = v && this.gerarMonstro(tipos[k], { faixa: [0, 1] }, false, v, true);
        if (m) { m.alvo = this.h; tr.alvos.push(m); }
      }
      this.numero(this.h, 'Onda!', '#ff8a6a', true);
    }

    fimTreino(ok, silencioso) {
      const tr = this.treino;
      this.treino = null;
      G.ui.contagem(null);
      for (const m of tr.alvos) {
        if (!m.vivo) continue;
        m.vivo = false; m.barra.destroy(); m.spr.destroy(); m.sombra.destroy();
        this.monstros.splice(this.monstros.indexOf(m), 1);
        if (this.h.alvo === m) this.mirar(null);
      }
      if (ok) { this.passouTeste(); return; }
      const te = this.p.teste, mestre = te ? G.NPCS[G.CLASSES[te.classe].mestre].nome : 'o mestre';
      if (!silencioso) G.ui.log(`${tr.tipo === 'ondas' ? 'O teste falhou!' : 'O tempo acabou!'} Fale com ${mestre} para tentar de novo.`, 'perigo');
    }

    mudarClasse(id) {
      const p = this.p, c = G.CLASSES[id];
      p.classe = id;
      p.nivelClasse = 1; p.xpc = 0;
      p.teste = null; p.esferas = 0;
      G.buffs = {};
      this.modo = null; G.ui.modoHab(null);
      this.recalcular();
      p.hp = this.der.hpMax; p.sp = this.der.spMax;
      this.conferirEquipamento();
      const pr = G.novaPeca(p, G.ARMA_INICIAL[id]), dp = G.EQUIPS[pr.id];
      G.ui.log(`${G.NPCS[c.mestre].nome} te deu: ${dp.nome}.`, 'item');
      const motivo = G.podeEquipar(p, pr);
      if (!motivo) {
        p.equipado[G.lugares(dp.tipo)[0]] = pr.uid;
        if (dp.duasMaos) p.equipado.escudo = null;
      } else G.ui.log(`${dp.nome} ficou na mochila: ${motivo}`, 'info');
      this.recalcular();
      this.atualizarVisualHeroi();
      this.efeitoNivel(c.nome + '!', '#ffd23f');
      this.cameras.main.flash(300, 255, 240, 200);
      G.ui.log(`Você agora é ${['sombra', 'vidente', 'lamina'].includes(id) ? 'uma' : 'um'} ${c.nome}! Abra a janela de Habilidades (botão do livro) para aprender as habilidades novas.`, 'nivel');
      this.atualizarMarcadoresNpc();
      this.atualizarCarrinho();
      this.atualizarAve();
      G.ui.atualizar();
      this.salvar();
    }

    // ---------- NPCs ----------
    falar(npc) {
      const fala = npc.npc.falar(this);
      const fe = this.p.miss && this.p.miss.festa;
      if (fe && G.FALAS_FESTA[npc.id] && !fe[npc.id]) { fe[npc.id] = 1; fala.texto = G.FALAS_FESTA[npc.id]; this.salvar(); }
      const extra = G.Miss.opcoes(this, npc.id);
      if (extra.length) fala.opcoes = extra.concat(fala.opcoes || []);
      G.ui.dialogo(npc.npc.nome, fala.texto, fala.opcoes);
    }

    // ---------- itens ----------
    // v0.16: some sem dar prêmio (monstro noturno ao amanhecer, sobra de evento)
    sumirMonstro(m) {
      m.vivo = false;
      if (m.barra) m.barra.destroy();
      if (m.nomeTxt) m.nomeTxt.destroy();
      if (this.h.alvo === m) this.mirar(null);
      this.tweens.add({ targets: [m.spr, m.sombra], alpha: 0, duration: 600, onComplete: () => { m.spr.destroy(); m.sombra.destroy(); } });
      const i = this.monstros.indexOf(m);
      if (i >= 0) this.monstros.splice(i, 1);
    }

    // v0.16: estrela cadente que vira Pó de Estrela no chão
    estrelaCadente(gx, gy) {
      const p = G.iso(gx, gy);
      const s = this.add.image(p.x + 140, p.y - 260, 'poEstrela').setScale(0.7 * TX).setDepth(1e6 - 5).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: s, x: p.x, y: p.y - 10, duration: 700, ease: 'Quad.easeIn', onComplete: () => {
        s.destroy();
        this.soltarItem('poEstrela', gx, gy);
        const it = this.itens[this.itens.length - 1]; if (it) it.expira = this.time.now + 45000;
      } });
    }

    soltarItem(id, gx, gy) {
      const x = gx + rand(-0.4, 0.4), y = gy + rand(-0.4, 0.4), p = G.iso(x, y);
      const spr = this.add.image(p.x, p.y - 20, G.texturaNaHora(this, id)).setOrigin(0.5, 0.9).setScale(0.5 * TX).setDepth(p.y);
      this.tweens.add({ targets: spr, y: p.y, duration: 500, ease: 'Bounce.easeOut' });
      this.itens.push({ id, gx: x, gy: y, spr, vivo: true, expira: this.time.now + 60000 });
    }

    pegar(it) {
      if (!it.vivo) return;
      it.vivo = false;
      this.tweens.add({ targets: it.spr, y: it.spr.y - 26, alpha: 0, duration: 300, onComplete: () => it.spr.destroy() });
      this.ganharItem(it.id, 1);
      G.som.tocar('item');
      if (it.id === 'poEstrela' && G.evento && G.evento.tipo === 'estrelas') G.Eventos.participar(this);
      G.ui.log(`Você pegou: ${G.nomeItem(it.id)}.`, 'item');
      G.ui.atualizar();
    }

    usarItem(id) {
      if (!this.jogando || this.morto || this.trocando) return;
      const p = this.p, item = G.ITENS[id];
      if (!(p.inv[id] > 0)) { G.ui.log(`Você não tem ${item.nome}.`, 'info'); return; }
      if (!item.usavel || this.time.now < this.cdItem) return;
      const bonus = ((p.hab.basicas || 0) >= 6 ? 1.1 : 1) * (1 + this.nivelHab('potencia') * 0.1);
      if (item.buff) {
        p.inv[id]--;
        if (p.inv[id] <= 0) delete p.inv[id];
        this.buff(item.buff, 1, item.duracao);
        G.ui.log(`Você bebeu: ${item.nome}.`, 'item');
        this.cdItem = this.time.now + 500;
        G.ui.atualizar();
        return;
      }
      if (item.domar) { this.tentarDomar(id); return; }
      if (item.retorno) {
        const r = G.pontoRetorno(p);
        if (this.m.id === r.mapa && dist(this.h, { gx: r.x, gy: r.y }) < 4) { G.ui.log('Você já está no seu ponto de retorno.', 'info'); return; }
        p.inv[id]--;
        if (p.inv[id] <= 0) delete p.inv[id];
        G.som.tocar('teleporte');
        G.ui.log(`A pena brilha e leva você ao seu ponto de retorno: ${G.nomeRetorno(p)}.`, 'info');
        this.trocarMapa(r.mapa, r.x, r.y);
        G.ui.atualizar();
        return;
      }
      const cheioHp = !item.cura || p.hp >= this.der.hpMax, cheioSp = !item.sp || p.sp >= this.der.spMax;
      if (cheioHp && cheioSp) { G.ui.log(item.sp && !item.cura ? 'Seu SP já está cheio.' : 'Seu HP já está cheio.', 'info'); return; }
      p.inv[id]--;
      if (item.cura) {
        const q = Math.round(item.cura * bonus);
        p.hp = Math.min(this.der.hpMax, p.hp + q);
        this.numero(this.h, '+' + q, '#7dff8a', false);
        this.piscar(this.h.spr, 0x9dff9d);
      }
      if (item.sp) {
        const q = Math.round(item.sp * bonus);
        p.sp = Math.min(this.der.spMax, p.sp + q);
        this.numero(this.h, '+' + q + ' SP', '#8ac4ff', false);
      }
      const te = p.teste;
      if (id.startsWith('pocao') && this.treino && this.treino.tipo === 'ondas') { G.ui.log('Você usou uma poção: o teste do Guardião falhou.', 'perigo'); this.fimTreino(false, true); }
      if (id.startsWith('pocao') && te && te.classe === 'espadachim' && !te.ok && te.conta > 0) {
        te.conta = 0;
        G.ui.log('Você usou uma poção: a contagem do teste do Espadachim recomeçou.', 'perigo');
      }
      this.cdItem = this.time.now + 500;
      G.ui.atualizar();
    }

    totalItens() { let n = 0; for (const k in this.p.inv) n += this.p.inv[k] || 0; return n; }
    ehMaterial(k) { const it = G.ITENS[k]; return !!it && !it.usavel && !it.carta && !it.missao && k !== 'pedraRefino'; }
    contarMateriais() { let n = 0; for (const k in this.p.inv) if (this.ehMaterial(k)) n += this.p.inv[k] || 0; return n; }

    // Itens comuns se empilham; equipamentos viram peças únicas
    ganharItem(id, qtd) {
      if (G.EQUIPS[id]) { for (let i = 0; i < qtd; i++) G.novaPeca(this.p, id); return; }
      this.p.inv[id] = (this.p.inv[id] || 0) + qtd;
      if (this.p.miss && this.npcs) this.atualizarMarcadoresNpc();
    }

    // ---------- loja ----------
    precoCompra(id) { return Math.ceil((G.EQUIPS[id] || G.ITENS[id]).preco * (1 - this.nivelHab('pechincha') * 0.02 - (this.p.miss && this.p.miss.feitas.bento_mel && G.lojaAtual === 'bento' ? 0.05 : 0))); }
    precoVenda(id) { return Math.floor(((G.EQUIPS[id] || G.ITENS[id]).preco / 2) * (1 + this.nivelHab('pechincha') * 0.02)); }

    comprar(id, qtd) {
      const p = this.p, total = this.precoCompra(id) * qtd;
      if (p.dinheiro < total) { G.ui.log('Dinheiro insuficiente.', 'perigo'); return false; }
      p.dinheiro -= total;
      this.ganharItem(id, qtd);
      G.ui.log(`Você comprou ${qtd > 1 ? qtd + '× ' : ''}${G.nomeItem(id)} por ${total} moedas.`, 'item');
      this.salvar(); G.ui.atualizar();
      return true;
    }

    vender(id, qtd) {
      const p = this.p;
      qtd = Math.min(qtd, p.inv[id] || 0);
      if (qtd <= 0) return false;
      const total = this.precoVenda(id) * qtd;
      p.inv[id] -= qtd;
      if (p.inv[id] <= 0) delete p.inv[id];
      p.dinheiro += total;
      G.ui.log(`Você vendeu ${qtd}× ${G.ITENS[id].nome} por ${total} moedas.`, 'item');
      this.salvar(); G.ui.atualizar();
      return true;
    }

    venderPeca(uid) {
      const p = this.p, e = G.peca(p, uid);
      if (!e || G.slotDe(p, uid)) return false;
      const total = this.precoVenda(e.id);
      p.equips.splice(p.equips.indexOf(e), 1);
      p.dinheiro += total;
      G.ui.log(`Você vendeu ${G.nomePeca(e)} por ${total} moedas.`, 'item');
      this.salvar(); G.ui.atualizar();
      return true;
    }

    // ---------- equipamentos ----------
    equipar(uid) {
      const p = this.p, e = G.peca(p, uid);
      if (!e || G.slotDe(p, uid)) return;
      const motivo = G.podeEquipar(p, e);
      if (motivo) { G.ui.log(motivo, 'perigo'); return; }
      const d = G.EQUIPS[e.id], lugares = G.lugares(d.tipo);
      const slot = lugares.find((l) => !p.equipado[l]) || lugares[0];
      p.equipado[slot] = uid;
      if (d.duasMaos && p.equipado.escudo) { p.equipado.escudo = null; G.ui.log('Você guardou o escudo: essa arma usa as duas mãos.', 'info'); }
      G.ui.log(`Você equipou: ${G.nomePeca(e)}.`, 'item');
      G.som.tocar('equipar');
      this.mudouEquipamento();
    }

    desequipar(slot) {
      if (!this.p.equipado[slot]) return;
      const e = G.equipado(this.p, slot);
      this.p.equipado[slot] = null;
      G.ui.log(`Você tirou: ${G.nomePeca(e)}.`, 'item');
      G.som.tocar('tirar');
      this.mudouEquipamento();
    }

    // Guarda o que a classe nova não pode usar
    conferirEquipamento() {
      const p = this.p;
      for (const s of G.SLOTS) {
        const e = G.equipado(p, s.id);
        if (e && !G.paraClasse(G.EQUIPS[e.id], p.classe)) {
          p.equipado[s.id] = null;
          G.ui.log(`Você guardou ${G.nomePeca(e)}: não serve para ${G.CLASSES[p.classe].nome}.`, 'info');
        }
      }
    }

    mudouEquipamento() {
      this.recalcular();
      this.atualizarVisualHeroi();
      G.ui.atualizar();
      this.salvar();
    }

    atualizarVisualHeroi() {
      if (this.h) this.h.spr.setTexture(G.texturaHeroi(this, this.p)).setOrigin(0.5, G.origemHeroi(!!(G.buffs && G.buffs.montaria)));
    }

    encaixarCarta(uid, carta) {
      const p = this.p, e = G.peca(p, uid), c = G.ITENS[carta];
      if (!e || !c || !(p.inv[carta] > 0)) return;
      const d = G.EQUIPS[e.id];
      if (c.encaixe !== d.tipo) { G.ui.log(`Essa carta só encaixa em: ${G.NOME_LUGAR[c.encaixe]}.`, 'perigo'); return; }
      if (e.cartas.length >= G.encPeca(e)) { G.ui.log('Não há encaixe livre nessa peça.', 'perigo'); return; }
      p.inv[carta]--;
      if (p.inv[carta] <= 0) delete p.inv[carta];
      e.cartas.push(carta);
      G.ui.log(`${c.nome} encaixada em ${d.nome}!`, 'nivel');
      this.mudouEquipamento();
      G.Conq.evento(this, 'carta');
    }

    // encantada (v0.19.4): usa a Pedra Encantada, e o refino que falha não quebra a peça
    refinar(uid, proprio, encantada) {
      const p = this.p, e = G.peca(p, uid), pedra = encantada ? 'pedraEncantada' : 'pedraRefino';
      if (!e || !G.podeRefinar(e)) return null;
      const custo = G.custoRefino(e.ref);
      if (!(p.inv[pedra] > 0)) { G.ui.log(`Você precisa de uma ${G.ITENS[pedra].nome}.`, 'perigo'); return null; }
      if (p.dinheiro < custo) { G.ui.log('Dinheiro insuficiente.', 'perigo'); return null; }
      p.inv[pedra]--;
      if (p.inv[pedra] <= 0) delete p.inv[pedra];
      p.dinheiro -= custo;
      const ok = Math.random() * 100 < G.chanceRefino(e.ref, proprio ? this.nivelHab('maosFirmes') * 3 : 0);
      G.som.tocar(ok ? 'refinoOk' : encantada ? 'refinoSalvo' : 'refinoQuebra'); // v0.21.3
      const q = G.iso(this.h.gx, this.h.gy);
      if (ok) {
        e.ref++;
        G.ui.log(`Sucesso! Agora é ${G.nomePeca(e)}.`, 'nivel');
        const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe080);
        this.tweens.add({ targets: b, scale: 1.8 * TX, alpha: 0, duration: 700, onComplete: () => b.destroy() });
      } else if (encantada) {
        G.ui.log(`O refino falhou, mas a Pedra Encantada protegeu ${G.nomePeca(e)}.`, 'info');
        this.faiscas(this.h, 4);
      } else {
        const slot = G.slotDe(p, uid);
        if (slot) p.equipado[slot] = null;
        p.equips.splice(p.equips.indexOf(e), 1);
        G.ui.log(`O refino falhou e ${G.nomePeca(e)} quebrou!`, 'perigo');
        this.cameras.main.shake(200, 0.006);
        this.faiscas(this.h, 8);
      }
      this.mudouEquipamento();
      return ok;
    }

    // ---------- efeitos ----------
    piscar(spr, cor, m) {
      spr.setTintFill(cor);
      if (m) { m.piscaAte = Date.now() + 90; m.tinta = -1; }
      this.time.delayedCall(90, () => { if (spr.active) { spr.clearTint(); if (this.morto && spr === this.h.spr) spr.setTint(0x9a9a9a); } });
    }

    numero(e, txt, cor, grande) {
      const p = G.iso(e.gx, e.gy);
      if (e.nomeTxt && e.nomeTxt.active) return this.numeroComNome(e, String(txt), cor, grande, p);
      // v0.19.1: palavras (Lento, Envenenado, Bloqueou…) e danos fortes sobem um pouco mais alto se já houver outra no ar
      let dy = 0;
      if (grande || (typeof txt === 'string' && isNaN(txt))) {
        const agora = this.time.now;
        e.palavras = (e.palavras || []).filter((q) => q > agora);
        dy = e.palavras.length * 20; e.palavras.push(agora + 900);
      }
      const t = this.add.text(p.x + rand(-6, 6), p.y + e.oy - e.spr.displayHeight * 0.95 - dy, String(txt), {
        fontFamily: FONTE, fontSize: grande ? '26px' : '18px', fontStyle: '900', color: cor,
        stroke: '#2a1d15', strokeThickness: 4, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      if (grande) { t.setScale(0.5); this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); }
      this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, delay: 250, duration: 750, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
    }

    // v0.23.2: quem tem o nome em cima (chefes): o "!" fica acima do nome; os números saem pela direita do corpo e
    // as palavras pela esquerda, e param antes de chegar no nome
    numeroComNome(e, txt, cor, grande, p) {
      const base = e.nomeTxt.y, alerta = /^!+$/.test(txt), num = /^[+-]?\d/.test(txt), lado = num ? 1 : -1;
      const alt = p.y + e.oy - base; // do chão até o nome
      const t = this.add.text(p.x, base, txt, {
        fontFamily: FONTE, fontSize: alerta || grande ? '26px' : '18px', fontStyle: '900', color: cor,
        stroke: '#2a1d15', strokeThickness: 4, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      const meia = t.height / 2;
      let x = p.x, y = base - e.nomeTxt.height - meia + 4, sobe = 14;
      if (!alerta) {
        // vários de uma vez: cada um nasce um pouco mais baixo que o anterior ainda no ar
        const agora = this.time.now, fila = num ? 'numerosAr' : 'palavrasAr';
        e[fila] = (e[fila] || []).filter((q) => q > agora);
        const k = e[fila].length % 4; e[fila].push(agora + (num ? 350 : 700));
        x += lado * (e.spr.displayWidth * 0.36 + t.width / 2) + (num ? rand(-4, 4) : 0);
        y = base + alt * 0.42 + k * 18;
        sobe = Phaser.Math.Clamp(y - meia - base - 4, 0, 36);
      }
      t.setPosition(x, y);
      if (grande) { t.setScale(0.5); this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); }
      this.tweens.add({ targets: t, x: alerta ? x : x + lado * 14, y: y - sobe, alpha: 0, delay: alerta ? 500 : 250, duration: 750, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
    }

    faiscas(e, n) {
      const p = G.iso(e.gx, e.gy), cy = p.y + e.oy - e.spr.displayHeight * 0.45;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), r = rand(12, 22);
        const s = this.add.image(p.x, cy, 'faisca').setScale(0.5 * TX).setDepth(1e6 - 1);
        this.tweens.add({ targets: s, x: p.x + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, alpha: 0, scale: 0.15 * TX, duration: 320, onComplete: () => s.destroy() });
      }
    }

    onda(m) {
      const p = G.iso(m.gx, m.gy);
      const o = this.add.image(p.x, p.y, 'onda').setScale(0.2 * TX).setDepth(-3e4);
      this.tweens.add({ targets: o, scale: 1.2 * TX, alpha: 0, duration: 450, onComplete: () => o.destroy() });
      this.cameras.main.shake(120, 0.004);
    }

    efeitoNivel(texto, cor) {
      // v0.21.1: subir de nível e missão têm som próprio; as outras comemorações, um brilho de sinos
      // v0.21.4: com a música ligada, nível e as grandes vitórias tocam uma vinheta
      const vitoria = ['Chefe derrotado!', 'Invasão contida!', 'Teste completo!', 'Renascido!'].includes(texto);
      if (texto.startsWith('Nível')) { if (!G.som.vinheta('nivel')) G.som.tocar('nivel'); }
      else if (vitoria) { if (!G.som.vinheta('vitoria')) G.som.tocar('brilho'); }
      else G.som.tocar(texto === 'Missão concluída!' ? 'missao' : 'brilho');
      const h = this.h, p = G.iso(h.gx, h.gy);
      const b = this.add.image(p.x, p.y - 26, 'brilho').setScale(0.3 * TX).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: b, scale: 2.2 * TX, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => b.destroy() });
      // v0.19.1: vários avisos ao mesmo tempo ficam empilhados, acima dos números de dano
      this.nivelAtivos = (this.nivelAtivos || 0) + 1;
      const k = this.nivelAtivos - 1;
      const t = this.add.text(p.x, p.y - 96 - k * 28, texto, {
        fontFamily: 'Cinzel, Georgia, serif', fontSize: '22px', fontStyle: '700', color: cor,
        stroke: '#2a1d15', strokeThickness: 5, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 900, duration: 800, onComplete: () => { t.destroy(); this.nivelAtivos = Math.max(0, this.nivelAtivos - 1); } });
    }

    desenharBarra(m) {
      const g = m.barra, r = Math.max(0, m.hp / m.d.hp), w = m.d.chefe ? 64 : 34;
      g.clear();
      g.fillStyle(0x2a1d15, 0.85); g.fillRect(-w / 2, 0, w, 6);
      g.fillStyle(r > 0.3 ? 0x5ad04a : 0xe0503c, 1); g.fillRect(-w / 2 + 1, 1, (w - 2) * r, 4);
      g.setVisible(true);
    }

    // ---------- estado ----------
    comecar(nome, visual) {
      G.usarEspaco(G.espaco);
      this.p.nome = nome;
      if (visual) { this.p.visual = G.visualValido(visual); this.atualizarVisualHeroi(); }
      this.nomeTxt.setText(nome);
      this.jogando = G.jogando = true;
      G.ui.banner(this.m.nome);
      G.ui.atualizar();
      this.salvar();
    }

    // v0.22.1: entra no personagem guardado no espaço n
    abrirEspaco(n) {
      G.usarEspaco(n);
      const s = G.carregar();
      if (!s) return false;
      G.buffs = {}; G.recargas = {};
      G.estado = s; G.temSave = true; G.espacoCarregado = n;
      G.jogando = true;
      this.trocando = true;
      this.scene.restart({ mapa: s.mapa, x: s.x, y: s.y });
      return true;
    }

    novoJogo(nome, visual) {
      G.espacoCarregado = G.espaco;
      G.apagar();
      G.buffs = {}; G.recargas = {};
      G.estado = G.novoEstado(nome, visual);
      G.temSave = false;
      G.jogando = true;
      this.trocando = true;
      this.scene.restart({ mapa: G.INICIO.mapa, x: G.INICIO.x, y: G.INICIO.y });
    }

    salvar() {
      this.tSalvar = 0;
      if (!this.jogando || this.trocando) return;
      const p = this.p;
      p.mapa = this.m.id;
      p.x = Math.round(this.h.gx); p.y = Math.round(this.h.gy);
      G.salvar(p);
    }
  }

  function iniciar() {
    const jogo = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'jogo',
      backgroundColor: '#1d2a1a',
      banner: false,
      scale: {
        mode: Phaser.Scale.NONE,
        width: Math.round(window.innerWidth * DPR),
        height: Math.round(window.innerHeight * DPR),
        zoom: 1 / DPR,
      },
      render: { antialias: true, powerPreference: 'high-performance' },
      scene: [Mundo],
    });
    G.jogo = jogo;
    let espera;
    window.addEventListener('resize', () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        jogo.scale.resize(Math.round(window.innerWidth * DPR), Math.round(window.innerHeight * DPR));
        const cena = jogo.scene.getScene('mundo');
        if (cena && cena.cameras && cena.cameras.main) cena.ajustarZoom();
      }, 80);
    });
    window.addEventListener('pagehide', () => {
      const cena = jogo.scene.getScene('mundo');
      if (cena && cena.salvar) cena.salvar();
    });
  }

  if (!window.Phaser) {
    document.getElementById('carregando').textContent = 'Não foi possível carregar o motor do jogo. Recarregue a página.';
    return;
  }
  const fontes = document.fonts
    ? Promise.race([
      Promise.all([document.fonts.load('800 16px Nunito'), document.fonts.load('900 18px Nunito'), document.fonts.load('700 20px Cinzel')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {})
    : Promise.resolve();
  // v0.19.4: as imagens trocadas (assets/trocas.js) precisam estar prontas antes de desenhar as texturas
  Promise.all([fontes, G.carregarTrocas().catch(() => {})]).then(iniciar);
})();
