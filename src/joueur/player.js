// =============================================================================
// Player — le vaisseau du joueur.
// Même piloté au clavier, il reste un Vehicle : le clavier donne une VITESSE DÉSIRÉE et
// le déplacement se fait par steering (force = désirée − actuelle) → inertie naturelle.
// Maj (focus) : vitesse lente + hitbox visible + tir concentré (classique du danmaku).
//
// Mode IA : si `pilot` (PilotDNA) est défini, le clavier est ignoré et le vaisseau est
// piloté par une SOMME PONDÉRÉE de steering behaviors dont les poids sont les gènes :
//   EVADE des balles qui arrivent · FLEE des vaisseaux et astéroïdes proches ·
//   ARRIVE sous l'ennemi le plus proche (attaque) · SEEK du bonus le plus proche ·
//   ARRIVE vers la position de repos · CONTAINMENT. Le focus s'active quand trop de
//   balles sont proches (seuil = gène).
// =============================================================================
class Player extends Vehicle {
  // Progression volontairement limitée pour garder le jeu exigeant :
  // 3 niveaux de puissance seulement (paliers à 40 et 80 points), +2 points par bonus P.
  static MAX_POWER = 80;
  static POWER_STEP = 40;
  static MAX_LIVES = 5;
  static MAX_BOMBS = 4;

  constructor(x, y) {
    super(x, y, 5.2, 1.3);
    this.baseSpeed = 5.2; // vitesse max hors focus (modifiée par l'évolution « Moteurs »)
    this.pilot = null; // PilotDNA en Mode IA
    this.r = 3; // hitbox (minuscule, comme dans les manic shooters)
    this.bodyR = 13; // rayon visuel / ramassage
    this.lives = 3;
    this.bombs = 2;
    this.powerPoints = 0; // 0 … MAX_POWER → niveau 1 … 3
    this.invuln = 120;
    this.fireTimer = 0;
    this.missileTimer = 0;
    this.bombTimer = 0;
    this.focus = false;
    this.options = [];
    // évolutions choisies entre les niveaux (UpgradeMenu)
    this.fireDelay = 5; // frames entre deux tirs
    this.engineLevel = 0;
    this.shield = 0; // impacts absorbés restants
    this.magnetR = 90; // rayon d'aimantation des bonus
    this.bombPower = 1; // multiplicateur de dégâts de la bombe
  }

  // Le vaisseau vise toujours le haut de l'écran
  get facing() {
    return -Math.PI / 2;
  }

  get powerLevel() {
    return 1 + Math.min(2, Math.floor(this.powerPoints / Player.POWER_STEP));
  }

  addPower(points) {
    const before = this.powerLevel;
    this.powerPoints = Math.min(Player.MAX_POWER, Math.max(0, this.powerPoints + points));
    if (this.powerLevel !== before) this.syncOptions();
  }

  // Nombre de drones d'escorte selon la puissance (au plus 2)
  syncOptions() {
    const wanted = [0, 1, 2][this.powerLevel - 1];
    while (this.options.length < wanted) {
      const o = new OptionDrone(this.pos.x, this.pos.y + 10, this.options.length);
      this.options.push(o);
    }
    this.options.length = wanted;
  }

  applyBehaviors(game) {
    this.maxSpeed = this.baseSpeed;
    if (this.pilot) this.autopilot(game);
    else this.keyboard();
  }

  // Clavier → vitesse désirée → force de steering
  keyboard() {
    let dx = 0;
    let dy = 0;
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || keyIsDown(81)) dx -= 1; // ← A Q
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) dx += 1; // → D
    if (keyIsDown(UP_ARROW) || keyIsDown(87) || keyIsDown(90)) dy -= 1; // ↑ W Z
    if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) dy += 1; // ↓ S
    this.focus = keyIsDown(SHIFT);
    const desired = createVector(dx, dy);
    if (desired.magSq() > 0) desired.setMag(this.focus ? 2.2 : this.maxSpeed);
    this.applyForce(this.steer(desired));
  }

  // Pilote automatique (Mode IA) : combinaison de comportements pondérée par les gènes
  autopilot(game) {
    const dna = this.pilot;
    const perception = dna.value("perception");
    const p2 = perception * perception;
    const homeY = GAME_H * dna.value("height");

    // balles qui se rapprochent du vaisseau, dans le rayon de perception
    const threats = [];
    for (const b of game.enemyBullets) {
      const tx = this.pos.x - b.pos.x;
      const ty = this.pos.y - b.pos.y;
      const d2 = tx * tx + ty * ty;
      if (d2 > p2 || b.vel.x * tx + b.vel.y * ty <= 0) continue;
      threats.push({ b, d: Math.sqrt(d2) });
    }
    this.focus = threats.length >= dna.value("focusAt");
    if (this.focus) this.maxSpeed = 2.2;

    const total = createVector(0, 0);
    // 1. EVADE : plus la balle est proche, plus l'esquive est forte
    const w = dna.value("dodge");
    for (const t of threats) total.add(this.evade(t.b, perception, 10).mult(w * (1.2 - t.d / perception)));

    // 2. FLEE des vaisseaux ennemis et des astéroïdes trop proches
    const caution = dna.value("caution");
    for (const list of [game.enemies, game.asteroids]) {
      for (const e of list) {
        if (e.alive && e.pos.y > -20) total.add(this.flee(e.pos, e.r + 70).mult(caution));
      }
    }

    // 3. ARRIVE sous l'ennemi le plus proche pour l'aligner dans l'axe de tir
    const target = game.nearestEnemy(this.pos);
    if (target) total.add(this.arrive(createVector(target.pos.x, homeY), 60).mult(dna.value("attack")));

    // 4. SEEK du bonus le plus proche
    let bonus = null;
    let record = 220 * 220;
    for (const u of game.powerUps) {
      const d2 = distSq(u.pos, this.pos);
      if (!u.magnet && d2 < record) {
        record = d2;
        bonus = u;
      }
    }
    if (bonus) total.add(this.seek(bonus.pos).mult(dna.value("greed")));

    // 5. ARRIVE vers la position de repos + 6. CONTAINMENT
    total.add(this.arrive(createVector(GAME_W / 2, homeY), 120).mult(dna.value("home")));
    total.add(this.boundaries(0, 0, GAME_W, GAME_H, 40).mult(2));

    total.limit(this.maxForce * 1.5);
    this.applyForce(total);
  }

  update() {
    super.update();
    // Containment "dur" : le joueur ne sort jamais du terrain
    const m = 12;
    if (this.pos.x < m || this.pos.x > GAME_W - m) {
      this.pos.x = constrain(this.pos.x, m, GAME_W - m);
      this.vel.x = 0;
    }
    if (this.pos.y < m || this.pos.y > GAME_H - m) {
      this.pos.y = constrain(this.pos.y, m, GAME_H - m);
      this.vel.y = 0;
    }
    if (this.invuln > 0) this.invuln--;
    if (this.bombTimer > 0) this.bombTimer--;
    if (this.fireTimer > 0) this.fireTimer--;
    if (this.missileTimer > 0) this.missileTimer--;
  }

  updateOptions() {
    for (const o of this.options) {
      o.applyBehaviors(this, this.options);
      o.update();
    }
  }

  // Tir principal + drones + missiles à tête chercheuse
  shoot(game) {
    if (this.fireTimer > 0) return;
    this.fireTimer = this.fireDelay;
    const lvl = this.powerLevel;
    const up = -Math.PI / 2;
    const x = this.pos.x;
    const y = this.pos.y - 14;
    game.addPlayerBullet(new PlayerBullet(x - 6, y, up, 13, "yellow", 1));
    game.addPlayerBullet(new PlayerBullet(x + 6, y, up, 13, "yellow", 1));
    if (lvl >= 2) {
      const spread = this.focus ? 0.04 : 0.16;
      game.addPlayerBullet(new PlayerBullet(x - 10, y + 4, up - spread, 12, "pink", 1));
      game.addPlayerBullet(new PlayerBullet(x + 10, y + 4, up + spread, 12, "pink", 1));
    }
    for (const o of this.options) o.shoot(game, this.focus);

    // un seul missile à la fois, côté alterné, cadence lente
    if (lvl >= 3 && this.missileTimer === 0) {
      this.missileTimer = this.focus ? 70 : 50;
      this.missileSide = -(this.missileSide || 1);
      game.addPlayerBullet(new HomingMissile(x + 12 * this.missileSide, y + 10, up + 0.9 * this.missileSide));
    }
  }

  // Colonne de ship.png selon l'inclinaison : 0 = penché fort à gauche … 2 = droit … 4 = fort à droite
  // (même logique que les animations left / default / right de player.gd)
  get bankFrame() {
    const vx = this.vel.x;
    if (vx < -2.5) return 0;
    if (vx < -0.6) return 1;
    if (vx > 2.5) return 4;
    if (vx > 0.6) return 3;
    return 2;
  }

  show() {
    for (const o of this.options) o.show();
    // clignotement pendant l'invulnérabilité
    if (this.invuln > 0 && Math.floor(this.invuln / 4) % 2 === 0) return;
    push();
    translate(this.pos.x, this.pos.y);
    // sprite pixel art animé (ship.png : 16 × 24, flamme sur 2 images à 12 i/s), agrandi ×2
    if (!atlas.drawCell("ship", this.bankFrame, SpriteAtlas.frame(12), 16, 24, 0, 2, 32, 48)) this.drawVectorShip();
    // bouclier (évolution)
    if (this.shield > 0) {
      noFill();
      stroke(140, 240, 255, 150 + 80 * Math.sin(frameCount * 0.15));
      strokeWeight(2);
      circle(0, 0, 44);
    }
    // hitbox visible en mode focus
    if (this.focus) {
      noFill();
      stroke(255, 255, 255, 120);
      circle(0, 0, 26);
      noStroke();
      fill(255);
      circle(0, 0, this.r * 2 + 2);
      fill(255, 60, 60);
      circle(0, 0, this.r * 2);
    }
    pop();
  }

  // Repli vectoriel si l'image n'est pas chargée
  drawVectorShip() {
    noStroke();
    const flame = 8 + Math.random() * 6 + Math.max(0, -this.vel.y) * 1.5;
    fill(255, 140, 40, 200);
    triangle(-4, 10, 4, 10, 0, 10 + flame);
    stroke(20, 40, 80);
    strokeWeight(1);
    fill(70, 160, 255);
    beginShape();
    vertex(0, -16);
    vertex(5, -4);
    vertex(14, 8);
    vertex(5, 6);
    vertex(3, 11);
    vertex(-3, 11);
    vertex(-5, 6);
    vertex(-14, 8);
    vertex(-5, -4);
    endShape(CLOSE);
    fill(200, 240, 255);
    ellipse(0, -4, 5, 9);
  }
}
