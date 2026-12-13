// v0.11: serviços das Guardiãs. Armazém (baú), teleporte e ponto de retorno.
// Estado no save: p.bau = { itens: { id: qtd }, equips: [peças] } · p.visitados = { mapa: 1 } · p.retorno = { mapa, x, y } ou null
(function () {
  'use strict';
  const G = window.G;

  G.BAU_LIMITE = 100;     // tipos de item + peças de equipamento
  G.BAU_PRECO = 30;       // moedas para abrir o baú
  G.TELEPORTES = [
    { id: 'valdora', nome: 'Valdora', x: 74, y: 73, preco: 100 },
    { id: 'campina', nome: 'Campina de Valdora', x: 8, y: 100, preco: 100 },
    { id: 'bosque', nome: 'Bosque Sussurrante', x: 100, y: 191, preco: 200 },
    { id: 'colinas', nome: 'Colinas de Âmbar', x: 191, y: 100, preco: 200 },
    { id: 'caverna1', nome: 'Entrada da Caverna de Âmbar', x: 60, y: 109, preco: 400 },
  ];

  G.ITENS.penaRetorno.desc = 'Leva você de volta ao seu ponto de retorno (salvo com as Guardiãs). Sem ponto salvo, leva à praça de Valdora.';

  // Onde o herói volta depois de morrer ou com a Pena de Retorno
  G.pontoRetorno = (p) => (p.retorno && G.MAPAS[p.retorno.mapa] ? p.retorno : G.INICIO);
  G.nomeRetorno = (p) => (p.retorno && G.MAPAS[p.retorno.mapa] ? G.MAPAS[p.retorno.mapa].nome : 'Valdora');

  G.bauUsado = (p) => Object.keys(p.bau.itens).length + p.bau.equips.length;
  G.podeGuardar = (id) => !(G.ITENS[id] && G.ITENS[id].missao);

  G.Bau = {
    guardarItem(c, id, q) {
      const p = c.p;
      q = Math.min(q, p.inv[id] || 0);
      if (q <= 0 || !G.podeGuardar(id)) return;
      if (!p.bau.itens[id] && G.bauUsado(p) >= G.BAU_LIMITE) { G.ui.log(`O baú está cheio (${G.BAU_LIMITE} espaços).`, 'perigo'); return; }
      p.inv[id] -= q; if (p.inv[id] <= 0) delete p.inv[id];
      p.bau.itens[id] = (p.bau.itens[id] || 0) + q;
      c.salvar();
    },
    tirarItem(c, id, q) {
      const p = c.p;
      q = Math.min(q, p.bau.itens[id] || 0);
      if (q <= 0) return;
      p.bau.itens[id] -= q; if (p.bau.itens[id] <= 0) delete p.bau.itens[id];
      p.inv[id] = (p.inv[id] || 0) + q;
      c.salvar();
    },
    guardarPeca(c, uid) {
      const p = c.p, i = p.equips.findIndex((e) => e.uid === uid);
      if (i < 0 || G.slotDe(p, uid)) return;
      if (G.bauUsado(p) >= G.BAU_LIMITE) { G.ui.log(`O baú está cheio (${G.BAU_LIMITE} espaços).`, 'perigo'); return; }
      p.bau.equips.push(p.equips.splice(i, 1)[0]);
      c.salvar();
    },
    tirarPeca(c, uid) {
      const p = c.p, i = p.bau.equips.findIndex((e) => e.uid === uid);
      if (i < 0) return;
      p.equips.push(p.bau.equips.splice(i, 1)[0]);
      c.salvar();
    },
  };

  // ---------- as Guardiãs ----------
  function guardia(nome, sprite, ola) {
    return {
      nome, sprite,
      falar(c) {
        const p = c.p;
        return {
          texto: `${ola} Ponto de retorno atual: ${G.nomeRetorno(p)}.`,
          opcoes: [
            { texto: `Abrir o baú (${G.BAU_PRECO} moedas)`, acao: () => {
              if (p.dinheiro < G.BAU_PRECO) { G.ui.log(`Abrir o baú custa ${G.BAU_PRECO} moedas.`, 'perigo'); return; }
              p.dinheiro -= G.BAU_PRECO;
              G.ui.abrirBau();
            } },
            { texto: 'Teleporte', acao: () => G.ui.dialogo(nome, teleTexto(p), teleOpcoes(c, nome)) },
            { texto: 'Salvar ponto de retorno aqui', acao: () => {
              p.retorno = { mapa: c.m.id, x: Math.round(c.h.gx), y: Math.round(c.h.gy) };
              G.ui.log(`Ponto de retorno salvo: ${c.m.def.nome}. Você volta aqui quando cair ou usar a Pena de Retorno.`, 'nivel');
              c.salvar();
            } },
            { texto: 'Até mais' },
          ],
        };
      },
    };
  }
  const teleTexto = (p) => `Para onde? Eu só levo a lugares que você já visitou a pé. Você tem ${p.dinheiro} moedas.`;
  function teleOpcoes(c, nome) {
    const p = c.p;
    const ops = G.TELEPORTES.filter((t) => t.id !== c.m.id && p.visitados[t.id] && (!t.nivel || p.nivel >= t.nivel)).map((t) => ({
      texto: `${t.nome} (${t.preco} moedas)`,
      acao: () => {
        if (p.dinheiro < t.preco) { G.ui.log(`O teleporte para ${t.nome} custa ${t.preco} moedas.`, 'perigo'); return; }
        p.dinheiro -= t.preco;
        G.ui.log(`${nome} abre um portal de luz. Destino: ${t.nome}.`, 'info');
        G.som.tocar('teleporte');
        c.trocarMapa(t.id, t.x, t.y);
        G.Conq.evento(c, 'teleporte');
      },
    }));
    if (!ops.length) return [{ texto: 'Ainda não visitei outros lugares' }];
    return ops.concat([{ texto: 'Voltar', acao: () => c.falarCom(c.npcs.find((n) => n.npc.nome === nome).id) }]);
  }

  G.NPCS.nina = guardia('Guardiã Nina', 'npcGuardia', 'Bem-vindo ao serviço das Guardiãs! Guardo os seus pertences, levo você longe e anoto onde você volta quando cair.');
  G.NPCS.tania = guardia('Guardiã Tânia', 'npcGuardia', 'Ufa, chegou até a caverna! Sou a Tânia, das Guardiãs. Aqui também dá para usar o baú, o teleporte e salvar o retorno.');
  (G.NPCS_EXTRA.colinas = G.NPCS_EXTRA.colinas || []).push({ id: 'tania', x: 84, y: 16 });
})();
