// 데이터와 문제 생성 검사. tests/check.html을 열거나 CLAUDE.md의 명령으로 실행한다.
window.runChecks = function (roundsPerLevel) {
  const lines = [];
  let failed = 0;
  const check = (name, problems) => {
    if (problems.length) failed += 1;
    lines.push((problems.length ? "실패: " : "통과: ") + name +
      (problems.length ? " / 문제 " + problems.length + "건, 예: " + problems.slice(0, 5).join(", ") : ""));
  };
  const duplicates = (items) => items.filter((item, i) => items.indexOf(item) !== i);
  const same = (actual, expected) => (actual === expected ? [] : [actual + " (기대: " + expected + ")"]);

  // ----- 데이터 -----
  const list = HanjaQuiz.HANJA;
  const chars = list.map((h) => h.char);
  const sizes = { "8급": 50, "7급Ⅱ": 50, "7급": 50, "6급Ⅱ": 75, "6급": 75, "5급Ⅱ": 100, "5급": 100 };
  for (const level in sizes) {
    const group = list.filter((h) => h.level === level).map((h) => h.char);
    check(level + " 묶음 " + sizes[level] + "자", same(group.length, sizes[level]));
    check(level + " 묶음이 원본 글자와 같음", same(group.join(""), EXPECTED[level]));
  }
  check("전체 500자", same(list.length, 500));
  check("한자 중복 없음", duplicates(chars));
  check("뜻음 중복 없음", duplicates(list.map(HanjaQuiz.meaningSound)));
  check("빈 항목 없음", list.filter((h) => !h.meaning || !h.sound || !h.theme).map((h) => h.char));
  check("비슷한 한자는 500자 안에 있고 자기 자신이 아님", list.filter((h) =>
    [...h.similar].some((c) => c === h.char || !chars.includes(c))).map((h) => h.char));

  // ----- 문제 생성 -----
  const levelIds = Object.keys(EXPECTED_RANGE);
  check("검사하는 급수와 설정한 급수가 같음",
    same(HanjaQuiz.LEVELS.map((l) => l.id).sort().join(), levelIds.slice().sort().join()));

  levelIds.forEach((levelId) => {
    const allowed = new Set(EXPECTED_RANGE[levelId].flatMap((level) => [...EXPECTED[level]]));
    const bad = { shape: [], choices: [], answer: [], repeat: [], range: [], order: [] };
    const positions = [0, 0, 0, 0];
    const seen = new Set();
    const typeOrders = new Set();

    for (let round = 0; round < roundsPerLevel; round++) {
      const questions = HanjaQuiz.makeQuestions(levelId);
      const types = questions.map((q) => q.type).join("");
      if (questions.length !== 20 || [...types].sort().join("") !== "AAAAAAABBBBBBBCCCCCC") bad.shape.push(types);
      typeOrders.add(types);
      bad.repeat.push(...duplicates(questions.map((q) => q.answer.char)));

      questions.forEach(({ type, answer, choices }) => {
        const text = choices.map((h) => h.char).join("");
        if (choices.length !== 4 || new Set(text).size !== 4 ||
            new Set(choices.map(HanjaQuiz.meaningSound)).size !== 4) bad.choices.push(text);
        if (choices.filter((h) => h.char === answer.char).length !== 1) bad.answer.push(text);
        [answer, ...choices].forEach((h) => { if (!allowed.has(h.char)) bad.range.push(h.char); });

        // 앞 순위 후보가 남았는데 뒷순위 한자를 쓰지 않았는지
        const similar = (h) => answer.similar.includes(h.char);
        const sentence = HanjaQuiz.SENTENCES.find((s) => s.char === answer.char);
        const sameSound = (h) => [answer.sound, sentence.text[sentence.position]].includes(h.sound);
        const [first, next] = type === "C" ? [sameSound, similar] : [similar, (h) => h.theme === answer.theme];
        const rank = (h) => (first(h) ? 0 : next(h) ? 1 : 2);
        const count = (items, r) => items.filter((h) => h.char !== answer.char && rank(h) === r).length;
        const inRange = list.filter((h) => allowed.has(h.char));
        const firstCount = Math.min(3, count(inRange, 0));
        const nextCount = Math.min(3 - firstCount, count(inRange, 1));
        if (count(choices, 0) !== firstCount || count(choices, 1) !== nextCount) bad.order.push(type + answer.char + ":" + text);

        positions[choices.indexOf(answer)] += 1;
        seen.add(answer.char);
      });
    }

    const name = HanjaQuiz.getLevel(levelId).name + " " + roundsPerLevel + "판: ";
    const expectedPerPosition = roundsPerLevel * 5;
    check(name + "20문제, A 7개, B 7개, C 6개", bad.shape);
    check(name + "유형 순서가 섞임", typeOrders.size > roundsPerLevel * 0.9 ? [] : [typeOrders.size + "가지"]);
    check(name + "보기 4개가 서로 다름", bad.choices);
    check(name + "정답이 1개", bad.answer);
    check(name + "한 판에서 정답 한자가 겹치지 않음", bad.repeat);
    check(name + "범위(" + allowed.size + "자) 밖 한자가 없음", bad.range);
    check(name + "오답을 정한 순서로 채움 (A·B 모양 → 주제, C 음 → 모양)", bad.order);
    check(name + "범위 안 모든 한자가 정답으로 나옴", [...allowed].filter((c) => !seen.has(c)));
    check(name + "정답 위치가 고름 (" + positions.join(", ") + ")",
      positions.filter((n) => Math.abs(n - expectedPerPosition) > expectedPerPosition * 0.1));
  });

  // ----- 채점 -----
  const game = HanjaQuiz.createGame("8");
  const scores = [];
  for (let i = 0; i < 20; i++) {
    const { answer, choices } = game.question;
    const right = choices.indexOf(answer);
    const pick = i < 12 ? right : (right + 1) % 4;
    game.choose(pick);
    game.choose(right); // 답을 바꾸려고 해도 점수는 그대로여야 한다
    scores.push(game.score);
    if (game.next() !== (i < 19)) scores.push("끝나는 때가 다름");
  }
  check("12개 맞고 8개 틀리면 60점, 답은 바꿀 수 없음", same(scores.join(), 
    Array.from({ length: 20 }, (_, i) => Math.min(i + 1, 12) * 5).join()));

  lines.push("", failed ? "결과: " + failed + "개 실패" : "결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
