// js/sentences.js 내용으로 sentence-check.md를 다시 만든다. 실행 방법은 README.md 참고.
globalThis.window = globalThis;
["js/hanja.js", "js/sentences.js", "js/game.js"].forEach((file) => load(file));

const list = HanjaQuiz.HANJA.map((hanja, i) => ({ hanja, number: i + 1, sentence: HanjaQuiz.getSentence(hanja.char) }));
const marked = ({ text, position }) =>
  text.slice(0, position) + "**[" + text[position] + "]**" + text.slice(position + 1);
const soundNote = ({ hanja, sentence }) => {
  const exception = HanjaQuiz.getSoundException(sentence);
  if (!exception) return "";
  return exception.kind === "changed" ? "원래 음 " + hanja.sound : "다른 음: " + exception.other;
};
const answer = ({ hanja }) => hanja.char + " " + HanjaQuiz.meaningSound(hanja);
const unsure = list.filter((item) => item.sentence.unsure);
const changed = list.filter((item) => soundNote(item));
const levels = [...new Set(HanjaQuiz.HANJA.map((hanja) => hanja.level))];

const lines = [
  "# 예문 500개 검토표",
  "",
  "`js/sentences.js`에서 자동으로 만들었습니다. 고칠 때는 `js/sentences.js`를 고친 뒤 다시 만드세요. 굵은 대괄호가 게임에서 색과 밑줄로 강조되는 글자입니다.",
  "",
  "## 먼저 살펴볼 예문 (" + unsure.length + "개)",
  "",
  "| 번호 | 정답 | 문장 | 낱말 | 살펴볼 까닭 |",
  "| ---: | --- | --- | --- | --- |",
  ...unsure.map((item) => `| ${item.number} | ${answer(item)} | ${marked(item.sentence)} | ${item.sentence.word} ${item.sentence.hanja} | ${item.sentence.unsure} |`),
  "",
  "## 소리가 바뀌거나 음이 여럿인 낱말 (" + changed.length + "개)",
  "",
  "| 번호 | 정답 | 낱말 | 게임에 나오는 설명 |",
  "| ---: | --- | --- | --- |",
  ...changed.map((item) => `| ${item.number} | ${answer(item)} | ${item.sentence.word} ${item.sentence.hanja} | ${soundNote(item)} |`),
];
levels.forEach((level) => {
  const items = list.filter((item) => item.hanja.level === level);
  lines.push("", `## ${level} (${items.length}개)`, "",
    "| 번호 | 문장 | 낱말 | 정답 | 낱말의 한자 | 확인 |", "| ---: | --- | --- | --- | --- | :---: |",
    ...items.map((item) => `| ${item.number} | ${marked(item.sentence)} | ${item.sentence.word} | ${answer(item)} | ${item.sentence.hanja} | ${item.sentence.unsure ? "살펴보기" : ""} |`));
});
print(lines.join("\n"));
