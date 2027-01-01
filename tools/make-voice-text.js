// 클로바더빙에 붙여넣을 글을 만든다. 급수 번호(0부터)를 넘기면 그 급수의 글만 나온다.
// 예: $JSC tools/make-voice-text.js -- 0
globalThis.window = globalThis;
load("js/levels.js");
load("js/hanja.js");
load("js/game.js");
const level = HanjaQuiz.LEVELS[Number(arguments[0])];
print(HanjaQuiz.getPool(level.id).map((hanja) => HanjaQuiz.meaningSound(hanja) + ".").join("\n"));
