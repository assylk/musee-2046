// Contenu du musée — d'après SCENARIO.md.
// Salle 0 : Chambre de Stabilisation (2046), puis 5 salles d'époques parcourues
// à rebours (2046 → 2006). Chaque salle est un clone de hall.glb.
//
// Champs :
//   years / from / to   années affichées (compteur chronologique)
//   light, fog          couleur dominante et brouillard
//   mnemo               répliques de MNÉMO à l'entrée (sous-titres + voix)
//   prevLabel/nextLabel plaques des portails
//   discoveries         4 découvertes (ou 4 bornes en salle 0). `icon` choisit
//                       l'hologramme (voir HOLOGRAMS dans exhibits.js)
//   sound               paramètres de l'ambiance sonore synthétisée (audio.js)

export const PROLOGUE_SCRIPT = [
  '3 décembre 2026 — 16h39. Requête interceptée.',
  'Anomalie quantique détectée. Rupture de la ligne temporelle.',
  'Projection en cours : +20 ANS.',
  'Bienvenue en 2046.',
];

export const ROOMS = [
  // ------------------------------------------------------------------ Salle 0
  {
    kind: 'stabilization',
    years: '2046',
    from: 2046,
    to: 2046,
    title: 'Chambre de Stabilisation',
    light: 0xe2e8f0,
    fog: { color: 0x090d16, density: 0.06 },
    prevLabel: ['SANCTUAIRE MNÉMO', '2046', 'Accès scellé'],
    nextLabel: ['PORTAIL SUIVANT', '2046 — 2038', 'Remontée vers 2046 — 2038'],
    mnemo: [
      'Alerte temporelle. Vous venez de traverser une faille depuis le 3 décembre 2026.',
      'Regardez le grand écran devant vous : voici notre monde en 2046.',
      'Mais votre esprit n’est pas préparé à ce saut. Sans stabilisation, vous allez tout oublier et être rejeté dans le vide.',
      'Activez les quatre bornes de survie autour de cette salle pour ancrer votre conscience et ouvrir le premier portail temporel.',
    ],
    sound: { notes: [55, 82.4, 110], wave: 'sine', cutoff: 600, noise: 0.05, noiseFreq: 400, pulse: 0 },
    discoveries: [
      { borne: 1, year: '03.12.2026', title: 'L’Anomalie du Prompt', tag: 'Origine de la faille',
        text: 'Votre requête dans le terminal de 2026 a ouvert une brèche quantique de vingt ans. Vous êtes le seul voyageur temporel détecté dans le sanctuaire.' },
      { borne: 2, year: '98% PERTE', title: 'Érosion de la Mémoire', tag: 'Alerte vitale',
        text: 'Votre cerveau de 2026 rejette les souvenirs du futur. Chaque époque explorée dans le musée restaurera 20% de votre ancrage mémoriel.' },
      { borne: 3, year: 'SYNC 100%', title: 'Le Bouclier Neural', tag: 'Survie temporelle', effect: 'shield',
        text: 'Calibrage de votre fréquence cérébrale sur l’horloge atomique de 2046. Votre présence physique dans le sanctuaire est désormais stabilisée.' },
      { borne: 4, year: '2046 → 2006', title: 'Le Protocole à Rebours', tag: 'Séquence lancée', effect: 'protocol',
        text: 'Pour comprendre le monde affiché sur le grand écran, vous devez remonter le fil du temps jusqu’en 2006. Le portail vers 2046 — 2038 est ouvert.' },
    ],
  },

  // ------------------------------------------------------------------ Salle 1
  {
    kind: 'era',
    years: '2046 — 2038',
    from: 2046,
    to: 2038,
    title: 'L’Ère de l’Accomplissement',
    light: 0xfbbf24,
    fog: { color: 0x171408, density: 0.045 },
    prevLabel: ['PORTAIL PRÉCÉDENT', '2046', 'Retour Chambre 2046'],
    nextLabel: ['PORTAIL SUIVANT', '2037 — 2030', 'Remontée vers 2037 — 2030'],
    mnemo: ['2046 à 2038. Notre présent. Contemplez le sommet atteint par l’Humanité avant que nous ne remontions à sa source.'],
    sound: { notes: [130.8, 196, 261.6, 329.6], wave: 'sine', cutoff: 1800, noise: 0.03, noiseFreq: 2400, pulse: 0 },
    discoveries: [
      { year: '2046', title: 'Le Sanctuaire MNÉMO', tag: 'Collectif passionné', icon: 'dome',
        text: 'Ce musée vivant que vous foulez aujourd’hui. Bâti par des milliers d’archivistes et d’artistes pour prouver à chaque voyageur que le futur n’est jamais écrit d’avance.' },
      { year: '2044', title: 'Le Premier Pas sur Mars', tag: 'Équipe engagée', icon: 'planet',
        text: 'Une mission civile internationale a foulé le sol martien non pour planter un drapeau, mais pour y semer la première serre botanique interplanétaire autonome.' },
      { year: '2041', title: 'La Panne géniale', tag: 'Hasard heureux', icon: 'bolt',
        text: 'Une coupure électrique lors d’un test de laboratoire a révélé le premier supraconducteur à température ambiante. Depuis 2041, nos réseaux transportent l’énergie sans la moindre perte.' },
      { year: '2038', title: 'La Ceinture verte', tag: 'Équipe engagée', icon: 'tree',
        text: 'Après vingt ans de plantation continue, la grande forêt transcontinentale a stoppé l’avancée des déserts et stabilisé les climats sur trois continents.' },
    ],
  },

  // ------------------------------------------------------------------ Salle 2
  {
    kind: 'era',
    years: '2037 — 2030',
    from: 2037,
    to: 2030,
    title: 'L’Ère de la Renaissance',
    light: 0xf97316,
    fog: { color: 0x1a0c04, density: 0.05 },
    prevLabel: ['PORTAIL PRÉCÉDENT', '2046 — 2038', 'Avancer vers 2046 — 2038'],
    nextLabel: ['PORTAIL SUIVANT', '2029 — 2022', 'Remontée vers 2029 — 2022'],
    mnemo: ['2037 à 2030. Nous remontons le fil : voici comment les murs sont tombés, comment la Terre a cicatrisé et comment l’humanité a appris à parler d’une seule voix.'],
    sound: { notes: [65.4, 98, 130.8], wave: 'triangle', cutoff: 700, noise: 0.04, noiseFreq: 1200, pulse: 1.1 },
    discoveries: [
      { year: '2036', title: 'Le Rêve enregistré', tag: 'Savant un peu fou', icon: 'brain',
        text: 'Un bandeau neuronal léger permettant de revoir ses propres rêves au réveil. D’abord une curiosité poétique, il est devenu l’outil majeur des thérapies contre les traumatismes.' },
      { year: '2033', title: 'La Base Lune-Sud', tag: 'Équipe engagée', icon: 'moon',
        text: 'Douze nations ont érigé le premier avant-poste lunaire permanent en briques de régolithe imprimées sur place. Un observatoire de paix tourné vers les étoiles.' },
      { year: '2032', title: 'Le Traducteur universel', tag: 'Collectif passionné', icon: 'wave',
        text: 'Une oreillette open-source capable de traduire instantanément chaque langue et dialecte, sans serveur central. Depuis 2032, plus personne n’est étranger nulle part.' },
      { year: '2030', title: 'Le Signal égaré', tag: 'Hasard heureux', icon: 'signal',
        text: 'En recalibrant d’anciennes antennes météo, des ingénieurs ont découvert une onde rebondissant sur l’ionosphère — offrant un accès internet haut débit gratuit aux zones les plus reculées.' },
    ],
  },

  // ------------------------------------------------------------------ Salle 3
  {
    kind: 'era',
    years: '2029 — 2022',
    from: 2029,
    to: 2022,
    title: 'L’Ère de la Bascule',
    subtitle: 'L’Époque du Joueur',
    light: 0x06b6d4,
    fog: { color: 0x04151a, density: 0.05 },
    prevLabel: ['PORTAIL PRÉCÉDENT', '2037 — 2030', 'Avancer vers 2037 — 2030'],
    nextLabel: ['PORTAIL SUIVANT', '2021 — 2014', 'Remontée vers 2021 — 2014'],
    mnemo: ['2029 à 2022. Votre décennie. L’instant décisif où vous avez choisi que l’intelligence artificielle cesserait d’imiter pour commencer à réparer.'],
    sound: { notes: [220, 329.6, 440, 659.3], wave: 'sine', cutoff: 3000, noise: 0.06, noiseFreq: 300, pulse: 0 },
    discoveries: [
      { year: '2029', title: 'L’Oreille des baleines', tag: 'Savant un peu fou', icon: 'whale',
        text: 'Grâce à une bouée acoustique expérimentale, l’Humanité a décodé la syntaxe des chants de cétacés — déclenchant le premier traité mondial accordant des droits juridiques aux océans.' },
      { year: '2028', title: 'Le Tuteur de chaque enfant', tag: 'Collectif passionné', icon: 'tablet',
        text: 'Déployé sur des tablettes solaires recyclées sans connexion requise, ce compagnon d’apprentissage libre a offert une éducation d’excellence à chaque enfant sur Terre.' },
      { year: '2027', title: 'Le Vélo-pompe', tag: 'Concours Lépine', icon: 'bike',
        text: 'Dix minutes de pédalage suffisent à irriguer un hectare entier grâce à cette turbine mécanique libre de droits. L’autosuffisance alimentaire à portée de roue.' },
      { year: '2025', title: 'Le Grand Nettoyage', tag: 'Équipe engagée', icon: 'drone',
        text: 'Une armada de drones marins autonomes a commencé à filtrer les océans jour et nuit, transformant les plastiques récoltés en récifs coralliens artificiels.' },
    ],
  },

  // ------------------------------------------------------------------ Salle 4
  {
    kind: 'era',
    years: '2021 — 2014',
    from: 2021,
    to: 2014,
    title: 'L’Ère du Sursaut',
    light: 0xeab308,
    fog: { color: 0x171204, density: 0.05 },
    prevLabel: ['PORTAIL PRÉCÉDENT', '2029 — 2022', 'Avancer vers 2029 — 2022'],
    nextLabel: ['PORTAIL SUIVANT', '2013 — 2006', 'Remontée vers 2013 — 2006'],
    mnemo: ['2021 à 2014. La planète lançait ses premières alertes, les sociétés vacillaient, mais l’ingéniosité citoyenne a pris le relais.'],
    sound: { notes: [98, 146.8, 196], wave: 'triangle', cutoff: 900, noise: 0.08, noiseFreq: 800, pulse: 0 },
    discoveries: [
      { year: '2021', title: 'La Colle ratée', tag: 'Hasard heureux', icon: 'bone',
        text: 'Trop faible pour souder l’acier, cet adhésif industriel s’est révélé capable de ressouder les fractures osseuses au contact du sang. Les plâtres rigides ont disparu des hôpitaux.' },
      { year: '2019', title: 'Le Télescope des mille jardins', tag: 'Collectif passionné', icon: 'mirror',
        text: 'Des milliers d’astronomes amateurs ont synchronisé leurs télescopes personnels par logiciel pour former un miroir virtuel géant — découvrant trois exoplanètes habitables.' },
      { year: '2017', title: 'La Plante de bureau', tag: 'Savant un peu fou', icon: 'leaf',
        text: 'En amplifiant la photosynthèse d’une fougère commune, une chercheuse a créé le premier générateur végétal domestique. Nos immeubles vivants de 2046 lui doivent tout.' },
      { year: '2015', title: 'Le Pansement qui parle', tag: 'Concours Lépine', icon: 'band',
        text: 'Tissé avec des pigments naturels, ce bandage vire au rouge vif au moindre signe d’infection invisible sous la peau. Une révolution silencieuse dans les déserts médicaux.' },
    ],
  },

  // ------------------------------------------------------------------ Salle 5
  {
    kind: 'era',
    years: '2013 — 2006',
    from: 2013,
    to: 2006,
    title: 'L’Ère de l’Étincelle',
    subtitle: 'L’Origine',
    light: 0x3b82f6,
    fog: { color: 0x050b1a, density: 0.05 },
    prevLabel: ['PORTAIL PRÉCÉDENT', '2021 — 2014', 'Avancer vers 2021 — 2014'],
    nextLabel: ['PORTAIL DE RETOUR', '03.12.2026', 'Retour au 3 décembre 2026'],
    mnemo: ['2013 à 2006. La source. Là où des pionniers connectés, dans des garages et des ateliers de quartier, ont allumé la toute première étincelle.'],
    sound: { notes: [110, 164.8, 220, 523.3], wave: 'sawtooth', cutoff: 500, noise: 0.05, noiseFreq: 3000, pulse: 0 },
    discoveries: [
      { year: '2013', title: 'Le Moisi guérisseur', tag: 'Hasard heureux', icon: 'petri',
        text: 'Une boîte de Petri oubliée près d’un radiateur a révélé une souche capable de neutraliser les bactéries résistantes. Une erreur de laboratoire devenue l’arme la plus précieuse des hôpitaux.' },
      { year: '2011', title: 'Le Cœur de poche', tag: 'Savant un peu fou', icon: 'heart',
        text: 'Dans un garage transformé en laboratoire, un biologiste a fait battre le premier tissu cardiaque imprimé en 3D. Ce battement minuscule a ouvert l’ère de la médecine régénérative.' },
      { year: '2010', title: 'La Carte ouverte', tag: 'Collectif passionné', icon: 'map',
        text: 'Des millions d’anonymes ont tracé chaque route, chaque puits et chaque refuge de la Terre sur une carte libre. Le jour où les catastrophes ont frappé, le monde savait enfin où secourir.' },
      { year: '2008', title: 'La Gourde purificatrice', tag: 'Concours Lépine', icon: 'bottle',
        text: 'Née dans un atelier de fortune, elle transforme n’importe quelle eau boueuse en source pure en trente secondes, sans électricité. Un objet minuscule qui a sauvé des millions de vies.' },
    ],
  },
];

export const FINALE_LINES = [
  'Vous avez remonté le fil jusqu’à la première étincelle de 2006. Votre mémoire est intacte à 100%.',
  'Vous savez désormais comment l’Humanité a tenu sa promesse jusqu’en 2046.',
  'Le portail de retour vers le 3 décembre 2026 est refermé. Ce futur n’attend plus que vous.',
];
