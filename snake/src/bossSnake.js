// =============================================================================
// BossSnake — serpent amiral ennemi (niveaux 4 à 10), aux couleurs du boss de Space Storm.
// Algorithmes : SEEK vers la tête du joueur (chasse)
//             + OBSTACLE AVOIDANCE (contourne les astéroïdes)
//             + CONTAINMENT (reste dans le terrain)
//             ; corps = chaîne de SnakeSegment (ARRIVE derrière le maillon précédent).
// Détruit par le jeton (Token), il réapparaît 5 s plus tard dans un coin éloigné.
// =============================================================================
class BossSnake extends Vehicle {
  static RESPAWN_FRAMES = 300;

  constructor(x, y, length, speed) {
    super(x, y, speed, 0.42);
    this.r = 17;
    this.length = length;
    this.spacing = 16;
    this.dead = false;
    this.respawnTimer = 0;
    this.age = 0;
    this.initBody(x, y);
  }

  initBody(x, y) {
    this.pos.set(x, y);
    this.vel.set(0, 0);
    this.segments = [];
    for (let i = 1; i < this.length; i++) {
      this.segments.push(new SnakeSegment(x - i * 12, y, this.r * 0.85, this.maxSpeed * 1.6, 1.2));
    }
  }

  kill() {
    this.dead = true;
    this.respawnTimer = BossSnake.RESPAWN_FRAMES;
  }

  // Compte à rebours de réapparition ; renvoie true au moment où le boss revient
  tickRespawn(player) {
    if (!this.dead || --this.respawnTimer > 0) return false;
    // coin le plus éloigné du joueur
    const x = player.pos.x < GAME_W / 2 ? GAME_W - 90 : 90;
    const y = player.pos.y < GAME_H / 2 ? GAME_H - 90 : 90;
    this.initBody(x, y);
    this.dead = false;
    return true;
  }

  applyBehaviors(player, obstacles) {
    this.age++;
    this.applyForce(this.seek(player.pos));
    this.applyForce(this.avoid(obstacles, 60).mult(1.5));
    this.applyForce(this.boundaries(0, 0, GAME_W, GAME_H, 30).mult(2));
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

  show() {
    if (this.dead) return;
    push();
    const n = this.segments.length;
    for (let i = n - 1; i >= 0; i--) {
      const s = this.segments[i];
      const t = i / Math.max(1, n);
      const rad = this.r * (0.9 - 0.35 * t);
      stroke(60, 20, 80);
      strokeWeight(1.5);
      fill(235 - 140 * t, 140 - 95 * t, 215 - 95 * t); // rose → violet (couleurs d'enemy-big.png)
      circle(s.pos.x, s.pos.y, rad * 2);
      noStroke();
      fill(90, 220, 255, 170);
      circle(s.pos.x, s.pos.y, rad * 0.5);
    }

    // tête : halo pulsant + coque du vaisseau amiral
    translate(this.pos.x, this.pos.y);
    const pulse = 1 + Math.sin(this.age * 0.12) * 0.08;
    noStroke();
    fill(190, 90, 230, 60);
    circle(0, 0, this.r * 3.4 * pulse);
    // sprite enemy-big.png (Ansimuz, orienté vers le bas → cap − 90°)
    if (atlas.drawCell("enemyBig", SpriteAtlas.frame(8), 0, 32, 32, 0, 0, this.r * 3.2, this.r * 3.2, this.facing - Math.PI / 2)) {
      pop();
      return;
    }
    rotate(this.facing);
    const r = this.r;
    stroke(60, 20, 80);
    strokeWeight(2);
    fill(190, 90, 230);
    beginShape();
    vertex(r * 1.5, 0);
    vertex(r * 0.6, -r * 0.8);
    vertex(-r * 0.4, -r * 1.2);
    vertex(-r, -r * 0.5);
    vertex(-r, r * 0.5);
    vertex(-r * 0.4, r * 1.2);
    vertex(r * 0.6, r * 0.8);
    endShape(CLOSE);
    // yeux jaunes à pupille fendue
    noStroke();
    fill(255, 230, 0);
    circle(r * 0.45, -r * 0.45, r * 0.5);
    circle(r * 0.45, r * 0.45, r * 0.5);
    fill(0);
    rectMode(CENTER);
    rect(r * 0.5, -r * 0.45, 2.5, r * 0.38);
    rect(r * 0.5, r * 0.45, 2.5, r * 0.38);
    // noyau
    fill(255, 120, 255);
    circle(-r * 0.3, 0, r * 0.45 * pulse);
    pop();
  }

  drawDebug() {
    if (this.dead) return;
    for (const s of this.segments) s.drawDebug();
    super.drawDebug();
  }
}
