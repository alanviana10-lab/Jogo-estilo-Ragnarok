// Monta o ZIP do itch.io: node itch/empacotar.js [pasta de saída]
// Leva só o que o index.html usa (mais as imagens de assets/trocas.js e as licenças). index.html fica na raiz do ZIP.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..');
const saida = path.resolve(process.argv[2] || __dirname);
const versao = fs.readFileSync(path.join(RAIZ, 'js/dados.js'), 'utf8').match(/G\.VERSAO = '([\d.]+)'/)[1];
let html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').replace(/<meta name="claude:[^\n]*\n/g, '');
const usados = [...html.matchAll(/<script src="([^"]+)"/g), ...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
const fora = [...usados, ...html.matchAll(/https?:\/\/[^"' )]+/g)].map(String).filter((u) => /^https?:/.test(u) && !u.includes('www.w3.org'));
if (fora.length) throw new Error('O jogo ainda busca coisas de fora: ' + fora.join(', '));
const janela = {};
new Function('window', fs.readFileSync(path.join(RAIZ, 'assets/trocas.js'), 'utf8'))(janela);
const imagens = janela.ELURIA_TROCAS.map((c) => 'assets/' + c);
const lista = [...usados, ...imagens, 'assets/reserva.js', 'lib/LICENCAS.txt'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eluria-'));
for (const f of lista) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(path.join(RAIZ, f), path.join(tmp, f)); }
fs.writeFileSync(path.join(tmp, 'index.html'), html);
const zip = path.join(saida, `reinos-de-eluria-${versao}.zip`);
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-X', '-9', '-q', zip, '.'], { cwd: tmp });
fs.rmSync(tmp, { recursive: true });
console.log(`${zip} · ${lista.length + 1} arquivos · ${(fs.statSync(zip).size / 1048576).toFixed(1)} MB`);
