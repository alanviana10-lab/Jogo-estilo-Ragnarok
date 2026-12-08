# Reinos de Elúria (nome provisório)

Protótipo de RPG de ação com visão isométrica, inspirado nos MMORPGs clássicos.
Roda direto no navegador, no computador ou no celular.

## Como jogar

- **Andar:** toque (ou clique) no chão. Segure e arraste para continuar andando.
- **Atacar:** toque num monstro. O personagem vai até ele e ataca sozinho.
- **Pegar itens:** toque no item no chão, ou passe por cima dele.
- **Poção:** botão da poção (tecla `1`).
- **Atributos:** botão da espada (tecla `A`).
- **Mochila:** botão da bolsa (tecla `I`).

O progresso é salvo automaticamente no navegador.

## O que tem na versão 0.1

- Campina isométrica de 48×48 casas, com floresta, pedras, lagoa e trilhas
- Movimento por toque, com desvio de obstáculos (A*)
- Três monstros: Gosminha (fácil), Cogumelo Saltador (médio) e Lobo da Campina (agressivo)
- Combate em tempo real: erro, esquiva, crítico, números de dano e barras de HP
- Nível de base e nível de classe (Aprendiz, até o nível de classe 10)
- Atributos FOR, AGI, VIT, INT, DES e SOR, com pontos para distribuir
- Drops, mochila e Poção Vermelha
- Regeneração de HP/SP, morte e volta à vida

## Como rodar

Abra o `index.html` no navegador. Não precisa instalar nada, e o motor
[Phaser 3](https://phaser.io) já está incluído em `lib/`.

## Estrutura

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Página, HUD e estilo |
| `js/dados.js` | Itens, monstros, fórmulas de atributos e salvamento |
| `js/mundo.js` | Geração do mapa, coordenadas isométricas e caminhos |
| `js/texturas.js` | Arte provisória desenhada por código |
| `js/jogo.js` | Cena principal: movimento, combate, itens e progressão |
| `js/ui.js` | Interface: barras, janelas e mensagens |

Para equilibrar o jogo, mexa em `js/dados.js`: lá ficam os valores dos monstros
(HP, ataque, XP, drops) e as fórmulas dos atributos.

## Próximos passos

- Primeira classe (ex.: Espadachim, Mago, Arqueiro) com habilidades que usam SP
- Equipamentos e inventário completo
- Cidade com NPCs e loja
- Chefe de campo
- Sprites de verdade no lugar da arte provisória
