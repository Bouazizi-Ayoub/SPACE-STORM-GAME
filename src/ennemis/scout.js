// =============================================================================
// Scout — éclaireur qui entre en escadrille le long d'une trajectoire.
// Algorithmes : PATH FOLLOWING (prédiction + projection scalaire, 5-2 / 5-3-PathFollowing)
//             + SEPARATION légère entre éclaireurs du même chemin.
// =============================================================================
class Scout extends Enemy {
  constructor(path, level) {
    const start = path.points[0];
    super(start.x, start.y, {
      maxSpeed: 2.6 + level * 0.2,
      maxForce: 0.22,
      hp: 3 + level,
      r: 10,
      score: 120,
      col: color(255, 210, 70),
      behavior: "Path following",
      source: "5-2-PathFollowing · 5-3-PathFollowingComplex",
      dropChance: 0.18,
    });
    this.path = path;
    const dir = p5.Vector.sub(path.points[1], path.points[0]).setMag(this.maxSpeed);
    this.vel.set(dir.x, dir.y);
  }

  applyBehaviors(game) {
    this.applyForce(this.followPath(this.path, 25));
    const mates = game.enemies.filter((e) => e instanceof Scout && e.path === this.path);
    this.applyForce(this.separate(mates, 18).mult(0.8));
  }

  fire(game) {
    if (--this.fireTimer > 0) return;
    this.fireTimer = 100 + Math.floor(Math.random() * 60);
    if (this.pos.y < GAME_H * 0.65) this.fireFan(game, 1, 0, 3 + game.level * 0.2, "ball", "yellow");
  }

  drawBody() {
    // sprite : enemy-medium.png (Ansimuz, 2 images de 32 × 16, orienté vers le bas)
    if (atlas.drawCell("enemyMedium", SpriteAtlas.frame(10), 0, 32, 16, 0, 0, 44, 22)) return;
    rotate(this.facing);
    stroke(90, 60, 0);
    strokeWeight(1);
    fill(this.col);
    beginShape();
    vertex(12, 0);
    vertex(-4, -11);
    vertex(-2, -3);
    vertex(-10, 0);
    vertex(-2, 3);
    vertex(-4, 11);
    endShape(CLOSE);
    noStroke();
    fill(255, 250, 220);
    circle(3, 0, 4);
  }
}
