// 효과음 검사. 가짜 소리 장치와 가짜 저장소를 써서 소리를 내지 않는다.
window.runSoundChecks = function () {
  const lines = [];
  let failed = 0;
  const equal = (name, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failed += 1;
    lines.push((ok ? "통과: " : "실패: ") + name +
      (ok ? "" : " / " + JSON.stringify(actual) + " (기대: " + JSON.stringify(expected) + ")"));
  };
  const makeStorage = (text = null) => {
    const box = { text, getItem: () => box.text, setItem: (key, value) => { box.text = value; } };
    return box;
  };
  const notes = []; // 처음 음높이
  class FakeContext {
    constructor() { this.currentTime = 0; this.sampleRate = 1000; this.state = "running"; this.destination = {}; }
    param(first) { return { value: 0, setValueAtTime: first || (() => {}), exponentialRampToValueAtTime() {} }; }
    createGain() { return { gain: this.param(), connect() {} }; }
    createBuffer(channels, length) { const samples = new Float32Array(length); return { getChannelData: () => samples }; }
    createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
    createBiquadFilter() { return { frequency: this.param(), Q: this.param(), connect() {} }; }
    createOscillator() {
      return { frequency: this.param((value) => notes.push(value)), connect() {}, start() {}, stop() {} };
    }
  }
  const highest = (sound, streak) => {
    notes.length = 0;
    sound.play("correct", streak);
    return Math.max(...notes);
  };

  const box = makeStorage();
  const sound = HanjaQuiz.createSound(() => box, FakeContext);
  equal("처음에는 소리가 켜져 있음", sound.isOn(), true);
  equal("모든 소리를 낼 수 있음",
    [["start"], ["correct", 1], ["correct", 5], ["wrong"], ["pass", 0.8], ["tryAgain"], ["saved"],
      ["page", 1], ["page", -1], ["hop"], ["cheer"]]
      .map(([name, detail]) => sound.play(name, detail)), Array(11).fill(true));
  const heights = [1, 2, 3, 4].map((streak) => highest(sound, streak));
  equal("연속으로 맞히면 음이 올라감", heights.every((height, i) => i === 0 || height > heights[i - 1]), true);
  equal("20번 연속이어도 너무 높지 않음", highest(sound, 20) < 5000, true);

  equal("끄면 소리가 나지 않음", [sound.toggle(), sound.play("correct", 1)], [false, false]);
  equal("끈 것을 다음에도 기억", HanjaQuiz.createSound(() => box, FakeContext).isOn(), false);
  equal("다시 켜기", [sound.toggle(), sound.play("correct", 1)], [true, true]);
  equal("깨진 설정은 켜진 것으로 봄", HanjaQuiz.createSound(() => makeStorage("{깨짐"), FakeContext).isOn(), true);

  const blocked = HanjaQuiz.createSound(() => { throw new Error("막힘"); }, FakeContext);
  equal("저장이 막혀도 끄고 켤 수 있음", [blocked.toggle(), blocked.toggle()], [false, true]);
  equal("소리를 낼 수 없는 브라우저에서도 멈추지 않음",
    [undefined, class { constructor() { throw new Error("안 됨"); } }]
      .map((Context) => HanjaQuiz.createSound(() => makeStorage(), Context).play("correct", 1)), [false, false]);

  lines.push("", failed ? "소리 결과: " + failed + "개 실패" : "소리 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
