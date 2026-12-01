// =============================================================================
// SnakeGame — règles du jeu « Serpent Arrival » (repris du dossier 3-Arrival) :
//  • 1 orbe = 1 point = +1 anneau.
//  • Niveaux 1–3 : 10 points pour passer ; niveaux 4–10 : 30 points + serpent amiral.
//  • Survivre 10 s face au boss fait apparaître un jeton : l'absorber détruit le boss
//    (+5 points à chaque fois), qui revient 5 s plus tard.
//  • 3 vies : une collision (astéroïde ou tête du boss) fait recommencer le niveau ;
//    à 0 vie, retour au niveau 1.
// États : ready | play | pause | dead | gameover | won
// =============================================================================
class SnakeGame {
  static LEVELS = 10;
  static MAX_LIVES = 3;
  static ORBS = 4;
  static TOKEN_DELAY = 600; // 10 s de survie face au boss
  static HI_KEY = "space-storm-snake-hiscore";
  static LAST_KEY = "space-storm-snake-last-score";
  static POINTS_NORMAL = 10; // niveaux 1 à 3
  static POINTS_BOSS = 30; // niveaux 4 à 10 (avec le serpent amiral)
  static BOSS_KILL_POINTS = 5; // à chaque destruction du boss

  constructor() {
    this.hud = new SnakeHud();
    this.hiScore = 0;
    try {
      this.hiScore = parseInt(localStorage.getItem(SnakeGame.HI_KEY) || "0", 10) || 0;
    } catch (e) {
      this.hiScore = 0;
    }
    this.lastScore = null; // score de la partie précédente (affiché dans le panneau)
    try {
      const last = localStorage.getItem(SnakeGame.LAST_KEY);
      if (last !== null) this.lastScore = parseInt(last, 10) || 0;
    } catch (e) {
      this.lastScore = null;
    }
    this.target = createVector(GAME_W / 2, GAME_H / 2);
    this.state = "ready";
    this.newGame();
  }

  newGame() {
    this.lives = SnakeGame.MAX_LIVES;
    this.score = 0;
    this.loadLevel(1);
  }

  pointsNeeded(level = this.level) {
    return level >= 4 ? SnakeGame.POINTS_BOSS : SnakeGame.POINTS_NORMAL;
  }

  get bossLevel() {
    return this.level >= 4;
  }

  get bg() {
    return this.bossLevel ? [20, 8, 24] : [8, 10, 26];
  }

  loadLevel(level) {
    this.level = constrain(level, 1, SnakeGame.LEVELS);
    // décor pixel art d'Ansimuz : nébuleuse bleue, puis planète à anneaux pour les niveaux du boss
    this.backdrop = new Backdrop(GAME_W, GAME_H, this.level >= 4 ? "rings" : this.level === 3 ? "purple" : "blue");
    this.levelScore = 0;
    this.survival = 0;
    this.token = null;
    this.effects = [];
    this.player = new PlayerSnake(GAME_W / 2, GAME_H / 2);
    this.obstacles = [];
    this.spawnObstacles();
    this.boss = null;
    if (this.bossLevel) {
      const speed = 4.4 + (this.level - 4) * 0.35;
      const length = 14 + (this.level - 4) * 2;
      this.boss = new BossSnake(90, 90, length, speed);
    }
    this.orbs = [];
    this.refillOrbs();
    this.banner = { text: `Niveau ${this.level}${this.bossLevel ? " — ⚠ SERPENT AMIRAL" : ""}`, life: 150, max: 150 };
  }

  // Astéroïdes : plus nombreux, plus gros et plus souvent mobiles à chaque niveau
  spawnObstacles() {
    const count = 2 + Math.round(this.level * 1.6);
    for (let i = 0; i < count; i++) {
      const r = random(16, 26 + this.level * 1.3);
      const pos = this.freeSpot(r + 10, 160);
      const moving = this.level >= 3 && (i % 2 === 0 || this.level >= 6);
      this.obstacles.push(new Obstacle(pos.x, pos.y, r, moving, 1.2 + Math.max(0, this.level - 3) * 0.25));
    }
  }

  // Position libre : loin du centre (départ du joueur) et des astéroïdes
  freeSpot(r, centerClear = 0) {
    for (let tries = 0; tries < 60; tries++) {
      const p = createVector(random(60, GAME_W - 60), random(60, GAME_H - 60));
      const c = createVector(GAME_W / 2, GAME_H / 2);
      if (distSq(p, c) < centerClear * centerClear) continue;
      if (this.obstacles.some((o) => distSq(p, o.pos) < (o.r + r) * (o.r + r))) continue;
      return p;
    }
    return createVector(random(60, GAME_W - 60), random(60, GAME_H - 60));
  }

  refillOrbs() {
    while (this.orbs.length < SnakeGame.ORBS) {
      const p = this.freeSpot(24);
      this.orbs.push(new EnergyOrb(p.x, p.y));
    }
  }

  // ------------------------------------------------------------------ boucle

  update() {
    const boost = this.state === "play" ? 0.6 : 0.3;
    if (this.backdrop) this.backdrop.update(boost);
    for (const fx of this.effects) fx.run();
    this.effects = this.effects.filter((fx) => fx.alive);
    if (this.banner && --this.banner.life <= 0) this.banner = null;
    if (this.state !== "play") return;

    // cible = souris, bornée au terrain de jeu
    this.target.set(constrain(mouseX, 0, GAME_W), constrain(mouseY, 0, GAME_H));

    for (const o of this.obstacles) o.run();
    for (const orb of this.orbs) orb.run();

    const p = this.player;
    p.applyBehaviors(this.target, this.obstacles);
    p.update();

    this.updateBoss();
    if (this.token) {
      this.token.run();
      if (!this.token.alive) {
        this.token = null;
        this.survival = 0;
      }
    }
    this.collisions();
  }

  updateBoss() {
    const b = this.boss;
    if (!b) return;
    if (b.dead) {
      if (b.tickRespawn(this.player)) this.banner = { text: "Le serpent amiral est de retour !", life: 100, max: 100 };
      return;
    }
    b.applyBehaviors(this.player, this.obstacles);
    b.update();
    // chronomètre de survie → jeton anti-boss
    if (!this.token && ++this.survival >= SnakeGame.TOKEN_DELAY) {
      const pos = this.freeSpot(40);
      this.token = new Token(pos.x, pos.y);
      this.banner = { text: "⚡ Jeton anti-boss disponible !", life: 100, max: 100 };
    }
  }

  collisions() {
    const p = this.player;
    const level = this.level;
    for (const o of this.obstacles) {
      if (p.touches(o, 0.9)) return this.die();
    }
    if (this.boss && !this.boss.dead && p.touches(this.boss, 0.9)) return this.die();

    for (const orb of this.orbs) {
      if (!p.touches(orb)) continue;
      orb.alive = false;
      p.grow(1);
      this.addPoints(1, orb.pos, [90, 150, 255]);
      this.burst(orb.pos, [120, 180, 255], 14);
      if (this.level !== level || this.state !== "play") return; // niveau suivant / victoire
    }
    this.orbs = this.orbs.filter((o) => o.alive);
    if (this.state !== "play") return;
    this.refillOrbs();

    if (this.token && p.touches(this.token)) {
      this.burst(this.token.pos, [255, 220, 80], 30);
      this.token = null;
      this.survival = 0;
      if (this.boss && !this.boss.dead) {
        this.burst(this.boss.pos, [190, 90, 230], 50);
        for (const s of this.boss.segments) this.burst(s.pos, [255, 120, 255], 3);
        this.boss.kill();
        const k = SnakeGame.BOSS_KILL_POINTS;
        this.addPoints(k, this.boss.pos, [255, 220, 80], `BOSS DÉTRUIT +${k}`);
      }
    }
  }

  addPoints(n, pos, col, label = `+${n}`) {
    this.levelScore += n;
    this.score += n;
    if (this.score > this.hiScore) this.saveHiScore();
    this.effects.push(new ScorePopup(pos.x, pos.y, label, col, n > 1 ? 14 : 11));
    if (this.levelScore < this.pointsNeeded()) return;
    if (this.level < SnakeGame.LEVELS) {
      this.loadLevel(this.level + 1);
    } else {
      this.state = "won";
    }
  }

  die() {
    this.burst(this.player.pos, [120, 190, 255], 50);
    for (const s of this.player.segments) this.burst(s.pos, [70, 160, 255], 2);
    this.lives--;
    this.state = this.lives <= 0 ? "gameover" : "dead";
    if (this.state === "gameover") {
      // écran de défaite : la musique s'arrête et un jingle de défaite est généré
      music.pause();
      sfx.defeat();
    } else {
      sfx.hit();
    }
  }

  // Éclats colorés ; les grosses explosions jouent aussi l'animation explosion.png (Ansimuz)
  burst(pos, rgb, count) {
    if (count >= 14) this.effects.push(new Explosion(pos.x, pos.y, constrain(count * 2, 30, 120)));
    for (let i = 0; i < count; i++) this.effects.push(new Particle(pos.x, pos.y, rgb, 5, 30 + Math.random() * 25));
  }

  // Mémorise le score de la partie qui se termine (ou qu'on quitte) comme « dernier score »
  recordLastScore() {
    this.lastScore = this.score;
    try {
      localStorage.setItem(SnakeGame.LAST_KEY, String(this.score));
    } catch (e) {
      // stockage indisponible
    }
  }

  saveHiScore() {
    this.hiScore = this.score;
    try {
      localStorage.setItem(SnakeGame.HI_KEY, String(this.hiScore));
    } catch (e) {
      // stockage indisponible : record gardé pour la session
    }
  }

  // ------------------------------------------------------------------ actions du joueur

  // Entrée / clic : démarrer, réessayer, rejouer
  confirm() {
    if (this.state === "ready") this.state = "play";
    else if (this.state === "dead") {
      this.loadLevel(this.level);
      this.state = "play";
    } else if (this.state === "gameover" || this.state === "won") {
      this.recordLastScore(); // la partie terminée devient le « dernier score »
      this.newGame();
      this.state = "play";
      music.resume();
    }
  }

  togglePause() {
    if (this.state === "play") this.state = "pause";
    else if (this.state === "pause") this.state = "play";
  }

  // ------------------------------------------------------------------ rendu

  draw() {
    push();
    noStroke();
    this.backdrop.show();

    for (const o of this.obstacles) o.show();
    for (const orb of this.orbs) orb.show();
    if (this.token) this.token.show();
    if (this.boss) this.boss.show();
    if (this.state !== "dead" && this.state !== "gameover") this.player.show();
    for (const fx of this.effects) fx.show();
    if (this.state === "play") this.drawCrosshair();

    if (Vehicle.debug) {
      for (const v of [this.player, this.boss, ...this.obstacles, ...this.orbs]) if (v) v.drawDebug();
    }
    pop();

    this.hud.draw(this);
    this.hud.drawOverlays(this);
  }

  drawCrosshair() {
    const t = this.target;
    push();
    noFill();
    stroke(120, 200, 255, 170);
    strokeWeight(1.5);
    circle(t.x, t.y, 22);
    line(t.x - 15, t.y, t.x - 6, t.y);
    line(t.x + 6, t.y, t.x + 15, t.y);
    line(t.x, t.y - 15, t.x, t.y - 6);
    line(t.x, t.y + 6, t.x, t.y + 15);
    pop();
  }
}
