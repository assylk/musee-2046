import * as THREE from 'three';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ROOM_SPACING } from './rooms.js';

gsap.registerPlugin(ScrollTrigger);

const clampRoom = (value, roomCount) => THREE.MathUtils.clamp(value, 0, roomCount - 1);

export function createCameraRail({
  camera,
  scene,
  rooms,
  configs,
  pointLight,
  bloomPass,
  reducedMotion,
  onRoomChange,
}) {
  const scrollElement = document.querySelector('#scroll');
  const startButton = document.querySelector('#start-tour');

  if (!(scrollElement instanceof HTMLElement)) {
    throw new Error('Le rail de défilement #scroll est introuvable.');
  }

  const lenis = new Lenis({
    duration: reducedMotion ? 0 : 1.05,
    smoothWheel: !reducedMotion,
    syncTouch: false,
  });
  const ticker = (time) => lenis.raf(time * 1000);
  const updateScrollTrigger = () => ScrollTrigger.update();

  lenis.on('scroll', updateScrollTrigger);
  gsap.ticker.add(ticker);
  gsap.ticker.lagSmoothing(0);

  const state = {
    progress: 0,
    activeIndex: -1,
  };
  const startZ = 8.5;
  const endZ = -(configs.length - 1) * ROOM_SPACING - 8.5;
  const fromColor = new THREE.Color();
  const toColor = new THREE.Color();

  const trigger = ScrollTrigger.create({
    id: 'museum-camera-rail',
    trigger: scrollElement,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      state.progress = self.progress;
    },
  });

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function scrollTo(value) {
    lenis.scrollTo(THREE.MathUtils.clamp(value, 0, maxScroll()), {
      immediate: reducedMotion,
      duration: reducedMotion ? 0 : 0.9,
    });
  }

  function handleStart() {
    scrollTo(Math.min(window.innerHeight * 0.9, maxScroll() * 0.12));
  }

  function handleKeydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

    const step = maxScroll() / Math.max(1, configs.length * 3);
    let destination;

    if (event.key === 'ArrowDown' || event.key === 'PageDown') destination = lenis.scroll + step;
    if (event.key === 'ArrowUp' || event.key === 'PageUp') destination = lenis.scroll - step;
    if (event.key === 'Home') destination = 0;
    if (event.key === 'End') destination = maxScroll();
    if (destination === undefined) return;

    event.preventDefault();
    scrollTo(destination);
  }

  startButton?.addEventListener('click', handleStart);
  window.addEventListener('keydown', handleKeydown);

  function update() {
    const roomProgress = state.progress * (configs.length - 1);
    const lowerIndex = clampRoom(Math.floor(roomProgress), configs.length);
    const upperIndex = clampRoom(Math.ceil(roomProgress), configs.length);
    const moodMix = roomProgress - lowerIndex;
    const lowerMood = configs[lowerIndex].mood;
    const upperMood = configs[upperIndex].mood;
    const activeIndex = clampRoom(Math.round(roomProgress), configs.length);

    camera.position.z = THREE.MathUtils.lerp(startZ, endZ, state.progress);
    camera.position.y = THREE.MathUtils.lerp(1.7, 2.05, Math.sin(state.progress * Math.PI));
    camera.lookAt(0, camera.position.y + 0.12, camera.position.z - 6);

    scene.background.lerpColors(
      fromColor.set(lowerMood.base),
      toColor.set(upperMood.base),
      moodMix,
    );
    scene.fog.color.lerpColors(
      fromColor.set(lowerMood.fog),
      toColor.set(upperMood.fog),
      moodMix,
    );
    scene.fog.density = THREE.MathUtils.lerp(lowerMood.fogDensity, upperMood.fogDensity, moodMix);
    pointLight.color.lerpColors(
      fromColor.set(lowerMood.accent),
      toColor.set(upperMood.accent),
      moodMix,
    );
    if (bloomPass) {
      bloomPass.strength = THREE.MathUtils.lerp(lowerMood.bloom, upperMood.bloom, moodMix);
    }

    if (activeIndex !== state.activeIndex) {
      state.activeIndex = activeIndex;
      rooms.forEach((room, index) => {
        room.visible = Math.abs(index - activeIndex) <= 1;
      });
      onRoomChange?.(configs[activeIndex], activeIndex);
    }

    return activeIndex;
  }

  function dispose() {
    startButton?.removeEventListener('click', handleStart);
    window.removeEventListener('keydown', handleKeydown);
    lenis.off('scroll', updateScrollTrigger);
    gsap.ticker.remove(ticker);
    gsap.ticker.lagSmoothing(500, 33);
    trigger.kill();
    lenis.destroy();
  }

  ScrollTrigger.refresh();

  return { update, dispose, scrollTo };
}
