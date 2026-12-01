// =============================================================================
// EnemyBullet — projectile ennemi (sprites de la planche FoX71).
// Trois variantes de mouvement, toutes par forces :
//  • droit      : aucune force (vitesse initiale conservée)
//  • courbe     : force CENTRIPÈTE perpendiculaire à la vitesse → trajectoire en spirale
//  • chercheur  : SEEK vers le joueur pendant `homing` frames, avec une force très faible
//                 (le joueur peut esquiver au dernier moment)
// =============================================================================
class EnemyBullet extends Vehicle {
  constructor(x, y, angle, speed, family, colorName, opts = {}) {
    super(x, y, speed, opts.homing ? 0.07 : 0);
    this.vel.set(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.family = family;
    this.colorName = colorName;
    this.r = SpriteAtlas.hitRadius(family);
    this.owner = opts.owner || null;
    this.homing = opts.homing || 0;
    this.curve = opts.curve || 0;
    this.scale = opts.scale || 1;
    this.grazed = false;
  }

  run(game) {
    if (this.homing > 0 && game.player) {
      this.homing--;
      this.applyForce(this.seek(game.player.pos));
    }
    if (this.curve !== 0) {
      // force centripète : perpendiculaire à la vitesse, la norme reste ≈ constante (limit)
      this.applyForce(createVector(-this.vel.y * this.curve, this.vel.x * this.curve));
    }
    this.update();
    if (this.isOffscreen(30)) this.alive = false;
  }

  show() {
    atlas.drawShot(this.family, this.colorName, this.pos.x, this.pos.y, this.vel.heading(), this.scale);
  }
}
