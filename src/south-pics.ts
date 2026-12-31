/** Signs, painted walls and fences along ул. Тодосија Паунов, drawn for both views. */
type C = CanvasRenderingContext2D;
/** Pictures for signs, fences and painted walls: name, width, height. */
export const PICS: [string, number, number][] = [
  ['bees', 512, 128], ['co2', 512, 128], ['bloom', 512, 128], ['lukoil', 176, 512], ['autowelt', 128, 512], ['mak', 192, 224], ['gym', 256, 256], ['gym-wide', 384, 200], ['gym-tall', 48, 176], ['food', 192, 192], ['offers', 192, 192], ['canopy3', 512, 48], ['minimarket', 384, 60], ['flag-luk', 64, 264], ['flag-95', 64, 264], ['flag-98', 64, 264], ['flag-diesel', 64, 264], ['poster1', 256, 128], ['poster2', 256, 128], ['poster3', 256, 128], ...[1, 2, 3, 4, 5, 6].map((n): [string, number, number] => [`no${n}`, 48, 84]), ['exit', 256, 96], ['pharmacy', 384, 72], ['kitchen', 512, 72], ['menu', 256, 192], ['lunch', 256, 192], ['man', 128, 56], ['woman', 128, 56], ['gate', 768, 96], ['stokomak', 384, 128], ['stokomak-tall', 64, 256], ['tigar', 256, 96], ['keramika', 256, 192], ['orev', 256, 128], ['mesh', 128, 64], ['bars', 128, 64], ['logo', 128, 128], ['canopy', 512, 64], ['admiral', 384, 160], ['admiral-door', 160, 320], ['leaf', 512, 320], ['club', 128, 160], ['shutter', 256, 192], ['shutter2', 256, 192], ['canopy2', 512, 64], ['banner', 1024, 64], ['welt', 32, 128], ['bus', 512, 96],
  ['tools', 448, 112], // spare space at the end of the last existing row
];
export function paintPics(key: string, c: C, w: number, h: number) {
  const r = (x: number, y: number, a: number, b: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, a, b); }, o = (x: number, y: number, a: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, a, 0, 7); c.fill(); };
  const t = (s: string, x: number, y: number, size: number, f: string, wide = w * 0.94, face = '700') => { c.fillStyle = f; c.font = `${face} ${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, wide); };
  const flower = (x: number, y: number, a: number, f: string, heart: string) => { for (let i = 0; i < 7; i++) o(x + Math.cos(i * 0.9) * a * 0.62, y + Math.sin(i * 0.9) * a * 0.62, a * 0.42, f); o(x, y, a * 0.34, heart); };
  // Faded pigment and bare patches, with different wear on each existing atlas tile.
  if (['bees','co2','bloom'].includes(key)) {
    c.save(); c.globalAlpha = .82;
  }
  if (key === 'tools') {
    r(0,0,w,h,'#e1ded2');
    for(let i=0;i<4;i++) {
      const x=112*i;
      r(x,0,2,h,'#7c7970');
      t(i===3?'КУЗЕ':'MAXPULS',x+56,20,17,'#aa512f',104);
      if(i===3) { t('МОТОРС',x+56,58,14,'#50555d',100); continue; }
      const c=i===1?'#525657':'#b65727';
      if(i===0) {
        r(x+26,45,53,23,c); r(x+74,49,24,13,'#343333'); r(x+39,58,15,34,c); r(x+29,87,39,9,'#383937');
      } else {
        for(const u of [30,82]) { o(x+u,81,13,'#353431'); o(x+u,81,6,'#9c9b92'); }
        r(x+17,65,78,12,c); r(x+45,48,33,18,'#343536');
        for(let j=0;j<23;j++) r(x+8+j,33+1.5*j,4,4,'#333538');
      }
    }
  } else if (key === 'bees') {
    r(0, 0, w, h, '#a9cfe0'); r(0, 92, w, 40, '#6f9a4a'); for (let i = 0; i < 9; i++) { c.strokeStyle = '#3f6a2f'; c.lineWidth = 4; c.beginPath(); c.moveTo(26 + i * 58, 128); c.lineTo(26 + i * 58, 62 + (i % 3) * 14); c.stroke(); flower(26 + i * 58, 58 + (i % 3) * 14, 22, ['#d8504a', '#f0b83a', '#e88ab4', '#f4f0e6'][i % 4], '#5a3a24'); }
    for (let i = 0; i < 5; i++) { const x = 60 + i * 100, y = 22 + (i % 2) * 14; c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - 4, y - 9, 6, 11, -0.4, 0, 7); c.ellipse(x + 7, y - 9, 6, 11, 0.4, 0, 7); c.fill(); c.fillStyle = '#f0b52a'; c.beginPath(); c.ellipse(x, y, 16, 9, 0, 0, 7); c.fill(); for (const q of [-6, 1, 8]) r(x + q, y - 8, 3, 16, '#1f1a14'); }
  } else if (key === 'co2') {
    r(0, 0, w, h, '#e8b05a'); r(0, 60, w, 70, '#d8783a'); o(420, 54, 34, '#f4e2a0'); for (let i = 0; i < 22; i++) { const b = 26 + ((i * 37) % 52); r(i * 24, 128 - b, 21, b, ['#2f3a4a', '#3d4a5c', '#25303e'][i % 3]); for (let y = 128 - b + 6; y < 124; y += 11) for (const q of [4, 12]) if ((i * 7 + y) % 3) r(i * 24 + q, y, 4, 5, '#f0d48a'); } t('CO2 REVOLUTION', 210, 32, 40, '#22301f', 380, '900');
  } else if (key === 'bloom') { r(0, 0, w, h, '#26302f'); for (let i = 0; i < 26; i++) flower((i * 83) % w, 16 + ((i * 47) % 100), 14 + (i % 4) * 5, ['#d86a7a', '#f0e6da', '#e0a23a', '#8a6ab0', '#d84a3a'][i % 5], '#f0d050'); for (let i = 0; i < 24; i++) { c.fillStyle = '#4a7a4a'; c.beginPath(); c.ellipse((i * 61) % w, 8 + ((i * 29) % 116), 15, 5, i, 0, 7); c.fill(); } }
  else if (key === 'lukoil') { r(0, 0, w, h, '#f4f4f2'); r(0, 0, w, 150, '#d8232a'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, 14); c.lineTo(w / 2 + 34, 48); c.lineTo(w / 2, 88); c.lineTo(w / 2 - 34, 48); c.closePath(); c.fill(); t('ЛУКОЙЛ', w / 2, 118, 34, '#fff'); r(0, 150, w, 46, '#2f7fc4'); t('ЕКТО', w / 2, 174, 32, '#fff'); ['ЕКТО 100', 'ЕКТО 95', 'ДИЗЕЛ', 'ГАС'].forEach((s, i) => { r(6, 202 + i * 52, w - 12, 48, i === 3 ? '#2f8f3a' : '#1f2f6a'); t(s, 50, 227 + i * 52, 16, '#fff', 76); t('88.8', 130, 227 + i * 52, 30, '#fff', 72); }); r(0, 414, w, 49, '#d8232a'); t('Минимаркет', w / 2, 440, 28, '#fff'); r(0, 463, w, 49, '#f08a24'); t('КАФЕ', w / 2, 489, 30, '#fff'); }
  else if (key === 'autowelt') { r(0, 0, w, h, '#141416'); o(w / 2, 66, 46, '#d8232a'); t('AW', w / 2, 68, 42, '#fff', 80, '900'); t('AUTO', w / 2, 146, 36, '#fff'); r(12, 170, w - 24, 42, '#d8232a'); t('WELT', w / 2, 192, 36, '#fff'); ['#c9ccd0', '#5f93bd', '#d8d8d6', '#b5442f', '#7fa05a', '#c9a13a'].forEach((f, i) => { o(36 + (i % 2) * 56, 256 + Math.floor(i / 2) * 66, 22, f); o(36 + (i % 2) * 56, 256 + Math.floor(i / 2) * 66, 14, '#232427'); }); }
  else if (key === 'mak') { c.fillStyle = '#1f4f9a'; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, 7); c.fill(); c.fillStyle = '#f08a24'; c.beginPath(); c.ellipse(w / 2, h / 2 - 26, 44, 56, 0, 0, 7); c.fill(); o(w / 2, h / 2 - 16, 28, '#f4f4f0'); t('МАКПЕТРОЛ', w / 2, 172, 24, '#fff', 150); }
  else if (key === 'gym') { // white plates on a bar, a heartbeat between them
    r(0, 0, w, h, '#0e0f10'); for (const [x, a] of [[34, 52], [52, 84], [72, 108], [184, 108], [204, 84], [222, 52]]) r(x - 7, 82 - a / 2, 14, a, '#f2f3f1'); r(14, 77, 14, 10, '#f2f3f1'); r(228, 77, 14, 10, '#f2f3f1');
    c.strokeStyle = '#8fdc2a'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); for (const [x, y] of [[82, 82], [100, 82], [110, 58], [124, 116], [138, 34], [150, 98], [158, 82], [176, 82]]) c.lineTo(x, y); c.stroke();
    t('PREMIUM', w / 2, 176, 54, '#c1d82f', 232, '900'); t('GYM & FITNESS', w / 2, 224, 30, '#f2f3f1', 226);
  } else if (key === 'exit') { r(0, 0, w, h, '#1f8f3a'); t('EXIT', 160, h / 2 + 4, 62, '#fff', 150, '900'); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(78, 48); c.lineTo(22, 48); c.moveTo(42, 26); c.lineTo(20, 48); c.lineTo(42, 70); c.stroke(); }
  else if (key === 'pharmacy') { r(0, 0, w, h, '#f6f6f4'); r(22, 28, 44, 16, '#1c7a3f'); r(36, 14, 16, 44, '#1c7a3f'); t('ЕУРОФАРМ', 226, h / 2 + 3, 50, '#1f2f6a', 290); }
  else if (key === 'kitchen') { // a cook's hat over an orange pan, the name in red and white
    r(0, 0, w, h, '#17171a'); for (const [x, y, a] of [[52, 20, 12], [68, 16, 13], [84, 20, 12]]) o(x, y, a, '#f4f2ea'); r(52, 24, 32, 12, '#f4f2ea'); c.fillStyle = '#e8792a'; c.beginPath(); c.arc(66, 42, 24, 0, Math.PI); c.fill(); r(88, 42, 26, 5, '#e8792a');
    c.strokeStyle = '#e8792a'; c.lineWidth = 3; c.beginPath(); c.moveTo(130, 54); c.quadraticCurveTo(300, 44, 496, 52); c.stroke();
    c.font = "italic 700 46px Georgia, serif"; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#d8232a'; c.fillText('Blagica', 136, 28, 170); c.fillStyle = '#f4f2ea'; c.fillText('Kitchen', 316, 30, 176); t('ГОТВЕНИ ЈАДЕЊА · КЕТЕРИНГ', 314, 64, 13, '#f4f2ea', 360);
  } else if (key === 'menu') { r(0, 0, w, h, '#f4f2ea'); r(0, 0, w, 26, '#17171a'); t('Blagica Kitchen', w / 2, 14, 18, '#e8792a', 200); for (let i = 0; i < 20; i++) { const x = 28 + (i % 5) * 50, y = 48 + Math.floor(i / 5) * 40; o(x, y, 16, '#dcd8cc'); o(x, y, 12, ['#a8441e', '#efd890', '#7a4326', '#c8322f', '#6f9a3a', '#d8943a'][(i * 5 + (i >> 2)) % 6]); o(x + 4, y - 3, 4, ['#f4e6c0', '#5f9a3a', '#d8743a'][i % 3]); r(x - 14, y + 19, 28, 2, '#8a867a'); } }
  else if (key === 'lunch') { r(0, 0, w, h, '#5a2f1a'); for (let i = 0; i < 6; i++) { const x = 44 + (i % 3) * 84, y = 50 + Math.floor(i / 3) * 92; o(x, y, 42, '#1f1d1c'); o(x, y, 36, ['#b8481f', '#e8c060', '#8a4a26', '#c8562a', '#efdca0', '#7a3a1e'][i]); for (let j = 0; j < 9; j++) o(x + Math.cos(j * 2.4) * (6 + j * 2.6), y + Math.sin(j * 2.4) * (6 + j * 2.6), 6, [['#d8743a', '#6f9a3a'], ['#c98a3a', '#f4e6c0'], ['#5a2f16', '#c8322f']][i % 3][j % 2]); } }
  else if (key === 'man' || key === 'woman') { r(0, 0, w, h, key === 'man' ? '#141517' : '#6fbf2a'); t(key.toUpperCase(), w / 2, h / 2 + 2, 34, '#fff', 116, '800'); }
  else if (key === 'gate') { r(0, 0, w, h, '#f2f2ee'); c.strokeStyle = '#8a2a20'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); t('СОУ „ГОШО ВИКЕНТИЕВ“ КОЧАНИ', w / 2, h / 2 + 3, 46, '#8a2a20'); }
  else if (key === 'stokomak-tall') { r(0, 0, w, h, '#d5d7d8'); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); t('СТОКОМАК', 0, 2, 38, '#d8232a', 220, '900'); c.restore(); }
  else if (key === 'stokomak') { r(0, 0, w, h, '#c9ccce'); t('СТОКОМАК', w / 2, 56, 58, '#d8232a', 350, '900'); c.strokeStyle = '#2f8f3a'; c.lineWidth = 9; c.beginPath(); c.moveTo(30, 100); c.quadraticCurveTo(190, 84, 354, 104); c.stroke(); }
  else if (key === 'tigar') { r(0, 0, w, h, '#f4f4f2'); r(0, 0, w, 18, '#d8232a'); r(0, h - 18, w, 18, '#d8232a'); t('TIGAR', w / 2, h / 2 + 2, 50, '#d8232a', 230, '900'); }
  else if (key === 'keramika') { r(0, 0, w, h, '#f2c832'); t('КЕРАМИКА', w / 2, 56, 42, '#8a2a20'); t('КУЗЕ 2000', w / 2, 108, 36, '#25282d'); for (let i = 0; i < 6; i++) r(14 + i * 39, 146, 34, 34, ['#a8492f', '#d8c8a8', '#5f93bd'][i % 3]); }
  else if (key === 'orev') { r(0, 0, w, h, '#2f7d3a'); t('ФАБРИКА ЗА', w / 2, 40, 34, '#fff'); t('ОРИЗ', w / 2, 88, 48, '#f4e6a0'); }
  else if (key === 'mesh') { c.clearRect(0, 0, w, h); c.strokeStyle = '#8a6a55'; c.lineWidth = 2.6; for (let x = -h; x < w + h; x += 12.8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); } }
  else if (key === 'bars') { c.clearRect(0, 0, w, h); for (let x = 5; x < w; x += 9) r(x, 0, 3, h, '#26282a'); r(0, 6, w, 5, '#26282a'); r(0, h - 9, w, 5, '#26282a'); }
  else if (key === 'logo') { c.clearRect(0, 0, w, h); o(64, 64, 62, '#141416'); o(64, 64, 52, '#d8232a'); t('AW', 64, 67, 50, '#fff', 90, '900'); }
  else if (key === 'canopy') { r(0, 0, w, h, '#d8232a'); r(0, 50, w, 7, '#f6f6f4'); t('ЛУКОЙЛ', w / 2, 27, 40, '#fff', 90); }
  else if (key === 'canopy3') { r(0, 0, w, h, '#f6f6f4'); t('ЛУКОЙЛ', w / 2, h / 2 + 2, 38, '#d8232a', 180); c.fillStyle = '#d8232a'; for (const [x, d] of [[0, 1], [w, -1]]) for (const o of [0, 34]) { c.beginPath(); c.moveTo(x + d * o, 0); c.lineTo(x + d * (o + 20), 0); c.lineTo(x + d * (o + 42), h / 2); c.lineTo(x + d * (o + 20), h); c.lineTo(x + d * o, h); c.fill(); } }
  else if (key === 'minimarket') { r(0, 0, w, h, '#d8232a'); t('Минимаркет', w / 2, h / 2 + 2, 46, '#fff'); }
  else if (key.startsWith('no')) { r(0, 0, w, h, '#f4f4f2'); t(key.slice(2), w / 2, h / 2 + 2, 62, '#d8232a'); }
  else if (key.startsWith('flag-')) { const [bg, s] = ({ 'flag-luk': ['#d8232a', 'ЛУКОЙЛ'], 'flag-95': ['#2f7fc4', 'ЕКТО 95'], 'flag-98': ['#dc4a50', 'ЕКТО 100'], 'flag-diesel': ['#5a2f7a', 'ЕКТО DIESEL'] } as Record<string, [string, string]>)[key]; r(0, 0, w, h, bg); if (key === 'flag-98') for (let i = 0; i < 24; i++) if ((i + Math.floor(i / 4)) % 2) r((i % 4) * 16, 170 + Math.floor(i / 4) * 16, 16, 16, '#fff'); c.save(); c.translate(w / 2, key === 'flag-98' ? 88 : h / 2); c.rotate(-Math.PI / 2); t(s, 0, 0, 40, '#fff', key === 'flag-98' ? 150 : 230); c.restore(); }
  else if (key.startsWith('poster')) { const i = +key.slice(6) - 1; r(0, 0, w, h, ['#e8e2d0', '#3f7fae', '#d8a04a'][i]); for (let q = 0; q < 6; q++) o(24 + q * 42, 74 + Math.sin(q * 2 + i) * 22, 20, ['#c8322f', '#2f8f3a', '#f0c030', '#2456a8'][(q + i) % 4]); r(0, 104, w, 24, ['#5f8a4a', '#1f3f6a', '#7a4a2a'][i]); r(0, 0, w, 6, '#fff'); r(0, h - 6, w, 6, '#fff'); }
  else if (key === 'gym-wide') { r(0, 0, w, h, '#0e0f10'); c.save(); c.translate(w / 2 - 100, 4); c.scale(0.78, 0.78); c.fillStyle = '#f2f3f1'; for (const [x, a] of [[34, 52], [52, 84], [72, 108], [184, 108], [204, 84], [222, 52]]) c.fillRect(x - 7, 82 - a / 2, 14, a); c.strokeStyle = '#8fdc2a'; c.lineWidth = 7; c.beginPath(); for (const [x, y] of [[82, 82], [100, 82], [110, 58], [124, 116], [138, 34], [150, 98], [158, 82], [176, 82]]) c.lineTo(x, y); c.stroke(); c.restore(); t('PREMIUM', w / 2, 140, 56, '#c1d82f', 340, '900'); t('GYM & FITNESS', w / 2, 180, 26, '#f2f3f1', 300); }
  else if (key === 'gym-tall') { r(0, 0, w, h, '#0e0f10'); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); t('PREMIUM', 0, 1, 34, '#c1d82f', 160, '900'); c.restore(); }
  else if (key === 'food') { r(0, 0, w, h, '#2a1c16'); o(96, 104, 74, '#ece6da'); o(96, 104, 60, '#f7f3ea'); for (let i = 0; i < 5; i++) { c.save(); c.translate(66 + i * 15, 100 + (i % 2) * 12); c.rotate(0.5); r(-6, -24, 12, 48, '#7a4326'); r(-6, -10, 12, 3, '#4a2614'); r(-6, 6, 12, 3, '#4a2614'); c.restore(); } for (let i = 0; i < 4; i++) o(60 + i * 24, 144, 8, i % 2 ? '#c8322f' : '#5f9a3a'); }
  else if (key === 'offers') { r(0, 0, w, h, '#f6f6f4'); r(0, 0, w, 40, '#1c7a3f'); r(86, 10, 20, 20, '#fff'); for (let i = 0; i < 6; i++) { r(14 + (i % 3) * 58, 56 + Math.floor(i / 3) * 66, 48, 52, ['#cfe4ee', '#f4d8d0', '#dcecd0'][i % 3]); r(26 + (i % 3) * 58, 66 + Math.floor(i / 3) * 66, 24, 30, ['#2f5fae', '#c8322f', '#2f8f3a'][i % 3]); } }
  else if (key === 'canopy2') { r(0, 0, w, h, '#25549a'); r(0, 48, w, 8, '#f08a24'); t('МАКПЕТРОЛ', w / 2, 26, 32, '#fff'); }
  else if (key === 'banner') { r(0, 0, w, h, '#f4f4f2'); for (const x of [150, 874]) { t('AUTO', x - 44, 34, 40, '#141416', 120); r(x + 14, 12, 108, 42, '#d8232a'); t('WELT', x + 68, 34, 38, '#fff', 100); } t('НАЈГОЛЕМ ИЗБОР', 512, 34, 42, '#141416', 460); }
  else if (key === 'bus') { r(0, 0, w, h, '#1c5fa8'); t('АВТОБУСКА СТАНИЦА', w / 2, h / 2 + 3, 50, '#fff'); }
  else if (key === 'welt') { r(0, 0, w, h, '#f6f6f4'); o(16, 24, 12, '#d8232a'); r(8, 46, 16, 70, '#141416'); }
  else if (key === 'admiral') { r(0, 0, w, h, '#0e1118'); for (let i = 0; i < 5; i++) r(0, 6 + i * 15, w, 5, i % 2 ? '#1c3f9c' : '#2a5be0'); r(116, 10, 152, 56, '#0e1118'); t('SLOT CLUB', w / 2, 40, 22, '#3f6fe8'); t('ADMIRAL', w / 2, 116, 72, '#2f62ea', 360, 'italic 800'); }
  else if (key === 'admiral-door') { r(0, 0, w, h, '#c9ccd0'); r(8, 8, w - 16, h - 8, '#1b3f9a'); r(20, 24, w - 40, 150, '#24509f'); r(20, 190, w - 40, 118, '#17357f'); r(60, 86, 42, 30, '#eef0f2'); r(134, 160, 8, 46, '#d6d9dc'); t('18+', 48, 48, 22, '#fff'); }
  else if (key === 'club') { r(0, 0, w, h, '#d9c9a0'); r(6, 6, w - 12, h - 12, '#1d3f38'); r(14, 14, w - 28, 62, '#c8963a'); o(44, 45, 17, '#b5322c'); o(84, 45, 17, '#2f7a4a'); t('ОТВОРЕНО', w / 2, 98, 20, '#f4ecd2'); t('0–24', w / 2, 128, 30, '#f0c44a'); }
  else if (key === 'leaf') { // flat stones in all shapes, a big white leaf on them
    r(0, 0, w, h, '#6f675a'); let q = 11; const n = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let y = 0; y < 9; y++) for (let x = -1; x < 11; x++) { const a = x * 50 + (y % 2) * 24, b = y * 37; c.fillStyle = ['#a2957f', '#8f8574', '#b1a48c', '#7f7768', '#9a8a70'][Math.floor(n() * 5)]; c.beginPath(); for (const [u, v] of [[2, 6], [20, 1], [44, 3], [49, 18], [42, 34], [18, 36], [1, 30]]) c.lineTo(a + u + n() * 6, b + v + n() * 5); c.fill(); }
    c.fillStyle = '#f1f2ee'; c.beginPath(); c.moveTo(92, 292); c.bezierCurveTo(120, 120, 250, 70, 430, 28); c.bezierCurveTo(440, 170, 320, 270, 150, 258); c.lineTo(112, 304); c.fill(); c.strokeStyle = '#8a7f6c'; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 262); c.bezierCurveTo(200, 180, 290, 130, 392, 70); c.moveTo(214, 192); c.lineTo(206, 128); c.moveTo(262, 158); c.lineTo(340, 188); c.stroke();
  } else if (key === 'shutter' || key === 'shutter2') { const red = key === 'shutter2'; r(0, 0, w, h, red ? '#5b3a30' : '#4a4c4c'); for (let y = 0; y < h; y += 9) { r(0, y, w, 2, 'rgba(0,0,0,.35)'); r(0, y + 3, w, 2, 'rgba(255,255,255,.08)'); } let q = red ? 5 : 9; const n = () => (q = (q * 16807) % 2147483647) / 2147483647; c.lineCap = 'round'; for (let i = 0; i < (red ? 26 : 9); i++) { c.strokeStyle = red ? ['#c8bfa6', '#a8432f', '#1d1a18'][i % 3] : ['#8d9290', '#2a2c2c', '#b9bcb6'][i % 3]; c.lineWidth = 3 + n() * 5; c.beginPath(); let x = n() * w, y = n() * h; c.moveTo(x, y); for (let k = 0; k < 4; k++) c.quadraticCurveTo(x + (n() - 0.5) * 90, y + (n() - 0.5) * 90, x += (n() - 0.5) * 80, y += (n() - 0.5) * 70); c.stroke(); } }
  if (['bees','co2','bloom'].includes(key)) {
    c.restore();
    c.fillStyle='rgba(152,142,123,.36)'; c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-out';
    for (let i=0;i<350;i++) {
      const x=(i*137.7)%w, y=h*(.5+.5*Math.sin(i*19.4));
      c.fillRect(x,y,1+i%5,1+i%3);
    }
    c.globalCompositeOperation='source-over';
  }
}

