import { PIG, PRESS_LOOK, PRESS_WORD, type Look } from './look.js';

/** Guesses from a name whether to start with a girl. Only a first suggestion: everybody can change it. */
const LATIN: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ѓ: 'g', ђ: 'dj', е: 'e', ж: 'z', з: 'z', ѕ: 'dz', и: 'i', ј: 'j', й: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ќ: 'k', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', щ: 'st', ъ: 'a', ь: '', ю: 'ju', я: 'ja' };
/** Men whose names end in -a. */
const MEN = new Set('nikola luka ilija sava kosta toma andrija matija aleksa sasa sasha misa misha grisa sinisa strahinja kuzma jona joshua ezra jeremija zaharija isaija dimitrija gligorija tomica ivica perica jovica mustafa musa isa vlada pera mika zika joca steva laza rista krsta mitja kolja ilja vanja nikita'.split(' '));
/** Women whose names do not. */
const WOMEN = new Set('ines karmen carmen elizabet elizabeth beti betty meri mery mary suzi susi keti kety kate katie emily emili amy lucy lily lili zoe zoi chloe nicole nikol michelle miseli rachel sarah hannah leah noemi naomi grace alice charlotte claire sophie natalie stephanie jennifer megan lauren ingrid astrid iris doris beatris ruth judith margaret helen ellen karen kristin kirsten nives merjem fatime ajse dzejn jane anne marie julie valerie melani melanie stefani dolores mercedes nur ajnur'.split(' '));

/** The words of a name in plain Latin letters. */
const words = (name: string) => name.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean).map((w) => [...w].map((c) => LATIN[c] ?? c).join('').normalize('NFD').replace(/\p{M}/gu, ''));

export const pigName = (name: string) => words(name).join(' ') === 'martin dimitrov';
export const pressName = (name: string) => /^\p{L}+$/u.test(name.trim()) && words(name).join('') === PRESS_WORD; // not vkr2
/** What somebody of this name really looks like: one name is always a pig and one always the photographer, whatever was picked, and nobody else is. */
export const lookFor = (name: string, look: Look): Look => (pressName(name) ? ([...PRESS_LOOK] as Look) : pigName(name) ? ([...look.slice(0, 5), 0, look[6], PIG] as Look) : look);

export function girlName(name: string) {
  const first = words(name)[0] ?? '';
  return WOMEN.has(first) || (first.length > 2 && first.endsWith('a') && !MEN.has(first));
}

/** The same for names that people would take for one another: "Кико", "kiko" and "Ki ko!". Digits count. */
export const nameKey = (name: string) => [...name.normalize('NFKC').toLowerCase()].map((c) => LATIN[c] ?? c).join('').normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '') || name.normalize('NFKC').toLowerCase().replace(/\s/g, '');
/** This name, or with a number behind it when somebody has it already. `taken` holds nameKeys. */
export function freeName(name: string, taken: Set<string>, most: number) {
  if (!taken.has(nameKey(name))) return name;
  for (let n = 2; ; n++) { const end = ` ${n}`; let base = ''; for (const c of name) { if (base.length + c.length + end.length > most) break; base += c; } const s = base.trimEnd() + end; if (!taken.has(nameKey(s))) return s; }
}
