/** Томбола and the party in Пролет for me: my card with the numbers, and the floor where everybody dances. The box, the clocks and the line to the server are those of quiz.ts. */
import { BEATS } from './beats.js';
import { MOVES, PARTY, WINS } from '../shared/fun.js';
import type { Mine, Show, StageAsk } from '../shared/quiz.js';
import type { View } from './quiz.js';
import { buzz, make } from './trade.js';

export interface Kit {
  ask(m: StageAsk): void; me(): string; touch: boolean; toast(text: string): void; words(big: string, small?: string, timed?: boolean): Node; head(text: string, timed: boolean): Node; tap(cls: string, run: () => void, ...inside: (string | Node)[]): HTMLButtonElement; hide: () => void; hidden: boolean; until: number;
  /** ms since this beat began */ since(): number; ding(k: 'yes' | 'nope' | 'tick'): void; /** how many are in Пролет, me too */ there(): number; stand(): boolean;
}
const big = (n: number) => make('b', 'ball', String(n));

export function tombola(s: Show, my: Mine, near: boolean, k: Kit): View | null {
  if (!near && !my.card) return null; const drawn = s.drawn ?? [], last = drawn[drawn.length - 1], { ask, tap } = k, shut = k.hide, base = { until: k.until, long: s.long };
  if (s.ph === 'join') { const names = (s.list ?? []).map(([, n]) => n), who = names.length ? `Играат: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` и уште ${names.length - 4}` : ''} ·` : 'Бесплатно ·'; if (!my.card && k.hidden) return null; return { key: `tj${names}${!!my.card}`, kind: 'line', shut: my.card ? undefined : shut, ...base, build: () => [k.words(my.card ? 'Имаш картичка за томбола' : 'Томбола: земи картичка', who, true), my.card ? (names.length > 1 ? tap('go', () => ask({ do: 'begin' }), 'Почни') : k.words('', 'Чекаме уште некој')) : tap('go', () => ask({ do: 'join' }), 'Земи картичка')] }; }
  if (s.ph === 'end') return k.hidden ? null : { key: `te${s.full}`, card: true, kind: 'end', shut, build: () => [k.head(s.full ? `Томбола! ${s.full}` : 'Сите броеви се извикани', false), make('p', 'about', s.full ? `Аплауз! ${s.row ? `Редот го имаше ${s.row}.` : ''}` : 'Никој не викна „Томбола!“. Следниот пат погласно!')] };
  if (!my.card) return k.hidden ? null : { key: `tw${last}${s.row}`, kind: 'line', shut, build: () => [k.words(`Томбола: ${last ?? ''}`, s.says ?? ''), ...(s.row ? [] : [tap('go', () => ask({ do: 'join' }), 'Земи картичка')])] };
  const marks = new Set(my.marks); return { key: `t${last}${s.row}${[...marks]}`, card: true, kind: 'tombola', shut: () => ask({ do: 'quit' }), ...base, build: () => [
    make('header', '', big(last), make('p', 'title', s.says ?? '')), make('p', 'past', `Пред тоа: ${drawn.slice(-7, -1).reverse().join(', ') || 'ништо'}`),
    make('div', 'grid', ...my.card!.map((n, i) => { const b = tap(marks.has(i) ? 'num on' : 'num', () => { if (b.classList.contains('on')) return; if (!drawn.includes(n)) { k.ding('nope'); return k.toast(`${n} уште не е извикан`); } b.classList.add('on'); buzz(15); k.ding('tick'); ask({ do: 'mark', i }); }, String(n)); b.setAttribute('aria-pressed', String(marks.has(i))); return b; })),
    make('div', 'shouts', ...(s.row ? [make('p', 'tiny', `Ред: ${s.row}`)] : [tap('row_', () => ask({ do: 'row' }), 'Ред!')]), tap('go', () => ask({ do: 'full' }), 'Томбола!'), make('p', 'tiny', (s.cards ?? 0) >= WINS.cards ? `${s.row ? '' : `Ред ${WINS.row.den} ден, `}томбола ${WINS.full.den} ден` : `За награда играат барем ${WINS.cards}`))] };
}

let run = 0;
/** Pressed close enough to the beat? */
export const onBeat = (since: number, step: number) => { const p = (since / 1000 / step) % 1; return Math.min(p, 1 - p) < PARTY.near; };
export function party(s: Show, near: boolean, k: Kit): View | null {
  if (!near || k.hidden) return null; const { ask, tap } = k, mine = s.who === k.me(), beat = BEATS[s.beat ?? 2] ?? BEATS[2];
  if (s.ph === 'end') return { key: 'pe', card: true, kind: 'end', shut: k.hide, build: () => [k.head('Журката заврши. Беше убаво!', false), ...(s.top ? [make('p', 'about', `Најмногу во ритам: ${s.top}.`)] : [])] };
  return { key: `p${s.who}${s.beat}`, card: true, kind: 'party', shut: k.hide, build: () => {
    const says = make('small', 'hit', k.touch ? 'Допирај во ритам' : 'Притискај 1 до 4 во ритам'), dot = make('i', 'pulse'); dot.style.setProperty('--step', `${beat.step}s`); dot.style.setProperty('--late', `${-(k.since() / 1000) % beat.step}s`);
    return [make('header', '', dot, make('b', 'title', s.name ? `${mine ? 'Ти си диџеј' : `Диџеј ${s.name}`} · ${beat.name}` : `Нема диџеј · ${beat.name}`), ...(s.name ? [] : [tap('go', () => ask({ do: 'dj' }), 'Биди диџеј')])), make('div', 'mood', make('i'), make('span')),
      make('div', 'moves', ...MOVES.map((m, i) => { const b = tap('move', () => { if (!k.stand()) return; const hit = onBeat(k.since(), beat.step); run = hit ? run + 1 : 0; says.textContent = hit ? (run > 3 ? `Во ритам, ${run} по ред!` : 'Во ритам!') : 'Слушај го ритамот'; says.className = hit ? 'hit yes' : 'hit'; b.classList.remove('did'); void b.offsetWidth; b.classList.add('did'); ask({ do: 'move', i, ...(hit && { hit: 1 as const }) }); }, ...(k.touch ? [] : [make('kbd', '', String(i + 1))]), m); b.dataset.key = '1'; return b; })),
      ...(mine ? [make('div', 'beats', ...BEATS.map((b, i) => (i ? tap(`small${i === s.beat ? ' on' : ''}`, () => ask({ do: 'beat', i }), b.name) : null)).filter((b) => b !== null), tap('small boo', () => ask({ do: 'hype' }), 'Рацете горе!'), tap('small', () => ask({ do: 'dj' }), 'Предај'))] : []), says];
  } };
}
/** The meter, without building anything again. */
export function warm(box: HTMLElement, s: Show) { const m = box.querySelector<HTMLElement>('.mood'); if (!m) return; m.style.setProperty('--mood', `${s.mood ?? 0}%`); const t = `${s.mood ?? 0} %${s.dancers ? ` · ${s.dancers === 1 ? 'танцува 1' : `танцуваат ${s.dancers}`}` : ' · никој не танцува'}`, l = m.lastElementChild!; if (l.textContent !== t) l.textContent = t; }
