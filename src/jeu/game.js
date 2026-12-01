// =============================================================================
// Game — état global d'une partie : entités, collisions, score, bombes, niveaux.
// La logique de déplacement est entièrement déléguée aux Vehicle (steering behaviors).
// =============================================================================
class Game {
  static HI_KEY = "steering-storm-hiscore";
  static LAST_KEY = "space-storm-last-score";
  static MAX_ENEMY_BULLETS = 1200;

  constructor() {
    this.evolution = new SwarmEvolution(); // conservée entre les parties : l'IA garde sa mémoire
    this.hud = new Hud();
    this.hiScore = 0;
    try {
      this.hiScore = parseInt(localStorage.getItem(Game.HI_KEY) || "0", 10) || 0;
    } catch (e) {
      this.hiScore = 0;
    }
    // dernier score de chaque mode (affiché dans le panneau) ; celui du mode Solo est mémorisé
    this.lastScores = { solo: null, ai: null };
    try {
      const last = localStorage.getItem(Game.LAST_KEY);
      if (last !== null) this.lastScores.solo = parseInt(last, 10) || 0;
    } catch (e) {
      // stockage indisponible
    }
    this.aiBestScore = 0; // meilleur score d'un pilote IA (session)
    this.autoFire = false;
    this.upgradeMenu = new UpgradeMenu();
    this.bestiary = new Bestiary();
    this.menuIndex = 0; // carte sélectionnée dans le menu titre / le choix du mode
    this.mode = "solo"; // solo (clavier) | ai (pilote évolué par algorithme génétique)
    this.pilotEvolution = new PilotEvolution(); // conservée entre les parties
    this.simSpeed = 1; // Mode IA : nombre de mises à jour par image (accélère l'apprentissage)
    this.state = "title"; // title | modeSelect | bestiary | play | pause | upgrade | gameover
    this.reset();
  }

  reset() {
    this.player = new Player(GAME_W / 2, GAME_H - 80);
    if (this.mode === "ai") this.player.pilot = this.pilotEvolution.current;
    this.enemies = [];
    this.swarm = [];
    this.enemyBullets = [];
    this.playerBullets = []; // balles + missiles
    this.asteroids = [];
    this.powerUps = [];
    this.effects = []; // particules, étincelles, scores flottants
    this.scheduled = [];
    this.level = 1;
    this.score = 0;
    this.graze = 0;
    this.frame = 0;
    this.shake = 0;
    this.banner = null;
    this.bombFx = null;
    this.upgradeDelay = 0; // frames avant l'ouverture du menu d'évolution
    this.waves = new WaveManager(this);
    this.backdrop = new Backdrop(GAME_W, GAME_H, this.waves.theme.backdrop); // décor du secteur
  }

  start() {
    // la partie précédente (terminée ou quittée) devient le « dernier score »
    if (this.state === "gameover") this.recordLastScore();
    this.reset();
    this.state = "play";
    if (typeof music !== "undefined") music.resume();
    if (this.mode === "ai") this.showPilotBanner();
    else this.showBanner(`Niveau 1 — ${this.waves.theme.name}`, 150);
  }

  // ------------------------------------------------------------------ Mode IA

  showPilotBanner() {
    const ev = this.pilotEvolution;
    this.showBanner(`🤖 Génération ${ev.generation} — pilote ${ev.index + 1} / ${PilotEvolution.POP_SIZE}`, 90);
  }

  // Fin de l'essai du pilote courant (touché ou temps max) : on note sa fitness,
  // l'algorithme génétique passe au pilote suivant, et la partie recommence au niveau 1.
  endPilotRun() {
    this.lastScores.ai = this.score;
    this.aiBestScore = Math.max(this.aiBestScore, this.score);
    const fitness = this.frame / 60 + this.score / 1000;
    this.pilotEvolution.report(fitness);
    this.start();
  }

  changeSpeed(dir) {
    const speeds = [1, 2, 4, 8, 16];
    const i = constrain(speeds.indexOf(this.simSpeed) + dir, 0, speeds.length - 1);
    this.simSpeed = speeds[i];
    this.showBanner(`Vitesse de simulation ×${this.simSpeed}`, 50);
  }

  resetPilotAI() {
    this.pilotEvolution.reset();
    this.start();
  }

  // ------------------------------------------------------------------ ajouts

  schedule(delay, fn) {
    this.scheduled.push({ delay, fn });
  }

  addEnemy(e) {
    this.enemies.push(e);
  }

  addEnemyBullet(b) {
    if (this.enemyBullets.length < Game.MAX_ENEMY_BULLETS) this.enemyBullets.push(b);
  }

  addPlayerBullet(b) {
    this.playerBullets.push(b);
  }

  showBanner(text, duration = 120) {
    this.banner = { text, life: duration, max: duration };
  }

  // ------------------------------------------------------------------ requêtes de voisinage

  nearestEnemy(pos) {
    let best = null;
    let record = Infinity;
    for (const e of this.enemies) {
      if (!e.alive || e.pos.y < 0) continue;
      const d = distSq(pos, e.pos);
      if (d < record) {
        record = d;
        best = e;
      }
    }
    return best;
  }

  nearestPlayerBullet(pos, radius) {
    let best = null;
    let record = radius * radius;
    for (const b of this.playerBullets) {
      if (!b.alive) continue;
      const d = distSq(pos, b.pos);
      if (d < record) {
        record = d;
        best = b;
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ boucle

  update() {
    const boost = this.state === "play" ? 1 : 0.5;
    this.backdrop.update(boost);
    if (this.state === "upgrade") {
      this.upgradeMenu.update();
      // Mode IA : le pilote choisit une évolution au hasard
      if (this.mode === "ai" && this.upgradeMenu.age > 40) {
        this.chooseUpgrade(Math.floor(Math.random() * this.upgradeMenu.choices.length));
      }
    }
    if (this.state === "bestiary") this.bestiary.update();
    if (this.state !== "play") return;
    this.frame++;
    if (this.mode === "ai" && this.frame >= PilotEvolution.MAX_FRAMES) {
      this.endPilotRun();
      return;
    }

    // tâches différées (apparitions échelonnées)
    for (const t of this.scheduled) if (--t.delay <= 0) t.fn();
    this.scheduled = this.scheduled.filter((t) => t.delay > 0);
    if (this.upgradeDelay > 0) {
      // fin de niveau : on laisse le temps de ramasser le butin du boss, puis le menu s'ouvre
      if (--this.upgradeDelay === 0) this.openUpgradeMenu();
    } else {
      this.waves.update();
    }

    // joueur
    const p = this.player;
    p.applyBehaviors(this);
    p.update();
    p.updateOptions();
    if (keyIsDown(32) || keyIsDown(74) || this.autoFire || p.pilot) p.shoot(this); // Espace / J ; l'IA tire toujours

    // entités (copie : un boss peut ajouter des gardiens pendant sa boucle)
    this.swarm = this.enemies.filter((e) => e instanceof SwarmDrone && e.alive);
    for (const e of this.enemies.slice()) if (e.alive) e.run(this);
    for (const b of this.enemyBullets) b.run(this);
    for (const b of this.playerBullets) b.run(this);
    for (const a of this.asteroids) a.run(this);
    for (const u of this.powerUps) u.run(this);
    for (const fx of this.effects) fx.run(this);

    this.collisions();
    this.cleanup();

    if (this.banner && --this.banner.life <= 0) this.banner = null;
    if (this.shake > 0) this.shake *= 0.88;
    if (this.shake < 0.3) this.shake = 0;
    if (this.bombFx) {
      this.bombFx.r += 18;
      if (--this.bombFx.life <= 0) this.bombFx = null;
    }
  }

  collisions() {
    // balles du joueur → ennemis / astéroïdes
    for (const b of this.playerBullets) {
      if (!b.alive) continue;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const rr = e.r + b.r;
        if (distSq(b.pos, e.pos) < rr * rr) {
          e.damage(b.damage);
          b.alive = false;
          this.effects.push(new HitSpark(b.pos.x, b.pos.y));
          this.score += 10;
          break;
        }
      }
      if (!b.alive) continue;
      for (const a of this.asteroids) {
        if (!a.alive) continue;
        const rr = a.r + b.r;
        if (distSq(b.pos, a.pos) < rr * rr) {
          a.damage(b.damage);
          b.alive = false;
          this.effects.push(new HitSpark(b.pos.x, b.pos.y));
          break;
        }
      }
    }

    const p = this.player;
    // bonus
    for (const u of this.powerUps) {
      const rr = p.bodyR + u.r;
      if (u.alive && distSq(u.pos, p.pos) < rr * rr) this.collect(u);
    }
    if (p.invuln > 0) return;

    // balles ennemies → joueur (+ frôlement / graze)
    for (const b of this.enemyBullets) {
      if (!b.alive) continue;
      const d2 = distSq(b.pos, p.pos);
      const hit = b.r + p.r;
      if (d2 < hit * hit) {
        b.alive = false;
        this.playerHit(b.owner);
        return;
      }
      const graze = hit + 16;
      if (!b.grazed && d2 < graze * graze) {
        b.grazed = true;
        this.graze++;
        this.score += 5 * this.level;
        if (b.owner && b.owner.grazes !== undefined) b.owner.grazes++;
      }
    }
    // contact avec un vaisseau ennemi
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const rr = e.r * 0.75 + p.r + 3;
      if (distSq(e.pos, p.pos) < rr * rr) {
        if (!e.isBoss) {
          e.alive = false; // collision : l'ennemi est détruit sans points
          this.explosion(e.pos, [red(e.col), green(e.col), blue(e.col)], 18);
        }
        this.playerHit(e);
        return;
      }
    }
    // contact avec un astéroïde
    for (const a of this.asteroids) {
      const rr = a.r * 0.85 + p.r;
      if (a.alive && distSq(a.pos, p.pos) < rr * rr) {
        a.damage(10);
        this.playerHit(null);
        return;
      }
    }
  }

  // Retire les entités mortes ; traite les morts d'ennemis à un seul endroit
  cleanup() {
    for (const e of this.enemies) {
      if (e.alive) continue;
      if (e.killed) this.onEnemyKilled(e);
      if (e instanceof SwarmDrone && !e.reported) {
        e.reported = true;
        this.evolution.report(e);
      }
    }
    for (const a of this.asteroids) {
      if (!a.alive && a.hp <= 0) {
        this.explosion(a.pos, [150, 130, 110], 14);
        this.score += 50;
        if (Math.random() < 0.3) this.powerUps.push(new PowerUp(a.pos.x, a.pos.y, "score"));
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive);
    this.enemyBullets = this.enemyBullets.filter((b) => b.alive);
    this.playerBullets = this.playerBullets.filter((b) => b.alive);
    this.asteroids = this.asteroids.filter((a) => a.alive);
    this.powerUps = this.powerUps.filter((u) => u.alive);
    this.effects = this.effects.filter((fx) => fx.alive);
  }

  // ------------------------------------------------------------------ événements

  onEnemyKilled(e) {
    const pts = e.score * this.level;
    this.score += pts;
    const rgb = [red(e.col), green(e.col), blue(e.col)];
    this.explosion(e.pos, rgb, Math.round(e.r * 1.4), e.vel);
    this.effects.push(new ScorePopup(e.pos.x, e.pos.y, String(pts), rgb, e.isBoss ? 22 : 11));
    if (e.onDeath) e.onDeath(this);
    if (e.isBoss) {
      this.shake = 20;
      for (let i = 0; i < 4; i++) this.explosion(p5.Vector.add(e.pos, p5.Vector.random2D().mult(30)), [255, 200, 120], 40);
      // récompense modeste : 3 P, des points, 1 bombe ; une vie seulement tous les 2 niveaux
      for (let i = 0; i < 3; i++) this.powerUps.push(new PowerUp(e.pos.x, e.pos.y, "power"));
      for (let i = 0; i < 25; i++) this.powerUps.push(new PowerUp(e.pos.x, e.pos.y, "score"));
      if (this.level % 2 === 0) this.powerUps.push(new PowerUp(e.pos.x, e.pos.y, "life"));
      this.powerUps.push(new PowerUp(e.pos.x, e.pos.y, "bomb"));
      this.clearEnemyBullets(true);
      return;
    }
    if (Math.random() < e.dropChance) this.spawnDrop(e);
  }

  spawnDrop(e) {
    // table de butin avare : 30 % P, 60 % points, 8,5 % bombe, 1,5 % vie
    const r = Math.random();
    let type = "power";
    if (r > 0.3) type = "score";
    if (r > 0.9) type = "bomb";
    if (r > 0.985) type = "life";
    this.powerUps.push(new PowerUp(e.pos.x, e.pos.y, type));
  }

  collect(u) {
    u.alive = false;
    const p = this.player;
    let label = "";
    if (u.type === "power") {
      if (p.powerPoints >= Player.MAX_POWER) {
        this.score += 1000;
        label = "1000";
      } else {
        p.addPower(2);
        label = p.powerPoints >= Player.MAX_POWER ? "MAX POWER" : "+P";
      }
    } else if (u.type === "bomb") {
      p.bombs = Math.min(Player.MAX_BOMBS, p.bombs + 1);
      label = "+BOMBE";
    } else if (u.type === "life") {
      p.lives = Math.min(Player.MAX_LIVES, p.lives + 1);
      label = "1UP !";
    } else {
      const pts = u.magnet ? 20 : 100 * this.level;
      this.score += pts;
      if (!u.magnet) label = String(pts);
    }
    if (label) this.effects.push(new ScorePopup(u.pos.x, u.pos.y - 10, label, PowerUp.TYPES[u.type].col, 10));
  }

  playerHit(owner) {
    const p = this.player;
    if (owner && owner.damageDealt !== undefined) owner.damageDealt++; // fitness de l'essaim
    if (p.shield > 0) {
      // le bouclier (évolution) absorbe l'impact
      p.shield--;
      p.invuln = 90;
      this.shake = 6;
      this.explosion(p.pos, [140, 240, 255], 20);
      this.effects.push(new ScorePopup(p.pos.x, p.pos.y - 24, "BOUCLIER", [140, 240, 255], 11));
      return;
    }
    if (this.mode === "ai") {
      this.endPilotRun(); // Mode IA : une touche termine l'essai de ce pilote
      return;
    }
    this.explosion(p.pos, [120, 190, 255], 50);
    this.shake = 14;
    p.lives--;
    if (p.lives >= 0 && typeof sfx !== "undefined") sfx.hit(); // vie perdue (le game over a son propre son)
    if (p.lives < 0) {
      this.gameOver();
      return;
    }
    p.invuln = 180;
    p.bombs = Math.max(p.bombs, 1);
    // on perd un demi-palier de puissance ; seule une petite partie retombe en bonus
    const lost = Math.min(p.powerPoints, 20);
    p.addPower(-lost);
    for (let i = 0; i < Math.floor(lost / 8); i++) this.powerUps.push(new PowerUp(p.pos.x, p.pos.y - 20, "power"));
    this.clearEnemyBullets(false);
  }

  // La bombe ne touche QUE les ennemis (et les astéroïdes) : elle n'annule plus les balles
  // ennemies et ne rend plus invulnérable — il faut toujours esquiver.
  useBomb() {
    const p = this.player;
    if (this.state !== "play" || p.bombs <= 0 || p.bombTimer > 0) return;
    p.bombs--;
    p.bombTimer = 100;
    this.bombFx = { x: p.pos.x, y: p.pos.y, r: 20, life: 40 };
    this.shake = 10;
    for (const e of this.enemies) {
      e.damage((e.isBoss ? 30 : 25) * p.bombPower);
      if (e.alive && !e.isBoss) {
        // réflexe de survie : FLEE depuis le point d'explosion
        e.fleeTimer = 70;
        e.fleeFrom = p.pos.copy();
      }
    }
    for (const a of this.asteroids) a.damage(20);
  }

  // Annule les balles ennemies ; toItems = elles se transforment en petits bonus aimantés
  clearEnemyBullets(toItems) {
    let n = 0;
    for (const b of this.enemyBullets) {
      if (toItems && n++ < 160) this.powerUps.push(new PowerUp(b.pos.x, b.pos.y, "score", true));
      else if (n % 4 === 0) this.effects.push(new Particle(b.pos.x, b.pos.y, [255, 255, 255], 1.5, 20));
    }
    this.enemyBullets = [];
  }

  // Explosion animée (explosion.png d'Ansimuz) + quelques éclats colorés
  explosion(pos, rgb, count, vel = null) {
    const size = constrain(count * 2.2, 28, 140);
    this.effects.push(new Explosion(pos.x, pos.y, size, vel ? vel.x : 0, vel ? vel.y : 0));
    for (let i = 0; i < count / 2; i++) this.effects.push(new Particle(pos.x, pos.y, rgb, 5, 30 + Math.random() * 25));
  }

  levelComplete() {
    const bonus = 10000 * this.level;
    this.score += bonus;
    this.level++;
    this.showBanner("Secteur nettoyé ! Ramassez le butin…", 150);
    this.effects.push(new ScorePopup(GAME_W / 2, GAME_H / 2, `BONUS ${bonus}`, [255, 230, 120], 18));
    this.upgradeDelay = 180;
  }

  openUpgradeMenu() {
    this.upgradeMenu.open(this.player);
    if (this.upgradeMenu.empty) this.startNextLevel(); // tout est déjà au maximum
    else this.state = "upgrade";
  }

  // Choix i (0..2) dans le menu d'évolution ; i absent = sélection courante
  chooseUpgrade(i = this.upgradeMenu.selected) {
    // on ignore les touches pendant 30 frames : évite un choix accidentel en plein tir
    if (this.state !== "upgrade" || this.upgradeMenu.age < 30) return;
    const u = this.upgradeMenu.pick(i, this.player);
    if (!u) return;
    this.effects.push(new ScorePopup(this.player.pos.x, this.player.pos.y - 26, u.title, u.col, 12));
    this.startNextLevel();
  }

  startNextLevel() {
    this.state = "play";
    this.backdrop = new Backdrop(GAME_W, GAME_H, this.waves.theme.backdrop); // nouveau secteur, nouveau décor
    this.showBanner(`Niveau ${this.level} — ${this.waves.theme.name}`, 180);
  }

  // Mémorise le score de la partie qui se termine comme « dernier score » du mode courant
  recordLastScore() {
    this.lastScores[this.mode] = this.score;
    if (this.mode !== "solo") return;
    try {
      localStorage.setItem(Game.LAST_KEY, String(this.score));
    } catch (e) {
      // stockage indisponible
    }
  }

  gameOver() {
    this.state = "gameover";
    // écran de défaite : la musique s'arrête et un jingle de défaite est généré
    if (typeof music !== "undefined") music.pause();
    if (typeof sfx !== "undefined") sfx.defeat();
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      try {
        localStorage.setItem(Game.HI_KEY, String(this.hiScore));
      } catch (e) {
        // stockage indisponible : record gardé pour la session
      }
    }
  }

  // ------------------------------------------------------------------ menu de choix du jeu

  // i = 0 : shoot'em up (passe d'abord par le bestiaire) ; i = 1 : jeu du serpent (autre page)
  selectGame(i = this.menuIndex) {
    if (this.state !== "title") return;
    this.menuIndex = i;
    if (i === 1) {
      window.location.href = "snake/index.html";
      return;
    }
    this.menuIndex = 0;
    this.state = "modeSelect";
  }

  // Shoot'em up : i = 0 → Solo (clavier) ; i = 1 → Mode IA (le vaisseau apprend seul)
  selectMode(i = this.menuIndex) {
    if (this.state !== "modeSelect") return;
    this.mode = i === 1 ? "ai" : "solo";
    this.simSpeed = 1;
    this.state = "bestiary";
  }

  // Échap : on quitte la partie et on revient à l'écran de lancement, comme au premier
  // démarrage (partie effacée, mode Solo, secteur 1, réglages remis par défaut).
  // L'apprentissage de l'IA (essaim et pilote) est conservé.
  backToMenu() {
    // une partie quittée en cours compte comme « dernier score »
    if (this.state === "gameover" || (["play", "pause", "upgrade"].includes(this.state) && this.score > 0)) {
      this.recordLastScore();
    }
    this.mode = "solo";
    this.simSpeed = 1;
    this.autoFire = false;
    Vehicle.debug = false;
    this.reset();
    this.menuIndex = 0;
    this.state = "title";
    if (typeof music !== "undefined") music.resume();
  }

  togglePause() {
    if (this.state === "play") this.state = "pause";
    else if (this.state === "pause") this.state = "play";
  }

  // ------------------------------------------------------------------ rendu

  draw() {
    push();
    if (this.shake > 0) translate(random(-this.shake, this.shake) * 0.5, random(-this.shake, this.shake) * 0.5);
    noStroke();
    fill(...this.waves.theme.bg); // couleur de secours (bords pendant les secousses)
    rect(-20, -20, GAME_W + 40, GAME_H + 40);
    this.backdrop.show(); // décor pixel art du secteur (Ansimuz)

    if (Vehicle.debug) {
      const paths = new Set(this.enemies.filter((e) => e instanceof Scout).map((e) => e.path));
      for (const path of paths) path.show();
    }

    for (const a of this.asteroids) a.show();
    for (const u of this.powerUps) u.show();
    for (const e of this.enemies) e.show();
    for (const b of this.playerBullets) b.show();
    if (this.state !== "title") this.player.show();
    for (const b of this.enemyBullets) b.show();
    for (const fx of this.effects) fx.show();

    if (this.bombFx) {
      push();
      noFill();
      stroke(120, 255, 180, (255 * this.bombFx.life) / 40);
      strokeWeight(6);
      circle(this.bombFx.x, this.bombFx.y, this.bombFx.r * 2);
      pop();
    }

    if (Vehicle.debug) this.drawDebug();
    pop();

    this.hud.draw(this);
    this.hud.drawOverlays(this);
  }

  drawDebug() {
    for (const e of this.enemies) {
      e.drawDebug();
      e.drawLabel();
    }
    for (const o of this.player.options) o.drawDebug();
    for (const b of this.playerBullets) if (b instanceof HomingMissile) b.drawDebug();
    for (const b of this.enemyBullets) {
      if (b.homing > 0) b.drawDebug();
      else b.debugShapes.length = 0;
    }
    for (const list of [this.asteroids, this.powerUps, this.effects]) for (const v of list) v.debugShapes.length = 0;
    if (this.player.pilot) this.player.drawDebug(); // forces du pilote IA
    else this.player.debugShapes.length = 0;
  }
}
