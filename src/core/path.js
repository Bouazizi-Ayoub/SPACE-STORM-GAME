// =============================================================================
// Path — chemin polyligne + rayon (le "tube" à suivre), cf. 5-2-PathFollowing.
// Les trajectoires d'entrée des escadrilles d'éclaireurs (Scout) sont des Path.
// Ce n'est pas un élément animé : c'est une donnée géométrique.
// =============================================================================
class Path {
  constructor(points, radius = 14) {
    this.points = points.map((p) => createVector(p[0], p[1]));
    this.radius = radius;
  }

  // Trajectoires prédéfinies, exprimées dans le repère du terrain de jeu (GAME_W × GAME_H)
  static preset(name) {
    const W = GAME_W;
    const H = GAME_H;
    const presets = {
      // zigzag en S depuis la gauche
      sLeft: [[-30, 70], [W * 0.75, 120], [W * 0.25, 240], [W * 0.75, 360], [W * 0.3, 470], [-40, 560]],
      // zigzag en S depuis la droite
      sRight: [[W + 30, 70], [W * 0.25, 120], [W * 0.75, 240], [W * 0.25, 360], [W * 0.7, 470], [W + 40, 560]],
      // boucle au centre puis sortie en haut
      loop: [[-30, 200], [W * 0.35, 230], [W * 0.5, 330], [W * 0.65, 230], [W * 0.5, 130], [W * 0.35, 230], [W * 0.6, 300], [W + 40, 260]],
      // plongée en V
      dive: [[W * 0.15, -30], [W * 0.5, H * 0.55], [W * 0.85, -30]],
      // plongée en V inversée
      diveRight: [[W * 0.85, -30], [W * 0.5, H * 0.55], [W * 0.15, -30]],
      // descente en zigzag serré au centre, sortie par le bas
      zigzag: [[W * 0.5, -30], [W * 0.15, 90], [W * 0.85, 180], [W * 0.15, 270], [W * 0.85, 360], [W * 0.5, 460], [W * 0.5, H + 40]],
      // crochet : descend à gauche, remonte et sort à droite
      hookLeft: [[W * 0.2, -30], [W * 0.2, H * 0.5], [W * 0.45, H * 0.6], [W * 0.6, H * 0.35], [W + 40, 80]],
      hookRight: [[W * 0.8, -30], [W * 0.8, H * 0.5], [W * 0.55, H * 0.6], [W * 0.4, H * 0.35], [-40, 80]],
      // balayage horizontal en haut de l'écran
      sweepLeft: [[-30, 60], [W * 0.5, 140], [W + 40, 60]],
      sweepRight: [[W + 30, 200], [W * 0.5, 120], [-40, 200]],
    };
    return new Path(presets[name] || presets.sLeft, 14);
  }

  show() {
    push();
    noFill();
    stroke(255, 0, 200, 60);
    strokeWeight(this.radius * 2);
    strokeJoin(ROUND);
    beginShape();
    for (const p of this.points) vertex(p.x, p.y);
    endShape();
    stroke(255, 0, 200, 160);
    strokeWeight(1);
    beginShape();
    for (const p of this.points) vertex(p.x, p.y);
    endShape();
    pop();
  }
}
