/** What people do with each other: the wheel around somebody, what each choice needs, and what goes over the wire. The browser greys out what `cannot` refuses, the server refuses it. */
import { COCOA, IDS, ITEMS, WINE, type Item, type ItemId } from './bag.js';
import { TO_GO } from './drinks.js';
import type { Player } from './protocol.js';
import { atBar, atStation } from './world.js';

/** Done at once, nobody has to agree. */
export const SOLO = ['wave', 'nice', 'money'] as const;
/** The other one is asked first. */
export const ASKED = ['shake', 'hug', 'dance', 'toast', 'rps', 'walk', 'table', 'car', 'drink', 'thing'] as const;
export type Asked = (typeof ASKED)[number];
export type Act = (typeof SOLO)[number] | Asked;
/** What everybody close by sees, and for how long, in ms. */
export const SHOWN = { wave: 2000, nice: 2200, shake: 2300, hug: 2800, dance: 14_000, toast: 2800, rps: 4200, give: 1500 } as const;
export type Shown = keyof typeof SHOWN;

/** How close, in metres: to touch, to call somebody over, to be greeted; from how far others see it; and how far apart people still walk together. */
export const TOUCH = 3, CALL = 9, GREET = 14, SEEN = 60, STRAY = 30;
/** How long a question waits, and one for the hand in rock, paper, scissors, in ms. */
export const WAITS = 15_000, THINK = 9_000;
/** The most one can give at once, and all somebody new may give away before level 2: money for newcomers is not for handing on. */
export const MOST_GIFT = 5000, NEWCOMER = 200, GROWN = 2;
/** Below this level so much a day, so that nobody plays with a second account only to feed the first. */
export const OPEN_HANDED = 10, PER_DAY = 100;
export const AMOUNTS = [10, 50, 100, 500];
/** Of one thing in a bag. */
export const FULL = 99;

/** Things with a number, or a price: these can change hands. The rest everybody has anyway. */
export const GIVABLE = IDS.filter((id) => (ITEMS[id] as Item).n || id === 'santa' || id === 'shades');
export const isGivable = (v: unknown): v is ItemId => GIVABLE.includes(v as ItemId);
export const isAct = (v: unknown): v is Act => SOLO.includes(v as never) || ASKED.includes(v as never);

export const HELLO = ['Здраво!', 'Еј, како си?', 'Добар ден!', 'О, здраво!', 'Каде си бе!'];
export const NICE = ['Денес сјаеш!', 'Имаш добар стил.', 'Убаво е што си тука.', 'Со тебе кафето е повкусно.', 'Кочани е поубаво со тебе.', 'Те бива!'];
/** Rock, paper, scissors. */
export const HANDS = ['Камен', 'Хартија', 'Ножици'];
/** 1: a wins, -1: b wins, 0: the same again. */
export const beats = (a: number, b: number) => (a === b ? 0 : a === (b + 1) % 3 ? 1 : -1);

type Who = Pick<Player, 'x' | 'y' | 'table' | 'drink' | 'car' | 'hand'>;
export const cup = (p: Who) => (p.drink !== null && p.drink >= 0) || p.hand === WINE || p.hand === COCOA;
/** How close the two must be. */
export const reachOf = (what: Act) => (what === 'wave' || what === 'nice' ? GREET : what === 'table' || what === 'car' ? CALL : TOUCH);
/** Why `a` cannot do this with `b` now, or null. `far: false` leaves the distance out: one can still walk there. */
export function cannot(what: Act, a: Who, b: Who, o: { drink?: number; far?: boolean } = {}): string | null {
  const same = a.car != null && a.car === b.car, rides = !same && (a.car != null || b.car != null);
  if (o.far !== false && Math.hypot(a.x - b.x, a.y - b.y) > reachOf(what)) return 'Предалеку е';
  const foot = () => (a.car != null ? 'Прво излези од колата' : b.car != null ? 'Во кола е' : null), up = () => foot() ?? (a.table !== null ? 'Прво стани' : b.table !== null ? 'Седи' : null);
  switch (what) {
    case 'wave': case 'nice': return null;
    case 'money': case 'thing': return rides ? foot() : null;
    case 'shake': case 'rps': return foot();
    case 'hug': case 'dance': case 'walk': return up();
    case 'toast': return foot() ?? (!cup(a) ? 'За тоа ти треба пијалак' : !cup(b) ? 'Сѐ уште без пијалак' : null);
    case 'table': return a.table === null ? 'Прво седни на маса' : b.car != null ? 'Во кола е' : b.table !== null ? 'Веќе има столче' : null;
    case 'car': return a.car == null ? 'Прво влези во кола' : b.car != null ? 'Веќе е во кола' : b.table !== null ? 'Седи' : null;
    case 'drink': {
      if (foot()) return foot();
      if (a.table !== null && a.table === b.table) return null;
      if (a.table !== null || b.table !== null) return 'Прво седнете на иста маса';
      if ((o.drink ?? 0) >= TO_GO) return 'За носење има само топли пијалаци';
      return atBar(a.x, a.y, 1) || atStation(a.x, a.y, 1.5) ? null : 'На шанк, во Ривер или на иста маса';
    }
  }
}

/** From a browser. */
export type TogetherAsk =
  /** do this with somebody, or ask them to */
  | { t: 'act'; what: Act; to: string; den?: number; item?: ItemId; drink?: number }
  /** to a question somebody asked me */
  | { t: 'reply'; n: number; yes: boolean }
  /** my hand in rock, paper, scissors */
  | { t: 'pick'; n: number; hand: number }
  /** no longer walking together */
  | { t: 'part' }
  /** no more questions and gifts from this one */
  | { t: 'block'; id: string; on: boolean };
/** To a browser. */
export type TogetherTold =
  /** a question, to both of them */
  | { t: 'offer'; n: number; from: string; to: string; what: Asked; item?: ItemId; drink?: number; left: number }
  | { t: 'offered'; n: number; how: 'yes' | 'no' | 'late' | 'gone' }
  /** two people do something, or one waves; `line` picks the words, `v` are the two hands */
  | { t: 'act'; what: Shown; a: string; b?: string; line?: number; v?: [number, number] }
  /** choose a hand */
  | { t: 'duel'; n: number; with: string; left: number }
  | { t: 'walk'; lead: string; who: string; on: boolean }
  /** what is in my bag, of the things the server counts */
  | { t: 'bag'; items: Partial<Record<ItemId, number>> };
