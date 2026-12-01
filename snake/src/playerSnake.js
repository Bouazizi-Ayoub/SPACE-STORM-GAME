// =============================================================================
// PlayerSnake — le serpent-vaisseau du joueur. La tête EST ce Vehicle ; le corps est
// une chaîne de SnakeSegment.
// Algorithmes : ARRIVE vers la souris (freinage dans `slowRadius`, 3-Arrival)
//             + OBSTACLE AVOIDANCE (aide à contourner les astéroïdes)
//             + CONTAINMENT (reste dans le terrain)
// Chaque orbe mangé ajoute un anneau (la longueur change, pas la corpulence).
// =============================================================================
class PlayerSnake extends Vehicle {
  static START_LENGTH = 8;

  constructor(x, y) {
    super(x, y, 6.5, 0.45);
    this.r = 13;
    this.slowRadius = 90;
    this.spacing = 14;
    this.segments = [];
    this.vel.set(0, -1);
    for (let i = 1; i < PlayerSnake.START_LENGTH; i++) this.addSegment();
  }

  addSegment() {
    const last = this.segments[this.segments.length - 1] || this;
    this.segments.push(new SnakeSegment(last.pos.x, last.pos.y + 6, this.r * 0.85));
  }

  grow(n = 1) {
    for (let i = 0; i < n; i++) this.addSegment();
  }

  get length() {
    return this.segments.length + 1;
  }

  applyBehaviors(target, obstacles) {
    this.applyForce(this.arrive(target, this.slowRadius));
    this.applyForce(this.avoid(obstacles, 50).mult(1.2));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H, 20).mult(2));
  }

  update() {
    super.update();
    let leader = this;
    for (const seg of this.segments) {
      seg.follow(leader, this.spacing);
      seg.update();
      leader = seg;
    }
  }

  // Collision de la tête avec une entité (pos + r)
  touches(o, k = 1) {
    const rr = (this.r + o.r) * k;
    return distSq(this.pos, o.pos) < rr * rr;
  }

  show() {
    push();
    // corps : plaques aux couleurs du vaisseau ship.png (cuivre → rouge sombre, cœur cyan), de la queue à la tête
    const n = this.segments.length;
    for (let i = n - 1; i >= 0; i--) {
      const s = this.segments[i];
      const t = i / Math.max(1, n);
      const rad = this.r * (0.9 - 0.4 * t);
      stroke(60, 20, 25);
      strokeWeight(1);
      fill(230 - 110 * t, 130 - 95 * t, 70 - 30 * t);
      circle(s.pos.x, s.pos.y, rad * 2);
      noStroke();
      fill(90, 220, 255, 200);
      circle(s.pos.x, s.pos.y, rad * 0.55);
    }
    pop();
    this.drawHead();
  }

  drawHead() {
    // sprite ship.png (Ansimuz, pointe vers le haut → cap + 90°), flamme animée
    const f = SpriteAtlas.frame(12);
    if (atlas.drawCell("ship", 2, f, 16, 24, this.pos.x, this.pos.y, this.r * 2.2, this.r * 3.3, this.facing + Math.PI / 2)) return;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.facing);
    const r = this.r;
    // flamme du réacteur (derrière la tête)
    noStroke();
    const flame = 6 + Math.random() * 5 + this.vel.mag();
    fill(255, 140, 40, 180);
    triangle(-r * 0.9, -4, -r * 0.9, 4, -r * 0.9 - flame, 0);
    // carlingue en pointe
    stroke(20, 40, 80);
    strokeWeight(1.5);
    fill(70, 160, 255);
    beginShape();
    vertex(r * 1.5, 0);
    vertex(r * 0.3, -r * 0.55);
    vertex(-r * 0.6, -r * 1.1);
    vertex(-r * 0.9, -r * 0.4);
    vertex(-r * 0.9, r * 0.4);
    vertex(-r * 0.6, r * 1.1);
    vertex(r * 0.3, r * 0.55);
    endShape(CLOSE);
    // cockpit
    noStroke();
    fill(200, 240, 255);
    ellipse(r * 0.35, 0, r * 0.9, r * 0.5);
    pop();
  }

  drawDebug() {
    for (const s of this.segments) s.drawDebug();
    super.drawDebug();
  }
}
