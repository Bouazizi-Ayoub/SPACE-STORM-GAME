// =============================================================================
// SwarmEvolution — algorithme génétique de l'essaim, génération après génération.
//  • Chaque vague "swarm" = une génération de SwarmDrone portant chacun un DNA.
//  • Fitness d'un drone = temps de survie + dégâts infligés au joueur + frôlements (graze).
//  • Quand toute la génération a disparu (abattue ou repartie), on crée la suivante :
//    élitisme (2) + sélection par roulette + croisement + mutation.
// =============================================================================
class SwarmEvolution {
  constructor() {
    this.generation = 0;
    this.pool = []; // { dna, fitness } de la génération en cours
    this.history = []; // fitness moyenne / max par génération
    this.lastAverages = DNA.GENES.map(() => 0.5);
    this.pending = 0; // drones encore en vie
  }

  // Génomes de la prochaine génération
  nextGeneration(count) {
    let dnas;
    if (this.pool.length === 0) {
      dnas = Array.from({ length: count }, () => new DNA());
    } else {
      const sorted = this.pool.slice().sort((a, b) => b.fitness - a.fitness);
      const sum = sorted.reduce((s, e) => s + e.fitness, 0);
      dnas = sorted.slice(0, Math.min(2, count)).map((e) => new DNA(e.dna.genes)); // élites
      while (dnas.length < count) {
        const a = this.pick(sorted, sum);
        const b = this.pick(sorted, sum);
        dnas.push(a.crossover(b).mutate());
      }
      this.history.push({
        generation: this.generation,
        avg: sum / sorted.length,
        best: sorted[0].fitness,
      });
    }
    this.generation++;
    this.pool = [];
    this.pending = count;
    // moyenne des gènes de la nouvelle génération (affichée dans le HUD)
    this.lastAverages = DNA.GENES.map((_, i) => dnas.reduce((s, d) => s + d.genes[i], 0) / dnas.length);
    return dnas;
  }

  pick(sorted, sum) {
    if (sum <= 0) return sorted[Math.floor(Math.random() * sorted.length)].dna;
    let r = Math.random() * sum;
    for (const e of sorted) {
      r -= e.fitness;
      if (r <= 0) return e.dna;
    }
    return sorted[sorted.length - 1].dna;
  }

  // Un drone a terminé sa vie : on enregistre sa fitness
  report(drone) {
    const fitness = drone.age / 60 + drone.damageDealt * 25 + drone.grazes * 0.5 + (drone.escaped ? 3 : 0);
    this.pool.push({ dna: drone.dna, fitness: Math.max(0.01, fitness) });
    this.pending = Math.max(0, this.pending - 1);
  }
}
