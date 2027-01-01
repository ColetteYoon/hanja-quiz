// 화면 코드: 시작, 문제, 결과, 순위, 내 기록, 한자카드 화면을 바꾸고, 누른 것을 게임 로직에 전달한다.
(function () {
  const AUTO_NEXT_MS = 1000;
  const RECENT_GAMES = 10; // 내 기록 화면에 보여줄 최근 게임 수
  const $ = (id) => document.getElementById(id);

  const screens = {
    start: $("start-screen"),
    quiz: $("quiz-screen"),
    end: $("end-screen"),
    ranking: $("ranking-screen"),
    history: $("history-screen"),
    cards: $("cards-screen"),
  };
  const choiceButtons = [...document.querySelectorAll(".choice")];
  const quitDialog = $("quit-dialog");
  const clearDialog = $("clear-dialog");

  let levelId = HanjaQuiz.DEFAULT_LEVEL_ID;
  let game = null;
  let autoNextTimer = null;
  let streak = 0; // 이번 판에서 연속으로 맞힌 수
  let summary = null; // 마지막으로 끝낸 판의 결과
  let newRecordId = null; // 방금 순위에 남긴 기록. 순위 화면에서 강조한다.
  let rankingLevelId = levelId; // 순위 화면에서 보고 있는 급수
  let rankingPeriodId = "all"; // 순위 화면에서 보고 있는 기간
  let newRecordPeriodId = "all"; // 새 기록이 보이는 기간
  let rankingFrom = "start"; // 순위 화면을 연 곳: "start" 또는 "end"

  function showScreen(name) {
    if (name !== "cards") HanjaQuiz.cardScreen.close(); // 카드 화면을 나가면 자동 넘김을 멈춘다.
    for (const key in screens) screens[key].hidden = key !== name;
    window.scrollTo(0, 0);
  }

  // ----- 시작 화면 -----
  function buildLevelPicker() {
    HanjaQuiz.LEVELS.forEach((level) => {
      const label = document.createElement("label");
      label.className = "level";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "level";
      input.value = level.id;
      input.checked = level.id === levelId;
      input.addEventListener("change", () => { levelId = level.id; });

      const check = document.createElement("span");
      check.className = "level-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";

      const name = document.createElement("span");
      name.className = "level-name";
      name.textContent = level.name;

      const count = document.createElement("span");
      count.className = "level-count";
      count.textContent = HanjaQuiz.getPool(level.id).length + "자";

      label.append(input, check, name, count);
      $("level-picker").append(label);
    });
  }

  // ----- 한자카드 -----
  function buildCardLevels() {
    HanjaQuiz.LEVELS.forEach((level) => {
      const button = makeElement("button", "card-level-button", "");
      button.type = "button";
      button.append(
        makeElement("span", "card-level-name", level.name + " 카드"),
        makeElement("span", "", HanjaQuiz.getPool(level.id).length + "자")
      );
      button.addEventListener("click", () => {
        showScreen("cards");
        HanjaQuiz.cardScreen.open(level.id);
      });
      $("card-levels").append(button);
    });
  }

  function goToStart() {
    clearTimeout(autoNextTimer);
    HanjaQuiz.effects.clear();
    game = null;
    showScreen("start");
  }

  // ----- 문제 화면 -----
  function startGame() {
    clearTimeout(autoNextTimer);
    HanjaQuiz.effects.clear();
    HanjaQuiz.sound.play("start");
    streak = 0;
    game = HanjaQuiz.createGame(levelId, () => performance.now());
    $("quiz-level").textContent = game.level.name;
    showScreen("quiz");
    showQuestion();
  }

  function showQuestion() {
    const { type, answer, choices } = game.question;
    const asksMeaning = type === "B"; // 나머지 유형은 한자를 고른다

    $("progress-text").textContent = game.number + " / " + game.total;
    $("progress-bar").max = game.total;
    $("progress-bar").value = game.number;
    $("score").textContent = game.score + "점";
    $("guide").textContent = {
      A: "어떤 한자일까요?",
      B: "뜻과 음은 무엇일까요?",
      C: "밑줄 친 글자는 어떤 한자일까요?",
    }[type];

    const prompt = $("prompt");
    prompt.className = "prompt " + { A: "prompt-meaning", B: "prompt-hanja", C: "prompt-sentence" }[type];
    if (type === "C") prompt.replaceChildren(makeSentence(HanjaQuiz.getSentence(answer.char)));
    else prompt.textContent = asksMeaning ? answer.char : HanjaQuiz.meaningSound(answer);

    choiceButtons.forEach((button, i) => {
      button.className = asksMeaning ? "choice choice-meaning" : "choice choice-hanja";
      button.disabled = false;
      button.querySelector(".choice-text").textContent =
        asksMeaning ? HanjaQuiz.meaningSound(choices[i]) : choices[i].char;
      button.querySelector(".choice-mark").textContent = "";
    });

    $("feedback").className = "feedback";
    HanjaQuiz.character.set($("quiz-ink"), "think");
    $("feedback-title").textContent = "";
    $("feedback-answer").textContent = "";
    $("feedback-word").textContent = "";
    $("feedback-sound").textContent = "";
    $("next-button").hidden = true;
    prompt.focus({ preventScroll: true });
    HanjaQuiz.effects.question(prompt, choiceButtons);
  }

  function makeSentence({ text, position }) {
    const sentence = document.createElement("p");
    sentence.append(
      text.slice(0, position),
      makeElement("em", "target", text[position]),
      text.slice(position + 1)
    );
    return sentence;
  }

  // 유형 C: 낱말 전체의 한자와, 소리가 바뀐 낱말이면 원래 음을 보여준다.
  function showWord(sentence) {
    $("feedback-word").textContent = sentence.word + " = " + sentence.hanja;
    const exception = HanjaQuiz.getSoundException(sentence);
    if (!exception) return;
    const { sound } = HanjaQuiz.HANJA.find((hanja) => hanja.char === sentence.char);
    $("feedback-sound").textContent = exception.kind === "changed"
      ? sentence.char + "의 원래 음: " + sound
      : "여기서는 ‘" + exception.other + "’으로 읽어요.";
  }

  function markChoice(index, className, text) {
    choiceButtons[index].classList.add(className);
    choiceButtons[index].querySelector(".choice-mark").textContent = text;
  }

  function choose(index) {
    if (!game || game.result) return;
    const { correct, answerIndex } = game.choose(index);
    const { type, answer } = game.question;

    choiceButtons.forEach((button) => { button.disabled = true; });
    markChoice(answerIndex, "is-correct", "○ 정답");
    $("score").textContent = game.score + "점";
    if (type === "C") showWord(HanjaQuiz.getSentence(answer.char));

    streak = correct ? streak + 1 : 0;
    if (correct) {
      $("feedback").className = "feedback feedback-correct";
      HanjaQuiz.character.set($("quiz-ink"), "happy");
      HanjaQuiz.character.jump($("quiz-ink"), 16, streak % 5 === 0 ? 360 : 8);
      $("feedback-title").textContent = streak > 1 ? "○ 정답! " + streak + "번 연속!" : "○ 정답!";
      autoNextTimer = setTimeout(goNext, AUTO_NEXT_MS);
      $("feedback").scrollIntoView({ block: "nearest" });
      HanjaQuiz.sound.play("correct", streak);
      HanjaQuiz.effects.correct(choiceButtons[index], $("score"), streak);
      return;
    }

    markChoice(index, "is-wrong", "× 오답");
    $("feedback").className = "feedback feedback-wrong";
    HanjaQuiz.character.set($("quiz-ink"), "sorry");
    $("feedback-title").textContent = "× 아쉬워요!";
    $("feedback-answer").textContent = answer.char + " " + HanjaQuiz.meaningSound(answer);
    $("next-button").hidden = false;
    $("next-button").focus({ preventScroll: true });
    $("feedback").scrollIntoView({ block: "nearest" });
    HanjaQuiz.sound.play("wrong");
    HanjaQuiz.effects.wrong(choiceButtons[index], choiceButtons[answerIndex]);
  }

  function goNext() {
    clearTimeout(autoNextTimer);
    if (!game || !game.result || game.finished) return;
    if (game.next()) showQuestion();
    else showEnd();
  }

  // ----- 그만하기 -----
  function askQuit() {
    clearTimeout(autoNextTimer);
    quitDialog.showModal();
  }

  // close 이벤트는 늦게 올 수 있어서, 그만하기는 버튼을 누를 때 바로 처리한다.
  $("quit-confirm-button").addEventListener("click", goToStart);

  // 정답을 맞힌 직후에 창을 열었다가 계속 풀면(Esc 포함) 다음 문제로 이어 간다.
  quitDialog.addEventListener("close", () => {
    if (!game || !game.result || !game.result.correct) return;
    clearTimeout(autoNextTimer);
    autoNextTimer = setTimeout(goNext, AUTO_NEXT_MS);
  });

  // ----- 결과 화면 -----
  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text; // 별명도 여기로 들어온다. innerHTML을 쓰지 않는다.
    return element;
  }

  function showEnd() {
    summary = game.getSummary();
    newRecordId = null;
    newRecordPeriodId = "all";
    HanjaQuiz.dataManager.saveGame(summary);
    const { level, score, seconds, typeResults, wrongAnswers } = summary;
    const pass = HanjaQuiz.isPass(score);

    $("end-level").textContent = level.name;
    $("end-score").textContent = score + "점";
    HanjaQuiz.character.set($("end-ink"), pass ? "happy" : "base");
    $("end-message").className = pass ? "end-message is-pass" : "end-message";
    $("end-message").textContent = pass
      ? "○ 합격선 도달! 참 잘했어요!"
      : "괜찮아요! 다시 보고 또 도전해요. " + HanjaQuiz.RULES.passScore + "점이면 합격선이에요.";

    $("end-stats").replaceChildren(...makeRows([
      ["걸린 시간", HanjaQuiz.formatTime(seconds)],
      ...typeResults.map((item) => [item.label, countText(item)]),
    ]));

    const perfect = wrongAnswers.length === 0;
    $("wrong-title").textContent = perfect ? "모두 맞혔어요! 축하해요!" : "다시 볼 한자";
    $("wrong-box").classList.toggle("is-perfect", perfect);
    $("wrong-list").hidden = perfect;
    $("wrong-list").replaceChildren(...wrongAnswers.map((hanja) => {
      const item = document.createElement("li");
      item.append(
        makeElement("span", "wrong-hanja", hanja.char),
        makeElement("span", "", HanjaQuiz.meaningSound(hanja))
      );
      return item;
    }));

    $("name-input").value = "";
    $("name-error").textContent = "";
    $("name-done").textContent = "";
    openEndScreen();
    const stampAt = HanjaQuiz.effects.end({ scoreElement: $("end-score"), message: $("end-message"), score, pass, perfect });
    HanjaQuiz.sound.play(pass ? "pass" : "tryAgain", stampAt);
  }

  // 순위 화면에서 돌아올 때도 쓴다. 그사이 순위가 바뀔 수 있어 등수를 다시 센다.
  function openEndScreen() {
    const ranks = HanjaQuiz.ranking.getRanks(summary);
    $("name-form").hidden = ranks.length === 0;
    $("name-rank").textContent = ranks.length === 0 ? "" : rankText(ranks) + "예요!";
    showScreen("end");
    $("end-title").focus({ preventScroll: true });
  }

  // 예: "7급 전체 3위, 오늘 1위"
  function rankText(ranks) {
    return summary.level.name + " " + ranks.map(({ period, rank }) => period.name + " " + rank + "위").join(", ");
  }

  function saveName(event) {
    event.preventDefault();
    if (newRecordId === summary.id) return; // 연달아 눌러도 한 번만 등록한다.
    const { error } = HanjaQuiz.checkName($("name-input").value);
    if (error) {
      $("name-error").textContent = error === "empty"
        ? "별명을 한 글자 이상 적어 주세요."
        : "별명은 " + HanjaQuiz.NAME_MAX + "자까지 쓸 수 있어요.";
      $("name-input").focus();
      return;
    }

    const saved = HanjaQuiz.ranking.add(summary, $("name-input").value);
    $("name-form").hidden = true;
    if (!saved) {
      // 다른 창에서 순위가 먼저 채워졌을 때
      $("name-done").textContent = "그사이 순위가 바뀌어서 10위 안에 들지 못했어요.";
      return;
    }
    HanjaQuiz.sound.play("saved");
    newRecordId = summary.id;
    newRecordPeriodId = saved.ranks[0].period.id;
    $("name-done").textContent = rankText(saved.ranks) + "에 기록했어요!" +
      (saved.persisted ? "" : " 하지만 이 기기에 저장할 수 없어서, 창을 닫으면 사라져요.");
  }

  // ----- 순위 화면 -----
  function openRanking(from, tabLevelId, periodId) {
    rankingFrom = from;
    $("ranking-back-button").textContent = from === "end" ? "결과로 돌아가기" : "처음으로";
    showRanking(tabLevelId, periodId);
    showScreen("ranking");
    $("ranking-title").focus({ preventScroll: true });
  }

  function closeRanking() {
    if (rankingFrom === "end") openEndScreen();
    else showScreen("start");
  }

  // items: [{ id, name }]. 탭을 누르거나 화살표 키로 옮기면 onSelect(id)를 부른다.
  function buildTabs(container, items, onSelect) {
    items.forEach(({ id, name }) => {
      const tab = makeElement("button", "ranking-tab", name);
      tab.type = "button";
      tab.dataset.id = id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "ranking-panel");
      tab.addEventListener("click", () => onSelect(id));
      container.append(tab);
    });

    container.addEventListener("keydown", (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const tabs = [...container.children];
      const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
      const next = tabs[(index + step + tabs.length) % tabs.length];
      onSelect(next.dataset.id);
      next.focus();
    });
  }

  function selectTab(container, id) {
    for (const tab of container.children) {
      const selected = tab.dataset.id === id;
      tab.setAttribute("aria-selected", selected);
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  function formatDate(time) {
    const date = new Date(time);
    const two = (number) => String(number).padStart(2, "0");
    return [date.getFullYear() % 100, date.getMonth() + 1, date.getDate()].map(two).join(".");
  }

  function showRanking(tabLevelId, periodId) {
    rankingLevelId = tabLevelId;
    rankingPeriodId = periodId;
    selectTab($("ranking-tabs"), tabLevelId);
    selectTab($("period-tabs"), periodId);

    const records = HanjaQuiz.ranking.load(tabLevelId, periodId);
    $("ranking-table").hidden = records.length === 0;
    $("ranking-empty").hidden = records.length > 0;
    // 지우기는 세 기간을 한꺼번에 지우므로, 어느 기간이든 기록이 있으면 보여준다.
    $("clear-button").hidden = HanjaQuiz.ranking.load(tabLevelId).length === 0;
    $("clear-button").textContent = HanjaQuiz.getLevel(tabLevelId).name + " 기록 지우기";

    $("ranking-body").replaceChildren(...records.map((record, i) => {
      const row = document.createElement("tr");
      const name = makeElement("td", "col-name", record.name);
      if (rankingFrom === "end" && record.id === newRecordId) {
        row.className = "is-new";
        name.append(makeElement("span", "new-mark", "새 기록"));
      }
      row.append(
        makeElement("td", "col-rank", i + 1),
        name,
        makeElement("td", "", record.score + "점"),
        makeElement("td", "", HanjaQuiz.formatTime(record.seconds)),
        makeElement("td", "col-date", formatDate(record.recordedAt))
      );
      return row;
    }));
  }

  function askClear() {
    const { name } = HanjaQuiz.getLevel(rankingLevelId);
    $("clear-title").textContent = name + " 기록을 모두 지울까요?";
    $("clear-confirm-button").textContent = name + " 기록 지우기";
    clearDialog.showModal();
  }

  function clearRanking() {
    HanjaQuiz.ranking.clear(rankingLevelId);
    showRanking(rankingLevelId, rankingPeriodId);
  }

  // ----- 내 기록 화면 -----
  function makeRows(rows) {
    return rows.map(([name, value]) => {
      const row = document.createElement("div");
      row.append(makeElement("dt", "", name), makeElement("dd", "", value));
      return row;
    });
  }

  const countText = ({ correct, total }) => total + "개 중 " + correct + "개";

  function openHistory() {
    const games = HanjaQuiz.dataManager.getGames();
    const stats = HanjaQuiz.dataManager.getStats();
    const { level, type, theme } = stats.categories;
    const empty = stats.games === 0;
    $("history-empty").hidden = !empty;
    $("history-content").hidden = empty;

    if (!empty) {
      $("history-total").replaceChildren(...makeRows([
        ["끝까지 푼 판", stats.games + "판"],
        ["평균 점수", Math.round(stats.scoreSum / stats.games) + "점"],
        ["가장 높은 점수", stats.bestScore + "점"],
      ]));
      // 이름은 게임 설정에서 가져오고, 아직 푼 적 없는 것은 뺀다.
      const rowsOf = (items, counts) =>
        items.filter(([id]) => counts[id]).map(([id, name]) => [name, countText(counts[id])]);
      const themes = [...new Set(HanjaQuiz.HANJA.map((hanja) => hanja.theme))];
      $("history-level").replaceChildren(...makeRows(rowsOf(HanjaQuiz.LEVELS.map((l) => [l.id, l.name]), level)));
      $("history-type").replaceChildren(...makeRows(rowsOf(HanjaQuiz.RULES.questionTypes.map((t) => [t.type, t.label]), type)));
      $("history-theme").replaceChildren(...makeRows(rowsOf(themes.map((name) => [name, name]), theme)));
      $("history-games").replaceChildren(...makeRows(games.slice(0, RECENT_GAMES).map((item) => {
        const played = HanjaQuiz.LEVELS.find((l) => item.categories.level[l.id]);
        return [
          formatDate(item.playedAt) + (played ? " " + played.name : ""),
          item.score + "점, " + HanjaQuiz.formatTime(item.seconds),
        ];
      })));
    }
    showScreen("history");
    $("history-title").focus({ preventScroll: true });
  }

  // ----- 소리 켜고 끄기 -----
  const soundButtons = [...document.querySelectorAll(".sound-button")];

  function showSoundState() {
    const on = HanjaQuiz.sound.isOn();
    soundButtons.forEach((button) => {
      button.classList.toggle("is-off", !on);
      button.querySelector(".sound-text").textContent = on ? "소리 켜짐" : "소리 꺼짐";
    });
  }

  soundButtons.forEach((button) => button.addEventListener("click", () => {
    if (HanjaQuiz.sound.toggle()) HanjaQuiz.sound.play("correct", 1);
    showSoundState();
  }));

  // ----- 누르기와 키보드 -----
  choiceButtons.forEach((button, i) => button.addEventListener("click", () => choose(i)));
  $("start-button").addEventListener("click", startGame);
  $("next-button").addEventListener("click", goNext);
  $("quit-button").addEventListener("click", askQuit);
  $("retry-button").addEventListener("click", startGame);
  $("change-level-button").addEventListener("click", goToStart);
  $("name-form").addEventListener("submit", saveName);
  $("start-ranking-button").addEventListener("click", () => openRanking("start", levelId, "all"));
  $("end-ranking-button").addEventListener("click", () => openRanking("end", summary.level.id, newRecordPeriodId));
  $("ranking-back-button").addEventListener("click", closeRanking);
  $("history-button").addEventListener("click", openHistory);
  $("history-back-button").addEventListener("click", () => showScreen("start"));
  $("card-home").addEventListener("click", goToStart);
  $("clear-button").addEventListener("click", askClear);
  $("clear-confirm-button").addEventListener("click", clearRanking);

  document.addEventListener("keydown", (event) => {
    // Enter를 누르고 있어도 답 설명이 바로 넘어가지 않게 한다.
    if (event.key === "Enter" && event.repeat) { event.preventDefault(); return; }
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (screens.quiz.hidden || quitDialog.open) return;
    const index = ["1", "2", "3", "4"].indexOf(event.key);
    if (index >= 0) choose(index);
  });

  buildLevelPicker();
  buildCardLevels();
  showSoundState();
  buildTabs($("ranking-tabs"), HanjaQuiz.LEVELS, (id) => showRanking(id, rankingPeriodId));
  buildTabs($("period-tabs"), HanjaQuiz.PERIODS, (id) => showRanking(rankingLevelId, id));
})();
