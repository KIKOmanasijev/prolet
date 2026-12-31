/** Working online: tools, where one works, what that adds, and what goes over the wire. Pure rules; server/online.ts applies them. The tasks themselves are only on the server. */
import type { CareerId } from './careers.js';
import { COUNTER, inHub, out } from './greenhub.js';
import { OX, OY } from './size.js';

// Proved by the simulation: do not tune by hand
export const HUB = { base: 0.1, each: 0.03, others: 0.1, pass: 150, month: 2500 };
/** What each step costs and from which level; every step adds TOOL (careers.ts) to the pay in that career. */
export const TOOLS: { level: number; price: number; names: Partial<Record<CareerId, string>> }[] = [
  { level: 3, price: 3000, names: { it: 'Половен лаптоп', kitchen: 'Остар нож', courier: 'Фирмена торба', photo: 'Половен објектив', prolet: 'Добар послужавник', town: 'Добри ракавици', taxi: 'Навигација', police: 'Силна ламба', setek: 'Удобни патики', barber: 'Добри ножици', mechanic: 'Комплет клучеви', rice: 'Гумени чизми' } },
  { level: 6, price: 4000, names: { it: 'Монитор', kitchen: 'Термометар', courier: 'Термо торба', photo: 'Блиц', prolet: 'Престилка со џебови', town: 'Лесна метла', taxi: 'Удобно седиште', police: 'Удобни чевли', setek: 'Ролна за пакување', barber: 'Нова машинка', mechanic: 'Дигалка', rice: 'Сламена капа' } },
  { level: 14, price: 8000, names: { it: 'Удобен стол', kitchen: 'Тешка тава', courier: 'Држач за телефон', photo: 'Статив', prolet: 'Мелница за кафе', town: 'Количка за алат', taxi: 'Нови гуми', police: 'Добра радиостаница', setek: 'Скалило на тркалца', barber: 'Удобен стол за муштерии', mechanic: 'Компресор', rice: 'Остар срп' } },
  { level: 26, price: 15_000, names: { it: 'Работно биро', kitchen: 'Добра рерна', courier: 'Мало комбе', photo: 'Студиско светло', prolet: 'Машина за еспресо', town: 'Градинарски сет', taxi: 'Нов таксиметар', police: 'Теренска опрема', setek: 'Нова каса', barber: 'Големо огледало', mechanic: 'Дијагностика', rice: 'Своја мотика' } },
  { level: 40, price: 30_000, names: { it: 'Втор монитор', kitchen: 'Цела опрема за кујна', courier: 'Комбе со ладилник', photo: 'Голем фотоапарат', prolet: 'Свој сет за шанк', town: 'Косилка', taxi: 'Кожни седишта', police: 'Комплетна опрема', setek: 'Светлечки излог', barber: 'Цел сет за салон', mechanic: 'Цел сервисен алат', rice: 'Мала косачка' } },
];
// Careful guesses, may be tuned
/** A café is loud; the laptop of the hub is slow; a team in rhythm. */
export const CAFE = -0.1, LOAN = -0.2, TEAM = 0.1;
/** Whoever finished something this long ago still counts as working here. */
export const SEEN_WORKING = 120_000;
export const MONTH = 30 * 86_400_000;
/** A team: from which level one may lead it, how many, the day's price for each, and a contract: so many pieces in this time; the rhythm lasts as long. */
export const CREW = { from: 21, most: 4, pass: 100, pieces: 4, time: 180_000 };
/** What there is to do, in the order of the ranks. */
export const KINDS = ['Склопи страница', 'Најди грешка', 'Одговори на клиент', 'Два прозорци'];
/** Minutes of work in one, and the time for it. As long again, and the client is gone. */
export const WORTH_IT = [0.5, 0.5, 0.5, 1], TIME = 45_000;
/** Wrong tries until it has failed. */
export const TRIES = 3;

const clean = (v: number) => Math.round(v * 100) / 100;
/** What the place adds. `others`: how many more work there now. */
export const placeBonus = (where: 'cafe' | 'hub' | 'home', others = 0) => (where === 'home' ? 0 : where === 'hub' ? clean(HUB.base + Math.min(HUB.others, HUB.each * others)) : CAFE);

/** The door of Сетек, the counter of Green Hub, and the door of InnoVerse, in world metres. */
export const SHOP = { x: OX - 53.2, y: OY + 38, near: 2.2 }, [INNO_X, INNO_Y] = [OX - 232, OY - 125], INNO = { x: INNO_X, y: INNO_Y, near: 2.2 };
const [DX, DY] = out((COUNTER[0] + COUNTER[2]) / 2, COUNTER[1] - 0.45);
export const COUNTER_AT = { x: DX + OX, y: DY + OY, near: 1.3 };
export const isAt = (p: { x: number; y: number }, s: { x: number; y: number; near: number }, more = 0) => Math.hypot(p.x - s.x, p.y - s.y) <= s.near + more && inHub(p.x, p.y) === (s === COUNTER_AT);

export type OnlineAsk = { t: 'it'; /** see mine; work, or stop; my answer; a desk for the day or the month; the next tool of a career; teams */ do: 'see' | 'begin' | 'stop' | 'answer' | 'pass' | 'month' | 'tool' | 'team'; /** which task that is for */ n?: number; /** the window; the career; the team: -1 leave, 0 a new one, none: only show them */ c?: number; /** the order of the blocks, or the one I choose; the step I want */ v?: number[] };
/** One window of a task. `k`: the kind, by KINDS. */
export interface Window { k: number; who: string; /** what they want, or write */ ask: string; mood?: string; show: string[]; /** for a page: 0 heading, 1 picture, 2 text, 3 button */ look?: number[]; /** tried and wrong */ off: number[]; /** in their place already */ kept: number[]; wrong: number; done?: true }
export interface Task { n: number; k: number; left: number; w: Window[]; /** something from the next rank */ taste?: true }
/** In percent. */
export interface Bonus { tools: number; place: number; team: number; loan: number; /** from the skills, see standing.ts */ perk?: number; all: number }
export type OnlineTold =
  | { t: 'it'; /** whose laptop that is */ can: 'own' | 'old' | 'loan' | null; where: 'cafe' | 'hub' | 'home' | null; others: number; /** Green Hub is paid: ms left of the month, 1 until midnight */ paid?: number; bonus: Bonus; /** den for a minute of good work */ pay: number; /** steps and ranks by career */ tools: number[]; ranks: number[]; on: boolean; task?: Task; /** ms until the next one */ next?: number; /** how the last one went */ last?: { g: number; who: string; why: string }; crew?: { names: string[]; firm: string; n: number; rhythm: boolean } }
  | { t: 'crews'; paid: boolean; mine: number; list: { id: number; names: string[] }[] };
