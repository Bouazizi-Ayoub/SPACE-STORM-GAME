// =============================================================================
// WaveManager — scripts des niveaux. Chaque niveau (« secteur ») a sa propre frise
// de vagues, ses trajectoires, son décor et son boss : aucun niveau ne ressemble au
// précédent. Après le secteur 5, on reboucle sur le secteur 1 avec une difficulté
// accrue (les ennemis utilisent `game.level` pour leurs PV, vitesses et tirs).
// =============================================================================
class WaveManager {
  // at = frame de déclenchement ; waitClear = attendre que l'écran soit vide
  static LEVELS = [
    {
      name: "Patrouille d'Orion",
      bg: [8, 10, 26],
      backdrop: "blue", // nébuleuse bleue
      boss: 0, // Sentinelle
      waves: [
        { at: 90, name: "Éclaireurs — Path following", spawn: (w) => w.scouts("sLeft", 6) },
        { at: 330, name: "Éclaireurs — Path following", spawn: (w) => w.scouts("sRight", 6) },
        { at: 560, name: "Kamikazes — Pursuit", spawn: (w) => w.kamikazes(5) },
        { at: 800, name: "Éclaireurs — boucle", spawn: (w) => w.scouts("loop", 7) },
        { at: 1050, name: "Premier essaim — Flocking + IA génétique", spawn: (w) => w.swarm(10) },
        { at: 1700, name: "Canonnière — Arrive + Evade", spawn: (w) => w.gunships(1) },
        { at: 2000, name: "Plongée en V — Path following", spawn: (w) => { w.scouts("dive", 5); w.game.schedule(120, () => w.scouts("diveRight", 5)); } },
        { at: 2500, name: "⚠ BOSS : la Sentinelle — Action selection", spawn: (w) => w.boss(), waitClear: true },
      ],
    },
    {
      name: "Ceinture d'astéroïdes",
      bg: [22, 14, 10],
      backdrop: "purple", // espace pourpre, planète rouge, astéroïdes
      boss: 1, // Briseur
      waves: [
        { at: 60, name: "Pluie de roches — Obstacle avoidance", spawn: (w) => w.asteroids(5) },
        { at: 300, name: "Kamikazes entre les roches — Pursuit + Avoid", spawn: (w) => { w.asteroids(3); w.kamikazes(6); } },
        { at: 650, name: "Éclaireurs en zigzag — Path following", spawn: (w) => w.scouts("zigzag", 7) },
        { at: 900, name: "Canonnières à couvert — Arrive + Evade", spawn: (w) => { w.asteroids(4); w.gunships(2); } },
        { at: 1500, name: "Kamikazes en tenaille", spawn: (w) => { w.kamikazes(4, "left"); w.kamikazes(4, "right"); } },
        { at: 1800, name: "Essaim dans le champ — Flocking + Avoid", spawn: (w) => { w.asteroids(4); w.swarm(10); } },
        { at: 2500, name: "Éclaireurs en crochet", spawn: (w) => { w.scouts("hookLeft", 6); w.game.schedule(90, () => w.scouts("hookRight", 6)); } },
        { at: 2900, name: "⚠ BOSS : le Briseur — Action selection", spawn: (w) => w.boss(), waitClear: true },
      ],
    },
    {
      name: "Nid de l'essaim",
      bg: [60, 40, 24],
      backdrop: "desert", // survol d'une planète désertique (nid de l'essaim)
      boss: 2, // Reine
      waves: [
        { at: 60, name: "Essaim — génération N (IA génétique)", spawn: (w) => w.swarm(12) },
        { at: 700, name: "Éclaireurs en balayage", spawn: (w) => { w.scouts("sweepLeft", 6); w.game.schedule(100, () => w.scouts("sweepRight", 6)); } },
        { at: 1000, name: "Essaim — génération N+1", spawn: (w) => w.swarm(14) },
        { at: 1600, name: "Double essaim — l'IA a appris", spawn: (w) => { w.swarm(10); w.game.schedule(200, () => w.swarm(10)); } },
        { at: 2400, name: "Kamikazes de l'essaim", spawn: (w) => w.kamikazes(7) },
        { at: 2700, name: "⚠ BOSS : la Reine de l'essaim — Action selection", spawn: (w) => w.boss(), waitClear: true },
      ],
    },
    {
      name: "Forteresse orbitale",
      bg: [24, 8, 12],
      backdrop: "rings", // planète à anneaux
      boss: 3, // Forteresse
      waves: [
        { at: 60, name: "Canonnière escortée — Arrive + Interpose", spawn: (w) => w.escortedGunships(1, 2) },
        { at: 600, name: "Plongée en V — Path following", spawn: (w) => { w.scouts("dive", 6); w.game.schedule(100, () => w.scouts("diveRight", 6)); } },
        { at: 1000, name: "Ligne de canonnières — Arrive + Evade", spawn: (w) => w.gunships(3) },
        { at: 1600, name: "Kamikazes — Pursuit", spawn: (w) => w.kamikazes(8) },
        { at: 1900, name: "Convoi blindé — Interpose", spawn: (w) => w.escortedGunships(2, 2) },
        { at: 2600, name: "Éclaireurs — boucle", spawn: (w) => w.scouts("loop", 8) },
        { at: 2900, name: "⚠ BOSS : la Forteresse — Action selection", spawn: (w) => w.boss(), waitClear: true },
      ],
    },
    {
      name: "Œil de la tempête",
      bg: [18, 6, 30],
      backdrop: "storm", // nébuleuse rougie
      boss: 4, // Tempête
      waves: [
        { at: 60, name: "Tout arrive en même temps…", spawn: (w) => { w.scouts("sLeft", 6); w.scouts("sRight", 6); } },
        { at: 400, name: "Essaim + roches", spawn: (w) => { w.asteroids(3); w.swarm(12); } },
        { at: 1000, name: "Kamikazes en tenaille", spawn: (w) => { w.kamikazes(5, "left"); w.kamikazes(5, "right"); } },
        { at: 1300, name: "Canonnière escortée + éclaireurs", spawn: (w) => { w.escortedGunships(1, 3); w.scouts("zigzag", 6); } },
        { at: 1900, name: "Essaim d'élite", spawn: (w) => w.swarm(16) },
        { at: 2500, name: "Crochets croisés", spawn: (w) => { w.scouts("hookLeft", 7); w.scouts("hookRight", 7); } },
        { at: 2900, name: "⚠ BOSS : la Tempête — Action selection", spawn: (w) => w.boss(), waitClear: true },
      ],
    },
  ];

  constructor(game) {
    this.game = game;
    this.timer = 0;
    this.index = 0;
    this.currentName = "";
    this.bossRef = null;
  }

  get level() {
    return this.game.level;
  }

  // Secteur courant (rebouclage après le dernier)
  get theme() {
    return WaveManager.LEVELS[(this.level - 1) % WaveManager.LEVELS.length];
  }

  update() {
    if (this.bossRef) {
      if (!this.bossRef.alive) {
        this.bossRef = null;
        this.timer = 0;
        this.index = 0;
        this.game.levelComplete();
      }
      return;
    }
    this.timer++;
    const next = this.theme.waves[this.index];
    if (!next || this.timer < next.at) return;
    if (next.waitClear && this.game.enemies.length > 0) {
      this.timer = next.at; // on attend que l'écran soit dégagé
      return;
    }
    next.spawn(this);
    this.currentName = next.name;
    this.game.showBanner(next.name, 120);
    this.index++;
  }

  // ------------------------------------------------------------------ fabriques

  // Bonus de nombre d'ennemis à chaque tour complet des 5 secteurs
  get loopBonus() {
    return Math.floor((this.level - 1) / WaveManager.LEVELS.length) * 2;
  }

  scouts(pathName, count) {
    const path = Path.preset(pathName);
    const n = count + this.loopBonus;
    for (let i = 0; i < n; i++) {
      this.game.schedule(i * 16, () => this.game.addEnemy(new Scout(path, this.level)));
    }
  }

  // side : "top" (défaut), "left" ou "right" (entrée par les flancs)
  kamikazes(count, side = "top") {
    const n = count + this.loopBonus;
    for (let i = 0; i < n; i++) {
      this.game.schedule(i * 22, () => {
        let x = random(30, GAME_W - 30);
        let y = -20;
        if (side === "left") [x, y] = [-20, random(40, GAME_H * 0.4)];
        if (side === "right") [x, y] = [GAME_W + 20, random(40, GAME_H * 0.4)];
        const k = new Kamikaze(x, y, this.level);
        if (side === "left") k.vel.set(2, 0.5);
        if (side === "right") k.vel.set(-2, 0.5);
        this.game.addEnemy(k);
      });
    }
  }

  asteroids(count) {
    for (let i = 0; i < count; i++) {
      this.game.schedule(i * 50, () => this.game.asteroids.push(new Asteroid(random(40, GAME_W - 40), -50)));
    }
  }

  // Une vague d'essaim = une GÉNÉRATION de l'algorithme génétique
  swarm(count) {
    const n = count + this.loopBonus * 2;
    const dnas = this.game.evolution.nextGeneration(n);
    const cx = random(100, GAME_W - 100);
    dnas.forEach((dna, i) => {
      this.game.schedule(i * 5, () =>
        this.game.addEnemy(new SwarmDrone(cx + random(-60, 60), -15 - random(20), dna, this.level))
      );
    });
  }

  gunships(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      const x = (GAME_W * (i + 1)) / (count + 1);
      const g = new Gunship(x, createVector(x, random(90, 160)), this.level);
      this.game.addEnemy(g);
      list.push(g);
    }
    return list;
  }

  // Canonnières protégées par des gardiens qui s'INTERPOSENT entre elles et le joueur
  escortedGunships(count, guards) {
    for (const g of this.gunships(count)) {
      for (let i = 0; i < guards; i++) {
        this.game.addEnemy(new Guardian(g.pos.x + (i - (guards - 1) / 2) * 30, g.pos.y - 20, g, this.level));
      }
    }
  }

  boss() {
    const b = new Boss(GAME_W / 2, -60, this.level, this.theme.boss);
    this.bossRef = b;
    this.game.addEnemy(b);
  }
}
