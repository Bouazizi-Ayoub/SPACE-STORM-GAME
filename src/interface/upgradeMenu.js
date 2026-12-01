// =============================================================================
// UpgradeMenu — écran de choix d'évolution entre deux secteurs.
// À la fin de chaque niveau, 3 évolutions sont tirées au hasard parmi celles encore
// disponibles ; le joueur en choisit UNE (touches 1/2/3, ←/→ + Entrée, ou clic).
// Ce n'est pas un élément animé du jeu (interface), il n'hérite donc pas de Vehicle.
// Les gains sont volontairement modestes et plafonnés pour garder le jeu exigeant.
// =============================================================================
class UpgradeMenu {
  static POOL = [
    {
      id: "power",
      icon: "P",
      title: "Puissance +1",
      desc: "Passe au niveau de\npuissance suivant",
      col: [255, 90, 80],
      can: (p) => p.powerLevel < 3,
      apply: (p) => p.addPower(Player.POWER_STEP),
    },
    {
      id: "life",
      icon: "♥",
      title: "Vie supplémentaire",
      desc: "+1 vie",
      col: [255, 120, 220],
      can: (p) => p.lives < Player.MAX_LIVES,
      apply: (p) => (p.lives += 1),
    },
    {
      id: "bomb",
      icon: "B",
      title: "Bombe +1",
      desc: "+1 bombe en réserve",
      col: [80, 220, 120],
      can: (p) => p.bombs < Player.MAX_BOMBS,
      apply: (p) => (p.bombs += 1),
    },
    {
      id: "rate",
      icon: "»",
      title: "Cadence de tir",
      desc: "Tir principal plus\nrapide (max 2 fois)",
      col: [255, 230, 90],
      can: (p) => p.fireDelay > 3,
      apply: (p) => (p.fireDelay -= 1),
    },
    {
      id: "engine",
      icon: "⇧",
      title: "Moteurs",
      desc: "Vitesse max +8 %\n(max 3 fois)",
      col: [120, 200, 255],
      can: (p) => p.engineLevel < 3,
      apply: (p) => {
        p.engineLevel++;
        p.baseSpeed *= 1.08;
      },
    },
    {
      id: "shield",
      icon: "◯",
      title: "Bouclier",
      desc: "Absorbe le prochain\nimpact (1 seul)",
      col: [140, 240, 255],
      can: (p) => p.shield === 0,
      apply: (p) => (p.shield = 1),
    },
    {
      id: "magnet",
      icon: "U",
      title: "Aimant",
      desc: "Attire les bonus\nde plus loin",
      col: [200, 160, 255],
      can: (p) => p.magnetR < 160,
      apply: (p) => (p.magnetR += 35),
    },
    {
      id: "blast",
      icon: "✸",
      title: "Bombe renforcée",
      desc: "Dégâts de la bombe\n+40 % (max 2 fois)",
      col: [120, 255, 180],
      can: (p) => p.bombPower < 1.8,
      apply: (p) => (p.bombPower += 0.4),
    },
  ];

  constructor() {
    this.choices = [];
    this.selected = 0;
    this.age = 0;
  }

  // Tire 3 évolutions distinctes encore applicables
  open(player) {
    const available = UpgradeMenu.POOL.filter((u) => u.can(player));
    this.choices = shuffle(available).slice(0, 3);
    this.selected = 0;
    this.age = 0;
  }

  get empty() {
    return this.choices.length === 0;
  }

  move(dir) {
    if (this.empty) return;
    this.selected = (this.selected + dir + this.choices.length) % this.choices.length;
  }

  cardRect(i) {
    const n = this.choices.length;
    const w = 136;
    const gap = 12;
    const x0 = (GAME_W - (n * w + (n - 1) * gap)) / 2;
    return { x: x0 + i * (w + gap), y: 230, w, h: 190 };
  }

  // Index de la carte sous la souris, ou -1
  hit(mx, my) {
    for (let i = 0; i < this.choices.length; i++) {
      const r = this.cardRect(i);
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return i;
    }
    return -1;
  }

  // Applique le choix i et retourne l'évolution choisie
  pick(i, player) {
    const u = this.choices[i];
    if (!u) return null;
    u.apply(player);
    this.choices = [];
    return u;
  }

  update() {
    this.age++;
    const i = this.hit(mouseX, mouseY);
    if (i >= 0) this.selected = i;
  }

  draw(game) {
    push();
    noStroke();
    fill(0, 185);
    rect(0, 0, GAME_W, GAME_H);
    textAlign(CENTER, CENTER);
    fill(255, 230, 120);
    textStyle(BOLD);
    textSize(24);
    text("SECTEUR NETTOYÉ !", GAME_W / 2, 130);
    textStyle(NORMAL);
    fill(210);
    textSize(13);
    text(`Choisissez une évolution avant le niveau ${game.level} — ${game.waves.theme.name}`, GAME_W / 2, 170, GAME_W - 30);

    this.choices.forEach((u, i) => {
      const r = this.cardRect(i);
      const sel = i === this.selected;
      const lift = sel ? -6 + Math.sin(this.age * 0.12) * 2 : 0;
      push();
      translate(0, lift);
      fill(20, 24, 44, 240);
      stroke(...u.col, sel ? 255 : 110);
      strokeWeight(sel ? 3 : 1.5);
      rect(r.x, r.y, r.w, r.h, 10);
      noStroke();
      fill(...u.col, 60);
      circle(r.x + r.w / 2, r.y + 52, 64);
      fill(...u.col);
      textStyle(BOLD);
      textSize(28);
      text(u.icon, r.x + r.w / 2, r.y + 52);
      fill(255);
      textSize(13);
      text(u.title, r.x + r.w / 2, r.y + 104);
      textStyle(NORMAL);
      fill(185);
      textSize(11);
      text(u.desc, r.x + r.w / 2, r.y + 140);
      fill(sel ? 255 : 130);
      textSize(11);
      text(`[ ${i + 1} ]`, r.x + r.w / 2, r.y + r.h - 16);
      pop();
    });

    fill(160);
    textSize(11);
    text("1 / 2 / 3, ← → + Entrée, ou clic", GAME_W / 2, 470);
    pop();
  }
}
