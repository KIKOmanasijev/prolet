/**
 * Every tree around the park, one by one: x, y in metres from Prolet, and its kind. Positions were estimated by eye from the
 * air (to about two metres) and the kinds from the streets around, on 30 December 2026 (pictures of June 2026, looked at only;
 * see art/town-notes.md). In the middle of the park, where nobody can look, the kinds are partly guessed.
 */
export const LINDEN = 0, BIRCH = 1, PLANE = 2, YOUNG = 3, CHESTNUT = 4, WILLOW = 5, BALL = 6, PLUM = 7;
/** Conifers have their own numbers, as in Prop.v of a 'pine'. */
export const CEDAR = 10, SPRUCE = 11, BLACK = 13;

export const TREES: [number, number, number][] = [
  // The square: two dark ones by the steps, one behind the fountain, the birch at the car park, two ball trees at the path into the park
  [-22, -89, PLANE], [-15.5, -87.5, LINDEN], [5, -90, LINDEN], [20, -96.5, BIRCH], [27, -74.5, BALL], [21, -71.5, BALL],
  // East of the centre for culture: firs and broad crowns
  [13.5, -109.5, CEDAR], [17, -114, CEDAR], [14, -128, SPRUCE], [10.5, -134, YOUNG], [8.3, -140.5, SPRUCE], [4, -147, LINDEN],
  // The park, north-west: chestnuts and lindens behind the kiosks, a tall fir among them
  [-13, -60.5, LINDEN], [-6.5, -57.5, CHESTNUT], [1.5, -57, CHESTNUT], [-12, -48, PLANE], [-5, -48.5, SPRUCE], [2, -47.5, PLANE], [-2, -42, CHESTNUT],
  // North-east: planes and lindens over the parked cars
  [19.5, -61, PLANE], [28, -60, PLANE], [32.5, -61, LINDEN], [29.5, -49, PLANE], [35, -44, LINDEN], [26, -44, PLANE], [22, -38.5, LINDEN],
  // The middle and the south, in front of Prolet: spruces with birches between them, slim maples to the west
  [6, -34, BIRCH], [-7, -28, LINDEN], [22, -30.5, SPRUCE], [33, -33, SPRUCE], [37.5, -29.5, LINDEN], [40.5, -27, LINDEN],
  [-1.5, -17, PLANE], [4, -19.5, PLANE], [10.5, -20.5, PLANE], [19, -18, CHESTNUT], [24.5, -21.5, CEDAR], [13.5, -17, BIRCH], [8, -13, LINDEN], [28, -16, BIRCH], [34, -20, CHESTNUT],
  // Old chestnuts and lindens at the street, on the car park and in front of the villa
  [43, -41, LINDEN], [38.5, -36, LINDEN], [40, -21.5, CHESTNUT], [42, -13, CHESTNUT], [46, -10, SPRUCE], [45, 3.8, SPRUCE], [47.5, 3.6, SPRUCE], [50.5, -12, CHESTNUT], [51.5, -1, CHESTNUT], [53.6, 5, LINDEN],
  // The quay: round lindens between the sunshades, two young ones, and the willow south of Prolet
  [-18.2, -50.4, YOUNG], [-16, -36.4, LINDEN], [-14.5, -23.5, LINDEN], [-13, -18, YOUNG], [-12.5, -12, LINDEN], [-11.5, -5.5, LINDEN],
  [-12, 1.5, LINDEN], [-13, 8, WILLOW], [-13.5, 14, LINDEN], [-14.5, 19.5, LINDEN], [-15.5, 26, YOUNG], [-16.5, 32, LINDEN], [-17.5, 38.5, LINDEN], [-18.5, 45, LINDEN], [-19, 52, LINDEN],
  // The yards behind Prolet
  [15.5, 22, LINDEN], [16.5, 28, YOUNG], [12, 33, LINDEN], [28, 36.5, CEDAR], [35, 35.5, LINDEN], [54, 24.5, LINDEN],
  // The boulevard: lindens over the parked cars with one plum, and the shorter row on the south side
  [-9, 61, LINDEN], [-2.5, 61, LINDEN], [4, 61, LINDEN], [10, 61, LINDEN], [15.5, 61, LINDEN], [20.5, 61, PLUM], [26, 61, LINDEN], [32, 61, LINDEN], [39, 61, LINDEN], [48, 61, LINDEN],
  [4.5, 82, LINDEN], [10, 82, LINDEN], [15.5, 82, LINDEN], [21, 82, LINDEN], [27, 82, LINDEN], [33.5, 82, LINDEN],
  // Along the river on ул. Маршал Тито, young, with white trunks (from the drone panorama); the last before the bridge is a grey willow
  [-69.3, -158.6, YOUNG], [-67, -147.6, YOUNG], [-63, -134, YOUNG], [-61.6, -121.8, YOUNG], [-58.9, -116.8, YOUNG], [-57.8, -111.9, YOUNG], [-56.1, -102.5, YOUNG], [-54.5, -93, YOUNG], [-52.8, -86, YOUNG], [-51, -76.5, WILLOW],
  // In front of the post office, and of the yellow block
  [-61, -51, LINDEN], [-57, -43, LINDEN], [-60, -46, SPRUCE], [-57.5, -36, PLANE], [-57, -27.5, YOUNG], [-59, -20, LINDEN], [-57, -13, LINDEN], [-56, -7, LINDEN],
  [-48.6, 7.5, LINDEN], [-48.8, 12.5, LINDEN], [-51, 30.4, YOUNG],
  // Between the houses across from the park, and further down that street
  [37, -87, PLANE], [38.5, -77, PLANE], [42, -71, YOUNG], [52, -27, YOUNG], [55, -14, YOUNG], [64, 19, YOUNG], [69, 33, YOUNG], [71, 45, YOUNG],
  // South and west along the boulevard: dark red plums, a mulberry and a birch
  [-13, 112, PLUM], [-11, 105, YOUNG], [-72, 63, PLUM], [-86, 63, PLUM], [-81.5, 64, BALL], [-76.5, 64, PLUM], [-94, 63, LINDEN], [-106, 63, PLUM], [-116, 63, LINDEN], [-127, 63, BIRCH], [-134, 63, BIRCH],
  [-145.5, 63.5, BIRCH], [-177.5, 63.5, BIRCH], [-155, 63.5, YOUNG], [-172.3, 63.5, YOUNG], [-182.8, 63.5, YOUNG], [-191.5, 63.5, YOUNG], [-199.8, 63.5, YOUNG], [-209, 63.5, YOUNG], [-216.5, 63.5, YOUNG], [-225, 63.5, YOUNG], [-232, 63.5, YOUNG],
  // And on its other side, ball trees in a row
  [-181, 81, BALL], [-176, 81, BALL], [-171, 81, BALL], [-166, 81, BALL], [-161, 81, BALL], [-156, 81, BALL], [-151, 81, BALL], [-146, 81, BALL], [-141, 81, BALL], [-136, 81, BALL], [-131, 81, BALL], [-126, 81, BALL], [-121, 81, BALL], [-116, 81, BALL], [-111, 81, BALL],
  // Two tall spruces and darker conifers behind the sports hall, at the edge of the lot
  [-166, 105, SPRUCE], [-175.5, 108.5, SPRUCE], [-171, 111, SPRUCE], [-141.5, 101, BLACK], [-140.5, 107, BLACK],
  // In front of the long block south of the roundabout, standing in the paving between the parked cars; three robinias at its east end
  [85.9, 106, LINDEN], [80.3, 106, YOUNG], [74, 106, LINDEN], [66.8, 107, LINDEN], [64.2, 105.4, LINDEN], [57.7, 106, LINDEN], [52.8, 105.4, YOUNG], [99.5, 113.5, LINDEN], [101.5, 119, LINDEN], [102.7, 116, LINDEN],
];
/** No other trees grow here: this part was looked at. */
export const surveyed = (x: number, y: number) => (x > 52 && x < 103 && y >= 84 && y < 123) || (x > -66 && x < 60 && y > -142 && y < 84) || (x > -190 && x < -5 && y > -320 && y < -160 && x < -5 - (-160 - y) * 0.5);
