// =============================================================================
// Particle — éclat d'explosion : vitesse initiale radiale (fuite du centre),
// puis FREINAGE (steering vers une vitesse nulle) et fondu.
// =============================================================================
class Particle extends Vehicle {
  constructor(x, y, col, speed = 4, life = 40) {
    super(x, y, speed, 0.08);
    const a = Math.random() * Math.PI * 2;
    const s = Math.random() * speed;
    this.vel.set(Math.cos(a) * s, Math.sin(a) * s);
    this.col = col;
    this.life = life;
    this.maxLife = life;
    this.size = random(2, 5);
  }

  run() {
    this.applyForce(this.brake());
    this.update();
    if (--this.life <= 0) this.alive = false;
  }

  show() {
    const k = this.life / this.maxLife;
    push();
    noStroke();
    fill(this.col[0], this.col[1], this.col[2], 255 * k);
    circle(this.pos.x, this.pos.y, this.size * (0.5 + k));
    pop();
  }
}
