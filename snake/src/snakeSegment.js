// =============================================================================
// SnakeSegment — un anneau du serpent (joueur ou boss).
// Algorithme : ARRIVE vers un point situé `spacing` px DERRIÈRE le maillon précédent
// (leader following chaîné, 3-Arrival) : la chaîne d'anneaux suit la tête avec un
// effet élastique et s'arrête en douceur quand la tête s'arrête.
// =============================================================================
class SnakeSegment extends Vehicle {
  constructor(x, y, r, maxSpeed = 10, maxForce = 1.2) {
    super(x, y, maxSpeed, maxForce);
    this.r = r;
  }

  follow(leader, spacing) {
    const target = p5.Vector.sub(this.pos, leader.pos);
    if (target.magSq() < 0.0001) target.set(-1, 0);
    target.setMag(spacing).add(leader.pos);
    this.applyForce(this.arrive(target, 35));
  }
}
