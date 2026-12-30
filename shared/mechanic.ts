/** The mechanic: washing, nuts, dents, faults and oil. Pure rules; server/mechanic.ts applies them, server/wreck.ts has the real damage. */
import type { Grade } from './careers.js';
import { SHOPS, slipped, together } from './trade.js';
import { STATIONS } from './wreck.js';

export const JOBS = ['wash', 'nuts', 'dents', 'fault', 'oil'] as const;
export type JobId = (typeof JOBS)[number];
/** From which rank on. */
export const OPENS: Record<JobId, number> = { wash: 1, nuts: 1, dents: 2, fault: 3, oil: 4 };
export const NAMES: Record<JobId, string> = { wash: 'Избриши ја калта', nuts: 'Затегни го тркалото', dents: 'Исправи ја вдлабнатината', fault: 'Најди го дефектот', oil: 'Дотури масло' };
/** Worth in minutes, by how many steps there were. */
export const WORTH = [0, 0.4, 0.55, 0.8];
/** Of what a driver pays goes to the player who mended the car; the town has the rest, as always. */
export const SHARE = 0.6;

/* Nuts: never the neighbour of the last one, or the wheel sits crooked */
export const NUTS = 5;
export const nutFits = (done: number[], i: number) => { const last = done.at(-1), d = last === undefined ? 2 : Math.abs(last - i); return !done.includes(i) && d !== 1 && d !== NUTS - 1; };
/* Dents: a needle swings, -1 to 1, and one strikes when it is in the green */
export const SWING = 1.9, BLOWS = 3, GREEN = [0.16, 0.36, 0.62] as const;
export const needle = (s: number) => Math.sin((s / SWING) * Math.PI * 2);
export const blowGrade = (s: number, mid: number): Grade => { const d = Math.abs(needle(s) - mid) - 1e-9; return d <= GREEN[0] ? 0 : d <= GREEN[1] ? 1 : d <= GREEN[2] ? 2 : 3; };
/* Oil: hold, and let go at the line; what is in cannot be taken out */
export const POUR = 0.24, OILED = [0.045, 0.1, 0.19] as const;
export const oilGrade = (level: number, line: number): Grade => { const d = Math.abs(level - line) - 1e-9; return d <= OILED[0] ? 0 : d <= OILED[1] ? 1 : d <= OILED[2] ? 2 : 3; };
/* Mud: so many places on the door */
export const MUD = { cols: 6, rows: 3 }, SPOTS = MUD.cols * MUD.rows;
export const mudGrade = (left: number): Grade => (left <= 0 ? 0 : left <= 2 ? 1 : left <= 6 ? 2 : 3);

export const PARTS = ['Акумулатор', 'Кочници', 'Ремен', 'Издувна цевка', 'Амортизер', 'Ладилник', 'Свеќичка', 'Гума'];
/** What the driver says, and which part it is. */
export const FAULTS: [string, number][] = [
  ['Вртам клуч, а таа само „клик“ и молчи. И светлата едвај светат.', 0], ['Ноќеска остана со упалени светла. Сега ни да мрдне.', 0], ['Кога застанувам, пишти како чајник.', 1], ['Педалата оди до под, а таа уште си оди.', 1],
  ['Штом ја запалам на ладно, писка под хаубата. Потоа ѝ минува.', 2], ['Нешто под хаубата се излижа и пука како камшик.', 2], ['Се слуша како трактор, цело маало се разбуди.', 3], ['Чади одзади и нешто се влече по асфалт.', 3],
  ['На секоја дупка скока како јарец.', 4], ['По легнат полицаец се ниша уште пет минути.', 4], ['Излегува пареа напред, а стрелката е на црвено.', 5], ['Под колата има бара, а моторот врие.', 5],
  ['Моторот се тресе и работи на прескокнување.', 6], ['Пали дури од петти пат, па кашла како дедо ми.', 6], ['Воланот влече на една страна и нешто шушка на тркалото.', 7], ['Удрив во рабник и сега оди „флап, флап, флап“.', 7],
];

export type Step =
  | { k: 'wash'; /** places that are still dirty */ mud: number[] }
  | { k: 'nuts'; done: number[]; slips: number }
  | { k: 'dents'; /** the middle of the green, one for each blow */ mids: number[]; hits: Grade[]; /** ms since the needle began */ at: number }
  | { k: 'fault'; say: string; parts: number[]; off: number[] }
  | { k: 'oil'; line: number; /** it flows, for so many ms */ at?: number };
/** `car`: its colour; `steps`: what there is to do, `i`: which one is on; `price`: what a real driver pays at most. */
export interface MechanicTask { car: number; steps: JobId[]; i: number; now: Step; grades: Grade[]; price?: number }
/** What is on the list for a car; a real one by how bad it looks. */
export const stepsFor = (price: number) => (price < 30 ? 1 : price < 90 ? 2 : 3);
export function mechaniced(steps: JobId[], l: Grade[]): { g: Grade; why: string } {
  const g = together(l); if (!g) return { g, why: 'Работи како нова' }; const k = steps[l.indexOf(Math.max(...l) as Grade)];
  return { g, why: { wash: 'остана кал', nuts: 'тркалото не е затегнато накрст', dents: 'ударите не беа во зелено', fault: 'дефектот не се најде од прва', oil: 'маслото не е до цртата' }[k] };
}
export const nutsGrade = slipped, faultGrade = slipped;
/** A pump that belongs to the workshop. */
export const atWorkshop = (x: number, y: number) => STATIONS.some((s) => Math.hypot(s.x - x, s.y - y) < 7 && Math.hypot(s.x - SHOPS.mechanic.x, s.y - SHOPS.mechanic.y) < 16);
