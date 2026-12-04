import * as THREE from 'three';
import { gsap } from 'gsap';
import { FONT } from './typeface.js';

// FST – Université de Nouakchott, "Frugal AI Challenge 2026 — Une IA accessible
// à tous, même sans Internet": the deployed AI Human NPC Worlds microservice,
// shown inside Room 3 (2029 — 2022) and reachable from the HUD.
//
// - FrugalWall: a 16:9 holographic screen (2.5 × 1.4 m) standing in place of
//   the 2026 exhibit's hologram, on its station, listing the five worlds with a live telemetry
//   badge, plus an emerald / cyan halo around the pedestal
// - createFrugalConsole: #frugal-worlds-modal with the worlds site in an iframe
//   (it opens on the worlds list; choosing a world, the language and the
//   offline mode happen inside the site itself). The iframe is created on open
//   and blanked + removed on close, so the worlds (WebGL, audio) only use
//   memory while the console is visible.
//
// Messages from the worlds site (accepted only from its origin):
//   { type: 'CLOSE_WORLDS_IFRAME' }            → close the console
//   { type: 'NPC_MEMORY_SYNCED', npcName }     → onNpcSynced(npcName)

export const FRUGAL_WORLDS_URL = (import.meta.env?.VITE_FRUGAL_WORLDS_URL || 'https://archives-2046.vercel.app').replace(/\/$/, '');

/** The five worlds, as named on Room 3's wall screen. */
const WORLD_NAMES = ['BERLIN 2006', 'CONCERT 2009', 'GENÈVE 2012', 'HANFORD 2015', 'SIDI BOU SAÏD'];

const SCREEN_SCALE = 0.7; // 3.6 × 2.0 m design shown at 2.52 × 1.4 m
const SCREEN_YAW = 0.26; // ~15°, turned a little to the visitor's right
const FLOAT_Y = 1.05 + SCREEN_SCALE; // screen centre: bottom edge just above the pedestal (~1.05 m)
const EMERALD = '#10b981';
const CYAN = '#38bdf8';

/** Worlds URL: ?source=museum2046&lang=..&offline=0|1 */
export function worldsUrl(path = '/mondes', { lang = 'fr', offline = false } = {}) {
  const u = new URL(FRUGAL_WORLDS_URL + path);
  u.searchParams.set('source', 'museum2046');
  u.searchParams.set('lang', lang);
  u.searchParams.set('offline', offline ? '1' : '0');
  return u.toString();
}

// ---------------------------------------------------------------- 3D wall screen
export class FrugalWall {
  /**
   * @param {THREE.Object3D} hall   the hall the exhibit lives in (hall coordinates)
   * @param {import('./exhibits.js').Exhibit} exhibit  the 2026 exhibit: the screen replaces its hologram
   */
  constructor(hall, exhibit) {
    const exhibitRoot = exhibit.root;
    const spot = exhibitRoot.position;
    const side = Math.sign(spot.z) || 1;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 1600;
    this.canvas.height = 890;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    // the full 3.6 × 2.0 m screen stands where the station's hologram was,
    // just above the pedestal, facing the corridor and tilted slightly toward
    // the visitor
    this.float = new THREE.Group();
    this.float.name = 'FrugalWorldsScreen';
    this.float.position.y = FLOAT_Y;
    this.float.rotation.y = side > 0 ? Math.PI : 0;
    this.root = new THREE.Group();
    this.root.rotation.set(0.06, SCREEN_YAW, 0, 'YXZ');
    this.root.scale.setScalar(SCREEN_SCALE);
    this.float.add(this.root);

    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.0),
      new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false, transparent: true, opacity: 0.96 }),
    );
    this.root.add(this.screen);

    // glowing frame: emerald top/bottom, cyan sides
    const bar = (w, h, color, x, y) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
      m.position.set(x, y, 0.005);
      this.root.add(m);
      return m;
    };
    this.frame = [
      bar(3.64, 0.025, EMERALD, 0, 1.012), bar(3.64, 0.025, EMERALD, 0, -1.012),
      bar(0.025, 2.0, CYAN, -1.812, 0), bar(0.025, 2.0, CYAN, 1.812, 0),
    ];
    // soft halo behind the screen
    this.haloMat = new THREE.MeshBasicMaterial({
      color: EMERALD, transparent: true, opacity: 0.12, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.6), this.haloMat);
    halo.position.z = -0.01;
    this.root.add(halo);
    exhibitRoot.add(this.float);
    // the screen replaces the hologram, its light beam and the floating title label
    exhibit.holoPivot.visible = false;
    exhibitRoot.traverse((o) => { if (o.isSprite || o.material === exhibit.beamMat) o.visible = false; });

    // pedestal halo: emerald floor ring + cyan collar
    this.ringMat = new THREE.MeshBasicMaterial({ color: EMERALD, transparent: true, opacity: 0.7, side: THREE.DoubleSide, toneMapped: false, depthWrite: false });
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 64), this.ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.012;
    this.collarMat = new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.01, 8, 64), this.collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.1;
    exhibitRoot.add(floorRing, collar);

    this._last = -1;
    this.draw(0);
  }

  update(t) {
    this.float.position.y = FLOAT_Y + Math.sin(t * 1.2) * 0.04; // gentle hover
    this.haloMat.opacity = 0.1 + 0.05 * Math.sin(t * 1.6);
    this.ringMat.opacity = 0.5 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.4));
    if (t - this._last < 0.1) return; // ~10 fps is plenty for a screen
    this._last = t;
    this.draw(t);
  }

  draw(t) {
    const g = this.canvas.getContext('2d');
    const w = this.canvas.width, h = this.canvas.height;
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#03110d');
    bg.addColorStop(1, '#04101c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // scanlines
    g.globalAlpha = 0.07;
    g.fillStyle = CYAN;
    for (let y = (t * 30) % 6; y < h; y += 6) g.fillRect(0, y, w, 2);
    g.globalAlpha = 1;

    g.textBaseline = 'alphabetic';
    g.fillStyle = EMERALD;
    g.font = `700 30px ${FONT.mono}`;
    g.fillText('ASTRO × FST-UN // ARCHIVES 2046', 70, 92);
    g.fillStyle = '#e5e7eb';
    g.font = `64px ${FONT.display}`;
    g.fillText('MONDES DE MÉMOIRE VIVANTE', 70, 178, w - 140);
    g.fillStyle = 'rgba(229,231,235,0.7)';
    g.font = `300 30px ${FONT.ui}`;
    g.fillText('Conversez avec des témoins de l\'histoire — IA frugale, même sans Internet', 70, 228, w - 140);

    // the five worlds
    const cw = 268, gap = 22, x0 = (w - (cw * 5 + gap * 4)) / 2, y0 = 290, ch = 330;
    WORLD_NAMES.forEach((name, i) => {
      const x = x0 + i * (cw + gap);
      const live = Math.floor(t * 0.6) % 5 === i; // one world "speaks" at a time
      g.fillStyle = live ? 'rgba(16,185,129,0.16)' : 'rgba(56,189,248,0.06)';
      g.fillRect(x, y0, cw, ch);
      g.strokeStyle = live ? EMERALD : 'rgba(56,189,248,0.45)';
      g.lineWidth = live ? 4 : 2;
      g.strokeRect(x, y0, cw, ch);
      // orbiting presence mark
      const cx = x + cw / 2, cy = y0 + 120;
      g.strokeStyle = live ? EMERALD : 'rgba(56,189,248,0.6)';
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 58, 0, Math.PI * 2); g.stroke();
      const a = t * (live ? 2.2 : 0.8) + i;
      g.fillStyle = live ? EMERALD : CYAN;
      g.beginPath(); g.arc(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, 8, 0, Math.PI * 2); g.fill();
      // voice bars while live
      for (let b = 0; b < 7; b++) {
        const bh = live ? 8 + 34 * Math.abs(Math.sin(t * 7 + b * 1.3 + i)) : 6;
        g.fillRect(cx - 42 + b * 13, cy + 4 - bh / 2, 7, bh);
      }
      g.fillStyle = '#e5e7eb';
      g.font = `700 30px ${FONT.mono}`;
      g.textAlign = 'center';
      g.fillText(name, cx, y0 + 250, cw - 24);
      g.fillStyle = live ? EMERALD : 'rgba(229,231,235,0.55)';
      g.font = `700 20px ${FONT.mono}`;
      g.fillText(live ? 'EN CONVERSATION' : 'PRÊT', cx, y0 + 294);
      g.textAlign = 'left';
    });

    // telemetry badge
    const by = 700, bw = 900, bx = (w - bw) / 2;
    g.fillStyle = 'rgba(16,185,129,0.12)';
    g.fillRect(bx, by, bw, 76);
    g.strokeStyle = EMERALD;
    g.lineWidth = 2;
    g.strokeRect(bx, by, bw, 76);
    const blink = Math.floor(t * 2) % 2 === 0;
    g.fillStyle = blink ? EMERALD : 'rgba(16,185,129,0.3)';
    g.beginPath(); g.arc(bx + 40, by + 38, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d1fae5';
    g.font = `700 32px ${FONT.mono}`;
    g.fillText('FRUGAL AI ENGINE // OFFLINE-READY (1.8 MB)', bx + 70, by + 49, bw - 100);
    g.fillStyle = 'rgba(229,231,235,0.6)';
    g.font = `700 22px ${FONT.mono}`;
    g.textAlign = 'center';
    g.fillText('APPROCHEZ-VOUS DU TERMINAL POUR ENTRER', w / 2, 840);
    g.textAlign = 'left';
    this.texture.needsUpdate = true;
  }

  /** World-space point the camera glides toward (centre of the screen). */
  center(target = new THREE.Vector3()) { return this.screen.getWorldPosition(target); }
}

// ---------------------------------------------------------------- console (modal)
/**
 * @param {object} opts
 * @param {boolean} opts.reducedMotion
 * @param {() => void} opts.onOpen
 * @param {(r: {reason: string}) => void} opts.onClose
 * @param {(npcName: string) => void} [opts.onNpcSynced]
 */
export function createFrugalConsole({ reducedMotion, onOpen, onClose, onNpcSynced }) {
  const modal = document.getElementById('frugal-worlds-modal');
  const win = modal.querySelector('.frugal-window');
  const slot = modal.querySelector('.frugal-frame');
  const newTab = modal.querySelector('#frugal-newtab');
  const closeBtn = modal.querySelector('#frugal-close');
  const origin = new URL(FRUGAL_WORLDS_URL).origin;
  const src = worldsUrl('/mondes'); // the worlds list, in French, online
  newTab.href = src;

  let iframe = null;
  let isOpen = false;
  let returnFocus = null;

  function load() {
    if (iframe) return;
    iframe = document.createElement('iframe');
    iframe.title = 'Mondes de mémoire vivante — IA frugale';
    iframe.allow = 'microphone; autoplay; fullscreen';
    iframe.setAttribute('allowfullscreen', '');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.src = src;
    slot.append(iframe);
  }

  /** Free the worlds entirely: blank the page first so its WebGL context and audio are released. */
  function unload() {
    if (!iframe) return;
    iframe.src = 'about:blank';
    iframe.remove();
    iframe = null;
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    returnFocus = document.activeElement;
    if (document.pointerLockElement) document.exitPointerLock();
    onOpen?.();
    load();
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.2 });
    else {
      gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(win, { scale: 0.94, y: 16 }, { scale: 1, y: 0, duration: 0.4, ease: 'power3.out' });
    }
    closeBtn.focus();
  }

  function close(reason = 'button') {
    if (!isOpen) return;
    isOpen = false;
    unload(); // immediately: the worlds stop using memory as the console fades
    const done = () => {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      returnFocus?.blur?.();
      onClose?.({ reason });
    };
    gsap.killTweensOf([modal, win]);
    if (reducedMotion) gsap.to(modal, { opacity: 0, duration: 0.2, onComplete: done });
    else {
      gsap.to(win, { scale: 0.96, y: 10, duration: 0.25, ease: 'power2.in' });
      gsap.to(modal, { opacity: 0, duration: 0.28, ease: 'power2.in', onComplete: done });
    }
  }

  closeBtn.addEventListener('click', () => close('button'));
  addEventListener('keydown', (e) => {
    if (isOpen && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close('escape'); }
  }, true);
  addEventListener('message', (e) => {
    if (e.origin !== origin || !e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'CLOSE_WORLDS_IFRAME' && isOpen) close('frame');
    else if (e.data.type === 'NPC_MEMORY_SYNCED') {
      const name = typeof e.data.npcName === 'string' ? e.data.npcName.trim().slice(0, 60) : '';
      onNpcSynced?.(name);
    }
  });

  return { open, close, get isOpen() { return isOpen; } };
}
