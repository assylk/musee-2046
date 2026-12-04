import * as THREE from 'three';
import { FONT } from './typeface.js';

// "Défis du jury": where each partner mini-challenge lives in the museum, and
// how to get the jury there in one click.
//
// - CHALLENGES: one entry per challenge — room, station, what was built
// - createChallengeBoard(): the mission board (#challenges): a strip map of the
//   six rooms (2046 → 2006) with a pin on each challenge's room, and a card per
//   challenge with [ M'Y EMMENER ] (guide) and [ LANCER LE DÉFI ] (open it now)
// - makeBeacon(): the waypoint lit on the station after guiding — a light
//   column, a pulsing floor ring and a floating "DÉFI 0n" tag

export const CHALLENGES = [
  {
    id: 'casse', n: 1, color: '#38bdf8',
    name: 'Casse-Site',
    org: 'Défi Casse-Site · Pare-feu quantique',
    room: 0, station: 'Terminal 02 — Érosion de la Mémoire',
    what: 'Un casse-briques intégré au récit : briser les blocs de données corrompus de 2026 purge le pare-feu et rend 25 % de netteté à la vision du visiteur.',
    how: 'Activez le terminal, puis « Lancer la purge du pare-feu ».',
    matches: (d) => !!d.hasCasseSiteTrigger,
  },
  {
    id: 'frugal', n: 2, color: '#10b981',
    name: 'IA frugale — Mondes de mémoire vivante',
    org: 'FST – Université de Nouakchott · Frugal AI Challenge 2026',
    room: 3, station: 'Station 2026 — écran holographique des cinq mondes',
    what: 'Des personnages IA légers (1,8 Mo, ~35 Mo de RAM) avec qui converser, même sans Internet ; la console libère toute sa mémoire à la fermeture.',
    how: 'Approchez-vous de la station et appuyez sur E.',
    matches: (d) => !!d.frugalWorlds,
  },
  {
    id: 'cyber', n: 3, color: '#ef4444',
    name: 'Cyber Escape — Breach Protocol',
    org: 'AMAN Technologies × SupNum · Cyber Escape Challenge',
    room: 5, station: 'Station 2008 — Cryptographie ouverte & réseaux décentralisés',
    what: 'Un escape game de cybersécurité en trois salles ; le réussir neutralise l\'intrusion et affiche le badge « Zero-Trust verified ».',
    how: 'Lisez la plaque, puis « Lancer Breach Protocol ».',
    matches: (d) => !!d.cyberEscape,
  },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * @param {object} opts
 * @param {{index: number, years: string, title: string, color: string}[]} opts.rooms
 * @param {(c: object) => void} opts.onGuide
 * @param {(c: object) => void} opts.onLaunch
 * @param {() => void} opts.onOpen
 * @param {() => void} opts.onClose
 */
export function createChallengeBoard({ rooms, onGuide, onLaunch, onOpen, onClose }) {
  const el = document.getElementById('challenges');
  const map = el.querySelector('.ch-map');
  const list = el.querySelector('.ch-list');
  let isOpen = false;
  let current = 0;

  map.innerHTML = rooms.map((r) => {
    const here = CHALLENGES.filter((c) => c.room === r.index);
    return `<li class="ch-room${here.length ? ' has' : ''}" data-room="${r.index}" style="--c:${r.color}">
      <span class="ch-room-n">SALLE ${r.index}</span><span class="ch-room-y">${esc(r.years)}</span>
      ${here.map((c) => `<button type="button" class="ch-pin" data-focus="${c.id}" style="--pin:${c.color}" aria-label="Défi ${c.n} : ${esc(c.name)}, salle ${r.index}">${c.n}</button>`).join('')}
    </li>`;
  }).join('');

  list.innerHTML = CHALLENGES.map((c) => {
    const r = rooms[c.room];
    return `<li class="ch-card" id="ch-${c.id}" style="--pin:${c.color}">
      <div class="ch-num">0${c.n}</div>
      <div class="ch-body">
        <p class="ch-org">${esc(c.org)}</p>
        <h3>${esc(c.name)}</h3>
        <p class="ch-where"><b>Salle ${c.room} · ${esc(r.years)}</b> — ${esc(r.title)}<br><span>${esc(c.station)}</span></p>
        <p class="ch-what">${esc(c.what)}</p>
        <p class="ch-how">${esc(c.how)}</p>
        <div class="ch-actions">
          <button type="button" class="chip ch-go" data-guide="${c.id}"><svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.5s4.5-4.3 4.5-8a4.5 4.5 0 10-9 0c0 3.7 4.5 8 4.5 8z"/><circle cx="8" cy="6.5" r="1.6"/></svg><span>M'y emmener</span><kbd>${c.n}</kbd></button>
          <button type="button" class="chip" data-launch="${c.id}"><svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg><span>Lancer le défi</span></button>
        </div>
      </div>
    </li>`;
  }).join('');

  function focusCard(id, scroll = false) {
    const card = el.querySelector(`#ch-${id}`);
    if (!card) return;
    el.querySelectorAll('.ch-card').forEach((c) => c.classList.toggle('focus', c === card));
    if (scroll) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    current = CHALLENGES.findIndex((c) => c.id === id);
  }

  function setHere(roomIndex) {
    map.querySelectorAll('.ch-room').forEach((li) => li.classList.toggle('here', +li.dataset.room === roomIndex));
  }

  function open(roomIndex = 0) {
    if (isOpen) return;
    isOpen = true;
    setHere(roomIndex);
    onOpen?.();
    el.classList.add('open');
    el.scrollTop = 0;
    el.setAttribute('aria-hidden', 'false');
    // the challenge in (or nearest after) the visitor's room comes first
    const next = CHALLENGES.find((c) => c.room >= roomIndex) ?? CHALLENGES[0];
    focusCard(next.id);
    el.querySelector(`[data-guide="${next.id}"]`)?.focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.activeElement?.blur?.();
    onClose?.();
  }

  const byId = (id) => CHALLENGES.find((c) => c.id === id);
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-guide], [data-launch], [data-focus], .ch-close');
    if (!t) return;
    if (t.classList.contains('ch-close')) return close();
    if (t.dataset.focus) return focusCard(t.dataset.focus, true);
    const c = byId(t.dataset.guide ?? t.dataset.launch);
    close();
    if (t.dataset.guide) onGuide(c); else onLaunch(c);
  });
  addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.code === 'Escape' || e.code === 'KeyJ') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    const k = /^Digit([1-9])$/.exec(e.code)?.[1];
    const c = k && CHALLENGES.find((x) => x.n === +k);
    if (c) { e.preventDefault(); e.stopImmediatePropagation(); close(); onGuide(c); }
  }, true);

  return { open, close, get isOpen() { return isOpen; }, get current() { return CHALLENGES[current]; } };
}

// ---------------------------------------------------------------- waypoint beacon
function fadeTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function tagTexture(n, name, color) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(5,7,12,0.82)';
  g.fillRect(0, 0, 640, 150);
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.strokeRect(2, 2, 636, 146);
  g.fillStyle = color;
  g.font = `700 34px ${FONT.mono}`;
  g.fillText(`DÉFI 0${n} // ICI`, 28, 56);
  g.fillStyle = '#e5e7eb';
  g.font = `500 40px ${FONT.ui}`;
  g.fillText(name, 28, 114, 584);
  // pointer
  g.fillStyle = color;
  g.beginPath(); g.moveTo(290, 150); g.lineTo(350, 150); g.lineTo(320, 196); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A waypoint on a station (added to its root, in its local space). */
export function makeBeacon(challenge, tagHeight = 3.0) {
  const color = new THREE.Color(challenge.color);
  const group = new THREE.Group();
  group.name = `Beacon_${challenge.id}`;

  const beamMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.22, alphaMap: fadeTexture(), side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.6, 40, 1, true), beamMat);
  beam.position.y = 1.8;
  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.8, 64), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.015;
  const tagMat = new THREE.SpriteMaterial({ map: tagTexture(challenge.n, challenge.name, challenge.color), transparent: true, depthTest: false, toneMapped: false });
  const tag = new THREE.Sprite(tagMat);
  tag.scale.set(1.28, 0.4, 1);
  tag.position.y = tagHeight;
  tag.renderOrder = 10;
  group.add(beam, ring, tag);

  let t0 = null;
  return {
    group,
    update(t) {
      if (t0 === null) t0 = t;
      const k = t - t0;
      const pulse = (k * 0.8) % 1;
      ring.scale.setScalar(1 + pulse * 0.6);
      ringMat.opacity = 0.9 * (1 - pulse);
      beamMat.opacity = 0.16 + 0.08 * Math.sin(k * 3);
      tag.position.y = tagHeight + Math.sin(k * 2) * 0.05;
      const appear = Math.min(k / 0.6, 1);
      group.scale.setScalar(0.6 + 0.4 * appear);
      tagMat.opacity = appear;
    },
    dispose() {
      group.removeFromParent();
      group.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.alphaMap?.dispose?.(); o.material.dispose(); } });
    },
  };
}
