import { bend, DEPTH, shape, smooth, WIDE } from "./turn.js";
import { coil, paintSolid, tall } from "./fish.js";
import { clamp, lerp } from "./util.js";

/* ---------- Fish on their way round, on the graphics chip ---------- */
// turn.js can wrap a picture round a body dot by dot, which is a lot of work for a phone. Here each fish
// is a net of triangles with its picture on it, and all of them are drawn at once. turn.js still does those
// of an odder shape than a net can follow, and all of them where there is no WebGL.

const ACROSS = 52, // how many strips and rows a net has
  DOWN = 30,
  BEHIND = 9, // how many strips are behind its body, for its tail, and in front of it
  AHEAD = 1,
  LOOK = 320, // dots to a length of one, when its outline is looked for
  RIM = 0.007, // how far inside its edge the two sides meet, as the very edge is faint
  MOST = 320, // the longest one is painted, in dots
  GAP = 2;

const VERTEX = `#version 300 es
in vec3 at; in vec2 from; in vec4 tint;
uniform vec3 size; uniform vec2 sheet;
out vec2 uv; out vec4 color;
void main() {
  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, -at.z / size.z, 1.0);
  uv = from / sheet;
  color = tint;
}`,
  FRAGMENT = `#version 300 es
precision mediump float;
in vec2 uv; in vec4 color;
uniform sampler2D picture; uniform bool solid;
out vec4 paint;
void main() {
  vec4 c = texture(picture, uv);
  // What can be seen through goes on last, over what is behind it.
  if (solid ? c.a < 0.97 : c.a >= 0.97 || c.a < 0.01) discard;
  // color.a is 1 for a flat shape in that color, and 0 for its own colors with that much light on them.
  paint = vec4(mix(c.rgb * color.rgb, color.rgb * c.a, color.a), c.a);
}`;

const BENDS = 96; // how many steps a bend is worked out in
const EACH = 9; // numbers to a corner
const FULL = (ACROSS + 1) * (DOWN + 1);
const PER = ACROSS * DOWN * 6;

// From 0 to 1 and back in small steps at both ends, where a body curves away the most
const round = (k) => (1 - Math.cos(Math.PI * clamp(k, 0, 1))) / 2;

// The net of each kind, measured once for a length of one: where its strips are, and down each of those where
// the corners are and how thick the body is there. It follows the edge of the body, where there is no
// thickness, so that the two sides meet. Outside that there are only fins, which are flat.
const nets = new Map();
function netFor(f) {
  let own = nets.get(f.id);
  if (own) return own;
  const half = tall(f),
    eel = f.form === "eel";
  let from = -0.5,
    to = 0.512,
    column;
  if (!eel) {
    const thick = shape(f),
      wide = Math.ceil(2 * WIDE * LOOK),
      high = Math.ceil(2 * half * LOOK),
      look = document.createElement("canvas");
    look.width = wide;
    look.height = high;
    const c = look.getContext("2d", { willReadFrequently: true });
    paintSolid(c, f, LOOK, 1, 0.3, "flat", "#000", undefined, wide / 2, high / 2);
    const { data } = c.getImageData(0, 0, wide, high),
      step = 1 / LOOK,
      painted = (x, y) => {
        const px = Math.floor((x + WIDE) * LOOK),
          py = Math.floor((y + half) * LOOK);
        return px >= 0 && px < wide && py >= 0 && py < high && data[(py * wide + px) * 4 + 3] > 200;
      },
      // What is behind it, such as its own tail, would show through the edge.
      inside = (x, y) =>
        painted(x - RIM, y) && painted(x + RIM, y) && painted(x, y - RIM) && painted(x, y + RIM);
    // the first place down a strip with some body, from the top or from the bottom
    const first = (x, way, by = step) => {
      const at = thick(x);
      for (let y = -half * way; Math.abs(y) <= half; y += by * way) if (inside(x, y) && at(y) > 0.001) return y;
      return null;
    };
    for (from = -WIDE; from < 0 && first(from, 1, step * 4) === null; ) from += step;
    for (to = WIDE; to > 0 && first(to, 1, step * 4) === null; ) to -= step;
    column = (x) => [thick(x), first(x, 1), first(x, -1)];
  }
  own = { x: new Float32Array(ACROSS + 1), y: new Float32Array(FULL), thick: new Float32Array(FULL) };
  const last = ACROSS - AHEAD;
  for (let i = 0; i <= ACROSS; i++) {
    const x = (own.x[i] =
      i < BEHIND
        ? lerp(-WIDE, from, i / BEHIND)
        : i > last
          ? lerp(to, WIDE, (i - last) / AHEAD)
          : lerp(from, to, round((i - BEHIND) / (last - BEHIND))));
    if (eel) continue;
    const [at, top, low] = i < BEHIND || i > last ? [] : column(x),
      // nothing to go by but the strips beside it
      none = top == null,
      a = none ? 0 : top,
      b = none ? 0 : low;
    for (let j = 0; j <= DOWN; j++) {
      const n = i * (DOWN + 1) + j,
        edge = none || i === BEHIND || i === last || j < 2 || j > DOWN - 2;
      own.y[n] = !j ? -half : j === DOWN ? half : lerp(a, b, round((j - 1) / (DOWN - 2)));
      own.thick[n] = edge ? 0 : at(own.y[n]);
    }
  }
  nets.set(f.id, own);
  return own;
}

let tool; // undefined until it is first wanted, and null if there is none
function setUp() {
  if (typeof WebGL2RenderingContext === "undefined") return null;
  const canvas = document.createElement("canvas"),
    gl = canvas.getContext("webgl2", { antialias: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  let start = 0;
  for (const [name, n] of [["at", 3], ["from", 2], ["tint", 4]]) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, n, gl.FLOAT, false, EACH * 4, start * 4);
    start += n;
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.DEPTH_TEST);
  gl.frontFace(gl.CW);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const where = (name) => gl.getUniformLocation(program, name),
    made = {
      gl,
      canvas,
      sheet: document.createElement("canvas"),
      size: where("size"),
      room: where("sheet"),
      solid: where("solid"),
      corners: new Float32Array(0),
      nets: 0,
    };
  // The system may take it away, say while the game is in the background. Then there is a new one when
  // it gives it back.
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (tool === made) tool = null;
  });
  canvas.addEventListener("webglcontextrestored", () => (tool = undefined));
  return made;
}
export const ready = () => {
  if (tool === undefined) tool = setUp();
  return !!tool && !tool.gl.isContextLost();
};
// Get everything ready for these kinds while a water loads, so that the first of them to turn does not hold
// up a frame.
export function warm(kinds) {
  kinds = kinds.filter(smooth);
  if (!kinds.length || !ready()) return;
  kinds.forEach(netFor);
  bendAll([{ f: kinds[0], L: 40, t: 0, head: 1, tail: 1, col: "#000000" }], 1);
}

// Put boxes in rows. Returns how much room they take.
function pack(boxes) {
  let x = 0,
    y = 0,
    row = 0,
    wide = 512;
  for (const b of boxes) wide = Math.max(wide, b.w);
  if (boxes.reduce((n, b) => n + b.w * b.h, 0) > 512 * 512) wide = Math.max(wide, 1024);
  for (const b of boxes) {
    if (x + b.w > wide) {
      x = 0;
      y += row + GAP;
      row = 0;
    }
    b.x = x;
    b.y = y;
    x += b.w + GAP;
    row = Math.max(row, b.h);
  }
  return [wide, y + row];
}
// A canvas only ever grows, as changing its size clears it and takes time.
function grow(canvas, wide, high) {
  if (canvas.width < wide) canvas.width = wide;
  if (canvas.height < high) canvas.height = Math.ceil(high / 128) * 128;
}
const rgb = (color) =>
  color[0] === "#"
    ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    : color.match(/\d+/g).slice(0, 3).map((n) => n / 255);

// Draws them all, and gives each the place where it now is: `place` in its own colors, and `dark` for its
// shape in the color `col`, if it has one. They have to be taken from there before the next call.
// `all` is { f, L, t, pose, head, tail, col } for each, and `dots` how many there are to a unit of L.
export function bendAll(all, dots) {
  const { gl, canvas, sheet } = tool,
    pictures = [],
    places = [];
  for (const o of all) {
    o.dots = Math.min(dots, MOST / o.L);
    const k = o.L * o.dots,
      box = () => ({ w: Math.ceil(WIDE * k) * 2, h: Math.ceil(tall(o.f) * k) * 2 });
    pictures.push((o.picture = box()));
    places.push((o.place = { ...box(), canvas }));
    if (o.col) places.push((o.dark = { ...box(), canvas }));
  }
  grow(sheet, ...pack(pictures));
  grow(canvas, ...pack(places));
  const q = sheet.getContext("2d");
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, sheet.width, sheet.height);
  for (const { f, L, t, pose, picture: p, dots } of all)
    paintSolid(q, f, L, dots, t, "paper", null, pose, p.x + p.w / 2, p.y + p.h / 2);

  const need = places.length * 2;
  if (tool.corners.length < need * FULL * EACH) tool.corners = new Float32Array(need * FULL * EACH);
  let n = 0;
  for (const o of all) {
    n = netOf(o, o.place, null, n);
    if (o.dark) n = netOf(o, o.dark, rgb(o.col), n);
  }
  const deepest = Math.max(...all.map((o) => o.L * o.dots * 2));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.bufferData(gl.ARRAY_BUFFER, tool.corners.subarray(0, n), gl.DYNAMIC_DRAW);
  if (tool.nets < need) {
    // The corners are in the same order in every net.
    const list = new Uint32Array(need * PER);
    let m = 0;
    for (let k = 0; k < need; k++)
      for (let i = 0; i < ACROSS; i++)
        for (let j = 0; j < DOWN; j++) {
          const a = k * FULL + i * (DOWN + 1) + j,
            b = a + DOWN + 1;
          list[m++] = a;
          list[m++] = b;
          list[m++] = a + 1;
          list[m++] = a + 1;
          list[m++] = b;
          list[m++] = b + 1;
        }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW);
    tool.nets = need;
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.uniform3f(tool.size, canvas.width, canvas.height, deepest);
  gl.uniform2f(tool.room, sheet.width, sheet.height);
  gl.depthMask(true);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.BLEND);
  // The inside of its other side shows through any chink between the two.
  gl.disable(gl.CULL_FACE);
  gl.uniform1i(tool.solid, 1);
  gl.drawElements(gl.TRIANGLES, need * PER, gl.UNSIGNED_INT, 0);
  gl.depthMask(false);
  gl.enable(gl.BLEND);
  // But a fin has no thickness, and one that can be seen through must not be drawn twice.
  gl.enable(gl.CULL_FACE);
  gl.uniform1i(tool.solid, 0);
  gl.drawElements(gl.TRIANGLES, need * PER, gl.UNSIGNED_INT, 0);
}
// Write down the corners of both sides of one fish at a place, from n on. Returns where the next may start.
function netOf({ f, L, dots, t, pose, head, tail, picture }, place, flat, n) {
  const k = L * dots,
    half = tall(f),
    { corners: to } = tool,
    net = netFor(f),
    { x, z, angle } = bend(f.form, head, tail, BENDS, (2 * WIDE) / BENDS),
    eel = f.form === "eel" && coil(f.o, t, pose ? 0.45 + 0.65 * pose.power : 1, pose),
    midX = place.x + place.w / 2,
    midY = place.y + place.h / 2,
    fromX = picture.x + picture.w / 2,
    fromY = picture.y + picture.h / 2;
  for (const side of [-1, 1])
    for (let step = 0; step <= ACROSS; step++) {
      // the other way for the far side, so that its triangles go round the other way too
      const i = side > 0 ? step : ACROSS - step,
        u = net.x[i],
        // where that is along the bend
        place = clamp(((u + WIDE) / (2 * WIDE)) * BENDS - 0.5, 0, BENDS - 0.001),
        m = Math.floor(place),
        X = lerp(x[m], x[m + 1], place - m),
        Z = lerp(z[m], z[m + 1], place - m),
        turn = lerp(angle[m], angle[m + 1], place - m),
        sin = Math.sin(turn) * side,
        cos = Math.cos(turn) * side,
        light = 1 - DEPTH * clamp(-Z, 0, 0.6),
        lift = eel ? eel.wave(clamp(0.5 - u, 0, 1)) : 0,
        r = eel ? (i <= BEHIND || i >= ACROSS - AHEAD ? 0 : eel.thick(clamp(0.5 - u, 0, 1))) : 0;
      for (let j = 0; j <= DOWN; j++) {
        let v = net.y[i * (DOWN + 1) + j],
          T = net.thick[i * (DOWN + 1) + j];
        if (eel) {
          // Its back is wherever the wave has it.
          const over = round((j - 1) / (DOWN - 2)) * 2 - 1;
          v = !j ? -half : j === DOWN ? half : lift + r * over;
          T = j && j < DOWN ? r * Math.sqrt(Math.max(0, 1 - over * over)) : 0;
        }
        to[n++] = midX + (X - sin * T) * k;
        to[n++] = midY + v * k;
        to[n++] = (Z + cos * T) * k;
        to[n++] = fromX + u * k;
        to[n++] = fromY + v * k;
        to[n++] = flat ? flat[0] : light;
        to[n++] = flat ? flat[1] : light;
        to[n++] = flat ? flat[2] : light;
        to[n++] = flat ? 1 : 0;
      }
    }
  return n;
}
