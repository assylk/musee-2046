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
