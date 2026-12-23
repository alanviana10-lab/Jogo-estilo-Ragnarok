# Reinos de Elúria — Documento de design

> Versão do documento: 1 (rascunho para revisão)
> Nome do jogo, do mundo e das cidades ainda são **provisórios**.
> Tudo marcado com **❓** precisa da sua decisão antes de eu programar.

## 1. Visão geral

Um RPG de ação online com visão isométrica, jogado no navegador (celular e computador).
As **mecânicas** seguem o estilo dos MMORPGs clássicos (evolução por classes, atributos livres,
nível de base e de classe, mapas grandes ligados por portais). O **mundo, os personagens,
os monstros, os mapas e os nomes são todos nossos**.

**Pilares**
1. **Evoluir é o coração do jogo:** cada nível e cada ponto de atributo têm que fazer diferença.
2. **Mapas grandes para explorar:** cada campo é um lugar, não uma sala.
3. **Feito para o celular:** tudo se joga com toques; nada exige teclado.
4. **Builds livres:** o mesmo personagem pode ser montado de vários jeitos.

## 2. Plano de entregas

| Versão | Conteúdo | Situação |
| --- | --- | --- |
| v0.1 | Protótipo: um campo pequeno, 3 monstros, combate, níveis, atributos, poção | ✅ Pronta |
| **v0.2** | **Mapas grandes (200×200), cidade principal, 3 campos, portais, mini-mapa, novos monstros** | ✅ Pronta |
| **v0.3** | **Progressão completa: Aprendiz → 6 classes, habilidades com SP, barra de atalhos, nível de classe até 50** | ✅ Pronta |
| **v0.4** | **Equipamentos (8 partes), cartas raras, refino que pode quebrar, Ferraria da Brígida** | ✅ Pronta |
| **v0.5** | **4 chefes (voltam em 1 hora) e a Caverna de Âmbar com 2 andares** | ✅ Pronta |
| **v0.6** | **2ª classe de Espadachim, Mago e Patrulheiro (6 classes, testes, montaria, companheiro)** | ✅ Pronta |
| **v0.7** | **2ª classe de Vidente e Sombra (Sacerdote, Monge, Lâmina Oculta, Trapaceiro)** | ✅ Pronta |
| **v0.8** | **2ª classe do Feirante (Forjador, Alquimista), com fabricação de armas e poções** | ✅ Pronta |
| **v0.9** | **Missões: Diário, Mural, 8 missões dos moradores e a história até o Capítulo 3** | ✅ Pronta |
| **v0.10** | **História: capítulos 4 a 6 (o Colecionador, a Serpe e o final com o título)** | ✅ Pronta |
| **v0.11** | **Armazém (baú), teleporte e ponto de retorno com as Guardiãs** | ✅ Pronta |
| **v0.12** | **Bichinho de estimação (domar, fome, intimidade, foge se passar fome)** | ✅ Pronta |
| **v0.13** | **Ajudantes (mercenários): espadachim, arqueira, curandeira** | ✅ Pronta |
| **v0.14** | **Chapéus e visual: 12 chapéus, espaço "Rosto", tintura** | ✅ Pronta |
| **v0.15** | **Conquistas, títulos com bônus e prêmios por pontos** | ✅ Pronta |
| **v0.16** | **Dia e noite, monstros noturnos e eventos aleatórios** | ✅ Pronta |
| **v0.17** | **Renascimento, Ruínas Celestes e 6 classes transcendentes (Espadachim, Mago, Patrulheiro)** | ✅ Pronta |
| **v0.18** | **As outras 6 transcendentes (Vidente, Sombra, Feirante) e conquistas do renascimento** | ✅ Pronta |
| **v0.18.1** | **Capítulo 7 "A Fonte Esquecida" e missões das Ruínas** | ✅ Pronta |
| **v0.19** | **Equilíbrio: experiência, monstros 33–41, armaduras, preços** | ✅ Pronta |
| **v0.19.1** | **Textos que se sobrepõem no celular** | ✅ Pronta |
| **v0.19.2** | **Janela de Opções: volume, tamanho da letra, salvar em arquivo** | ✅ Pronta |
| **v0.19.3** | **Auditoria completa: erros consertados e saves protegidos** | ✅ Pronta |
| **v0.19.4** | **Pasta de assets (todas as imagens em PNG) com troca automática e Pedra Encantada** | ✅ Pronta |
| **v0.20** | **Arte caprichada no código (luz, sombra e detalhes), em 6 lotes** | ✅ Pronta (v0.20.1 a v0.20.7) |
| **v0.21** | **Som e música gerados por código, em 4 lotes** | ✅ Os 4 lotes no jogo (v0.21.4) |
| **v0.22** | **Tela inicial: título, menu, 3 espaços de personagem e criação do boneco, em 2 lotes, e a tela nova** | ✅ No jogo (v0.22.1 a v0.22.3) |
| **v0.23** | **Prédios e chefes com imagens prontas** | ✅ No jogo (v0.23.0 a v0.23.5) |
| **v0.24** | **Lançamento no itch.io** | Pacote pronto (v0.24.1) |

---

## 3. Mundo e mapas (v0.2)

### 3.1 O mundo

**Elúria** ❓ é um continente de campinas, bosques e colinas, com ruínas antigas pelo chão.
A capital é **Valdora** ❓, uma cidade murada de pedra clara, cercada por campos que ficam
mais perigosos conforme você se afasta.

### 3.2 Mapa-múndi da v0.2

```
                 ┌──────────────────────┐
                 │  Bosque Sussurrante  │   Nv. 6–14
                 │       (norte)        │
                 └──────────┬───────────┘
                            │
┌──────────────────┐   ┌────┴─────┐   ┌──────────────────────┐
│ Colinas de Âmbar ├───┤ VALDORA  ├───┤ Campina de Valdora   │
│     (oeste)      │   │ (cidade) │   │       (leste)        │
│    Nv. 12–20     │   └──────────┘   │       Nv. 1–7        │
└──────────────────┘                  └──────────────────────┘
```

- O jogador novo começa **em Valdora** e é guiado para a **Campina** (leste).
- Cada ligação é um **portal na borda do mapa**: você anda até ele e passa para o mapa vizinho,
  aparecendo no portal correspondente do outro lado.
- Ao entrar num mapa, o nome dele aparece na tela por alguns segundos.

### 3.3 Tamanho dos mapas

| Mapa | Tamanho | Observação |
| --- | --- | --- |
| Campina de Valdora | 200×200 casas | ~17× o mapa da v0.1 |
| Bosque Sussurrante | 200×200 casas | Mais árvores, trilhas estreitas, clareiras |
| Colinas de Âmbar | 200×200 casas | Penhascos e rochas, terreno com níveis |
| Valdora (cidade) | 140×140 casas ❓ | Menor que os campos para não cansar de andar dentro da cidade |

Atravessar um campo de ponta a ponta leva uns **60 segundos** andando em linha reta.

### 3.4 Como cada mapa é feito

- Os **campos são gerados por código** a partir de uma "semente" fixa: o mapa é sempre igual
  para todo mundo, mas eu não preciso desenhar casa por casa. Por cima disso eu coloco à mão
  os pontos importantes: trilhas principais, clareiras, lagos, ruínas, portais.
- A **cidade é desenhada à mão**: muralhas, portões nos quatro lados, praça central com fonte,
  casas, ruas de pedra.
- Cada campo tem **regiões**: perto da cidade ficam os monstros mais fracos; quanto mais
  longe, mais fortes.

### 3.5 Valdora (cidade)

Zona segura: monstros não entram e não há combate.

| NPC | O que faz na v0.2 | Na v0.3 |
| --- | --- | --- |
| Instrutora Lia (Aprendizes) | Explica os controles, dá a missão inicial | Ensina as Habilidades Básicas |
| Curandeira do Templo | Recupera todo o HP/SP de graça | — |
| Guarda do portão | Informa que monstros há em cada campo | — |
| Mestres das classes (6) | Aparecem na cidade, mas ainda não falam | Mudança para a 1ª classe |

A **volta à vida** depois de morrer passa a ser na praça de Valdora.

### 3.6 Monstros (todos originais)

**Campina de Valdora** (Nv. 1–7) — passivos, a não ser os marcados

| Monstro | Nv. | Comportamento | Drops |
| --- | --- | --- | --- |
| Gosminha | 1 | Passivo, saltita | Gosma Pegajosa, Poção Vermelha |
| Lebrinha-de-Chifre | 2 | Passiva, foge quando apanha muito | Chifre Pequeno, Cenoura |
| Cogumelo Saltador | 3 | Passivo | Esporo Saltitante, Poção Vermelha |
| Besouro Rolador | 5 | Passivo, empurra o jogador ao acertar | Casca de Besouro |
| Lobo da Campina | 7 | **Agressivo**, anda em dupla | Pelo de Lobo, Poção Vermelha |

**Bosque Sussurrante** (Nv. 6–14)

| Monstro | Nv. | Comportamento | Drops |
| --- | --- | --- | --- |
| Vespinha | 6 | Passiva, mas chama as vizinhas quando atacada | Ferrão, Mel |
| Toquinho | 8 | Passivo, finge ser um toco até você chegar perto | Galho Seco |
| Fada Travessa | 10 | Passiva, rápida, difícil de acertar | Pó de Fada |
| Aranha-Musgo | 12 | **Agressiva**, deixa você mais lento | Teia, Musgo |
| Cervo Ancião | 14 | Passivo, muito HP, ataca forte | Galhada |

**Colinas de Âmbar** (Nv. 12–20)

| Monstro | Nv. | Comportamento | Drops |
| --- | --- | --- | --- |
| Tatu-Pedra | 12 | Passivo, muita defesa | Placa de Pedra |
| Gosma de Âmbar | 14 | Passiva, se divide em duas Gosminhas ao morrer | Âmbar Bruto |
| Corvo Ladrão | 16 | **Agressivo**, rouba itens do chão | Pena Negra |
| Golem de Cascalho | 18 | Passivo, lento, ataque em área | Núcleo de Pedra |
| Saqueador das Colinas | 20 | **Agressivo**, humanoide com espada | Moeda Antiga, Poção Laranja |

Quantidade: uns **120 a 180 monstros por campo**, espalhados pelas regiões, renascendo
alguns segundos depois de morrerem.

### 3.7 Interface nova da v0.2

- **Mini-mapa** no canto superior direito: mostra o terreno, você, os portais e os NPCs.
  Tocar nele abre o mapa grande do campo.
- **Nome do mapa** ao entrar.
- **Conversa com NPC:** caixa de diálogo na parte de baixo, com botões de resposta.
- **Transição entre mapas:** a tela escurece rápido e abre no mapa novo.

### 3.8 Parte técnica (para rodar liso no celular)

- Um mapa 200×200 tem 40.000 casas. O jogo vai desenhar **só o pedaço visível**: o mapa é
  dividido em blocos, e só os blocos perto da câmera ficam carregados.
- Os monstros longe da tela "dormem" (não pensam nem andam) até você chegar perto.
- O caminho (A*) ganha um limite de distância para não travar em mapas grandes.
- Meta: **60 quadros por segundo** num celular intermediário.

---

## 4. Progressão (v0.3)

A estrutura segue o modelo clássico, como você pediu.

### 4.1 Níveis

| | Aprendiz | 1ª classe | 2ª classe (futuro) |
| --- | --- | --- | --- |
| Nível de classe máximo | 10 | 50 | 50 |
| Mudar de classe | Nv. classe 10 + Habilidades Básicas Nv. 9 | Nv. classe 40 ou mais | — |

- **Nível de base** máximo: 99.
- Cada **nível de classe** dá **1 ponto de habilidade**.
- O Aprendiz termina com exatamente 9 pontos, o suficiente para as Habilidades Básicas no nível 9.
- Quem muda de classe antes do nível 50 perde os pontos de classe que não ganhou. É uma escolha:
  mudar cedo é mais rápido, ficar até o 50 dá mais habilidades.

### 4.2 Atributos (igual ao modelo clássico)

- **Personagem novo:** todos os atributos em **1** e **48 pontos** para distribuir.
- **Pontos por nível de base:** `arredondar_para_baixo(nível / 5) + 3`.
  Do nível 1 ao 99 isso dá 1.225 pontos.
- **Custo para subir um atributo:** `arredondar_para_baixo((valor − 1) / 10) + 2`.
  Subir de 1 para 2 custa 2 pontos; de 11 para 12 custa 3; de 91 para 92 custa 11.
  Por isso não dá para ter tudo alto: a build é uma escolha.
- **Máximo de cada atributo:** 99.

| Atributo | Para que serve |
| --- | --- |
| FOR | Dano corpo a corpo, peso que pode carregar (futuro) |
| AGI | Velocidade de ataque, esquiva |
| VIT | HP máximo, defesa, recuperação de HP, resistência a veneno e atordoamento |
| INT | Dano mágico, SP máximo, defesa mágica, recuperação de SP |
| DES | Precisão, dano à distância, tempo de conjuração menor, um pouco de velocidade de ataque |
| SOR | Crítico, um pouco de esquiva perfeita e de precisão |

As fórmulas exatas dos valores derivados (ataque, precisão, esquiva, velocidade de ataque etc.)
serão **nossas**, mas com o mesmo comportamento do modelo clássico. Cada classe também tem
multiplicadores próprios de HP e SP: o Espadachim tem muito HP, o Mago tem muito SP.

### 4.3 Mudança de classe

1. Chegar ao nível de classe 10 com as Habilidades Básicas no nível 9.
2. Falar com o **mestre da classe** em Valdora.
3. Fazer um **teste curto** da classe ❓ (exemplos na tabela abaixo).
4. Ganhar a roupa nova (o visual do personagem muda) e a primeira arma da classe.

| Classe | Teste proposto |
| --- | --- |
| Espadachim | Derrotar 10 monstros sem usar poção |
| Mago | Levar 5 Esporos Saltitantes para estudo |
| Patrulheiro | Acertar alvos num campo de treino |
| Vidente | Curar viajantes feridos pela cidade |
| Sombra | Pegar um item escondido sem ser visto pelos guardas |
| Feirante | Juntar 10 materiais quaisquer de monstros |

### 4.4 As classes

> Estrutura: 6 classes de 1ª profissão.
> **Nomes definidos por você:** Espadachim, Patrulheiro, Vidente, Mago.
> **Nomes escolhidos por você:** **Sombra** e **Feirante**.

Cada classe tem umas 6 habilidades (ativas e passivas), com níveis de 1 a 10 e pré-requisitos,
formando uma árvore pequena. Os nomes das habilidades são nossos.

#### Aprendiz
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Habilidades Básicas (1–9) | Passiva | Libera recursos aos poucos: Nv. 3 sentar (recupera HP/SP mais rápido), Nv. 6 emotes, Nv. 9 pode mudar de classe |
| Primeiros Socorros | Ativa | Cura um pouco de HP (missão da Instrutora) |

#### Espadachim — força e resistência, corpo a corpo
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Maestria com Espada | Passiva | +ATQ com espadas |
| Fôlego de Ferro | Passiva | Recupera mais HP, inclusive andando |
| Golpe Potente | Ativa | Um golpe com até +300% de dano |
| Grito de Desafio | Ativa | Atrai um monstro e reduz a defesa dele |
| Onda de Choque | Ativa | Golpe no chão que acerta e empurra quem está em volta (requer Golpe Potente) |
| Guarda Firme | Ativa | Por um tempo, recebe menos dano e não é empurrado |

#### Mago — magia à distância, muito dano, pouco HP
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Dardos de Fogo | Ativa | Lança 1 a 10 dardos de fogo (1 por nível) |
| Dardos de Gelo | Ativa | Dardos de gelo, com chance de congelar |
| Dardos de Raio | Ativa | Dardos de raio, rápidos de conjurar |
| Mente Serena | Passiva | Recupera mais SP |
| Barreira Arcana | Ativa | Escudo que absorve dano usando SP |
| Chuva de Faíscas | Ativa | Área de fogo no chão por alguns segundos (requer Dardos de Fogo) |

Magias têm **tempo de conjuração** (barra sobre o personagem). Tomar dano interrompe a conjuração.

#### Patrulheiro — arco, distância e precisão
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Olho de Gavião | Passiva | +alcance e +precisão com arco |
| Concentração | Ativa | Por um tempo, +AGI e +DES; revela inimigos escondidos |
| Flecha Dupla | Ativa | Duas flechas num disparo |
| Disparo Repelente | Ativa | Flecha que empurra o inimigo para longe |
| Chuva de Flechas | Ativa | Acerta uma área (requer Flecha Dupla) |
| Passo Leve | Passiva | Anda mais rápido no Bosque e nas Colinas |

#### Vidente — suporte, cura e luz
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Cura | Ativa | Recupera HP (em você ou em outro jogador, no futuro) |
| Bênção | Ativa | Por um tempo, +FOR, +INT e +DES |
| Passo Divino | Ativa | Por um tempo, +velocidade de movimento e +AGI |
| Raio de Luz | Ativa | Dano sagrado num inimigo (forte contra mortos-vivos, no futuro) |
| Fé Inabalável | Passiva | +SP máximo |
| Purificar | Ativa | Remove veneno e lentidão |

#### Sombra (proposto) — agilidade, esquiva e golpes rápidos
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Golpes Gêmeos | Passiva | Chance de atacar duas vezes com adagas |
| Esquiva Treinada | Passiva | +esquiva |
| Lâmina Envenenada | Ativa | Golpe que envenena (dano ao longo do tempo) |
| Furtar | Ativa | Tenta pegar um item do monstro sem matá-lo |
| Sumir nas Sombras | Ativa | Fica invisível parado; monstros perdem você de vista |
| Pedrada | Ativa | Atira uma pedra à distância |

#### Feirante (proposto) — comércio, carrinho e sorte nos drops
| Habilidade | Tipo | Efeito |
| --- | --- | --- |
| Carrinho | Passiva | Libera um carrinho com espaço extra de mochila (aparece atrás do personagem) |
| Olho Clínico | Passiva | +chance de drop dos monstros |
| Pechincha | Passiva | Compra mais barato e vende mais caro nas lojas (precisa da loja ❓) |
| Carrinho de Guerra | Ativa | Ataca girando o carrinho; o dano depende de quanto peso ele leva |
| Grito de Feira | Ativa | Por um tempo, +FOR e +ataque |
| Avaliar | Ativa | Mostra a raridade e o preço de um item |

### 4.5 Usar habilidades no celular

- **Barra de atalhos** com 6 espaços na parte de baixo (no computador, teclas 1 a 6).
- **Habilidade de alvo** (Golpe Potente, Dardos, Cura...): toca nela e ela vai no alvo atual;
  sem alvo, o próximo toque num monstro escolhe o alvo.
- **Habilidade de área** (Chuva de Flechas, Chuva de Faíscas): toca nela e depois no chão.
- **Buffs** (Bênção, Concentração): toca e usa em você na hora.
- Cada habilidade tem **custo de SP**, **tempo de recarga** e, as mágicas, **tempo de conjuração**.
- Janela de **Habilidades** com a árvore, os pontos livres e o botão para arrastar a habilidade
  para a barra.

### 4.6 2ª classe (só a ideia, para o futuro)

Cada 1ª classe terá **duas opções** de 2ª classe. Os nomes vamos decidir juntos mais para frente.

### 4.7 Saves antigos

Quem jogou a v0.1 continua com o personagem: os níveis são mantidos e **todos os pontos de
atributo são devolvidos** para redistribuir no sistema novo.

---

## 5. O que entrou na v0.3 e o que mudou do plano

- **Classes:** Espadachim, Mago, Patrulheiro, Vidente, Sombra e Feirante, com nível de classe até 50.
- **Testes de classe** com o mestre, como pedido. Dois testes mudaram:
  - **Sombra:** em vez de "pegar um item sem ser visto pelos guardas", derrotar 3 Toquinhos
    (os monstros disfarçados de toco) no Bosque Sussurrante.
  - **Patrulheiro:** acertar 5 alvos no campo de treino ao sul da praça em 40 segundos.
- **Habilidades Básicas:** no nível 6, poções curam 10% a mais (no lugar dos emotes).
- **Sentar** vem com as Básicas nível 3: recuperação 2× mais rápida.
- **Feirante:** o jogo não tem peso de mochila, então o **Carrinho de Guerra** fica mais forte
  com a quantidade de itens na mochila. **Avaliar** mostra o HP exato e os drops do alvo.
- **Dinheiro e loja:** moedas, loja do **Seu Bento** na praça (compra e venda pela metade do preço),
  Poção Azul (SP) e Pena de Retorno (volta para Valdora).
- **Barra de atalhos** com 6 espaços para habilidades e itens. Segurar o dedo num espaço limpa.

## 6. Equipamentos, cartas e refino (v0.4)

**Partes do corpo:** arma, escudo, cabeça, armadura, capa, calçado e dois acessórios.
O chapéu e a arma aparecem no boneco do herói. Arma de duas mãos (arcos, Machado de
Guerra) tira o escudo.

**Arma inicial:** ao mudar de classe, o mestre dá uma arma: Espada Curta (Espadachim),
Cajado (Mago), Arco Curto (Patrulheiro), Maça (Vidente), Adaga (Sombra), Machado (Feirante).
O Patrulheiro só ataca de longe e só usa as habilidades de flecha com um arco.

**Onde conseguir:** a Ferraria da Brígida, ao lado da loja do Seu Bento, vende as peças
comuns e a Pedra de Refino (250 moedas). As melhores peças (Espada de Âmbar, Arco de
Galhada, Couraça de Pedra, Chapéu Pontudo, Capa de Pena, Anel de Âmbar e outras) só
caem de monstros, com chance de 0,3% a 1%.

**Cartas:** cada um dos 15 monstros tem uma carta, com **chance de 1 em 1000**. Ela entra
num encaixe vazio da peça certa (por exemplo, a Carta Gosminha vai na armadura e dá
+100 HP) e não sai mais.

**Refino:** custa 1 Pedra de Refino e (nível + 1) × 100 moedas. Até o +4 é garantido. Depois:

| Para | +5 | +6 | +7 | +8 | +9 | +10 |
| --- | --- | --- | --- | --- | --- | --- |
| Chance | 60% | 45% | 35% | 25% | 15% | 10% |

Se falhar, **a peça quebra e some, com as cartas** (como no Ragnarok). Cada +1 dá
ataque à arma (2, 3 ou 5, conforme o nível da arma) ou +1 de defesa à armadura.
Acessórios não se refinam. A janela pede um segundo toque ("Confirmar") antes de um
refino que pode quebrar.

## 7. Chefes e Caverna de Âmbar (v0.5)

| Chefe | Onde | Nível | HP | Golpe em área | Chama |
| --- | --- | --- | --- | --- | --- |
| Rei Gosma | Campina, canto nordeste | 15 | 4.000 | Esmagão | 3 Gosminhas |
| Rainha Vespa | Bosque, extremo norte | 22 | 8.000 | Chuva de Ferrões | 4 Vespinhas |
| Colosso de Âmbar | Colinas, sul | 30 | 16.000 | Terremoto | 2 Gosmas de Âmbar |
| Serpe de Cristal | Caverna, fundo do 2º andar | 40 | 30.000 | Explosão de Cristais | 2 Caranguejos de Cristal |

- O chefe fica no covil e aparece no mini-mapa (ponto roxo). Os guardas de Valdora contam onde cada um vive.
- **Golpe em área:** um círculo vermelho aparece no chão por pouco mais de 1 segundo. Quem sair de dentro não leva o dano.
- Chefes não congelam e não são empurrados.
- **Volta em 1 hora** (tempo real, guardado no save). Ao entrar no mapa, o jogo avisa quanto falta.
- **Recompensa:** Pedras de Refino direto na mochila, carta com chance de **1 em 100** e uma peça exclusiva (15%):
  Coroa Gelatinosa, Broche da Rainha / Ferrão Real, Escudo do Colosso, Manto de Cristal.

**Caverna de Âmbar:** a entrada fica no fim da estrada do norte das Colinas. É escura (só a área em volta do
herói fica clara) e tem dois andares de 120×120. Monstros novos: Morcego das Grutas (nível 22), Mineiro Perdido
(25) e Caranguejo de Cristal (30). O 2º andar termina na arena da Serpe de Cristal.

**Correção:** o Furtar da Sombra agora só pega materiais e poções (antes podia pegar cartas e equipamentos).

## 8. Segunda classe, parte 1 (v0.6)

Requisito: nível de classe 40. A 2ª classe começa no nível de classe 1 (até 50), mantém as habilidades da 1ª
e pode aprender o resto delas. Ganha uma arma de presente ao mudar.

| 1ª classe | 2ª classe | Mestre | Teste | Habilidades |
| --- | --- | --- | --- | --- |
| Espadachim | Cavaleiro Rubro | Dama Rubra Helena | Duelo contra o Escudeiro (90 s) | Maestria do Montante, Montaria, Investida, Lâmina Giratória, Perfurar, Grito de Guerra |
| Espadachim | Guardião | Sir Bruno | Aguentar 60 s de ondas, sem poção | Maestria do Escudo, Muralha de Escudo, Arremesso de Escudo, Golpe Sagrado, Revide, Vigor Sagrado |
| Mago | Arcanjo | Arcanjo Seraphel | Derrotar 3 monstros com uma magia | Mente Ampla, Tempestade de Fogo, Nevasca, Meteoro, Amplificar, Escudo de Gelo |
| Mago | Sábio | Velho Teodoro | 3 perguntas sobre Elúria | Leitura Rápida, Silenciar, Runa Elemental, Encantar Arma, Canalizar, Dissipar |
| Patrulheiro | Caçador | Caçadora Iara | Entregar 3 Pelos e 3 Galhadas | Falcão, Ataque do Falcão, Armadilha Explosiva, Armadilha de Laço, Tiro Certeiro, Sentidos Aguçados |
| Patrulheiro | Bardo | Lírio, o Bardo | Repetir notas (4 rodadas) | Maestria Musical, Canção da Coragem, Melodia Veloz, Balada do Descanso, Flecha Sonora, Nota Dissonante |

- **Montaria e companheiro:** o Tonico, o Cavalariço (perto da ferraria) troca de graça a montaria
  (cavalo, cervo, lobo) e o companheiro (falcão, coruja, corvo). A troca muda só a aparência.
- **Canções:** só uma toca por vez e gasta SP a cada 5 s; para sozinha quando o SP acaba.
- **Armadilhas:** até 3 no chão ao mesmo tempo.
- Chefes não são atordoados nem presos, mas podem ser silenciados (param de chamar ajuda e de usar o golpe em área).

## 9. Segunda classe, parte 2 (v0.7)

| 1ª classe | 2ª classe | Mestre | Teste | Habilidades |
| --- | --- | --- | --- | --- |
| Vidente | Sacerdote | Madre Celeste | Peregrinação: tocar 4 altares (Campina, Bosque, Colinas, Caverna) | Maestria da Maça, Santuário, Aspersão Sagrada, Escudo da Fé, Exorcismo, Graça Divina |
| Vidente | Monge | Mestre Ondo | Derrotar 10 monstros sem arma | Esferas de Energia, Punho Triplo, Palma Explosiva, Passo Relâmpago, Corpo de Ferro, Meditação |
| Sombra | Lâmina Oculta | Corvo Cinzento | Derrotar 5 monstros atacados saindo do Sumir nas Sombras | Maestria do Katar, Emboscada, Arma Envenenada, Passo Fantasma, Nuvem Venenosa, Rastro Oculto |
| Sombra | Trapaceiro | Dona Mirela, a Esperta | Furtar a Bolsa do Seu Bento de um Corvo Ladrão | Mãos Leves, Roubar Moedas, Areia nos Olhos, Desarmar, Fuga Rápida, Tiro Traiçoeiro |

- **Altares:** só aparecem (no mapa e no mini-mapa) durante o teste do Sacerdote.
- **Graça Divina:** ao cair, volta com 10% a 30% do HP. Recarrega em 5 minutos.
- **Exorcismo:** dano dobrado contra monstros sombrios (Morcego das Grutas e Mineiro Perdido).
- **Esferas:** até 5, cada uma dá +3 de ataque; a Palma Explosiva gasta todas. Sentado, a Meditação cria esferas sozinha.
- **Rastro Oculto:** andar não tira mais a Lâmina Oculta do Sumir nas Sombras.
- **Areia nos Olhos** não funciona em chefes; **Desarmar** funciona.

## 10. Segunda classe, parte 3: fabricação (v0.8)

| 1ª classe | 2ª classe | Mestre | Teste | Habilidades |
| --- | --- | --- | --- | --- |
| Feirante | Forjador | Velho Gusmão | Trazer 5 Placas de Pedra e 2 Núcleos e forjar a primeira espada (sempre sai Bem-feita) | Forjar Armas, Forja Elemental, Maestria do Martelo, Golpe de Martelo, Fúria do Ferreiro, Mãos Firmes |
| Feirante | Alquimista | Dra. Valéria | Trazer 3 Mel, 3 Musgos e 2 Pós de Fada e preparar poções (ganha 2 Laranjas e 1 Azul) | Preparar Poções, Lançar Ácido, Frasco de Fogo, Planta Aliada, Potência, Revestir |

**Chance de fabricar:** 50% + 4% por nível da habilidade + DES/5 (forja) ou INT/5 (poções), até 95%. A Espada de
Alquimia dá +5% no preparo. Se falhar, os materiais se perdem.

| Arma forjada | Materiais | Nível da habilidade |
| --- | --- | --- |
| Adaga de Ferrão | 6 Ferrões, 2 Cascas de Besouro | 1 |
| Espada de Pedra | 5 Placas de Pedra, 1 Núcleo | 1 |
| Arco de Teia | 6 Teias, 3 Galhadas | 3 |
| Maça de Musgo | 6 Musgos, 2 Placas de Pedra | 3 |
| Machado de Âmbar | 4 Âmbar Bruto, 3 Galhos Secos, 2 Núcleos | 5 |
| Cajado de Cristal Puro | 4 Fragmentos de Cristal, 2 Pós de Fada | 7 |

- **Forja Elemental** (+1 material): Fogo (Âmbar Bruto, +10% de dano), Gelo (Fragmento de Cristal, 5% de congelar), Raio (Pó de Fada, +5% de velocidade de ataque).
- **Bem-feita:** 10% de chance; +15% de ataque e o nome de quem forjou.

| Poção | Materiais | Nível da habilidade |
| --- | --- | --- |
| Poção Vermelha | 2 Cenouras | 1 |
| Poção Laranja | 2 Mel, 1 Musgo | 2 |
| Poção Azul | 2 Pós de Fada, 1 Musgo | 4 |
| Poção Branca (400 HP) | 2 Mel, 2 Esporos, 1 Asa de Morcego | 6 |
| Elixir Âmbar (+20 de ataque por 3 min) | 2 Âmbar Bruto, 1 Candeia Apagada | 8 |

## 12. Missões e a história "O Coração de Elúria" (v0.9 e v0.10)

**Premissa:** os fundadores de Valdora selaram um cristal enorme, o Coração de Elúria, debaixo das
Colinas. O selo está rachando e lascas escapam: os monstros que tocam nelas crescem e ficam bravos
(é por isso que existem os chefes). Alguém misterioso, o Colecionador, está juntando as lascas.

| Capítulo | Nível | Passos | Prêmio |
| --- | --- | --- | --- |
| Prólogo | 1–5 | 5 Gosminhas (Lia) → uma deixa cair a Pedrinha Brilhante → levar à Irmã Clara | Poções, Primeiros Socorros, Pingente Rachado |
| 1 | 5–10 | Virar 1ª classe → falar com o seu mestre | 2 Pedras de Refino |
| 2 | 10–15 | Falar com o Fazendeiro Joca → derrotar o Rei Gosma | 1ª Lasca do Coração, 2000 moedas |
| 3 | 15–22 | Velho Teodoro conta a lenda → Tábua Antiga no Bosque → Rainha Vespa | 2ª Lasca, 4000 moedas |
| 4 (v0.10) | 22–30 | Velho Gusmão → Carta do Colecionador (Saqueadores) → Colosso de Âmbar | 3ª Lasca, Lanterna de Cristal |
| 5 (v0.10) | 30–35 | Diário do Mineiro (Caverna, 1º andar) → nível de base 35 → 4 Pedaços de Mapa (Mineiros) | XP |
| 6 (v0.10) | 35–40+ | Serpe de Cristal → refazer o selo no Coração → festa com o Teodoro | Título "Herói de Elúria", Amuleto do Eco, 20000 moedas |

**Decisões da v0.10:** o título fica só "Herói de Elúria" (pode mudar nas expansões); o Colecionador
aparece só em cartas e bilhetes; o Capítulo 5 pede nível de base 35, não 2ª classe; o final avisa
que a história continua numa expansão. Tipos novos de missão: `drop` (item que cai de um monstro
só durante a missão) e `nivel` (chegar a um nível de base).

**Regras:**
- Uma missão da história por vez, sempre no topo do Diário e seguida no mini-mapa (se você não escolher outra).
- O nível recomendado aparece no Diário; nada é bloqueado.
- Chefes só contam se a missão do chefe já estiver ativa.
- Até 5 missões comuns ao mesmo tempo; a da história não conta. Missões comuns podem ser abandonadas.
- Marcadores: `!` missão nova, `?` pronta para entregar, `…` em andamento. Uma missão aparece
  para quem está no máximo 6 níveis abaixo do recomendado.

**Missões dos moradores (uma vez cada):**

| Missão | Quem | Tarefa | Recompensa |
| --- | --- | --- | --- |
| Estoque de Mel | Seu Bento | 5 Mel | 600 moedas + 5% de desconto na loja dele |
| Remédio do Bosque | Irmã Clara | 4 Musgos e 2 Pós de Fada | 5 Poções Laranja |
| Carvão e Pedra | Brígida | 6 Placas de Pedra | 3 Pedras de Refino |
| Praga de Lebres | Fazendeiro Joca | 12 Lebrinhas | 800 moedas + Chapéu de Palha +3 |
| Mapa da Região | Fazendeiro Joca | Visitar os 3 mirantes | Botas do Andarilho (+10% de velocidade) |
| Toquinhos Teimosos | Lenhador Tião | 6 Toquinhos | Machadinha do Lenhador |
| Saqueadores na Estrada | Guarda do portão oeste | 10 Saqueadores | 3000 moedas + Bandana do Guarda |
| Carta para a Fazenda | Tonico | Levar uma carta ao Joca | 300 moedas |

**Mural de Valdora:** 3 pedidos sorteados entre os monstros perto do seu nível (caçar 8 a 15, ou
trazer 4 a 7 materiais). Ao entregar um, entra outro no lugar.

**Save v7:** `p.miss = { ativas, feitas, historia, mural, seq, rastro }`. Saves antigos começam no
Prólogo; quem já tinha terminado a missão da Lia recebe a Pedrinha e vai direto para a Irmã Clara.

## 13. Serviços das Guardiãs (v0.11)

- Guardiã Nina (Valdora, praça) e Guardiã Tânia (Colinas, perto da entrada da Caverna).
- Baú: 100 espaços (cada tipo de item ou peça ocupa 1), 30 moedas por abertura. Não guarda peças vestidas nem itens de missão.
- Teleporte só para mapas já visitados a pé (`p.visitados`). Preços: Valdora/Campina 100, Bosque/Colinas 200, Caverna 400.
- Ponto de retorno (`p.retorno`): onde o herói revive e para onde a Pena de Retorno leva. Sem ponto salvo, é a praça de Valdora.
- No lugar da "Asa da Volta" planejada, a Pena de Retorno, que já existia, passou a usar o ponto de retorno.

## 14. Bichinhos de estimação (v0.12)

| Bichinho | Item de domar (Dona Florinda) | Comida | Bônus (Amigo; Leal = dobro) |
| --- | --- | --- | --- |
| Gosminha | Biscoito de Gosma: 5 Gosmas + 100 | Geleia | +40 HP |
| Lebrinha | Cenoura Dourada: 5 Cenouras + 5 Chifres + 200 | Cenoura | +3% de velocidade |
| Cogumelo | Regador Mágico: 5 Esporos + 300 | Água Fresca | +2 VIT |
| Vespinha | Pote de Néctar: 5 Ferrões + 2 Mel + 600 | Mel | +5 de precisão |
| Lobo | Osso Suculento: 5 Pelos de Lobo + 1000 | Carne Assada | +3 de ataque, +1% de crítico |
| Fada | Flor Cintilante: 4 Pós de Fada + 2 Musgos + 1500 | Torrão de Açúcar | +20 SP, +2 INT |

- Chance de domar: 20% com vida cheia até 70% quase sem vida. O item se gasta mesmo se falhar. Chefes não.
- Fome de 100 a 0 em ~50 min de jogo, só com o jogo aberto e o bichinho solto.
- Intimidade 0–1000: Arisco (0), Tímido (100), Normal (250, início), Amigo (600), Leal (900).
- Comer com fome < 25: +50 · < 75: +30 · 75–90: +5 · cheio (> 90): −50. Bem alimentado (fome ≥ 50): +2 por minuto.
- Fome em 0: −10 de intimidade por minuto, com avisos. Intimidade 0: foge para sempre.
- Save: `p.pet` (solto) e `p.ovos` (guardados, cada um com nome, fome e intimidade).

## 15. Ajudantes (v0.13)

| Nível do ajudante | Nível do herói | Preço |
| --- | --- | --- |
| 10 | 5 | 1000 |
| 25 | 20 | 5000 |
| 40 | 35 | 15000 |

| Ajudante | Papel | Habilidades |
| --- | --- | --- |
| Bruto (Espadachim) | Luta de perto, segura os monstros | Provocar a cada 12 s (os monstros perto atacam ele); Golpe Giratório no nível 25+ |
| Lina (Arqueira) | Ataca de longe (alcance 5) | Flecha Dupla; Chuva de Flechas no nível 25+ |
| Irmã Rosa (Curandeira) | Cura e reforço | Cura 40 + 8×nível quando o HP do herói < 60%; Bênção (+3 FOR/INT/DES, 2 min); Proteção (+8 def) no nível 40 |

- Contrato de 30 minutos, com aviso aos 3 minutos do fim. Só renova voltando ao Capitão Duarte.
- Recupera 1% da vida por segundo. Se cair, o contrato termina.
- Segue o herói entre mapas e fica salvo em `p.aj = {tipo, nivel, hp, resta}`.

## 16. Chapéus e visual (v0.14)

Seu Abílio, o Chapeleiro (Valdora, (70,64)) faz tudo com materiais de monstros e moedas.

| Chapéu | Materiais | Bônus | Nível |
| --- | --- | --- | --- |
| Touca de Gosminha | 20 Gosmas + 300 | +60 HP | 1 |
| Orelhas de Lebre | 10 Chifres + 5 Cenouras + 300 | +1 AGI | 1 |
| Chapéu de Cogumelo | 15 Esporos + 500 | +2 VIT | 5 |
| Antenas de Vespa | 10 Ferrões + 2 Mel + 800 | +5 precisão | 8 |
| Capuz de Lobo | 15 Pelos de Lobo + 1500 | +3 ataque | 10 |
| Coroa de Flores | 5 Musgos + 3 Pós de Fada + 1200 | +2 SOR | 10 |
| Laço Grande | 8 Teias + 1500 | +3 esquiva | 12 |
| Chapéu Estrelado (mago, vidente) | 8 Pós de Fada + 2500 | +2 INT, +20 SP | 12 |
| Chapéu de Aventureiro | 5 Penas Negras + 5 Cascas + 2000 | +2 DES | 15 |
| Cartola | 5 Teias + 3 Penas Negras + 2500 | +30 SP | 15 |
| Elmo de Chifres (espadachim, feirante, patrulheiro) | 3 Galhadas + 5 Placas + 3000 | +2 FOR, def 2 | 18 |
| Chapéu de Festa | 5% de chance em cada chefe | +1 em todos os atributos | 10 |

| Enfeite de rosto | Materiais | Bônus | Nível |
| --- | --- | --- | --- |
| Bigode Falso | 3 Pelos + 5 Gosmas + 400 | +1 SOR | 1 |
| Óculos Redondos | 5 Cascas + 600 | +1 INT | 1 |
| Tapa-olho | 5 Pelos + 800 | +2% crítico | 10 |
| Óculos Escuros | 5 Cascas + 1 Pena Negra + 900 | +1 DES | 5 |
| Lenço de Bandido | 3 Teias + 700 | +1 AGI | 8 |
| Máscara de Baile | 2 Penas Negras + 2 Pós de Fada + 1500 | +2 esquiva | 12 |

- Espaço novo `rosto` em `G.SLOTS` (entre Chapéu e Armadura).
- Tintura: 8 cores, 1000 moedas; a prova (`G.provaTinta`) não vai para o save e some ao fechar o diálogo. Voltar à cor original é grátis.
- "Esconder chapéu" (`p.semChapeu`): mostra o chapéu padrão da classe, mas o bônus continua.
- O desenho do herói ganhou 12 px acima da cabeça para os chapéus altos (`G.TOPO_HEROI`, `G.origemHeroi`).
- Save v8: `p.tinta`, `p.semChapeu`, `p.equipado.rosto`.

## 17. Conquistas e títulos (v0.15)

- 39 conquistas (660 pontos) em `G.CONQUISTAS`: cada uma tem `prog(p) → [atual, meta]`, pontos, título opcional e se é secreta.
- Contadores em `p.conq.cont`: abates (total e por monstro), Mural, tempo de jogo, teleporte, queda, carta, fabricar, chapéu, tinta.
- `G.Conq.checar` roda a cada segundo e depois de cada evento; o que é estado (nível, mapas, moedas, refino, bichinho) conta também para saves antigos.
- Chefes contam pelo contador novo ou por `p.chefes` (quem já derrotou antes da v0.15).

| Título | Conquista | Bônus |
| --- | --- | --- |
| Caçador / Caçador Veterano / Lenda da Caça | 100 / 1.000 / 5.000 monstros | +3 prec / +4 atk / +6 atk +5 prec |
| Caçador de Gosmas | 200 Gosminhas | +50 HP |
| Pé de Lebre (secreta) | 100 Lebrinhas | +2% velocidade |
| Caçador de Lobos | 100 Lobos | +1 AGI, +2 atk |
| Pega-Ladrão | 50 Corvos | +4 esquiva |
| Guarda das Colinas | 30 Saqueadores | +2 def |
| Matador de Reis | os 4 chefes | +2 FOR, +5 atk |
| Rei das Gosmas (secreta) | Rei Gosma 10 vezes | +1 VIT, +80 HP |
| Aventureiro Experiente / Mestre Aventureiro | nível 50 / 60 | +100 HP / +150 HP +30 SP |
| Mestre do Ofício | nível de classe 50 na 2ª classe | +40 SP |
| Incansável (secreta) | 5 horas de jogo | +20 SP |
| Andarilho | todos os mapas | +3% velocidade |
| Herói de Elúria | terminar a história | +1 em tudo |
| Prestativo | 10 pedidos do Mural | +2 SOR |
| Amigo de Valdora | todas as missões dos moradores | +2 VIT |
| Mão Firme | refino +7 | +2 DES |
| Chapeleiro Nato | 10 chapéus diferentes | +1 SOR, +2 esquiva |
| Amigo dos Bichos | bichinho Leal | +60 HP, +15 SP |
| Milionário (secreta) | 100.000 moedas | +3 SOR |
| Teimoso (secreta) | cair a primeira vez | +1 VIT, +30 HP |

Prêmios: 50 (1.000 moedas + 10 Poções Laranja) · 100 (3.000 + 3 Pedras de Refino + 5 Penas de Retorno) · 200 (5.000 + 10 Poções Azuis) · 300 (8.000 + 5 Pedras) · 400 (15.000 + 20 Laranjas + 10 Azuis) · 500 (25.000 + Coroa do Conquistador: def 3, +2 em tudo, +100 HP, 1 encaixe).

Save v9: `p.conq = { feitas, cont, premios, novas }`; o título continua em `p.titulo`.

## 18. Dia e noite e eventos (v0.16)

- **Relógio:** segue a hora do celular. Fases: amanhecer 6h–7h, dia 7h–17h, entardecer 17h–18h, noite 18h–6h.
  À noite a tela fica levemente escura (camada azul com o centro mais claro) e 34 lanternas de Valdora brilham.
- **Noite sem bônus de XP** (decisão sua).
- **Monstros noturnos** (só aparecem à noite, somem ao amanhecer, cada um com carta):

| Monstro | Nível | Onde | Observação |
|---|---|---|---|
| Vagalume | 4 | Campina | deixa Luz de Vagalume |
| Lobo da Lua | 9 | Campina | deixa Pelo Prateado |
| Coruja Sombria | 13 | Bosque | deixa Pena de Coruja |
| Espantalho Assombrado | 19 | Colinas | deixa mais lento; Palha Encantada |

- **Chapéus da noite:** Capuz de Coruja, Chapéu de Espantalho, Tiara Estelar (com Pó de Estrela).
- **Eventos:** a cada 30 minutos do relógio (:00 e :30), um sorteado:

| Evento | Duração | Regra | Prêmio |
|---|---|---|---|
| Invasão de Monstros | 5 min | derrotar 30 na Campina | 3.000 moedas + 10 Poções Laranja |
| Gosminha Dourada | 10 min | achar e derrotar (ela foge) | 5.000 moedas |
| Mercador Viajante | 10 min | só de dia, em Valdora | loja especial |
| Chuva de Estrelas | 6 min | só à noite, Campina ou Colinas | Pó de Estrela no chão |
| Hora Dourada | 10 min | todo lugar | XP ×1,5 |

- **Conquistas novas:** Coruja da Noite (50 noturnos, título +3 esquiva +3 precisão), Sempre Presente
  (10 eventos, título +1 SOR +50 HP), Ouro Puro (secreta, Gosminha Dourada).
- Save continua v9 (contagens novas em `p.conq.cont.noturnos` e `p.conq.cont.eventos`).

## 19. Renascimento e Ruínas Celestes (v0.17)

- **Ruínas Celestes** (160×160), ao sul de Valdora: a estrada do sul abriu, com portal que pede **nível de base 45**.
  Praças antigas com colunas, muralhas caídas e a arena do chefe no norte.

| Monstro | Nível | HP | Observação | Material |
|---|---|---|---|---|
| Sentinela de Pedra | 45 | 2.400 | empurra | Pedra Celeste |
| Harpia Celeste | 50 | 2.200 | voa, chama ajuda | Pena de Harpia |
| Golem Rúnico | 55 | 4.200 | golpe em área | Runa Antiga |
| Espectro Antigo | 60 | 3.400 | voa, deixa lento | Essência Espectral |
| Quimera Alada | 65 | 5.200 | chama ajuda | Juba de Quimera |
| Cavaleiro Caído | 70 | 6.400 | agressivo | Fragmento de Armadura |
| **Titã da Fonte** (chefe) | 75 | 70.000 | invoca Sentinelas, "Fúria da Fonte" | Lágrima da Fonte (100%), Coroa Celeste (12%) |

- **Renascimento** (Anciã Selene, na praça, ao sul da fonte): 2ª classe com nível de base 60, classe 50 e a Lágrima da Fonte.
  Volta a Aprendiz Renascido nível 1 com 100 pontos de atributo, +25% de HP e SP para sempre, ★ no nome e brilho dourado.
  Mantém todo o resto; níveis, atributos e habilidades recomeçam. Peças de nível alto vão para a mochila.
- **Caminho:** Aprendiz Renascido → a mesma 1ª classe (só o mestre dela aceita) → nível de classe 40 →
  teste da Selene (3 Núcleos de Pedra, 3 Asas de Morcego, 3 Fragmentos de Cristal) → classe transcendente.
- **Transcendente:** nível de classe até 70, pode usar pontos nas habilidades da 1ª e da 2ª classe e em 3 novas.
  Ganha da Selene uma arma do nível 60 (também vendida na Brígida).

| Transcendente | Vem de | Habilidades novas | Arma |
|---|---|---|---|
| Lorde Rubro | Cavaleiro Rubro | Investida Rubra, Fúria do Lorde, Lança Espiral | Montante Rubro |
| Baluarte Sagrado | Guardião | Escudo Refletor, Aura Protetora, Julgamento | Égide Sagrada |
| Arquimago Celeste | Arcanjo | Chuva de Cometas, Zero Absoluto, Mente Celestial | Cetro Celeste |
| Erudito Arcano | Sábio | Duplo Feitiço, Campo Elemental, Absorver Magia | Tomo Arcano |
| Falcoeiro Real | Caçador | Ataque Real, Flecha Perfurante, Olho de Águia | Arco Real |
| Menestrel | Bardo | Canção da Bravura, Acorde Atordoante, Melodia Curativa | Arco Melódico |

- Os nomes "Meteoro", "Tiro Certeiro" e "Amplificar" do plano já existiam (Arcanjo e Caçador), então viraram
  "Chuva de Cometas", "Flecha Perfurante" e "Mente Celestial".
- Save v10: `p.renasc = { de, base, quando }`.

## 20. Renascimento, parte 2 (v0.18)

| Transcendente | Vem de | Habilidades novas | Arma |
|---|---|---|---|
| Sumo Sacerdote | Sacerdote | Milagre, Hino Sagrado, Cruz Sagrada | Maça da Aurora |
| Mestre Asceta | Monge | Punho Final, Esferas Celestes, Chuva de Golpes | Manoplas Celestes |
| Lâmina Fantasma | Lâmina Oculta | Corte Sônico, Veneno Mortal, Ataque das Sombras | Katar Fantasma |
| Vigarista Mestre | Trapaceiro | Chuva de Moedas, Golpe de Sorte, Mestre dos Disfarces | Arco da Fortuna |
| Mestre Forjador | Forjador | Forja Mestra, Martelo Sísmico, Fogo da Forja | Martelo Mestre |
| Grão-Alquimista | Alquimista | Bomba Ácida, Poção Suprema, Transmutação | Espada Filosofal |

- **Milagre:** ao cair, levanta com 30% + 14% por nível do HP e todo o SP. Recarga de 5 minutos, separada da Graça Divina.
- **Esferas Celestes:** +2 no máximo de esferas e 1 esfera a cada 12 − 2×nível segundos.
- **Mestre dos Disfarces:** monstros agressivos não percebem o herói; cai no primeiro ataque.
- **Forja Mestra:** +2% de chance de forja, +4% de Bem-feita e 4% de +1 encaixe por nível (campo `encExtra` na peça).
- **Transmutação:** 10 materiais iguais com preço ≥ 1.000 (não usáveis, não cartas) → 1 Pedra de Refino (6% por nível de sair 2).
- **Poção Suprema:** receita do laboratório que pede a habilidade (1 Juba de Quimera, 1 Essência Espectral, 3 Mel).
- **Conquistas novas:** Segunda Vida, Transcendente, Ápice, Céu Limpo, Quebra-Titã, Lágrima de Ouro (secreta). Total 48 / 880 pontos.

## 21. Capítulo 7 e missões das Ruínas (v0.18.1)

| Missão | Quem dá | Tipo | Nível |
|---|---|---|---|
| Rumores do Sul | (história, depois do Cap. 6) | falar com o Explorador Ravi | 45 |
| Pedras que Lembram | Ravi | explorar Altar Quebrado, Estátua sem Rosto, Mural de Pedra | 47 |
| O Brasão do Cavaleiro | Ravi | item de monstro (Cavaleiro Caído, 20%) | 58 |
| Runas para Decifrar | Ravi → Selene | coletar 5 Runas Antigas | 58 |
| A Fúria do Titã | Selene | chefe (Titã da Fonte; deixa o Segundo Bilhete) | 70 |
| Limpar a Entrada | Ravi | 15 Sentinelas de Pedra | 45 |
| Assombração no Acampamento | Ravi | 12 Espectros Antigos | 58 |
| Suprimentos | Ravi | 5 Penas de Harpia, 3 Jubas de Quimera | 62 |

- Prêmios únicos: Coroa de Penas Celestes (fim do capítulo) e Amuleto da Fonte (última missão do Ravi).
- História: os Cavaleiros Caídos eram os guardiões da Fonte, corrompidos pelo pedaço do Coração. O Colecionador
  derramou o pedaço na Fonte para lhe dar uma segunda vida, e foi para além do **Mar de Névoa** (gancho da expansão).
- Acampamento na entrada das Ruínas: barraca, fogueira e caixote.
- Conquista "Segredos das Ruínas" (as 8 missões): título «Explorador Celeste» (+2 AGI, +2 DES).

## 22. Equilíbrio (v0.19)

- **Análise antes:** ~6 monstros do próprio nível por nível em qualquer fase (≈1 min/nível; 1→60 em ~1h30 de caça);
  nenhum monstro comum entre os níveis 30 e 45; Ruínas mais fáceis que a Caverna; armaduras na loja só até o nível 12;
  poções fracas para níveis altos; armas boas baratas.
- **Experiência:** `xpBase` e `xpClasse` multiplicadas por `1 + max(0, nível − 10) × 0,08`.
  Fica ≈1 min/nível no começo, 3 no nível 30, 6 no 45 e 8–9 no 70.
- **Monstros novos (Caverna, 2º andar):**

| Monstro | Nível | HP | Observação | Material |
|---|---|---|---|---|
| Morcego de Âmbar | 33 | 1.300 | voa, agressivo | Presa de Âmbar |
| Escorpião de Cristal | 37 | 1.800 | veneno (25%: 5 picadas de 10% do golpe + 2% do HP máximo) | Ferrão de Cristal |
| Guardião Mineral | 41 | 2.800 | golpe em área, lento | Núcleo Mineral |

- **Ruínas:** ataque dos 6 monstros comuns × 1,2.
- **Armaduras na Brígida:** Explorador (nível 25: def 10/4/5/3) e Celeste (nível 45: def 15/6/8/5).
- **Preços:** armas e escudos do nível 30 × 1,5; do nível 60 × 2; Pedra de Refino 400; Poção Branca no Bento.

## 23. Interface no celular (v0.19.1)

- Revisão automática em 4 tamanhos (iPhone SE 320×568, iPhone 13 390×664, Pixel 7 412×839, iPhone 13 deitado 750×342):
  textos que vazam, quadros do HUD que se cruzam e janelas maiores que a tela.
- `ui.layout()` (a cada 200 ms e quando abre/fecha conversa, janela ou aviso) empilha as colunas do topo:
  esquerda = status → aviso de conquista → efeitos; direita = mini-mapa → alvo → missão → evento.
- Causa do registro estreito: as mensagens usavam as classes `item`/`nivel`, e `.item` é a grade da mochila.
- Registro: até 3 mensagens, 5 s; no celular deitado fica ao lado dos botões, com até 2 mensagens.
- Textos sobre o herói: `efeitoNivel` empilha (28 px por aviso) acima dos números; palavras de estado sobem 20 px se já há outra no ar.

## 24. Opções (v0.19.2)

- `G.opcoes = { volume, mudo, letra }` em `localStorage['eluria-opcoes']`, separado do personagem (`eluria-save-v1`).
- Volume: todos os sons passam por um ganho geral (`saida()` em ui.js), com valor `G.volume()` (0 quando mudo).
- Letra: todo `font-size` do CSS é `calc(Npx * var(--f))`; `--f` = 0,88 (pequena), 1 (normal) ou 1,15 (grande),
  pela classe `letra-p`/`letra-g` no `<html>`. Os textos do mapa (Phaser) não mudam.
- Exportar: baixa o JSON do personagem (`eluria-<nome>-<data>.json`). Importar: `G.lerArquivoSave` confere nome,
  atributos, nível e versão 1–10; confirma; grava; `G.importando` impede que o personagem atual seja salvo por cima; recarrega.

## 25. Auditoria (v0.19.3)

**Como foi feita.** Os scripts ficam fora do jogo, no ambiente de testes.
- ESLint 9 rodou em todos os arquivos.
- Conferência de referências: todo `G.X` lido existe, e também os métodos da cena e os membros dos objetos.
- Conferência dos dados: drops, receitas, preços (compra × venda × fabricação), lojas, cartas, mapas, portais, NPCs e pontos.
- O desenho de todas as armas, chapéus e rostos foi revisado.
- Textos: acentos, palavras repetidas, espaços e ortografia.

**Robôs com Playwright.**
- Portais: os 12, andando de verdade.
- NPCs: 3 perfis (começo, meio e fim), 829 caminhos de conversa.
- Habilidades: 317 usos nas 31 classes.
- Itens: usar, equipar e tirar 108 peças, refinar até o máximo (e quebrar), encaixar 36 cartas, fabricar e comprar/vender.
- História completa (21 missões, entregas com o NPC certo) e extras (13 missões e o Mural).
- Lutas: 5 chefes com guardas, morte e volta, os 3 ajudantes, os 5 eventos e a noite.
- "Macaco": 264 toques em 11 janelas.
- Toque no iPhone 13 e no SE, de pé e deitado.
- Saves: v1 a v10 e 9 arquivos estragados.
- Lentidão: 6 minutos de luta automática e 16 trocas de mapa, medindo memória, objetos, tweens, timers e texturas.

**Erros consertados.**
1. Dois desenhos chamados `brilho`: o segundo (lanternas, v0.16) apagava o branco e tingia de laranja todos os
   brilhos coloridos. As lanternas agora usam `brilhoQuente`.
2. Poção Vermelha: 2 Cenouras (24 na loja) viravam uma poção vendida por 25–30. A receita agora pede `{ cenoura: 2, gosma: 1 }`.
3. Elmo: a cor era fixa, então o Elmo Celeste saía igual ao Capacete. Agora usa `corChapeu` da peça.
4. Viajantes do teste do Vidente: `falar()` com `p.teste` nulo dava erro. Agora eles se despedem.
5. Resumo do Capítulo 6 apontava para "uma próxima expansão", mas agora aponta para as Ruínas Celestes.
6. Save com id desconhecido: uma peça desconhecida quebrava `G.bonusEquip` na criação da cena (tela preta), e uma
   missão desconhecida quebrava `ui.atualizarRastro` em toda atualização.
   - Novo `G.limparSave(p)`, no fim de `G.carregar`, tira o que não existe: peças, cartas, elementos, itens (mochila e baú),
     habilidades, atalhos, missões e pedidos do Mural, bichinho e ovos, ajudante, montaria, companheiro e teste de classe.
   - Peça com número repetido ganha um novo. Peça no lugar errado sai do lugar.
   - Números estragados voltam ao padrão (vida e SP vazios contam como cheios).
   - História perdida volta ao primeiro capítulo não feito.
   - Um personagem bom volta idêntico, conferido nas 31 classes com tudo equipado.
7. `G.carregar(texto)` aceita um texto, e `G.lerArquivoSave` usa isso para só aceitar arquivos que abrem.
8. Código morto: duas variáveis sem uso.

**Conferido.**
- Nenhuma das 22 versões antigas teve id de item, peça, missão ou habilidade trocado ou removido.
- Memória estável: 33–34 MB em 6 minutos de luta, texturas fixas e monstros em ~140 no mapa.

**Para decidir (equilíbrio e gosto, não são erros), com o que foi decidido.**
- Transmutação: 10 materiais (≥ 5.000 moedas na venda) viravam 1–2 Pedras de Refino, que a Brígida vende por 400.
  → Agora viram a Pedra Encantada (v0.19.4, seção 26).
- Conjuração: qualquer golpe que tira vida interrompe a magia (como no clássico). → Fica assim.
- Titã: no teste de 25 s só com ataque normal (nível 99, arma +10), os outros 4 chefes caíram e o Titã ficou com 49% da vida.
  → Fica assim: é o chefe mais forte.

## 26. Pasta de assets e Pedra Encantada (v0.19.4)

**Pasta `assets/`.**
- `jogo/` (tamanho do jogo, 2 pixels por unidade) e `4x/` (8 pixels por unidade): 363 imagens em 13 pastas.
  - As pastas são monstros, chefes, npcs, objetos, ajudantes, companheiros, cenario, predios, chao, efeitos, itens, cartas e equipamentos.
- `referencia/` (só 4×): os 31 visuais de classe, 28 chapéus, 6 rostos e 3 montarias no herói.
  - O herói é composto em camadas por `G.texturaHeroi`, então não é trocado.
- `catalogo/`: 17 folhas com todas as imagens de cada pasta.
- `LISTA.md`: arquivo, nome, tamanho no jogo, tamanho 4× e pés (a origem vertical que o jogo usa).
- `LEIA-ME.md`: passo a passo em português.
- `assets/exportar.js` (Node + Playwright) gera tudo de novo a partir de `G.arte`, sempre com o desenho original.
  - Não mexe em `novas/`, `trocas.js` nem no LEIA-ME.

**`G.arte` (texturas.js).**
- `lista()`: chave, tamanho e tipo (desenho, prédio ou chão) de cada desenho.
- `desenhar(chave, escala)`: um canvas com o desenho original, sem as trocas.
- `boneco(opções, escala, montaria)`: o herói com chapéu, rosto ou montaria.
- `G.OBJ` expõe a tabela de origens do cenário (jogo.js).

**Troca automática.**
- `assets/trocas.js` define `window.ELURIA_TROCAS` (caminhos a partir de `assets/`). O nome do arquivo sem `.png` é a chave do desenho.
- `G.carregarTrocas()` roda antes de `iniciar()`, junto com as fontes, com limite de 10 s.
  - Cada imagem passa por um teste de leitura (`getImageData`).
  - Se a imagem vier "suja" (moldura protegida, origem `null`), tenta de novo com `crossOrigin = 'anonymous'`, que funciona se o servidor liberar.
  - Aberto direto do arquivo, a troca é ignorada com aviso e o jogo segue.
- Na criação das texturas, `tela()` e os quadros do chão usam a imagem trocada, esticada para o tamanho original.
  - O chão continua recortado no losango; o prédio continua cortado em tiras.
  - Os ícones da interface (`G.icone`, desde a v0.20.3) desenham a imagem trocada no tamanho do ícone, então também
    mudam. A carta mostra a textura do monstro: trocar o monstro troca também o retrato na carta.
- Avisos (`G.trocasFalhas`): imagem não encontrada, o navegador não deixa usar a imagem, nome que não é de nenhum desenho
  e `trocas.js` que não foi lido (sumiu ou tem erro de digitação).
  - Vão para o console e, ao começar a jogar, para o registro de mensagens: no celular não há console.

**Encaixe (`assets/preparar.js`, Node + Playwright).** Para imagens melhoradas fora do jogo, como as de uma IA.
- Entrada: `assets/entrada/<chave>.png|jpg|webp`. Nome de herói, chapéu, rosto ou montaria é recusado, e nome desconhecido também.
- Fundo: só se a borda da imagem for toda opaca.
  - Preenchimento a partir da borda com a cor média dos 4 cantos (tolerância 40 por canal).
  - O contorno fica com alfa proporcional à distância da cor até 110.
- Encaixe: a caixa do que aparece (alfa > 16) vai para dentro da caixa do desenho original (`G.arte.desenhar(chave, 8)`), sem esticar.
  - Fica centralizada na horizontal, com a base na base do original.
  - Efeitos e ícones (itens, cartas, equipamentos) ficam no meio.
  - Chão: a imagem inteira vira o quadro de 68×36.
- Saída: `assets/novas/<chave>.png` em 4×.
  - A linha entra em `trocas.js` logo depois do `[`, que é sempre um lugar válido.
  - Uma linha que já existe não se repete.
- `assets/comparar.png` (no `.gitignore`) mostra original e nova lado a lado, com o chão recortado no losango.

**Gemini (`assets/melhorar.js`).** Pede a versão melhorada de cada desenho à API do Gemini (`generateContent` com imagem).
- Chave: `GEMINI_API_KEY` no computador. No ambiente do Claude, ela é um segredo de rede do ambiente e o proxy põe sozinho no cabeçalho `x-goog-api-key`.
- Modelo: o "flash image" mais novo que não seja prévia, entre os que a chave lista. `--modelo=` troca.
- Entrada:
  - o desenho original com o lado maior perto de 900 px;
  - margem de 18% em fundo branco;
  - completado até a proporção aceita mais próxima (`imageConfig.aspectRatio`). Se o modelo recusar a proporção, pede de novo sem ela.
- Pedido em inglês:
  - mesma figura, pose, silhueta, proporções, direção e cores;
  - o mesmo estilo (contorno marrom-escuro grosso, sombreado suave), com mais luz, textura e detalhe;
  - fundo branco liso, sem chão nem sombra.
  - Uma dica por tipo (personagem, ícone, prédio, cenário, efeito) e o nome do jogo quando existe.
  - O chão pede uma textura sem emendas que ocupe a imagem toda.
- Saída: `assets/entrada/<chave>.png|jpg|webp`, para o `preparar.js`.
- Testado com um Gemini falso que devolve a imagem recebida: depois do `preparar.js` a imagem volta igual ao original (diferença de cor ≤ 2,2).

**Pedra Encantada (`pedraEncantada`).**
- A Transmutação (Grão-Alquimista) faz 1 Pedra Encantada com 10 materiais iguais, e `lv × 6`% de chance de sair 2.
  - A própria pedra não entra na lista de materiais.
- No refino, a escolha "Pedra de Refino / Pedra Encantada" só aparece quando o herói tem uma Encantada.
  - Com ela, não há confirmação de risco.
  - Se falhar, a pedra e as moedas são gastas, mas a peça não quebra e o refino não muda.
  - Nos refinos garantidos (100%), usa a Pedra de Refino comum se o herói tiver, para não gastar a Encantada à toa.
    A linha de cada peça diz qual pedra vai ser gasta.
- O nome não é "Pedra Celeste" porque esse id já é um material das Ruínas (v0.17).

## 11. Decisões já tomadas (histórico) ❓

> Na v0.2 valeram os padrões deste documento: Elúria, Valdora e cidade de 140×140.
> Os itens 3 a 6 ainda precisam de resposta antes da v0.3.

1. **Nome do mundo e da capital:** ficam "Elúria" e "Valdora", ou você tem outros?
2. **Tamanho da cidade:** 140×140 (menor que os campos), ou 200×200 também?
3. **As duas classes que eu propus:** "Sombra" e "Feirante" estão bons, ou prefere outros nomes ou ideias?
4. **Teste para mudar de classe:** os testes curtos da seção 4.3, ou mudança direta só falando com o mestre?
5. **Dinheiro e loja:** entram na v0.3 (o Feirante e a Pechincha precisam deles), ou ficam para a v0.4?
6. **Monstros e mapas:** quer mudar, tirar ou acrescentar algum monstro ou campo das tabelas da seção 3?

## 27. Arte caprichada no código (v0.20)

Os desenhos continuam feitos por código (Canvas 2D), no mesmo estilo: contorno marrom-escuro grosso e cores de
desenho animado. O que muda é a luz, a sombra e os detalhes.

**Regras para todos os desenhos.**
- A luz vem do alto, à esquerda: o lado de cima e o da esquerda ficam mais claros, o de baixo e o da direita, mais escuros.
- Mesmo tamanho, mesma silhueta e pés no mesmo lugar. Só a aparência muda; as trocas da pasta `assets` continuam valendo.
- Detalhe com pelo menos 1 unidade. No celular, 1 unidade é quase 1 ponto da tela, e detalhe menor some.
- A sombra no chão continua sendo a do jogo (a mancha embaixo de monstros e objetos). Só os prédios têm sombra própria.

**Ferramentas novas em `js/texturas.js`.**
- `mistura(a, b, t)`, `clareia(cor, t)` (puxa para um branco quente) e `sombreia(cor, t)` (puxa para um roxo escuro).
- `radial(c, x, y, r, paradas)`: gradiente redondo.
- `dentro(c, caminho, fn)`: pinta só dentro da forma (luz, sombra e textura recortadas nela).
- `contorno(c, caminho, lw)`: o contorno vai por último, por cima da luz e da sombra.
- `borda(c, caminho, dx, dy, cor, lw)`: luz de borda (a forma deslocada, riscada por dentro dela).
- `nuvem(c, x, y, r, n, fase)`: círculo com bolinhas na borda, para folhagem.

**Primeiro teste: 5 desenhos**, mais as variantes que usam o mesmo código.
- Gosminha (`gosma()`): brilho, bolhas, sombra embaixo, luz de borda, bochechas e boca aberta com língua.
  Vale também para a Gosma Âmbar, a Gosminha Dourada e o Rei Gosma.
- Lobo (`desenhaLobo()`): costas escuras e barriga clara com borda de pelo em pontas, juba no peito, tufos no flanco,
  cauda cheia com a ponta clara, patas com dedos, olho com brilho e presa. Vale para o Lobo da Lua.
- Árvore (`arvoreFolhosa()`): copa com bolinhas na borda, três camadas de luz, folhinhas claras na luz e escuras na
  sombra, tronco com raízes, casca e um nó.
- Poção (`frasco()`): vidro com o líquido até a metade, superfície, bolhas, reflexos, barbante e rolha.
  Vale para todas as poções e frascos.
- Casa Vermelha (`desenhaPredio()`, `telhas()`, `chamine()`):
  - paredes com sombra do beiral e perto do chão, alicerce de pedra (`alicerce`) e enxaimel com mãos-francesas;
  - porta de tábuas com dobradiças e degrau;
  - janelas com moldura, cruz, venezianas da cor do telhado e floreira;
  - telhas em escamas, cumeeiras claras e chaminé de tijolos (`chamine`).
  - Vale para as outras casas. O templo e a torre ganham as telhas e as sombras.

**O teste foi aprovado.** O resto vem em 6 lotes. Cada lote vai para o jogo assim que fica pronto:

| Lote | O que muda | Versão |
| --- | --- | --- |
| 1 | Monstros, chefes e companheiros, e nitidez em telas grandes | v0.20.1 ✅ |
| 2 | Cenário, objetos e chão | v0.20.2 ✅ |
| 3a | Itens e cartas, com ícones mais nítidos na mochila | v0.20.3 ✅ |
| 3b | Equipamentos (os 108 ícones) | v0.20.4 ✅ |
| 4 | Prédios que faltam (templo, muro, torre e fonte) e efeitos | v0.20.5 ✅ |
| 5 | Moradores, mestres, guardas, ajudantes e os monstros com corpo de gente | v0.20.6 ✅ |
| 6 | Herói: classes, chapéus, rostos, armas e montarias | v0.20.7 ✅ |

### 27.1 Nitidez em telas grandes (v0.20.1)

Antes, toda textura era desenhada com 2 pixels por unidade. Agora esse número (`K`) depende da tela:
- `K = 3` quando `min(devicePixelRatio, 2) × fator` passa de 2,05. O fator é 0,8 para tela estreita (menos de 520 de
  largura), 0,95 até 900 e 1,2 acima disso. Na prática, só computador com tela de alta resolução.
- `K = 2` no resto, inclusive em todos os celulares.
- O tamanho na tela não muda. `G.TX = 2 / K` multiplica a escala de toda imagem em `js/jogo.js` e também em
  `ajudantes.js`, `noite.js` e `renascer.js`. `G.KTEX` guarda o `K`.
- O chão continua com 2 pixels por unidade (`KC`), porque a textura dos pedaços de chão é montada nesse tamanho.
- Custo medido no teste (navegador sem placa de vídeo): no celular o jogo abre uns 30 ms mais devagar (cerca de 10%) e
  as texturas ocupam os mesmos 14 MB. No computador com `K = 3`, ocupam 30,5 MB.
- As trocas da pasta `assets` continuam valendo: o jogo encaixa a imagem no tamanho dele. Para ficar nítida em tela
  grande, a imagem da troca deve vir da pasta `4x/`.

### 27.2 Ferramentas novas (v0.20.1)

- `volume(c, caminho, cor, caixa, op)`: pinta a forma com gradiente redondo (luz no alto à esquerda, sombra embaixo),
  textura recortada dentro dela (`op.textura`), luz de borda e contorno.
- Olhos: `olhoFofo` (preto com brilho), `olhoIris` (íris colorida com pupila) e `olhoAceso` (olho que brilha, para
  golems e fantasmas).
- `traco` (linha grossa com contorno, para pernas, antenas e caudas), `linhaPts`, `asaVidro` (asa transparente com
  veias), `reflexo`, `bochechas`, `estrela4`, `rgba` e `gradX`.
- Peças prontas: `vespa`, `morcego`, `toco`, `rocha` (bloco de pedra com chanfro), `cristal` (prisma com faces) e
  `runa`. `golemCor`, `ave` e `coroa` foram refeitos.
- `mistura`, `clareia` e `sombreia` agora devolvem a cor em hexadecimal, então dá para usar uma dentro da outra.

### 27.3 Lote 1: monstros, chefes e companheiros (v0.20.1)

São 31 dos 35 monstros, os 5 chefes e os 5 companheiros. Os bichinhos de estimação mudam junto, porque usam o desenho
do monstro. Os 4 monstros com corpo de gente (Saqueador, Mineiro, Escudeiro e Cavaleiro Caído) ficam para o lote 5,
junto com os moradores.
- **Campina:** Alvo de Treino (palha trançada e flecha cravada), Cogumelo Saltador (chapéu com pintas e luz),
  Lebrinha-de-Chifre (chifre com sulcos), Besouro Rolador (casco com reflexo) e Vespinha (asas de vidro com veias).
- **Bosque:** Toquinho e o disfarce de toco (casca, anéis e musgo), Fada Travessa, Aranha-Musgo, Cervo Ancião (galhada
  com folhas), Tatu-Pedra (placas com chanfro) e Corvo Ladrão (com uma moeda nas garras).
- **Noite:** Vaga-lume Gigante (lanterna que brilha), Coruja Sombria, Espantalho Assombrado (palha e saco de estopa).
- **Colinas e Caverna:** Golem de Cascalho, Sentinela de Pedra (elmo dourado e lança), Golem Rúnico (runas acesas),
  Morcego das Grutas, Morcego de Âmbar, Caranguejo de Cristal, Escorpião de Cristal (cauda em gomos) e Guardião Mineral.
  Os golems são blocos de pedra com chanfro, musgo e veios, com olho e núcleo que brilham.
- **Ruínas Celestes:** Harpia Celeste, Espectro Antigo e Quimera Alada.
- **Chefes:** Rei Gosma, Rainha Vespa (o desenho da vespinha em dobro, com coroa), Titã da Fonte (coroa e núcleo azul),
  Colosso de Âmbar (cristais de âmbar nas costas) e Serpe de Cristal.
- **Companheiros:** Falcão, Coruja (disco no rosto e olhos com íris), Corvo, Carrinho do Feirante e Flor Carnívora.
- A coroa nova também aparece no herói, quando ele usa a Coroa do Conquistador ou a Coroa Gelatinosa.

### 27.4 Lote 2: chão, cenário e objetos (v0.20.2)

**Chão.** O xadrez de losangos sumiu.
- Cada tipo de chão tem uma cor só, sem variação de tom entre as casas. Os detalhes (tufos, flores, trevos, pedrinhas,
  folhas, cogumelos, ondinhas e brilhos na água) ficam longe da borda da casa, então a grade não aparece.
- Calçamento (`calcamento()`): pedras arredondadas em fileiras desencontradas, num padrão que se repete a cada casa. As
  pedras que passam da borda são desenhadas também na casa vizinha, então o calçamento continua sem emenda. Na
  variação 2, musgo nas juntas e uma rachadura.
- Chão de pedra: lajes chatas com sombra e beirada (na variação 2, musgo). Terra: manchas, grãos e pedrinhas. Areia:
  grãos e marcas de vento, e uma segunda variação (`chao_s1`). Caverna: calombos de rocha e um brilho de âmbar.
- **Bordas entre tipos (`G.bordasChao`).** Cada tipo tem uma altura: água 0, calçamento 1, chão de pedra 2, terra 3,
  areia 4, capim seco 5, grama 6 e grama de bosque 7.
  - Onde uma casa encosta numa de tipo mais alto, o mais alto avança por cima dela com uma borda ondulada em forma de
    lente: funda no meio do lado e zero nos cantos. Na beira vão tufos (nas gramas) ou pedrinhas (na terra).
  - Quando dois lados vizinhos da casa são do mesmo tipo mais alto, um entalhe preenche o canto entre eles. Assim a
    borda faz uma curva em vez de uma escada, e as estradas na diagonal ficam retas.
  - Só terra, areia, capim seco, grama e grama de bosque avançam. Calçamento, chão de pedra e água ficam por baixo.
  - Na água, a beira de qualquer vizinho ganha uma faixa rasa mais clara e duas linhas de espuma tracejadas.
  - As bordas ficam numa textura só (`bordas`): uma linha por tipo, mais a da espuma, com 8 quadros por linha (4 lados e
    4 cantos). Cada quadro tem 2 unidades de folga e é recortado num losango um pouco maior que a casa, para não
    aparecer um fio da cor de baixo.
- **Manchas de sombra (`G.manchasChao`).** Uma mancha grande e suave a cada 5×5 casas (às vezes nenhuma), num lugar
  sorteado pelo mapa e pela célula, igual em todos os pedaços.
  - O pedaço carimba as manchas com a mistura "multiplicar" (`rt.stamp`), que só escurece onde já tem chão. A parte
    vazia do pedaço continua vazia, e a mancha não dobra onde dois pedaços se encostam.
  - Depois das manchas o jogo volta a mistura ao normal, porque a cópia final do `endDraw` usa a mistura que estiver
    ligada (sem isso o chão inteiro some).
  - Só no WebGL; no modo canvas o chão fica sem manchas. A textura da mancha é só um degradê, então fica em 1/4 da
    resolução e é ampliada ao carimbar.

**Cenário (16 desenhos).** Peças novas em `texturas.js`:
- `poliR` (polígono de cantos arredondados) e `pedregulho` (pedra com faces: topo claro, lado direito escuro, pintas,
  rachaduras, luz de borda e musgo).
- `caixaIso` (caixa isométrica com as faces de cima, da esquerda e da direita; devolve os cantos para enfeitar),
  `naFace` e `faixa` (pontos e faixas dentro de uma face).
- `musgo`, `rachadura`, `veios` (madeira), `cilindro` e `marmore` (colunas com caneluras) e `chama`.

O que mudou:
- **Campo:** pinheiro em 4 andares de galhos caídos, cada um com a sombra do de cima e agulhas claras na luz.
  - Pedra e rochedo com faces, rachaduras e musgo. O rochedo ganhou uma pedra menor na frente e capim seco.
  - Arbusto com bolas de folhas e frutinhas; arbusto seco com galhos, folhas secas e capim.
- **Valdora:** canteiro (caixa de madeira, terra e flores), lampião com o vidro aceso e a chama, e barricada de tábuas
  listradas em cavaletes.
- **Caverna:** parede com faces, camadas da rocha e veios de âmbar que brilham; estalagmite com anéis de calcário e uma
  menor na frente; cristais azuis numa pedra.
- **Ruínas:**
  - Acampamento: barraca de lona com a porta aberta, costuras, remendo, cordas e bandeirinha; fogueira com pedras em
    volta, lenha cruzada, chamas em 4 camadas e fagulhas; caixote com moldura, travessa e pregos.
  - Colunas de mármore com caneluras, faixa dourada, capitel e hera; coluna quebrada com o pedaço caído ao lado.

**Objetos de história (9).**
- Altar Antigo: sol entalhado, runas, tigela dourada e a luz flutuando.
- Diário do Mineiro: caderno aberto numa pedra, preso por uma pedrinha.
- Coração de Elúria: cristal de seis faces rachado de cima a baixo, com os três buracos das lascas, cristais menores e
  brilho.
- Mural de Valdora: cortiça, moldura, telhadinho e recados pregados.
- Tábua Antiga: letras gastas, musgo e a runa rosa acesa.
- Mirante: torre com pernas em X, corrimão e telhado de telhas.
- Altar Quebrado: o pedaço da direita tombado e a fonte entalhada brilhando.
- Estátua sem Rosto: vestido, escudo com a fonte, lança e o rosto raspado.
- Mural de Pedra: a Fonte e o Titã em relevo, e a figura de capa pintada por cima.

**Custo medido** (navegador sem placa de vídeo, com a tela de um celular): as texturas levam uns 60 ms a mais para
ficar prontas (cerca de 330 ms) e ocupam 16,2 MB em vez de 14,0. Desses 2,2 MB a mais, 2,1 MB são as bordas do chão.

**Pasta `assets`.** As imagens foram exportadas de novo (agora são 25 ladrilhos de chão, com `chao_s1`). As bordas, a
espuma e as manchas são desenhadas pelo jogo, com as cores originais, e não são imagens que se trocam.

### 27.5 Lote 3a: itens, cartas e ícones nítidos (v0.20.3)

**Ícones nítidos (`G.icone`).** Antes, o jogo guardava em `G.icones` uma cópia de cada textura ao começar. No celular a
textura tem 2 pixels por unidade, mas o ícone da mochila mostra cada unidade com até 1,7 ponto da tela, e a tela do
celular tem 3 pixels por ponto: o ícone saía esticado e borrado.
- `G.icone(chave)` desenha o ícone de novo com `KI` pixels por unidade e guarda o resultado (uma imagem em texto,
  `data:image/png`). `KI = ceil(1,67 × devicePixelRatio − 0,05)`, entre 2 e 6: 2 no computador comum, 4 em tela de
  densidade 2 e 5 no iPhone. Num iPhone, o ícone de um item de 20×24 fica com 100×120 pixels.
- Usa a imagem trocada da pasta `assets`, se houver. Sem desenho conhecido, copia a textura do jogo; sem nenhum dos
  dois, devolve uma imagem vazia.
- O ícone só é desenhado quando aparece pela primeira vez. Ao começar a jogar, `G.prepararIcones` desenha aos poucos
  os ícones do que está na mochila, nos equipamentos e no baú, nos momentos em que o navegador está à toa
  (`requestIdleCallback`, ou um intervalo de 60 ms onde ele não existe). Assim o jogo abre sem esperar e a mochila
  abre sem travar.
- `js/ui.js` usa `G.icone(id)` em todos os lugares que antes liam `G.icones[id]`. O ícone do bichinho de estimação
  também passou a usar `G.icone`.

**Cartas (36).** O desenho antigo era um cartão claro com um quadrado da cor da carta e duas faixas douradas. Agora
cada carta mostra o monstro dela:
- Cartão de pergaminho com filete por dentro. O monstro aparece numa janela funda, com fundo da cor da carta.
  Quando a cor é muito clara (fantasma, pedra branca), o fundo fica escuro para o monstro aparecer.
- Embaixo, uma placa com o símbolo do lugar onde a carta encaixa (`SIMBOLO`): arma, escudo, corpo, cabeça, capa, pés
  ou acessório, entre dois rebites.
- Carta de chefe: cartão dourado, coroa, rebites vermelhos e brilhos.
- O retrato sai da textura do monstro, que fica pronta antes (já com a imagem trocada, se houver). Em
  `G.arte.desenhar` (exportação), a variável `exportando` faz o retrato sair do desenho original, sem as trocas.
- O monstro inteiro cabe na janela, de pé no chão dela. `ENQUADRA[monstro] = [zoom, dx, dy]` permite aproximar ou
  mover um retrato; por enquanto nenhum precisa.

**Itens (64).** 60 foram redesenhados; as 4 poções simples (vermelha, laranja, azul e branca) já usavam o frasco novo
do teste. Cada item tem de 18 a 26 unidades de lado: formas cheias, contorno de 1,2 a 1,5 e poucos detalhes, para ler
bem no chão e na mochila. Peças novas em `texturas.js`:
- `aura` (brilho em volta das coisas mágicas), `gema` (pedra lapidada com faces, arestas e brilhos), `folhaItem`,
  `ramos` (traços com contorno que se juntam, para galhos, galhada e palha) e `frascoAlto` (Elixir Âmbar e Poção
  Suprema).
- `penaItem` (pena com haste e barbas), `tufoPelo` (tufo de pelo em pontas) e `minerio` (pedra com cristais, para a
  Pedra de Refino e a Pedra Encantada).

O que mudou:
- **Bichos e plantas:** Gosma Pegajosa (gota com bolha), Chifre Pequeno, Esporo Saltitante (com o rastro do pulo),
  Casca de Besouro, Ferrão (abdome listrado de vespa com o ferrão preto), Galho Seco, Teia, Musgo, Galhada, Asa de
  Morcego, Luz de Vaga-lume, Juba de Quimera, Palha Encantada, Essência Espectral, Presa de Âmbar, Ferrão de Cristal e
  Flor Cintilante.
- **Pedras e cristais:** Placa de Pedra, Núcleo de Pedra, Núcleo Mineral, Âmbar Bruto, Fragmento de Cristal, Pedrinha
  Brilhante, Lasca do Coração, Pedra Celeste, Runa Antiga, Lágrima da Fonte e Pó de Estrela. A Pedra de Refino é uma
  pedra com cristais azuis; a Pedra Encantada é a mesma pedra em lilás, com brilho e estrelinhas.
- **Comida e frascos:** Cenoura e Cenoura Dourada, Mel, Biscoito de Gosma (com a mordida), Pote de Néctar, Geleia, Água
  Fresca (jarra de barro), Osso Suculento, Carne Assada, Torrão de Açúcar, Elixir Âmbar, Poção Suprema e Pó de Fada
  (saquinho rosa).
- **Objetos:** Bolsa do Seu Bento, Moeda Antiga (com coroa), Candeia Apagada, Fragmento de Armadura, Brasão do
  Cavaleiro, Regador Mágico, Carta do Tonico e Carta do Colecionador (envelopes com lacre), os dois bilhetes do
  Colecionador e Pedaço de Mapa.
- **Penas e pelos:** Pena de Retorno (anel azul no pé da pena e brilho), Pena Negra, Pena de Coruja, Pena de Harpia,
  Pelo de Lobo e Pelo Prateado.

**Custo medido** (navegador sem placa de vídeo). As texturas ocupam o mesmo espaço (16,2 MB com a tela de um celular,
32,6 MB no computador com `K = 3`) e ficam prontas no mesmo tempo, porque o jogo não copia mais todas as texturas para
os ícones ao começar. Os desenhos novos de itens e cartas levam uns 6 ms a mais, somados. Desenhar de uma vez os
ícones de todos os itens e cartas (100) leva 35 ms num iPhone (com `KI = 5`) e 18 ms num computador comum.

**Pasta `assets`.** As imagens foram exportadas de novo: 60 itens, as 36 cartas e as folhas de catálogo de itens e de
cartas. A lista de desenhos não mudou.

### 27.6 Lote 3b: equipamentos (v0.20.4)

Os 108 ícones de equipamento foram desenhados de novo. Antes, cada tipo tinha uma forma simples pintada com a cor da
peça: todas as espadas eram o mesmo traço, e todos os escudos, a mesma forma. Agora cada peça tem o seu desenho de
24×24, com luz vindo de cima à esquerda, sombra, brilho e o material à mostra: madeira com veios, couro com costura,
metal com fio e reflexo, pedra lascada, cristal com faces e âmbar com bichinho dentro.

**Como o desenho é escolhido.** `G.registrarIcones` passa o id da peça para `iconeEquip(c, d, id)`, que usa o
primeiro que existir:
1. `ICONE_EQUIP[id]`, o desenho daquela peça. São 79: as 44 armas, as 30 peças de corpo, escudo, capa, pés e
   acessório, e 5 chapéus especiais (Bandana da Guarda, Elmo Celeste, Coroa Gelatinosa, Coroa do Conquistador e
   Chapéu do Explorador).
2. `ICONE_VISUAL[d.visual]`, o desenho do visual do chapéu ou da peça de rosto, na cor da peça. São 30, com os mesmos
   nomes que o herói usa (`palha`, `elmo`, `mago`, `capuz`, `coroa`, `oculos`, `bigode`...).
3. `ICONE_TIPO[tipo]`, um desenho geral na cor da peça: um para cada tipo de arma (12) e um para cada lugar (corpo,
   escudo, capa, pés, acessório, cabeça e rosto). Num chapéu de visual desconhecido, sai um chapéu de aba com pena.
4. `ICONE_TIPO.acessorio` (pingente dourado com pedra), para um tipo desconhecido.

Assim, um equipamento novo já aparece com um desenho bom, mesmo sem desenho próprio. Sem `cor`, usa um creme
padrão.

**Armas (44).** São desenhadas em pé, com a ponta para cima, e giradas 45° por `diagonal()`, com o cabo embaixo à
esquerda. Em pé a luz vem da esquerda; girada, fica no alto à esquerda. Tudo cabe no losango |x| + |y| < 15,5.
- Peças: `lamina` (face clara à esquerda, escura à direita, reflexo e sombra perto da guarda), `cabo` (tiras
  enroladas), `guarda` (reta, curva ou em asas), `pomo`, `joia` (pedra redonda com brilho), `tira` (faixa de largura
  variável, com ponta redonda se pedir, para arcos, cordas e bigodes), `curvaPts`, `volD`, `estrelaN` e `emPe` (coisas
  que ficam em pé mesmo dentro da diagonal, como notas e frasquinhos pendurados).
- Um desenho por tipo, com opções: `espadaIc`, `facaIc`, `adagaIc`, `cajadoIc`, `arcoIc`, `macaIc`, `machadoIc`,
  `marteloIc`, `katarIc`, `livroIc` e `manoplaIc`. Exemplos: a Espada de Âmbar tem a lâmina de âmbar transparente, o
  Arco de Teia tem fios de teia entre o arco e a corda e o Arco Melódico tem notas musicais.

**Cabeça e rosto (34).** Chapéus vistos um pouco de cima, com a aba mostrando o lado de baixo.
- Peças: `abaIc`, `fitaIc`, `elmoIc` (aro, crista, nasal e rebites), `capuzIc` (abertura escura do rosto, dobras e
  fecho), `coroaIc` (coroa em 3D: as pontas de trás aparecem por dentro), `pontudoIc`, `tiaraIc`, `bandanaIc`,
  `asinhaIc` (asinha de penas), `chifreIc`, `luaIc`, `gosmaIc` (gota de gosma pingando), `arcoCabecaIc` (arco de
  cabeça) e `chapeuPenaIc` (chapéu de aba com pena).
- O Capuz de Lobo tem a cara do lobo no alto (orelhas, olhos amarelos bravos, focinho e nariz) e as presas de cima na
  borda da abertura, que vira a boca do lobo em volta do rosto. O Capuz da Coruja tem olhos grandes, bico e tufos.

**Corpo, escudos, capas, pés e acessórios (30).**
- `roupaIc` (manga curta, longa ou larga) e `cintoIc`: Roupa de Algodão, Jaqueta de Couro (costura e cadarço), Cota de
  Malha (anéis da malha, gola e punhos de couro), Couraça de Pedra (lascas, ombreiras e musgo), Túnica do Sábio,
  Casaco do Explorador e Manto Celeste (asas, gola de ouro e estrelas).
- `gotaEscudo` (escudo de bico): Escudo de Madeira (tábuas, aro e umbo), Escudo de Ferro, Escudo do Colosso (pedra em
  volta de um núcleo de âmbar com bichinho preso), Escudo de Torre e Égide Sagrada (asas, sol dourado e pedra azul).
- `capaIc` (forro, gola, fecho e barra): Capa de Lã, Capa de Penas, Manto de Cristal, Capa do Explorador (com capuz) e
  Capa Celeste.
- `botaIc` e `parBotasIc` (par de botas de lado, a de trás mais escura): Botas de Couro, Botas do Andarilho, Botas do
  Explorador e Grevas Celestes (com asinha). As Sandálias são vistas de cima (`sandaliaIc`).
- Acessórios: Brinco de Flor, Luvas de Couro (`luvaIc`), Anel de Âmbar (bichinho no âmbar), Broche da Rainha (vespa de
  ouro com asas de vidro), Pingente Rachado (pedra rachada), Lanterna de Cristal, Amuleto do Eco (coração com ondas de
  eco) e Amuleto da Fonte (gota azul). `correnteIc` desenha a corrente dos pingentes.

**Texturas na hora (`G.texturaNaHora`).** As texturas do mapa dos equipamentos e das cartas (144 desenhos) não são
mais criadas ao abrir o jogo: `G.criarTexturas` pula essas chaves, e `soltarItem` chama `G.texturaNaHora(cena, id)`,
que cria a textura quando a peça ou a carta cai no chão pela primeira vez (com a imagem trocada, se houver). Só o
item no chão usa essas texturas; a mochila, as lojas e o baú usam `G.icone`, que desenha direto do `DESENHOS`. Como a
troca de imagem dessas peças só é usada quando elas caem no chão, o aviso "nenhum desenho com o nome ..." conta os
nomes de equipamentos e cartas como conhecidos.

**Custo medido** (navegador sem placa de vídeo; "celular lento" é um iPhone 13 simulado com o processador 4 vezes mais
lento).
- Desenhar os 108 equipamentos leva 17 ms num computador (antes, 5,5 ms) e 100 a 130 ms no celular lento (antes, 30
  a 45 ms). O mais caro era a Cota de Malha: os 340 anéis passaram a ser 2 traços em vez de 680 (de 0,97 para
  0,37 ms).
- Com as texturas na hora, o jogo prepara as texturas em uns 1,15 s no celular lento, contra 1,34 s na v0.20.3, e
  usa 15,0 MB de memória para elas na tela de um celular (309 texturas), contra 16,2 MB (453 texturas).
- Os ícones da mochila têm `KI = 5` no iPhone: cada equipamento leva uns 8 ms no celular lento (antes, 2 ms). Os do
  que o jogador carrega são desenhados aos poucos, com o navegador à toa (`G.prepararIcones`). Na loja, só aparecem
  as peças da classe do jogador.
- O `texturas.js` passou de 327 KB para 468 KB. Compactado, como o navegador costuma baixar, foi de 86 KB para 119 KB.

**Pasta `assets`.** As imagens dos 108 equipamentos (`jogo` e `4x`) e a folha de catálogo de equipamentos foram
exportadas de novo. A lista de desenhos não mudou.

### 27.7 Lote 4: prédios e efeitos (v0.20.5)

Os 4 prédios que ainda usavam a caixa das casas (templo, muro, torre e fonte) e os 16 efeitos foram desenhados de
novo.

**Como o prédio escolhe o desenho.** Com `PREDIOS[tipo].estilo` (`templo`, `muro`, `torre` ou `fonte`), o
`desenhaPredio` chama `desenhaEstilo`, que chama `desenhaTemplo`, `desenhaMuro`, `desenhaTorre` ou `desenhaFonte`.
As casas continuam no `desenhaPredio`, e o telhado delas foi para `telhadoQuatroAguas` (o desenho das casas saiu
igual, pixel por pixel). As opções antigas `colunas`, `pedras` e `ameias` saíram. O tamanho de cada textura e o lugar
que o prédio ocupa não mudaram: o templo passou de `alt: 44, altT: 40` para `alt: 54, altT: 30`, a mesma altura total.

**Peças.** No espaço do prédio, `isoP3(md)` dá `P3(x, y, z)`: x vai de 0 a w, y de 0 a h, e z é a altura. As faces
que aparecem são a da esquerda (y = h, na luz) e a da direita (x = w, na sombra).
- `naParede`, `pedaco` e `linhaParede`: pontos, pedaços e linhas numa parede que vai de A a B no chão.
- `gradParede`: degradê de cima para baixo que acompanha a parede inclinada. Com um degradê vertical da tela, uma
  ponta do bloco ficava mais escura que a outra.
- `blocosPedra`: fiadas de blocos desencontrados, cada bloco com o seu tom, luz em cima e sombra embaixo. O padrão se
  repete igual em cada parede, e as duas metades do bloco cortado na ponta têm o mesmo tom e o mesmo degradê.
- `blocoIso` (caixa com as 3 faces), `sombraPredio`, `rodape` (escuro junto do chão), `telhasRetas` (telhas numa água
  retangular), `dourar` (ouro com luz, na cor `DOURADO`) e `solRaios`.

**Muralha sem emenda.** Um desenho só não emenda nas duas direções: a ponta curta de cada pedaço aparecia no meio da
muralha. Por isso há 3 desenhos de muro:
- `muroX` e `muroY`: os pedaços da muralha de Valdora que correm em x (norte e sul) e em y (leste e oeste). A face
  comprida e o passadiço não têm contorno nas pontas, o passadiço não tem degradê de uma ponta à outra, e as ameias
  ficam inteiras dentro da casa. A ponta curta tem contorno por dentro: fica escondida atrás do pedaço seguinte e só
  aparece no fim da fileira, que sempre termina numa torre.
- `muro`: o pedaço solto das Ruínas Celestes, com contorno em volta. Tem pedra mais escura e variada, um bloco caído,
  manchas de umidade, rachadura e trepadeira na face da luz (`estragos`), musgo, tufos de grama, ameias quebradas e
  pedras caídas no pé.
- O mapa escolhe o desenho com a opção `arte` (`F.por(m, x, y, 'muro', { arte: 'muroX' })`), e `criarObjeto`
  (`js/jogo.js`) usa `o.arte || o.tipo` como textura. O tipo continua `muro`, então o mini-mapa e o resto do jogo não
  mudam.

**Torre.** As fiadas têm a mesma altura das do muro, então as linhas continuam de um no outro. Tem cantoneiras claras
nas quinas, seteira em cruz acima do passadiço, faixa de pedra com 4 mísulas por face embaixo do beiral, telhado de
quatro águas com telhas e um mastro com a bandeirola azul de Valdora (borda dourada) e uma bola de ouro na ponta.

**Templo.**
- Base de mármore em dois degraus, com lajes e a escada da frente no vão do meio da colunata. O chão do pórtico fica
  na sombra.
- A parede de dentro (a cela) tem vitrais em arco na face da direita e a porta dupla em arco na face da esquerda, com
  moldura, cravos e argolas de ouro e pedra-chave. Estandartes azuis com o sol ficam dos dois lados da escada.
- Colunas com base e capitel, que fazem sombra no chão do pórtico, e entablamento com filete de ouro e uma roseta em
  cima de cada coluna.
- Telhado de ouro de duas águas, com a cumeeira de trás para a frente: frontão com o sol entre ramos de louro no
  tímpano, cornijas, telhas nas duas águas, antefixas de ouro nos beirais, gotas de ouro nas pontas e uma palmeta de
  ouro em cima do frontão.

**Fonte.** Paredes de fora com uma fiada de blocos, arremate e um painel com o símbolo da Fonte entalhado. A água tem
a sombra da borda, moedas, reflexos, ondinhas e brilhos, e a borda é um anel de lajes. O chafariz tem tambor, colunas,
duas bacias e uma pinha: o jato sobe da pinha e cai em guarda-chuva na bacia de cima, que transborda na de baixo, que
transborda no tanque.

**Efeitos (16).** As funções `efeito*` ficam logo depois dos prédios, e cada entrada do `DESENHOS` aponta para a sua,
com o mesmo tamanho de antes. Os efeitos do chão são desenhados num círculo deitado (`noChao`, `polar`, `discoChao` e
`arcoChao`), e as linhas são riscadas já na tela, com a mesma espessura em volta toda.

| Efeito | Onde aparece | Desenho novo |
| --- | --- | --- |
| `sombra` | embaixo dos bichos, das pessoas e dos objetos | degradê macio nas bordas |
| `marca` | onde o jogador tocou para andar | anel creme com contorno escuro, aberto em 4 lugares, com setas para o meio e um ponto no meio |
| `anel` | mira no monstro escolhido (pisca) | anel vermelho com contorno e luz no alto, um anel fraco por dentro e 4 cantoneiras |
| `brilho` | cura, subir de nível, teletransporte e meteoro (com cor, somado à cena) | núcleo branco, luz que some devagar e uma cruz de luz fraca |
| `brilhoQuente` | lanternas de Valdora à noite | degradê mais suave |
| `faisca` | golpes (sem cor) e chuvas de magia, como a Chuva de Faíscas (com cor) | estrela de 8 pontas com o meio branco e um brilho em volta |
| `portal` | saídas dos mapas (somado) | luz azul, redemoinho de 5 braços, anel de runas, brilhinhos e o centro aceso |
| `bolha` | sobem do portal (somadas) | borda clara, quase transparente por dentro, com reflexo |
| `bola` | dardos de magia, Pedrada e outros tiros (com cor, somada) | núcleo, halo, anel de energia e faíscas |
| `flecha` | flechas do jogador e da arqueira, e Chuva de Flechas | penas vermelhas, haste com luz, anel, encaixe da corda, amarração e ponta de aço em dois tons |
| `feixe` | raio de luz sagrada (somado) | luz macia, núcleo branco, anéis de luz, brilhinhos, clarão no chão e o alto sumindo |
| `area` | magias de área (com cor) | círculo mágico: dois anéis, runas, estrela de seis pontas e mais claro perto da borda |
| `onda` | golpes em área e habilidades em volta do herói (com cor ou sem) | frente clara, degradê para dentro, um eco e poeira levantada |
| `armadilha` | Armadilha Explosiva | mina de ferro com espetos, rebites, placa de latão e o gatilho vermelho aceso |
| `laco` | Armadilha de Laço | corda torcida, nó corrediço, estaca e folhas por cima |
| `nota` | canções do Bardo (com a cor da canção) | colcheia com contorno escuro, branca, com sombra cinza |

Os efeitos que o jogo pinta (`setTint` multiplica a cor) continuam brancos ou bem claros, com as sombras em cinza. O
brilho antigo era amarelo e puxava toda cor para o amarelo; o novo é branco no meio.

**Custo medido** (iPhone 13 simulado com o processador 4 vezes mais lento):
- Templo 119 ms (antes, 110), torre 20 ms (13), fonte 17 ms (7), muro das ruínas 13 ms (4) e os dois pedaços novos
  da muralha 10 e 11 ms. Os 16 efeitos somam uns 19 ms (antes, 12). No total, são uns 60 ms a mais ao abrir o jogo.
  O tempo total do `G.criarTexturas` variou demais entre as rodadas deste teste (de 1,5 s a 2,2 s nas duas versões)
  para mostrar essa diferença.
- Memória das texturas na tela de um celular: 15,2 MB (311 texturas), contra 15,0 MB (309). As duas a mais são
  `muroX` e `muroY`.
- O `texturas.js` passou de 468 KB para 531 KB. Compactado, foi de 119 KB para 136 KB.

**Pasta `assets`.** As imagens dos prédios e dos efeitos (`jogo` e `4x`) e as folhas de catálogo de prédios e de
efeitos foram exportadas de novo. A lista ganhou `muroX` e `muroY`, e o `muro` agora se chama "Muro em ruínas
(pedaço solto)".

### 27.8 Lote 5: pessoas (v0.20.6)

Todas as figuras feitas com `pessoa(c, o)` foram desenhadas de novo:
- 37 moradores, mestres, guardas e ajudantes (34 em `npcs` e 3 em `ajudantes` na pasta de imagens);
- os 4 monstros com corpo de gente (Saqueador, Mineiro Perdido, Escudeiro e Cavaleiro Caído);
- as 31 figuras das classes.

O herói do jogador (`G.texturaHeroi`) também usa `pessoa`, então já ganhou o corpo, o rosto, o cabelo e as armas
novos. Ficam para o lote 6 os chapéus e os enfeites de rosto que só o herói usa, as montarias e os detalhes da roupa
de cada classe.

**Medidas.** Continuam as de antes, para os chapéus, as armas e as montarias do herói servirem. O canvas tem 40×60. A
cabeça fica em (20, 17), com raio 10, e o tronco vai de x = 10 a x = 30. As mãos ficam em (8,5; 43,6) e (31,5; 43,6),
e os pés vão até y = 57. A pessoa não usa `globalCompositeOperation`, só recorte (`dentro`), porque o herói montado é
desenhado em cima da montaria, no mesmo canvas.

**Ordem do desenho.** `pessoa` chama, nesta ordem:
1. `pesAsas`, e `pesAljava` quando a arma é o arco;
2. `pesCabeloAtras`, menos com capuz ou orelhas de lobo;
3. `pesArmaAtras` e `pesCapa`;
4. `pesPernas` e `pesTronco`;
5. `pesArmaFrente`, e `pesMaos` menos com manoplas;
6. `pesCabeca`, `pesChapeu` e `pesRosto`.

**Peças.**
- `pesPernas`: calça com degradê e botas de cano com dobra e sola, na cor `botas` (`#4e3424` se não tiver). Com
  `saia`, desenha os sapatos e, por cima, uma saia comprida com pregas e barra.
- `pesTronco`:
  - braços com degradê e o punho da manga;
  - tronco com degradê, a sombra da cabeça e as pregas. Com `metal`, o degradê é de metal e as pregas viram a linha
    da placa;
  - cinto com fivela de ouro, luz na borda e contorno;
  - gola (`detalhe`) com sombra, lenço (`lenco`) com nó e duas pontas, e medalha (`emblema`);
  - ombreiras (`ombreiras`, a cor do metal), que também põem uma faixa de metal nos braços.
- `pesCabeca`: orelhas, a cabeça com degradê radial e o cabelo da frente (`pesCabelo`) ou o capuz (`pesCapuz`, com a
  sombra de dentro e a costura). As sobrancelhas ficam inclinadas com `bravo` e grossas e claras com `velho`.
- `pesCabelo`: franja de mechas arredondadas, mechas dos lados no cabelo comprido, fios mais escuros e um anel de
  brilho. As tranças são uma faixa com marcas em V, ponta e laço.
- `pesCabeloAtras`: cabelo solto comprido atrás da cabeça, rabo de cavalo ou coque.
- `pesRosto`:
  - bochechas, menos com barba ou olhos acesos;
  - olhos (`pesOlhos`): oval escuro com o reflexo marrom embaixo e dois brilhos, mais apertados com `velho`;
  - ou os olhos acesos: órbita escura, brilho, núcleo e reflexo;
  - rugas, nariz e a cicatriz com pontos;
  - barba (`pesBarba`, com costeletas e bigode; com `barbaLonga`, comprida e em ponta) ou a boca, que fica reta com
    `bravo` ou com olhos acesos.
  - Os óculos foram desenhados de novo. Os outros enfeites de rosto (óculos escuros, tapa-olho, bigode e máscara)
    continuam os de antes, e a máscara desenha os olhos novos por cima.
- `pesCapa`: barra ondulada, ou recortada com `capaRasgada`.
- `pesAsas`: penas em camadas.
- `pesAljava`: a aljava aparece por cima do ombro esquerdo, com as penas das flechas.

**Opções novas no `PESSOAS`.**

| Opção | O que faz | Quem usa |
| --- | --- | --- |
| `penteado` | `'trancas'`, `'rabo'` ou `'coque'` | tranças: Lia e Iara; rabo: Brígida, Lina e Helena; coque: Valéria |
| `velho` | rugas, olhos mais apertados e sobrancelhas grossas e claras | Isolde, Teodoro, Abílio, Bento, Ondo, Gusmão, Florinda, Celeste e o Mineiro Perdido |
| `barbaLonga` | barba comprida em ponta | Teodoro |
| `bravo` | sobrancelhas inclinadas e boca reta | Saqueador e Cavaleiro Caído |
| `cicatriz` | cicatriz com pontos no olho esquerdo | Saqueador |
| `olhosAcesos` | a cor dos olhos que brilham | Mineiro Perdido e Cavaleiro Caído |
| `ombreiras` | a cor do metal das ombreiras | Guarda, Torvan, Duarte, Bruto, Sir Bruno, Helena, Escudeiro e Cavaleiro Caído |
| `metal` | peito de armadura | Guarda, Torvan, Duarte, Bruto, Sir Bruno e Cavaleiro Caído |
| `capaRasgada` | barra da capa recortada | Cavaleiro Caído |
| `botas` | a cor das botas | Cavaleiro Caído |

**Mestra Isolde.** A entrada dela tinha `barba` (o desenho antigo dava barba para ela), mas ela é mulher. Agora tem
cabelo comprido prateado (`cabelo: '#e8e4dc', cabeloLongo: true`) e `velho`.

**Chapéus.** `pesChapeu` desenha de novo os 9 chapéus dos moradores: `tiara`, `elmo` (com protetor de nariz), `mago`
(ponta caída, faixa dourada e estrela), `bandana`, `palha`, `pena`, `gorro` (com pompom), `cartola` e `aureola`. A
cor vem de `corChapeu`. Os 15 chapéus que só o herói usa ficaram como estavam e são do lote 6: antenas, chifres,
cogumelo, coroa, coruja, espantalho, estelar, estrelado, festa, flores, laço, lobo, orelhas, penas celestes e touca.
Eles continuam servindo na cabeça nova.

**Armas.**
- Na frente do corpo (`pesArmaFrente`), o cabo passa pela mão direita, em (31,6; 43,6):
  - espada, montante, machado, maça, martelo e picareta;
  - faca, adagas e katar (adagas e katar nas duas mãos);
  - livro, e as manoplas, que ficam no lugar das mãos.
- Atrás do braço (`pesArmaAtras`), com a mão desenhada por cima do cabo: lança (com fita vermelha), cajado (com a
  esfera acesa entre duas garras) e arco (com a aljava nas costas).
- A `picareta` é nova e só o Mineiro Perdido usa (antes ele tinha um machado).
- No martelo e na maça antigos, a cabeça da arma ficava atrás da cabeça da pessoa. Agora o cabo é mais curto e a
  cabeça da arma fica no ombro.

**Monstros.**
- `mineiro`:
  1. um brilho azul atrás e a pessoa com picareta, elmo, `velho` e olhos acesos;
  2. os pés somem (`destination-out`), o desenho fica azulado (`tingir`) e meio transparente (`destination-in`);
  3. névoa nos pés e o lampião aceso no capacete.
- `cavaleiroCaido`: fumaça escura antes e depois da pessoa, e rachaduras com brilho vermelho na armadura. Os dois
  pontos vermelhos antigos dos olhos (em y = 22) pareciam bochechas e saíram; os olhos acesos ficam no lugar dos
  olhos.
- `saqueador` e `escudeiro` usam `pessoa` com as opções novas.

**Chapéus altos.** A cartola, o chapéu de mago, o chapéu de pena e a auréola saíam do canvas de 60 unidades.
- Os moradores (`npc...`) com um desses chapéus agora têm canvas de 40×72, com a pessoa 12 unidades mais para baixo,
  como o herói. São 9: Isolde, Teodoro, Abílio, Seraphel, Iara, Lírio, Mirela, Ravi e o Mercador Viajante.
- `G.origemSprite(chave)` devolve a origem que deixa os pés no mesmo lugar: (0,94 × 60 + 12) / 72 = 0,95 nos altos e
  0,94 nos outros. O `criarNpcs` (`js/jogo.js`) usa `def.origem || G.origemSprite(def.sprite)`.
- O Seu Abílio já tinha o canvas alto numa entrada à parte. Agora ele sai do mesmo laço dos outros.
- O `exportar.js` usa a mesma origem na coluna "Pés" da `LISTA.md`.

**Figuras das classes só quando pedirem.** As 31 figuras `heroi...` não aparecem no jogo, porque o herói é montado em
camadas (`G.texturaHeroi`). Agora elas entram no `naHora`, como os equipamentos e as cartas: o `G.criarTexturas` não
as desenha mais ao abrir o jogo, e quem precisar pede com `G.texturaNaHora(cena, chave)`. A exportação usa
`G.arte.desenhar` e não muda.

**`volume()` mais rápido.** Sem `textura` e com `baixo: 0`, o recorte de dentro não desenha nada. Agora ele é pulado,
e o resultado sai igual.

**Custo medido** (iPhone 13 simulado com o processador 4 vezes mais lento):
- As 41 pessoas que o jogo desenha ao abrir levam de 44 a 66 ms, contra 14 a 19 ms antes. Cada número é o menor
  tempo de 7 rodadas, e foram 4 medições de cada versão.
- As 31 figuras das classes levavam de 9 a 13 ms e saíram da abertura. Com o desenho novo, levariam de 35 a 46 ms.
- No saldo, a abertura ficou uns 30 ms mais lenta.
- Tempo total do `G.criarTexturas`: 1,82 s em média, contra 1,85 s na 0.20.5 (4 rodadas de cada, alternadas). A
  diferença fica dentro da variação entre rodadas, que foi de uns 300 ms.
- Memória das texturas na tela de um celular: 14,1 MB (280 texturas), contra 15,2 MB (311). As 31 a menos são as
  figuras das classes.
- O `texturas.js` passou de 531 KB para 572 KB. Compactado, foi de 136 KB para 146 KB.

**Pasta `assets`.**
- Foram exportadas de novo as imagens dos moradores, dos ajudantes e dos 4 monstros com corpo de gente (`jogo` e
  `4x`). Também saíram de novo as cartas do Saqueador, do Mineiro e do Cavaleiro Caído, que mostram o retrato deles.
- As folhas de catálogo e as imagens de referência do herói também saíram de novo.
- Na lista, os 9 moradores de chapéu alto passaram de 80×120 para 80×144, com os pés a 95% da altura.
- O `LEIA-ME.md` agora conta 366 imagens que podem ser trocadas e 9 prédios. Os dois pedaços da muralha do lote 4
  não estavam contados.

### 27.9 Lote 6: o herói (v0.20.7)

O herói do jogador (`G.texturaHeroi`) é montado em camadas com `pessoa(c, o)`. A base é a figura da classe
(`PESSOAS.heroi...`), e por cima entram o chapéu, o enfeite de rosto e a arma equipados, mais a montaria quando ele
monta. Neste lote:
- os 15 chapéus que só o herói usa foram desenhados de novo, e mais 4 chapéus ganharam desenho próprio;
- 5 enfeites de rosto foram desenhados de novo;
- as armas ganharam a cor do item, e os 5 cajados têm cada um a sua ponta;
- 20 classes ganharam detalhes na roupa;
- as 3 montarias foram desenhadas de novo.

Os moradores não mudam. Na exportação, as imagens deles (`jogo` e `4x`) saíram iguais às da 0.20.6, byte a byte.

**Qual peça o herói usa.** `G.texturaHeroi` passa para `pessoa` três campos novos:
- `chapeuId`: o id do chapéu (por exemplo, `coroaGosma`). Assim, chapéus que usam o mesmo desenho (`visual`) podem ter
  detalhes próprios;
- `corArma` e `armaId`: a cor e o id da arma equipada.
- A chave da textura agora usa o id da arma (`arma.id`) no lugar do tipo (`o.arma`). Antes, a Espada Curta e a Espada
  de Âmbar davam a mesma chave e a mesma imagem.

**Chapéus.** `pesChapeu` lê `id = o.chapeuId` logo no começo.
- Os 15 que só o herói usa (`antenas`, `chifres`, `cogumelo`, `coroa`, `coruja`, `espantalho`, `estelar`,
  `estrelado`, `festa`, `flores`, `laco`, `lobo`, `orelhas`, `penasCelestes` e `touca`) seguem os ícones da mochila
  do lote 3b. Todos têm volume, contorno e brilho.
- `coroa`: a beirada de trás aparece por dentro. A frente tem três pontas (a do meio mais alta), o aro e as pedras.
  Com `coroaConquistador`, entra uma capa de veludo roxo com dobras e uma bola de ouro em cima. Com `coroaGosma`, duas
  gotas de gosma escorrem pela frente.
- `orelhas` e `antenas` ficam presas numa tiara em arco, de orelha a orelha. Uma orelha de lebre fica em pé e a outra
  dobra no meio.
- `coruja` e `lobo` são capuzes (veja abaixo). Por cima vem a cara do bicho no alto do capuz:
  - coruja: discos claros, olhos amarelos e o bico;
  - lobo: focinho claro, nariz, olhos bravos e as presas emoldurando o rosto.
- `espantalho`: palha saindo por baixo da aba e um remendo roxo costurado. `chifres`: chifres de osso com anéis,
  saindo dos lados do elmo.
- Quatro chapéus que usam o desenho de um chapéu dos moradores mudam pelo `chapeuId`:
  - `elmoCeleste` (`elmo`): asas (`asinhaIc`), crista de ouro, aro dourado e uma pedra azul na testa, sem o protetor
    de nariz e sem os rebites;
  - `bandanaGuarda` (`bandana`): sem as bolinhas e com um escudo dourado com estrela na testa;
  - `chapeuExplorador` (`pena`): aba com amassados e vinco, faixa escura com fivela de ouro, e a pena espelhada para
    o lado esquerdo;
  - `capuzSombrio` (`capuz`): barra vermelha (`#7a2f3a`) na beirada do capuz.

**Capuz.** `pesCapuz(c, cor, tipo, barra)`:
- `tipo` é o chapéu (`'capuz'`, `'lobo'` ou `'coruja'`). O de lobo tem traços de pelo dos lados, o de coruja tem penas
  em escamas, e os dois não têm a costura do alto;
- `barra` pinta a beirada da abertura de outra cor;
- sem `barra`, o capuz comum sai igual ao de antes, então os moradores de capuz não mudam;
- `pesCabeca` desenha as orelhas do capuz de lobo e os tufos do de coruja antes do capuz, que esconde a base delas;
- `pessoa` trata `coruja` como capuz: o cabelo de trás não é desenhado.

**Enfeites de rosto.** `pesRosto` desenha de novo:
- `escuros`: lentes com reflexo e uma barra em cima;
- `tapa`: tira em volta da cabeça e um tapa com uma caveirinha;
- `bigode`: bigode de pontas enroladas, feito com `tira`;
- `mascara`: máscara de gato com borda dourada fina, uma pena e pedrinhas. Os furos mostram a pele e os olhos
  (`pesOlhos`);
- `lencoRosto`: lenço de bolinhas com dobras e barra. A beirada de cima fica abaixo dos olhos.
- `oculos` continua o da 0.20.6.

**Armas.** `pesArmaAtras(c, arma, k, id)` e `pesArmaFrente(c, arma, k)`. `k` é a cor do item (`corArma`); sem `k`,
a arma sai com a cor de sempre, como nos moradores.
- Com `k`: o degradê de metal (`aco`) das espadas, adagas, katares e da faca, a madeira do arco, a lâmina do machado,
  a cabeça e os cravos da maça, a cabeça do martelo, a capa do livro, as manoplas e os cravos delas.
- O cajado depende do `id`:
  - `cajado`: galho torto com a ponta enrolada e duas folhas (`ramos` e `folhaItem`);
  - `cajadoCristal`: cristal azul entre duas garras;
  - `cajadoCristalPuro`: cabo claro com anéis de ouro, um cristal grande entre dois menores e um anel de luz;
  - `cetroArcano`: cabo de ouro com punho roxo (`cabo`), anel com três pontas e uma pedra roxa;
  - `cetroCeleste`: cabo claro, duas asas e uma estrela;
  - sem `id` (os moradores), a esfera azul de antes.
- O laço dos cravos da maça trocou a variável `k` por `i`, para não esconder o `k` novo (regra `no-shadow`).

**Roupa das classes.** Opções novas no `PESSOAS`:

| Opção | O que desenha | Classes |
| --- | --- | --- |
| `barra` | faixa bordada na beirada da túnica, com losangos (só com `saia`) | Mago, Vidente, Arcanjo, Sábio, Sacerdote, Arquimago, Erudito e Sumo Sacerdote |
| `avental` | avental de couro com alças, costura, bolso, marcas de fogo e rebites | Forjador e Mestre Forjador |
| `contas` | colar de contas com uma conta maior e uma borla vermelha | Monge e Mestre Asceta |
| `frascos` | um frasco no cinto para cada cor da lista | Alquimista (2) e Grão-Alquimista (3) |
| `bolsa` | bolsa de moedas no cinto, com cordão e moeda de ouro | Feirante |

Algumas classes também passaram a usar opções da 0.20.6: `ombreiras` no Espadachim, Cavaleiro Rubro, Guardião, Lorde
Rubro e Baluarte Sagrado, e `metal` no Espadachim e no Guardião. A `barra` fica dentro do recorte da saia, em
`pesPernas`. Os frascos, a bolsa e o avental vêm depois da fivela, em `pesTronco`, e as contas vêm depois da gola,
antes do lenço.

**Montarias.** `montaria(c, tipo, desenharCavaleiro, o)` foi escrita de novo. O `o` é o mesmo do herói, e as duas
chamadas (`G.texturaHeroi` e `G.arte.boneco`) passam ele.
- O bicho fica de lado, virado para a direita, com a luz do alto à esquerda.
- Ordem do desenho:
  1. cauda;
  2. pernas de longe (mais escuras), pernas de perto e o cavaleiro (`desenharCavaleiro()`, em (16, 6)). O corpo cobre
     o alto das pernas e as pernas do herói;
  3. corpo e pescoço numa forma só, com a anca, a paleta e a barriga;
  4. crina (só o cavalo), orelha ou chifre de longe, cabeça com o arreio, orelha de perto e olho;
  5. manta vermelha com borda de ouro, sela, a perna do herói no estribo e o estribo;
  6. rédeas do freio até a mão direita do herói, em (47,5; 49,6) no canvas montado.
- Cavalo (`#8a5a32`): crina e topete escuros, mancha branca da testa ao focinho, narina e boca.
- Cervo (`#b07c50`): pintas claras, barriga e rabo brancos, focinho claro com nariz escuro e os chifres vermelhos
  (`ramos`).
- Lobo (`#8f929c`): barriga e focinho claros, pelo em zigue-zague na barriga, rabo peludo com a ponta clara, um dente
  e olho amarelo. O corpo fica 0,8 mais baixo.
- A perna do herói usa `calca` e `botas`. Com `saia`, a túnica (e a `barra`, se tiver) cai sobre o flanco.
- Os cascos e as patas acabam em y = 75,6, onde o `G.origemHeroi` põe o chão. O canvas continua 74 × (80 + 12).

**Exportação.**
- `exportar.js` passa `chapeuId` nas imagens de referência dos chapéus.
- Há uma pasta nova, `referencia/armas`, com cada uma das 44 armas na mão do herói (`corArma` e `armaId`), e a folha
  `catalogo/ref-armas.png`.
- O `LEIA-ME.md` agora conta 112 imagens de referência (eram 68).

**Custo medido** (iPhone 13 simulado com o processador 4 vezes mais lento; o menor tempo de 7 rodadas):
- O herói só é desenhado quando muda a classe, uma peça visível, a cor da roupa ou a montaria. Nas 31 classes, cada
  uma com chapéu, enfeite de rosto e arma:
  - a pé, 1,8 ms por herói (antes, 0,7 ms);
  - montado, 2,9 ms por herói (antes, 1,1 ms).
- As 41 pessoas e as 31 figuras das classes (`G.arte.desenhar`): 46 e 36 ms, contra 44 e 37 ms na 0.20.6.
- `G.criarTexturas`: de 1,21 a 1,42 s, contra 1,23 a 1,45 s na 0.20.6 (3 rodadas de cada, alternadas). Não mudou.
- Memória das texturas na tela de um celular: 14,1 MB (280 texturas), igual.
- O `texturas.js` passou de 572 KB para 628 KB. Compactado, foi de 146 KB para 160 KB.

Com este lote, a v0.20 está completa: toda a arte do jogo foi desenhada de novo com luz e sombra.

## 28. Som e música (v0.21)

Todo o som é gerado por código com a Web Audio API (`js/som.js`), como a arte: nenhum arquivo é baixado e o jogo
funciona sem internet. O estilo escolhido é **fantasia suave**: harpa, sinos, flauta e madeira, com um eco curto.
Vem em 4 lotes:

| Lote | O que muda | Versão |
| --- | --- | --- |
| 1 | Motor de som, volumes separados e sons da interface | v0.21.1 ✅ |
| 2 | Luta: golpes por arma, acerto crítico, dano, magias por elemento, passos e montaria | v0.21.2 ✅ |
| 3 | Mundo: vozes dos monstros, ambiente (dia, noite, água, vento, caverna), refino, forja e teleporte | v0.21.3 ✅ |
| 4 | Música: temas da cidade, campos, caverna, Ruínas, noite e chefe, e músicas curtas de vitória e nível | v0.21.4 ✅ |

### 28.1 Lote 1: motor de som e interface (v0.21.1)

**Caminho do som.** Cada som passa por um ganho próprio (×2, a base dos volumes de cada som) e vai para:
- `efeitos` (`G.opcoes.efeitos`) e, menos nos sons "secos", para o `eco` (convolução com 1,6 s de ruído que some
  aos poucos, 22% do volume dos efeitos);
- `musica` (`G.opcoes.musica`) fica pronta para o lote 4;
- os dois vão para o `geral` (`G.volume()`, que já respeitava o mudo) e um limitador (`DynamicsCompressor`, a partir
  de −10 dB) antes do alto-falante.

**Celular.**
- O `AudioContext` só é criado no primeiro toque (`pointerdown`, `touchend`, `keydown` ou `click`). No mesmo toque o
  jogo toca um som mudo, porque o iPhone pede.
- `visibilitychange`: com o jogo escondido, o contexto é suspenso; ao voltar, continua.
- No máximo 16 vozes ao mesmo tempo. Cada som tem um intervalo mínimo para repetir (`espera`, de 40 a 700 ms).

**Instrumentos** (todos recebem o tempo de início, a frequência e o volume):
- `harpa`: triângulo com dois harmônicos e um filtro passa-baixa que vai fechando, como corda dedilhada;
- `sino`: parciais em 1; 2,76; 5,4 e 0,5 × f, que dão o brilho de metal (celesta);
- `flauta`: entrada macia, sopro de ruído no começo e vibrato de 5,2 Hz;
- `madeira`: um "toc" curto que desce de tom (os botões);
- `sopro`: ruído filtrado curto (brilho das moedas, raspão de metal ao equipar).

**Sons** (`G.som.tocar(nome)`):

| Nome | Quando toca | Como é |
| --- | --- | --- |
| `clique` | qualquer botão da interface, se o botão não tocou outro som | madeira baixinha |
| `abrir` / `fechar` | `ui.abrir` e `ui.fechar`, só quando a janela muda de estado | duas notas de harpa, subindo ou descendo |
| `fala` | `ui.dialogo` abre | duas notas de harpa |
| `item` | pegar um item do chão; amostra quando mexe no volume | harpa G5 e D6 |
| `moedas` | o dinheiro mudou desde a última `ui.atualizar` (comprar, vender, prêmios) | três sinos agudos e brilho |
| `equipar` / `tirar` | `equipar` e `desequipar` | raspão de metal, sino e harpa |
| `erro` | `ui.log` do tipo `perigo` (falta dinheiro ou SP, teste falhou, refino quebrou...) | duas notas graves de harpa, sem eco |
| `nivel` | `efeitoNivel` com texto que começa com "Nível" | arpejo de harpa e acorde de sinos |
| `missao` | `efeitoNivel('Missão concluída!')` | flauta subindo, harpa e sino |
| `brilho` | as outras comemorações do `efeitoNivel` | três sinos |
| `conquista` | aviso de conquista | sinos e harpa |

- `G.som.nota(f)`: nota de harpa, usada no teste do Bardo. `G.som.melodia(lista)`: a melodia da festa do fim.
- O som antigo (osciladores triangulares soltos em `ui.js`) saiu. Com ele saíram 5 erros do ESLint em `ui.js`
  (variável usada antes de ser declarada).
- `G.som.aplicarVolumes()` é chamado quando a janela de Opções muda um volume.

**Opções.** `G.opcoes` ganhou `efeitos` (0,8) e `musica` (0,5), guardados com as outras opções. A janela tem as
barras "Efeitos" e "Música" abaixo do volume geral.

**Medidas** (gravando cada som num `OfflineAudioContext`, com os volumes de fábrica):
- pico de 0,07 (clique) a 0,38 (missão), sem estourar;
- duração de 0,05 s (clique) a 1,7 s (nível);
- `js/som.js` tem 12 KB. Nada é criado antes do primeiro toque, então a abertura do jogo não muda.

**Conserto.** `G.VERSAO` ficou em 0.20.6 na versão 0.20.7. Agora é 0.21.1.

### 28.2 Lote 2: luta, magias e passos (v0.21.2)

**Instrumentos novos** (sem eco, para a luta não embolar):
- `vento(t, f0, f1, v, dur, q)`: ruído num passa-faixa que corre de f0 a f1 (o "vush" dos golpes e das esquivas);
- `baque(t, f0, f1, v, dur)`: seno que despenca de tom (pancada, dor, terra, passos em pedra);
- `silvo(t, f0, f1, v, dur, tipo)`: oscilador que desliza de tom (raio, falcão, flecha);
- `escuro(t, f, v, dur)`: dois tons graves meio desafinados (sombra).

**Onde o jogo toca** (`js/jogo.js`):

| Momento | Som |
| --- | --- |
| `heroiAtaca`, corpo a corpo | `G.som.golpe(this.tipoArma())`: `golpeCorte`, `golpeLeve`, `golpePesado`, `golpeMagico` ou `soco` |
| `heroiAtaca`, com arco | `arco` |
| `danoFisico` errou | `errou` |
| `aplicarDano` (menos dano sem faísca: veneno, sangramento, revide, encantamento) | `acerto`, ou `critico` quando o número é grande |
| `monstroAtaca` / `sofrer` | `esquiva`, `bloqueio` (Escudo de Gelo, Fé, Barreira) ou `dor` |
| `matar` | `derrota` |
| `iniciarConj` com conjuração | `conjurar` |
| `finalizarHab`, depois do efeito | `G.som.hab(id, tipo)` |
| `atualizarHeroi` andando | `somPasso`: um passo a cada 0,9 quadrado (0,75 montado) |

**Habilidades.** A tabela `HAB_SOM` em `js/som.js` cobre 98 das 109 habilidades ativas: 94 com um som, por grupo (fogo,
meteoro, gelo, raio, terra, luz, cura, grito, arcano, sombra, veneno, arco, especial, canção, furto, moedas,
armadilha, ave, montaria). As 11 que faltam são de reforço (Guarda Firme, Bênção, Corpo de Ferro...) e tocam `buff`.
Sentar, forjar, preparar poções e transmutar ficam quietas (`nenhum`): o lote 3 dá som à forja.

**Passos.** A letra do chão vem de `G.TIPOS[G.mapa.tipo[y * W + x]]`: grama, bosque e capim → `passoGrama`;
terra, areia e água → `passoTerra`; calçamento e pedra → `passoPedra`; caverna e rocha → `passoCaverna` (o único
com eco). Com a montaria, `trote` (duas batidas de madeira).

**Medidas** (com os volumes de fábrica, num `OfflineAudioContext`):
- passos: pico de 0,02 a 0,03, bem abaixo do resto;
- golpes, errou e esquiva: 0,05 a 0,12;
- acerto 0,11; crítico 0,21; dor 0,16;
- magias de 0,08 (especial) a 0,53 (meteoro, a mais forte, com o limitador segurando).
- A `espera` de cada som (70 a 300 ms) segura as rajadas: Punho Triplo, Chuva de Flechas e magias em área não
  empilham dezenas de sons.

### 28.3 Lote 3: vozes, ambiente, ofícios e viagem (v0.21.3)

**Vozes dos monstros.** `G.som.voz(id, momento, chefe)` toca a fala da família do monstro. Os momentos são:
- `alerta`: quando o monstro agressivo vê o herói (o "!" em `atualizarMonstro`);
- `ataque`: 35% das vezes que um golpe do monstro acerta, em `monstroAtaca`;
- `morte`: em `matar`, menos o Alvo de Treino.

Cada monstro tem uma família e um tom (`VOZ`, em `js/som.js`). Os chefes tocam com tom × 0,7. Cada vez varia ±6%.

| Família | Monstros | Como é |
| --- | --- | --- |
| `gosma` | gosminhas, Gosma de Âmbar, Rei Gosma | senos que sobem rápido ("blub") |
| `bicho` | lebrinha, tatu, morcegos | guincho |
| `planta` | cogumelo, toquinho, espantalho | madeira e folhas |
| `inseto` | besouro, vespas, aranha, vaga-lume, escorpião | zumbido (serra com tremolo) |
| `fera` / `uivo` | lobo, cervo, quimera / Lobo da Lua | rosnado; o Lobo da Lua uiva no alerta |
| `ave` / `coruja` | corvo, harpia / Coruja Sombria | grasnado com filtro de vogal / pio "huu-huu" |
| `fada` | fada | sininhos descendo |
| `pedra` | golems, sentinela, Colosso, Guardião Mineral, Titã | baque grave e ronco de pedra; desmorona na morte |
| `cristal` | Caranguejo de Cristal, Serpe | tilintar; estilhaço na morte |
| `gente` / `cavaleiro` | saqueador, mineiro / escudeiro, Cavaleiro Caído | voz ("ah", "uh") com dois filtros de vogal; armadura |
| `fantasma` | espectro | gemido com vibrato lento |

Cada família e momento tem uma `espera` (alerta 350 ms, ataque 450 ms, morte 120 ms), então um bando não grita junto.

**Ambiente.** O jogo chama `G.som.ambiente(mapa, G.faseDia(), aguaPerto, escuro)` a cada 0,5 s.
- Há quatro camadas contínuas: ruído de 4 s em laço, diferente em cada lado, passando por um filtro:
  - `vento`: passa-baixa em 520 Hz; nas Ruínas, passa-faixa em 900 Hz;
  - `folhas`: passa-faixa em 2.600 Hz;
  - `agua`: passa-faixa em 850 Hz;
  - `ronco`: passa-baixa em 140 Hz.
- A cada chamada, o volume e o filtro de cada camada vão devagar até um novo valor sorteado. Por isso o vento sobe
  e desce.
- Há eventos soltos, cada um vindo de um lado (`StereoPanner`): passarinhos (dia), grilos (entardecer e noite),
  coruja (bosque à noite), gotas e morcegos (caverna), sinos ao longe (Valdora e Ruínas), falcão (colinas).
- Cada mapa tem um `PERFIL`, com o nível das camadas e o intervalo de cada evento. Um mapa sem perfil usa vento leve,
  ou a caverna se for escuro.
- `aguaPerto()` conta as casas de água num quadrado de 9 × 9 em volta do herói (14 casas = volume cheio).
- Com mais de 9 vozes tocando, os eventos do ambiente esperam. Isso deixa espaço para a luta.
- O ambiente passa pelo bus de efeitos, então a barra de Efeitos controla ele também.

**Ofícios e viagem:**

| Momento | Som |
| --- | --- |
| `refinar` | `refinoOk`, `refinoSalvo` (Pedra Encantada) ou `refinoQuebra`: duas marteladas e o resultado |
| `efeitoFab(ok, forja)`: forja e o teste do Forjador | `forja` / `forjaFalha` |
| `efeitoFab(ok, false)`: poções, o teste do Alquimista e a Transmutação | `pocao` / `pocaoFalha` |
| teleporte das Guardiãs e Pena de Retorno | `teleporte` |
| portal entre mapas | `portal` |
| `morrer` / `reviver` | `desmaio` / `reviver` |

**Peças novas:**
- `bigorna`: parciais de metal em 1.180 Hz, um baque e um raspão;
- `estilhaco`: ruído agudo e sinos soltos;
- `bolhas`: senos curtos que sobem;
- `rosnado`: serra num passa-baixa, com o tom tremendo a 23 Hz;
- `zumbido`: serra com tremolo de 38 Hz;
- `gemido`: seno com vibrato largo;
- `grito`: serra com dois filtros de vogal.

**Ajustes:**
- O aviso de erro do registro (`ui.log` do tipo `perigo`) não toca logo depois de um som que já conta a falha:
  refino quebrado ou salvo, forja ou poção falhando, ou o herói caindo (`G.som.contouAgora()`).
- `MAX_VOZES` passou de 16 para 28. Cada nota de sino conta uma voz, e um refino com moedas e conquista juntos
  passava de 16.

**Medidas** (com os volumes de fábrica):
- vozes: pico de 0,05 a 0,25 (desmoronar do golem);
- refino e forja: 0,25 a 0,33;
- teleporte 0,26;
- ambiente: 0,03 a 0,05, bem por baixo do resto.

### 28.4 Lote 4: música (v0.21.4)

**Como os temas são escritos.** Cada tema em `TEMAS` (`js/som.js`) tem:
- andamento (`bpm`) e tempos por compasso;
- um acorde por compasso (`'C G Am Em ...'`);
- a melodia em texto, como `'E5:2 G5:1 R:1'` (nota e duração em tempos; `R` é pausa).

Ao carregar, o jogo confere que a melodia tem o mesmo número de tempos que os acordes.

**Tocador.** Um `setInterval` de 100 ms agenda as notas dos próximos 0,3 s, em passos de meio tempo:
- baixo no primeiro tempo e cordas (quando o tema tem) segurando o compasso;
- o acompanhamento de cada tema (`valsa`, `colcheias`, `subida`, `lento`, `batalha`) e o tambor;
- a melodia. Na 1ª volta ela vai no primeiro instrumento; na 2ª, no segundo (sino uma oitava acima); a 3ª volta é
  só acompanhamento.

Mais detalhes:
- Se o navegador segurar o relógio (aba em segundo plano), o tocador não despeja as notas atrasadas: recomeça do
  agora.
- As notas da música não contam no limite de vozes dos efeitos (`destinoMus` desvia a saída das vozes para a faixa
  do tema).
- A música tem o próprio envio para o eco (`ecoMus`, 30% do volume da música), então soa com eco mesmo com os
  efeitos no zero.

| Tema | Onde | Tom e andamento | Instrumentos |
| --- | --- | --- | --- |
| `cidade` | Valdora, de dia | dó maior, 3/4, 100 bpm, 16 compassos | flauta (2ª volta: sinos), harpa em valsa |
| `campos` | Campina, Bosque, Colinas, de dia | sol maior, 4/4, 112 bpm, 16 compassos | flauta (2ª: harpa), harpa em colcheias, tambor |
| `noite` | cidade e campos, das 18h às 6h (`G.ehNoite()`) | lá menor, 70 bpm, 8 compassos | sinos (2ª: flauta), cordas, harpa subindo |
| `caverna` | os dois andares da caverna | ré menor, 60 bpm, 8 compassos | flauta grave, cordas, harpa espaçada |
| `ruinas` | Ruínas Celestes | mi lídio, 80 bpm, 8 compassos | sinos (2ª: flauta), cordas |
| `chefe` | um chefe com o herói como alvo, e mais 4 s | mi menor, 132 bpm, 8 compassos | flauta, baixo em colcheias, tambor em todo tempo |

**Troca de tema.** O jogo chama `G.som.musica(this.temaMusica())` junto com o ambiente, a cada 0,5 s.
- O tema novo entra em cerca de 1 s.
- O velho some em cerca de 2 s e continua tocando enquanto some.
- Com a música no zero (ou o som todo no mudo), `musica()` para o tema e o tocador fica parado.

**Vinhetas.** `G.som.vinheta(nome)` toca na faixa da música e abaixa o tema para 15% enquanto dura.
- `nivel` (2,4 s): arpejo de harpa, flauta e sinos em dó maior.
- `vitoria` (3,6 s): fanfarra de flauta (sol, sol, sol, ré#, fá, sol) sobre baixo e tambor, terminando num acorde
  de dó maior.
- `efeitoNivel` toca `nivel` para "Nível...", e `vitoria` para Chefe derrotado, Invasão contida, Teste completo e
  Renascido.
- Com a música desligada, `vinheta()` devolve false e o jogo toca o efeito de antes (`nivel` ou `brilho`).

**Opções.** O aviso "As músicas chegam numa próxima versão" saiu da janela de Opções.

**Medidas:**
- com a música em 0,5 (o padrão), os temas ficam com pico de 0,13 a 0,19 e RMS de 0,016 a 0,029, abaixo dos efeitos
  (o tema toca a 70% da faixa da música);
- vinhetas: 0,19 (nível) e 0,31 (vitória);
- no teste com o celular simulado, os quadros por segundo foram os mesmos com e sem som (32 e 31).

## 29. Tela inicial (v0.22)

| Lote | O quê | Versão |
| --- | --- | --- |
| 1 | Tela de título desenhada, música de abertura, menu, 3 espaços de personagem | v0.22.1 ✅ |
| 2 | Criação do boneco (pele, penteado, cor do cabelo, barba) e cabelo no Seu Abílio | v0.22.2 ✅ |
| Extra | Tela nova: abertura, cenário vivo, menu de madeira, cartões, criação sem roupa de classe | v0.22.3 ✅ |

### 29.1 Lote 1: título, menu e espaços (v0.22.1)

**Espaços** (`js/dados.js`):
- `G.ESPACOS = 3`.
- `G.chaveEspaco(n)` dá a chave do espaço: o espaço 1 usa `eluria-save-v1`, a chave de sempre (o save de antes vira o
  espaço 1 sem migração); os outros usam `eluria-save-v1-2` e `eluria-save-v1-3`.
- `eluria-espaco` guarda o espaço em uso (o último jogado).
- `eluria-espacos` guarda quando cada espaço foi salvo (`{ n: Date.now() }`). Isso fica fora do personagem, então
  salvar duas vezes seguidas grava o mesmo personagem.
- Ao abrir o jogo, `G.espaco` é o espaço em uso. Se ele estiver vazio, vira o espaço com personagem jogado há menos
  tempo.
- `G.carregar()`, `G.salvar(p)` e `G.apagar(n)` usam o espaço em uso.
- `G.importarSave(s, n)` guarda no espaço n e passa a usar ele.
- `G.resumoEspacos()` devolve `[{ n, p, quando, quebrado }]` para a lista.
- `G.espacoLivre()` dá o espaço em uso se ele estiver vazio, senão o primeiro vazio, senão 0.

**Cena** (`js/jogo.js`):
- `G.espacoCarregado`: de qual espaço é o personagem que a cena tem. Ele é marcado ao abrir o jogo e zerado quando
  esse personagem é apagado na tela inicial.
- `abrirEspaco(n)` carrega o espaço n e reinicia a cena no mapa dele, do mesmo jeito que `novoJogo`.
- Continuar com o espaço que a cena já tem chama `comecar()`, como antes. Isso é instantâneo.
- Enquanto a tela inicial está aberta (`!this.jogando`), o ambiente fica mudo e toca o tema `titulo`.

**Tela** (`index.html`, `js/ui.js`):
- `#tituloFundo` é um canvas desenhado uma vez a cada tamanho de tela. Tem:
  - céu em degradê, 70 estrelas, sol com brilho;
  - três camadas de montanha, com um gerador de números fixo para o desenho ser sempre o mesmo;
  - o castelo (morro, muralha com ameias, 4 torres com telhado, bandeiras e janelas acesas);
  - campo com névoa e 26 pinheiros.
- Por cima, a cerca de 30 quadros por segundo: 6 nuvens desenhadas uma vez e andando, e 22 vaga-lumes. A animação
  para quando a tela inicial fecha.
- No celular em pé, o horizonte fica em 47% da altura. Assim o castelo aparece entre o nome do jogo e o painel, que
  fica embaixo.
- Painéis: `menuInicio`, `painelPers`, `formInicio`, `painelSobre` e `confIni` (confirmação). Só um aparece por vez.
- `formInicio`, `inNome` e `btJogar` continuam com os mesmos nomes; sem nenhum personagem, o jogo abre direto neles.
- O retrato de cada espaço usa `G.texturaHeroi(cena, p)` desenhado num canvas de 112 × 128.
- As Opções abrem por cima da tela inicial (`body.naTela`). Nela, "Salvar em arquivo" some, porque ainda não há
  personagem em uso. "Abrir arquivo" guarda o personagem no primeiro espaço vazio e recarrega a página.
- O botão "Voltar à tela inicial", nas Opções do jogo, salva e recarrega a página.

**Música de abertura** (`TEMAS.titulo`, `js/som.js`): fá maior, 76 bpm, 8 compassos (F C Dm B♭ F C B♭ C), com
flauta (na 2ª volta, sinos), cordas e harpa subindo.

### 29.2 Lote 2: criação do boneco (v0.22.2)

**Dados** (`js/dados.js`):
- `G.APARENCIA` tem as listas `[id, nome]`:
  - `peles`: 6 cores;
  - `penteados`: curto, espetado, longo, rabo, coque, tranças;
  - `cabelos`: 8 cores;
  - `barbas`: sem, curta, longa.
- `p.visual = { pele, cabelo, penteado, barba }` fica no save. `G.novoEstado(nome, visual)` recebe o visual escolhido.
- `G.visualValido(v)` só aceita o que está nas listas; o que faltar volta a `G.visualPadrao()`, o visual de antes
  (pele `#f0c6a0`, cabelo `#6b3e22` curto, sem barba). Por isso o save continua na versão 10: o save antigo ganha
  o visual padrão ao carregar.

**Desenho** (`js/texturas.js`):
- `montarHeroi(p, op)` junta a roupa da classe, os equipamentos, a tinta e o visual.
  - Penteado `longo` vira `cabeloLongo`; os outros, menos `curto`, viram `penteado`.
  - `espetado` debaixo de chapéu vira curto.
  - A barba usa a cor do cabelo um pouco mais escura, e `barbaLonga` na longa.
- A chave da textura termina com o visual, então cada visual tem a sua textura.
- `G.desenharHeroiEm(c, p, op)` desenha o herói a pé num canvas 2D. Com `op.classe` e `op.armaDaClasse` ele usa a
  roupa e a arma de mostruário da classe, sem equipamentos nem tinta: é a prévia da tela de criação.
- O penteado espetado é novo (`pesCabelo`): 6 pontas para cima e para os lados, com riscos de mecha.

**Tela** (`index.html`, `js/ui.js`):
- `#criaBoneco` fica dentro de `formInicio`, antes do nome. Na v0.22.2 tinha setas de roupa de classe; na v0.22.3
  elas saíram (ver 29.3).
- O sorteio põe barba em 1 de cada 3.
- Ao começar, `cena.comecar(nome, visual)` ou `cena.novoJogo(nome, visual)` grava o visual no personagem.

**Seu Abílio** (`js/chapeus.js`):
- A opção "Mudar o cabelo ou a barba" leva a penteado, cor do cabelo ou barba. Cada mudança custa `G.PRECO_CABELO`
  (800 moedas).
- A prova usa `G.provaVisual` (por exemplo `{ penteado: 'coque' }`), do mesmo jeito que `G.provaTinta`.
- Fechar o diálogo, desistir ou voltar tira a prova.

### 29.3 Tela nova (v0.22.3)

Feita a partir das imagens de prévia aprovadas.

**Abertura** (`#abertura`, `body.abrindo`):
- Com `abrindo`, o painel some e o nome do jogo fica grande e brilha.
- `#toqueIni` pisca. Um toque em qualquer lugar da tela (ou Enter, espaço ou Esc) tira a abertura. O painel entra
  com `.entrando`: ele sobe e os botões aparecem em sequência. Com "reduzir movimento" ligado, não há animação.
- O painel por baixo já está pronto (menu ou criação), então nada muda no caminho dos botões.
- Num navegador controlado por programa (`navigator.webdriver`, os testes automáticos), a abertura é pulada.
  `#abertura` no endereço mostra a abertura assim mesmo.

**Cenário** (`fundoTitulo`, `js/ui.js`):
- Bandeiras e janelas do castelo saíram do desenho fixo. A cada quadro, as bandeiras balançam (curvas com seno) e
  as janelas ganham um brilho que vai e volta.
- 3 pássaros batendo as asas.
- Uma estrela cadente a cada 6 a 13 segundos.
- `fundoTitulo.heroi(p)` põe o herói de pé no campo, em 75% da altura no celular em pé. `heroi(null)` faz ele sumir
  devagar.
- `aCadaQuadro(fn)` chama `animarVivos` no mesmo quadro, uns 30 por segundo.

**Heróis vivos:**
- `imagemHeroi(p)` desenha o herói uma vez, 6 pontos por unidade, e guarda até 40.
- `pintarHeroi` copia essa imagem com a respiração (altura ±1,8%, presa nos pés) e, a cada 4,3 s, pisca 150 ms com
  `G.piscarHeroi`, que pinta pálpebras da cor da pele sobre os olhos (16,2 e 23,8; 19,1). Quem usa enfeite de rosto
  não pisca.
- `viver(canvas, p, l, a, pedestal, vazio)` registra o canvas. Só os visíveis são redesenhados.
- Usam isso:
  - o retrato do Continuar (`#cvCont`);
  - os cartões;
  - a prévia da criação (`#cvPrevia`, 140 × 172).
- O espaço vazio mostra a silhueta de um Aprendiz com um "+".

**Visual:**
- Painel `#caixaInicio` de pergaminho com borda dupla (couro e ouro).
- Botões `.madeira`, com `.verde` no Continuar e no Começar, e ícones em SVG.
- Botões claros `.claroIni` para Voltar, Opções, Sobre e Cancelar.
- Cartões `.espaco` em grade de 3, com as classes `.jogar` e `.apagar` de antes.
- Na criação, o nome do jogo encolhe (`body:has(#formInicio:not([hidden]))`) para tudo caber no celular.
- A prévia usa `G.novoEstado('', visual)`: a roupa de Aprendiz, a faca e a roupa de algodão do começo.

---

## 30. Prédios e chefes com imagens prontas (v0.23)

### 30.1 Prédios (v0.23.0)

São as primeiras imagens do jogo que não vêm de código. Usam a troca de imagens da v0.19.4.

**Imagens** (`assets/novas/`): `casaVermelha`, `casaAzul`, `casaVerde`, `templo`, `torre` e `fonte`.
- Geradas no Higgsfield com o desenho de `assets/4x/predios/` como referência. A casa azul nova serviu de modelo
  de acabamento para as outras.
- A `casaVerde` gerada veio com o telhado errado. A do jogo é a `casaVermelha` nova com telhado e venezianas
  pintados de verde, esticada para o espaço de 5 × 4 casas.
- A pedra da `torre` teve a cor acertada pela média da original, para combinar com os muros.
- `muro`, `muroX` e `muroY` continuam em código, porque os pedaços precisam se encaixar sem emenda.

**Encaixe:** a parte opaca da imagem nova ocupa o mesmo retângulo da parte opaca da original. A sombra no chão é o
losango de `sombraPredio`. São 4 pontos por unidade (o jogo usa 2 no celular e 3 no computador) e 256 cores.

**Reserva** (`assets/reserva.js`):
- `carregarTrocas` tenta o PNG, depois o PNG com `crossOrigin` e, por último, a cópia em texto da reserva.
- A reserva só é baixada quando o navegador não deixa usar os PNG (`file://` ou moldura protegida).
- Depois de trocar uma imagem ou mudar a lista, rode `node assets/embutir.js`.
- Sem PNG e sem reserva, o jogo usa o desenho em código.

### 30.2 Chefes (v0.23.1)

`reiGosma`, `rainhaVespa`, `colosso`, `serpe` e `tita`, em `assets/novas/`.
- Mesmo personagem, pose e lado para onde olha; mais detalhes que o desenho em código.
- **Encaixe:** a imagem não é esticada. Ela ocupa a mesma área da original, com os pés na mesma altura e o centro no
  mesmo lugar, sem sair da tela do desenho.
- São 4 pontos por unidade em cor cheia: com 256 cores, a gosma ficava com faixas.
- O `colosso` foi clareado (gama 0,78 e cor 12% mais forte) para se destacar do chão das Colinas.
- A sombra no chão continua sendo a do jogo.

### 30.3 Textos nos chefes (v0.23.2)

`numero()` manda para `numeroComNome()` quem tem `nomeTxt` (os chefes).
- `!` e `!!`: acima do nome, com letra maior, e ficam 0,5 s parados antes de sumir.
- Números: à direita do corpo. Palavras: à esquerda. A borda de dentro do texto começa a 36% da largura do desenho.
- Cada lado tem sua fila: quem chega com outro ainda no ar nasce 18 pontos mais baixo (até 4 posições).
- A subida é cortada para parar 4 pontos antes do nome.
- Dano forte (crítico e habilidades) não leva mais "!", em nenhum monstro: só letra maior e cor.

### 30.4 Contorno fino nos monstros (v0.23.3)

Os 33 monstros comuns e o `toquinhoToco` (Toquinho disfarçado) continuam em código, com linha mais fina.
- `FINOS` (em `js/texturas.js`) tem a cor da linha de cada um: um tom escuro da cor do corpo.
- Enquanto um deles é desenhado, `tomLinha` guarda essa cor. `contorno`, `pinta` e `traco` leem dela a cor, e
  `espessura(lw)` dá 55% da grossura (no mínimo 0,9). Fora disso `tomLinha` é `null` e nada muda.
- Linhas com menos de 1,2 em `contorno` são detalhe (boca) e ficam como eram. Sobrancelhas também.
- As cartas usam o mesmo desenho, então mudam junto.
- Monstro novo: ponha a cor dele em `FINOS`. Traço feito à mão (`c.stroke()`) deve usar `corLinha()` e `espessura(lw)`.

### 30.5 Contorno fino nas pessoas e montarias (v0.23.4)

- `pessoa` e `montaria` passam por `comLinhaFina`, que liga `tomLinha` com `LINHA_GENTE` (marrom quente).
- A cor é uma só para todos, porque o herói troca de roupa, chapéu e tinta.
- Se `tomLinha` já tem cor (Saqueador, Escudeiro, Mineiro, Cavaleiro Caído), ela é mantida.
- Traço duplo (escuro por baixo, cor por cima): a parte escura que sobra dos lados fica com 60% da largura.

### 30.6 Contorno fino no cenário e nos companheiros (v0.23.5)

- `FINOS_COMPANHEIROS` (5) usa a grossura dos monstros (`FINA`, 55%); `FINOS_CENARIO` (26) usa 65%.
- `afinar(lista, grossura)` liga `tomLinha` e `fina` durante cada desenho.
- Tronco de árvore: `contornoCom(..., LINHA_TRONCO)`, para não ficar com a linha verde da copa.
- Continuam com `OUT`: `muro`, `muroX` e `muroY` (encaixe sem emenda), ícones de itens e efeitos.

## 31. Lançamento (v0.24.0)

- `lib/fontes.css`: Cinzel 700 e Nunito variável (só letras latinas), em base64, para funcionar também em `file://` e em moldura.
- `lib/LICENCAS.txt`: Phaser (MIT), Cinzel e Nunito (SIL OFL 1.1). Vai dentro do pacote.
- `itch/empacotar.js`: lê os arquivos usados no `index.html` e em `assets/trocas.js`, confere que nada vem de fora e monta
  o ZIP com o `index.html` na raiz. O ZIP não entra no git.
- O save fica em `localStorage`, separado por site. Para levar um personagem de um site a outro: "Salvar em arquivo" e
  "Abrir arquivo".
- v0.24.1: `#alvo .topo` quebra a linha quando nome e nível não cabem lado a lado. Em `ui.layout`, se o `#rastro` passar do
  topo do `#rodape` (celular deitado), ele vai para a esquerda do mini-mapa.
