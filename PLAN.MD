# Nuit de l'Info 2026 – Musée des réussites de l'Humanité

*Plan de projet : sujet, décisions, solution technique et étapes à suivre*

---

## 1. Le sujet

**Événement** : Nuit de l'Info 2026, 20ème édition, du **jeudi 3 décembre à 16h39** au **vendredi 4 décembre à 8h01** (soit environ 15 h 20 de travail). Site officiel : nuitdelinfo.com.

**Scénario** : en saisissant n'importe quoi dans le prompt d'une obscure IA, les participants se sont retrouvés projetés vingt ans dans le futur (2046). Ils y ont découvert les innovations, inventions et découvertes géniales de l'époque. De retour en 2026, leurs souvenirs s'effacent vite.

**Mission** : créer **le musée des réussites de l'Humanité**.

- Que s'est-il passé entre **2006 et 2046** ? Quelles inventions, découvertes et innovations (savants un peu fous, inventeurs, collectifs, équipes engagées, hasards heureux) méritent d'être exposées ?
- Le musée doit être **ouvert à toutes et tous, accessible au plus grand nombre**, pour transmettre, inspirer et donner envie de construire l'avenir.
- Format libre : visites guidées, salles thématiques, collections insolites, expositions permanentes ou éphémères.

Le texte annonce trois sujets cette année (deux anciens et un nouveau). Celui-ci est le sujet nouveau.

---

## 2. Notre ambition

Faire un **site web immersif et impressionnant**, avec une animation présente du début à la fin, en utilisant **Three.js et GSAP** (ou équivalent). L'objectif est de se démarquer visuellement pour gagner.

Notre équipe **n'a aucune connaissance de Blender**. Le plan doit donc fonctionner sans modélisation 3D manuelle.

---

## 3. Historique des décisions (résumé de la conversation)

| Étape | Ce qui a été exploré | Décision |
| --- | --- | --- |
| 1 | Repos Three.js + GSAP + scroll (dead-star, démos Codrops « Cinematic 3D Scroll », portfolios) | **dead-star** jugé trop simple visuellement |
| 2 | Pistes plus ambitieuses : tutoriel Codrops « caméra Blender + GSAP », stack Next.js + R3F + GSAP + Lenis (minipuft/portfolio) | Écartées : demandent Blender ou une stack plus lourde |
| 3 | **codrops-fan-museum** (musée 3D Three.js + Blender + GSAP) | Choisi au départ comme base d'inspiration |
| 4 | Blender MCP (piloter Blender depuis Claude Desktop) | Possible mais **optionnel**, voir section 8 |
| 5 | Recherche d'un modèle de hall futuriste gratuit et plus facile à modifier | Choix d'un modèle **CGTrader gratuit** : « Futuristic Smart Technology Exhibition Hall » |
| 6 | Comment modifier lumière et matériaux sans Blender | **Tout se fait dans le code Three.js** (clonage du hall, matériaux et lumières par salle) |

**Point de vigilance sur le calendrier** : l'événement commence **le 3 décembre à 16h39**, donc le jour même de ce document, et non « demain » comme écrit par erreur plus tôt dans la conversation.

---

## 4. Solution retenue

### 4.1 Principe

Un site où l'on **traverse un musée futuriste en 3D**, salle après salle, avec une caméra pilotée par le **scroll** (rail de caméra animé par GSAP). Chaque salle = un thème de 2006 → 2046.

### 4.2 Pourquoi cette approche

- **Aucun Blender nécessaire** : un seul modèle de hall est chargé puis **cloné dans le code** pour faire plusieurs salles.
- Chaque clone reçoit **sa propre ambiance** (couleur de lumière, matériaux, contenu des écrans).
- Le hall est petit : ce n'est pas un problème, car on ne montre qu'une salle à la fois et on enchaîne avec une transition (portail, fondu en shader, avance de caméra).
- Une caméra sur rail est **bien plus sûre à terminer** en une nuit qu'une navigation libre avec collisions.

### 4.3 Stack technique

- **Three.js** (rendu 3D, `GLTFLoader`)
- **GSAP + ScrollTrigger** (animations liées au scroll, timeline de caméra)
- **Lenis** (scroll fluide, optionnel)
- **Vite** (serveur de développement et build)
- Hébergement : Vercel ou Netlify (déploiement **avant 6h**)
- Optionnel : **lil-gui** pour régler couleurs et intensités en direct

### 4.4 Le modèle de hall

**Futuristic Smart Technology Exhibition Hall (Free 3D model)** sur CGTrader, indiqué « Free for personal and commercial use », licence Royalty Free (no AI). Les écrans noirs au mur du modèle serviront de **cartels / écrans d'exposition**.

**À vérifier avant de s'engager** : les formats de fichier proposés (idéalement `.glb` / `.gltf`), le nombre de polygones et que le modèle se charge correctement dans Three.js.

---

## 5. Concept du musée

**Accueil** : écran « Bienvenue au musée des réussites de l'Humanité », avec une transition d'arrivée depuis 2046 (portail ou distorsion visuelle, en référence au prompt de l'IA).

**4 à 5 salles thématiques** (à adapter) :

1. Santé et médecine
2. Énergie et climat
3. Espace et exploration
4. Intelligence artificielle et numérique
5. Vie en société et culture

**Chaque pièce exposée** contient : une année (entre 2006 et 2046), un titre, deux lignes d'histoire et une image ou un objet 3D simple. Les inventions sont **fictives** et imaginées par l'équipe, ce qui est dans l'esprit du sujet.

**Sortie** : un message final qui invite à construire cet avenir, comme le demande le sujet.

**Idée différenciante (si le temps le permet)** : un **conservateur IA**, guide du musée qui répond aux questions sur les inventions. C'est cohérent avec l'histoire (l'IA de 2046) et peu d'équipes le feront.

---

## 6. Répartition des rôles proposée

| Rôle | Mission |
| --- | --- |
| **Dev 3D / front** | Charger le hall, le cloner, régler matériaux et lumières, caméra sur rail, transitions GSAP |
| **Dev interface** | Écran d'accueil, cartels et fiches, navigation, adaptation mobile |
| **Contenu** | Rédiger les salles, les inventions et les textes des cartels |
| **Design** | Identité visuelle, palette par salle, typographie, images et textures des écrans |
| **Bonus** | Conservateur IA, ambiance sonore, déploiement et tests |

Si l'équipe est plus petite, une même personne cumule contenu et design, et une autre cumule 3D et interface.

---

## 7. Plan chronologique de la nuit

**Avant 16h39 (préparation)**

- [ ] Télécharger le modèle de hall et vérifier ses formats.
- [ ] Cloner et lancer le repo `codrops-fan-museum` en local pour s'en inspirer (et lire le tutoriel Codrops).
- [ ] Lire le règlement de la Nuit de l'Info sur la réutilisation de code existant et de ressources externes.
- [ ] Lire la licence du modèle (icône « i » sur CGTrader).
- [ ] Créer le dépôt Git partagé et le projet Vite.

**16h39 – 19h : socle**

- [ ] Projet Vite + Three.js + GSAP qui tourne chez tous les membres.
- [ ] Le hall se charge et s'affiche, avec la liste des noms de meshes lue dans la console.
- [ ] Une première salle avec lumière, brouillard et caméra qui avance.
- [ ] Contenu des salles et inventions écrit (en parallèle, par l'équipe contenu).

**19h – 1h : cœur du musée**

- [ ] Clonage du hall en 4 à 5 salles, avec matériaux et lumières propres à chacune.
- [ ] Écrans remplacés par les textures de contenu (image, canvas texte ou vidéo).
- [ ] Caméra pilotée par le scroll avec GSAP ScrollTrigger, de salle en salle.
- [ ] Écran d'accueil et transition d'entrée.

**1h – 4h : finitions et wow**

- [ ] Transitions entre salles (portail ou fondu en shader).
- [ ] Post-traitement léger (bloom) et micro-animations.
- [ ] Ambiance sonore par salle (optionnel).
- [ ] Conservateur IA (optionnel, seulement s'il reste de la marge).

**4h – 6h : stabilisation**

- [ ] Tests sur plusieurs navigateurs et sur mobile (version simplifiée si nécessaire).
- [ ] Optimisation (taille des textures, nombre de lumières).
- [ ] **Déploiement** sur Vercel ou Netlify **avant 6h**.

**6h – 8h01 : livraison**

- [ ] Correction des derniers bugs.
- [ ] README avec les crédits (auteur du modèle, repo Codrops, etc.).
- [ ] Vérifier le lien public et envoyer la soumission **avant 8h01**.

**Règle d'or** : mieux vaut **3 salles très belles et fluides** que 10 salles moyennes.

---

## 8. Blender MCP : utile ou pas ?

Blender MCP permet à Claude Desktop de piloter Blender (création d'objets, matériaux, lumières). Le projet a été renommé : les nouvelles installations utilisent **`mcp-for-blender`** (dépôt officiel : github.com/ahujasid/mcp-for-blender). Installation : `uvx mcp-for-blender setup`, puis redémarrage complet de Claude Desktop.

**Pour notre projet, ce n'est pas nécessaire** : le plan retenu modifie le hall directement dans le code. Blender n'est utile que pour changer la **forme** du hall (rallonger, supprimer un mur) ou convertir un format. Dans ce cas, on l'ouvre une seule fois et on exporte en `.glb`.

**Prudence** : le modèle porte la mention « no AI » dans sa licence. Je ne suis pas juriste, donc lire la licence. Pour rester prudent, modifier le modèle via le code plutôt que de le faire passer par un outil IA.

---

## 9. Code de base

### 9.1 Charger le hall et lister ses éléments

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
loader.load('/models/hall.glb', (gltf) => {
  gltf.scene.traverse((obj) => {
    if (obj.isMesh) console.log('mesh:', obj.name, '| matériau:', obj.material.name);
  });
  scene.add(gltf.scene);
});
```

Ouvrir la console (F12) pour lire les noms (par exemple `Screen`, `Wall`, `Floor`). Ils servent à cibler les éléments.

### 9.2 Changer matériaux et lumières

```js
gltf.scene.traverse((obj) => {
  if (!obj.isMesh) return;
  if (obj.name.includes('Wall')) obj.material.color.set('#1a3a6e');
  if (obj.name.includes('Floor')) { obj.material.roughness = 0.1; obj.material.metalness = 0.6; }
  if (obj.name.includes('Light')) {
    obj.material.emissive = new THREE.Color('#00e5ff');
    obj.material.emissiveIntensity = 2;
  }
});

const light = new THREE.PointLight('#00e5ff', 50, 15);
light.position.set(0, 3, 0);
scene.add(new THREE.AmbientLight('#ffffff', 0.3), light);
scene.fog = new THREE.Fog('#0a0f24', 5, 30);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
```

Les intensités dépendent de la version de Three.js et de l'échelle du modèle : les régler à l'œil.

### 9.3 Remplacer un écran noir par du contenu

```js
const texture = new THREE.TextureLoader().load('/images/invention-sante.jpg');
texture.colorSpace = THREE.SRGBColorSpace;
screenMesh.material = new THREE.MeshBasicMaterial({ map: texture });
```

Pour du texte : dessiner sur un canvas 2D puis `new THREE.CanvasTexture(canvas)`. Pour une vidéo : `THREE.VideoTexture`.

### 9.4 Une ambiance par salle (cloner aussi les matériaux)

```js
function createRoom(baseHall, color, position) {
  const room = baseHall.clone();
  room.position.copy(position);
  room.traverse((obj) => {
    if (obj.isMesh) obj.material = obj.material.clone(); // matériau propre à la salle
  });
  const light = new THREE.PointLight(color, 40, 15);
  light.position.copy(position).add(new THREE.Vector3(0, 3, 0));
  scene.add(room, light);
  return room;
}

createRoom(hall, '#00e5ff', new THREE.Vector3(0, 0, 0));    // IA
createRoom(hall, '#4cff8a', new THREE.Vector3(0, 0, -30));  // climat
createRoom(hall, '#ffb347', new THREE.Vector3(0, 0, -60));  // énergie
```

`clone()` partage les matériaux entre copies : sans les cloner, changer la couleur d'une salle change aussi les autres.

### 9.5 Caméra pilotée par le scroll (principe)

```js
gsap.registerPlugin(ScrollTrigger);

gsap.timeline({
  scrollTrigger: { trigger: '#scroll-container', start: 'top top', end: 'bottom bottom', scrub: true }
})
  .to(camera.position, { z: -30, ease: 'none' })   // jusqu'à la salle 2
  .to(camera.position, { z: -60, ease: 'none' });  // jusqu'à la salle 3
```

Le conteneur de scroll est un `div` haut (par exemple `height: 500vh`), et le canvas Three.js reste fixe en arrière-plan.

---

## 10. Ressources

**Inspiration et base de code**

- Musée 3D Codrops : github.com/andrewwoan/codrops-fan-museum, avec le tutoriel Codrops « Building a Fully-Featured 3D World in the Browser with Blender and Three.js » (tympanus.net, 8 avril 2025). Licence à vérifier dans le repo.
- Démos « Cinematic 3D Scroll Experiences with GSAP » : github.com/JosephASG/codrops-cinematic-scroll-animations
- dead-star (scroll 3D en JS vanilla) : github.com/Excalibur677/dead-star. Aucune licence visible : demander l'accord de l'auteur ou s'en inspirer seulement.

**Modèles et kits gratuits (alternative ou complément au hall)**

- Kenney Modular Space Kit (CC0) : kenney.nl/assets/modular-space-kit
- Kenney Space Station Kit (CC0) : kenney.nl/assets/space-station-kit
- Quaternius Modular Sci-Fi MegaKit (CC0) : opengameart.org/content/modular-sci-fi-megakit

**Outils**

- Blender MCP (optionnel) : github.com/ahujasid/mcp-for-blender

---

## 11. Risques et vérifications

| Risque | Parade |
| --- | --- |
| Format du modèle non chargeable | Vérifier la liste des formats sur CGTrader, convertir en `.glb` si besoin |
| Hall trop petit | Le cloner et enchaîner les salles avec une transition, ajouter brouillard et éclairage |
| Licence et règlement | Lire la licence du modèle (mention « no AI ») et le règlement de la Nuit de l'Info sur le code et les ressources existants |
| Site qui rame | Peu de lumières, textures légères, fallback simplifié pour mobile |
| Manque de temps | Prioriser 3 salles abouties, couper conservateur IA et son si nécessaire |
| Déploiement de dernière minute | Déployer une première version **avant 6h** et la mettre à jour |

**Crédits à ne pas oublier** : l'auteur du modèle de hall, le repo Codrops utilisé, les kits éventuels (Kenney, Quaternius).

---

## 12. Prochaines actions immédiates

1. Vérifier les **formats de fichier** du modèle de hall sur CGTrader et le télécharger.
2. Créer le projet **Vite + Three.js + GSAP** et vérifier qu'il tourne chez tous.
3. Lister les **salles et inventions** (contenu) pendant que le dev installe le socle.
4. Charger le hall, copier ici la **liste des noms de meshes** de la console, pour obtenir le code exact des murs, sol et écrans.
5. Fixer qui fait quoi avant 16h39.
