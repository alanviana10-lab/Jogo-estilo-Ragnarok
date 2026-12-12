// Reinos de Elúria · pede ao Gemini uma versão melhorada de cada desenho
//
// Uso, na pasta do jogo:
//   node assets/melhorar.js                      mostra os modelos de imagem que a sua chave pode usar
//   node assets/melhorar.js gosminha lobo        melhora esses desenhos (nomes como na LISTA.md)
// Opções: --modelo=<nome do modelo>   --estilo="pedido extra, em inglês ou português"
//
// Precisa do Node.js, do Playwright e de uma chave da API do Gemini (aistudio.google.com, com cobrança ativada):
//   - no seu computador:  GEMINI_API_KEY=sua_chave node assets/melhorar.js gosminha
//   - no ambiente do Claude a chave fica guardada no ambiente e entra sozinha: NODE_USE_ENV_PROXY=1 node assets/melhorar.js gosminha
//
// Para cada nome: desenha o original grande sobre fundo branco, pede ao Gemini a versão melhorada (mesma pose,
// cores e estilo, fundo branco liso) e salva em assets/entrada/<nome>.png.
// Depois rode  node assets/preparar.js  para encaixar no jogo e ver o antes e depois (assets/comparar.png).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const ENTRADA = path.join(RAIZ, 'assets', 'entrada');
const API = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta'; // a variável é só para testes
const CHAVE = process.env.GEMINI_API_KEY || '';
const PROPORCOES = { '1:1': 1, '4:3': 4 / 3, '3:4': 3 / 4, '3:2': 3 / 2, '2:3': 2 / 3, '5:4': 5 / 4, '4:5': 4 / 5, '16:9': 16 / 9, '9:16': 9 / 16 };

const BASE = 'This image is a sprite from a cute 2D fantasy MMORPG in the spirit of classic isometric MMORPGs. '
  + 'Redraw it as a much more polished, high-quality game sprite. Keep exactly the same subject, pose, silhouette, proportions, '
  + 'facing direction and color palette, centered and fully visible, filling about the same area of the image. '
  + 'Keep the same art style: clean cartoon illustration with a bold dark-brown outline and soft cel shading, '
  + 'now with richer lighting, gentle highlights, subtle texture and a little more detail. ';
const FUNDO = 'Background: plain, flat, pure white (#FFFFFF) only. No ground, no cast shadow, no text, no frame, no other objects.';
const DICAS = {
  predio: 'It is a building seen in the same isometric view; keep the same shape, roof, doors and windows. ',
  icone: 'It is an inventory icon of an item; keep it simple and readable at small size. ',
  personagem: 'It is a character or creature; keep its face and expression. ',
  cenario: 'It is a piece of scenery (plant, rock or object). ',
  efeito: 'It is a visual effect (magic or light); keep it soft and glowing. ',
};
const CHAO = 'This image is a floor tile texture from a cute 2D fantasy MMORPG. Redraw it as a richer, more detailed seamless top-down texture '
  + 'with the same colors and material, filling the whole image edge to edge. No outline, no border, no objects, no text.';

const args = process.argv.slice(2);
const opc = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; }));
const nomes = args.filter((a) => !a.startsWith('--'));
const cabecalho = () => Object.assign({ 'Content-Type': 'application/json' }, CHAVE ? { 'x-goog-api-key': CHAVE } : {});

async function modelosDeImagem() {
  const r = await fetch(`${API}/models?pageSize=1000`, { headers: cabecalho() });
  const j = await r.json();
  if (!r.ok) throw new Error(`a API recusou (${r.status}): ${(j.error && j.error.message) || JSON.stringify(j).slice(0, 300)}`);
  return (j.models || []).filter((m) => /image/i.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent'));
}

async function pedir(modelo, texto, png, proporcao) {
  const corpo = (comProporcao) => JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: texto }, { inline_data: { mime_type: 'image/png', data: png } }] }],
    generationConfig: Object.assign({ responseModalities: ['TEXT', 'IMAGE'] }, comProporcao ? { imageConfig: { aspectRatio: proporcao } } : {}),
  });
  let r = await fetch(`${API}/models/${modelo}:generateContent`, { method: 'POST', headers: cabecalho(), body: corpo(true) });
  let j = await r.json();
  // modelo que não aceita escolher a proporção: tenta sem ela
  if (!r.ok && /imageConfig|aspect/i.test(JSON.stringify(j))) {
    r = await fetch(`${API}/models/${modelo}:generateContent`, { method: 'POST', headers: cabecalho(), body: corpo(false) });
    j = await r.json();
  }
  if (!r.ok) throw new Error(`a API recusou (${r.status}): ${(j.error && j.error.message) || JSON.stringify(j).slice(0, 300)}`);
  const partes = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const img = partes.map((p) => p.inlineData || p.inline_data).find((d) => d && /^image\//.test(d.mimeType || d.mime_type));
  const txt = partes.filter((p) => p.text).map((p) => p.text).join(' ').trim();
  if (!img) throw new Error('não veio imagem' + (txt ? `: ${txt.slice(0, 200)}` : '') + (j.promptFeedback ? ` (${JSON.stringify(j.promptFeedback)})` : ''));
  return { dados: img.data, tipo: img.mimeType || img.mime_type, uso: j.usageMetadata };
}

(async () => {
  const modelos = await modelosDeImagem();
  if (!nomes.length) {
    console.log(modelos.length ? 'Modelos de imagem disponíveis para a sua chave:' : 'Nenhum modelo de imagem disponível para esta chave.');
    for (const m of modelos) console.log(`  ${m.name.replace('models/', '')}  ·  ${m.displayName || ''}`);
    return;
  }
  // padrão: o modelo "flash" de imagem mais novo (bom e mais barato); --modelo escolhe outro
  const ordem = modelos.map((m) => m.name.replace('models/', '')).sort().reverse();
  const modelo = opc.modelo || ordem.find((n) => /flash.*image|image.*flash/i.test(n) && !/preview/i.test(n)) || ordem.find((n) => /flash/i.test(n)) || ordem[0];
  if (!modelo) throw new Error('nenhum modelo de imagem disponível para esta chave');
  console.log(`Modelo: ${modelo}`);

  const b = await chromium.launch();
  const pg = await b.newPage();
  await pg.goto('file://' + path.join(RAIZ, 'index.html'));
  await pg.waitForFunction(() => window.G && G.arte && G.EQUIPS, null, { timeout: 30000 });
  fs.mkdirSync(ENTRADA, { recursive: true });
  for (const nome of nomes) {
    // o original grande (lado maior perto de 900 px), com margem branca, na proporção aceita mais próxima
    const info = await pg.evaluate(({ nome, PROPORCOES }) => {
      const it = G.arte.lista().find((x) => x.chave === nome);
      if (!it) return null;
      const herois = new Set(Object.values(G.CLASSES).map((c) => c.sprite));
      if (herois.has(nome)) return { heroi: true };
      const esc = Math.min(40, Math.max(8, Math.floor(900 / Math.max(it.w, it.h))));
      const orig = G.arte.desenhar(nome, esc);
      const razao = orig.width / orig.height;
      let melhor = '1:1';
      for (const k in PROPORCOES) if (Math.abs(Math.log(PROPORCOES[k] / razao)) < Math.abs(Math.log(PROPORCOES[melhor] / razao))) melhor = k;
      const chao = it.tipo === 'chao';
      const m = chao ? 1 : 1.18, alvo = PROPORCOES[melhor];
      let W = orig.width * m, H = orig.height * m;
      if (W / H < alvo) W = H * alvo; else H = W / alvo;
      const cv = document.createElement('canvas'); cv.width = Math.round(W); cv.height = Math.round(H);
      const c = cv.getContext('2d');
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height);
      if (chao) c.drawImage(orig, 0, 0, cv.width, cv.height);
      else c.drawImage(orig, (cv.width - orig.width) / 2, (cv.height - orig.height) / 2);
      const tipo = chao ? 'chao' : it.tipo === 'predio' ? 'predio' : (G.ITENS[nome] || G.EQUIPS[nome]) ? 'icone'
        : (G.MONSTROS[nome] || /^npc|^ave|carrinho|florCarnivora/.test(nome)) ? 'personagem'
          : ['sombra', 'marca', 'anel', 'brilho', 'brilhoQuente', 'faisca', 'portal', 'bolha', 'bola', 'flecha', 'feixe', 'area', 'onda', 'armadilha', 'laco', 'nota'].includes(nome) ? 'efeito' : 'cenario';
      const nomeJogo = (G.ITENS[nome] || G.EQUIPS[nome] || G.MONSTROS[nome] || {}).nome || '';
      return { png: cv.toDataURL('image/png').split(',')[1], proporcao: melhor, tipo, nomeJogo };
    }, { nome, PROPORCOES });
    if (!info) { console.log(`✗ ${nome}: nenhum desenho com esse nome (veja assets/LISTA.md)`); continue; }
    if (info.heroi) { console.log(`✗ ${nome}: o herói não é trocado por imagem`); continue; }
    const texto = info.tipo === 'chao' ? CHAO
      : BASE + DICAS[info.tipo] + (info.nomeJogo ? `In the game it is called "${info.nomeJogo}". ` : '') + (opc.estilo ? opc.estilo + ' ' : '') + FUNDO;
    try {
      const t0 = Date.now();
      const r = await pedir(modelo, texto, info.png, info.proporcao);
      const ext = /jpeg/.test(r.tipo) ? '.jpg' : /webp/.test(r.tipo) ? '.webp' : '.png';
      for (const e of ['.png', '.jpg', '.webp']) fs.rmSync(path.join(ENTRADA, nome + e), { force: true });
      fs.writeFileSync(path.join(ENTRADA, nome + ext), Buffer.from(r.dados, 'base64'));
      const u = r.uso || {};
      console.log(`✓ ${nome} → assets/entrada/${nome}${ext} (${info.proporcao}, ${((Date.now() - t0) / 1000).toFixed(1)} s, tokens: ${u.promptTokenCount || '?'} de entrada, ${u.candidatesTokenCount || '?'} de saída)`);
    } catch (e) {
      console.log(`✗ ${nome}: ${e.message}`);
    }
  }
  await b.close();
})().catch((e) => { console.log('✗ ' + e.message); process.exit(1); });
