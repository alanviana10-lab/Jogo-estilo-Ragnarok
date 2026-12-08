// Interface em HTML por cima do jogo: barras, janelas, mini-mapa, diálogo, registro e telas.
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);
  const ui = (G.ui = {});
  let cena = null, iniciada = false;

  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0) + '%';
  const aberta = (id) => !$(id).hidden;

  // Cores do mini-mapa por tipo de chão (mesma ordem de G.TIPOS) e por objeto
  const COR_CHAO = ['#6cae4a', '#3f7d3a', '#bfae5e', '#c49a63', '#e2cf96', '#4a9edb', '#bab3a6', '#a09477'];
  const COR_OBJ = { arvore: '#2e5f2c', pinheiro: '#24502e', pedra: '#7d828a', rochedo: '#7a6c52', arbusto: '#3a7a36', arbustoSeco: '#9a7a46', muro: '#6e6a64', torre: '#5e5a54', fonte: '#5aa8de', templo: '#d6a93c', barricada: '#c9a13a' };
  const COR_PREDIO = '#9a5a3c';

  // ---------- ligação com a cena (a cada mapa novo) ----------
  ui.vincular = function (c) {
    cena = c;
    if (!iniciada) { iniciada = true; ligarEventos(); ui.telaInicio(); }
    construirMini(c.m);
    ui.alvo(null);
    ui.fecharDialogo();
    ui.morte(false);
    ui.atualizar();
  };

  function ligarEventos() {
    $('btPocao').onclick = () => cena.usarItem('pocao');
    $('btLaranja').onclick = () => cena.usarItem('pocaoLaranja');
    $('btAtr').onclick = () => ui.alternar('janAtr');
    $('btBag').onclick = () => ui.alternar('janBag');
    $('mini').onclick = () => ui.abrirMapa();
    $('mapaG').onclick = () => { $('mapaG').hidden = true; };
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
      if (ev.target.tagName === 'INPUT' || !cena || !cena.jogando) return;
      const k = ev.key.toLowerCase();
      if (k === 'a') ui.alternar('janAtr');
      else if (k === 'i') ui.alternar('janBag');
      else if (k === 'm') { if ($('mapaG').hidden) ui.abrirMapa(); else $('mapaG').hidden = true; }
      else if (k === '1' || k === 'q') cena.usarItem('pocao');
      else if (k === '2') cena.usarItem('pocaoLaranja');
      else if (k === 'escape') { ui.fechar('janAtr'); ui.fechar('janBag'); ui.fecharDialogo(); $('mapaG').hidden = true; }
    });
    $('icPocao').src = G.icones.pocao;
    $('icLaranja').src = G.icones.pocaoLaranja;
  }

  // ---------- tela de início ----------
  ui.telaInicio = function () {
    const p = cena.p;
    $('inNome').value = p.nome;
    $('carregando').hidden = true;
    $('formInicio').hidden = false;
    const jogar = $('btJogar'), novo = $('btNovo');
    jogar.textContent = G.temSave ? `Continuar · Nv. ${p.nivel}` : 'Jogar';
    novo.hidden = !G.temSave;
    let confirmar = false;
    novo.onclick = () => {
      if (!confirmar) { confirmar = true; novo.textContent = 'Toque de novo para apagar o progresso'; return; }
      fecharInicio();
      boasVindas(nomeDigitado(), true);
      cena.novoJogo(nomeDigitado());
    };
    $('formInicio').onsubmit = (ev) => {
      ev.preventDefault();
      fecharInicio();
      cena.comecar(nomeDigitado());
      boasVindas(cena.p.nome, !G.temSave);
    };
  };

  function nomeDigitado() {
    return $('inNome').value.trim().replace(/\s+/g, ' ').slice(0, 16) || 'Aventureiro';
  }
  function fecharInicio() { $('inicio').hidden = true; $('hud').hidden = false; }
  function boasVindas(nome, novo) {
    ui.log(`Bem-vindo a ${G.NOME}, ${nome}!`, 'info');
    if (novo) ui.log('Fale com a Instrutora Lia, na praça: toque nela.', 'nivel');
    else ui.log('Toque no chão para andar e num monstro para atacar.', 'info');
  }

  // ---------- barras e janelas ----------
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
    $('qLaranja').textContent = p.inv.pocaoLaranja || 0;
    $('btLaranja').hidden = !(p.inv.pocaoLaranja > 0);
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

  ui.alternar = function (id) { if (aberta(id)) ui.fechar(id); else ui.abrir(id); };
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

  // ---------- diálogo ----------
  ui.dialogo = function (nome, texto, opcoes) {
    $('dNome').textContent = nome;
    $('dTexto').textContent = texto;
    const box = $('dOpcoes');
    box.textContent = '';
    for (const op of opcoes || []) {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.textContent = op.texto;
      b.onclick = () => { ui.fecharDialogo(); if (op.acao) op.acao(); };
      box.appendChild(b);
    }
    $('dialogo').hidden = false;
  };
  ui.fecharDialogo = function () { $('dialogo').hidden = true; };

  // ---------- nome do mapa ----------
  let tBanner;
  ui.banner = function (nome) {
    const b = $('banner');
    $('bNome').textContent = nome;
    b.hidden = false;
    b.classList.remove('some');
    clearTimeout(tBanner);
    tBanner = setTimeout(() => {
      b.classList.add('some');
      tBanner = setTimeout(() => { b.hidden = true; }, 700);
    }, 2600);
  };

  // ---------- mini-mapa ----------
  // A imagem tem 1 pixel por casa; o CSS gira 45° e achata pela metade, como a visão isométrica.
  const ESC = 3; // pixels de tela por casa no mini-mapa
  let base = null;

  function construirMini(m) {
    const cv = document.createElement('canvas');
    cv.width = m.W; cv.height = m.H;
    const c = cv.getContext('2d');
    const img = c.createImageData(m.W, m.H);
    const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    const cores = COR_CHAO.map(rgb);
    for (let i = 0; i < m.tipo.length; i++) {
      const [r, g, b] = cores[m.tipo[i]];
      img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    for (const o of m.objs) {
      c.fillStyle = COR_OBJ[o.tipo] || COR_PREDIO;
      c.fillRect(o.x, o.y, o.w, o.h);
    }
    for (const pt of m.portais) {
      c.fillStyle = '#9fe0ff';
      c.fillRect(pt.x0 - 1, pt.y0 - 1, pt.x1 - pt.x0 + 3, pt.y1 - pt.y0 + 3);
    }
    base = cv;
    for (const id of ['miniC', 'mapaC']) {
      const alvo = $(id);
      alvo.width = m.W; alvo.height = m.H;
      alvo.getContext('2d').drawImage(cv, 0, 0);
    }
    const cm = $('miniM');
    cm.width = m.W; cm.height = m.H;
    const tam = m.W * ESC + 'px';
    for (const id of ['miniC', 'miniM']) { $(id).style.width = tam; $(id).style.height = m.H * ESC + 'px'; }
    $('miniNome').textContent = m.nome;
    $('mapaNome').textContent = m.nome;
  }

  function marcar(c, x, y, cor, t) {
    c.fillStyle = cor;
    c.fillRect(Math.round(x) - t, Math.round(y) - t, t * 2 + 1, t * 2 + 1);
  }

  function desenharMarcadores(c, cn, grande) {
    const m = cn.m;
    c.clearRect(0, 0, m.W, m.H);
    for (const n of cn.npcs) marcar(c, n.gx, n.gy, '#ffd23f', grande ? 2 : 1);
    marcar(c, cn.h.gx, cn.h.gy, '#ffffff', grande ? 3 : 1);
    marcar(c, cn.h.gx, cn.h.gy, '#ff3a2a', grande ? 1 : 0);
  }

  ui.miniAtualizar = function (cn) {
    if (!base || cn !== cena) return;
    const c = $('miniM').getContext('2d');
    desenharMarcadores(c, cn, false);
    // centraliza o herói: (u, v) em pixels da imagem -> tela com rotate(45) e scaleY(0.5)
    const u = cn.h.gx * ESC, v = cn.h.gy * ESC;
    const X = (u - v) * Math.SQRT1_2, Y = (u + v) * Math.SQRT1_2 * 0.5;
    const caixa = $('mini');
    const tx = caixa.clientWidth / 2 - X, ty = (caixa.clientHeight - 18) / 2 - Y;
    $('miniIn').style.transform = `translate(${tx}px, ${ty}px) scale(1, 0.5) rotate(45deg)`;
    if (!$('mapaG').hidden) desenharMarcadores($('mapaM').getContext('2d'), cn, true);
  };

  ui.abrirMapa = function () {
    if (!cena) return;
    const m = cena.m, box = $('mapaG');
    box.hidden = false;
    const cm = $('mapaM');
    cm.width = m.W; cm.height = m.H;
    // tamanho para o losango caber na tela
    const larg = Math.min(window.innerWidth * 0.92, 900), alt = window.innerHeight * 0.7;
    const lado = Math.min(larg / Math.SQRT2, (alt * 2) / Math.SQRT2);
    for (const id of ['mapaC', 'mapaM']) { $(id).style.width = lado + 'px'; $(id).style.height = lado + 'px'; }
    const X = lado * Math.SQRT2;
    $('mapaIn').style.width = X + 'px';
    $('mapaIn').style.height = X / 2 + 'px';
    $('mapaRot').style.transform = `translate(${X / 2}px, 0) scale(1, 0.5) rotate(45deg)`;
    desenharMarcadores(cm.getContext('2d'), cena, true);
  };
})();
