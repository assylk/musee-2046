# Nuit de l'Info 2026 — Museum of Human Achievements (2046 Edition)
**Complete Narrative, Scenographic & Technical Game Design Document (Master Script & Architecture)**

> The words in this document are generated from `src/scenario.js`, the single source of truth for the game's text. Edit the script there, then run `npm run scenario:md`.

---

## 1. Pitch & Cinematic Vision

* **Departure Date:** Thursday, December 3, 2026 — 23:59:59 UTC.
* **Arrival Time & Location:** The ASTRO Sanctuary, in the year **2046**.
* **Premise:** A 2026 terminal transmits one question — *"In twenty years, will humanity actually make it—or did we run out of time?"* — and the query tears open a quantum bridge twenty years into the future. The visitor lands inside the **Museum of Human Achievements**, a living archive framing real historical milestones (2006–2026) and speculative futures (2027–2046).
* **Dramatic Stakes (Memory Survival):** A 2026 mind can't hold memories of the future. The visitor arrives with blurred, washed-out vision; they must stabilize their consciousness in the **2046 Chamber**, then **walk backward through time (`2046 → 2006`)** across five era halls before stepping through the return rift to 2026.
* **Voice & Tone Direction (ASTRO):** Astro is the sanctuary's holographic guide. Warm, deliberate, unhurried and deeply human — written for a resonant, grounded Morgan Freeman-style voiceover. No robotic clichés.

---

## 2. Gameplay Loop & Core Mechanics

### 2.1 Spatial Architecture (6 Chained Rooms)
One exhibition hall model (`/models/hall.glb`) is cloned **6 times** along the Z-axis, with cloned materials so each hall has its own lighting, fog and wall transparency. First-person walking: `WASD / ZQSD + Arrow Keys`, optional pointer-lock mouse look, `[E]` to interact.
1. **Room 0:** Chambre de Stabilisation — 2046 — panoramic screen, ASTRO hologram, 4 survival terminals, Next Portal. **Solid, opaque walls.**
2. **Rooms 1 to 5:** The five eras in reverse order (`2046 — 2038` → `2037 — 2030` → `2029 — 2022` → `2021 — 2014` → `2013 — 2006`). Each room has:
   * **Smart-glass walls** (semi-transparent, tinted with the era colour) and the era's world outside: a real 360° photo (Poly Haven CDN) on a slowly rotating cylinder (radius 32 m, height 22 m, with sky and ground caps), an animated sky shader until it loads or if it can't, and **era-specific 3D landmarks 16–26 m outside the glass** illustrating the exhibits.
   * **A Previous Portal** (always open, warm gold) to step forward toward 2046.
   * **4 Discovery Stations** (holographic pedestals lit by vertical spotlights).
   * **A Next Portal** (sealed by an unstable crimson vortex until all 4 discoveries are viewed).

### 2.2 Sensory Mechanics & HUD
* **Vision & Temporal Sync:** The canvas starts at `blur(6px) saturate(0.25) contrast(1.2)`. Each Room 0 terminal clears **25%** of the blur; each completed era adds **+20% Temporal Sync**, restoring colour until full saturation at `100%` in Room 5.
* **Chronological Counter (top-centre HUD):** the current era years and title; it ticks rapidly between years during a portal warp.
* **Time Portals (GLSL vortex shader):** locked = pulsing crimson with collision; unlocking = light pulse and colour shift to the next era; crossing = 0.8 s FOV warp `75° → 115° → 75°` with a white-gold flash.
* **Quantum Firewall Diagnostic Console:** the Casse-Site game in a holographic iframe overlay (`?era=<room id>`), launched from Terminal 2's plaque or the HUD fast-track button; closing or completing it after launching from Terminal 2 activates the terminal (+25% clarity) and ASTRO reacts: *"Firewall cleared. Corrupted 2026 blocks purged—your vision is sharpening."*
* **Accessibility:** keyboard-only play, semantic HTML plaques, a **Quick Guided Tour** drawer to jump to any room or read all exhibits, `prefers-reduced-motion` crossfades.

---

## 3. Act I — Prologue & Room 0: The Stabilization Chamber (`2046`)

### 3.1 Prologue (2026 Terminal)
* The terminal auto-types the canonical question: *"In twenty years, will humanity actually make it—or did we run out of time?"*
* `[ TRANSMIT QUERY ]` (or Enter) sends it. Terminal output, typed letter by letter:
  > *December 3, 2026 — 23:59:59 UTC. Query intercepted.*
  > *Quantum anomaly detected. Temporal bridge opened.*
  > *Displacement in progress: +20 YEARS.*
  > *Welcome to 2046.*
* Screen distortion and a deep rumble, then `[ ENTER THE SANCTUARY ]`, the entrance flight, and the visitor's eyes open in Room 0.

### 3.2 Room 0 Environment
* **Light & fog:** `#e2e8f0` / `#090d16`; solid walls.
* **Panoramic screen:** `TERRE — ANNÉE 2046` — Biosphère restaurée • Réseau de fusion propre • Mémoire collective active.
* **ASTRO:** a standing hologram (`/models/astro.glb`, ~1.8 m, `#38bdf8` glow, opacity 0.88) in front of the screen; hovers, turns to face the visitor, and glows with his voice.
* **Opening monologue:**
  > **ASTRO:** *"Easy now. Take a breath. You just crossed twenty years in a single heartbeat... from December 3, 2026, straight into my sanctuary."*
  > **ASTRO:** *"You asked whether humanity would make it. Look up at that screen behind me. That is Earth in the year 2046. We made it."*
  > **ASTRO:** *"And that blur in your eyes? That's your 2026 mind rejecting a future it hasn't lived yet. Every terminal you activate will clear a quarter of the haze."*
  > **ASTRO:** *"Now, I need you to listen carefully. Your mind wasn't made for a jump like this. Without an anchor, your memories of this place are going to slip right through your fingers."*
  > **ASTRO:** *"Walk around this chamber and activate the four stabilization terminals. Steady yourself first... and then I'll show you how we got here."*

### 3.3 The 4 Survival Terminals (`[E]`)
| # | HUD Code | Title | Category | Text |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `12.03.2026` | **L'Anomalie de la Requête** | Origine de la faille | Requête enregistrée : « Dans vingt ans, l'humanité s'en sera-t-elle vraiment sortie — ou aurons-nous manqué de temps ? » — Transmise le 3 décembre 2026, cette seule question a ouvert un pont quantique de vingt ans jusqu'au Sanctuaire ASTRO. |
| 2 | `98% DÉGRADATION` | **Érosion de la Mémoire** | Diagnostic du Pare-feu Quantique | Des blocs de données corrompus de 2026 brouillent votre lien neuronal. Lancez le Diagnostic du Pare-feu Quantique pour briser les blocs d'interférence et ancrer 20 % de votre mémoire par époque. |
| 3 | `SYNC 100%` | **Le Bouclier Neuronal** | Survie temporelle | Alignement de vos ondes cérébrales sur l'horloge atomique de 2046. Votre présence physique dans le sanctuaire est désormais verrouillée. |
| 4 | `2046 → 2006` | **Le Protocole à Rebours** | Séquence enclenchée | Pour comprendre le monde affiché sur le grand écran, vous devez remonter l'histoire jusqu'en 2006. Le portail vers 2046 — 2038 est ouvert. |

* Each terminal clears 25% of the blur. **After the first terminal:**
  > **ASTRO:** *"Feel that? The haze is already lifting. Three more terminals, and you'll see this place clearly."*
* **When all 4 are active:**
  > **ASTRO:** *"Your consciousness is anchored. The rift is open. To understand how this world came to be, you must walk backward through time... all the way to the very first spark."*
* **Exit portal:** `REMONTER VERS 2046 — 2038`

---

## 4. Act II — The Five Era Halls (Rewinding `2046 → 2006`)

### Room 1: L'Ère de l'Accomplissement (`2046 — 2038`)
* **Colour & fog:** `#fbbf24` / `#171408` · smart-glass walls · outside: golden-hour skyline (`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/shanghai_bund.jpg`)
* **Exterior landmarks** (`fusion-solar-mars`): a golden orbital solar-collector ring arching across the sky, a distant red Mars high on the horizon, rising golden fusion-light particles.
* **Portals:** previous `RETOUR À LA CHAMBRE 2046` · next `REMONTER VERS 2037 — 2030`
* **ASTRO's orb on entry:**
  > **ASTRO:** *"2046 to 2038. Our present day. Look through the glass at the world humanity finally built... before we trace the real milestones that led us here."*
* **The 4 Discoveries:**
  1. **2046 — Le Sanctuaire ASTRO** `[Collectif open source]`
     * *Plaque:* "Cette archive vivante sous vos pieds. Bâtie par une coalition internationale d'archivistes, d'ingénieurs et d'enseignants pour qu'aucune génération n'oublie comment se construit le progrès."
  2. **2044 — Premier habitat de recherche permanent sur Mars** `[Équipage international]`
     * *Plaque:* "Fort de décennies d'éclaireurs robotiques et de lanceurs lourds réutilisables, un équipage scientifique international a établi sur Mars le premier habitat botanique en circuit fermé."
  3. **2041 — Réseau commercial de fusion nucléaire** `[Jalon de l'énergie propre]`
     * *Plaque:* "Après un demi-siècle d'avancées dans le confinement du plasma, les premières centrales à fusion commerciales ont commencé à alimenter les villes en électricité abondante et décarbonée."
  4. **2038 — La Grande Muraille Verte & le réseau solaire saharien** `[Restauration planétaire]`
     * *Plaque:* "De l'Afrique du Nord au Sahel, des millions d'hectares d'agroforesterie restaurée et de grandes centrales solaires ont stoppé la désertification et alimenté des régions entières."
* **Progression:** Temporal Sync reaches **20% (the gray veil lifts, warm gold returns)**.

### Room 2: L'Ère du Renouveau (`2037 — 2030`)
* **Colour & fog:** `#f97316` / `#1a0c04` · smart-glass walls · outside: warm dawn horizon (`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kiara_1_dawn.jpg`)
* **Exterior landmarks** (`artemis-moon-outpost`): a large Moon low on the horizon with a pulsing amber beacon at its South Pole (Artemis outpost) and two orbiting relay satellites.
* **Portals:** previous `AVANCER VERS 2046 — 2038` · next `REMONTER VERS 2029 — 2022`
* **ASTRO's orb on entry:**
  > **ASTRO:** *"2037 to 2030. Now we're stepping backward into the years of renewal—when humanity returned to the Moon, cured once-untreatable injuries, and broke down language barriers."*
* **The 4 Discoveries:**
  1. **2036 — Mobilité restaurée par interface cerveau-machine** `[Percée médicale]`
     * *Plaque:* "Des interfaces neuronales sans fil ont traduit les signaux du cortex moteur directement vers des membres robotiques et des ponts médullaires, permettant à des patients paralysés de remarcher et de ressentir le toucher."
  2. **2033 — Avant-poste Artemis au pôle Sud lunaire** `[Exploration spatiale]`
     * *Plaque:* "Grâce à la glace découverte dans des cratères plongés dans l'ombre éternelle, l'humanité a bâti sa première station de recherche lunaire permanente — un tremplin pour l'astronomie de l'espace lointain."
  3. **2032 — Traduction vocale universelle en temps réel** `[IA ouverte & linguistique]`
     * *Plaque:* "Des traducteurs neuronaux compacts et hors ligne ont préservé les dialectes régionaux tout en permettant aux habitants de tous les continents de converser naturellement dans leur langue maternelle."
  4. **2030 — Bascule mondiale vers les renouvelables** `[Action climatique]`
     * *Plaque:* "Portées par l'effondrement du coût du solaire et des batteries, les énergies renouvelables ont officiellement dépassé les fossiles comme première source d'électricité au monde."
* **Progression:** Temporal Sync reaches **40%**.

### Room 3: L'Ère de la Bascule (`2029 — 2022`)
* **Colour & fog:** `#06b6d4` / `#04151a` · smart-glass walls · outside: sunlit ocean & coast (`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/cape_hill.jpg`)
* **Exterior landmarks** (`high-seas-webb-booster`): glowing cyan marine-sanctuary buoys on the water, a coastal launch tower with a booster descending into its catch arms, a shimmering golden hexagonal mirror for James Webb.
* **Portals:** previous `AVANCER VERS 2037 — 2030` · next `REMONTER VERS 2021 — 2014`
* **ASTRO's orb on entry:**
  > **ASTRO:** *"2029 to 2022. Slow down right here. You're standing in your own decade—the crossroads where humanity protected the high seas, democratized education, and looked deeper into the cosmos than ever before."*
* **The 4 Discoveries:**
  1. **2029 — Traité mondial sur la biodiversité en haute mer** `[Protection des océans]`
     * *Plaque:* "Ratifié pour protéger trente pour cent des océans, le Traité de l'ONU sur la haute mer a créé de vastes sanctuaires marins et des corridors de pêche surveillés par satellite."
  2. **2026 — IA frugale hors ligne & mondes de mémoire vivante** `[IA frugale & inclusion numérique]`
     * *Plaque:* "Des compagnons IA légers et utilisables hors ligne, déployés sur des appareils à faibles ressources, ont préservé les récits humains à travers les langues et les régions — permettant aux voyageurs de converser directement avec des témoins de l'histoire, sans serveurs cloud ni connexion internet permanente."
  3. **2024 — Premier rattrapage d'un propulseur super-lourd réutilisable** `[Ingénierie aérospatiale]`
     * *Plaque:* "Pour la première fois de l'histoire, un propulseur orbital haut de vingt étages est revenu des confins de l'espace et a été rattrapé en vol par sa tour de lancement — réduisant drastiquement le coût d'accès à l'orbite."
  4. **2022 — Premier champ profond du télescope James Webb** `[Astrophysique]`
     * *Plaque:* "En déployant un miroir doré à 1,5 million de kilomètres de la Terre, le télescope spatial James Webb a capté la lumière infrarouge des toutes premières galaxies nées après le Big Bang."
* **Progression:** Temporal Sync reaches **60%**.

### Room 4: L'Ère de l'Éveil (`2021 — 2014`)
* **Colour & fog:** `#eab308` / `#171204` · smart-glass walls · outside: green meadow hills (`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/meadow.jpg`)
* **Exterior landmarks** (`challenge-one-biosphere`): the Challenge One CubeSat with solar wings orbiting above the hills with a pulsing beacon, and drifting botanical light motes.
* **Portals:** previous `AVANCER VERS 2029 — 2022` · next `REMONTER VERS 2013 — 2006`
* **ASTRO's orb on entry:**
  > **ASTRO:** *"2021 to 2014. Back then, the planet was sounding urgent alarms. Yet in laboratories, launchpads, and climate summits, scientists and citizens forged the tools that saved millions of lives."*
* **The 4 Discoveries:**
  1. **2021 — Satellite Challenge One & Perseverance sur Mars** `[Innovation spatiale]`
     * *Plaque:* "Tandis que le rover Perseverance de la NASA déployait le premier hélicoptère sur Mars, des ingénieurs tunisiens lançaient Challenge One — le premier satellite conçu en Tunisie, preuve que l'espace appartient à toutes les nations."
  2. **2020 — La percée des vaccins à ARNm** `[Biotechnologie]`
     * *Plaque:* "Des décennies de recherche sur l'ARN messager ont abouti à des vaccins programmables développés en un temps record, freinant une pandémie mondiale et ouvrant de nouveaux traitements contre le cancer et les maladies rares."
  3. **2016 — AlphaGo & la révolution de l'apprentissage profond** `[Intelligence artificielle]`
     * *Plaque:* "Quand un réseau de neurones a maîtrisé l'antique jeu de go par l'auto-apprentissage et l'intuition, il a lancé l'ère moderne de l'IA qui a bientôt accéléré le repliement des protéines et la découverte de médicaments."
  4. **2015 — L'Accord de Paris sur le climat** `[Diplomatie mondiale]`
     * *Plaque:* "Dans un moment historique de consensus mondial, 196 nations ont signé l'Accord de Paris, s'engageant à limiter le réchauffement climatique et à accélérer la transition vers les énergies propres."
* **Progression:** Temporal Sync reaches **80%**.

### Room 5: L'Ère de l'Étincelle (`2013 — 2006`)
* **Colour & fog:** `#3b82f6` / `#050b1a` · smart-glass walls · outside: starry night & Milky Way (`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/rogland_clear_night.jpg`)
* **Exterior landmarks** (`quantum-constellation`): a constellation network of glowing nodes and links, with pulses travelling between them — peer-to-peer networks and particle tracks at once.
* **Portals:** previous `AVANCER VERS 2021 — 2014` · next `PORTAIL DE RETOUR — 3 DÉCEMBRE 2026`
* **ASTRO's orb on entry:**
  > **ASTRO:** *"2013 to 2006. You've reached the beginning. Under this starry sky, physicists decoded the building blocks of matter and life while open digital networks put the world's knowledge in every pocket."*
* **The 4 Discoveries:**
  1. **2012 — Édition génétique CRISPR-Cas9 & boson de Higgs** `[Science fondamentale]`
     * *Plaque:* "La même année charnière, le CERN a confirmé le boson de Higgs tandis que des biochimistes dévoilaient CRISPR-Cas9 — des ciseaux moléculaires précis capables de guérir des maladies génétiques."
  2. **2011 — Civic tech ouverte & mouvements citoyens numériques** `[Voix collective]`
     * *Plaque:* "En Tunisie et partout dans le monde, des citoyens ordinaires ont utilisé la cartographie open source, le journalisme citoyen en direct et les réseaux connectés pour exiger la transparence et façonner leur propre avenir."
  3. **2008 — Cryptographie ouverte & réseaux décentralisés** `[Architecture numérique]`
     * *Plaque:* "Un livre blanc cryptographique de neuf pages a montré comment des réseaux pair-à-pair pouvaient vérifier la confiance mathématiquement, sans autorité centrale, inspirant les protocoles du web décentralisé."
  4. **2007 — Le premier smartphone & l'internet mobile** `[Humanité connectée]`
     * *Plaque:* "Réunissant écran multitouch, ordinateur de poche et accès permanent à internet, le smartphone moderne a connecté des milliards de personnes au savoir ouvert, aux cartes et les unes aux autres."
* **Progression:** Temporal Sync reaches **100% (rich, vibrant colour across the entire hall)**.

* **When 3 of 4 are viewed in a hall:**
  > **ASTRO:** *"One archive remains in the dark... Step closer. Every milestone you reawaken pulls your mind closer to the truth."*

---

## 5. Act III — Finale: The Leap Back to 2026

* **Trigger:** stepping through Room 5's return portal.
* **Forward warp:** the counter races `2006 → 2015 → 2020 → 2025 → DECEMBER 3, 2026` as the screen blooms white.
* **ASTRO's farewell** (on a dark stage, glowing with his voice):
   > **ASTRO:** *"You made it all the way back to the first spark of 2006. Your memory is at one hundred percent—not a single detail lost."*
   > **ASTRO:** *"Now you have the answer to the question you typed in 2026. That world in 2046 wasn't built by miracles. It was built by scientists, dreamers, and ordinary people who refused to give up."*
   > **ASTRO:** *"The rift to December 3, 2026 is closing behind you. You're home now... go build what you just saw."*
* **Buttons:** `[ REVIEW FULL TIMELINE (LIST VIEW) ]` | `[ JOURNEY AGAIN ]`
* **Note:** *Musée fictif présentant de vrais jalons historiques (2006–2026) et des futurs imaginés (2027–2046) pour la Nuit de l'Info 2026.*
* **Credits:** 3D model *Futuristic Smart Technology Exhibition Hall* (CGTrader), Three.js, GSAP.

---

## 6. Data Module (`src/scenario.js`)

```javascript
// src/scenario.js

export const GUIDE_NAME = 'Astro';

// The deployed "Casse-Site" game, shown in-world as the Quantum Firewall
// Diagnostic Console (Terminal 2 + the HUD button). Replace with the real
// address, or set VITE_CASSE_SITE_URL in .env.local.
// [integration] not part of the scenario text — needed by src/casseSite.js
export const CASSE_SITE = {
  url: "https://capgemini-amber.vercel.app"
};

export const astro = {
  initialPrompt: "In twenty years, will humanity actually make it—or did we run out of time?",
  prologue: [
    "December 3, 2026 — 23:59:59 UTC. Query intercepted.",
    "Quantum anomaly detected. Temporal bridge opened.",
    "Displacement in progress: +20 YEARS.",
    "Welcome to 2046."
  ],
  room0Opening: [
    "Easy now. Take a breath. You just crossed twenty years in a single heartbeat... from December 3, 2026, straight into my sanctuary.",
    "You asked whether humanity would make it. Look up at that screen behind me. That is Earth in the year 2046. We made it.",
    "And that blur in your eyes? That's your 2026 mind rejecting a future it hasn't lived yet. Every terminal you activate will clear a quarter of the haze.",
    "Now, I need you to listen carefully. Your mind wasn't made for a jump like this. Without an anchor, your memories of this place are going to slip right through your fingers.",
    "Walk around this chamber and activate the four stabilization terminals. Steady yourself first... and then I'll show you how we got here."
  ],
  room0Unlocked: "Your consciousness is anchored. The rift is open. To understand how this world came to be, you must walk backward through time... all the way to the very first spark.",
  blurLifting: "Feel that? The haze is already lifting. Three more terminals, and you'll see this place clearly.",
  oneLeftHint: "One archive remains in the dark... Step closer. Every milestone you reawaken pulls your mind closer to the truth.",
  // [integration] Astro's reaction after the Casse-Site purge (Terminal 2)
  firewallCleared: "Firewall cleared. Corrupted 2026 blocks purged—your vision is sharpening.",
  // [integration] Astro's line after closing the Frugal AI Living Worlds console (Room 3)
  frugalSynced: "Frugal neural link synchronized. Local memory archived with zero cloud overhead.",
  // [integration] Cyber Escape Challenge (Room 5, 2008 station): the warning, then the confirmation
  breachWarning: "Warning. An unauthorized intrusion, the Breach Protocol, is locking down the Return Portal to December 3, 2026. Clear its security rooms to seal the temporal bridge.",
  breachNeutralized: "Breach Protocol neutralized. Temporal bridge to December 3, 2026 secured.",
  finale: [
    "You made it all the way back to the first spark of 2006. Your memory is at one hundred percent—not a single detail lost.",
    "Now you have the answer to the question you typed in 2026. That world in 2046 wasn't built by miracles. It was built by scientists, dreamers, and ordinary people who refused to give up.",
    "The rift to December 3, 2026 is closing behind you. You're home now... go build what you just saw."
  ],
  creditsNote: "Musée fictif présentant de vrais jalons historiques (2006–2026) et des futurs imaginés (2027–2046) pour la Nuit de l'Info 2026."
};

export const introRoom = {
  id: 'sanctuary',
  years: "2046",
  name: "Chambre de Stabilisation — 2046",
  lightColor: '#e2e8f0',
  fogColor: '#090d16',
  transparentWalls: false,
  largeScreen: {
    title: "TERRE — ANNÉE 2046",
    subtitle: "Biosphère restaurée • Réseau de fusion propre • Mémoire collective active"
  },
  portalNextLabel: "REMONTER VERS 2046 — 2038",
  stations: [
    {
      year: "12.03.2026",
      title: "L'Anomalie de la Requête",
      tag: "Origine de la faille",
      text: "Requête enregistrée : « Dans vingt ans, l'humanité s'en sera-t-elle vraiment sortie — ou aurons-nous manqué de temps ? » — Transmise le 3 décembre 2026, cette seule question a ouvert un pont quantique de vingt ans jusqu'au Sanctuaire ASTRO."
    },
    {
      year: "98% DÉGRADATION",
      title: "Érosion de la Mémoire",
      tag: "Diagnostic du Pare-feu Quantique",
      text: "Des blocs de données corrompus de 2026 brouillent votre lien neuronal. Lancez le Diagnostic du Pare-feu Quantique pour briser les blocs d'interférence et ancrer 20 % de votre mémoire par époque.",
      hasCasseSiteTrigger: true
    },
    {
      year: "SYNC 100%",
      title: "Le Bouclier Neuronal",
      tag: "Survie temporelle",
      text: "Alignement de vos ondes cérébrales sur l'horloge atomique de 2046. Votre présence physique dans le sanctuaire est désormais verrouillée."
    },
    {
      year: "2046 → 2006",
      title: "Le Protocole à Rebours",
      tag: "Séquence enclenchée",
      text: "Pour comprendre le monde affiché sur le grand écran, vous devez remonter l'histoire jusqu'en 2006. Le portail vers 2046 — 2038 est ouvert."
    }
  ]
};

export const eras = [
  {
    id: 'fulfillment',
    years: "2046 — 2038",
    name: "L'Ère de l'Accomplissement",
    lightColor: '#fbbf24',
    fogColor: '#171408',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/shanghai_bund.jpg",
    exteriorLandmark: "fusion-solar-mars",
    portalPrevLabel: "RETOUR À LA CHAMBRE 2046",
    portalNextLabel: "REMONTER VERS 2037 — 2030",
    orbLine: "2046 to 2038. Our present day. Look through the glass at the world humanity finally built... before we trace the real milestones that led us here.",
    exhibits: [
      {
        year: 2046,
        title: "Le Sanctuaire ASTRO",
        tag: "Collectif open source",
        text: "Cette archive vivante sous vos pieds. Bâtie par une coalition internationale d'archivistes, d'ingénieurs et d'enseignants pour qu'aucune génération n'oublie comment se construit le progrès."
      },
      {
        year: 2044,
        title: "Premier habitat de recherche permanent sur Mars",
        tag: "Équipage international",
        text: "Fort de décennies d'éclaireurs robotiques et de lanceurs lourds réutilisables, un équipage scientifique international a établi sur Mars le premier habitat botanique en circuit fermé."
      },
      {
        year: 2041,
        title: "Réseau commercial de fusion nucléaire",
        tag: "Jalon de l'énergie propre",
        text: "Après un demi-siècle d'avancées dans le confinement du plasma, les premières centrales à fusion commerciales ont commencé à alimenter les villes en électricité abondante et décarbonée."
      },
      {
        year: 2038,
        title: "La Grande Muraille Verte & le réseau solaire saharien",
        tag: "Restauration planétaire",
        text: "De l'Afrique du Nord au Sahel, des millions d'hectares d'agroforesterie restaurée et de grandes centrales solaires ont stoppé la désertification et alimenté des régions entières."
      }
    ]
  },
  {
    id: 'renewal',
    years: "2037 — 2030",
    name: "L'Ère du Renouveau",
    lightColor: '#f97316',
    fogColor: '#1a0c04',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kiara_1_dawn.jpg",
    exteriorLandmark: "artemis-moon-outpost",
    portalPrevLabel: "AVANCER VERS 2046 — 2038",
    portalNextLabel: "REMONTER VERS 2029 — 2022",
    orbLine: "2037 to 2030. Now we're stepping backward into the years of renewal—when humanity returned to the Moon, cured once-untreatable injuries, and broke down language barriers.",
    exhibits: [
      {
        year: 2036,
        title: "Mobilité restaurée par interface cerveau-machine",
        tag: "Percée médicale",
        text: "Des interfaces neuronales sans fil ont traduit les signaux du cortex moteur directement vers des membres robotiques et des ponts médullaires, permettant à des patients paralysés de remarcher et de ressentir le toucher."
      },
      {
        year: 2033,
        title: "Avant-poste Artemis au pôle Sud lunaire",
        tag: "Exploration spatiale",
        text: "Grâce à la glace découverte dans des cratères plongés dans l'ombre éternelle, l'humanité a bâti sa première station de recherche lunaire permanente — un tremplin pour l'astronomie de l'espace lointain."
      },
      {
        year: 2032,
        title: "Traduction vocale universelle en temps réel",
        tag: "IA ouverte & linguistique",
        text: "Des traducteurs neuronaux compacts et hors ligne ont préservé les dialectes régionaux tout en permettant aux habitants de tous les continents de converser naturellement dans leur langue maternelle."
      },
      {
        year: 2030,
        title: "Bascule mondiale vers les renouvelables",
        tag: "Action climatique",
        text: "Portées par l'effondrement du coût du solaire et des batteries, les énergies renouvelables ont officiellement dépassé les fossiles comme première source d'électricité au monde."
      }
    ]
  },
  {
    id: 'turning-point',
    years: "2029 — 2022",
    name: "L'Ère de la Bascule",
    lightColor: '#06b6d4',
    fogColor: '#04151a',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/cape_hill.jpg",
    exteriorLandmark: "high-seas-webb-booster",
    portalPrevLabel: "AVANCER VERS 2037 — 2030",
    portalNextLabel: "REMONTER VERS 2021 — 2014",
    orbLine: "2029 to 2022. Slow down right here. You're standing in your own decade—the crossroads where humanity protected the high seas, democratized education, and looked deeper into the cosmos than ever before.",
    exhibits: [
      {
        year: 2029,
        title: "Traité mondial sur la biodiversité en haute mer",
        tag: "Protection des océans",
        text: "Ratifié pour protéger trente pour cent des océans, le Traité de l'ONU sur la haute mer a créé de vastes sanctuaires marins et des corridors de pêche surveillés par satellite."
      },
      {
        year: 2026,
        title: "IA frugale hors ligne & mondes de mémoire vivante",
        tag: "IA frugale & inclusion numérique",
        text: "Des compagnons IA légers et utilisables hors ligne, déployés sur des appareils à faibles ressources, ont préservé les récits humains à travers les langues et les régions — permettant aux voyageurs de converser directement avec des témoins de l'histoire, sans serveurs cloud ni connexion internet permanente.",
        // [integration] FST-UN Frugal AI Challenge 2026 — wall screen + console (src/frugalWorlds.js)
        frugalWorlds: true
      },
      {
        year: 2024,
        title: "Premier rattrapage d'un propulseur super-lourd réutilisable",
        tag: "Ingénierie aérospatiale",
        text: "Pour la première fois de l'histoire, un propulseur orbital haut de vingt étages est revenu des confins de l'espace et a été rattrapé en vol par sa tour de lancement — réduisant drastiquement le coût d'accès à l'orbite."
      },
      {
        year: 2022,
        title: "Premier champ profond du télescope James Webb",
        tag: "Astrophysique",
        text: "En déployant un miroir doré à 1,5 million de kilomètres de la Terre, le télescope spatial James Webb a capté la lumière infrarouge des toutes premières galaxies nées après le Big Bang."
      }
    ]
  },
  {
    id: 'awakening',
    years: "2021 — 2014",
    name: "L'Ère de l'Éveil",
    lightColor: '#eab308',
    fogColor: '#171204',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/meadow.jpg",
    exteriorLandmark: "challenge-one-biosphere",
    portalPrevLabel: "AVANCER VERS 2029 — 2022",
    portalNextLabel: "REMONTER VERS 2013 — 2006",
    orbLine: "2021 to 2014. Back then, the planet was sounding urgent alarms. Yet in laboratories, launchpads, and climate summits, scientists and citizens forged the tools that saved millions of lives.",
    exhibits: [
      {
        year: 2021,
        title: "Satellite Challenge One & Perseverance sur Mars",
        tag: "Innovation spatiale",
        text: "Tandis que le rover Perseverance de la NASA déployait le premier hélicoptère sur Mars, des ingénieurs tunisiens lançaient Challenge One — le premier satellite conçu en Tunisie, preuve que l'espace appartient à toutes les nations."
      },
      {
        year: 2020,
        title: "La percée des vaccins à ARNm",
        tag: "Biotechnologie",
        text: "Des décennies de recherche sur l'ARN messager ont abouti à des vaccins programmables développés en un temps record, freinant une pandémie mondiale et ouvrant de nouveaux traitements contre le cancer et les maladies rares."
      },
      {
        year: 2016,
        title: "AlphaGo & la révolution de l'apprentissage profond",
        tag: "Intelligence artificielle",
        text: "Quand un réseau de neurones a maîtrisé l'antique jeu de go par l'auto-apprentissage et l'intuition, il a lancé l'ère moderne de l'IA qui a bientôt accéléré le repliement des protéines et la découverte de médicaments."
      },
      {
        year: 2015,
        title: "L'Accord de Paris sur le climat",
        tag: "Diplomatie mondiale",
        text: "Dans un moment historique de consensus mondial, 196 nations ont signé l'Accord de Paris, s'engageant à limiter le réchauffement climatique et à accélérer la transition vers les énergies propres."
      }
    ]
  },
  {
    id: 'spark',
    years: "2013 — 2006",
    name: "L'Ère de l'Étincelle",
    lightColor: '#3b82f6',
    fogColor: '#050b1a',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/rogland_clear_night.jpg",
    exteriorLandmark: "quantum-constellation",
    portalPrevLabel: "AVANCER VERS 2021 — 2014",
    portalNextLabel: "PORTAIL DE RETOUR — 3 DÉCEMBRE 2026",
    orbLine: "2013 to 2006. You've reached the beginning. Under this starry sky, physicists decoded the building blocks of matter and life while open digital networks put the world's knowledge in every pocket.",
    exhibits: [
      {
        year: 2012,
        title: "Édition génétique CRISPR-Cas9 & boson de Higgs",
        tag: "Science fondamentale",
        text: "La même année charnière, le CERN a confirmé le boson de Higgs tandis que des biochimistes dévoilaient CRISPR-Cas9 — des ciseaux moléculaires précis capables de guérir des maladies génétiques."
      },
      {
        year: 2011,
        title: "Civic tech ouverte & mouvements citoyens numériques",
        tag: "Voix collective",
        text: "En Tunisie et partout dans le monde, des citoyens ordinaires ont utilisé la cartographie open source, le journalisme citoyen en direct et les réseaux connectés pour exiger la transparence et façonner leur propre avenir."
      },
      {
        year: 2008,
        title: "Cryptographie ouverte & réseaux décentralisés",
        tag: "Architecture numérique",
        text: "Un livre blanc cryptographique de neuf pages a montré comment des réseaux pair-à-pair pouvaient vérifier la confiance mathématiquement, sans autorité centrale, inspirant les protocoles du web décentralisé.",
        // [integration] AMAN Technologies × SupNum Cyber Escape Challenge (src/cyberEscape.js)
        cyberEscape: true
      },
      {
        year: 2007,
        title: "Le premier smartphone & l'internet mobile",
        tag: "Humanité connectée",
        text: "Réunissant écran multitouch, ordinateur de poche et accès permanent à internet, le smartphone moderne a connecté des milliards de personnes au savoir ouvert, aux cartes et les unes aux autres."
      }
    ]
  }
];

// French subtitles for Astro. The voice stays in English (the lines above);
// what's shown on screen comes from here, in the same order/structure.
export const subtitlesFr = {
  room0Opening: [
    "Doucement. Respirez. Vous venez de traverser vingt ans en un seul battement de cœur... du 3 décembre 2026 jusque dans mon sanctuaire.",
    "Vous vous demandiez si l'humanité allait s'en sortir. Levez les yeux vers l'écran derrière moi. Voici la Terre en 2046. Nous avons réussi.",
    "Et ce flou dans vos yeux ? C'est votre esprit de 2026 qui rejette un futur qu'il n'a pas encore vécu. Chaque terminal que vous activez dissipera un quart de ce voile.",
    "Maintenant, écoutez-moi bien. Votre esprit n'est pas fait pour un tel saut. Sans point d'ancrage, vos souvenirs de cet endroit vont vous filer entre les doigts.",
    "Parcourez cette chambre et activez les quatre terminaux de stabilisation. Stabilisez-vous d'abord... ensuite, je vous montrerai comment nous en sommes arrivés là."
  ],
  room0Unlocked: "Votre conscience est ancrée. La faille est ouverte. Pour comprendre comment ce monde est né, vous devez remonter le temps... jusqu'à la toute première étincelle.",
  blurLifting: "Vous le sentez ? Le voile se dissipe déjà. Encore trois terminaux, et vous verrez cet endroit clairement.",
  oneLeftHint: "Une archive reste encore dans l'ombre... Approchez-vous. Chaque étape que vous réveillez rapproche votre esprit de la vérité.",
  firewallCleared: "Pare-feu neutralisé. Les blocs corrompus de 2026 sont purgés — votre vision s'éclaircit.",
  frugalSynced: "Lien neuronal frugal synchronisé. Mémoire locale archivée, sans aucune dépendance au cloud.",
  breachWarning: "Attention. Une intrusion non autorisée, le Breach Protocol, verrouille le Portail de Retour vers le 3 décembre 2026. Franchissez ses salles de sécurité pour sceller le pont temporel.",
  breachNeutralized: "Breach Protocol neutralisé. Le pont temporel vers le 3 décembre 2026 est sécurisé.",
  finale: [
    "Vous êtes remonté jusqu'à la première étincelle de 2006. Votre mémoire est intacte à cent pour cent — pas un seul détail perdu.",
    "Vous avez maintenant la réponse à la question tapée en 2026. Ce monde de 2046 n'est pas né de miracles. Il a été bâti par des scientifiques, des rêveurs et des gens ordinaires qui ont refusé d'abandonner.",
    "La faille vers le 3 décembre 2026 se referme derrière vous. Vous êtes de retour chez vous... allez construire ce que vous venez de voir."
  ],
  orbLines: [
    "De 2046 à 2038. Notre présent. Regardez à travers la vitre le monde que l'humanité a enfin bâti... avant de remonter les vraies étapes qui nous y ont menés.",
    "De 2037 à 2030. Nous remontons maintenant les années du renouveau — quand l'humanité est retournée sur la Lune, a guéri des blessures autrefois incurables et a fait tomber les barrières de la langue.",
    "De 2029 à 2022. Ralentissez ici. Vous êtes dans votre propre décennie — le carrefour où l'humanité a protégé la haute mer, démocratisé l'éducation et regardé plus loin dans le cosmos que jamais.",
    "De 2021 à 2014. À l'époque, la planète lançait des alertes urgentes. Pourtant, dans les laboratoires, sur les pas de tir et dans les sommets pour le climat, scientifiques et citoyens ont forgé les outils qui ont sauvé des millions de vies.",
    "De 2013 à 2006. Vous voici au commencement. Sous ce ciel étoilé, des physiciens ont décodé les briques de la matière et du vivant, pendant que les réseaux numériques ouverts mettaient le savoir du monde dans chaque poche."
  ]
};
```
