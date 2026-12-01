// =============================================================================
// PilotDNA — génome du pilote automatique du vaisseau (Mode IA).
// Chaque gène est un nombre dans [0, 1] converti en paramètre réel par PilotDNA.GENES.
// Les gènes règlent les POIDS des steering behaviors que le pilote combine
// (somme pondérée) : l'algorithme génétique apprend quelle combinaison survit le plus
// longtemps et marque le plus de points.
// =============================================================================
class PilotDNA {
  static GENES = [
    { key: "dodge", label: "Esquive balles", min: 0, max: 4 }, // EVADE des balles ennemies
    { key: "perception", label: "Perception", min: 30, max: 150 }, // rayon de détection des balles (px)
    { key: "caution", label: "Prudence", min: 0, max: 3 }, // FLEE des vaisseaux / astéroïdes
    { key: "attack", label: "Attaque", min: 0, max: 2 }, // ARRIVE sous l'ennemi le plus proche
    { key: "greed", label: "Bonus", min: 0, max: 2 }, // SEEK du bonus le plus proche
    { key: "home", label: "Retour base", min: 0, max: 1.5 }, // ARRIVE vers la position de repos
    { key: "height", label: "Altitude", min: 0.5, max: 0.95 }, // hauteur de jeu préférée (fraction de l'écran)
    { key: "focusAt", label: "Seuil focus", min: 1, max: 10 }, // nb de balles proches → mode lent
  ];

  constructor(genes = null) {
    this.genes = genes ? genes.slice() : PilotDNA.GENES.map(() => Math.random());
  }

  value(key) {
    const i = PilotDNA.GENES.findIndex((g) => g.key === key);
    const g = PilotDNA.GENES[i];
    return g.min + this.genes[i] * (g.max - g.min);
  }

  // Croisement uniforme : chaque gène vient de l'un ou l'autre parent
  crossover(partner) {
    return new PilotDNA(this.genes.map((v, i) => (Math.random() < 0.5 ? v : partner.genes[i])));
  }

  // Mutation gaussienne bornée dans [0, 1]
  mutate(rate = 0.2, amount = 0.15) {
    for (let i = 0; i < this.genes.length; i++) {
      if (Math.random() < rate) {
        this.genes[i] = Math.min(1, Math.max(0, this.genes[i] + randomGaussian() * amount));
      }
    }
    return this;
  }
}
