// Arte desenhada por código (Canvas 2D) em resolução maior que a da tela.
// Cada textura é criada em K× e exibida com escala 1/K para ficar nítida em telas de alta densidade.
(function () {
  'use strict';
  const G = window.G;
  // v0.20: K = 3 quando cada unidade ocupa mais de 2 pontos da tela (computador com tela retina ou 4K);
  // no celular continua 2, que já basta e gasta menos memória. Mesma conta do zoom em jogo.js (ajustarZoom).
  const K = (() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth || 0;
    return dpr * (w < 520 ? 0.8 : w < 900 ? 0.95 : 1.2) > 2.05 ? 3 : 2;
  })();
  // As escalas do jogo foram feitas para K = 2 (0,5 = 1 pixel da textura por unidade): multiplique por G.TX
  G.TX = 2 / K;
  G.KTEX = K;
  const KC = 2; // o chão é montado em pedaços com resolução 2× (jogo.js), então fica sempre em 2
  const OUT = '#2a1d15';
  // v0.23.3: contorno fino dos monstros. Enquanto um deles é desenhado, 'tomLinha' tem a cor da linha dele (um tom
  // escuro do próprio corpo) e as linhas têm 55% da grossura. Nos outros desenhos, fica null e nada muda.
  let tomLinha = null;
  const FINA = 0.55;
  let fina = FINA; // o cenário usa uma linha um pouco menos fina
  const corLinha = () => tomLinha || OUT;
  const espessura = (lw) => (tomLinha ? Math.max(0.9, lw * fina) : lw);
  const TAU = Math.PI * 2;
  let texturasJogo = null; // scene.textures, guardado em G.criarTexturas (retrato das cartas e ícones)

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
    if (lw !== 0) { c.lineWidth = espessura(lw || 2); c.strokeStyle = corLinha(); c.stroke(); }
  }
  function grad(c, y0, y1, a, b) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, a); g.addColorStop(1, b);
    return g;
  }

  // ---------- v0.20: luz e sombra (a luz vem do alto, à esquerda) ----------
  // Mistura duas cores '#rrggbb': t = 0 dá a primeira, t = 1 dá a segunda
  function mistura(a, b, t) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const canal = (s) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
    return '#' + ((1 << 24) | (canal(16) << 16) | (canal(8) << 8) | canal(0)).toString(16).slice(1);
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
  const LINHA_TRONCO = '#3a2314';
  function contornoCom(c, caminho, lw, cor) { const t = tomLinha; if (t) tomLinha = cor; contorno(c, caminho, lw); tomLinha = t; }
  // Linha com menos de 1,2 é detalhe (boca, por exemplo): não afina nem muda de cor
  function contorno(c, caminho, lw) {
    const l = lw || 2, muda = tomLinha && l >= 1.2;
    caminho(); c.lineWidth = muda ? espessura(l) : l; c.strokeStyle = muda ? tomLinha : OUT; c.stroke();
  }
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
  // ---------- v0.20: peças dos bichos ----------
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function gradX(c, x0, x1, paradas) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    paradas.forEach(([t, cor]) => g.addColorStop(t, cor));
    return g;
  }
  // Forma com volume: luz no alto à esquerda, sombra embaixo, luz de borda e contorno.
  // caixa = [x, y, w, h] da forma (só para posicionar a luz). op: luz, sombra, baixo, textura(), brilho, lw
  function volume(c, caminho, cor, caixa, op) {
    const [x, y, w, h] = caixa, o = op || {};
    caminho();
    c.fillStyle = radial(c, x + w * (o.lx ?? 0.3), y + h * (o.ly ?? 0.26), Math.max(w, h) * (o.raio ?? 1),
      [[0, clareia(cor, o.luz ?? 0.32)], [0.5, cor], [1, sombreia(cor, o.sombra ?? 0.42)]]);
    c.fill();
    if (o.textura || o.baixo !== 0) dentro(c, caminho, () => {
      if (o.textura) o.textura();
      if (o.baixo !== 0) {
        c.fillStyle = grad(c, y + h * 0.55, y + h, 'rgba(31,24,56,0)', `rgba(31,24,56,${o.baixo ?? 0.2})`);
        c.fillRect(x - 4, y + h * 0.55, w + 8, h * 0.45 + 4);
      }
    });
    if (o.brilho !== 0) borda(c, caminho, 1, 1.3, o.corBrilho || 'rgba(255,255,235,.42)', o.brilho ?? 1.2);
    if (o.lw !== 0) contorno(c, caminho, o.lw ?? 2);
  }
  // Olho fofo: oval escuro com o reflexo do céu embaixo e dois brilhos
  function olhoFofo(c, x, y, rx, ry, reflexo) {
    const o = () => ell(c, x, y, rx, ry);
    o(); c.fillStyle = OUT; c.fill();
    dentro(c, o, () => { c.fillStyle = reflexo || 'rgba(125,105,175,.8)'; ell(c, x, y + ry * 0.85, rx * 0.85, ry * 0.5); c.fill(); });
    c.fillStyle = '#fff'; ell(c, x + rx * 0.26, y - ry * 0.32, rx * 0.44, ry * 0.34); c.fill();
    circ(c, x - rx * 0.34, y + ry * 0.36, Math.min(rx, ry) * 0.2); c.fill();
  }
  // Olho de bicho: íris colorida, pupila e brilho
  function olhoIris(c, x, y, r, iris, pupila) {
    c.fillStyle = OUT; circ(c, x, y, r + 0.55); c.fill();
    c.fillStyle = radial(c, x - r * 0.3, y - r * 0.4, r * 1.5, [[0, clareia(iris, 0.55)], [0.55, iris], [1, sombreia(iris, 0.35)]]);
    circ(c, x, y, r); c.fill();
    c.fillStyle = OUT; ell(c, x + r * 0.12, y + r * 0.06, r * (pupila || 0.42), r * 0.62); c.fill();
    c.fillStyle = '#fff'; circ(c, x - r * 0.3, y - r * 0.34, r * 0.3); c.fill();
  }
  // Olho que brilha no escuro (fantasmas, morcegos, espantalho)
  function olhoAceso(c, x, y, r, cor) {
    c.fillStyle = radial(c, x, y, r * 3, [[0, rgba(cor, 0.55)], [1, rgba(cor, 0)]]); circ(c, x, y, r * 3); c.fill();
    c.fillStyle = cor; circ(c, x, y, r); c.fill();
    c.fillStyle = '#fffbea'; circ(c, x - r * 0.25, y - r * 0.25, r * 0.45); c.fill();
  }
  // Traço com contorno (pernas, galhos, antenas); luz: um risco claro por cima, puxado para a esquerda
  function traco(c, caminho, lw, cor, luz) {
    caminho(); c.strokeStyle = corLinha(); c.lineWidth = lw + (tomLinha ? 1.3 * fina / FINA : 1.8); c.stroke();
    c.strokeStyle = cor; c.lineWidth = lw; c.stroke();
    if (luz) { c.save(); c.translate(-lw * 0.15, -lw * 0.22); caminho(); c.restore(); c.strokeStyle = luz; c.lineWidth = lw * 0.36; c.stroke(); }
  }
  const linhaPts = (c, pts) => () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  // Asa de vidro (insetos e fadas): transparente, com veias e um brilho
  function asaVidro(c, caminho, caixa, tom, veias, corVeia) {
    const [x, y, w, h] = caixa;
    caminho(); c.fillStyle = grad(c, y, y + h, 'rgba(250,253,255,.9)', rgba(tom, 0.55)); c.fill();
    dentro(c, caminho, () => {
      if (veias) { c.beginPath(); veias(); c.strokeStyle = corVeia || 'rgba(70,100,140,.4)'; c.lineWidth = 0.6; c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, x + w * 0.34, y + h * 0.3, w * 0.16, h * 0.09); c.fill();
    });
    contorno(c, caminho, 1.2);
  }
  // Reflexo branco (brilho de superfície lisa)
  function reflexo(c, x, y, rx, ry, ang, a) {
    c.save(); c.translate(x, y); c.rotate(ang || 0); c.fillStyle = `rgba(255,255,255,${a ?? 0.8})`; ell(c, 0, 0, rx, ry); c.fill(); c.restore();
  }
  function bochechas(c, pts, rx, ry) { c.fillStyle = 'rgba(255,120,160,.55)'; for (const [x, y] of pts) { ell(c, x, y, rx, ry); c.fill(); } }
  // Estrelinha de 4 pontas (brilhos mágicos)
  function estrela4(c, x, y, r, cor, lw) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, d = i % 2 ? r * 0.32 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    c.closePath(); c.fillStyle = cor; c.fill();
    if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
  }

  // ---------- chão (v0.20.2) ----------
  // Cada tipo tem uma cor só, sem xadrez entre as variantes. Os detalhes ficam longe da borda do losango,
  // e a borda entre dois tipos é desenhada por cima (G.bordasChao), ondulada.
  const FW = 68, FH = 36; // losango de 64×32 com sobra para não aparecer emenda
  function losango(c) { poli(c, [[34, 0.5], [67.5, 18], [34, 35.5], [0.5, 18]]); }
  // (u, v): posição dentro da casa, de -0.5 a 0.5 em cada eixo da grade → ponto no quadro
  const uvXY = (u, v, s = 1) => [34 + (u - v) * 32 * s, 18 + (u + v) * 16 * s];
  // dentro do losango com folga f (0 = encosta na borda; 0.2 = bem para dentro)
  const noLosango = (x, y, f) => Math.abs(x - 34) / 34 + Math.abs(y - 18) / 18 <= 1 - f;
  function pontoLos(r, f) {
    for (let i = 0; i < 16; i++) { const x = 2 + r() * 64, y = 1 + r() * 34; if (noLosango(x, y, f)) return [x, y]; }
    return [34, 18];
  }

  const CHAO = {
    g: { base: '#6fae4b', med: '#63a243', esc: '#4a8735', cla: '#90cc66', flor: ['#fff6e0', '#ffd84a', '#f4a0c0'] },
    f: { base: '#4e8b3d', med: '#457e35', esc: '#325f27', cla: '#6ba651', folhas: true },
    c: { base: '#c4b467', med: '#b5a455', esc: '#8c7b38', cla: '#e5d898', flor: ['#f3e6bb', '#e8a23c'] },
    d: { base: '#c29a64', med: '#b38a56', esc: '#8d693e', cla: '#dcbe8d' },
    s: { base: '#e2ce95', med: '#d5bf82', esc: '#bba26a', cla: '#f4e8c0' },
    a: { base: '#4a9dd6', med: '#3f8ecb', esc: '#2c73ac', cla: '#a8dcf6' },
    p: { base: '#8a8274', med: '#c2bbad', esc: '#958d7f', cla: '#e2dccf' },
    r: { base: '#a89c7f', med: '#b9ae91', esc: '#7f745c', cla: '#d4caad' },
    k: { base: '#4b4354', med: '#433b4c', esc: '#322b3a', cla: '#665d72' },
    x: { base: '#0d0b12' },
  };

  // tufo de grama: três folhinhas (a do meio mais alta), contorno escuro e um fio de luz
  function tufo(c, x, y, h, d) {
    c.strokeStyle = d.esc; c.lineWidth = 1.05;
    c.beginPath();
    c.moveTo(x - 1.1, y + 0.3); c.quadraticCurveTo(x - 1.2, y - h * 0.4, x - 2.1, y - h * 0.66);
    c.moveTo(x, y + 0.4); c.quadraticCurveTo(x + 0.1, y - h * 0.55, x + 0.35, y - h);
    c.moveTo(x + 1.1, y + 0.3); c.quadraticCurveTo(x + 1.3, y - h * 0.4, x + 2.2, y - h * 0.6);
    c.stroke();
    c.strokeStyle = d.cla; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(x - 0.25, y - 0.2); c.quadraticCurveTo(x - 0.15, y - h * 0.5, x + 0.05, y - h * 0.84); c.stroke();
  }
  function pedrinha(c, x, y, rx, cor) {
    const ry = rx * 0.62;
    c.fillStyle = 'rgba(45,32,20,.24)'; ell(c, x + 0.45, y + 0.55, rx, ry); c.fill();
    c.fillStyle = cor; ell(c, x, y, rx, ry); c.fill();
    c.fillStyle = 'rgba(255,252,235,.5)'; ell(c, x - rx * 0.28, y - ry * 0.34, rx * 0.46, ry * 0.42); c.fill();
  }
  function trevo(c, x, y, d) {
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * TAU) / 3, px = x + Math.cos(a) * 1.15, py = y + Math.sin(a) * 0.72;
      c.fillStyle = d.esc; ell(c, px + 0.25, py + 0.3, 1.05, 0.74); c.fill();
      c.fillStyle = mistura(d.base, d.cla, 0.35); ell(c, px, py, 0.98, 0.66); c.fill();
    }
    c.fillStyle = rgba(d.cla, 0.9); circ(c, x - 0.5, y - 1.2, 0.32); c.fill();
  }
  function florzinha(c, x, y, cor) {
    c.fillStyle = 'rgba(30,55,20,.25)'; ell(c, x + 0.4, y + 0.7, 2.1, 1.1); c.fill();
    c.fillStyle = cor;
    for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5 - Math.PI / 2; ell(c, x + Math.cos(a) * 1.15, y + Math.sin(a) * 0.75, 0.88, 0.62); c.fill(); }
    c.fillStyle = '#e8932a'; circ(c, x, y, 0.62); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; circ(c, x - 0.65, y - 0.55, 0.3); c.fill();
  }
  function folhaCaida(c, x, y, a, cor) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.62);
    c.beginPath(); c.moveTo(-2.1, 0); c.quadraticCurveTo(0, -1.6, 2.1, 0); c.quadraticCurveTo(0, 1.6, -2.1, 0); c.closePath();
    c.fillStyle = cor; c.fill();
    c.strokeStyle = 'rgba(70,40,15,.5)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-1.7, 0); c.lineTo(1.7, 0); c.stroke();
    c.restore();
  }
  function cogumelinho(c, x, y) {
    c.fillStyle = 'rgba(15,35,12,.3)'; ell(c, x + 0.6, y + 0.4, 2.3, 0.9); c.fill();
    c.fillStyle = '#ece0c4'; rr(c, x - 0.6, y - 2.3, 1.2, 2.5, 0.5); c.fill();
    c.fillStyle = '#c4553a'; c.beginPath(); c.ellipse(x, y - 2.2, 2.1, 1.6, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,240,220,.9)'; circ(c, x - 0.8, y - 2.9, 0.36); c.fill(); circ(c, x + 0.7, y - 3.0, 0.3); c.fill();
  }
  // mancha clara ou escura, bem suave, para a cor não ficar chapada
  function manchas(c, r, d, n, a) {
    for (let i = 0; i < n; i++) {
      const [x, y] = pontoLos(r, 0.4), cor = i % 2 ? d.esc : d.cla, raio = 7 + r() * 4;
      c.fillStyle = radial(c, x, y, raio, [[0, rgba(cor, a)], [1, rgba(cor, 0)]]);
      ell(c, x, y, raio, raio * 0.55); c.fill();
    }
  }
  function pintinhas(c, r, n, cores, f) {
    for (let i = 0; i < n; i++) {
      const [x, y] = pontoLos(r, f ?? 0.03);
      c.fillStyle = cores[Math.floor(r() * cores.length)];
      ell(c, x, y, 0.7 + r() * 0.5, 0.42 + r() * 0.25); c.fill();
    }
  }

  // Detalhes de cada tipo (sem a cor de fundo). Servem para a casa inteira e para a borda (só=true: sem enfeites grandes).
  function texturaChao(c, t, v, r, so) {
    const d = CHAO[t];
    if (t === 'g' || t === 'f' || t === 'c') {
      manchas(c, r, d, 2, 0.12);
      pintinhas(c, r, 24, [d.med, d.med, rgba(d.cla, 0.6)]);
      if (t === 'c') {
        for (let i = 0; i < 5; i++) { // talos secos com espiga
          const [x, y] = pontoLos(r, 0.18), h = 3 + r() * 1.6;
          c.strokeStyle = d.esc; c.lineWidth = 0.8;
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.4, y - h * 0.5, x + 1.2, y - h); c.stroke();
          c.fillStyle = d.cla; ell(c, x + 1.3, y - h - 0.5, 0.55, 1.1); c.fill();
        }
      }
      const n = t === 'c' ? 6 : 8;
      for (let i = 0; i < n; i++) { const [x, y] = pontoLos(r, 0.16); tufo(c, x, y, 2.4 + r() * 1.3, d); }
      if (so) return;
      if (d.folhas) {
        for (let i = 0; i < 4; i++) {
          const [x, y] = pontoLos(r, 0.2);
          folhaCaida(c, x, y, r() * TAU, ['#b8823a', '#c9a04a', '#9a6a34', '#d0b05a'][Math.floor(r() * 4)]);
        }
      }
      if (v === 1) { const [x, y] = pontoLos(r, 0.3); pedrinha(c, x, y, 1.5 + r() * 0.5, t === 'c' ? '#b3a68a' : '#a9a698'); }
      if (v === 2) for (let i = 0; i < 2; i++) { const [x, y] = pontoLos(r, 0.28); trevo(c, x, y, d); }
      if (v === 3 && d.flor) {
        for (let i = 0; i < 4; i++) { const [x, y] = pontoLos(r, 0.22); florzinha(c, x, y, d.flor[Math.floor(r() * d.flor.length)]); }
      }
      if (v === 3 && d.folhas) for (let i = 0; i < 2; i++) { const [x, y] = pontoLos(r, 0.3); cogumelinho(c, x, y); }
    } else if (t === 'd') {
      manchas(c, r, d, 2, 0.14);
      pintinhas(c, r, 30, [d.med, d.esc, rgba(d.cla, 0.7)]);
      const n = so ? 2 : 4;
      for (let i = 0; i < n; i++) { const [x, y] = pontoLos(r, 0.2); pedrinha(c, x, y, 0.9 + r() * 0.8, ['#a8835a', '#bb976b', '#93775a'][Math.floor(r() * 3)]); }
      if (!so && v === 1) { // rachadura fina
        const [x, y] = pontoLos(r, 0.35);
        c.strokeStyle = 'rgba(105,75,42,.45)'; c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(x - 5, y - 1); c.lineTo(x - 2, y); c.lineTo(x + 1, y - 0.8); c.lineTo(x + 4.5, y + 0.6); c.moveTo(x + 1, y - 0.8); c.lineTo(x + 2, y - 2.6); c.stroke();
      }
    } else if (t === 's') {
      pintinhas(c, r, 22, [d.med, d.esc, rgba(d.cla, 0.9)]);
      for (let i = 0; i < 4; i++) { // marcas de vento na areia
        const [x, y] = pontoLos(r, 0.25), w = 4 + r() * 3;
        c.lineWidth = 0.8; c.strokeStyle = rgba(d.esc, 0.55);
        c.beginPath(); c.moveTo(x - w, y + 0.8); c.quadraticCurveTo(x, y - 1.2, x + w, y + 0.8); c.stroke();
        c.strokeStyle = rgba(d.cla, 0.9); c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(x - w * 0.8, y - 0.2); c.quadraticCurveTo(x, y - 2, x + w * 0.8, y - 0.2); c.stroke();
      }
      if (!so && v === 1) { const [x, y] = pontoLos(r, 0.3); pedrinha(c, x, y, 1.1, '#efe2c6'); }
    } else if (t === 'a') {
      for (let i = 0; i < 4; i++) { // ondinhas: crista clara com a sombra embaixo
        const [x, y] = pontoLos(r, 0.22), w = 3.5 + r() * 3;
        c.lineWidth = 1; c.strokeStyle = rgba(d.esc, 0.6);
        c.beginPath(); c.moveTo(x - w, y + 1); c.quadraticCurveTo(x, y - 0.6, x + w, y + 1); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.85;
        c.beginPath(); c.moveTo(x - w * 0.8, y); c.quadraticCurveTo(x, y - 1.6, x + w * 0.8, y); c.stroke();
      }
      if (v === 1) { const [x, y] = pontoLos(r, 0.3); estrela4(c, x, y, 1.6, 'rgba(255,255,255,.85)'); }
    } else if (t === 'p') {
      calcamento(c, v);
    } else if (t === 'r') {
      pintinhas(c, r, 26, [d.esc, rgba(d.esc, 0.6), rgba(d.cla, 0.8)]);
      for (let i = 0; i < 4; i++) { // lajes de pedra no chão
        const [x, y] = pontoLos(r, 0.3), rx = 3.5 + r() * 3.2, ry = rx * 0.55, n = 7, pts = [];
        for (let k = 0; k < n; k++) { const a = (k / n) * TAU, q = 0.78 + r() * 0.3; pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
        const cam = () => poli(c, pts);
        c.save(); c.translate(0.6, 0.8); cam(); c.fillStyle = 'rgba(60,50,35,.32)'; c.fill(); c.restore();
        cam(); c.fillStyle = mistura(d.med, r() < 0.5 ? '#ffffff' : '#5a5040', r() * 0.12); c.fill();
        borda(c, cam, 0.8, 0.8, rgba(d.cla, 0.9), 1);
        borda(c, cam, -0.7, -0.7, rgba(d.esc, 0.55), 1);
      }
      if (!so && v === 1) for (let i = 0; i < 3; i++) { const [x, y] = pontoLos(r, 0.25); c.fillStyle = '#7f9a4c'; ell(c, x, y, 1.4, 0.8); c.fill(); c.fillStyle = '#9ab65e'; ell(c, x - 0.3, y - 0.3, 0.8, 0.45); c.fill(); }
    } else if (t === 'k') {
      manchas(c, r, d, 2, 0.18);
      pintinhas(c, r, 22, [d.esc, d.med, rgba(d.cla, 0.6)]);
      for (let i = 0; i < 5; i++) { // calombos de rocha
        const [x, y] = pontoLos(r, 0.22), rx = 1.8 + r() * 2.2, cam = () => ell(c, x, y, rx, rx * 0.55);
        cam(); c.fillStyle = d.esc; c.fill();
        borda(c, cam, 0.7, 0.7, rgba(d.cla, 0.7), 0.9);
      }
      if (v === 1) { // um grão de âmbar
        const [x, y] = pontoLos(r, 0.3);
        c.fillStyle = radial(c, x, y, 3.5, [[0, 'rgba(255,190,80,.45)'], [1, 'rgba(255,190,80,0)']]); circ(c, x, y, 3.5); c.fill();
        c.fillStyle = '#f0a83c'; circ(c, x, y, 0.8); c.fill(); c.fillStyle = '#fff0c0'; circ(c, x - 0.25, y - 0.25, 0.3); c.fill();
      }
    }
  }

  // Calçamento: pedras em fileiras desencontradas. O desenho se repete a cada casa e continua na vizinha;
  // só as pedras de dentro mudam de tom entre as variantes, para emendar sem costura.
  function pedraUV(c, u0, v0, u1, v1) {
    const P = [uvXY(u0, v0), uvXY(u1, v0), uvXY(u1, v1), uvXY(u0, v1)];
    const em = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = P[k], b = P[(k + 1) % 4], n = P[(k + 2) % 4];
      const p1 = em(a, b, 0.28), p2 = em(a, b, 0.72), p3 = em(b, n, 0.28);
      if (k === 0) c.moveTo(p1[0], p1[1]);
      c.lineTo(p2[0], p2[1]); c.quadraticCurveTo(b[0], b[1], p3[0], p3[1]);
    }
    c.closePath();
  }
  function calcamento(c, v) {
    const d = CHAO.p, N = 4, folga = 0.024, fixo = G.rng(77), varia = G.rng(91 + v * 17);
    const pedras = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const off = j % 2 ? 0.5 : 0, u = (i + off) / N - 0.5, vv = j / N - 0.5;
      const cruza = u + 1 / N > 0.5 + 1e-6;
      const tf = (fixo() - 0.5) * 0.2, tv = (varia() - 0.5) * 0.2;
      pedras.push({ u, v: vv, tom: cruza ? tf : tv });
    }
    for (const [du, dv] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      for (const p of pedras) {
        const u0 = p.u + du + folga, v0 = p.v + dv + folga, u1 = p.u + du + 1 / N - folga, v1 = p.v + dv + 1 / N - folga;
        const [cx, cy] = uvXY((u0 + u1) / 2, (v0 + v1) / 2);
        if (Math.abs(cx - 34) / 46 + Math.abs(cy - 18) / 25 > 1) continue;
        const cam = () => pedraUV(c, u0, v0, u1, v1);
        cam(); c.fillStyle = mistura(d.med, p.tom > 0 ? '#fffbea' : '#3a3428', Math.abs(p.tom)); c.fill();
        borda(c, cam, 1, 1, rgba(d.cla, 0.95), 1.2);
        borda(c, cam, -0.9, -0.9, rgba(d.esc, 0.9), 1.2);
      }
    }
    if (v === 1) { // musgo nas frestas e uma pedra rachada
      for (const [i, j] of [[1, 0], [2, 3], [3, 2]]) { // no meio de uma junta entre duas pedras
        const [x, y] = uvXY((i + (j % 2 ? 0.5 : 0)) / N - 0.5, (j + 0.5) / N - 0.5);
        c.fillStyle = 'rgba(105,150,65,.8)'; ell(c, x, y, 1.5, 1.1); c.fill();
        c.fillStyle = 'rgba(150,190,95,.8)'; ell(c, x - 0.3, y - 0.3, 0.8, 0.5); c.fill();
      }
      const [x, y] = uvXY(0.125, 0.125);
      c.strokeStyle = 'rgba(70,62,50,.6)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(x - 2.5, y - 0.6); c.lineTo(x - 0.4, y + 0.3); c.lineTo(x + 2.2, y - 0.2); c.stroke();
    }
  }

  function desenhaChao(c, tipo, v) {
    const r = G.rng(tipo.charCodeAt(0) * 31 + v * 7 + 3);
    c.fillStyle = (CHAO[tipo] || CHAO.x).base; c.fillRect(0, 0, FW, FH);
    if (CHAO[tipo]) texturaChao(c, tipo, v, r, false);
  }

  // ---------- bordas entre tipos de chão (v0.20.2) ----------
  // O tipo mais alto avança sobre o vizinho mais baixo com uma borda ondulada. Na água entra espuma.
  // Quadros na textura 'bordas': tipo + posição (0-3 lados NE, SE, SO e NO; 4-7 cantos N, L, S e O); 'e' é a espuma.
  const ALTURA_CHAO = { a: 0, p: 1, r: 2, d: 3, s: 4, c: 5, g: 6, f: 7 };
  const COM_BORDA = 'dscgf';
  const LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // vizinhos dos lados NE, SE, SO e NO
  const ENTALHES = [[0, 3], [0, 1], [1, 2], [2, 3]]; // cantos N, L, S e O: os dois lados que se encontram em cada um
  const ONDAS = [[0.03, -0.02], [-0.028, 0.022], [0.026, 0.018], [-0.03, -0.016]];
  // Lado: a borda é funda no meio e some nas pontas, para emendar com a casa ao lado
  function fundura(k, t) {
    const s = Math.max(0, Math.min(1, t + 0.5)), [a, b] = ONDAS[k], sen = Math.sin(Math.PI * s);
    return Math.pow(sen, 0.7) * (0.2 + a * Math.sin(TAU * 2 * s) + b * Math.sin(TAU * 3 * s));
  }
  function ladoUV(k, t, d) {
    if (k === 0) return [t, -0.5 + d];
    if (k === 1) return [0.5 - d, t];
    if (k === 2) return [t, 0.5 - d];
    return [-0.5 + d, t];
  }
  // Canto entalhado (dois lados vizinhos do mesmo tipo mais alto): a borda vai de uma ponta da casa à outra,
  // passando perto do centro; assim a escada de losangos vira uma linha contínua.
  const ENT_UV = [ // vértice do canto, e as duas pontas por onde a borda passa
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]],
    [[0.5, -0.5], [-0.5, -0.5], [0.5, 0.5]],
    [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5]],
    [[-0.5, 0.5], [-0.5, -0.5], [0.5, 0.5]],
  ];
  function entalheUV(k, s, extra) {
    const [V, A, B] = ENT_UV[k], sen = Math.sin(Math.PI * s), n = Math.hypot(V[0], V[1]);
    const desl = sen * (-0.13 + 0.025 * Math.sin(TAU * 2 * s + k * 1.7) + 0.015 * Math.sin(TAU * 3 * s)) + extra;
    return [A[0] + (B[0] - A[0]) * s - (V[0] / n) * desl, A[1] + (B[1] - A[1]) * s - (V[1] / n) * desl];
  }
  const SB = 1.05; // a borda vai até a sobra do losango
  // a linha ondulada da borda na posição q (0-3 lados, 4-7 cantos), sem fechar; extra empurra para fora (espuma)
  function linhaBorda(c, q, extra, novo) {
    if (novo !== false) c.beginPath();
    const pts = [];
    if (q < 4) for (let i = 0; i <= 30; i++) { const t = -0.62 + (1.24 * i) / 30; pts.push(uvXY(...ladoUV(q, t, fundura(q, t) + extra), SB)); }
    else for (let i = 0; i <= 30; i++) pts.push(uvXY(...entalheUV(q - 4, i / 30, extra), SB));
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  }
  // a área da borda: da linha ondulada até fora da casa
  function areaBorda(c, q, extra, novo) {
    linhaBorda(c, q, extra, novo);
    if (q < 4) for (const t of [0.62, -0.62]) { const [x, y] = uvXY(...ladoUV(q, t, -0.3), SB); c.lineTo(x, y); }
    else { const [V] = ENT_UV[q - 4]; const [x, y] = uvXY(V[0] * 1.4, V[1] * 1.4, SB); c.lineTo(x, y); }
    c.closePath();
  }
  // pontos sobre a borda, um pouco para dentro da área (para as folhinhas e pedrinhas)
  function naBorda(q, s, fundo) {
    const uv = q < 4 ? ladoUV(q, -0.5 + s, fundura(q, -0.5 + s) - fundo) : entalheUV(q - 4, s, -fundo);
    return uvXY(uv[0], uv[1], SB);
  }
  function desenhaBorda(c, t, q) {
    const d = CHAO[t], r = G.rng(t.charCodeAt(0) * 13 + q * 101), cam = () => areaBorda(c, q, 0);
    const grama = t === 'g' || t === 'f' || t === 'c';
    c.save(); c.translate(0.7, 1); cam(); c.fillStyle = grama ? 'rgba(25,40,12,.22)' : 'rgba(70,45,20,.14)'; c.fill(); c.restore();
    cam(); c.fillStyle = d.base; c.fill();
    dentro(c, cam, () => texturaChao(c, t, 0, r, true));
    if (grama) { // folhinhas que passam da borda
      const n = q < 4 ? 8 : 11;
      for (let i = 0; i < n; i++) {
        const [x, y] = naBorda(q, (i + 0.25 + r() * 0.5) / n, 0.012);
        tufo(c, x, y + 0.5, 2.1 + r() * 1.3, d);
      }
    } else {
      if (t === 'd') for (let i = 0; i < (q < 4 ? 3 : 5); i++) { const [x, y] = naBorda(q, 0.12 + r() * 0.76, 0.025); pedrinha(c, x, y, 0.8 + r() * 0.5, '#a8835a'); }
    }
  }
  function desenhaEspuma(c, q) {
    // água rasa e clara junto da margem
    c.beginPath(); areaBorda(c, q, 0.11, false); areaBorda(c, q, 0, false);
    c.fillStyle = 'rgba(170,230,248,.38)'; c.fill('evenodd');
    c.save(); c.lineCap = 'round';
    linhaBorda(c, q, 0.03); c.setLineDash([4.5, 1.6, 2.5, 1.4]); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2; c.stroke();
    linhaBorda(c, q, 0.085); c.setLineDash([2.5, 3]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.9; c.stroke();
    c.restore();
  }
  const LINHAS_BORDA = COM_BORDA + 'e';
  // Manchas largas de sombra no chão, soltas da grade: cada pedaço desenha todas as que passam por ele,
  // então emendam sem corte de um pedaço para o outro. Uma mancha por célula de 5×5 casas (às vezes nenhuma).
  // A textura da mancha é só um degradê borrado: fica em 1/4 da resolução do chão e o jogo amplia ao carimbar
  const MANCHA_W = 288, MANCHA_H = 144, CEL_M = 5, KM = 0.5;
  G.MANCHA = [MANCHA_W, MANCHA_H, KC / KM];
  G.manchasChao = function (m, x0, y0, x1, y1) {
    let h = 7;
    for (const ch of String(m.id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const cs = [G.grade(x0, y0), G.grade(x1, y0), G.grade(x0, y1), G.grade(x1, y1)];
    const gx = cs.map((q) => q.gx), gy = cs.map((q) => q.gy), out = [];
    const i0 = Math.floor(Math.min(...gx) / CEL_M) - 1, i1 = Math.ceil(Math.max(...gx) / CEL_M) + 1;
    const j0 = Math.floor(Math.min(...gy) / CEL_M) - 1, j1 = Math.ceil(Math.max(...gy) / CEL_M) + 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const r = G.rng(h ^ Math.imul(i, 73856093) ^ Math.imul(j, 19349663));
      if (r() < 0.3) continue;
      const p = G.iso((i + r()) * CEL_M, (j + r()) * CEL_M);
      if (p.x + MANCHA_W / 2 < x0 || p.x - MANCHA_W / 2 > x1 || p.y + MANCHA_H / 2 < y0 || p.y - MANCHA_H / 2 > y1) continue;
      out.push({ x: p.x, y: p.y, a: 0.07 + r() * 0.09, cor: r() < 0.6 ? 0x2d3a1c : 0x3a3020 });
    }
    return out;
  };
  // Quadros de borda que vão por cima da casa (x, y), do tipo mais baixo ao mais alto; null se não tiver
  G.bordasChao = function (m, x, y) {
    const T = G.TIPOS, W = m.W, H = m.H;
    const tipo = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H ? null : T[m.tipo[yy * W + xx]]);
    const eu = tipo(x, y), alt = ALTURA_CHAO[eu];
    if (alt == null) return null;
    const lados = LADOS.map(([dx, dy]) => tipo(x + dx, y + dy));
    const sobe = lados.map((t) => !!t && t !== eu && COM_BORDA.includes(t) && ALTURA_CHAO[t] > alt);
    if (!sobe.some(Boolean)) return null;
    // com os quatro lados do mesmo tipo, a casa fica à mostra (só as bordas dos lados)
    const cercada = sobe.every(Boolean) && lados.every((t) => t === lados[0]);
    const coberto = [false, false, false, false], res = [];
    if (!cercada) ENTALHES.forEach(([a, b], k) => {
      if (sobe[a] && lados[a] === lados[b]) { res.push([ALTURA_CHAO[lados[a]] + 0.5, lados[a], 4 + k]); coberto[a] = coberto[b] = true; }
    });
    lados.forEach((t, k) => { if (sobe[k] && !coberto[k]) res.push([ALTURA_CHAO[t], t, k]); });
    res.sort((p, q) => p[0] - q[0]);
    const out = res.map((p) => p[1] + p[2]);
    // na água a espuma vem antes: a terra de um canto cobre a espuma do outro
    if (eu === 'a') out.unshift(...res.map((p) => 'e' + p[2]));
    return out;
  };

  // ---------- pessoas (herói e NPCs) ----------
  // v0.20.6: corpo com luz e sombra (a luz vem do alto, à esquerda): orelhas, mãos, olhos com brilho, sobrancelhas e boca,
  // cabelo com mechas e brilho, roupa com pregas, botas com cano. As medidas continuam as de antes (cabeça em 20,17 com
  // raio 10, tronco de 10 a 30, mãos em 8,5 e 31,5, pés até 57), para os chapéus e as armas do herói servirem.
  // o: { pele, cabelo, roupa, sombraRoupa, calca, botas, manga, detalhe, saia, capa, capaRasgada, cinto, lenco, emblema,
  //      chapeu, corChapeu, corPena, arma, barba, barbaLonga, cabeloLongo, penteado ('rabo', 'coque' ou 'trancas'),
  //      asas, rosto, corRosto, velho, bravo, cicatriz, olhosAcesos (cor), ombreiras (cor do metal), metal (peito de armadura),
  //      barra (barra bordada da túnica), avental (couro), contas (colar), frascos ([cores]), bolsa (cor) }
  // v0.23.4: herói, moradores e montarias: uma linha só para todos, marrom quente (os monstros com corpo de gente têm a deles)
  const LINHA_GENTE = '#3d251c';
  function comLinhaFina(fn) {
    if (tomLinha) return fn();
    tomLinha = LINHA_GENTE;
    try { return fn(); } finally { tomLinha = null; }
  }
  function pessoa(c, o) { comLinhaFina(() => corpoPessoa(c, o)); }
  function corpoPessoa(c, o) {
    const pele = o.pele || '#f0c6a0', cab = o.cabelo || '#6b3e22';
    const capuz = o.chapeu === 'capuz' || o.chapeu === 'lobo' || o.chapeu === 'coruja';
    if (o.asas) pesAsas(c);
    if (o.arma === 'arco') pesAljava(c);
    if (!capuz) pesCabeloAtras(c, o, cab);
    pesArmaAtras(c, o.arma, o.corArma, o.armaId);
    if (o.capa) pesCapa(c, o.capa, o.capaRasgada);
    pesPernas(c, o);
    pesTronco(c, o, pele);
    pesArmaFrente(c, o.arma, o.corArma);
    if (o.arma !== 'manoplas') pesMaos(c, pele);
    pesCabeca(c, o, pele, cab, capuz);
    pesChapeu(c, o);
    pesRosto(c, o, pele);
  }

  // Asas de penas: as compridas atrás, as pequenas por cima
  function pesAsas(c) {
    for (const sx of [-1, 1]) {
      const claro = sx < 0 ? '#fffdf6' : '#f4f0e8', fundo = sx < 0 ? '#d9d3ea' : '#c9c1dc';
      c.save(); c.translate(20, 31); c.scale(sx, 1);
      for (const [x, y, a, ry] of [[14.4, -5.6, -0.7, 6.4], [12.2, -2.2, -0.42, 6.9], [9.4, 0.4, -0.18, 6.5], [6.6, 1.6, 0.04, 5.5]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        ell(c, 0, 0, 2.4, ry); c.fillStyle = grad(c, -ry, ry, claro, fundo); c.fill();
        c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke();
        c.strokeStyle = 'rgba(150,140,190,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -ry * 0.5); c.lineTo(0, ry * 0.72); c.stroke();
        c.restore();
      }
      const topo = () => { c.beginPath(); c.moveTo(2.5, -3.5); c.quadraticCurveTo(10, -14.4, 18.4, -13.2); c.quadraticCurveTo(17.2, -7, 11.5, -3.6); c.quadraticCurveTo(7, -1.2, 3.4, 4); c.closePath(); };
      topo(); c.fillStyle = radial(c, 8, -9, 13, [[0, '#ffffff'], [0.6, claro], [1, fundo]]); c.fill();
      dentro(c, topo, () => {
        c.strokeStyle = 'rgba(150,140,190,.5)'; c.lineWidth = 0.7;
        for (const [x, y] of [[13.4, -6.6], [9.4, -4], [6, -1]]) { c.beginPath(); c.arc(x, y, 3, 0.2, 2.6); c.stroke(); }
      });
      contorno(c, topo, 1.3);
      c.restore();
    }
  }

  // Aljava nas costas dos arqueiros: aparece por cima do ombro esquerdo, com as penas das flechas
  function pesAljava(c) {
    c.save(); c.translate(9, 27); c.rotate(-0.42);
    for (const [x, cor] of [[-1.7, '#f4efe2'], [0.3, '#c2453b'], [2.2, '#f4efe2']]) {
      c.fillStyle = '#8a6038'; c.fillRect(x - 0.4, -12.4, 0.8, 4);
      c.beginPath(); c.moveTo(x, -16.6); c.lineTo(x + 1.3, -13.9); c.lineTo(x + 1.1, -10.7); c.lineTo(x, -11.7); c.lineTo(x - 1.1, -10.7); c.lineTo(x - 1.3, -13.9); c.closePath();
      pinta(c, cor, 0.9);
    }
    const tubo = () => rr(c, -3.4, -10, 6.8, 22, 2.2);
    tubo(); c.fillStyle = gradX(c, -3.4, 3.4, [[0, '#a2703e'], [0.5, '#7a4d28'], [1, '#553216']]); c.fill();
    dentro(c, tubo, () => {
      c.fillStyle = '#5a3a22'; c.fillRect(-3.4, -10, 6.8, 2.2);
      c.fillStyle = '#d9b048'; c.fillRect(-3.4, -3, 6.8, 1.2);
    });
    contorno(c, tubo, 1.4);
    c.restore();
  }

  // Cabelo que fica atrás da cabeça: solto e comprido, rabo de cavalo ou coque
  function pesCabeloAtras(c, o, cab) {
    const esc = sombreia(cab, 0.3), fio = rgba(sombreia(cab, 0.5), 0.5);
    if (o.penteado === 'rabo') {
      const rabo = () => { c.beginPath(); c.moveTo(25, 6.6); c.quadraticCurveTo(35.8, 4.6, 36.2, 14.4); c.quadraticCurveTo(36.4, 22.4, 32.8, 29); c.quadraticCurveTo(32.8, 22.4, 30.6, 17.6); c.quadraticCurveTo(29.2, 12.6, 25, 11.2); c.closePath(); };
      rabo(); c.fillStyle = gradX(c, 25, 36.4, [[0, cab], [0.55, cab], [1, esc]]); c.fill();
      dentro(c, rabo, () => {
        c.strokeStyle = fio; c.lineWidth = 0.7;
        for (const d of [0, 1.8]) { c.beginPath(); c.moveTo(29 + d, 8); c.quadraticCurveTo(34.4 - d * 0.4, 12, 33 + d * 0.3, 26 - d * 2); c.stroke(); }
        c.strokeStyle = rgba(clareia(cab, 0.45), 0.65); c.lineWidth = 0.9; c.beginPath(); c.moveTo(29.6, 7.4); c.quadraticCurveTo(33.6, 8.6, 34.2, 13); c.stroke();
      });
      contorno(c, rabo, 1.6);
      volume(c, () => ell(c, 27.6, 7.6, 1.7, 2.1), o.detalhe || '#c2453b', [25.9, 5.5, 3.4, 4.2], { lw: 1.1, brilho: 0, baixo: 0 });
    } else if (o.penteado === 'coque') {
      volume(c, () => circ(c, 20, 5.6, 4.4), cab, [15.6, 1.2, 8.8, 8.8], { lw: 1.6, luz: 0.3, sombra: 0.35, brilho: 0, baixo: 0, textura: () => {
        c.strokeStyle = fio; c.lineWidth = 0.7;
        c.beginPath(); c.arc(20, 6.6, 3.2, -2.8, -0.4); c.stroke(); c.beginPath(); c.arc(20, 8.4, 3.4, -2.6, -0.6); c.stroke();
      } });
      c.strokeStyle = rgba(clareia(cab, 0.45), 0.75); c.lineWidth = 0.9; c.beginPath(); c.arc(20, 5.6, 3, -2.6, -1.8); c.stroke();
    } else if (o.cabeloLongo && o.penteado !== 'trancas') {
      const atras = () => { c.beginPath(); c.moveTo(9.4, 12); c.quadraticCurveTo(7.6, 24, 6.4, 33.4); c.quadraticCurveTo(13, 35.4, 20, 33.8); c.quadraticCurveTo(27, 35.4, 33.6, 33.4); c.quadraticCurveTo(32.4, 24, 30.6, 12); c.closePath(); };
      atras(); c.fillStyle = gradX(c, 6.4, 33.6, [[0, sombreia(cab, 0.1)], [0.5, esc], [1, sombreia(cab, 0.42)]]); c.fill();
      dentro(c, atras, () => {
        c.strokeStyle = fio; c.lineWidth = 0.7;
        for (const s of [-1, 1]) { const x = 20 + s * 11.6; c.beginPath(); c.moveTo(x - s, 16); c.quadraticCurveTo(x, 26, x + s * 0.6, 33); c.stroke(); }
      });
      contorno(c, atras, 1.6);
    }
  }

  // Armas que ficam atrás do braço: lança, cajado e arco (a mão é desenhada por cima do cabo)
  // v0.20.7: k é a cor do item que o herói equipou (sem k, a cor de sempre dos moradores); id diz qual cajado é
  function pesArmaAtras(c, arma, k, id) {
    if (arma === 'lanca') {
      traco(c, linhaPts(c, [[34, 56], [34, 9.4]]), 1.9, '#8a6038', 'rgba(255,235,200,.45)');
      c.beginPath(); c.moveTo(33.4, 11); c.quadraticCurveTo(29.8, 13.4, 30.8, 18.4); c.quadraticCurveTo(32, 15, 34.4, 13.6); c.closePath(); pinta(c, '#c2453b', 1);
      const ponta = () => { c.beginPath(); c.moveTo(34, 1.2); c.quadraticCurveTo(37.4, 5.2, 35.5, 9.4); c.lineTo(32.5, 9.4); c.quadraticCurveTo(30.6, 5.2, 34, 1.2); c.closePath(); };
      ponta(); c.fillStyle = gradX(c, 31.4, 36.6, [[0, '#f6f9fc'], [0.47, '#d3dae2'], [0.53, '#a4aeba'], [1, '#7e8896']]); c.fill(); contorno(c, ponta, 1.3);
      rr(c, 32.3, 8.8, 3.4, 2.4, 0.8); pinta(c, '#d9b048', 1);
    }
    if (arma === 'cajado') {
      // v0.20.7: cada cajado do herói tem a ponta do seu ícone (id); os moradores usam o de pedra azul
      const brilho = (x, y, r, cor) => { c.fillStyle = radial(c, x, y, r, [[0, rgba(cor, 0.6)], [1, rgba(cor, 0)]]); circ(c, x, y, r); c.fill(); };
      const aneis = (ys, cor, w = 2.4) => { for (const y of ys) volD(c, () => rr(c, 34 - w / 2, y - 0.75, w, 1.5, 0.6), cor, [34 - w / 2, y - 0.75, w, 1.5], { lw: 0.9, luz: 0.6, brilho: 0.4 }); };
      if (id === 'cajado') {
        // galho torto com a ponta enrolada e duas folhas
        const madeira = '#8a6038';
        ramos(c, [
          [linhaPts(c, [[34, 56], [34.4, 40], [33.6, 26], [34, 15.4]]), 2.1],
          [() => { c.beginPath(); c.moveTo(34, 15.6); c.bezierCurveTo(34.4, 9.2, 28.6, 7.4, 28.7, 11.4); c.bezierCurveTo(28.8, 13.9, 31.7, 14, 31.5, 11.7); }, 2],
        ], madeira, 'rgba(255,230,190,.5)');
        c.fillStyle = rgba(sombreia(madeira, 0.5), 0.7); ell(c, 33.8, 31, 0.55, 0.9); c.fill(); ell(c, 34.2, 48, 0.55, 0.9); c.fill();
        folhaItem(c, 35.1, 15.6, 39.6, 11.8, 1.7, '#6aaa3a', 0.9);
        folhaItem(c, 35, 18.2, 39.2, 20.2, 1.35, '#5a9a32', 0.85);
      } else if (id === 'cajadoCristal') {
        brilho(34, 8.4, 8, '#8fd3ff');
        traco(c, linhaPts(c, [[34, 56], [34, 14]]), 2, '#7a5432', 'rgba(255,230,190,.42)');
        for (const s of [-1, 1]) traco(c, () => { c.beginPath(); c.moveTo(34 + s * 0.8, 14.4); c.quadraticCurveTo(34 + s * 4.2, 12.6, 34 + s * 3, 7.6); }, 1, '#7a5432');
        aneis([15.4], '#c9a13a');
        cristal(c, 34, 13.4, 4.4, 9.6, 0, k || '#8fd3ff', 1.2);
        estrela4(c, 29.6, 4.4, 1.6, '#ffffff');
      } else if (id === 'cajadoCristalPuro') {
        brilho(34, 8, 8.6, '#bfe8ff');
        traco(c, linhaPts(c, [[34, 56], [34, 14]]), 2, '#e2e8f0', 'rgba(255,255,255,.6)');
        aneis([15.2, 30], '#e8c04a');
        cristal(c, 31, 14, 2.6, 5.8, -0.5, '#a8dcff', 1);
        cristal(c, 37, 14, 2.6, 5.8, 0.5, '#a8dcff', 1);
        cristal(c, 34, 13.6, 5, 10.8, 0, k || '#cfeeff', 1.2);
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.7; ell(c, 34, 9.2, 5.2, 1.4); c.stroke();
        estrela4(c, 29.4, 3.8, 1.7, '#ffffff'); estrela4(c, 38.4, 9.4, 1.1, '#ffffff');
      } else if (id === 'cetroArcano') {
        brilho(34, 8.2, 8, '#ffd27a');
        traco(c, linhaPts(c, [[34, 54], [34, 13.6]]), 1.8, '#e8c04a', 'rgba(255,250,210,.6)');
        c.save(); c.translate(34, 0); cabo(c, 35.4, 41.4, 1.15, '#5a3a8a', true); c.restore();
        aneis([14.4, 34.6, 53.4], '#c9a13a');
        const cy = 8.6;
        for (const a of [-Math.PI / 2, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9]) {
          const ca = Math.cos(a), sa = Math.sin(a);
          poli(c, [[34 + ca * 4.2 - sa * 1.1, cy + sa * 4.2 + ca * 1.1], [34 + ca * 6.2, cy + sa * 6.2], [34 + ca * 4.2 + sa * 1.1, cy + sa * 4.2 - ca * 1.1]]); pinta(c, '#e8c04a', 0.9);
        }
        c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 2.5 : 3.1; circ(c, 34, cy, 4); c.stroke();
        c.strokeStyle = '#e8c04a'; c.lineWidth = 1.5; c.stroke();
        c.strokeStyle = 'rgba(255,250,220,.85)'; c.lineWidth = 0.55; c.beginPath(); c.arc(34, cy, 4, Math.PI * 0.7, Math.PI * 1.3); c.stroke();
        joia(c, 34, cy, 2.4, '#9a5ae0');
        estrela4(c, 29.4, 3.6, 1.4, '#ffffff');
      } else if (id === 'cetroCeleste') {
        brilho(34, 8.4, 8, '#a0d8ff');
        traco(c, linhaPts(c, [[34, 54.6], [34, 13.6]]), 1.8, '#e6eef8', 'rgba(255,255,255,.6)');
        aneis([14.4, 33.6, 54], '#e8c04a');
        const cy = 9.2;
        for (const s of [-1, 1]) {
          const fa = () => {
            c.beginPath(); c.moveTo(34 + s * 1.1, cy + 1.4); c.quadraticCurveTo(34 + s * 3.6, cy - 0.5, 34 + s * 5.4, cy - 3.8);
            c.quadraticCurveTo(34 + s * 5.4, cy - 1.3, 34 + s * 4.6, cy - 0.6); c.quadraticCurveTo(34 + s * 4.6, cy + 0.7, 34 + s * 3.5, cy + 1);
            c.quadraticCurveTo(34 + s * 3.1, cy + 2.3, 34 + s * 1.8, cy + 2.4); c.closePath();
          };
          volume(c, fa, '#ffffff', [s > 0 ? 35.1 : 28.6, cy - 3.8, 5.4, 6.2], { luz: 0.2, sombra: 0.3, lw: 1, brilho: 0, baixo: 0 });
        }
        volume(c, () => estrelaN(c, 34, cy, 3.5, 1.5, 5), k || '#8fd3ff', [30.5, cy - 3.5, 7, 7], { luz: 0.6, lw: 1.1, brilho: 0.6, baixo: 0 });
        estrela4(c, 29.6, 3.8, 1.4, '#ffffff'); estrela4(c, 38.6, 12, 1, '#ffffff');
      } else {
        traco(c, linhaPts(c, [[34, 56], [34, 13.4]]), 2, '#7a5232', 'rgba(255,230,190,.42)');
        c.fillStyle = '#5a3a22'; c.fillRect(33, 27, 2, 0.9); c.fillRect(33, 51, 2, 0.9);
        for (const s of [-1, 1]) traco(c, () => { c.beginPath(); c.moveTo(34, 14.6); c.quadraticCurveTo(34 + s * 4.6, 13.6, 34 + s * 3.8, 7.2); }, 1.1, '#7a5232');
        const pedra = k || '#6cc4f4';
        c.fillStyle = radial(c, 34, 9.6, 7.4, [[0, k ? rgba(clareia(k, 0.4), 0.6) : 'rgba(170,225,255,.6)'], [1, k ? rgba(clareia(k, 0.4), 0) : 'rgba(170,225,255,0)']]); circ(c, 34, 9.6, 7.4); c.fill();
        volume(c, () => circ(c, 34, 9.6, 3.4), pedra, [30.6, 6.2, 6.8, 6.8], { lw: 1.4, luz: 0.65, sombra: 0.3, brilho: 0, baixo: 0 });
        c.fillStyle = '#fff'; circ(c, 32.9, 8.5, 1); c.fill();
        estrela4(c, 37.4, 5.8, 1.8, '#ffffff');
      }
    }
    if (arma === 'arco') {
      c.strokeStyle = 'rgba(250,246,234,.95)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(31, 27.8); c.lineTo(31, 55.4); c.stroke();
      const vara = () => { c.beginPath(); c.moveTo(29.6, 26.4); c.quadraticCurveTo(31.2, 26.6, 31.1, 27.9); c.quadraticCurveTo(37.6, 33.4, 34.8, 41.6); c.quadraticCurveTo(37.6, 49.8, 31.1, 55.3); c.quadraticCurveTo(31.2, 56.6, 29.6, 56.8); };
      traco(c, vara, 2, k || '#a8743e', 'rgba(255,236,196,.5)');
    }
  }

  function pesCapa(c, capa, rasgada) {
    const forma = () => {
      c.beginPath(); c.moveTo(11, 27); c.lineTo(29, 27); c.quadraticCurveTo(31.4, 38, 32.6, 51.6);
      if (rasgada) for (const [x, y] of [[30.4, 54.4], [28.6, 50.8], [26.4, 55], [24.2, 51.2], [21.8, 54.6], [19.6, 50.6], [17.2, 55.2], [15, 51], [12.6, 54.4], [10.4, 50.8]]) c.lineTo(x, y);
      else { c.quadraticCurveTo(29.4, 53.6, 26.2, 52.4); c.quadraticCurveTo(23, 54, 20, 52.6); c.quadraticCurveTo(17, 54, 13.8, 52.4); c.quadraticCurveTo(10.6, 53.6, 7.4, 51.6); }
      c.lineTo(7.4, 51.6); c.quadraticCurveTo(8.6, 38, 11, 27); c.closePath();
    };
    forma(); c.fillStyle = gradX(c, 7.4, 32.6, [[0, clareia(capa, 0.14)], [0.2, capa], [0.5, sombreia(capa, 0.4)], [0.82, sombreia(capa, 0.2)], [1, sombreia(capa, 0.32)]]); c.fill();
    dentro(c, forma, () => {
      c.strokeStyle = rgba(sombreia(capa, 0.55), 0.5); c.lineWidth = 0.9;
      for (const [x0, x1] of [[11.4, 10], [28.6, 30]]) { c.beginPath(); c.moveTo(x0, 36); c.quadraticCurveTo(x0 - 0.3, 45, x1, 54); c.stroke(); }
      c.fillStyle = grad(c, 47, 55, 'rgba(31,24,56,0)', 'rgba(31,24,56,.22)'); c.fillRect(6, 47, 28, 8);
    });
    borda(c, forma, 0.9, 0, 'rgba(255,255,235,.32)', 1);
    contorno(c, forma, 1.8);
  }

  // Pernas com calça e botas de cano, ou saia comprida com pregas e os sapatos aparecendo embaixo
  function pesPernas(c, o) {
    const bota = o.botas || '#4e3424';
    if (o.saia) {
      for (const x of [12, 21]) {
        const s = () => rr(c, x, 52.4, 7, 4.8, 2.3);
        s(); c.fillStyle = grad(c, 52.4, 57.2, clareia(bota, 0.2), sombreia(bota, 0.3)); c.fill(); contorno(c, s, 1.6);
        c.fillStyle = 'rgba(255,255,255,.28)'; ell(c, x + 2.4, 55.6, 1.4, 0.6); c.fill();
      }
      const roupa = o.roupa, rs = o.sombraRoupa || sombreia(roupa, 0.2);
      const saia = () => { c.beginPath(); c.moveTo(11, 38); c.lineTo(29, 38); c.quadraticCurveTo(30.6, 46, 32.4, 53.4); c.quadraticCurveTo(26.4, 55.6, 20, 54.6); c.quadraticCurveTo(13.6, 55.6, 7.6, 53.4); c.quadraticCurveTo(9.4, 46, 11, 38); c.closePath(); };
      saia(); c.fillStyle = gradX(c, 7.6, 32.4, [[0, clareia(roupa, 0.16)], [0.42, roupa], [0.6, rs], [1, sombreia(rs, 0.22)]]); c.fill();
      dentro(c, saia, () => {
        for (const [x0, x1] of [[15, 13.4], [20, 20], [25, 26.6]]) {
          c.strokeStyle = rgba(sombreia(rs, 0.4), 0.45); c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0, 47); c.quadraticCurveTo(x0 + (x1 - x0) * 0.25, 51, x1, 56); c.stroke();
          c.strokeStyle = 'rgba(255,255,235,.22)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0 - 1.1, 47.5); c.quadraticCurveTo(x0 - 1.1 + (x1 - x0) * 0.25, 51, x1 - 1.2, 56); c.stroke();
        }
        c.strokeStyle = rgba(sombreia(rs, 0.3), 0.5); c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(7.6, 53.4); c.quadraticCurveTo(13.6, 55.6, 20, 54.6); c.quadraticCurveTo(26.4, 55.6, 32.4, 53.4); c.stroke();
        // v0.20.7: barra bordada na beirada da túnica (magos e sacerdotes)
        if (o.barra) {
          const b = o.barra, beira = (dy) => { c.moveTo(6, 53.4 - dy); c.quadraticCurveTo(13.6, 55.6 - dy, 20, 54.6 - dy); c.quadraticCurveTo(26.4, 55.6 - dy, 34, 53.4 - dy); };
          c.beginPath(); beira(3.4); c.lineTo(34, 58); c.lineTo(6, 58); c.closePath();
          c.fillStyle = grad(c, 50, 55.6, clareia(b, 0.3), sombreia(b, 0.3)); c.fill();
          c.strokeStyle = 'rgba(42,29,21,.85)'; c.lineWidth = 0.8; c.beginPath(); beira(3.4); c.stroke();
          c.strokeStyle = rgba(clareia(b, 0.65), 0.85); c.lineWidth = 0.45; c.beginPath(); beira(2.9); c.stroke();
          c.fillStyle = rgba(sombreia(b, 0.5), 0.75);
          for (const [x, y] of [[10.6, 52.4], [15.3, 53.1], [20, 52.8], [24.7, 53.1], [29.4, 52.4]]) { poli(c, [[x, y - 0.95], [x + 0.85, y], [x, y + 0.95], [x - 0.85, y]]); c.fill(); }
        }
      });
      borda(c, saia, 0.9, 0, 'rgba(255,255,235,.3)', 1);
      contorno(c, saia, 1.8);
      return;
    }
    const calca = o.calca || '#4a3423';
    for (const [x, esq] of [[13.5, true], [21, false]]) {
      const perna = () => rr(c, x, 44, 5.5, 10.4, 2);
      perna(); c.fillStyle = gradX(c, x, x + 5.5, esq ? [[0, clareia(calca, 0.18)], [1, sombreia(calca, 0.1)]] : [[0, calca], [1, sombreia(calca, 0.32)]]); c.fill();
      contorno(c, perna, 1.8);
    }
    for (const [x, esq] of [[12, true], [20.5, false]]) {
      const pe = () => rr(c, x, 52.2, 8.2, 4.8, 2.2), cano = () => rr(c, x + 0.4, 50.4, 7.2, 4, 1.4);
      pe(); c.fillStyle = grad(c, 52.2, 57, esq ? clareia(bota, 0.14) : bota, sombreia(bota, 0.36)); c.fill();
      c.fillStyle = 'rgba(20,12,8,.45)'; rr(c, x + 0.6, 55.9, 7, 1.1, 0.55); c.fill();
      contorno(c, pe, 1.7);
      c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, x + 2.6, 55.2, 1.5, 0.6); c.fill();
      cano(); c.fillStyle = grad(c, 50.4, 54.4, clareia(bota, esq ? 0.3 : 0.18), sombreia(bota, 0.1)); c.fill(); contorno(c, cano, 1.3);
    }
  }

  // Braços, tronco com a sombra da cabeça, cinto com fivela, gola, lenço, medalha e ombreiras
  function pesTronco(c, o, pele) {
    const roupa = o.roupa, rs = o.sombraRoupa || sombreia(roupa, 0.2), manga = o.manga || pele;
    const temManga = !!o.manga && o.manga !== pele, metalBraco = temManga && !!o.ombreiras;
    for (const [x, esq] of [[5.5, true], [28.5, false]]) {
      const braco = () => rr(c, x, 30, 6, 13, 3);
      braco();
      c.fillStyle = gradX(c, x, x + 6, esq
        ? [[0, clareia(manga, metalBraco ? 0.45 : 0.2)], [0.55, manga], [1, sombreia(manga, 0.18)]]
        : [[0, clareia(manga, metalBraco ? 0.22 : 0.05)], [0.5, manga], [1, sombreia(manga, 0.34)]]);
      c.fill();
      if (temManga) {
        c.beginPath(); c.moveTo(x, 39.4); c.lineTo(x + 6, 39.4); c.lineTo(x + 6, 40); c.arc(x + 3, 40, 3, 0, Math.PI); c.closePath();
        c.fillStyle = sombreia(manga, 0.2); c.fill();
        c.fillStyle = rgba(clareia(manga, 0.45), 0.55); c.fillRect(x + 0.2, 39.4, 5.6, 0.7);
      }
      if (metalBraco) { c.strokeStyle = rgba(sombreia(manga, 0.45), 0.55); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + 0.2, 35.4); c.lineTo(x + 5.8, 35.4); c.stroke(); }
      contorno(c, braco, 1.8);
    }
    const tronco = () => rr(c, 10, 28, 20, 19, 5);
    tronco();
    c.fillStyle = gradX(c, 10, 30, o.metal
      ? [[0, clareia(roupa, 0.45)], [0.2, clareia(roupa, 0.15)], [0.48, roupa], [0.64, sombreia(roupa, 0.22)], [0.78, clareia(roupa, 0.06)], [1, sombreia(roupa, 0.34)]]
      : [[0, clareia(roupa, 0.16)], [0.4, roupa], [0.6, rs], [1, sombreia(rs, 0.2)]]);
    c.fill();
    dentro(c, tronco, () => {
      c.fillStyle = radial(c, 20.4, 27.4, 9, [[0, 'rgba(31,24,56,.32)'], [1, 'rgba(31,24,56,0)']]); c.fillRect(10, 27, 20, 9);
      if (o.metal) {
        c.strokeStyle = rgba(sombreia(roupa, 0.5), 0.55); c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(20, 31); c.lineTo(20, 39); c.stroke();
        c.beginPath(); c.moveTo(10, 44.4); c.quadraticCurveTo(20, 46.4, 30, 44.4); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(19.1, 31.6); c.lineTo(19.1, 38.4); c.stroke();
      } else {
        c.strokeStyle = rgba(sombreia(rs, 0.4), 0.45); c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(13.4, 43.4); c.quadraticCurveTo(14.4, 45, 14, 47); c.stroke();
        c.beginPath(); c.moveTo(26, 43.2); c.quadraticCurveTo(25.2, 45, 25.8, 47); c.stroke();
      }
      c.fillStyle = grad(c, 41, 47, 'rgba(31,24,56,0)', 'rgba(31,24,56,.16)'); c.fillRect(10, 41, 20, 6);
      if (o.cinto !== false) {
        const cor = o.cinto || '#7a4d28';
        c.fillStyle = grad(c, 39.3, 42.7, clareia(cor, 0.2), sombreia(cor, 0.28)); c.fillRect(10, 39.3, 20, 3.4);
        c.fillStyle = 'rgba(255,255,235,.32)'; c.fillRect(10, 39.6, 20, 0.6);
        c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(10, 39.3); c.lineTo(30, 39.3); c.moveTo(10, 42.7); c.lineTo(30, 42.7); c.stroke();
      }
    });
    borda(c, tronco, 1, 1.2, 'rgba(255,255,235,.34)', 1);
    contorno(c, tronco, 1.9);
    if (o.cinto !== false) {
      const fivela = () => rr(c, 18.1, 38.7, 3.8, 4.6, 0.9);
      fivela(); c.fillStyle = grad(c, 38.7, 43.3, '#fbe29a', '#b08024'); c.fill(); contorno(c, fivela, 1);
      c.fillStyle = sombreia(o.cinto || '#7a4d28', 0.15); rr(c, 19.2, 39.9, 1.6, 2.2, 0.4); c.fill();
    }
    // v0.20.7: frascos pendurados no cinto (alquimistas), bolsa de moedas (feirante) e avental de couro (forjadores)
    if (o.frascos) o.frascos.forEach((cor, i) => {
      const x = 12 + i * 2.9, y = 42.4;
      const fr = () => { c.beginPath(); c.arc(x, y + 2.8, 1.6, -1.2, Math.PI + 1.2); c.lineTo(x - 0.6, y + 0.5); c.lineTo(x + 0.6, y + 0.5); c.closePath(); };
      fr(); c.fillStyle = 'rgba(225,240,255,.75)'; c.fill();
      dentro(c, fr, () => {
        c.fillStyle = grad(c, y + 2.2, y + 4.4, clareia(cor, 0.25), sombreia(cor, 0.3)); c.fillRect(x - 2, y + 2.3, 4, 3);
        c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, x - 0.6, y + 2.2, 0.4, 0.7); c.fill();
      });
      contorno(c, fr, 0.8);
      volume(c, () => rr(c, x - 0.75, y - 0.4, 1.5, 1.1, 0.35), '#a87a4a', [x - 0.75, y - 0.4, 1.5, 1.1], { lw: 0.6, brilho: 0, baixo: 0 });
    });
    if (o.bolsa) {
      const b = o.bolsa;
      const fb = () => { c.beginPath(); c.moveTo(12.8, 42.6); c.quadraticCurveTo(10.6, 46.4, 13.2, 48); c.quadraticCurveTo(15.2, 48.9, 17.2, 48); c.quadraticCurveTo(19.6, 46.4, 17.4, 42.6); c.closePath(); };
      volume(c, fb, b, [10.6, 42.6, 9, 6.3], { lw: 1.2, luz: 0.35, sombra: 0.45, brilho: 0.6, baixo: 0.2 });
      c.strokeStyle = corLinha(); c.lineWidth = espessura(1.6); c.beginPath(); c.moveTo(12.6, 43.4); c.quadraticCurveTo(15.1, 44.4, 17.6, 43.4); c.stroke();
      c.strokeStyle = '#e8c04a'; c.lineWidth = 0.7; c.stroke();
      joia(c, 15.1, 46, 1.15, '#e8c04a');
    }
    if (o.avental) {
      const a = o.avental;
      for (const [x0, x1] of [[15.8, 14.4], [24.2, 25.6]]) traco(c, linhaPts(c, [[x0, 31.6], [x1, 27.4]]), 0.9, sombreia(a, 0.15));
      const fa = () => { c.beginPath(); c.moveTo(15.2, 31); c.lineTo(24.8, 31); c.quadraticCurveTo(25, 36, 26.4, 41.4); c.quadraticCurveTo(27.4, 46, 27.2, 50.4); c.quadraticCurveTo(20, 51.8, 12.8, 50.4); c.quadraticCurveTo(12.6, 46, 13.6, 41.4); c.quadraticCurveTo(15, 36, 15.2, 31); c.closePath(); };
      volume(c, fa, a, [12.6, 31, 14.8, 20.6], { lw: 1.5, luz: 0.3, sombra: 0.42, brilho: 0.8, textura: () => {
        c.setLineDash([0.8, 0.7]); c.strokeStyle = rgba(clareia(a, 0.5), 0.7); c.lineWidth = 0.45;
        c.beginPath(); c.moveTo(16.2, 32); c.lineTo(23.8, 32); c.quadraticCurveTo(24, 36.6, 25.4, 41.6); c.quadraticCurveTo(26.4, 46, 26.2, 49.4); c.quadraticCurveTo(20, 50.7, 13.8, 49.4); c.quadraticCurveTo(13.6, 46, 14.6, 41.6); c.quadraticCurveTo(16, 36.6, 16.2, 32); c.closePath(); c.stroke();
        c.fillStyle = rgba(sombreia(a, 0.4), 0.55); rr(c, 16.4, 43.4, 7.2, 4.4, 1); c.fill(); c.stroke();
        c.setLineDash([]);
        c.fillStyle = 'rgba(31,24,56,.28)'; ell(c, 22.4, 36.4, 1.4, 0.9); c.fill(); ell(c, 17.4, 39.6, 0.9, 0.6); c.fill();
      } });
      for (const x of [15.8, 24.2]) joia(c, x, 31.9, 0.6, '#cfd5dc');
    }
    if (o.detalhe) {
      c.fillStyle = 'rgba(31,24,56,.24)'; rr(c, 11, 27.6, 18, 4.4, 2.2); c.fill();
      const gola = () => rr(c, 10.5, 25.5, 19, 5, 2.5);
      gola(); c.fillStyle = grad(c, 25.5, 30.5, clareia(o.detalhe, 0.32), sombreia(o.detalhe, 0.2)); c.fill();
      contorno(c, gola, 1.6);
    }
    // v0.20.7: colar de contas (monges)
    if (o.contas) {
      for (let i = 0; i <= 12; i++) { if (i !== 6) { const t = i / 12; joia(c, 20 - 6.2 * Math.cos(Math.PI * t), 28.4 + 7.4 * Math.sin(Math.PI * t), 0.9, o.contas); } }
      poli(c, [[20, 36.6], [21.1, 40.4], [18.9, 40.4]]); pinta(c, '#c2453b', 0.8);
      joia(c, 20, 35.8, 1.5, o.contas);
    }
    if (o.lenco) {
      const cor = o.detalhe || '#c2453b';
      const p1 = () => { c.beginPath(); c.moveTo(24.2, 29.6); c.quadraticCurveTo(23.2, 34.2, 24, 38.8); c.lineTo(25.5, 37.4); c.lineTo(26.9, 39); c.quadraticCurveTo(27.6, 34, 27, 29.6); c.closePath(); };
      const p2 = () => { c.beginPath(); c.moveTo(26.6, 29.4); c.quadraticCurveTo(29, 32.4, 29.6, 36.2); c.lineTo(28.2, 35.6); c.quadraticCurveTo(27.4, 32.6, 25.8, 30.6); c.closePath(); };
      for (const f of [p2, p1]) { f(); c.fillStyle = grad(c, 29.4, 39, clareia(cor, 0.2), sombreia(cor, 0.28)); c.fill(); contorno(c, f, 1.2); }
      volume(c, () => ell(c, 25.8, 29.4, 2.2, 1.9), cor, [23.6, 27.5, 4.4, 3.8], { lw: 1.2, brilho: 0, baixo: 0, luz: 0.4 });
    }
    if (o.emblema) {
      volume(c, () => circ(c, 16, 34, 2.7), o.emblema, [13.3, 31.3, 5.4, 5.4], { lw: 1.2, luz: 0.55, sombra: 0.35, brilho: 0, baixo: 0 });
      c.strokeStyle = rgba(sombreia(o.emblema, 0.45), 0.6); c.lineWidth = 0.6; circ(c, 16, 34, 1.5); c.stroke();
      c.fillStyle = '#fff'; circ(c, 15.1, 33.1, 0.6); c.fill();
    }
    if (o.ombreiras) {
      const m = o.ombreiras;
      for (const [x, esq] of [[8.4, true], [31.6, false]]) {
        const forma = () => { c.beginPath(); c.moveTo(x - 4.6, 33.6); c.quadraticCurveTo(x - 4.8, 27.4, x, 27.2); c.quadraticCurveTo(x + 4.8, 27.4, x + 4.6, 33.6); c.quadraticCurveTo(x, 35, x - 4.6, 33.6); c.closePath(); };
        forma(); c.fillStyle = radial(c, x - 1.6, 28.8, 6.6, [[0, clareia(m, esq ? 0.6 : 0.38)], [0.5, m], [1, sombreia(m, 0.42)]]); c.fill();
        c.strokeStyle = rgba(sombreia(m, 0.5), 0.6); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x - 4.3, 31.5); c.quadraticCurveTo(x, 32.8, x + 4.3, 31.5); c.stroke();
        contorno(c, forma, 1.5);
        c.fillStyle = 'rgba(255,255,255,.65)'; ell(c, x - 1.6, 29.3, 1.3, 0.7); c.fill();
      }
    }
  }

  // Armas na frente do corpo. A mão direita fica em (31,5; 43,6) e a esquerda em (8,5; 43,6): o cabo passa por elas.
  function pesArmaFrente(c, arma, k) {
    // v0.20.7: com k (a cor do item do herói) a lâmina, a cabeça da maça ou do martelo, a capa do livro e a manopla ganham a cor dele
    const aco = (x0, x1) => gradX(c, x0, x1, k ? [[0, clareia(k, 0.62)], [0.46, clareia(k, 0.12)], [0.54, sombreia(k, 0.18)], [1, sombreia(k, 0.42)]] : [[0, '#f6f9fc'], [0.46, '#d3dae2'], [0.54, '#a4aeba'], [1, '#808a98']]);
    const ouro = (y0, y1) => grad(c, y0, y1, '#fbe39a', '#b07e22');
    if (arma === 'espada') {
      c.save(); c.translate(31.6, 43.6); c.rotate(-0.5);
      const lam = () => { c.beginPath(); c.moveTo(-1.7, -3.8); c.lineTo(-1.7, -18.6); c.lineTo(0.05, -21.8); c.lineTo(1.8, -18.6); c.lineTo(1.8, -3.8); c.closePath(); };
      lam(); c.fillStyle = aco(-1.7, 1.8); c.fill();
      c.strokeStyle = 'rgba(70,80,100,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0.05, -5); c.lineTo(0.05, -17.4); c.stroke();
      contorno(c, lam, 1.3);
      rr(c, -1.1, -2, 2.3, 5, 0.8); pinta(c, '#6a3e24', 1);
      const cruz = () => rr(c, -4.6, -4.6, 9.3, 2.6, 1.2);
      cruz(); c.fillStyle = ouro(-4.6, -2); c.fill(); contorno(c, cruz, 1.1);
      volume(c, () => circ(c, 0.05, 4.2, 1.5), '#e8c04a', [-1.45, 2.7, 3, 3], { lw: 1, brilho: 0, baixo: 0, luz: 0.5 });
      c.restore();
      estrela4(c, 24.9, 31.3, 2, 'rgba(255,255,255,.95)');
    }
    if (arma === 'montante') {
      c.save(); c.translate(31.6, 43.6); c.rotate(-0.55);
      const lam = () => { c.beginPath(); c.moveTo(-2.5, -5.2); c.lineTo(-2.5, -30.4); c.lineTo(0, -35); c.lineTo(2.5, -30.4); c.lineTo(2.5, -5.2); c.closePath(); };
      lam(); c.fillStyle = aco(-2.5, 2.5); c.fill();
      c.fillStyle = 'rgba(80,90,112,.45)'; c.fillRect(-0.55, -29, 1.1, 22.6);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-1.6, -29, 0.6, 22.6);
      contorno(c, lam, 1.5);
      rr(c, -1.3, -3.4, 2.6, 7.6, 0.8); pinta(c, '#5a3a22', 1);
      const cruz = () => rr(c, -6.8, -6.6, 13.6, 2.8, 1.3);
      cruz(); c.fillStyle = ouro(-6.6, -3.8); c.fill(); contorno(c, cruz, 1.2);
      for (const s of [-1, 1]) volume(c, () => circ(c, s * 6.8, -5.2, 1.4), '#e8c04a', [s * 6.8 - 1.4, -6.6, 2.8, 2.8], { lw: 1, brilho: 0, baixo: 0, luz: 0.5 });
      volume(c, () => circ(c, 0, 5.4, 1.9), '#c2453b', [-1.9, 3.5, 3.8, 3.8], { lw: 1.1, brilho: 0, baixo: 0, luz: 0.55 });
      c.restore();
    }
    if (arma === 'machado') {
      c.save(); c.translate(31.4, 43.6);
      const haste = () => rr(c, -1.4, -21.6, 2.8, 26.4, 1.2);
      haste(); c.fillStyle = gradX(c, -1.4, 1.4, [[0, '#b07a48'], [1, '#6a4426']]); c.fill(); contorno(c, haste, 1.3);
      rr(c, -3.8, -20.2, 2.8, 4.6, 0.8); pinta(c, '#8a94a2', 1.1);
      const lam = () => { c.beginPath(); c.moveTo(1.1, -20.8); c.quadraticCurveTo(4, -21.2, 6.4, -24.6); c.quadraticCurveTo(8.8, -17.6, 6.4, -10.6); c.quadraticCurveTo(4, -14.2, 1.1, -14.6); c.closePath(); };
      lam(); c.fillStyle = gradX(c, 1, 8, k ? [[0, sombreia(k, 0.32)], [0.55, k], [1, clareia(k, 0.62)]] : [[0, '#8e98a6'], [0.55, '#c9d1db'], [1, '#f2f6fa']]); c.fill(); contorno(c, lam, 1.3);
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(6.3, -23); c.quadraticCurveTo(8, -17.6, 6.3, -12.2); c.stroke();
      rr(c, -1.9, -21.6, 3.8, 1.8, 0.6); pinta(c, '#5a5a66', 0.9);
      c.restore();
    }
    if (arma === 'maca') {
      c.save(); c.translate(31.6, 43.6); c.rotate(0.1);
      const haste = () => rr(c, -1.2, -12.6, 2.4, 17, 1);
      haste(); c.fillStyle = gradX(c, -1.2, 1.2, [[0, '#8a6038'], [1, '#4e3220']]); c.fill(); contorno(c, haste, 1.2);
      volume(c, () => circ(c, 0, 4.8, 1.3), '#e8c04a', [-1.3, 3.5, 2.6, 2.6], { lw: 1, brilho: 0, baixo: 0 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.26, luz = -0.6 * Math.sin(a) + 0.8 * Math.cos(a) > 0;
        c.save(); c.translate(0, -16.4); c.rotate(a);
        poli(c, [[-1.2, -2.8], [0, -5.6], [1.2, -2.8]]); pinta(c, luz ? (k ? clareia(k, 0.35) : '#d6dde5') : (k ? sombreia(k, 0.3) : '#87919f'), 1);
        c.restore();
      }
      volume(c, () => circ(c, 0, -16.4, 3.4), k || '#b2bcc8', [-3.4, -19.8, 6.8, 6.8], { lw: 1.3, luz: 0.6, sombra: 0.45, brilho: 0 });
      const anel = () => rr(c, -2.4, -13.6, 4.8, 2.2, 0.8);
      anel(); c.fillStyle = ouro(-13.6, -11.4); c.fill(); contorno(c, anel, 1);
      c.restore();
    }
    if (arma === 'martelo') {
      c.save(); c.translate(31.6, 43.6); c.rotate(0.04);
      const haste = () => rr(c, -1.3, -12.4, 2.6, 17, 1);
      haste(); c.fillStyle = gradX(c, -1.3, 1.3, [[0, '#a87244'], [1, '#5e3c22']]); c.fill(); contorno(c, haste, 1.2);
      const bloco = () => rr(c, -6.2, -18.8, 12.4, 7.6, 1.4);
      bloco(); c.fillStyle = k ? grad(c, -18.8, -11.2, clareia(k, 0.5), sombreia(k, 0.4)) : grad(c, -18.8, -11.2, '#dce2e8', '#6e7884'); c.fill();
      dentro(c, bloco, () => {
        c.fillStyle = 'rgba(31,24,56,.25)'; c.fillRect(-6.4, -19, 2, 8); c.fillRect(4.4, -19, 2, 8);
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-4, -17.6, 8, 1);
      });
      contorno(c, bloco, 1.4);
      c.restore();
    }
    if (arma === 'picareta') {
      c.save(); c.translate(31.4, 43.6); c.rotate(0.05);
      const haste = () => rr(c, -1.3, -16.4, 2.6, 21, 1.1);
      haste(); c.fillStyle = gradX(c, -1.3, 1.3, [[0, '#a87244'], [1, '#5e3c22']]); c.fill(); contorno(c, haste, 1.2);
      const ferro = () => { c.beginPath(); c.moveTo(-6.6, -12.6); c.quadraticCurveTo(-3, -19.4, 0, -19.2); c.quadraticCurveTo(3, -19.4, 6.6, -12.6); c.quadraticCurveTo(3, -15.4, 0, -15.6); c.quadraticCurveTo(-3, -15.4, -6.6, -12.6); c.closePath(); };
      ferro(); c.fillStyle = grad(c, -19.4, -12.6, '#e2e8ee', '#77818f'); c.fill(); contorno(c, ferro, 1.3);
      rr(c, -1.9, -18.6, 3.8, 3, 0.8); pinta(c, '#5a5a66', 0.9);
      c.restore();
    }
    if (arma === 'faca') {
      c.save(); c.translate(31.6, 43.6); c.rotate(-0.4);
      const lam = () => { c.beginPath(); c.moveTo(-1.3, -2.8); c.lineTo(-1.3, -10); c.quadraticCurveTo(0.2, -12.6, 1.5, -12.2); c.lineTo(1.5, -2.8); c.closePath(); };
      lam(); c.fillStyle = aco(-1.3, 1.5); c.fill(); contorno(c, lam, 1.2);
      rr(c, -2.6, -3.6, 5.4, 1.8, 0.7); pinta(c, '#8a5a34', 1);
      rr(c, -1, -1.8, 2.2, 4.8, 0.8); pinta(c, '#7a4d28', 1);
      c.restore();
    }
    if (arma === 'adagas') {
      for (const [x, ang] of [[31.6, -0.35], [8.4, 0.35]]) {
        c.save(); c.translate(x, 43.6); c.rotate(ang);
        const lam = () => { c.beginPath(); c.moveTo(-1.4, -3.2); c.quadraticCurveTo(-1.8, -10, 0, -14.4); c.quadraticCurveTo(1.8, -10, 1.4, -3.2); c.closePath(); };
        lam(); c.fillStyle = aco(-1.6, 1.6); c.fill();
        c.strokeStyle = 'rgba(70,80,100,.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -12.4); c.stroke();
        contorno(c, lam, 1.2);
        const cruz = () => rr(c, -3.2, -4, 6.4, 2, 0.9);
        cruz(); c.fillStyle = grad(c, -4, -2, '#b04050', '#5e1e2a'); c.fill(); contorno(c, cruz, 1);
        rr(c, -1, -2, 2, 4.6, 0.7); pinta(c, '#3a2a2a', 0.9);
        c.restore();
      }
    }
    if (arma === 'katar') {
      for (const [x, ang] of [[31.6, -0.15], [8.4, 0.15]]) {
        c.save(); c.translate(x, 43.6); c.rotate(ang);
        for (const s of [-1, 1]) { rr(c, s * 2.9 - 0.7, -3.4, 1.4, 7.4, 0.6); pinta(c, '#7a2f3a', 0.9); }
        const lam = () => { c.beginPath(); c.moveTo(-2.8, -3); c.quadraticCurveTo(-1.6, -11, 0, -18); c.quadraticCurveTo(1.6, -11, 2.8, -3); c.closePath(); };
        lam(); c.fillStyle = aco(-2.8, 2.8); c.fill();
        c.strokeStyle = 'rgba(70,80,100,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -15.6); c.stroke();
        contorno(c, lam, 1.3);
        const base = () => rr(c, -3.6, -4.2, 7.2, 2.4, 0.9);
        base(); c.fillStyle = grad(c, -4.2, -1.8, '#c04a5a', '#5e1e2a'); c.fill(); contorno(c, base, 1);
        c.restore();
      }
    }
    if (arma === 'livro') {
      c.save(); c.translate(34.4, 39.4); c.rotate(0.06);
      rr(c, -3.6, -5.6, 8, 11.6, 1); pinta(c, '#f4ecd8', 1.1);
      c.strokeStyle = 'rgba(150,120,80,.55)'; c.lineWidth = 0.4;
      for (const d of [1.2, 2.4]) { c.beginPath(); c.moveTo(4.4 - d * 0.35, -4.6); c.lineTo(4.4 - d * 0.35, 5); c.stroke(); }
      const tampa = () => rr(c, -4.4, -6.2, 8, 11.6, 1.3);
      tampa(); c.fillStyle = gradX(c, -4.4, 3.6, k ? [[0, clareia(k, 0.2)], [0.5, k], [1, sombreia(k, 0.3)]] : [[0, '#5a9a74'], [0.5, '#3f7a5a'], [1, '#2c5a42']]); c.fill();
      dentro(c, tampa, () => { c.fillStyle = 'rgba(20,40,30,.4)'; c.fillRect(-4.4, -6.2, 1.6, 11.6); });
      contorno(c, tampa, 1.4);
      c.fillStyle = '#e8c04a'; for (const y of [-5.6, 4]) c.fillRect(1.8, y, 1.8, 1.4);
      volume(c, () => circ(c, 0.2, -0.3, 1.9), '#e8c04a', [-1.7, -2.2, 3.8, 3.8], { lw: 1, brilho: 0, baixo: 0, luz: 0.5 });
      c.fillStyle = '#c2453b'; poli(c, [[-0.6, 5.2], [0.6, 5.2], [0.6, 8.6], [0, 7.8], [-0.6, 8.6]]); c.fill();
      c.restore();
    }
    if (arma === 'manoplas') {
      for (const x of [8.5, 31.5]) {
        const punho = () => rr(c, x - 4, 39.2, 8, 7.6, 2.6);
        punho(); c.fillStyle = radial(c, x - 1.6, 40.6, 8, k ? [[0, clareia(k, 0.55)], [0.45, k], [1, sombreia(k, 0.42)]] : [[0, '#ffe9a8'], [0.45, '#e8b040'], [1, '#9a6a1c']]); c.fill();
        dentro(c, punho, () => { c.fillStyle = 'rgba(90,50,10,.35)'; c.fillRect(x - 4, 44.6, 8, 2.4); });
        contorno(c, punho, 1.5);
        for (const dx of [-2.4, 0, 2.4]) volume(c, () => circ(c, x + dx, 40.9, 1.05), k ? clareia(k, 0.6) : '#fff0b0', [x + dx - 1.05, 39.85, 2.1, 2.1], { lw: 0.8, brilho: 0, baixo: 0, luz: 0.5 });
      }
    }
  }

  function pesMaos(c, pele) {
    for (const x of [8.5, 31.5]) {
      const mao = () => circ(c, x, 43.6, 2.5);
      mao(); c.fillStyle = radial(c, x - 0.9, 42.6, 3.8, [[0, clareia(pele, 0.28)], [0.55, pele], [1, sombreia(pele, 0.25)]]); c.fill();
      contorno(c, mao, 1.4);
    }
  }

  // Orelhas, cabeça, cabelo da frente (ou capuz) e sobrancelhas
  function pesCabeca(c, o, pele, cab, capuz) {
    for (const x of [10.2, 29.8]) {
      const orelha = () => ell(c, x, 19.8, 2.1, 2.8);
      orelha(); c.fillStyle = x < 20 ? clareia(pele, 0.08) : sombreia(pele, 0.14); c.fill();
      c.fillStyle = rgba(sombreia(pele, 0.45), 0.45); ell(c, x + (x < 20 ? -0.3 : 0.3), 20, 0.9, 1.5); c.fill();
      contorno(c, orelha, 1.4);
    }
    const cabeca = () => circ(c, 20, 17, 10);
    cabeca(); c.fillStyle = radial(c, 16.2, 13.4, 14, [[0, clareia(pele, 0.24)], [0.55, pele], [1, sombreia(pele, 0.2)]]); c.fill();
    c.fillStyle = grad(c, 10, 17.5, rgba(sombreia(pele, 0.55), 0.32), rgba(sombreia(pele, 0.55), 0)); c.fill();
    contorno(c, cabeca, 1.9);
    // v0.20.7: orelhas do capuz de lobo e tufos do capuz de coruja (o capuz, por cima, esconde a base)
    if (o.chapeu === 'lobo') {
      const cl = o.corChapeu || '#9a9da7', rosa = '#e8b0a8';
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const fo = () => { c.beginPath(); c.moveTo(X(3.6), 4.6); c.quadraticCurveTo(X(6.4), -0.2, X(9), -3.8); c.quadraticCurveTo(X(10.6), 1.6, X(10.2), 8.8); c.closePath(); };
        volume(c, fo, s < 0 ? cl : sombreia(cl, 0.12), [Math.min(X(3.6), X(10.6)), -3.8, 7, 12.6], { lw: 1.4, luz: 0.3, sombra: 0.4, brilho: 0, baixo: 0, textura: () => {
          const fr = () => { c.beginPath(); c.moveTo(X(5.2), 4.4); c.quadraticCurveTo(X(7), 0.8, X(8.8), -1.4); c.quadraticCurveTo(X(9.6), 2.2, X(9.4), 6.6); c.closePath(); };
          fr(); c.fillStyle = grad(c, -1.4, 6.6, rosa, sombreia(rosa, 0.3)); c.fill();
          c.strokeStyle = 'rgba(255,255,250,.8)'; c.lineWidth = 0.5;
          c.beginPath(); c.moveTo(X(9.2), 4.4); c.lineTo(X(8.6), 0.8); c.moveTo(X(8), 5); c.lineTo(X(7.6), 2.2); c.stroke();
        } });
      }
    }
    if (o.chapeu === 'coruja') {
      const co = o.corChapeu || '#6a5a8a';
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const pts = [[6.6, 4.4], [9.4, -4.2], [10.4, -0.6], [12, -1.8], [11.8, 1.8], [13.4, 2.4], [10.1, 9.2]].map(([v, y]) => [X(v), y]);
        volume(c, () => poliR(c, pts, 0.5), s < 0 ? co : sombreia(co, 0.12), [Math.min(X(6.6), X(13.4)), -4.2, 6.8, 13.4], { lw: 1.3, luz: 0.35, sombra: 0.4, brilho: 0, baixo: 0, textura: () => {
          c.strokeStyle = rgba(sombreia(co, 0.55), 0.65); c.lineWidth = 0.5;
          for (const [v, y] of [[9.6, -2.8], [11.4, -0.6], [12.6, 2.2]]) { c.beginPath(); c.moveTo(X(9.4), 7); c.quadraticCurveTo(X(v - 0.6), (y + 7) / 2, X(v - 0.1), y + 0.8); c.stroke(); }
          c.strokeStyle = rgba(clareia(co, 0.5), 0.6); c.beginPath(); c.moveTo(X(8.4), 6.4); c.quadraticCurveTo(X(8.4), 2, X(9.2), -2.6); c.stroke();
        } });
      }
    }
    pesCabelo(c, o, cab);
    if (capuz) pesCapuz(c, o.corChapeu, o.chapeu, o.chapeuId === 'capuzSombrio' ? '#7a2f3a' : null);
    c.strokeStyle = o.velho ? (o.barba || cab) : sombreia(cab, 0.25); c.lineWidth = o.velho ? 1.5 : 1.05;
    c.beginPath();
    if (o.bravo) { c.moveTo(14.2, 14.6); c.lineTo(18, 16.1); c.moveTo(22, 16.1); c.lineTo(25.8, 14.6); }
    else { c.moveTo(14.4, 15.9); c.quadraticCurveTo(16, 14.8, 17.8, 15.4); c.moveTo(22.2, 15.4); c.quadraticCurveTo(24, 14.8, 25.6, 15.9); }
    c.stroke();
  }

  // Cabelo da frente: franja de mechas arredondadas, mechas mais escuras e um anel de brilho
  function pesCabelo(c, o, cab) {
    const claro = clareia(cab, 0.4), esc = sombreia(cab, 0.38), longo = o.cabeloLongo && !o.penteado;
    const espetado = o.penteado === 'espetado';
    const forma = () => {
      c.beginPath();
      c.moveTo(9.3, 19.2);
      if (espetado) {
        // v0.22.2: pontas para cima e para os lados
        c.quadraticCurveTo(8.2, 13.4, 8.7, 10.6);
        c.lineTo(5.6, 7.6); c.quadraticCurveTo(8.4, 7, 10.4, 6.8);
        c.lineTo(10, 1.6); c.quadraticCurveTo(12.8, 3, 14.8, 4.4);
        c.lineTo(17.4, -0.8); c.quadraticCurveTo(19, 1.8, 20.4, 3.8);
        c.lineTo(24.2, 0); c.quadraticCurveTo(25, 2.6, 25.4, 4.9);
        c.lineTo(30.4, 2.6); c.quadraticCurveTo(29.8, 5.4, 29.6, 7.4);
        c.lineTo(34, 8.6); c.quadraticCurveTo(32.2, 10, 31.2, 11.4);
        c.quadraticCurveTo(31.6, 15, 30.7, 19.2);
      } else {
        c.quadraticCurveTo(7.6, 5.2, 20, 4.9);
        c.quadraticCurveTo(32.4, 5.2, 30.7, 19.2);
      }
      if (longo) { c.quadraticCurveTo(31.8, 24.5, 31.6, 30.2); c.quadraticCurveTo(30.4, 31.4, 29, 30.6); c.quadraticCurveTo(27.8, 22, 28.2, 14.8); }
      else c.quadraticCurveTo(29.6, 16, 28.4, 13.6);
      c.quadraticCurveTo(27.2, 15.2, 25.2, 15.1);
      c.quadraticCurveTo(24.4, 12.6, 22.6, 11.6);
      c.quadraticCurveTo(21.6, 14.6, 18.8, 14.6);
      c.quadraticCurveTo(17.8, 12, 15.8, 11.6);
      c.quadraticCurveTo(14.6, 14.4, 12.2, 15);
      if (longo) { c.quadraticCurveTo(12.2, 22, 11, 30.6); c.quadraticCurveTo(9.6, 31.4, 8.4, 30.2); c.quadraticCurveTo(8.2, 24.5, 9.3, 19.2); }
      else c.quadraticCurveTo(10.6, 16.4, 9.3, 19.2);
      c.closePath();
    };
    forma(); c.fillStyle = radial(c, 15, 7.5, 17, [[0, clareia(cab, 0.2)], [0.45, cab], [1, esc]]); c.fill();
    dentro(c, forma, () => {
      if (espetado) {
        c.strokeStyle = rgba(esc, 0.6); c.lineWidth = 0.7;
        for (const [x0, y0, x1, y1] of [[12, 9, 10.4, 3], [16.4, 8, 17.4, 0.6], [22.4, 7.4, 24, 1.2], [27.4, 8.4, 30, 3.4]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
      }
      c.strokeStyle = rgba(esc, 0.6); c.lineWidth = 0.7;
      for (const [x0, y0, cx, cy, x1, y1] of [[20, 5.5, 18, 9, 18.8, 14], [15, 6.5, 13.4, 9.6, 12.4, 14.4], [25, 6.5, 26.4, 9.6, 25.2, 14.6], [22.6, 6, 23.4, 9, 22.6, 11.4]]) {
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
      }
      if (longo) for (const s of [-1, 1]) { const x = 20 + s * 9.8; c.beginPath(); c.moveTo(x, 18); c.quadraticCurveTo(x + s * 0.4, 24, x, 30); c.stroke(); }
      c.strokeStyle = rgba(claro, 0.85); c.lineWidth = 1.2; c.beginPath(); c.arc(20, 16, 9, -2.55, -1.75); c.stroke();
      c.strokeStyle = rgba(claro, 0.55); c.lineWidth = 0.9; c.beginPath(); c.arc(20, 16, 9, -1.55, -1.25); c.stroke();
    });
    contorno(c, forma, 1.8);
    if (o.penteado === 'trancas') {
      for (const s of [-1, 1]) {
        const x = 20 + s * 9.6;
        const tranca = () => { c.beginPath(); c.moveTo(x - 2.2, 19.4); c.quadraticCurveTo(x - 2.4 + s * 0.4, 27, x - 1.5, 33.6); c.lineTo(x + 1.5, 33.6); c.quadraticCurveTo(x + 2.4 + s * 0.4, 27, x + 2.2, 19.4); c.closePath(); };
        tranca(); c.fillStyle = gradX(c, x - 2.4, x + 2.4, [[0, clareia(cab, 0.18)], [0.5, cab], [1, sombreia(cab, 0.32)]]); c.fill();
        dentro(c, tranca, () => {
          c.strokeStyle = rgba(sombreia(cab, 0.5), 0.75); c.lineWidth = 0.7;
          for (let y = 20.6; y < 33; y += 2.3) { c.beginPath(); c.moveTo(x - 2.6, y); c.lineTo(x, y + 1.5); c.lineTo(x + 2.6, y); c.stroke(); }
          c.strokeStyle = rgba(clareia(cab, 0.45), 0.6); c.lineWidth = 0.5;
          for (let y = 21.2; y < 33; y += 2.3) { c.beginPath(); c.moveTo(x - 1.8, y - 0.3); c.lineTo(x - 0.4, y + 0.6); c.stroke(); }
        });
        contorno(c, tranca, 1.2);
        c.beginPath(); c.moveTo(x - 1.3, 34.6); c.quadraticCurveTo(x - 0.6, 38.6, x + s * 0.2, 39.4); c.quadraticCurveTo(x + 0.6, 38.6, x + 1.3, 34.6); c.closePath(); pinta(c, cab, 1.1);
        volume(c, () => rr(c, x - 1.9, 33.2, 3.8, 1.9, 0.8), o.detalhe || '#c2453b', [x - 1.9, 33.2, 3.8, 1.9], { lw: 1, brilho: 0, baixo: 0 });
      }
    }
  }

  // Capuz com a sombra de dentro em volta do rosto, costura no alto e dobras dos lados.
  // v0.20.7: o capuz de lobo tem pelo dos lados, o de coruja tem penas; barra: a beirada da abertura de outra cor
  function pesCapuz(c, cor, tipo, barra) {
    const forma = () => { c.beginPath(); c.moveTo(8.5, 22.6); c.quadraticCurveTo(5.8, 2.6, 20, 2.6); c.quadraticCurveTo(34.2, 2.6, 31.5, 22.6); c.lineTo(28, 22.6); c.quadraticCurveTo(28.2, 9.8, 20, 9.8); c.quadraticCurveTo(11.8, 9.8, 12, 22.6); c.closePath(); };
    const abertura = () => { c.beginPath(); c.moveTo(28, 22.6); c.quadraticCurveTo(28.2, 9.8, 20, 9.8); c.quadraticCurveTo(11.8, 9.8, 12, 22.6); };
    forma(); c.fillStyle = radial(c, 14, 6, 18, [[0, clareia(cor, 0.25)], [0.5, cor], [1, sombreia(cor, 0.4)]]); c.fill();
    dentro(c, forma, () => {
      abertura(); c.strokeStyle = rgba(sombreia(cor, 0.6), 0.55); c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = rgba(sombreia(cor, 0.45), 0.5); c.lineWidth = 0.7;
      if (tipo !== 'lobo' && tipo !== 'coruja') { c.beginPath(); c.moveTo(20, 2.6); c.quadraticCurveTo(20.4, 6, 20, 9.8); c.stroke(); }
      c.beginPath(); c.moveTo(10, 14); c.quadraticCurveTo(9.4, 18, 10.2, 22.6); c.stroke();
      c.beginPath(); c.moveTo(30, 14); c.quadraticCurveTo(30.6, 18, 29.8, 22.6); c.stroke();
      if (tipo === 'lobo') {
        c.lineWidth = 0.55;
        for (const [x, y] of [[11.4, 8.2], [10.4, 12.2], [9.8, 15.8], [9.6, 19.4]]) for (const s of [-1, 1]) {
          const px = 20 + s * (20 - x);
          c.strokeStyle = 'rgba(255,255,250,.42)'; c.beginPath(); c.moveTo(px, y); c.lineTo(px + s * 0.9, y + 1.8); c.stroke();
          c.strokeStyle = rgba(sombreia(cor, 0.55), 0.55); c.beginPath(); c.moveTo(px + s * 1, y - 0.4); c.lineTo(px + s * 1.9, y + 1.4); c.stroke();
        }
      }
      if (tipo === 'coruja') {
        c.strokeStyle = rgba(sombreia(cor, 0.55), 0.6); c.lineWidth = 0.5;
        for (const [x, y] of [[11, 8.8], [10.2, 12.4], [12.2, 12.4], [9.8, 15.8], [11.7, 15.8], [9.4, 19.2], [11.2, 19.2]]) for (const s of [-1, 1]) {
          c.beginPath(); c.arc(20 + s * (20 - x), y, 0.95, 0.15, Math.PI - 0.15); c.stroke();
        }
      }
    });
    borda(c, forma, 0.9, 1, 'rgba(255,255,235,.3)', 1);
    contorno(c, forma, 1.9);
    if (barra) { abertura(); c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 2.04 : 2.6; c.stroke(); c.strokeStyle = barra; c.lineWidth = 1.2; c.stroke(); }
  }

  function pesChapeu(c, o) {
    const ch = o.chapeu, cc = o.corChapeu, id = o.chapeuId;
    if (ch === 'tiara') {
      const aro = () => { c.beginPath(); c.moveTo(10.4, 10.8); c.quadraticCurveTo(20, 5.2, 29.6, 10.8); c.lineTo(29.2, 12.6); c.quadraticCurveTo(20, 7.6, 10.8, 12.6); c.closePath(); };
      aro(); c.fillStyle = grad(c, 7, 12.6, '#fdeaa8', '#c48c26'); c.fill(); contorno(c, aro, 1.1);
      const ponta = () => { c.beginPath(); c.moveTo(17, 9.4); c.quadraticCurveTo(18.4, 6.4, 20, 4.4); c.quadraticCurveTo(21.6, 6.4, 23, 9.4); c.closePath(); };
      ponta(); c.fillStyle = grad(c, 4.4, 9.4, '#fff2b8', '#d09a30'); c.fill(); contorno(c, ponta, 1);
      volume(c, () => circ(c, 20, 8.2, 1.7), '#62c4f2', [18.3, 6.5, 3.4, 3.4], { lw: 0.9, brilho: 0, luz: 0.65, baixo: 0 });
      c.fillStyle = '#fff'; circ(c, 19.45, 7.6, 0.55); c.fill();
      c.fillStyle = '#fff6cc'; for (const x of [13.6, 26.4]) { circ(c, x, 9.9, 0.65); c.fill(); }
    }
    if (ch === 'elmo') {
      const cm = cc || '#aab1ba', celeste = id === 'elmoCeleste', ca = celeste ? '#e8c04a' : cm;
      if (celeste) { asinhaIc(c, 9.8, 11.6, -1, 1.25); asinhaIc(c, 30.2, 11.6, 1, 1.25); }
      const domo = () => { c.beginPath(); c.moveTo(9.2, 14.4); c.quadraticCurveTo(8.6, 3.2, 20, 3); c.quadraticCurveTo(31.4, 3.2, 30.8, 14.4); c.closePath(); };
      domo(); c.fillStyle = radial(c, 15.4, 7, 15.5, [[0, clareia(cm, 0.6)], [0.35, cm], [1, sombreia(cm, 0.45)]]); c.fill();
      dentro(c, domo, () => {
        if (!celeste) { c.fillStyle = rgba(sombreia(cm, 0.4), 0.5); c.fillRect(19.3, 2, 1.4, 13); }
        c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(18.5, 3.4, 0.7, 10);
        c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, 14, 7.6, 2, 1.1); c.fill();
      });
      contorno(c, domo, 1.8);
      if (celeste) volD(c, () => { c.beginPath(); c.moveTo(19.1, 3.1); c.lineTo(20.9, 3.1); c.lineTo(21.4, 12.8); c.lineTo(18.6, 12.8); c.closePath(); }, ca, [18.6, 3.1, 2.8, 9.7], { lin: true, lw: 0.9, brilho: 0.5, luz: 0.5 });
      const aba = () => rr(c, 8.6, 12.4, 22.8, 3.6, 1.4);
      aba(); c.fillStyle = grad(c, 12.4, 16, clareia(ca, 0.25), sombreia(ca, 0.32)); c.fill(); contorno(c, aba, 1.3);
      if (celeste) { joia(c, 20, 14.2, 1.7, '#6ab8ff'); estrela4(c, 24.8, 15.8, 1.3, '#ffffff', 0.4); }
      else {
        c.fillStyle = clareia(cm, 0.7); for (const x of [11.4, 15.6, 24.4, 28.6]) { circ(c, x, 14.2, 0.6); c.fill(); }
        const nasal = () => rr(c, 19.1, 15, 1.8, 4.8, 0.8);
        nasal(); c.fillStyle = gradX(c, 19.1, 20.9, [[0, clareia(cm, 0.4)], [1, sombreia(cm, 0.3)]]); c.fill(); contorno(c, nasal, 0.9);
      }
    }
    if (ch === 'mago') {
      const aba = () => ell(c, 20, 10.2, 14, 3.3);
      aba(); c.fillStyle = grad(c, 6.9, 13.5, clareia(cc, 0.15), sombreia(cc, 0.35)); c.fill(); contorno(c, aba, 1.6);
      const cone = () => { c.beginPath(); c.moveTo(12.2, 10); c.quadraticCurveTo(16.4, 5, 18.6, -2.6); c.quadraticCurveTo(20, -6.6, 25.6, -5.6); c.quadraticCurveTo(22, -3.8, 22.2, 0.8); c.quadraticCurveTo(23.2, 6, 27.8, 10); c.quadraticCurveTo(20, 12, 12.2, 10); c.closePath(); };
      cone(); c.fillStyle = radial(c, 16, 2, 14, [[0, clareia(cc, 0.3)], [0.5, cc], [1, sombreia(cc, 0.42)]]); c.fill();
      dentro(c, cone, () => {
        c.strokeStyle = rgba(sombreia(cc, 0.5), 0.5); c.lineWidth = 0.8; c.beginPath(); c.moveTo(20.6, -2); c.quadraticCurveTo(20, 4, 22.6, 9.6); c.stroke();
        c.fillStyle = grad(c, 6.2, 9.4, '#fbe39a', '#b88a2a'); c.beginPath(); c.moveTo(11, 9.2); c.quadraticCurveTo(20, 11, 29, 9.2); c.lineTo(29, 6.4); c.quadraticCurveTo(20, 8.2, 11, 6.4); c.closePath(); c.fill();
      });
      contorno(c, cone, 1.7);
      estrela4(c, 17.4, 3, 1.7, '#ffe48a');
    }
    if (ch === 'bandana') {
      const p1 = () => { c.beginPath(); c.moveTo(28.6, 10.4); c.quadraticCurveTo(32.6, 7.6, 36.4, 7.2); c.quadraticCurveTo(34.6, 10, 29.6, 12.2); c.closePath(); };
      const p2 = () => { c.beginPath(); c.moveTo(29, 11.4); c.quadraticCurveTo(33.6, 12.4, 35.4, 15.8); c.quadraticCurveTo(31.8, 15, 28.6, 12.8); c.closePath(); };
      for (const f of [p2, p1]) { f(); c.fillStyle = grad(c, 7, 16, clareia(cc, 0.15), sombreia(cc, 0.3)); c.fill(); contorno(c, f, 1.2); }
      const pano = () => { c.beginPath(); c.moveTo(9.4, 10.6); c.quadraticCurveTo(20, 4.6, 30.6, 10.6); c.lineTo(30.8, 14); c.quadraticCurveTo(20, 9, 9.2, 14); c.closePath(); };
      pano(); c.fillStyle = grad(c, 7, 14, clareia(cc, 0.22), sombreia(cc, 0.25)); c.fill();
      if (id !== 'bandanaGuarda') { c.fillStyle = rgba(clareia(cc, 0.65), 0.7); for (const [x, y] of [[13, 10.4], [17, 8.6], [21, 8.2], [25, 9], [28.4, 11]]) { circ(c, x, y, 0.6); c.fill(); } }
      contorno(c, pano, 1.4);
      volume(c, () => ell(c, 29.6, 11.6, 1.8, 1.6), cc, [27.8, 10, 3.6, 3.2], { lw: 1.1, brilho: 0, baixo: 0 });
      if (id === 'bandanaGuarda') {
        const fd = () => { c.beginPath(); c.moveTo(17.9, 7.2); c.lineTo(22.1, 7.2); c.lineTo(22.1, 9.4); c.quadraticCurveTo(22, 11.5, 20, 12.4); c.quadraticCurveTo(18, 11.5, 17.9, 9.4); c.closePath(); };
        volume(c, fd, '#e8c04a', [17.9, 7.2, 4.2, 5.2], { lw: 0.9, luz: 0.55, brilho: 0, baixo: 0 });
        estrelaN(c, 20, 9.5, 1.35, 0.6, 5); c.fillStyle = '#fff6c8'; c.fill();
      }
    }
    if (ch === 'palha') {
      const cp = cc || '#e8c86a';
      const aba = () => ell(c, 20, 11.2, 15.4, 4.4);
      aba(); c.fillStyle = radial(c, 15, 9.6, 16, [[0, clareia(cp, 0.3)], [0.6, cp], [1, sombreia(cp, 0.3)]]); c.fill();
      c.strokeStyle = rgba(sombreia(cp, 0.4), 0.35); c.lineWidth = 0.6; for (const k of [1, 2, 3]) { ell(c, 20, 11.2, 15.4 - k * 2.6, 4.4 - k * 0.75); c.stroke(); }
      contorno(c, aba, 1.6);
      const copa = () => { c.beginPath(); c.moveTo(11.8, 10.6); c.quadraticCurveTo(11.4, 2, 20, 2); c.quadraticCurveTo(28.6, 2, 28.2, 10.6); c.quadraticCurveTo(20, 12.4, 11.8, 10.6); c.closePath(); };
      copa(); c.fillStyle = radial(c, 16, 4.4, 11, [[0, clareia(cp, 0.35)], [0.55, cp], [1, sombreia(cp, 0.3)]]); c.fill();
      dentro(c, copa, () => {
        c.strokeStyle = rgba(sombreia(cp, 0.4), 0.35); c.lineWidth = 0.6;
        for (const y of [4.6, 6.6]) { c.beginPath(); c.moveTo(11, y); c.quadraticCurveTo(20, y + 1.6, 29, y); c.stroke(); }
        c.fillStyle = '#c2453b'; c.beginPath(); c.moveTo(11, 8.2); c.quadraticCurveTo(20, 10.2, 29, 8.2); c.lineTo(29, 10.8); c.quadraticCurveTo(20, 12.8, 11, 10.8); c.closePath(); c.fill();
      });
      contorno(c, copa, 1.6);
    }
    if (ch === 'pena') {
      const aba = () => { c.beginPath(); c.ellipse(20, 11, 13.8, 3.6, -0.06, 0, TAU); };
      aba(); c.fillStyle = grad(c, 7.4, 14.6, clareia(cc, 0.2), sombreia(cc, 0.38)); c.fill(); contorno(c, aba, 1.6);
      const copa = () => { c.beginPath(); c.moveTo(12.4, 10.8); c.quadraticCurveTo(11.8, 2.6, 17, 2.8); c.quadraticCurveTo(20, 4.4, 23, 2.8); c.quadraticCurveTo(28.2, 2.6, 27.6, 10.8); c.quadraticCurveTo(20, 12.4, 12.4, 10.8); c.closePath(); };
      copa(); c.fillStyle = radial(c, 15.6, 4.6, 12, [[0, clareia(cc, 0.3)], [0.55, cc], [1, sombreia(cc, 0.4)]]); c.fill();
      const expl = id === 'chapeuExplorador';
      dentro(c, copa, () => {
        if (expl) {
          c.fillStyle = rgba(sombreia(cc, 0.5), 0.4); ell(c, 16.4, 5.4, 1.5, 2.4); c.fill(); ell(c, 23.6, 5.4, 1.5, 2.4); c.fill();
          c.strokeStyle = rgba(sombreia(cc, 0.65), 0.7); c.lineWidth = 0.6; c.beginPath(); c.moveTo(20, 4.2); c.quadraticCurveTo(20.2, 6.2, 20, 8.2); c.stroke();
        }
        c.fillStyle = expl ? '#3a2a1a' : sombreia(cc, 0.5); c.beginPath(); c.moveTo(11, 8.4); c.quadraticCurveTo(20, 10.2, 29, 8.4); c.lineTo(29, 10.6); c.quadraticCurveTo(20, 12.4, 11, 10.6); c.closePath(); c.fill();
      });
      contorno(c, copa, 1.6);
      if (expl) { rr(c, 23.4, 8.5, 2.1, 2.5, 0.35); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = '#e8c04a'; c.lineWidth = 0.6; c.stroke(); }
      c.save(); if (expl) { c.translate(40, 0); c.scale(-1, 1); }
      const cp = o.corPena || '#e8c04a';
      const pluma = () => { c.beginPath(); c.moveTo(24.4, 9.6); c.quadraticCurveTo(29.6, 1.6, 37.6, -3.6); c.quadraticCurveTo(36.4, 3.4, 26.6, 10.6); c.closePath(); };
      pluma(); c.fillStyle = grad(c, -3.6, 10.6, clareia(cp, 0.35), sombreia(cp, 0.2)); c.fill();
      dentro(c, pluma, () => {
        c.strokeStyle = rgba(sombreia(cp, 0.45), 0.55); c.lineWidth = 0.5;
        for (let k = 0; k < 5; k++) { const t = 0.2 + k * 0.15, x = 25.4 + 12.2 * t, y = 10 - 13.6 * t; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2.2, y + 1.6); c.stroke(); }
      });
      c.strokeStyle = rgba(sombreia(cp, 0.5), 0.8); c.lineWidth = 0.6; c.beginPath(); c.moveTo(25.4, 10); c.quadraticCurveTo(31, 3, 37.2, -3.2); c.stroke();
      contorno(c, pluma, 1.2);
      c.restore();
    }
    if (ch === 'gorro') {
      const domo = () => { c.beginPath(); c.moveTo(9.8, 11.4); c.quadraticCurveTo(9.2, 1.8, 20, 1.6); c.quadraticCurveTo(30.8, 1.8, 30.2, 11.4); c.closePath(); };
      domo(); c.fillStyle = radial(c, 15.6, 4.6, 14, [[0, clareia(cc, 0.3)], [0.55, cc], [1, sombreia(cc, 0.4)]]); c.fill();
      dentro(c, domo, () => {
        c.strokeStyle = rgba(sombreia(cc, 0.45), 0.4); c.lineWidth = 0.7;
        for (const x of [14, 17, 20, 23, 26]) { c.beginPath(); c.moveTo(20 + (x - 20) * 0.4, 1.6); c.quadraticCurveTo(x + (x - 20) * 0.1, 6, x + (x - 20) * 0.15, 11.4); c.stroke(); }
      });
      contorno(c, domo, 1.7);
      const dobra = () => rr(c, 9.2, 9, 21.6, 3.8, 1.7);
      dobra(); c.fillStyle = grad(c, 9, 12.8, clareia(cc, 0.25), sombreia(cc, 0.3)); c.fill();
      dentro(c, dobra, () => { c.strokeStyle = rgba(sombreia(cc, 0.5), 0.45); c.lineWidth = 0.6; for (let x = 11; x < 30; x += 1.8) { c.beginPath(); c.moveTo(x, 9); c.lineTo(x, 12.8); c.stroke(); } });
      contorno(c, dobra, 1.3);
      volume(c, () => circ(c, 20, 2.6, 1.9), clareia(cc, 0.5), [18.1, 0.7, 3.8, 3.8], { lw: 1.1, brilho: 0, baixo: 0 });
    }
    if (ch === 'cartola') {
      const aba = () => { c.beginPath(); c.moveTo(7, 10.2); c.quadraticCurveTo(7.6, 13.6, 20, 13.6); c.quadraticCurveTo(32.4, 13.6, 33, 10.2); c.quadraticCurveTo(29, 8.2, 20, 8.2); c.quadraticCurveTo(11, 8.2, 7, 10.2); c.closePath(); };
      aba(); c.fillStyle = grad(c, 8.2, 13.6, clareia(cc, 0.3), sombreia(cc, 0.2)); c.fill(); contorno(c, aba, 1.5);
      const tubo = () => { c.beginPath(); c.moveTo(12.6, 10.2); c.lineTo(11.8, -6.4); c.quadraticCurveTo(20, -8.4, 28.2, -6.4); c.lineTo(27.4, 10.2); c.quadraticCurveTo(20, 11.8, 12.6, 10.2); c.closePath(); };
      tubo(); c.fillStyle = gradX(c, 11.8, 28.2, [[0, clareia(cc, 0.1)], [0.16, clareia(cc, 0.4)], [0.3, cc], [0.8, sombreia(cc, 0.2)], [1, sombreia(cc, 0.35)]]); c.fill();
      dentro(c, tubo, () => {
        c.fillStyle = '#b53a32'; c.beginPath(); c.moveTo(11, 5); c.quadraticCurveTo(20, 6.8, 29, 5); c.lineTo(29, 8.4); c.quadraticCurveTo(20, 10.2, 11, 8.4); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(11, 5); c.quadraticCurveTo(20, 6.8, 29, 5); c.lineTo(29, 5.7); c.quadraticCurveTo(20, 7.5, 11, 5.7); c.closePath(); c.fill();
      });
      contorno(c, tubo, 1.6);
      const topo = () => ell(c, 20, -6.6, 8.2, 1.8);
      topo(); c.fillStyle = clareia(cc, 0.22); c.fill(); contorno(c, topo, 1.3);
    }
    if (ch === 'aureola') {
      c.fillStyle = radial(c, 20, 1.6, 12, [[0, 'rgba(255,240,170,.45)'], [1, 'rgba(255,240,170,0)']]); ell(c, 20, 1.6, 12, 5); c.fill();
      c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 2.7 : 3.2; ell(c, 20, 1.6, 9, 2.6); c.stroke();
      c.strokeStyle = grad(c, -1, 4.2, '#fff8cc', '#e8a828'); c.lineWidth = 1.9; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(20, 1.6, 9, 2.6, 0, 2.2, 2.9); c.stroke();
    }
    // v0.20.7: chapéus que só o herói usa, com luz, sombra e os detalhes dos ícones da mochila. o.chapeuId diz qual peça
    // é (a Coroa Gelatinosa pinga gosma; a do Conquistador tem veludo e pérolas)
    // Faixa em arco por cima do cabelo, de orelha a orelha (tiaras de arco: orelhas de lebre e antenas)
    const arcoCabeca = (cor, textura) => {
      const f = () => { c.beginPath(); c.moveTo(9.4, 15.6); c.bezierCurveTo(8.6, 7.8, 13.2, 4.4, 20, 4.4); c.bezierCurveTo(26.8, 4.4, 31.4, 7.8, 30.6, 15.6); c.lineTo(28.2, 15.4); c.bezierCurveTo(28.6, 9.4, 25.4, 7, 20, 7); c.bezierCurveTo(14.6, 7, 11.4, 9.4, 11.8, 15.4); c.closePath(); };
      volume(c, f, cor, [8.6, 4.4, 22.8, 11.2], { lw: 1.2, luz: 0.45, sombra: 0.4, brilho: 0.7, baixo: 0, textura });
    };
    if (ch === 'coroa') {
      const ouro = '#e8c04a', rx = 9.6, yt = 6.6, yb = 9.4, ry = 2.3, veludo = id === 'coroaConquistador';
      // a beirada de trás (vista por dentro) e as duas pontas de trás
      for (const px of [15.2, 24.8]) {
        const py = yt - ry * Math.sqrt(1 - ((px - 20) / rx) ** 2);
        volume(c, () => poli(c, [[px - 1.6, py + 0.6], [px, py - 3.8], [px + 1.6, py + 0.6]]), sombreia(ouro, 0.25), [px - 1.6, py - 3.8, 3.2, 4.4], { lw: 1, luz: 0.3, brilho: 0, baixo: 0 });
        joia(c, px, py - 4.1, 0.75, veludo ? sombreia('#fbf6ea', 0.2) : sombreia(ouro, 0.1));
      }
      c.beginPath(); c.ellipse(20, yt, rx, ry, 0, Math.PI, 0);
      c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 2.16 : 2.8; c.stroke(); c.strokeStyle = sombreia(ouro, 0.4); c.lineWidth = 1.2; c.stroke();
      if (veludo) {
        // capa de veludo dentro da coroa, com dobras e uma bola de ouro em cima
        const cv = sombreia(o.corChapeu, 0.08);
        const fv = () => { c.beginPath(); c.moveTo(20 - rx + 0.8, yt + 0.4); c.bezierCurveTo(20 - rx + 0.6, yt - 6.6, 15.6, yt - 8.6, 20, yt - 8.6); c.bezierCurveTo(24.4, yt - 8.6, 20 + rx - 0.6, yt - 6.6, 20 + rx - 0.8, yt + 0.4); c.closePath(); };
        volume(c, fv, cv, [20 - rx, yt - 8.6, rx * 2, 9], { lw: 1.2, luz: 0.4, sombra: 0.5, brilho: 0.6, baixo: 0, textura: () => {
          c.strokeStyle = rgba(sombreia(cv, 0.6), 0.6); c.lineWidth = 0.55;
          for (const k of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(20 + k * 2, yt - 8); c.quadraticCurveTo(20 + k * 6, yt - 4, 20 + k * 7.6, yt + 0.6); c.stroke(); }
        } });
        joia(c, 20, yt - 9.2, 1.2, ouro);
      }
      // a frente: três pontas (a do meio mais alta), o aro e as pedras
      const naFrente = (px, y) => y + ry * Math.sqrt(Math.max(0, 1 - ((px - 20) / rx) ** 2));
      const ff = () => {
        c.beginPath(); c.moveTo(20 - rx, yt);
        c.lineTo(12.4, naFrente(12.4, yt) - 4.6); c.quadraticCurveTo(13.6, naFrente(15.6, yt) - 0.6, 16.4, naFrente(16.4, yt) - 0.2);
        c.lineTo(20, naFrente(20, yt) - 6.6); c.lineTo(23.6, naFrente(23.6, yt) - 0.2); c.quadraticCurveTo(26.4, naFrente(24.4, yt) - 0.6, 27.6, naFrente(27.6, yt) - 4.6);
        c.lineTo(20 + rx, yt); c.lineTo(20 + rx, yb); c.ellipse(20, yb, rx, ry, 0, 0, Math.PI); c.closePath();
      };
      volume(c, ff, ouro, [20 - rx, yt - 4.6, rx * 2, yb + ry - yt + 4.6], { lw: 1.4, luz: 0.55, sombra: 0.45, brilho: 0.8, lx: 0.3, ly: 0.3, textura: () => {
        faixaArcos(c, 20, yt + 0.4, yb, rx, ry); c.fillStyle = rgba(sombreia(ouro, 0.3), 0.45); c.fill();
        c.lineWidth = 0.55;
        c.strokeStyle = 'rgba(120,80,20,.6)'; c.beginPath(); c.ellipse(20, yt + 0.2, rx, ry, 0, Math.PI, 0, true); c.stroke();
        c.strokeStyle = 'rgba(255,250,200,.85)'; c.beginPath(); c.ellipse(20, yt + 0.7, rx, ry, 0, Math.PI, 0, true); c.stroke();
      } });
      const perola = veludo ? '#fbf6ea' : '#ffe070';
      joia(c, 12.4, naFrente(12.4, yt) - 5, 1.05, perola); joia(c, 27.6, naFrente(27.6, yt) - 5, 1.05, perola); joia(c, 20, naFrente(20, yt) - 7.1, 1.25, perola);
      const ym = (yt + 0.4 + yb) / 2;
      for (const px of [14, 26]) joia(c, px, naFrente(px, ym), 0.95, veludo ? '#d63c3c' : '#5ac8ff');
      joia(c, 20, naFrente(20, ym), 1.7, o.corChapeu || '#d63c3c');
      if (id === 'coroaGosma') for (const [px, h] of [[13.2, 4.4], [24.6, 3.4]]) gosmaIc(c, px, naFrente(px, yb) - 0.6, h, o.corChapeu);
    }
    if (ch === 'penasCelestes') {
      aura(c, 20, 1.6, 12.4, '#dff4ff', 0.55);
      const cp = o.corChapeu || '#8fd3ff';
      for (const [ang, L, k] of [[-0.95, 9.4, '#bfe8ff'], [0.95, 9.4, '#bfe8ff'], [-0.48, 11.8, cp], [0.48, 11.8, cp], [0, 13.6, '#ffffff']]) penaItem(c, 20 + ang * 2.6, 9.2, ang, L, { cor: k, brilho: '#ffffff', lw: 1 });
      const fa = () => faixaArcos(c, 20, 8, 10.6, 9.8, 2.4);
      volume(c, fa, '#e8c04a', [10.2, 8, 19.6, 5], { lw: 1.2, luz: 0.6, sombra: 0.45, brilho: 0, baixo: 0, textura: () => {
        c.strokeStyle = 'rgba(255,255,235,.75)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(20, 8.4, 9.8, 2.4, 0, Math.PI, 0, true); c.stroke();
      } });
      joia(c, 20, 11.7, 1.6, '#6fd2ff');
      for (const s of [-1, 1]) joia(c, 20 + s * 5.6, 9.6 + 2.4 * Math.sqrt(1 - (5.6 / 9.8) ** 2), 0.8, '#fbf6ea');
      estrela4(c, 7.6, 1.4, 1.5, '#ffffff', 0.45); estrela4(c, 32.6, 4.2, 1.1, '#ffffff', 0.4);
    }
    if (ch === 'coruja') {
      // a cara da coruja no alto do capuz: discos claros, olhos amarelos e o bico
      const cc2 = clareia(o.corChapeu || '#6a5a8a', 0.35);
      for (const s of [-1, 1]) {
        const ex = 20 + s * 4.3;
        volume(c, () => circ(c, ex, 5.8, 3.1), cc2, [ex - 3.1, 2.7, 6.2, 6.2], { lw: 1, luz: 0.3, brilho: 0, baixo: 0 });
        volume(c, () => circ(c, ex, 5.8, 2.15), '#ffd84a', [ex - 2.15, 3.65, 4.3, 4.3], { lw: 0.9, luz: 0.5, brilho: 0, baixo: 0 });
        c.fillStyle = OUT; circ(c, ex + s * 0.15, 5.95, 1.05); c.fill();
        c.fillStyle = '#ffffff'; circ(c, ex - 0.5, 5.3, 0.45); c.fill();
      }
      volume(c, () => poli(c, [[18.7, 8.1], [21.3, 8.1], [20, 11.2]]), '#e8a83a', [18.7, 8.1, 2.6, 3.1], { lw: 0.9, luz: 0.5, brilho: 0, baixo: 0 });
    }
    if (ch === 'lobo') {
      // a cara do lobo no alto do capuz: focinho claro, nariz, olhos bravos e as presas emoldurando o rosto
      const claro = clareia(o.corChapeu || '#9a9da7', 0.5);
      for (const s of [-1, 1]) {
        const fx = 20 + s * 3.1;
        c.beginPath(); c.moveTo(fx - 0.75, 9.9); c.lineTo(fx + 0.75, 9.9); c.lineTo(fx + s * 0.2, 12.6); c.closePath();
        c.fillStyle = '#f4efe2'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.6; c.stroke();
      }
      const ff = () => { c.beginPath(); c.moveTo(20, 2.4); c.quadraticCurveTo(23.2, 4.2, 23.4, 9.6); c.quadraticCurveTo(20, 10.8, 16.6, 9.6); c.quadraticCurveTo(16.8, 4.2, 20, 2.4); c.closePath(); };
      volume(c, ff, claro, [16.6, 2.4, 6.8, 8.4], { lw: 1, luz: 0.3, sombra: 0.3, brilho: 0, baixo: 0.2 });
      volume(c, () => ell(c, 20, 8.7, 1.8, 1.25), '#3a2e34', [18.2, 7.45, 3.6, 2.5], { lw: 0.7, luz: 0.5, brilho: 0, baixo: 0 });
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 19.4, 8.3, 0.6, 0.35); c.fill();
      for (const s of [-1, 1]) {
        const ex = 20 + s * 4.9;
        c.beginPath(); c.moveTo(ex - 1.6, 5.4); c.quadraticCurveTo(ex, 3.8, ex + 1.6, 5.4); c.quadraticCurveTo(ex, 6.5, ex - 1.6, 5.4); c.closePath(); pinta(c, '#f2c230', 0.7);
        c.fillStyle = OUT; c.fillRect(ex - 0.3, 4.4, 0.6, 1.8);
        c.strokeStyle = OUT; c.lineWidth = 0.8; c.beginPath(); c.moveTo(ex - s * 2.1, 3.2); c.lineTo(ex + s * 1.6, 4.4); c.stroke();
      }
    }
    if (ch === 'espantalho') {
      const cp = o.corChapeu || '#c8a050';
      // palha saindo por baixo da aba
      c.lineCap = 'round';
      for (const [x0, y0, x1, y1] of [[6.6, 13, 5.2, 17.6], [8.4, 13.6, 8, 18.4], [10.4, 13.8, 10.8, 17.8], [29.6, 13.8, 29.2, 17.8], [31.6, 13.6, 32.2, 18.2], [33.4, 13, 34.8, 17]]) {
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 1.32 : 1.7; c.stroke(); c.strokeStyle = '#e8c860'; c.lineWidth = 0.75; c.stroke();
      }
      const trama = () => { c.fillStyle = rgba(sombreia(cp, 0.5), 0.35); for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) c.fillRect(3 + i * 1.35 + (j % 2) * 0.68, -2 + j * 1.35, 0.5, 0.5); };
      const fa = () => { c.beginPath(); c.moveTo(3.4, 12.4); c.bezierCurveTo(3.8, 9, 12, 8.6, 20, 8.8); c.bezierCurveTo(28, 8.6, 36.2, 9.2, 36.6, 12.6); c.bezierCurveTo(36.8, 15, 35.2, 15.8, 33.2, 15); c.bezierCurveTo(26.6, 13.2, 13.4, 13.2, 6.8, 15.2); c.bezierCurveTo(4.6, 15.8, 3.2, 14.6, 3.4, 12.4); c.closePath(); };
      volume(c, fa, cp, [3.2, 8.6, 33.6, 7.2], { lw: 1.5, luz: 0.35, brilho: 0, baixo: 0.3, textura: () => { trama(); c.fillStyle = 'rgba(31,24,56,.3)'; ell(c, 22, 11.6, 10, 2.2); c.fill(); } });
      const fc = () => { c.beginPath(); c.moveTo(12.6, 11.2); c.bezierCurveTo(12.2, 7.4, 12.6, 4.2, 13.4, 1.4); c.lineTo(16, 2.6); c.lineTo(18.6, 0.6); c.lineTo(21.2, 2.4); c.lineTo(23.8, 0.2); c.lineTo(26.6, 1.8); c.bezierCurveTo(27.4, 4.8, 27.8, 8, 27.4, 11.2); c.quadraticCurveTo(20, 12.8, 12.6, 11.2); c.closePath(); };
      volume(c, fc, cp, [12.2, 0.2, 15.6, 12.6], { lw: 1.5, luz: 0.4, brilho: 0.7, textura: () => {
        trama();
        c.strokeStyle = rgba(sombreia(cp, 0.6), 0.6); c.lineWidth = 0.6; c.beginPath(); c.moveTo(16, 2.6); c.quadraticCurveTo(16.6, 5, 15.6, 7.2); c.moveTo(23.8, 0.2); c.quadraticCurveTo(23, 2.6, 24, 4.4); c.stroke();
        c.fillStyle = '#8a6a3a'; c.beginPath(); c.moveTo(12, 8.2); c.quadraticCurveTo(20, 9.8, 28, 8.2); c.lineTo(28, 11.2); c.quadraticCurveTo(20, 12.8, 12, 11.2); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.moveTo(12, 8.2); c.quadraticCurveTo(20, 9.8, 28, 8.2); c.lineTo(28, 8.9); c.quadraticCurveTo(20, 10.5, 12, 8.9); c.closePath(); c.fill();
      } });
      // remendo roxo costurado
      c.save(); c.translate(22.6, 4.8); c.rotate(-0.14);
      volume(c, () => rr(c, -2.2, -1.8, 4.4, 3.6, 0.3), '#7a5a9a', [-2.2, -1.8, 4.4, 3.6], { lw: 0.9, luz: 0.35, brilho: 0, baixo: 0 });
      c.strokeStyle = '#efe3c4'; c.lineWidth = 0.45;
      for (const [a, b] of [[-2.2, -0.9], [-2.2, 0.7], [2.2, -0.8], [2.2, 0.8], [-0.6, -1.8], [0.9, 1.8]]) { c.beginPath(); c.moveTo(a - 0.45, b - 0.45); c.lineTo(a + 0.45, b + 0.45); c.moveTo(a + 0.45, b - 0.45); c.lineTo(a - 0.45, b + 0.45); c.stroke(); }
      c.restore();
    }
    if (ch === 'estelar') {
      aura(c, 20, 3.4, 9, '#fff2a0', 0.55);
      const ouro = '#c9a13a';
      const aro = () => { c.beginPath(); c.moveTo(10.2, 11.4); c.quadraticCurveTo(20, 4.6, 29.8, 11.4); c.lineTo(29.3, 13.1); c.quadraticCurveTo(20, 7.2, 10.7, 13.1); c.closePath(); };
      volume(c, aro, ouro, [10.2, 7.9, 19.6, 5.2], { lw: 1.1, luz: 0.6, sombra: 0.4, brilho: 0, baixo: 0 });
      for (const x of [13.8, 26.2]) joia(c, x, 9.6, 0.75, '#fbf6ea');
      volD(c, () => rr(c, 19.2, 5.4, 1.6, 3.2, 0.6), ouro, [19.2, 5.4, 1.6, 3.2], { lin: true, lw: 0.8, brilho: 0 });
      const f = () => estrelaN(c, 20, 2.4, 5.4, 2.3, 5);
      volume(c, f, o.corChapeu || '#ffe48a', [14.6, -3, 10.8, 10.2], { lw: 1.2, luz: 0.5, sombra: 0.35, brilho: 0.7, textura: () => {
        c.strokeStyle = 'rgba(200,140,40,.55)'; c.lineWidth = 0.45;
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; c.beginPath(); c.moveTo(20, 2.4); c.lineTo(20 + Math.cos(a) * 4.8, 2.4 + Math.sin(a) * 4.8); c.stroke(); }
      } });
      reflexo(c, 18.7, 1, 0.9, 0.5, -0.6, 0.85);
      estrela4(c, 29.4, -1.6, 1.4, '#ffffff', 0.4); estrela4(c, 10.4, 1.4, 1, '#ffffff', 0.35);
    }
    if (ch === 'orelhas') {
      const cor = o.corChapeu || '#f4efe2', rosa = '#f2a8b8';
      // orelha em pé, à esquerda
      c.save(); c.translate(14.6, 7.6); c.rotate(-0.24);
      const fe = () => { c.beginPath(); c.moveTo(-1.9, 0.4); c.bezierCurveTo(-4.2, -4.6, -4, -12, 0, -13.4); c.bezierCurveTo(4, -12, 4, -4.6, 1.9, 0.4); c.closePath(); };
      volume(c, fe, cor, [-4, -13.4, 8, 13.8], { lw: 1.3, luz: 0.3, sombra: 0.35, brilho: 0.7, textura: () => {
        c.fillStyle = rosa; c.beginPath(); c.moveTo(-0.7, -1); c.bezierCurveTo(-2.3, -5, -2.1, -10.4, 0, -11.3); c.bezierCurveTo(2.1, -10.4, 2.3, -5, 0.7, -1); c.closePath(); c.fill();
      } });
      c.restore();
      // orelha dobrada no meio, caindo para a direita
      const pts = curvaPts([25.2, 8], [26.6, -0.2], [28.4, -4.2], [32, 0.4], 12);
      const ws = [1.8, 2.4, 2.9, 3.1, 3.2, 3.1, 3, 2.8, 2.5, 2.2, 1.9, 1.5, 1.3];
      volume(c, () => tira(c, pts, ws, true), cor, [22, -5, 13, 13.4], { lw: 1.3, luz: 0.3, sombra: 0.35, brilho: 0.7, textura: () => {
        tira(c, pts.slice(0, 6), [0.6, 1.05, 1.4, 1.5, 1.5, 0.7]); c.fillStyle = rosa; c.fill();
        c.strokeStyle = 'rgba(31,24,56,.3)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(pts[5][0] - 2.8, pts[5][1] + 0.7); c.lineTo(pts[6][0] + 2.4, pts[6][1] - 0.5); c.stroke();
      } });
      arcoCabeca(rosa);
    }
    if (ch === 'cogumelo') {
      const cor = o.corChapeu || '#d94a3a';
      const fl = () => ell(c, 20, 12.2, 14.4, 3.4);
      fl(); c.fillStyle = '#efdcb8'; c.fill();
      dentro(c, fl, () => {
        c.strokeStyle = 'rgba(150,110,70,.55)'; c.lineWidth = 0.5;
        for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; c.beginPath(); c.moveTo(20 + Math.cos(a) * 9.6, 12.8 + Math.sin(a) * 1.6); c.lineTo(20 + Math.cos(a) * 14.4, 12.2 + Math.sin(a) * 3.4); c.stroke(); }
        c.fillStyle = 'rgba(70,45,30,.4)'; ell(c, 20, 13, 9.8, 2); c.fill();
      });
      contorno(c, fl, 1.3);
      const f = () => { c.beginPath(); c.moveTo(4.4, 12); c.bezierCurveTo(4, 2.4, 11.4, -2.6, 20, -2.6); c.bezierCurveTo(28.6, -2.6, 36, 2.4, 35.6, 12); c.ellipse(20, 12, 15.6, 3.2, 0, 0, -Math.PI, true); c.closePath(); };
      volume(c, f, cor, [4, -2.6, 32, 14.6], { lw: 1.6, luz: 0.42, brilho: 1, textura: () => {
        for (const [x, y, r] of [[11.6, 3.4, 2.7], [20.6, 0.4, 3], [28.6, 4.8, 2.3], [17, 6.4, 1.6], [7.4, 8.4, 1.3], [24.6, 7.8, 1.4], [32.4, 8.6, 1]]) volume(c, () => ell(c, x, y, r, r * 0.86), '#fbf6ea', [x - r, y - r, 2 * r, 2 * r], { lw: 0.7, brilho: 0, baixo: 0, luz: 0.2, sombra: 0.25 });
      } });
      reflexo(c, 12, 0.4, 2.4, 1, -0.5, 0.5);
    }
    if (ch === 'touca') {
      const cor = o.corChapeu || '#8fd662';
      const f = () => {
        c.beginPath(); c.moveTo(8.6, 12.8); c.bezierCurveTo(8, 4, 13, 0.8, 20, 0.8); c.bezierCurveTo(27, 0.8, 32, 4, 31.4, 12.8);
        c.bezierCurveTo(31.2, 14.4, 29.8, 14.6, 29.2, 13.8); c.bezierCurveTo(29, 16.8, 26.2, 17, 26.2, 14.2); c.bezierCurveTo(23.4, 15, 18, 15, 15.4, 14.2);
        c.bezierCurveTo(15.2, 17.6, 12.2, 17.6, 12.2, 14.4); c.bezierCurveTo(10.6, 14.6, 8.6, 14.2, 8.6, 12.8); c.closePath();
      };
      volume(c, f, cor, [8, 0.8, 24, 16.4], { lw: 1.5, luz: 0.5, sombra: 0.4, brilho: 0.9, textura: () => {
        c.fillStyle = rgba(clareia(cor, 0.6), 0.45); ell(c, 18.6, 5.6, 7, 3.8); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.5;
        for (const [x, y, r] of [[27, 5.4, 1], [28.6, 9.4, 0.7], [11.4, 10.2, 0.6]]) { circ(c, x, y, r); c.stroke(); }
      } });
      reflexo(c, 13.4, 4.2, 2.6, 1.2, -0.6, 0.85); reflexo(c, 16.8, 2.6, 0.7, 0.5, 0, 0.8);
      olhoFofo(c, 17, 7.6, 1.15, 1.5); olhoFofo(c, 23, 7.6, 1.15, 1.5);
      c.strokeStyle = OUT; c.lineWidth = 0.65; c.beginPath(); c.arc(20, 8.9, 1, 0.3, Math.PI - 0.3); c.stroke();
      bochechas(c, [[14.6, 9.6], [25.4, 9.6]], 1, 0.6);
    }
    if (ch === 'flores') {
      const cor = o.corChapeu || '#ff9ad2', rx = 10.6, ry = 3.4, y = 8.4;
      const cores = [cor, '#ffe48a', '#fbf6ea', '#8fd3ff'];
      const flor = (t, r, i, apagada) => {
        const px = 20 + rx * Math.cos(t), py = y + ry * Math.sin(t), k = cores[i % cores.length];
        volume(c, () => { c.beginPath(); nuvem(c, px, py, r, 5, -Math.PI / 2 + i); }, apagada ? sombreia(k, 0.25) : k, [px - r, py - r, r * 2, r * 2], { lw: 0.85, luz: 0.3, sombra: 0.3, brilho: 0, baixo: 0 });
        joia(c, px, py, r * 0.38, '#f0a030');
      };
      traco(c, () => { c.beginPath(); c.ellipse(20, y, rx, ry, 0, Math.PI, 0); }, 1.5, '#3f7a34');
      [Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75].forEach((t, i) => flor(t, 1.7, i + 1, true));
      traco(c, () => { c.beginPath(); c.ellipse(20, y, rx, ry, 0, 0, Math.PI); }, 1.7, '#5a9a44', 'rgba(220,255,200,.45)');
      for (const [t, s] of [[0.13, 1], [0.37, -1], [0.63, 1], [0.87, -1]]) {
        const a = t * Math.PI, px = 20 + rx * Math.cos(a), py = y + ry * Math.sin(a);
        folhaItem(c, px, py, px + s * 2.6, py + 1.8, 1.1, '#6aac4a', 0.8);
      }
      [Math.PI, Math.PI * 0.75, 0, Math.PI * 0.25, Math.PI * 0.5].forEach((t, i) => flor(t, t === Math.PI * 0.5 ? 2.7 : t === 0 || t === Math.PI ? 2.1 : 2.3, i * 3, false));
    }
    if (ch === 'antenas') {
      const cor = o.corChapeu || '#f2c230', preto = '#3a2e24';
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        traco(c, () => { c.beginPath(); c.moveTo(X(3.4), 6.4); c.quadraticCurveTo(X(4.4), -0.6, X(9.2), -2.6); }, 1.2, preto, 'rgba(255,255,255,.35)');
      }
      for (const s of [-1, 1]) { const px = 20 + s * 9.8; volume(c, () => circ(c, px, -3, 2.4), cor, [px - 2.4, -5.4, 4.8, 4.8], { lw: 1.1, luz: 0.5, brilho: 0.6 }); }
      arcoCabeca(cor, () => {
        c.fillStyle = preto;
        for (const a of [-1.05, -0.35, 0.35, 1.05]) { c.beginPath(); c.moveTo(20, 16); c.arc(20, 16, 14, -Math.PI / 2 + a - 0.11, -Math.PI / 2 + a + 0.11); c.closePath(); c.fill(); }
      });
    }
    if (ch === 'chifres') {
      // chifres de osso saindo dos lados do elmo, com os anéis
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const pts = curvaPts([X(8.4), 10.6], [X(13.6), 10], [X(15.4), 4.4], [X(13), -2.6], 10);
        const ws = pts.map((p, i) => 2.6 * (1 - i / 10) + 0.15);
        volume(c, () => tira(c, pts, ws), '#efe3c4', [Math.min(X(8.4), X(15.4)), -2.6, 7, 13.4], { lw: 1.2, luz: 0.35, sombra: 0.45, brilho: 0, baixo: 0, textura: () => {
          c.strokeStyle = 'rgba(150,115,70,.6)'; c.lineWidth = 0.55;
          for (const i of [2, 3, 4, 5, 6]) {
            const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], [px, py] = pts[i], L = Math.hypot(bx - ax, by - ay), k = ws[i] + 0.3;
            c.beginPath(); c.moveTo(px - ((by - ay) / L) * k, py + ((bx - ax) / L) * k); c.lineTo(px + ((by - ay) / L) * k, py - ((bx - ax) / L) * k); c.stroke();
          }
        } });
      }
      const cm = o.corChapeu || '#aab1ba';
      const domo = () => { c.beginPath(); c.moveTo(9.4, 13.6); c.quadraticCurveTo(8.8, 3.2, 20, 3); c.quadraticCurveTo(31.2, 3.2, 30.6, 13.6); c.closePath(); };
      domo(); c.fillStyle = radial(c, 15.4, 7, 15.5, [[0, clareia(cm, 0.6)], [0.35, cm], [1, sombreia(cm, 0.45)]]); c.fill();
      dentro(c, domo, () => {
        c.fillStyle = 'rgba(31,24,56,.18)'; ell(c, 26.4, 11, 4.4, 4.6); c.fill();
        c.fillStyle = rgba(sombreia(cm, 0.4), 0.5); c.fillRect(19.3, 2, 1.4, 13);
        c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(18.5, 3.4, 0.7, 10);
        c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, 14, 7.6, 2, 1.1); c.fill();
      });
      contorno(c, domo, 1.8);
      const aba = () => rr(c, 8.8, 11.8, 22.4, 3.6, 1.4);
      aba(); c.fillStyle = grad(c, 11.8, 15.4, clareia(cm, 0.25), sombreia(cm, 0.32)); c.fill(); contorno(c, aba, 1.3);
      for (const x of [11.6, 15.8, 24.2, 28.4]) joia(c, x, 13.6, 0.65, clareia(cm, 0.4));
    }
    if (ch === 'estrelado') {
      const cc3 = o.corChapeu || '#2f3f8a';
      const aba = () => ell(c, 20, 10.2, 14, 3.3);
      aba(); c.fillStyle = grad(c, 6.9, 13.5, clareia(cc3, 0.15), sombreia(cc3, 0.35)); c.fill(); contorno(c, aba, 1.6);
      const cone = () => { c.beginPath(); c.moveTo(12.2, 10); c.quadraticCurveTo(15.6, 4.6, 17.4, -2.6); c.quadraticCurveTo(19.6, -8.6, 26.4, -6.6); c.quadraticCurveTo(29.2, -5.4, 30.6, -3.4); c.quadraticCurveTo(26.6, -5.2, 23.2, -2.4); c.quadraticCurveTo(21.4, 1.6, 22.8, 5); c.quadraticCurveTo(24.4, 8, 27.8, 10); c.quadraticCurveTo(20, 12, 12.2, 10); c.closePath(); };
      cone(); c.fillStyle = radial(c, 16, 1, 15, [[0, clareia(cc3, 0.32)], [0.5, cc3], [1, sombreia(cc3, 0.45)]]); c.fill();
      dentro(c, cone, () => {
        c.strokeStyle = rgba(sombreia(cc3, 0.55), 0.5); c.lineWidth = 0.8; c.beginPath(); c.moveTo(20.4, -1.6); c.quadraticCurveTo(19.8, 4, 22.4, 9.6); c.stroke();
        luaIc(c, 16.6, 3.6, 2, '#ffe48a');
        for (const [x, y, r] of [[20.4, 5.8, 1.1], [14.6, 7.2, 0.8], [19, 0.4, 0.8], [23.6, -4.2, 0.7]]) estrela4(c, x, y, r, '#ffe48a');
        c.fillStyle = '#ffe48a'; for (const [x, y] of [[13.4, 4.8], [22.4, 2.6], [18, -2.6], [24.6, 7.4]]) { circ(c, x, y, 0.4); c.fill(); }
        c.fillStyle = grad(c, 6.2, 9.4, '#fbe39a', '#b88a2a'); c.beginPath(); c.moveTo(11, 9.2); c.quadraticCurveTo(20, 11, 29, 9.2); c.lineTo(29, 6.6); c.quadraticCurveTo(20, 8.4, 11, 6.6); c.closePath(); c.fill();
      });
      contorno(c, cone, 1.7);
      const f = () => estrelaN(c, 31, -3.6, 2.4, 1.05, 5, 0.2);
      volume(c, f, '#ffe48a', [28.6, -6, 4.8, 4.8], { lw: 0.9, luz: 0.5, brilho: 0, baixo: 0 });
    }
    if (ch === 'laco') {
      const cor = o.corChapeu || '#e04a6a', esc = sombreia(cor, 0.4);
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const f = () => { c.beginPath(); c.moveTo(X(0.6), 5.8); c.quadraticCurveTo(X(2.6), 9.6, X(5.8), 13.4); c.lineTo(X(3.8), 13.2); c.lineTo(X(3), 15); c.quadraticCurveTo(X(0.6), 10.8, X(-0.8), 6.6); c.closePath(); };
        volume(c, f, s < 0 ? cor : sombreia(cor, 0.08), [Math.min(X(-0.8), X(5.8)), 5.8, 6.6, 9.2], { lw: 1.1, luz: 0.3, brilho: 0, baixo: 0.25 });
      }
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const f = () => { c.beginPath(); c.moveTo(X(1.8), 2.6); c.bezierCurveTo(X(4.2), -1.6, X(9.6), -3.6, X(10.6), -0.6); c.bezierCurveTo(X(11.6), 2.6, X(10.6), 7.6, X(8.6), 8.6); c.bezierCurveTo(X(6.6), 9.6, X(3.6), 7.6, X(1.8), 5.8); c.closePath(); };
        volume(c, f, cor, [s < 0 ? 8.4 : 21.8, -3.4, 9.8, 12.4], { lw: 1.4, luz: 0.4, sombra: 0.45, brilho: s < 0 ? 0.8 : 0.5, textura: () => {
          c.fillStyle = rgba(esc, 0.6); c.beginPath(); c.moveTo(X(1.8), 3); c.bezierCurveTo(X(4.4), 1.2, X(6.8), 1.6, X(7), 4.4); c.bezierCurveTo(X(6.8), 6.6, X(4.4), 6.8, X(1.8), 5.6); c.closePath(); c.fill();
          c.strokeStyle = rgba(esc, 0.65); c.lineWidth = 0.55; c.beginPath(); c.moveTo(X(2.6), 2.2); c.quadraticCurveTo(X(6.2), -1.2, X(9.6), -0.4); c.moveTo(X(2.6), 6.6); c.quadraticCurveTo(X(5.8), 8.4, X(8.4), 7.8); c.stroke();
        } });
      }
      volume(c, () => rr(c, 17.6, 1.4, 4.8, 5.8, 1.7), cor, [17.6, 1.4, 4.8, 5.8], { lw: 1.2, luz: 0.5, brilho: 0.5, textura: () => {
        c.strokeStyle = rgba(esc, 0.6); c.lineWidth = 0.5; c.beginPath(); c.moveTo(18.7, 2); c.quadraticCurveTo(19.3, 4.3, 18.7, 6.6); c.moveTo(21.3, 2); c.quadraticCurveTo(20.7, 4.3, 21.3, 6.6); c.stroke();
      } });
    }
    if (ch === 'festa') {
      const cor = o.corChapeu || '#e8c04a';
      for (const [x, y, a, k] of [[8.2, 1.6, 0.5, '#e04a6a'], [32.4, 3.4, -0.6, '#3d6fb0'], [9.6, 8.8, 1.1, '#5ab04a'], [31, 9.8, 0.3, '#c2453b'], [12.6, -4, -0.4, '#8fd3ff'], [29.4, -5, 0.9, '#ffe48a']]) {
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = OUT; c.fillRect(-1.4, -0.9, 2.8, 1.8); c.fillStyle = k; c.fillRect(-0.95, -0.47, 1.9, 0.94); c.restore();
      }
      const fc = () => { c.beginPath(); c.moveTo(21.2, -7.6); c.lineTo(26.6, 8.4); c.ellipse(20.4, 8.4, 6.2, 1.9, 0, 0, Math.PI); c.closePath(); };
      volume(c, fc, cor, [14.2, -7.6, 12.4, 17.9], { lw: 1.4, luz: 0.45, brilho: 0.6, lx: 0.25, ly: 0.5, textura: () => {
        const meio = (yy) => 21.2 - 0.8 * ((yy + 7.6) / 16), ryY = (yy) => 1.9 * ((yy + 7.6) / 16);
        for (const [y0, y1, k] of [[-3.6, -1.8, '#c2453b'], [0.8, 2.6, '#3d6fb0'], [5.2, 7, '#c2453b']]) { faixaArcos(c, meio(y0), y0, y1, 8.6, ryY(y0) + 0.2); c.fillStyle = k; c.fill(); }
        c.fillStyle = '#fbf6ea'; for (const [x, y] of [[20.4, -4.6], [19.4, -0.4], [22.6, -0.6], [17.6, 4], [21, 4.2], [24.2, 3.8], [21.6, 8.8], [17.4, 8.4]]) { circ(c, x, y, 0.55); c.fill(); }
      } });
      volume(c, () => { c.beginPath(); nuvem(c, 21.3, -8.8, 2.5, 7, 0.3); }, '#fbf6ea', [18.8, -11.3, 5, 5], { lw: 1.1, luz: 0.2, sombra: 0.3, brilho: 0, baixo: 0 });
    }
  }

  // Olhos escuros com o reflexo embaixo e dois brilhos (os idosos têm olhos mais apertados)
  function pesOlhos(c, o) {
    const ry = o.velho ? 1.6 : 2.05;
    for (const x of [16.2, 23.8]) {
      ell(c, x, 19.1, 1.45, ry); c.fillStyle = OUT; c.fill();
      c.fillStyle = 'rgba(138,92,64,.95)'; ell(c, x, 19.1 + ry * 0.52, 1.08, ry * 0.42); c.fill();
      c.fillStyle = '#fff'; circ(c, x - 0.42, 19.1 - ry * 0.42, 0.62); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; circ(c, x + 0.52, 19.1 + ry * 0.4, 0.3); c.fill();
    }
  }

  // Bochechas, olhos, nariz, boca, barba com bigode e os enfeites de rosto
  function pesRosto(c, o, pele) {
    if (!o.barba && !o.olhosAcesos) {
      for (const x of [13.4, 26.6]) { c.save(); c.translate(x, 22.2); c.scale(1, 0.6); c.fillStyle = radial(c, 0, 0, 2.7, [[0, 'rgba(240,110,105,.5)'], [1, 'rgba(240,110,105,0)']]); circ(c, 0, 0, 2.7); c.fill(); c.restore(); }
    }
    if (o.olhosAcesos) {
      for (const x of [16.2, 23.8]) {
        c.fillStyle = OUT; ell(c, x, 19.1, 1.7, 1.9); c.fill();
        c.fillStyle = radial(c, x, 19.1, 2.9, [[0, rgba(o.olhosAcesos, 0.75)], [1, rgba(o.olhosAcesos, 0)]]); circ(c, x, 19.1, 2.9); c.fill();
        c.fillStyle = o.olhosAcesos; ell(c, x, 19.1, 0.95, 1.15); c.fill();
        c.fillStyle = '#fffbea'; circ(c, x - 0.2, 18.8, 0.42); c.fill();
      }
    }
    else pesOlhos(c, o);
    if (o.velho) {
      c.strokeStyle = rgba(sombreia(pele, 0.5), 0.5); c.lineWidth = 0.6;
      for (const s of [-1, 1]) { const x = 20 + s * 6.8; c.beginPath(); c.moveTo(x, 18.4); c.lineTo(x + s * 1.1, 17.8); c.moveTo(x, 19.6); c.lineTo(x + s * 1.2, 19.8); c.stroke(); }
    }
    c.fillStyle = rgba(sombreia(pele, 0.45), 0.4); ell(c, 20.5, 21.7, 0.75, 0.5); c.fill();
    if (o.cicatriz) {
      c.strokeStyle = 'rgba(160,62,62,.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(13.4, 14.8); c.lineTo(17, 22.4); c.stroke();
      c.lineWidth = 0.55; for (const t of [0.25, 0.5, 0.75]) { const x = 13.4 + 3.6 * t, y = 14.8 + 7.6 * t; c.beginPath(); c.moveTo(x - 0.9, y + 0.4); c.lineTo(x + 0.9, y - 0.4); c.stroke(); }
    }
    if (o.barba) pesBarba(c, o.barba, o.barbaLonga);
    else {
      c.strokeStyle = '#8a3a30'; c.lineWidth = 0.8; c.beginPath();
      if (o.bravo || o.olhosAcesos) { c.moveTo(18.9, 24.3); c.quadraticCurveTo(20, 23.6, 21.1, 24.3); } else { c.moveTo(18.8, 23.6); c.quadraticCurveTo(20, 24.6, 21.2, 23.6); }
      c.stroke();
    }
    // v0.14: enfeites de rosto
    const cr = o.corRosto;
    if (o.rosto === 'oculos') {
      c.fillStyle = 'rgba(200,230,255,.3)'; for (const x of [16.2, 23.8]) { circ(c, x, 18.9, 2.9); c.fill(); }
      const armacao = () => { c.beginPath(); c.arc(16.2, 18.9, 3.2, 0, TAU); c.moveTo(27, 18.9); c.arc(23.8, 18.9, 3.2, 0, TAU); c.moveTo(19.4, 18.4); c.quadraticCurveTo(20, 17.6, 20.6, 18.4); c.moveTo(13, 18.4); c.lineTo(10.6, 17.8); c.moveTo(27, 18.4); c.lineTo(29.4, 17.8); };
      armacao(); c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 1.82 : 2.3; c.stroke(); c.strokeStyle = cr; c.lineWidth = 1.1; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.6; for (const x of [16.2, 23.8]) { c.beginPath(); c.moveTo(x - 1.7, 18.6); c.lineTo(x - 0.5, 17.2); c.stroke(); }
    }
    // v0.20.7: óculos escuros, tapa-olho, bigode, máscara e lenço com luz, sombra e os detalhes dos ícones
    if (o.rosto === 'escuros') {
      for (const s of [-1, 1]) traco(c, linhaPts(c, [[20 + s * 7.4, 17.5], [20 + s * 9.9, 17.7]]), 0.7, cr);
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v;
        const f = () => { c.beginPath(); c.moveTo(X(0.9), 16.8); c.lineTo(X(7.7), 16.8); c.quadraticCurveTo(X(8), 20.4, X(6.5), 21.6); c.quadraticCurveTo(X(4.3), 22.6, X(2.3), 21.3); c.quadraticCurveTo(X(0.9), 19.9, X(0.9), 16.8); c.closePath(); };
        f(); c.fillStyle = grad(c, 16.8, 22.4, '#1a1622', '#56487a'); c.fill();
        dentro(c, f, () => { c.save(); c.translate(X(4.3), 19.4); c.rotate(0.7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-1.9, -5, 1.1, 10); c.fillRect(-0.3, -5, 0.45, 10); c.restore(); });
        contorno(c, f, 1.1);
      }
      volume(c, () => rr(c, 11.6, 15.9, 16.8, 1.7, 0.85), cr, [11.6, 15.9, 16.8, 1.7], { lw: 1, luz: 0.5, brilho: 0, baixo: 0, corBrilho: 'rgba(220,210,255,.5)' });
      c.fillStyle = OUT; c.fillRect(19, 17.5, 2, 1);
    }
    if (o.rosto === 'tapa') {
      const tira2 = mistura(cr, '#5a5468', 0.5);
      traco(c, linhaPts(c, [[10.2, 14.4], [20.8, 17.6]]), 0.9, tira2, 'rgba(255,255,255,.25)');
      traco(c, linhaPts(c, [[27, 19.9], [29.9, 20.9]]), 0.9, tira2);
      const f = () => ell(c, 23.8, 19, 3.5, 3);
      volume(c, f, cr, [20.3, 16, 7, 6], { lw: 1.2, luz: 0.55, sombra: 0.4, brilho: 0.7, corBrilho: 'rgba(210,200,255,.45)', textura: () => {
        c.setLineDash([0.7, 0.6]); c.strokeStyle = 'rgba(205,200,220,.7)'; c.lineWidth = 0.4; ell(c, 23.8, 19, 2.7, 2.2); c.stroke(); c.setLineDash([]);
      } });
      c.fillStyle = '#efe8dc'; circ(c, 23.8, 18.6, 1.05); c.fill(); rr(c, 23.2, 19.1, 1.2, 0.9, 0.3); c.fill();
      c.fillStyle = cr; circ(c, 23.4, 18.6, 0.3); c.fill(); circ(c, 24.2, 18.6, 0.3); c.fill();
    }
    if (o.rosto === 'bigode') {
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v * 0.66;
        const pts = [[0, 11.6], [1.8, 11.2], [3.8, 11.6], [5.8, 12.6], [7.6, 13], [9.2, 12.4], [10, 11], [9.6, 9.6], [8.5, 9.2], [7.9, 10]].map(([v, y]) => [X(v), 22.3 + (y - 11.6) * 0.66]);
        const ws = [1.45, 1.5, 1.42, 1.22, 0.98, 0.74, 0.56, 0.45, 0.37, 0.3];
        volume(c, () => tira(c, pts, ws, true), cr, [Math.min(X(0), X(10)), 20.6, 6.8, 3.4], { lw: 0.9, luz: 0.5, sombra: 0.45, brilho: 0, baixo: 0.15, textura: () => {
          c.strokeStyle = rgba(sombreia(cr, 0.5), 0.7); c.lineWidth = 0.35;
          for (const dy of [-0.8, 0.5]) { c.beginPath(); pts.slice(0, 6).forEach(([px, py], i) => (i ? c.lineTo(px, py + dy * ws[i]) : c.moveTo(px, py + dy * ws[i]))); c.stroke(); }
          c.strokeStyle = 'rgba(255,240,220,.35)'; c.beginPath(); pts.slice(0, 5).forEach(([px, py], i) => (i ? c.lineTo(px, py - 0.8 * ws[i]) : c.moveTo(px, py - 0.8 * ws[i]))); c.stroke();
        } });
      }
    }
    if (o.rosto === 'mascara') {
      const y = 19, sx = 0.84, sy = 0.9;
      penaItem(c, 12.4, y - 2.8, -0.5, 7.6, { cor: '#f0c0ff', base: '#c070e0', brilho: '#ffffff', lw: 0.9 });
      const meia = (s) => [[0, -2.6], [3.4, -3.4], [7.2, -3.4], [10.4, -6], [10.6, -2.2], [9.6, 1], [7.4, 3.6], [4.4, 4], [1.6, 2.4], [0, 1.2]].map(([v, dy]) => [20 + s * v * sx, y + dy * sy]);
      const pts = [...meia(1), ...meia(-1).reverse().slice(1, -1)];
      const f = () => poliR(c, pts, 0.7);
      volume(c, f, cr, [11.4, y - 5.2, 17.2, 8.8], { lw: 0, luz: 0.45, sombra: 0.45, brilho: 0, textura: () => {
        c.strokeStyle = rgba(sombreia(cr, 0.5), 0.6); c.lineWidth = 0.45; c.beginPath(); c.moveTo(20, y - 1.6); c.lineTo(20, y + 0.8); c.stroke();
      } });
      borda(c, f, 0, 0, '#e8c04a', 1.3);
      contorno(c, f, 1.1);
      // os olhos aparecem pelos buracos da máscara
      for (const s of [-1, 1]) {
        const X = (v) => 20 + s * v * sx;
        const fo = () => { c.beginPath(); c.moveTo(X(1.9), y - 0.1); c.quadraticCurveTo(X(4.8), y - 4.6, X(8.2), y - 0.6); c.quadraticCurveTo(X(4.9), y + 4, X(1.9), y - 0.1); c.closePath(); };
        fo(); c.fillStyle = pele; c.fill();
        dentro(c, fo, () => pesOlhos(c, o));
        fo(); c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 0.95 : 1.25; c.stroke(); c.strokeStyle = '#e8c04a'; c.lineWidth = 0.5; c.stroke();
        joia(c, X(10.2), y - 5.1 * sy, 0.65, '#e8c04a');
      }
      joia(c, 20, y - 2.3, 0.9, '#ff8ad2');
    }
    if (o.rosto === 'lencoRosto') {
      const f = () => { c.beginPath(); c.moveTo(10.2, 20.6); c.quadraticCurveTo(20, 23.4, 29.8, 20.6); c.quadraticCurveTo(26.4, 25.8, 20.6, 30.6); c.quadraticCurveTo(20, 31.2, 19.4, 30.6); c.quadraticCurveTo(13.6, 25.8, 10.2, 20.6); c.closePath(); };
      volume(c, f, cr, [10.2, 20.6, 19.6, 10.6], { lw: 1.3, luz: 0.35, sombra: 0.45, brilho: 0.7, textura: () => {
        c.fillStyle = 'rgba(255,248,235,.85)';
        for (let i = 0; i < 11; i++) for (let k = 0; k < 6; k++) { circ(c, 10.6 + i * 1.9 + (k % 2) * 0.95, 23.3 + k * 1.6, 0.36); c.fill(); }
        c.strokeStyle = rgba(sombreia(cr, 0.6), 0.6); c.lineWidth = 0.55;
        c.beginPath(); c.moveTo(13.4, 22.5); c.quadraticCurveTo(16.8, 25.6, 19.2, 29.4); c.moveTo(26.6, 22.5); c.quadraticCurveTo(23.2, 25.6, 20.8, 29); c.moveTo(19.4, 23.2); c.quadraticCurveTo(20.6, 24.6, 20.2, 26.6); c.stroke();
        c.fillStyle = rgba(clareia(cr, 0.25), 0.85); c.beginPath(); c.moveTo(8, 20.4); c.quadraticCurveTo(20, 23.2, 32, 20.4); c.lineTo(32, 21.8); c.quadraticCurveTo(20, 24.6, 8, 21.8); c.closePath(); c.fill();
      } });
    }
  }

  function pesBarba(c, cor, longa) {
    const forma = () => {
      c.beginPath(); c.moveTo(10.3, 18.4);
      if (longa) { c.quadraticCurveTo(10, 30, 15.6, 33.6); c.quadraticCurveTo(19, 37.4, 20, 39.6); c.quadraticCurveTo(21, 37.4, 24.4, 33.6); c.quadraticCurveTo(30, 30, 29.7, 18.4); }
      else { c.quadraticCurveTo(10.5, 28.4, 20, 31.4); c.quadraticCurveTo(29.5, 28.4, 29.7, 18.4); }
      c.quadraticCurveTo(27.6, 23.2, 23.6, 23.4);
      c.quadraticCurveTo(20, 22.2, 16.4, 23.4);
      c.quadraticCurveTo(12.4, 23.2, 10.3, 18.4);
      c.closePath();
    };
    forma(); c.fillStyle = radial(c, 16, 22, longa ? 18 : 14, [[0, clareia(cor, 0.2)], [0.55, cor], [1, sombreia(cor, 0.35)]]); c.fill();
    dentro(c, forma, () => {
      c.strokeStyle = rgba(sombreia(cor, 0.4), 0.55); c.lineWidth = 0.7;
      const fim = longa ? 8 : 0;
      for (const [x0, y0, x1, y1] of [[12.6, 22, 14.6, 28 + fim * 0.4], [16.6, 25.4, 17.8, 30 + fim * 0.8], [20, 26.6, 20, 31 + fim], [23.4, 25.4, 22.2, 30 + fim * 0.8], [27.4, 22, 25.4, 28 + fim * 0.4]]) {
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (x0 < 20 ? -0.6 : 0.6), (y0 + y1) / 2, x1, y1); c.stroke();
      }
    });
    contorno(c, forma, 1.4);
    const bigode = () => { c.beginPath(); c.moveTo(20, 22.3); c.quadraticCurveTo(16.6, 21.4, 14.8, 24.4); c.quadraticCurveTo(17.4, 23.8, 20, 24.2); c.quadraticCurveTo(22.6, 23.8, 25.2, 24.4); c.quadraticCurveTo(23.4, 21.4, 20, 22.3); c.closePath(); };
    bigode(); c.fillStyle = grad(c, 21.4, 24.4, clareia(cor, 0.18), sombreia(cor, 0.2)); c.fill(); contorno(c, bigode, 1.1);
    c.fillStyle = 'rgba(70,28,24,.9)'; ell(c, 20, 25.3, 1.2, 0.6); c.fill();
  }

  const PESSOAS = {
    heroi: { roupa: '#e4d1a2', sombraRoupa: '#cbb582', detalhe: '#c2453b', lenco: true },
    npcLia: { roupa: '#5f9e58', sombraRoupa: '#4b8446', saia: true, cabelo: '#e9c060', cabeloLongo: true, detalhe: '#f2e8cc', cinto: '#7a4d28', penteado: 'trancas' },
    npcCurandeira: { roupa: '#f4f0e6', sombraRoupa: '#d9d2c2', saia: true, cabelo: '#9b5a3a', cabeloLongo: true, chapeu: 'tiara', cinto: '#c9a13a', emblema: '#e8c04a' },
    npcGuarda: { roupa: '#8f98a3', sombraRoupa: '#737c87', manga: '#8f98a3', calca: '#3c4652', chapeu: 'elmo', arma: 'lanca', cinto: '#5a3a22', detalhe: '#3d6fb0', ombreiras: '#8f98a3', metal: true },
    npcEspadachim: { roupa: '#b8bfc8', sombraRoupa: '#98a0aa', manga: '#b8bfc8', calca: '#5a3a26', detalhe: '#b53a32', arma: 'espada', cabelo: '#3b2a1e', barba: '#3b2a1e', ombreiras: '#b8bfc8', metal: true },
    npcMago: { roupa: '#5b4a9e', sombraRoupa: '#463884', manga: '#5b4a9e', saia: true, chapeu: 'mago', corChapeu: '#5b4a9e', arma: 'cajado', cinto: '#e8c04a', cabelo: '#e8e4dc', cabeloLongo: true, velho: true },
    npcPatrulheiro: { roupa: '#5d7d3c', sombraRoupa: '#4a6630', calca: '#5a4630', chapeu: 'capuz', corChapeu: '#4a6630', arma: 'arco', capa: '#3f5a2a' },
    npcVidente: { roupa: '#eef1f6', sombraRoupa: '#c9d2e0', saia: true, cabelo: '#e8e0d0', cabeloLongo: true, detalhe: '#4a7fc4', chapeu: 'tiara', cinto: '#4a7fc4' },
    heroiEspadachim: { roupa: '#b8bfc8', sombraRoupa: '#98a0aa', manga: '#b8bfc8', metal: true, ombreiras: '#9aa3ad', calca: '#5a3a26', detalhe: '#c2453b', arma: 'espada', capa: '#c2453b' },
    heroiMago: { roupa: '#5b4a9e', sombraRoupa: '#463884', manga: '#5b4a9e', saia: true, barra: '#e8c04a', chapeu: 'mago', corChapeu: '#4a3c88', arma: 'cajado', cinto: '#e8c04a' },
    heroiPatrulheiro: { roupa: '#5d7d3c', sombraRoupa: '#4a6630', calca: '#5a4630', chapeu: 'bandana', corChapeu: '#3f5a2a', arma: 'arco', capa: '#3f5a2a', cinto: '#7a4d28' },
    heroiVidente: { roupa: '#eef1f6', sombraRoupa: '#c9d2e0', saia: true, barra: '#4a7fc4', detalhe: '#4a7fc4', emblema: '#e8c04a', arma: 'maca', cinto: '#4a7fc4' },
    heroiSombra: { roupa: '#3c3a44', sombraRoupa: '#2c2a33', manga: '#3c3a44', calca: '#2c2a33', chapeu: 'bandana', corChapeu: '#7a2f3a', arma: 'adagas', lenco: true, detalhe: '#7a2f3a', cinto: '#6b4a2a' },
    heroiFeirante: { roupa: '#c08a4a', sombraRoupa: '#a3733a', bolsa: '#8a5a30', calca: '#5a3a22', chapeu: 'gorro', corChapeu: '#3f7a5a', arma: 'machado', detalhe: '#3f7a5a' },
    npcDuarte: { roupa: '#8f98a3', sombraRoupa: '#737c87', manga: '#3d6fb0', calca: '#3c4652', chapeu: 'elmo', arma: 'espada', cinto: '#5a3a22', detalhe: '#ffd23f', barba: '#6a5040', capa: '#3d6fb0', ombreiras: '#aab1ba', metal: true },
    npcAjEspadachim: { roupa: '#a0a8b2', sombraRoupa: '#808892', manga: '#a0a8b2', calca: '#4a3a2a', detalhe: '#3d6fb0', arma: 'espada', cabelo: '#2a1d15', barba: '#2a1d15', capa: '#3d6fb0', ombreiras: '#a0a8b2', metal: true },
    npcAjArqueira: { roupa: '#7a9a4a', sombraRoupa: '#62803a', saia: true, cabelo: '#c86a2a', cabeloLongo: true, chapeu: 'bandana', corChapeu: '#3d6fb0', arma: 'arco', cinto: '#7a4d28', penteado: 'rabo' },
    npcAjCurandeira: { roupa: '#f4f0e6', sombraRoupa: '#d9d2c2', saia: true, cabelo: '#e8c060', cabeloLongo: true, chapeu: 'tiara', detalhe: '#3d6fb0', emblema: '#3d6fb0', arma: 'maca', cinto: '#3d6fb0' },
    npcMercador: { roupa: '#3f7a6a', sombraRoupa: '#2f6456', manga: '#e8d8b8', calca: '#4a3a2a', chapeu: 'pena', corChapeu: '#7a2f3a', corPena: '#3fb0a0', cabelo: '#2a1d15', barba: '#2a1d15', capa: '#c8a050', cinto: '#e8c04a', detalhe: '#e8c04a', lenco: true },
    npcAbilio: { roupa: '#6a4a8a', sombraRoupa: '#563a72', manga: '#f1ead8', calca: '#3c3444', chapeu: 'cartola', corChapeu: '#2c2a33', cabelo: '#d8d0c8', barba: '#d8d0c8', rosto: 'oculos', corRosto: '#c9a13a', cinto: '#e8c04a', detalhe: '#e04a6a', velho: true },
    npcFlorinda: { roupa: '#e88ab0', sombraRoupa: '#cc7096', saia: true, cabelo: '#d8d0c8', cabeloLongo: true, chapeu: 'palha', corChapeu: '#e8c86a', detalhe: '#ffffff', cinto: '#7a9a5a', velho: true },
    npcGuardia: { roupa: '#3d6fb0', sombraRoupa: '#2f5a94', saia: true, cabelo: '#2a1d15', cabeloLongo: true, chapeu: 'tiara', detalhe: '#ffd23f', cinto: '#ffd23f', emblema: '#ffd23f', capa: '#2a4a7a' },
    npcJoca: { roupa: '#5a7fb0', sombraRoupa: '#486a96', manga: '#e8dcc0', calca: '#4a6a9a', chapeu: 'palha', corChapeu: '#e8c86a', cabelo: '#6a4a2a', barba: '#8a6a4a', cinto: '#7a4d28' },
    npcTiao: { roupa: '#b53a32', sombraRoupa: '#94302a', manga: '#b53a32', calca: '#3c4652', chapeu: 'gorro', corChapeu: '#4a6630', cabelo: '#3b2a1e', barba: '#3b2a1e', arma: 'machado', cinto: '#5a3a22', detalhe: '#2a2a2a' },
    npcVendedor: { roupa: '#f1ead8', sombraRoupa: '#d8cfba', manga: '#7a9a5a', calca: '#4a3a2a', chapeu: 'gorro', corChapeu: '#b53a32', cabelo: '#9a8a7a', barba: '#9a8a7a', cinto: '#7a4d28', velho: true },
    npcViajante: { roupa: '#9a7a5a', sombraRoupa: '#7f6448', calca: '#4a3a2a', capa: '#6b5a44', cabelo: '#3b2a1e', detalhe: '#f4efe2', lenco: true },
    npcFerreira: { roupa: '#8a5a3a', sombraRoupa: '#704630', manga: '#f0c6a0', saia: true, cabelo: '#c4522a', cabeloLongo: true, detalhe: '#3a2e24', arma: 'maca', cinto: '#3a2e24', penteado: 'rabo' },
    npcSombra: { roupa: '#3c3a44', sombraRoupa: '#2c2a33', manga: '#3c3a44', calca: '#2c2a33', chapeu: 'capuz', corChapeu: '#2c2a33', detalhe: '#7a2f3a', cinto: '#6b4a2a' },
    npcFeirante: { roupa: '#c08a4a', sombraRoupa: '#a3733a', calca: '#5a3a22', chapeu: 'gorro', corChapeu: '#7a4d28', detalhe: '#3f7a5a', cabelo: '#5a3a22', barba: '#5a3a22' },
    heroiCavaleiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', ombreiras: '#aab1ba', calca: '#3a2e24', chapeu: 'elmo', arma: 'montante', capa: '#7a1f28', detalhe: '#e8c04a', cinto: '#5a3a22' },
    heroiGuardiao: { roupa: '#d8dde4', sombraRoupa: '#b8bfc8', manga: '#d8dde4', metal: true, ombreiras: '#aab1ba', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#e8c04a', capa: '#3a5a90', detalhe: '#3a5a90', cinto: '#3a5a90' },
    heroiArcanjo: { roupa: '#f4f0e6', sombraRoupa: '#ddd5c4', manga: '#f4f0e6', saia: true, barra: '#e8c04a', chapeu: 'aureola', asas: true, arma: 'cajado', cinto: '#e8c04a', detalhe: '#e8c04a' },
    heroiSabio: { roupa: '#3f7a5a', sombraRoupa: '#2f6248', manga: '#3f7a5a', saia: true, barra: '#c9a13a', chapeu: 'mago', corChapeu: '#2f6248', arma: 'livro', cinto: '#c9a13a', emblema: '#e8c04a' },
    heroiCacador: { roupa: '#6a5a3a', sombraRoupa: '#54472e', calca: '#4a3a26', chapeu: 'pena', corChapeu: '#3f5a2a', corPena: '#c4522a', arma: 'arco', capa: '#4a6630', cinto: '#7a4d28' },
    heroiBardo: { roupa: '#a0306a', sombraRoupa: '#82265a', manga: '#f4e8c8', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#5a3a8a', arma: 'arco', detalhe: '#e8c04a', capa: '#5a3a8a' },
    npcCavaleiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', calca: '#3a2e24', arma: 'montante', capa: '#7a1f28', detalhe: '#e8c04a', cabelo: '#c4522a', cabeloLongo: true, penteado: 'rabo', ombreiras: '#9aa3ad' },
    npcGuardiao: { roupa: '#d8dde4', sombraRoupa: '#b8bfc8', manga: '#d8dde4', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#e8c04a', capa: '#3a5a90', barba: '#8a6a4a', ombreiras: '#e8c04a', metal: true },
    npcArcanjo: { roupa: '#f4f0e6', sombraRoupa: '#ddd5c4', manga: '#f4f0e6', saia: true, chapeu: 'aureola', asas: true, arma: 'cajado', cabelo: '#f0d070', cabeloLongo: true, cinto: '#e8c04a' },
    npcSabio: { roupa: '#3f7a5a', sombraRoupa: '#2f6248', manga: '#3f7a5a', saia: true, chapeu: 'mago', corChapeu: '#2f6248', arma: 'livro', barba: '#ece8e0', cinto: '#c9a13a', cabelo: '#ece8e0', barbaLonga: true, velho: true },
    npcCacador: { roupa: '#6a5a3a', sombraRoupa: '#54472e', calca: '#4a3a26', chapeu: 'pena', corChapeu: '#3f5a2a', corPena: '#c4522a', arma: 'arco', capa: '#4a6630', cabelo: '#2a1d15', cabeloLongo: true, penteado: 'trancas' },
    npcBardo: { roupa: '#a0306a', sombraRoupa: '#82265a', manga: '#f4e8c8', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#5a3a8a', arma: 'arco', detalhe: '#e8c04a', cabelo: '#e9c060' },
    heroiSacerdote: { roupa: '#f4f1ea', sombraRoupa: '#d8d2c4', manga: '#f4f1ea', saia: true, barra: '#c9a13a', detalhe: '#c9a13a', emblema: '#c9a13a', arma: 'maca', capa: '#6a4aa0', cinto: '#6a4aa0', chapeu: 'mago', corChapeu: '#f4f1ea' },
    npcSacerdote: { roupa: '#f4f1ea', sombraRoupa: '#d8d2c4', manga: '#f4f1ea', saia: true, detalhe: '#c9a13a', emblema: '#c9a13a', arma: 'maca', capa: '#6a4aa0', cinto: '#6a4aa0', chapeu: 'capuz', corChapeu: '#6a4aa0', cabelo: '#e8e4dc', velho: true },
    heroiMonge: { roupa: '#e8902a', sombraRoupa: '#c8761e', contas: '#7a4a2a', manga: false, calca: '#8a3a1e', chapeu: 'bandana', corChapeu: '#c2453b', arma: 'manoplas', cinto: '#5a2a1a', lenco: true, detalhe: '#c2453b' },
    npcMonge: { roupa: '#e8902a', sombraRoupa: '#c8761e', calca: '#8a3a1e', arma: 'manoplas', cinto: '#5a2a1a', barba: '#e8e4dc', cabelo: '#e8e4dc', velho: true },
    heroiLamina: { roupa: '#2a2833', sombraRoupa: '#1e1c26', manga: '#2a2833', calca: '#1e1c26', chapeu: 'capuz', corChapeu: '#1e1c26', arma: 'katar', lenco: true, detalhe: '#a02a3a', capa: '#4a1a24', cinto: '#a02a3a' },
    npcLamina: { roupa: '#2a2833', sombraRoupa: '#1e1c26', manga: '#2a2833', calca: '#1e1c26', chapeu: 'capuz', corChapeu: '#4a4a5a', arma: 'katar', lenco: true, detalhe: '#a02a3a', capa: '#4a1a24' },
    heroiTrapaceiro: { roupa: '#5a3a5a', sombraRoupa: '#462c46', manga: '#e8dcc0', calca: '#3a2e24', chapeu: 'pena', corChapeu: '#2a2833', corPena: '#e8c04a', arma: 'arco', lenco: true, detalhe: '#e8c04a', cinto: '#7a4d28' },
    npcTrapaceiro: { roupa: '#5a3a5a', sombraRoupa: '#462c46', manga: '#e8dcc0', saia: true, chapeu: 'pena', corChapeu: '#2a2833', corPena: '#e8c04a', arma: 'arco', detalhe: '#e8c04a', cabelo: '#2a1d15', cabeloLongo: true },
    heroiForjador: { roupa: '#7a4d28', sombraRoupa: '#633e20', avental: '#5a3a24', manga: '#e8dcc0', calca: '#3a2e24', chapeu: 'bandana', corChapeu: '#3a2e24', arma: 'martelo', detalhe: '#9aa3ad', cinto: '#3a2e24', emblema: '#e8702a' },
    npcForjador: { roupa: '#7a4d28', sombraRoupa: '#633e20', manga: '#f0c6a0', calca: '#3a2e24', arma: 'martelo', detalhe: '#9aa3ad', cinto: '#3a2e24', barba: '#e8e4dc', cabelo: '#e8e4dc', velho: true },
    heroiAlquimista: { roupa: '#e8e4dc', sombraRoupa: '#cfc8bb', frascos: ['#4ab07a', '#e04a6a'], manga: '#e8e4dc', calca: '#3a5a4a', chapeu: 'gorro', corChapeu: '#3f7a5a', arma: 'espada', detalhe: '#4ab07a', cinto: '#7a4d28', capa: '#3f7a5a' },
    npcAlquimista: { roupa: '#e8e4dc', sombraRoupa: '#cfc8bb', manga: '#e8e4dc', saia: true, arma: 'livro', detalhe: '#4ab07a', cinto: '#7a4d28', cabelo: '#5a3a8a', cabeloLongo: true, capa: '#3f7a5a', penteado: 'coque' },
    npcEstabulo: { roupa: '#7a9a5a', sombraRoupa: '#647f4a', calca: '#5a3a22', chapeu: 'palha', corChapeu: '#e8c86a', lenco: true, detalhe: '#c2453b', barba: '#7a5a3a' },
    escudeiro: { roupa: '#b0303a', sombraRoupa: '#8f2430', manga: '#9aa3ad', calca: '#3a2e24', chapeu: 'elmo', arma: 'espada', detalhe: '#e8c04a', ombreiras: '#9aa3ad' },
    saqueador: { roupa: '#7a5a3a', sombraRoupa: '#634830', manga: '#f0c6a0', calca: '#3a2e24', chapeu: 'bandana', corChapeu: '#b53a32', arma: 'espada', barba: '#2a1d15', pele: '#d9a57c', bravo: true, cicatriz: true },
  };

  // ---------- prédios em perspectiva isométrica ----------
  // Todo prédio é uma caixa w×h casas, com paredes e telhado; a textura é fatiada em
  // tiras verticais para cada tira ter sua própria profundidade (ver jogo.js).
  // v0.20.5: "estilo" escolhe um desenho próprio (desenhaEstilo). muroX e muroY são os trechos da muralha de
  // Valdora (o mapa escolhe com a opção arte); o muro comum é o pedaço solto das Ruínas Celestes.
  const PREDIOS = {
    casaVermelha: { w: 4, h: 3, parede: '#efe2c4', paredeS: '#d6c7a5', telhado: '#c4523d', alt: 30, altT: 26, porta: true, janelas: 2, enxaimel: true, alicerce: true, chamine: true },
    casaAzul: { w: 3, h: 4, parede: '#ede6d6', paredeS: '#d2c9b6', telhado: '#4a78b0', alt: 30, altT: 26, porta: true, janelas: 2, alicerce: true, chamine: true },
    casaVerde: { w: 5, h: 4, parede: '#e8dcc0', paredeS: '#cfc1a0', telhado: '#4f8a4a', alt: 34, altT: 30, porta: true, janelas: 3, enxaimel: true, alicerce: true, chamine: true },
    templo: { w: 7, h: 6, parede: '#f4f1ea', paredeS: '#dad5ca', telhado: '#d6a93c', alt: 54, altT: 30, estilo: 'templo' },
    muro: { w: 1, h: 1, parede: '#b4ada0', paredeS: '#979084', telhado: '#cfc8bb', alt: 38, altT: 0, estilo: 'muro' },
    muroX: { w: 1, h: 1, parede: '#b4ada0', paredeS: '#979084', telhado: '#cfc8bb', alt: 38, altT: 0, estilo: 'muro', lado: 'x' },
    muroY: { w: 1, h: 1, parede: '#b4ada0', paredeS: '#979084', telhado: '#cfc8bb', alt: 38, altT: 0, estilo: 'muro', lado: 'y' },
    torre: { w: 1, h: 1, parede: '#aea79a', paredeS: '#908a7e', telhado: '#7d4a3a', alt: 58, altT: 26, estilo: 'torre' },
    fonte: { w: 3, h: 3, parede: '#c9c2b4', paredeS: '#aaa395', telhado: '#5aa8de', alt: 9, altT: 0, fonte: true, estilo: 'fonte' },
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
    if (p.estilo) { desenhaEstilo(c, p, md); return; } // v0.20.5: templo, muro, torre e fonte
    const { T, R, B, L } = md;
    const up = (q, a) => [q[0], q[1] - a];
    const a = p.alt;
    const sombraChao = () => { c.fillStyle = 'rgba(0,0,0,.18)'; poli(c, [[T[0], T[1] + 3], [R[0] + 5, R[1] + 3], [B[0], B[1] + 6], [L[0] - 5, L[1] + 3]]); c.fill(); };
    sombraChao();
    const naFace = (P, Q, t, h) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - h];
    const faixa = (P, Q, h0, h1, t0 = 0, t1 = 1) => poli(c, [naFace(P, Q, t0, h0), naFace(P, Q, t1, h0), naFace(P, Q, t1, h1), naFace(P, Q, t0, h1)]);
    const linhaFace = (P, Q, t0, h0, t1, h1) => { c.beginPath(); c.moveTo(...naFace(P, Q, t0, h0)); c.lineTo(...naFace(P, Q, t1, h1)); c.stroke(); };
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
        const hb = Math.min(8, a * 0.3);
        for (let i = 0; i < 4; i++) { faixa(P, Q, (hb * i) / 4, (hb * (i + 1)) / 4); c.fillStyle = `rgba(40,25,20,${0.16 - i * 0.04})`; c.fill(); }
        if (p.altT) { faixa(P, Q, a - 7, a); c.fillStyle = 'rgba(70,40,25,.2)'; c.fill(); faixa(P, Q, a - 3.5, a); c.fill(); }
      });
      if (p.alicerce) {
        faixa(P, Q, 0, 5); c.fillStyle = P === L ? '#b5ac9d' : '#968e81'; c.fill();
        dentro(c, () => faixa(P, Q, 0, 5), () => {
          c.strokeStyle = 'rgba(50,40,30,.45)'; c.lineWidth = 0.9;
          linhaFace(P, Q, 0, 2.5, 1, 2.5);
          const passo = 9 / Math.hypot(Q[0] - P[0], Q[1] - P[1]);
          for (let fila = 0; fila < 2; fila++) for (let t = passo * (fila ? 0.5 : 1); t < 1; t += passo) linhaFace(P, Q, t, fila * 2.5, t, fila * 2.5 + 2.5);
        });
        c.strokeStyle = 'rgba(42,29,21,.7)'; c.lineWidth = 1.2; linhaFace(P, Q, 0, 5, 1, 5);
      }
    }
    if (p.enxaimel) {
      for (const [P, Q, ocupado] of [[L, B, porta ? [[porta[0] - 0.03, porta[1] + 0.03]] : []], [B, R, jan.map(([t1, t2]) => [t1 - 0.07, t2 + 0.07])]]) {
        const dt = 13 / Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        c.strokeStyle = '#6b4528'; c.lineWidth = 2.6;
        linhaFace(P, Q, 0, a * 0.55, 1, a * 0.55);
        for (const t0 of [0, 0.5, 1]) {
          linhaFace(P, Q, t0, 0, t0, a);
          for (const lado of [-1, 1]) {
            const t1 = t0 + lado * dt;
            if (t1 < 0 || t1 > 1 || ocupado.some(([u, v]) => Math.max(u, Math.min(t0, t1)) < Math.min(v, Math.max(t0, t1)))) continue;
            linhaFace(P, Q, t0, a - 1, t1, a * 0.55);
          }
        }
      }
    }
    if (porta) {
      const [t1, t2] = porta, ph = Math.min(22, a * 0.7);
      const q = (t, h) => naFace(L, B, t, h);
      poli(c, [q(t1 - 0.025, 0), q(t2 + 0.025, 0), q(t2 + 0.025, ph + 2.2), q(t1 - 0.025, ph + 2.2)]); pinta(c, '#56371f', 1.4);
      const folha = () => poli(c, [q(t1, 0), q(t2, 0), q(t2, ph), q(t1, ph)]);
      folha(); c.fillStyle = '#84552f'; c.fill();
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
    telhadoQuatroAguas(c, p, up(T, a), up(R, a), up(B, a), up(L, a));
    if (p.chamine) chamine(c, p, md);
  }

  // Telhado de quatro águas com telhas, cumeeiras claras e beiral (o das casas). Devolve o ápice e os cantos.
  function telhadoQuatroAguas(c, p, Tu, Ru, Bu, Lu) {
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
    return { ap, Tr, Rr, Br, Lr };
  }
  // Telhas numa água retangular: o beiral vai de P a Q e a cumeeira de P2 a Q2 (as fileiras ficam paralelas a eles)
  function telhasRetas(c, P, Q, P2, Q2) {
    const lerp = (U, V, f) => [U[0] + (V[0] - U[0]) * f, U[1] + (V[1] - U[1]) * f];
    const ex = Q[0] - P[0], ey = Q[1] - P[1];
    const n = Math.max(3, Math.round(Math.abs(ex * (P2[1] - P[1]) - ey * (P2[0] - P[0])) / Math.hypot(ex, ey) / 5.5));
    const passo = [(P[0] - P2[0]) / n, (P[1] - P2[1]) / n];
    c.lineWidth = 1;
    for (let k = 0; k < n; k++) {
      const a0 = lerp(P, P2, k / n), b0 = lerp(Q, Q2, k / n), fol = k % 2 ? 0.5 : 0;
      const m = Math.max(2, Math.round(Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) / 7));
      c.beginPath();
      for (let j = -1; j <= m; j++) {
        const s0 = (j + fol) / m, s1 = (j + 1 + fol) / m, u = lerp(a0, b0, s0), v = lerp(a0, b0, s1), md = lerp(a0, b0, (s0 + s1) / 2);
        if (j === -1) c.moveTo(...u);
        c.quadraticCurveTo(md[0] + passo[0] * 0.55, md[1] + passo[1] * 0.55, v[0], v[1]);
      }
      c.strokeStyle = 'rgba(40,10,0,.3)'; c.stroke();
      c.save(); c.translate(-passo[0] * 0.18, -passo[1] * 0.18); c.strokeStyle = 'rgba(255,235,215,.16)'; c.stroke(); c.restore();
    }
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
  function ave(c, cor, peito, bico, olho) {
    const escura = sombreia(cor, 0.22);
    const asaT = () => { c.beginPath(); c.moveTo(14, 13.6); c.quadraticCurveTo(6, 1, 1.2, 4.6); c.lineTo(2.8, 6.8); c.lineTo(1.4, 8.6); c.lineTo(4, 10); c.lineTo(3.4, 12.4); c.lineTo(7.4, 13); c.quadraticCurveTo(10, 16, 13, 17.6); c.closePath(); };
    volume(c, asaT, escura, [1.2, 1, 12.8, 16.6], { brilho: 0.8, lw: 1.5 });
    volume(c, () => poli(c, [[8.6, 15], [1, 19.4], [2.4, 21.2], [4.6, 20.4], [5.4, 22.2], [10, 18.6]]), escura, [1, 15, 9, 7.2], { brilho: 0, lw: 1.4 });
    const asaF = () => { c.beginPath(); c.moveTo(15.4, 12.6); c.quadraticCurveTo(22, -1.4, 30.6, 1.4); c.lineTo(28.2, 3.6); c.lineTo(30, 5.2); c.lineTo(26.6, 6.2); c.lineTo(27.6, 8.4); c.lineTo(23.4, 8.6); c.quadraticCurveTo(21, 12, 18.6, 15); c.closePath(); };
    volume(c, asaF, cor, [15.4, 0, 15.2, 15], { lw: 1.5, textura: () => {
      c.fillStyle = clareia(cor, 0.25); c.beginPath(); c.moveTo(16, 12); c.quadraticCurveTo(21.6, 1.4, 29.6, 2); c.lineTo(25.6, 4.6); c.quadraticCurveTo(21.4, 7, 18.6, 12.6); c.closePath(); c.fill();
      c.strokeStyle = sombreia(cor, 0.35); c.lineWidth = 0.6; c.beginPath(); c.moveTo(20.6, 9.6); c.lineTo(27, 5.6); c.moveTo(19.6, 12); c.lineTo(24.4, 8.4); c.stroke();
    } });
    volume(c, () => ell(c, 17, 15, 9, 6), cor, [8, 9, 18, 12], { lw: 1.7, textura: () => {
      c.fillStyle = peito; ell(c, 19.4, 17.4, 5.4, 3.5); c.fill();
      c.strokeStyle = sombreia(peito, 0.3); c.lineWidth = 0.6;
      for (const [x, y] of [[17.6, 16.4], [20.4, 16.6], [18.8, 18.6], [21.6, 18.4]]) { c.beginPath(); c.moveTo(x - 0.8, y - 0.5); c.lineTo(x, y + 0.3); c.lineTo(x + 0.8, y - 0.5); c.stroke(); }
    } });
    volume(c, () => circ(c, 24.6, 10.2, 5.4), cor, [19.2, 4.8, 10.8, 10.8], { lw: 1.6 });
    const bicoC = () => { c.beginPath(); c.moveTo(28.4, 8.2); c.quadraticCurveTo(31.6, 8.4, 31.8, 11.8); c.quadraticCurveTo(31, 11.2, 29.6, 12.2); c.lineTo(28.6, 12.4); c.closePath(); };
    volume(c, bicoC, bico, [28.4, 8.2, 3.4, 4.2], { brilho: 0, lw: 1.1 });
    olhoIris(c, 26, 9.4, 1.25, olho || '#5a3a1a');
  }

  // Montaria desenhada embaixo do herói (cavalo, cervo ou lobo).
  // v0.20.7: o bicho tem volume e fica de lado, virado para a direita: as pernas de longe são mais escuras, o corpo e o
  // pescoço são uma forma só, com manta, sela, arreio e rédeas até a mão direita do herói (47,5; 49,6). A perna do herói
  // aparece no estribo (o: as cores dele; com saia, a túnica cai sobre o flanco). desenharCavaleiro() desenha o herói em
  // (16, 6). Cascos e patas acabam em y = 75,6, onde fica o chão (G.origemHeroi).
  function montaria(c, tipo, desenharCavaleiro, o) { comLinhaFina(() => corpoMontaria(c, tipo, desenharCavaleiro, o)); }
  function corpoMontaria(c, tipo, desenharCavaleiro, o = {}) {
    const T = {
      cavalo: { cor: '#8a5a32', crina: '#3a2418', claro: '#f4ead6' },
      cervo: { cor: '#b07c50', crina: '#7a5232', claro: '#f4ead6' },
      lobo: { cor: '#8f929c', crina: '#6e717c', claro: '#e4e6ea' },
    };
    const bicho = T[tipo] ? tipo : 'cavalo', { cor, crina, claro } = T[bicho];
    const longe = sombreia(cor, 0.3), cascoCor = '#3a2a22', dy = bicho === 'lobo' ? 0.8 : 0;
    const perna = (x, frente, deLonge) => {
      const k = deLonge ? longe : cor, f = bicho === 'cervo' ? 0.74 : bicho === 'lobo' ? 1.08 : 1;
      const pts = frente ? curvaPts([x, 58], [x + 0.8, 63.6], [x - 0.6, 67.6], [x, 72.8], 8) : curvaPts([x + 2, 57], [x - 3.6, 61.6], [x + 1, 66.4], [x, 72.8], 8);
      const ws = pts.map((p, i) => Math.max(frente ? 1.55 : 1.6, (frente ? 3.2 : 4.6) - i * (frente ? 0.42 : 0.75)) * f);
      volume(c, () => tira(c, pts, ws), k, [x - 4.6, 57, 9.2, 15.8], { lw: 1.5, luz: deLonge ? 0.1 : 0.28, sombra: 0.35, brilho: 0, baixo: 0, lx: 0.15 });
      if (bicho === 'lobo') {
        volume(c, () => ell(c, x + 0.9, 74, 2.7, 1.65), k, [x - 1.8, 72.35, 5.4, 3.3], { lw: 1.3, luz: deLonge ? 0.1 : 0.25, brilho: 0, baixo: 0 });
        c.strokeStyle = rgba(sombreia(k, 0.55), 0.8); c.lineWidth = 0.45;
        c.beginPath(); c.moveTo(x + 1.5, 73.4); c.lineTo(x + 1.6, 75.3); c.moveTo(x + 2.7, 73.6); c.lineTo(x + 2.8, 75.1); c.stroke();
      } else if (bicho === 'cervo') {
        volume(c, () => poli(c, [[x - 1.3, 72.4], [x + 1.4, 72.4], [x + 1.9, 75.6], [x - 1.5, 75.6]]), cascoCor, [x - 1.5, 72.4, 3.4, 3.2], { lw: 1.1, luz: 0.3, brilho: 0, baixo: 0 });
        c.strokeStyle = OUT; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x + 0.3, 73.8); c.lineTo(x + 0.3, 75.6); c.stroke();
      } else {
        volume(c, () => rr(c, x - 2.1, 72.3, 4.2, 3.3, 0.9), cascoCor, [x - 2.1, 72.3, 4.2, 3.3], { lw: 1.2, luz: 0.3, brilho: 0, baixo: 0 });
        c.fillStyle = rgba(claro, deLonge ? 0.45 : 0.7); rr(c, x - 1.7, 71.2, 3.4, 1.2, 0.5); c.fill();
      }
    };
    // ----- cauda (atrás de tudo) -----
    if (bicho === 'cavalo') {
      const fc = () => { c.beginPath(); c.moveTo(17.6, 55.4); c.bezierCurveTo(11.6, 55.4, 8.6, 60.4, 8.4, 66); c.bezierCurveTo(8.2, 69.6, 7, 72.4, 5.4, 73.8); c.bezierCurveTo(9.4, 73.6, 12.4, 70.4, 13.2, 66.4); c.bezierCurveTo(13.8, 62.6, 15.4, 60.4, 18.2, 59.8); c.closePath(); };
      volume(c, fc, crina, [5.4, 55.4, 12.8, 18.4], { lw: 1.6, luz: 0.35, brilho: 0.7, baixo: 0, textura: () => {
        c.strokeStyle = rgba(clareia(crina, 0.4), 0.7); c.lineWidth = 0.55;
        for (const d of [0, 1.6, 3]) { c.beginPath(); c.moveTo(16 - d, 56.6 + d * 0.3); c.bezierCurveTo(11.4 - d * 0.6, 58.4, 10.6 - d * 0.4, 64, 8.6 - d * 0.4, 71.4 - d); c.stroke(); }
      } });
    } else if (bicho === 'lobo') {
      const fc = () => {
        c.beginPath(); c.moveTo(17.6, 56.8); c.bezierCurveTo(11.6, 56.6, 6.6, 60, 5.4, 65.2);
        for (const [x, y] of [[4.6, 67.4], [5.2, 68.8], [3.6, 71.4], [6.4, 70.6], [7.2, 72.4], [8.8, 70.2], [10.4, 70.6]]) c.lineTo(x, y);
        c.bezierCurveTo(11.2, 66.6, 13.8, 62.6, 18, 61.6); c.closePath();
      };
      volume(c, fc, cor, [3.6, 56.6, 14.4, 15.8], { lw: 1.6, luz: 0.35, brilho: 0.7, baixo: 0, textura: () => {
        c.fillStyle = claro; c.beginPath(); c.moveTo(2, 68.4); c.quadraticCurveTo(6.4, 66.4, 11.4, 68.6); c.lineTo(11.4, 74); c.lineTo(2, 74); c.closePath(); c.fill();
        c.strokeStyle = rgba(sombreia(cor, 0.5), 0.6); c.lineWidth = 0.5;
        for (const [x, y] of [[13.6, 58.6], [10.4, 60], [8, 62.6], [12.4, 62.4], [9.4, 65.4]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.4, y + 1.6); c.stroke(); }
      } });
    } else {
      const fc = () => { c.beginPath(); c.moveTo(17.8, 54.4); c.bezierCurveTo(15.6, 51.6, 12, 51.6, 11.4, 54.4); c.bezierCurveTo(10.8, 57, 13.8, 59, 17.6, 58.6); c.closePath(); };
      volume(c, fc, claro, [11, 51.6, 7, 7.4], { lw: 1.4, luz: 0.2, sombra: 0.25, brilho: 0, baixo: 0, textura: () => {
        c.fillStyle = cor; c.beginPath(); c.moveTo(18, 52.6); c.bezierCurveTo(15.2, 50.6, 12, 51.2, 11.2, 54.2); c.quadraticCurveTo(14, 53, 18, 55.4); c.closePath(); c.fill();
      } });
    }
    // ----- pernas de longe, pernas de perto e o cavaleiro (o corpo cobre o alto das pernas e as pernas do herói) -----
    perna(24.6, false, true); perna(54, true, true);
    perna(19.6, false, false); perna(48.8, true, false);
    desenharCavaleiro();
    // ----- corpo e pescoço numa forma só -----
    const fCorpo = () => {
      c.beginPath();
      if (bicho === 'cavalo') {
        c.moveTo(17, 56); c.bezierCurveTo(22.4, 50.2, 31, 51.4, 38, 51.6); c.bezierCurveTo(44, 51.8, 48.6, 50.6, 51.2, 47.6); c.bezierCurveTo(53.8, 44.4, 56.4, 40.4, 59.6, 38.6);
        c.lineTo(62.4, 48.4); c.bezierCurveTo(60.8, 53, 59.8, 57.6, 58.8, 61.2); c.bezierCurveTo(57.6, 65.4, 52.6, 67.6, 46, 67.8); c.bezierCurveTo(38, 68.4, 28, 68.2, 21.6, 66.8); c.bezierCurveTo(14.4, 64.8, 13.2, 59.8, 17, 56);
      } else if (bicho === 'cervo') {
        c.moveTo(17.4, 55.4); c.bezierCurveTo(22, 50.6, 31, 51.6, 38, 51.8); c.bezierCurveTo(44, 52, 48.4, 51.2, 50.6, 48.4); c.bezierCurveTo(52.6, 45.6, 54.6, 41.4, 57.4, 39.4);
        c.lineTo(61.2, 46.4); c.bezierCurveTo(59.6, 50.6, 58.4, 56, 57.6, 60.2); c.bezierCurveTo(56.6, 64.6, 52.6, 66.6, 46.4, 66.8); c.bezierCurveTo(38, 67.4, 28.6, 67.2, 22.4, 65.8); c.bezierCurveTo(15.6, 64.2, 14, 59.2, 17.4, 55.4);
      } else {
        c.moveTo(16.4, 57.2); c.bezierCurveTo(21, 52.4, 30, 52.6, 38, 52.4); c.bezierCurveTo(44.6, 52.2, 49.6, 50.4, 52.4, 47.2); c.bezierCurveTo(54.6, 44.8, 56.8, 43, 59.4, 42.4);
        c.lineTo(62, 50.6); c.bezierCurveTo(60.6, 54.4, 59.6, 58.4, 58.4, 61.6); c.quadraticCurveTo(57.6, 64.8, 55.2, 66.2);
        for (let i = 0; i <= 10; i++) c.lineTo(54 - i * 3.2, 66.6 + Math.sin((i / 10) * Math.PI) * 0.6 + (i % 2) * 1.3);
        c.bezierCurveTo(16.4, 66, 13.2, 61, 16.4, 57.2);
      }
      c.closePath();
    };
    volume(c, fCorpo, cor, [13, 38, 50, 30], { lw: 2, luz: 0.32, sombra: 0.42, brilho: 1, baixo: 0.28, lx: 0.3, ly: 0.18, raio: 0.9, textura: () => {
      // anca e paleta da perna de perto, e a barriga
      c.strokeStyle = rgba(sombreia(cor, 0.5), 0.5); c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(19.4, 56.4 + dy); c.bezierCurveTo(24.6, 56.6 + dy, 27, 61.6, 25.4, 66.6); c.stroke();
      c.beginPath(); c.moveTo(51.6, 53.8 + dy); c.bezierCurveTo(48.6, 57, 48, 61.4, 49.8, 66); c.stroke();
      c.fillStyle = rgba(clareia(cor, 0.5), 0.35); ell(c, 20.4, 58.4 + dy, 3.4, 2.2); c.fill(); ell(c, 54.6, 52.4 + dy, 2.2, 3.2); c.fill();
      if (bicho === 'cervo') {
        c.fillStyle = claro; c.beginPath(); c.moveTo(20, 64.4); c.bezierCurveTo(30, 63, 44, 63, 55.6, 62); c.lineTo(58, 70); c.lineTo(18, 70); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(61.6, 46.4); c.bezierCurveTo(58.8, 48.6, 57.2, 53.4, 57.4, 58.6); c.lineTo(62, 58.6); c.closePath(); c.fill();
        for (const [x, y, r] of [[18.6, 57.2, 0.85], [21.8, 55.4, 0.9], [21.4, 59.4, 0.75], [24.4, 57.6, 0.8], [23.6, 61.6, 0.7], [48.4, 55.6, 0.8], [51, 54, 0.75], [50.6, 58, 0.7]]) { c.fillStyle = rgba(claro, 0.95); ell(c, x, y, r, r * 0.8); c.fill(); }
      }
      if (bicho === 'lobo') {
        c.fillStyle = claro; c.beginPath(); c.moveTo(20, 65); c.bezierCurveTo(32, 63.6, 46, 63.6, 56.4, 62.6); c.lineTo(58, 70); c.lineTo(18, 70); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(62.4, 50.4); c.bezierCurveTo(59, 52.6, 57.4, 56.6, 57.8, 61.6); c.lineTo(62.4, 61.6); c.closePath(); c.fill();
        c.strokeStyle = rgba(sombreia(cor, 0.5), 0.55); c.lineWidth = 0.5;
        for (const [x, y] of [[18, 60.4], [21.4, 62.6], [46.6, 56.4], [50.4, 60.6], [53.6, 48.4], [55.6, 46.6], [56.4, 51.4], [53.2, 52.6]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.2, y + 1.7); c.stroke(); }
        c.strokeStyle = 'rgba(255,255,250,.4)';
        for (const [x, y] of [[20.4, 57.6], [49.2, 54], [54.6, 44.8]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1, y + 1.5); c.stroke(); }
      }
    } });
    // ----- crina do cavalo (no alto do pescoço) -----
    if (bicho === 'cavalo') {
      const fm = () => {
        c.beginPath(); c.moveTo(61.8, 36.8); c.bezierCurveTo(56.6, 38.4, 53, 43, 49.2, 50.6);
        for (const [x, y, cx, cy] of [[52.6, 48.6, 51.4, 51.2], [54.2, 46, 54.2, 49], [56, 43.4, 56, 46.6], [57.8, 41.2, 58, 44.2], [60.2, 39.8, 60.4, 42.4]]) c.quadraticCurveTo(cx, cy, x, y);
        c.closePath();
      };
      volume(c, fm, crina, [49.2, 36.8, 12.6, 14.4], { lw: 1.4, luz: 0.45, brilho: 0.6, baixo: 0, textura: () => {
        c.strokeStyle = rgba(clareia(crina, 0.45), 0.7); c.lineWidth = 0.5;
        c.beginPath(); c.moveTo(59.4, 38.6); c.bezierCurveTo(56.2, 40.4, 53.6, 44, 51.4, 48.6); c.stroke();
      } });
    }
    // ----- cabeça -----
    const fCab = () => {
      c.beginPath();
      if (bicho === 'cavalo') {
        c.moveTo(58.6, 41.4); c.bezierCurveTo(58.8, 37.6, 62.2, 35.8, 65, 36.8); c.bezierCurveTo(67.4, 37.6, 68.6, 40.4, 70, 43); c.bezierCurveTo(71.4, 45.4, 72.4, 47.6, 71.4, 49.4);
        c.bezierCurveTo(70.4, 51, 67.6, 51.2, 66, 50.2); c.bezierCurveTo(64.2, 49.2, 62.4, 49.6, 61, 48.8); c.bezierCurveTo(59.2, 47.6, 58.4, 44.6, 58.6, 41.4);
      } else if (bicho === 'cervo') {
        c.moveTo(56.6, 42.4); c.bezierCurveTo(56.8, 38.6, 59.6, 36.6, 62.6, 37); c.bezierCurveTo(65, 37.4, 66.6, 39.2, 68.2, 41.6); c.bezierCurveTo(69.6, 43.2, 71, 44.4, 70.8, 45.8);
        c.bezierCurveTo(70.6, 47.4, 68.6, 47.6, 67, 47.2); c.bezierCurveTo(65, 46.8, 63, 48.6, 60.6, 48.2); c.bezierCurveTo(58, 47.8, 56.4, 45.6, 56.6, 42.4);
      } else {
        c.moveTo(57.4, 44.6); c.bezierCurveTo(57.6, 40.6, 60.4, 38.2, 64, 38.4); c.bezierCurveTo(66.4, 38.6, 67.6, 40.4, 68.6, 42.2); c.bezierCurveTo(70.6, 43, 72.6, 44.2, 72.8, 45.6);
        c.bezierCurveTo(72.8, 47, 71.2, 47.6, 69.4, 47.8); c.bezierCurveTo(67.6, 48.4, 66.4, 49.6, 64.6, 50.6); c.bezierCurveTo(61.6, 52, 58, 50.6, 57.4, 47.6);
      }
      c.closePath();
    };
    // orelha: base (x0, y0)-(x1, y1), ponta (px, py)
    const orelha = (x0, y0, px, py, x1, y1, k, dentroCor) => {
      const f = () => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + px) / 2 - 0.8, (y0 + py) / 2, px, py); c.quadraticCurveTo((x1 + px) / 2 + 0.8, (y1 + py) / 2, x1, y1); c.closePath(); };
      volume(c, f, k, [Math.min(x0, px, x1), Math.min(py, y0, y1), Math.abs(x1 - x0) + 3, Math.abs(y0 - py) + 1], { lw: 1.3, luz: 0.3, brilho: 0, baixo: 0, textura: dentroCor ? () => {
        c.fillStyle = dentroCor; c.beginPath(); c.moveTo(x0 * 0.7 + x1 * 0.3, y0 * 0.7 + y1 * 0.3 - 0.4); c.lineTo(px * 0.8 + (x0 + x1) * 0.1, py * 0.8 + (y0 + y1) * 0.1); c.lineTo(x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75 - 0.4); c.closePath(); c.fill();
      } : undefined });
    };
    const chifres = (deLonge) => {
      const k = deLonge ? sombreia('#d0402a', 0.3) : '#d0402a';
      const l = deLonge
        ? [[() => { c.beginPath(); c.moveTo(60.4, 37.8); c.quadraticCurveTo(57.8, 31.8, 59.2, 26.2); }, 1.5], [() => { c.beginPath(); c.moveTo(58.8, 32.8); c.lineTo(55.2, 30.2); }, 1.1], [() => { c.beginPath(); c.moveTo(58.8, 29.4); c.lineTo(56, 26.6); }, 1]]
        : [[() => { c.beginPath(); c.moveTo(62.6, 37.4); c.quadraticCurveTo(65.2, 31.6, 62.8, 25.4); }, 1.6], [() => { c.beginPath(); c.moveTo(63.8, 33.2); c.lineTo(67.6, 30.4); }, 1.15], [() => { c.beginPath(); c.moveTo(63.8, 29.6); c.lineTo(67, 26.4); }, 1.05]];
      ramos(c, l, k, deLonge ? null : 'rgba(255,220,200,.6)');
    };
    if (bicho === 'cavalo') orelha(59.8, 38.6, 59.4, 32.8, 61.8, 37.4, longe);
    if (bicho === 'cervo') { chifres(true); orelha(58.4, 40, 52.6, 36.2, 59.4, 37.8, longe); }
    if (bicho === 'lobo') orelha(58.8, 41.2, 58.4, 34.4, 61.4, 39.6, longe);
    volume(c, fCab, cor, [56.4, 36.6, 16.4, 15], { lw: 1.9, luz: 0.36, sombra: 0.4, brilho: 0.9, baixo: 0.18, lx: 0.3, ly: 0.2, textura: () => {
      if (bicho === 'cavalo') {
        c.fillStyle = claro; c.beginPath(); c.moveTo(64.6, 37.2); c.quadraticCurveTo(66.6, 37.6, 67.4, 39.6); c.bezierCurveTo(69, 42.6, 71, 44.6, 71.8, 47.4); c.lineTo(69.6, 48); c.bezierCurveTo(68.4, 44.6, 66, 41.6, 64.6, 37.2); c.closePath(); c.fill();
        c.fillStyle = rgba(sombreia(cor, 0.25), 0.5); ell(c, 69.8, 48.6, 2.8, 2); c.fill();
        c.fillStyle = OUT; ell(c, 70.6, 47.4, 0.55, 0.85); c.fill();
        c.strokeStyle = OUT; c.lineWidth = 0.55; c.beginPath(); c.moveTo(71, 49.8); c.quadraticCurveTo(69.6, 50.4, 68.4, 49.9); c.stroke();
      }
      if (bicho === 'cervo') {
        c.fillStyle = claro; c.beginPath(); c.moveTo(70.6, 46.4); c.bezierCurveTo(68, 47, 64.4, 46.8, 61.6, 48.6); c.lineTo(61.6, 50); c.lineTo(71, 50); c.closePath(); c.fill();
        ell(c, 63.4, 43.4, 2.2, 1.2); c.fill();
        volume(c, () => ell(c, 70.2, 45.2, 1.1, 0.9), '#2a1d15', [69.1, 44.3, 2.2, 1.8], { lw: 0.6, luz: 0.5, brilho: 0, baixo: 0 });
      }
      if (bicho === 'lobo') {
        c.fillStyle = claro; c.beginPath(); c.moveTo(72.8, 46.2); c.bezierCurveTo(70, 47, 67.4, 46.6, 65, 45.6); c.bezierCurveTo(62.4, 46.6, 61.4, 49, 60.4, 51.6); c.lineTo(73, 51.6); c.closePath(); c.fill();
        ell(c, 61.2, 43.6, 1.8, 1.1); c.fill();
        c.strokeStyle = rgba(sombreia(cor, 0.5), 0.6); c.lineWidth = 0.5;
        for (const [x, y] of [[59.4, 41.6], [58.6, 45], [60.4, 48.6]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.2, y + 1.4); c.stroke(); }
        volume(c, () => ell(c, 72.2, 45.2, 1.15, 0.95), '#2a1d15', [71.05, 44.25, 2.3, 1.9], { lw: 0.6, luz: 0.5, brilho: 0, baixo: 0 });
        c.strokeStyle = OUT; c.lineWidth = 0.6; c.beginPath(); c.moveTo(71.8, 47.6); c.quadraticCurveTo(69.4, 48.8, 67, 48.4); c.stroke();
        c.fillStyle = '#ffffff'; poli(c, [[68.6, 48.5], [69.6, 48.6], [69, 49.9]]); c.fill();
      }
      // cabeçada do arreio: tira da bochecha e focinheira
      const [a, b, n0, n1] = bicho === 'cavalo' ? [[61.4, 38.8], [65.8, 48.2], [65.2, 46], [72, 46.4]] : bicho === 'cervo' ? [[60, 39.8], [65, 46.4], [64.6, 44.6], [71, 44.2]] : [[60.6, 41.2], [66.2, 48], [65.6, 46.2], [72.6, 45.2]];
      c.lineCap = 'butt';
      for (const [p, q] of [[a, b], [n0, n1]]) {
        c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 1.28 : 1.6; c.stroke(); c.strokeStyle = '#7a2f3a'; c.lineWidth = 0.8; c.stroke();
      }
      c.lineCap = 'round';
    } });
    if (bicho === 'cavalo') {
      orelha(61.2, 37.4, 62.6, 31.8, 64, 37, cor, sombreia(cor, 0.35));
      const ft = () => { c.beginPath(); c.moveTo(61.6, 36.4); c.quadraticCurveTo(64.6, 36.2, 65.4, 37.6); c.quadraticCurveTo(64.6, 39.4, 65.2, 41.2); c.quadraticCurveTo(63.2, 40.4, 62.6, 38.4); c.closePath(); };
      volume(c, ft, crina, [61.6, 36.2, 3.8, 5], { lw: 1.1, luz: 0.45, brilho: 0, baixo: 0 });
      olhoFofo(c, 64.4, 42, 1.2, 1.55);
    }
    if (bicho === 'cervo') {
      orelha(59.4, 39.4, 54.2, 34.4, 60.6, 37.4, cor, '#f0d8c8');
      chifres(false);
      olhoFofo(c, 63.2, 41.2, 1.3, 1.6);
    }
    if (bicho === 'lobo') {
      orelha(60.6, 39.4, 61.6, 32.6, 64.2, 38.6, cor, '#d8a8a8');
      c.beginPath(); c.moveTo(62.6, 42.8); c.quadraticCurveTo(64.4, 41, 66.2, 42.4); c.quadraticCurveTo(64.4, 43.8, 62.6, 42.8); c.closePath(); pinta(c, '#f2c230', 0.7);
      c.fillStyle = OUT; ell(c, 64.6, 42.5, 0.45, 0.7); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 0.75; c.beginPath(); c.moveTo(62, 41.2); c.lineTo(65.6, 41.6); c.stroke();
    }
    const freio = bicho === 'cavalo' ? [66.4, 48.6] : bicho === 'cervo' ? [65.6, 46.8] : [66.8, 48.4];
    // ----- manta, sela, estribo e a perna do cavaleiro -----
    const fManta = () => { c.beginPath(); c.moveTo(25, 51.2 + dy); c.quadraticCurveTo(36, 50.2 + dy, 47.4, 51.2 + dy); c.lineTo(48.2, 61.6); c.quadraticCurveTo(36.6, 64, 24.2, 61.6); c.closePath(); };
    volume(c, fManta, '#a03040', [24.2, 50.2, 24, 13.8], { lw: 1.5, luz: 0.35, sombra: 0.4, brilho: 0.7, baixo: 0.2, textura: () => {
      c.strokeStyle = '#e8c04a'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(23, 60.4); c.quadraticCurveTo(36.6, 62.8, 50, 60.4); c.stroke();
      c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(23, 59.6); c.quadraticCurveTo(36.6, 62, 50, 59.6); c.stroke();
      c.fillStyle = rgba('#e8c04a', 0.9); for (const x of [28, 32.4, 36.8, 41.2, 45.4]) { const y = 58.2 + Math.sin(((x - 24.2) / 24) * Math.PI) * 0.9; poli(c, [[x, y - 0.8], [x + 0.7, y], [x, y + 0.8], [x - 0.7, y]]); c.fill(); }
    } });
    const fSela = () => { c.beginPath(); c.moveTo(27.2, 50.6 + dy); c.quadraticCurveTo(28, 52.4 + dy, 31, 52.6 + dy); c.lineTo(41.4, 52.6 + dy); c.quadraticCurveTo(44.2, 52.4 + dy, 45, 50.4 + dy); c.quadraticCurveTo(46.2, 54.6, 44.8, 57.6); c.quadraticCurveTo(36.2, 59.8, 28, 57.6); c.quadraticCurveTo(26.4, 54.4, 27.2, 50.6 + dy); c.closePath(); };
    volume(c, fSela, '#a06a38', [26.4, 50.4, 19.8, 9.4], { lw: 1.5, luz: 0.4, sombra: 0.4, brilho: 0.8, baixo: 0.15, textura: () => {
      c.setLineDash([0.8, 0.7]); c.strokeStyle = 'rgba(240,210,160,.6)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(28.6, 54.2 + dy * 0.5); c.quadraticCurveTo(36.2, 55.6, 44, 54); c.moveTo(29, 56.4); c.quadraticCurveTo(36.2, 58.2, 43.8, 56.4); c.stroke();
      c.setLineDash([]);
    } });
    joia(c, 44.4, 51.6 + dy, 0.7, '#e8c04a');
    traco(c, linhaPts(c, [[36.4, 57], [36.4, 63.4]]), 0.7, '#5a3420');
    const calca = o.calca || '#4a3423', bota = o.botas || '#4e3424';
    if (o.saia) {
      volume(c, () => rr(c, 36.4, 60, 6.6, 3.6, 1.6), bota, [36.4, 60, 6.6, 3.6], { lw: 1.4, luz: 0.3, brilho: 0, baixo: 0 });
      const roupa = o.roupa || '#5b4a9e';
      const fr = () => { c.beginPath(); c.moveTo(29, 51.6 + dy); c.lineTo(43.4, 51.6 + dy); c.quadraticCurveTo(45.4, 56, 45.2, 61.2); c.quadraticCurveTo(41.2, 62.4, 36.6, 61.8); c.quadraticCurveTo(32, 62.6, 27.6, 61.2); c.quadraticCurveTo(27.2, 56, 29, 51.6 + dy); c.closePath(); };
      volume(c, fr, roupa, [27.2, 51.6, 18.2, 11], { lw: 1.5, luz: 0.25, sombra: 0.4, brilho: 0.7, baixo: 0.2, textura: () => {
        c.strokeStyle = rgba(sombreia(roupa, 0.45), 0.5); c.lineWidth = 0.8;
        for (const [x0, x1] of [[33.4, 32.6], [38.6, 39.6]]) { c.beginPath(); c.moveTo(x0, 54); c.quadraticCurveTo(x0 + (x1 - x0) * 0.3, 58, x1, 62); c.stroke(); }
        if (o.barra) {
          c.fillStyle = grad(c, 58.6, 62.6, clareia(o.barra, 0.3), sombreia(o.barra, 0.3)); c.beginPath(); c.moveTo(26, 59); c.quadraticCurveTo(32, 60.4, 36.6, 59.6); c.quadraticCurveTo(41.2, 60.2, 46, 58.8); c.lineTo(46, 64); c.lineTo(26, 64); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(42,29,21,.85)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(26, 59); c.quadraticCurveTo(32, 60.4, 36.6, 59.6); c.quadraticCurveTo(41.2, 60.2, 46, 58.8); c.stroke();
        }
      } });
    } else {
      const pts = [[32.2, 52.4], [38, 56.8], [36, 62.2]], ws = [2.9, 2.5, 2.15];
      volume(c, () => tira(c, pts, ws), calca, [30, 50.4, 10.4, 13], { lw: 1.5, luz: 0.25, sombra: 0.35, brilho: 0.6, baixo: 0 });
      const fb = () => { c.beginPath(); c.moveTo(33.4, 60.4); c.lineTo(38.2, 60.4); c.quadraticCurveTo(38.6, 62.4, 40.6, 63.2); c.quadraticCurveTo(41.8, 65.6, 39.6, 66); c.lineTo(33.6, 66); c.quadraticCurveTo(32.8, 63.2, 33.4, 60.4); c.closePath(); };
      volume(c, fb, bota, [32.8, 60.4, 9, 5.6], { lw: 1.4, luz: 0.3, sombra: 0.4, brilho: 0.6, baixo: 0 });
      volume(c, () => rr(c, 32.8, 59.6, 6, 2, 0.8), bota, [32.8, 59.6, 6, 2], { lw: 1.1, luz: 0.45, brilho: 0, baixo: 0 });
    }
    c.beginPath(); c.moveTo(34.4, o.saia ? 62.8 : 63.2); c.lineTo(33.8, 66.6); c.lineTo(40, 66.6); c.lineTo(39.2, o.saia ? 62.8 : 63.2);
    c.strokeStyle = corLinha(); c.lineWidth = tomLinha ? 1.34 : 1.7; c.stroke(); c.strokeStyle = '#cfd5dc'; c.lineWidth = 0.8; c.stroke();
    // ----- rédeas: do freio até a mão direita do herói -----
    traco(c, () => { c.beginPath(); c.moveTo(freio[0], freio[1]); c.quadraticCurveTo((freio[0] + 48.6) / 2, freio[1] + 6, 48.6, 50.2); }, 0.75, '#6b3a22');
    joia(c, freio[0], freio[1], 0.85, '#e8c04a');
  }

  // Pinta uma cor por cima do que já foi desenhado (mantém as sombras)
  function tingir(c, w, h, cor, a) {
    c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = cor; c.fillRect(0, 0, w, h); c.restore();
  }
  // Coroa com a base centrada em (x, y)
  function coroa(c, x, y, s, joia) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const forma = () => poli(c, [[-10, 2], [-11, -9], [-5, -3], [0, -12], [5, -3], [11, -9], [10, 2]]);
    volume(c, forma, '#f2c230', [-11, -12, 22, 14], { lw: 1.8, luz: 0.45, textura: () => { c.fillStyle = '#c8901c'; c.fillRect(-12, -1.4, 24, 4); c.fillStyle = '#fff1a8'; c.fillRect(-12, -2.4, 24, 1); } });
    for (const [px, py] of [[-11, -9], [0, -12], [11, -9]]) volume(c, () => circ(c, px, py, 1.5), '#ffe070', [px - 1.5, py - 1.5, 3, 3], { brilho: 0, lw: 1 });
    volume(c, () => circ(c, 0, -3.6, 2.1), joia || '#d63c3c', [-2.1, -5.7, 4.2, 4.2], { brilho: 0, lw: 1 });
    c.fillStyle = '#fff'; circ(c, -0.7, -4.3, 0.6); c.fill();
    for (const px of [-6.4, 6.4]) { volume(c, () => circ(c, px, -2.2, 1.3), '#5ac8ff', [px - 1.3, -3.5, 2.6, 2.6], { brilho: 0, lw: 0.8 }); }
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
    contornoCom(c, tronco, 2, LINHA_TRONCO);
    const bolas = [[38, 46, 24], [20, 58, 15], [56, 58, 15], [38, 25, 17], [23, 36, 14], [53, 36, 14]];
    const n = (r) => Math.max(6, Math.round(r / 2.3));
    const copa = () => { c.beginPath(); bolas.forEach(([x, y, r], i) => nuvem(c, x, y, r, n(r), i * 0.7)); };
    c.lineWidth = espessura(5); c.strokeStyle = corLinha();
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
    c.strokeStyle = corLinha(); c.lineWidth = espessura(1.6); c.beginPath(); juba.slice(1, -1).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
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
  // v0.20: vespinha (e a Rainha Vespa, com outras cores): asas de vidro, listras curvas, ferrão e rosto fofo
  function vespa(c, k) {
    const asa = (x, y, rx, ry, a) => {
      c.save(); c.translate(x, y); c.rotate(a);
      asaVidro(c, () => ell(c, 0, 0, rx, ry), [-rx, -ry, rx * 2, ry * 2], k.asa, () => { c.moveTo(-rx * 0.8, 0.4); c.lineTo(rx * 0.85, -0.4); c.moveTo(-rx * 0.2, 0.2); c.lineTo(rx * 0.4, ry * 0.75); });
      c.restore();
    };
    asa(26.6, 7.8, 6.4, 4, 0.42);
    poli(c, [[5, 20.8], [0.6, 23.2], [5, 24.2]]); c.fillStyle = OUT; c.fill(); c.lineWidth = 1; c.strokeStyle = OUT; c.stroke();
    for (const [x0, y0, x1, y1] of [[17.6, 27.6, 16.4, 32.2], [21.6, 27.4, 22, 32]]) traco(c, linhaPts(c, [[x0, y0], [x1, y1]]), 1, k.listra);
    const barriga = () => {
      c.beginPath(); c.moveTo(24, 21);
      c.bezierCurveTo(24, 15, 18, 13.4, 13, 14.2); c.bezierCurveTo(7, 15.2, 3.6, 19.5, 3.4, 22.4);
      c.bezierCurveTo(3.6, 26.2, 8, 29.8, 13.5, 30); c.bezierCurveTo(19.5, 30.2, 24, 27, 24, 21); c.closePath();
    };
    volume(c, barriga, k.corpo, [3.4, 14, 20.6, 16], { textura: () => {
      c.fillStyle = k.listra;
      for (const x of [7.6, 14.2]) { c.beginPath(); c.moveTo(x, 12); c.quadraticCurveTo(x - 2.4, 22, x, 32); c.lineTo(x + 3.4, 32); c.quadraticCurveTo(x + 1, 22, x + 3.4, 12); c.closePath(); c.fill(); }
      c.fillStyle = radial(c, 10, 17, 10, [[0, 'rgba(255,255,240,.4)'], [1, 'rgba(255,255,240,0)']]); c.fillRect(2, 12, 22, 20);
    } });
    asa(18.8, 8.6, 7.4, 4.5, -0.32);
    // antenas: [x0, x1, y1, cx, cy] (cx e cy: curva; a Rainha abre as antenas para os lados da coroa)
    for (const [x0, x1, y1, cx = (x0 + x1) / 2, cy = 7.6] of k.antenas || [[26.6, 23.8, 5.4], [31.2, 34.8, 6]]) {
      traco(c, () => { c.beginPath(); c.moveTo(x0, 13); c.quadraticCurveTo(cx, cy, x1, y1); }, 0.9, k.listra);
      volume(c, () => circ(c, x1, y1, 1.35), k.listra, [x1 - 1.35, y1 - 1.35, 2.7, 2.7], { brilho: 0, lw: 1 });
    }
    volume(c, () => circ(c, 28.6, 19.4, 7.6), k.corpo, [21, 11.8, 15.2, 15.2]);
    olhoFofo(c, 26.8, 19, 1.8, 2.5); olhoFofo(c, 32.4, 18.8, 1.8, 2.5);
    bochechas(c, [[24.8, 22.6], [34.6, 22.4]], 1.5, 0.85);
    c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(28.6, 23); c.quadraticCurveTo(29.7, 24.1, 30.8, 23); c.stroke();
  }
  // v0.20: toco de árvore (Toquinho e o disfarce dele): casca com sulcos, anéis no corte, musgo e um broto
  function toco(c, y0) {
    const corpo = () => {
      c.beginPath(); c.moveTo(10.6, y0 + 2); c.lineTo(10.6, 36);
      c.quadraticCurveTo(10, 40.4, 7.4, 42.2); c.quadraticCurveTo(13, 43.8, 22, 43.4); c.quadraticCurveTo(31, 43.8, 36.6, 42.2);
      c.quadraticCurveTo(34, 40.4, 33.4, 36); c.lineTo(33.4, y0 + 2); c.closePath();
    };
    corpo(); c.fillStyle = gradX(c, 8, 36, [[0, '#ad7c4c'], [0.45, '#8a5d34'], [1, '#56371e']]); c.fill();
    dentro(c, corpo, () => {
      c.strokeStyle = 'rgba(45,26,12,.55)'; c.lineWidth = 1;
      for (const [x, a, b] of [[13.6, y0 + 6, 41], [18.2, y0 + 9, 38], [23.4, y0 + 5, 42], [28.4, y0 + 8, 40], [31.6, y0 + 12, 42]]) {
        c.beginPath(); c.moveTo(x, a); c.bezierCurveTo(x + 1.2, a + 8, x - 1.2, b - 8, x + 0.4, b); c.stroke();
      }
      c.strokeStyle = 'rgba(255,225,180,.25)'; c.lineWidth = 0.8;
      for (const [x, a, b] of [[12.2, y0 + 8, 30], [16, y0 + 14, 34], [21, y0 + 10, 26]]) {
        c.beginPath(); c.moveTo(x, a); c.bezierCurveTo(x + 1, a + 6, x - 1, b - 6, x, b); c.stroke();
      }
      c.fillStyle = '#5f8f3a'; c.beginPath(); nuvem(c, 11.4, 40.6, 3.6, 7, 0.2); nuvem(c, 15.6, 42, 2.8, 6, 0.9); c.fill();
      c.fillStyle = '#86b452'; c.beginPath(); nuvem(c, 10.8, 39.6, 1.9, 5, 0.4); c.fill();
      c.fillStyle = grad(c, y0 + 3, y0 + 9, 'rgba(30,18,8,.45)', 'rgba(30,18,8,0)'); c.fillRect(8, y0 + 2, 28, 8);
      c.fillStyle = grad(c, 36, 44, 'rgba(31,24,56,0)', 'rgba(31,24,56,.3)'); c.fillRect(6, 36, 32, 9);
    });
    contorno(c, corpo, 2.2);
    const topo = () => ell(c, 22, y0 + 2, 11.4, 4);
    topo(); c.fillStyle = radial(c, 19, y0 + 0.6, 12, [[0, '#f0cf98'], [1, '#c9985e']]); c.fill();
    dentro(c, topo, () => {
      c.strokeStyle = 'rgba(150,100,55,.7)'; c.lineWidth = 0.7;
      for (const k of [0.72, 0.46, 0.22]) { ell(c, 22.4, y0 + 2.2, 11.4 * k, 4 * k); c.stroke(); }
      c.strokeStyle = 'rgba(80,50,25,.55)'; c.lineWidth = 1.6; ell(c, 22, y0 + 2, 11.4, 4); c.stroke();
    });
    contorno(c, topo, 1.8);
    traco(c, () => { c.beginPath(); c.moveTo(28.2, y0 + 2.4); c.quadraticCurveTo(28.6, y0 - 1.4, 30.2, y0 - 4.6); }, 0.9, '#6a8a3a');
    for (const [x, y, a] of [[27.6, y0 - 3.4, -0.7], [32.2, y0 - 5.4, 0.45]]) {
      c.save(); c.translate(x, y); c.rotate(a); volume(c, () => ell(c, 0, 0, 2.7, 1.4), '#5aa83a', [-2.7, -1.4, 5.4, 2.8], { brilho: 0, lw: 1 }); c.restore();
    }
  }
  // v0.20: bloco de pedra lapidado: volume, quina clara em cima à esquerda, quina escura embaixo à direita
  function rocha(c, pts, cor, op) {
    const o = op || {};
    const cam = () => poli(c, pts);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    volume(c, cam, cor, [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0], { brilho: 0, lw: 0, baixo: o.baixo ?? 0.25, sombra: o.sombra ?? 0.45, luz: o.luz ?? 0.25, textura: o.textura });
    borda(c, cam, -1.6, -1.8, 'rgba(31,24,56,.35)', 2.6);
    borda(c, cam, 1.4, 1.6, 'rgba(255,255,240,.38)', 2);
    contorno(c, cam, o.lw ?? 2.2);
  }
  // Cristal de seis faces com a base em (x, y): face clara à esquerda, escura à direita e um risco de brilho
  function cristal(c, x, y, w, h, ang, cor, lw) {
    c.save(); c.translate(x, y); c.rotate(ang || 0);
    const p = () => poli(c, [[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]]);
    p(); c.fillStyle = cor; c.fill();
    dentro(c, p, () => {
      c.fillStyle = clareia(cor, 0.45); poli(c, [[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [-w * 0.08, -h * 0.72], [-w * 0.08, 0]]); c.fill();
      c.fillStyle = sombreia(cor, 0.22); poli(c, [[w * 0.2, 0], [w * 0.2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]]); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-w * 0.36, -h * 0.66, Math.max(0.5, w * 0.1), h * 0.5);
    });
    contorno(c, p, lw || 1.2);
    c.restore();
  }
  // ---------- v0.20.2: peças do cenário (pedras, madeira, mármore) ----------
  // Polígono com os cantos arredondados; o raio diminui sozinho nos cantos fechados
  function poliR(c, pts, r) {
    const n = pts.length, meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = meio(pts[n - 1], pts[0]);
    c.beginPath(); c.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb || 1))));
      const q = meio(p, b);
      c.arcTo(p[0], p[1], q[0], q[1], Math.max(0, Math.min(r, 0.5 * Math.min(la, lb) * Math.tan(ang / 2))));
    }
    c.closePath();
  }
  // Ponto (u, v) de 0 a 1 dentro de um quadrilátero [P0, P1, P2, P3] (P0 em cima à esquerda, P3 embaixo à esquerda)
  const naFace = (P, u, v) => [P[0][0] + (P[1][0] - P[0][0]) * u + (P[3][0] - P[0][0]) * v, P[0][1] + (P[1][1] - P[0][1]) * u + (P[3][1] - P[0][1]) * v];
  const faixa = (c, P, u0, v0, u1, v1) => poli(c, [naFace(P, u0, v0), naFace(P, u1, v0), naFace(P, u1, v1), naFace(P, u0, v1)]);
  // Tufo de musgo (em cima das pedras, colunas e estátuas)
  function musgo(c, x, y, rx, ry, cor) {
    const k = cor || '#6aa645';
    c.save(); c.translate(x, y); c.scale(1, ry / rx); c.beginPath(); nuvem(c, 0, 0, rx, Math.max(5, Math.round(rx * 1.1)), 0.4); c.restore();
    c.fillStyle = radial(c, x - rx * 0.3, y - ry * 0.4, rx * 1.3, [[0, clareia(k, 0.35)], [0.6, k], [1, sombreia(k, 0.3)]]); c.fill();
    c.lineWidth = 0.9; c.strokeStyle = sombreia(k, 0.62); c.stroke();
    c.fillStyle = rgba(clareia(k, 0.62), 0.9); ell(c, x - rx * 0.32, y - ry * 0.3, rx * 0.26, ry * 0.3); c.fill();
  }
  // Rachadura: risco escuro e, logo abaixo à direita, a beirada que pega luz
  function rachadura(c, pts, cor, lw) {
    const cam = linhaPts(c, pts);
    c.save(); c.translate(0.7, 0.6); cam(); c.restore(); c.strokeStyle = 'rgba(255,250,235,.42)'; c.lineWidth = (lw || 1) * 0.75; c.stroke();
    cam(); c.strokeStyle = cor; c.lineWidth = lw || 1; c.stroke();
  }
  // Pedra com faces (pedra, rochedo, paredes da caverna): topo claro, lado direito escuro,
  // pintas, rachaduras, luz de borda e musgo por cima. o.extra() desenha mais coisas dentro da pedra.
  function pedregulho(c, o) {
    const cor = o.cor, cam = () => poliR(c, o.pts, o.r ?? 2.4);
    const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    cam(); c.fillStyle = radial(c, x0 + w * 0.3, y0 + h * 0.2, Math.max(w, h) * 1.05, [[0, clareia(cor, 0.18)], [0.5, cor], [1, sombreia(cor, 0.36)]]); c.fill();
    dentro(c, cam, () => {
      for (const f of o.lado || []) {
        poliR(c, f, 1.4); c.fillStyle = grad(c, y0, y0 + h, sombreia(cor, 0.16), sombreia(cor, 0.42)); c.fill();
        c.strokeStyle = rgba(sombreia(cor, 0.6), 0.5); c.lineWidth = 0.9; c.stroke();
      }
      for (const f of o.topo || []) {
        poliR(c, f, 1.4); c.fillStyle = grad(c, y0, y0 + h * 0.55, clareia(cor, 0.42), clareia(cor, 0.14)); c.fill();
        c.strokeStyle = 'rgba(255,252,238,.42)'; c.lineWidth = 1; c.stroke();
      }
      const rnd = G.rng(o.semente || 11);
      for (let i = 0; i < (o.pintas ?? Math.round((w * h) / 60)); i++) {
        const x = x0 + rnd() * w, y = y0 + rnd() * h, r = 0.35 + rnd() * 0.55;
        c.fillStyle = rnd() < 0.55 ? rgba(sombreia(cor, 0.55), 0.42) : rgba(clareia(cor, 0.6), 0.5);
        circ(c, x, y, r); c.fill();
      }
      for (const r of o.rachas || []) rachadura(c, r, sombreia(cor, 0.62), 1.1);
      if (o.extra) o.extra();
      c.fillStyle = grad(c, y0 + h * 0.62, y0 + h, 'rgba(31,24,56,0)', 'rgba(31,24,56,.3)'); c.fillRect(x0 - 2, y0 + h * 0.62, w + 4, h * 0.38 + 2);
    });
    borda(c, cam, 1.2, 1.4, 'rgba(255,255,240,.32)', 1.6);
    borda(c, cam, -1.3, -1.5, 'rgba(31,24,56,.3)', 2.2);
    contorno(c, cam, o.lw ?? 2.2);
    for (const m of o.musgo || []) musgo(c, ...m);
  }
  // Caixa vista de cima (isométrica): (cx, cy) é o meio da base; hw e hh, metade da largura e da altura do losango;
  // alt, a altura; cores = [topo, esquerda, direita]. Devolve os cantos e as faces, para enfeitar depois.
  function caixaIso(c, cx, cy, hw, hh, alt, cores, lw) {
    const N = [cx, cy - hh - alt], E = [cx + hw, cy - alt], S = [cx, cy + hh - alt], W = [cx - hw, cy - alt];
    const Eb = [cx + hw, cy], Sb = [cx, cy + hh], Wb = [cx - hw, cy];
    const esq = [W, S, Sb, Wb], dir = [S, E, Eb, Sb], topo = [N, E, S, W], l = lw || 1.8;
    poli(c, esq); c.fillStyle = grad(c, W[1], Sb[1], cores[1], sombreia(cores[1], 0.16)); c.fill();
    poli(c, dir); c.fillStyle = grad(c, E[1], Sb[1], cores[2], sombreia(cores[2], 0.2)); c.fill();
    poli(c, topo); c.fillStyle = grad(c, N[1], S[1], clareia(cores[0], 0.12), cores[0]); c.fill();
    c.strokeStyle = 'rgba(255,252,238,.5)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(W[0] + 0.8, W[1] + 0.2); c.lineTo(S[0], S[1] - 0.5); c.lineTo(E[0] - 0.8, E[1] + 0.2); c.stroke();
    c.strokeStyle = corLinha(); c.lineWidth = espessura(l) * (tomLinha ? 0.8 : 0.55);
    c.beginPath(); c.moveTo(W[0], W[1]); c.lineTo(S[0], S[1]); c.lineTo(E[0], E[1]); c.moveTo(S[0], S[1]); c.lineTo(Sb[0], Sb[1]); c.stroke();
    poli(c, [N, E, Eb, Sb, Wb, W]); c.lineWidth = espessura(l); c.stroke();
    return { N, E, S, W, Eb, Sb, Wb, esq, dir, topo };
  }
  // Veios de madeira ao longo de uma face
  function veios(c, P, n, cor, semente) {
    const r = G.rng(semente || 5);
    c.strokeStyle = cor; c.lineWidth = 0.5;
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5 + (r() - 0.5) * 0.6) / n, a = naFace(P, r() * 0.3, v), b = naFace(P, 0.6 + r() * 0.4, v + (r() - 0.5) * 0.08);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }
  }
  // Cilindro de pé (colunas): de y0 (em cima) a y1 (embaixo), raio r; as tampas são elipses
  function cilindro(c, cx, y0, y1, r) {
    const ry = r * 0.36;
    c.beginPath(); c.moveTo(cx - r, y0); c.lineTo(cx - r, y1);
    c.ellipse(cx, y1, r, ry, 0, Math.PI, 0, true);
    c.lineTo(cx + r, y0); c.ellipse(cx, y0, r, ry, 0, 0, Math.PI, true); c.closePath();
  }
  // Mármore em volta do cilindro (luz à esquerda) com caneluras
  function marmore(c, cx, y0, y1, r, cor, canel) {
    c.fillStyle = gradX(c, cx - r, cx + r, [[0, sombreia(cor, 0.08)], [0.28, clareia(cor, 0.55)], [0.62, cor], [1, sombreia(cor, 0.34)]]);
    c.fillRect(cx - r - 1, y0 - r, r * 2 + 2, y1 - y0 + r * 2);
    if (!canel) return;
    for (const t of [-1.15, -0.75, -0.38, 0, 0.38, 0.75, 1.15]) {
      const x = cx + r * Math.sin(t), dy = r * 0.36 * Math.cos(t);
      c.strokeStyle = rgba(sombreia(cor, 0.45), 0.42 + Math.max(0, t) * 0.2); c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(x, y0 + dy); c.lineTo(x, y1 + dy); c.stroke();
      if (t < 0.9) { c.strokeStyle = 'rgba(255,253,245,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + 0.75, y0 + dy); c.lineTo(x + 0.75, y1 + dy); c.stroke(); }
    }
  }
  // Chama em gota, com a ponta puxada para o lado (inclina)
  function chama(c, x, y, w, h, inclina) {
    c.beginPath(); c.moveTo(x - w / 2, y);
    c.bezierCurveTo(x - w * 0.72, y - h * 0.42, x - w * 0.12 + inclina * 0.3, y - h * 0.62, x + inclina, y - h);
    c.bezierCurveTo(x + w * 0.16 + inclina * 0.3, y - h * 0.56, x + w * 0.74, y - h * 0.4, x + w / 2, y);
    c.quadraticCurveTo(x, y + w * 0.22, x - w / 2, y); c.closePath();
  }
  // v0.20.2: pinheiro em andares de galhos caídos; cada andar leva a sombra do de cima, agulhas e luz à esquerda
  function desenhaPinheiro(c) {
    const tronco = () => {
      c.beginPath(); c.moveTo(26.8, 74); c.lineTo(26.8, 93);
      c.quadraticCurveTo(26.6, 97.4, 23, 99.2); c.quadraticCurveTo(26.6, 100.3, 30, 98.6);
      c.quadraticCurveTo(33.4, 100.3, 37, 99.2); c.quadraticCurveTo(33.4, 97.4, 33.2, 93); c.lineTo(33.2, 74); c.closePath();
    };
    tronco(); c.fillStyle = gradX(c, 26, 34, [[0, '#9a6b40'], [0.45, '#7a5232'], [1, '#4e321b']]); c.fill();
    dentro(c, tronco, () => {
      c.strokeStyle = 'rgba(45,26,12,.55)'; c.lineWidth = 0.9;
      for (const [x, a, b] of [[28.6, 88, 99], [31.4, 86, 98]]) { c.beginPath(); c.moveTo(x, a); c.bezierCurveTo(x + 0.8, a + 4, x - 0.8, b - 4, x, b); c.stroke(); }
    });
    contornoCom(c, tronco, 2, LINHA_TRONCO);
    // [ápice, base, meia largura, barriga da base]
    const ANDARES = [[46, 89, 27, 4.5], [30, 70.5, 22.5, 4], [14.5, 52, 17.5, 3.5], [1.8, 33, 11.5, 3]];
    const andar = ([a, b, hw, bar]) => () => {
      const n = Math.max(2, Math.round(hw / 5)), yb = (x) => b + bar * (1 - ((x - 30) / hw) ** 2);
      c.beginPath(); c.moveTo(30, a);
      c.quadraticCurveTo(30 - hw * 0.42, (a + b) / 2 + 3, 30 - hw, b);
      for (let i = 0; i < n; i++) {
        const xa = 30 - hw + (2 * hw * i) / n, xb = 30 - hw + (2 * hw * (i + 1)) / n, xm = (xa + xb) / 2;
        c.quadraticCurveTo(xm, yb(xm) - 6.4, xb, yb(xb));
      }
      c.quadraticCurveTo(30 + hw * 0.42, (a + b) / 2 + 3, 30, a);
      c.closePath();
    };
    const rnd = G.rng(5151);
    ANDARES.forEach((t, k) => {
      const [a, b, hw, bar] = t, cam = andar(t);
      cam(); c.fillStyle = gradX(c, 30 - hw, 30 + hw, [[0, '#4f9e66'], [0.42, '#2f7d50'], [1, '#1b5036']]); c.fill();
      dentro(c, cam, () => {
        c.fillStyle = radial(c, 30 - hw * 0.45, a + (b - a) * 0.6, hw * 0.75, [[0, 'rgba(160,225,150,.32)'], [1, 'rgba(160,225,150,0)']]);
        c.fillRect(0, a, 60, b - a + 6);
        c.lineWidth = 0.8;
        for (let i = 0; i < hw * 2.6; i++) {
          const y = a + 6 + rnd() * (b - a), meia = hw * Math.min(1, (y - a) / (b - a)) * 0.95, x = 30 + (rnd() * 2 - 1) * meia;
          const lado = x < 30 ? -1 : 1, t2 = (x - 30) / hw;
          c.strokeStyle = t2 < -0.3 ? 'rgba(175,230,160,.55)' : t2 > 0.3 ? 'rgba(8,40,26,.4)' : 'rgba(25,85,55,.45)';
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + lado * 1.3, y + 1.9); c.stroke();
        }
        const cima = ANDARES[k + 1];
        if (cima) { c.save(); c.translate(1.2, 3.8); andar(cima)(); c.restore(); c.fillStyle = 'rgba(10,38,26,.5)'; c.fill(); }
        c.fillStyle = grad(c, b - 5, b + bar, 'rgba(10,38,26,0)', 'rgba(10,38,26,.3)'); c.fillRect(0, b - 5, 60, bar + 6);
      });
      borda(c, cam, 1.1, 1.3, 'rgba(215,250,200,.42)', 1.3);
      contorno(c, cam, 2.2);
    });
    c.fillStyle = 'rgba(215,250,195,.9)';
    for (const [x, y] of [[25, 16], [18.5, 36], [13, 56], [9, 75]]) { circ(c, x, y, 0.9); c.fill(); }
  }
  // v0.20.2: arbusto de folhas em bolas, com luz à esquerda e frutinhas vermelhas
  function desenhaArbusto(c) {
    const bolas = [[11, 16.5, 8], [29.5, 16.6, 7.6], [20.5, 11.6, 9], [20, 18.4, 7.2]];
    const n = (r) => Math.max(6, Math.round(r / 1.5));
    c.lineWidth = espessura(4.4); c.strokeStyle = corLinha();
    bolas.forEach(([x, y, r], i) => { c.beginPath(); nuvem(c, x, y, r, n(r), i * 0.9); c.stroke(); });
    const copa = () => { c.beginPath(); bolas.forEach(([x, y, r], i) => nuvem(c, x, y, r, n(r), i * 0.9)); };
    copa(); c.fillStyle = '#3d8a3a'; c.fill();
    dentro(c, copa, () => {
      const camada = (cor, f) => { c.fillStyle = cor; c.beginPath(); bolas.forEach((b, i) => { const [x, y, r] = f(b); nuvem(c, x, y, r, n(r), i * 1.3 + 0.4); }); c.fill(); };
      camada('#2c6a2f', ([x, y, r]) => [x + r * 0.15, y + r * 0.4, r * 0.62]);
      camada('#52a347', ([x, y, r]) => [x - r * 0.2, y - r * 0.26, r * 0.6]);
      camada('#74c25a', ([x, y, r]) => [x - r * 0.36, y - r * 0.44, r * 0.3]);
      const rnd = G.rng(777); c.lineWidth = 0.9;
      for (let i = 0; i < 40; i++) {
        const x = 3 + rnd() * 34, y = 3 + rnd() * 23;
        const dono = bolas.find(([bx, by, r]) => Math.hypot(x - bx, y - by) < r * 0.9);
        if (!dono) continue;
        const [bx, by, r] = dono, luz = (-(x - bx) - (y - by) * 1.2) / r;
        c.strokeStyle = luz > 0.2 ? 'rgba(185,235,140,.8)' : luz < -0.45 ? 'rgba(20,60,25,.32)' : 'rgba(40,100,45,.26)';
        const a0 = Math.PI * (0.15 + rnd() * 0.7);
        c.beginPath(); c.arc(x, y - 1, 1.15, a0, a0 + 1.6); c.stroke();
      }
      c.fillStyle = grad(c, 17, 27, 'rgba(15,45,20,0)', 'rgba(15,45,20,.3)'); c.fillRect(0, 17, 40, 11);
    });
    for (const [x, y] of [[13, 12.4], [25.6, 8.6], [31.4, 15.2], [17.2, 20], [8.2, 18.6], [27.5, 20.5]]) {
      c.fillStyle = OUT; circ(c, x, y, 2.05); c.fill();
      c.fillStyle = radial(c, x - 0.5, y - 0.6, 2, [[0, '#ff7a86'], [1, '#c0283e']]); circ(c, x, y, 1.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, x - 0.55, y - 0.55, 0.5); c.fill();
    }
  }
  // v0.20.2: arbusto seco: galhos com luz, folhinhas secas nas pontas e capim no pé
  function desenhaArbustoSeco(c) {
    const galhos = [
      [[20, 26], [15.5, 18], [9, 9]], [[15.5, 18], [9.5, 15.5]], [[12.5, 13.4], [13.6, 7.6]],
      [[20, 26], [18.2, 15], [16.4, 4.6]], [[18.2, 15], [22, 8.4]],
      [[20, 26], [24.6, 15.4], [27, 4.4]], [[24.6, 15.4], [31, 10.4]], [[25.8, 9.6], [23.4, 5.2]],
      [[20, 26], [28.6, 19], [35, 12.4]], [[20, 26], [11.4, 21.6], [4.6, 17.8]], [[20, 26], [30.4, 23.2], [36.4, 20.4]],
    ];
    galhos.forEach((g) => traco(c, linhaPts(c, g), g[0][1] === 26 ? 1.5 : 1.05, '#9c7444', 'rgba(235,205,155,.7)'));
    for (const [x, y, a, cor] of [[9, 9, -2.2, '#b98544'], [16.4, 4.6, -1.4, '#a8783e'], [27, 4.4, -1.9, '#c49450'], [35, 12.4, -0.6, '#a8783e'], [31, 10.4, -0.3, '#c49450'], [22, 8.4, -0.9, '#b98544']]) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(1.3, -1.1, 2.7, 0); c.quadraticCurveTo(1.3, 1.1, 0, 0); c.closePath();
      c.fillStyle = cor; c.fill(); c.strokeStyle = '#5a3a1e'; c.lineWidth = 0.6; c.stroke();
      c.restore();
    }
    for (const [x, h] of [[13.6, 5.4], [17, 7], [20.6, 6], [24.2, 7.2], [27.4, 4.8]]) tufo(c, x, 26.8, h, CHAO.c);
  }
  // v0.20.2: canteiro de madeira, terra fofa e flores
  function desenhaCanteiro(c) {
    const b = caixaIso(c, 22, 21, 20, 10, 3.4, ['#b8834e', '#9a6634', '#744b25'], 1.6);
    veios(c, b.esq, 3, 'rgba(60,35,15,.4)', 3); veios(c, b.dir, 3, 'rgba(40,22,8,.45)', 4);
    for (const P of [b.esq, b.dir]) for (const u of [0.34, 0.68]) { const [x0, y0] = naFace(P, u, 0), [x1, y1] = naFace(P, u, 1); c.strokeStyle = 'rgba(42,29,21,.55)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    // terra (por dentro da beirada de tábuas)
    const tx = 22, ty = 17.6, hw = 14.6, hh = 7.3;
    const terra = () => poli(c, [[tx, ty - hh], [tx + hw, ty], [tx, ty + hh], [tx - hw, ty]]);
    terra(); c.fillStyle = grad(c, ty - hh, ty + hh, '#3e2616', '#5e3c24'); c.fill();
    dentro(c, terra, () => {
      const r = G.rng(61);
      for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? 'rgba(130,90,55,.6)' : 'rgba(25,14,8,.5)'; ell(c, tx - hw + r() * hw * 2, ty - hh + r() * hh * 2, 0.8, 0.5); c.fill(); }
      c.fillStyle = 'rgba(20,10,5,.4)'; poli(c, [[tx - hw, ty], [tx, ty - hh], [tx + hw, ty], [tx + hw, ty + 2.2], [tx, ty - hh + 2.2], [tx - hw, ty + 2.2]]); c.fill();
    });
    c.strokeStyle = OUT; c.lineWidth = 1; terra(); c.stroke();
    // flores em grade (de trás para a frente)
    const cores = ['#e8506a', '#ffd84a', '#f4f0e6', '#b07ad8', '#ff8a3a'];
    const pts = [];
    for (const u of [-0.58, 0, 0.58]) for (const v of [-0.58, 0, 0.58]) pts.push([tx + (u - v) * hw * 0.5, ty + (u + v) * hh * 0.5]);
    pts.sort((p, q) => p[1] - q[1]);
    pts.forEach(([x, y], i) => {
      for (const [dx, a] of [[-1.6, -0.5], [1.6, 0.5], [0, 0]]) {
        c.save(); c.translate(x + dx * 0.8, y + 0.6); c.rotate(a); c.fillStyle = '#4f9a3e'; ell(c, 0, 0, 2, 1); c.fill(); c.strokeStyle = '#2c5e24'; c.lineWidth = 0.5; c.stroke(); c.restore();
      }
      c.strokeStyle = '#3c7a30'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y + 0.6); c.lineTo(x, y - 2.2); c.stroke();
      const cor = cores[i % cores.length], fy = y - 3;
      c.fillStyle = sombreia(cor, 0.35);
      for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5 - Math.PI / 2; ell(c, x + Math.cos(a) * 1.6, fy + Math.sin(a) * 1.1 + 0.3, 1.2, 0.92); c.fill(); }
      c.fillStyle = cor;
      for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5 - Math.PI / 2; ell(c, x + Math.cos(a) * 1.55, fy + Math.sin(a) * 1.05, 1.12, 0.84); c.fill(); }
      c.fillStyle = cor === '#ffd84a' ? '#e07a2a' : '#ffcc3a'; circ(c, x, fy, 0.86); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; circ(c, x - 0.8, fy - 0.6, 0.32); c.fill();
    });
  }
  // v0.20.2: lampião de ferro com o vidro aceso, pé de pedra e telhadinho
  function desenhaLanterna(c) {
    c.fillStyle = radial(c, 8, 10.5, 8, [[0, 'rgba(255,220,120,.55)'], [1, 'rgba(255,220,120,0)']]); circ(c, 8, 10.5, 8); c.fill();
    const ferro = (x0, x1) => gradX(c, x0, x1, [[0, '#70707e'], [0.35, '#4a4a58'], [1, '#22222a']]);
    const pe = () => poliR(c, [[3, 51.6], [4.4, 50], [11.6, 50], [13, 51.6], [13, 55], [3, 55]], 1);
    pe(); c.fillStyle = grad(c, 50, 55, '#9a9486', '#5c574e'); c.fill(); contorno(c, pe, 1.4);
    const poste = () => rr(c, 6.5, 16.5, 3, 34, 1.2);
    poste(); c.fillStyle = ferro(6.5, 9.5); c.fill(); contorno(c, poste, 1.4);
    for (const y of [23, 45.5]) { const anel = () => rr(c, 5.5, y, 5, 2.2, 0.9); anel(); c.fillStyle = ferro(5.5, 10.5); c.fill(); contorno(c, anel, 1.1); }
    const fundo = () => poli(c, [[3.6, 15.2], [12.4, 15.2], [10.6, 18], [5.4, 18]]);
    fundo(); c.fillStyle = ferro(3.6, 12.4); c.fill(); contorno(c, fundo, 1.2);
    const vidro = () => rr(c, 3.4, 6.4, 9.2, 9.2, 1);
    vidro(); c.fillStyle = radial(c, 7.4, 11, 6.6, [[0, '#fffbe0'], [0.5, '#ffe27a'], [1, '#f0a83a']]); c.fill();
    dentro(c, vidro, () => {
      c.fillStyle = '#ff9a2a'; ell(c, 8, 12.4, 1.4, 2.1); c.fill();
      c.fillStyle = '#fff6c0'; ell(c, 8, 12.8, 0.7, 1.2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(4.5, 7.4, 1.1, 6.6);
    });
    c.strokeStyle = '#3a3a46'; c.lineWidth = 1; c.beginPath(); c.moveTo(8, 6.6); c.lineTo(8, 15.2); c.stroke();
    contorno(c, vidro, 1.4);
    const teto = () => { c.beginPath(); c.moveTo(1.6, 7); c.quadraticCurveTo(5.2, 5.8, 8, 2.8); c.quadraticCurveTo(10.8, 5.8, 14.4, 7); c.closePath(); };
    teto(); c.fillStyle = ferro(1.6, 14.4); c.fill(); contorno(c, teto, 1.3);
    circ(c, 8, 2.3, 1.15); c.fillStyle = radial(c, 7.6, 1.9, 1.4, [[0, '#ffe9a0'], [1, '#b8862a']]); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
  }
  // v0.20.2: barricada de tábuas listradas em cavaletes
  function desenhaBarricada(c) {
    for (const x of [10, 54]) {
      traco(c, linhaPts(c, [[x - 6, 38.4], [x, 30], [x + 6, 38.4]]), 2.2, '#6a4528', 'rgba(230,190,140,.45)');
      const poste = () => rr(c, x - 3, 11, 6, 27, 1.6);
      poste(); c.fillStyle = gradX(c, x - 3, x + 3, [[0, '#a8794a'], [0.45, '#7e5532'], [1, '#4e321b']]); c.fill();
      dentro(c, poste, () => { c.strokeStyle = 'rgba(45,26,12,.45)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - 0.8, 13); c.lineTo(x - 0.6, 36); c.moveTo(x + 1.3, 15); c.lineTo(x + 1.1, 33); c.stroke(); });
      contorno(c, poste, 1.8);
    }
    for (const [y, a] of [[17, -0.1], [28, 0.1]]) {
      c.save(); c.translate(32, y); c.rotate(a);
      const tabua = () => rr(c, -30.5, -4.2, 61, 8.4, 1.8);
      tabua(); c.fillStyle = '#e2b640'; c.fill();
      dentro(c, tabua, () => {
        c.fillStyle = '#33261f';
        for (let x = -36; x < 34; x += 12) { poli(c, [[x, 4.2], [x + 6, -4.2], [x + 12, -4.2], [x + 6, 4.2]]); c.fill(); }
        c.fillStyle = grad(c, -4.2, 4.2, 'rgba(255,250,220,.38)', 'rgba(40,20,10,.32)'); c.fillRect(-31, -4.2, 62, 8.4);
        c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 0.6;
        for (const [x0, x1, yy] of [[-22, -12, -1.4], [6, 16, 1.6], [-4, 2, -2.2]]) { c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy + 0.4); c.stroke(); }
      });
      contorno(c, tabua, 1.8);
      for (const x of [-22, 22]) { c.fillStyle = '#c4c8d0'; circ(c, x, 0, 1.05); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.6; c.stroke(); }
      c.restore();
    }
  }
  // v0.20.2: estalagmite com anéis de calcário, brilho molhado e uma menor ao lado
  function desenhaEstalagmite(c) {
    const cor = '#7c7088';
    const ponta = (x, base, w, topo) => () => {
      c.beginPath(); c.moveTo(x - w / 2, base);
      c.bezierCurveTo(x - w * 0.42, base - (base - topo) * 0.5, x - w * 0.12, topo + 6, x, topo);
      c.bezierCurveTo(x + w * 0.14, topo + 6, x + w * 0.42, base - (base - topo) * 0.5, x + w / 2, base);
      c.quadraticCurveTo(x, base + w * 0.16, x - w / 2, base); c.closePath();
    };
    const desenha = (x, w, base, topo) => {
      const cam = ponta(x, base, w, topo);
      cam(); c.fillStyle = gradX(c, x - w / 2, x + w / 2, [[0, clareia(cor, 0.3)], [0.35, cor], [1, sombreia(cor, 0.45)]]); c.fill();
      dentro(c, cam, () => {
        const r = G.rng(Math.round(x * 10));
        for (let y = topo + 7 + r() * 3; y < base - 1; y += 4.4 + r() * 3.6) {
          const o = (r() - 0.5) * 1.6;
          for (const [d, k] of [[0, 'rgba(35,26,45,.3)'], [1.1, 'rgba(225,215,240,.22)']]) {
            c.strokeStyle = k; c.lineWidth = 0.75;
            c.beginPath(); c.moveTo(x - w, y + 1 + d + o); c.bezierCurveTo(x - w * 0.3, y + 2.8 + d, x + w * 0.2, y + 0.6 + d, x + w, y + 1.6 + d - o); c.stroke();
          }
        }
        c.fillStyle = 'rgba(255,255,255,.45)'; ell(c, x - w * 0.18, topo + (base - topo) * 0.45, w * 0.07, (base - topo) * 0.22); c.fill();
        c.fillStyle = grad(c, base - 8, base + 1, 'rgba(31,24,56,0)', 'rgba(31,24,56,.35)'); c.fillRect(x - w, base - 8, w * 2, 10);
      });
      borda(c, cam, 0.9, 1, 'rgba(255,255,240,.3)', 1.2);
      contorno(c, cam, 1.8);
    };
    desenha(14, 21, 40.8, 1.4);
    desenha(24.2, 7.6, 41.4, 25);
    for (const [x, y, r] of [[4.4, 40.4, 1.8], [26.4, 41.2, 1.5], [18.6, 42, 1.3]]) {
      const p = () => ell(c, x, y, r, r * 0.7);
      p(); c.fillStyle = radial(c, x - r * 0.3, y - r * 0.3, r * 1.4, [[0, '#9a8ea8'], [1, '#4e4458']]); c.fill(); contorno(c, p, 1);
    }
  }
  // v0.20.2: cristais azuis numa pedra, com brilho
  function desenhaCristais(c) {
    c.fillStyle = radial(c, 15, 24, 16, [[0, 'rgba(150,225,255,.55)'], [1, 'rgba(150,225,255,0)']]); circ(c, 15, 24, 16); c.fill();
    const base = () => poliR(c, [[3, 36.5], [5.5, 32.4], [11.6, 30.6], [19, 30.6], [25.4, 32.4], [27.4, 36.5], [22.6, 39], [8.4, 39]], 1.6);
    base(); c.fillStyle = grad(c, 31, 39, '#76698a', '#3a3242'); c.fill(); contorno(c, base, 1.6);
    const cor = '#8fdcff';
    cristal(c, 9.6, 34.4, 6.2, 16, -0.32, cor, 1.4);
    cristal(c, 20.8, 34.4, 6.4, 19, 0.28, cor, 1.4);
    cristal(c, 15, 35, 8.6, 30, 0.04, cor, 1.6);
    cristal(c, 7.6, 37, 3.6, 8, -0.5, cor, 1.1);
    cristal(c, 22.8, 37.2, 3.4, 7.4, 0.52, cor, 1.1);
    estrela4(c, 10.6, 10, 2.6, '#ffffff'); estrela4(c, 24.6, 16, 1.8, '#e8fbff');
  }
  // v0.20.2: barraca de lona em A, com a porta aberta, costuras, remendo e bandeirinha
  function desenhaBarraca(c) {
    const A = [28, 12], A2 = [55, 4.5], BL = [7, 55], BR = [45, 60], BR2 = [72, 51];
    const lado = () => poli(c, [A, A2, BR2, BR]);
    lado(); c.fillStyle = grad(c, 4, 60, '#c09660', '#8a6436'); c.fill();
    dentro(c, lado, () => {
      c.strokeStyle = 'rgba(80,52,24,.45)'; c.lineWidth = 0.8;
      for (const t of [0.34, 0.67]) { c.beginPath(); c.moveTo(A[0] + (A2[0] - A[0]) * t, A[1] + (A2[1] - A[1]) * t); c.lineTo(BR[0] + (BR2[0] - BR[0]) * t, BR[1] + (BR2[1] - BR[1]) * t); c.stroke(); }
      c.setLineDash([1.2, 1.2]); c.strokeStyle = 'rgba(255,240,210,.35)';
      for (const t of [0.36, 0.69]) { c.beginPath(); c.moveTo(A[0] + (A2[0] - A[0]) * t + 0.8, A[1] + (A2[1] - A[1]) * t); c.lineTo(BR[0] + (BR2[0] - BR[0]) * t + 0.8, BR[1] + (BR2[1] - BR[1]) * t); c.stroke(); }
      c.setLineDash([]);
      // remendo
      const rem = () => poli(c, [[52, 30], [59, 28], [61, 35.5], [54, 37.5]]);
      rem(); c.fillStyle = '#a8784a'; c.fill(); c.setLineDash([1, 1]); c.strokeStyle = 'rgba(255,235,200,.6)'; c.lineWidth = 0.6; c.stroke(); c.setLineDash([]);
      c.fillStyle = grad(c, 40, 60, 'rgba(31,24,56,0)', 'rgba(31,24,56,.3)'); c.fillRect(20, 40, 56, 22);
    });
    contorno(c, lado, 2);
    const frente = () => poli(c, [BL, A, BR]);
    frente(); c.fillStyle = radial(c, 20, 30, 34, [[0, '#f0d29c'], [0.55, '#d8b072'], [1, '#a88048']]); c.fill();
    dentro(c, frente, () => {
      c.fillStyle = grad(c, 46, 60, 'rgba(31,24,56,0)', 'rgba(31,24,56,.25)'); c.fillRect(0, 46, 50, 16);
      // porta aberta: abas presas dos lados e o escuro lá dentro
      const porta = () => { c.beginPath(); c.moveTo(19.4, 56.4); c.quadraticCurveTo(25, 40, 28.2, 25); c.quadraticCurveTo(31.4, 40, 37.4, 58.8); c.closePath(); };
      porta(); c.fillStyle = grad(c, 25, 58, '#3c2818', '#1c120a'); c.fill();
      for (const [p0, p1, ctl] of [[[19.4, 56.4], [28.2, 25], [21.4, 44]], [[37.4, 58.8], [28.2, 25], [35.2, 45.6]]]) {
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(ctl[0] + (p0[0] < 28 ? -3.2 : 3.2), ctl[1], p1[0], p1[1]); c.quadraticCurveTo(ctl[0], ctl[1] + 1, p0[0], p0[1]); c.closePath();
        c.fillStyle = p0[0] < 28 ? '#f4dcae' : '#c49a62'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
      }
      c.strokeStyle = '#7a4d28'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(17.4, 47.4); c.lineTo(21.6, 46.4); c.moveTo(39.4, 49.8); c.lineTo(35.2, 48.6); c.stroke();
    });
    borda(c, frente, 1.2, 1.2, 'rgba(255,250,230,.45)', 1.4);
    contorno(c, frente, 2);
    // mastro com bandeirinha
    traco(c, linhaPts(c, [[28, 12.6], [28, 3.4]]), 1.1, '#7a5232');
    c.beginPath(); c.moveTo(28.6, 3.4); c.quadraticCurveTo(32, 2.6, 36, 4.6); c.quadraticCurveTo(32.4, 5.6, 28.6, 7.6); c.closePath();
    c.fillStyle = '#d0463a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
    // estacas e cordas
    for (const [p, q] of [[A, [3, 60.5]], [BR2, [74.6, 56.6]]]) {
      c.strokeStyle = 'rgba(90,64,36,.85)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1] - 1.2); c.stroke();
      traco(c, linhaPts(c, [[q[0], q[1] - 2.6], [q[0], q[1]]]), 1, '#7a5232');
    }
  }
  // v0.20.2: fogueira com pedras em volta, lenha cruzada, chamas em camadas e fagulhas
  function desenhaFogueira(c) {
    c.fillStyle = radial(c, 18, 30, 18, [[0, 'rgba(255,190,80,.5)'], [1, 'rgba(255,150,50,0)']]); ell(c, 18, 30, 18, 9.5); c.fill();
    c.fillStyle = radial(c, 18, 19, 15, [[0, 'rgba(255,200,90,.36)'], [1, 'rgba(255,160,60,0)']]); circ(c, 18, 19, 15); c.fill();
    const pedras = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; pedras.push([18 + Math.cos(a) * 11.6, 31 + Math.sin(a) * 4.7, a, 2.7 + (k % 3) * 0.3]); }
    const pedra = ([x, y, a, s]) => {
      const p = () => poliR(c, [[x - s, y + 1.4], [x - s * 0.8, y - 1.2], [x, y - 2], [x + s * 0.9, y - 1], [x + s, y + 1.4], [x, y + 2]], 0.9);
      p(); c.fillStyle = radial(c, x - s * 0.4, y - 1.2, s * 1.6, [[0, '#c4beb2'], [1, '#6c675e']]); c.fill();
      c.fillStyle = 'rgba(255,170,70,.35)'; if (Math.sin(a) < 0) { ell(c, x, y + 0.8, s * 0.7, 0.9); c.fill(); }
      contorno(c, p, 1.1);
    };
    pedras.filter((p) => Math.sin(p[2]) < 0).forEach(pedra);
    // brasas
    c.fillStyle = radial(c, 18, 31, 9, [[0, '#ffcf5a'], [0.5, '#e0562a'], [1, '#5a2214']]); ell(c, 18, 31, 9, 3.4); c.fill();
    // lenha
    for (const [x0, y0, x1, y1] of [[8.4, 33.6, 27.6, 27.8], [9, 28, 28, 33.8]]) {
      traco(c, linhaPts(c, [[x0, y0], [x1, y1]]), 3.6, '#7a4d28', 'rgba(200,150,95,.55)');
      const pt = x0 < 9 && y0 > 30 ? [x0, y0] : [x1, y1];
      c.fillStyle = '#e0b478'; ell(c, pt[0], pt[1], 1.5, 1.8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
      c.strokeStyle = 'rgba(120,70,30,.7)'; c.lineWidth = 0.5; ell(c, pt[0], pt[1], 0.7, 0.9); c.stroke();
    }
    // chamas: vermelha por fora, laranja, amarela e o miolo claro
    const camadas = [
      [[18, 30, 15, 24, 0.4], [11.6, 30.6, 7, 13, -2.4], [24.6, 30.6, 6.4, 12, 2.2]],
      [[18, 30, 10.4, 17.5, 0.6], [12.6, 30.6, 4.4, 8.5, -1.6], [23.6, 30.6, 4, 8, 1.4]],
      [[18, 30, 6.4, 11.5, 0.4]],
      [[18, 30, 3, 6, 0.2]],
    ];
    const cores = [['#d8321a', '#ff7a2a'], ['#ff8a2a', '#ffb43a'], ['#ffd24a', '#ffec8a'], ['#fff6d0', '#ffffff']];
    camadas.forEach((cam, i) => {
      for (const [x, y, w, h, inc] of cam) {
        chama(c, x, y, w, h, inc);
        c.fillStyle = grad(c, y - h, y, cores[i][1], cores[i][0]); c.fill();
        if (i === 0) { c.strokeStyle = corLinha(); c.lineWidth = espessura(1.3); c.stroke(); }
      }
    });
    pedras.filter((p) => Math.sin(p[2]) >= 0).forEach(pedra);
    for (const [x, y, r] of [[10.6, 9.6, 0.8], [25.4, 7.4, 0.7], [20.6, 2.6, 0.6], [14.4, 4.4, 0.5]]) {
      c.fillStyle = 'rgba(255,200,90,.5)'; circ(c, x, y, r * 2.2); c.fill();
      c.fillStyle = '#fff0b0'; circ(c, x, y, r); c.fill();
    }
  }
  // v0.20.2: caixote de tábuas com moldura, travessa em diagonal e pregos
  function desenhaCaixote(c) {
    const b = caixaIso(c, 17, 28, 15, 7, 14, ['#cf9a60', '#a8713e', '#7e5129'], 1.6);
    const borda2 = 0.16;
    for (const [P, cor, s] of [[b.esq, '#c08650', 7], [b.dir, '#93612f', 8]]) {
      veios(c, P, 4, 'rgba(60,35,15,.35)', s);
      c.fillStyle = cor;
      faixa(c, P, 0, 0, 1, borda2); c.fill(); faixa(c, P, 0, 1 - borda2, 1, 1); c.fill();
      faixa(c, P, 0, 0, borda2, 1); c.fill(); faixa(c, P, 1 - borda2, 0, 1, 1); c.fill();
      poli(c, [naFace(P, borda2, 1 - borda2 - 0.1), naFace(P, 1 - borda2 - 0.12, borda2), naFace(P, 1 - borda2, borda2 + 0.1), naFace(P, borda2 + 0.12, 1 - borda2)]); c.fill();
      c.strokeStyle = 'rgba(42,29,21,.6)'; c.lineWidth = 0.6;
      faixa(c, P, borda2, borda2, 1 - borda2, 1 - borda2); c.stroke();
      c.fillStyle = '#d8d4cc';
      for (const [u, v] of [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]]) { const [x, y] = naFace(P, u, v); circ(c, x, y, 0.55); c.fill(); }
    }
    veios(c, b.topo, 4, 'rgba(70,40,15,.3)', 9);
    c.strokeStyle = 'rgba(42,29,21,.5)'; c.lineWidth = 0.6;
    for (const u of [0.33, 0.66]) { const [x0, y0] = naFace(b.topo, u, 0), [x1, y1] = naFace(b.topo, u, 1); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  }
  // v0.20.2: coluna de mármore com caneluras, faixa dourada, capitel, base e hera
  function desenhaColuna(c) {
    const cor = '#ece6d6', cx = 18;
    caixaIso(c, cx, 80.6, 15.4, 5.6, 4.2, ['#efe9dc', '#d8d1c0', '#b0a894'], 1.8);
    const toro = () => cilindro(c, cx, 73.8, 76.4, 11.4);
    toro(); dentro(c, toro, () => marmore(c, cx, 73.8, 76.4, 11.4, cor, false)); contorno(c, toro, 1.6);
    const fuste = () => cilindro(c, cx, 15.5, 74, 9.2);
    fuste(); dentro(c, fuste, () => {
      marmore(c, cx, 15.5, 74, 9.2, cor, true);
      rachadura(c, [[21.6, 30], [20, 35.6], [21.8, 40.4]], 'rgba(120,108,90,.75)', 0.9);
      c.fillStyle = grad(c, 15, 24, 'rgba(60,50,40,.3)', 'rgba(60,50,40,0)'); c.fillRect(8, 15, 20, 9);
    });
    contorno(c, fuste, 1.8);
    const ouro = () => cilindro(c, cx, 13.8, 16.6, 10);
    ouro(); c.fillStyle = gradX(c, cx - 10, cx + 10, [[0, '#b8862a'], [0.3, '#ffe9a0'], [0.6, '#e8c04a'], [1, '#8a5e1a']]); c.fill(); contorno(c, ouro, 1.4);
    const equino = () => { c.beginPath(); c.moveTo(cx - 10, 13.6); c.quadraticCurveTo(cx - 12.6, 11.8, cx - 13.6, 10); c.lineTo(cx + 13.6, 10); c.quadraticCurveTo(cx + 12.6, 11.8, cx + 10, 13.6); c.ellipse(cx, 13.6, 10, 3.6, 0, 0, Math.PI); c.closePath(); };
    equino(); dentro(c, equino, () => marmore(c, cx, 9, 14, 13.6, cor, false)); contorno(c, equino, 1.6);
    caixaIso(c, cx, 10.8, 15.8, 5.4, 4.2, ['#f6f2e8', '#ddd6c6', '#b6ae9a'], 1.8);
    // hera subindo pela coluna
    const hera = linhaPts(c, [[10.4, 75], [12, 68], [16.6, 62.4], [21.4, 58], [24.6, 52], [22.6, 46]]);
    hera(); c.strokeStyle = '#3d6a2a'; c.lineWidth = 1.1; c.stroke();
    for (const [x, y, a] of [[11.6, 71.6, -0.6], [13.6, 66, 0.4], [17.6, 61.6, -0.3], [21.4, 57, 0.5], [23.6, 52.6, -0.4], [22.4, 47.2, 0.3], [15.2, 64, 2.4], [24.6, 55.4, 2.6]]) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2.2, -1.8, 3.4, 0); c.quadraticCurveTo(2.2, 1.6, 0, 0); c.closePath();
      c.fillStyle = '#5ea443'; c.fill(); c.strokeStyle = '#2c5420'; c.lineWidth = 0.6; c.stroke();
      c.restore();
    }
    musgo(c, 9.6, 76.4, 3.6, 1.6); musgo(c, 27.4, 78.4, 2.6, 1.2);
  }
  // v0.20.2: coluna quebrada: ponta lascada, pedaço caído ao lado e musgo
  function desenhaColunaQuebrada(c) {
    const cor = '#ece6d6', cx = 18;
    caixaIso(c, cx, 47, 13, 4.8, 3.4, ['#efe9dc', '#d8d1c0', '#b0a894'], 1.8);
    const toro = () => cilindro(c, cx, 41.4, 43.4, 9.6);
    toro(); dentro(c, toro, () => marmore(c, cx, 41.4, 43.4, 9.6, cor, false)); contorno(c, toro, 1.6);
    const topo = [[cx - 7.6, 20.4], [cx - 5.6, 15.8], [cx - 3, 18.2], [cx - 0.4, 11.4], [cx + 2.4, 15.6], [cx + 4.8, 12.8], [cx + 7.6, 18.8]];
    const fuste = () => {
      c.beginPath(); c.moveTo(cx - 7.6, 20.4); c.lineTo(cx - 7.6, 41.6); c.ellipse(cx, 41.6, 7.6, 2.7, 0, Math.PI, 0, true);
      c.lineTo(cx + 7.6, 18.8); for (let i = topo.length - 2; i >= 0; i--) c.lineTo(topo[i][0], topo[i][1]); c.closePath();
    };
    fuste(); dentro(c, fuste, () => {
      marmore(c, cx, 18, 41.6, 7.6, cor, true);
      c.fillStyle = 'rgba(205,195,175,.9)'; poli(c, [...topo, [cx + 7.6, 22], [cx + 4.6, 17.4], [cx + 2.2, 19.6], [cx - 0.4, 15.8], [cx - 3, 21.6], [cx - 5.6, 19.4], [cx - 7.6, 23.4]]); c.fill();
      rachadura(c, [[cx - 1.2, 20], [cx + 0.6, 25.4], [cx - 0.8, 30]], 'rgba(120,108,90,.75)', 0.9);
    });
    contorno(c, fuste, 1.8);
    // pedaço caído, deitado no chão
    c.save(); c.translate(31, 46.6); c.rotate(0.3);
    const corpo = () => rr(c, -6.4, -3.6, 12.8, 7.2, 1.2);
    corpo(); c.fillStyle = grad(c, -3.6, 3.6, '#fbf8ef', '#b8b09c'); c.fill();
    dentro(c, corpo, () => { c.strokeStyle = 'rgba(140,128,108,.55)'; c.lineWidth = 0.7; for (const y of [-1.6, 0.4, 2.2]) { c.beginPath(); c.moveTo(-6, y); c.lineTo(6.4, y); c.stroke(); } });
    contorno(c, corpo, 1.5);
    const ponta = () => ell(c, -6.4, 0, 1.9, 3.6);
    ponta(); c.fillStyle = radial(c, -7, -1.2, 3.6, [[0, '#f4efe2'], [1, '#c8c0ac']]); c.fill(); contorno(c, ponta, 1.3);
    c.restore();
    musgo(c, 9.4, 43.6, 3.4, 1.5); musgo(c, 33.6, 43.6, 2.6, 1.1);
  }
  // v0.20.2: Altar Antigo: degrau, bloco com toalha e sol entalhado, tigela e a luz sagrada flutuando
  function desenhaAltar(c) {
    c.fillStyle = radial(c, 22, 12, 15, [[0, 'rgba(255,240,170,.65)'], [1, 'rgba(255,240,170,0)']]); circ(c, 22, 12, 15); c.fill();
    caixaIso(c, 22, 41.5, 19, 8.6, 2.6, ['#aaa392', '#8e8777', '#6f695c'], 1.6);
    const b = caixaIso(c, 22, 39, 11, 5.2, 16.5, ['#d6cebc', '#bdb4a0', '#968d79'], 1.8);
    const [sx, sy] = naFace(b.esq, 0.5, 0.48);
    c.strokeStyle = 'rgba(255,250,235,.5)'; c.lineWidth = 0.7; ell(c, sx + 0.6, sy + 0.6, 2.4, 2.8); c.stroke();
    c.strokeStyle = 'rgba(80,70,55,.65)'; c.lineWidth = 0.9; ell(c, sx, sy, 2.4, 2.8); c.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.beginPath(); c.moveTo(sx + Math.cos(a) * 3.3, sy + Math.sin(a) * 3.8); c.lineTo(sx + Math.cos(a) * 4.6, sy + Math.sin(a) * 5.2); c.stroke(); }
    c.fillStyle = 'rgba(255,214,90,.55)'; ell(c, sx, sy, 1.6, 1.9); c.fill();
    c.strokeStyle = 'rgba(70,62,50,.55)'; c.lineWidth = 0.8;
    for (const v of [0.3, 0.62]) { linhaPts(c, [naFace(b.dir, 0.16, v), naFace(b.dir, 0.84, v)])(); c.stroke(); }
    for (let u = 0.24; u < 0.8; u += 0.14) { const [x, y] = naFace(b.dir, u, 0.46); c.beginPath(); c.moveTo(x - 0.6, y - 1.6); c.lineTo(x + 0.4, y + 1.2); c.stroke(); }
    // tigela com a luz em cima
    const tig = () => { c.beginPath(); c.ellipse(22, 20.6, 4.6, 1.8, 0, 0, Math.PI); c.lineTo(20.4, 23.2); c.lineTo(23.6, 23.2); c.closePath(); };
    tig(); c.fillStyle = gradX(c, 17, 27, [[0, '#ffe9a0'], [0.5, '#e8c04a'], [1, '#8a5e1a']]); c.fill(); contorno(c, tig, 1.1);
    c.fillStyle = radial(c, 22, 11, 8, [[0, 'rgba(255,255,230,.95)'], [0.45, 'rgba(255,236,150,.6)'], [1, 'rgba(255,220,120,0)']]); circ(c, 22, 11, 8); c.fill();
    c.strokeStyle = 'rgba(255,245,200,.85)'; c.lineWidth = 0.9;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2, r0 = 4.8, r1 = k % 2 ? 7 : 8.6; c.beginPath(); c.moveTo(22 + Math.cos(a) * r0, 11 + Math.sin(a) * r0); c.lineTo(22 + Math.cos(a) * r1, 11 + Math.sin(a) * r1); c.stroke(); }
    const orbe = () => circ(c, 22, 11, 3.4);
    orbe(); c.fillStyle = radial(c, 21, 10, 4, [[0, '#ffffff'], [0.6, '#fff0a0'], [1, '#f0c040']]); c.fill(); c.strokeStyle = '#c8962a'; c.lineWidth = 1; c.stroke();
    musgo(c, 9.4, 40.6, 3.4, 1.5); musgo(c, 35, 42.2, 2.4, 1.1);
  }
  // v0.20.2: Diário do Mineiro: caderno aberto numa pedra da caverna, preso por uma pedrinha
  function desenhaDiario(c) {
    c.fillStyle = radial(c, 18, 19, 16, [[0, 'rgba(255,225,140,.5)'], [1, 'rgba(255,225,140,0)']]); circ(c, 18, 19, 16); c.fill();
    pedregulho(c, {
      cor: '#6a5e72', semente: 9, r: 1.8, lw: 1.6, pintas: 10,
      pts: [[3, 27], [5.5, 21.5], [12, 18.6], [24, 18.4], [31.5, 21], [33.6, 27], [28.4, 31.6], [16, 32.6], [7.2, 31.2]],
      topo: [[[6, 21.8], [12.2, 19.2], [24, 19], [31, 21.6], [25.4, 25.4], [11, 25.6]]],
    });
    c.save(); c.translate(18.4, 21.2); c.rotate(-0.12);
    const capa = () => rr(c, -11.4, -6.4, 22.8, 12.4, 1.6);
    capa(); c.fillStyle = grad(c, -6, 6, '#8a5530', '#5e361c'); c.fill(); contorno(c, capa, 1.4);
    for (const s of [-1, 1]) {
      const pag = () => { c.beginPath(); c.moveTo(0, -4.6); c.quadraticCurveTo(s * 5, -6.6, s * 10.2, -5.2); c.lineTo(s * 10.2, 4.4); c.quadraticCurveTo(s * 5, 3.2, 0, 4.8); c.closePath(); };
      pag(); c.fillStyle = gradX(c, 0, s * 10, [[0, '#cbbd9c'], [0.25, '#f2e8cc'], [1, '#e6d9b8']]); c.fill();
      dentro(c, pag, () => {
        c.strokeStyle = 'rgba(110,90,65,.6)'; c.lineWidth = 0.55;
        for (let k = 0; k < 4; k++) { const y = -2.8 + k * 1.9, fim = k === 3 ? 5.4 : 8.6; c.beginPath(); c.moveTo(s * 1.6, y + 0.3); c.quadraticCurveTo(s * 5, y - 0.9, s * fim, y - 0.3); c.stroke(); }
      });
      contorno(c, pag, 1);
    }
    c.strokeStyle = 'rgba(90,60,35,.65)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -4.6); c.lineTo(0, 4.8); c.stroke();
    poli(c, [[0.6, 4.6], [2, 4.6], [1.8, 8.4], [1.3, 7.6], [0.8, 8.4]]); c.fillStyle = '#c0302a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.6; c.stroke();
    c.restore();
    pedregulho(c, { cor: '#7a6e82', semente: 3, r: 1, lw: 1.1, pintas: 3, pts: [[6.2, 19.4], [7.4, 16.8], [10.4, 16], [12.4, 17.4], [11.8, 19.8], [8.6, 20.6]] });
  }
  // v0.20.2: Coração de Elúria: cristal enorme rachado de cima a baixo, com os três buracos das lascas
  function desenhaCoracao(c) {
    c.fillStyle = radial(c, 40, 50, 40, [[0, 'rgba(255,90,160,.42)'], [0.6, 'rgba(255,70,140,.15)'], [1, 'rgba(255,70,140,0)']]); circ(c, 40, 50, 40); c.fill();
    pedregulho(c, {
      cor: '#5e5066', semente: 77, lw: 2,
      pts: [[6, 99], [11, 90], [22, 86], [40, 87], [57, 85.6], [68, 89.6], [74, 98], [64, 105.4], [40, 107.8], [17, 105.6]],
      topo: [[[11.6, 90.6], [22.4, 87], [40, 88], [57, 86.6], [67, 90.4], [55, 94], [40, 94.6], [24, 94]]],
    });
    const T = [40, 3], L = [20.5, 30], M1 = [32.5, 34.5], M2 = [47.5, 34.5], R = [59.5, 30], Lb = [21.5, 86], M1b = [32.5, 92], M2b = [47.5, 92], Rb = [58.5, 86];
    const corpo = () => poli(c, [T, R, Rb, M2b, M1b, Lb, L]);
    corpo(); c.fillStyle = '#e8508e'; c.fill();
    dentro(c, corpo, () => {
      const face = (pts, a, b, x0, x1) => { poli(c, pts); c.fillStyle = gradX(c, x0, x1, [[0, a], [1, b]]); c.fill(); };
      face([L, M1, M1b, Lb], '#ffa6d0', '#f06aa4', 20, 33);
      face([M1, M2, M2b, M1b], '#ea5a98', '#c43278', 32, 48);
      face([M2, R, Rb, M2b], '#b02866', '#7a1446', 47, 60);
      face([T, L, M1], '#ffe0f0', '#ffc0de', 20, 40);
      face([T, M1, M2], '#ffb0d6', '#f48abc', 32, 48);
      face([T, M2, R], '#e0559a', '#b8307a', 40, 60);
      c.fillStyle = radial(c, 38, 54, 22, [[0, 'rgba(255,240,250,.55)'], [1, 'rgba(255,200,230,0)']]); circ(c, 38, 54, 22); c.fill();
      c.strokeStyle = 'rgba(255,235,245,.6)'; c.lineWidth = 1;
      for (const [p, q] of [[M1, M1b], [T, M1], [T, M2], [L, M1], [M1, M2]]) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      c.strokeStyle = 'rgba(80,10,40,.4)'; c.beginPath(); c.moveTo(M2[0], M2[1]); c.lineTo(M2b[0], M2b[1]); c.moveTo(M2[0], M2[1]); c.lineTo(R[0], R[1]); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; poli(c, [[23.6, 36.5], [27.2, 35.6], [26, 64], [23, 68]]); c.fill();
      poli(c, [[30.4, 15], [35.2, 9.8], [32.6, 23]]); c.fill();
      c.fillStyle = grad(c, 78, 92, 'rgba(60,10,40,0)', 'rgba(60,10,40,.45)'); c.fillRect(18, 78, 44, 16);
    });
    // a rachadura e os três buracos das lascas
    const R1 = [[41.2, 5.6], [37.4, 18], [42.6, 27], [38, 40], [43.2, 52], [37.6, 66], [42, 78], [39.4, 92]];
    c.save(); c.translate(1, 0.6); linhaPts(c, R1)(); c.restore(); c.strokeStyle = 'rgba(255,225,240,.65)'; c.lineWidth = 1; c.stroke();
    linhaPts(c, R1)(); c.strokeStyle = '#4a0828'; c.lineWidth = 1.6; c.stroke();
    for (const [x, y] of [[39.8, 33.6], [40.6, 46], [40, 72]]) {
      const b = () => poli(c, [[x, y - 4.2], [x + 2.5, y], [x, y + 4.2], [x - 2.5, y]]);
      b(); c.fillStyle = radial(c, x, y, 4.4, [[0, '#ff5aa6'], [0.5, '#7a1040'], [1, '#3a0620']]); c.fill(); contorno(c, b, 1.2);
    }
    contorno(c, corpo, 2.4);
    pedregulho(c, {
      cor: '#5e5066', semente: 78, lw: 1.8, pintas: 8,
      pts: [[25, 101.6], [27.6, 95.4], [34, 92.4], [40, 93.8], [46, 92.4], [52.4, 95], [55.2, 101], [48.6, 104.8], [40, 105.8], [31, 104.8]],
      topo: [[[28.6, 96], [34, 93.2], [40, 94.6], [46, 93.2], [51.6, 95.6], [46, 98.6], [34, 98.6]]],
    });
    const rosa = '#f070a8';
    cristal(c, 16.6, 99, 7.6, 19, -0.42, rosa, 1.4); cristal(c, 64, 98, 8, 21, 0.36, rosa, 1.4);
    cristal(c, 26.4, 103.4, 5, 11, -0.24, '#ff8ec0', 1.2); cristal(c, 54.4, 103.6, 4.6, 10, 0.26, '#ff8ec0', 1.2);
    estrela4(c, 27, 12, 3, '#ffffff'); estrela4(c, 58.4, 22, 2.2, '#ffe0f0'); estrela4(c, 14, 62, 2, '#ffe0f0');
  }
  // v0.20.2: Mural de Valdora: quadro de cortiça com moldura, telhadinho, postes e recados pregados
  function desenhaMural(c) {
    for (const x of [11, 45]) {
      const p = () => rr(c, x - 2.6, 30, 5.2, 37.6, 1.2);
      p(); c.fillStyle = gradX(c, x - 2.6, x + 2.6, [[0, '#9a6a3e'], [0.45, '#7a4d28'], [1, '#4e2f17']]); c.fill(); contorno(c, p, 1.6);
    }
    const mold = () => rr(c, 3, 12, 50, 31, 2.4);
    mold(); c.fillStyle = grad(c, 12, 43, '#b07a42', '#7a4d28'); c.fill();
    dentro(c, mold, () => veios(c, [[3, 12], [53, 12], [53, 43], [3, 43]], 7, 'rgba(60,35,15,.35)', 12));
    contorno(c, mold, 2);
    const cort = () => rr(c, 6.6, 15.4, 42.8, 24.4, 1.4);
    cort(); c.fillStyle = '#c99a5c'; c.fill();
    dentro(c, cort, () => {
      const r = G.rng(33);
      for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? 'rgba(120,80,40,.35)' : 'rgba(255,230,180,.35)'; circ(c, 7 + r() * 42, 16 + r() * 23, 0.4 + r() * 0.4); c.fill(); }
      c.fillStyle = grad(c, 15.4, 19, 'rgba(60,35,15,.45)', 'rgba(60,35,15,0)'); c.fillRect(6, 15.4, 44, 4);
    });
    c.strokeStyle = OUT; c.lineWidth = 1.1; cort(); c.stroke();
    const papeis = [[10, 18, -0.1, '#f4ecd8', '#c2453b'], [23.6, 17.2, 0.08, '#fff6c0', '#3a7ad0'], [37, 18.6, -0.05, '#e8f0ff', '#c2453b'], [15.6, 28.4, 0.06, '#f4ecd8', '#e8a33a'], [30.4, 28.8, -0.08, '#ffe0d0', '#3a7ad0']];
    for (const [x, y, a, cor, pino] of papeis) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = 'rgba(40,20,10,.3)'; c.fillRect(0.8, 0.9, 10, 9.6);
      const f = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.lineTo(10, 7.4); c.lineTo(7.6, 9.6); c.lineTo(0, 9.6); c.closePath(); };
      f(); c.fillStyle = cor; c.fill(); contorno(c, f, 0.8);
      poli(c, [[10, 7.4], [7.6, 7.6], [7.6, 9.6]]); c.fillStyle = sombreia(cor, 0.18); c.fill();
      c.fillStyle = 'rgba(110,95,75,.75)'; c.fillRect(1.8, 3, 6.2, 0.8); c.fillRect(1.8, 5, 5, 0.8); c.fillRect(1.8, 7, 4.2, 0.8);
      c.fillStyle = OUT; circ(c, 5, 0.6, 1.5); c.fill(); c.fillStyle = pino; circ(c, 5, 0.6, 1.1); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; circ(c, 4.6, 0.2, 0.4); c.fill();
      c.restore();
    }
    const teto = () => poli(c, [[0.6, 13.6], [28, 2.2], [55.4, 13.6], [52.4, 15.6], [28, 5.6], [3.6, 15.6]]);
    teto(); c.fillStyle = grad(c, 2, 16, '#d0544a', '#8e2a24'); c.fill();
    dentro(c, teto, () => {
      c.strokeStyle = 'rgba(60,15,10,.45)'; c.lineWidth = 0.7;
      for (let x = 6; x < 52; x += 4.2) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x + (x < 28 ? 2 : -2), 16); c.stroke(); }
      c.strokeStyle = 'rgba(255,220,200,.45)'; c.beginPath(); c.moveTo(2.4, 13.4); c.lineTo(28, 3); c.stroke();
    });
    contorno(c, teto, 1.8);
  }
  // v0.20.2: Tábua Antiga: pedra de pé com letras gastas, musgo e uma runa rosa acesa
  function desenhaTabua(c) {
    const monte = () => ell(c, 22, 42.6, 18.6, 5);
    monte(); c.fillStyle = radial(c, 17, 41, 19, [[0, '#82c35c'], [1, '#4a8735']]); c.fill(); contorno(c, monte, 1.4);
    const laje = (dx, dy) => () => { c.beginPath(); c.moveTo(9 + dx, 43 + dy); c.lineTo(9 + dx, 16 + dy); c.quadraticCurveTo(21.5 + dx, 3.6 + dy, 34 + dx, 16 + dy); c.lineTo(34 + dx, 43 + dy); c.closePath(); };
    const tras = laje(3.4, -1.6), frente = laje(0, 0);
    tras(); c.fillStyle = '#626256'; c.fill(); contorno(c, tras, 2);
    frente(); c.fillStyle = radial(c, 16, 14, 32, [[0, '#bcbcae'], [0.55, '#9a9a8c'], [1, '#6e6e62']]); c.fill();
    dentro(c, frente, () => {
      const r = G.rng(48);
      for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.55 ? 'rgba(60,60,50,.35)' : 'rgba(255,255,240,.4)'; circ(c, 9 + r() * 25, 6 + r() * 37, 0.35 + r() * 0.5); c.fill(); }
      for (let row = 0; row < 5; row++) {
        const y = 20 + row * 4.4;
        for (let x = 12; x < 31; x += 3.2 + r() * 1.4) {
          const g = Math.floor(r() * 4), pts = g === 0 ? [[x, y], [x + 1.6, y - 1.8], [x + 2, y + 0.4]] : g === 1 ? [[x, y - 1.8], [x, y + 0.6], [x + 1.6, y - 0.6]] : g === 2 ? [[x, y - 1.6], [x + 2, y - 1.6], [x + 1, y + 0.6]] : [[x, y], [x + 1, y - 1.8], [x + 2, y]];
          if (row === 4 && x > 22) break;
          rachadura(c, pts.map(([px, py]) => [px, (py - y) * 0.8 + y]), 'rgba(50,50,42,.5)', 0.65);
        }
      }
      rachadura(c, [[29, 7.4], [27.6, 12.6], [30, 15.6]], 'rgba(50,50,42,.7)', 0.9);
      c.fillStyle = grad(c, 34, 44, 'rgba(31,24,56,0)', 'rgba(31,24,56,.3)'); c.fillRect(8, 34, 28, 10);
    });
    borda(c, frente, 1.1, 1.3, 'rgba(255,255,240,.4)', 1.4);
    contorno(c, frente, 2);
    c.fillStyle = radial(c, 21.6, 12.6, 6, [[0, 'rgba(255,120,190,.7)'], [1, 'rgba(255,90,170,0)']]); circ(c, 21.6, 12.6, 6); c.fill();
    c.strokeStyle = '#ff7ac4'; c.lineWidth = 1; circ(c, 21.6, 12.6, 2.6); c.stroke();
    c.beginPath(); c.moveTo(21.6, 9); c.lineTo(21.6, 16.2); c.moveTo(19.4, 11.2); c.lineTo(23.8, 14.2); c.stroke();
    musgo(c, 14.6, 10.8, 5.4, 2.2); musgo(c, 31.6, 41.6, 4.4, 1.8);
    for (const [x, h] of [[7.6, 5], [11, 4], [33.6, 4.6], [37, 5.4]]) tufo(c, x, 44.6, h, CHAO.g);
  }
  // v0.20.2: Mirante: torre de madeira com pernas em X, plataforma com corrimão, telhado de telhas e bandeira
  function desenhaMirante(c) {
    for (const [x, y, r] of [[8.4, 60.6, 2.2], [39.6, 60.6, 2.2]]) { const p = () => ell(c, x, y, r * 1.4, r * 0.8); p(); c.fillStyle = radial(c, x - 1, y - 0.6, r * 2, [[0, '#c4beb2'], [1, '#6c675e']]); c.fill(); contorno(c, p, 1.1); }
    traco(c, linhaPts(c, [[16.6, 57], [18, 31]]), 1.8, '#5e3c20'); traco(c, linhaPts(c, [[31.4, 57], [30, 31]]), 1.8, '#5e3c20');
    traco(c, linhaPts(c, [[11, 51], [36.4, 34]]), 1.4, '#7a4d28', 'rgba(235,190,140,.45)');
    traco(c, linhaPts(c, [[37, 51], [11.6, 34]]), 1.4, '#7a4d28', 'rgba(235,190,140,.45)');
    for (const [x0, x1] of [[8.6, 12.2], [39.4, 35.8]]) traco(c, linhaPts(c, [[x0, 60], [x1, 30]]), 2.6, '#8a5a32', 'rgba(235,190,140,.55)');
    const b = caixaIso(c, 24, 29, 15.5, 5.6, 2.6, ['#c4904f', '#9a6a3a', '#76502a'], 1.5);
    veios(c, b.topo, 4, 'rgba(70,40,15,.35)', 14);
    // postes do telhado e corrimão
    for (const [p, dx] of [[b.W, 0.8], [b.S, 0], [b.E, -0.8]]) traco(c, linhaPts(c, [[p[0] + dx, p[1]], [p[0] + dx, p[1] - 9.4]]), 1.3, '#8a5a32', 'rgba(235,190,140,.5)');
    for (const [p, q] of [[b.W, b.S], [b.S, b.E]]) {
      traco(c, linhaPts(c, [[p[0], p[1] - 4.6], [q[0], q[1] - 4.6]]), 0.9, '#a0703a');
      for (const t of [0.33, 0.66]) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; traco(c, linhaPts(c, [[x, y], [x, y - 4.6]]), 0.6, '#8a5a32'); }
    }
    const A = [24, 5.6], W = [4.4, 16.4], S = [24, 22.2], E = [43.6, 16.4];
    const esq = () => poli(c, [A, W, S]), dir = () => poli(c, [A, S, E]);
    for (const [f, a, bb] of [[esq, '#d85a4c', '#a8382e'], [dir, '#a8382e', '#7a221c']]) {
      f(); c.fillStyle = grad(c, 5, 22, a, bb); c.fill();
      dentro(c, f, () => { c.strokeStyle = 'rgba(60,15,10,.4)'; c.lineWidth = 0.7; for (let y = 9; y < 23; y += 3) { c.beginPath(); c.moveTo(2, y + (f === esq ? 1.5 : 0)); c.lineTo(46, y + (f === esq ? -2 : 3.4)); c.stroke(); } });
    }
    c.strokeStyle = 'rgba(255,220,200,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(A[0] - 0.6, A[1] + 1.4); c.lineTo(W[0] + 1.8, W[1] - 0.2); c.stroke();
    c.strokeStyle = corLinha(); c.lineWidth = 1; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(S[0], S[1]); c.stroke();
    poli(c, [A, E, S, W]); c.lineWidth = espessura(1.8); c.stroke();
    traco(c, linhaPts(c, [[24, 5.8], [24, 0.8]]), 0.9, '#6a4528');
    c.beginPath(); c.moveTo(24.4, 0.9); c.quadraticCurveTo(28, 0.4, 31.4, 2.4); c.quadraticCurveTo(28, 3.4, 24.4, 4.6); c.closePath();
    c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
  }
  // v0.20.2: Altar Quebrado (Ruínas): bloco de mármore partido, o pedaço da direita tombado, a fonte entalhada brilhando
  function desenhaAltarQuebrado(c) {
    c.fillStyle = radial(c, 24, 26, 18, [[0, 'rgba(111,210,255,.38)'], [1, 'rgba(111,210,255,0)']]); circ(c, 24, 26, 18); c.fill();
    caixaIso(c, 28, 40.4, 25, 8.4, 2.6, ['#ddd6c6', '#c4bcaa', '#a39b88'], 1.6);
    const corte = [[35.4, 0], [37.4, 14], [34.4, 21], [37.6, 27], [34.8, 33], [37.2, 41], [35.6, 52]];
    const bloco = () => {
      const b = caixaIso(c, 28, 38, 15, 6, 15, ['#f6f2e8', '#e2dccd', '#bdb5a2'], 1.8);
      const [fx, fy] = naFace(b.esq, 0.52, 0.5);
      c.strokeStyle = '#6fd2ff'; c.lineWidth = 1.3;
      c.beginPath(); c.arc(fx, fy + 1.4, 3.4, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.beginPath(); c.moveTo(fx, fy + 1); c.lineTo(fx, fy - 4); c.stroke();
      c.beginPath(); c.moveTo(fx - 2.4, fy + 4); c.lineTo(fx + 2.4, fy + 4); c.stroke();
      const [gx, gy] = naFace(b.dir, 0.45, 0.48);
      c.beginPath(); c.arc(gx, gy, 3, Math.PI, TAU); c.stroke();
      c.strokeStyle = 'rgba(80,70,55,.5)'; c.lineWidth = 0.7; faixa(c, b.esq, 0.1, 0.12, 0.9, 0.86); c.stroke();
      return b;
    };
    c.save(); poli(c, [[0, 0], ...corte, [0, 52]]); c.clip(); bloco();
    c.strokeStyle = corLinha(); c.lineWidth = espessura(1.6); poli(c, [[13, 23], [28, 17], [43, 23], [43, 38], [28, 44], [13, 38]]); c.clip(); linhaPts(c, corte)(); c.stroke();
    c.restore();
    c.save(); c.translate(3.2, 2); c.translate(41, 40); c.rotate(0.12); c.translate(-41, -40);
    poli(c, [...corte, [56, 52], [56, 0]]); c.clip(); bloco();
    poli(c, [[13, 23], [28, 17], [43, 23], [43, 38], [28, 44], [13, 38]]); c.clip();
    poli(c, [...corte, ...corte.slice().reverse().map(([x, y]) => [x + 2.2, y])]); c.fillStyle = '#e4dccb'; c.fill();
    const r = G.rng(19); c.fillStyle = 'rgba(120,110,90,.5)'; for (let i = 0; i < 10; i++) { circ(c, 35.5 + r() * 2.6, 18 + r() * 24, 0.35); c.fill(); }
    c.strokeStyle = corLinha(); c.lineWidth = espessura(1.6); linhaPts(c, corte)(); c.stroke();
    c.restore();
    for (const [x, y, s] of [[45.6, 44.6, 1.6], [49.4, 41.8, 1.2], [9.4, 42.4, 1.3]]) {
      const p = () => poliR(c, [[x - s, y + 0.6], [x - s * 0.5, y - s * 0.8], [x + s * 0.8, y - s * 0.6], [x + s, y + 0.7], [x, y + s * 0.8]], 0.5);
      p(); c.fillStyle = radial(c, x - 0.6, y - 0.6, s * 2, [[0, '#fbf8ef'], [1, '#bdb5a2']]); c.fill(); contorno(c, p, 1);
    }
    musgo(c, 12.4, 41.8, 4, 1.8); musgo(c, 45, 40.6, 3, 1.3); musgo(c, 16, 24.6, 2.6, 1.2);
  }
  // v0.20.2: Estátua sem Rosto: guerreira de mármore com escudo e lança, o rosto raspado, num pedestal com letras
  function desenhaEstatua(c) {
    const m = '#e6e0d2';
    const b = caixaIso(c, 22, 84, 17, 6, 11, ['#ece7da', '#d3ccbb', '#aaa290'], 1.8);
    c.strokeStyle = 'rgba(90,80,65,.55)'; c.lineWidth = 0.8;
    for (const v of [0.35, 0.6]) { linhaPts(c, [naFace(b.esq, 0.15, v), naFace(b.esq, 0.85, v)])(); c.stroke(); linhaPts(c, [naFace(b.dir, 0.15, v), naFace(b.dir, 0.7, v)])(); c.stroke(); }
    // lança
    traco(c, linhaPts(c, [[34.6, 74.6], [36.2, 9]]), 1.6, '#d8d2c2', 'rgba(255,255,255,.7)');
    const ponta = () => poli(c, [[36.4, 1.4], [38.8, 8.6], [36.3, 11.4], [33.9, 8.8]]);
    ponta(); c.fillStyle = gradX(c, 34, 39, [[0, '#fbf8ef'], [1, '#b8b09c']]); c.fill(); contorno(c, ponta, 1.3);
    // vestido
    const vest = () => { c.beginPath(); c.moveTo(15, 42); c.quadraticCurveTo(12, 60, 10.4, 74.6); c.quadraticCurveTo(22, 78, 32.8, 74.4); c.quadraticCurveTo(31, 58, 28.4, 42); c.closePath(); };
    volume(c, vest, m, [10, 42, 23, 34], { lw: 1.8, textura: () => {
      c.strokeStyle = 'rgba(120,110,90,.45)'; c.lineWidth = 0.8;
      for (const [x0, x1] of [[17.4, 15], [21.6, 21.4], [25.8, 28]]) { c.beginPath(); c.moveTo(x0, 46); c.quadraticCurveTo((x0 + x1) / 2 + 0.6, 60, x1, 75); c.stroke(); }
    } });
    const tronco = () => rr(c, 14.6, 29, 13.6, 15.4, 4.4);
    volume(c, tronco, m, [14.6, 29, 13.6, 15.4], { lw: 1.8, textura: () => { c.fillStyle = 'rgba(120,110,90,.3)'; c.fillRect(14, 40.6, 15, 1.4); } });
    traco(c, linhaPts(c, [[27.4, 32.4], [32.4, 40.4], [35, 36.6]]), 3, m, 'rgba(255,255,255,.55)');
    // cabeça raspada (sem rosto) e cabelo preso
    const cab = () => ell(c, 21.6, 21, 5.8, 6.6);
    volume(c, cab, m, [15.8, 14.4, 11.6, 13.2], { lw: 1.8, textura: () => {
      c.strokeStyle = 'rgba(120,108,88,.6)'; c.lineWidth = 0.7;
      for (const y of [18.4, 20.4, 22.4, 24.4]) { c.beginPath(); c.moveTo(17.4, y); c.lineTo(25.4, y + 1.2); c.stroke(); }
    } });
    const coque = () => ell(c, 25.6, 15.6, 2.6, 2.4);
    volume(c, coque, m, [23, 13.2, 5.2, 4.8], { lw: 1.4, brilho: 0 });
    // escudo com a fonte
    const esc = () => ell(c, 12.4, 51, 8, 11.6);
    volume(c, esc, '#dcd5c4', [4.4, 39.4, 16, 23.2], { lw: 1.9, textura: () => {
      c.strokeStyle = 'rgba(120,110,90,.6)'; c.lineWidth = 0.8; ell(c, 12.4, 51, 6.2, 9.6); c.stroke();
      c.strokeStyle = '#8fb8d0'; c.lineWidth = 1.4; c.beginPath(); c.arc(12.4, 53.4, 3, Math.PI, 0); c.stroke();
      c.beginPath(); c.moveTo(12.4, 53); c.lineTo(12.4, 47.4); c.stroke();
    } });
    rachadura(c, [[16.8, 58], [14.6, 61.4]], 'rgba(110,100,80,.7)', 0.8);
    musgo(c, 9.4, 80.6, 4, 1.7); musgo(c, 31, 77.4, 3, 1.3); musgo(c, 26.4, 31.6, 1.8, 1.2);
  }
  // v0.20.2: Mural de Pedra (Ruínas): laje com moldura, a Fonte e o Titã em relevo, e a figura de capa pintada por cima
  function desenhaMuralPedra(c) {
    caixaIso(c, 32, 55.4, 29, 5.6, 3, ['#d8d1c0', '#c2bba8', '#9e9682'], 1.6);
    const laje = (dx, dy) => () => rr(c, 5 + dx, 6 + dy, 54, 45, 3);
    const tras = laje(3, -2), frente = laje(0, 0);
    tras(); c.fillStyle = '#a39b88'; c.fill(); contorno(c, tras, 2);
    frente(); c.fillStyle = radial(c, 18, 14, 60, [[0, '#f4f0e6'], [0.6, '#ddd6c6'], [1, '#b8b09c']]); c.fill();
    dentro(c, frente, () => {
      const r = G.rng(64);
      for (let i = 0; i < 50; i++) { c.fillStyle = r() < 0.5 ? 'rgba(110,100,85,.3)' : 'rgba(255,255,250,.5)'; circ(c, 5 + r() * 54, 6 + r() * 45, 0.35 + r() * 0.45); c.fill(); }
      const quadro = () => rr(c, 9.5, 10.5, 45, 36, 2);
      c.strokeStyle = 'rgba(255,255,250,.7)'; c.lineWidth = 1; c.save(); c.translate(0.7, 0.7); quadro(); c.restore(); c.stroke();
      c.strokeStyle = 'rgba(110,100,85,.6)'; quadro(); c.stroke();
      // a Fonte
      c.fillStyle = '#c8c0ac'; ell(c, 21, 40, 7.4, 2.4); c.fill(); c.fillRect(19.6, 30, 2.8, 10);
      c.strokeStyle = '#6fa8c8'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(21, 33, 5.2, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.beginPath(); c.moveTo(21, 30); c.lineTo(21, 23.4); c.stroke();
      c.beginPath(); c.moveTo(15.4, 39); c.quadraticCurveTo(21, 36.4, 26.6, 39); c.stroke();
      // o Titã dormindo
      c.fillStyle = '#b8b09c'; ell(c, 42.6, 38.4, 9.4, 5); c.fill(); circ(c, 50.4, 33, 3.6); c.fill();
      c.strokeStyle = 'rgba(255,255,250,.6)'; c.lineWidth = 0.7; c.beginPath(); c.arc(42.6, 38.4, 9, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
      c.strokeStyle = 'rgba(90,80,65,.55)'; c.beginPath(); c.moveTo(49, 32.6); c.lineTo(51.6, 33); c.stroke();
      // a figura de capa, pintada por cima com tinta nova, segurando o cristal vermelho
      c.fillStyle = '#5a3a8a'; poli(c, [[31.4, 43], [33.6, 21.6], [39, 43]]); c.fill(); circ(c, 34.2, 20, 2.7); c.fill();
      c.fillRect(32.2, 42.8, 0.8, 2.6); c.fillRect(36.8, 42.8, 0.8, 3.4);
      c.fillStyle = radial(c, 38.6, 25.6, 4, [[0, 'rgba(255,80,90,.6)'], [1, 'rgba(255,80,90,0)']]); circ(c, 38.6, 25.6, 4); c.fill();
      poli(c, [[38.6, 23], [40.2, 25.6], [38.6, 28.2], [37, 25.6]]); c.fillStyle = '#e8384a'; c.fill();
      c.fillStyle = '#5a3a8a'; c.font = 'bold 8px serif'; c.fillText('C.', 44.6, 47.4);
      c.fillRect(46.6, 47.4, 0.6, 2.2);
      rachadura(c, [[55, 12], [51.6, 18.6], [53.6, 23]], 'rgba(100,90,75,.7)', 0.9);
      c.fillStyle = grad(c, 40, 51, 'rgba(31,24,56,0)', 'rgba(31,24,56,.2)'); c.fillRect(4, 40, 56, 12);
    });
    borda(c, frente, 1.1, 1.3, 'rgba(255,255,250,.5)', 1.4);
    contorno(c, frente, 2);
    musgo(c, 9.6, 50.4, 5, 2); musgo(c, 57, 9.6, 3, 1.4); musgo(c, 50.6, 51.6, 3.4, 1.4);
  }
  // Runa acesa (golens rúnicos)
  function runa(c, x, y, cor) {
    c.fillStyle = radial(c, x + 0.8, y, 4.2, [[0, rgba(cor, 0.5)], [1, rgba(cor, 0)]]); circ(c, x + 0.8, y, 4.2); c.fill();
    c.strokeStyle = cor; c.lineWidth = 0.9; c.beginPath();
    c.moveTo(x, y - 2.6); c.lineTo(x, y + 2.6); c.moveTo(x, y - 2.6); c.lineTo(x + 1.8, y - 1.1); c.lineTo(x, y + 0.3); c.lineTo(x + 1.9, y + 2.6); c.stroke();
  }
  // v0.20: morcego (e o de Âmbar): asas de membrana com os ossos dos dedos, pelo, orelhas grandes, olhos acesos e presas
  function morcego(c, k) {
    for (const s of [-1, 1]) {
      c.save(); c.translate(25, 0); c.scale(s, 1);
      const asa = () => {
        c.beginPath(); c.moveTo(3.4, 12.6);
        c.quadraticCurveTo(8, 3.4, 15, 3.4); c.quadraticCurveTo(20, 3.4, 24.4, 6.4);
        c.quadraticCurveTo(21.6, 8.6, 21.2, 12.6); c.quadraticCurveTo(18.6, 10.4, 15.6, 11.4);
        c.quadraticCurveTo(14.4, 14.4, 14.6, 17.4); c.quadraticCurveTo(11.6, 14.6, 8.6, 15.6);
        c.quadraticCurveTo(7.4, 18, 7, 20.6); c.quadraticCurveTo(5, 18.4, 3.4, 18.4); c.closePath();
      };
      volume(c, asa, k.asa, [3, 3.4, 21.4, 17.2], { lx: 0.1, ly: 0.1, textura: () => {
        c.strokeStyle = sombreia(k.asa, 0.45); c.lineWidth = 0.9; c.beginPath();
        for (const [x, y] of [[21.2, 12.6], [14.6, 17.4], [7, 20.6]]) { c.moveTo(15, 4); c.lineTo(x, y); }
        c.stroke();
        c.strokeStyle = sombreia(k.asa, 0.35); c.lineWidth = 1.6; c.beginPath(); c.moveTo(3.4, 12.6); c.quadraticCurveTo(8, 4.2, 15, 4); c.lineTo(24, 6.6); c.stroke();
      } });
      poli(c, [[14.4, 3.8], [13.6, 0.8], [16, 3.4]]); pinta(c, '#f4ecd8', 0.8);
      c.restore();
    }
    for (const x of [23.2, 26.8]) traco(c, linhaPts(c, [[x, 24.6], [x, 27.6]]), 1, k.corpo);
    for (const s of [-1, 1]) {
      const orelha = () => poli(c, [[25 + s * 5.2, 12.6], [25 + s * 6.6, 3.4], [25 + s * 1.6, 10]]);
      volume(c, orelha, k.corpo, [25 + Math.min(s * 1.6, s * 6.6), 3.4, 5, 9.2], { brilho: 0, lw: 1.5, textura: () => { c.fillStyle = sombreia(k.corpo, 0.4); poli(c, [[25 + s * 4.8, 11.4], [25 + s * 5.8, 5.8], [25 + s * 2.8, 10.2]]); c.fill(); } });
    }
    volume(c, () => ell(c, 25, 18, 7, 8), k.corpo, [18, 10, 14, 16], { textura: () => {
      c.fillStyle = clareia(k.corpo, 0.25); ell(c, 25, 21.6, 4.2, 4.6); c.fill();
      c.strokeStyle = clareia(k.corpo, 0.35); c.lineWidth = 0.6;
      for (const [x, y] of [[21, 13], [23.6, 11.6], [27, 12], [29.4, 13.8]]) { c.beginPath(); c.moveTo(x, y + 1.2); c.lineTo(x + 0.5, y); c.stroke(); }
    } });
    olhoAceso(c, 22.5, 16.4, 1.5, k.olho); olhoAceso(c, 27.5, 16.4, 1.5, k.olho);
    c.fillStyle = sombreia(k.corpo, 0.5); ell(c, 25, 19.2, 1.5, 1); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(22.6, 20.6); c.quadraticCurveTo(25, 22.2, 27.4, 20.6); c.stroke();
    for (const x of [23.6, 26.4]) { poli(c, [[x - 0.8, 21.2], [x, 23.8], [x + 0.8, 21.2]]); pinta(c, '#ffffff', 0.7); }
  }

  const DESENHOS = {
    arvore: [76, 104, arvoreFolhosa],
    pinheiro: [60, 104, desenhaPinheiro],
    pedra: [44, 32, (c) => pedregulho(c, {
      cor: '#949aa3', semente: 21,
      pts: [[4, 25], [5.5, 16], [11, 8.5], [20, 5], [30, 5.5], [37.5, 10], [41, 18], [40.5, 25.5], [33, 29.5], [20, 30.5], [9, 29.5]],
      topo: [[[6.5, 15.5], [11.5, 8.6], [20, 5.6], [30, 6], [36.8, 10.5], [30.5, 15.4], [19, 16.8], [10, 17.6]]],
      lado: [[[30.5, 15.4], [36.8, 10.5], [41, 18], [40.5, 25.5], [33, 29.5], [29.5, 28], [29, 21]]],
      rachas: [[[22.5, 17], [24.4, 21.4], [22.6, 25.8]], [[34.5, 17.5], [35.6, 21.5]]],
      musgo: [[14.5, 9.2, 5.4, 2.4], [31.5, 7, 2.6, 1.3]],
    })],
    rochedo: [66, 70, (c) => {
      pedregulho(c, {
        cor: '#a8977a', semente: 31,
        pts: [[5, 60], [5, 44], [8.4, 32], [15, 21], [25, 12.4], [36, 8], [47, 9.6], [56, 17.6], [61, 30], [62.4, 46], [61, 60], [52, 66.4], [34, 68.2], [18, 67.4], [9, 65]],
        topo: [[[8.8, 33], [15.2, 22], [25, 13.2], [36, 8.8], [46.6, 10.6], [55, 18.6], [58.4, 28], [47, 33.6], [33, 36], [19, 35.6]]],
        lado: [[[47, 33.6], [58.4, 28], [61, 30], [62.4, 46], [61, 60], [52, 66.4], [48, 64], [46.6, 48]]],
        rachas: [[[30.5, 38], [33.8, 45.6], [30.6, 53.5], [32.6, 60.5]], [[53, 39.5], [54.6, 47.5]], [[39, 14], [42.4, 19.4]]],
      });
      pedregulho(c, {
        cor: '#9a8a6e', semente: 32, lw: 1.8, pintas: 6,
        pts: [[3, 63.4], [4.6, 57], [9.6, 53], [16, 52.8], [20.4, 56.8], [21, 63.2], [16.4, 67.6], [8, 67.8]],
        topo: [[[5.6, 57.2], [9.8, 53.8], [16, 53.6], [19.6, 57.2], [15, 59.4], [8.6, 59.4]]],
      });
      for (const [x, y, r] of [[23.4, 67.4, 1.8], [58, 65.6, 1.9]]) {
        const p = () => ell(c, x, y, r, r * 0.68);
        p(); c.fillStyle = radial(c, x - r * 0.3, y - r * 0.35, r * 1.5, [[0, '#cdbd9e'], [1, '#7c6c52']]); c.fill(); contorno(c, p, 1.1);
      }
      for (const [x, h] of [[26.6, 5], [29.6, 6.4], [32.4, 4.6], [49, 5.4], [52, 4.2]]) tufo(c, x, 68, h, CHAO.c);
    }],
    arbusto: [40, 28, desenhaArbusto],
    arbustoSeco: [40, 28, desenhaArbustoSeco],
    canteiro: [44, 32, desenhaCanteiro],
    lanterna: [16, 56, desenhaLanterna],
    barricada: [64, 40, desenhaBarricada],
    // v0.20.5: os efeitos ficam nas funções efeito* (Lote 4)
    sombra: [40, 16, efeitoSombra],
    marca: [34, 18, efeitoMarca],
    anel: [48, 24, efeitoAnel],
    brilho: [64, 64, efeitoBrilho],
    faisca: [14, 14, efeitoFaisca],
    portal: [120, 60, efeitoPortal],
    bolha: [10, 10, efeitoBolha],
    bola: [20, 20, efeitoBola],
    flecha: [28, 8, efeitoFlecha],
    feixe: [26, 130, efeitoFeixe],
    area: [80, 40, efeitoArea],
    carrinho: [46, 40, (c) => {
      traco(c, linhaPts(c, [[37.6, 22.4], [45, 14.6]]), 1.8, '#9a6a3c', 'rgba(255,230,190,.45)');
      volume(c, () => { c.beginPath(); c.moveTo(16, 14.6); c.quadraticCurveTo(15.4, 7.6, 20.6, 6.6); c.quadraticCurveTo(25.6, 7.6, 25, 14.6); c.closePath(); }, '#d8b880', [15.4, 6.6, 10.2, 8], { lw: 1.4, textura: () => { c.strokeStyle = 'rgba(120,85,40,.4)'; c.lineWidth = 0.5; for (let x = 16; x < 26; x += 1.4) { c.beginPath(); c.moveTo(x, 7); c.lineTo(x, 15); c.stroke(); } } });
      c.strokeStyle = '#8a5a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(18.4, 8.4); c.lineTo(22.8, 8.4); c.stroke();
      volume(c, () => rr(c, 26, 6.6, 9.6, 8.4, 1.4), '#5a9e58', [26, 6.6, 9.6, 8.4], { lw: 1.4, textura: () => { c.strokeStyle = 'rgba(20,60,20,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(26, 9.4); c.lineTo(35.6, 9.4); c.moveTo(26, 12.2); c.lineTo(35.6, 12.2); c.stroke(); } });
      for (const [x, y] of [[8.6, 12.4], [13.2, 11.4], [10.8, 9]]) {
        volume(c, () => circ(c, x, y, 3), '#d63c3c', [x - 3, y - 3, 6, 6], { lw: 1.2, brilho: 0 });
        reflexo(c, x - 1, y - 1, 0.9, 0.5, -0.6, 0.8);
      }
      c.fillStyle = '#5aa83a'; ell(c, 11.6, 5.8, 1.4, 0.7); c.fill();
      const caixa = () => poli(c, [[3, 14], [40, 14], [37, 30], [6, 30]]);
      volume(c, caixa, '#b88250', [3, 14, 37, 16], { textura: () => {
        c.strokeStyle = 'rgba(70,40,15,.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(3, 19.4); c.lineTo(40, 19.4); c.moveTo(3, 24.8); c.lineTo(40, 24.8); c.stroke();
        c.strokeStyle = 'rgba(255,235,200,.3)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(3, 20.2); c.lineTo(40, 20.2); c.moveTo(3, 25.6); c.lineTo(40, 25.6); c.stroke();
        c.fillStyle = '#6a6a74'; for (const x of [4.6, 34]) { c.fillRect(x, 14, 4.4, 16); }
        c.fillStyle = '#c8c8d0'; for (const x of [6.8, 36.2]) for (const y of [16.4, 22, 27.6]) { circ(c, x, y, 0.55); c.fill(); }
      } });
      for (const x of [11, 31]) {
        const roda = () => circ(c, x, 32, 6);
        roda(); c.fillStyle = '#7a5530'; c.fill();
        c.strokeStyle = '#4a3020'; c.lineWidth = 1.2; c.beginPath();
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; c.moveTo(x + Math.cos(a) * 5, 32 + Math.sin(a) * 5); c.lineTo(x - Math.cos(a) * 5, 32 - Math.sin(a) * 5); }
        c.stroke();
        c.strokeStyle = '#9a9aa4'; c.lineWidth = 1.4; circ(c, x, 32, 5.2); c.stroke();
        contorno(c, roda, 2);
        volume(c, () => circ(c, x, 32, 1.8), '#5a5a64', [x - 1.8, 30.2, 3.6, 3.6], { brilho: 0, lw: 1.1 });
      }
    }],
    alvoTreino: [32, 56, (c) => {
      const estaca = () => { c.beginPath(); c.moveTo(14.1, 22); c.lineTo(17.9, 22); c.lineTo(17.7, 51.6); c.lineTo(16, 54.4); c.lineTo(14.3, 51.6); c.closePath(); };
      estaca(); c.fillStyle = gradX(c, 14, 18, [[0, '#b4834e'], [1, '#6a4526']]); c.fill();
      dentro(c, estaca, () => { c.strokeStyle = 'rgba(55,32,14,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(15.3, 33); c.lineTo(15.5, 47); c.moveTo(16.8, 38); c.lineTo(16.6, 52); c.stroke(); });
      contorno(c, estaca, 1.8);
      volume(c, () => rr(c, 3.5, 27.6, 25, 4.6, 2), '#a87a46', [3.5, 27.6, 25, 4.6], { brilho: 0.9, lw: 1.6 });
      c.fillStyle = '#5a5048'; circ(c, 6.4, 29.9, 0.6); c.fill(); circ(c, 25.6, 29.9, 0.6); c.fill();
      // lateral de palha e a face pintada
      const lado = () => circ(c, 16.9, 15.1, 12);
      lado(); c.fillStyle = '#b89a5c'; c.fill();
      dentro(c, lado, () => {
        c.strokeStyle = 'rgba(90,60,20,.45)'; c.lineWidth = 0.6;
        for (let a = 0; a < 1.8; a += 0.2) { c.beginPath(); c.moveTo(16.9 + Math.cos(a) * 10.6, 15.1 + Math.sin(a) * 10.6); c.lineTo(16.9 + Math.cos(a) * 12.4, 15.1 + Math.sin(a) * 12.4); c.stroke(); }
      });
      contorno(c, lado, 2);
      const face = () => circ(c, 16, 14, 12);
      face(); c.fillStyle = '#f4ecd8'; c.fill();
      dentro(c, face, () => {
        for (const [r, cor] of [[8.6, '#d63c3c'], [5.4, '#f4ecd8'], [2.3, '#d63c3c']]) { circ(c, 16, 14, r); c.fillStyle = cor; c.fill(); c.strokeStyle = 'rgba(42,29,21,.55)'; c.lineWidth = 0.8; c.stroke(); }
        c.fillStyle = radial(c, 11, 9, 17, [[0, 'rgba(255,255,240,.5)'], [0.45, 'rgba(255,255,240,0)'], [1, 'rgba(31,24,56,.38)']]); c.fillRect(3, 1, 26, 26);
      });
      contorno(c, face, 2);
      // flecha cravada
      c.fillStyle = 'rgba(42,29,21,.6)'; circ(c, 21, 11.6, 0.8); c.fill();
      traco(c, linhaPts(c, [[21, 11.6], [27.4, 5.2]]), 1, '#9a6a3c');
      poli(c, [[26, 6.6], [26.4, 2.8], [28.2, 4.6]]); pinta(c, '#f4ecd8', 0.9);
      poli(c, [[26.2, 6.8], [30, 6.4], [28, 4.6]]); pinta(c, '#d63c3c', 0.9);
    }],
    onda: [80, 40, efeitoOnda],

    // ----- monstros -----
    gosminha: [36, 32, (c) => gosma(c, '#a6e870', '#58a83e', '#3f8f3a')],
    gosmaAmbar: [36, 32, (c) => {
      gosma(c, '#ffd27a', '#d88a1e', null);
      c.fillStyle = 'rgba(120,60,10,.35)'; circ(c, 24, 25, 2); c.fill(); circ(c, 9, 23, 1.4); c.fill();
    }],
    cogumelo: [36, 42, (c) => {
      for (const x of [12.4, 23.6]) volume(c, () => ell(c, x, 38.3, 4.6, 2.5), '#e0c99c', [x - 4.6, 35.8, 9.2, 5], { brilho: 0.8, lw: 1.6, baixo: 0.3 });
      const pe = () => { c.beginPath(); c.moveTo(11.4, 20); c.bezierCurveTo(10.4, 26.5, 9.6, 34.4, 12.6, 36.9); c.quadraticCurveTo(18, 38.9, 23.4, 36.9); c.bezierCurveTo(26.4, 34.4, 25.6, 26.5, 24.6, 20); c.closePath(); };
      volume(c, pe, '#f6e9cc', [10, 20, 16, 18.6], { textura: () => {
        c.strokeStyle = 'rgba(180,150,105,.3)'; c.lineWidth = 0.7;
        for (const x of [13.4, 16.4, 20, 22.8]) { c.beginPath(); c.moveTo(x, 22); c.quadraticCurveTo(x + 0.6, 29, x - 0.2, 37); c.stroke(); }
      } });
      olhoFofo(c, 14.8, 27.4, 1.75, 2.45); olhoFofo(c, 21.2, 27.4, 1.75, 2.45);
      bochechas(c, [[12.4, 30.6], [23.6, 30.6]], 1.7, 0.95);
      const boca = () => { c.beginPath(); c.moveTo(16.6, 30.6); c.quadraticCurveTo(18, 33.4, 19.4, 30.6); c.quadraticCurveTo(18, 31.2, 16.6, 30.6); c.closePath(); };
      boca(); c.fillStyle = '#5a1f2a'; c.fill(); contorno(c, boca, 0.9);
      // chapéu com bolinhas, sombra na aba e brilho
      const chapeu = () => { c.beginPath(); c.moveTo(1.8, 19.8); c.bezierCurveTo(0.8, 9.4, 8, 2, 18, 2); c.bezierCurveTo(28, 2, 35.2, 9.4, 34.2, 19.8); c.quadraticCurveTo(18, 25.8, 1.8, 19.8); c.closePath(); };
      volume(c, chapeu, '#e4533a', [1.5, 2, 33, 22], { luz: 0.36, sombra: 0.3, baixo: 0, textura: () => {
        for (const [x, y, r] of [[10.6, 8.6, 3.3], [22.8, 7.2, 2.7], [28.8, 14.2, 2.2], [17.4, 14.8, 2.5], [6.2, 15, 1.7], [31.2, 8.6, 1.2], [12.6, 19.8, 1.3], [23.4, 20.2, 1.2]]) {
          const rx = r * (1 - Math.abs(x - 18) / 40), ry = r * 0.86;
          c.fillStyle = 'rgba(120,25,20,.35)'; ell(c, x + 0.45, y + 0.6, rx, ry); c.fill();
          c.fillStyle = grad(c, y - ry, y + ry, '#fffaf0', '#f0dcc0'); ell(c, x, y, rx, ry); c.fill();
        }
        c.fillStyle = radial(c, 12, 7, 30, [[0.4, 'rgba(31,24,56,0)'], [1, 'rgba(31,24,56,.38)']]); c.fillRect(0, 0, 36, 26);
        c.strokeStyle = 'rgba(90,15,15,.4)'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(1.8, 19.8); c.quadraticCurveTo(18, 25.8, 34.2, 19.8); c.stroke();
      } });
      reflexo(c, 9.6, 6.6, 3.4, 1.5, -0.6, 0.55);
    }],
    lebrinha: [40, 36, (c) => {
      volume(c, () => ell(c, 13.6, 32.4, 5.8, 2.4), '#c4956a', [7.8, 30, 11.6, 4.8], { brilho: 0.8, lw: 1.6 });
      volume(c, () => { c.beginPath(); nuvem(c, 7.6, 24.4, 4.3, 7, 0.3); }, '#fbf7ef', [3.3, 20, 8.6, 8.6], { sombra: 0.25, lw: 1.6 });
      const corpo = () => { c.beginPath(); c.moveTo(8.6, 27); c.bezierCurveTo(7.6, 19.6, 14, 15.4, 20.6, 16.4); c.bezierCurveTo(27.2, 17.4, 30.6, 23, 29.6, 28.4); c.bezierCurveTo(28.6, 33, 22, 33.9, 17, 33.6); c.bezierCurveTo(12, 33.3, 9, 31.2, 8.6, 27); c.closePath(); };
      volume(c, corpo, '#d6a878', [8, 16, 22, 18], { textura: () => {
        c.fillStyle = '#f4e4ca'; ell(c, 24, 30.4, 6, 3.8); c.fill();
        c.strokeStyle = 'rgba(110,70,40,.45)'; c.lineWidth = 0.9; c.beginPath(); c.arc(14.8, 27.6, 5, -2.2, 0.4); c.stroke();
        c.strokeStyle = 'rgba(255,245,225,.55)'; c.lineWidth = 0.7;
        for (const [x, y] of [[12, 19.6], [15.6, 18], [19.4, 17.4]]) { c.beginPath(); c.moveTo(x, y + 1.6); c.lineTo(x + 0.8, y); c.stroke(); }
      } });
      for (const x of [23.4, 26.8]) volume(c, () => rr(c, x, 29.4, 4.2, 4.4, 2), '#efd6b0', [x, 29.4, 4.2, 4.4], { brilho: 0, lw: 1.5 });
      c.save(); c.translate(25.6, 12.6); c.rotate(-0.3);
      volume(c, () => rr(c, -2.1, -11.4, 4.2, 12.4, 2.1), '#c4956a', [-2.1, -11.4, 4.2, 12.4], { brilho: 0, lw: 1.6 });
      c.restore();
      volume(c, () => ell(c, 30, 17.2, 7.7, 7.1), '#dcb080', [22.3, 10.1, 15.4, 14.2], { textura: () => { c.fillStyle = '#f6e8d2'; ell(c, 34, 20.2, 3.9, 3); c.fill(); } });
      c.save(); c.translate(29.2, 11.4); c.rotate(-0.04);
      volume(c, () => rr(c, -2.2, -11, 4.4, 12.2, 2.2), '#dcb080', [-2.2, -11, 4.4, 12.2], { lw: 1.6 });
      c.fillStyle = grad(c, -9.4, 0, '#f6b8b0', '#e89a96'); rr(c, -1.05, -9.4, 2.1, 8.2, 1.05); c.fill();
      c.restore();
      const chifre = () => { c.beginPath(); c.moveTo(32.8, 12); c.quadraticCurveTo(34.6, 6, 38.6, 1.6); c.quadraticCurveTo(38.4, 7.6, 37.4, 12.8); c.closePath(); };
      chifre(); c.fillStyle = gradX(c, 32.8, 38.6, [[0, '#fffaf0'], [0.6, '#efe2c6'], [1, '#c8b48c']]); c.fill();
      dentro(c, chifre, () => { c.strokeStyle = 'rgba(130,100,60,.75)'; c.lineWidth = 0.7; for (const y of [4.4, 7, 9.6]) { c.beginPath(); c.moveTo(32, y + 1.6); c.quadraticCurveTo(35.4, y + 0.2, 39, y - 1); c.stroke(); } });
      contorno(c, chifre, 1.4);
      olhoFofo(c, 33.4, 16, 1.75, 2.25);
      bochechas(c, [[31.8, 20.4]], 1.6, 0.9);
      c.fillStyle = '#e87a8a'; ell(c, 37.4, 18.8, 1.25, 0.95); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, 37.1, 18.5, 0.35); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 0.8; c.beginPath(); c.moveTo(37.3, 19.7); c.quadraticCurveTo(36.9, 20.9, 35.9, 20.7); c.moveTo(37.3, 19.7); c.quadraticCurveTo(37.8, 20.9, 38.7, 20.5); c.stroke();
    }],
    besouro: [44, 34, (c) => {
      const perna = (pts, cor) => traco(c, linhaPts(c, pts), 1.1, cor, 'rgba(255,255,255,.3)');
      for (const x of [15.4, 24, 31.4]) perna([[x + 2, 24], [x - 0.2, 27.8], [x - 1.4, 30.4]], '#3a3646');
      volume(c, () => ell(c, 21.6, 25, 15, 4.6), '#2e3a40', [6.6, 20.4, 30, 9.2], { brilho: 0, lw: 1.8 });
      const chifre = () => { c.beginPath(); c.moveTo(38.6, 19.6); c.quadraticCurveTo(41.2, 14, 42.4, 6.8); c.quadraticCurveTo(44, 13.4, 41.8, 21); c.closePath(); };
      volume(c, chifre, '#4a5662', [38.6, 6.8, 5.6, 14.2], { brilho: 0.8, lw: 1.6 });
      volume(c, () => ell(c, 38.4, 23, 5.2, 4.7), '#3a4650', [33.2, 18.3, 10.4, 9.4], { lw: 1.8 });
      volume(c, () => ell(c, 33.4, 18.8, 5, 6.2), '#2f7a6c', [28.4, 12.6, 10, 12.4], { lw: 1.8 });
      // carapaça metálica (verde que puxa para o azul) com furinhos e brilho
      const casco = () => { c.beginPath(); c.moveTo(4.6, 24); c.bezierCurveTo(3.6, 12.6, 12, 6.6, 21.4, 6.8); c.bezierCurveTo(30.6, 7, 36.2, 13.6, 35.4, 24); c.quadraticCurveTo(20, 28.4, 4.6, 24); c.closePath(); };
      casco();
      const gc = c.createLinearGradient(8, 6, 30, 28);
      gc.addColorStop(0, '#8ae8cc'); gc.addColorStop(0.35, '#3eae94'); gc.addColorStop(0.7, '#1f7066'); gc.addColorStop(1, '#2c3f7a');
      c.fillStyle = gc; c.fill();
      dentro(c, casco, () => {
        c.fillStyle = 'rgba(20,50,60,.35)';
        for (const [rx, ry] of [[12.4, 13.6], [8.2, 9.4], [4, 5]]) for (let a = Math.PI + 0.3; a < TAU - 0.3; a += 0.32) { circ(c, 20 + Math.cos(a) * rx, 24.4 + Math.sin(a) * ry, 0.42); c.fill(); }
        c.fillStyle = 'rgba(150,120,255,.12)'; ell(c, 30, 21, 6, 4); c.fill();
        c.strokeStyle = 'rgba(10,30,40,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(4.6, 24); c.quadraticCurveTo(20, 28.4, 35.4, 24); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(8, 18.6); c.quadraticCurveTo(11, 10.6, 19.4, 9.2); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.8)'; circ(c, 23.4, 9.4, 0.9); c.fill();
      });
      borda(c, casco, 1, 1.3, 'rgba(255,255,255,.3)', 1);
      contorno(c, casco, 2.2);
      for (const x of [11, 20, 28.6]) perna([[x + 2.4, 25.4], [x - 0.2, 28.8], [x - 1.2, 31.8]], '#4a4658');
      c.fillStyle = '#fff'; circ(c, 40.2, 22.2, 1.8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
      c.fillStyle = OUT; circ(c, 40.7, 22.4, 1.05); c.fill(); c.fillStyle = '#fff'; circ(c, 40.3, 21.9, 0.38); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(42.6, 25.4); c.quadraticCurveTo(41.4, 26.4, 40, 25.9); c.stroke();
    }],
    lobo: [60, 44, (c) => desenhaLobo(c, {
      corpo: '#8f929c', cauda: '#7d808b', pernas: ['#666973', '#80838e'], barriga: '#c9cbd2', costas: '#767984',
      orelhaLonge: '#7d808b', cabeca: '#9a9da7', focinho: '#d9dbe0', olho: '#f2c230' })],
    vespinha: [40, 36, (c) => vespa(c, { corpo: '#f6c834', listra: '#2a1f1a', asa: '#a8d8f0' })],
    toquinho: [44, 46, (c) => {
      for (const [pts, ponta] of [[[[11.4, 27.4], [6.4, 22.4], [4.4, 16.8]], [4.4, 15.6, -0.4]], [[[32.6, 27.4], [37.6, 22.4], [39.6, 16.6]], [39.8, 15.4, 0.5]]]) {
        traco(c, linhaPts(c, pts), 2.3, '#8a5d34', 'rgba(255,225,180,.35)');
        c.save(); c.translate(ponta[0], ponta[1]); c.rotate(ponta[2]);
        volume(c, () => ell(c, 0, -1.2, 1.5, 2.6), '#5aa83a', [-1.5, -3.8, 3, 5.2], { brilho: 0, lw: 1 });
        c.restore();
      }
      for (const x of [15, 29]) {
        volume(c, () => { c.beginPath(); c.moveTo(x - 5, 44); c.quadraticCurveTo(x - 4.6, 40.6, x, 40.4); c.quadraticCurveTo(x + 4.8, 40.6, x + 5.2, 44); c.quadraticCurveTo(x, 45.4, x - 5, 44); c.closePath(); }, '#6e4a2a', [x - 5, 40.4, 10.2, 5], { brilho: 0.8, lw: 1.6 });
      }
      toco(c, 9);
      olhoFofo(c, 17.4, 25.4, 2, 2.8); olhoFofo(c, 26.6, 25.4, 2, 2.8);
      c.strokeStyle = OUT; c.lineWidth = 1.8; c.beginPath(); c.moveTo(14, 20.6); c.lineTo(19.8, 22.2); c.moveTo(30, 20.6); c.lineTo(24.2, 22.2); c.stroke();
      const boca = () => { c.beginPath(); c.moveTo(18.4, 34.4); c.quadraticCurveTo(22, 30.4, 25.6, 34.4); c.quadraticCurveTo(22, 33, 18.4, 34.4); c.closePath(); };
      boca(); c.fillStyle = '#3a1f14'; c.fill(); contorno(c, boca, 1.1);
    }],
    toquinhoToco: [44, 46, (c) => {
      volume(c, () => { c.beginPath(); c.moveTo(12, 38); c.quadraticCurveTo(8, 41, 4.4, 43.4); c.quadraticCurveTo(9.6, 44.6, 14.6, 43); c.closePath(); }, '#6e4a2a', [4.4, 38, 10.2, 6.6], { brilho: 0, lw: 1.6 });
      volume(c, () => { c.beginPath(); c.moveTo(32, 38); c.quadraticCurveTo(36, 41, 39.6, 43.4); c.quadraticCurveTo(34.4, 44.6, 29.4, 43); c.closePath(); }, '#5e3d22', [29.4, 38, 10.2, 6.6], { brilho: 0, lw: 1.6 });
      toco(c, 13);
    }],
    fada: [36, 40, (c) => {
      for (const s of [-1, 1]) {
        c.save(); c.translate(18, 0); c.scale(s, 1);
        for (const [x, y, rx, ry, a] of [[-8.4, 12.2, 6.2, 9.4, -0.55], [-7.2, 23.4, 4.2, 5.4, 0.6]]) {
          c.save(); c.translate(x, y); c.rotate(a);
          asaVidro(c, () => ell(c, 0, 0, rx, ry), [-rx, -ry, rx * 2, ry * 2], '#ff9ad8', () => { c.moveTo(0, ry * 0.9); c.lineTo(0, -ry * 0.8); c.moveTo(0, ry * 0.3); c.lineTo(-rx * 0.6, -ry * 0.3); c.moveTo(0, ry * 0.1); c.lineTo(rx * 0.55, -ry * 0.45); }, 'rgba(190,90,160,.45)');
          c.restore();
        }
        c.restore();
      }
      for (const [x0, x1] of [[16, 15.2], [20, 20.8]]) traco(c, linhaPts(c, [[x0, 35], [x1, 38.6]]), 1.3, '#fde3cf');
      const vestido = () => { c.beginPath(); c.moveTo(14, 21.6); c.quadraticCurveTo(11, 28, 8.6, 35); c.quadraticCurveTo(10.6, 37, 12.6, 35.6); c.quadraticCurveTo(15.2, 37.6, 18, 35.8); c.quadraticCurveTo(20.8, 37.6, 23.4, 35.6); c.quadraticCurveTo(25.4, 37, 27.4, 35); c.quadraticCurveTo(25, 28, 22, 21.6); c.closePath(); };
      volume(c, vestido, '#ff8fcf', [8.6, 21.6, 18.8, 15.6], { textura: () => {
        c.strokeStyle = 'rgba(170,50,120,.4)'; c.lineWidth = 0.8;
        for (const [x0, x1] of [[15.6, 12.6], [18, 18], [20.4, 23.4]]) { c.beginPath(); c.moveTo(x0, 24.6); c.quadraticCurveTo((x0 + x1) / 2 + 0.6, 30, x1, 35.6); c.stroke(); }
      } });
      c.fillStyle = '#fff0a0'; rr(c, 13.6, 21.4, 8.8, 2.2, 1); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      traco(c, linhaPts(c, [[14, 23.4], [11.6, 28]]), 1.4, '#fde3cf');
      traco(c, linhaPts(c, [[25.2, 27.4], [30.6, 20.2]]), 0.9, '#c9a13a');
      traco(c, linhaPts(c, [[22, 23.4], [25.4, 26.8]]), 1.4, '#fde3cf');
      c.fillStyle = radial(c, 30.8, 19.6, 5, [[0, 'rgba(255,246,160,.85)'], [1, 'rgba(255,246,160,0)']]); circ(c, 30.8, 19.6, 5); c.fill();
      estrela4(c, 30.8, 19.6, 3.2, '#fff6a0', 0.8);
      volume(c, () => circ(c, 18, 15, 7.3), '#fde3cf', [10.7, 7.7, 14.6, 14.6], { sombra: 0.3 });
      olhoFofo(c, 15.3, 16.2, 1.35, 1.95); olhoFofo(c, 20.7, 16.2, 1.35, 1.95);
      bochechas(c, [[13.6, 18.6], [22.4, 18.6]], 1.4, 0.8);
      c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(17, 19.2); c.quadraticCurveTo(18, 20.2, 19, 19.2); c.stroke();
      volume(c, () => circ(c, 25.4, 8.6, 2.8), '#a35ce0', [22.6, 5.8, 5.6, 5.6], { lw: 1.4 });
      const cabelo = () => { c.beginPath(); c.moveTo(10.2, 16.4); c.bezierCurveTo(9.2, 7.6, 14, 6.4, 18, 6.6); c.bezierCurveTo(22.4, 6.4, 27.4, 7.8, 25.8, 16.4); c.quadraticCurveTo(24.8, 12.4, 22.6, 11.4); c.quadraticCurveTo(20.8, 13.6, 18.4, 12.6); c.quadraticCurveTo(16.2, 14, 14, 12.2); c.quadraticCurveTo(11.6, 12.8, 10.2, 16.4); c.closePath(); };
      volume(c, cabelo, '#a35ce0', [9.4, 6.4, 17, 10], { lw: 1.6, textura: () => { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath(); c.arc(17, 14.6, 6.2, -2.7, -1.9); c.stroke(); } });
      c.fillStyle = '#fffaf4'; for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; circ(c, 11.8 + Math.cos(a) * 1.3, 9.2 + Math.sin(a) * 1.3, 1); c.fill(); }
      c.fillStyle = '#ffd84a'; circ(c, 11.8, 9.2, 0.8); c.fill();
      for (const [x, y, r] of [[31.4, 31, 1.8], [4.4, 31, 1.3], [32.6, 5, 1.4], [3.6, 6.4, 1.1]]) estrela4(c, x, y, r * 1.4, '#fff6a0');
    }],
    aranha: [52, 36, (c) => {
      const patas = [[[20, 15.4], [9, 5], [3.4, 19.4]], [[20, 18.2], [6.4, 9.8], [2, 26.4]], [[20.6, 21], [7.6, 16], [4.4, 31.2]], [[21.6, 24], [11.4, 21.6], [9.6, 33.6]]];
      patas.forEach((p, k) => {
        for (const s of [0, 1]) traco(c, linhaPts(c, p.map(([x, y]) => [s ? 52 - x : x, y])), 2.1, k < 2 ? '#3f4c30' : '#53663a', 'rgba(220,255,180,.25)');
      });
      volume(c, () => ell(c, 26, 15.2, 12.8, 10.6), '#5b6e42', [13.2, 4.6, 25.6, 21.2], { textura: () => {
        c.fillStyle = 'rgba(35,45,25,.45)';
        for (const y of [15, 19.4]) { c.beginPath(); c.moveTo(18, y); c.quadraticCurveTo(26, y + 3.6, 34, y); c.quadraticCurveTo(26, y + 1.6, 18, y); c.fill(); }
        c.fillStyle = '#7fa24a'; c.beginPath(); nuvem(c, 21.4, 8.6, 4.4, 8, 0.2); nuvem(c, 29.4, 8, 3.6, 7, 0.6); nuvem(c, 34, 12.6, 2.6, 6, 0.1); c.fill();
        c.fillStyle = '#9cc45e'; c.beginPath(); nuvem(c, 20.2, 7.4, 2.2, 6, 0.4); nuvem(c, 28.6, 6.8, 1.6, 5, 0.3); c.fill();
      } });
      volume(c, () => ell(c, 26, 26.4, 8.4, 6.4), '#4a5a38', [17.6, 20, 16.8, 12.8]);
      for (const d of [-1, 1]) {
        const x = 26 + d * 2.4;
        volume(c, () => { c.beginPath(); c.moveTo(x - 1.3 * d, 30.4); c.quadraticCurveTo(x - 0.6 * d, 33.6, x + 0.6 * d, 34.8); c.quadraticCurveTo(x + 1.2 * d, 32.4, x + 1.3 * d, 30.4); c.closePath(); }, '#f4ecd8', [x - 1.3, 30.4, 2.6, 4.4], { brilho: 0, lw: 1 });
      }
      for (const [x, y, r] of [[23, 25.4, 1.9], [29, 25.4, 1.9], [20.6, 23, 1.1], [31.4, 23, 1.1]]) {
        c.fillStyle = OUT; circ(c, x, y, r + 0.45); c.fill();
        c.fillStyle = radial(c, x - r * 0.3, y - r * 0.3, r * 1.4, [[0, '#ff9a80'], [0.6, '#e8362a'], [1, '#8a1010']]); circ(c, x, y, r); c.fill();
        c.fillStyle = '#fff'; circ(c, x - r * 0.32, y - r * 0.34, r * 0.32); c.fill();
      }
    }],
    cervo: [64, 70, (c) => {
      const perna = (x, cor) => {
        volume(c, () => poli(c, [[x, 47], [x + 5.4, 47], [x + 4.7, 57], [x + 4.4, 65], [x + 0.8, 65], [x + 0.5, 57]]), cor, [x, 47, 5.4, 18], { lw: 1.8, brilho: 0.8 });
        volume(c, () => rr(c, x + 0.1, 63.8, 5, 3.2, 1.2), '#4a3428', [x, 63.8, 5, 3.2], { brilho: 0, lw: 1.5 });
      };
      const galhada = (beam, tines, escura) => {
        const cor = escura ? '#bfa883' : '#dccaa2';
        for (const t of tines) traco(c, linhaPts(c, t), 1.3, cor, 'rgba(255,250,230,.6)');
        traco(c, linhaPts(c, beam), 2, cor, 'rgba(255,250,230,.65)');
      };
      perna(22, '#8a5c36'); perna(46, '#8a5c36');
      c.save(); c.translate(10.6, 36.6); c.rotate(-0.5); volume(c, () => ell(c, 0, 0, 2.6, 3.8), '#f4ead6', [-2.6, -3.8, 5.2, 7.6], { lw: 1.6, brilho: 0 }); c.restore();
      galhada([[49, 20], [46.6, 12], [42.6, 5], [37.6, 1.8]], [[[46.9, 13], [40.8, 11.6]], [[44, 7.4], [44.4, 1.6]]], true);
      const pescoco = () => { c.beginPath(); c.moveTo(38.6, 42); c.quadraticCurveTo(39.6, 30.6, 45, 22.6); c.lineTo(52.2, 21.6); c.quadraticCurveTo(54.6, 31, 53.4, 42.4); c.closePath(); };
      volume(c, pescoco, '#b8845a', [38.6, 21.6, 16, 20.8], { textura: () => {
        c.fillStyle = '#ecdcbc'; poli(c, [[51.2, 25.4], [54.2, 27], [52.6, 29], [54.8, 31], [53, 33], [55, 35.2], [53.2, 37.2], [54.6, 39.6], [49.6, 42.4], [48.6, 30]]); c.fill();
        c.strokeStyle = 'rgba(80,45,20,.3)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(43.4, 28); c.quadraticCurveTo(44.4, 30, 44, 32.6); c.stroke();
      } });
      const corpo = () => { c.beginPath(); c.moveTo(10, 40); c.bezierCurveTo(10, 32, 20, 30.4, 30, 31); c.bezierCurveTo(40, 31.6, 50, 31, 51.6, 40); c.bezierCurveTo(52.4, 48, 46, 52.4, 36, 52.6); c.lineTo(22, 52.6); c.bezierCurveTo(13, 52.4, 10, 47, 10, 40); c.closePath(); };
      volume(c, corpo, '#b07c50', [10, 30.4, 42, 22.2], { textura: () => {
        c.fillStyle = '#efdfc2'; ell(c, 30, 52, 15.6, 4.6); c.fill();
        c.fillStyle = 'rgba(252,244,226,.9)';
        for (const [x, y, r] of [[19.6, 35.6, 1.5], [25.4, 34, 1.6], [31.2, 34.6, 1.5], [37, 34.2, 1.4], [22.6, 39.6, 1.3], [28.6, 39, 1.4], [34.4, 39.2, 1.3], [41.6, 36.6, 1.2]]) { ell(c, x, y, r * 1.15, r * 0.85); c.fill(); }
        c.strokeStyle = 'rgba(80,45,20,.35)'; c.lineWidth = 0.8;
        for (const [x, y] of [[14, 38], [16.4, 44], [44, 42], [46.6, 46.4]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.4, y + 1, x + 1.8, y + 2.8); c.stroke(); }
      } });
      perna(14, '#a06e44'); perna(38, '#a06e44');
      const orelha = () => { c.beginPath(); c.moveTo(47.4, 21.4); c.quadraticCurveTo(41.6, 18.2, 40.6, 15.6); c.quadraticCurveTo(45.6, 15.4, 49.6, 19.4); c.closePath(); };
      volume(c, orelha, '#a87348', [40.6, 15.4, 9, 6], { brilho: 0, lw: 1.6, textura: () => { c.fillStyle = '#e8c8a4'; c.beginPath(); c.moveTo(46.6, 20.2); c.quadraticCurveTo(43, 18.2, 42.4, 16.6); c.quadraticCurveTo(45.4, 17, 48, 19.2); c.closePath(); c.fill(); } });
      const cabeca = () => { c.beginPath(); c.moveTo(43.6, 24.4); c.bezierCurveTo(43.2, 18.6, 47.6, 17.2, 52, 17.8); c.bezierCurveTo(55.4, 18.2, 59, 21.6, 61.6, 24.6); c.quadraticCurveTo(62.8, 27.8, 59.4, 28.8); c.quadraticCurveTo(53.8, 30, 50.2, 29); c.quadraticCurveTo(45.4, 28.2, 43.6, 24.4); c.closePath(); };
      volume(c, cabeca, '#bb8a5e', [43.2, 17.2, 19.6, 12.8], { textura: () => { c.fillStyle = '#efe0c4'; ell(c, 59, 27, 3.7, 2.6); c.fill(); } });
      c.fillStyle = OUT; ell(c, 61.5, 25.2, 1.4, 1.1); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, 61.1, 24.8, 0.38); c.fill();
      olhoIris(c, 51.4, 22.4, 1.75, '#4a3020');
      c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(60.2, 28); c.quadraticCurveTo(58.2, 28.7, 56.6, 28); c.stroke();
      galhada([[52.6, 19.6], [54, 11.6], [57.6, 5], [62.4, 2.4]], [[[53.8, 13], [59.8, 12.2]], [[56, 8], [55.2, 1.6]]]);
      // folhinhas presas na galhada (o cervo é ancião: a floresta cresce nele)
      for (const [x, y, a] of [[55.6, 13.6, 0.5], [53, 11.4, -0.9], [58.8, 6.4, 0.2], [43.6, 9.6, -0.5]]) {
        c.save(); c.translate(x, y); c.rotate(a); volume(c, () => ell(c, 0, 0, 2.2, 1.1), '#6aa844', [-2.2, -1.1, 4.4, 2.2], { brilho: 0, lw: 0.9 }); c.restore();
      }
    }],
    tatu: [48, 34, (c) => {
      const rabo = () => { c.beginPath(); c.moveTo(7.6, 20.6); c.quadraticCurveTo(3, 23.4, 0.6, 26.6); c.quadraticCurveTo(4.6, 26.6, 8.4, 25.4); c.closePath(); };
      volume(c, rabo, '#8c8170', [0.6, 20.6, 7.8, 6], { brilho: 0, lw: 1.5, textura: () => { c.strokeStyle = 'rgba(42,29,21,.5)'; c.lineWidth = 0.6; for (const x of [3.4, 5.4]) { c.beginPath(); c.moveTo(x, 21); c.lineTo(x + 0.8, 27); c.stroke(); } } });
      for (const x of [12, 29.6]) {
        volume(c, () => rr(c, x, 26.4, 6.4, 5.6, 2.4), '#6e6458', [x, 26.4, 6.4, 5.6], { brilho: 0, lw: 1.5 });
        c.strokeStyle = '#e8e0d0'; c.lineWidth = 0.6; for (const k of [1.6, 3.2, 4.8]) { c.beginPath(); c.moveTo(x + k + 0.6, 31.4); c.lineTo(x + k + 1.2, 32.4); c.stroke(); }
      }
      const casco = () => { c.beginPath(); c.moveTo(4.6, 26); c.bezierCurveTo(3.8, 12, 12, 4.2, 23, 4.2); c.bezierCurveTo(34, 4.2, 41.4, 12, 40.4, 26); c.quadraticCurveTo(22.5, 29.6, 4.6, 26); c.closePath(); };
      volume(c, casco, '#a99d88', [4, 4.2, 37, 24], { textura: () => {
        for (const x of [12.6, 18.2, 23.8, 29.4]) {
          c.strokeStyle = 'rgba(40,30,25,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, 4); c.quadraticCurveTo(x + 0.8, 16, x, 28.4); c.stroke();
          c.strokeStyle = 'rgba(255,250,235,.35)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x + 1.1, 5); c.quadraticCurveTo(x + 1.9, 16, x + 1.1, 28); c.stroke();
        }
        c.strokeStyle = 'rgba(40,30,25,.4)'; c.lineWidth = 0.6;
        for (let x = 12.6; x < 29; x += 5.6) for (const y of [10.4, 16.4, 22.4]) { c.beginPath(); c.moveTo(x + 0.6, y); c.lineTo(x + 5, y + 0.3); c.stroke(); }
        const rnd = G.rng(77);
        for (let i = 0; i < 26; i++) { const x = 5 + rnd() * 35, y = 5 + rnd() * 21; c.fillStyle = rnd() < 0.5 ? 'rgba(60,50,40,.35)' : 'rgba(255,250,235,.4)'; circ(c, x, y, 0.35 + rnd() * 0.4); c.fill(); }
        c.fillStyle = '#6a9a4a'; c.beginPath(); nuvem(c, 20.6, 5.2, 2.6, 6, 0.3); nuvem(c, 24.6, 4.8, 1.8, 5, 0.5); c.fill();
      } });
      volume(c, () => { c.beginPath(); c.moveTo(39.8, 16.6); c.quadraticCurveTo(40.8, 10.6, 43.4, 10.8); c.quadraticCurveTo(44.2, 14, 42.6, 17.4); c.closePath(); }, '#9e907a', [39.8, 10.6, 4.4, 6.8], { brilho: 0, lw: 1.4 });
      const cabeca = () => { c.beginPath(); c.moveTo(38.4, 18.8); c.quadraticCurveTo(44, 16.2, 46.8, 21.2); c.quadraticCurveTo(48.2, 24.6, 45.6, 26); c.lineTo(39.4, 26.8); c.closePath(); };
      volume(c, cabeca, '#b3a58e', [38.4, 16.2, 9.8, 10.6], { textura: () => { c.fillStyle = 'rgba(110,98,82,.55)'; c.beginPath(); c.moveTo(38, 18.6); c.quadraticCurveTo(43, 15.6, 45.6, 19); c.quadraticCurveTo(42, 18.6, 39, 21.4); c.closePath(); c.fill(); } });
      olhoFofo(c, 42.6, 20.8, 1.15, 1.5);
      c.fillStyle = OUT; circ(c, 47.2, 23.2, 0.85); c.fill();
      bochechas(c, [[41.6, 23.6]], 1.2, 0.7);
    }],
    corvo: [44, 38, (c) => {
      const pena = 'rgba(130,140,210,.35)';
      const asaT = () => { c.beginPath(); c.moveTo(17, 19); c.quadraticCurveTo(7, 4.6, 1.4, 8.2); c.lineTo(2.6, 11.4); c.lineTo(0.8, 13.6); c.lineTo(3.6, 15.6); c.lineTo(2.4, 18.2); c.lineTo(6.4, 19.4); c.lineTo(6, 21.8); c.quadraticCurveTo(12, 23.6, 18, 24); c.closePath(); };
      volume(c, asaT, '#23233a', [0.8, 4.6, 17.2, 19.4], { brilho: 0.9, sombra: 0.3 });
      volume(c, () => poli(c, [[10.4, 25.4], [2.2, 29.2], [3.4, 31.4], [5.8, 30.8], [6.2, 33.2], [12.6, 28.6]]), '#262638', [2.2, 25.4, 10.4, 7.8], { brilho: 0, lw: 1.7 });
      for (const [x0, x1] of [[18, 17.6], [23, 23.4]]) traco(c, linhaPts(c, [[x0, 30.6], [x1, 34.4]]), 1.2, '#4a3e2a');
      volume(c, () => circ(c, 20.6, 35.2, 2.4), '#f2c230', [18.2, 32.8, 4.8, 4.8], { lw: 1.3, brilho: 0, luz: 0.5, textura: () => { c.strokeStyle = 'rgba(160,110,20,.8)'; c.lineWidth = 0.6; circ(c, 20.6, 35.2, 1.4); c.stroke(); } });
      reflexo(c, 19.6, 34.2, 0.8, 0.5, -0.6, 0.9);
      volume(c, () => ell(c, 20.4, 24.4, 11.6, 7.8), '#2e2e48', [8.8, 16.6, 23.2, 15.6], { textura: () => {
        c.strokeStyle = pena; c.lineWidth = 0.8;
        for (const [x, y] of [[14, 22], [18.4, 21], [22.8, 22.4], [16.4, 26.4], [21, 27.2], [25.6, 26]]) { c.beginPath(); c.arc(x, y, 2, 0.3, Math.PI - 0.3); c.stroke(); }
      } });
      const asaF = () => { c.beginPath(); c.moveTo(21.4, 20.6); c.quadraticCurveTo(33, 1.6, 43.4, 9.6); c.lineTo(40.4, 11); c.lineTo(42.6, 13.4); c.lineTo(38.8, 14.4); c.lineTo(40.4, 17.4); c.lineTo(35.6, 17.6); c.quadraticCurveTo(29, 22, 22, 26); c.closePath(); };
      volume(c, asaF, '#38385a', [21.4, 4, 22, 22], { textura: () => {
        c.strokeStyle = pena; c.lineWidth = 0.8; c.beginPath(); c.moveTo(25, 19.6); c.quadraticCurveTo(32, 11, 40.6, 10.6); c.moveTo(26.6, 22); c.quadraticCurveTo(32, 17, 38.4, 15.4); c.stroke();
      } });
      volume(c, () => circ(c, 31, 16.8, 6.8), '#2e2e48', [24.2, 10, 13.6, 13.6]);
      const bicoC = () => { c.beginPath(); c.moveTo(35.6, 14.2); c.quadraticCurveTo(40.6, 14.4, 43.4, 18.6); c.quadraticCurveTo(40, 18.6, 36.2, 18.8); c.closePath(); };
      const bicoB = () => { c.beginPath(); c.moveTo(36.2, 18.8); c.lineTo(41.8, 19); c.quadraticCurveTo(39, 21.6, 36, 21); c.closePath(); };
      volume(c, bicoB, '#d49a2a', [36, 18.8, 6, 2.8], { brilho: 0, lw: 1.3 });
      volume(c, bicoC, '#f0b83a', [35.6, 14.2, 7.8, 4.6], { lw: 1.4 });
      olhoIris(c, 32.2, 15.4, 1.85, '#ffd84a');
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.moveTo(29.2, 12.4); c.lineTo(34.8, 13.2); c.stroke();
    }],
    golem: [64, 70, (c) => golemCor(c, { a: '#b3aa98', b: '#a39a88', s: '#878070', olho: '#6fd2ff', nucleo: '#6fd2ff', musgo: true })],
    saqueador: [40, 60, (c) => pessoa(c, PESSOAS.saqueador)],
    loboLua: [60, 44, (c) => {
      desenhaLobo(c, {
        corpo: '#c4cee8', cauda: '#a8b4d8', pernas: ['#8a96bc', '#b4c0e0'], barriga: '#eef2ff', costas: '#9aa8d0',
        orelhaLonge: '#a8b4d8', cabeca: '#cdd6ee', focinho: '#ffffff', olho: '#6ad0ff' });
      c.fillStyle = '#fff6c0'; poli(c, [[26, 15], [28, 12], [30, 15], [28, 17]]); c.fill(); // marca de lua
    }],
    // ----- noturnos e eventos (v0.16) -----
    vagalume: [40, 36, (c) => {
      c.fillStyle = radial(c, 11.6, 23.6, 14, [[0, 'rgba(220,255,130,.55)'], [0.5, 'rgba(210,255,120,.22)'], [1, 'rgba(200,255,120,0)']]); circ(c, 11.6, 23.6, 14); c.fill();
      const asa = (x, y, rx, ry, a) => { c.save(); c.translate(x, y); c.rotate(a); asaVidro(c, () => ell(c, 0, 0, rx, ry), [-rx, -ry, rx * 2, ry * 2], '#d8f0a0', () => { c.moveTo(-rx * 0.8, 0.3); c.lineTo(rx * 0.85, -0.3); }); c.restore(); };
      asa(26, 9.6, 6, 3.8, 0.35);
      for (const [x0, x1] of [[21, 20], [23.6, 24.4]]) traco(c, linhaPts(c, [[x0, 24.6], [x1, 29]]), 0.9, '#3a3028');
      const lanterna = () => ell(c, 12.4, 23.4, 9.2, 7.6);
      lanterna(); c.fillStyle = radial(c, 11, 22, 11, [[0, '#fffde6'], [0.4, '#effe9a'], [1, '#a6d43e']]); c.fill();
      dentro(c, lanterna, () => {
        c.strokeStyle = 'rgba(110,150,30,.55)'; c.lineWidth = 0.8;
        for (const x of [7.6, 12.2, 16.8]) { c.beginPath(); c.moveTo(x, 15); c.quadraticCurveTo(x - 1.6, 23.4, x, 31.4); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, 9.4, 19.6, 3.4, 2); c.fill();
      });
      contorno(c, lanterna, 2);
      volume(c, () => ell(c, 22, 20.4, 6, 5.4), '#5a4a3a', [16, 15, 12, 10.8], { textura: () => { c.strokeStyle = 'rgba(255,240,210,.3)'; c.lineWidth = 0.6; for (const [x, y] of [[19.6, 16.6], [22, 15.8], [24.4, 16.6]]) { c.beginPath(); c.moveTo(x, y + 1.4); c.lineTo(x + 0.4, y); c.stroke(); } } });
      asa(18.6, 10.4, 7, 4.4, -0.3);
      for (const [x0, x1, y1] of [[29, 25.6, 4.6], [32, 37, 5.6]]) {
        traco(c, () => { c.beginPath(); c.moveTo(x0, 12.8); c.quadraticCurveTo((x0 + x1) / 2, 7.4, x1, y1); }, 0.8, '#3a3028');
        c.fillStyle = radial(c, x1, y1, 2.4, [[0, 'rgba(240,255,170,.9)'], [1, 'rgba(240,255,170,0)']]); circ(c, x1, y1, 2.4); c.fill();
      }
      volume(c, () => circ(c, 30, 18, 6), '#6a5a48', [24, 12, 12, 12]);
      olhoFofo(c, 28.4, 17.8, 1.45, 2); olhoFofo(c, 32.4, 17.6, 1.45, 2);
      bochechas(c, [[26.6, 20.6], [34.2, 20.4]], 1.2, 0.7);
      c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(29.4, 21.2); c.quadraticCurveTo(30.4, 22.2, 31.4, 21.2); c.stroke();
      c.fillStyle = 'rgba(245,255,180,.95)'; for (const [x, y, r] of [[3, 14, 0.9], [22, 31.6, 0.8], [2.6, 31, 0.7], [14.6, 11.6, 0.6]]) { circ(c, x, y, r); c.fill(); }
    }],
    corujaSombria: [44, 44, (c) => {
      for (const s of [0, 1]) {
        c.save(); if (s) { c.translate(44, 0); c.scale(-1, 1); }
        const asa = () => { c.beginPath(); c.moveTo(10.6, 18); c.quadraticCurveTo(1.6, 20, 1.4, 31); c.lineTo(3.6, 30); c.lineTo(4, 33.6); c.lineTo(6.4, 31.8); c.lineTo(7.8, 35); c.lineTo(9.6, 32); c.quadraticCurveTo(10.6, 26, 12.6, 22); c.closePath(); };
        volume(c, asa, '#45395e', [1.4, 18, 11.2, 17], { lw: 1.7, textura: () => { c.strokeStyle = 'rgba(160,140,210,.35)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(9.6, 21); c.lineTo(4.4, 30); c.moveTo(10.6, 23.4); c.lineTo(7.4, 32); c.stroke(); } });
        c.restore();
      }
      for (const [x0, x1] of [[18.6, 18], [25.4, 26]]) {
        traco(c, linhaPts(c, [[x0, 38.4], [x1, 41.6]]), 1.2, '#d8962e');
        c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x1 - 1.4, 42.6); c.lineTo(x1, 41.4); c.lineTo(x1 + 1.4, 42.6); c.stroke();
      }
      for (const s of [-1, 1]) volume(c, () => poli(c, [[22 + s * 9.4, 16.4], [22 + s * 9.6, 4.6], [22 + s * 3.4, 13.2]]), '#45395e', [22 + Math.min(s * 3.4, s * 9.6), 4.6, 6.2, 11.8], { brilho: 0.8, lw: 1.6 });
      volume(c, () => ell(c, 22, 26, 12, 14), '#5a4c7a', [10, 12, 24, 28], { textura: () => {
        c.strokeStyle = 'rgba(30,22,50,.35)'; c.lineWidth = 0.7;
        for (const [x, y] of [[13.6, 26], [15.6, 31], [28.4, 26], [30.4, 31], [14.4, 21], [29.6, 21]]) { c.beginPath(); c.arc(x, y, 1.8, 0.3, Math.PI - 0.3); c.stroke(); }
        c.fillStyle = '#8a7aaa'; ell(c, 22, 31.4, 7, 8); c.fill();
        c.strokeStyle = 'rgba(40,30,60,.5)'; c.lineWidth = 0.9;
        for (const [x, y] of [[19.4, 28], [24.6, 28], [22, 31.4], [19.4, 34.8], [24.6, 34.8]]) { c.beginPath(); c.moveTo(x - 1.4, y - 0.8); c.lineTo(x, y + 0.6); c.lineTo(x + 1.4, y - 0.8); c.stroke(); }
      } });
      for (const x of [16.6, 27.4]) { c.fillStyle = '#7a6a9a'; ell(c, x, 18.6, 5.8, 5.4); c.fill(); }
      for (const x of [16.6, 27.4]) {
        c.fillStyle = radial(c, x, 18.4, 6.6, [[0, 'rgba(255,216,74,.45)'], [1, 'rgba(255,216,74,0)']]); circ(c, x, 18.4, 6.6); c.fill();
        olhoIris(c, x, 18.4, 3.4, '#ffd84a', 0.55);
      }
      c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(11.6, 13.4); c.lineTo(19.6, 15); c.moveTo(32.4, 13.4); c.lineTo(24.4, 15); c.stroke();
      const bico = () => { c.beginPath(); c.moveTo(20.4, 21.6); c.quadraticCurveTo(22, 20.4, 23.6, 21.6); c.quadraticCurveTo(23, 24.6, 22, 25.6); c.quadraticCurveTo(21, 24.6, 20.4, 21.6); c.closePath(); };
      volume(c, bico, '#e8a83a', [20.4, 20.4, 3.2, 5.2], { brilho: 0, lw: 1.1 });
    }],
    espantalho: [44, 64, (c) => {
      traco(c, linhaPts(c, [[22, 62.6], [22, 44]]), 2.8, '#8a6038', 'rgba(255,225,180,.35)');
      const palha = (x, y, ang, n, comp) => {
        c.save(); c.translate(x, y); c.rotate(ang);
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 0.32, L = comp * (0.75 + ((i * 37) % 10) / 30);
          c.save(); c.rotate(a); poli(c, [[-0.75, 0], [0, L], [0.75, 0]]); c.fillStyle = i % 2 ? '#f0d070' : '#d8b048'; c.fill(); c.strokeStyle = '#8a6420'; c.lineWidth = 0.45; c.stroke(); c.restore();
        }
        c.restore();
      };
      palha(3.4, 31.4, Math.PI / 2, 4, 3.4); palha(40.6, 31.4, -Math.PI / 2, 4, 3.4);
      palha(14, 49, 0.25, 3, 4.6); palha(22, 50, 0, 4, 5); palha(30, 49, -0.25, 3, 4.6);
      const roupa = () => {
        c.beginPath(); c.moveTo(10.4, 27); c.lineTo(3.6, 28.4); c.quadraticCurveTo(2.6, 31.4, 3.8, 34.2); c.lineTo(10.6, 33.6);
        c.lineTo(9.4, 50); c.lineTo(12.6, 48.6); c.lineTo(15.4, 50.6); c.lineTo(18.6, 48.8); c.lineTo(22, 50.8); c.lineTo(25.4, 48.8); c.lineTo(28.6, 50.6); c.lineTo(31.4, 48.6); c.lineTo(34.6, 50);
        c.lineTo(33.4, 33.6); c.lineTo(40.2, 34.2); c.quadraticCurveTo(41.4, 31.4, 40.4, 28.4); c.lineTo(33.6, 27); c.quadraticCurveTo(22, 24.4, 10.4, 27); c.closePath();
      };
      volume(c, roupa, '#7a5a9a', [2.6, 24.4, 38.8, 26.4], { textura: () => {
        const remendo = (x, y, w, h, cor) => {
          c.fillStyle = cor; c.fillRect(x, y, w, h);
          c.strokeStyle = 'rgba(255,240,210,.8)'; c.lineWidth = 0.5; c.setLineDash([0.9, 0.7]); c.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2); c.setLineDash([]);
          c.strokeStyle = 'rgba(42,29,21,.6)'; c.lineWidth = 0.7; c.strokeRect(x, y, w, h);
        };
        remendo(12.6, 31.6, 6, 5.6, '#d0744e'); remendo(24.8, 41, 6, 5, '#5a8a5a');
        c.strokeStyle = 'rgba(40,25,60,.4)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(19.6, 38); c.lineTo(17.6, 48); c.moveTo(27.4, 30); c.lineTo(29, 38); c.stroke();
        c.fillStyle = '#c9a060'; c.fillRect(8, 39.4, 28, 2.2);
      } });
      c.fillStyle = '#c9a060'; poli(c, [[22, 40.6], [20, 45.4], [21.6, 45.6], [22.6, 41.6]]); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
      palha(22, 24.6, Math.PI, 5, 2.6);
      const cabeca = () => { c.beginPath(); c.moveTo(14, 22.6); c.bezierCurveTo(12, 14, 15, 9.6, 22, 9.4); c.bezierCurveTo(29, 9.6, 32, 14, 30, 22.6); c.quadraticCurveTo(26, 25.6, 22, 25.2); c.quadraticCurveTo(18, 25.6, 14, 22.6); c.closePath(); };
      volume(c, cabeca, '#e2d0a0', [12.6, 9.4, 18.8, 16], { textura: () => {
        c.strokeStyle = 'rgba(140,110,60,.17)'; c.lineWidth = 0.5; c.beginPath();
        for (let x = 12; x < 32; x += 1.6) { c.moveTo(x, 9); c.lineTo(x, 26); }
        for (let y = 9; y < 26; y += 1.6) { c.moveTo(12, y); c.lineTo(32, y); }
        c.stroke();
      } });
      c.fillStyle = '#9a7a4a'; rr(c, 15.4, 22.8, 13.2, 2.2, 1); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
      for (const x of [16.4, 23.6]) {
        const olho = () => poli(c, [[x, 15], [x + 4, 15], [x + 2, 19.2]]);
        olho(); c.fillStyle = '#2a1408'; c.fill(); contorno(c, olho, 0.9);
        olhoAceso(c, x + 2, 16.6, 1, '#ff9a3a');
      }
      c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(16.4, 21.2); c.quadraticCurveTo(22, 22.8, 27.6, 21.2); c.stroke();
      c.lineWidth = 0.8; c.beginPath(); for (let k = 0; k < 6; k++) { const x = 17.4 + k * 2; c.moveTo(x, 20.4); c.lineTo(x, 22.6); } c.stroke();
      volume(c, () => ell(c, 22, 10.4, 15, 3.6), '#c8a050', [7, 6.8, 30, 7.2], { lw: 1.6, textura: () => { c.strokeStyle = 'rgba(120,85,30,.35)'; c.lineWidth = 0.5; for (let a = 0; a < TAU; a += 0.35) { c.beginPath(); c.moveTo(22 + Math.cos(a) * 9, 10.4 + Math.sin(a) * 2.1); c.lineTo(22 + Math.cos(a) * 15, 10.4 + Math.sin(a) * 3.6); c.stroke(); } } });
      const copa = () => { c.beginPath(); c.moveTo(14.4, 10.2); c.lineTo(16.6, 2); c.quadraticCurveTo(22, -0.4, 27.4, 0.8); c.quadraticCurveTo(26.6, 3.4, 28, 4.6); c.lineTo(29.8, 10.2); c.quadraticCurveTo(22, 12, 14.4, 10.2); c.closePath(); };
      volume(c, copa, '#c8a050', [14.4, 0, 15.4, 12], { lw: 1.6 });
      c.fillStyle = '#7a3a2a'; c.beginPath(); c.moveTo(15.4, 6.6); c.quadraticCurveTo(22, 8, 28.8, 6.6); c.lineTo(29.2, 8.4); c.quadraticCurveTo(22, 9.8, 15, 8.4); c.closePath(); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
    }],
    gosminhaDourada: [36, 32, (c) => {
      gosma(c, '#fff0a0', '#e0a820', null);
      c.fillStyle = '#ffffff'; for (const [x, y, r] of [[6, 8, 1.6], [30, 6, 1.3], [32, 22, 1.1]]) { poli(c, [[x, y - r * 2], [x + r * 0.6, y - r * 0.6], [x + r * 2, y], [x + r * 0.6, y + r * 0.6], [x, y + r * 2], [x - r * 0.6, y + r * 0.6], [x - r * 2, y], [x - r * 0.6, y - r * 0.6]]); c.fill(); }
    }],
    // v0.19.3: luz quente das lanternas (antes tinha o mesmo nome do brilho branco e apagava ele)
    brilhoQuente: [64, 64, efeitoBrilhoQuente],

    // ----- caverna (v0.5) -----
    morcego: [50, 34, (c) => morcego(c, { asa: '#5a4a6a', corpo: '#6e5c80', olho: '#ff5a4a' })],
    // v0.20.6: Mineiro Perdido: fantasma de picareta, olhos acesos, pernas que somem na névoa e o lampião no capacete
    mineiro: [40, 60, (c) => {
      c.fillStyle = radial(c, 20, 32, 22, [[0, 'rgba(150,225,255,.32)'], [1, 'rgba(150,225,255,0)']]); c.fillRect(0, 8, 40, 52);
      pessoa(c, { roupa: '#6a7a8a', sombraRoupa: '#566472', calca: '#3a4450', chapeu: 'elmo', arma: 'picareta', pele: '#c8d8e0', barba: '#8a9aa8', velho: true, olhosAcesos: '#c8fbff' });
      c.save(); c.globalCompositeOperation = 'destination-out';
      c.fillStyle = grad(c, 45, 57, 'rgba(0,0,0,0)', 'rgba(0,0,0,.92)'); c.fillRect(0, 45, 40, 15);
      c.restore();
      tingir(c, 40, 60, '#9fe0ff', 0.35);
      c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,.84)'; c.fillRect(0, 0, 40, 60); c.restore();
      for (const [x, y, rx, ry] of [[13, 51.6, 7.4, 2.6], [27, 52.8, 8, 2.8], [20, 55.6, 11, 2.6]]) {
        c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = radial(c, 0, 0, rx, [[0, 'rgba(200,240,255,.5)'], [1, 'rgba(200,240,255,0)']]); circ(c, 0, 0, rx); c.fill(); c.restore();
      }
      c.fillStyle = radial(c, 20, 6.6, 9, [[0, 'rgba(255,240,170,.9)'], [1, 'rgba(255,240,170,0)']]); circ(c, 20, 6.6, 9); c.fill();
      volume(c, () => circ(c, 20, 6.8, 2.2), '#ffe48a', [17.8, 4.6, 4.4, 4.4], { lw: 1, brilho: 0, baixo: 0, luz: 0.7 });
    }],
    cristalino: [52, 40, (c) => {
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        traco(c, linhaPts(c, [[26 + s * 9, 29 + k * 2], [26 + s * (17 + k * 2), 31 + k * 2], [26 + s * (19.6 + k * 1.6), 38]]), 1.6, k ? '#4a7898' : '#3e6884', 'rgba(220,245,255,.4)');
      }
      for (const s of [-1, 1]) {
        traco(c, linhaPts(c, [[26 + s * 11, 25], [26 + s * 15.6, 21.4]]), 2.2, '#5a90b4', 'rgba(220,245,255,.4)');
        c.save(); c.translate(26 + s * 18, 18); c.scale(s, 1);
        volume(c, () => { c.beginPath(); c.moveTo(1.6, -3.6); c.quadraticCurveTo(7.4, -9.6, 9, -5.4); c.quadraticCurveTo(7.4, -3.2, 5.6, -1.6); c.closePath(); }, '#8ac8e8', [1.6, -9.6, 7.4, 8], { lw: 1.4, brilho: 0.8 });
        volume(c, () => ell(c, 0, 0, 6.2, 5), '#7ab8d8', [-6.2, -5, 12.4, 10], { lw: 1.8, textura: () => { c.fillStyle = 'rgba(30,60,90,.35)'; c.beginPath(); c.moveTo(1.4, -3.4); c.quadraticCurveTo(4, -1, 6.4, -1.4); c.lineTo(6.6, 0.4); c.quadraticCurveTo(3, 0.4, 1, -2); c.closePath(); c.fill(); } });
        c.restore();
      }
      volume(c, () => ell(c, 26, 27.2, 15, 9), '#5a8aa8', [11, 18.2, 30, 18], { textura: () => {
        c.fillStyle = 'rgba(30,60,90,.35)'; ell(c, 26, 35, 14, 3.4); c.fill();
        c.fillStyle = 'rgba(255,255,255,.18)'; ell(c, 22, 22.4, 9, 3); c.fill();
      } });
      for (const [x, y, w, h, a] of [[16.6, 24, 5, 11, -0.35], [22.6, 22.4, 6.2, 15, -0.1], [29.6, 22.6, 5.6, 13, 0.15], [35.4, 24, 4.6, 10, 0.42], [26.4, 24.6, 3.6, 6, 0.05]]) cristal(c, x, y, w, h, a, '#a6dcff');
      olhoFofo(c, 21.8, 29.6, 1.55, 2); olhoFofo(c, 30.2, 29.6, 1.55, 2);
      c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(24.6, 32.6); c.quadraticCurveTo(26, 33.6, 27.4, 32.6); c.stroke();
    }],
    paredeCaverna: [66, 72, (c) => pedregulho(c, {
      cor: '#6e627c', semente: 41, r: 2,
      pts: [[3, 66], [4, 46], [8, 32], [13.5, 23], [19.5, 12.5], [27.5, 4.5], [36, 3], [43.5, 9.5], [49.5, 19], [56.5, 27.5], [61.5, 41], [63, 66], [50, 70.6], [33, 71.5], [16, 70.6]],
      topo: [[[8.5, 32], [13.8, 23.5], [19.8, 13], [27.5, 5.2], [33.4, 5.8], [30.2, 18], [24.6, 29.6], [14.6, 34.4]]],
      lado: [[[36, 3.6], [43.5, 9.5], [49.5, 19], [56.5, 27.5], [61.5, 41], [63, 66], [52.2, 70], [48.4, 52], [42.4, 30], [38.2, 16]]],
      rachas: [[[26, 40], [30, 51], [26.4, 63]], [[44.6, 38], [47.6, 49.4]]],
      extra: () => {
        // camadas da rocha e veios de âmbar
        for (const [d, k] of [[0, 'rgba(30,22,40,.4)'], [1.3, 'rgba(200,185,220,.22)']]) {
          c.strokeStyle = k; c.lineWidth = 1;
          for (const pts of [[[6, 45], [16, 43.4], [27, 45.2], [38, 43.8]], [[5, 57], [18, 55.2], [31, 57.4], [44, 55.6], [56, 57.6]]]) { linhaPts(c, pts.map(([x, y]) => [x, y + d]))(); c.stroke(); }
        }
        for (const [x, y, r] of [[40, 24, 1.6], [18, 48, 1.2], [53, 50, 1.3], [33, 61, 1]]) {
          c.fillStyle = radial(c, x, y, r * 3.6, [[0, 'rgba(255,190,80,.5)'], [1, 'rgba(255,190,80,0)']]); circ(c, x, y, r * 3.6); c.fill();
          poli(c, [[x, y - r * 1.4], [x + r, y], [x, y + r * 1.4], [x - r, y]]); c.fillStyle = '#ffc24a'; c.fill();
          c.fillStyle = '#fff2c0'; circ(c, x - r * 0.25, y - r * 0.4, r * 0.35); c.fill();
        }
      },
    })],
    estalagmite: [30, 44, desenhaEstalagmite],
    cristal: [30, 40, desenhaCristais],

    // ----- chefes -----
    reiGosma: [80, 78, (c) => {
      c.save(); c.translate(3, 10); c.scale(2.05, 2.05); gosma(c, '#a6e870', '#3f8f3a', null); c.restore();
      coroa(c, 40, 22, 1.5, '#d63c3c');
    }],
    rainhaVespa: [84, 78, (c) => {
      c.save(); c.translate(2, 8); c.scale(2, 2);
      vespa(c, { corpo: '#f2a63a', listra: '#3a1830', asa: '#e0b8ff', antenas: [[26.6, 19, 4.5, 21, 10.5], [31.2, 38.5, 5, 36.5, 10.5]] });
      c.restore();
      coroa(c, 59.2, 33.6, 1.15, '#9a5ad8');
    }],
    colosso: [100, 108, (c) => {
      c.save(); c.translate(2, 2); c.scale(1.5, 1.5);
      golemCor(c, { a: '#f2c47a', b: '#dca55a', s: '#b47e36', olho: '#fff0a0', nucleo: '#ffd27a', veio: '#fff0b0', cristais: '#ffc860' });
      c.restore();
    }],
    serpe: [116, 96, (c) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([10 + t * 78, 86 - t * 46 + Math.sin(t * Math.PI * 2) * 12, 5 + t * 9]); }
      for (const [x, y, r] of pts) { circ(c, x, y, r + 1.4); c.fillStyle = OUT; c.fill(); }
      pts.forEach(([x, y, r], i) => {
        cristal(c, x - r * 0.15, y - r * 0.55, r * 0.5, r * 0.85 + 4, -0.25, i % 2 ? '#d8f4ff' : '#bfe8ff', 1.1);
        circ(c, x, y, r); c.fillStyle = radial(c, x - r * 0.35, y - r * 0.45, r * 1.6, [[0, '#eefaff'], [0.45, i % 2 ? '#7aa6e0' : '#8a9ae8'], [1, '#3a4aa0']]); c.fill();
        c.save(); circ(c, x, y, r); c.clip();
        c.fillStyle = 'rgba(230,248,255,.55)'; ell(c, x, y + r * 0.85, r * 0.9, r * 0.4); c.fill();
        c.strokeStyle = 'rgba(20,40,90,.45)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + r * 0.3, y, r * 1.05, 2, 4.3); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, x - r * 0.35, y - r * 0.45, r * 0.28, r * 0.16); c.fill();
        c.restore();
      });
      // cabeça de dragão de cristal
      for (const [x, y, w, h, a] of [[88.6, 25, 5.4, 17, -0.75], [95.4, 22.6, 5.8, 19, -0.35]]) cristal(c, x, y, w, h, a, '#bfe8ff', 1.4);
      const cabeca = () => { c.beginPath(); c.moveTo(82, 40); c.quadraticCurveTo(83, 24, 94, 21.6); c.quadraticCurveTo(104, 20, 112.6, 28.4); c.quadraticCurveTo(114.6, 32, 111.6, 34.4); c.lineTo(100, 36.6); c.lineTo(110.4, 38.6); c.quadraticCurveTo(105, 44.4, 94, 45.4); c.quadraticCurveTo(85, 46, 82, 40); c.closePath(); };
      poli(c, [[99.6, 36.4], [110.8, 38.6], [111.4, 34.4]]); c.fillStyle = '#5a1030'; c.fill();
      volume(c, cabeca, '#8fa8ea', [82, 20, 32.6, 26], { lw: 2.4, luz: 0.45, textura: () => {
        c.fillStyle = 'rgba(230,248,255,.5)'; ell(c, 96, 44, 12, 3.2); c.fill();
        c.fillStyle = 'rgba(40,60,140,.3)'; poli(c, [[90, 26], [99, 24], [104, 27.6], [96, 30.4]]); c.fill();
      } });
      for (const x of [102, 105, 108]) { poli(c, [[x - 1, 36.8], [x, 39.2], [x + 1, 37]]); pinta(c, '#ffffff', 0.6); }
      olhoAceso(c, 98.6, 28.4, 2.3, '#ff4ad2');
      c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(94.4, 25.6); c.lineTo(101.6, 26.2); c.stroke();
      c.fillStyle = OUT; ell(c, 110.4, 29.8, 1.1, 0.7); c.fill();
    }],
    altar: [44, 52, desenhaAltar],
    bolsaBento: [22, 24, itemBolsa],
    florCarnivora: [44, 52, (c) => {
      for (const [x, y, a] of [[13.6, 45, -0.55], [30.4, 44, 0.6]]) {
        c.save(); c.translate(x, y); c.rotate(a);
        volume(c, () => { c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -6, 8, 0); c.quadraticCurveTo(0, 5, -8, 0); c.closePath(); }, '#5aa83a', [-8, -4, 16, 7], { lw: 1.4, textura: () => { c.strokeStyle = 'rgba(30,70,20,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-6.6, 0); c.lineTo(6.6, 0); for (const k of [-3, 0, 3]) { c.moveTo(k, 0); c.lineTo(k + 1.6, -2); } c.stroke(); } });
        c.restore();
      }
      traco(c, () => { c.beginPath(); c.moveTo(22, 50); c.quadraticCurveTo(18, 36, 22, 26); }, 2.6, '#4a8a3a', 'rgba(220,255,180,.45)');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        c.save(); c.translate(22, 18); c.rotate(a);
        volume(c, () => ell(c, 0, -9.2, 4.6, 6.6), '#e05276', [-4.6, -15.8, 9.2, 13.2], { lw: 1.3, ly: 0.1, textura: () => { c.fillStyle = '#ffd0dc'; circ(c, -1, -12, 0.8); c.fill(); circ(c, 1.4, -9.6, 0.6); c.fill(); } });
        c.restore();
      }
      const boca = () => circ(c, 22, 18, 8);
      boca(); c.fillStyle = radial(c, 22, 19, 8, [[0, '#2a0414'], [0.6, '#6a1030'], [1, '#a8284e']]); c.fill();
      contorno(c, boca, 1.6);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.2, x = 22 + Math.cos(a) * 7.4, y = 18 + Math.sin(a) * 7.4;
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); poli(c, [[-1.1, 0], [0, 2.6], [1.1, 0]]); pinta(c, '#ffffff', 0.6); c.restore();
      }
      c.fillStyle = 'rgba(190,255,160,.85)'; ell(c, 24.6, 26.4, 0.9, 1.3); c.fill();
    }],
    pedraBrilhante: [20, 20, itemPedraBrilhante],
    lascaCoracao: [20, 26, itemLasca],
    cartaTonico: [24, 18, (c) => itemEnvelope(c, '#f4ecd8', '#b53a32', false)],
    biscoitoGosma: [22, 20, itemBiscoito],
    cenouraDourada: [22, 22, (c) => { c.translate(1, 0); itemCenoura(c, true); }],
    regadorMagico: [24, 20, itemRegador],
    poteNectar: [20, 22, (c) => itemPote(c, '#ffb43a', false)],
    ossoSuculento: [24, 16, itemOsso],
    florCintilante: [22, 24, itemFlor],
    geleia: [20, 22, (c) => itemPote(c, '#9a4ad8', true)],
    aguaFresca: [20, 24, itemAgua],
    carneAssada: [24, 20, itemCarne],
    torraoAcucar: [20, 18, itemAcucar],
    cartaColecionador: [24, 18, (c) => itemEnvelope(c, '#ece0d0', '#5a3a8a', true)],
    bilheteColecionador: [22, 20, (c) => itemBilhete(c, false)],
    pedacoMapa: [22, 20, itemMapa],
    diarioMineiro: [36, 34, desenhaDiario],
    coracaoEluria: [80, 110, desenhaCoracao],
    mural: [56, 70, desenhaMural],
    tabuaAntiga: [44, 48, desenhaTabua],
    mirante: [48, 64, desenhaMirante],
    pocaoBranca: [20, 24, (c) => frasco(c, '#f4f4f0')],
    elixirAmbar: [20, 24, itemElixir],
    armadilha: [32, 20, efeitoArmadilha],
    laco: [32, 20, efeitoLaco],
    nota: [14, 18, efeitoNota],
    aveFalcao: [32, 26, (c) => ave(c, '#8a6a3a', '#f0e2c4', '#e8b23a')],
    aveCoruja: [32, 26, (c) => {
      ave(c, '#9a7a5a', '#e8dcc0', '#e8b23a', '#ffd84a');
      volume(c, () => poli(c, [[21, 6], [21.6, 0.8], [24.4, 5.2]]), '#9a7a5a', [21, 0.8, 3.4, 5.2], { brilho: 0, lw: 1 });
      c.fillStyle = '#c8aa86'; ell(c, 23.6, 10.2, 2.8, 2.6); c.fill(); ell(c, 27.6, 10, 2.4, 2.4); c.fill();
      olhoIris(c, 23.4, 10, 1.7, '#ffd84a', 0.5); olhoIris(c, 27.6, 9.8, 1.5, '#ffd84a', 0.5);
    }],
    aveCorvo: [32, 26, (c) => ave(c, '#333344', '#4a4a5a', '#e8b23a', '#ffd84a')],
    asaMorcego: [24, 20, itemAsaMorcego],
    candeia: [22, 24, itemCandeia],
    fragCristal: [22, 24, itemFragCristal],

    // ----- itens -----
    pocao: [20, 24, (c) => frasco(c, '#d63c3c')],
    pocaoLaranja: [20, 24, (c) => frasco(c, '#ee8a2a')],
    pocaoAzul: [20, 24, (c) => frasco(c, '#3b7fd8')],
    penaRetorno: [22, 24, itemPenaRetorno],
    gosma: [20, 16, itemGosma],
    esporo: [18, 18, itemEsporo],
    pelo: [22, 16, itemPelo],
    chifre: [20, 20, itemChifre],
    cenoura: [20, 22, (c) => itemCenoura(c, false)],
    casca: [22, 18, itemCasca],
    ferrao: [20, 20, itemFerrao],
    mel: [20, 22, itemMel],
    galho: [22, 18, itemGalho],
    poFada: [20, 22, itemPoFada],
    teia: [22, 22, itemTeia],
    musgo: [20, 16, itemMusgo],
    galhada: [24, 22, itemGalhada],
    placa: [22, 18, itemPlaca],
    ambar: [18, 20, itemAmbar],
    luzVagalume: [20, 20, itemLuzVagalume],
    penaCoruja: [22, 22, itemPenaCoruja],
    peloPrateado: [22, 16, itemPeloPrateado],
    palhaEncantada: [22, 20, itemPalha],
    poEstrela: [22, 22, itemPoEstrela],
    pena: [22, 22, itemPenaNegra],
    nucleo: [20, 20, itemNucleo],
    moeda: [18, 18, itemMoeda],
  };
  // ---------- v0.17: renascimento, classes transcendentes e Ruínas Celestes ----------
  Object.assign(PESSOAS, {
    heroiLorde: { roupa: '#7a1420', sombraRoupa: '#5e0f19', ombreiras: '#e8c04a', manga: '#e8c04a', calca: '#2a1d15', chapeu: 'elmo', arma: 'montante', capa: '#e8c04a', detalhe: '#ffd84a', cinto: '#2a1d15', emblema: '#ffd84a' },
    heroiBaluarte: { roupa: '#f4ecd0', sombraRoupa: '#d8cca8', ombreiras: '#e8c04a', manga: '#e8c04a', calca: '#3c4652', chapeu: 'elmo', arma: 'maca', emblema: '#ffd84a', capa: '#e8c04a', detalhe: '#3a5a90', cinto: '#3a5a90' },
    heroiArquimago: { roupa: '#2a3a8a', sombraRoupa: '#1f2c6e', manga: '#2a3a8a', saia: true, barra: '#ffd84a', chapeu: 'aureola', asas: true, arma: 'cajado', cinto: '#ffd84a', detalhe: '#ffd84a', emblema: '#a0d8ff' },
    heroiErudito: { roupa: '#4a2a7a', sombraRoupa: '#3a2062', manga: '#4a2a7a', saia: true, barra: '#ffd84a', chapeu: 'mago', corChapeu: '#2c1a4a', arma: 'livro', cinto: '#ffd84a', emblema: '#ffd84a', capa: '#2c1a4a', detalhe: '#ffd84a' },
    heroiFalcoeiro: { roupa: '#3a5a2a', sombraRoupa: '#2e4a22', calca: '#2a1d15', chapeu: 'pena', corChapeu: '#e8c04a', corPena: '#ffffff', arma: 'arco', capa: '#7a4d28', cinto: '#e8c04a', detalhe: '#e8c04a' },
    heroiMenestrel: { roupa: '#f4e8c8', sombraRoupa: '#dccfae', manga: '#a0306a', calca: '#3a2e44', chapeu: 'pena', corChapeu: '#a0306a', corPena: '#ffd84a', arma: 'arco', detalhe: '#ffd84a', capa: '#a0306a', cinto: '#a0306a' },
    heroiSumo: { roupa: '#fbf6ea', sombraRoupa: '#e0d8c4', manga: '#fbf6ea', saia: true, barra: '#ffd84a', detalhe: '#ffd84a', emblema: '#ffd84a', arma: 'maca', capa: '#c9a13a', cinto: '#ffd84a', chapeu: 'mago', corChapeu: '#ffd84a' },
    heroiAsceta: { roupa: '#c83a2a', sombraRoupa: '#a42e22', contas: '#e8c04a', manga: false, calca: '#f0c040', chapeu: 'bandana', corChapeu: '#ffd84a', arma: 'manoplas', cinto: '#3a1a10', lenco: true, detalhe: '#ffd84a' },
    heroiFantasma: { roupa: '#1a1830', sombraRoupa: '#12101f', manga: '#1a1830', calca: '#12101f', chapeu: 'capuz', corChapeu: '#3a3060', arma: 'katar', lenco: true, detalhe: '#9a8aff', capa: '#3a3060', cinto: '#9a8aff' },
    heroiVigarista: { roupa: '#2a6a5a', sombraRoupa: '#20564a', manga: '#f4e8c8', calca: '#2a1d15', chapeu: 'pena', corChapeu: '#1e1c26', corPena: '#ffd84a', arma: 'arco', lenco: true, detalhe: '#ffd84a', cinto: '#ffd84a', capa: '#7a2f3a' },
    heroiMestreForjador: { roupa: '#4a2e1a', sombraRoupa: '#3a2414', avental: '#8a5a30', manga: '#e8dcc0', calca: '#2a1d15', chapeu: 'bandana', corChapeu: '#c83a2a', arma: 'martelo', detalhe: '#ffd84a', cinto: '#2a1d15', emblema: '#ff7a2a', capa: '#8a3a1a' },
    heroiGraoAlquimista: { roupa: '#3a2a5a', sombraRoupa: '#2c2048', frascos: ['#a0e040', '#c08ae0', '#ffd84a'], manga: '#3a2a5a', calca: '#2a3a4a', chapeu: 'gorro', corChapeu: '#c08ae0', arma: 'espada', detalhe: '#c08ae0', cinto: '#ffd84a', capa: '#f4f0e6', emblema: '#a0e040' },
    npcRavi: { roupa: '#6a7a4a', sombraRoupa: '#566438', manga: '#e8dcc0', calca: '#5a4030', chapeu: 'pena', corChapeu: '#8a6a3a', corPena: '#8fd3ff', cabelo: '#3a2418', barba: '#3a2418', cinto: '#7a4d28', lenco: true, detalhe: '#c2453b', capa: '#8a6a3a' },
    npcSelene: { roupa: '#e8f0ff', sombraRoupa: '#c8d4ec', manga: '#e8f0ff', saia: true, cabelo: '#f4f4f4', cabeloLongo: true, chapeu: 'tiara', detalhe: '#ffd84a', emblema: '#6fd2ff', capa: '#7a9ad0', cinto: '#ffd84a', arma: 'cajado' },
    cavaleiroCaido: { roupa: '#3a3a4a', sombraRoupa: '#2a2a36', manga: '#5a5a6a', calca: '#2a2a36', chapeu: 'elmo', arma: 'montante', capa: '#4a1a24', detalhe: '#8a2a3a', cinto: '#1e1c26', pele: '#9aa0b8', ombreiras: '#4a4a5a', metal: true, bravo: true, olhosAcesos: '#ff5a4a', capaRasgada: true, botas: '#2a2a36' },
  });
  // Golem de pedra com outras cores (Sentinela, Golem Rúnico, Titã)
  function golemCor(c, k) {
    const pintas = (seed, x0, y0, w, h, n) => {
      const rnd = G.rng(seed);
      for (let i = 0; i < n; i++) { c.fillStyle = rnd() < 0.55 ? 'rgba(40,30,30,.3)' : 'rgba(255,250,235,.35)'; circ(c, x0 + rnd() * w, y0 + rnd() * h, 0.35 + rnd() * 0.45); c.fill(); }
    };
    const racha = (pts) => { c.strokeStyle = 'rgba(31,24,40,.55)'; c.lineWidth = 0.9; linhaPts(c, pts)(); c.stroke(); };
    const veio = (pts) => {
      linhaPts(c, pts)(); c.strokeStyle = sombreia(k.veio, 0.25); c.lineWidth = 1.7; c.stroke();
      c.strokeStyle = clareia(k.veio, 0.45); c.lineWidth = 0.7; c.stroke();
    };
    rocha(c, [[16.6, 50], [27.4, 49.4], [28.4, 62], [27.6, 68], [15.4, 68.2], [15.2, 61]], k.s, { textura: () => { pintas(11, 15, 50, 13, 18, 8); racha([[18, 58], [21, 60], [20.4, 64]]); } });
    rocha(c, [[36, 49.6], [47, 50], [48.6, 61.4], [48, 68.2], [36.2, 68], [35.4, 61]], sombreia(k.s, 0.12), { textura: () => { pintas(12, 35, 50, 14, 18, 8); racha([[44, 55], [41.6, 58.6]]); } });
    const punho = (x0, x1) => { c.strokeStyle = 'rgba(31,24,40,.45)'; c.lineWidth = 0.8; for (const y of [46.6, 49.4]) { c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + 1.4, x1, y); c.stroke(); } };
    rocha(c, [[3, 28], [9, 24.4], [16.4, 26], [17, 40], [15.6, 52], [8.6, 54.4], [2, 50.4], [1.4, 38]], k.b, { textura: () => {
      pintas(13, 1, 24, 16, 30, 12); racha([[4, 38], [8, 40.4], [12.6, 39.6]]); punho(3.6, 15);
      if (k.veio) veio([[6, 27], [9, 33], [7.6, 38]]);
      if (k.runas) runa(c, 8, 33, k.runas);
    } });
    rocha(c, [[47.6, 26], [55, 24.4], [61, 28], [62.6, 38], [62, 50.4], [55.4, 54.4], [48.4, 52], [47, 40]], k.s, { textura: () => {
      pintas(14, 47, 24, 16, 30, 12); racha([[59, 36], [55, 39], [52.4, 38]]); punho(49, 61);
      if (k.runas) runa(c, 54.6, 33, k.runas);
    } });
    rocha(c, [[14.4, 22.4], [21, 19.4], [43, 19.4], [49.6, 22.4], [52.4, 37], [50.4, 51.6], [39, 54], [25, 54], [13.6, 51.6], [11.6, 37]], k.a, { textura: () => {
      pintas(15, 11, 19, 42, 35, 26);
      racha([[16, 27], [20, 30], [19, 35]]); racha([[45, 25], [42.4, 30], [46.4, 35], [44.6, 40]]); racha([[22, 49], [26, 47], [30, 50]]);
      if (k.veio) { veio([[17, 25], [22, 31], [20.6, 40], [23.6, 46]]); veio([[45.6, 24], [41.6, 30], [46, 37], [43.6, 44]]); }
      if (k.runas) for (const [x, y] of [[18, 30], [43.4, 31], [22.6, 46], [40.4, 46.6]]) runa(c, x, y, k.runas);
      c.fillStyle = 'rgba(31,24,40,.4)'; circ(c, 32, 36, 7.4); c.fill();
    } });
    // núcleo aceso
    c.fillStyle = radial(c, 32, 36, 12, [[0, rgba(k.nucleo, 0.6)], [1, rgba(k.nucleo, 0)]]); circ(c, 32, 36, 12); c.fill();
    c.strokeStyle = rgba(k.nucleo, 0.8); c.lineWidth = 0.8; c.beginPath();
    for (const [a, d] of [[0.5, 10], [2.2, 9], [3.6, 11], [5.2, 9.5]]) { c.moveTo(32 + Math.cos(a) * 5.6, 36 + Math.sin(a) * 5.6); c.lineTo(32 + Math.cos(a + 0.2) * d, 36 + Math.sin(a + 0.2) * d); }
    c.stroke();
    const nuc = () => circ(c, 32, 36, 5);
    nuc(); c.fillStyle = radial(c, 30.4, 34.2, 6.6, [[0, '#ffffff'], [0.3, clareia(k.nucleo, 0.45)], [1, k.nucleo]]); c.fill();
    contorno(c, nuc, 1.8);
    reflexo(c, 30.4, 34.4, 1.4, 0.9, -0.6, 0.9);
    // cabeça
    rocha(c, [[20.4, 8], [25, 3.8], [39, 3.8], [43.6, 8], [44, 18], [40.4, 21.6], [23.6, 21.6], [20, 18]], k.b, { textura: () => {
      pintas(16, 20, 4, 24, 18, 10);
      c.fillStyle = 'rgba(31,24,40,.5)'; rr(c, 22.4, 10, 19.2, 5.8, 2.2); c.fill();
      racha([[36, 4], [37.4, 7], [36.4, 9]]);
      c.strokeStyle = 'rgba(31,24,40,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(27.4, 18.4); c.lineTo(29.6, 17.6); c.lineTo(32, 18.6); c.lineTo(34.4, 17.6); c.lineTo(36.6, 18.4); c.stroke();
    } });
    for (const x of [24.4, 34.2]) {
      c.fillStyle = radial(c, x + 2.7, 13, 6.4, [[0, rgba(k.olho, 0.6)], [1, rgba(k.olho, 0)]]); c.fillRect(x - 4, 7, 13.4, 12);
      const o = () => rr(c, x, 11.4, 5.4, 3.2, 1.4);
      o(); c.fillStyle = clareia(k.olho, 0.2); c.fill();
      c.fillStyle = '#ffffff'; rr(c, x + 0.9, 12, 2.4, 1.1, 0.5); c.fill();
      contorno(c, o, 1.2);
    }
    if (k.elmo) {
      const elmo = () => poli(c, [[19.4, 10.4], [24.4, 3.2], [32, 0.4], [39.6, 3.2], [44.6, 10.4], [42.6, 10.8], [38.6, 5.6], [32, 3.2], [25.4, 5.6], [21.4, 10.8]]);
      volume(c, elmo, k.elmo, [19.4, 0.4, 25.2, 10.4], { lw: 1.5, brilho: 0.9 });
      volume(c, () => circ(c, 32, 3.4, 1.6), '#6fd2ff', [30.4, 1.8, 3.2, 3.2], { lw: 1, brilho: 0 });
    }
    if (k.musgo) {
      for (const [x, y, r] of [[8.6, 25.4, 3.2], [26.4, 4.4, 2.6], [53.6, 25.2, 2.8], [45, 21, 2]]) {
        c.beginPath(); nuvem(c, x, y, r, 7, 0.3); c.fillStyle = '#5f9a3e'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#8cc45a'; circ(c, x - r * 0.3, y - r * 0.35, r * 0.42); c.fill();
      }
    }
    if (k.cristais) {
      for (const [x, y, w, h, a] of [[5.8, 28, 4, 10, -0.5], [10, 25.8, 3.4, 7, -0.15], [53.2, 25.4, 3.6, 8, 0.2], [57.4, 27.6, 4, 10.6, 0.55], [28.6, 5.4, 3.4, 7.4, -0.3], [33, 4.8, 4.2, 10, 0.1], [37.2, 5.4, 3, 6, 0.45]]) cristal(c, x, y, w, h, a, k.cristais);
    }
  }
  Object.assign(DESENHOS, {
    sentinela: [64, 72, (c) => {
      c.translate(0, 2);
      traco(c, linhaPts(c, [[59.6, 66], [59.6, 8]]), 2.2, '#c9a13a', 'rgba(255,250,220,.6)');
      volume(c, () => poli(c, [[59.6, -1.4], [63.2, 6.4], [59.6, 9.6], [56, 6.4]]), '#e8eef4', [56, -1.4, 7.2, 11], { lw: 1.4 });
      c.fillStyle = 'rgba(120,140,160,.5)'; poli(c, [[59.6, -0.4], [59.6, 9], [62.4, 6.4]]); c.fill();
      golemCor(c, { a: '#f4f0e6', b: '#e2dccd', s: '#bcb4a4', olho: '#ffd84a', nucleo: '#ffd84a', veio: '#e8c04a', elmo: '#e8c04a' });
    }],
    golemRunico: [64, 70, (c) => golemCor(c, { a: '#8c8caa', b: '#78789a', s: '#5e5e78', olho: '#d8a0ff', nucleo: '#c88cff', runas: '#d8a0ff' })],
    tita: [110, 118, (c) => {
      c.save(); c.translate(7, 8); c.scale(1.5, 1.5);
      golemCor(c, { a: '#fbf6ea', b: '#ece4cf', s: '#cbbfa2', olho: '#6fd2ff', nucleo: '#7ad8ff', veio: '#ffd84a', runas: '#7ad8ff' });
      c.restore();
      coroa(c, 55, 14.6, 1.2, '#6fd2ff');
    }],
    harpia: [56, 50, (c) => {
      for (const s of [-1, 1]) {
        c.save(); c.translate(28, 0); c.scale(s, 1);
        const asa = () => { c.beginPath(); c.moveTo(7, 22); c.quadraticCurveTo(14, 8, 26.4, 4.4); c.lineTo(25, 9); c.lineTo(27.6, 10.4); c.lineTo(24.4, 13.4); c.lineTo(26.4, 15.6); c.lineTo(22.4, 17.4); c.lineTo(23.6, 20.6); c.lineTo(19, 21); c.lineTo(19.2, 24.6); c.lineTo(14.6, 23.8); c.lineTo(13.6, 28.4); c.quadraticCurveTo(10, 25.6, 7, 26.4); c.closePath(); };
        volume(c, asa, '#5ea6e2', [7, 4.4, 20.6, 24], { lx: 0.2, ly: 0.1, textura: () => {
          c.fillStyle = '#a8d4f4'; c.beginPath(); c.moveTo(8, 22); c.quadraticCurveTo(14, 10.6, 25, 6.4); c.lineTo(22.6, 10.6); c.quadraticCurveTo(14, 14.6, 9.6, 24); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(30,60,110,.45)'; c.lineWidth = 0.7; c.beginPath();
          for (const [x, y] of [[25, 9], [24.4, 13.4], [22.4, 17.4], [19, 21], [14.6, 23.8]]) { c.moveTo(12, 22); c.lineTo(x, y); }
          c.stroke();
        } });
        c.restore();
      }
      for (const [x0, x1] of [[24.6, 23], [31.4, 33]]) {
        traco(c, linhaPts(c, [[x0, 41.4], [x1, 46.6]]), 1.4, '#e8a83a');
        c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(x1 - 1.6, 48.2); c.lineTo(x1, 46.4); c.lineTo(x1 + 1.6, 48.2); c.moveTo(x1, 46.4); c.lineTo(x1, 48.6); c.stroke();
      }
      volume(c, () => ell(c, 28, 32, 8.6, 10.6), '#d8ecff', [19.4, 21.4, 17.2, 21.2], { textura: () => {
        c.strokeStyle = 'rgba(70,120,180,.45)'; c.lineWidth = 0.7;
        for (const [x, y] of [[25, 29], [28, 28], [31, 29], [26.4, 33], [29.6, 33], [28, 37]]) { c.beginPath(); c.arc(x, y, 1.7, 0.3, Math.PI - 0.3); c.stroke(); }
        c.fillStyle = 'rgba(90,150,220,.45)'; ell(c, 28, 41, 8, 3.6); c.fill();
      } });
      for (const [x, y, a] of [[24.6, 7.6, -0.55], [28, 6.8, 0], [31.4, 7.6, 0.55]]) {
        c.save(); c.translate(x, y); c.rotate(a); volume(c, () => ell(c, 0, -3, 1.4, 3.6), '#5ea6e2', [-1.4, -6.6, 2.8, 7.2], { brilho: 0, lw: 1.1 }); c.restore();
      }
      volume(c, () => circ(c, 28, 16.4, 6.8), '#f2cba6', [21.2, 9.6, 13.6, 13.6], { sombra: 0.3 });
      const cabelo = () => { c.beginPath(); c.moveTo(20, 16); c.quadraticCurveTo(20, 6, 28, 7); c.quadraticCurveTo(37, 6, 36, 18); c.quadraticCurveTo(38, 26, 34, 28); c.lineTo(34.4, 16.6); c.quadraticCurveTo(31, 11.6, 28.6, 12.6); c.quadraticCurveTo(25, 11.4, 21.8, 16.6); c.lineTo(22, 28); c.quadraticCurveTo(18, 24, 20, 16); c.closePath(); };
      volume(c, cabelo, '#3a5a9a', [18.4, 6, 19.6, 22], { lw: 1.5, textura: () => { c.strokeStyle = 'rgba(200,225,255,.5)'; c.lineWidth = 0.9; c.beginPath(); c.arc(27, 15.6, 7, -2.8, -1.9); c.stroke(); } });
      olhoIris(c, 25.6, 17.4, 1.35, '#4ab0f0'); olhoIris(c, 30.4, 17.4, 1.35, '#4ab0f0');
      c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); c.moveTo(23.6, 14.6); c.lineTo(27, 15.4); c.moveTo(32.4, 14.6); c.lineTo(29, 15.4); c.stroke();
      c.lineWidth = 0.9; c.beginPath(); c.moveTo(26.8, 20.8); c.quadraticCurveTo(28, 21.4, 29.2, 20.8); c.stroke();
      volume(c, () => circ(c, 28, 9.4, 1.5), '#ffd84a', [26.5, 7.9, 3, 3], { brilho: 0, lw: 1 });
    }],
    espectro: [48, 60, (c) => {
      const manto = () => {
        c.beginPath(); c.moveTo(10, 57.4); c.quadraticCurveTo(6.6, 32, 11.6, 19); c.quadraticCurveTo(16, 4.6, 24, 4.4); c.quadraticCurveTo(32, 4.6, 36.4, 19); c.quadraticCurveTo(41.4, 32, 38, 57.4);
        c.quadraticCurveTo(35.4, 51.6, 33.4, 56.6); c.quadraticCurveTo(30.6, 50.4, 28.6, 57.6); c.quadraticCurveTo(25.6, 51, 23.6, 56.4); c.quadraticCurveTo(20.6, 50.6, 18.6, 57.2); c.quadraticCurveTo(15.6, 51.4, 14, 55.8); c.quadraticCurveTo(12.4, 52.6, 10, 57.4); c.closePath();
      };
      const pano = (y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(246,244,255,.96)'); g.addColorStop(0.55, 'rgba(190,182,242,.82)'); g.addColorStop(1, 'rgba(140,130,220,.3)'); return g; };
      manto(); c.fillStyle = pano(4, 58); c.fill();
      dentro(c, manto, () => {
        c.strokeStyle = 'rgba(110,100,190,.35)'; c.lineWidth = 1;
        for (const [x0, x1] of [[16, 14.6], [21.4, 20.6], [27, 28], [32.4, 34]]) { c.beginPath(); c.moveTo(x0, 30); c.quadraticCurveTo((x0 + x1) / 2 + 1.4, 42, x1, 56); c.stroke(); }
        c.fillStyle = radial(c, 24, 20, 14, [[0, 'rgba(170,240,255,.35)'], [1, 'rgba(170,240,255,0)']]); c.fillRect(8, 6, 32, 30);
      });
      borda(c, manto, 1.2, 1.4, 'rgba(255,255,255,.55)', 1.3);
      contorno(c, manto, 2);
      const capuz = () => ell(c, 24, 20.6, 8, 7.4);
      capuz(); c.fillStyle = radial(c, 24, 22, 9, [[0, '#0c0818'], [1, '#2e2448']]); c.fill(); contorno(c, capuz, 1.4);
      olhoAceso(c, 21, 20.6, 1.8, '#9af0ff'); olhoAceso(c, 27, 20.6, 1.8, '#9af0ff');
      for (const s of [-1, 1]) {
        c.save(); c.translate(24, 0); c.scale(s, 1);
        const manga = () => { c.beginPath(); c.moveTo(-12.6, 25); c.quadraticCurveTo(-4.4, 28.4, -3, 39.4); c.quadraticCurveTo(-6.6, 36.6, -8.6, 38.6); c.quadraticCurveTo(-10.6, 34, -13.6, 33.6); c.closePath(); };
        manga(); c.fillStyle = pano(25, 40); c.fill(); borda(c, manga, 1, 1.2, 'rgba(255,255,255,.5)', 1); contorno(c, manga, 1.6);
        c.strokeStyle = '#d8d4f4'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-5, 38.6); c.lineTo(-4.4, 42); c.moveTo(-6.4, 38.4); c.lineTo(-6.6, 41.8); c.moveTo(-3.6, 38.8); c.lineTo(-2.4, 41.4); c.stroke();
        c.restore();
      }
      for (let k = 0; k < 6; k++) {
        const x = 13 + k * 3.4, y = 41 + k * 1.5, a = Math.atan2(1.5, 3.4);
        c.save(); c.translate(x, y); c.rotate(k % 2 ? a : a + Math.PI / 2);
        ell(c, 0, 0, 1.9, 1.15); c.strokeStyle = OUT; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = k % 2 ? '#a8a8c0' : '#8a8aa8'; c.lineWidth = 0.8; c.stroke();
        c.restore();
      }
    }],
    quimera: [68, 54, (c) => {
      c.translate(0, 4);
      for (const s of [0, 1]) {
        const asa = () => { c.beginPath(); c.moveTo(28 + s * 6, 20); c.quadraticCurveTo(20 + s * 10, -2, 6 + s * 14, 2); c.quadraticCurveTo(14 + s * 10, 10, 10 + s * 12, 14); c.quadraticCurveTo(20 + s * 8, 14, 28 + s * 6, 24); c.closePath(); };
        volume(c, asa, s ? '#c87a3a' : '#9e5226', [6 + s * 14, -2, 22, 26], { lw: 1.7, textura: () => {
          c.strokeStyle = 'rgba(70,30,10,.45)'; c.lineWidth = 0.7; c.beginPath();
          for (const [x, y] of [[8 + s * 14, 3.4], [10 + s * 13, 8], [11 + s * 12, 13]]) { c.moveTo(27 + s * 6, 21); c.lineTo(x, y); }
          c.stroke();
          c.fillStyle = 'rgba(255,220,170,.25)'; c.beginPath(); c.moveTo(27 + s * 6, 19); c.quadraticCurveTo(20 + s * 10, 0, 8 + s * 14, 2.4); c.quadraticCurveTo(20 + s * 9, 4, 26 + s * 6, 17); c.closePath(); c.fill();
        } });
      }
      const rabo = () => { c.beginPath(); c.moveTo(12.6, 30); c.quadraticCurveTo(0, 26, 4, 12); };
      traco(c, rabo, 2.8, '#5a8a3a', 'rgba(220,255,180,.45)');
      c.save(); rabo(); c.strokeStyle = 'rgba(30,60,20,.5)'; c.lineWidth = 1.2; c.setLineDash([0.8, 1.6]); c.stroke(); c.setLineDash([]); c.restore();
      c.strokeStyle = '#e8364a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(4, 7.6); c.lineTo(3.6, 5.4); c.lineTo(2.6, 4.6); c.moveTo(3.6, 5.4); c.lineTo(4.4, 4.4); c.stroke();
      volume(c, () => ell(c, 4, 11, 3.8, 3.4), '#6a9a4a', [0.2, 7.6, 7.6, 6.8], { lw: 1.4, brilho: 0.8 });
      c.fillStyle = '#ffd84a'; ell(c, 3, 10.2, 1, 0.9); c.fill(); c.fillStyle = OUT; ell(c, 3.1, 10.2, 0.3, 0.8); c.fill();
      const perna = (x, y, cor) => {
        volume(c, () => rr(c, x, y, 6.2, 12.4, 2.6), cor, [x, y, 6.2, 12.4], { lw: 1.8, brilho: 0.8 });
        c.strokeStyle = OUT; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + 2.1, y + 12.4); c.lineTo(x + 2.1, y + 10.8); c.moveTo(x + 4.1, y + 12.4); c.lineTo(x + 4.1, y + 10.8); c.stroke();
      };
      perna(24, 33, '#c8863a'); perna(48, 32, '#c8863a');
      volume(c, () => ell(c, 32, 26, 20, 11), '#e8a850', [12, 15, 40, 22], { textura: () => {
        c.fillStyle = '#f6d49a'; ell(c, 32, 35, 15, 4.4); c.fill();
        c.strokeStyle = 'rgba(120,60,20,.35)'; c.lineWidth = 0.8;
        for (const [x, y] of [[18, 22], [24, 20], [30, 21], [36, 20], [21, 27], [33, 27]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1.4, y + 1, x + 1.8, y + 2.8); c.stroke(); }
      } });
      perna(16, 32, '#dc9a48'); perna(40, 33, '#dc9a48');
      // juba em pontas, depois o rosto do leão
      const juba = () => { c.beginPath(); for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU, r = k % 2 ? 9.6 : 14.4; const x = 52 + Math.cos(a) * r, y = 18 + Math.sin(a) * r * 0.95; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); };
      volume(c, juba, '#a0521e', [38, 4, 28, 28], { lw: 1.8, textura: () => { c.fillStyle = '#c06a2a'; c.beginPath(); nuvem(c, 52, 18, 9.6, 10, 0.2); c.fill(); } });
      for (const x of [48.6, 57.6]) volume(c, () => circ(c, x, 10.6, 2.2), '#e8a850', [x - 2.2, 8.4, 4.4, 4.4], { brilho: 0, lw: 1.2 });
      volume(c, () => circ(c, 54.4, 19.4, 7.8), '#f0b860', [46.6, 11.6, 15.6, 15.6], { textura: () => { c.fillStyle = '#f8dcaa'; ell(c, 57.4, 23, 4, 2.9); c.fill(); } });
      olhoIris(c, 51.6, 17.4, 1.45, '#ffd84a'); olhoIris(c, 57.2, 17.2, 1.45, '#ffd84a');
      c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(49.4, 14.8); c.lineTo(53.4, 15.8); c.moveTo(59.4, 14.6); c.lineTo(55.6, 15.6); c.stroke();
      volume(c, () => poli(c, [[55.2, 20.2], [59.2, 20.2], [57.2, 22.4]]), '#6a3018', [55.2, 20.2, 4, 2.2], { brilho: 0, lw: 0.8 });
      c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(57.2, 22.4); c.lineTo(57.2, 23.6); c.moveTo(54.2, 24); c.quadraticCurveTo(57.2, 26.4, 60.2, 24); c.stroke();
      for (const x of [55.2, 59.2]) { poli(c, [[x - 0.7, 24.4], [x, 26.2], [x + 0.7, 24.6]]); pinta(c, '#ffffff', 0.6); }
    }],
    // v0.20.6: Cavaleiro Caído: armadura escura rachada com brilho vermelho, capa rasgada, olhos acesos e fumaça nos pés
    cavaleiroCaido: [40, 60, (c) => {
      const fumaca = (a) => {
        for (const [x, y, rx, ry] of [[13, 55, 8, 3], [27, 55.6, 8.6, 3.2], [20, 57.4, 12, 2.4]]) {
          c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = radial(c, 0, 0, rx, [[0, `rgba(70,22,52,${a})`], [1, 'rgba(70,22,52,0)']]); circ(c, 0, 0, rx); c.fill(); c.restore();
        }
      };
      fumaca(0.6);
      pessoa(c, PESSOAS.cavaleiroCaido);
      const rachas = () => { c.beginPath(); c.moveTo(12.4, 30.6); c.lineTo(14.6, 33); c.lineTo(13.6, 35.6); c.lineTo(15.4, 37.6); c.moveTo(14.6, 33); c.lineTo(16.6, 32.4); c.moveTo(5.6, 30.4); c.lineTo(7.8, 31.8); c.lineTo(7.2, 33.4); c.moveTo(24.6, 44); c.lineTo(26, 45.6); c.lineTo(25.4, 47); };
      rachas(); c.strokeStyle = 'rgba(255,90,70,.4)'; c.lineWidth = 1.7; c.stroke();
      c.strokeStyle = '#1a1018'; c.lineWidth = 0.7; c.stroke();
      fumaca(0.3);
    }],
    // v0.18.1: Capítulo 7
    altarQuebrado: [56, 50, desenhaAltarQuebrado],
    estatuaSemRosto: [44, 92, desenhaEstatua],
    muralPedra: [64, 62, desenhaMuralPedra],
    barraca: [76, 64, desenhaBarraca],
    fogueira: [36, 40, desenhaFogueira],
    caixote: [34, 36, desenhaCaixote],
    brasaoCavaleiro: [22, 24, itemBrasao],
    segundoBilhete: [22, 20, (c) => itemBilhete(c, true)],
    coluna: [36, 88, desenhaColuna],
    colunaQuebrada: [40, 54, desenhaColunaQuebrada],
    // ícones
    lagrimaFonte: [20, 24, itemLagrima],
    pedraCeleste: [22, 20, itemPedraCeleste],
    penaHarpia: [22, 22, itemPenaHarpia],
    runaAntiga: [22, 22, itemRuna],
    essenciaEspectral: [20, 24, itemEssencia],
    jubaQuimera: [22, 18, itemJuba],
    pocaoSuprema: [20, 24, itemSuprema],
    fragArmadura: [22, 22, itemFragArmadura],
  });
  // v0.19: monstros novos do 2º andar da Caverna
  DESENHOS.morcegoAmbar = [56, 38, (c) => {
    c.save(); c.translate(3, 2);
    morcego(c, { asa: '#b8742a', corpo: '#cf8a36', olho: '#ffe060' });
    cristal(c, 25, 11.6, 3, 6, 0, '#ffc860', 1);
    c.restore();
  }];
  DESENHOS.escorpiao = [60, 46, (c) => {
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      traco(c, linhaPts(c, [[30 + s * 8, 35 + k * 2], [30 + s * (15.6 + k * 2), 37.6 + k * 1.4], [30 + s * (18 + k * 2), 44]]), 1.5, k ? '#3e7898' : '#336684', 'rgba(220,245,255,.4)');
    }
    for (const s of [-1, 1]) {
      traco(c, linhaPts(c, [[30 + s * 9, 33], [30 + s * 14.6, 31.2]]), 2, '#4a8aa8', 'rgba(220,245,255,.4)');
      c.save(); c.translate(30 + s * 17.4, 29.6); c.scale(s, 1);
      volume(c, () => { c.beginPath(); c.moveTo(1.2, -2.8); c.quadraticCurveTo(6.6, -8, 8.4, -4.4); c.quadraticCurveTo(6.6, -2.4, 4.8, -1.2); c.closePath(); }, '#7ec8e6', [1.2, -8, 7.2, 6.8], { lw: 1.3, brilho: 0.8 });
      volume(c, () => ell(c, 0, 0, 5.2, 4.1), '#6ab8d8', [-5.2, -4.1, 10.4, 8.2], { lw: 1.6 });
      c.restore();
    }
    volume(c, () => ell(c, 30, 34.4, 11.4, 7.4), '#4a8aa8', [18.6, 27, 22.8, 14.8], { textura: () => {
      c.strokeStyle = 'rgba(20,50,70,.45)'; c.lineWidth = 0.8;
      for (const y of [30.4, 33.4]) { c.beginPath(); c.moveTo(19, y + 1.6); c.quadraticCurveTo(30, y - 1.6, 41, y + 1.6); c.stroke(); }
    } });
    // cauda em gomos, que sobe e se curva para a frente
    const gomos = 7;
    for (let i = 0; i <= gomos; i++) {
      const t = i / gomos, u = 1 - t;
      const x = u * u * 30 + 2 * u * t * 28.6 + t * t * 40.4, y = u * u * 30 + 2 * u * t * 8 + t * t * 6.2, r = 3.7 - t * 1.6;
      volume(c, () => circ(c, x, y, r), i % 2 ? '#5a9cbc' : '#4e90b0', [x - r, y - r, r * 2, r * 2], { lw: 1.5, brilho: 0.8 });
    }
    const ferrao = () => { c.beginPath(); c.moveTo(40.4, 3); c.quadraticCurveTo(45.6, 3.6, 47.4, 8.4); c.quadraticCurveTo(43.6, 7.6, 41, 9.6); c.closePath(); };
    volume(c, ferrao, '#bfe8ff', [40.4, 3, 7, 6.6], { lw: 1.3 });
    c.fillStyle = radial(c, 47.2, 10.4, 3, [[0, 'rgba(180,255,100,.9)'], [1, 'rgba(180,255,100,0)']]); circ(c, 47.2, 10.4, 3); c.fill();
    c.fillStyle = '#c8ff70'; ell(c, 47.2, 10.6, 0.9, 1.2); c.fill();
    for (const [x, y, w, h, a] of [[25.6, 31.4, 3.4, 6, -0.3], [34.6, 31.4, 3.4, 6, 0.3]]) cristal(c, x, y, w, h, a, '#a6dcff', 1);
    olhoFofo(c, 27.2, 37, 1.3, 1.65); olhoFofo(c, 32.8, 37, 1.3, 1.65);
  }];
  DESENHOS.guardiaoMineral = [60, 72, (c) => {
    c.save(); c.translate(0.6, 0.4); c.scale(0.92, 1);
    golemCor(c, { a: '#ab9b82', b: '#9a8a76', s: '#7e6f5f', olho: '#ffb040', nucleo: '#ffb040', veio: '#e8a030', cristais: '#ffbe50' });
    c.restore();
  }];
  DESENHOS.presaAmbar = [20, 22, itemPresa];
  DESENHOS.ferraoCristal = [20, 22, itemFerraoCristal];
  DESENHOS.nucleoMineral = [22, 22, itemNucleoMineral];
  // v0.20.6: moradores de chapéu alto (cartola, chapéu de mago, chapéu de pena e auréola) ganham 12 unidades em cima, como o
  // herói, para o chapéu não sair cortado; G.origemSprite devolve a origem que deixa os pés no mesmo lugar
  const CHAPEU_ALTO = ['cartola', 'mago', 'pena', 'aureola'];
  for (const id in PESSOAS) {
    if (DESENHOS[id]) continue;
    const o = PESSOAS[id];
    DESENHOS[id] = id.startsWith('npc') && CHAPEU_ALTO.includes(o.chapeu) ? [40, 72, (c) => { c.translate(0, 12); pessoa(c, o); }] : [40, 60, (c) => pessoa(c, o)];
  }
  G.origemSprite = (k) => (DESENHOS[k] && DESENHOS[k][1] === 72 ? (0.94 * 60 + 12) / 72 : 0.94);

  // ---------- v0.20.3: itens (Lote 3a) ----------
  // Itens têm de 18 a 26 de lado: formas cheias, contorno de 1,2 a 1,5 e poucos detalhes, para lerem bem
  // no chão e no ícone da mochila. Luz no alto à esquerda, como no resto do jogo.
  // Brilho em volta (coisas mágicas)
  function aura(c, x, y, r, cor, a = 0.45) {
    c.fillStyle = radial(c, x, y, r, [[0, rgba(cor, a)], [0.55, rgba(cor, a * 0.4)], [1, rgba(cor, 0)]]);
    circ(c, x, y, r); c.fill();
  }
  // Pedra lapidada ou cristal: faces claras do lado da luz, arestas finas e brilhos
  // o: pts, cor, faces [[pts, a]] (a > 0 clareia, a < 0 escurece), arestas [[pts]], brilhos [[x, y, r]], textura, lw, r
  function gema(c, o) {
    const forma = () => poliR(c, o.pts, o.r ?? 0.5);
    const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    volume(c, forma, o.cor, [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0], { lw: 0, brilho: 0, baixo: o.baixo ?? 0.15, luz: o.luz ?? 0.45, sombra: o.sombra ?? 0.45, textura: () => {
      for (const [pts, a] of o.faces || []) { poli(c, pts); c.fillStyle = a > 0 ? `rgba(255,255,250,${a})` : `rgba(31,24,56,${-a})`; c.fill(); }
      c.strokeStyle = o.corAresta || 'rgba(255,255,255,.5)'; c.lineWidth = 0.5;
      for (const l of o.arestas || []) { linhaPts(c, l)(); c.stroke(); }
      if (o.textura) o.textura();
    } });
    borda(c, forma, 0.7, 0.8, 'rgba(255,255,255,.6)', 0.7);
    contorno(c, forma, o.lw ?? 1.4);
    for (const [x, y, r] of o.brilhos || []) estrela4(c, x, y, r, '#ffffff');
  }
  // Folha em gota da base (bx, by) até a ponta (tx, ty), com a nervura
  function folhaItem(c, bx, by, tx, ty, w, cor, lw = 1) {
    const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), nx = (-dy / L) * w, ny = (dx / L) * w, mx = bx + dx * 0.5, my = by + dy * 0.5;
    const f = () => { c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx + nx, my + ny, tx, ty); c.quadraticCurveTo(mx - nx, my - ny, bx, by); c.closePath(); };
    volume(c, f, cor, [Math.min(bx, tx) - w, Math.min(by, ty) - w, Math.abs(dx) + w * 2, Math.abs(dy) + w * 2], { lw, brilho: 0.6, baixo: 0, luz: 0.4 });
    c.strokeStyle = rgba(sombreia(cor, 0.5), 0.6); c.lineWidth = 0.45;
    c.beginPath(); c.moveTo(bx + dx * 0.08, by + dy * 0.08); c.lineTo(tx - dx * 0.14, ty - dy * 0.14); c.stroke();
  }
  // Traços com contorno que se juntam (galhos, galhada, palha): primeiro todos os contornos, depois as cores
  function ramos(c, lista, cor, luz) {
    c.strokeStyle = corLinha();
    for (const [cam, lw] of lista) { cam(); c.lineWidth = lw + (tomLinha ? 1.2 : 1.7); c.stroke(); }
    c.strokeStyle = cor;
    for (const [cam, lw] of lista) { cam(); c.lineWidth = lw; c.stroke(); }
    if (!luz) return;
    c.strokeStyle = luz;
    for (const [cam, lw] of lista) { c.save(); c.translate(-lw * 0.18, -lw * 0.22); cam(); c.restore(); c.lineWidth = lw * 0.34; c.stroke(); }
  }
  // Frasco alto e fino (Elixir Âmbar, Poção Suprema): líquido até o ombro, rolha com lacre
  function frascoAlto(c, cor, lacre, enfeite) {
    const corpo = () => { c.beginPath(); c.moveTo(7.6, 8.4); c.bezierCurveTo(3.6, 10.4, 3.4, 13, 3.6, 16.4); c.quadraticCurveTo(3.8, 22.4, 10, 22.6); c.quadraticCurveTo(16.2, 22.4, 16.4, 16.4); c.bezierCurveTo(16.6, 13, 16.4, 10.4, 12.4, 8.4); c.closePath(); };
    corpo(); c.fillStyle = mistura('#e6f0f4', cor, 0.15); c.fill();
    dentro(c, corpo, () => {
      c.fillStyle = radial(c, 7.4, 14, 11, [[0, clareia(cor, 0.4)], [0.5, cor], [1, sombreia(cor, 0.45)]]);
      c.fillRect(2, 11.4, 16, 12); ell(c, 10, 11.4, 6.6, 1.5); c.fill();
      c.fillStyle = clareia(cor, 0.5); ell(c, 10, 11.4, 5.9, 1.2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)'; for (const [x, y, r] of [[12.6, 15.2, 0.9], [11, 18.6, 0.6], [14, 13.4, 0.5], [8.6, 20.4, 0.5]]) { circ(c, x, y, r); c.fill(); }
      if (enfeite) enfeite();
    });
    borda(c, corpo, -1, -1, 'rgba(255,255,255,.35)', 1);
    contorno(c, corpo, 1.6);
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.beginPath(); c.moveTo(5, 12.6); c.quadraticCurveTo(4.2, 16.4, 5.6, 20); c.quadraticCurveTo(5.4, 16.2, 6.2, 12.9); c.closePath(); c.fill();
    const gargalo = () => rr(c, 7.4, 3.8, 5.2, 5.4, 1.1);
    gargalo(); c.fillStyle = grad(c, 3.8, 9.2, '#f4f9fb', '#c6d8e2'); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(8.4, 4.6, 0.8, 4);
    contorno(c, gargalo, 1.3);
    const rolha = () => rr(c, 7, 0.8, 6, 3.6, 1.4);
    rolha(); c.fillStyle = grad(c, 0.8, 4.4, clareia(lacre, 0.3), sombreia(lacre, 0.3)); c.fill(); contorno(c, rolha, 1.3);
    c.fillStyle = lacre; c.beginPath(); c.moveTo(7.2, 3.8); c.quadraticCurveTo(7.4, 6.2, 8.4, 5.4); c.quadraticCurveTo(9, 6.8, 9.8, 4.6); c.lineTo(12.8, 3.8); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, 8.8, 1.8, 1.2, 0.5); c.fill();
  }
  // Elixir Âmbar: frasco alto âmbar com uma espadinha gravada (mais ataque)
  function itemElixir(c) {
    frascoAlto(c, '#f0a030', '#a0302a', () => {
      c.strokeStyle = 'rgba(255,246,200,.9)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(8.2, 20.2); c.lineTo(12.4, 14.6); c.stroke();
      c.lineWidth = 0.75; c.beginPath(); c.moveTo(8.8, 16.8); c.lineTo(10.6, 18.4); c.moveTo(8.2, 20.2); c.lineTo(7.4, 21); c.stroke();
    });
  }
  // Poção Suprema: frasco alto lilás com tampa e argola de ouro, brilho e estrelinhas
  function itemSuprema(c) {
    aura(c, 10, 15, 10.5, '#d8b0ff', 0.4);
    frascoAlto(c, '#b07ae0', '#e8b830', () => estrela4(c, 9.4, 17.4, 2.4, 'rgba(255,246,190,.9)'));
    c.strokeStyle = OUT; c.lineWidth = 2.4; c.beginPath(); c.moveTo(7.2, 8.8); c.lineTo(12.8, 8.8); c.stroke();
    c.strokeStyle = '#f2c230'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = '#fff1a8'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(7.6, 8.5); c.lineTo(11.6, 8.5); c.stroke();
    estrela4(c, 17.6, 4.8, 1.6, '#fff6c0', 0.5); estrela4(c, 2.4, 9.6, 1.1, '#fff6c0', 0.4);
  }
  // Água Fresca: jarra de barro com água na boca e gotinhas de frio por fora
  function itemAgua(c) {
    traco(c, () => { c.beginPath(); c.moveTo(13.4, 9.4); c.bezierCurveTo(19.4, 8.6, 19.2, 16.4, 13.8, 17.4); }, 1.5, '#b8683a', 'rgba(255,220,180,.5)');
    const jarra = () => { c.beginPath(); c.moveTo(6.6, 7.4); c.quadraticCurveTo(7.2, 9.6, 5.6, 11.2); c.bezierCurveTo(2.2, 14.6, 3, 22.6, 10, 22.6); c.bezierCurveTo(17, 22.6, 17.8, 14.6, 14.4, 11.2); c.quadraticCurveTo(12.8, 9.6, 13.4, 7.4); c.closePath(); };
    volume(c, jarra, '#c8784a', [2.8, 7.4, 14.4, 15.2], { lw: 1.5, luz: 0.35, textura: () => {
      c.fillStyle = 'rgba(90,40,20,.35)'; c.fillRect(2, 13.6, 16, 1.4); c.fillStyle = 'rgba(255,230,200,.35)'; c.fillRect(2, 15, 16, 0.6);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, r] of [[7.4, 17.4, 0.7], [12.8, 18.6, 0.6], [10.6, 16.2, 0.45], [6.2, 20, 0.5]]) { ell(c, x, y, r * 0.8, r); c.fill(); }
    } });
    const boca = () => ell(c, 10, 7.4, 4.4, 1.6);
    boca(); c.fillStyle = '#a85a32'; c.fill(); contorno(c, boca, 1.3);
    ell(c, 10, 7.6, 3.3, 1); c.fillStyle = radial(c, 9, 7.2, 4, [[0, '#d8f6ff'], [1, '#4aa8e0']]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, 8.8, 7.3, 1.1, 0.35); c.fill();
    for (const [x, y, r] of [[15.6, 3.6, 0.9], [4.2, 4.4, 0.7]]) { c.beginPath(); c.moveTo(x, y - r * 1.8); c.quadraticCurveTo(x + r, y, x, y + r); c.quadraticCurveTo(x - r, y, x, y - r * 1.8); c.closePath(); pinta(c, '#9fe0ff', 0.6); }
  }
  // Saquinho de pano cor-de-rosa com pó brilhante saindo (Pó de Fada)
  function itemPoFada(c) {
    aura(c, 10, 9, 9, '#ff9ad2', 0.35);
    const saco = () => { c.beginPath(); c.moveTo(7, 10.6); c.bezierCurveTo(2.6, 12.6, 2.6, 21.4, 10, 21.4); c.bezierCurveTo(17.4, 21.4, 17.4, 12.6, 13, 10.6); c.closePath(); };
    volume(c, saco, '#f08ac0', [3, 10.6, 14, 10.8], { lw: 1.4, luz: 0.4, textura: () => {
      c.strokeStyle = 'rgba(150,40,100,.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(8, 11.6); c.quadraticCurveTo(6.6, 15, 7.4, 19); c.moveTo(12, 11.6); c.quadraticCurveTo(13.6, 15, 12.8, 19); c.stroke();
      for (const [x, y] of [[6.6, 16], [10, 18.4], [13.2, 15.4], [9, 14]]) estrela4(c, x, y, 0.9, 'rgba(255,255,255,.75)');
    } });
    const babado = () => { c.beginPath(); c.moveTo(7, 10.8); c.lineTo(5.6, 7.4); c.quadraticCurveTo(7, 8.4, 8.2, 7); c.quadraticCurveTo(9.2, 8.2, 10.2, 6.8); c.quadraticCurveTo(11.2, 8.2, 12.2, 7); c.quadraticCurveTo(13.2, 8.4, 14.4, 7.4); c.lineTo(13, 10.8); c.closePath(); };
    volume(c, babado, '#ffb4da', [5.6, 6.8, 8.8, 4], { lw: 1.2, brilho: 0, baixo: 0 });
    rr(c, 6.2, 9.8, 7.6, 1.8, 0.9); pinta(c, '#9a4ad8', 1);
    c.fillStyle = '#ffe0f4';
    for (const [x, y, r] of [[9.4, 4.6, 0.7], [11.6, 2.8, 0.55], [8, 2.2, 0.5], [13.4, 5, 0.45], [10.6, 0.9, 0.4]]) { circ(c, x, y, r); c.fill(); }
    estrela4(c, 15.6, 3.4, 1.6, '#fff6c0', 0.5); estrela4(c, 4.2, 5.2, 1.2, '#ffffff', 0.4);
  }
  // Cenoura (e a dourada, com brilho): corpo com sulcos, ponta embaixo à esquerda, folhas em cima
  function itemCenoura(c, dourada) {
    const cor = dourada ? '#ffc83a' : '#f08a2a', folha = dourada ? '#7ac850' : '#4f9b44';
    if (dourada) aura(c, 10.4, 11.4, 10.5, '#ffe070', 0.45);
    folhaItem(c, 12.4, 6.6, 9.8, 0.8, 1.7, folha); folhaItem(c, 13.4, 6.4, 16.6, 0.6, 1.8, folha); folhaItem(c, 14, 7.4, 19.4, 4.6, 1.6, folha);
    const corpo = () => { c.beginPath(); c.moveTo(9.2, 6.8); c.quadraticCurveTo(5.4, 12.5, 3.2, 20.4); c.quadraticCurveTo(10.8, 16.6, 15.4, 11); c.quadraticCurveTo(15.6, 7.2, 12.6, 5.8); c.quadraticCurveTo(10.6, 5.6, 9.2, 6.8); c.closePath(); };
    volume(c, corpo, cor, [3.2, 5.6, 12.4, 14.8], { lw: 1.4, luz: 0.42, textura: () => {
      for (const [x, y, w] of [[11.2, 9.6, 2.6], [8.6, 13, 2.2], [6.4, 16.4, 1.6]]) {
        c.strokeStyle = dourada ? 'rgba(160,100,10,.55)' : 'rgba(150,60,10,.55)'; c.lineWidth = 0.55;
        c.beginPath(); c.moveTo(x - w * 0.8, y - w * 0.6); c.quadraticCurveTo(x, y + 0.5, x + w * 0.8, y + w * 0.6); c.stroke();
        c.strokeStyle = 'rgba(255,240,200,.55)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x - w * 0.8, y - w * 0.6 - 0.6); c.quadraticCurveTo(x, y - 0.1, x + w * 0.5, y + w * 0.4 - 0.6); c.stroke();
      }
    } });
    if (dourada) { estrela4(c, 18.4, 12.4, 1.6, '#ffffff', 0.4); estrela4(c, 5, 6.6, 1.1, '#fff6c0', 0.4); estrela4(c, 9.4, 18.6, 0.9, '#ffffff'); }
  }
  // Pote de mel de barro, com o mel escorrendo pela boca e a colher de pau
  function itemMel(c) {
    traco(c, () => { c.beginPath(); c.moveTo(11.6, 7.4); c.lineTo(16.2, 1.6); }, 1.2, '#b07a46', 'rgba(255,230,190,.5)');
    const pote = () => { c.beginPath(); c.moveTo(5.4, 7.4); c.bezierCurveTo(1.4, 9.6, 1.4, 19.8, 6.2, 20.8); c.lineTo(13.8, 20.8); c.bezierCurveTo(18.6, 19.8, 18.6, 9.6, 14.6, 7.4); c.closePath(); };
    volume(c, pote, '#c8742e', [1.8, 7.4, 16.4, 13.4], { lw: 1.5, luz: 0.35, textura: () => {
      c.fillStyle = 'rgba(90,40,10,.35)'; c.fillRect(1, 9, 18, 1.6);
      rr(c, 5.2, 12.2, 9.6, 5.4, 1.2); c.fillStyle = '#f4e4c0'; c.fill(); c.strokeStyle = 'rgba(90,50,20,.6)'; c.lineWidth = 0.5; c.stroke();
      c.fillStyle = '#f2b030'; ell(c, 10, 14.9, 2.2, 1.6); c.fill(); c.fillStyle = '#3a2a1e'; c.fillRect(8.4, 14.2, 3.2, 0.6); c.fillRect(8.6, 15.4, 2.8, 0.5);
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 9.4, 13.4, 1.4, 0.6); c.fill();
    } });
    const mel = () => { c.beginPath(); c.moveTo(4.8, 7.6); c.quadraticCurveTo(10, 4.6, 15.2, 7.6); c.quadraticCurveTo(15.2, 9.4, 13.6, 9.2); c.quadraticCurveTo(12.8, 12.4, 11.8, 9.6); c.quadraticCurveTo(9, 10, 7.6, 9.4); c.quadraticCurveTo(7.2, 13.4, 6, 12.6); c.quadraticCurveTo(5.4, 10.6, 5.6, 9.4); c.quadraticCurveTo(4.4, 9, 4.8, 7.6); c.closePath(); };
    volume(c, mel, '#ffc23a', [4.4, 5.4, 11, 7.4], { lw: 1.2, luz: 0.55, baixo: 0 });
    reflexo(c, 8.4, 7.2, 1.6, 0.5, -0.2, 0.85); reflexo(c, 6.4, 11.2, 0.35, 0.7, 0, 0.8);
  }
  // Biscoito de gosma: biscoito com gotas verdes brilhantes e uma mordida
  function itemBiscoito(c) {
    const mordida = [[18.6, 5.4, 2.6], [20.4, 8.6, 2.2]];
    c.save(); c.beginPath(); c.rect(0, 0, 22, 20); for (const [x, y, r] of mordida) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.clip('evenodd');
    ell(c, 11, 12, 9, 7.4); c.fillStyle = '#a8702e'; c.fill(); contorno(c, () => ell(c, 11, 12, 9, 7.4), 1.4);
    const topo = () => ell(c, 11, 10.6, 9, 7.2);
    volume(c, topo, '#dca860', [2, 3.4, 18, 14.4], { lw: 1.4, luz: 0.35, textura: () => {
      c.fillStyle = 'rgba(140,80,20,.35)'; for (const [x, y] of [[6, 8], [9, 14], [14.6, 13], [12, 6.4], [16, 9], [7.4, 11.4], [11.6, 10.4]]) { circ(c, x, y, 0.45); c.fill(); }
      c.fillStyle = 'rgba(255,240,200,.4)'; ell(c, 8, 7, 4, 2); c.fill();
    } });
    for (const [x, y, r] of [[7.6, 9, 1.7], [12.6, 7.6, 1.4], [10.6, 13.4, 1.8], [15.4, 12.2, 1.5], [6.2, 13.2, 1.1]]) {
      volume(c, () => circ(c, x, y, r), '#7ad84a', [x - r, y - r, r * 2, r * 2], { lw: 0.8, brilho: 0, luz: 0.6, baixo: 0 });
      c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, x - r * 0.35, y - r * 0.4, r * 0.32); c.fill();
    }
    c.restore();
    c.strokeStyle = OUT; c.lineWidth = 1.4;
    for (const [x, y, r] of mordida) { c.beginPath(); c.arc(x, y, r, 1.6, 4.2); c.stroke(); }
    c.fillStyle = '#c99040'; for (const [x, y] of [[15.4, 4.2], [17.2, 11.6]]) { circ(c, x, y, 0.5); c.fill(); }
  }
  // Regador mágico: azul, com bico de chuveiro, gotas e estrelinhas
  function itemRegador(c) {
    traco(c, () => { c.beginPath(); c.moveTo(5, 8.2); c.bezierCurveTo(5.4, 1.8, 13.4, 1.8, 13.8, 8.2); }, 1.3, '#4a88b8', 'rgba(220,245,255,.5)');
    traco(c, () => { c.beginPath(); c.moveTo(14.4, 16); c.quadraticCurveTo(17.4, 13.6, 20.4, 7.8); }, 1.7, '#5aa0d0', 'rgba(220,245,255,.6)');
    c.save(); c.translate(20.8, 7); c.rotate(-0.55);
    volume(c, () => ell(c, 0, 0, 2.2, 1.3), '#6ab0d8', [-2.2, -1.3, 4.4, 2.6], { lw: 1.1, brilho: 0, baixo: 0 });
    c.fillStyle = '#2a4a6a'; for (const [x, y] of [[-0.9, 0], [0, -0.4], [0.9, 0], [0, 0.5]]) { circ(c, x, y, 0.28); c.fill(); }
    c.restore();
    const corpo = () => rr(c, 3.4, 8, 11.8, 10.4, 2.4);
    volume(c, corpo, '#5aa8d8', [3.4, 8, 11.8, 10.4], { lw: 1.5, luz: 0.4, textura: () => {
      c.fillStyle = 'rgba(30,60,100,.35)'; c.fillRect(3, 11.4, 13, 1.4); c.fillStyle = 'rgba(230,250,255,.45)'; c.fillRect(3, 12.8, 13, 0.5);
      c.fillStyle = '#e8c04a'; for (const x of [5.6, 9.3, 13]) { circ(c, x, 12.1, 0.5); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, 4.8, 13.8, 1.3, 3.4, 0.6); c.fill();
    } });
    ell(c, 9.3, 8.1, 5.6, 1.3); c.fillStyle = '#2a4a6a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
    for (const [x, y, r] of [[22.2, 10.6, 0.9], [20.4, 12.8, 0.8], [22.6, 14.6, 0.7]]) { c.beginPath(); c.moveTo(x, y - r * 1.8); c.quadraticCurveTo(x + r, y, x, y + r); c.quadraticCurveTo(x - r, y, x, y - r * 1.8); c.closePath(); pinta(c, '#c8f0ff', 0.6); }
    estrela4(c, 2.4, 4.2, 1.5, '#fff6a0', 0.45); estrela4(c, 17.6, 2.6, 1.2, '#ffffff', 0.4);
  }
  // Pote de vidro com tampa (Néctar) ou com pano xadrez amarrado (Geleia)
  function itemPote(c, cor, pano) {
    const vidro = () => rr(c, 3.6, 7.2, 12.8, 13.6, 3);
    vidro(); c.fillStyle = 'rgba(230,240,248,.9)'; c.fill();
    dentro(c, vidro, () => {
      c.fillStyle = radial(c, 7.4, 12, 11, [[0, clareia(cor, 0.4)], [0.55, cor], [1, sombreia(cor, 0.4)]]); c.fillRect(3, 9.4, 14, 12);
      c.fillStyle = clareia(cor, 0.5); c.fillRect(3, 9.2, 14, 0.9);
      c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, 5.2, 10.6, 1.5, 7.4, 0.7); c.fill(); circ(c, 12.8, 16.6, 0.7); c.fill(); circ(c, 11.4, 18.4, 0.45); c.fill();
      if (!pano) {
        rr(c, 6.6, 12.4, 6.8, 4.6, 1); c.fillStyle = '#f4ecd8'; c.fill();
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.fillStyle = '#ff8ab0'; circ(c, 10 + Math.cos(a) * 1.1, 14.7 + Math.sin(a) * 1.1, 0.75); c.fill(); }
        c.fillStyle = '#ffd84a'; circ(c, 10, 14.7, 0.6); c.fill();
      }
    });
    borda(c, vidro, -0.9, -0.9, 'rgba(255,255,255,.45)', 0.9);
    contorno(c, vidro, 1.5);
    if (pano) {
      const tecido = () => { c.beginPath(); c.moveTo(3, 7.6); c.quadraticCurveTo(2, 4.2, 4.4, 2.8); c.quadraticCurveTo(10, 1.4, 15.6, 2.8); c.quadraticCurveTo(18, 4.2, 17, 7.6); c.quadraticCurveTo(17.6, 9.6, 15.4, 9.4); c.quadraticCurveTo(10, 7.8, 4.6, 9.4); c.quadraticCurveTo(2.4, 9.6, 3, 7.6); c.closePath(); };
      volume(c, tecido, '#f4f0ea', [2, 1.4, 16, 8.2], { lw: 1.3, baixo: 0.12, textura: () => {
        c.fillStyle = 'rgba(214,60,60,.75)';
        for (let x = 0; x < 20; x += 2.4) for (let y = 0; y < 11; y += 2.4) if (((x + y) / 2.4) % 2 === 0) c.fillRect(x, y, 1.2, 1.2);
        c.fillStyle = 'rgba(214,60,60,.45)'; for (let x = 1.2; x < 20; x += 2.4) c.fillRect(x, 0, 1.2, 11);
      } });
      c.strokeStyle = OUT; c.lineWidth = 1.9; c.beginPath(); c.moveTo(3.4, 7.2); c.quadraticCurveTo(10, 8.8, 16.6, 7.2); c.stroke();
      c.strokeStyle = '#e8c04a'; c.lineWidth = 0.8; c.stroke();
    } else {
      const tampa = () => rr(c, 3, 3.4, 14, 4.4, 1.4);
      volume(c, tampa, '#e0a830', [3, 3.4, 14, 4.4], { lw: 1.4, luz: 0.5, baixo: 0.1, textura: () => { c.strokeStyle = 'rgba(120,70,10,.45)'; c.lineWidth = 0.5; for (let x = 4.6; x < 16; x += 1.4) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 7.4); c.stroke(); } } });
    }
  }
  // Osso suculento: osso com um pedaço de carne assada no meio
  function itemOsso(c) {
    const osso = () => {
      rr(c, 4, 5.4, 16, 5.2, 2);
      for (const [x, y] of [[4.2, 4.8], [4, 11.2], [19.8, 4.8], [20, 11.2]]) { c.moveTo(x + 2.7, y); c.arc(x, y, 2.7, 0, TAU); }
    };
    osso(); c.lineWidth = 2.8; c.strokeStyle = OUT; c.stroke();
    osso(); c.fillStyle = grad(c, 2, 14, '#fffaf0', '#d8ccb0'); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; for (const [x, y] of [[3.4, 3.8], [19, 3.8]]) { ell(c, x, y, 1, 0.6); c.fill(); }
    const carne = () => { c.beginPath(); c.moveTo(8.6, 4.4); c.bezierCurveTo(10.4, 2, 14.4, 2, 15.8, 4.4); c.bezierCurveTo(17.2, 7.4, 16.4, 12, 13, 12.8); c.bezierCurveTo(9.8, 13.4, 7.6, 11.6, 7.8, 8.6); c.quadraticCurveTo(7.6, 6, 8.6, 4.4); c.closePath(); };
    volume(c, carne, '#b0482e', [7.6, 2.2, 9.6, 10.8], { lw: 1.4, luz: 0.45, textura: () => {
      c.strokeStyle = 'rgba(60,15,5,.55)'; c.lineWidth = 0.8;
      for (const [x0, y0] of [[9.4, 6.6], [10.2, 9.6], [12.4, 5]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 3.4, y0 + 1.4); c.stroke(); }
      c.fillStyle = 'rgba(255,200,150,.45)'; ell(c, 11.2, 4.8, 2.2, 0.9); c.fill();
    } });
    reflexo(c, 10.4, 4.6, 1.1, 0.42, -0.3, 0.75);
  }
  // Flor cintilante: cinco pétalas lilases, miolo que brilha, haste com duas folhas
  function itemFlor(c) {
    aura(c, 11, 8.6, 10, '#e8c8ff', 0.4);
    traco(c, () => { c.beginPath(); c.moveTo(11, 23); c.quadraticCurveTo(10, 17, 11, 11); }, 1.4, '#4a8a3a', 'rgba(210,255,180,.5)');
    folhaItem(c, 10.6, 19.4, 4.6, 15.4, 1.7, '#5aa83a'); folhaItem(c, 10.8, 17, 16.6, 13.6, 1.6, '#5aa83a');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      c.save(); c.translate(11, 8.6); c.rotate(a + Math.PI / 2);
      volume(c, () => ell(c, 0, -4.2, 2.8, 4), '#d8b0ff', [-2.8, -8.2, 5.6, 8], { lw: 1.1, brilho: 0.6, luz: 0.45, ly: 0.2 });
      c.strokeStyle = 'rgba(120,70,170,.4)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(0, -1.4); c.lineTo(0, -6.4); c.stroke();
      c.restore();
    }
    volume(c, () => circ(c, 11, 8.6, 2.5), '#ffe070', [8.5, 6.1, 5, 5], { lw: 1, brilho: 0, luz: 0.6 });
    c.fillStyle = '#c8901c'; for (const [x, y] of [[10.2, 8.2], [11.8, 8.4], [11, 9.6]]) { circ(c, x, y, 0.35); c.fill(); }
    estrela4(c, 19, 3.4, 1.6, '#ffffff', 0.45); estrela4(c, 3.2, 5.4, 1.2, '#fff6c0', 0.4); estrela4(c, 18.4, 15.6, 0.9, '#ffffff');
  }
  // Carne assada: coxa dourada com marcas da grelha e o osso para segurar
  function itemCarne(c) {
    const pontas = [[2.9, 14.4], [4.5, 16.9]], haste = () => { c.beginPath(); c.moveTo(8.4, 12.4); c.lineTo(4, 15.6); };
    haste(); c.strokeStyle = OUT; c.lineWidth = 4.4; c.stroke();
    c.fillStyle = OUT; for (const [x, y] of pontas) { circ(c, x, y, 2.9); c.fill(); }
    haste(); c.strokeStyle = '#f4ecd8'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#f4ecd8'; for (const [x, y] of pontas) { circ(c, x, y, 1.7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, 2.4, 13.8, 0.55); c.fill();
    const carne = () => { c.beginPath(); c.moveTo(6.4, 13.6); c.bezierCurveTo(4.4, 7.6, 9.6, 2, 15.6, 2.6); c.bezierCurveTo(21.6, 3.2, 23.4, 9.6, 20.4, 13.6); c.bezierCurveTo(17.4, 17.6, 10.6, 18, 6.4, 13.6); c.closePath(); };
    volume(c, carne, '#a8582a', [5, 2.6, 18, 15.4], { lw: 1.5, luz: 0.45, textura: () => {
      c.strokeStyle = 'rgba(60,20,5,.6)'; c.lineWidth = 0.9;
      for (const [x0, y0] of [[9.4, 8.4], [11.4, 11.8], [13.6, 5.6], [15.4, 9.2]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 4.2, y0 + 1.8); c.stroke(); }
      c.fillStyle = 'rgba(255,200,140,.5)'; ell(c, 12.4, 5.4, 4, 1.6); c.fill();
      c.fillStyle = 'rgba(230,140,60,.6)'; ell(c, 7.6, 13.6, 1.6, 1.2); c.fill();
    } });
    reflexo(c, 11.6, 5.2, 1.8, 0.6, -0.35, 0.8); reflexo(c, 18.6, 6.6, 0.6, 0.4, 0, 0.7);
  }
  // Torrão de açúcar: cubinho branco com grãos que brilham
  function itemAcucar(c) {
    const f = caixaIso(c, 10, 13.6, 7.2, 3.8, 7.4, ['#ffffff', '#dfe6ee', '#c8d0dc'], 1.5);
    for (const [P, n, s] of [[f.topo, 7, 41], [f.esq, 6, 42], [f.dir, 6, 43]]) {
      const r = G.rng(s);
      for (let i = 0; i < n; i++) { const [x, y] = naFace(P, 0.15 + r() * 0.7, 0.15 + r() * 0.7); c.fillStyle = r() < 0.5 ? 'rgba(150,165,190,.55)' : 'rgba(255,255,255,.95)'; circ(c, x, y, 0.4); c.fill(); }
    }
    estrela4(c, 15.6, 3.6, 1.5, '#ffffff', 0.45); estrela4(c, 3.6, 6.2, 1, '#fff6c0', 0.4);
  }
  // Pena com a base em (x, y), inclinada (ang, 0 = em pé) e de comprimento L.
  // o: cor, base (cor perto do canhão), raque, wl/wr (largura de cada lado), listras, corListra, brilho (reflexo colorido)
  function penaItem(c, x, y, ang, L, o) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const wl = o.wl ?? L * 0.22, wr = o.wr ?? L * 0.17;
    const vexilo = () => {
      c.beginPath(); c.moveTo(0.2, -L * 0.14);
      c.bezierCurveTo(-wl * 1.3, -L * 0.26, -wl * 1.15, -L * 0.82, 0, -L);
      c.bezierCurveTo(wr * 1.15, -L * 0.8, wr * 1.35, -L * 0.3, 0.6, -L * 0.1);
      c.closePath();
    };
    vexilo();
    const g = c.createLinearGradient(0, 0, 0, -L);
    g.addColorStop(0, o.base || sombreia(o.cor, 0.3)); g.addColorStop(0.42, o.cor); g.addColorStop(1, clareia(o.cor, 0.22));
    c.fillStyle = g; c.fill();
    dentro(c, vexilo, () => {
      c.fillStyle = 'rgba(255,255,240,.2)'; c.fillRect(-wl * 2, -L, wl * 2, L);
      c.fillStyle = 'rgba(31,24,56,.2)'; c.fillRect(0.7, -L, wr * 2, L);
      if (o.brilho) { c.fillStyle = rgba(o.brilho, 0.45); c.beginPath(); c.ellipse(-wl * 0.45, -L * 0.55, wl * 0.4, L * 0.3, 0.12, 0, TAU); c.fill(); }
      if (o.listras) {
        c.fillStyle = o.corListra || rgba(sombreia(o.cor, 0.5), 0.75);
        for (let i = 0; i < o.listras; i++) { c.save(); c.translate(0, -L * (0.3 + i * (0.56 / o.listras))); c.rotate(-0.4); c.fillRect(-wl * 2, -0.55, wl * 4, 1.1); c.restore(); }
      }
      c.strokeStyle = rgba(sombreia(o.cor, 0.55), 0.4); c.lineWidth = 0.35;
      for (let i = 1; i < 9; i++) { const t = 0.14 + i * 0.09; c.beginPath(); c.moveTo(-wl * 1.4, -L * (t + 0.08)); c.lineTo(0, -L * t); c.lineTo(wr * 1.4, -L * (t + 0.1)); c.stroke(); }
    });
    contorno(c, vexilo, o.lw ?? 1.2);
    c.strokeStyle = OUT; c.lineWidth = 0.6;
    for (const [s, t] of [[-1, 0.44], [1, 0.62], [-1, 0.7]]) { const w = s < 0 ? wl : wr, yy = -L * t; c.beginPath(); c.moveTo(s * w * 1.04, yy - L * 0.02); c.lineTo(s * w * 0.42, yy - L * 0.08); c.stroke(); }
    traco(c, () => { c.beginPath(); c.moveTo(0.2, 1.8); c.lineTo(0.25, -L * 0.14); }, 0.7, o.raque || '#f4ecd8');
    c.beginPath(); c.moveTo(0.25, -L * 0.14); c.quadraticCurveTo(0.35, -L * 0.55, 0, -L * 0.95);
    c.strokeStyle = 'rgba(31,24,56,.35)'; c.lineWidth = 0.9; c.stroke();
    c.strokeStyle = o.raque || '#f4ecd8'; c.lineWidth = 0.5; c.stroke();
    c.restore();
  }
  // Tufo de pelo deitado: pontas finas em cima, fios por dentro (Pelo de Lobo, Pelo Prateado, Juba)
  function tufoPelo(c, pontas, base, cor, fio) {
    const forma = () => {
      c.beginPath(); c.moveTo(pontas[0][0], base);
      let [px, py] = pontas[0];
      c.quadraticCurveTo(px - 0.6, (base + py) / 2, px, py);
      for (let i = 1; i < pontas.length; i++) {
        const [x, y] = pontas[i], vx = (px + x) / 2 + 0.4, vy = Math.max(py, y) + 2.6;
        c.quadraticCurveTo(vx - 0.8, vy - 0.6, vx, vy); c.quadraticCurveTo(vx + 0.3, (vy + y) / 2, x, y);
        [px, py] = [x, y];
      }
      c.quadraticCurveTo(px + 1.4, (base + py) / 2, px - 0.2, base);
      c.quadraticCurveTo((pontas[0][0] + px) / 2, base + 2.6, pontas[0][0], base);
      c.closePath();
    };
    const xs = pontas.map((p) => p[0]), ys = pontas.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
    volume(c, forma, cor, [x0, y0, Math.max(...xs) - x0, base - y0], { lw: 1.3, luz: 0.4, textura: () => {
      for (const [k, [x, y]] of pontas.entries()) {
        const bx = x0 + (k + 0.5) * ((Math.max(...xs) - x0) / pontas.length);
        c.strokeStyle = rgba(sombreia(cor, 0.5), 0.5); c.lineWidth = 0.5;
        c.beginPath(); c.moveTo(bx - 0.6, base + 0.6); c.quadraticCurveTo(bx - 0.4, (y + base) / 2, x + 0.3, y + 1.6); c.stroke();
        c.strokeStyle = fio || 'rgba(255,255,250,.45)'; c.lineWidth = 0.45;
        c.beginPath(); c.moveTo(bx - 1.6, base - 0.4); c.quadraticCurveTo(bx - 1.4, (y + base) / 2, x - 0.6, y + 2.4); c.stroke();
      }
    } });
  }
  // Gosma pegajosa: poça verde e brilhante com um morrinho e uma gota pulando
  function itemGosma(c) {
    const g = () => { c.beginPath(); c.moveTo(2.6, 13.2); c.bezierCurveTo(1.4, 9.6, 4.4, 8.4, 6.2, 8.2); c.bezierCurveTo(6.6, 4.2, 9.4, 2.4, 11.6, 3.2); c.bezierCurveTo(14.6, 4.2, 14.8, 7.2, 14.2, 8.4); c.bezierCurveTo(17.2, 8.6, 18.8, 11, 17.6, 13.4); c.bezierCurveTo(13, 15.2, 7, 15.2, 2.6, 13.2); c.closePath(); };
    volume(c, g, '#7fd04e', [1.4, 2.4, 17.6, 12.6], { lw: 1.4, luz: 0.5, textura: () => {
      c.fillStyle = 'rgba(40,110,30,.35)'; for (const [x, y, r] of [[13.4, 11.6, 1.4], [6, 12, 1], [10.6, 9.4, 0.8]]) { circ(c, x, y, r); c.fill(); }
      c.strokeStyle = 'rgba(230,255,200,.7)'; c.lineWidth = 0.5; for (const [x, y, r] of [[5.4, 10.6, 0.9], [15.4, 10.8, 0.7], [12.4, 6.4, 0.6]]) { circ(c, x, y, r); c.stroke(); }
    } });
    reflexo(c, 9.4, 5.8, 1.7, 0.95, -0.5, 0.85); reflexo(c, 14.4, 10.4, 0.7, 0.4, -0.3, 0.75);
    volume(c, () => circ(c, 17, 4.4, 1.3), '#8fd662', [15.7, 3.1, 2.6, 2.6], { lw: 0.9, brilho: 0, baixo: 0, luz: 0.6 });
    c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, 16.6, 3.9, 0.4); c.fill();
  }
  // Chifre pequeno de marfim, com anéis e a base quebrada
  function itemChifre(c) {
    const h = () => { c.beginPath(); c.moveTo(3.2, 15.6); c.quadraticCurveTo(4.6, 6, 16.8, 2.4); c.quadraticCurveTo(10.6, 7.6, 9.6, 17.2); c.quadraticCurveTo(6.2, 18.4, 3.2, 15.6); c.closePath(); };
    volume(c, h, '#efe2c4', [3.2, 2.4, 13.6, 15.6], { lw: 1.4, luz: 0.3, textura: () => {
      c.fillStyle = 'rgba(150,100,50,.35)'; ell(c, 6.4, 16.4, 4.6, 3); c.fill();
      for (const [a, b] of [[[4, 12.6], [9.8, 13.8]], [[5, 9.6], [10.4, 10.6]], [[6.8, 7], [11.6, 7.8]], [[9.6, 4.9], [13.4, 5.6]]]) {
        c.strokeStyle = 'rgba(130,90,50,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.9, b[0], b[1]); c.stroke();
        c.strokeStyle = 'rgba(255,252,240,.6)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(a[0], a[1] - 0.6); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.3, b[0], b[1] - 0.6); c.stroke();
      }
    } });
    c.save(); c.translate(6.4, 16.5); c.rotate(0.22);
    ell(c, 0, 0, 3.2, 1.2); c.fillStyle = '#d8c09a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
    ell(c, 0.2, 0, 1.6, 0.55); c.strokeStyle = 'rgba(140,100,60,.6)'; c.lineWidth = 0.4; c.stroke();
    c.restore();
  }
  // Esporo saltitante: bolinha com pintas, achatada do pulo, e o rastro de pontinhos de onde veio
  function itemEsporo(c) {
    for (const [x, y, r] of [[2.2, 9.6, 0.75], [3, 6, 0.6], [4.8, 3.2, 0.5]]) { circ(c, x, y, r); pinta(c, '#e2c27e', 0.5); }
    volume(c, () => ell(c, 10.4, 11, 6.4, 5.6), '#e2c27e', [4, 5.4, 12.8, 11.2], { lw: 1.4, luz: 0.4, textura: () => {
      for (const [x, y, r] of [[7.8, 9.2, 1.3], [12.8, 8, 1], [13.2, 12.8, 1.4], [8.2, 13.6, 0.9], [10.8, 10.8, 0.7]]) {
        c.fillStyle = '#a9824a'; circ(c, x, y, r); c.fill(); c.fillStyle = 'rgba(255,240,200,.6)'; circ(c, x - r * 0.3, y - r * 0.35, r * 0.4); c.fill();
      }
    } });
  }
  // Casca de besouro: as duas asas duras, verdes e metálicas, com a costura no meio
  function itemCasca(c) {
    const casca = () => { c.beginPath(); c.moveTo(11, 2.8); c.bezierCurveTo(19.4, 2.8, 21, 10.6, 18.4, 14.2); c.quadraticCurveTo(15.2, 17, 11, 16.8); c.quadraticCurveTo(6.8, 17, 3.6, 14.2); c.bezierCurveTo(1, 10.6, 2.6, 2.8, 11, 2.8); c.closePath(); };
    volume(c, casca, '#3fa58c', [2, 2.8, 18, 14], { lw: 1.4, luz: 0.5, sombra: 0.5, textura: () => {
      c.fillStyle = '#2c7a68'; ell(c, 11, 3.4, 4.6, 1.8); c.fill();
      c.strokeStyle = 'rgba(190,255,235,.55)'; c.lineWidth = 1.3; c.beginPath(); c.arc(9.6, 11, 6, 3.5, 4.5); c.stroke(); c.beginPath(); c.arc(16.4, 11, 4, 3.9, 4.6); c.stroke();
      c.fillStyle = 'rgba(20,60,50,.45)'; for (const [x, y] of [[6, 8.6], [7.4, 11.6], [5.4, 12.2], [15.4, 8], [16.4, 11.4], [14.2, 13]]) { circ(c, x, y, 0.45); c.fill(); }
    } });
    c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(11, 4.6); c.lineTo(11, 16.6); c.stroke();
    c.strokeStyle = 'rgba(200,255,240,.5)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(11.7, 5.2); c.lineTo(11.7, 15.6); c.stroke();
  }
  // Ferrão de vespa: a ponta listrada do corpo da vespa, com o ferrão preto e afiado saindo dela
  function itemFerrao(c) {
    c.save(); c.translate(11.4, 8.6); c.rotate(0.78); c.scale(0.9, 0.9);
    const f = () => { c.beginPath(); c.moveTo(-1.7, 2); c.quadraticCurveTo(-0.7, 7, 0, 13.4); c.quadraticCurveTo(0.7, 7, 1.7, 2); c.closePath(); };
    volume(c, f, '#3a2a22', [-1.7, 2, 3.4, 11.4], { lw: 1.2, luz: 0.55, brilho: 0.6 });
    const corpo = () => { c.beginPath(); c.moveTo(-5, -5.4); c.quadraticCurveTo(-5.6, 1.4, 0, 3.6); c.quadraticCurveTo(5.6, 1.4, 5, -5.4); c.quadraticCurveTo(0, -7.2, -5, -5.4); c.closePath(); };
    volume(c, corpo, '#f2c230', [-5.4, -6.4, 10.8, 10], { lw: 1.4, luz: 0.45, textura: () => {
      c.fillStyle = '#3a2a22'; c.fillRect(-6, -3.4, 12, 1.7); c.fillRect(-6, 0, 12, 1.5);
    } });
    c.restore();
    estrela4(c, 4.4, 17.2, 1.2, '#ffffff', 0.4);
  }
  // Galho seco com um raminho, uma folha seca e a ponta quebrada
  function itemGalho(c) {
    ramos(c, [
      [() => { c.beginPath(); c.moveTo(2.6, 15.6); c.quadraticCurveTo(10, 11.4, 19.6, 3.8); }, 2.6],
      [() => { c.beginPath(); c.moveTo(10.8, 10.6); c.quadraticCurveTo(11, 6.4, 12.8, 2.8); }, 1.4],
      [() => { c.beginPath(); c.moveTo(15.2, 7.4); c.quadraticCurveTo(18, 7.8, 20.6, 9.6); }, 1.1],
    ], '#9a6a3a', 'rgba(230,200,160,.6)');
    c.strokeStyle = 'rgba(60,35,15,.6)'; c.lineWidth = 0.4;
    for (const [x, y] of [[5.6, 13.6], [8.6, 11.8], [14.4, 7.8], [17.4, 5.6]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.2, y - 0.2); c.stroke(); }
    folhaItem(c, 12.8, 3, 16.6, 0.6, 1.3, '#c8803a', 0.9);
    c.save(); c.translate(2.6, 15.6); c.rotate(-0.5); ell(c, 0, 0, 0.9, 1.4); c.fillStyle = '#e0c090'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.7; c.stroke(); c.restore();
  }
  // Teia: fios em raio e em espiral, brancos com contorno, e uma gota de orvalho
  function itemTeia(c) {
    const n = 8, raio = [9.6, 9, 9.8, 8.6, 9.4, 9.8, 8.8, 9.2];
    const P = (r, i) => { const a = 0.25 + (i / n) * TAU; return [11 + Math.cos(a) * r * (raio[i] / 9.4), 11 + Math.sin(a) * r * (raio[i] / 9.4)]; };
    const fios = () => {
      c.beginPath();
      for (let i = 0; i < n; i++) { const [x, y] = P(9.4, i); c.moveTo(11, 11); c.lineTo(x, y); }
      for (const r of [2.8, 5.4, 8]) {
        const [x0, y0] = P(r, 0); c.moveTo(x0, y0);
        for (let i = 1; i <= n; i++) { const [ax, ay] = P(r, i - 1), [bx, by] = P(r, i % n); c.quadraticCurveTo((ax + bx) / 2 * 0.88 + 11 * 0.12, (ay + by) / 2 * 0.88 + 11 * 0.12, bx, by); }
      }
    };
    fios(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    fios(); c.strokeStyle = '#f4f6fa'; c.lineWidth = 0.7; c.stroke();
    volume(c, () => circ(c, 15.2, 14.6, 1.3), '#a8e0ff', [13.9, 13.3, 2.6, 2.6], { lw: 0.8, brilho: 0, baixo: 0, luz: 0.6 });
    c.fillStyle = '#ffffff'; circ(c, 14.8, 14.1, 0.45); c.fill();
  }
  // Musgo: tufo fofo e úmido com hastes de esporos
  function itemMusgo(c) {
    c.strokeStyle = OUT; c.lineWidth = 1.5;
    const hastes = [[6.4, 8, 5.4, 2.6], [9.6, 7, 10, 1.6], [13.4, 7.6, 14.8, 3]];
    for (const [x0, y0, x1, y1] of hastes) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1 - 0.4, (y0 + y1) / 2, x1, y1); c.stroke(); }
    c.strokeStyle = '#b8903e'; c.lineWidth = 0.6;
    for (const [x0, y0, x1, y1] of hastes) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1 - 0.4, (y0 + y1) / 2, x1, y1); c.stroke(); }
    for (const [, , x, y] of hastes) volume(c, () => ell(c, x, y - 0.4, 0.8, 1.1), '#d8a050', [x - 0.8, y - 1.5, 1.6, 2.2], { lw: 0.6, brilho: 0, baixo: 0 });
    const tufo2 = () => { c.save(); c.translate(10, 10.8); c.scale(1, 0.6); c.beginPath(); nuvem(c, 0, 0, 8.2, 9, 0.35); c.restore(); };
    volume(c, tufo2, '#5d8e3a', [1.8, 5.8, 16.4, 10], { lw: 1.3, luz: 0.45, textura: () => {
      const r = G.rng(44);
      for (let i = 0; i < 18; i++) { c.fillStyle = r() < 0.5 ? 'rgba(200,240,140,.6)' : 'rgba(30,60,20,.4)'; circ(c, 3 + r() * 14, 7 + r() * 8, 0.35 + r() * 0.35); c.fill(); }
    } });
  }
  // Galhada do Cervo: galho de osso com pontas, base com a coroa áspera
  function itemGalhada(c) {
    ramos(c, [
      [() => { c.beginPath(); c.moveTo(4.6, 18.8); c.bezierCurveTo(7, 12.6, 12.4, 8.6, 21.6, 4.6); }, 2.6],
      [() => { c.beginPath(); c.moveTo(7.8, 13.6); c.quadraticCurveTo(4.4, 10.6, 3.6, 6.4); }, 1.8],
      [() => { c.beginPath(); c.moveTo(11.6, 10.2); c.quadraticCurveTo(10.2, 6.4, 10.8, 2.4); }, 1.7],
      [() => { c.beginPath(); c.moveTo(16.2, 7.2); c.quadraticCurveTo(16.4, 4, 18.4, 1.6); }, 1.5],
    ], '#efe3c4', 'rgba(255,255,250,.75)');
    volume(c, () => { c.beginPath(); nuvem(c, 4.4, 19.2, 2.3, 7, 0.2); }, '#c9b08a', [2.1, 16.9, 4.6, 4.6], { lw: 1.1, brilho: 0, baixo: 0 });
  }
  // Placa de pedra: pedaço curvo da couraça do Tatu-Pedra, em faixas
  function itemPlaca(c) {
    const placa = () => { c.beginPath(); c.moveTo(2.4, 7.2); c.quadraticCurveTo(11, 0.6, 19.6, 7.2); c.lineTo(18.6, 14.4); c.quadraticCurveTo(11, 17.6, 3.4, 14.4); c.closePath(); };
    volume(c, placa, '#aba18e', [2.4, 2.4, 17.2, 14.8], { lw: 1.4, luz: 0.35, textura: () => {
      for (const dy of [3, 6]) {
        c.strokeStyle = 'rgba(60,50,40,.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2.6, 7.2 + dy); c.quadraticCurveTo(11, 0.8 + dy, 19.4, 7.2 + dy); c.stroke();
        c.strokeStyle = 'rgba(255,250,235,.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(2.6, 7.9 + dy); c.quadraticCurveTo(11, 1.5 + dy, 19.4, 7.9 + dy); c.stroke();
      }
      const r = G.rng(45);
      for (let i = 0; i < 14; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,50,40,.35)' : 'rgba(255,250,235,.45)'; circ(c, 3.4 + r() * 15, 5 + r() * 10, 0.3 + r() * 0.3); c.fill(); }
    } });
    rachadura(c, [[13.6, 5.2], [14.6, 8], [13.8, 10.6]], 'rgba(45,35,30,.65)', 0.7);
  }
  // Âmbar bruto: resina dourada e transparente com bolhas e um mosquito preso
  function itemAmbar(c) {
    gema(c, {
      pts: [[9, 1.6], [15.2, 5.6], [16.4, 12.4], [12.8, 18.4], [5.4, 18.6], [1.8, 12.2], [3, 5.4]], cor: '#f0a030', r: 1.4, luz: 0.55,
      faces: [[[[9, 1.6], [3, 5.4], [5.4, 9.6], [10.2, 7.4]], 0.32], [[[15.2, 5.6], [16.4, 12.4], [11.8, 11.6], [10.2, 7.4]], -0.15], [[[12.8, 18.4], [5.4, 18.6], [8.4, 14.6], [11.8, 11.6]], -0.2]],
      textura: () => {
        c.fillStyle = radial(c, 8.6, 10.6, 6, [[0, 'rgba(255,240,170,.6)'], [1, 'rgba(255,240,170,0)']]); c.fillRect(0, 0, 18, 20);
        c.strokeStyle = 'rgba(90,40,10,.6)'; c.lineWidth = 0.4; c.fillStyle = 'rgba(90,40,10,.6)';
        ell(c, 9.6, 12.4, 1, 0.55); c.fill();
        c.beginPath(); c.moveTo(9, 12.2); c.lineTo(7.6, 11); c.moveTo(9.2, 12.8); c.lineTo(7.8, 13.6); c.moveTo(10.2, 12.2); c.lineTo(11.4, 11); c.moveTo(10, 12.8); c.lineTo(11.2, 13.8); c.stroke();
        c.fillStyle = 'rgba(255,250,230,.55)'; ell(c, 9.2, 11.6, 1.1, 0.45); c.fill();
        c.strokeStyle = 'rgba(255,250,220,.75)'; c.lineWidth = 0.4; for (const [x, y, r] of [[6, 14.6, 0.7], [12.6, 15.2, 0.5], [12.2, 8.6, 0.6]]) { circ(c, x, y, r); c.stroke(); }
      },
      brilhos: [[6.4, 5.4, 1.3]],
    });
  }
  // Núcleo de pedra: bola de pedra rachada com o cristal azul aceso dentro
  function itemNucleo(c) {
    volume(c, () => circ(c, 10, 10.4, 7.8), '#8a8274', [2.2, 2.6, 15.6, 15.6], { lw: 1.5, luz: 0.35, textura: () => {
      const r = G.rng(46);
      for (let i = 0; i < 12; i++) { c.fillStyle = r() < 0.5 ? 'rgba(40,35,30,.35)' : 'rgba(255,250,235,.4)'; circ(c, 3 + r() * 14, 3.4 + r() * 14, 0.3 + r() * 0.35); c.fill(); }
      c.fillStyle = radial(c, 10.4, 10.6, 6, [[0, 'rgba(200,245,255,.95)'], [0.4, 'rgba(110,210,255,.6)'], [1, 'rgba(60,140,220,0)']]); c.fillRect(2, 2, 16, 16);
      c.strokeStyle = 'rgba(150,235,255,.9)'; c.lineWidth = 0.6;
      for (const pts of [[[10.4, 7], [8.6, 4.6], [9.2, 3]], [[13.4, 11], [16, 12.6], [17.2, 12]], [[9.4, 14], [7.4, 16], [7.8, 17.6]]]) { linhaPts(c, pts)(); c.stroke(); }
    } });
    gema(c, { pts: [[10.4, 6.4], [13.6, 10.2], [10.6, 14.4], [7.4, 10.6]], cor: '#6fd2ff', r: 0.4, lw: 1.1, luz: 0.6,
      faces: [[[[10.4, 6.4], [7.4, 10.6], [10.4, 10.4]], 0.45], [[[13.6, 10.2], [10.6, 14.4], [10.4, 10.4]], -0.25]] });
    estrela4(c, 9.2, 8.6, 1, '#ffffff');
  }
  // Moeda antiga de ouro, um pouco inclinada, com uma coroa em relevo e a borda gasta
  function itemMoeda(c) {
    ell(c, 9, 10, 7.4, 6.9); c.fillStyle = '#a8761c'; c.fill(); contorno(c, () => ell(c, 9, 10, 7.4, 6.9), 1.4);
    const face = () => ell(c, 9, 8.9, 7.2, 6.8);
    volume(c, face, '#ecc24a', [1.8, 2.1, 14.4, 13.6], { lw: 1.3, luz: 0.5, textura: () => {
      c.strokeStyle = 'rgba(140,90,20,.55)'; c.lineWidth = 0.7; ell(c, 9, 8.9, 5.4, 5.1); c.stroke();
      c.strokeStyle = 'rgba(255,245,200,.6)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(9, 9.4, 5.4, 5.1, 0, 0.1, Math.PI - 0.1); c.stroke();
      c.fillStyle = 'rgba(140,90,20,.5)'; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; circ(c, 9 + Math.cos(a) * 6.3, 8.9 + Math.sin(a) * 5.95, 0.32); c.fill(); }
      const cr = () => poli(c, [[6, 10.8], [5.6, 6.8], [7.4, 8.4], [9, 5.8], [10.6, 8.4], [12.4, 6.8], [12, 10.8]]);
      cr(); c.fillStyle = '#d29c2a'; c.fill(); c.strokeStyle = 'rgba(110,70,10,.7)'; c.lineWidth = 0.5; c.stroke();
      c.strokeStyle = 'rgba(255,245,200,.75)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(5.9, 7.4); c.lineTo(6.2, 10.4); c.moveTo(7.6, 8.8); c.lineTo(9, 6.6); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(3.6, 6.4); c.lineTo(6, 3.6); c.lineTo(7.2, 4); c.lineTo(4.6, 7.4); c.closePath(); c.fill();
    } });
  }
  // Asa de morcego: membrana roxa entre os ossos dos dedos, com a garrinha no punho
  function itemAsaMorcego(c) {
    const pulso = [4.4, 5.4], dedos = [[22.6, 3.6], [21, 11.4], [14.8, 17.4], [6.8, 16.8]];
    const membrana = () => {
      c.beginPath(); c.moveTo(pulso[0], pulso[1]); c.quadraticCurveTo(13, 1.4, dedos[0][0], dedos[0][1]);
      c.quadraticCurveTo(18, 7.6, dedos[1][0], dedos[1][1]); c.quadraticCurveTo(16.4, 12.6, dedos[2][0], dedos[2][1]);
      c.quadraticCurveTo(11.2, 13.6, dedos[3][0], dedos[3][1]); c.quadraticCurveTo(4.6, 12, pulso[0], pulso[1]); c.closePath();
    };
    volume(c, membrana, '#6a587a', [4.4, 1.4, 18.2, 16], { lw: 1.3, luz: 0.4, textura: () => {
      c.fillStyle = 'rgba(200,170,220,.25)'; c.beginPath(); c.moveTo(pulso[0], pulso[1]); c.lineTo(dedos[0][0], dedos[0][1]); c.lineTo(dedos[1][0], dedos[1][1]); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(40,25,50,.4)'; c.lineWidth = 0.4;
      for (const [a, b] of [[[9, 6], [12, 9.6]], [[14, 6.8], [16.4, 9.8]], [[8.4, 9.6], [9.6, 13]]]) { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0] + 1, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); }
    } });
    for (const [x, y] of dedos) {
      c.beginPath(); c.moveTo(pulso[0], pulso[1]); c.lineTo(x, y);
      c.strokeStyle = '#2e2238'; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = '#a090b0'; c.lineWidth = 0.45; c.stroke();
    }
    volume(c, () => circ(c, pulso[0], pulso[1], 1.6), '#7a6a8a', [2.8, 3.8, 3.2, 3.2], { lw: 1, brilho: 0, baixo: 0 });
    c.beginPath(); c.moveTo(3.6, 4.4); c.quadraticCurveTo(2.2, 2.6, 3.4, 1.4); c.quadraticCurveTo(3.4, 2.8, 4.8, 3.8); c.closePath(); pinta(c, '#f4ecd8', 0.7);
  }
  // Candeia apagada: lamparina de ferro do mineiro, pendurada no gancho, com fumacinha
  function itemCandeia(c) {
    c.strokeStyle = 'rgba(200,200,210,.75)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(19, 10.6); c.quadraticCurveTo(17.6, 8.4, 19.2, 6.6); c.quadraticCurveTo(20.6, 4.8, 19.2, 2.8); c.stroke();
    ramos(c, [[() => { c.beginPath(); c.moveTo(10.4, 11.4); c.lineTo(10.4, 4.6); c.quadraticCurveTo(10.4, 1.6, 7.8, 1.8); c.quadraticCurveTo(6.2, 2.2, 6.8, 3.8); }, 1]], '#7a8494', 'rgba(230,235,245,.6)');
    const corpo = () => { c.beginPath(); c.moveTo(3.4, 14.8); c.quadraticCurveTo(4, 20.6, 10.4, 20.4); c.quadraticCurveTo(15.6, 20, 19.8, 12.8); c.quadraticCurveTo(15, 12.4, 13.8, 11.4); c.quadraticCurveTo(7.6, 10.4, 3.4, 14.8); c.closePath(); };
    volume(c, corpo, '#7f8fa0', [3.4, 10.4, 16.4, 10], { lw: 1.5, luz: 0.45, textura: () => {
      c.fillStyle = 'rgba(160,90,50,.55)'; for (const [x, y, r] of [[6.6, 17.6, 1.2], [12.6, 18.4, 0.9], [9, 19.6, 0.7]]) { circ(c, x, y, r); c.fill(); }
      c.strokeStyle = 'rgba(30,35,45,.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(4, 16.4); c.quadraticCurveTo(10, 18.4, 16.6, 15.2); c.stroke();
    } });
    ell(c, 9.4, 13, 3.8, 1.1); c.fillStyle = '#2a2420'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#1e1814'; c.beginPath(); c.moveTo(18.6, 12.6); c.quadraticCurveTo(19.6, 10.6, 19, 10.2); c.quadraticCurveTo(20.6, 11.4, 19.8, 12.8); c.closePath(); c.fill();
  }
  // Fragmento de cristal: três pontas azuis saindo de uma pedra, com brilho
  function itemFragCristal(c) {
    aura(c, 11, 13, 11, '#9fe0ff', 0.4);
    cristal(c, 6, 21.6, 4.6, 11, -0.45, '#bfeaff', 1.2);
    cristal(c, 16.6, 21.6, 4.6, 10, 0.5, '#8fd0f4', 1.2);
    cristal(c, 11.2, 21.8, 7, 19, 0.06, '#9fe0ff', 1.4);
    volume(c, () => poliR(c, [[3.4, 23.4], [5.4, 20.6], [9.6, 19.8], [14.6, 20], [18, 20.8], [19.6, 23.4]], 0.8), '#6e627c', [3.4, 19.8, 16.2, 3.6], { lw: 1.2, brilho: 0.6, baixo: 0 });
    estrela4(c, 15.4, 4.6, 1.6, '#ffffff', 0.4); estrela4(c, 4, 9.6, 1.1, '#ffffff');
  }
  // Luz de vaga-lume: bolinha verde que brilha sozinha
  function itemLuzVagalume(c) {
    aura(c, 10, 10, 9.8, '#d8ff70', 0.6);
    circ(c, 10, 10, 4.8); c.fillStyle = radial(c, 9, 8.8, 5.4, [[0, '#ffffe8'], [0.45, '#e8ff90'], [1, '#88c838']]); c.fill();
    c.strokeStyle = '#4a7a22'; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = '#ffffff'; ell(c, 8.4, 8, 1.4, 0.9); c.fill();
    estrela4(c, 16.4, 4.4, 1.3, '#ffffe0'); estrela4(c, 3.8, 15, 1, '#ffffe0'); estrela4(c, 16.2, 15.6, 0.8, '#ffffe0');
  }
  // Juba de quimera: tufo grosso, dourado, com um raio pequeno (cheira a trovão)
  function itemJuba(c) {
    tufoPelo(c, [[3.6, 7.6], [6.6, 2.4], [10.4, 1.2], [14.4, 2.2], [18.4, 4.6], [20.4, 9.2]], 15.6, '#d8863a', 'rgba(255,230,150,.6)');
    poli(c, [[16.6, 0.4], [14.6, 4], [16.4, 4], [15, 7.4], [18.6, 3], [16.8, 3], [18.2, 0.4]]); pinta(c, '#fff070', 0.7);
  }
  // Palha encantada: feixe de palha amarrado com fita roxa, com fios que se mexem e brilhinhos
  function itemPalha(c) {
    const fios = [];
    for (let k = -4; k <= 4; k++) {
      const topo = [11 + k * 2, 2.6 + Math.abs(k) * 0.7], baixo = [11 + k * 0.9, 19.2 - Math.abs(k) * 0.3];
      fios.push([() => { c.beginPath(); c.moveTo(baixo[0], baixo[1]); c.quadraticCurveTo(11 + k * 0.5, 12, topo[0] + (k % 2 ? 0.8 : -0.6), topo[1]); }, 0.95]);
    }
    ramos(c, fios, '#e8c860', 'rgba(255,250,210,.7)');
    c.strokeStyle = 'rgba(150,110,30,.6)'; c.lineWidth = 0.4;
    for (let k = -3; k <= 3; k += 2) { c.beginPath(); c.moveTo(11 + k * 0.9, 18.6); c.quadraticCurveTo(11 + k * 0.5, 12, 11 + k * 2 + 0.4, 3.4 + Math.abs(k) * 0.7); c.stroke(); }
    rr(c, 6.6, 10.6, 8.8, 2.8, 1.2); pinta(c, '#7a5a9a', 1.1);
    for (const [s, x] of [[-1, 6.8], [1, 15.2]]) { c.beginPath(); c.moveTo(x, 12); c.quadraticCurveTo(x + s * 3.4, 9.4, x + s * 3, 13.4); c.closePath(); pinta(c, '#9a7abe', 0.9); }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(7.4, 11.1, 7, 0.6);
    estrela4(c, 19.4, 4, 1.4, '#e8d0ff', 0.4); estrela4(c, 2.6, 7.6, 1.1, '#e8d0ff', 0.4); estrela4(c, 18.6, 16.4, 0.9, '#ffffff');
  }
  // Pó de estrela: pedacinho de estrela cadente, chanfrado, com pó brilhando em volta
  function itemPoEstrela(c) {
    aura(c, 11, 11, 10.5, '#ffe48a', 0.5);
    const pts = [], cx = 11, cy = 11.6;
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 3.4 : 8; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    poliR(c, pts, 0.7); c.fillStyle = '#ffd84a'; c.fill();
    for (let k = 0; k < 10; k++) {
      const a = pts[k], b = pts[(k + 1) % 10], ang = Math.atan2((a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cx);
      const luz = Math.cos(ang + 2.4);
      poli(c, [[cx, cy], a, b]); c.fillStyle = luz > 0 ? `rgba(255,252,230,${0.2 + luz * 0.5})` : `rgba(160,90,10,${-luz * 0.35})`; c.fill();
    }
    contorno(c, () => poliR(c, pts, 0.7), 1.3);
    c.fillStyle = '#fff8d8';
    for (const [x, y, r] of [[3.2, 18.6, 0.6], [5.4, 20.4, 0.45], [18.6, 19.4, 0.55], [20.2, 7.6, 0.45], [2, 6, 0.4]]) { circ(c, x, y, r); c.fill(); }
    estrela4(c, 18.4, 3.2, 1.5, '#ffffff', 0.4); estrela4(c, 3.4, 13.6, 1, '#ffffff');
  }
  // Lágrima da Fonte: gota de luz azul com um brilho dourado dentro
  function itemLagrima(c) {
    aura(c, 10, 14, 10, '#8fe0ff', 0.5);
    const gota = () => { c.beginPath(); c.moveTo(10, 1.8); c.bezierCurveTo(13, 7.4, 17, 11.4, 16.6, 15.8); c.bezierCurveTo(16.2, 20.4, 13.2, 22.6, 10, 22.6); c.bezierCurveTo(6.8, 22.6, 3.8, 20.4, 3.4, 15.8); c.bezierCurveTo(3, 11.4, 7, 7.4, 10, 1.8); c.closePath(); };
    gota(); c.fillStyle = radial(c, 8.4, 14.6, 10, [[0, '#ffffff'], [0.35, '#c8f4ff'], [1, '#3aa0e0']]); c.fill();
    dentro(c, gota, () => { c.fillStyle = 'rgba(20,80,160,.25)'; ell(c, 12.6, 20, 6, 3.6); c.fill(); });
    borda(c, gota, 0.8, 0.9, 'rgba(255,255,255,.7)', 0.8);
    contorno(c, gota, 1.3);
    reflexo(c, 7.4, 12.6, 1.1, 2.2, 0.3, 0.9);
    estrela4(c, 11.6, 17, 2.2, '#ffe070'); estrela4(c, 15.6, 4.6, 1.2, '#ffffff', 0.4);
  }
  // Pedra celeste: seixo branco e polido com veios de ouro
  function itemPedraCeleste(c) {
    aura(c, 11, 10.4, 10, '#fff2c0', 0.35);
    const pedra = () => poliR(c, [[2.6, 12.8], [4.6, 5.6], [11.6, 2.4], [18.6, 5.4], [19.8, 12], [15.6, 17.4], [7, 17.6]], 3);
    volume(c, pedra, '#f2eee2', [2.6, 2.4, 17.2, 15.2], { lw: 1.4, luz: 0.5, sombra: 0.35, textura: () => {
      for (const pts of [[[5, 8.4], [8.4, 10], [11.4, 9.4], [14, 11.6], [18.6, 11]], [[11.4, 9.4], [12.4, 6], [15, 4.6]], [[8.4, 10], [7.6, 13.6], [9.4, 16.6]]]) {
        linhaPts(c, pts)(); c.strokeStyle = '#c9961e'; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = '#fff0a8'; c.lineWidth = 0.4; c.stroke();
      }
    } });
    reflexo(c, 7.4, 6.4, 1.8, 0.8, -0.5, 0.8);
  }
  // Runa antiga: plaquinha de pedra com um símbolo gravado que brilha lilás
  function itemRuna(c) {
    const lado = () => poliR(c, [[3, 6], [19, 6], [19.4, 19.6], [2.6, 19.6]], 2.2);
    volume(c, lado, '#5a5a72', [2.6, 6, 16.8, 13.6], { lw: 1.4, brilho: 0, baixo: 0.3 });
    const frente = () => poliR(c, [[3, 3], [19, 3], [19.2, 17.2], [2.8, 17.2]], 2.4);
    volume(c, frente, '#7c7c96', [2.8, 3, 16.4, 14.2], { lw: 1.4, luz: 0.35, textura: () => {
      const r = G.rng(47);
      for (let i = 0; i < 10; i++) { c.fillStyle = r() < 0.5 ? 'rgba(30,25,45,.35)' : 'rgba(255,250,240,.35)'; circ(c, 4 + r() * 14, 4 + r() * 12, 0.3 + r() * 0.3); c.fill(); }
      c.fillStyle = radial(c, 11, 10, 7, [[0, 'rgba(216,160,255,.55)'], [1, 'rgba(216,160,255,0)']]); c.fillRect(2, 2, 18, 16);
    } });
    const simbolo = () => { c.beginPath(); c.moveTo(8, 5.6); c.lineTo(8, 14.6); c.lineTo(14, 10); c.lineTo(14, 14.6); c.moveTo(11, 5.6); c.lineTo(15, 7.6); };
    simbolo(); c.strokeStyle = 'rgba(40,20,60,.7)'; c.lineWidth = 2.2; c.stroke();
    simbolo(); c.strokeStyle = '#e2b8ff'; c.lineWidth = 1.1; c.stroke();
    simbolo(); c.strokeStyle = '#ffffff'; c.lineWidth = 0.4; c.stroke();
  }
  // Essência espectral: vidrinho com fumaça fria e uma carinha de fantasma
  function itemEssencia(c) {
    const bulbo = () => circ(c, 10, 15.2, 6.8);
    bulbo(); c.fillStyle = radial(c, 9, 14, 8, [[0, '#9a8ae8'], [1, '#3a3270']]); c.fill();
    dentro(c, bulbo, () => {
      c.strokeStyle = 'rgba(235,230,255,.85)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(5, 19); c.bezierCurveTo(7, 15, 12.6, 20.6, 14.4, 15.6); c.bezierCurveTo(15.6, 12, 10.6, 10.2, 8.4, 12.4); c.stroke();
      c.fillStyle = 'rgba(240,238,255,.9)'; c.beginPath(); c.moveTo(7.6, 18.6); c.bezierCurveTo(6.8, 13, 13.2, 13, 12.4, 18.6); c.quadraticCurveTo(11.4, 17.6, 10, 18.8); c.quadraticCurveTo(8.6, 17.6, 7.6, 18.6); c.closePath(); c.fill();
      c.fillStyle = '#4ad8f0'; circ(c, 9.1, 15.8, 0.7); c.fill(); circ(c, 10.9, 15.8, 0.7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, 7.6, 12.4, 2.6, 1.6); c.fill();
    });
    borda(c, bulbo, -0.9, -0.9, 'rgba(255,255,255,.45)', 0.9);
    contorno(c, bulbo, 1.5);
    reflexo(c, 6.6, 12.6, 0.8, 1.8, 0.4, 0.85);
    const gargalo = () => rr(c, 7.6, 5.6, 4.8, 4.4, 1);
    gargalo(); c.fillStyle = grad(c, 5.6, 10, '#eef2ff', '#b8c0dc'); c.fill(); contorno(c, gargalo, 1.3);
    const rolha = () => rr(c, 7.2, 2.2, 5.6, 3.8, 1.3);
    rolha(); c.fillStyle = grad(c, 2.2, 6, '#b48a5a', '#7a5432'); c.fill(); contorno(c, rolha, 1.3);
  }
  // Fragmento de armadura: pedaço de ombreira escura, quebrado de um lado, com rebites e faixa vermelha
  function itemFragArmadura(c) {
    const placa = () => { c.beginPath(); c.moveTo(3, 7); c.quadraticCurveTo(10, 1.4, 17.4, 4.2); c.lineTo(15.6, 7.4); c.lineTo(18.8, 9.4); c.lineTo(15.8, 12.4); c.lineTo(18.2, 15.4); c.lineTo(13.4, 19.8); c.quadraticCurveTo(6.4, 18.6, 3.6, 14.6); c.quadraticCurveTo(2.2, 10.6, 3, 7); c.closePath(); };
    volume(c, placa, '#6a6a7c', [2.2, 1.4, 16.6, 18.4], { lw: 1.5, luz: 0.5, textura: () => {
      c.strokeStyle = 'rgba(230,232,245,.6)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(4, 7.6); c.quadraticCurveTo(10, 2.8, 16.4, 5.2); c.stroke();
      c.strokeStyle = 'rgba(20,20,30,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(4.2, 9); c.quadraticCurveTo(10, 4.4, 16.2, 6.6); c.stroke();
      c.fillStyle = '#8a2a3a'; c.beginPath(); c.moveTo(3, 13); c.quadraticCurveTo(6, 17.4, 12.8, 18.4); c.lineTo(12.4, 20.4); c.lineTo(2, 20.4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,180,190,.4)'; c.fillRect(2, 14.4, 6, 0.6);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.4; for (const [a, b] of [[[7, 11], [10.4, 9.6]], [[9.4, 13.6], [12.2, 12.2]]]) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      c.fillStyle = 'rgba(150,80,40,.5)'; circ(c, 13.6, 14.6, 1.1); c.fill();
    } });
    for (const [x, y] of [[5.4, 8.2], [9.6, 5.6], [14.4, 5.8]]) volume(c, () => circ(c, x, y, 0.9), '#b8bccc', [x - 0.9, y - 0.9, 1.8, 1.8], { lw: 0.6, brilho: 0, baixo: 0, luz: 0.6 });
  }
  // Presa de âmbar: dente curvo e amarelado, com a raiz mais escura
  function itemPresa(c) {
    const dente = () => { c.beginPath(); c.moveTo(4.4, 3.6); c.quadraticCurveTo(10.2, 1.4, 15.4, 3.8); c.quadraticCurveTo(17.6, 12.4, 13.8, 20.6); c.quadraticCurveTo(11.6, 12.4, 4.4, 3.6); c.closePath(); };
    volume(c, dente, '#f0c060', [4.4, 2, 13.2, 18.6], { lw: 1.4, luz: 0.45, textura: () => {
      c.fillStyle = 'rgba(150,80,20,.45)'; c.beginPath(); c.moveTo(3, 3); c.quadraticCurveTo(10, 0.6, 17, 3); c.lineTo(17, 6.4); c.quadraticCurveTo(10, 4.4, 3, 6.4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,245,210,.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(12.2, 6.6); c.quadraticCurveTo(14.4, 12, 13.6, 17.4); c.stroke();
    } });
    reflexo(c, 11.6, 7.4, 0.5, 1.6, -0.25, 0.8);
  }
  // Ferrão de cristal: espinho transparente e lapidado, pingando veneno verde
  function itemFerraoCristal(c) {
    gema(c, { pts: [[3.6, 19.6], [6.6, 12.4], [12.4, 5.6], [17.4, 1.8], [16, 7.6], [11.8, 13.6], [6.2, 19.8]], cor: '#bfe8ff', r: 0.4, lw: 1.3, luz: 0.55,
      faces: [[[[3.6, 19.6], [6.6, 12.4], [12.4, 5.6], [17.4, 1.8], [9.6, 12.6]], 0.35], [[[17.4, 1.8], [16, 7.6], [11.8, 13.6], [6.2, 19.8], [9.6, 12.6]], -0.18]],
      brilhos: [[10.4, 8.4, 1.2]] });
    c.beginPath(); c.moveTo(4, 19.2); c.quadraticCurveTo(5.2, 21, 4.4, 21.8); c.quadraticCurveTo(3.2, 21.6, 4, 19.2); c.closePath(); pinta(c, '#a8e050', 0.6);
  }
  // Núcleo mineral: bloco de pedra de seis lados, pesado, com o cristal laranja aceso no meio
  function itemNucleoMineral(c) {
    const topo = [[11, 2.4], [18.8, 6.2], [18.8, 8.2], [11, 12], [3.2, 8.2], [3.2, 6.2]];
    volume(c, () => poliR(c, [[3.2, 6.6], [11, 2.6], [18.8, 6.6], [18.8, 15.6], [11, 20.2], [3.2, 15.6]], 0.8), '#8a7a6a', [3.2, 2.6, 15.6, 17.6], { lw: 0, brilho: 0, luz: 0.25, textura: () => {
      poli(c, [[3.2, 6.6], [11, 10.4], [11, 21], [3.2, 16]]); c.fillStyle = 'rgba(255,245,230,.12)'; c.fill();
      poli(c, [[18.8, 6.6], [11, 10.4], [11, 21], [18.8, 16]]); c.fillStyle = 'rgba(31,24,56,.25)'; c.fill();
      poli(c, topo); c.fillStyle = 'rgba(255,245,230,.3)'; c.fill();
      c.fillStyle = radial(c, 11, 11.8, 6, [[0, 'rgba(255,200,90,.85)'], [1, 'rgba(255,170,60,0)']]); c.fillRect(3, 3, 16, 18);
      c.strokeStyle = 'rgba(255,190,90,.9)'; c.lineWidth = 0.55;
      for (const pts of [[[8.6, 13], [6, 14.6], [4.6, 13.8]], [[13.6, 13.6], [16, 15.6]], [[11, 15.4], [10.4, 18.6]]]) { linhaPts(c, pts)(); c.stroke(); }
    } });
    c.strokeStyle = 'rgba(31,24,56,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(3.2, 6.6); c.lineTo(11, 10.4); c.lineTo(18.8, 6.6); c.moveTo(11, 10.4); c.lineTo(11, 20.2); c.stroke();
    contorno(c, () => poliR(c, [[3.2, 6.6], [11, 2.6], [18.8, 6.6], [18.8, 15.6], [11, 20.2], [3.2, 15.6]], 0.8), 1.5);
    gema(c, { pts: [[11, 9.2], [14, 12.4], [11, 15.8], [8, 12.4]], cor: '#ffb040', r: 0.3, lw: 1, luz: 0.6, faces: [[[[11, 9.2], [8, 12.4], [11, 12.4]], 0.45], [[[14, 12.4], [11, 15.8], [11, 12.4]], -0.25]] });
  }
  // Minério com cristais saindo da pedra (Pedra de Refino e Pedra Encantada)
  function minerio(c, rocha2, cristal2, encantada) {
    if (encantada) aura(c, 11, 11, 10.5, '#c890ff', 0.45);
    cristal(c, 13.6, 9.6, 4, 8, 0.45, cristal2, 1.1);
    cristal(c, 9.4, 9.4, 4.6, 9, -0.2, clareia(cristal2, 0.15), 1.2);
    pedregulho(c, { pts: [[2.8, 15.4], [3.6, 10.4], [7.6, 7.6], [13.6, 7.4], [18.6, 9.8], [19.6, 15], [16, 18.4], [6.6, 18.6]], cor: rocha2, semente: encantada ? 49 : 48, lw: 1.4, pintas: 8, r: 1.4,
      topo: [[[4.4, 10.8], [7.8, 8.4], [13.6, 8.2], [17.6, 10.2], [13.4, 11.8], [7.4, 12]]],
      lado: [[[13.4, 11.8], [17.6, 10.2], [18.6, 10.4], [19.4, 15], [16, 18], [13.8, 17]]] });
    cristal(c, 6.4, 13, 3.4, 6, -0.6, cristal2, 1);
    gema(c, { pts: [[11.6, 12.2], [14.2, 13.4], [13.6, 16], [10.6, 16.2], [9.8, 13.8]], cor: cristal2, r: 0.3, lw: 1, luz: 0.6, faces: [[[[11.6, 12.2], [9.8, 13.8], [12, 14.2]], 0.4]] });
    if (encantada) { estrela4(c, 18.4, 3.2, 1.6, '#fff6b0', 0.45); estrela4(c, 3.4, 6.2, 1.1, '#fff6b0', 0.4); estrela4(c, 16.8, 17.4, 1, '#ffffff'); }
    else estrela4(c, 8.6, 3.6, 1.1, '#ffffff');
  }
  // Bolsa do Seu Bento: saco de couro com cordão e um "B" bordado em fio dourado
  function itemBolsa(c) {
    const saco = () => { c.beginPath(); c.moveTo(7.6, 8.6); c.bezierCurveTo(2.4, 11, 1.6, 22.6, 11, 22.6); c.bezierCurveTo(20.4, 22.6, 19.6, 11, 14.4, 8.6); c.closePath(); };
    volume(c, saco, '#8a5a32', [2.2, 8.6, 17.6, 14], { lw: 1.5, luz: 0.35, textura: () => {
      c.strokeStyle = 'rgba(50,25,10,.4)'; c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(8.4, 10); c.quadraticCurveTo(6, 13, 6.6, 17); c.moveTo(13.6, 10); c.quadraticCurveTo(16, 13, 15.4, 17); c.stroke();
      c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = 0.5; c.setLineDash([0.9, 0.8]);
      c.beginPath(); c.moveTo(4.4, 18.4); c.quadraticCurveTo(11, 23.2, 17.6, 18.4); c.stroke(); c.setLineDash([]);
    } });
    const babado = () => { c.beginPath(); c.moveTo(7.6, 9); c.lineTo(6, 4.6); c.quadraticCurveTo(7.4, 5.6, 8.6, 3.8); c.quadraticCurveTo(9.8, 5.2, 11, 3.4); c.quadraticCurveTo(12.2, 5.2, 13.4, 3.8); c.quadraticCurveTo(14.6, 5.6, 16, 4.6); c.lineTo(14.4, 9); c.closePath(); };
    volume(c, babado, '#a8743e', [6, 3.4, 10, 5.6], { lw: 1.3, brilho: 0.7, baixo: 0.15 });
    rr(c, 6.4, 7.8, 9.2, 2.2, 1.1); pinta(c, '#5a3a1e', 1.1);
    traco(c, () => { c.beginPath(); c.moveTo(14, 9.4); c.quadraticCurveTo(17.2, 10.6, 17.6, 14.2); }, 0.7, '#c8a46a');
    traco(c, () => { c.beginPath(); c.moveTo(14.4, 9.6); c.quadraticCurveTo(15.6, 12.4, 14.8, 15.2); }, 0.7, '#c8a46a');
    for (const [x, y] of [[17.6, 14.6], [14.8, 15.6]]) volume(c, () => circ(c, x, y, 0.95), '#c8a46a', [x - 0.95, y - 0.95, 1.9, 1.9], { lw: 0.7, brilho: 0, baixo: 0 });
    const letra = () => {
      c.beginPath(); c.moveTo(8.8, 12.6); c.lineTo(8.8, 19);
      c.moveTo(8.8, 12.6); c.lineTo(11.2, 12.6); c.quadraticCurveTo(13.2, 12.8, 13, 14.5); c.quadraticCurveTo(12.8, 15.7, 11, 15.8); c.lineTo(8.8, 15.8);
      c.moveTo(11, 15.8); c.quadraticCurveTo(13.6, 15.9, 13.4, 17.5); c.quadraticCurveTo(13.2, 19, 11.2, 19); c.lineTo(8.8, 19);
    };
    letra(); c.strokeStyle = '#3a2414'; c.lineWidth = 1.7; c.stroke();
    letra(); c.strokeStyle = '#e8c04a'; c.lineWidth = 0.8; c.stroke();
  }
  // Pedrinha brilhante: seixo azul-claro que pulsa como um coração
  function itemPedraBrilhante(c) {
    aura(c, 10, 10.4, 9.8, '#8fd8ff', 0.55);
    const pedra = () => poliR(c, [[4.4, 12.6], [6, 6.2], [11.6, 4], [16, 8.4], [15.2, 14.4], [9.6, 16.4]], 2.6);
    pedra(); c.fillStyle = radial(c, 9, 9, 8, [[0, '#ffffff'], [0.35, '#bfeeff'], [1, '#4aa0e0']]); c.fill();
    dentro(c, pedra, () => {
      c.fillStyle = 'rgba(255,190,220,.7)'; c.beginPath(); c.moveTo(10.4, 13.2); c.bezierCurveTo(6.6, 10.6, 8, 7.2, 10.4, 9); c.bezierCurveTo(12.8, 7.2, 14.2, 10.6, 10.4, 13.2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(30,80,150,.25)'; ell(c, 12.6, 15, 5, 2.4); c.fill();
    });
    borda(c, pedra, 0.7, 0.8, 'rgba(255,255,255,.7)', 0.7);
    contorno(c, pedra, 1.3);
    estrela4(c, 7.4, 7.4, 1.2, '#ffffff'); estrela4(c, 17, 3.4, 1.3, '#ffffff', 0.4);
  }
  // Lasca do Coração: cristal rosa comprido, com brilho
  function itemLasca(c) {
    aura(c, 10, 13, 10, '#ff8ac8', 0.5);
    gema(c, { pts: [[10, 1.2], [15.6, 8.6], [13.4, 19.6], [10.4, 24.6], [6.6, 18.4], [4.4, 9]], cor: '#e070b8', r: 0.4, lw: 1.4, luz: 0.55,
      faces: [[[[10, 1.2], [4.4, 9], [6.6, 18.4], [9.4, 12.6]], 0.42], [[[10, 1.2], [15.6, 8.6], [13.4, 19.6], [9.4, 12.6]], -0.12], [[[6.6, 18.4], [10.4, 24.6], [13.4, 19.6], [9.4, 12.6]], -0.28]],
      brilhos: [[7.4, 8.6, 1.3], [16.4, 17.6, 1]] });
  }
  // Envelope lacrado (Carta do Tonico, Carta do Colecionador)
  function itemEnvelope(c, papel, lacre, fino) {
    const env = () => rr(c, 1.8, 3, 20.4, 13.4, 1.4);
    volume(c, env, papel, [1.8, 3, 20.4, 13.4], { lw: 1.4, luz: 0.25, sombra: 0.2, baixo: 0.12, textura: () => {
      c.strokeStyle = rgba(sombreia(papel, 0.45), 0.5); c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(1.8, 16.4); c.lineTo(9.6, 10.6); c.moveTo(22.2, 16.4); c.lineTo(14.4, 10.6); c.stroke();
      if (fino) { c.strokeStyle = 'rgba(200,160,60,.8)'; c.lineWidth = 0.5; rr(c, 3, 4.2, 18, 11, 0.8); c.stroke(); }
    } });
    const aba = () => { c.beginPath(); c.moveTo(2.2, 3.4); c.lineTo(12, 11.4); c.lineTo(21.8, 3.4); c.closePath(); };
    aba(); c.fillStyle = grad(c, 3, 11.4, clareia(papel, 0.25), sombreia(papel, 0.08)); c.fill();
    c.strokeStyle = rgba(sombreia(papel, 0.6), 0.75); c.lineWidth = 0.8; c.beginPath(); c.moveTo(2.2, 3.4); c.lineTo(12, 11.4); c.lineTo(21.8, 3.4); c.stroke();
    const selo = () => poliR(c, Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * TAU, r = k % 2 ? 2.4 : 2.9; return [12 + Math.cos(a) * r, 11 + Math.sin(a) * r]; }), 0.6);
    volume(c, selo, lacre, [9.1, 8.1, 5.8, 5.8], { lw: 1, brilho: 0.6, baixo: 0, luz: 0.45 });
    c.strokeStyle = rgba(sombreia(lacre, 0.5), 0.8); c.lineWidth = 0.5; circ(c, 12, 11, 1.6); c.stroke();
    if (fino) { c.strokeStyle = '#ffe070'; c.lineWidth = 0.7; c.beginPath(); c.arc(12.2, 11, 1, 0.8, 5.4); c.stroke(); }
    else estrela4(c, 12, 11, 1.2, rgba(sombreia(lacre, 0.45), 0.85));
    reflexo(c, 10.8, 9.7, 0.6, 0.35, -0.5, 0.75);
  }
  // Bilhete do Colecionador: papel com a ponta dobrada, letra caprichada e a assinatura "C."
  function itemBilhete(c, segundo) {
    const papel = segundo ? '#ece8f2' : '#efe6d2';
    const folha = () => { c.beginPath(); c.moveTo(2.6, 3.6); c.lineTo(15.4, 2.2); c.lineTo(19.8, 6.2); c.lineTo(20.4, 17.4); c.lineTo(3.6, 18.6); c.closePath(); };
    volume(c, folha, papel, [2.6, 2.2, 17.8, 16.4], { lw: 1.4, luz: 0.25, sombra: 0.2, baixo: 0.1, textura: () => {
      c.strokeStyle = '#5a4a7a'; c.lineWidth = 0.55;
      for (const [y, w] of [[6.6, 9.6], [9, 12.2], [11.4, 10.4], [13.8, 6.6]]) { c.beginPath(); c.moveTo(5.2, y + 0.2); for (let x = 5.2; x < 5.2 + w; x += 1.2) c.quadraticCurveTo(x + 0.3, y - 0.5, x + 0.6, y + ((x * 7) % 2 ? 0.1 : -0.1)); c.stroke(); }
    } });
    c.beginPath(); c.moveTo(15.4, 2.2); c.lineTo(15.8, 6.6); c.lineTo(19.8, 6.2); c.closePath(); c.fillStyle = sombreia(papel, 0.15); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
    c.strokeStyle = '#3a2a5a'; c.lineWidth = 0.9; c.beginPath(); c.arc(14.6, 15.2, 1.7, 0.7, 5.4); c.stroke();
    c.fillStyle = '#3a2a5a'; circ(c, 17, 16.6, 0.55); c.fill();
    if (segundo) volume(c, () => circ(c, 6.4, 16.4, 1.8), '#7a4ab0', [4.6, 14.6, 3.6, 3.6], { lw: 0.9, brilho: 0.5, baixo: 0, luz: 0.45 });
  }
  // Pedaço de mapa: pergaminho rasgado com trilha pontilhada, montanhas e o X
  function itemMapa(c) {
    const folha = () => { c.beginPath(); c.moveTo(2, 5); c.lineTo(5, 3.4); c.lineTo(7.6, 4.4); c.lineTo(12, 2); c.lineTo(15.4, 3.6); c.lineTo(20, 5.6); c.lineTo(18.6, 9.6); c.lineTo(20.2, 13); c.lineTo(17.8, 18.2); c.lineTo(13.6, 16.4); c.lineTo(9.4, 17.8); c.lineTo(6.6, 16.2); c.lineTo(3, 17.6); c.lineTo(3.6, 12.2); c.lineTo(1.8, 9); c.closePath(); };
    volume(c, folha, '#e8d5a8', [1.8, 2, 18.4, 16.2], { lw: 1.4, luz: 0.25, sombra: 0.25, baixo: 0.12, textura: () => {
      c.fillStyle = 'rgba(160,110,50,.25)'; ell(c, 15.6, 13.4, 3.4, 2.2); c.fill(); ell(c, 4.6, 6.6, 2, 1.4); c.fill();
      c.strokeStyle = '#8a5a3a'; c.lineWidth = 0.6;
      for (const [x, y] of [[6, 9.4], [9, 8.6]]) { c.beginPath(); c.moveTo(x - 1.8, y + 1.4); c.lineTo(x, y - 1.4); c.lineTo(x + 1.8, y + 1.4); c.stroke(); }
      c.setLineDash([1.1, 0.9]); c.lineWidth = 0.75; c.strokeStyle = '#a0603a';
      c.beginPath(); c.moveTo(4.6, 14.6); c.quadraticCurveTo(9, 15.4, 11, 12.2); c.quadraticCurveTo(12.6, 9.6, 15.4, 8.6); c.stroke(); c.setLineDash([]);
    } });
    c.strokeStyle = '#c0302a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(14.4, 6.2); c.lineTo(17.4, 9.2); c.moveTo(17.4, 6.2); c.lineTo(14.4, 9.2); c.stroke();
  }
  // Brasão do cavaleiro: escudinho de prata amassado, com a fonte gravada, ferrugem e o brilho vermelho
  function itemBrasao(c) {
    const escudo = () => { c.beginPath(); c.moveTo(3.4, 3.4); c.quadraticCurveTo(11, 1.2, 18.6, 3.4); c.lineTo(18.6, 11.4); c.quadraticCurveTo(18.4, 18.6, 11, 22.6); c.quadraticCurveTo(3.6, 18.6, 3.4, 11.4); c.closePath(); };
    volume(c, escudo, '#c4c8d4', [3.4, 1.2, 15.2, 21.4], { lw: 1.5, luz: 0.5, textura: () => {
      c.strokeStyle = 'rgba(80,85,100,.55)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(5, 4.8); c.quadraticCurveTo(11, 3, 17, 4.8); c.lineTo(17, 11.4); c.quadraticCurveTo(16.8, 17.4, 11, 20.8); c.quadraticCurveTo(5.2, 17.4, 5, 11.4); c.closePath(); c.stroke();
      c.strokeStyle = 'rgba(60,65,85,.75)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(7.2, 13.6); c.quadraticCurveTo(11, 16.6, 14.8, 13.6); c.moveTo(11, 14.4); c.lineTo(11, 8.6); c.moveTo(11, 8.8); c.quadraticCurveTo(8.4, 7.4, 7.6, 10.4); c.moveTo(11, 8.8); c.quadraticCurveTo(13.6, 7.4, 14.4, 10.4); c.stroke();
      c.fillStyle = 'rgba(150,80,40,.55)'; for (const [x, y, r] of [[15.4, 15.4, 1.6], [6.2, 6.4, 1.1], [13.6, 18, 0.9]]) { circ(c, x, y, r); c.fill(); }
      c.fillStyle = 'rgba(40,45,60,.3)'; ell(c, 14.4, 7, 1.8, 1.2); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; ell(c, 14.8, 7.6, 1.4, 0.5); c.fill();
    } });
    aura(c, 11, 17.2, 4.4, '#ff3a3a', 0.65);
    volume(c, () => circ(c, 11, 17.2, 1.4), '#e03a3a', [9.6, 15.8, 2.8, 2.8], { lw: 0.8, brilho: 0, baixo: 0, luz: 0.6 });
    c.fillStyle = '#ffffff'; circ(c, 10.6, 16.7, 0.4); c.fill();
  }
  // Pena de retorno: pena branca com brilho azul e um redemoinho de magia em volta do canhão
  function itemPenaRetorno(c) {
    aura(c, 11.6, 11.4, 11, '#9fd0ff', 0.5);
    const anel = (a0, a1) => { c.beginPath(); c.ellipse(6.4, 20.4, 4.4, 1.5, -0.25, a0, a1); c.strokeStyle = 'rgba(42,29,21,.8)'; c.lineWidth = 1.9; c.stroke(); c.strokeStyle = '#9fd4ff'; c.lineWidth = 0.9; c.stroke(); };
    anel(Math.PI, TAU);
    penaItem(c, 5.2, 22.4, 0.5, 21.6, { cor: '#fbfaf4', base: '#cfe0f4', raque: '#7fb8e8' });
    anel(0, Math.PI);
    estrela4(c, 18.8, 5.6, 1.5, '#ffe070', 0.45); estrela4(c, 2.8, 11.6, 1.1, '#ffffff', 0.4); estrela4(c, 17.6, 19.6, 0.9, '#ffffff');
  }
  // Penas que caem dos monstros
  function itemPenaNegra(c) { penaItem(c, 4.6, 19.8, 0.72, 20.4, { cor: '#3c3c56', base: '#22222c', raque: '#a0a0c0', brilho: '#7a8aff' }); }
  function itemPenaCoruja(c) { penaItem(c, 4.6, 19.8, 0.72, 20, { cor: '#7a6a9a', base: '#4a3e66', raque: '#e0d8f0', listras: 4, corListra: 'rgba(50,40,75,.7)' }); }
  function itemPenaHarpia(c) { penaItem(c, 4.2, 20.4, 0.68, 21.4, { cor: '#6ab0e8', base: '#2e6ab8', raque: '#eef8ff', wl: 4, wr: 3.2 }); }
  // Pelos: cinza do Lobo da Campina e prateado (com brilho de lua) do Lobo da Lua
  function itemPelo(c) { tufoPelo(c, [[2.8, 8.4], [6.4, 3], [10.6, 1.6], [14.8, 2.4], [19.2, 5.2]], 12.8, '#9a9da7'); }
  function itemPeloPrateado(c) {
    aura(c, 11, 8, 10, '#e0e8ff', 0.4);
    tufoPelo(c, [[2.6, 7.6], [6.2, 2.6], [10.6, 1.2], [15, 2.2], [19.4, 4.8]], 12.8, '#c4cee8', 'rgba(255,255,255,.85)');
    estrela4(c, 18.8, 11.6, 1.2, '#ffffff', 0.4); estrela4(c, 3.6, 2.4, 0.9, '#ffffff');
  }
  // ---------- v0.20.5: prédios do Lote 4 (templo, muro, torre e fonte) ----------
  // Cada um tem o seu desenho, escolhido por PREDIOS[...].estilo; as casas continuam no desenhaPredio.
  // P3(x, y, z): x vai de 0 a w (desce para a direita), y de 0 a h (desce para a esquerda) e z é a altura.
  // As faces que aparecem são a da esquerda (y = h, na luz) e a da direita (x = w, na sombra).
  function desenhaEstilo(c, p, md) {
    ({ templo: desenhaTemplo, muro: desenhaMuro, torre: desenhaTorre, fonte: desenhaFonte })[p.estilo](c, p, md);
  }
  const isoP3 = (md) => (x, y, z = 0) => [md.T[0] + (x - y) * 32, md.T[1] + (x + y) * 16 - z];
  // Ponto numa parede que vai de A a B no chão: s de 0 a 1 ao longo dela, z para cima
  const naParede = (A, B, s, z) => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s - z];
  const pedaco = (c, A, B, s0, s1, z0, z1) => poli(c, [naParede(A, B, s0, z1), naParede(A, B, s1, z1), naParede(A, B, s1, z0), naParede(A, B, s0, z0)]);
  const linhaParede = (c, A, B, s0, z0, s1, z1) => { c.beginPath(); c.moveTo(...naParede(A, B, s0, z0)); c.lineTo(...naParede(A, B, s1, z1)); c.stroke(); };
  // Degradê de cima para baixo numa parede inclinada: as linhas de mesma cor seguem a parede, não a horizontal
  function gradParede(c, A, B, s, zt, zb, corTopo, corBase) {
    const dx = B[0] - A[0], dy = B[1] - A[1], k = ((zt - zb) * dx) / (dx * dx + dy * dy), [x0, y0] = naParede(A, B, s, zt);
    const g = c.createLinearGradient(x0, y0, x0 - dy * k, y0 + dx * k);
    g.addColorStop(0, corTopo); g.addColorStop(1, corBase);
    return g;
  }
  function sombraPredio(c, md) {
    const { T, R, B, L } = md;
    c.fillStyle = 'rgba(0,0,0,.18)'; poli(c, [[T[0], T[1] + 3], [R[0] + 5, R[1] + 3], [B[0], B[1] + 6], [L[0] - 5, L[1] + 3]]); c.fill();
  }
  // Escuro perto do chão (o canto entre a parede e o chão recebe menos luz)
  function rodape(c, A, B, z) {
    for (let i = 0; i < 4; i++) { pedaco(c, A, B, 0, 1, (z * i) / 4, (z * (i + 1)) / 4); c.fillStyle = `rgba(40,25,20,${0.16 - i * 0.04})`; c.fill(); }
  }
  // Caixa em perspectiva no espaço do prédio: faces da esquerda (y = y1), da direita (x = x1) e de cima
  function blocoIso(c, P3, [x0, x1], [y0, y1], [z0, z1], cores, lw = 1.2, enfeite) {
    const Lb = P3(x0, y1), Bb = P3(x1, y1), Rb = P3(x1, y0);
    const esq = () => pedaco(c, Lb, Bb, 0, 1, z0, z1);
    const dir = () => pedaco(c, Bb, Rb, 0, 1, z0, z1);
    const topo = () => poli(c, [P3(x0, y0, z1), P3(x1, y0, z1), P3(x1, y1, z1), P3(x0, y1, z1)]);
    esq(); c.fillStyle = gradParede(c, Lb, Bb, 0, z1, z0, cores[0], sombreia(cores[0], 0.12)); c.fill();
    dir(); c.fillStyle = gradParede(c, Bb, Rb, 0, z1, z0, cores[1], sombreia(cores[1], 0.16)); c.fill();
    topo(); c.fillStyle = cores[2]; c.fill();
    if (enfeite) enfeite({ esq, dir, topo });
    if (z1 - z0 > 2) {
      c.strokeStyle = 'rgba(255,252,238,.45)'; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(...P3(x0, y1, z1 - 0.9)); c.lineTo(...P3(x1, y1, z1 - 0.9)); c.lineTo(...P3(x1, y0, z1 - 0.9)); c.stroke();
    }
    if (lw) for (const f of [esq, dir, topo]) contorno(c, f, lw);
  }
  // Blocos de pedra numa parede (A→B no chão, de z0 a z1): fiadas desencontradas, cada bloco com o seu tom, luz
  // no alto e sombra embaixo. o.n: blocos por fiada; o.hf: altura da fiada. O padrão se repete igual em cada
  // parede, e as duas metades do bloco cortado na ponta têm o mesmo tom e o mesmo degradê: muros lado a lado
  // continuam sem emenda.
  function blocosPedra(c, A, B, z0, z1, cor, o = {}) {
    const n = o.n ?? 3, rnd = G.rng(o.semente ?? 7), tons = [];
    for (let i = 0; i < 97; i++) tons.push(rnd() - 0.5);
    const fiadas = Math.max(1, Math.round((z1 - z0) / (o.hf ?? 6.4))), hf = (z1 - z0) / fiadas;
    const js = 0.42 / Math.hypot(B[0] - A[0], B[1] - A[1]), jz = 0.42, vr = o.variacao ?? 0.09;
    pedaco(c, A, B, 0, 1, z0, z1); c.fillStyle = o.junta || sombreia(cor, 0.34); c.fill();
    for (let f = 0; f < fiadas; f++) {
      const za = z0 + f * hf, zb = za + hf, des = (f % 2) * 0.5;
      for (let i = -1; i < n; i++) {
        const v0 = (i + des) / n, s0 = Math.max(0, v0), s1 = Math.min(1, (i + 1 + des) / n);
        if (s1 - s0 < 0.01) continue;
        const t = tons[(f * 13 + ((i + n) % n) * 5) % 97];
        const base = t < 0 ? sombreia(cor, -t * vr * 2) : clareia(cor, t * vr * 2);
        const e0 = s0 > 0 ? js : 0, e1 = s1 < 1 ? js : 0; // só há junta onde o bloco termina de verdade
        pedaco(c, A, B, s0 + e0, s1 - e1, za + jz, zb - jz);
        c.fillStyle = gradParede(c, A, B, v0, zb, za, clareia(base, 0.1), sombreia(base, 0.07)); c.fill();
        c.lineWidth = 0.7;
        c.strokeStyle = 'rgba(255,250,235,.38)'; linhaParede(c, A, B, s0 + e0 * 1.5, zb - jz - 0.35, s1 - e1 * 1.5, zb - jz - 0.35);
        c.strokeStyle = 'rgba(31,24,56,.22)'; linhaParede(c, A, B, s0 + e0 * 1.5, za + jz + 0.3, s1 - e1 * 1.5, za + jz + 0.3);
      }
    }
  }
  // Ouro com luz no alto à esquerda (enfeites do templo e da torre)
  const DOURADO = '#e8c04a';
  function dourar(c, caminho, caixa, lw = 1) { volume(c, caminho, DOURADO, caixa, { lw, luz: 0.5, sombra: 0.42, brilho: 0, baixo: 0 }); }
  // Sol de raios pontudos; com duas cores, os raios alternam de cor e de tamanho
  function solRaios(c, x, y, r0, r1, n, cores, lw) {
    const ab = (Math.PI / n) * 0.62;
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU - Math.PI / 2, alt2 = i % 2 && cores[1], rp = alt2 ? r1 * 0.78 : r1;
      poli(c, [[x + Math.cos(an - ab) * r0, y + Math.sin(an - ab) * r0], [x + Math.cos(an) * rp, y + Math.sin(an) * rp], [x + Math.cos(an + ab) * r0, y + Math.sin(an + ab) * r0]]);
      c.fillStyle = alt2 ? cores[1] : cores[0]; c.fill();
      if (lw) { c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); }
    }
  }

  // Muro (1×1). PREDIOS.muro é o pedaço solto das Ruínas Celestes: pedra gasta, rachaduras, um bloco caído,
  // musgo, trepadeira e ameias quebradas, com contorno em volta. muroX e muroY são os trechos da muralha de
  // Valdora ao longo de x e de y: a face comprida e o passadiço não têm contorno nas pontas e as ameias ficam
  // inteiras dentro da casa, então os pedaços enfileirados viram uma muralha só, sem emenda. A ponta curta é
  // contornada por dentro: some atrás do pedaço seguinte e só aparece no fim da fileira.
  function desenhaMuro(c, p, md) {
    const P3 = isoP3(md), a = p.alt, za = a - 2.6, lado = p.lado, ruina = !lado;
    sombraPredio(c, md);
    const L = P3(0, 1), B = P3(1, 1), R = P3(1, 0);
    const Tu = P3(0, 0, a), Ru = P3(1, 0, a), Bu = P3(1, 1, a), Lu = P3(0, 1, a);
    for (const [A, Q, cor, sem, comprida] of [[L, B, p.parede, 3, lado !== 'y'], [B, R, p.paredeS, 5, lado !== 'x']]) {
      const face = () => pedaco(c, A, Q, 0, 1, 0, a);
      dentro(c, face, () => {
        blocosPedra(c, A, Q, 0, za, ruina ? sombreia(cor, 0.05) : cor, { n: 3, hf: 5.9, semente: sem, variacao: ruina ? 0.17 : 0.09 });
        pedaco(c, A, Q, 0, 1, za, a); c.fillStyle = clareia(cor, 0.16); c.fill();
        c.strokeStyle = 'rgba(31,24,56,.35)'; c.lineWidth = 0.8; linhaParede(c, A, Q, 0, za, 1, za);
        c.strokeStyle = 'rgba(255,250,235,.5)'; linhaParede(c, A, Q, 0, a - 0.6, 1, a - 0.6);
        if (ruina) estragos(c, A, Q, cor, A === L);
        rodape(c, A, Q, 7);
        if (lado && !comprida) contorno(c, face, 3.2);
      });
      if (ruina) contorno(c, face, 2);
    }
    // passadiço de lajes; nos trechos da muralha, sem degradê de uma ponta à outra (a emenda ia aparecer)
    const topo = () => poli(c, [Tu, Ru, Bu, Lu]);
    topo(); c.fillStyle = ruina ? grad(c, Tu[1], Bu[1], clareia(p.telhado, 0.04), sombreia(p.telhado, 0.12)) : p.telhado; c.fill();
    dentro(c, topo, () => {
      const P = (u, v) => (lado === 'y' ? P3(v, u, a) : P3(u, v, a)); // u corre ao longo do trecho
      const rnd = G.rng(17);
      for (let fila = 0; fila < 3; fila++) {
        for (const [u0, u1] of fila % 2 ? [[0, 0.5], [0.5, 1]] : [[0, 0.25], [0.25, 0.75], [0.75, 1]]) {
          poli(c, [P(u0, fila / 3), P(u1, fila / 3), P(u1, (fila + 1) / 3), P(u0, (fila + 1) / 3)]);
          c.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '60,50,40'},${(0.05 + rnd() * 0.07).toFixed(3)})`; c.fill();
        }
      }
      c.strokeStyle = 'rgba(60,50,40,.32)'; c.lineWidth = 0.8;
      for (const v of [1 / 3, 2 / 3]) { c.beginPath(); c.moveTo(...P(0, v)); c.lineTo(...P(1, v)); c.stroke(); }
      for (let fila = 0; fila < 3; fila++) {
        for (const u of fila % 2 ? [0.5, 1] : [0.25, 0.75]) { c.lineWidth = u === 1 ? 1.6 : 0.8; c.beginPath(); c.moveTo(...P(u, fila / 3)); c.lineTo(...P(u, (fila + 1) / 3)); c.stroke(); }
      }
      if (ruina) {
        rachadura(c, [P(0.2, 0.3), P(0.38, 0.42), P(0.46, 0.66), P(0.62, 0.74)], sombreia(p.telhado, 0.55), 0.9);
        for (const [u, v] of [[0.7, 0.35], [0.3, 0.72]]) {
          const q = P(u, v);
          pedregulho(c, { cor: '#a9a294', pts: [[q[0] - 2.6, q[1]], [q[0] - 1, q[1] - 1.8], [q[0] + 2, q[1] - 1.2], [q[0] + 2.6, q[1] + 0.8], [q[0], q[1] + 1.6]], r: 0.8, lw: 1, pintas: 1 });
        }
      }
    });
    if (ruina) contorno(c, topo, 1.6);
    else {
      // só as beiradas compridas: a de baixo e a de cima da face comprida e a de trás do passadiço
      const [A, Q] = lado === 'x' ? [L, B] : [B, R];
      c.strokeStyle = OUT; c.lineWidth = 2;
      linhaParede(c, A, Q, 0, 0, 1, 0); linhaParede(c, A, Q, 0, a, 1, a);
      c.beginPath(); c.moveTo(...Tu); c.lineTo(...(lado === 'x' ? Ru : Lu)); c.stroke();
    }
    // ameias, de trás para a frente
    const d = 0.22, ha = 7, cores = [clareia(p.parede, 0.06), p.paredeS, clareia(p.telhado, 0.14)];
    const ameias = [];
    if (lado) {
      for (const t of [0.1, 0.6]) {
        for (const v of [0, 1 - d]) ameias.push(lado === 'x' ? [[t, t + 0.3], [v, v + d], ha] : [[v, v + d], [t, t + 0.3], ha]);
      }
    } else ameias.push([[0.12, 0.38], [1 - d, 1], ha], [[0.62, 0.88], [1 - d, 1], 3.2], [[1 - d, 1], [0.12, 0.38], 2.2]);
    ameias.sort((u, v) => u[0][0] + u[1][0] - (v[0][0] + v[1][0]));
    for (const [xs, ys, hh] of ameias) {
      blocoIso(c, P3, xs, ys, [a, a + hh], ruina ? cores.map((k) => sombreia(k, 0.05)) : cores, 1.3, ({ esq, dir }) => {
        if (hh < ha) return;
        c.strokeStyle = 'rgba(31,24,56,.3)'; c.lineWidth = 0.7;
        for (const f of [esq, dir]) dentro(c, f, () => { c.beginPath(); c.moveTo(...P3(xs[0], ys[1], a + 3.4)); c.lineTo(...P3(xs[1], ys[1], a + 3.4)); c.lineTo(...P3(xs[1], ys[0], a + 3.4)); c.stroke(); });
      });
      if (ruina && hh < ha) { // topo quebrado: uma lasca mais escura
        const q = P3((xs[0] + xs[1]) / 2, (ys[0] + ys[1]) / 2, a + hh);
        c.fillStyle = 'rgba(31,24,56,.25)'; poli(c, [[q[0] - 3, q[1] + 0.4], [q[0] - 0.6, q[1] - 0.8], [q[0] + 2.2, q[1] + 0.6], [q[0] + 0.2, q[1] + 1.6]]); c.fill();
      }
    }
    if (!ruina) return;
    musgo(c, ...P3(0.25, 0.89, a + 7.2), 2.2, 1.1);
    musgo(c, ...P3(0.5, 0.55, a), 2.8, 1.3);
    // tufos de grama em cima e no pé
    for (const [x, y, z] of [[0.82, 0.3, a], [0.15, 0.45, a], [0.08, 1.04, 0], [1.03, 0.12, 0]]) {
      const [gx, gy] = P3(x, y, z);
      c.strokeStyle = '#4f8a3a'; c.lineWidth = 0.9;
      for (const [dx, dy] of [[-1.6, -2.6], [0, -3.4], [1.4, -2.4], [2.6, -1.6]]) { c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + dx * 0.4, gy + dy * 0.6, gx + dx, gy + dy); c.stroke(); }
    }
    // pedras que caíram, no pé do muro
    for (const [x, y, r] of [[0.55, 1.12, 2.4], [0.78, 1.1, 1.6], [1.12, 0.32, 2]]) {
      const [gx, gy] = P3(x, y);
      pedregulho(c, { cor: '#aaa396', pts: [[gx - r * 1.3, gy], [gx - r * 0.5, gy - r], [gx + r, gy - r * 0.8], [gx + r * 1.3, gy + r * 0.2], [gx + r * 0.2, gy + r * 0.7]], r: 0.9, lw: 1.1, pintas: 1 });
    }
  }
  // Estragos do muro das ruínas numa face: um bloco que caiu, manchas de umidade, rachadura e trepadeira
  function estragos(c, A, Q, cor, esquerda) {
    const len = Math.hypot(Q[0] - A[0], Q[1] - A[1]), sb = esquerda ? 0.36 : 0.52, zb = esquerda ? 17.7 : 11.8, ds = 11.9 / len / 2;
    // buraco do bloco que caiu: fundo escuro; a beirada de baixo pega luz e a de cima faz sombra
    pedaco(c, A, Q, sb - ds, sb + ds, zb, zb + 5.9); c.fillStyle = sombreia(cor, 0.62); c.fill();
    pedaco(c, A, Q, sb - ds, sb + ds, zb, zb + 1.2); c.fillStyle = sombreia(cor, 0.12); c.fill();
    pedaco(c, A, Q, sb - ds, sb + ds, zb + 4.2, zb + 5.9); c.fillStyle = 'rgba(20,14,30,.5)'; c.fill();
    c.strokeStyle = 'rgba(31,24,56,.6)'; c.lineWidth = 0.8; pedaco(c, A, Q, sb - ds, sb + ds, zb, zb + 5.9); c.stroke();
    // manchas de umidade escorrendo do alto
    for (const [s, w2] of esquerda ? [[0.18, 0.07], [0.74, 0.05]] : [[0.3, 0.06]]) {
      c.fillStyle = gradParede(c, A, Q, s, 36, 14, 'rgba(60,70,50,.28)', 'rgba(60,70,50,0)');
      pedaco(c, A, Q, s - w2, s + w2, 14, 36); c.fill();
    }
    const pt = (s, z) => naParede(A, Q, s, z);
    if (esquerda) rachadura(c, [pt(0.62, 35), pt(0.66, 29), pt(0.6, 24), pt(0.68, 17), pt(0.64, 11)], sombreia(cor, 0.62), 1);
    else rachadura(c, [pt(0.22, 35), pt(0.18, 27), pt(0.26, 21), pt(0.2, 14)], sombreia(cor, 0.62), 1);
    if (!esquerda) return;
    // trepadeira pendurada da beirada de cima (só na face da luz)
    for (const [s, comp] of [[0.12, 20], [0.84, 13]]) {
      const pts = [];
      for (let z = 37; z > 37 - comp; z -= 2.4) pts.push(pt(s + Math.sin(z * 0.55) * 0.025, z));
      c.strokeStyle = '#3f6e2e'; c.lineWidth = 1; linhaPts(c, pts)(); c.stroke();
      pts.forEach(([x, y], i) => {
        c.fillStyle = i % 3 ? '#5f9a44' : '#7cb85a'; ell(c, x + (i % 2 ? 1.6 : -1.6), y, 1.5, 1); c.fill();
        c.strokeStyle = 'rgba(30,50,20,.6)'; c.lineWidth = 0.5; c.stroke();
      });
    }
  }

  // Torre da muralha (1×1): blocos de pedra nas mesmas fiadas do muro, cantoneiras claras nas quinas, seteira
  // em cruz acima do passadiço, faixa de pedra e mísulas embaixo do beiral, telhado de telhas e uma bandeirola
  // azul de Valdora no alto.
  function desenhaTorre(c, p, md) {
    const P3 = isoP3(md), a = p.alt, zf = 47.2; // 8 fiadas de 5,9 (as mesmas do muro)
    sombraPredio(c, md);
    const L = P3(0, 1), B = P3(1, 1), R = P3(1, 0);
    for (const [A, Q, cor, sem] of [[L, B, p.parede, 9], [B, R, p.paredeS, 13]]) {
      const face = () => pedaco(c, A, Q, 0, 1, 0, a);
      const len = Math.hypot(Q[0] - A[0], Q[1] - A[1]);
      dentro(c, face, () => {
        blocosPedra(c, A, Q, 0, zf, cor, { n: 3, hf: 5.9, semente: sem });
        // cantoneiras: blocos claros, um comprido e um curto, alternando nas duas quinas
        for (let f = 0; f < 8; f++) {
          const z0 = f * 5.9, comp = (f % 2 ? 6.5 : 10.5) / len;
          for (const [s0, s1] of [[0, comp], [1 - comp, 1]]) {
            pedaco(c, A, Q, s0, s1, z0 + 0.42, z0 + 5.48); c.fillStyle = gradParede(c, A, Q, s0, z0 + 5.48, z0 + 0.42, clareia(cor, 0.26), clareia(cor, 0.12)); c.fill();
            c.strokeStyle = 'rgba(31,24,56,.35)'; c.lineWidth = 0.7; c.stroke();
            c.strokeStyle = 'rgba(255,250,235,.55)'; linhaParede(c, A, Q, s0 + 0.01, z0 + 5.1, s1 - 0.01, z0 + 5.1);
          }
        }
        // faixa de pedra e mísulas embaixo do beiral
        pedaco(c, A, Q, 0, 1, zf, zf + 2.2); c.fillStyle = clareia(cor, 0.24); c.fill();
        c.strokeStyle = 'rgba(31,24,56,.42)'; c.lineWidth = 0.8; linhaParede(c, A, Q, 0, zf, 1, zf);
        c.strokeStyle = 'rgba(255,250,235,.55)'; linhaParede(c, A, Q, 0, zf + 1.8, 1, zf + 1.8);
        pedaco(c, A, Q, 0, 1, zf + 2.2, a); c.fillStyle = sombreia(cor, 0.3); c.fill();
        for (let k = 0; k < 4; k++) {
          const s = (k + 0.5) / 4, dm = 2.4 / len;
          pedaco(c, A, Q, s - dm, s + dm, zf + 2.2, a - 0.6); c.fillStyle = gradParede(c, A, Q, s - dm, a - 0.6, zf + 2.2, clareia(cor, 0.18), sombreia(cor, 0.08)); c.fill();
          c.strokeStyle = 'rgba(31,24,56,.5)'; c.lineWidth = 0.7; c.stroke();
          pedaco(c, A, Q, s - dm, s + dm, zf + 2.2, zf + 3.6); c.fillStyle = 'rgba(31,24,56,.25)'; c.fill();
        }
        // seteira em cruz, acima do passadiço do muro, com moldura de pedra clara
        const dv = 1.1 / len, dh = 3.2 / len, mol = 1 / len;
        const vaos = [[0.5 - dv, 0.5 + dv, 37.6, 45.8], [0.5 - dh, 0.5 + dh, 41.2, 42.6]];
        for (const [s0, s1, z0, z1] of vaos) {
          pedaco(c, A, Q, s0 - mol, s1 + mol, z0 - 1, z1 + 1); c.fillStyle = clareia(cor, 0.26); c.fill();
          c.strokeStyle = 'rgba(31,24,56,.42)'; c.lineWidth = 0.7; c.stroke();
        }
        for (const [s0, s1, z0, z1] of vaos) { pedaco(c, A, Q, s0, s1, z0, z1); c.fillStyle = '#1e1622'; c.fill(); }
        rodape(c, A, Q, 8);
      });
      contorno(c, face, 2);
    }
    const Tu = P3(0, 0, a), Ru = P3(1, 0, a), Bu = P3(1, 1, a), Lu = P3(0, 1, a);
    const { ap } = telhadoQuatroAguas(c, p, Tu, Ru, Bu, Lu);
    // mastro com a bandeirola azul de Valdora (borda dourada) e a bola de ouro na ponta
    const [mx, my] = ap, tm = my - 16;
    traco(c, linhaPts(c, [[mx, my - 1], [mx, tm]]), 1.2, '#5a4636', 'rgba(255,240,220,.4)');
    const bandeira = () => { c.beginPath(); c.moveTo(mx + 0.6, tm + 1.2); c.bezierCurveTo(mx + 5, tm - 0.4, mx + 9, tm + 3.4, mx + 14.6, tm + 2.6); c.bezierCurveTo(mx + 10.6, tm + 5, mx + 6, tm + 4.2, mx + 0.6, tm + 7.4); c.closePath(); };
    volume(c, bandeira, '#3f6ab0', [mx, tm, 14.6, 7.4], { lw: 1.1, luz: 0.35, baixo: 0, brilho: 0.8, textura: () => {
      c.strokeStyle = DOURADO; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(mx + 1.2, tm + 6.4); c.bezierCurveTo(mx + 6, tm + 3.4, mx + 10.4, tm + 4.2, mx + 13.4, tm + 3); c.stroke();
      c.strokeStyle = 'rgba(20,30,70,.35)'; c.beginPath(); c.moveTo(mx + 6.4, tm + 1.4); c.quadraticCurveTo(mx + 7.6, tm + 3.4, mx + 7, tm + 5.4); c.stroke();
    } });
    dourar(c, () => circ(c, mx, tm - 0.6, 1.5), [mx - 1.5, tm - 2.1, 3, 3], 0.9);
  }

  // Templo (7×6): base de mármore em dois degraus com escada na frente, colunata em volta, a parede de dentro
  // na sombra do pórtico com a porta dupla e vitrais, estandartes azuis, entablamento com friso dourado e
  // rosetas, frontão com o sol entre ramos de louro e telhado de ouro de duas águas com acrotérios.
  function desenhaTemplo(c, p, md) {
    const P3 = isoP3(md), a = p.alt, w = p.w, h = p.h;
    // base, entablamento, recuo das colunas e da parede de dentro, raio da coluna
    const ZB = 6, ZA = 44, IC = 0.12, IN = 0.42, RC = 3.7;
    const M = p.parede, MS = p.paredeS;
    const passoE = (w - 2 * IC) / 7, passoD = (h - 2 * IC) / 6;
    sombraPredio(c, md);
    const lajes = (x0, x1, y0, y1, z) => ({ esq, dir }) => {
      c.strokeStyle = 'rgba(90,80,64,.3)'; c.lineWidth = 0.7;
      dentro(c, esq, () => { for (let x = x0 + 0.5; x < x1; x += 0.5) { c.beginPath(); c.moveTo(...P3(x, y1, z)); c.lineTo(...P3(x, y1, 0)); c.stroke(); } });
      dentro(c, dir, () => { for (let y = y0 + 0.5; y < y1; y += 0.5) { c.beginPath(); c.moveTo(...P3(x1, y, z)); c.lineTo(...P3(x1, y, 0)); c.stroke(); } });
    };
    blocoIso(c, P3, [0, w], [0, h], [0, 3], [clareia(M, 0.04), sombreia(MS, 0.06), M], 1.6, lajes(0, w, 0, h, 3));
    blocoIso(c, P3, [0.05, w - 0.05], [0.05, h - 0.05], [3, ZB], [M, MS, clareia(M, 0.04)], 1.4, lajes(0.05, w - 0.05, 0.05, h - 0.05, ZB));
    // chão do pórtico: na sombra do telhado, mais escuro junto da parede de dentro, com lajes
    const chao = () => poli(c, [P3(0.05, 0.05, ZB), P3(w - 0.05, 0.05, ZB), P3(w - 0.05, h - 0.05, ZB), P3(0.05, h - 0.05, ZB)]);
    dentro(c, chao, () => {
      c.fillStyle = 'rgba(70,60,90,.2)'; chao(); c.fill();
      c.fillStyle = 'rgba(50,40,70,.14)';
      poli(c, [P3(0, h - IN, ZB), P3(w - IN, h - IN, ZB), P3(w - IN, 0, ZB), P3(w - IN + 0.16, 0, ZB), P3(w - IN + 0.16, h - IN + 0.16, ZB), P3(0, h - IN + 0.16, ZB)]); c.fill();
      c.strokeStyle = 'rgba(90,80,64,.28)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(...P3(0, h - 0.27, ZB)); c.lineTo(...P3(w - 0.27, h - 0.27, ZB)); c.lineTo(...P3(w - 0.27, 0, ZB)); c.stroke();
      for (let x = 0.5; x < w - 0.3; x += 0.5) { c.beginPath(); c.moveTo(...P3(x, h - IN, ZB)); c.lineTo(...P3(x, h, ZB)); c.stroke(); }
      for (let y = 0.5; y < h - 0.3; y += 0.5) { c.beginPath(); c.moveTo(...P3(w - IN, y, ZB)); c.lineTo(...P3(w, y, ZB)); c.stroke(); }
    });
    // escada da frente, no vão do meio da colunata
    const xe = IC + 3.5 * passoE;
    for (const [z0, z1, fr] of [[0, 2, 0.36], [2, 4, 0.24], [4, ZB, 0.12]]) {
      blocoIso(c, P3, [xe - 0.44, xe + 0.44], [h - 0.05, h + fr], [z0, z1], [clareia(M, 0.06), MS, clareia(M, 0.1)], 1.1);
    }
    // parede de dentro (a cela), na sombra do pórtico; só uns 25 de altura aparecem embaixo do entablamento
    const Lc = P3(IN, h - IN), Bc = P3(w - IN, h - IN), Rc = P3(w - IN, IN);
    for (const [A, Q, cor, sem] of [[Lc, Bc, M, 21], [Bc, Rc, MS, 23]]) {
      const face = () => pedaco(c, A, Q, 0, 1, ZB, ZA);
      dentro(c, face, () => {
        blocosPedra(c, A, Q, ZB, ZA, cor, { n: Math.round(Math.hypot(Q[0] - A[0], Q[1] - A[1]) / 16), hf: 5.2, semente: sem, variacao: 0.05, junta: sombreia(cor, 0.16) });
        c.fillStyle = gradParede(c, A, Q, 0, 31, ZB, 'rgba(40,30,60,.52)', 'rgba(40,30,60,.1)');
        pedaco(c, A, Q, 0, 1, ZB, ZA); c.fill();
      });
      contorno(c, face, 1.4);
    }
    // arco numa parede: retângulo de s0 a s1 até zc e meia elipse de altura ra em cima
    const arcoParede = (A, Q, s0, s1, z0, zc, ra) => {
      c.beginPath(); c.moveTo(...naParede(A, Q, s0, z0));
      for (let i = 0; i <= 12; i++) { const an = Math.PI * (1 - i / 12); c.lineTo(...naParede(A, Q, (s0 + s1) / 2 + (Math.cos(an) * (s1 - s0)) / 2, zc + Math.sin(an) * ra)); }
      c.lineTo(...naParede(A, Q, s1, z0)); c.closePath();
    };
    // vitrais em arco na parede da direita, um em cada vão entre as colunas
    {
      const len = Math.hypot(Rc[0] - Bc[0], Rc[1] - Bc[1]), ds = 3.9 / len, mol = 1.1 / len, z0 = ZB + 3.5, zc = ZB + 12.5, ra = 4;
      for (let k = 1; k < 6; k++) {
        const s = (h - IN - (IC + (k + 0.5) * passoD - (IN - IC))) / (h - 2 * IN);
        arcoParede(Bc, Rc, s - ds - mol, s + ds + mol, z0 - 1, zc, ra + 1.1); c.fillStyle = clareia(MS, 0.06); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
        const jan = () => arcoParede(Bc, Rc, s - ds, s + ds, z0, zc, ra);
        jan(); c.fillStyle = gradParede(c, Bc, Rc, s, zc + ra, z0, '#33509c', '#6a8ad8'); c.fill();
        dentro(c, jan, () => {
          const vid = ['#e8c04a', '#d0607a', '#5fb0e0', '#9a70d0'];
          for (let i = 0; i < 6; i++) {
            const zz = z0 + 1.6 + (i % 3) * 3.4, ss = s + (i < 3 ? -ds * 0.5 : ds * 0.5), dd = ds * 0.42;
            c.fillStyle = rgba(vid[(i + k) % 4], 0.9);
            poli(c, [naParede(Bc, Rc, ss, zz + 1.2), naParede(Bc, Rc, ss + dd, zz), naParede(Bc, Rc, ss, zz - 1.2), naParede(Bc, Rc, ss - dd, zz)]); c.fill();
          }
          const q = naParede(Bc, Rc, s, zc + 1.4);
          c.fillStyle = rgba(DOURADO, 0.9); circ(c, q[0], q[1], 1.1); c.fill();
          c.strokeStyle = 'rgba(40,36,48,.75)'; c.lineWidth = 0.55;
          linhaParede(c, Bc, Rc, s, z0, s, zc);
          for (const zz of [z0 + 3.2, z0 + 6.4]) linhaParede(c, Bc, Rc, s - ds, zz, s + ds, zz);
          c.fillStyle = 'rgba(255,255,255,.3)'; pedaco(c, Bc, Rc, s - ds, s - ds * 0.45, z0 + 0.8, zc); c.fill();
        });
        contorno(c, jan, 0.9);
      }
    }
    // porta dupla em arco, com moldura de mármore, cravos e argolas de ouro e a pedra-chave
    {
      const len = Math.hypot(Bc[0] - Lc[0], Bc[1] - Lc[1]), xp = xe - (IN - IC), sp = (xp - IN) / (w - 2 * IN);
      const ds = 7.6 / len, mol = 1.8 / len, zc = ZB + 12, ra = 6;
      arcoParede(Lc, Bc, sp - ds - mol, sp + ds + mol, ZB, zc, ra + 1.6); c.fillStyle = clareia(M, 0.12); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      const folha = () => arcoParede(Lc, Bc, sp - ds, sp + ds, ZB, zc, ra);
      folha(); c.fillStyle = gradParede(c, Lc, Bc, sp, zc + ra, ZB, '#7a5530', '#4a2e16'); c.fill();
      dentro(c, folha, () => {
        c.strokeStyle = 'rgba(30,15,5,.6)'; c.lineWidth = 0.9; linhaParede(c, Lc, Bc, sp, ZB, sp, zc + ra);
        c.strokeStyle = 'rgba(30,15,5,.3)'; c.lineWidth = 0.6;
        for (const f of [-0.5, 0.5]) linhaParede(c, Lc, Bc, sp + ds * f, ZB, sp + ds * f, zc + ra);
        c.fillStyle = DOURADO;
        for (const f of [-0.75, -0.25, 0.25, 0.75]) for (const zz of [ZB + 2.6, ZB + 8.4, ZB + 14.2]) { const q = naParede(Lc, Bc, sp + ds * f, zz); circ(c, q[0], q[1], 0.5); c.fill(); }
        c.fillStyle = 'rgba(30,15,5,.4)'; pedaco(c, Lc, Bc, sp - ds, sp + ds, ZB, ZB + 1.4); c.fill();
      });
      contorno(c, folha, 1.2);
      for (const f of [-0.2, 0.2]) { const q = naParede(Lc, Bc, sp + ds * f, ZB + 7.6); c.strokeStyle = OUT; c.lineWidth = 1.5; circ(c, q[0], q[1], 1.2); c.stroke(); c.strokeStyle = DOURADO; c.lineWidth = 0.8; c.stroke(); }
      const k0 = naParede(Lc, Bc, sp, zc + ra + 1.6);
      dourar(c, () => poli(c, [[k0[0] - 1.6, k0[1] - 1.6], [k0[0] + 1.6, k0[1] - 0.8], [k0[0] + 1.2, k0[1] + 1.6], [k0[0] - 1.2, k0[1] + 0.8]]), [k0[0] - 1.6, k0[1] - 1.6, 3.2, 3.2], 0.8);
    }
    // estandartes azuis com o sol, entre as colunas dos dois lados da escada
    for (const k of [2, 4]) {
      const xm = IC + (k + 0.5) * passoE, yb = h - IC - 0.02, hw = 0.16, z0 = ZA, z1 = ZB + 13;
      const pano = () => poli(c, [P3(xm - hw, yb, z0), P3(xm + hw, yb, z0), P3(xm + hw, yb, z1 + 2.4), P3(xm, yb, z1), P3(xm - hw, yb, z1 + 2.4)]);
      const q0 = P3(xm - hw, yb, z0), q1 = P3(xm + hw, yb, z1);
      volume(c, pano, '#3f6ab0', [q0[0], q0[1], q1[0] - q0[0], q1[1] - q0[1]], { lw: 1.1, luz: 0.3, baixo: 0.15, brilho: 0, textura: () => {
        c.strokeStyle = DOURADO; c.lineWidth = 0.8;
        for (const dx of [-hw + 0.035, hw - 0.035]) { c.beginPath(); c.moveTo(...P3(xm + dx, yb, z0)); c.lineTo(...P3(xm + dx, yb, z1 + 2.5)); c.stroke(); }
        const sm = P3(xm, yb, ZB + 24);
        solRaios(c, sm[0], sm[1], 2.1, 3.9, 8, [DOURADO], 0);
        c.fillStyle = DOURADO; circ(c, sm[0], sm[1], 2.1); c.fill();
        c.fillStyle = 'rgba(160,110,20,.6)'; circ(c, sm[0] + 0.3, sm[1] + 0.3, 1); c.fill();
      } });
    }
    // colunas, de trás para a frente; as da frente fazem sombra no chão do pórtico
    const cols = [];
    for (let k = 0; k <= 7; k++) cols.push([IC + k * passoE, h - IC]);
    for (let k = 0; k < 6; k++) cols.push([w - IC, IC + k * passoD]);
    cols.sort((u, v) => u[0] + u[1] - (v[0] + v[1]));
    for (const [x, y] of cols) {
      if (y < h - 0.5 || x > w - 0.5) continue;
      const b0 = P3(x, y, ZB); c.fillStyle = 'rgba(40,30,60,.2)';
      poli(c, [[b0[0] + 2, b0[1] - 1.6], [b0[0] + 13, b0[1] + 3.6], [b0[0] + 11, b0[1] + 5.6], [b0[0] - 1, b0[1] + 1.6]]); c.fill();
    }
    const desce = 2 * IC * 16; // o entablamento fica na beirada: o capitel desce para aparecer inteiro embaixo dele
    for (const [x, y] of cols) {
      const [cx, yb] = P3(x, y, ZB), yt = P3(x, y, ZA)[1] + desce, cor = y > h - 0.5 ? M : MS;
      for (const [y0, rd, hh] of [[yb, RC + 1.5, 1.5], [yb - 1.5, RC + 0.8, 1.2]]) {
        const disco = () => { c.beginPath(); c.ellipse(cx, y0 - hh, rd, rd * 0.42, 0, Math.PI, 0); c.lineTo(cx + rd, y0); c.ellipse(cx, y0, rd, rd * 0.42, 0, 0, Math.PI); c.closePath(); };
        disco(); c.fillStyle = gradX(c, cx - rd, cx + rd, [[0, sombreia(cor, 0.06)], [0.3, clareia(cor, 0.5)], [1, sombreia(cor, 0.32)]]); c.fill(); contorno(c, disco, 1.1);
      }
      const fuste = () => cilindro(c, cx, yt + 4.4, yb - 2.7, RC);
      dentro(c, fuste, () => marmore(c, cx, yt + 4.4, yb - 2.7, RC, cor, true));
      contorno(c, fuste, 1.2);
      const equino = () => { c.beginPath(); c.moveTo(cx - RC, yt + 4.6); c.quadraticCurveTo(cx - RC - 2.2, yt + 2.6, cx - RC - 2.4, yt + 1.6); c.lineTo(cx + RC + 2.4, yt + 1.6); c.quadraticCurveTo(cx + RC + 2.2, yt + 2.6, cx + RC, yt + 4.6); c.closePath(); };
      equino(); c.fillStyle = gradX(c, cx - RC - 2.4, cx + RC + 2.4, [[0, sombreia(cor, 0.05)], [0.3, clareia(cor, 0.5)], [1, sombreia(cor, 0.3)]]); c.fill(); contorno(c, equino, 1);
      c.strokeStyle = DOURADO; c.lineWidth = 0.9; c.beginPath(); c.moveTo(cx - RC + 0.4, yt + 4.2); c.lineTo(cx + RC - 0.4, yt + 4.2); c.stroke();
      const abaco = () => rr(c, cx - RC - 2.8, yt - 0.2, RC * 2 + 5.6, 2, 0.5);
      abaco(); c.fillStyle = clareia(cor, 0.25); c.fill(); contorno(c, abaco, 1);
    }
    // entablamento: arquitrave em duas faixas, filete de ouro e friso com uma roseta em cima de cada coluna
    const L = P3(0, h), B = P3(w, h), R = P3(w, 0);
    const rosetasE = [1, 2, 3, 4, 5, 6].map((k) => (2 * IC + k * passoE) / w), rosetasD = [0, 1, 2, 3, 4, 5].map((k) => (h - 2 * IC - k * passoD) / h);
    for (const [A, Q, cor, ss] of [[L, B, M, rosetasE], [B, R, MS, rosetasD]]) {
      const face = () => pedaco(c, A, Q, 0, 1, ZA, a);
      dentro(c, face, () => {
        pedaco(c, A, Q, 0, 1, ZA, a); c.fillStyle = gradParede(c, A, Q, 0, a, ZA, clareia(cor, 0.06), sombreia(cor, 0.04)); c.fill();
        pedaco(c, A, Q, 0, 1, ZA, ZA + 3.6); c.fillStyle = clareia(cor, 0.1); c.fill();
        c.strokeStyle = 'rgba(90,80,64,.35)'; c.lineWidth = 0.6; linhaParede(c, A, Q, 0, ZA + 1.8, 1, ZA + 1.8);
        pedaco(c, A, Q, 0, 1, ZA + 3.6, ZA + 4.7); c.fillStyle = DOURADO; c.fill();
        c.strokeStyle = 'rgba(120,80,20,.6)'; c.lineWidth = 0.5; linhaParede(c, A, Q, 0, ZA + 3.6, 1, ZA + 3.6);
        c.strokeStyle = 'rgba(255,245,200,.7)'; linhaParede(c, A, Q, 0, ZA + 4.5, 1, ZA + 4.5);
        for (const s of ss) {
          if (s < 0.02 || s > 0.98) continue;
          const q = naParede(A, Q, s, ZA + 6.6);
          dourar(c, () => circ(c, q[0], q[1], 1.6), [q[0] - 1.6, q[1] - 1.6, 3.2, 3.2], 0.7);
          c.fillStyle = '#a07a20'; circ(c, q[0] + 0.2, q[1] + 0.2, 0.5); c.fill();
        }
        c.fillStyle = 'rgba(31,24,56,.18)'; pedaco(c, A, Q, 0, 1, ZA, ZA + 0.9); c.fill();
      });
      contorno(c, face, 1.6);
    }
    // frontão em cima da escada e telhado de ouro de duas águas, com a cumeeira de trás para a frente
    const zr = a + p.altT, e1 = 0.1, e2 = 0.12, cai = (p.altT * e1) / (w / 2);
    const cT = P3(w / 2, -e2, zr), cF = P3(w / 2, h + e2, zr);
    const tE = P3(-e1, -e2, a - cai), fE = P3(-e1, h + e2, a - cai), tD = P3(w + e1, -e2, a - cai), fD = P3(w + e1, h + e2, a - cai);
    // tímpano: triângulo de mármore com a cornija embaixo, a sombra da cornija de cima e o sol entre ramos de louro
    const tA = P3(0, h, a), tB = P3(w, h, a), tC = P3(w / 2, h, zr);
    const timpano = () => poli(c, [tA, tB, tC]);
    timpano(); c.fillStyle = gradParede(c, L, B, 0.5, zr, a, sombreia(M, 0.12), clareia(M, 0.02)); c.fill();
    dentro(c, timpano, () => {
      const meio = [(tA[0] + tB[0] + tC[0]) / 3, (tA[1] + tB[1] + tC[1]) / 3], dentroT = (q, k) => [q[0] + (meio[0] - q[0]) * k, q[1] + (meio[1] - q[1]) * k];
      c.fillStyle = 'rgba(40,30,60,.2)'; poli(c, [tA, tC, tB, dentroT(tB, 0.1), dentroT(tC, 0.18), dentroT(tA, 0.1)]); c.fill();
      pedaco(c, L, B, 0, 1, a, a + 2); c.fillStyle = clareia(M, 0.1); c.fill();
      c.strokeStyle = 'rgba(90,80,64,.45)'; c.lineWidth = 0.7; linhaParede(c, L, B, 0, a + 2, 1, a + 2);
      c.strokeStyle = 'rgba(255,252,240,.7)'; linhaParede(c, L, B, 0, a + 0.6, 1, a + 0.6);
      // ramos de louro dos dois lados do sol
      const sz = a + 10.5;
      for (const lado of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 9; i++) pts.push(naParede(L, B, 0.5 + lado * (0.04 + i * 0.026), sz - 2 - i * 0.45 + Math.sin(i * 0.6) * 1.1));
        c.strokeStyle = '#b8902e'; c.lineWidth = 0.8; linhaPts(c, pts)(); c.stroke();
        for (let i = 1; i < pts.length; i++) {
          const [x, y] = pts[i], ang = Math.atan2(y - pts[i - 1][1], x - pts[i - 1][0]);
          for (const sg of [-1, 1]) { // folhas em pares, apontando para a frente do ramo
            c.save(); c.translate(x, y); c.rotate(ang + sg * 0.9);
            ell(c, 1.6, 0, 1.7, 0.75); c.fillStyle = (i + sg) % 2 ? DOURADO : '#d8a830'; c.fill();
            c.strokeStyle = 'rgba(110,70,10,.55)'; c.lineWidth = 0.4; c.stroke(); c.restore();
          }
        }
      }
      const sol = naParede(L, B, 0.5, sz);
      solRaios(c, sol[0], sol[1], 5, 10, 16, [DOURADO, '#d8a830'], 0.7);
      dourar(c, () => circ(c, sol[0], sol[1], 5.4), [sol[0] - 5.4, sol[1] - 5.4, 10.8, 10.8], 1);
      c.strokeStyle = 'rgba(150,100,20,.55)'; c.lineWidth = 0.7; circ(c, sol[0] + 0.3, sol[1] + 0.3, 3.2); c.stroke();
    });
    contorno(c, timpano, 1.4);
    // cornijas: a de frente, inclinada, por cima do tímpano, e a do lado direito, embaixo do beiral
    for (const [P, Q, cor] of [[tD, fD, clareia(MS, 0.06)], [fE, cF, clareia(M, 0.06)], [cF, fD, clareia(M, 0.02)]]) {
      poli(c, [P, Q, [Q[0], Q[1] + 2.6], [P[0], P[1] + 2.6]]); pinta(c, cor, 1.2);
    }
    // as duas águas: a da esquerda vira para a luz; o telhado é baixo, então a da direita escurece pouco
    const tomK = (k) => {
      const n = parseInt(p.telhado.slice(1), 16), f = (v) => Math.min(255, Math.round(v * k));
      return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
    };
    for (const [P, Q, k] of [[tE, fE, 1.14], [tD, fD, 0.86]]) {
      const agua = () => poli(c, [P, cT, cF, Q]);
      agua(); c.fillStyle = tomK(k); c.fill();
      dentro(c, agua, () => telhasRetas(c, P, Q, cT, cF));
      contorno(c, agua, 2);
    }
    traco(c, linhaPts(c, [cT, cF]), 1.8, clareia(p.telhado, 0.35), 'rgba(255,250,220,.7)');
    // antefixas: palmetinhas de ouro em fila nos dois beirais compridos
    for (const [P, Q] of [[tE, fE], [tD, fD]]) {
      for (let i = 1; i < 12; i++) {
        const q = [P[0] + ((Q[0] - P[0]) * i) / 12, P[1] + ((Q[1] - P[1]) * i) / 12];
        poli(c, [[q[0] - 1.3, q[1] + 0.3], [q[0], q[1] - 2.6], [q[0] + 1.3, q[1] + 0.3]]); c.fillStyle = DOURADO; c.fill();
        c.strokeStyle = 'rgba(110,70,10,.8)'; c.lineWidth = 0.5; c.stroke();
      }
    }
    // acrotérios: gotas de ouro nas pontas do beiral e uma palmeta em cima do frontão
    for (const q of [tE, fE, fD, tD]) {
      const gota = () => { c.beginPath(); c.moveTo(q[0], q[1] - 6); c.quadraticCurveTo(q[0] + 2.5, q[1] - 2.4, q[0] + 1.9, q[1] - 0.8); c.quadraticCurveTo(q[0], q[1] + 0.8, q[0] - 1.9, q[1] - 0.8); c.quadraticCurveTo(q[0] - 2.5, q[1] - 2.4, q[0], q[1] - 6); c.closePath(); };
      dourar(c, gota, [q[0] - 2.5, q[1] - 6, 5, 6.8], 1);
    }
    const [sx, sy] = cF;
    for (const i of [-2, 2, -1, 1, 0]) {
      c.save(); c.translate(sx, sy - 1.6); c.rotate(i * 0.44);
      const ft = 9.5 - Math.abs(i) * 1.5, folha = () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2.6, -ft * 0.5, 0, -ft); c.quadraticCurveTo(2.6, -ft * 0.5, 0, 0); c.closePath(); };
      dourar(c, folha, [-2.6, -ft, 5.2, ft], 0.8);
      c.restore();
    }
    dourar(c, () => circ(c, sx, sy - 1.4, 2), [sx - 2, sy - 3.4, 4, 4], 0.8);
    estrela4(c, sx - 6, sy - 9, 2, 'rgba(255,250,215,.95)');
  }

  // Fonte da praça (3×3): bacia de pedra com o símbolo da Fonte entalhado, água com reflexos, ondinhas e moedas,
  // e um chafariz de duas bacias: o jato cai na de cima, ela transborda na de baixo, e a de baixo no tanque.
  function desenhaFonte(c, p, md) {
    const P3 = isoP3(md), a = p.alt, w = p.w, h = p.h, ZW = a - 3.4, BR = 0.34;
    const cor = p.parede, corS = p.paredeS;
    sombraPredio(c, md);
    const L = P3(0, h), B = P3(w, h), R = P3(w, 0);
    // paredes de fora: rodapé, uma fiada de blocos, arremate e um painel com a Fonte entalhada no meio
    for (const [A, Q, cr, sem] of [[L, B, cor, 31], [B, R, corS, 37]]) {
      const face = () => pedaco(c, A, Q, 0, 1, 0, a);
      const len = Math.hypot(Q[0] - A[0], Q[1] - A[1]);
      dentro(c, face, () => {
        blocosPedra(c, A, Q, 1.6, a - 1.6, cr, { n: 9, hf: 5.8, semente: sem });
        pedaco(c, A, Q, 0, 1, 0, 1.6); c.fillStyle = sombreia(cr, 0.2); c.fill();
        pedaco(c, A, Q, 0, 1, a - 1.6, a); c.fillStyle = clareia(cr, 0.18); c.fill();
        c.strokeStyle = 'rgba(31,24,56,.35)'; c.lineWidth = 0.7; linhaParede(c, A, Q, 0, a - 1.6, 1, a - 1.6); linhaParede(c, A, Q, 0, 1.6, 1, 1.6);
        c.strokeStyle = 'rgba(255,250,235,.5)'; linhaParede(c, A, Q, 0, a - 0.5, 1, a - 0.5);
        const ds = 16 / len, painel = () => pedaco(c, A, Q, 0.5 - ds, 0.5 + ds, 2.2, a - 2.2);
        painel(); c.fillStyle = gradParede(c, A, Q, 0.5 - ds, a - 2.2, 2.2, sombreia(cr, 0.16), sombreia(cr, 0.04)); c.fill();
        c.strokeStyle = 'rgba(255,250,235,.45)'; c.lineWidth = 0.7; linhaParede(c, A, Q, 0.5 - ds, 2.3, 0.5 + ds, 2.3);
        c.strokeStyle = 'rgba(31,24,56,.5)'; painel(); c.stroke();
        // o símbolo da Fonte: a bacia em meio círculo e o jato, em azul claro, com um brilho em volta
        const em = (u, v) => naParede(A, Q, 0.5 + u / len, 4.2 + v);
        const m0 = em(0, 0.4);
        c.fillStyle = radial(c, m0[0], m0[1], 6, [[0, 'rgba(143,200,232,.4)'], [1, 'rgba(143,200,232,0)']]); circ(c, m0[0], m0[1], 6); c.fill();
        c.strokeStyle = '#a8d2ea'; c.lineWidth = 0.9;
        c.beginPath(); for (let i = 0; i <= 10; i++) { const an = Math.PI * (i / 10); c.lineTo(...em(Math.cos(an) * 3.4, -Math.sin(an) * 1.6)); } c.stroke();
        c.beginPath(); c.moveTo(...em(0, -0.6)); c.lineTo(...em(0, 2.4)); c.stroke();
        for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(...em(0, 2.4)); c.quadraticCurveTo(...em(sg * 1.8, 2.8), ...em(sg * 2.4, 0.6)); c.stroke(); }
        rodape(c, A, Q, 3);
      });
      contorno(c, face, 1.8);
    }
    // paredes de dentro da borda de trás (aparecem por cima da água) e a água
    const ladoE = () => poli(c, [P3(BR, BR, a), P3(w - BR, BR, a), P3(w - BR, BR, ZW), P3(BR, BR, ZW)]);
    const ladoD = () => poli(c, [P3(BR, BR, a), P3(BR, h - BR, a), P3(BR, h - BR, ZW), P3(BR, BR, ZW)]);
    ladoE(); c.fillStyle = gradParede(c, P3(BR, BR), P3(w - BR, BR), 0, a, ZW, sombreia(cor, 0.1), sombreia(cor, 0.32)); c.fill();
    ladoD(); c.fillStyle = gradParede(c, P3(BR, h - BR), P3(BR, BR), 0, a, ZW, sombreia(corS, 0.2), sombreia(corS, 0.42)); c.fill();
    const agua = () => poli(c, [P3(BR, BR, ZW), P3(w - BR, BR, ZW), P3(w - BR, h - BR, ZW), P3(BR, h - BR, ZW)]);
    const [cx, cy] = P3(w / 2, h / 2, ZW);
    agua(); c.fillStyle = grad(c, P3(BR, BR, ZW)[1], P3(w - BR, h - BR, ZW)[1], '#3580c4', '#6cc4ee'); c.fill();
    dentro(c, agua, () => {
      // sombra da borda de trás na água
      c.fillStyle = 'rgba(20,40,90,.28)';
      poli(c, [P3(BR, BR, ZW), P3(BR, h - BR, ZW), P3(BR + 0.3, h - BR, ZW), P3(BR + 0.3, BR + 0.16, ZW), P3(w - BR, BR + 0.16, ZW), P3(w - BR, BR, ZW)]); c.fill();
      // moedas no fundo
      const rnd = G.rng(4242);
      for (let i = 0; i < 9; i++) {
        const q = P3(BR + 0.25 + rnd() * (w - 2 * BR - 0.5), BR + 0.25 + rnd() * (h - 2 * BR - 0.5), ZW);
        if (Math.hypot(q[0] - cx, (q[1] - cy) * 2) < 26) continue;
        c.fillStyle = '#c8a848'; ell(c, q[0], q[1], 1.3, 0.75); c.fill();
        c.fillStyle = 'rgba(255,250,210,.8)'; ell(c, q[0] - 0.35, q[1] - 0.2, 0.5, 0.25); c.fill();
      }
      // reflexos do céu e a luz ondulando
      c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.8;
      for (const [x, y, rx] of [[-30, 16, 9], [26, 18, 7], [-8, 30, 10], [36, 2, 6], [-40, -2, 6], [12, 34, 6], [-18, -8, 5]]) {
        c.beginPath(); c.moveTo(cx + x - rx, cy + y); c.quadraticCurveTo(cx + x - rx / 2, cy + y - 1.1, cx + x, cy + y); c.quadraticCurveTo(cx + x + rx / 2, cy + y + 1.1, cx + x + rx, cy + y); c.stroke();
      }
      // ondinhas em volta do chafariz
      for (const [r, al] of [[15, 0.55], [22, 0.35], [30, 0.2], [39, 0.1]]) { ell(c, cx, cy, r, r * 0.5); c.strokeStyle = `rgba(230,248,255,${al})`; c.lineWidth = 0.9; c.stroke(); }
      for (const [x, y] of [[-24, 8], [20, 12], [-4, 22], [30, -4], [-34, 4]]) estrela4(c, cx + x, cy + y, 1.6, 'rgba(255,255,255,.75)');
    });
    contorno(c, agua, 0.9);
    // borda de cima: um anel de lajes
    const anel = () => {
      c.beginPath();
      for (const vs of [[[0, 0], [w, 0], [w, h], [0, h]], [[BR, BR], [BR, h - BR], [w - BR, h - BR], [w - BR, BR]]]) {
        vs.forEach(([x, y], i) => (i ? c.lineTo(...P3(x, y, a)) : c.moveTo(...P3(x, y, a))));
        c.closePath();
      }
    };
    anel(); c.fillStyle = grad(c, P3(0, 0, a)[1], P3(w, h, a)[1], clareia(cor, 0.24), clareia(cor, 0.06)); c.fill('evenodd');
    c.save(); anel(); c.clip('evenodd');
    c.strokeStyle = 'rgba(70,60,50,.35)'; c.lineWidth = 0.7;
    for (let t = 0.5; t < 3; t += 0.5) {
      for (const [P, Q] of [[P3(t, 0, a), P3(t, BR, a)], [P3(t, h - BR, a), P3(t, h, a)], [P3(0, t, a), P3(BR, t, a)], [P3(w - BR, t, a), P3(w, t, a)]]) { c.beginPath(); c.moveTo(...P); c.lineTo(...Q); c.stroke(); }
    }
    c.strokeStyle = 'rgba(255,252,240,.55)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(...P3(0.06, h - 0.06, a)); c.lineTo(...P3(w - 0.06, h - 0.06, a)); c.lineTo(...P3(w - 0.06, 0.06, a)); c.stroke();
    c.restore();
    anel(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();

    // chafariz: tambor na água, coluna, bacia de baixo, coluna fina, bacia de cima e a pinha do jato
    const pedra = '#d8d2c6';
    const tambor = (y0, y1, r, cr) => {
      const f = () => { c.beginPath(); c.moveTo(cx - r, y0); c.lineTo(cx - r, y1); c.ellipse(cx, y1, r, r * 0.5, 0, Math.PI, 0, true); c.lineTo(cx + r, y0); c.ellipse(cx, y0, r, r * 0.5, 0, 0, Math.PI, true); c.closePath(); };
      f(); c.fillStyle = gradX(c, cx - r, cx + r, [[0, sombreia(cr, 0.06)], [0.28, clareia(cr, 0.45)], [0.62, cr], [1, sombreia(cr, 0.34)]]); c.fill();
      dentro(c, f, () => { c.fillStyle = 'rgba(40,60,90,.25)'; c.fillRect(cx - r, y1 - 2.4, r * 2, 6); });
      contorno(c, f, 1.2);
      ell(c, cx, y0, r, r * 0.5); c.fillStyle = clareia(cr, 0.3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    };
    const bacia = (yb, r, prof, cr) => {
      const corpo = () => { c.beginPath(); c.moveTo(cx - r, yb); c.bezierCurveTo(cx - r * 0.9, yb + prof * 0.9, cx - r * 0.35, yb + prof, cx - r * 0.22, yb + prof + 1); c.lineTo(cx + r * 0.22, yb + prof + 1); c.bezierCurveTo(cx + r * 0.35, yb + prof, cx + r * 0.9, yb + prof * 0.9, cx + r, yb); c.ellipse(cx, yb, r, r * 0.5, 0, 0, Math.PI); c.closePath(); };
      corpo(); c.fillStyle = gradX(c, cx - r, cx + r, [[0, sombreia(cr, 0.04)], [0.3, clareia(cr, 0.42)], [0.65, cr], [1, sombreia(cr, 0.36)]]); c.fill(); contorno(c, corpo, 1.2);
      ell(c, cx, yb, r, r * 0.5); c.fillStyle = clareia(cr, 0.32); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
      const dentroB = () => ell(c, cx, yb + 0.4, r - 1.5, (r - 1.5) * 0.5);
      dentroB(); c.fillStyle = grad(c, yb - r * 0.4, yb + r * 0.5, '#4a96d4', '#86d2f4'); c.fill();
      dentro(c, dentroB, () => { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.7; ell(c, cx, yb + 0.6, (r - 1.5) * 0.55, (r - 1.5) * 0.26); c.stroke(); });
      c.strokeStyle = 'rgba(31,24,56,.5)'; c.lineWidth = 0.7; dentroB(); c.stroke();
    };
    // fio de água com brilho no meio e o respingo onde cai
    const fio = (pts, lw, x1, y1) => {
      const cam = linhaPts(c, pts);
      cam(); c.strokeStyle = 'rgba(200,236,255,.6)'; c.lineWidth = lw; c.stroke();
      cam(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.6; c.stroke();
      c.strokeStyle = 'rgba(240,252,255,.85)'; c.lineWidth = 0.7; ell(c, x1, y1 + 0.4, 2.4, 1); c.stroke();
    };
    const curva = (x0, y0, x1, y1, alto) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t * t - alto * Math.sin(Math.PI * t) * (1 - t)]); }
      return pts;
    };
    tambor(cy - 6, cy, 10, pedra);
    c.strokeStyle = 'rgba(235,250,255,.75)'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(cx, cy, 11.4, 5.7, 0, 0.15, Math.PI - 0.15); c.stroke();
    const yb1 = cy - 21.5, r1 = 13.5, yb2 = yb1 - 10.4, r2 = 6.6;
    const col1 = () => cilindro(c, cx, yb1 + 4, cy - 6, 3.2);
    dentro(c, col1, () => marmore(c, cx, yb1 + 4, cy - 6, 3.2, pedra, true)); contorno(c, col1, 1.1);
    bacia(yb1, r1, 4.6, pedra);
    // a bacia de baixo transborda em quatro fios até o tanque
    for (const dx of [-11.6, -5.4, 5.4, 11.6]) {
      const x0 = cx + dx, y0 = yb1 + Math.sqrt(Math.max(0, 1 - (dx / r1) ** 2)) * r1 * 0.5 + 0.6, x1 = cx + dx * 1.42, y1 = cy + 2.4 + Math.abs(dx) * 0.12;
      fio(curva(x0, y0, x1, y1, 1.4), 1.8, x1, y1);
    }
    const col2 = () => cilindro(c, cx, yb2 + 2, yb1 - 0.4, 2.1);
    dentro(c, col2, () => marmore(c, cx, yb2 + 2, yb1 - 0.4, 2.1, pedra, false)); contorno(c, col2, 1);
    bacia(yb2, r2, 2.8, pedra);
    // a de cima transborda em fios curtos na de baixo
    for (const dx of [-5.2, 5.2]) fio(curva(cx + dx, yb2 + 2, cx + dx * 1.5, yb1 + 1.6, 0.8), 1.4, cx + dx * 1.5, yb1 + 1.6);
    const pinha = () => { c.beginPath(); c.moveTo(cx - 1.8, yb2 + 0.4); c.quadraticCurveTo(cx - 2.4, yb2 - 2.6, cx, yb2 - 4.6); c.quadraticCurveTo(cx + 2.4, yb2 - 2.6, cx + 1.8, yb2 + 0.4); c.closePath(); };
    volume(c, pinha, pedra, [cx - 2.4, yb2 - 4.6, 4.8, 5], { lw: 1, luz: 0.45, baixo: 0.2, brilho: 0 });
    // o jato sobe da pinha e cai em guarda-chuva na bacia de cima
    const tj = yb2 - 15;
    for (const [lw, cr] of [[2.4, 'rgba(190,232,255,.5)'], [0.8, 'rgba(255,255,255,.95)']]) {
      c.strokeStyle = cr; c.lineWidth = lw;
      c.beginPath(); c.moveTo(cx, yb2 - 4.4); c.lineTo(cx, tj); c.stroke();
      for (const dx of [-4.6, -2.4, 2.4, 4.6]) { c.beginPath(); c.moveTo(cx, tj); c.quadraticCurveTo(cx + dx * 1.1, tj - 3, cx + dx, yb2 - 0.6); c.stroke(); }
    }
    c.fillStyle = 'rgba(235,250,255,.9)';
    for (const [x, y] of [[-3, -2], [3.4, -1], [-1.2, -4.2], [2, 2.4], [-5.6, 4]]) { circ(c, cx + x, tj + y, 0.55); c.fill(); }
    estrela4(c, cx + 5.4, tj + 1, 1.8, 'rgba(255,255,255,.9)');
  }

  // ---------- v0.20.5: efeitos (Lote 4) ----------
  // Os efeitos que o jogo pinta com a cor da habilidade (brilho, área, onda, nota, bola e faísca na chuva) ficam
  // brancos ou bem claros, senão a cor some. Os que ficam no chão são desenhados num círculo deitado:
  // noChao(cx, cy, s) leva o ponto (u, v) do chão para (cx + u, cy + v·s) na tela.
  const noChao = (cx, cy, s) => (u, v) => [cx + u, cy + v * s];
  const polar = (P, r, ang) => P(Math.cos(ang) * r, Math.sin(ang) * r);
  // Círculo do chão pintado com um degradê redondo (fica oval na tela)
  function discoChao(c, cx, cy, s, r, paradas) {
    c.save(); c.translate(cx, cy); c.scale(1, s);
    c.fillStyle = radial(c, 0, 0, r, paradas); circ(c, 0, 0, r); c.fill();
    c.restore();
  }
  // Linha que segue o círculo do chão, de a0 a a1 (ângulos no chão)
  function arcoChao(c, P, r, a0, a1, n = 12) {
    c.beginPath();
    for (let i = 0; i <= n; i++) { const [x, y] = polar(P, r, a0 + ((a1 - a0) * i) / n); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  }

  // Sombra macia embaixo dos bichos e das pessoas
  function efeitoSombra(c) {
    discoChao(c, 20, 8, 7.6 / 19.6, 19.6, [[0, 'rgba(24,16,40,.46)'], [0.5, 'rgba(24,16,40,.42)'], [0.74, 'rgba(24,16,40,.3)'], [0.9, 'rgba(24,16,40,.12)'], [1, 'rgba(24,16,40,0)']]);
  }

  // Marca do toque (para onde o herói vai andar): anel creme com contorno, aberto em 4 lugares, com setas para o meio
  function efeitoMarca(c) {
    const s = 0.46, P = noChao(17, 9, s), CREME = '#fffbe8', R = 12.4, V = 0.36;
    discoChao(c, 17, 9, s, R, [[0, 'rgba(255,251,232,.5)'], [0.35, 'rgba(255,251,232,.2)'], [1, 'rgba(255,251,232,.1)']]);
    c.lineCap = 'round';
    for (const [cor, lw] of [[OUT, 3.8], [CREME, 2]]) {
      for (let k = 0; k < 4; k++) { const a0 = (k * TAU) / 4; arcoChao(c, P, R, a0 + V, a0 + TAU / 4 - V, 10); c.strokeStyle = cor; c.lineWidth = lw; c.stroke(); }
    }
    c.lineCap = 'butt';
    for (let k = 0; k < 4; k++) {
      const ca = Math.cos((k * TAU) / 4), sa = Math.sin((k * TAU) / 4);
      const pt = (r, l) => P(ca * r - sa * l, sa * r + ca * l);
      poli(c, [pt(9.2, 0), pt(14.8, -3.1), pt(14.8, 3.1)]); pinta(c, CREME, 1.2);
    }
    ell(c, 17, 9, 1.9, 1.9 * s + 0.3); pinta(c, CREME, 1);
  }

  // Mira no monstro escolhido: anel vermelho com luz em cima, um anel fraco por dentro e cantoneiras nas diagonais
  function efeitoAnel(c) {
    const s = 0.43, P = noChao(24, 12, s), VERM = '#ff4a3a';
    discoChao(c, 24, 12, s, 18.6, [[0, 'rgba(255,74,58,0)'], [0.6, 'rgba(255,74,58,.07)'], [1, 'rgba(255,74,58,.28)']]);
    ell(c, 24, 12, 13.4, 13.4 * s); c.strokeStyle = 'rgba(255,96,76,.55)'; c.lineWidth = 1.1; c.stroke();
    ell(c, 24, 12, 18.6, 18.6 * s); c.strokeStyle = OUT; c.lineWidth = 4.4; c.stroke();
    c.strokeStyle = VERM; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.ellipse(24, 12, 18.6, 18.6 * s, 0, Math.PI * 1.02, Math.PI * 1.72);
    c.strokeStyle = 'rgba(255,208,192,.9)'; c.lineWidth = 0.9; c.stroke();
    c.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const a0 = Math.PI / 4 + (k * Math.PI) / 2;
      arcoChao(c, P, 22, a0 - 0.4, a0 + 0.4, 8); c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke();
      c.strokeStyle = VERM; c.lineWidth = 1.6; c.stroke();
    }
    c.lineCap = 'butt';
  }

  // Brilho: núcleo branco, luz que vai sumindo devagar e uma cruz de luz bem fraca (o jogo pinta com a cor)
  function efeitoBrilho(c) {
    c.fillStyle = radial(c, 32, 32, 31.5, [[0, 'rgba(255,255,250,1)'], [0.12, 'rgba(255,253,242,.95)'], [0.26, 'rgba(255,244,214,.74)'],
      [0.42, 'rgba(255,230,175,.45)'], [0.6, 'rgba(255,216,140,.22)'], [0.8, 'rgba(255,205,120,.07)'], [1, 'rgba(255,200,110,0)']]);
    c.fillRect(0, 0, 64, 64);
    for (const [ang, comp, lg, a] of [[0, 30, 2.4, 0.5], [Math.PI / 2, 30, 2.4, 0.5], [Math.PI / 4, 16, 1.6, 0.28], [-Math.PI / 4, 16, 1.6, 0.28]]) {
      c.save(); c.translate(32, 32); c.rotate(ang);
      c.fillStyle = gradX(c, -comp, comp, [[0, 'rgba(255,250,230,0)'], [0.5, `rgba(255,253,244,${a})`], [1, 'rgba(255,250,230,0)']]);
      c.beginPath(); c.moveTo(-comp, 0); c.quadraticCurveTo(0, -lg, comp, 0); c.quadraticCurveTo(0, lg, -comp, 0); c.fill();
      c.restore();
    }
  }

  // Luz quente das lanternas à noite: some devagar, sem borda
  function efeitoBrilhoQuente(c) {
    c.fillStyle = radial(c, 32, 32, 32, [[0, 'rgba(255,236,180,.92)'], [0.15, 'rgba(255,222,150,.8)'], [0.32, 'rgba(255,204,116,.58)'],
      [0.5, 'rgba(255,188,92,.36)'], [0.68, 'rgba(255,176,74,.18)'], [0.84, 'rgba(255,168,64,.06)'], [1, 'rgba(255,165,60,0)']]);
    c.fillRect(0, 0, 64, 64);
  }

  // Faísca do golpe: estrela de 8 pontas com o meio branco e um brilho em volta (clara, para aceitar cor)
  function efeitoFaisca(c) {
    c.fillStyle = radial(c, 7, 7, 7, [[0, 'rgba(255,250,225,.75)'], [0.45, 'rgba(255,236,170,.28)'], [1, 'rgba(255,225,140,0)']]);
    c.fillRect(0, 0, 14, 14);
    estrelaN(c, 7, 7, 4.6, 1.1, 4, Math.PI / 4); c.fillStyle = '#ffe9a6'; c.fill();
    estrelaN(c, 7, 7, 6.9, 1.5, 4); c.fillStyle = radial(c, 7, 7, 6.9, [[0, '#ffffff'], [0.35, '#fffbe6'], [1, '#ffd77a']]); c.fill();
    c.fillStyle = '#ffffff'; circ(c, 7, 7, 1.5); c.fill();
  }

  // Portal (somado à cena): luz azul, redemoinho de 5 braços, anel de runas, brilhinhos e o centro aceso
  function efeitoPortal(c) {
    const s = 0.5, P = noChao(60, 30, s);
    discoChao(c, 60, 30, s, 58, [[0, 'rgba(225,250,255,.95)'], [0.2, 'rgba(160,230,255,.72)'], [0.5, 'rgba(90,180,255,.38)'], [0.8, 'rgba(60,130,255,.13)'], [1, 'rgba(50,110,255,0)']]);
    c.lineCap = 'round';
    for (let b = 0; b < 5; b++) {
      const a0 = (b / 5) * TAU;
      let ant = polar(P, 7, a0);
      for (let i = 1; i <= 26; i++) {
        const t = i / 26, pt = polar(P, 7 + t * 45, a0 + t * 2.1);
        c.strokeStyle = `rgba(230,250,255,${(0.8 * (1 - t * 0.75)).toFixed(3)})`; c.lineWidth = 3.4 * (1 - t) + 0.5;
        c.beginPath(); c.moveTo(ant[0], ant[1]); c.lineTo(pt[0], pt[1]); c.stroke();
        ant = pt;
      }
    }
    ell(c, 60, 30, 47, 47 * s); c.strokeStyle = 'rgba(235,250,255,.85)'; c.lineWidth = 1.6; c.stroke();
    ell(c, 60, 30, 53.4, 53.4 * s); c.strokeStyle = 'rgba(200,238,255,.55)'; c.lineWidth = 1; c.stroke();
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU, [x0, y0] = polar(P, 48.6, ang), [x1, y1] = polar(P, 51.8, ang);
      c.strokeStyle = 'rgba(240,252,255,.8)'; c.lineWidth = i % 3 ? 1 : 1.8;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    c.lineCap = 'butt';
    ell(c, 60, 30, 20, 20 * s); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
    discoChao(c, 60, 30, s, 16, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(235,252,255,.6)'], [1, 'rgba(200,240,255,0)']]);
    for (const [u, v, r] of [[-30, -14, 3], [34, -10, 2.4], [-14, 22, 2.2], [24, 18, 2.8], [-44, 4, 2], [42, 8, 2]]) {
      const [x, y] = P(u, v); estrela4(c, x, y, r, 'rgba(255,255,255,.95)');
    }
  }

  // Bolha que sobe do portal: borda clara, quase transparente por dentro, com reflexo
  function efeitoBolha(c) {
    circ(c, 5, 5, 4); c.fillStyle = radial(c, 5, 5, 4, [[0, 'rgba(170,225,255,.15)'], [0.7, 'rgba(185,232,255,.35)'], [1, 'rgba(215,245,255,.7)']]); c.fill();
    c.strokeStyle = 'rgba(225,248,255,.95)'; c.lineWidth = 1; c.stroke();
    reflexo(c, 3.6, 3.4, 1.3, 0.85, -0.6, 0.95);
    c.fillStyle = 'rgba(255,255,255,.6)'; circ(c, 6.6, 6.7, 0.6); c.fill();
  }

  // Bola de magia (o jogo pinta com a cor da magia e soma à cena): núcleo, halo, anel de energia e faíscas
  function efeitoBola(c) {
    c.fillStyle = radial(c, 10, 10, 10, [[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(255,255,255,.95)'], [0.42, 'rgba(255,255,255,.6)'], [0.68, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(0, 0, 20, 20);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.9;
    c.beginPath(); c.arc(10, 10, 6.3, -0.4, 2.2); c.stroke();
    c.beginPath(); c.arc(10, 10, 6.3, 2.74, 5.34); c.stroke();
    c.fillStyle = '#ffffff'; circ(c, 10, 10, 3.4); c.fill();
    for (const [x, y, r] of [[3.4, 5, 1.8], [16.4, 6.4, 1.5], [15, 16, 1.7], [4.8, 15.2, 1.3]]) estrela4(c, x, y, r, 'rgba(255,255,255,.9)');
  }

  // Flecha (aponta para a direita; o jogo gira): penas vermelhas, haste de madeira, amarração e ponta de aço
  function efeitoFlecha(c) {
    const pena = (lado) => () => {
      c.beginPath(); c.moveTo(1.6, 4 - 0.8 * lado); c.lineTo(2.3, 4 - 3 * lado);
      c.quadraticCurveTo(6.4, 4 - 3.6 * lado, 10.2, 4 - 0.8 * lado); c.closePath();
    };
    for (const [lado, cor] of [[-1, '#a8302a'], [1, '#e04a3c']]) {
      const f = pena(lado);
      f(); c.fillStyle = cor; c.fill();
      dentro(c, f, () => { c.fillStyle = 'rgba(255,240,225,.8)'; c.fillRect(5.2, 0, 1.1, 8); });
      contorno(c, f, 0.9);
    }
    traco(c, linhaPts(c, [[1.4, 4], [21.4, 4]]), 1.3, '#b8834e', 'rgba(255,226,180,.85)');
    c.fillStyle = '#7a2a22'; c.fillRect(11, 3.35, 1.2, 1.3);
    rr(c, 0.5, 2.9, 1.9, 2.2, 0.6); pinta(c, '#3a2a1e', 0.8);
    c.fillStyle = '#5a3a22'; c.fillRect(19.3, 2.9, 1.7, 2.2);
    const ponta = () => poli(c, [[27.4, 4], [20.4, 0.8], [21.9, 4], [20.4, 7.2]]);
    poli(c, [[27.4, 4], [20.4, 0.8], [21.9, 4]]); c.fillStyle = '#f2f5f8'; c.fill();
    poli(c, [[27.4, 4], [21.9, 4], [20.4, 7.2]]); c.fillStyle = '#8e98a6'; c.fill();
    contorno(c, ponta, 1);
  }

  // Raio de luz sagrada (somado à cena; cresce de baixo para cima): luz macia, núcleo branco, anéis, brilhinhos,
  // clarão no chão e o alto sumindo, como se descesse do céu
  function efeitoFeixe(c) {
    c.fillStyle = gradX(c, 0, 26, [[0, 'rgba(255,240,170,0)'], [0.22, 'rgba(255,240,170,.22)'], [0.4, 'rgba(255,246,200,.62)'], [0.5, 'rgba(255,252,232,.9)'],
      [0.6, 'rgba(255,246,200,.62)'], [0.78, 'rgba(255,240,170,.22)'], [1, 'rgba(255,240,170,0)']]);
    c.fillRect(0, 0, 26, 130);
    c.fillStyle = 'rgba(255,250,225,.22)'; c.fillRect(6.8, 0, 0.8, 130); c.fillRect(18.4, 0, 0.8, 130);
    c.fillStyle = gradX(c, 9.5, 16.5, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(9.5, 0, 7, 130);
    for (const [y, rx, a] of [[30, 8, 0.35], [54, 9, 0.45], [76, 9.6, 0.5], [96, 10.2, 0.55], [112, 10.8, 0.6]]) {
      ell(c, 13, y, rx, rx * 0.26); c.strokeStyle = `rgba(255,250,220,${a})`; c.lineWidth = 1.1; c.stroke();
    }
    for (const [x, y, r] of [[5.4, 40, 1.8], [20.6, 58, 1.6], [6.4, 84, 2], [19.8, 102, 1.8], [8.2, 118, 1.4], [18.4, 24, 1.3]]) estrela4(c, x, y, r, 'rgba(255,255,255,.9)');
    discoChao(c, 13, 125, 0.34, 13, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,248,210,.6)'], [1, 'rgba(255,240,170,0)']]);
    c.save(); c.globalCompositeOperation = 'destination-in';
    c.fillStyle = grad(c, 0, 40, 'rgba(0,0,0,0)', 'rgba(0,0,0,1)'); c.fillRect(0, 0, 26, 130);
    c.restore();
  }

  // Círculo mágico das magias de área (o jogo pinta com a cor da magia): dois anéis, runas, hexagrama e o meio aceso
  function efeitoArea(c) {
    const s = 0.474, P = noChao(40, 20, s);
    discoChao(c, 40, 20, s, 38, [[0, 'rgba(255,255,255,.14)'], [0.55, 'rgba(255,255,255,.2)'], [0.85, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,.5)']]);
    const aro = (r, lw, a) => { ell(c, 40, 20, r, r * s); c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = lw; c.stroke(); };
    aro(37.4, 2.2, 0.95); aro(32.4, 1.2, 0.85); aro(15.6, 1.1, 0.7);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.9;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU, [x0, y0] = polar(P, 33.8, ang), [x1, y1] = polar(P, 36, ang);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
      if (i % 2) arcoChao(c, P, 35, ang + 0.06, ang + 0.16, 2);
      else { const [x2, y2] = polar(P, 34.9, ang + 0.12); c.moveTo(x2 + 0.6, y2); c.arc(x2, y2, 0.6, 0, TAU); }
      c.stroke();
    }
    for (let k = 0; k < 2; k++) {
      c.beginPath();
      for (let i = 0; i < 3; i++) { const [x, y] = polar(P, 30.4, -Math.PI / 2 + k * Math.PI + (i * TAU) / 3); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.closePath(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.stroke();
    }
    discoChao(c, 40, 20, s, 10, [[0, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
  }

  // Onda de choque (cresce e some): frente bem clara, degradê para dentro, um eco e poeira levantada
  function efeitoOnda(c) {
    const s = 0.46, P = noChao(40, 20, s);
    discoChao(c, 40, 20, s, 38, [[0, 'rgba(255,240,210,0)'], [0.55, 'rgba(255,240,210,0)'], [0.86, 'rgba(255,240,210,.3)'], [0.95, 'rgba(255,245,225,.7)'], [1, 'rgba(255,245,225,0)']]);
    ell(c, 40, 20, 35.6, 35.6 * s); c.strokeStyle = 'rgba(255,238,200,.92)'; c.lineWidth = 3; c.stroke();
    ell(c, 40, 20, 36.9, 36.9 * s); c.strokeStyle = 'rgba(255,255,250,1)'; c.lineWidth = 1.1; c.stroke();
    ell(c, 40, 20, 29.5, 29.5 * s); c.strokeStyle = 'rgba(255,236,200,.35)'; c.lineWidth = 1.4; c.stroke();
    for (let i = 0; i < 16; i++) {
      const [x, y] = polar(P, 33 + Math.sin(i * 3.7) * 2.6, (i / 16) * TAU + Math.sin(i * 7.3) * 0.18);
      c.fillStyle = `rgba(255,246,225,${(0.55 + 0.3 * Math.abs(Math.sin(i * 1.9))).toFixed(2)})`;
      circ(c, x, y, 0.8 + Math.abs(Math.sin(i * 2.3)) * 0.8); c.fill();
    }
  }

  // Armadilha explosiva: mina de ferro com espetos na borda, placa de latão e o gatilho vermelho aceso
  function efeitoArmadilha(c) {
    const s = 0.44, cx = 16, cy = 9.6, R = 10, H = 3, P = noChao(cx, cy, s);
    discoChao(c, 16.8, 13.4, 0.42, 13.4, [[0, 'rgba(24,16,40,.38)'], [0.7, 'rgba(24,16,40,.24)'], [1, 'rgba(24,16,40,0)']]);
    discoChao(c, cx, cy + H, s, 15, [[0, 'rgba(255,70,40,.25)'], [0.6, 'rgba(255,70,40,.12)'], [1, 'rgba(255,70,40,0)']]);
    const espeto = (ang) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), pt = (r, l, z) => { const [x, y] = P(ca * r - sa * l, sa * r + ca * l); return [x, y - z]; };
      poli(c, [pt(R - 0.6, -1.5, 0), pt(R + 3.2, 0, 2.4), pt(R - 0.6, 1.5, 0)]); pinta(c, '#cfd5dc', 0.9);
      poli(c, [pt(R - 0.6, 0, 0), pt(R + 3.2, 0, 2.4), pt(R - 0.6, 1.5, 0)]); c.fillStyle = 'rgba(40,36,60,.35)'; c.fill();
    };
    const angs = [0, 1, 2, 3, 4, 5].map((i) => (i * TAU) / 6 + TAU / 12);
    for (const a of angs) if (Math.sin(a) < 0) espeto(a);
    const lado = () => {
      c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx - R, cy + H);
      c.ellipse(cx, cy + H, R, R * s, 0, Math.PI, 0, true); c.lineTo(cx + R, cy); c.ellipse(cx, cy, R, R * s, 0, 0, Math.PI); c.closePath();
    };
    lado(); c.fillStyle = gradX(c, cx - R, cx + R, [[0, '#706a78'], [0.45, '#55505e'], [1, '#34303c']]); c.fill();
    for (let i = 1; i <= 5; i++) {
      const [x, y] = polar(P, R - 0.2, (i * Math.PI) / 6);
      c.fillStyle = '#b4aeb8'; circ(c, x, y + H * 0.55, 0.6); c.fill();
    }
    contorno(c, lado, 1.2);
    const topo = () => ell(c, cx, cy, R, R * s);
    topo(); c.fillStyle = radial(c, cx - 3.6, cy - 2.2, 12, [[0, '#9a94a2'], [0.55, '#6e6878'], [1, '#4a4654']]); c.fill();
    contorno(c, topo, 1.2);
    ell(c, cx, cy, R - 1.5, (R - 1.5) * s); c.strokeStyle = 'rgba(30,24,40,.55)'; c.lineWidth = 0.7; c.stroke();
    const placa = () => ell(c, cx, cy - 0.3, 5.6, 2.5);
    placa(); c.fillStyle = radial(c, cx - 2, cy - 1.4, 7, [[0, '#f4d878'], [0.5, '#d6aa3e'], [1, '#9a7426']]); c.fill();
    dentro(c, placa, () => {
      c.strokeStyle = 'rgba(100,66,20,.6)'; c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(cx - 5.6, cy - 0.3); c.lineTo(cx + 5.6, cy - 0.3); c.moveTo(cx, cy - 2.8); c.lineTo(cx, cy + 2.2); c.stroke();
    });
    contorno(c, placa, 0.9);
    c.fillStyle = radial(c, cx, cy - 0.8, 4.6, [[0, 'rgba(255,110,70,.65)'], [1, 'rgba(255,80,50,0)']]); circ(c, cx, cy - 0.8, 4.6); c.fill();
    const gatilho = () => ell(c, cx, cy - 0.8, 2.1, 1.25);
    gatilho(); c.fillStyle = radial(c, cx - 0.6, cy - 1.3, 2.6, [[0, '#ffa088'], [0.5, '#e8402c'], [1, '#a8241a']]); c.fill();
    contorno(c, gatilho, 0.8);
    c.fillStyle = '#ffffff'; ell(c, cx - 0.7, cy - 1.3, 0.6, 0.35); c.fill();
    for (const a of angs) if (Math.sin(a) >= 0) espeto(a);
  }

  // Armadilha de laço: corda torcida em volta, nó corrediço, a ponta amarrada numa estaca e folhas por cima
  function efeitoLaco(c) {
    const cx = 15.6, cy = 10, rx = 11.2, ry = 5.4;
    ell(c, cx + 0.7, cy + 1, rx, ry); c.strokeStyle = 'rgba(24,16,40,.28)'; c.lineWidth = 3; c.stroke();
    const volta = () => ell(c, cx, cy, rx, ry);
    traco(c, linhaPts(c, [[27.4, 10.6], [29.4, 11.6], [30, 13.6]]), 1.4, '#b8915a');
    volta(); c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke();
    c.strokeStyle = '#c9a46a'; c.lineWidth = 2.1; c.stroke();
    c.strokeStyle = 'rgba(118,84,44,.8)'; c.lineWidth = 0.55;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      const tx = -Math.sin(a) * rx, ty = Math.cos(a) * ry, n = Math.hypot(tx, ty), ux = tx / n, uy = ty / n;
      c.beginPath(); c.moveTo(x - ux * 0.5 - uy * 0.9, y - uy * 0.5 + ux * 0.9); c.lineTo(x + ux * 0.5 + uy * 0.9, y + uy * 0.5 - ux * 0.9); c.stroke();
    }
    c.beginPath(); c.ellipse(cx, cy - 0.45, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.62); c.strokeStyle = 'rgba(255,240,205,.7)'; c.lineWidth = 0.6; c.stroke();
    const no = () => ell(c, 27, 10.4, 2.1, 1.7);
    no(); c.fillStyle = radial(c, 26.3, 9.7, 2.8, [[0, '#e0c088'], [0.6, '#b8915a'], [1, '#8a6a3a']]); c.fill();
    dentro(c, no, () => { c.strokeStyle = 'rgba(100,70,36,.8)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(26.1, 8.6); c.lineTo(26.5, 12.2); c.moveTo(27.5, 8.6); c.lineTo(27.9, 12.2); c.stroke(); });
    contorno(c, no, 1);
    const estaca = () => rr(c, 28.7, 13, 2.4, 5.6, 0.7);
    estaca(); c.fillStyle = gradX(c, 28.7, 31.1, [[0, '#a8743e'], [1, '#6a4422']]); c.fill(); contorno(c, estaca, 1);
    ell(c, 29.9, 13.3, 1.15, 0.55); pinta(c, '#d8a868', 0.6);
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(28.8, 14.8); c.lineTo(31, 15.3); c.stroke();
    for (const [x, y, ang, cor] of [[8.6, 14.4, 0.5, '#7a8a3a'], [11.4, 15.1, -0.4, '#a07a3a'], [19.6, 5, 0.9, '#8a9a44']]) {
      c.save(); c.translate(x, y); c.rotate(ang);
      c.beginPath(); c.moveTo(-2.2, 0); c.quadraticCurveTo(0, -1.5, 2.2, 0); c.quadraticCurveTo(0, 1.5, -2.2, 0);
      c.fillStyle = cor; c.fill(); c.lineWidth = 0.7; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = 'rgba(40,50,20,.5)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-1.8, 0); c.lineTo(1.8, 0); c.stroke();
      c.restore();
    }
  }

  // Nota musical da canção (o jogo pinta com a cor da canção): contorno escuro, branca, sombra cinza embaixo
  function efeitoNota(c) {
    const cabeca = () => { c.beginPath(); c.ellipse(4.7, 13.7, 3.4, 2.45, -0.36, 0, TAU); };
    const haste = () => rr(c, 7, 2.3, 1.7, 11.4, 0.5);
    const bandeira = () => { c.beginPath(); c.moveTo(8.3, 2.3); c.quadraticCurveTo(13.4, 4, 12.2, 9.8); c.quadraticCurveTo(11.4, 6.6, 8.3, 6.6); c.closePath(); };
    c.lineJoin = 'round';
    for (const f of [cabeca, haste, bandeira]) { f(); c.strokeStyle = OUT; c.lineWidth = 2.6; c.stroke(); }
    c.lineJoin = 'miter';
    for (const f of [bandeira, haste, cabeca]) { f(); c.fillStyle = '#ffffff'; c.fill(); }
    dentro(c, cabeca, () => {
      c.fillStyle = '#c9cad8'; c.beginPath(); c.ellipse(5.7, 14.9, 3.4, 2.3, -0.36, 0, TAU); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(4.2, 13.1, 2.7, 1.6, -0.36, 0, TAU); c.fill();
    });
    dentro(c, haste, () => { c.fillStyle = '#c9cad8'; c.fillRect(8, 2, 1, 12); });
    dentro(c, bandeira, () => { c.fillStyle = '#c9cad8'; c.beginPath(); c.moveTo(8, 5.4); c.quadraticCurveTo(11.8, 6, 12.8, 10.4); c.lineTo(8, 10.4); c.closePath(); c.fill(); });
  }

  // ---------- v0.20.4: ícones de equipamentos (Lote 3b) ----------
  // Cada equipamento tem o seu desenho em ICONE_EQUIP. Um equipamento novo, sem desenho próprio, usa o do tipo
  // (ICONE_TIPO) com a cor dele. Tudo cabe em 24×24.
  // Armas em diagonal: desenhadas em pé (ponta para cima, em y negativo, e cabo para baixo), em volta de (0, 0), e
  // giradas 45°, com o cabo embaixo à esquerda. Em pé, a luz vem da esquerda (girada, fica no alto à esquerda), e
  // tudo cabe no losango |x| + |y| < 15,5.
  const ICONE_EQUIP = {}, ICONE_TIPO = {}, ICONE_VISUAL = {};
  const OURO = '#e8c04a', COURO = '#6b4a2a', MADEIRA = '#8a6038', FERRO = '#9aa3ad';
  function iconeEquip(c, d, id) { (ICONE_EQUIP[id] || ICONE_VISUAL[d.visual] || ICONE_TIPO[d.tipo === 'arma' ? d.arma : d.tipo] || ICONE_TIPO.acessorio)(c, d); }
  function diagonal(c, fn) { c.save(); c.translate(12, 12); c.rotate(Math.PI / 4); fn(); c.restore(); }
  // volume() para o desenho em pé dentro de diagonal(): a luz e a luz de borda vêm da esquerda
  // lin: degradê da esquerda para a direita (hastes retas); aro: cor lisa com borda clara à esquerda e escura à direita (curvas finas)
  function volD(c, f, cor, caixa, op = {}) {
    if (op.lin || op.aro) {
      const [x, , w] = caixa;
      f(); c.fillStyle = op.aro ? cor : gradX(c, x, x + w, [[0, clareia(cor, op.luz ?? 0.32)], [0.45, cor], [1, sombreia(cor, op.sombra ?? 0.42)]]); c.fill();
      if (op.aro) borda(c, f, -0.75, 0, 'rgba(31,24,56,.38)', 1.1);
      if (op.textura) dentro(c, f, op.textura);
    } else volume(c, f, cor, caixa, { lx: 0.12, ly: 0.5, baixo: 0, ...op, brilho: 0, lw: 0 });
    if (op.brilho !== 0) borda(c, f, 0.85, 0, op.corBrilho || 'rgba(255,255,235,.55)', op.brilho ?? 0.8);
    if (op.lw !== 0) contorno(c, f, op.lw ?? 1.1);
  }
  // Pontos de uma curva de Bézier cúbica
  function curvaPts(p0, p1, p2, p3, n) {
    const r = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t;
      r.push([a * p0[0] + b * p1[0] + e * p2[0] + f * p3[0], a * p0[1] + b * p1[1] + e * p2[1] + f * p3[1]]);
    }
    return r;
  }
  // Faixa de largura variável ao longo de uma linha de pontos (braços de arco, hastes tortas); ws = meia-largura
  // redonda: a ponta final fica arredondada (orelhas, bigode)
  function tira(c, pts, ws, redonda) {
    const esq = [], dir = [];
    let angFim = 0;
    pts.forEach(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      esq.push([x + nx * ws[i], y + ny * ws[i]]); dir.push([x - nx * ws[i], y - ny * ws[i]]);
      angFim = Math.atan2(ny, nx);
    });
    c.beginPath();
    esq.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (redonda) { const [x, y] = pts[pts.length - 1]; c.arc(x, y, ws[ws.length - 1], angFim, angFim - Math.PI, true); }
    for (let i = dir.length - 1; i >= 0; i--) c.lineTo(dir[i][0], dir[i][1]);
    c.closePath();
  }
  // Estrela de n pontas (raios r1 e r2), só o caminho
  function estrelaN(c, x, y, r1, r2, n, giro = 0) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = giro - Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? r2 : r1; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    c.closePath();
  }
  // Coisas que ficam em pé na tela mesmo dentro de diagonal() (frasquinhos e moedas pendurados, notas, trevos)
  function emPe(c, x, y, fn) { c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); fn(); c.restore(); }
  // Lâmina em pé com o fio em x = meio: face esquerda clara, direita escura, reflexo e sombra perto da guarda
  function lamina(c, f, yt, yb, cor, o = {}) {
    const m = o.meio ?? 0, h = yb - yt;
    f(); c.fillStyle = cor; c.fill();
    dentro(c, f, () => {
      c.fillStyle = rgba(clareia(cor, 0.6), o.vidro ? 0.4 : 0.72); c.fillRect(-12, yt - 1, 12 + m, h + 2);
      c.fillStyle = rgba(sombreia(cor, 0.45), o.vidro ? 0.3 : 0.48); c.fillRect(m, yt - 1, 12, h + 2);
      if (o.textura) o.textura();
      if (o.reflexo !== 0) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(m - (o.reflexo ?? 1), yt + (o.ponta ?? 3.2), 0.5, Math.max(0, h - (o.ponta ?? 3.2) - 1.6)); }
      c.fillStyle = grad(c, yb - 2.4, yb, 'rgba(31,24,56,0)', 'rgba(31,24,56,.38)'); c.fillRect(-12, yb - 2.4, 24, 2.4);
    });
    if (o.sulco) { c.strokeStyle = rgba(sombreia(cor, 0.55), 0.55); c.lineWidth = 0.5; c.beginPath(); c.moveTo(m, yb - 0.5); c.lineTo(m, yt + o.sulco); c.stroke(); }
    contorno(c, f, o.lw ?? 1.15);
  }
  // Empunhadura com tiras enroladas
  function cabo(c, y0, y1, w, cor, voltas) {
    const f = () => rr(c, -w, y0, w * 2, y1 - y0, Math.min(w, 0.9));
    volD(c, f, cor, [-w, y0, w * 2, y1 - y0], { lin: true, luz: 0.45, sombra: 0.5, brilho: 0.45, lw: 1, textura: voltas ? () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.8); c.lineWidth = 0.45;
      for (let y = y0 + 0.8; y < y1 + 0.6; y += 1.25) { c.beginPath(); c.moveTo(-w - 0.4, y + 0.55); c.lineTo(w + 0.4, y - 0.55); c.stroke(); }
    } : undefined });
  }
  // Pedra redonda com brilho. emDiag: dentro de diagonal(), o brilho vai para a esquerda
  function joia(c, x, y, r, cor, emDiag) {
    volume(c, () => circ(c, x, y, r), cor, [x - r, y - r, r * 2, r * 2], { lw: Math.min(1, 0.35 + r * 0.3), brilho: 0, baixo: 0, luz: 0.6, lx: emDiag ? 0.15 : 0.3, ly: emDiag ? 0.5 : 0.3 });
    c.fillStyle = 'rgba(255,255,255,.9)'; circ(c, x - r * (emDiag ? 0.45 : 0.35), y - r * (emDiag ? 0.05 : 0.35), r * 0.32); c.fill();
  }
  function pomo(c, y, r, cor, pedra) {
    volD(c, () => circ(c, 0, y, r), cor, [-r, y - r, r * 2, r * 2], { luz: 0.55, lx: 0.2, ly: 0.4, brilho: 0.5, lw: 1 });
    if (pedra) joia(c, 0, y, r * 0.55, pedra, true);
  }
  // Guarda: reta, curva (pontas viradas para a lâmina) ou em asas
  function guarda(c, y, w, h, cor, forma) {
    let f;
    if (forma === 'curva') {
      f = () => {
        c.beginPath(); c.moveTo(-w, y - h * 1.15);
        c.quadraticCurveTo(-w * 0.6, y + h * 0.05, 0, y - h * 0.15); c.quadraticCurveTo(w * 0.6, y + h * 0.05, w, y - h * 1.15);
        c.quadraticCurveTo(w * 0.75, y + h * 1.05, 0, y + h * 0.75); c.quadraticCurveTo(-w * 0.75, y + h * 1.05, -w, y - h * 1.15);
        c.closePath();
      };
    } else if (forma === 'asas') {
      f = () => {
        c.beginPath(); c.moveTo(0, y + h * 0.75);
        c.quadraticCurveTo(-w * 0.55, y + h * 0.9, -w, y - h * 1.7);
        c.quadraticCurveTo(-w * 0.82, y - h * 0.5, -w * 0.62, y - h * 0.85);
        c.quadraticCurveTo(-w * 0.5, y - h * 0.2, -w * 0.32, y - h * 0.55);
        c.quadraticCurveTo(-w * 0.2, y - h * 0.1, 0, y - h * 0.4);
        c.quadraticCurveTo(w * 0.2, y - h * 0.1, w * 0.32, y - h * 0.55);
        c.quadraticCurveTo(w * 0.5, y - h * 0.2, w * 0.62, y - h * 0.85);
        c.quadraticCurveTo(w * 0.82, y - h * 0.5, w, y - h * 1.7);
        c.quadraticCurveTo(w * 0.55, y + h * 0.9, 0, y + h * 0.75);
        c.closePath();
      };
    } else f = () => rr(c, -w, y - h / 2, w * 2, h, h / 2);
    volD(c, f, cor, [-w, y - h, w * 2, h * 2], { luz: 0.55, brilho: 0.6, lw: 1.05 });
  }

  // ----- espadas e montantes -----
  // o = { lam, comp, larg, forma(yb, yt, w), opLam, guarda, formaGuarda, guardaW, guardaH, cabo, caboL, caboW, pomo,
  //       pomoR, joia, aura, naLamina(yb, yt, w), extra(yb, yt, w), dy }
  function espadaIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 0);
      const L = o.comp ?? 16, w = o.larg ?? 1.7, yb = 3, yt = yb - L, cl = o.caboL ?? 5.6;
      if (o.aura) aura(c, 0, yb - L * 0.5, L * 0.6, o.aura, 0.42);
      const f = o.forma ? () => o.forma(yb, yt, w) : () => poliR(c, [[-w, yb], [-w, yt + w * 2.3], [0, yt], [w, yt + w * 2.3], [w, yb]], 0.3);
      lamina(c, f, yt, yb, o.lam, { sulco: 3.4, ...o.opLam });
      if (o.naLamina) o.naLamina(yb, yt, w);
      cabo(c, yb + 0.9, yb + cl, o.caboW ?? 0.95, o.cabo ?? COURO, true);
      guarda(c, yb + 0.8, o.guardaW ?? 4.3, o.guardaH ?? 1.6, o.guarda ?? OURO, o.formaGuarda);
      pomo(c, yb + cl + 1.2, o.pomoR ?? 1.45, o.pomo ?? o.guarda ?? OURO, o.joia);
      if (o.extra) o.extra(yb, yt, w);
    });
  }
  ICONE_EQUIP.espadaCurta = (c) => espadaIc(c, { lam: '#dfe4ea', comp: 12, larg: 1.85, dy: -1, guarda: '#c9a13a', cabo: '#7a4d28', caboL: 5 });
  ICONE_EQUIP.espadaLonga = (c) => espadaIc(c, { lam: '#d2d9e2', comp: 17, larg: 1.65, dy: 1, guarda: FERRO, formaGuarda: 'curva', guardaW: 5, cabo: '#5a3a22', pomo: FERRO });
  ICONE_EQUIP.espadaAmbar = (c) => espadaIc(c, {
    lam: '#f0a030', comp: 15.6, larg: 1.95, dy: 0.4, aura: '#ffc04a', guarda: OURO, formaGuarda: 'curva', guardaW: 4.6, cabo: '#6a3a1a', joia: '#f0a030',
    opLam: { vidro: true, textura: () => {
      c.fillStyle = 'rgba(255,244,200,.9)';
      for (const [x, y, r] of [[-0.7, -2.6, 0.45], [0.6, -6, 0.35], [-0.4, -8.8, 0.3]]) { circ(c, x, y, r); c.fill(); }
      c.fillStyle = 'rgba(120,50,10,.45)'; circ(c, 0.8, -0.8, 0.5); c.fill();
    } },
    extra: (yb, yt) => estrela4(c, -2.8, yt + 4.2, 1.2, '#fff6c0'),
  });
  ICONE_EQUIP.espadaAlquimia = (c) => espadaIc(c, {
    lam: '#7ad0a0', comp: 15, larg: 1.8, dy: 0.5, guarda: '#b08a4a', cabo: '#2f5a4a', pomo: '#b08a4a', joia: '#5ae0a0',
    opLam: { textura: () => { c.fillStyle = 'rgba(225,255,240,.85)'; circ(c, -0.6, -4.4, 0.4); c.fill(); circ(c, 0.5, -7.8, 0.3); c.fill(); } },
    extra: (yb) => {
      // frasquinho pendurado na guarda e bolhas saindo da lâmina
      emPe(c, 4.4, yb + 2.4, () => {
        c.strokeStyle = OUT; c.lineWidth = 0.5; c.beginPath(); c.moveTo(0, -3.4); c.lineTo(0, -2.2); c.stroke();
        volume(c, () => circ(c, 0, 0.5, 1.55), '#5ae0a0', [-1.55, -1.05, 3.1, 3.1], { lw: 0.9, brilho: 0, luz: 0.6 });
        volume(c, () => rr(c, -0.6, -2.3, 1.2, 1.5, 0.4), '#eef6f2', [-0.6, -2.3, 1.2, 1.5], { lw: 0.8, brilho: 0, baixo: 0 });
        c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, -0.55, 0, 0.45); c.fill();
      });
      for (const [x, y, r] of [[-3, -7, 0.75], [-3.7, -9.8, 0.55], [-2.2, -12, 0.4]]) { circ(c, x, y, r); c.fillStyle = 'rgba(205,255,228,.8)'; c.fill(); c.strokeStyle = '#2f7a5a'; c.lineWidth = 0.35; c.stroke(); }
    },
  });
  ICONE_EQUIP.espadaPedra = (c) => espadaIc(c, {
    lam: '#a39a88', comp: 15, larg: 2.4, dy: 0.4, guarda: '#6a5a48', guardaW: 4.4, guardaH: 2.1, cabo: '#6a4a2a', pomo: '#8a8270',
    forma: (yb, yt) => poliR(c, [[-2.3, yb], [-2.6, yb - 4.6], [-2.1, yb - 7.4], [-2.5, yb - 10.4], [-1.2, yt + 1.4], [0.2, yt], [1.6, yt + 2.2], [2.4, yb - 9.6], [2, yb - 6.2], [2.5, yb - 3], [2.3, yb]], 0.45),
    opLam: { sulco: 0, reflexo: 1.6, textura: () => {
      c.strokeStyle = 'rgba(50,40,30,.6)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(-1.2, -2); c.lineTo(0.2, -3.6); c.lineTo(-0.3, -5.2); c.moveTo(0.6, -8.4); c.lineTo(1.4, -9.6); c.stroke();
      c.fillStyle = '#6a9a4a'; ell(c, -1.5, 1.7, 1.4, 0.9); c.fill(); c.fillStyle = '#8ac25a'; ell(c, -1.9, 1.3, 0.6, 0.4); c.fill();
    } },
  });
  ICONE_EQUIP.espadaFilosofal = (c) => espadaIc(c, {
    lam: '#c08ae0', comp: 16.4, larg: 1.95, dy: 0.7, aura: '#d8a0ff', guarda: OURO, formaGuarda: 'asas', guardaW: 5.3, guardaH: 1.7, cabo: '#4a2a5a', joia: '#e04050',
    opLam: { sulco: 0, textura: () => {
      c.strokeStyle = '#ffe27a'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(-0.75, -1.2); c.lineTo(0, -2.5); c.lineTo(0.75, -1.2); c.closePath(); c.stroke();
      circ(c, 0, -5.2, 0.7); c.stroke();
      c.beginPath(); c.moveTo(-0.75, -8.4); c.lineTo(0.75, -8.4); c.moveTo(0, -9.2); c.lineTo(0, -7.6); c.stroke();
    } },
    extra: (yb, yt) => { joia(c, 0, yb + 0.55, 1.05, '#e04050', true); estrela4(c, -3, yt + 3.6, 1.3, '#fff0ff'); estrela4(c, 3.1, yt + 8.2, 0.9, '#ffffff'); },
  });
  ICONE_EQUIP.montante = (c) => espadaIc(c, {
    lam: '#d6dde6', comp: 18, larg: 2.3, dy: 0.5, guarda: '#c9a13a', formaGuarda: 'curva', guardaW: 6.2, guardaH: 1.9, cabo: '#5a3a22', caboL: 8.2, caboW: 1.05, pomoR: 1.6,
    naLamina: (yb, yt, w) => { for (const s of [-1, 1]) { poli(c, [[s * (w - 0.2), yb - 3.2], [s * (w + 1.5), yb - 4.3], [s * (w - 0.2), yb - 5.2]]); pinta(c, '#c9a13a', 0.9); } },
  });
  ICONE_EQUIP.montanteRubro = (c) => espadaIc(c, {
    lam: '#e04050', comp: 18, larg: 2.3, dy: 0.5, aura: '#ff6a4a', guarda: '#4a3a48', formaGuarda: 'curva', guardaW: 6.2, guardaH: 1.9, cabo: '#2a1a24', caboL: 8.2, caboW: 1.05, pomo: OURO, pomoR: 1.6, joia: '#ff4a4a',
    forma: (yb, yt, w) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push([-w - Math.sin(i * 1.6) * 0.5, yb - (yb - yt - 3.8) * (i / 8)]);
      pts.push([0, yt]);
      for (let i = 8; i >= 0; i--) pts.push([w + Math.sin(i * 1.6 + 0.9) * 0.5, yb - (yb - yt - 3.8) * (i / 8)]);
      poliR(c, pts, 0.4);
    },
    opLam: { sulco: 0, textura: () => { c.fillStyle = 'rgba(255,200,110,.6)'; c.fillRect(-0.4, -11, 0.8, 12.4); } },
    extra: (yb, yt) => { c.fillStyle = '#ffb060'; for (const [x, y, r] of [[-3.6, yt + 5, 0.5], [3.4, yt + 9, 0.4], [-3.2, yt + 11.6, 0.35]]) { circ(c, x, y, r); c.fill(); } },
  });

  // ----- faca e adagas -----
  function facaIc(c, o) {
    diagonal(c, () => {
      c.translate(-0.4, o.dy ?? -0.2);
      const yb = 1.4, yt = -10.6;
      const f = () => { c.beginPath(); c.moveTo(-1.3, yb); c.lineTo(-1.3, yt + 2.4); c.quadraticCurveTo(-1.25, yt + 0.4, -0.2, yt); c.quadraticCurveTo(2.5, yt + 4.4, 2.15, yb); c.closePath(); };
      lamina(c, f, yt, yb, o.lam, { meio: 0.3, reflexo: 1, ponta: 3 });
      c.strokeStyle = rgba(sombreia(o.lam, 0.3), 0.6); c.lineWidth = 0.5; c.beginPath(); c.moveTo(-0.75, yb - 0.6); c.lineTo(-0.75, yt + 2.6); c.stroke();
      volD(c, () => rr(c, -1.7, yb - 0.3, 4.2, 1.7, 0.6), '#b8bec6', [-1.7, yb - 0.3, 4.2, 1.7], { lw: 1, luz: 0.6 });
      const fc = () => { c.beginPath(); c.moveTo(-1.5, yb + 1.3); c.lineTo(2.3, yb + 1.3); c.quadraticCurveTo(2.4, yb + 6.2, 1.7, yb + 8.6); c.quadraticCurveTo(0.3, yb + 9.6, -1.2, yb + 8.6); c.quadraticCurveTo(-1.7, yb + 5, -1.5, yb + 1.3); c.closePath(); };
      volD(c, fc, o.cabo ?? '#8a5a32', [-1.6, yb + 1.3, 4, 8.3], { lw: 1.05, luz: 0.4, textura: () => {
        c.strokeStyle = 'rgba(60,35,15,.35)'; c.lineWidth = 0.4;
        c.beginPath(); c.moveTo(-0.6, yb + 2); c.quadraticCurveTo(-0.9, yb + 5, -0.2, yb + 8); c.moveTo(1.3, yb + 2.2); c.quadraticCurveTo(1.6, yb + 5.5, 1, yb + 8.2); c.stroke();
      } });
      for (const y of [yb + 3.5, yb + 6.6]) { circ(c, 0.4, y, 0.55); c.fillStyle = '#e4e8ee'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.4; c.stroke(); }
    });
  }
  // o = { lam, yt, larg, forma(yb, yt, w), opLam, guarda, formaGuarda, guardaW, guardaH, cabo, caboL, pomo, pomoR, joia, aura, naLamina, extra, dy }
  function adagaIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 0.4);
      const yb = 1.6, yt = o.yt ?? -11.6, w = o.larg ?? 1.45, cl = o.caboL ?? 5;
      if (o.aura) aura(c, 0, (yb + yt) / 2, 7, o.aura, 0.4);
      const f = o.forma ? () => o.forma(yb, yt, w)
        : () => { c.beginPath(); c.moveTo(-w, yb); c.quadraticCurveTo(-w * 1.75, yb - 4.5, -w * 0.55, yt + 2.6); c.lineTo(0, yt); c.lineTo(w * 0.55, yt + 2.6); c.quadraticCurveTo(w * 1.75, yb - 4.5, w, yb); c.closePath(); };
      lamina(c, f, yt, yb, o.lam, { sulco: 2.6, ...o.opLam });
      if (o.naLamina) o.naLamina(yb, yt, w);
      cabo(c, yb + 0.8, yb + cl, o.caboW ?? 0.85, o.cabo ?? COURO, true);
      if (o.guarda !== null) guarda(c, yb + 0.7, o.guardaW ?? 3.2, o.guardaH ?? 1.4, o.guarda ?? FERRO, o.formaGuarda);
      pomo(c, yb + cl + 1, o.pomoR ?? 1.2, o.pomo ?? o.guarda ?? FERRO, o.joia);
      if (o.extra) o.extra(yb, yt, w);
    });
  }
  // Lâmina de ferrão: cone amarelo com faixas pretas e a ponta escura
  const formaFerrao = (c, yb, yt, w) => { c.beginPath(); c.moveTo(-w, yb); c.bezierCurveTo(-w * 1.05, yb - 5, -w * 0.5, yt + 3.5, 0.3, yt); c.bezierCurveTo(w * 0.45, yt + 3.5, w * 1.1, yb - 5, w, yb); c.closePath(); };
  const listrasFerrao = (c, yb, yt) => () => {
    c.fillStyle = 'rgba(42,30,26,.88)';
    for (const y of [yb - 2.6, yb - 5.4]) c.fillRect(-4, y, 8, 1.1);
    c.fillStyle = '#3a2e2a'; c.fillRect(-4, yt - 1, 8, 3.5);
  };
  ICONE_EQUIP.faca = (c) => facaIc(c, { lam: '#d4d9e0' });
  ICONE_EQUIP.adaga = (c) => adagaIc(c, { lam: '#dfe4ea', guarda: FERRO, cabo: '#6b4a2a' });
  ICONE_EQUIP.punhalMusgo = (c) => adagaIc(c, {
    lam: '#7ab04a', larg: 1.6, guarda: '#6a5a32', guardaW: 2.9, cabo: '#5a4024', pomo: '#7a5a32',
    forma: (yb, yt) => { c.beginPath(); c.moveTo(-0.8, yb); c.bezierCurveTo(-3.3, yb - 3, -2.7, yt + 4.4, 0, yt); c.bezierCurveTo(2.7, yt + 4.4, 3.3, yb - 3, 0.8, yb); c.closePath(); },
    opLam: { sulco: 0, reflexo: 1.3, textura: () => {
      c.strokeStyle = 'rgba(40,70,20,.6)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(0, 1.4); c.lineTo(0, -10.4);
      for (const y of [-1.4, -4, -6.6]) { c.moveTo(0, y); c.lineTo(-1.6, y - 1.5); c.moveTo(0, y - 0.6); c.lineTo(1.6, y - 2.1); }
      c.stroke();
    } },
    extra: (yb) => {
      // musgo na guarda e uma folhinha no cabo
      c.fillStyle = '#5a9a32'; for (const [x, y, r] of [[-2, yb + 0.2, 0.9], [-0.6, yb - 0.1, 0.8], [1.4, yb + 0.3, 0.85]]) { circ(c, x, y, r); c.fill(); }
      c.fillStyle = '#8ac25a'; circ(c, -2.2, yb - 0.1, 0.4); c.fill(); circ(c, 1.2, yb, 0.35); c.fill();
      folhaItem(c, 0.6, yb + 4.2, 3.2, yb + 2.6, 0.9, '#6aaa3a', 0.75);
    },
  });
  ICONE_EQUIP.ferraoReal = (c) => adagaIc(c, {
    lam: '#f2c230', larg: 1.75, yt: -12, guarda: OURO, guardaW: 2.6, guardaH: 1.5, cabo: '#2a2420', pomo: OURO, pomoR: 1.35, joia: '#e04050', aura: '#ffe27a',
    forma: (yb, yt, w) => formaFerrao(c, yb, yt, w), opLam: { sulco: 0, textura: listrasFerrao(c, 1.6, -12) },
    naLamina: (yb) => {
      // asas de vespa na guarda
      for (const s of [-1, 1]) {
        const fa = () => { c.save(); c.translate(s * 1.9, yb - 0.8); c.rotate(s * 0.42); c.beginPath(); c.ellipse(0, -2, 1.05, 2.4, 0, 0, TAU); c.restore(); };
        fa(); c.fillStyle = 'rgba(255,252,225,.92)'; c.fill();
        dentro(c, fa, () => { c.strokeStyle = 'rgba(160,130,60,.55)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(s * 1.9, yb - 0.8); c.lineTo(s * 2.9, yb - 4.2); c.stroke(); });
        contorno(c, fa, 0.85);
      }
    },
    extra: (yb, yt) => { estrela4(c, -2.6, yt + 3.4, 1.15, '#fff6c0'); },
  });
  ICONE_EQUIP.adagaFerrao = (c) => adagaIc(c, {
    lam: '#f2c230', larg: 1.6, guarda: '#3a3430', guardaW: 2.8, cabo: '#2a2420', pomo: '#3a3430',
    forma: (yb, yt, w) => formaFerrao(c, yb, yt, w), opLam: { sulco: 0, textura: listrasFerrao(c, 1.6, -11.6) },
  });

  // ----- cajados e cetros -----
  // o = { haste, w, yTopo, yPe, torto, nos, aneis, corAnel, pegada: [y0, y1, cor], aura, topo(yT), dy }
  function cajadoIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 0.4);
      const yT = o.yTopo ?? -6.6, yP = o.yPe ?? 13.4, w = o.w ?? 1.05, cor = o.haste ?? MADEIRA;
      if (o.aura) aura(c, 0, yT - 3.4, 6.6, o.aura, 0.5);
      const fh = o.torto
        ? () => tira(c, [[0.2, yP], [-0.5, yP - 5], [0.5, yT + 9], [-0.4, yT + 4], [0, yT]], [w * 0.95, w, w * 1.05, w, w * 1.15])
        : () => rr(c, -w, yT, w * 2, yP - yT, w);
      volD(c, fh, cor, [-w, yT, w * 2, yP - yT], { lin: !o.torto, aro: o.torto, luz: 0.4, lw: 1.1, textura: o.nos ? () => {
        c.fillStyle = rgba(sombreia(cor, 0.5), 0.7); for (const [x, y] of o.nos) { ell(c, x, y, 0.55, 0.85); c.fill(); }
      } : undefined });
      if (o.pegada) cabo(c, o.pegada[0], o.pegada[1], w + 0.2, o.pegada[2], true);
      for (const y of o.aneis || []) volD(c, () => rr(c, -w - 0.45, y - 0.7, w * 2 + 0.9, 1.4, 0.6), o.corAnel ?? OURO, [-w - 0.45, y - 0.7, w * 2 + 0.9, 1.4], { lw: 0.9, luz: 0.6, brilho: 0.4 });
      o.topo(yT);
    });
  }
  ICONE_EQUIP.cajado = (c) => cajadoIc(c, {
    torto: true, haste: '#8a6038', nos: [[-0.3, 3], [0.2, 9]], yTopo: -6.2,
    topo: (yT) => {
      traco(c, () => { c.beginPath(); c.moveTo(0, yT + 1.4); c.bezierCurveTo(0.3, yT - 3.2, -4.2, yT - 4.4, -4.1, yT - 1.3); c.bezierCurveTo(-4, yT + 0.6, -1.9, yT + 0.7, -2, yT - 1.1); }, 1.9, '#8a6038', 'rgba(255,230,190,.55)');
      folhaItem(c, 0.9, yT + 1.6, 4.3, yT - 1.4, 1.35, '#6aaa3a', 0.9);
      folhaItem(c, 0.8, yT + 3.6, 3.9, yT + 5.2, 1.05, '#5a9a32', 0.85);
    },
  });
  ICONE_EQUIP.cajadoCristal = (c) => cajadoIc(c, {
    haste: '#7a5432', yTopo: -5.2, aneis: [-4.2], corAnel: '#c9a13a', aura: '#8fd3ff',
    topo: (yT) => {
      for (const s of [-1, 1]) traco(c, () => { c.beginPath(); c.moveTo(s * 0.7, yT + 0.6); c.quadraticCurveTo(s * 3.4, yT - 1, s * 2.3, yT - 5); }, 0.85, '#7a5432');
      cristal(c, 0, yT + 0.2, 3.6, 7.6, 0, '#8fd3ff', 1.1);
      estrela4(c, -3.3, yT - 6.2, 1.2, '#ffffff');
    },
  });
  ICONE_EQUIP.cajadoCristalPuro = (c) => cajadoIc(c, {
    haste: '#e2e8f0', yTopo: -5, aneis: [-4.1, 6.4], corAnel: OURO, aura: '#bfe8ff',
    topo: (yT) => {
      cristal(c, -2.4, yT + 0.8, 2, 4.4, -0.5, '#a8dcff', 0.9);
      cristal(c, 2.4, yT + 0.8, 2, 4.4, 0.5, '#a8dcff', 0.9);
      cristal(c, 0, yT + 0.4, 4, 8.4, 0, '#cfeeff', 1.1);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.6; ell(c, 0, yT - 3.2, 4.1, 1.15); c.stroke();
      estrela4(c, -3.5, yT - 6.4, 1.3, '#ffffff'); estrela4(c, 3.4, yT - 1.8, 0.9, '#ffffff');
    },
  });
  ICONE_EQUIP.cetroArcano = (c) => cajadoIc(c, {
    haste: OURO, w: 0.95, yTopo: -4.6, yPe: 11.4, dy: 1.4, aura: '#ffd27a', pegada: [5, 10, '#5a3a8a'], aneis: [-3.7, 4.4, 10.9], corAnel: '#c9a13a',
    topo: (yT) => {
      const cy = yT - 4;
      for (const a of [-Math.PI / 2, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9]) {
        const ca = Math.cos(a), sa = Math.sin(a);
        poli(c, [[ca * 3.7 - sa * 0.9, cy + sa * 3.7 + ca * 0.9], [ca * 5.1, cy + sa * 5.1], [ca * 3.7 + sa * 0.9, cy + sa * 3.7 - ca * 0.9]]); pinta(c, OURO, 0.8);
      }
      c.strokeStyle = OUT; c.lineWidth = 2.7; circ(c, 0, cy, 3.5); c.stroke();
      c.strokeStyle = OURO; c.lineWidth = 1.3; c.stroke();
      c.strokeStyle = 'rgba(255,250,220,.85)'; c.lineWidth = 0.5; c.beginPath(); c.arc(0, cy, 3.5, Math.PI * 0.7, Math.PI * 1.3); c.stroke();
      joia(c, 0, cy, 2.1, '#9a5ae0', true);
      estrela4(c, -3.9, cy - 3.6, 1.1, '#ffffff');
    },
  });
  ICONE_EQUIP.cetroCeleste = (c) => cajadoIc(c, {
    haste: '#e6eef8', w: 0.95, yTopo: -4.4, yPe: 12, dy: 0.8, aura: '#a0d8ff', aneis: [-3.5, 3.6, 11.3], corAnel: OURO,
    topo: (yT) => {
      const cy = yT - 3.4;
      for (const s of [-1, 1]) {
        const fa = () => {
          c.beginPath(); c.moveTo(s * 0.9, cy + 1.2); c.quadraticCurveTo(s * 3, cy - 0.4, s * 4.4, cy - 3.2);
          c.quadraticCurveTo(s * 4.4, cy - 1.1, s * 3.8, cy - 0.5); c.quadraticCurveTo(s * 3.8, cy + 0.6, s * 2.9, cy + 0.8);
          c.quadraticCurveTo(s * 2.6, cy + 1.9, s * 1.5, cy + 2); c.closePath();
        };
        volD(c, fa, '#ffffff', [s > 0 ? 0.9 : -4.4, cy - 3.2, 3.5, 5.2], { luz: 0.2, sombra: 0.28, lw: 0.9, brilho: 0 });
      }
      estrelaN(c, 0, cy, 2.9, 1.25, 5);
      volD(c, () => estrelaN(c, 0, cy, 2.9, 1.25, 5), '#8fd3ff', [-2.9, cy - 2.9, 5.8, 5.8], { luz: 0.6, lw: 0.95, brilho: 0.5 });
      estrela4(c, -3.4, cy - 4, 1.1, '#ffffff'); estrela4(c, 3.6, cy + 2.4, 0.8, '#ffffff');
    },
  });

  // ----- arcos -----
  // Braços que afinam até as pontas, empunhadura no meio e a corda. o = { cor, A (meia altura), B (curva), xt (x das
  // pontas), rec (pontas viradas para a frente), wg, wp, pegada, corda, ponta(x, y, s), textura(s), atras(pts), extra(px, py), dx }
  function arcoIc(c, o) {
    diagonal(c, () => {
      c.translate(o.dx ?? 0.3, 0);
      const A = Math.min(o.A ?? 12, 12), B = o.B ?? 5.4, xt = o.xt ?? 1.5, wg = o.wg ?? 1.2, wp = o.wp ?? 0.5;
      const sup = o.rec
        ? curvaPts([-B, -2.2], [-B + 0.2, -A * 0.62], [xt + 1.2, -A * 0.74], [xt - 1, -A], 16)
        : curvaPts([-B, -2.2], [-B, -A * 0.58], [xt - 1.8, -A * 0.92], [xt, -A], 16);
      const ws = sup.map((p, i) => wg + (wp - wg) * Math.pow(i / (sup.length - 1), 0.85));
      const [px, py] = sup[sup.length - 1];
      if (o.atras) o.atras(sup, px, py);
      c.strokeStyle = OUT; c.lineWidth = 1.25; c.beginPath(); c.moveTo(px, py); c.lineTo(px, -py); c.stroke();
      c.strokeStyle = o.corda ?? '#f4efe2'; c.lineWidth = 0.55; c.stroke();
      for (const s of [1, -1]) {
        const pts = sup.map(([x, y]) => [x, y * s]);
        volD(c, () => tira(c, pts, ws), o.cor, [-B - wg, -A, B + xt + wg * 2, A * 2], { aro: true, lw: 1.1, brilho: 0.7, textura: o.textura ? () => o.textura(s, pts) : undefined });
      }
      const pg = o.pegada ?? COURO, fg = () => rr(c, -B - wg - 0.3, -2.7, wg * 2 + 0.6, 5.4, 0.9);
      volD(c, fg, pg, [-B - wg - 0.3, -2.7, wg * 2 + 0.6, 5.4], { lw: 1.05, luz: 0.45, textura: () => {
        c.strokeStyle = rgba(sombreia(pg, 0.6), 0.8); c.lineWidth = 0.45;
        for (let y = -2.2; y < 3; y += 1.1) { c.beginPath(); c.moveTo(-B - wg - 1, y - 0.4); c.lineTo(-B + wg + 1, y + 0.4); c.stroke(); }
      } });
      for (const s of [1, -1]) if (o.ponta) o.ponta(px, py * s, s);
      if (o.extra) o.extra(px, py, sup);
    });
  }
  const pontaBola = (c, cor) => (x, y) => { circ(c, x, y, 0.75); pinta(c, cor, 0.7); };
  // Nota musical (cabeça, haste e bandeirinha), em pé
  function nota(c, x, y, s, cor) {
    emPe(c, x, y, () => {
      c.scale(s, s);
      traco(c, () => { c.beginPath(); c.moveTo(1.1, 0.2); c.lineTo(1.1, -4); c.quadraticCurveTo(2.6, -3.2, 2.6, -1.6); }, 0.55, cor);
      c.save(); c.rotate(-0.35); ell(c, 0, 0.5, 1.3, 0.95); c.restore(); pinta(c, cor, 0.8);
    });
  }
  ICONE_EQUIP.arcoCurto = (c) => arcoIc(c, { cor: '#a8743e', A: 10.6, B: 4.6, xt: 1.8, pegada: '#6b4a2a', ponta: pontaBola(c, '#c9a13a') });
  ICONE_EQUIP.arcoComposto = (c) => arcoIc(c, {
    cor: '#7a4d28', A: 12, B: 5, rec: true, pegada: '#a03a32',
    textura: (s, pts) => { c.strokeStyle = 'rgba(240,200,140,.55)'; c.lineWidth = 0.45; c.beginPath(); pts.slice(1, 14).forEach(([x, y], i) => (i ? c.lineTo(x + 0.55, y) : c.moveTo(x + 0.55, y))); c.stroke(); },
    ponta: (x, y, s) => { c.save(); c.translate(x, y); c.rotate(s * 0.9); rr(c, -0.7, -1.4, 1.4, 2.8, 0.6); c.restore(); pinta(c, '#efe3c4', 0.8); },
  });
  ICONE_EQUIP.arcoGalhada = (c) => arcoIc(c, {
    cor: '#efe3c4', A: 12, B: 5.4, wg: 1.3, pegada: '#7a4d28',
    atras: (sup) => {
      // pontas da galhada nas costas do arco
      for (const s of [1, -1]) for (const i of [5, 10]) {
        const [x, y] = sup[i], a = sup[i - 1], b = sup[i + 1], dx = b[0] - a[0], dy = (b[1] - a[1]) * s, L = Math.hypot(dx, dy);
        const nx = (dy / L) * s, ny = (-dx / L) * s;
        const yy = y * s, tx = x + nx * 2.6 - (dx / L) * 1.2, ty = yy + ny * 2.6 - (dy / L) * 1.2;
        const pts = curvaPts([x, yy], [x + nx * 1, yy + ny * 1], [x + nx * 1.9, yy + ny * 1.9], [tx, ty], 5);
        volD(c, () => tira(c, pts, [0.75, 0.62, 0.5, 0.38, 0.24, 0.08]), '#efe3c4', [tx - 1, ty - 1, 2, 2], { aro: true, lw: 0.85, brilho: 0.5 });
      }
    },
    textura: (s, pts) => { c.fillStyle = 'rgba(150,120,80,.4)'; for (const i of [3, 7, 11]) { const [x, y] = pts[i]; ell(c, x, y, 0.5, 0.3); c.fill(); } },
    ponta: pontaBola(c, '#d8c8a0'),
  });
  ICONE_EQUIP.arcoLongo = (c) => arcoIc(c, { cor: '#6a4424', A: 13, B: 5, xt: 2.2, wg: 1.1, pegada: '#c8a050', ponta: pontaBola(c, '#4a3020') });
  ICONE_EQUIP.arcoTrapaceiro = (c) => arcoIc(c, {
    cor: '#5a4a3a', A: 11.4, B: 5.2, pegada: '#4a2a5a',
    textura: (s, pts) => { c.strokeStyle = 'rgba(190,120,230,.6)'; c.lineWidth = 0.5; c.beginPath(); pts.slice(2, 12).forEach(([x, y], i) => (i ? c.lineTo(x - 0.4, y) : c.moveTo(x - 0.4, y))); c.stroke(); },
    ponta: (x, y, s) => { poli(c, [[x - 0.8, y + s * 0.8], [x - 0.6, y - s * 1.5], [x + 0.8, y + s * 0.4]]); pinta(c, '#dfe4ea', 0.8); },
    extra: () => joia(c, -5.2, 0, 1, '#b05ae0', true),
  });
  ICONE_EQUIP.arcoTeia = (c) => arcoIc(c, {
    cor: '#5d8e3a', A: 12, B: 5.2, pegada: '#3a5a2a', corda: '#ffffff',
    atras: (sup, px, py) => {
      // fios de teia entre o arco e a corda
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.4;
      for (const s of [1, -1]) {
        c.beginPath();
        for (const [i, t] of [[4, 0.32], [8, 0.6], [12, 0.84]]) { const [x, y] = sup[i]; c.moveTo(x, y * s); c.lineTo(px, py * t * s); }
        c.stroke();
        c.beginPath(); const p1 = sup[6], p2 = sup[10];
        c.moveTo(p1[0] + 1.4, p1[1] * s); c.quadraticCurveTo((p1[0] + px) / 2 + 0.6, p1[1] * 0.9 * s, px, py * 0.46 * s);
        c.moveTo(p2[0] + 0.8, p2[1] * s); c.quadraticCurveTo((p2[0] + px) / 2 + 0.5, p2[1] * 0.95 * s, px, py * 0.72 * s);
        c.stroke();
      }
    },
    ponta: pontaBola(c, '#e8e8e0'),
  });
  ICONE_EQUIP.arcoReal = (c) => arcoIc(c, {
    cor: '#c89a40', A: 12.4, B: 5.4, pegada: '#3a4a8a',
    textura: (s, pts) => { c.strokeStyle = 'rgba(255,245,200,.7)'; c.lineWidth = 0.4; for (const i of [3, 7, 11]) { const [x, y] = pts[i]; c.beginPath(); c.arc(x, y, 0.7, 0, Math.PI * 1.4); c.stroke(); } },
    ponta: (x, y, s) => { c.save(); c.translate(x, y); c.rotate(s > 0 ? 0 : Math.PI); estrelaN(c, 0, -0.4, 1.5, 0.55, 3); c.restore(); pinta(c, OURO, 0.8); },
    extra: () => { joia(c, -5.6, 0, 1.05, '#e04050', true); estrela4(c, -2.4, -9, 1.1, '#fff6c0'); },
  });
  ICONE_EQUIP.arcoMelodico = (c) => arcoIc(c, {
    cor: '#d070b0', A: 12, B: 4.8, rec: true, pegada: '#7a3a8a',
    atras: (sup, px, py) => {
      c.strokeStyle = 'rgba(255,235,250,.8)'; c.lineWidth = 0.35;
      for (const dx of [-1.3, -2.6]) { c.beginPath(); c.moveTo(px + dx * 0.6, py * 0.9); c.lineTo(px + dx, 0); c.lineTo(px + dx * 0.6, -py * 0.9); c.stroke(); }
    },
    ponta: (x, y, s) => { c.save(); c.translate(x, y); c.rotate(s * 0.9); rr(c, -0.65, -1.3, 1.3, 2.6, 0.6); c.restore(); pinta(c, OURO, 0.8); },
    extra: () => { nota(c, 5.6, -3.4, 0.9, '#ffd84a'); nota(c, 5, 4.6, 0.7, '#ffffff'); },
  });
  ICONE_EQUIP.arcoFortuna = (c) => arcoIc(c, {
    cor: '#e8c04a', A: 11.6, B: 5.2, pegada: '#3a8a4a',
    ponta: pontaBola(c, '#fff0a0'),
    extra: (px, py) => {
      // trevo de quatro folhas na empunhadura e moedas penduradas na ponta de baixo
      emPe(c, -5.4, 0, () => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; circ(c, Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.95); pinta(c, '#5ac85a', 0.6); } c.fillStyle = '#c8f0a0'; circ(c, 0, 0, 0.45); c.fill(); });
      emPe(c, -4.2, 2.4, () => {
        c.strokeStyle = OUT; c.lineWidth = 0.45; c.beginPath(); c.moveTo(0, -0.6); c.lineTo(-0.7, 2.2); c.moveTo(0, -0.6); c.lineTo(1, 1.6); c.stroke();
        for (const [x, y] of [[-0.7, 3], [1.1, 2.4]]) { circ(c, x, y, 1.05); pinta(c, '#ffd84a', 0.7); c.fillStyle = '#c8901c'; circ(c, x, y, 0.42); c.fill(); }
      });
      estrela4(c, -2.2, -9.4, 1.1, '#fff6c0');
    },
  });

  // n raios em volta de (0, y), da distância r0 até r1, com meia-largura w na base (sol da maça)
  function raios(c, y, n, giro, r0, r1, w, cor) {
    for (let k = 0; k < n; k++) {
      const a = giro + (k * TAU) / n, ca = Math.cos(a), sa = Math.sin(a);
      const fr = () => poliR(c, [[ca * r0 - sa * w, y + sa * r0 + ca * w], [ca * r1, y + sa * r1], [ca * r0 + sa * w, y + sa * r0 - ca * w]], 0.35);
      volD(c, fr, cor(k), [-r1, y - r1, r1 * 2, r1 * 2], { luz: 0.55, lw: 0.6, brilho: 0 });
    }
  }
  // ----- maças -----
  // o = { haste, metal, pegada, aura, cabeca(yC), yC, dy }
  function macaIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 0.4);
      const yC = o.yC ?? -8, yb = 11.4, yt = yC + 2, metal = o.metal ?? FERRO;
      if (o.aura) aura(c, 0, yC, 6, o.aura, 0.45);
      volD(c, () => rr(c, -0.95, yt, 1.9, yb - yt, 0.9), o.haste ?? MADEIRA, [-0.95, yt, 1.9, yb - yt], { lin: true, luz: 0.4, lw: 1.05 });
      cabo(c, yb - 5.4, yb - 0.4, 1.1, o.pegada ?? COURO, true);
      pomo(c, yb + 0.5, 1.2, metal);
      volD(c, () => rr(c, -1.6, yC + 2.7, 3.2, 1.5, 0.7), metal, [-1.6, yC + 2.7, 3.2, 1.5], { lw: 1, luz: 0.55 });
      o.cabeca(yC);
    });
  }
  ICONE_EQUIP.maca = (c) => macaIc(c, {
    metal: '#c9a13a',
    cabeca: (y) => {
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 3; circ(c, Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 0.95); pinta(c, '#c9a13a', 0.8); }
      volD(c, () => circ(c, 0, y, 3.5), '#e8dfc4', [-3.5, y - 3.5, 7, 7], { luz: 0.4, lw: 1.15 });
      joia(c, 0, y, 1.15, '#c9a13a', true);
    },
  });
  ICONE_EQUIP.macaPesada = (c) => macaIc(c, {
    metal: '#7a828c', pegada: '#4a3020',
    cabeca: (y) => {
      for (const s of [-1, 1]) volD(c, () => poliR(c, [[s * 1.4, y - 4], [s * 4.3, y - 2.2], [s * 4.3, y + 1.3], [s * 1.4, y + 3]], 0.5), '#b8b0a0', [s > 0 ? 1.4 : -4.3, y - 4, 2.9, 7], { luz: 0.35, lw: 1.05 });
      volD(c, () => rr(c, -1.8, y - 4.6, 3.6, 7.6, 1.2), '#c4bcac', [-1.8, y - 4.6, 3.6, 7.6], { luz: 0.5, lw: 1.1 });
      c.strokeStyle = 'rgba(255,255,240,.6)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-4, y - 1.6); c.lineTo(-4, y + 0.8); c.stroke();
      volD(c, () => circ(c, 0, y - 5.2, 1), '#7a828c', [-1, y - 6.2, 2, 2], { lw: 0.9 });
    },
  });
  ICONE_EQUIP.macaSagrada = (c) => macaIc(c, {
    haste: '#efe4c8', metal: OURO, pegada: '#3a5aa0', aura: '#fff0a0',
    cabeca: (y) => {
      raios(c, y, 8, 0, 1.8, 5, 1.35, () => OURO);
      volD(c, () => circ(c, 0, y, 2.5), '#f6eabc', [-2.5, y - 2.5, 5, 5], { luz: 0.5, lw: 0.9 });
      joia(c, 0, y, 1.35, '#6ab8ff', true);
      estrela4(c, -4.1, y - 3.5, 1, '#ffffff');
    },
  });
  ICONE_EQUIP.macaMusgo = (c) => macaIc(c, {
    haste: '#7a5a32', metal: '#7a6a4a', pegada: '#4a5a2a',
    cabeca: (y) => {
      const fk = () => { c.beginPath(); c.ellipse(0, y - 0.4, 3.3, 4.4, 0, 0, TAU); };
      volD(c, fk, '#7a5a32', [-3.3, y - 4.8, 6.6, 8.8], { luz: 0.35, lw: 1.15, textura: () => {
        c.strokeStyle = 'rgba(50,30,15,.45)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-1.2, y + 2.8); c.quadraticCurveTo(-1.8, y, -1, y - 2.6); c.moveTo(1.1, y + 3); c.quadraticCurveTo(1.6, y + 0.6, 0.9, y - 1.6); c.stroke();
        c.fillStyle = '#5a9a32'; ell(c, -1, y - 3.6, 3.4, 2); c.fill(); c.fillStyle = '#7ab84a'; ell(c, -1.8, y - 4.2, 1.6, 0.9); c.fill();
      } });
      // cogumelinho de lado
      emPe(c, 3, y + 0.8, () => {
        volume(c, () => rr(c, -0.45, -0.4, 0.9, 1.7, 0.4), '#f4ecd8', [-0.45, -0.4, 0.9, 1.7], { lw: 0.6, brilho: 0, baixo: 0 });
        volume(c, () => { c.beginPath(); c.ellipse(0, -0.4, 1.5, 1.1, 0, Math.PI, 0); c.closePath(); }, '#d94a3a', [-1.5, -1.5, 3, 1.1], { lw: 0.7, brilho: 0, baixo: 0 });
        c.fillStyle = '#fbf6ea'; circ(c, -0.5, -0.9, 0.3); c.fill();
      });
    },
  });
  ICONE_EQUIP.macaAurora = (c) => macaIc(c, {
    haste: '#f4ecd0', metal: OURO, pegada: '#d07090', aura: '#ffd8a0',
    cabeca: (y) => {
      for (const s of [-1, 1]) {
        const fa = () => { c.beginPath(); c.moveTo(s * 1.2, y + 3.3); c.quadraticCurveTo(s * 3.6, y + 3, s * 4.4, y + 0.6); c.quadraticCurveTo(s * 3.6, y + 2.2, s * 3.2, y + 2); c.quadraticCurveTo(s * 2.8, y + 3.4, s * 1.4, y + 4); c.closePath(); };
        volD(c, fa, '#ffffff', [s > 0 ? 1.2 : -4.4, y + 0.6, 3.2, 3.4], { luz: 0.2, sombra: 0.25, lw: 0.8, brilho: 0 });
      }
      raios(c, y - 0.4, 4, Math.PI / 4, 1.8, 4.1, 1.15, () => '#f4a0b0');
      raios(c, y - 0.4, 4, 0, 1.8, 5.3, 1.45, () => '#ffe39a');
      volD(c, () => circ(c, 0, y - 0.4, 2.4), '#fff6dc', [-2.4, y - 2.8, 4.8, 4.8], { luz: 0.5, lw: 0.9 });
      joia(c, 0, y - 0.4, 1.3, '#ffd84a', true);
      estrela4(c, -3.9, y - 3.6, 1, '#ffffff');
    },
  });

  // ----- machados -----
  // o = { lam, metal, haste, pegada, duplo, ponta, aura, esc, dx, dy, extra }
  function machadoIc(c, o) {
    diagonal(c, () => {
      c.translate(o.dx ?? 0.4, o.dy ?? 0.6);
      const s = o.esc ?? 1, yTop = -11.4, yb = 13.4;
      c.scale(s, s);
      if (o.aura) aura(c, -2.6, -7.4, 7, o.aura, 0.45);
      volD(c, () => rr(c, -0.95, yTop, 1.9, yb - yTop, 0.9), o.haste ?? MADEIRA, [-0.95, yTop, 1.9, yb - yTop], { lin: true, luz: 0.4, lw: 1.05, textura: () => {
        c.strokeStyle = 'rgba(60,35,15,.3)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-0.3, yTop + 2); c.lineTo(-0.3, yb - 1); c.stroke();
      } });
      if (o.pegada) cabo(c, yb - 5, yb - 0.2, 1.1, o.pegada, true);
      if (o.ponta) { poli(c, [[-0.9, yTop + 1], [0, yTop - 2.2], [0.9, yTop + 1]]); pinta(c, o.metal ?? FERRO, 0.9); }
      for (const sx of o.duplo ? [-1, 1] : [-1]) {
        const f = () => { c.beginPath(); c.moveTo(sx * 1.2, -9.8); c.quadraticCurveTo(sx * 3, -10.4, sx * 4.6, -11); c.quadraticCurveTo(sx * 7.7, -7.4, sx * 6.6, -3); c.quadraticCurveTo(sx * 3.4, -4.4, sx * 1.2, -4.8); c.closePath(); };
        volD(c, f, o.lam, [sx > 0 ? 1.2 : -7.4, -11, 6.2, 8], { luz: 0.5, lw: 1.15, brilho: 0.5, textura: () => {
          c.strokeStyle = rgba(clareia(o.lam, 0.75), 0.9); c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(sx * 4.6, -11); c.quadraticCurveTo(sx * 7.7, -7.4, sx * 6.6, -3); c.stroke();
          if (o.vidro) { c.fillStyle = 'rgba(255,244,200,.85)'; circ(c, sx * 3.6, -8.4, 0.4); c.fill(); circ(c, sx * 4.6, -5.6, 0.3); c.fill(); }
        } });
      }
      volD(c, () => rr(c, -1.65, -10.6, 3.3, 6.6, 0.8), o.metal ?? FERRO, [-1.65, -10.6, 3.3, 6.6], { luz: 0.5, lw: 1.05 });
      c.fillStyle = '#e8ecf0'; for (const y of [-9, -6.2]) { circ(c, 0, y, 0.45); c.fill(); }
      if (o.extra) o.extra();
    });
  }
  ICONE_EQUIP.machado = (c) => machadoIc(c, { lam: '#cfd5dc', metal: '#7a828c' });
  ICONE_EQUIP.machadoGuerra = (c) => machadoIc(c, { lam: '#a4adb8', metal: '#5e6670', haste: '#5a3a22', pegada: '#3a2a1e', duplo: true, ponta: true, dy: 1 });
  ICONE_EQUIP.machadoAmbar = (c) => machadoIc(c, { lam: '#f0a030', metal: '#c9a13a', haste: '#6a3a1a', pegada: '#4a2a14', vidro: true, aura: '#ffc04a', extra: () => estrela4(c, -6, -10, 1.1, '#fff6c0') });
  ICONE_EQUIP.machadinhaLenhador = (c) => machadoIc(c, { lam: '#cfd5dc', metal: '#7a828c', haste: '#a8743e', pegada: '#7a2f3a', esc: 0.82, dx: 0.6, dy: 1.2 });

  // ----- martelos -----
  function marteloIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 1.4);
      if (o.aura) aura(c, 0, -8.6, 5.6, o.aura, 0.45);
      volD(c, () => rr(c, -0.95, -7.2, 1.9, 19.6, 0.9), o.haste ?? MADEIRA, [-0.95, -7.2, 1.9, 19.6], { lin: true, luz: 0.4, lw: 1.05 });
      cabo(c, 7.6, 12.2, 1.1, o.pegada ?? COURO, true);
      const f = () => poliR(c, [[-4.8, -11.4], [1.4, -11.4], [4.9, -10], [4.9, -7.8], [1.4, -6.4], [-4.8, -6.4]], 0.5);
      volD(c, f, o.cabeca, [-4.8, -11.4, 9.7, 5], { luz: 0.45, lw: 1.15, brilho: 0.55, textura: () => {
        c.fillStyle = o.face ?? rgba(clareia(o.cabeca, 0.6), 0.8); c.fillRect(-4.8, -11.4, 1.3, 5);
        if (o.desenho) o.desenho();
      } });
      volD(c, () => rr(c, -1.4, -6.9, 2.8, 1.5, 0.6), o.metal ?? '#5e6670', [-1.4, -6.9, 2.8, 1.5], { lw: 0.9 });
      if (o.extra) o.extra();
    });
  }
  ICONE_EQUIP.martelo = (c) => marteloIc(c, { cabeca: '#9aa3ad' });
  ICONE_EQUIP.marteloMestre = (c) => marteloIc(c, {
    cabeca: '#e8a040', face: 'rgba(255,170,70,.95)', metal: '#8a5a20', pegada: '#7a2f3a', aura: '#ffb060', dy: 1.8,
    desenho: () => {
      // bigorna gravada
      c.fillStyle = 'rgba(90,50,10,.6)'; poli(c, [[-1.8, -9.9], [2.2, -9.9], [1.6, -9.1], [0.6, -9.1], [0.9, -7.9], [-0.9, -7.9], [-0.6, -9.1], [-1.4, -9.1]]); c.fill();
    },
    extra: () => { c.fillStyle = '#ffd070'; for (const [x, y, r] of [[-6.2, -10, 0.5], [-6.4, -7.4, 0.4], [-4.6, -12, 0.35]]) { circ(c, x, y, r); c.fill(); } estrela4(c, 5.2, -9.2, 0.9, '#fff6c0'); },
  });

  // ----- katares -----
  function katarIc(c, o) {
    diagonal(c, () => {
      c.translate(0, o.dy ?? 0.6);
      const yb = 1.8, yt = -14, w = 3.1, barra = o.barra ?? '#8a929c';
      if (o.aura) aura(c, 0, -5, 6, o.aura, 0.45);
      if (o.atras) o.atras(yb, yt);
      const f = () => poliR(c, [[-w, yb], [-0.5, yt + 1.2], [0, yt], [0.5, yt + 1.2], [w, yb]], 0.3);
      lamina(c, f, yt, yb, o.lam, { sulco: 2, reflexo: 1.2, ponta: 4.2, vidro: o.vidro });
      for (const s of [-1, 1]) volD(c, () => rr(c, s * 3.5 - 0.75, yb - 0.4, 1.5, 9, 0.7), barra, [s * 3.5 - 0.75, yb - 0.4, 1.5, 9], { lw: 1, luz: 0.5 });
      volD(c, () => rr(c, -4.4, yb - 0.5, 8.8, 1.9, 0.8), barra, [-4.4, yb - 0.5, 8.8, 1.9], { lw: 1.05, luz: 0.55 });
      const pg = o.pegada ?? '#7a2f3a';
      volD(c, () => rr(c, -2.8, 5.9, 5.6, 2, 0.9), pg, [-2.8, 5.9, 5.6, 2], { lw: 1, textura: () => {
        c.strokeStyle = rgba(sombreia(pg, 0.6), 0.8); c.lineWidth = 0.45; for (let x = -2.2; x < 3; x += 1.1) { c.beginPath(); c.moveTo(x - 0.4, 5.6); c.lineTo(x + 0.4, 8.2); c.stroke(); }
      } });
      for (const s of [-1, 1]) { circ(c, s * 3.5, yb + 8.6, 0.85); pinta(c, o.ponteira ?? '#c9a13a', 0.8); }
      if (o.extra) o.extra(yb, yt);
    });
  }
  ICONE_EQUIP.katar = (c) => katarIc(c, { lam: '#d0d7e0' });
  ICONE_EQUIP.katarFantasma = (c) => katarIc(c, {
    lam: '#c8c0ff', vidro: true, barra: '#5a4a7a', pegada: '#2e2440', ponteira: '#a090e0', aura: '#b0a0ff',
    atras: (yb, yt) => {
      // fiapos de fumaça saindo da lâmina
      c.strokeStyle = 'rgba(220,214,255,.8)'; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(-2.4, -2); c.bezierCurveTo(-4.4, -4, -2.8, -6.4, -4.6, -8.6);
      c.moveTo(2.2, -4); c.bezierCurveTo(4.2, -6, 2.6, -8.4, 4, -10.2);
      c.moveTo(-1, yt + 5); c.bezierCurveTo(-2.4, yt + 3.8, -1.4, yt + 2.8, -2.4, yt + 1.8); c.stroke();
    },
    extra: (yb, yt) => { estrela4(c, -2.8, yt + 6, 1, '#ffffff'); },
  });

  // ----- livros -----
  // Livro fechado, de frente e um pouco de lado: contracapa e folhas aparecendo à direita e embaixo
  function livroIc(c, o) {
    const cor = o.cor;
    if (o.aura) aura(c, 12, 12, 11, o.aura, 0.4);
    rr(c, 6.4, 3.6, 14.4, 18.4, 1.6); pinta(c, sombreia(cor, 0.4), 1.2);
    poli(c, [[18.4, 4.4], [20, 5.4], [20, 21], [18.4, 21.4]]); c.fillStyle = '#f2e6c8'; c.fill();
    c.fillStyle = '#f2e6c8'; c.fillRect(6.6, 19.8, 12, 1.6);
    c.strokeStyle = 'rgba(150,120,80,.6)'; c.lineWidth = 0.35; for (const x of [18.9, 19.4]) { c.beginPath(); c.moveTo(x, 5.6); c.lineTo(x, 20.6); c.stroke(); }
    const fc = () => rr(c, 3.4, 2.4, 15.4, 18.6, 1.6);
    volume(c, fc, cor, [3.4, 2.4, 15.4, 18.6], { lw: 1.3, luz: 0.32, sombra: 0.4, textura: () => {
      c.fillStyle = rgba(sombreia(cor, 0.4), 0.7); c.fillRect(3.4, 2.4, 2.4, 18.6);
      c.fillStyle = 'rgba(255,255,240,.25)'; c.fillRect(5.8, 2.4, 0.6, 18.6);
      c.strokeStyle = rgba(sombreia(cor, 0.5), 0.6); c.lineWidth = 0.4; for (const y of [5, 18.4]) { c.beginPath(); c.moveTo(3.6, y); c.lineTo(5.6, y); c.stroke(); }
      for (const [x, y, sx, sy] of [[18.8, 2.4, -1, 1], [18.8, 21, -1, -1]]) { poli(c, [[x, y], [x + sx * 3.4, y], [x, y + sy * 3.4]]); c.fillStyle = o.cantos ?? OURO; c.fill(); }
      if (o.capa) o.capa();
    } });
    if (o.extra) o.extra();
  }
  ICONE_EQUIP.grimorio = (c) => livroIc(c, {
    cor: '#4a8a5a', cantos: '#c9a13a',
    capa: () => {
      c.strokeStyle = '#e8c04a'; c.lineWidth = 0.8; circ(c, 12.2, 11.4, 3.6); c.stroke();
      c.lineWidth = 0.5; circ(c, 12.2, 11.4, 2.5); c.stroke();
      c.fillStyle = '#f4ecd8'; ell(c, 12.2, 11.4, 2, 1.2); c.fill();
      c.fillStyle = '#3a6a2a'; circ(c, 12.2, 11.4, 0.85); c.fill(); c.fillStyle = OUT; circ(c, 12.2, 11.4, 0.4); c.fill();
    },
    extra: () => {
      // fecho de couro com fivela
      volume(c, () => rr(c, 15.6, 9.8, 5.6, 3.2, 1), '#7a4d28', [15.6, 9.8, 5.6, 3.2], { lw: 1, brilho: 0, baixo: 0, luz: 0.4 });
      volume(c, () => rr(c, 15, 9.4, 2.6, 4, 0.8), '#c9a13a', [15, 9.4, 2.6, 4], { lw: 0.9, brilho: 0, baixo: 0, luz: 0.6 });
    },
  });
  ICONE_EQUIP.tomoArcano = (c) => livroIc(c, {
    cor: '#7a4ab0', aura: '#c8a0ff',
    capa: () => {
      c.fillStyle = 'rgba(140,230,255,.35)'; circ(c, 12, 11.6, 4.6); c.fill();
      estrelaN(c, 12, 11.6, 4.2, 1.7, 4); c.fillStyle = '#ffe48a'; c.fill(); c.strokeStyle = '#a07a20'; c.lineWidth = 0.4; c.stroke();
      c.strokeStyle = '#8ce6ff'; c.lineWidth = 0.55; circ(c, 12, 11.6, 4.6); c.stroke();
    },
    extra: () => {
      // fita marcadora saindo embaixo
      poli(c, [[14.2, 20.6], [16, 20.6], [16, 22.6], [15.1, 21.9], [14.2, 22.6]]); pinta(c, '#e04a6a', 0.8);
      estrela4(c, 20.6, 3.6, 1.4, '#ffffff', 0.4); estrela4(c, 2.6, 13, 0.9, '#e8d8ff');
    },
  });

  // ----- manoplas -----
  // Punho fechado visto de frente: dedos em cima, polegar à esquerda e o punho (cano) embaixo
  function punhoIc(c, x, y, s, cor, o = {}) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const metal = o.metal ?? '#cfd5dc';
    const fp = () => { c.beginPath(); c.moveTo(-3.6, 3.4); c.lineTo(3.6, 3.4); c.lineTo(4.4, 8); c.lineTo(-4.4, 8); c.closePath(); };
    volume(c, fp, sombreia(cor, 0.15), [-4.4, 3.4, 8.8, 4.6], { lw: 1.05, brilho: 0, luz: 0.3, textura: () => { c.fillStyle = 'rgba(255,255,240,.35)'; c.fillRect(-4.4, 3.6, 8.8, 0.7); } });
    if (o.asa) for (const sx of [-1, 1]) { const fa = () => { c.beginPath(); c.moveTo(sx * 3.6, 5); c.quadraticCurveTo(sx * 6.4, 4.4, sx * 7, 1.6); c.quadraticCurveTo(sx * 5.8, 3, sx * 5.4, 2.8); c.quadraticCurveTo(sx * 5, 4.4, sx * 3.8, 6.4); c.closePath(); }; volume(c, fa, '#ffffff', [-7, 1.6, 14, 4.8], { lw: 0.8, brilho: 0, baixo: 0, luz: 0.2, sombra: 0.25 }); }
    const fm = () => rr(c, -3.8, -2.6, 7.6, 6.4, 2);
    volume(c, fm, cor, [-3.8, -2.6, 7.6, 6.4], { lw: 1.15, luz: 0.42, brilho: 0.8 });
    for (let i = 0; i < 4; i++) {
      const fx = -3.1 + i * 2.05, fd = () => rr(c, fx - 1, -5.8, 2.05, 4, 1);
      volume(c, fd, cor, [fx - 1, -5.8, 2.05, 4], { lw: 1, luz: 0.5, brilho: 0.6, baixo: 0.15 });
      joia(c, fx, -4.4, 0.55, metal);
    }
    const fpo = () => rr(c, -5.2, -1.4, 2.6, 4.4, 1.2);
    volume(c, fpo, cor, [-5.2, -1.4, 2.6, 4.4], { lw: 1, luz: 0.45, brilho: 0.6 });
    if (o.joia) joia(c, 0.3, 0.8, 1.2, o.joia);
    c.restore();
  }
  function manoplaIc(c, o) {
    punhoIc(c, 15.6, 9.6, 0.86, sombreia(o.cor, 0.12), o);
    punhoIc(c, 9.2, 13.2, 1, o.cor, o);
    if (o.extra) o.extra();
  }
  ICONE_EQUIP.manoplas = (c) => manoplaIc(c, { cor: '#e8b040' });
  ICONE_EQUIP.manoplasCelestes = (c) => manoplaIc(c, { cor: '#ffd84a', metal: '#ffffff', asa: true, joia: '#6ab8ff', extra: () => { estrela4(c, 20.4, 3.2, 1.3, '#ffffff', 0.4); estrela4(c, 3, 3.8, 1, '#fff6c0'); } });

  // Tipos de arma sem desenho próprio (armas novas): a forma do tipo com a cor do equipamento
  ICONE_TIPO.espada = (c, d) => espadaIc(c, { lam: d.cor || '#dfe4ea' });
  ICONE_TIPO.montante = (c, d) => espadaIc(c, { lam: d.cor || '#dfe4ea', comp: 18, larg: 2.3, dy: 0.5, formaGuarda: 'curva', guardaW: 6.2, guardaH: 1.9, caboL: 8.2, caboW: 1.05, pomoR: 1.6 });
  ICONE_TIPO.faca = (c, d) => facaIc(c, { lam: d.cor || '#d4d9e0' });
  ICONE_TIPO.adagas = (c, d) => adagaIc(c, { lam: d.cor || '#dfe4ea' });
  ICONE_TIPO.cajado = (c, d) => cajadoIc(c, { yTopo: -5.2, topo: (yT) => joia(c, 0, yT - 2.6, 2.6, d.cor || '#8fd3ff', true) });
  ICONE_TIPO.arco = (c, d) => arcoIc(c, { cor: d.cor || '#a8743e' });
  ICONE_TIPO.maca = (c, d) => macaIc(c, { cabeca: (y) => volD(c, () => circ(c, 0, y, 3.5), d.cor || '#c8ccd2', [-3.5, y - 3.5, 7, 7], { lw: 1.15 }) });
  ICONE_TIPO.machado = (c, d) => machadoIc(c, { lam: d.cor || '#cfd5dc' });
  ICONE_TIPO.martelo = (c, d) => marteloIc(c, { cabeca: d.cor || '#9aa3ad' });
  ICONE_TIPO.katar = (c, d) => katarIc(c, { lam: d.cor || '#d0d7e0' });
  ICONE_TIPO.livro = (c, d) => livroIc(c, { cor: d.cor || '#4a8a5a' });
  ICONE_TIPO.manoplas = (c, d) => manoplaIc(c, { cor: d.cor || '#e8b040' });

  // ----- chapéus e enfeites de rosto -----
  // Vistos de frente e um pouco de cima, com a luz no alto à esquerda. ICONE_VISUAL tem um desenho por visual (a forma
  // que o herói veste), pintado com a cor do equipamento: um chapéu novo com um visual que já existe ganha o desenho
  // certo. Os que têm enfeite só deles ficam em ICONE_EQUIP.
  // Faixa entre os arcos da frente de duas elipses de mesmo centro x e mesmos raios (fitas, aros, bandas)
  function faixaArcos(c, x, y0, y1, rx, ry) {
    c.beginPath(); c.ellipse(x, y0, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y1); c.ellipse(x, y1, rx, ry, 0, 0, Math.PI); c.closePath();
  }
  // Quanto o arco da frente de uma elipse desce no ponto px (enfeites que seguem a curva)
  const arcoFrente = (x, rx, ry, px) => ry * Math.sqrt(Math.max(0, 1 - ((px - x) / rx) ** 2));
  // Aba de chapéu: a beirada escura embaixo dá a espessura; a copa faz sombra à direita
  function abaIc(c, x, y, rx, ry, cor, o = {}) {
    const fb = () => ell(c, x, y + (o.esp ?? 1), rx, ry);
    fb(); c.fillStyle = sombreia(cor, 0.45); c.fill(); contorno(c, fb, 1.2);
    const f = () => ell(c, x, y, rx, ry);
    volume(c, f, cor, [x - rx, y - ry, rx * 2, ry * 2], { lw: 1.2, luz: o.luz ?? 0.35, sombra: 0.4, brilho: 0, baixo: 0, lx: 0.3, ly: 0.1, textura: () => {
      if (o.textura) o.textura();
      if (o.copa) { c.fillStyle = 'rgba(31,24,56,.3)'; ell(c, x + o.copa * 0.42, y + ry * 0.18, o.copa * 1.15, ry * 0.68); c.fill(); }
      c.strokeStyle = 'rgba(255,252,235,.5)'; c.lineWidth = 0.55; c.beginPath(); c.ellipse(x, y, rx - 0.55, ry - 0.5, 0, Math.PI * 0.62, Math.PI * 1.12); c.stroke();
    } });
  }
  // Fita em volta da copa (chamada por dentro da copa, que a recorta)
  function fitaIc(c, x, y0, y1, rx, ry, cor) {
    faixaArcos(c, x, y0, y1, rx, ry);
    c.fillStyle = gradX(c, x - rx, x + rx, [[0, clareia(cor, 0.3)], [0.45, cor], [1, sombreia(cor, 0.45)]]); c.fill();
    c.lineWidth = 0.45;
    c.strokeStyle = 'rgba(255,250,230,.5)'; c.beginPath(); c.ellipse(x, y0 + 0.35, rx, ry, 0, Math.PI, 0, true); c.stroke();
    c.strokeStyle = 'rgba(31,24,56,.5)'; c.beginPath(); c.ellipse(x, y0, rx, ry, 0, Math.PI, 0, true); c.stroke();
  }
  // Lua crescente
  function luaIc(c, x, y, r, cor) {
    c.save(); circ(c, x, y, r); c.clip();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.moveTo(x + r * 1.32, y - r * 0.3); c.arc(x + r * 0.5, y - r * 0.3, r * 0.82, 0, TAU);
    c.fillStyle = cor; c.fill('evenodd');
    c.restore();
  }

  // Chapéu de palha: aba larga, copa redonda e fita; a palha trançada em riscos finos
  ICONE_VISUAL.palha = (c, d) => {
    const cor = d.cor || '#e8c86a', trama = rgba(sombreia(cor, 0.5), 0.5);
    abaIc(c, 12, 15.2, 10.8, 4.5, cor, { copa: 5.8, textura: () => {
      c.strokeStyle = trama; c.lineWidth = 0.4;
      for (const k of [0.68, 0.85]) { ell(c, 12, 15.2, 10.8 * k, 4.5 * k); c.stroke(); }
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, ca = Math.cos(a), sa = Math.sin(a); c.beginPath(); c.moveTo(12 + ca * 7.4, 15.2 + sa * 3.1); c.lineTo(12 + ca * 10.8, 15.2 + sa * 4.5); c.stroke(); }
    } });
    const fc = () => { c.beginPath(); c.moveTo(6.2, 14.2); c.bezierCurveTo(6, 8.2, 8.4, 4.8, 12, 4.8); c.bezierCurveTo(15.6, 4.8, 18, 8.2, 17.8, 14.2); c.ellipse(12, 14.2, 5.8, 2, 0, 0, Math.PI); c.closePath(); };
    volume(c, fc, cor, [6, 4.8, 12, 11.4], { lw: 1.2, luz: 0.42, brilho: 0.7, textura: () => {
      c.strokeStyle = trama; c.lineWidth = 0.4;
      for (const y of [6.9, 8.9]) { c.beginPath(); c.ellipse(12, y, 6.4, 1.8, 0, Math.PI, 0, true); c.stroke(); }
      for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) { const px = 6.9 + i * 1.45 + k * 0.72, py = 7.9 + k * 2 + arcoFrente(12, 6.4, 1.8, px); c.beginPath(); c.moveTo(px, py - 0.5); c.lineTo(px, py + 0.5); c.stroke(); }
      fitaIc(c, 12, 11.2, 14.2, 6.2, 2, '#c2453b');
    } });
  };

  // Bandana amarrada: um aro de pano visto de cima, com o nó e as duas pontas à direita
  function bandanaIc(c, o) {
    c.save(); c.translate(-0.5, 0);
    const cor = o.cor, x = 10.4, yt = 9.4, yb = 13.6, rx = 7.8, ry = 3.2, esc = sombreia(cor, 0.45);
    const estampa = () => {
      if (!o.bolinhas) return;
      c.fillStyle = o.bolinhas;
      for (let i = 0; i < 12; i++) for (let k = 0; k < 9; k++) { circ(c, 1.2 + i * 2 + (k % 2), 4 + k * 1.5, 0.38); c.fill(); }
    };
    // as duas pontas do nó, atrás do aro
    const p1 = () => { c.beginPath(); c.moveTo(17.4, 10.4); c.quadraticCurveTo(20.8, 10, 23.2, 12.2); c.lineTo(21.8, 14.4); c.quadraticCurveTo(20, 12.6, 17.4, 12.8); c.closePath(); };
    const p2 = () => { c.beginPath(); c.moveTo(18, 11.8); c.quadraticCurveTo(20.6, 14, 21.2, 17.8); c.lineTo(18.8, 18.4); c.quadraticCurveTo(18.6, 15.4, 16.6, 13.4); c.closePath(); };
    for (const f of [p2, p1]) volume(c, f, cor, [16.6, 10, 6.6, 8.4], { lw: 1, luz: 0.3, sombra: 0.45, brilho: 0, baixo: 0.2, textura: estampa });
    // o aro: a parede de dentro aparece pela abertura, e o meio é vazado
    const silh = () => { c.beginPath(); c.ellipse(x, yt, rx, ry, 0, Math.PI, 0); c.lineTo(x + rx, yb); c.ellipse(x, yb, rx, ry, 0, 0, Math.PI); c.closePath(); };
    silh(); c.fillStyle = grad(c, yt - ry, yb, sombreia(cor, 0.3), sombreia(cor, 0.6)); c.fill();
    const abertura = () => ell(c, x, yt, rx, ry), fundo = () => { c.beginPath(); c.ellipse(x, yb, rx, ry, 0, Math.PI, 0); };
    c.save(); c.globalCompositeOperation = 'destination-out';
    dentro(c, abertura, () => { fundo(); c.lineTo(x + rx, 24); c.lineTo(x - rx, 24); c.closePath(); c.fill(); });
    c.restore();
    dentro(c, abertura, () => { fundo(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); });
    contorno(c, silh, 1.2);
    // a frente do aro
    const fr = () => { c.beginPath(); c.ellipse(x, yt, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, yb); c.ellipse(x, yb, rx, ry, 0, 0, Math.PI); c.closePath(); };
    fr(); c.fillStyle = gradX(c, x - rx, x + rx, [[0, clareia(cor, 0.32)], [0.4, cor], [1, sombreia(cor, 0.42)]]); c.fill();
    dentro(c, fr, () => {
      if (o.bolinhas) { c.fillStyle = o.bolinhas; for (let i = 0; i < 9; i++) { const px = x - rx + 0.6 + i * 1.85, a = arcoFrente(x, rx, ry, px); for (let k = 0; k < 3; k++) { circ(c, px + (k % 2) * 0.9, yt + a + 1 + k * 1.3, 0.38); c.fill(); } } }
      c.strokeStyle = rgba(esc, 0.75); c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(17.6, 11.2); c.quadraticCurveTo(14.8, 13.6, 11.6, 13.8); c.moveTo(17.6, 12.6); c.quadraticCurveTo(15.6, 15.2, 13, 15.8); c.moveTo(4.6, 12.6); c.quadraticCurveTo(6, 14.2, 6.4, 16.2); c.stroke();
      c.strokeStyle = 'rgba(255,250,235,.5)'; c.beginPath(); c.ellipse(x, yt + 0.4, rx, ry, 0, Math.PI, 0, true); c.stroke();
      c.fillStyle = grad(c, yb, yb + ry, 'rgba(31,24,56,0)', 'rgba(31,24,56,.25)'); c.fillRect(0, yb, 24, ry + 1);
    });
    contorno(c, fr, 1.2);
    volume(c, () => ell(c, 17.9, 11.7, 1.9, 1.7), cor, [16, 10, 3.8, 3.4], { lw: 1, luz: 0.45, brilho: 0, baixo: 0 });
    if (o.extra) o.extra(x, yt + ry, yb + ry);
    c.restore();
  }
  ICONE_VISUAL.bandana = (c, d) => bandanaIc(c, { cor: d.cor || '#c2453b', bolinhas: 'rgba(255,248,235,.8)' });
  ICONE_EQUIP.bandanaGuarda = (c, d) => bandanaIc(c, { cor: d.cor, extra: (x, y0, y1) => {
    // distintivo da guarda: escudinho dourado com uma estrela
    const ym = (y0 + y1) / 2;
    const f = () => { c.beginPath(); c.moveTo(x - 1.7, ym - 1.9); c.lineTo(x + 1.7, ym - 1.9); c.lineTo(x + 1.7, ym - 0.1); c.quadraticCurveTo(x + 1.6, ym + 1.6, x, ym + 2.3); c.quadraticCurveTo(x - 1.6, ym + 1.6, x - 1.7, ym - 0.1); c.closePath(); };
    volume(c, f, OURO, [x - 1.7, ym - 1.9, 3.4, 4.2], { lw: 0.8, luz: 0.55, brilho: 0, baixo: 0 });
    estrelaN(c, x, ym, 1.1, 0.48, 5); c.fillStyle = '#fff6c8'; c.fill();
  } });

  // Elmo de metal: cúpula com crista, aro com rebites e, se quiser, o protetor de nariz
  function elmoIc(c, o) {
    const cor = o.cor, x = 12, rx = o.rx ?? 8.2, yt = o.yt ?? 4.2, yb = o.yb ?? 14.4, ry = 2.5, corAro = o.aro ?? sombreia(cor, 0.1);
    if (o.atras) o.atras();
    const fd = () => { c.beginPath(); c.moveTo(x - rx, yb); c.bezierCurveTo(x - rx, yt + 3.4, x - rx * 0.55, yt, x, yt); c.bezierCurveTo(x + rx * 0.55, yt, x + rx, yt + 3.4, x + rx, yb); c.ellipse(x, yb, rx, ry, 0, 0, Math.PI); c.closePath(); };
    volume(c, fd, cor, [x - rx, yt, rx * 2, yb + ry - yt], { lw: 1.2, luz: 0.6, sombra: 0.5, brilho: 0.8, lx: 0.3, ly: 0.2, raio: 0.95, textura: () => {
      c.fillStyle = 'rgba(31,24,56,.18)'; ell(c, x + rx * 0.62, yb - 1.4, rx * 0.42, 4.6); c.fill();
      reflexo(c, x - rx * 0.46, yt + 3.8, 1.2, 2.4, 0.5, 0.8);
    } });
    if (o.crista !== false) volD(c, () => { c.beginPath(); c.moveTo(x - 0.7, yt + 0.15); c.lineTo(x + 0.7, yt + 0.15); c.lineTo(x + 1.1, yb + 0.4); c.lineTo(x - 1.1, yb + 0.4); c.closePath(); }, o.crista ?? clareia(cor, 0.08), [x - 1.1, yt, 2.2, yb - yt], { lin: true, lw: 0.8, brilho: 0.5, luz: 0.5 });
    if (o.nasal) volD(c, () => rr(c, x - 1.1, yb + 1.4, 2.2, 5.4, 1), corAro, [x - 1.1, yb + 1.4, 2.2, 5.4], { lin: true, lw: 1, brilho: 0.5 });
    const fb = () => faixaArcos(c, x, yb - 1.9, yb + 0.7, rx + 0.5, ry);
    volume(c, fb, corAro, [x - rx - 0.5, yb - 1.9, (rx + 0.5) * 2, 2.6 + ry], { lw: 1.1, luz: 0.55, sombra: 0.45, brilho: 0, baixo: 0, textura: () => {
      c.strokeStyle = 'rgba(255,255,240,.6)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(x, yb - 1.55, rx + 0.5, ry, 0, Math.PI, 0, true); c.stroke();
    } });
    if (o.rebites !== false) for (const t of [-0.8, -0.42, 0.42, 0.8]) joia(c, x + t * (rx + 0.5), yb - 0.6 + ry * Math.sqrt(1 - t * t), 0.6, clareia(corAro, 0.25));
    if (o.frente) o.frente(x, yb - 0.6 + ry);
  }
  // Asa de penas presa em (x, y), aberta para o lado s (−1 esquerda, 1 direita) e para cima
  function asinhaIc(c, x, y, s, e = 1) {
    const X = (v) => x + s * v * e, Y = (v) => y + v * e;
    const f = () => { c.beginPath(); c.moveTo(X(0), Y(0)); c.bezierCurveTo(X(1.4), Y(-3.4), X(3.2), Y(-6.6), X(6), Y(-8)); c.quadraticCurveTo(X(5.6), Y(-5.6), X(4.4), Y(-4.6)); c.quadraticCurveTo(X(5), Y(-3), X(3.6), Y(-2.2)); c.quadraticCurveTo(X(3.8), Y(-0.6), X(2.2), Y(0)); c.quadraticCurveTo(X(1.4), Y(1.2), X(0), Y(1.2)); c.closePath(); };
    volume(c, f, '#ffffff', [Math.min(X(0), X(6)), Y(-8), 6 * e, 9.2 * e], { lw: 0.9, luz: 0.2, sombra: 0.3, brilho: 0, baixo: 0, textura: () => {
      c.strokeStyle = 'rgba(120,140,190,.55)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(X(1), Y(-0.4)); c.quadraticCurveTo(X(2.8), Y(-2.6), X(4.4), Y(-4.6)); c.moveTo(X(0.8), Y(0.4)); c.quadraticCurveTo(X(2.2), Y(-0.8), X(3.6), Y(-2.2)); c.stroke();
    } });
  }
  // Chifre de osso que sai do lado s do elmo e sobe
  function chifreIc(c, s) {
    const X = (v) => 12 + s * v;
    const pts = curvaPts([X(5.6), 12.2], [X(9.4), 11.6], [X(10.8), 7], [X(8.6), 1.8], 10);
    const ws = pts.map((p, i) => 2.3 * (1 - i / 10) + 0.12);
    const f = () => tira(c, pts, ws);
    volume(c, f, '#efe3c4', [Math.min(X(5.6), X(10.8)), 1.8, 5.2, 10.4], { lw: 1, luz: 0.35, sombra: 0.45, brilho: 0, baixo: 0, textura: () => {
      c.strokeStyle = 'rgba(150,115,70,.6)'; c.lineWidth = 0.5;
      for (const i of [2, 3, 4, 5]) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], [px, py] = pts[i], L = Math.hypot(bx - ax, by - ay), k = ws[i] + 0.3;
        c.beginPath(); c.moveTo(px - ((by - ay) / L) * k, py + ((bx - ax) / L) * k); c.lineTo(px + ((by - ay) / L) * k, py - ((bx - ax) / L) * k); c.stroke();
      }
    } });
  }
  ICONE_VISUAL.elmo = (c, d) => elmoIc(c, { cor: d.cor || '#aab1ba', nasal: true });
  ICONE_VISUAL.chifres = (c, d) => elmoIc(c, { cor: d.cor || '#aab1ba', rx: 7.2, atras: () => { chifreIc(c, -1); chifreIc(c, 1); } });
  ICONE_EQUIP.elmoCeleste = (c, d) => elmoIc(c, {
    cor: d.cor, rx: 7.2, aro: OURO, crista: OURO, rebites: false,
    atras: () => { asinhaIc(c, 6.4, 11.6, -1, 0.85); asinhaIc(c, 17.6, 11.6, 1, 0.85); },
    frente: (x, y) => { joia(c, x, y, 1.5, '#6ab8ff'); estrela4(c, 19.6, 15.8, 1.2, '#ffffff', 0.4); },
  });

  // Chapéu pontudo de mago: aba larga, cone com a ponta caída e fita dourada
  function pontudoIc(c, o) {
    const cor = o.cor;
    abaIc(c, 12, 17.8, 10.7, 3.8, cor, { copa: 5.6 });
    volume(c, o.cone, cor, [6.4, 2, 13.4, 16.6], { lw: 1.2, luz: 0.42, sombra: 0.5, brilho: 0.7, lx: 0.2, ly: 0.45, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.6); c.lineWidth = 0.6; c.beginPath(); c.moveTo(10.4, 6.6); c.quadraticCurveTo(12.4, 5.2, 14.4, 6.8); c.stroke();
      if (o.enfeite) o.enfeite();
      fitaIc(c, 12, 14, 16.8, 6.2, 1.7, o.fita ?? OURO);
    } });
    if (o.extra) o.extra();
  }
  ICONE_VISUAL.mago = (c, d) => pontudoIc(c, { cor: d.cor || '#3f6ab0', cone: () => {
    c.beginPath(); c.moveTo(6.4, 16.8); c.bezierCurveTo(7.4, 12.6, 9, 8, 11, 5.2); c.quadraticCurveTo(13, 2.4, 16.8, 2); c.quadraticCurveTo(14.4, 3.8, 13.8, 6.6);
    c.bezierCurveTo(14.6, 10.4, 16.6, 13.8, 17.6, 16.8); c.ellipse(12, 16.8, 5.6, 1.7, 0, 0, Math.PI); c.closePath();
  } });
  ICONE_VISUAL.estrelado = (c, d) => pontudoIc(c, {
    cor: d.cor || '#2f3f8a',
    cone: () => {
      c.beginPath(); c.moveTo(6.4, 16.8); c.bezierCurveTo(7, 12.2, 8.2, 7, 10.6, 4.2); c.quadraticCurveTo(14.4, 0.4, 19.8, 4.6); c.quadraticCurveTo(15.6, 3.6, 14, 6.8);
      c.bezierCurveTo(14.8, 10.6, 16.6, 14, 17.6, 16.8); c.ellipse(12, 16.8, 5.6, 1.7, 0, 0, Math.PI); c.closePath();
    },
    enfeite: () => {
      luaIc(c, 11.2, 10.8, 2, '#ffe48a');
      for (const [x, y, r] of [[14.6, 12.2, 1.1], [9.2, 13.6, 0.9], [12.6, 7.4, 0.8], [16.6, 4.6, 0.7]]) estrela4(c, x, y, r, '#ffe48a');
      c.fillStyle = '#ffe48a'; for (const [x, y] of [[8.6, 10.6], [14.8, 9.4], [11.4, 5.6], [16.2, 14.4]]) { circ(c, x, y, 0.35); c.fill(); }
    },
    extra: () => { estrelaN(c, 20, 5.8, 1.7, 0.75, 5); c.fillStyle = '#ffe48a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.6; c.stroke(); },
  });

  // Tiara: aro fino visto de cima, com um enfeite na frente
  function tiaraIc(c, o) {
    const x = 12, y = 13.4, rx = 9.4, ry = 3.9, ouro = o.aro ?? OURO;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI, 0);
    c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke(); c.strokeStyle = sombreia(ouro, 0.4); c.lineWidth = 1; c.stroke();
    if (o.atras) o.atras(x, y + ry);
    const fa = () => faixaArcos(c, x, y - 0.8, y + 0.8, rx + 0.2, ry);
    volume(c, fa, ouro, [x - rx, y, rx * 2, ry + 1], { lw: 1, luz: 0.6, sombra: 0.4, brilho: 0, baixo: 0, textura: () => { c.strokeStyle = 'rgba(255,255,235,.75)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(x, y - 0.45, rx + 0.2, ry, 0, Math.PI, 0, true); c.stroke(); } });
    // pontinhas com pérolas dos lados
    for (const t of [-0.56, 0.56]) {
      const px = x + t * rx, py = y + arcoFrente(x, rx, ry, px) - 0.5;
      volume(c, () => poli(c, [[px - 1.1, py], [px, py - 2.6], [px + 1.1, py]]), ouro, [px - 1.1, py - 2.6, 2.2, 2.6], { lw: 0.8, luz: 0.55, brilho: 0, baixo: 0 });
      joia(c, px, py - 3.1, 0.85, o.perola ?? '#fbf6ea');
    }
    o.enfeite(x, y + ry);
  }
  ICONE_VISUAL.tiara = (c, d) => tiaraIc(c, { aro: d.cor || OURO, enfeite: (x, yb) => {
    const f = () => { c.beginPath(); c.moveTo(x, 3.8); c.bezierCurveTo(x + 2.2, 6.4, x + 4, 9.6, x + 2.6, 13); c.quadraticCurveTo(x + 1.8, 15.6, x, yb + 0.6); c.quadraticCurveTo(x - 1.8, 15.6, x - 2.6, 13); c.bezierCurveTo(x - 4, 9.6, x - 2.2, 6.4, x, 3.8); c.closePath(); };
    volume(c, f, d.cor || OURO, [x - 3.4, 3.8, 6.8, yb - 3.2], { lw: 1.1, luz: 0.6, sombra: 0.45, brilho: 0.6, textura: () => {
      c.strokeStyle = rgba(sombreia(d.cor || OURO, 0.5), 0.7); c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(x, 5.8); c.bezierCurveTo(x + 1.6, 7.8, x + 2.6, 10, x + 1.6, 12.8); c.quadraticCurveTo(x + 1, 14.6, x, 15.8); c.quadraticCurveTo(x - 1, 14.6, x - 1.6, 12.8); c.bezierCurveTo(x - 2.6, 10, x - 1.6, 7.8, x, 5.8); c.stroke();
    } });
    aura(c, x, 11.2, 5, '#bfeaff', 0.5);
    joia(c, x, 11.2, 2.3, '#8fd3ff');
    estrela4(c, x + 4.6, 4.6, 1.3, '#ffffff', 0.4); estrela4(c, x - 5, 7.4, 0.9, '#fff6c0');
  } });
  ICONE_VISUAL.estelar = (c, d) => tiaraIc(c, { aro: '#c9a13a', atras: (x) => aura(c, x, 10.6, 9, '#fff2a0', 0.55), enfeite: (x, yb) => {
    volD(c, () => rr(c, x - 0.8, 13.8, 1.6, yb - 13.4, 0.6), '#c9a13a', [x - 0.8, 13.8, 1.6, yb - 13.4], { lin: true, lw: 0.8, brilho: 0 });
    const f = () => estrelaN(c, x, 9.8, 5.8, 2.5, 5);
    volume(c, f, d.cor || '#ffe48a', [x - 5.8, 4, 11.6, 11], { lw: 1.1, luz: 0.5, sombra: 0.35, brilho: 0.7, textura: () => {
      c.strokeStyle = 'rgba(200,140,40,.55)'; c.lineWidth = 0.45;
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; c.beginPath(); c.moveTo(x, 9.8); c.lineTo(x + Math.cos(a) * 5.2, 9.8 + Math.sin(a) * 5.2); c.stroke(); }
    } });
    reflexo(c, x - 1.4, 8.2, 0.9, 0.5, -0.6, 0.85);
    estrela4(c, 20.4, 4.2, 1.4, '#ffffff', 0.4); estrela4(c, 3.8, 6.4, 1, '#ffffff', 0.35);
  } });

  // Capuz de frente: a abertura do rosto escura, as dobras do pano e o fecho embaixo
  function capuzIc(c, o) {
    const cor = o.cor, yA = o.yA ?? 7.6, yF = 19.8;
    if (o.atras) o.atras();
    const fh = () => { c.beginPath(); c.moveTo(12, 2.4); c.bezierCurveTo(17.2, 2.4, 19.6, 6.8, 19.8, 11.8); c.bezierCurveTo(20, 15.4, 21.4, 18.2, 22.4, 21.2); c.quadraticCurveTo(17, 22.8, 12, 22.8); c.quadraticCurveTo(7, 22.8, 1.6, 21.2); c.bezierCurveTo(2.6, 18.2, 4, 15.4, 4.2, 11.8); c.bezierCurveTo(4.4, 6.8, 6.8, 2.4, 12, 2.4); c.closePath(); };
    volume(c, fh, cor, [1.6, 2.4, 20.8, 20.4], { lw: 1.2, luz: o.luz ?? 0.4, sombra: 0.45, brilho: 0.7, corBrilho: o.corBrilho, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.55); c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(6.6, 5.6); c.quadraticCurveTo(4.6, 11.6, 5.4, 18.8); c.moveTo(17.4, 5.6); c.quadraticCurveTo(19.4, 11.6, 18.6, 18.8);
      c.moveTo(3.4, 19.4); c.quadraticCurveTo(5.4, 20.6, 7, 22.4); c.moveTo(20.6, 19.4); c.quadraticCurveTo(18.6, 20.6, 17, 22.4); c.stroke();
      if (o.textura) o.textura();
    } });
    const ym = (yA + yF) / 2 + 0.6;
    const fa = () => { c.beginPath(); c.moveTo(12, yA); c.bezierCurveTo(15.4, yA, 16.8, yA + 2.8, 16.8, ym); c.bezierCurveTo(16.8, yF - 2, 14.6, yF, 12, yF); c.bezierCurveTo(9.4, yF, 7.2, yF - 2, 7.2, ym); c.bezierCurveTo(7.2, yA + 2.8, 8.6, yA, 12, yA); c.closePath(); };
    fa(); c.fillStyle = grad(c, yA, yF, '#0a0710', '#2c2436'); c.fill();
    if (o.barra) { fa(); c.strokeStyle = OUT; c.lineWidth = 2.8; c.stroke(); c.strokeStyle = o.barra; c.lineWidth = 1.3; c.stroke(); }
    else contorno(c, fa, 1.1);
    if (o.rosto) o.rosto();
    joia(c, 12, 21.2, 1.2, o.fecho ?? '#cfd5dc');
  }
  ICONE_VISUAL.capuz = (c, d) => capuzIc(c, { cor: d.cor || '#2c2a33', luz: 0.55, corBrilho: 'rgba(205,195,255,.42)', barra: '#7a2f3a' });
  ICONE_VISUAL.lobo = (c, d) => {
    const cor = d.cor || '#9a9da7', claro = clareia(cor, 0.5);
    capuzIc(c, {
      cor, yA: 11.6,
      atras: () => {
        for (const s of [-1, 1]) {
          const X = (v) => 12 + s * v;
          volume(c, () => poli(c, [[X(2.4), 5.6], [X(6.4), 1.4], [X(7.9), 7.2]]), cor, [Math.min(X(2.4), X(7.9)), 1.4, 5.5, 5.8], { lw: 1.1, luz: 0.35, brilho: 0, baixo: 0 });
          c.fillStyle = '#e8b0a8'; poli(c, [[X(3.9), 5.4], [X(6.2), 3.1], [X(6.9), 6.3]]); c.fill();
        }
      },
      textura: () => {
        c.lineWidth = 0.45;
        for (const [x, y, s] of [[6.4, 11, -1], [6, 14.6, -1], [17.6, 11, 1], [18, 14.6, 1], [5.2, 18, -1], [18.8, 18, 1]]) {
          c.strokeStyle = 'rgba(255,255,250,.4)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.8, y + 1.6); c.stroke();
          c.strokeStyle = rgba(sombreia(cor, 0.55), 0.5); c.beginPath(); c.moveTo(x + s * 0.9, y - 0.4); c.lineTo(x + s * 1.7, y + 1.2); c.stroke();
        }
      },
      rosto: () => {
        // a cara do lobo no alto do capuz: focinho claro por cima da abertura, nariz, olhos bravos
        const ff = () => { c.beginPath(); c.moveTo(12, 5); c.quadraticCurveTo(14.6, 6.6, 14.8, 12.2); c.quadraticCurveTo(12, 13.2, 9.2, 12.2); c.quadraticCurveTo(9.4, 6.6, 12, 5); c.closePath(); };
        // presas da mandíbula de cima: a abertura vira a boca do lobo e emoldura o rosto de quem veste
        for (const s of [-1, 1]) {
          const fx = 12 + s * 2.5;
          c.beginPath(); c.moveTo(fx - 0.62, 12.3); c.lineTo(fx + 0.62, 12.3); c.lineTo(fx + s * 0.18, 14.5); c.closePath();
          c.fillStyle = '#f4efe2'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.5; c.stroke();
        }
        volume(c, ff, claro, [9.2, 5, 5.6, 8], { lw: 0.9, luz: 0.3, sombra: 0.3, brilho: 0, baixo: 0.2 });
        volume(c, () => ell(c, 12, 11.4, 1.5, 1.05), '#3a2e34', [10.5, 10.35, 3, 2.1], { lw: 0.6, luz: 0.5, brilho: 0, baixo: 0 });
        c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 11.5, 11, 0.5, 0.3); c.fill();
        for (const s of [-1, 1]) {
          const ex = 12 + s * 3.7;
          c.beginPath(); c.moveTo(ex - 1.4, 7.6); c.quadraticCurveTo(ex, 6.2, ex + 1.4, 7.6); c.quadraticCurveTo(ex, 8.5, ex - 1.4, 7.6); c.closePath(); pinta(c, '#f2c230', 0.6);
          c.fillStyle = OUT; c.fillRect(ex - 0.25, 6.8, 0.5, 1.5);
          c.strokeStyle = OUT; c.lineWidth = 0.7; c.beginPath(); c.moveTo(ex - s * 1.8, 5.6); c.lineTo(ex + s * 1.4, 6.6); c.stroke();
        }
      },
    });
  };
  ICONE_VISUAL.coruja = (c, d) => {
    const cor = d.cor || '#6a5a8a', claro = clareia(cor, 0.35);
    capuzIc(c, {
      cor, yA: 11.4,
      atras: () => {
        for (const s of [-1, 1]) {
          const X = (v) => 12 + s * v;
          volume(c, () => poli(c, [[X(3.4), 7], [X(5.2), 1.4], [X(6.2), 3.4], [X(7.6), 2.2], [X(8), 5.4]]), cor, [Math.min(X(3.4), X(8)), 1.4, 4.6, 5.6], { lw: 1.1, luz: 0.35, brilho: 0, baixo: 0 });
        }
      },
      textura: () => {
        c.strokeStyle = rgba(sombreia(cor, 0.55), 0.55); c.lineWidth = 0.45;
        for (const [y, x0, n] of [[3.6, 9.2, 4], [12, 3.8, 2], [12, 18.4, 2], [15.4, 3.6, 2], [15.4, 18.8, 2], [18.8, 2.8, 2], [18.8, 19.6, 2]]) for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x0 + i * 1.8, y, 0.85, 0.15, Math.PI - 0.15); c.stroke(); }
      },
      rosto: () => {
        for (const s of [-1, 1]) {
          const ex = 12 + s * 3.6;
          volume(c, () => circ(c, ex, 7.6, 3.1), claro, [ex - 3.1, 4.5, 6.2, 6.2], { lw: 0.8, luz: 0.3, brilho: 0, baixo: 0 });
          volume(c, () => circ(c, ex, 7.6, 2.2), '#ffd84a', [ex - 2.2, 5.4, 4.4, 4.4], { lw: 0.8, luz: 0.5, brilho: 0, baixo: 0 });
          c.fillStyle = OUT; circ(c, ex + 0.1, 7.7, 1.05); c.fill();
          c.fillStyle = '#ffffff'; circ(c, ex - 0.5, 7.1, 0.42); c.fill();
        }
        volume(c, () => poli(c, [[10.9, 9.4], [13.1, 9.4], [12, 11.8]]), '#e8a83a', [10.9, 9.4, 2.2, 2.4], { lw: 0.8, luz: 0.5, brilho: 0, baixo: 0 });
      },
    });
  };

  // Coroa de ouro vista de cima: as pontas de trás aparecem por dentro, três pontas na frente e pedras no aro
  function coroaIc(c, o) {
    const x = 12, yt = 11, yb = 16.2, rx = 8.6, ry = 3, ouro = OURO;
    const naElipse = (t, dy) => [x + rx * Math.cos(t), yt + ry * Math.sin(t) + dy];
    const t1 = (Math.PI * 4) / 3, t2 = (Math.PI * 5) / 3, w = 0.3, pt1 = naElipse(t1, -5.6), pt2 = naElipse(t2, -5.6);
    // a parede de dentro, com as duas pontas de trás
    const ft = () => { c.beginPath(); c.ellipse(x, yt, rx, ry, 0, Math.PI, t1 - w); c.lineTo(...pt1); c.ellipse(x, yt, rx, ry, 0, t1 + w, t2 - w); c.lineTo(...pt2); c.ellipse(x, yt, rx, ry, 0, t2 + w, TAU); c.ellipse(x, yt, rx, ry, 0, 0, Math.PI); c.closePath(); };
    ft(); c.fillStyle = grad(c, yt - 8.6, yt + ry, sombreia(ouro, 0.22), sombreia(ouro, 0.62)); c.fill();
    contorno(c, ft, 1.05);
    for (const [px, py] of [pt1, pt2]) joia(c, px, py, 0.9, o.perola ? sombreia(o.perola, 0.2) : sombreia(ouro, 0.15));
    if (o.veludo) {
      const fv = () => { c.beginPath(); c.moveTo(x - rx + 0.8, yt); c.bezierCurveTo(x - rx + 0.6, yt - 6.4, x - 3.8, yt - 8.4, x, yt - 8.4); c.bezierCurveTo(x + 3.8, yt - 8.4, x + rx - 0.6, yt - 6.4, x + rx - 0.8, yt); c.ellipse(x, yt, rx - 0.8, ry - 0.3, 0, 0, Math.PI); c.closePath(); };
      volume(c, fv, o.veludo, [x - rx, yt - 8.4, rx * 2, 8.4 + ry], { lw: 1.1, luz: 0.4, sombra: 0.5, brilho: 0.6, textura: () => {
        c.strokeStyle = rgba(sombreia(o.veludo, 0.6), 0.6); c.lineWidth = 0.5;
        for (const k of [-0.55, 0, 0.55]) { c.beginPath(); c.moveTo(x + k * 2, yt - 7.8); c.quadraticCurveTo(x + k * 5.6, yt - 4, x + k * 7, yt + 1); c.stroke(); }
      } });
      joia(c, x, yt - 8.7, 1, OURO);
    }
    // a frente
    const ff = () => {
      c.beginPath(); c.moveTo(x - rx, yt); c.lineTo(4.55, 6.9); c.quadraticCurveTo(5.4, 11.6, 7.7, 12.4); c.quadraticCurveTo(11, 12.4, 12, 8.4); c.quadraticCurveTo(13, 12.4, 16.3, 12.4);
      c.quadraticCurveTo(18.6, 11.6, 19.45, 6.9); c.lineTo(x + rx, yt); c.lineTo(x + rx, yb); c.ellipse(x, yb, rx, ry, 0, 0, Math.PI); c.closePath();
    };
    volume(c, ff, ouro, [x - rx, 6.9, rx * 2, yb + ry - 6.9], { lw: 1.2, luz: 0.55, sombra: 0.45, brilho: 0.7, lx: 0.3, ly: 0.25, textura: () => {
      faixaArcos(c, x, yt + 1.8, yb, rx, ry); c.fillStyle = rgba(sombreia(ouro, 0.3), 0.5); c.fill();
      c.lineWidth = 0.5;
      c.strokeStyle = 'rgba(120,80,20,.6)'; c.beginPath(); c.ellipse(x, yt + 1.6, rx, ry, 0, Math.PI, 0, true); c.stroke();
      c.strokeStyle = 'rgba(255,250,200,.85)'; c.beginPath(); c.ellipse(x, yt + 2.05, rx, ry, 0, Math.PI, 0, true); c.stroke();
    } });
    for (const [px, py] of [[4.55, 6.9], [12, 8.4], [19.45, 6.9]]) joia(c, px, py, 1.15, o.perola ?? '#ffe070');
    const yMeio = (yt + 1.8 + yb) / 2;
    for (const s of [-1, 1]) { const px = x + s * 5.4; joia(c, px, yMeio + arcoFrente(x, rx, ry, px), 1, o.lado ?? '#5ac8ff'); }
    joia(c, x, yMeio + ry, 1.9, o.joia);
    if (o.extra) o.extra(x, yb, rx, ry);
  }
  // Gosma escorrendo: uma bolha em cima e o pingo descendo
  function gosmaIc(c, px, py, h, cor) {
    const f = () => {
      c.beginPath(); c.moveTo(px - 2, py); c.quadraticCurveTo(px - 1.4, py - 1.5, px, py - 1.3); c.quadraticCurveTo(px + 1.4, py - 1.5, px + 2, py);
      c.quadraticCurveTo(px + 1.1, py + 0.6, px + 0.85, py + 1.3); c.lineTo(px + 0.85, py + h - 0.9); c.arc(px, py + h - 0.9, 0.85, 0, Math.PI);
      c.lineTo(px - 0.85, py + 1.3); c.quadraticCurveTo(px - 1.1, py + 0.6, px - 2, py); c.closePath();
    };
    volume(c, f, cor, [px - 2, py - 1.5, 4, h + 1.5], { lw: 0.9, luz: 0.55, sombra: 0.35, brilho: 0, baixo: 0 });
    c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, px - 0.9, py - 0.5, 0.6, 0.35); c.fill(); circ(c, px - 0.25, py + h - 1.3, 0.28); c.fill();
  }
  ICONE_VISUAL.coroa = (c, d) => coroaIc(c, { joia: d.cor || '#d63c3c' });
  ICONE_EQUIP.coroaGosma = (c, d) => coroaIc(c, { joia: d.cor, extra: (x, yb, rx, ry) => {
    for (const [px, h] of [[6.4, 4.4], [16.2, 3.4]]) gosmaIc(c, px, yb + arcoFrente(x, rx, ry, px) - 2.2, h, d.cor);
  } });
  ICONE_EQUIP.coroaConquistador = (c, d) => coroaIc(c, { joia: d.cor, veludo: sombreia(d.cor, 0.08), perola: '#fbf6ea', lado: '#d63c3c' });

  // Tiara de arco vista de frente (orelhas, antenas)
  function arcoCabecaIc(c, cor, textura) {
    const f = () => { c.beginPath(); c.moveTo(3.6, 21.4); c.bezierCurveTo(3.2, 14.6, 6.8, 11.6, 12, 11.6); c.bezierCurveTo(17.2, 11.6, 20.8, 14.6, 20.4, 21.4); c.lineTo(18, 21.4); c.bezierCurveTo(18.2, 16, 15.6, 14, 12, 14); c.bezierCurveTo(8.4, 14, 5.8, 16, 6, 21.4); c.closePath(); };
    volume(c, f, cor, [3.2, 11.6, 17.6, 9.8], { lw: 1.1, luz: 0.45, brilho: 0.6, baixo: 0, textura });
  }
  ICONE_VISUAL.orelhas = (c, d) => {
    const cor = d.cor || '#f4efe2', rosa = '#f2a8b8';
    // orelha em pé, à esquerda
    c.save(); c.translate(8.4, 12.8); c.rotate(-0.22);
    const fe = () => { c.beginPath(); c.moveTo(-1.6, 0); c.bezierCurveTo(-3.6, -4, -3.4, -10.4, 0, -11.6); c.bezierCurveTo(3.4, -10.4, 3.4, -4, 1.6, 0); c.closePath(); };
    volume(c, fe, cor, [-3.4, -11.6, 6.8, 11.6], { lw: 1.1, luz: 0.3, sombra: 0.35, brilho: 0.6, textura: () => {
      c.fillStyle = rosa; c.beginPath(); c.moveTo(-0.6, -1); c.bezierCurveTo(-2, -4.4, -1.8, -9, 0, -9.8); c.bezierCurveTo(1.8, -9, 2, -4.4, 0.6, -1); c.closePath(); c.fill();
    } });
    c.restore();
    // orelha dobrada no meio, caindo para a direita
    const pts = curvaPts([15.6, 13], [16.8, 6], [18.4, 2.6], [21.4, 6.6], 12);
    const ws = [1.5, 2.1, 2.5, 2.7, 2.8, 2.7, 2.6, 2.4, 2.2, 1.9, 1.6, 1.3, 1.1];
    const fd = () => tira(c, pts, ws, true);
    volume(c, fd, cor, [13, 2, 10, 11], { lw: 1.1, luz: 0.3, sombra: 0.35, brilho: 0.6, textura: () => {
      tira(c, pts.slice(0, 6), [0.5, 0.9, 1.2, 1.3, 1.3, 0.6]); c.fillStyle = rosa; c.fill();
      c.strokeStyle = 'rgba(31,24,56,.3)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(pts[5][0] - 2.4, pts[5][1] + 0.6); c.lineTo(pts[6][0] + 2, pts[6][1] - 0.4); c.stroke();
    } });
    arcoCabecaIc(c, rosa);
  };
  ICONE_VISUAL.antenas = (c, d) => {
    const cor = d.cor || '#f2c230', preto = '#3a2e24';
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      traco(c, () => { c.beginPath(); c.moveTo(X(1.8), 12.4); c.quadraticCurveTo(X(2.4), 5.6, X(7), 4); }, 1.1, preto, 'rgba(255,255,255,.35)');
    }
    for (const s of [-1, 1]) { const px = 12 + s * 7.6; volume(c, () => circ(c, px, 3.6, 2.4), cor, [px - 2.4, 1.2, 4.8, 4.8], { lw: 1, luz: 0.5, brilho: 0.6 }); }
    arcoCabecaIc(c, cor, () => {
      c.fillStyle = preto;
      for (const a of [-1.05, -0.35, 0.35, 1.05]) { c.beginPath(); c.moveTo(12, 21.4); c.arc(12, 21.4, 12, -Math.PI / 2 + a - 0.13, -Math.PI / 2 + a + 0.13); c.closePath(); c.fill(); }
    });
  };

  // Chapéu de copa redonda com fita e uma pena presa do lado (Aventureiro)
  function chapeuPenaIc(c, o) {
    const cor = o.cor;
    abaIc(c, 11.6, 17, 10, 3.6, cor, { copa: 5.8 });
    const fc = () => { c.beginPath(); c.moveTo(5.8, 16); c.bezierCurveTo(5.4, 10.4, 7.8, 6.6, 11.6, 6.4); c.bezierCurveTo(15.2, 6.2, 17.8, 9.8, 17.4, 16); c.ellipse(11.6, 16, 5.8, 1.9, 0, 0, Math.PI); c.closePath(); };
    volume(c, fc, cor, [5.4, 6.2, 12.4, 11.7], { lw: 1.2, luz: 0.42, brilho: 0.7, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.5); c.lineWidth = 0.5; c.beginPath(); c.moveTo(11.4, 6.8); c.quadraticCurveTo(10.6, 9.6, 11, 12.4); c.stroke();
      fitaIc(c, 11.6, 13.2, 16, 6.4, 1.9, sombreia(cor, 0.5));
    } });
    if (o.pena) penaItem(c, 16, 15.2, 0.62, 10.6, { cor: o.pena, brilho: '#ffffff', lw: 1 });
  }
  ICONE_VISUAL.pena = (c, d) => chapeuPenaIc(c, { cor: d.cor || '#7a4d28', pena: d.corPena || OURO });
  // Chapéu do Explorador: copa com vinco e apertos na frente, fita de couro com fivela e a pena do outro lado
  ICONE_EQUIP.chapeuExplorador = (c, d) => {
    const cor = d.cor;
    abaIc(c, 12, 16.6, 10.6, 3.8, cor, { copa: 5.8 });
    penaItem(c, 8, 14.2, -0.5, 10.6, { cor: d.corPena || OURO, brilho: '#ffffff', lw: 1 });
    const fc = () => { c.beginPath(); c.moveTo(6.2, 15.6); c.bezierCurveTo(6, 11.8, 6.4, 8.2, 7.6, 6.8); c.quadraticCurveTo(9.8, 5.4, 12, 7.4); c.quadraticCurveTo(14.2, 5.4, 16.4, 6.8); c.bezierCurveTo(17.6, 8.2, 18, 11.8, 17.8, 15.6); c.ellipse(12, 15.6, 5.8, 1.9, 0, 0, Math.PI); c.closePath(); };
    volume(c, fc, cor, [6, 5.4, 12, 12.1], { lw: 1.2, luz: 0.42, brilho: 0.7, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.65), 0.7); c.lineWidth = 0.6; c.beginPath(); c.moveTo(12, 7.4); c.quadraticCurveTo(12.2, 9.4, 12, 11); c.stroke();
      c.fillStyle = rgba(sombreia(cor, 0.5), 0.35); ell(c, 9.6, 9.4, 1.2, 2); c.fill(); ell(c, 14.6, 9.4, 1.2, 2); c.fill();
      fitaIc(c, 12, 12.6, 15.6, 6.4, 1.9, '#3a2a1a');
    } });
    rr(c, 15.2, 13.6, 1.7, 2.1, 0.3); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.strokeStyle = OURO; c.lineWidth = 0.55; c.stroke();
  };

  // Chapéu de cogumelo visto um pouco de baixo: as lamelas aparecem sob a aba
  ICONE_VISUAL.cogumelo = (c, d) => {
    const cor = d.cor || '#d94a3a';
    const fl = () => ell(c, 12, 15.4, 9.6, 3.3);
    fl(); c.fillStyle = '#efdcb8'; c.fill();
    dentro(c, fl, () => {
      c.strokeStyle = 'rgba(150,110,70,.55)'; c.lineWidth = 0.4;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.beginPath(); c.moveTo(12 + Math.cos(a) * 3, 15.8 + Math.sin(a) * 1.1); c.lineTo(12 + Math.cos(a) * 9.6, 15.4 + Math.sin(a) * 3.3); c.stroke(); }
      c.fillStyle = 'rgba(70,45,30,.55)'; ell(c, 12, 15.9, 3.2, 1.2); c.fill();
    });
    contorno(c, fl, 1.1);
    const f = () => { c.beginPath(); c.moveTo(1.4, 15.2); c.bezierCurveTo(1.2, 6.4, 6.2, 2.4, 12, 2.4); c.bezierCurveTo(17.8, 2.4, 22.8, 6.4, 22.6, 15.2); c.ellipse(12, 15.2, 10.6, 3.2, 0, 0, -Math.PI, true); c.closePath(); };
    volume(c, f, cor, [1.2, 2.4, 21.6, 12.8], { lw: 1.2, luz: 0.42, brilho: 0.8, textura: () => {
      for (const [x, y, r] of [[6.8, 7.2, 2.1], [13.2, 4.8, 2.4], [18.8, 9, 1.8], [10.6, 10.2, 1.3], [3.8, 11.6, 1], [15.8, 11.4, 1.1]]) volume(c, () => ell(c, x, y, r, r * 0.86), '#fbf6ea', [x - r, y - r, 2 * r, 2 * r], { lw: 0.6, brilho: 0, baixo: 0, luz: 0.2, sombra: 0.25 });
    } });
    reflexo(c, 7.4, 4.4, 1.8, 0.8, -0.5, 0.5);
  };

  // Touca de gosminha: geleia brilhante com carinha e pingos na beirada
  ICONE_VISUAL.touca = (c, d) => {
    const cor = d.cor || '#8fd662';
    const f = () => {
      c.beginPath(); c.moveTo(2.6, 16.8); c.bezierCurveTo(2.2, 8, 6.6, 3.6, 12, 3.6); c.bezierCurveTo(17.4, 3.6, 21.8, 8, 21.4, 16.8);
      c.bezierCurveTo(21.2, 18.2, 19.8, 18.4, 19.2, 17.6); c.bezierCurveTo(19, 20.4, 16.4, 20.6, 16.4, 18); c.bezierCurveTo(14, 19, 10, 19, 7.6, 18);
      c.bezierCurveTo(7.4, 21.2, 4.8, 21.2, 4.8, 18.2); c.bezierCurveTo(3.6, 18.4, 2.6, 18, 2.6, 16.8); c.closePath();
    };
    volume(c, f, cor, [2.2, 3.6, 19.6, 17], { lw: 1.2, luz: 0.5, sombra: 0.4, brilho: 0.8, textura: () => {
      c.fillStyle = rgba(clareia(cor, 0.6), 0.45); ell(c, 11, 9.4, 6, 4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.45;
      for (const [x, y, r] of [[17.4, 8.6, 0.9], [18.6, 12.4, 0.6], [5.8, 13.6, 0.55]]) { circ(c, x, y, r); c.stroke(); }
    } });
    reflexo(c, 7.6, 7.2, 2.4, 1.2, -0.6, 0.85); reflexo(c, 10.6, 5.6, 0.6, 0.45, 0, 0.8);
    olhoFofo(c, 9.4, 12, 1.15, 1.55); olhoFofo(c, 14.6, 12, 1.15, 1.55);
    c.strokeStyle = OUT; c.lineWidth = 0.6; c.beginPath(); c.arc(12, 13.4, 1, 0.3, Math.PI - 0.3); c.stroke();
    bochechas(c, [[7.2, 14], [16.8, 14]], 1, 0.6);
  };

  // Coroa de flores: um ramo em volta, visto de cima, com flores de cores alternadas
  ICONE_VISUAL.flores = (c, d) => {
    const cor = d.cor || '#ff9ad2', x = 12, y = 13, rx = 8.6, ry = 4;
    const cores = [cor, '#ffe48a', '#fbf6ea', '#8fd3ff'];
    const flor = (t, r, i, apagada) => {
      const px = x + rx * Math.cos(t), py = y + ry * Math.sin(t), k = cores[i % cores.length];
      const f = () => { c.beginPath(); nuvem(c, px, py, r, 5, -Math.PI / 2 + i); };
      volume(c, f, apagada ? sombreia(k, 0.25) : k, [px - r, py - r, r * 2, r * 2], { lw: 0.75, luz: 0.3, sombra: 0.3, brilho: 0, baixo: 0 });
      joia(c, px, py, r * 0.38, '#f0a030');
    };
    traco(c, () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI, 0); }, 1.4, '#3f7a34');
    [Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75].forEach((t, i) => flor(t, 1.5, i + 1, true));
    traco(c, () => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); }, 1.6, '#5a9a44', 'rgba(220,255,200,.45)');
    for (const [t, s] of [[0.12, 1], [0.38, -1], [0.62, 1], [0.88, -1]]) {
      const a = t * Math.PI, px = x + rx * Math.cos(a), py = y + ry * Math.sin(a);
      folhaItem(c, px, py, px + s * 2.2, py + 1.6, 1, '#6aac4a', 0.7);
    }
    [Math.PI, Math.PI * 0.75, 0, Math.PI * 0.25, Math.PI * 0.5].forEach((t, i) => flor(t, t === Math.PI * 0.5 ? 2.5 : t === 0 || t === Math.PI ? 1.9 : 2.1, i * 3, false));
  };

  // Laço grande: duas laçadas com a dobra de dentro, o nó e as pontas
  ICONE_VISUAL.laco = (c, d) => {
    const cor = d.cor || '#e04a6a', esc = sombreia(cor, 0.4);
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      const f = () => { c.beginPath(); c.moveTo(X(0.6), 12.2); c.quadraticCurveTo(X(2.4), 16, X(5.4), 20.4); c.lineTo(X(3.6), 20.2); c.lineTo(X(2.8), 22); c.quadraticCurveTo(X(0.6), 17.6, X(-0.8), 13); c.closePath(); };
      volume(c, f, s < 0 ? cor : sombreia(cor, 0.08), [Math.min(X(-0.8), X(5.4)), 12.2, 6.2, 9.8], { lw: 1, luz: 0.3, brilho: 0, baixo: 0.25 });
    }
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      const f = () => { c.beginPath(); c.moveTo(X(1.6), 9); c.bezierCurveTo(X(3.8), 5.2, X(8.8), 3.4, X(9.8), 6.2); c.bezierCurveTo(X(10.7), 9, X(9.8), 13.8, X(8), 14.8); c.bezierCurveTo(X(6.2), 15.8, X(3.4), 13.8, X(1.6), 12.2); c.closePath(); };
      volume(c, f, cor, [s < 0 ? 1.3 : 13.6, 3.8, 9.2, 11.6], { lw: 1.2, luz: 0.4, sombra: 0.45, brilho: s < 0 ? 0.7 : 0.45, textura: () => {
        c.fillStyle = rgba(esc, 0.6); c.beginPath(); c.moveTo(X(1.6), 9.4); c.bezierCurveTo(X(4), 7.6, X(6.2), 8, X(6.4), 10.6); c.bezierCurveTo(X(6.2), 12.6, X(4), 12.8, X(1.6), 11.8); c.closePath(); c.fill();
        c.strokeStyle = rgba(esc, 0.65); c.lineWidth = 0.5; c.beginPath(); c.moveTo(X(2.4), 8.6); c.quadraticCurveTo(X(5.8), 5.4, X(8.8), 6.2); c.moveTo(X(2.4), 12.6); c.quadraticCurveTo(X(5.4), 14.4, X(7.8), 13.8); c.stroke();
      } });
    }
    volume(c, () => rr(c, 9.8, 7.8, 4.4, 5.6, 1.6), cor, [9.8, 7.8, 4.4, 5.6], { lw: 1.1, luz: 0.5, brilho: 0.5, textura: () => {
      c.strokeStyle = rgba(esc, 0.6); c.lineWidth = 0.45; c.beginPath(); c.moveTo(10.8, 8.4); c.quadraticCurveTo(11.4, 10.6, 10.8, 12.8); c.moveTo(13.2, 8.4); c.quadraticCurveTo(12.6, 10.6, 13.2, 12.8); c.stroke();
    } });
  };

  // Cartola de seda com fita vermelha
  ICONE_VISUAL.cartola = (c, d) => {
    const cor = d.cor || '#2c2a33';
    abaIc(c, 12, 18.4, 10.6, 3, cor, { copa: 6, luz: 0.55 });
    const fc = () => { c.beginPath(); c.moveTo(5.4, 4.4); c.lineTo(6, 17.4); c.ellipse(12, 17.4, 6, 1.8, 0, Math.PI, 0, true); c.lineTo(18.6, 4.4); c.ellipse(12, 4.4, 6.6, 2, 0, 0, Math.PI); c.closePath(); };
    fc(); c.fillStyle = gradX(c, 5.4, 18.6, [[0, clareia(cor, 0.35)], [0.3, clareia(cor, 0.12)], [0.6, cor], [1, sombreia(cor, 0.35)]]); c.fill();
    dentro(c, fc, () => {
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(7.6, 2, 1.4, 16); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(9.6, 2, 0.6, 16);
      fitaIc(c, 12, 14.2, 17.4, 6.6, 1.8, '#b53a32');
    });
    borda(c, fc, 0.9, 0, 'rgba(205,195,255,.45)', 0.8);
    contorno(c, fc, 1.2);
    volume(c, () => ell(c, 12, 4.4, 6.6, 2), clareia(cor, 0.12), [5.4, 2.4, 13.2, 4], { lw: 1.2, luz: 0.35, brilho: 0, baixo: 0 });
  };

  // Chapéu de festa: cone listrado, pompom e confete em volta
  ICONE_VISUAL.festa = (c, d) => {
    const cor = d.cor || '#e8c04a';
    for (const [x, y, a, k] of [[3.6, 7.4, 0.5, '#e04a6a'], [20.4, 9.6, -0.6, '#3d6fb0'], [4.6, 16.4, 1.1, '#5ab04a'], [19.6, 18.2, 0.3, '#c2453b'], [2.6, 12, -0.4, '#8fd3ff'], [21.2, 14, 0.9, '#ffe48a']]) {
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = OUT; c.fillRect(-1.25, -0.8, 2.5, 1.6); c.fillStyle = k; c.fillRect(-0.85, -0.42, 1.7, 0.84); c.restore();
    }
    const fc = () => { c.beginPath(); c.moveTo(12.6, 4.6); c.lineTo(17.8, 19); c.ellipse(12, 19, 5.8, 1.8, 0, 0, Math.PI); c.closePath(); };
    volume(c, fc, cor, [6.2, 4.6, 11.6, 16.2], { lw: 1.2, luz: 0.45, brilho: 0.6, lx: 0.25, ly: 0.5, textura: () => {
      const meio = (y) => 12.6 - 0.6 * ((y - 4.6) / 14.4), ryY = (y) => 1.8 * ((y - 4.6) / 14.4);
      for (const [y0, y1, k] of [[8.2, 9.8, '#c2453b'], [12.2, 13.8, '#3d6fb0'], [16.2, 17.8, '#c2453b']]) { faixaArcos(c, meio(y0), y0, y1, 8, ryY(y0) + 0.2); c.fillStyle = k; c.fill(); }
      c.fillStyle = '#fbf6ea'; for (const [x, y] of [[11.4, 7.4], [10.4, 11.4], [13.6, 11.2], [9, 15.6], [12.2, 15.8], [15.2, 15.4], [12.8, 19.6], [8.8, 19.2]]) { circ(c, x, y, 0.5); c.fill(); }
    } });
    volume(c, () => { c.beginPath(); nuvem(c, 12.7, 3.6, 2.3, 7, 0.3); }, '#fbf6ea', [10.4, 1.3, 4.6, 4.6], { lw: 1, luz: 0.2, sombra: 0.3, brilho: 0, baixo: 0 });
  };

  // Chapéu do Espantalho: aba mole caída, copa amassada, remendo costurado e palha saindo por baixo
  ICONE_VISUAL.espantalho = (c, d) => {
    const cor = d.cor || '#c8a050';
    ramos(c, [[3.4, 16.4, 2.2, 20.4], [5.2, 17.6, 4.8, 21.6], [7.4, 18.2, 7.8, 21.8], [19.2, 17.8, 20, 21.6], [20.8, 17, 21.9, 20.2]].map(([a, b, e, g]) => [linhaPts(c, [[a, b], [e, g]]), 0.75]), '#e8c860');
    const trama = () => { c.fillStyle = rgba(sombreia(cor, 0.5), 0.35); for (let i = 0; i < 19; i++) for (let j = 0; j < 19; j++) c.fillRect(i * 1.3 + (j % 2) * 0.65, j * 1.3, 0.45, 0.45); };
    const fa = () => { c.beginPath(); c.moveTo(1.6, 14.8); c.bezierCurveTo(1.9, 11.6, 7.8, 11.2, 12, 11.4); c.bezierCurveTo(16.6, 11.4, 22.3, 11.8, 22.4, 15); c.bezierCurveTo(22.5, 17.6, 21.2, 19, 19.4, 18.4); c.bezierCurveTo(16.4, 19.6, 8, 19.6, 4.8, 18.6); c.bezierCurveTo(2.8, 18, 1.4, 16.8, 1.6, 14.8); c.closePath(); };
    volume(c, fa, cor, [1.4, 11.2, 21.1, 8.4], { lw: 1.2, luz: 0.35, brilho: 0, baixo: 0.3, textura: () => { trama(); c.fillStyle = 'rgba(31,24,56,.3)'; ell(c, 14.4, 14.6, 7, 2.6); c.fill(); } });
    const fc = () => { c.beginPath(); c.moveTo(6.4, 14.6); c.bezierCurveTo(6, 10.6, 6.6, 7.2, 7.4, 4.4); c.lineTo(9.8, 5.4); c.lineTo(12.2, 3.8); c.lineTo(14.6, 5.2); c.lineTo(16.6, 4.2); c.bezierCurveTo(17.4, 7.4, 17.8, 10.8, 17.6, 14.6); c.ellipse(12, 14.6, 5.6, 1.8, 0, 0, Math.PI); c.closePath(); };
    volume(c, fc, cor, [6, 3.8, 11.8, 12.6], { lw: 1.2, luz: 0.4, brilho: 0.6, textura: () => {
      trama();
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.6); c.lineWidth = 0.5; c.beginPath(); c.moveTo(9.8, 5.4); c.quadraticCurveTo(10.2, 7.6, 9.4, 9.6); c.moveTo(14.6, 5.2); c.quadraticCurveTo(14, 7, 14.8, 8.4); c.stroke();
      fitaIc(c, 12, 11.6, 14.6, 6.4, 1.8, '#8a6a3a');
    } });
    c.save(); c.translate(13.6, 8.4); c.rotate(-0.12);
    volume(c, () => rr(c, -1.9, -1.6, 3.8, 3.2, 0.3), '#7a5a9a', [-1.9, -1.6, 3.8, 3.2], { lw: 0.8, luz: 0.35, brilho: 0, baixo: 0 });
    c.strokeStyle = '#efe3c4'; c.lineWidth = 0.4;
    for (const [a, b] of [[-1.9, -0.9], [-1.9, 0.5], [1.9, -0.7], [1.9, 0.7], [-0.4, -1.6], [0.8, 1.6]]) { c.beginPath(); c.moveTo(a - 0.4, b - 0.4); c.lineTo(a + 0.4, b + 0.4); c.moveTo(a + 0.4, b - 0.4); c.lineTo(a - 0.4, b + 0.4); c.stroke(); }
    c.restore();
  };

  // Auréola: aro de luz flutuando, com brilho em volta
  ICONE_VISUAL.aureola = (c, d) => {
    const cor = d.cor || '#ffe48a', x = 12, y = 12.4, rx = 9.4, ry = 4;
    aura(c, x, y, 11.6, cor, 0.6);
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.strokeStyle = OUT; c.lineWidth = 3.6; c.stroke();
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI, 0); c.strokeStyle = sombreia(cor, 0.22); c.lineWidth = 2; c.stroke();
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); c.strokeStyle = cor; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.ellipse(x, y - 0.35, rx, ry, 0, Math.PI * 0.55, Math.PI * 0.98); c.strokeStyle = '#ffffff'; c.lineWidth = 0.7; c.stroke();
    for (const [px, py, r] of [[3.6, 5, 1.7], [20.2, 4.4, 1.3], [19.6, 19.6, 1.5], [5.8, 19.8, 1]]) estrela4(c, px, py, r, '#ffffff', 0.4);
  };

  // Coroa de penas: leque de penas claras saindo de um aro de ouro com uma pedra azul
  ICONE_VISUAL.penasCelestes = (c, d) => {
    const cor = d.cor || '#8fd3ff';
    aura(c, 12, 10, 11.4, '#dff4ff', 0.55);
    for (const [ang, L, k] of [[-0.95, 9.2, '#bfe8ff'], [0.95, 9.2, '#bfe8ff'], [-0.48, 11.4, cor], [0.48, 11.4, cor], [0, 13, '#ffffff']]) penaItem(c, 12 + ang * 2.4, 16.6, ang, L, { cor: k, brilho: '#ffffff', lw: 1 });
    const fa = () => faixaArcos(c, 12, 15.4, 18, 8.2, 2.4);
    volume(c, fa, OURO, [3.8, 15.4, 16.4, 5], { lw: 1.1, luz: 0.6, sombra: 0.45, brilho: 0, baixo: 0, textura: () => { c.strokeStyle = 'rgba(255,255,235,.75)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(12, 15.8, 8.2, 2.4, 0, Math.PI, 0, true); c.stroke(); } });
    joia(c, 12, 19.1, 1.6, '#6fd2ff');
    for (const s of [-1, 1]) joia(c, 12 + s * 5, 17 + arcoFrente(12, 8.2, 2.4, 12 + s * 5), 0.75, '#fbf6ea');
    estrela4(c, 3, 5, 1.3, '#ffffff', 0.4); estrela4(c, 21.2, 7.4, 1, '#ffffff', 0.35);
  };

  // ----- enfeites de rosto -----
  ICONE_VISUAL.oculos = (c, d) => {
    const cor = d.cor || '#c9a13a';
    for (const s of [-1, 1]) traco(c, linhaPts(c, [[12 + s * 9.2, 11.4], [12 + s * 10, 13.4], [12 + s * 9.7, 15.8]]), 0.8, sombreia(cor, 0.15));
    for (const s of [-1, 1]) {
      const x = 12 + s * 5.1, y = 12.6, r = 4.1;
      circ(c, x, y, r); c.fillStyle = 'rgba(205,232,255,.55)'; c.fill();
      dentro(c, () => circ(c, x, y, r), () => { c.save(); c.translate(x, y); c.rotate(0.7); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-1.6, -6, 1.2, 12); c.fillRect(0.3, -6, 0.5, 12); c.restore(); });
      circ(c, x, y, r); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke(); c.strokeStyle = cor; c.lineWidth = 1.1; c.stroke();
      c.beginPath(); c.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.55); c.strokeStyle = clareia(cor, 0.6); c.lineWidth = 0.45; c.stroke();
    }
    traco(c, () => { c.beginPath(); c.moveTo(9.4, 11.2); c.quadraticCurveTo(12, 9.3, 14.6, 11.2); }, 0.9, cor);
  };
  ICONE_VISUAL.escuros = (c, d) => {
    const cor = d.cor || '#2c2a33';
    for (const s of [-1, 1]) traco(c, linhaPts(c, [[12 + s * 9.8, 9.8], [12 + s * 10.2, 12.4]]), 0.8, cor);
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      const f = () => { c.beginPath(); c.moveTo(X(1.4), 9.6); c.lineTo(X(9.8), 9.6); c.quadraticCurveTo(X(10.2), 14, X(8.3), 15.6); c.quadraticCurveTo(X(5.6), 16.9, X(3.2), 15.4); c.quadraticCurveTo(X(1.4), 13.6, X(1.4), 9.6); c.closePath(); };
      f(); c.fillStyle = grad(c, 9.6, 16.4, '#1a1622', '#56487a'); c.fill();
      dentro(c, f, () => { c.save(); c.translate(X(5.6), 12.6); c.rotate(0.7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-2.2, -6, 1.3, 12); c.fillRect(-0.3, -6, 0.5, 12); c.restore(); });
      contorno(c, f, 1.1);
    }
    volume(c, () => rr(c, 1.6, 8.6, 20.8, 2, 1), cor, [1.6, 8.6, 20.8, 2], { lw: 1, luz: 0.5, brilho: 0.5, baixo: 0, corBrilho: 'rgba(220,210,255,.5)' });
    c.fillStyle = OUT; c.fillRect(10.8, 10.2, 2.4, 1.2);
  };
  ICONE_VISUAL.tapa = (c, d) => {
    const cor = d.cor || '#2c2a33', tira2 = mistura(cor, '#5a5468', 0.5);
    traco(c, linhaPts(c, [[2.1, 6.9], [10.6, 10.2]]), 1.2, tira2, 'rgba(255,255,255,.25)');
    traco(c, linhaPts(c, [[19.4, 13.6], [21.9, 14.9]]), 1.2, tira2);
    const f = () => ell(c, 14.6, 13, 5.4, 4.5);
    volume(c, f, cor, [9.2, 8.5, 10.8, 9], { lw: 1.2, luz: 0.55, sombra: 0.4, brilho: 0.8, corBrilho: 'rgba(210,200,255,.45)', textura: () => {
      c.setLineDash([0.8, 0.7]); c.strokeStyle = 'rgba(205,200,220,.7)'; c.lineWidth = 0.45; ell(c, 14.6, 13, 4.3, 3.4); c.stroke(); c.setLineDash([]);
    } });
    // caveirinha
    c.fillStyle = '#efe8dc'; circ(c, 14.6, 12.4, 1.55); c.fill(); rr(c, 13.7, 13.1, 1.8, 1.4, 0.4); c.fill();
    c.fillStyle = cor; circ(c, 14, 12.4, 0.45); c.fill(); circ(c, 15.2, 12.4, 0.45); c.fill();
    c.strokeStyle = '#efe8dc'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(12.6, 14.4); c.lineTo(16.6, 16); c.moveTo(16.6, 14.4); c.lineTo(12.6, 16); c.stroke();
  };
  ICONE_VISUAL.bigode = (c, d) => {
    const cor = d.cor || '#4a3020';
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      const pts = [[0, 11.6], [1.8, 11.2], [3.8, 11.6], [5.8, 12.6], [7.6, 13], [9.2, 12.4], [10, 11], [9.6, 9.6], [8.5, 9.2], [7.9, 10]].map(([v, y]) => [X(v), y]);
      const ws = [2.6, 2.6, 2.4, 2, 1.55, 1.15, 0.85, 0.68, 0.56, 0.46];
      volume(c, () => tira(c, pts, ws, true), cor, [Math.min(X(0), X(10)), 9, 10, 6], { lw: 1, luz: 0.5, sombra: 0.45, brilho: 0.5, baixo: 0.15, textura: () => {
        c.strokeStyle = rgba(sombreia(cor, 0.5), 0.7); c.lineWidth = 0.4;
        for (const dy of [-0.8, 0.5]) { c.beginPath(); pts.slice(0, 6).forEach(([px, py], i) => (i ? c.lineTo(px, py + dy * ws[i]) : c.moveTo(px, py + dy * ws[i]))); c.stroke(); }
        c.strokeStyle = 'rgba(255,240,220,.35)'; c.beginPath(); pts.slice(0, 5).forEach(([px, py], i) => (i ? c.lineTo(px, py - 1.3 * ws[i] * 0.6) : c.moveTo(px, py - 1.3 * ws[i] * 0.6))); c.stroke();
      } });
    }
  };
  ICONE_VISUAL.mascara = (c, d) => {
    const cor = d.cor || '#7a3aa0', y = 13.4;
    penaItem(c, 5.6, y - 3.4, -0.42, 9.2, { cor: '#f0c0ff', base: '#c070e0', brilho: '#ffffff', lw: 1 });
    const meia = (s) => [[0, -2.6], [3.4, -3.4], [7.2, -3.4], [10.4, -6], [10.6, -2.2], [9.6, 1], [7.4, 3.6], [4.4, 4], [1.6, 2.4], [0, 1.2]].map(([v, dy]) => [12 + s * v, y + dy]);
    const pts = [...meia(1), ...meia(-1).reverse().slice(1, -1)];
    const f = () => poliR(c, pts, 0.8);
    volume(c, f, cor, [1.4, y - 6, 21.2, 10], { lw: 0, luz: 0.45, sombra: 0.45, brilho: 0, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.5), 0.6); c.lineWidth = 0.45; c.beginPath(); c.moveTo(12, y - 1.8); c.lineTo(12, y + 0.8); c.stroke();
    } });
    borda(c, f, 0, 0, OURO, 2.6);
    contorno(c, f, 1.2);
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      const fo = () => { c.beginPath(); c.moveTo(X(2.2), y - 0.2); c.quadraticCurveTo(X(4.6), y - 2.8, X(7.6), y - 0.8); c.quadraticCurveTo(X(4.8), y + 1.8, X(2.2), y - 0.2); c.closePath(); };
      fo(); c.fillStyle = '#1c1428'; c.fill(); c.strokeStyle = OURO; c.lineWidth = 0.9; c.stroke(); c.strokeStyle = OUT; c.lineWidth = 0.45; c.stroke();
      joia(c, X(10.2), y - 5.3, 0.75, OURO);
    }
    joia(c, 12, y - 2.4, 1.1, '#ff8ad2');
  };
  ICONE_VISUAL.lencoRosto = (c, d) => {
    const cor = d.cor || '#b53a32';
    const f = () => { c.beginPath(); c.moveTo(2.2, 6.2); c.quadraticCurveTo(12, 8.8, 21.8, 6.2); c.quadraticCurveTo(17.2, 13.6, 12.6, 21.4); c.quadraticCurveTo(12, 22.4, 11.4, 21.4); c.quadraticCurveTo(6.8, 13.6, 2.2, 6.2); c.closePath(); };
    volume(c, f, cor, [2.2, 6.2, 19.6, 16], { lw: 1.2, luz: 0.35, sombra: 0.45, brilho: 0.7, textura: () => {
      c.fillStyle = 'rgba(255,248,235,.85)';
      for (let i = 0; i < 11; i++) for (let k = 0; k < 8; k++) { circ(c, 2.4 + i * 2 + (k % 2), 9 + k * 1.8, 0.42); c.fill(); }
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.6); c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(6, 8.8); c.quadraticCurveTo(9.6, 13, 11.4, 19); c.moveTo(18, 8.8); c.quadraticCurveTo(14.6, 13, 12.8, 18.4); c.moveTo(10.6, 8.6); c.quadraticCurveTo(12.2, 11.6, 12, 14); c.stroke();
      c.fillStyle = rgba(clareia(cor, 0.25), 0.85); c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(12, 8.8, 24, 6); c.lineTo(24, 7.6); c.quadraticCurveTo(12, 10.4, 0, 7.6); c.closePath(); c.fill();
    } });
  };
  // Chapéus e enfeites novos, de um visual que ainda não tem desenho
  ICONE_TIPO.cabeca = (c, d) => chapeuPenaIc(c, { cor: d.cor || '#7a4d28', pena: d.corPena });
  ICONE_TIPO.rosto = (c, d) => ICONE_VISUAL.oculos(c, d);

  // ----- roupas (vistas de frente) -----
  // manga: 'curta', 'longa' ou 'larga' (de túnica de mago, aberta embaixo)
  function roupaIc(c, o) {
    const cor = o.cor;
    if (o.atras) o.atras();
    const f = () => {
      c.beginPath(); c.moveTo(8.8, 3.2); c.quadraticCurveTo(12, 6, 15.2, 3.2);
      if (o.manga === 'larga') {
        c.lineTo(19.2, 4.4); c.quadraticCurveTo(21.2, 5.4, 21.6, 8); c.lineTo(22.4, 15.4); c.quadraticCurveTo(20.6, 16.8, 18.6, 15.8); c.lineTo(18.4, 10.6);
        c.lineTo(19.4, 21.8); c.quadraticCurveTo(12, 23, 4.6, 21.8); c.lineTo(5.6, 10.6);
        c.lineTo(5.4, 15.8); c.quadraticCurveTo(3.4, 16.8, 1.6, 15.4); c.lineTo(2.4, 8); c.quadraticCurveTo(2.8, 5.4, 4.8, 4.4);
      } else if (o.manga === 'longa') {
        c.lineTo(19.4, 4.6); c.quadraticCurveTo(21.4, 5.6, 21.8, 8.4); c.lineTo(22.3, 16.6); c.lineTo(19.6, 17); c.lineTo(18.8, 10.4);
        c.lineTo(18.8, o.barra ?? 20.6); c.quadraticCurveTo(12, (o.barra ?? 20.6) + 1.2, 5.2, o.barra ?? 20.6); c.lineTo(5.2, 10.4);
        c.lineTo(4.4, 17); c.lineTo(1.7, 16.6); c.lineTo(2.2, 8.4); c.quadraticCurveTo(2.6, 5.6, 4.6, 4.6);
      } else {
        c.lineTo(19.4, 4.6); c.quadraticCurveTo(21.2, 5.4, 21.8, 7.4); c.lineTo(22.3, 10.6); c.lineTo(19.2, 11.6); c.lineTo(18.6, 10);
        c.lineTo(18.8, 20.4); c.quadraticCurveTo(12, 21.6, 5.2, 20.4); c.lineTo(5.4, 10);
        c.lineTo(4.8, 11.6); c.lineTo(1.7, 10.6); c.lineTo(2.2, 7.4); c.quadraticCurveTo(2.8, 5.4, 4.6, 4.6);
      }
      c.closePath();
    };
    volume(c, f, cor, [1.6, 3.2, 20.8, 19.6], { lw: 1.2, luz: o.luz ?? 0.35, sombra: 0.45, brilho: 0.7, textura: () => {
      // as costas aparecendo pela gola e as dobras do pano
      c.fillStyle = rgba(sombreia(cor, 0.5), 0.8); c.beginPath(); c.moveTo(8.8, 3.2); c.quadraticCurveTo(12, 6, 15.2, 3.2); c.quadraticCurveTo(12, 4.2, 8.8, 3.2); c.fill();
      c.strokeStyle = rgba(sombreia(cor, 0.55), 0.45); c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(7.6, 12); c.quadraticCurveTo(7.2, 16, 7.8, 20.4); c.moveTo(16.4, 12.4); c.quadraticCurveTo(16.8, 16, 16.2, 20.6); c.stroke();
      if (o.textura) o.textura();
    } });
    if (o.extra) o.extra();
  }
  // Cinto: faixa com fivela, levemente curvada
  function cintoIc(c, y, cor, fivela = OURO) {
    const f = () => { c.beginPath(); c.moveTo(5.3, y); c.quadraticCurveTo(12, y + 1.2, 18.7, y); c.lineTo(18.7, y + 1.8); c.quadraticCurveTo(12, y + 3, 5.3, y + 1.8); c.closePath(); };
    volume(c, f, cor, [5.3, y, 13.4, 3], { lw: 1, luz: 0.35, brilho: 0, baixo: 0 });
    rr(c, 10.8, y + 0.15, 2.4, 2.3, 0.4); c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke(); c.strokeStyle = fivela; c.lineWidth = 0.6; c.stroke();
  }
  ICONE_EQUIP.roupaAlgodao = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'curta',
    textura: () => {
      // costuras e um remendo
      c.setLineDash([0.7, 0.6]); c.strokeStyle = 'rgba(120,90,60,.55)'; c.lineWidth = 0.4;
      c.beginPath(); c.moveTo(2.6, 9.6); c.lineTo(4.9, 10.4); c.moveTo(21.4, 9.6); c.lineTo(19.1, 10.4); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(160,120,80,.35)'; rr(c, 14.4, 16.6, 2.6, 2.2, 0.4); c.fill();
    },
    extra: () => {
      cintoIc(c, 14, '#7a4d28');
      // lenço vermelho no pescoço
      const fl = () => { c.beginPath(); c.moveTo(8.6, 3.4); c.quadraticCurveTo(12, 5.8, 15.4, 3.4); c.lineTo(14.2, 5.6); c.lineTo(12, 9.4); c.lineTo(9.8, 5.6); c.closePath(); };
      volume(c, fl, '#c2453b', [8.6, 3.4, 6.8, 6], { lw: 1, luz: 0.4, brilho: 0, baixo: 0.15 });
      volume(c, () => ell(c, 12, 5.4, 1.2, 1), '#c2453b', [10.8, 4.4, 2.4, 2], { lw: 0.8, luz: 0.45, brilho: 0, baixo: 0 });
    },
  });
  ICONE_EQUIP.jaquetaCouro = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'curta',
    textura: () => {
      // costuras claras e a abertura com cordão
      c.setLineDash([0.8, 0.6]); c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = 0.4;
      c.beginPath(); c.moveTo(6, 11); c.lineTo(6.2, 19.6); c.moveTo(18, 11); c.lineTo(17.8, 19.8); c.moveTo(5.8, 19.6); c.quadraticCurveTo(12, 20.8, 18.2, 19.8); c.stroke(); c.setLineDash([]);
      c.strokeStyle = rgba(sombreia(d.cor, 0.6), 0.8); c.lineWidth = 0.6; c.beginPath(); c.moveTo(12, 5.4); c.lineTo(12, 20.8); c.stroke();
      c.strokeStyle = '#e8d8b8'; c.lineWidth = 0.45; for (let y = 6.6; y < 12; y += 1.5) { c.beginPath(); c.moveTo(11, y); c.lineTo(13, y + 1); c.moveTo(13, y); c.lineTo(11, y + 1); c.stroke(); }
    },
    extra: () => {
      // ombreiras de couro mais escuro
      for (const s of [-1, 1]) {
        const X = (v) => 12 + s * v;
        const f = () => { c.beginPath(); c.moveTo(X(3.4), 4.2); c.quadraticCurveTo(X(8.8), 3.4, X(10.2), 7.6); c.quadraticCurveTo(X(7.4), 8.8, X(4.4), 7.6); c.closePath(); };
        volume(c, f, sombreia(d.cor, 0.22), [s < 0 ? 1.8 : 15.4, 3.4, 6.8, 5.4], { lw: 1, luz: 0.4, brilho: 0, baixo: 0 });
      }
      cintoIc(c, 14.4, '#4a3020');
    },
  });
  ICONE_EQUIP.cotaMalha = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'longa', luz: 0.5,
    textura: () => {
      // anéis da malha
      // (um caminho só para cada tom: 2 traços em vez de 680)
      c.lineWidth = 0.4;
      for (const [cor, dy, r, a0, a1] of [['rgba(40,44,56,.5)', 0, 0.5, 0.2, Math.PI - 0.2], ['rgba(255,255,255,.35)', 0.1, 0.45, Math.PI + 0.4, -0.4]]) {
        c.strokeStyle = cor; c.beginPath();
        for (let j = 0; j < 17; j++) for (let i = 0; i < 20; i++) {
          const x = 1.6 + i * 1.15 + (j % 2) * 0.58, y = 4 + j * 1.1 + dy;
          c.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0)); c.arc(x, y, r, a0, a1);
        }
        c.stroke();
      }
    },
    extra: () => {
      // gola, barra e punhos de couro
      const fg = () => { c.beginPath(); c.moveTo(8.4, 3.1); c.quadraticCurveTo(12, 6.4, 15.6, 3.1); c.lineTo(16.4, 4.4); c.quadraticCurveTo(12, 8, 7.6, 4.4); c.closePath(); };
      volume(c, fg, '#7a4d28', [7.6, 3.1, 8.8, 4.9], { lw: 1, luz: 0.35, brilho: 0, baixo: 0 });
      const fb = () => { c.beginPath(); c.moveTo(5.2, 19.2); c.quadraticCurveTo(12, 20.4, 18.8, 19.2); c.lineTo(18.8, 20.6); c.quadraticCurveTo(12, 21.8, 5.2, 20.6); c.closePath(); };
      volume(c, fb, '#7a4d28', [5.2, 19.2, 13.6, 2.6], { lw: 1, luz: 0.35, brilho: 0, baixo: 0 });
      for (const s of [-1, 1]) { const X = (v) => 12 + s * v; volume(c, () => poli(c, [[X(7.6), 15.6], [X(10.3), 15.2], [X(10.3), 16.6], [X(7.6), 17]]), '#7a4d28', [s < 0 ? 1.7 : 19.6, 15.2, 2.7, 1.8], { lw: 0.9, luz: 0.35, brilho: 0, baixo: 0 }); }
    },
  });
  // Couraça de pedra: placa do peito em lascas, ombreiras redondas, rachaduras e musgo
  ICONE_EQUIP.couracaPedra = (c, d) => {
    const cor = d.cor, esc = sombreia(cor, 0.5);
    const fp = () => { c.beginPath(); c.moveTo(5.6, 6.2); c.lineTo(9.2, 5.2); c.quadraticCurveTo(12, 7.6, 14.8, 5.2); c.lineTo(18.4, 6.2); c.lineTo(18.8, 13); c.quadraticCurveTo(18.6, 18.4, 15.6, 21); c.quadraticCurveTo(12, 22.2, 8.4, 21); c.quadraticCurveTo(5.4, 18.4, 5.2, 13); c.closePath(); };
    volume(c, fp, cor, [5.2, 5.2, 13.6, 17], { lw: 1.2, luz: 0.45, sombra: 0.5, brilho: 0.7, textura: () => {
      c.strokeStyle = rgba(esc, 0.75); c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(12, 7.4); c.lineTo(12, 21.6); c.moveTo(5.4, 15.2); c.quadraticCurveTo(12, 16.6, 18.6, 15.2); c.moveTo(6.4, 18.4); c.quadraticCurveTo(12, 19.8, 17.6, 18.4); c.stroke();
      c.strokeStyle = 'rgba(255,250,235,.45)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(5.6, 15.7); c.quadraticCurveTo(12, 17.1, 18.4, 15.7); c.moveTo(6.6, 18.9); c.quadraticCurveTo(12, 20.3, 17.4, 18.9); c.stroke();
      c.strokeStyle = rgba(esc, 0.85); c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(8, 8.4); c.lineTo(9.2, 10); c.lineTo(8.6, 11.4); c.lineTo(9.8, 12.8); c.moveTo(15.4, 9.6); c.lineTo(14.6, 11); c.lineTo(15.6, 12.2); c.moveTo(14.4, 16.4); c.lineTo(15.2, 17.6); c.stroke();
      c.fillStyle = 'rgba(31,24,56,.18)'; c.fillRect(12, 6, 7, 16);
    } });
    for (const [x, y] of [[8.2, 13.4], [15.8, 13.4], [9.4, 20], [14.6, 20]]) joia(c, x, y, 0.6, '#c8ccd2');
    for (const s of [-1, 1]) {
      const px = 12 + s * 6.9;
      const fo = () => { c.beginPath(); c.ellipse(px, 7.6, 3.6, 3.1, s * 0.2, 0, TAU); };
      volume(c, fo, cor, [px - 3.6, 4.5, 7.2, 6.2], { lw: 1.2, luz: 0.5, sombra: 0.5, brilho: 0.7, textura: () => {
        c.strokeStyle = rgba(esc, 0.7); c.lineWidth = 0.5; c.beginPath(); c.ellipse(px + s * 0.3, 8.3, 2.7, 2, s * 0.2, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
        c.beginPath(); c.moveTo(px - 1.4, 5.6); c.lineTo(px - 0.6, 6.8); c.lineTo(px - 1.2, 7.8); c.stroke();
      } });
      // musgo em cima da ombreira
      volume(c, () => { c.beginPath(); nuvem(c, px - s * 0.6, 4.8, 1.5, 5, 0.4); }, '#6aa04a', [px - 2.1, 3.3, 3, 3], { lw: 0.7, luz: 0.4, brilho: 0, baixo: 0 });
    }
  };
  ICONE_EQUIP.tunicaSabio = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'larga',
    textura: () => {
      c.fillStyle = gradX(c, 10.8, 13.2, [[0, '#ffe58a'], [0.5, OURO], [1, '#a07a20']]); c.fillRect(10.9, 4, 2.2, 19);
      faixaArcos(c, 12, 20.6, 21.9, 9, 1.2); c.fillStyle = OURO; c.fill();
      c.fillStyle = 'rgba(255,240,180,.8)'; for (const [x, y] of [[7.6, 18.4], [16.4, 18.4], [8.4, 9.4], [15.6, 9.4]]) estrela4(c, x, y, 0.9, 'rgba(255,240,180,.85)');
      for (const s of [-1, 1]) { c.strokeStyle = OURO; c.lineWidth = 0.9; c.beginPath(); c.moveTo(12 + s * 6.6, 15.8 + (s < 0 ? 0 : 0)); c.quadraticCurveTo(12 + s * 8.6, 16.9, 12 + s * 10.4, 15.4); c.stroke(); }
    },
    extra: () => {
      // gola dourada e cordão na cintura com pingentes
      const fg = () => { c.beginPath(); c.moveTo(8.6, 3.1); c.quadraticCurveTo(12, 6.6, 15.4, 3.1); c.lineTo(16, 4.2); c.quadraticCurveTo(12, 8, 8, 4.2); c.closePath(); };
      volume(c, fg, OURO, [8, 3.1, 8, 4.9], { lw: 0.9, luz: 0.55, brilho: 0, baixo: 0 });
      traco(c, () => { c.beginPath(); c.moveTo(5.8, 12.4); c.quadraticCurveTo(12, 14, 18.2, 12.4); }, 0.9, OURO);
      traco(c, linhaPts(c, [[14.2, 13.2], [14.8, 16.6]]), 0.6, OURO); joia(c, 14.9, 17.2, 0.8, OURO);
      joia(c, 12, 6.6, 1.3, '#8fd3ff');
    },
  });
  ICONE_EQUIP.casacoExplorador = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'longa', barra: 21.6,
    textura: () => {
      // a abertura embaixo mostra o forro
      c.fillStyle = sombreia(d.cor, 0.55); c.beginPath(); c.moveTo(12, 15.6); c.lineTo(14.2, 23); c.lineTo(9.8, 23); c.closePath(); c.fill();
      c.strokeStyle = rgba(sombreia(d.cor, 0.65), 0.8); c.lineWidth = 0.6; c.beginPath(); c.moveTo(12.6, 7); c.lineTo(12.2, 15.6); c.stroke();
      c.fillStyle = OURO; for (const y of [8.6, 11]) { circ(c, 13.4, y, 0.45); c.fill(); }
    },
    extra: () => {
      // lapelas, bolsos e cinto
      for (const s of [-1, 1]) {
        const X = (v) => 12 + s * v;
        volume(c, () => poli(c, [[X(3.2), 3.6], [X(0.6), 7.8], [X(1.4), 9.6], [X(4.6), 5]]), sombreia(d.cor, 0.2), [s < 0 ? 7.4 : 12.6, 3.6, 4, 6], { lw: 0.9, luz: 0.4, brilho: 0, baixo: 0 });
        const bx = 12 + s * 3.6;
        volume(c, () => rr(c, bx - 2, 16.4, 4, 3.4, 0.6), d.cor, [bx - 2, 16.4, 4, 3.4], { lw: 0.9, luz: 0.3, brilho: 0, baixo: 0 });
        volume(c, () => { c.beginPath(); c.moveTo(bx - 2.2, 16); c.lineTo(bx + 2.2, 16); c.lineTo(bx + 2, 17.6); c.quadraticCurveTo(bx, 18.4, bx - 2, 17.6); c.closePath(); }, sombreia(d.cor, 0.2), [bx - 2.2, 16, 4.4, 2.4], { lw: 0.9, luz: 0.4, brilho: 0, baixo: 0 });
        joia(c, bx, 17.4, 0.45, OURO);
      }
      cintoIc(c, 12.6, '#3a2a1a');
    },
  });
  ICONE_EQUIP.mantoCeleste = (c, d) => roupaIc(c, {
    cor: d.cor, manga: 'larga', luz: 0.25,
    atras: () => { aura(c, 12, 11, 11.6, '#cfe6ff', 0.55); asinhaIc(c, 6.2, 7.6, -1, 0.82); asinhaIc(c, 17.8, 7.6, 1, 0.82); },
    textura: () => {
      faixaArcos(c, 12, 20.4, 21.9, 9, 1.2); c.fillStyle = OURO; c.fill();
      for (const s of [-1, 1]) { c.strokeStyle = OURO; c.lineWidth = 0.9; c.beginPath(); c.moveTo(12 + s * 6.6, 15.8); c.quadraticCurveTo(12 + s * 8.6, 16.9, 12 + s * 10.4, 15.4); c.stroke(); }
      for (const [x, y, r] of [[8, 12.6, 1], [15.8, 16.4, 1.1], [9.4, 18.2, 0.8], [15, 10.4, 0.8]]) estrela4(c, x, y, r, '#8ab4ff');
      c.fillStyle = 'rgba(120,160,230,.35)'; c.beginPath(); c.moveTo(12, 6); c.lineTo(14.6, 22); c.lineTo(9.4, 22); c.closePath(); c.fill();
    },
    extra: () => {
      const fg = () => { c.beginPath(); c.moveTo(8.4, 3.1); c.quadraticCurveTo(12, 6.8, 15.6, 3.1); c.lineTo(16.6, 4.6); c.quadraticCurveTo(12, 8.6, 7.4, 4.6); c.closePath(); };
      volume(c, fg, OURO, [7.4, 3.1, 9.2, 5.5], { lw: 0.9, luz: 0.55, brilho: 0, baixo: 0 });
      joia(c, 12, 6.8, 1.5, '#6ab8ff');
      traco(c, () => { c.beginPath(); c.moveTo(5.8, 12.2); c.quadraticCurveTo(12, 13.8, 18.2, 12.2); }, 1, '#6a8fd8');
      estrela4(c, 20.8, 19.6, 1.3, '#ffffff', 0.4);
    },
  });

  // ----- escudos -----
  // Escudo em gota (heater); k recua a borda para fazer o aro
  function gotaEscudo(c, k = 0, x0 = 3.4, x1 = 20.6) {
    c.beginPath(); c.moveTo(x0 + k, 4 + k * 0.9); c.quadraticCurveTo(12, 2.4 + k, x1 - k, 4 + k * 0.9); c.lineTo(x1 - k, 10.2);
    c.quadraticCurveTo(x1 - k * 1.2, 17.6 - k * 0.5, 12, 22 - k * 1.4); c.quadraticCurveTo(x0 + k * 1.2, 17.6 - k * 0.5, x0 + k, 10.2); c.closePath();
  }
  ICONE_EQUIP.escudoMadeira = (c, d) => {
    const cor = d.cor, aro = '#8a929c';
    volume(c, () => circ(c, 12, 12, 10.3), aro, [1.7, 1.7, 20.6, 20.6], { lw: 1.2, luz: 0.55, sombra: 0.45, brilho: 0.7 });
    const fm = () => circ(c, 12, 12, 8.7);
    volume(c, fm, cor, [3.3, 3.3, 17.4, 17.4], { lw: 1, luz: 0.35, sombra: 0.45, brilho: 0, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.8); c.lineWidth = 0.6;
      for (const x of [6.2, 9.1, 14.9, 17.8]) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x, 22); c.stroke(); }
      c.strokeStyle = rgba(sombreia(cor, 0.4), 0.5); c.lineWidth = 0.4;
      for (const [x, s] of [[4.8, 1], [7.6, -1], [10.4, 1], [13.6, -1], [16.4, 1], [19, -1]]) { c.beginPath(); c.moveTo(x, 3); c.bezierCurveTo(x + s * 0.6, 8, x - s * 0.6, 14, x + s * 0.3, 21); c.stroke(); }
      c.strokeStyle = 'rgba(255,240,210,.3)'; c.lineWidth = 0.5;
      for (const x of [6.7, 9.6, 15.4]) { c.beginPath(); c.moveTo(x, 3); c.lineTo(x, 21); c.stroke(); }
    } });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.4; joia(c, 12 + Math.cos(a) * 9.5, 12 + Math.sin(a) * 9.5, 0.5, '#d8dde4'); }
    volume(c, () => circ(c, 12, 12, 3.2), '#b8bfc8', [8.8, 8.8, 6.4, 6.4], { lw: 1.1, luz: 0.7, sombra: 0.45, brilho: 0.6 });
    reflexo(c, 11, 10.9, 1, 0.6, -0.6, 0.85);
  };
  ICONE_EQUIP.escudoFerro = (c, d) => {
    const cor = d.cor;
    volume(c, () => gotaEscudo(c), sombreia(cor, 0.25), [3.4, 2.4, 17.2, 19.6], { lw: 1.2, luz: 0.5, sombra: 0.45, brilho: 0.6 });
    const ff = () => gotaEscudo(c, 1.5);
    volume(c, ff, cor, [4.9, 3.9, 14.2, 16], { lw: 0.9, luz: 0.6, sombra: 0.5, brilho: 0.7, lx: 0.3, ly: 0.2, textura: () => {
      c.fillStyle = 'rgba(31,24,56,.2)'; c.beginPath(); c.moveTo(12, 2); c.lineTo(22, 2); c.lineTo(22, 22); c.lineTo(12, 22); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(6.4, 5); c.lineTo(8.4, 5); c.lineTo(6.2, 13); c.lineTo(5.6, 9); c.closePath(); c.fill();
    } });
    volD(c, () => { c.beginPath(); c.moveTo(11.1, 3.4); c.lineTo(12.9, 3.4); c.lineTo(12.9, 19.6); c.lineTo(12, 20.8); c.lineTo(11.1, 19.6); c.closePath(); }, clareia(cor, 0.1), [11.1, 3.4, 1.8, 17.4], { lin: true, lw: 0.8, brilho: 0.5 });
    const ft = () => { c.beginPath(); c.moveTo(4.9, 8.6); c.quadraticCurveTo(12, 9.6, 19.1, 8.6); c.lineTo(19.1, 10.6); c.quadraticCurveTo(12, 11.6, 4.9, 10.6); c.closePath(); };
    volume(c, ft, sombreia(cor, 0.15), [4.9, 8.6, 14.2, 3], { lw: 0.9, luz: 0.5, brilho: 0, baixo: 0 });
    for (const x of [6.6, 9.2, 14.8, 17.4]) joia(c, x, 9.7 + (x < 12 ? (12 - x) * -0.05 : (x - 12) * -0.05) + 0.45, 0.55, '#e8ecf0');
    for (const [x, y] of [[5.6, 5.4], [18.4, 5.4], [12, 21]]) joia(c, x, y, 0.5, '#e8ecf0');
  };
  // Escudo do Colosso: aro de pedra em oito lados e o miolo de âmbar, com um bichinho preso dentro
  ICONE_EQUIP.escudoColosso = (c, d) => {
    const cor = d.cor, pts = (r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return [12 + Math.cos(a) * r, 12.4 + Math.sin(a) * r * 1.06]; });
    cristal(c, 6.8, 5.8, 2.4, 4, -0.5, '#ffb84a', 0.8); cristal(c, 17.4, 5.6, 2.2, 4.4, 0.45, '#ffc860', 0.8);
    const fa = () => poliR(c, pts(10.2), 1.4);
    volume(c, fa, '#7a6248', [2, 1.6, 20, 21.6], { lw: 1.2, luz: 0.45, sombra: 0.5, brilho: 0.6, textura: () => {
      c.strokeStyle = 'rgba(40,28,20,.6)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(3.4, 9); c.lineTo(4.8, 10.2); c.moveTo(19.6, 15.4); c.lineTo(18.2, 16.8); c.lineTo(18.8, 18); c.moveTo(9, 21.2); c.lineTo(9.8, 19.8); c.stroke();
    } });
    const fi = () => poliR(c, pts(7.6), 1);
    fi(); c.fillStyle = radial(c, 10.6, 10.4, 9, [[0, '#fff0b0'], [0.35, '#ffc050'], [0.75, cor], [1, '#a85a10']]); c.fill();
    dentro(c, fi, () => {
      // o bichinho preso no âmbar
      c.fillStyle = 'rgba(90,45,10,.75)'; ell(c, 12.6, 13.4, 1.1, 1.8); c.fill(); circ(c, 12.6, 11.2, 0.8); c.fill();
      c.strokeStyle = 'rgba(90,45,10,.7)'; c.lineWidth = 0.35;
      c.beginPath(); for (const s of [-1, 1]) for (const k of [-0.6, 0.4, 1.4]) { c.moveTo(12.6 + s * 0.8, 13 + k); c.lineTo(12.6 + s * 2, 12.6 + k * 1.3); } c.stroke();
      c.fillStyle = 'rgba(255,240,200,.45)'; ell(c, 11.2, 12.4, 1.4, 0.6); c.fill(); ell(c, 14, 12.4, 1.4, 0.6); c.fill();
      c.strokeStyle = 'rgba(255,250,220,.75)'; c.lineWidth = 0.4; for (const [x, y, r] of [[8.6, 15.2, 0.6], [15.4, 9, 0.45], [9.6, 9.4, 0.35]]) { circ(c, x, y, r); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(7, 9.6); c.lineTo(10.6, 6); c.lineTo(12, 6); c.lineTo(7.4, 11.6); c.closePath(); c.fill();
    });
    borda(c, fi, 0.8, 0.9, 'rgba(255,250,220,.6)', 0.7);
    contorno(c, fi, 1);
  };
  ICONE_EQUIP.escudoTorre = (c, d) => {
    const cor = d.cor, aco = '#aab1ba';
    const fo = () => { c.beginPath(); c.moveTo(4.6, 5.8); c.quadraticCurveTo(12, 0.6, 19.4, 5.8); c.lineTo(19.4, 19.8); c.quadraticCurveTo(12, 23.6, 4.6, 19.8); c.closePath(); };
    volume(c, fo, aco, [4.6, 2.6, 14.8, 19.2], { lw: 1.2, luz: 0.55, sombra: 0.45, brilho: 0.6 });
    const fi = () => { c.beginPath(); c.moveTo(5.9, 6.4); c.quadraticCurveTo(12, 2.2, 18.1, 6.4); c.lineTo(18.1, 19.2); c.quadraticCurveTo(12, 22.2, 5.9, 19.2); c.closePath(); };
    volume(c, fi, cor, [5.9, 3.6, 12.2, 17], { lw: 0.9, luz: 0.4, sombra: 0.5, brilho: 0.6, textura: () => {
      for (const y of [7.6, 16.4]) { c.fillStyle = aco; c.beginPath(); c.moveTo(4, y); c.quadraticCurveTo(12, y + 1, 20, y); c.lineTo(20, y + 1.6); c.quadraticCurveTo(12, y + 2.6, 4, y + 1.6); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.6; c.stroke(); }
      c.fillStyle = 'rgba(31,24,56,.2)'; c.fillRect(12, 2, 8, 22);
    } });
    for (const y of [8.4, 17.2]) for (const x of [7.4, 16.6]) joia(c, x, y + 0.3, 0.5, '#e8ecf0');
    // a torre de prata no meio
    const ft = () => { c.beginPath(); c.moveTo(9.6, 15.4); c.lineTo(9.6, 10.6); c.lineTo(9.4, 10.6); c.lineTo(9.4, 9.2); c.lineTo(10.4, 9.2); c.lineTo(10.4, 10); c.lineTo(11.5, 10); c.lineTo(11.5, 9.2); c.lineTo(12.5, 9.2); c.lineTo(12.5, 10); c.lineTo(13.6, 10); c.lineTo(13.6, 9.2); c.lineTo(14.6, 9.2); c.lineTo(14.6, 10.6); c.lineTo(14.4, 10.6); c.lineTo(14.4, 15.4); c.closePath(); };
    volume(c, ft, '#e8ecf0', [9.4, 9.2, 5.2, 6.2], { lw: 0.8, luz: 0.4, brilho: 0, baixo: 0 });
    c.fillStyle = sombreia(cor, 0.4); c.beginPath(); c.moveTo(11.2, 15.4); c.lineTo(11.2, 13.8); c.arc(12, 13.8, 0.8, Math.PI, 0); c.lineTo(12.8, 15.4); c.closePath(); c.fill();
  };
  // Égide Sagrada: escudo de ouro com sol, asas dos lados e um brilho em volta
  ICONE_EQUIP.egideSagrada = (c, d) => {
    const cor = d.cor;
    aura(c, 12, 12, 11.6, '#fff4c0', 0.6);
    asinhaIc(c, 7.2, 12.4, -1, 0.95); asinhaIc(c, 16.8, 12.4, 1, 0.95);
    volume(c, () => gotaEscudo(c, 0, 5.4, 18.6), cor, [5.4, 2.4, 13.2, 19.6], { lw: 1.2, luz: 0.55, sombra: 0.45, brilho: 0.7 });
    const ff = () => gotaEscudo(c, 1.5, 5.4, 18.6);
    volume(c, ff, '#fbf6ea', [6.9, 3.9, 10.2, 16], { lw: 0.9, luz: 0.2, sombra: 0.3, brilho: 0, textura: () => {
      c.fillStyle = 'rgba(31,24,56,.12)'; c.fillRect(12, 2, 8, 22);
    } });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, r1 = i % 2 ? 4.4 : 5.4;
      c.beginPath(); c.moveTo(12 + Math.cos(a - 0.2) * 2.2, 11.4 + Math.sin(a - 0.2) * 2.2); c.lineTo(12 + Math.cos(a) * r1, 11.4 + Math.sin(a) * r1); c.lineTo(12 + Math.cos(a + 0.2) * 2.2, 11.4 + Math.sin(a + 0.2) * 2.2); c.closePath();
      c.fillStyle = i % 2 ? '#f0b830' : OURO; c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.5; c.stroke();
    }
    volume(c, () => circ(c, 12, 11.4, 2.6), OURO, [9.4, 8.8, 5.2, 5.2], { lw: 0.9, luz: 0.6, brilho: 0, baixo: 0 });
    joia(c, 12, 11.4, 1.4, '#6ab8ff');
    for (const [x, y] of [[8.2, 5.6], [15.8, 5.6], [12, 19.6]]) joia(c, x, y, 0.75, '#e04a6a');
    estrela4(c, 20.8, 3.2, 1.4, '#ffffff', 0.4); estrela4(c, 3, 19.6, 1, '#ffffff', 0.35);
  };

  // ----- capas (vistas de frente, abertas no meio) -----
  function capaIc(c, o) {
    const cor = o.cor, forro = o.forro ?? sombreia(cor, 0.45);
    if (o.atras) o.atras();
    const f = () => {
      c.beginPath(); c.moveTo(8.4, 3.2); c.quadraticCurveTo(12, 4.6, 15.6, 3.2); c.quadraticCurveTo(19.6, 4, 20.6, 8); c.quadraticCurveTo(21.6, 14, 22.2, 20.4);
      if (o.barraPenas) { for (let i = 0; i < 7; i++) { const x0 = 22.2 - i * 2.94, x1 = x0 - 2.94; c.quadraticCurveTo(x0 - 0.6, 23, (x0 + x1) / 2, 22.4 + (i % 2) * 0.4); c.quadraticCurveTo(x1 + 0.6, 22.4, x1, 20.6); } }
      else { c.quadraticCurveTo(20.6, 21.6, 18.8, 20.8); c.quadraticCurveTo(16.8, 22.2, 14.8, 21); c.quadraticCurveTo(12, 22.4, 9.2, 21); c.quadraticCurveTo(7.2, 22.2, 5.2, 20.8); c.quadraticCurveTo(3.4, 21.6, 1.8, 20.4); }
      c.quadraticCurveTo(2.4, 14, 3.4, 8); c.quadraticCurveTo(4.4, 4, 8.4, 3.2); c.closePath();
    };
    volume(c, f, cor, [1.8, 3.2, 20.4, 19.2], { lw: 1.2, luz: o.luz ?? 0.38, sombra: 0.45, brilho: 0.7, textura: () => {
      if (o.textura) o.textura();
      // dobras
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.5); c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(6.2, 8); c.quadraticCurveTo(5.4, 14, 5.2, 20.6); c.moveTo(17.8, 8); c.quadraticCurveTo(18.6, 14, 18.8, 20.6); c.stroke();
      c.strokeStyle = 'rgba(255,252,235,.3)'; c.beginPath(); c.moveTo(4.6, 9); c.quadraticCurveTo(3.8, 14, 3.6, 19.6); c.stroke();
      // o forro aparece no meio
      const fv = () => { c.beginPath(); c.moveTo(10.6, 5); c.lineTo(13.4, 5); c.quadraticCurveTo(14.2, 13, 15.8, 22.6); c.lineTo(8.2, 22.6); c.quadraticCurveTo(9.8, 13, 10.6, 5); c.closePath(); };
      fv(); c.fillStyle = forro; c.fill();
      dentro(c, fv, () => { c.fillStyle = grad(c, 5, 12, 'rgba(31,24,56,.55)', 'rgba(31,24,56,0)'); c.fillRect(6, 5, 12, 8); if (o.forroTex) o.forroTex(); });
      fv(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke();
    } });
    // gola
    const fg = () => { c.beginPath(); c.moveTo(7.8, 3.4); c.quadraticCurveTo(12, 5.4, 16.2, 3.4); c.quadraticCurveTo(16.8, 5.4, 15.8, 6.4); c.quadraticCurveTo(12, 7.4, 8.2, 6.4); c.quadraticCurveTo(7.2, 5.4, 7.8, 3.4); c.closePath(); };
    volume(c, fg, o.gola ?? sombreia(cor, 0.15), [7.2, 3.4, 9.6, 4], { lw: 1, luz: 0.4, brilho: 0, baixo: 0, textura: o.golaTex });
    if (o.fecho) o.fecho(); else joia(c, 12, 6.4, 1.3, OURO);
    if (o.extra) o.extra();
  }
  ICONE_EQUIP.capaLa = (c, d) => capaIc(c, {
    cor: d.cor, forro: '#d8c49a', gola: '#efe3c4',
    textura: () => {
      // tricô: fileiras de vezinhos
      c.strokeStyle = rgba(sombreia(d.cor, 0.5), 0.5); c.lineWidth = 0.4;
      for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const x = 2 + i * 1.8, y = 8 + j * 1.6; c.beginPath(); c.moveTo(x - 0.5, y - 0.5); c.lineTo(x, y); c.lineTo(x + 0.5, y - 0.5); c.stroke(); }
    },
    golaTex: () => { c.fillStyle = 'rgba(160,130,90,.4)'; for (let i = 0; i < 9; i++) { circ(c, 8.4 + i * 0.95, 5.2 + Math.sin(i) * 0.5, 0.45); c.fill(); } },
    fecho: () => { volD(c, () => rr(c, 10.2, 6, 3.6, 1.3, 0.6), '#8a6038', [10.2, 6, 3.6, 1.3], { lin: true, lw: 0.8, brilho: 0 }); },
  });
  ICONE_EQUIP.capaPena = (c, d) => capaIc(c, {
    cor: d.cor, forro: '#4a3a5a', barraPenas: true, luz: 0.5, gola: '#2a2a38',
    textura: () => {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
        const x = 2 + i * 2.5 + (j % 2) * 1.25, y = 6.6 + j * 2;
        c.fillStyle = 'rgba(120,120,160,.28)'; c.beginPath(); c.moveTo(x - 1.2, y - 0.8); c.quadraticCurveTo(x - 1.1, y + 1.2, x, y + 1.4); c.quadraticCurveTo(x + 1.1, y + 1.2, x + 1.2, y - 0.8); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(170,170,210,.45)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x - 1.1, y + 0.2); c.quadraticCurveTo(x - 0.9, y + 1.3, x, y + 1.4); c.stroke();
      }
    },
    fecho: () => joia(c, 12, 6.4, 1.3, '#cfd5dc'),
  });
  ICONE_EQUIP.mantoCristal = (c, d) => capaIc(c, {
    cor: d.cor, forro: '#d8f4ff', luz: 0.45, gola: '#c8f0ff',
    textura: () => {
      c.fillStyle = 'rgba(255,255,255,.35)'; for (const [x, y] of [[4.6, 12], [18.6, 14], [6.6, 18], [17, 9.6]]) { c.beginPath(); c.moveTo(x, y - 1.6); c.lineTo(x + 1, y); c.lineTo(x, y + 1.6); c.lineTo(x - 1, y); c.closePath(); c.fill(); }
      c.strokeStyle = 'rgba(70,140,190,.4)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(3, 12); c.lineTo(7.6, 15); c.lineTo(5, 19); c.moveTo(21, 11); c.lineTo(16.6, 14.4); c.lineTo(19.4, 18.6); c.stroke();
    },
    extra: () => {
      for (const [x, y, w, h, a, k] of [[4.4, 7.6, 1.8, 4.6, -0.5, '#bff0ff'], [6.4, 6, 1.5, 3.6, -0.15, '#9fe0ff'], [19.6, 7.6, 1.8, 4.6, 0.5, '#bff0ff'], [17.6, 6, 1.5, 3.6, 0.15, '#9fe0ff']]) cristal(c, x, y, w, h, a, k, 0.8);
      estrela4(c, 20.8, 17.4, 1.3, '#ffffff', 0.4); estrela4(c, 3.4, 16, 1, '#ffffff', 0.35);
    },
    fecho: () => cristal(c, 12, 7.8, 2, 3.6, 0, '#6fd2ff', 0.8),
  });
  ICONE_EQUIP.capaExplorador = (c, d) => capaIc(c, {
    cor: d.cor, forro: '#6a4a2a', gola: sombreia(d.cor, 0.1),
    atras: () => {
      // o capuz caído atrás da gola
      const f = () => { c.beginPath(); c.moveTo(6.6, 5.6); c.bezierCurveTo(6.4, 1.2, 17.6, 1.2, 17.4, 5.6); c.closePath(); };
      volume(c, f, sombreia(d.cor, 0.15), [6.4, 2, 11.2, 3.6], { lw: 1.1, luz: 0.35, brilho: 0, baixo: 0 });
    },
    textura: () => {
      c.strokeStyle = rgba(sombreia(d.cor, 0.6), 0.6); c.lineWidth = 0.45; c.setLineDash([0.7, 0.6]);
      c.beginPath(); c.moveTo(2.4, 19.4); c.quadraticCurveTo(12, 21.4, 21.6, 19.4); c.stroke(); c.setLineDash([]);
      c.fillStyle = rgba(sombreia(d.cor, 0.3), 0.6); rr(c, 4.6, 13, 2.6, 2.4, 0.4); c.fill();
    },
    fecho: () => { volume(c, () => circ(c, 12, 6.4, 1.4), '#c9a13a', [10.6, 5, 2.8, 2.8], { lw: 0.9, luz: 0.6, brilho: 0, baixo: 0 }); c.strokeStyle = '#7a5a20'; c.lineWidth = 0.4; circ(c, 12, 6.4, 0.7); c.stroke(); },
  });
  ICONE_EQUIP.capaCeleste = (c, d) => capaIc(c, {
    cor: d.cor, forro: '#f4f0e6', gola: OURO, luz: 0.42,
    textura: () => {
      for (const [x, y, r] of [[4.6, 10.6, 1.1], [6.8, 15.4, 0.9], [4, 18.4, 0.8], [18.8, 11.4, 1], [17, 17, 1.1], [20.2, 16, 0.7], [7.8, 9.4, 0.6]]) estrela4(c, x, y, r, '#fff2b0');
      c.fillStyle = '#fff2b0'; for (const [x, y] of [[5.8, 13], [19.4, 19], [16.6, 13.4], [3.4, 14.4]]) { circ(c, x, y, 0.35); c.fill(); }
      c.fillStyle = OURO; c.beginPath(); c.moveTo(1, 19.6); c.quadraticCurveTo(3.4, 20.6, 5.2, 19.8); c.quadraticCurveTo(7.2, 21.2, 9.2, 20); c.quadraticCurveTo(12, 21.4, 14.8, 20); c.quadraticCurveTo(16.8, 21.2, 18.8, 19.8); c.quadraticCurveTo(20.6, 20.6, 23, 19.6); c.lineTo(23, 24); c.lineTo(1, 24); c.closePath(); c.fill();
    },
    fecho: () => joia(c, 12, 6.4, 1.5, '#6ab8ff'),
  });

  // ----- botas (de lado, a ponta para a direita, em par) -----
  function botaIc(c, x, y, cor, o = {}) {
    c.save(); c.translate(x, y);
    const h = o.cano ?? 0;
    const f = () => { c.beginPath(); c.moveTo(0.5, -h); c.lineTo(6.3, -h); c.lineTo(6.5, 7.4); c.quadraticCurveTo(7.3, 9.3, 10.4, 9.9); c.quadraticCurveTo(13.6, 10.5, 13.8, 12.6); c.lineTo(13.8, 13.4); c.lineTo(0, 13.4); c.quadraticCurveTo(-0.6, 10.6, 0, 8.2); c.closePath(); };
    volume(c, f, cor, [0, -h, 13.8, 13.4 + h], { lw: 1.1, luz: 0.42, sombra: 0.45, brilho: 0.6, lx: 0.25, ly: 0.3, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.6), 0.5); c.lineWidth = 0.45; c.beginPath(); c.moveTo(1.2, 9.6); c.quadraticCurveTo(4, 10.6, 6.8, 9.2); c.stroke();
      if (o.textura) o.textura(h);
    } });
    const sola = o.sola ?? '#3a2a1e';
    volume(c, () => { c.beginPath(); c.moveTo(-0.2, 12.4); c.lineTo(13.9, 12.4); c.quadraticCurveTo(14.4, 14.2, 13, 14.2); c.lineTo(-0.2, 14.2); c.closePath(); }, sola, [-0.2, 12.4, 14.4, 1.8], { lw: 1, luz: 0.3, brilho: 0, baixo: 0 });
    volume(c, () => rr(c, -0.2, 13.4, 3.6, 2, 0.4), sola, [-0.2, 13.4, 3.6, 2], { lw: 1, luz: 0.3, brilho: 0, baixo: 0 });
    if (o.extra) o.extra(h);
    c.restore();
  }
  function parBotasIc(c, cor, o = {}) {
    const dy = o.dy ?? 0;
    botaIc(c, 7.4, 4.6 + dy, sombreia(cor, 0.2), o);
    botaIc(c, 2.4, 6.6 + dy, cor, o);
  }
  // dobra clara no alto do cano
  const dobraIc = (c, h, cor) => volume(c, () => rr(c, -0.1, -h - 0.4, 6.9, 2.8, 0.6), cor, [-0.1, -h - 0.4, 6.9, 2.8], { lw: 1, luz: 0.4, brilho: 0, baixo: 0 });
  // tira com fivela em volta do cano
  const tiraBotaIc = (c, y, cor, fivela = OURO) => {
    volume(c, () => { c.beginPath(); c.moveTo(-0.3, y); c.lineTo(6.9, y - 0.4); c.lineTo(6.9, y + 1.2); c.lineTo(-0.3, y + 1.6); c.closePath(); }, cor, [-0.3, y - 0.4, 7.2, 2], { lw: 0.8, luz: 0.35, brilho: 0, baixo: 0 });
    rr(c, 4.2, y - 0.6, 1.8, 2.2, 0.3); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke(); c.strokeStyle = fivela; c.lineWidth = 0.5; c.stroke();
  };
  ICONE_EQUIP.botas = (c, d) => parBotasIc(c, d.cor, { extra: (h) => dobraIc(c, h, clareia(d.cor, 0.15)) });
  ICONE_EQUIP.botasAndarilho = (c, d) => parBotasIc(c, d.cor, {
    textura: () => {
      c.strokeStyle = '#e8d8b8'; c.lineWidth = 0.45;
      for (let y = 2.6; y < 8.6; y += 1.5) { c.beginPath(); c.moveTo(4.6, y); c.lineTo(6.6, y + 0.9); c.moveTo(6.6, y); c.lineTo(4.6, y + 0.9); c.stroke(); }
      c.fillStyle = 'rgba(200,170,120,.35)'; rr(c, 8.4, 10.2, 2.4, 1.6, 0.4); c.fill();
    },
    extra: (h) => { dobraIc(c, h, '#a8784a'); tiraBotaIc(c, 7.6, '#4a3020', '#cfd5dc'); },
  });
  ICONE_EQUIP.botasExplorador = (c, d) => parBotasIc(c, d.cor, {
    cano: 2.2, dy: 0.8, sola: '#2a1e16',
    extra: (h) => { dobraIc(c, h, sombreia(d.cor, 0.25)); tiraBotaIc(c, 2.6, '#2a1e16'); tiraBotaIc(c, 6.6, '#2a1e16'); },
  });
  ICONE_EQUIP.grevasCelestes = (c, d) => parBotasIc(c, d.cor, {
    cano: 1.4, dy: 0.6, sola: '#8a929c',
    textura: (h) => {
      c.strokeStyle = rgba(sombreia(d.cor, 0.5), 0.7); c.lineWidth = 0.5;
      for (const y of [1.6, 4.4]) { c.beginPath(); c.moveTo(0, y); c.lineTo(6.8, y - 0.3); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(1.2, -h + 0.6, 0.8, 8);
      c.fillStyle = OURO; c.fillRect(-1, -h, 9, 1.1); c.beginPath(); c.moveTo(6.6, 8.4); c.quadraticCurveTo(9.4, 8.6, 11.6, 10.4); c.lineTo(10.8, 11.2); c.quadraticCurveTo(8.8, 9.8, 6.4, 9.6); c.closePath(); c.fill();
    },
    extra: (h) => { asinhaIc(c, 1.4, 3 - h * 0.3, -1, 0.46); joia(c, 3.6, 7.4, 0.8, '#6ab8ff'); },
  });
  // Sandália vista de cima: sola no formato do pé, tiras cruzadas na frente e a tira do calcanhar com fivela
  function sandaliaIc(c, x, y, ang, s, cor) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, 1);
    const fs = (dx, dy) => () => { c.beginPath(); c.moveTo(dx + 0.4, dy - 8.4); c.bezierCurveTo(dx + 3, dy - 8.4, dx + 3.6, dy - 4.4, dx + 3.2, dy - 1.6); c.bezierCurveTo(dx + 2.8, dy + 1, dx + 3.2, dy + 3.4, dx + 3, dy + 5.6); c.bezierCurveTo(dx + 2.8, dy + 8.6, dx - 2.8, dy + 8.6, dx - 2.9, dy + 5.6); c.bezierCurveTo(dx - 3, dy + 3, dx - 2.2, dy + 0.6, dx - 2.6, dy - 2); c.bezierCurveTo(dx - 3.2, dy - 5, dx - 2.4, dy - 8.4, dx + 0.4, dy - 8.4); c.closePath(); };
    volume(c, fs(0.5, 0.9), sombreia(cor, 0.45), [-2.5, -7.5, 6.6, 16.5], { lw: 1, luz: 0.2, brilho: 0, baixo: 0 });
    volume(c, fs(0, 0), cor, [-3, -8.4, 6.6, 16.5], { lw: 1, luz: 0.4, sombra: 0.4, brilho: 0.6, textura: () => {
      c.fillStyle = 'rgba(31,24,56,.18)'; ell(c, 0.3, -4.6, 1.8, 2.4); c.fill(); ell(c, 0.1, 4.8, 1.6, 2); c.fill();
    } });
    const correia = (pts) => volume(c, () => poli(c, pts), sombreia(cor, 0.25), [-4, -7, 8, 14], { lw: 0.9, luz: 0.45, brilho: 0, baixo: 0 });
    correia([[-3.4, -5.6], [-2.6, -6.8], [3.6, -2.8], [2.8, -1.6]]);
    correia([[3.6, -5.6], [2.8, -6.8], [-3.4, -2.8], [-2.6, -1.6]]);
    correia([[-3.4, 3.4], [3.4, 3.4], [3.4, 4.9], [-3.4, 4.9]]);
    joia(c, 0.3, -4.2, 0.65, OURO);
    rr(c, 1.6, 3.1, 1.6, 2.1, 0.3); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke(); c.strokeStyle = OURO; c.lineWidth = 0.45; c.stroke();
    c.restore();
  }
  ICONE_EQUIP.sandalias = (c, d) => { sandaliaIc(c, 15.6, 11.2, 0.16, -1, sombreia(d.cor, 0.12)); sandaliaIc(c, 8.4, 12.6, -0.16, 1, d.cor); };

  // ----- acessórios -----
  ICONE_EQUIP.brincoFlor = (c, d) => {
    const cor = d.cor;
    traco(c, () => { c.beginPath(); c.moveTo(12, 8.6); c.lineTo(12, 4.4); c.quadraticCurveTo(12.2, 1.8, 14.4, 2.2); c.quadraticCurveTo(16.4, 2.8, 15.8, 5.6); }, 0.8, OURO, 'rgba(255,255,255,.5)');
    traco(c, linhaPts(c, [[12, 15], [12, 18]]), 0.5, OURO);
    folhaItem(c, 10.2, 13.2, 5, 15.4, 1.6, '#6aac4a', 0.8); folhaItem(c, 13.8, 13.2, 19, 15.4, 1.6, '#5a9a44', 0.8);
    volume(c, () => { c.beginPath(); nuvem(c, 12, 11.4, 3.9, 5, -Math.PI / 2); }, cor, [7.6, 7, 8.8, 8.8], { lw: 1.1, luz: 0.4, sombra: 0.35, brilho: 0.6, textura: () => {
      c.strokeStyle = rgba(sombreia(cor, 0.45), 0.6); c.lineWidth = 0.45;
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; c.beginPath(); c.moveTo(12 + Math.cos(a) * 1.4, 11.4 + Math.sin(a) * 1.4); c.lineTo(12 + Math.cos(a) * 3.2, 11.4 + Math.sin(a) * 3.2); c.stroke(); }
    } });
    joia(c, 12, 11.4, 1.3, '#f0b030');
    volume(c, () => { c.beginPath(); c.moveTo(12, 17.6); c.quadraticCurveTo(14.2, 20.4, 12, 21.8); c.quadraticCurveTo(9.8, 20.4, 12, 17.6); c.closePath(); }, '#fbf0f6', [10.3, 17.6, 3.4, 4.2], { lw: 0.8, luz: 0.5, brilho: 0, baixo: 0 });
    c.fillStyle = '#ffffff'; circ(c, 11.4, 19.6, 0.45); c.fill();
  };
  // Luva aberta de frente, dedos para cima
  function luvaIc(c, x, y, ang, cor) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const w = 1.75, dedos = [[-3.5, -6.4], [-1.75, -7.5], [0, -7.2], [1.75, -6]];
    const f = () => {
      c.beginPath(); c.moveTo(-3.6, 3.8); c.lineTo(-3.7, 0.6); c.quadraticCurveTo(-5.2, 0, -5.9, -1.8); c.arc(-5, -2.3, 1, Math.PI * 0.85, -Math.PI * 0.25); c.quadraticCurveTo(-4.1, -1.6, -3.5, -2.2);
      dedos.forEach(([dx, topo], i) => { c.lineTo(dx, topo + w / 2); c.arc(dx + w / 2, topo + w / 2, w / 2, Math.PI, 0); c.lineTo(dx + w, i < 3 ? -2 : -1.4); });
      c.lineTo(3.6, 0.6); c.lineTo(3.6, 3.8); c.closePath();
    };
    volume(c, f, cor, [-6, -7.5, 9.6, 11.3], { lw: 1, luz: 0.42, sombra: 0.45, brilho: 0.6, textura: () => {
      c.setLineDash([0.6, 0.5]); c.strokeStyle = 'rgba(255,230,190,.6)'; c.lineWidth = 0.4;
      for (const k of [-1.6, 0, 1.6]) { c.beginPath(); c.moveTo(k, -1); c.lineTo(k * 1.1, 2.4); c.stroke(); }
      c.setLineDash([]);
    } });
    volume(c, () => { c.beginPath(); c.moveTo(-4, 3.2); c.lineTo(4, 3.2); c.lineTo(4.6, 6.6); c.lineTo(-4.6, 6.6); c.closePath(); }, sombreia(cor, 0.25), [-4.6, 3.2, 9.2, 3.4], { lw: 1, luz: 0.4, brilho: 0, baixo: 0 });
    c.restore();
  }
  ICONE_EQUIP.luvaCouro = (c, d) => { luvaIc(c, 15, 11.4, 0.3, sombreia(d.cor, 0.15)); luvaIc(c, 9, 13, -0.22, d.cor); };
  ICONE_EQUIP.anelAmbar = (c, d) => {
    const cor = d.cor;
    // aro: atrás mais escuro, na frente mais claro
    c.beginPath(); c.ellipse(12, 15.4, 7.2, 4.4, 0, 0, TAU); c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.ellipse(12, 15.4, 7.2, 4.4, 0, Math.PI, 0); c.strokeStyle = '#a07a20'; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.ellipse(12, 15.4, 7.2, 4.4, 0, 0, Math.PI); c.strokeStyle = OURO; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.ellipse(12, 15.1, 7.2, 4.4, 0, Math.PI * 0.6, Math.PI * 0.95); c.strokeStyle = '#fff4c0'; c.lineWidth = 0.5; c.stroke();
    // engaste e a pedra
    volume(c, () => ell(c, 12, 9.8, 5.2, 4.4), OURO, [6.8, 5.4, 10.4, 8.8], { lw: 1.1, luz: 0.55, brilho: 0, baixo: 0 });
    for (const [x, y] of [[8, 7], [16, 7], [8, 12.6], [16, 12.6]]) joia(c, x, y, 0.6, '#ffe070');
    const fp = () => ell(c, 12, 9.8, 3.9, 3.2);
    fp(); c.fillStyle = radial(c, 10.8, 8.6, 5.4, [[0, '#fff0b0'], [0.4, '#ffc050'], [0.8, cor], [1, '#a85a10']]); c.fill();
    dentro(c, fp, () => {
      c.fillStyle = 'rgba(90,45,10,.7)'; ell(c, 12.6, 10.4, 0.7, 1.1); c.fill(); circ(c, 12.6, 9, 0.5); c.fill();
      c.strokeStyle = 'rgba(90,45,10,.6)'; c.lineWidth = 0.3; c.beginPath(); for (const s of [-1, 1]) for (const k of [-0.3, 0.4]) { c.moveTo(12.6 + s * 0.5, 10.2 + k); c.lineTo(12.6 + s * 1.3, 9.9 + k * 1.3); } c.stroke();
      c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.ellipse(10.6, 8.4, 1.5, 0.8, -0.5, 0, TAU); c.fill();
    });
    contorno(c, fp, 0.9);
    estrela4(c, 18.4, 4.4, 1.3, '#ffffff', 0.4);
  };
  // Broche da Rainha: uma vespa de ouro de coroa, com asas de vidro e um rubi
  ICONE_EQUIP.brocheRainha = (c, d) => {
    const cor = d.cor;
    for (const s of [-1, 1]) {
      const X = (v) => 12 + s * v;
      for (const [a, L, W, yy] of [[0.92, 7.6, 2.6, 10.2], [1.42, 5.8, 2.1, 12]]) {
        c.save(); c.translate(X(1.6), yy); c.rotate(s * -a);
        const fa = () => ell(c, 0, -L / 2, W, L / 2);
        asaVidro(c, fa, [-W, -L, W * 2, L], '#fff2c0', () => { c.moveTo(0, -0.4); c.lineTo(0, -L + 0.8); }, 'rgba(160,120,40,.45)');
        c.restore();
      }
    }
    const fb = () => ell(c, 12, 15.4, 2.9, 4.4);
    volume(c, fb, cor, [9.1, 11, 5.8, 8.8], { lw: 1.1, luz: 0.5, brilho: 0.6, textura: () => { c.fillStyle = '#3a2e24'; for (const y of [13.6, 16.2, 18.6]) { c.beginPath(); c.ellipse(12, y, 3.2, 0.7, 0, 0, TAU); c.fill(); } } });
    volume(c, () => poli(c, [[11.2, 19.4], [12.8, 19.4], [12, 21.8]]), '#3a2e24', [11.2, 19.4, 1.6, 2.4], { lw: 0.7, luz: 0.4, brilho: 0, baixo: 0 });
    volume(c, () => circ(c, 12, 10, 2.3), cor, [9.7, 7.7, 4.6, 4.6], { lw: 1, luz: 0.5, brilho: 0, baixo: 0 });
    joia(c, 12, 10.1, 1.05, '#d63c3c');
    volume(c, () => circ(c, 12, 6.6, 1.7), cor, [10.3, 4.9, 3.4, 3.4], { lw: 1, luz: 0.5, brilho: 0, baixo: 0 });
    c.fillStyle = OUT; circ(c, 11.3, 6.6, 0.45); c.fill(); circ(c, 12.7, 6.6, 0.45); c.fill();
    coroa(c, 12, 4.6, 0.22);
  };
  // Corrente em V do alto até a argola do pingente
  function correnteIc(c, y, cor = '#cfd5dc') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const t = i / 5.6, px = 12 + s * (8.6 - t * 7.4), py = 2.5 + t * (y - 3.1);
        c.save(); c.translate(px, py); c.rotate(s * -0.9 + (i % 2) * s * 1.2);
        ell(c, 0, 0, 0.75, 0.48); c.strokeStyle = OUT; c.lineWidth = 0.95; c.stroke(); c.strokeStyle = cor; c.lineWidth = 0.4; c.stroke();
        c.restore();
      }
    }
    circ(c, 12, y, 1); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.strokeStyle = cor; c.lineWidth = 0.55; c.stroke();
  }
  ICONE_EQUIP.pingenteRachado = (c, d) => {
    const cor = d.cor;
    aura(c, 12, 14.4, 8, cor, 0.5);
    correnteIc(c, 6.6);
    volume(c, () => { c.beginPath(); c.moveTo(12, 7.4); c.quadraticCurveTo(17.4, 12.6, 16.2, 17.4); c.quadraticCurveTo(14.8, 21.6, 12, 21.6); c.quadraticCurveTo(9.2, 21.6, 7.8, 17.4); c.quadraticCurveTo(6.6, 12.6, 12, 7.4); c.closePath(); }, '#cfd5dc', [6.6, 7.4, 10.8, 14.2], { lw: 1.1, luz: 0.55, brilho: 0, baixo: 0 });
    gema(c, { pts: [[12, 9.4], [15, 13.6], [14.6, 18.2], [12, 20], [9.4, 18.2], [9, 13.6]], cor, r: 0.6, lw: 0.9, luz: 0.5,
      faces: [[[[12, 9.4], [12, 15], [9, 13.6]], 0.45], [[[12, 9.4], [15, 13.6], [12, 15]], -0.1], [[[12, 15], [14.6, 18.2], [12, 20]], -0.25]],
      textura: () => { c.strokeStyle = 'rgba(40,60,90,.85)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(9.4, 12.6); c.lineTo(11.2, 14.2); c.lineTo(10.6, 15.6); c.lineTo(12.8, 17); c.lineTo(12.4, 18.6); c.lineTo(14, 19.6); c.stroke(); },
      brilhos: [[10.4, 11.6, 1]] });
  };
  ICONE_EQUIP.lanternaCristal = (c, d) => {
    const cor = d.cor, metal = '#5a5048';
    aura(c, 12, 12.4, 11.4, cor, 0.6);
    circ(c, 12, 3.2, 1.3); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = '#8a8078'; c.lineWidth = 0.7; c.stroke();
    volume(c, () => poli(c, [[7.4, 6.6], [16.6, 6.6], [14.6, 4.2], [9.4, 4.2]]), metal, [7.4, 4.2, 9.2, 2.4], { lw: 1, luz: 0.5, brilho: 0, baixo: 0 });
    const fv = () => rr(c, 8, 6.4, 8, 10.8, 1);
    fv(); c.fillStyle = 'rgba(255,248,210,.55)'; c.fill();
    dentro(c, fv, () => {
      aura(c, 12, 11.8, 6, '#fff8d0', 0.9);
      cristal(c, 12, 15.4, 2.8, 7.4, 0, cor, 0.7);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(8.8, 7, 0.8, 9.6);
    });
    contorno(c, fv, 1);
    for (const x of [8.4, 15.6]) volD(c, () => rr(c, x - 0.7, 6.2, 1.4, 11.2, 0.4), metal, [x - 0.7, 6.2, 1.4, 11.2], { lin: true, lw: 0.8, brilho: 0 });
    volume(c, () => poli(c, [[7.2, 17], [16.8, 17], [15.6, 19.6], [8.4, 19.6]]), metal, [7.2, 17, 9.6, 2.6], { lw: 1, luz: 0.5, brilho: 0, baixo: 0 });
    estrela4(c, 4, 6.4, 1.3, '#ffffff', 0.4); estrela4(c, 20, 17.6, 1, '#fff6c0');
  };
  ICONE_EQUIP.amuletoEco = (c, d) => {
    const cor = d.cor;
    // ondas do eco em volta
    c.lineWidth = 0.6;
    for (const [r, a] of [[8.4, 0.55], [10.4, 0.3]]) for (const s of [-1, 1]) { c.strokeStyle = rgba(cor, a); c.beginPath(); c.arc(12, 14, r, s < 0 ? Math.PI * 0.75 : -Math.PI * 0.25, s < 0 ? Math.PI * 1.25 : Math.PI * 0.25); c.stroke(); }
    correnteIc(c, 6.4, OURO);
    const fc = (k) => () => { c.beginPath(); c.moveTo(12, 10.6 + k * 0.6); c.bezierCurveTo(12.6 - k * 0.2, 8 + k, 18.4 - k, 8 + k, 17.4 - k * 0.9, 13 + k * 0.2); c.quadraticCurveTo(16.2 - k * 0.6, 17 - k * 0.4, 12, 20.6 - k * 1.2); c.quadraticCurveTo(7.8 + k * 0.6, 17 - k * 0.4, 6.6 + k * 0.9, 13 + k * 0.2); c.bezierCurveTo(5.6 + k, 8 + k, 11.4 + k * 0.2, 8 + k, 12, 10.6 + k * 0.6); c.closePath(); };
    volume(c, fc(0), OURO, [5.8, 8, 12.4, 12.6], { lw: 1.1, luz: 0.55, brilho: 0, baixo: 0 });
    volume(c, fc(1.4), cor, [7.2, 9.4, 9.6, 9.6], { lw: 0.8, luz: 0.55, sombra: 0.4, brilho: 0, baixo: 0, textura: () => { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(12, 11.4); c.lineTo(9, 10.4); c.lineTo(8.4, 13); c.lineTo(12, 18.4); c.closePath(); c.fill(); } });
    reflexo(c, 9.8, 11.6, 1, 0.55, -0.6, 0.9);
    estrela4(c, 19.6, 6.4, 1.2, '#ffffff', 0.4);
  };
  ICONE_EQUIP.amuletoFonte = (c, d) => {
    const cor = d.cor;
    aura(c, 12, 14.4, 9, cor, 0.55);
    correnteIc(c, 6.4, OURO);
    const fg = (k) => () => { c.beginPath(); c.moveTo(12, 7.6 + k * 1.2); c.quadraticCurveTo(17.6 - k, 13.4, 17 - k * 0.9, 16.4); c.quadraticCurveTo(16.4 - k * 0.6, 21 - k * 0.8, 12, 21 - k * 0.8); c.quadraticCurveTo(7.6 + k * 0.6, 21 - k * 0.8, 7 + k * 0.9, 16.4); c.quadraticCurveTo(6.4 + k, 13.4, 12, 7.6 + k * 1.2); c.closePath(); };
    volume(c, fg(0), OURO, [7, 7.6, 10, 13.4], { lw: 1.1, luz: 0.55, brilho: 0, baixo: 0 });
    volume(c, fg(1.3), cor, [8.2, 9.2, 7.6, 10.6], { lw: 0.8, luz: 0.6, sombra: 0.4, brilho: 0, baixo: 0, textura: () => {
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.45; c.beginPath(); c.arc(12, 17, 1.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(12, 17.4, 2.6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } });
    reflexo(c, 10.4, 13.6, 0.7, 1.4, 0.4, 0.85);
    for (const s of [-1, 1]) folhaItem(c, 12 + s * 1.2, 8.6, 12 + s * 4.6, 7.2, 1.2, OURO, 0.7);
    estrela4(c, 19.6, 18.6, 1.3, '#ffffff', 0.4); estrela4(c, 4.4, 13, 1, '#e8f8ff');
  };

  // Tipos sem desenho próprio (equipamentos novos): a forma do tipo com a cor do equipamento
  ICONE_TIPO.corpo = (c, d) => roupaIc(c, { cor: d.cor || '#e4d1a2', manga: 'curta', extra: () => cintoIc(c, 14, '#7a4d28') });
  ICONE_TIPO.escudo = (c, d) => { volume(c, () => gotaEscudo(c), sombreia(d.cor || FERRO, 0.25), [3.4, 2.4, 17.2, 19.6], { lw: 1.2, luz: 0.5, brilho: 0.6 }); volume(c, () => gotaEscudo(c, 1.5), d.cor || FERRO, [4.9, 3.9, 14.2, 16], { lw: 0.9, luz: 0.55, brilho: 0.7 }); };
  ICONE_TIPO.capa = (c, d) => capaIc(c, { cor: d.cor || '#8a4a3a' });
  ICONE_TIPO.pes = (c, d) => parBotasIc(c, d.cor || COURO);
  ICONE_TIPO.acessorio = (c, d) => { correnteIc(c, 6.4, OURO); volume(c, () => circ(c, 12, 14.2, 5.4), OURO, [6.6, 8.8, 10.8, 10.8], { lw: 1.1, luz: 0.55, brilho: 0, baixo: 0 }); joia(c, 12, 14.2, 3.6, d.cor || '#d63c3c'); };
  // ---------- v0.20.3: cartas com o retrato do monstro ----------
  // Pergaminho (dourado e com coroa nos chefes), o monstro numa janela com o fundo da cor dele e, embaixo,
  // o símbolo do lugar onde a carta encaixa. O retrato sai da textura do monstro, que fica pronta antes
  // (com a imagem trocada, se houver); fora do jogo e em G.arte.desenhar, sai do desenho feito em K,
  // que dá o mesmo resultado.
  const retratos = {};
  let exportando = false;
  function fonteRetrato(m) {
    if (!exportando && texturasJogo && texturasJogo.exists(m)) return texturasJogo.get(m).getSourceImage();
    if (!retratos[m]) {
      const [w, h, fn] = DESENHOS[m], cv = document.createElement('canvas');
      cv.width = Math.ceil(w * K); cv.height = Math.ceil(h * K);
      const c = cv.getContext('2d');
      c.scale(K, K); c.lineJoin = 'round'; c.lineCap = 'round';
      fn(c, w, h);
      retratos[m] = cv;
    }
    return retratos[m];
  }
  // Enquadramento do retrato: [zoom, dx, dy] (1, 0, 0 = o monstro inteiro, de pé no chão da janela)
  const ENQUADRA = {};
  // Símbolo do lugar de encaixe, centrado em (0, 0), com uns 4 de largura
  const SIMBOLO = {
    arma: (c) => {
      c.lineWidth = 0.95; c.beginPath(); c.moveTo(-1.3, 1.3); c.lineTo(1.8, -1.8); c.stroke();
      c.lineWidth = 0.8; c.beginPath(); c.moveTo(-1.7, 0.1); c.lineTo(-0.1, 1.7); c.moveTo(-1.3, 1.3); c.lineTo(-2.1, 2.1); c.stroke();
    },
    escudo: (c) => { c.beginPath(); c.moveTo(-1.7, -1.8); c.lineTo(1.7, -1.8); c.lineTo(1.7, -0.1); c.quadraticCurveTo(1.6, 1.4, 0, 2.1); c.quadraticCurveTo(-1.6, 1.4, -1.7, -0.1); c.closePath(); c.fill(); },
    corpo: (c) => { poli(c, [[-1, -1.9], [-0.4, -1.3], [0.4, -1.3], [1, -1.9], [2.1, -1], [1.4, -0.2], [1.3, 2], [-1.3, 2], [-1.4, -0.2], [-2.1, -1]]); c.fill(); },
    cabeca: (c) => { c.beginPath(); c.arc(0, 0.8, 1.75, Math.PI, 0); c.lineTo(2.3, 0.8); c.lineTo(2.3, 1.6); c.lineTo(-2.3, 1.6); c.lineTo(-2.3, 0.8); c.closePath(); c.fill(); },
    capa: (c) => { poli(c, [[-0.9, -1.9], [0.9, -1.9], [2, 1.9], [0.7, 1.5], [0, 2], [-0.7, 1.5], [-2, 1.9]]); c.fill(); },
    pes: (c) => { poli(c, [[-1.5, -2], [0.3, -2], [0.3, 0.4], [2.1, 1], [2.1, 2], [-1.5, 2]]); c.fill(); },
    acessorio: (c) => { c.lineWidth = 0.75; circ(c, 0, 0.7, 1.35); c.stroke(); poli(c, [[0, -2.1], [0.9, -1.1], [0, -0.3], [-0.9, -1.1]]); c.fill(); },
  };
  function desenhaCarta(c, id) {
    const it = G.ITENS[id], m = id[5].toLowerCase() + id.slice(6), chefe = !!(G.MONSTROS[m] && G.MONSTROS[m].chefe);
    const cor = it.cor || '#c9a13a';
    const cartao = () => rr(c, 2.2, 0.8, 17.6, 22.4, 2.4);
    cartao(); c.fillStyle = chefe ? grad(c, 0.8, 23.2, '#ffeaa8', '#d49a36') : grad(c, 0.8, 23.2, '#fbf2d8', '#dcc38a'); c.fill();
    dentro(c, cartao, () => { c.fillStyle = 'rgba(255,255,255,.28)'; poli(c, [[2, 8.6], [10.6, 0], [14.4, 0], [2, 12.6]]); c.fill(); });
    borda(c, cartao, 0.8, 0.9, 'rgba(255,255,240,.65)', 0.9);
    contorno(c, cartao, 1.35);
    rr(c, 3.5, 2.1, 15, 19.8, 1.5); c.strokeStyle = chefe ? '#a06a14' : '#b08a50'; c.lineWidth = 0.6; c.stroke();
    // janela com o monstro, funda: sombra no alto à esquerda, luz embaixo à direita.
    // Fundo claro da cor do monstro; monstro claro (fantasma, pedra branca) ganha fundo escuro para aparecer.
    const janela = () => rr(c, 4.4, 3, 13.2, 12.2, 1.2), n = parseInt(cor.slice(1), 16);
    const claro = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.72;
    janela();
    c.fillStyle = radial(c, 10, 7.4, 11, claro
      ? [[0, mistura(cor, '#8a7aa8', 0.55)], [0.55, mistura(cor, '#4a3e66', 0.62)], [1, mistura(cor, '#211a33', 0.74)]]
      : [[0, mistura(cor, '#fffbea', 0.74)], [0.55, mistura(cor, '#f4ead0', 0.46)], [1, mistura(cor, '#3a2e4a', 0.32)]]);
    c.fill();
    dentro(c, janela, () => {
      c.fillStyle = 'rgba(31,24,56,.2)'; ell(c, 11, 14.4, 5.4, 1.3); c.fill();
      const img = fonteRetrato(m), [w, h] = DESENHOS[m], [z, dx, dy] = ENQUADRA[m] || [1, 0, 0];
      const f = Math.min(12.2 / w, 11.4 / h) * z;
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(img, 11 - (w * f) / 2 + dx, 14.7 - h * f + dy, w * f, h * f);
    });
    borda(c, janela, 0.7, 0.7, 'rgba(31,24,56,.38)', 0.9);
    borda(c, janela, -0.6, -0.6, 'rgba(255,255,240,.55)', 0.6);
    contorno(c, janela, 1);
    // placa com o lugar de encaixe, entre dois rebites (pedrinhas vermelhas nos chefes)
    const placa = () => rr(c, 6.1, 16.5, 9.8, 4.4, 1.4);
    placa(); c.fillStyle = chefe ? grad(c, 16.5, 20.9, '#a8402e', '#6a1e1a') : grad(c, 16.5, 20.9, '#7e5a36', '#523620'); c.fill();
    borda(c, placa, 0.5, 0.6, 'rgba(255,240,200,.35)', 0.6);
    contorno(c, placa, 0.9);
    c.save(); c.translate(11, 18.7); c.scale(1.1, 1.1); c.fillStyle = c.strokeStyle = chefe ? '#ffe27a' : '#f4dca0';
    (SIMBOLO[it.encaixe] || SIMBOLO.acessorio)(c);
    c.restore();
    for (const x of [4.7, 17.3]) volume(c, () => circ(c, x, 18.7, 0.95), chefe ? '#e04848' : '#c9a13a', [x - 0.95, 17.75, 1.9, 1.9], { brilho: 0, lw: 0.6, luz: 0.5 });
    if (chefe) {
      coroa(c, 11, 2.7, 0.2, '#d63c3c');
      estrela4(c, 18.3, 3.4, 1.5, '#fff8d0'); estrela4(c, 3.9, 21.5, 1, '#fff8d0');
    }
  }
  G.registrarIcones = function () {
    for (const id in G.EQUIPS) DESENHOS[id] = [24, 24, (c) => iconeEquip(c, G.EQUIPS[id], id)];
    for (const id in G.ITENS) if (G.ITENS[id].carta) DESENHOS[id] = [22, 24, (c) => desenhaCarta(c, id)];
    DESENHOS.pedraRefino = [22, 20, (c) => minerio(c, '#7a8aa0', '#8fd0ff', false)];
    // v0.19.4: Pedra Encantada (Transmutação): a pedra de refino com brilho lilás e estrelinhas
    DESENHOS.pedraEncantada = [22, 20, (c) => minerio(c, '#8a64c0', '#e0b8ff', true)];
  };

  function escurece(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  // v0.14: espaço acima da cabeça para chapéus altos; a origem compensa para os pés ficarem no lugar
  G.TOPO_HEROI = 12;
  G.origemHeroi = (montado) => { const h = montado ? 80 : 60; return (0.94 * h + G.TOPO_HEROI) / (h + G.TOPO_HEROI); };
  // Herói desenhado com a roupa da classe, a arma e o chapéu que está usando.
  // v0.22.2: e com a aparência escolhida (p.visual: pele, cabelo, penteado e barba). G.provaVisual e G.provaTinta
  // valem só enquanto o Seu Abílio mostra como fica. op.classe e op.armaDaClasse: a prévia da tela de criação
  // (roupa de outra classe, com a arma de mostruário dela, sem os equipamentos).
  function montarHeroi(p, op = {}) {
    const classe = op.classe || p.classe;
    const o = Object.assign({}, PESSOAS[G.CLASSES[classe].sprite]);
    const eq = (slot) => (op.armaDaClasse || !p.equipado ? null : G.equipado(p, slot));
    const arma = eq('arma'), chapeu = p.semChapeu ? null : eq('cabeca'), rosto = eq('rosto');
    if (!op.armaDaClasse) o.arma = arma ? G.EQUIPS[arma.id].arma : null;
    if (arma) { o.corArma = G.EQUIPS[arma.id].cor; o.armaId = arma.id; }
    if (chapeu) { const d = G.EQUIPS[chapeu.id]; o.chapeu = d.visual; o.corChapeu = d.cor; o.chapeuId = chapeu.id; if (d.corPena) o.corPena = d.corPena; }
    if (rosto) { const d = G.EQUIPS[rosto.id]; o.rosto = d.visual; o.corRosto = d.cor; }
    const tinta = op.armaDaClasse ? null : G.provaTinta || p.tinta || null;
    if (tinta) {
      if (o.manga === o.roupa) o.manga = tinta;
      o.roupa = tinta; o.sombraRoupa = escurece(tinta, 0.82);
    }
    const v = G.visualValido(Object.assign({}, p.visual, op.armaDaClasse ? null : G.provaVisual));
    o.pele = v.pele; o.cabelo = v.cabelo;
    delete o.penteado; delete o.cabeloLongo; delete o.barba; delete o.barbaLonga;
    if (v.penteado === 'longo') o.cabeloLongo = true;
    // espetado debaixo de chapéu fica curto (as pontas furariam o chapéu)
    else if (v.penteado !== 'curto' && !(v.penteado === 'espetado' && o.chapeu)) o.penteado = v.penteado;
    if (v.barba !== 'sem') { o.barba = escurece(v.cabelo, 0.9); o.barbaLonga = v.barba === 'longa'; }
    const montado = !op.armaDaClasse && !!(G.buffs && G.buffs.montaria);
    const visual = `${v.pele}${v.cabelo}${v.penteado}${v.barba}`;
    const chave = `h_${classe}_${arma ? arma.id : '-'}_${chapeu ? chapeu.id : '-'}_${rosto ? rosto.id : '-'}_${tinta || '-'}_${montado ? p.montaria : '-'}_${visual}`;
    return { o, montado, chave };
  }
  function desenharHeroi(c, p, o, montado) {
    c.save(); c.translate(0, G.TOPO_HEROI); c.lineJoin = 'round'; c.lineCap = 'round';
    if (montado) montaria(c, p.montaria, () => { c.save(); c.translate(16, 6); pessoa(c, o); c.restore(); }, o);
    else pessoa(c, o);
    c.restore();
  }
  G.texturaHeroi = function (scene, p) {
    const { o, montado, chave } = montarHeroi(p);
    const T = scene.textures;
    if (!T.exists(chave)) {
      const w = montado ? 74 : 40, h = (montado ? 80 : 60) + G.TOPO_HEROI;
      const t = T.createCanvas(chave, w * K, h * K), c = t.getContext();
      c.save(); c.scale(K, K); desenharHeroi(c, p, o, montado); c.restore();
      t.refresh();
    }
    return chave;
  };
  // v0.22.2: desenha o herói a pé direto num canvas 2D (prévia da tela de criação). O desenho mede 40 x 72.
  G.desenharHeroiEm = function (c, p, op) {
    const { o } = montarHeroi(p, op);
    desenharHeroi(c, p, o, false);
  };
  // v0.22.3: olhos fechados por cima do herói já desenhado (a piscada da tela inicial); mesmas medidas do desenho
  G.piscarHeroi = function (c, p) {
    const pele = G.visualValido(p.visual).pele;
    c.save(); c.translate(0, G.TOPO_HEROI); c.lineCap = 'round';
    for (const x of [16.2, 23.8]) {
      c.fillStyle = clareia(pele, 0.06); ell(c, x, 19.1, 1.85, 2.45); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 1.5, 19.4); c.quadraticCurveTo(x, 20.5, x + 1.5, 19.4); c.stroke();
    }
    c.restore();
  };

  // ---------- v0.19.4: troca de imagens (assets/trocas.js) ----------
  // Os PNGs listados em assets/trocas.js entram no lugar do desenho que tem o mesmo nome de arquivo.
  // G.trocas = { chave: <img> }. O herói do jogador é montado em camadas e não é trocado.
  G.trocas = {};
  G.trocasFalhas = [];
  G.carregarTrocas = function () {
    const lista = Array.isArray(window.ELURIA_TROCAS) ? window.ELURIA_TROCAS : [];
    if (!Array.isArray(window.ELURIA_TROCAS)) G.trocasFalhas.push('assets/trocas.js não foi lido: o arquivo sumiu ou tem erro de digitação (confira as aspas e as vírgulas)');
    // v0.23.0: cópia em texto das imagens (assets/reserva.js), lida só quando o navegador não deixa usar os PNG
    let reserva = null;
    const lerReserva = () => reserva || (reserva = new Promise((ok) => {
      const s = document.createElement('script');
      s.onload = () => ok(window.ELURIA_RESERVA || {}); s.onerror = () => ok({});
      s.src = 'assets/reserva.js'; document.head.appendChild(s);
    }));
    const uma = (caminho) => new Promise((pronto) => {
      const arq = String(caminho).trim().replace(/^\/+/, '').replace(/^assets\//, '');
      const chave = arq.split('/').pop().replace(/\.png$/i, '');
      const naoDeixa = arq + ': o navegador não deixa usar a imagem' + (location.protocol === 'file:' ? ' (abra o jogo por um endereço, não direto do arquivo)' : ' (o site onde o jogo está não libera)');
      // cors: segunda tentativa, para quando o jogo roda numa moldura protegida (o servidor precisa liberar)
      const daReserva = () => lerReserva().then((r) => {
        const falhou = () => { G.trocasFalhas.push(naoDeixa); pronto(); };
        if (!r[arq]) return falhou();
        const img = new Image();
        img.onload = () => { G.trocas[chave] = img; pronto(); };
        img.onerror = falhou;
        img.src = r[arq];
      });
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
            if (!cors && location.protocol !== 'file:') return tentar(true); // direto do arquivo o cors nunca passa
            return daReserva();
          }
          pronto();
        };
        img.onerror = () => { if (cors) return daReserva(); G.trocasFalhas.push(arq + ': imagem não encontrada'); pronto(); };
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

  // ---------- v0.20.3: ícones nítidos na interface ----------
  // O <img> da mochila mostra cada unidade do desenho com até ~1,7 ponto CSS. A textura do jogo (K = 2 no
  // celular) ficava esticada e borrada em telas densas: o ícone é desenhado de novo com pixels de sobra para
  // a tela (2 no computador comum, 4 a 6 no celular), só quando aparece pela primeira vez, e fica guardado.
  const KI = Math.min(6, Math.max(2, Math.ceil(1.67 * (window.devicePixelRatio || 1) - 0.05)));
  const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const icones = {};
  G.icone = function (chave) {
    if (icones[chave]) return icones[chave];
    const d = DESENHOS[chave];
    if (d) {
      const [w, h, fn] = d, cv = document.createElement('canvas');
      cv.width = Math.ceil(w * KI); cv.height = Math.ceil(h * KI);
      const c = cv.getContext('2d');
      c.scale(KI, KI); c.lineJoin = 'round'; c.lineCap = 'round';
      if (!trocada(c, chave, w, h)) fn(c, w, h);
      return (icones[chave] = cv.toDataURL());
    }
    if (texturasJogo && texturasJogo.exists(chave)) return (icones[chave] = texturasJogo.get(chave).getSourceImage().toDataURL());
    return VAZIO;
  };
  // v0.20.4: os ícones dos equipamentos e das cartas só viram textura do jogo quando caem no chão pela primeira
  // vez. São 144 desenhos caprichados que quase nunca aparecem no mapa: sem eles o jogo abre mais rápido e
  // gasta menos memória. A mochila e as lojas usam G.icone, que desenha direto do DESENHOS.
  // v0.20.6: as figuras das classes (heroi...) também ficam para depois: o herói do jogador é montado em camadas
  // (G.texturaHeroi) e elas só servem para a pasta de assets
  const naHora = (chave) => !!(G.EQUIPS[chave] || (G.ITENS[chave] && G.ITENS[chave].carta) || (chave.startsWith('heroi') && PESSOAS[chave]));
  G.texturaNaHora = function (scene, chave) {
    const T = scene.textures, d = DESENHOS[chave];
    if (!d || T.exists(chave)) return chave;
    const [w, h, fn] = d, t = T.createCanvas(chave, Math.ceil(w * K), Math.ceil(h * K)), c = t.getContext();
    c.save(); c.scale(K, K); c.lineJoin = 'round'; c.lineCap = 'round';
    if (!trocada(c, chave, w, h)) fn(c, w, h);
    c.restore(); t.refresh();
    return chave;
  };

  // Prepara os ícones aos poucos, quando o navegador está à toa: a mochila abre sem esperar
  G.prepararIcones = function (ids) {
    const fila = [...new Set(ids)].filter((id) => !icones[id] && DESENHOS[id]);
    if (!fila.length) return;
    const espera = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 3000 }) : (fn) => setTimeout(fn, 60);
    function passo(prazo) {
      const temTempo = () => !!prazo && prazo.timeRemaining() > 3;
      do G.icone(fila.shift()); while (fila.length && temTempo());
      if (fila.length) espera(passo);
    }
    espera(passo);
  };

  // Chão: todos os tipos num único canvas, um quadro por tipo/variante
  const QUADROS_CHAO = [];
  for (const t of 'gfc') for (let v = 0; v < 4; v++) QUADROS_CHAO.push(t + v);
  QUADROS_CHAO.push('d0', 'd1', 's0', 's1', 'a0', 'a1', 'p0', 'p1', 'r0', 'r1', 'k0', 'k1', 'x0');

  // v0.23.3: os monstros comuns e a cor da linha de cada um (os chefes têm imagem pronta)
  const FINOS = {
    gosminha: '#1c4a26', gosmaAmbar: '#5e3210', gosminhaDourada: '#5e4210', lebrinha: '#4a3020', cogumelo: '#4a1f18',
    besouro: '#1f2a3a', lobo: '#262733', loboLua: '#2a3154', vespinha: '#3b2114', toquinho: '#38220f', toquinhoToco: '#38220f',
    fada: '#4e2348', aranha: '#1b2a1a', cervo: '#42260f', tatu: '#3e2a1a', corvo: '#191926', golem: '#352e2a',
    saqueador: '#2c1f1c', morcego: '#271a33', mineiro: '#30241c', cristalino: '#27345e', escudeiro: '#28293a',
    vagalume: '#2c2a14', corujaSombria: '#231c36', espantalho: '#3e2812', sentinela: '#33302e', harpia: '#22304f',
    golemRunico: '#2a2c40', espectro: '#26304e', quimera: '#42200f', cavaleiroCaido: '#22202e', morcegoAmbar: '#46230c',
    escorpiao: '#1a3045', guardiaoMineral: '#362a1f',
  };
  // v0.23.5: companheiros (linha igual à dos monstros) e cenário e objetos (linha um pouco menos fina)
  const FINOS_COMPANHEIROS = {
    aveCoruja: '#38271b', aveCorvo: '#191926', aveFalcao: '#3d2413', carrinho: '#3f2716', florCarnivora: '#3b1a2c',
  };
  const FINOS_CENARIO = {
    arvore: '#143a22', pinheiro: '#0f3029', arbusto: '#143a1e', arbustoSeco: '#43290f', barraca: '#3f2417', barricada: '#3f2716',
    caixote: '#43290f', canteiro: '#40270f', coluna: '#3a352f', colunaQuebrada: '#3a352f', cristal: '#1d3a63', estalagmite: '#2a2438',
    fogueira: '#40210f', lanterna: '#2b2530', paredeCaverna: '#241e33', pedra: '#2c3038', rochedo: '#3d3020',
    altar: '#322d3c', altarQuebrado: '#322d3c', coracaoEluria: '#4a1238', diarioMineiro: '#3f2213', estatuaSemRosto: '#33312f',
    mirante: '#3f2716', mural: '#3f2716', muralPedra: '#34302e', tabuaAntiga: '#38302a',
  };
  function afinar(lista, grossura) {
    for (const k in lista) {
      const d = DESENHOS[k], desenho = d[2];
      d[2] = (c, w, h) => {
        tomLinha = lista[k]; fina = grossura;
        try { desenho(c, w, h); } finally { tomLinha = null; fina = FINA; }
      };
    }
  }
  afinar(FINOS, FINA);
  afinar(FINOS_COMPANHEIROS, FINA);
  afinar(FINOS_CENARIO, 0.65);

  G.criarTexturas = function (scene) {
    const T = (texturasJogo = scene.textures);
    function tela(chave, w, h, desenho, k = K) {
      if (T.exists(chave)) T.remove(chave);
      const t = T.createCanvas(chave, Math.ceil(w * k), Math.ceil(h * k));
      const c = t.getContext();
      c.save(); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round';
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
    }, KC);
    quadros.forEach((q, i) => chao.add(q, 0, i * FW * KC, 0, FW * KC, FH * KC));
    // bordas entre tipos de chão: uma linha por tipo (e a espuma por último), uma coluna por posição
    // Cada quadro tem 2 unidades de folga em volta e é recortado num losango um pouco maior que o da casa:
    // assim a borda cobre por inteiro a beirada da casa de baixo e não aparece um fio da cor dela.
    const BW = FW + 4, BH = FH + 4;
    const bordas = tela('bordas', 8 * BW, LINHAS_BORDA.length * BH, (c) => {
      [...LINHAS_BORDA].forEach((t, lin) => {
        for (let q = 0; q < 8; q++) {
          c.save(); c.translate(q * BW + 2, lin * BH + 2);
          poli(c, [[34, -1.2], [69.4, 18], [34, 37.2], [-1.4, 18]]); c.clip();
          if (t === 'e') desenhaEspuma(c, q); else desenhaBorda(c, t, q);
          c.restore();
        }
      });
    }, KC);
    [...LINHAS_BORDA].forEach((t, lin) => { for (let q = 0; q < 8; q++) bordas.add(t + q, 0, q * BW * KC, lin * BH * KC, BW * KC, BH * KC); });
    // mancha redonda e suave (branca; o jogo multiplica pela cor da sombra)
    tela('mancha', MANCHA_W, MANCHA_H, (c) => {
      c.save(); c.translate(MANCHA_W / 2, MANCHA_H / 2); c.scale(1, MANCHA_H / MANCHA_W);
      c.fillStyle = radial(c, 0, 0, MANCHA_W / 2, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(-MANCHA_W / 2, -MANCHA_W / 2, MANCHA_W, MANCHA_W);
      c.restore();
    }, KM);

    G.registrarIcones();
    for (const chave in DESENHOS) {
      if (naHora(chave)) continue; // equipamentos e cartas: G.texturaNaHora, quando caem no chão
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

    // (equipamentos e cartas só usam a troca quando caem no chão: o nome vale se o desenho existe)
    const sobras = Object.keys(G.trocas).filter((k) => !G.trocasUsadas[k] && !(naHora(k) && DESENHOS[k]));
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
      exportando = true;
      try { fn(c, w, h); } finally { exportando = false; }
      return cv;
    },
    boneco(o, escala, tipoMontaria) {
      const w = tipoMontaria ? 74 : 40, h = (tipoMontaria ? 80 : 60) + G.TOPO_HEROI;
      const cv = document.createElement('canvas');
      cv.width = w * escala; cv.height = h * escala;
      const c = cv.getContext('2d');
      c.scale(escala, escala); c.translate(0, G.TOPO_HEROI); c.lineJoin = 'round'; c.lineCap = 'round';
      if (tipoMontaria) montaria(c, tipoMontaria, () => { c.save(); c.translate(16, 6); pessoa(c, o); c.restore(); }, o);
      else pessoa(c, o);
      return cv;
    },
  };

  // Quadro do chão para um tipo/variante
  G.quadroChao = function (tipo, v) {
    const t = G.TIPOS[tipo];
    if (t === 'g' || t === 'f' || t === 'c') return t + v;
    if (t === 'x') return 'x0';
    return t + (v % 2);
  };
})();
