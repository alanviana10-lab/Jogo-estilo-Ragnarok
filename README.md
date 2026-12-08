# Reinos de Elúria (nome provisório)

Protótipo de RPG de ação com visão isométrica, inspirado nos MMORPGs clássicos.
Roda direto no navegador, no computador ou no celular.

## Como jogar

- **Andar:** toque (ou clique) no chão. Segure e arraste para continuar andando.
- **Atacar:** toque num monstro. O personagem vai até ele e ataca sozinho.
- **Conversar:** toque num NPC.
- **Pegar itens:** toque no item no chão, ou passe por cima dele.
- **Trocar de mapa:** entre num portal brilhante nas saídas da cidade.
- **Poções:** botões das poções (teclas `1` e `2`).
- **Atributos:** botão da espada (tecla `A`).
- **Mochila:** botão da bolsa (tecla `I`).
- **Mapa grande:** toque no mini-mapa (tecla `M`).

O progresso é salvo automaticamente no navegador.

## O que tem na versão 0.2

- **Valdora**, a capital murada (140×140 casas): praça com fonte, templo, casas, guardas,
  a Instrutora Lia, a curandeira e os seis mestres de classe
- Três campos de 200×200 casas, ligados à cidade por portais:
  - **Campina de Valdora** (leste): Gosminha, Lebrinha-de-Chifre, Cogumelo Saltador, Besouro Rolador, Lobo da Campina
  - **Bosque Sussurrante** (norte): Vespinha, Toquinho, Fada Travessa, Aranha-Musgo, Cervo Ancião
  - **Colinas de Âmbar** (oeste): Tatu-Pedra, Gosma de Âmbar, Corvo Ladrão, Golem de Cascalho, Saqueador das Colinas
- Monstros com comportamentos: fugir, chamar ajuda, se disfarçar, deixar lento, empurrar,
  se dividir, roubar itens do chão e atacar em área
- Primeira missão (Lia), curandeira que recupera tudo, guardas que dão dicas
- Mini-mapa e mapa grande, aviso com o nome do mapa ao entrar
- Morrer num campo leva de volta à praça de Valdora
- Saves da v0.1 continuam funcionando (o personagem vai para a cidade)

Da v0.1: combate em tempo real, nível de base e de classe, atributos, drops e mochila.

## Como rodar

Abra o `index.html` no navegador. Não precisa instalar nada, e o motor
[Phaser 3](https://phaser.io) já está incluído em `lib/`.

## Estrutura

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Página, HUD e estilo |
| `js/dados.js` | Itens, monstros, fórmulas de atributos e salvamento |
| `js/mundo.js` | Gerador de mapas, coordenadas isométricas e caminhos (A*) |
| `js/mapas.js` | Os quatro mapas: tamanho, portais, monstros e como cada um é gerado |
| `js/npcs.js` | NPCs e suas conversas |
| `js/texturas.js` | Arte provisória desenhada por código |
| `js/jogo.js` | Cena principal: movimento, combate, monstros, portais e progressão |
| `js/ui.js` | Interface: barras, janelas, diálogo, mini-mapa e mensagens |
| `docs/DESIGN.md` | Documento de design da v0.2 e da v0.3 |

Para equilibrar o jogo, mexa em `js/dados.js` (monstros, itens, fórmulas) e em
`js/mapas.js` (quantos monstros aparecem em cada campo).

## Próximos passos (v0.3, ver `docs/DESIGN.md`)

- Primeira classe: Espadachim, Patrulheiro, Vidente, Mago, Ladino e Mascate
- Habilidades com SP e barra de atalhos
- Nível de classe até 50
