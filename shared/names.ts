/** Guesses from a name whether to start with a girl. Only a first suggestion: everybody can change it. */
const LATIN: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ѓ: 'g', ђ: 'dj', е: 'e', ж: 'z', з: 'z', ѕ: 'dz', и: 'i', ј: 'j', й: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ќ: 'k', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', щ: 'st', ъ: 'a', ь: '', ю: 'ju', я: 'ja' };
/** Men whose names end in -a. */
const MEN = new Set('nikola luka ilija sava kosta toma andrija matija aleksa sasa sasha misa misha grisa sinisa strahinja kuzma jona joshua ezra jeremija zaharija isaija dimitrija gligorija tomica ivica perica jovica mustafa musa isa vlada pera mika zika joca steva laza rista krsta mitja kolja ilja vanja nikita'.split(' '));
/** Women whose names do not. */
const WOMEN = new Set('ines karmen carmen elizabet elizabeth beti betty meri mery mary suzi susi keti kety kate katie emily emili amy lucy lily lili zoe zoi chloe nicole nikol michelle miseli rachel sarah hannah leah noemi naomi grace alice charlotte claire sophie natalie stephanie jennifer megan lauren ingrid astrid iris doris beatris ruth judith margaret helen ellen karen kristin kirsten nives merjem fatime ajse dzejn jane anne marie julie valerie melani melanie stefani dolores mercedes nur ajnur'.split(' '));

export function girlName(name: string) {
  const first = [...(name.normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}]+/u).find(Boolean) ?? '')].map((c) => LATIN[c] ?? c).join('').normalize('NFD').replace(/\p{M}/gu, '');
  return WOMEN.has(first) || (first.length > 2 && first.endsWith('a') && !MEN.has(first));
}
