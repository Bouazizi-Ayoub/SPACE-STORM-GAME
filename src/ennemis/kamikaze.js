// =============================================================================
// Kamikaze — fonce sur le joueur.
// Algorithmes : PURSUIT (vise la position future du joueur, 2-PursueEvade)
//             + SEPARATION (ne s'agglutinent pas, 7-Boids)
//             + OBSTACLE AVOIDANCE (contourne les astéroïdes, 6-ObstacleAvoidance)
// =============================================================================
class Kamikaze extends Enemy {
  constructor(x, y, level) {
    super(x, y, {
      maxSpeed: 2.8 + level * 0.35,
      maxForce: 0.11,
      hp: 3 + level,
      r: 10,
      score: 150,
      col: color(255, 80, 70),
      behavior: "Pursuit + Separation + Avoid",
      source: "2-PursueEvade · 7-Boids · 6-ObstacleAvoidance",
      dropChance: 0.12,
    });
    this.level = level;
    this.vel.set(0, 2);
  }

  applyBehaviors(game) {
    if (game.player) this.applyForce(this.pursue(game.player, 25));
    this.applyForce(this.separate(game.enemies, 28).mult(1.5));
    this.applyForce(this.avoid(game.asteroids, 70).mult(2.5));
  }

  // À partir du niveau 2, il éclate en anneau de balles en mourant
  onDeath(game) {
    if (this.level >= 2 && this.killed) this.fireRing(game, 6 + this.level, 2.2, "smallBall", "red", Math.random());
  }

  drawBody() {
    rotate(this.facing);
    // sprite : enemy-small.png (Ansimuz), orienté vers le bas → −90° pour pointer vers le cap ; teinté rouge
    if (atlas.drawCell("enemySmall", SpriteAtlas.frame(12), 0, 16, 16, 0, 0, 28, 28, -Math.PI / 2, [255, 140, 120])) return;
    noStroke();
    fill(255, 160, 60, 180);
    triangle(-10, -4, -10, 4, -16 - Math.random() * 6, 0);
    stroke(80, 0, 0);
    strokeWeight(1);
    fill(this.col);
    triangle(14, 0, -10, -10, -10, 10);
    fill(255, 220, 220);
    circle(2, 0, 5);
  }
}
