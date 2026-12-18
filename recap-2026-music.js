// recap-2026-music.js — shared by recap-2026.html (the film) and recap-2026-print.html (Slice, then print).
// Synthesized live with the Web Audio API: no audio files, nothing licensed.
// ---- music: a small generative sequencer, synthesized live in the browser (no audio files, nothing licensed).
// Two presets on a 16th-note grid with a look-ahead scheduler. Starts on the first tap; T or the ♫ menu switches tracks.
window.RecapMusic = (() => {
  let ctx = null, out = null, comp = null, noiseBuf = null, bus = null, timer = null;
  let muted = false, idx = 0, step = 0, next = 0, STEP = 0.125;
  const KEY = 'recap2026:track';
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // -- building blocks
  function amp(t, a, d, peak, hold = 0) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
    return g;
  }
  function filt(type, f, q = 0.7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  // one oscillator → filter → envelope. p: { f, type, a, d, hold, peak, cut, cutTo, q, ftype, glide, glideT }
  function tone(dst, t, p) {
    const a = p.a || 0.005, d = p.d || 0.2, hold = p.hold || 0;
    const o = ctx.createOscillator(), f = filt(p.ftype || 'lowpass', p.cut || 4000, p.q), g = amp(t, a, d, p.peak || 0.05, hold);
    o.type = p.type || 'sine'; o.frequency.setValueAtTime(p.f, t);
    if (p.glide) o.frequency.exponentialRampToValueAtTime(p.glide, t + (p.glideT || 0.05));
    if (p.cutTo) { f.frequency.setValueAtTime(p.cut, t); f.frequency.exponentialRampToValueAtTime(p.cutTo, t + a + hold + d); }
    o.connect(f); f.connect(g); g.connect(dst); o.start(t); o.stop(t + a + hold + d + 0.05);
  }
  // white noise → filter (→ optional lowpass) → envelope. p: { d, peak, ftype, cut, q, a, lp }
  function hiss(dst, t, p) {
    const a = p.a || 0.001, s = ctx.createBufferSource(), f = filt(p.ftype || 'highpass', p.cut || 6000, p.q), g = amp(t, a, p.d, p.peak);
    s.buffer = noiseBuf; s.connect(f);
    if (p.lp) { const l = filt('lowpass', p.lp); f.connect(l); l.connect(g); } else f.connect(g);
    g.connect(dst); s.start(t, Math.random() * 0.6, a + p.d + 0.05);
  }

  // -- instruments (everything kept under ~5 kHz: weight in the lows and low-mids)
  const kick = (d, t, peak) => { tone(d, t, { f: 150, glide: 46, glideT: 0.12, a: 0.002, d: 0.3, peak, cut: 1200 }); tone(d, t, { type: 'triangle', f: 1000, glide: 150, glideT: 0.02, a: 0.001, d: 0.02, peak: peak * 0.2 }); };
  // dark, short shop hat: band of noise around 3 kHz, nothing piercing on top
  const hat = (d, t, peak) => hiss(d, t, { ftype: 'bandpass', cut: 3000, q: 0.9, lp: 4500, d: 0.025, peak });
  const clap = (d, t, peak) => { [0, 0.011, 0.022].forEach(o => hiss(d, t + o, { ftype: 'bandpass', cut: 1050, q: 1.1, lp: 3000, d: 0.018, peak })); hiss(d, t + 0.03, { ftype: 'bandpass', cut: 1050, q: 1.1, lp: 3000, d: 0.17, peak: peak * 0.8 }); };
  // hammer on steel: low inharmonic partials (300–1500 Hz) with a quick decay, plus a dull strike
  const clank = (d, t, f, peak) => {
    [[1, 1, 0.16], [1.59, 0.7, 0.11], [2.14, 0.45, 0.08], [2.83, 0.3, 0.06]].forEach(([r, k, dec]) => tone(d, t, { f: f * r, a: 0.001, d: dec, peak: peak * k, cut: 3000 }));
    hiss(d, t, { ftype: 'bandpass', cut: 1200, q: 1, lp: 3000, d: 0.02, peak: peak * 0.8 });
  };
  // low hammer thud, layered with the kick on beat 1
  const thud = (d, t, peak) => { tone(d, t, { f: 95, glide: 55, glideT: 0.08, a: 0.001, d: 0.14, peak }); hiss(d, t, { ftype: 'lowpass', cut: 500, d: 0.05, peak: peak * 0.9 }); };
  // ratchet wrench: a run of short filtered clicks, a little uneven like a real pawl
  const ratchet = (d, t, n, gap, peak) => { for (let k = 0; k < n; k++) hiss(d, t + k * gap, { ftype: 'bandpass', cut: 2000 + (k % 2) * 300, q: 3, lp: 4000, d: 0.011, peak: peak * (k % 2 ? 0.7 : 1) }); };
  // air tool "psst": a gentle band-passed noise swell around 1–3 kHz
  const air = (d, t, dur, peak) => hiss(d, t, { ftype: 'bandpass', cut: 1700, q: 0.8, lp: 3200, a: 0.06, d: dur, peak });
  // drill / motor drone: a filtered low saw that swells in and out under the chords
  const drone = (d, t, m, dur, peak) => { tone(d, t, { type: 'sawtooth', f: hz(m), a: dur * 0.45, d: dur * 0.55, peak, cut: 320, q: 1.5 }); tone(d, t, { type: 'sawtooth', f: hz(m) * 1.004, a: dur * 0.5, d: dur * 0.5, peak: peak * 0.7, cut: 280 }); };

  // -- the presets. play(step, time, bus): one 16th note. bus.in = dry, bus.fx = dry + echo.
  const SHOP = { ch: [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]], root: [45, 41, 48, 43],     // Am F C G
    hookA: [4, -1, 2, -1, 3, -1, 2, 1, -1, 2, -1, 0, 1, -1, 2, -1], hookB: [4, -1, 2, -1, 3, -1, 4, -1, 5, -1, 4, -1, 2, -1, -1, -1],
    bass: { 2: 0, 6: 0, 7: 12, 10: 0, 14: 0, 15: 7 }, clank: [360, 400, 380, 330] };
  const CHILL = { ch: [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 55, 62]], arp: [0, 1, 2, 3, 2, 1, 2, 3] };   // Cmaj7 Am7 Fmaj7 G

  const TRACKS = [
    { name: 'Shop Floor', note: 'Upbeat · 116 BPM · hammers, ratchets and air tools', bpm: 116, echo: 0.75, play(s, t, b) {
      const bar = (s >> 4) % 4, i = s % 16, ch = SHOP.ch[bar], r = SHOP.root[bar], bn = SHOP.bass[i], k = (bar % 2 ? SHOP.hookB : SHOP.hookA)[i];
      if (i % 4 === 0) kick(b.in, t, 0.5);
      if (i === 0) thud(b.in, t, 0.16);
      if (i === 4 || i === 12) clap(b.in, t, 0.14);
      if (i % 4 === 2) hat(b.in, t, 0.035);
      if (i === 3 || i === 11 || (i === 6 && bar % 2)) clank(b.fx, t, SHOP.clank[bar] * (i === 11 ? 1.33 : 1), 0.045);
      if (bar === 3 && i === 12) ratchet(b.in, t, 8, STEP / 2, 0.05);
      if (bar === 2 && i === 0) air(b.fx, t, STEP * 5, 0.045);
      if (i === 0) drone(b.in, t, r, STEP * 16, 0.03);
      if (bn !== undefined) { tone(b.in, t, { type: 'sawtooth', f: hz(r + bn), d: 0.16, peak: 0.11, cut: 700, cutTo: 180, q: 2 }); tone(b.in, t, { f: hz(r), d: 0.16, peak: 0.08 }); }
      if (i === 0) ch.forEach(m => tone(b.fx, t, { type: 'triangle', f: hz(m), a: 0.01, d: 0.9, peak: 0.03, cut: 1800 }));
      if (i === 10) ch.forEach(m => tone(b.in, t, { type: 'sawtooth', f: hz(m), d: 0.12, peak: 0.014, cut: 1200, cutTo: 400 }));
      if (k >= 0 && s >= 32) { const m = ch[k % 3] + 12 * Math.floor(k / 3); tone(b.fx, t, { type: 'triangle', f: hz(m), d: 0.24, peak: 0.055, cut: 2200 }); tone(b.fx, t, { type: 'square', f: hz(m), d: 0.16, peak: 0.016, cut: 2000, cutTo: 500 }); }
    } },
    { name: 'Chill Layers', note: 'Calm · 92 BPM · soft pads and a slow arpeggio', bpm: 92, echo: 1.5, play(s, t, b) {
      if (s % 2) return;
      const e = s / 2, chord = CHILL.ch[Math.floor(e / 16) % 4];
      if (e % 16 === 0) chord.forEach((m, i) => { tone(b.fx, t, { type: 'sawtooth', f: hz(m), a: 1.4, d: STEP * 32 - 1.2, peak: 0.035, cut: 900 }); tone(b.fx, t, { f: hz(m - 12 * (i === 0)), a: 1.2, d: STEP * 32 - 1, peak: 0.03, cut: 600 }); });
      tone(b.fx, t, { type: 'triangle', f: hz(chord[CHILL.arp[e % 8]] + 12), a: 0.01, d: 0.45, peak: e % 2 ? 0.05 : 0.08, cut: 3200 });
      if (e % 4 === 0 && e >= 16) kick(b.in, t, 0.5);
    } },
  ];
  try { idx = Math.max(0, TRACKS.findIndex(x => x.name === localStorage.getItem(KEY))); } catch (e) {}

  // -- one bus per track (dry + echo), so switching can crossfade
  function makeBus(tr) {
    const b = { g: ctx.createGain(), in: ctx.createGain(), fx: ctx.createGain() };
    const dly = ctx.createDelay(2), fb = ctx.createGain(), wet = filt('lowpass', 2400), ret = ctx.createGain();
    dly.delayTime.value = 60 / tr.bpm * tr.echo; fb.gain.value = 0.3; ret.gain.value = 0.5;
    b.fx.connect(b.in); b.fx.connect(dly); dly.connect(wet); wet.connect(fb); fb.connect(dly); wet.connect(ret); ret.connect(b.g);
    b.in.connect(b.g); b.g.connect(comp);
    b.nodes = [b.g, b.in, b.fx, dly, fb, wet, ret];
    return b;
  }
  function load(i) {
    const old = bus, now = ctx.currentTime;
    if (old) {
      old.g.gain.cancelScheduledValues(now); old.g.gain.setValueAtTime(old.g.gain.value, now); old.g.gain.linearRampToValueAtTime(0, now + 0.6);
      setTimeout(() => old.nodes.forEach(n => n.disconnect()), 1000);
    }
    bus = makeBus(TRACKS[i]); bus.g.gain.setValueAtTime(0, now); bus.g.gain.linearRampToValueAtTime(1, now + (old ? 0.5 : 0.05));
    STEP = 60 / TRACKS[i].bpm / 4; step = 0; next = now + 0.06;
  }
  function schedule() {
    if (next < ctx.currentTime - 0.05) { const skip = Math.ceil((ctx.currentTime - next) / STEP); step += skip; next += skip * STEP; }   // tab slept: skip ahead, don't pile up notes
    while (next < ctx.currentTime + 0.12) { TRACKS[idx].play(step, next, bus); step++; next += STEP; }
  }
  function start(level = 0.9) {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = 0;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
      const ceil = ctx.createWaveShaper(), curve = new Float32Array(1025);   // safety ceiling: linear below 0.7, soft knee to 0.98, never clips
      for (let k = 0; k < curve.length; k++) { const x = k / 512 - 1, ax = Math.abs(x); curve[k] = ax < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((ax - 0.7) / 0.28)); }
      ceil.curve = curve; ceil.oversample = '2x';
      comp.connect(out); out.connect(ceil); ceil.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0); for (let k = 0; k < nd.length; k++) nd[k] = Math.random() * 2 - 1;
      load(idx); timer = setInterval(schedule, 25);
    }
    if (ctx.state === 'suspended') ctx.resume();
    fade(muted ? 0 : level, 1.5);
  }
  function setTrack(i) {
    idx = (i + TRACKS.length) % TRACKS.length;
    try { localStorage.setItem(KEY, TRACKS[idx].name); } catch (e) {}
    if (ctx) load(idx);
    return idx;
  }
  function fade(v, s) { if (!ctx) return; const g = out.gain; g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(g.value, ctx.currentTime); g.linearRampToValueAtTime(v, ctx.currentTime + s); }
  function toggle() { muted = !muted; if (!ctx && !muted) start(); else fade(muted ? 0 : 0.9, 0.4); return muted; }
  return { start, toggle, fade, setTrack, tracks: TRACKS.map(x => ({ name: x.name, note: x.note })), get track() { return idx; }, get muted() { return muted; },
    // for sound effects (the print page's stepper buzz): null until start() ran
    get ctx() { return ctx; }, get dest() { return comp; } };
})();
