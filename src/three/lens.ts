/**
 * What the eye makes of the picture. The town is drawn into a picture of its own first, in linear light where supported; then corners and
 * the ground under things get darker, bright things glow, what is out of focus gets soft, and fewer pixels are sharpened to the size of the page.
 */
import * as THREE from 'three';

const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = `uniform sampler2D depth; uniform vec2 range; float far(vec2 p){ float d = texture2D(depth, p).r; return range.x * range.y / (range.y - d * (range.y - range.x)); }\n`;
/** One pixel that is no number (a triangle seen exactly from its edge can make one) would spread into a whole square: ask the bits, a driver may skip the comparison. Or less than no light, which would be a black speck. */
const GOOD = 'bool good(vec3 c){ return !any(equal(floatBitsToUint(c) & 0x7f800000u, uvec3(0x7f800000u))) && min(c.r, min(c.g, c.b)) > -.002; }\n';
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const small = (hdr = false) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });

/** How much of the next wider ring comes on top of each. */
const WIDER = 1.15;

export class Lens {
  /** How much of it: 0 only the picture, 1 everything. */ rich = true;
  /** Size of the drawn picture. */ width = 0; height = 0;
  readonly town: THREE.WebGLRenderTarget; private shade = small(); private soft = small(); private half = small(); private glow = small(); private blur = small();
  private scene = new THREE.Scene(); private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh;
  private range = { value: new THREE.Vector2() }; private px = { value: new THREE.Vector2() }; private cone = { value: new THREE.Vector2() };
  private occlude: THREE.ShaderMaterial; private smooth: THREE.ShaderMaterial; private bright: THREE.ShaderMaterial; private join: THREE.ShaderMaterial; /** The glow, each half as large as the one before and so twice as wide. */ private rings: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget][]; private spread: THREE.ShaderMaterial; private air: THREE.ShaderMaterial; private rays = small(); private rays2 = small();
  /** The sun in the air: how much of it there is, 0 for none, its colour, and where it stands. */ readonly haze = { much: { value: 0 }, colour: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, into: { value: new THREE.Matrix4() } };
  private last: THREE.ShaderMaterial;
  constructor(private renderer: THREE.WebGLRenderer, shadows: THREE.DepthTexture, readonly hdr = false) {
    // Marked like the picture of a headset: three.js then draws in final colours, as it does onto the page
    const t = this.town = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, colorSpace: hdr ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace, stencilBuffer: false });
    if (hdr) { this.half = small(true); this.glow = small(true); this.blur = small(true); this.spare = small(true); }
    else { (t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; t.texture.internalFormat = 'RGBA8'; }
    t.texture.generateMipmaps = false;
    t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rings = [0, 1, 2, 3].map(() => [small(hdr), small(hdr)]);
    const map = { value: t.texture }, depth = { value: t.depthTexture };
    this.occlude = pass(`${DEPTH}varying vec2 u; uniform vec2 px, cone;
      vec3 at(vec2 p){ float d = far(p); return vec3((p * 2. - 1.) * cone * d, -d); }
      void main(){ vec3 p = at(u); float d = -p.z; if (d > 70.) { gl_FragColor = vec4(1.); return; }
        vec3 r = at(u + vec2(px.x, 0.)) - p, l = p - at(u - vec2(px.x, 0.)), t = at(u + vec2(0., px.y)) - p, b = p - at(u - vec2(0., px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
        float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, R = .78 + d * .009, sum = 0.; vec2 reach = min(vec2(R) / (cone * d) * .5, vec2(.09, .14));
        for (int i = 0; i < 9; i++) { float k = (float(i) + .5) / 9.; float w = a + float(i) * 2.3999632; vec3 v = at(u + vec2(cos(w), sin(w)) * k * reach) - p; float q = dot(v, v); sum += max(0., dot(v, n) - .008 - d * .0016) / (q + .008) * max(0., 1. - q / (R * R)) * sqrt(q); }
        float o = exp(-sum * .40); o = mix(o, 1., smoothstep(35., 70., d)); float z = min(d / 80., .9999) * 255.; gl_FragColor = vec4(o, floor(z) / 255., fract(z), 1.); }`, { depth, range: this.range, px: this.px, cone: this.cone });
    this.smooth = pass(`varying vec2 u; uniform sampler2D map; uniform vec2 dir;
      void main(){ vec4 c = texture2D(map, u); float z = c.g + c.b / 255., sum = c.r, all = 1.; for (int i = -2; i <= 2; i++) { if (i == 0) continue; vec4 q = texture2D(map, u + dir * float(i)); float w = max(0., 1. - abs(q.g + q.b / 255. - z) * 160. / (z * 80. * .05 + 1.)); sum += q.r * w; all += w; } gl_FragColor = vec4(sum / all, c.gb, 1.); }`, { map: { value: null }, dir: { value: new THREE.Vector2() } });
    // A quarter of the size. For the glow every pixel is asked on its own whether it is bright: a lamp far away is smaller than one of these
    this.bright = pass(`${GOOD}uniform sampler2D map; uniform float cut, most;
      void main(){ ivec2 at = ivec2(gl_FragCoord.xy) * 4, end = textureSize(map, 0) - 1; vec3 sum = vec3(0.); float n = 0.;
        for (int i = 0; i < 16; i++) { vec3 c = texelFetch(map, min(at + ivec2(i & 3, i >> 2), end), 0).rgb; if (!good(c)) continue; float l = max(c.r, max(c.g, c.b)); c *= most / max(most, l); sum += c * mix(1., ${hdr ? 'smoothstep(1., 2.8, l)' : 'smoothstep(.72, 1., l)'}, cut); n++; }
        gl_FragColor = vec4(sum / max(n, 1.), 1.); }`, { map, cut: { value: 0 }, most: { value: 8 } });
    // The taps lie between two pixels each and cover four to every side: wider steps would leave a lattice around a lamp
    this.spread = pass(`varying vec2 u; uniform sampler2D map; uniform vec2 dir;
      void main(){ vec3 c = texture2D(map, u).rgb * .227; c += (texture2D(map, u + dir * 1.385).rgb + texture2D(map, u - dir * 1.385).rgb) * .316; c += (texture2D(map, u + dir * 3.231).rgb + texture2D(map, u - dir * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`, { map: { value: null }, dir: { value: new THREE.Vector2() } });
    // Light around light, as in an eye or a lens: bright close by, and thin far out
    this.join = pass(`varying vec2 u; uniform sampler2D near, wide; uniform vec2 px; uniform float much; void main(){ vec3 w = vec3(0.); for (int i = 0; i < 9; i++) { vec2 o = vec2(i % 3, i / 3) - 1.; w += texture2D(wide, u + o * px).rgb * (2. - abs(o.x)) * (2. - abs(o.y)); } gl_FragColor = vec4(texture2D(near, u).rgb + w / 16. * much, 1.); }`, { near: { value: null }, wide: { value: null }, px: { value: new THREE.Vector2() }, much: { value: 1 } });
    // Walks from the eye into the picture and asks at every step whether the sun gets there: between the leaves it stands in the air
    this.air = pass(`${DEPTH}varying vec2 u; uniform highp sampler2DShadow shadows; uniform mat4 into, view; uniform vec2 cone; uniform vec3 sun; uniform float much;
      void main(){ vec3 way = (view * vec4((u * 2. - 1.) * cone, -1., 0.)).xyz, from = view[3].xyz; float d = min(far(u), 75.), a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), lit = 0., all = 0.;
        for (int i = 0; i < 16; i++) { float t = (float(i) + a) / 16.; t *= t; vec3 p = (into * vec4(from + way * d * t, 1.)).xyz; float w = (t + .035) * exp(-.018 * d * t); lit += w * texture(shadows, vec3(p.xy, p.z - .0006)); all += w; }
        float ahead = max(0., dot(normalize(way), sun)); gl_FragColor = vec4(vec3((d > 74. ? .55 : 1.) * lit / all * (1. - exp(-d * .018)) * (.035 + .34 * pow(ahead, 3.) + 1.05 * pow(ahead, 16.)) * much), 1.); }`, { depth, range: this.range, cone: this.cone, shadows: { value: shadows }, into: this.haze.into, view: { value: new THREE.Matrix4() }, sun: this.haze.sun, much: this.haze.much });
    this.last = pass(`${hdr ? '#include <tonemapping_pars_fragment>\n' : ''}${GOOD}${DEPTH}varying vec2 u; uniform sampler2D map, shade, half_, glow, rays; uniform vec3 sunny; uniform vec2 px; uniform float rich, shine, focus, open, sharp;
      void main(){ vec3 c = texture2D(map, u).rgb, n = texture2D(map, u + vec2(0., px.y)).rgb, s = texture2D(map, u - vec2(0., px.y)).rgb, e = texture2D(map, u + vec2(px.x, 0.)).rgb, w = texture2D(map, u - vec2(px.x, 0.)).rgb;
        if (!(good(n) && good(s) && good(e) && good(w) && good(c))) { // mended from what is good around it
          vec3 sum = vec3(0.); float all = 0.; ivec2 at = ivec2(u / px), end = textureSize(map, 0) - 1; for (int i = 0; i < 25; i++) { vec3 q = texelFetch(map, clamp(at + ivec2(i % 5, i / 5) - 2, ivec2(0), end), 0).rgb; if (good(q)) { sum += q; all++; } }
          c = n = s = e = w = sum / max(all, 1.); }
        vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w))); vec3 amp = sqrt(clamp(min(lo, ${hdr ? 'lo' : '1. - hi'}) / max(hi, .001), 0., 1.)); c = clamp((c - (n + s + e + w) * amp * sharp) / (1. - 4. * amp * sharp), lo, hi);
        if (rich > .5) {
          float d = far(u); if (open > 0.) { float k = clamp(abs(1. / d - 1. / focus) * open, 0., 1.); c = mix(c, texture2D(half_, u).rgb, smoothstep(.08, .8, k)); }
          // Reject half-resolution samples that belong to another surface.
          vec3 ao = texture2D(shade, u).rgb;
          float dz = abs(d - dot(ao.gb, vec2(80., 80./255.))) / (.05 + .025*d);
          float o = mix(ao.r, 1., smoothstep(.6, 3., dz)), l = dot(c, vec3(.3, .59, .11)); // The 8-bit path already holds display values. Approximate only the
          // attenuation in that domain, without converting the scene a second time.
          vec3 contact = mix(vec3(o) + (1. - o) * vec3(.10, .07, .05), vec3(1.), min(.55, l * l * .6));
          c *= ${hdr ? 'contact' : 'sqrt(contact)'};
          vec3 g = texture2D(glow, u).rgb * shine; ${hdr ? `c += g / (1. + .9 * max(g.r, max(g.g, g.b))); // close to a lamp it does not turn into milk
          c = mix(c, sunny * 1.35, texture2D(rays, u).r * .62);` : `c = 1. - (1. - c) * (1. - g);
          c = 1. - (1. - c) * (1. - texture2D(rays, u).r * sunny);`}
          vec2 v = u - .5; c *= 1. - dot(v, v) * .22;
        }
        ${hdr ? 'c = sRGBTransferOETF(vec4(CustomToneMapping(c), 1.)).rgb;' : ''}
        c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`,
      { map, depth, range: this.range, px: this.px, shade: { value: this.shade.texture }, half_: { value: this.blur.texture }, glow: { value: this.glow.texture }, rays: { value: this.rays.texture }, sunny: this.haze.colour, rich: { value: 1 }, shine: { value: 0.3 }, focus: { value: 5 }, open: { value: 0 }, sharp: { value: hdr ? .075 : .12 }, toneMappingExposure: { value: 1 } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.quad = new THREE.Mesh(g, this.last); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  /** dense: several pixels for each of the page; its edges need fewer samples. */
  size(w: number, h: number, dense = false) {
    if (w === this.width && h === this.height) return; this.width = w; const samples = dense ? 2 : 4; if (samples !== this.town.samples) { this.town.samples = samples; this.town.dispose(); } this.height = h; this.town.setSize(w, h); this.px.value.set(1 / w, 1 / h);
    const to = (k: number, ...all: THREE.WebGLRenderTarget[]) => { for (const t of all) t.setSize(Math.ceil(w / k), Math.ceil(h / k)); }; to(Math.max(2, Math.sqrt(w * h / 1.2e6)), this.shade, this.soft); /* soft anyway */ to(4, this.half, this.glow, this.blur, this.spare, this.rays, this.rays2); this.rings.forEach((r, i) => to(8 << i, ...r));
  }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.scene, this.camera); }
  private wipe(from: THREE.WebGLRenderTarget, over: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, by: number) {
    const u = this.spread.uniforms; u.map.value = from.texture; u.dir.value.set(by / over.width, 0); this.run(this.spread, over); u.map.value = over.texture; u.dir.value.set(0, by / over.height); this.run(this.spread, to);
  }
  /** night: 0 to 1, lamps glow more in the dark. focus: metres to what is looked at; open: how soft the rest gets, 0 for all sharp. */
  draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, night: number, focus: number, open: number) {
    const r = this.renderer; r.setRenderTarget(this.town); r.render(scene, camera);
    const u = this.last.uniforms, t = Math.tan((camera.fov * Math.PI) / 360); this.range.value.set(camera.near, camera.far); this.cone.value.set(t * camera.aspect, t); u.toneMappingExposure.value = r.toneMappingExposure; u.rich.value = this.rich ? 1 : 0; u.shine.value = this.hdr ? 0.05 + 0.2 * night : 0.1 + 0.2 * night; u.focus.value = focus; u.open.value = open;
    if (this.rich) {
      this.run(this.occlude, this.shade); const s = this.smooth.uniforms; s.map.value = this.shade.texture; s.dir.value.set(1 / this.shade.width, 0); this.run(this.smooth, this.soft); s.map.value = this.soft.texture; s.dir.value.set(0, 1 / this.shade.height); this.run(this.smooth, this.shade);
      if (this.haze.much.value > 0.01) { this.air.uniforms.view.value.copy(camera.matrixWorld); this.run(this.air, this.rays2); this.wipe(this.rays2, this.half, this.rays, .8); this.clear = false; } else if (!this.clear) { this.clear = true; this.haze.much.value = 0; this.air.uniforms.view.value.copy(camera.matrixWorld); this.run(this.air, this.rays); }
      const b = this.bright.uniforms, join = this.join.uniforms; b.cut.value = 1; b.most.value = this.hdr ? 3 + 9 * night : 1; this.run(this.bright, this.half);
      this.wipe(this.half, this.glow, this.blur, 1); let from = this.blur; for (const [over, to] of this.rings) { this.wipe(from, over, to, 1); from = to; }
      for (let i = this.rings.length - 1; i >= 0; i--) { const near = i ? this.rings[i - 1][1] : this.blur, to = i ? this.rings[i - 1][0] : this.glow; join.near.value = near.texture; join.wide.value = from.texture; join.px.value.set(1 / from.width, 1 / from.height); join.much.value = WIDER; this.run(this.join, to); from = to; }
      if (open > 0) { b.cut.value = 0; b.most.value = 64; this.run(this.bright, this.half); this.wipe(this.half, this.spare, this.blur, 1); }
    }
    this.run(this.last, null);
  }
  private clear = false; private spare = small();
}
