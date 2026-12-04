import * as THREE from 'three';

// First-person player: WASD / arrows + mouse look (pointer lock) on desktop,
// swipe between checkpoints + drag-to-look on touch screens. Collision is done with
// short horizontal raycasts against the current hall (see `colliders`).

const EYE = 1.65;
const RADIUS = 0.32;
const WALK = 2.6; // m/s
const RUN = 4.6;
const RAY_HEIGHTS = [0.35, 1.0, 1.6];

export class Player {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.position = new THREE.Vector3(); // feet, world space
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.enabled = false; // movement + look
    this.locked = false; // pointer lock active
    this.keys = new Set();
    this.bob = 0;
    this.cine = { pitch: 0, yaw: 0, roll: 0, dy: 0 };
    this.colliders = [];
    this.constrain = null; // (pos: Vector3) => void, called after collision
    this.onInteract = null;
    this.onLockChange = null;

    this.touch = matchMedia('(pointer: coarse)').matches;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.joy = new THREE.Vector2(); // touch joystick, -1..1
    this.railMode = this.touch; // touch: swipe between checkpoints instead of the joystick
    this.onSwipe = null; // (dir: 1 | -1) => void

    this._ray = new THREE.Raycaster();
    this._ray.firstHitOnly = true; // three-mesh-bvh fast path
    this._origin = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._move = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();

    this._bindKeyboard();
    this._bindMouse();
    if (this.touch) this._bindTouch();
  }

  // ------------------------------------------------------------------ input
  _bindKeyboard() {
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return;
      if (e.code === 'KeyE' || e.code === 'Enter') { this.onInteract?.(); return; }
      if (e.code.startsWith('Arrow')) e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  _bindMouse() {
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.dom;
      if (!this.locked) this.keys.clear();
      this.onLockChange?.(this.locked);
    });
    // Mouse is optional: with pointer lock the mouse looks around; without it,
    // drag with the left button to look, and a simple click captures the pointer.
    let drag = null;
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.locked) this.look(e.movementX * 0.0022, e.movementY * 0.0022);
      else if (drag && (e.buttons & 1)) {
        drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
        this.look(e.movementX * 0.004, e.movementY * 0.004);
      }
    });
    this.dom.addEventListener('mousedown', (e) => {
      if (this.touch || e.button !== 0) return;
      if (this.locked) this.onInteract?.();
      else drag = { moved: 0 };
    });
    this.dom.addEventListener('mouseup', (e) => {
      if (this.touch || e.button !== 0 || !drag) return;
      const click = drag.moved < 6;
      drag = null;
      if (click && this.enabled) this.lock();
    });
  }

  lock() {
    if (this.touch) { this.onLockChange?.(true); return; }
    // requestPointerLock returns a promise in modern browsers; ignore rejections
    // (e.g. called too soon after the user pressed Esc).
    try { this.dom.requestPointerLock()?.catch?.(() => {}); } catch { /* noop */ }
  }

  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.3, 1.3);
  }

  // Touch: phones/tablets move between checkpoints (see the rail in main.js).
  //  - vertical swipe  → onSwipe(+1 forward / -1 back), like scrolling a page
  //  - horizontal drag → look around
  //  - tap             → interact
  // With `railMode` off, the old virtual joystick (left half) is used instead.
  _bindTouch() {
    const joyEl = document.createElement('div');
    joyEl.id = 'joystick';
    joyEl.innerHTML = '<div id="joystick-knob"></div>';
    document.body.append(joyEl);
    const knob = joyEl.firstChild;
    let joyId = null, lookId = null;
    const joyOrigin = new THREE.Vector2();
    const start = new THREE.Vector2();
    const last = new THREE.Vector2();
    let tapStart = 0, moved = 0, axis = null; // axis: null | 'look' | 'swipe'

    this.dom.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (!this.railMode && e.clientX < innerWidth * 0.45 && joyId === null) {
        joyId = e.pointerId;
        joyOrigin.set(e.clientX, e.clientY);
        joyEl.style.left = `${e.clientX}px`;
        joyEl.style.top = `${e.clientY}px`;
        joyEl.classList.add('on');
      } else if (lookId === null) {
        lookId = e.pointerId;
        start.set(e.clientX, e.clientY);
        last.copy(start);
        tapStart = performance.now();
        moved = 0;
        axis = this.railMode ? null : 'look';
      }
    });
    this.dom.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyId) {
        const v = new THREE.Vector2(e.clientX, e.clientY).sub(joyOrigin);
        if (v.length() > 50) v.setLength(50);
        knob.style.transform = `translate(${v.x}px, ${v.y}px)`;
        this.joy.set(v.x / 50, v.y / 50);
      } else if (e.pointerId === lookId) {
        const dx = e.clientX - last.x, dy = e.clientY - last.y;
        moved += Math.abs(dx) + Math.abs(dy);
        if (!axis && moved > 10) {
          const tx = Math.abs(e.clientX - start.x), ty = Math.abs(e.clientY - start.y);
          axis = ty > tx * 1.2 ? 'swipe' : 'look';
        }
        if (axis === 'look' && this.enabled) this.look(dx * 0.005, this.railMode ? dy * 0.003 : dy * 0.005);
        last.set(e.clientX, e.clientY);
      }
    });
    const end = (e) => {
      if (e.pointerId === joyId) {
        joyId = null;
        this.joy.set(0, 0);
        knob.style.transform = '';
        joyEl.classList.remove('on');
      } else if (e.pointerId === lookId) {
        lookId = null;
        const dy = e.clientY - start.y;
        if (e.type === 'pointerup' && axis === 'swipe' && Math.abs(dy) > 40) this.onSwipe?.(dy < 0 ? 1 : -1);
        else if (e.type === 'pointerup' && moved < 12 && performance.now() - tapStart < 300) this.onInteract?.();
        axis = null;
      }
    };
    this.dom.addEventListener('pointerup', end);
    this.dom.addEventListener('pointercancel', end);
  }

  // --------------------------------------------------------------- movement
  teleport(pos, yaw) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.applyCamera();
  }

  /** Direction the camera faces, flattened to the floor. */
  forward(target = new THREE.Vector3()) {
    return target.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  update(dt) {
    const k = this.keys;
    let fx = 0, fz = 0;
    if (this.enabled) {
      // event.code is the physical key: KeyW/KeyA are Z/Q on an AZERTY keyboard
      if (k.has('KeyW') || k.has('ArrowUp')) fz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) fz -= 1;
      if (k.has('KeyD')) fx += 1;
      if (k.has('KeyA')) fx -= 1;
      // arrows turn, so the whole visit works without a mouse
      if (k.has('ArrowLeft')) this.yaw += dt * 1.9;
      if (k.has('ArrowRight')) this.yaw -= dt * 1.9;
      fx += this.joy.x;
      fz -= this.joy.y;
    }
    const len = Math.hypot(fx, fz);
    if (len > 1) { fx /= len; fz /= len; }
    const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? RUN : WALK;

    this.forward(this._fwd);
    this._right.set(-this._fwd.z, 0, this._fwd.x);
    const target = this._move.set(0, 0, 0)
      .addScaledVector(this._fwd, fz * speed)
      .addScaledVector(this._right, fx * speed);
    // Smooth acceleration / braking
    this.velocity.lerp(target, 1 - Math.exp(-dt * (len > 0 ? 10 : 8)));

    this._step('x', this.velocity.x * dt);
    this._step('z', this.velocity.z * dt);
    this.constrain?.(this.position);

    const v = Math.hypot(this.velocity.x, this.velocity.z);
    this.bob += v * dt * 2.4;
    const bobTarget = this.reducedMotion ? 0 : Math.min(v / WALK, 1.4);
    this.bobAmount = THREE.MathUtils.lerp(this.bobAmount ?? 0, bobTarget, 1 - Math.exp(-dt * 6));
    this.applyCamera();
  }

  /** Move along one axis, stopping RADIUS short of anything hit. */
  _step(axis, d) {
    if (!d) return;
    const sign = Math.sign(d);
    this._dir.set(axis === 'x' ? sign : 0, 0, axis === 'z' ? sign : 0);
    let allowed = Math.abs(d);
    if (this.colliders.length) {
      this._ray.far = allowed + RADIUS;
      for (const h of RAY_HEIGHTS) {
        // Three parallel rays (centre and both shoulders) so we don't clip corners.
        for (const side of [-1, 0, 1]) {
          this._origin.set(this.position.x, this.position.y + h, this.position.z);
          if (side) {
            if (axis === 'x') this._origin.z += side * RADIUS * 0.8;
            else this._origin.x += side * RADIUS * 0.8;
          }
          this._ray.set(this._origin, this._dir);
          const hit = this._ray.intersectObjects(this.colliders, false)[0];
          if (hit) allowed = Math.min(allowed, Math.max(0, hit.distance - RADIUS));
        }
      }
    }
    this.position[axis] += sign * allowed;
  }

  applyCamera() {
    const b = this.bobAmount ?? 0;
    const c = this.cine; // cinematic offsets (awakening shot), all 0 in play
    this.camera.position.set(
      this.position.x,
      this.position.y + EYE + c.dy + Math.sin(this.bob * 2) * 0.035 * b,
      this.position.z,
    );
    this.camera.rotation.set(this.pitch + c.pitch, this.yaw + c.yaw, c.roll + Math.sin(this.bob) * 0.006 * b, 'YXZ');
  }
}
