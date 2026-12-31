/** How big the map is, in tiles of a metre, and where Prolet's corner lies on it. */
export const OX = 1648;
export const OY = 2120;
export const W = 4128;
export const H = 3400;
/** The part with the centre in it: laid in one go, with drawn pieces of 32 by 30. Everything around it is made of sheets, see south.ts. */
export const TOWN = { x: 1280, y: 1770, w: 544, h: 510 };
/** Where Prolet is inside that part, from its western and its northern edge: for everything that only knows the drawn ground. */
export const TX = OX - TOWN.x, TY = OY - TOWN.y;
/** Where the town ends in the east and the south, in metres from Prolet. Beyond, only ул. Тодосија Паунов is open: see open() in paunov.ts. */
export const EDGE = { x: 112, y: 130 };
