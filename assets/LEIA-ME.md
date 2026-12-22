# Imagens do Reinos de Elúria

Aqui estão todas as imagens do jogo em PNG, para você melhorar a arte quando quiser.
O jogo desenha tudo por código. Se você fizer uma imagem com o mesmo nome de um desenho e colocar na lista de trocas, o jogo passa a usar a sua no lugar.

São 366 imagens que podem ser trocadas, mais 112 de referência (o herói).

## O que tem em cada pasta

| Pasta ou arquivo | O que é |
| --- | --- |
| `jogo/` | As imagens no tamanho que o jogo usa no celular. Em computador com tela grande, o jogo desenha 1,5 vez maior para ficar nítido. |
| `4x/` | As mesmas imagens, 4 vezes maiores. São as melhores para editar. |
| `catalogo/` | Uma folha por pasta com todas as imagens, o nome de cada uma e o nome do arquivo. Serve para achar rápido o que você quer. |
| `referencia/` | O herói em cada classe e com cada chapéu, peça de rosto, arma e montaria. É só para ver: o herói não é trocado por imagem (veja abaixo). |
| `novas/` | Onde ficam as suas imagens prontas para o jogo. |
| `entrada/` | Onde você põe imagens melhoradas de qualquer jeito (de uma IA, por exemplo) para o `preparar.js` encaixar. |
| `trocas.js` | A lista das suas imagens que o jogo deve usar. |
| `embutir.js` e `reserva.js` | O primeiro gera o segundo: uma cópia em texto das imagens trocadas, para quando o navegador não deixa usar os PNG. Rode `node assets/embutir.js` depois de trocar uma imagem. |
| `LISTA.md` | A tabela de todas as imagens: nome no jogo, tamanho e onde ficam os pés. |
| `exportar.js` | O programa que gera `jogo/`, `4x/`, `referencia/`, `catalogo/` e `LISTA.md`. |
| `preparar.js` | O programa que encaixa as imagens de `entrada/` no jogo (veja abaixo). |
| `melhorar.js` | O programa que pede ao Gemini a versão melhorada dos desenhos e põe em `entrada/` (veja abaixo). |

Dentro de `jogo/` e de `4x/` as imagens estão separadas assim:

| Pasta | Imagens | O que é |
| --- | --- | --- |
| `monstros` | 35 | Monstros (os bichinhos de estimação usam o mesmo desenho) |
| `chefes` | 5 | Chefes |
| `npcs` | 34 | Moradores, mestres de classe e guardas |
| `objetos` | 9 | Objetos de história que o herói toca para ler (altar, mural, mirante...) |
| `ajudantes` | 3 | Ajudantes do Capitão Duarte |
| `companheiros` | 5 | Aves do Patrulheiro, carrinho do Feirante e flor do Alquimista |
| `cenario` | 17 | Árvores, pedras, colunas, fogueira e outros objetos do mapa |
| `predios` | 9 | Casas, templo, os dois pedaços da muralha de Valdora, muro em ruínas, torre e fonte |
| `chao` | 25 | Ladrilhos do chão (grama, terra, água, pedra, caverna...) |
| `efeitos` | 16 | Magias, golpes, portal, sombra |
| `itens` | 64 | Itens da mochila |
| `cartas` | 36 | Cartas de monstro |
| `equipamentos` | 108 | Armas, armaduras, chapéus e acessórios |

## Como trocar uma imagem

1. Ache o desenho no catálogo (por exemplo `catalogo/monstros.png`) e veja o nome do arquivo embaixo dele, como `gosminha.png`.
2. Abra a versão grande, `4x/monstros/gosminha.png`, no seu programa de desenho e faça a sua versão.
3. Salve como PNG na pasta `novas/` com o mesmo nome: `assets/novas/gosminha.png`.
4. Abra `trocas.js` e escreva o caminho dentro da lista, entre aspas simples e com vírgula no fim:

   ```js
   window.ELURIA_TROCAS = [
     'novas/gosminha.png',
     'novas/lobo.png',
   ];
   ```

5. Recarregue o jogo.

Para desfazer uma troca, apague a linha dela (ou ponha `//` no começo da linha).

**O jeito mais fácil:** me mande as imagens (ou suba na pasta `assets/novas` do GitHub) e peça para eu ligar as imagens novas. Eu coloco na lista, confiro no jogo e publico.

## Melhorar com uma IA (ou outro programa) e encaixar sozinho

Imagens feitas por uma IA quase nunca saem no tamanho e na posição certos: vêm com fundo branco, maiores, fora do centro.
O `preparar.js` arruma isso:

1. Ponha as imagens melhoradas em `assets/entrada/`, com o nome do desenho (`gosminha.png`; também vale `.jpg` ou `.webp`).
2. Rode `node assets/preparar.js` na pasta do jogo (ou me peça para rodar).
3. Para cada imagem, ele:
   - tira o fundo, se a imagem não tiver transparência (um fundo liso, como o branco);
   - corta as sobras e encaixa no espaço do desenho original, com os pés no mesmo lugar;
   - salva em `novas/` no tamanho 4× e escreve a linha em `trocas.js`;
   - monta `comparar.png`, com o original e a nova lado a lado, para você conferir.

O chão é diferente: a imagem inteira vira o ladrilho e o fundo não é tirado.
O fundo só sai bem quando é de uma cor lisa e diferente do contorno do desenho. Se sobrar fundo, peça à IA um fundo branco liso ou transparente.

**Com o Gemini (`melhorar.js`):** com uma chave da API do Gemini (aistudio.google.com, com a cobrança ativada):
1. Rode `node assets/melhorar.js gosminha lobo`. Para cada desenho, ele pede ao Gemini a versão melhorada (mesma pose, cores e estilo, fundo branco) e salva em `entrada/`.
2. Rode o `preparar.js` para encaixar no jogo e ver o antes e depois.

Opções do `melhorar.js`:
- sem nomes, ele mostra os modelos de imagem que a chave pode usar;
- `--modelo=` escolhe outro modelo;
- `--estilo="..."` acrescenta um pedido.

No seu computador, rode com a chave na frente: `GEMINI_API_KEY=sua_chave node assets/melhorar.js gosminha`.

**Com um conector:** se você ligar no claude.ai um conector que gera ou edita imagens, numa conversa nova eu posso:
1. pegar a imagem da pasta `4x/`;
2. pedir a versão melhorada ao conector;
3. passar pelo `preparar.js`, te mostrar o antes e depois e, se você aprovar, publicar.

## Regras para a imagem ficar certa

- **Mesmo nome do original.** Maiúsculas e minúsculas contam: é `gosminhaDourada.png`, não `gosminhadourada.png`.
- **Fundo transparente.** Use PNG com transparência.
- **Mesma proporção.** A imagem pode ser maior (4× é o ideal) e o jogo diminui para o tamanho dele. Se a proporção mudar, a imagem fica esticada.
- **Pés no mesmo lugar.** A coluna "Pés" da `LISTA.md` diz onde o desenho encosta no chão (por exemplo "meio, 88% da altura"). Se os pés ficarem mais altos, o monstro parece flutuar; mais baixos, parece enterrado.
- **Desenhos que valem para mais de uma coisa.** Trocar um monstro troca também o bichinho de estimação dele e o retrato dele na carta (a carta inteira também pode ser trocada, pelo nome dela). As Guardiãs Nina e Tânia usam o mesmo desenho (`npcGuardia.png`), e os três Mirantes também (`mirante.png`).
- **Efeitos brancos ou cinza** (`brilho`, `area`, `onda`, `nota`...) são pintados de outras cores pelo jogo. Faça-os claros, senão a cor some.
- **Chão.** O jogo recorta cada ladrilho num losango que encosta no meio de cada lado da imagem: os cantos ficam de fora e não aparecem. Os ladrilhos ficam encostados uns nos outros, então as bordas precisam combinar com as do vizinho.
- **Bordas do chão.** A borda ondulada entre dois tipos de chão, a espuma na beira da água e as manchas de sombra são desenhadas pelo jogo por cima dos ladrilhos, com as cores originais. Se a sua imagem mudar muito a cor de um chão, a borda dele continua com a cor antiga.
- **Prédios.** Faça o prédio inteiro, numa imagem só. O jogo corta em tiras sozinho para o herói poder passar na frente ou atrás.
- **Itens, cartas e equipamentos.** A mesma imagem vira o ícone dos menus e o item caído no chão. Para o ícone ficar nítido no celular, use a imagem grande (4×).
- **O herói não é trocado por imagem.** Ele é montado em camadas (corpo, roupa da classe, cabelo, chapéu, peça de rosto, arma e montaria), por isso não existe uma imagem só dele. As imagens em `referencia/` mostram como ele fica.

## Onde a troca funciona

- Funciona quando o jogo é aberto por um endereço: o link do claude.ai, um site, ou um servidor no computador.
- Abrindo o `index.html` direto do arquivo, o navegador não deixa o jogo ler as imagens. O jogo continua com os desenhos dele e avisa o motivo.
- No claude.ai só existem os arquivos que eu publico. Para ver as suas imagens lá, peça para eu publicar.
- Para testar no computador: na pasta do jogo, rode `python3 -m http.server 8000` e abra `http://localhost:8000`.
- Se uma imagem não aparecer, o jogo avisa o motivo no registro de mensagens quando você começa a jogar (dá para ver
  no celular) e também no console do navegador (tecla F12, aba Console):
  - "imagem não encontrada": o nome ou a pasta na lista não batem com o arquivo;
  - "nenhum desenho com o nome ...": o nome do arquivo não é o de nenhum desenho do jogo;
  - "o navegador não deixa usar a imagem": o jogo foi aberto direto do arquivo, ou o site não libera;
  - "assets/trocas.js não foi lido": o arquivo sumiu ou tem erro de digitação (confira as aspas e as vírgulas).

## Gerar as imagens de novo

Quando o jogo ganhar desenhos novos, rode na pasta do jogo:

```
node assets/exportar.js
```

Precisa do Node.js e do Playwright (`npm install playwright` e `npx playwright install chromium`).
Ele apaga e refaz `jogo/`, `4x/`, `referencia/`, `catalogo/` e `LISTA.md`, sempre a partir dos desenhos originais do jogo, mesmo que haja trocas na lista. Não mexe em `novas/`, em `trocas.js` nem neste LEIA-ME.
