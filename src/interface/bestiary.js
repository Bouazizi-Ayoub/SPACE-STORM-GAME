// =============================================================================
// Bestiary — écran de présentation affiché quand on choisit le shoot'em up :
// une ligne par monstre / obstacle / objet, avec son vrai rendu et une description
// (rôle dans le jeu + steering behavior utilisé).
// C'est un écran d'interface : il n'hérite pas de Vehicle. Les modèles qu'il affiche
// sont, eux, de vraies instances des classes du jeu (toutes des Vehicle).
// =============================================================================
class Bestiary {
  static ROW_H = 56;
  static TOP = 74;

  constructor() {
    this.age = 0;
    // Modèles affichés (créés une seule fois) et facteur d'échelle de l'icône
    const boss = new Boss(0, 0, 1, 0);
    this.entries = [
      {
        name: "Éclaireur",
        tag: "Path following",
        col: [255, 210, 70],
        desc: "Arrive en escadrille en suivant une trajectoire. Fragile, tire des balles jaunes simples. Abattez-les avant qu'ils ne sortent.",
        models: [new Scout(Path.preset("sLeft"), 1)],
      },
      {
        name: "Kamikaze",
        tag: "Pursuit + Avoid",
        col: [255, 80, 70],
        desc: "Fonce vers l'endroit où vous ALLEZ être, en contournant les astéroïdes. Dès le niveau 2, explose en anneau de balles.",
        models: [new Kamikaze(0, 0, 1)],
      },
      {
        name: "Drone d'essaim",
        tag: "Flocking + IA génétique",
        col: [80, 220, 255],
        desc: "Vole en groupe et esquive vos tirs. Ses réglages évoluent à chaque vague : l'essaim apprend à vous toucher. Rouge = chasseur, bleu = esquiveur.",
        models: [new SwarmDrone(0, 0, new DNA(), 1)],
      },
      {
        name: "Canonnière",
        tag: "Arrive + Evade",
        col: [90, 230, 120],
        desc: "Se poste en haut de l'écran, esquive vos balles et tire des éventails verts. Résistante (barre de vie) ; repart après ~15 s.",
        models: [new Gunship(0, createVector(0, 0), 1)],
      },
      {
        name: "Gardien",
        tag: "Interpose",
        col: [80, 140, 255],
        desc: "Se place entre vous et le boss (ou une canonnière) pour encaisser vos tirs. Disparaît quand son protégé est détruit.",
        models: [new Guardian(0, 0, boss, 1)],
      },
      {
        name: "Vaisseau amiral",
        tag: "Action selection",
        col: [190, 90, 230],
        desc: "Un boss différent par secteur. 3 phases selon sa vie : il change de déplacement, de tirs, et appelle des renforts.",
        models: [boss],
        scale: 0.55,
      },
      {
        name: "Astéroïde",
        tag: "Obstacle",
        col: [170, 150, 130],
        desc: "Entouré d'une aura rouge (ceux du décor n'en ont pas). Le percuter coûte une vie. Destructible (+50 pts) ; les ennemis l'évitent (obstacle avoidance).",
        models: [new Asteroid(0, 0)],
        scale: 0.8,
      },
      {
        name: "Balles ennemies",
        tag: "Seek · force centripète",
        col: [255, 255, 255],
        desc: "Droites, courbes (spirales) ou chercheuses. Votre hitbox est le point rouge (Maj). Frôler une balle rapporte des points.",
        shots: [["ball", "yellow"], ["rice", "red"], ["fire", "orange"]],
      },
      {
        name: "Bonus",
        tag: "Arrive (aimant)",
        col: [255, 120, 220],
        desc: "Orbe orange = puissance · orbe bleu = bombe · carré bleu = points · 1UP = vie. Ils viennent à vous quand vous approchez.",
        models: [new PowerUp(0, 0, "power"), new PowerUp(0, 0, "bomb"), new PowerUp(0, 0, "life")],
      },
    ];
    // les modèles regardent vers le bas, comme en jeu
    for (const e of this.entries) for (const m of e.models || []) m.vel.set(0, 1);
  }

  update() {
    this.age++;
  }

  draw() {
    push();
    noStroke();
    fill(14, 8, 26, 215);
    rect(0, 0, GAME_W, GAME_H);

    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(20);
    fill(120, 200, 255);
    text("BESTIAIRE", GAME_W / 2, 28);
    textStyle(NORMAL);
    textSize(11);
    fill(170);
    text("Ce que vous allez affronter — et l'algorithme qui le pilote", GAME_W / 2, 50);

    this.entries.forEach((e, i) => this.drawRow(e, Bestiary.TOP + i * Bestiary.ROW_H, i));

    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(14);
    fill(255, 255, 255, 150 + 105 * Math.sin(this.age * 0.08));
    text("ENTRÉE pour décoller   ·   Échap : retour au menu", GAME_W / 2, GAME_H - 22);
    pop();
  }

  drawRow(e, y, i) {
    const iconX = 40;
    const cy = y + Bestiary.ROW_H / 2 - 4;
    // fond de ligne
    noStroke();
    fill(255, 255, 255, i % 2 === 0 ? 10 : 4);
    rect(8, y, GAME_W - 16, Bestiary.ROW_H - 4, 6);

    // icône : vraie instance du jeu, légèrement animée
    const bob = Math.sin(this.age * 0.06 + i) * 2;
    if (e.models) {
      const n = e.models.length;
      e.models.forEach((m, k) => {
        push();
        translate(iconX + (k - (n - 1) / 2) * 22, cy + bob);
        scale(e.scale || (n > 1 ? 0.8 : 1));
        m.pos.set(0, 0);
        m.show();
        pop();
      });
    } else if (e.shots) {
      e.shots.forEach(([family, colorName], k) => {
        atlas.drawShot(family, colorName, iconX + (k - 1) * 14, cy + bob, Math.PI / 2, 1);
      });
    }

    // texte
    const tx = 82;
    textAlign(LEFT, TOP);
    textStyle(BOLD);
    textSize(12);
    fill(...e.col);
    text(e.name, tx, y + 5);
    const nameW = textWidth(e.name);
    textStyle(NORMAL);
    textSize(9);
    fill(140, 200, 255);
    text(e.tag, tx + nameW + 8, y + 7);
    fill(200);
    textSize(10);
    text(e.desc, tx, y + 21, GAME_W - tx - 16, Bestiary.ROW_H - 22);
  }
}
