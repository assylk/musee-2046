// Regenerates SCENARIO.md from src/scenario.js — npm run scenario:md.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const root = process.argv[2];
const { astro, introRoom, eras, GUIDE_NAME } = await import(pathToFileURL(path.join(root, 'src/scenario.js')).href);
const G = GUIDE_NAME.toUpperCase();
const src = fs.readFileSync(path.join(root, 'src/scenario.js'), 'utf8');
const say = (l) => `  > **${G}:** *"${l}"*`;
const sync = ['20% (the gray veil lifts, warm gold returns)', '40%', '60%', '80%', '100% (rich, vibrant colour across the entire hall)'];
const outsideNote = ['golden-hour skyline', 'warm dawn horizon', 'sunlit ocean & coast', 'green meadow hills', 'starry night & Milky Way'];
const landmarkNote = [
  'a golden orbital solar-collector ring arching across the sky, a distant red Mars high on the horizon, rising golden fusion-light particles.',
  'a large Moon low on the horizon with a pulsing amber beacon at its South Pole (Artemis outpost) and two orbiting relay satellites.',
  'glowing cyan marine-sanctuary buoys on the water, a coastal launch tower with a booster descending into its catch arms, a shimmering golden hexagonal mirror for James Webb.',
  'the Challenge One CubeSat with solar wings orbiting above the hills with a pulsing beacon, and drifting botanical light motes.',
  'a constellation network of glowing nodes and links, with pulses travelling between them — peer-to-peer networks and particle tracks at once.',
];

let md = `# Nuit de l'Info 2026 — Museum of Human Achievements (2046 Edition)
**Complete Narrative, Scenographic & Technical Game Design Document (Master Script & Architecture)**

> The words in this document are generated from \`src/scenario.js\`, the single source of truth for the game's text. Edit the script there, then run \`npm run scenario:md\`.

---

## 1. Pitch & Cinematic Vision

* **Departure Date:** Thursday, December 3, 2026 — 23:59:59 UTC.
* **Arrival Time & Location:** The ${G} Sanctuary, in the year **2046**.
* **Premise:** A 2026 terminal transmits one question — *"${astro.initialPrompt}"* — and the query tears open a quantum bridge twenty years into the future. The visitor lands inside the **Museum of Human Achievements**, a living archive framing real historical milestones (2006–2026) and speculative futures (2027–2046).
* **Dramatic Stakes (Memory Survival):** A 2026 mind can't hold memories of the future. The visitor arrives with blurred, washed-out vision; they must stabilize their consciousness in the **2046 Chamber**, then **walk backward through time (\`2046 → 2006\`)** across five era halls before stepping through the return rift to 2026.
* **Voice & Tone Direction (${G}):** ${GUIDE_NAME} is the sanctuary's holographic guide. Warm, deliberate, unhurried and deeply human — written for a resonant, grounded Morgan Freeman-style voiceover. No robotic clichés.

---

## 2. Gameplay Loop & Core Mechanics

### 2.1 Spatial Architecture (6 Chained Rooms)
One exhibition hall model (\`/models/hall.glb\`) is cloned **6 times** along the Z-axis, with cloned materials so each hall has its own lighting, fog and wall transparency. First-person walking: \`WASD / ZQSD + Arrow Keys\`, optional pointer-lock mouse look, \`[E]\` to interact.
1. **Room 0:** ${introRoom.name} — panoramic screen, ${G} hologram, 4 survival terminals, Next Portal. **Solid, opaque walls.**
2. **Rooms 1 to 5:** The five eras in reverse order (${eras.map((e) => `\`${e.years}\``).join(' → ')}). Each room has:
   * **Smart-glass walls** (semi-transparent, tinted with the era colour) and the era's world outside: a real 360° photo (Poly Haven CDN) on a slowly rotating cylinder (radius 32 m, height 22 m, with sky and ground caps), an animated sky shader until it loads or if it can't, and **era-specific 3D landmarks 16–26 m outside the glass** illustrating the exhibits.
   * **A Previous Portal** (always open, warm gold) to step forward toward 2046.
   * **4 Discovery Stations** (holographic pedestals lit by vertical spotlights).
   * **A Next Portal** (sealed by an unstable crimson vortex until all 4 discoveries are viewed).

### 2.2 Sensory Mechanics & HUD
* **Vision & Temporal Sync:** The canvas starts at \`blur(6px) saturate(0.25) contrast(1.2)\`. Each Room 0 terminal clears **25%** of the blur; each completed era adds **+20% Temporal Sync**, restoring colour until full saturation at \`100%\` in Room 5.
* **Chronological Counter (top-centre HUD):** the current era years and title; it ticks rapidly between years during a portal warp.
* **Time Portals (GLSL vortex shader):** locked = pulsing crimson with collision; unlocking = light pulse and colour shift to the next era; crossing = 0.8 s FOV warp \`75° → 115° → 75°\` with a white-gold flash.
* **Quantum Firewall Diagnostic Console:** the Casse-Site game in a holographic iframe overlay (\`?era=<room id>\`), launched from Terminal 2's plaque or the HUD fast-track button; closing or completing it after launching from Terminal 2 activates the terminal (+25% clarity) and ${G} reacts: *"${astro.firewallCleared}"*
* **Accessibility:** keyboard-only play, semantic HTML plaques, a **Quick Guided Tour** drawer to jump to any room or read all exhibits, \`prefers-reduced-motion\` crossfades.

---

## 3. Act I — Prologue & Room 0: The Stabilization Chamber (\`2046\`)

### 3.1 Prologue (2026 Terminal)
* The terminal auto-types the canonical question: *"${astro.initialPrompt}"*
* \`[ TRANSMIT QUERY ]\` (or Enter) sends it. Terminal output, typed letter by letter:
${astro.prologue.map((l) => `  > *${l}*`).join('\n')}
* Screen distortion and a deep rumble, then \`[ ENTER THE SANCTUARY ]\`, the entrance flight, and the visitor's eyes open in Room 0.

### 3.2 Room 0 Environment
* **Light & fog:** \`${introRoom.lightColor}\` / \`${introRoom.fogColor}\`; solid walls.
* **Panoramic screen:** \`${introRoom.largeScreen.title}\` — ${introRoom.largeScreen.subtitle}.
* **${G}:** a standing hologram (\`/models/astro.glb\`, ~1.8 m, \`#38bdf8\` glow, opacity 0.88) in front of the screen; hovers, turns to face the visitor, and glows with his voice.
* **Opening monologue:**
${astro.room0Opening.map(say).join('\n')}

### 3.3 The 4 Survival Terminals (\`[E]\`)
| # | HUD Code | Title | Category | Text |
| :--- | :--- | :--- | :--- | :--- |
${introRoom.stations.map((s, i) => `| ${i + 1} | \`${s.year}\` | **${s.title}** | ${s.tag} | ${s.text.replace(/\|/g, '\\|')} |`).join('\n')}

* Each terminal clears 25% of the blur. **After the first terminal:**
${say(astro.blurLifting)}
* **When all 4 are active:**
${say(astro.room0Unlocked)}
* **Exit portal:** \`${introRoom.portalNextLabel}\`

---

## 4. Act II — The Five Era Halls (Rewinding \`2046 → 2006\`)
`;

eras.forEach((e, i) => {
  md += `
### Room ${i + 1}: ${e.name} (\`${e.years}\`)
* **Colour & fog:** \`${e.lightColor}\` / \`${e.fogColor}\` · smart-glass walls · outside: ${outsideNote[i]} (\`${e.outsidePanorama}\`)
* **Exterior landmarks** (\`${e.exteriorLandmark}\`): ${landmarkNote[i]}
* **Portals:** previous \`${e.portalPrevLabel}\` · next \`${e.portalNextLabel}\`
* **${G}'s orb on entry:**
${say(e.orbLine)}
* **The 4 Discoveries:**
${e.exhibits.map((x, k) => `  ${k + 1}. **${x.year} — ${x.title}** \`[${x.tag}]\`\n     * *Plaque:* "${x.text}"`).join('\n')}
* **Progression:** Temporal Sync reaches **${sync[i]}**.
`;
});

md += `
* **When 3 of 4 are viewed in a hall:**
${say(astro.oneLeftHint)}

---

## 5. Act III — Finale: The Leap Back to 2026

* **Trigger:** stepping through Room 5's return portal.
* **Forward warp:** the counter races \`2006 → 2015 → 2020 → 2025 → DECEMBER 3, 2026\` as the screen blooms white.
* **${G}'s farewell** (on a dark stage, glowing with his voice):
${astro.finale.map((l) => `   ${say(l).trim()}`).join('\n')}
* **Buttons:** \`[ REVIEW FULL TIMELINE (LIST VIEW) ]\` | \`[ JOURNEY AGAIN ]\`
* **Note:** *${astro.creditsNote}*
* **Credits:** 3D model *Futuristic Smart Technology Exhibition Hall* (CGTrader), Three.js, GSAP.

---

## 6. Data Module (\`src/scenario.js\`)

\`\`\`javascript
${src.trim()}
\`\`\`
`;

fs.writeFileSync(path.join(root, 'SCENARIO.md'), md);
console.log('SCENARIO.md written:', md.split('\n').length, 'lines');
