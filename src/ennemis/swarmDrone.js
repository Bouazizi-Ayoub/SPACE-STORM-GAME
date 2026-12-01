// =============================================================================
// SwarmDrone — drone d'un essaim qui ÉVOLUE (IA adaptative).
// Algorithmes : FLOCKING (separation + alignment + cohesion, 7-Boids)
//             + SEEK au-dessus du joueur (chasse)
//             + EVADE des balles du joueur (esquive, 2-PursueEvade)
//             + WANDER (4-Wander) + CONTAINMENT + OBSTACLE AVOIDANCE
// Les POIDS de ces comportements sont les gènes de son DNA : l'algorithme génétique
// (SwarmEvolution, cf. 8-EvolutionarySteeringBehavior) sélectionne d'une vague à l'autre
// les combinaisons qui survivent le plus longtemps et touchent le plus le joueur.
// =============================================================================
class SwarmDrone extends Enemy {
  static LIFETIME = 1200; // frames avant de repartir

  constructor(x, y, dna, level) {
    super(x, y, {
      maxSpeed: dna.value("maxSpeed"),
      maxForce: 0.16,
      hp: 2 + Math.floor(level / 2),
      r: 8,
      score: 100,
      col: color(80, 220, 255),
      behavior: "Flocking + Evade + Wander (ADN)",
      source: "7-Boids · 2-PursueEvade · 4-Wander · 8-Evolutionary",
      dropChance: 0.1,
    });
    this.dna = dna;
    this.w = {
      separation: dna.value("separation"),
      alignment: dna.value("alignment"),
      cohesion: dna.value("cohesion"),
      hunt: dna.value("hunt"),
      dodge: dna.value("dodge"),
    };
    this.perception = dna.value("perception");
    this.fireDelay = Math.round(160 - 110 * dna.value("fireRate"));
    this.damageDealt = 0;
    this.grazes = 0;
    this.reported = false;
    this.vel.set(0, 2.5);
    // teinte : rouge = chasseur, bleu = esquiveur
    const hunter = this.w.hunt / 2;
    this.col = color(80 + 175 * hunter, 200 - 60 * hunter, 255 - 175 * hunter);
  }

  applyBehaviors(game) {
    const flock = game.swarm;
    if (this.age > SwarmDrone.LIFETIME) {
      // fin de mission : l'essaim repart par le haut (seek hors écran)
      this.applyForce(this.seek(createVector(this.pos.x, -120)));
      this.applyForce(this.separate(flock, 20));
      return;
    }
    this.applyForce(this.separate(flock, 22).mult(this.w.separation));
    this.applyForce(this.align(flock, this.perception).mult(this.w.alignment));
    this.applyForce(this.cohesion(flock, this.perception).mult(this.w.cohesion));
    if (game.player) {
      const spot = createVector(game.player.pos.x, Math.max(60, game.player.pos.y - 200));
      this.applyForce(this.seek(spot).mult(this.w.hunt));
    }
    const threat = game.nearestPlayerBullet(this.pos, this.perception);
    if (threat) this.applyForce(this.evade(threat, this.perception, 8).mult(this.w.dodge));
    this.applyForce(this.wander(40, 18, 0.4).mult(0.35));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H * 0.7, 30).mult(2));
    this.applyForce(this.avoid(game.asteroids, 50).mult(2));
  }

  fire(game) {
    if (this.age > SwarmDrone.LIFETIME) return;
    if (--this.fireTimer > 0) return;
    this.fireTimer = this.fireDelay;
    this.fireFan(game, 1, 0, 2.8 + game.level * 0.15, "smallBall", "sky");
  }

  drawBody() {
    rotate(this.facing);
    // sprite : enemy-small.png (Ansimuz) teinté selon les gènes (rouge = chasseur, bleu = esquiveur)
    const c = [red(this.col), green(this.col), blue(this.col)];
    if (atlas.drawCell("enemySmall", SpriteAtlas.frame(12, 2, this.age), 0, 16, 16, 0, 0, 22, 22, -Math.PI / 2, c)) return;
    stroke(255, 255, 255, 120);
    strokeWeight(1);
    fill(this.col);
    quad(10, 0, 0, -7, -8, 0, 0, 7);
    noStroke();
    fill(255);
    circle(2, 0, 3);
  }
}
