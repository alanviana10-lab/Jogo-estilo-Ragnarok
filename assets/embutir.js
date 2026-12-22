// Reinos de Elúria · reserva das imagens trocadas (v0.23.0)
//
// Uso, na pasta do jogo:   node assets/embutir.js
// Grava em assets/reserva.js uma cópia em texto das imagens da lista de trocas.js. O jogo só lê esse arquivo
// quando o navegador não deixa usar os PNG (jogo aberto direto do arquivo ou dentro de uma moldura protegida).
// Rode de novo sempre que trocar uma imagem de assets/novas/ ou mudar a lista.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const caixa = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'trocas.js'), 'utf8'), caixa);
const linhas = [];
for (const item of caixa.window.ELURIA_TROCAS || []) {
  const arq = String(item).trim().replace(/^\/+/, '').replace(/^assets\//, '');
  const cam = path.join(__dirname, arq);
  if (!fs.existsSync(cam)) { console.log('✗ ' + arq + ': não encontrada'); continue; }
  linhas.push(`  '${arq}': 'data:image/png;base64,${fs.readFileSync(cam).toString('base64')}',`);
}
fs.writeFileSync(path.join(__dirname, 'reserva.js'), '// Gerado por assets/embutir.js. Não edite à mão.\nwindow.ELURIA_RESERVA = {\n' + linhas.join('\n') + '\n};\n');
console.log(`✓ assets/reserva.js: ${linhas.length} imagens`);
