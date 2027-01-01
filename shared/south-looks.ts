/**
 * What the houses along ул. Тодосија Паунов behind the police station look like, in the letters of looks.ts, and what
 * is written on them. Seen in the street pictures of June 2026; what is only a guess is marked in art/town-notes.md.
 */
import { KAREV_SOUTH_LOOKS, KAREV_SOUTH_SIGNS } from './karev-south.js';
import { KAREV_LOOKS, KAREV_SIGNS } from './karev.js';
import type { Look } from './looks.js';
import { FIELD_LOOKS, FIELD_SIGNS } from './fields.js';
import { MEND_LOOKS } from './mends.js';
import { SEAM_LOOKS, SEAM_SIGNS } from './seams.js';
import { WEST_LOOKS, WEST_SIGNS, westLook } from './west.js';
import { EAST_LOOKS, EAST_SIGNS, eastLook } from './east.js';
import { NORTH_LOOKS, NORTH_SIGNS } from './north.js';
import type { Pt } from './world.js';

const TILE = '#a8492f', RUST = '#b5583a';
/** Which way a house faces that stands on this side of the street. */
const NE = [45], SW = [225], S = [191], SE = [144], NW = [324], N = [7], SO = [187];
const H = (front: number[], wall: string, floors: number, up: string | string[], ground: string, more: Partial<Look> = {}): Look => ({ floors, low: 3.1, tall: 2.9, wall, plinth: '#8a8378', trim: '#e4dcca', frame: '#f0ede6', front, up, ground, side: 'w.w', yard: 'w.w', rail: 'bars', railing: '#4e4f52', roof: 'hip', tiles: TILE, chimneys: 1, shops: 'cxmo', ac: 0.25, ...more });
const SHOP = (front: number[], wall: string, ground: string, shops: string, more: Partial<Look> = {}): Look => ({ floors: 1, low: 3.6, wall, plinth: '#8a8378', trim: '#d8d4ca', frame: '#e8e6e0', front, up: '.', ground, side: '.', yard: '.', roof: 'flat', tiles: '#8f8f8c', shops, ac: 0.2, ...more });
const HALL = (front: number[], wall: string, low: number, ground: string, tiles: string, more: Partial<Look> = {}): Look => ({ floors: 1, low, bay: 4.5, wall, plinth: '#8a8378', trim: '#c9c6be', frame: '#dcdad4', front, up: '.', ground, side: '.s.', yard: '.', roof: 'gable', tiles, rise: 1.8, shops: 'o', ac: 0, ...more });
const FLATS = (front: number[], wall: string, floors: number, up: string | string[], ground: string, more: Partial<Look> = {}): Look => ({ floors, low: 3.2, tall: 2.85, bay: 3.3, wall, plinth: '#8b8475', trim: '#dcd6c8', frame: '#eceae3', front, up, ground, side: '..s', yard: 'wBww', rail: 'solid', railing: '#dedacd', roof: 'flat', tiles: '#8f8f8c', chimneys: 6, shops: 'x', ac: 0.35, ...more });

export const SOUTH_LOOKS: Record<string, Look> = {
  ...KAREV_LOOKS, ...KAREV_SOUTH_LOOKS, ...NORTH_LOOKS, ...EAST_LOOKS, ...WEST_LOOKS, ...SEAM_LOOKS, ...FIELD_LOOKS, ...MEND_LOOKS,
  /* ---- from the bus station to the railway station ---- */
w849618793: SHOP(NE, '#dcd8cc', '=SSESSESESS', '=kkeeppbbmo', { low: 3.9, trim: '#b8b4aa', tiles: '#8d9092', roof: 'gable', rise: 1.1 }), // Нова Трговија
  'bus-office': SHOP([275, 5], '#e9e6dc', 'SES', 'o', { low: 3, trim: '#2f5fae' }),
  zhito: SHOP(NE, '#a5e6b4', 'gSEggg', 'm', { low: 3.9, front: [90, 45], base: '#8fd6a0', trim: '#8a8478', awning: '#6d6258', tiles: '#a5a39c' }), // the pale green top, shutters and the corrugated edge: June 2026
  admiral: SHOP([10, 100], '#17181d', 'SES', 'c', { low: 3.5 }),
  w849619315: FLATS([0, 90, 45], '#e6dcc2', 5, ['BWwB', 'WBwB'], 'SSESSS', { trim: '#7d3a36', railing: '#8a4440', shops: 'cchc', side: 'SwS' }), // Копачка, Admiral
  w851116317: SHOP(SW, '#1f1f20', 'SS', 'k', { low: 3, trim: '#e8c23a', side: 'S' }), // Smile Burger, on the corner of the side street
  w851116316: H(SW, '#e8e0da', 2, 'W.W', 'SSES', { awning: ['#8c3f38', '#e2dccb', '#e2dccb', '#e2dccb'], roof: 'flat', tiles: '#8d8a84', shops: '=mttt' }), w851116315: H(SW, '#d5cfc2', 2, 'wBw', 'SSE', { shops: '=tkk', awning: [null, '#2f6b52', '#2f6b52'], tiles: '#6b3f34' }),
  w851119685: H(SW, '#d9d4c8', 2, 'wWWw', 'ESSS', { shops: '=ppmm', tiles: '#6b3f34', awning: [null, null, '#e9e6de', '#e9e6de'] }), w851119687: H(SW, '#a8583f', 2, 'W.W', 'SES', { shops: '=xxc', tiles: '#2c3036', base: '#dedbd3' }),
  w851119686: { ...H(SW, '#f1efea', 3, ['WwwW', 'wWWw'], 'AAEA', { low: 4, bay: 4.4, roof: 'gable', tiles: '#7a4430', rise: 2.6, trim: '#7a5236', shops: 'mmmm', ac: 0.15 }) }, // Кит-Го
  w790297282: { floors: 2, low: 4.2, tall: 3.4, bay: 3.3, wall: '#d9a94e', plinth: '#8f7a4a', trim: '#f0e2ba', frame: '#6d4a34', front: [10, 190], up: 'w', ground: 'aDaa', side: 'w.w', yard: 'aDaa', roof: 'hip', tiles: '#a8492f', rise: 2.8, chimneys: 3, ac: 0.1 }, // the railway station
  w852076783: H([10], '#d9b060', 1, '.', 'wDw', { tiles: TILE }), w852076785: H([10], '#d4a856', 1, '.', 'wDw', { tiles: TILE }),
  /* ---- to the second roundabout ---- */
  'kiosk-blue': SHOP(S, '#e8ecef', 'S', 'x', { low: 2.6, trim: '#2f5fae' }),
  w851119690: H(S, '#eadfc4', 3, 'BwB', 'gDw', { tiles: '#a5402f', terrace: undefined }), w851119689: { ...H(S, '#e8dcc0', 3, '=BCB', '=SES', { low: 3.6, rail: 'bars', railing: '#b9bdc2', roof: 'flat', tiles: '#b5b0a4', trim: '#f0ebdc', shops: '=eoe', ac: 0.2 }) }, // ELKOM, ПЗУ
  w851119693: H(S, '#7d2f2c', 2, 'wBw', '=SES', { tiles: '#c0663a', awning: '#d9d2c2', shops: '=eee' }), w851119688: H([191, 100], '#efece6', 3, 'wBw', 'gDw', { roof: 'gable', tiles: '#96452f' }),
  w852076794: { ...H([191], '#bd8a60', 2, '=..BBw', '=.EwBg', { roof: 'flat', tiles: '#3a3c42', trim: '#2c2e36', paint: ['#e9e7e2', '#e9e7e2', '#c9bcae', '#c9bcae', '#8a8d90'], rail: 'solid', railing: '#5f6478', shops: '=xqxxx', frame: '#eceae3' }) }, // the barber under a wall of wood, the home beside it with its garage
  w1047272712: H(S, '#efe8d8', 2, 'wBw', 'wDg'), w1047272716: H(S, '#b0603f', 3, 'BwB', 'SES', { awning: '#2f7a46', shops: 'mmm', trim: '#b9b4a8', frame: '#e8e6e0' }), w1047272717: H(S, '#c8764e', 3, 'BwB', '=gSES', { shops: '=xttt', railing: '#c9ccd0', trim: '#d9906a' }),
  w1047272718: H(S, '#9d9b94', 2, 'UU', 'gg', { trim: '#8f8d86', tiles: '#8a4a3a' }), w1047272719: H(S, '#b59482', 2, 'wWw', '=SSES', { shops: '=eeee', roof: 'flat', tiles: '#77706a' }),
  w1047272720: H(S, '#e0c4a8', 2, 'wBBw', '=SESS', { shops: '=otee', awning: '#f0eee8' }), w1047272723: H(S, '#ddd2e4', 2, 'wB', '=SE', { shops: '=cc', roof: 'flat', tiles: '#8d8a90' }),
  /* ---- to the third ---- */
  w1044339036: FLATS([144, 324], '#a8583f', 5, ['wBBw', 'BwwB'], 'wDww', { railing: '#ecebe6', trim: '#ecebe6' }), w1044339037: FLATS([144, 324], '#a8583f', 5, ['wBBw', 'BwwB'], 'wDww', { railing: '#ecebe6', trim: '#ecebe6' }),
  'strip-filipova': SHOP(SE, '#eceae4', '=SSESSES', '=epppeex', { awning: '#2f7a4a', trim: '#f4f2ec' }), dekordom: H([306], '#efefec', 1, '.', '=SES', { low: 3.4, roof: 'gable', tiles: '#a5553f', rise: 2.6, shops: '=tet', side: '.', yard: '.', plinth: '#4a4a56', chimneys: 0, faces: { 0: { ground: '=.w.D' }, 180: { ground: '=..ww' } } }),
  'strip-beldona': SHOP(SE, '#f3f3f0', '=SESSESSE', '=ttmmcccc', { low: 4, trim: '#ffffff' }), 'urban-bakery': SHOP(SE, '#8a8d90', '=SSESS', '=bbbbb', { low: 4.2, trim: '#2a2b2d', frame: '#1f2022' }), 'wood-shop': SHOP(SE, '#dccbb0', '=SE', '=tt'),
  w1044339038: FLATS([144, 54], '#e8ddc4', 4, 'BwwB', 'wDww', { roof: 'hip', tiles: TILE, chimneys: 2 }), w1044339041: { ...H(SE, '#eadfc6', 3, 'RRR', 'SES', { roof: 'flat', tiles: '#b5b0a4', shops: 'o' }) }, w1044339040: SHOP(SE, '#33363a', '=SESS', '=eeee', { roof: 'gable', tiles: '#a83f34', rise: 1.8 }),
  w1044339039: { floors: 3, low: 4.4, tall: 3.4, bay: 3.8, wall: '#e9e7e2', plinth: '#8f8a80', trim: '#f4f3ef', frame: '#5a1f28', front: [144, 54], up: ['OCO', 'COC'], ground: '=SESSSES', side: 'O.', yard: 'w.w', roof: 'flat', tiles: '#a9a69d', shops: '=mmmeeee', ac: 0.2 }, // ТехноМаркет and the second Жито
  w1044339042: H(SE, '#dccba8', 2, 'wBw', 'wDw'), w1047275307: HALL(NW, '#efefec', 7, 'g..g..g', '#c4c6c8', { roof: 'flat' }), w1047275308: HALL(NW, '#efefec', 6, 'SgEg', '#c4c6c8', { roof: 'flat' }),
  w183837455: { floors: 2, low: 3.6, tall: 3.4, bay: 3.4, wall: '#f0eee8', plinth: '#8f8a80', trim: '#dcd8cc', frame: '#eceae4', front: [144, 324], up: 'RRRR', ground: 'RRER', side: 'w.w', roof: 'gable', tiles: '#a5472f', rise: 2.6, shops: 'o', ac: 0.1 }, w183837460: { floors: 2, low: 3.6, tall: 3.4, bay: 3.4, wall: '#f0eee8', plinth: '#8f8a80', trim: '#dcd8cc', frame: '#eceae4', front: [54, 234], up: 'RRRR', ground: 'RERR', side: 'w.w', roof: 'gable', tiles: '#a5472f', rise: 2.6, shops: 'o', ac: 0.1 }, // ОУ Малина Поп Иванова
  bobi: SHOP(SE, '#c9a47c', '=SSE', '=bbb', { low: 3, trim: '#c0392b' }), burek: SHOP(SE, '#f0eeea', '=SE', '=bb', { low: 2.9, trim: '#d8cfbe', tiles: '#8d8f92', roof: 'gable', rise: 0.7 }), 'hall-brown': HALL([160], '#eceae2', 3.4, 'w.D', '#7a5040'),
  /* ---- Лукоил, the gym, РУЕН ---- */
  'lukoil-shop': SHOP([277], '#f4f4f2', '=.SSES.', '=mmmmmm', { low: 4, trim: '#f4f4f2', frame: '#2c2c2e' }), 'lukoil-cafe': SHOP(N, '#3a3d40', 'SS', 'k', { low: 3.4, frame: '#26272a', side: 'S', trim: '#26272a' }),
  premium: { floors: 1, low: 3.5, bay: 3.4, wall: '#cfd3d6', plinth: '#6d7174', trim: '#e6e8ea', frame: '#3a3d40', front: [7, 97, 277], up: '.', ground: 'SSESS', side: 'S.S', yard: 'w.D', roof: 'flat', tiles: '#a9adb0', shops: 'kpkc', ac: 0 },
  'red-hall': HALL([277], '#a3aaa0', 5, '.g..', '#a5402f', { rise: 2.4 }), ruen: { floors: 2, low: 3.6, tall: 3.3, bay: 3.2, wall: '#b9b7bb', plinth: '#8f9294', trim: '#c9cccd', frame: '#6d7a86', front: [7, 187], up: 'RRRR', ground: 'RRRERR', side: 'w.', roof: 'flat', tiles: '#9a9d9f', shops: 'o', ac: 0.3 },
  'ruen-gate': H(N, '#f1efe9', 1, '.', 'wDw', { roof: 'gable', tiles: '#b04a32', rise: 1.7, chimneys: 0 }), 'ruen-works': HALL([277], '#d5d6d4', 6.5, 'g...g', '#a5a8aa', { roof: 'flat' }), 'ruen-hall': HALL([277], '#d5d6d4', 5, 'g..g', '#a84a44'), 'ruen-office': { floors: 2, low: 3.5, tall: 3.3, bay: 3.3, wall: '#f2f2ef', plinth: '#9a9d9f', trim: '#e0e1e0', frame: '#4a5258', front: [7, 187], up: 'RRRR', ground: 'RRERRR', side: 'R', roof: 'flat', tiles: '#a5a8aa', shops: 'o', ac: 0.2 },
  pavilion: SHOP(N, '#4b4e52', '=CCEC', 'o', { frame: '#2f3134', trim: '#3a3d40' }), tower: { floors: 9, low: 3.6, tall: 3.05, bay: 3.8, wall: '#dcdad4', plinth: '#9a9890', trim: '#efeeea', frame: '#2c3338', front: [7, 187], up: ['OOUOO', 'OOOOU', 'UOOOO'], ground: 'UUUUU', side: '.O.', roof: 'flat', tiles: '#8f8d88', ac: 0 },
  'post-blue': { floors: 2, low: 3.4, tall: 3.1, bay: 3, wall: '#c9d4dc', plinth: '#7d8184', trim: '#3f6f9e', frame: '#2f5a86', front: [187, 277], up: 'CCC', ground: 'SES', side: 'w.w', roof: 'hip', tiles: '#7a8288', shops: 'o' },
  w1212048120: { floors: 1, low: 6, bay: 3, wall: '#f0ece2', plinth: '#a39a8a', trim: '#d8c9a4', frame: '#7a5a3e', front: [277, 187], up: '.', ground: 't.Dt', side: 't.t', roof: 'hip', tiles: '#9c4a34', rise: 2.6, chimneys: 0, ac: 0 },
  w184159003: { floors: 2, low: 3.4, tall: 3.2, bay: 3.4, wall: '#f0e2b0', plinth: '#8f8a80', trim: '#e07a4a', frame: '#f4f2ec', front: [90, 180, 270], up: 'WWwW', ground: 'WDWW', side: 'w.w', roof: 'flat', tiles: '#a5a098', shops: 'o', ac: 0 },
  w184147965: FLATS([187, 7], '#cdbfa4', 6, ['BwwB', 'wBBw'], '=SSESSSSESSSSS', { base: '#f0efea', shops: '=pppoommmmxxmm', railing: '#e4decd' }), w184147957: FLATS([187, 7], '#b06a4c', 5, ['BwBw', 'wBwB'], 'wDww', { trim:'#f1dfbd', frame:'#f5efe1', railing: '#ecebe4' }), w184147989: FLATS([187, 7], '#b8755a', 6, ['BwwB', 'BwBw'], 'wDww', { railing: '#eceae2' }), w184147969: FLATS([187, 7], '#ad6448', 5, ['wBwB', 'BwwB'], 'wDww', { railing: '#ecebe4' }),
  'mak-kiosk': SHOP(N, '#f0f2f4', 'SE', 'm', { low: 3, trim: '#2f5fae' }), 'mak-hall': HALL(N, '#a8433a', 4.4, '.g.g', '#8a8d8f'), 'shed-a': HALL(N, '#ecebe6', 3.2, 'g.', '#b9bbbb'),
  /* ---- Autowelt and what follows ---- */
  w710997472: { floors: 1, low: 5, bay: 3.6, wall: '#8a8f96', plinth: '#5e6166', trim: '#b4b8bd', frame: '#2a2c2f', front: [7], up: '.', ground: '=CCSESSSSS', side: '.', yard: '.g.', roof: 'flat', tiles: '#8d9094', shops: '=ooooooo', ac: 0.1 },
  w711017004: { floors: 2, low: 4, tall: 3.2, bay: 4, wall: '#d5d6d3', plinth: '#8a8c8c', trim: '#eceded', frame: '#5a6066', front: [7, 97], up: 'RRRR', ground: 'SRESR', side: 'R.R', yard: '.g.', roof: 'flat', tiles: '#a5a8a8', shops: 'o', ac: 0.2 },
  'green-office': { floors: 2, low: 3.3, tall: 3, bay: 2.9, wall: '#83a574', plinth: '#7d8178', trim: '#d5dbd0', frame: '#eef0ea', front: [7, 277], up: 'wwwwww', ground: 'wwDw', side: 'ww', yard: 'ww', roof: 'hip', tiles: '#b9bfbc', rise: 1.3, chimneys: 0, ac: 0.4 }, 'saw-hall': HALL(N, '#c9c4b8', 6, 'g..g', '#8f8f8c'),
  w1385031276: HALL(SO, '#d8d3c6', 6, 'R.R.g', '#9a9a96', { roof: 'flat' }), w1385031275: { floors: 2, low: 3.6, tall: 3.3, bay: 3.4, wall: '#dcd6c8', plinth: '#8a857a', trim: '#c4bca8', frame: '#e8e4da', front: [187], up: 'RRRR', ground: 'RRER', side: 'w.', roof: 'flat', tiles: '#9a9a96', shops: 'o' }, w1385031277: HALL(SO, '#d0cabc', 5, 'g.R', '#9a9a96', { roof: 'flat' }),
  kuze: SHOP(SO, '#e9e8e4', '=gEggS', '=o', { low: 5, trim: '#26282b', frame: '#c4c6c8' }), keramika: SHOP(SO, '#e8c23a', '=SSE', '=ttt', { trim: '#c79a1f' }), 'hall-red-1': HALL(SO, '#b0403a', 7, 'g..g..g', '#8a3a36'), 'office-blue': H(SO, '#f3f3f0', 2, 'wWw', 'wDw', { roof: 'flat', tiles: '#a5a8aa', trim: '#2f5fae' }), 'shed-white': HALL(SO, '#efeeea', 3.4, 'g.', '#c4c4c0'),
  'old-factory': { floors: 3, low: 4, tall: 3.8, bay: 3.8, wall: '#e6e8e8', plinth: '#8a8d8f', trim: '#4a78b0', frame: '#8f9698', front: [7, 187], up: 'RRRR', ground: 'g.RR', side: 'R', roof: 'flat', tiles: '#9a9d9f', ac: 0 }, 'old-tower': { floors: 6, low: 4, tall: 3.8, bay: 3.6, wall: '#eceded', plinth: '#8a8d8f', trim: '#4a78b0', frame: '#7d8488', front: [7, 277], up: 'RR.R', ground: '.g', side: 'R', roof: 'flat', tiles: '#9a9d9f', ac: 0 },
  'tigar-metal': HALL([328], '#e4dcc6', 4.8, 'gEgS', TILE),
  'tigar-grey': H([324], '#b8b8af', 2, 'wWw', 'wDw', { roof:'gable', tiles:TILE }),
  'tigar-shops': H([323], '#edbe98', 3, 'wBw', 'SES', { roof:'gable', shops:'o', tiles:TILE }),
  'garden-shed': HALL([143], '#f0eada', 2.8, 'D.w', '#95877a'),
  'vine-white': H([149], '#f4f0df', 2, '=wBBw', 'wDww', { roof:'gable', tiles:'#bd5f39', rise:2.2, frame:'#685449', ac:.32, chimneys:2 }),
  'vine-ochre': H([149], '#d79968', 2, '=LLL', 'wDw', { roof:'gable', tiles:'#be5635', rise:1.85, trim:'#f6d7ad', tall:2.5, low:2.65, ac:0 }),
  'vine-annex': H([149], '#eae4cd', 1, '.', 'Dg', { roof:'flat', ac:0 }),
  'vine-cream': H([329], '#e7d2b0', 2, 'wLw', 'wDw', { roof:'gable', tiles:'#ba774d', rise:2.35 }),
  'vine-shed': HALL([329], '#d8bf99', 2.8, 'gD', TILE),
  'field-brick': H([329], '#ab6248', 2, 'wwB', 'gDw', { roof:'gable', tiles:'#90736a' }),
  'field-cream': H([329], '#f1ddba', 2, 'wBw', 'wDw', { roof:'hip', tiles:TILE }),
  'orchard-back': H([149], '#bf7655', 3, 'wBw', 'gDw', { roof:'gable', tiles:TILE }),
  'orchard-cottage': H([149], '#efdfc9', 1, '.', 'wwDw', { roof:'hip', tiles:'#947966' }),
  'peach-front': H([149], '#dfa58e', 3, 'wBw', 'wDw', { trim:'#fff5e4', tiles:TILE, roof:'gable' }),
  /* ---- the school and across from it ---- */
  w184147932: { floors: 3, low: 3.7, tall: 3.5, bay: 3.6, wall: '#a34a35', plinth: '#7d776d', trim: '#efece4', frame: '#f2f0ea', front: [90, 180, 0, 270], up: 'RRRR', ground: 'RRRR', side: 'R', yard: 'RR', roof: 'flat', tiles: '#a05a48', shops: 'o', ac: 0.08 }, w184147956: HALL([180, 0], '#e2d8cc', 8, 'R.R.R', '#b0605a', { side: '.' }),
  alma: H([324, 54], '#e6d4ae', 3, 'BwB', '=SES', { shops: '=tom' }), 'brick-open': H([324, 54], '#b0603f', 2, 'UwU', 'gUD', { trim: '#b9b4a8', tiles: '#c0663a' }), 'white-three': H([324, 54], '#f0eee9', 3, 'BWB', 'wDg'), 'alma-hall': { floors: 2, low: 4, tall: 3.4, bay: 3.8, wall: '#e9e6de', plinth: '#8f8a80', trim: '#c9a45c', frame: '#4a4c50', front: [324, 7, 277], up: 'OwO', ground: 'SSES', side: 'w.w', roof: 'hip', tiles: '#9c4a34', rise: 2.4, shops: 'tooo', ac: 0.2 },
  /* ---- Жито Ориз: the tower and the silos of steel are in landmarks-south.ts ---- */
  w1044334662: HALL([0], '#8f897c', 5, '.', '#7d776c', { roof: 'flat' }), w1044334663: HALL([0], '#c2c6c8', 5, '.', '#aeb3b6', { roof: 'flat' }),
  w1044334661: { floors: 2, low: 4.4, tall: 4, bay: 4.4, wall: '#eceae3', plinth: '#a09a8c', trim: '#dcd8cc', frame: '#5a5d5f', front: [0, 90], up: 'wwRw', ground: 'g.wD', side: 'w.', yard: 'w.g', roof: 'gable', tiles: '#c0643c', rise: 3.4, chimneys: 0, shops: 'o', ac: 0.05 }, w1044334664: HALL([0, 90], '#e4e0d4', 5, 'g.w', '#b0583c'), 'mill-gate': H([0], '#e8e4da', 1, '.', 'wD', { roof: 'flat', tiles: '#8f8a80', low: 2.7 }),
};
const WALLS = ['#e6dcc4', '#efece4', '#d9b978', '#c98a6a', '#b0664a', '#dccbb8', '#d6c4a4', '#e8d4c0', '#cfd4d0'];
/** Houses in the second row, which nobody has looked at closely: ordinary ones, all a little different. */
export function southLook(id: string, p: Pt[]): Look {
  const known = SOUTH_LOOKS[id]; if (known) return known; if (/^e\d/.test(id)) return eastLook(id, p); if (/^[rm]\d/.test(id)) return westLook(id, p);
  let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973;
  let a = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; a += (x * v - u * y) / 2; });
  const small = Math.abs(a) < 70; return H([[45, 135, 225, 315][n % 4], [45, 135, 225, 315][(n + 1) % 4]], WALLS[n % WALLS.length], small ? 1 : n % 3 ? 2 : 3, ['wBw', 'BwB', 'wWw'][n % 3], ['wDw', 'gDw', 'wDg'][(n >> 2) % 3], { tiles: [TILE, RUST, '#8a4a3c', '#9c4030'][(n >> 3) % 4], roof: n % 4 ? 'hip' : 'gable' });
}

/** A name on a wall. on: the house; face: which wall, 0 north, 90 east; at: how far along it, 0 left, 1 right as one looks at it; w, h metres; z: above the floor of the house; o: how far in front. */
export interface Sign { on: string; face: number; at: number; w: number; z: number; h: number; text: string; bg: string; fg: string; o?: number; round?: boolean; script?: boolean }
const G = '#2f8f3a', RED = '#c8202a';
export const SOUTH_SIGNS: Sign[] = [
  { on:'tigar-metal', face:328, at:0.5, w:6, z:4.1, h:0.85, text:'TIGAR METAL LIMARIJA', bg:'#ebbd40', fg:'#512c20' },
  ...KAREV_SIGNS, ...KAREV_SOUTH_SIGNS, ...NORTH_SIGNS, ...EAST_SIGNS, ...WEST_SIGNS, ...SEAM_SIGNS, ...FIELD_SIGNS,
  // Along the bus station, from the south
  { on: 'zhito', face: 90, at: 0.45, w: 9, z: 2.9, h: 0.9, text: 'ЖИТО МАРКЕТИ', bg: '#2f8a34', fg: '#ffffff' }, { on: 'zhito', face: 45, at: 0.5, w: 4.6, z: 2.85, h: 0.8, text: 'ЖИТО', bg: '#4caf3a', fg: '#ffffff' },
  { on: 'w849618793', face: 45, at: 0.1, w: 3.4, z: 2.9, h: 0.6, text: 'ЈАНА', bg: '#d8467e', fg: '#ffffff' }, { on: 'w849618793', face: 45, at: 0.34, w: 4.4, z: 2.9, h: 0.7, text: 'БОРЧЕ МОТОРС', bg: '#f2f2ee', fg: '#c8202a' }, { on: 'w849618793', face: 45, at: 0.54, w: 4.2, z: 2.9, h: 0.7, text: 'АПТЕКА РОСИЦА', bg: '#2f5fae', fg: '#ffffff' }, { on: 'w849618793', face: 45, at: 0.7, w: 2.8, z: 2.9, h: 0.6, text: 'КАМЕЛ', bg: '#6a3f26', fg: '#fff4dc' }, { on: 'w849618793', face: 45, at: 0.815, w: 2.6, z: 2.9, h: 0.5, text: 'ОВОШЈЕ И ЗЕЛЕНЧУК', bg: '#2f7a46', fg: '#ffffff' }, { on: 'w849618793', face: 45, at: 0.94, w: 3, z: 2.9, h: 0.7, text: 'SPORT LIFE', bg: '#1f4f9a', fg: '#ffffff' },
  ...[...'НОВА ТРГОВИЈА'].flatMap((text, i): Sign[] => text === ' ' ? [] : [{ on: 'w849618793', face: 45, at: 0.24 + i * 0.044, w: 0.95, z: 4.5, h: 0.95, text, bg: '#f4f4f0', fg: RED }]), { on: 'bus-office', face: 275, at: 0.5, w: 6, z: 2.45, h: 0.5, text: 'АВТОБУСКА СТАНИЦА КОЧАНИ', bg: '#1c4fa0', fg: '#ffffff' },
  { on: 'w849619315', face: 0, at: 0.26, w: 7, z: 2.6, h: 0.8, text: 'КОПАЧКА', bg: RED, fg: '#ffffff', o: 1.25 },
  { on: 'w851116317', face: 225, at: 0.5, w: 4, z: 2.6, h: 0.85, text: 'SMILE BURGER', bg: '#1a1a1a', fg: '#f2c230' }, { on: 'w851116316', face: 225, at: 0.14, w: 1.7, z: 2.45, h: 0.4, text: 'TOBAKO', bg: '#f1f0ec', fg: '#2a2a2c' },
  { on: 'w851116315', face: 225, at: 0.5, w: 3.4, z: 2.5, h: 0.7, text: 'СКАРА БРИОНИ', bg: '#a5321f', fg: '#ffffff' }, { on: 'w851119685', face: 225, at: 0.28, w: 3.4, z: 2.6, h: 0.65, text: 'АПТЕКА', bg: '#f2f4f0', fg: G }, { on: 'w851119685', face: 225, at: 0.76, w: 3, z: 2.65, h: 0.5, text: 'ОВОШЈЕ', bg: '#f0f0ea', fg: '#2f7a46' },
  { on: 'w851119687', face: 225, at: 0.3, w: 2.4, z: 1.7, h: 0.9, text: 'СЕ ИЗДАВА', bg: '#f0d83a', fg: '#1f3f9c' },
  { on: 'w851119686', face: 225, at: 0.5, w: 8.4, z: 3.55, h: 1, text: 'КИТ-ГО МАРКЕТИ', bg: '#f4f6f8', fg: '#1f4f9a' }, { on: 'w851119686', face: 135, at: 0.5, w: 5, z: 3.55, h: 0.9, text: 'КИТ-ГО', bg: '#f4f6f8', fg: '#e07a1f' },
  { on: 'w790297282', face: 10, at: 0.5, w: 5, z: 4.3, h: 0.7, text: 'КОЧАНИ', bg: '#f2ead0', fg: '#2a2a2a' }, { on: 'w790297282', face: 190, at: 0.5, w: 5, z: 4.3, h: 0.7, text: 'КОЧАНИ', bg: '#f2ead0', fg: '#2a2a2a' },
  { on: 'w851119689', face: 191, at: 0.25, w: 3, z: 3.05, h: 0.6, text: 'ELKOM', bg: '#1f3f7a', fg: '#ffffff' }, { on: 'w851119689', face: 191, at: 0.78, w: 4, z: 3.05, h: 0.6, text: 'ПЗУ АПОЛОНИЈА', bg: '#f4f4f0', fg: '#3a4a5c' }, { on: 'w851119693', face: 191, at: 0.5, w: 5.4, z: 2.6, h: 0.65, text: 'АВТО ПОИНТ · АВТО ДЕЛОВИ', bg: '#e9e9e6', fg: RED },
  { on: 'w852076794', face: 191, at: 0.3, w: 3, z: 2.6, h: 0.55, text: 'BARBER SHOP', bg: '#232426', fg: '#e8dcc0' }, { on: 'w1047272716', face: 191, at: 0.5, w: 4.6, z: 2.6, h: 0.6, text: 'ДИСКОНТ ДАНИ', bg: '#3a2a20', fg: '#f2c230' },
  { on: 'w1047272717', face: 191, at: 0.62, w: 3, z: 2.55, h: 0.5, text: 'АК-ТИМ', bg: '#eef0ee', fg: RED }, { on: 'w1047272719', face: 180, at: 0.6, w: 6.4, z: 2.6, h: 0.6, text: 'ВЕДИ МЕТАЛ · CFMOTO', bg: '#f2f3f1', fg: '#1d1e20' }, { on: 'w1047272720', face: 180, at: 0.2, w: 3.4, z: 2.6, h: 0.55, text: 'VIP POSTA', bg: '#f4f2ec', fg: '#b08a2e' }, { on: 'w1047272720', face: 180, at: 0.7, w: 6, z: 2.6, h: 0.7, text: 'ЖЕЛЕЗАРА ВЕДИ МЕТАЛ', bg: '#1c1d1f', fg: '#f2f0ea' }, { on: 'w1047272723', face: 180, at: 0.5, w: 3, z: 2.6, h: 0.55, text: 'ЗЛАТКА', bg: '#f0e8f4', fg: '#7a4a9a', script: true },
  { on: 'strip-filipova', face: 144, at: 0.25, w: 5, z: 2.75, h: 0.65, text: 'АПТЕКА ФИЛИПОВА', bg: '#2f5fae', fg: '#ffffff' }, { on: 'strip-filipova', face: 144, at: 0.68, w: 4.2, z: 2.75, h: 0.65, text: 'ЕЛЕКТРА', bg: '#1f2022', fg: '#ffffff' }, { on: 'orbis', face: 246, at: 0.42, w: 2.6, z: 2.5, h: 0.45, text: 'ОРБИС', bg: '#1d2a24', fg: '#e0b82e' }, { on: 'dekordom', face: 306, at: 0.5, w: 4.2, z: 2.6, h: 0.6, text: 'ДЕКОРДОМ', bg: '#efefec', fg: '#55565a' }, { on: 'dekordom', face: 216, at: 0.64, w: 2.4, z: 1.55, h: 0.5, text: 'САЛОН ЗА ТЕПИСИ', bg: '#efefec', fg: '#55565a' }, { on: 'dekordom', face: 216, at: 0.87, w: 2.4, z: 1.55, h: 0.5, text: 'ДЕКОРДОМ', bg: '#efefec', fg: '#55565a' },
  { on: 'kipper', face: 285, at: 0.5, w: 4, z: 2.75, h: 0.7, text: 'kipper', bg: '#d0312f', fg: '#f4f0e6' }, { on: 'kipper', face: 15, at: 0.9, w: 2.6, z: 1.3, h: 1.2, text: 'kipper', bg: '#d0312f', fg: '#f4f0e6' }, { on: 'kipper', face: 15, at: 0.66, w: 2.2, z: 1.3, h: 1, text: 'kipper', bg: '#d0312f', fg: '#f4f0e6' },
  { on: 'strip-beldona', face: 144, at: 0.78, w: 6, z: 3.05, h: 0.8, text: 'Beldona', bg: '#2f6fae', fg: '#ffffff', script: true }, { on: 'strip-beldona', face: 144, at: 0.4, w: 4.6, z: 3.05, h: 0.7, text: 'МАРКЕТ', bg: '#e8d23a', fg: '#2f7a46' },
  { on: 'urban-bakery', face: 144, at: 0.5, w: 8, z: 3.25, h: 0.7, text: 'URBAN BAKERY', bg: '#77797c', fg: '#f4e2b0' }, { on: 'w1044339040', face: 144, at: 0.5, w: 6.4, z: 2.75, h: 0.75, text: 'AVTO EXPRESS', bg: '#c8202a', fg: '#ffffff' },
  { on: 'w1044339039', face: 144, at: 0.24, w: 4.6, z: 3.45, h: 0.85, text: 'ЖИТО', bg: '#4caf3a', fg: '#ffffff', o: 1.95 }, { on: 'w1044339039', face: 144, at: 0.7, w: 8.4, z: 3.45, h: 0.95, text: 'ТЕХНОМАРКЕТ', bg: '#d0205a', fg: '#ffffff', o: 1.95 },
  { on: 'w183837455', face: 144, at: 0.4, w: 9, z: 3.3, h: 0.6, text: 'ОУ „МАЛИНА ПОП ИВАНОВА“', bg: '#f0eee8', fg: '#3a3a3c' }, { on: 'bobi', face: 144, at: 0.5, w: 7, z: 2.35, h: 0.6, text: 'БУРЕКЏИЛНИЦА БОБИ', bg: RED, fg: '#ffffff' }, { on: 'burek', face: 144, at: 0.5, w: 5.4, z: 2.3, h: 0.5, text: 'КОЧАНСКИ ЕКСТРА БУРЕК', bg: '#f4f0e6', fg: '#8a2a20' },
   { on: 'ruen', face: 7, at: 0.88, w: 6, z: 6.6, h: 1.6, text: 'РУЕН', bg: '#e2e3e2', fg: '#1f4f9a' },
  { on: 'w184147965', face: 187, at: 0.86, w: 5, z: 2.55, h: 0.7, text: 'МАРКЕТ', bg: RED, fg: '#ffffff' }, { on: 'w184147965', face: 187, at: 0.2, w: 3.6, z: 2.55, h: 0.6, text: 'ПЗУ', bg: '#26303a', fg: '#ffffff' }, { on: 'mak-kiosk', face: 7, at: 0.5, w: 4.6, z: 2.35, h: 0.55, text: 'МАКПЕТРОЛ', bg: '#2f5fae', fg: '#ffffff' },
  { on: 'w710997472', face: 7, at: 0.9, w: 4, z: 3.95, h: 0.95, text: 'WELT', bg: '#d8232a', fg: '#ffffff' }, { on: 'w710997472', face: 7, at: 0.765, w: 4, z: 3.95, h: 0.95, text: 'AUTO', bg: '#e9eaeb', fg: '#141416' },
  { on: 'w711017004', face: 7, at: 0.5, w: 10, z: 7.4, h: 1.2, text: 'ФЛОРИС', bg: '#d5d6d3', fg: '#c8202a' }, { on: 'w711017004', face: 97, at: 0.8, w: 7, z: 3.6, h: 0.8, text: 'ОФИС ЕКСПРЕС', bg: '#1f4f9a', fg: '#ffffff' },
  { on: 'kuze', face: 187, at: 0.5, w: 13, z: 3.95, h: 0.95, text: 'КУЗЕ МОТОРС · ТЕХНИЧКИ ПРЕГЛЕД', bg: '#26282b', fg: '#ffffff' }, { on: 'keramika', face: 187, at: 0.5, w: 8, z: 2.75, h: 0.75, text: 'КЕРАМИКА', bg: '#f2c832', fg: '#8a2a20' },
  { on: 'alma', face: 324, at: 0.5, w: 4, z: 2.6, h: 0.6, text: 'АЛМА', bg: '#f4f0e6', fg: '#8a2a5a' }, { on: 'alma-hall', face: 324, at: 0.5, w: 6, z: 3.3, h: 0.8, text: 'АЛМА', bg: '#f4f0e6', fg: '#8a2a5a' },
  { on: 'w1044334661', face: 0, at: 0.12, w: 7, z: 5.2, h: 0.9, text: 'ФАБРИКА ЗА ОРИЗ', bg: '#2f7d3a', fg: '#ffffff' },
];

/** How high these really are: their descriptions are only about the ground floor, or there is none. */
const HIGH: Record<string, number> = { premium: 9, w1044334662: 25, w1044334663: 17 };
export const tallOf = (id: string, l: Look) => HIGH[id] ?? (l.low ?? 3.1) + (l.floors - 1) * (l.tall ?? 2.9);
