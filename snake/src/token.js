// =============================================================================
// Token — jeton anti-boss (étoile dorée). Apparaît après 10 s de survie face au
// serpent amiral ; l'absorber détruit le boss (+5 points). Reste 10 s puis disparaît.
// Immobile : FREINAGE (steering vers une vitesse nulle).
// =============================================================================
class Token extends Vehicle {
  static LIFETIME = 600;

  constructor(x, y) {
    super(x, y, 1, 0.1);
    this.r = 18;
    this.life = Token.LIFETIME;
    this.phase = 0;
  }

  run() {
    this.applyForce(this.brake());
    this.update();
    this.phase += 0.06;
    if (--this.life <= 0) this.alive = false;
  }

  show() {
    // clignote pendant ses 2 dernières secondes
    if (this.life < 120 && Math.floor(this.life / 6) % 2 === 0) return;
    const pulse = Math.sin(this.phase * 1.5) * 4;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(255, 215, 0, 50);
    circle(0, 0, (this.r + 14 + pulse) * 2);
    rotate(this.phase);
    stroke(255, 230, 120, 160);
    strokeWeight(2);
    for (let i = 0; i < 4; i++) {
      rotate(Math.PI / 4);
      line(-this.r - 10 - pulse, 0, this.r + 10 + pulse, 0);
    }
    stroke(255);
    strokeWeight(1.5);
    fill(255, 200, 0);
    beginShape();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 === 0 ? this.r + pulse : this.r * 0.5;
      const a = (i * Math.PI) / 8;
      vertex(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    endShape(CLOSE);
    noStroke();
    fill(255);
    circle(0, 0, this.r * 0.5);
    pop();
  }
}
