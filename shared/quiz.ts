/**
 * The evenings in Пролет: quiz, karaoke, open microphone, томбола and party. On Friday at 21:00 it is the big one, at any other time whoever is there starts a small one, or people plan one (agenda.ts).
 * A table is a team, also with one person at it. These are the rules both sides know; the questions are only on the server (server/questions.ts).
 */
import { DAY, dayOf, momentOf } from './clock.js';
import { isFriday } from './evening.js';
import { PRICES } from './jobs.js';
import { BAR, OX, OY } from './world.js';

const MIN = 60_000;
/* ---------- the big evening ---------- */
/** In minutes after 21:00: when the town hears of it, when tables may sign up, when the first question comes, how long an evening with nobody at a table waits, and when the microphone goes off. */
export const PLAN = { hour: 21, call: -15, doors: -5, first: 1, waits: 15, last: 105 };
export interface Big { /** 21:00 */ at: number; call: number; doors: number; first: number; waits: number; last: number }
const bigOf = (day: number): Big => { const at = momentOf(day, PLAN.hour); return { at, call: at + PLAN.call * MIN, doors: at + PLAN.doors * MIN, first: at + PLAN.first * MIN, waits: at + PLAN.waits * MIN, last: at + PLAN.last * MIN }; };
/** The one that is on or comes next. */
export function nextBig(ms: number): Big { for (let d = dayOf(ms); ; d++) if (isFriday(d)) { const b = bigOf(d); if (ms < b.last) return b; } }
const WEEKDAYS = ['недела', 'понеделник', 'вторник', 'среда', 'четврток', 'петок', 'сабота'];
/** „вечерва во 21:00“, „утре во 21:00“, „петок, 8.1. во 21:00“ */
export function whenBig(ms: number): string {
  const b = nextBig(ms), day = dayOf(b.at), d = new Date(day * DAY), away = day - dayOf(ms);
  return `${away === 0 ? 'вечерва' : away === 1 ? 'утре' : `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()}.${d.getUTCMonth() + 1}.`} во ${PLAN.hour}:00`;
}

/* ---------- the place ---------- */
/** The little stage in front of the last wall of the room with the windows: where the singer stands, facing the room. */
export const MIC = { x: OX + 17.2, y: OY + 1.25 }, SCREEN = { x0: OX + 16.1, x1: OX + 18.2, y: OY + 2 };
export const AT_MIC = 2.6;
export const inBar = (p: { x: number; y: number }, more = 0) => p.x >= BAR.x0 - more && p.x < BAR.x1 + more && p.y >= BAR.y0 - more && p.y < BAR.y1 + more;
/** In and around Пролет: here a song is heard at full volume, wherever one stands. */
export const AROUND = 12;

/* ---------- quiz ---------- */
/** Seconds. `grace`: when everybody has decided nobody has to wait, `late`: for slow lines. */
export const TIME = { join: 60, ask: 20, show: 8, end: 26, grace: 2.5, late: 0.35 };
export const ROUNDS = { small: 8, big: 15 }, HOUSE = -1, HOUSE_NAME = 'Редовните гости';
/** How many of each kind, easy to hard. */
export const MIX = { small: [2, 4, 2], big: [4, 8, 3] };
export const RIGHT = 100, QUICK = 50;
/** `left`: which part of the time was left, 0 to 1. */
export const points = (left: number) => RIGHT + Math.round(QUICK * Math.max(0, Math.min(1, left)));
export interface Pick { a: number; at: number }
/** What the table says: what most of them picked; when they cannot agree, what was picked first. */
export function verdict(picks: Iterable<Pick>): Pick | null {
  const n = [0, 0, 0, 0], first = [Infinity, Infinity, Infinity, Infinity]; let best = -1;
  for (const p of picks) { n[p.a]++; first[p.a] = Math.min(first[p.a], p.at); }
  for (let a = 0; a < 4; a++) if (n[a] && (best < 0 || n[a] > n[best] || (n[a] === n[best] && first[a] < first[best]))) best = a;
  return best < 0 ? null : { a: best, at: first[best] };
}
/** The most one person ever pays for a round, in a small quiz and on Friday. */
export const MOST = { small: 40, big: 60 };
/** The drinks of the winners on the table that lost, in equal parts; what is over the limit is on the house. */
export function bill(drinks: number[], payers: number, most: number) { const all = drinks.reduce((s, d) => s + (PRICES[d] ?? 0), 0); return payers ? Math.min(most, Math.ceil(all / payers)) : 0; }
/** On Friday, for everybody at the winning table and for the best voice. A small evening brings only experience, a few times a day. */
export const PRIZE = { den: 200, xp: 60, small: 15, song: 10, aDay: 3 };

/* ---------- karaoke ---------- */
export const SING = { ready: 40, song: 150, least: 8, stars: 14, pause: 3, end: 24, small: 25 * 60, idle: 240 };
export const LIST = 12, ENOUGH_AFTER = 20;
/** How many have to say so before a song ends early. */
export const enough = (listeners: number) => Math.max(2, Math.ceil(listeners / 2));
/** A mean that does not let one friend with five stars win against a full room. */
export const score = (sum: number, n: number) => (n ? (sum + 3 * 2) / (n + 2) : 0);
export const REACTS = ['clap', 'flower', 'boo', 'laugh'] as const;
export type React = (typeof REACTS)[number];

/* ---------- what goes over the line ---------- */
export interface Team { /** the table, or HOUSE */ t: number; who: string[]; ids: string[]; p: number; /** with this question */ got?: number; /** what they said; only when the time is up */ a?: number; /** has said something */ in?: 1 }
export interface Song { name: string; /** mean of the stars, one decimal */ s: number; n: number }
/** `left` and `long` in ms: of this part of the evening. */
export interface Show {
  k: 'quiz' | 'karaoke' | 'tombola' | 'party'; big?: 1; /** karaoke without music: jokes, stories, poems */ talk?: 1; ph: 'join' | 'ask' | 'show' | 'end' | 'open' | 'ready' | 'sing' | 'stars' | 'call' | 'dance'; left: number; long: number;
  /** who has the microphone, or whose turn it is */ who?: string; name?: string;
  n?: number; of?: number; topic?: string; q?: string; a?: string[]; /** only when the time is up */ right?: number; says?: string; teams?: Team[]; /** first and last at the end */ won?: number[]; lost?: number; each?: number;
  list?: [string, string][]; beat?: number; /** ms since the song began */ at?: number; songs?: Song[]; best?: Song; stop?: [number, number]; loves?: [number, number]; /** the stars for the last song */ got?: Song;
  /** томбола: how many cards play, what was called so far, who was first with a row and with a full card */ cards?: number; drawn?: number[]; row?: string; full?: string;
  /** party: the meter, how many dance, and who danced most */ mood?: number; dancers?: number; top?: string;
}
/** What only this person is told. */
export interface Mine { /** my table in this quiz */ t?: number; /** who at my table picked what */ picks?: [string, number][]; stars?: number; stop?: 1; /** listens from somewhere in town */ tune?: 1; /** my card, and which places on it are marked */ card?: number[]; marks?: number[] }
/** Who won last Friday. */
export interface Week { quiz?: { names: string[] }; voice?: { name: string; s: number } }
export type StageAsk = { do: 'quiz' | 'karaoke' | 'mic' | 'tombola' | 'party' | 'mark' | 'row' | 'full' | 'dj' | 'beat' | 'hype' | 'move' | 'join' | 'begin' | 'go' | 'pick' | 'quit' | 'list' | 'unlist' | 'sing' | 'stop' | 'enough' | 'stars' | 'tune' | 'react'; /** a table, an answer, stars, a beat, a reaction, a place on the card, a move */ i?: number; /** a move that was on the beat */ hit?: 1 };
export interface StageTold { /** I was brought there; my own page has to know */ put?: [number, number, 0 | 1 | 2 | 3]; s?: Show | null; me?: Mine; week?: Week; /** somebody claps: who and what */ re?: [string, number]; /** somebody dances: who and which move */ mv?: [string, number]; /** the DJ wants to see hands, or the meter is full */ hype?: 1 | 2; /** the town is called: 1 a quarter of an hour before, 2 the tables sign up, 3 it begins */ call?: 1 | 2 | 3 }
