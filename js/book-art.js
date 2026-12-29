// Keep each drawing with its book even when the others are still locked.
const cover = (art) =>
  `<svg viewBox="0 0 68 40" aria-hidden="true" stroke="#2c4165" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55">${art}</svg>`;

export const bookmark = {
  moonlit: cover(`<path fill="#ffe7a3" stroke="#354974" stroke-width="1.7" d="M38 4C20 2 15 22 26 30Q40 40 50 23C32 30 27 10 38 4Z"/>
<path fill="#8ea6d5" d="M10 34q5-6 11-3 5-6 11-1 3-1 5 3m1 2q4-4 8-3 8-7 13 2z"/>
<path d="M8 34q5-6 12-3 5-7 12-1 3-1 6 3M37 35q5-4 9-3 7-7 14 2M13 36l13-.5m20 1 7-.5" fill="none"/>
<path d="M47 5q.5 6 5 6-5 .5-5 6 0-5-5-6 4 0 5-6zM15 16q0 4 3 4-3 1-3 4 0-3-3-4 3 0 3-4z" fill="#ffe6a5" stroke-width="1.1"/><circle cx="56" cy="20" r="1" fill="#334274"/>`),
  journal: cover(`<g transform="rotate(-7 35 21)">
<path fill="#ae7650" d="M11 13Q20 10 34 16Q45 10 56 14L57 34Q48 31 34 36Q25 31 11 33Z"/>
<path fill="#fff2cc" d="M12 10Q23 8 34 14Q46 9 55 12L55 31Q46 28 34 34Q24 28 12 30Z"/>
<path fill="none" d="M34 14v19m-17-17q5-1 12 2m-12 2q7-.3 12 2m-12 2q4-.3 8 1m15 1 9-1m-6 4 6-.6" stroke-width="1.1"/>
</g>
<path fill="#80abae" d="M39 24C39 9 47 6 60 3L57 11 52 13 55 13Q50 22 39 24Z"/>
<path d="M36 30Q42 19 54 9" fill="none"/>`),
  myths: cover(`<path fill="#709e9d" d="M18 33C17 23 25 21 32 26Q38 31 40 25C43 17 31 15 35 6Q39 11 44 10L48 16Q56 24 48 33Z"/>
<path fill="#a1c4b2" d="M42 12Q39 11 40 4L45 8Q49 7 51 12L59 15Q61 20 54 20L48 18Q52 28 42 33L32 32Q45 26 42 20T42 12Z"/>
<circle cx="47" cy="12" r="1.1" fill="#304461"/><path d="M51 16l5 2m-12 2 3 1m-3 3 3 1m-5 2 3 2" fill="none" stroke-width="1"/>
<path d="M8 31q5 5 10 0 5 5 10 0 5 5 10 0 5 5 10 0 5 5 11 0M15 36q4 2 8 0m17 0q4 2 8 0" fill="#bbdcd7"/>
<path d="M19 8q0 5 4 5-4 0-4 5 0-5-4-5 4 0 4-5z" fill="#ffe6a5" stroke-width="1.1"/><circle cx="27" cy="6" r=".8"/>`),
};

export const lantern = `<svg aria-hidden="true" width="23" height="25" viewBox="0 0 24 26" stroke="#243658" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M9 7C5 0 19 0 15 7"/><path fill="#f9d481" d="M7 9h10l1 10H6Z"/><path d="M5 9l3-3h8l3 3zM5 22l1-3h12l1 3Z" fill="#6186a2"/><path d="M10 17q-1-2 2-5 4 4 1 5z" fill="#fff7c7" stroke="none"/><path d="M2 12l1 1m18 0 1-1" /></svg>`;
