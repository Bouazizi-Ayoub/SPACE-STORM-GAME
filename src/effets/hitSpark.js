// =============================================================================
// HitSpark — étincelle d'impact d'une balle du joueur (sprite animé P1_Bullet_Hit,
// 5 images de 14×14). Petit Vehicle qui remonte légèrement (vitesse désirée vers le haut).
// =============================================================================
class HitSpark extends Vehicle {
  constructor(x, y) {
    super(x, y, 1, 0.1);
    this.life = 15;
  }

  run() {
    this.applyForce(this.steer(createVector(0, -0.8)));
    this.update();
    if (--this.life <= 0) this.alive = false;
  }

  show() {
    const frame = Math.min(4, Math.floor((15 - this.life) / 3));
    atlas.drawPlayer("hit", this.pos.x, this.pos.y, -Math.PI / 2, frame, 14, 1.2);
  }
}
