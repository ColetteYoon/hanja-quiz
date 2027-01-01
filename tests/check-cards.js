// 한자카드 검사. 가짜 시계와 가짜 저장소를 써서 기다리지 않고, 실제 설정도 건드리지 않는다.
window.runCardChecks = function () {
  const lines = [];
  let failed = 0;
  const equal = (name, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failed += 1;
    lines.push((ok ? "통과: " : "실패: ") + name +
      (ok ? "" : " / " + JSON.stringify(actual) + " (기대: " + JSON.stringify(expected) + ")"));
  };

  // ----- 카드 목록 -----
  const sizes = { "8": 50, "7-2": 50, "7": 50, "6-2": 75, "6": 75, "5-2": 100, "5": 100 };
  HanjaQuiz.LEVELS.forEach(({ id, name }) => {
    const cards = HanjaQuiz.getCards(id);
    const chars = cards.map((card) => card.hanja.char);
    const pool = new Set(HanjaQuiz.getPool(id).map((hanja) => hanja.char));
    equal(name + ": 카드 " + sizes[id] + "장, 중복 없음", [chars.length, new Set(chars).size], [sizes[id], sizes[id]]);
    equal(name + ": 카드가 급수 범위 안, 비슷한 한자는 500자 안에서 최대 3개",
      cards.every((card) => pool.has(card.hanja.char) && card.similar.length <= 3 && card.similar.every(({ hanja }) => hanja)), true);
  });
  equal("설명 데이터의 한자는 모두 500자 안",
    Object.keys(HanjaQuiz.CARD_INFO).filter((char) => !HanjaQuiz.HANJA.some((hanja) => hanja.char === char)), []);

  // ----- 넘기기 -----
  const makePlayer = (total = 5, seconds = 5) => {
    const timers = new Map();
    let time = 0, lastId = 0, most = 0;
    const steps = []; // 한 번에 옮겨 간 장수
    let last = 0;
    const player = HanjaQuiz.createCardPlayer({
      total, seconds,
      onChange: ({ index }) => { steps.push(index - last); last = index; },
      clock: {
        now: () => time,
        setTimeout(run, ms) { timers.set(++lastId, { run, at: time + ms }); most = Math.max(most, timers.size); return lastId; },
        clearTimeout: (id) => timers.delete(id),
      },
    });
    // 시간을 ms만큼 보낸다.
    const pass = (ms) => {
      const end = time + ms;
      for (;;) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        time = due[1].at;
        due[1].run();
      }
      time = end;
    };
    player.start();
    return { player, pass, timers, steps, at: () => player.getState().index, most: () => most };
  };

  let t = makePlayer();
  equal("시작하면 자동 재생", t.player.getState().playing, true);
  t.pass(4999);
  const before = t.at();
  t.pass(1);
  equal("5초에 한 장 넘어감", [before, t.at()], [0, 1]);

  t = makePlayer(50);
  t.pass(4000);
  t.player.setSeconds(8);
  equal("시간을 바꾸면 현재 카드부터 다시 셈", [t.at(), t.player.getState().remaining], [0, 8000]);
  t.pass(7999);
  equal("바꾼 시간이 다 되기 전에는 그대로", t.at(), 0);
  t.pass(1);
  equal("바꾼 시간이 되면 한 장", t.at(), 1);
  for (let i = 0; i < 400; i++) {
    t.player.setSeconds((i % 9) + 2);
    t.pass(137);
  }
  equal("재생 중 400번 바꿔도 한 번에 한 장씩", Math.max(...t.steps), 1);
  equal("그동안 타이머는 하나뿐", t.most(), 1);
  const seconds = t.player.getState().seconds;
  [1, 11, 2.5, NaN, "3"].forEach((value) => t.player.setSeconds(value));
  equal("2~10초 밖의 값은 무시", t.player.getState().seconds, seconds);

  t = makePlayer();
  t.pass(3000);
  t.player.next();
  t.pass(4999);
  equal("다음을 누르면 새 카드에서 처음부터 셈", t.at(), 1);
  t.pass(1);
  t.pass(3000);
  t.player.previous();
  t.pass(4999);
  equal("이전을 눌러도 처음부터 셈", t.at(), 1);

  t = makePlayer();
  t.pass(3000);
  t.player.toggle();
  t.pass(60000);
  equal("일시정지하면 넘어가지 않음", [t.at(), t.timers.size, t.player.getState().remaining], [0, 0, 2000]);
  t.player.next();
  t.player.next();
  t.player.previous();
  t.player.setSeconds(3);
  t.pass(60000);
  equal("일시정지 중에 옮기거나 시간을 바꿔도 재생하지 않음", [t.at(), t.player.getState().playing, t.timers.size], [1, false, 0]);
  t.player.toggle();
  t.pass(3000);
  equal("다시 재생하면 이어서 넘어감", t.at(), 2);

  t = makePlayer();
  t.player.previous();
  equal("첫 카드에서 이전은 그대로", t.at(), 0);

  t = makePlayer(3);
  t.pass(60000);
  let state = t.player.getState();
  equal("마지막 카드 다음에는 멈춤", [state.index, state.finished, state.playing, t.timers.size], [2, true, false, 0]);
  t.player.next();
  t.player.toggle();
  equal("다 본 뒤에는 다음과 재생이 듣지 않음", [t.player.getState().finished, t.timers.size], [true, 0]);
  t.player.previous();
  state = t.player.getState();
  equal("다 본 뒤 이전은 마지막 카드, 멈춘 채로", [state.index, state.finished, state.playing], [2, false, false]);
  t.player.next();
  t.player.restart();
  state = t.player.getState();
  equal("처음부터 다시 보기", [state.index, state.finished, state.playing, t.timers.size], [0, false, true, 1]);

  t = makePlayer(50);
  t.pass(3000);
  t.player.goTo(29);
  t.pass(4999);
  equal("고른 카드로 바로 가서 처음부터 셈", [t.at(), t.timers.size], [29, 1]);
  t.pass(1);
  equal("고른 카드 다음으로 이어서 넘어감", t.at(), 30);
  t.pass(2000);
  [30, -1, 50, 1.5, NaN].forEach((value) => t.player.goTo(value));
  equal("같은 카드나 없는 카드를 고르면 그대로", [t.at(), t.player.getState().remaining], [30, 3000]);
  t.player.toggle();
  t.player.goTo(4);
  t.pass(60000);
  equal("일시정지 중에 골라도 재생하지 않음", [t.at(), t.timers.size], [4, 0]);
  t.player.goTo(49);
  t.player.next();
  t.player.goTo(9);
  state = t.player.getState();
  equal("다 본 뒤에 골라도 그 카드를 보여줌", [state.index, state.finished, state.playing], [9, false, false]);

  t = makePlayer(3);
  t.player.setLoop(true);
  t.pass(3000);
  t.player.setLoop(false);
  t.player.setLoop(true);
  t.pass(2000);
  equal("무한반복을 켜고 꺼도 지금 카드의 시간은 그대로", t.at(), 1);
  t.pass(10000);
  state = t.player.getState();
  equal("무한반복이면 마지막 카드 다음에 첫 카드", [state.index, state.finished, state.playing, t.timers.size], [0, false, true, 1]);
  t.pass(150000);
  equal("무한반복은 열 바퀴를 돌아도 계속", [t.at(), t.player.getState().finished, t.most()], [0, false, 1]);
  t.player.setLoop(false);
  t.pass(60000);
  equal("무한반복을 끄면 마지막 카드에서 멈춤", t.player.getState().finished, true);

  t = makePlayer();
  t.player.stop();
  const changes = t.steps.length;
  t.pass(60000);
  equal("화면을 나가면 타이머가 남지 않음", [t.timers.size, t.steps.length - changes], [0, 0]);

  // ----- 설정 저장 -----
  const makeStorage = (text = null) => {
    const box = { text, getItem: () => box.text, setItem: (key, value) => { box.text = value; } };
    return box;
  };
  const first = { seconds: 5, hideAnswer: false, readAloud: true, loop: false };
  const box = makeStorage();
  const settings = HanjaQuiz.createCardSettings(() => box);
  equal("처음에는 5초, 가리기 해제, 읽어주기", settings.load(), first);
  settings.save({ seconds: 10, hideAnswer: true, readAloud: false, loop: true });
  equal("다음에 열어도 유지", HanjaQuiz.createCardSettings(() => box).load(), { seconds: 10, hideAnswer: true, readAloud: false, loop: true });
  equal("읽어주기와 무한반복이 생기기 전의 설정도 살림",
    HanjaQuiz.createCardSettings(() => makeStorage('{"seconds":9,"hideAnswer":true}')).load(), { seconds: 9, hideAnswer: true, readAloud: true, loop: false });
  equal("잘못된 값이면 5초, 가리기 해제",
    ["{깨짐", "null", "7", "[]", '{"seconds":1,"hideAnswer":true}', '{"seconds":11,"hideAnswer":true}',
      '{"seconds":"5","hideAnswer":true}', '{"seconds":2.5,"hideAnswer":true}', '{"seconds":9,"hideAnswer":"예"}', '{"seconds":9,"hideAnswer":true,"readAloud":"예"}', '{"seconds":9,"hideAnswer":true,"loop":1}']
      .filter((text) => JSON.stringify(HanjaQuiz.createCardSettings(() => makeStorage(text)).load()) !== JSON.stringify(first)), []);
  const blocked = HanjaQuiz.createCardSettings(() => { throw new Error("막힘"); });
  equal("저장이 막혀도 멈추지 않음", [blocked.load(), blocked.save({ seconds: 7, hideAnswer: true })], [first, false]);

  lines.push("", failed ? "카드 결과: " + failed + "개 실패" : "카드 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
