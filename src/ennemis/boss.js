// =============================================================================
// Boss — vaisseau amiral en 3 phases. Chaque phase change d'algorithme de déplacement
// (ACTION SELECTION de Reynolds : commutation de comportement selon la vie restante) :
//   Phase 0  ARRIVE (entrée)
//   Phase 1  ARRIVE vers des points de passage aléatoires
//   Phase 2  WANDER + CONTAINMENT + renforts (gardiens INTERPOSE, essaim évolué, roches…)
//   Phase 3  PURSUIT horizontale du joueur (vise sa position future)
// Un boss différent par secteur (`variant`) : nom, couleur, PV, renforts et motifs de tir.
// =============================================================================
class Boss extends Enemy {
  static VARIANTS = [
    { name: "Sentinelle", col: [190, 90, 230], hp: 1.0, speed: 1.0, summon: "guardians" },
    { name: "Briseur", col: [220, 150, 80], hp: 1.15, speed: 0.9, summon: "asteroids" },
    { name: "Reine de l'essaim", col: [80, 220, 255], hp: 0.95, speed: 1.15, summon: "swarm" },
    { name: "Forteresse", col: [90, 230, 120], hp: 1.4, speed: 0.7, summon: "guardians" },
    { name: "Tempête", col: [255, 90, 120], hp: 1.25, speed: 1.2, summon: "kamikazes" },
  ];

  constructor(x, y, level, variant = 0) {
    const v = Boss.VARIANTS[variant % Boss.VARIANTS.length];
    super(x, y, {
      maxSpeed: 2.4 * v.speed,
      maxForce: 0.07,
      hp: Math.round((420 + (level - 1) * 160) * v.hp),
      r: 34,
      score: 20000,
      col: color(...v.col),
      behavior: "Arrive",
      source: "3-Arrival · 4-Wander · 2-PursueEvade · article (Action selection)",
      dropChance: 1,
    });
    this.isBoss = true;
    this.level = level;
    this.variant = variant % Boss.VARIANTS.length;
    this.v = v;
    this.name = v.name;
    this.phase = 0; // 0 = entrée
    this.waypoint = createVector(GAME_W / 2, 130);
    this.waypointTimer = 0;
    this.spin = 0;
    this.speedK = 1 + (level - 1) * 0.06; // difficulté (vitesse des balles)
  }

  get hpRatio() {
    return this.hp / this.maxHp;
  }

  // Sélection d'action : la phase dépend de la vie restante
  computePhase() {
    if (this.age < 150) return 0;
    if (this.hpRatio > 0.66) return 1;
    if (this.hpRatio > 0.33) return 2;
    return 3;
  }

  applyBehaviors(game) {
    const phase = this.computePhase();
    if (phase !== this.phase) this.enterPhase(phase, game);

    if (phase === 0) {
      this.applyForce(this.arrive(createVector(GAME_W / 2, 130), 120));
    } else if (phase === 1) {
      if (--this.waypointTimer <= 0) {
        this.waypointTimer = 160;
        this.waypoint = createVector(random(70, GAME_W - 70), random(80, 190));
      }
      this.applyForce(this.arrive(this.waypoint, 110));
    } else if (phase === 2) {
      this.applyForce(this.wander(70, 35, 0.3).mult(0.6));
      this.applyForce(this.boundaries(40, 50, GAME_W - 80, 170, 30).mult(2));
    } else if (game.player) {
      // pursuit restreinte à l'axe x : il vise l'endroit où le joueur VA être
      const future = game.player.pos.x + game.player.vel.x * 30;
      this.applyForce(this.arrive(createVector(constrain(future, 50, GAME_W - 50), 120), 80));
    }
  }

  enterPhase(phase, game) {
    this.phase = phase;
    this.behavior = ["Arrive (entrée)", "Arrive (points de passage)", "Wander + Containment", "Pursuit (axe x)"][phase];
    if (phase >= 2) {
      game.clearEnemyBullets(true); // changement de phase : les balles deviennent des bonus
      game.shake = 12;
    }
    if (phase === 2) this.summon(game);
    if (phase === 3) {
      this.maxSpeed = 3.2 * this.v.speed;
      this.maxForce = 0.12;
    }
  }

  // Renforts propres à chaque boss (phase 2)
  summon(game) {
    const extra = Math.min(2, Math.floor((this.level - 1) / Boss.VARIANTS.length));
    if (this.v.summon === "guardians") {
      const n = (this.variant === 3 ? 5 : 3) + extra;
      for (let i = 0; i < n; i++) {
        game.addEnemy(new Guardian(this.pos.x + (i - (n - 1) / 2) * 36, this.pos.y + 30, this, this.level));
      }
    } else if (this.v.summon === "swarm") {
      game.waves.swarm(8 + extra * 2); // une génération de l'IA génétique
    } else if (this.v.summon === "kamikazes") {
      game.waves.kamikazes(3, "left");
      game.waves.kamikazes(3, "right");
    }
    // "asteroids" : pluie continue gérée dans fire()
  }

  fire(game) {
    if (this.phase === 0) return;
    const t = this.age;
    const k = this.speedK;
    switch (this.variant) {
      case 0:
        this.fireSentinel(game, t, k);
        break;
      case 1:
        this.fireBreaker(game, t, k);
        break;
      case 2:
        this.fireQueen(game, t, k);
        break;
      case 3:
        this.fireFortress(game, t, k);
        break;
      default:
        this.fireStorm(game, t, k);
    }
  }

  // Sentinelle : spirale de flèches → anneaux + éventails → double spirale courbe + chercheuses
  fireSentinel(game, t, k) {
    if (this.phase === 1) {
      if (t % 6 === 0) {
        this.spin += 0.19;
        this.fireRing(game, 4, 2.6 * k, "arrow", "purple", this.spin);
      }
    } else if (this.phase === 2) {
      if (t % 70 === 0) this.fireRing(game, 18, 1.7 * k, "bigBall", t % 140 === 0 ? "blue" : "purple", Math.random(), { scale: 0.8 });
      if (t % 45 === 20) this.fireFan(game, 7, 1.0, 3.4 * k, "kunai", "white");
    } else {
      if (t % 5 === 0) {
        this.spin += 0.23;
        this.fireRing(game, 3, 2.4 * k, "rice", "red", this.spin, { curve: 0.012 });
        this.fireRing(game, 3, 2.4 * k, "rice", "orange", -this.spin, { curve: -0.012 });
      }
      if (t % 100 === 0) this.fireRing(game, 6, 2.2 * k, "fire", "orange", Math.random(), { homing: 70 });
    }
  }

  // Briseur : éventails de pointes visées → pluie d'astéroïdes → rafales rapides
  fireBreaker(game, t, k) {
    if (this.phase === 1) {
      if (t % 40 === 0) this.fireFan(game, 9, 1.3, 3.0 * k, "spike", "orange");
      if (t % 60 === 30) this.fireRing(game, 12, 1.8 * k, "ball", "yellow", Math.random());
    } else if (this.phase === 2) {
      if (t % 85 === 0) game.asteroids.push(new Asteroid(random(40, GAME_W - 40), -50));
      if (t % 50 === 0) this.fireRing(game, 14, 2.0 * k, "spike", "orange", Math.random());
    } else {
      if (t % 8 === 0) this.fireFan(game, 3, 0.25, 4.2 * k, "gun", "yellow");
      if (t % 70 === 0) this.fireRing(game, 20, 1.6 * k, "ball", "orange", Math.random());
    }
  }

  // Reine : fleurs de balles courbes → essaim évolué → balles chercheuses
  fireQueen(game, t, k) {
    if (this.phase === 1) {
      if (t % 30 === 0) {
        this.spin += 0.3;
        this.fireRing(game, 10, 2.0 * k, "smallBall", "sky", this.spin, { curve: 0.01 });
        this.fireRing(game, 10, 2.0 * k, "smallBall", "blue", -this.spin, { curve: -0.01 });
      }
    } else if (this.phase === 2) {
      if (t % 60 === 0) this.fireFan(game, 5, 0.7, 2.6 * k, "auraBall", "sky");
    } else {
      if (t % 45 === 0) this.fireRing(game, 8, 2.0 * k, "auraBall", "sky", Math.random(), { homing: 50 });
      if (t % 12 === 0) {
        this.spin += 0.4;
        this.fireRing(game, 2, 2.8 * k, "rice", "white", this.spin);
      }
    }
  }

  // Forteresse : murs de kunaïs troués → éventails verts → lignes rotatives
  fireFortress(game, t, k) {
    if (this.phase === 1) {
      if (t % 75 === 0) this.fireWall(game, 2.2 * k, "kunai", "white");
      if (t % 40 === 20) this.fireFan(game, 3, 0.3, 3.2 * k, "rice", "green");
    } else if (this.phase === 2) {
      if (t % 35 === 0) this.fireFan(game, 9, 1.6, 2.6 * k, "rice", "green");
    } else {
      if (t % 4 === 0) {
        this.spin += 0.07;
        this.fireRing(game, 4, 3.0 * k, "rice", "green", this.spin);
      }
      if (t % 90 === 0) this.fireWall(game, 1.8 * k, "kunai", "white");
    }
  }

  // Tempête : double spirale → anneaux denses → tout à la fois
  fireStorm(game, t, k) {
    if (this.phase === 1) {
      if (t % 5 === 0) {
        this.spin += 0.21;
        this.fireRing(game, 3, 2.6 * k, "arrow", "red", this.spin);
        this.fireRing(game, 3, 2.6 * k, "arrow", "purple", -this.spin);
      }
    } else if (this.phase === 2) {
      if (t % 50 === 0) this.fireRing(game, 24, 1.8 * k, "ball", "red", Math.random());
      if (t % 30 === 15) this.fireFan(game, 5, 0.6, 3.6 * k, "kunai", "white");
    } else {
      if (t % 5 === 0) {
        this.spin += 0.25;
        this.fireRing(game, 3, 2.5 * k, "rice", "red", this.spin, { curve: 0.014 });
        this.fireRing(game, 3, 2.5 * k, "rice", "purple", -this.spin, { curve: -0.014 });
      }
      if (t % 80 === 0) this.fireRing(game, 5, 2.2 * k, "fire", "red", Math.random(), { homing: 80 });
    }
  }

  // Mur de balles qui descend sur toute la largeur, avec un trou à franchir
  fireWall(game, speed, family, colorName) {
    const gap = random(60, GAME_W - 60);
    for (let x = 12; x < GAME_W; x += 22) {
      if (Math.abs(x - gap) < 40) continue;
      game.addEnemyBullet(new EnemyBullet(x, this.pos.y, Math.PI / 2, speed, family, colorName, { owner: this }));
    }
  }

  drawBody() {
    const pulse = 1 + Math.sin(this.age * 0.1) * 0.05;
    const c = this.v.col;
    noStroke();
    fill(c[0], c[1], c[2], 50);
    circle(0, 0, this.r * 3 * pulse);
    // sprite : enemy-big.png (Ansimuz) agrandi ×3, teinté vers la couleur du boss
    const tintRgb = c.map((v) => 128 + v / 2);
    if (atlas.drawCell("enemyBig", SpriteAtlas.frame(8), 0, 32, 32, 0, 0, 100, 100, 0, tintRgb)) {
      const core = [[255, 255, 255], [255, 120, 255], [120, 180, 255], [255, 90, 60]][this.phase];
      fill(...core, 170);
      circle(0, 12, 14 * pulse); // le noyau (cockpit) change de couleur selon la phase
      return;
    }
    stroke(c[0] * 0.3, c[1] * 0.3, c[2] * 0.3);
    strokeWeight(2);
    fill(this.col);
    beginShape();
    if (this.variant === 3) {
      // Forteresse : coque massive rectangulaire
      vertex(-44, -20);
      vertex(44, -20);
      vertex(48, 18);
      vertex(20, 30);
      vertex(-20, 30);
      vertex(-48, 18);
    } else if (this.variant === 2) {
      // Reine : silhouette en losange effilé
      vertex(0, 36);
      vertex(26, 4);
      vertex(46, -16);
      vertex(14, -26);
      vertex(0, -16);
      vertex(-14, -26);
      vertex(-46, -16);
      vertex(-26, 4);
    } else {
      vertex(0, 30);
      vertex(22, 18);
      vertex(42, 26);
      vertex(36, -6);
      vertex(18, -24);
      vertex(-18, -24);
      vertex(-36, -6);
      vertex(-42, 26);
      vertex(-22, 18);
    }
    endShape(CLOSE);
    fill(c[0] * 0.45, c[1] * 0.45, c[2] * 0.45);
    rect(-30, -4, 10, 22, 3);
    rect(20, -4, 10, 22, 3);
    // noyau qui change de couleur selon la phase
    const core = [[255, 255, 255], [255, 120, 255], [120, 180, 255], [255, 90, 60]][this.phase];
    noStroke();
    fill(...core);
    circle(0, 2, 16 * pulse);
    fill(255);
    circle(0, 2, 6);
  }
}
