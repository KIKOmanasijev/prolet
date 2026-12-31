/**
 * A mirror that shows the room. Its picture has the same colours as the one of the town in lens.ts: with any other format every
 * material would need another program on the graphics card, and making those the first time somebody looked stopped the game for seconds.
 */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Selected once by the active view, before the room is built.
let linear = false;
export function mirrorLight(hdr: boolean) { linear = hdr; }

const shader = {
  name: 'LookingGlass', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 at; void main(){ at = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  // The picture is ready for the screen as it is: no second tone mapping
  fragmentShader: 'uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 at; void main(){ gl_FragColor = vec4(texture2DProj(tDiffuse, at).rgb * color, 1.); }',
};
export function lookingGlass(shape: THREE.BufferGeometry, width: number, height: number) {
  const r = new Reflector(shape, { textureWidth: width, textureHeight: height, multisample: 4, shader }), t = r.getRenderTarget(), m = r.material as THREE.ShaderMaterial;
  (m.uniforms.color.value as THREE.Color).setRGB(0.92, 0.94, 0.93); m.toneMapped = false;
  if (linear) { t.texture.type = THREE.HalfFloatType; t.texture.colorSpace = THREE.LinearSRGBColorSpace; return r; }
  (t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; t.texture.type = THREE.UnsignedByteType; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8';
  return r;
}
