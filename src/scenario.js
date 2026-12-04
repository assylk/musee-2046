// src/scenario.js

export const GUIDE_NAME = 'Astro';

// The deployed "Casse-Site" game, shown in-world as the Quantum Firewall
// Diagnostic Console (Terminal 2 + the HUD button). Replace with the real
// address, or set VITE_CASSE_SITE_URL in .env.local.
// [integration] not part of the scenario text — needed by src/casseSite.js
export const CASSE_SITE = {
  url: "https://YOUR-CASSE-SITE-URL.vercel.app"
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
    "Now, I need you to listen carefully. Your mind wasn't made for a jump like this. Without an anchor, your memories of this place are going to slip right through your fingers.",
    "Walk around this chamber and activate the four stabilization terminals. Steady yourself first... and then I'll show you how we got here."
  ],
  room0Unlocked: "Your consciousness is anchored. The rift is open. To understand how this world came to be, you must walk backward through time... all the way to the very first spark.",
  oneLeftHint: "One archive remains in the dark... Step closer. Every milestone you reawaken pulls your mind closer to the truth.",
  // [integration] Astro's reaction after the Casse-Site purge (Terminal 2)
  firewallCleared: "Firewall cleared. Corrupted 2026 blocks purged—your vision is sharpening.",
  finale: [
    "You made it all the way back to the first spark of 2006. Your memory is at one hundred percent—not a single detail lost.",
    "Now you have the answer to the question you typed in 2026. That world in 2046 wasn't built by miracles. It was built by scientists, dreamers, and ordinary people who refused to give up.",
    "The rift to December 3, 2026 is closing behind you. You're home now... go build what you just saw."
  ],
  creditsNote: "Fictional museum framing real historical milestones (2006–2026) and speculative futures (2027–2046) for Nuit de l'Info 2026."
};

export const introRoom = {
  id: 'sanctuary',
  years: "2046",
  name: "Stabilization Chamber — 2046",
  lightColor: '#e2e8f0',
  fogColor: '#090d16',
  transparentWalls: false,
  largeScreen: {
    title: "EARTH — YEAR 2046",
    subtitle: "Biosphere Restored • Clean Fusion Grid • Collective Memory Active"
  },
  portalNextLabel: "STEP BACK TO 2046 — 2038",
  stations: [
    {
      year: "12.03.2026",
      title: "The Prompt Anomaly",
      tag: "Origin of the Rift",
      text: "Logged Query: \"In twenty years, will humanity actually make it—or did we run out of time?\" — Transmitted on December 3, 2026, this single question tore open a twenty-year quantum bridge into the ASTRO Sanctuary."
    },
    {
      year: "98% DECAY",
      title: "Memory Erosion",
      tag: "Quantum Firewall Diagnostic",
      text: "Corrupted 2026 data blocks are jamming your neural link. Launch the Quantum Firewall Diagnostic to shatter the interference blocks and anchor 20% of your memory per era.",
      hasCasseSiteTrigger: true
    },
    {
      year: "SYNC 100%",
      title: "The Neural Shield",
      tag: "Temporal Survival",
      text: "Aligning your brainwaves to the atomic clock of 2046. Your physical presence in the sanctuary is now locked in."
    },
    {
      year: "2046 → 2006",
      title: "The Rewind Protocol",
      tag: "Sequence Engaged",
      text: "To understand the world on that main screen, you have to trace the story backward to 2006. The portal to 2046 — 2038 is open."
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
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/shanghai_bund.jpg",
    exteriorLandmark: "fusion-solar-mars",
    portalPrevLabel: "RETURN TO 2046 CHAMBER",
    portalNextLabel: "STEP BACK TO 2037 — 2030",
    orbLine: "2046 to 2038. Our present day. Look through the glass at the world humanity finally built... before we trace the real milestones that led us here.",
    exhibits: [
      {
        year: 2046,
        title: "The ASTRO Sanctuary",
        tag: "Open-Source Collective",
        text: "This living archive beneath your feet. Built by an international coalition of archivists, engineers, and educators so no generation ever forgets how progress is made."
      },
      {
        year: 2044,
        title: "First Permanent Mars Research Habitat",
        tag: "International Crew",
        text: "Building on decades of robotic scouts and reusable heavy rockets, an international science crew established the first closed-loop botanical habitat on Mars."
      },
      {
        year: 2041,
        title: "Commercial Nuclear Fusion Grid",
        tag: "Clean Energy Milestone",
        text: "After half a century of plasma containment breakthroughs, the first commercial fusion plants began feeding abundant, zero-carbon electricity directly into city grids."
      },
      {
        year: 2038,
        title: "The Great Green Wall & Saharan Solar Grid",
        tag: "Planetary Restoration",
        text: "Spanning across North Africa and the Sahel, millions of hectares of restored agroforestry and utility-scale solar farms halted desertification and powered entire regions."
      }
    ]
  },
  {
    id: 'renewal',
    years: "2037 — 2030",
    name: "The Era of Renewal",
    lightColor: '#f97316',
    fogColor: '#1a0c04',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kiara_1_dawn.jpg",
    exteriorLandmark: "artemis-moon-outpost",
    portalPrevLabel: "STEP FORWARD TO 2046 — 2038",
    portalNextLabel: "STEP BACK TO 2029 — 2022",
    orbLine: "2037 to 2030. Now we're stepping backward into the years of renewal—when humanity returned to the Moon, cured once-untreatable injuries, and broke down language barriers.",
    exhibits: [
      {
        year: 2036,
        title: "Neural Brain-Computer Mobility Restoration",
        tag: "Medical Breakthrough",
        text: "Wireless neural interfaces decoded motor-cortex signals directly into robotic limbs and spinal bridges, allowing paralyzed patients to walk and feel touch again."
      },
      {
        year: 2033,
        title: "Artemis Lunar South Pole Outpost",
        tag: "Space Exploration",
        text: "Using ice deposits discovered inside permanently shadowed craters, humanity built its first continuous lunar research station—a stepping stone for deep-space astronomy."
      },
      {
        year: 2032,
        title: "Real-Time Universal Speech Translation",
        tag: "Open AI & Linguistics",
        text: "Compact, offline neural translators preserved regional dialects while letting people across every continent converse naturally in their native tongues."
      },
      {
        year: 2030,
        title: "Global Renewable Energy Tipping Point",
        tag: "Climate Action",
        text: "Driven by plummeting solar and battery storage costs, clean renewables officially overtook fossil fuels as the world's primary source of electricity."
      }
    ]
  },
  {
    id: 'turning-point',
    years: "2029 — 2022",
    name: "The Era of the Turning Point",
    lightColor: '#06b6d4',
    fogColor: '#04151a',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/cape_hill.jpg",
    exteriorLandmark: "high-seas-webb-booster",
    portalPrevLabel: "STEP FORWARD TO 2037 — 2030",
    portalNextLabel: "STEP BACK TO 2021 — 2014",
    orbLine: "2029 to 2022. Slow down right here. You're standing in your own decade—the crossroads where humanity protected the high seas, democratized education, and looked deeper into the cosmos than ever before.",
    exhibits: [
      {
        year: 2029,
        title: "Global High Seas Biodiversity Treaty",
        tag: "Ocean Stewardship",
        text: "Ratified to protect thirty percent of the world's oceans, the UN High Seas Treaty established vast marine sanctuaries and satellite-monitored fishing corridors."
      },
      {
        year: 2026,
        title: "Open-Source AI Tutors in Rural Classrooms",
        tag: "Education for All",
        text: "Lightweight, offline-capable educational AI models deployed onto low-cost solar devices gave students in underserved regions personalized tutoring in math, coding, and science."
      },
      {
        year: 2024,
        title: "First Reusable Super-Heavy Booster Catch",
        tag: "Aerospace Engineering",
        text: "For the first time in history, a twenty-story orbital rocket booster returned from the edge of space and was caught mid-air by its launch tower—slashing the cost of reaching orbit."
      },
      {
        year: 2022,
        title: "James Webb Space Telescope First Deep Field",
        tag: "Astrophysics",
        text: "Unfolding a gold-plated mirror 1.5 million kilometers from Earth, the James Webb Space Telescope captured infrared light from the earliest galaxies formed after the Big Bang."
      }
    ]
  },
  {
    id: 'awakening',
    years: "2021 — 2014",
    name: "The Era of Awakening",
    lightColor: '#eab308',
    fogColor: '#171204',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/meadow.jpg",
    exteriorLandmark: "challenge-one-biosphere",
    portalPrevLabel: "STEP FORWARD TO 2029 — 2022",
    portalNextLabel: "STEP BACK TO 2013 — 2006",
    orbLine: "2021 to 2014. Back then, the planet was sounding urgent alarms. Yet in laboratories, launchpads, and climate summits, scientists and citizens forged the tools that saved millions of lives.",
    exhibits: [
      {
        year: 2021,
        title: "Challenge One Satellite & Mars Perseverance",
        tag: "Space Innovation",
        text: "While NASA's Perseverance rover deployed the first helicopter on Mars, Tunisian engineers launched Challenge One—Tunisia's first domestically built satellite, proving space belongs to every nation."
      },
      {
        year: 2020,
        title: "mRNA Vaccine Breakthrough",
        tag: "Biotechnology",
        text: "Decades of messenger-RNA research culminated in programmable vaccines developed in record time, halting a global pandemic and opening new treatments for cancer and rare diseases."
      },
      {
        year: 2016,
        title: "AlphaGo & The Deep Learning Revolution",
        tag: "Artificial Intelligence",
        text: "When a neural network mastered the ancient game of Go through self-play and intuition, it ignited the modern AI era that soon accelerated protein folding and drug discovery."
      },
      {
        year: 2015,
        title: "The Paris Climate Agreement",
        tag: "Global Diplomacy",
        text: "In a historic moment of global consensus, 196 nations signed the Paris Agreement, committing to limit global warming and accelerate the clean-energy transition."
      }
    ]
  },
  {
    id: 'spark',
    years: "2013 — 2006",
    name: "The Era of the Spark",
    lightColor: '#3b82f6',
    fogColor: '#050b1a',
    transparentWalls: true,
    outsidePanorama: "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/rogland_clear_night.jpg",
    exteriorLandmark: "quantum-constellation",
    portalPrevLabel: "STEP FORWARD TO 2021 — 2014",
    portalNextLabel: "RETURN PORTAL — DECEMBER 3, 2026",
    orbLine: "2013 to 2006. You've reached the beginning. Under this starry sky, physicists decoded the building blocks of matter and life while open digital networks put the world's knowledge in every pocket.",
    exhibits: [
      {
        year: 2012,
        title: "CRISPR-Cas9 Gene Editing & Higgs Boson",
        tag: "Fundamental Science",
        text: "In the same landmark year, CERN confirmed the Higgs boson particle while biochemists unveiled CRISPR-Cas9—a precise molecular scissor capable of curing genetic diseases."
      },
      {
        year: 2011,
        title: "Open Civic Tech & Citizen Digital Movements",
        tag: "Collective Voice",
        text: "Across Tunisia and around the globe, ordinary citizens used open-source mapping, live citizen journalism, and connected networks to demand transparency and shape their own future."
      },
      {
        year: 2008,
        title: "Open Cryptography & Decentralized Networks",
        tag: "Digital Architecture",
        text: "A nine-page cryptographic whitepaper demonstrated how peer-to-peer networks could verify trust mathematically without a central authority, inspiring decentralized web protocols."
      },
      {
        year: 2007,
        title: "The First Smartphone & Mobile Internet",
        tag: "Connected Humanity",
        text: "Combining a multi-touch screen, pocket computer, and constant internet access, the modern smartphone connected billions of people to open knowledge, maps, and each other."
      }
    ]
  }
];
