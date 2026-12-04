import { gsap } from 'gsap';

// AMAN Technologies × SupNum "Cyber Escape Challenge": the team's multi-room
// cybersecurity escape game (Breach Protocol) in a full-screen console,
// #cyber-escape-modal.
//
// - opened from the HUD "Cyber Escape Challenge" button (any room) or from
//   Room 5's 2008 station (Open Cryptography & Decentralized Networks)
// - iframe: ?source=museum2046&era=<current room id>; created on open and
//   blanked + removed on close, so the game (and its sound) only runs while
//   the console is visible
// - solved by the game itself, window.postMessage({ type: 'CYBER_ESCAPE_SOLVED' })
//   (only accepted from the game's origin), or by [ ESCAPE RÉUSSI — SCELLER LE PORTAIL ]

export const CYBER_ESCAPE_URL = (import.meta.env?.VITE_CYBER_ESCAPE_URL || 'https://breach-protocol-cyber-escape.vercel.app/');

/** Game URL for the hall the visitor is in. */
export function cyberEscapeUrl(era = 'spark') {
  const u = new URL(CYBER_ESCAPE_URL);
  u.searchParams.set('source', 'museum2046');
  u.searchParams.set('era', era);
  return u.toString();
}

/**
 * @param {object} opts
 * @param {boolean} opts.reducedMotion
 * @param {() => void} opts.onOpen                      pause the museum
 * @param {(r: {from: string, solved: boolean}) => void} opts.onClose  resume + consequences
 */
export function createCyberEscape({ reducedMotion, onOpen, onClose }) {
  const modal = document.getElementById('cyber-escape-modal');
  const win = modal.querySelector('.cyber-window');
  const slot = modal.querySelector('.cyber-frame');
  const newTab = modal.querySelector('#cyber-newtab');
  const solveBtn = modal.querySelector('#cyber-solved');
  const closeBtn = modal.querySelector('#cyber-close');
  const origin = new URL(CYBER_ESCAPE_URL).origin;

  let iframe = null;
  let isOpen = false;
  let from = 'hud';
  let solvedNow = false; // solved during this opening
  let returnFocus = null;

  function unload() {
    if (!iframe) return;
    iframe.src = 'about:blank';
    iframe.remove();
    iframe = null;
  }

  function open(source = 'hud', era = 'spark') {
    if (isOpen) return;
    isOpen = true;
    from = source;
    solvedNow = false;
    returnFocus = document.activeElement;
    if (document.pointerLockElement) document.exitPointerLock();
    onOpen?.();
    const url = cyberEscapeUrl(era);
    newTab.href = url;
    iframe = document.createElement('iframe');
    iframe.src = url;
    iframe.title = 'Cyber Escape Challenge — Breach Protocol';
    iframe.allow = 'autoplay; fullscreen';
    iframe.setAttribute('allowfullscreen', '');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    slot.append(iframe);
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.2 });
    else {
      gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(win, { scale: 0.94 }, { scale: 1, duration: 0.4, ease: 'power3.out' });
    }
    closeBtn.focus();
  }

  function close(reason = 'close') {
    if (!isOpen) return;
    isOpen = false;
    unload(); // the game stops right away; the console fades out empty
    const done = () => {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      returnFocus?.blur?.();
      onClose?.({ from, solved: solvedNow, reason });
    };
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) gsap.to(modal, { opacity: 0, duration: 0.2, onComplete: done });
    else {
      gsap.to(win, { scale: 0.96, duration: 0.25, ease: 'power2.in' });
      gsap.to(modal, { opacity: 0, duration: 0.28, ease: 'power2.in', onComplete: done });
    }
  }

  function solve() {
    solvedNow = true;
    close('solved');
  }

  solveBtn.addEventListener('click', solve);
  closeBtn.addEventListener('click', () => close('close'));
  addEventListener('keydown', (e) => {
    if (isOpen && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close('escape'); }
  }, true);
  addEventListener('message', (e) => {
    if (e.origin !== origin || !e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'CYBER_ESCAPE_SOLVED' && isOpen) solve();
  });

  return { open, close, get isOpen() { return isOpen; } };
}
