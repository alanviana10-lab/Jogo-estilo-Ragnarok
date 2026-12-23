// Interface em HTML por cima do jogo: barras, janelas, mini-mapa, diálogo, registro e telas.
(function () {
  'use strict';
  const G = window.G;
  const $ = (id) => document.getElementById(id);
  const ui = (G.ui = {});
  let cena = null, iniciada = false;
  let selHab = null, selBag = null, abaLoja = 'comprar', lojaId = 'bento', escolhendo = null;
  let abaBag = 'itens', selPeca = null, confirmar = null, refinoProprio = false, refinoEnc = false, fabTipo = 'forja', fabElem = null;
  const JANELAS = ['janAtr', 'janBag', 'janHab', 'janLoja', 'janRefino', 'janFab', 'janDiario', 'janBau', 'janPet', 'janAj', 'janOpcoes'];

  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0) + '%';
  const aberta = (id) => !$(id).hidden;

  // Cores do mini-mapa por tipo de chão (mesma ordem de G.TIPOS) e por objeto
  const COR_CHAO = ['#6cae4a', '#3f7d3a', '#bfae5e', '#c49a63', '#e2cf96', '#4a9edb', '#bab3a6', '#a09477', '#5a5064', '#0d0b12'];
  const COR_OBJ = { arvore: '#2e5f2c', pinheiro: '#24502e', pedra: '#7d828a', rochedo: '#7a6c52', arbusto: '#3a7a36', arbustoSeco: '#9a7a46', muro: '#6e6a64', torre: '#5e5a54', fonte: '#5aa8de', templo: '#d6a93c', barricada: '#c9a13a', paredeCaverna: '#2e2836', estalagmite: '#6a5e74', cristal: '#9fe0ff', coluna: '#e8e4d8', colunaQuebrada: '#cfc8b8', barraca: '#c8a060', fogueira: '#e87a2a', caixote: '#9a6a3a' };
  const COR_PREDIO = '#9a5a3c';
  const moedas = { p: null, v: 0 }; // v0.21.1: o dinheiro da última atualização (som de moedas)

  // ---------- ligação com a cena (a cada mapa novo) ----------
  ui.vincular = function (c) {
    cena = c;
    if (!iniciada) { iniciada = true; ligarEventos(); ui.telaInicio(); }
    construirMini(c.m);
    // v0.20.3: desenha aos poucos os ícones do que o jogador carrega e guarda
    const p = c.p;
    G.prepararIcones([...Object.keys(p.inv), ...p.equips.map((e) => e.id), ...Object.keys(p.bau.itens), ...p.bau.equips.map((e) => e.id)]);
    $('escuro').hidden = !c.m.def.escuro;
    $('mini').classList.toggle('escuro', !!c.m.def.escuro);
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
    $('btDiario').onclick = () => ui.alternar('janDiario');
    $('bagPet').onclick = () => ui.abrirPet();
    $('corpoAj').onclick = (ev) => {
      const b = ev.target.closest('button[data-f="dispensar"]');
      if (!b || !cena.p.aj) return;
      const nome = G.AJUDANTES[cena.p.aj.tipo].nome;
      ui.dialogo('Ajudante', `Dispensar ${nome}? O dinheiro do contrato não volta.`, [{ texto: 'Dispensar', acao: () => { G.Aj.remover(cena, null); G.ui.log(`${nome} foi dispensado.`, 'info'); } }, { texto: 'Manter' }]);
    };
    $('corpoPet').onclick = (ev) => {
      const b = ev.target.closest('button[data-f]');
      if (!b) return;
      const f = b.dataset.f;
      if (f === 'comer') G.Pet.alimentar(cena);
      else if (f === 'guardar') G.Pet.guardar(cena);
      else if (f === 'chocar') G.Pet.chocar(cena, Number(b.dataset.i));
      else if (f === 'nome') G.Pet.renomear(cena, $('petNomeIn').value);
      renderPet();
    };
    $('abaBauMochila').onclick = () => { abaBau = 'mochila'; renderBau(); };
    $('abaBau').onclick = () => { abaBau = 'bau'; renderBau(); };
    $('listaBau').onclick = (ev) => {
      const b = ev.target.closest('button[data-f]');
      if (!b) return;
      const { f, i, q, u } = b.dataset, p = cena.p;
      if (f === 'gi') G.Bau.guardarItem(cena, i, q === 'todos' ? p.inv[i] || 0 : Number(q));
      else if (f === 'ti') G.Bau.tirarItem(cena, i, q === 'todos' ? p.bau.itens[i] || 0 : Number(q));
      else if (f === 'gp') G.Bau.guardarPeca(cena, Number(u));
      else if (f === 'tp') G.Bau.tirarPeca(cena, Number(u));
      ui.atualizar();
    };
    $('rastro').onclick = () => ui.abrir('janDiario');
    $('listaDiario').onclick = (ev) => {
      const ab = ev.target.closest('button[data-aba]');
      if (ab) { abaDiario = ab.dataset.aba; renderDiario(); return; }
      const ti = ev.target.closest('button[data-t]');
      if (ti) { G.Conq.usarTitulo(cena, ti.dataset.t || null); return; }
      const pr = ev.target.closest('button[data-pr]');
      if (pr) { G.Conq.receber(cena, Number(pr.dataset.pr)); return; }
      const b = ev.target.closest('button[data-m]');
      if (!b) return;
      const id = b.dataset.m;
      if (b.dataset.f === 'rastrear') { cena.p.miss.rastro = id; cena.salvar(); ui.atualizar(); }
      else if (b.dataset.f === 'abandonar') {
        const d = G.defMissao(cena.p, id);
        ui.dialogo('Diário', `Abandonar a missão "${d.nome}"? O progresso se perde.`, [{ texto: 'Abandonar', acao: () => G.Miss.abandonar(cena, id) }, { texto: 'Manter' }]);
      }
    };
    $('mini').onclick = () => ui.abrirMapa();
    ligarOpcoes();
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
    $('abaItens').onclick = () => { abaBag = 'itens'; confirmar = null; renderBag(); };
    $('abaEquip').onclick = () => { abaBag = 'equip'; confirmar = null; renderBag(); };
    $('listaEquip').onclick = (ev) => {
      if (ev.target.closest('#btSemChapeu')) {
        cena.p.semChapeu = !cena.p.semChapeu;
        G.ui.log(cena.p.semChapeu ? 'Chapéu escondido: o bônus continua valendo.' : 'Chapéu à mostra de novo.', 'info');
        cena.atualizarVisualHeroi(); cena.salvar(); renderBag(); return;
      }
      const b = ev.target.closest('[data-u]');
      if (!b) return;
      selPeca = Number(b.dataset.u) || null; confirmar = null;
      renderBag();
    };
    $('detEquip').onclick = (ev) => {
      const b = ev.target.closest('button[data-acao]');
      if (!b) return;
      const a = b.dataset.acao;
      if (a === 'equipar') cena.equipar(selPeca);
      else if (a === 'tirar') cena.desequipar(G.slotDe(cena.p, selPeca));
      else if (a === 'carta') {
        const k = 'c:' + b.dataset.c;
        if (confirmar !== k) { confirmar = k; renderBag(); return; }
        cena.encaixarCarta(selPeca, b.dataset.c);
      }
      confirmar = null;
      renderBag();
    };
    $('listaFab').onclick = (ev) => {
      const b = ev.target.closest('button[data-r]');
      if (b) { cena.fabricar(fabTipo, Number(b.dataset.r), fabElem); renderFab(); return; }
      if (ev.target.closest('#btRefinoProprio')) ui.abrirRefino(true);
    };
    $('fabElem').onclick = (ev) => {
      const b = ev.target.closest('button[data-e]');
      if (!b) return;
      fabElem = b.dataset.e || null;
      renderFab();
    };
    $('listaRefino').onclick = (ev) => {
      const b = ev.target.closest('button[data-u]');
      if (!b) return;
      const uid = Number(b.dataset.u), e = G.peca(cena.p, uid), enc = !!e && encNaPeca(e);
      if (e && !enc && G.chanceRefino(e.ref) < 100 && confirmar !== 'r:' + uid) { confirmar = 'r:' + uid; renderRefino(); return; }
      confirmar = null;
      cena.refinar(uid, refinoProprio, enc);
      renderRefino();
    };
    // v0.19.4: escolher entre a Pedra de Refino e a Pedra Encantada
    $('refPedra').onclick = (ev) => {
      const b = ev.target.closest('button[data-pedra]');
      if (!b) return;
      refinoEnc = b.dataset.pedra === 'encantada'; confirmar = null;
      renderRefino();
    };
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
      if (b.dataset.u) cena.venderPeca(Number(b.dataset.u));
      else if (abaLoja === 'comprar') cena.comprar(id, Number(q));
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
      else if (k === 'j') ui.alternar('janDiario');
      else if (k === 'p') ui.alternar('janPet');
      else if (k === 'u') ui.alternar('janAj');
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
        html += `<img src="${G.icone(id)}" alt=""><span class="qtd">${p.inv[id] || 0}</span>`;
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
      const extra = id === 'barreira' || id === 'escudoGelo' || id === 'escudoFe' ? ` · ${b.escudo}` : '';
      const h = G.HABS[id] || {}, sig = h.sigla || (h.nome || id).slice(0, 2);
      return `<span title="${h.nome || id}" style="--c:${h.cor || '#8a7a6a'}"><i>${sig}</i>${isFinite(b.ate) ? r + 's' : ''}${extra}</span>`;
    }).join('');
  };

  // ---------- tela de início (v0.22.1: título desenhado, menu e 3 espaços de personagem) ----------
  // Fundo da tela de título: céu de fim de tarde, montanhas, o castelo de Valdora no morro, pinheiros,
  // nuvens andando e vaga-lumes subindo. Desenhado no código, como o resto do jogo.
  // ---------- v0.22.3: heróis vivos na tela inicial (respiram e piscam) ----------
  const cacheHeroi = new Map();
  // o herói desenhado uma vez em tamanho grande; depois só é copiado a cada quadro
  function imagemHeroi(p) {
    const k = JSON.stringify([p.classe, p.visual, p.equipado, (p.equips || []).map((e) => e.uid + e.id), p.tinta, p.semChapeu]);
    let img = cacheHeroi.get(k);
    if (!img) {
      if (cacheHeroi.size > 40) cacheHeroi.clear();
      const R = 6; img = document.createElement('canvas'); img.width = 40 * R; img.height = 72 * R;
      const c = img.getContext('2d'); c.scale(R, R);
      try { G.desenharHeroiEm(c, p); } catch (err) { /* sem desenho */ }
      cacheHeroi.set(k, img);
    }
    return img;
  }
  let silhueta = null;
  function imagemSilhueta() {
    if (silhueta) return silhueta;
    const base = imagemHeroi(G.novoEstado('', { pele: '#f0c6a0', cabelo: '#6b3e22', penteado: 'rabo', barba: 'sem' }));
    silhueta = document.createElement('canvas'); silhueta.width = base.width; silhueta.height = base.height;
    const c = silhueta.getContext('2d');
    c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(70,60,80,.82)'; c.fillRect(0, 0, silhueta.width, silhueta.height);
    return silhueta;
  }
  // desenha o herói com os pés em (x, pe), esc pontos por unidade do desenho (40 x 72); t em ms
  function pintarHeroi(c, p, x, pe, esc, t, parado) {
    const s = t / 1000, resp = parado ? 0 : Math.sin(s * 2.4);
    c.save();
    c.translate(x, pe); c.scale(1 - resp * 0.006, 1 + resp * 0.018); c.translate(-20 * esc, -71 * esc);
    c.drawImage(parado ? imagemSilhueta() : imagemHeroi(p), 0, 0, 40 * esc, 72 * esc);
    // pisca a cada 4 s e pouco (cada herói no seu tempo), menos quem usa enfeite no rosto
    const fase = ((t + (p.nome || '').length * 900) % 4300);
    if (!parado && fase < 150 && !(p.equipado && p.equipado.rosto)) { c.scale(esc, esc); G.piscarHeroi(c, p); }
    c.restore();
  }
  function pedestal(c, cx, pe, rx, ry) {
    c.fillStyle = '#5a5260'; c.fillRect(cx - rx, pe, rx * 2, ry * 0.9);
    c.beginPath(); c.ellipse(cx, pe + ry * 0.9, rx, ry, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#a9a0ae'; c.beginPath(); c.ellipse(cx, pe, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3e3444'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, pe, rx * 0.8, ry * 0.6, 0, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
  }
  // canvas da tela inicial com um herói que se mexe: { p, l, a (tamanho em pontos), ped (pedestal), vazio (silhueta) }
  const vivos = new Map();
  function pintarVivo(cv, v, t) {
    const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(v.l * d), H = Math.round(v.a * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, v.l, v.a);
    const pe = v.a - (v.ped ? 16 : 3), esc = Math.min(v.l / 44, (v.a - (v.ped ? 22 : 4)) / 72);
    if (v.ped) pedestal(c, v.l / 2, pe, v.l * 0.36, 7);
    else { c.fillStyle = 'rgba(30,20,10,.25)'; c.beginPath(); c.ellipse(v.l / 2, pe, 13 * esc, 3 * esc, 0, 0, Math.PI * 2); c.fill(); }
    pintarHeroi(c, v.p, v.l / 2, pe, esc, t, v.vazio);
    if (v.vazio) {
      c.font = '900 40px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(62,38,20,.7)';
      c.strokeText('+', v.l / 2, pe - 46 * esc); c.fillStyle = '#ffe9a8'; c.fillText('+', v.l / 2, pe - 46 * esc);
    }
  }
  function viver(cv, p, l, a, ped, vazio) {
    const v = { p, l, a, ped, vazio };
    vivos.set(cv, v); pintarVivo(cv, v, performance.now());
  }
  function animarVivos(t) {
    for (const [cv, v] of vivos) {
      if (!cv.isConnected) vivos.delete(cv);
      else if (cv.offsetParent && !v.vazio) pintarVivo(cv, v, t);
    }
  }

  const fundoTitulo = (() => {
    let raf = 0, base = null, nuvens = [], luzes = [], w = 0, h = 0, dpr = 1, ultimo = 0;
    // v0.22.3: bandeiras e janelas animadas, pássaros, estrela cadente, o herói na abertura e quem mais quiser o quadro
    let bandeiras = [], janelas = [], passaros = [], estrela = null, proxEstrela = 0, heroi = null, aCada = null;
    const cv = () => $('tituloFundo');
    let semente = 7;
    const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
    function serra(c, y0, amp, passos, cor, seed) {
      semente = seed;
      c.beginPath(); c.moveTo(0, h);
      for (let i = 0; i <= passos; i++) { const x = (i / passos) * w; c.lineTo(x, y0 - rnd() * amp - (i % 2 ? amp * 0.25 : 0)); }
      c.lineTo(w, h); c.closePath(); c.fillStyle = cor; c.fill();
    }
    function castelo(c, cx, by, u) {
      c.fillStyle = '#2b3550';
      c.beginPath(); c.ellipse(cx, by + u * 1.6, u * 9, u * 2.6, 0, Math.PI, 0); c.fill(); // morro
      const torre = (x, tw, th, teto) => {
        c.fillStyle = '#2b3550'; c.fillRect(x - tw / 2, by - th, tw, th);
        c.beginPath(); c.moveTo(x - tw / 2 - u * 0.25, by - th); c.lineTo(x, by - th - teto); c.lineTo(x + tw / 2 + u * 0.25, by - th); c.closePath(); c.fill();
        c.strokeStyle = '#2b3550'; c.lineWidth = Math.max(1, u * 0.12);
        c.beginPath(); c.moveTo(x, by - th - teto); c.lineTo(x, by - th - teto - u * 1.1); c.stroke();
        bandeiras.push({ x, y: by - th - teto - u * 1.1, u, f: bandeiras.length * 1.7 }); // a bandeira balança no quadro
      };
      c.fillStyle = '#2b3550'; c.fillRect(cx - u * 4.2, by - u * 2.4, u * 8.4, u * 2.4); // muralha
      for (let i = -4; i <= 3; i++) c.fillRect(cx + i * u + u * 0.15, by - u * 2.9, u * 0.6, u * 0.6); // ameias
      torre(cx - u * 3.6, u * 1.3, u * 4.2, u * 1.8);
      torre(cx + u * 3.6, u * 1.3, u * 4.0, u * 1.7);
      torre(cx - u * 1.2, u * 1.5, u * 5.8, u * 2.3);
      torre(cx + u * 1.3, u * 1.7, u * 7.0, u * 2.6);
      // janelas acesas
      c.fillStyle = '#ffd77a';
      [[-3.6, 3.2], [3.6, 3], [-1.2, 4.6], [1.3, 5.8], [1.3, 4.6], [-1.2, 3.4], [0.1, 1.3], [-2.4, 1.3], [2.5, 1.3]].forEach(([dx, dy], i) => {
        const j = { x: cx + dx * u - u * 0.18, y: by - dy * u, w: u * 0.36, h: u * 0.6, f: i * 2.3, v: 0.6 + (i % 3) * 0.35 };
        c.fillRect(j.x, j.y, j.w, j.h); janelas.push(j);
      });
    }
    function pinheiro(c, x, by, a, cor) {
      c.fillStyle = cor; c.beginPath();
      for (let k = 0; k < 3; k++) { const yy = by - a * (0.25 + k * 0.28), lg = a * (0.32 - k * 0.07); c.moveTo(x - lg, yy + a * 0.18); c.lineTo(x, yy - a * 0.22); c.lineTo(x + lg, yy + a * 0.18); }
      c.fill(); c.fillRect(x - a * 0.04, by - a * 0.12, a * 0.08, a * 0.14);
    }
    function preparar() {
      const el = cv(); dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      base = document.createElement('canvas'); base.width = el.width; base.height = el.height;
      const c = base.getContext('2d'); c.scale(dpr, dpr);
      const hz = h * (h > w ? 0.47 : 0.6), u = Math.max(5, Math.min(w, h) * 0.024);
      bandeiras = []; janelas = [];
      passaros = [0, 1, 2].map((i) => ({ x: w * (0.15 + i * 0.3), y: hz * (0.55 + (i % 2) * 0.18), v: 14 + i * 5, s: 0.8 + (i % 2) * 0.35, f: i * 2 }));
      const ceu = c.createLinearGradient(0, 0, 0, hz);
      ceu.addColorStop(0, '#24345e'); ceu.addColorStop(0.45, '#6a5a8a'); ceu.addColorStop(0.78, '#e59a6a'); ceu.addColorStop(1, '#f7d79a');
      c.fillStyle = ceu; c.fillRect(0, 0, w, h);
      // estrelas no alto
      semente = 3;
      for (let i = 0; i < 70; i++) { const y = rnd() * hz * 0.4; c.fillStyle = `rgba(255,250,230,${0.25 + rnd() * 0.6 * (1 - y / (hz * 0.4))})`; c.fillRect(rnd() * w, y, 1.3, 1.3); }
      // sol se pondo
      const sx = w * 0.7, sy = hz * 0.93, sr = Math.min(w, h) * 0.09;
      const brilho = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 5);
      brilho.addColorStop(0, 'rgba(255,236,180,.9)'); brilho.addColorStop(0.18, 'rgba(255,214,140,.55)'); brilho.addColorStop(1, 'rgba(255,190,120,0)');
      c.fillStyle = brilho; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff1c4'; c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      // montanhas
      serra(c, hz * 0.86, h * 0.16, 9, '#8a7aa6', 11);
      serra(c, hz * 0.96, h * 0.12, 12, '#5f5f8a', 23);
      castelo(c, w * 0.3, hz + u * 0.6, u);
      serra(c, hz * 1.12, h * 0.06, 16, '#3a4766', 37);
      // campos em baixo, com névoa
      const chao = c.createLinearGradient(0, hz * 1.05, 0, h);
      chao.addColorStop(0, '#34485a'); chao.addColorStop(1, '#1b2436');
      c.fillStyle = chao; c.fillRect(0, hz * 1.1, w, h);
      const nevoa = c.createLinearGradient(0, hz * 0.95, 0, hz * 1.25);
      nevoa.addColorStop(0, 'rgba(247,215,154,0)'); nevoa.addColorStop(0.5, 'rgba(247,215,154,.18)'); nevoa.addColorStop(1, 'rgba(247,215,154,0)');
      c.fillStyle = nevoa; c.fillRect(0, hz * 0.95, w, hz * 0.3);
      // pinheiros na frente, dos dois lados
      semente = 51;
      for (let i = 0; i < 26; i++) {
        const lado = i % 2 ? 1 : 0, x = lado ? w - rnd() * w * 0.3 : rnd() * w * 0.3, by = h * (0.86 + rnd() * 0.16), a = h * (0.12 + rnd() * 0.12);
        pinheiro(c, x, by, a, i < 13 ? '#1f2b3e' : '#152032');
      }
      // nuvens (cada uma desenhada uma vez)
      semente = 77;
      nuvens = [];
      for (let i = 0; i < 6; i++) {
        const nw = Math.min(w, h) * (0.25 + rnd() * 0.25), nh = nw * 0.35, nc = document.createElement('canvas');
        nc.width = Math.round(nw * dpr); nc.height = Math.round(nh * dpr);
        const x = nc.getContext('2d'); x.scale(dpr, dpr);
        for (let k = 0; k < 7; k++) {
          const px = nw * (0.15 + rnd() * 0.7), py = nh * (0.45 + rnd() * 0.25), r = nh * (0.22 + rnd() * 0.2);
          const g = x.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, 'rgba(255,226,200,.55)'); g.addColorStop(1, 'rgba(255,226,200,0)');
          x.fillStyle = g; x.fillRect(0, 0, nw, nh);
        }
        nuvens.push({ c: nc, w: nw, h: nh, x: rnd() * (w + nw) - nw, y: hz * (0.1 + rnd() * 0.5), v: 4 + rnd() * 8 });
      }
      luzes = [];
      for (let i = 0; i < 22; i++) luzes.push({ x: rnd() * w, y: h * (0.7 + rnd() * 0.3), v: 6 + rnd() * 12, f: rnd() * 6.28, r: 1 + rnd() * 1.6 });
    }
    function quadro(t) {
      raf = requestAnimationFrame(quadro);
      if (t - ultimo < 33) return; // uns 30 quadros por segundo bastam
      const dt = Math.min(0.1, (t - ultimo) / 1000); ultimo = t;
      const c = cv().getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const n of nuvens) {
        n.x += n.v * dt; if (n.x > w) n.x = -n.w;
        c.drawImage(n.c, n.x, n.y, n.w, n.h);
      }
      const s = t / 1000;
      for (const b of bandeiras) {
        const u = b.u, f = s * 3.2 + b.f;
        c.fillStyle = '#c2453b'; c.beginPath(); c.moveTo(b.x, b.y);
        c.quadraticCurveTo(b.x + u * 0.45, b.y + Math.sin(f) * u * 0.16, b.x + u * 0.95, b.y + u * 0.25 + Math.sin(f + 1.2) * u * 0.14);
        c.quadraticCurveTo(b.x + u * 0.45, b.y + u * 0.5 + Math.sin(f + 0.6) * u * 0.14, b.x, b.y + u * 0.5);
        c.closePath(); c.fill();
      }
      for (const j of janelas) {
        const a = 0.5 * Math.max(0, Math.sin(s * j.v + j.f) * Math.sin(s * j.v * 2.7 + j.f * 1.3));
        if (a > 0.02) { c.fillStyle = `rgba(255,246,200,${a.toFixed(2)})`; c.fillRect(j.x, j.y, j.w, j.h); }
      }
      for (const p of passaros) {
        p.x += p.v * dt; p.f += dt * 7; if (p.x > w + 20) { p.x = -20; p.y = h * (0.2 + Math.random() * 0.15); }
        const a = Math.sin(p.f) * 3 * p.s, y = p.y + Math.sin(p.f * 0.3) * 3;
        c.strokeStyle = 'rgba(30,24,44,.75)'; c.lineWidth = 1.6; c.beginPath();
        c.moveTo(p.x - 7 * p.s, y - a); c.quadraticCurveTo(p.x - 3 * p.s, y - 3 * p.s - a * 0.5, p.x, y);
        c.quadraticCurveTo(p.x + 3 * p.s, y - 3 * p.s - a * 0.5, p.x + 7 * p.s, y - a); c.stroke();
      }
      if (!proxEstrela) proxEstrela = s + 3 + Math.random() * 5;
      if (!estrela && s > proxEstrela) estrela = { t0: s, x: w * (0.35 + Math.random() * 0.55), y: h * (0.04 + Math.random() * 0.14), dx: -w * 0.28, dy: h * 0.07 };
      if (estrela) {
        const k = (s - estrela.t0) / 0.9;
        if (k >= 1) { estrela = null; proxEstrela = s + 6 + Math.random() * 7; }
        else {
          const hx = estrela.x + estrela.dx * k, hy = estrela.y + estrela.dy * k, a = Math.sin(k * Math.PI);
          const g = c.createLinearGradient(hx - estrela.dx * 0.3, hy - estrela.dy * 0.3, hx, hy);
          g.addColorStop(0, 'rgba(255,250,220,0)'); g.addColorStop(1, `rgba(255,250,220,${a.toFixed(2)})`);
          c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(hx - estrela.dx * 0.3, hy - estrela.dy * 0.3); c.lineTo(hx, hy); c.stroke();
          c.fillStyle = `rgba(255,252,236,${a.toFixed(2)})`; c.beginPath(); c.arc(hx, hy, 2, 0, Math.PI * 2); c.fill();
        }
      }
      if (heroi) {
        heroi.a = Math.max(0, Math.min(1, heroi.a + (heroi.sai ? -dt * 3 : dt * 2)));
        if (heroi.sai && heroi.a <= 0) heroi = null;
        else {
          const alto = Math.min(h * 0.25, 190), esc = alto / 72, pe = h * (h > w ? 0.75 : 0.84), x = w * (h > w ? 0.5 : 0.62);
          c.save(); c.globalAlpha = heroi.a;
          c.fillStyle = 'rgba(20,14,8,.35)'; c.beginPath(); c.ellipse(x, pe, 15 * esc, 3.6 * esc, 0, 0, Math.PI * 2); c.fill();
          pintarHeroi(c, heroi.p, x, pe, esc, t);
          c.restore();
        }
      }
      for (const l of luzes) {
        l.y -= l.v * dt; l.f += dt * 2; if (l.y < h * 0.55) { l.y = h * (0.95 + Math.random() * 0.1); l.x = Math.random() * w; }
        const a = 0.35 + Math.sin(l.f) * 0.3;
        c.fillStyle = `rgba(255,236,150,${Math.max(0, a)})`;
        c.beginPath(); c.arc(l.x + Math.sin(l.f * 0.7) * 6, l.y, l.r, 0, Math.PI * 2); c.fill();
      }
      if (aCada) aCada(t);
    }
    const aoMudar = () => { if (raf) preparar(); };
    return {
      iniciar() { preparar(); if (!raf) { ultimo = 0; raf = requestAnimationFrame(quadro); } window.addEventListener('resize', aoMudar); },
      parar() { cancelAnimationFrame(raf); raf = 0; heroi = null; window.removeEventListener('resize', aoMudar); },
      // o herói de pé no campo (abertura); null: some devagar
      heroi(p) { if (p) heroi = { p, a: heroi ? heroi.a : 0 }; else if (heroi) heroi.sai = true; },
      aCadaQuadro(fn) { aCada = fn; },
    };
  })();

  const PAINEIS_INI = ['menuInicio', 'painelPers', 'formInicio', 'painelSobre', 'painelCred', 'confIni'];
  let espacoNovo = 1, voltarSobre = 'menuInicio', inicioLigado = false;
  const escIni = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const naTela = () => !$('inicio').hidden;
  function mostrarIni(id) { PAINEIS_INI.forEach((k) => { $(k).hidden = k !== id; }); $('inicio').scrollTop = 0; }
  const algumSave = () => G.resumoEspacos().some((e) => e.p);
  // o espaço com personagem jogado há menos tempo (0 se não houver)
  function espacoRecente() {
    let m = null;
    for (const e of G.resumoEspacos()) if (e.p && (!m || e.quando > m.quando)) m = e;
    return m ? m.n : 0;
  }
  function tempoAtras(ms) {
    if (!ms) return '';
    const min = Math.floor((Date.now() - ms) / 60000);
    if (min < 2) return 'agora há pouco';
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `há ${h} h`;
    const d = Math.floor(h / 24);
    if (d === 1) return 'ontem';
    if (d < 30) return `há ${d} dias`;
    const dt = new Date(ms);
    return `em ${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
  }
  const resumoPers = (p) => `${G.nomeClasse(p)} · Nv. ${p.nivel}${p.classe !== 'aprendiz' || p.nivelClasse > 1 ? ` / ${p.nivelClasse}` : ''}`;
  ui.telaInicio = function () {
    $('carregando').hidden = true;
    $('iniVersao').textContent = 'Versão ' + G.VERSAO;
    $('sobreVer').textContent = `Reinos de Elúria · versão ${G.VERSAO}.`;
    document.body.classList.add('naTela');
    fundoTitulo.iniciar();
    fundoTitulo.aCadaQuadro(animarVivos);
    ligarInicio();
    if (algumSave()) mostrarMenu(); else abrirNovo(G.espacoLivre() || 1, false);
    // v0.22.3: abertura com "Toque para começar" (num navegador controlado por programa, os testes, ela é pulada;
    // #abertura no endereço mostra assim mesmo)
    if (!navigator.webdriver || /abertura/.test(location.hash)) abrirAbertura();
  };
  function abrirAbertura() {
    const r = G.resumoEspacos().find((x) => x.n === G.espaco && x.p);
    document.body.classList.add('abrindo');
    $('abertura').hidden = false;
    fundoTitulo.heroi(r ? r.p : G.novoEstado('', G.visualPadrao()));
    const sair = (ev) => {
      if (ev.type === 'keydown' && !['Enter', ' ', 'Escape'].includes(ev.key)) return;
      if (!document.body.classList.contains('abrindo')) return;
      ev.preventDefault();
      $('inicio').removeEventListener('click', sair); document.removeEventListener('keydown', sair);
      document.body.classList.remove('abrindo');
      $('abertura').hidden = true;
      fundoTitulo.heroi(null);
      const cx = $('caixaInicio');
      cx.classList.add('entrando'); setTimeout(() => cx.classList.remove('entrando'), 1000);
    };
    $('inicio').addEventListener('click', sair); document.addEventListener('keydown', sair);
    $('toqueIni').focus({ preventScroll: true });
  }
  function mostrarMenu() {
    const e = G.resumoEspacos().find((x) => x.n === G.espaco && x.p);
    if (!e) { const r = espacoRecente(); if (r) { G.usarEspaco(r); mostrarMenu(); } else abrirNovo(G.espacoLivre() || 1, false); return; }
    $('contInfo').textContent = `${e.p.nome} · ${resumoPers(e.p)}`;
    viver($('cvCont'), e.p, 44, 52, false);
    mostrarIni('menuInicio');
  }
  function mostrarPers(aviso) {
    const lista = G.resumoEspacos();
    $('persAviso').hidden = !aviso; $('persAviso').textContent = aviso || '';
    $('listaPers').innerHTML = lista.map((e) => {
      if (!e.p) {
        return `<div class="espaco vazio" data-n="${e.n}"><canvas aria-hidden="true"></canvas><b>Vazio</b><span>Espaço ${e.n}<br>${e.quebrado ? 'não abre' : 'livre'}</span>`
          + `<div class="acoes"><button data-a="novo">Criar</button>${e.quebrado ? '<button class="apagar" data-a="apagar">Apagar</button>' : ''}</div></div>`;
      }
      const mapa = G.MAPAS[e.p.mapa] ? G.MAPAS[e.p.mapa].nome : '';
      const nv = `Nv. ${e.p.nivel}${e.p.classe !== 'aprendiz' || e.p.nivelClasse > 1 ? ` / ${e.p.nivelClasse}` : ''}`;
      return `<div class="espaco${e.n === G.espaco ? ' atual' : ''}" data-n="${e.n}" title="${escIni(tempoAtras(e.quando))}"><canvas aria-hidden="true"></canvas><b>${escIni(e.p.nome)}</b>`
        + `<span>${escIni(G.nomeClasse(e.p))}<br>${nv}<br>${escIni(mapa)}</span>`
        + `<div class="acoes"><button class="jogar" data-a="jogar">Jogar</button><button class="apagar" data-a="apagar" aria-label="Apagar ${escIni(e.p.nome)}">Apagar</button></div></div>`;
    }).join('');
    lista.forEach((e) => viver($('listaPers').querySelector(`.espaco[data-n="${e.n}"] canvas`), e.p || {}, 96, 128, true, !e.p));
    mostrarIni('painelPers');
  }
  // ---------- v0.22.2: criação do boneco ----------
  // A prévia usa a roupa de qualquer classe (o personagem começa como Aprendiz); a aparência vale para todas.
  const boneco = { visual: G.visualPadrao() };
  function desenharPrevia() {
    // v0.22.3: só com a roupa de Aprendiz, a de quem começa (e a faca e a roupa de algodão do começo)
    viver($('cvPrevia'), G.novoEstado('', boneco.visual), 140, 172, true);
    $('nomePent').textContent = G.nomeAparencia('penteados', boneco.visual.penteado);
    $('nomeBarba').textContent = G.nomeAparencia('barbas', boneco.visual.barba);
    for (const [id, campo] of [['escPele', 'pele'], ['escCabelo', 'cabelo']]) {
      for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.dataset.cor === boneco.visual[campo]));
    }
  }
  function ligarBoneco() {
    const A = G.APARENCIA;
    const cores = (id, lista, campo) => {
      $(id).innerHTML = lista.map(([cor, nome]) => `<button type="button" data-cor="${cor}" style="background:${cor}" aria-label="${nome}" title="${nome}" aria-pressed="false"></button>`).join('');
      $(id).onclick = (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        boneco.visual[campo] = b.dataset.cor; desenharPrevia();
      };
    };
    cores('escPele', A.peles, 'pele');
    cores('escCabelo', A.cabelos, 'cabelo');
    const passo = (ant, prox, lista, campo) => {
      const mudar = (d) => {
        const ids = lista.map((x) => x[0]), i = ids.indexOf(boneco.visual[campo]);
        boneco.visual[campo] = ids[(i + d + ids.length) % ids.length]; desenharPrevia();
      };
      $(ant).onclick = () => mudar(-1); $(prox).onclick = () => mudar(1);
    };
    passo('pentAnt', 'pentProx', A.penteados, 'penteado');
    passo('barbaAnt', 'barbaProx', A.barbas, 'barba');
    $('btSortear').onclick = () => {
      const um = (lista) => lista[Math.floor(Math.random() * lista.length)][0];
      // barba em um a cada três sorteios, para não sair quase sempre barbudo
      boneco.visual = { pele: um(A.peles), cabelo: um(A.cabelos), penteado: um(A.penteados), barba: Math.random() < 0.34 ? um(A.barbas.slice(1)) : 'sem' };
      desenharPrevia();
    };
  }

  function abrirNovo(n, comVoltar) {
    espacoNovo = n;
    boneco.visual = G.visualPadrao();
    desenharPrevia();
    $('formTitulo').textContent = G.ESPACOS > 1 ? `Novo personagem · espaço ${n}` : 'Novo personagem';
    $('inNome').value = '';
    $('inNome').placeholder = 'Nome do personagem';
    $('btFormVoltar').hidden = !comVoltar;
    voltarSobre = 'formInicio';
    mostrarIni('formInicio');
  }
  function confirmarIni(texto, rotulo, perigo, acao, voltar) {
    $('confTexto').textContent = texto;
    $('confSim').textContent = rotulo;
    $('confSim').className = 'primario' + (perigo ? ' perigo' : '');
    $('confSim').onclick = acao;
    $('confNao').hidden = !voltar;
    $('confNao').onclick = voltar;
    mostrarIni('confIni');
  }
  const avisoIni = (texto) => confirmarIni(texto, 'Ok', false, () => (algumSave() ? mostrarMenu() : abrirNovo(G.espacoLivre() || 1, false)), null);
  // entra no personagem do espaço n
  function entrarEspaco(n) {
    if (n === G.espacoCarregado && G.temSave) {
      G.usarEspaco(n);
      fecharInicio();
      cena.comecar(cena.p.nome);
      boasVindas(cena.p.nome, false);
      return;
    }
    const nome = (G.resumoEspacos().find((e) => e.n === n) || {}).p;
    if (!nome || !cena.abrirEspaco(n)) { mostrarPers('Esse personagem não abriu. Os outros espaços continuam iguais.'); return; }
    fecharInicio();
    boasVindas(nome.nome, false);
  }
  function apagarEspaco(n) {
    G.apagar(n);
    G.som.tocar('tirar');
    if (n === G.espacoCarregado) { G.espacoCarregado = 0; G.temSave = false; }
    if (n === G.espaco) { const r = espacoRecente(); if (r) G.usarEspaco(r); }
    if (algumSave()) mostrarPers(); else abrirNovo(G.espacoLivre() || 1, false);
  }
  function ligarInicio() {
    if (inicioLigado) return;
    inicioLigado = true;
    ligarBoneco();
    $('btContinuar').onclick = () => entrarEspaco(G.espaco);
    $('btNovoJogo').onclick = () => {
      const n = G.espacoLivre();
      if (n) abrirNovo(n, true);
      else mostrarPers('Os 3 espaços estão ocupados. Apague um personagem para criar outro.');
    };
    $('btPersonagens').onclick = () => mostrarPers();
    $('btPersVoltar').onclick = () => (algumSave() ? mostrarMenu() : abrirNovo(G.espacoLivre() || 1, false));
    $('btFormVoltar').onclick = () => (algumSave() ? mostrarMenu() : null);
    const abrirSobre = (de) => { voltarSobre = de; mostrarIni('painelSobre'); };
    $('btSobre').onclick = () => abrirSobre('menuInicio');
    $('btFormSobre').onclick = () => abrirSobre('formInicio');
    $('btCreditos').onclick = () => mostrarIni('painelCred'); // v0.24.0
    $('btCredVoltar').onclick = () => mostrarIni('painelSobre');
    $('btSobreVoltar').onclick = () => mostrarIni(voltarSobre);
    $('btIniOpc').onclick = () => ui.abrir('janOpcoes');
    $('btFormOpc').onclick = () => ui.abrir('janOpcoes');
    $('listaPers').onclick = (ev) => {
      const b = ev.target.closest('button[data-a]'), el = b && b.closest('.espaco');
      if (!el) return;
      const n = Number(el.dataset.n), e = G.resumoEspacos().find((x) => x.n === n);
      if (b.dataset.a === 'jogar') entrarEspaco(n);
      else if (b.dataset.a === 'novo') abrirNovo(n, true);
      else if (b.dataset.a === 'apagar') {
        const quem = e && e.p ? `${e.p.nome} (${resumoPers(e.p)})` : `o que está no espaço ${n}`;
        confirmarIni(`Apagar ${quem} para sempre? Não tem como desfazer.`, 'Apagar', true, () => apagarEspaco(n), () => mostrarPers());
      }
    };
    $('formInicio').onsubmit = (ev) => {
      ev.preventDefault();
      const nome = nomeDigitado(), n = espacoNovo;
      G.usarEspaco(n);
      fecharInicio();
      const visual = Object.assign({}, boneco.visual);
      if (G.espacoCarregado === n && !G.temSave) cena.comecar(nome, visual); // a cena já tem um personagem novo deste espaço
      else cena.novoJogo(nome, visual);
      boasVindas(nome, true);
    };
  }

  function nomeDigitado() {
    return $('inNome').value.trim().replace(/\s+/g, ' ').slice(0, 16) || 'Aventureiro';
  }
  function fecharInicio() {
    $('inicio').hidden = true; $('hud').hidden = false;
    document.body.classList.remove('naTela', 'abrindo');
    fundoTitulo.parar(); vivos.clear();
    ui.fechar('janOpcoes');
  }

  function boasVindas(nome, novo) {
    ui.log(`Bem-vindo a ${G.NOME}, ${nome}!`, 'info');
    if (novo) ui.log('Fale com a Instrutora Lia, na praça: toque nela.', 'nivel');
    else ui.log('Toque no chão para andar e num monstro para atacar.', 'info');
    // v0.19.4: problema na troca de imagens (assets/trocas.js); no celular não há console para ver
    const f = G.trocasFalhas || [];
    if (f.length) ui.log(`Troca de imagens: ${f[0]}${f.length > 1 ? ` (e mais ${f.length - 1})` : ''}`, 'perigo');
  }

  // ---------- barras e janelas ----------
  // v0.19.1: o nome do herói diminui a letra para caber no quadro
  function ajustarNome() {
    const el = $('hNome');
    for (let f = 16; f >= 8; f--) { el.style.fontSize = `calc(${f}px * var(--f))`; if (el.scrollWidth <= el.clientWidth + 1) break; }
  }
  // v0.19.1: os quadros do topo ficam em duas colunas, um embaixo do outro, sem se cruzar
  ui.layout = function () {
    if (!cena || $('hud').hidden) return;
    const vis = (id) => !$(id).hidden;
    const gap = 6;
    const conversa = vis('dialogo') || JANELAS.some((j) => vis(j));
    const hn = $('hNome'); if (hn.clientWidth && hn.scrollWidth > hn.clientWidth + 1) ajustarNome();
    // coluna da esquerda: status, aviso de conquista, efeitos
    let y = $('status').getBoundingClientRect().bottom + gap;
    const ca = $('conqAviso');
    const bf = $('buffs');
    if (vis('conqAviso')) {
      ca.style.top = y + 'px';
      bf.style.top = (y + ca.offsetHeight + gap) + 'px';
      // v0.19.2: se os efeitos baterem no registro (celular deitado, letra grande), o aviso passa por cima deles por 3 s
      const a = bf.getBoundingClientRect(), b = $('log').getBoundingClientRect();
      const bate = bf.offsetHeight && $('log').offsetHeight && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      if (!bate) y += ca.offsetHeight + gap;
    }
    bf.style.top = y + 'px';
    // coluna da direita: mini-mapa, alvo, missão, evento
    const limite = $('rodape').getBoundingClientRect().top - ($('log').offsetHeight || 0) - gap;
    y = $('mini').getBoundingClientRect().bottom + gap;
    for (const id of ['alvo', 'rastro', 'eventoBox']) {
      const el = $(id);
      if (id === 'eventoBox') el.classList.toggle('escondido', conversa || (G.evento ? false : true));
      if (el.hidden || el.classList.contains('escondido')) continue;
      el.style.top = y + 'px'; el.style.bottom = 'auto';
      const h = el.offsetHeight;
      if (id === 'eventoBox' && y + h > limite) { el.classList.add('escondido'); continue; }
      // v0.24.1: celular deitado com alvo: a missão não cabe acima dos botões, então vai para o lado do mini-mapa
      if (id === 'rastro') {
        el.style.right = '';
        const m = $('mini').getBoundingClientRect(), livre = m.left - gap - $('status').getBoundingClientRect().right - gap;
        if (y + h > $('rodape').getBoundingClientRect().top && livre >= el.offsetWidth) {
          el.style.top = m.top + 'px'; el.style.right = (window.innerWidth - m.left + gap) + 'px'; continue;
        }
      }
      y += h + gap;
    }
  };
  setInterval(() => ui.layout(), 200);

  ui.atualizar = function () {
    if (!cena) return;
    const p = cena.p, d = cena.der;
    // v0.21.1: som de moedas quando o dinheiro muda (comprar, vender, prêmio), menos ao abrir o jogo
    if (moedas.p === p && moedas.v !== p.dinheiro) G.som.tocar('moedas');
    moedas.p = p; moedas.v = p.dinheiro;
    if ($('hNome').textContent !== p.nome) { $('hNome').textContent = p.nome; ajustarNome(); }
    $('hTitulo').hidden = !p.titulo;
    $('hTitulo').textContent = p.titulo || '';
    $('buffs').classList.toggle('comTitulo', !!p.titulo);
    const lanterna = ['acess1', 'acess2'].some((l) => { const e = G.equipado(p, l); return e && e.id === 'lanternaCristal'; });
    $('escuro').classList.toggle('lanterna', lanterna);
    $('hClasse').textContent = G.nomeClasse(p);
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
    ui.atualizarBadgeDiario();
    renderBarra();
    ui.buffs();
    if (aberta('janAtr')) renderAtr();
    if (aberta('janBag')) renderBag();
    if (aberta('janHab')) renderHab();
    if (aberta('janLoja')) renderLoja();
    if (aberta('janRefino')) renderRefino();
    if (aberta('janDiario')) renderDiario();
    if (aberta('janBau')) renderBau();
    if (aberta('janPet')) renderPet();
    if (aberta('janAj')) renderAj();
    ui.atualizarRastro();
    if (aberta('janFab')) renderFab();
  };

  function renderAtr() {
    const p = cena.p, d = cena.der;
    $('pLivres').textContent = p.pontos;
    $('listaAtr').innerHTML = G.ATRIBUTOS.map((a) => {
      const v = p.atr[a.id], custo = G.custoAtr(v), bonus = d.atrEf[a.id] - v;
      const pode = p.pontos >= custo && v < G.ATR_MAX;
      return `<div class="atr">
        <b class="sigla">${a.sigla}</b><span class="valor">${v}${bonus ? `<small class="bonusAtr">+${bonus}</small>` : ''}</span>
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
    $('habTitulo').textContent = 'Habilidades · ' + G.nomeClasse(p);
    let html = c.habs.map((id) => linhaHab(p, id)).join('');
    for (const b of G.familia(p.classe).slice(1)) html += `<p class="secao">${G.CLASSES[b].nome}</p>` + G.CLASSES[b].habs.map((id) => linhaHab(p, id)).join('');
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

  function resumoEquip(d) {
    const partes = [];
    if (d.atk) partes.push(`Ataque ${d.atk}`);
    if (d.matk) partes.push(`At. mágico ${d.matk}`);
    if (d.def) partes.push(`Defesa ${d.def}`);
    if (d.bonus) partes.push(G.textoBonus(d.bonus));
    if (d.nivel > 1) partes.push(`Nv. ${d.nivel}`);
    return partes.join(' · ');
  }

  function renderLoja() {
    const p = cena.p, loja = G.LOJAS[lojaId];
    $('lojaTitulo').textContent = loja.nome;
    $('lojaOuro').textContent = p.dinheiro;
    $('abaComprar').setAttribute('aria-selected', abaLoja === 'comprar');
    $('abaVender').setAttribute('aria-selected', abaLoja === 'vender');
    if (abaLoja === 'comprar') {
      // Na ferraria, só aparece o que a sua classe pode usar
      const ids = loja.itens.filter((id) => !G.EQUIPS[id] || G.paraClasse(G.EQUIPS[id], p.classe));
      $('listaLoja').innerHTML = ids.map((id) => {
        const eq = G.EQUIPS[id], pr = cena.precoCompra(id);
        const sub = eq ? `${pr} moedas · ${resumoEquip(eq)}${eq.enc ? ` · ${eq.enc} encaixe` : ''}` : `${pr} moedas · você tem ${p.inv[id] || 0}`;
        const nivelRuim = eq && p.nivel < eq.nivel;
        return `<div class="prod"><img src="${G.icone(id)}" alt=""><div><b>${G.nomeItem(id)}</b><small${nivelRuim ? ' class="ruim"' : ''}>${sub}</small></div>
          <div class="bts"><button class="mini" data-i="${id}" data-q="1" ${p.dinheiro < pr ? 'disabled' : ''}>+1</button>${eq ? '' : `<button class="mini" data-i="${id}" data-q="10" ${p.dinheiro < pr * 10 ? 'disabled' : ''}>+10</button>`}</div></div>`;
      }).join('');
      return;
    }
    const ids = Object.keys(G.ITENS).filter((id) => p.inv[id] > 0 && !G.ITENS[id].missao);
    const pecas = p.equips.filter((e) => !G.slotDe(p, e.uid));
    let html = pecas.map((e) => `<div class="prod"><img src="${G.icone(e.id)}" alt=""><div><b>${G.nomePeca(e)}</b><small>${cena.precoVenda(e.id)} moedas${e.cartas.length ? ' · as cartas vão junto!' : ''}</small></div>
      <div class="bts"><button class="mini" data-i="${e.id}" data-u="${e.uid}">Vender</button></div></div>`).join('');
    html += ids.map((id) => {
      const it = G.ITENS[id], pr = cena.precoVenda(id);
      return `<div class="prod"><img src="${G.icone(id)}" alt=""><div><b>${it.nome} ×${p.inv[id]}</b><small>${pr} moedas cada</small></div>
        <div class="bts"><button class="mini" data-i="${id}" data-q="1">1</button><button class="mini" data-i="${id}" data-q="todos">Todos</button></div></div>`;
    }).join('');
    $('listaLoja').innerHTML = html || '<p class="vazia">Você não tem nada para vender. Equipamentos vestidos não aparecem aqui.</p>';
  }

  ui.abrirLoja = function (aba, loja) {
    abaLoja = aba;
    lojaId = loja || 'bento';
    G.lojaAtual = lojaId;
    ui.abrir('janLoja');
  };

  ui.abrirRefino = function (proprio) {
    confirmar = null; refinoProprio = !!proprio; refinoEnc = false;
    $('refTitulo').textContent = proprio ? 'Seu refino (Mãos Firmes)' : 'Refino da Brígida';
    ui.abrir('janRefino');
  };

  // ---------- fabricação: forja do Forjador e laboratório do Alquimista ----------
  ui.abrirFab = function (tipo) {
    fabTipo = tipo; fabElem = null;
    $('fabTitulo').textContent = tipo === 'forja' ? 'Forja' : 'Laboratório';
    ui.abrir('janFab');
  };

  function renderFab() {
    const p = cena.p, forja = fabTipo === 'forja';
    const chance = G.chanceFab(fabTipo, p, cena.der);
    $('fabInfo').innerHTML = `Chance de dar certo: <b>${chance}%</b>. Se falhar, os materiais se perdem.`;
    const nEl = forja ? cena.nivelHab('forjaElemental') : 0;
    const libs = Object.keys(G.ELEMENTOS).filter((k) => G.ELEMENTOS[k].nivel <= nEl);
    $('fabElem').innerHTML = nEl ? '<div class="abas">' + [['', 'Sem elemento']].concat(libs.map((k) => [k, G.ELEMENTOS[k].nome]))
      .map(([k, t]) => `<button data-e="${k}" aria-selected="${(fabElem || '') === k}">${t}</button>`).join('') + '</div>'
      + `<p class="dicaRef">${libs.map((k) => `${G.ELEMENTOS[k].nome}: +1 ${G.nomeItem(G.ELEMENTOS[k].mat)}`).join(' · ')}</p>` : '';
    let html = G.RECEITAS[fabTipo].map((r, i) => {
      const motivo = cena.motivoFab(fabTipo, r, fabElem);
      const mats = Object.keys(r.mats).map((k) => {
        const tem = p.inv[k] || 0, falta = tem < r.mats[k];
        return `<span${falta ? ' class="ruim"' : ''}>${tem}/${r.mats[k]} ${G.nomeItem(k)}</span>`;
      }).join(' · ');
      const bloq = cena.nivelHab(forja ? 'forjarArmas' : 'prepararPocoes') < r.nivel;
      const sub = bloq ? `<span class="ruim">Libera no nível ${r.nivel} da habilidade.</span>` : mats + (motivo && !bloq && motivo !== 'Faltam materiais.' ? ` · <span class="ruim">${motivo}</span>` : '');
      const extra = forja ? ` · Ataque ${G.EQUIPS[r.id].atk}${G.EQUIPS[r.id].matk ? `, At. mágico ${G.EQUIPS[r.id].matk}` : ''} · ${G.nomesClasses(G.EQUIPS[r.id])}` : '';
      return `<div class="prod"><img src="${G.icone(r.id)}" alt=""><div><b>${G.nomeItem(r.id)}</b><small>${sub}${bloq ? '' : extra}</small></div>
        <div class="bts"><button class="mini" data-r="${i}" ${motivo ? 'disabled' : ''}>${forja ? 'Forjar' : 'Preparar'}</button></div></div>`;
    }).join('');
    if (forja && cena.nivelHab('maosFirmes')) html += '<div class="bts" style="margin-top:10px"><button class="mini" id="btRefinoProprio">Refinar suas peças aqui</button></div>';
    $('listaFab').innerHTML = html;
  }

  // ---------- bichinhos (v0.12) ----------
  const iconePet = (tipo) => G.icone(tipo);
  ui.abrirPet = function () { ui.abrir('janPet'); };
  function renderPet() {
    const p = cena.p, pet = p.pet;
    let html = '';
    if (pet) {
      const def = G.PETS[pet.tipo], n = G.nivelIntim(pet.intim), com = def.comida;
      const estado = pet.fome < 25 ? '<span class="ruim">Com fome!</span>' : pet.fome > 90 ? 'Cheio' : 'Satisfeito';
      html += `<div class="petTopo"><img src="${iconePet(pet.tipo)}" alt=""><div><h3>${esc(pet.nome)}</h3><small>${def.nome} · Intimidade: <b>${G.PET_INTIM[n][1]}</b></small>
        <small>Fome: ${estado}</small><div class="barraPet" aria-label="Fome"><i style="width:${Math.round(pet.fome)}%"></i></div>
        <small>Bônus: ${def.texto}${n === 4 ? ' <b>(em dobro!)</b>' : ''} · ${n >= 3 ? '<b>ativo</b>' : '<span class="ruim">só com Amigo ou Leal</span>'}</small></div></div>
        <p class="dicaRef" style="margin-top:8px">Comida: ${G.nomeItem(com)} (você tem ${p.inv[com] || 0}). Dê quando a barra estiver abaixo de 75%. Cheio demais, ele fica chateado. Com fome demais, ele foge!</p>
        <div class="bts" style="display:flex;gap:6px"><button class="mini" data-f="comer" ${p.inv[com] > 0 ? '' : 'disabled'}>Alimentar</button><button class="mini" data-f="guardar">Guardar no ovo</button></div>
        <div class="petNome"><input id="petNomeIn" maxlength="14" value="${esc(pet.nome)}" aria-label="Nome do bichinho"><button class="mini" data-f="nome">Mudar nome</button></div>`;
    } else html += '<p class="vazia">Nenhum bichinho solto agora. Fale com a Dona Florinda, na praça de Valdora, para fazer um item de domar.</p>';
    html += `<h4 class="secao">Ovos guardados (${p.ovos.length})</h4>`;
    html += p.ovos.length ? p.ovos.map((o, i) => `<div class="prod"><img src="${iconePet(o.tipo)}" alt=""><div><b>${esc(o.nome)}</b><small>${G.PETS[o.tipo].nome} · ${G.nomeIntim(o.intim)}</small></div>
      <div class="bts"><button class="mini" data-f="chocar" data-i="${i}">${pet ? 'Trocar' : 'Chocar'}</button></div></div>`).join('')
      : '<p class="vazia">Nenhum ovo. Dentro do ovo, o bichinho não sente fome.</p>';
    $('corpoPet').innerHTML = html;
  }

  // ---------- ajudante (v0.13) ----------
  ui.abrirAj = function () { ui.abrir('janAj'); };
  function renderAj() {
    const p = cena.p, a = p.aj;
    if (!a) { $('corpoAj').innerHTML = '<p class="vazia">Nenhum ajudante agora. Contrate um com o Capitão Duarte, perto do portão leste de Valdora.</p>'; return; }
    const d = G.AJUDANTES[a.tipo], max = d.hp(a.nivel), min = Math.floor(a.resta / 60), seg = Math.floor(a.resta % 60);
    $('corpoAj').innerHTML = `<div class="petTopo"><img src="${iconePet(d.sprite)}" alt=""><div><h3>${d.nome}</h3><small>${d.papel} · nível ${a.nivel}</small>
      <small>Vida: ${Math.max(0, Math.round(a.hp))} / ${max}</small><div class="barraPet"><i style="width:${Math.round(Math.max(0, a.hp) / max * 100)}%;background:#5ab0ff"></i></div>
      <small>Contrato: faltam <b>${min}:${String(seg).padStart(2, '0')}</b></small></div></div>
      <h4 class="secao">Habilidades (usa sozinho)</h4>${d.habs(a.nivel).map((t) => `<p class="dicaRef" style="margin:4px 0">${esc(t)}</p>`).join('')}
      <p class="dicaRef" style="margin-top:8px">Quando o contrato acabar, fale com o Capitão Duarte em Valdora para contratar de novo.</p>
      <div class="bts" style="display:flex;gap:6px"><button class="mini" data-f="dispensar">Dispensar</button></div>`;
  }

  // ---------- baú das Guardiãs (v0.11) ----------
  let abaBau = 'mochila';
  ui.abrirBau = function () { abaBau = 'mochila'; ui.abrir('janBau'); };
  function renderBau() {
    const p = cena.p, mochila = abaBau === 'mochila';
    $('abaBauMochila').setAttribute('aria-selected', mochila);
    $('abaBau').setAttribute('aria-selected', !mochila);
    $('bauInfo').innerHTML = `Espaços do baú: <b>${G.bauUsado(p)}</b> de ${G.BAU_LIMITE}`;
    const linha = (img, nome, sub, bts) => `<div class="prod"><img src="${img}" alt=""><div><b>${nome}</b><small>${sub}</small></div><div class="bts">${bts}</div></div>`;
    let html = '';
    if (mochila) {
      html += p.equips.filter((e) => !G.slotDe(p, e.uid)).map((e) => linha(G.icone(e.id), G.nomePeca(e), G.NOME_LUGAR[G.EQUIPS[e.id].tipo] || 'Equipamento',
        `<button class="mini" data-f="gp" data-u="${e.uid}">Guardar</button>`)).join('');
      html += Object.keys(p.inv).filter((id) => p.inv[id] > 0 && G.ITENS[id] && G.podeGuardar(id)).map((id) => linha(G.icone(id), `${G.ITENS[id].nome} ×${p.inv[id]}`, `No baú: ${p.bau.itens[id] || 0}`,
        `<button class="mini" data-f="gi" data-i="${id}" data-q="1">1</button><button class="mini" data-f="gi" data-i="${id}" data-q="todos">Todos</button>`)).join('');
      $('listaBau').innerHTML = html || '<p class="vazia">Nada para guardar. Peças vestidas e itens de missão não vão para o baú.</p>';
    } else {
      html += p.bau.equips.map((e) => linha(G.icone(e.id), G.nomePeca(e), G.NOME_LUGAR[G.EQUIPS[e.id].tipo] || 'Equipamento',
        `<button class="mini" data-f="tp" data-u="${e.uid}">Tirar</button>`)).join('');
      html += Object.keys(p.bau.itens).map((id) => linha(G.icone(id), `${G.ITENS[id].nome} ×${p.bau.itens[id]}`, `Na mochila: ${p.inv[id] || 0}`,
        `<button class="mini" data-f="ti" data-i="${id}" data-q="1">1</button><button class="mini" data-f="ti" data-i="${id}" data-q="todos">Todos</button>`)).join('');
      $('listaBau').innerHTML = html || '<p class="vazia">O baú está vazio.</p>';
    }
  }

  // ---------- diário de missões ----------
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function cartaoMissao(p, id, rastro) {
    const d = G.defMissao(p, id), pronta = G.missaoPronta(p, id), para = G.nomeNpc(p, d.para || d.de);
    const prog = G.progressoMissao(p, id);
    const bts = [];
    if (rastro !== id) bts.push(`<button class="mini" data-m="${id}" data-f="rastrear">Seguir no mapa</button>`);
    if (!d.historia) bts.push(`<button class="mini" data-m="${id}" data-f="abandonar">Abandonar</button>`);
    return `<div class="miss${pronta ? ' pronta' : ''}${d.historia ? ' historia' : ''}">
      ${d.historia ? `<span class="cap">${esc(d.cap)} · nível ${d.nivel}+</span>` : ''}
      <h3>${rastro === id ? '➤ ' : ''}${esc(d.nome)}</h3>
      <p>${esc(d.dica)}</p>
      ${prog ? `<p class="prog">${esc(prog)}</p>` : ''}
      <p>${d.de === 'mural' ? 'Do Mural de Valdora' : 'Dada por ' + esc(G.nomeNpc(p, d.de))} · Entregar para ${esc(para)}${G.textoPremio(d.premio) ? ' · Recompensa: ' + esc(G.textoPremio(d.premio)) : ''}</p>
      ${bts.length ? `<div class="bts">${bts.join('')}</div>` : ''}
    </div>`;
  }
  let abaDiario = 'missoes';
  function renderDiario() {
    const p = cena.p, mi = p.miss, rastro = G.Miss.rastreada(p);
    const marca = p.conq.novas > 0 || G.premiosProntos(p) ? ' •' : '';
    let html = `<div class="abas tres"><button data-aba="missoes" aria-selected="${abaDiario === 'missoes'}">Missões</button><button data-aba="livro" aria-selected="${abaDiario === 'livro'}">História</button><button data-aba="conq" aria-selected="${abaDiario === 'conq'}">Conquistas${marca}</button></div>`;
    if (abaDiario === 'conq') { p.conq.novas = 0; $('listaDiario').innerHTML = html + htmlConquistas(p); ui.atualizarBadgeDiario(); return; }
    if (abaDiario === 'livro') {
      const caps = G.CAPITULOS.filter((c) => mi.feitas[c.ultima]);
      html += caps.length ? caps.map((c) => `<div class="miss"><h3>${esc(c.nome)}</h3><p>${esc(c.resumo)}</p></div>`).join('')
        : '<p class="vazia">Os capítulos que você terminar aparecem aqui, para reler quando quiser.</p>';
      if (mi.feitas.h7_tita) html += '<p class="dicaRef" style="margin-top:10px"><b>A história continua numa próxima expansão do jogo.</b></p>';
      $('listaDiario').innerHTML = html;
      return;
    }
    html += '<h4 class="secao" style="margin-top:0">História</h4>';
    if (mi.historia && mi.ativas[mi.historia]) {
      html += cartaoMissao(p, mi.historia, rastro);
      if (p.nivel < G.MISSOES[mi.historia].nivel) html += `<p class="dicaRef">Nível recomendado: ${G.MISSOES[mi.historia].nivel}. Você pode tentar antes, mas vai ser difícil.</p>`;
    } else html += mi.feitas.h7_tita
      ? '<p class="vazia">Você terminou o Capítulo 7! O pedaço do Coração está vivo, e o Colecionador foi para além do Mar de Névoa. <b>A história continua numa próxima expansão do jogo.</b></p>'
      : '<p class="vazia">Você terminou tudo o que existe da história por enquanto.</p>';
    const outras = Object.keys(mi.ativas).filter((id) => id !== mi.historia && G.defMissao(p, id));
    html += `<h4 class="secao">Missões (${outras.length} de 5)</h4>`;
    html += outras.length ? outras.map((id) => cartaoMissao(p, id, rastro)).join('')
      : '<p class="vazia">Nenhuma missão agora. Procure moradores com <b>!</b> em cima da cabeça, ou o Mural de Valdora na praça.</p>';
    const feitas = Object.keys(mi.feitas).length;
    html += `<p class="dicaRef" style="margin-top:10px">Missões concluídas: ${feitas}. <b>!</b> = missão nova · <b>?</b> = pronta para entregar.</p>`;
    $('listaDiario').innerHTML = html;
  }

  // ---------- conquistas (v0.15) ----------
  function htmlConquistas(p) {
    const pts = G.pontosConq(p), feitas = Object.keys(p.conq.feitas).length, total = Object.keys(G.CONQUISTAS).length;
    let h = `<p class="conqResumo"><b>${pts}</b> de ${G.PONTOS_TOTAIS} pontos · ${feitas} de ${total} conquistas</p>`;
    // prêmios
    h += '<h4 class="secao">Prêmios por pontos</h4>';
    h += G.PREMIOS_CONQ.map((r) => {
      const ok = p.conq.premios[r.pts], pode = !ok && pts >= r.pts;
      return `<div class="premio${ok ? ' feito' : ''}"><b>${r.pts} pontos</b><span>${esc(G.textoPremioConq(r))}</span>${ok ? '<em>Recebido</em>' : `<button class="mini" data-pr="${r.pts}" ${pode ? '' : 'disabled'}>Receber</button>`}</div>`;
    }).join('');
    // títulos
    const meus = Object.keys(G.TITULOS).filter((t) => p.conq.feitas[G.TITULOS[t].conq]);
    h += '<h4 class="secao">Títulos</h4>';
    h += meus.length ? `<div class="titulos"><button class="mini${!p.titulo ? ' usando' : ''}" data-t="">Sem título</button>${meus.map((t) => `<button class="mini${p.titulo === t ? ' usando' : ''}" data-t="${esc(t)}">${esc(t)}<small>${esc(G.textoBonus(G.TITULOS[t].bonus))}</small></button>`).join('')}</div>`
      : '<p class="vazia">Algumas conquistas liberam títulos. Cada título dá um bônus pequeno enquanto você usa.</p>';
    // lista por grupo
    for (const g of G.GRUPOS_CONQ) {
      const ids = Object.keys(G.CONQUISTAS).filter((id) => G.CONQUISTAS[id].grupo === g);
      h += `<h4 class="secao">${g} (${ids.filter((id) => p.conq.feitas[id]).length}/${ids.length})</h4>`;
      h += ids.map((id) => {
        const d = G.CONQUISTAS[id], ok = !!p.conq.feitas[id];
        if (d.secreta && !ok) return `<div class="conq secreta"><span class="ico">?</span><div><b>???</b><small>Conquista secreta · ${d.pts} pontos</small></div></div>`;
        const [a, meta] = d.prog(p), pct = Math.min(100, Math.floor((Math.min(a, meta) / meta) * 100));
        const extra = d.titulo ? ` · Título: «${esc(d.titulo[0])}» (${esc(G.textoBonus(d.titulo[1]))})` : '';
        return `<div class="conq${ok ? ' feita' : ''}"><span class="ico">${ok ? '★' : ''}</span><div><b>${esc(d.nome)}</b><small>${esc(d.desc)} · ${d.pts} pontos${extra}</small>
          ${!ok && meta > 1 ? `<div class="cbar"><i style="width:${pct}%"></i><span>${Math.min(a, meta).toLocaleString('pt-BR')} de ${meta.toLocaleString('pt-BR')}</span></div>` : ''}</div></div>`;
      }).join('');
    }
    return h;
  }
  ui.atualizarBadgeDiario = function () {
    if (!cena || !cena.p.conq) return;
    const n = G.premiosProntos(cena.p);
    $('badgeDiario').hidden = !(n || cena.p.conq.novas > 0);
  };
  let filaAviso = [], avisoAtivo = false;
  ui.avisoConquista = function (nomes) {
    filaAviso.push(...nomes.map((n) => ['★ Conquista!', n]));
    if (!avisoAtivo) mostrarAviso();
  };
  ui.aviso = function (rotulo, nome) {
    filaAviso.push([rotulo, nome]);
    if (!avisoAtivo) mostrarAviso();
  };
  function mostrarAviso() {
    const item = filaAviso.shift();
    if (!item) { avisoAtivo = false; return; }
    avisoAtivo = true;
    const box = $('conqAviso');
    $('conqRotulo').textContent = item[0];
    $('conqNome').textContent = item[1];
    box.hidden = false; ui.layout(); box.classList.remove('sai'); void box.offsetWidth; box.classList.add('entra');
    somConquista();
    setTimeout(() => { box.classList.remove('entra'); box.classList.add('sai'); }, 2600);
    setTimeout(() => { box.hidden = true; ui.layout(); mostrarAviso(); }, 3100);
  }
  function somConquista() { G.som.tocar('conquista'); }

  // ---------- dia e noite, eventos (v0.16) ----------
  ui.fase = function (f) {
    const n = $('noite');
    n.hidden = !f || f === 'dia';
    n.className = f ? 'f-' + f : '';
    const d = G.agora(), hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    const fs = G.faseDia(d);
    $('relogio').textContent = `${G.FASES[fs].icone} ${hh}:${mm}`;
    $('relogio').className = fs === 'noite' ? 'noite' : '';
    $('relogio').title = G.FASES[fs].nome;
  };
  ui.atualizarEvento = function () {
    const e = G.evento, box = $('eventoBox');
    if (!e || !cena) { box.hidden = true; return; }
    const d = G.EVENTOS[e.tipo], resta = Math.max(0, Math.ceil((e.fim - Date.now()) / 1000));
    const tempo = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
    let onde = e.mapa ? (e.mapa === cena.m.id ? 'Aqui!' : G.MAPAS[e.mapa].nome) : 'Em toda Elúria';
    if (e.tipo === 'invasao') onde += ` · ${e.conta}/${e.meta}`;
    box.hidden = false;
    $('evNome').textContent = d.nome;
    $('evInfo').textContent = `${onde} · ${tempo}`;
  };

  // Rastreador debaixo do mini-mapa
  ui.atualizarRastro = function () {
    if (!cena || !cena.p.miss) return;
    const p = cena.p, id = G.Miss.rastreada(p), box = $('rastro');
    if (!id) { box.hidden = true; return; }
    const d = G.defMissao(p, id), pronta = G.missaoPronta(p, id);
    box.hidden = false;
    box.classList.toggle('pronta', pronta);
    $('rCap').textContent = d.historia ? d.cap.split(':')[0] : 'Missão';
    $('rNome').textContent = d.nome;
    $('rProg').textContent = pronta ? G.textoVolta(p, d).replace('Pronta! ', '') : (G.progressoMissao(p, id) || d.dica);
  };

  // A Pedra Encantada só aparece para escolher quando o herói tem alguma
  function usaEncantada() { return refinoEnc && (cena.p.inv.pedraEncantada || 0) > 0; }
  // No refino garantido (100%) a Encantada não faz falta: usa a Pedra de Refino comum, se tiver
  function encNaPeca(e) { return usaEncantada() && (G.chanceRefino(e.ref) < 100 || !(cena.p.inv.pedraRefino > 0)); }
  function renderRefino() {
    const p = cena.p, nEnc = p.inv.pedraEncantada || 0, enc = usaEncantada();
    $('refPedras').textContent = p.inv.pedraRefino || 0;
    $('refEnc').textContent = nEnc;
    $('refEncW').hidden = $('refPedra').hidden = !nEnc;
    document.querySelectorAll('#refPedra button').forEach((b) => b.setAttribute('aria-selected', (b.dataset.pedra === 'encantada') === enc ? 'true' : 'false'));
    $('refDica').innerHTML = enc ? 'Com a <b>Pedra Encantada</b>, se o refino falhar a peça <b>não quebra</b>: só gasta a pedra e as moedas. Nos refinos garantidos (100%), o jogo usa a Pedra de Refino comum, se você tiver.'
      : 'Até o +4 é garantido. Do +5 em diante, se falhar, a peça <b>quebra</b> e some, com as cartas. Acessórios não se refinam.';
    $('refOuro').textContent = p.dinheiro;
    const pecas = p.equips.filter((e) => G.EQUIPS[e.id].tipo !== 'acessorio');
    $('listaRefino').innerHTML = pecas.length ? pecas.map((e) => {
      const vestido = G.slotDe(p, e.uid), max = e.ref >= G.REFINO_MAX;
      const ch = G.chanceRefino(e.ref), custo = G.custoRefino(e.ref);
      const comEnc = encNaPeca(e);
      const pode = !max && (comEnc ? nEnc > 0 : p.inv.pedraRefino > 0) && p.dinheiro >= custo;
      const conf = confirmar === 'r:' + e.uid;
      const risco = ch < 100 && !max && !comEnc;
      const sub = max ? 'Refino máximo.' : `Para +${e.ref + 1}: ${ch}% de chance${ch < 100 ? (comEnc ? ' (não quebra)' : ' (pode quebrar)') : ''} · 1 ${comEnc ? 'Pedra Encantada' : 'pedra'} + ${custo} moedas`;
      return `<div class="prod"><img src="${G.icone(e.id)}" alt=""><div><b>${G.nomePeca(e)}${vestido ? ' · vestido' : ''}</b><small${risco ? ' class="ruim"' : ''}>${sub}</small></div>
        <div class="bts"><button class="mini${conf ? ' perigo' : ''}" data-u="${e.uid}" ${pode ? '' : 'disabled'}>${conf ? 'Confirmar' : 'Refinar'}</button></div></div>`;
    }).join('') + (confirmar ? '<p class="dicaRef ruim">Toque em Confirmar para arriscar. Se falhar, a peça quebra.</p>' : '')
      : '<p class="vazia">Você não tem equipamentos para refinar.</p>';
  }

  function renderEquip() {
    const p = cena.p;
    const linha = (e, rotulo) => {
      const d = e && G.EQUIPS[e.id];
      const extra = e ? [resumoEquip(d), e.cartas.length ? e.cartas.map((c) => G.ITENS[c].nome).join(', ') : ''].filter(Boolean).join(' · ') : '';
      return `<div class="peca${e && selPeca === e.uid ? ' sel' : ''}" ${e ? `data-u="${e.uid}"` : ''} role="button" tabindex="0">
        ${e ? `<img src="${G.icone(e.id)}" alt="">` : '<span></span>'}
        <div>${rotulo ? `<span class="slotN">${rotulo}</span>` : ''}<b class="${e ? '' : 'vaz'}">${e ? G.nomePeca(e) : '—'}</b>${extra ? `<small>${extra}</small>` : ''}</div><span></span></div>`;
    };
    const btChapeu = G.equipado(p, 'cabeca') ? `<button class="mini" id="btSemChapeu" aria-pressed="${!!p.semChapeu}">${p.semChapeu ? 'Mostrar chapéu' : 'Esconder chapéu'}</button>` : '';
    let html = `<p class="secao">Vestido${btChapeu}</p>` + G.SLOTS.map((s) => linha(G.equipado(p, s.id), s.nome)).join('');
    const soltas = p.equips.filter((e) => !G.slotDe(p, e.uid));
    html += '<p class="secao">Na mochila</p>' + (soltas.length ? soltas.map((e) => linha(e)).join('') : '<p class="vazia">Nenhum equipamento guardado.</p>');
    $('listaEquip').innerHTML = html;
    const e = selPeca && G.peca(p, selPeca);
    if (!e) { selPeca = null; $('detEquip').textContent = 'Toque numa peça para ver os detalhes, vestir, tirar ou encaixar cartas.'; return; }
    const d = G.EQUIPS[e.id], vestido = G.slotDe(p, e.uid), motivo = G.podeEquipar(p, e);
    const linhas = [`<b>${G.nomePeca(e)}</b> (${G.NOME_LUGAR[d.tipo]}${d.duasMaos ? ', duas mãos' : ''})`];
    if (resumoEquip(d)) linhas.push(resumoEquip(d));
    if (e.ref) linhas.push(d.tipo === 'arma' ? `Refino: +${e.ref * G.refinoAtk(d)} de ataque` : `Refino: +${e.ref} de defesa`);
    linhas.push(`Classes: ${G.nomesClasses(d)}.`);
    if (d.enc) linhas.push(`Cartas: ${e.cartas.length ? e.cartas.map((c) => `${G.ITENS[c].nome} (${G.textoBonus(G.ITENS[c].bonus)})`).join(', ') : 'nenhuma'} · encaixes livres: ${G.encPeca(e) - e.cartas.length}`);
    if (motivo && !vestido) linhas.push(`<span class="ruim">${motivo}</span>`);
    let bts = vestido ? '<button class="mini" data-acao="tirar">Tirar</button>' : `<button class="mini" data-acao="equipar" ${motivo ? 'disabled' : ''}>Vestir</button>`;
    if (e.cartas.length < G.encPeca(e)) {
      const cartas = Object.keys(p.inv).filter((k) => p.inv[k] > 0 && G.ITENS[k] && G.ITENS[k].carta && G.ITENS[k].encaixe === d.tipo);
      bts += cartas.map((k) => `<button class="mini${confirmar === 'c:' + k ? ' perigo' : ''}" data-acao="carta" data-c="${k}">${confirmar === 'c:' + k ? 'Confirmar (não sai mais)' : 'Encaixar ' + G.ITENS[k].nome}</button>`).join('');
    }
    $('detEquip').innerHTML = linhas.join('<br>') + `<div class="bts">${bts}</div>`;
  }

  function renderBag() {
    const p = cena.p;
    $('bagOuro').textContent = p.dinheiro;
    $('abaItens').setAttribute('aria-selected', abaBag === 'itens');
    $('abaEquip').setAttribute('aria-selected', abaBag === 'equip');
    $('painelItens').hidden = abaBag !== 'itens';
    $('painelEquip').hidden = abaBag !== 'equip';
    if (abaBag === 'equip') { renderEquip(); return; }
    const ids = Object.keys(G.ITENS).filter((id) => p.inv[id] > 0 && !G.ITENS[id].missao);
    $('listaBag').innerHTML = ids.length
      ? ids.map((id) => `<button class="item" data-i="${id}" aria-label="${G.ITENS[id].nome}">
          <img src="${G.icone(id)}" alt=""><span>${G.ITENS[id].nome}</span><b>${p.inv[id]}</b></button>`).join('')
      : '<p class="vazia">Sua mochila está vazia. Derrote monstros para encontrar itens.</p>';
  }

  // ---------- v0.19.2: janela de Opções ----------
  function mostrarOpcoes() {
    const o = G.opcoes, v = Math.round((+o.volume || 0) * 100);
    $('opcVol').value = v;
    $('opcVolN').textContent = o.mudo ? 'mudo' : v + '%';
    // v0.21.1: volumes dos efeitos e da música (por cima do volume geral)
    for (const [id, k] of [['opcEfe', 'efeitos'], ['opcMus', 'musica']]) {
      const n = Math.round((+o[k] || 0) * 100);
      $(id).value = n; $(id + 'N').textContent = n + '%';
    }
    $('opcMudo').setAttribute('aria-pressed', o.mudo ? 'true' : 'false');
    $('opcMudo').textContent = o.mudo ? '🔇' : '🔊';
    $('opcMudo').setAttribute('aria-label', o.mudo ? 'Ligar o som' : 'Tirar o som');
    document.querySelectorAll('#opcLetra button').forEach((b) => b.setAttribute('aria-selected', b.dataset.l === o.letra ? 'true' : 'false'));
    $('opcVersao').textContent = 'Reinos de Elúria · versão ' + G.VERSAO;
  }
  function ligarOpcoes() {
    $('btnOpc').onclick = () => ui.alternar('janOpcoes');
    $('opcVol').oninput = () => {
      G.opcoes.volume = $('opcVol').value / 100;
      if (G.opcoes.volume > 0) G.opcoes.mudo = false;
      G.salvarOpcoes(); G.som.aplicarVolumes(); mostrarOpcoes();
    };
    $('opcVol').onchange = () => G.som.tocar('item'); // amostra do volume escolhido
    $('opcMudo').onclick = () => { G.opcoes.mudo = !G.opcoes.mudo; G.salvarOpcoes(); G.som.aplicarVolumes(); mostrarOpcoes(); };
    for (const [id, k] of [['opcEfe', 'efeitos'], ['opcMus', 'musica']]) {
      $(id).oninput = () => { G.opcoes[k] = $(id).value / 100; G.salvarOpcoes(); G.som.aplicarVolumes(); mostrarOpcoes(); };
    }
    $('opcEfe').onchange = () => G.som.tocar('item');
    $('opcLetra').onclick = (ev) => {
      const b = ev.target.closest('button[data-l]');
      if (!b) return;
      G.opcoes.letra = b.dataset.l; G.salvarOpcoes(); G.aplicarLetra(); mostrarOpcoes();
      setTimeout(() => { ajustarNome(); ui.layout(); }, 0);
    };
    $('opcExp').onclick = () => ui.exportarSave();
    $('opcSair').onclick = () => { if (cena) cena.salvar(); location.reload(); }; // v0.22.1
    $('opcImp').onclick = () => { $('opcArq').value = ''; $('opcArq').click(); };
    $('opcArq').onchange = () => {
      const arq = $('opcArq').files && $('opcArq').files[0];
      if (!arq) return;
      const leitor = new FileReader();
      leitor.onload = () => ui.importarTexto(String(leitor.result || ''));
      leitor.onerror = () => ui.importarTexto('');
      leitor.readAsText(arq);
    };
  }
  ui.exportarSave = function () {
    if (!cena) return;
    cena.salvar();
    const texto = JSON.stringify(cena.p);
    const nome = G.nomeArquivoSave(cena.p);
    try {
      const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = nome; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      ui.log(`Personagem salvo no arquivo ${nome}.`, 'info');
    } catch (e) {
      ui.fechar('janOpcoes');
      ui.dialogo('Opções', 'Não foi possível criar o arquivo neste aparelho.', [{ texto: 'Ok' }]);
    }
  };
  ui.importarTexto = function (texto) {
    const s = G.lerArquivoSave(texto);
    ui.fechar('janOpcoes');
    if (naTela()) { importarNaTela(s); return; } // v0.22.1: na tela inicial, o arquivo vai para um espaço vazio
    if (!s) {
      ui.dialogo('Opções', 'Esse arquivo não é um personagem de Reinos de Elúria. Nada foi mudado.', [{ texto: 'Ok' }]);
      return;
    }
    const classe = G.CLASSES[s.classe] ? G.nomeClasse(s) : '';
    const atual = cena ? `${cena.p.nome}, nível ${cena.p.nivel}` : 'o atual';
    ui.dialogo('Abrir arquivo',
      `Substituir o personagem atual (${atual}) por ${s.nome}, nível ${s.nivel}${classe ? ' · ' + classe : ''}? O personagem atual some deste aparelho.`,
      [{ texto: 'Substituir', acao: () => {
        if (G.importarSave(s)) location.reload();
        else ui.dialogo('Opções', 'Não foi possível guardar o personagem neste aparelho.', [{ texto: 'Ok' }]);
      } }, { texto: 'Cancelar' }]);
  };

  function importarNaTela(s) {
    if (!s) { avisoIni('Esse arquivo não é um personagem de Reinos de Elúria. Nada foi mudado.'); return; }
    let n = 0;
    for (let i = 1; i <= G.ESPACOS && !n; i++) if (!G.espacoTemSave(i)) n = i;
    if (!n) { avisoIni('Os 3 espaços estão ocupados. Apague um personagem em "Personagens" para abrir este arquivo.'); return; }
    const classe = G.CLASSES[s.classe] ? ' · ' + G.nomeClasse(s) : '';
    confirmarIni(`Guardar ${s.nome}, nível ${s.nivel}${classe}, no espaço ${n}?`, 'Guardar', false, () => {
      if (G.importarSave(s, n)) location.reload();
      else avisoIni('Não foi possível guardar o personagem neste aparelho.');
    }, () => (algumSave() ? mostrarMenu() : abrirNovo(G.espacoLivre() || 1, false)));
  }

  ui.alternar = function (id) { if (aberta(id)) ui.fechar(id); else ui.abrir(id); };
  ui.abrir = function (id) {
    // no celular só cabe uma janela por vez
    if (window.innerWidth < 900) JANELAS.forEach((j) => { if (j !== id) $(j).hidden = true; });
    if ($(id).hidden) G.som.tocar('abrir');
    $(id).hidden = false;
    setTimeout(() => ui.layout(), 0);
    if (id === 'janOpcoes') mostrarOpcoes();
    if (id === 'janBag') { selBag = null; $('bagBarra').hidden = true; $('descBag').textContent = 'Toque num item para ver o que ele faz.'; }
    ui.atualizar();
  };
  ui.fechar = function (id) {
    if (!$(id).hidden) G.som.tocar('fechar');
    $(id).hidden = true;
  };

  ui.log = function (texto, tipo) {
    if (tipo === 'perigo' && !G.som.contouAgora()) G.som.tocar('erro'); // v0.21.1 (v0.21.3: não toca por cima de uma falha de refino ou forja)
    const el = document.createElement('div');
    el.className = tipo || 'info';
    el.textContent = texto;
    const log = $('log');
    log.appendChild(el);
    while (log.children.length > 3) log.firstChild.remove();
    setTimeout(() => el.classList.add('some'), 5000);
    setTimeout(() => el.remove(), 5700);
  };

  ui.alvo = function (m) {
    const box = $('alvo');
    if (!m || !m.vivo) { box.hidden = true; return; }
    box.hidden = false;
    $('aNome').textContent = m.d.nome;
    $('aNv').textContent = (m.d.chefe ? 'Chefe · ' : '') + 'Nv. ' + m.d.nivel;
    $('aHp').style.width = pct(m.hp, m.d.hp);
    const av = cena && cena.nivelHab('avaliar') > 0;
    $('aInfo').hidden = !av;
    if (av) $('aInfo').textContent = `HP ${Math.max(0, m.hp)}/${m.d.hp}` + (m.d.drops.length ? ' · ' + m.d.drops.filter(([i]) => !(G.ITENS[i] && G.ITENS[i].carta)).map(([i]) => G.nomeItem(i)).join(', ') : '');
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
    if ($('dialogo').hidden) G.som.tocar('fala');
    $('dialogo').hidden = false; ui.layout();
  };
  ui.fecharDialogo = function () { $('dialogo').hidden = true; ui.layout(); };

  // ---------- mini-jogo de música (teste do Bardo) ----------
  // O mestre toca uma sequência de notas; o jogador repete. Cada rodada tem uma nota a mais.
  const NOTAS = [['Dó', '#e0603a', 262], ['Ré', '#e0b03a', 294], ['Mi', '#3aa0d0', 330], ['Sol', '#60b080', 392]];
  function tocarNota(i) {
    const b = document.querySelector(`#notas button[data-n="${i}"]`);
    if (b) { b.classList.add('acesa'); setTimeout(() => b.classList.remove('acesa'), 320); }
    G.som.nota(NOTAS[i][2]); // v0.21.1: harpa (js/som.js)
  }
  // Melodia curta da festa (fim da história)
  ui.melodia = function () { G.som.melodia([262, 330, 392, 523, 392, 523, 659, 784]); };
  ui.abrirMusica = function (rodadas, fim) {
    const box = $('janMusica'), st = $('musStatus');
    $('notas').innerHTML = NOTAS.map(([n, cor], i) => `<button data-n="${i}" style="--cor:${cor}" disabled>${n}</button>`).join('');
    box.hidden = false;
    const seq = [];
    let rodada = 0, pos = 0, ouvindo = false;
    const botoes = () => document.querySelectorAll('#notas button');
    const acabar = (ok) => { box.hidden = true; fim(ok); };
    function proxima() {
      rodada++;
      if (rodada > rodadas) { st.textContent = 'Perfeito!'; setTimeout(() => acabar(true), 700); return; }
      while (seq.length < rodada + 2) seq.push(Math.floor(Math.random() * NOTAS.length));
      pos = 0; ouvindo = false;
      botoes().forEach((b) => { b.disabled = true; });
      st.textContent = `Rodada ${rodada} de ${rodadas}: escute...`;
      seq.forEach((n, k) => setTimeout(() => tocarNota(n), 700 + k * 560));
      setTimeout(() => {
        ouvindo = true;
        botoes().forEach((b) => { b.disabled = false; });
        st.textContent = `Rodada ${rodada} de ${rodadas}: sua vez! (${seq.length} notas)`;
      }, 700 + seq.length * 560);
    }
    $('notas').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || !ouvindo) return;
      const n = Number(b.dataset.n);
      tocarNota(n);
      if (n !== seq[pos]) { ouvindo = false; st.textContent = 'Nota errada!'; setTimeout(() => acabar(false), 800); return; }
      pos++;
      if (pos >= seq.length) { ouvindo = false; st.textContent = 'Isso!'; setTimeout(proxima, 700); }
    };
    $('musSair').onclick = () => acabar(false);
    ui.fecharDialogo();
    proxima();
  };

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
    for (const mo of cn.monstros) if (mo.d.chefe && mo.vivo) marcar(c, mo.gx, mo.gy, '#e040ff', grande ? 3 : 2);
    for (const [x, y] of G.Eventos.marcas(cn)) { marcar(c, x, y, '#1a1a1a', grande ? 5 : 3); marcar(c, x, y, '#ffd23f', grande ? 4 : 2); }
    const dst = cn.p.miss && G.Miss.destino(cn);
    if (dst) { marcar(c, dst[0], dst[1], '#1a1a1a', grande ? 5 : 3); marcar(c, dst[0], dst[1], '#3ae0ff', grande ? 4 : 2); }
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
