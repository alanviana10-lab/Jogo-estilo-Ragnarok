// Motor de mapas: coordenadas isométricas, ruído, ferramentas de geração e caminhos (A*).
(function () {
  'use strict';
  const G = window.G;

  const TW = 64, TH = 32;
  G.TW = TW; G.TH = TH;
  G.PEDACO = 12; // casas por lado de cada pedaço desenhado

  // Tipos de chão: g grama · f grama de bosque · c capim seco · d terra · s areia · a água · p calçamento · r chão de pedra
  // k chão de caverna · x rocha maciça (o escuro em volta da caverna)
  const TIPOS = 'gfcdsaprkx';
  G.TIPOS = TIPOS;
  G.T = {};
  for (let i = 0; i < TIPOS.length; i++) G.T[TIPOS[i]] = i;

  let atual = null, W = 1, H = 1, OX = 0;
  const OY = TH;

  G.iso = (gx, gy) => ({ x: ((gx - gy) * TW) / 2 + OX, y: ((gx + gy) * TH) / 2 + OY });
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

  // Ruído de valor suavizado com oitavas (0..1)
  G.ruido = function (seed) {
    function hash(x, y) {
      let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    }
    const suave = (t) => t * t * (3 - 2 * t);
    function valor(x, y) {
      const x0 = Math.floor(x), y0 = Math.floor(y);
      const fx = suave(x - x0), fy = suave(y - y0);
      const a = hash(x0, y0), b = hash(x0 + 1, y0), c = hash(x0, y0 + 1), d = hash(x0 + 1, y0 + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    return function (x, y, oitavas) {
      let s = 0, amp = 1, f = 1, tot = 0;
      for (let i = 0; i < (oitavas || 3); i++) { s += valor(x * f, y * f) * amp; tot += amp; amp *= 0.5; f *= 2; }
      return s / tot;
    };
  };

  // ---------- estrutura de um mapa ----------
  G.novoMapa = function (def) {
    const n = def.W * def.H;
    return {
      def, id: def.id, nome: def.nome, W: def.W, H: def.H,
      tipo: new Uint8Array(n), vari: new Uint8Array(n), bloq: new Uint8Array(n),
      prot: new Uint8Array(n), alc: new Uint8Array(n), obj: new Uint8Array(n),
      objs: [], porPedaco: new Map(), npcs: [], portais: [],
    };
  };

  // Ferramentas de geração; "m" é o mapa sendo gerado.
  const F = (G.gerador = {
    i: (m, x, y) => y * m.W + x,
    dentro: (m, x, y) => x >= 0 && y >= 0 && x < m.W && y < m.H,
    livre: (m, x, y) => F.dentro(m, x, y) && !m.bloq[y * m.W + x],

    preencher(m, tipo, r, florChance) {
      const t = G.T[tipo];
      for (let i = 0; i < m.tipo.length; i++) {
        m.tipo[i] = t;
        m.vari[i] = r() < (florChance || 0) ? 3 : Math.floor(r() * 3);
      }
    },

    // Coloca um objeto. Prédios ocupam w×h casas a partir de (x, y).
    por(m, x, y, tipo, opc) {
      opc = opc || {};
      const w = opc.w || 1, h = opc.h || 1;
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
        if (!F.dentro(m, xx, yy)) return false;
        const i = yy * m.W + xx;
        if (m.bloq[i] || (m.prot[i] && !opc.forcar)) return false;
      }
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
        const i = yy * m.W + xx;
        if (!opc.passavel) m.bloq[i] = 1;
        m.obj[i] = 1;
      }
      m.objs.push(Object.assign({ x, y, tipo, w, h, esc: 1, dx: 0 }, opc));
      return true;
    },

    // Pinta um disco de chão; prot=1 impede objetos ali depois.
    disco(m, cx, cy, raio, tipo, proteger) {
      const t = tipo == null ? -1 : G.T[tipo];
      for (let y = Math.floor(cy - raio); y <= Math.ceil(cy + raio); y++) {
        for (let x = Math.floor(cx - raio); x <= Math.ceil(cx + raio); x++) {
          if (!F.dentro(m, x, y) || Math.hypot(x - cx, y - cy) > raio) continue;
          const i = y * m.W + x;
          if (t >= 0) m.tipo[i] = t;
          if (proteger) m.prot[i] = 1;
        }
      }
    },

    // Estrada sinuosa ligando os pontos, com largura em casas.
    estrada(m, pontos, largura, tipo, ruido, amplitude) {
      amplitude = amplitude == null ? 2.5 : amplitude;
      for (let k = 0; k < pontos.length - 1; k++) {
        const [x0, y0] = pontos[k], [x1, y1] = pontos[k + 1];
        const len = Math.hypot(x1 - x0, y1 - y0);
        const nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
        const passos = Math.ceil(len * 2);
        for (let s = 0; s <= passos; s++) {
          const t = s / passos;
          const desvio = ruido ? (ruido(x0 + (x1 - x0) * t * 0.08, y0 + (y1 - y0) * t * 0.08, 2) - 0.5) * 2 * amplitude * Math.sin(Math.PI * t) : 0;
          const x = x0 + (x1 - x0) * t + nx * desvio, y = y0 + (y1 - y0) * t + ny * desvio;
          F.disco(m, x, y, largura / 2, tipo, true);
        }
      }
    },

    lago(m, cx, cy, rx, ry, ruido) {
      for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) {
        for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
          if (!F.dentro(m, x, y)) continue;
          const i = y * m.W + x;
          const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (ruido ? (ruido(x * 0.3, y * 0.3, 2) - 0.5) * 0.5 : 0);
          if (m.prot[i]) continue;
          if (d < 1) { m.tipo[i] = G.T.a; m.bloq[i] = 1; }
          else if (d < 1.35 && m.tipo[i] !== G.T.a) m.tipo[i] = G.T.s;
        }
      }
    },

    // Faixa de árvores na borda do mapa (as casas protegidas, como estradas e portais, ficam livres).
    borda(m, esp, r, chancePinheiro) {
      for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
        if (x >= esp && y >= esp && x < m.W - esp && y < m.H - esp) continue;
        F.por(m, x, y, r() < chancePinheiro ? 'pinheiro' : 'arvore', { esc: 0.9 + r() * 0.25, dx: (r() - 0.5) * 6 });
      }
    },

    // Marca as casas alcançáveis a partir de (sx, sy).
    alcance(m, sx, sy) {
      m.alc.fill(0);
      const fila = new Int32Array(m.W * m.H);
      let ini = 0, fim = 0;
      const s = sy * m.W + sx;
      if (m.bloq[s]) return;
      m.alc[s] = 1; fila[fim++] = s;
      while (ini < fim) {
        const i = fila[ini++], x = i % m.W, y = (i / m.W) | 0;
        for (const [dx, dy] of DIRS4) {
          const nx = x + dx, ny = y + dy;
          if (!F.dentro(m, nx, ny)) continue;
          const j = ny * m.W + nx;
          if (m.bloq[j] || m.alc[j]) continue;
          m.alc[j] = 1; fila[fim++] = j;
        }
      }
    },

    // Separa os objetos por pedaço (pela casa da frente, a que fica mais embaixo na tela).
    indexar(m) {
      const P = G.PEDACO;
      for (const o of m.objs) {
        const fx = o.x + o.w - 1, fy = o.y + o.h - 1;
        const k = Math.floor(fy / P) * 1000 + Math.floor(fx / P);
        if (!m.porPedaco.has(k)) m.porPedaco.set(k, []);
        m.porPedaco.get(k).push(o);
      }
      for (const lista of m.porPedaco.values()) lista.sort((a, b) => a.x + a.w + a.y + a.h - (b.x + b.w + b.y + b.h));
    },
  });

  const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // ---------- registro e mapa atual ----------
  const cache = {};
  G.obterMapa = function (id) {
    if (!cache[id]) {
      const def = G.MAPAS[id];
      const m = G.novoMapa(def);
      def.gerar(m);
      F.alcance(m, def.spawn[0], def.spawn[1]);
      F.indexar(m);
      cache[id] = m;
    }
    return cache[id];
  };

  G.definirMapa = function (m) {
    atual = m; W = m.W; H = m.H;
    OX = (H * TW) / 2 + TW;
    G.mapa = m;
    prepararCaminhos(W * H);
  };

  G.livre = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !atual.bloq[y * W + x];
  G.alcancavel = (x, y) => G.livre(x, y) && atual.alc[y * W + x] === 1;
  G.regiao = (x, y) => atual.def.regiao(x, y);
  G.larguraMundo = () => (W + H) * (TW / 2) + TW * 2;
  G.alturaMundo = () => (W + H) * (TH / 2) + TH * 2;

  // Casa livre e alcançável dentro de uma faixa de região, longe de "evitar".
  G.pontoNaFaixa = function (faixa, evitar, distMin) {
    distMin = distMin || 8;
    for (let k = 0; k < 500; k++) {
      const x = 2 + Math.floor(Math.random() * (W - 4)), y = 2 + Math.floor(Math.random() * (H - 4));
      if (!G.alcancavel(x, y)) continue;
      const r = G.regiao(x, y);
      if (r < faixa[0] || r > faixa[1]) continue;
      if (evitar && Math.hypot(x - evitar.gx, y - evitar.gy) < distMin) continue;
      return { x, y };
    }
    return null;
  };

  G.livreProximo = function (cx, cy, raioMax) {
    for (let raio = 0; raio <= (raioMax || 4); raio++) {
      for (let y = cy - raio; y <= cy + raio; y++) for (let x = cx - raio; x <= cx + raio; x++) {
        if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === raio && G.alcancavel(x, y)) return { x, y };
      }
    }
    return null;
  };

  // ---------- A* com memória reaproveitada ----------
  let gC, de, marca, fech, carimbo = 0, tamanho = 0;
  function prepararCaminhos(n) {
    if (n === tamanho) return;
    tamanho = n;
    gC = new Float32Array(n); de = new Int32Array(n);
    marca = new Uint32Array(n); fech = new Uint32Array(n);
    carimbo = 0;
  }

  function maisProximoLivre(tx, ty, sx, sy) {
    let melhor = null, md = Infinity;
    for (let raio = 1; raio <= 4 && !melhor; raio++) {
      for (let y = ty - raio; y <= ty + raio; y++) for (let x = tx - raio; x <= tx + raio; x++) {
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== raio || !G.livre(x, y)) continue;
        const d = Math.hypot(x - sx, y - sy);
        if (d < md) { md = d; melhor = [x, y]; }
      }
    }
    return melhor;
  }

  const S2 = Math.SQRT2;
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]];
  const heapF = [], heapI = [];

  // Devolve [[x, y], ...] sem a casa inicial. Se não alcançar o destino,
  // devolve o caminho até a casa mais próxima dele que encontrou.
  G.caminho = function (sx, sy, tx, ty, limite) {
    limite = limite || 6000;
    sx = G.clamp(Math.round(sx), 0, W - 1); sy = G.clamp(Math.round(sy), 0, H - 1);
    tx = G.clamp(Math.round(tx), 0, W - 1); ty = G.clamp(Math.round(ty), 0, H - 1);
    if (!G.livre(tx, ty)) {
      const alt = maisProximoLivre(tx, ty, sx, sy);
      if (!alt) return [];
      tx = alt[0]; ty = alt[1];
    }
    if (sx === tx && sy === ty) return [];
    carimbo++;
    if (carimbo > 4e9) { marca.fill(0); fech.fill(0); carimbo = 1; }
    const S = sy * W + sx, T = ty * W + tx;
    heapF.length = 0; heapI.length = 0;

    const push = (f, i) => {
      let k = heapF.length;
      heapF.push(f); heapI.push(i);
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heapF[p] <= f) break;
        heapF[k] = heapF[p]; heapI[k] = heapI[p]; k = p;
      }
      heapF[k] = f; heapI[k] = i;
    };
    const pop = () => {
      const topo = heapI[0];
      const f = heapF.pop(), i = heapI.pop();
      const n = heapF.length;
      if (n) {
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = -1;
          if (l < n) m = l;
          if (r < n && heapF[r] < heapF[l]) m = r;
          if (m < 0 || heapF[m] >= f) break;
          heapF[k] = heapF[m]; heapI[k] = heapI[m]; k = m;
        }
        heapF[k] = f; heapI[k] = i;
      }
      return topo;
    };
    const h = (x, y) => {
      const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
      return Math.max(dx, dy) + (S2 - 1) * Math.min(dx, dy);
    };

    marca[S] = carimbo; gC[S] = 0; de[S] = -1;
    push(h(sx, sy), S);
    let melhor = S, melhorH = h(sx, sy), n = 0;
    while (heapF.length && n++ < limite) {
      const i = pop();
      if (fech[i] === carimbo) continue;
      fech[i] = carimbo;
      if (i === T) { melhor = T; break; }
      const x = i % W, y = (i / W) | 0;
      const hh = h(x, y);
      if (hh < melhorH) { melhorH = hh; melhor = i; }
      for (let d = 0; d < 8; d++) {
        const dx = DIRS[d][0], dy = DIRS[d][1];
        const nx = x + dx, ny = y + dy;
        if (!G.livre(nx, ny)) continue;
        if (dx && dy && (!G.livre(x + dx, y) || !G.livre(x, y + dy))) continue;
        const j = ny * W + nx;
        if (fech[j] === carimbo) continue;
        const ng = gC[i] + DIRS[d][2];
        if (marca[j] !== carimbo || ng < gC[j]) {
          marca[j] = carimbo; gC[j] = ng; de[j] = i;
          push(ng + h(nx, ny), j);
        }
      }
    }
    const res = [];
    for (let k = melhor; k !== S && k !== -1; k = de[k]) res.push([k % W, (k / W) | 0]);
    return res.reverse();
  };
})();
