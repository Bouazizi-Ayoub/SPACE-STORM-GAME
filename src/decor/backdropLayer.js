// =============================================================================
// BackdropLayer — calque de décor en pixel art (nébuleuse, champ d'étoiles, désert).
//  • mode "cover" : image fixe qui couvre tout le terrain (recadrée, sans déformation).
//  • mode "tile"  : image répétée qui défile vers le bas, comme le shader auto_scroller
//    du projet Godot de référence. C'est un Vehicle à vitesse désirée constante
//    (steering vers (0, speed)) ; son décalage reboucle sur la hauteur d'une tuile.
// =============================================================================
class BackdropLayer extends Vehicle {
  constructor(key, opts = {}) {
    super(0, 0, opts.speed || 0.0001, 0.05);
    this.key = key;
    this.mode = opts.mode || "tile";
    this.scale = opts.scale || 2;
    this.speed = opts.speed || 0;
    this.alpha = opts.alpha ?? 255;
    this.tintRgb = opts.tint || [255, 255, 255];
    this.vel.set(0, this.speed);
  }

  run(boost = 1) {
    if (this.speed <= 0) return;
    this.maxSpeed = this.speed * boost;
    this.applyForce(this.steer(createVector(0, this.speed * boost)));
    this.update();
  }

  show(w, h) {
    const img = atlas.art[this.key];
    if (!img) return false;
    push();
    tint(...this.tintRgb, this.alpha);
    if (this.mode === "cover") {
      const k = Math.max(w / img.width, h / img.height);
      const sw = w / k;
      const sh = h / k;
      image(img, 0, 0, w, h, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh);
    } else {
      const tw = img.width * this.scale;
      const th = img.height * this.scale;
      const oy = ((this.pos.y % th) + th) % th; // décalage rebouclé
      for (let y = oy - th; y < h; y += th) {
        for (let x = 0; x < w; x += tw) image(img, x, y, tw, th);
      }
    }
    pop();
    return true;
  }
}
