import * as THREE from 'three';

const TAU = Math.PI * 2;

function canvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Light falling through the brass louvers is painted into the slate once.
export function makeWalkwayMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#435154';
  ctx.fillRect(0, 0, 384, 1024);
  ctx.save();
  ctx.translate(192, 490);
  ctx.rotate(-0.42);
  for (let i = -5; i <= 5; i++) {
    const y = i * 64;
    const light = ctx.createLinearGradient(0, y, 0, y + 44);
    light.addColorStop(0, 'rgba(245,211,150,0)');
    light.addColorStop(0.29, 'rgba(245,211,150,.38)');
    light.addColorStop(1, 'rgba(223,193,140,0)');
    ctx.fillStyle = light;
    ctx.fillRect(-550, y, 1100, 44);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(7,12,17,.65)';
  for (let y = 0; y < 1024; y += 128) {
    ctx.fillRect(0, y, 384, 2);
    ctx.fillRect(y % 256 ? 124 : 268, y, 1.4, 128);
  }
  return canvasTexture(canvas);
}

// Draw the engraved sky chart once. The transparent arch is a real sightline
// through the facade, so the instrument and the next room have actual depth.
export function makeSkyChart() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const x = 768, y = 454;
  const sky = ctx.createRadialGradient(710, 340, 50, x, y, 890);
  sky.addColorStop(0, '#255967');
  sky.addColorStop(0.55, '#12354c');
  sky.addColorStop(1, '#071121');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 2046;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function ellipse(cx, cy, rx, ry, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, angle, 0, TAU);
    ctx.stroke();
  }

  // Fine grain and a fixed star catalogue keep the painted field still.
  for (let i = 0; i < 29000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(206,233,228,.07)' : 'rgba(5,10,27,.12)';
    ctx.fillRect(random() * 1536, random() * 768, 1.5, 1.5);
  }
  ctx.strokeStyle = 'rgba(157,201,203,.30)';
  for (let r = 120; r < 820; r += 57) ellipse(x, y, r, r);
  for (let i = 1; i <= 6; i++) ellipse(x, y, 680, i * 89, -0.28);
  ctx.strokeStyle = 'rgba(241,199,134,.62)';
  for (const r of [417, 422, 610, 617]) ellipse(x, y, r, r);
  for (let i = 0; i < 240; i++) {
    const a = i * TAU / 240;
    const end = i % 10 === 0 ? 606 : 613;
    ctx.beginPath();
    ctx.moveTo(x + 623 * Math.cos(a), y + 623 * Math.sin(a));
    ctx.lineTo(x + end * Math.cos(a), y + end * Math.sin(a));
    ctx.stroke();
  }
  // Small engraved constellations sit above the coordinate grid.
  for (let group = 0; group < 42; group++) {
    let sx = random() * 1536, sy = random() * 768;
    for (let j = 0; j < 5; j++) {
      const nx = sx + (random() - 0.46) * 85, ny = sy + (random() - 0.5) * 74;
      ctx.strokeStyle = 'rgba(175,211,221,.53)';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(nx, ny); ctx.stroke();
      ctx.fillStyle = '#e6cf9f';
      ctx.beginPath(); ctx.arc(sx, sy, j === 0 ? 2.8 : 1.6, 0, TAU); ctx.fill();
      sx = nx; sy = ny;
    }
  }
  for (let i = 0; i < 840; i++) {
    ctx.fillStyle = i % 7 ? '#80a6b0' : '#ffe2ad';
    ctx.fillRect(random() * 1536, random() * 768, 1.4, 1.4);
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x, y, 325, Math.PI, TAU);
  ctx.lineTo(x + 325, 769); ctx.lineTo(x - 325, 769); ctx.fill();
  return canvasTexture(canvas);
}

// A suspended armillary with a dark enamel core and three gimbals.
export function buildArmillary(resources) {
  const instrument = new THREE.Group();
  instrument.position.set(0, 2.45, -2.7);
  const brass = new THREE.MeshStandardMaterial({
    color: '#f2bd75', metalness: 0.73, roughness: 0.26,
    emissive: '#bd7332', emissiveIntensity: 0.24,
  });
  const light = new THREE.MeshBasicMaterial({ color: '#ffdc9e' });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 32),
    new THREE.MeshPhysicalMaterial({ color: '#093441', metalness: 0.68, roughness: 0.22, clearcoat: 1 }));
  instrument.add(sphere);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  glow.addColorStop(0, 'rgba(255,224,156,.9)');
  glow.addColorStop(0.31, 'rgba(255,210,132,.95)');
  glow.addColorStop(0.36, 'rgba(250,175,86,.7)');
  glow.addColorStop(0.52, 'rgba(192,110,48,.22)');
  glow.addColorStop(1, 'rgba(171,94,42,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const glowTexture = canvasTexture(canvas);
  resources.textures.add(glowTexture);
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  corona.position.set(-0.08, 0.06, -0.65);
  corona.scale.setScalar(4.4);
  instrument.add(corona);
  const rings = [];
  for (const radius of [1.46, 1.15, 0.86]) {
    const ring = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.031, 8, 96), brass);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.058, 0.008, 6, 96), light);
    ring.add(band, edge);
    const tickCount = 72;
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), brass, tickCount);
    const mark = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const a = TAU * i / tickCount;
      mark.position.set(radius * Math.cos(a), radius * Math.sin(a), 0);
      mark.rotation.z = a;
      mark.scale.set(i % 6 ? 0.077 : 0.16, 0.015, 0.023);
      mark.updateMatrix();
      ticks.setMatrixAt(i, mark.matrix);
    }
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 12), light);
    moon.position.x = radius;
    ring.add(ticks, moon);
    instrument.add(ring);
    rings.push(ring);
  }
  // Meridians on the enamel stay legible even on the mobile, bloom-free tier.
  const meridian = new THREE.TorusGeometry(0.623, 0.0055, 5, 80);
  for (let i = 0; i < 6; i++) {
    const wire = new THREE.Mesh(meridian, brass);
    wire.rotation.y = i * Math.PI / 6;
    sphere.add(wire);
  }
  instrument.userData.update = (time, reducedMotion, cameraZ) => {
    const lift = 1 - THREE.MathUtils.smoothstep(cameraZ, -1.6, 6);
    instrument.position.y = 2.45 + 2.05 * lift;
    const t = reducedMotion ? 0 : time * 0.16;
    for (let i = 0; i < rings.length; i++) {
      rings[i].rotation.set(0.27 + i * 0.65, 0.37 + i * 0.7 + t * (i % 2 ? -0.8 : 1) + lift, i * 0.88 - 0.42);
    }
    sphere.rotation.y = -t * 0.6;
  };
  return instrument;
}
