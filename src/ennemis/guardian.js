// =============================================================================
// Guardian — garde du corps (du boss ou d'une canonnière escortée) : se place entre vous
// et son protégé pour absorber vos tirs.
// Algorithmes : INTERPOSE (milieu des positions futures joueur / boss — article de Reynolds)
//             + SEPARATION entre gardiens (7-Boids)
// =============================================================================
class Guardian extends Enemy {
  constructor(x, y, boss, level) {
    super(x, y, {
      maxSpeed: 4,
      maxForce: 0.3,
      hp: 16 + level * 6,
      r: 12,
      score: 300,
      col: color(80, 140, 255),
      behavior: "Interpose + Separation",
      source: "article (Interpose) · 7-Boids",
      dropChance: 0.2,
    });
    this.boss = boss;
  }

  applyBehaviors(game) {
    if (!this.boss.alive) {
      if (this.boss.escaped) {
        // le protégé est reparti : l'escorte le suit hors de l'écran (seek)
        this.applyForce(this.seek(createVector(this.pos.x, -200)));
        return;
      }
      this.alive = false; // le protégé est tombé : ses gardes se désintègrent
      this.killed = true;
      return;
    }
    if (game.player) this.applyForce(this.interpose(game.player, this.boss));
    const mates = game.enemies.filter((e) => e instanceof Guardian);
    this.applyForce(this.separate(mates, 42).mult(1.8));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H, 20));
  }

  drawBody() {
    noStroke();
    fill(80, 140, 255, 60);
    circle(0, 0, this.r * 3);
    // sprite : enemy-medium.png (Ansimuz) teinté bleu ; repli : disque
    if (!atlas.drawCell("enemyMedium", SpriteAtlas.frame(10), 0, 32, 16, 0, 0, 36, 18, 0, [140, 180, 255])) {
      stroke(200, 220, 255);
      strokeWeight(1.5);
      fill(this.col);
      circle(0, 0, this.r * 2);
    }
    // arc de bouclier tourné vers le bas (vers le joueur)
    noFill();
    stroke(180, 230, 255);
    strokeWeight(3);
    arc(0, 0, this.r * 2.8, this.r * 2.8, Math.PI * 0.15, Math.PI * 0.85);
  }
}
