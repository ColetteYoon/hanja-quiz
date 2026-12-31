// 예문 300개 검사. levels를 주면 그 묶음까지만 검사한다(예문을 나눠 쓸 때).
window.runSentenceChecks = function (levels = Object.keys(EXPECTED)) {
  const lines = [];
  let failed = 0;
  const check = (name, problems) => {
    if (problems.length) failed += 1;
    lines.push((problems.length ? "실패: " : "통과: ") + name + (problems.length ? " / " + problems.join(", ") : ""));
  };
  const list = HanjaQuiz.SENTENCES;
  const exceptions = HanjaQuiz.SOUND_EXCEPTIONS;
  const hanjaOf = new Map(HanjaQuiz.HANJA.map((h) => [h.char, h]));
  const isException = (char, word, read) =>
    exceptions.some((e) => e.char === char && e.word === word && e.read === read);
  const bad = (test) => list.filter(test).map((s) => s.char + " " + s.text);

  const expected = levels.flatMap((level) => [...EXPECTED[level]]);
  check("예문 " + expected.length + "개", list.length === expected.length ? [] : [list.length + "개"]);
  check("한자마다 하나씩, 배정표 순서",
    list.map((s) => s.char).join("") === expected.join("") ? [] :
      expected.filter((c) => list.filter((s) => s.char === c).length !== 1).concat("순서 확인"));
  check("같은 문장 없음", list.filter((s, i) => list.findIndex((t) => t.text === s.text) !== i).map((s) => s.text));
  check("문장 길이 15~32자", list.filter((s) => s.text.length < 15 || s.text.length > 32).map((s) => s.text.length + "자 " + s.text));
  check("마침표로 끝나는 한 문장", bad((s) => !/^[^.!?\[\]]+[.!?]$/.test(s.text)));
  check("낱말과 한자의 글자 수가 같음", bad((s) => s.word.length !== [...s.hanja].length));
  check("낱말의 한자에 정답이 한 번만 들어 있음", bad((s) => s.hanja.split(s.char).length !== 2));
  // 강조 위치가 문장 속 그 낱말의, 정답 한자와 같은 자리인지
  check("강조 위치가 낱말 속 정답 자리와 맞음",
    bad((s) => s.text.substr(s.position - s.hanja.indexOf(s.char), s.word.length) !== s.word));
  check("강조한 글자와 정답 한자의 음이 맞음 (예외 목록 포함)", bad((s) => {
    const read = s.text[s.position];
    return read !== hanjaOf.get(s.char).sound && !isException(s.char, s.word, read);
  }));
  check("낱말 속 다른 한자의 음도 맞음", bad((s) => [...s.hanja].some((char, i) =>
    hanjaOf.has(char) && hanjaOf.get(char).sound !== s.word[i] && !isException(char, s.word, s.word[i]))));
  check("예외 목록이 실제 예문과 맞음", exceptions.filter((e) => {
    if (!expected.includes(e.char)) return false;
    const s = list.find((item) => item.char === e.char && item.word === e.word);
    return !s || s.text[s.position] !== e.read || hanjaOf.get(e.char).sound === e.read ||
      (e.kind === "other" ? !e.other || !e.other.endsWith(" " + e.read) : e.kind !== "changed");
  }).map((e) => e.char + " " + e.word));

  lines.push("", failed ? "예문 결과: " + failed + "개 실패" : "예문 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
