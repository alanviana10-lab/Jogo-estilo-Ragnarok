// Reinos de Elúria · troca de imagens (v0.19.4)
//
// Para o jogo usar uma imagem sua no lugar do desenho dele:
//   1. Faça a sua versão do PNG (o mais fácil é partir do da pasta 4x, que é maior) e salve na pasta
//      assets/novas/ com o MESMO NOME do original. Exemplo: assets/novas/gosminha.png
//   2. Escreva o caminho dele na lista lá embaixo (a partir da pasta assets), entre aspas simples e
//      com vírgula no fim. Um por linha.
//   3. Recarregue o jogo.
//
// O nome do arquivo diz qual desenho ele troca (gosminha.png troca a Gosminha). A imagem pode ter
// qualquer tamanho: o jogo encaixa no tamanho original, então mantenha a mesma proporção e os pés
// no mesmo lugar. Para desfazer uma troca, apague a linha dela (ou ponha // no começo).
// Mais detalhes em assets/LEIA-ME.md.

window.ELURIA_TROCAS = [
  'novas/casaAzul.png',
  'novas/casaVermelha.png',
  'novas/casaVerde.png',
  'novas/templo.png',
  'novas/torre.png',
  'novas/fonte.png',
  'novas/reiGosma.png',
  'novas/rainhaVespa.png',
  'novas/colosso.png',
  'novas/serpe.png',
  'novas/tita.png',
  // 'novas/gosminha.png',   ← exemplo: tire as duas barras do começo da linha para valer
];
