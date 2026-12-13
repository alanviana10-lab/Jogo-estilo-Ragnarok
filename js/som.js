// Som do jogo, todo gerado por código (Web Audio), sem arquivos (v0.21.1).
// Estilo "fantasia suave": harpa, sinos, flauta e um toque de madeira, com um pouco de eco.
//
// Caminho do som: cada som -> efeitos (G.opcoes.efeitos) ─┐
//                                   └-> eco ──────────────┤-> geral (G.volume()) -> limitador -> alto-falante
//                 música (G.opcoes.musica, a partir da v0.21.4) ┘
// No celular o navegador só deixa tocar depois de um toque na tela: o som liga no primeiro toque.
// Quando o jogo fica escondido (outra aba, tela apagada), o som para e não gasta bateria.
(function () {
  'use strict';
  const G = window.G;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, geral = null, efeitos = null, musica = null, eco = null, ruido = null, liberado = false;
  let vozes = 0, ultimo = 0; // vozes tocando agora; quando o último som começou
  const ultimoDe = {}; // quando cada som tocou pela última vez
  const MAX_VOZES = 16;

  const faixa = (v, pad) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : pad; };
  if (G.opcoes.efeitos === undefined) G.opcoes.efeitos = 0.8;
  if (G.opcoes.musica === undefined) G.opcoes.musica = 0.5;

  // Eco curto e macio: ruído que some aos poucos, nos dois lados
  function respostaEco() {
    const dur = 1.6, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < 220 ? i / 220 : 1);
    }
    return b;
  }

  function criar() {
    if (ctx || !Ctx) return !!ctx;
    try {
      ctx = new Ctx();
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.2;
      lim.connect(ctx.destination);
      geral = ctx.createGain(); geral.connect(lim);
      efeitos = ctx.createGain(); efeitos.connect(geral);
      musica = ctx.createGain(); musica.connect(geral);
      const conv = ctx.createConvolver(); conv.buffer = respostaEco();
      eco = ctx.createGain(); eco.gain.value = 0.22; eco.connect(conv); conv.connect(geral);
      const n = ctx.sampleRate; ruido = ctx.createBuffer(1, n, n);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      aplicarVolumes();
    } catch (e) { ctx = null; }
    return !!ctx;
  }

  function aplicarVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    geral.gain.setTargetAtTime(G.volume(), t, 0.02);
    efeitos.gain.setTargetAtTime(faixa(G.opcoes.efeitos, 0.8), t, 0.02);
    musica.gain.setTargetAtTime(faixa(G.opcoes.musica, 0.5), t, 0.02);
    eco.gain.setTargetAtTime(0.22 * faixa(G.opcoes.efeitos, 0.8), t, 0.02);
  }

  // Primeiro toque: cria o som e destrava (o iPhone também pede um som mudo dentro do toque)
  function destravar() {
    if (!criar()) return;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    if (!liberado) {
      liberado = true;
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* sem som */ }
    }
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) window.addEventListener(ev, destravar, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (liberado) ctx.resume().catch(() => {});
  });

  // ---------- instrumentos ----------
  // Todos recebem o tempo de início (t), a frequência (f) e o volume (v). "seco" tira o eco.
  function voz(fim, seco) {
    vozes++;
    const saidaVoz = ctx.createGain();
    saidaVoz.gain.value = 2; // os volumes de cada som foram acertados com este ganho
    saidaVoz.connect(efeitos);
    if (!seco) saidaVoz.connect(eco);
    setTimeout(() => { vozes--; try { saidaVoz.disconnect(); } catch (e) { /* já foi */ } }, (fim - ctx.currentTime) * 1000 + 120);
    return saidaVoz;
  }
  function env(g, t, v, ataque, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(tipo, f, t, fim, destino, g0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    g.gain.value = g0 === undefined ? 1 : g0;
    o.connect(g).connect(destino); o.start(t); o.stop(fim + 0.02);
    return o;
  }

  // Harpa: corda dedilhada, o brilho some rápido e o som vai ficando mais escuro
  function harpa(t, f, v, dur = 1.1, seco = false) {
    const fim = t + dur, sv = voz(fim, seco), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.Q.value = 0.7;
    fl.frequency.setValueAtTime(Math.min(9000, f * 7), t);
    fl.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + dur * 0.7);
    env(g, t, v, 0.004, dur);
    g.connect(fl).connect(sv);
    osc('triangle', f, t, fim, g, 0.8);
    osc('sine', f * 2, t, fim, g, 0.25);
    osc('sine', f * 3.01, t, Math.min(fim, t + 0.25), g, 0.08);
  }

  // Sino (celesta): parciais que não são múltiplos exatos dão o brilho de metal
  function sino(t, f, v, dur = 1.5, seco = false) {
    const fim = t + dur, sv = voz(fim, seco);
    [[1, 1, dur], [2.76, 0.32, dur * 0.45], [5.4, 0.12, dur * 0.22], [0.5, 0.18, dur * 0.8]].forEach(([m, a, d]) => {
      const g = ctx.createGain(); env(g, t, v * a, 0.003, d); g.connect(sv);
      osc('sine', f * m, t, t + d, g);
    });
  }

  // Flauta: entrada macia, sopro no começo e um vibrato leve
  function flauta(t, f, v, dur = 0.5, seco = false) {
    const fim = t + dur + 0.2, sv = voz(fim, seco), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.05);
    g.gain.setValueAtTime(v, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, fim);
    g.connect(sv);
    const o = osc('sine', f, t, fim, g, 0.9);
    osc('triangle', f, t, fim, g, 0.12);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.25, dur));
    lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(fim + 0.02);
    sopro(t, f * 2, v * 0.25, 0.09, sv);
  }

  // Ruído filtrado curto (sopro, brilho de moedas, raspão de metal)
  function sopro(t, f, v, dur, destino, tipo = 'bandpass', q = 1.2) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q;
    env(g, t, v, 0.003, dur);
    s.connect(fl).connect(g).connect(destino || voz(t + dur, true));
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // Madeira: um "toc" curto e baixinho (botões)
  function madeira(t, f, v) {
    const fim = t + 0.08, sv = voz(fim, true), g = ctx.createGain();
    env(g, t, v, 0.002, 0.07); g.connect(sv);
    const o = osc('sine', f, t, fim, g);
    o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.05);
    sopro(t, f * 3, v * 0.35, 0.025, sv, 'bandpass', 2);
  }

  // ---------- notas ----------
  const NOTA = {};
  ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach((n, i) => {
    for (let oit = 2; oit <= 7; oit++) NOTA[n + oit] = 440 * Math.pow(2, (i - 9) / 12 + (oit - 4));
  });
  const N = (nome) => NOTA[nome];

  // ---------- sons do jogo ----------
  // espera: o menor intervalo entre duas vezes do mesmo som (ms)
  const SONS = {
    clique: { espera: 40, f: (t) => madeira(t, 1250 + Math.random() * 120, 0.09) },
    abrir: { espera: 120, f: (t) => { harpa(t, N('E5'), 0.07, 0.6); harpa(t + 0.05, N('A5'), 0.06, 0.7); } },
    fechar: { espera: 120, f: (t) => { harpa(t, N('A5'), 0.05, 0.5); harpa(t + 0.05, N('E5'), 0.045, 0.5); } },
    fala: { espera: 250, f: (t) => { harpa(t, N('D5'), 0.06, 0.7); harpa(t + 0.07, N('F#5'), 0.05, 0.7); } },
    item: { espera: 70, f: (t) => { harpa(t, N('G5'), 0.09, 0.6); harpa(t + 0.06, N('D6'), 0.08, 0.8); } },
    moedas: { espera: 90, f: (t) => {
      sino(t, N('E6'), 0.055, 0.5); sino(t + 0.055, N('B6'), 0.05, 0.6); sino(t + 0.11, N('E7'), 0.03, 0.5);
      sopro(t, 7000, 0.035, 0.18, null, 'highpass', 0.7);
    } },
    equipar: { espera: 100, f: (t) => {
      sopro(t, 3800, 0.06, 0.16, null, 'bandpass', 3);
      sino(t + 0.01, N('C6'), 0.06, 0.6); harpa(t, N('G4'), 0.08, 0.7);
    } },
    tirar: { espera: 100, f: (t) => { sopro(t, 2600, 0.04, 0.12, null, 'bandpass', 3); harpa(t, N('D5'), 0.06, 0.5); harpa(t + 0.06, N('G4'), 0.06, 0.6); } },
    erro: { espera: 700, f: (t) => { harpa(t, N('E4'), 0.1, 0.45, true); harpa(t + 0.11, N('C4'), 0.1, 0.6, true); } },
    brilho: { espera: 200, f: (t) => { [N('G5'), N('C6'), N('E6')].forEach((f, i) => sino(t + i * 0.06, f, 0.05, 1)); } },
    nivel: { espera: 400, f: (t) => {
      [N('C5'), N('E5'), N('G5'), N('C6'), N('E6')].forEach((f, i) => harpa(t + i * 0.075, f, 0.075, 1.2));
      [N('C6'), N('E6'), N('G6')].forEach((f) => sino(t + 0.4, f, 0.04, 1.8));
    } },
    missao: { espera: 400, f: (t) => {
      [[N('G5'), 0, 0.12], [N('A5'), 0.13, 0.12], [N('B5'), 0.26, 0.12], [N('D6'), 0.39, 0.42]].forEach(([f, d, du]) => flauta(t + d, f, 0.07, du));
      harpa(t + 0.39, N('G4'), 0.08, 1.4); harpa(t + 0.39, N('D5'), 0.06, 1.4);
      sino(t + 0.42, N('G6'), 0.035, 1.6);
    } },
    conquista: { espera: 400, f: (t) => {
      [N('E6'), N('G6'), N('C7')].forEach((f, i) => sino(t + i * 0.11, f, 0.06, 1.4));
      harpa(t, N('C5'), 0.07, 1.2); harpa(t + 0.22, N('G5'), 0.06, 1.2);
    } },
  };

  G.som = {
    // Toca um som pelo nome. Devolve true se tocou.
    tocar(nome) {
      const s = SONS[nome];
      if (!s || !criar() || !liberado || ctx.state !== 'running' || G.volume() <= 0 || faixa(G.opcoes.efeitos, 0.8) <= 0) return false;
      const agora = performance.now();
      if ((ultimoDe[nome] !== undefined && agora - ultimoDe[nome] < s.espera) || vozes >= MAX_VOZES) return false;
      ultimoDe[nome] = agora;
      if (nome !== 'clique') ultimo = agora;
      try { s.f(ctx.currentTime + 0.01); } catch (e) { return false; }
      return true;
    },
    // Nota de harpa (frequência em Hz): o mini-jogo do Bardo usa
    nota(f, v = 0.2) {
      if (!criar() || !liberado || ctx.state !== 'running') return;
      try { harpa(ctx.currentTime + 0.01, f, v, 0.9); sino(ctx.currentTime + 0.01, f * 2, v * 0.12, 0.5, true); } catch (e) { /* sem som */ }
    },
    // Melodia de harpa e sinos: lista de frequências, uma a cada "passo" segundos
    melodia(fs, passo = 0.18) {
      if (!criar() || !liberado || ctx.state !== 'running') return;
      const t0 = ctx.currentTime + 0.02;
      fs.forEach((f, i) => { harpa(t0 + i * passo, f, 0.11, 1.1); if (i === fs.length - 1) sino(t0 + i * passo, f * 2, 0.05, 1.8); });
    },
    // Chame depois de mudar G.opcoes (volume, mudo, efeitos, música)
    aplicarVolumes,
    // Se faz pouco tempo que outro som tocou (o clique dos botões não toca por cima)
    tocouAgora: (ms = 60) => performance.now() - ultimo < ms,
    nomes: () => Object.keys(SONS),
    estado: () => (ctx ? ctx.state : 'sem som'),
  };

  // Clique baixinho em qualquer botão da interface (se o botão já fez outro som, o clique fica quieto)
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('button, .opcao, [role="tab"]');
    if (!b || b.disabled) return;
    setTimeout(() => { if (!G.som.tocouAgora()) G.som.tocar('clique'); }, 0);
  });
})();
