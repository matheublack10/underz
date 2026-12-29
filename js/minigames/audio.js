/* UNDERZ — áudio sintetizado (WebAudio). Nenhum arquivo de som externo:
 * efeitos de interface, bateria eletrônica e baixo para o minigame de show,
 * beat de batalha e sons de impacto do confronto.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  let ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('underz.mute') === '1'; } catch (e) { /* sem storage */ }

  const A = {
    get ctx() { return ctx; },
    init() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
      const AC = G.AudioContext || G.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
      return ctx;
    },
    get muted() { return muted; },
    setMuted(v) {
      muted = !!v;
      try { localStorage.setItem('underz.mute', muted ? '1' : '0'); } catch (e) { /* ok */ }
      if (master) master.gain.value = muted ? 0 : 0.55;
    },
    now() { return ctx ? ctx.currentTime : 0; },
    tone(f, dur = 0.12, type = 'square', vol = 0.15, when = 0, slide = 0) {
      if (!A.init() || muted) return;
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur = 0.1, vol = 0.2, hp = 3000, when = 0) {
      if (!A.init() || muted) return;
      const t = ctx.currentTime + when;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
    },
    kick(when = 0, vol = 0.9) {
      if (!A.init() || muted) return;
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    },
    snare(when = 0, vol = 0.35) { A.noise(0.16, vol, 1400, when); A.tone(190, 0.08, 'triangle', vol * 0.5, when); },
    hat(when = 0, vol = 0.09) { A.noise(0.04, vol, 7000, when); },
    bass(f, when = 0, dur = 0.25, vol = 0.22) { A.tone(f, dur, 'sawtooth', vol, when, 0.98); },
    sfx(name) {
      switch (name) {
        case 'click': A.tone(520, 0.04, 'square', 0.05); break;
        case 'open': A.tone(330, 0.07, 'triangle', 0.09); A.tone(495, 0.08, 'triangle', 0.08, 0.05); break;
        case 'good': A.tone(523, 0.09, 'square', 0.08); A.tone(659, 0.09, 'square', 0.08, 0.08); A.tone(784, 0.16, 'square', 0.08, 0.16); break;
        case 'bad': A.tone(220, 0.2, 'sawtooth', 0.1, 0, 0.6); break;
        case 'cash': A.tone(1318, 0.05, 'square', 0.06); A.tone(1760, 0.12, 'square', 0.06, 0.05); A.noise(0.05, 0.05, 5000, 0.02); break;
        case 'day': A.tone(392, 0.06, 'triangle', 0.08); A.tone(587, 0.1, 'triangle', 0.07, 0.06); break;
        case 'event': A.tone(880, 0.06, 'square', 0.07); A.tone(660, 0.06, 'square', 0.07, 0.07); A.tone(880, 0.12, 'square', 0.07, 0.14); break;
        case 'hit': A.noise(0.08, 0.35, 900); A.tone(110, 0.1, 'square', 0.15, 0, 0.5); break;
        case 'whoosh': A.noise(0.18, 0.12, 2500); break;
        case 'perfect': A.tone(1046, 0.05, 'square', 0.05); break;
        case 'miss': A.tone(160, 0.08, 'sawtooth', 0.06); break;
        case 'crowd': for (let i = 0; i < 6; i++) A.noise(0.5, 0.05, 800 + i * 300, i * 0.05); break;
        default: break;
      }
    },
    /** bateria em loop: devolve controlador com stop() e o relógio do compasso */
    beat(bpm, style, startDelay = 0.4) {
      if (!A.init()) return { stop() {}, t0: 0, spb: 60 / bpm };
      const spb = 60 / bpm, step = spb / 4;
      const t0 = ctx.currentTime + startDelay;
      const roots = { boombap: [55, 55, 49, 52], trap: [49, 49, 46, 44], drill: [46, 46, 49, 44], melodico: [55, 62, 52, 49], funkrap: [58, 58, 52, 55], experimental: [41, 49, 55, 46] }[style] || [55, 55, 49, 52];
      let next = 0, alive = true;
      const kickPat = style === 'trap' || style === 'drill' ? [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0] : style === 'funkrap' ? [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0] : [1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0];
      const snPat = style === 'drill' ? [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
      const fast = style === 'trap' || style === 'drill';
      const timer = setInterval(() => {
        if (!alive || muted) return;
        while (t0 + next * step < ctx.currentTime + 0.2) {
          const t = t0 + next * step - ctx.currentTime;
          const s = next % 16, bar = Math.floor(next / 16) % 4;
          if (t >= -0.01) {
            if (kickPat[s]) A.kick(Math.max(0, t));
            if (snPat[s]) A.snare(Math.max(0, t));
            if (fast || s % 2 === 0) A.hat(Math.max(0, t), s % 4 === 0 ? 0.1 : 0.05);
            if (s === 0 || s === 10) A.bass(roots[bar], Math.max(0, t), step * 5);
          }
          next++;
        }
      }, 50);
      return { stop() { alive = false; clearInterval(timer); }, t0, spb };
    },
  };
  UZ.Audio = A;
})(typeof window !== 'undefined' ? window : globalThis);
