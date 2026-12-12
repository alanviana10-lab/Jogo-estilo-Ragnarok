// Arte provisória desenhada por código (Canvas 2D) em resolução dobrada.
// Cada textura é criada em K× e exibida com escala 1/K para ficar nítida em telas de alta densidade.
(function () {
  'use strict';
  const G = window.G;
  const K = 2;
  const OUT = '#2a1d15';
  const TAU = Math.PI * 2;

  // ---------- primitivas ----------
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
  function grad(c, y0, y1, a, b) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, a); g.addColorStop(1, b);
    return g;
  }
  function olhos(c, x1, x2, y, rx, ry) {
    c.fillStyle = OUT; ell(c, x1, y, rx, ry); c.fill(); ell(c, x2, y, rx, ry); c.fill();
    c.fillStyle = '#fff'; circ(c, x1 + rx * 0.3, y - ry * 0.35, rx * 0.4); c.fill(); circ(c, x2 + rx * 0.3, y - ry * 0.35, rx * 0.4); c.fill();
  }

  // ---------- v0.20: luz e sombra (a luz vem do alto, à esquerda) ----------
  // Mistura duas cores '#rrggbb': t = 0 dá a primeira, t = 1 dá a segunda
  function mistura(a, b, t) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const canal = (s) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
    return `rgb(${canal(16)},${canal(8)},${canal(0)})`;
  }
  const clareia = (cor, t) => mistura(cor, '#fffbea', t); // luz quente
  const sombreia = (cor, t) => mistura(cor, '#1f1838', t); // sombra fria, puxada para o roxo
  function radial(c, x, y, r, paradas) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    paradas.forEach(([t, cor]) => g.addColorStop(t, cor));
    return g;
  }
  // Pinta só dentro da forma: a luz, a sombra e a textura ficam recortadas nela
  function dentro(c, caminho, fn) { c.save(); caminho(); c.clip(); fn(); c.restore(); }
  function contorno(c, caminho, lw) { caminho(); c.lineWidth = lw || 2; c.strokeStyle = OUT; c.stroke(); }
  // Luz de borda: a própria forma, deslocada, riscada por dentro dela
  function borda(c, caminho, dx, dy, cor, lw) {
    dentro(c, caminho, () => { c.save(); c.translate(dx, dy); caminho(); c.restore(); c.strokeStyle = cor; c.lineWidth = lw; c.stroke(); });
  }
  // Círculo com bolinhas na borda (folhagem); só acrescenta ao caminho atual
  function nuvem(c, x, y, r, n, fase) {
    const kc = 1.28 / Math.cos(Math.PI / n), rv = r * 0.93;
    for (let i = 0; i <= n; i++) {
      const ang = fase + (i / n) * TAU;
      const px = x + Math.cos(ang) * rv, py = y + Math.sin(ang) * rv;
      if (!i) c.moveTo(px, py);
      else { const am = ang - Math.PI / n; c.quadraticCurveTo(x + Math.cos(am) * rv * kc, y + Math.sin(am) * rv * kc, px, py); }
    }
    c.closePath();
  }

  // ---------- chão ----------
  const FW = 68, FH = 36; // losango de 64×32 com sobra para não aparecer emenda
  function losango(c) { poli(c, [[34, 0.5], [67.5, 18], [34, 35.5], [0.5, 18]]); }

  const CHAO = {
    g: { base: ['#71b14d', '#6aaa48', '#76b652', '#6dae4b'], escuro: 'rgba(35,85,28,.5)', claro: 'rgba(190,235,140,.55)', flor: true },
    f: { base: ['#4f8f3e', '#4a893a', '#548f41', '#4c8b3c'], escuro: 'rgba(20,55,18,.55)', claro: 'rgba(140,190,100,.45)', folhas: true },
    c: { base: ['#c2b465', '#bbad5e', '#c7ba6c', '#bfb163'], escuro: 'rgba(120,95,40,.5)', claro: 'rgba(240,225,160,.6)', flor: true },
  };

  function desenhaChao(c, tipo, v) {
    const r = G.rng(tipo.charCodeAt(0) * 31 + v * 7 + 3);
    const def = CHAO[tipo];
    if (def) {
      c.fillStyle = def.base[v]; c.fillRect(0, 0, FW, FH);
      if (v === 2) { c.fillStyle = 'rgba(0,0,0,.07)'; ell(c, 24 + r() * 20, 14 + r() * 8, 12, 5); c.fill(); }
      c.lineWidth = 1;
      for (let i = 0; i < 11; i++) {
        const x = 8 + r() * 52, y = 7 + r() * 22;
        c.strokeStyle = r() < 0.4 ? def.claro : def.escuro;
        c.beginPath(); c.moveTo(x - 1.6, y + 1.2); c.lineTo(x, y - 2); c.lineTo(x + 1.6, y + 1.2); c.stroke();
      }
      if (def.folhas) {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = r() < 0.5 ? 'rgba(150,110,50,.55)' : 'rgba(190,150,60,.5)';
          ell(c, 10 + r() * 48, 8 + r() * 20, 1.8, 1); c.fill();
        }
      }
      if (v === 3 && def.flor) {
        const cores = tipo === 'c' ? ['#f0e2b0', '#e8a23c'] : ['#fff6e0', '#ffd84a'];
        for (let i = 0; i < 4; i++) {
          const x = 12 + r() * 44, y = 9 + r() * 18;
          c.fillStyle = cores[r() < 0.5 ? 0 : 1];
          for (let k = 0; k < 4; k++) { circ(c, x + Math.cos(k * 1.57) * 1.4, y + Math.sin(k * 1.57) * 0.9, 1.1); c.fill(); }
          c.fillStyle = '#e08a2a'; circ(c, x, y, 0.8); c.fill();
        }
      }
      if (v === 3 && def.folhas) {
        for (let i = 0; i < 3; i++) {
          const x = 14 + r() * 40, y = 10 + r() * 16;
          c.fillStyle = '#d9cbb0'; ell(c, x, y, 2.4, 1.2); c.fill();
          c.fillStyle = '#b05a3a'; ell(c, x, y - 1.2, 2.2, 1.3); c.fill();
        }
      }
    } else if (tipo === 'd') {
      c.fillStyle = v % 2 ? '#c09661' : '#c69d67'; c.fillRect(0, 0, FW, FH);
      for (let i = 0; i < 9; i++) {
        const x = 10 + r() * 48, y = 8 + r() * 20;
        c.fillStyle = '#a57d4c'; ell(c, x, y, 1.8 + r(), 1.1); c.fill();
        c.fillStyle = '#dcbb88'; ell(c, x - 0.5, y - 0.6, 0.9, 0.5); c.fill();
      }
    } else if (tipo === 's') {
      c.fillStyle = '#e3cf96'; c.fillRect(0, 0, FW, FH);
      c.fillStyle = '#ccb676';
      for (let i = 0; i < 14; i++) { circ(c, 8 + r() * 52, 7 + r() * 22, 0.7); c.fill(); }
    } else if (tipo === 'a') {
      c.fillStyle = grad(c, 0, FH, v % 2 ? '#54a8de' : '#4fa3dc', '#3a8bc6'); c.fillRect(0, 0, FW, FH);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const x = 14 + r() * 36, y = 10 + r() * 16;
        c.beginPath(); c.arc(x, y + 6, 6, 1.25 * Math.PI, 1.75 * Math.PI); c.stroke();
      }
    } else if (tipo === 'p') {
      c.fillStyle = v % 2 ? '#b9b2a4' : '#c1baac'; c.fillRect(0, 0, FW, FH);
      // pedras do calçamento em losangos menores
      c.strokeStyle = 'rgba(80,70,60,.35)'; c.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        c.beginPath(); c.moveTo(34 - k * 8.5, k * 4.5); c.lineTo(68 - k * 8.5, 18 + k * 4.5); c.stroke();
        c.beginPath(); c.moveTo(34 + k * 8.5, k * 4.5); c.lineTo(k * 8.5, 18 + k * 4.5); c.stroke();
      }
      for (let i = 0; i < 6; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.07)'; ell(c, 10 + r() * 48, 8 + r() * 20, 3, 1.5); c.fill(); }
    } else if (tipo === 'k') {
      c.fillStyle = v % 2 ? '#4a4252' : '#4f4757'; c.fillRect(0, 0, FW, FH);
      for (let i = 0; i < 8; i++) {
        const x = 10 + r() * 48, y = 8 + r() * 20;
        c.fillStyle = '#3a3341'; ell(c, x, y, 2.4 + r() * 2, 1.3); c.fill();
        c.fillStyle = 'rgba(190,170,210,.25)'; ell(c, x - 0.6, y - 0.6, 1.1, 0.5); c.fill();
      }
      if (r() < 0.5) { c.fillStyle = 'rgba(240,170,60,.35)'; circ(c, 14 + r() * 40, 10 + r() * 16, 0.9); c.fill(); }
    } else if (tipo === 'x') {
      c.fillStyle = '#0d0b12'; c.fillRect(0, 0, FW, FH);
    } else if (tipo === 'r') {
      c.fillStyle = v % 2 ? '#a69a7c' : '#ada184'; c.fillRect(0, 0, FW, FH);
      for (let i = 0; i < 8; i++) {
        const x = 10 + r() * 48, y = 8 + r() * 20;
        c.fillStyle = '#8c8168'; ell(c, x, y, 2.5 + r() * 2, 1.4); c.fill();
        c.fillStyle = '#c7bc9e'; ell(c, x - 0.6, y - 0.6, 1.2, 0.6); c.fill();
      }
    }
  }

  // ---------- pessoas (herói e NPCs) ----------
  // o: { pele, cabelo, roupa, sombraRoupa, calca, detalhe, saia, chapeu, arma, barba }
  function pessoa(c, o) {
    const pele = o.pele || '#f0c6a0';
    if (o.asas) {
      for (const sx of [-1, 1]) {
        c.save(); c.translate(20, 32); c.scale(sx, 1);
        c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(22, -16, 19, 4); c.quadraticCurveTo(14, 2, 15, 8); c.quadraticCurveTo(9, 6, 4, 6); c.closePath();
        pinta(c, '#fbf6ea', 1.6);
        c.strokeStyle = 'rgba(200,180,140,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(8, 2); c.lineTo(17, -6); c.stroke();
        c.restore();
      }
    }
    // arma atrás
    if (o.arma === 'lanca') { c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.moveTo(35, 54); c.lineTo(35, 4); c.stroke(); c.strokeStyle = '#8a6a44'; c.lineWidth = 1.8; c.stroke(); poli(c, [[35, 0], [38, 7], [32, 7]]); pinta(c, '#d9dde2', 1.5); }
    if (o.arma === 'cajado') { c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.moveTo(35, 55); c.lineTo(35, 12); c.stroke(); c.strokeStyle = '#7a5232'; c.lineWidth = 1.8; c.stroke(); circ(c, 35, 10, 3.5); pinta(c, '#8fd3ff', 1.5); }
    if (o.arma === 'arco') {
      // arco atrás do corpo, aparecendo dos dois lados
      c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.arc(22, 34, 16, -1.25, 1.25); c.stroke();
      c.strokeStyle = '#a8743e'; c.lineWidth = 1.8; c.stroke();
      c.strokeStyle = '#f4efe2'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(27, 18.8); c.lineTo(27, 49.2); c.stroke();
    }
    if (o.capa) { poli(c, [[11, 27], [29, 27], [32, 52], [8, 52]]); pinta(c, o.capa); }
    // pernas
    if (o.saia) {
      poli(c, [[11, 38], [29, 38], [32, 54], [8, 54]]); pinta(c, o.roupa);
      c.fillStyle = o.sombraRoupa; poli(c, [[21, 38], [29, 38], [32, 54], [22, 54]]); c.fill();
      rr(c, 12, 53, 7, 4, 2); pinta(c, '#3a2a1c'); rr(c, 21, 53, 7, 4, 2); pinta(c, '#3a2a1c');
    } else {
      rr(c, 13.5, 44, 5.5, 11, 2); pinta(c, o.calca || '#4a3423');
      rr(c, 21, 44, 5.5, 11, 2); pinta(c, o.calca || '#4a3423');
      rr(c, 12, 52, 8, 5, 2); pinta(c, '#2d1f15');
      rr(c, 20.5, 52, 8, 5, 2); pinta(c, '#2d1f15');
    }
    // braços e tronco
    rr(c, 5.5, 30, 6, 13, 3); pinta(c, o.manga || pele);
    rr(c, 28.5, 30, 6, 13, 3); pinta(c, o.manga || pele);
    rr(c, 10, 28, 20, 19, 5); pinta(c, o.roupa);
    c.fillStyle = o.sombraRoupa; c.fillRect(21, 30, 7.5, 15.5);
    if (o.cinto !== false) { c.fillStyle = o.cinto || '#7a4d28'; c.fillRect(11, 39.5, 18, 3); c.fillStyle = '#e8c04a'; c.fillRect(18.5, 39.5, 3, 3); }
    if (o.detalhe) { rr(c, 10.5, 25.5, 19, 5, 2.5); pinta(c, o.detalhe, 1.8); }
    if (o.lenco) { rr(c, 24, 28, 5, 11, 2); pinta(c, o.detalhe, 1.5); }
    if (o.emblema) { circ(c, 16, 34, 2.6); pinta(c, o.emblema, 1.2); }
    if (o.arma === 'faca') { c.save(); c.translate(32, 44); c.rotate(-0.4); rr(c, -1.2, -10, 2.6, 10, 1); pinta(c, '#dfe4ea', 1.4); rr(c, -2.6, -1, 5.4, 3, 1); pinta(c, '#7a4d28', 1.2); c.restore(); }
    if (o.arma === 'adagas') {
      for (const [x, ang] of [[32, -0.35], [8, 0.35]]) { c.save(); c.translate(x, 44); c.rotate(ang); rr(c, -1.3, -12, 3, 12, 1); pinta(c, '#dfe4ea', 1.5); rr(c, -3, -1, 6.4, 2.6, 1); pinta(c, '#7a2f3a', 1.3); c.restore(); }
    }
    if (o.arma === 'machado') {
      c.save(); c.translate(32, 46); c.rotate(-0.25);
      rr(c, -1.4, -26, 3, 27, 1); pinta(c, '#8a6038', 1.5);
      c.beginPath(); c.moveTo(1, -25); c.quadraticCurveTo(11, -24, 10, -14); c.quadraticCurveTo(5, -17, 1, -15); c.closePath(); pinta(c, '#cfd5dc', 1.6);
      c.restore();
    }
    if (o.arma === 'maca') {
      c.save(); c.translate(32, 46); c.rotate(-0.3);
      rr(c, -1.3, -20, 2.8, 21, 1); pinta(c, '#c9a13a', 1.4);
      circ(c, 0, -22, 4.2); pinta(c, '#e8dfc4', 1.6); c.fillStyle = '#c9a13a'; circ(c, 0, -22, 1.6); c.fill();
      c.restore();
    }
    if (o.arma === 'montante') { c.save(); c.translate(31, 47); c.rotate(-0.55); rr(c, -2.3, -36, 4.8, 36, 1.4); pinta(c, '#dfe4ea', 1.8); c.fillStyle = 'rgba(120,130,150,.5)'; c.fillRect(-0.4, -34, 1, 32); rr(c, -6, -1.5, 12.4, 3.4, 1); pinta(c, '#c9a13a', 1.4); rr(c, -1.4, 2, 3, 7, 1); pinta(c, '#5a3a22', 1.2); c.restore(); }
    if (o.arma === 'livro') { rr(c, 26, 37, 11, 13, 1.5); pinta(c, '#3f7a5a', 1.6); c.fillStyle = '#f4ecd8'; c.fillRect(27.5, 38.5, 1.6, 10); c.fillStyle = '#e8c04a'; circ(c, 32, 43.5, 1.8); c.fill(); }
    if (o.arma === 'martelo') {
      c.save(); c.translate(32, 47); c.rotate(-0.3);
      rr(c, -1.5, -26, 3.2, 27, 1); pinta(c, '#8a6038', 1.5);
      rr(c, -7, -33, 14, 9, 2); pinta(c, '#9aa3ad', 1.7); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-5.5, -31.5, 11, 2);
      c.restore();
    }
    if (o.arma === 'manoplas') {
      for (const x of [8.5, 31.5]) { rr(c, x - 4, 39, 8, 7, 2.5); pinta(c, '#e8b040', 1.5); c.fillStyle = '#fff0b0'; c.fillRect(x - 2.5, 40.5, 5, 1.4); }
    }
    if (o.arma === 'katar') {
      for (const [x, ang] of [[32, -0.15], [8, 0.15]]) {
        c.save(); c.translate(x, 44); c.rotate(ang);
        poli(c, [[-3, 0], [0, -17], [3, 0]]); pinta(c, '#dfe4ea', 1.5);
        rr(c, -3.5, -0.5, 7, 4, 1); pinta(c, '#7a2f3a', 1.3);
        c.restore();
      }
    }
    if (o.arma === 'espada') { c.save(); c.translate(32, 44); c.rotate(-0.5); rr(c, -1.5, -20, 3.4, 20, 1); pinta(c, '#dfe4ea', 1.6); rr(c, -4, -1, 8.4, 3, 1); pinta(c, '#c9a13a', 1.4); c.restore(); }
    // cabeça
    circ(c, 20, 17, 10); pinta(c, pele);
    if (o.chapeu === 'lobo') {
      for (const sx of [11, 29]) { poli(c, [[sx - 5, 8], [sx, -3], [sx + 5, 8]]); pinta(c, o.corChapeu, 1.5); c.fillStyle = '#e8b0a8'; poli(c, [[sx - 2.2, 6.5], [sx, 0.5], [sx + 2.2, 6.5]]); c.fill(); }
    }
    if (o.chapeu === 'capuz' || o.chapeu === 'lobo') {
      c.beginPath(); c.moveTo(8.5, 22); c.quadraticCurveTo(6, 3, 20, 3); c.quadraticCurveTo(34, 3, 31.5, 22); c.lineTo(28, 22); c.quadraticCurveTo(28, 10, 20, 10); c.quadraticCurveTo(12, 10, 12, 22); c.closePath();
      pinta(c, o.corChapeu);
    } else {
      c.beginPath();
      c.moveTo(9.5, 18); c.quadraticCurveTo(8, 5, 20, 5.2); c.quadraticCurveTo(32, 5, 30.5, 18);
      if (o.cabeloLongo) { c.lineTo(31, 30); c.lineTo(27, 26); c.lineTo(28, 14); c.lineTo(12, 14); c.lineTo(13, 26); c.lineTo(9, 30); }
      else { c.lineTo(28, 13); c.lineTo(25, 15.5); c.lineTo(22, 11.5); c.lineTo(18, 14.5); c.lineTo(14, 11.5); c.lineTo(12, 15); }
      c.closePath();
      pinta(c, o.cabelo || '#6b3e22');
      c.fillStyle = 'rgba(255,255,255,.2)'; ell(c, 16, 8.5, 4, 1.6); c.fill();
    }
    if (o.chapeu === 'mago') { poli(c, [[6, 10], [34, 10], [24, 6], [20, -6], [16, 6]]); pinta(c, o.corChapeu); c.fillStyle = '#e8c04a'; c.fillRect(13, 6.5, 14, 2.5); }
    if (o.chapeu === 'elmo') { c.beginPath(); c.arc(20, 14, 10.5, Math.PI, 0); c.closePath(); pinta(c, o.corChapeu || '#aab1ba'); c.fillStyle = '#d0d5db'; c.fillRect(12, 9, 4, 3); rr(c, 9, 13, 22, 3, 1); pinta(c, '#8a929c', 1.4); }
    if (o.chapeu === 'bandana') { rr(c, 9.5, 8, 21, 5, 2); pinta(c, o.corChapeu, 1.6); poli(c, [[29, 10], [35, 8], [34, 14]]); pinta(c, o.corChapeu, 1.4); }
    if (o.chapeu === 'tiara') { c.fillStyle = '#e8c04a'; rr(c, 11, 8, 18, 2.6, 1.2); c.fill(); circ(c, 20, 8.5, 1.8); c.fillStyle = '#8fd3ff'; c.fill(); }
    if (o.chapeu === 'palha') {
      ell(c, 20, 11, 15, 4.2); pinta(c, o.corChapeu || '#e8c86a', 1.6);
      c.beginPath(); c.arc(20, 10, 8, Math.PI, 0); c.closePath(); pinta(c, o.corChapeu || '#e8c86a', 1.6);
      c.fillStyle = '#c2453b'; c.fillRect(12.2, 7.5, 15.6, 2.4);
    }
    if (o.chapeu === 'coroa') coroa(c, 20, 9, 0.9, o.corChapeu);
    if (o.chapeu === 'pena') {
      ell(c, 20, 11, 13.5, 3.6); pinta(c, o.corChapeu, 1.6);
      c.beginPath(); c.arc(20, 10.5, 8, Math.PI, 0); c.closePath(); pinta(c, o.corChapeu, 1.6);
      c.beginPath(); c.moveTo(25, 8); c.quadraticCurveTo(34, -2, 38, -4); c.quadraticCurveTo(32, 4, 26, 10); c.closePath(); pinta(c, o.corPena || '#e8c04a', 1.3);
    }
    if (o.chapeu === 'aureola') { c.strokeStyle = OUT; c.lineWidth = 3.2; ell(c, 20, 1.5, 9, 2.6); c.stroke(); c.strokeStyle = '#ffe48a'; c.lineWidth = 1.8; c.stroke(); }
    if (o.chapeu === 'penasCelestes') {
      c.fillStyle = '#ffd84a'; rr(c, 10, 8, 20, 3, 1.4); c.fill();
      for (const [x, ang, cor] of [[13, -0.5, '#bfe8ff'], [17, -0.2, o.corChapeu], [20, 0, '#ffffff'], [23, 0.2, o.corChapeu], [27, 0.5, '#bfe8ff']]) {
        c.save(); c.translate(x, 9); c.rotate(ang); c.beginPath(); c.ellipse(0, -6, 2.2, 6.5, 0, 0, Math.PI * 2); pinta(c, cor, 1.1); c.restore();
      }
      c.fillStyle = '#6fd2ff'; circ(c, 20, 9.5, 1.5); c.fill();
    }
    if (o.chapeu === 'gorro') { c.beginPath(); c.arc(20, 11, 10, Math.PI, 0); c.closePath(); pinta(c, o.corChapeu); }
    // v0.14: chapéus novos
    if (o.chapeu === 'coruja') {
      for (const sx of [10, 30]) { poli(c, [[sx - 4, 9], [sx + (sx < 20 ? -2 : 2), -3], [sx + 4, 8]]); pinta(c, o.corChapeu, 1.4); }
      c.beginPath(); c.moveTo(8, 15); c.quadraticCurveTo(7, 2, 20, 2); c.quadraticCurveTo(33, 2, 32, 15); c.quadraticCurveTo(20, 10, 8, 15); c.closePath(); pinta(c, o.corChapeu, 1.6);
      for (const x of [15, 25]) { circ(c, x, 7.5, 2.8); pinta(c, '#ffd84a', 1.2); c.fillStyle = OUT; circ(c, x, 7.5, 1.2); c.fill(); }
      poli(c, [[18.5, 10], [21.5, 10], [20, 12.5]]); pinta(c, '#e8a83a', 1);
    }
    if (o.chapeu === 'espantalho') {
      c.beginPath(); c.moveTo(3, 13); c.quadraticCurveTo(20, 7, 37, 13); c.quadraticCurveTo(20, 16, 3, 13); c.closePath(); pinta(c, o.corChapeu, 1.5);
      c.beginPath(); c.moveTo(12, 11); c.lineTo(14, 0); c.lineTo(27, -1); c.lineTo(28, 11); c.closePath(); pinta(c, o.corChapeu, 1.5);
      c.fillStyle = '#7a5a9a'; c.fillRect(17, 3, 5, 4); c.fillStyle = '#8a6a3a'; c.fillRect(12.5, 7.5, 15, 2);
      c.fillStyle = '#e8c860'; for (const x of [5, 8, 33, 36]) c.fillRect(x, 13, 1.1, 4);
    }
    if (o.chapeu === 'estelar') {
      c.fillStyle = '#c9a13a'; rr(c, 10.5, 7.5, 19, 2.8, 1.3); c.fill();
      const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.3 : 5; pts.push([20 + Math.cos(a) * r, 5 + Math.sin(a) * r]); }
      poli(c, pts); pinta(c, o.corChapeu, 1.3);
      c.fillStyle = '#ffffff'; circ(c, 13, 7.5, 0.9); c.fill(); circ(c, 27, 7.5, 0.9); c.fill();
    }
    if (o.chapeu === 'lobo') { c.fillStyle = '#f4efe2'; poli(c, [[16, 10.5], [20, 13], [24, 10.5], [20, 9]]); c.fill(); }
    if (o.chapeu === 'orelhas') {
      for (const [x, a] of [[14.5, -0.25], [25.5, 0.25]]) {
        c.save(); c.translate(x, 6); c.rotate(a); ell(c, 0, -7, 3.4, 9); pinta(c, o.corChapeu, 1.5); c.fillStyle = '#f2a8b8'; ell(c, 0, -6.5, 1.6, 6.5); c.fill(); c.restore();
      }
      rr(c, 10, 6.5, 20, 3, 1.4); pinta(c, '#f2a8b8', 1.3);
    }
    if (o.chapeu === 'cogumelo') {
      c.beginPath(); c.moveTo(5, 13); c.quadraticCurveTo(6, -4, 20, -3); c.quadraticCurveTo(34, -4, 35, 13); c.quadraticCurveTo(20, 9, 5, 13); c.closePath(); pinta(c, o.corChapeu, 1.6);
      c.fillStyle = '#fbf6ea'; for (const [x, y, r] of [[13, 4, 2.4], [22, 1.5, 2.8], [29, 7, 2]]) { circ(c, x, y, r); c.fill(); }
    }
    if (o.chapeu === 'touca') {
      c.beginPath(); c.moveTo(8, 13); c.quadraticCurveTo(8, -1, 20, -1); c.quadraticCurveTo(32, -1, 32, 13); c.quadraticCurveTo(20, 10, 8, 13); c.closePath(); pinta(c, o.corChapeu, 1.6);
      c.fillStyle = 'rgba(255,255,255,.45)'; ell(c, 14, 3.5, 3, 1.6); c.fill();
      c.fillStyle = OUT; circ(c, 16.5, 6, 1.2); c.fill(); circ(c, 23.5, 6, 1.2); c.fill();
    }
    if (o.chapeu === 'flores') {
      const cores = [o.corChapeu, '#ffe48a', '#fbf6ea', o.corChapeu, '#8fd3ff', '#ffe48a', o.corChapeu];
      cores.forEach((cor, i) => { const x = 10 + i * 3.4, y = 8 - Math.sin((i / 6) * Math.PI) * 2.5; circ(c, x, y, 2.3); pinta(c, cor, 1.1); c.fillStyle = '#e8a030'; circ(c, x, y, 0.7); c.fill(); });
    }
    if (o.chapeu === 'antenas') {
      for (const [x0, x1] of [[16, 12], [24, 28]]) { c.strokeStyle = OUT; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x0, 8); c.quadraticCurveTo(x0, -1, x1, -3); c.stroke(); c.strokeStyle = '#3a2e24'; c.lineWidth = 1.2; c.stroke(); circ(c, x1, -3, 2.2); pinta(c, o.corChapeu, 1.2); }
      rr(c, 10, 6.5, 20, 3, 1.4); pinta(c, o.corChapeu, 1.3); c.fillStyle = '#3a2e24'; c.fillRect(15, 6.8, 2.4, 2.4); c.fillRect(22.6, 6.8, 2.4, 2.4);
    }
    if (o.chapeu === 'chifres') {
      for (const sx of [-1, 1]) { c.save(); c.translate(20, 9); c.scale(sx, 1); c.beginPath(); c.moveTo(8, 2); c.quadraticCurveTo(16, 0, 15, -9); c.quadraticCurveTo(12, -3, 7, -2); c.closePath(); pinta(c, '#efe3c4', 1.4); c.restore(); }
      c.beginPath(); c.arc(20, 14, 10.5, Math.PI, 0); c.closePath(); pinta(c, o.corChapeu); rr(c, 9, 13, 22, 3, 1); pinta(c, '#8a929c', 1.4);
    }
    if (o.chapeu === 'estrelado') {
      poli(c, [[6, 10], [34, 10], [25, 5], [27, -7], [17, 5]]); pinta(c, o.corChapeu);
      c.fillStyle = '#ffe48a'; for (const [x, y] of [[14, 8], [21, 4], [25, 0], [27, 8], [19, 8.5]]) { circ(c, x, y, 1); c.fill(); }
      c.fillStyle = '#e8c04a'; c.fillRect(12, 7.5, 16, 2);
    }
    if (o.chapeu === 'laco') {
      poli(c, [[20, 6], [9, 0], [10, 11]]); pinta(c, o.corChapeu, 1.5); poli(c, [[20, 6], [31, 0], [30, 11]]); pinta(c, o.corChapeu, 1.5);
      circ(c, 20, 6, 2.6); pinta(c, o.corChapeu, 1.4); c.fillStyle = 'rgba(255,255,255,.4)'; circ(c, 19.3, 5.3, 0.9); c.fill();
    }
    if (o.chapeu === 'cartola') {
      ell(c, 20, 10.5, 13, 3); pinta(c, o.corChapeu, 1.6);
      rr(c, 12.5, -7, 15, 17, 1.5); pinta(c, o.corChapeu, 1.6); c.fillStyle = '#b53a32'; c.fillRect(12.5, 5, 15, 3);
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(14, -5.5, 2, 10);
    }
    if (o.chapeu === 'festa') {
      poli(c, [[12, 9], [28, 9], [20, -7]]); pinta(c, o.corChapeu, 1.6);
      c.fillStyle = '#c2453b'; poli(c, [[15, 3], [25, 3], [23.7, 0], [16.3, 0]]); c.fill(); c.fillStyle = '#3d6fb0'; poli(c, [[17.9, -2], [22.1, -2], [21.1, -4.3], [18.9, -4.3]]); c.fill();
      circ(c, 20, -8, 2.3); pinta(c, '#fbf6ea', 1.3);
    }
    c.fillStyle = OUT; rr(c, 15, 17, 2.4, 3.6, 1.2); c.fill(); rr(c, 22.6, 17, 2.4, 3.6, 1.2); c.fill();
    if (o.barba) { c.beginPath(); c.moveTo(12, 21); c.quadraticCurveTo(20, 32, 28, 21); c.quadraticCurveTo(20, 25, 12, 21); pinta(c, o.barba, 1.4); }
    else { c.fillStyle = 'rgba(230,110,100,.45)'; ell(c, 13.5, 22, 2, 1.2); c.fill(); ell(c, 26.5, 22, 2, 1.2); c.fill(); }
    // v0.14: enfeites de rosto
    const cr = o.corRosto;
    if (o.rosto === 'oculos') { c.strokeStyle = OUT; c.lineWidth = 2.4; circ(c, 16.2, 18.8, 3.3); c.stroke(); circ(c, 23.8, 18.8, 3.3); c.stroke(); c.strokeStyle = cr; c.lineWidth = 1.1; circ(c, 16.2, 18.8, 3.3); c.stroke(); circ(c, 23.8, 18.8, 3.3); c.stroke(); c.beginPath(); c.moveTo(19.5, 18.4); c.lineTo(20.5, 18.4); c.stroke(); c.fillStyle = 'rgba(200,230,255,.3)'; circ(c, 16.2, 18.8, 2.6); c.fill(); circ(c, 23.8, 18.8, 2.6); c.fill(); }
    if (o.rosto === 'escuros') { rr(c, 12, 16.6, 7, 4.6, 1.8); pinta(c, cr, 1.2); rr(c, 21, 16.6, 7, 4.6, 1.8); pinta(c, cr, 1.2); c.fillStyle = OUT; c.fillRect(18.5, 17.6, 3, 1.2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(13.2, 17.4, 2, 1); c.fillRect(22.2, 17.4, 2, 1); }
    if (o.rosto === 'tapa') { c.strokeStyle = cr; c.lineWidth = 1.1; c.beginPath(); c.moveTo(10.5, 14.5); c.lineTo(29.8, 21); c.stroke(); circ(c, 23.8, 18.8, 3); pinta(c, cr, 1.2); }
    if (o.rosto === 'bigode') { c.beginPath(); c.moveTo(20, 22); c.quadraticCurveTo(16, 20.6, 13.5, 23.6); c.quadraticCurveTo(17, 22.8, 20, 23.6); c.quadraticCurveTo(23, 22.8, 26.5, 23.6); c.quadraticCurveTo(24, 20.6, 20, 22); c.closePath(); pinta(c, cr, 1.1); }
    if (o.rosto === 'mascara') {
      c.beginPath(); c.moveTo(10.5, 16.5); c.quadraticCurveTo(20, 14, 29.5, 16.5); c.lineTo(28.5, 21.5); c.quadraticCurveTo(20, 23, 11.5, 21.5); c.closePath(); pinta(c, cr, 1.3);
      c.fillStyle = OUT; rr(c, 15, 17, 2.4, 3.6, 1.2); c.fill(); rr(c, 22.6, 17, 2.4, 3.6, 1.2); c.fill();
      c.fillStyle = '#e8c04a'; circ(c, 10.5, 16.5, 1); c.fill(); circ(c, 29.5, 16.5, 1); c.fill();
    }
    if (o.rosto === 'lencoRosto') { c.beginPath(); c.moveTo(10.6, 20.5); c.quadraticCurveTo(20, 22.5, 29.4, 20.5); c.lineTo(20, 29); c.closePath(); pinta(c, cr, 1.3); c.fillStyle = 'rgba(255,255,255,.55)'; circ(c, 16, 22.5, 0.7); c.fill(); circ(c, 23, 23.5, 0.7); c.fill(); circ(c, 20, 25.5, 0.7); c.fill(); }
  }

  const PESSOAS = {
    heroi: { roupa: '#e4d1a2', sombraRoupa: '#cbb582', detalhe: '#c2453b', lenco: true },
    npcLia: { roupa: '#5f9e58', sombraRoupa: '#4b8446', saia: true, cabelo: '#e9c060', cabeloLongo: true, detalhe: '#f2e8cc', cinto: '#7a4d28' },
    npcCurandeira: { roupa: '#f4f0e6', sombraRoupa: '#d9d2c2', saia: true, cabelo: '#9b5a3a', cabeloLongo: true, chapeu: 'tiara', cinto: '#c9a13a', emblema: '#e8c04a' },
    npcGuarda: { roupa: '#8f98a3', sombraRoupa: '#737c87', manga: '#8f98a3', calca: '#3c4652', chapeu: 'elmo', arma: 'lanca', cinto: '#5a3a22', detalhe: '#3d6fb0' },
    npcEspadachim: { roupa: '#b8bfc8', sombraRoupa: '#98a0aa', manga: '#b8bfc8', calca: '#5a3a26', detalhe: '#b53a32', arma: 'espada', cabelo: '#3b2a1e', barba: '#3b2a1e' },
    npcMago: { roupa: '#5b4a9e', sombraRoupa: '#463884', manga: '#5b4a9e', saia: true, chapeu: 'mago', corChapeu: '#5b4a9e', arma: 'cajado', barba: '#e8e4dc', cinto: '#e8c04a' },
    npcPatrulheiro: { roupa: '#5d7d3c', sombraRoupa: '#4a6630', calca: '#5a4630', chapeu: 'capuz', corChapeu: '#4a6630', arma: 'arco', capa: '#3f5a2a' },
    npcVidente: { roupa: '#eef1f6', sombraRoupa: '#c9d2e0', saia: true, cabelo: '#e8e0d0', cabeloLongo: true, detalhe: '#4a7fc4', chapeu: 'tiara', cinto: '#4a7fc4' },
    heroiEspadachim: { roupa: '#b8bfc8', sombraRoupa: '#98a0aa', manga: '#b8bfc8', calca: '#5a3a26', detalhe: '#c2453b', arma: 'espada', capa: '#c2453b' },
    heroiMago: { roupa: '#5b4a9e', sombraRoupa: '#463884', manga: '#5b4a9e', saia: true, chapeu: 'mago', corChapeu: '#4a3c88', arma: 'cajado', cinto: '#e8c04a' },
    heroiPatrulheiro: { roupa: '#5d7d3c', sombraRoupa: '#4a6630', calca: '#5a4630', chapeu: 'bandana', corChapeu: '#3f5a2a', arma: 'arco', capa: '#3f5a2a', cinto: '#7a4d28' },
    heroiVidente: { roupa: '#eef1f6', sombraRoupa: '#c9d2e0', saia: true, detalhe: '#4a7fc4', emblema: '#e8c04a', arma: 'maca', cinto: '#4a7fc4' },
    heroiSombra: { roupa: '#3c3a44', sombraRoupa: '#2c2a33', manga: '#3c3a44', calca: '#2c2a33', chapeu: 'bandana', corChapeu: '#7a2f3a', arma: 'adagas', lenco: true, detalhe: '#7a2f3a', cinto: '#6b4a2a' },
    heroiFeirante: { roupa: '#c08a4a', sombraRoupa: '#a3733a', calca: '#5a3a22', chapeu: 'gorro', corChapeu: '#3f7a5a', arma: 'machado', detalhe: '#3f7a5a' },
    npcDuarte: { roupa: '#8f98a3', sombraRoupa: '#737c87', manga: '#3d6fb0', calca: '#3c4652', chapeu: 'elmo', arma: 'espada', cinto: '#5a3a22', detalhe: '#ffd23f', barba: '#6a5040', capa: '#3d6fb0' },
    npcAjEspadachim: { roupa: '#a0a8b2', sombraRoupa: '#808892', manga: '#a0a8b2', calca: '#4a3a2a', detalhe: '#3d6fb0', arma: 'espada', cabelo: '#2a1d15', barba: '#2a1d15', capa: '#3d6fb0' },
    npcAjArqueira: { roupa: '#7a9a4a', sombraRoupa: '#62803a', saia: true, cabelo: '#c86a2a', cabeloLongo: true, chapeu: 'bandana', corChapeu: '#3d6fb0', arma: 'arco', cinto: '#7a4d28' },
    npcAjCurandeira: { roupa: '#f4f0e6', sombraRoupa: '#d9d2c2', saia: true, cabelo: '#e8c060', cabeloLongo: true, chapeu: 'tiara', detalhe: '#3d6fb0', emblema: '#3d6fb0', arma: 'maca', cinto: '#3d6fb0' },
    npcMercador: { roupa: '#3f7a6a', sombraRoupa: '#2f6456', manga: '#e8d8b8', calca: '#4a3a2a', chapeu: 'pena', corChapeu: '#7a2f3a', corPena: '#3fb0a0', cabelo: '#2a1d15', barba: '#2a1d15', capa: '#c8a050', cinto: '#e8c04a', detalhe: '#e8c04a', lenco: true },
    npcAbilio: { roupa: '#6a4a8a', sombraRoupa: '#563a72', manga: '#f1ead8', calca: '#3c3444', chapeu: 'cartola', corChapeu: '#2c2a33', cabelo: '#d8d0c8', barba: '#d8d0c8', rosto: 'oculos', corRosto: '#c9a13a', cinto: '#e8c04a', detalhe: '#e04a6a' },
    npcFlorinda: { roupa: '#e88ab0', sombraRoupa: '#cc7096', saia: true, cabelo: '#d8d0c8', cabeloLongo: true, chapeu: 'palha', corChapeu: '#e8c86a', detalhe: '#ffffff', cinto: '#7a9a5a' },
    npcGuardia: { roupa: '#3d6fb0', sombraRoupa: '#2f5a94', saia: true, cabelo: '#2a1d15', cabeloLongo: true, chapeu: 'tiara', detalhe: '#ffd23f', cinto: '#ffd23f', emblema: '#ffd23f', capa: '#2a4a7a' },
    npcJoca: { roupa: '#5a7fb0', sombraRoupa: '#486a96', manga: '#e8dcc0', calca: '#4a6a9a', chapeu: 'palha', corChapeu: '#e8c86a', cabelo: '#6a4a2a', barba: '#8a6a4a', cinto: '#7a4d28' },
    npcTiao: { roupa: '#b53a32', sombraRoupa: '#94302a', manga: '#b53a32', calca: '#3c4652', chapeu: 'gorro', corChapeu: '#4a6630', cabelo: '#3b2a1e', barba: '#3b2a1e', arma: 'machado', cinto: '#5a3a22', detalhe: '#2a2a2a' },
    npcVendedor: { roupa: '#f1ead8', sombraRoupa: '#d8cfba', manga: '#7a9a5a', calca: '#4a3a2a', chapeu: 'gorro', corChapeu: '#b53a32', cabelo: '#9a8a7a', barba: '#9a8a7a', cinto: '#7a4d28' },
    npcViajante: { roupa: '#9a7a5a', sombraRoupa: '#7f6448', calca: '#4a3a2a', capa: '#6b5a44', cabelo: '#3b2a1e', detalhe: '#f4efe2', lenco: true },
    npcFerreira: { roupa: '#8a5a3a', sombraRoupa: '#704630', manga: '#f0c6a0', saia: true, cabelo: '#c4522a', cabeloLongo: true, detalhe: '#3a2e24', arma: 'maca', cinto: '#3a2e24' },
    npcSombra: { roupa: '#3c3a44', sombraRoupa: '#2c2a33', manga: '#3c3a44', calca: '#2c2a33', chapeu: 'capuz', corChapeu: '#2c2a33', detalhe: '#7a2f3a', cinto: '#6b4a2a' },
    npcFeirante: { roupa: '#c08a4a', sombraRoupa: '#a3733a', calca: '#5a3a22', chapeu: 'gorro', corChapeu: '#7a4d28', detalhe: '#3f7a5a', cabelo: '#5a3a22', barba: '#5a3a22' },
    heroiCavaleiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', calca: '#3a2e24', chapeu: 'elmo', arma: 'montante', capa: '#7a1f28', detalhe: '#e8c04a', cinto: '#5a3a22' },
    heroiGuardiao: { roupa: '#d8dde4', sombraRoupa: '#b8bfc8', manga: '#d8dde4', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#e8c04a', capa: '#3a5a90', detalhe: '#3a5a90', cinto: '#3a5a90' },
    heroiArcanjo: { roupa: '#f4f0e6', sombraRoupa: '#ddd5c4', manga: '#f4f0e6', saia: true, chapeu: 'aureola', asas: true, arma: 'cajado', cinto: '#e8c04a', detalhe: '#e8c04a' },
    heroiSabio: { roupa: '#3f7a5a', sombraRoupa: '#2f6248', manga: '#3f7a5a', saia: true, chapeu: 'mago', corChapeu: '#2f6248', arma: 'livro', cinto: '#c9a13a', emblema: '#e8c04a' },
    heroiCacador: { roupa: '#6a5a3a', sombraRoupa: '#54472e', calca: '#4a3a26', chapeu: 'pena', corChapeu: '#3f5a2a', corPena: '#c4522a', arma: 'arco', capa: '#4a6630', cinto: '#7a4d28' },
    heroiBardo: { roupa: '#a0306a', sombraRoupa: '#82265a', manga: '#f4e8c8', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#5a3a8a', arma: 'arco', detalhe: '#e8c04a', capa: '#5a3a8a' },
    npcCavaleiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', calca: '#3a2e24', arma: 'montante', capa: '#7a1f28', detalhe: '#e8c04a', cabelo: '#c4522a', cabeloLongo: true },
    npcGuardiao: { roupa: '#d8dde4', sombraRoupa: '#b8bfc8', manga: '#d8dde4', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#e8c04a', capa: '#3a5a90', barba: '#8a6a4a' },
    npcArcanjo: { roupa: '#f4f0e6', sombraRoupa: '#ddd5c4', manga: '#f4f0e6', saia: true, chapeu: 'aureola', asas: true, arma: 'cajado', cabelo: '#f0d070', cabeloLongo: true, cinto: '#e8c04a' },
    npcSabio: { roupa: '#3f7a5a', sombraRoupa: '#2f6248', manga: '#3f7a5a', saia: true, chapeu: 'mago', corChapeu: '#2f6248', arma: 'livro', barba: '#ece8e0', cinto: '#c9a13a' },
    npcCacador: { roupa: '#6a5a3a', sombraRoupa: '#54472e', calca: '#4a3a26', chapeu: 'pena', corChapeu: '#3f5a2a', corPena: '#c4522a', arma: 'arco', capa: '#4a6630', cabelo: '#2a1d15', cabeloLongo: true },
    npcBardo: { roupa: '#a0306a', sombraRoupa: '#82265a', manga: '#f4e8c8', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#5a3a8a', arma: 'arco', detalhe: '#e8c04a', cabelo: '#e9c060' },
    heroiSacerdote: { roupa: '#f4f1ea', sombraRoupa: '#d8d2c4', manga: '#f4f1ea', saia: true, detalhe: '#c9a13a', emblema: '#c9a13a', arma: 'maca', capa: '#6a4aa0', cinto: '#6a4aa0', chapeu: 'mago', corChapeu: '#f4f1ea' },
    npcSacerdote: { roupa: '#f4f1ea', sombraRoupa: '#d8d2c4', manga: '#f4f1ea', saia: true, detalhe: '#c9a13a', emblema: '#c9a13a', arma: 'maca', capa: '#6a4aa0', cinto: '#6a4aa0', chapeu: 'capuz', corChapeu: '#6a4aa0', cabelo: '#e8e4dc' },
    heroiMonge: { roupa: '#e8902a', sombraRoupa: '#c8761e', manga: false, calca: '#8a3a1e', chapeu: 'bandana', corChapeu: '#c2453b', arma: 'manoplas', cinto: '#5a2a1a', lenco: true, detalhe: '#c2453b' },
    npcMonge: { roupa: '#e8902a', sombraRoupa: '#c8761e', calca: '#8a3a1e', arma: 'manoplas', cinto: '#5a2a1a', barba: '#e8e4dc', cabelo: '#e8e4dc' },
    heroiLamina: { roupa: '#2a2833', sombraRoupa: '#1e1c26', manga: '#2a2833', calca: '#1e1c26', chapeu: 'capuz', corChapeu: '#1e1c26', arma: 'katar', lenco: true, detalhe: '#a02a3a', capa: '#4a1a24', cinto: '#a02a3a' },
    npcLamina: { roupa: '#2a2833', sombraRoupa: '#1e1c26', manga: '#2a2833', calca: '#1e1c26', chapeu: 'capuz', corChapeu: '#4a4a5a', arma: 'katar', lenco: true, detalhe: '#a02a3a', capa: '#4a1a24' },
    heroiTrapaceiro: { roupa: '#5a3a5a', sombraRoupa: '#462c46', manga: '#e8dcc0', calca: '#3a2e24', chapeu: 'pena', corChapeu: '#2a2833', corPena: '#e8c04a', arma: 'arco', lenco: true, detalhe: '#e8c04a', cinto: '#7a4d28' },
    npcTrapaceiro: { roupa: '#5a3a5a', sombraRoupa: '#462c46', manga: '#e8dcc0', saia: true, chapeu: 'pena', corChapeu: '#2a2833', corPena: '#e8c04a', arma: 'arco', detalhe: '#e8c04a', cabelo: '#2a1d15', cabeloLongo: true },
    heroiForjador: { roupa: '#7a4d28', sombraRoupa: '#633e20', manga: '#e8dcc0', calca: '#3a2e24', chapeu: 'bandana', corChapeu: '#3a2e24', arma: 'martelo', detalhe: '#9aa3ad', cinto: '#3a2e24', emblema: '#e8702a' },
    npcForjador: { roupa: '#7a4d28', sombraRoupa: '#633e20', manga: '#f0c6a0', calca: '#3a2e24', arma: 'martelo', detalhe: '#9aa3ad', cinto: '#3a2e24', barba: '#e8e4dc', cabelo: '#e8e4dc' },
    heroiAlquimista: { roupa: '#e8e4dc', sombraRoupa: '#cfc8bb', manga: '#e8e4dc', calca: '#3a5a4a', chapeu: 'gorro', corChapeu: '#3f7a5a', arma: 'espada', detalhe: '#4ab07a', cinto: '#7a4d28', capa: '#3f7a5a' },
    npcAlquimista: { roupa: '#e8e4dc', sombraRoupa: '#cfc8bb', manga: '#e8e4dc', saia: true, arma: 'livro', detalhe: '#4ab07a', cinto: '#7a4d28', cabelo: '#5a3a8a', cabeloLongo: true, capa: '#3f7a5a' },
    npcEstabulo: { roupa: '#7a9a5a', sombraRoupa: '#647f4a', calca: '#5a3a22', chapeu: 'palha', corChapeu: '#e8c86a', lenco: true, detalhe: '#c2453b', barba: '#7a5a3a' },
    escudeiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', calca: '#3a2e24', chapeu: 'elmo', arma: 'espada', detalhe: '#e8c04a' },
    saqueador: { roupa: '#7a5a3a', sombraRoupa: '#634830', manga: '#f0c6a0', calca: '#3a2e24', chapeu: 'bandana', corChapeu: '#b53a32', arma: 'espada', barba: '#2a1d15', pele: '#d9a57c' },
  };

  // ---------- prédios em perspectiva isométrica ----------
  // Todo prédio é uma caixa w×h casas, com paredes e telhado; a textura é fatiada em
  // tiras verticais para cada tira ter sua própria profundidade (ver jogo.js).
  const PREDIOS = {
    casaVermelha: { w: 4, h: 3, parede: '#efe2c4', paredeS: '#d6c7a5', telhado: '#c4523d', alt: 30, altT: 26, porta: true, janelas: 2, enxaimel: true, alicerce: true, chamine: true },
    casaAzul: { w: 3, h: 4, parede: '#ede6d6', paredeS: '#d2c9b6', telhado: '#4a78b0', alt: 30, altT: 26, porta: true, janelas: 2, alicerce: true, chamine: true },
    casaVerde: { w: 5, h: 4, parede: '#e8dcc0', paredeS: '#cfc1a0', telhado: '#4f8a4a', alt: 34, altT: 30, porta: true, janelas: 3, enxaimel: true, alicerce: true, chamine: true },
    templo: { w: 7, h: 6, parede: '#f4f1ea', paredeS: '#dad5ca', telhado: '#d6a93c', alt: 44, altT: 40, porta: true, janelas: 0, colunas: true },
    muro: { w: 1, h: 1, parede: '#b4ada0', paredeS: '#979084', telhado: '#cfc8bb', alt: 38, altT: 0, ameias: true, pedras: true },
    torre: { w: 1, h: 1, parede: '#aea79a', paredeS: '#908a7e', telhado: '#7d4a3a', alt: 58, altT: 26, pedras: true },
    fonte: { w: 3, h: 3, parede: '#c9c2b4', paredeS: '#aaa395', telhado: '#5aa8de', alt: 9, altT: 0, fonte: true, pedras: false },
  };

  function medidasPredio(p) {
    const pad = 8;
    const topo = pad + p.alt + p.altT + (p.fonte ? 26 : 0);
    const T = [pad + p.h * 32, topo];
    return {
      pad, T,
      R: [T[0] + p.w * 32, T[1] + p.w * 16],
      B: [T[0] + (p.w - p.h) * 32, T[1] + (p.w + p.h) * 16],
      L: [T[0] - p.h * 32, T[1] + p.h * 16],
      larg: (p.w + p.h) * 32 + pad * 2,
      alt: topo + (p.w + p.h) * 16 + pad,
    };
  }

  // v0.20: paredes com sombra do beiral e do chão, alicerce de pedra, enxaimel com mãos-francesas,
  // porta de tábuas com degrau, janelas com moldura, venezianas e floreira, telhas, cumeeiras e chaminé
  function desenhaPredio(c, p, md) {
    const { T, R, B, L } = md;
    const up = (q, a) => [q[0], q[1] - a];
    const a = p.alt;
    const sombraChao = () => { c.fillStyle = 'rgba(0,0,0,.18)'; poli(c, [[T[0], T[1] + 3], [R[0] + 5, R[1] + 3], [B[0], B[1] + 6], [L[0] - 5, L[1] + 3]]); c.fill(); };
    sombraChao();
    const naFace = (P, Q, t, h) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - h];
    const faixa = (P, Q, h0, h1, t0 = 0, t1 = 1) => poli(c, [naFace(P, Q, t0, h0), naFace(P, Q, t1, h0), naFace(P, Q, t1, h1), naFace(P, Q, t0, h1)]);
    const traco = (P, Q, t0, h0, t1, h1) => { c.beginPath(); c.moveTo(...naFace(P, Q, t0, h0)); c.lineTo(...naFace(P, Q, t1, h1)); c.stroke(); };
    const mais = (q, o) => [q[0] + o[0], q[1] + o[1]];
    // janelas na parede da direita (B→R): [t1, t2] de cada uma
    const jan = [];
    for (let k = 0; k < (p.janelas || 0); k++) { const t = (k + 0.6) / (p.janelas + 0.2); jan.push([t - 0.09, t + 0.09]); }
    const porta = p.porta ? [0.42, 0.58] : null;
    // paredes
    for (const [P, Q, cor] of [[L, B, p.parede], [B, R, p.paredeS]]) {
      const face = () => faixa(P, Q, 0, a);
      face(); c.fillStyle = cor; c.fill();
      dentro(c, face, () => {
        if (p.pedras) {
          c.strokeStyle = 'rgba(60,50,40,.35)'; c.lineWidth = 1;
          for (let hh = 9; hh < a; hh += 9) traco(P, Q, 0, hh, 1, hh);
        }
        const hb = Math.min(8, a * 0.3);
        for (let i = 0; i < 4; i++) { faixa(P, Q, (hb * i) / 4, (hb * (i + 1)) / 4); c.fillStyle = `rgba(40,25,20,${0.16 - i * 0.04})`; c.fill(); }
        if (p.altT) { faixa(P, Q, a - 7, a); c.fillStyle = 'rgba(70,40,25,.2)'; c.fill(); faixa(P, Q, a - 3.5, a); c.fill(); }
      });
      if (p.alicerce) {
        faixa(P, Q, 0, 5); c.fillStyle = P === L ? '#b5ac9d' : '#968e81'; c.fill();
        dentro(c, () => faixa(P, Q, 0, 5), () => {
          c.strokeStyle = 'rgba(50,40,30,.45)'; c.lineWidth = 0.9;
          traco(P, Q, 0, 2.5, 1, 2.5);
          const passo = 9 / Math.hypot(Q[0] - P[0], Q[1] - P[1]);
          for (let fila = 0; fila < 2; fila++) for (let t = passo * (fila ? 0.5 : 1); t < 1; t += passo) traco(P, Q, t, fila * 2.5, t, fila * 2.5 + 2.5);
        });
        c.strokeStyle = 'rgba(42,29,21,.7)'; c.lineWidth = 1.2; traco(P, Q, 0, 5, 1, 5);
      }
    }
    if (p.enxaimel) {
      for (const [P, Q, ocupado] of [[L, B, porta ? [[porta[0] - 0.03, porta[1] + 0.03]] : []], [B, R, jan.map(([t1, t2]) => [t1 - 0.07, t2 + 0.07])]]) {
        const dt = 13 / Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        c.strokeStyle = '#6b4528'; c.lineWidth = 2.6;
        traco(P, Q, 0, a * 0.55, 1, a * 0.55);
        for (const t0 of [0, 0.5, 1]) {
          traco(P, Q, t0, 0, t0, a);
          for (const lado of [-1, 1]) {
            const t1 = t0 + lado * dt;
            if (t1 < 0 || t1 > 1 || ocupado.some(([u, v]) => Math.max(u, Math.min(t0, t1)) < Math.min(v, Math.max(t0, t1)))) continue;
            traco(P, Q, t0, a - 1, t1, a * 0.55);
          }
        }
      }
    }
    if (p.colunas) {
      for (const [P, Q, cor] of [[L, B, '#ffffff'], [B, R, '#e6e1d6']]) {
        for (let t = 0.1; t < 0.95; t += 0.2) {
          const b0 = naFace(P, Q, t, 0);
          rr(c, b0[0] - 2.5, b0[1] - a + 4, 5, a - 4, 2); pinta(c, cor, 1.2);
        }
      }
    }
    if (porta) {
      const [t1, t2] = porta, ph = Math.min(22, a * 0.7);
      const q = (t, h) => naFace(L, B, t, h);
      poli(c, [q(t1 - 0.025, 0), q(t2 + 0.025, 0), q(t2 + 0.025, ph + 2.2), q(t1 - 0.025, ph + 2.2)]); pinta(c, p.colunas ? '#6e5230' : '#56371f', 1.4);
      const folha = () => poli(c, [q(t1, 0), q(t2, 0), q(t2, ph), q(t1, ph)]);
      folha(); c.fillStyle = p.colunas ? '#8a6a3a' : '#84552f'; c.fill();
      dentro(c, folha, () => {
        c.strokeStyle = 'rgba(40,20,10,.5)'; c.lineWidth = 1;
        for (const f of [1 / 3, 2 / 3]) { const t = t1 + (t2 - t1) * f; c.beginPath(); c.moveTo(...q(t, 0)); c.lineTo(...q(t, ph)); c.stroke(); }
        c.fillStyle = '#3a2e2a';
        for (const hh of [ph * 0.2, ph * 0.72]) { poli(c, [q(t1, hh), q(t1 + 0.06, hh), q(t1 + 0.06, hh + 1.6), q(t1, hh + 1.6)]); c.fill(); }
        c.fillStyle = 'rgba(30,15,5,.35)'; poli(c, [q(t1, ph - 2.5), q(t2, ph - 2.5), q(t2, ph), q(t1, ph)]); c.fill();
      });
      contorno(c, folha, 1.4);
      const m = q(t2 - 0.035, ph * 0.45); circ(c, m[0], m[1], 1.15); pinta(c, '#e8c04a', 0.8);
    }
    const veneziana = mistura(p.telhado, '#2a1d15', 0.22);
    for (const [t1, t2] of jan) {
      const h0 = a * 0.42, h1 = a * 0.78, q = (t, h) => naFace(B, R, t, h), dv = 0.055;
      for (const [s1, s2] of [[t1 - dv, t1], [t2, t2 + dv]]) {
        poli(c, [q(s1, h0), q(s2, h0), q(s2, h1), q(s1, h1)]); pinta(c, veneziana, 1.2);
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.8;
        for (let hh = h0 + 2.2; hh < h1 - 1; hh += 2.2) { c.beginPath(); c.moveTo(...q(s1 + 0.008, hh)); c.lineTo(...q(s2 - 0.008, hh)); c.stroke(); }
      }
      poli(c, [q(t1 - 0.012, h0 - 1.2), q(t2 + 0.012, h0 - 1.2), q(t2 + 0.012, h1 + 1.2), q(t1 - 0.012, h1 + 1.2)]); pinta(c, '#f1e6cf', 1.3);
      const vidro = () => poli(c, [q(t1, h0), q(t2, h0), q(t2, h1), q(t1, h1)]);
      vidro(); c.fillStyle = grad(c, q(t1, h1)[1], q(t2, h0)[1], '#a4cdee', '#3f6d9c'); c.fill();
      dentro(c, vidro, () => {
        c.fillStyle = 'rgba(255,255,255,.4)';
        poli(c, [q(t1, h1 - 1), q(t1 + 0.06, h1 - 1), q(t1 + 0.02, h0 + 1), q(t1 - 0.04, h0 + 1)]); c.fill();
      });
      contorno(c, vidro, 1.1);
      c.strokeStyle = '#f1e6cf'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(...q((t1 + t2) / 2, h0)); c.lineTo(...q((t1 + t2) / 2, h1)); c.moveTo(...q(t1, (h0 + h1) / 2)); c.lineTo(...q(t2, (h0 + h1) / 2)); c.stroke();
      // floreira
      const o = [3.2, 1.6], f0 = h0 - 1.2, f1 = h0 - 4.6;
      poli(c, [q(t1 - 0.015, f0), q(t2 + 0.015, f0), mais(q(t2 + 0.015, f0), o), mais(q(t1 - 0.015, f0), o)]); pinta(c, '#5a3a22', 1);
      for (let i = 0; i < 5; i++) {
        const s = t1 + ((t2 - t1) * (i + 0.5)) / 5, b = mais(q(s, f0 + 0.8), [o[0] * 0.5, o[1] * 0.5]);
        c.fillStyle = '#4f9a3c'; circ(c, b[0], b[1], 1.5); c.fill();
        c.fillStyle = ['#e84a5f', '#ffd23f', '#ff8ac8'][i % 3]; circ(c, b[0] + (i % 2 ? 0.6 : -0.5), b[1] - 0.9, 1); c.fill();
      }
      poli(c, [mais(q(t1 - 0.015, f0), o), mais(q(t2 + 0.015, f0), o), mais(q(t2 + 0.015, f1), o), mais(q(t1 - 0.015, f1), o)]); pinta(c, '#8a5a32', 1.1);
    }
    for (const [P, Q] of [[L, B], [B, R]]) contorno(c, () => faixa(P, Q, 0, a), 2);
    if (porta) {
      const o = [-4.2, 2.1], s = 1.6;
      const d0 = naFace(L, B, porta[0] - 0.02, 0), d1 = naFace(L, B, porta[1] + 0.02, 0);
      poli(c, [up(d1, s), mais(up(d1, s), o), mais(d1, o), d1]); pinta(c, '#7f776b', 1.1);
      poli(c, [mais(up(d0, s), o), mais(up(d1, s), o), mais(d1, o), mais(d0, o)]); pinta(c, '#988f82', 1.1);
      poli(c, [up(d0, s), up(d1, s), mais(up(d1, s), o), mais(up(d0, s), o)]); pinta(c, '#c2b9aa', 1.1);
    }
    // topo
    const Tu = up(T, a), Ru = up(R, a), Bu = up(B, a), Lu = up(L, a);
    if (p.fonte) {
      poli(c, [Tu, Ru, Bu, Lu]); pinta(c, p.parede);
      const ins = (P, Q, k) => [P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k];
      const cx = (Tu[0] + Bu[0]) / 2, cy = (Tu[1] + Bu[1]) / 2;
      const k = 0.18;
      poli(c, [ins(Tu, [cx, cy], k * 1.6), ins(Ru, [cx, cy], k), ins(Bu, [cx, cy], k * 1.6), ins(Lu, [cx, cy], k)]);
      pinta(c, grad(c, Tu[1], Bu[1], '#7cc2ec', '#3d8fcb'), 1.5);
      rr(c, cx - 5, cy - 26, 10, 26, 3); pinta(c, '#d8d2c6', 1.8);
      ell(c, cx, cy - 26, 10, 4); pinta(c, '#cfc8bb', 1.6);
      c.strokeStyle = 'rgba(200,235,255,.9)'; c.lineWidth = 2;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx, cy - 30); c.quadraticCurveTo(cx + s * 16, cy - 40, cx + s * 22, cy - 6); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, cx - 14, cy - 2, 5, 1.6); c.fill(); ell(c, cx + 12, cy + 4, 4, 1.4); c.fill();
      return;
    }
    if (!p.altT) {
      poli(c, [Tu, Ru, Bu, Lu]); pinta(c, p.telhado);
      if (p.ameias) {
        const blocos = [[Lu, Bu], [Bu, Ru]];
        for (const [P, Q] of blocos) for (const t of [0.12, 0.62]) {
          const b0 = naFace(P, Q, t, 0), b1 = naFace(P, Q, t + 0.26, 0);
          poli(c, [b0, b1, [b1[0], b1[1] - 7], [b0[0], b0[1] - 7]]); pinta(c, p.parede, 1.4);
        }
      }
      return;
    }
    const e = 6;
    const Tr = [Tu[0], Tu[1] - e * 0.5], Rr = [Ru[0] + e, Ru[1]], Br = [Bu[0], Bu[1] + e * 0.5], Lr = [Lu[0] - e, Lu[1]];
    const ap = [(Tu[0] + Bu[0]) / 2, (Tu[1] + Bu[1]) / 2 - p.altT];
    const tons = tom(p.telhado);
    const esp = 2.4, beiral = sombreia(p.telhado, 0.5);
    for (const [P, Q] of [[Lr, Br], [Br, Rr]]) { poli(c, [P, Q, [Q[0], Q[1] + esp], [P[0], P[1] + esp]]); pinta(c, beiral, 1.6); }
    for (const [P, Q, cor] of [[Tr, Lr, tons[1]], [Tr, Rr, tons[2]], [Lr, Br, tons[0]], [Br, Rr, tons[3]]]) {
      const face = () => poli(c, [P, Q, ap]);
      face(); c.fillStyle = cor; c.fill();
      dentro(c, face, () => telhas(c, P, Q, ap));
      contorno(c, face, 2);
    }
    dentro(c, () => poli(c, [Tr, Rr, Br, Lr]), () => {
      c.strokeStyle = clareia(p.telhado, 0.45); c.lineWidth = 1.6; c.globalAlpha = 0.65;
      for (const P of [Tr, Lr, Br, Rr]) { c.beginPath(); c.moveTo(P[0] - 0.5, P[1] - 1.4); c.lineTo(ap[0] - 0.5, ap[1] - 1.4); c.stroke(); }
    });
    if (p.colunas) { circ(c, ap[0], ap[1] - 3, 4); pinta(c, '#f2d36a', 1.5); }
    if (p.chamine) chamine(c, p, md);
  }

  // Telhas numa água do telhado (triângulo com o beiral P→Q e o ápice A): fileiras paralelas ao beiral,
  // cada telha com a ponta arredondada para baixo, desencontradas de uma fileira para a outra
  function telhas(c, P, Q, A) {
    const lerp = (U, V, f) => [U[0] + (V[0] - U[0]) * f, U[1] + (V[1] - U[1]) * f];
    const ex = Q[0] - P[0], ey = Q[1] - P[1];
    const dist = Math.abs(ex * (A[1] - P[1]) - ey * (A[0] - P[0])) / Math.hypot(ex, ey);
    const n = Math.max(3, Math.round(dist / 5.5));
    const passo = [(P[0] - A[0]) / n, (P[1] - A[1]) / n]; // uma fileira para baixo
    c.lineWidth = 1;
    for (let k = 0; k < n; k++) {
      const a0 = lerp(P, A, k / n), b0 = lerp(Q, A, k / n);
      const m = Math.max(2, Math.round(Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) / 7));
      const fol = k % 2 ? 0.5 : 0;
      c.beginPath();
      for (let j = -1; j <= m; j++) {
        const s0 = (j + fol) / m, s1 = (j + 1 + fol) / m;
        const u = lerp(a0, b0, s0), v = lerp(a0, b0, s1), meio = lerp(a0, b0, (s0 + s1) / 2);
        if (j === -1) c.moveTo(...u);
        c.quadraticCurveTo(meio[0] + passo[0] * 0.55, meio[1] + passo[1] * 0.55, v[0], v[1]);
      }
      c.strokeStyle = 'rgba(40,10,0,.3)'; c.stroke();
      c.save(); c.translate(-passo[0] * 0.18, -passo[1] * 0.18); c.strokeStyle = 'rgba(255,235,215,.16)'; c.stroke(); c.restore();
    }
  }

  // Chaminé de tijolos na água de trás, à direita (caixa em perspectiva que acompanha a inclinação do telhado)
  function chamine(c, p, md) {
    const T = md.T, a = p.alt;
    const P3 = (x, y, z) => [T[0] + (x - y) * 32, T[1] + (x + y) * 16 - z];
    const zr = (y) => a + (2 * p.altT * y) / p.h;
    const cx = p.w * 0.66, cy = p.h * 0.17, d = 0.13;
    const zTopo = zr(cy + d) + 14, zAba = zTopo - 2.6;
    const x0 = cx - d, x1 = cx + d, y0 = cy - d, y1 = cy + d;
    const fE = () => poli(c, [P3(x0, y1, zr(y1)), P3(x1, y1, zr(y1)), P3(x1, y1, zAba), P3(x0, y1, zAba)]);
    const fD = () => poli(c, [P3(x1, y1, zr(y1)), P3(x1, y0, zr(y0)), P3(x1, y0, zAba), P3(x1, y1, zAba)]);
    for (const [f, cor, linha] of [[fE, '#b4604a', (z) => [P3(x0, y1, z), P3(x1, y1, z)]], [fD, '#8e4636', (z) => [P3(x1, y1, z), P3(x1, y0, z)]]]) {
      f(); c.fillStyle = cor; c.fill();
      dentro(c, f, () => {
        c.strokeStyle = 'rgba(60,25,15,.4)'; c.lineWidth = 0.8;
        let fila = 0;
        for (let z = zAba - 3; z > a; z -= 3, fila++) {
          const [u, v] = linha(z), [u2, v2] = linha(z - 3);
          c.beginPath(); c.moveTo(...u); c.lineTo(...v); c.stroke();
          for (const s of fila % 2 ? [0.5] : [0.25, 0.75]) {
            c.beginPath(); c.moveTo(u[0] + (v[0] - u[0]) * s, u[1] + (v[1] - u[1]) * s); c.lineTo(u2[0] + (v2[0] - u2[0]) * s, u2[1] + (v2[1] - u2[1]) * s); c.stroke();
          }
        }
      });
      contorno(c, f, 1.5);
    }
    const e2 = 0.035, X0 = x0 - e2, X1 = x1 + e2, Y0 = y0 - e2, Y1 = y1 + e2;
    poli(c, [P3(X0, Y1, zAba), P3(X1, Y1, zAba), P3(X1, Y1, zTopo), P3(X0, Y1, zTopo)]); pinta(c, '#9b948a', 1.3);
    poli(c, [P3(X1, Y1, zAba), P3(X1, Y0, zAba), P3(X1, Y0, zTopo), P3(X1, Y1, zTopo)]); pinta(c, '#7d776e', 1.3);
    poli(c, [P3(X0, Y0, zTopo), P3(X1, Y0, zTopo), P3(X1, Y1, zTopo), P3(X0, Y1, zTopo)]); pinta(c, '#bdb6aa', 1.3);
    const i2 = 0.06;
    poli(c, [P3(X0 + i2, Y0 + i2, zTopo), P3(X1 - i2, Y0 + i2, zTopo), P3(X1 - i2, Y1 - i2, zTopo), P3(X0 + i2, Y1 - i2, zTopo)]); c.fillStyle = '#2a1d15'; c.fill();
  }

  function tom(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (k) => `rgb(${Math.min(255, Math.round(r * k))},${Math.min(255, Math.round(g * k))},${Math.min(255, Math.round(b * k))})`;
    return [f(1.08), f(1.22), f(0.86), f(0.74)];
  }

  // ---------- desenhos simples [largura, altura, função] ----------
  // v0.20: gelatina com volume (luz no alto à esquerda, sombra embaixo, bolhas, bochechas e boca aberta)
  function gosma(c, claro, escuro, folha) {
    const corpo = () => {
      c.beginPath();
      c.moveTo(3.6, 25.4);
      c.bezierCurveTo(1.2, 15, 7.5, 6.2, 18, 6);
      c.bezierCurveTo(28.5, 6.2, 34.8, 15, 32.4, 25.4);
      c.bezierCurveTo(33.6, 27.8, 30.6, 29.3, 26.5, 28.7);
      c.quadraticCurveTo(18, 30.4, 9.5, 28.7);
      c.bezierCurveTo(5.4, 29.3, 2.4, 27.8, 3.6, 25.4);
      c.closePath();
    };
    corpo(); c.fillStyle = radial(c, 12, 11, 25, [[0, clareia(claro, 0.3)], [0.42, claro], [1, escuro]]); c.fill();
    dentro(c, corpo, () => {
      c.fillStyle = grad(c, 19, 30, 'rgba(20,30,40,0)', 'rgba(20,30,40,.3)'); c.fillRect(0, 19, 36, 12);
      c.globalAlpha = 0.55; c.fillStyle = clareia(claro, 0.5);
      circ(c, 26.6, 13.6, 1.5); c.fill(); circ(c, 29.2, 18.6, 0.9); c.fill(); circ(c, 7.4, 20.4, 0.8); c.fill();
      c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.9)'; circ(c, 26.1, 13, 0.5); c.fill();
      c.fillStyle = radial(c, 11, 12, 9, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(2, 3, 18, 18);
    });
    borda(c, corpo, -1.3, -1.5, 'rgba(255,255,240,.4)', 1.4);
    contorno(c, corpo, 2.2);
    if (folha) {
      const f = () => { c.beginPath(); c.moveTo(18, 6.6); c.quadraticCurveTo(18.6, 0.8, 25.4, 1.3); c.quadraticCurveTo(22.6, 6.4, 18, 6.6); c.closePath(); };
      f(); c.fillStyle = grad(c, 1, 6.6, clareia(folha, 0.35), folha); c.fill(); contorno(c, f, 1.5);
      c.strokeStyle = sombreia(folha, 0.35); c.lineWidth = 0.8; c.beginPath(); c.moveTo(18.8, 5.6); c.quadraticCurveTo(20.6, 2.8, 24, 1.9); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,.9)'; c.save(); c.translate(10.4, 12.6); c.rotate(-0.62); ell(c, 0, 0, 4, 2.1); c.fill(); c.restore();
    circ(c, 15.1, 9.5, 1.05); c.fill();
    c.fillStyle = 'rgba(255,120,160,.7)'; ell(c, 8.7, 21.8, 2.3, 1.25); c.fill(); ell(c, 27.3, 21.8, 2.3, 1.25); c.fill();
    for (const x of [13, 23]) {
      c.fillStyle = OUT; ell(c, x, 18, 2.4, 3.3); c.fill();
      c.fillStyle = '#fff'; circ(c, x + 0.75, 16.8, 1.05); c.fill(); circ(c, x - 0.7, 19.5, 0.5); c.fill();
    }
    const boca = () => { c.beginPath(); c.moveTo(15.8, 21.2); c.quadraticCurveTo(18, 25.4, 20.2, 21.2); c.quadraticCurveTo(18, 22.1, 15.8, 21.2); c.closePath(); };
    boca(); c.fillStyle = '#5a1f2a'; c.fill();
    dentro(c, boca, () => { c.fillStyle = '#ff8a9a'; ell(c, 18, 24.2, 1.7, 1.2); c.fill(); });
    contorno(c, boca, 1.1);
  }
  // Ave de perfil com as asas abertas (companheiro do Caçador)
  function ave(c, cor, peito, bico) {
    c.beginPath(); c.moveTo(14, 14); c.quadraticCurveTo(4, 0, 1, 6); c.quadraticCurveTo(6, 12, 13, 18); c.closePath(); pinta(c, cor, 1.6);
    ell(c, 17, 15, 9, 6); pinta(c, cor, 1.8);
    c.fillStyle = peito; ell(c, 19, 17, 5, 3.4); c.fill();
    poli(c, [[8, 15], [1, 20], [9, 19]]); pinta(c, cor, 1.4);
    circ(c, 25, 10, 5.4); pinta(c, cor, 1.6);
    poli(c, [[29, 9], [33, 12], [29, 13]]); pinta(c, bico, 1.2);
    c.fillStyle = OUT; circ(c, 26.5, 9, 1.2); c.fill();
    c.beginPath(); c.moveTo(16, 12); c.quadraticCurveTo(24, -2, 31, 2); c.quadraticCurveTo(26, 8, 19, 15); c.closePath(); pinta(c, cor, 1.6);
  }

  // Montaria desenhada embaixo do herói (cavalo, cervo ou lobo)
  function montaria(c, tipo, desenharCavaleiro) {
    const cores = { cavalo: ['#8a5a32', '#6e4524', '#3a2418'], cervo: ['#b07c50', '#946338', '#f4ead6'], lobo: ['#8f929c', '#767984', '#d9dbe0'] };
    const [corpo, escuro, extra] = cores[tipo] || cores.cavalo;
    // pernas de trás
    for (const x of [16, 46]) { rr(c, x, 60, 5, 17, 2); pinta(c, escuro, 1.8); }
    // cauda
    c.beginPath(); c.moveTo(12, 58); c.quadraticCurveTo(2, 60, 4, 74); c.quadraticCurveTo(10, 66, 15, 62); c.closePath(); pinta(c, tipo === 'cervo' ? extra : tipo === 'lobo' ? corpo : extra, 1.6);
    // cavaleiro (pernas ficam escondidas pelo corpo do animal)
    desenharCavaleiro();
    // corpo
    ell(c, 34, 62, 23, 10); pinta(c, corpo, 2.2);
    c.fillStyle = 'rgba(255,255,255,.15)'; ell(c, 30, 57, 14, 3); c.fill();
    // sela
    rr(c, 26, 52, 16, 7, 3); pinta(c, '#7a2f3a', 1.6);
    // pernas da frente
    for (const x of [22, 52]) { rr(c, x, 62, 5, 16, 2); pinta(c, corpo, 1.8); }
    // pescoço e cabeça (à direita)
    poli(c, [[50, 58], [56, 40], [64, 38], [70, 46], [66, 50], [60, 49], [58, 62]]); pinta(c, corpo, 2.2);
    c.fillStyle = OUT; circ(c, 62, 43.5, 1.4); c.fill();
    if (tipo === 'cavalo') { c.beginPath(); c.moveTo(56, 40); c.quadraticCurveTo(50, 46, 51, 56); c.lineTo(54, 50); c.closePath(); pinta(c, extra, 1.4); poli(c, [[58, 39], [59, 33], [62, 38]]); pinta(c, corpo, 1.3); }
    if (tipo === 'cervo') {
      c.strokeStyle = OUT; c.lineWidth = 3.4;
      const g = [[60, 39, 56, 28], [58, 33, 52, 30], [63, 39, 68, 27], [66, 32, 71, 30]];
      g.forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
      c.strokeStyle = '#d0402a'; c.lineWidth = 1.8;
      g.forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
    }
    if (tipo === 'lobo') { poli(c, [[58, 40], [58, 32], [62, 38]]); pinta(c, corpo, 1.3); poli(c, [[63, 39], [65, 31], [67, 39]]); pinta(c, corpo, 1.3); c.fillStyle = '#f2c230'; ell(c, 62, 43.5, 1.8, 1.4); c.fill(); c.fillStyle = OUT; circ(c, 62.3, 43.5, 0.8); c.fill(); }
  }

  // Pinta uma cor por cima do que já foi desenhado (mantém as sombras)
  function tingir(c, w, h, cor, a) {
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = cor; c.fillRect(0, 0, w, h); c.restore();
  }
  // Coroa com a base centrada em (x, y)
  function coroa(c, x, y, s, joia) {
    c.save(); c.translate(x, y); c.scale(s, s);
    poli(c, [[-10, 2], [-11, -9], [-5, -3], [0, -12], [5, -3], [11, -9], [10, 2]]); pinta(c, '#f2c230', 1.8);
    c.fillStyle = '#fff1a8'; rr(c, -9, -2, 18, 2, 1); c.fill();
    c.fillStyle = joia || '#d63c3c'; circ(c, 0, -3.5, 2); c.fill();
    c.fillStyle = '#5ac8ff'; circ(c, -6.5, -2, 1.3); c.fill(); circ(c, 6.5, -2, 1.3); c.fill();
    c.restore();
  }
  // v0.20: frasco de vidro com o líquido até a metade, bolhas, reflexos, barbante e rolha
  function frasco(c, cor) {
    const bojo = () => circ(c, 10, 15.5, 7.5);
    bojo(); c.fillStyle = mistura('#e6f0f4', cor, 0.18); c.fill();
    dentro(c, bojo, () => {
      c.fillStyle = radial(c, 7.5, 13.5, 11, [[0, clareia(cor, 0.35)], [0.5, cor], [1, sombreia(cor, 0.4)]]);
      c.fillRect(1, 12, 18, 12); ell(c, 10, 12, 7.5, 1.7); c.fill();
      c.fillStyle = clareia(cor, 0.45); ell(c, 10, 12, 6.8, 1.35); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; circ(c, 12.8, 16.4, 0.9); c.fill(); circ(c, 11.1, 19.5, 0.6); c.fill(); circ(c, 14.3, 14.2, 0.5); c.fill();
    });
    borda(c, bojo, -1.1, -1.1, 'rgba(255,255,255,.35)', 1);
    contorno(c, bojo, 1.8);
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.beginPath(); c.moveTo(4.7, 12.3); c.quadraticCurveTo(3.5, 16, 5.5, 19.6); c.quadraticCurveTo(5, 16, 6, 12.7); c.closePath(); c.fill();
    circ(c, 13.7, 10.5, 0.8); c.fill();
    const gargalo = () => rr(c, 6.9, 4.4, 6.2, 6.6, 1.3);
    gargalo(); c.fillStyle = grad(c, 4.4, 11, '#f4f9fb', '#c6d8e2'); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(8.1, 5.4, 0.9, 4.8);
    c.fillStyle = '#d6bb82'; c.fillRect(7, 7.3, 6, 1.5);
    contorno(c, gargalo, 1.4);
    const rolha = () => rr(c, 6.6, 0.8, 6.8, 4.4, 1.6);
    rolha(); c.fillStyle = grad(c, 0.8, 4.5, '#c48e58', '#8a5a30'); c.fill(); contorno(c, rolha, 1.5);
    c.fillStyle = 'rgba(70,40,20,.55)'; circ(c, 9, 2.4, 0.45); c.fill(); circ(c, 11.3, 2.9, 0.4); c.fill();
  }
  // v0.20: copa com folhas na borda, luz no alto à esquerda, textura de folhinhas e tronco com raízes
  function arvoreFolhosa(c) {
    const tronco = () => {
      c.beginPath();
      c.moveTo(33, 58); c.lineTo(33, 87);
      c.quadraticCurveTo(32.8, 94.5, 27, 98.2);
      c.quadraticCurveTo(30.5, 99.6, 34.5, 97.6);
      c.quadraticCurveTo(38, 99.8, 41.5, 97.6);
      c.quadraticCurveTo(45.5, 99.6, 49, 98.2);
      c.quadraticCurveTo(43.2, 94.5, 43, 87);
      c.lineTo(43, 58); c.closePath();
    };
    tronco();
    const gt = c.createLinearGradient(31, 0, 45, 0);
    gt.addColorStop(0, '#9a6b40'); gt.addColorStop(0.45, '#7a5232'); gt.addColorStop(1, '#52341d');
    c.fillStyle = gt; c.fill();
    dentro(c, tronco, () => {
      c.strokeStyle = 'rgba(45,26,12,.55)'; c.lineWidth = 1.1;
      for (const [x, y0, y1] of [[35.6, 76, 95], [38.8, 72, 91], [41.3, 78, 97]]) {
        c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + 1.2, y0 + 6, x - 1.2, y1 - 6, x, y1); c.stroke();
      }
      c.fillStyle = '#43291a'; ell(c, 37.4, 85, 1.1, 1.6); c.fill();
      c.strokeStyle = '#a87a4c'; c.lineWidth = 0.8; ell(c, 37.4, 85, 1.9, 2.5); c.stroke();
      c.fillStyle = grad(c, 66, 82, 'rgba(25,15,10,.6)', 'rgba(25,15,10,0)'); c.fillRect(25, 58, 26, 24);
    });
    contorno(c, tronco, 2);
    const bolas = [[38, 46, 24], [20, 58, 15], [56, 58, 15], [38, 25, 17], [23, 36, 14], [53, 36, 14]];
    const n = (r) => Math.max(6, Math.round(r / 2.3));
    const copa = () => { c.beginPath(); bolas.forEach(([x, y, r], i) => nuvem(c, x, y, r, n(r), i * 0.7)); };
    c.lineWidth = 5; c.strokeStyle = OUT;
    bolas.forEach(([x, y, r], i) => { c.beginPath(); nuvem(c, x, y, r, n(r), i * 0.7); c.stroke(); });
    copa(); c.fillStyle = '#3c8639'; c.fill();
    dentro(c, copa, () => {
      const camada = (cor, f) => { c.fillStyle = cor; c.beginPath(); bolas.forEach((b, i) => { const [x, y, r, nn] = f(b); nuvem(c, x, y, r, nn, i * 1.3 + 0.4); }); c.fill(); };
      camada('#2f6e31', ([x, y, r]) => [x + r * 0.12, y + r * 0.38, r * 0.6, n(r * 0.6)]);
      camada('#4fa046', ([x, y, r]) => [x - r * 0.18, y - r * 0.24, r * 0.64, n(r * 0.64)]);
      camada('#6dbb56', ([x, y, r]) => [x - r * 0.34, y - r * 0.42, r * 0.34, n(r * 0.34)]);
      // folhinhas: claras onde bate luz, escuras na sombra
      const rnd = G.rng(4242);
      c.lineWidth = 1.1;
      for (let i = 0; i < 80; i++) {
        const x = 6 + rnd() * 64, y = 8 + rnd() * 66;
        const dono = bolas.find(([bx, by, r]) => Math.hypot(x - bx, y - by) < r * 0.9);
        if (!dono) continue;
        const [bx, by, r] = dono;
        const luz = (-(x - bx) - (y - by) * 1.2) / r;
        c.strokeStyle = luz > 0.2 ? 'rgba(180,232,135,.8)' : luz < -0.45 ? 'rgba(20,60,25,.3)' : 'rgba(40,100,45,.25)';
        const a0 = Math.PI * (0.15 + rnd() * 0.7);
        c.beginPath(); c.arc(x, y - 1.4, 1.5, a0, a0 + 1.6); c.stroke();
      }
      c.fillStyle = grad(c, 54, 74, 'rgba(15,45,20,0)', 'rgba(15,45,20,.26)'); c.fillRect(0, 54, 76, 22);
    });
    c.fillStyle = 'rgba(210,245,160,.9)';
    for (const [x, y] of [[27, 17], [14, 47], [30, 33], [47, 26]]) { circ(c, x, y, 1.1); c.fill(); }
  }
  // v0.20: lobo de perfil com pelo (costas escuras, barriga e juba claras), patas, olho brilhante e presa
  function desenhaLobo(c, k) {
    const sombra = 'rgba(30,20,50,.24)';
    const cauda = () => {
      c.beginPath();
      c.moveTo(15.5, 16.6);
      c.quadraticCurveTo(11.2, 15.4, 9.4, 11.8); c.lineTo(8.2, 12.3);
      c.quadraticCurveTo(7, 8.6, 4.2, 4.6); c.lineTo(3.6, 6.4);
      c.quadraticCurveTo(0.2, 9.2, 1, 13.6); c.lineTo(0.4, 15);
      c.quadraticCurveTo(2.4, 20.6, 8.4, 22); c.lineTo(8.4, 23.2);
      c.quadraticCurveTo(11.4, 23.8, 13.6, 22.6);
      c.closePath();
    };
    cauda(); c.fillStyle = k.cauda; c.fill();
    dentro(c, cauda, () => {
      c.fillStyle = k.barriga; ell(c, 2.4, 6.2, 4.6, 5.2); c.fill();
      c.fillStyle = sombra; ell(c, 10, 24.5, 8, 3.5); c.fill();
    });
    contorno(c, cauda, 2);
    [[14, 30], [22, 31], [37, 31], [45, 30]].forEach(([x, y], i) => {
      const pe = () => rr(c, x, y, 6, 11, 2.5);
      pe(); c.fillStyle = i % 3 ? k.pernas[1] : k.pernas[0]; c.fill();
      dentro(c, pe, () => { c.fillStyle = sombra; c.fillRect(x + 3.9, y, 3, 12); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x, y, 1.5, 12); });
      contorno(c, pe, 2);
      c.lineWidth = 0.9; c.beginPath(); c.moveTo(x + 2.1, y + 11); c.lineTo(x + 2.1, y + 9.3); c.moveTo(x + 3.9, y + 11); c.lineTo(x + 3.9, y + 9.3); c.stroke();
    });
    const corpo = () => ell(c, 29, 24, 19, 10.5);
    corpo(); c.fillStyle = k.corpo; c.fill();
    dentro(c, corpo, () => {
      c.fillStyle = k.costas;
      poli(c, [[8, 8], [48, 8], [48, 18.5], [44, 20.4], [41, 18.6], [37.5, 21], [34, 19.2], [30.5, 21.6], [27, 19.6], [23.5, 21.8], [20, 19.8], [16.5, 21.4], [13, 19.4], [8, 21]]);
      c.fill();
      c.fillStyle = k.barriga;
      poli(c, [[17, 40], [17, 29.6], [20, 28], [23, 29.4], [26.5, 27.6], [30, 29.2], [33.5, 27.4], [37, 29], [40.5, 27.2], [44, 28.6], [47, 27], [47, 40]]);
      c.fill();
      c.fillStyle = sombra; ell(c, 29, 36.5, 20, 5.5); c.fill();
      c.strokeStyle = 'rgba(40,30,60,.35)'; c.lineWidth = 1;
      for (const [x, y] of [[19, 23.6], [24.5, 25], [30, 23.8], [35.5, 25]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.6, y + 1, x + 2.2, y + 3); c.stroke(); }
    });
    borda(c, corpo, 1.3, 1.8, 'rgba(255,255,255,.35)', 1.4);
    contorno(c, corpo, 2.2);
    const juba = [[38.5, 16], [44.5, 20], [47.8, 21.4], [45.9, 23.4], [48.4, 25.2], [45.8, 26.6], [47.2, 28.8], [43.6, 29.4], [41.6, 31], [39.4, 29.8], [36.5, 28.6]];
    poli(c, juba); c.fillStyle = k.barriga; c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); juba.slice(1, -1).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    poli(c, [[40, 11], [42, 1.5], [47, 9]]); pinta(c, k.orelhaLonge, 1.8);
    c.fillStyle = sombreia(k.orelhaLonge, 0.45); poli(c, [[41.9, 9.6], [42.6, 4.6], [45.2, 8.8]]); c.fill();
    poli(c, [[46, 9], [50, 1], [53, 10]]); pinta(c, k.corpo, 1.8);
    c.fillStyle = sombreia(k.corpo, 0.45); poli(c, [[48.2, 8.8], [50, 3.8], [51.6, 9.2]]); c.fill();
    const cabeca = () => { c.beginPath(); c.moveTo(38, 18); c.quadraticCurveTo(39, 7, 49, 8); c.quadraticCurveTo(53, 9, 54, 13); c.lineTo(59, 17); c.quadraticCurveTo(59, 21, 55, 22); c.quadraticCurveTo(46, 26, 38, 18); c.closePath(); };
    cabeca(); c.fillStyle = grad(c, 7, 24, clareia(k.cabeca, 0.18), k.cabeca); c.fill();
    dentro(c, cabeca, () => {
      c.fillStyle = k.focinho;
      poli(c, [[42.4, 21.4], [44.6, 19], [47.8, 17.6], [53, 17.6], [57.4, 18.4], [60, 20.4], [56, 24], [47, 25.5], [44.4, 23.2], [41.6, 23.4]]);
      c.fill();
      c.fillStyle = sombra; ell(c, 47, 26.5, 12, 3.6); c.fill();
    });
    borda(c, cabeca, 1, 1.5, 'rgba(255,255,255,.4)', 1.3);
    contorno(c, cabeca, 2.2);
    c.fillStyle = k.olho; ell(c, 48, 13.5, 2.3, 1.75); c.fill();
    c.fillStyle = OUT; circ(c, 48.6, 13.6, 0.95); c.fill();
    c.fillStyle = '#fff'; circ(c, 48.1, 13, 0.42); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(44.8, 10.4); c.lineTo(50.8, 12.1); c.stroke();
    c.fillStyle = OUT; ell(c, 58.1, 17.3, 1.7, 1.45); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, 57.6, 16.8, 0.45); c.fill();
    c.lineWidth = 1.1; c.beginPath(); c.moveTo(58.6, 19.6); c.quadraticCurveTo(56.5, 21, 53.6, 21); c.stroke();
    poli(c, [[54.4, 21.1], [55.3, 23.6], [56.3, 21]]); pinta(c, '#ffffff', 0.9);
  }

  const DESENHOS = {
    arvore: [76, 104, arvoreFolhosa],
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
    rochedo: [66, 70, (c) => {
      poli(c, [[4, 62], [6, 34], [18, 12], [36, 4], [52, 14], [62, 36], [62, 60], [44, 67], [20, 67]]); pinta(c, '#a08f72', 2.4);
      poli(c, [[10, 34], [20, 14], [36, 7], [50, 16], [56, 34], [38, 40], [22, 40]]); pinta(c, '#c2b292', 0);
      poli(c, [[36, 42], [56, 36], [60, 58], [44, 64]]); c.fillStyle = '#857659'; c.fill();
      c.strokeStyle = '#6e6048'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(24, 42); c.lineTo(28, 52); c.lineTo(24, 62); c.stroke();
    }],
    arbusto: [40, 28, (c) => {
      const b = [[12, 18, 9], [22, 14, 10], [30, 19, 8]];
      c.lineWidth = 4; c.strokeStyle = OUT; b.forEach(([x, y, r]) => { circ(c, x, y, r); c.stroke(); });
      c.fillStyle = '#3f8a3c'; b.forEach(([x, y, r]) => { circ(c, x, y, r); c.fill(); });
      c.fillStyle = '#5fae4f'; b.forEach(([x, y, r]) => { circ(c, x - r * 0.3, y - r * 0.35, r * 0.4); c.fill(); });
      c.fillStyle = '#d64a5a'; [[14, 14], [25, 11], [31, 18]].forEach(([x, y]) => { circ(c, x, y, 1.6); c.fill(); });
    }],
    arbustoSeco: [40, 28, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3.2;
      const galhos = [[20, 26, 8, 8], [20, 26, 14, 4], [20, 26, 24, 3], [20, 26, 32, 9], [20, 26, 20, 6]];
      galhos.forEach(([x0, y0, x1, y1]) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); });
      c.strokeStyle = '#a07a46'; c.lineWidth = 1.6;
      galhos.forEach(([x0, y0, x1, y1]) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); });
    }],
    canteiro: [44, 32, (c) => {
      poli(c, [[22, 8], [42, 18], [22, 28], [2, 18]]); pinta(c, '#8a6a44');
      poli(c, [[22, 10], [38, 18], [22, 26], [6, 18]]); pinta(c, '#5a3a24', 0);
      const cores = ['#e8506a', '#ffd84a', '#f4f0e6', '#b07ad8'];
      for (let i = 0; i < 9; i++) {
        const x = 12 + (i % 3) * 10 + (i > 2 ? 0 : 0), y = 12 + Math.floor(i / 3) * 4 + (i % 3) * 1.5;
        c.fillStyle = '#3f8a3c'; ell(c, x, y + 2, 3, 2); c.fill();
        c.fillStyle = cores[i % 4]; circ(c, x, y, 2); c.fill();
      }
    }],
    lanterna: [16, 56, (c) => {
      rr(c, 6.5, 14, 3, 40, 1.5); pinta(c, '#3a3a3a', 1.4);
      rr(c, 2, 4, 12, 12, 2); pinta(c, '#3a3a3a', 1.6);
      rr(c, 4, 6, 8, 8, 1); c.fillStyle = '#ffd86a'; c.fill();
      poli(c, [[1, 4], [15, 4], [8, -1]]); pinta(c, '#3a3a3a', 1.4);
      rr(c, 3, 52, 10, 4, 1); pinta(c, '#3a3a3a', 1.4);
    }],
    barricada: [64, 40, (c) => {
      for (const x of [10, 54]) { rr(c, x - 3, 14, 6, 24, 2); pinta(c, '#7a5232'); }
      for (const y of [16, 26]) { c.save(); c.translate(32, y); c.rotate(y === 16 ? -0.12 : 0.12); rr(c, -30, -4, 60, 8, 2); pinta(c, '#c9a13a'); c.fillStyle = '#2a1d15'; for (let x = -24; x < 30; x += 14) c.fillRect(x, -4, 6, 8); c.restore(); }
    }],
    sombra: [40, 16, (c) => { c.fillStyle = 'rgba(0,0,0,.26)'; ell(c, 20, 8, 19, 7); c.fill(); }],
    marca: [34, 18, (c) => { c.strokeStyle = '#fffbe8'; c.lineWidth = 2.2; ell(c, 17, 9, 14, 6.5); c.stroke(); }],
    anel: [48, 24, (c) => {
      c.strokeStyle = '#ff5544'; c.lineWidth = 2.6; ell(c, 24, 12, 20, 8.5); c.stroke();
      c.strokeStyle = 'rgba(255,90,70,.4)'; c.lineWidth = 1.2; ell(c, 24, 12, 15, 6); c.stroke();
    }],
    brilho: [64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, 'rgba(255,248,200,1)'); g.addColorStop(0.4, 'rgba(255,214,90,.7)'); g.addColorStop(1, 'rgba(255,190,40,0)');
      c.fillStyle = g; circ(c, 32, 32, 31); c.fill();
    }],
    faisca: [14, 14, (c) => {
      poli(c, [[7, 0], [8.6, 5.4], [14, 7], [8.6, 8.6], [7, 14], [5.4, 8.6], [0, 7], [5.4, 5.4]]);
      c.fillStyle = '#fff6c8'; c.fill();
    }],
    portal: [120, 60, (c) => {
      const g = c.createRadialGradient(60, 30, 4, 60, 30, 58);
      g.addColorStop(0, 'rgba(230,250,255,.95)'); g.addColorStop(0.35, 'rgba(120,210,255,.65)'); g.addColorStop(1, 'rgba(60,140,255,0)');
      c.save(); c.scale(1, 0.5); c.fillStyle = g; circ(c, 60, 60, 58); c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) { ell(c, 60, 30, 22 + k * 12, 11 + k * 6); c.globalAlpha = 0.8 - k * 0.22; c.stroke(); }
      c.globalAlpha = 1;
    }],
    bolha: [10, 10, (c) => { circ(c, 5, 5, 4); c.fillStyle = 'rgba(200,240,255,.9)'; c.fill(); }],
    bola: [20, 20, (c) => {
      const g = c.createRadialGradient(10, 10, 0, 10, 10, 10);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; circ(c, 10, 10, 10); c.fill();
    }],
    flecha: [28, 8, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(2, 4); c.lineTo(22, 4); c.stroke();
      c.strokeStyle = '#a8784a'; c.lineWidth = 1.4; c.stroke();
      poli(c, [[27, 4], [20, 0.8], [21, 4], [20, 7.2]]); pinta(c, '#dfe4ea', 1.2);
      poli(c, [[1, 1], [6, 4], [1, 7], [3, 4]]); pinta(c, '#e8e0d0', 1);
    }],
    feixe: [26, 130, (c) => {
      const g = c.createLinearGradient(0, 0, 26, 0);
      g.addColorStop(0, 'rgba(255,250,200,0)'); g.addColorStop(0.5, 'rgba(255,250,220,1)'); g.addColorStop(1, 'rgba(255,250,200,0)');
      c.fillStyle = g; c.fillRect(0, 0, 26, 130);
    }],
    area: [80, 40, (c) => {
      c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, 40, 20, 38, 18); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.4; c.stroke();
    }],
    carrinho: [46, 40, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(38, 22); c.lineTo(46, 14); c.stroke();
      c.strokeStyle = '#8a6038'; c.lineWidth = 1.6; c.stroke();
      // mercadoria
      circ(c, 12, 12, 5); pinta(c, '#d63c3c', 1.5); circ(c, 21, 10, 5); pinta(c, '#e8c04a', 1.5); rr(c, 26, 7, 9, 8, 2); pinta(c, '#5a9e58', 1.5);
      poli(c, [[3, 14], [40, 14], [37, 30], [6, 30]]); pinta(c, grad(c, 14, 30, '#c48a52', '#9a6838'), 2.2);
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(5, 22); c.lineTo(38.5, 22); c.stroke();
      for (const x of [11, 31]) { circ(c, x, 32, 6); pinta(c, '#6b4a2a', 2); circ(c, x, 32, 1.8); c.fillStyle = OUT; c.fill(); }
    }],
    alvoTreino: [32, 56, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(16, 54); c.lineTo(16, 24); c.stroke();
      c.strokeStyle = '#8a6038'; c.lineWidth = 2.2; c.stroke();
      rr(c, 4, 28, 24, 5, 2); pinta(c, '#c9a35a', 1.6);
      circ(c, 16, 14, 12); pinta(c, '#f4ecd8', 2);
      circ(c, 16, 14, 8); pinta(c, '#d63c3c', 1.4);
      circ(c, 16, 14, 4); pinta(c, '#f4ecd8', 1.2);
      circ(c, 16, 14, 1.6); c.fillStyle = '#d63c3c'; c.fill();
    }],
    onda: [80, 40, (c) => { c.strokeStyle = 'rgba(255,230,180,.9)'; c.lineWidth = 3; ell(c, 40, 20, 37, 17); c.stroke(); }],

    // ----- monstros -----
    gosminha: [36, 32, (c) => gosma(c, '#a6e870', '#58a83e', '#3f8f3a')],
    gosmaAmbar: [36, 32, (c) => {
      gosma(c, '#ffd27a', '#d88a1e', null);
      c.fillStyle = 'rgba(120,60,10,.35)'; circ(c, 24, 25, 2); c.fill(); circ(c, 9, 23, 1.4); c.fill();
    }],
    cogumelo: [36, 42, (c) => {
      ell(c, 12, 38, 4.5, 2.6); pinta(c, '#d9c39a', 1.6); ell(c, 24, 38, 4.5, 2.6); pinta(c, '#d9c39a', 1.6);
      rr(c, 10.5, 19, 15, 19, 6); pinta(c, '#f5e8cb');
      c.fillStyle = OUT; ell(c, 14.5, 27, 1.6, 2.4); c.fill(); ell(c, 21.5, 27, 1.6, 2.4); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.arc(18, 30.5, 1.8, 0.3, Math.PI - 0.3); c.stroke();
      c.beginPath(); c.moveTo(2, 20); c.quadraticCurveTo(2, 2, 18, 2); c.quadraticCurveTo(34, 2, 34, 20); c.quadraticCurveTo(18, 25, 2, 20); c.closePath();
      pinta(c, grad(c, 2, 22, '#ec7350', '#c4462e'), 2.2);
      c.fillStyle = '#fff4e2';
      [[11, 9, 3.2], [23, 7.5, 2.6], [28, 15, 2.2], [17, 15.5, 2.3], [6.5, 15, 1.6]].forEach(([x, y, r]) => { circ(c, x, y, r); c.fill(); });
    }],
    lebrinha: [40, 36, (c) => {
      ell(c, 9, 25, 5, 5); pinta(c, '#f4efe6', 1.8);
      ell(c, 19, 25, 12, 9); pinta(c, '#cfa77a', 2.2);
      ell(c, 30, 17, 8, 7.5); pinta(c, '#d8b286', 2.2);
      rr(c, 25, 1, 4, 12, 2); pinta(c, '#d8b286', 1.6); rr(c, 30, 2, 4, 12, 2); pinta(c, '#cfa77a', 1.6);
      c.fillStyle = '#f2b8b0'; rr(c, 26, 3, 2, 8, 1); c.fill();
      poli(c, [[33, 10], [36, 2], [37, 11]]); pinta(c, '#f4ecd8', 1.4);
      c.fillStyle = OUT; ell(c, 33, 16, 1.6, 2.2); c.fill(); circ(c, 37.5, 19, 1.1); c.fill();
      c.fillStyle = '#fff'; circ(c, 33.5, 15.2, 0.6); c.fill();
      rr(c, 12, 30, 6, 5, 2); pinta(c, '#cfa77a', 1.4); rr(c, 23, 30, 6, 5, 2); pinta(c, '#cfa77a', 1.4);
    }],
    besouro: [44, 34, (c) => {
      for (const [x, y] of [[10, 28], [16, 30], [28, 30], [34, 28]]) { c.strokeStyle = OUT; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + (x < 22 ? -3 : 3), y + 2); c.stroke(); }
      ell(c, 22, 19, 17, 12); pinta(c, grad(c, 7, 31, '#5ec4a8', '#2a7a6a'), 2.4);
      c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(22, 8); c.lineTo(22, 30); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, 14, 13, 4, 2); c.fill();
      ell(c, 37, 22, 7, 6); pinta(c, '#2f3a40', 2);
      poli(c, [[40, 17], [44, 8], [43, 18]]); pinta(c, '#2f3a40', 1.4);
      c.fillStyle = '#fff'; circ(c, 39, 21, 1.6); c.fill(); c.fillStyle = OUT; circ(c, 39.4, 21, 0.8); c.fill();
    }],
    lobo: [60, 44, (c) => desenhaLobo(c, {
      corpo: '#8f929c', cauda: '#7d808b', pernas: ['#666973', '#80838e'], barriga: '#c9cbd2', costas: '#767984',
      orelhaLonge: '#7d808b', cabeca: '#9a9da7', focinho: '#d9dbe0', olho: '#f2c230' })],
    vespinha: [40, 36, (c) => {
      c.fillStyle = 'rgba(220,240,255,.75)'; c.strokeStyle = OUT; c.lineWidth = 1.4;
      ell(c, 16, 9, 7, 5); c.fill(); c.stroke(); ell(c, 26, 8, 7, 5); c.fill(); c.stroke();
      ell(c, 14, 22, 10, 8); pinta(c, '#f2c230', 2.2);
      c.fillStyle = OUT; c.fillRect(9, 15, 3, 14); c.fillRect(15, 14.5, 3, 15);
      poli(c, [[4, 22], [-1, 25], [5, 25]]); pinta(c, OUT, 1);
      circ(c, 28, 19, 8); pinta(c, '#f2c230', 2.2);
      olhos(c, 26, 32, 18, 1.7, 2.4);
      c.strokeStyle = OUT; c.lineWidth = 1.4; c.beginPath(); c.moveTo(27, 11); c.lineTo(25, 5); c.moveTo(31, 11); c.lineTo(34, 6); c.stroke();
    }],
    toquinho: [44, 46, (c) => {
      for (const [x0, x1] of [[10, 4], [34, 40]]) { c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, 26); c.lineTo(x1, 18); c.stroke(); c.strokeStyle = '#8a5d34'; c.lineWidth = 2; c.stroke(); }
      rr(c, 10, 10, 24, 32, 6); pinta(c, '#8a5d34', 2.2);
      ell(c, 22, 11, 12, 4); pinta(c, '#d9b27a', 2);
      c.strokeStyle = '#a77a4a'; c.lineWidth = 1; ell(c, 22, 11, 7, 2.2); c.stroke();
      c.strokeStyle = 'rgba(40,25,15,.4)'; c.lineWidth = 1.2; for (const x of [15, 28]) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x + 1, 38); c.stroke(); }
      olhos(c, 17, 27, 24, 2, 3);
      c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(14, 19); c.lineTo(19, 21); c.moveTo(30, 19); c.lineTo(25, 21); c.stroke();
      c.beginPath(); c.arc(22, 33, 3, Math.PI + 0.3, -0.3); c.stroke();
      ell(c, 15, 43, 5, 2.5); pinta(c, '#6e4a2a', 1.4); ell(c, 29, 43, 5, 2.5); pinta(c, '#6e4a2a', 1.4);
      c.fillStyle = '#4f8f3e'; ell(c, 30, 8, 4, 2.2); c.fill();
    }],
    toquinhoToco: [44, 46, (c) => {
      rr(c, 10, 14, 24, 28, 5); pinta(c, '#8a5d34', 2.2);
      ell(c, 22, 15, 12, 4); pinta(c, '#d9b27a', 2);
      c.strokeStyle = '#a77a4a'; c.lineWidth = 1; ell(c, 22, 15, 7, 2.2); c.stroke();
      c.strokeStyle = 'rgba(40,25,15,.4)'; c.lineWidth = 1.2; for (const x of [15, 22, 28]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x + 1, 40); c.stroke(); }
      poli(c, [[6, 42], [12, 36], [16, 42]]); pinta(c, '#6e4a2a', 1.4); poli(c, [[28, 42], [33, 36], [38, 42]]); pinta(c, '#6e4a2a', 1.4);
      c.fillStyle = '#4f8f3e'; ell(c, 30, 12, 4, 2.2); c.fill();
    }],
    fada: [36, 40, (c) => {
      c.fillStyle = 'rgba(255,200,240,.7)'; c.strokeStyle = 'rgba(140,60,120,.8)'; c.lineWidth = 1.2;
      ell(c, 9, 14, 8, 11); c.fill(); c.stroke(); ell(c, 27, 14, 8, 11); c.fill(); c.stroke();
      poli(c, [[12, 22], [24, 22], [27, 36], [9, 36]]); pinta(c, '#ff9ad2', 1.8);
      circ(c, 18, 15, 7.5); pinta(c, '#fbe0cc', 1.8);
      c.beginPath(); c.arc(18, 13, 8, Math.PI * 1.05, -0.05); c.lineTo(25, 10); c.lineTo(18, 9); c.lineTo(11, 10); c.closePath(); pinta(c, '#9a5ad8', 1.6);
      c.fillStyle = OUT; ell(c, 15.5, 16, 1.3, 1.9); c.fill(); ell(c, 20.5, 16, 1.3, 1.9); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.arc(18, 18.5, 1.6, 0.3, Math.PI - 0.3); c.stroke();
      c.fillStyle = '#fff6a0'; circ(c, 30, 30, 1.8); c.fill(); circ(c, 5, 30, 1.2); c.fill(); circ(c, 32, 4, 1.3); c.fill();
    }],
    aranha: [52, 36, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3.2;
      for (let k = 0; k < 4; k++) {
        const y = 14 + k * 4;
        c.beginPath(); c.moveTo(20, y); c.lineTo(8 - k, y - 8 + k * 2); c.lineTo(2 + k * 2, y + 10); c.stroke();
        c.beginPath(); c.moveTo(32, y); c.lineTo(44 + k, y - 8 + k * 2); c.lineTo(50 - k * 2, y + 10); c.stroke();
      }
      c.strokeStyle = '#4a5a3a'; c.lineWidth = 1.4;
      ell(c, 26, 17, 13, 10); pinta(c, '#5d6e44', 2.2);
      c.fillStyle = '#7fa24a'; ell(c, 22, 12, 6, 3.5); c.fill(); ell(c, 31, 14, 4, 2.5); c.fill();
      ell(c, 26, 27, 8, 6); pinta(c, '#4a583a', 2);
      c.fillStyle = '#ff5544'; for (const [x, y] of [[23, 25], [29, 25], [24.5, 28], [27.5, 28]]) { circ(c, x, y, 1.3); c.fill(); }
    }],
    cervo: [64, 70, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 4;
      const galhos = [[44, 18, 38, 4], [41, 10, 34, 8], [50, 18, 56, 3], [53, 10, 61, 9]];
      galhos.forEach(([x0, y0, x1, y1]) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); });
      c.strokeStyle = '#efe3c4'; c.lineWidth = 2;
      galhos.forEach(([x0, y0, x1, y1]) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); });
      [[14, 48], [22, 49], [38, 49], [46, 48]].forEach(([x, y], i) => { rr(c, x, y, 5, 18, 2); pinta(c, i % 3 ? '#9a6a40' : '#83582f'); });
      ell(c, 30, 42, 21, 11); pinta(c, '#a8754a', 2.2);
      c.fillStyle = '#e8d6b8'; ell(c, 30, 48, 13, 3.5); c.fill();
      c.fillStyle = '#f4ead6'; for (const [x, y] of [[22, 37], [28, 35], [34, 37], [26, 41]]) { circ(c, x, y, 1.6); c.fill(); }
      c.beginPath(); c.moveTo(42, 38); c.lineTo(44, 22); c.lineTo(52, 20); c.lineTo(60, 26); c.lineTo(56, 30); c.lineTo(50, 30); c.lineTo(50, 40); c.closePath(); pinta(c, '#b07c50', 2.2);
      c.fillStyle = OUT; circ(c, 59, 26.5, 1.6); c.fill();
      c.fillStyle = OUT; ell(c, 51, 23.5, 1.5, 1.8); c.fill();
      poli(c, [[46, 21], [42, 15], [49, 19]]); pinta(c, '#b07c50', 1.4);
    }],
    tatu: [48, 34, (c) => {
      rr(c, 12, 26, 6, 6, 2); pinta(c, '#6e6458', 1.4); rr(c, 30, 26, 6, 6, 2); pinta(c, '#6e6458', 1.4);
      c.beginPath(); c.moveTo(5, 26); c.quadraticCurveTo(6, 4, 24, 4); c.quadraticCurveTo(42, 4, 40, 26); c.closePath();
      pinta(c, grad(c, 4, 26, '#b5aa98', '#7c7264'), 2.2);
      c.strokeStyle = OUT; c.lineWidth = 1.4;
      for (const x of [14, 20, 26, 32]) { c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + 1, 16, x, 26); c.stroke(); }
      c.beginPath(); c.moveTo(39, 18); c.quadraticCurveTo(48, 18, 47, 25); c.lineTo(39, 26); c.closePath(); pinta(c, '#a39582', 2);
      c.fillStyle = OUT; circ(c, 42, 20.5, 1.3); c.fill();
      poli(c, [[40, 16], [41, 10], [44, 16]]); pinta(c, '#a39582', 1.3);
      c.beginPath(); c.moveTo(6, 22); c.lineTo(0, 26); c.lineTo(7, 25); pinta(c, '#8c8170', 1.4);
    }],
    corvo: [44, 38, (c) => {
      c.beginPath(); c.moveTo(18, 18); c.quadraticCurveTo(2, 4, 0, 18); c.quadraticCurveTo(8, 22, 18, 24); c.closePath(); pinta(c, '#2c2c3a', 2);
      ell(c, 20, 24, 12, 8); pinta(c, '#333344', 2.2);
      c.beginPath(); c.moveTo(22, 20); c.quadraticCurveTo(40, 2, 44, 16); c.quadraticCurveTo(34, 22, 22, 26); c.closePath(); pinta(c, '#3a3a4c', 2);
      circ(c, 31, 17, 7); pinta(c, '#333344', 2);
      poli(c, [[36, 15], [44, 19], [36, 21]]); pinta(c, '#e8b23a', 1.6);
      c.fillStyle = '#ffd84a'; circ(c, 32, 15.5, 1.8); c.fill(); c.fillStyle = OUT; circ(c, 32.4, 15.5, 0.9); c.fill();
      c.strokeStyle = 'rgba(140,150,220,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(12, 22); c.lineTo(26, 22); c.stroke();
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(18, 31); c.lineTo(17, 36); c.moveTo(23, 31); c.lineTo(24, 36); c.stroke();
    }],
    golem: [64, 70, (c) => {
      rr(c, 16, 50, 12, 18, 4); pinta(c, '#8a8274'); rr(c, 36, 50, 12, 18, 4); pinta(c, '#7a7264');
      rr(c, 2, 26, 14, 26, 6); pinta(c, '#9a9282'); rr(c, 48, 26, 14, 26, 6); pinta(c, '#857d6e');
      poli(c, [[12, 20], [52, 20], [56, 52], [8, 52]]); pinta(c, grad(c, 20, 52, '#b0a796', '#857d6e'), 2.4);
      c.fillStyle = 'rgba(0,0,0,.18)'; for (const [x, y, r] of [[20, 30, 3], [42, 40, 4], [30, 46, 2.5], [46, 28, 2]]) { circ(c, x, y, r); c.fill(); }
      rr(c, 20, 4, 24, 18, 6); pinta(c, '#a39a88', 2.2);
      c.fillStyle = '#6fd2ff'; rr(c, 24, 11, 6, 4, 1.5); c.fill(); rr(c, 34, 11, 6, 4, 1.5); c.fill();
      circ(c, 32, 36, 5); c.fillStyle = 'rgba(111,210,255,.85)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    }],
    saqueador: [40, 60, (c) => pessoa(c, PESSOAS.saqueador)],
    loboLua: [60, 44, (c) => {
      desenhaLobo(c, {
        corpo: '#c4cee8', cauda: '#a8b4d8', pernas: ['#8a96bc', '#b4c0e0'], barriga: '#eef2ff', costas: '#9aa8d0',
        orelhaLonge: '#a8b4d8', cabeca: '#cdd6ee', focinho: '#ffffff', olho: '#6ad0ff' });
      c.fillStyle = '#fff6c0'; poli(c, [[26, 15], [28, 12], [30, 15], [28, 17]]); c.fill(); // marca de lua
    }],
    // ----- noturnos e eventos (v0.16) -----
    vagalume: [40, 36, (c) => {
      c.fillStyle = 'rgba(200,255,120,.25)'; circ(c, 12, 24, 11); c.fill();
      c.fillStyle = 'rgba(220,240,255,.7)'; c.strokeStyle = OUT; c.lineWidth = 1.3;
      ell(c, 18, 10, 7, 4.5); c.fill(); c.stroke(); ell(c, 27, 10, 6, 4); c.fill(); c.stroke();
      ell(c, 12, 23, 9, 7.5); pinta(c, '#d8ff70', 2); c.fillStyle = 'rgba(255,255,200,.8)'; ell(c, 10, 22, 4.5, 3.5); c.fill();
      ell(c, 22, 20, 6, 5.5); pinta(c, '#5a4a3a', 2);
      circ(c, 30, 18, 6); pinta(c, '#6a5a48', 2);
      olhos(c, 28, 33, 17, 1.6, 2.2);
      c.strokeStyle = OUT; c.lineWidth = 1.3; c.beginPath(); c.moveTo(30, 12); c.quadraticCurveTo(29, 6, 26, 4); c.moveTo(33, 13); c.quadraticCurveTo(35, 7, 38, 6); c.stroke();
    }],
    corujaSombria: [44, 44, (c) => {
      for (const s of [-1, 1]) { c.save(); c.translate(22, 0); c.scale(s, 1); c.beginPath(); c.moveTo(8, 18); c.quadraticCurveTo(22, 14, 21, 32); c.quadraticCurveTo(14, 28, 9, 30); c.closePath(); pinta(c, '#4a3e62', 1.8); c.restore(); }
      ell(c, 22, 26, 12, 14); pinta(c, grad(c, 12, 40, '#6a5a8a', '#3e3456'), 2.2);
      c.fillStyle = '#8a7aaa'; ell(c, 22, 31, 7, 8); c.fill();
      c.strokeStyle = 'rgba(40,30,60,.5)'; c.lineWidth = 1; for (const y of [27, 31, 35]) { c.beginPath(); c.arc(22, y, 4, 0.3, Math.PI - 0.3); c.stroke(); }
      poli(c, [[11, 15], [13, 4], [18, 13]]); pinta(c, '#4a3e62', 1.5); poli(c, [[33, 15], [31, 4], [26, 13]]); pinta(c, '#4a3e62', 1.5);
      for (const x of [16.5, 27.5]) { circ(c, x, 18, 5); pinta(c, '#ffd84a', 1.6); c.fillStyle = OUT; circ(c, x, 18, 2.4); c.fill(); c.fillStyle = '#fff'; circ(c, x - 0.8, 17, 0.8); c.fill(); }
      poli(c, [[20, 22], [24, 22], [22, 26]]); pinta(c, '#e8a83a', 1.2);
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(18, 39); c.lineTo(17, 43); c.moveTo(26, 39); c.lineTo(27, 43); c.stroke();
    }],
    espantalho: [44, 64, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 4.4; c.beginPath(); c.moveTo(22, 62); c.lineTo(22, 24); c.stroke(); c.strokeStyle = '#8a6038'; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = OUT; c.lineWidth = 4.4; c.beginPath(); c.moveTo(2, 30); c.lineTo(42, 30); c.stroke(); c.strokeStyle = '#8a6038'; c.lineWidth = 2.4; c.stroke();
      poli(c, [[11, 26], [33, 26], [36, 50], [8, 50]]); pinta(c, '#7a5a9a', 2);
      c.fillStyle = '#c86a4a'; c.fillRect(13, 32, 6, 6); c.fillStyle = '#5a8a5a'; c.fillRect(25, 40, 6, 5);
      for (const [x, y, a] of [[4, 32, 0.4], [40, 32, -0.4], [12, 50, 0.2], [32, 50, -0.2], [22, 51, 0]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#e8c860'; for (let k = -2; k <= 2; k++) c.fillRect(k * 1.4 - 0.5, 0, 1.1, 6); c.restore(); }
      circ(c, 22, 18, 9); pinta(c, '#e8d8a8', 2);
      c.fillStyle = OUT; poli(c, [[16, 15], [20, 15], [18, 19]]); c.fill(); poli(c, [[24, 15], [28, 15], [26, 19]]); c.fill();
      c.fillStyle = '#ff9a3a'; circ(c, 18, 16.5, 0.9); c.fill(); circ(c, 26, 16.5, 0.9); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(16, 23); for (let k = 0; k < 6; k++) c.lineTo(17 + k * 2, k % 2 ? 22 : 24); c.stroke();
      ell(c, 22, 10, 15, 3.6); pinta(c, '#c8a050', 1.6); c.beginPath(); c.moveTo(14, 10); c.lineTo(17, 1); c.lineTo(27, 0); c.lineTo(30, 10); c.closePath(); pinta(c, '#c8a050', 1.6);
      c.fillStyle = '#8a6a3a'; c.fillRect(16, 6.5, 13, 2);
    }],
    gosminhaDourada: [36, 32, (c) => {
      gosma(c, '#fff0a0', '#e0a820', null);
      c.fillStyle = '#ffffff'; for (const [x, y, r] of [[6, 8, 1.6], [30, 6, 1.3], [32, 22, 1.1]]) { poli(c, [[x, y - r * 2], [x + r * 0.6, y - r * 0.6], [x + r * 2, y], [x + r * 0.6, y + r * 0.6], [x, y + r * 2], [x - r * 0.6, y + r * 0.6], [x - r * 2, y], [x - r * 0.6, y - r * 0.6]]); c.fill(); }
    }],
    // v0.19.3: luz quente das lanternas (antes tinha o mesmo nome do brilho branco e apagava ele)
    brilhoQuente: [64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,220,140,.9)'); g.addColorStop(0.35, 'rgba(255,190,90,.45)'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }],

    // ----- caverna (v0.5) -----
    morcego: [50, 34, (c) => {
      for (const s of [-1, 1]) {
        c.save(); c.translate(25, 0); c.scale(s, 1);
        c.beginPath(); c.moveTo(4, 14); c.quadraticCurveTo(14, 2, 24, 6); c.lineTo(21, 13); c.lineTo(17, 11); c.lineTo(14, 17); c.lineTo(10, 14); c.lineTo(6, 20); c.closePath();
        pinta(c, '#5a4a6a', 1.8);
        c.strokeStyle = 'rgba(30,20,40,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(6, 15); c.lineTo(17, 8); c.moveTo(6, 15); c.lineTo(14, 16); c.stroke();
        c.restore();
      }
      ell(c, 25, 18, 7, 8); pinta(c, '#6e5c80', 2);
      poli(c, [[20, 12], [19, 4], [24, 10]]); pinta(c, '#6e5c80', 1.4); poli(c, [[30, 12], [31, 4], [26, 10]]); pinta(c, '#6e5c80', 1.4);
      c.fillStyle = '#ff4a4a'; circ(c, 22.5, 16, 1.6); c.fill(); circ(c, 27.5, 16, 1.6); c.fill();
      c.fillStyle = '#fff'; poli(c, [[23, 21], [24, 24], [25, 21]]); c.fill(); poli(c, [[25.5, 21], [26.5, 24], [27.5, 21]]); c.fill();
    }],
    mineiro: [40, 60, (c) => {
      pessoa(c, { roupa: '#6a7a8a', sombraRoupa: '#566472', calca: '#3a4450', chapeu: 'elmo', arma: 'machado', pele: '#c8d8e0', barba: '#8a9aa8' });
      c.fillStyle = '#ffe48a'; circ(c, 20, 6.5, 2.4); c.fill();
      tingir(c, 40, 60, '#9fe0ff', 0.35);
      c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,.82)'; c.fillRect(0, 0, 40, 60); c.restore();
      const g = c.createRadialGradient(20, 6, 0, 20, 6, 9); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,240,170,0)');
      c.fillStyle = g; circ(c, 20, 6, 9); c.fill();
    }],
    cristalino: [52, 40, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(26 + s * 10, 28 + k * 2); c.lineTo(26 + s * (18 + k * 2), 32 + k * 2); c.lineTo(26 + s * (20 + k * 2), 38); c.stroke(); }
      for (const s of [-1, 1]) {
        c.save(); c.translate(26 + s * 18, 18); c.scale(s, 1);
        ell(c, 0, 0, 6, 5); pinta(c, '#7ab8d8', 1.8); poli(c, [[2, -4], [8, -9], [6, -2]]); pinta(c, '#7ab8d8', 1.4);
        c.restore();
      }
      ell(c, 26, 27, 15, 9); pinta(c, '#5a8aa8', 2.2);
      const cr = [[16, 24, 6, 16], [24, 22, 8, 10], [33, 23, 6, 14], [28, 26, 5, 18]];
      for (const [x, y, w, top] of cr) { poli(c, [[x - w / 2, y], [x, top], [x + w / 2, y]]); pinta(c, '#bfe8ff', 1.4); c.fillStyle = 'rgba(255,255,255,.6)'; poli(c, [[x - w / 4, y - 2], [x, top + 2], [x, y - 2]]); c.fill(); }
      c.fillStyle = OUT; circ(c, 22, 28, 1.6); c.fill(); circ(c, 30, 28, 1.6); c.fill();
    }],
    paredeCaverna: [66, 72, (c) => {
      poli(c, [[3, 66], [6, 30], [16, 10], [32, 3], [48, 9], [60, 28], [63, 66], [44, 71], [22, 71]]); pinta(c, grad(c, 3, 71, '#6a5e74', '#3a3242'), 2.4);
      poli(c, [[12, 32], [20, 13], [32, 7], [46, 13], [54, 30], [36, 36], [22, 36]]); pinta(c, '#7d7088', 0);
      c.strokeStyle = '#2e2836'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(26, 40); c.lineTo(30, 52); c.lineTo(26, 64); c.moveTo(44, 38); c.lineTo(48, 50); c.stroke();
      c.fillStyle = 'rgba(240,170,60,.55)'; circ(c, 40, 24, 1.4); c.fill(); circ(c, 18, 48, 1.1); c.fill();
    }],
    estalagmite: [30, 44, (c) => {
      poli(c, [[3, 40], [11, 6], [15, 0], [19, 8], [27, 40]]); pinta(c, grad(c, 0, 40, '#8a7e94', '#4a4252'), 2);
      poli(c, [[8, 40], [13, 14], [16, 22], [17, 40]]); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
    }],
    cristal: [30, 40, (c) => {
      const g = c.createRadialGradient(15, 26, 2, 15, 26, 16); g.addColorStop(0, 'rgba(160,230,255,.5)'); g.addColorStop(1, 'rgba(160,230,255,0)');
      c.fillStyle = g; circ(c, 15, 26, 16); c.fill();
      for (const [x, top, w] of [[9, 14, 6], [15, 4, 8], [22, 16, 6]]) { poli(c, [[x - w / 2, 36], [x - w / 2, top + 6], [x, top], [x + w / 2, top + 6], [x + w / 2, 36]]); pinta(c, '#9fe0ff', 1.6); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2 + 1.2, top + 6, 1.6, 26); }
    }],

    // ----- chefes -----
    reiGosma: [80, 78, (c) => {
      c.save(); c.translate(3, 10); c.scale(2.05, 2.05); gosma(c, '#a6e870', '#3f8f3a', null); c.restore();
      coroa(c, 40, 22, 1.5, '#d63c3c');
    }],
    rainhaVespa: [84, 78, (c) => {
      c.save(); c.translate(2, 8); c.scale(2, 2); DESENHOS.vespinha[2](c); c.restore();
      tingir(c, 84, 78, '#c06a2a', 0.22);
      coroa(c, 58, 24, 1.1, '#9a5ad8');
      c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 52); c.lineTo(2, 60); c.stroke();
    }],
    colosso: [100, 108, (c) => {
      c.save(); c.translate(2, 2); c.scale(1.5, 1.5); DESENHOS.golem[2](c); c.restore();
      tingir(c, 100, 108, '#f0a030', 0.42);
      for (const [x, y, s] of [[14, 40, 1], [86, 40, -1], [50, 30, 1]]) {
        c.save(); c.translate(x, y); c.scale(s, 1);
        poli(c, [[-5, 4], [-2, -12], [2, -4], [5, -16], [8, 4]]); pinta(c, '#ffd27a', 1.6);
        c.restore();
      }
    }],
    serpe: [116, 96, (c) => {
      // corpo em S feito de gomos de cristal, da cauda (esquerda, embaixo) até a cabeça (direita, em cima)
      const pts = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([10 + t * 78, 86 - t * 46 + Math.sin(t * Math.PI * 2) * 12, 5 + t * 9]); }
      for (const [x, y, r] of pts) { circ(c, x, y, r + 1.4); c.fillStyle = OUT; c.fill(); }
      pts.forEach(([x, y, r], i) => {
        circ(c, x, y, r); c.fillStyle = grad(c, y - r, y + r, '#c8f0ff', i % 2 ? '#5a8ac8' : '#6a7ad8'); c.fill();
        poli(c, [[x - r * 0.4, y - r * 0.6], [x, y - r - 5 - r * 0.3], [x + r * 0.4, y - r * 0.6]]); pinta(c, '#e8f8ff', 1.2);
      });
      // cabeça
      const [hx, hy] = [96, 34];
      poli(c, [[hx - 14, hy + 6], [hx - 10, hy - 10], [hx + 6, hy - 14], [hx + 18, hy - 4], [hx + 18, hy + 6], [hx + 4, hy + 14], [hx - 8, hy + 14]]); pinta(c, grad(c, hy - 14, hy + 14, '#dff6ff', '#6a8ad8'), 2.4);
      poli(c, [[hx - 6, hy - 10], [hx - 12, hy - 28], [hx, hy - 12]]); pinta(c, '#bfe8ff', 1.6);
      poli(c, [[hx + 4, hy - 13], [hx + 6, hy - 30], [hx + 12, hy - 10]]); pinta(c, '#bfe8ff', 1.6);
      c.fillStyle = '#ff4ad2'; ell(c, hx + 6, hy - 2, 3, 2.2); c.fill();
      c.fillStyle = '#fff'; poli(c, [[hx + 10, hy + 8], [hx + 12, hy + 13], [hx + 14, hy + 8]]); c.fill();
    }],
    altar: [44, 52, (c) => {
      poli(c, [[22, 30], [42, 40], [22, 50], [2, 40]]); pinta(c, '#8a8478', 1.6);
      rr(c, 9, 16, 26, 24, 3); pinta(c, '#b8b0a0', 1.8);
      c.fillStyle = '#9a9284'; c.fillRect(22, 18, 11, 20);
      c.fillStyle = '#6a9a4a'; ell(c, 13, 17, 5, 2.2); c.fill(); ell(c, 30, 38, 4, 1.8); c.fill();
      c.fillStyle = 'rgba(255,240,160,.35)'; circ(c, 22, 10, 9); c.fill();
      circ(c, 22, 10, 4.5); pinta(c, '#fff0a0', 1.4);
    }],
    bolsaBento: [22, 24, (c) => {
      c.beginPath(); c.moveTo(5, 9); c.quadraticCurveTo(2, 22, 11, 22); c.quadraticCurveTo(20, 22, 17, 9); c.closePath(); pinta(c, '#8a5a32', 1.6);
      rr(c, 6, 5, 10, 5, 2); pinta(c, '#6a4424', 1.4);
      c.fillStyle = '#e8c04a'; c.font = 'bold 7px serif'; c.fillText('B', 8.5, 18);
    }],
    florCarnivora: [44, 52, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 4.4; c.beginPath(); c.moveTo(22, 50); c.quadraticCurveTo(18, 36, 22, 26); c.stroke();
      c.strokeStyle = '#4a8a3a'; c.lineWidth = 2.6; c.stroke();
      for (const [x, y, a] of [[14, 44, -0.6], [30, 42, 0.6]]) { c.save(); c.translate(x, y); c.rotate(a); ell(c, 0, 0, 7, 3.2); pinta(c, '#5aa83a', 1.4); c.restore(); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.save(); c.translate(22, 18); c.rotate(a); ell(c, 0, -9, 4.5, 6.5); pinta(c, '#d04a6a', 1.3); c.restore(); }
      circ(c, 22, 18, 8); pinta(c, '#7a1a3a', 1.6);
      c.fillStyle = '#ffffff'; for (const [x, y] of [[17, 16], [21, 14.5], [25, 16], [19, 21], [23, 21.5]]) { poli(c, [[x - 1.3, y], [x, y + (y < 18 ? 3 : -3)], [x + 1.3, y]]); c.fill(); }
    }],
    pedraBrilhante: [20, 20, (c) => {
      c.fillStyle = 'rgba(140,220,255,.35)'; circ(c, 10, 10, 9); c.fill();
      poli(c, [[4, 12], [7, 5], [13, 4], [16, 10], [12, 16], [6, 16]]); pinta(c, '#8fd8ff', 1.6);
      c.fillStyle = '#ffffff'; poli(c, [[8, 7], [11, 6], [10, 9]]); c.fill();
    }],
    lascaCoracao: [20, 26, (c) => {
      c.fillStyle = 'rgba(255,90,170,.3)'; circ(c, 10, 13, 10); c.fill();
      poli(c, [[10, 1], [16, 10], [12, 24], [5, 14]]); pinta(c, grad(c, 1, 24, '#ffd0f0', '#c0308a'), 1.6);
      c.fillStyle = 'rgba(255,255,255,.8)'; poli(c, [[10, 4], [12, 10], [9, 12]]); c.fill();
    }],
    cartaTonico: [24, 18, (c) => {
      rr(c, 2, 3, 20, 13, 2); pinta(c, '#f4ecd8', 1.6);
      c.strokeStyle = '#8a7a60'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2.5, 4); c.lineTo(12, 11); c.lineTo(21.5, 4); c.stroke();
      c.fillStyle = '#b53a32'; circ(c, 12, 11, 2.4); c.fill();
    }],
    biscoitoGosma: [22, 20, (c) => { circ(c, 11, 11, 8); pinta(c, '#d8a860', 1.6); c.fillStyle = '#7ad84a'; for (const [x, y] of [[8, 9], [13, 8], [11, 13], [15, 12]]) { circ(c, x, y, 1.6); c.fill(); } }],
    cenouraDourada: [22, 22, (c) => { poli(c, [[4, 18], [15, 6], [18, 9]]); pinta(c, '#ffc83a', 1.6); c.fillStyle = 'rgba(255,255,255,.7)'; poli(c, [[9, 13], [13, 9], [14, 10]]); c.fill(); poli(c, [[15, 6], [14, 1], [17, 5], [20, 2], [18, 7]]); pinta(c, '#5aa83a', 1.2); }],
    regadorMagico: [24, 20, (c) => { rr(c, 5, 7, 11, 10, 2); pinta(c, '#6ab0d8', 1.6); poli(c, [[16, 10], [22, 5], [23, 7], [16, 14]]); pinta(c, '#6ab0d8', 1.4); c.fillStyle = '#c8f0ff'; circ(c, 21, 10, 1.2); c.fill(); circ(c, 22, 13, 1); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.arc(10.5, 7, 4, Math.PI, 0); c.stroke(); }],
    poteNectar: [20, 22, (c) => { rr(c, 4, 7, 12, 13, 3); pinta(c, '#ffb43a', 1.6); rr(c, 3, 4, 14, 4, 1.5); pinta(c, '#b07a3a', 1.4); c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, 6, 10, 2.5, 6, 1); c.fill(); }],
    ossoSuculento: [24, 16, (c) => { rr(c, 6, 6, 12, 4, 2); pinta(c, '#f4ecd8', 1.4); for (const [x, y] of [[5, 5], [5, 11], [19, 5], [19, 11]]) { circ(c, x, y, 3); pinta(c, '#f4ecd8', 1.4); } c.fillStyle = '#c84a3a'; ell(c, 12, 8, 3, 1.4); c.fill(); }],
    florCintilante: [22, 24, (c) => { c.strokeStyle = '#4a8a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(11, 23); c.lineTo(11, 11); c.stroke(); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.save(); c.translate(11, 9); c.rotate(a); ell(c, 0, -4, 2.6, 4); pinta(c, '#d8b0ff', 1.2); c.restore(); } circ(c, 11, 9, 2.6); pinta(c, '#fff0a0', 1.2); c.fillStyle = '#ffffff'; circ(c, 18, 4, 1.2); c.fill(); circ(c, 4, 6, 1); c.fill(); }],
    geleia: [20, 22, (c) => { rr(c, 4, 6, 12, 14, 3); pinta(c, '#9a4ad8', 1.6); rr(c, 3, 3, 14, 4, 1.5); pinta(c, '#f4ecd8', 1.4); c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, 6, 9, 2.5, 7, 1); c.fill(); }],
    aguaFresca: [20, 24, (c) => frasco(c, '#8ad8ff')],
    carneAssada: [24, 20, (c) => { ell(c, 13, 11, 8, 6); pinta(c, '#a0502a', 1.6); c.fillStyle = '#d07a4a'; ell(c, 12, 9, 4.5, 2.6); c.fill(); rr(c, 1, 13, 7, 3, 1.5); pinta(c, '#f4ecd8', 1.2); }],
    torraoAcucar: [20, 18, (c) => { poli(c, [[4, 8], [10, 4], [17, 7], [17, 14], [10, 17], [4, 13]]); pinta(c, '#ffffff', 1.6); c.fillStyle = '#e0e8f0'; poli(c, [[10, 9], [17, 7], [17, 14], [10, 17]]); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(4, 8); c.lineTo(10, 10.5); c.lineTo(17, 7); c.moveTo(10, 10.5); c.lineTo(10, 17); c.stroke(); }],
    cartaColecionador: [24, 18, (c) => {
      rr(c, 2, 3, 20, 13, 2); pinta(c, '#e8dcc8', 1.6);
      c.strokeStyle = '#6a5a80'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2.5, 4); c.lineTo(12, 11); c.lineTo(21.5, 4); c.stroke();
      c.fillStyle = '#3a2a5a'; circ(c, 12, 11, 3); c.fill(); c.fillStyle = '#e8c04a'; c.font = 'bold 5px serif'; c.fillText('C', 10.4, 12.8);
    }],
    bilheteColecionador: [22, 20, (c) => {
      poli(c, [[3, 4], [19, 2], [20, 17], [4, 18]]); pinta(c, '#efe6d2', 1.6);
      c.fillStyle = '#6a5a80'; c.fillRect(6, 7, 10, 1.2); c.fillRect(6, 10, 8, 1.2);
      c.fillStyle = '#3a2a5a'; c.font = 'bold 6px serif'; c.fillText('C.', 12, 16);
    }],
    pedacoMapa: [22, 20, (c) => {
      poli(c, [[2, 5], [12, 2], [20, 6], [18, 18], [9, 16], [3, 17]]); pinta(c, '#e8d5a8', 1.6);
      c.strokeStyle = '#a0603a'; c.lineWidth = 1.2; c.setLineDash([2, 1.5]); c.beginPath(); c.moveTo(5, 13); c.quadraticCurveTo(10, 6, 16, 9); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#c0302a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(14.5, 7.5); c.lineTo(17.5, 10.5); c.moveTo(17.5, 7.5); c.lineTo(14.5, 10.5); c.stroke();
    }],
    diarioMineiro: [36, 34, (c) => {
      poli(c, [[18, 22], [34, 28], [18, 34], [2, 28]]); pinta(c, '#5a5048', 1.4);
      c.save(); c.translate(18, 22); c.rotate(-0.2); rr(c, -10, -9, 20, 14, 2); pinta(c, '#7a4a2a', 1.6);
      c.fillStyle = '#e8dcc0'; c.fillRect(-8, -7, 16, 10); c.fillStyle = '#7a4a2a'; c.fillRect(-0.6, -7, 1.2, 10);
      c.fillStyle = '#9a8a70'; for (let y = -5; y < 2; y += 2.2) { c.fillRect(-7, y, 5.5, 0.8); c.fillRect(1.5, y, 5.5, 0.8); } c.restore();
      c.fillStyle = 'rgba(255,230,140,.35)'; circ(c, 18, 14, 10); c.fill();
    }],
    coracaoEluria: [80, 110, (c) => {
      c.fillStyle = 'rgba(255,70,140,.22)'; circ(c, 40, 52, 38); c.fill();
      poli(c, [[40, 104], [70, 92], [40, 80], [10, 92]]); pinta(c, '#5a4a5a', 1.6);
      poli(c, [[40, 6], [64, 40], [56, 88], [40, 96], [24, 88], [16, 40]]); pinta(c, grad(c, 6, 96, '#ffd0ea', '#b0206a'), 2.4);
      poli(c, [[40, 6], [48, 44], [40, 96], [32, 44]]); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill();
      c.strokeStyle = '#4a1030'; c.lineWidth = 2; c.beginPath(); c.moveTo(42, 14); c.lineTo(36, 34); c.lineTo(44, 50); c.lineTo(37, 66); c.lineTo(42, 84); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.8)'; poli(c, [[30, 22], [35, 18], [32, 34]]); c.fill();
    }],
    mural: [56, 70, (c) => {
      c.fillStyle = OUT; c.fillRect(8, 30, 6, 40); c.fillRect(42, 30, 6, 40);
      c.fillStyle = '#7a4d28'; c.fillRect(9.5, 31, 3, 38); c.fillRect(43.5, 31, 3, 38);
      rr(c, 3, 6, 50, 36, 3); pinta(c, '#9a6a3a', 2);
      rr(c, 7, 10, 42, 28, 2); pinta(c, '#c89a5a', 1.2);
      for (const [x, y, r, cor] of [[10, 13, -0.1, '#f4ecd8'], [24, 12, 0.08, '#fff6c0'], [37, 14, -0.05, '#e8f0ff'], [16, 24, 0.06, '#f4ecd8'], [31, 25, -0.08, '#ffe0d0']]) {
        c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = OUT; c.fillRect(-0.8, -0.8, 11.6, 11.6); c.fillStyle = cor; c.fillRect(0, 0, 10, 10);
        c.fillStyle = '#8a7a60'; c.fillRect(2, 3, 6, 1); c.fillRect(2, 5.5, 5, 1); c.fillStyle = '#c2453b'; circ(c, 5, 0.5, 1.3); c.fill(); c.restore();
      }
      poli(c, [[0, 8], [28, -2], [56, 8]]); pinta(c, '#b53a32', 1.8);
    }],
    tabuaAntiga: [44, 48, (c) => {
      poli(c, [[22, 36], [40, 42], [22, 48], [4, 42]]); pinta(c, '#6a7a5a', 1.4);
      c.beginPath(); c.moveTo(8, 42); c.lineTo(8, 14); c.quadraticCurveTo(22, 2, 36, 14); c.lineTo(36, 42); c.closePath(); pinta(c, '#9a9a8c', 2);
      c.fillStyle = '#7a7a6c'; for (let y = 17; y < 38; y += 4.5) c.fillRect(12, y, 20 - (y % 3) * 2, 1.6);
      c.fillStyle = '#5aa83a'; ell(c, 12, 14, 5, 2.4); c.fill(); ell(c, 32, 40, 5, 2); c.fill();
      c.fillStyle = 'rgba(255,90,170,.45)'; circ(c, 22, 11, 3); c.fill();
    }],
    mirante: [48, 64, (c) => {
      poli(c, [[24, 50], [44, 58], [24, 64], [4, 58]]); pinta(c, '#8a8478', 1.4);
      c.strokeStyle = OUT; c.lineWidth = 4.2;
      for (const x of [10, 38]) { c.beginPath(); c.moveTo(x, 58); c.lineTo(x + (x < 24 ? 4 : -4), 20); c.stroke(); }
      c.strokeStyle = '#8a5a32'; c.lineWidth = 2.6;
      for (const x of [10, 38]) { c.beginPath(); c.moveTo(x, 58); c.lineTo(x + (x < 24 ? 4 : -4), 20); c.stroke(); }
      c.lineWidth = 1.8; for (const y of [30, 42, 52]) { c.beginPath(); c.moveTo(12, y); c.lineTo(36, y); c.stroke(); }
      rr(c, 8, 16, 32, 6, 1.5); pinta(c, '#a0703a', 1.6);
      poli(c, [[6, 16], [24, 2], [42, 16]]); pinta(c, '#b53a32', 1.8);
      poli(c, [[24, 2], [24, -6], [32, -3]]); pinta(c, '#ffd23f', 1.2);
    }],
    pocaoBranca: [20, 24, (c) => frasco(c, '#f4f4f0')],
    elixirAmbar: [20, 24, (c) => { frasco(c, '#f0a030'); c.fillStyle = '#fff6c0'; circ(c, 9, 15, 1.6); c.fill(); }],
    armadilha: [32, 20, (c) => {
      poli(c, [[16, 2], [30, 10], [16, 18], [2, 10]]); pinta(c, '#6a6058', 1.6);
      c.fillStyle = '#c8ccd2'; for (const [x, y] of [[10, 10], [16, 7], [22, 10], [16, 13]]) { poli(c, [[x - 2, y + 1.5], [x, y - 4], [x + 2, y + 1.5]]); c.fill(); }
      c.fillStyle = '#d0402a'; circ(c, 16, 10, 1.8); c.fill();
    }],
    laco: [32, 20, (c) => {
      c.strokeStyle = OUT; c.lineWidth = 3.2; ell(c, 16, 10, 12, 6); c.stroke();
      c.strokeStyle = '#c8a46a'; c.lineWidth = 1.8; ell(c, 16, 10, 12, 6); c.stroke();
      c.strokeStyle = '#a07a46'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(27, 12); c.quadraticCurveTo(31, 16, 30, 19); c.stroke();
    }],
    nota: [14, 18, (c) => {
      c.fillStyle = '#ffffff'; ell(c, 4.5, 14, 3.6, 2.6); c.fill(); c.fillRect(7, 2, 1.8, 12);
      c.beginPath(); c.moveTo(8.8, 2); c.quadraticCurveTo(13, 4, 12, 9); c.quadraticCurveTo(11, 6, 8.8, 6); c.closePath(); c.fill();
    }],
    aveFalcao: [32, 26, (c) => ave(c, '#8a6a3a', '#f0e2c4', '#e8b23a')],
    aveCoruja: [32, 26, (c) => { ave(c, '#9a7a5a', '#e8dcc0', '#e8b23a'); c.fillStyle = '#ffd84a'; circ(c, 23, 10, 2.4); c.fill(); circ(c, 27.5, 10, 2.4); c.fill(); c.fillStyle = OUT; circ(c, 23.4, 10, 1.1); c.fill(); circ(c, 27.9, 10, 1.1); c.fill(); poli(c, [[21, 5], [22, 1], [24, 5]]); pinta(c, '#9a7a5a', 1); }],
    aveCorvo: [32, 26, (c) => ave(c, '#333344', '#4a4a5a', '#e8b23a')],
    asaMorcego: [24, 20, (c) => { c.beginPath(); c.moveTo(2, 14); c.quadraticCurveTo(10, 0, 22, 4); c.lineTo(18, 10); c.lineTo(14, 8); c.lineTo(11, 14); c.lineTo(7, 11); c.closePath(); pinta(c, '#5a4a6a', 1.6); }],
    candeia: [22, 24, (c) => { rr(c, 5, 8, 12, 13, 3); pinta(c, '#6a7a8a', 1.6); c.fillStyle = 'rgba(255,240,170,.5)'; rr(c, 7.5, 10.5, 7, 8, 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.arc(11, 7, 4, Math.PI, 0); c.stroke(); }],
    fragCristal: [22, 24, (c) => { poli(c, [[11, 2], [18, 9], [15, 22], [7, 22], [4, 9]]); pinta(c, '#9fe0ff', 1.6); c.fillStyle = 'rgba(255,255,255,.6)'; poli(c, [[9, 7], [11, 4], [12, 18], [9, 18]]); c.fill(); }],

    // ----- itens -----
    pocao: [20, 24, (c) => frasco(c, '#d63c3c')],
    pocaoLaranja: [20, 24, (c) => frasco(c, '#ee8a2a')],
    pocaoAzul: [20, 24, (c) => frasco(c, '#3b7fd8')],
    penaRetorno: [22, 24, (c) => {
      c.beginPath(); c.moveTo(4, 22); c.quadraticCurveTo(3, 7, 18, 2); c.quadraticCurveTo(17, 15, 4, 22); c.closePath();
      pinta(c, '#f4f0e6', 1.5);
      c.strokeStyle = '#7fb8e8'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, 22); c.lineTo(16, 5); c.stroke();
      c.fillStyle = '#ffd23f'; circ(c, 17, 16, 2); c.fill(); circ(c, 7, 6, 1.3); c.fill();
    }],
    gosma: [20, 16, (c) => {
      c.beginPath(); c.moveTo(3, 13); c.quadraticCurveTo(2, 4, 10, 3.5); c.quadraticCurveTo(18, 4, 17, 13); c.quadraticCurveTo(10, 15.5, 3, 13); c.closePath();
      pinta(c, '#8fd662', 1.6); c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 7, 7, 2, 1.2); c.fill();
    }],
    esporo: [18, 18, (c) => {
      circ(c, 9, 9.5, 7); pinta(c, '#d9b77a', 1.6);
      c.fillStyle = '#a9824a'; [[6, 8], [11, 6.5], [11.5, 12], [6.5, 12.5]].forEach(([x, y]) => { circ(c, x, y, 1.2); c.fill(); });
    }],
    pelo: [22, 16, (c) => {
      c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(4, 3, 9, 5); c.quadraticCurveTo(12, 1, 15, 5); c.quadraticCurveTo(21, 4, 20, 12); c.quadraticCurveTo(11, 15.5, 2, 12); c.closePath();
      pinta(c, '#9a9da7', 1.6);
    }],
    chifre: [20, 20, (c) => { c.beginPath(); c.moveTo(4, 17); c.quadraticCurveTo(4, 6, 16, 2); c.quadraticCurveTo(10, 9, 10, 17); c.closePath(); pinta(c, '#f4ecd8', 1.6); }],
    cenoura: [20, 22, (c) => {
      c.fillStyle = '#4f9b44'; poli(c, [[10, 6], [6, 0], [10, 3], [13, -1], [12, 5]]); pinta(c, '#4f9b44', 1.2);
      poli(c, [[5, 6], [15, 6], [10, 21]]); pinta(c, '#f08a2a', 1.6);
    }],
    casca: [22, 18, (c) => { ell(c, 11, 9, 9, 7); pinta(c, '#3fa58c', 1.6); c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(11, 2); c.lineTo(11, 16); c.stroke(); }],
    ferrao: [20, 20, (c) => { poli(c, [[3, 17], [17, 3], [8, 17]]); pinta(c, '#2a1d15', 1); poli(c, [[6, 16], [14, 7], [9, 16]]); c.fillStyle = '#f2c230'; c.fill(); }],
    mel: [20, 22, (c) => { rr(c, 3, 6, 14, 14, 4); pinta(c, '#f2b030', 1.6); rr(c, 4, 2, 12, 5, 2); pinta(c, '#c98a3a', 1.4); c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, 7, 11, 1.4, 3); c.fill(); }],
    galho: [22, 18, (c) => { c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(2, 15); c.lineTo(20, 4); c.moveTo(12, 9); c.lineTo(14, 2); c.stroke(); c.strokeStyle = '#9a6a3a'; c.lineWidth = 2; c.stroke(); }],
    poFada: [20, 22, (c) => { frasco(c, '#ff9ad2'); c.fillStyle = '#fff6a0'; circ(c, 16, 6, 1.4); c.fill(); circ(c, 3, 9, 1); c.fill(); }],
    teia: [22, 22, (c) => { c.strokeStyle = '#f4f4f4'; c.lineWidth = 1.2; for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(11, 11); c.lineTo(11 + Math.cos(a) * 10, 11 + Math.sin(a) * 10); c.stroke(); } for (const r of [3.5, 7]) { circ(c, 11, 11, r); c.stroke(); } }],
    musgo: [20, 16, (c) => { for (const [x, y, r] of [[6, 10, 5], [12, 8, 6], [15, 11, 4]]) { circ(c, x, y, r); pinta(c, '#5d8e3a', 1.4); } }],
    galhada: [24, 22, (c) => { c.strokeStyle = OUT; c.lineWidth = 3.4; const g = [[4, 20, 12, 4], [8, 12, 2, 6], [10, 8, 18, 2], [12, 4, 20, 8]]; g.forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }); c.strokeStyle = '#efe3c4'; c.lineWidth = 1.6; g.forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }); }],
    placa: [22, 18, (c) => { poli(c, [[2, 8], [10, 2], [20, 6], [18, 16], [6, 16]]); pinta(c, '#a39a88', 1.6); c.fillStyle = 'rgba(255,255,255,.3)'; poli(c, [[5, 8], [10, 4], [17, 7], [10, 9]]); c.fill(); }],
    ambar: [18, 20, (c) => { poli(c, [[9, 1], [16, 7], [13, 18], [5, 18], [2, 7]]); pinta(c, '#f0a030', 1.6); c.fillStyle = 'rgba(255,255,255,.55)'; poli(c, [[9, 3], [13, 7], [9, 9]]); c.fill(); }],
    luzVagalume: [20, 20, (c) => { c.fillStyle = 'rgba(200,255,120,.35)'; circ(c, 10, 10, 9); c.fill(); circ(c, 10, 10, 5); pinta(c, '#d8ff70', 1.4); c.fillStyle = '#ffffe0'; circ(c, 9, 9, 2); c.fill(); }],
    penaCoruja: [22, 22, (c) => { c.beginPath(); c.moveTo(3, 20); c.quadraticCurveTo(3, 5, 18, 2); c.quadraticCurveTo(18, 14, 3, 20); c.closePath(); pinta(c, '#6a5a8a', 1.4); c.strokeStyle = '#c8b8e8'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(3, 20); c.lineTo(15, 5); c.stroke(); c.fillStyle = '#3e3456'; for (const [x, y] of [[9, 12], [12, 9]]) { c.fillRect(x, y, 2, 1.2); } }],
    peloPrateado: [22, 16, (c) => { c.beginPath(); c.moveTo(2, 12); c.quadraticCurveTo(6, 1, 12, 5); c.quadraticCurveTo(17, 0, 20, 10); c.quadraticCurveTo(12, 15, 2, 12); c.closePath(); pinta(c, '#c4cee8', 1.4); c.strokeStyle = '#ffffff'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(6, 9); c.lineTo(10, 6); c.moveTo(12, 9); c.lineTo(16, 6); c.stroke(); }],
    palhaEncantada: [22, 20, (c) => { c.save(); c.translate(11, 18); for (let k = -3; k <= 3; k++) { c.save(); c.rotate(k * 0.12); rr(c, -0.8, -16, 1.8, 16, 0.8); pinta(c, '#e8c860', 0.9); c.restore(); } c.restore(); rr(c, 6, 11, 10, 3, 1); pinta(c, '#7a5a9a', 1.2); c.fillStyle = '#c8a8ff'; circ(c, 17, 4, 1.2); c.fill(); circ(c, 4, 7, 1); c.fill(); }],
    poEstrela: [22, 22, (c) => { const st = (x, y, r, cor) => { const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr2, y + Math.sin(a) * rr2]); } poli(c, pts); pinta(c, cor, 1.3); }; c.fillStyle = 'rgba(255,240,160,.35)'; circ(c, 11, 11, 10); c.fill(); st(11, 11.5, 8, '#ffe48a'); c.fillStyle = '#fff'; circ(c, 9.5, 9.5, 1.4); c.fill(); }],
    pena: [22, 22, (c) => { c.beginPath(); c.moveTo(3, 20); c.quadraticCurveTo(4, 6, 19, 2); c.quadraticCurveTo(16, 14, 3, 20); c.closePath(); pinta(c, '#333344', 1.4); c.strokeStyle = '#8a8ab0'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(3, 20); c.lineTo(16, 5); c.stroke(); }],
    nucleo: [20, 20, (c) => { circ(c, 10, 10, 8); pinta(c, '#8a8274', 1.6); circ(c, 10, 10, 4.5); c.fillStyle = '#6fd2ff'; c.fill(); c.fillStyle = '#fff'; circ(c, 8.5, 8.5, 1.4); c.fill(); }],
    moeda: [18, 18, (c) => { circ(c, 9, 9, 7.5); pinta(c, '#e8c04a', 1.6); circ(c, 9, 9, 4.5); c.strokeStyle = '#a07a1e'; c.lineWidth = 1.2; c.stroke(); }],
  };
  // ---------- v0.17: renascimento, classes transcendentes e Ruínas Celestes ----------
  Object.assign(PESSOAS, {
    heroiLorde: { roupa: '#7a1420', sombraRoupa: '#5e0f19', manga: '#e8c04a', calca: '#2a1d15', chapeu: 'elmo', arma: 'montante', capa: '#e8c04a', detalhe: '#ffd84a', cinto: '#2a1d15', emblema: '#ffd84a' },
    heroiBaluarte: { roupa: '#f4ecd0', sombraRoupa: '#d8cca8', manga: '#e8c04a', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#ffd84a', capa: '#e8c04a', detalhe: '#3a5a90', cinto: '#3a5a90' },
    heroiArquimago: { roupa: '#2a3a8a', sombraRoupa: '#1f2c6e', manga: '#2a3a8a', saia: true, chapeu: 'aureola', asas: true, arma: 'cajado', cinto: '#ffd84a', detalhe: '#ffd84a', emblema: '#a0d8ff' },
    heroiErudito: { roupa: '#4a2a7a', sombraRoupa: '#3a2062', manga: '#4a2a7a', saia: true, chapeu: 'mago', corChapeu: '#2c1a4a', arma: 'livro', cinto: '#ffd84a', emblema: '#ffd84a', capa: '#2c1a4a', detalhe: '#ffd84a' },
    heroiFalcoeiro: { roupa: '#3a5a2a', sombraRoupa: '#2e4a22', calca: '#2a1d15', chapeu: 'pena', corChapeu: '#e8c04a', corPena: '#ffffff', arma: 'arco', capa: '#7a4d28', cinto: '#e8c04a', detalhe: '#e8c04a' },
    heroiMenestrel: { roupa: '#f4e8c8', sombraRoupa: '#dccfae', manga: '#a0306a', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#a0306a', corPena: '#ffd84a', arma: 'arco', detalhe: '#ffd84a', capa: '#a0306a', cinto: '#a0306a' },
    heroiSumo: { roupa: '#fbf6ea', sombraRoupa: '#e0d8c4', manga: '#fbf6ea', saia: true, detalhe: '#ffd84a', emblema: '#ffd84a', arma: 'maca', capa: '#c9a13a', cinto: '#ffd84a', chapeu: 'mago', corChapeu: '#ffd84a' },
    heroiAsceta: { roupa: '#c83a2a', sombraRoupa: '#a42e22', manga: false, calca: '#f0c040', chapeu: 'bandana', corChapeu: '#ffd84a', arma: 'manoplas', cinto: '#3a1a10', lenco: true, detalhe: '#ffd84a' },
    heroiFantasma: { roupa: '#1a1830', sombraRoupa: '#12101f', manga: '#1a1830', calca: '#12101f', chapeu: 'capuz', corChapeu: '#3a3060', arma: 'katar', lenco: true, detalhe: '#9a8aff', capa: '#3a3060', cinto: '#9a8aff' },
    heroiVigarista: { roupa: '#2a6a5a', sombraRoupa: '#20564a', manga: '#f4e8c8', calca: '#2a1d15', chapeu: 'pena', corChapeu: '#1e1c26', corPena: '#ffd84a', arma: 'arco', lenco: true, detalhe: '#ffd84a', cinto: '#ffd84a', capa: '#7a2f3a' },
    heroiMestreForjador: { roupa: '#4a2e1a', sombraRoupa: '#3a2414', manga: '#e8dcc0', calca: '#2a1d15', chapeu: 'bandana', corChapeu: '#c83a2a', arma: 'martelo', detalhe: '#ffd84a', cinto: '#2a1d15', emblema: '#ff7a2a', capa: '#8a3a1a' },
    heroiGraoAlquimista: { roupa: '#3a2a5a', sombraRoupa: '#2c2048', manga: '#3a2a5a', calca: '#2a3a4a', chapeu: 'gorro', corChapeu: '#c08ae0', arma: 'espada', detalhe: '#c08ae0', cinto: '#ffd84a', capa: '#f4f0e6', emblema: '#a0e040' },
    npcRavi: { roupa: '#6a7a4a', sombraRoupa: '#566438', manga: '#e8dcc0', calca: '#5a4030', chapeu: 'pena', corChapeu: '#8a6a3a', corPena: '#8fd3ff', cabelo: '#3a2418', barba: '#3a2418', cinto: '#7a4d28', lenco: true, detalhe: '#c2453b', capa: '#8a6a3a' },
    npcSelene: { roupa: '#e8f0ff', sombraRoupa: '#c8d4ec', manga: '#e8f0ff', saia: true, cabelo: '#f4f4f4', cabeloLongo: true, chapeu: 'tiara', detalhe: '#ffd84a', emblema: '#6fd2ff', capa: '#7a9ad0', cinto: '#ffd84a', arma: 'cajado' },
    cavaleiroCaido: { roupa: '#3a3a4a', sombraRoupa: '#2a2a36', manga: '#5a5a6a', calca: '#2a2a36', chapeu: 'elmo', arma: 'montante', capa: '#4a1a24', detalhe: '#8a2a3a', cinto: '#1e1c26', pele: '#9aa0b8' },
  });
  // Golem de pedra com outras cores (Sentinela, Golem Rúnico, Titã)
  function golemCor(c, k) {
    rr(c, 16, 50, 12, 18, 4); pinta(c, k.s); rr(c, 36, 50, 12, 18, 4); pinta(c, k.s);
    rr(c, 2, 26, 14, 26, 6); pinta(c, k.b); rr(c, 48, 26, 14, 26, 6); pinta(c, k.s);
    poli(c, [[12, 20], [52, 20], [56, 52], [8, 52]]); pinta(c, grad(c, 20, 52, k.a, k.s), 2.4);
    if (k.veio) { c.strokeStyle = k.veio; c.lineWidth = 1.4; c.beginPath(); c.moveTo(16, 26); c.lineTo(24, 34); c.lineTo(22, 44); c.moveTo(44, 24); c.lineTo(40, 32); c.lineTo(48, 42); c.stroke(); }
    if (k.runas) { c.fillStyle = k.runas; for (const [x, y] of [[18, 28], [44, 30], [24, 44], [42, 46], [8, 36], [54, 36]]) { c.fillRect(x - 1.6, y - 3, 3.2, 6); c.fillRect(x - 3, y - 0.8, 6, 1.6); } }
    rr(c, 20, 4, 24, 18, 6); pinta(c, k.b, 2.2);
    if (k.elmo) { poli(c, [[18, 10], [32, 0], [46, 10], [44, 6], [32, -2], [20, 6]]); pinta(c, k.elmo, 1.4); }
    c.fillStyle = k.olho; rr(c, 24, 11, 6, 4, 1.5); c.fill(); rr(c, 34, 11, 6, 4, 1.5); c.fill();
    circ(c, 32, 36, 5); c.fillStyle = k.nucleo; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
  }
  Object.assign(DESENHOS, {
    sentinela: [64, 72, (c) => {
      c.translate(0, 2);
      c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 66); c.lineTo(60, 4); c.stroke(); c.strokeStyle = '#c9a13a'; c.lineWidth = 2.2; c.stroke();
      poli(c, [[60, -2], [64, 8], [56, 8]]); pinta(c, '#f4f0e6', 1.4);
      golemCor(c, { a: '#f4f0e6', b: '#dcd6c8', s: '#b8b0a0', olho: '#ffd84a', nucleo: 'rgba(255,216,90,.9)', veio: '#e8c04a', elmo: '#e8c04a' });
    }],
    golemRunico: [64, 70, (c) => golemCor(c, { a: '#8a8aa8', b: '#74748e', s: '#5a5a72', olho: '#d8a0ff', nucleo: 'rgba(200,140,255,.9)', runas: '#d8a0ff' })],
    tita: [110, 118, (c) => {
      c.save(); c.translate(7, 8); c.scale(1.5, 1.5);
      golemCor(c, { a: '#fbf6ea', b: '#e8dfc8', s: '#c8bc9e', olho: '#6fd2ff', nucleo: 'rgba(120,220,255,.95)', veio: '#ffd84a', runas: '#7ad8ff', elmo: '#ffd84a' });
      c.restore();
      coroa(c, 55, 12, 1.3, '#6fd2ff');
      c.fillStyle = 'rgba(160,230,255,.35)'; circ(c, 55, 62, 16); c.fill();
    }],
    harpia: [56, 50, (c) => {
      for (const s of [-1, 1]) { c.save(); c.translate(28, 0); c.scale(s, 1); c.beginPath(); c.moveTo(6, 22); c.quadraticCurveTo(22, 4, 27, 10); c.quadraticCurveTo(24, 16, 26, 20); c.quadraticCurveTo(20, 20, 22, 28); c.quadraticCurveTo(14, 26, 8, 32); c.closePath(); pinta(c, '#6ab0e8', 1.8); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(10, 24); c.lineTo(22, 12); c.moveTo(11, 28); c.lineTo(21, 22); c.stroke(); c.restore(); }
      ell(c, 28, 32, 9, 11); pinta(c, grad(c, 22, 44, '#d8ecff', '#7ab8e8'), 2);
      c.strokeStyle = OUT; c.lineWidth = 2.2; c.beginPath(); c.moveTo(24, 42); c.lineTo(22, 48); c.moveTo(32, 42); c.lineTo(34, 48); c.stroke();
      c.strokeStyle = '#e8a83a'; c.lineWidth = 1.2; c.stroke();
      circ(c, 28, 16, 7); pinta(c, '#f0c6a0', 1.8);
      c.beginPath(); c.moveTo(20, 16); c.quadraticCurveTo(20, 6, 28, 7); c.quadraticCurveTo(37, 6, 36, 18); c.quadraticCurveTo(38, 26, 34, 28); c.lineTo(34, 16); c.quadraticCurveTo(28, 11, 22, 16); c.lineTo(22, 28); c.quadraticCurveTo(18, 24, 20, 16); c.closePath(); pinta(c, '#3a5a9a', 1.4);
      olhos(c, 25.5, 30.5, 17, 1.3, 1.8);
      c.fillStyle = '#ffd84a'; circ(c, 28, 8, 1.6); c.fill();
    }],
    espectro: [48, 60, (c) => {
      c.save(); c.globalAlpha = 0.9;
      c.beginPath(); c.moveTo(10, 58); c.quadraticCurveTo(6, 30, 12, 18); c.quadraticCurveTo(24, 0, 36, 18); c.quadraticCurveTo(42, 30, 38, 58);
      c.quadraticCurveTo(34, 50, 31, 57); c.quadraticCurveTo(27, 50, 24, 57); c.quadraticCurveTo(20, 50, 17, 57); c.quadraticCurveTo(13, 50, 10, 58); c.closePath();
      pinta(c, grad(c, 6, 58, '#eceaff', 'rgba(150,140,220,.55)'), 2);
      c.restore();
      for (const s of [-1, 1]) { c.save(); c.translate(24, 0); c.scale(s, 1); c.beginPath(); c.moveTo(10, 26); c.quadraticCurveTo(20, 30, 20, 40); c.quadraticCurveTo(16, 36, 12, 38); c.closePath(); pinta(c, '#c8c0f0', 1.6); c.restore(); }
      c.fillStyle = '#2a2040'; ell(c, 24, 20, 8, 7); c.fill();
      c.fillStyle = '#9af0ff'; circ(c, 21, 20, 1.8); c.fill(); circ(c, 27, 20, 1.8); c.fill();
      c.fillStyle = 'rgba(154,240,255,.35)'; circ(c, 21, 20, 4); c.fill(); circ(c, 27, 20, 4); c.fill();
      c.strokeStyle = '#8a8aa8'; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < 5; k++) { c.moveTo(14 + k * 2.4, 42 + k * 2.2); c.arc(14 + k * 2.4, 42 + k * 2.2, 1.4, 0, TAU); } c.stroke();
    }],
    quimera: [68, 54, (c) => {
      c.translate(0, 4);
      for (const s of [0, 1]) { c.beginPath(); c.moveTo(28 + s * 6, 20); c.quadraticCurveTo(20 + s * 10, -2, 6 + s * 14, 2); c.quadraticCurveTo(14 + s * 10, 10, 10 + s * 12, 14); c.quadraticCurveTo(20 + s * 8, 14, 28 + s * 6, 24); c.closePath(); pinta(c, s ? '#c87a3a' : '#a85a2a', 1.8); }
      c.strokeStyle = OUT; c.lineWidth = 4.6; c.beginPath(); c.moveTo(12, 30); c.quadraticCurveTo(0, 26, 4, 12); c.stroke(); c.strokeStyle = '#5a8a3a'; c.lineWidth = 2.6; c.stroke();
      circ(c, 4, 11, 3.6); pinta(c, '#6a9a4a', 1.4); c.fillStyle = '#ffd84a'; circ(c, 3, 10, 0.9); c.fill();
      [[16, 32], [24, 33], [40, 33], [48, 32]].forEach(([x, y], i) => { rr(c, x, y, 6, 12, 2.5); pinta(c, i % 3 ? '#e0a050' : '#c8863a'); });
      ell(c, 32, 26, 20, 11); pinta(c, grad(c, 16, 36, '#f0b860', '#c8863a'), 2.2);
      circ(c, 52, 18, 12); pinta(c, '#a85a2a', 2); // juba
      for (let k = 0; k < 9; k++) { const a = k * 0.7; poli(c, [[52 + Math.cos(a) * 9, 18 + Math.sin(a) * 9], [52 + Math.cos(a + 0.35) * 15, 18 + Math.sin(a + 0.35) * 15], [52 + Math.cos(a + 0.7) * 9, 18 + Math.sin(a + 0.7) * 9]]); c.fillStyle = '#8a4a20'; c.fill(); }
      circ(c, 54, 19, 8); pinta(c, '#f0b860', 1.8);
      c.fillStyle = OUT; circ(c, 52, 17, 1.4); c.fill(); circ(c, 57.5, 17, 1.4); c.fill();
      c.fillStyle = '#7a3a1a'; ell(c, 56, 21.5, 2.2, 1.4); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(53, 24); c.quadraticCurveTo(56, 26, 59, 24); c.stroke();
    }],
    cavaleiroCaido: [40, 60, (c) => {
      pessoa(c, PESSOAS.cavaleiroCaido);
      c.fillStyle = '#ff4a4a'; circ(c, 17, 22, 1.3); c.fill(); circ(c, 23, 22, 1.3); c.fill();
    }],
    // v0.18.1: Capítulo 7
    altarQuebrado: [56, 50, (c) => {
      poli(c, [[28, 34], [54, 42], [28, 50], [2, 42]]); pinta(c, '#cfc8b8', 1.6);
      poli(c, [[10, 40], [10, 22], [26, 16], [24, 30], [27, 44]]); pinta(c, grad(c, 16, 44, '#f4f0e6', '#c8c0ae'), 2);
      poli(c, [[30, 44], [32, 28], [30, 18], [46, 22], [46, 40]]); pinta(c, grad(c, 18, 44, '#ece6d8', '#bfb7a4'), 2);
      c.strokeStyle = '#6fd2ff'; c.lineWidth = 1.6; c.beginPath(); c.arc(18, 30, 4, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(38, 31, 4, Math.PI, 0); c.stroke();
      c.fillStyle = '#6da64c'; ell(c, 12, 42, 5, 2.4); c.fill(); ell(c, 44, 41, 4, 2); c.fill();
      c.fillStyle = 'rgba(111,210,255,.35)'; circ(c, 28, 24, 7); c.fill();
    }],
    estatuaSemRosto: [44, 92, (c) => {
      rr(c, 6, 76, 32, 14, 2); pinta(c, '#d0c9b8', 1.8);
      c.fillStyle = '#9a9384'; c.fillRect(10, 81, 24, 1.4); c.fillRect(12, 84.5, 20, 1.4);
      rr(c, 14, 36, 16, 40, 4); pinta(c, grad(c, 36, 76, '#ece6d8', '#bdb5a2'), 2);
      circ(c, 22, 26, 8); pinta(c, '#e4dece', 2);
      c.strokeStyle = 'rgba(120,110,95,.7)'; c.lineWidth = 1.2; for (const y of [22, 25, 28, 31]) { c.beginPath(); c.moveTo(17, y); c.lineTo(27, y + 1); c.stroke(); }
      c.strokeStyle = OUT; c.lineWidth = 3.4; c.beginPath(); c.moveTo(34, 78); c.lineTo(36, 8); c.stroke(); c.strokeStyle = '#d8d2c2'; c.lineWidth = 2; c.stroke();
      poli(c, [[36, 2], [39, 10], [33, 10]]); pinta(c, '#d8d2c2', 1.4);
      c.beginPath(); c.ellipse(11, 52, 7, 11, 0, 0, Math.PI * 2); pinta(c, '#d4cdbc', 2);
      c.strokeStyle = '#8fb8d0'; c.lineWidth = 1.4; c.beginPath(); c.arc(11, 54, 3, Math.PI, 0); c.stroke();
      c.fillStyle = '#6da64c'; ell(c, 30, 76, 5, 2.4); c.fill(); ell(c, 16, 44, 3, 4); c.fill();
    }],
    muralPedra: [64, 62, (c) => {
      poli(c, [[32, 48], [62, 54], [32, 62], [2, 54]]); pinta(c, '#cfc8b8', 1.6);
      rr(c, 4, 6, 56, 46, 3); pinta(c, grad(c, 6, 52, '#ece6d8', '#bfb7a4'), 2);
      rr(c, 9, 11, 46, 36, 2); pinta(c, '#d8d0bc', 1.2);
      c.strokeStyle = '#6fa8c8'; c.lineWidth = 1.6; c.beginPath(); c.arc(22, 36, 6, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(22, 30); c.lineTo(22, 24); c.stroke();
      c.fillStyle = '#9a9384'; ell(c, 42, 37, 8, 5); c.fill(); circ(c, 48, 31, 3.5); c.fill();
      c.fillStyle = '#5a3a8a'; poli(c, [[30, 42], [33, 20], [38, 42]]); c.fill(); circ(c, 33.5, 19, 2.6); c.fill();
      c.fillStyle = '#e8384a'; circ(c, 37, 25, 2); c.fill();
      c.fillStyle = '#5a3a8a'; c.font = 'bold 8px serif'; c.fillText('C.', 44, 46);
      c.fillStyle = '#6da64c'; ell(c, 8, 50, 5, 2.4); c.fill();
    }],
    barraca: [76, 64, (c) => {
      poli(c, [[38, 44], [74, 54], [38, 64], [2, 54]]); c.fillStyle = 'rgba(0,0,0,.15)'; c.fill();
      poli(c, [[6, 54], [38, 6], [38, 60]]); pinta(c, '#c8a060', 2);
      poli(c, [[38, 6], [70, 52], [38, 60]]); pinta(c, '#a88048', 2);
      poli(c, [[30, 56], [38, 30], [44, 58]]); pinta(c, '#4a3020', 1.6);
      c.strokeStyle = '#7a5232'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(38, 6); c.lineTo(38, 2); c.stroke();
      c.fillStyle = '#c2453b'; poli(c, [[38, 2], [46, 4], [38, 7]]); c.fill();
      c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 1; for (const t of [0.35, 0.65]) { c.beginPath(); c.moveTo(6 + 32 * t, 54 - 48 * t); c.lineTo(38, 60 - 30 * t); c.stroke(); }
    }],
    fogueira: [36, 40, (c) => {
      c.fillStyle = 'rgba(255,170,60,.3)'; circ(c, 18, 26, 16); c.fill();
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; circ(c, 18 + Math.cos(a) * 10, 32 + Math.sin(a) * 4.5, 2.8); pinta(c, '#8a8478', 1.2); }
      c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(10, 34); c.lineTo(26, 29); c.moveTo(10, 29); c.lineTo(26, 34); c.stroke();
      c.strokeStyle = '#7a4d28'; c.lineWidth = 2.6; c.stroke();
      c.beginPath(); c.moveTo(18, 6); c.quadraticCurveTo(28, 20, 24, 30); c.lineTo(12, 30); c.quadraticCurveTo(8, 20, 18, 6); pinta(c, '#ff8a2a', 1.4);
      c.beginPath(); c.moveTo(18, 14); c.quadraticCurveTo(23, 22, 21, 29); c.lineTo(15, 29); c.quadraticCurveTo(13, 22, 18, 14); c.fillStyle = '#ffe060'; c.fill();
    }],
    caixote: [34, 36, (c) => {
      poli(c, [[17, 8], [32, 14], [17, 20], [2, 14]]); pinta(c, '#b58450', 1.6);
      poli(c, [[2, 14], [17, 20], [17, 34], [2, 28]]); pinta(c, '#9a6a3a', 1.6);
      poli(c, [[17, 20], [32, 14], [32, 28], [17, 34]]); pinta(c, '#82572e', 1.6);
      c.strokeStyle = '#5a3a1e'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, 14); c.lineTo(17, 34); c.moveTo(32, 14); c.lineTo(17, 34); c.stroke();
    }],
    brasaoCavaleiro: [22, 24, (c) => {
      c.beginPath(); c.moveTo(3, 3); c.lineTo(19, 3); c.lineTo(19, 12); c.quadraticCurveTo(19, 19, 11, 22); c.quadraticCurveTo(3, 19, 3, 12); c.closePath(); pinta(c, '#b8bec8', 1.6);
      c.strokeStyle = '#6fa8c8'; c.lineWidth = 1.4; c.beginPath(); c.arc(11, 13, 3.5, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(11, 9.5); c.lineTo(11, 6); c.stroke();
      c.fillStyle = 'rgba(232,56,74,.55)'; circ(c, 15, 16, 2.4); c.fill();
    }],
    segundoBilhete: [22, 20, (c) => {
      poli(c, [[2, 3], [19, 4], [20, 18], [3, 17]]); pinta(c, '#e8e0f4', 1.6);
      c.fillStyle = '#6a5a80'; c.fillRect(5, 7, 11, 1.2); c.fillRect(5, 10, 9, 1.2);
      c.fillStyle = '#e8384a'; circ(c, 6, 14.5, 1.6); c.fill();
      c.fillStyle = '#3a2a5a'; c.font = 'bold 6px serif'; c.fillText('C.', 12, 16);
    }],
    coluna: [36, 88, (c) => {
      rr(c, 4, 76, 28, 10, 2); pinta(c, '#d8d2c2', 1.8);
      rr(c, 9, 14, 18, 64, 2); pinta(c, grad(c, 14, 78, '#f4f0e6', '#cfc8b8'), 2);
      c.strokeStyle = 'rgba(150,140,120,.6)'; c.lineWidth = 1.2; for (const x of [14, 18, 22]) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x, 76); c.stroke(); }
      rr(c, 3, 6, 30, 10, 2); pinta(c, '#e8e2d2', 1.8);
      c.fillStyle = '#e8c04a'; c.fillRect(5, 13, 26, 2);
      c.fillStyle = '#6da64c'; ell(c, 12, 74, 5, 2.5); c.fill(); ell(c, 26, 40, 3, 4); c.fill();
    }],
    colunaQuebrada: [40, 54, (c) => {
      rr(c, 6, 42, 28, 10, 2); pinta(c, '#d8d2c2', 1.8);
      poli(c, [[11, 44], [11, 16], [15, 10], [19, 15], [23, 8], [29, 14], [29, 44]]); pinta(c, grad(c, 8, 44, '#f4f0e6', '#cfc8b8'), 2);
      c.strokeStyle = 'rgba(150,140,120,.6)'; c.lineWidth = 1.2; for (const x of [16, 20, 24]) { c.beginPath(); c.moveTo(x, 18); c.lineTo(x, 42); c.stroke(); }
      rr(c, 26, 46, 12, 6, 2); pinta(c, '#e0dacb', 1.4);
      c.fillStyle = '#6da64c'; ell(c, 10, 42, 5, 2.5); c.fill();
    }],
    // ícones
    lagrimaFonte: [20, 24, (c) => { c.fillStyle = 'rgba(120,220,255,.35)'; circ(c, 10, 14, 9.5); c.fill(); c.beginPath(); c.moveTo(10, 2); c.quadraticCurveTo(18, 12, 16, 17); c.quadraticCurveTo(13, 22, 10, 22); c.quadraticCurveTo(7, 22, 4, 17); c.quadraticCurveTo(2, 12, 10, 2); c.closePath(); pinta(c, '#9fe8ff', 1.5); c.fillStyle = '#ffffff'; ell(c, 8, 13, 2, 3); c.fill(); c.fillStyle = '#ffd84a'; circ(c, 13, 17, 1.2); c.fill(); }],
    pedraCeleste: [22, 20, (c) => { poli(c, [[3, 14], [6, 5], [14, 2], [20, 8], [18, 17], [8, 18]]); pinta(c, '#f0ece0', 1.6); c.strokeStyle = '#e8c04a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(6, 8); c.lineTo(11, 11); c.lineTo(16, 7); c.moveTo(11, 11); c.lineTo(12, 16); c.stroke(); }],
    penaHarpia: [22, 22, (c) => { c.beginPath(); c.moveTo(3, 20); c.quadraticCurveTo(3, 4, 19, 2); c.quadraticCurveTo(17, 15, 3, 20); c.closePath(); pinta(c, '#6ab0e8', 1.4); c.strokeStyle = '#e8f6ff'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(3, 20); c.lineTo(16, 5); c.stroke(); }],
    runaAntiga: [22, 22, (c) => { rr(c, 3, 3, 16, 16, 3); pinta(c, '#74748e', 1.6); c.strokeStyle = '#d8a0ff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(8, 6); c.lineTo(8, 16); c.lineTo(14, 11); c.lineTo(14, 16); c.moveTo(11, 6); c.lineTo(15, 8); c.stroke(); }],
    essenciaEspectral: [20, 24, (c) => { rr(c, 7, 2, 6, 4, 1); pinta(c, '#8a6a44', 1.2); c.beginPath(); c.moveTo(7, 6); c.lineTo(13, 6); c.quadraticCurveTo(18, 12, 17, 17); c.quadraticCurveTo(15, 22, 10, 22); c.quadraticCurveTo(5, 22, 3, 17); c.quadraticCurveTo(2, 12, 7, 6); c.closePath(); pinta(c, 'rgba(220,215,255,.85)', 1.4); c.fillStyle = '#9a8ae0'; ell(c, 10, 16, 4, 3); c.fill(); c.fillStyle = '#9af0ff'; circ(c, 8.5, 15.5, 0.9); c.fill(); circ(c, 11.5, 15.5, 0.9); c.fill(); }],
    jubaQuimera: [22, 18, (c) => { c.beginPath(); c.moveTo(2, 14); c.quadraticCurveTo(4, 2, 11, 5); c.quadraticCurveTo(18, 1, 20, 13); c.quadraticCurveTo(11, 17, 2, 14); c.closePath(); pinta(c, '#c87a3a', 1.4); c.strokeStyle = '#f0c070'; c.lineWidth = 1; c.beginPath(); c.moveTo(5, 11); c.lineTo(9, 6); c.moveTo(11, 12); c.lineTo(13, 5); c.moveTo(16, 12); c.lineTo(17, 6); c.stroke(); }],
    pocaoSuprema: [20, 24, (c) => { rr(c, 7.5, 2, 5, 4, 1); pinta(c, '#c9a13a', 1.2); c.beginPath(); c.moveTo(7, 6); c.lineTo(13, 6); c.lineTo(13, 9); c.quadraticCurveTo(19, 12, 18, 17); c.quadraticCurveTo(16, 22, 10, 22); c.quadraticCurveTo(4, 22, 2, 17); c.quadraticCurveTo(1, 12, 7, 9); c.closePath(); pinta(c, '#f4f0ff', 1.5); c.fillStyle = '#c08ae0'; ell(c, 10, 16.5, 6, 4); c.fill(); c.fillStyle = '#ffffff'; circ(c, 7, 13, 1.5); c.fill(); c.fillStyle = '#ffd84a'; circ(c, 13, 17, 1.2); c.fill(); }],
    fragArmadura: [22, 22, (c) => { poli(c, [[3, 6], [12, 2], [19, 6], [17, 18], [8, 20], [4, 14]]); pinta(c, '#5a5a6a', 1.6); c.fillStyle = 'rgba(255,255,255,.3)'; poli(c, [[6, 7], [12, 4], [16, 7], [11, 10]]); c.fill(); c.fillStyle = '#8a2a3a'; c.fillRect(9, 12, 6, 2); }],
  });
  // v0.19: monstros novos do 2º andar da Caverna
  DESENHOS.morcegoAmbar = [56, 38, (c) => {
    c.save(); c.translate(3, 2); DESENHOS.morcego[2](c); c.restore();
    tingir(c, 56, 38, '#e8a030', 0.45);
    c.fillStyle = '#ffe060'; circ(c, 25.5, 18, 1.6); c.fill(); circ(c, 30.5, 18, 1.6); c.fill();
  }];
  DESENHOS.escorpiao = [60, 46, (c) => {
    c.strokeStyle = OUT; c.lineWidth = 3;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(30 + s * 8, 34 + k * 2); c.lineTo(30 + s * (16 + k * 2), 38 + k * 1.5); c.lineTo(30 + s * (18 + k * 2), 44); c.stroke(); }
    for (const s of [-1, 1]) { c.save(); c.translate(30 + s * 17, 30); c.scale(s, 1); ell(c, 0, 0, 5, 4); pinta(c, '#6ab8d8', 1.6); poli(c, [[1, -3], [8, -7], [5, -1]]); pinta(c, '#6ab8d8', 1.3); c.restore(); }
    ell(c, 30, 34, 11, 7); pinta(c, '#4a8aa8', 2);
    c.lineWidth = 5; c.strokeStyle = OUT; c.beginPath(); c.moveTo(30, 30); c.quadraticCurveTo(30, 10, 40, 6); c.stroke();
    c.lineWidth = 3.2; c.strokeStyle = '#6ab8d8'; c.stroke();
    poli(c, [[39, 3], [46, 8], [39, 10]]); pinta(c, '#bfe8ff', 1.3);
    c.fillStyle = 'rgba(160,230,90,.8)'; circ(c, 46, 10, 1.6); c.fill();
    c.fillStyle = '#bfe8ff'; for (const [x, y] of [[25, 32], [30, 30], [35, 32]]) { poli(c, [[x - 2, y + 2], [x, y - 3], [x + 2, y + 2]]); c.fill(); }
    c.fillStyle = OUT; circ(c, 27, 37, 1.4); c.fill(); circ(c, 33, 37, 1.4); c.fill();
  }];
  DESENHOS.guardiaoMineral = [60, 72, (c) => {
    for (const x of [18, 42]) { rr(c, x - 6, 50, 12, 18, 3); pinta(c, '#8a7a6a', 2); }
    for (const s of [-1, 1]) { rr(c, 30 + s * 22 - 6, 24, 12, 26, 4); pinta(c, '#9a8a78', 2); }
    rr(c, 14, 20, 32, 34, 6); pinta(c, grad(c, 20, 54, '#a8987f', '#6e604f'), 2.2);
    rr(c, 20, 4, 20, 18, 5); pinta(c, '#9a8a78', 2);
    c.fillStyle = '#ffb040'; c.fillRect(24, 11, 4, 3); c.fillRect(32, 11, 4, 3);
    for (const [x, y, h] of [[20, 26, 10], [36, 30, 12], [28, 40, 8], [8, 26, 8], [52, 28, 9]]) { poli(c, [[x - 3, y + h], [x, y], [x + 3, y + h]]); pinta(c, '#e8b040', 1.2); }
    c.fillStyle = 'rgba(255,190,80,.35)'; circ(c, 30, 36, 6); c.fill();
  }];
  DESENHOS.presaAmbar = [20, 22, (c) => { c.beginPath(); c.moveTo(5, 3); c.quadraticCurveTo(17, 4, 15, 19); c.quadraticCurveTo(11, 12, 5, 9); c.closePath(); pinta(c, '#f0c060', 1.5); c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, 9, 6, 2.5, 1.2); c.fill(); }];
  DESENHOS.ferraoCristal = [20, 22, (c) => { poli(c, [[3, 19], [9, 9], [16, 2], [14, 11], [7, 20]]); pinta(c, '#bfe8ff', 1.5); c.fillStyle = 'rgba(160,230,90,.9)'; circ(c, 16, 3, 1.6); c.fill(); }];
  DESENHOS.nucleoMineral = [22, 22, (c) => { poli(c, [[11, 2], [19, 7], [19, 15], [11, 20], [3, 15], [3, 7]]); pinta(c, '#8a7a6a', 1.6); c.fillStyle = '#ffb040'; poli(c, [[11, 6], [15, 11], [11, 16], [7, 11]]); c.fill(); }];
  DESENHOS.npcAbilio = [40, 72, (c) => { c.translate(0, 12); pessoa(c, PESSOAS.npcAbilio); }]; // cartola alta
  for (const id in PESSOAS) if (!DESENHOS[id]) DESENHOS[id] = [40, 60, (c) => pessoa(c, PESSOAS[id])];

  // ---------- ícones de equipamentos e cartas ----------
  function iconeEquip(c, d) {
    const cor = d.cor || '#cfd5dc', madeira = '#8a6038';
    const linha = (x1, y1, x2, y2, w, col) => { c.strokeStyle = OUT; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    const t = d.tipo === 'arma' ? d.arma : d.tipo;
    if (t === 'espada') { linha(4, 20, 18, 6, 3.2, cor); linha(5, 15, 9, 19, 2, '#c9a13a'); }
    else if (t === 'montante') { linha(3, 21, 20, 4, 3.8, cor); linha(4, 14, 10, 20, 2.2, '#c9a13a'); }
    else if (t === 'livro') { rr(c, 5, 4, 14, 17, 2); pinta(c, cor, 1.6); c.fillStyle = '#f4ecd8'; c.fillRect(7, 5.5, 2, 14); c.fillStyle = '#e8c04a'; circ(c, 13, 12, 2.2); c.fill(); }
    else if (t === 'martelo') { linha(5, 21, 15, 9, 2.4, madeira); c.save(); c.translate(16, 7); c.rotate(-0.7); rr(c, -6, -3.5, 12, 7, 1.5); pinta(c, cor, 1.5); c.restore(); }
    else if (t === 'manoplas') { rr(c, 3, 8, 9, 10, 3); pinta(c, cor, 1.5); rr(c, 12, 6, 9, 10, 3); pinta(c, cor, 1.5); }
    else if (t === 'katar') { poli(c, [[8, 21], [15, 2], [16, 21]]); pinta(c, cor, 1.5); rr(c, 6, 18, 12, 4, 1); pinta(c, '#7a2f3a', 1.3); }
    else if (t === 'faca' || t === 'adagas') { linha(6, 18, 16, 8, 3, cor); linha(4, 20, 7, 17, 2.4, '#7a4d28'); }
    else if (t === 'cajado') { linha(5, 21, 16, 7, 2.4, madeira); circ(c, 17, 6, 3.6); pinta(c, cor, 1.4); }
    else if (t === 'arco') { c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.arc(5, 12, 11, -1.1, 1.1); c.stroke(); c.strokeStyle = cor; c.lineWidth = 2.2; c.stroke(); linha(10, 2.4, 10, 21.6, 0.6, '#f4efe2'); }
    else if (t === 'maca') { linha(5, 20, 14, 10, 2.4, madeira); circ(c, 16, 8, 5); pinta(c, cor, 1.6); }
    else if (t === 'machado') { linha(5, 21, 15, 5, 2.4, madeira); c.beginPath(); c.moveTo(13, 4); c.quadraticCurveTo(22, 4, 21, 13); c.quadraticCurveTo(17, 10, 13, 10); c.closePath(); pinta(c, cor, 1.4); }
    else if (t === 'corpo') { poli(c, [[6, 4], [10, 3], [12, 6], [14, 3], [18, 4], [21, 9], [18, 11], [18, 21], [6, 21], [6, 11], [3, 9]]); pinta(c, cor, 1.6); }
    else if (t === 'escudo') { c.beginPath(); c.moveTo(4, 4); c.lineTo(20, 4); c.lineTo(20, 12); c.quadraticCurveTo(20, 19, 12, 22); c.quadraticCurveTo(4, 19, 4, 12); c.closePath(); pinta(c, cor, 1.6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(11, 6, 2, 13); }
    else if (t === 'cabeca') { ell(c, 12, 16, 10, 3.5); pinta(c, cor, 1.5); c.beginPath(); c.arc(12, 15, 6.5, Math.PI, 0); c.closePath(); pinta(c, cor, 1.5); }
    else if (t === 'rosto') { c.strokeStyle = OUT; c.lineWidth = 4; circ(c, 7, 13, 4.5); c.stroke(); circ(c, 17, 13, 4.5); c.stroke(); c.strokeStyle = cor; c.lineWidth = 2.2; circ(c, 7, 13, 4.5); c.stroke(); circ(c, 17, 13, 4.5); c.stroke(); c.beginPath(); c.moveTo(11.5, 12.5); c.lineTo(12.5, 12.5); c.stroke(); }
    else if (t === 'capa') { poli(c, [[8, 3], [16, 3], [21, 21], [3, 21]]); pinta(c, cor, 1.6); c.fillStyle = '#e8c04a'; circ(c, 12, 5, 1.8); c.fill(); }
    else if (t === 'pes') { c.beginPath(); c.moveTo(6, 4); c.lineTo(13, 4); c.lineTo(13, 14); c.lineTo(21, 16); c.lineTo(21, 20); c.lineTo(5, 20); c.closePath(); pinta(c, cor, 1.6); }
    else { circ(c, 12, 14, 6.5); c.strokeStyle = OUT; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#e8c04a'; c.lineWidth = 2.4; c.stroke(); circ(c, 12, 7, 3.2); pinta(c, cor, 1.4); }
  }
  function iconeCarta(c, cor) {
    rr(c, 3, 1, 16, 22, 2.5); pinta(c, '#f4ecd8', 1.6);
    rr(c, 5.5, 3.5, 11, 11, 1.5); c.fillStyle = cor; c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; circ(c, 9, 7, 2); c.fill();
    c.fillStyle = '#c9a13a'; c.fillRect(6, 17, 10, 1.6); c.fillRect(6, 19.6, 7, 1.6);
  }
  G.registrarIcones = function () {
    for (const id in G.EQUIPS) DESENHOS[id] = [24, 24, (c) => iconeEquip(c, G.EQUIPS[id])];
    for (const id in G.ITENS) if (G.ITENS[id].carta) DESENHOS[id] = [22, 24, (c) => iconeCarta(c, G.ITENS[id].cor)];
    DESENHOS.pedraRefino = [22, 20, (c) => { poli(c, [[3, 14], [7, 4], [15, 2], [20, 9], [17, 18], [7, 18]]); pinta(c, '#7a8aa0', 1.6); c.fillStyle = '#bfe0ff'; poli(c, [[8, 7], [13, 5], [15, 10], [10, 12]]); c.fill(); }];
    // v0.19.4: Pedra Encantada (Transmutação): a pedra de refino com brilho lilás e estrelinhas
    DESENHOS.pedraEncantada = [22, 20, (c) => { c.fillStyle = 'rgba(200,150,255,.35)'; circ(c, 11, 11, 10); c.fill(); poli(c, [[3, 14], [7, 4], [15, 2], [20, 9], [17, 18], [7, 18]]); pinta(c, '#8a64c0', 1.6); c.fillStyle = '#ead8ff'; poli(c, [[8, 7], [13, 5], [15, 10], [10, 12]]); c.fill(); c.fillStyle = '#fff6b0'; for (const [x, y, r] of [[18, 3, 1.6], [4, 6, 1.1], [15, 15, 1.2]]) { poli(c, [[x, y - r * 2], [x + r * 0.6, y - r * 0.6], [x + r * 2, y], [x + r * 0.6, y + r * 0.6], [x, y + r * 2], [x - r * 0.6, y + r * 0.6], [x - r * 2, y], [x - r * 0.6, y - r * 0.6]]); c.fill(); } }];
  };

  function escurece(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  // v0.14: espaço acima da cabeça para chapéus altos; a origem compensa para os pés ficarem no lugar
  G.TOPO_HEROI = 12;
  G.origemHeroi = (montado) => { const h = montado ? 80 : 60; return (0.94 * h + G.TOPO_HEROI) / (h + G.TOPO_HEROI); };
  // Herói desenhado com a roupa da classe, a arma e o chapéu que está usando
  G.texturaHeroi = function (scene, p) {
    const o = Object.assign({}, PESSOAS[G.CLASSES[p.classe].sprite]);
    const arma = G.equipado(p, 'arma'), chapeu = p.semChapeu ? null : G.equipado(p, 'cabeca'), rosto = G.equipado(p, 'rosto');
    o.arma = arma ? G.EQUIPS[arma.id].arma : null;
    if (chapeu) { const d = G.EQUIPS[chapeu.id]; o.chapeu = d.visual; o.corChapeu = d.cor; if (d.corPena) o.corPena = d.corPena; }
    if (rosto) { const d = G.EQUIPS[rosto.id]; o.rosto = d.visual; o.corRosto = d.cor; }
    const tinta = G.provaTinta || p.tinta || null;
    if (tinta) {
      if (o.manga === o.roupa) o.manga = tinta;
      o.roupa = tinta; o.sombraRoupa = escurece(tinta, 0.82);
    }
    const montado = !!(G.buffs && G.buffs.montaria);
    const chave = `h_${p.classe}_${o.arma || '-'}_${chapeu ? chapeu.id : '-'}_${rosto ? rosto.id : '-'}_${tinta || '-'}_${montado ? p.montaria : '-'}`;
    const T = scene.textures;
    if (!T.exists(chave)) {
      const w = montado ? 74 : 40, h = (montado ? 80 : 60) + G.TOPO_HEROI;
      const t = T.createCanvas(chave, w * K, h * K), c = t.getContext();
      c.save(); c.scale(K, K); c.translate(0, G.TOPO_HEROI); c.lineJoin = 'round'; c.lineCap = 'round';
      if (montado) montaria(c, p.montaria, () => { c.save(); c.translate(16, 6); pessoa(c, o); c.restore(); });
      else pessoa(c, o);
      c.restore(); t.refresh();
    }
    return chave;
  };

  // ---------- v0.19.4: troca de imagens (assets/trocas.js) ----------
  // Os PNGs listados em assets/trocas.js entram no lugar do desenho que tem o mesmo nome de arquivo.
  // G.trocas = { chave: <img> }. O herói do jogador é montado em camadas e não é trocado.
  G.trocas = {};
  G.trocasFalhas = [];
  G.carregarTrocas = function () {
    const lista = Array.isArray(window.ELURIA_TROCAS) ? window.ELURIA_TROCAS : [];
    if (!Array.isArray(window.ELURIA_TROCAS)) G.trocasFalhas.push('assets/trocas.js não foi lido: o arquivo sumiu ou tem erro de digitação (confira as aspas e as vírgulas)');
    const uma = (caminho) => new Promise((pronto) => {
      const arq = String(caminho).trim().replace(/^\/+/, '').replace(/^assets\//, '');
      const chave = arq.split('/').pop().replace(/\.png$/i, '');
      const naoDeixa = arq + ': o navegador não deixa usar a imagem' + (location.protocol === 'file:' ? ' (abra o jogo por um endereço, não direto do arquivo)' : ' (o site onde o jogo está não libera)');
      // cors: segunda tentativa, para quando o jogo roda numa moldura protegida (o servidor precisa liberar)
      const tentar = (cors) => {
        const img = new Image();
        if (cors) img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            // a imagem precisa poder ser lida (aberta direto do arquivo, sem endereço, o navegador não deixa)
            const t = document.createElement('canvas'); t.width = t.height = 1;
            const x = t.getContext('2d'); x.drawImage(img, 0, 0, 1, 1); x.getImageData(0, 0, 1, 1);
            G.trocas[chave] = img;
          } catch (e) {
            if (!cors) return tentar(true);
            G.trocasFalhas.push(naoDeixa);
          }
          pronto();
        };
        img.onerror = () => { G.trocasFalhas.push(cors ? naoDeixa : arq + ': imagem não encontrada'); pronto(); };
        img.src = 'assets/' + arq;
      };
      tentar(false);
    });
    return Promise.race([Promise.all(lista.filter((x) => typeof x === 'string' && x.trim()).map(uma)), new Promise((ok) => { setTimeout(ok, 10000); })])
      .then(() => { if (G.trocasFalhas.length) console.warn('Troca de imagens: ' + G.trocasFalhas.join(' · ')); });
  };
  // Desenha a imagem trocada no tamanho que o jogo espera (c já está na escala da textura)
  function trocada(c, chave, w, h) {
    const img = G.trocas[chave];
    if (!img) return false;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, w, h);
    G.trocasUsadas[chave] = 1;
    return true;
  }
  G.trocasUsadas = {};

  // Chão: todos os tipos num único canvas, um quadro por tipo/variante
  const QUADROS_CHAO = [];
  for (const t of 'gfc') for (let v = 0; v < 4; v++) QUADROS_CHAO.push(t + v);
  QUADROS_CHAO.push('d0', 'd1', 's0', 'a0', 'a1', 'p0', 'p1', 'r0', 'r1', 'k0', 'k1', 'x0');

  G.criarTexturas = function (scene) {
    const T = scene.textures;
    function tela(chave, w, h, desenho) {
      if (T.exists(chave)) T.remove(chave);
      const t = T.createCanvas(chave, Math.ceil(w * K), Math.ceil(h * K));
      const c = t.getContext();
      c.save(); c.scale(K, K); c.lineJoin = 'round'; c.lineCap = 'round';
      if (!trocada(c, chave, w, h)) desenho(c, w, h);
      c.restore();
      t.refresh();
      return t;
    }

    const quadros = QUADROS_CHAO;
    const chao = tela('chao', FW * quadros.length, FH, (c) => {
      quadros.forEach((q, i) => {
        c.save(); c.translate(i * FW, 0); losango(c); c.clip();
        if (!trocada(c, 'chao_' + q, FW, FH)) desenhaChao(c, q[0], Number(q[1]));
        c.restore();
      });
    });
    quadros.forEach((q, i) => chao.add(q, 0, i * FW * K, 0, FW * K, FH * K));

    G.registrarIcones();
    for (const chave in DESENHOS) {
      const [w, h, fn] = DESENHOS[chave];
      tela(chave, w, h, fn);
    }

    // Prédios fatiados em tiras de 32 px (meia casa)
    G.predios = {};
    for (const chave in PREDIOS) {
      const p = PREDIOS[chave], md = medidasPredio(p);
      const t = tela(chave, md.larg, md.alt, (c) => desenhaPredio(c, p, md));
      const n = Math.ceil(md.larg / 32);
      for (let i = 0; i < n; i++) {
        const x = i * 32 * K, w = Math.min(32 * K, t.width - x);
        t.add('t' + i, 0, x, 0, w, t.height);
      }
      G.predios[chave] = { w: p.w, h: p.h, md, tiras: n };
    }

    G.icones = {};
    for (const id in G.ITENS) G.icones[id] = T.get(id).getSourceImage().toDataURL();
    for (const id in G.EQUIPS) G.icones[id] = T.get(id).getSourceImage().toDataURL();
    const sobras = Object.keys(G.trocas).filter((k) => !G.trocasUsadas[k]);
    if (sobras.length) {
      const msg = 'nenhum desenho com o nome ' + sobras.join(', ');
      console.warn('Troca de imagens: ' + msg);
      if (!G.trocasFalhas.includes(msg)) G.trocasFalhas.push(msg);
    }
  };

  // ---------- v0.19.4: arte para a pasta de assets ----------
  // lista(): tudo o que o jogo desenha { chave, w, h, tipo } (w e h em unidades; a textura tem K vezes isso)
  // desenhar(chave, escala): desenha de novo, sem as trocas, num canvas com "escala" pixels por unidade
  // boneco(o, escala, montaria): uma pessoa com roupa, chapéu, rosto e arma escolhidos (imagens de referência)
  G.arte = {
    K, FW, FH, PESSOAS, TOPO: G.TOPO_HEROI,
    lista() {
      G.registrarIcones();
      const r = QUADROS_CHAO.map((q) => ({ chave: 'chao_' + q, w: FW, h: FH, tipo: 'chao' }));
      for (const chave in DESENHOS) r.push({ chave, w: DESENHOS[chave][0], h: DESENHOS[chave][1], tipo: 'desenho' });
      for (const chave in PREDIOS) { const md = medidasPredio(PREDIOS[chave]); r.push({ chave, w: md.larg, h: md.alt, tipo: 'predio' }); }
      return r;
    },
    desenhar(chave, escala) {
      let w, h, fn;
      if (chave.startsWith('chao_')) { const q = chave.slice(5); w = FW; h = FH; fn = (c) => { losango(c); c.clip(); desenhaChao(c, q[0], Number(q[1])); }; }
      else if (PREDIOS[chave]) { const p = PREDIOS[chave], md = medidasPredio(p); w = md.larg; h = md.alt; fn = (c) => desenhaPredio(c, p, md); }
      else if (DESENHOS[chave]) [w, h, fn] = DESENHOS[chave];
      else return null;
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(w * escala); cv.height = Math.ceil(h * escala);
      const c = cv.getContext('2d');
      c.scale(escala, escala); c.lineJoin = 'round'; c.lineCap = 'round';
      fn(c, w, h);
      return cv;
    },
    boneco(o, escala, tipoMontaria) {
      const w = tipoMontaria ? 74 : 40, h = (tipoMontaria ? 80 : 60) + G.TOPO_HEROI;
      const cv = document.createElement('canvas');
      cv.width = w * escala; cv.height = h * escala;
      const c = cv.getContext('2d');
      c.scale(escala, escala); c.translate(0, G.TOPO_HEROI); c.lineJoin = 'round'; c.lineCap = 'round';
      if (tipoMontaria) montaria(c, tipoMontaria, () => { c.save(); c.translate(16, 6); pessoa(c, o); c.restore(); });
      else pessoa(c, o);
      return cv;
    },
  };

  // Quadro do chão para um tipo/variante
  G.quadroChao = function (tipo, v) {
    const t = G.TIPOS[tipo];
    if (t === 'g' || t === 'f' || t === 'c') return t + v;
    if (t === 's' || t === 'x') return t + '0';
    return t + (v % 2);
  };
})();
