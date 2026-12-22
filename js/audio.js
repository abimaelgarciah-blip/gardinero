/* Mano Verde · sonido generado en vivo (sin archivos). */
(function () {
  'use strict';
  let ac = null, maestro, musica, ruido, motor = null, sigNota = 0, compas = 0, sigPajaro = 0;
  const A = MV.audio = {};
  const aj = () => MV.p ? MV.p.ajustes : { sonido: true, musica: true };

  A.iniciar = function () { // sólo tras un gesto de la persona
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      maestro = ac.createGain(); maestro.gain.value = 0.5; maestro.connect(ac.destination);
      musica = ac.createGain(); musica.gain.value = 0.3;
      const eco = ac.createDelay(1), re = ac.createGain(); eco.delayTime.value = 0.42; re.gain.value = 0.32;
      musica.connect(maestro); musica.connect(eco); eco.connect(re); re.connect(eco); re.connect(maestro);
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ruido = b;
    } catch (e) { ac = null; }
  };
  function nota(f, t, dur, tipo, vol, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || maestro); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function soplo(t, dur, f, vol, q) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(maestro); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const ultimo = {};
  A.fx = function (n) {
    if (!ac || !aj().sonido) return;
    const t = ac.currentTime; if (ultimo[n] && t - ultimo[n] < 0.045) return; ultimo[n] = t;
    const r = 0.94 + Math.random() * 0.12;
    if (n === 'corte') soplo(t, 0.07, 3200 * r, 0.1, 1.5);
    if (n === 'hojas') soplo(t, 0.13, 1500 * r, 0.12, 0.8);
    if (n === 'tijera') { soplo(t, 0.05, 5200 * r, 0.24, 3); soplo(t + 0.06, 0.05, 3900 * r, 0.2, 3); }
    if (n === 'hacha') { nota(130 * r, t, 0.13, 'triangle', 0.5); soplo(t, 0.09, 900, 0.4, 1); }
    if (n === 'raiz') { nota(190 * r, t, 0.09, 'triangle', 0.32); soplo(t, 0.09, 700 * r, 0.26, 1); }
    if (n === 'pop') { const o = nota(300 * r, t, 0.13, 'sine', 0.35); o.frequency.exponentialRampToValueAtTime(760 * r, t + 0.09); }
    if (n === 'cae') { nota(70, t, 0.5, 'triangle', 0.7); soplo(t, 0.45, 320, 0.55, 0.7); }
    if (n === 'agua') soplo(t, 0.22, 2300 * r, 0.06, 0.7);
    if (n === 'moneda') { nota(988, t, 0.09, 'square', 0.07); nota(1319, t + 0.07, 0.22, 'square', 0.07); }
    if (n === 'compra') [523, 659, 784].forEach((f, i) => nota(f, t + i * 0.07, 0.24, 'triangle', 0.26));
    if (n === 'listo') [659, 784, 988].forEach((f, i) => nota(f, t + i * 0.08, 0.3, 'triangle', 0.24));
    if (n === 'raro') [784, 988, 1175, 1568].forEach((f, i) => nota(f, t + i * 0.09, 0.5, 'sine', 0.24));
    if (n === 'final') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, t + i * 0.13, 0.5, 'triangle', 0.3));
    if (n === 'no') { nota(220, t, 0.12, 'triangle', 0.24); nota(175, t + 0.1, 0.17, 'triangle', 0.24); }
    if (n === 'clic') nota(620, t, 0.05, 'triangle', 0.16);
    if (n === 'paso') soplo(t, 0.05, 520 * r, 0.05, 1);
  };
  // Motor continuo de podadoras, motosierras y sopladoras. nivel 0 lo apaga.
  A.motor = function (tono, fuerza) {
    if (!ac) return;
    if (!aj().sonido) tono = 0;
    if (tono && !motor) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.0001;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(maestro); o.start(); o2.start(); motor = { o, o2, g };
    }
    if (motor) {
      const t = ac.currentTime;
      if (tono) { motor.o.frequency.setTargetAtTime(tono * (1 + fuerza * 0.35), t, 0.08); motor.o2.frequency.setTargetAtTime(tono * 0.502 * (1 + fuerza * 0.35), t, 0.08); }
      motor.g.gain.setTargetAtTime(tono ? 0.035 + fuerza * 0.04 : 0.0001, t, 0.09);
    }
  };
  const ESC = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
  const BAJO = [130.8, 98, 110, 87.3, 130.8, 98, 87.3, 98];
  A.tic = function (noche) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime;
    if (aj().musica && t > sigNota) {
      if (t - sigNota > 3) sigNota = t;
      const T0 = Math.max(t, sigNota) + 0.05, k = noche ? 0.75 : 1;
      if (compas % 8 === 0) { const b = BAJO[(compas / 8) % 8 | 0] * k; nota(b, T0, 3.6, 'sine', 0.42, musica); nota(b * 1.5, T0, 3.2, 'sine', 0.16, musica); nota(b * 2, T0, 3, 'triangle', 0.09, musica); }
      if (Math.random() < (compas % 2 ? 0.34 : 0.66)) { const f = ESC[Math.floor(Math.random() * ESC.length)] * k; nota(f, T0, 1.4, 'triangle', 0.2, musica); if (Math.random() < 0.2) nota(f * 1.5, T0 + 0.02, 1.1, 'sine', 0.1, musica); }
      compas++; sigNota = T0 + (noche ? 0.52 : 0.44);
    }
    if (aj().sonido && t > sigPajaro) {
      sigPajaro = t + 4 + Math.random() * 9;
      if (noche) { for (let i = 0; i < 5; i++) nota(4100, t + i * 0.09, 0.05, 'sine', 0.018); }
      else { const f = 2200 + Math.random() * 1400, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const o = nota(f, t + i * 0.14, 0.1, 'sine', 0.035); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.3), t + i * 0.14 + 0.07); } }
    }
  };
  A.pausa = function () { A.motor(0, 0); if (ac && ac.state === 'running') ac.suspend().catch(() => {}); };
  A.sigue = function () { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); };
})();
