import { clamp, TAU, rng } from "./util.js";

/* ---------- Drawing fish ---------- */
function drawFish(c, f, L, t, mode, col) {
  // facing right, centred on 0,0. mode: color | flat
  const o = f.o,
    flat = mode === "flat",
    C = (k) => (flat ? col : o[k] || o.c),
    w = Math.sin(t * 5) * 0.5;
  c.save();
  c.scale(L, L);
  c.lineJoin = c.lineCap = "round";
  if (!flat && o.glow && mode !== "paper") {
    c.globalCompositeOperation = "lighter";
    const a = c.globalAlpha;
    c.globalAlpha = a * 0.32;
    const g = c.createRadialGradient(0, 0, 0.05, 0, 0, 0.75);
    g.addColorStop(0, o.a || o.c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(-0.8, -0.8, 1.6, 1.6);
    c.globalAlpha = a;
    c.globalCompositeOperation = "source-over";
  }
  const eye = (x, y, r) => {
    if (flat) return;
    c.fillStyle = "#fffdf2";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.fillStyle = "#1a1d38";
    c.beginPath();
    c.arc(x + r * 0.2, y, r * 0.62, 0, TAU);
    c.fill();
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(x + r * 0.4, y - r * 0.28, r * 0.2, 0, TAU);
    c.fill();
  };
  if (f.form === "eel") {
    const n = 22,
      th = o.thin ? 0.035 : 0.06,
      P = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      P.push([
        0.5 - u,
        Math.sin(u * 7 - t * 4) * 0.085 * (0.25 + u),
        th * (u < 0.12 ? 0.65 + u * 3 : 1) * (1 - Math.pow(u, 2.4) * 0.92),
      ]);
    }
    const strip = (m, off) => {
      c.beginPath();
      P.forEach((p, i) =>
        i ? c.lineTo(p[0], p[1] - p[2] * m + off) : c.moveTo(p[0] + 0.012, p[1] - p[2] * m + off),
      );
      for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2]);
      c.closePath();
      c.fill();
    };
    c.fillStyle = C("f");
    c.beginPath();
    P.forEach((p, i) =>
      i ? c.lineTo(p[0], p[1] - p[2] * (i > 3 ? 1.9 : 1)) : c.moveTo(p[0], p[1]),
    );
    for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2] * (i > 8 ? 1.5 : 0.8));
    c.fill();
    c.fillStyle = C("c");
    strip(1, 0);
    if (!flat) {
      c.fillStyle = o.b;
      c.beginPath();
      P.forEach((p, i) =>
        i ? c.lineTo(p[0], p[1] + p[2] * 0.35) : c.moveTo(p[0], p[1] + p[2] * 0.4),
      );
      for (let i = n; i >= 0; i--) c.lineTo(P[i][0], P[i][1] + P[i][2]);
      c.fill();
      c.fillStyle = o.a;
      for (let i = 4; i < n - 2; i += 2) {
        c.beginPath();
        c.arc(P[i][0], P[i][1] - P[i][2] * 0.35, 0.011, 0, TAU);
        c.fill();
      }
    }
    eye(0.455, P[1][1] - 0.012, o.thin ? 0.02 : 0.026);
  } else if (f.form === "ray") {
    const fl = o.flat ? 0 : Math.sin(t * 2.4) * 0.07,
      ht = o.flat ? 0.27 : 0.3;
    c.strokeStyle = C("f");
    c.lineWidth = 0.022;
    c.beginPath();
    c.moveTo(-0.2, 0);
    c.quadraticCurveTo(-0.4, 0.03 + w * 0.05, o.flat ? -0.36 : -0.52, w * 0.1);
    c.stroke();
    if (o.flat) {
      c.fillStyle = C("f");
      c.beginPath();
      c.moveTo(-0.3, 0);
      c.lineTo(-0.5, -0.12 + w * 0.05);
      c.lineTo(-0.46, 0);
      c.lineTo(-0.5, 0.12 + w * 0.05);
      c.fill();
      c.beginPath();
      c.ellipse(0.03, 0, 0.4, ht, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = C("c");
    c.beginPath();
    if (o.flat) c.ellipse(0.04, 0, 0.35, ht * 0.8, 0, 0, TAU);
    else {
      c.moveTo(0.42, 0);
      c.bezierCurveTo(0.34, -0.1, 0.22, -0.12, 0.06, -ht - fl);
      c.quadraticCurveTo(-0.08, -0.16, -0.26, -0.03);
      c.lineTo(-0.26, 0.03);
      c.quadraticCurveTo(-0.08, 0.16, 0.06, ht + fl * 0.5);
      c.bezierCurveTo(0.22, 0.12, 0.34, 0.1, 0.42, 0);
    }
    c.fill();
    if (!flat) {
      c.save();
      c.clip();
      const r = rng(f.name.length * 97);
      if (o.flat) {
        [
          ["#6fa08e", 0.12, -0.09],
          ["#c9705e", -0.1, 0.07],
          ["#d9b765", 0.0, -0.15],
          ["#7d86b5", 0.2, 0.1],
          ["#c9a0b0", -0.18, -0.08],
        ].forEach((p) => {
          c.fillStyle = p[0];
          c.beginPath();
          c.moveTo(p[1] - 0.06, p[2] - 0.05);
          c.lineTo(p[1] + 0.06, p[2] - 0.06);
          c.lineTo(p[1] + 0.055, p[2] + 0.05);
          c.lineTo(p[1] - 0.05, p[2] + 0.055);
          c.fill();
          c.strokeStyle = "#fff8";
          c.lineWidth = 0.008;
          c.setLineDash([0.018, 0.016]);
          c.stroke();
          c.setLineDash([]);
        });
      } else {
        c.fillStyle = o.a;
        for (let i = 0; i < 34; i++) {
          const x = R2(r, -0.22, 0.32),
            y = R2(r, -0.26, 0.26);
          c.globalAlpha = 0.85;
          c.beginPath();
          c.arc(x, y, R2(r, 0.005, 0.014), 0, TAU);
          c.fill();
        }
        c.globalAlpha = 1;
        c.strokeStyle = o.b;
        c.globalAlpha = 0.5;
        c.lineWidth = 0.01;
        c.beginPath();
        c.moveTo(0.3, 0);
        c.lineTo(-0.24, 0);
        c.stroke();
        c.globalAlpha = 1;
      }
      c.restore();
    }
    eye(0.27, -0.055, 0.024);
    eye(0.27, 0.055, 0.024);
  } else if (f.form === "jelly") {
    const p = Math.sin(t * 2.2) * 0.03;
    c.strokeStyle = C("f");
    c.lineWidth = 0.022;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(i * 0.075, -0.04);
      for (let k = 1; k <= 6; k++)
        c.lineTo(
          i * 0.07 + Math.sin(t * 2 + k * 0.9 + i) * 0.022 * k * 0.6,
          -0.04 + k * (0.075 - Math.abs(i) * 0.008),
        );
      c.stroke();
    }
    c.fillStyle = C("c");
    const a = c.globalAlpha;
    if (!flat) c.globalAlpha = a * 0.88;
    c.beginPath();
    c.moveTo(-0.3 - p, -0.03);
    c.bezierCurveTo(-0.32, -0.42 + p, 0.32, -0.42 + p, 0.3 + p, -0.03);
    for (let i = 0; i < 5; i++) {
      const x = 0.3 + p - ((i + 1) * (0.6 + 2 * p)) / 5;
      c.quadraticCurveTo(x + 0.06, 0.045, x, -0.03);
    }
    c.fill();
    if (!flat) {
      c.fillStyle = o.b;
      c.globalAlpha = a * 0.6;
      c.beginPath();
      c.ellipse(-0.06, -0.2, 0.13, 0.07, -0.4, 0, TAU);
      c.fill();
      c.globalAlpha = a;
      eye(-0.05, -0.1, 0.022);
      eye(0.07, -0.1, 0.022);
    }
  } else if (f.form === "squid") {
    c.strokeStyle = C("f");
    c.lineWidth = 0.035;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(0.12, i * 0.03);
      c.quadraticCurveTo(
        0.3,
        i * 0.05 + Math.sin(t * 3 + i) * 0.04,
        0.44 + (i % 2 ? 0 : 0.05),
        i * 0.065 + Math.sin(t * 3 + i + 1) * 0.03,
      );
      c.stroke();
    }
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.quadraticCurveTo(-0.36, -0.24 - w * 0.05, -0.2, -0.09);
    c.lineTo(-0.2, 0.09);
    c.quadraticCurveTo(-0.36, 0.24 + w * 0.05, -0.5, 0);
    c.fill();
    c.fillStyle = C("c");
    c.beginPath();
    c.moveTo(-0.5, 0);
    c.bezierCurveTo(-0.3, -0.16, 0.02, -0.15, 0.17, -0.08);
    c.quadraticCurveTo(0.22, 0, 0.17, 0.08);
    c.bezierCurveTo(0.02, 0.15, -0.3, 0.16, -0.5, 0);
    c.fill();
    if (!flat) {
      c.fillStyle = o.a;
      [
        [-0.3, -0.02],
        [-0.2, 0.04],
        [-0.18, -0.06],
        [-0.08, 0.0],
        [-0.38, 0.02],
        [-0.05, -0.075],
      ].forEach((p) => {
        c.beginPath();
        c.arc(p[0], p[1], 0.013, 0, TAU);
        c.fill();
      });
    }
    eye(0.1, -0.02, 0.04);
  } else if (f.form === "pony") {
    c.lineWidth = 0.17;
    c.strokeStyle = C("c");
    c.beginPath();
    c.moveTo(0.02, -0.2);
    c.bezierCurveTo(-0.12, -0.05, 0.08, 0.08, 0.0, 0.22);
    c.stroke();
    c.lineWidth = 0.07;
    c.beginPath();
    c.moveTo(0.0, 0.2);
    c.bezierCurveTo(-0.05, 0.42, 0.14, 0.46, 0.13, 0.36);
    c.quadraticCurveTo(0.1, 0.3, 0.05, 0.35);
    c.stroke();
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(-0.07, -0.05);
    c.quadraticCurveTo(-0.24, -0.03 + w * 0.05, -0.2, 0.1);
    c.quadraticCurveTo(-0.1, 0.12, -0.06, 0.08);
    c.fill();
    c.beginPath();
    c.moveTo(-0.06, -0.36);
    c.lineTo(-0.1, -0.48);
    c.lineTo(0, -0.42);
    c.lineTo(0.05, -0.5);
    c.lineTo(0.09, -0.38);
    c.fill();
    c.fillStyle = C("c");
    c.beginPath();
    c.ellipse(0.03, -0.32, 0.115, 0.095, 0.2, 0, TAU);
    c.fill();
    c.lineWidth = 0.055;
    c.beginPath();
    c.moveTo(0.1, -0.3);
    c.lineTo(0.25, -0.26);
    c.stroke();
    if (!flat) {
      c.strokeStyle = o.b;
      c.lineWidth = 0.016;
      for (let i = 0; i < 6; i++) {
        const y = -0.12 + i * 0.06;
        c.beginPath();
        c.moveTo(-0.02, y);
        c.lineTo(0.07, y + 0.01);
        c.stroke();
      }
    }
    eye(0.05, -0.33, 0.034);
  } else {
    const h = o.h,
      wag = Math.sin(t * 6) * 0.09;
    // tail
    c.save();
    c.translate(-0.3, 0);
    c.transform(1, wag, 0, 1, 0, 0);
    c.fillStyle = C("f");
    c.beginPath();
    const th = Math.max(0.13, h * 0.72);
    if (o.tail === "fork") {
      c.moveTo(0.03, -0.03);
      c.quadraticCurveTo(-0.08, -0.04, -0.2, -th);
      c.quadraticCurveTo(-0.13, 0, -0.2, th);
      c.quadraticCurveTo(-0.08, 0.04, 0.03, 0.03);
    } else if (o.tail === "lyre") {
      c.moveTo(0.03, -0.04);
      c.bezierCurveTo(-0.05, -0.05, -0.1, -th, -0.27, -th * 1.15);
      c.quadraticCurveTo(-0.1, -th * 0.3, -0.12, 0);
      c.quadraticCurveTo(-0.1, th * 0.3, -0.27, th * 1.15);
      c.bezierCurveTo(-0.1, th, -0.05, 0.05, 0.03, 0.04);
    } else if (o.tail === "shark") {
      c.moveTo(0.03, -0.03);
      c.lineTo(-0.22, -0.2);
      c.quadraticCurveTo(-0.1, -0.02, -0.14, 0.09);
      c.quadraticCurveTo(-0.05, 0.03, 0.03, 0.03);
    } else if (o.tail === "round") {
      c.moveTo(0.04, -0.04);
      c.bezierCurveTo(-0.05, -0.12, -0.19, -0.13, -0.19, 0);
      c.bezierCurveTo(-0.19, 0.13, -0.05, 0.12, 0.04, 0.04);
    } else {
      c.moveTo(0.03, -0.04);
      c.quadraticCurveTo(-0.08, -0.06, -0.17, -th * 0.8);
      c.quadraticCurveTo(-0.22, 0, -0.17, th * 0.8);
      c.quadraticCurveTo(-0.08, 0.06, 0.03, 0.04);
    }
    c.fill();
    c.restore();
    // fins behind body
    c.fillStyle = C("f");
    if (o.dors === "spike") {
      c.beginPath();
      c.moveTo(0.22, -h * 0.62);
      for (let i = 0; i < 5; i++) {
        const x = 0.16 - i * 0.085;
        c.lineTo(x, -h - 0.09 + i * 0.012 + w * 0.01);
        c.lineTo(x - 0.035, -h * 0.8 + i * 0.012);
      }
      c.lineTo(-0.24, -h * 0.25);
      c.fill();
    } else if (o.dors === "sail") {
      c.beginPath();
      c.moveTo(0.2, -h * 0.6);
      c.bezierCurveTo(0.14, -h - 0.22, -0.12, -h - 0.2, -0.2, -h * 0.8 - 0.06 + w * 0.02);
      c.lineTo(-0.16, -h * 0.4);
      c.fill();
    } else if (o.dors === "long") {
      c.beginPath();
      c.moveTo(0.2, -h * 0.62);
      c.quadraticCurveTo(0.08, -h - 0.1, -0.1, -h * 0.86 - 0.06);
      c.lineTo(-0.26, -h * 0.45 - 0.06 + w * 0.015);
      c.lineTo(-0.24, -h * 0.1);
      c.fill();
      c.beginPath();
      c.moveTo(0, h * 0.6);
      c.lineTo(-0.22, h * 0.5 + 0.09 - w * 0.015);
      c.lineTo(-0.24, h * 0.1);
      c.fill();
    } else if (o.back) {
      c.beginPath();
      c.moveTo(-0.1, -h * 0.6);
      c.lineTo(-0.22, -h - 0.07);
      c.lineTo(-0.26, -h * 0.2);
      c.fill();
      c.beginPath();
      c.moveTo(-0.1, h * 0.6);
      c.lineTo(-0.22, h + 0.07);
      c.lineTo(-0.26, h * 0.2);
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(0.08, -h * 0.75);
      c.lineTo(-0.06, -h - 0.08 + w * 0.01);
      c.lineTo(-0.1, -h * 0.6);
      c.fill();
      c.beginPath();
      c.moveTo(-0.06, h * 0.6);
      c.lineTo(-0.17, h * 0.62 + 0.07);
      c.lineTo(-0.17, h * 0.3);
      c.fill();
    }
    if (o.spine) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.014;
      for (let i = 0; i < 13; i++) {
        const a = 0.5 + i * 0.42;
        c.beginPath();
        c.moveTo(0.08 + Math.cos(a) * 0.3, Math.sin(a) * h * 0.74);
        c.lineTo(0.08 + Math.cos(a) * 0.38, Math.sin(a) * h * 0.95);
        c.stroke();
      }
    }
    // body
    const nose = 0.5 + (o.bill || 0) * 0.06,
      body = () => {
        c.beginPath();
        c.moveTo(nose, 0.005);
        c.bezierCurveTo(o.bill ? 0.36 : 0.42, -h * 1.12, -0.04, -h * 1.22, -0.32, -0.045);
        c.lineTo(-0.32, 0.045);
        c.bezierCurveTo(-0.04, h * 1.14, o.bill ? 0.36 : 0.42, h * 1.04, nose, 0.005);
        c.closePath();
      };
    c.fillStyle = C("c");
    body();
    c.fill();
    if (!flat) {
      c.save();
      body();
      c.clip();
      c.fillStyle = o.b;
      c.beginPath();
      c.moveTo(0.6, 0.02);
      c.bezierCurveTo(0.25, h * 0.2, -0.05, h * 0.32, -0.36, 0.03);
      c.lineTo(-0.36, 0.6);
      c.lineTo(0.6, 0.6);
      c.fill();
      c.fillStyle = o.a || o.f;
      const r = rng(f.id.charCodeAt(0) * 131 + f.id.length);
      if (o.pat === "bands")
        for (let i = 0; i < 4; i++) {
          c.globalAlpha *= 1;
          c.beginPath();
          c.ellipse(0.2 - i * 0.13, -0.02, 0.024, h * 0.85, 0.12, 0, TAU);
          c.fill();
        }
      if (o.pat === "bars")
        for (let i = 0; i < 9; i++) {
          c.save();
          c.translate(0.24 - i * 0.058, -h * 0.55);
          c.rotate(0.35);
          c.fillRect(0, -h * 0.4, 0.02, h * 0.62);
          c.restore();
        }
      if (o.pat === "spots")
        for (let i = 0; i < 16; i++) {
          c.beginPath();
          c.arc(R2(r, -0.26, 0.28), R2(r, -h * 0.85, h * 0.12), R2(r, 0.009, 0.022), 0, TAU);
          c.fill();
        }
      if (o.pat === "line") {
        c.lineWidth = 0.03;
        c.strokeStyle = o.a;
        c.beginPath();
        c.moveTo(0.32, -0.015);
        c.quadraticCurveTo(0, -h * 0.35, -0.34, 0);
        c.stroke();
      }
      if (o.pat === "dots")
        for (let i = 0; i < 11; i++) {
          c.beginPath();
          c.arc(0.34 - i * 0.058, h * 0.42 - Math.abs(i - 4) * 0.006, 0.012, 0, TAU);
          c.fill();
        }
      if (o.pat === "scales") {
        c.strokeStyle = o.f;
        const a = c.globalAlpha;
        c.globalAlpha = a * 0.55;
        c.lineWidth = 0.009;
        for (let y = -3; y < 3; y++)
          for (let x = 0; x < 8; x++) {
            c.beginPath();
            c.arc(0.2 - x * 0.065 - (y & 1) * 0.032, y * 0.062, 0.036, -1.2, 1.2);
            c.stroke();
          }
        c.globalAlpha = a;
      }
      if (o.pat === "plates")
        for (let i = 0; i < 8; i++) {
          c.beginPath();
          const x = 0.28 - i * 0.075;
          c.moveTo(x + 0.03, -h * 0.42);
          c.lineTo(x, -h * 0.75);
          c.lineTo(x - 0.03, -h * 0.42);
          c.lineTo(x, -h * 0.25);
          c.fill();
        }
      if (o.pat === "craters")
        [
          [-0.05, -0.2, 0.075],
          [0.14, -0.27, 0.04],
          [-0.18, -0.06, 0.05],
          [0.05, -0.03, 0.035],
          [-0.02, 0.16, 0.06],
          [0.18, 0.12, 0.03],
          [-0.2, 0.12, 0.03],
        ].forEach((p) => {
          c.beginPath();
          c.arc(...p, 0, TAU);
          c.fill();
        });
      c.restore();
      // gill, mouth
      c.strokeStyle = "rgba(26,29,56,.35)";
      c.lineWidth = 0.012;
      c.beginPath();
      c.arc(0.17, 0.0, h * 0.52, -0.9, 0.9);
      c.stroke();
      c.strokeStyle = "rgba(26,29,56,.6)";
      c.beginPath();
      if (o.teeth) {
        c.moveTo(nose - 0.02, 0.02);
        c.lineTo(0.3, 0.07);
        c.stroke();
        c.fillStyle = "#fff";
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          const x = 0.44 - i * 0.035;
          c.moveTo(x, 0.028 + i * 0.012);
          c.lineTo(x - 0.02, 0.032 + i * 0.012);
          c.lineTo(x - 0.01, 0.06 + i * 0.012);
          c.fill();
        }
      } else {
        c.moveTo(nose - 0.015, 0.022);
        c.quadraticCurveTo(0.44, 0.05, 0.41, 0.035);
        c.stroke();
      }
    }
    // side fin
    c.fillStyle = C("f");
    c.beginPath();
    c.moveTo(0.13, h * 0.12);
    c.quadraticCurveTo(0.02, h * 0.2 + w * 0.03, -0.03, h * 0.5 + w * 0.05);
    c.quadraticCurveTo(0.1, h * 0.55, 0.13, h * 0.12);
    c.fill();
    if (o.barb) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.013;
      for (let i = 0; i < o.barb + 1; i++) {
        c.beginPath();
        c.moveTo(0.45 - i * 0.03, 0.03);
        c.quadraticCurveTo(0.5 - i * 0.05, 0.12, 0.42 - i * 0.07, 0.17 + w * 0.02);
        c.stroke();
      }
    }
    if (o.lure) {
      c.strokeStyle = C("f");
      c.lineWidth = 0.016;
      c.beginPath();
      c.moveTo(0.22, -h * 0.75);
      c.quadraticCurveTo(0.4, -h - 0.25, 0.52, -h * 0.5 + w * 0.02);
      c.stroke();
      c.fillStyle = flat ? col : o.a;
      c.beginPath();
      c.arc(0.52, -h * 0.5 + w * 0.02, 0.034, 0, TAU);
      c.fill();
      if (!flat) {
        c.globalCompositeOperation = "lighter";
        c.globalAlpha *= 0.4;
        c.beginPath();
        c.arc(0.52, -h * 0.5 + w * 0.02, 0.09, 0, TAU);
        c.fill();
      }
    }
    eye(0.31, -h * 0.24, clamp(h * 0.17, 0.026, 0.05));
  }
  c.restore();
}
function R2(r, a, b) {
  return a + r() * (b - a);
}
const mouth = (f) =>
  f.form === "jelly"
    ? [0, -0.3]
    : f.form === "pony"
      ? [0.27, -0.25]
      : f.form === "ray"
        ? [0.42, 0]
        : [0.5, 0];
function paintInto(cv, f, known, scale = 1) {
  const r = Math.min(devicePixelRatio || 1, 3),
    w = cv.clientWidth || 150,
    h = cv.clientHeight || 84;
  cv.width = w * r;
  cv.height = h * r;
  const c = cv.getContext("2d");
  c.scale(r, r);
  c.translate(w / 2, h / 2);
  const tall = f.form === "jelly" || f.form === "pony",
    hh = f.o.h
      ? 2 * (f.o.h + ({ sail: 0.23, spike: 0.12, long: 0.11 }[f.o.dors] || 0.09)) + 0.03
      : tall
        ? 1
        : 0.62;
  const L = Math.min(w * 0.84 * (0.62 + 0.38 * clamp(f.px / 110, 0, 1)), (h * 0.92) / hh) * scale;
  c.translate(tall || f.form === "ray" ? 0 : L * 0.02, 0);
  if (known) {
    c.save();
    c.globalAlpha = 0.16;
    c.translate(3, 4);
    drawFish(c, f, L, 0.3, "flat", "#1d2a4f");
    c.restore();
    drawFish(c, f, L, 0.3, "paper");
  } else drawFish(c, f, L, 0.3, "flat", "#a9bccb");
}

export { drawFish, mouth, paintInto };
