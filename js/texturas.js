// Arte provisória desenhada por código (Canvas 2D) em resolução dobrada.
// Cada textura é criada em K× e exibida com escala 1/K para ficar nítida em telas de alta densidade.
(function () {
  'use strict';
  const G = window.G;
  const K = 2;
  const OUT = '#2a1d15';
  const TAU = Math.PI * 2;

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function poli(c, pts) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }
  function pinta(c, cor, lw) {
    c.fillStyle = cor; c.fill();
    if (lw !== 0) { c.lineWidth = lw || 2; c.strokeStyle = OUT; c.stroke(); }
  }

  // ---------- chão ----------
  const FW = 68, FH = 36; // losango de 64×32 com 2px de sobra para não aparecer emenda
  function losango(c) { poli(c, [[34, 0.5], [67.5, 18], [34, 35.5], [0.5, 18]]); }

  function desenhaChao(c, tipo, v) {
    const r = G.rng(tipo.charCodeAt(0) * 31 + v * 7 + 3);
    if (tipo === 'g') {
      c.fillStyle = ['#71b14d', '#6aaa48', '#76b652', '#6dae4b'][v];
      c.fillRect(0, 0, FW, FH);
      if (v === 2) {
        c.fillStyle = 'rgba(40,90,30,.12)';
        ell(c, 24 + r() * 20, 14 + r() * 8, 12, 5); c.fill();
      }
      c.lineWidth = 1;
      for (let i = 0; i < 11; i++) {
        const x = 8 + r() * 52, y = 7 + r() * 22, claro = r() < 0.4;
        c.strokeStyle = claro ? 'rgba(190,235,140,.55)' : 'rgba(35,85,28,.5)';
        c.beginPath(); c.moveTo(x - 1.6, y + 1.2); c.lineTo(x, y - 2); c.lineTo(x + 1.6, y + 1.2); c.stroke();
      }
      if (v === 3) {
        for (let i = 0; i < 4; i++) {
          const x = 12 + r() * 44, y = 9 + r() * 18;
          c.fillStyle = r() < 0.5 ? '#fff6e0' : '#ffd84a';
          for (let k = 0; k < 4; k++) { circ(c, x + Math.cos(k * 1.57) * 1.4, y + Math.sin(k * 1.57) * 0.9, 1.1); c.fill(); }
          c.fillStyle = '#e08a2a'; circ(c, x, y, 0.8); c.fill();
        }
      }
    } else if (tipo === 'd') {
      c.fillStyle = v % 2 ? '#c09661' : '#c69d67';
      c.fillRect(0, 0, FW, FH);
      for (let i = 0; i < 9; i++) {
        const x = 10 + r() * 48, y = 8 + r() * 20;
        c.fillStyle = '#a57d4c'; ell(c, x, y, 1.8 + r(), 1.1); c.fill();
        c.fillStyle = '#dcbb88'; ell(c, x - 0.5, y - 0.6, 0.9, 0.5); c.fill();
      }
    } else if (tipo === 's') {
      c.fillStyle = '#e3cf96';
      c.fillRect(0, 0, FW, FH);
      c.fillStyle = '#ccb676';
      for (let i = 0; i < 14; i++) { circ(c, 8 + r() * 52, 7 + r() * 22, 0.7); c.fill(); }
    } else {
      const gr = c.createLinearGradient(0, 0, 0, FH);
      gr.addColorStop(0, v % 2 ? '#54a8de' : '#4fa3dc');
      gr.addColorStop(1, '#3a8bc6');
      c.fillStyle = gr; c.fillRect(0, 0, FW, FH);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const x = 14 + r() * 36, y = 10 + r() * 16;
        c.beginPath(); c.arc(x, y + 6, 6, 1.25 * Math.PI, 1.75 * Math.PI); c.stroke();
      }
    }
  }

  // ---------- desenhos ----------
  const DESENHOS = {
    arvore: [76, 104, (c) => {
      rr(c, 32, 64, 12, 34, 4); pinta(c, '#7a5232');
      c.fillStyle = '#5e3e25'; c.fillRect(39, 67, 3.5, 29);
      const bolas = [[38, 46, 24], [20, 58, 15], [56, 58, 15], [38, 25, 17], [23, 36, 14], [53, 36, 14]];
      c.lineWidth = 5; c.strokeStyle = OUT;
      bolas.forEach(([x, y, r]) => { circ(c, x, y, r); c.stroke(); });
      c.fillStyle = '#3c8639';
      bolas.forEach(([x, y, r]) => { circ(c, x, y, r); c.fill(); });
      c.fillStyle = '#2f6e31';
      bolas.forEach(([x, y, r]) => { circ(c, x + r * 0.1, y + r * 0.35, r * 0.6); c.fill(); });
      c.fillStyle = '#4c9b44';
      bolas.forEach(([x, y, r]) => { circ(c, x - r * 0.2, y - r * 0.25, r * 0.62); c.fill(); });
      c.fillStyle = '#6dbb56';
      bolas.forEach(([x, y, r]) => { circ(c, x - r * 0.38, y - r * 0.45, r * 0.28); c.fill(); });
    }],
    pinheiro: [60, 104, (c) => {
      rr(c, 26, 84, 8, 16, 3); pinta(c, '#6e4a2c');
      const tiers = [[30, 10, 14, 40], [30, 26, 8, 62], [30, 44, 3, 88]];
      const tri = ([x, top, lado, base]) => poli(c, [[x, top], [lado, base], [60 - lado, base]]);
      c.lineWidth = 4; c.strokeStyle = OUT;
      tiers.slice().reverse().forEach((t) => { tri(t); c.stroke(); });
      tiers.slice().reverse().forEach((t) => {
        tri(t); c.fillStyle = '#2e7a4e'; c.fill();
        const [x, top, lado, base] = t;
        poli(c, [[x, top], [lado + 2, base - 1], [x - 2, base - 1]]); c.fillStyle = '#3f9461'; c.fill();
      });
    }],
    pedra: [44, 32, (c) => {
      poli(c, [[4, 26], [7, 13], [17, 5], [31, 5], [40, 14], [41, 26], [30, 30], [12, 30]]); pinta(c, '#8a9098');
      poli(c, [[9, 14], [18, 7], [30, 7], [37, 14], [27, 18], [14, 18]]); pinta(c, '#b7bdc4', 0);
      c.strokeStyle = '#5d636b'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(25, 19); c.lineTo(28, 24); c.lineTo(26, 28); c.stroke();
      c.fillStyle = '#6da64c'; ell(c, 15, 9.5, 4, 2); c.fill();
    }],
    sombra: [40, 16, (c) => { c.fillStyle = 'rgba(0,0,0,.26)'; ell(c, 20, 8, 19, 7); c.fill(); }],
    marca: [34, 18, (c) => {
      c.strokeStyle = '#fffbe8'; c.lineWidth = 2.2; ell(c, 17, 9, 14, 6.5); c.stroke();
    }],
    anel: [48, 24, (c) => {
      c.strokeStyle = '#ff5544'; c.lineWidth = 2.6; ell(c, 24, 12, 20, 8.5); c.stroke();
      c.strokeStyle = 'rgba(255,90,70,.4)'; c.lineWidth = 1.2; ell(c, 24, 12, 15, 6); c.stroke();
    }],
    brilho: [64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, 'rgba(255,248,200,1)');
      g.addColorStop(0.4, 'rgba(255,214,90,.7)');
      g.addColorStop(1, 'rgba(255,190,40,0)');
      c.fillStyle = g; circ(c, 32, 32, 31); c.fill();
    }],
    faisca: [14, 14, (c) => {
      poli(c, [[7, 0], [8.6, 5.4], [14, 7], [8.6, 8.6], [7, 14], [5.4, 8.6], [0, 7], [5.4, 5.4]]);
      c.fillStyle = '#fff6c8'; c.fill();
    }],

    heroi: [40, 60, (c) => {
      rr(c, 13.5, 44, 5.5, 11, 2); pinta(c, '#4a3423');
      rr(c, 21, 44, 5.5, 11, 2); pinta(c, '#4a3423');
      rr(c, 12, 52, 8, 5, 2); pinta(c, '#2d1f15');
      rr(c, 20.5, 52, 8, 5, 2); pinta(c, '#2d1f15');
      rr(c, 5.5, 30, 6, 13, 3); pinta(c, '#f0c6a0');
      rr(c, 28.5, 30, 6, 13, 3); pinta(c, '#f0c6a0');
      rr(c, 10, 28, 20, 19, 5); pinta(c, '#e4d1a2');
      c.fillStyle = '#cbb582'; c.fillRect(21, 30, 7.5, 15.5);
      c.fillStyle = '#7a4d28'; c.fillRect(11, 39.5, 18, 3);
      c.fillStyle = '#e8c04a'; c.fillRect(18.5, 39.5, 3, 3);
      rr(c, 24, 28, 5, 11, 2); pinta(c, '#c2453b', 1.5);
      rr(c, 10.5, 25.5, 19, 5, 2.5); pinta(c, '#c2453b', 1.8);
      circ(c, 20, 17, 10); pinta(c, '#f0c6a0');
      c.beginPath();
      c.moveTo(9.5, 18);
      c.quadraticCurveTo(8, 5, 20, 5.2);
      c.quadraticCurveTo(32, 5, 30.5, 18);
      c.lineTo(28, 13); c.lineTo(25, 15.5); c.lineTo(22, 11.5); c.lineTo(18, 14.5); c.lineTo(14, 11.5); c.lineTo(12, 15);
      c.closePath();
      pinta(c, '#6b3e22');
      c.fillStyle = '#8a5530'; ell(c, 16, 8.5, 4, 1.6); c.fill();
      c.fillStyle = OUT; rr(c, 15, 17, 2.4, 3.6, 1.2); c.fill(); rr(c, 22.6, 17, 2.4, 3.6, 1.2); c.fill();
      c.fillStyle = 'rgba(230,110,100,.45)'; ell(c, 13.5, 22, 2, 1.2); c.fill(); ell(c, 26.5, 22, 2, 1.2); c.fill();
    }],

    gosminha: [36, 32, (c) => {
      c.beginPath();
      c.moveTo(4, 26);
      c.quadraticCurveTo(1, 8, 18, 6);
      c.quadraticCurveTo(35, 8, 32, 26);
      c.quadraticCurveTo(18, 31.5, 4, 26);
      c.closePath();
      const g = c.createLinearGradient(0, 6, 0, 30);
      g.addColorStop(0, '#a6e870'); g.addColorStop(1, '#58a83e');
      pinta(c, g, 2.2);
      c.beginPath(); c.moveTo(18, 6.5); c.quadraticCurveTo(19, 1, 25, 1.5); c.quadraticCurveTo(22, 6, 18, 6.5); pinta(c, '#3f8f3a', 1.5);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.save(); c.translate(10, 13); c.rotate(-0.6); ell(c, 0, 0, 3.6, 2); c.fill(); c.restore();
      c.fillStyle = OUT; ell(c, 13, 18, 2.3, 3.2); c.fill(); ell(c, 23, 18, 2.3, 3.2); c.fill();
      c.fillStyle = '#fff'; circ(c, 13.7, 16.8, 0.9); c.fill(); circ(c, 23.7, 16.8, 0.9); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.3; c.beginPath(); c.arc(18, 21.5, 2.2, 0.2, Math.PI - 0.2); c.stroke();
    }],

    cogumelo: [36, 42, (c) => {
      ell(c, 12, 38, 4.5, 2.6); pinta(c, '#d9c39a', 1.6);
      ell(c, 24, 38, 4.5, 2.6); pinta(c, '#d9c39a', 1.6);
      rr(c, 10.5, 19, 15, 19, 6); pinta(c, '#f5e8cb');
      c.fillStyle = OUT; ell(c, 14.5, 27, 1.6, 2.4); c.fill(); ell(c, 21.5, 27, 1.6, 2.4); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.arc(18, 30.5, 1.8, 0.3, Math.PI - 0.3); c.stroke();
      c.beginPath();
      c.moveTo(2, 20);
      c.quadraticCurveTo(2, 2, 18, 2);
      c.quadraticCurveTo(34, 2, 34, 20);
      c.quadraticCurveTo(18, 25, 2, 20);
      c.closePath();
      const g = c.createLinearGradient(0, 2, 0, 22);
      g.addColorStop(0, '#ec7350'); g.addColorStop(1, '#c4462e');
      pinta(c, g, 2.2);
      c.fillStyle = '#fff4e2';
      [[11, 9, 3.2], [23, 7.5, 2.6], [28, 15, 2.2], [17, 15.5, 2.3], [6.5, 15, 1.6]].forEach(([x, y, r]) => { circ(c, x, y, r); c.fill(); });
    }],

    lobo: [60, 44, (c) => {
      c.beginPath(); c.moveTo(12, 22); c.quadraticCurveTo(2, 20, 3, 8); c.quadraticCurveTo(9, 14, 15, 18); c.closePath(); pinta(c, '#7d808b');
      [[14, 30], [22, 31], [37, 31], [45, 30]].forEach(([x, y], i) => { rr(c, x, y, 6, 11, 2.5); pinta(c, i % 3 ? '#80838e' : '#666973'); });
      ell(c, 29, 24, 19, 10.5); pinta(c, '#8f929c', 2.2);
      c.fillStyle = '#c9cbd2'; ell(c, 31, 29.5, 12, 3.6); c.fill();
      c.fillStyle = '#767984'; ell(c, 24, 18, 11, 3.5); c.fill();
      poli(c, [[40, 11], [42, 1.5], [47, 9]]); pinta(c, '#7d808b', 1.8);
      poli(c, [[46, 9], [50, 1], [53, 10]]); pinta(c, '#8f929c', 1.8);
      c.beginPath();
      c.moveTo(38, 18); c.quadraticCurveTo(39, 7, 49, 8);
      c.quadraticCurveTo(53, 9, 54, 13); c.lineTo(59, 17); c.quadraticCurveTo(59, 21, 55, 22);
      c.quadraticCurveTo(46, 26, 38, 18); c.closePath();
      pinta(c, '#9a9da7', 2.2);
      c.fillStyle = '#d9dbe0'; ell(c, 53, 20, 4, 1.8); c.fill();
      c.fillStyle = OUT; circ(c, 58, 17.3, 1.6); c.fill();
      c.fillStyle = '#f2c230'; ell(c, 48, 13.5, 2.2, 1.7); c.fill();
      c.fillStyle = OUT; circ(c, 48.6, 13.5, 0.9); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.4; c.beginPath(); c.moveTo(45, 10.5); c.lineTo(50.5, 12); c.stroke();
    }],

    pocao: [20, 24, (c) => {
      circ(c, 10, 15.5, 7.5); pinta(c, '#d63c3c', 1.8);
      rr(c, 7, 4.5, 6, 6, 1.5); pinta(c, '#dfe9ee', 1.6);
      rr(c, 6.5, 1, 7, 4, 1.5); pinta(c, '#9b6a3c', 1.6);
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 7, 13, 1.6, 2.6); c.fill();
    }],
    gosma: [20, 16, (c) => {
      c.beginPath(); c.moveTo(3, 13); c.quadraticCurveTo(2, 4, 10, 3.5); c.quadraticCurveTo(18, 4, 17, 13); c.quadraticCurveTo(10, 15.5, 3, 13); c.closePath();
      pinta(c, '#8fd662', 1.6);
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 7, 7, 2, 1.2); c.fill();
    }],
    esporo: [18, 18, (c) => {
      circ(c, 9, 9.5, 7); pinta(c, '#d9b77a', 1.6);
      c.fillStyle = '#a9824a';
      [[6, 8], [11, 6.5], [11.5, 12], [6.5, 12.5]].forEach(([x, y]) => { circ(c, x, y, 1.2); c.fill(); });
      c.fillStyle = 'rgba(255,255,255,.6)'; circ(c, 6, 6, 1.4); c.fill();
    }],
    pelo: [22, 16, (c) => {
      c.beginPath(); c.moveTo(2, 12);
      c.quadraticCurveTo(4, 3, 9, 5); c.quadraticCurveTo(12, 1, 15, 5); c.quadraticCurveTo(21, 4, 20, 12);
      c.quadraticCurveTo(11, 15.5, 2, 12); c.closePath();
      pinta(c, '#9a9da7', 1.6);
      c.strokeStyle = '#c9cbd2'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(7, 10); c.lineTo(9, 7); c.moveTo(12, 10); c.lineTo(13, 6.5); c.stroke();
    }],
  };

  G.criarTexturas = function (scene) {
    const T = scene.textures;
    function tela(chave, w, h, desenho) {
      if (T.exists(chave)) T.remove(chave);
      const t = T.createCanvas(chave, Math.ceil(w * K), Math.ceil(h * K));
      const c = t.getContext();
      c.save(); c.scale(K, K); c.lineJoin = 'round'; c.lineCap = 'round';
      desenho(c, w, h);
      c.restore();
      t.refresh();
      return t;
    }

    const quadros = ['g0', 'g1', 'g2', 'g3', 'd0', 'd1', 's0', 'a0', 'a1'];
    const chao = tela('chao', FW * quadros.length, FH, (c) => {
      quadros.forEach((q, i) => {
        c.save(); c.translate(i * FW, 0); losango(c); c.clip();
        desenhaChao(c, q[0], Number(q[1]));
        c.restore();
      });
    });
    quadros.forEach((q, i) => chao.add(q, 0, i * FW * K, 0, FW * K, FH * K));

    for (const chave in DESENHOS) {
      const [w, h, fn] = DESENHOS[chave];
      tela(chave, w, h, fn);
    }

    G.icones = {};
    for (const id in G.ITENS) G.icones[id] = T.get(id).getSourceImage().toDataURL();
  };
})();
