// =============================================================================
// OptionDrone — drone d'escorte du joueur.
// Algorithme : OFFSET PURSUIT / LEADER FOLLOWING (article de Reynolds)
//   arrive vers un point fixé dans le repère local du joueur + séparation entre drones.
// En mode focus, la formation se resserre devant le vaisseau.
// =============================================================================
class OptionDrone extends Vehicle {
  static OFFSETS_WIDE = [[-34, 6], [34, 6], [-62, 24], [62, 24]];
  static OFFSETS_FOCUS = [[-14, -16], [14, -16], [-26, 2], [26, 2]];

  constructor(x, y, index) {
    super(x, y, 9, 0.9);
    this.index = index;
    this.r = 6;
    this.spin = Math.random() * Math.PI * 2;
  }

  applyBehaviors(leader, options) {
    const table = leader.focus ? OptionDrone.OFFSETS_FOCUS : OptionDrone.OFFSETS_WIDE;
    // un drone seul se place derrière le vaisseau (ou devant en focus), dans l'axe
    const o = options.length === 1 ? [0, leader.focus ? -22 : 24] : table[this.index % table.length];
    // offset.x = côté, offset.y = derrière le leader
    const follow = this.offsetPursuit(leader, { x: o[0], y: o[1] }, 50);
    const sep = this.separate(options, 14).mult(0.6);
    this.applyForce(follow);
    this.applyForce(sep);
    this.spin += 0.15;
  }

  shoot(game, focus) {
    const side = this.index % 2 === 0 ? -1 : 1;
    const angle = -Math.PI / 2 + (focus ? 0 : side * 0.08);
    game.addPlayerBullet(new PlayerBullet(this.pos.x, this.pos.y - 6, angle, 12, "green", 0.6));
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(80, 255, 170, 60);
    circle(0, 0, 18);
    rotate(this.spin);
    fill(80, 255, 170);
    rectMode(CENTER);
    rect(0, 0, 8, 8, 2);
    fill(255);
    circle(0, 0, 4);
    pop();
  }
}
