// =============================================================================
// Vehicle — "Simple Vehicle Model" de Craig W. Reynolds
// (Steering Behaviors For Autonomous Characters, GDC 1999 — voir ARTICLE_CRAIG_REYNOLDS)
//
// Tout ce qui bouge dans le jeu hérite de Vehicle : vaisseaux, balles, bonus, particules,
// étoiles du décor… et se déplace UNIQUEMENT via applyForce() + update().
//
// Chaque comportement RETOURNE une force (p5.Vector limitée à maxForce) ; les sous-classes
// les pondèrent et les combinent dans applyBehaviors() (mélange par somme pondérée, §4).
//
// Comportements disponibles (et dossier du dépôt où ils ont été étudiés) :
//   seek / flee ................ 1-Seek
//   arrive ..................... 3-Arrival
//   pursue / evade ............. 2-PursueEvade
//   wander ..................... 4-Wander
//   followPath ................. 5-2-PathFollowing / 5-3-PathFollowingComplex
//   avoid ...................... 6-ObstacleAvoidance
//   separate / align / cohesion  7-Boids
//   boundaries (containment) ... article §"Containment"
//   offsetPursuit .............. article §"Offset pursuit" / "Leader following"
//   interpose .................. article §"Interpose"
// =============================================================================
class Vehicle {
  static debug = false;

  constructor(x, y, maxSpeed = 4, maxForce = 0.2) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.mass = 1;
    this.maxSpeed = maxSpeed;
    this.maxForce = maxForce;
    this.r = 8;
    this.alive = true;
    this.wanderTheta = Math.random() * Math.PI * 2;
    this.debugShapes = []; // tracés du mode debug, remplis par les comportements
  }

  // --------------------------------------------------------------- physique

  applyForce(force) {
    this.acc.x += force.x / this.mass;
    this.acc.y += force.y / this.mass;
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  // Direction "avant" du véhicule (cap) ; surchargée par le joueur qui vise toujours le haut
  get facing() {
    return this.vel.magSq() > 0.0001 ? this.vel.heading() : -Math.PI / 2;
  }

  // Formule fondamentale : steering = limit(vitesse désirée − vitesse actuelle, maxForce)
  steer(desired) {
    const force = p5.Vector.sub(desired, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  static zero() {
    return createVector(0, 0);
  }

  // --------------------------------------------------------------- comportements individuels

  // SEEK (et ARRIVE si arrival = true) : vitesse désirée vers la cible
  seek(target, arrival = false, slowRadius = 100) {
    const desired = p5.Vector.sub(target, this.pos);
    const d = desired.mag();
    let speed = this.maxSpeed;
    if (arrival && d < slowRadius) speed = (d / slowRadius) * this.maxSpeed;
    desired.setMag(speed);
    if (Vehicle.debug) this.debugLine(this.pos, target, [255, 255, 0, 90]);
    return this.steer(desired);
  }

  // ARRIVE : comme seek, mais freine linéairement dans le rayon de freinage
  arrive(target, slowRadius = 100) {
    if (Vehicle.debug) this.debugCircle(target, slowRadius, [0, 255, 120, 50]);
    return this.seek(target, true, slowRadius);
  }

  // FLEE : inverse de seek, seulement si la menace est dans le rayon de détection
  flee(target, radius = Infinity) {
    const dx = this.pos.x - target.x;
    const dy = this.pos.y - target.y;
    if (dx * dx + dy * dy > radius * radius) return Vehicle.zero();
    const desired = createVector(dx, dy).setMag(this.maxSpeed);
    if (Vehicle.debug) this.debugLine(this.pos, target, [255, 80, 80, 120]);
    return this.steer(desired);
  }

  // PURSUIT : on vise la position FUTURE de la cible, T proportionnel à la distance
  pursue(vehicle, maxPrediction = 30) {
    const d = p5.Vector.dist(this.pos, vehicle.pos);
    const T = Math.min(maxPrediction, d / Math.max(this.maxSpeed, 0.1));
    const future = p5.Vector.add(vehicle.pos, p5.Vector.mult(vehicle.vel, T));
    if (Vehicle.debug) this.debugCircle(future, 6, [255, 120, 0, 200]);
    return this.seek(future);
  }

  // EVASION : flee de la position future du poursuivant
  evade(vehicle, radius = Infinity, maxPrediction = 20) {
    const d = p5.Vector.dist(this.pos, vehicle.pos);
    if (d > radius) return Vehicle.zero();
    const T = Math.min(maxPrediction, d / Math.max(this.maxSpeed, 0.1));
    const future = p5.Vector.add(vehicle.pos, p5.Vector.mult(vehicle.vel, T));
    return this.flee(future);
  }

  // WANDER : cible sur un cercle projeté devant le véhicule, angle perturbé au hasard
  wander(distance = 60, radius = 25, change = 0.35) {
    this.wanderTheta += (Math.random() * 2 - 1) * change;
    const heading = this.facing;
    const center = createVector(Math.cos(heading), Math.sin(heading)).mult(distance).add(this.pos);
    const a = this.wanderTheta + heading;
    const target = createVector(center.x + radius * Math.cos(a), center.y + radius * Math.sin(a));
    if (Vehicle.debug) {
      this.debugCircle(center, radius, [150, 150, 255, 90]);
      this.debugLine(this.pos, target, [150, 150, 255, 160]);
    }
    return this.seek(target);
  }

  // --------------------------------------------------------------- navigation

  // PATH FOLLOWING (Reynolds, version affinée) :
  //  1. on prédit la position future et on la projette (projection scalaire) sur les segments ;
  //  2. PROGRESSION MONOTONE : on ne cherche que dans le segment courant et les 2 suivants,
  //     jamais en arrière → plus de demi-tour quand le chemin se croise (boucle) ou se replie
  //     (zigzag, V, crochet), cause des blocages de l'ancienne version ;
  //  3. « CAROTTE » : la cible est le point situé `lookAhead` px PLUS LOIN LE LONG du chemin
  //     (elle passe au segment suivant dans les virages) → on avance toujours, virages arrondis ;
  //  4. hors du tube (distance > rayon) : SEEK de la carotte ; dans le tube : on suit la
  //     direction du chemin vers la carotte. Après le dernier point, on continue tout droit.
  followPath(path, lookAhead = 25) {
    const pts = path.points;
    if (pts.length < 2) return Vehicle.zero();
    if (this.pathRef !== path) {
      this.pathRef = path; // nouveau chemin : on repart du premier segment
      this.pathIndex = 0;
    }
    const predict =
      this.vel.magSq() > 0.01 ? this.vel.copy().setMag(lookAhead).add(this.pos) : this.pos.copy();

    let record = Infinity;
    let bestI = this.pathIndex;
    let bestT = 0;
    let bx = pts[bestI].x;
    let by = pts[bestI].y;
    const lastSeg = Math.min(pts.length - 2, this.pathIndex + 2);
    for (let i = this.pathIndex; i <= lastSeg; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const t = Math.max(0, Math.min(len, (predict.x - a.x) * ux + (predict.y - a.y) * uy)); // projection scalaire
      const nx = a.x + ux * t;
      const ny = a.y + uy * t;
      const d2 = (predict.x - nx) * (predict.x - nx) + (predict.y - ny) * (predict.y - ny);
      if (d2 <= record) {
        // à égalité (jonction de deux segments), le segment le plus avancé l'emporte
        record = d2;
        bestI = i;
        bestT = t;
        bx = nx;
        by = ny;
      }
    }
    this.pathIndex = bestI;

    const carrot = Vehicle.pointAlongPath(pts, bestI, bestT + lookAhead);
    if (Vehicle.debug) {
      this.debugLine(this.pos, predict, [255, 255, 255, 120]);
      this.debugCircle(createVector(bx, by), 4, [255, 0, 200, 200]);
      this.debugLine(createVector(bx, by), carrot, [255, 0, 200, 200]);
      this.debugCircle(carrot, 5, [255, 255, 0, 200]);
    }
    if (record > path.radius * path.radius) return this.seek(carrot); // sorti du tube : on y revient
    // dans le tube : vitesse désirée = direction du chemin (du point projeté vers la carotte)
    const desired = createVector(carrot.x - bx, carrot.y - by);
    if (desired.magSq() < 0.0001) return Vehicle.zero();
    return this.steer(desired.setMag(this.maxSpeed));
  }

  // Point situé à la distance curviligne `s` après le début du segment `i` ;
  // au-delà du dernier point, on prolonge le dernier segment (sortie de l'écran).
  static pointAlongPath(pts, i, s) {
    while (i < pts.length - 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      if (s <= len || i === pts.length - 2) {
        return createVector(a.x + ((b.x - a.x) / len) * s, a.y + ((b.y - a.y) / len) * s);
      }
      s -= len;
      i++;
    }
    return pts[pts.length - 1].copy();
  }

  // OBSTACLE AVOIDANCE : "boîte" de détection devant le véhicule (points ahead et ahead/2) ;
  // on évite l'obstacle le plus proche qui intersecte cette zone par une force latérale.
  avoid(obstacles, lookAhead = 70) {
    const dir = this.vel.magSq() > 0.0001 ? this.vel.copy().normalize() : createVector(0, 1);
    const ahead = p5.Vector.add(this.pos, p5.Vector.mult(dir, lookAhead));
    const ahead2 = p5.Vector.add(this.pos, p5.Vector.mult(dir, lookAhead / 2));
    let threat = null;
    let threatDist = Infinity;
    for (const o of obstacles) {
      if (!o.alive) continue;
      const rr = o.r + this.r + 4;
      const rr2 = rr * rr;
      const hit =
        distSq(ahead, o.pos) < rr2 || distSq(ahead2, o.pos) < rr2 || distSq(this.pos, o.pos) < rr2;
      if (!hit) continue;
      const d = distSq(this.pos, o.pos);
      if (d < threatDist) {
        threatDist = d;
        threat = o;
      }
    }
    if (Vehicle.debug) this.debugLine(this.pos, ahead, threat ? [255, 60, 60, 200] : [120, 255, 120, 90]);
    if (!threat) return Vehicle.zero();
    const desired = p5.Vector.sub(ahead, threat.pos).setMag(this.maxSpeed);
    return this.steer(desired);
  }

  // CONTAINMENT : rester dans un rectangle (marge d'anticipation)
  boundaries(x, y, w, h, margin = 30) {
    let desired = null;
    if (this.pos.x < x + margin) desired = createVector(this.maxSpeed, this.vel.y);
    else if (this.pos.x > x + w - margin) desired = createVector(-this.maxSpeed, this.vel.y);
    if (this.pos.y < y + margin) desired = createVector(desired ? desired.x : this.vel.x, this.maxSpeed);
    else if (this.pos.y > y + h - margin) desired = createVector(desired ? desired.x : this.vel.x, -this.maxSpeed);
    if (!desired) return Vehicle.zero();
    desired.setMag(this.maxSpeed);
    return this.steer(desired);
  }

  // --------------------------------------------------------------- comportements de groupe

  // SEPARATION : répulsion pondérée par 1/d des voisins trop proches
  separate(others, desiredSeparation = 30) {
    const sum = createVector(0, 0);
    let count = 0;
    const ds2 = desiredSeparation * desiredSeparation;
    for (const o of others) {
      if (o === this || !o.alive) continue;
      const d2 = distSq(this.pos, o.pos);
      if (d2 > 0 && d2 < ds2) {
        const diff = p5.Vector.sub(this.pos, o.pos);
        diff.div(Math.sqrt(d2)); // ∝ 1/d
        sum.add(diff);
        count++;
      }
    }
    if (count === 0) return Vehicle.zero();
    sum.setMag(this.maxSpeed);
    return this.steer(sum);
  }

  // ALIGNMENT : s'aligner sur la vitesse moyenne des voisins
  align(others, radius = 50) {
    const sum = createVector(0, 0);
    let count = 0;
    const r2 = radius * radius;
    for (const o of others) {
      if (o === this || !o.alive) continue;
      if (distSq(this.pos, o.pos) < r2) {
        sum.add(o.vel);
        count++;
      }
    }
    if (count === 0) return Vehicle.zero();
    sum.setMag(this.maxSpeed);
    return this.steer(sum);
  }

  // COHESION : seek vers le centre de gravité des voisins
  cohesion(others, radius = 50) {
    const sum = createVector(0, 0);
    let count = 0;
    const r2 = radius * radius;
    for (const o of others) {
      if (o === this || !o.alive) continue;
      if (distSq(this.pos, o.pos) < r2) {
        sum.add(o.pos);
        count++;
      }
    }
    if (count === 0) return Vehicle.zero();
    return this.seek(sum.div(count));
  }

  // OFFSET PURSUIT / LEADER FOLLOWING : arrive vers un point défini dans le repère local
  // du leader (offset.x = côté, offset.y = derrière), le leader étant anticipé.
  offsetPursuit(leader, offset, slowRadius = 60) {
    const h = leader.facing;
    const cos = Math.cos(h);
    const sin = Math.sin(h);
    // repère local : avant = (cos, sin), droite = (-sin, cos)
    const world = createVector(
      leader.pos.x - offset.y * cos - offset.x * sin,
      leader.pos.y - offset.y * sin + offset.x * cos
    );
    world.add(p5.Vector.mult(leader.vel, 4)); // légère anticipation
    return this.arrive(world, slowRadius);
  }

  // INTERPOSE : se placer au milieu des positions futures de deux agents
  interpose(a, b) {
    const mid = p5.Vector.add(a.pos, b.pos).mult(0.5);
    const T = p5.Vector.dist(this.pos, mid) / Math.max(this.maxSpeed, 0.1);
    const fa = p5.Vector.add(a.pos, p5.Vector.mult(a.vel, T));
    const fb = p5.Vector.add(b.pos, p5.Vector.mult(b.vel, T));
    const target = p5.Vector.add(fa, fb).mult(0.5);
    if (Vehicle.debug) {
      this.debugLine(fa, fb, [0, 200, 255, 90]);
      this.debugCircle(target, 5, [0, 200, 255, 220]);
    }
    return this.arrive(target, 50);
  }

  // Freinage : vitesse désirée nulle (utile pour les particules)
  brake() {
    return this.steer(createVector(0, 0));
  }

  // --------------------------------------------------------------- mode debug

  debugLine(a, b, col) {
    this.debugShapes.push({ t: "l", x1: a.x, y1: a.y, x2: b.x, y2: b.y, col });
  }

  debugCircle(c, r, col) {
    this.debugShapes.push({ t: "c", x: c.x, y: c.y, r, col });
  }

  drawDebug() {
    push();
    noFill();
    strokeWeight(1);
    for (const s of this.debugShapes) {
      stroke(...s.col);
      if (s.t === "l") line(s.x1, s.y1, s.x2, s.y2);
      else circle(s.x, s.y, s.r * 2);
    }
    // vecteur vitesse
    stroke(0, 255, 255, 200);
    line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 8, this.pos.y + this.vel.y * 8);
    pop();
    this.debugShapes.length = 0;
  }

  isOffscreen(margin = 40) {
    return (
      this.pos.x < -margin || this.pos.x > GAME_W + margin || this.pos.y < -margin || this.pos.y > GAME_H + margin
    );
  }
}

// Distance au carré entre deux vecteurs (évite Math.sqrt dans les boucles critiques)
function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
