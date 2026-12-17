// Drum Machine — 8 synthesized drum sounds, keyboard pads and a 16-step sequencer.
// Every sound is generated with the Web Audio API, so no audio files are needed.

const STEPS = 16;

let ctx, master;

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = document.getElementById('vol').value / 100;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Shared white-noise buffer for snares, hats and claps
let noiseBuffer;
function noise() {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  return src;
}

function envelope(peak, decay, t) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + decay);
  g.connect(master);
  return g;
}

function tone(type, startFreq, endFreq, decay, peak, t) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t + decay);
  osc.connect(envelope(peak, decay, t));
  osc.start(t); osc.stop(t + decay);
}

function filteredNoise(filterType, freq, decay, peak, t) {
  const src = noise();
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  src.connect(filter).connect(envelope(peak, decay, t));
  src.start(t); src.stop(t + decay);
}

const SOUNDS = [
  { id: 'kick',  name: 'Kick',     key: 'Q', color: '#ef9e35', play: t => tone('sine', 150, 40, 0.5, 1.2, t) },
  { id: 'snare', name: 'Snare',    key: 'W', color: '#f9220e', play: t => { filteredNoise('highpass', 1200, 0.2, 0.7, t); tone('triangle', 220, 120, 0.1, 0.5, t); } },
  { id: 'hat',   name: 'Hi-hat',   key: 'E', color: '#f5d547', play: t => filteredNoise('highpass', 7000, 0.05, 0.4, t) },
  { id: 'open',  name: 'Open hat', key: 'R', color: '#c9e85a', play: t => filteredNoise('highpass', 6000, 0.35, 0.3, t) },
  { id: 'clap',  name: 'Clap',     key: 'A', color: '#ff6fae', play: t => [0, 0.012, 0.024].forEach(d => filteredNoise('bandpass', 1500, 0.12, 0.6, t + d)) },
  { id: 'tomL',  name: 'Low tom',  key: 'S', color: '#5ad1e8', play: t => tone('sine', 140, 80, 0.4, 0.9, t) },
  { id: 'tomH',  name: 'High tom', key: 'D', color: '#7b8cff', play: t => tone('sine', 260, 160, 0.3, 0.8, t) },
  { id: 'bell',  name: 'Cowbell',  key: 'F', color: '#b07bff', play: t => { tone('square', 800, 800, 0.25, 0.15, t); tone('square', 540, 540, 0.25, 0.15, t); } }
];

const PRESETS = {
  rock:   { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  hiphop: { kick: [0, 3, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14, 15], open: [14] },
  afro:   { kick: [0, 6, 10], snare: [4, 12], clap: [12], hat: [0, 2, 3, 6, 8, 10, 11, 14], bell: [0, 3, 6, 10, 12], tomL: [15] },
  house:  { kick: [0, 4, 8, 12], clap: [4, 12], open: [2, 6, 10, 14], hat: [0, 4, 8, 12] }
};

// pattern[soundId] = array of 16 booleans
let pattern = Object.fromEntries(SOUNDS.map(s => [s.id, Array(STEPS).fill(false)]));

// ---------- UI ----------
const padsEl = document.getElementById('pads');
const seqEl = document.getElementById('seq');
const display = document.getElementById('display');

padsEl.innerHTML = SOUNDS.map(s =>
  `<button class="pad" data-id="${s.id}" style="--pad-color:${s.color}"><b>${s.key}</b><span>${s.name}</span></button>`
).join('');

seqEl.innerHTML = SOUNDS.map(s => `
  <div class="track" style="--pad-color:${s.color}">
    <span class="name">${s.name}</span>
    ${Array.from({ length: STEPS }, (_, i) => `<button class="step" data-id="${s.id}" data-step="${i}" aria-label="${s.name} step ${i + 1}"></button>`).join('')}
  </div>`).join('');

function trigger(id, time) {
  audio();
  const sound = SOUNDS.find(s => s.id === id);
  sound.play(time ?? ctx.currentTime);
  const pad = padsEl.querySelector(`[data-id="${id}"]`);
  pad.classList.add('hit');
  setTimeout(() => pad.classList.remove('hit'), 110);
  if (!playing) display.textContent = sound.name.toUpperCase();
}

function drawPattern() {
  seqEl.querySelectorAll('.step').forEach(btn => {
    btn.classList.toggle('on', pattern[btn.dataset.id][btn.dataset.step]);
  });
}

padsEl.addEventListener('pointerdown', e => {
  const pad = e.target.closest('.pad');
  if (pad) trigger(pad.dataset.id);
});

seqEl.addEventListener('click', e => {
  const { id, step } = e.target.dataset;
  if (!id) return;
  pattern[id][step] = !pattern[id][step];
  drawPattern();
  if (pattern[id][step]) trigger(id);
});

document.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); return; }
  const sound = SOUNDS.find(s => s.key === e.key.toUpperCase());
  if (sound) trigger(sound.id);
});

// ---------- Sequencer (look-ahead scheduler for tight timing) ----------
let playing = false, currentStep = 0, nextTime = 0, timer;
const bpmInput = document.getElementById('bpm');

function scheduler() {
  while (nextTime < ctx.currentTime + 0.1) {
    const step = currentStep, when = nextTime;
    SOUNDS.forEach(s => { if (pattern[s.id][step]) trigger(s.id, when); });
    setTimeout(() => highlightStep(step), Math.max(0, (when - ctx.currentTime) * 1000));
    nextTime += 60 / bpmInput.value / 4; // 16th notes
    currentStep = (currentStep + 1) % STEPS;
  }
}

function highlightStep(step) {
  if (!playing) return;
  seqEl.querySelectorAll('.step.now').forEach(b => b.classList.remove('now'));
  seqEl.querySelectorAll(`[data-step="${step}"]`).forEach(b => b.classList.add('now'));
  display.textContent = `STEP ${String(step + 1).padStart(2, '0')} · ${bpmInput.value} BPM`;
}

function togglePlay() {
  audio();
  playing = !playing;
  const btn = document.getElementById('playBtn');
  btn.classList.toggle('playing', playing);
  btn.textContent = playing ? '■ Stop' : '▶ Play';
  if (playing) {
    currentStep = 0;
    nextTime = ctx.currentTime + 0.05;
    timer = setInterval(scheduler, 25);
  } else {
    clearInterval(timer);
    seqEl.querySelectorAll('.step.now').forEach(b => b.classList.remove('now'));
    display.textContent = 'STOPPED';
  }
}

document.getElementById('playBtn').onclick = togglePlay;

bpmInput.oninput = () => document.getElementById('bpmOut').textContent = bpmInput.value;

document.getElementById('vol').oninput = e => {
  if (master) master.gain.value = e.target.value / 100;
  display.textContent = `VOL ${e.target.value}`;
};

document.getElementById('clearBtn').onclick = () => {
  Object.values(pattern).forEach(row => row.fill(false));
  drawPattern();
  display.textContent = 'CLEARED';
};

document.getElementById('preset').onchange = e => {
  const preset = PRESETS[e.target.value];
  if (!preset) return;
  pattern = Object.fromEntries(SOUNDS.map(s => [s.id, Array.from({ length: STEPS }, (_, i) => (preset[s.id] || []).includes(i))]));
  drawPattern();
  display.textContent = e.target.selectedOptions[0].text.toUpperCase();
  e.target.value = '';
};

// Start with a simple beat loaded
document.getElementById('preset').value = 'hiphop';
document.getElementById('preset').onchange({ target: document.getElementById('preset') });
display.textContent = 'READY';
