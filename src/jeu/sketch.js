// =============================================================================
// SPACE STORM — shoot'em up vertical (Projet Master IA, Steering Behaviors)
// Point d'entrée p5.js : chargement des sprites, boucle de jeu, clavier.
// =============================================================================
p5.disableFriendlyErrors = true;

const GAME_W = 480; // terrain de jeu
const GAME_H = 640;
const HUD_W = 260; // panneau d'informations

let atlas;
let game;
let music; // musique de fond (pack d'Ansimuz)
let sfx; // effets sonores générés (défaite, impact)

function preload() {
  atlas = new SpriteAtlas();
  atlas.load("Assets/"); // relatif à index.html (racine du projet)
}

function setup() {
  pixelDensity(1);
  const cnv = createCanvas(GAME_W + HUD_W, GAME_H);
  cnv.parent("game");
  textFont("system-ui, 'Segoe UI', sans-serif");
  noSmooth(); // pixel art : agrandissement sans flou
  music = new MusicPlayer("Assets/audio/spaceship-shooter.ogg");
  sfx = new SoundFx();
  game = new Game();
}

function draw() {
  // Mode IA : plusieurs mises à jour par image pour accélérer l'apprentissage
  const steps = game.mode === "ai" && game.state === "play" ? game.simSpeed : 1;
  for (let i = 0; i < steps; i++) game.update();
  game.draw();
}

function keyPressed() {
  music.unlock(); // le navigateur n'autorise le son qu'après une interaction
  sfx.unlock();
  if (key === "n" || key === "N") {
    music.toggle();
    return false;
  }
  // Échap : quitter la partie → écran de lancement (comme au premier démarrage)
  if (keyCode === ESCAPE) {
    if (game.state !== "title") game.backToMenu();
    return false;
  }
  if (key === "h" || key === "H") {
    game.hud.showControls = !game.hud.showControls;
    return false;
  }
  if (game.state === "upgrade") {
    // menu d'évolution entre deux niveaux
    if (key === "1" || key === "2" || key === "3") game.chooseUpgrade(Number(key) - 1);
    else if (keyCode === LEFT_ARROW || keyCode === UP_ARROW) game.upgradeMenu.move(-1);
    else if (keyCode === RIGHT_ARROW || keyCode === DOWN_ARROW) game.upgradeMenu.move(1);
    else if (keyCode === ENTER) game.chooseUpgrade();
    return false;
  }
  if (game.state === "title") {
    // menu de choix du jeu
    if (key === "1" || key === "2") game.selectGame(Number(key) - 1);
    else if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) game.menuIndex = 1 - game.menuIndex;
    else if (keyCode === ENTER) game.selectGame();
    return false;
  }
  if (game.state === "modeSelect") {
    // shoot'em up : Solo ou Mode IA
    if (key === "1" || key === "2") game.selectMode(Number(key) - 1);
    else if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) game.menuIndex = 1 - game.menuIndex;
    else if (keyCode === ENTER) game.selectMode();
    return false;
  }
  if (game.state === "bestiary") {
    // présentation des monstres, puis départ
    if (keyCode === ENTER) game.start();
    return false;
  }
  if (game.mode === "ai" && game.state === "play") {
    // commandes du Mode IA
    if (key === "+" || key === "=") return game.changeSpeed(1), false;
    if (key === "-" || key === "_") return game.changeSpeed(-1), false;
    if (key === "r" || key === "R") return game.resetPilotAI(), false;
  }
  if (game.state === "gameover") {
    if (keyCode === ENTER) game.start();
    return false;
  }
  if (key === "p" || key === "P") {
    game.togglePause();
  } else if (key === "x" || key === "X" || key === "k" || key === "K") {
    game.useBomb();
  } else if (key === "i" || key === "I") {
    Vehicle.debug = !Vehicle.debug;
  } else if (key === "f" || key === "F") {
    game.autoFire = !game.autoFire;
    game.showBanner(game.autoFire ? "Tir automatique : ON" : "Tir automatique : OFF", 60);
  }
  // empêche le défilement de la page avec Espace et les flèches
  if ([32, UP_ARROW, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW].includes(keyCode)) return false;
}

function mousePressed() {
  music.unlock();
  sfx.unlock();
  if (game.state === "title" || game.state === "modeSelect") {
    const g = game.hud.menuHit(mouseX, mouseY);
    if (g < 0) return;
    if (game.state === "title") game.selectGame(g);
    else game.selectMode(g);
    return;
  }
  if (game.state !== "upgrade") return;
  const i = game.upgradeMenu.hit(mouseX, mouseY);
  if (i >= 0) game.chooseUpgrade(i);
}

// Survol de la souris : met en évidence le jeu pointé dans le menu titre
function mouseMoved() {
  if (game.state !== "title" && game.state !== "modeSelect") return;
  const g = game.hud.menuHit(mouseX, mouseY);
  if (g >= 0) game.menuIndex = g;
}
