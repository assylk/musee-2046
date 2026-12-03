// src/scenario.js

// The guide's name, shown on subtitles and the finale. (The museum itself is
// the MNÉMO Sanctuary.)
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
