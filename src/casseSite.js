import { gsap } from 'gsap';
import { CASSE_SITE } from './rooms.js';

// "Quantum Firewall Diagnostic Console": the deployed Casse-Site game in a
// full-screen holographic window (#casse-site-modal, iframe).
//
// - opened from Terminal 2's plaque ("terminal") or the HUD fast-track button ("hud"),
//   with ?era=<current room id> so the game can theme itself
// - while open: pointer lock released and the player can't move (onOpen / onClose)
// - closed by [ BYPASS ], Esc, or [ PURGE COMPLETE — SYNC MEMORY ]
// - the iframe can finish it itself with window.postMessage({ type: 'CASSE_SITE_COMPLETE' })
//   (only accepted from the Casse-Site origin)
// - the iframe is created on open and removed on close, so the external site
//   (and its music) only runs while the console is visible

const BASE_URL = (import.meta.env?.VITE_CASSE_SITE_URL || CASSE_SITE.url).replace(/\/$/, '');

/** Game URL for the hall the visitor is in: ?era=<room id> (sanctuary, fulfillment, …). */
export function casseSiteUrl(era = 'sanctuary') {
  const u = new URL(BASE_URL);
  u.searchParams.set('era', era);
  return u.toString();
}

/**
 * @param {object} opts
 * @param {boolean} opts.reducedMotion
 * @param {() => void} opts.onOpen                     pause the game
 * @param {(r: {from: string, completed: boolean}) => void} opts.onClose  resume + consequences
 */
export function createCasseConsole({ reducedMotion, onOpen, onClose }) {
  const modal = document.getElementById('casse-site-modal');
  const win = modal.querySelector('.casse-window');
  const slot = modal.querySelector('.casse-frame');
  const newTab = modal.querySelector('#casse-newtab');
  const completeBtn = modal.querySelector('#casse-complete');
  const bypassBtn = modal.querySelector('#casse-bypass');
  const status = modal.querySelector('.casse-state');

  const origin = new URL(casseSiteUrl()).origin;

  let iframe = null;
  let isOpen = false;
  let from = 'hud';
  let completed = false;
  let returnFocus = null;

  /** Remove the game page entirely so nothing in it (music, timers) keeps running. */
  function unloadFrame() {
    if (!iframe) return;
    iframe.src = 'about:blank';
    iframe.remove();
    iframe = null;
  }

  function ensureFrame(url) {
    newTab.href = url;
    if (iframe) {
      if (iframe.src !== url) iframe.src = url; // different hall → reload with its era
      return;
    }
    iframe = document.createElement('iframe');
    iframe.src = url;
    iframe.title = 'Diagnostic du Pare-feu Quantique — Casse-Site';
    iframe.allow = 'autoplay; fullscreen';
    iframe.setAttribute('allowfullscreen', '');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    slot.append(iframe);
  }

  function setStatus(done) {
    status.textContent = done ? 'ÉTAT : PURGE TERMINÉE' : 'ÉTAT : INTERFÉRENCE DÉTECTÉE';
    status.classList.toggle('is-done', done);
  }

  function open(source = 'hud', era = 'sanctuary') {
    if (isOpen) return;
    isOpen = true;
    from = source;
    completed = false;
    returnFocus = document.activeElement;
    setStatus(false);
    if (document.pointerLockElement) document.exitPointerLock();
    onOpen?.();
    ensureFrame(casseSiteUrl(era));
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) {
      gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.2 });
    } else {
      gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(win, { scale: 0.94 }, { scale: 1, duration: 0.35, ease: 'power2.out' });
    }
    bypassBtn.focus();
  }

  function close(reason = 'bypass') {
    if (!isOpen) return;
    isOpen = false;
    if (reason === 'complete') completed = true;
    const done = () => {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      unloadFrame(); // stop the game and its music; reloaded fresh on next open
      returnFocus?.blur?.();
      onClose?.({ from, completed, reason });
    };
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) {
      gsap.to(modal, { opacity: 0, duration: 0.2, onComplete: done });
    } else {
      gsap.to(win, { scale: 0.96, duration: 0.25, ease: 'power2.in' });
      gsap.to(modal, { opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: done });
    }
  }

  completeBtn.addEventListener('click', () => { setStatus(true); close('complete'); });
  bypassBtn.addEventListener('click', () => close('bypass'));
  addEventListener('keydown', (e) => {
    if (isOpen && e.code === 'Escape') { e.preventDefault(); close('bypass'); }
  }, true);
  // the game can report its own completion
  addEventListener('message', (e) => {
    if (e.origin !== origin) return;
    if (e.data?.type === 'CASSE_SITE_COMPLETE' && isOpen) { setStatus(true); close('complete'); }
  });

  return { open, close, get isOpen() { return isOpen; } };
}
