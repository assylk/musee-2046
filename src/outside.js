import * as THREE from 'three';

// Smart-glass walls + the world outside each hall.
//
// The hall's outer shell becomes tinted, see-through glass, and each hall is
// surrounded by a large inverted cylinder showing its era's outside: an image
// panorama if scenario.js provides one (`panorama`), otherwise an animated
// GLSL sky — horizon glow, drifting clouds, stars, a sea, hills or a city
// skyline with lit windows, depending on the era. Walking inside gives real
// parallax against it.

// What turns to glass in hall.glb (verified in the model):
//  - the corridor's U-shaped wall + roof segments: material yang_0220028
//    (0220142…0220158); the thin seam ribs between them (yang_0220029) stay
//    white, so it reads as a glazed structure with frames
//  - the roof slab (0220122), the outer shell (0220004), the side-wing walls
//    (0220003, 0220005, 0220191) and the wall pieces around the big screen
//    (0220175) and around the +Z door (0220199)
// Anything at floor level stays solid (the floor 0220002, the floor inlays
// that share yang_0220028, the flat floor piece inside 0220004), as do the
// door frames, the screen and the wall behind it (0220161).
export const GLASS_NODES = [
  'yang_0220004', 'yang_0220003', 'yang_0220005', 'yang_0220191',
  'yang_0220122', 'yang_0220175', 'yang_0220199',
];
export const GLASS_MATERIALS = ['yang_0220028'];

export function glassMaterial(tint) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(tint),
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.06,
    metalness: 0.25,
    envMapIntensity: 1.4,
  });
}

/** Swap the hall's outer walls for smart glass tinted with the room colour. */
export function glazeWalls(hall, tint) {
  const mat = glassMaterial(tint);
  let count = 0;
  hall.traverse((o) => {
    if (!o.isMesh) return;
    const byNode = GLASS_NODES.some((n) => o.name === n || o.parent?.name === n);
    const byMat = GLASS_MATERIALS.includes(o.material?.name);
    if (!byNode && !byMat) return;
    o.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(o);
    const hallY = o.parent ? box.max.y - (o.parent.getWorldPosition(new THREE.Vector3()).y) : box.max.y;
    if (hallY < 0.2) return; // floor level (floor, inlays): keep solid
    o.material = mat;
    o.renderOrder = 1; // after opaque geometry
    count++;
  });
  return count;
}

// ------------------------------------------------------------ sky shader
const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const frag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTop, uHorizon, uGround, uGlow;
  uniform float uStars, uSea, uCity, uHills, uClouds;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; } return v; }

  const float H = 0.36; // horizon (eye level) on the cylinder

  void main() {
    float u = vUv.x, v = vUv.y, y = v - H;
    vec3 col;
    if (y > 0.0) {
      float t = smoothstep(0.0, 0.55, y);
      col = mix(uHorizon, uTop, pow(t, 0.55));
      col += uGlow * exp(-y * 16.0) * 0.55;
      float c = fbm(vec2(u * 14.0 + uTime * 0.012, y * 18.0 - uTime * 0.004));
      col = mix(col, mix(uHorizon, vec3(1.0), 0.25), smoothstep(0.55, 0.82, c) * (1.0 - t * 0.7) * 0.45 * uClouds);
      vec2 sg = floor(vec2(u * 900.0, v * 320.0));
      float star = step(0.9965, hash(sg)) * uStars * smoothstep(0.04, 0.3, y);
      col += star * (0.55 + 0.45 * sin(uTime * 2.5 + hash(sg) * 50.0));
    } else {
      col = mix(uHorizon * 0.3, uGround, smoothstep(0.0, 0.12, -y));
      if (uSea > 0.0) {
        float d = -y;
        float w = sin(u * 700.0 + uTime * 0.9 + sin(d * 260.0 + uTime * 0.6) * 2.0);
        float glint = smoothstep(0.6, 1.0, w) * exp(-d * 22.0);
        col = mix(col, uHorizon * 0.35, uSea * 0.6);
        col += uGlow * glint * 0.55 * uSea;
      }
    }
    // rolling hills
    if (uHills > 0.0) {
      float hh = H + (0.015 + 0.06 * fbm(vec2(u * 9.0, 2.0))) * uHills;
      if (v < hh && v > H - 0.02) col = mix(col, uGround * 1.6 + uGlow * 0.04, 0.92);
    }
    // city skyline with lit windows
    if (uCity > 0.0) {
      float cell = floor(u * 260.0);
      float bh = H + 0.004 + pow(hash(vec2(cell, 7.0)), 3.0) * 0.13 * uCity;
      if (v > H - 0.004 && v < bh) {
        col = uGround * 0.9 + uTop * 0.15;
        vec2 wg = vec2(u * 2600.0, v * 1400.0);
        float lit = step(0.55, hash(floor(wg) + cell)) * step(0.45, fract(wg.x)) * step(0.4, fract(wg.y));
        float flick = 0.75 + 0.25 * sin(uTime * 0.7 + hash(floor(wg)) * 30.0);
        col += uGlow * lit * 0.8 * flick;
      }
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// Real 360° photos (Poly Haven CDN, CORS-enabled) — one shared loader.
const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');
let hdrLoader = null; // loaded on demand for .hdr panoramas

const RADIUS = 32;
const HEIGHT = 22;
// Fraction of an equirectangular image's height that the cylinder covers:
// ±atan(11 / 32) ≈ ±19° out of 180° — the band around the horizon. Mapping
// the whole image would squash it.
const V_SPAN = (2 * Math.atan(HEIGHT / 2 / RADIUS)) / Math.PI;

/**
 * Outside world for one hall: animated sky right away, swapped for the
 * era's photo panorama once `load()` has fetched it (kept on failure).
 * @param {object} look  { top, horizon, ground, glow, stars, sea, city, hills, clouds, panorama? }
 * @returns {{ mesh: THREE.Mesh, load(): void, update(t:number, dt:number):void }}
 */
export function makeOutside(look) {
  const geo = new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 48, 1, true);
  const sky = skyMaterial(look);
  const mesh = new THREE.Mesh(geo, sky);
  mesh.name = 'Outside';
  mesh.userData.noCollide = true;
  let requested = false;

  // Caps close the open cylinder, so looking up through the glass roof (or
  // down) shows sky / ground instead of the empty background. Palette colours
  // first; the photo's own average sky and ground colours once it loads.
  const capMat = (color) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false });
  const capGeo = new THREE.CircleGeometry(RADIUS, 48);
  const top = new THREE.Mesh(capGeo, capMat(look.top));
  top.rotation.x = Math.PI / 2;
  top.position.y = HEIGHT / 2;
  const bottom = new THREE.Mesh(capGeo, capMat(look.ground));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -HEIGHT / 2;
  mesh.add(top, bottom);

  /** Average colour of the image above / below the band the cylinder shows. */
  const tintCaps = (image) => {
    try {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 32;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(image, 0, 0, 64, 32);
      const avg = (y0, y1) => {
        const d = g.getImageData(0, y0, 64, Math.max(1, y1 - y0)).data;
        let r = 0, gg = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4;
        return new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
      };
      const edge = Math.round(32 * (0.5 - V_SPAN / 2));
      top.material.color.copy(avg(Math.max(0, edge - 6), edge));
      bottom.material.color.copy(avg(32 - edge, Math.min(32, 32 - edge + 6)));
    } catch { /* tainted canvas or no 2D: keep the palette colours */ }
  };

  const apply = (texture, isHdr) => {
    if (!isHdr && texture.image) tintCaps(texture.image);
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(-1, V_SPAN); // -1: un-mirror (we look at the inside of the cylinder)
    texture.offset.set(1, 0.5 - V_SPAN / 2); // horizon band, centred
    if (!isHdr) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    mesh.material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: isHdr, // tonemapped JPGs are display-ready; HDRs go through ACES
    });
    sky.dispose();
  };
  const fail = (url) => console.warn(`[musee] outside panorama unavailable, keeping the sky shader: ${url}`);

  return {
    mesh,
    /** Fetch the photo panorama (once). Safe to call repeatedly. */
    load() {
      if (requested || !look.panorama) return;
      requested = true;
      const url = look.panorama;
      if (/\.hdr($|\?)/i.test(url)) {
        import('three/addons/loaders/HDRLoader.js').then(({ HDRLoader }) => {
          hdrLoader ??= new HDRLoader();
          hdrLoader.setCrossOrigin?.('anonymous');
          hdrLoader.load(url, (t) => apply(t, true), undefined, () => fail(url));
        }).catch(() => fail(url));
      } else {
        textureLoader.load(url, (t) => apply(t, false), undefined, () => fail(url));
      }
    },
    update(t, dt) {
      mesh.rotation.y += dt * 0.015; // ≈ 0.00025 per frame at 60 fps: slow atmospheric drift
      if (mesh.material.uniforms) mesh.material.uniforms.uTime.value = t;
    },
  };
}

function skyMaterial(look) {
  const c = (v) => new THREE.Color(v);
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: c(look.top) },
      uHorizon: { value: c(look.horizon) },
      uGround: { value: c(look.ground) },
      uGlow: { value: c(look.glow) },
      uStars: { value: look.stars ?? 0 },
      uSea: { value: look.sea ?? 0 },
      uCity: { value: look.city ?? 0 },
      uHills: { value: look.hills ?? 0 },
      uClouds: { value: look.clouds ?? 1 },
    },
    side: THREE.BackSide,
    fog: false,
    toneMapped: false,
    depthWrite: false,
  });
}
