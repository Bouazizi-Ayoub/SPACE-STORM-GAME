// =============================================================================
// SnakeHud — panneau d'informations à droite (même style que le Hud de Space Storm)
// + bannières et écrans (départ, pause, collision, game over, victoire).
// =============================================================================
class SnakeHud {
  draw(game) {
    const x0 = GAME_W;
    const w = HUD_W;
    const L = x0 + 14;
    push();
    noStroke();
    fill(26, 18, 42); // violet nuit (palette Ansimuz)
    rect(x0, 0, w, GAME_H);
    stroke(90, 60, 130);
    line(x0, 0, x0, GAME_H);
    noStroke();

    let y = 16;
    textAlign(LEFT, TOP);
    // logo pixel art (même style que Space Storm)
    PixelText.draw("SERPENT ARRIVAL", L - 2, y, 2, { top: [150, 240, 255], bottom: [60, 110, 255], shadow: [60, 20, 90] });
    y += 30;

    // Écran de départ : le panneau n'affiche QUE les touches, jusqu'au lancement de la partie
    if (game.state === "ready") {
      this.drawKeyBox(SnakeHud.KEYS_READY, "TOUCHES", x0 + 8, y, w - 16);
      pop();
      return;
    }

    // ---------------------------------------- carte de score : score actuel, dernier score, record
    y = this.box(L - 6, y, w - 16, 92, "SCORE");
    PixelText.draw(String(game.score), L, y + 2, 3, { top: [255, 235, 150], bottom: [255, 150, 60], shadow: [60, 20, 90] });
    y += 32;
    this.row("Dernier score", game.lastScore === null ? "—" : game.lastScore, L, y, w);
    this.row("Record", Math.max(game.hiScore, game.score), L, (y += 15), w);
    y += 26;

    this.row("Niveau", `${game.level} / ${SnakeGame.LEVELS}${game.bossLevel ? "  ☠ BOSS" : ""}`, L, y, w);
    this.row("Longueur", `${game.player.length} anneaux`, L, (y += 16), w);
    y += 22;

    // vies (libellé en police pixel, icônes = vaisseau du jeu)
    this.pixelLabel("VIES", L, y);
    for (let i = 0; i < SnakeGame.MAX_LIVES; i++) this.lifeIcon(L + 64 + i * 18, y + 6, i < game.lives);
    y += 22;

    // progression du niveau
    const need = game.pointsNeeded();
    this.pixelLabel(`POINTS ${game.levelScore}/${need}`, L, y);
    y += 20;
    this.pixelBar(L, y, w - 30, game.levelScore / need, [255, 170, 80]);
    y += 20;

    // ---------------------------------------- serpent amiral
    y = this.box(L - 6, y, w - 16, 84, "☠ Serpent amiral");
    textSize(10);
    const b = game.boss;
    if (!b) {
      fill(140);
      text("Aucun pour l'instant (apparaît au niveau 4).", L, y);
    } else if (b.dead) {
      fill(255, 210, 90);
      text(`Détruit ! Retour dans ${Math.ceil(b.respawnTimer / 60)} s`, L, y);
    } else if (game.token) {
      fill(255, 220, 80);
      text("⚡ Jeton disponible : attrapez-le !", L, y);
      this.bar(L, y + 18, w - 40, game.token.life / Token.LIFETIME, [255, 210, 80]);
    } else {
      fill(255, 120, 200);
      text("En chasse ! Survivez pour obtenir le jeton.", L, y);
      this.bar(L, y + 18, w - 40, game.survival / SnakeGame.TOKEN_DELAY, [190, 90, 230]);
    }
    y += 70;

    // ---------------------------------------- algorithmes
    y = this.box(L - 6, y, w - 16, 176, "🧠 Algorithmes à l'écran");
    const algos = [
      [[230, 130, 70], "Votre serpent", "Arrive (souris) + Avoid + Containment"],
      [[90, 220, 255], "Anneaux", "Arrive derrière le maillon précédent"],
      [[190, 90, 230], "Serpent amiral", "Seek + Avoid + Containment"],
      [[170, 150, 130], "Astéroïdes mobiles", "Wander + Containment"],
      [[255, 170, 80], "Orbes d'énergie", "Wander + Containment"],
      [[255, 210, 80], "Jeton anti-boss", "Freinage (immobile)"],
    ];
    for (const [col, name, algo] of algos) {
      fill(...col);
      circle(L + 4, y + 6, 7);
      fill(230);
      textSize(10);
      textStyle(BOLD);
      text(name, L + 12, y);
      textStyle(NORMAL);
      fill(160);
      textSize(9);
      text(algo, L + 12, y + 12);
      y += 25;
    }

    pop();
  }

  // Touches de l'écran de départ (le panneau n'affiche qu'elles)
  static KEYS_READY = [
    ["ENTRÉE / CLIC", "commencer"],
    ["ÉCHAP", "retour à l'accueil"],
    ["N", "musique"],
  ];

  // Commandes de la partie : [touche] + action, bien lisibles
  static CONTROLS = [
    ["SOURIS", "guider le serpent"],
    ["ENTRÉE / CLIC", "jouer / réessayer"],
    ["P", "pause"],
    ["N", "musique"],
    ["D / I", "debug"],
    ["ÉCHAP", "quitter"],
    ["H", "masquer l'aide"],
  ];

  // Encadré des commandes, en bas à droite (bas du panneau latéral : ne cache pas le terrain)
  drawControls() {
    const lineH = 14;
    const h = 22 + SnakeHud.CONTROLS.length * lineH;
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
    this.drawKeyBox(SnakeHud.CONTROLS, "COMMANDES", x, y, HUD_W - 16);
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

  bar(x, y, w, ratio, col) {
    fill(45);
    rect(x, y, w, 7, 3);
    fill(...col);
    rect(x, y, w * constrain(ratio, 0, 1), 7, 3);
  }

  lifeIcon(x, y, full) {
    if (full && atlas.drawCell("ship", 2, 0, 16, 24, x, y, 11, 16)) return;
    push();
    translate(x, y);
    rotate(-Math.PI / 2);
    stroke(20, 40, 80);
    fill(full ? color(70, 160, 255) : color(50, 55, 75));
    triangle(8, 0, -5, -6, -5, 6);
    pop();
  }

  // ------------------------------------------------------------------ écrans

  constructor() {
    this.showControls = true; // encadré des commandes en haut à gauche (touche H)
  }

  drawOverlays(game) {
    push();
    textAlign(CENTER, CENTER);
    const cx = GAME_W / 2;
    if (game.banner && game.state === "play") {
      const bn = game.banner;
      const a = Math.min(1, bn.life / 30, (bn.max - bn.life + 1) / 15);
      noStroke();
      fill(0, 140 * a);
      rect(0, GAME_H * 0.3 - 22, GAME_W, 44);
      fill(255, 255 * a);
      textSize(17);
      textStyle(BOLD);
      text(bn.text, cx, GAME_H * 0.3);
    }

    if (game.state === "play" || game.state === "pause") this.drawControls();
    if (game.state === "ready") this.readyScreen(game);
    else if (game.state === "pause") this.centerText("PAUSE", "P pour reprendre   ·   Échap : quitter");
    else if (game.state === "dead") {
      this.centerText("COLLISION !", `Vous perdez une vie — il en reste ${game.lives}.\n\nENTRÉE ou clic : réessayer le niveau ${game.level}`, [255, 210, 90]);
    } else if (game.state === "gameover") {
      this.centerText("GAME OVER", `Score : ${game.score}   ·   Record : ${game.hiScore}\n\nPlus de vies : retour au niveau 1.\n\nENTRÉE ou clic pour rejouer   ·   Échap : quitter (écran d'accueil)`, [255, 90, 90]);
    } else if (game.state === "won") {
      this.centerText("VICTOIRE !", `Les 10 niveaux sont conquis — score : ${game.score}\n\nENTRÉE ou clic pour rejouer   ·   Échap : quitter (écran d'accueil)`, [255, 220, 80]);
    }
    pop();
  }

  centerText(title, sub, col = [255, 255, 255]) {
    noStroke();
    fill(0, 170);
    rect(0, 0, GAME_W, GAME_H);
    fill(...col);
    textStyle(BOLD);
    textSize(34);
    text(title, GAME_W / 2, GAME_H * 0.38);
    textStyle(NORMAL);
    textSize(13);
    fill(210);
    text(sub, GAME_W / 2, GAME_H * 0.55);
  }

  readyScreen(game) {
    noStroke();
    fill(4, 6, 16, 215);
    rect(0, 0, GAME_W, GAME_H);
    const cx = GAME_W / 2;
    // logo pixel art, mêmes dégradés néon que SPACE STORM
    PixelText.draw("SERPENT", cx, 70, 7, { align: "center", top: [150, 240, 255], bottom: [60, 110, 255], wave: 2 });
    PixelText.draw("ARRIVAL", cx, 135, 7, { align: "center", top: [255, 180, 225], bottom: [235, 60, 150], wave: 2 });
    textStyle(NORMAL);
    textSize(13);
    fill(210);
    const rules = [
      "Guidez le serpent avec la souris : la tête ARRIVE sur le réticule et freine en douceur.",
      "Chaque cristal d'énergie = 1 point et 1 anneau de plus.",
      `Niveaux 1 à 3 : ${SnakeGame.POINTS_NORMAL} points · niveaux 4 à 10 : ${SnakeGame.POINTS_BOSS} points face au serpent amiral.`,
      `Survivez 10 s au boss : un jeton doré apparaît — attrapez-le pour le détruire (+${SnakeGame.BOSS_KILL_POINTS} à chaque fois).`,
      "Ne touchez ni les astéroïdes ni la tête du boss. 3 vies.",
    ];
    rules.forEach((r, i) => text(r, 30, 238 + i * 30, GAME_W - 60, 26));
    fill(255, 255, 255, 150 + 105 * Math.sin(frameCount * 0.08));
    textStyle(BOLD);
    textSize(16);
    text("ENTRÉE ou clic pour commencer", cx, 450);
    textStyle(NORMAL);
    textSize(11);
    fill(140);
    text("Échap : quitter (écran d'accueil)", cx, 480);
  }
}
