// Cena principal: mapa atual, herói, NPCs, monstros, combate, itens, portais e progressão.
(function () {
  'use strict';
  const G = window.G;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const dist = (a, b) => Math.hypot(a.gx - b.gx, a.gy - b.gy);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const ALCANCE_HEROI = 1.45, ALCANCE_MONSTRO = 1.25, ALCANCE_NPC = 1.8;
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
  };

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
      const x0 = G.iso(xa, yb).x - 34, x1 = G.iso(xb, ya).x + 34;
      const y0 = G.iso(xa, ya).y - 18, y1 = G.iso(xb, yb).y + 18;
      const rt = c.add.renderTexture(x0, y0, Math.ceil((x1 - x0) * 2), Math.ceil((y1 - y0) * 2))
        .setOrigin(0, 0).setScale(0.5).setDepth(-1e5);
      rt.beginDraw();
      for (let y = ya; y <= yb; y++) {
        for (let x = xa; x <= xb; x++) {
          const i = y * m.W + x, p = G.iso(x, y);
          rt.batchDrawFrame('chao', G.quadroChao(m.tipo[i], m.vari[i]), (p.x - 34 - x0) * 2, (p.y - 18 - y0) * 2);
        }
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
      }
      const p = (this.p = G.estado);
      const idMapa = this.dados.mapa || p.mapa || G.INICIO.mapa;
      const m = (this.m = G.obterMapa(G.MAPAS[idMapa] ? idMapa : G.INICIO.mapa));
      G.definirMapa(m);
      p.mapa = m.id;
      let x = this.dados.x != null ? this.dados.x : p.x, y = this.dados.y != null ? this.dados.y : p.y;
      if (!G.alcancavel(x, y)) {
        const q = G.livreProximo(Math.round(x), Math.round(y), 6);
        if (q) { x = q.x; y = q.y; } else { x = m.def.spawn[0]; y = m.def.spawn[1]; }
      }
      this.recalcular();
      this.jogando = !!G.jogando;
      this.morto = false;
      this.trocando = false;
      this.cdItem = 0;
      this.tRegenHp = 0; this.tRegenSp = 0; this.tSalvar = 0; this.tMini = 0;

      this.pedacos = new Pedacos(this);
      this.criarHeroi(x, y);
      this.npcs = []; this.criarNpcs();
      this.criarPortais();
      this.monstros = []; this.itens = [];
      this.popularMonstros();

      this.anel = this.add.image(0, 0, 'anel').setScale(0.5).setDepth(-4e4).setVisible(false);
      this.tweens.add({ targets: this.anel, alpha: 0.45, duration: 480, yoyo: true, repeat: -1 });

      const cam = this.cameras.main;
      cam.setBounds(0, 0, G.larguraMundo(), G.alturaMundo());
      this.ajustarZoom();
      cam.centerOn(this.h.sombra.x, this.h.sombra.y);
      cam.startFollow(this.h.sombra, false, 0.14, 0.14);
      this.pedacos.atualizar(true);
      this.configurarToque();
      cam.fadeIn(350, 0, 0, 0);
      G.ui.vincular(this);
      if (this.jogando) G.ui.banner(m.nome);
    }

    // ---------- montagem ----------
    criarObjeto(o, lista) {
      const pr = G.predios[o.tipo];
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
          lista.push(this.add.image(sx, oy, o.tipo, 't' + i).setOrigin(0, 0).setScale(0.5).setDepth(frente - 2));
        }
        return;
      }
      const conf = OBJ[o.tipo] || { ori: 0.9, sombra: 0.8 };
      const p = G.iso(o.x, o.y), esc = o.esc || 1;
      if (conf.sombra) lista.push(this.add.image(p.x, p.y + 2, 'sombra').setScale(conf.sombra * esc).setDepth(-5e4));
      lista.push(this.add.image(p.x + (o.dx || 0), p.y + (conf.dy == null ? 4 : conf.dy), o.tipo)
        .setOrigin(0.5, conf.ori).setScale(0.5 * esc).setDepth(p.y));
    }

    ent(chave, gx, gy, escSombra, origemY) {
      const sombra = this.add.image(0, 0, 'sombra').setScale(0.5 * escSombra).setDepth(-4.5e4);
      const spr = this.add.image(0, 0, chave).setOrigin(0.5, origemY).setScale(0.5);
      const e = { gx, gy, spr, sombra, caminho: [], vel: 2, oy: 0, lx: 0, ly: 0, lunge: 0, fase: Math.random() * 6 };
      this.sync(e);
      return e;
    }

    criarHeroi(x, y) {
      const h = (this.h = this.ent('heroi', x, y, 1, 0.94));
      Object.assign(h, { vel: 3.4, alvo: null, alvoItem: null, alvoNpc: null, proxAtaque: 0, repath: 0, lentoAte: 0, rapidoAte: 0 });
      this.nomeTxt = this.add.text(0, 0, this.p.nome, {
        fontFamily: FONTE, fontSize: '13px', fontStyle: '800', color: '#ffffff',
        stroke: '#2a1d15', strokeThickness: 3, resolution: 2,
      }).setOrigin(0.5, 0).setDepth(9e5);
      this.marca = this.add.image(0, 0, 'marca').setScale(0.5).setDepth(-4e4).setAlpha(0);
    }

    criarNpcs() {
      const m = this.m;
      for (const n of m.npcs) {
        const def = G.NPCS[n.id];
        if (!def) continue;
        const e = this.ent(def.sprite, n.x, n.y, 1, 0.94);
        e.npc = def; e.id = n.id;
        m.bloq[n.y * m.W + n.x] = 1;
        const p = G.iso(n.x, n.y);
        e.rotulo = this.add.text(p.x, p.y + 6, def.nome, {
          fontFamily: FONTE, fontSize: '12px', fontStyle: '800', color: '#fff2b8',
          stroke: '#2a1d15', strokeThickness: 3, resolution: 2,
        }).setOrigin(0.5, 0).setDepth(9e5 - 1);
        this.tweens.add({ targets: e.spr, scaleY: 0.51, duration: 1100 + Math.random() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        if (def.missao) {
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
      const p = this.p;
      for (const e of this.npcs) {
        if (!e.aviso) continue;
        const pronto = p.missoes.lia === 0 || (p.missoes.lia === 1 && p.contaLia >= 5);
        e.aviso.setVisible(pronto);
      }
    }

    criarPortais() {
      this.portais = this.m.portais;
      for (const pt of this.portais) {
        const cx = (pt.x0 + pt.x1) / 2, cy = (pt.y0 + pt.y1) / 2, p = G.iso(cx, cy);
        const img = this.add.image(p.x, p.y, 'portal').setScale(0.5).setDepth(-4e4).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: img, scale: 0.58, alpha: 0.7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.text(p.x, p.y - 48, '→ ' + pt.rotulo, {
          fontFamily: FONTE, fontSize: '13px', fontStyle: '800', color: '#dff4ff', stroke: '#14304a', strokeThickness: 4, resolution: 2,
        }).setOrigin(0.5).setDepth(9e5);
        this.time.addEvent({
          delay: 160, loop: true, callback: () => {
            if (Math.abs(p.x - this.h.sombra.x) > 700 || Math.abs(p.y - this.h.sombra.y) > 700) return;
            const b = this.add.image(p.x + rand(-26, 26), p.y + rand(-8, 8), 'bolha').setScale(0.5).setDepth(p.y).setBlendMode(Phaser.BlendModes.ADD);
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
      this.monstros.push(m);
      if (!inicial) {
        m.spr.setAlpha(0); m.sombra.setAlpha(0);
        this.tweens.add({ targets: [m.spr, m.sombra], alpha: 1, duration: 600 });
      }
      return m;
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
        const npc = this.npcEm(w.x, w.y);
        if (npc) { this.irAteNpc(npc); return; }
        const m = this.monstroEm(w.x, w.y);
        if (m) { this.mirar(m); G.ui.fecharDialogo(); return; }
        const it = this.itemEm(w.x, w.y);
        if (it) {
          this.mirar(null);
          G.ui.fecharDialogo();
          this.h.alvoNpc = null;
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
        if (e.vivo === false) continue;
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
      h.alvo = m; h.alvoItem = null; h.alvoNpc = null; h.repath = 0;
      this.anel.setVisible(!!m);
      if (m) this.desenharBarra(m);
      G.ui.alvo(m);
    }

    irAteNpc(npc) {
      const h = this.h;
      this.mirar(null);
      h.alvoNpc = npc;
      if (dist(h, npc) > ALCANCE_NPC) h.caminho = G.caminho(h.gx, h.gy, npc.gx, npc.gy);
    }

    andarPara(x, y, marcar) {
      const g = G.grade(x, y);
      const h = this.h;
      if (h.alvo) this.mirar(null);
      h.alvoItem = null; h.alvoNpc = null;
      G.ui.fecharDialogo();
      h.caminho = G.caminho(h.gx, h.gy, g.gx, g.gy);
      if (marcar && h.caminho.length) {
        const [fx, fy] = h.caminho[h.caminho.length - 1];
        const p = G.iso(fx, fy);
        this.marca.setPosition(p.x, p.y).setAlpha(1).setScale(0.7);
        this.tweens.killTweensOf(this.marca);
        this.tweens.add({ targets: this.marca, alpha: 0, scale: 0.45, duration: 600, ease: 'Quad.easeOut' });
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
      if (!this.jogando || this.morto || this.trocando) return;

      this.verificarPortais();
      this.tRegenHp += dt; this.tRegenSp += dt; this.tSalvar += dt;
      const p = this.p, der = this.der;
      const cidade = this.m.def.seguro ? 2 : 1;
      if (this.tRegenHp >= 5 / cidade) {
        this.tRegenHp = 0;
        if (p.hp < der.hpMax) { p.hp = Math.min(der.hpMax, p.hp + der.regenHp); G.ui.atualizar(); }
      }
      if (this.tRegenSp >= 6 / cidade) {
        this.tRegenSp = 0;
        if (p.sp < der.spMax) { p.sp = Math.min(der.spMax, p.sp + der.regenSp); G.ui.atualizar(); }
      }
      if (this.tSalvar >= 10) this.salvar();
    }

    atualizarHeroi(t, dt) {
      const h = this.h;
      if (!this.morto && !this.trocando) {
        if (h.alvo) {
          const m = h.alvo;
          if (!m.vivo) this.mirar(null);
          else if (dist(h, m) <= ALCANCE_HEROI) {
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
      const andando = !this.morto && !this.trocando && this.mover(h, dt, mult);
      h.oy = andando ? -Math.abs(Math.sin(t / 70)) * 3 : 0;
      const p = this.sync(h);
      this.nomeTxt.setPosition(p.x, p.y + 6);
      if (andando) for (const it of this.itens) if (it.vivo && dist(h, it) < 0.45) this.pegar(it);
    }

    verificarPortais() {
      const h = this.h, x = Math.round(h.gx), y = Math.round(h.gy);
      for (const pt of this.portais) {
        if (x >= pt.x0 && x <= pt.x1 && y >= pt.y0 && y <= pt.y1) {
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
      if (m.spr.visible !== perto) { m.spr.setVisible(perto); m.sombra.setVisible(perto); }
      if (dh > RAIO_ATIVO && !m.alvo) return;
      const ativo = this.jogando && !this.morto && !this.trocando;

      if (m.disfarcado) {
        if (ativo && dh < 2.3) this.revelar(m);
        else { this.sync(m); return; }
      }

      const longeDeCasa = Math.hypot(m.gx - m.casa.x, m.gy - m.casa.y);
      if (m.alvo && (!ativo || dh > 12 || longeDeCasa > 16)) {
        m.alvo = null; m.voltando = true; m.fugindo = 0;
        m.caminho = G.caminho(m.gx, m.gy, m.casa.x, m.casa.y, 900);
      }
      if (!m.alvo && !m.voltando && !m.fugindo && d.agressivo && ativo && dh <= d.visao) {
        m.alvo = h;
        this.numero(m, '!', '#ffd23f', false);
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
        if (dh <= ALCANCE_MONSTRO) {
          m.caminho = [];
          this.virarPara(m, h);
          if (t >= m.proxAtaque) { this.monstroAtaca(m, t); m.proxAtaque = t + d.atraso; }
        } else if (t >= m.repath) {
          m.caminho = G.caminho(m.gx, m.gy, h.gx, h.gy, 700);
          m.repath = t + 500;
        }
      } else if (m.voltando) {
        if (!m.caminho.length) { m.voltando = false; m.hp = d.hp; m.barra.setVisible(false); }
      } else if (!m.fugindo) {
        if (d.ladrao) this.corvoProcura(m, t);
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
    }

    animarMonstro(m, andando, dt) {
      const d = m.d;
      m.fase += dt * (andando ? d.passo : 2.5);
      const voo = d.voa ? -14 + Math.sin(m.fase * 1.3) * 3 : 0;
      if (m.id === 'gosminha' || m.id === 'gosmaAmbar') {
        const s = Math.abs(Math.sin(m.fase));
        m.oy = -s * (andando ? 7 : 2);
        const q = Math.cos(m.fase * 2) * (andando ? 0.07 : 0.04);
        m.spr.setScale(0.5 * (1 + q), 0.5 * (1 - q));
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
      this.tweens.add({ targets: m.spr, scaleY: 0.62, duration: 120, yoyo: true });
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

    // ---------- combate ----------
    heroiAtaca(m, t) {
      const der = this.der, d = m.d;
      this.golpe(this.h, m);
      if (m.disfarcado) this.revelar(m);
      const crit = Math.random() * 100 < der.crit;
      const acerta = crit || Math.random() * 100 < G.chanceAcerto(der, d);
      if (!m.fugindo) { m.alvo = this.h; m.voltando = false; }
      if (d.chamaAjuda) this.chamarAjuda(m);
      if (!acerta) { this.numero(m, 'Errou', '#e8e8e8', false); return; }
      let dano = der.atk * rand(0.9, 1.1);
      dano = crit ? dano * 1.4 : dano - d.def;
      dano = Math.max(1, Math.round(dano));
      m.hp -= dano;
      this.piscar(m.spr, 0xffffff);
      this.faiscas(m, crit ? 6 : 3);
      this.numero(m, crit ? dano + '!' : dano, crit ? '#ffd23f' : '#ffffff', crit);
      this.desenharBarra(m);
      if (this.h.alvo === m) G.ui.alvo(m);
      if (m.hp <= 0) this.matar(m);
    }

    monstroAtaca(m, t) {
      if (this.morto) return;
      const d = m.d, der = this.der, p = this.p, h = this.h;
      this.golpe(m, h);
      if (!h.alvo && !h.caminho.length && !h.alvoItem && !h.alvoNpc) this.mirar(m);
      if (d.area) this.onda(m);
      if (Math.random() * 100 >= G.chanceSofrer(der, d)) { this.numero(h, 'Esquivou', '#9fd8ff', false); return; }
      const dano = Math.max(1, randi(d.atk[0], d.atk[1]) - der.def);
      p.hp = Math.max(0, p.hp - dano);
      this.piscar(h.spr, 0xff7060);
      this.numero(h, dano, '#ff6b5b', false);
      if (d.lentidao && t >= h.lentoAte) { h.lentoAte = t + 3000; this.numero(h, 'Lento', '#b6f08a', false); }
      if (d.empurra && p.hp > 0) this.empurrar(h, m, t);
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
      m.barra.destroy();
      if (this.h.alvo === m) this.mirar(null);
      const d = m.d, p = this.p;
      G.ui.log(`Você venceu: ${d.nome}. +${d.xp} XP base, +${d.xpc} XP classe.`, 'xp');
      this.ganharXp(d.xp, d.xpc);
      if (m.id === 'gosminha' && p.missoes.lia === 1 && p.contaLia < 5) {
        p.contaLia++;
        G.ui.log(p.contaLia >= 5 ? 'Missão completa! Volte para a Instrutora Lia em Valdora.' : `Missão: ${p.contaLia} de 5 Gosminhas.`, 'nivel');
        this.atualizarMarcadoresNpc();
      }
      for (const [item, chance] of d.drops) if (Math.random() < chance) this.soltarItem(item, m.gx, m.gy);
      if (d.divide) {
        for (let k = 0; k < 2; k++) {
          const v = G.livreProximo(Math.round(m.gx) + (k ? 1 : -1), Math.round(m.gy), 2);
          if (v) { const f = this.gerarMonstro('gosminha', m.ent, false, v, true); if (f) { f.alvo = this.h; } }
        }
        this.numero(m, 'Dividiu!', '#ffd27a', false);
      }
      this.tweens.add({ targets: m.spr, alpha: 0, scaleY: 0.08, scaleX: 0.7, duration: 360, onComplete: () => m.spr.destroy() });
      this.tweens.add({ targets: m.sombra, alpha: 0, duration: 360, onComplete: () => m.sombra.destroy() });
      this.monstros.splice(this.monstros.indexOf(m), 1);
      if (!m.temp) this.time.delayedCall(randi(9000, 16000), () => this.gerarMonstro(m.id, m.ent, false));
    }

    morrer(m) {
      this.morto = true;
      const h = this.h;
      h.caminho = []; this.mirar(null);
      h.spr.setTint(0x9a9a9a).setAngle(h.spr.flipX ? 80 : -80);
      G.ui.log(`Você foi derrotado por ${m.d.nome}.`, 'perigo');
      G.ui.fecharDialogo();
      G.ui.morte(true);
    }

    reviver() {
      const p = this.p, h = this.h;
      const perda = Math.floor(G.xpBase(p.nivel) * 0.01);
      p.xp = Math.max(0, p.xp - perda);
      p.hp = Math.round(this.der.hpMax * 0.6);
      p.sp = Math.max(p.sp, Math.round(this.der.spMax * 0.5));
      h.spr.clearTint().setAngle(0);
      G.ui.morte(false);
      G.ui.log('Você voltou à vida na praça de Valdora.', 'info');
      G.ui.atualizar();
      if (this.m.id !== G.INICIO.mapa) {
        this.morto = false;
        this.trocarMapa(G.INICIO.mapa, G.INICIO.x, G.INICIO.y);
        return;
      }
      h.gx = G.INICIO.x; h.gy = G.INICIO.y; h.caminho = [];
      this.morto = false;
      this.salvar();
    }

    curarTudo() {
      const p = this.p;
      p.hp = this.der.hpMax; p.sp = this.der.spMax;
      const h = this.h, q = G.iso(h.gx, h.gy);
      const b = this.add.image(q.x, q.y - 26, 'brilho').setScale(0.3).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD).setTint(0xb0ffd0);
      this.tweens.add({ targets: b, scale: 1.8, alpha: 0, duration: 800, onComplete: () => b.destroy() });
      G.ui.log('Irmã Clara curou todos os seus ferimentos.', 'info');
      G.ui.atualizar();
    }

    // ---------- progressão ----------
    recalcular() {
      const p = this.p;
      this.der = G.derivados(p);
      if (p.hp == null) p.hp = this.der.hpMax;
      if (p.sp == null) p.sp = this.der.spMax;
      p.hp = Math.min(p.hp, this.der.hpMax);
      p.sp = Math.min(p.sp, this.der.spMax);
    }

    ganharXp(base, classe) {
      const p = this.p;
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
      if (p.nivelClasse < G.NIVEL_CLASSE_MAX) {
        p.xpc += classe;
        while (p.nivelClasse < G.NIVEL_CLASSE_MAX && p.xpc >= G.xpClasse(p.nivelClasse)) {
          p.xpc -= G.xpClasse(p.nivelClasse);
          p.nivelClasse++;
          p.pontosHab++;
          G.ui.log(`Nível de classe ${p.nivelClasse}! +1 ponto de habilidade.`, 'nivel');
          this.efeitoNivel('Nível de classe!', '#7ff0c4');
        }
        if (p.nivelClasse >= G.NIVEL_CLASSE_MAX) p.xpc = 0;
      }
      this.recalcular();
      if (subiu) {
        p.hp = this.der.hpMax; p.sp = this.der.spMax;
        this.efeitoNivel('Nível de base!', '#ffd23f');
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

    // ---------- NPCs ----------
    falar(npc) {
      const fala = npc.npc.falar(this);
      G.ui.dialogo(npc.npc.nome, fala.texto, fala.opcoes);
    }

    // ---------- itens ----------
    soltarItem(id, gx, gy) {
      const x = gx + rand(-0.4, 0.4), y = gy + rand(-0.4, 0.4), p = G.iso(x, y);
      const spr = this.add.image(p.x, p.y - 20, id).setOrigin(0.5, 0.9).setScale(0.5).setDepth(p.y);
      this.tweens.add({ targets: spr, y: p.y, duration: 500, ease: 'Bounce.easeOut' });
      this.itens.push({ id, gx: x, gy: y, spr, vivo: true, expira: this.time.now + 60000 });
    }

    pegar(it) {
      if (!it.vivo) return;
      it.vivo = false;
      this.tweens.add({ targets: it.spr, y: it.spr.y - 26, alpha: 0, duration: 300, onComplete: () => it.spr.destroy() });
      this.p.inv[it.id] = (this.p.inv[it.id] || 0) + 1;
      G.ui.log(`Você pegou: ${G.ITENS[it.id].nome}.`, 'item');
      G.ui.atualizar();
    }

    usarItem(id) {
      if (!this.jogando || this.morto) return;
      const p = this.p, item = G.ITENS[id];
      if (!(p.inv[id] > 0)) { G.ui.log(`Você não tem ${item.nome}.`, 'info'); return; }
      if (!item.usavel || this.time.now < this.cdItem) return;
      if (item.cura) {
        if (p.hp >= this.der.hpMax) { G.ui.log('Seu HP já está cheio.', 'info'); return; }
        p.inv[id]--;
        p.hp = Math.min(this.der.hpMax, p.hp + item.cura);
        this.numero(this.h, '+' + item.cura, '#7dff8a', false);
        this.piscar(this.h.spr, 0x9dff9d);
      }
      this.cdItem = this.time.now + 500;
      G.ui.atualizar();
    }

    // ---------- efeitos ----------
    piscar(spr, cor) {
      spr.setTintFill(cor);
      this.time.delayedCall(90, () => { if (spr.active) { spr.clearTint(); if (this.morto && spr === this.h.spr) spr.setTint(0x9a9a9a); } });
    }

    numero(e, txt, cor, grande) {
      const p = G.iso(e.gx, e.gy);
      const t = this.add.text(p.x + rand(-6, 6), p.y + e.oy - e.spr.displayHeight * 0.95, String(txt), {
        fontFamily: FONTE, fontSize: grande ? '26px' : '18px', fontStyle: '900', color: cor,
        stroke: '#2a1d15', strokeThickness: 4, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      if (grande) { t.setScale(0.5); this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); }
      this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, delay: 250, duration: 750, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
    }

    faiscas(e, n) {
      const p = G.iso(e.gx, e.gy), cy = p.y + e.oy - e.spr.displayHeight * 0.45;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), r = rand(12, 22);
        const s = this.add.image(p.x, cy, 'faisca').setScale(0.5).setDepth(1e6 - 1);
        this.tweens.add({ targets: s, x: p.x + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, alpha: 0, scale: 0.15, duration: 320, onComplete: () => s.destroy() });
      }
    }

    onda(m) {
      const p = G.iso(m.gx, m.gy);
      const o = this.add.image(p.x, p.y, 'onda').setScale(0.2).setDepth(-3e4);
      this.tweens.add({ targets: o, scale: 1.2, alpha: 0, duration: 450, onComplete: () => o.destroy() });
      this.cameras.main.shake(120, 0.004);
    }

    efeitoNivel(texto, cor) {
      const h = this.h, p = G.iso(h.gx, h.gy);
      const b = this.add.image(p.x, p.y - 26, 'brilho').setScale(0.3).setDepth(1e6 - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: b, scale: 2.2, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => b.destroy() });
      const t = this.add.text(p.x, p.y - 70, texto, {
        fontFamily: 'Cinzel, Georgia, serif', fontSize: '22px', fontStyle: '700', color: cor,
        stroke: '#2a1d15', strokeThickness: 5, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 900, duration: 800, onComplete: () => t.destroy() });
    }

    desenharBarra(m) {
      const g = m.barra, r = Math.max(0, m.hp / m.d.hp);
      g.clear();
      g.fillStyle(0x2a1d15, 0.85); g.fillRect(-17, 0, 34, 6);
      g.fillStyle(r > 0.3 ? 0x5ad04a : 0xe0503c, 1); g.fillRect(-16, 1, 32 * r, 4);
      g.setVisible(true);
    }

    // ---------- estado ----------
    comecar(nome) {
      this.p.nome = nome;
      this.nomeTxt.setText(nome);
      this.jogando = G.jogando = true;
      G.ui.banner(this.m.nome);
      G.ui.atualizar();
      this.salvar();
    }

    novoJogo(nome) {
      G.apagar();
      G.estado = G.novoEstado(nome);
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
  fontes.then(iniciar);
})();
