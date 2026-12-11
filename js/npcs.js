// NPCs: aparência e falas. falar(cena) devolve { texto, opcoes: [{ texto, acao }] }.
// aviso(p): mostra o "!" em cima do NPC. visivel(p): o NPC só aparece nessas condições.
(function () {
  'use strict';
  const G = window.G;
  const tchau = { texto: 'Até mais' };
  const artigo = (c) => (c === 'sombra' || c === 'vidente' || c === 'lamina' ? 'uma' : 'um');

  function guarda(texto) {
    return { nome: 'Guarda de Valdora', sprite: 'npcGuarda', falar: () => ({ texto, opcoes: [tchau] }) };
  }

  // ---------- mestres de classe ----------
  function mestre(nome, sprite, id, apresentacao) {
    const C = () => G.CLASSES[id];
    const def = {
      nome, sprite, mestre: id,
      aviso: (p) => G.podeMudarClasse(p) && (!p.renasc || p.renasc.base === id) && (!p.teste || (p.teste.classe === id && p.teste.ok)),
      falar(cena) {
        const p = cena.p, c = C(), t = c.teste;
        const ver = {
          texto: 'Como é a classe?',
          acao: () => G.ui.dialogo(nome,
            `${c.nome}: ${c.resumo} Atributos mais importantes: ${c.foco}. Habilidades: ${c.habs.map((h) => G.HABS[h].nome).join(', ')}.`,
            [{ texto: 'Voltar', acao: () => { const f = def.falar(cena); G.ui.dialogo(nome, f.texto, f.opcoes); } }, tchau]),
        };
        if (p.classe === id && p.renasc) {
          const dest = G.TRANS[p.renasc.de];
          return { texto: p.nivelClasse >= G.NIVEL_TRANS && dest
            ? `Você chegou longe de novo, ${c.nome}! A Anciã Selene, na fonte da praça, vai guiar você a ${G.CLASSES[dest].nome}.`
            : `Bem-vindo de volta, ${c.nome} renascido! No nível de classe ${G.NIVEL_TRANS}, fale com a Anciã Selene, na fonte da praça.`, opcoes: [tchau] };
        }
        if (p.classe === id && G.SEGUNDAS[id] && p.nivelClasse >= G.NIVEL_SEGUNDA) {
          const [a, b] = G.SEGUNDAS[id].map((k) => G.CLASSES[k]);
          return { texto: `Você chegou longe, ${c.nome}! Agora pode seguir um de dois caminhos: ${a.nome}, com ${G.NPCS[a.mestre].nome}, ou ${b.nome}, com ${G.NPCS[b.mestre].nome}. Os dois mestres estão aqui na praça.`, opcoes: [tchau] };
        }
        if (p.classe === id) {
          return { texto: `Continue treinando, ${c.nome}! Cada nível de classe dá 1 ponto de habilidade. Abra a janela de Habilidades (botão do livro) para aprender e pôr as habilidades na barra.`, opcoes: [tchau] };
        }
        if (p.classe !== 'aprendiz') {
          if (G.familia(p.classe).includes(id)) return { texto: `${G.CLASSES[p.classe].nome}! Fico orgulhoso de ver aonde o seu caminho chegou.`, opcoes: [tchau] };
          return { texto: `${apresentacao} Você já escolheu o caminho de ${G.CLASSES[p.classe].nome}. Siga firme nele!`, opcoes: [tchau] };
        }
        if (p.renasc && p.renasc.base !== id) {
          return { texto: `${apresentacao} Mas você renasceu no caminho de ${G.CLASSES[p.renasc.base].nome}. Fale com ${G.NPCS[G.CLASSES[p.renasc.base].mestre].nome}.`, opcoes: [ver, tchau] };
        }
        if (!G.podeMudarClasse(p)) {
          const falta = [];
          if (p.nivelClasse < 10) falta.push(`chegar ao nível de classe 10 (você está no ${p.nivelClasse})`);
          if ((p.hab.basicas || 0) < 9) falta.push(`aprender Habilidades Básicas até o nível 9 na janela de Habilidades (está no ${p.hab.basicas || 0})`);
          return { texto: `${apresentacao} Para se tornar ${artigo(id)} ${c.nome}, você precisa ${falta.join(' e ')}.`, opcoes: [ver, tchau] };
        }
        const teste = p.teste;
        if (teste && teste.classe === id) {
          if (teste.ok) {
            return {
              texto: `Você passou no teste! Está pronto para se tornar ${artigo(id)} ${c.nome}? Depois não dá para voltar atrás.`,
              opcoes: [{ texto: `Virar ${c.nome}`, acao: () => cena.mudarClasse(id) }, { texto: 'Ainda não' }],
            };
          }
          if (t.tipo === 'entregar' || t.tipo === 'materiais') {
            const tem = t.tipo === 'entregar' ? (p.inv[t.item] || 0) : cena.contarMateriais();
            if (tem >= t.meta) {
              return {
                texto: `Você trouxe tudo! Entregue e se torne ${artigo(id)} ${c.nome}. Depois não dá para voltar atrás.`,
                opcoes: [{ texto: 'Entregar', acao: () => { cena.entregarTeste(t); cena.mudarClasse(id); } }, { texto: 'Ainda não' }],
              };
            }
            return { texto: `${t.texto} Você tem ${tem} de ${t.meta}.`, opcoes: [tchau] };
          }
          if (t.tipo === 'treino') {
            return cena.treino
              ? { texto: 'O treino já começou: acerte os alvos!', opcoes: [tchau] }
              : { texto: t.texto, opcoes: [{ texto: 'Começar o treino', acao: () => cena.iniciarTreino(t) }, { texto: 'Agora não' }] };
          }
          return { texto: `${t.texto} Progresso: ${teste.conta || 0} de ${t.meta}.`, opcoes: [tchau] };
        }
        const outro = teste ? ` (Você vai desistir do teste de ${G.CLASSES[teste.classe].nome}.)` : '';
        return {
          texto: `${apresentacao} Vejo que você está pronto. Para virar ${artigo(id)} ${c.nome}, passe no meu teste: ${t.texto}${outro}`,
          opcoes: [{ texto: 'Aceitar o teste', acao: () => cena.comecarTeste(id) }, ver, { texto: 'Agora não' }],
        };
      },
    };
    return def;
  }

  // ---------- mestres da 2ª classe ----------
  const embaralhar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function mestre2(nome, sprite, id, apresentacao) {
    const def = {
      nome, sprite, mestre: id,
      aviso: (p) => !p.renasc && G.podeSegunda(p, id) && (!p.teste || (p.teste.classe === id && p.teste.ok)),
      falar(cena) {
        const p = cena.p, c = G.CLASSES[id], t = c.teste, base = G.CLASSES[c.base];
        const voltar = { texto: 'Voltar', acao: () => { const f = def.falar(cena); G.ui.dialogo(nome, f.texto, f.opcoes); } };
        const ver = {
          texto: 'Como é a classe?',
          acao: () => G.ui.dialogo(nome,
            `${c.nome}: ${c.resumo} Atributos mais importantes: ${c.foco}. Habilidades novas: ${c.habs.map((h) => G.HABS[h].nome).join(', ')}. Você continua com tudo o que aprendeu como ${base.nome}.`,
            [voltar, tchau]),
        };
        if (p.renasc && p.classe === c.base) return { texto: `${apresentacao} Você renasceu: agora é a Anciã Selene, na fonte da praça, quem guia o seu caminho.`, opcoes: [ver, tchau] };
        if (G.CLASSES[p.classe] && G.CLASSES[p.classe].base === id) return { texto: `${G.CLASSES[p.classe].nome}! Você foi além do que eu ensinei. Que orgulho.`, opcoes: [tchau] };
        if (p.classe === id) return { texto: `Continue firme, ${c.nome}! Cada nível de classe dá 1 ponto de habilidade, e você ainda pode usar pontos nas habilidades de ${base.nome}.`, opcoes: [tchau] };
        if (p.classe !== c.base) {
          return { texto: `${apresentacao} Só ${({ espadachim: 'Espadachins', mago: 'Magos', patrulheiro: 'Patrulheiros', vidente: 'Videntes', sombra: 'Sombras', feirante: 'Feirantes' })[c.base]} com nível de classe ${G.NIVEL_SEGUNDA} podem seguir o caminho de ${c.nome}.`, opcoes: [ver, tchau] };
        }
        if (!G.podeSegunda(p, id)) {
          return { texto: `${apresentacao} Volte quando chegar ao nível de classe ${G.NIVEL_SEGUNDA} (você está no ${p.nivelClasse}).`, opcoes: [ver, tchau] };
        }
        const teste = p.teste;
        const virar = {
          texto: `Você passou! Quer se tornar ${c.nome}? Depois não dá para voltar atrás.`,
          opcoes: [{ texto: `Virar ${c.nome}`, acao: () => cena.mudarClasse(id) }, { texto: 'Ainda não' }],
        };
        if (teste && teste.classe === id) {
          if (teste.ok) return virar;
          if (t.itens) {
            const falta = Object.keys(t.itens).filter((k) => (p.inv[k] || 0) < t.itens[k]);
            if (!falta.length) {
              return {
                texto: `Você trouxe tudo! Entregue e se torne ${c.nome}. Depois não dá para voltar atrás.`,
                opcoes: [{ texto: t.botao || 'Entregar', acao: () => { cena.entregarTeste(t); cena.mudarClasse(id); } }, { texto: 'Ainda não' }],
              };
            }
            return { texto: `${t.texto} Você tem: ${Object.keys(t.itens).map((k) => `${p.inv[k] || 0}/${t.itens[k]} ${G.nomeItem(k)}`).join(', ')}.`, opcoes: [tchau] };
          }
          if (t.tipo === 'duelo' || t.tipo === 'ondas') {
            if (cena.treino) return { texto: 'O teste já começou. Vá até o campo de treino!', opcoes: [tchau] };
            return { texto: t.texto, opcoes: [{ texto: 'Começar', acao: () => (t.tipo === 'duelo' ? cena.iniciarDuelo(t) : cena.iniciarOndas(t)) }, { texto: 'Agora não' }] };
          }
          if (t.tipo === 'quiz') return { texto: 'Pronto para as perguntas? Errou uma, começa de novo.', opcoes: [{ texto: 'Pode perguntar', acao: () => perguntar(cena, nome, embaralhar(G.QUIZ).slice(0, t.meta), 0) }, { texto: 'Agora não' }] };
          if (t.tipo === 'musica') {
            return { texto: t.texto, opcoes: [{ texto: 'Vamos tocar', acao: () => G.ui.abrirMusica(t.meta, (ok) => { if (ok) cena.passouTeste(); else G.ui.log(`Errou a nota! Fale com ${nome} para tentar de novo.`, 'perigo'); }) }, { texto: 'Agora não' }] };
          }
          const feito = t.tipo === 'magia3' ? (teste.janela || []).length : t.tipo === 'altares' ? Object.keys(teste.feitos || {}).length : teste.conta || 0;
          return { texto: `${t.texto} Progresso: ${feito} de ${t.meta}.`, opcoes: [tchau] };
        }
        const outro = teste ? ` (Você vai desistir do teste de ${G.CLASSES[teste.classe].nome}.)` : '';
        return {
          texto: `${apresentacao} Você está pronto. Para virar ${c.nome}, passe no meu teste: ${t.texto}${outro}`,
          opcoes: [{ texto: 'Aceitar o teste', acao: () => cena.comecarTeste(id) }, ver, { texto: 'Agora não' }],
        };
      },
    };
    return def;
  }

  // Quiz do Sábio: uma pergunta por vez, as opções embaralhadas
  function perguntar(cena, nome, lista, i) {
    if (i >= lista.length) {
      G.ui.dialogo(nome, 'Todas certas! Você tem a mente de um Sábio.', [{ texto: 'Obrigado!', acao: () => cena.passouTeste() }]);
      return;
    }
    const [q, certa, ...erradas] = lista[i];
    const ops = embaralhar([certa, ...erradas]).map((r) => ({
      texto: r,
      acao: () => (r === certa
        ? perguntar(cena, nome, lista, i + 1)
        : G.ui.dialogo(nome, `Não... a resposta era: ${certa}. Estude mais e volte para tentar de novo.`, [tchau])),
    }));
    G.ui.dialogo(nome, `Pergunta ${i + 1} de ${lista.length}: ${q}`, ops);
  }

  // ---------- estábulo: troca de montaria e de companheiro ----------
  function estabulo() {
    const nome = 'Tonico, o Cavalariço';
    const escolher = (cena, lista, campo, rotulo) => G.ui.dialogo(nome, `Qual ${rotulo} você quer?`,
      Object.keys(lista).map((k) => ({
        texto: lista[k] + (cena.p[campo] === k ? ' (atual)' : ''),
        acao: () => {
          cena.p[campo] = k;
          G.ui.log(`Agora seu ${rotulo} é: ${lista[k]}.`, 'item');
          cena.atualizarVisualHeroi(); cena.atualizarAve(); cena.salvar();
        },
      })).concat([tchau]));
    return {
      nome, sprite: 'npcEstabulo',
      falar: (cena) => ({
        texto: 'Bem-vindo ao estábulo! Aqui os Cavaleiros escolhem a montaria e os Caçadores, o companheiro de caça. É de graça: só muda a aparência.',
        opcoes: [
          { texto: 'Trocar montaria', acao: () => escolher(cena, G.MONTARIAS, 'montaria', 'montaria') },
          { texto: 'Trocar companheiro', acao: () => escolher(cena, G.COMPANHEIROS, 'companheiro', 'companheiro') },
          tchau,
        ],
      }),
    };
  }

  // ---------- altares da Peregrinação (teste do Sacerdote) ----------
  function altar() {
    const ativo = (p) => !!(p.teste && p.teste.classe === 'sacerdote' && !p.teste.ok);
    return {
      nome: 'Altar Antigo', sprite: 'altar',
      visivel: ativo,
      aviso: (p) => ativo(p) && !(p.teste.feitos || {})[p.mapa],
      falar(cena) {
        const p = cena.p;
        if ((p.teste.feitos || {})[p.mapa]) return { texto: 'A pedra do altar ainda está morna. Você já rezou aqui.', opcoes: [tchau] };
        return { texto: 'Um altar de pedra coberto de musgo. Uma luz fraca pulsa no centro.', opcoes: [{ texto: 'Tocar o altar e rezar', acao: () => cena.tocarAltar() }, { texto: 'Agora não' }] };
      },
    };
  }

  // ---------- viajantes feridos (teste da Vidente) ----------
  function viajante(n, texto) {
    const k = 'v' + n;
    const ativo = (p) => !!(p.teste && p.teste.classe === 'vidente' && !p.teste.ok);
    return {
      nome: 'Viajante ferido', sprite: 'npcViajante',
      visivel: ativo,
      aviso: (p) => ativo(p) && !(p.teste.feitos || {})[k],
      falar(cena) {
        // v0.19.3: fora do teste do Vidente o viajante já foi embora (antes dava erro)
        if (!ativo(cena.p)) return { texto: 'Já estou melhor, obrigado. Boa viagem!', opcoes: [tchau] };
        const p = cena.p, feitos = p.teste.feitos || (p.teste.feitos = {});
        if (feitos[k]) return { texto: 'Muito obrigado pela poção! Já estou bem melhor.', opcoes: [tchau] };
        if (!(p.inv.pocao > 0)) return { texto: texto + ' Se você tivesse uma Poção Vermelha… (o Seu Bento, na praça, vende.)', opcoes: [tchau] };
        return { texto, opcoes: [{ texto: 'Dar Poção Vermelha', acao: () => cena.ajudarViajante(k) }, { texto: 'Agora não' }] };
      },
    };
  }

  G.NPCS = {
    lia: {
      nome: 'Instrutora Lia', sprite: 'npcLia',
      falar(cena) {
        const p = cena.p, a = p.miss && p.miss.ativas.h0_gosminhas;
        if (a && !p.miss.viuLia) { p.miss.viuLia = 1; setTimeout(() => cena.atualizarMarcadoresNpc(), 0); }
        if (a) {
          return {
            texto: a.conta >= 5 ? 'Já voltou? Então vamos ver isso!' : `Olá, ${p.nome}! Sou a Lia, instrutora dos aprendizes de Valdora. Toque no chão para andar e num monstro para atacar. As Gosminhas andam estranhas, mais bravas do que o normal... Saindo pelo portão leste fica a Campina de Valdora. Derrote 5 Gosminhas por lá (${a.conta} de 5 até agora) e volte aqui. Suas missões ficam no Diário (o botão do pergaminho).`,
            opcoes: [tchau],
          };
        }
        return {
          texto: 'Cada nível de classe dá 1 ponto de habilidade. Gaste os pontos em Habilidades Básicas, na janela de Habilidades (botão do livro). No nível de classe 10, com as Básicas no nível 9, os mestres da praça ensinam uma classe. E os materiais dos monstros você vende para o Seu Bento, aqui na praça.',
          opcoes: [tchau],
        };
      },
    },
    curandeira: {
      nome: 'Irmã Clara, a Curandeira', sprite: 'npcCurandeira',
      falar(cena) {
        return {
          texto: 'Que a luz te proteja, viajante. Quer que eu cuide dos seus ferimentos?',
          opcoes: [{ texto: 'Sim, por favor', acao: () => cena.curarTudo() }, { texto: 'Estou bem' }],
        };
      },
    },
    vendedor: {
      nome: 'Seu Bento, o Vendedor', sprite: 'npcVendedor',
      falar() {
        return {
          texto: 'Bom dia, freguês! Tenho poções fresquinhas e compro os materiais que você trouxer dos campos. Vai comprar ou vender?',
          opcoes: [{ texto: 'Comprar', acao: () => G.ui.abrirLoja('comprar') }, { texto: 'Vender', acao: () => G.ui.abrirLoja('vender') }, tchau],
        };
      },
    },
    ferreira: {
      nome: 'Brígida, a Ferreira', sprite: 'npcFerreira',
      falar() {
        return {
          texto: 'Bem-vindo à minha ferraria! Vendo armas e armaduras, e refino o seu equipamento com Pedras de Refino. Até o +4 é garantido. Do +5 em diante… pode dar certo, ou a peça quebra e vira sucata. Coragem?',
          opcoes: [{ texto: 'Comprar', acao: () => G.ui.abrirLoja('comprar', 'brigida') }, { texto: 'Refinar', acao: () => G.ui.abrirRefino() }, { texto: 'Vender', acao: () => G.ui.abrirLoja('vender', 'brigida') }, tchau],
        };
      },
    },
    guardaLeste: guarda('A leste fica a Campina de Valdora. Gosminhas, lebres e cogumelos perto da estrada; lobos lá no fundo. Ótima para aprendizes. E dizem que o Rei Gosma vive no canto nordeste da campina...'),
    guardaNorte: guarda('Ao norte começa o Bosque Sussurrante. Monstros de nível 6 a 14. Cuidado com as Aranhas-Musgo: elas atacam sem aviso e deixam você lento. No extremo norte mora a Rainha Vespa, cercada de vespinhas.'),
    guardaOeste: guarda('A oeste ficam as Colinas de Âmbar, para aventureiros de nível 12 a 20. Os Saqueadores das Colinas e os Corvos Ladrões atacam quem passa. No sul delas dorme o Colosso de Âmbar, e no norte fica a entrada da Caverna de Âmbar, para os mais fortes.'),
    guardaSul: guarda('A estrada do sul está fechada para reformas. Volte outro dia.'),
    mEspadachim: mestre('Mestre Torvan', 'npcEspadachim', 'espadachim', 'Espadachins lutam na linha de frente, com força e muito HP.'),
    mMago: mestre('Mestra Isolde', 'npcMago', 'mago', 'Magos dominam o fogo, o gelo e o raio, e atacam de longe.'),
    mPatrulheiro: mestre('Mestre Kael', 'npcPatrulheiro', 'patrulheiro', 'Patrulheiros acertam o alvo de longe com o arco, antes que ele chegue perto.'),
    mVidente: mestre('Mestra Aurora', 'npcVidente', 'vidente', 'Videntes curam, abençoam e protegem com a luz.'),
    mSombra: mestre('Vex', 'npcSombra', 'sombra', 'Sombras são rápidas, somem no escuro e usam veneno.'),
    mFeirante: mestre('Mestre Otávio', 'npcFeirante', 'feirante', 'Feirantes fazem negócio com tudo, puxam um carrinho e têm faro para itens bons.'),
    mCavaleiro: mestre2('Dama Rubra Helena', 'npcCavaleiro', 'cavaleiro', 'Cavaleiros Rubros derrubam qualquer um com o montante, montados a cavalo.'),
    mGuardiao: mestre2('Sir Bruno, o Guardião', 'npcGuardiao', 'guardiao', 'Guardiões ficam na frente e não caem, com o escudo erguido.'),
    mArcanjo: mestre2('Arcanjo Seraphel', 'npcArcanjo', 'arcanjo', 'Arcanjos fazem o céu chover fogo e gelo.'),
    mSabio: mestre2('Velho Teodoro, o Sábio', 'npcSabio', 'sabio', 'Sábios vencem com a mente: calam os monstros e desfazem as magias deles.'),
    mCacador: mestre2('Caçadora Iara', 'npcCacador', 'cacador', 'Caçadores conhecem a mata: armadilhas, arco e um companheiro fiel.'),
    mBardo: mestre2('Lírio, o Bardo', 'npcBardo', 'bardo', 'Bardos lutam com o arco e com a música.'),
    estabulo: estabulo(),
    mSacerdote: mestre2('Madre Celeste', 'npcSacerdote', 'sacerdote', 'Sacerdotes curam com força, protegem com a fé e expulsam as trevas.'),
    mMonge: mestre2('Mestre Ondo', 'npcMonge', 'monge', 'Monges lutam com os punhos e com a energia do próprio corpo.'),
    mLamina: mestre2('Corvo Cinzento', 'npcLamina', 'lamina', 'Lâminas Ocultas atacam das sombras, com o katar e com veneno.'),
    mTrapaceiro: mestre2('Dona Mirela, a Esperta', 'npcTrapaceiro', 'trapaceiro', 'Trapaceiros vencem na esperteza: roubam, cegam e desarmam.'),
    altar: altar(),
    mForjador: mestre2('Velho Gusmão', 'npcForjador', 'forjador', 'Forjadores fazem as próprias armas e as dos outros. A Brígida aprendeu tudo comigo!'),
    mAlquimista: mestre2('Dra. Valéria', 'npcAlquimista', 'alquimista', 'Alquimistas transformam o que os monstros deixam em poções, ácido e fogo.'),
    viajante1: viajante(1, 'Ai… fui atacado por um lobo na estrada. Você teria algo para a dor?'),
    viajante2: viajante(2, 'Uma Vespinha me picou o braço inteiro. Está doendo muito…'),
    viajante3: viajante(3, 'Caí de um barranco nas Colinas. Mal consigo ficar em pé.'),
  };
})();
