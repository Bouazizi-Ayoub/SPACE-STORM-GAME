// =============================================================================
// ScorePopup — score animé flottant : ARRIVE vers un point situé au-dessus, puis fondu.
// =============================================================================
class ScorePopup extends Vehicle {
  constructor(x, y, label, col = [255, 255, 255], size = 12) {
    super(x, y, 3, 0.3);
    this.target = createVector(x, y - 40);
    this.label = label;
    this.col = col;
    this.size = size;
    this.life = 55;
  }

  run() {
    this.applyForce(this.arrive(this.target, 40));
    this.update();
    if (--this.life <= 0) this.alive = false;
  }

  show() {
    push();
    noStroke();
    fill(this.col[0], this.col[1], this.col[2], Math.min(255, this.life * 8));
    textAlign(CENTER, CENTER);
    textSize(this.size);
    textStyle(BOLD);
    text(this.label, this.pos.x, this.pos.y);
    pop();
  }
}
