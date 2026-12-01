// =============================================================================
// EnergyOrb — orbe d'énergie à manger (+1 point, +1 anneau) : orbe orange animé de
// power-up.png (Ansimuz), comme les bonus de Space Storm. Dérive lentement : WANDER + CONTAINMENT.
// =============================================================================
class EnergyOrb extends Vehicle {
  constructor(x, y) {
    super(x, y, 0.7, 0.03);
    this.r = 10;
    this.vel = p5.Vector.random2D().mult(0.5);
    this.phase = random(Math.PI * 2);
  }

  run() {
    this.applyForce(this.wander(30, 12, 0.3));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H, 40).mult(2));
    this.update();
    this.phase += 0.08;
  }

  show() {
    const pulse = Math.sin(this.phase) * 2;
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(255, 170, 80, 50);
    circle(0, 0, (this.r + 7 + pulse) * 2);
    if (atlas.drawCell("powerUp", SpriteAtlas.frame(6, 2, Math.floor(this.phase * 10)), 0, 16, 16, 0, 0, 26, 26)) {
      pop();
      return;
    }
    fill(90, 150, 255, 60);
    circle(0, 0, (this.r + 6 + pulse) * 2);
    rotate(this.phase * 0.6);
    rectMode(CENTER);
    stroke(255);
    strokeWeight(1);
    fill(90, 150, 255);
    rect(0, 0, this.r * 1.4, this.r * 1.4, 3);
    noStroke();
    fill(220, 235, 255);
    rect(0, 0, this.r * 0.6, this.r * 0.6, 2);
    pop();
  }
}
