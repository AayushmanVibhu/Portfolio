// A tiny, original, synthesized audio demonstration — not MoodShift's production engine.
const waveform = document.querySelector('#waveform');
for (let i = 0; i < 46; i++) {
  const bar = document.createElement('i');
  const height = 12 + 68 * Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.17));
  bar.style.setProperty('--h', height + '%');
  bar.style.setProperty('--s', (15 + 72 * Math.abs(Math.sin(i * 0.3 + .8) * Math.cos(i * .19))) + '%');
  bar.style.setProperty('--delay', -(i % 9) * .07 + 's');
  waveform.append(bar);
}

const play = document.querySelector('#audio-play');
const audioState = document.querySelector('#audio-state');
const modes = document.querySelectorAll('[data-mode]');
let context, output, wet, dry, timer, started = false, mode = 'original';
let oscillators = new Set();
let generation = 0;
function stopAudio() {
  generation++;
  clearInterval(timer);
  oscillators.forEach(osc => { try {osc.stop()} catch {} });
  oscillators.clear();
  if (context && output) output.gain.setValueAtTime(0, context.currentTime);
  started = false;
  waveform.classList.remove('playing');
  play.textContent = '▶';
  play.setAttribute('aria-label','Play generated audio sample');
  play.setAttribute('aria-pressed','false');
  audioState.textContent = 'DEMO';
}
function initAudio() {
  context = new (window.AudioContext || window.webkitAudioContext)();
  output = context.createGain();
  dry = context.createGain();
  wet = context.createGain();
  const reverb = context.createConvolver();
  const length = Math.floor(context.sampleRate * 1.8);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i/length, 3);
  }
  reverb.buffer = impulse;
  dry.connect(output);
  wet.connect(reverb).connect(output);
  output.connect(context.destination);
}
function playPhrase() {
  const notes = [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 349.23];
  const now = context.currentTime;
  const shifted = mode === 'shifted';
  wet.gain.setTargetAtTime(shifted ? .48 : 0, now, .025);
  dry.gain.setTargetAtTime(shifted ? .64 : 1, now, .025);
  notes.forEach((note, i) => {
    const start = now + i * .22;
    const osc = context.createOscillator(), envelope = context.createGain();
    osc.type = 'sine';
    osc.frequency.value = note * (shifted ? Math.pow(2, -3/12) : 1);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(.12, start + .025);
    envelope.gain.exponentialRampToValueAtTime(.001, start + .38);
    osc.connect(envelope);
    envelope.connect(dry); envelope.connect(wet);
    oscillators.add(osc); osc.onended = () => {oscillators.delete(osc);osc.disconnect();envelope.disconnect()};
    osc.start(start); osc.stop(start + .41);
  });
}
play.addEventListener('click', async () => {
  if (started) {stopAudio();return}
  const token = ++generation;
  try {
    if (!context) initAudio();
    await context.resume();
    if (token !== generation) return;
    output.gain.setValueAtTime(.55,context.currentTime);
    started = true;
    waveform.classList.add('playing');
    play.textContent = '❚❚';
    play.setAttribute('aria-label','Stop generated audio sample');
    play.setAttribute('aria-pressed','true');
    audioState.textContent = 'PLAYING';
    playPhrase(); timer = setInterval(playPhrase, 2000);
  } catch {audioState.textContent = 'UNAVAILABLE';stopAudio();audioState.textContent = 'UNAVAILABLE'}
});
modes.forEach(button => button.addEventListener('click', () => {
  mode = button.dataset.mode;
  modes.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  waveform.classList.toggle('shifted', mode === 'shifted');
  if (started) {
    clearInterval(timer);
    oscillators.forEach(osc=>{try{osc.stop()}catch{}});
    playPhrase();timer=setInterval(playPhrase,2000);
  }
}));
window.addEventListener('pagehide', stopAudio);
document.addEventListener('visibilitychange', () => {if(document.hidden && started) stopAudio()});

// RepoRush original, small illustrative debugging challenge.
const answers = document.querySelectorAll('[data-answer]');
const challengeStatus = document.querySelector('#challenge-status');
const operator = document.querySelector('#operator');
answers.forEach(button => button.addEventListener('click', () => {
  if (button.dataset.answer === 'correct') {
    operator.textContent = '<';
    operator.closest('.problem-line').classList.add('solved');
    button.classList.add('correct');
    challengeStatus.textContent = 'Fixed! No out-of-bounds access.';
    answers.forEach(b => b.disabled = true);
  } else {
    challengeStatus.textContent = 'Try again — arrays end at length − 1.';
  }
}));
