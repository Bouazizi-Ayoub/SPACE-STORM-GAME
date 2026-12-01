// =============================================================================
// DNA — génome d'un drone de l'essaim (algorithme génétique, cf. dossiers
// 8-EvolutionarySteeringBehavior et 10-missiles genetic algo).
// Chaque gène est un nombre dans [0, 1], converti en paramètre réel par DNA.GENES.
// Les gènes règlent les POIDS des steering behaviors : l'IA apprend quelle combinaison
// de comportements est la plus dangereuse pour le joueur.
// =============================================================================
class DNA {
  static GENES = [
    { key: "maxSpeed", label: "Vitesse", min: 1.8, max: 4.5 },
    { key: "separation", label: "Séparation", min: 0.3, max: 3 },
    { key: "alignment", label: "Alignement", min: 0, max: 2 },
    { key: "cohesion", label: "Cohésion", min: 0, max: 2 },
    { key: "hunt", label: "Chasse joueur", min: 0, max: 2 },
    { key: "dodge", label: "Esquive balles", min: 0, max: 3.5 },
    { key: "fireRate", label: "Cadence de tir", min: 0, max: 1 }, // 0 = lent, 1 = rapide
    { key: "perception", label: "Perception", min: 30, max: 110 },
  ];

  constructor(genes = null) {
    this.genes = genes ? genes.slice() : DNA.GENES.map(() => Math.random());
  }

  // Valeur réelle d'un gène
  value(key) {
    const i = DNA.GENES.findIndex((g) => g.key === key);
    const g = DNA.GENES[i];
    return g.min + this.genes[i] * (g.max - g.min);
  }

  // Croisement à un point
  crossover(partner) {
    const cut = Math.floor(Math.random() * this.genes.length);
    const genes = this.genes.map((v, i) => (i < cut ? v : partner.genes[i]));
    return new DNA(genes);
  }

  // Mutation gaussienne bornée dans [0, 1]
  mutate(rate = 0.15, amount = 0.2) {
    for (let i = 0; i < this.genes.length; i++) {
      if (Math.random() < rate) {
        this.genes[i] = Math.min(1, Math.max(0, this.genes[i] + randomGaussian() * amount));
      }
    }
    return this;
  }
}
