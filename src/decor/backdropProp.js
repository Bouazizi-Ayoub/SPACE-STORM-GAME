// =============================================================================
// BackdropProp — élément de décor qui dérive (planète, astéroïde lointain, nuage).
// Vehicle à vitesse désirée constante vers le bas (parallaxe : plus lent = plus loin) ;
// une fois sorti par le bas, il réapparaît plus haut à une abscisse aléatoire
// (téléportation autorisée, comme TextureClouds.gd dans le projet Godot de référence).
// =============================================================================
class BackdropProp extends Vehicle {
  constructor(key, w, h, opts = {}) {
    super(0, 0, opts.speed || 0.3, 0.05);
    this.key = key;
    this.areaW = w;
    this.areaH = h;
    this.scale = opts.scale || 2;
    this.speed = opts.speed || 0.3;
    this.alpha = opts.alpha ?? 255;
    this.spin = opts.spin || 0;
    this.angle = Math.random() * Math.PI * 2;
    this.fullWidth = !!opts.fullWidth; // nuages : toute la largeur, centrés
    this.respawn(Math.random() * h); // répartis sur l'écran au départ
    this.vel.set(0, this.speed);
  }

  get size() {
    const img = atlas.art[this.key];
    if (!img) return { w: 40, h: 40 };
    const k = this.fullWidth ? this.areaW / img.width : this.scale;
    return { w: img.width * k, h: img.height * k };
  }

  respawn(y) {
    const s = this.size;
    this.pos.set(this.fullWidth ? this.areaW / 2 : random(s.w * 0.3, this.areaW - s.w * 0.3), y);
  }

  run(boost = 1) {
    this.maxSpeed = this.speed * boost;
    this.applyForce(this.steer(createVector(0, this.speed * boost)));
    this.update();
    this.angle += this.spin;
    const s = this.size;
    if (this.pos.y - s.h / 2 > this.areaH) this.respawn(-s.h / 2 - random(0, this.areaH * 0.6));
  }

  show() {
    const img = atlas.art[this.key];
    if (!img) return;
    const s = this.size;
    push();
    translate(this.pos.x, this.pos.y);
    if (this.spin) rotate(this.angle);
    imageMode(CENTER);
    tint(255, this.alpha);
    image(img, 0, 0, s.w, s.h);
    pop();
  }
}
