import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import quality from './quality.js';
import roomConfigs from './data/rooms.json';
import { buildRoom, ROOM_SPACING } from './rooms.js';
import { createCameraRail } from './rail.js';

const canvas = document.querySelector('#webgl');
const status = document.querySelector('.intro__status');

function createRenderPipeline(renderer, scene, camera) {
  if (!quality.bloom) {
    return {
      bloomPass: null,
      render: () => renderer.render(scene, camera),
      resize: () => {},
      dispose: () => {},
    };
  }

  const renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: quality.msaaSamples,
    depthBuffer: true,
    stencilBuffer: false,
  });
  const composer = new EffectComposer(renderer, renderTarget);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.8,
    0.6,
    0.85,
  );
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);
  composer.setSize(window.innerWidth, window.innerHeight);

  return {
    bloomPass,
    render: () => composer.render(),
    resize: (width, height) => composer.setSize(width, height),
    dispose: () => {
      renderPass.dispose?.();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
    },
  };
}

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Le canvas WebGL #webgl est introuvable.');
}

let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !quality.bloom,
    powerPreference: 'high-performance',
  });
} catch {
  document.body.classList.add('no-webgl');
  status.textContent = 'WebGL est indisponible. La visite en mode texte arrive à l’étape 7.';
}

if (renderer) {
  const initialMood = roomConfigs[0].mood;
  const scene = new THREE.Scene();
  const baseColor = new THREE.Color(initialMood.base);
  scene.background = baseColor;
  scene.fog = new THREE.FogExp2(initialMood.fog, initialMood.fogDensity);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 120);
  camera.position.set(0, 1.7, 8.5);
  camera.lookAt(0, 1.9, -5);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxDPR));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = quality.shadows;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnvironment = new RoomEnvironment();
  const environmentTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 0.25;
  roomEnvironment.dispose();

  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  const cameraLight = new THREE.PointLight(initialMood.accent, 18, 14, 2);
  camera.add(cameraLight);
  scene.add(camera);

  const rooms = roomConfigs.map((config, index) => {
    const room = buildRoom(config, -index * ROOM_SPACING, {
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      particleBudget: quality.particles,
    });
    room.visible = index === 0;
    scene.add(room);
    return room;
  });
  const pipeline = createRenderPipeline(renderer, scene, camera);
  document.documentElement.dataset.quality = quality.tier;
  document.documentElement.dataset.renderPipeline = quality.bloom ? 'bloom' : 'direct';

  const rail = createCameraRail({
    camera,
    scene,
    rooms,
    configs: roomConfigs,
    pointLight: cameraLight,
    bloomPass: pipeline.bloomPass,
    reducedMotion: quality.reducedMotion,
    onRoomChange: (config, index) => {
      status.textContent = `${index + 1} / ${roomConfigs.length} · ${config.title} — ${config.subtitle}`;
    },
  });

  const timer = new THREE.Timer();
  timer.connect(document);

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxDPR));
    renderer.setSize(width, height, false);
    pipeline.resize(width, height);
  }

  function render() {
    timer.update();
    const elapsed = timer.getElapsed();

    const activeIndex = rail.update();
    rooms[activeIndex].userData.update(elapsed, quality.reducedMotion);

    pipeline.render();
  }

  function dispose() {
    renderer.setAnimationLoop(null);
    timer.dispose();
    window.removeEventListener('resize', resize);

    rail.dispose();
    rooms.forEach((room) => room.userData.dispose());
    pipeline.dispose();
    environmentTarget.dispose();
    pmremGenerator.dispose();
    renderer.dispose();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pagehide', dispose, { once: true });
  renderer.setAnimationLoop(render);
}
