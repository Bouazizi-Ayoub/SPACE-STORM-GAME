// =============================================================================
// Gunship — canonnière lourde qui prend position et ESQUIVE vos tirs.
// Algorithmes : ARRIVE vers son poste de tir (3-Arrival)
//             + EVADE de la balle du joueur la plus proche (2-PursueEvade)
//             + CONTAINMENT (reste dans la moitié haute)
// Après ~15 s elle repart (seek hors écran).
// =============================================================================
class Gunship extends Enemy {
  constructor(x, station, level) {
    super(x, -40, {
      maxSpeed: 2.4,
      maxForce: 0.12,
      hp: 28 + level * 10,
      r: 17,
      score: 800,
      col: color(90, 230, 120),
      behavior: "Arrive + Evade + Containment",
      source: "3-Arrival · 2-PursueEvade · article (Containment)",
      dropChance: 0.5,
    });
    this.station = station;
    this.level = level;
    this.burst = 0;
  }

  applyBehaviors(game) {
    if (this.age > 900) {
      this.applyForce(this.seek(createVector(this.pos.x, -200)));
      return;
    }
    this.applyForce(this.arrive(this.station, 120));
    const threat = game.nearestPlayerBullet(this.pos, 90);
    if (threat) this.applyForce(this.evade(threat, 90, 6).mult(2.2));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H * 0.5, 40).mult(1.5));
  }

  fire(game) {
    if (this.age > 900 || this.pos.y < 20) return;
    if (--this.fireTimer > 0) return;
    // rafale de 3 éventails, puis pause
    this.fireFan(game, 5 + this.level, 0.9, 3 + this.level * 0.25, "rice", "green");
    if (this.level >= 2) this.fireRing(game, 10, 1.8, "auraBall", "green", Math.random());
    this.burst++;
    this.fireTimer = this.burst % 3 === 0 ? 90 : 14;
  }

  drawBody() {
    // sprite : enemy-big.png (Ansimuz, 2 images de 32 × 32, orienté vers le bas)
    if (atlas.drawCell("enemyBig", SpriteAtlas.frame(8), 0, 32, 32, 0, 0, this.r * 3, this.r * 3)) {
      this.drawHpBar();
      return;
    }
    stroke(10, 60, 20);
    strokeWeight(1.5);
    fill(this.col);
    beginShape();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      vertex(Math.cos(a) * this.r, Math.sin(a) * this.r);
    }
    endShape(CLOSE);
    fill(30, 90, 40);
    rectMode(CENTER);
    rect(-9, 10, 5, 12);
    rect(9, 10, 5, 12);
    fill(200, 255, 210);
    circle(0, 0, 10);
    this.drawHpBar();
  }

  drawHpBar() {
    rectMode(CENTER);
    noStroke();
    fill(60);
    rect(0, -this.r - 6, 30, 3);
    fill(120, 255, 140);
    rect(-15 + (15 * this.hp) / this.maxHp, -this.r - 6, (30 * this.hp) / this.maxHp, 3);
  }
}
