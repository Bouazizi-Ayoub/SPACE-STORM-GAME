// =============================================================================
// Hud — panneau d'informations à droite du terrain + écrans (titre, choix du mode,
// pause, game over). En Mode IA, le panneau montre l'apprentissage du pilote : génération,
// gènes du pilote en cours, courbe de fitness par génération. Il liste aussi les
// algorithmes de steering actuellement à l'écran.
// =============================================================================
class Hud {
  static ENEMY_INFO = [
    { cls: "Scout", name: "Éclaireur", col: [255, 210, 70] },
    { cls: "Kamikaze", name: "Kamikaze", col: [255, 80, 70] },
    { cls: "SwarmDrone", name: "Drone d'essaim", col: [80, 220, 255] },
    { cls: "Gunship", name: "Canonnière", col: [90, 230, 120] },
    { cls: "Guardian", name: "Gardien", col: [80, 140, 255] },
    { cls: "Boss", name: "Vaisseau amiral", col: [190, 90, 230] },
  ];

  constructor() {
    this.showControls = true; // encadré des commandes en haut à gauche (touche H)
  }

  // Écrans où le panneau n'affiche que les touches
  static MENU_STATES = ["title", "modeSelect", "bestiary"];

  static KEYS_TITLE = [
    ["↑ ↓", "choisir un jeu"],
    ["1 / 2", "choix direct"],
    ["ENTRÉE", "valider"],
    ["CLIC", "choisir une carte"],
    ["N", "musique"],
  ];

  static KEYS_MODE = [
    ["↑ ↓", "choisir un mode"],
    ["1 / 2", "Solo / Mode IA"],
    ["ENTRÉE", "valider"],
    ["CLIC", "choisir une carte"],
    ["ÉCHAP", "retour à l'accueil"],
    ["N", "musique"],
  ];

  static KEYS_BESTIARY = [
    ["ENTRÉE", "décoller"],
    ["ÉCHAP", "retour à l'accueil"],
    ["N", "musique"],
  ];

  // Commandes de la partie : [touche] + action, bien lisibles
  static CONTROLS_SOLO = [
    ["← ↑ ↓ →  ZQSD", "bouger"],
    ["ESPACE / J", "tirer"],
    ["F", "tir automatique"],
    ["MAJ", "focus (lent)"],
    ["X / K", "bombe"],
    ["P", "pause"],
    ["N", "musique"],
    ["I", "debug"],
    ["ÉCHAP", "quitter"],
    ["H", "masquer l'aide"],
  ];

  static CONTROLS_AI = [
    ["+ / −", "vitesse IA"],
    ["R", "réinitialiser l'IA"],
    ["P", "pause"],
    ["N", "musique"],
    ["I", "debug (forces)"],
    ["ÉCHAP", "quitter"],
    ["H", "masquer l'aide"],
  ];

  // Hauteur de l'encadré des commandes (0 hors partie) : le panneau latéral lui réserve le bas
  controlsHeight(game) {
    if (game.state !== "play" && game.state !== "pause") return 0;
    if (!this.showControls) return 18;
    return 22 + (game.mode === "ai" ? Hud.CONTROLS_AI : Hud.CONTROLS_SOLO).length * 14;
  }

  // Encadré des commandes, en bas à droite (bas du panneau latéral : ne cache pas le terrain)
  drawControls(game) {
    const h = this.controlsHeight(game);
    const x = GAME_W + 8;
    const y = GAME_H - 8 - h;
    push();
    textAlign(LEFT, TOP);
    textSize(10);
    if (!this.showControls) {
      // étiquette réduite, en bas à droite
      const lx = GAME_W + HUD_W - 8 - 112;
      const ly = GAME_H - 8 - 18;
      noStroke();
      fill(14, 8, 26, 190);
      rect(lx, ly, 112, 18, 4);
      fill(255, 210, 90);
      textStyle(BOLD);
      text("H", lx + 6, ly + 4);
      textStyle(NORMAL);
      fill(235);
      text("afficher l'aide", lx + 20, ly + 4);
      pop();
      return;
    }
    pop();
    const list = game.mode === "ai" ? Hud.CONTROLS_AI : Hud.CONTROLS_SOLO;
    this.drawKeyBox(list, game.mode === "ai" ? "COMMANDES — MODE IA" : "COMMANDES", x, y, HUD_W - 16);
  }

  // Encadré [touche] + action (titre rose, touches en pastilles jaunes) ; retourne sa hauteur
  drawKeyBox(list, title, x, y, w) {
    const lineH = 14;
    const h = 22 + list.length * lineH;
    push();
    textAlign(LEFT, TOP);
    textSize(10);
    stroke(255, 110, 190, 150);
    strokeWeight(1);
    fill(14, 8, 26, 200);
    rect(x, y, w, h, 6);
    noStroke();
    fill(255, 110, 190);
    textStyle(BOLD);
    text(title, x + 8, y + 6);
    list.forEach(([k, action], i) => {
      const ly = y + 22 + i * lineH;
      const kw = textWidth(k) + 8;
      fill(255, 210, 90);
      rect(x + 8, ly - 1, kw, 12, 3);
      fill(20, 10, 30);
      text(k, x + 12, ly);
      textStyle(NORMAL);
      fill(240);
      const label = k === "N" && music ? `${action} (${music.enabled ? "ON" : "OFF"})` : action;
      text(label, x + 14 + kw, ly);
      textStyle(BOLD);
    });
    pop();
    return h;
  }

  draw(game) {
    const x0 = GAME_W;
    const w = HUD_W;
    push();
    noStroke();
    fill(26, 18, 42); // violet nuit (palette Ansimuz)
    rect(x0, 0, w, GAME_H);
    stroke(90, 60, 130);
    line(x0, 0, x0, GAME_H);
    noStroke();

    const L = x0 + 14;
    let y = 16;
    textAlign(LEFT, TOP);
    // logo pixel art (même style que l'écran titre)
    PixelText.draw("SPACE STORM", L - 2, y, 2, { top: [255, 170, 220], bottom: [230, 60, 150], shadow: [60, 20, 90] });
    y += 30;

    // Écrans de menu (accueil, choix du mode, bestiaire) : le panneau n'affiche QUE les touches
    if (Hud.MENU_STATES.includes(game.state)) {
      const keys = game.state === "bestiary" ? Hud.KEYS_BESTIARY : game.state === "modeSelect" ? Hud.KEYS_MODE : Hud.KEYS_TITLE;
      this.drawKeyBox(keys, "TOUCHES", x0 + 8, y, w - 16);
      pop();
      return;
    }

    const p = game.player;
    const ai = game.mode === "ai";
    // ---------------------------------------- carte de score : score actuel, dernier score, record
    y = this.box(L - 6, y, w - 16, 92, ai ? "SCORE — MODE IA" : "SCORE");
    PixelText.draw(String(game.score), L, y + 2, 3, { top: [255, 235, 150], bottom: [255, 150, 60], shadow: [60, 20, 90] });
    y += 32;
    const last = game.lastScores[game.mode];
    this.row("Dernier score", last === null ? "—" : last.toLocaleString("fr-FR"), L, y, w);
    const best = ai ? Math.max(game.aiBestScore, game.score) : Math.max(game.hiScore, game.score);
    this.row(ai ? "Meilleur pilote" : "Record", best.toLocaleString("fr-FR"), L, (y += 15), w);
    y += 26;

    this.row("Niveau", `${game.level} · ${game.waves.theme.name}`, L, y, w);
    y += 18;
    if (!ai) {
      // vies et bombes (inutiles en Mode IA : une touche termine l'essai du pilote)
      // libellés en police pixel ; icônes = sprites du jeu (vaisseau, orbe bleu de la bombe)
      this.pixelLabel("VIES", L, y);
      for (let i = 0; i < Math.max(0, p.lives); i++) this.shipIcon(L + 92 + i * 16, y + 6);
      y += 22;
      this.pixelLabel("BOMBES", L, y);
      for (let i = 0; i < p.bombs; i++) this.bombIcon(L + 92 + i * 16, y + 6);
      y += 22;
    }
    this.pixelLabel(`PUISSANCE ${p.powerLevel}/3`, L, y);
    y += 20;
    this.pixelBar(L, y, w - 30, p.powerPoints / Player.MAX_POWER, [255, 90, 80], 2);
    y += 22;

    // ---------------------------------------- Mode IA : apprentissage du pilote
    if (game.mode === "ai") y = this.pilotBox(game, L, y, w);

    // ---------------------------------------- algorithmes à l'écran
    const ctrlTop = GAME_H - 8 - this.controlsHeight(game) - 8; // place réservée aux commandes
    y = this.box(L - 6, y, w - 16, Math.max(40, Math.min(180, ctrlTop - y)), "🧠 Algorithmes à l'écran");
    const counts = {};
    for (const e of game.enemies) counts[e.constructor.name] = (counts[e.constructor.name] || 0) + 1;
    let any = false;
    if (game.player.pilot) {
      any = true;
      fill(70, 160, 255);
      circle(L + 4, y + 6, 7);
      fill(230);
      textSize(10);
      textStyle(BOLD);
      text("Pilote IA (votre vaisseau)", L + 12, y);
      textStyle(NORMAL);
      fill(160);
      textSize(9);
      text("Evade + Flee + Arrive + Seek (poids = gènes)", L + 12, y + 12);
      y += 25;
    }
    for (const info of Hud.ENEMY_INFO) {
      const n = counts[info.cls];
      if (!n) continue;
      any = true;
      const sample = game.enemies.find((e) => e.constructor.name === info.cls);
      fill(...info.col);
      circle(L + 4, y + 6, 7);
      fill(230);
      textSize(10);
      textStyle(BOLD);
      text(`${info.name} ×${n}`, L + 12, y);
      textStyle(NORMAL);
      fill(160);
      textSize(9);
      text(sample.behavior, L + 12, y + 12);
      y += 25;
      if (y > ctrlTop - 50) break;
    }
    if (game.player.options.length && y < ctrlTop - 40) {
      fill(80, 255, 170);
      circle(L + 4, y + 6, 7);
      fill(230);
      textSize(10);
      text(`Drones d'escorte ×${game.player.options.length}`, L + 12, y);
      fill(160);
      textSize(9);
      text("Offset pursuit (leader following)", L + 12, y + 12);
      y += 25;
    }
    if (!any && !game.player.options.length) {
      fill(130);
      textSize(10);
      text("—", L, y);
    }

    pop();

    this.bossBar(game);
  }

  // Apprentissage du pilote (algorithme génétique) — Mode IA uniquement
  pilotBox(game, L, y, w) {
    const ev = game.pilotEvolution;
    y = this.box(L - 6, y, w - 16, 212, `🤖 Pilote IA — génération ${ev.generation}`);
    textSize(10);
    fill(200);
    const t = game.frame / 60;
    const fit = t + game.score / 1000;
    text(`Pilote ${ev.index + 1} / ${PilotEvolution.POP_SIZE}  ·  essai : ${t.toFixed(0)} s  ·  fitness ${fit.toFixed(1)}`, L, y);
    fill(150);
    const last = ev.lastResult === null ? "—" : ev.lastResult.toFixed(1);
    text(`Précédent : ${last}  ·  meilleur : ${ev.bestEver.toFixed(1)}`, L, y + 13);
    y += 30;
    const dna = game.player.pilot;
    textSize(9);
    for (let i = 0; i < PilotDNA.GENES.length; i++) {
      const gy = y + i * 12;
      fill(170);
      text(PilotDNA.GENES[i].label, L, gy);
      fill(45);
      rect(L + 82, gy + 2, w - 116, 7, 2);
      fill(70, 160, 255);
      rect(L + 82, gy + 2, (w - 116) * (dna ? dna.genes[i] : 0), 7, 2);
    }
    y += PilotDNA.GENES.length * 12 + 4;
    this.fitnessChart(ev.history, L, y, w - 28, 40);
    return y + 58;
  }

  // Libellé en police pixel (même style que le logo et le score)
  pixelLabel(txt, x, y) {
    PixelText.draw(txt, x, y, 2, { top: [150, 240, 255], bottom: [70, 130, 255], shadow: [60, 20, 90] });
  }

  // Jauge pixel art : cadre sombre, remplissage plein, graduations
  pixelBar(x, y, w, ratio, col, steps = 0) {
    push();
    noStroke();
    fill(20, 10, 32);
    rect(x - 2, y - 2, w + 4, 12);
    fill(55, 40, 80);
    rect(x, y, w, 8);
    fill(...col);
    rect(x, y, w * constrain(ratio, 0, 1), 8);
    fill(255, 255, 255, 70);
    rect(x, y, w * constrain(ratio, 0, 1), 2); // reflet
    fill(20, 10, 32);
    for (let i = 1; i < steps; i++) rect(x + (w * i) / steps - 1, y, 2, 8);
    pop();
  }

  row(label, value, x, y, w) {
    fill(160);
    textSize(11);
    textAlign(LEFT, TOP);
    text(label, x, y);
    fill(255);
    textAlign(RIGHT, TOP);
    text(value, x + w - 28, y);
    textAlign(LEFT, TOP);
  }

  box(x, y, w, h, title) {
    fill(40, 28, 64);
    rect(x, y, w, h, 6);
    fill(220);
    textSize(11);
    textStyle(BOLD);
    text(title, x + 6, y + 6);
    textStyle(NORMAL);
    return y + 24;
  }

  // Icône de bombe : orbe bleu de power-up.png (celui du bonus bombe) ; repli : rond vert
  bombIcon(x, y) {
    if (atlas.drawCell("powerUp", SpriteAtlas.frame(6), 1, 16, 16, x, y, 15, 15)) return;
    push();
    noStroke();
    fill(80, 220, 120);
    circle(x, y, 10);
    pop();
  }

  shipIcon(x, y) {
    if (atlas.drawCell("ship", 2, SpriteAtlas.frame(12), 16, 24, x, y, 11, 17)) return;
    push();
    translate(x, y);
    fill(70, 160, 255);
    triangle(0, -6, 6, 5, -6, 5);
    pop();
  }

  // Fitness moyenne et max de l'essaim par génération
  fitnessChart(history, x, y, w, h) {
    fill(18, 12, 30);
    rect(x, y, w, h, 3);
    fill(140);
    textSize(8);
    text("fitness moy. (bleu) / max (blanc) par génération", x, y + h + 3);
    if (history.length < 2) return;
    const data = history.slice(-20);
    const maxV = Math.max(...data.map((d) => d.best), 1);
    const px = (i) => x + 3 + ((w - 6) * i) / (data.length - 1);
    const py = (v) => y + h - 3 - ((h - 6) * v) / maxV;
    noFill();
    stroke(80, 200, 255);
    strokeWeight(1.5);
    beginShape();
    data.forEach((d, i) => vertex(px(i), py(d.avg)));
    endShape();
    stroke(255);
    beginShape();
    data.forEach((d, i) => vertex(px(i), py(d.best)));
    endShape();
    noStroke();
  }

  bossBar(game) {
    const b = game.waves.bossRef;
    if (!b || !b.alive) return;
    push();
    noStroke();
    fill(0, 150);
    rect(8, 6, GAME_W - 16, 26, 4);
    fill(60);
    rect(14, 20, GAME_W - 28, 7, 3);
    fill(b.col);
    rect(14, 20, (GAME_W - 28) * Math.max(0, b.hpRatio), 7, 3);
    stroke(255, 120);
    line(14 + (GAME_W - 28) * 0.33, 18, 14 + (GAME_W - 28) * 0.33, 29);
    line(14 + (GAME_W - 28) * 0.66, 18, 14 + (GAME_W - 28) * 0.66, 29);
    noStroke();
    fill(255);
    textSize(10);
    textAlign(LEFT, TOP);
    text(`${b.name.toUpperCase()} — phase ${Math.max(1, b.phase)} : ${b.behavior}`, 14, 8);
    pop();
  }

  drawOverlays(game) {
    push();
    textAlign(CENTER, CENTER);
    const cx = GAME_W / 2;
    if (game.banner && game.state === "play") {
      const a = Math.min(1, game.banner.life / 30, (game.banner.max - game.banner.life + 1) / 15);
      fill(0, 140 * a);
      noStroke();
      rect(0, GAME_H * 0.3 - 22, GAME_W, 44);
      fill(255, 255 * a);
      textSize(17);
      textStyle(BOLD);
      text(game.banner.text, cx, GAME_H * 0.3);
    }

    if (Vehicle.debug && game.state === "play") this.debugLegend();
    if (game.state === "play" || game.state === "pause") this.drawControls(game);

    if (game.state === "title") this.titleScreen(game);
    else if (game.state === "modeSelect") this.modeScreen(game);
    else if (game.state === "bestiary") game.bestiary.draw();
    else if (game.state === "upgrade") game.upgradeMenu.draw(game);
    else if (game.state === "pause") this.centerText("PAUSE", "P pour reprendre   ·   Échap : quitter");
    else if (game.state === "gameover") {
      this.centerText(
        "GAME OVER",
        `Score : ${game.score.toLocaleString("fr-FR")}   ·   Record : ${game.hiScore.toLocaleString("fr-FR")}\n\n` +
          `ENTRÉE pour rejouer   ·   Échap : quitter (écran d'accueil)`
      );
    }
    pop();
  }

  centerText(title, sub) {
    noStroke();
    fill(0, 170);
    rect(0, 0, GAME_W, GAME_H);
    fill(255);
    textStyle(BOLD);
    textSize(34);
    text(title, GAME_W / 2, GAME_H * 0.4);
    textStyle(NORMAL);
    textSize(13);
    fill(210);
    text(sub, GAME_W / 2, GAME_H * 0.55);
  }

  // Jeux proposés sur l'écran titre
  static GAMES = [
    { title: "Shoot'em up", sub: "Space Storm", col: [80, 170, 255] },
    { title: "Serpent Arrival", sub: "Mangez, grandissez, survivez", col: [120, 230, 140] },
  ];

  // Modes du shoot'em up
  static MODES = [
    { title: "Solo", sub: "Vous pilotez le vaisseau", col: [80, 170, 255] },
    { title: "Mode IA", sub: "Le vaisseau apprend seul (algo. génétique)", col: [255, 120, 200] },
  ];

  menuRect(i) {
    const w = 300;
    const h = 62;
    return { x: (GAME_W - w) / 2, y: GAME_H * 0.5 + i * (h + 14), w, h };
  }

  // Index du jeu sous la souris, ou -1
  menuHit(mx, my) {
    for (let i = 0; i < Hud.GAMES.length; i++) {
      const r = this.menuRect(i);
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return i;
    }
    return -1;
  }

  titleScreen(game) {
    noStroke();
    fill(0, 110);
    rect(0, 0, GAME_W, GAME_H);
    const cx = GAME_W / 2;
    // logo pixel art : dégradés néon cyan / rose, contour sombre, ombre violette, lettres qui ondulent
    PixelText.draw("SPACE", cx, GAME_H * 0.13, 8, { align: "center", top: [150, 240, 255], bottom: [60, 110, 255], wave: 2 });
    PixelText.draw("STORM", cx, GAME_H * 0.13 + 70, 8, { align: "center", top: [255, 180, 225], bottom: [235, 60, 150], wave: 2 });

    this.drawCards(Hud.GAMES, game);

    fill(255, 255, 255, 150 + 105 * Math.sin(frameCount * 0.08));
    textSize(12);
    text("↑ ↓ puis ENTRÉE, touche 1 / 2, ou clic", cx, GAME_H - 40);
  }

  // Choix du mode du shoot'em up : Solo ou Mode IA
  modeScreen(game) {
    noStroke();
    fill(0, 150);
    rect(0, 0, GAME_W, GAME_H);
    const cx = GAME_W / 2;
    textStyle(BOLD);
    textSize(30);
    fill(80, 170, 255);
    text("SHOOT'EM UP", cx, GAME_H * 0.25);
    textStyle(NORMAL);
    textSize(13);
    fill(200);
    text("Qui pilote le vaisseau ?", cx, GAME_H * 0.25 + 40);
    this.drawCards(Hud.MODES, game);
    textSize(11);
    fill(160);
    text(
      "10 pilotes par génération jouent chacun jusqu'à leur 1re touche.\nLes meilleurs se reproduisent : la survie progresse\ngénération après génération.",
      cx,
      GAME_H * 0.5 + 170
    );
    fill(255, 255, 255, 150 + 105 * Math.sin(frameCount * 0.08));
    textSize(12);
    text("↑ ↓ puis ENTRÉE, touche 1 / 2, ou clic   ·   Échap : retour", cx, GAME_H - 40);
  }

  drawCards(list, game) {
    const cx = GAME_W / 2;
    list.forEach((g, i) => {
      const r = this.menuRect(i);
      const sel = i === game.menuIndex;
      stroke(...g.col, sel ? 255 : 90);
      strokeWeight(sel ? 3 : 1.5);
      fill(14, 18, 36, 230);
      rect(r.x, r.y, r.w, r.h, 10);
      noStroke();
      fill(sel ? 255 : 190);
      textSize(18);
      textStyle(BOLD);
      text(`${i + 1}. ${g.title}`, cx, r.y + 24);
      textStyle(NORMAL);
      textSize(11);
      fill(...g.col);
      text(g.sub, cx, r.y + 45);
    });
  }

  debugLegend() {
    const items = [
      ["cible seek", [255, 255, 0]],
      ["rayon arrive", [0, 255, 120]],
      ["position prédite (pursuit)", [255, 120, 0]],
      ["wander", [150, 150, 255]],
      ["chemin / projection", [255, 0, 200]],
      ["détection d'obstacle", [255, 60, 60]],
      ["vitesse · interpose", [0, 220, 255]],
    ];
    noStroke();
    fill(0, 160);
    rect(6, GAME_H - 14 - items.length * 13, 170, items.length * 13 + 8, 4);
    textAlign(LEFT, CENTER);
    textSize(9);
    items.forEach(([label, col], i) => {
      const y = GAME_H - 6 - (items.length - i) * 13 + 6;
      fill(...col);
      rect(12, y - 3, 10, 6);
      fill(230);
      text(label, 28, y);
    });
  }
}
