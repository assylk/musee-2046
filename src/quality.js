const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
const smallScreen = window.matchMedia('(max-width: 768px)').matches;
const limitedCPU = (navigator.hardwareConcurrency ?? 8) <= 4;

export const isMobile = coarsePointer || smallScreen || limitedCPU;
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const quality = Object.freeze({
  tier: isMobile ? 'mobile' : 'desktop',
  isMobile,
  reducedMotion,
  maxDPR: isMobile ? 1.25 : 2,
  bloom: !isMobile,
  msaaSamples: isMobile ? 0 : 4,
  particles: isMobile ? 120 : 500,
  reflector: !isMobile,
  shadows: false,
});

export default quality;
