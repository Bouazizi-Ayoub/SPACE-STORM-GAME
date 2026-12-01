// =============================================================================
// PowerUp — bonus lâché par les ennemis.
// Algorithmes : chute (vitesse désirée vers le bas), puis ARRIVE vers le joueur
//   quand il est proche (aimant), ou SEEK forcé quand le joueur monte dans le
//   quart haut de l'écran / quand les balles sont converties en bonus.
// Types : P = puissance, B = bombe, ★ = points, 1UP = vie.
// =============================================================================
class PowerUp extends Vehicle {
  static TYPES = {
    power: { label: "P", col: [255, 70, 70], size: 14 },
    bomb: { label: "B", col: [80, 220, 120], size: 14 },
    score: { label: "", col: [90, 150, 255], size: 8 },
    life: { label: "1UP", col: [255, 120, 220], size: 18 },
  };

  constructor(x, y, type, magnet = false) {
    super(x, y, 2, 0.18);
    this.type = type;
    this.magnet = magnet;
    this.vel.set(random(-1.2, 1.2), random(-3, -1.5)); // petit saut avant de tomber
    this.r = PowerUp.TYPES[type].size / 2;
    this.life = 900;
  }

  run(game) {
    this.life--;
    const p = game.player;
    const near = p && distSq(this.pos, p.pos) < p.magnetR * p.magnetR;
    if (p && (this.magnet || near || p.pos.y < GAME_H * 0.25)) {
      this.maxSpeed = 10;
      this.maxForce = 1;
      this.applyForce(this.arrive(p.pos, 20));
    } else {
      this.maxSpeed = 2;
      this.applyForce(this.steer(createVector(0, 1.6)));
    }
    this.update();
    if (this.life <= 0 || this.pos.y > GAME_H + 20) this.alive = false;
  }

  show() {
    const t = PowerUp.TYPES[this.type];
    push();
    translate(this.pos.x, this.pos.y);
    rectMode(CENTER);
    noStroke();
    // P = orbe orange, B = orbe bleu (power-up.png d'Ansimuz, 2 images de 16 × 16)
    if (this.type === "power" || this.type === "bomb") {
      const row = this.type === "power" ? 0 : 1;
      if (atlas.drawCell("powerUp", SpriteAtlas.frame(6, 2, this.life), row, 16, 16, 0, 0, 22, 22)) {
        pop();
        return;
      }
    }
    if (this.type === "score") {
      fill(t.col[0], t.col[1], t.col[2], 200);
      rotate(frameCount * 0.1);
      rect(0, 0, t.size, t.size, 2);
    } else {
      fill(t.col[0], t.col[1], t.col[2], 70);
      circle(0, 0, t.size * 1.8);
      stroke(255);
      strokeWeight(1);
      fill(...t.col);
      rect(0, 0, t.size + (this.type === "life" ? 10 : 0), t.size, 3);
      noStroke();
      fill(255);
      textAlign(CENTER, CENTER);
      textSize(this.type === "life" ? 8 : 10);
      textStyle(BOLD);
      text(t.label, 0, 0.5);
    }
    pop();
  }
}
