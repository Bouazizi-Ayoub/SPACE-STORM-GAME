// =============================================================================
// SoundFx — effets sonores GÉNÉRÉS par le navigateur (Web Audio API), sans fichier :
//  • defeat() : jingle de défaite (explosion + arpège descendant + grondement grave)
//  • hit()    : impact court (vie perdue)
// Le contexte audio n'est créé qu'après une interaction (règle des navigateurs) : unlock().
// Ce n'est pas un élément graphique : il n'hérite pas de Vehicle.
// =============================================================================
class SoundFx {
  constructor(volume = 0.5) {
    this.ctx = null;
    this.volume = volume;
  }

  // À appeler sur une touche / un clic
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  // Note synthétique : glissement de fréquence f0 → f1 avec enveloppe d'amplitude
  tone(f0, f1, start, duration, type = "square", gain = 0.25) {
    const c = this.ctx;
    const t = c.currentTime + start;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain * this.volume, t + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  // Bruit blanc filtré (explosion)
  noise(start, duration, gain = 0.4, cutoff = 900) {
    const c = this.ctx;
    const t = c.currentTime + start;
    const buffer = c.createBuffer(1, Math.floor(c.sampleRate * duration), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + duration);
    const amp = c.createGain();
    amp.gain.setValueAtTime(gain * this.volume, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(amp).connect(c.destination);
    src.start(t);
  }

  defeat() {
    if (!this.ctx) return;
    this.noise(0, 0.9, 0.5, 1400); // explosion du vaisseau
    // arpège descendant (sol – mi – do – sol grave), façon jeu d'arcade
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => this.tone(f, f * 0.97, 0.35 + i * 0.22, 0.24, "square", 0.18));
    this.tone(196, 49, 1.25, 1.3, "sawtooth", 0.2); // grondement final qui s'effondre
    this.tone(98, 41, 1.25, 1.4, "triangle", 0.3);
  }

  hit() {
    if (!this.ctx) return;
    this.noise(0, 0.35, 0.35, 1100);
    this.tone(330, 110, 0, 0.3, "square", 0.15);
  }
}
