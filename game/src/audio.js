// Ember Clash — sound effects, synthesized live with WebAudio.
// One job: every sound the game makes, no audio files, no network.
// The context is created lazily on the first user gesture (a key press or
// click), because browsers will not start audio before one.

let context = null;
let master = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') void context.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
  } catch {
    context = null;
  }
}

function tone({ frequency, endFrequency = null, duration, type = 'sine', volume = 1, delay = 0 }) {
  if (!context || !master) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise({ duration, volume = 1, lowpass = 1200, delay = 0 }) {
  if (!context || !master) return;
  const start = context.currentTime + delay;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(start);
}

export const sfx = {
  jab() { noise({ duration: 0.07, volume: 0.7, lowpass: 900 }); tone({ frequency: 180, endFrequency: 70, duration: 0.08, type: 'triangle', volume: 0.8 }); },
  kick() { noise({ duration: 0.12, volume: 0.9, lowpass: 700 }); tone({ frequency: 120, endFrequency: 45, duration: 0.14, type: 'triangle', volume: 1 }); },
  sweep() { noise({ duration: 0.16, volume: 0.9, lowpass: 600 }); tone({ frequency: 100, endFrequency: 38, duration: 0.18, type: 'triangle', volume: 1 }); },
  block() { tone({ frequency: 620, endFrequency: 420, duration: 0.07, type: 'square', volume: 0.35 }); noise({ duration: 0.05, volume: 0.3, lowpass: 3000 }); },
  special() { tone({ frequency: 300, endFrequency: 900, duration: 0.22, type: 'sawtooth', volume: 0.4 }); noise({ duration: 0.25, volume: 0.4, lowpass: 2400 }); },
  projectileHit() { noise({ duration: 0.14, volume: 0.8, lowpass: 1600 }); tone({ frequency: 220, endFrequency: 60, duration: 0.12, type: 'triangle', volume: 0.8 }); },
  jump() { tone({ frequency: 280, endFrequency: 520, duration: 0.12, type: 'sine', volume: 0.25 }); },
  roundStart() { tone({ frequency: 523, duration: 0.16, type: 'square', volume: 0.4 }); tone({ frequency: 784, duration: 0.3, type: 'square', volume: 0.4, delay: 0.16 }); },
  ko() {
    tone({ frequency: 90, endFrequency: 28, duration: 0.7, type: 'sine', volume: 1.2 });
    noise({ duration: 0.5, volume: 1, lowpass: 500 });
    tone({ frequency: 1108, duration: 0.5, type: 'triangle', volume: 0.3, delay: 0.55 });
  },
  roundWin() { tone({ frequency: 523, duration: 0.14, type: 'triangle', volume: 0.5 }); tone({ frequency: 659, duration: 0.14, type: 'triangle', volume: 0.5, delay: 0.14 }); tone({ frequency: 784, duration: 0.3, type: 'triangle', volume: 0.5, delay: 0.28 }); },
};
