import { WATERS } from "./data.js";
import { S, G } from "./state.js";
import { R, clamp, pick } from "./util.js";

/* ---------- Sound ---------- */
// One tune per water: chords as [bass offset, intervals] from the key (midi), a lead voice, a five-note melody scale and its night sounds.
const TUNES = [
  {
    bpm: 63,
    key: 50,
    lead: "felt",
    scale: [0, 2, 4, 7, 9],
    life: "crickets",
    prog: [
      [0, [0, 4, 7, 11, 14]],
      [-3, [0, 3, 7, 10, 14]],
      [-7, [0, 4, 7, 11, 14]],
      [-5, [0, 5, 7, 14]],
      [0, [0, 4, 7, 11, 14]],
      [-8, [0, 3, 7, 10]],
      [-7, [0, 4, 7, 11]],
      [-5, [0, 5, 7, 12]],
    ],
  },
  {
    bpm: 58,
    key: 52,
    lead: "kalimba",
    scale: [0, 3, 5, 7, 10],
    life: "frogs",
    prog: [
      [0, [0, 3, 7, 10, 14]],
      [5, [0, 4, 7, 10]],
      [0, [0, 3, 7, 10, 14]],
      [-2, [0, 4, 7, 11]],
      [-4, [0, 4, 7, 11]],
      [-2, [0, 4, 7, 14]],
      [0, [0, 3, 7, 10, 14]],
      [0, [0, 5, 7, 10]],
    ],
  },
  {
    bpm: 54,
    key: 48,
    lead: "bell",
    scale: [0, 2, 4, 7, 11],
    life: "owl",
    prog: [
      [0, [0, 4, 7, 11, 14]],
      [2, [0, 4, 7, 9]],
      [0, [0, 4, 7, 11, 14]],
      [-3, [0, 3, 7, 10, 14]],
      [-8, [0, 3, 7, 10]],
      [-7, [0, 4, 7, 11, 18]],
      [-5, [0, 4, 7, 14]],
      [0, [0, 7, 11, 14]],
    ],
  },
  {
    bpm: 69,
    key: 53,
    lead: "guitar",
    scale: [0, 2, 4, 7, 9],
    life: "surf",
    prog: [
      [0, [0, 4, 7, 11, 14]],
      [-8, [0, 3, 7, 10]],
      [-3, [0, 3, 7, 10, 14]],
      [-7, [0, 4, 7, 11]],
      [2, [0, 3, 7, 10, 14]],
      [-5, [0, 5, 7, 10]],
      [0, [0, 4, 7, 11, 14]],
      [-7, [0, 4, 7, 11, 14]],
    ],
  },
  {
    bpm: 48,
    key: 48,
    lead: "glass",
    scale: [0, 3, 5, 7, 10],
    life: "whale",
    prog: [
      [0, [0, 3, 7, 10, 14]],
      [-4, [0, 4, 7, 11]],
      [-7, [0, 3, 7, 10, 14]],
      [-2, [0, 4, 7, 14]],
      [0, [0, 3, 7, 14]],
      [-4, [0, 4, 7, 11, 14]],
      [-9, [0, 4, 7, 11]],
      [-5, [0, 5, 7, 10]],
    ],
  },
  {
    bpm: 60,
    key: 49,
    lead: "kalimba",
    scale: [0, 2, 4, 7, 9],
    life: "crickets",
    prog: [
      [0, [0, 4, 7, 11, 14]],
      [-7, [0, 4, 7, 9, 14]],
      [-3, [0, 3, 7, 10]],
      [-5, [0, 5, 7, 14]],
      [-7, [0, 4, 7, 11, 14]],
      [-8, [0, 3, 7, 10]],
      [2, [0, 3, 7, 10, 14]],
      [-5, [0, 5, 7, 10]],
    ],
  },
  {
    bpm: 52,
    key: 50,
    lead: "felt",
    scale: [0, 2, 3, 7, 9],
    life: "bell",
    prog: [
      [0, [0, 3, 7, 10, 14]],
      [5, [0, 4, 7, 10]],
      [-2, [0, 4, 7, 11]],
      [0, [0, 3, 7, 9]],
      [-4, [0, 4, 7, 11]],
      [-2, [0, 4, 7, 14]],
      [-7, [0, 4, 7, 10]],
      [0, [0, 3, 7, 14]],
    ],
  },
  {
    bpm: 50,
    key: 48,
    lead: "bell",
    scale: [0, 2, 4, 6, 9],
    life: "whale",
    prog: [
      [0, [0, 4, 7, 11, 14]],
      [2, [0, 4, 7, 11]],
      [-3, [0, 3, 7, 10, 14]],
      [0, [0, 4, 7, 11, 18]],
      [-5, [0, 4, 7, 11, 14]],
      [-3, [0, 3, 7, 14]],
      [2, [0, 4, 7, 9]],
      [0, [0, 7, 11, 14]],
    ],
  },
];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const RHY = [
    [0, 3, 4, 8],
    [0, 2, 6, 8, 12],
    [4, 6, 8],
    [0, 6, 8, 11],
    [2, 4, 8, 10, 12],
    [0, 8, 11],
  ],
  ARP = [
    [0, -1, 2, -1, 3, -1, 2, 1],
    [0, 2, -1, 3, -1, 1, -1, 2],
    [0, -1, 1, 2, -1, 3, -1, -1],
    [-1, 1, -1, 2, -1, 3, -1, 2],
    [0, -1, -1, 2, -1, -1, 3, -1],
  ];
const A = {
  ctx: null,
  off: false,
  start() {
    if (this.ctx) {
      this.ctx.resume && this.ctx.resume().catch(() => {});
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try {
      this.build(new C());
    } catch (e) {
      this.ctx = null;
    }
  },
  build(c) {
    this.ctx = c;
    const G1 = (v, to) => {
        const g = c.createGain();
        g.gain.value = v;
        if (to) g.connect(to);
        return g;
      },
      LP = (f, to, q) => {
        const n = c.createBiquadFilter();
        n.type = "lowpass";
        n.frequency.value = f;
        n.Q.value = q || 0.3;
        if (to) n.connect(to);
        return n;
      };
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -12;
    lim.ratio.value = 5;
    lim.attack.value = 0.006;
    lim.release.value = 0.28;
    lim.connect(c.destination);
    this.out = G1(0, lim);
    // one shared hall, darkened so tails stay soft
    const len = (c.sampleRate * 2.8) | 0,
      ir = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      let y = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len,
          a = 0.55 - 0.47 * u;
        y += a * (Math.random() * 2 - 1 - y);
        d[i] = y * Math.pow(1 - u, 2.8) * Math.min(1, i / 500);
      }
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    this.rev.connect(G1(1.1, this.out));
    this.sfx = G1(0.5, this.out);
    this.sfx.connect(G1(0.16, this.rev));
    // music goes through a filter that closes as the hook goes deeper
    this.mus = G1(0, this.out);
    this.mus.connect(G1(0.42, this.rev));
    this.deep = LP(9000, this.mus);
    this.echo = c.createDelay(2);
    const fb = G1(0.34),
      el = LP(1700);
    this.echo.connect(el);
    el.connect(fb);
    fb.connect(this.echo);
    el.connect(G1(0.4, this.deep));
    this.amb = G1(1, this.out);
    this.life = G1(1, this.out);
    this.life.connect(G1(0.5, this.rev));
    const buf = (sec, f) => {
      const n = (c.sampleRate * sec) | 0,
        b = c.createBuffer(1, n, c.sampleRate),
        d = b.getChannelData(0);
      f(d, n);
      const x = c.sampleRate >> 2;
      for (let i = 0; i < x; i++) {
        const t = ((i / x) * Math.PI) / 2;
        d[i] = d[i] * Math.sin(t) + d[n - x + i] * Math.cos(t);
      }
      const o = c.createBuffer(1, n - x, c.sampleRate);
      o.getChannelData(0).set(d.subarray(0, n - x));
      return o;
    };
    const brown = buf(9, (d, n) => {
      let b = 0;
      for (let i = 0; i < n; i++) {
        b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = b * 3.2;
      }
    });
    const wave = (f, g, lf, dep) => {
      const s = c.createBufferSource();
      s.buffer = brown;
      s.loop = true;
      s.playbackRate.value = R(0.85, 1.1);
      const lp = LP(f),
        gg = G1(g, this.amb),
        o = c.createOscillator(),
        og = G1(dep, gg.gain);
      o.frequency.value = lf;
      o.connect(og);
      s.connect(lp);
      lp.connect(gg);
      s.start();
      o.start();
      return lp;
    };
    this.w1 = wave(480, 0.05, 0.083, 0.03);
    this.w2 = wave(230, 0.07, 0.049, 0.027);
    const white = buf(3, (d, n) => {
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }),
      rs = c.createBufferSource(),
      rf = c.createBiquadFilter();
    rs.buffer = white;
    rs.loop = true;
    rf.type = "bandpass";
    rf.frequency.value = 2400;
    rf.Q.value = 0.4;
    this.rain = G1(0, this.amb);
    rs.connect(rf);
    rf.connect(this.rain);
    rs.start();
    const pw = (h) =>
      c.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
    this.wv = {
      felt: pw([1, 0.34, 0.13, 0.06, 0.02]),
      guitar: pw([1, 0.52, 0.3, 0.14, 0.1, 0.05]),
      pad: pw([1, 0.42, 0.2, 0.13, 0.08, 0.05, 0.03]),
    };
    this.apply();
    this.scene(S.loc, true);
  },
  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(S.sound ? 0.95 : 0, t, 0.15);
    this.mus.gain.setTargetAtTime(S.music ? S.vol * 1.7 : 0, t, 0.3);
  },
  // start a water's tune on its own bus, letting the last one fade
  scene(i, now) {
    const c = this.ctx;
    if (!c || (this.seq && this.seq.i === i && !now)) return;
    const t = c.currentTime,
      old = this.bus;
    if (old) {
      old.gain.cancelScheduledValues(t);
      old.gain.setTargetAtTime(0, t, 0.45);
      setTimeout(() => {
        try {
          old.disconnect();
        } catch (e) {}
      }, 4000);
    }
    this.bus = c.createGain();
    this.bus.gain.value = 1;
    this.bus.connect(this.deep);
    this.lead = c.createGain();
    this.lead.gain.value = 1;
    this.lead.connect(this.bus);
    const es = c.createGain();
    es.gain.value = 0.5;
    this.lead.connect(es);
    es.connect(this.echo);
    const T = TUNES[i];
    this.echo.delayTime.setTargetAtTime(90 / T.bpm, t, 0.02);
    this.seq = {
      i,
      T,
      s: 0,
      next: t + (old ? 0.9 : 0.15),
      arp: pick(ARP),
      sec: 0,
      mot: null,
    };
    this.lifeT = t + R(3, 7);
  },
  env(g, t, a, v, d) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.00002, v * 0.0015), t + a + d);
  },
  osc(t, f, type, dest, end, det) {
    const o = this.ctx.createOscillator();
    typeof type === "string" ? (o.type = type) : o.setPeriodicWave(type);
    o.frequency.value = f;
    if (det) o.detune.value = det;
    o.connect(dest);
    o.start(t);
    o.stop(end);
    return o;
  },
  pan(v, to) {
    const c = this.ctx;
    if (!c.createStereoPanner) return to;
    const p = c.createStereoPanner();
    p.pan.value = v;
    p.connect(to);
    return p;
  },
  pluck(k, t, m, v, dest) {
    v *= { felt: 1, kalimba: 1.4, bell: 1.1, guitar: 1.3, glass: 0.62 }[k];
    const c = this.ctx,
      f = hz(m),
      g = c.createGain(),
      lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.3;
    lp.connect(g);
    g.connect(this.pan(clamp((m - 66) / 40 + R(-0.12, 0.12), -0.5, 0.5), dest));
    const one = (d, a, cut, to, typ) => {
      lp.frequency.setValueAtTime(cut, t);
      lp.frequency.exponentialRampToValueAtTime(to, t + d * 0.5);
      this.env(g, t, a, v, d);
      this.osc(t, f, typ, lp, t + a + d + 0.05);
    };
    const part = (r, gn, d) => {
      const h = c.createGain();
      h.connect(lp);
      this.env(h, t, 0.004, gn, d);
      this.osc(t, f * r, "sine", h, t + d + 0.05);
    };
    if (k === "felt") {
      one(3.2, 0.012, 700 + v * 7000, 420, this.wv.felt);
    } else if (k === "kalimba") {
      one(1.9, 0.004, 3200, 900, "sine");
      part(2.99, 0.22, 0.22);
    } else if (k === "bell") {
      one(3.6, 0.006, 5200, 2200, "sine");
      part(3.0, 0.16, 0.9);
      part(5.02, 0.05, 0.3);
    } else if (k === "guitar") {
      one(2.1, 0.005, 2300, 480, this.wv.guitar);
    } else {
      one(4.6, 0.16, 2400, 1100, "sine");
      this.osc(t, f, "sine", lp, t + 4.8, 7);
    }
  },
  chord(ch, q) {
    const T = q.T,
      fold = (m, lo) => {
        while (m < lo) m += 12;
        while (m >= lo + 12) m -= 12;
        return m;
      },
      r = T.key + ch[0];
    return {
      bass: fold(r, 36),
      pad: [...new Set(ch[1].map((i) => fold(r + i, 53)))].sort((a, b) => a - b),
      arp: [...new Set(ch[1].map((i) => fold(r + i, 62)))].sort((a, b) => a - b),
      pcs: ch[1].map((i) => (((r + i) % 12) + 12) % 12),
    };
  },
  pad(t, ns, dur, v) {
    const c = this.ctx,
      lp = c.createBiquadFilter(),
      g = c.createGain();
    lp.type = "lowpass";
    lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(420, t);
    lp.frequency.linearRampToValueAtTime(980, t + dur * 0.55);
    lp.frequency.linearRampToValueAtTime(460, t + dur + 1.6);
    lp.connect(g);
    g.connect(this.bus);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + dur * 0.38);
    g.gain.setValueAtTime(v, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t + dur + 1.9);
    const L = this.pan(-0.35, lp),
      Rt = this.pan(0.35, lp);
    ns.forEach((m, i) => {
      const p = i % 2 ? Rt : L;
      this.osc(t, hz(m), this.wv.pad, p, t + dur + 2, -5);
      this.osc(t, hz(m), this.wv.pad, p, t + dur + 2, 6);
    });
  },
  // a short phrase, kept for the section so it comes back and changes slightly
  motif() {
    const r = pick(RHY);
    let i = R(4, 8) | 0;
    return r.map((s) => {
      const n = [s, i, R(0.8, 1)];
      i = clamp(i + pick([-2, -1, -1, 1, 1, 2]), 2, 10);
      return n;
    });
  },
  tick8(q, t) {
    // one eighth note
    const T = q.T,
      e8 = 30 / T.bpm,
      st = q.s % 8,
      bar = ((q.s / 8) | 0) % 8,
      sec = q.sec;
    if (st === 0 && bar === 0) {
      q.mot = this.motif();
      q.motB = this.motif();
      q.arp = pick(ARP);
      q.plan =
        sec === 0
          ? [1, 0]
          : q.quiet
            ? pick([
                [1, 1],
                [0, 1],
              ])
            : pick([
                [1, 1],
                [0, 1],
                [1, 1],
                [1, 0],
                [0, 0],
              ]);
      q.quiet = !q.plan[0] && !q.plan[1];
      q.air = q.quiet ? 1.25 : q.plan[1] ? R(0.7, 0.9) : 1;
    }
    if (st === 0) {
      q.ch = this.chord(T.prog[bar], q);
      this.pad(t, q.ch.pad.slice(0, 4), e8 * 8, 0.0135 * q.air * (bar === 7 ? 0.6 : 1));
      const bg = this.ctx.createGain();
      bg.connect(this.bus);
      this.env(bg, t, 0.06, 0.075 * (q.plan[1] && !q.plan[0] ? 0.6 : 1), e8 * 8);
      this.osc(t, hz(q.ch.bass), "sine", bg, t + e8 * 8 + 0.2);
      const b2 = this.ctx.createGain();
      b2.connect(bg);
      b2.gain.value = 0.16;
      this.osc(t, hz(q.ch.bass + 12), "triangle", b2, t + e8 * 8 + 0.2);
    }
    const hum = () => t + R(0, 0.018) + (st % 2 ? 0.012 : 0);
    if (q.plan[0]) {
      const a = q.arp[st];
      if (a >= 0 && Math.random() < 0.88)
        this.pluck(
          T.lead,
          hum(),
          q.ch.arp[Math.min(a, q.ch.arp.length - 1)],
          R(0.06, 0.1) * (q.plan[1] ? 0.75 : 1),
          this.lead,
        );
    }
    const mel = q.plan[1] || (sec === 0 && bar >= 4);
    if (mel) {
      const two = bar >> 1,
        m = two === 2 ? null : two === 3 ? q.motB : q.mot;
      if (m)
        for (const n of m)
          if (n[0] === q.s % 16) {
            let k = n[1] + (two === 1 && n[0] > 7 ? -1 : 0),
              mm = T.key + 12 + T.scale[k % 5] + 12 * ((k / 5) | 0);
            while (mm > 86) mm -= 12;
            if (n[0] % 8 === 0) {
              let best = mm,
                bd = 9;
              for (let j = Math.max(0, k - 2); j <= k + 2; j++) {
                const c2 = T.key + 12 + T.scale[j % 5] + 12 * ((j / 5) | 0);
                if (q.ch.pcs.includes(c2 % 12) && Math.abs(c2 - mm) < bd && c2 <= 86) {
                  bd = Math.abs(c2 - mm);
                  best = c2;
                }
              }
              mm = best;
            }
            this.pluck(T.lead, hum(), mm, 0.23 * n[2] * (1 - (n[0] / 16) * 0.25), this.lead);
          }
    }
    // a soft pulse joins while a fish is on the line
    if (G.mode === "reel" && st % 2 === 0) {
      const g = this.ctx.createGain();
      g.connect(this.bus);
      this.env(g, t, 0.02, st ? 0.07 : 0.11, 0.5);
      this.osc(t, hz(q.ch.bass + 12), "triangle", g, t + 0.6);
      if (st % 4 === 2) this.pluck("kalimba", t + e8, q.ch.arp[1], 0.045, this.bus);
    }
    if (++q.s % 64 === 0) q.sec++;
  },
  music() {
    const c = this.ctx;
    if (!c || c.state !== "running" || !S.sound) return;
    const now = c.currentTime,
      q = this.seq;
    if (S.loc !== q.i) return this.scene(S.loc);
    // the world closes in as the hook sinks
    if (!(now < this.fT)) {
      this.fT = now + 0.12;
      const d = clamp(G.cam / 1500, 0, 1);
      this.deep.frequency.setTargetAtTime(9000 * Math.pow(0.17, Math.pow(d, 0.7)), now, 0.5);
      this.w1.frequency.setTargetAtTime(480 - 300 * d, now, 0.4);
      this.amb.gain.setTargetAtTime(1 - 0.45 * d, now, 0.5);
      this.life.gain.setTargetAtTime(
        q.T.life === "whale" ? 0.6 + 0.6 * d : 1 - 0.85 * Math.min(1, d * 2.2),
        now,
        0.5,
      );
    }
    if (now > this.lifeT) {
      this.lifeT = now + this.creature(q.T.life, now + 0.05);
    }
    if (!S.music) {
      q.next = 0;
      return;
    }
    if (q.next < now - 0.2) {
      q.s -= q.s % 8;
      q.next = now + 0.1;
    }
    for (let n = 0; q.next < now + 0.3 && n < 4; n++) {
      this.tick8(q, q.next);
      q.next += 30 / q.T.bpm;
    }
  },
  creature(k, t) {
    const c = this.ctx,
      mk = (v, p) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(this.pan(p, this.life));
        return g;
      };
    if (k === "crickets") {
      const o = mk(1, R(-0.7, 0.7)),
        f = R(3900, 4500),
        n = R(3, 7) | 0;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 3; j++) {
          const g = c.createGain(),
            s = t + i * 0.62 + j * 0.045;
          g.connect(o);
          this.env(g, s, 0.008, 0.0065, 0.03);
          this.osc(s, f, "sine", g, s + 0.06);
        }
      return R(5, 11);
    }
    if (k === "frogs") {
      const o = mk(1, R(-0.7, 0.7)),
        f = pick([150, 190, 235]),
        n = R(1, 4) | 0;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 7; j++) {
          const g = c.createGain(),
            lp = c.createBiquadFilter(),
            s = t + i * 0.75 + j * 0.034;
          lp.type = "bandpass";
          lp.frequency.value = f * 3.2;
          lp.Q.value = 2;
          lp.connect(g);
          g.connect(o);
          this.env(g, s, 0.006, 0.05 * Math.sin(((j + 1) / 8) * Math.PI), 0.035);
          this.osc(s, f + j * 3, "sawtooth", lp, s + 0.06);
        }
      return R(5, 12);
    }
    if (k === "owl") {
      const o = mk(1, R(-0.5, 0.5));
      [
        [0, 0.22],
        [0.42, 0.18],
        [0.78, 0.75],
      ].forEach(([d, l]) => {
        const g = c.createGain(),
          s = t + d;
        g.connect(o);
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.022, s + 0.07);
        g.gain.linearRampToValueAtTime(0.016, s + l * 0.7);
        g.gain.linearRampToValueAtTime(0, s + l);
        const q = this.osc(s, 372, "sine", g, s + l + 0.05);
        q.frequency.linearRampToValueAtTime(350, s + l);
      });
      return R(16, 34);
    }
    if (k === "bell") {
      // the ferry bell, a long way down
      const o = mk(1, R(-0.4, 0.4)),
        n = pick([1, 1, 2]);
      for (let i = 0; i < n; i++)
        [
          [1, 0.03, 4.2],
          [2.01, 0.012, 2.6],
          [2.76, 0.008, 1.6],
        ].forEach(([r, v, d]) => {
          const g = c.createGain(),
            s = t + i * 1.9;
          g.connect(o);
          this.env(g, s, 0.012, v, d);
          this.osc(s, 220 * r, "sine", g, s + d + 0.1);
        });
      return R(18, 34);
    }
    if (k === "surf") {
      const s = c.createBufferSource(),
        lp = c.createBiquadFilter(),
        g = mk(0, R(-0.4, 0.4)),
        L = R(5, 7);
      s.buffer = this.brown();
      s.loop = true;
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(300, t);
      lp.frequency.linearRampToValueAtTime(1500, t + L * 0.4);
      lp.frequency.linearRampToValueAtTime(350, t + L);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + L * 0.42);
      g.gain.linearRampToValueAtTime(0, t + L);
      s.connect(lp);
      lp.connect(g);
      s.start(t);
      s.stop(t + L + 0.1);
      return L + R(1, 4);
    }
    const g = mk(0, R(-0.6, 0.6)),
      L = R(3, 4.6),
      f = pick([130.8, 155.6, 196]),
      q = this.osc(t, f, "sine", g, t + L + 0.1),
      v = c.createOscillator(),
      vg = c.createGain();
    v.frequency.value = 4.2;
    vg.gain.value = 2.4;
    v.connect(vg);
    vg.connect(q.frequency);
    v.start(t);
    v.stop(t + L);
    q.frequency.linearRampToValueAtTime(f * pick([1.34, 1.5]), t + L * 0.45);
    q.frequency.linearRampToValueAtTime(f * 0.89, t + L);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + L * 0.3);
    g.gain.linearRampToValueAtTime(0.035, t + L * 0.7);
    g.gain.linearRampToValueAtTime(0, t + L);
    return R(13, 28);
  },
  note(f, o = {}) {
    const c = this.ctx;
    if (!c || !S.sound || c.state !== "running") return;
    const { t = 0, a = 0.005, d = 0.4, g = 0.2, type = "sine", to = null } = o,
      n = c.currentTime + t,
      os = c.createOscillator(),
      gg = c.createGain();
    os.type = type;
    os.frequency.setValueAtTime(f, n);
    if (to) os.frequency.exponentialRampToValueAtTime(to, n + d);
    gg.gain.setValueAtTime(0, n);
    gg.gain.linearRampToValueAtTime(g, n + a);
    gg.gain.exponentialRampToValueAtTime(0.0001, n + a + d);
    os.connect(gg);
    gg.connect(this.sfx);
    os.start(n);
    os.stop(n + a + d + 0.05);
  },
  // Four seconds of soft, low noise, made once, for the surf and the reeds
  brown() {
    const c = this.ctx;
    if (this.brownRef) return this.brownRef;
    const n = c.sampleRate * 4,
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0);
    let y = 0;
    for (let i = 0; i < n; i++) {
      y += 0.12 * (Math.random() * 2 - 1 - y);
      d[i] = y;
    }
    return (this.brownRef = b);
  },
  // Something moving in the reeds for len seconds: a soft swish of leaves, and a bubble as it settles
  rustle(len, side = 0) {
    const c = this.ctx;
    if (!c || !S.sound || c.state !== "running") return;
    const n0 = c.currentTime,
      to = this.pan(side, this.sfx),
      d = len + 0.25,
      src = c.createBufferSource(),
      lp = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = this.brown();
    src.loop = true;
    lp.type = "lowpass";
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(500, n0);
    lp.frequency.linearRampToValueAtTime(R(1100, 1400), n0 + d * 0.35);
    lp.frequency.linearRampToValueAtTime(400, n0 + d);
    g.gain.setValueAtTime(0, n0);
    g.gain.linearRampToValueAtTime(0.2, n0 + d * 0.3);
    g.gain.linearRampToValueAtTime(0, n0 + d);
    src.connect(lp);
    lp.connect(g);
    g.connect(to);
    src.start(n0, Math.random() * 3);
    src.stop(n0 + d + 0.05);
    const a = n0 + len * 0.8,
      f = R(360, 480),
      o = c.createOscillator(),
      bg = c.createGain();
    o.frequency.setValueAtTime(f, a);
    o.frequency.exponentialRampToValueAtTime(f * 2.1, a + 0.07);
    bg.gain.setValueAtTime(0, a);
    bg.gain.linearRampToValueAtTime(0.07, a + 0.004);
    bg.gain.exponentialRampToValueAtTime(0.0001, a + 0.07);
    o.connect(bg);
    bg.connect(to);
    o.start(a);
    o.stop(a + 0.1);
  },
  plop() {
    this.note(420, { to: 150, d: 0.16, g: 0.22 });
  },
  nib() {
    this.note(780, { to: 620, d: 0.07, g: 0.13, type: "triangle" });
  },
  bite() {
    this.note(660, { d: 0.35, g: 0.24 });
    this.note(990, { t: 0.09, d: 0.5, g: 0.22 });
  },
  tick(p) {
    this.note(300 + p * 260, { d: 0.03, g: 0.05, type: "triangle" });
  },
  slip() {
    this.note(300, { to: 130, d: 0.4, g: 0.14, type: "triangle" });
  },
  win(r) {
    const w = WATERS[S.loc];
    [0, 2, 3, 5, 7].slice(0, 3 + r).forEach((k, i) =>
      this.note(w.root * 2 * Math.pow(2, (w.scale[k % 5] + 12 * ((k / 5) | 0)) / 12), {
        t: i * 0.11,
        d: 1,
        g: 0.16,
      }),
    );
  },
  // Two high notes over the end of the catch, for the longest yet
  record(r) {
    const w = WATERS[S.loc];
    [2, 4].forEach((k, i) =>
      this.note(w.root * 8 * Math.pow(2, w.scale[k] / 12), { t: (3 + r + i * 1.4) * 0.11, d: 1.3, g: 0.07 }),
    );
  },
  coin() {
    this.note(1180, { d: 0.12, g: 0.1 });
    this.note(1570, { t: 0.07, d: 0.25, g: 0.1 });
  },
  tap() {
    this.note(520, { d: 0.05, g: 0.06, type: "triangle" });
  },
};
// Pulses under about 30 ms are too short to feel on many phones
const buzz = (p) => {
  try {
    S.vibrate && navigator.vibrate && navigator.vibrate(p);
  } catch (e) {}
};

export { A, buzz };
