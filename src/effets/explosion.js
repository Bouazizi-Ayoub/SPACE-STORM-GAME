// =============================================================================
// Explosion — explosion animée (explosion.png d'Ansimuz : 5 images de 16 × 16).
// Vehicle qui hérite de la vitesse de l'objet détruit puis FREINE (steering vers une
// vitesse nulle) pendant que l'animation se joue.
// =============================================================================
class Explosion extends Vehicle {
  static FRAMES = 5;
  static FRAME_TIME = 5; // frames de jeu par image d'animation

  constructor(x, y, size = 40, vx = 0, vy = 0) {
    super(x, y, 4, 0.15);
    this.size = size;
    this.vel.set(vx * 0.4, vy * 0.4);
    this.age = 0;
  }

  run() {
    this.applyForce(this.brake());
    this.update();
    if (++this.age >= Explosion.FRAMES * Explosion.FRAME_TIME) this.alive = false;
  }

  show() {
    const f = Math.min(Explosion.FRAMES - 1, Math.floor(this.age / Explosion.FRAME_TIME));
    if (atlas.drawCell("explosion", f, 0, 16, 16, this.pos.x, this.pos.y, this.size, this.size)) return;
    // repli vectoriel : anneau qui s'agrandit
    push();
    noFill();
    stroke(255, 200, 90, 255 * (1 - f / Explosion.FRAMES));
    strokeWeight(3);
    circle(this.pos.x, this.pos.y, this.size * (0.3 + f * 0.2));
    pop();
  }
}
