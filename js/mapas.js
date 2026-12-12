// Os mapas da v0.2: Valdora (cidade) e três campos de 200×200 casas.
// Cada campo é gerado por código a partir de uma semente fixa, então é sempre igual.
(function () {
  'use strict';
  const G = window.G;
  const F = G.gerador;

  // Árvores espalhadas onde o ruído passa de um limite.
  function bosques(m, r, rn, escala, limite, forca, chancePinheiro, tipoChao) {
    const tc = tipoChao == null ? -1 : G.T[tipoChao];
    for (let y = 2; y < m.H - 2; y++) for (let x = 2; x < m.W - 2; x++) {
      const i = y * m.W + x;
      if (m.prot[i] || m.bloq[i] || (tc >= 0 && m.tipo[i] !== tc)) continue;
      const n = rn(x / escala, y / escala);
      if (n > limite && r() < (n - limite) * forca) {
        F.por(m, x, y, r() < chancePinheiro ? 'pinheiro' : 'arvore', { esc: 0.82 + r() * 0.32, dx: (r() - 0.5) * 8 });
      }
    }
  }

  function espalhar(m, r, chance, tipo, escMin, escVar, tipoChao) {
    const tc = tipoChao == null ? -1 : G.T[tipoChao];
    for (let y = 3; y < m.H - 3; y++) for (let x = 3; x < m.W - 3; x++) {
      const i = y * m.W + x;
      if (m.prot[i] || m.bloq[i] || (tc >= 0 && m.tipo[i] !== tc) || r() >= chance) continue;
      F.por(m, x, y, tipo, { esc: escMin + r() * escVar, dx: (r() - 0.5) * 6 });
    }
  }

  // Manchas de flores: aumenta a variante 3 (com flores) onde o ruído é alto.
  function flores(m, r, rn, tipoChao) {
    const tc = G.T[tipoChao];
    for (let i = 0; i < m.tipo.length; i++) {
      const x = i % m.W, y = (i / m.W) | 0;
      if (m.tipo[i] === tc && rn(x / 9 + 50, y / 9 + 50) > 0.66 && r() < 0.55) m.vari[i] = 3;
    }
  }

  // Caverna: tudo é rocha; cavamos salas (discos com borda irregular) e túneis entre elas.
  // A rocha que encosta no chão vira parede; o resto fica escuro.
  function caverna(m, seed, salas, tuneis) {
    const r = G.rng(seed), rn = G.ruido(seed);
    for (let i = 0; i < m.tipo.length; i++) { m.tipo[i] = G.T.x; m.bloq[i] = 1; m.vari[i] = Math.floor(r() * 4); }
    const cavar = (x, y) => {
      if (x < 2 || y < 2 || x >= m.W - 2 || y >= m.H - 2) return;
      const i = y * m.W + x; m.tipo[i] = G.T.k; m.bloq[i] = 0;
    };
    for (const [cx, cy, raio] of salas) {
      for (let y = Math.floor(cy - raio - 2); y <= cy + raio + 2; y++) for (let x = Math.floor(cx - raio - 2); x <= cx + raio + 2; x++) {
        const d = Math.hypot(x - cx, y - cy) / raio + (rn(x / 4, y / 4, 2) - 0.5) * 0.45;
        if (d < 1) cavar(x, y);
      }
    }
    for (const [a, b] of tuneis) {
      const [x0, y0] = salas[a], [x1, y1] = salas[b];
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(len * 2);
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      for (let k = 0; k <= n; k++) {
        const t = k / n, desvio = (rn(t * 4 + a * 7, b * 3) - 0.5) * 8 * Math.sin(t * Math.PI);
        const cx = x0 + (x1 - x0) * t + nx * desvio, cy = y0 + (y1 - y0) * t + ny * desvio;
        const lr = 1.3 + rn(t * 6, a + b) * 0.9;
        for (let y = Math.floor(cy - lr); y <= Math.ceil(cy + lr); y++) for (let x = Math.floor(cx - lr); x <= Math.ceil(cx + lr); x++) {
          if (Math.hypot(x - cx, y - cy) <= lr) cavar(x, y);
        }
      }
    }
    // paredes: rocha com chão encostado (8 vizinhos)
    for (let y = 1; y < m.H - 1; y++) for (let x = 1; x < m.W - 1; x++) {
      const i = y * m.W + x;
      if (m.tipo[i] !== G.T.x) continue;
      let enc = false;
      for (let dy = -1; dy <= 1 && !enc; dy++) for (let dx = -1; dx <= 1; dx++) if (m.tipo[i + dy * m.W + dx] === G.T.k) { enc = true; break; }
      if (!enc) continue;
      m.obj[i] = 1;
      m.objs.push({ x, y, tipo: 'paredeCaverna', w: 1, h: 1, esc: 0.85 + r() * 0.3, dx: (r() - 0.5) * 6 });
    }
    return { r, rn };
  }

  function portal(m, x0, y0, x1, y1, para, chegada, rotulo, nivel) {
    m.portais.push({ x0, y0, x1, y1, para, chegada, rotulo, nivel: nivel || 0 });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.prot[y * m.W + x] = 1;
  }

  G.MAPAS = {
    // ------------------------------------------------------------------ cidade
    valdora: {
      id: 'valdora', nome: 'Valdora', W: 140, H: 140, seguro: true,
      spawn: [74, 71], monstros: [],
      regiao: () => 0,
      gerar(m) {
        const r = G.rng(404), rn = G.ruido(404);
        F.preencher(m, 'g', r, 0.04);
        const C = 70;

        // Portais nas bordas, alinhados com os portões
        portal(m, 138, 68, 139, 71, 'campina', [5, 100], 'Campina de Valdora');
        portal(m, 68, 0, 71, 1, 'bosque', [100, 194], 'Bosque Sussurrante');
        portal(m, 0, 68, 1, 71, 'colinas', [194, 100], 'Colinas de Âmbar');
        portal(m, 68, 138, 71, 139, 'ruinas', [80, 152], 'Ruínas Celestes', 45); // v0.17: estrada do sul

        // Ruas principais (calçamento) e praça
        F.estrada(m, [[0, 69.5], [139, 69.5]], 4, 'p');
        F.estrada(m, [[69.5, 0], [69.5, 139]], 4, 'p');
        F.disco(m, C, C, 11, 'p', true);
        // Rua em anel
        for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
          const d = Math.max(Math.abs(x - C), Math.abs(y - C));
          if (d === 33 || d === 34) { const i = y * m.W + x; m.tipo[i] = G.T.p; m.prot[i] = 1; }
        }

        // Lugares reservados para NPCs (ninguém constrói em cima)
        for (const n of NPCS_VALDORA) F.disco(m, n.x, n.y, 1.5, null, true);

        // Campo de treino (terra batida, ao sul da praça)
        F.disco(m, 63, 88, 3.6, 'd', true);

        // Templo (noroeste da praça) com pátio na frente
        F.disco(m, 56, 57, 3, 'p', true);
        F.por(m, 48, 46, 'templo', { w: 7, h: 6, forcar: true });

        // Fonte no centro
        F.por(m, 69, 69, 'fonte', { w: 3, h: 3, forcar: true });

        // Muralha
        const MU = 62;
        for (let y = C - MU; y <= C + MU; y++) for (let x = C - MU; x <= C + MU; x++) {
          const d = Math.max(Math.abs(x - C), Math.abs(y - C));
          if (d !== MU) continue;
          const portao = (x >= 68 && x <= 71) || (y >= 68 && y <= 71);
          if (portao) continue;
          const flanco = x === 67 || x === 72 || y === 67 || y === 72;
          const canto = Math.abs(x - C) === MU && Math.abs(y - C) === MU;
          if (flanco || canto) F.por(m, x, y, 'torre', { forcar: true });
          else F.por(m, x, y, 'muro', { forcar: true, arte: Math.abs(y - C) === MU ? 'muroX' : 'muroY' }); // norte e sul correm em x
        }

        // Casas nos quarteirões
        const tiposCasa = [['casaVermelha', 4, 3], ['casaAzul', 3, 4], ['casaVerde', 5, 4], ['casaVermelha', 3, 3], ['casaAzul', 4, 4]];
        for (let ly = 12; ly < 128; ly += 6) {
          for (let lx = 12; lx < 128; lx += 6) {
            if (r() < 0.22) continue;
            const [tipo, w, h] = tiposCasa[Math.floor(r() * tiposCasa.length)];
            const x = lx + Math.floor(r() * 2), y = ly + Math.floor(r() * 2);
            if (Math.max(Math.abs(x - C), Math.abs(y - C), Math.abs(x + w - 1 - C), Math.abs(y + h - 1 - C)) > MU - 3) continue;
            if (Math.hypot(x + w / 2 - C, y + h / 2 - C) < 15) continue;
            // precisa de uma casa livre em volta
            let ok = true;
            for (let yy = y - 1; yy <= y + h && ok; yy++) for (let xx = x - 1; xx <= x + w && ok; xx++) {
              const i = yy * m.W + xx;
              if (m.bloq[i] || m.prot[i]) ok = false;
            }
            if (ok) F.por(m, x, y, tipo, { w, h });
          }
        }

        // Decoração: lanternas ao longo das ruas, canteiros, árvores
        for (let k = 6; k < 134; k += 7) {
          for (const [x, y] of [[k, 66], [k, 73], [66, k], [73, k]]) {
            const i = y * m.W + x;
            if (!m.bloq[i] && !m.prot[i] && Math.max(Math.abs(x - C), Math.abs(y - C)) < MU) F.por(m, x, y, 'lanterna');
          }
        }
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2 + Math.PI / 8;
          F.por(m, Math.round(C + Math.cos(ang) * 12.5), Math.round(C + Math.sin(ang) * 12.5), 'canteiro', { forcar: true });
        }
        for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
          const i = y * m.W + x;
          if (m.bloq[i] || m.prot[i]) continue;
          const d = Math.max(Math.abs(x - C), Math.abs(y - C));
          if (d < MU && r() < 0.018) F.por(m, x, y, r() < 0.5 ? 'arvore' : 'canteiro', { esc: 0.8 + r() * 0.2 });
          else if (d > MU && d < 68 && r() < 0.07) F.por(m, x, y, r() < 0.3 ? 'pinheiro' : 'arvore', { esc: 0.85 + r() * 0.3, dx: (r() - 0.5) * 6 });
        }
        F.borda(m, 3, r, 0.35);
        for (const n of NPCS_VALDORA) m.npcs.push(n);
        flores(m, r, rn, 'g');
      },
    },

    // ------------------------------------------------------------------ campina
    campina: {
      id: 'campina', nome: 'Campina de Valdora', W: 200, H: 200,
      spawn: [5, 100],
      chefe: { id: 'reiGosma', x: 183, y: 44 },
      regiao: (x, y) => G.clamp(Math.hypot(x, (y - 100) * 0.9) / 190, 0, 1),
      monstros: [
        { id: 'gosminha', qtd: 40, faixa: [0.04, 0.45] },
        { id: 'lebrinha', qtd: 30, faixa: [0.06, 0.5] },
        { id: 'cogumelo', qtd: 30, faixa: [0.22, 0.72] },
        { id: 'besouro', qtd: 24, faixa: [0.42, 0.92] },
        { id: 'lobo', qtd: 22, faixa: [0.6, 1], grupo: 2 },
      ],
      gerar(m) {
        const r = G.rng(101), rn = G.ruido(101);
        F.preencher(m, 'g', r, 0.03);
        portal(m, 0, 98, 1, 102, 'valdora', [133, 70], 'Valdora');
        F.disco(m, 6, 100, 5, null, true);
        F.disco(m, 183, 44, 7, 'g', true); // covil do Rei Gosma
        F.estrada(m, [[0, 100], [35, 96], [70, 106], [100, 100], [135, 78], [170, 55], [190, 40]], 3, 'd', rn, 4);
        F.estrada(m, [[100, 100], [125, 132], [160, 158], [185, 182]], 3, 'd', rn, 4);
        F.estrada(m, [[70, 106], [55, 140], [40, 175]], 2, 'd', rn, 3);
        F.lago(m, 62, 158, 10, 7, rn);
        F.lago(m, 150, 112, 13, 8, rn);
        F.lago(m, 118, 42, 8, 6, rn);
        F.lago(m, 176, 172, 9, 6, rn);
        F.lago(m, 30, 40, 7, 9, rn);
        bosques(m, r, rn, 16, 0.63, 2.2, 0.25);
        espalhar(m, r, 0.006, 'arvore', 0.8, 0.3);
        espalhar(m, r, 0.005, 'pedra', 0.7, 0.6);
        espalhar(m, r, 0.004, 'arbusto', 0.8, 0.4);
        flores(m, r, rn, 'g');
        F.borda(m, 3, r, 0.3);
      },
    },

    // ------------------------------------------------------------------ bosque
    bosque: {
      id: 'bosque', nome: 'Bosque Sussurrante', W: 200, H: 200,
      spawn: [100, 194],
      chefe: { id: 'rainhaVespa', x: 90, y: 18 },
      regiao: (x, y) => G.clamp(Math.hypot((x - 100) * 0.8, 199 - y) / 190, 0, 1),
      monstros: [
        { id: 'vespinha', qtd: 36, faixa: [0.04, 0.5] },
        { id: 'toquinho', qtd: 30, faixa: [0.1, 0.62] },
        { id: 'fada', qtd: 28, faixa: [0.3, 0.82] },
        { id: 'aranha', qtd: 26, faixa: [0.5, 1] },
        { id: 'cervo', qtd: 20, faixa: [0.58, 1] },
      ],
      gerar(m) {
        const r = G.rng(202), rn = G.ruido(202), rn2 = G.ruido(2020);
        F.preencher(m, 'f', r, 0.02);
        portal(m, 98, 198, 102, 199, 'valdora', [69, 6], 'Valdora');
        F.disco(m, 100, 193, 5, null, true);
        F.estrada(m, [[100, 199], [100, 172], [86, 142], [100, 110], [122, 80], [106, 50], [90, 18]], 3, 'd', rn, 4);
        F.estrada(m, [[100, 110], [62, 100], [30, 70]], 2, 'd', rn, 3);
        F.estrada(m, [[122, 80], [160, 90], [180, 130]], 2, 'd', rn, 3);
        F.estrada(m, [[86, 142], [50, 160], [25, 175]], 2, 'd', rn, 3);
        for (const [x, y, raio] of [[86, 142, 8], [62, 100, 9], [30, 70, 10], [160, 90, 9], [180, 130, 8], [106, 50, 10], [90, 18, 8], [25, 175, 7], [150, 30, 9], [40, 30, 8]]) {
          F.disco(m, x, y, raio, 'g', true);
        }
        // Riacho atravessando o bosque (as estradas viram vau)
        for (let y = 0; y < m.H; y++) {
          const cx = 142 + Math.sin(y / 16) * 13 + (rn2(y / 30, 3) - 0.5) * 10;
          for (let x = Math.floor(cx - 1); x <= Math.ceil(cx + 1); x++) {
            if (!F.dentro(m, x, y)) continue;
            const i = y * m.W + x;
            if (m.prot[i]) continue;
            m.tipo[i] = G.T.a; m.bloq[i] = 1;
          }
        }
        bosques(m, r, rn, 13, 0.38, 2.6, 0.45, 'f');
        espalhar(m, r, 0.004, 'pedra', 0.7, 0.5);
        espalhar(m, r, 0.01, 'arbusto', 0.8, 0.4, 'f');
        F.borda(m, 3, r, 0.5);
      },
    },

    // ------------------------------------------------------------------ colinas
    colinas: {
      id: 'colinas', nome: 'Colinas de Âmbar', W: 200, H: 200,
      spawn: [194, 100],
      chefe: { id: 'colosso', x: 63, y: 178 },
      regiao: (x, y) => G.clamp(Math.hypot(199 - x, (y - 100) * 0.9) / 190, 0, 1),
      monstros: [
        { id: 'tatu', qtd: 36, faixa: [0.04, 0.5] },
        { id: 'gosmaAmbar', qtd: 30, faixa: [0.15, 0.62] },
        { id: 'corvo', qtd: 28, faixa: [0.3, 0.86] },
        { id: 'golem', qtd: 24, faixa: [0.45, 1] },
        { id: 'saqueador', qtd: 26, faixa: [0.6, 1] },
      ],
      gerar(m) {
        const r = G.rng(303), rn = G.ruido(303), crista = G.ruido(3030);
        F.preencher(m, 'c', r, 0.02);
        for (let i = 0; i < m.tipo.length; i++) {
          const x = i % m.W, y = (i / m.W) | 0;
          if (rn(x / 12 + 9, y / 12 + 9) > 0.6) m.tipo[i] = G.T.r;
        }
        portal(m, 198, 98, 199, 102, 'valdora', [6, 69], 'Valdora');
        F.disco(m, 193, 100, 5, null, true);
        F.estrada(m, [[199, 100], [160, 106], [122, 90], [90, 112], [50, 95], [15, 100]], 3, 'd', rn, 4);
        F.estrada(m, [[122, 90], [110, 50], [80, 18]], 2, 'd', rn, 3);
        F.estrada(m, [[90, 112], [100, 152], [62, 182]], 2, 'd', rn, 3);
        F.estrada(m, [[160, 106], [170, 160]], 2, 'd', rn, 3);
        F.lago(m, 140, 150, 7, 5, rn);
        F.disco(m, 63, 178, 7, 'd', true); // covil do Colosso
        // Entrada da Caverna de Âmbar, no fim da estrada do norte
        F.disco(m, 80, 15, 4, 'd', true);
        portal(m, 79, 10, 81, 11, 'caverna1', [60, 111], 'Caverna de Âmbar');
        for (const [x, y] of [[77, 9], [78, 9], [82, 9], [83, 9], [77, 11], [83, 11], [76, 13], [84, 13]]) F.por(m, x, y, 'rochedo', { forcar: true, esc: 1.05 });
        for (let x = 79; x <= 81; x++) F.por(m, x, 9, 'rochedo', { forcar: true, esc: 1.15 });
        // Cristas de pedra formando paredões, com passagens onde há estrada
        for (let y = 3; y < m.H - 3; y++) for (let x = 3; x < m.W - 3; x++) {
          const i = y * m.W + x;
          if (m.prot[i] || m.bloq[i]) continue;
          const v = 1 - Math.abs(2 * crista(x / 26, y / 26, 2) - 1);
          if (v > 0.956 && r() < 0.8) F.por(m, x, y, 'rochedo', { esc: 0.85 + r() * 0.4, dx: (r() - 0.5) * 6 });
        }
        espalhar(m, r, 0.012, 'pedra', 0.7, 0.7);
        espalhar(m, r, 0.006, 'pinheiro', 0.75, 0.3, 'c');
        espalhar(m, r, 0.006, 'arbustoSeco', 0.8, 0.4, 'c');
        flores(m, r, rn, 'c');
        F.borda(m, 3, r, 0.8);
      },
    },
  };

  // ------------------------------------------------------------------ caverna
  const distEntrada = (x, y) => G.clamp(Math.hypot(x - 60, y - 112) / 108, 0, 1);
  G.MAPAS.caverna1 = {
    id: 'caverna1', nome: 'Caverna de Âmbar — 1º andar', W: 120, H: 120, escuro: true,
    spawn: [60, 111], regiao: distEntrada,
    monstros: [
      { id: 'morcego', qtd: 30, faixa: [0.08, 1], grupo: 2 },
      { id: 'golem', qtd: 14, faixa: [0.2, 1] },
      { id: 'mineiro', qtd: 22, faixa: [0.3, 1] },
    ],
    gerar(m) {
      const salas = [[60, 110, 7], [45, 92, 9], [75, 78, 10], [40, 62, 11], [80, 50, 9], [55, 35, 10], [84, 22, 8], [60, 9, 6],
        [18, 86, 8], [102, 94, 8], [102, 40, 9], [20, 30, 9], [60, 115, 3], [60, 5, 3]];
      const tuneis = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [1, 8], [2, 9], [4, 10], [5, 11], [3, 11]];
      const { r } = caverna(m, 505, salas, tuneis);
      portal(m, 59, 115, 61, 116, 'colinas', [80, 14], 'Colinas de Âmbar');
      portal(m, 59, 5, 61, 6, 'caverna2', [60, 111], 'Descer: 2º andar');
      F.disco(m, 60, 111, 3, null, true); F.disco(m, 60, 8, 2, null, true);
      espalhar(m, r, 0.012, 'estalagmite', 0.7, 0.5, 'k');
      espalhar(m, r, 0.006, 'cristal', 0.7, 0.5, 'k');
    },
  };
  G.MAPAS.caverna2 = {
    id: 'caverna2', nome: 'Caverna de Âmbar — 2º andar', W: 120, H: 120, escuro: true,
    spawn: [60, 111], regiao: distEntrada,
    chefe: { id: 'serpe', x: 60, y: 16 },
    monstros: [
      { id: 'morcego', qtd: 20, faixa: [0.05, 1], grupo: 2 },
      { id: 'mineiro', qtd: 22, faixa: [0.1, 0.8] },
      { id: 'cristalino', qtd: 22, faixa: [0.2, 0.78] },
    ],
    gerar(m) {
      const salas = [[60, 110, 7], [80, 93, 9], [50, 78, 10], [86, 62, 10], [40, 50, 10], [74, 38, 9], [60, 16, 13],
        [20, 100, 8], [104, 80, 8], [16, 62, 9], [100, 30, 8], [60, 115, 3]];
      const tuneis = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 7], [7, 2], [1, 8], [8, 3], [4, 9], [5, 10]];
      const { r } = caverna(m, 606, salas, tuneis);
      F.disco(m, 60, 16, 9, null, true); // arena da Serpe sem pedras no meio
      portal(m, 59, 115, 61, 116, 'caverna1', [60, 8], 'Subir: 1º andar');
      F.disco(m, 60, 111, 3, null, true);
      espalhar(m, r, 0.01, 'estalagmite', 0.7, 0.5, 'k');
      espalhar(m, r, 0.012, 'cristal', 0.7, 0.6, 'k');
    },
  };


  // ------------------------------------------------------------------ v0.17: Ruínas Celestes
  // Ao sul de Valdora. Quanto mais ao norte, mais fortes os monstros; o Titã da Fonte fica no fundo.
  G.MAPAS.ruinas = {
    id: 'ruinas', nome: 'Ruínas Celestes', W: 160, H: 160,
    spawn: [80, 152],
    chefe: { id: 'tita', x: 80, y: 20 },
    regiao: (x, y) => G.clamp(Math.hypot((x - 80) * 0.9, 158 - y) / 140, 0, 1),
    monstros: [
      { id: 'sentinela', qtd: 30, faixa: [0.05, 0.5] },
      { id: 'harpia', qtd: 26, faixa: [0.15, 0.6] },
      { id: 'golemRunico', qtd: 22, faixa: [0.3, 0.75] },
      { id: 'espectro', qtd: 22, faixa: [0.45, 0.92] },
      { id: 'quimera', qtd: 20, faixa: [0.55, 1] },
      { id: 'cavaleiroCaido', qtd: 18, faixa: [0.65, 1] },
    ],
    gerar(m) {
      const r = G.rng(707), rn = G.ruido(707);
      F.preencher(m, 'g', r, 0.05);
      for (let i = 0; i < m.tipo.length; i++) {
        const x = i % m.W, y = (i / m.W) | 0;
        if (rn(x / 9 + 3, y / 9 + 3) > 0.64) m.tipo[i] = G.T.r;
      }
      portal(m, 78, 158, 82, 159, 'valdora', [70, 133], 'Valdora');
      F.disco(m, 80, 153, 5, null, true);
      F.estrada(m, [[80, 159], [80, 130], [60, 104], [92, 72], [80, 44], [80, 26]], 3, 'p', rn, 4);
      F.estrada(m, [[60, 104], [28, 86], [30, 44]], 2, 'p', rn, 3);
      F.estrada(m, [[92, 72], [130, 92], [134, 130]], 2, 'p', rn, 3);
      // Praças antigas com colunas em volta
      const pracas = [[80, 130, 5], [60, 104, 6], [92, 72, 6], [30, 44, 6], [134, 130, 5], [28, 86, 5]];
      for (const [cx, cy, raio] of pracas) {
        F.disco(m, cx, cy, raio, 'p', false);
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          F.por(m, Math.round(cx + Math.cos(ang) * (raio + 1)), Math.round(cy + Math.sin(ang) * (raio + 1)), r() < 0.55 ? 'coluna' : 'colunaQuebrada', { esc: 0.9 + r() * 0.2 });
        }
      }
      // Arena do Titã: um círculo de colunas, aberto para o sul
      F.disco(m, 80, 20, 9, 'p', true);
      for (let a = 0; a < 20; a++) {
        const ang = (a / 20) * Math.PI * 2;
        if (Math.abs(ang - Math.PI / 2) < 0.45) continue; // entrada
        F.por(m, Math.round(80 + Math.cos(ang) * 11), Math.round(20 + Math.sin(ang) * 11), a % 3 ? 'coluna' : 'colunaQuebrada', { forcar: true, esc: 1.1 });
      }
      // Pedaços de muralha caída
      for (let k = 0; k < 40; k++) {
        const x = 8 + Math.floor(r() * 144), y = 8 + Math.floor(r() * 130), horiz = r() < 0.5, n = 2 + Math.floor(r() * 4);
        for (let j = 0; j < n; j++) if (r() < 0.8) F.por(m, horiz ? x + j : x, horiz ? y : y + j, 'muro');
      }
      espalhar(m, r, 0.006, 'colunaQuebrada', 0.8, 0.4);
      espalhar(m, r, 0.008, 'pedra', 0.7, 0.6);
      espalhar(m, r, 0.008, 'arvore', 0.8, 0.3, 'g');
      espalhar(m, r, 0.004, 'arbusto', 0.8, 0.4, 'g');
      flores(m, r, rn, 'g');
      F.borda(m, 3, r, 0.6);
    },
  };

  // NPCs de Valdora (posições reservadas no gerador)
  const NPCS_VALDORA = [
    { id: 'lia', x: 77, y: 73 },
    { id: 'curandeira', x: 58, y: 55 },
    { id: 'guardaLeste', x: 128, y: 66 },
    { id: 'duarte', x: 124, y: 74 },
    { id: 'guardaNorte', x: 66, y: 12 },
    { id: 'guardaOeste', x: 12, y: 73 },
    { id: 'guardaSul', x: 73, y: 128 },
    { id: 'mEspadachim', x: 61, y: 67 },
    { id: 'mMago', x: 61, y: 74 },
    { id: 'mPatrulheiro', x: 66, y: 80 },
    { id: 'mVidente', x: 74, y: 80 },
    { id: 'mSombra', x: 79, y: 66 },
    { id: 'mFeirante', x: 74, y: 60 },
    { id: 'vendedor', x: 64, y: 60 },
    { id: 'ferreira', x: 67, y: 57 },
    { id: 'mCavaleiro', x: 84, y: 66 },
    { id: 'mGuardiao', x: 84, y: 74 },
    { id: 'mArcanjo', x: 55, y: 66 },
    { id: 'mSabio', x: 55, y: 75 },
    { id: 'mCacador', x: 70, y: 86 },
    { id: 'mBardo', x: 76, y: 86 },
    { id: 'estabulo', x: 81, y: 57 },
    { id: 'mSacerdote', x: 82, y: 80 },
    { id: 'mMonge', x: 88, y: 80 },
    { id: 'mLamina', x: 90, y: 66 },
    { id: 'mTrapaceiro', x: 90, y: 72 },
    { id: 'mForjador', x: 70, y: 54 },
    { id: 'mAlquimista', x: 59, y: 61 },
    { id: 'mural', x: 66, y: 73 },
    { id: 'nina', x: 65, y: 64 },
    { id: 'florinda', x: 76, y: 64 },
    { id: 'abilio', x: 70, y: 64 },
    { id: 'mercador', x: 72, y: 69 }, // só aparece no evento
    { id: 'selene', x: 70, y: 74 }, // v0.17: Fonte do Renascimento
    { id: 'viajante1', x: 98, y: 42 },
    { id: 'viajante2', x: 42, y: 98 },
    { id: 'viajante3', x: 101, y: 99 },
  ];
  // Campo de treino do Patrulheiro: onde os alvos aparecem
  G.ALVOS_TREINO = [[61, 86], [65, 86], [63, 88], [61, 90], [65, 90]];
})();
