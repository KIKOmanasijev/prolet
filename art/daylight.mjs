/** Rebuild with node art/daylight.mjs after downloading the 1K Poly Haven sources listed in realism.md. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { FloatType } from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const save = (canvas, name, quality) => {
  const png = '.art/daylight.png';
  writeFileSync(png, canvas.toBuffer('image/png'));
  execFileSync('cwebp', ['-quiet','-m','6','-sharp_yuv','-q',String(quality),png,'-o','src/art3d/'+name+'.webp']);
};
// Encode the dome's radiance in sRGB with a rational shoulder. The directional light supplies the solar disc.
const { data, width, height } = new HDRLoader().setDataType(FloatType).parse(readFileSync('.art/dl/sky.hdr').buffer);
const sky = createCanvas(width,height), ctx = sky.getContext('2d'), pixels = ctx.createImageData(width,height);
for (let i=0;i<data.length;i+=4) {
  for (let j=0;j<3;j++) {
    const x = Math.min(12,data[i+j]);
    pixels.data[i+j] = 255 * (1.055 * (x/(1+x))**(1/2.4) - .055);
  }
  pixels.data[i+3] = 255;
}
ctx.putImageData(pixels,0,0);
save(sky,'sky',94);

// No extra sampler. Only the ground shader uses these normal maps. Recover Z at runtime.
for (const name of ['asphalt_02','pavement_03']) {
  const c = createCanvas(512,512), x = c.getContext('2d');
  const read = async suffix => {
    x.imageSmoothingQuality = 'high';
    x.drawImage(await loadImage('.art/dl/tex/'+name+'-'+suffix+'.jpg'),0,0,512,512);
    return x.getImageData(0,0,512,512);
  };
  const [diff,normal,rough,ao] = [await read('diff'),await read('nor'),await read('rough'),await read('ao')];
  for(let i=0;i<diff.data.length;i+=4) {
    normal.data[i+2]=rough.data[i];
    const cavity = .55 + .45*ao.data[i]/255;
    for(let j=0;j<3;j++) diff.data[i+j]*=cavity;
  }
  x.putImageData(diff,0,0); save(c,'t/'+name,78);
  x.putImageData(normal,0,0); save(c,'t/'+name+'-n',76);
}
