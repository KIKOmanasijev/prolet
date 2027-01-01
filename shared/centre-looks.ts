import { WEST_TREES } from './vlahov.js';
import type { Look } from './looks.js';

/**
 * The city centre north and west of the park, one description per building, by OpenStreetMap way id.
 * "seen" = on Google Street View (June 2026) or a photo sphere (May 2017), looked at only; "above" = from the satellite view, the
 * rest filled in; "guess" = typical for the town. Paving, steps, kiosks and what OSM does not have: .art/centre-notes.txt.
 */
const ORANGE = '#bd6440', MAROON = '#5a2a28', TILE = '#a8492f', FLAT = '#a19d94';

/** Three brick towers over the cafés: orange brick fins, beige walls between, a dark red edge at the roof. Seen from every side but the west. */
const TOWER: Look = { floors: 8, low: 3.4, tall: 2.85, bay: 3.1, wall: '#cfb68f', base: '#e4e2dc', plinth: '#8f8a80', trim: ORANGE, frame: '#efece5', front: [90, 270], up: ['BwBGwBwB', 'BwGBwGwB', 'GwBBwBwB'], ground: 'SSESSSES', side: '.sBwBs.', yard: 'BwBwBG', rail: 'solid', railing: '#c9b79a', pillars: ORANGE, roof: 'flat', tiles: '#8a4a3c', chimneys: 5, top: { back: 2.4, wall: ORANGE, up: 'wdw', roof: 'gable', tiles: '#7a3a30' }, shops: 'kcokcoxe', ac: 0.35 };
/** The long block of the shopping centre: light grey-beige walls, dark red cladding on the two highest floors that step back. Seen. */
const GTC: Look = { floors: 9, low: 4, tall: 2.85, bay: 3.2, wall: '#d3ccbd', base: '#eceae4', plinth: '#8f8a80', trim: MAROON, frame: '#efece5', front: [90, 270], up: ['BwGBwBwB', 'BwBBwGwB', 'GwBBwBwB', 'BwBGwBwG'], ground: 'SESSESSS', side: '.w.B.w.', yard: 'BwBwBG', rail: 'solid', railing: '#c9c0ae', roof: 'flat', tiles: '#a08f7c', chimneys: 6, top: { back: 1.8, wall: MAROON, up: 'WdWdW', roof: 'flat', tiles: '#6b3a34' }, shops: 'cecokpce', ac: 0.35 };
/** Nobody sees the ground floor behind the arcade: a bare wall. */
const BEHIND: Look['faces'] = { 90: { ground: '.', shops: 'x' } };
/** Ochre apartments across from the mall: long white parapets with a slot, shops with a step below. Seen. */
const OCHRE: Look = { floors: 5, low: 3.4, tall: 2.85, bay: 3.3, wall: '#c08a4a', base: '#8a8378', plinth: '#a8a49a', trim: '#e6e1d5', frame: '#f1efe9', front: [180, 120, 210], up: ['BwWBwW', 'BWwBwW'], ground: 'SESSES', side: '.w.', yard: 'wBwwBw', rail: 'solid', railing: '#e6e1d5', roof: 'flat', tiles: FLAT, chimneys: 6, shops: 'mpkbce', awning: '#e6dcc0', ac: 0.4 };
/** The small pavilions with eight corners on the deck at Димитар Влахов: brown glass over a low brick wall, a dark tin rim. Seen. */
const PAVILION = (wall: string, more: Partial<Look> = {}): Look => ({ floors: 1, low: 3, bay: 2.4, wall, plinth: '#a0522f', trim: '#4a4038', frame: '#5a3f30', front: [270, 0, 180, 90], up: '.', ground: 'SSES', side: 'S', roof: 'hip', tiles: '#5f5a55', rise: 0.8, chimneys: 0, shops: 'cxo', ac: 0.4, ...more });
/** Houses on the slope in the west; from above and typical for the town unless a line says "seen". */
const HOUSE = (wall: string, floors: number, tiles = TILE, more: Partial<Look> = {}): Look => ({ floors, low: 3, tall: 2.85, wall, plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', front: [90], up: 'wBw', ground: 'wDw', side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', roof: 'hip', tiles, chimneys: 1, ac: 0.2, ...more });

export const CENTRE_LOOKS: Record<string, Look> = {
  /* ---- 1: the square with the rice fountain and the shopping centre ---- */
  // Their west side to Димитар Влахов, from north to south: white tin over the shops, dark where the slot club is. Seen; the south end of the third is a guess
  'w852198016': { ...TOWER, faces: { 0: { ground: '=..ESSSEs', shops: '=xxommeex' }, 270: { ground: '=SSSESE', shops: '=xxiioo', fascia: '#e9e7e1', pillars: '#d5d2ca' } } },
  'w852198017': { ...TOWER, shops: 'kkxocxek', faces: { 270: { ground: '=DSEDSS', shops: '=oxhoxx', fascia: ['#e9e7e1', '#e9e7e1', '#e9e7e1', '#e9e7e1', '#34373e', '#34373e'], paint: [null, null, null, null, '#2b2d33', '#2b2d33'], pillars: '#d5d2ca' } } },
  'w852198018': { ...TOWER, shops: 'xokceoxc', faces: { 270: { ground: '=SSESSE', shops: '=xxoiok', fascia: ['#34373e', '#e9e7e1', '#e9e7e1', '#e9e7e1', '#e9e7e1', '#e9e7e1'], paint: ['#2b2d33', null, null, null, null, null], pillars: '#d5d2ca' } } },
  'w852198019': { ...GTC, shops: '=ccecxok', faces: BEHIND }, // from north to south
  'w852198020': { ...GTC, shops: '=ockkkpo', faces: BEHIND },
  'w852198021': { ...GTC, shops: '=cbckkkkkb', faces: BEHIND },
  // Стоковната: white-grey corrugated steel over a dark glass ground floor set back under it, few windows upstairs. Seen from north, east and south
  'w223163136': { floors: 2, low: 3.6, tall: 4.6, bay: 4, wall: '#d5d7d8', base: '#4a4745', plinth: '#8f8a80', trim: '#bfc2c4', frame: '#5b5e62', front: [0, 90], up: ['..W...s.'], ground: 'SESSESSE', side: 'S.SE', yard: 'SSES', roof: 'flat', tiles: '#dcdcd8', chimneys: 0, shops: 'cexcpccc', ac: 0.3, faces: { 0: { ground: '=SSESES', shops: '=qjouuu' }, 90: { ground: '=.SESSVS', shops: '=xmmmjxc' } } }, // to the street from south to north: the side door, the food shop, the jeweller, a shutter, gowns
  // Треска, an apartment house on its own: beige, loggias with ochre parapets to the west. Seen
  'w37879855': { floors: 8, low: 3.2, tall: 2.85, bay: 3.2, wall: '#d9cdb8', base: '#cfc8ba', plinth: '#8f8a80', trim: '#e9e2d2', frame: '#efece5', front: [270, 90], up: ['LwBLwB'], ground: 'SSESSS', side: '.WWW.', yard: '=B..wBw', rail: 'solid', railing: '#b98d5c', roof: 'flat', tiles: FLAT, chimneys: 4, top: { back: 2.5, wall: '#8a7f70', up: 'W.W', roof: 'flat', tiles: '#8d8474' }, shops: 'oecx', ac: 0.3 },
  // A long low shop hall under the trees (Телекабел). Above
  'w849623113': { floors: 1, low: 3.8, bay: 3.4, wall: '#e4e0d6', plinth: '#8f8a80', trim: '#c9c5ba', frame: '#e9e6de', front: [90, 180], up: '.', ground: 'SSES', side: 'S.', roof: 'flat', tiles: '#dedcd5', shops: 'cjkeex', ac: 0.4, faces: { 90: { ground: '=SESESSES', shops: '=ccjjkkee' } } },
  /* ---- north of ул. Маршал Тито ---- */
  'w874438249': { ...OCHRE, shops: 'kmcoec', faces: { 180: { ground: '=ESSEESE', shops: '=mmqqyii' } } }, 'w874438250': { ...OCHRE, shops: 'mpbcek', faces: { 180: { ground: '=SESESES', shops: '=kkmmppm' }, 90: { ground: '=SS.', shops: '=mmx' } } }, 'w874438251': { ...OCHRE, front: [60, 120, 180], shops: 'cckock', faces: { 90: { ground: '=ESSESES', shops: '=chhhkcx' } } },
  // Стопанска банка: blue-grey panels with ribbons of windows, a white ground floor under a red band, a bare wall to the north, a tiled roof; seen across the river
  'w874438252': { floors: 5, low: 3.6, tall: 2.85, bay: 3.4, wall: '#aab1bd', base: '#eceeee', plinth: '#8f9298', trim: '#c3c8d0', frame: '#f0f1f1', front: [60, 90], up: 'RRRR', ground: 'SSSSES', side: '.', yard: 'w.ww', roof: 'hip', tiles: '#a65a40', rise: 2.6, chimneys: 2, shops: 'oooooo', ac: 0.15, faces: { 90: { ground: '=SSSSES', shops: '=oooooo', pillars: '#eceeee', fascia: '#d03040' } } },
  // The tobacconist "Триаголник": a flat grey roof over shutters and fridges; seen from the corner
  'triagolnik': { floors: 1, low: 2.7, bay: 2.2, wall: '#cfcbc2', plinth: '#8f8a80', trim: '#7d8288', frame: '#3f4347', front: [315, 240], up: '.', ground: 'SES', side: 'S.', yard: '.', roof: 'flat', tiles: '#8f9399', eaves: '#5d6268', chimneys: 0, shops: 'mmm', ac: 0 },
  'w874438961': { ...OCHRE, floors: 3, wall: '#cdcdc7', plinth: '#56625e', frame: '#5f6d66', trim: '#8f9a94', front: [322], up: 'www', ground: 'www', side: 'www', yard: 'www', rise: 2.2, roof: 'hip', tiles: '#a65a40' }, // grey offices; seen
  // The bent house: cream, two floors of windows and a red tin mansard above. Seen
  'w874438255': { floors: 2, low: 3.6, tall: 3, bay: 3.1, wall: '#e0d3b4', plinth: '#9a948a', trim: '#efece4', frame: '#f4f3ef', front: [270, 300], up: 'WwW', ground: 'WwDW', side: 'w.w', yard: 'wWw', roof: 'flat', tiles: '#8d8474', top: { back: 0.4, wall: '#a83430', up: '.w.w', roof: 'hip', tiles: '#a83430' }, shops: 'oox', ac: 0.35 },
  // White, with one bay framed in bright green, balconies glazed in on top. Seen
  'w874438256': { floors: 4, low: 3.4, tall: 2.95, bay: 3.2, wall: '#e9e9e6', plinth: '#7d828a', trim: '#6da84a', frame: '#f4f4f2', front: [270], up: ['wWWw', 'wWWw', 'CCCC'], ground: 'DWWW', side: '.', yard: 'wBBw', rail: 'bars', railing: '#c9cac8', roof: 'flat', tiles: FLAT, chimneys: 2, shops: 'ok', ac: 0.5 },
  'w863289759': HOUSE('#ddd6c8', 2, undefined, { front: [142], up: 'wwBB', ground: '=SESE', shops: '=iimm', bay: 2.9 }), // seen
  // Старата касарна, on the hill: roof from above, walls a guess
  'w863360437': { floors: 4, low: 3.6, tall: 3.3, bay: 3.2, wall: '#e3d8bf', plinth: '#8f887a', trim: '#f0ebdf', frame: '#f0ede6', front: [180], up: 'www', ground: 'wwDww', side: 'w.w', roof: 'hip', tiles: '#a5503a', rise: 3, chimneys: 4 },
  // The primary school Ристо Јуруков: dusty red hipped roofs from above; white concrete, brick between it, red edges, seen from the south
  'w874434002': { floors: 2, low: 3.6, tall: 3.5, bay: 3.6, wall: '#edebe5', base: '#a5473c', plinth: '#dedbd2', trim: '#a8453f', frame: '#f0ede6', front: [270, 90], up: 'RRR', ground: 'RRDR', side: 'w.w', roof: 'hip', tiles: '#a2524a', rise: 3, chimneys: 1 },
  'w874434003': { floors: 2, low: 3.6, tall: 3.5, bay: 3.6, wall: '#edebe5', base: '#a5473c', plinth: '#dedbd2', trim: '#a8453f', frame: '#f0ede6', front: [270, 90], up: 'RRR', ground: 'RRDR', side: 'w.w', roof: 'hip', tiles: '#a2524a', rise: 3, chimneys: 1 },

  /* ---- 5: the pavilions on the deck, ул. Димитар Влахов ---- */
  'w852198031': PAVILION('#8d8a86', { trim: '#5d5148', tiles: '#7f8f80', shops: 'cc' }), // ЛЕО, toys; green tin rim; seen
  'w852198034': PAVILION('#e3e1da', { shops: 'q', plinth: '#d9d5cb', frame: '#4f4034' }), 'w852198032': PAVILION('#e3e1da', { shops: 'q', plinth: '#d9d5cb', frame: '#4f4034' }), // Natalija, white brick around dark glass; seen
  'w852198029': PAVILION('#d9c3b0', { shops: 'x', plinth: '#c9c5bb' }), 'w852198030': PAVILION('#a98873', { shops: 'q', plinth: '#c9c5bb', trim: '#4b463f' }), // washed concrete, the barber; seen
  'w852198028': PAVILION('#a34f35', { shops: 'o' }), 'w852198027': PAVILION('#a34f35', { shops: 'k' }), 'w852198026': PAVILION('#a34f35', { shops: 'xq' }), // seen
  'w852198025': PAVILION('#a34f35', { shops: 'g' }), 'w852198024': PAVILION('#a34f35', { shops: 'xo' }), 'w852198023': PAVILION('#a34f35', { shops: 'ox' }), // red brick, brown frames; seen
  // The big grey one over a round cellar wall, an insurance office. Seen
  'w852198022': PAVILION('#8e9299', { low: 3.4, plinth: '#8e9299', trim: '#3a3b42', frame: '#4b4d52', ground: 'S.SW', tiles: '#5b585b', shops: 'o', rise: 1 }),

  /* ---- both sides of ул. Димитар Влахов, further south ---- */
  // Brown tiled house south of the car park of Треска; above
  'w852053044': HOUSE('#ddd6c8', 2, '#96583f', { front: [0], up: 'wWw', ground: 'SSE', shops: 'cxo' }),
  'w1046995306': { floors: 1, low: 3, wall: '#d8d2c6', plinth: '#8f8a80', frame: '#e9e6de', front: [0], up: '.', ground: 'SE', side: '.', roof: 'flat', tiles: '#c2523f', shops: 'x' }, // above
  // Mozzart: black and yellow below, grey above, a green flat roof. Seen
  'w1046921806': { floors: 2, low: 3.6, tall: 3, bay: 3.4, wall: '#c3c6c9', base: '#1d1c1f', plinth: '#8f8a80', trim: '#d9a520', frame: '#e8e8e6', front: [330, 270, 0], up: 'wWwB', ground: 'SSES', side: 'w.w', rail: 'bars', railing: '#8f9499', roof: 'flat', tiles: '#8c9878', shops: 'xx', ac: 0.5 },
  // New apartments, blue-grey with a steep grey tin roof with windows in it. Seen
  // InnoVerse: its door and three panes are drawn in src/three/innoverse.ts, as are the pilasters
  'w1046921807': { floors: 4, low: 3.5, tall: 2.95, bay: 3, wall: '#a3a7b6', base: '#b9bcc2', plinth: '#8b8d92', trim: '#dfe2e6', frame: '#f1f2f4', front: [300, 270], up: ['dBww', 'BBwd', 'BBww'], bays: [[1.2, 1.4, 1.4, 1.4, 1.7, 1.5, 1.3, 2.2]], ground: '=ESSSPSES', sill: 0.15, side: '.w.', yard: 'BwwB', rail: 'glass', railing: '#7d838c', roof: 'flat', tiles: '#a9adb3', top: { back: 1, wall: '#b9bec6', up: 'WdW', roof: 'gable', tiles: '#a9adb3' }, shops: '=ixxxxttx', ac: 0.3 },
  // Grey-blue with Mozzart at its end, the tan house with the farm shop and Вања, the tall grey one with the butcher and Prime. Seen
  'w1046921808': HOUSE('#a9b0c2', 4, '#9fa4ab', { low: 3.5, tall: 2.95, front: [315, 270], up: '=wdBW', bays: [[2.2, 1.8, 2.8, 2.8], [2, 2, 3, 2.8]], ground: '=ESSS', trim: '#dfe2e6', frame: '#f1f2f4', rail: 'glass', railing: '#3a4250', roof: 'flat', top: { back: 1.2, wall: '#9fa4ab', up: 'wWw', roof: 'flat', tiles: '#9fa4ab' }, shops: '=oxoo', yard: 'wBw' }),
  'w1046921809': HOUSE('#d6b68c', 3, '#96583f', { low: 3.4, front: [315, 270], up: '=wBw', bays: [[3.4, 1.6, 2.8, 2.4], [2.6, 5, 2.6]], ground: '=SDSE', rail: 'solid', railing: '#d6b68c', frame: '#8a5a3c', shops: '=mxxo', yard: 'wBw', ac: 0.4 }),
  'dv-prime': HOUSE('#c3c5cb', 4, '#b9bcbe', { low: 3.6, front: [315, 270], up: ['=LRRRR', '=LWWBB', '=LWWBB'], bays: [[2.2, 3, 3, 1.8, 4]], ground: '=ESSES', rail: 'solid', railing: '#e0dabf', frame: '#f4f4f2', base: '#aeb1ba', roof: 'flat', top: { back: 1.6, wall: '#d6d4ce', up: 'WdW', roof: 'flat', tiles: '#b9bcbe' }, shops: '=ommcc', side: '...', ac: 0.3 }),
  // No. 82 behind its garden, ochre with red edges, its two garages; the back from above
  'dv-82': HOUSE('#c58d50', 2, '#a8603f', { front: [315, 270], up: '=WwB', bays: [[2, 3.2, 3.6]], ground: '=.wW', trim: '#b5523c', railing: '#6a2a22', ac: 0 }),
  'dv-82b': HOUSE('#d9c4a0', 2, '#b0704a', { front: [135], up: 'wBw', ground: 'wDw' }),
  'dv-garage': HOUSE('#b9b0a0', 1, '#7c5a48', { low: 3.1, front: [315, 270], bays: [[3.4, 3.4]], ground: '=gg', up: '.', side: '.', yard: '.', frame: '#8a3f30', roof: 'flat', chimneys: 0, ac: 0 }),
  'dv-back': HOUSE('#d8ccb4', 1, '#a8603f', { roof: 'gable', front: [180], ac: 0 }),
  // The ruin: bare brick and timber, nothing in the openings
  'dv-wild': HOUSE('#c6bca6', 2, '#a05a42', { front: [290], up: 'www', ground: 'wDg', base: '#b5ab96', frame: '#5a4638', side: 'w.', yard: '.w.', roof: 'gable', rise: 1.7, ac: 0 }), // behind the ruin, its garden has grown over it
  'dv-shed1': HOUSE('#a58f62', 1, '#8f9292', { low: 2.7, front: [280], up: '.', ground: 'VVA', frame: '#2f6a45', trim: '#2f6a45', side: '.', yard: '.', roof: 'gable', rise: 0.7, chimneys: 0, ac: 0 }),
  'dv-shed2': HOUSE('#8f8d84', 1, '#9a9d9e', { low: 2.7, front: [280], up: '.', ground: 'UUU', frame: '#2f6a45', trim: '#2f6a45', side: '.', yard: '.', roof: 'gable', rise: 0.7, chimneys: 0, ac: 0 }),
  'dv-paint': HOUSE('#dcdcd8', 1, '#7a3038', { low: 3, front: [270], up: '.', ground: '=SES', bays: [[2, 1.3, 2]], shops: '=oxo', side: '.', yard: '.', roof: 'gable', rise: 0.6, chimneys: 0, ac: 0 }),
  'dv-fruit': HOUSE('#8a7f6c', 1, '#d8d7d0', { low: 2.7, front: [275], up: '.', ground: 'UU', side: '.', yard: '.', roof: 'gable', rise: 0.5, chimneys: 0, ac: 0 }),
  'dv-red': HOUSE('#b5202a', 1, '#8f1c24', { low: 2.9, front: [90], up: '.', ground: 'SE', shops: 'mm', frame: '#7a141c', trim: '#7a141c', side: '.', yard: '.', roof: 'flat', chimneys: 0, ac: 0 }), // the little butcher's at the end of the long block
  // The slope behind: place, size and roofs from above, the walls are a guess
  'dv-slope1': HOUSE('#d8cbb0', 1, '#a8654a', { roof: 'gable', front: [180] }), 'dv-slope2': HOUSE('#b9ab92', 1, '#9a6250', { low: 2.5, roof: 'gable', rise: 0.8, front: [180], chimneys: 0, ac: 0 }),
  'dv-slope3': HOUSE('#e2d8c2', 2, '#b0704a', { front: [270] }), 'dv-slope4': HOUSE('#e6dfd0', 1, '#a8505a', { roof: 'gable', front: [180] }),
  'dv-slope5': HOUSE('#d9ccb2', 1, '#9c6450', { front: [0] }), 'dv-slope6': HOUSE('#b5b1a8', 1, '#8f9296', { low: 2.6, roof: 'flat', front: [0], chimneys: 0, ac: 0 }),
  'dv-slope7': HOUSE('#cfc8ba', 1, '#8f8c88', { roof: 'gable', rise: 0.9, front: [180] }), 'dv-slope10': HOUSE('#e2d8c2', 1, '#b0684a', { front: [90], ac: 0 }), 'dv-slope11': HOUSE('#dccdb6', 1, '#b87058', { roof: 'gable', front: [180], ac: 0 }),
  'dv-slope8': HOUSE('#dccfb4', 1, '#b0704a', { roof: 'gable', front: [180], ac: 0 }),
  'dv-slope9': HOUSE('#b9ab92', 1, '#9a6250', { low: 2.4, roof: 'gable', rise: 0.6, front: [270], chimneys: 0, ac: 0 }), 'dv-long': HOUSE('#d3c6ac', 1, '#a8603f', { low: 2.6, roof: 'gable', rise: 0.9, front: [0], chimneys: 0, ac: 0 }),
  // The west side: a plain grey house, a two-storey shop house, then lilac, and the tall ones with galleries; seen
  'w1046255777': HOUSE('#a9a7b0', 2, '#8a5a44', { up: 'w.', ground: '.w' }),
  'w1046255776': HOUSE('#c6bfae', 2, '#9a5a42', { up: 'WB', ground: 'SDS', rail: 'solid', railing: '#a99f8c', awning: '#d9dad8', shops: 'cx' }),
  'w1046255790': HOUSE('#cfc8b8', 2, '#8f5a42', { up: 'Bw' }), 'w1046255791': HOUSE('#a8593c', 3, '#8f5a42', { up: '..w', ground: '.w', side: '.' }), // raw brick gable
  'w1046255789': HOUSE('#dcd6c8', 2), 'w1046255779': HOUSE('#e6dcc2', 2, '#9f5a40', { low: 3.3, front: [120], up: 'wB', bays: [[2, 1.6, 2.2, 1.7]], ground: '=SESE', frame: '#f4f4f0', rail: 'solid', railing: '#e2d6ba', shops: '=bbmm', ac: 0.6 }),
  'w1046255778': HOUSE('#c9b3b2', 3, '#7a3a34', { low: 3.4, front: [120], up: 'BwB', bays: [[3.4, 1.7, 3.4, 1.6]], ground: '=SESD', base: '#a9a6a4', rail: 'solid', railing: '#d2aeac', eaves: '#6e2b2a', shops: '=eeee' }),
  'w1046255780': HOUSE('#d9cdb4', 2, '#a05a3e', { low: 3.4, front: [120], up: 'wBw', bays: [[1.8, 2.8, 1.8, 4.2]], ground: '=DSES', frame: '#857b4e', rail: 'curly', railing: '#1f1f22', shops: '=xttt' }),
  'w1046255782': HOUSE('#d9c9bb', 2, '#b0594a'), 'w1046255781': HOUSE('#d9c9bb', 2, '#b0594a'),
  'w1046255783': HOUSE('#c4c1b9', 2, '#a03a33', { front: [130], up: 'Lww', ground: 'wDw', trim: '#8a3a33', inner: '#b5b2aa' }),
  'w1046255784': HOUSE('#eae8e0', 4, '#a4684a', { low: 3.4, front: [130], up: ['BwwB', 'BBwB'], bays: [[3.6, 1.6, 1.7, 4.4]], ground: '=SEDS', trim: '#a4583f', frame: '#e9e6de', railing: '#6e2b26', shops: '=ppxt', ac: 0.4 }),
  'w1046255785': HOUSE('#eae8e0', 4, '#a4684a', { low: 3.4, front: [130], up: ['BwBw', 'BwBB'], bays: [[2.6, 2.8, 1.7, 3]], ground: '=wSES', trim: '#a4583f', frame: '#e9e6de', base: '#3a3d38', railing: '#6e2b26', shops: '=kkkk', ac: 0.4 }),
  /* ---- the west side of Димитар Влахов, from north to south, and behind it; fronts seen, what lies behind them from above ---- */
  // ул. Иван Иванов-Балашо, the fronts as seen from the street; the first two and the shed from above only
  'ib-solar': HOUSE('#e6dfce', 2, '#8f8c86', { roof: 'gable', rise: 1.4, up: 'BwB' }),
  'ib-twin': HOUSE('#d9d3c4', 2, '#8f9086', { roof: 'gable', rise: 1.4, up: 'wBw' }),
  'ib-north': HOUSE('#c08a62', 2, '#7f7c77', { low: 2.8, bays: [[2, 1], [2, 1]], up: '=Bw', ground: '=ww', rail: 'solid', railing: '#a8623f', trim: '#e0c4a4', roof: 'gable', rise: 1.1 }),
  'ib-cream': HOUSE('#e9e2d2', 3, '#7f7c77', { low: 2.4, bays: [[3, 2.6, 1.6, 1.4]], up: ['=Bw.W', '=Bw.W'], ground: '=ggDw', base: '#cdc4b2', plinth: '#a89a84', frame: '#2f6a48', railing: '#e6e4de', roof: 'gable', rise: 1.1 }),
  'ib-brown': HOUSE('#c99a70', 2, '#7f7c77', { low: 3.2, bays: [[2, 2, 2, 1.6]], up: '=BBBw', ground: '=WWdw', trim: '#e3c9a8', frame: '#b98560', railing: '#eceae4', roof: 'gable', rise: 1.2 }),
  'ib-white': HOUSE('#f0efeb', 2, '#8a847c', { low: 3.2, bays: [[2, 2, 2, 1.4]], up: '=BBBw', ground: '=WWdw', frame: '#5a3a2e', railing: '#6a3a2a', eaves: '#3f3029', roof: 'gable', rise: 1.2 }),
  'ib-wood': HOUSE('#edebe4', 2, '#85827c', { low: 3.2, bays: [[2, 1.6, 2]], up: '=wBB', ground: '=wDW', frame: '#7a4a36', railing: '#eceae4', eaves: '#4a2f22', roof: 'gable', rise: 1.2 }),
  'ib-shed': HOUSE('#cfc4b0', 1, '#a2583c', { low: 2.5, up: '.', ground: 'D', side: '.', yard: '.', roof: 'gable', rise: 0.8, chimneys: 0, ac: 0 }),
  // Between ул. Милан Зечар and ул. Коле Неделков: place, size and roofs from above, the walls are a guess
  'kn-step': HOUSE('#d8cdb6', 2, '#b0704a', { roof: 'hip', front: [180] }),
  'kn-red': HOUSE('#e9e4d8', 2, '#b03a46', { roof: 'gable', front: [180], up: 'wB' }),
  'kn-next': HOUSE('#d2c3a4', 1, '#b0704a', { roof: 'gable', front: [180] }),
  'kn-hip': HOUSE('#e6dfd0', 2, '#a86a4c', { front: [180], up: 'wBw' }),
  'kn-turn': HOUSE('#dccfb4', 2, '#b0704a', { roof: 'gable', front: [180] }),
  'kn-low': HOUSE('#cdbfa6', 1, '#9a5c44', { roof: 'gable', front: [180] }),
  'kn-tin': HOUSE('#f0eee8', 2, '#e8e8e6', { roof: 'gable', rise: 0.6, front: [90] }),
  'kn-yard': HOUSE('#d9cbb0', 2, '#b0704a', { roof: 'hip', front: [180], up: 'wBw' }),
  'kn-dark': HOUSE('#ece8de', 2, '#6a5a58', { roof: 'gable', front: [90] }),
  'kn-grey': HOUSE('#e4dfd2', 2, '#9a958c', { roof: 'gable', front: [90] }),
  'kn-shed': HOUSE('#c9b99c', 1, '#b0704a', { low: 2.6, roof: 'gable', rise: 0.9, front: [180], chimneys: 0, ac: 0 }),
  'dv-hotel': HOUSE('#efeeea', 2, '#b0704a', { low: 3.4, front: [90, 0], bays: [[2.4, 3.2, 3.2, 2.7]], up: ['WWww'], ground: '=EWwW', shops: '=oooo', frame: '#5a3a2e', trim: '#efeeea', eaves: '#4a2c22', side: 'w.w', ac: 0 }),
  'dv-hotel-back': HOUSE('#efeeea', 3, '#b0704a', { up: 'wWw', ground: 'www', frame: '#5a3a2e', trim: '#efeeea', eaves: '#4a2c22', chimneys: 2, ac: 0 }),
  'dv-termosol': HOUSE('#eeeeec', 2, '#a8433c', { low: 3.2, bays: [[2.2, 1.6, 2.6, 1.6]], up: 'w.B.', ground: '=E.SE', shops: '=tqee', plinth: '#b98a70', awning: '#c9ccd0', railing: '#6a6d72', roof: 'gable', rise: 0.9 }),
  'dv-annex': HOUSE('#e6e1d6', 1, '#8a5a44', { low: 2.6, bays: [[3.4, 1.6]], ground: '=SE', shops: '=xx', up: '.', side: '.', yard: '.', roof: 'flat', chimneys: 0, ac: 0 }),
  'dv-cleaner': HOUSE('#cdb083', 2, '#a8684a', { low: 3.2, bays: [[2.7, 1.5, 2.3, 1.4, 2.6]], up: 'Bw.ww', ground: '=SESES', shops: '=ttqqq', rail: 'curly', awning: [null, null, '#2f4a3a', '#2f4a3a', '#2f4a3a'] }),
  'dv-leo': HOUSE('#a3937c', 2, '#b4b2ad', { low: 3.5, bays: [[2, 1.9, 1.4, 1.3, 1.9, 2]], up: 'BBBBBB', ground: '=SSEESS', shops: '=ooouuu', rail: 'solid', railing: '#dcd8cf', roof: 'gable', rise: 1.4 }),
  'dv-david': HOUSE('#c6c6d4', 2, '#b0704a', { low: 3.4, bays: [[3.1, 1.6, 1.7, 1.3]], up: 'B.w.', ground: '=SED.', shops: '=iiii', plinth: '#5b5c62', rail: 'solid', railing: '#a9acb0', roof: 'gable', rise: 1.6 }),
  'dv-beige': HOUSE('#c79f78', 3, '#b0704a', { low: 3.4, bays: [[1.5, 2, 1.1, 1.3, 1.6]], up: ['w.BB.', '.BBB.'], ground: '=DSESE', shops: '=xxxtt', rail: 'solid', railing: '#a58f84', roof: 'gable', rise: 1.6 }),
  'dv-brick': HOUSE('#cfb98c', 3, '#7a5a4c', { low: 3.4, bays: [[2.3, 1.1, 2.3, 2.2, 1.6, 1.1]], up: 'B.wB..', ground: '=SESSD.', shops: '=xxxxxx', trim: '#7a4a40', plinth: '#6a4a40', rail: 'solid', railing: '#cfc5b0', awning: '#8a4a4c', roof: 'gable', rise: 1.8 }),
  'dv-meat': HOUSE('#b9b0a0', 2, '#a8684a', { low: 3.3, bays: [[1.3, 1.8, 1.7, 1.3, 1.5, 1.5, 1.2]], up: '.w.LLG.', ground: '=ESSSSSE', shops: '=xxxmmmm', awning: ['#d5d6d4', '#d5d6d4', '#d5d6d4', '#3f6fb8', '#3f6fb8', '#3f6fb8', '#3f6fb8'], roof: 'gable', rise: 1.6 }),
  'dv-back-1': HOUSE('#dcd2c0', 2, '#a0604a', { front: [180] }), 'dv-back-2': HOUSE('#cfc6b6', 1, '#7a5648', { front: [270], up: '.', ground: 'wDw' }),
  'dv-back-3': HOUSE('#8a6a50', 1, '#e2e2e0', { low: 2.9, front: [180], up: '.', ground: 'WEW', roof: 'gable', rise: 1.5, shops: 'k', chimneys: 0, ac: 0 }), // a restaurant under white canvas
  'dv-back-4': HOUSE('#e0d4bc', 2, '#b9744a', { front: [270] }), 'dv-back-5': HOUSE('#d2cdc2', 2, '#9a958c', { front: [180], roof: 'gable' }), 'dv-back-6': HOUSE('#e2dccf', 2, '#7a5046', { front: [270] }),
  'dv-back-7': HOUSE('#e6e0d4', 2, '#b8605a', { front: [270], roof: 'gable' }), 'dv-back-8': HOUSE('#d9cdb6', 2, '#b0704a', { front: [240] }), 'dv-back-9': HOUSE('#d6d0c4', 1, '#c4565a', { front: [240], up: '.', roof: 'gable' }),
  'dv-back-10': HOUSE('#b5b2aa', 1, '#b9bcc0', { low: 2.5, front: [240], up: '.', ground: 'g', side: '.', yard: '.', roof: 'flat', chimneys: 0, ac: 0 }), 'dv-back-11': HOUSE('#cfcac0', 2, '#8f8c88', { front: [180], roof: 'gable' }),
  'w1046255786': HOUSE('#d9cdb4', 3, '#a4684a', { front: [130], ground: 'SDw', shops: 'c' }),

  /* ---- 6: the houses on the slope and the school; roofs from above, walls a guess unless it says "seen" ---- */
  ...Object.fromEntries(([
    ['w1046255771', '#ddd2bb', 2], ['w1046255772', '#e6dfd0', 2, '#a5583e'], ['w1046255773', '#d6c4a4', 2], ['w1046255774', '#e9e5da', 2, '#9f5a40'], ['w1046255775', '#cbb596', 2],
    ['w903947319', '#c9c2b2', 1], ['w903947318', '#d2c8b4', 1], ['w903947320', '#dcd6c8', 2], ['w903947321', '#e4dccb', 2, '#a5583e'], ['w903947322', '#cfae93', 1],
    ['w915570155', '#dcd6c8', 2], ['w915570156', '#d8c8a8', 2], ['w915570157', '#e6e0d2', 2, '#9f5a40'], ['w915570158', '#cfc6b3', 2],
    ['w1046995286', '#dcd2be', 2], ['w1046995297', '#e6dfd0', 2, '#a5583e'], ['w1046999776', '#d8cfbc', 1, '#9f5a40'], ['w1046999777', '#e4dccb', 2],
    ['w1046999778', '#cfae93', 2], ['w1046999779', '#d9cdb4', 1, '#8f5a48'], ['w1046999780', '#c9b591', 1], ['w1046999781', '#e6e2d8', 1, '#a5583e'],
    ['w1046995287', '#dcd6c8', 2, '#6b4a42'], ['w1046995288', '#d6c4a4', 1, '#9a968c'], ['w1046995289', '#e4dccb', 1, '#8f5a48'], ['w1046995290', '#d9c9a8', 1], ['w1046995291', '#dfd3bb', 2, '#a5583e'],
    ['w1046995292', '#e9e5da', 2, '#a5583e'], ['w1046995299', '#cfc8b8', 1], ['w1046995300', '#cfc8b8', 1], ['w1046995301', '#ddc9ab', 2, '#a8674a'],
    ['w1046998498', '#dcd2be', 2], ['w1046998499', '#d8c8a8', 2, '#a5583e'], ['w1046998500', '#e4dccb', 1], ['w1046998501', '#cfc6b3', 1, '#9f5a40'],
    ['w902544039', '#dcd6c8', 2], 
  ] as [string, string, number, string?][]).map(([id, wall, floors, tiles]) => [id, HOUSE(wall, floors, tiles)])),
  'w1046995293': HOUSE('#dcd9d2', 2, '#cfcabd', { roof: 'flat', front: [180] }), // a flat pale concrete roof
  // New apartments on the boulevard: white with grey-beige frames, orange-red loggias, shops under white awnings. Seen
  'w849616410': { floors: 8, low: 3.8, tall: 2.9, bay: 3.2, wall: '#e8e8e6', base: '#d9d8d4', plinth: '#8f8a80', trim: '#a0958a', frame: '#f4f4f2', front: [180], up: ['wRLwtB', 'wRLwBw'], ground: 'SSESSSESESEE', side: 'BwB', yard: 'wBwB', rail: 'bars', railing: '#4a4c50', roof: 'flat', tiles: '#b9bab8', chimneys: 5, shops: '=eeeeueekkppm', awning: ['#f1f0ec', '#f1f0ec', '#2f6b4a', '#f1f0ec', '#f1f0ec', null, null, '#f1f0ec', '#f1f0ec', null, null, '#3f7fc4'], ac: 0.3 },
  // Bare brick, three floors, flower boxes. Seen
  // The corner opposite Уни-Конзум: brick that never got its plaster over a ground floor of bare render, balconies that run round the corner. Seen from both streets
  'w902544037': { floors: 3, low: 3.4, tall: 2.95, wall: '#9c5440', base: '#a79c8a', plinth: '#8f8678', trim: '#b9b2a6', frame: '#f0ede6', front: [0], up: '=BwB', ground: '=DwwD', bays: [[3, 2, 3, 2.6], [5, 3, 2.6]], rail: 'bars', railing: '#8a4038', side: '=wB', yard: 'w.w', roof: 'flat', tiles: '#8f8a80', shops: '=xxxx' },
  'w902303369': { floors: 2, low: 3, tall: 2.9, bay: 3.4, wall: '#d9d3c4', plinth: '#8f8a80', trim: '#c9c2b2', frame: '#f0ede6', front: [90], up: '=BBB', ground: '=wDw', rail: 'bars', railing: '#b9b6ae', side: 'w.w', yard: 'w.w', roof: 'hip', tiles: '#a5603f', rise: 1.8, chimneys: 2 }, // beige, a balcony from end to end
  'dv-lola27': { floors: 2, low: 2.9, tall: 2.7, bay: 3.4, wall: '#ebe9e2', plinth: '#b5b0a4', trim: '#33363a', frame: '#4a4d52', front: [90], up: '=w.w', ground: '=DwDw', rail: 'bars', side: 'w.', yard: 'w.', roof: 'gable', tiles: '#b0664a', rise: 2, eaves: '#33363a', chimneys: 1 },
  'dv-lolagarage': { floors: 1, low: 2.7, wall: '#7f9391', plinth: '#8f8a80', trim: '#a9a69c', frame: '#8a3a34', front: [0], up: '.', ground: '=g', side: '.', yard: '.', roof: 'flat', tiles: '#a5a197' },
  'dv-lolashed': { floors: 1, low: 2.5, wall: '#b9b8b2', plinth: '#8f8a80', trim: '#a9a69c', frame: '#dcdad4', front: [90], up: '.', ground: '=g.', side: '.', yard: '.', roof: 'flat', tiles: '#d6d6d2' },
  'dv-lolafront': { floors: 1, low: 2.9, wall: '#b3a797', plinth: '#9a8f80', trim: '#7a3a34', frame: '#5a3a2c', front: [90], up: '.', ground: '=ES', bays: [[1.6, 2.3]], side: '.', yard: '.', roof: 'flat', tiles: '#9a948a', terrace: '#6b4a38', shops: '=xx' },
  'w902303368': { floors: 3, low: 3, tall: 2.9, wall: '#a5563c', base: '#b7b4ac', plinth: '#8f8a80', trim: '#8a7f74', frame: '#eceae4', front: [90], up: ['=GGw', '=.B.'], ground: '=DDw', rail: 'solid', railing: '#b7b4ac', side: 'w..w', yard: 'w.w', roof: 'gable', tiles: '#b0664a', rise: 2, chimneys: 1 },
  // The corner with the bookshop and Уни-Конзум: whitewashed, a band of windows upstairs, red tin awning; behind it the hall under a wide red roof. Seen from the north
  'dv-unikonzum': { floors: 2, low: 2.75, tall: 2.75, bay: 3.8, wall: '#e0ddd4', plinth: '#8f8a80', trim: '#dedbd2', frame: '#8d8f90', front: [0, 270], up: 'LLL', ground: 'SES', rail: 'bars', railing: '#c4c7c8', inner: '#d8d5cb', eaves: '#e4e1d8', side: '.', yard: 'w.w', roof: 'flat', tiles: '#8b8a84', shops: '=oxo' },
  'w183984199': { floors: 2, low: 3.1, tall: 2.9, bay: 3.6, wall: '#dedbd3', plinth: '#8f8a80', trim: '#b9b4a8', frame: '#6f7376', front: [0], up: '=RR.', ground: '=wDSES', bays: [[2.8, 3, 3, 3, 3], [6.5, 5.5, 2.8]], side: 'w.', yard: 'w.w', roof: 'flat', tiles: '#a09a8e', shops: '=ooooo' },
  // The hall: seven wide windows over a low ground floor: store rooms, the pizzeria, the music school in black tiles, the burek shop
  'w183984204': { floors: 2, low: 3.9, tall: 4.4, bay: 3.8, wall: '#d9d5ca', plinth: '#8f8a80', trim: '#c9c4b8', frame: '#8d8f90', front: [0], up: '=RRRRRRR', ground: '=wDwwwSS', bays: [[3.4, 3.4, 3.7, 3.6, 3.5, 4.1, 4.6], [3.4, 3.4, 3.7, 3.6, 3.5, 4.1, 4.6]], paint: [null, null, '#8d8f92', '#8d8f92', '#8d8f92', '#22262a', '#22262a'], side: '.', yard: 'RR', roof: 'gable', tiles: '#b04a3c', rise: 1.2, shops: '=xxxxxab' },
  'dv-hallside': { floors: 2, low: 3.2, tall: 2.9, bay: 4, wall: '#d6cfc2', plinth: '#8f8a80', trim: '#8a3a34', frame: '#8d8f90', front: [], up: '.', ground: '.', side: '.', yard: '.', roof: 'gable', tiles: '#b04a3c', rise: 0.7 },
  'dv-hallporch': { floors: 1, low: 3, bay: 4, wall: '#e6e3da', plinth: '#8f8a80', trim: '#cdc8bc', frame: '#8d8f90', front: [0], up: '.', ground: 'g', side: '.', yard: '.', roof: 'flat', tiles: '#8f8c84' },
  'w1046914121': { floors: 1, low: 2.8, wall: '#7a5a3e', trim: '#5a4030', front: [0, 90, 180, 270], up: '.', ground: '.', roof: 'hip', tiles: '#7a4a38', rise: 1.4 }, // a gazebo; build it open
  // The grammar school: long, three floors, a brown-grey roof with solar panels; roof from above, walls a guess
  'w183984202': { floors: 3, low: 3.6, tall: 3.4, bay: 3.8, wall: '#e0ddd6', plinth: '#8f8a80', trim: '#d98a63', frame: '#eceae4', front: [90, 270], up: 'RRR', ground: 'RRDRR', side: '.w.', roof: 'gable', tiles: '#93806f', rise: 1.8, chimneys: 1 },

  /* ---- 4: the houses along Кеј на Револуцијата that OSM lacks; outlines are in .art/centre-notes.txt ---- */
  // North of it, measured in June 2026 in the same way: from the workshop under the vine to the bank
  'quay-22': { floors: 1, low: 3.5, wall: '#a39a8c', trim: '#8a8378', frame: '#6b5a4a', front: [270], up: '.', ground: '=.DSS.', bays: [[0.5, 1.1, 1.4, 1.4, 0.5]], sill: 0.4, side: '.', roof: 'flat', tiles: FLAT, terrace: '#cfcbc0', behind: { wall: '#a8492f', roof: '#5a4a3c' }, shops: '=o' },
  'quay-1': HOUSE('#dcc68c', 3, '#a65a40', { low: 3.5, front: [270], base: '#d8c9a0', plinth: '#a39a88', sill: 0.35, up: ['=wBwB', '=wBww'], ground: '=.SSE.DS.D.SES.', bays: [[0.5, 1.5, 1.6, 1.3, 0.6, 1.3, 2.6, 0.8, 1.2, 0.5, 1.3, 1.3, 2.1, 0.4], [3.4, 4.2, 2.6, 6.8], [3.1, 5.3, 4.3, 4.3]], paint: [null, null, null, null, null, null, null, null, null, '#7a3f30', '#7a3f30', '#7a3f30', '#7a3f30', '#7a3f30'], trim: '#4a3a30', rail: 'curly', railing: '#3a3632', roof: 'gable', rise: 2.2, shops: '=oooooooooooooo', ac: 0.5 }), // a surveyor, a photographer, motorbikes
  'quay-2': HOUSE('#ddd3bf', 3, '#a65a40', { low: 3.6, front: [270], base: '#eeeeea', plinth: '#eeeeea', sill: 0.7, up: '=BB.', ground: '=.SSE.ESS.', bays: [[0.6, 1.1, 0.95, 0.8, 0.5, 0.8, 1.5, 1.4, 0.85], [3.6, 3.3, 1.6], [3.6, 3.3, 1.6]], trim: '#b98a4a', rail: 'curly', railing: '#a8a59c', shops: '=k', ac: 0.5 }), // Blagica Kitchen
  'quay-20': { floors: 1, low: 3.5, wall: '#a8a296', trim: '#a8a296', frame: '#b5452e', front: [270], up: '.', ground: '=.g.', bays: [[0.2, 2.4, 0.2]], side: '.', roof: 'flat', tiles: FLAT, terrace: '#cdb98a', behind: { wall: '#cfc6b4', roof: '#5d6468' } },
  'quay-3': HOUSE('#e6e0d4', 4, '#a65a40', { low: 3.4, front: [270], base: '#cdbcc0', plinth: '#c3b1b5', sill: 0.45, up: '=BB.', ground: '=.SSE.ESS.', bays: [[0.45, 1.2, 1.2, 0.9, 0.65, 0.8, 1.75, 1.5, 0.85], [3.9, 3.8, 1.6], [3.9, 3.8, 1.6], [3.9, 3.8, 1.6]], trim: '#b9b3a8', rail: 'solid', railing: '#d9d6cd', shops: '=o', rise: 1.8, ac: 0.3 }), // Галерија Џани
  'quay-19': HOUSE('#e2ddd0', 2, '#b0563c', { low: 3.1, tall: 2.6, front: [270], base: '#e6dcd6', plinth: undefined, sill: 0.15, up: '=.W.', ground: '=.ES.', bays: [[0.3, 1.1, 1.7, 0.3], [0.5, 2, 0.9]], roof: 'gable', rise: 1, shops: '=oooo', ac: 0.6, chimneys: 0 }), // flowers
  'quay-21': HOUSE('#dcdcd8', 2, FLAT, { roof: 'flat', low: 3.6, tall: 3.2, front: [270], base: '#8d8a84', plinth: '#d8d6d0', sill: 0.3, up: '=RW', ground: '=.SS.D.', bays: [[0.35, 0.7, 2.7, 0.3, 1.2, 0.45], [4.1, 1.6]], frame: '#8a7448', eaves: '#6b665e', trim: '#e6e6e2', shops: '=c', awning: [null, '#e9ebe8', '#e9ebe8', null, null, null], ac: 0 }), // a dentist over a clothes shop
  'quay-4': HOUSE('#d6c8a8', 2, FLAT, { roof: 'flat', low: 3.6, tall: 3.6, front: [270], base: '#8a5f42', plinth: '#8a5f42', sill: 0.2, up: '=BBB', ground: '=SSSE.ESS.', bays: [[1.1, 1.1, 2.35, 1.05, 0.8, 1.05, 1.35, 1.45, 0.35], [2.4, 4.2, 4]], eaves: '#d6c8a8', trim: '#7a4a38', rail: 'bars', railing: '#b9b5ab', shops: '=ccccccccc', awning: ['#e3d8cb', '#e3d8cb', '#e3d8cb', null, null, '#e9e4d6', '#e9e4d6', '#e9e4d6', null], ac: 0.7 }), // Intimo, Сарита
  'quay-5': { floors: 1, low: 3.7, wall: '#e6e4de', trim: '#b9bcc0', frame: '#b9bcc0', front: [240], up: '.', ground: '=S.E.SE.D', bays: [[1.86, 0.25, 0.75, 0.2, 1.7, 0.8, 0.3, 0.95]], sill: 0.2, side: '.', roof: 'hip', rise: 0.7, tiles: '#8a5a48', chimneys: 0, shops: '=gggggjxx' }, // fashion·iva
  'quay-6': HOUSE('#e2ddd0', 3, '#96583f', { low: 3.7, front: [240], base: '#e6e4de', plinth: '#a5a8ac', sill: 0.3, up: '=BBBL', ground: '=.SSSE.SSS..ESS.', bays: [[0.5, 1.3, 1.2, 0.5, 1.4, 0.6, 1.45, 1.45, 1.5, 0.7, 0.3, 0.35, 1, 1.4, 1.52], [3.6, 3.6, 3.7, 4.27], [3.6, 3.6, 3.7, 4.27]], trim: '#6b3a2c', rail: 'bars', railing: '#7a4034', shops: '=oooooooooooccccc', awning: [null, null, null, null, null, null, null, null, null, null, null, '#dfe3df', '#dfe3df', '#dfe3df', null], ac: 0.4 }), // the bank, bags and hats beside it
  // From here on, north to south, seen house by house in June 2026; the first letter is the northern end
  'quay-18': { floors: 1, low: 3.5, wall: '#8f8c86', trim: '#b9b5ab', frame: '#6b5a42', front: [240], up: '.', ground: '=SED.', bays: [[1.9, 0.95, 1.6, 0.3]], paint: ['#1f2126', '#1f2126', null, null], sill: 0.4, plinth: '#1f2126', side: '.', roof: 'flat', tiles: FLAT, terrace: '#c9cbcb', behind: { wall: '#d6d2c8' }, shops: '=x', awning: ['#dfd3c8', '#dfd3c8', null, null] },
  'quay-17': HOUSE('#d6d2c8', 3, FLAT, { low: 3.5, front: [240], roof: 'flat', base: '#8f8c86', plinth: '#a19d95', sill: 0.5, up: ['=.L', '=sL'], ground: '=.SSE.', bays: [[0.75, 1.9, 1.95, 0.85, 0.5], [2, 4.1], [2, 4.1]], inner: '#5a4038', rail: 'glass', railing: '#b9bdc0', shops: '=q', awning: [null, '#e6d9a8', '#e6d9a8', '#e6d9a8', null], frame: '#8a7448' }), // Emma Luxe
  'quay-7': HOUSE('#e4e3de', 4, '#5f6d46', { vault: '#5f6d46', low: 3.6, front: [240], base: '#dcdad4', plinth: '#c9c6c0', sill: 0.5, up: '=BBB', ground: '=.SSE.DSS.', bays: [[0.3, 1.8, 1.7, 1.5, 0.85, 1.1, 1.25, 2.4, 0.3], [3.6, 2.8, 4.8], [3.6, 2.8, 4.8], [3.6, 2.8, 4.8]], frame: '#6b5a42', rail: 'solid', railing: '#7b7d80', trim: '#e6e4de', roof: 'flat', shops: '=ooooooooo', awning: [null, '#b9c0c6', '#b9c0c6', null, null, null, null, null, null], ac: 0.4 }), // Метфил; round balconies, here straight ones
  'quay-16': HOUSE('#dcdad2', 2, FLAT, { roof: 'flat', low: 3.5, front: [240], base: '#d2cfc7', sill: 0.12, plinth: undefined, up: '=LL.', ground: '=.SSE.SS.SE.D', bays: [[0.3, 1.2, 1, 1.1, 0.4, 1.3, 1.25, 0.3, 1.65, 0.75, 0.6, 1.1], [4.2, 4.2, 3.3]], inner: '#6b3a36', rail: 'solid', railing: '#b5aea0', shops: '=uuuuuuuuoooo', awning: [null, '#f1efe9', '#f1efe9', '#f1efe9', null, '#f1efe9', '#f1efe9', null, '#e6dfb8', '#e6dfb8', null, null], ac: 0 }), // Unik Kids, a hairdresser
  'quay-8': HOUSE('#d2cfc7', 1, FLAT, { low: 3.5, front: [240], plinth: '#b9bcc0', sill: 0.4, up: '.', ground: '=.SSE.', bays: [[0.3, 1.35, 1.35, 1.15, 0.45]], frame: '#3a4a5a', roof: 'flat', terrace: '#cfcbc0', rail: 'solid', behind: { wall: '#cbb98c', cloth: '#24493c' }, shops: '=x', awning: [null, '#e6dfb8', '#e6dfb8', '#e6dfb8', null] }), // blue curtains, green nets on the terrace
  'quay-9': HOUSE('#cbb98c', 2, FLAT, { roof: 'flat', low: 3.4, front: [240], base: '#8d857a', plinth: undefined, sill: 0.12, up: '=sLL.', ground: '=.SSE.SSE.', bays: [[0.6, 1.45, 1.45, 1, 0.75, 1.45, 1.45, 1, 0.6], [1.5, 3.5, 3.5, 1.6]], inner: '#7a4038', rail: 'curly', railing: '#2f3033', shops: '=c', awning: [null, '#d9d0bd', '#d9d0bd', '#d9d0bd', null, '#d9d0bd', '#d9d0bd', '#d9d0bd', null], ac: 0 }), // Boutique Queen
  'quay-10': HOUSE('#8d857a', 1, FLAT, { roof: 'flat', low: 3.4, front: [240], plinth: undefined, sill: 0.12, up: '.', ground: '=.SE.D.', bays: [[0.35, 1.6, 0.95, 0.35, 1.05, 0.6]], terrace: '#2f3033', rail: 'curly', behind: { wall: '#cdbd9a' }, shops: '=x' }), // papered up; a vine on the terrace
  'quay-11': HOUSE('#d9cdc2', 3, '#4a4a4d', { low: 3.4, tall: 2.7, front: [240], plinth: '#8d7b6b', sill: 0.55, up: ['=LW', '=wBw'], ground: '=.SSE.ESS.', bays: [[0.75, 1.73, 1.65, 0.8, 0.65, 0.7, 1.6, 1.65, 0.7], [5.3, 5.2], [3.4, 3.7, 3.4]], inner: '#d3c6b8', trim: '#b9a48e', frame: '#3a322c', rail: 'solid', railing: '#d9cdc2', roof: 'hip', rise: 1.8, shops: '=ccccooooo', ac: 0.5 }), // Марко Текстил, Bruno
  'quay-15': HOUSE('#ddd2c6', 3, '#4a4a4d', { low: 3.4, tall: 2.7, front: [240], plinth: '#8d7b6b', sill: 0.25, up: ['=L', '=ssss'], ground: '=.D.SE.', bays: [[0.65, 0.95, 0.3, 1.5, 0.9, 0.35]], inner: '#d3c6b8', trim: '#b9a48e', rail: 'solid', railing: '#ddd2c6', roof: 'hip', rise: 1.4, shops: '=c', ac: 0 }), // Soho
  'quay-12': HOUSE('#d3cec3', 2, FLAT, { roof: 'flat', low: 3.7, tall: 3, front: [240], base: '#17181b', plinth: undefined, sill: 0.12, up: '=L.W.', ground: '=.SES.ESS.', paint: ['#5a4038', '#5a4038', '#5a4038', '#5a4038', null, null, null, null, null], bays: [[0.35, 2.05, 0.9, 0.9, 0.6, 0.9, 1.8, 1.8, 0.6], [4.6, 1.2, 2, 2.6]], inner: '#6b3a32', rail: 'glass', railing: '#5a3630', shops: '=xoooxgggx', awning: [null, null, null, null, '#8d8d8f', '#8d8d8f', '#8d8d8f', '#8d8d8f', '#8d8d8f'], ac: 0 }), // Кокотекс, Oscar d-t
  'quay-14': HOUSE('#23242a', 1, FLAT, { roof: 'flat', low: 3.4, front: [240], plinth: undefined, sill: 0.12, up: '.', ground: '=D.ES.', bays: [[1.1, 0.3, 0.8, 1.5, 0.75]], trim: '#4a4f5a', frame: '#e8e8e6', terrace: '#3a3c40', behind: { wall: '#b9b3a7', roof: '#4a4640' }, shops: '=c' }), // Petar & Marko
  'quay-13': HOUSE('#cfcac0', 3, '#4a4541', { low: 3.4, front: [240], base: '#343949', clad: '#343949', plinth: undefined, sill: 0.1, up: '=BW.', ground: '=.SE.SS.E.', bays: [[0.45, 2.05, 0.95, 0.9, 1.35, 1.35, 0.35, 1.1, 0.6], [3.9, 2.8, 2.7], [3.9, 2.8, 2.7]], rail: 'curly', railing: '#c9c9c4', rise: 1.6, shops: '=xqqxuuxux', ac: 0 }), // Natura Therapy, Little Baby
  // The slopes, from the drone panorama: storeys, colours and roofs seen, windows and balconies typical for the street
  'hill-a': HOUSE('#cdb27a', 2, '#8f8c86', { roof: 'gable', front: [0, 180], up: 'wBw' }),
  'hill-b': HOUSE('#d3b682', 2, '#85827d', { roof: 'gable', front: [0, 180], up: 'BwB', rail: 'stone', railing: '#b3a894', base: '#a59c8c' }),
  'hill-c': HOUSE('#dab87c', 2, '#d5d9da', { roof: 'gable', front: [0, 180], up: 'BwW', ground: 'wDw', trim: '#4a3a34', railing: '#eceae4' }), // seen from the lane
  'hill-d': HOUSE('#dcb866', 2, '#b8444a', { roof: 'gable', front: [0, 180], up: 'wBw', trim: '#4a3a34' }),
  'hill-f': HOUSE('#cdb98a', 3, '#8f8c86', { roof: 'gable', front: [180], up: 'BwB' }),
  'hill-g': HOUSE('#eeece6', 3, '#c6cacc', { roof: 'gable', front: [180], up: 'BBB', ground: 'wgD', side: 'wB', trim: '#3f4246', railing: '#6f7478', ac: 0.5 }), // white, with long grey balconies; seen
  'hill-h': HOUSE('#ded6c4', 3, '#85827d', { roof: 'gable', front: [180], up: ['BBw', 'LLL'], ground: 'gwD', trim: '#5a3426', rail: 'stone', railing: '#ecebe6', inner: '#5a3426' }), // brown wooden arches over its balcony; seen
  'hill-i': HOUSE('#c9a879', 3, '#b06038', { roof: 'gable', front: [180], up: 'BwB', ground: 'wDg' }),
  'hill-j': HOUSE('#d9d3c4', 2, '#a83a40', { roof: 'gable', up: 'wBB' }),
  'hill-l': HOUSE('#dcbf92', 1, '#8f8c86', { roof: 'gable', front: [90], ground: 'wWD', base: '#dcbf92', trim: '#5a3a2a', plinth: '#9a4a34', rise: 1.5 }), // one floor, ochre; seen
  'hill-m': HOUSE('#a9694a', 2, '#b5683a', { roof: 'hip', front: [0, 90], up: 'BwB' }),
  'hill-n': HOUSE('#e6e1d5', 2, '#8f8c86', { roof: 'gable', front: [90], up: 'wBw' }),
  'hill-o': HOUSE('#e9e6de', 2, '#b8656a', { roof: 'gable', front: [180], up: 'wBw' }),
  'hill-p': HOUSE('#ece2da', 2, '#8f8c86', { roof: 'gable', front: [90], up: 'BBw', ground: 'wDw', railing: '#c0483c', trim: '#5a3a34' }), // pink, red railings; seen
  'hill-q': HOUSE('#e6cfa2', 3, '#a8683f', { roof: 'gable', front: [90], up: 'wGw', ground: 'wDg', trim: '#8f8a80' }), // seen
  'hill-r': HOUSE('#d8d2c2', 3, '#8f8c86', { roof: 'gable', front: [180], up: 'wBw' }),
  'hill-t': HOUSE('#cfc6b2', 3, '#8f8c86', { roof: 'gable', front: [180], up: 'BwB' }),
  'hill-u': HOUSE('#a9694a', 2, '#a8623f', { roof: 'gable', front: [270], up: 'wBB' }),
  'hill-v': HOUSE('#e4e0d6', 3, '#8f8c86', { roof: 'gable', front: [270], up: 'wBw' }),
  'hill-x': HOUSE('#e0dbce', 3, '#8d6a68', { roof: 'gable', front: [270], up: 'BwB' }),
  'hill-y': HOUSE('#dcd6c8', 3, '#9a8c7e', { roof: 'gable', front: [270], up: 'wBB' }),
  'hill-sa': HOUSE('#d6ccb6', 2, '#968f82', { roof: 'gable', front: [180], up: 'wBw' }), 'hill-sb': HOUSE('#dccba2', 3, '#8f8c86', { roof: 'gable', front: [180], up: 'BwB' }),
  'hill-sc': HOUSE('#e6dccb', 1, '#c04a4c', { roof: 'gable', front: [150], ground: 'wDW', rise: 1.4 }),
  'hill-sd': HOUSE('#6a4630', 1, '#b5583a', { low: 2.5, roof: 'gable', front: [90, 270], up: '.', ground: 'U', side: '.', yard: '.', trim: '#5a3a28', rise: 1.1, chimneys: 0, ac: 0 }), // a timber carport; seen
  'hill-na': HOUSE('#eeeeec', 4, '#c23b40', { roof: 'gable', up: 'wBw' }),
  'hill-nb': HOUSE('#e6e3da', 4, '#a8583c', { roof: 'gable', up: 'BwB' }),
  'hill-nc': HOUSE('#d9d2c0', 2, '#a8a294', { roof: 'flat', up: 'wBB' }),
  'hill-nd': HOUSE('#dccb98', 3, '#a8a294', { roof: 'flat', up: 'wBw' }),
  'hill-ne': HOUSE('#d5d3cd', 3, '#a8a294', { roof: 'flat', up: 'BwB' }),
  'hill-wa': HOUSE('#d9d3c4', 2, '#a8583c', { roof: 'hip', up: 'wBB' }),
  'hill-wb': HOUSE('#efeeea', 2, '#b5583a', { roof: 'hip', up: 'wBw' }),
  'hill-wc': HOUSE('#dcd6c8', 1, '#b5583a', { roof: 'hip', up: 'BwB' }),
  'hill-wd': HOUSE('#e4dcc6', 2, '#b5583a', { roof: 'gable', up: 'wBB' }),
  /* ---- ул. Димитар Влахов south of InnoVerse, and its roundabout; from the street (June 2026), backs and roofs a guess. West side first ---- */
  'w1046255787': HOUSE('#e2b95c', 2, '#8a4a38', { front: [130, 215], up: 'wBw', ground: 'SSS', base: '#8d8f90', trim: '#8a3a30', shops: 'ox', awning: '#e2b95c' }),
  'w1044336431': HOUSE('#cbbfa8', 2, '#8f5a48', { front: [123, 30], up: 'w.w', ground: 'SDS', shops: 'x' }),
  'w1044336430': HOUSE('#dccbab', 2, '#a4583f', { front: [123], up: 'wBww', ground: 'SSDS', shops: 'tt', awning: '#c8502c', ac: 0.7 }),
  'w1044336429': HOUSE('#e8e2d4', 2, '#574640', { front: [123], up: 'LLw', ground: 'SEDS', base: '#4a4644', shops: 'qx', awning: '#8a4032' }),
  'w1044336428': HOUSE('#a39a88', 1, '#a4583f', { front: [110], up: '.', ground: 'w.D', roof: 'gable' }),
  'w1044336427': HOUSE('#d9cfd0', 2, '#8f5a48', { front: [110], up: 'WwW', ground: 'wSD', frame: '#4a3228', shops: 'f', ac: 0.6 }), // the photo shop, seen
  'w1044336425': HOUSE('#cdbb9c', 2, '#a4583f', { front: [110], up: 'BBw', ground: 'SVS', base: '#7a5a40', railing: '#6a4a34', shops: 'tt', ac: 0.6 }),
  // The long block: pale walls with red ones behind solid white balconies; a butcher, a shop for orthopaedic aids, clothes. Seen
  // The long block, its shops from south to north as one sees them from the street
  ...Object.fromEntries(([['w1046997903', '=SSDS', [4.8, 4.8, 2.3, 5], '=mmxu'], ['w850506520', '=SSSDS', [3, 3.5, 3.5, 3, 5.8], '=cooxm'], ['w850506521', '=SSDSS', [2.9, 3.6, 2.4, 3.1, 4.9], '=qqxoo']] as [string, string, number[], string][]).map(([id, ground, bays, shops]) => [id, HOUSE('#dcd8d0', 5, '#8f5a48', { front: [90], low: 3.4, up: ['BwBw', 'wBwB'], ground, bays: [bays], base: '#d8d2c6', trim: '#b4584a', rail: 'solid', railing: '#e6e3dc', shops, ac: 0.4 })])),
  // East side
  'w1051576227': HOUSE('#a65a3e', 4, '#9f5a40', { front: [303], low: 3.4, up: 'Lwwww', ground: 'SSES', base: '#b5b1a8', trim: '#9a968e', frame: '#f4f2ec', shops: 'xox', chimneys: 0, ac: 0 }), // never plastered
  'vlahov-88': HOUSE('#ecd28c', 3, '#8a3a30', { front: [298], low: 3.6, up: '=wwWB', bays: [[1.7, 1.7, 3, 2.2], [1.4, 1.4, 3, 2.8]], ground: '=DDES', shops: '=xxoo', base: '#cfc8b4', trim: '#d9a23c', railing: '#7a2f28', rail: 'curly', side: 'wWw', rise: 2.2, ac: 0.3 }), // the dentist, its round corner is in src/three/vlahov.ts
  'w1046995298': HOUSE('#d8d6ce', 2, '#a4583f', { front: [289], low: 3.2, up: 'wBw', ground: 'SES', shops: 'mmm', frame: '#5a4638', railing: '#6a5a48', roof: 'hip' }),
  'w1046998495': HOUSE('#d6b3a0', 2, '#cfccc4', { front: [270], up: '=.wLL.', bays: [[3.2, 2, 3.2], [1.6, 2, 2, 2, 1]], ground: '=SES', railing: '#5a3a34', frame: '#5a3430', shops: '=mmm', side: '.w', roof: 'flat', eaves: '#4a3a38' }),
  // Around the roundabout
  'w1046998494': HOUSE('#cfc8b8', 3, '#8f3a34', { front: [270, 180], up: 'LBB', ground: 'SES', base: '#c2b598', trim: '#8f3a34', inner: '#77736e', rail: 'stone', railing: '#c9c1b0', shops: 'mbb', side: 'ww' }),
  // Glass blocks in the middle, loggias on the right; the dentist, the insurance. The round glass is in src/three/vlahov.ts. Seen
  'w1051576224': HOUSE('#e6ddd0', 4, '#a8433a', { front: [180], low: 3.5, up: ['=W.L', '=W.L', '=L.L'], ground: '=AEA', shops: '=qoo', bays: [[3.8, 3, 4.4], [3.8, 2.6, 4.8], [3.8, 2.6, 4.8], [3.8, 2.6, 4.8]], base: '#9a99a6', trim: '#d9b3a6', inner: '#c9bfae', railing: '#8f95ad', side: '.', yard: 'w.', roof: 'flat', eaves: '#6a3530', top: { back: 1.6, wall: '#a9a9ab', up: 'wWw', roof: 'gable', tiles: '#a8433a' } }),
  'dv-sokolov': { floors: 3, low: 4.7, tall: 3.3, wall: '#b3a28d', plinth: '#8f8272', trim: '#c9b9a4', frame: '#f4f4f2', front: [180], up: '=BG', ground: '=DSS', shops: '=ooo', sill: 1.1, bays: [[2, 2.2, 3.2], [3.2, 4], [3.2, 4]], rail: 'bars', railing: '#55565a', side: '.', yard: 'w.', roof: 'gable', rise: 1.8, tiles: '#8a4a38', ac: 0.5 },
  'dv-unfinished': { floors: 5, low: 4.3, tall: 3.2, wall: '#a8583e', plinth: '#a29d92', trim: '#a29d92', frame: '#8f8a80', front: [180, 90], up: '=UUU', ground: '=UUU', pillars: '#a29d92', side: '.', yard: '.', roof: 'flat', tiles: '#a39e94', eaves: '#a8583e', ac: 0 },
  'dv-bullow': { floors: 1, low: 2.7, wall: '#e8d8cc', plinth: '#a9a096', trim: '#d9c9bc', frame: '#5a4038', front: [0, 270], up: '.', ground: '=wW', awning: '#a8352c', side: '.', yard: '.', roof: 'hip', rise: 1.2, tiles: '#a5644a' },
  'dv-ruin': { floors: 1, low: 4.4, wall: '#a9a59c', plinth: '#8a7a66', trim: '#8a7a66', frame: '#7a5436', front: [0], up: '.', ground: '=w', side: '.', yard: '.', roof: 'flat', tiles: '#7d7a76', eaves: '#5a4a3c', ac: 0 },
  'w1051576225': HOUSE('#e4e2dc', 2, '#a8523a', { front: [180], up: '=wBw', ground: '=wDw', trim: '#c9c5ba', rail: 'solid', railing: '#cfccc2', rise: 1.5 }),
  'w1051576226': HOUSE('#ecc9b4', 2, '#a8573e', { front: [180], up: '=wLw', ground: '=wDw', trim: '#f0ddd0', inner: '#ecc9b4', rise: 1.7 }),
  'w902544033': HOUSE('#cfc3ac', 1, '#8f5238', { front: [90], up: '.', ground: '=w.Dw', side: '.', yard: '.', frame: '#ece9e0', rise: 1.6, ac: 0 }),
  // South of it on the east side: bare brick over the grill and a household shop, the sandwich shop, a house with an open timber roof, a white one with red gutters. Seen, left to right as from the street
  'w902544042': HOUSE('#a4553c', 2, '#8d8a84', { front: [270], low: 4.1, tall: 4.4, up: '=BB.', bays: [[2.6, 1, 3, 3], [3.4, 3.4, 2.8]], ground: '=SESS', shops: '=kkuu', base: '#dedbd2', trim: '#a4553c', rail: 'curly', railing: '#3a3a3c', side: '.w', yard: 'w.', roof: 'flat', eaves: '#5f5a55', ac: 0 }),
  'w902544041': HOUSE('#e7dfce', 1, '#a5583e', { front: [270], low: 3.2, up: '.', bays: [[3.2, 1.6, 1.6, 2.8]], ground: '=SSES', shops: '=bbbb', base: '#e7dfce', faces: { 180: { base: '#96503a' } }, side: '.', yard: '.', roof: 'gable', rise: 1.8, ac: 0 }),
  'dv-keys': HOUSE('#c79a6e', 2, '#8a4a38', { front: [270], low: 3.7, tall: 2.9, up: '=BBB', ground: '=wSES', bays: [[2, 2.2, 1.5, 2.4], [2.7, 2.7, 2.7]], shops: '=xooo', trim: '#b98a5e', rail: 'solid', railing: '#cfa377', side: '.', roof: 'flat', eaves: '#c79a6e', ac: 0.2, top: { back: 1.3, wall: '#96503c', up: 'ww', roof: 'gable', tiles: '#8a4a38' } }),
  'w902303372': HOUSE('#e6e4e0', 2, '#a5523e', { front: [270], low: 3.3, tall: 3, up: '=wBw', ground: '=.WW', bays: [[1.5, 2.8, 2.2], [1.9, 2.7, 1.9]], trim: '#8a2f2a', plinth: '#b98a70', railing: '#dcdad4', side: '.', rise: 1.5 }),
  // The west side: a yellow house with a low shop of glass before it, Агро Мартин under its balconies of stone, the tavern, Гајзар, the old grey house at the lane. Seen
  'w802551625': HOUSE('#e6dab4', 2, '#96604a', { front: [90], low: 4.3, tall: 3.2, up: '=LW', ground: '=w.', bays: [[3.6, 4.6], [3.6, 4.6]], trim: '#4f3d36', inner: '#a98a5a', railing: '#dcdad2', side: 'w..w', rise: 1.5 }),
  'dv-agro': HOUSE('#dcd6d1', 2, '#8f5a48', { front: [90], low: 4.3, tall: 3.2, up: '=wBw', ground: '=gwSES', bays: [[2.6, 4.2, 1.5, 1.4, 1.5], [3.6, 4.2, 3.4]], shops: '=xxooo', trim: '#4f3d36', frame: '#f4f4f2', rail: 'stone', railing: '#e4e0d8', side: '.', rise: 1.5 }),
  'dv-frosted': { floors: 1, low: 3.3, wall: '#e9e7e1', plinth: '#b9a890', trim: '#c9ccce', frame: '#f4f4f2', front: [90, 0], up: '.', ground: '=SES', shops: '=ooo', bays: [[1.7, 1.4, 1.8]], side: '.', yard: '.', roof: 'flat', tiles: '#d6d8d8', eaves: '#b9bdbf', ac: 0 },
  'dv-tavern': { floors: 1, low: 3, wall: '#8a6a50', plinth: '#6a5644', trim: '#5a4030', frame: '#3a2c24', front: [90], up: '.', ground: '=wDW', side: '.', yard: 'w.', roof: 'gable', tiles: '#8d5640', rise: 1.9, chimneys: 1, ac: 0 },
  'w802551626': HOUSE('#8f8778', 2, '#8f5a48', { front: [70], up: '=w.w', ground: '=wDw', frame: '#dcdad4', trim: '#7d7568', side: 'w.', ac: 0 }),
  'w802551627': HOUSE('#b9bf58', 3, '#a5583e', { front: [105], low: 3.5, up: ['=GBw', '=BBw'], bays: [[2.4, 1.4, 2.4, 1.3], [2.5, 2.5, 2]], ground: '=SESD', shops: '=kkkx', railing: '#2f6a3a' }), 'w802551628': HOUSE('#d8bb8c', 3, '#a5583e', { front: [105], low: 3.5, up: ['=WwwB', '=BwwB'], bays: [[1.5, 3, 3.2, 3.1], [3.6, 1.4, 1.4, 3.6]], ground: '=DSSS', shops: '=xaaa', rail: 'solid', railing: '#dcc49a' }),
  'w802551624': HOUSE('#e6e1d8', 3, '#3f3a38', { front: [90], low: 3.3, up: '=BB', ground: '=SES', shops: '=ooo', bays: [[1.7, 1.6, 1.8], [2.6, 2.6], [2.6, 2.6]], railing: '#2e3034', side: '.', rise: 1.4 }), 'w802551623': HOUSE('#a69c8a', 2, '#9a6650', { front: [90, 180], up: '=.w', ground: '=Ww', trim: '#8a8172', plinth: '#8a8172', frame: '#ece9e2', side: 'w.w', ac: 0 }),
};

export const CENTRE_NAMES: { text: string; x: number; y: number; w: number; z: number; h?: number; bg: string; fg: string; script?: boolean; /** from the top down */ down?: boolean }[] = [
  // The mall, north side from west to east; seen
  { text: 'ВЕГОЕЛ', x: -153.7, y: -288.2, w: 1.9, z: 2.1, h: 0.7, bg: '#f4f2ee', fg: '#c62a26' }, { text: 'ФОТО ФУЏИ', x: -149.4, y: -288.2, w: 1.7, z: 2.3, h: 0.5, bg: '#3a3d40', fg: '#f4f2ee' }, { text: 'Luxury', x: -140.1, y: -288.2, w: 2.2, z: 2.75, h: 0.6, bg: '#1f2023', fg: '#f4f2ee', script: true },
  { text: 'ЗЛАТАР ФИЛЕ', x: -145.1, y: -288.2, w: 3.2, z: 3.45, h: 0.9, bg: '#2a2624', fg: '#f1efe9' },
  { text: 'КОНТОПЛУС', x: -140.1, y: -288.2, w: 3.4, z: 3.55, h: 0.9, bg: '#1f2023', fg: '#f4f2ee' }, { text: 'Kontoplus.mk', x: -136.2, y: -286.7, w: 3.8, z: 3.55, h: 0.8, bg: '#1f2023', fg: '#f4f2ee' },
  { text: 'view', x: -128, y: -285.1, w: 5, z: 6.8, h: 1.1, bg: '#c9cacb', fg: '#2b2c2f' },
  { text: 'СУЗАН', x: -131, y: -285.1, w: 3, z: 3.4, h: 0.6, bg: '#3f8fd0', fg: '#f4f2ee', script: true },
  { text: 'МАРКЕТ', x: -125.6, y: -285.1, w: 3.4, z: 4.1, h: 0.8, bg: '#d5d7d8', fg: '#c62a26' }, // half behind a tree
  { text: 'ЗЛАТАР БОНЕ', x: -122.2, y: -275.2, w: 3.4, z: 2.95, h: 0.55, bg: '#5a1a1e', fg: '#d9b56a' }, { text: 'МАЦО МАРКЕТ', x: -122.2, y: -267.1, w: 2.3, z: 2.95, h: 0.5, bg: '#c9ccc8', fg: '#27305a' }, { text: 'RED HOT', x: -122.2, y: -259.5, w: 3.2, z: 3.9, h: 0.7, bg: '#23282a', fg: '#e9e2c4' },
  { text: 'СПОРТИСИМО', x: -116.3, y: -257, w: 3.2, z: 3.05, h: 0.55, bg: '#2b2c2f', fg: '#d8352c' }, { text: 'СПОРТИСИМО', x: -112.5, y: -249.9, w: 2.7, z: 3.05, h: 0.6, bg: '#f0efea', fg: '#c62a26' },
  { text: 'Stark', x: -122.2, y: -263.4, w: 3.4, z: 1.2, h: 1.7, bg: '#dce8f2', fg: '#2456a4', script: true }, { text: 'Stark', x: -122.2, y: -270.9, w: 3.4, z: 1.2, h: 1.7, bg: '#dce8f2', fg: '#c62a3a', script: true },
  { text: 'TELEKOM', x: -161, y: -275, w: 5, z: 3, h: 0.9, bg: '#c4125f', fg: '#f4f2ee' }, // magenta tin over its windows, seen in 2026
  // The arcade at the car park; seen. on the front of the podium
  { text: 'smikki', x: -112, y: -239.1, w: 3, z: 3.1, h: 0.75, bg: '#1d1e20', fg: '#f4f2ee' },
  { text: 'ЗЛАТАРА ТИНА', x: -112, y: -236.2, w: 2.4, z: 2.95, h: 0.45, bg: '#eef0ee', fg: '#5a5d62' },
  { text: 'МАКЕДОНИЈА ОСИГУРУВАЊЕ', x: -112, y: -232.6, w: 3.2, z: 3.1, h: 0.8, bg: '#f7f8f8', fg: '#1f4f9c' },
  { text: 'Lumière', x: -112, y: -227, w: 2.6, z: 3.1, h: 0.75, bg: '#1d1e20', fg: '#f4f2ee', script: true },
  { text: 'VERONA', x: -112, y: -224.7, w: 2, z: 3.05, h: 0.6, bg: '#e6e8e6', fg: '#3c3f44' },
  { text: 'bd intima', x: -116, y: -216.8, w: 3.6, z: 3.1, h: 0.7, bg: '#1d1e20', fg: '#f4f2ee' },
  { text: 'ЗЛАТАР БОНЕ', x: -116, y: -198.4, w: 2.2, z: 3.15, h: 0.65, bg: '#a52a2a', fg: '#f4e6c8' },
  { text: 'КОМИСИОН ШИШКО', x: -116, y: -194.6, w: 3.6, z: 3.2, h: 1.1, bg: '#c8402c', fg: '#f4d24a' },
  { text: 'ЛИТЕРА', x: -116, y: -186.9, w: 2.6, z: 3.05, h: 0.5, bg: '#ecebe6', fg: '#2a2b2e' },
  { text: 'ANGELS', x: -116, y: -183.3, w: 2.6, z: 3.1, h: 0.6, bg: '#1d1e20', fg: '#e8e4da' },
  { text: 'BOUTIQUE CHICAGO', x: -116, y: -171.4, w: 4.2, z: 3.2, h: 0.85, bg: '#a82a30', fg: '#f4f2ee' },
  { text: 'PASTA DI AMORE', x: -116, y: -190.6, w: 2.8, z: 3.1, h: 0.55, bg: '#f2ece0', fg: '#a8342c' }, // listed only
  // The lower row on the level of the car park: its names hang on the white parapet of the gallery. mint and Tasim seen, the motorcycle shop from the map and a machine in front of it
  { text: 'mint', x: -112, y: -171.3, w: 2.2, z: 2.95, h: 0.6, bg: '#f4f6f4', fg: '#2f9e78' }, { text: 'TASIM TRAVEL', x: -112, y: -180.5, w: 4.3, z: 2.9, h: 0.75, bg: '#2f6db0', fg: '#f4f2ee' }, { text: 'D-MOTO', x: -112, y: -216.6, w: 2.8, z: 2.95, h: 0.6, bg: '#26272a', fg: '#e8622c' },
  // The corner of Маршал Тито; seen
  { text: 'HALK INSURANCE', x: -78.3, y: -157.9, w: 3.2, z: 2.95, h: 0.65, bg: '#1f4f9c', fg: '#f4f2ee' }, { text: 'M CASH', x: -78.8, y: -161.3, w: 3, z: 2.95, h: 0.7, bg: '#d8352c', fg: '#f4f2ee' },
  // On the side of the square: listed on the map of 2027, no street picture; the colours are guessed
  { text: 'SARA FASHION', x: -145.5, y: -240.4, w: 3, z: 3.2, h: 0.55, bg: '#f2f0ea', fg: '#3a3436' },
  { text: 'JAPAN BOUTIQUE', x: -145.5, y: -218.4, w: 3, z: 3.2, h: 0.55, bg: '#2a2628', fg: '#f1efe9' },
  { text: 'PUBLIC', x: -145.5, y: -214.6, w: 2.8, z: 3.2, h: 0.6, bg: '#3a2f28', fg: '#ecdcc0' },
  { text: 'STORY CAFE', x: -145.5, y: -208.2, w: 3, z: 3.2, h: 0.6, bg: '#20302c', fg: '#ecdcc0' },
  { text: 'АЗМАН', x: -145.5, y: -194.8, w: 2.8, z: 3.2, h: 0.6, bg: '#b8342a', fg: '#f4f2ee' },
  { text: 'IRISH PUB GUINNESS', x: -145.5, y: -187.4, w: 4, z: 3.2, h: 0.65, bg: '#1b1a19', fg: '#e0c070' },
  { text: 'ЛЕСКОВАЧКИ РАЈ', x: -145.5, y: -181.8, w: 3.4, z: 3.2, h: 0.6, bg: '#7a2a22', fg: '#f4e6c8' }, { text: 'БУРЕКЏИЛНИЦА ДЕНИ ЛУКС', x: -145.5, y: -177.2, w: 4, z: 3.2, h: 0.6, bg: '#e9dcc0', fg: '#7a3a1e' },
  // The grill south of the car park; seen
  { text: 'СКАРА КАЈ СТОЛЕ', x: -103, y: -159, w: 5.4, z: 3.1, h: 0.8, bg: '#b98a74', fg: '#c62a26' },
  { text: 'PIZZA AROMA', x: -132, y: -158.6, w: 3.6, z: 2.75, h: 0.6, bg: '#2a2422', fg: '#e8c48a' }, { text: 'SPORT LIFE', x: -188, y: -152.1, w: 3.2, z: 3, h: 0.6, bg: '#1b1a19', fg: '#f4f2ee' }, // names from the map, the look is a guess
  { text: 'ШТЕДИЛНИЦА МОЖНОСТИ', x: -116, y: -220.9, w: 5, z: 5.5, h: 1, bg: '#e6ebee', fg: '#2f55a0' }, // stands on the edge of the roof; seen
  { text: 'МОБИ СОФТ', x: -112, y: -202, w: 1.9, z: 2.95, h: 0.5, bg: '#cfe0e8', fg: '#2a3a4a' }, { text: 'OPTIQUE', x: -116, y: -213.1, w: 2.2, z: 3.1, h: 0.6, bg: '#eceae4', fg: '#c2302a', script: true }, // seen
  { text: 'ЗНАМ', x: -112, y: -205.5, w: 3.2, z: 3.1, h: 0.75, bg: '#f4f2ee', fg: '#2a4a9c' }, // white board in the low row of the arcade; seen
  { text: 'ИДЕАЛ', x: -146, y: -253, w: 4.5, z: 2.3, h: 0.65, bg: '#a9b6c0', fg: '#f4f2ee' }, // seen in 2017, listed today
  // On the towers and their deck; seen
  { text: 'ПИЦЕРИЈА ФИЛЕА', x: -177.5, y: -244, w: 4, z: 6.1, h: 1.5, bg: '#f2f0ea', fg: '#1f8a5a' },
  { text: 'ЗЛАТНА КОПАЧКА', x: -195.2, y: -273.5, w: 3.2, z: 3.2, h: 0.7, bg: '#c62a26', fg: '#f4d24a' },
  { text: 'ЕВРОМАРКЕТ', x: -199, y: -273.5, w: 3.6, z: 2.95, h: 0.75, bg: '#4a5a9a', fg: '#f4f2ee' },
  { text: 'ТРОНИ', x: -204.8, y: -273.6, w: 5, z: 2.8, h: 0.7, bg: '#e6efee', fg: '#1f8f98' },
  { text: 'Hisense', x: -183.2, y: -278, w: 3.6, z: 2.75, h: 0.8, bg: '#eef1f0', fg: '#1f8f98' },
  { text: 'VIVAX', x: -183.2, y: -278, w: 3.6, z: 3.62, h: 0.75, bg: '#c22a2e', fg: '#f4f2ee' },
  { text: 'TOSHIBA', x: -179.4, y: -278, w: 2.8, z: 2.8, h: 0.7, bg: '#f0f0ee', fg: '#c62a26' },
  { text: 'TOP SHOP', x: -177.5, y: -273.4, w: 2.2, z: 2.8, h: 0.5, bg: '#8f2a2a', fg: '#f4f2ee' },
  { text: 'ТВОЈА АПТЕКА', x: -177.5, y: -268.8, w: 3, z: 2.8, h: 0.55, bg: '#e9efe9', fg: '#1f8a4a' },
  // Listed on the map of 2027, the colours are guessed
  { text: 'KAPRI', x: -177.5, y: -237.3, w: 2.8, z: 2.8, h: 0.6, bg: '#2a3a4a', fg: '#ecdcc0' },
  { text: 'PIZZERIA PIAZZA', x: -177.5, y: -232.6, w: 3.4, z: 2.8, h: 0.6, bg: '#8a2f22', fg: '#f4e6c8' },
  { text: 'AQUARIUM', x: -170.6, y: -219, w: 3.4, z: 2.8, h: 0.6, bg: '#1f4f6a', fg: '#e8f0f0' },
  { text: 'ТЕЛЕКАБЕЛ', x: -170.5, y: -192.5, w: 3.2, z: 3.1, h: 0.7, bg: '#e9ebea', fg: '#2456a4' },
  { text: 'PINK PANTHER', x: -170.4, y: -184.6, w: 3.2, z: 3.1, h: 0.7, bg: '#e58fb0', fg: '#3a2630' },
  { text: 'ЗЛАТАР ФИЛЕ', x: -170.3, y: -178.7, w: 3, z: 3.1, h: 0.6, bg: '#2a2624', fg: '#e8cf8a' },
  { text: 'BAGS MANIA', x: -170.2, y: -172.6, w: 3, z: 3.1, h: 0.6, bg: '#3a2a3c', fg: '#f1efe9' },
  // The tall one on the Треска building; seen
  { text: 'AMBASSADOR', x: -192.2, y: -193.5, w: 2.1, z: 9.9, h: 12.4, bg: '#1b191a', fg: '#dba93c', down: true },
  // In the bend at the quay; seen, Еликсир from the map
  { text: 'ACCENT', x: -222.8, y: -350.6, w: 3.4, z: 2.35, h: 0.6, bg: '#8f8a86', fg: '#1a1b20' }, { text: 'ЕЛИКСИР', x: -218.7, y: -353.8, w: 2.6, z: 2.5, h: 0.5, bg: '#2f7a4a', fg: '#f2f2ea' },
  // Across the street; seen
  { text: 'ДОМАШНА КУЈНА', x: -199, y: -302.4, w: 3, z: 2.9, h: 0.8, bg: '#c94a26', fg: '#f4f2ee', script: true },
  { text: 'Lila', x: -194.5, y: -302.4, w: 3, z: 1, h: 0.9, bg: '#2456a4', fg: '#f0d23a' },
  { text: 'МАРКЕТ РИЧ', x: -172.9, y: -302.4, w: 2.8, z: 3.1, h: 0.6, bg: '#1f2023', fg: '#f4f2ee' }, { text: 'Healthy Bites', x: -179.2, y: -302.4, w: 2.6, z: 2.4, h: 0.6, bg: '#22302e', fg: '#35b09a', script: true }, { text: 'PREMIUM', x: -162.6, y: -302.4, w: 3.4, z: 3, h: 0.7, bg: '#33201c', fg: '#e9e2f4' }, { text: 'PREMIUM', x: -160.4, y: -305, w: 3, z: 3, h: 0.6, bg: '#33201c', fg: '#b08a4a' },
  { text: 'ZEGIN АПТЕКА', x: -168.3, y: -302.4, w: 5.2, z: 2.45, h: 0.8, bg: '#1d2f6e', fg: '#f0d23a' },
  { text: 'СТОПАНСКА БАНКА', x: -172.4, y: -352, w: 4.6, z: 3.2, h: 0.6, bg: '#d03040', fg: '#f7f5f2' }, { text: 'СТОПАНСКА БАНКА', x: -168.4, y: -345.8, w: 4.6, z: 3.2, h: 0.6, bg: '#d03040', fg: '#f7f5f2' },
  { text: 'ТРИАГОЛНИК', x: -183.1, y: -365.4, w: 2.4, z: 2.1, h: 0.45, bg: '#2a2c30', fg: '#f4f2ee' }, // the name is from the map
  // Димитар Влахов; seen
  { text: 'ЛЕО', x: -218.3, y: -289.6, w: 2.6, z: 3, h: 0.9, bg: '#8d8a86', fg: '#c2265e' },
  { text: 'NATALIJA', x: -226.4, y: -273.5, w: 2.4, z: 1.2, h: 0.9, bg: '#2f2d33', fg: '#d9b45a' },
  { text: 'PC MARKET', x: -211.4, y: -262, w: 3.4, z: 2.72, h: 0.62, bg: '#e9e7e1', fg: '#b8476a' },
  { text: 'ДАГЛАС ТУРС', x: -211.4, y: -255.8, w: 2.8, z: 2.72, h: 0.62, bg: '#e6e4ec', fg: '#2f3f9a' },
  { text: 'ДЕТСКИ ЧЕВЛИ БЦ', x: -211.2, y: -245.4, w: 3.4, z: 2.72, h: 0.62, bg: '#e9e7e1', fg: '#c62a3a' },
  { text: 'ГАЛА КОНСАЛТИНГ', x: -211.2, y: -240.3, w: 3, z: 3.75, h: 0.8, bg: '#c43a4c', fg: '#f4f2ee' },
  { text: 'BARBER SHOP', x: -226.9, y: -221.1, w: 2.4, z: 1.2, h: 0.7, bg: '#c9d0d2', fg: '#26282c' },
  { text: 'АВТО АТОМ', x: -224.9, y: -193.6, w: 1.9, z: 1.7, h: 0.6, bg: '#f0f0ee', fg: '#2456a4' },
  { text: 'OPTIKA GHETALDUS', x: -225.9, y: -180.2, w: 2.1, z: 0.9, h: 0.5, bg: '#5a3f58', fg: '#f4f2ee' },
  // Listed on the map of 2027 about here, the colours are guessed
  { text: 'СКАРА АМИНТА', x: -216.1, y: -189.6, w: 2.4, z: 2.2, h: 0.55, bg: '#8a2f22', fg: '#f4e6c8' },
  { text: 'DONER OF EDEN', x: -203.5, y: -212.9, w: 3.2, z: 2.72, h: 0.62, bg: '#2c3b3a', fg: '#ecdcc0' },
  { text: 'АД ОСИГУРИТЕЛНА ПОЛИСА', x: -220, y: -152.3, w: 4, z: 1.6, h: 0.9, bg: '#f2f2f0', fg: '#3a3b42' },
  { text: 'MOZZART CLUB', x: -221, y: -138, w: 7, z: 3, h: 0.7, bg: '#1d1c1f', fg: '#f0b81e' },
  // South of there on ул. Димитар Влахов, from north to south; seen
  { text: 'MOZZART BET', x: -239.7, y: -108.9, w: 5, z: 2.8, h: 0.6, bg: '#e9b41c', fg: '#1d1c1f' },
  { text: 'ЗЕМЈОДЕЛСКА АПТЕКА АГРОНОВА', x: -245.3, y: -102.7, w: 3.6, z: 2.8, h: 0.55, bg: '#f4f4ef', fg: '#2c8a3e' },
  { text: 'МЕСАРНИЦА МАЛЕШ', x: -255, y: -92, w: 4, z: 2.85, h: 0.5, bg: '#f6f4f0', fg: '#b3262c' },
  { text: 'PRIME', x: -258.9, y: -87.7, w: 2.8, z: 3.1, h: 0.75, bg: '#17181a', fg: '#e9e7e0' },
  { text: 'НЕ ПАРКИРАЈ', x: -269.7, y: -69.4, w: 2.2, z: 1.7, h: 0.3, bg: '#8a3f30', fg: '#e8d9b0' },
  { text: 'IRIS DENT', x: -293.2, y: -35.2, w: 2.8, z: 3.2, h: 0.9, bg: '#17181a', fg: '#e0c060' },
  { text: 'БУРЕКЏИЛНИЦА МИТЕВИ ПЕК', x: -242.8, y: -143.6, w: 3.3, z: 2.7, h: 0.5, bg: '#f3e7c4', fg: '#a3271f' },
  { text: 'МЕСАРНИЦА ЕКО АЛВИЗА', x: -240.8, y: -146.7, w: 3.4, z: 2.7, h: 0.5, bg: '#b3261f', fg: '#f6f3ea' },
  { text: 'Би-Дент', x: -240.2, y: -147.6, w: 1.1, z: 4.1, h: 0.4, bg: '#f4f6f8', fg: '#2a78b8' },
  { text: 'STIHL', x: -242.4, y: -133.4, w: 3.2, z: 2.78, h: 0.56, bg: '#ea6a1c', fg: '#ffffff' },
  { text: 'ЦВЕЌАРА', x: -246.4, y: -127.1, w: 6, z: 2.76, h: 0.58, bg: '#4b4629', fg: '#e0be62', script: true },
  { text: 'СЕ ПО 99', x: -261.7, y: -111.3, w: 4, z: 2.76, h: 0.58, bg: '#d6332a', fg: '#ffd43a' },
  { text: 'АПТЕКА', x: -266.4, y: -104.6, w: 2.8, z: 2.76, h: 0.56, bg: '#f2f5f2', fg: '#1f8a4a' },
  { text: 'HAPPY BELLY', x: -269.5, y: -100.2, w: 4.4, z: 2.76, h: 0.58, bg: '#2f5a3a', fg: '#f0e6cc' },
  // The boulevard; seen
  { text: 'КУЛТ КОНСАЛТИНГ', x: -207, y: 59.3, w: 2.6, z: 4.2, h: 0.6, bg: '#2c2e33', fg: '#f4f2ee' }, { text: 'ФИЛАДЕЛФИЈА', x: -203.6, y: 59.3, w: 5, z: 3.1, h: 0.7, bg: '#26304a', fg: '#f4f2ee' }, { text: 'ФИЛАДЕЛФИЈА', x: -196.6, y: 59.3, w: 3.6, z: 3.1, h: 0.7, bg: '#26304a', fg: '#f4f2ee' },
  { text: 'KONČAR', x: -189.6, y: 59.3, w: 3, z: 3.1, h: 0.75, bg: '#22315f', fg: '#f4f2ee' }, { text: 'SENCOR', x: -186.9, y: 59.3, w: 2.2, z: 3.1, h: 0.75, bg: '#c8272e', fg: '#ffffff' },
  { text: 'ЕУРОФАРМ', x: -176, y: 59.3, w: 5.2, z: 3.2, h: 0.8, bg: '#f4f6f8', fg: '#2a62b4' }, { text: 'Derma Vita', x: -176, y: 59.3, w: 3.4, z: 4.2, h: 0.6, bg: '#e8e8e6', fg: '#4a3a34', script: true },
  // Across from it, from east to west; seen
  { text: 'ТИБО', x: -203.2, y: 84.2, w: 1.9, z: 3.3, h: 0.95, bg: '#b5262e', fg: '#ffffff', script: true }, { text: 'SOUND CENTER', x: -209.9, y: 84.2, w: 2.4, z: 3.3, h: 0.7, bg: '#17181a', fg: '#f0a030' },
  { text: 'БУРЕК', x: -214.3, y: 84.2, w: 4.4, z: 3.55, h: 0.95, bg: '#f0b428', fg: '#b8452e' }, { text: 'БУРЕКЏИЛНИЦА МЛАДОСТ', x: -214, y: 84.2, w: 3.2, z: 2.9, h: 0.55, bg: '#8a3426', fg: '#f2c038' },
  { text: 'РОЈАЛ ИНЖИНЕРИНГ', x: -219.8, y: 84.2, w: 2.2, z: 5.25, h: 0.6, bg: '#b9cfd4', fg: '#2f5580' }, { text: 'АД АКТИВ ТИМ', x: -218.5, y: 84.2, w: 2, z: 2.7, h: 0.6, bg: '#2443a0', fg: '#ffffff' },
  { text: 'КНИЖАРНИЦА РИКИ ЈУНИОР', x: -227.6, y: 84.2, w: 5.7, z: 2.7, h: 0.62, bg: '#f2f0ea', fg: '#c8272e' }, { text: 'СПАРТАК', x: -226.1, y: 84.2, w: 2, z: 3.38, h: 0.55, bg: '#eceae4', fg: '#26282c' },
  { text: 'УНИ-КОНЗУМ ПЕЧАТНИЦА', x: -234.8, y: 84.2, w: 2.6, z: 4.95, h: 0.55, bg: '#f2f0ea', fg: '#2f5fa8' }, { text: 'УНИ-КОНЗУМ', x: -237.5, y: 84.2, w: 2.7, z: 4.95, h: 0.55, bg: '#f2f0ea', fg: '#2a3f9c' }, { text: 'КНИЖАРНИЦА', x: -240.3, y: 84.2, w: 2.6, z: 4.95, h: 0.55, bg: '#f2f0ea', fg: '#c8272e' },
  { text: 'УНИ-КОНЗУМ', x: -238, y: 84.2, w: 2.6, z: 2.8, h: 0.6, bg: '#f2f0ea', fg: '#2a3f9c' }, { text: 'ФОТОКОПИР', x: -240.8, y: 84.2, w: 2.5, z: 2.8, h: 0.6, bg: '#f2f0ea', fg: '#c8272e' },
  { text: 'УНИ-КОНЗУМ', x: -243, y: 89.2, w: 2.4, z: 4.95, h: 0.55, bg: '#f2f0ea', fg: '#2a3f9c' }, { text: 'ПЕЧАТНИЦА', x: -243, y: 85.9, w: 2.6, z: 2.8, h: 0.6, bg: '#f2f0ea', fg: '#c8272e' },
  { text: 'TREND', x: -156, y: -316.6, w: 5, z: 3.1, h: 0.8, bg: '#26282c', fg: '#f4f2ee' },
  // ул. Димитар Влахов and its roundabout: makita and the photo shop seen, the others as Google Maps has them there, their boards a guess
  { text: 'TOTAL', x: -316.9, y: -13.4, w: 1.8, z: 2.95, h: 0.6, bg: '#1c7f86', fg: '#f4f5f6' }, { text: 'makita', x: -315.6, y: -16.6, w: 2.6, z: 2.75, h: 0.6, bg: '#f4f2ee', fg: '#d0202a' }, { text: 'НИКОМ ЖЕЛЕЗАРА', x: -314.8, y: -19, w: 3.6, z: 3.45, h: 0.5, bg: '#7a5a40', fg: '#f4f2ee' },
  { text: 'ФОТО ЛУНА', x: -313.1, y: -23.7, w: 2.6, z: 3.15, h: 0.9, bg: '#b9d234', fg: '#26301a' }, // seen
  { text: 'ПИЉАРА ФРЕШ', x: -313.5, y: 17, w: 4, z: 3.1, h: 0.6, bg: '#3f8a3a', fg: '#f4e04a' }, { text: 'СЛАВЕЈ ОРТОПЕДСКИ ПОМАГАЛА', x: -339.2, y: 24.7, w: 3.6, z: 2.95, h: 0.55, bg: '#eef3f8', fg: '#1f4f9c' }, { text: 'SaRa 2000 БУТИК ЗА ДЕЦА', x: -339.4, y: 32, w: 4, z: 2.95, h: 0.5, bg: '#3a3c40', fg: '#f4f2ee' }, { text: 'РИМЕС', x: -339.6, y: 41.6, w: 4, z: 2.95, h: 0.6, bg: '#c8242c', fg: '#f6e6b0' }, { text: 'ДИВА', x: -332.9, y: 7, w: 2.4, z: 2.9, h: 0.5, bg: '#4a4c50', fg: '#f4f2ee' }, { text: 'МЕСАРНИЦА', x: -332.8, y: -8.1, w: 2.2, z: 2.55, h: 0.45, bg: '#2a1a1c', fg: '#e23a3a' }, // seen
  { text: 'БЈУТИ', x: -308.8, y: -46.5, w: 2.4, z: 2.75, h: 0.55, bg: '#3a2f34', fg: '#f0d8dc' }, { text: 'TEKOM', x: -361.6, y: 66, w: 3.4, z: 3.3, h: 0.8, bg: '#f4f5f6', fg: '#1c2f5c' }, { text: 'PATOAST', x: -356.7, y: 75, w: 2.4, z: 3.3, h: 0.8, bg: '#1f3a2c', fg: '#e8c65a' }, { text: 'ДиТ БОИ И ЛАКОВИ', x: -323.2, y: 45.6, w: 3.4, z: 2.7, h: 0.55, bg: '#f4f5f6', fg: '#1f57b4' },
  { text: 'PINGU', x: -330.5, y: 62.3, w: 2.6, z: 2.9, h: 0.6, bg: '#e8d9a8', fg: '#2a2420' }, { text: 'PINGU', x: -328, y: 64.6, w: 2.6, z: 2.9, h: 0.6, bg: '#e8d9a8', fg: '#2a2420' }, { text: 'СОКОЛОВ ТРАВЕЛ', x: -292.6, y: 57.4, w: 4.4, z: 3.5, h: 0.6, bg: '#8fc4d0', fg: '#1f3a6a' }, { text: 'CROATIA ОСИГУРУВАЊЕ', x: -299.7, y: 57.1, w: 4.2, z: 2.8, h: 0.5, bg: '#1f2a6a', fg: '#f4f5f6' }, { text: 'ЛИ-ДЕНТ', x: -307, y: 57.1, w: 2.4, z: 2.8, h: 0.5, bg: '#5a2f8a', fg: '#f4f2ee' }, { text: 'LANA', x: -267.7, y: 57, w: 2.8, z: 1.6, h: 0.9, bg: '#26282c', fg: '#e8e8e6' }, // all four seen
  { text: 'ЌЕБАПЧИЛНИЦА СТРИШАНИ', x: -326, y: 95.6, w: 2.3, z: 2.75, h: 0.6, bg: '#1d1b1b', fg: '#e0403a' }, { text: 'СЕНДВИЧАРА АИР', x: -330.8, y: 121.8, w: 2.8, z: 2.5, h: 0.6, bg: '#cf2f2a', fg: '#f6f2ea' }, { text: 'ЧЕВЛАР И КЛУЧАР', x: -332.8, y: 139.4, w: 2.8, z: 2.95, h: 0.5, bg: '#26302c', fg: '#e8efe6' }, // seen
  { text: 'ЗЕМЈОДЕЛСКА АПТЕКА', x: -348.3, y: 104.5, w: 1.5, z: 2.75, h: 0.55, bg: '#f4f2ea', fg: '#c8322c' }, { text: 'АГРО МАРТИН', x: -348.2, y: 103, w: 1.4, z: 2.75, h: 0.55, bg: '#d9a23c', fg: '#3a2a18' }, { text: 'ЗЕМЈОДЕЛСКА АПТЕКА', x: -348.1, y: 101.6, w: 1.2, z: 2.75, h: 0.55, bg: '#f4f2ea', fg: '#c8322c' },
  { text: 'ЕСТАТ', x: -348.2, y: 118, w: 2.2, z: 2.25, h: 0.5, bg: '#1d2a20', fg: '#d9b24a' }, { text: 'ЗЕМЈОДЕЛСКА АПТЕКА ГАЈЗАР', x: -349.9, y: 123.2, w: 4, z: 2.45, h: 0.5, bg: '#e6efe2', fg: '#2f7a45' },
  // Димитар Влахов, west side; the shops at the crossing. Seen
  { text: 'HOTEL CITY IN', x: -234.3, y: -331, w: 4.6, z: 3.15, h: 0.95, bg: '#1c2024', fg: '#f2f2ee' },
  { text: 'ТЕРМОСОЛ', x: -236, y: -313.4, w: 2.8, z: 2.55, h: 0.55, bg: '#f4f2ee', fg: '#c8322c' },
  { text: 'FLOWER', x: -237, y: -295.7, w: 1.2, z: 2.55, h: 0.4, bg: '#171717', fg: '#e23b2e' },
  { text: 'ХЕМИСКО ЧИСТЕЊЕ', x: -237, y: -291.9, w: 2.5, z: 2.6, h: 0.6, bg: '#a9cbe6', fg: '#1d5fa8' },
  { text: 'ЛЕО', x: -237, y: -278.1, w: 0.95, z: 2.55, h: 0.8, bg: '#e0407f', fg: '#ffffff' },
  { text: 'СТРАНСКИ ЈАЗИЦИ', x: -237, y: -274.9, w: 3, z: 2.7, h: 0.5, bg: '#2a1c30', fg: '#e0bf7a' },
  { text: 'ДАВИД КОМПЈУТЕРИ', x: -237, y: -266.8, w: 2.7, z: 2.65, h: 0.55, bg: '#e4e5e7', fg: '#c8322c' },
  { text: 'СВЕЖО МЕСО', x: -237, y: -244.2, w: 2.8, z: 2.65, h: 0.55, bg: '#1d1a1c', fg: '#e0342c' },
  { text: 'A1', x: -182.8, y: -302.4, w: 1, z: 2.75, h: 0.7, bg: '#f4f2ee', fg: '#da291c' },
  { text: 'A1', x: -186.4, y: -302.4, w: 1, z: 2.75, h: 0.7, bg: '#f4f2ee', fg: '#da291c' },
  { text: 'WESTERN UNION', x: -189.2, y: -302.4, w: 2.4, z: 2.75, h: 0.65, bg: '#161616', fg: '#f0b81e' },
  { text: 'ФОТО СТУДИО ДРИМ АРТ', x: -208.9, y: -302.4, w: 2.8, z: 3, h: 0.7, bg: '#e4e8ee', fg: '#1f4f8f' },
];

/** The cafés stand in one row under parasols, from the steps in the north to the trees in the south. */
export const TERRACES: { cafe: string; area: [number, number][]; shade: 'parasol' | 'awning' | 'glass' | 'none'; cloth: string; chair: string; tables: number }[] = [
  { cafe: 'Либеро', area: [[-177, -263], [-168, -263], [-168, -254], [-177, -254]], shade: 'parasol', cloth: '#ece6dc', chair: '#6f6a66', tables: 9 }, // seen: grey wicker, cream parasols
  { cafe: 'Уни Пуб', area: [[-177, -253.5], [-168.5, -253.5], [-168.5, -245], [-177, -245]], shade: 'parasol', cloth: '#ece6dc', chair: '#2a2628', tables: 10 }, // seen
  { cafe: 'Пикадили', area: [[-177, -244.5], [-168.5, -244.5], [-168.5, -237.5], [-177, -237.5]], shade: 'parasol', cloth: '#ece6dc', chair: '#4a3f42', tables: 9 }, // seen
  { cafe: 'Меџик', area: [[-177, -237], [-166, -237], [-166, -229.5], [-177, -229.5]], shade: 'parasol', cloth: '#e6dcc4', chair: '#b03028', tables: 8 }, // red and olive armchairs seen in 2017, cream parasols in 2026
  { cafe: 'Елемент', area: [[-170, -226], [-165, -226], [-165, -210], [-170, -210]], shade: 'parasol', cloth: '#9a9c9a', chair: '#3c3a3a', tables: 4 }, // beside the grey block, from above
  { cafe: 'Delikates', area: [[-165, -271], [-159.5, -271], [-151, -259], [-151, -255], [-158, -255], [-165, -258]], shade: 'parasol', cloth: '#4a5068', chair: '#3a3634', tables: 7 }, // by the wall of the department store, from above
];

export const CENTRE_TREES: [number, number, number][] = [
  // The big maple on the steps by the fountain, birches and a spruce behind it; seen
  [-156, -252.5, 2], [-153, -241, 1], [-159, -231, 1], [-154.5, -227, 0], [-155, -222, 11], [-160.5, -221, 1],
  // The dense double row south of the square; above
  [-161, -202, 0], [-156, -202, 0], [-161, -195, 0], [-156, -194, 0], [-161, -187, 0], [-156, -186, 0], [-161, -179.5, 0], [-156, -178, 0], [-159, -172, 0],
  // The car park: lindens and birches at the arcade, dark plums and ball trees towards the street; from the drone
  [-108.3, -214.6, 2], [-107, -204, 1], [-107, -188.5, 1], [-107, -182, 0], [-110.3, -165.8, 1], [-173, -148.3, 6], [-167, -148.3, 6], [-161.3, -148.4, 6], [-156, -148.3, 6], [-152, -148.2, 6], [-145.6, -165.9, 1],
  [-92.6, -225.4, 7], [-91.9, -222.6, 7], [-88.7, -211.2, 7], [-88, -208.3, 7], [-86.7, -202.6, 7], [-84.6, -193.8, 7], [-83.2, -187.7, 7], [-93.9, -232, 6], [-93.2, -228.6, 6], [-89.7, -215.6, 6], [-87.3, -205.3, 6], [-85.8, -198.8, 6], [-84, -177.5, 6],
  [-87.5, -200.6, 1], [-86.9, -190.5, 1], [-87, -180.5, 1], [-87.5, -174.5, 1], [-85, -174, 1],
  // At the mall, from south to north: catalpas, ball trees and plums; seen from five spots
  [-104, -244, 2], [-101.3, -248, 7], [-103.6, -254.7, 6], [-106.6, -258.5, 2], [-108.2, -263.3, 7], [-110.3, -266.5, 6], [-112, -269.7, 6], [-114.4, -274.5, 2], [-116.6, -278.3, 6], [-121, -285.9, 2], [-123.6, -288, 6], [-127, -289.3, 3], [-130.5, -289.5, 7],
  // The young row between the street and the promenade, every five metres from the bridge to the park; from the drone
  [-106.3, -285.9, 3], [-104.2, -280, 3], [-101.8, -274, 3], [-98, -269.4, 3], [-96.4, -264.6, 3], [-94.6, -259.8, 3], [-92.8, -255, 3], [-91, -250.8, 3], [-89, -247.8, 3], [-87, -240, 3],
  [-84, -231.8, 3], [-82.8, -224.8, 3], [-80.6, -216.8, 3], [-78.6, -212.4, 3], [-78.4, -205.6, 3], [-77.2, -200.8, 3], [-75, -196.8, 3], [-75.4, -190.8, 3], [-73.8, -186.8, 3], [-73, -179.5, 3], [-72, -174, 3], [-71.5, -169, 3],
  // Along Димитар Влахов, old broad lindens between the parked cars; seen
  [-227, -281, 0], [-227.5, -266, 0], [-226.5, -252, 0], [-229, -241, 0], [-229.5, -216, 0], [-229.5, -200.5, 0], [-230, -188, 0], [-230, -176, 0], [-229, -166, 0], [-191, -167, 0], [-184, -167, 0], [-250, -232, 10],
  // Маршал Тито north of the crossing: plums and ball trees at the parked cars, lindens on the wall over the river; seen
  [-162, -347.5, 6], [-159.2, -343.5, 7], [-156.5, -339, 6], [-154, -334.5, 7], [-151.3, -330.5, 6], [-148.6, -326.5, 7], [-146.2, -322, 6], [-144, -317.8, 7], [-186, -366, 0], [-188.3, -366.8, 0], [-146.5, -312, 6], [-143, -341, 0], [-137, -333, 0], [-132, -325, 0], [-126, -318, 0], [-121, -309, 0],
  // ул. Димитар Влахов south of Mozzart: the big dark one after the last block, a fruit tree in the garden, old ones at the stone wall
  [-254.2, -93.6, 2], [-261.8, -86.4, 7], [-241.6, -152.6, 0], [-256, -115.6, 7], [-251.8, -118.4, 3],
  // The little park with the containers: two weeping birches and a round bush
  [-154.3, -305, 1], [-144.5, -306, 1],
  // The east bank north of the bridge: one huge ash, lindens and birches in the lawn
  [-95.5, -314.5, 2], [-104, -334, 0], [-111, -346, 0], [-86, -318, 1], [-81, -319, 1], [-76, -327, 0], [-75, -339, 0], [-82, -350, 0], [-90, -345, 1], [-72, -356, 0],
  // The quay north of the small park (that one is in grove.ts); from the drone
  [-75.4, -288, 2], 
  // The school yard; above
  [-237, 99.5, 0], [-177, 103, 0], [-172, 97, 0], [-211.5, 120.5, 0], [-196.5, 127, 0], [-184, 124, 0], [-140, 146, 0],
  ...WEST_TREES,
  // Dark plums and a ball tree at the wall of the offices in the bend at the quay; seen
  [-194.4, -360.0, 7], [-199.5, -356.1, 6], [-204.5, -352.2, 7],
  // Ball trees and dark plums between the parked cars on Димитар Влахов, the cypresses at the hotel, the pine in the yard beside the butcher; seen and from above
  [-223.4, -304, 6], [-223.4, -312, 7], [-220.6, -329.3, 7], [-218.9, -336.4, 6], [-233.6, -336.9, 11], [-233.6, -338.4, 11], [-244, -232.5, 13],
  // ул. Иван Иванов-Балашо: the limes on the pavement, fruit trees in front and between the two rows
  [134, -207.5, 0], [136.5, -198.6, 7], [144.2, -184, 0], [144.6, -175.5, 0], [145.2, -169.6, 0], [147.4, -152.4, 3], [134, -129.6, 7], [146.6, -130.6, 7], [117.4, -180, 7], [123.4, -171.5, 7], [122.4, -158.4, 7], [122, -147, 3], [121, -141, 7],
];
