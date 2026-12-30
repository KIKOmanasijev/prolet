/** Rules between people: words nobody has to read, reasons for a report, and what a browser and the server say about them. */

/** Why somebody is reported. The key is kept, the words are only for the screen. */
export const REASONS = { insult: 'Навреди или мачење', hate: 'Говор на омраза', sex: 'Сексуални содржини', threat: 'Закани или насилство', child: 'Опасност за дете', cheat: 'Измама или спам', other: 'Нешто друго' } as const;
export type Reason = keyof typeof REASONS;
export const isReason = (v: unknown): v is Reason => typeof v === 'string' && Object.hasOwn(REASONS, v);
export const MAX_NOTE = 300, MAX_LETTER = 2000, MOST_BLOCKED = 200;

export type SafetyAsk = { t: 'report'; id: string; why: Reason; note?: string };
export type SafetyTold =
  /** the report arrived, or too many of them */
  | { t: 'reported'; ok: boolean }
  /** everybody this account blocked: id and the name they had */
  | { t: 'blocks'; who: [string, string][] }
  /** not allowed in for a while; ms */
  | { t: 'barred'; left: number };

/** One spelling for all: Cyrillic becomes Latin, signs that stand for letters become letters. */
const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ѓ: 'g', е: 'e', ж: 'z', з: 'z', ѕ: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'l', м: 'm', н: 'n', њ: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ќ: 'k', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
const SIGNS: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
export function plain(word: string) {
  const s = word.toLowerCase().normalize('NFD').replace(/(?![\u0301\u0306])\p{M}/gu, '').normalize('NFC').replace(/ѐ/g, 'е').replace(/ѝ/g, 'и').normalize('NFD').replace(/\p{M}/gu, '');
  const letters = /\p{L}/u.test(s); return [...s].map((c) => CYR[c] ?? (letters ? SIGNS[c] : undefined) ?? c).join('').replace(/[^a-z0-9]/g, '');
}
/** Beginnings of words, in that one spelling. Whole words end with $. */
const BAD = [
  'kur(ot|ov|ovi|cina|ac|ca|cu|vo)?$', 'kurv', 'pick(a|i|o|e|ata|ina|ini|ko)$', 'pizd', 'eb(a|e|i)(m|s|t|n|l|se|te|ete|at|am|ac|ag|ana|ano|eni)?$', 'eba(t|n|l|c|g|v|m)', 'ebe(s|t|m|n)', 'jeb', 'zaeb', 'naeb', 'izeb', 'odjeb', 'peder', 'pesko$', 'lezbac', 'siptar', 'shiptar', 'cigan(in|i|ka|cino)?$',
  'fuck', 'fuk(ing|er)?$', 'motherf', 'nigg+(er|a|as|az|ers)', 'fag+(ot|ots|s)?$', 'cunt', 'whore', 'slut', 'bitch', 'dick(s|head)?$', 'cock(s|sucker)?$', 'pussy', 'rapist', 'rape(d|s)?$', 'retard', 'porn', 'silu(va|vam)', 'pedofil',
].map((s) => new RegExp(`^${s}`));
const SHORT = 3;
function bad(word: string) {
  const p = plain(word); if (p.length < SHORT) return false; const two = p.replace(/(.)\1{2,}/g, '$1$1'), one = p.replace(/(.)\1+/g, '$1');
  return BAD.some((r) => r.test(p) || r.test(two) || r.test(one));
}
const stars = (w: string) => { const l = [...w]; return l[0] + '*'.repeat(Math.max(2, l.length - 1)); };
/** The text with such words covered; also when their letters stand apart. */
export function mild(text: string) {
  const apart = text.replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$][\s.\-_*]+){2,}[\p{L}\p{N}@$](?![\p{L}\p{N}])/gu, (s) => (bad(s.replace(/[\s.\-_*]/g, '')) ? stars(s.replace(/[\s.\-_*]/g, '')) : s));
  return apart.replace(/[\p{L}\p{N}\p{M}@$!]+/gu, (w) => (bad(w) || bad(w.replace(/!+$/, '')) ? stars(w) : w));
}
/** Fit for a name over somebody's head? */
export const decent = (name: string) => mild(name) === name && !bad(name.replace(/[\s.\-_*]/g, ''));
