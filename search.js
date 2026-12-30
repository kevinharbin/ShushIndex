// Word search for the filters and the highlight menu. Every word has to match, in any order. Punctuation
// is ignored, and a word can start wherever a part of the name does, so "rc2" and "surefire 556" both
// find "Surefire SOCOM556-RC2".

// Hidden search terms: other words people type for the same thing. Each rule covers every test whose
// suppressor, ammo, load, or host matches it, including ones added later. The page never shows them.
const ALSO = [
  [/^Bare muzzle$/, 'Unsuppressed', 'No suppressor', 'No silencer'],
  [/^AAC /, 'Advanced Armament'],
  [/^B&T /, 'Brugger & Thomet'],
  [/^Banish /, 'Silencer Central'],
  [/^CAT /, 'Combat Application Technologies'],
  [/^FCA /, 'Fox Creek Arms'],
  [/^GDM /, 'Guardian Defense'],
  [/^Diligent Defense /, 'DDC'],
  [/^Huxwrx /, 'OSS'],
  [/^Knight's Armament /, 'KAC'],
  [/^OSS /, 'Huxwrx'],
  [/^Otter Creek Labs /, 'OCL'],
  [/^Radical Defense /, 'RD'],
  [/^Replicator /, 'RR Weapons'],
  [/^RR Weapons /, 'Replicator'],
  [/^SilencerCo /, 'SiCo'],
  [/^T and K /, 'T&K'],
  [/^TBAC /, 'Thunder Beast Arms'],
  [/^Yankee Hill Machine /, 'YHM'],
  [/^5\.56 NATO/, '5.56mm', '5.56x45mm', '.223 Remington'],
  [/^\.308 Win/, '.308 Winchester', '7.62 NATO', '7.62mm', '7.62x51mm'],
  [/^\.300 BLK/, '.300 Blackout'],
  [/^\.300 Win Mag/, '300WM', '.300 Winchester Magnum'],
  [/^9mm/, '9x19mm', '9mm Luger', '9mm Parabellum'],
  [/^\.45 ACP/, '.45 Auto'],
  [/^\.22 LR/, '.22 Long Rifle', 'Rimfire'],
  [/ SUB$/, 'Subsonic'],
  [/bolt action$/, 'Bolt gun'],
  [/pistol$/, 'Handgun'],
];

const squash = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// One text without punctuation, and the places in it where a word can start: after a space or
// punctuation, between letters and digits, and at a capital inside a name (SilencerCo).
function index(text) {
  const starts = [];
  let at = 0;
  for (const part of text.match(/\p{Lu}?\p{Ll}+|\p{Lu}+(?!\p{Ll})|\p{L}+|\p{N}+/gu) ?? []) {
    starts.push(at);
    at += part.length;
  }
  return { flat: squash(text), starts };
}

export function searchable(...texts) {
  const also = texts.flatMap(t => ALSO.filter(([name]) => name.test(t)).flatMap(([, ...others]) => others));
  return [...texts.map(index), ...also.map(text => ({ ...index(text), hidden: true }))];
}

export function searchFor(query) {
  const words = query.split(/\s+/).map(squash).filter(Boolean);
  const short = w => /^\d{1,2}$/.test(w);   // too short for the hidden terms: "45" would find every "5.56x45mm"
  return entry => words.every(w => entry.some(({ flat, starts, hidden }) =>
    !(hidden && short(w)) && starts.some(i => flat.startsWith(w, i))));
}
