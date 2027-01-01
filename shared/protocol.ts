import type { SafetyAsk, SafetyTold } from './safety.js';
import type { ChairStep } from './chairs.js';
import type { Needs } from './needs.js';
import type { Dir } from './world.js';
import type { Look } from './look.js';
import type { WearStep } from './wreck.js';
import type { Mad, Tuned } from './radio.js';
import type { Deed } from './bag.js';
import type { Say } from './greet.js';
import type { CarStep } from './cars.js';
import type { ItemId } from './bag.js';
import type { Town } from './streets.js';
import type { PhoneAsk, PhoneTold } from './calls.js';
import type { Customer, Job, JobKind, Purse } from './jobs.js';
import type { TogetherAsk, TogetherTold } from './together.js';
import type { CareerAsk, CareerTold } from './careers.js';
import type { ActAsk, ActTold, FoodAsk, FoodTold } from './acts.js';
import type { OnlineAsk, OnlineTold } from './online.js';
import type { KitchenAsk, KitchenTold } from './kitchen.js';
import type { EventAsk, EventTold } from './calendar.js';
import type { ShootAsk, ShootTold } from './shoot.js';
import type { LawAsk, LawTold } from './law.js';
import type { FieldTold } from './field.js';
import type { CrewAsk, CrewTold } from './crews.js';
import type { GoodsAsk, GoodsTold } from './goods.js';
import type { FirmAsk, FirmsTold } from './firms.js';
import type { SideAsk, SideTold } from './partners.js';
import type { StandingAsk, StandingTold } from './standing.js';
import type { PowerAsk, PowerTold } from './power.js';
import type { CouncilAsk, CouncilTold } from './council.js';
import type { SeasonAsk, SeasonTold } from './seasons.js';
import type { LegacyAsk, LegacyTold, Shine } from './legacy.js';
import type { StreetAsk, StreetTold } from './streetrace.js';
import type { HomeAsk, HomesTold } from './homes.js';
import type { Craft, TradeAsk, TradeTold } from './trade.js';

export interface Player {
  id: string; name: string; look: Look;
  x: number; y: number; dir: Dir; moving: boolean;
  table: number | null; seat: number | null;
  mic: boolean; /** talks and listens only to people around, not to the whole town */ near?: boolean;
  /** only their own table or car hears them, see hearing.ts */ whisper?: boolean;
  /** on the phone with this one, see calls.ts */ call?: string;
  /** a laptop is open on the table in front of them */ laptop?: boolean;
  /** has Emil's power bank, see bank.ts */ bank?: boolean;
  /** see drinks.ts; while not at a table, a coffee to go from River */ drink: number | null;
  /** ordered to eat, see food.ts */ food?: number | null;
  /** clothes from the bag and what is in the hand, see bag.ts */ wear?: number; hand?: number;
  /** walking Serdzho on his leash; only one person at a time */ leash?: boolean;
  /** the car they sit in, and where: seat 0 drives */ car?: number | null; carSeat?: number | null;
  /** drives the patrol car with its siren on */ siren?: boolean;
  /** what they reached in town, see jobs.ts */ level?: number; /** one of the first ones */ founder?: true; /** stars, pages and honours, see legacy.ts */ shine?: Shine; /** at work */ job?: { k: JobKind; /** on the tray */ drink?: number };
  /** dances in this circle, since then: see oro.ts */ oro?: [number, number];
  /** married, in a veil or a bow tie, caught the bouquet: bits, see wedding.ts */ wed?: number;
  /** has a board in front of them, see tabla.ts */ tabla?: 1;
  /** plays football for the red or the blue, see football.ts */ team?: 1 | 2;
  /** trains on this machine, since then: see gym.ts */ train?: [number, number];
  /** at Пониква: 1 pulls a sledge, 2 rides it, 3 is on the lift, 4 sits behind `on`; see ponikva.ts */ sled?: import('./ponikva.js').Sled; on?: string;
  /** has the microphone in Prolet; listens to it from somewhere in town; won last Friday: 1 the quiz, 2 the karaoke; see quiz.ts */ sings?: true; tunes?: true; cup?: 1 | 2;
  /** cooks in Prolet, see kitchen.ts */ cook?: 1;
  /** behind this counter now, see trade.ts */ trade?: Craft;
  /** chief of a shift, see crews.ts */ chief?: true;
  /** a prisoner, in an orange vest */ vest?: true;
  /** the colour of their work clothes, see acts.ts */ apron?: number;
  /** has an account */ verified?: boolean; /** has no voice and writes nothing: quiet for a while, or a guest in the app; see safety.ts */ gag?: true; /** not here: asleep since then, where they left */ asleep?: number;
  /** when this connection began; the newest connection for an id wins */ since: number;
}
/** id, x, y, direction, 1 while walking */
export type Step = [string, number, number, Dir, 0 | 1];
export type Scope = 'table' | 'all';

/** WebRTC handshake between two people at one table. `s` names the attempt. */
export type Signal =
  | { k: 'offer' | 'answer'; s: string; sdp: string }
  | { k: 'ice'; s: string; c: unknown }
  | { k: 'retry' };

export type ClientMsg =
  | SafetyAsk
  | { t: 'hello'; /** from the app in the stores */ app?: boolean; /** the car, or the moped, I drive is my own */ own?: boolean | 'moped'; /** the MAP this page was built with; positions only mean something on the same one */ map: number; /** 8: understands wire.ts, 2: understands `moves`, 3: keeps the microphone on when getting up */ v?: number; key: string; /** the secret of their purse, the same in every tab, and the money from before the server kept it */ purse?: string; had?: number; /** of an account, see account.ts */ session?: string; /** this page has no place of its own yet: go on where the account was */ wake?: boolean; /** the bag from before the server kept it */ bag?: Partial<Record<ItemId, number>>; name: string; look: Look; x: number; y: number; dir: Dir; table: number | null; seat: number | null; mic: boolean; near?: boolean; whisper?: boolean; /** not a new visit, only a new connection */ again?: boolean; drink: number | null; laptop?: boolean; bank?: boolean; wear?: number; hand?: number; /** what was playing before we reconnected */ radio?: Tuned; car?: number | null; carSeat?: number | null; /** the driver knows where it stood when this town has just started again */ carAt?: [number, number, number] }
  | { t: 'move'; x: number; y: number; d: Dir; m: boolean }
  | { t: 'sit'; table: number; mic: boolean }
  | { t: 'stand' }
  /** a chair: take this one, put it down at this table, or without either let it go back */
  | { t: 'chair'; take?: number; put?: number }
  | { t: 'order'; drink: number }
  /** something to eat, at a table in Prolet, see food.ts */
  | { t: 'meal'; food: number }
  /** the first sip of a drink, or the next third of a plate: only that does the body good, not the order */
  | { t: 'swallow'; what: 'drink' | 'food' }
  /** on the toilet right here, see needs.ts */
  | { t: 'wc' }
  | { t: 'mic'; on: boolean }
  | { t: 'reach'; near: boolean }
  /** at a table or in a car: only the people there hear me from now on */
  | { t: 'whisper'; on: boolean }
  | { t: 'laptop'; on: boolean }
  /** get into a car, or out of the one I am in */
  | { t: 'board'; c: number }
  | { t: 'alight' }
  /** only from the driver: where the car is now */
  | { t: 'drive'; c: number; x: number; y: number; a: number; v: number; /** when, by the driver's own clock */ k?: number }
  /** a coffee to go, at River or the bar */
  | { t: 'takeaway'; drink: number }
  /** take Serdzho on the leash, or let him go */
  | { t: 'leash'; on: boolean }
  /** take Emil's power bank, or give it back */
  | { t: 'bank'; on: boolean }
  /** from the bag: put clothes on or off, take something in the hand, or do something once */
  | { t: 'wear'; wear: number }
  | { t: 'hand'; hand: number }
  | { t: 'deed'; what: Deed; /** a rocket: how far away it bursts; the photographer's camera: where it points */ dx?: number; dy?: number }
  /** begin serving in Prolet, or do what the job asks for right here */
  | { t: 'work'; k?: 'waiter' | 'clean' | 'deliver' }
  /** throw the line in, or pull it out, see fish.ts */
  | { t: 'fish'; do: 'cast' | 'pull' }
  /** onto a machine in the gym, or off it: -1 */
  | { t: 'train'; n: number }
  /** lights a sparkler on the square, see newyear.ts */
  | { t: 'sparkler' }
  /** Коледе: pick up wood, throw it in the fire, begin to sing at a door, and how well it went; see koleda.ts */
  | { t: 'koleda'; do: 'take' | 'feed' | 'sing' | 'sung'; hits?: number }
  /** marrying somebody, and being a guest; see wedding.ts */
  | import('./wedding.js').WeddingAsk
  /** making ајвар, and selling the jars; see ajvar.ts */
  | ({ t: 'ajvar' } & import('./ajvar.js').AjvarAsk)
  /** the quiz and the karaoke in Prolet, see quiz.ts */
  | ({ t: 'stage' } & import('./quiz.js').StageAsk)
  | ({ t: 'agenda' } & import('./agenda.js').AgendaAsk)
  /** to Пониква and back, and the sledges there; see ponikva.ts */
  | import('./ponikva.js').PonikvaAsk
  /** at my table: open a board or join the one there, play against the house, a whole turn, give up; see tabla.ts */
  | { t: 'tabla'; do: 'open' | 'house' | 'play' | 'quit'; stake?: number; n?: number; moves?: [number, number][] }
  /** on the pitch: into a team, out of it, begin, or how I touched the ball; see football.ts */
  | { t: 'football'; do: 1 | 2 | 'off' | 'start' | 'touch' | 'spin' | 'cut' | 'slide'; b?: import('./football.js').Ball6; how?: import('./football.js').How }
  /** into the circle right here, out of it, or a jump on the beat, see oro.ts */
  | { t: 'oro'; do: 'in' | 'off' | 'beat' }
  /** race against the clock, see race.ts */
  | { t: 'race'; n: number }
  /** buy the car with this place in SHOWN, or have my own brought here, see garage.ts */
  | { t: 'car'; do: 'buy'; n: number }
  | { t: 'car'; do: 'call'; /** not the car but the moped */ moped?: true }
  /** the horn of the moped I drive */
  | { t: 'horn' }
  | { t: 'quit' }
  /** the siren of the patrol car, from its driver */
  | { t: 'siren'; on: boolean }
  /** at a stall of the market */
  | { t: 'buy'; id: ItemId }
  /** a drink for everybody at my table */
  | { t: 'round' }
  /** the driver hit something at v metres a second; `o`: the car that was in the way */
  | { t: 'crash'; v: number; o?: number }
  /** a little money for somebody who asks, see ASKERS; or for the town chest */
  | { t: 'give'; to: number | 'town'; den: number }
  /** pay for the car I just parked, or everything I owe */
  | { t: 'pay'; what: 'parking' | 'bills' }
  /** strike whoever stands closest in front of me */
  | { t: 'punch' }
  | { /** at a petrol station, at the wheel */ t: 'service'; what: 'fuel' | 'fix' }
  | { /** the radio of the car I sit in; null: off */ t: 'carRadio'; s: number | null }
  | { /** I ran into somebody; v: how hard, m/s */ t: 'bump'; to: string; v: number }
  /** call a taxi: where to, as an index in STOPS */
  | { t: 'taxi'; to: number }
  /** hold up a hand for somebody, or clap theirs when they hold one up */
  | { t: 'five'; to: string }
  | PhoneAsk
  /** to the bartender, standing at the bar */
  | { t: 'say'; what: Say }
  /** at Serdzho */
  | { t: 'yell' }
  /** h: over something this high, in metres */
  | { t: 'jump'; /** over something: see packOver in tops.ts */ over?: number[] }
  | { t: 'radio'; s: number }
  | { t: 'chat'; scope: Scope; text: string }
  | { t: 'sig'; to: string; data: Signal }
  /** the wheel around somebody, see together.ts */
  | TogetherAsk
  | CareerAsk
  | ActAsk
  | FoodAsk
  | OnlineAsk
  | KitchenAsk
  | EventAsk
  | ShootAsk
  | LawAsk
  | FirmAsk
  | SideAsk
  | StandingAsk
  | SeasonAsk
  | LegacyAsk
  | PowerAsk
  | CouncilAsk
  | StreetAsk
  | HomeAsk
  | TradeAsk
  | GoodsAsk
  | CrewAsk
  | { t: 'bye' };

export type ServerMsg =
  | { t: 'welcome'; id: string; players: Player[]; ice: { urls: string | string[]; username?: string; credential?: string }[]; radio?: Tuned; cars?: CarStep[]; chairs?: ChairStep[]; /** I go on where I fell asleep: see me in `players` */ woke?: boolean; /** the session is no longer good */ out?: boolean }
  | { t: 'player'; p: Player }
  | { t: 'left'; id: string }
  /** every chair that is not in its place, see chairs.ts */
  | { t: 'chairs'; c: ChairStep[] }
  | { t: 'move'; id: string; x: number; y: number; d: Dir; m: boolean }
  /** everyone who walked since the last one, in one message */
  | { t: 'moves'; m: Step[] }
  /** the short numbers people have in wire.ts */
  | { t: 'who'; n: [number, string][] }
  | { t: 'chat'; id: string; name: string; scope: Scope; text: string }
  /** cars that moved */
  | { t: 'cars'; c: CarStep[] }
  | { t: 'sig'; from: string; data: Signal }
  | ({ t: 'radio'; /** who changed it; missing when we only catch up */ by?: string; mad?: Mad | null } & Tuned)
  /** somebody shouted at Serdzho; `line` picks the words from yell.ts */
  | { t: 'yell'; id: string; line: number }
  /** somebody close by jumps */
  | { t: 'jump'; id: string; /** over something: see packOver in tops.ts */ over?: number[] }
  /** one asks another for a high five; `hit` when the other one had asked already */
  | { t: 'five'; from: string; to: string; hit: boolean }
  /** somebody talks to the bartender; `line` picks her answer from greet.ts */
  | { t: 'say'; id: string; what: Say; line: number }
  /** somebody did something from the bag at x, y; a rocket bursts over tx, ty */
  | { t: 'deed'; id: string; what: Deed; x: number; y: number; tx: number; ty: number; /** who is in the photographer's picture */ who?: string[] }
  | ({ t: 'purse' } & Purse)
  | { t: 'job'; job: Job | null }
  /** the police has locked me up here, for so many milliseconds; 0: free again */
  | { t: 'jail'; left: number; x: number; y: number }
  /** everybody who waits for a waiter or a taxi */
  | { t: 'guests'; g: Customer[] }
  | { t: 'note'; text: string }
  | PhoneTold
  /** the town chest changed */
  | { t: 'town'; town: Town }
  /** a crash close by; `o`: the car that was hit, which goes this way when I drive it */
  | { t: 'crash'; id: string; x: number; y: number; v: number; o?: number; vx: number; vy: number }
  /** somebody fell off a moped, or blew its horn */
  | { t: 'fell'; id: string; c: number }
  | { t: 'horn'; id: string }
  /** how I am, see health.ts; `why`: what just hurt */
  | { t: 'health'; hp: number; full: number; why?: string }
  | { t: 'fish'; is: 'cast' | 'bite' | 'early' | 'late' | 'off' }
  | { t: 'fish'; is: 'got'; what: number; kg: number; den: number; /** my heaviest so far */ best?: true }
  /** this one jumped in the circle; with a name: began to dance in circle `n`, for everybody to hear */
  | { t: 'oro'; id: string; name?: string; n?: number }
  /** the fires of Коледе, wood and doors, see koleda.ts */
  | ({ t: 'koleda' } & import('./koleda.js').News)
  /** the wedding that is on, and mine; see wedding.ts */
  | import('./wedding.js').WeddingTold
  /** the stoves of whoever makes ајвар, see ajvar.ts */
  | ({ t: 'ajvar' } & import('./ajvar.js').AjvarTold)
  /** what is on at the microphone in Prolet, see quiz.ts */
  | ({ t: 'stage' } & import('./quiz.js').StageTold)
  | ({ t: 'agenda' } & import('./agenda.js').AgendaTold)
  | import('./ponikva.js').PonikvaTold
  /** the board on my table, or that there is none */
  | { t: 'tabla'; g: import('./tabla.js').Seen | null }
  /** the match on the pitch; and where its ball is and goes, after the touch of `by` */
  | { t: 'football'; g: import('./football.js').Seen }
  | { t: 'ball'; b: import('./football.js').Ball6; n: number; by?: string; /** 1: kicked, so it is nobody's now */ free?: 1; /** the painted keepers: where they are, how fast */ k?: [number, number, number, number] }
  /** somebody on the pitch turns, slides or loses the ball; `at`: stand there for the kick-off */
  | { t: 'feet'; id: string; k: import('./football.js').Skill } | { t: 'kickoff'; at: [number, number]; d: Dir }
  /** how far I am with the three things of day `d`, see tasks.ts */
  | { t: 'tasks'; d: number; n: number[] }
  /** cars that somebody owns: number, colour, and whose; null when it is the town's again */
  | { t: 'paint'; c: [number, number, string | null][] }
  /** what my body asks for, see needs.ts */
  | { t: 'needs'; n: Needs; /** there is a drink one has not touched yet */ sip?: true }
  /** `id` strikes `to`, who is pushed this way; n: how much it hurt, 0: missed */
  | { t: 'carHit'; id: string; vx: number; vy: number }
  | { /** dents and petrol of these cars, see wreck.ts */ t: 'wear'; w: WearStep[] }
  | { /** what plays in these cars */ t: 'carRadio'; c: [number, number | null][] }
  | { t: 'bump'; id: string; to: string; vx: number; vy: number }
  | { t: 'punch'; id: string; to: string; n: number; strong: boolean; dx: number; dy: number }
  /** how close the police is to coming for me, 0 to 100 */
  | { t: 'heat'; n: number }
  /** I had nothing left, and wake up here */
  | { t: 'faint'; x: number; y: number }
  /** I left a car on a paid car park */
  | { t: 'parked'; place: string; /** for ten minutes */ den: number }
  /** somebody I gave to says thanks */
  | { t: 'thanks'; to: number; line: number }
  | { t: 'bought'; id: ItemId }
  /** somebody bought these people a drink, which is on the table at once */
  | { t: 'round'; ids: string[] }
  | TogetherTold
  | CareerTold
  | ActTold
  | FoodTold
  | OnlineTold
  | KitchenTold
  | EventTold
  | ShootTold
  | LawTold
  | FirmsTold
  | SideTold
  | StandingTold
  | SeasonTold
  | LegacyTold
  | PowerTold
  | CouncilTold
  | StreetTold
  | HomesTold
  | TradeTold
  | GoodsTold
  | CrewTold
  | FieldTold
  | { t: 'full'; what: 'table' | 'town' | 'car' }
  /** this page has another map than the server */
  | { t: 'reload' }
  | SafetyTold;

/** Raise this whenever the map or the tables change. */
export const MAP = 38;

/** A jump: how long it takes in ms, and how far away it is still told. */
export const LEAP = 800, LEAP_SEEN = 70;

/** Close code: the same player connected somewhere else. */
export const REPLACED = 4001;
export const MAX_NAME = 16;
export const MAX_CHAT = 240;
export const MAX_PLAYERS = 100;

/** Strips control and direction-changing characters, collapses spaces. */
export function cleanText(v: unknown, max: number) {
  if (typeof v !== 'string') return '';
  const s = v.slice(0, max * 4).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, max).join('').trim();
}
