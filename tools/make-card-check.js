// js/card-info.js 내용으로 card-check.md를 다시 만든다. 실행 방법은 README.md 참고.
globalThis.window = globalThis;
["js/hanja.js", "js/game.js", "js/radicals.js", "js/card-info.js"].forEach((file) => load(file));

const list = HanjaQuiz.HANJA.map((hanja, i) => ({ hanja, number: i + 1, info: HanjaQuiz.CARD_INFO[hanja.char] }));
const find = (char) => HanjaQuiz.HANJA.find((hanja) => hanja.char === char);
const name = (hanja) => hanja.char + " " + HanjaQuiz.meaningSound(hanja);
const radical = (info) => info.radical + (info.form ? " → " + info.form : "") + " (" + HanjaQuiz.RADICALS[info.radical].name + ")";
const similar = (info) => info.similar.map(([char, difference]) =>
  name(find(char)) + " (" + find(char).level + "): " + difference).join("<br>") || "비슷한 한자가 없어요";
const story = (info) => info.story + (info.memory ? "<br>외우는 방법: " + info.memory : "");
const doubtful = list.filter((item) => item.info.check);
const levels = [...new Set(HanjaQuiz.HANJA.map((hanja) => hanja.level))];
const kinds = Object.entries(HanjaQuiz.CARD_KINDS);

const lines = [
  "# 한자카드 설명 500자 검토표",
  "",
  "`js/card-info.js`에서 자동으로 만들었습니다. 고칠 때는 `js/card-info.js`를 고친 뒤 다시 만드세요.",
  "",
  "| 종류 | 글자 수 |",
  "| --- | ---: |",
  ...kinds.map(([id, label]) => `| ${label} | ${list.filter((item) => item.info.kind === id).length} |`),
  "",
  "## 확인 필요 (" + doubtful.length + "개)",
  "",
  "학설이 갈리거나, 자전마다 다르거나, 여러 설명 가운데 하나를 고른 글자입니다.",
  "",
  "| 번호 | 한자 | 종류 | 확인할 까닭 |",
  "| ---: | --- | --- | --- |",
  ...doubtful.map(({ number, hanja, info }) => `| ${number} | ${name(hanja)} | ${HanjaQuiz.CARD_KINDS[info.kind]} | ${info.check} |`),
];
levels.forEach((level) => {
  const items = list.filter((item) => item.hanja.level === level);
  lines.push("", `## ${level} (${items.length}개)`, "",
    "| 번호 | 한자 | 부수 | 비슷한 한자 | 종류 | 만들어진 이야기 | 확인 |", "| ---: | --- | --- | --- | --- | --- | :---: |",
    ...items.map(({ number, hanja, info }) => `| ${number} | ${name(hanja)} | ${radical(info)} | ${similar(info)} | ` +
      `${HanjaQuiz.CARD_KINDS[info.kind]} | ${story(info)} | ${info.check ? "확인 필요" : ""} |`));
});
print(lines.join("\n"));
