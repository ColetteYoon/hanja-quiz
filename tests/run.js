// 명령줄 실행용 (macOS에 들어 있는 jsc). 실행 방법은 CLAUDE.md 참고.
globalThis.window = globalThis;
["js/levels.js", "js/hanja.js", "js/sentences.js", "js/game.js", "js/data-manager.js", "js/ranking.js", "js/sound.js", "js/radicals.js", "js/card-info.js", "js/card-pictures.js", "js/cards.js", "js/counter.js",
  "tests/expected.js", "tests/check.js", "tests/check-sentences.js", "tests/check-ranking.js", "tests/check-data.js", "tests/check-sound.js", "tests/check-cards.js", "tests/check-card-info.js", "tests/check-counter.js"].forEach((file) => load(file));
const outcomes = [runChecks(1000), runSentenceChecks(), runRankingChecks(), runDataChecks(), runSoundChecks(), runCardChecks(), runCardInfoChecks(), runCounterChecks()];
outcomes.forEach((outcome) => print(outcome.text + "\n"));
if (outcomes.some((outcome) => outcome.failed)) throw new Error("실패한 검사가 있어요"); // jsc의 quit(1)은 종료 코드가 0이다
