/**
 * What is new, for players: opened from the version number in the corner. Newest first, one entry per release.
 * Everybody can read this. Only what a player can see or do now, in general words: see "Changelog in the game" in CLAUDE.md.
 */
export interface Release { v: string; date: string; title: string; news: string[] }
export const CHANGELOG: Release[] = [
  { v: '1.44.3', date: '2026-12-30', title: 'Steady shadows', news: ['People and cars no longer flicker while they move.'] },
  { v: '1.44.2', date: '2026-12-30', title: 'Mind the oil', news: ['The puddle of oil is now under every Alfa Romeo, where it drips from.'] },
  { v: '1.44.1', date: '2026-12-30', title: 'Mind the oil', news: ['Every Alfa Romeo in town has a puddle of oil in front of it.'] },
  { v: '1.44.0', date: '2026-12-30', title: 'The park on the quay', news: ['A small park beside the culture centre: old pines and lindens, long tables in the shade, benches.', 'Its wooden playground has a castle, slides, swings and a seesaw behind a picket fence.', 'Plum trees line the broad walkway along the river.', 'The sign of Два Другара is on the right side of the house.'] },
  { v: '1.42.0', date: '2026-12-30', title: 'Health', news: ['A health bar under your money. Crashes, jumping out of a fast car and being hit by one hurt.', 'Food, drinks and a rest at a table make you feel better.', 'With no health left you wake up at Prolet, and the doctor wants a little money.', 'Get out of a moving car and it rolls on without you.'] },
  { v: '1.38.0', date: '2026-12-30', title: 'Police and a taxi', news: ['From level 3 you can work as a police officer: get into the patrol car and bring people in.', 'The patrol car has a siren with flashing lights: F, or the blue button on a phone.', 'Slow down when the police is around: who speeds and is caught sits in the cell for 30 seconds.', 'A bus station with a taxi full of stickers, and its driver in front of it.'] },
  { v: '1.37.0', date: '2026-12-30', title: 'Shop windows', news: ['Shop windows across town show real rooms: mannequins, shelves, glass doors and lights.', 'By the park the shops sell what their signs say: loudspeakers, toys, glasses, shoes, computers.'] },
  { v: '1.36.0', date: '2026-12-30', title: 'Life on the streets', news: ['A round speedometer shows your speed, how hard you accelerate, and the gear. Cars are much faster.', 'Other cars drive around town. Crashes push cars away and cost a repair.', 'Some car parks cost money. Whoever does not pay risks a ticket, and a car left in the road is towed.', 'Give a little money to people who ask for it.', 'Parking, tickets and gifts fill the town chest. When it is full, the town pays everybody\'s drinks.'] },
  { v: '1.34.0', date: '2026-12-30', title: 'Real cars', news: ['Twenty models one meets in the streets here, from the Golf and the Passat to the good old Yugo.', 'In front of Prolet: a BMW E92, a BMW 520d, a Peugeot 407 and an Alfa Romeo Giulia.', 'Each has its own shape, lamps, wheels and badge.', 'Walk up to a car to see its name, get in and drive: every car in town can be driven.', 'Taxis are yellow Octavias now.'] },
  { v: '1.32.0', date: '2026-12-30', title: 'The sign over the door', news: ['White letters stand on the roof of Prolet, with a glass and a fork cut out of them.'] },
  { v: '1.30.0', date: '2026-12-30', title: 'A new coat for Serdzho', news: ['Serdzho is white with a black head, tan cheeks, brown eyes and a black collar.'] },
  { v: '1.27.0', date: '2026-12-30', title: 'Next to Prolet', news: ['La Cucina has its terrace, and a yard with cars you can drive.', 'The playground has two towers with slides.', 'River stands at the end of the promenade, by the bridge.', 'A wooden pole no longer stands in the road.'] },
  { v: '1.25.0', date: '2026-12-30', title: 'The changelog', news: ['Tap the version number in the corner to read what changed.'] },
  { v: '1.22.1', date: '2026-12-30', title: 'Small changes', news: ['The cell in the police station is free: step in and shut the door.'] },
  { v: '1.22.0', date: '2026-12-30', title: 'The patrol car', news: ['The police car in front of the station can be driven.'] },
  { v: '1.21.0', date: '2026-12-30', title: 'Money, levels and jobs', news: ['Earn money: serve guests in Prolet, walk Serdzho, or drive a taxi from level 5.', 'Drinks have prices. Regulars get their usual for half.', 'Buy a round for your table.', 'Your money and level are under the small map.'] },
  { v: '1.20.0', date: '2026-12-30', title: 'Fast travel and cars', news: ['Hold a spot on the map to travel there.', 'Every parked car can be driven.', 'The front of Prolet looks like the real one.', 'New versions load by themselves, and you stay where you were.'] },
  { v: '1.19.0', date: '2026-12-30', title: 'The police station', news: ['A police station to walk into, with its street and the roundabout.'] },
  { v: '1.18.0', date: '2026-12-30', title: 'Inside Prolet', news: ['The way to the washroom, with a mirror that works.', 'The bar serves the smoking area too.'] },
  { v: '1.17.0', date: '2026-12-30', title: 'Jumping and two thumbs', news: ['Space jumps.', 'On a phone one thumb walks and the other looks around.', 'Prolet has its smoking area, and the town its steep street.'] },
  { v: '1.16.0', date: '2026-12-30', title: 'The town centre', news: ['The town reaches the square with its fountain, six terraces, the bridge and a second park.'] },
  { v: '1.15.0', date: '2026-12-30', title: 'A greener park', news: ['The trees stand where they really are, each of its own kind.', 'Phones show a button for whatever you can do where you stand.'] },
  { v: '1.14.0', date: '2026-12-30', title: 'Hills and sounds', news: ['Real hills and a river valley.', 'Whisper to your table.', 'The river, the birds and the café can be heard.'] },
];
