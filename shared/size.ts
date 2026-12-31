/** How big the map is, in tiles of a metre, and where Prolet's corner lies on it. */
export const OX = 368;
export const OY = 1040;
export const W = 2848;
export const H = 1584;
/** The part in the north-west with the centre in it: laid in one go, with drawn pieces of 32 by 30. East and south of it there is only ул. Тодосија Паунов, see south.ts. */
export const TOWN = { x: 0, y: 690, w: 544, h: 510 };
/** Where Prolet is inside that part, from its northern edge: for everything that only knows the drawn ground. */
export const TY = OY - TOWN.y;
/** Where the town ends in the east and the south, in metres from Prolet. Beyond, only ул. Тодосија Паунов is open: see open() in paunov.ts. */
export const EDGE = { x: 112, y: 130 };
