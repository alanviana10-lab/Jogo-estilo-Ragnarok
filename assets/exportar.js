// Reinos de Elúria · exporta todas as imagens do jogo para a pasta assets (v0.19.4)
//
// Uso, na pasta do jogo:   node assets/exportar.js
// Precisa do Node.js e do Playwright (npm install playwright && npx playwright install chromium).
//
// Gera de novo (apaga e recria): assets/jogo, assets/4x, assets/referencia, assets/catalogo e assets/LISTA.md.
// Não mexe em assets/novas, assets/trocas.js nem no LEIA-ME.
// As imagens saem sempre do desenho original do jogo, mesmo que haja trocas na lista.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const ASSETS = path.join(RAIZ, 'assets');
const ESCALA_JOGO = 2; // pixels por unidade, igual às texturas do jogo no celular (em tela grande o jogo usa 3)
const ESCALA_4X = 8; // 4 vezes maior

// O que tem em cada pasta (na ordem da LISTA.md)
const PASTAS = {
  monstros: 'Monstros. Os bichinhos de estimação usam o mesmo desenho do monstro.',
  chefes: 'Chefes.',
  npcs: 'Moradores, mestres de classe e guardas.',
  ajudantes: 'Ajudantes contratados com o Capitão Duarte.',
  companheiros: 'Aves do Patrulheiro, carrinho do Feirante e flor do Alquimista.',
  cenario: 'Árvores, pedras e outros objetos do mapa.',
  objetos: 'Objetos de missão e de história que o herói toca para ler.',
  predios: 'Casas, templo, trechos da muralha, muro em ruínas, torre e fonte. O jogo corta o prédio em tiras de 32 unidades para desenhar na frente ou atrás do herói.',
  chao: 'Ladrilhos do chão (losangos). O jogo recorta cada um no formato de losango.',
  efeitos: 'Efeitos de magia e de luta. Os brancos e cinzas são pintados de outras cores pelo jogo: deixe-os claros.',
  itens: 'Itens da mochila (também aparecem no chão quando caem).',
  cartas: 'Cartas de monstro.',
  equipamentos: 'Ícones de armas, armaduras, chapéus e acessórios (o desenho no corpo do herói está em referencia/).',
};
const REFERENCIA = {
  herois: 'Como o herói fica em cada classe.',
  chapeus: 'Cada chapéu na cabeça do herói.',
  rostos: 'Cada peça de rosto no herói.',
  armas: 'Cada arma na mão do herói, com a cor do item.',
  montarias: 'As montarias com o herói.',
};

const NOMES = {
  arvore: 'Árvore', pinheiro: 'Pinheiro', pedra: 'Pedra', rochedo: 'Rochedo', arbusto: 'Arbusto', arbustoSeco: 'Arbusto seco',
  canteiro: 'Canteiro de flores', lanterna: 'Lanterna (poste)', barricada: 'Barricada', paredeCaverna: 'Parede da caverna',
  estalagmite: 'Estalagmite', cristal: 'Cristal da caverna', barraca: 'Barraca', fogueira: 'Fogueira', caixote: 'Caixote',
  coluna: 'Coluna', colunaQuebrada: 'Coluna quebrada',
  altar: 'Altar (testes de classe)', diarioMineiro: 'Diário do Mineiro', coracaoEluria: 'Coração de Elúria', mural: 'Mural de Valdora',
  tabuaAntiga: 'Tábua Antiga', mirante: 'Mirante', altarQuebrado: 'Altar quebrado', estatuaSemRosto: 'Estátua sem rosto', muralPedra: 'Mural de pedra',
  aveFalcao: 'Falcão', aveCoruja: 'Coruja', aveCorvo: 'Corvo', carrinho: 'Carrinho do Feirante', florCarnivora: 'Flor Carnívora (Alquimista)',
  sombra: 'Sombra no chão', marca: 'Marca do toque no chão', anel: 'Anel do alvo', brilho: 'Brilho (o jogo pinta de outras cores)',
  brilhoQuente: 'Luz das lanternas', faisca: 'Faísca de golpe', portal: 'Portal', bolha: 'Bolha do portal', bola: 'Bola de magia',
  flecha: 'Flecha', feixe: 'Feixe de luz', area: 'Área de magia (o jogo pinta)', onda: 'Onda de choque (o jogo pinta)',
  armadilha: 'Armadilha', laco: 'Laço', nota: 'Nota musical (o jogo pinta)', toquinhoToco: 'Toquinho disfarçado de toco',
  casaVermelha: 'Casa de telhado vermelho', casaAzul: 'Casa de telhado azul', casaVerde: 'Casa de telhado verde', templo: 'Templo',
  muro: 'Muro em ruínas (pedaço solto)', muroX: 'Muralha (trecho leste-oeste)', muroY: 'Muralha (trecho norte-sul)',
  torre: 'Torre', fonte: 'Fonte da praça',
};
const PASTA_DE = {
  cenario: ['arvore', 'pinheiro', 'pedra', 'rochedo', 'arbusto', 'arbustoSeco', 'canteiro', 'lanterna', 'barricada', 'paredeCaverna', 'estalagmite', 'cristal', 'barraca', 'fogueira', 'caixote', 'coluna', 'colunaQuebrada'],
  objetos: ['altar', 'diarioMineiro', 'coracaoEluria', 'mural', 'tabuaAntiga', 'mirante', 'altarQuebrado', 'estatuaSemRosto', 'muralPedra'],
  companheiros: ['aveFalcao', 'aveCoruja', 'aveCorvo', 'carrinho', 'florCarnivora'],
  efeitos: ['sombra', 'marca', 'anel', 'brilho', 'brilhoQuente', 'faisca', 'portal', 'bolha', 'bola', 'flecha', 'feixe', 'area', 'onda', 'armadilha', 'laco', 'nota'],
  monstros: ['toquinhoToco'],
};
const ORIGEM_FIXA = { aveFalcao: 0.5, aveCoruja: 0.5, aveCorvo: 0.5, carrinho: 0.85, florCarnivora: 0.9 };
const CHAO = { g: 'Grama', f: 'Grama de bosque', c: 'Capim seco', d: 'Terra', s: 'Areia', a: 'Água', p: 'Calçamento', r: 'Chão de pedra', k: 'Chão de caverna', x: 'Rocha maciça (escuro da caverna)' };

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const erros = [];
  pg.on('pageerror', (e) => erros.push(e.message));
  await pg.goto('file://' + path.join(RAIZ, 'index.html'));
  await pg.waitForFunction(() => window.G && G.arte && G.EQUIPS && G.MONSTROS, null, { timeout: 30000 });

  // 1) catálogo: pasta, nome e onde ficam os pés de cada imagem
  const itens = await pg.evaluate(({ NOMES, PASTA_DE, ORIGEM_FIXA, CHAO }) => {
    const pastaManual = {};
    for (const p in PASTA_DE) for (const k of PASTA_DE[p]) pastaManual[k] = p;
    const npcs = {}; // sprite → nomes e origem
    for (const id in G.NPCS) { const n = G.NPCS[id]; if (!n.sprite) continue; const e = (npcs[n.sprite] = npcs[n.sprite] || { nomes: [], ori: n.origem }); if (!e.nomes.includes(n.nome)) e.nomes.push(n.nome); }
    const classes = {}; for (const id in G.CLASSES) classes[G.CLASSES[id].sprite] = G.CLASSES[id].nome;
    const ajud = {}; for (const id in G.AJUDANTES) ajud[G.AJUDANTES[id].sprite] = G.AJUDANTES[id].nome;
    const pct = (v) => `meio, ${Math.round(v * 100)}% da altura`;
    return G.arte.lista().map(({ chave, w, h, tipo }) => {
      let pasta, nome, pes, troca = true;
      if (tipo === 'chao') {
        const q = chave.slice(5), varias = G.arte.lista().filter((x) => x.chave.startsWith('chao_' + q[0])).length > 1;
        pasta = 'chao'; nome = CHAO[q[0]] + (varias ? ` · variação ${Number(q[1]) + 1}` : ''); pes = 'losango que encosta no meio de cada lado';
      }
      else if (tipo === 'predio') { pasta = 'predios'; nome = NOMES[chave] || chave; pes = 'a base do prédio fica no fundo da imagem'; }
      else if (G.EQUIPS[chave]) { pasta = 'equipamentos'; nome = G.EQUIPS[chave].nome; pes = 'ícone (no chão: meio, 90%)'; }
      else if (G.ITENS[chave] && G.ITENS[chave].carta) { pasta = 'cartas'; nome = G.ITENS[chave].nome; pes = 'ícone (no chão: meio, 90%)'; }
      else if (G.ITENS[chave]) { pasta = 'itens'; nome = G.ITENS[chave].nome; pes = 'ícone (no chão: meio, 90%)'; }
      else if (G.MONSTROS[chave]) { const d = G.MONSTROS[chave]; pasta = d.chefe ? 'chefes' : 'monstros'; nome = d.nome; pes = pct(d.ori || 0.9); }
      else if (classes[chave]) { pasta = 'herois'; nome = classes[chave]; pes = pct(0.94); troca = false; }
      else if (ajud[chave]) { pasta = 'ajudantes'; nome = ajud[chave]; pes = pct(0.94); }
      else if (pastaManual[chave]) { // antes dos NPCs: os objetos de história também são NPCs no jogo
        pasta = pastaManual[chave]; nome = NOMES[chave] || chave;
        if (chave === 'toquinhoToco') pes = pct(G.MONSTROS.toquinho.ori || 0.9);
        else if (pasta === 'cenario') pes = pct((G.OBJ[chave] || { ori: 0.9 }).ori);
        else if (pasta === 'objetos') { if (npcs[chave]) nome = npcs[chave].nomes.join(' / '); pes = pct((npcs[chave] && npcs[chave].ori) || G.origemSprite(chave)); }
        else if (pasta === 'companheiros') pes = pct(ORIGEM_FIXA[chave] || 0.9);
        else pes = chave === 'feixe' ? 'meio, embaixo' : 'centro';
      }
      else if (npcs[chave]) { pasta = 'npcs'; nome = npcs[chave].nomes.join(' / '); pes = pct(npcs[chave].ori || G.origemSprite(chave)); }
      else { pasta = 'outros'; nome = chave; pes = '?'; }
      return { chave, w, h, pasta, nome, pes, troca };
    });
  }, { NOMES, PASTA_DE, ORIGEM_FIXA, CHAO });

  // 2) imagens de referência: chapéus, rostos, armas e montarias no herói (não são trocadas)
  const refs = await pg.evaluate(() => {
    const r = [];
    for (const id in G.EQUIPS) {
      const d = G.EQUIPS[id];
      if (d.tipo === 'cabeca' && d.visual) r.push({ chave: 'chapeu-' + id, pasta: 'chapeus', nome: d.nome, o: { chapeu: d.visual, corChapeu: d.cor, corPena: d.corPena, chapeuId: id } });
      if (d.tipo === 'rosto' && d.visual) r.push({ chave: 'rosto-' + id, pasta: 'rostos', nome: d.nome, o: { rosto: d.visual, corRosto: d.cor } });
      if (d.tipo === 'arma' && d.arma) r.push({ chave: 'arma-' + id, pasta: 'armas', nome: d.nome, o: { arma: d.arma, corArma: d.cor, armaId: id } });
    }
    for (const id in G.MONTARIAS) r.push({ chave: 'montaria-' + id, pasta: 'montarias', nome: G.MONTARIAS[id], montaria: id, o: {} });
    return r;
  });

  // 3) apaga o que foi gerado antes e grava tudo de novo
  for (const d of ['jogo', '4x', 'referencia', 'catalogo']) fs.rmSync(path.join(ASSETS, d), { recursive: true, force: true });
  const gravar = (arq, dataUrl) => {
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    fs.writeFileSync(arq, Buffer.from(dataUrl.split(',')[1], 'base64'));
  };
  const png = (chave, escala) => pg.evaluate(([k, e]) => G.arte.desenhar(k, e).toDataURL('image/png'), [chave, escala]);
  const pngRef = (r, escala) => pg.evaluate(([r2, e]) => G.arte.boneco(Object.assign({}, G.arte.PESSOAS.heroi, r2.o), e, r2.montaria).toDataURL('image/png'), [r, escala]);
  let n = 0;
  for (const it of itens) {
    if (it.troca) {
      gravar(path.join(ASSETS, 'jogo', it.pasta, it.chave + '.png'), await png(it.chave, ESCALA_JOGO));
      gravar(path.join(ASSETS, '4x', it.pasta, it.chave + '.png'), await png(it.chave, ESCALA_4X));
      n += 2;
    } else {
      gravar(path.join(ASSETS, 'referencia', it.pasta, it.chave + '.png'), await png(it.chave, ESCALA_4X));
      n++;
    }
  }
  for (const r of refs) { gravar(path.join(ASSETS, 'referencia', r.pasta, r.chave + '.png'), await pngRef(r, ESCALA_4X)); n++; }

  // 4) folhas de catálogo: todas as imagens de cada pasta numa folha só, com nome e arquivo
  const folhas = {};
  for (const it of itens) (folhas[it.troca ? it.pasta : 'ref-' + it.pasta] = folhas[it.troca ? it.pasta : 'ref-' + it.pasta] || []).push({ chave: it.chave, nome: it.nome });
  for (const r of refs) (folhas['ref-' + r.pasta] = folhas['ref-' + r.pasta] || []).push({ chave: r.chave, nome: r.nome, ref: r });
  const titulo = (p) => (p.startsWith('ref-') ? 'Referência · ' + p.slice(4) : p);
  for (const pasta in folhas) {
    const url = await pg.evaluate(([lista, tit]) => {
      const CEL = 150, ALT = 176, COL = Math.min(8, lista.length), LIN = Math.ceil(lista.length / COL), TOPO = 46;
      const cv = document.createElement('canvas'); cv.width = COL * CEL + 20; cv.height = LIN * ALT + TOPO + 10;
      const c = cv.getContext('2d');
      c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = '#2a1d15'; c.font = '700 22px system-ui, sans-serif'; c.fillText(`Reinos de Elúria · ${tit} (${lista.length})`, 12, 30);
      lista.forEach((it, i) => {
        const x = 10 + (i % COL) * CEL, y = TOPO + Math.floor(i / COL) * ALT;
        for (let a = 0; a < 8; a++) for (let bb = 0; bb < 8; bb++) { c.fillStyle = (a + bb) % 2 ? '#e6dcc6' : '#fbf6ea'; c.fillRect(x + 7 + a * 17, y + 4 + bb * 15, 17, 15); }
        const img = it.ref ? G.arte.boneco(Object.assign({}, G.arte.PESSOAS.heroi, it.ref.o), 8, it.ref.montaria) : G.arte.desenhar(it.chave, 8);
        const e = Math.min(132 / img.width, 116 / img.height, 1), w = img.width * e, h = img.height * e;
        c.imageSmoothingQuality = 'high'; c.drawImage(img, x + 7 + (136 - w) / 2, y + 4 + (120 - h) / 2, w, h);
        c.fillStyle = '#2a1d15'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'center';
        const palavras = it.nome.split(' '); let l1 = '', l2 = '';
        for (const p of palavras) { if (!l2 && c.measureText((l1 + ' ' + p).trim()).width <= CEL - 10) l1 = (l1 + ' ' + p).trim(); else l2 = (l2 + ' ' + p).trim(); }
        if (c.measureText(l2).width > CEL - 10) { while (l2.length > 1 && c.measureText(l2 + '…').width > CEL - 10) l2 = l2.slice(0, -1); l2 += '…'; }
        c.fillText(l1, x + CEL / 2, y + 138); if (l2) c.fillText(l2, x + CEL / 2, y + 152);
        let tl = 11; c.font = `${tl}px system-ui, sans-serif`;
        while (tl > 8 && c.measureText(it.chave + '.png').width > CEL - 6) c.font = `${--tl}px system-ui, sans-serif`;
        c.fillStyle = '#7a6a5a'; c.fillText(it.chave + '.png', x + CEL / 2, y + (l2 ? 166 : 152)); c.textAlign = 'left';
      });
      return cv.toDataURL('image/png');
    }, [folhas[pasta], titulo(pasta)]);
    gravar(path.join(ASSETS, 'catalogo', pasta + '.png'), url);
  }

  // 5) LISTA.md: nome, tamanho e pés de cada imagem
  const linhas = ['# Lista de imagens', '', 'Gerada por `node assets/exportar.js`. Tamanho no jogo = pixels da imagem em `assets/jogo` (a de `assets/4x` tem 4 vezes isso).',
    '"Pés" é o ponto que fica no chão: a sua imagem nova precisa ter os pés no mesmo lugar.', ''];
  const ordem = Object.keys(PASTAS);
  for (const pasta of ordem) {
    const da = itens.filter((it) => it.pasta === pasta && it.troca);
    if (!da.length) continue;
    linhas.push(`## ${pasta} (${da.length})`, '', PASTAS[pasta], '', '| Arquivo | Nome | Tamanho no jogo | 4× | Pés |', '| --- | --- | --- | --- | --- |');
    for (const it of da) {
      const wj = Math.ceil(it.w * ESCALA_JOGO), hj = Math.ceil(it.h * ESCALA_JOGO), w4 = Math.ceil(it.w * ESCALA_4X), h4 = Math.ceil(it.h * ESCALA_4X);
      linhas.push(`| ${it.chave}.png | ${it.nome} | ${wj}×${hj} | ${w4}×${h4} | ${it.pes} |`);
    }
    linhas.push('');
  }
  linhas.push('## referencia (só para ver, não são trocadas)', '');
  for (const p in REFERENCIA) {
    const da = itens.filter((it) => it.pasta === p && !it.troca).map((it) => `${it.chave}.png (${it.nome})`).concat(refs.filter((r) => r.pasta === p).map((r) => `${r.chave}.png (${r.nome})`));
    linhas.push(`- **${p}/** · ${REFERENCIA[p]} ${da.length} imagens: ${da.join(', ')}.`);
  }
  linhas.push('');
  fs.writeFileSync(path.join(ASSETS, 'LISTA.md'), linhas.join('\n'));

  const outros = itens.filter((it) => it.pasta === 'outros');
  console.log(`${itens.length} desenhos + ${refs.length} de referência · ${n} arquivos PNG · ${Object.keys(folhas).length} folhas de catálogo`);
  if (outros.length) console.log('SEM PASTA (adicione em PASTA_DE): ' + outros.map((x) => x.chave).join(', '));
  if (erros.length) console.log('Erros na página: ' + erros.join(' | '));
  await b.close();
})();
