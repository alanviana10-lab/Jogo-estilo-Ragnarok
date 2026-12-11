// Reinos de Elúria · prepara imagens novas para a troca
//
// Uso, na pasta do jogo:   node assets/preparar.js
// Precisa do Node.js e do Playwright, como o exportar.js.
//
// Ponha as imagens melhoradas em assets/entrada/ com o nome do desenho (gosminha.png; também vale .jpg ou .webp).
// Para cada uma, o programa:
//   1. tira o fundo, se a imagem não tiver transparência (um fundo liso, como o branco que as IAs costumam fazer);
//   2. corta as sobras e encaixa no espaço do desenho original, com os pés no mesmo lugar;
//   3. salva em assets/novas/<nome>.png, no tamanho 4x;
//   4. escreve a linha em assets/trocas.js (se ainda não estiver lá);
//   5. monta assets/comparar.png, com o original e a nova lado a lado.
// Chão: a imagem inteira vira o ladrilho (o jogo recorta o losango) e o fundo não é tirado.
// As imagens de entrada ficam onde estão: dá para ajustar e rodar de novo.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const ASSETS = path.join(RAIZ, 'assets');
const ENTRADA = path.join(ASSETS, 'entrada');
const NOVAS = path.join(ASSETS, 'novas');
const TROCAS = path.join(ASSETS, 'trocas.js');
const ESCALA = 8; // 4x: 8 pixels por unidade (o jogo usa 2)
// efeitos ficam no meio do espaço; o resto fica com a base (os pés) na base do original
const NO_MEIO = ['sombra', 'marca', 'anel', 'brilho', 'brilhoQuente', 'faisca', 'portal', 'bolha', 'bola', 'flecha', 'area', 'onda', 'armadilha', 'laco', 'nota'];
const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

(async () => {
  const arquivos = fs.existsSync(ENTRADA) ? fs.readdirSync(ENTRADA).filter((a) => TIPOS[path.extname(a).toLowerCase()]) : [];
  if (!arquivos.length) { console.log('Nenhuma imagem em assets/entrada/ (PNG, JPG ou WebP com o nome do desenho).'); return; }
  const b = await chromium.launch();
  const pg = await b.newPage();
  const erros = [];
  pg.on('pageerror', (e) => erros.push(e.message));
  await pg.goto('file://' + path.join(RAIZ, 'index.html'));
  await pg.waitForFunction(() => window.G && G.arte && G.EQUIPS && G.MONSTROS, null, { timeout: 30000 });

  const entradas = arquivos.map((a) => ({
    arquivo: a, chave: path.basename(a, path.extname(a)),
    url: `data:${TIPOS[path.extname(a).toLowerCase()]};base64,` + fs.readFileSync(path.join(ENTRADA, a)).toString('base64'),
  }));
  const res = await pg.evaluate(async ({ entradas, ESCALA, NO_MEIO }) => {
    const lista = {}; for (const it of G.arte.lista()) lista[it.chave] = it;
    const herois = new Set(Object.values(G.CLASSES).map((c) => c.sprite));
    const abrir = (url) => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('não abriu')); i.src = url; });
    const tela = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const dados = (cv) => cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height);
    // caixa do que aparece (alfa > 16)
    const caixa = (d) => {
      let x0 = d.width, y0 = d.height, x1 = -1, y1 = -1;
      for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) {
        if (d.data[(y * d.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    // a imagem já tem transparência se algum pixel da borda não for opaco
    const temTransparencia = (d) => {
      const { width: W, height: H, data: px } = d;
      for (let x = 0; x < W; x++) if (px[x * 4 + 3] < 250 || px[((H - 1) * W + x) * 4 + 3] < 250) return true;
      for (let y = 0; y < H; y++) if (px[y * W * 4 + 3] < 250 || px[(y * W + W - 1) * 4 + 3] < 250) return true;
      return false;
    };
    // tira o fundo liso: tudo o que encosta na borda e tem a cor dos cantos (com uma margem suave no contorno)
    const tirarFundo = (d) => {
      const { width: W, height: H, data: px } = d, N = W * H;
      const cantos = [0, W - 1, (H - 1) * W, N - 1];
      let fr = 0, fg = 0, fb = 0;
      for (const i of cantos) { fr += px[i * 4] / 4; fg += px[i * 4 + 1] / 4; fb += px[i * 4 + 2] / 4; }
      const dist = (i) => Math.max(Math.abs(px[i * 4] - fr), Math.abs(px[i * 4 + 1] - fg), Math.abs(px[i * 4 + 2] - fb));
      const T1 = 40, T2 = 110;
      const fora = new Uint8Array(N), visto = new Uint8Array(N), pilha = new Int32Array(N);
      let n = 0;
      const poe = (i) => { if (!visto[i]) { visto[i] = 1; pilha[n++] = i; } };
      for (let x = 0; x < W; x++) { poe(x); poe((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { poe(y * W); poe(y * W + W - 1); }
      while (n) {
        const i = pilha[--n];
        if (dist(i) > T1) continue;
        fora[i] = 1;
        const x = i % W;
        if (x > 0) poe(i - 1);
        if (x < W - 1) poe(i + 1);
        if (i >= W) poe(i - W);
        if (i < N - W) poe(i + W);
      }
      let tirados = 0;
      for (let i = 0; i < N; i++) if (fora[i]) { px[i * 4 + 3] = 0; tirados++; }
      for (let i = 0; i < N; i++) {
        if (fora[i]) continue;
        const x = i % W;
        const encosta = (x > 0 && fora[i - 1]) || (x < W - 1 && fora[i + 1]) || (i >= W && fora[i - W]) || (i < N - W && fora[i + W]);
        if (!encosta) continue;
        const k = dist(i);
        if (k < T2) px[i * 4 + 3] = Math.round(px[i * 4 + 3] * Math.max(0, (k - T1) / (T2 - T1)));
      }
      return tirados / N;
    };

    const saida = [];
    for (const e of entradas) {
      const r = { arquivo: e.arquivo, chave: e.chave, tipo: (lista[e.chave] || {}).tipo };
      saida.push(r);
      if (herois.has(e.chave) || /^(chapeu|rosto|montaria)-/.test(e.chave)) { r.erro = 'o herói não é trocado por imagem (ele é montado em camadas)'; continue; }
      const it = lista[e.chave];
      if (!it) { r.erro = 'nenhum desenho com esse nome (veja assets/LISTA.md)'; continue; }
      let img;
      try { img = await abrir(e.url); } catch (x) { r.erro = 'a imagem não abriu'; continue; }
      const cv = tela(img.naturalWidth, img.naturalHeight);
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const orig = G.arte.desenhar(e.chave, ESCALA);
      const out = tela(orig.width, orig.height), o = out.getContext('2d');
      o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
      if (it.tipo === 'chao') {
        o.drawImage(cv, 0, 0, out.width, out.height);
        r.como = 'ladrilho inteiro';
      } else {
        const d = dados(cv);
        if (!temTransparencia(d)) { const p = tirarFundo(d); c.putImageData(d, 0, 0); r.fundo = Math.round(p * 100); }
        const nova = caixa(dados(cv)), alvo = caixa(dados(orig));
        if (!nova) { r.erro = 'a imagem ficou vazia (o fundo tinha a cor do desenho?)'; continue; }
        const esc = Math.min(alvo.w / nova.w, alvo.h / nova.h), w2 = nova.w * esc, h2 = nova.h * esc;
        const meio = NO_MEIO.includes(e.chave) || !!(G.ITENS[e.chave] || G.EQUIPS[e.chave]);
        const dx = alvo.x + (alvo.w - w2) / 2, dy = meio ? alvo.y + (alvo.h - h2) / 2 : alvo.y + alvo.h - h2;
        o.drawImage(cv, nova.x, nova.y, nova.w, nova.h, dx, dy, w2, h2);
        r.como = meio ? 'no meio do espaço do original' : 'com a base no lugar dos pés do original';
      }
      r.tamanho = `${out.width}×${out.height}`;
      r.png = out.toDataURL('image/png');
      r.orig = orig.toDataURL('image/png');
    }

    // folha de comparação: original e nova lado a lado
    const boas = saida.filter((r) => r.png);
    if (boas.length) {
      const CEL = 240, ALT = 270, LIN = boas.length;
      const cv = tela(2 * CEL + 30, LIN * ALT + 50), c = cv.getContext('2d');
      c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = '#2a1d15'; c.font = '700 20px system-ui, sans-serif';
      c.fillText('Original  ·  Nova', 12, 30);
      for (let i = 0; i < LIN; i++) {
        const r = boas[i], y = 44 + i * ALT;
        for (let k = 0; k < 2; k++) {
          const x = 10 + k * (CEL + 10);
          for (let a = 0; a < 12; a++) for (let bb = 0; bb < 12; bb++) { c.fillStyle = (a + bb) % 2 ? '#e6dcc6' : '#fbf6ea'; c.fillRect(x + a * 20, y + bb * 20, 20, 20); }
          let im = await abrir(k ? r.png : r.orig);
          if (k && r.tipo === 'chao') { // o chão aparece recortado no losango, como no jogo
            const t = tela(im.width, im.height), q = t.getContext('2d'), mx = im.width / 2, my = im.height / 2;
            q.beginPath(); q.moveTo(mx - 33.5 * ESCALA, my); q.lineTo(mx, my - 17.5 * ESCALA); q.lineTo(mx + 33.5 * ESCALA, my); q.lineTo(mx, my + 17.5 * ESCALA); q.closePath();
            q.clip(); q.drawImage(im, 0, 0); im = t;
          }
          const e = Math.min(CEL / im.width, CEL / im.height, 1), w = im.width * e, h = im.height * e;
          c.imageSmoothingQuality = 'high'; c.drawImage(im, x + (CEL - w) / 2, y + (CEL - h) / 2, w, h);
        }
        c.fillStyle = '#2a1d15'; c.font = '700 14px system-ui, sans-serif'; c.textAlign = 'center';
        c.fillText(r.chave + '.png', cv.width / 2, y + CEL + 18); c.textAlign = 'left';
      }
      saida.folha = cv.toDataURL('image/png');
    }
    return { itens: saida.map(({ orig, ...r }) => r), folha: saida.folha };
  }, { entradas, ESCALA, NO_MEIO });

  // grava as novas e completa a lista de trocas
  fs.mkdirSync(NOVAS, { recursive: true });
  let trocas = fs.readFileSync(TROCAS, 'utf8');
  for (const r of res.itens) {
    if (r.erro) { console.log(`✗ ${r.arquivo}: ${r.erro}`); continue; }
    fs.writeFileSync(path.join(NOVAS, r.chave + '.png'), Buffer.from(r.png.split(',')[1], 'base64'));
    const cam = `novas/${r.chave}.png`;
    const jaTem = trocas.split('\n').some((l) => !l.trim().startsWith('//') && (l.includes(`'${cam}'`) || l.includes(`"${cam}"`)));
    let lista = '';
    if (!jaTem) {
      // entra logo depois do "[", que é sempre um lugar seguro (com vírgula no fim)
      const novo = trocas.replace(/window\.ELURIA_TROCAS\s*=\s*\[/, (m) => `${m}\n  '${cam}',`);
      if (novo === trocas) lista = ' · ATENÇÃO: não achei a lista em trocas.js; escreva a linha à mão';
      else { trocas = novo; lista = ' · posta em trocas.js'; }
    }
    console.log(`✓ ${r.arquivo} → assets/${cam} (${r.tamanho}, ${r.como}${r.fundo != null ? `, fundo tirado: ${r.fundo}% da imagem` : ''})${lista}`);
  }
  fs.writeFileSync(TROCAS, trocas);
  if (res.folha) { fs.writeFileSync(path.join(ASSETS, 'comparar.png'), Buffer.from(res.folha.split(',')[1], 'base64')); console.log('Antes e depois: assets/comparar.png'); }
  if (erros.length) console.log('Erros na página: ' + erros.join(' | '));
  await b.close();
})();
