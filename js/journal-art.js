// A loose underdrawing, transparent colour, a few strong pen marks.
const ink = "#283e61",
  pale = "#f5f3e4";
const path = (d, fill = "none", sw = 1.45, stroke = ink, a = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${a}"/>`;
const wash = (d, color, a = 0.6) => path(d, color, 0, "none", a);
const pen = (d, sw = 1, a = 0.8) => path(d, "none", sw, ink, a);
const dot = (x, y, r = 1.3, color = ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const place = (x, y, k, art, turn = 0, flip = false) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip ? -k : k} ${k})">${art}</g>`;
const glint = path("M0 -5Q.4 -.5 3.5 0Q.3 .3 0 5Q-.4 .4 -3.5 0Q-.5 -.4 0 -5Z", "#ffdd86", 0.95);
const moon =
  wash("M0 -14C-21 -9 -17 20 4 14Q15 11 16 2Q-5 8 0 -14", "#f4ca6c", 0.82) +
  pen("M-1 -14C-13 -11 -18 4 -8 11Q4 20 14 3Q-3 8 -1 -14", 1.1) +
  pen("M-10 -10Q-17 -2 -12 7M-3 14L3 14", 0.7, 0.5);
function water(i) {
  let h = wash(
    "M14 105L43 100 129 102 114 99 245 103 234 98 345 104 295 110 316 113 234 114 257 119 161 116 83 121 117 114 30 113 62 110Z",
    "#7cb4bc",
    0.24,
  );
  h += wash("M116 124L225 117 301 119 267 121 283 124 186 128 206 131 137 129 89 134 55 127Z", "#7399c6", 0.14);
  h += pen("M12 104l61 -1m14 1q35 -2 68 0m46 -2l55 1m15 -1q46 -1 73 2", 1, 0.66);
  for (let m = 0; m < 42; m++) {
    const x = 18 + ((m * 71 + i * 21) % 297),
      y = 106 + ((m * 7) % 32) * (1 - ((x - 170) / 180) ** 2);
    h += path(
      `M${x} ${y}q${4 + (m % 9)} ${(m % 3) - 1} ${6 + (m % 17)} -.6`,
      "none",
      0.65 + (m % 5) * 0.22,
      [ink, "#6396ad", "#fffdfa"][m % 3],
      0.46 + (m % 3) * 0.15,
    );
  }
  return h;
}
const boat = (wave = false) =>
  pen("M16 -13L14 -69 27 -69 27 -63M13 -66L17 -66M14 -59L22 -68", 1.8) +
  dot(27, -53, 16, "#f5d38450") +
  dot(27, -53, 10, "#ffcf5e83") +
  path("M22 -59L32 -59 31 -48 23 -48Z", "#ffdd76", 1.3) +
  pen("M24 -60L26 -63 29 -63 31 -60M22 -47H32", 1.55) +
  path("M54 -12Q54 -42 62 -42Q77 -43 76 -14Z", "#718ca7") +
  path("M57 -49Q56 -55 63 -56Q72 -57 72 -49L74 -46 71 -46Q70 -38 60 -42Z", "#e5b28a") +
  path("M47 -51Q53 -53 55 -54Q55 -65 66 -63Q70 -63 73 -55L82 -53Q74 -48 47 -51Z", "#e9bc62") +
  pen("M55 -55L72 -57M59 -61L57 -57M67 -61L70 -56M59 -50Q58 -44 63 -43", 1.15) +
  dot(68, -48, 0.93) +
  path("M55 -40L71 -42 71 -38 58 -35 40 -30 46 -35 42 -38Z", "#d97853", 1.2) +
  (wave
    ? path("M68 -36Q83 -32 86 -50L91 -49Q87 -25 70 -29", "#7795ab") +
      path("M86 -49Q81 -57 85 -56L87 -54Q87 -64 90 -61Q96 -54 91 -48Z", "#f3c099", 1.3)
    : pen("M76 -24Q117 -68 153 -44M153 -44L155 0", 1.3) +
      path("M64 -35Q66 -23 82 -31L84 -26Q66 -15 60 -31", "#69859c")) +
  path("M0 -18Q50 -10 111 -21Q106 -6 91 1L15 1Q5 -3 0 -18Z", "#c69366", 1.8) +
  wash("M6 -9L41 -7 104 -12 93 0 13 2Z", "#83605a") +
  pen(
    "M3 -15Q52 -7 108 -18M8 -6Q50 -2 100 -9M13 -9L17 -3M18 -8L22 -2M24 -7L28 -3M90 -13L85 -7M97 -15L91 -8M4 3L95 2",
    1.05,
  ) +
  path("M11 7l29 1m-23 4l19 1m-12 5h6", "none", 2.4, "#e3af4b", 0.83);
const dolphin =
  path(
    "M10 57Q5 51 -5 53Q2 46 11 50C22 29 39 14 55 10Q53 3 48 -3Q61 -2 67 8C84 6 104 11 116 25Q121 31 121 35L131 42Q130 45 123 43Q103 38 89 34Q78 36 65 33Q36 32 16 54Q14 65 4 68Z",
    "#8bacbf",
    1.85,
  ) +
  wash("M17 52Q59 19 98 30Q104 35 127 42L91 34 65 34Q40 33 17 52", "#f8f4e5", 0.94) +
  wash("M12 50Q31 16 57 10L52 2 68 8Q104 7 118 31Q85 6 47 25Z", "#50779e", 0.6) +
  pen("M11 49Q32 13 54 9M66 6Q93 4 108 17M25 41Q64 18 97 29M109 36Q116 40 126 41", 0.95) +
  path("M84 30Q81 40 68 46Q82 47 94 34", "#648aa4", 1.48) +
  pen("M36 24l-3 8m8 -11 -3 9m9 -12 -4 10m9 -12 -4 9m10 -11 -4 9m9 -10 -3 8m9 -9 -3 7m10 -7 -3 6", 0.95, 0.57) +
  dot(110, 29, 2) +
  dot(110.4, 28.6, 0.57, "white") +
  path("M75 15Q92 14 101 21", "none", 2.2, "#f4f8ee", 0.78);
const spray =
  pen("M-12 2q-2 -6 -11 -10q11 0 16 6M-6 0L-11 -12M-2 -5Q0 -11 7 -15M4 0Q11 -6 15 -4M-22 4L22 3", 1.2) +
  wash("M-16 -1L-5 1 -2 -8 2 -1 12 -4 7 4 -12 4Z", "#73acb9") +
  dot(-18, -15, 1.3) +
  dot(11, -18, 1) +
  dot(1, -20, 1.8, "#5985a8");
const dolphins =
  place(77, 28, 0.98, moon) +
  place(107, 21, 0.87, glint) +
  place(130, 46, 0.6, glint) +
  place(302, 28, 0.67, glint) +
  pen("M23 49Q35 49 47 45Q54 43 60 47M81 48H111M24 53l26 1M259 44q6 -5 13 -1q4 -5 12 -4l14 2M273 47h25", 0.95, 0.41) +
  water(1) +
  place(27, 102, 0.6, boat()) +
  place(99, 66, 0.57, dolphin, -13) +
  place(107, 101, 0.72, spray) +
  place(159, 36, 1.06, dolphin, -5) +
  place(171, 104, 0.98, spray) +
  place(255, 73, 0.6, dolphin, 12) +
  place(253, 106, 0.54, spray) +
  pen("M154 57Q169 24 212 17M162 37L170 30M265 66Q286 65 300 77", 0.98, 0.48) +
  place(235, 27, 0.73, glint);
const goose = (sleep = false) =>
  path("M0 -19L17 -15Q35 -27 57 -15Q71 -6 59 0L15 0Q7 -4 0 -19Z", pale, 1.65) +
  path("M3 -19Q34 -27 48 -14Q36 -5 18 -9L7 -14L17 -14Z", "#94a3ae", 1.1) +
  pen("M9 -17Q29 -14 38 -18M12 -14L24 -17M17 -12L28 -15M24 -11L34 -15M31 -11L39 -15M11 -3L52 -1M1 3L44 3", 0.96) +
  (sleep
    ? path("M47 -7Q58 -24 34 -21L32 -16Q27 -24 39 -28Q66 -35 61 -10Q58 -2 47 -7Z", "#425676") +
      path("M35 -25Q45 -20 48 -25Q47 -16 40 -17Z", "#f8efd9", 1) +
      pen("M34 -24q2 2 4 -1", 1.15) +
      path("M32 -22L24 -17 34 -18Z", "#b87942", 1)
    : path("M48 -9C64 -14 46 -38 57 -46Q69 -54 74 -42Q75 -34 64 -35C60 -30 75 -10 59 -4Z", "#3c526d") +
      path("M60 -43Q63 -37 71 -39Q69 -35 62 -35Z", "#fff8dd", 0.75) +
      dot(68, -43, 1.55, pale) +
      dot(68, -43, 0.73) +
      path("M73 -43L84 -39Q85 -36 72 -39Z", "#d89b53", 1.16));
const soar =
  path(
    "M-23 -4Q-15 -10 -8 -6Q-28 -30 -43 -29Q-18 -36 2 -9Q7 -14 21 -10L32 -10 23 -7 10 -7Q-3 5 -23 -4Z",
    "#f4f1df",
    1.5,
  ) +
  path("M-10 -4Q-7 -27 22 -38L15 -31 27 -37 19 -29 26 -31 14 -21 20 -23Q5 -11 3 -2", "#a2afbb") +
  pen("M-5 -11L9 -24M1 -11L12 -20M-31 -29L-16 -24M8 -10L23 -10M-15 0l-7 5M-11 0l-6 6", 1.2);
const reeds =
  pen("M0 0Q-1 -16 -9 -27M1 2Q5 -28 3 -38M4 0Q6 -19 14 -23M-4 -1Q-3 -10 -16 -14M-5 -3L-4 -22M-10 1L19 1", 1.4) +
  path("M3 -28L3 -38M-8 -23L-12 -30", "none", 3.5, "#92734d");
const geese =
  water(2) +
  place(270, 32, 0.9, moon) +
  place(242, 25, 0.83, glint) +
  place(218, 47, 0.59, glint) +
  place(82, 42, 0.65, soar, 11) +
  place(165, 53, 1.08, soar, 6) +
  place(45, 25, 0.35, soar, -6) +
  pen("M32 57L63 54M60 61L76 58M87 65L111 62M93 70L124 66M225 63Q265 57 290 62L332 60", 1, 0.5) +
  place(20, 103, 0.72, reeds) +
  place(41, 103, 0.88, goose(true)) +
  place(189, 110, 1.1, goose(), 0, true) +
  place(197, 106, 0.85, goose(true)) +
  place(319, 100, 0.74, goose(), 0, true) +
  place(332, 109, 0.82, reeds) +
  pen("M47 113Q80 119 108 112M112 118Q153 124 184 115M191 114L244 116M261 109Q289 115 303 110", 1.1, 0.66);
const fisher =
  water(3) +
  place(186, 29, 1.16, moon) +
  place(220, 17, 0.74, glint) +
  place(118, 38, 0.9, glint) +
  wash("M22 87Q53 79 85 84Q135 63 167 79L190 82Q229 69 268 75L319 84L233 80 182 87Z", "#84a39e", 0.26) +
  pen(
    "M14 88Q39 79 82 83Q120 68 144 74L171 79M175 85Q243 67 316 84M141 49L172 46M196 48L235 48M82 35L104 34",
    1,
    0.55,
  ) +
  place(40, 107, 0.91, boat()) +
  place(307, 100, 0.76, boat(true), 0, true) +
  place(19, 109, 0.93, reeds) +
  place(331, 105, 0.7, reeds) +
  pen("M70 54L74 51M58 54L55 51M283 49L280 44M291 50L295 45", 1.2) +
  path(
    "M166 106L196 107M175 111L190 112M178 116L198 116M167 121L190 122M182 127L187 127",
    "none",
    1.9,
    "#deb571",
    0.69,
  );

// The nine little ones follow the mother in a loose line.
const swimmer =
  path("M-24 4Q-44 11 -44 19Q-31 20 -19 13M-24 -8Q-42 -23 -43 -11Q-42 -5 -24 -2", "#87b69e") +
  path("M11 -10Q19 -37 39 -35Q34 -18 26 -10Z", "#7aa596") +
  path("M19 -5Q30 -4 34 -8Q48 -15 51 -5L49 -1Q43 2 37 1L24 5Z", "#a6bf91") +
  dot(44, -7, 1.8) +
  pen("M44 -3L50 -4M32 -4l4 2m-8 -1 4 2") +
  path("M-34 1Q-26 -25 8 -19C23 -17 33 -4 22 6Q1 26 -34 1Z", "#75a698", 1.9) +
  path("M-29 1Q-14 -22 11 -14L23 -4Q4 18 -29 1Z", "#cbbc75") +
  wash("M-27 2Q-14 -7 3 -12L14 -12 21 -4Q6 12 -27 2", "#658c7a") +
  pen(
    "M-18 -8L-17 1 -8 8M-17 1L-6 -6 -7 -14M-6 -6L4 -4 10 -14M4 -4L2 7M4 -4L16 2M-28 4L-25 2M-22 8L-20 5M-14 11L-12 7M-6 13L-5 10",
    1.2,
  ) +
  path("M12 4Q27 1 34 28Q16 26 9 11", "#89b2a2") +
  pen("M16 11l7 9m-2 -10 6 10M21 -16L32 -29M-36 16l9 -6", 1);
const bubbles = path("M0 0a3 3 0 1 1 .1 0M-5 -10a1.6 1.6 0 1 1 .1 0M1 -19a2 2 0 1 1 .1 0", "none", 1, "#598eaa");
const tide =
  wash(
    "M12 81L120 68 58 65 212 49 196 56 343 47 286 61 331 61 235 86 260 91 79 112 102 96 29 101 78 87Z",
    "#8cbdca",
    0.23,
  ) + pen("M38 64l56 -6M204 103l91 -12M21 109l43 -5M108 117l51 -5M273 31l43 -5", 0.95, 0.43);
const turtle =
  tide +
  [
    [32, 83],
    [66, 57],
    [78, 94],
    [104, 40],
    [119, 75],
    [129, 110],
    [166, 56],
    [179, 87],
    [210, 43],
  ]
    .map(([x, y], i) => place(x, y, 0.32 + (i % 3) * 0.035, swimmer, 6 - i * 2))
    .join("") +
  place(267, 79, 1.32, swimmer, -7) +
  place(321, 49, 1, bubbles) +
  place(201, 81, 0.72, bubbles) +
  place(54, 33, 0.77, bubbles);
const jelly = (color) => {
  const bell = "M-24 1C-26 -38 24 -40 24 1Q17 9 11 2Q6 10 0 3Q-7 10 -12 2Q-17 9 -24 1Z";
  return (
    dot(0, -8, 34, color + "32") +
    path("M-13 4C-24 21 -5 21 -15 40M-3 4Q-11 13 -2 21T-2 51M10 4Q4 20 12 27T9 45", "none", 4.8, color, 0.75) +
    pen(
      "M-19 2C-26 21 -10 26 -21 33M-12 5C-22 18 -2 28 -14 42M-4 5C-15 26 11 18 -2 53M4 3C1 22 21 19 10 45M17 5Q13 17 23 23T21 40",
      1.15,
    ) +
    path(bell, color, 1.6, ink, 0.86) +
    pen("M-23 0Q-5 -9 24 0M-11 -22Q-17 -10 -14 -5M8 -20Q15 -14 15 -5", 1) +
    path("M-16 -14Q-11 -25 1 -24", "none", 2.4, pale)
  );
};
const jellies =
  tide +
  place(62, 58, 0.7, jelly("#91c8d8"), -16) +
  place(114, 97, 0.64, jelly("#90d6bd"), 13) +
  place(175, 60, 1.35, jelly("#94d4d5"), -11) +
  place(248, 86, 0.95, jelly("#acaddd"), 18) +
  place(303, 43, 0.55, jelly("#91c8d8"), 10) +
  place(92, 43, 0.85, bubbles) +
  place(286, 94, 0.8, bubbles) +
  place(32, 85, 0.7, glint) +
  place(131, 35, 1, glint) +
  place(225, 42, 0.8, glint) +
  place(292, 109, 0.85, glint);
const whale =
  wash("M28 55L321 53 227 60 281 61 139 66Z", "#79b0c2", 0.34) +
  place(160, 55, 0.64, boat()) +
  pen("M29 57L96 54M104 54L154 55M213 53L294 53M57 60L85 60M277 60L324 60") +
  path(
    "M53 88Q31 93 16 72Q43 71 56 80Q68 66 90 68L63 86C130 118 159 60 256 71Q302 73 334 96Q338 105 313 113C259 133 165 119 123 107Q74 101 53 88Z",
    "#769ab1",
    1.9,
  ) +
  path("M137 84Q120 67 110 74L128 88", "#7392ad") +
  wash("M62 85Q99 98 149 81Q232 47 312 84Q271 76 253 80Q161 92 132 99Q97 98 62 85", "#466987", 0.55) +
  path("M189 105Q292 119 332 98Q336 108 309 114Q254 132 189 105Z", "#e7e6d6", 1) +
  pen(
    "M222 112Q279 124 326 104M243 118Q279 125 318 110M153 87Q221 55 290 76M65 87Q97 96 125 90M274 108Q302 109 334 98M123 95L140 89M131 96L151 89M141 96L159 89M150 95L167 89",
  ) +
  path("M207 98Q180 135 139 130Q167 121 175 102", "#597f9d", 1.6) +
  pen("M156 128Q177 122 189 111") +
  dot(271, 98, 2.6) +
  dot(272, 97, 0.8, pale) +
  place(302, 74, 0.7, bubbles) +
  place(68, 120, 0.7, bubbles);
// Three masts, one green light, and stars showing through the sails.
function mast(x, y, k) {
  return place(
    x,
    y,
    k,
    pen("M0 -80V0M-23 -60L24 -61M-28 -34L25 -36M-4 -75L-31 0M3 -66L32 0", 1.3) +
      path("M0 -78Q-12 -82 -18 -75L0 -73Z", "#8399b0", 1) +
      path(
        "M-21 -59Q-12 -49 -21 -37L18 -39Q24 -48 20 -60ZM-26 -33Q-13 -22 -25 -8L18 -10Q28 -22 22 -35Z",
        "#f6f4df",
        1.4,
        ink,
        0.68,
      ) +
      pen("M-12 -13L13 -15M-10 -17L9 -19M-11 -42L10 -44M-4 -55L-10 -54", 0.9, 0.55) +
      place(4, -49, 0.77, glint),
  );
}
const ship =
  water(5) +
  place(291, 33, 1.1, moon) +
  place(76, 47, 0.68, glint) +
  place(111, 24, 0.6, glint) +
  pen("M69 81L127 36 184 12 228 37 288 75M67 70L104 91M233 36L278 98", 1.2) +
  mast(126, 94, 0.78) +
  mast(182, 95, 1.07) +
  mast(235, 91, 0.78) +
  path("M85 83Q179 96 266 79L253 101Q185 113 109 103Z", "#6a8a9d", 1.75) +
  pen("M97 89Q190 102 258 85M106 98Q159 108 252 98M120 86V77L103 76V85M218 84L255 80V74L220 76Z") +
  dot(252, 81, 11, "#7bd4a77d") +
  dot(252, 81, 4, "#53b58b") +
  dot(251, 80, 1.65, "#ffffcb") +
  path("M40 92Q92 88 142 93M216 94Q272 94 311 89M67 107L166 104", "none", 5, "#dde6ec", 0.72) +
  pen("M31 88L103 90M206 96L311 96M47 105L132 107M270 76L325 73", 1, 0.58);
const scenes = { dolphins, geese, fisher, turtle, jellies, whale, ship };
export function sketch(id) {
  const design = scenes[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 144" class="journal-sketch" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs><filter id="ink-${id}" x="-6%" y="-8%" width="112%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".083 .15" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.1" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#ink-${id})"><g id="lines-${id}">${design}</g><use href="#lines-${id}" x=".92" y="-.74" opacity=".16"/></g></svg>`;
}
