// =============================================================================
// MusicPlayer — musique de fond en boucle (spaceship-shooter.ogg du pack d'Ansimuz).
// Utilise l'élément <audio> du navigateur (pas besoin de p5.sound). Les navigateurs
// bloquent le son tant que l'utilisateur n'a pas interagi : unlock() est appelée à la
// première touche / au premier clic. Touche N : couper / remettre (choix mémorisé).
// Ce n'est pas un élément graphique : il n'hérite pas de Vehicle.
// =============================================================================
class MusicPlayer {
  static PREF_KEY = "space-storm-music";

  constructor(src, volume = 0.35) {
    this.enabled = true;
    try {
      this.enabled = localStorage.getItem(MusicPlayer.PREF_KEY) !== "off";
    } catch (e) {
      this.enabled = true;
    }
    this.unlocked = false;
    this.audio = null;
    try {
      this.audio = new Audio(src);
      this.audio.loop = true;
      this.audio.volume = volume;
    } catch (e) {
      this.audio = null; // pas d'audio disponible : le jeu reste muet
    }
  }

  // À appeler sur une interaction de l'utilisateur
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.enabled) this.play();
  }

  play() {
    if (!this.audio) return;
    const p = this.audio.play();
    if (p && p.catch) p.catch(() => {}); // lecture refusée (fichier absent, onglet en arrière-plan…)
  }

  // Pause temporaire (écran de défaite) / reprise si la musique est activée
  pause() {
    if (this.audio) this.audio.pause();
  }

  resume() {
    if (this.enabled && this.unlocked) this.play();
  }

  toggle() {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem(MusicPlayer.PREF_KEY, this.enabled ? "on" : "off");
    } catch (e) {
      // préférence non mémorisée
    }
    if (!this.audio) return;
    if (this.enabled) this.play();
    else this.audio.pause();
  }
}
