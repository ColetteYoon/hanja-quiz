// 한자 번호 범위의 난이도와 정답 위치 분포를 조사한다. 파일은 고치지 않는다.
// 실행: jsc tools/quiz-range.js -- 시작번호 끝번호   (번호는 hanja-check.md와 같다)
globalThis.window = globalThis;
["js/levels.js", "js/hanja.js", "js/sentences.js", "js/game.js"].forEach((file) => load(file));

const ROUNDS = 2000; // 급수마다 만들어 볼 판 수
const list = HanjaQuiz.HANJA;
const inputs = typeof arguments === "undefined" ? [] : [...arguments]; // 번호를 안 적으면 arguments가 없다
const [start, end] = inputs.map(Number);

if (inputs.length !== 2 || ![start, end].every(Number.isInteger) || start < 1 || end > list.length || start > end) {
  throw new Error("범위 오류: 1부터 " + list.length + "까지의 번호 두 개를 작은 수부터 적어 주세요. 예: 1 50");
}

const selected = list.slice(start - 1, end);
// 그 한자가 처음 출제되는 급수에서 조사한다. (LEVELS는 범위가 좁은 급수부터 적혀 있다)
const quizLevelOf = (hanja) => HanjaQuiz.LEVELS.find((level) => level.includes.includes(hanja.level));

const stats = new Map(selected.map((hanja) => [hanja, { positions: [0, 0, 0, 0], A: 0, B: 0, C: 0, problems: 0 }]));
new Set(selected.map(quizLevelOf)).forEach((level) => {
  const pool = HanjaQuiz.getPool(level.id);
  for (let round = 0; round < ROUNDS; round++) {
    HanjaQuiz.makeQuestions(level.id).forEach(({ type, answer, choices }) => {
      const stat = stats.get(answer);
      if (!stat || quizLevelOf(answer) !== level) return;
      stat.positions[choices.indexOf(answer)] += 1;
      stat[type] += 1;
      const texts = new Set(choices.map(HanjaQuiz.meaningSound));
      if (choices.length !== 4 || texts.size !== 4 || !choices.every((c) => pool.includes(c))) stat.problems += 1;
    });
  }
});

// 난이도(유형 A, B 기준): 오답 보기 3개 중 모양이 비슷한 한자가 몇 개 나오는지로 정한다.
const similarIn = (hanja) => {
  const pool = HanjaQuiz.getPool(quizLevelOf(hanja).id);
  return [...hanja.similar].filter((char) => pool.some((other) => other.char === char)).join("");
};
const difficultyOf = (count) => (count === 0 ? "쉬움" : count === 1 ? "보통" : "어려움");
// 네 자리가 고른지 보는 카이제곱 값. 16.27을 넘는 일은 우연으로는 1,000번에 1번쯤이다.
const isUneven = (positions) => {
  const expected = positions.reduce((a, b) => a + b, 0) / 4;
  return positions.reduce((sum, n) => sum + (n - expected) ** 2 / expected, 0) > 16.27;
};

const levels = { 쉬움: 0, 보통: 0, 어려움: 0 };
const total = [0, 0, 0, 0];
const types = { A: 0, B: 0, C: 0 };
const uneven = [];
let problems = 0;

print("[문제별] 번호 | 한자 | 뜻음 | 조사 급수 | 난이도 | 비슷한 한자 | 정답 위치 1/2/3/4");
selected.forEach((hanja, i) => {
  const { positions, A, B, C, problems: bad } = stats.get(hanja);
  const similar = similarIn(hanja);
  const difficulty = difficultyOf([...similar].length);
  levels[difficulty] += 1;
  positions.forEach((n, p) => { total[p] += n; });
  types.A += A;
  types.B += B;
  types.C += C;
  problems += bad;
  if (isUneven(positions)) uneven.push(hanja.char);
  print([start + i, hanja.char, HanjaQuiz.meaningSound(hanja), quizLevelOf(hanja).name, difficulty, similar || "-", positions.join("/")].join(" | "));
});

const sum = total.reduce((a, b) => a + b, 0);
const percent = (n, all) => (n / all * 100).toFixed(1) + "%";
print("\n[요약]");
print("범위: " + start + "~" + end + "번, " + selected.length + "자");
print("난이도: " + Object.entries(levels).map(([name, n]) => name + " " + n + "자(" + percent(n, selected.length) + ")").join(", "));
print("조사한 문제: " + sum + "개 (A " + types.A + "개, B " + types.B + "개, C " + types.C + "개)");
print("정답 위치: " + total.map((n, i) => i + 1 + "번 " + n + "개(" + percent(n, sum) + ")").join(", "));
print("전체 쏠림: " + (isUneven(total) ? "있음" : "없음"));
print("쏠림이 의심되는 한자: " + (uneven.join("") || "없음"));
print("보기 중복이나 범위 밖 한자: " + problems + "건");
