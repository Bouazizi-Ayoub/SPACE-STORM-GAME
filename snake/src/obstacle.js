// =============================================================================
// Obstacle — astéroïde du jeu du serpent (même apparence que dans Space Storm).
// Fixe : FREINAGE (steering vers une vitesse nulle).
// Mobile (à partir du niveau 3) : patrouille par WANDER + CONTAINMENT.
// Le percuter avec la tête coûte une vie.
// =============================================================================
class Obstacle extends Vehicle {
  constructor(x, y, r, moving = false, speed = 1.5) {
    super(x, y, speed, 0.05);
    this.r = r;
    this.moving = moving;
    if (moving) this.vel = p5.Vector.random2D().mult(speed);
    this.angle = random(Math.PI * 2);
    this.spin = random(-0.015, 0.015);
    this.sprite = Math.random() < 0.6 ? "asteroid1" : "asteroid2"; // pixel art d'Ansimuz
    this.shape = [];
    for (let i = 0; i < 10; i++) this.shape.push(random(0.78, 1.08));
  }

  run() {
    if (this.moving) {
      this.applyForce(this.wander(50, 20, 0.3));
      this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H, 50).mult(2));
    } else {
      this.applyForce(this.brake());
    }
    this.update();
    this.angle += this.spin;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    // aura rouge : obstacle qu'on peut percuter (les astéroïdes du décor n'en ont pas) ;
    // elle pulse plus vite sur les astéroïdes mobiles
    SpriteAtlas.drawDangerAura(this.r, this.spin * 1000, this.moving ? 0.16 : 0.07);
    rotate(this.angle);
    if (atlas.drawArt(this.sprite, 0, 0, this.r * 2.3, this.r * 2)) {
      pop();
      return;
    }
    stroke(150, 130, 110);
    strokeWeight(1.5);
    fill(85, 72, 62);
    beginShape();
    for (let i = 0; i < this.shape.length; i++) {
      const a = (Math.PI * 2 * i) / this.shape.length;
      vertex(Math.cos(a) * this.r * this.shape[i], Math.sin(a) * this.r * this.shape[i]);
    }
    endShape(CLOSE);
    noStroke();
    fill(60, 50, 44);
    circle(this.r * 0.25, -this.r * 0.2, this.r * 0.4);
    circle(-this.r * 0.3, this.r * 0.25, this.r * 0.25);
    pop();
  }
}
