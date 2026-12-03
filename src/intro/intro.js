import * as THREE from 'three';
import { gsap } from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import quality from '../quality.js';
import roomConfigs from '../data/rooms.json';
import { buildRoom, ROOM_SPACING } from './introRooms.js';

// Entrance sequence ("procedural museum experience"): an architectural
// threshold and a camera flight through the procedural halls with bloom. It
// plays between the 2026 terminal prologue and the Stabilisation Chamber.
//
// It runs on its own canvas (#intro-webgl) and WebGL context, which is
// released when the sequence ends. Instead of page scrolling, the camera rail
// is auto-played by GSAP; wheel / arrow keys scrub it, Space / Enter skip.

const SECONDS_PER_ROOM = 4.5;

function createRenderPipeline(renderer, scene, camera) {
  if (!quality.bloom) {
    return { bloomPass: null, render: () => renderer.render(scene, camera), resize: () => {}, dispose: () => {} };
  }
  const renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: quality.msaaSamples,
    depthBuffer: true,
    stencilBuffer: false,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.8, 0.6, 0.85);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);
  composer.setSize(window.innerWidth, window.innerHeight);
  return {
    bloomPass,
    render: () => composer.render(),
    resize: (w, h) => composer.setSize(w, h),
    dispose: () => {
      renderPass.dispose?.();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      renderTarget.dispose();
    },
  };
}

export function createIntro({ sound = null } = {}) {
  const root = document.querySelector('#museum-intro');
  const canvas = document.querySelector('#intro-webgl');
  const grain = document.querySelector('.film-grain');
  const status = root.querySelector('.intro__status');
  const skipButton = document.querySelector('#intro-skip');
  const bar = document.querySelector('#intro-progress');

  let renderer, scene, camera, rooms, pipeline, cameraLight, envTarget;
  let running = false;
  let flight = null;
  let finish = null;
  let touchY = null;
  let gatePassed = false;
  const rail = { progress: 0, activeIndex: -1 };

  // ---------------------------------------------------------------- scene
  function build() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !quality.bloom, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxDPR));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;

    const mood = roomConfigs[0].mood;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(mood.base);
    scene.fog = new THREE.FogExp2(mood.fog, mood.fogDensity);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 1.7, 8.5);
    camera.lookAt(0, 1.9, -5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    envTarget = pmrem.fromScene(env, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.25;
    env.dispose();
    pmrem.dispose();

    scene.add(new THREE.AmbientLight(0xffffff, 0.15));
    cameraLight = new THREE.PointLight(mood.accent, 18, 14, 2);
    camera.add(cameraLight);
    scene.add(camera);

    rooms = roomConfigs.map((config, index) => {
      const room = buildRoom(config, -index * ROOM_SPACING, {
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        particleBudget: quality.particles,
        entrance: index === 0,
      });
      room.visible = index === 0;
      scene.add(room);
      return room;
    });
    pipeline = createRenderPipeline(renderer, scene, camera);
  }

  // ---------------------------------------------------------------- rail
  const startZ = 8.5;
  const endZ = -(roomConfigs.length - 1) * ROOM_SPACING - 8.5;
  const GATE_Z = -0.5; // the doorway plane the camera flies through
  const GATE_PULL = 0.1; // progress gained while crossing (≈3× local speed)
  const GATE_PULL_LEAD = 0.05; // progress before the arch where the pull starts
  const GATE_PULL_TAIL = 0.03; // progress after it, where the pull ends
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const clampRoom = (v) => THREE.MathUtils.clamp(v, 0, roomConfigs.length - 1);

  function updateRail() {
    const p = rail.progress;
    const roomProgress = p * (roomConfigs.length - 1);
    const lower = clampRoom(Math.floor(roomProgress));
    const upper = clampRoom(Math.ceil(roomProgress));
    const mix = roomProgress - lower;
    const lm = roomConfigs[lower].mood, um = roomConfigs[upper].mood;
    const active = clampRoom(Math.round(roomProgress));

    // Start on the centerline so both return walls frame the doorway equally.
    // Pull back in portrait so the flanks of the star chart also fit.
    const portraitSetback = Math.max(0, 1 / camera.aspect - 1) * 3;
    const zStart = startZ + Math.min(portraitSetback, 4);
    // A short pull through the threshold: the arch bay is crossed in roughly
    // 0.3 s instead of the ~0.8 s the rail would otherwise spend there. The
    // gained progress bleeds back over the rest of the flight, so the camera
    // still reaches the last hall exactly when the tween ends.
    const gateP = (zStart - GATE_Z) / (zStart - endZ);
    const pull = THREE.MathUtils.smoothstep(p, gateP - GATE_PULL_LEAD, gateP + GATE_PULL_TAIL);
    const settle = THREE.MathUtils.smoothstep(p, gateP + GATE_PULL_TAIL, 1);
    const travel = THREE.MathUtils.clamp(p + GATE_PULL * (pull - settle), 0, 1);
    camera.position.z = THREE.MathUtils.lerp(zStart, endZ, travel);
    const approach = THREE.MathUtils.smoothstep(camera.position.z, -1, 8.5);
    camera.position.x = quality.reducedMotion ? 0 : -0.38 * Math.sin(Math.PI * approach);
    camera.position.y = THREE.MathUtils.lerp(1.7, 2.05, Math.sin(p * Math.PI));
    camera.lookAt(0, camera.position.y + 0.12 + 0.36 * approach, camera.position.z - 6 - 3 * approach);

    if (sound && !gatePassed && camera.position.z < -0.5) {
      gatePassed = true;
      sound.gate(); // the camera has crossed the arch
    }

    scene.background.lerpColors(cA.set(lm.base), cB.set(um.base), mix);
    scene.fog.color.lerpColors(cA.set(lm.fog), cB.set(um.fog), mix);
    scene.fog.density = THREE.MathUtils.lerp(lm.fogDensity, um.fogDensity, mix);
    cameraLight.color.lerpColors(cA.set(lm.accent), cB.set(um.accent), mix);
    if (pipeline.bloomPass) pipeline.bloomPass.strength = THREE.MathUtils.lerp(lm.bloom, um.bloom, mix);

    if (active !== rail.activeIndex) {
      rail.activeIndex = active;
      rooms.forEach((room, i) => { room.visible = Math.abs(i - active) <= 1; });
      if (flight) {
        const c = roomConfigs[active];
        status.textContent = `${active + 1} / ${roomConfigs.length} · ${c.title} — ${c.subtitle}`;
      }
    }
    if (bar) bar.style.transform = `scaleX(${p})`;
    return active;
  }

  const timer = { last: performance.now(), elapsed: 0 };
  function render(now = performance.now()) {
    timer.elapsed += Math.min((now - timer.last) / 1000, 0.1);
    timer.last = now;
    const active = updateRail();
    rooms[active].userData.update(timer.elapsed, quality.reducedMotion, camera.position.z);
    pipeline.render();
  }

  function resize() {
    if (!renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxDPR));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    pipeline.resize(window.innerWidth, window.innerHeight);
  }

  // ---------------------------------------------------------------- input
  function scrubFlight(delta) {
    if (!running) return;
    if (!flight) startFlight();
    if (!flight) return;
    flight.progress(THREE.MathUtils.clamp(flight.progress() + delta, 0, 1));
  }

  function onWheel(e) {
    if (!running) return;
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(delta) < 1) return;
    e.preventDefault();
    scrubFlight(delta * 0.00025);
  }

  function onKey(e) {
    if (!running) return;
    const step = 1 / (roomConfigs.length * 3);
    const forwardKeys = ['ArrowDown', 'ArrowRight', 'PageDown', 'KeyW', 'KeyD'];
    const backwardKeys = ['ArrowUp', 'ArrowLeft', 'PageUp', 'KeyS', 'KeyA'];

    if (!flight && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      startFlight();
    } else if (forwardKeys.includes(e.code)) {
      e.preventDefault();
      scrubFlight(step);
    } else if (backwardKeys.includes(e.code)) {
      e.preventDefault();
      scrubFlight(-step);
    } else if (flight && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      e.preventDefault();
      end(true);
    }
  }

  function onTouchStart(e) {
    if (!running || e.touches.length !== 1) return;
    touchY = e.touches[0].clientY;
  }

  function onTouchMove(e) {
    if (!running || touchY === null || e.touches.length !== 1) return;
    const nextY = e.touches[0].clientY;
    const delta = touchY - nextY;
    touchY = nextY;
    if (Math.abs(delta) < 2) return;
    e.preventDefault();
    scrubFlight(delta * 0.0015);
  }

  function onTouchEnd() {
    touchY = null;
  }

  // ---------------------------------------------------------------- flow
  function startFlight() {
    if (flight || !running) return;
    gsap.to([skipButton, bar?.parentElement].filter(Boolean), { autoAlpha: 1, duration: 0.6, delay: 0.4 });
    const total = SECONDS_PER_ROOM * (roomConfigs.length - 1) + 3;
    gatePassed = false;
    sound?.start(total);
    flight = gsap.to(rail, {
      progress: 1,
      duration: quality.reducedMotion ? total * 0.6 : total,
      ease: 'power1.inOut',
      onComplete: () => end(false),
    });
    rail.activeIndex = -1; // force the status line to refresh
  }

  function end(skipped) {
    if (!running) return;
    running = false;
    flight?.kill();
    finish?.({ skipped });
  }

  return {
    /** Show the entrance and play the flight. Resolves when it's over. */
    play() {
      build();
      running = true;
      gatePassed = false;
      timer.last = performance.now();
      root.hidden = false;
      canvas.hidden = false;
      grain.hidden = false;
      skipButton.hidden = false;
      gsap.set([skipButton, bar?.parentElement].filter(Boolean), { autoAlpha: 0 });
      gsap.fromTo([canvas, root], { opacity: 0 }, { opacity: 1, duration: quality.reducedMotion ? 0.2 : 1.6, ease: 'power2.out' });
      gsap.fromTo(status, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.45, ease: 'power2.out' });
      status.textContent = 'Scroll, swipe or use ↑ ↓ to enter';
      root.focus({ preventScroll: true });

      skipButton.addEventListener('click', onSkipClick);
      window.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('keydown', onKey);
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });
      window.addEventListener('resize', resize, { passive: true });
      renderer.setAnimationLoop(render);

      return new Promise((resolve) => { finish = resolve; });
    },

    /** Free the intro's WebGL context and hide its DOM. */
    dispose() {
      running = false;
      sound?.dispose();
      skipButton.removeEventListener('click', onSkipClick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', resize);
      if (renderer) {
        renderer.setAnimationLoop(null);
        rooms.forEach((room) => room.userData.dispose());
        pipeline.dispose();
        envTarget.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer = null;
      }
      root.hidden = true;
      canvas.hidden = true;
      grain.hidden = true;
      skipButton.hidden = true;
    },
  };

  function onSkipClick() { end(true); }
}
