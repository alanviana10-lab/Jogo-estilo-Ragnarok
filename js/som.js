// Som do jogo, todo gerado por código (Web Audio), sem arquivos (v0.21.1; luta na v0.21.2; mundo na v0.21.3; música na v0.21.4).
// Estilo "fantasia suave": harpa, sinos, flauta e um toque de madeira, com um pouco de eco.
//
// Caminho do som: cada som -> efeitos (G.opcoes.efeitos) ─┐
//                                   └-> eco ──────────────┤-> geral (G.volume()) -> limitador -> alto-falante
//                 música (G.opcoes.musica, v0.21.4) ─────┘ (a música tem o próprio envio para o eco)
// No celular o navegador só deixa tocar depois de um toque na tela: o som liga no primeiro toque.
// Quando o jogo fica escondido (outra aba, tela apagada), o som para e não gasta bateria.
(function () {
  'use strict';
  const G = window.G;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null, geral = null, efeitos = null, musica = null, eco = null, ecoMus = null, ruido = null, liberado = false;
  let destinoMus = null; // v0.21.4: enquanto a música agenda notas, as vozes vão para a faixa dela
  let vozes = 0, ultimo = 0; // vozes tocando agora; quando o último som começou
  const ultimoDe = {}; // quando cada som tocou pela última vez
  const MAX_VOZES = 28; // v0.21.3: era 16 (cada nota conta uma voz; refino e conquista juntos passavam de 16)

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
      ecoMus = ctx.createGain(); ecoMus.gain.value = 0.3; ecoMus.connect(conv);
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
    ecoMus.gain.setTargetAtTime(0.3 * faixa(G.opcoes.musica, 0.5), t, 0.02);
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
    if (destinoMus) { // nota da música: não conta no limite de vozes dos efeitos
      const sm = ctx.createGain(); sm.gain.value = 2; sm.connect(destinoMus);
      setTimeout(() => { try { sm.disconnect(); } catch (e) { /* já foi */ } }, (fim - ctx.currentTime) * 1000 + 150);
      return sm;
    }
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

  // ---------- v0.21.3: peças do mundo ----------
  // Bigorna: martelo no metal (parciais de sino graves e um baque)
  function bigorna(t, v) {
    const sv = voz(t + 0.7, false);
    [[1, 1, 0.6], [2.4, 0.5, 0.3], [3.9, 0.25, 0.18]].forEach(([m, a, d]) => {
      const g = ctx.createGain(); env(g, t, v * a, 0.002, d); g.connect(sv); osc('sine', 1180 * m * (0.98 + Math.random() * 0.04), t, t + d, g);
    });
    baque(t, 220, 90, v * 0.8, 0.08); sopro(t, 3200, v * 0.4, 0.04, sv, 'bandpass', 2);
  }
  // Estilhaço: metal ou cristal quebrando
  function estilhaco(t, v) {
    sopro(t, 5200, v * 0.7, 0.3, null, 'highpass', 0.7);
    for (let i = 0; i < 4; i++) sino(t + i * 0.03 + Math.random() * 0.02, 2200 + Math.random() * 2800, v * 0.25, 0.25, true);
  }
  // Bolhas do caldeirão
  function bolhas(t, n, v) {
    for (let i = 0; i < n; i++) { const f = 320 + Math.random() * 380; silvo(t + i * 0.07 + Math.random() * 0.03, f, f * 2.1, v, 0.06, 'sine', false); }
  }
  // Rosnado: serra grave num passa-baixa, com ruído e o tom tremendo
  function rosnado(t, f, v, dur, corte = 650) {
    const sv = voz(t + dur, false), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = corte; fl.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(fl).connect(sv);
    const o = osc('sawtooth', f, t, t + dur, g);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 23; lg.gain.value = f * 0.08; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.02);
    sopro(t, corte * 0.8, v * 0.5, dur, sv, 'lowpass', 0.7);
  }
  // Zumbido de inseto: serra com tremolo rápido
  function zumbido(t, f, v, dur, f1) {
    const sv = voz(t + dur, true), g = ctx.createGain(), fl = ctx.createBiquadFilter(), am = ctx.createGain();
    fl.type = 'bandpass'; fl.frequency.value = f * 4; fl.Q.value = 0.9;
    env(g, t, v, 0.02, dur); g.connect(fl).connect(sv);
    am.gain.value = 0.6; am.connect(g);
    const o = osc('sawtooth', f, t, t + dur, am);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 38; lg.gain.value = 0.4; lfo.connect(lg).connect(am.gain); lfo.start(t); lfo.stop(t + dur + 0.02);
  }
  // Gemido (fantasma): seno com vibrato lento e largo
  function gemido(t, f0, f1, v, dur) {
    const sv = voz(t + dur, false), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(sv);
    const o = osc('sine', f0, t, t + dur, g); osc('triangle', f0 * 1.5, t, t + dur, g, 0.15).frequency.exponentialRampToValueAtTime(f1 * 1.5, t + dur);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 4; lg.gain.value = f0 * 0.04; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.02);
  }
  // Voz de gente: serra com dois filtros de vogal ("ah", "uh")
  function grito(t, f0, f1, v, dur, vogal = 750) {
    const sv = voz(t + dur, true), g = ctx.createGain(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter();
    a.type = 'bandpass'; a.frequency.value = vogal; a.Q.value = 4; b.type = 'bandpass'; b.frequency.value = vogal * 1.6; b.Q.value = 5;
    env(g, t, v, 0.02, dur); g.connect(a).connect(sv); g.connect(b).connect(sv);
    osc('sawtooth', f0, t, t + dur, g).frequency.exponentialRampToValueAtTime(f1, t + dur);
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
    // ----- v0.21.3: refino, forja, poções e viagem -----
    refinoOk: { espera: 300, f: (t) => { bigorna(t, 0.06); bigorna(t + 0.18, 0.07); [N('C6'), N('E6'), N('G6'), N('C7')].forEach((f, i) => sino(t + 0.4 + i * 0.07, f, 0.06, 1.3)); harpa(t + 0.4, N('C5'), 0.08, 1.2); } },
    refinoSalvo: { espera: 300, f: (t) => { bigorna(t, 0.06); bigorna(t + 0.18, 0.07); sino(t + 0.4, N('A5'), 0.05, 0.8); harpa(t + 0.42, N('E4'), 0.08, 0.7, true); } },
    refinoQuebra: { espera: 300, f: (t) => { bigorna(t, 0.06); bigorna(t + 0.18, 0.07); estilhaco(t + 0.38, 0.06); baque(t + 0.38, 120, 45, 0.12, 0.35); harpa(t + 0.6, N('D4'), 0.08, 0.8, true); harpa(t + 0.72, N('A3'), 0.08, 1, true); } },
    forja: { espera: 300, f: (t) => { bigorna(t, 0.06); bigorna(t + 0.2, 0.06); bigorna(t + 0.4, 0.07); sopro(t + 0.55, 1800, 0.07, 0.45, null, 'bandpass', 0.8); [N('G5'), N('D6'), N('G6')].forEach((f, i) => sino(t + 0.6 + i * 0.07, f, 0.05, 1.2)); } },
    forjaFalha: { espera: 300, f: (t) => { bigorna(t, 0.06); bigorna(t + 0.2, 0.06); estilhaco(t + 0.4, 0.05); baque(t + 0.4, 110, 50, 0.1, 0.3); harpa(t + 0.6, N('E4'), 0.07, 0.7, true); } },
    pocao: { espera: 300, f: (t) => { bolhas(t, 7, 0.05); [N('E6'), N('A6')].forEach((f, i) => sino(t + 0.55 + i * 0.08, f, 0.05, 1)); harpa(t + 0.55, N('A4'), 0.07, 1); } },
    pocaoFalha: { espera: 300, f: (t) => { bolhas(t, 5, 0.05); vento(t + 0.4, 1400, 300, 0.14, 0.45, 0.8, false); harpa(t + 0.6, N('E4'), 0.07, 0.7, true); } },
    teleporte: { espera: 500, f: (t) => {
      vento(t, 300, 4200, 0.16, 1.0, 1, false);
      [N('C5'), N('G5'), N('C6'), N('E6'), N('G6'), N('C7')].forEach((f, i) => sino(t + i * 0.08, f, 0.045, 1.2));
      harpa(t, N('C4'), 0.08, 1.4);
    } },
    portal: { espera: 500, f: (t) => { vento(t, 260, 1600, 0.12, 0.55, 1, false); harpa(t, N('G4'), 0.06, 0.8); harpa(t + 0.09, N('D5'), 0.05, 0.9); } },
    desmaio: { espera: 800, f: (t) => { [N('A4'), N('F4'), N('D4'), N('A3')].forEach((f, i) => harpa(t + i * 0.16, f, 0.09, 1.3)); baque(t, 140, 60, 0.12, 0.3); } },
    reviver: { espera: 800, f: (t) => { [N('D5'), N('F#5'), N('A5'), N('D6')].forEach((f, i) => harpa(t + i * 0.09, f, 0.08, 1.2)); sino(t + 0.36, N('A6'), 0.05, 1.6); flauta(t + 0.3, N('D6'), 0.04, 0.4); } },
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
  grupo('nenhum', 'sentar forjarArmas prepararPocoes transmutar'); // o som delas vem do resultado (v0.21.3)
  // Golpe de cada tipo de arma (sem arma: soco)
  const GOLPE = { espada: 'golpeCorte', montante: 'golpeCorte', lanca: 'golpeCorte', faca: 'golpeLeve', adagas: 'golpeLeve', katar: 'golpeLeve',
    machado: 'golpePesado', maca: 'golpePesado', martelo: 'golpePesado', cajado: 'golpeMagico', livro: 'golpeMagico', manoplas: 'soco' };
  // Passo de cada chão (G.TIPOS: g f c d s a p r k x)
  const PASSO = { g: 'passoGrama', f: 'passoGrama', c: 'passoGrama', d: 'passoTerra', s: 'passoTerra', a: 'passoTerra', p: 'passoPedra', r: 'passoPedra', k: 'passoCaverna', x: 'passoCaverna' };

  // ---------- v0.21.3: vozes dos monstros ----------
  // Cada família tem três falas: alerta (viu o herói), ataque e morte. p: tom (1 normal; menor é mais grave)
  const r = (a, b) => a + Math.random() * (b - a);
  const FAMILIAS = {
    gosma: {
      alerta: (t, p) => { silvo(t, 260 * p, 620 * p, 0.12, 0.09, 'sine', false); silvo(t + 0.1, 300 * p, 700 * p, 0.1, 0.08, 'sine', false); },
      ataque: (t, p) => silvo(t, 340 * p, 760 * p, 0.1, 0.08, 'sine', false),
      morte: (t, p) => { silvo(t, 520 * p, 110 * p, 0.12, 0.3, 'sine', false); sopro(t, 700, 0.08, 0.25, null, 'lowpass', 1); },
    },
    bicho: {
      alerta: (t, p) => { silvo(t, 1500 * p, 2100 * p, 0.05, 0.07); silvo(t + 0.09, 1600 * p, 2300 * p, 0.045, 0.06); },
      ataque: (t, p) => silvo(t, 1300 * p, 1800 * p, 0.09, 0.06),
      morte: (t, p) => silvo(t, 1900 * p, 700 * p, 0.09, 0.22),
    },
    planta: {
      alerta: (t, p) => { madeira(t, 420 * p, 0.09); madeira(t + 0.1, 520 * p, 0.08); sopro(t, 2600, 0.04, 0.18, null, 'bandpass', 1); },
      ataque: (t, p) => { madeira(t, 380 * p, 0.09); sopro(t, 2400, 0.04, 0.12, null, 'bandpass', 1); },
      morte: (t, p) => { sopro(t, 2200, 0.07, 0.4, null, 'bandpass', 0.8); baque(t + 0.1, 200 * p, 80 * p, 0.1, 0.2); },
    },
    inseto: {
      alerta: (t, p) => zumbido(t, 170 * p, 0.1, 0.35, 210 * p),
      ataque: (t, p) => zumbido(t, 210 * p, 0.1, 0.18),
      morte: (t, p) => zumbido(t, 220 * p, 0.1, 0.4, 60 * p),
    },
    fera: {
      alerta: (t, p) => rosnado(t, 95 * p, 0.07, 0.45),
      ataque: (t, p) => rosnado(t, 150 * p, 0.09, 0.16, 900),
      morte: (t, p) => silvo(t, 760 * p, 330 * p, 0.12, 0.4, 'triangle', false),
    },
    uivo: {
      alerta: (t, p) => { gemido(t, 480 * p, 720 * p, 0.05, 0.6); gemido(t + 0.5, 720 * p, 560 * p, 0.05, 0.8); },
      ataque: (t, p) => rosnado(t, 150 * p, 0.09, 0.16, 900),
      morte: (t, p) => silvo(t, 760 * p, 330 * p, 0.12, 0.4, 'triangle', false),
    },
    ave: {
      alerta: (t, p) => { grito(t, 900 * p, 700 * p, 0.13, 0.12, 1500 * p); grito(t + 0.15, 950 * p, 720 * p, 0.11, 0.12, 1500 * p); },
      ataque: (t, p) => grito(t, 1000 * p, 760 * p, 0.12, 0.1, 1500 * p),
      morte: (t, p) => grito(t, 1100 * p, 420 * p, 0.12, 0.3, 1300 * p),
    },
    coruja: {
      alerta: (t, p) => { gemido(t, 430 * p, 390 * p, 0.06, 0.25); gemido(t + 0.32, 430 * p, 370 * p, 0.06, 0.45); },
      ataque: (t, p) => grito(t, 800 * p, 620 * p, 0.12, 0.1, 1300 * p),
      morte: (t, p) => gemido(t, 420 * p, 220 * p, 0.06, 0.5),
    },
    fada: {
      alerta: (t, p) => { [N('E7'), N('C7'), N('A6')].forEach((f, i) => sino(t + i * 0.06, f * p, 0.03, 0.4)); },
      ataque: (t, p) => { sino(t, N('A6') * p, 0.03, 0.3); sino(t + 0.05, N('E7') * p, 0.025, 0.3); },
      morte: (t, p) => { [N('C7'), N('G6'), N('E6'), N('C6')].forEach((f, i) => sino(t + i * 0.07, f * p, 0.035, 0.6)); },
    },
    pedra: {
      alerta: (t, p) => { baque(t, 95 * p, 45 * p, 0.2, 0.45); sopro(t, 260, 0.1, 0.5, null, 'lowpass', 0.8); },
      ataque: (t, p) => { baque(t, 120 * p, 55 * p, 0.18, 0.2); sopro(t, 500, 0.08, 0.2, null, 'lowpass', 0.8); },
      morte: (t, p) => { for (let i = 0; i < 4; i++) baque(t + i * 0.09, r(90, 140) * p, 40 * p, 0.14, 0.2); sopro(t, 700, 0.1, 0.6, null, 'lowpass', 0.6); },
    },
    cristal: {
      alerta: (t, p) => { sino(t, 2600 * p, 0.04, 0.4, true); sino(t + 0.07, 3300 * p, 0.035, 0.4, true); },
      ataque: (t, p) => { sino(t, 3000 * p, 0.055, 0.25, true); sopro(t, 4000, 0.04, 0.06, null, 'bandpass', 3); },
      morte: (t, p) => estilhaco(t, 0.09 * Math.min(1, 1 / p)),
    },
    gente: {
      alerta: (t, p) => grito(t, 150 * p, 120 * p, 0.2, 0.22, 700),
      ataque: (t, p) => grito(t, 170 * p, 130 * p, 0.18, 0.12, 750),
      morte: (t, p) => grito(t, 160 * p, 85 * p, 0.17, 0.5, 520),
    },
    cavaleiro: {
      alerta: (t, p) => { grito(t, 120 * p, 100 * p, 0.17, 0.3, 560); sopro(t, 3200, 0.04, 0.2, null, 'bandpass', 3); },
      ataque: (t, p) => { grito(t, 140 * p, 110 * p, 0.15, 0.12, 600); sino(t + 0.03, 1900, 0.025, 0.2, true); },
      morte: (t, p) => { grito(t, 130 * p, 70 * p, 0.09, 0.6, 480); bigorna(t + 0.3, 0.04); },
    },
    fantasma: {
      alerta: (t, p) => gemido(t, 300 * p, 420 * p, 0.06, 0.9),
      ataque: (t, p) => { gemido(t, 360 * p, 300 * p, 0.05, 0.35); vento(t, 600, 1600, 0.06, 0.3, 1.2, false); },
      morte: (t, p) => { gemido(t, 420 * p, 900 * p, 0.05, 0.8); vento(t, 300, 2400, 0.08, 0.8, 1, false); },
    },
  };
  // Monstro → [família, tom]. Os chefes ficam mais graves (× 0,7) e um pouco mais fortes.
  const VOZ = {};
  const vozes3 = (fam, lista) => lista.split(' ').forEach((par) => { const [id, p] = par.split(':'); VOZ[id] = [fam, Number(p || 1)]; });
  vozes3('gosma', 'gosminha:1.15 gosmaAmbar:0.9 reiGosma:0.75 gosminhaDourada:1.3');
  vozes3('bicho', 'lebrinha:1.1 tatu:0.8 morcego:1.6 morcegoAmbar:1.4');
  vozes3('planta', 'cogumelo:1.2 toquinho espantalho:0.8');
  vozes3('inseto', 'besouro:0.8 vespinha:1.3 rainhaVespa:1 aranha:0.9 vagalume:1.2 escorpiao:0.8');
  vozes3('fera', 'lobo cervo:0.7 quimera:0.8');
  vozes3('uivo', 'loboLua');
  vozes3('ave', 'corvo harpia:0.8');
  vozes3('coruja', 'corujaSombria');
  vozes3('fada', 'fada');
  vozes3('pedra', 'golem golemRunico:0.9 sentinela:1.1 colosso:0.8 guardiaoMineral:0.9 tita:0.75');
  vozes3('cristal', 'cristalino serpe:0.8');
  vozes3('gente', 'saqueador mineiro:1.1');
  vozes3('cavaleiro', 'escudeiro:1.1 cavaleiroCaido');
  vozes3('fantasma', 'espectro');
  const ESPERA_VOZ = { alerta: 350, ataque: 450, morte: 120 };

  // ---------- v0.21.3: ambiente ----------
  // Camadas contínuas (ruído filtrado em laço: vento, folhas, água, o ronco da caverna) e eventos soltos
  // (pássaros, grilos, coruja, gotas, sinos ao longe). O jogo chama G.som.ambiente(...) duas vezes por segundo.
  const PERFIL = {
    valdora: { vento: 0.012, passaros: [5, 11], grilos: [2, 5], sinos: [40, 80] },
    campina: { vento: 0.02, passaros: [4, 9], grilos: [1.5, 4] },
    bosque: { vento: 0.012, folhas: 0.016, passaros: [2.5, 6], grilos: [1.5, 4], coruja: [12, 25] },
    colinas: { vento: 0.034, passaros: [9, 18], grilos: [2.5, 6], falcao: [25, 50] },
    caverna1: { ronco: 0.05, gotas: [1.2, 3.5], morcegos: [14, 30], semDia: true },
    caverna2: { ronco: 0.06, gotas: [1, 3], morcegos: [10, 22], semDia: true },
    ruinas: { vento: 0.026, ventoAlto: true, sinos: [6, 14], passaros: [14, 28], grilos: [4, 9] },
  };
  let amb = null; // { bus, camadas, prox, mapa }
  function criarAmbiente() {
    const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(efeitos);
    // ruído longo de 4 s, um diferente em cada lado, para o laço não se perceber
    const n = ctx.sampleRate * 4, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const camada = (tipo, f, q) => {
      const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; s.loop = true; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0;
      s.connect(fl).connect(g).connect(bus); s.start(0, Math.random() * 4);
      return { fl, g, f0: f };
    };
    amb = { bus, prox: {}, mapa: null, camadas: {
      vento: camada('lowpass', 520, 0.6), folhas: camada('bandpass', 2600, 0.7),
      agua: camada('bandpass', 850, 0.6), ronco: camada('lowpass', 140, 0.9),
    } };
  }
  function eventoAmb(nome, t) {
    const pan = (v, x) => { // som de ambiente vem de um lado
      if (!ctx.createStereoPanner) return voz(t + 2, false);
      const sv = voz(t + 2, false), pn = ctx.createStereoPanner(); pn.pan.value = x; pn.connect(sv); return pn;
    };
    const tomAmb = (dst, tipo, f0, f1, v, t0, dur) => {
      const g = ctx.createGain(); env(g, t0, v, Math.min(0.02, dur * 0.3), dur); g.connect(dst);
      const o = osc(tipo, f0, t0, t0 + dur, g); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    };
    const x = r(-0.8, 0.8);
    if (nome === 'passaros') {
      const d = pan(0, x), f = r(2600, 4200), n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) tomAmb(d, 'sine', f * r(0.9, 1.05), f * r(1.15, 1.4), 0.018, t + i * r(0.09, 0.14), r(0.05, 0.09));
    } else if (nome === 'grilos') {
      const d = pan(0, x), f = r(4100, 4600);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) tomAmb(d, 'sine', f, f, 0.014, t + k * 0.32 + i * 0.03, 0.022);
    } else if (nome === 'coruja') {
      const d = pan(0, x);
      tomAmb(d, 'sine', 430, 390, 0.03, t, 0.28); tomAmb(d, 'sine', 430, 370, 0.03, t + 0.36, 0.5);
    } else if (nome === 'gotas') {
      const d = pan(0, x), f = r(900, 1700);
      tomAmb(d, 'sine', f, f * 2, 0.03, t, 0.05);
    } else if (nome === 'morcegos') {
      const d = pan(0, x);
      for (let i = 0; i < 3; i++) tomAmb(d, 'sine', 5200, 4300, 0.008, t + i * 0.07, 0.04);
    } else if (nome === 'sinos') {
      const d = pan(0, x), f = [N('C6'), N('D6'), N('E6'), N('G6'), N('A6')][Math.floor(Math.random() * 5)];
      tomAmb(d, 'sine', f, f, 0.014, t, 2.2); tomAmb(d, 'sine', f * 2.76, f * 2.76, 0.004, t, 0.9);
    } else if (nome === 'falcao') {
      const d = pan(0, x);
      tomAmb(d, 'triangle', 2300, 1500, 0.012, t, 0.55);
    }
  }

  // ---------- v0.21.4: música ----------
  // Cada tema: andamento (bpm), tempos por compasso, acordes (um por compasso) e a melodia ("nota:tempos", R = pausa).
  // A música dá voltas: 1ª com a melodia, 2ª com a melodia em outro instrumento, 3ª só o acompanhamento (respiro).
  function cordas(t, fs, v, dur) { // fundo macio: duas serras quase iguais num passa-baixa, entrada lenta
    const fim = t + dur + 0.8, sv = voz(fim, false), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = 1300; fl.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.6, dur * 0.4));
    g.gain.setValueAtTime(v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, fim);
    g.connect(fl).connect(sv);
    fs.forEach((f) => { osc('sawtooth', f * 0.998, t, fim, g, 0.5); osc('sawtooth', f * 1.003, t, fim, g, 0.5); });
  }
  function baixo(t, f, v, dur) { // corda grave e curta
    const fim = t + dur, sv = voz(fim, true), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(f * 6, t); fl.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
    env(g, t, v, 0.005, dur); g.connect(fl).connect(sv);
    osc('triangle', f, t, fim, g); osc('sine', f / 2, t, fim, g, 0.5);
  }
  function tambor(t, v, agudo) { // tambor de mão
    baque(t, agudo ? 190 : 120, agudo ? 110 : 60, v, agudo ? 0.12 : 0.22);
    sopro(t, agudo ? 1800 : 700, v * 0.35, 0.06, null, 'bandpass', 1);
  }
  const ACORDE = (nome, oit) => { // 'Am' -> [lá, dó, mi] na oitava pedida
    const m = /^([A-G])([#b]?)(m?)$/.exec(nome), nomes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    let i = nomes.indexOf(m[1]) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    i = (i + 12) % 12;
    const raiz = 440 * Math.pow(2, (i - 9) / 12 + (oit - 4));
    return [0, m[3] ? 3 : 4, 7].map((st) => raiz * Math.pow(2, st / 12));
  };
  const TEMAS = {
    // Valdora: valsa em dó maior, flauta e harpa
    cidade: { bpm: 100, tempos: 3, vol: 1,
      acordes: 'C G Am Em F C Dm G C Em F C Am Dm G C',
      melodia: 'E5:2 G5:1 D5:2 B4:1 C5:1 E5:1 A5:1 G5:3 A5:2 F5:1 E5:1 G5:1 C6:1 D5:1 F5:1 A5:1 G5:2 R:1 C6:2 B5:1 G5:2 E5:1 F5:1 A5:1 C6:1 E5:3 A5:2 G5:1 F5:1 E5:1 D5:1 B4:1 D5:1 G5:1 C5:3',
      inst: ['flauta', 'sino'], acomp: 'valsa' },
    // campos: aventura em sol maior, harpa em colcheias e tambor leve
    campos: { bpm: 112, tempos: 4, vol: 0.9,
      acordes: 'G D Em C G D C D Em C G D Em C Am D',
      melodia: 'B4:1 D5:1 G5:1.5 F#5:0.5 A5:2 F#5:1 D5:1 E5:1 G5:1 B5:1.5 A5:0.5 G5:3 R:1 B5:1 A5:1 G5:1 D5:1 F#5:1.5 E5:0.5 D5:2 E5:1 G5:1 C6:1 B5:1 A5:3 R:1 B5:2 G5:1 E5:1 C6:2 G5:1 E5:1 D6:1.5 B5:0.5 G5:2 A5:2 F#5:2 G5:1 A5:1 B5:1 E6:1 D6:1 C6:1 B5:1 G5:1 A5:1 C6:1 E5:1 A5:1 F#5:2 D5:1 R:1',
      inst: ['flauta', 'harpa'], acomp: 'colcheias', tambor: true },
    // noite: lá menor, devagar, sinos e cordas
    noite: { bpm: 70, tempos: 4, vol: 0.9,
      acordes: 'Am F C G Am Dm Em Am',
      melodia: 'E5:2 A5:2 C6:3 R:1 G5:2 E5:2 D5:3 R:1 A5:2 B5:1 C6:1 D6:2 A5:2 B5:2 G5:1 E5:1 A5:3 R:1',
      inst: ['sino', 'flauta'], acomp: 'subida', cordas: true },
    // caverna: ré menor, quase parada, cordas graves e uma flauta perdida
    caverna: { bpm: 60, tempos: 4, vol: 0.85,
      acordes: 'Dm Dm Bb A Dm Gm Bb A',
      melodia: 'R:2 A4:2 F4:3 R:1 R:1 D5:2 C5:1 C#5:3 R:1 R:2 D5:1 E5:1 F5:2 D5:2 R:1 F4:1 G4:1 A4:1 A4:2 R:2',
      inst: ['flauta', 'sino'], acomp: 'lento', cordas: true },
    // Ruínas Celestes: mi maior com o quarto grau elevado (lídio), sinos no alto
    ruinas: { bpm: 80, tempos: 4, vol: 0.85,
      acordes: 'E F# E F# C#m A B B',
      melodia: 'B5:1 G#5:1 E5:2 A#5:2 C#6:2 B5:1 D#6:1 E6:2 C#6:3 R:1 G#5:2 E5:1 C#5:1 E5:1 A5:1 C#6:2 D#6:2 C#6:1 B5:1 F#5:3 R:1',
      inst: ['sino', 'flauta'], acomp: 'subida', cordas: true },
    // v0.22.1: tela inicial: fá maior, calma e larga, flauta sobre cordas e harpa subindo
    titulo: { bpm: 76, tempos: 4, vol: 0.9,
      acordes: 'F C Dm Bb F C Bb C',
      melodia: 'C5:1 F5:1 A5:2 G5:1.5 E5:0.5 C5:2 D5:1 F5:1 A5:1 D6:1 C6:2 A#5:1 A5:1 A5:1 C6:1 F6:2 E6:1.5 D6:0.5 C6:2 D6:1 C6:1 A#5:1 A5:1 G5:3 R:1',
      inst: ['flauta', 'sino'], acomp: 'subida', cordas: true },
    // chefe: mi menor, rápido, baixo em colcheias e tambor em todo tempo
    chefe: { bpm: 132, tempos: 4, vol: 0.85,
      acordes: 'Em Em C D Em Em C B',
      melodia: 'E5:0.5 E5:0.5 G5:1 B5:1 A5:1 G5:1 F#5:1 E5:2 E5:0.5 G5:0.5 C6:1 B5:1 G5:1 A5:2 F#5:2 B5:0.5 B5:0.5 D6:1 B5:1 G5:1 A5:1 G5:1 F#5:1 E5:1 C6:1 B5:1 A5:1 G5:1 F#5:1 D#5:1 B4:2',
      inst: ['flauta', 'harpa'], acomp: 'batalha', tambor: true },
  };
  // prepara a melodia de cada tema: [{ ini (tempos), f, dur }]
  for (const k in TEMAS) {
    const tm = TEMAS[k];
    tm.acordes = tm.acordes.split(' ');
    let ini = 0;
    tm.notas = tm.melodia.split(' ').map((x) => { const [n, d] = x.split(':'), o = { ini, f: n === 'R' ? 0 : N(n), dur: Number(d) }; ini += o.dur; return o; }).filter((o) => o.f);
    tm.total = tm.acordes.length * tm.tempos;
    if (Math.abs(ini - tm.total) > 0.01) console.warn('tema', k, 'melodia com', ini, 'tempos; acordes pedem', tm.total);
  }
  const NIVEL_TEMA = 0.7; // o tema fica um pouco abaixo dos efeitos e das vinhetas
  let tema = null; // { nome, def, g, prox (tempo do próximo passo), passo, volta }
  let timerMus = null;
  let saindo = []; // temas que estão sumindo (continuam tocando até o fim do esmaecer)
  const musLigada = () => faixa(G.opcoes.musica, 0.5) > 0 && G.volume() > 0;
  function tocarNotaMel(inst, t, f, dur, seg, v) {
    if (inst === 'flauta') flauta(t, f, 0.05 * v, Math.max(0.15, dur * seg * 0.85));
    else if (inst === 'sino') sino(t, f, 0.035 * v, Math.max(0.8, dur * seg * 1.5));
    else harpa(t, f, 0.06 * v, Math.max(0.6, dur * seg * 1.3));
  }
  function passoTema(tm, t) {
    const d = tm.def, seg = 60 / d.bpm, p = tm.passo, tempo = p / 2; // passos de meio tempo (colcheias)
    const naVolta = tempo % d.total, comp = Math.floor(naVolta / d.tempos), noComp = naVolta % d.tempos;
    const ac = d.acordes[comp], grave = ACORDE(ac, 2), medio = ACORDE(ac, 4), v = d.vol;
    destinoMus = tm.g;
    try {
      // acompanhamento
      if (noComp === 0) {
        baixo(t, grave[0], 0.11 * v, seg * d.tempos * 0.9);
        if (d.cordas) cordas(t, ACORDE(ac, 3), 0.012 * v, seg * d.tempos);
      }
      const a = d.acomp, meio = noComp % 1 !== 0;
      if (a === 'valsa' && !meio && noComp > 0) { harpa(t, medio[1], 0.04 * v, 0.6); harpa(t, medio[2], 0.035 * v, 0.6); }
      if (a === 'colcheias') harpa(t, [medio[0], medio[1], medio[2], medio[1], medio[0] * 2, medio[2], medio[1], medio[2]][Math.round(noComp * 2) % 8], 0.03 * v, 0.5);
      if (a === 'subida' && !meio) harpa(t, [medio[0], medio[1], medio[2], medio[0] * 2][noComp % 4], 0.03 * v, 1.2);
      if (a === 'lento' && noComp === 2) harpa(t, ACORDE(ac, 3)[2], 0.035 * v, 1.6);
      if (a === 'batalha') { baixo(t, grave[0] * (meio ? 2 : 1), 0.07 * v, seg * 0.45); if (!meio) harpa(t, medio[noComp % 3], 0.025 * v, 0.3); }
      if (d.tambor && !meio) tambor(t, (a === 'batalha' ? 0.07 : 0.04) * v * (noComp === 0 ? 1.3 : 0.8), a === 'batalha' && noComp % 2 === 1);
      // melodia: 1ª volta no instrumento principal, 2ª no outro (uma oitava acima se for sino), 3ª descansa
      const volta = Math.floor(tempo / d.total) % 3;
      if (volta < 2) {
        for (const n of d.notas) if (Math.abs(n.ini - naVolta) < 0.01) {
          const inst = d.inst[volta];
          tocarNotaMel(inst, t, n.f * (volta === 1 && inst === 'sino' && n.f < 900 ? 2 : 1), n.dur, seg, v);
        }
      }
    } finally { destinoMus = null; }
  }
  function agendarMus() {
    if (!ctx || ctx.state !== 'running') return;
    const agora = ctx.currentTime;
    for (const tm of [tema].concat(saindo)) {
      if (!tm) continue;
      if (tm.prox < agora - 0.3) tm.prox = agora + 0.05; // o navegador segurou o relógio: não toca tudo de uma vez
      while (tm.prox < agora + 0.3) { passoTema(tm, tm.prox); tm.prox += 30 / tm.def.bpm; tm.passo++; }
    }
    saindo = saindo.filter((tm) => tm.ate > agora);
  }
  function trocarTema(nome) {
    if (tema && tema.nome === nome) return;
    const t = ctx.currentTime;
    if (tema) { tema.g.gain.setTargetAtTime(0.0001, t, 0.6); tema.ate = t + 3; saindo.push(tema); setTimeout(((g) => () => { try { g.disconnect(); } catch (e) { /* já foi */ } })(tema.g), 3500); }
    tema = null;
    if (!nome || !TEMAS[nome]) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(NIVEL_TEMA, t + 0.4, 0.5);
    g.connect(musica); g.connect(ecoMus);
    tema = { nome, def: TEMAS[nome], g, prox: t + 0.5, passo: 0 };
    if (!timerMus) timerMus = setInterval(agendarMus, 100);
  }
  // vinhetas: músicas curtas por cima, abaixando o tema
  const VINHETAS = {
    nivel: { dur: 2.4, f: (t) => {
      [N('C5'), N('E5'), N('G5')].forEach((f, i) => harpa(t + i * 0.12, f, 0.08, 1));
      flauta(t + 0.36, N('C6'), 0.06, 0.5); harpa(t + 0.36, N('C4'), 0.09, 1.8);
      [N('E6'), N('G6'), N('C7')].forEach((f, i) => sino(t + 0.36 + i * 0.05, f, 0.035, 1.8));
      cordas(t + 0.36, [N('C4'), N('E4'), N('G4')], 0.02, 1.2);
    } },
    vitoria: { dur: 3.6, f: (t) => {
      [[N('G5'), 0, 0.2], [N('G5'), 0.25, 0.2], [N('G5'), 0.5, 0.2], [N('D#6'), 0.75, 0.6], [N('F6'), 1.4, 0.3], [N('G6'), 1.75, 1.2]].forEach(([f, d, du]) => flauta(t + d, f, 0.055, du));
      [N('C4'), N('G#3'), N('A#3'), N('C4')].forEach((f, i) => baixo(t + [0, 0.75, 1.4, 1.75][i], f, 0.12, 0.7));
      cordas(t + 1.75, [N('C4'), N('E4'), N('G4')], 0.022, 1.2);
      [N('C6'), N('E6'), N('G6'), N('C7')].forEach((f, i) => sino(t + 1.75 + i * 0.06, f, 0.04, 2));
      tambor(t + 1.75, 0.09, false);
    } },
  };

  // Sons que já contam uma falha: o aviso de erro do registro não toca por cima deles
  const CONTA = ['refinoSalvo', 'refinoQuebra', 'forjaFalha', 'pocaoFalha', 'desmaio'];
  let ultimaFalha = -1e9;
  // Toca f(t) se o som está ligado, se não há vozes demais e se o mesmo som não tocou há menos de "espera" ms
  function disparar(nome, espera, f) {
    if (!criar() || !liberado || ctx.state !== 'running' || G.volume() <= 0 || faixa(G.opcoes.efeitos, 0.8) <= 0) return false;
    const agora = performance.now();
    if ((ultimoDe[nome] !== undefined && agora - ultimoDe[nome] < espera) || vozes >= MAX_VOZES) return false;
    ultimoDe[nome] = agora;
    if (nome !== 'clique') ultimo = agora;
    if (CONTA.includes(nome)) ultimaFalha = agora;
    try { f(ctx.currentTime + 0.01); } catch (e) { return false; }
    return true;
  }

  G.som = {
    // Toca um som pelo nome. Devolve true se tocou.
    tocar(nome) {
      const s = SONS[nome];
      return !!s && disparar(nome, s.espera, s.f);
    },
    // v0.21.3: voz do monstro id. momento: 'alerta', 'ataque' ou 'morte'
    voz(id, momento, chefe) {
      const v = VOZ[id], fam = v && FAMILIAS[v[0]];
      if (!fam || !fam[momento]) return false;
      const p = v[1] * (chefe ? 0.7 : 1) * r(0.94, 1.06);
      return disparar('voz:' + v[0] + ':' + momento, ESPERA_VOZ[momento], (t) => fam[momento](t, p));
    },
    vozDe: (id) => (VOZ[id] ? VOZ[id][0] : null),
    // v0.21.3: ambiente do mapa. fase: G.faseDia(); agua: 0 a 1 (água perto do herói). Sem mapa: tudo some.
    ambiente(mapa, fase, agua = 0, cavernoso = false) {
      if (!criar() || !liberado || ctx.state !== 'running') return;
      if (!amb) criarAmbiente();
      const pf = PERFIL[mapa] || (mapa ? (cavernoso ? PERFIL.caverna1 : { vento: 0.016 }) : {}), t = ctx.currentTime, c = amb.camadas;
      const noite = !pf.semDia && (fase === 'noite' || fase === 'entardecer'), dia = !pf.semDia && !noite;
      if (amb.mapa !== mapa) { amb.mapa = mapa; amb.prox = {}; }
      // camadas: o vento e as folhas sobem e descem devagar
      const onda = 0.65 + Math.random() * 0.7;
      c.vento.g.gain.setTargetAtTime((pf.vento || 0) * 1.3 * onda * (noite ? 0.8 : 1), t, 1.2);
      c.vento.fl.frequency.setTargetAtTime((pf.ventoAlto ? 900 : 520) * (0.8 + Math.random() * 0.5), t, 1.5);
      c.vento.fl.type = pf.ventoAlto ? 'bandpass' : 'lowpass';
      c.folhas.g.gain.setTargetAtTime((pf.folhas || 0) * (0.5 + Math.random()), t, 0.8);
      c.agua.g.gain.setTargetAtTime(0.035 * Math.max(0, Math.min(1, agua)) * (0.75 + Math.random() * 0.5), t, 0.5);
      c.agua.fl.frequency.setTargetAtTime(700 + Math.random() * 400, t, 0.4);
      c.ronco.g.gain.setTargetAtTime(pf.ronco || 0, t, 1.5);
      // eventos soltos
      if (!mapa || vozes > 9) return;
      const agora = performance.now() / 1000;
      const quer = { passaros: dia && pf.passaros, grilos: noite && pf.grilos, coruja: noite && pf.coruja, gotas: pf.gotas, morcegos: pf.morcegos, sinos: pf.sinos, falcao: dia && pf.falcao };
      for (const nome in quer) {
        const faixaT = quer[nome];
        if (!faixaT) continue;
        if (amb.prox[nome] === undefined) { amb.prox[nome] = agora + r(0.5, faixaT[1]); continue; }
        if (agora < amb.prox[nome]) continue;
        amb.prox[nome] = agora + r(faixaT[0], faixaT[1]);
        try { eventoAmb(nome, t + 0.02); } catch (e) { /* sem som */ }
      }
    },
    // toca um evento do ambiente (pássaros, grilos...) daqui a "daqui" segundos: para os testes e as amostras
    amostraAmb(nome, daqui = 0) { if (criar() && liberado) { if (!amb) criarAmbiente(); eventoAmb(nome, ctx.currentTime + 0.02 + daqui); } },
    // v0.21.4: tema da música (cidade, campos, noite, caverna, ruinas, chefe; null para parar). Pode chamar sempre.
    musica(nome) {
      if (!criar() || !liberado || ctx.state !== 'running') return;
      trocarTema(musLigada() ? nome : null);
    },
    temaAtual: () => (tema ? tema.nome : null),
    // agenda "seg" segundos de um tema de uma vez (amostras e testes; o jogo usa musica())
    amostraTema(nome, seg) {
      if (!criar() || !liberado || !TEMAS[nome]) return 0;
      const g = ctx.createGain(); g.gain.value = NIVEL_TEMA; g.connect(musica); g.connect(ecoMus);
      const tm = { nome, def: TEMAS[nome], g, prox: ctx.currentTime + 0.05, passo: 0 }, fim = tm.prox + (seg || tm.def.total * 60 / tm.def.bpm);
      while (tm.prox < fim) { passoTema(tm, tm.prox); tm.prox += 30 / tm.def.bpm; tm.passo++; }
      return tm.def.total * 60 / tm.def.bpm;
    },
    temas: () => Object.keys(TEMAS),
    // v0.21.4: vinheta (nivel, vitoria). Devolve false com a música desligada (aí o jogo toca o efeito).
    vinheta(nome) {
      const vi = VINHETAS[nome];
      if (!vi || !criar() || !liberado || ctx.state !== 'running' || !musLigada()) return false;
      const t = ctx.currentTime + 0.02;
      if (tema) { tema.g.gain.setTargetAtTime(0.15, t, 0.1); tema.g.gain.setTargetAtTime(NIVEL_TEMA, t + vi.dur, 0.6); }
      destinoMus = musica;
      try { vi.f(t); } catch (e) { /* sem som */ } finally { destinoMus = null; }
      ultimo = performance.now();
      return true;
    },
    // nível de cada camada do ambiente agora (para os testes)
    camadas: () => (amb ? Object.fromEntries(Object.entries(amb.camadas).map(([k, v]) => [k, +v.g.gain.value.toFixed(4)])) : null),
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
    contouAgora: () => performance.now() - ultimaFalha < 300,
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
