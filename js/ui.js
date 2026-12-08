// Interface em HTML por cima do jogo: barras, janelas, registro e telas de início e morte.
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);
  const ui = (G.ui = {});
  let cena = null;

  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0) + '%';
  const aberta = (id) => !$(id).hidden;

  ui.iniciar = function (c) {
    cena = c;
    $('icPocao').src = G.icones.pocao;
    $('btPocao').onclick = () => cena.usarItem('pocao');
    $('btAtr').onclick = () => ui.alternar('janAtr');
    $('btBag').onclick = () => ui.alternar('janBag');
    document.querySelectorAll('.janela .fechar').forEach((b) => {
      b.onclick = () => ui.fechar(b.closest('.janela').id);
    });
    $('listaAtr').onclick = (ev) => {
      const b = ev.target.closest('button[data-a]');
      if (b) cena.subirAtr(b.dataset.a);
    };
    $('listaBag').onclick = (ev) => {
      const b = ev.target.closest('button[data-i]');
      if (!b) return;
      const id = b.dataset.i, item = G.ITENS[id];
      $('descBag').textContent = item.nome + ': ' + item.desc + (item.usavel ? ' Toque de novo para usar.' : '');
      if (item.usavel && b.classList.contains('sel')) cena.usarItem(id);
      $('listaBag').querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
      const novo = $('listaBag').querySelector(`button[data-i="${id}"]`);
      if (novo) novo.classList.add('sel');
    };
    $('btReviver').onclick = () => cena.reviver();

    document.addEventListener('keydown', (ev) => {
      if (ev.target.tagName === 'INPUT' || !cena.jogando) return;
      const k = ev.key.toLowerCase();
      if (k === 'a') ui.alternar('janAtr');
      else if (k === 'i') ui.alternar('janBag');
      else if (k === '1' || k === 'q') cena.usarItem('pocao');
      else if (k === 'escape') { ui.fechar('janAtr'); ui.fechar('janBag'); }
    });

    ui.telaInicio();
  };

  ui.telaInicio = function () {
    const p = cena.p;
    $('inNome').value = p.nome;
    $('carregando').hidden = true;
    $('formInicio').hidden = false;
    const jogar = $('btJogar'), novo = $('btNovo');
    jogar.textContent = cena.temSave ? `Continuar · Nv. ${p.nivel}` : 'Jogar';
    novo.hidden = !cena.temSave;
    let confirmar = false;
    novo.onclick = () => {
      if (!confirmar) { confirmar = true; novo.textContent = 'Toque de novo para apagar o progresso'; return; }
      cena.novoJogo(nomeDigitado());
      comecar();
    };
    $('formInicio').onsubmit = (ev) => { ev.preventDefault(); comecar(); };
  };

  function nomeDigitado() {
    return $('inNome').value.trim().replace(/\s+/g, ' ').slice(0, 16) || 'Aventureiro';
  }

  function comecar() {
    $('inicio').hidden = true;
    $('hud').hidden = false;
    cena.comecar(nomeDigitado());
    ui.log(`Bem-vindo a ${G.NOME}, ${cena.p.nome}!`, 'info');
    ui.log('Toque no chão para andar e num monstro para atacar.', 'info');
    if (cena.p.pontos > 0) ui.log(`Você tem ${cena.p.pontos} pontos de atributo para distribuir.`, 'nivel');
  }

  ui.atualizar = function () {
    if (!cena) return;
    const p = cena.p, d = cena.der;
    $('hNome').textContent = p.nome;
    $('hNv').textContent = p.nivel;
    $('hNc').textContent = p.nivelClasse;
    $('bHp').style.width = pct(p.hp, d.hpMax);
    $('tHp').textContent = `${p.hp} / ${d.hpMax}`;
    $('bHp').classList.toggle('baixo', p.hp / d.hpMax < 0.25);
    $('bSp').style.width = pct(p.sp, d.spMax);
    $('tSp').textContent = `${p.sp} / ${d.spMax}`;
    const nb = G.xpBase(p.nivel);
    $('bXp').style.width = pct(p.xp, nb);
    $('tXp').textContent = `Base ${pct(p.xp, nb).replace(/\.\d+/, '')}`;
    const max = p.nivelClasse >= G.NIVEL_CLASSE_MAX, nc = G.xpClasse(p.nivelClasse);
    $('bXc').style.width = max ? '100%' : pct(p.xpc, nc);
    $('tXc').textContent = max ? 'Classe máx.' : `Classe ${pct(p.xpc, nc).replace(/\.\d+/, '')}`;
    $('qPocao').textContent = p.inv.pocao || 0;
    $('btPocao').classList.toggle('vazio', !(p.inv.pocao > 0));
    $('badge').hidden = p.pontos <= 0;
    $('badge').textContent = p.pontos;
    if (aberta('janAtr')) renderAtr();
    if (aberta('janBag')) renderBag();
  };

  function renderAtr() {
    const p = cena.p, d = cena.der;
    $('pLivres').textContent = p.pontos;
    $('listaAtr').innerHTML = G.ATRIBUTOS.map((a) => {
      const v = p.atr[a.id], custo = G.custoAtr(v);
      const pode = p.pontos >= custo && v < G.ATR_MAX;
      return `<div class="atr">
        <b class="sigla">${a.sigla}</b><span class="valor">${v}</span>
        <span class="efeito">${a.efeito}</span>
        <button class="mais" data-a="${a.id}" ${pode ? '' : 'disabled'} aria-label="Aumentar ${a.nome} (custa ${custo})">+<small>${custo}</small></button>
      </div>`;
    }).join('');
    const linhas = [
      ['Ataque', d.atk], ['Defesa', d.def], ['Precisão', d.prec], ['Esquiva', d.esq],
      ['Crítico', String(d.crit).replace('.', ',') + '%'], ['Ataques/s', (1000 / d.atraso).toFixed(2).replace('.', ',')],
      ['HP máximo', d.hpMax], ['SP máximo', d.spMax],
    ];
    $('derivados').innerHTML = linhas.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('');
  }

  function renderBag() {
    const p = cena.p;
    const ids = Object.keys(G.ITENS).filter((id) => p.inv[id] > 0);
    $('listaBag').innerHTML = ids.length
      ? ids.map((id) => `<button class="item" data-i="${id}" aria-label="${G.ITENS[id].nome}">
          <img src="${G.icones[id]}" alt=""><span>${G.ITENS[id].nome}</span><b>${p.inv[id]}</b></button>`).join('')
      : '<p class="vazia">Sua mochila está vazia. Derrote monstros para encontrar itens.</p>';
  }

  ui.alternar = function (id) {
    if (aberta(id)) ui.fechar(id); else ui.abrir(id);
  };
  ui.abrir = function (id) {
    $(id).hidden = false;
    if (id === 'janBag') $('descBag').textContent = 'Toque num item para ver o que ele faz.';
    ui.atualizar();
  };
  ui.fechar = function (id) { $(id).hidden = true; };

  ui.log = function (texto, tipo) {
    const el = document.createElement('div');
    el.className = tipo || 'info';
    el.textContent = texto;
    const log = $('log');
    log.appendChild(el);
    while (log.children.length > 5) log.firstChild.remove();
    setTimeout(() => el.classList.add('some'), 9000);
    setTimeout(() => el.remove(), 9700);
  };

  ui.alvo = function (m) {
    const box = $('alvo');
    if (!m || !m.vivo) { box.hidden = true; return; }
    box.hidden = false;
    $('aNome').textContent = m.d.nome;
    $('aNv').textContent = 'Nv. ' + m.d.nivel;
    $('aHp').style.width = pct(m.hp, m.d.hp);
  };

  ui.morte = function (mostrar) {
    $('morte').hidden = !mostrar;
    if (mostrar) $('btReviver').focus();
  };
})();
