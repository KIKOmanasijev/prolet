/** The bar's radio. Everyone hears the same station; `trim` evens out how loud each one broadcasts. */
export interface Station { name: string; plays: string; url: string; trim: number }
export const STATIONS: Station[] = [
  { name: 'Samo MK', plays: 'Само македонско', url: 'https://radiostream.neotel.mk/samomk', trim: 0.85 },
  { name: 'Star Narodna', plays: 'Македонска народна', url: 'https://radiostar.pro/stream/mknarodna.php', trim: 0.9 },
  { name: 'Kanal 103', plays: 'Алтернатива', url: 'https://radiostream.neotel.mk/kanal103', trim: 1 },
  { name: 'Sky Radio', plays: 'Македонски и екс-ју хитови', url: 'https://s1.skyradio.com.mk/;*.mp3', trim: 0.78 },
  { name: 'Sky Retro', plays: 'Стари хитови', url: 'https://s1.skyradio.com.mk/retro.mp3', trim: 0.68 },
  { name: 'Star Radio', plays: 'Екс-ју поп и рок', url: 'https://radiostar.pro/stream/starlive.php', trim: 1.05 },
  { name: 'Bubamara', plays: 'Народна и поп', url: 'https://stream.bubamara.com.mk/live', trim: 1.08 },
  { name: 'Fortuna', plays: 'Поп', url: 'https://radiofortuna.ipradio.mk/;*.mp3', trim: 0.92 },
];
/** station number, and when it was chosen: the newest choice wins everywhere */
export interface Tuned { s: number; at: number }
/** Somebody of the staff who liked the old station better, and which of their complaints we hear. */
export interface Mad { who: 'bartender' | 'waiter'; line: number }
export const MAD_CHANCE = 0.1;
export const cleanStation = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < STATIONS.length ? v : null);
