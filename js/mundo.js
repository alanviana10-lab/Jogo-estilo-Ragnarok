// Mapa isométrico: geração do terreno, conversão de coordenadas e caminhos (A*).
(function () {
  'use strict';
  const G = window.G;

  const N = 48;          // casas por lado
  const TW = 64, TH = 32; // tamanho de uma casa na tela
  const C = N / 2;        // centro do mapa
  const OX = (N * TW) / 2, OY = TH;
  G.N = N; G.TW = TW; G.TH = TH; G.C = C;

  // Casa (gx, gy) -> ponto do mundo (centro do losango)
  G.iso = (gx, gy) => ({ x: ((gx - gy) * TW) / 2 + OX, y: ((gx + gy) * TH) / 2 + OY });
  // Ponto do mundo -> casa (fracionária)
  G.grade = (x, y) => {
    const dx = (x - OX) / (TW / 2), dy = (y - OY) / (TH / 2);
    return { gx: (dx + dy) / 2, gy: (dy - dx) / 2 };
  };

  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  G.rng = rng;

  // tipo: g grama · d terra · s areia · a água
  function gerarMapa(seed) {
    const r = rng(seed);
    const tipo = [], bloq = [], vari = [], objs = [];
    for (let y = 0; y < N; y++) {
      tipo.push(new Array(N).fill('g'));
      bloq.push(new Array(N).fill(false));
      vari.push(Array.from({ length: N }, () => Math.floor(r() * 4)));
    }

    // Lagoa a nordeste
    const LX = 35, LY = 12;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot((x - LX) / 1.25, y - LY) + r() * 0.5;
      if (d < 3.6) { tipo[y][x] = 'a'; bloq[y][x] = true; }
      else if (d < 5) tipo[y][x] = 's';
    }

    // Trilhas de terra cruzando o centro
    for (let x = 2; x < N - 2; x++) {
      const wy = C + Math.round(Math.sin(x * 0.33) * 1.3);
      for (const yy of [wy, wy + 1]) if (tipo[yy][x] === 'g') tipo[yy][x] = 'd';
    }
    for (let y = 2; y < N - 2; y++) {
      const wx = C + Math.round(Math.sin(y * 0.29 + 1) * 1.3);
      for (const xx of [wx, wx + 1]) if (tipo[y][xx] === 'g') tipo[y][xx] = 'd';
    }

    const por = (x, y, t, esc) => {
      objs.push({ x, y, tipo: t, esc: esc || 1, dx: (r() - 0.5) * 6 });
      bloq[y][x] = true;
    };

    // Borda de floresta
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) {
        por(x, y, r() < 0.35 ? 'pinheiro' : 'arvore', 0.9 + r() * 0.25);
      }
    }

    const livreParaObjeto = (x, y) =>
      x > 2 && y > 2 && x < N - 3 && y < N - 3 && !bloq[y][x] &&
      tipo[y][x] === 'g' && Math.hypot(x - C, y - C) > 5;

    // Bosques espalhados
    for (let i = 0; i < 55; i++) {
      const x = 3 + Math.floor(r() * (N - 6)), y = 3 + Math.floor(r() * (N - 6));
      if (!livreParaObjeto(x, y)) continue;
      por(x, y, r() < 0.3 ? 'pinheiro' : 'arvore', 0.85 + r() * 0.3);
      const vizinhos = Math.floor(r() * 3);
      for (let k = 0; k < vizinhos; k++) {
        const nx = x + Math.round(r() * 2 - 1), ny = y + Math.round(r() * 2 - 1);
        if (livreParaObjeto(nx, ny)) por(nx, ny, r() < 0.3 ? 'pinheiro' : 'arvore', 0.8 + r() * 0.3);
      }
    }
    // Pedras
    for (let i = 0; i < 30; i++) {
      const x = 3 + Math.floor(r() * (N - 6)), y = 3 + Math.floor(r() * (N - 6));
      if (livreParaObjeto(x, y)) por(x, y, 'pedra', 0.8 + r() * 0.5);
    }

    objs.sort((a, b) => a.x + a.y - (b.x + b.y));
    return { tipo, bloq, vari, objs };
  }

  G.mapa = gerarMapa(7);

  const livre = (G.livre = (x, y) =>
    x >= 0 && y >= 0 && x < N && y < N && !G.mapa.bloq[y][x]);

  G.zonaDe = function (x, y) {
    const d = Math.hypot(x - C, y - C);
    if (d < 10) return 'centro';
    if (d < 16) return 'meio';
    return 'borda';
  };

  // Casa livre aleatória em uma zona, longe de "evitar" (entidade com gx, gy).
  G.pontoNaZona = function (zona, evitar, distMin) {
    distMin = distMin || 6;
    for (let i = 0; i < 400; i++) {
      const x = 3 + Math.floor(Math.random() * (N - 6));
      const y = 3 + Math.floor(Math.random() * (N - 6));
      if (!livre(x, y) || G.zonaDe(x, y) !== zona) continue;
      if (Math.hypot(x - C, y - C) < 5) continue;
      if (evitar && Math.hypot(x - evitar.gx, y - evitar.gy) < distMin) continue;
      return { x, y };
    }
    return { x: C + 6, y: C + 6 };
  };

  function maisProximoLivre(tx, ty, sx, sy) {
    let melhor = null, md = Infinity;
    for (let raio = 1; raio <= 3 && !melhor; raio++) {
      for (let y = ty - raio; y <= ty + raio; y++) for (let x = tx - raio; x <= tx + raio; x++) {
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== raio || !livre(x, y)) continue;
        const d = Math.hypot(x - sx, y - sy);
        if (d < md) { md = d; melhor = [x, y]; }
      }
    }
    return melhor;
  }

  const S2 = Math.SQRT2;
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]];

  // A* em 8 direções sem cortar quinas. Devolve [[x, y], ...] sem a casa inicial.
  // Se o destino for inalcançável, devolve o caminho até a casa mais próxima dele.
  G.caminho = function (sx, sy, tx, ty, limite) {
    limite = limite || 5000;
    sx = Math.round(sx); sy = Math.round(sy);
    tx = G.clamp(Math.round(tx), 0, N - 1); ty = G.clamp(Math.round(ty), 0, N - 1);
    if (!livre(tx, ty)) {
      const alt = maisProximoLivre(tx, ty, sx, sy);
      if (!alt) return [];
      tx = alt[0]; ty = alt[1];
    }
    if (sx === tx && sy === ty) return [];

    const S = sy * N + sx, T = ty * N + tx;
    const g = new Float32Array(N * N).fill(1e9);
    const de = new Int32Array(N * N).fill(-1);
    const fechado = new Uint8Array(N * N);
    const heap = [];
    const troca = (a, b) => { const t = heap[a]; heap[a] = heap[b]; heap[b] = t; };
    const push = (f, i) => {
      heap.push([f, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        troca(p, k); k = p;
      }
    };
    const pop = () => {
      const topo = heap[0], ultimo = heap.pop();
      if (heap.length) {
        heap[0] = ultimo;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, rr = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr;
          if (m === k) break;
          troca(m, k); k = m;
        }
      }
      return topo;
    };
    const h = (x, y) => {
      const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
      return Math.max(dx, dy) + (S2 - 1) * Math.min(dx, dy);
    };

    g[S] = 0;
    push(h(sx, sy), S);
    let melhor = S, melhorH = h(sx, sy), n = 0;
    while (heap.length && n++ < limite) {
      const i = pop()[1];
      if (fechado[i]) continue;
      fechado[i] = 1;
      if (i === T) { melhor = T; break; }
      const x = i % N, y = (i / N) | 0;
      const hh = h(x, y);
      if (hh < melhorH) { melhorH = hh; melhor = i; }
      for (const [dx, dy, custo] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!livre(nx, ny)) continue;
        if (dx && dy && (!livre(x + dx, y) || !livre(x, y + dy))) continue;
        const j = ny * N + nx;
        if (fechado[j]) continue;
        const ng = g[i] + custo;
        if (ng < g[j]) { g[j] = ng; de[j] = i; push(ng + h(nx, ny), j); }
      }
    }

    const res = [];
    for (let k = melhor; k !== S && k !== -1; k = de[k]) res.push([k % N, (k / N) | 0]);
    return res.reverse();
  };
})();
