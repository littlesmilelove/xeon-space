// Six short scores. The transport is deliberately silent until a user gesture.
const scores = [
  [
    78,
    0,
    'sine',
    [
      74, 0, 76, 78, 0, 81, 0, 78, 76, 0, 73, 0, 69, 0, 0, 0, 71, 0, 74, 78, 0, 76, 0, 74, 69, 0, 71, 0,
      74, 0, 0, 0,
    ],
  ],
  [
    103,
    5,
    'triangle',
    [
      62, 69, 74, 0, 78, 76, 74, 0, 61, 64, 69, 0, 73, 0, 76, 0, 66, 71, 74, 0, 78, 74, 71, 0, 67, 71,
      74, 76, 74, 0, 0, 0,
    ],
  ],
  [
    71,
    -2,
    'sine',
    [
      0, 69, 0, 74, 0, 78, 76, 0, 73, 0, 69, 0, 64, 0, 0, 0, 0, 66, 0, 71, 74, 73, 71, 0, 67, 0, 66, 0,
      62, 0, 0, 0,
    ],
  ],
  [
    88,
    3,
    'sine',
    [
      78, 81, 0, 86, 0, 81, 78, 0, 76, 0, 73, 0, 69, 73, 0, 0, 74, 0, 71, 0, 69, 0, 66, 0, 67, 69, 0, 71,
      0, 69, 0, 0,
    ],
  ],
  [
    112,
    -5,
    'triangle',
    [
      74, 0, 69, 74, 78, 69, 74, 0, 73, 0, 64, 69, 76, 69, 73, 0, 71, 0, 66, 71, 74, 66, 71, 0, 67, 0,
      71, 74, 79, 74, 71, 0,
    ],
  ],
  [
    82,
    2,
    'sine',
    [
      69, 0, 74, 0, 0, 76, 78, 0, 81, 0, 76, 0, 73, 0, 0, 0, 78, 0, 74, 0, 0, 71, 69, 0, 67, 0, 69, 0,
      74, 0, 0, 0,
    ],
  ],
];
const chords = [
  [50, 57, 62, 66, 69],
  [45, 52, 61, 64, 69],
  [47, 54, 62, 66, 71],
  [43, 50, 59, 62, 69],
];
let ctx, master, analyser, bus, interval, next, n, station;
let volume = 0.65;
const bins = new Uint8Array(512);
function setup() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = volume;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  master.connect(analyser).connect(ctx.destination);
}
function voice(key, at, length, level, type = 'sine') {
  const tone = ctx.createOscillator(),
    env = ctx.createGain();
  tone.type = type;
  tone.frequency.value = 440 * 2 ** ((key - 69) / 12);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + 0.018);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  tone.connect(env).connect(bus);
  tone.start(at);
  tone.stop(at + length + 0.01);
}
function schedule() {
  const [bpm, offset, wave, tune] = scores[station];
  if (next < ctx.currentTime) next = ctx.currentTime + 0.025;
  while (next < ctx.currentTime + 0.48) {
    const chord = chords[Math.floor(n / 8)];
    if (n % 8 === 0) voice(chord[0] - 12 + offset, next, 3.6, 0.18);
    if (n % 2 === 0) voice(chord[1 + (n % 8) / 2] + offset, next, 2, 0.052, 'triangle');
    if (tune[n]) {
      voice(tune[n] + offset, next, 1.55, 0.105, wave);
      voice(tune[n] + offset, next + 45 / bpm, 1.1, 0.027, wave);
    }
    n = (n + 1) % tune.length;
    next += 30 / bpm;
  }
}
function select(i) {
  const now = ctx.currentTime;
  if (bus) {
    const old = bus;
    old.gain.cancelScheduledValues(now);
    old.gain.setTargetAtTime(0, now, 0.025);
    setTimeout(() => old.disconnect(), 240);
  }
  bus = ctx.createGain();
  bus.connect(master);
  station = i;
  n = 0;
  next = now + 0.08;
  const sound = ctx.createBuffer(1, Math.round(0.085 * ctx.sampleRate), ctx.sampleRate);
  const data = sound.getChannelData(0);
  for (let j = 0; j < data.length; j++)
    data[j] = (Math.random() - 0.5) * 0.052 * Math.sin((Math.PI * j) / data.length);
  const click = ctx.createBufferSource();
  click.buffer = sound;
  click.connect(bus);
  click.start();
  schedule();
}
export const receiver = {
  get playing() {
    return Boolean(interval);
  },
  setVolume(value) {
    volume = value;
    if (master) master.gain.setTargetAtTime(value, ctx.currentTime, 0.015);
  },
  spectrum() {
    analyser.getByteFrequencyData(bins);
    return bins;
  },
  tune(i) {
    if (interval) select(i);
  },
  async toggle(i) {
    if (!ctx) setup();
    if (interval) {
      clearInterval(interval);
      interval = 0;
      await ctx.suspend();
      return;
    }
    await ctx.resume();
    if (i !== station) select(i);
    else schedule();
    interval = setInterval(schedule, 180);
  },
};
