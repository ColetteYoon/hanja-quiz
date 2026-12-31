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
