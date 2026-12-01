# Space Storm — Shoot'em up (Projet Master IA, Steering Behaviors)

Shoot'em up vertical en **p5.js** où chaque ennemi est piloté par un ou plusieurs **steering behaviors** de Craig W. Reynolds (*Steering Behaviors For Autonomous Characters*, GDC 1999), repris des exercices du cours (`1-Seek` → `10-missiles genetic algo`, retirés du dépôt depuis). Un **algorithme génétique** fait évoluer l'essaim ennemi d'une vague à l'autre.

Le menu d'accueil propose **deux jeux** :

1. **Shoot'em up — Space Storm** : on choisit d'abord le **mode** — **Solo** (vous pilotez au clavier) ou **Mode IA** (le vaisseau est piloté par une IA qui apprend par algorithme génétique) — puis un **bestiaire** (`bestiary.js`) présente chaque monstre, obstacle, type de balle et bonus avec son vrai rendu, son rôle et le steering behavior qui le pilote ; Entrée pour décoller.
2. **Serpent Arrival** (`snake/`, d'après l'exercice `3-Arrival` du cours) : guidez à la souris un serpent-vaisseau dont la tête **ARRIVE** sur le réticule ; chaque cristal d'énergie = 1 point et 1 anneau. 10 niveaux (10 points pour les niveaux 1–3, 30 pour les niveaux 4–10), astéroïdes fixes puis mobiles (**Wander** + **Containment**), **serpent amiral** dès le niveau 4 (**Seek** + **Obstacle avoidance**) ; survivre 10 s fait apparaître un **jeton** doré qui le détruit (+5 points à chaque destruction, retour 5 s plus tard). 3 vies. Même décor, même panneau latéral et mêmes écrans que Space Storm ; il réutilise `vehicle.js`, `particle.js`, `scorePopup.js` et `star.js` du shoot'em up. « ← Menu des jeux » ou Échap pour revenir.

## Lancer le jeu

Ouvrir **`index.html`** (à la racine de ce dossier) **via un serveur local** : VS Code → *Live Server*, ou `python -m http.server` depuis le dossier `Projet MasterAI SteeringBehavior/` puis `http://localhost:8000/`. Le menu d'accueil propose Space Storm ou Serpent Arrival (`snake/index.html`).
En `file://`, le navigateur bloque le chargement des images : le jeu reste jouable avec des formes vectorielles de remplacement.

## Commandes

| Touche | Action |
| --- | --- |
| Flèches / ZQSD / WASD | Déplacer le vaisseau |
| Espace ou J (maintenu) | Tirer — **F** : tir automatique |
| Maj (maintenu) | Focus : vitesse lente, hitbox visible, tir concentré |
| X ou K | Bombe : endommage **uniquement les ennemis** (et astéroïdes), qui **fuient** l'explosion — les balles ennemies restent, il faut esquiver |
| 1 / 2 / 3, ← → + Entrée, clic | Choisir une évolution entre deux niveaux |
| P | Pause |
| I | **Mode debug** : vecteurs et nom de l'algorithme de chaque ennemi |
| ↑ ↓ + Entrée, 1 / 2, clic | Menu d'accueil : choisir le jeu |
| Entrée | Bestiaire → décoller ; Game over → rejouer |
| N | Musique ON / OFF |
| + / − (Mode IA) | Vitesse de simulation ×1, ×2, ×4, ×8, ×16 |
| R (Mode IA) | Réinitialiser l'apprentissage du pilote |
| Échap | **Quitter** : n'importe où (partie, pause, game over, bestiaire, serpent) → retour à l'écran de lancement, comme au premier démarrage (partie effacée, mode Solo, secteur 1) ; l'apprentissage de l'IA est conservé |
| H | Afficher / masquer l'encadré des **commandes**, affiché en bas à droite (bas du panneau latéral) pendant la partie |

## Algorithmes utilisés

| Entité (fichier) | Algorithme(s) | Source dans le cours / le dépôt |
| --- | --- | --- |
| `Scout` (`scout.js`) | **Path following** (prédiction, projection scalaire, tube ; progression monotone segment par segment + cible « carotte » placée plus loin le long du chemin, pour ne jamais se bloquer ni faire demi-tour) + Separation | Article §Path following · `5-1`, `5-2`, `5-3` |
| `Kamikaze` (`kamikaze.js`) | **Pursuit** + **Separation** + **Obstacle avoidance** | §Pursuit, §Obstacle avoidance · `2-PursueEvade`, `6-ObstacleAvoidance`, `7-Boids` |
| `SwarmDrone` (`swarmDrone.js`) | **Flocking** (separation, alignment, cohesion) + Seek + **Evade** des balles + **Wander** + Containment + Avoidance | §Flocking, §Evasion, §Wander · `7-Boids`, `4-Wander` |
| `SwarmEvolution` + `DNA` | **Algorithme génétique** : les gènes sont les *poids* des comportements (élitisme, roulette, croisement, mutation) | `8-EvolutionarySteeringBehavior`, `9-…`, `10-missiles genetic algo` |
| `Gunship` (`gunship.js`) | **Arrive** vers son poste + **Evade** + **Containment** | §Arrival, §Evasion, §Containment · `3-Arrival` |
| `Guardian` (`guardian.js`) | **Interpose** (entre le joueur et le boss) + Separation | §Interpose |
| `Boss` (`boss.js`) | **Action selection** : Arrive → Wander + Containment → Pursuit, selon la vie restante ; 5 variantes (une par secteur) | §Hiérarchie du mouvement (action selection) |
| `OptionDrone` (`optionDrone.js`) | **Offset pursuit / Leader following** autour du joueur | §Offset pursuit, §Leader following |
| `HomingMissile` (`homingMissile.js`) | **Pursuit** de l'ennemi le plus proche | `2-PursueEvade` |
| `EnemyBullet` (`enemyBullet.js`) | Droit, **Seek** (balles chercheuses) ou force centripète (spirales) | `1-Seek` |
| `PowerUp` (`powerUp.js`) | Chute puis **Arrive** vers le joueur (aimant) | `3-Arrival` |
| `Enemy` (réflexe commun) | **Flee** du point d'explosion d'une bombe | `1-Seek` (flee) |
| `Asteroid`, `Particle`, `HitSpark`, `ScorePopup`, `Star` | Vitesse désirée / Wander / freinage / Arrive | — |

Tous ces comportements sont implémentés une seule fois dans `src/core/vehicle.js` ; chaque méthode retourne une force limitée à `maxForce`, et chaque sous-classe les combine par **somme pondérée** dans `applyBehaviors()`.

### L'IA adaptative de l'essaim

Chaque vague d'essaim est une **génération**. Un drone porte un `DNA` de 8 gènes : vitesse, poids de séparation / alignement / cohésion, poids de chasse du joueur, poids d'esquive des balles, cadence de tir, rayon de perception.
Fitness = temps de survie + 25 × touches sur le joueur + 0,5 × frôlements + bonus s'il repart vivant.
L'essaim évolue en arrière-plan dans les deux modes (sa mémoire est conservée entre les parties tant que la page n'est pas rechargée) ; son panneau n'est plus affiché dans le HUD.

## Où est l'IA ? (résumé)

| Type d'IA | Où | Ce qu'elle fait |
| --- | --- | --- |
| **IA de déplacement** (steering behaviors de Reynolds) | `vehicle.js` (catalogue), `applyBehaviors()` de chaque ennemi | Chaque ennemi décide de sa trajectoire par combinaison pondérée de forces (voir tableau ci-dessus). |
| **IA décisionnelle** (action selection / machine à états) | `boss.js` → `computePhase()` / `enterPhase()` | Le boss change de comportement (Arrive → Wander + Containment → Pursuit) et appelle des renforts selon sa vie restante. |
| **IA prédictive** | `pursue()` / `evade()` dans `vehicle.js`, phase 3 du boss, `interpose()` | Les ennemis visent la **position future** du joueur (ou de ses balles) et non sa position actuelle. |
| **IA adaptative / apprentissage** (algorithme génétique) | `dna.js`, `swarmEvolution.js`, `swarmDrone.js`, `game.js` → `cleanup()` (`evolution.report`) | L'essaim apprend d'une vague à l'autre les poids de comportement qui survivent le plus longtemps et touchent le plus le joueur. La Reine de l'essaim (boss 3) appelle elle aussi une génération évoluée. |
| **Pilote IA du vaisseau** (Mode IA, algorithme génétique) | `pilotDNA.js`, `pilotEvolution.js`, `player.js` → `autopilot()`, `game.js` → `endPilotRun()` | Le vaisseau est piloté par une somme pondérée de steering behaviors (Evade des balles, Flee des vaisseaux et astéroïdes, Arrive sous l'ennemi le plus proche, Seek des bonus, Arrive vers sa position de repos, Containment) ; les 8 gènes sont ces poids (+ perception, altitude, seuil de focus). 10 pilotes par génération jouent chacun depuis le niveau 1 jusqu'à leur première touche (3 min max) ; fitness = secondes de survie + score / 1000 ; élitisme (2), roulette, croisement uniforme, mutation gaussienne. Le meilleur génome est gardé dans `localStorage`. |
| **IA coopérative** | `guardian.js` (Interpose), `swarmDrone.js` (Flocking), `optionDrone.js` (Offset pursuit) | Des agents agissent en groupe : gardiens protégeant un boss ou une canonnière, essaim cohérent, escorte du joueur. |
| **IA réactive** | `enemy.js` → `run()` (flee après bombe), `gunship.js` / `swarmDrone.js` (evade des balles), `kamikaze.js` (obstacle avoidance) | Réflexes de survie face aux menaces immédiates. |

## Les 5 secteurs (niveaux)

Chaque niveau a ses vagues, ses trajectoires, sa couleur de fond et son boss. Après le secteur 5, le jeu reboucle sur le secteur 1 avec des ennemis plus résistants, plus rapides et plus nombreux.

| # | Secteur | Particularité | Boss (renforts en phase 2) |
| --- | --- | --- | --- |
| 1 | Patrouille d'Orion | Tutoriel : éclaireurs en S, kamikazes, premier essaim, 1 canonnière | **Sentinelle** — spirales de flèches (gardiens Interpose) |
| 2 | Ceinture d'astéroïdes | Pluie de roches, kamikazes en tenaille par les flancs, éclaireurs en zigzag / crochet | **Briseur** — éventails de pointes, pluie d'astéroïdes |
| 3 | Nid de l'essaim | Presque uniquement l'essaim génétique : 5 générations dans le niveau | **Reine de l'essaim** — fleurs de balles courbes (appelle un essaim évolué) |
| 4 | Forteresse orbitale | Canonnières escortées par des gardiens (Interpose), convoi blindé | **Forteresse** — murs de kunaïs troués, très résistante (5 gardiens) |
| 5 | Œil de la tempête | Tout en même temps, essaim d'élite | **Tempête** — double spirale + balles chercheuses (kamikazes latéraux) |

## Progression du vaisseau (volontairement limitée)

- **3 niveaux de puissance** seulement (paliers à 40 et 80 points) ; un bonus **P** ne vaut que **+2** points.
  - Niv. 1 : tir double · Niv. 2 : + tir latéral et **1** drone d'escorte · Niv. 3 : **2** drones + **1** missile à tête chercheuse (côté alterné, cadence lente).
- Butin des ennemis : 30 % P, 60 % points, ~8 % bombe, 1,5 % vie. Les canonnières ne lâchent plus systématiquement un bonus.
- Boss : 3 P + 1 bombe ; une vie seulement aux niveaux pairs.
- Départ avec 3 vies / 2 bombes, maximum 5 vies / 4 bombes. Une touche coûte 20 points de puissance (2 bonus P seulement retombent).

## Évolution entre les niveaux

Après chaque boss (et le ramassage du butin, ~3 s), le menu `UpgradeMenu` propose **3 évolutions tirées au hasard** parmi celles encore disponibles ; on n'en choisit qu'une :
Puissance +1 · Vie +1 · Bombe +1 · Cadence de tir (max 2) · Moteurs +8 % (max 3) · Bouclier (absorbe 1 impact) · Aimant · Bombe renforcée +40 % (max 2).
Si tout est au maximum, le menu est sauté.

## Mode IA : voir le vaisseau apprendre

Dans le Mode IA, le panneau de droite affiche la **génération**, le numéro du pilote en cours, sa durée de survie et sa fitness, ses **8 gènes** et la **courbe de fitness** (moyenne et meilleure) par génération. Avec **+**, la simulation s'accélère jusqu'à ×16 pour voir plusieurs générations en quelques minutes ; la touche **I** affiche les forces que combine le pilote. Les évolutions entre niveaux sont choisies au hasard par l'IA.

## Thème graphique (pixel art Ansimuz)

Les deux jeux reprennent l'univers des packs d'Ansimuz et leur projet Godot de référence *SpaceshipShooterGodot* (fenêtre portrait, pixels nets, décor qui défile) :

- **Vaisseau** : `ship.png` animé — il s'incline à gauche / à droite selon sa vitesse latérale (mêmes images que `player.gd`) et sa flamme clignote ; il tire les **lasers** de `laser-bolts.png`.
- **Ennemis** : éclaireurs = `enemy-medium`, kamikazes et drones d'essaim = `enemy-small` (orientés selon leur cap, teintés), canonnières et vaisseaux amiraux = `enemy-big` (le boss est agrandi ×3 et teinté selon le secteur), gardiens = `enemy-medium` bleuté.
- **Astéroïdes** : `asteroid-1/2`, entourés d'une **aura rouge** pulsante (`SpriteAtlas.drawDangerAura`) pour les distinguer des astéroïdes du décor, qui n'en ont pas (dans le serpent, elle pulse plus vite sur les astéroïdes mobiles) ; **bonus** P et B : orbes animés de `power-up.png` ; **explosions** : animation en 5 images d'`explosion.png`.
- **Décor par secteur** (`backdrop.js`) : 1 nébuleuse bleue · 2 espace pourpre, planète rouge et astéroïdes · 3 survol d'une **planète désertique** avec 3 couches de nuages (comme `world.tscn`) · 4 planète à anneaux · 5 nébuleuse rougie par la tempête. Les calques d'étoiles défilent et planètes / astéroïdes / nuages dérivent en parallaxe : ce sont des `Vehicle` (`BackdropLayer`, `BackdropProp`).
- **Serpent Arrival** : nébuleuse bleue (niveaux 1–2), espace pourpre (3), planète à anneaux (niveaux du boss) ; tête = `ship.png`, boss = `enemy-big`, orbes = `power-up.png`, obstacles = `asteroid-1/2`.
- **Sons générés** (`soundFx.js`, Web Audio API, aucun fichier) : jingle de **défaite** sur l'écran de game over (explosion + arpège descendant + grondement), la musique s'arrête puis reprend au redémarrage ; impact court à chaque vie perdue.
- **Musique** : `spaceship-shooter.ogg` en boucle (démarre à la première touche ou au premier clic ; **N** pour couper / remettre, choix mémorisé).
- Palette du panneau latéral : violet nuit, rose néon et cyan, comme les documents du pack.
- **Logos en pixel art** (`pixelText.js`, police 5 × 7 dessinée carré par carré) : « SPACE STORM » et « SERPENT ARRIVAL » en dégradé néon cyan / rose, contour sombre, ombre violette, lettres qui ondulent ; même police pour le score.
- **Panneau latéral selon l'écran** : à l'accueil, au choix du mode, au bestiaire (et à l'écran de départ du serpent), il n'affiche **que les touches** ; dès qu'une partie est lancée, il affiche une **carte de score** (score actuel en chiffres pixel, **dernier score** — la partie précédente, terminée ou quittée, mémorisé par mode — et record), puis niveau, vies, etc. En Mode IA : dernier score du pilote précédent et meilleur pilote.

## Organisation des fichiers

```
Projet MasterAI SteeringBehavior/
├── index.html          ← lancer le jeu ici (menu : Space Storm / Serpent Arrival)
├── style.css
├── README.md
├── CREDITS.md          ← crédits et licences des images, sons et projectiles
├── Assets/
│   ├── sprites/        vaisseau, ennemis, lasers, explosion, bonus, astéroïdes (Ansimuz)
│   ├── decors/         nébuleuses, étoiles, planètes, désert, nuages (Ansimuz)
│   ├── balles/         FoxShotSheet.png (FoX71) + P1*.png + FoX71-readme.txt
│   └── audio/          spaceship-shooter.ogg (Ansimuz)
├── src/                Space Storm (chargé dans cet ordre par index.html)
│   ├── core/           vehicle.js (classe de base + steering behaviors), path.js,
│   │                   spriteAtlas.js, pixelText.js, musicPlayer.js, soundFx.js
│   ├── ia/             dna.js, swarmEvolution.js (essaim), pilotDNA.js, pilotEvolution.js (pilote IA)
│   ├── joueur/         player.js, optionDrone.js, playerBullet.js, homingMissile.js, powerUp.js
│   ├── ennemis/        enemy.js → scout, kamikaze, swarmDrone, gunship, guardian, boss ;
│   │                   enemyBullet.js, asteroid.js (obstacle)
│   ├── effets/         particle.js, explosion.js, hitSpark.js, scorePopup.js
│   ├── decor/          backdrop.js, backdropLayer.js, backdropProp.js
│   ├── interface/      hud.js, bestiary.js, upgradeMenu.js
│   └── jeu/            waveManager.js (5 secteurs), game.js (règles, collisions), sketch.js (p5)
└── snake/              Serpent Arrival
    ├── index.html      (réutilise ../src/core, ../src/effets, ../src/decor et ../Assets)
    ├── style.css
    └── src/            snakeGame.js, snakeHud.js, playerSnake.js, bossSnake.js,
                        snakeSegment.js, obstacle.js, energyOrb.js, token.js, sketch.js
```

Tous les éléments animés sont des sous-classes de `Vehicle` (une classe par fichier) ; les écrans d'interface (`Hud`, `Bestiary`, `UpgradeMenu`, `SnakeHud`), le son (`MusicPlayer`, `SoundFx`), la police (`PixelText`) et les données génétiques (`DNA`, `PilotDNA`, …) n'en sont pas.

## Crédits

Voir **[CREDITS.md](CREDITS.md)** : thème graphique et musique de **Luis Zuno (Ansimuz)** (CC0), projectiles ennemis de **FoX71** (crédit demandé par l'auteur), modèle théorique de Craig W. Reynolds (GDC 1999).
