// =============================================================================
// Backdrop — décor complet d'un niveau, assemblé à partir des packs pixel art d'Ansimuz :
// un fond (BackdropLayer), un champ d'étoiles qui défile, et des éléments qui dérivent
// en parallaxe (BackdropProp : planètes, astéroïdes lointains, nuages).
// Ce n'est qu'un conteneur : ce qui bouge, ce sont ses calques et ses éléments (des Vehicle).
// =============================================================================
class Backdrop {
  static THEMES = {
    // Nébuleuse bleue (Space Background, « Blue Version »)
    blue: {
      fallback: [8, 10, 26],
      layers: [
        ["blueBack", { mode: "cover" }],
        ["blueStars", { scale: 3, speed: 0.35 }],
      ],
      props: [
        ["planetBlue", { scale: 3, speed: 0.22 }],
        ["planetBlueSmall", { scale: 3, speed: 0.4 }],
        ["asteroid2", { scale: 2, speed: 0.6, spin: 0.01 }],
      ],
    },
    // Espace pourpre et planète rouge (Space Background, « Old Version »)
    purple: {
      fallback: [22, 12, 18],
      layers: [
        ["purpleBack", { mode: "cover" }],
        ["purpleStars", { scale: 3, speed: 0.4 }],
      ],
      props: [
        ["farPlanets", { scale: 2, speed: 0.12 }],
        ["planetRed", { scale: 3, speed: 0.25 }],
        ["asteroid1", { scale: 2, speed: 0.7, spin: 0.012 }],
        ["asteroid2", { scale: 2, speed: 0.9, spin: -0.015 }],
      ],
    },
    // Espace pourpre et planète à anneaux
    rings: {
      fallback: [24, 8, 12],
      layers: [
        ["purpleBack", { mode: "cover", tint: [255, 200, 200] }],
        ["purpleStars", { scale: 3, speed: 0.45 }],
      ],
      props: [
        ["farPlanets", { scale: 2, speed: 0.1 }],
        ["ringPlanet", { scale: 3, speed: 0.3 }],
      ],
    },
    // Survol d'une planète désertique + 3 couches de nuages (comme world.tscn du projet Godot)
    desert: {
      fallback: [60, 40, 24],
      layers: [["desert", { scaleToWidth: true, speed: 0.85 }]],
      props: [
        ["clouds", { fullWidth: true, speed: 1.6, alpha: 190 }],
        ["clouds", { fullWidth: true, speed: 4.5, alpha: 110 }],
        ["clouds", { fullWidth: true, speed: 2.3, alpha: 110 }],
      ],
    },
    // Nébuleuse rougie par la tempête
    storm: {
      fallback: [18, 6, 30],
      layers: [
        ["blueBack", { mode: "cover", tint: [255, 140, 190] }],
        ["blueStars", { scale: 3, speed: 0.6, tint: [255, 180, 220] }],
      ],
      props: [
        ["asteroid1", { scale: 2, speed: 0.9, spin: 0.02 }],
        ["asteroid2", { scale: 2, speed: 1.2, spin: -0.02 }],
        ["planetBlueSmall", { scale: 3, speed: 0.35 }],
      ],
    },
  };

  constructor(w, h, themeKey = "blue") {
    this.w = w;
    this.h = h;
    this.key = Backdrop.THEMES[themeKey] ? themeKey : "blue";
    const theme = Backdrop.THEMES[this.key];
    this.fallback = theme.fallback;
    this.layers = theme.layers.map(([key, opts]) => {
      const o = { ...opts };
      if (o.scaleToWidth) o.scale = w / 256; // le désert fait 256 px de large
      return new BackdropLayer(key, o);
    });
    this.props = theme.props.map(([key, opts]) => new BackdropProp(key, w, h, opts));
  }

  update(boost = 1) {
    for (const l of this.layers) l.run(boost);
    for (const p of this.props) p.run(boost);
  }

  show() {
    push();
    noStroke();
    fill(...this.fallback);
    rect(0, 0, this.w, this.h);
    for (let i = 0; i < this.layers.length; i++) {
      this.layers[i].show(this.w, this.h);
      // les éléments en parallaxe passent entre le fond et le champ d'étoiles
      if (i === 0) for (const p of this.props) p.show();
    }
    pop();
  }
}
