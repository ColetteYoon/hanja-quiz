// 카드 설명 데이터 검사: 부수, 비슷한 한자, 만들어진 이야기, 그림.
window.runCardInfoChecks = function () {
  const lines = [];
  let failed = 0;
  // problems: 문제가 있는 것의 목록. 비어 있으면 통과
  const none = (name, problems) => {
    if (problems.length > 0) failed += 1;
    lines.push((problems.length ? "실패: " : "통과: ") + name + (problems.length ? " / " + problems.join(", ") : ""));
  };

  const { HANJA, CARD_INFO, CARD_KINDS, CARD_PICTURES, RADICALS } = HanjaQuiz;
  const chars = new Set(HANJA.map((hanja) => hanja.char));
  const entries = Object.entries(CARD_INFO);
  const bad = (test) => entries.filter(([char, info]) => !test(info, char)).map(([char]) => char);
  const isText = (text) => typeof text === "string" && text.trim() === text && text.length > 0;
  const endsWell = (text) => isText(text) && /[.!]$/.test(text);
  const sentenceCount = (text) => (text.match(/[.!](\s|$)/g) || []).length;

  none("500자 밖의 한자가 없음", bad((info, char) => chars.has(char)));
  none("설명이 빠진 한자가 없음", HANJA.filter((hanja) => !CARD_INFO[hanja.char]).map((hanja) => hanja.char));
  none("부수가 부수 목록에 있음", bad((info) => RADICALS[info.radical]));
  none("바뀐 부수 모양이 부수 목록에 있음",
    bad((info) => !info.form || (RADICALS[info.radical].forms || {})[info.form]));
  none("부수 목록에 빠진 항목이 없음", Object.entries(RADICALS).filter(([, radical]) =>
    !isText(radical.name) || !endsWell(radical.hint) ||
    !Object.values(radical.forms || {}).every((form) => (!form.name || isText(form.name)) && isText(form.place))).map(([char]) => char));

  none("비슷한 한자는 최대 3개이고 겹치지 않음", bad((info) => Array.isArray(info.similar) &&
    info.similar.length <= 3 && new Set(info.similar.map(([char]) => char)).size === info.similar.length));
  none("비슷한 한자가 500자 안에 있고 자기 자신이 아님",
    bad((info, char) => info.similar.every(([other]) => chars.has(other) && other !== char)));
  none("비슷한 한자마다 다른 점이 한 문장", bad((info) =>
    info.similar.every(([, difference]) => endsWell(difference) && sentenceCount(difference) === 1)));

  none("종류가 정해진 다섯 가지 안에 있음", bad((info) => CARD_KINDS[info.kind]));
  none("만들어진 이야기가 1~2문장", bad((info) =>
    endsWell(info.story) && sentenceCount(info.story) >= 1 && sentenceCount(info.story) <= 2));
  none("모양이나 위치를 나타낸 글자에는 그림이 있고, 다른 글자에는 없음",
    bad((info, char) => ["shape", "sign"].includes(info.kind) === Boolean(CARD_PICTURES[char])));
  none("그림마다 설명 글이 있고 외부 이미지를 쓰지 않음", Object.entries(CARD_PICTURES).filter(([char, picture]) =>
    !CARD_INFO[char] || !["real", "realText", "simple", "simpleText"].every((key) => isText(picture[key])) ||
    /<image|href|url\(|<script|\son\w+=/i.test(picture.real + picture.simple)).map(([char]) => char));
  none("합친 글자에는 부분이 둘 이상 있음", bad((info) => ["meaning", "sound"].includes(info.kind)
    ? Array.isArray(info.parts) && info.parts.length >= 2 && info.parts.length <= 3 &&
      info.parts.every(([part, name, role]) => (isText(part) || (part === "" && info.split)) && isText(name) && ["뜻", "소리"].includes(role))
    : !info.parts));
  none("소리 부분은 뜻과 소리를 합친 글자에만 있음", bad((info) =>
    !info.parts || info.parts.some(([, , role]) => role === "소리") === (info.kind === "sound")));
  none("색을 나누는 자리가 올바름", bad((info) => !info.split || (info.parts && info.parts.length === 2 &&
    ["x", "y"].includes(info.split[0]) && info.split.length === 3 &&
    info.split.slice(1).every((percent) => percent > 0 && percent < 100))));

  lines.push("안내: 설명을 쓴 한자 " + entries.length + " / " + HANJA.length + "자");
  lines.push("", failed ? "카드 설명 결과: " + failed + "개 실패" : "카드 설명 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
