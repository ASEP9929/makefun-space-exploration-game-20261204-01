// VIRELIA BELT SURVEY — audio.js
// Tiny synthesized sound effects with WebAudio: no audio files, no network.
// Created lazily on first user gesture; silent when AudioContext is unavailable.

export function createSfx() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type = 'sine', vol = 0.08, slideTo = null) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is cosmetic; never break the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggle() { enabled = !enabled; return enabled; },
    get enabled() { return enabled; },
    scan() { blip(660, 0.18, 'sine', 0.07, 990); },
    discovered() { blip(523, 0.12, 'triangle', 0.09); setTimeout(() => blip(784, 0.2, 'triangle', 0.09), 110); },
    mine() { blip(220, 0.12, 'square', 0.05, 330); },
    haul() { blip(392, 0.1, 'triangle', 0.08); setTimeout(() => blip(523, 0.16, 'triangle', 0.08), 90); },
    hit() { blip(140, 0.22, 'sawtooth', 0.1, 70); },
    dock() { blip(440, 0.15, 'sine', 0.07, 660); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'triangle', 0.09), i * 140));
    },
    lose() { blip(330, 0.5, 'sawtooth', 0.08, 110); },
  };
}
