// =============================================================================
// Asteroid — obstacle mobile et destructible.
// C'est un Vehicle (règle du projet : un obstacle susceptible de bouger est un Vehicle) :
// dérive vers le bas (vitesse désirée constante) + léger WANDER.
// Les ennemis l'évitent avec OBSTACLE AVOIDANCE ; le joueur doit l'éviter… ou le détruire.
// =============================================================================
class Asteroid extends Vehicle {
  constructor(x, y) {
    super(x, y, 1.3, 0.03);
    this.r = random(16, 34);
    this.hp = Math.round(this.r * 0.7);
    this.drift = createVector(random(-0.5, 0.5), random(0.6, 1.1));
    this.vel.set(this.drift.x, this.drift.y);
    this.angle = random(Math.PI * 2);
    this.spin = random(-0.02, 0.02);
    this.flash = 0;
    this.sprite = Math.random() < 0.6 ? "asteroid1" : "asteroid2"; // pixel art d'Ansimuz
    this.shape = [];
    const n = 9;
    for (let i = 0; i < n; i++) this.shape.push(this.r * random(0.75, 1.1));
  }

  run() {
    this.applyForce(this.steer(this.drift));
    this.applyForce(this.wander(30, 10, 0.2).mult(0.3));
    this.update();
    this.angle += this.spin;
    if (this.flash > 0) this.flash--;
    if (this.pos.y > GAME_H + this.r + 40) this.alive = false;
  }

  damage(amount) {
    this.hp -= amount;
    this.flash = 3;
    if (this.hp <= 0) this.alive = false;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    // aura rouge : obstacle qu'on peut percuter (les astéroïdes du décor n'en ont pas)
    SpriteAtlas.drawDangerAura(this.r, this.spin * 1000);
    rotate(this.angle);
    if (atlas.drawArt(this.sprite, 0, 0, this.r * 2.3, this.r * 2)) {
      if (this.flash > 0) {
        noStroke();
        fill(255, 255, 255, 110);
        circle(0, 0, this.r * 2);
      }
      pop();
      return;
    }
    stroke(150, 130, 110);
    strokeWeight(1.5);
    fill(this.flash > 0 ? 200 : 85, this.flash > 0 ? 190 : 72, this.flash > 0 ? 180 : 62);
    beginShape();
    for (let i = 0; i < this.shape.length; i++) {
      const a = (Math.PI * 2 * i) / this.shape.length;
      vertex(Math.cos(a) * this.shape[i], Math.sin(a) * this.shape[i]);
    }
    endShape(CLOSE);
    noStroke();
    fill(60, 50, 44);
    circle(this.r * 0.25, -this.r * 0.2, this.r * 0.4);
    circle(-this.r * 0.3, this.r * 0.25, this.r * 0.25);
    pop();
  }
}
