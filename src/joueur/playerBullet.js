// =============================================================================
// PlayerBullet — balle du joueur : vitesse initiale, aucune force ensuite
// (mouvement rectiligne uniforme = cas particulier du modèle de véhicule).
// Sprites : laser-bolts.png d'Ansimuz (laser long pour le vaisseau, orbe pour les drones) ;
// repli sur les P1 Bullet_*.png.
// =============================================================================
class PlayerBullet extends Vehicle {
  constructor(x, y, angle, speed, sprite, damage) {
    super(x, y, speed, 0);
    this.vel.set(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.sprite = sprite;
    this.damage = damage;
    this.r = 5;
  }

  run() {
    this.update();
    if (this.isOffscreen(20)) this.alive = false;
  }

  static TINTS = { yellow: null, pink: [255, 150, 210], green: [140, 255, 180] };

  show() {
    const a = this.vel.heading() + Math.PI / 2; // les lasers pointent vers le haut sur la planche
    const f = SpriteAtlas.frame(12, 2, Math.floor(this.pos.x));
    const ok =
      this.sprite === "green"
        ? atlas.drawCell("laser", 0, 0, 16, 16, this.pos.x, this.pos.y, 18, 18, 0, PlayerBullet.TINTS.green)
        : atlas.drawCell("laser", f, 1, 16, 16, this.pos.x, this.pos.y, 26, 26, a, PlayerBullet.TINTS[this.sprite]);
    if (!ok) atlas.drawPlayer(this.sprite, this.pos.x, this.pos.y, this.vel.heading(), 0, 0, 0.9);
  }
}
