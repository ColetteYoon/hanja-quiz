// LocalDataManager(자동 저장, 통계, 최근 100개) 검사. 가짜 저장소를 써서 실제 기록은 건드리지 않는다.
window.runDataChecks = function () {
  const lines = [];
  let failed = 0;
  const equal = (name, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failed += 1;
    lines.push((ok ? "통과: " : "실패: ") + name +
      (ok ? "" : " / " + JSON.stringify(actual) + " (기대: " + JSON.stringify(expected) + ")"));
  };
  const Manager = HanjaQuiz.LocalDataManager;
  const makeStorage = (text = null) => {
    const box = { text, getItem: () => box.text, setItem: (key, value) => { box.text = value; } };
    return box;
  };
  // 앞에서부터 correctCount개를 맞힌 한 판의 결과
  const play = (levelId, correctCount) => {
    const game = HanjaQuiz.createGame(levelId, () => 0);
    for (let i = 0; i < 20; i++) {
      const { answer, choices } = game.question;
      const right = choices.indexOf(answer);
      game.choose(i < correctCount ? right : (right + 1) % 4);
      game.next();
    }
    return game.getSummary();
  };
  const totalOf = (counts) => Manager.sum(Object.values(counts));

  const box = makeStorage();
  const manager = new Manager(() => box);
  const first = play("8", 14);
  equal("게임 결과 저장", [manager.saveGame(first, 1), manager.getGames().length, manager.getGames()[0].score], [true, 1, 70]);
  equal("같은 판은 두 번 저장하지 않음", [manager.saveGame(first, 2), manager.getStats().games], [false, 1]);
  manager.saveGame(play("6", 20), 3);
  const stats = manager.getStats();
  equal("통계: 판 수, 점수 합, 최고 점수", [stats.games, stats.scoreSum, stats.bestScore], [2, 170, 100]);
  equal("급수별 통계", stats.categories.level, { 6: { correct: 20, total: 20 }, 8: { correct: 14, total: 20 } });
  equal("유형별 문제 수", ["A", "B", "C"].map((type) => stats.categories.type[type].total), [14, 14, 12]);
  equal("유형별, 주제별 합이 전체와 같음",
    [totalOf(stats.categories.type), totalOf(stats.categories.theme)], Array(2).fill({ correct: 34, total: 40 }));

  for (let i = 0; i < 103; i++) manager.saveGame(play("7", 10), 10 + i);
  const reloaded = new Manager(() => box);
  equal("새로고침해도 최근 100개만, 새 기록부터 남음",
    [reloaded.getGames().length, reloaded.getGames()[0].playedAt, reloaded.getGames()[99].playedAt], [100, 112, 13]);
  equal("통계는 100개가 넘어도 모두 셈", [reloaded.getStats().games, totalOf(reloaded.getStats().categories.level).total], [105, 2100]);

  const saved = JSON.parse(box.text);
  const brokenStats = new Manager(() => makeStorage(JSON.stringify({ games: saved.games, stats: { games: "많음" } })));
  equal("통계가 깨지면 남은 게임 기록으로 다시 계산", brokenStats.getStats().games, 100);
  const brokenGames = new Manager(() => makeStorage(JSON.stringify({ games: [null, 3, {}, saved.games[0]], stats: saved.stats })));
  equal("깨진 게임 기록만 빼고 살림", [brokenGames.getGames().length, brokenGames.getStats().games], [1, 105]);
  ["{깨짐", "null", "3", "[]", '{"games":3}'].forEach((text) => {
    const damagedBox = makeStorage(text);
    const damaged = new Manager(() => damagedBox);
    equal("깨진 데이터 " + text + ": 비우고 새로 저장",
      [damaged.getGames().length, damaged.saveGame(play("8", 20)), damaged.getStats().games], [0, true, 1]);
  });
  const blocked = new Manager(() => { throw new Error("막힘"); });
  blocked.saveGame(play("8", 20));
  equal("저장이 막혀도 멈추지 않고 이 창에서만 기억", blocked.getStats().games, 1);

  lines.push("", failed ? "저장·통계 결과: " + failed + "개 실패" : "저장·통계 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
