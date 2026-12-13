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

  // ---------- v0.21.2: peças da luta ----------
  // Vento: ruído com o filtro indo de f0 a f1 (golpes, esquiva, chama)
  function vento(t, f0, f1, v, dur, q = 1.4, seco = true) {
    const sv = voz(t + dur, seco), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; fl.type = 'bandpass'; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(sv); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  // Baque: seno que despenca (pancada, passo pesado, terremoto)
  function baque(t, f0, f1, v, dur, seco = true) {
    const sv = voz(t + dur, seco), g = ctx.createGain();
    env(g, t, v, 0.003, dur); g.connect(sv);
    const o = osc('sine', f0, t, t + dur, g);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  }
  // Silvo: tom que desliza (raio, assobio)
  function silvo(t, f0, f1, v, dur, tipo = 'triangle', seco = true) {
    const sv = voz(t + dur, seco), g = ctx.createGain();
    env(g, t, v, 0.004, dur); g.connect(sv);
    const o = osc(tipo, f0, t, t + dur, g);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  }
  // Escuro: dois tons graves quase iguais que "batem" (sombra)
  function escuro(t, f, v, dur) {
    const sv = voz(t + dur, false), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(sv);
    osc('sine', f, t, t + dur, g); osc('sine', f * 1.06, t, t + dur, g, 0.8); osc('triangle', f * 2.01, t, t + dur, g, 0.15);
  }
  const acerto = (t, v) => { baque(t, 190, 70, v, 0.1); sopro(t, 1300, v * 0.55, 0.05, null, 'lowpass', 0.7); };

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
    // ----- v0.21.2: luta -----
    golpeCorte: { espera: 90, f: (t) => { vento(t, 900, 3200, 0.28, 0.13); sino(t + 0.06, 2300, 0.02, 0.22, true); } },
    golpeLeve: { espera: 70, f: (t) => vento(t, 1600, 4200, 0.22, 0.08) },
    golpePesado: { espera: 110, f: (t) => { vento(t, 380, 1300, 0.3, 0.19, 1.1); baque(t + 0.1, 140, 70, 0.06, 0.08); } },
    golpeMagico: { espera: 90, f: (t) => { vento(t, 600, 1600, 0.2, 0.12); sino(t + 0.05, N('G6'), 0.03, 0.4); } },
    soco: { espera: 70, f: (t) => { vento(t, 500, 1500, 0.22, 0.07); baque(t + 0.05, 180, 90, 0.08, 0.06); } },
    arco: { espera: 90, f: (t) => {
      harpa(t, N('A2'), 0.16, 0.22, true); sopro(t, 3200, 0.05, 0.02, null, 'bandpass', 2);
      vento(t + 0.03, 2400, 1100, 0.05, 0.16, 2);
    } },
    acerto: { espera: 60, f: (t) => acerto(t, 0.16) },
    critico: { espera: 80, f: (t) => {
      acerto(t, 0.24); sopro(t, 5000, 0.07, 0.08, null, 'highpass', 0.7);
      sino(t + 0.02, N('E6'), 0.05, 0.6); sino(t + 0.06, N('B6'), 0.04, 0.7);
    } },
    errou: { espera: 100, f: (t) => vento(t, 1300, 650, 0.16, 0.15, 2.4) },
    dor: { espera: 150, f: (t) => { baque(t, 150, 60, 0.2, 0.13); sopro(t, 900, 0.08, 0.08, null, 'lowpass', 0.7); harpa(t, N('E3'), 0.05, 0.3, true); } },
    esquiva: { espera: 150, f: (t) => vento(t, 2000, 3600, 0.18, 0.1, 2) },
    bloqueio: { espera: 120, f: (t) => { sopro(t, 3000, 0.08, 0.04, null, 'bandpass', 3); sino(t, N('A5'), 0.06, 0.35); sino(t, 1900, 0.03, 0.2, true); } },
    derrota: { espera: 80, f: (t) => {
      [N('G5'), N('D5'), N('G4')].forEach((f, i) => harpa(t + i * 0.05, f, 0.06, 0.5));
      sopro(t, 1500, 0.06, 0.25, null, 'lowpass', 0.6);
    } },
    conjurar: { espera: 300, f: (t) => {
      [N('C6'), N('D6'), N('G6'), N('A6')].forEach((f, i) => sino(t + i * 0.05, f, 0.022, 0.6));
      vento(t, 2500, 6000, 0.025, 0.35, 0.8, false);
    } },
    // magias e habilidades (G.som.hab escolhe pela tabela HAB_SOM)
    fogo: { espera: 120, f: (t) => {
      const sv = voz(t + 0.5, false), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = ruido; fl.type = 'lowpass'; fl.Q.value = 0.8;
      fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(2600, t + 0.15); fl.frequency.exponentialRampToValueAtTime(700, t + 0.45);
      env(g, t, 0.2, 0.05, 0.48); s.connect(fl).connect(g).connect(sv); s.start(t); s.stop(t + 0.5);
      for (let i = 0; i < 6; i++) sopro(t + 0.04 + Math.random() * 0.36, 2500 + Math.random() * 2500, 0.05, 0.012, null, 'bandpass', 2);
      baque(t, 110, 60, 0.08, 0.3);
    } },
    gelo: { espera: 120, f: (t) => {
      [N('E7'), N('B6'), N('G#6'), N('E6')].forEach((f, i) => sino(t + i * 0.04, f, 0.035, 0.7));
      sopro(t, 6500, 0.04, 0.35, null, 'highpass', 0.7);
    } },
    raio: { espera: 110, f: (t) => {
      silvo(t, 2200, 280, 0.05, 0.12); silvo(t + 0.05, 1700, 240, 0.04, 0.12);
      sopro(t, 4500, 0.1, 0.06, null, 'highpass', 0.7); baque(t + 0.02, 120, 50, 0.07, 0.15);
    } },
    terra: { espera: 150, f: (t) => { baque(t, 85, 42, 0.26, 0.45); sopro(t, 380, 0.14, 0.5, null, 'lowpass', 0.7); acerto(t + 0.03, 0.1); } },
    meteoro: { espera: 200, f: (t) => {
      vento(t, 3000, 400, 0.08, 0.35, 1, false);
      baque(t + 0.3, 80, 38, 0.3, 0.55); sopro(t + 0.3, 500, 0.16, 0.55, null, 'lowpass', 0.7);
      for (let i = 0; i < 5; i++) sopro(t + 0.32 + Math.random() * 0.3, 3000, 0.04, 0.012, null, 'bandpass', 2);
    } },
    luz: { espera: 150, f: (t) => {
      [N('C6'), N('E6'), N('G6'), N('C7')].forEach((f) => sino(t, f, 0.035, 1.3));
      harpa(t, N('C5'), 0.06, 0.9); harpa(t + 0.06, N('G5'), 0.05, 0.9);
      sopro(t, 7000, 0.025, 0.5, null, 'highpass', 0.7);
    } },
    sombra: { espera: 150, f: (t) => { escuro(t, N('A2'), 0.12, 0.65); vento(t, 900, 250, 0.05, 0.5, 1, false); } },
    cura: { espera: 200, f: (t) => {
      [N('C5'), N('D5'), N('E5'), N('G5'), N('A5'), N('C6')].forEach((f, i) => harpa(t + i * 0.05, f, 0.055, 0.9));
      sino(t + 0.3, N('C7'), 0.02, 1.2); sopro(t, 6000, 0.02, 0.6, null, 'highpass', 0.7);
    } },
    buff: { espera: 200, f: (t) => { harpa(t, N('G4'), 0.08, 0.8); harpa(t + 0.08, N('D5'), 0.07, 0.9); sino(t + 0.12, N('G6'), 0.03, 1.1); } },
    grito: { espera: 250, f: (t) => { flauta(t, N('D4'), 0.08, 0.35); flauta(t, N('A4'), 0.05, 0.35); flauta(t + 0.18, N('D5'), 0.05, 0.3); } },
    arcano: { espera: 150, f: (t) => { sino(t, N('A5'), 0.04, 0.9); sino(t + 0.07, N('E6'), 0.035, 0.9); vento(t, 1000, 4200, 0.035, 0.3, 1.2, false); } },
    veneno: { espera: 150, f: (t) => { for (let i = 0; i < 5; i++) silvo(t + i * 0.06, 300 + Math.random() * 350, 700 + Math.random() * 400, 0.05, 0.045, 'sine'); } },
    especial: { espera: 150, f: (t) => { vento(t, 320, 2600, 0.2, 0.22, 1.1); sino(t + 0.14, N('A5'), 0.03, 0.5); } },
    cancao: { espera: 300, f: (t) => { [N('E5'), N('G5'), N('B5')].forEach((f, i) => harpa(t + i * 0.12, f, 0.07, 0.9)); flauta(t + 0.24, N('E6'), 0.03, 0.3); } },
    furto: { espera: 150, f: (t) => { vento(t, 2500, 5000, 0.12, 0.07, 1.8); sino(t + 0.05, N('A6'), 0.04, 0.35); } },
    armadilha: { espera: 150, f: (t) => { madeira(t, 900, 0.12); madeira(t + 0.05, 1400, 0.1); sopro(t + 0.05, 4000, 0.03, 0.02, null, 'bandpass', 3); } },
    ave: { espera: 250, f: (t) => { silvo(t, N('C7'), N('A6'), 0.05, 0.09, 'sine', false); silvo(t + 0.11, N('A6'), N('D7'), 0.05, 0.1, 'sine', false); } },
    montaria: { espera: 300, f: (t) => { flauta(t, N('G5'), 0.05, 0.12); flauta(t + 0.14, N('C6'), 0.05, 0.2); } },
    // passos (bem baixinhos) e o trote da montaria
    passoGrama: { espera: 120, f: (t) => sopro(t, 650, 0.13, 0.07, null, 'lowpass', 0.7) },
    passoTerra: { espera: 120, f: (t) => sopro(t, 1100, 0.09, 0.06, null, 'bandpass', 1) },
    passoPedra: { espera: 120, f: (t) => { sopro(t, 2200, 0.05, 0.04, null, 'bandpass', 1.5); baque(t, 160, 90, 0.04, 0.04); } },
    passoCaverna: { espera: 120, f: (t) => { const sv = voz(t + 0.06, false); sopro(t, 1900, 0.045, 0.05, sv, 'bandpass', 1.5); baque(t, 150, 85, 0.03, 0.05, false); } },
    trote: { espera: 150, f: (t) => { madeira(t, 520, 0.05); madeira(t + 0.09, 440, 0.045); } },
  };

  // v0.21.2: som de cada habilidade (as que não estão aqui usam o do tipo: buff, ou arcano, ou especial)
  const HAB_SOM = {};
  const grupo = (som, ids) => ids.split(' ').forEach((id) => { HAB_SOM[id] = som; });
  grupo('fogo', 'dardosFogo tempestadeFogo frascoFogo fogoForja');
  grupo('meteoro', 'meteoro chuvaCometas');
  grupo('gelo', 'dardosGelo nevasca escudoGelo zeroAbsoluto');
  grupo('raio', 'dardosRaio chuvaFaiscas passoRelampago');
  grupo('terra', 'ondaChoque golpeMartelo marteloSismico investida investidaRubra carrinhoGuerra pedrada arremessoEscudo');
  grupo('luz', 'raioLuz golpeSagrado aspersao exorcismo julgamento cruzSagrada santuario escudoFe hinoSagrado');
  grupo('cura', 'primeirosSocorros cura melodiaCurativa purificar plantaAliada');
  grupo('grito', 'desafio gritoGuerra gritoFeira furiaLorde furiaFerreiro');
  grupo('arcano', 'silenciar dissipar absorverMagia canalizar runaElemental campoElemental amplificar duploFeitico encantarArma barreira esferas');
  grupo('sombra', 'sumir fugaRapida passoFantasma ataqueSombras mestreDisfarces');
  grupo('veneno', 'laminaEnvenenada nuvemVenenosa lancarAcido bombaAcida armaEnvenenada venenoMortal');
  grupo('arco', 'flechaDupla disparoRepelente chuvaFlechas tiroCerteiro flechaSonora tiroTraicoeiro ataqueReal flechaPerfurante');
  grupo('especial', 'golpePotente perfurar lancaEspiral laminaGiratoria palmaExplosiva punhoFinal chuvaGolpes corteSonico golpeSorte areiaOlhos desarmar');
  grupo('cancao', 'cancaoCoragem melodiaVeloz baladaDescanso cancaoBravura notaDissonante acordeAtordoante');
  grupo('furto', 'furtar roubarMoedas');
  grupo('moedas', 'chuvaMoedas');
  grupo('armadilha', 'armadilhaExplosiva armadilhaLaco');
  grupo('ave', 'ataqueFalcao');
  grupo('montaria', 'montaria');
  grupo('nenhum', 'sentar forjarArmas prepararPocoes transmutar');
  // Golpe de cada tipo de arma (sem arma: soco)
  const GOLPE = { espada: 'golpeCorte', montante: 'golpeCorte', lanca: 'golpeCorte', faca: 'golpeLeve', adagas: 'golpeLeve', katar: 'golpeLeve',
    machado: 'golpePesado', maca: 'golpePesado', martelo: 'golpePesado', cajado: 'golpeMagico', livro: 'golpeMagico', manoplas: 'soco' };
  // Passo de cada chão (G.TIPOS: g f c d s a p r k x)
  const PASSO = { g: 'passoGrama', f: 'passoGrama', c: 'passoGrama', d: 'passoTerra', s: 'passoTerra', a: 'passoTerra', p: 'passoPedra', r: 'passoPedra', k: 'passoCaverna', x: 'passoCaverna' };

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
    // v0.21.2: som da habilidade id (tipo: o tipo dela, para as que não estão na tabela)
    hab(id, tipo) {
      const nome = HAB_SOM[id] || (tipo === 'buff' || tipo === 'alterna' ? 'buff' : tipo === 'proprio' ? 'especial' : 'arcano');
      return nome !== 'nenhum' && this.tocar(nome);
    },
    // v0.21.2: golpe do tipo de arma (null: sem arma)
    golpe(arma) { return this.tocar(GOLPE[arma] || 'soco'); },
    // v0.21.2: passo na letra do chão (G.TIPOS); montado, o trote
    passo(letra, montado) { return this.tocar(montado ? 'trote' : PASSO[letra] || 'passoGrama'); },
    somDaHab: (id) => HAB_SOM[id],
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
