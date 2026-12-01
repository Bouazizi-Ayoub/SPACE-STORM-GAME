// =============================================================================
// SERPENT ARRIVAL — mode serpent de Space Storm (basé sur le dossier 3-Arrival).
// Point d'entrée p5.js : boucle de jeu, souris et clavier.
// Partage avec Space Storm : vehicle.js, particle.js, scorePopup.js, explosion.js, backdrop*.js,
// musicPlayer.js, spriteAtlas.js
// (dossier ../src/) et les images de ../Assets/.
// =============================================================================
p5.disableFriendlyErrors = true;

const GAME_W = 840; // terrain de jeu
const GAME_H = 640;
const HUD_W = 260; // panneau d'informations

let game;
let atlas;
let music; // musique de fond (pack d'Ansimuz)
let sfx; // effets sonores générés (défaite, impact)

// Images partagées avec Space Storm (dossier Assets du projet)
function preload() {
  atlas = new SpriteAtlas();
  atlas.load("../Assets/"); // relatif à snake/index.html
}

function setup() {
  pixelDensity(1);
  const cnv = createCanvas(GAME_W + HUD_W, GAME_H);
  cnv.parent("game");
  textFont("system-ui, 'Segoe UI', sans-serif");
  noSmooth(); // pixel art : agrandissement sans flou
  music = new MusicPlayer("../Assets/audio/spaceship-shooter.ogg");
  sfx = new SoundFx();
  game = new SnakeGame();
}

function draw() {
  game.update();
  game.draw();
  // le réticule remplace le curseur pendant la partie
  if (game.state === "play") noCursor();
  else cursor(ARROW);
}

function keyPressed() {
  music.unlock(); // le navigateur n'autorise le son qu'après une interaction
  sfx.unlock();
  if (key === "n" || key === "N") {
    music.toggle();
  } else if (key === "h" || key === "H") {
    game.hud.showControls = !game.hud.showControls;
  } else if (keyCode === ESCAPE) {
    // quitter : on garde le score de la partie en cours comme « dernier score »,
    // puis on recharge l'écran de lancement de Space Storm, comme au premier démarrage
    if (game.state !== "ready" && game.score > 0) game.recordLastScore();
    window.location.href = "../index.html";
  } else if (keyCode === ENTER) {
    game.confirm();
  } else if (key === "p" || key === "P") {
    game.togglePause();
  } else if (key === "d" || key === "D" || key === "i" || key === "I") {
    Vehicle.debug = !Vehicle.debug;
  }
}

function mousePressed() {
  music.unlock();
  sfx.unlock();
  if (mouseX >= 0 && mouseX <= GAME_W && mouseY >= 0 && mouseY <= GAME_H) game.confirm();
}
