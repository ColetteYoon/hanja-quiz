// 게임 로직: 문제 만들기, 채점, 점수. 화면(DOM)은 여기서 다루지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

// 한 판 구성. 문제 유형을 늘리거나 개수를 바꿀 때는 여기만 고친다.
HanjaQuiz.RULES = {
  questionTypes: [
    { type: "A", count: 7, label: "뜻음 보고 한자 고르기" },
    { type: "B", count: 7, label: "한자 보고 뜻음 고르기" },
    { type: "C", count: 6, label: "문장 속 한자 고르기" },
  ],
  choiceCount: 4,
  pointsPerCorrect: 5,
  passScore: 70, // 합격선. 모든 급수가 같다.
};

HanjaQuiz.getLevel = function (levelId) {
  const level = HanjaQuiz.LEVELS.find((item) => item.id === levelId);
  if (!level) throw new Error("없는 급수: " + levelId);
  return level;
};

// 급수 범위에 들어가는 한자만 돌려준다. 정답과 오답 모두 이 목록에서만 뽑는다.
HanjaQuiz.getPool = function (levelId) {
  const { includes } = HanjaQuiz.getLevel(levelId);
  return HanjaQuiz.HANJA.filter((hanja) => includes.includes(hanja.level));
};

HanjaQuiz.meaningSound = function (hanja) {
  return hanja.meaning + " " + hanja.sound;
};

HanjaQuiz.shuffle = function (items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

HanjaQuiz.getSentence = function (char) {
  return HanjaQuiz.SENTENCES.find((sentence) => sentence.char === char);
};

// 낱말에서 소리가 대표 음과 다르게 나면 그 정보, 아니면 undefined
HanjaQuiz.getSoundException = function ({ char, word }) {
  return HanjaQuiz.SOUND_EXCEPTIONS.find((item) => item.char === char && item.word === word);
};

// 오답을 채우는 순서. 앞 기준으로 모자라면 다음 기준으로 넘어가고, 그래도 모자라면 무작위로 채운다.
// A, B: 모양이 비슷한 한자 → 주제가 같은 한자
// C: 음이 같은 한자(소리가 바뀐 낱말은 원래 음도) → 모양이 비슷한 한자
HanjaQuiz.wrongAnswerRules = function (type, answer) {
  const similar = (hanja) => answer.similar.includes(hanja.char);
  if (type !== "C") return [similar, (hanja) => hanja.theme === answer.theme];
  const { text, position } = HanjaQuiz.getSentence(answer.char);
  return [(hanja) => hanja.sound === answer.sound || hanja.sound === text[position], similar];
};

HanjaQuiz.pickWrongAnswers = function (type, answer, pool, count) {
  const others = HanjaQuiz.shuffle(pool.filter((hanja) => hanja.char !== answer.char));
  const candidates = HanjaQuiz.wrongAnswerRules(type, answer).flatMap((rule) => others.filter(rule));
  return [...new Set([...candidates, ...others])].slice(0, count);
};

// 문제 하나: { type, answer, choices }. answer와 choices는 한자 데이터 객체.
// 유형 C의 문장은 getSentence(answer.char)로 얻는다.
HanjaQuiz.makeQuestions = function (levelId) {
  const { questionTypes, choiceCount } = HanjaQuiz.RULES;
  const pool = HanjaQuiz.getPool(levelId);
  const types = HanjaQuiz.shuffle(
    questionTypes.flatMap(({ type, count }) => Array(count).fill(type))
  );
  const answers = HanjaQuiz.shuffle(pool).slice(0, types.length);

  return answers.map((answer, i) => ({
    type: types[i],
    answer,
    choices: HanjaQuiz.shuffle([
      answer,
      ...HanjaQuiz.pickWrongAnswers(types[i], answer, pool, choiceCount - 1),
    ]),
  }));
};

HanjaQuiz.isPass = function (score) {
  return score >= HanjaQuiz.RULES.passScore;
};

HanjaQuiz.formatTime = function (seconds) {
  const minutes = Math.floor(seconds / 60);
  return (minutes ? minutes + "분 " : "") + (seconds % 60) + "초";
};

// now: 지금 시각(밀리초)을 돌려주는 함수. 검사에서 가짜 시계를 넣을 수 있다.
HanjaQuiz.createGame = function (levelId, now = Date.now) {
  const questions = HanjaQuiz.makeQuestions(levelId);
  let index = 0;
  let score = 0;
  let result = null; // 채점 전에는 null
  let finished = false;
  let elapsedMs = 0; // 문제가 나타난 때부터 보기를 누른 때까지만 더한 시간
  let shownAt = now(); // 첫 문제는 만들자마자, 다음 문제는 next() 직후 화면에 나온다.
  const answered = []; // 채점한 문제들: { type, answer, correct }

  const countBy = (matches) => {
    const items = answered.filter(matches);
    return { correct: items.filter((item) => item.correct).length, total: items.length };
  };

  return {
    id: Date.now() + "-" + Math.random().toString(36).slice(2),
    level: HanjaQuiz.getLevel(levelId),
    total: questions.length,
    get number() { return index + 1; },
    get score() { return score; },
    get question() { return questions[index]; },
    get result() { return result; },
    get finished() { return finished; },

    // 이미 채점한 문제는 다시 채점하지 않는다.
    choose(choiceIndex) {
      if (result) return result;
      elapsedMs += now() - shownAt;
      const { type, answer, choices } = questions[index];
      const correct = choices[choiceIndex] === answer;
      if (correct) score += HanjaQuiz.RULES.pointsPerCorrect;
      answered.push({ type, answer, correct });
      result = { correct, choiceIndex, answerIndex: choices.indexOf(answer) };
      return result;
    },

    // 다음 문제가 있으면 true, 마지막 문제였으면 false
    next() {
      if (!result) throw new Error("아직 답을 고르지 않았어요");
      if (index + 1 >= questions.length) {
        finished = true;
        return false;
      }
      index += 1;
      result = null;
      shownAt = now();
      return true;
    },

    // 결과 화면과 순위에 쓰는 값. 끝까지 푼 판에서만 얻을 수 있다.
    getSummary() {
      if (!finished) throw new Error("아직 끝나지 않은 판이에요");
      return {
        id: this.id,
        level: this.level,
        score,
        // 순위표에 보이는 시간과 정렬이 어긋나지 않게 초 단위로 맞춘다.
        seconds: Math.round(elapsedMs / 1000),
        typeResults: HanjaQuiz.RULES.questionTypes.map(({ type, label }) => ({
          type,
          label,
          ...countBy((item) => item.type === type),
        })),
        themeResults: [...new Set(answered.map((item) => item.answer.theme))].map((theme) => ({
          theme,
          ...countBy((item) => item.answer.theme === theme),
        })),
        wrongAnswers: answered.filter((item) => !item.correct).map((item) => item.answer),
      };
    },
  };
};
