// 효과음. 소리 파일 없이 Web Audio로 만든다. 화면(DOM)은 여기서 다루지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

// AudioContextClass가 없거나 소리를 낼 수 없어도 게임은 멈추지 않는다.
HanjaQuiz.createSound = function (getStorage, AudioContextClass) {
  const KEY = "hanja-quiz:sound";
  const store = HanjaQuiz.createStore(getStorage);
  const BASE = 349; // 파
  const SCALE = [0, 2, 4, 7, 9]; // 다섯 음계. 어떤 음을 이어도 부딪치지 않는다.
  const VOLUME = 0.22;

  let on = store.read(KEY) !== false; // 처음에는 켜져 있다.
  let context = null;
  let output = null;
  let paper = null; // 종이 소리의 재료

  const pitch = (step) =>
    BASE * 2 ** (Math.floor(step / 5) + SCALE[((step % 5) + 5) % 5] / 12);

  function tone(type, from, to, at, length, volume) {
    const start = context.currentTime + 0.01 + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain);
    gain.connect(output);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  // 줄을 튕기는 소리
  function pluck(step, at, length = 0.4, volume = 1) {
    tone("triangle", pitch(step), pitch(step), at, length, volume);
    tone("sine", pitch(step) * 2, pitch(step) * 2, at, length / 2, volume / 4);
  }

  // 종이 소리의 재료. 크기가 잘게 바뀌는 잡음이라 바스락거린다. 한 번 만들어 계속 쓴다.
  function makeRustle() {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.6), context.sampleRate);
    const samples = buffer.getChannelData(0);
    let size = 1;
    for (let i = 0; i < samples.length; i++) {
      if (i % 90 === 0) size = 0.35 + Math.random() * 0.65;
      samples[i] = (Math.random() * 2 - 1) * size;
    }
    return buffer;
  }

  // 잡음에서 한 높이만 남기고, 그 높이를 from → top → to로 옮긴다.
  function rustle([from, top, to], at, length, volume) {
    if (!paper) paper = makeRustle();
    const start = context.currentTime + 0.01 + at;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = paper;
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(top, start + length * 0.45);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    source.start(start);
    source.stop(start + length + 0.02);
  }

  // 도장을 찍는 소리
  const knock = (at) => tone("sine", 260, 90, at, 0.14, 1);

  const SOUNDS = {
    start() { pluck(0, 0); pluck(2, 0.1); pluck(5, 0.2, 0.5); },
    // 연속으로 맞힐수록 음이 올라간다. 5번째마다 두 음을 더한다.
    correct(streak) {
      const step = Math.min(streak, 10) - 1;
      pluck(step, 0, 0.3);
      pluck(step + 2, 0.1, 0.45);
      if (streak % 5 === 0) { pluck(step + 4, 0.2, 0.4, 0.8); pluck(step + 5, 0.3, 0.6, 0.8); }
    },
    // 혼내는 느낌이 들지 않게 낮고 부드럽게
    wrong() { pluck(-2, 0, 0.25, 0.6); pluck(-4, 0.14, 0.4, 0.6); },
    // stampAt: 화면에서 도장이 찍히는 때(초)
    pass(stampAt) {
      [0, 2, 4, 5].forEach((step, i) => pluck(step, i * 0.14, 0.4, 0.8));
      knock(stampAt);
      [5, 7, 9].forEach((step) => pluck(step, stampAt + 0.05, 1, 0.5));
    },
    tryAgain() { pluck(0, 0, 0.4, 0.7); pluck(1, 0.16, 0.4, 0.7); pluck(2, 0.32, 0.7, 0.7); },
    // 책장이 말려 올라갔다가(휘릭) 내려앉는다(착). step: 1 다음 장, -1 이전 장
    page(step) {
      rustle(step < 0 ? [2600, 3000, 900] : [800, 3200, 1700], 0, 0.42, 1.6);
      rustle([2400, 1500, 700], 0.36, 0.14, 1.2);
    },
    hop() { tone("triangle", 330, 700, 0, 0.16, 0.6); },
    cheer() { [4, 5, 7].forEach((step, i) => pluck(step, 0.3 + i * 0.09, 0.45, 0.7)); },
    saved() { knock(0); pluck(5, 0.08); pluck(7, 0.18, 0.6); },
  };

  // 소리를 냈으면 true
  function play(name, detail) {
    if (!on || !AudioContextClass) return false;
    try {
      if (!context) {
        context = new AudioContextClass();
        output = context.createGain();
        output.gain.value = VOLUME;
        output.connect(context.destination);
      }
      // 휴대폰은 전화나 화면 잠금 뒤에 소리를 멈춰 둔다.
      if (context.state !== "running") Promise.resolve(context.resume()).catch(() => {});
      SOUNDS[name](detail);
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    play,
    isOn: () => on,
    toggle() {
      on = !on;
      store.write(KEY, on);
      if (!on && output) output.gain.value = 0; // 나고 있던 소리도 바로 끈다.
      if (on && output) output.gain.value = VOLUME;
      return on;
    },
  };
};

HanjaQuiz.sound = HanjaQuiz.createSound(
  () => window.localStorage,
  window.AudioContext || window.webkitAudioContext
);
