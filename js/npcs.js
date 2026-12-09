// NPCs: aparência e falas. falar(cena) devolve { texto, opcoes: [{ texto, acao }] }.
// aviso(p): mostra o "!" em cima do NPC. visivel(p): o NPC só aparece nessas condições.
(function () {
  'use strict';
  const G = window.G;
  const tchau = { texto: 'Até mais' };
  const artigo = (c) => (c === 'sombra' || c === 'vidente' ? 'uma' : 'um');

  function guarda(texto) {
    return { nome: 'Guarda de Valdora', sprite: 'npcGuarda', falar: () => ({ texto, opcoes: [tchau] }) };
  }

  // ---------- mestres de classe ----------
  function mestre(nome, sprite, id, apresentacao) {
    const C = () => G.CLASSES[id];
    const def = {
      nome, sprite, mestre: id,
      aviso: (p) => G.podeMudarClasse(p) && (!p.teste || (p.teste.classe === id && p.teste.ok)),
      falar(cena) {
        const p = cena.p, c = C(), t = c.teste;
        const ver = {
          texto: 'Como é a classe?',
          acao: () => G.ui.dialogo(nome,
            `${c.nome}: ${c.resumo} Atributos mais importantes: ${c.foco}. Habilidades: ${c.habs.map((h) => G.HABS[h].nome).join(', ')}.`,
            [{ texto: 'Voltar', acao: () => { const f = def.falar(cena); G.ui.dialogo(nome, f.texto, f.opcoes); } }, tchau]),
        };
        if (p.classe === id) {
          return { texto: `Continue treinando, ${c.nome}! Cada nível de classe dá 1 ponto de habilidade. Abra a janela de Habilidades (botão do livro) para aprender e pôr as habilidades na barra.`, opcoes: [tchau] };
        }
        if (p.classe !== 'aprendiz') {
          return { texto: `${apresentacao} Você já escolheu o caminho de ${G.CLASSES[p.classe].nome}. Siga firme nele!`, opcoes: [tchau] };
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

  // ---------- viajantes feridos (teste da Vidente) ----------
  function viajante(n, texto) {
    const k = 'v' + n;
    const ativo = (p) => !!(p.teste && p.teste.classe === 'vidente' && !p.teste.ok);
    return {
      nome: 'Viajante ferido', sprite: 'npcViajante',
      visivel: ativo,
      aviso: (p) => ativo(p) && !(p.teste.feitos || {})[k],
      falar(cena) {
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
      aviso: (p) => p.missoes.lia === 0 || (p.missoes.lia === 1 && p.contaLia >= 5),
      falar(cena) {
        const p = cena.p, m = p.missoes;
        if (m.lia === 0) {
          return {
            texto: `Olá, ${p.nome}! Sou a Lia, instrutora dos aprendizes de Valdora. Toque no chão para andar e num monstro para atacar. Saindo pelo portão leste fica a Campina de Valdora. Derrote 5 Gosminhas por lá e volte aqui para ganhar uma recompensa.`,
            opcoes: [
              { texto: 'Aceitar missão', acao: () => { m.lia = 1; p.contaLia = 0; G.ui.log('Missão aceita: derrote 5 Gosminhas na Campina de Valdora.', 'nivel'); cena.atualizarMarcadoresNpc(); cena.salvar(); } },
              { texto: 'Agora não' },
            ],
          };
        }
        if (m.lia === 1 && p.contaLia < 5) {
          return { texto: `Você derrotou ${p.contaLia} de 5 Gosminhas. A Campina fica saindo pelo portão leste, siga a estrada.`, opcoes: [tchau] };
        }
        if (m.lia === 1) {
          return {
            texto: 'Muito bem! Aqui está a sua recompensa: 5 Poções Vermelhas, um pouco de experiência e a técnica de Primeiros Socorros, para você se cuidar no campo.',
            opcoes: [{
              texto: 'Receber recompensa',
              acao: () => {
                m.lia = 2;
                p.inv.pocao = (p.inv.pocao || 0) + 5;
                G.ui.log('Recompensa: 5 Poções Vermelhas.', 'item');
                cena.aprenderGanha('primeirosSocorros');
                cena.ganharXp(150, 60);
                cena.atualizarMarcadoresNpc();
                cena.salvar();
              },
            }],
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
    viajante1: viajante(1, 'Ai… fui atacado por um lobo na estrada. Você teria algo para a dor?'),
    viajante2: viajante(2, 'Uma Vespinha me picou o braço inteiro. Está doendo muito…'),
    viajante3: viajante(3, 'Caí de um barranco nas Colinas. Mal consigo ficar em pé.'),
  };
})();
