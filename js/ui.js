// Interface em HTML por cima do jogo: barras, janelas, mini-mapa, diálogo, registro e telas.
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);
  const ui = (G.ui = {});
  let cena = null, iniciada = false;
  let selHab = null, selBag = null, abaLoja = 'comprar', escolhendo = null;
  const JANELAS = ['janAtr', 'janBag', 'janHab', 'janLoja'];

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
    ui.modoHab(null);
    ui.contagem(null);
    ui.atualizar();
  };

  function ligarEventos() {
    $('btHab').onclick = () => ui.alternar('janHab');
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
      const venda = cena.nivelHab('avaliar') ? ` Vale ${cena.precoVenda(id)} moedas na loja.` : '';
      $('descBag').textContent = item.nome + ': ' + item.desc + venda + (item.usavel ? ' Toque de novo para usar.' : '');
      if (item.usavel && selBag === id) cena.usarItem(id);
      selBag = id;
      $('bagBarra').hidden = !item.usavel;
      $('listaBag').querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
      const novo = $('listaBag').querySelector(`button[data-i="${id}"]`);
      if (novo) novo.classList.add('sel');
    };
    $('bagBarra').onclick = () => { if (selBag) ui.escolherSlot('i:' + selBag); };
    $('listaHab').onclick = (ev) => {
      const b = ev.target.closest('[data-h]');
      if (!b) return;
      const id = b.dataset.h;
      if (b.dataset.acao === 'mais') cena.aprenderHab(id);
      else if (b.dataset.acao === 'barra') { ui.escolherSlot('h:' + id); return; }
      selHab = id;
      renderHab();
    };
    $('abaComprar').onclick = () => { abaLoja = 'comprar'; renderLoja(); };
    $('abaVender').onclick = () => { abaLoja = 'vender'; renderLoja(); };
    $('listaLoja').onclick = (ev) => {
      const b = ev.target.closest('button[data-i]');
      if (!b) return;
      const id = b.dataset.i, q = b.dataset.q;
      if (abaLoja === 'comprar') cena.comprar(id, Number(q));
      else cena.vender(id, q === 'todos' ? cena.p.inv[id] || 0 : Number(q));
      renderLoja();
    };
    $('modoX').onclick = () => { cena.modo = null; escolhendo = null; ui.modoHab(null); renderBarra(); };
    montarBarra();
    $('btReviver').onclick = () => cena.reviver();
    document.addEventListener('keydown', (ev) => {
      if (ev.target.tagName === 'INPUT' || !cena || !cena.jogando) return;
      const k = ev.key.toLowerCase();
      if (k === 'a') ui.alternar('janAtr');
      else if (k === 'i') ui.alternar('janBag');
      else if (k === 'h') ui.alternar('janHab');
      else if (k === 'm') { if ($('mapaG').hidden) ui.abrirMapa(); else $('mapaG').hidden = true; }
      else if (k >= '1' && k <= '6') tocarSlot(Number(k) - 1);
      else if (k === 'escape') {
        JANELAS.forEach(ui.fechar); ui.fecharDialogo(); $('mapaG').hidden = true;
        cena.modo = null; escolhendo = null; ui.modoHab(null); renderBarra();
      }
    });
  }

  // ---------- barra de atalhos ----------
  function montarBarra() {
    const box = $('barra');
    box.textContent = '';
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('button');
      b.className = 'slot';
      b.dataset.s = i;
      let tSegura = 0, segurou = false;
      b.addEventListener('pointerdown', () => {
        segurou = false;
        clearTimeout(tSegura);
        tSegura = setTimeout(() => {
          // segurar o dedo limpa o espaço
          if (cena.p.barra[i] && !escolhendo) { segurou = true; cena.p.barra[i] = null; ui.log('Atalho removido.', 'info'); renderBarra(); cena.salvar(); }
        }, 650);
      });
      const soltar = () => clearTimeout(tSegura);
      b.addEventListener('pointerup', soltar);
      b.addEventListener('pointerleave', soltar);
      b.addEventListener('contextmenu', (ev) => ev.preventDefault());
      b.onclick = () => { if (!segurou) tocarSlot(i); };
      box.appendChild(b);
    }
  }

  function tocarSlot(i) {
    if (!cena) return;
    if (escolhendo) {
      const b = cena.p.barra;
      for (let k = 0; k < 6; k++) if (b[k] === escolhendo) b[k] = null;
      b[i] = escolhendo;
      escolhendo = null;
      ui.modoHab(null);
      cena.salvar();
      renderBarra();
      return;
    }
    cena.usarAtalho(i);
  }

  ui.escolherSlot = function (ref) {
    escolhendo = ref;
    JANELAS.forEach(ui.fechar);
    const nome = ref.startsWith('i:') ? G.ITENS[ref.slice(2)].nome : G.HABS[ref.slice(2)].nome;
    ui.modoHab(nome, 'toque num espaço da barra');
    renderBarra();
  };

  function siglaHtml(h) {
    return `<span class="sig${h.tipo === 'passiva' ? ' pas' : ''}" style="background:${h.cor}">${h.sigla}</span>`;
  }

  function renderBarra() {
    if (!cena) return;
    const p = cena.p, slots = $('barra').children;
    for (let i = 0; i < 6; i++) {
      const ref = p.barra[i], b = slots[i];
      let html = `<span class="tecla">${i + 1}</span>`, rotulo = `Atalho ${i + 1}: vazio`;
      b.classList.toggle('escolher', !!escolhendo);
      b.classList.toggle('vazio', !ref);
      b.classList.remove('semsp');
      if (ref && ref.startsWith('i:')) {
        const id = ref.slice(2), it = G.ITENS[id];
        html += `<img src="${G.icones[id]}" alt=""><span class="qtd">${p.inv[id] || 0}</span>`;
        rotulo = `Atalho ${i + 1}: ${it.nome} (${p.inv[id] || 0})`;
        b.classList.toggle('semsp', !(p.inv[id] > 0));
      } else if (ref) {
        const h = G.HABS[ref.slice(2)];
        html += siglaHtml(h) + '<i class="cd" style="height:0"></i>';
        rotulo = `Atalho ${i + 1}: ${h.nome}`;
      }
      b.innerHTML = html;
      b.setAttribute('aria-label', rotulo);
      b.title = rotulo;
    }
    ui.tickBarra();
  }

  // Sombra de recarga e cor apagada quando falta SP (chamado várias vezes por segundo)
  ui.tickBarra = function () {
    if (!cena) return;
    const p = cena.p, slots = $('barra').children, agora = Date.now();
    for (let i = 0; i < 6; i++) {
      const ref = p.barra[i];
      if (!ref || !ref.startsWith('h:')) continue;
      const id = ref.slice(2), h = G.HABS[id], lv = G.nivelHab(p, id), b = slots[i];
      const fim = Math.max(G.recargas[id] || 0, G.recargas._g || 0);
      const cd = b.querySelector('.cd');
      if (cd) cd.style.height = fim > agora && h.recarga ? Math.min(100, ((fim - agora) / Math.max(h.recarga, 300)) * 100) + '%' : '0';
      b.classList.toggle('semsp', lv <= 0 || p.sp < h.sp(Math.max(1, lv)));
    }
  };

  ui.modoHab = function (nome, texto) {
    if (!nome) { $('modo').hidden = true; return; }
    $('modoTxt').textContent = `${nome}: ${texto}`;
    $('modo').hidden = false;
  };

  let tCont = 0;
  ui.contagem = function (seg) {
    clearInterval(tCont);
    const el = $('contagem');
    if (seg == null) { el.hidden = true; return; }
    const fim = Date.now() + seg * 1000;
    el.hidden = false;
    const passo = () => {
      const r = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      el.textContent = r + 's';
      if (r <= 0) clearInterval(tCont);
    };
    passo();
    tCont = setInterval(passo, 250);
  };

  ui.buffs = function () {
    const agora = Date.now();
    $('buffs').innerHTML = Object.keys(G.buffs || {}).map((id) => {
      const b = G.buffs[id], r = Math.max(0, Math.ceil((b.ate - agora) / 1000));
      const extra = id === 'barreira' ? ` · ${b.escudo}` : '';
      return `<span>${G.HABS[id].nome} ${r}s${extra}</span>`;
    }).join('');
  };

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
    $('hClasse').textContent = G.CLASSES[p.classe].nome;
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
    const max = p.nivelClasse >= G.nivelClasseMax(p), nc = G.xpClasse(p.nivelClasse, p.classe);
    $('bXc').style.width = max ? '100%' : pct(p.xpc, nc);
    $('tXc').textContent = max ? 'Classe máx.' : `Classe ${pct(p.xpc, nc).replace(/\.\d+/, '')}`;
    $('badge').hidden = p.pontos <= 0;
    $('badge').textContent = p.pontos;
    $('badgeHab').hidden = p.pontosHab <= 0;
    $('badgeHab').textContent = p.pontosHab;
    renderBarra();
    ui.buffs();
    if (aberta('janAtr')) renderAtr();
    if (aberta('janBag')) renderBag();
    if (aberta('janHab')) renderHab();
    if (aberta('janLoja')) renderLoja();
  };

  function renderAtr() {
    const p = cena.p, d = cena.der;
    $('pLivres').textContent = p.pontos;
    $('listaAtr').innerHTML = G.ATRIBUTOS.map((a) => {
      const v = p.atr[a.id], custo = G.custoAtr(v), bonus = d.atrEf[a.id] - v;
      const pode = p.pontos >= custo && v < G.ATR_MAX;
      return `<div class="atr">
        <b class="sigla">${a.sigla}</b><span class="valor">${v}${bonus ? `<small style="color:#2f7d46;font-size:13px">+${bonus}</small>` : ''}</span>
        <span class="efeito">${a.efeito}</span>
        <button class="mais" data-a="${a.id}" ${pode ? '' : 'disabled'} aria-label="Aumentar ${a.nome} (custa ${custo})">+<small>${custo}</small></button>
      </div>`;
    }).join('');
    const linhas = [
      ['Ataque', d.atk], ['Ataque mágico', d.matk], ['Defesa', d.def], ['Precisão', d.prec], ['Esquiva', d.esq],
      ['Crítico', String(d.crit).replace('.', ',') + '%'], ['Ataques/s', (1000 / d.atraso).toFixed(2).replace('.', ',')],
      ['Alcance', d.alcance > 2 ? d.alcance + ' casas' : 'corpo a corpo'],
      ['HP máximo', d.hpMax], ['SP máximo', d.spMax],
    ];
    $('derivados').innerHTML = linhas.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('');
  }

  function linhaHab(p, id) {
    const h = G.HABS[id], lv = G.nivelHab(p, id), motivo = G.podeAprender(p, id);
    const ativa = h.tipo !== 'passiva';
    const sub = lv > 0 ? h.desc(lv, p) : (h.ganha ? h.resumo : `Nv. 1: ${h.desc(1, p)}`);
    const nivel = h.ganha ? (lv ? 'aprendida' : 'não aprendida') : `Nv. ${lv}/${h.max}`;
    return `<div class="hab${selHab === id ? ' sel' : ''}">
      ${siglaHtml(h)}
      <div class="info" data-h="${id}" role="button" tabindex="0"><b>${h.nome} <small style="display:inline;font-weight:800">· ${nivel}</small></b><small>${sub}</small></div>
      <div class="bts">
        ${ativa && lv > 0 ? `<button class="mini" data-h="${id}" data-acao="barra" aria-label="Pôr ${h.nome} na barra">Barra</button>` : ''}
        ${h.ganha ? '' : `<button class="mais" data-h="${id}" data-acao="mais" ${motivo ? 'disabled' : ''} aria-label="Aprender ${h.nome}">+</button>`}
      </div>
    </div>`;
  }

  function renderHab() {
    const p = cena.p, c = G.CLASSES[p.classe];
    $('pHab').textContent = p.pontosHab;
    $('habTitulo').textContent = 'Habilidades · ' + c.nome;
    let html = c.habs.map((id) => linhaHab(p, id)).join('');
    if (p.classe !== 'aprendiz') html += '<p class="secao">Aprendiz</p>' + G.CLASSES.aprendiz.habs.map((id) => linhaHab(p, id)).join('');
    $('listaHab').innerHTML = html;
    if (!selHab || !G.HABS[selHab]) { $('descHab').textContent = 'Toque numa habilidade para ver os detalhes. "+" gasta um ponto; "Barra" põe na barra de atalhos.'; return; }
    const h = G.HABS[selHab], lv = G.nivelHab(p, selHab), motivo = G.podeAprender(p, selHab);
    const partes = [`<b>${h.nome}</b>: ${h.resumo}`];
    if (h.tipo !== 'passiva' && h.tipo !== 'alterna' || selHab === 'sumir') {
      const l = Math.max(1, lv);
      const conj = h.conj(l);
      partes.push(`Custo: ${h.sp(l)} SP${conj ? ` · conjuração de ${(conj / 1000).toFixed(1).replace('.', ',')} s` : ''}${h.alcance ? ` · alcance ${h.alcance === 'arma' ? 'da arma' : h.alcance + ' casas'}` : ''}.`);
    }
    if (lv > 0) partes.push(`Agora: ${h.desc(lv, p)}`);
    if (!h.ganha && lv < h.max) partes.push(`Próximo nível: ${h.desc(lv + 1, p)}`);
    if (motivo && !h.ganha && lv < h.max && motivo !== 'Sem pontos de habilidade.') partes.push(`<i>${motivo}</i>`);
    $('descHab').innerHTML = partes.join('<br>');
  }

  function renderLoja() {
    const p = cena.p;
    $('lojaOuro').textContent = p.dinheiro;
    $('abaComprar').setAttribute('aria-selected', abaLoja === 'comprar');
    $('abaVender').setAttribute('aria-selected', abaLoja === 'vender');
    if (abaLoja === 'comprar') {
      $('listaLoja').innerHTML = G.LOJA.map((id) => {
        const it = G.ITENS[id], pr = cena.precoCompra(id);
        return `<div class="prod"><img src="${G.icones[id]}" alt=""><div><b>${it.nome}</b><small>${pr} moedas · você tem ${p.inv[id] || 0}</small></div>
          <div class="bts"><button class="mini" data-i="${id}" data-q="1" ${p.dinheiro < pr ? 'disabled' : ''}>+1</button><button class="mini" data-i="${id}" data-q="10" ${p.dinheiro < pr * 10 ? 'disabled' : ''}>+10</button></div></div>`;
      }).join('');
      return;
    }
    const ids = Object.keys(G.ITENS).filter((id) => p.inv[id] > 0);
    $('listaLoja').innerHTML = ids.length ? ids.map((id) => {
      const it = G.ITENS[id], pr = cena.precoVenda(id);
      return `<div class="prod"><img src="${G.icones[id]}" alt=""><div><b>${it.nome} ×${p.inv[id]}</b><small>${pr} moedas cada</small></div>
        <div class="bts"><button class="mini" data-i="${id}" data-q="1">1</button><button class="mini" data-i="${id}" data-q="todos">Todos</button></div></div>`;
    }).join('') : '<p class="vazia">Você não tem nada para vender.</p>';
  }

  ui.abrirLoja = function (aba) {
    abaLoja = aba;
    ui.abrir('janLoja');
  };

  function renderBag() {
    const p = cena.p;
    $('bagOuro').textContent = p.dinheiro;
    const ids = Object.keys(G.ITENS).filter((id) => p.inv[id] > 0);
    $('listaBag').innerHTML = ids.length
      ? ids.map((id) => `<button class="item" data-i="${id}" aria-label="${G.ITENS[id].nome}">
          <img src="${G.icones[id]}" alt=""><span>${G.ITENS[id].nome}</span><b>${p.inv[id]}</b></button>`).join('')
      : '<p class="vazia">Sua mochila está vazia. Derrote monstros para encontrar itens.</p>';
  }

  ui.alternar = function (id) { if (aberta(id)) ui.fechar(id); else ui.abrir(id); };
  ui.abrir = function (id) {
    // no celular só cabe uma janela por vez
    if (window.innerWidth < 900) JANELAS.forEach((j) => { if (j !== id) ui.fechar(j); });
    $(id).hidden = false;
    if (id === 'janBag') { selBag = null; $('bagBarra').hidden = true; $('descBag').textContent = 'Toque num item para ver o que ele faz.'; }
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
    const av = cena && cena.nivelHab('avaliar') > 0;
    $('aInfo').hidden = !av;
    if (av) $('aInfo').textContent = `HP ${Math.max(0, m.hp)}/${m.d.hp}` + (m.d.drops.length ? ' · ' + m.d.drops.map(([i]) => G.ITENS[i].nome).join(', ') : '');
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
    for (const n of cn.npcs) if (n.visivel !== false) marcar(c, n.gx, n.gy, n.aviso && n.aviso.visible ? '#ff8a2a' : '#ffd23f', grande ? 2 : 1);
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
