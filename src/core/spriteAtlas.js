// =============================================================================
// SpriteAtlas — accès aux images du dossier Assets/ (balles/, sprites/, decors/)
//  • FoxShotSheet.png : planche de projectiles de "FoX71" (crédit obligatoire, voir README).
//    Les rectangles ont été relevés dans le script Danmakufu FoX_shot.txt fourni avec la planche.
//  • P1 *.png : projectiles du joueur.
//  • sprites/*.png et decors/*.png : thème graphique du jeu, packs CC0 de Luis Zuno (Ansimuz) —
//      « Spaceship Shooter » (vaisseau, ennemis, lasers, explosion, bonus, désert, nuages)
//      et « Space Background » (nébuleuses, étoiles, planètes, astéroïdes).
//    Les planches animées sont découpées en cellules (drawCell), comme les AtlasTexture
//    du projet Godot de référence (SpaceshipShooterGodot).
// Si une image ne se charge pas (page ouverte en file:// sans serveur), on dessine
// une forme vectorielle de remplacement : le jeu reste jouable.
// =============================================================================
class SpriteAtlas {
  // Couleurs de la planche, dans l'ordre des colonnes
  static COLORS = ["red", "orange", "yellow", "green", "sky", "blue", "purple", "white"];
  static RGB = {
    red: [250, 70, 60],
    orange: [243, 163, 27],
    yellow: [255, 240, 64],
    green: [120, 230, 80],
    sky: [140, 240, 230],
    blue: [70, 120, 255],
    purple: [200, 90, 220],
    white: [255, 255, 255],
  };

  // Familles de projectiles : x/y du 1er sprite, taille, pas horizontal, rayon de collision,
  // et si le sprite doit être orienté selon la direction (pointe vers le haut sur la planche).
  static FAMILIES = {
    smallBall: { x: 4, y: 4, w: 8, h: 8, step: 16, hit: 3, orient: false },
    ball: { x: 0, y: 16, w: 16, h: 16, step: 16, hit: 5, orient: false },
    auraBall: { x: 0, y: 32, w: 16, h: 16, step: 16, hit: 5, orient: false },
    rice: { x: 1, y: 51, w: 5, h: 12, step: 7, hit: 2.5, orient: true },
    arrow: { x: 1, y: 65, w: 7, h: 12, step: 9, hit: 3, orient: true },
    spike: { x: 1, y: 81, w: 13, h: 14, step: 15, hit: 4, orient: true },
    fire: { x: 1, y: 113, w: 11, h: 17, step: 13, hit: 4, orient: true },
    gun: { x: 1, y: 162, w: 5, h: 9, step: 7, hit: 2.5, orient: true },
    bigBall: { x: 0, y: 176, w: 32, h: 32, step: 32, hit: 11, orient: false },
    kunai: { x: 0, y: 240, w: 9, h: 16, step: 16, hit: 3, orient: true },
  };

  // Images du thème pixel (clé → fichier dans Assets/sprites/ ou Assets/decors/)
  static PIXEL_FILES = {
    ship: "sprites/ship.png", // 5 colonnes (penché G++, G, droit, D, D++) × 2 lignes (flamme) de 16 × 24
    enemySmall: "sprites/enemy-small.png", // 2 images de 16 × 16, orienté vers le bas
    enemyMedium: "sprites/enemy-medium.png", // 2 images de 32 × 16
    enemyBig: "sprites/enemy-big.png", // 2 images de 32 × 32
    laser: "sprites/laser-bolts.png", // 2 × 2 cellules de 16 × 16 : orbes (ligne 0), lasers (ligne 1)
    explosion: "sprites/explosion.png", // 5 images de 16 × 16
    powerUp: "sprites/power-up.png", // 2 × 2 cellules de 16 × 16 : orbe orange (ligne 0), orbe bleu (ligne 1)
    asteroid1: "sprites/asteroid-1.png",
    asteroid2: "sprites/asteroid-2.png",
    blueBack: "decors/blue-back.png",
    blueStars: "decors/blue-stars.png",
    planetBlue: "decors/prop-planet-big.png",
    planetBlueSmall: "decors/prop-planet-small.png",
    purpleBack: "decors/purple-back.png",
    purpleStars: "decors/purple-stars.png",
    planetRed: "decors/planet-big-red.png",
    farPlanets: "decors/far-planets.png",
    ringPlanet: "decors/ring-planet.png",
    desert: "decors/desert-background.png",
    clouds: "decors/clouds.png",
  };

  constructor() {
    this.sheet = null;
    this.player = {};
    this.art = {};
    this.ready = false;
  }

  // À appeler dans preload()
  load(basePath) {
    const ok = (key) => (img) => (this[key] = img);
    const fail = (name) => () => console.warn(`[SpriteAtlas] image introuvable : ${name} (lancer via un serveur local, ex. Live Server)`);
    loadImage(basePath + "balles/FoxShotSheet.png", ok("sheet"), fail("FoxShotSheet.png"));
    const playerFiles = {
      yellow: "P1 Bullet_Yellow.png",
      green: "P1 Bullet_BermudaGreen.png",
      pink: "P1_Bullet_Pink.png",
      hyper: "P1_Hyper_Bullet.png", // 2 images de 32×32
      hit: "P1_Bullet_Hit.png", // 5 images de 14×14
    };
    for (const [key, file] of Object.entries(playerFiles)) {
      loadImage(basePath + "balles/" + encodeURIComponent(file), (img) => (this.player[key] = img), fail(file));
    }
    for (const [key, file] of Object.entries(SpriteAtlas.PIXEL_FILES)) {
      loadImage(basePath + file, (img) => (this.art[key] = img), fail(file));
    }
  }

  has(key) {
    return !!this.art[key];
  }

  // Dessine une image entière centrée en (x, y), tournée de `angle`, éventuellement teintée.
  // Retourne false si l'image n'est pas chargée (l'appelant dessine alors sa forme vectorielle).
  drawArt(key, x, y, w, h, angle = 0, tintRgba = null) {
    const img = this.art[key];
    if (!img) return false;
    push();
    translate(x, y);
    rotate(angle);
    imageMode(CENTER);
    if (tintRgba) tint(...tintRgba);
    image(img, 0, 0, w, h);
    pop();
    return true;
  }

  // Dessine la cellule (col, row) de taille fw × fh d'une planche, centrée en (x, y),
  // agrandie à w × h (pixels nets grâce à noSmooth()). Retourne false si l'image manque.
  drawCell(key, col, row, fw, fh, x, y, w, h, angle = 0, tintRgba = null) {
    const img = this.art[key];
    if (!img) return false;
    push();
    translate(x, y);
    rotate(angle);
    imageMode(CENTER);
    if (tintRgba) tint(...tintRgba);
    image(img, 0, 0, w, h, col * fw, row * fh, fw, fh);
    pop();
    return true;
  }

  // Aura rouge des obstacles DANGEREUX (à dessiner centrée sur l'obstacle, avant son sprite) :
  // lueur douce + anneau qui pulse. Elle distingue les astéroïdes qu'on peut percuter des
  // astéroïdes du décor (BackdropProp), qui n'en ont pas. `phase` décale la pulsation.
  static drawDangerAura(r, phase = 0, speed = 0.08) {
    const pulse = 0.5 + 0.5 * Math.sin(frameCount * speed + phase);
    push();
    noStroke();
    fill(255, 40, 40, 28 + 22 * pulse);
    circle(0, 0, r * 2 + 18 + 4 * pulse);
    fill(255, 60, 60, 30);
    circle(0, 0, r * 2 + 8);
    noFill();
    stroke(255, 70, 70, 110 + 90 * pulse);
    strokeWeight(1.5);
    circle(0, 0, r * 2 + 10 + 3 * pulse);
    pop();
  }

  // Image d'animation courante (2 images par défaut, `fps` images par seconde)
  static frame(fps = 8, count = 2, offset = 0) {
    return Math.floor((frameCount + offset) * fps / 60) % count;
  }

  static hitRadius(family) {
    return SpriteAtlas.FAMILIES[family].hit;
  }

  // Dessine un projectile de la planche FoX71
  drawShot(family, colorName, x, y, angle, scale = 1) {
    const f = SpriteAtlas.FAMILIES[family];
    const ci = Math.max(0, SpriteAtlas.COLORS.indexOf(colorName));
    push();
    translate(x, y);
    if (f.orient) rotate(angle + Math.PI / 2);
    if (this.sheet) {
      imageMode(CENTER);
      image(this.sheet, 0, 0, f.w * scale, f.h * scale, f.x + ci * f.step, f.y, f.w, f.h);
    } else {
      const c = SpriteAtlas.RGB[colorName] || [255, 255, 255];
      noStroke();
      fill(c[0], c[1], c[2], 120);
      ellipse(0, 0, f.w * scale + 3, f.h * scale + 3);
      fill(255);
      ellipse(0, 0, f.w * scale * 0.55, f.h * scale * 0.55);
    }
    pop();
  }

  // Dessine un sprite du joueur ; frame/frameW pour les planches animées
  drawPlayer(key, x, y, angle = -Math.PI / 2, frame = 0, frameW = 0, scale = 1) {
    const img = this.player[key];
    push();
    translate(x, y);
    rotate(angle + Math.PI / 2);
    imageMode(CENTER);
    if (img) {
      if (frameW > 0) {
        const n = Math.floor(img.width / frameW);
        const sx = (frame % n) * frameW;
        image(img, 0, 0, frameW * scale, img.height * scale, sx, 0, frameW, img.height);
      } else {
        image(img, 0, 0, img.width * scale, img.height * scale);
      }
    } else {
      noStroke();
      fill(key === "green" ? color(80, 255, 170) : key === "pink" ? color(255, 120, 200) : color(255, 230, 90));
      ellipse(0, 0, 6 * scale, 16 * scale);
    }
    pop();
  }
}
