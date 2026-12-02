// All sounds are made with the Web Audio API — no audio files to download, works offline.
//   click   — a stone dropped into a wooden hole (short filtered noise, slightly random pitch)
//   capture — stones taken (two soft clicks + a low "thud")
//   tuzdyk  — a dombyra-like pluck (Karplus–Strong string synthesis)
//   win / lose — a short melody of plucks

let context = null;

function ctx() {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  context ??= new AudioContextClass();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

function click(at = 0, pitch = 1) {
  const ac = ctx();
  if (!ac) return;
  const start = ac.currentTime + at;
  const length = Math.floor(ac.sampleRate * 0.05);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800 * pitch * (0.9 + Math.random() * 0.2);
  filter.Q.value = 3.5;
  const gain = ac.createGain();
  gain.gain.value = 0.55;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(start);
}

function thud(at = 0) {
  const ac = ctx();
  if (!ac) return;
  const start = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(180, start);
  osc.frequency.exponentialRampToValueAtTime(70, start + 0.18);
  gain.gain.setValueAtTime(0.35, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + 0.25);
}

// Karplus–Strong: a burst of noise in a short delay loop sounds like a plucked string.
function pluck(frequency, at = 0, volume = 0.35) {
  const ac = ctx();
  if (!ac) return;
  const period = Math.round(ac.sampleRate / frequency);
  const length = Math.floor(ac.sampleRate * 1.2);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < period; i += 1) data[i] = Math.random() * 2 - 1;
  for (let i = period; i < length; i += 1) data[i] = 0.497 * (data[i - period] + data[i - period + 1]);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const gain = ac.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(ac.destination);
  source.start(ac.currentTime + at);
}

const NOTES = { D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, C5: 523.25, D5: 587.33 };

export const sounds = {
  click: () => click(0, 1),
  qazan: () => click(0, 0.7),
  capture: () => {
    click(0, 1.2);
    click(0.06, 1.1);
    thud(0.05);
  },
  tuzdyk: () => {
    pluck(NOTES.D4, 0);
    pluck(NOTES.A4, 0.12);
    pluck(NOTES.D5, 0.24);
  },
  win: () => {
    [NOTES.D4, NOTES.F4, NOTES.A4, NOTES.D5, NOTES.A4, NOTES.D5].forEach((note, i) => pluck(note, i * 0.14));
  },
  lose: () => {
    [NOTES.A4, NOTES.G4, NOTES.E4, NOTES.D4, NOTES.D3].forEach((note, i) => pluck(note, i * 0.18, 0.3));
  },
  tap: () => click(0, 1.5),
};
