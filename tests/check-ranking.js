// 걸린 시간, 결과, 순위 검사. 가짜 저장소를 써서 실제 기록은 건드리지 않는다.
window.runRankingChecks = function () {
  const lines = [];
  let failed = 0;
  const equal = (name, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failed += 1;
    lines.push((ok ? "통과: " : "실패: ") + name +
      (ok ? "" : " / " + JSON.stringify(actual) + " (기대: " + JSON.stringify(expected) + ")"));
  };
  const makeStorage = () => {
    const data = {};
    return {
      data,
      getItem: (key) => (key in data ? data[key] : null),
      setItem: (key, value) => { data[key] = String(value); },
    };
  };
  const throws = (action) => { try { action(); return false; } catch (error) { return true; } };

  // 앞에서부터 correctCount개를 맞힌다. 답은 2초, 피드백은 30초씩 걸린 것으로 한다.
  const play = (levelId, correctCount) => {
    let clock = 0;
    const game = HanjaQuiz.createGame(levelId, () => clock);
    const wrong = [];
    for (let i = 0; i < 20; i++) {
      const { answer, choices } = game.question;
      const right = choices.indexOf(answer);
      clock += 2000;
      game.choose(i < correctCount ? right : (right + 1) % 4);
      if (i >= correctCount) wrong.push(answer.char);
      clock += 30000;
      if (i < 19) game.next();
    }
    const early = throws(() => game.getSummary());
    game.next();
    return { summary: game.getSummary(), wrong, early };
  };

  // ----- 결과 -----
  HanjaQuiz.LEVELS.forEach(({ id, name }) => {
    const pass = play(id, 14).summary;
    const fail = play(id, 13).summary;
    equal(name + ": 14문제 맞히면 70점, 합격선 도달", [pass.score, HanjaQuiz.isPass(pass.score)], [70, true]);
    equal(name + ": 13문제 맞히면 65점, 합격선 아래", [fail.score, HanjaQuiz.isPass(fail.score)], [65, false]);
  });
  const played = play("6", 14);
  equal("걸린 시간에 피드백 시간이 들어가지 않음", played.summary.seconds, 40);
  equal("틀린 한자 목록", played.summary.wrongAnswers.map((h) => h.char), played.wrong);
  equal("유형별 정답 수의 합과 문제 수",
    [played.summary.typeResults.reduce((sum, t) => sum + t.correct, 0), played.summary.typeResults.map((t) => t.total)],
    [14, [7, 7, 6]]);
  equal("다 맞히면 틀린 한자 없음", [play("8", 20).summary.score, play("8", 20).summary.wrongAnswers], [100, []]);
  equal("끝나지 않은 판은 결과를 주지 않음", played.early, true);
  equal("시간 표시", [0, 59, 60, 83].map(HanjaQuiz.formatTime), ["0초", "59초", "1분 0초", "1분 23초"]);

  // ----- 순위 -----
  let nextId = 0;
  const record = (levelId, score, seconds) =>
    ({ id: "test-" + nextId++, level: { id: levelId }, score, seconds });
  const names = (ranking, levelId, periodId, now) => ranking.load(levelId, periodId, now).map((r) => r.name);
  const rankOf = (ranking, summary, now) => {
    const found = ranking.getRanks(summary, now).find(({ period }) => period.id === "all");
    return found ? found.rank : null;
  };

  const allRank = ({ ranks, persisted }) => ({ rank: ranks[0].rank, persisted });

  const storage = makeStorage();
  const ranking = HanjaQuiz.createRanking(() => storage);
  ranking.add(record("8", 80, 50), "느림", 1);
  ranking.add(record("8", 80, 30), "빠름", 2);
  ranking.add(record("8", 90, 99), "높음", 3);
  ranking.add(record("8", 80, 30), "나중", 4);
  equal("점수 → 짧은 시간 → 먼저 기록한 순", names(ranking, "8"), ["높음", "빠름", "나중", "느림"]);

  ranking.add(record("7", 70, 10), "칠급", 5);
  ranking.add(record("6", 60, 10), "육급", 6);
  equal("급수끼리 섞이지 않음", [names(ranking, "8").length, names(ranking, "7"), names(ranking, "6")], [4, ["칠급"], ["육급"]]);

  const reloaded = HanjaQuiz.createRanking(() => storage);
  equal("새로고침해도 남음", ["8", "7", "6"].map((id) => names(reloaded, id)), ["8", "7", "6"].map((id) => names(ranking, id)));

  for (let i = 0; i < 6; i++) ranking.add(record("8", 75, 10 + i), "친구" + i, 10 + i);
  equal("10개가 참", names(ranking, "8").length, 10);
  equal("10위보다 낮으면 등록할 수 없음",
    [rankOf(ranking, record("8", 5, 1), 50), ranking.add(record("8", 5, 1), "낮음", 50)], [null, null]);
  equal("10위와 점수, 시간이 같으면 먼저 기록한 쪽이 남음", rankOf(ranking, record("8", 75, 15), 50), null);
  equal("11번째 기록이 1위로 들어옴", allRank(ranking.add(record("8", 100, 9), "일등", 99)), { rank: 1, persisted: true });
  equal("그래도 10개만 남고 꼴찌가 빠짐",
    [names(ranking, "8").length, names(ranking, "8")[0], names(ranking, "8").includes("친구5"), JSON.parse(storage.data["hanja-quiz:ranking:8"]).length],
    [10, "일등", false, 10]);

  ranking.clear("8");
  equal("8급을 지워도 7급, 6급은 남음", ["8", "7", "6"].map((id) => names(HanjaQuiz.createRanking(() => storage), id)), [[], ["칠급"], ["육급"]]);

  const once = record("8", 100, 1);
  ranking.add(once, "한번");
  const second = ranking.add(once, "두번");
  ranking.clear("8");
  equal("같은 판은 두 번 등록할 수 없음 (지운 뒤에도)", [second, ranking.add(once, "세번"), names(ranking, "8")], [null, null, []]);

  // ----- 전체, 이번 주, 오늘 -----
  const at = (day, hour = 12) => new Date(2026, 11, day, hour).getTime(); // 2026년 12월, 30일은 수요일
  const now = at(30);
  const start = (periodId) => new Date(HanjaQuiz.periodStart(periodId, now));
  equal("이번 주는 월요일, 오늘은 밤 12시부터", [start("week").getTime(), start("day").getTime()], [at(28, 0), at(30, 0)]);
  equal("일요일은 월요일부터 시작한 그 주의 마지막 날", HanjaQuiz.periodStart("week", at(27)), at(21, 0));
  const periodStorage = makeStorage();
  const periods = HanjaQuiz.createRanking(() => periodStorage);
  for (let i = 0; i < 10; i++) periods.add(record("8", 95, 10 + i), "지난" + i, at(20));
  equal("전체 10위 밖이어도 이번 주, 오늘 순위에는 등록",
    periods.add(record("8", 60, 30), "월요일", at(28)).ranks.map(({ period, rank }) => period.id + rank), ["week1", "day1"]);
  periods.add(record("8", 50, 30), "오늘", now);
  equal("기간마다 다른 순위",
    ["all", "week", "day"].map((id) => names(periods, "8", id, now).length + names(periods, "8", id, now)[0]),
    ["10지난0", "2월요일", "1오늘"]);
  equal("기간 순위도 급수끼리 섞이지 않음", names(periods, "7", "day", now), []);
  for (let i = 0; i < 12; i++) periods.add(record("8", 70, 10 + i), "많이" + i, now);
  equal("기간마다 10개까지만 보임", ["all", "week", "day"].map((id) => names(periods, "8", id, now).length), [10, 10, 10]);
  equal("어느 기간에도 들지 않는 기록은 저장하지 않음", JSON.parse(periodStorage.data["hanja-quiz:ranking:8"]).length, 20);
  periods.clear("8");
  equal("지우면 세 기간 모두 비워짐", ["all", "week", "day"].map((id) => names(periods, "8", id, now)), [[], [], []]);

  // ----- 별명 -----
  const errors = (list) => list.map((name) => HanjaQuiz.checkName(name).error);
  equal("빈칸뿐인 별명 막기", errors(["", "   ", "\u3000\t", "\u200B", "\u3164"]), Array(5).fill("empty"));
  equal("1자와 8자는 되고 9자는 안 됨", errors(["가", "가나다라마바사아", "가나다라마바사아자"]), [null, null, "long"]);
  equal("빈칸 별명은 저장되지 않음", [ranking.add(record("8", 100, 1), "  "), names(ranking, "8")], [null, []]);
  ranking.add(record("8", 100, 1), "<b>A</b>");
  equal("별명의 특수문자를 그대로 보관", names(ranking, "8"), ["<b>A</b>"]);

  // ----- 저장이 막히거나 깨졌을 때 -----
  const blocked = {
    "저장소를 열 수 없음": () => { throw new Error("막힘"); },
    "저장소가 없음": () => null,
    "쓰기만 안 됨": () => ({ getItem: () => null, setItem: () => { throw new Error("가득 참"); } }),
  };
  for (const reason in blocked) {
    const broken = HanjaQuiz.createRanking(blocked[reason]);
    const saved = broken.add(record("8", 90, 5), "임시");
    const kept = names(broken, "8");
    broken.clear("8");
    equal(reason + ": 멈추지 않고 이 창에서만 기억", [allRank(saved), kept, names(broken, "8")], [{ rank: 1, persisted: false }, ["임시"], []]);
  }
  const good = { id: "x", name: "정상", score: 90, seconds: 5, recordedAt: 1 };
  const damaged = ["{깨짐", "null", "3", '{"a":1}', JSON.stringify([null, 1, {}, { ...good, score: "90" }, { ...good, name: " " }, { ...good, recordedAt: 1e99 }])];
  equal("깨진 데이터는 빈 순위로 보고 새 기록을 저장", damaged.map((text) => {
    const box = makeStorage();
    box.data["hanja-quiz:ranking:8"] = text;
    const fixed = HanjaQuiz.createRanking(() => box);
    const before = fixed.load("8").length;
    fixed.add(record("8", 90, 5), "새로");
    return [before, names(HanjaQuiz.createRanking(() => box), "8")];
  }), damaged.map(() => [0, ["새로"]]));
  const partly = makeStorage();
  partly.data["hanja-quiz:ranking:8"] = JSON.stringify([null, good]);
  equal("일부만 깨졌으면 정상 기록은 살림", names(HanjaQuiz.createRanking(() => partly), "8"), ["정상"]);

  lines.push("", failed ? "2단계 결과: " + failed + "개 실패" : "2단계 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
