// Cena principal: mundo, herói, monstros, combate, itens e progressão.
(function () {
  'use strict';
  const G = window.G;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const dist = (a, b) => Math.hypot(a.gx - b.gx, a.gy - b.gy);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const ALCANCE_HEROI = 1.45, ALCANCE_MONSTRO = 1.25;
  const FONTE = 'Nunito, system-ui, sans-serif';

  class Mundo extends Phaser.Scene {
    constructor() { super('mundo'); }

    create() {
      G.criarTexturas(this);
      const salvo = G.carregar();
      this.temSave = !!salvo;
      this.p = salvo || G.novoEstado();
      if (!G.livre(this.p.x, this.p.y)) { this.p.x = G.C; this.p.y = G.C; }
      this.recalcular();
      this.jogando = false;
      this.morto = false;
      this.cdItem = 0;
      this.tRegenHp = 0; this.tRegenSp = 0; this.tSalvar = 0;

      this.desenharMapa();
      this.criarHeroi();
      this.monstros = [];
      this.itens = [];
      for (const id in G.MONSTROS) for (let i = 0; i < G.MONSTROS[id].qtd; i++) this.gerarMonstro(id, true);

      this.anel = this.add.image(0, 0, 'anel').setScale(0.5).setDepth(-4e4).setVisible(false);
      this.tweens.add({ targets: this.anel, alpha: 0.45, duration: 480, yoyo: true, repeat: -1 });

      const cam = this.cameras.main;
      cam.setBounds(-G.TW, -G.TH * 3, G.N * G.TW + G.TW * 2, G.N * G.TH + G.TH * 6);
      cam.startFollow(this.h.sombra, false, 0.14, 0.14);
      this.ajustarZoom();
      this.configurarToque();
      G.ui.iniciar(this);
    }

    // ---------- montagem ----------
    desenharMapa() {
      const m = G.mapa;
      for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) {
        const p = G.iso(x, y), t = m.tipo[y][x], v = m.vari[y][x];
        const q = t === 'g' ? 'g' + v : t === 'd' ? 'd' + (v % 2) : t === 's' ? 's0' : 'a' + (v % 2);
        this.add.image(p.x, p.y, 'chao', q).setScale(0.5).setDepth(-1e5);
      }
      for (const o of m.objs) {
        const p = G.iso(o.x, o.y);
        const pedra = o.tipo === 'pedra';
        this.add.image(p.x, p.y + 2, 'sombra').setScale((pedra ? 0.6 : 1.05) * o.esc).setDepth(-5e4);
        this.add.image(p.x + o.dx, p.y + 4, o.tipo)
          .setOrigin(0.5, pedra ? 0.85 : 0.95).setScale(0.5 * o.esc).setDepth(p.y);
      }
    }

    ent(chave, gx, gy, escSombra, origemY) {
      const sombra = this.add.image(0, 0, 'sombra').setScale(0.5 * escSombra).setDepth(-4.5e4);
      const spr = this.add.image(0, 0, chave).setOrigin(0.5, origemY).setScale(0.5);
      const e = { gx, gy, spr, sombra, caminho: [], vel: 2, oy: 0, lx: 0, ly: 0, lunge: 0, fase: Math.random() * 6 };
      this.sync(e);
      return e;
    }

    criarHeroi() {
      const h = (this.h = this.ent('heroi', this.p.x, this.p.y, 1, 0.94));
      Object.assign(h, { vel: 3.4, alvo: null, alvoItem: null, proxAtaque: 0, repath: 0 });
      this.nomeTxt = this.add.text(0, 0, this.p.nome, {
        fontFamily: FONTE, fontSize: '13px', fontStyle: '800', color: '#ffffff',
        stroke: '#2a1d15', strokeThickness: 3, resolution: 2,
      }).setOrigin(0.5, 0).setDepth(9e5);
      this.marca = this.add.image(0, 0, 'marca').setScale(0.5).setDepth(-4e4).setAlpha(0);
    }

    gerarMonstro(id, inicial) {
      const d = G.MONSTROS[id];
      const pt = G.pontoNaZona(d.zona, this.h, inicial ? 5 : 8);
      const m = this.ent(id, pt.x, pt.y, d.sombra, d.ori);
      Object.assign(m, {
        id, d, hp: d.hp, casa: { x: pt.x, y: pt.y }, alvo: null, timer: rand(0.5, 4),
        proxAtaque: 0, repath: 0, vivo: true, voltando: false,
      });
      m.vel = d.vel;
      m.barra = this.add.graphics().setDepth(9e5).setVisible(false);
      this.monstros.push(m);
      if (!inicial) {
        m.spr.setAlpha(0); m.sombra.setAlpha(0);
        this.tweens.add({ targets: [m.spr, m.sombra], alpha: 1, duration: 600 });
      }
    }

    ajustarZoom() {
      const w = window.innerWidth;
      const base = w < 520 ? 0.8 : w < 900 ? 0.95 : 1.2;
      this.cameras.main.setZoom(DPR * base);
    }

    // ---------- entrada ----------
    configurarToque() {
      const cam = this.cameras.main;
      this.input.on('pointerdown', (ptr) => {
        if (!this.jogando || this.morto) return;
        const w = ptr.positionToCamera(cam);
        const m = this.monstroEm(w.x, w.y);
        if (m) { this.mirar(m); return; }
        const it = this.itemEm(w.x, w.y);
        if (it) {
          this.mirar(null);
          this.h.alvoItem = it;
          this.h.caminho = G.caminho(this.h.gx, this.h.gy, it.gx, it.gy);
          return;
        }
        this.andarPara(w.x, w.y, true);
        this.segurando = true;
        this.proxSegurar = this.time.now + 280;
      });
      this.input.on('pointermove', (ptr) => {
        if (!this.segurando || !ptr.isDown || this.morto || this.time.now < this.proxSegurar) return;
        const w = ptr.positionToCamera(cam);
        this.andarPara(w.x, w.y, false);
        this.proxSegurar = this.time.now + 250;
      });
      const soltar = () => { this.segurando = false; };
      this.input.on('pointerup', soltar);
      this.input.on('pointerupoutside', soltar);
    }

    monstroEm(x, y) {
      let melhor = null, md = Infinity;
      for (const m of this.monstros) {
        if (!m.vivo) continue;
        const cx = m.spr.x, cy = m.spr.y - m.spr.displayHeight * 0.45;
        const d = Math.hypot(x - cx, y - cy);
        if (d < Math.max(30, m.spr.displayWidth * 0.62) && d < md) { md = d; melhor = m; }
      }
      return melhor;
    }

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
      h.alvo = m; h.alvoItem = null; h.repath = 0;
      this.anel.setVisible(!!m);
      if (m) this.desenharBarra(m);
      G.ui.alvo(m);
    }

    andarPara(x, y, marcar) {
      const g = G.grade(x, y);
      const h = this.h;
      if (h.alvo) this.mirar(null);
      h.alvoItem = null;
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
      if (!this.jogando || this.morto) return;

      this.tRegenHp += dt; this.tRegenSp += dt; this.tSalvar += dt;
      const p = this.p, der = this.der;
      if (this.tRegenHp >= 5) {
        this.tRegenHp = 0;
        if (p.hp < der.hpMax) { p.hp = Math.min(der.hpMax, p.hp + der.regenHp); G.ui.atualizar(); }
      }
      if (this.tRegenSp >= 6) {
        this.tRegenSp = 0;
        if (p.sp < der.spMax) { p.sp = Math.min(der.spMax, p.sp + der.regenSp); G.ui.atualizar(); }
      }
      if (this.tSalvar >= 10) this.salvar();
    }

    atualizarHeroi(t, dt) {
      const h = this.h;
      if (!this.morto) {
        if (h.alvo) {
          const m = h.alvo;
          if (!m.vivo) this.mirar(null);
          else if (dist(h, m) <= ALCANCE_HEROI) {
            h.caminho = [];
            this.virarPara(h, m);
            if (t >= h.proxAtaque) { this.heroiAtaca(m); h.proxAtaque = t + this.der.atraso; }
          } else if (t >= h.repath || !h.caminho.length) {
            h.caminho = G.caminho(h.gx, h.gy, m.gx, m.gy);
            h.repath = t + 350;
          }
        } else if (h.alvoItem) {
          const it = h.alvoItem;
          if (!it.vivo) h.alvoItem = null;
          else if (dist(h, it) < 0.75) { h.alvoItem = null; h.caminho = []; this.pegar(it); }
          else if (!h.caminho.length) h.caminho = G.caminho(h.gx, h.gy, it.gx, it.gy);
        }
      }
      const andando = !this.morto && this.mover(h, dt);
      h.oy = andando ? -Math.abs(Math.sin(t / 70)) * 3 : 0;
      const p = this.sync(h);
      this.nomeTxt.setPosition(p.x, p.y + 6);
      if (andando) for (const it of this.itens) if (it.vivo && dist(h, it) < 0.45) this.pegar(it);
    }

    atualizarMonstro(m, t, dt) {
      if (!m.vivo) return;
      const d = m.d, h = this.h;
      const dh = dist(m, h);
      const longeDeCasa = Math.hypot(m.gx - m.casa.x, m.gy - m.casa.y);

      if (m.alvo && (this.morto || dh > 11 || longeDeCasa > 14)) {
        m.alvo = null; m.voltando = true;
        m.caminho = G.caminho(m.gx, m.gy, m.casa.x, m.casa.y);
      }
      if (!m.alvo && !m.voltando && d.agressivo && this.jogando && !this.morto && dh <= d.visao) {
        m.alvo = h;
        this.numero(m, '!', '#ffd23f', false);
      }

      if (m.alvo) {
        if (dh <= ALCANCE_MONSTRO) {
          m.caminho = [];
          this.virarPara(m, h);
          if (t >= m.proxAtaque) { this.monstroAtaca(m); m.proxAtaque = t + d.atraso; }
        } else if (t >= m.repath) {
          m.caminho = G.caminho(m.gx, m.gy, h.gx, h.gy, 900);
          m.repath = t + 500;
        }
      } else if (m.voltando) {
        if (!m.caminho.length) {
          m.voltando = false;
          m.hp = d.hp; m.barra.setVisible(false);
        }
      } else {
        m.timer -= dt;
        if (m.timer <= 0 && !m.caminho.length) {
          m.timer = rand(2, 6);
          const tx = Math.round(m.casa.x + rand(-3, 3)), ty = Math.round(m.casa.y + rand(-3, 3));
          if (G.livre(tx, ty)) m.caminho = G.caminho(m.gx, m.gy, tx, ty, 400);
        }
      }

      const andando = this.mover(m, dt, m.alvo ? 1.15 : m.voltando ? 1.3 : 0.6);
      m.fase += dt * (andando ? d.passo : 2.5);
      if (m.id === 'gosminha') {
        const s = Math.abs(Math.sin(m.fase));
        m.oy = -s * (andando ? 7 : 2);
        const q = Math.cos(m.fase * 2) * (andando ? 0.07 : 0.04);
        m.spr.setScale(0.5 * (1 + q), 0.5 * (1 - q));
      } else if (m.id === 'cogumelo') {
        m.oy = andando ? -Math.abs(Math.sin(m.fase)) * 5 : 0;
        m.spr.setAngle(andando ? 0 : Math.sin(m.fase) * 3);
      } else {
        m.oy = andando ? -Math.abs(Math.sin(m.fase)) * 2.5 : Math.sin(m.fase) * 0.6;
      }
      const p = this.sync(m);
      m.barra.setPosition(p.x, p.y + 5);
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
    heroiAtaca(m) {
      const der = this.der, d = m.d;
      this.golpe(this.h, m);
      const crit = Math.random() * 100 < der.crit;
      const acerta = crit || Math.random() * 100 < G.chanceAcerto(der, d);
      m.alvo = this.h; m.voltando = false;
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

    monstroAtaca(m) {
      if (this.morto) return;
      const d = m.d, der = this.der, p = this.p, h = this.h;
      this.golpe(m, h);
      if (!h.alvo && !h.caminho.length && !h.alvoItem) this.mirar(m);
      if (Math.random() * 100 >= G.chanceSofrer(der, d)) { this.numero(h, 'Esquivou', '#9fd8ff', false); return; }
      const dano = Math.max(1, randi(d.atk[0], d.atk[1]) - der.def);
      p.hp = Math.max(0, p.hp - dano);
      this.piscar(h.spr, 0xff7060);
      this.numero(h, dano, '#ff6b5b', false);
      G.ui.atualizar();
      if (p.hp <= 0) this.morrer(m);
    }

    matar(m) {
      m.vivo = false;
      m.barra.destroy();
      if (this.h.alvo === m) this.mirar(null);
      const d = m.d;
      G.ui.log(`Você venceu: ${d.nome}. +${d.xp} XP base, +${d.xpc} XP classe.`, 'xp');
      this.ganharXp(d.xp, d.xpc);
      for (const [item, chance] of d.drops) if (Math.random() < chance) this.soltarItem(item, m.gx, m.gy);
      this.tweens.add({ targets: m.spr, alpha: 0, scaleY: 0.08, scaleX: 0.7, duration: 360, onComplete: () => m.spr.destroy() });
      this.tweens.add({ targets: m.sombra, alpha: 0, duration: 360, onComplete: () => m.sombra.destroy() });
      this.monstros.splice(this.monstros.indexOf(m), 1);
      this.time.delayedCall(randi(9000, 15000), () => this.gerarMonstro(m.id, false));
    }

    morrer(m) {
      this.morto = true;
      const h = this.h;
      h.caminho = []; this.mirar(null);
      h.spr.setTint(0x9a9a9a).setAngle(h.spr.flipX ? 80 : -80);
      G.ui.log(`Você foi derrotado por ${m.d.nome}.`, 'perigo');
      G.ui.morte(true);
    }

    reviver() {
      const p = this.p, h = this.h;
      const perda = Math.floor(G.xpBase(p.nivel) * 0.01);
      p.xp = Math.max(0, p.xp - perda);
      p.hp = Math.round(this.der.hpMax * 0.6);
      p.sp = Math.max(p.sp, Math.round(this.der.spMax * 0.5));
      h.gx = G.C; h.gy = G.C; h.caminho = [];
      h.spr.clearTint().setAngle(0);
      this.morto = false;
      G.ui.morte(false);
      G.ui.log('Você voltou à vida no centro da campina.', 'info');
      G.ui.atualizar();
      this.salvar();
    }

    // ---------- progressão ----------
    // Recalcula os valores derivados; HP/SP vazios (personagem novo) começam cheios.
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
      const t = this.add.text(p.x + rand(-6, 6), p.y - e.spr.displayHeight * 0.95, String(txt), {
        fontFamily: FONTE, fontSize: grande ? '26px' : '18px', fontStyle: '900', color: cor,
        stroke: '#2a1d15', strokeThickness: 4, resolution: 2,
      }).setOrigin(0.5).setDepth(1e6);
      if (grande) { t.setScale(0.5); this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' }); }
      this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, delay: 250, duration: 750, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
    }

    faiscas(e, n) {
      const p = G.iso(e.gx, e.gy), cy = p.y - e.spr.displayHeight * 0.45;
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), r = rand(12, 22);
        const s = this.add.image(p.x, cy, 'faisca').setScale(0.5).setDepth(1e6 - 1);
        this.tweens.add({ targets: s, x: p.x + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.7, alpha: 0, scale: 0.15, duration: 320, onComplete: () => s.destroy() });
      }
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
      this.jogando = true;
      G.ui.atualizar();
      this.salvar();
    }

    novoJogo(nome) {
      G.apagar();
      this.p = G.novoEstado(nome);
      this.recalcular();
      const h = this.h;
      h.gx = this.p.x; h.gy = this.p.y; h.caminho = [];
      this.mirar(null);
      this.temSave = false;
    }

    salvar() {
      this.tSalvar = 0;
      if (!this.jogando) return;
      const p = this.p;
      p.x = Math.round(this.h.gx); p.y = Math.round(this.h.gy);
      G.salvar(p);
    }
  }

  function iniciar() {
    const jogo = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'jogo',
      backgroundColor: '#5d9a44',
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
    document.getElementById('carregando').textContent =
      'Não foi possível carregar o motor do jogo. Recarregue a página.';
    return;
  }
  const fontes = document.fonts
    ? Promise.race([
      Promise.all([
        document.fonts.load('800 16px Nunito'),
        document.fonts.load('900 18px Nunito'),
        document.fonts.load('700 20px Cinzel'),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {})
    : Promise.resolve();
  fontes.then(iniciar);
})();
