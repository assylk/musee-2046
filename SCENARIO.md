# Nuit de l'Info 2026 — Museum of Human Achievements (2046 Edition)
**Complete Narrative, Scenographic & Technical Game Design Document (Master Script & Architecture)**

---

## 1. Pitch & Cinematic Vision

* **Departure Date:** Thursday, December 3, 2026.
* **Arrival Time & Location:** The MNÉMO Sanctuary, in the year **2046**.
* **Premise:** By typing a single question into an obscure AI terminal in 2026, the visitor accidentally tears open a quantum rift and lands twenty years in the future. They awaken inside the **Museum of Human Achievements**—a quiet, monumental sanctuary preserving the inventions, happy accidents, and collective breakthroughs that saved the world between 2006 and 2046.
* **Dramatic Stakes (Memory Survival):** A human mind from 2026 isn't built to withstand a twenty-year temporal jump. Upon arrival, the visitor's memories are rapidly eroding—their vision is blurred, desaturated, and breaking apart. To survive the jump and bring this knowledge back home intact, they must stabilize their consciousness in the **2046 Chamber**, then **walk backward through time (`2046 → 2006`)** across five era halls before stepping through the return rift to 2026.
* **Voice & Tone Direction (ATLAS):** Atlas is the sanctuary's guide. Warm, deliberate, unhurried, and deeply human—written specifically for a resonant, grounded Morgan Freeman-style voiceover. No robotic clichés; Atlas speaks directly to the visitor like a wise, patient guide who has been waiting twenty years to meet them.

---

## 2. Gameplay Loop & Core Mechanics

### 2.1 Spatial Architecture (6 Chained Rooms)
The museum uses a single clean futuristic exhibition hall model cloned **6 times** in a linear chain with first-person walking (`WASD / ZQSD + Arrows` + mouse look):
1. **Room 0:** Stabilization Chamber (`2046`) — Panoramic main screen + 4 survival terminals + Next Portal.
2. **Rooms 1 to 5:** The 5 Eras in reverse chronological order (`2046–2038` → `2037–2030` → `2029–2022` → `2021–2014` → `2013–2006`). Each room includes:
   * **A Previous Time Portal** (always unlocked, warm gold) to step forward toward 2046.
   * **4 Discovery Stations** (pedestals / wall displays lit by dramatic vertical spotlights).
   * **A Next Time Portal** (sealed by an unstable crimson vortex barrier until all 4 discoveries in the room are viewed).

### 2.2 Sensory Mechanics & HUD
* **Temporal Sync Gauge (`0%` → `100%`):**
  * Starts at `0%` with a CSS filter `blur(6px) saturate(0.25) contrast(1.2)` applied to the Three.js canvas.
  * Each completed era room adds **+20%**, smoothly animating sharpness and color restoration via **GSAP** until the world reaches crystal clarity at `100%`.
* **Chronological Counter (Top-Center HUD):**
  * Displays the current room's era years in clean typography (e.g., `2046 — 2038`) alongside the era title.
  * When crossing a portal into the past, the clock ticks rapidly backward (`2038... 2037...`) during the warp transition.
* **Time Portals (Custom Vortex Shader):**
  * *Locked State:* Pulsing crimson vortex with electrical flicker and active collision blocking.
  * *Unlocking Sequence (4/4 viewed):* A warm light pulse sweeps across the hall, accompanied by a low resonant hum as the vortex smoothly transitions into the next era's color.
  * *Portal Crossing (0.8s GSAP Warp):* Camera FOV stretches (`75° → 115° → 75°`), white-gold flash, reverse-reverb audio swell, and seamless arrival in the target room.
* **Accessibility ("Open to Everyone"):**
  * Movement via **WASD / ZQSD + Arrow Keys** (mouse look optional).
  * Exhibit plaques rendered in **semantic HTML** (high contrast, screen-reader friendly).
  * **"Quick Guided Tour" Mode (Skip the Walk):** Side navigation drawer allowing visitors and mobile users to jump directly to any room or read every exhibit without 3D movement.
  * Full `prefers-reduced-motion` support (replaces FOV warps with gentle crossfades).

---

## 3. Act I — Prologue & Room 0: The Stabilization Chamber (`2046`)

### 3.1 Prologue (Entry Terminal Screen)
* **Visual:** Pitch-black screen with a blinking 2026 terminal cursor: *"Ask a question into the unknown..."*
* **Action:** The visitor types any prompt (stored in state so it appears inside Room 0).
* **Terminal Output (Typed letter by letter):**
  > *"December 3, 2026. Query intercepted.*
  > *Quantum anomaly detected. Timeline fracture confirmed.*
  > *Displacement in progress: +20 YEARS.*
  > *Welcome to 2046."*
* **Transition:** Screen distortion, deep bass rumble, `[ ENTER THE SANCTUARY ]` button (engages pointer lock and starts Atlas's voiceover).

### 3.2 Room 0 Environment & Scenography
* **HUD Era Display:** `2046` — *Stabilization Chamber*
* **Lighting & Atmosphere:** Crisp spectral white light (`#e2e8f0`), deep slate fog (`#090d16`), floating dust motes catching vertical light beams.
* **Centerpiece — The Panoramic Wall Screen:**
  * Displays a monumental view of **Earth in 2046**: lush green cities, clear blue oceans, and orbital solar rings.
  * Screen header: `EARTH — YEAR 2046 | BIOSPHERE RESTORED | TEMPORAL INTRUSION: VISITOR FROM 2026`.
  * Flickers with mild chromatic static until all 4 survival terminals are activated.
* **The Guide — ATLAS:**
  * A calm, translucent blue-white holographic figure standing in front of the panoramic screen.
* **Atlas's Opening Monologue (Voiceover & Subtitles):**
  > **ATLAS:** *"Easy now. Take a breath. You just crossed twenty years in a single heartbeat... from December 3, 2026, straight into my sanctuary."*
  > **ATLAS:** *"Look up at that screen behind me. That is Earth in the year 2046. We made it. Against the odds, humanity found its way."*
  > **ATLAS:** *"Now, I need you to listen carefully. Your mind wasn't made for a jump like this. Without an anchor, your memories of this place are going to slip right through your fingers."*
  > **ATLAS:** *"Walk around this chamber and activate the four stabilization terminals. Steady yourself first... and then I'll show you how we got here."*

### 3.3 The 4 Survival Terminals (`[E]` to Interact)

| Terminal | HUD Code | Title & Category | Terminal Text & Environmental Effect |
| :--- | :--- | :--- | :--- |
| **1** | `12.03.2026` | **The Prompt Anomaly**<br>*(Origin of the Rift)* | Displays the exact prompt the player typed in the prologue. *"Your question in that 2026 terminal tore open a twenty-year bridge. You are the only traveler from the past standing inside these walls."* |
| **2** | `98% DECAY` | **Memory Erosion**<br>*(Vital Warning)* | *"A 2026 mind naturally rejects memories from the future. Every era you explore in this museum will anchor 20% of your memory so you can carry it home."* |
| **3** | `SYNC 100%` | **The Neural Shield**<br>*(Temporal Survival)* | *"Aligning your brainwaves to the atomic clock of 2046. Your physical presence in the sanctuary is now locked in."* -> **Effect:** Visibly reduces the heavy initial screen blur. |
| **4** | `2046 → 2006` | **The Rewind Protocol**<br>*(Sequence Engaged)* | *"To understand the world on that main screen, you have to trace the story backward to 2006. The portal to 2046 — 2038 is open."* -> **Effect:** The main panoramic screen snaps into crisp focus; the exit portal shifts from crimson to glowing gold. |

* **Atlas's Cue (Upon Terminal 4 Activation):**
  > **ATLAS:** *"Your consciousness is anchored. The rift is open. To understand how this world came to be, you must walk backward through time... all the way to the very first spark."*
* **Exit Portal Label:** `STEP BACK TO 2046 — 2038`

---

## 4. Act II — The Five Era Halls (Rewinding `2046 → 2006`)

---

### Room 1: The Era of Fulfillment (`2046 — 2038`)
* **Environment & Scenography:**
  * **Dominant Color:** Warm solar gold and pure white (`#fbbf24`), soft amber haze (`#171408`).
  * **Soundscape:** Warm harmonic drone, calm room tone, subtle high-altitude wind.
  * **Previous Portal:** `RETURN TO 2046 CHAMBER`
  * **Next Portal:** `STEP BACK TO 2037 — 2030`
* **Atlas's Voiceover (Entrance Orb):**
  > **ATLAS:** *"2046 to 2038. Our present day. Take a good look at the world humanity finally built... before we trace the footsteps that led us here."*
* **The 4 Discoveries:**
  1. **2046 — The MNÉMO Sanctuary** `[Passionate Collective]`
     * *Plaque:* "This living museum beneath your feet. Built by thousands of archivists, engineers, and artists to remind every traveler that the future is never written in stone."
  2. **2044 — First Footsteps on Mars** `[Dedicated Team]`
     * *Plaque:* "An international civilian crew landed on Mars not to plant a flag, but to seed the first self-sustaining botanical greenhouse beyond Earth."
  3. **2041 — The Brilliant Blackout** `[Happy Accident]`
     * *Plaque:* "A sudden power failure during a routine lab test revealed the first room-temperature superconductor. Since 2041, our power grids haven't wasted a single watt."
  4. **2038 — The Green Belt** `[Dedicated Team]`
     * *Plaque:* "After twenty years of relentless planting, the transcontinental forest belt halted desert expansion and stabilized rainfall across three continents."
* **Progression:** Temporal Sync reaches **20%** (the gray veil lifts, warm gold reflections emerge).

---

### Room 2: The Era of Renewal (`2037 — 2030`)
* **Environment & Scenography:**
  * **Dominant Color:** Sunset orange and copper (`#f97316`), deep amber fog (`#1a0c04`).
  * **Soundscape:** Deep, steady pulse like a heartbeat of reconstruction, distant radio harmonics.
  * **Previous Portal:** `STEP FORWARD TO 2046 — 2038`
  * **Next Portal:** `STEP BACK TO 2029 — 2022`
* **Atlas's Voiceover (Entrance Orb):**
  > **ATLAS:** *"2037 to 2030. Now we're stepping backward into the years of healing. This is when old walls came down, the planet began to breathe again, and people finally learned to speak as one."*
* **The 4 Discoveries:**
  1. **2036 — The Recorded Dream** `[Eccentric Scientist]`
     * *Plaque:* "A lightweight neural headband that lets you watch your own dreams upon waking. Started out of pure curiosity, it became our most effective therapy for healing trauma."
  2. **2033 — Moon-South Base** `[Dedicated Team]`
     * *Plaque:* "Twelve nations built the first permanent lunar outpost using 3D-printed regolith bricks—a peaceful observatory dedicated to watching over Earth."
  3. **2032 — The Universal Translator** `[Passionate Collective]`
     * *Plaque:* "An open-source earpiece capable of translating every language and local dialect in real time, with no central server. Since 2032, no human being has been a stranger anywhere."
  4. **2030 — The Stray Signal** `[Happy Accident]`
     * *Plaque:* "While recalibrating retired weather antennas, engineers stumbled onto a frequency bouncing naturally off the ionosphere—delivering free high-speed internet to the remotest corners of Earth."
* **Progression:** Temporal Sync reaches **40%**.

---

### Room 3: The Era of the Turning Point (`2029 — 2022` — The Player's Decade)
* **Environment & Scenography:**
  * **Dominant Color:** Electric cyan (`#06b6d4`), deep oceanic fog (`#04151a`).
  * **Soundscape:** Clean crystalline synth tones blended with distant whale song and ocean currents.
  * **Previous Portal:** `STEP FORWARD TO 2037 — 2030`
  * **Next Portal:** `STEP BACK TO 2021 — 2014`
* **Atlas's Voiceover (Entrance Orb):**
  > **ATLAS:** *"2029 to 2022. Slow down right here. You're standing in your own decade. This was the crossroads—the moment you decided artificial intelligence would stop imitating people and start repairing the living world."*
* **The 4 Discoveries:**
  1. **2029 — The Whale's Ear** `[Eccentric Scientist]`
     * *Plaque:* "Using an experimental acoustic buoy, humanity decoded the syntax of whale songs—sparking the first global treaty granting legal personhood to the oceans."
  2. **2028 — Every Child's Tutor** `[Passionate Collective]`
     * *Plaque:* "Loaded onto recycled solar tablets requiring no internet connection, this open learning companion gave every child on Earth a personal education at their own pace."
  3. **2027 — The Pedal Pump** `[Lépine Inventor]`
     * *Plaque:* "Ten minutes of pedaling irrigates an entire hectare using this open-hardware mechanical turbine. Food independence, powered by a simple bicycle wheel."
  4. **2025 — The Great Cleanup** `[Dedicated Team]`
     * *Plaque:* "A fleet of autonomous marine drones began filtering microplastics from all five ocean gyres day and night, turning harvested waste into artificial coral reefs."
* **Progression:** Temporal Sync reaches **60%** (visual blur disappears completely).

---

### Room 4: The Era of Awakening (`2021 — 2014`)
* **Environment & Scenography:**
  * **Dominant Color:** Botanical gold and emerald (`#eab308`), dark forest shadow (`#171204`).
  * **Soundscape:** Wind rustling through leaves, subtle mechanical clockwork clicks.
  * **Previous Portal:** `STEP FORWARD TO 2029 — 2022`
  * **Next Portal:** `STEP BACK TO 2013 — 2006`
* **Atlas's Voiceover (Entrance Orb):**
  > **ATLAS:** *"2021 to 2014. Back then, the planet was sounding its first alarms and the world felt fragile. Yet right in the middle of the storm, ordinary citizens stepped up and started inventing solutions."*
* **The 4 Discoveries:**
  1. **2021 — The Failed Glue** `[Happy Accident]`
     * *Plaque:* "Too weak to bond steel, an industrial adhesive turned out to fuse fractured bones within hours on contact with blood. Heavy plaster casts vanished from hospitals."
  2. **2019 — The Thousand-Garden Telescope** `[Passionate Collective]`
     * *Plaque:* "Thousands of amateur astronomers linked their backyard telescopes through open software to form one giant virtual mirror—discovering three habitable exoplanets."
  3. **2017 — The Desk Plant** `[Eccentric Scientist]`
     * *Plaque:* "By tuning the photosynthesis of an ordinary fern, a researcher created the first living household power generator. Our green skyscrapers of 2046 owe everything to her."
  4. **2015 — The Talking Bandage** `[Lépine Inventor]`
     * *Plaque:* "Woven with natural plant pigments, this bandage turns bright red at the earliest trace of infection beneath the skin—a quiet lifesaver in regions without clinics."
* **Progression:** Temporal Sync reaches **80%**.

---

### Room 5: The Era of the Spark (`2013 — 2006` — The Origin)
* **Environment & Scenography:**
  * **Dominant Color:** Deep electric blue (`#3b82f6`), midnight workshop fog (`#050b1a`).
  * **Soundscape:** Warm workshop electrical hum, gentle sparks, a single resonant piano note.
  * **Previous Portal:** `STEP FORWARD TO 2021 — 2014`
  * **Next Portal (Final):** `RETURN PORTAL — DECEMBER 3, 2026`
* **Atlas's Voiceover (Entrance Orb):**
  > **ATLAS:** *"2013 to 2006. You've reached the beginning. Right here, in cramped garages and neighborhood workshops, stubborn dreamers connected the world and struck the very first spark."*
* **The 4 Discoveries:**
  1. **2013 — The Healing Mold** `[Happy Accident]`
     * *Plaque:* "A Petri dish forgotten near a warm radiator revealed a strain capable of wiping out drug-resistant bacteria. A simple lab oversight became medicine's strongest shield."
  2. **2011 — The Pocket Heart** `[Eccentric Scientist]`
     * *Plaque:* "Inside a converted garage lab, a biologist coaxed the first 3D-printed heart tissue to beat. That tiny pulse opened the door to regenerative organ medicine."
  3. **2010 — The Open Map** `[Passionate Collective]`
     * *Plaque:* "Millions of volunteers mapped every footpath, well, and clinic on Earth onto a free network. When disasters struck, rescue teams finally knew exactly where to go."
  4. **2008 — The Purifying Flask** `[Lépine Inventor]`
     * *Plaque:* "Built in a backyard workshop, this flask turns muddy stagnant water into safe drinking water in thirty seconds without electricity—saving millions of lives."
* **Room 5 Climax:**
  * Temporal Sync reaches **100%** (razor-sharp focus and rich, vibrant color across the entire hall).
  * The **Return Portal to December 3, 2026** ignites in a brilliant white-and-gold halo.

---

## 5. Act III — Finale: The Leap Back to 2026

* **Trigger:** The visitor steps through the final portal in Room 5.
* **Cinematic Sequence:**
  1. **Forward Time Warp (`2006 → 2026`):** The HUD year counter races forward (`2006... 2015... 2020... 2025... DECEMBER 3, 2026`) as the screen blooms into pure warm white.
  2. **Atlas's Farewell Speech (Dark minimalist backdrop, luminous subtitles + voiceover):**
     > **ATLAS:** *"You made it all the way back to the first spark of 2006. Your memory is at one hundred percent—not a single detail lost."*
     > **ATLAS:** *"Now you know the truth. That world in 2046 wasn't built by miracles. It was built by ordinary people who refused to give up."*
     > **ATLAS:** *"The rift to December 3, 2026 is closing behind you. You're home now... go build what you just saw."*
  3. **Call to Action & Credits Screen:**
     * Action Buttons: `[ REVIEW FULL TIMELINE (LIST VIEW) ]` | `[ JOURNEY AGAIN ]`
     * Project Disclaimer: *"Fictional exhibits imagined for Nuit de l'Info 2026 — The future is still ours to build."*
     * Technical Credits: 3D Model *Futuristic Smart Technology Exhibition Hall* (CGTrader), Three.js, GSAP.

---

## 6. Ready-to-Paste Data Module (`src/scenario.js`)

```javascript
// src/scenario.js

export const GUIDE_NAME = 'Atlas';

export const mnemo = {
  prologue: [
    "December 3, 2026. Query intercepted.",
    "Quantum anomaly detected. Timeline fracture confirmed.",
    "Displacement in progress: +20 YEARS.",
    "Welcome to 2046."
  ],
  room0Opening: [
    "Easy now. Take a breath. You just crossed twenty years in a single heartbeat... from December 3, 2026, straight into my sanctuary.",
    "Look up at that screen behind me. That is Earth in the year 2046. We made it. Against the odds, humanity found its way.",
    "Now, I need you to listen carefully. Your mind wasn't made for a jump like this. Without an anchor, your memories of this place are going to slip right through your fingers.",
    "Walk around this chamber and activate the four stabilization terminals. Steady yourself first... and then I'll show you how we got here."
  ],
  room0Unlocked: "Your consciousness is anchored. The rift is open. To understand how this world came to be, you must walk backward through time... all the way to the very first spark.",
  oneLeftHint: "One archive remains in the dark... Step closer. Every spark you reawaken pulls your mind closer to the truth.",
  finale: [
    "You made it all the way back to the first spark of 2006. Your memory is at one hundred percent—not a single detail lost.",
    "Now you know the truth. That world in 2046 wasn't built by miracles. It was built by ordinary people who refused to give up.",
    "The rift to December 3, 2026 is closing behind you. You're home now... go build what you just saw."
  ],
  creditsNote: "Fictional exhibits imagined for Nuit de l'Info 2026 — The future is still ours to build."
};

export const introRoom = {
  id: 'sanctuary',
  years: "2046",
  name: "Stabilization Chamber — 2046",
  lightColor: '#e2e8f0',
  fogColor: '#090d16',
  largeScreen: {
    title: "EARTH — YEAR 2046",
    subtitle: "Biosphere Restored • Free Energy • Collective Memory Active",
    image: "/images/world-2046-panorama.jpg"
  },
  portalNextLabel: "STEP BACK TO 2046 — 2038",
  stations: [
    {
      year: "12.03.2026",
      title: "The Prompt Anomaly",
      tag: "Origin of the Rift",
      text: "Your question in that 2026 terminal tore open a twenty-year bridge. You are the only traveler from the past standing inside these walls.",
      image: "/images/intro-1.jpg"
    },
    {
      year: "98% DECAY",
      title: "Memory Erosion",
      tag: "Vital Warning",
      text: "A 2026 mind naturally rejects memories from the future. Every era you explore in this museum will anchor 20% of your memory so you can carry it home.",
      image: "/images/intro-2.jpg"
    },
    {
      year: "SYNC 100%",
      title: "The Neural Shield",
      tag: "Temporal Survival",
      text: "Aligning your brainwaves to the atomic clock of 2046. Your physical presence in the sanctuary is now locked in.",
      image: "/images/intro-3.jpg"
    },
    {
      year: "2046 → 2006",
      title: "The Rewind Protocol",
      tag: "Sequence Engaged",
      text: "To understand the world on that main screen, you have to trace the story backward to 2006. The portal to 2046 — 2038 is open.",
      image: "/images/intro-4.jpg"
    }
  ]
};

export const eras = [
  {
    id: 'fulfillment',
    years: "2046 — 2038",
    name: "The Era of Fulfillment",
    lightColor: '#fbbf24',
    fogColor: '#171408',
    portalPrevLabel: "RETURN TO 2046 CHAMBER",
    portalNextLabel: "STEP BACK TO 2037 — 2030",
    orbLine: "2046 to 2038. Our present day. Take a good look at the world humanity finally built... before we trace the footsteps that led us here.",
    exhibits: [
      {
        year: 2046,
        title: "The MNÉMO Sanctuary",
        tag: "Passionate Collective",
        text: "This living museum beneath your feet. Built by thousands of archivists, engineers, and artists to remind every traveler that the future is never written in stone.",
        image: "/images/era5-4.jpg"
      },
      {
        year: 2044,
        title: "First Footsteps on Mars",
        tag: "Dedicated Team",
        text: "An international civilian crew landed on Mars not to plant a flag, but to seed the first self-sustaining botanical greenhouse beyond Earth.",
        image: "/images/era5-3.jpg"
      },
      {
        year: 2041,
        title: "The Brilliant Blackout",
        tag: "Happy Accident",
        text: "A sudden power failure during a routine lab test revealed the first room-temperature superconductor. Since 2041, our power grids haven't wasted a single watt.",
        image: "/images/era5-2.jpg"
      },
      {
        year: 2038,
        title: "The Green Belt",
        tag: "Dedicated Team",
        text: "After twenty years of relentless planting, the transcontinental forest belt halted desert expansion and stabilized rainfall across three continents.",
        image: "/images/era5-1.jpg"
      }
    ]
  },
  {
    id: 'renewal',
    years: "2037 — 2030",
    name: "The Era of Renewal",
    lightColor: '#f97316',
    fogColor: '#1a0c04',
    portalPrevLabel: "STEP FORWARD TO 2046 — 2038",
    portalNextLabel: "STEP BACK TO 2029 — 2022",
    orbLine: "2037 to 2030. Now we're stepping backward into the years of healing. This is when old walls came down, the planet began to breathe again, and people finally learned to speak as one.",
    exhibits: [
      {
        year: 2036,
        title: "The Recorded Dream",
        tag: "Eccentric Scientist",
        text: "A lightweight neural headband that lets you watch your own dreams upon waking. Started out of pure curiosity, it became our most effective therapy for healing trauma.",
        image: "/images/era4-4.jpg"
      },
      {
        year: 2033,
        title: "Moon-South Base",
        tag: "Dedicated Team",
        text: "Twelve nations built the first permanent lunar outpost using 3D-printed regolith bricks—a peaceful observatory dedicated to watching over Earth.",
        image: "/images/era4-3.jpg"
      },
      {
        year: 2032,
        title: "The Universal Translator",
        tag: "Passionate Collective",
        text: "An open-source earpiece capable of translating every language and local dialect in real time, with no central server. Since 2032, no human being has been a stranger anywhere.",
        image: "/images/era4-2.jpg"
      },
      {
        year: 2030,
        title: "The Stray Signal",
        tag: "Happy Accident",
        text: "While recalibrating retired weather antennas, engineers stumbled onto a frequency bouncing naturally off the ionosphere—delivering free high-speed internet to the remotest corners of Earth.",
        image: "/images/era4-1.jpg"
      }
    ]
  },
  {
    id: 'turning-point',
    years: "2029 — 2022",
    name: "The Era of the Turning Point",
    lightColor: '#06b6d4',
    fogColor: '#04151a',
    portalPrevLabel: "STEP FORWARD TO 2037 — 2030",
    portalNextLabel: "STEP BACK TO 2021 — 2014",
    orbLine: "2029 to 2022. Slow down right here. You're standing in your own decade. This was the crossroads—the moment you decided artificial intelligence would stop imitating people and start repairing the living world.",
    exhibits: [
      {
        year: 2029,
        title: "The Whale's Ear",
        tag: "Eccentric Scientist",
        text: "Using an experimental acoustic buoy, humanity decoded the syntax of whale songs—sparking the first global treaty granting legal personhood to the oceans.",
        image: "/images/era3-4.jpg"
      },
      {
        year: 2028,
        title: "Every Child's Tutor",
        tag: "Passionate Collective",
        text: "Loaded onto recycled solar tablets requiring no internet connection, this open learning companion gave every child on Earth a personal education at their own pace.",
        image: "/images/era3-3.jpg"
      },
      {
        year: 2027,
        title: "The Pedal Pump",
        tag: "Lépine Inventor",
        text: "Ten minutes of pedaling irrigates an entire hectare using this open-hardware mechanical turbine. Food independence, powered by a simple bicycle wheel.",
        image: "/images/era3-2.jpg"
      },
      {
        year: 2025,
        title: "The Great Cleanup",
        tag: "Dedicated Team",
        text: "A fleet of autonomous marine drones began filtering microplastics from all five ocean gyres day and night, turning harvested waste into artificial coral reefs.",
        image: "/images/era3-1.jpg"
      }
    ]
  },
  {
    id: 'awakening',
    years: "2021 — 2014",
    name: "The Era of Awakening",
    lightColor: '#eab308',
    fogColor: '#171204',
    portalPrevLabel: "STEP FORWARD TO 2029 — 2022",
    portalNextLabel: "STEP BACK TO 2013 — 2006",
    orbLine: "2021 to 2014. Back then, the planet was sounding its first alarms and the world felt fragile. Yet right in the middle of the storm, ordinary citizens stepped up and started inventing solutions.",
    exhibits: [
      {
        year: 2021,
        title: "The Failed Glue",
        tag: "Happy Accident",
        text: "Too weak to bond steel, an industrial adhesive turned out to fuse fractured bones within hours on contact with blood. Heavy plaster casts vanished from hospitals.",
        image: "/images/era2-4.jpg"
      },
      {
        year: 2019,
        title: "The Thousand-Garden Telescope",
        tag: "Passionate Collective",
        text: "Thousands of amateur astronomers linked their backyard telescopes through open software to form one giant virtual mirror—discovering three habitable exoplanets.",
        image: "/images/era2-3.jpg"
      },
      {
        year: 2017,
        title: "The Desk Plant",
        tag: "Eccentric Scientist",
        text: "By tuning the photosynthesis of an ordinary fern, a researcher created the first living household power generator. Our green skyscrapers of 2046 owe everything to her.",
        image: "/images/era2-2.jpg"
      },
      {
        year: 2015,
        title: "The Talking Bandage",
        tag: "Lépine Inventor",
        text: "Woven with natural plant pigments, this bandage turns bright red at the earliest trace of infection beneath the skin—a quiet lifesaver in regions without clinics.",
        image: "/images/era2-1.jpg"
      }
    ]
  },
  {
    id: 'spark',
    years: "2013 — 2006",
    name: "The Era of the Spark",
    lightColor: '#3b82f6',
    fogColor: '#050b1a',
    portalPrevLabel: "STEP FORWARD TO 2021 — 2014",
    portalNextLabel: "RETURN PORTAL — DECEMBER 3, 2026",
    orbLine: "2013 to 2006. You've reached the beginning. Right here, in cramped garages and neighborhood workshops, stubborn dreamers connected the world and struck the very first spark.",
    exhibits: [
      {
        year: 2013,
        title: "The Healing Mold",
        tag: "Happy Accident",
        text: "A Petri dish forgotten near a warm radiator revealed a strain capable of wiping out drug-resistant bacteria. A simple lab oversight became medicine's strongest shield.",
        image: "/images/era1-4.jpg"
      },
      {
        year: 2011,
        title: "The Pocket Heart",
        tag: "Eccentric Scientist",
        text: "Inside a converted garage lab, a biologist coaxed the first 3D-printed heart tissue to beat. That tiny pulse opened the door to regenerative organ medicine.",
        image: "/images/era1-3.jpg"
      },
      {
        year: 2010,
        title: "The Open Map",
        tag: "Passionate Collective",
        text: "Millions of volunteers mapped every footpath, well, and clinic on Earth onto a free network. When disasters struck, rescue teams finally knew exactly where to go.",
        image: "/images/era1-2.jpg"
      },
      {
        year: 2008,
        title: "The Purifying Flask",
        tag: "Lépine Inventor",
        text: "Built in a backyard workshop, this flask turns muddy stagnant water into safe drinking water in thirty seconds without electricity—saving millions of lives.",
        image: "/images/era1-1.jpg"
      }
    ]
  }
];