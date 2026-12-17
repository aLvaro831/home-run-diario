// Sonido sintetizado con Web Audio: no hay grabaciones. Se incrusta tal cual en el juego.
// Cadena: efectos -> (seco + reverberación de estadio) -> compresor -> volumen. El público son docenas de voces con formantes, pregrabadas al abrir.
function crearSonido(activo, volumen) {
  const az = (a, b) => a + Math.random() * (b - a), elige = l => l[Math.floor(Math.random() * l.length)];
  const VOC = { a: [780, 1180, 2650], e: [520, 1850, 2550], o: [470, 830, 2450], u: [340, 720, 2300] };
  const S = {
    ctx: null, vivos: new Set(), bancos: {},
    /* ---- montaje ---- */
    monta(ctx) {
      const c = this.ctx = ctx; this.sal = c.createGain(); this.sal.gain.value = volumen();
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .22;
      this.mix = c.createGain(); this.mix.gain.value = .8; this.mix.connect(comp).connect(this.sal).connect(c.destination);
      this.eco = c.createConvolver(); this.eco.buffer = this.respuesta(c); const g = c.createGain(); g.gain.value = .55; this.eco.connect(g).connect(this.mix);
      this.ruido = this.bufer(c, 3, () => Math.random() * 2 - 1);
      let b = 0; this.pardo = this.bufer(c, 4, () => (b = (b + .06 * (Math.random() * 2 - 1)) / 1.006) * 5.5);
      const n = 512, k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = Math.tanh((i / n * 2 - 1) * 3.2); this.curva = k;
    },
    bufer(c, s, f, canales = 1) { const b = c.createBuffer(canales, Math.ceil(c.sampleRate * s), c.sampleRate); for (let k = 0; k < canales; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = f(i / c.sampleRate, k); } return b; },
    respuesta(c) { // eco de estadio: rebotes sueltos en las gradas y una cola que se oscurece
      const r = c.sampleRate, b = c.createBuffer(2, r * 2.4, r);
      for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / r, a = .55 * Math.exp(-t * 3.6) + .03; y += (Math.random() * 2 - 1 - y) * a; d[i] = y * Math.exp(-t * 2.7) * Math.min(1, t * 30) * .55; }
        for (const [t, g] of [[.071, .5], [.118, .42], [.187, .36], [.262, .26], [.39, .18]]) { const o = Math.floor((t + k * .009) * r); for (let i = 0; i < 260; i++) d[o + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / 60); } }
      return b;
    },
    abre() {
      if (!activo()) return this.calla();
      try {
        if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.monta(new C()); this.graba(); }
        this.sal.gain.value = volumen(); if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      } catch (e) { this.ctx = null; }
    },
    calla() { if (this.ctx) this.sal.gain.value = 0; },
    listo() { return activo() && this.ctx; },
    async graba() { // público: se calcula una vez, en segundo plano
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return; const r = this.ctx.sampleRate;
      const hacer = async (nombre, dur, f) => { try { const o = new O(2, Math.ceil(r * dur), r); f(o); const b = await o.startRendering(); let m = 0; for (let k = 0; k < 2; k++) for (const x of b.getChannelData(k)) m = Math.max(m, Math.abs(x)); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= .9 / (m || 1); } this.bancos[nombre] = b; } catch (e) { /* sin público */ } };
      await hacer('uy', 2.2, o => this.voces(o, 46, { dur: 1.5, vocal: 'ou', f: [150, 330], sube: 1.16, baja: .78, entra: .22, hiss: .12 }));
      await hacer('ovacion', 6, o => { this.voces(o, 70, { dur: 5.2, vocal: 'ae', f: [190, 470], sube: 1.22, baja: .86, entra: .55, hiss: .3 }); this.palmas(o, 900, .5, 5.8, .5); this.silbidos(o, 5); });
      await hacer('aplauso', 4, o => { this.palmas(o, 620, 0, 3.8, 1); this.voces(o, 12, { dur: 1.6, vocal: 'ea', f: [190, 400], sube: 1.15, baja: .85, entra: .9, hiss: 0 }); });
      await hacer('murmullo', 9, o => this.charla(o, 34, 9)); if (this.bancos.murmullo) this.costura(this.bancos.murmullo, 1);
      if (this.quiereAmbiente) this.ambiente(true);
    },
    formantes(o, vocal, sal) { const e = o.createGain(); VOC[vocal].forEach((f, i) => { const b = o.createBiquadFilter(), g = o.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = [5, 7, 8][i]; g.gain.value = [1, .6, .28][i]; e.connect(b).connect(g).connect(sal); }); return e; },
    voces(o, n, q) { // grito colectivo: cada voz con su tono, su entrada y su vibrato
      const juego = [...q.vocal].flatMap(v => [-.7, 0, .7].map(p => { const s = o.createStereoPanner ? o.createStereoPanner() : o.createGain(); if (s.pan) s.pan.value = p; s.connect(o.destination); return this.formantes(o, v, s); }));
      for (let i = 0; i < n; i++) { const t = Math.random() ** 1.6 * q.entra, d = q.dur * az(.55, 1), f = az(...q.f) * elige([1, 1, .55]), w = o.createOscillator(), g = o.createGain(), v = o.createOscillator(), vg = o.createGain();
        w.type = 'sawtooth'; w.frequency.setValueAtTime(f * .88, t); w.frequency.linearRampToValueAtTime(f * q.sube * az(.94, 1.05), t + d * .18); w.frequency.linearRampToValueAtTime(f * az(.97, 1.08), t + d * .6); w.frequency.linearRampToValueAtTime(f * q.baja, t + d);
        v.frequency.value = az(4.5, 8); vg.gain.value = f * az(.008, .03); v.connect(vg).connect(w.frequency);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(az(.4, 1), t + az(.05, .16)); g.gain.linearRampToValueAtTime(az(.3, .8), t + d * .55); g.gain.linearRampToValueAtTime(0, t + d);
        w.connect(g).connect(elige(juego)); w.start(t); v.start(t); w.stop(t + d); v.stop(t + d); }
      if (q.hiss) { const s = o.createBufferSource(), b = o.createBiquadFilter(), g = o.createGain(); s.buffer = this.ruido; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .5; g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(q.hiss * 3, q.entra + .2); g.gain.linearRampToValueAtTime(0, q.dur); s.connect(b).connect(g).connect(o.destination); s.start(0); s.stop(q.dur); }
    },
    palmas(o, n, t0, t1, vol) {
      const r = o.sampleRate, b = o.createBuffer(2, Math.ceil(r * t1), r), L = b.getChannelData(0), R = b.getChannelData(1), gente = Array.from({ length: 40 }, () => ({ f: az(850, 2300), p: Math.random(), v: az(.25, 1) ** 2 }));
      for (let i = 0; i < n; i++) { const u = Math.random(), t = t0 + (t1 - t0) * (u < .5 ? u * .9 : .45 + (u - .5) * 1.1), g = gente[i % 40], a = g.v * Math.max(0, 1 - Math.max(0, t - t0) / (t1 - t0)) ** .7, k = Math.floor(t * r), w = 6.283 * g.f / r; for (let j = 0; j < r * .03 && k + j < L.length; j++) { const x = (Math.random() * 2 - 1) * Math.exp(-j / r / .0055) * (.4 + Math.cos(w * j)) * a; L[k + j] += x * (1 - g.p * .8); R[k + j] += x * (.2 + g.p * .8); } }
      const s = o.createBufferSource(), v = o.createGain(); s.buffer = b; v.gain.value = vol * .8; s.connect(v).connect(o.destination); s.start(0);
    },
    silbidos(o, n) { for (let i = 0; i < n; i++) { const t = az(.5, 3.4), f = az(1700, 2500), w = o.createOscillator(), g = o.createGain(); w.frequency.setValueAtTime(f, t); w.frequency.linearRampToValueAtTime(f * 1.35, t + .16); w.frequency.linearRampToValueAtTime(f * .9, t + .42); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .04); g.gain.linearRampToValueAtTime(0, t + .45); w.connect(g).connect(o.destination); w.start(t); w.stop(t + .5); } },
    charla(o, n, dur) { // murmullo: voces que hablan por sílabas, filtradas por la distancia
      const lp = o.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(o.destination); const juego = ['a', 'e', 'o', 'u', 'a'].map(v => this.formantes(o, v, lp));
      for (let i = 0; i < n; i++) { const f = az(95, 235), w = o.createOscillator(), g = o.createGain(); w.type = 'sawtooth'; g.gain.setValueAtTime(0, 0); let t = az(0, .6); while (t < dur - .3) { const l = az(.09, .24), a = Math.random() < .22 ? 0 : az(.2, 1); w.frequency.setValueAtTime(f * az(.88, 1.2), t); g.gain.linearRampToValueAtTime(a, t + l * .3); g.gain.linearRampToValueAtTime(a * .2, t + l); t += l + (Math.random() < .1 ? az(.2, .8) : 0); } w.connect(g).connect(elige(juego)); w.start(0); w.stop(dur); }
      const s = o.createBufferSource(), b = o.createBiquadFilter(), g = o.createGain(); s.buffer = this.pardo; s.loop = true; b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = .4; g.gain.value = .35; s.connect(b).connect(g).connect(lp); s.start(0);
    },
    costura(b, s) { const n = Math.floor(s * b.sampleRate); for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k), N = d.length; for (let i = 0; i < n; i++) { const u = i / n; d[i] = d[i] * Math.sqrt(u) + d[N - n + i] * Math.sqrt(1 - u); } } b.fin = b.duration - s; },

    /* ---- piezas ---- */
    salida(eco = .3, escena = true, pan = 0) { // bus de un efecto; los de escena se cortan al saltar la animación
      const c = this.ctx, g = c.createGain(); let u = g; if (pan && c.createStereoPanner) { u = c.createStereoPanner(); u.pan.value = pan; g.connect(u); } u.connect(this.mix); if (eco) { const e = c.createGain(); e.gain.value = eco; u.connect(e).connect(this.eco); } if (escena) { this.vivos.add(g); if (this.vivos.size > 40) this.vivos.delete(this.vivos.values().next().value); } return g;
    },
    env(g, t, a, v, d) { g.setValueAtTime(.0001, t); g.exponentialRampToValueAtTime(Math.max(v, .0002), t + a); g.exponentialRampToValueAtTime(.0001, t + a + d); },
    tono(sal, f, t, d, v, { tipo = 'sine', f2, a = .004, det = 0 } = {}) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), i = c.currentTime + t; o.type = tipo; o.detune.value = det; o.frequency.setValueAtTime(f, i); if (f2) o.frequency.exponentialRampToValueAtTime(f2, i + a + d); this.env(g.gain, i, a, v, d); o.connect(g).connect(sal); o.start(i); o.stop(i + a + d + .05); return o; },
    soplo(sal, t, d, v, f, { f2, f3, q = .7, a = .004, tipo = 'bandpass', src = 'ruido', dist } = {}) {
      const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), i = c.currentTime + t; s.buffer = this[src]; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, i); if (f2) b.frequency.exponentialRampToValueAtTime(f2, i + (f3 ? (a + d) * .45 : a + d)); if (f3) b.frequency.exponentialRampToValueAtTime(f3, i + a + d);
      this.env(g.gain, i, a, v, d); s.connect(b); let u = b; if (dist) { const w = c.createWaveShaper(); w.curve = this.curva; b.connect(w); u = w; } u.connect(g).connect(sal); s.start(i, Math.random() * 2); s.stop(i + a + d + .05);
    },
    publico(n, v, t = 0, vel = 1) { const b = this.bancos[n]; if (!b) return this.soplo(this.salida(.4), t, 1.6, v * .25, 1100, { a: .3, q: .5 }); const s = this.ctx.createBufferSource(), g = this.salida(.35); s.buffer = b; s.playbackRate.value = vel; g.gain.value = v; s.connect(g); s.start(this.ctx.currentTime + t); },
    madera(sal, t, v, k = 1) { [[410, .07, 1], [985, .05, .9], [1730, .034, .8], [2640, .022, .6], [3900, .013, .4]].forEach(([f, d, a]) => this.tono(sal, f * k * az(.985, 1.015), t, d * 2.4, v * a * .5, { a: .0012 })); this.soplo(sal, t, .012, v * 1.5, 3600, { a: .0008, q: .5 }); this.soplo(sal, t, .05, v * .7, 1500, { a: .001, q: .6 }); },
    organo(sal, notas, t, d, v) { const c = this.ctx, tr = c.createGain(), l = c.createOscillator(), lg = c.createGain(), i = c.currentTime + t; tr.gain.value = .85; l.frequency.value = 6.6; lg.gain.value = .14; l.connect(lg).connect(tr.gain); tr.connect(sal); l.start(i); l.stop(i + d + .2); for (const f of notas) [[.5, .5], [1, 1], [1.498, .35], [2, .7], [3, .32], [4, .28], [6, .1], [8, .12]].forEach(([m, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, i); g.gain.linearRampToValueAtTime(a * v / notas.length, i + .012); g.gain.setValueAtTime(a * v / notas.length, i + d); g.gain.linearRampToValueAtTime(0, i + d + .05); o.connect(g).connect(tr); o.start(i); o.stop(i + d + .08); }); this.soplo(sal, t, .01, v * .1, 2500); },
    metales(sal, notas, t, d, v) { const c = this.ctx, b = c.createBiquadFilter(), g = c.createGain(), i = c.currentTime + t; b.type = 'lowpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(380, i); b.frequency.exponentialRampToValueAtTime(3300, i + .07); b.frequency.exponentialRampToValueAtTime(1300, i + d); g.gain.setValueAtTime(0, i); g.gain.linearRampToValueAtTime(v, i + .035); g.gain.linearRampToValueAtTime(v * .7, i + d * .6); g.gain.linearRampToValueAtTime(0, i + d + .12); b.connect(g).connect(sal); for (const f of notas) for (const x of [-7, 0, 8]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.detune.setValueAtTime(x - 45, i); o.detune.linearRampToValueAtTime(x, i + .05); o.frequency.value = f; og.gain.value = .34 / notas.length; o.connect(og).connect(b); o.start(i); o.stop(i + d + .15); } },
    campana(sal, f, t, d, v) { const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(), i = c.currentTime + t; o.frequency.value = f; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, i); mg.gain.exponentialRampToValueAtTime(f * .02, i + d * .6); m.connect(mg).connect(o.frequency); this.env(g.gain, i, .003, v, d); o.connect(g).connect(sal); o.start(i); m.start(i); o.stop(i + d + .05); m.stop(i + d + .05); },
    restos(sal, t, d, n, v, f0, f1, tam = .02) { for (let i = 0; i < n; i++) { const u = Math.random() ** 1.7; this.soplo(sal, t + u * d, az(.4, 1.6) * tam, v * az(.2, 1) * (1 - u * .8), az(f0, f1), { q: 2.5, a: .001 }); } },
    estruendo(sal, t, v, d, brillo) { this.tono(sal, 92, t, d * .8, v, { f2: 27, a: .003 }); this.tono(sal, 150, t, .16, v * .7, { f2: 48, tipo: 'triangle', a: .001 }); this.soplo(sal, t, d, v * .75, brillo, { f2: 110, tipo: 'lowpass', q: .6, a: .002, dist: true }); this.soplo(sal, t + .05, d * 1.7, v * .9, 190, { f2: 60, tipo: 'lowpass', q: .5, a: .12, src: 'pardo' }); },

    /* ---- interfaz ---- */
    mal() { if (!this.listo()) return; const s = this.salida(.1, false); [[196, 0], [147, .11]].forEach(([f, t]) => { this.tono(s, f, t, .2, .34, { a: .002 }); this.tono(s, f * 3.9, t, .05, .1, { a: .001 }); }); },
    tic() { if (!this.listo()) return; const s = this.salida(.12, false); this.n = (this.n || 0) + 1; const k = this.n % 2 ? 1 : .8; this.tono(s, 1250 * k, 0, .045, .34, { a: .0008 }); this.tono(s, 2110 * k, 0, .025, .16, { a: .0008 }); this.tono(s, 64, 0, .16, .5, { f2: 44 }); this.tono(s, 58, .19, .15, .34, { f2: 40 }); },
    inicio() { if (!this.listo()) return; const s = this.salida(.35, false); [[392], [523.3], [659.3], [523.3, 659.3], [587.3, 784]].forEach((n, i) => this.organo(s, n, [0, .13, .26, .39, .56][i], [.1, .1, .1, .13, .42][i], .34)); },
    fin() { if (!this.listo()) return; const s = this.salida(.35, false); [[233, 0, .26], [220, .3, .26], [207.7, .6, .26], [196, .9, .8]].forEach(([f, t, d]) => this.metales(s, [f, f / 2], t, d, .34)); this.publico('uy', .4); },
    ambiente(si) { // grada de fondo durante el turno
      this.quiereAmbiente = si; const c = this.ctx; if (this.fondo) { const f = this.fondo; this.fondo = null; f.g.gain.setTargetAtTime(0, c.currentTime, .25); f.s.stop(c.currentTime + 1.5); }
      const b = this.bancos.murmullo; if (!si || !this.listo() || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = b.fin; g.gain.value = 0; g.gain.setTargetAtTime(.13, c.currentTime, .6); s.connect(g).connect(this.mix); s.start(); this.fondo = { s, g };
    },

    /* ---- bateo ---- */
    para() { if (!this.ctx) return; const t = this.ctx.currentTime; for (const g of this.vivos) { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .05); } catch (e) { /* ya no suena */ } } this.vivos.clear(); this.fuego = null; },
    carga() { if (!this.listo()) return; const s = this.salida(.4); this.tono(s, 44, 0, 3, .5, { f2: 62, a: .9 }); [110, 110.7, 164.8, 220.9].forEach(f => this.tono(s, f, 0, 2.6, .07, { tipo: 'sawtooth', f2: f * 1.5, a: 1.1 })); this.soplo(s, 0, 2.6, .14, 300, { f2: 3800, a: 1.6, q: 1.2 }); },
    lento(r) { // el tiempo se frena: silbido del bate, latidos y un grave que se hunde
      if (!this.listo()) return; const s = this.salida(.35), d = [1.1, 1.25, 1.4, 1.65, 2.2][r];
      this.soplo(s, 0, d, .3 + r * .03, 170, { f2: 520, f3: 1300, a: d * .75, q: 1.6 }); this.tono(s, 130, 0, d, .3, { f2: 36, a: .05 });
      for (let t = .12; t < d; t += .48) { this.tono(s, 62, t, .17, .7, { f2: 40 }); this.tono(s, 54, t + .17, .14, .45, { f2: 36 }); }
    },
    bate(r) {
      if (!this.listo()) return; const s = this.salida(.42 + r * .05), v = 1.9;
      this.madera(s, 0, v, 1 - r * .035); this.madera(s, .0035, v * .5, .83); // chasquido de la madera
      this.tono(s, 172, 0, .13, v * .6, { f2: 62, a: .001 }); this.tono(s, 78, .004, .5 + r * .2, .5 + r * .1, { f2: 30 }); if (r > 1) this.soplo(s, 0, .35 + r * .12, .3 + r * .08, 2600, { f2: 130, tipo: 'lowpass', dist: true });
      const w = this.salida(.3), t = .55; this.soplo(w, t, 1 + r * .1, .4, 380, { f2: 1900, f3: 260, a: .5, q: 1.3 }); // la bola pasa silbando
      this.publico(r ? 'uy' : 'aplauso', r ? .32 + r * .06 : .22, .35, r === 4 ? .9 : 1);
      if (r) this.arde(r, .4);
    },
    arde(r, t) { // fuego que acompaña a la pelota hasta que cae
      const c = this.ctx, s = this.salida(.15), i = c.currentTime + t, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      n.buffer = this.pardo; n.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(260, i); b.frequency.exponentialRampToValueAtTime(700 + r * 260, i + 1.6); const v = .07 + r * .03; g.gain.setValueAtTime(.0001, i); g.gain.exponentialRampToValueAtTime(v, i + .9); l.frequency.value = 11; lg.gain.value = v * .3; l.connect(lg).connect(g.gain); n.connect(b).connect(g).connect(s); n.start(i); l.start(i); n.stop(i + 16); l.stop(i + 16);
      this.restos(s, t + .2, 7, 24 + r * 14, .12, 1800, 5200, .012); if (r === 4) [220, 277.2, 329.6, 440].forEach((f, k) => this.tono(s, f, t + .6 + k * .3, 9, .045, { tipo: 'sawtooth', a: 3, f2: f * 1.5 })); this.fuego = s;
    },
    cohete() { if (!this.listo()) return; const s = this.salida(.6, true, az(-.7, .7)); this.estruendo(s, 0, .16, .5, 1500); this.restos(s, .18, .9, 16, .13, 2500, 6500, .012); },
    cristal() { if (!this.listo()) return; const s = this.salida(.5); this.soplo(s, 0, .35, .5, 5200, { tipo: 'highpass', a: .001 }); this.tono(s, 90, 0, .3, .5, { f2: 40 }); for (let i = 0; i < 40; i++) { const t = Math.random() ** 1.5 * 1.5, f = az(2100, 6800), v = .09 * (1 - t / 1.9); this.tono(s, f, t, az(.05, .3), v, { a: .001 }); this.tono(s, f * 1.483, t, az(.03, .16), v * .6, { a: .001 }); } },
    fanfarria(r, t) {
      const s = this.salida(.45), C = [261.6, 329.6, 392], F = [349.2, 440, 523.3], G = [392, 493.9, 587.3], C2 = [523.3, 659.3, 784];
      if (r === 1) { this.organo(s, [523.3, 659.3], t, .12, .3); this.organo(s, [659.3, 784], t + .16, .4, .32); }
      if (r === 2) { [[C, 0, .13], [F, .18, .13], [G, .36, .5]].forEach(([n, x, d]) => this.metales(s, n, t + x, d, .34)); }
      if (r === 3) { [[C, 0, .12], [C, .16, .12], [F, .32, .22], [G, .6, .22], [C2, .9, 1.1]].forEach(([n, x, d]) => this.metales(s, [n[0] / 2, ...n], t + x, d, .4)); [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.campana(s, f, t + .9 + i * .08, 1.4, .07)); }
      if (r === 4) { [[C, 0, .16], [C, .2, .1], [C, .34, .1], [F, .48, .4], [[311.1, 392, 466.2], .95, .4], [G, 1.42, .4], [C2, 1.9, 2.4]].forEach(([n, x, d]) => this.metales(s, [n[0] / 2, ...n], t + x, d, .44)); for (let i = 0; i < 14; i++) this.campana(s, [1046.5, 1318.5, 1568, 2093, 2637][i % 5], t + 1.9 + i * .13, 1.6, .06); this.tono(s, 65.4, t + 1.9, 2.6, .4); }
    },
    cae(r) {
      if (!this.listo()) return; if (this.fuego) { this.fuego.gain.setTargetAtTime(0, this.ctx.currentTime, .12); this.fuego = null; }
      const s = this.salida(.3 + r * .08);
      if (r === 0) { for (const [t, v] of [[0, 1], [.72, .45], [1.17, .22]]) { this.tono(s, 118, t, .11, .6 * v, { f2: 52, a: .002 }); this.soplo(s, t, .09, .5 * v, 700, { f2: 260, a: .002, tipo: 'lowpass' }); this.soplo(s, t + .01, .12, .1 * v, 3400, { a: .01 }); } this.publico('aplauso', .4, .1); return; }
      if (r === 1) {
        this.estruendo(s, 0, .6, .5, 1900); [523, 811, 1307, 1890].forEach(f => this.tono(s, f * az(.97, 1.03), 0, .35, .09, { a: .001 })); this.restos(s, .1, .9, 20, .25, 900, 3600);
        [[-.5, .35, 1], [.55, .8, 1.19]].forEach(([p, t, k]) => { const a = this.salida(.6, true, p); for (let i = 0; i < 6; i++) { this.tono(a, (i % 2 ? 690 : 930) * k, t + i * .34, .28, .07, { tipo: 'square', a: .01 }); this.tono(a, (i % 2 ? 694 : 935) * k, t + i * .34, .28, .05, { tipo: 'sawtooth', a: .01 }); } }); // alarmas
      }
      if (r === 2) { this.estruendo(s, 0, .95, 1.3, 4200); this.soplo(s, 0, .06, .8, 2800, { a: .001 }); this.restos(s, .15, 1.9, 46, .34, 500, 3200, .03); }
      if (r === 3) { this.estruendo(s, 0, .8, 1, 1200); this.soplo(s, .02, 2.3, .6, 700, { f2: 3400, f3: 900, a: .12, q: .45 }); this.soplo(s, .7, 2.4, .34, 2600, { f2: 900, a: .6, q: .4 }); for (let i = 0; i < 34; i++) { const f = az(500, 1700); this.tono(s, f, .5 + Math.random() * 2, .05, .06, { f2: f * az(1.4, 2.1), a: .004 }); } }
      if (r === 4) { this.estruendo(s, 0, 1, 2.6, 2400); this.tono(s, 70, 0, 3, .8, { f2: 19 }); this.restos(s, .3, 2.6, 40, .2, 300, 1800, .04); }
      this.publico('ovacion', .3 + r * .13, r === 4 ? .9 : .15, r === 4 ? .94 : 1); this.fanfarria(r, [0, .5, .5, .7, 1][r]);
    }
  };
  return S;
}
