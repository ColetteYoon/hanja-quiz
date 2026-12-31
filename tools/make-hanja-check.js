// js/hanja.js 내용으로 hanja-check.md를 다시 만든다. 실행 방법은 CLAUDE.md 참고.
globalThis.window = globalThis;
load("js/hanja.js");

const list = HanjaQuiz.HANJA;
const lines = [
  "# 한자 300자 대조표",
  "",
  "공식 배정표와 비교하기 위한 표입니다. `js/hanja.js`에서 자동으로 만들었으니, 고칠 때는 `js/hanja.js`를 고친 뒤 다시 만드세요.",
  "",
  "| 번호 | 한자 | 뜻음 | 처음 나오는 급수 |",
  "| ---: | :---: | --- | --- |",
  ...list.map((h, i) => `| ${i + 1} | ${h.char} | ${h.meaning} ${h.sound} | ${h.level} |`),
  "",
  "## 뜻이나 음이 둘 이상이라 대표를 정한 한자",
  "",
  "게임에는 대표 뜻음만 나옵니다. 자주 쓰는 다른 뜻음만 적었고, 모든 뜻음을 적은 것은 아닙니다.",
  "",
  "| 번호 | 한자 | 대표 뜻음 | 다른 뜻음 |",
  "| ---: | :---: | --- | --- |",
];
list.forEach((h, i) => {
  if (h.other) lines.push(`| ${i + 1} | ${h.char} | ${h.meaning} ${h.sound} | ${h.other} |`);
});
print(lines.join("\n"));
