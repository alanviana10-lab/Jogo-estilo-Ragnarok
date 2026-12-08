// NPCs: aparência e falas. falar(cena) devolve { texto, opcoes: [{ texto, acao }] }.
(function () {
  'use strict';
  const G = window.G;
  const tchau = { texto: 'Até mais' };

  function guarda(texto) {
    return { nome: 'Guarda de Valdora', sprite: 'npcGuarda', falar: () => ({ texto, opcoes: [tchau] }) };
  }
  function mestre(nome, sprite, classe, texto) {
    return {
      nome, sprite,
      falar: (cena) => {
        const p = cena.p;
        const pronto = p.nivelClasse >= G.NIVEL_CLASSE_MAX;
        return {
          texto: texto + (pronto
            ? ` Vejo que você já chegou ao nível de classe ${G.NIVEL_CLASSE_MAX}. O treinamento de ${classe} abre em breve (versão 0.3).`
            : ` Volte quando for um Aprendiz com nível de classe ${G.NIVEL_CLASSE_MAX}. Você está no nível ${p.nivelClasse}.`),
          opcoes: [tchau],
        };
      },
    };
  }

  G.NPCS = {
    lia: {
      nome: 'Instrutora Lia', sprite: 'npcLia', missao: true,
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
            texto: 'Muito bem! Você está pronto para se aventurar sozinho. Aqui está a sua recompensa: 5 Poções Vermelhas e um pouco de experiência.',
            opcoes: [{
              texto: 'Receber recompensa',
              acao: () => {
                m.lia = 2;
                p.inv.pocao = (p.inv.pocao || 0) + 5;
                G.ui.log('Recompensa: 5 Poções Vermelhas.', 'item');
                cena.ganharXp(150, 60);
                cena.atualizarMarcadoresNpc();
                cena.salvar();
              },
            }],
          };
        }
        return {
          texto: 'Dica: os mapas ficam mais perigosos quanto mais longe da cidade. O Bosque Sussurrante, ao norte, é para quem já passou do nível 6. As Colinas de Âmbar, a oeste, são para os mais experientes.',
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
    guardaLeste: guarda('A leste fica a Campina de Valdora. Gosminhas, lebres e cogumelos perto da estrada; lobos lá no fundo. Ótima para aprendizes.'),
    guardaNorte: guarda('Ao norte começa o Bosque Sussurrante. Monstros de nível 6 a 14. Cuidado com as Aranhas-Musgo: elas atacam sem aviso e deixam você lento.'),
    guardaOeste: guarda('A oeste ficam as Colinas de Âmbar, para aventureiros de nível 12 a 20. Os Saqueadores das Colinas e os Corvos Ladrões atacam quem passa.'),
    guardaSul: guarda('A estrada do sul está fechada para reformas. Volte outro dia.'),
    mEspadachim: mestre('Mestre Torvan', 'npcEspadachim', 'Espadachim', 'Espadachins lutam na linha de frente, com força e muito HP.'),
    mMago: mestre('Mestra Isolde', 'npcMago', 'Mago', 'Magos dominam o fogo, o gelo e o raio, e atacam de longe.'),
    mPatrulheiro: mestre('Mestre Kael', 'npcPatrulheiro', 'Patrulheiro', 'Patrulheiros acertam o alvo de longe com o arco, antes que ele chegue perto.'),
    mVidente: mestre('Mestra Aurora', 'npcVidente', 'Vidente', 'Videntes curam, abençoam e protegem os aliados com a luz.'),
    mLadino: mestre('Vex', 'npcLadino', 'Ladino', 'Ladinos são rápidos, se escondem nas sombras e usam veneno.'),
    mMascate: mestre('Mestre Otávio', 'npcMascate', 'Mascate', 'Mascates fazem negócio com tudo, carregam um carrinho e têm faro para itens raros.'),
  };
})();
