// =============================================================================
// PilotEvolution — algorithme génétique du pilote automatique (Mode IA).
//  • Une génération = POP_SIZE pilotes (PilotDNA), évalués l'un après l'autre.
//  • Chaque pilote joue une partie depuis le niveau 1 jusqu'à sa première touche
//    (ou MAX_FRAMES) : fitness = secondes de survie + score / 1000.
//  • Quand toute la génération est évaluée : élitisme (2) + sélection par roulette
//    + croisement uniforme + mutation → génération suivante.
// Le meilleur génome est conservé dans localStorage pour reprendre l'apprentissage.
// =============================================================================
class PilotEvolution {
  static POP_SIZE = 10;
  static MAX_FRAMES = 60 * 180; // 3 min max par pilote pour garder des générations courtes
  static SAVE_KEY = "space-storm-pilot-best";

  constructor() {
    this.generation = 1;
    this.population = Array.from({ length: PilotEvolution.POP_SIZE }, () => new PilotDNA());
    this.fitness = [];
    this.index = 0;
    this.history = []; // { avg, best } par génération terminée
    this.bestEver = 0;
    this.lastResult = null; // fitness du pilote précédent
    this.loadBest();
  }

  get current() {
    return this.population[this.index];
  }

  // Le pilote courant a terminé son essai
  report(fitness) {
    this.fitness[this.index] = Math.max(0.01, fitness);
    this.lastResult = fitness;
    if (fitness > this.bestEver) {
      this.bestEver = fitness;
      this.saveBest(this.current);
    }
    this.index++;
    if (this.index >= this.population.length) this.nextGeneration();
  }

  nextGeneration() {
    const ranked = this.population
      .map((dna, i) => ({ dna, fitness: this.fitness[i] }))
      .sort((a, b) => b.fitness - a.fitness);
    const sum = ranked.reduce((s, e) => s + e.fitness, 0);
    this.history.push({ generation: this.generation, avg: sum / ranked.length, best: ranked[0].fitness });

    const next = ranked.slice(0, 2).map((e) => new PilotDNA(e.dna.genes)); // élites
    while (next.length < PilotEvolution.POP_SIZE) {
      const a = this.pick(ranked, sum);
      const b = this.pick(ranked, sum);
      next.push(a.crossover(b).mutate());
    }
    this.population = next;
    this.fitness = [];
    this.index = 0;
    this.generation++;
  }

  pick(ranked, sum) {
    let r = Math.random() * sum;
    for (const e of ranked) {
      r -= e.fitness;
      if (r <= 0) return e.dna;
    }
    return ranked[ranked.length - 1].dna;
  }

  // Le meilleur pilote enregistré rejoint la première génération
  loadBest() {
    try {
      const raw = localStorage.getItem(PilotEvolution.SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.genes) && data.genes.length === PilotDNA.GENES.length) {
        this.population[0] = new PilotDNA(data.genes);
        this.bestEver = data.fitness || 0;
      }
    } catch (e) {
      // stockage indisponible ou corrompu : on part de zéro
    }
  }

  saveBest(dna) {
    try {
      localStorage.setItem(PilotEvolution.SAVE_KEY, JSON.stringify({ genes: dna.genes, fitness: this.bestEver }));
    } catch (e) {
      // stockage indisponible : meilleur pilote gardé pour la session
    }
  }

  // Oublie tout et repart d'une population aléatoire
  reset() {
    try {
      localStorage.removeItem(PilotEvolution.SAVE_KEY);
    } catch (e) {
      // rien à faire
    }
    this.generation = 1;
    this.population = Array.from({ length: PilotEvolution.POP_SIZE }, () => new PilotDNA());
    this.fitness = [];
    this.index = 0;
    this.history = [];
    this.bestEver = 0;
    this.lastResult = null;
  }
}
