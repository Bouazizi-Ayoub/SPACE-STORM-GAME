// =============================================================================
// HomingMissile — missile à tête chercheuse du joueur.
// Algorithme : PURSUIT (cf. 2-PursueEvade) sur l'ennemi le plus proche, avec une force
// limitée : le missile décrit de belles courbes au lieu de tourner instantanément.
// Sprite : laser long de laser-bolts.png (Ansimuz) teinté orange ; repli P1_Hyper_Bullet.
// =============================================================================
class HomingMissile extends Vehicle {
  constructor(x, y, angle) {
    super(x, y, 7.5, 0.38);
    this.vel.set(Math.cos(angle) * 4, Math.sin(angle) * 4);
    this.r = 7;
    this.damage = 3;
    this.life = 150;
    this.target = null;
  }

  run(game) {
    this.life--;
    if (!this.target || !this.target.alive) this.target = game.nearestEnemy(this.pos);
    if (this.target) this.applyForce(this.pursue(this.target, 15));
    else this.applyForce(this.steer(createVector(0, -this.maxSpeed))); // pas de cible : tout droit
    this.update();
    if (this.life <= 0 || this.isOffscreen(30)) this.alive = false;
  }

  show() {
    const a = this.vel.heading() + Math.PI / 2;
    if (atlas.drawCell("laser", SpriteAtlas.frame(12), 1, 16, 16, this.pos.x, this.pos.y, 30, 30, a, [255, 170, 80])) return;
    atlas.drawPlayer("hyper", this.pos.x, this.pos.y, this.vel.heading(), Math.floor(frameCount / 4), 32, 0.55);
  }
}
