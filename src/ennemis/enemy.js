// =============================================================================
// Enemy — classe de base de tous les ennemis (sous-classe de Vehicle).
// Chaque sous-classe implémente applyBehaviors(game) avec SON algorithme de steering
// et déclare `behavior` (nom affiché) et `source` (dossier du dépôt / section de l'article).
// Réflexe commun : après une bombe, tous les ennemis FUIENT (flee) le point d'explosion.
// =============================================================================
class Enemy extends Vehicle {
  constructor(x, y, opts) {
    super(x, y, opts.maxSpeed, opts.maxForce);
    this.hp = opts.hp;
    this.maxHp = opts.hp;
    this.r = opts.r;
    this.score = opts.score;
    this.col = opts.col;
    this.behavior = opts.behavior;
    this.source = opts.source;
    this.dropChance = opts.dropChance ?? 0.15;
    this.age = 0;
    this.flash = 0;
    this.fireTimer = Math.floor(Math.random() * 60);
    this.fleeTimer = 0;
    this.fleeFrom = null;
    this.entered = false; // devient vrai une fois entré à l'écran
    this.escaped = false;
    this.killed = false;
    this.isBoss = false;
  }

  // Appelée une fois par frame par Game
  run(game) {
    this.age++;
    if (this.flash > 0) this.flash--;
    if (this.fleeTimer > 0) {
      this.fleeTimer--;
      this.applyForce(this.flee(this.fleeFrom, 400).mult(2.5));
    }
    this.applyBehaviors(game);
    this.update();
    if (!this.isOffscreen(0)) this.entered = true;
    if (this.entered && this.isOffscreen(60)) {
      this.alive = false;
      this.escaped = true;
    }
    if (this.alive && this.entered) this.fire(game);
  }

  applyBehaviors(game) {}

  fire(game) {}

  damage(amount) {
    this.hp -= amount;
    this.flash = 4;
    if (this.hp <= 0 && this.alive) {
      this.alive = false;
      this.killed = true;
    }
  }

  // Petit utilitaire : angle vers le joueur
  angleTo(target) {
    return Math.atan2(target.y - this.pos.y, target.x - this.pos.x);
  }

  // Tir visé (éventail de n balles)
  fireFan(game, n, spread, speed, family, colorName, opts = {}) {
    const base = this.angleTo(game.player.pos);
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? base : base - spread / 2 + (spread * i) / (n - 1);
      game.addEnemyBullet(new EnemyBullet(this.pos.x, this.pos.y, a, speed, family, colorName, { owner: this, ...opts }));
    }
  }

  // Anneau de n balles
  fireRing(game, n, speed, family, colorName, offset = 0, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = offset + (Math.PI * 2 * i) / n;
      game.addEnemyBullet(new EnemyBullet(this.pos.x, this.pos.y, a, speed, family, colorName, { owner: this, ...opts }));
    }
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    this.drawBody();
    if (this.flash > 0) {
      noStroke();
      fill(255, 255, 255, 160);
      circle(0, 0, this.r * 2.2);
    }
    pop();
  }

  drawBody() {
    noStroke();
    fill(this.col);
    circle(0, 0, this.r * 2);
  }

  // Étiquette d'algorithme (mode debug)
  drawLabel() {
    push();
    noStroke();
    fill(255, 255, 255, 200);
    textSize(9);
    textAlign(CENTER, TOP);
    text(this.behavior, this.pos.x, this.pos.y + this.r + 4);
    pop();
  }
}
