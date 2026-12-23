# Reinos de Elúria (nome provisório)

Protótipo de RPG de ação com visão isométrica, inspirado nos MMORPGs clássicos.
Roda direto no navegador, no computador ou no celular.

## Como jogar

- **Andar:** toque (ou clique) no chão. Segure e arraste para continuar andando.
- **Atacar:** toque num monstro. O personagem vai até ele e ataca sozinho.
- **Conversar:** toque num NPC.
- **Pegar itens:** toque no item no chão, ou passe por cima dele.
- **Trocar de mapa:** entre num portal brilhante nas saídas da cidade.
- **Barra de atalhos:** 6 espaços embaixo (teclas `1` a `6`) para habilidades e itens.
  Segure o dedo num espaço para limpar.
- **Habilidades:** botão do livro (tecla `H`).
- **Atributos:** botão da espada (tecla `A`).
- **Mochila:** botão da bolsa (tecla `I`).
- **Diário de Missões:** botão do pergaminho (tecla `J`). A missão que você está seguindo
  aparece embaixo do mini-mapa; toque nela para abrir o Diário.
- **Mapa grande:** toque no mini-mapa (tecla `M`).

O progresso é salvo automaticamente no navegador. Cabem 3 personagens, cada um no seu espaço.

## O que tem na versão 0.24.2 (créditos)

- **Autoria nos créditos:** "Criado por: Alan Alves".

## O que tem na versão 0.24.1 (quadro do alvo)

- **Nome inteiro do monstro** no quadro do alvo: antes 34 dos 39 nomes apareciam cortados e o nível saía para fora.
- **Celular deitado:** com um alvo escolhido, o quadro da missão vai para o lado do mini-mapa, sem ficar atrás dos botões.

## O que tem na versão 0.24.0 (pronto para o itch.io)

- **Letras do jogo guardadas no próprio jogo:** nada mais é buscado de outros sites.
- **Tela de créditos,** em "Sobre", com as licenças do que o jogo usa (`lib/LICENCAS.txt`).
- **Pacote para o itch.io:** `node itch/empacotar.js` monta o ZIP. O texto da página, a capa, as fotos e o passo a passo ficam em `itch/`.

## O que tem na versão 0.23.5 (contorno fino no cenário)

- **Árvores, pedras, objetos e companheiros com contorno mais fino,** para combinar com os prédios, os monstros e as pessoas:
  - a linha é um tom escuro da cor de cada um (verde na copa das árvores, marrom no tronco e na madeira);
  - o cenário ficou com cerca de 65% da linha antiga, um pouco mais grosso que os personagens.
- Continuam com a linha antiga: o muro da cidade e os ícones dos itens.

## O que tem na versão 0.23.4 (contorno fino nas pessoas)

- **Herói, moradores e montarias com contorno mais fino,** como os monstros:
  - a linha tem cerca de metade da grossura e é marrom quente;
  - vale para todas as classes, chapéus, enfeites de rosto, armas na mão e penteados, e para o boneco da tela inicial.
- O rosto e o cabelo aparecem melhor.

## O que tem na versão 0.23.3 (contorno fino nos monstros)

- **33 monstros comuns com contorno mais fino,** para combinar com os chefes novos:
  - a linha tem cerca de metade da grossura;
  - em vez de quase preta, é um tom escuro da cor do próprio monstro (verde na Gosminha, azul no Caranguejo de Cristal).
- **Cartas:** os retratos dos monstros mudam junto.
- Poses, cores, olhos e bocas continuam iguais.

## O que tem na versão 0.23.2 (textos nos chefes)

- **O nome do chefe fica sempre livre:**
  - o "!" de quando ele percebe você aparece acima do nome;
  - os números de dano saem pela direita do corpo, e palavras como "Errou" e "Imune", pela esquerda;
  - vários textos ao mesmo tempo ficam um embaixo do outro, sem se misturar.
- **Dano forte sem "!":** o número continua maior e colorido, em todos os monstros.

## O que tem na versão 0.23.1 (chefes novos)

- **Os 5 chefes têm arte nova:**
  - Rei Gosma: gosma transparente com bolhas e moedas dentro, e coroa trabalhada;
  - Rainha Vespa: gola de pelo, asas com brilho e olhar de rainha;
  - Colosso de Âmbar: pedras empilhadas, rachaduras de âmbar aceso e cristais;
  - Serpe de Cristal: corpo de cristal facetado;
  - Titã da Fonte: mármore com emendas de ouro, ombreiras, cinto e braceletes.
- Tamanho, vida, ataques e prêmios continuam iguais.

## O que tem na versão 0.23.0 (prédios novos)

- **Os prédios de Valdora têm arte nova:** casas vermelha, azul e verde, templo, torre e fonte.
  - telhas uma a uma, paredes com textura, madeira nas casas e janelas acesas;
  - o templo tem telhado dourado com telhas, e a fonte tem pedra gasta e água com reflexo.
- O tamanho, a posição e os caminhos continuam iguais: só a aparência muda.
- As imagens foram feitas com o Higgsfield a partir dos desenhos do jogo e ficam em `assets/novas/`
  (cerca de 900 KB no total). Se alguma não carregar, o jogo usa o desenho antigo.

## O que tem na versão 0.22.3 (tela inicial nova)

- **Abertura com "Toque para começar":**
  - o nome do jogo aparece grande, com brilho dourado e "Um RPG de aventura" embaixo;
  - o seu último personagem fica de pé no campo, em frente ao castelo, respirando e piscando (sem nenhum
    personagem, aparece um Aprendiz);
  - no toque (ou com Enter no computador), a música começa e o painel sobe deslizando, com os botões entrando um
    de cada vez.
- **Cenário vivo:** as bandeiras do castelo balançam, as janelas tremeluzem, passam pássaros e, de vez em quando,
  cai uma estrela cadente.
- **Menu novo:**
  - painel de pergaminho com borda dourada e botões de madeira, cada um com o seu desenho;
  - o Continuar é verde e mostra o retrato do personagem, que também respira e pisca.
- **Personagens em cartões:** os 3 espaços lado a lado, cada boneco de corpo inteiro num pedestal de pedra. O
  espaço vazio mostra uma silhueta com um "+".
- **Criação do boneco:**
  - o boneco fica grande no centro, num pedestal, respirando e piscando, e as escolhas ficam em fileiras embaixo;
  - saíram as setas de roupa das classes: o boneco aparece só com a roupa de Aprendiz, a mesma com que o
    personagem começa.

## O que tem na versão 0.22.2 (tela inicial, parte 2 de 2: criação do boneco)

- **Monte o seu boneco ao criar o personagem**, vendo como fica na hora:
  - **pele:** 6 tons, de bem clara a bem escura;
  - **cabelo:** curto, espetado, longo, rabo de cavalo, coque ou tranças;
  - **cor do cabelo:** preto, castanho, castanho claro, loiro, ruivo, prateado, azul ou rosa;
  - **barba:** sem, curta ou longa (da cor do cabelo).
- **Ver com a roupa das classes:** as setas embaixo do boneco mostram como ele fica com a roupa, o chapéu e a arma de
  cada classe. O personagem continua começando como Aprendiz: é só para ver.
- **Sortear** monta um visual ao acaso.
- **O visual vale para sempre:** muda a classe, troca o chapéu, renasce, e o rosto e o cabelo continuam os seus.
  Debaixo de chapéu, o cabelo espetado fica curto, para as pontas não furarem o chapéu.
- **Seu Abílio, o Chapeleiro, agora também é cabeleireiro:** "Mudar o cabelo ou a barba" troca o penteado, a cor
  do cabelo ou a barba por 800 moedas cada. Ele mostra como fica antes de você pagar, igual à tintura de roupa.
- **Personagens de antes** ficam com o visual de sempre (pele clara, cabelo castanho curto, sem barba) e podem mudar
  o cabelo com o Seu Abílio.

## O que tem na versão 0.22.1 (tela inicial, parte 1 de 2)

- **Tela de título nova:**
  - um fundo desenhado no código: céu de fim de tarde com estrelas, o sol se pondo atrás das montanhas, o castelo
    de Valdora no morro com as janelas acesas, pinheiros, nuvens andando e vaga-lumes subindo;
  - o nome do jogo grande sobre o céu, e a versão certa (antes a tela mostrava "0.19.4");
  - uma música própria da tela inicial, calma, em fá maior. Ela começa no primeiro toque, porque o celular só deixa
    tocar som depois de um toque.
- **Menu:**
  - **Continuar** entra no último personagem jogado e mostra o nome, a classe e o nível dele;
  - **Novo jogo** cria um personagem num espaço vazio, sem apagar os outros;
  - **Personagens** mostra a lista dos espaços;
  - **Opções** é a mesma janela do jogo;
  - **Sobre** traz um resumo de como jogar e a versão.
- **3 espaços de personagem:**
  - cada espaço mostra o boneco do personagem, o nome, a classe, o nível de base e de classe, o mapa onde ele parou e
    quando foi jogado;
  - dá para entrar em qualquer um, criar um personagem num espaço vazio e apagar um personagem. Para apagar, o jogo
    pede confirmação mostrando o nome;
  - com os 3 espaços ocupados, Novo jogo pede para apagar um antes.
- **O seu personagem de antes continua igual:** ele vira o espaço 1 sozinho.
- **Na primeira vez** (sem nenhum personagem), o jogo abre direto em "Novo personagem".
- **Voltar à tela inicial:** botão novo nas Opções, dentro do jogo. O jogo salva antes de sair.
- **Abrir arquivo na tela inicial:** o personagem do arquivo vai para um espaço vazio, sem substituir ninguém. Dentro
  do jogo, abrir arquivo continua substituindo o personagem em uso, como antes.

## O que tem na versão 0.21.4 (som, lote 4 de 4: música)

- **O jogo agora tem música**, composta para o jogo e tocada pelo próprio código, no mesmo estilo suave (harpa,
  flauta, sinos e cordas macias). Nenhum arquivo de música é baixado.
- **Seis temas, que trocam sozinhos conforme o lugar e a hora:**
  - **Valdora:** uma valsa calma em dó maior, com flauta e harpa;
  - **campos** (Campina, Bosque e Colinas): um tema de aventura, com harpa ligeira e tambor leve;
  - **noite** (cidade e campos, das 18h às 6h): lenta, com sinos e cordas;
  - **caverna:** quase parada, grave e misteriosa;
  - **Ruínas Celestes:** sinos no alto, com um ar de céu;
  - **luta contra chefe:** rápida, com baixo marcado e tambor. Começa quando um chefe vem atrás do herói e volta
    para a música do lugar alguns segundos depois que a luta acaba.
- Cada tema dá voltas: na primeira a melodia vem num instrumento, na segunda em outro, e na terceira só o
  acompanhamento, para descansar o ouvido.
- Uma música entra devagar enquanto a outra some, sem cortes.
- **Músicas curtas:** subir de nível tem uma fanfarra de harpa e sinos; derrotar um chefe, conter uma invasão,
  completar um teste de classe e renascer têm uma vinheta de vitória. A música do lugar abaixa enquanto elas tocam.
- A barra de **Música** nas Opções controla tudo. No zero, a música para de vez (não gasta bateria), e subir de
  nível volta a tocar o som de antes.

## O que tem na versão 0.21.3 (som, lote 3 de 4)

- **Os monstros têm voz.** Cada um fala quando vê o herói, às vezes quando ataca, e quando cai:
  - gosmas fazem "blub"; lebrinhas, tatus e morcegos dão guinchos;
  - cogumelos, toquinhos e espantalhos rangem como madeira;
  - besouros, vespas, aranhas, vaga-lumes e escorpiões zumbem;
  - lobos, cervos e a quimera rosnam, e o Lobo da Lua uiva;
  - corvos e harpias grasnam, e a Coruja Sombria pia;
  - a fada ri com sininhos;
  - golems e sentinelas roncam como pedra, e os bichos de cristal tilintam e se estilhaçam;
  - saqueadores e mineiros gritam, cavaleiros falam com armadura, e o espectro geme;
  - os chefes falam mais grave e mais forte.
- **Cada lugar tem o seu ambiente**, baixinho, por baixo de tudo:
  - Valdora: brisa, passarinhos e, de vez em quando, um sino ao longe;
  - Campina: vento e passarinhos;
  - Bosque Sussurrante: folhas mexendo e mais passarinhos;
  - Colinas de Âmbar: vento mais forte e um falcão lá no alto;
  - Caverna: um ronco grave, gotas pingando com eco e morcegos;
  - Ruínas Celestes: vento alto e sinos soltos no ar.
  - De noite, grilos no lugar dos passarinhos, e no bosque uma coruja.
  - Perto de rio e lago, o barulho da água.
- **Refino:** duas marteladas na bigorna e depois o resultado: sinos subindo (sucesso), um toque abafado (a Pedra
  Encantada salvou a peça) ou metal se partindo (a peça quebrou).
- **Forja e poções:** marteladas e brilho na forja, ou metal rachando quando falha. Bolhas no caldeirão para poções e
  Transmutação, ou uma baforada de fumaça quando o preparo falha.
- **Viagem:** o teleporte das Guardiãs e a Pena de Retorno sobem num brilho de sinos; passar de um mapa para outro
  faz um sopro suave.
- **Herói:** uma harpa triste quando cai e uma melodia que sobe quando volta à vida.
- Tudo isso segue a barra de **Efeitos** das Opções.

## O que tem na versão 0.21.2 (som, lote 2 de 4)

- **A luta agora tem som**, no mesmo estilo suave do lote 1 e também gerado por código.
- **Golpes pelo tipo de arma:**
  - espada, montante e lança cortam o ar com um brilho de metal;
  - faca, adagas e katar fazem um corte rápido e fino;
  - machado, maça e martelo fazem um golpe pesado, que termina num baque;
  - cajado e livro fazem um golpe com um sininho mágico;
  - manoplas e mãos vazias, um soco;
  - o arco faz a corda vibrar e a flecha assobiar.
- **O resultado do golpe:** acerto, acerto crítico (mais forte e com sinos), errou, monstro derrotado (harpa descendo).
- **Quando o herói apanha:** um baque surdo. Esquivou e bloqueou (escudos, Fé e Barreira) têm sons próprios.
- **Magias e habilidades:** começar a conjurar faz um brilho. Cada habilidade tem um som pelo jeito dela:
  - fogo, gelo, raio, terra, meteoro;
  - luz sagrada, sombra, cura, veneno e ácido;
  - gritos de guerra, canções do Bardo, magia arcana;
  - armadilhas, furto, falcão e montaria;
  - as que dão força ao herói tocam um brilho que sobe.
- **Passos baixinhos que mudam com o chão:** grama, terra e areia, calçamento e pedra, e caverna (com eco).
  Montado, o som vira o trote da montaria.
- A barra de **Efeitos** nas Opções controla todos esses sons.

## O que tem na versão 0.21.1 (som, lote 1 de 4)

- **O jogo agora tem som.** Todos os sons são gerados por código, como a arte: o jogo não baixa nenhum arquivo e não
  ficou mais pesado. O estilo é fantasia suave, com harpa, sinos, flauta e um toque de madeira, e um pouco de eco.
- **Sons da interface:**
  - um "toc" baixinho nos botões;
  - abrir e fechar janela, e o começo de uma conversa;
  - pegar item, moedas (comprar, vender e ganhar prêmio), equipar e tirar peças;
  - um aviso suave quando algo não dá certo, como dinheiro ou SP insuficiente;
  - subir de nível (harpa e sinos), missão concluída (flauta e sinos) e conquista;
  - as outras comemorações (chefe derrotado, carta, peça bem-feita e as outras) tocam um brilho de sinos.
  - As notas do teste do Bardo e a melodia da festa do fim da história agora são de harpa.
- **Volumes separados:** a janela de Opções tem o volume geral (com o botão de tirar o som), o volume dos **Efeitos**
  e o da **Música**. A música chega no lote 4; até lá, a barra da música só guarda a sua escolha.
- **Celular:**
  - o navegador só deixa tocar som depois de um toque na tela, então o som liga no primeiro toque;
  - quando o jogo fica escondido (outra aba ou tela apagada), o som para e não gasta bateria;
  - muitos sons ao mesmo tempo não estouram: há um limite de sons juntos e um intervalo mínimo para repetir o mesmo.
- **Conserto:** a janela de Opções da versão 0.20.7 mostrava "versão 0.20.6". Agora mostra a versão certa.
- **Próximo:** sons de luta (lote 2).

Detalhes na seção 28 do `docs/DESIGN.md`.

## O que tem na versão 0.20.7 (arte caprichada, lote 6 de 6)

- **O herói por inteiro:** com este lote, toda a arte do jogo está redesenhada com luz e sombra. Faltava o herói:
  os chapéus e enfeites de rosto que só ele usa, as armas, os detalhes da roupa de cada classe e as montarias.
- **Chapéus que só o herói usa (15):** desenhados de novo, com os detalhes que aparecem no ícone da mochila:
  - Capuz de Lobo com a cara do lobo no alto (focinho, olhos bravos e presas em volta do rosto), orelhas em pé e
    pelo. Capuz da Coruja com a cara da coruja (olhos amarelos e bico), tufos de penas e penas em escamas;
  - Coroa Gelatinosa pingando gosma e Coroa do Conquistador com veludo roxo, pérolas e pedras;
  - Chapéu do Espantalho com palha saindo da aba e um remendo costurado, Chapéu de Cogumelo com pintas e as lâminas
    embaixo da aba, e Touca de Gosminha com carinha;
  - Orelhas de Lebre (uma em pé e outra dobrada) e Antenas de Vespa listradas, presas numa tiara;
  - Coroa de Flores, Elmo de Chifres (chifres de osso com anéis), Chapéu Estrelado (ponta caída com estrela), Laço
    Grande, Chapéu de Festa (listras, pompom e confete), Tiara Estelar e Coroa de Penas Celestes, as duas com brilho.
  - O Capuz Sombrio ganhou uma barra vermelha em volta do rosto.
- **Três chapéus com desenho próprio:** eles usavam o desenho de um chapéu dos moradores e agora têm o seu:
  - Elmo Celeste: asas, crista de ouro e uma pedra azul na testa;
  - Bandana do Guarda: um escudo dourado com estrela no lugar das bolinhas;
  - Chapéu do Explorador: aba amassada, faixa escura com fivela de ouro e a pena do outro lado.
- **Enfeites de rosto (5):**
  - Óculos Escuros com reflexo nas lentes, e Tapa-olho com tira e uma caveirinha;
  - Bigode Falso de pontas enroladas;
  - Máscara de Baile em forma de gato, com borda dourada, pena e pedrinhas. Os olhos aparecem pelos furos;
  - Lenço de Bandido de bolinhas, com dobras e barra.
  - Os Óculos Redondos continuam como estavam.
- **Armas com a cor do item (44):** antes, todas as armas do mesmo tipo ficavam iguais na mão do herói. Agora cada uma
  usa a cor da sua: a lâmina das espadas, adagas e katares, a madeira do arco, a lâmina do machado, a cabeça da maça e
  do martelo, a capa do livro e as manoplas. A Espada de Âmbar é dourada, o Montante Rubro é vermelho, o Arco Melódico
  é rosa e o Tomo Arcano é roxo, por exemplo.
- **Cajados (5):** cada um tem a ponta do seu ícone:
  - Cajado de Carvalho: um galho torto com a ponta enrolada e duas folhas;
  - Cajado de Cristal: cristal azul;
  - Cajado de Cristal Puro: cabo claro, um cristal grande entre dois menores e um anel de luz;
  - Cetro Arcano: cabo de ouro com punho roxo e um anel de três pontas com pedra roxa;
  - Cetro Celeste: asas e uma estrela.
- **Roupa de cada classe:**
  - barra bordada na túnica: Mago, Vidente, Arcanjo, Sábio, Sacerdote, Arquimago Celeste, Erudito Arcano e Sumo
    Sacerdote;
  - ombreiras: Espadachim, Cavaleiro Rubro, Guardião, Lorde Rubro e Baluarte Sagrado. O Espadachim e o Guardião
    ganharam peito de metal;
  - colar de contas no Monge e no Mestre Asceta;
  - avental de couro com bolso, costuras e marcas de fogo no Forjador e no Mestre Forjador;
  - frascos no cinto do Alquimista (2) e do Grão-Alquimista (3);
  - bolsa de moedas no cinto do Feirante.
- **Montarias (3):** o cavalo, o cervo e o lobo foram desenhados de novo, de lado e virados para a direita. As pernas
  do outro lado ficam mais escuras, e a cabeça tem orelhas e olho com brilho:
  - o cavalo tem crina, topete e uma mancha branca da testa ao focinho;
  - o cervo tem pintas, barriga e rabo brancos e os chifres vermelhos com galhos;
  - o lobo tem focinho e barriga claros, um dente à mostra, rabo peludo com a ponta clara e olho amarelo.
  - Os três têm arreio, manta vermelha com borda de ouro, sela, estribo e rédeas que vão até a mão do herói.
  - A perna do herói aparece no estribo, com a cor da calça e da bota da classe. Nas classes de túnica, a túnica cai
    sobre o flanco.
- **Pasta `assets`:** as imagens de referência do herói saíram de novo, e há uma pasta nova, `referencia/armas`, com
  cada uma das 44 armas na mão do herói. São 112 imagens de referência no total. As imagens que podem ser trocadas
  continuam as mesmas 366.
- **Custo:** o herói só é desenhado quando muda de classe, de equipamento, de cor da roupa ou quando monta.
  - No teste com um celular lento, cada desenho leva uns 2 ms a pé e 3 ms montado (antes, 0,7 ms e 1 ms).
  - O jogo abre no mesmo tempo (a diferença ficou menor que a variação entre uma rodada e outra) e usa a mesma
    memória: 280 texturas, 14,1 MB.
  - O `texturas.js` passou de 572 KB para 628 KB (de 146 KB para 160 KB compactado, como o navegador baixa).
- **Próximo:** som e música.

Detalhes na seção 27.9 do `docs/DESIGN.md`.

## O que tem na versão 0.20.6 (arte caprichada, lote 5 de 6)

- **Pessoas com corpo novo:** os moradores, mestres, guardas e ajudantes foram desenhados de novo, com luz e sombra
  (a luz vem do alto, à esquerda). Eles ganharam:
  - orelhas e mãos, olhos com brilho, sobrancelhas, nariz, boca e bochechas coradas;
  - cabelo com franja de mechas e brilho;
  - roupa com pregas e a sombra da cabeça no peito, cinto com fivela de ouro, punho nas mangas e botas de cano;
  - saias com pregas e barra, e gola, lenço e medalha com sombra e brilho.
- **Cada um com o seu jeito:**
  - penteados: a Instrutora Lia e a Caçadora Iara usam tranças; Brígida (a Ferreira), Lina e a Dama Rubra Helena usam
    rabo de cavalo; a Dra. Valéria usa coque;
  - os mais velhos têm rugas, olhos mais apertados e sobrancelhas grossas e claras. São a Mestra Isolde, o Velho
    Teodoro, Seu Abílio, Seu Bento, Mestre Ondo, Velho Gusmão, Dona Florinda e Madre Celeste. O Velho Teodoro tem
    barba comprida;
  - os de armadura têm peito de metal e ombreiras: o Guarda de Valdora, Mestre Torvan, Capitão Duarte, Sir Bruno e o
    Bruto. A Dama Rubra Helena e o Escudeiro dela também ganharam ombreiras.
- **Chapéus dos moradores (9):**
  - tiara, elmo com protetor de nariz e bandana;
  - chapéu de mago com a ponta caída, faixa dourada e estrela;
  - chapéu de palha, chapéu de pena, gorro com pompom, cartola e auréola.
- **Armas na mão (14):**
  - espada, montante, machado, maça, martelo, faca, adagas, katar, livro e manoplas;
  - lança, cajado e arco, com a aljava nas costas;
  - a picareta nova do Mineiro Perdido.
  - A cabeça do martelo e a da maça ficavam escondidas atrás da cabeça de quem segurava. Agora elas ficam no ombro, à
    vista.
- **Monstros com corpo de gente (4):**
  - o Saqueador das Colinas tem cara de bravo e uma cicatriz no olho;
  - o Mineiro Perdido virou um fantasma de verdade, com olhos acesos, picareta, lampião no capacete e as pernas
    sumindo na névoa;
  - o Cavaleiro Caído tem armadura escura rachada com brilho vermelho por dentro, capa rasgada, olhos acesos e fumaça
    nos pés. Os dois pontos vermelhos dos olhos antigos pareciam bochechas e saíram;
  - o Escudeiro da Dama Rubra ganhou ombreiras.
- **Mestra Isolde:** o desenho antigo dava barba para ela. Agora ela tem cabelo comprido prateado.
- **Chapéus altos inteiros:** a cartola, o chapéu de mago, o chapéu de pena e a auréola saíam cortados em cima. Os 9
  moradores que usam esses chapéus ganharam mais espaço na imagem, e os pés continuam no mesmo lugar.
- **O herói:** o herói do jogador usa o mesmo corpo e as mesmas armas, então ele também já aparece com o desenho novo.
  Ficam para o lote 6:
  - os chapéus e os enfeites de rosto que só o herói usa (eles servem na cabeça nova);
  - as montarias;
  - os detalhes da roupa de cada classe.
- **Custo:** no teste com um celular lento, o jogo leva uns 30 ms a mais para abrir (menos que a variação entre uma
  rodada e outra) e usa 1,1 MB a menos de memória.
  - As pessoas novas levam mais tempo para desenhar, mas o jogo deixou de desenhar as figuras das 31 classes ao abrir.
  - Essas figuras não aparecem no jogo, porque o herói é montado em camadas. Agora elas só são desenhadas quando
    alguém pede, como na exportação de imagens.
- **Pasta `assets`:** as imagens das pessoas e dos monstros com corpo de gente foram exportadas de novo. Também saíram
  de novo as cartas deles, que mostram o retrato do monstro.
  - Os 9 moradores de chapéu alto agora têm 80×144 (antes, 80×120), com os pés a 95% da altura.
  - Quem já fez uma imagem própria para um deles precisa refazer nessa proporção.
- **Próximo:** o herói, com as roupas das classes, os chapéus, os rostos, as armas e as montarias (lote 6).

Detalhes na seção 27.8 do `docs/DESIGN.md`.

## O que tem na versão 0.20.5 (arte caprichada, lote 4 de 6)

- **Templo:** base de mármore em dois degraus com escada na frente, colunas com capitel, porta dupla em arco com cravos
  de ouro, vitrais, estandartes azuis com o sol, friso dourado com rosetas e telhado de ouro de duas águas. No frontão,
  o sol aparece entre ramos de louro.
- **Muralha de Valdora:** blocos de pedra desencontrados, passadiço de lajes e ameias. Os pedaços agora se emendam
  sem costura e formam uma muralha só. As torres têm seteira em cruz, mísulas embaixo do beiral, telhado de telhas e
  uma bandeirola azul de Valdora.
- **Muros das Ruínas Celestes:** pedra gasta, rachaduras, um bloco caído, manchas de umidade, musgo, trepadeira,
  ameias quebradas e pedras caídas no pé.
- **Fonte da praça:** bacia com o símbolo da Fonte entalhado, água com reflexos, ondinhas e moedas, e um chafariz de
  duas bacias que transbordam uma na outra.
- **Efeitos (16):**
  - a sombra dos bichos e das pessoas ficou macia nas bordas;
  - a marca do toque virou um anel com setas para o meio, e a mira no monstro ganhou cantoneiras;
  - o círculo das magias de área tem runas e uma estrela de seis pontas, e a onda de choque levanta poeira;
  - o raio de luz sagrada desce do céu com anéis de luz e brilhinhos, e o portal virou um redemoinho com anel de runas;
  - a flecha tem penas vermelhas e ponta de aço;
  - a armadilha explosiva virou uma mina de ferro com espetos e o gatilho aceso, e a de laço tem corda torcida, nó e
    estaca;
  - as notas da canção ganharam contorno;
  - o brilho, as faíscas, a bola de magia, as bolhas do portal e a luz das lanternas ficaram mais suaves.
  - Os efeitos que o jogo pinta com a cor da habilidade continuam claros, para a cor aparecer certa. O brilho ficou
    branco no meio, então a cor da habilidade aparece mais fiel (antes, tudo puxava para o amarelo).
- **Custo:** no teste com um celular lento, os desenhos novos levam uns 60 ms a mais para ficar prontos ao abrir o
  jogo e usam 0,2 MB a mais de memória (os dois tipos de pedaço da muralha são imagens novas).
- **Pasta `assets`:** as imagens dos prédios e dos efeitos foram exportadas de novo, com os dois pedaços novos da
  muralha (`muroX` e `muroY`).
- **Próximo:** moradores, mestres, guardas, ajudantes e os monstros com corpo de gente (lote 5).

Detalhes na seção 27.7 do `docs/DESIGN.md`.

## O que tem na versão 0.20.4 (arte caprichada, lote 3b de 6)

- **Equipamentos (108):** cada peça ganhou o seu desenho, com luz, sombra, brilho e o material à mostra. Antes, todas
  as espadas eram o mesmo traço na cor da peça; agora a Espada de Âmbar tem a lâmina de âmbar, o Arco de Teia tem
  teia, a Coroa Gelatinosa pinga gosma e o Escudo do Colosso tem um bichinho preso no âmbar.
  - **Armas (44):** facas e adagas, espadas e montantes, cajados e cetros, arcos, maças, machados, martelos, katares,
    livros e manoplas.
  - **Cabeça e rosto (34):** chapéus, elmos, capuzes, coroas, tiaras, orelhas e antenas, óculos, tapa-olho, bigode,
    máscaras e lenço.
  - **Corpo, escudos, capas, pés e acessórios (30):** roupas e armaduras, escudos, capas e mantos, botas, sandálias
    e grevas, e os acessórios (anel, broche, brinco, amuletos, pingente, luvas e lanterna).
  - Um equipamento novo que ainda não tenha desenho próprio usa o desenho do tipo ou do chapéu dele, na cor dele.
- **Abre mais rápido:** os ícones dos equipamentos e das cartas só viram imagem do mapa quando caem no chão pela
  primeira vez. No teste com um celular lento, o jogo prepara as imagens uns 15% mais rápido que na 0.20.3 e usa
  1,2 MB a menos de memória.
- **Pasta `assets`:** as imagens dos equipamentos foram exportadas de novo.
- **Próximo:** os prédios que faltam e os efeitos (lote 4).

Detalhes na seção 27.6 do `docs/DESIGN.md`.

## O que tem na versão 0.20.3 (arte caprichada, lote 3a de 6)

- **Ícones nítidos na mochila:** os ícones de itens, cartas, equipamentos e bichinhos são desenhados de novo no tamanho
  certo para a tela. No celular eles ficam bem mais nítidos (no iPhone, cada ícone tem 2,5 vezes mais pontos de cada
  lado). O jogo desenha cada ícone só quando ele aparece pela primeira vez, e os da mochila aos poucos, nos momentos em
  que o celular está à toa.
- **Cartas (36):** cada carta mostra o monstro dela numa janela, com o símbolo do lugar onde encaixa (arma, escudo,
  corpo, cabeça, capa, pés ou acessório). As cartas de chefe são douradas e têm coroa.
- **Itens (60 redesenhados):** partes de monstros, pedras e cristais, comida e frascos, cartas e bilhetes de missão,
  penas e pelos. As 4 poções simples já tinham o frasco novo.
- **Custo:** no teste, o jogo abre no mesmo tempo e usa a mesma memória para as imagens.
- **Pasta `assets`:** as imagens dos itens e das cartas foram exportadas de novo. Trocar a imagem de um monstro troca
  também o retrato dele na carta.
- **Próximo:** os 108 equipamentos (lote 3b).

Detalhes na seção 27.5 do `docs/DESIGN.md`.

## O que tem na versão 0.20.2 (arte caprichada, lote 2 de 6)

- **Chão novo:** acabou o xadrez de losangos.
  - Cada tipo de chão tem uma cor só, e a divisa entre grama, terra, areia, pedra e água é ondulada, com tufos de
    grama e pedrinhas na beira.
  - A água tem espuma na margem, e o chão ganhou manchas largas de sombra.
  - O calçamento de Valdora tem pedras que continuam de uma casa para a outra, e a areia ganhou uma segunda variação.
- **Cenário (16 desenhos):** pinheiro, pedra, rochedo, arbustos, canteiro, lampião, barricada, paredes da caverna com
  veios de âmbar, estalagmite, cristais, barraca, fogueira, caixote e colunas.
- **Objetos de história (9):** Altar Antigo, Diário do Mineiro, Coração de Elúria, Mural de Valdora, Tábua Antiga,
  Mirante, Altar Quebrado, Estátua sem Rosto e Mural de Pedra.
- **Custo:** no teste, o jogo abre uns 60 ms mais devagar e usa 2 MB a mais de memória para as imagens (16 MB no
  total), por causa das bordas do chão.
- **Pasta `assets`:** as imagens foram exportadas de novo. As bordas e as manchas do chão são desenhadas pelo jogo e
  não se trocam por imagem.

Detalhes na seção 27.4 do `docs/DESIGN.md`.

## O que tem na versão 0.20.1 (arte caprichada, lote 1 de 6)

Os desenhos estão ganhando luz, sombra e detalhes no próprio código, no mesmo estilo de antes. O teste com a Gosminha,
o Lobo, a Árvore, a Poção e a Casa Vermelha foi aprovado, e agora a arte nova chega em 6 lotes.

- **Lote 1 (este):** 31 monstros, os 5 chefes e os 5 companheiros (falcão, coruja, corvo, carrinho e flor).
  Os bichinhos de estimação mudam junto.
- **Mais nítido em computador:** em tela grande de alta resolução, o jogo desenha as imagens com 1,5 vez mais pontos.
  O tamanho na tela é o mesmo. No celular a nitidez e a memória ficam como estavam, e o jogo abre só uns 30 ms mais
  devagar, por causa dos desenhos mais detalhados.
- **Próximos lotes:** cenário e chão; itens, cartas e equipamentos; prédios e efeitos; moradores; e o herói.

Detalhes na seção 27 do `docs/DESIGN.md`.

## O que tem na versão 0.19.4 (pasta de imagens)

- **Pasta `assets/` com todas as imagens do jogo em PNG:** 363 que podem ser trocadas, mais 68 do herói para referência
  - `assets/jogo/`: no tamanho que o jogo usa
  - `assets/4x/`: 4 vezes maiores, para editar
  - `assets/catalogo/`: uma folha por pasta, com o nome de cada imagem
  - `assets/referencia/`: o herói em cada classe e com cada chapéu, peça de rosto e montaria
  - `assets/LISTA.md`: nome, tamanho e onde ficam os pés de cada imagem
- **Troca automática:** salve a sua imagem em `assets/novas/` com o mesmo nome do desenho e escreva o caminho em
  `assets/trocas.js`. O jogo passa a usar a sua no lugar do desenho e encaixa no tamanho original.
  O herói continua desenhado em camadas. Passo a passo em `assets/LEIA-ME.md`
  - Se alguma imagem der problema (nome errado, arquivo faltando), o jogo continua com o desenho dele e avisa no
    registro de mensagens quando você começa a jogar
- **Encaixe automático (`assets/preparar.js`):** imagens melhoradas por uma IA (ou qualquer programa) vão em
  `assets/entrada/`. O programa tira o fundo liso, encaixa no tamanho e na posição do desenho original (pés no lugar),
  salva em `assets/novas/`, escreve em `trocas.js` e monta um antes e depois (`assets/comparar.png`)
- **Melhorar com o Gemini (`assets/melhorar.js`):** com uma chave da API do Gemini, pede a versão melhorada de cada
  desenho (mesma pose, cores e estilo, fundo branco) e põe em `assets/entrada/` para o `preparar.js` encaixar
- **Pedra Encantada:** a Transmutação do Grão-Alquimista agora transforma 10 materiais iguais em 1 Pedra Encantada
  (antes saía Pedra de Refino, que a Brígida vende por 400). Na Ferreira, escolha "Pedra Encantada" no lugar da
  Pedra de Refino: se o refino falhar, a pedra é gasta mas a peça não quebra. Nos refinos garantidos (100%) o jogo
  usa a Pedra de Refino comum, se você tiver. O nome é "Encantada" porque "Pedra Celeste" já é um material das Ruínas

## O que tem na versão 0.19.3 (auditoria)

- **Revisão completa do jogo:** robôs jogaram tudo procurando erros:
  - passaram pelos 12 portais e conversaram com todos os NPCs (829 caminhos de conversa);
  - usaram as habilidades das 31 classes;
  - compraram, venderam, refinaram, encaixaram cartas e fabricaram;
  - terminaram a história e todas as missões;
  - lutaram com os 5 chefes, morreram e voltaram;
  - apertaram todos os botões de todas as janelas.
- **Também conferidos:** os dados, os desenhos e os textos, além de toque e tela deitada no celular
- **Consertos:**
  - Brilhos coloridos (teleporte, cura, Milagre, rastro do Passo Sombrio...) saíam alaranjados, porque a luz das
    lanternas tinha o mesmo nome. Cada um voltou à sua cor
  - Dinheiro infinito: a Poção Vermelha pedia só 2 Cenouras (24 moedas na loja) e era vendida por até 30.
    Agora a receita pede também 1 Gosma
  - O Elmo Celeste saía igual ao Capacete: o elmo agora usa a cor da peça
  - Falar com um Viajante ferido (teste do Vidente) depois que o teste acabava dava erro
  - O resumo do Capítulo 6 no Livro da história ainda dizia "Continua numa próxima expansão..."
  - Um save com peça, item ou missão que o jogo não conhece (arquivo editado ou estragado) deixava a tela preta
    ou travava o quadro da missão. Agora o jogo tira só o que não conhece e abre o resto do personagem
  - "Abrir arquivo" só aceita um personagem que abre de verdade
- **Conferido sem problemas:**
  - saves de todas as versões (0.1 a 0.19.2) abrem certinho;
  - 6 minutos de luta sem parar e 16 trocas de mapa não deixam o jogo lento nem aumentam a memória

## O que tem na versão 0.19.2 (Opções)

- **Botão ⚙** no canto do mini-mapa, ao lado do relógio, abre a janela de **Opções**
- **Volume:** barra de 0 a 100% e botão para tirar o som (vale para todos os sons do jogo)
- **Tamanho da letra:** Pequena, Normal ou Grande, em todos os quadros, janelas, conversas e botões
- **Guardar personagem:** "Salvar em arquivo" baixa uma cópia (`eluria-nome-data.json`); "Abrir arquivo" carrega
  um personagem salvo, depois de perguntar se pode substituir o atual. Arquivo errado não muda nada
- As opções ficam guardadas no aparelho, separadas do personagem

## O que tem na versão 0.19.1 (nada embolado no celular)

- **Registro de mensagens** na largura da tela, logo acima dos botões: no máximo 3 mensagens, que somem em 5 segundos
  (antes ele ficava espremido numa coluna de 2 cm, porque herdava o estilo dos itens da mochila)
- **Quadros do topo em duas colunas**, sem se cruzar: à esquerda o herói, o aviso de conquista e os efeitos ativos
  (agora ícones pequenos com o tempo); à direita o mini-mapa, o alvo, a missão e o evento. O quadro de evento some
  enquanto uma conversa ou janela está aberta
- **Aviso de conquista** mais fino, embaixo do quadro do herói, um de cada vez
- **Nome do mapa** cabe na tela (quebra a linha e diminui a letra)
- **Textos que sobem do herói** ficam empilhados, sem um em cima do outro
- **Nome do NPC** some quando o herói está bem perto, para não cobrir o nome do herói
- **Nome do herói** diminui a letra para caber; no iPhone SE, a classe e os níveis ficam um embaixo do outro
- **Janelas** sempre por cima de tudo e do tamanho da tela; **conversas longas** rolam sem passar do quadro do herói
- **Atributos:** o bônus (+5) fica embaixo do número; no iPhone SE os valores ficam numa coluna só
- **Celular deitado:** janelas e conversas usam a altura toda; o registro fica ao lado dos botões

## O que tem na versão 0.19 (equilíbrio)

- **Experiência no ritmo médio:** até o nível 10 fica igual; depois, cada nível pede mais (cerca de 2,6× no nível 30,
  3,8× no 45 e 5,8× no 70). O nível de classe segue o mesmo ritmo. Quem já tinha personagem continua no mesmo nível
- **3 monstros novos no 2º andar da Caverna de Âmbar**, para fechar o buraco entre os níveis 30 e 45, cada um com
  carta: Morcego de Âmbar (33, voa), Escorpião de Cristal (37, envenena) e Guardião Mineral (41, golpe em área)
- **Ruínas Celestes mais fortes:** os monstros de lá têm 20% mais ataque
- **Armaduras novas na Brígida:** Conjunto do Explorador (nível 25) e Conjunto Celeste (nível 45), com roupa,
  chapéu, botas e capa
- **Poção Branca** à venda no Seu Bento
- **Preços:** armas e escudos do nível 30 custam 1,5× mais, os do nível 60 o dobro, e a Pedra de Refino custa 400

## O que tem na versão 0.18.1

- **Capítulo 7 da história, "A Fonte Esquecida"**, nas Ruínas Celestes (a partir do nível 45), logo depois do
  Capítulo 6. Quem já tinha terminado a história começa o capítulo sozinho ao entrar no jogo
  - Rumores do Sul → Pedras que Lembram (Altar Quebrado, Estátua sem Rosto e Mural de Pedra) → O Brasão do
    Cavaleiro → Runas para Decifrar (com a Selene) → A Fúria do Titã
  - O Colecionador usou a Fonte para dar uma segunda vida ao pedaço do Coração, e deixou um segundo bilhete
  - Prêmio final: **Coroa de Penas Celestes**, um chapéu novo
- **Explorador Ravi**, acampado na entrada das Ruínas, com 3 missões extras: Limpar a Entrada, Assombração no
  Acampamento e Suprimentos. A última dá o **Amuleto da Fonte**, um acessório único do nível 50
- **Conquista "Segredos das Ruínas"** (as 8 missões), com o título «Explorador Celeste». Agora são 49 conquistas e 910 pontos
- O capítulo entra no livro da História, no Diário

## O que tem na versão 0.18

- **As outras 6 classes transcendentes**: agora todas as 12 segundas classes podem renascer na Selene
  (mesmo teste, roupa nova com detalhes dourados e uma arma própria do nível 60):
  - Sumo Sacerdote: **Milagre** (quando você cairia, levanta com muita vida e o SP cheio; uma vez a cada
    5 minutos, separado da Graça Divina), Hino Sagrado, Cruz Sagrada (dobro em sombrios)
  - Mestre Asceta: Punho Final (gasta todas as esferas e o SP), **Esferas Celestes** (+2 esferas, que
    voltam sozinhas com o tempo), Chuva de Golpes
  - Lâmina Fantasma: Corte Sônico (8 cortes), Veneno Mortal (às vezes derruba um monstro comum na hora),
    Ataque das Sombras (salta para as costas, sempre crítico)
  - Vigarista Mestre: Chuva de Moedas (gasta moedas, dano fixo), Golpe de Sorte (sempre crítico),
    **Mestre dos Disfarces** (os monstros não atacam sozinhos até você atacar)
  - Mestre Forjador: **Forja Mestra** (mais chance, mais Bem-feita e chance de **+1 encaixe** na arma),
    Martelo Sísmico, Fogo da Forja (arma de Fogo e mais ataque)
  - Grão-Alquimista: Bomba Ácida (ignora a defesa e a enfraquece), **Poção Suprema** (receita nova:
    1.200 HP e 200 SP), **Transmutação** (10 materiais iguais de nível alto viram 1 Pedra de Refino)
- **6 conquistas do renascimento**: Segunda Vida, Transcendente, Ápice (classe 70 como transcendente),
  Céu Limpo (300 monstros das Ruínas), Quebra-Titã (5 Titãs) e uma secreta. Agora são 48 conquistas e 880 pontos

## O que tem na versão 0.17

- **Ruínas Celestes**, um mapa novo ao sul de Valdora (a estrada do sul abriu!). Só entra quem tem
  **nível de base 45** ou mais. 6 monstros dos níveis 45 a 70, cada um com a sua carta: Sentinela de Pedra,
  Harpia Celeste, Golem Rúnico, Espectro Antigo, Quimera Alada e Cavaleiro Caído
- **Chefe: o Titã da Fonte** (nível 75), no fundo das Ruínas. Volta em 1 hora e sempre deixa a
  **Lágrima da Fonte**; às vezes, a Coroa Celeste
- **Renascimento** com a **Anciã Selene, Guardiã da Fonte**, logo ao sul da fonte da praça:
  - Precisa de nível de base 60, nível de classe 50 na 2ª classe e a Lágrima da Fonte
  - Você volta ao nível 1 como **Aprendiz Renascido**, com **100 pontos de atributo**, **+25% de HP e SP**
    para sempre, brilho dourado no chão e **★** antes do nome
  - Continua com itens, equipamentos, moedas, baú, bichinho, ajudantes, chapéus, conquistas e missões.
    Níveis, atributos e habilidades recomeçam (as peças de nível alto vão para a mochila)
  - Refaz a mesma 1ª classe; no nível de classe 40, a Selene dá um teste curto e você vira **transcendente**
- **6 classes transcendentes** (nível de classe até 70, todas as habilidades da 2ª classe e mais 3 novas,
  roupa nova e uma arma própria do nível 60):
  - Lorde Rubro: Investida Rubra, Fúria do Lorde, Lança Espiral
  - Baluarte Sagrado: Escudo Refletor, Aura Protetora, Julgamento
  - Arquimago Celeste: Chuva de Cometas, Zero Absoluto, Mente Celestial
  - Erudito Arcano: Duplo Feitiço, Campo Elemental, Absorver Magia
  - Falcoeiro Real: Ataque Real, Flecha Perfurante, Olho de Águia
  - Menestrel: Canção da Bravura, Acorde Atordoante, Melodia Curativa
- Teleporte das Guardiãs para as Ruínas (a partir do nível 45). Save versão 10; o seu personagem continua igual

## O que tem na versão 0.16

- **Dia e noite pelo relógio do celular:** amanhece às 6h, é dia das 7h às 17h, entardece até as 18h
  e é noite das 18h às 6h. À noite a tela fica levemente escura e as lanternas de Valdora acendem.
  O relógio aparece em cima do mini-mapa (☀ ou ☾ e a hora)
- **4 monstros noturnos**, cada um com a sua carta: Vagalume e Lobo da Lua (Campina), Coruja Sombria
  (Bosque) e Espantalho Assombrado (Colinas, deixa você mais lento). Somem quando amanhece
- **3 chapéus da noite** com o Seu Abílio: Capuz de Coruja, Chapéu de Espantalho e Tiara Estelar
- **Eventos a cada 30 minutos** (às :00 e às :30 do relógio do celular), um sorteado entre:
  Invasão de Monstros (derrote 30 em 5 minutos), Gosminha Dourada (foge, vale 5.000 moedas),
  Mercador Viajante (só de dia, em Valdora, com loja própria), Chuva de Estrelas (só à noite, junte o
  Pó de Estrela) e Hora Dourada (XP ×1,5 por 10 minutos). O evento aparece numa caixinha na tela e
  marcado no mini-mapa
- A noite não dá XP a mais, como você escolheu
- **3 conquistas novas** (42 no total, 720 pontos): Coruja da Noite, Sempre Presente e Ouro Puro (secreta)
- Correção: janelas de conversa com muitas opções (como a do Seu Abílio) agora rolam e não saem da tela

## O que tem na versão 0.15

- **39 conquistas** em 6 grupos (Caça, Chefes, Progresso, Aventura, Ofícios, Companhia), no
  **Diário → aba Conquistas**. Cada uma mostra a barra de progresso (por exemplo, "Lobos: 37 de 100")
- 6 conquistas são **secretas**: aparecem como "???" até você conseguir
- Ao conseguir uma conquista aparece um **aviso dourado** no topo da tela, com musiquinha
- **23 títulos** liberados por conquistas. Escolha um para aparecer embaixo do seu nome; cada título
  dá um **bônus pequeno** enquanto está em uso (por exemplo, «Milionário»: +3 SOR)
- **Prêmios por pontos:** cada conquista vale pontos (660 no total). Com 50, 100, 200, 300, 400 e 500 pontos
  você recebe moedas, poções e pedras de refino. O último prêmio é a **Coroa do Conquistador**
- O ponto vermelho no botão do Diário avisa quando há conquista nova ou prêmio para receber
- Saves antigos ganham na hora o que já dá para conferir (nível, mapas, história, bichinho…).
  As contagens de monstros começam do zero

## O que tem na versão 0.14

- **Seu Abílio, o Chapeleiro** (praça de Valdora, entre a Guardiã Nina e a Dona Florinda):
  - **12 chapéus novos**, feitos com materiais de monstros e moedas: Touca de Gosminha, Orelhas de Lebre,
    Chapéu de Cogumelo, Antenas de Vespa, Capuz de Lobo, Coroa de Flores, Laço Grande, Chapéu Estrelado,
    Chapéu de Aventureiro, Cartola e Elmo de Chifres. O **Chapéu de Festa** só cai dos chefes
  - **Espaço novo "Rosto"** com 6 enfeites: Óculos Redondos, Óculos Escuros, Tapa-olho, Bigode Falso,
    Máscara de Baile e Lenço de Bandido. Dá para usar junto com qualquer chapéu
  - **Tintura de roupa:** 8 cores (1000 moedas cada). Você vê como fica antes de pagar.
    Voltar à cor original é grátis
- Todos os chapéus e enfeites aparecem no desenho do herói e dão um bônus pequeno
- **Esconder chapéu** (Mochila → Equipamentos): o chapéu some do desenho, mas o bônus continua

## O que tem na versão 0.13

- **Capitão Duarte** (Valdora) aluga **ajudantes** por 30 minutos:
  - **Bruto, o Espadachim:** luta de perto e chama os monstros para ele (Provocar).
    No nível 25 ganha o Golpe Giratório
  - **Lina, a Arqueira:** atira de longe (Flecha Dupla; Chuva de Flechas no nível 25)
  - **Irmã Rosa, a Curandeira:** cura você quando a vida cai abaixo de 60% e dá a Bênção
    (+3 de FOR, INT e DES). No nível 40 também dá Proteção (+8 de defesa)
- Três níveis de contrato: nível 10 (você precisa do nível 5, 1000 moedas),
  nível 25 (nível 20, 5000) e nível 40 (nível 35, 15000)
- Só um ajudante por vez. Ele segue você entre os mapas e continua depois de fechar o jogo
- Se ele cair, o contrato acaba. Para contratar de novo, volte ao Capitão Duarte
- **Janela do ajudante** (tecla `U` ou tocando nele): vida, tempo que falta, habilidades e Dispensar

## O que tem na versão 0.12

- **Bichinhos de estimação:** Gosminha, Lebrinha, Cogumelo, Vespinha, Lobo e Fada
- **Dona Florinda, a Criadora** (praça de Valdora): faz os itens de domar com materiais e vende as comidas
- **Domar:** mire no monstro e use o item de domar. Quanto mais machucado ele estiver, maior a chance
  (de 20% a 70%). Se der certo, você ganha um Ovo
- **Meus bichinhos** (tecla `P`, botão na Mochila ou tocando no bichinho): chocar ovos, alimentar,
  guardar no ovo e mudar o nome. Só um bichinho fica solto por vez
- **Fome e intimidade:** dê comida quando ele estiver com fome e a intimidade sobe. Comer cheio
  deixa ele chateado. Com intimidade Amigo ele dá um bônus; com Leal, o bônus dobra.
  Se passar fome por muito tempo, **ele foge para sempre**
- A fome só cai com o jogo aberto e o bichinho solto. Dentro do ovo ele não sente fome

## O que tem na versão 0.11

- **Guardiã Nina** (praça de Valdora) e **Guardiã Tânia** (Colinas, na porta da Caverna):
  - **Baú:** guarde até 100 tipos de item e peças de equipamento (30 moedas para abrir).
    Peças vestidas e itens de missão não vão para o baú
  - **Teleporte:** Valdora e Campina (100 moedas), Bosque e Colinas (200), Entrada da Caverna (400).
    Só aparecem os lugares que você já visitou a pé
  - **Ponto de retorno:** salve com uma Guardiã. É onde você volta quando cai
- A **Pena de Retorno** (loja do Seu Bento) agora leva ao seu ponto de retorno

## O que tem na versão 0.10

- **A história "O Coração de Elúria" está completa**, do Prólogo ao Capítulo 6:
  - Capítulo 4, O Colecionador: o Velho Gusmão, a carta achada nos Saqueadores, o Colosso de Âmbar
    (3ª Lasca) e a **Lanterna de Cristal**, que ilumina mais longe nas cavernas
  - Capítulo 5, Fundo da Terra: o Diário do Mineiro na Caverna, chegar ao nível de base 35
    e juntar 4 Pedaços de Mapa dos Mineiros Perdidos
  - Capítulo 6, O Coração de Elúria: a Serpe de Cristal, o selo refeito, o bilhete do Colecionador
    e a festa em Valdora (fogos, música e falas novas dos moradores)
- **Título "Herói de Elúria"** embaixo do seu nome e **Amuleto do Eco** (+2 em todos os atributos)
- O final deixa claro que a história continua numa próxima expansão: o Colecionador fugiu com um pedaço do Coração
- **Livro da história** no Diário: releia o resumo de cada capítulo terminado
- 2 missões novas: Madre Celeste (Asas de Morcego) e Velho Gusmão (Fragmentos de Cristal)
- Mural: pedidos novos de levar poções para um morador da cidade
- Quem terminou o Capítulo 3 na v0.9 continua direto no Capítulo 4

## O que tem na versão 0.9

- **História principal "O Coração de Elúria"**, que começa já no primeiro minuto de jogo.
  Um cristal antigo selado debaixo das Colinas está rachando, e as lascas deixam os monstros bravos.
  - Prólogo: as Gosminhas da Lia, a pedrinha que brilha, a Irmã Clara e o Pingente Rachado
  - Capítulo 1: escolher uma classe e falar com o seu mestre
  - Capítulo 2: o Fazendeiro Joca e o Rei Gosma (1ª Lasca do Coração)
  - Capítulo 3: a lenda do Velho Teodoro, a Tábua Antiga no Bosque e a Rainha Vespa (2ª Lasca)
  - Os capítulos 4 a 6 chegam na v0.10
- **Diário de Missões** (tecla `J`): progresso, quem deu, onde entregar e a recompensa.
  Até 5 missões ao mesmo tempo, além da história
- **Marcadores:** `!` amarelo = missão nova, `?` amarelo = pronta para entregar, `…` cinza = em andamento.
  O destino da missão que você segue aparece em azul-claro no mini-mapa
- **8 missões dos moradores:** Seu Bento (mel, e ganha 5% de desconto na loja), Irmã Clara,
  Brígida, Tonico (carta), Guarda do portão oeste, e dois NPCs novos: Fazendeiro Joca (Campina)
  e Lenhador Tião (Bosque). Prêmios: Chapéu de Palha +3, Machadinha do Lenhador, Bandana do Guarda
  e Botas do Andarilho (andar mais rápido)
- **Mural de Valdora** na praça: 3 pedidos sorteados pelo seu nível (caçar ou trazer materiais).
  Quando você entrega um, aparece outro
- Saves antigos começam a história no Prólogo; quem já terminou a missão da Lia vai direto para a Irmã Clara

## O que tem na versão 0.8

- **2ª classe do Feirante** (nível de classe 40, com teste). Agora as 6 classes têm as duas opções.
  - **Forjador** (Velho Gusmão, pai da Brígida): traga 5 Placas de Pedra e 2 Núcleos e forje a primeira espada
  - **Alquimista** (Dra. Valéria): traga 3 Mel, 3 Musgos e 2 Pós de Fada e prepare as poções com ela
- **Forja:** 6 armas feitas com materiais de monstros. A Forja Elemental põe Fogo, Gelo ou Raio
  na arma, e às vezes ela sai "Bem-feita", com mais ataque e o seu nome. Mãos Firmes deixa você
  refinar as próprias peças em qualquer lugar, com mais chance
- **Laboratório:** Poção Vermelha, Laranja e Azul mais baratas, e as novas Poção Branca (400 HP)
  e Elixir Âmbar (+20 de ataque por 3 minutos)
- Se a fabricação falhar, os materiais se perdem. A chance aparece antes de fabricar
- Golpe de Martelo, Fúria do Ferreiro, Lançar Ácido, Frasco de Fogo, Planta Aliada (flor carnívora) e Revestir

## O que tem na versão 0.7

- **2ª classe da Vidente e da Sombra** (nível de classe 40, com teste):
  - Vidente → **Sacerdote** (Madre Celeste, Peregrinação pelos 4 altares escondidos) ou **Monge**
    (Mestre Ondo, derrotar 10 monstros sem arma)
  - Sombra → **Lâmina Oculta** (Corvo Cinzento, 5 monstros atacados saindo das sombras) ou
    **Trapaceiro** (Dona Mirela, furtar a bolsa do Seu Bento de um Corvo Ladrão)
- Santuário, Escudo da Fé, Exorcismo e a Graça Divina (levanta você ao cair, uma vez a cada 5 minutos)
- Esferas de Energia que giram em volta do Monge, Palma Explosiva, Passo Relâmpago, Meditação
- Emboscada, Arma Envenenada, Nuvem Venenosa, Passo Fantasma e andar escondido com o Rastro Oculto
- Roubar Moedas, Areia nos Olhos, Desarmar, Fuga Rápida e Tiro Traiçoeiro (o Trapaceiro usa arco)
- Armas novas na Ferraria: Maça Sagrada, Manoplas, Katar e Arco do Trapaceiro

## O que tem na versão 0.6

- **2ª classe:** no nível de classe 40, o mestre da sua classe manda você a um de dois mestres novos.
  Cada um aplica um teste diferente:
  - Espadachim → **Cavaleiro Rubro** (Dama Rubra Helena, duelo de 90 s) ou **Guardião**
    (Sir Bruno, aguentar 60 s de ondas de monstros sem poção)
  - Mago → **Arcanjo** (Arcanjo Seraphel, derrotar 3 monstros com uma só magia) ou **Sábio**
    (Velho Teodoro, 3 perguntas sobre Elúria)
  - Patrulheiro → **Caçador** (Caçadora Iara, entregar 3 Pelos e 3 Galhadas) ou **Bardo**
    (Lírio, repetir sequências de notas em 4 rodadas)
- 6 habilidades novas por classe, e a 2ª classe continua usando as habilidades e equipamentos da 1ª
- Cavaleiro anda montado; o Caçador tem um falcão que ataca junto. Com o **Tonico, o Cavalariço**,
  troque de graça a montaria (cavalo, cervo, lobo) ou o companheiro (falcão, coruja, corvo)
- Armadilhas do Caçador, canções do Bardo (gastam SP enquanto tocam), Meteoro, Nevasca,
  Silenciar, Muralha de Escudo e outras
- Equipamentos novos na Ferraria: Montante, Escudo Torre, Cetro Arcano, Grimório e Arco Longo

Da v0.5: 4 chefes e a Caverna de Âmbar. Da v0.4: equipamentos, cartas e refino.

## O que tem na versão 0.3

- **Classes:** comece como Aprendiz. No nível de classe 10, com as Habilidades Básicas no
  nível 9, faça o teste de um dos mestres da praça e vire:
  - **Espadachim** (Mestre Torvan): muito HP, Golpe Potente, Onda de Choque, Guarda Firme
  - **Mago** (Mestra Isolde): Dardos de Fogo, Gelo e Raio, Barreira Arcana, Chuva de Faíscas
  - **Patrulheiro** (Mestre Kael): ataque com arco à distância, Flecha Dupla, Chuva de Flechas
  - **Vidente** (Mestra Aurora): Cura, Bênção, Passo Divino, Raio de Luz
  - **Sombra** (Vex): ataque duplo, veneno, Furtar, Sumir nas Sombras
  - **Feirante** (Mestre Otávio): carrinho, mais drops, Pechincha, Carrinho de Guerra
- Cada classe tem 6 habilidades, com níveis, pré-requisitos, custo de SP, recarga e,
  nas mágicas, tempo de conjuração (tomar dano interrompe)
- Nível de classe até 50 nas classes novas; 1 ponto de habilidade por nível
- **Moedas e loja:** venda os materiais dos monstros e compre poções com o Seu Bento, na praça
- Poção Azul (recupera SP) e Pena de Retorno (volta para Valdora)
- Sentar para recuperar HP e SP mais rápido

Da v0.2: Valdora, três campos de 200×200 casas (Campina de Valdora, Bosque Sussurrante e
Colinas de Âmbar), 15 monstros com comportamentos próprios, missão da Instrutora Lia,
mini-mapa. Da v0.1: combate em tempo real, níveis, atributos, drops e mochila.

## Como rodar

Abra o `index.html` no navegador. Não precisa instalar nada, e o motor
[Phaser 3](https://phaser.io) já está incluído em `lib/`.

## Estrutura

| Arquivo | O que faz |
| --- | --- |
| `index.html` | Página, HUD e estilo |
| `js/dados.js` | Itens, preços, monstros, fórmulas de atributos e salvamento |
| `js/classes.js` | Classes, habilidades e testes de mudança de classe |
| `js/equipamentos.js` | Equipamentos, cartas, refino e as duas lojas |
| `js/chefes.js` | Chefes, monstros da caverna e peças exclusivas |
| `js/classes2.js` | As 6 segundas classes da v0.6: habilidades, testes, montarias e companheiros |
| `js/classes3.js` | As 4 segundas classes da v0.7 (Sacerdote, Monge, Lâmina Oculta, Trapaceiro) |
| `js/classes4.js` | Forjador e Alquimista (v0.8): habilidades, receitas de forja e de poções |
| `js/mundo.js` | Gerador de mapas, coordenadas isométricas e caminhos (A*) |
| `js/mapas.js` | Os mapas (cidade, três campos, dois andares de caverna e as Ruínas Celestes): portais, monstros, covis |
| `js/npcs.js` | NPCs e suas conversas (mestres, loja, missões) |
| `js/equilibrio.js` | Equilíbrio (v0.19): curva de experiência, monstros do nível 33 a 41, armaduras e preços |
| `js/capitulo7.js` | Capítulo 7 da história e as missões das Ruínas (Explorador Ravi) |
| `js/renascer.js` | Renascimento (v0.17 e v0.18): Anciã Selene, classes transcendentes, habilidades, monstros das Ruínas |
| `js/noite.js` | Dia e noite e eventos (v0.16): relógio, monstros noturnos, eventos a cada 30 min |
| `js/conquistas.js` | Conquistas, títulos com bônus e prêmios por pontos (v0.15) |
| `js/chapeus.js` | Chapéus e visual (v0.14): Seu Abílio, chapéus, enfeites de rosto e tintura |
| `js/ajudantes.js` | Ajudantes (v0.13): Capitão Duarte, espadachim, arqueira e curandeira |
| `js/bichinhos.js` | Bichinhos de estimação (v0.12): domar, ovos, fome, intimidade, Dona Florinda |
| `js/servicos.js` | Guardiãs (v0.11): baú, teleporte e ponto de retorno |
| `js/missoes.js` | Missões (v0.9): história, moradores, Mural, Diário, lugares para explorar |
| `js/som.js` | Sons gerados por código (Web Audio): harpa, sinos, flauta, volumes e limites |
| `js/texturas.js` | Arte provisória desenhada por código e troca pelas imagens de `assets/trocas.js` |
| `js/jogo.js` | Cena principal: movimento, combate, monstros, portais e progressão |
| `js/ui.js` | Interface: barras, barra de atalhos, janelas, loja, diálogo, mini-mapa |
| `assets/` | Todas as imagens em PNG, catálogo e troca de imagens (v0.19.4); veja `assets/LEIA-ME.md` |
| `assets/trocas.js` | Lista das imagens novas que o jogo usa no lugar dos desenhos |
| `assets/reserva.js` | Cópia em texto dessas imagens, para quando o navegador não deixa usar os PNG (feita por `assets/embutir.js`) |
| `assets/exportar.js` | Gera as imagens da pasta `assets` de novo (`node assets/exportar.js`) |
| `assets/preparar.js` | Encaixa no jogo as imagens melhoradas de `assets/entrada/` (`node assets/preparar.js`) |
| `assets/melhorar.js` | Pede ao Gemini a versão melhorada dos desenhos (`node assets/melhorar.js gosminha lobo`) |
| `docs/DESIGN.md` | Documento de design (v0.2 a v0.24.2) |

Para equilibrar o jogo, mexa em `js/dados.js` (monstros, itens, fórmulas) e em
`js/mapas.js` (quantos monstros aparecem em cada campo).

## Próximos passos (ver `docs/DESIGN.md`)

- Depois: som e música, e a expansão do Colecionador
