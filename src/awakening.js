import { gsap } from 'gsap';

// First spawn only: the visitor's eyes open in the Stabilization Chamber.
//
//   0.0 s  eyes shut — darkness, heartbeat, a breath
//   0.7 s  first attempt: a thin, overexposed slit, head hanging low
//   1.6 s  falls shut again
//   2.3 s  second attempt: half open, vision swimming
//   3.1 s  quick blink
//   3.5 s  eyes open fully while the head lifts toward the guide and the
//          vision settles into the chamber's memory blur
//   ~5.6 s control is handed to the visitor
//
// Eyelids are two black HTML layers with a curved inner edge (#eyelids);
// the camera motion uses player.cine offsets; the vision uses the canvas
// filter values in `fx` (blur / brightness), which main.js applies.
// Any key or click skips to the end. With prefers-reduced-motion it's a
// plain 1 s fade from black.

export function playAwakening({ player, fx, applyFx, audio, reducedMotion, onEyesOpening }) {
  const root = document.getElementById('eyelids');
  const top = root.querySelector('.lid--top');
  const bottom = root.querySelector('.lid--bottom');
  const vignette = root.querySelector('.lid-vignette');

  const lids = { open: 0 }; // 0 shut … 1 fully open
  const setLids = () => {
    const k = lids.open * 105; // % of each lid's own height
    top.style.transform = `translateY(${-k}%)`;
    bottom.style.transform = `translateY(${k}%)`;
  };
  const target = { blur: fx.blur, bright: 1 }; // where the vision settles (Room 0 level)
  const update = () => { setLids(); applyFx(); };

  root.hidden = false;
  setLids();

  let opened = false;
  const eyesOpening = () => { if (!opened) { opened = true; onEyesOpening?.(); } };

  return new Promise((resolve) => {
    let tl;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      eyesOpening();
      removeEventListener('keydown', skip, true);
      removeEventListener('pointerdown', skip, true);
      Object.assign(player.cine, { pitch: 0, yaw: 0, roll: 0, dy: 0 });
      gsap.to(root, {
        opacity: 0, duration: 0.4,
        onComplete: () => { root.hidden = true; root.style.opacity = ''; lids.open = 0; setLids(); },
      });
      resolve();
    };
    const skip = (e) => {
      if (!tl || tl.progress() > 0.97) return;
      e.preventDefault?.();
      tl.progress(1, false); // jump to the settled state (fire callbacks)
      finish();
    };
    addEventListener('keydown', skip, true);
    addEventListener('pointerdown', skip, true);

    if (reducedMotion) {
      lids.open = 1;
      fx.bright = 1;
      update();
      gsap.fromTo(root, { opacity: 1 }, { opacity: 0, duration: 1 });
      eyesOpening();
      setTimeout(finish, 1000);
      return;
    }

    // starting pose: slumped, head down and tilted, vision washed out
    Object.assign(player.cine, { pitch: -0.62, yaw: 0.25, roll: 0.2, dy: -0.55 });
    fx.blur = 22;
    fx.bright = 1.9;
    update();
    gsap.set(vignette, { opacity: 1 });

    tl = gsap.timeline({ onUpdate: update, onComplete: finish });
    tl
      // darkness: heartbeat + a breath
      .call(() => { audio.heartbeat?.(2); audio.breath?.(); }, null, 0)
      // 1st attempt: a thin bright slit
      .to(lids, { open: 0.1, duration: 0.45, ease: 'power2.out' }, 0.7)
      .to(player.cine, { roll: 0.14, duration: 0.9, ease: 'sine.inOut' }, 0.7)
      .to(lids, { open: 0, duration: 0.25, ease: 'power2.in' }, 1.45)
      // 2nd attempt: half open, swimming
      .call(() => audio.heartbeat?.(1), null, 2.0)
      .to(lids, { open: 0.42, duration: 0.6, ease: 'power2.out' }, 2.3)
      .to(fx, { blur: 14, bright: 1.45, duration: 0.8 }, 2.3)
      .to(player.cine, { pitch: -0.4, yaw: 0.12, roll: 0.08, dy: -0.35, duration: 1.1, ease: 'sine.inOut' }, 2.2)
      // quick blink
      .to(lids, { open: 0.05, duration: 0.12, ease: 'power3.in' }, 3.05)
      .to(lids, { open: 0.55, duration: 0.2, ease: 'power2.out' }, 3.2)
      // eyes open, head lifts toward the guide, vision settles
      .call(() => { audio.breath?.(); eyesOpening(); }, null, 3.4)
      .to(lids, { open: 1, duration: 1.4, ease: 'power2.inOut' }, 3.5)
      .to(vignette, { opacity: 0, duration: 1.8, ease: 'power1.out' }, 3.5)
      .to(fx, { blur: target.blur, bright: target.bright, duration: 1.8, ease: 'power2.out' }, 3.5)
      .to(player.cine, { pitch: 0, yaw: 0, roll: 0, dy: 0, duration: 2.1, ease: 'power2.inOut' }, 3.4);
  });
}
