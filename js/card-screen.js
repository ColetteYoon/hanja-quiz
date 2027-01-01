// 한자카드 화면. 화면을 바꾸는 일은 screen.js가 맡고, 여기는 카드 화면 안쪽만 다룬다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.cardScreen = (function () {
  const $ = (id) => document.getElementById(id);
  const clock = {
    now: () => performance.now(),
    setTimeout: (run, ms) => window.setTimeout(run, ms),
    clearTimeout: (id) => window.clearTimeout(id),
  };

  let player = null; // 카드 화면이 열려 있을 때만 있다.
  let cards = [];
  let hideAnswer = false; // 뜻·음 가리기
  let readAloud = true; // 뜻·음 읽어주기
  let loop = false; // 무한반복
  let revealed = false; // 이 카드에서만 "눌러서 보기"를 눌렀다.
  let shownIndex = -1;
  let shownFinished = false;
  let shownRounds = 0;
  let sliding = false; // 슬라이더를 끄는 중. 그동안 카드가 저절로 넘어가도 손잡이는 그대로 둔다.
  let furthest = 0; // 이번에 가장 멀리 본 곳. 같은 응원을 되풀이하지 않는다.
  let barAnimation = null;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    // 닫는 따옴표 뒤에 글자를 붙여서 ‘위’와 "를"이 다른 줄로 갈라지지 않게 한다.
    if (text) element.textContent = text.replace(/[’”](?=[가-힣])/g, "$&\u2060");
    return element;
  }

  const focusCard = () => $("cards-title").focus({ preventScroll: true });

  // ----- 카드 내용 -----
  // 가린 동안에는 답을 화면 밖에 숨기지 않고, 아예 넣지 않는다.
  const isCovered = () => hideAnswer && !revealed;

  // 가린 동안에는 답이 되므로 읽지 않는다. 스피커 버튼으로 소리를 꺼도 읽지 않는다.
  function speak() {
    if (readAloud && !shownFinished && !isCovered() && HanjaQuiz.sound.isOn()) HanjaQuiz.voice.read(cards[shownIndex].hanja.char);
    else HanjaQuiz.voice.stop();
  }

  function renderCard(index) {
    const card = cards[index];
    const { hanja } = card;
    const covered = isCovered();

    $("card-hanja").textContent = hanja.char;
    // 화면 읽기 프로그램은 한자를 음으로 읽어서, 가린 동안에는 한자도 읽지 않게 한다.
    $("card-hanja").setAttribute("aria-hidden", covered);

    if (covered) {
      const button = make("button", "card-reveal", "눌러서 보기");
      button.type = "button";
      button.setAttribute("aria-label", "뜻과 음 눌러서 보기");
      button.addEventListener("click", reveal);
      $("card-answer").replaceChildren(button);
      $("card-info").replaceChildren(make("p", "card-covered", "뜻과 음을 보면 설명도 함께 나와요."));
    } else {
      $("card-answer").replaceChildren(make("p", "card-meaning", HanjaQuiz.meaningSound(hanja)));
      $("card-info").replaceChildren(makeInfo(card));
    }
    $("card-info").scrollTop = 0;
    speak();
  }

  // ----- 오른쪽 설명 -----
  const waiting = () => make("p", "card-waiting", "아직 준비하고 있어요.");

  function makeInfo(card) {
    const list = make("dl", "card-facts");
    const add = (name, ...contents) => {
      const row = make("div");
      const value = make("dd");
      value.append(...contents);
      row.append(make("dt", "", name), value);
      list.append(row);
    };
    add("글자가 만들어진 이야기", ...(card.info ? makeStory(card) : [waiting()]));
    add("부수", card.info ? makeRadical(card) : waiting());
    add("비슷한 한자", makeSimilar(card.similar));
    return list;
  }

  function makeRadical({ hanja, info, radical }) {
    const form = info.form && radical.forms[info.form];
    const sentences = [];
    if (info.radical === hanja.char) sentences.push("이 글자가 바로 부수예요.");
    if (form) sentences.push(form.place + "에 쓰면 " + info.form + (form.name ? " 모양이 되고 “" + form.name + "”" + (/[리]$/.test(form.name) ? "라고" : "이라고") + " 불러요." : " 모양이 돼요."));
    sentences.push(radical.hint);

    const box = make("div", "card-radical");
    const text = make("div");
    text.append(make("strong", "", radical.name), make("p", "", sentences.join(" ")));
    box.append(make("span", "card-glyph", info.radical + (form ? " " + info.form : "")), text);
    return box;
  }

  function makeSimilar(similar) {
    if (similar.length === 0) return make("p", "", "비슷한 한자가 없어요.");
    const list = make("ul", "card-similar");
    list.append(...similar.map(({ hanja, difference }) => {
      const item = make("li");
      const text = make("div");
      const name = make("p");
      name.append(make("strong", "", HanjaQuiz.meaningSound(hanja)), " ", make("span", "card-tag", hanja.level));
      text.append(name);
      if (difference) text.append(make("p", "", difference));
      item.append(make("span", "card-glyph", hanja.char), text);
      return item;
    }));
    return list;
  }

  function makeStory({ hanja, info, picture }) {
    const contents = [make("p", "card-kind", HanjaQuiz.CARD_KINDS[info.kind])];
    if (picture) {
      contents.push(makeOrigin(hanja, picture));
    } else if (info.parts) {
      contents.push(makeParts(hanja, info));
    }
    contents.push(make("p", "", info.story));
    if (info.memory) {
      const memory = make("p", "card-memory");
      memory.append(make("strong", "", "외우는 방법"), " " + info.memory);
      contents.push(memory);
    }
    return contents;
  }

  function makeFigure(className, content, caption) {
    const figure = make("figure", className);
    figure.append(content, make("figcaption", "", caption));
    return figure;
  }

  function makeSign(text) {
    const sign = make("span", "card-sign", text);
    sign.setAttribute("aria-hidden", "true");
    return sign;
  }

  // 그림 데이터는 이 프로젝트의 js/card-pictures.js에서만 온다. 사용자가 적은 글은 들어오지 않는다.
  function makeDrawing(className, svg) {
    const box = make("span", "card-drawing " + className);
    box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + svg + "</svg>";
    return box;
  }

  // 실제 모습 → 단순한 그림 → 지금 한자
  function makeOrigin(hanja, picture) {
    const box = make("div");
    const steps = make("div", "card-steps");
    steps.append(
      makeFigure("", makeDrawing("is-real", picture.real), picture.realText),
      makeSign("→"),
      makeFigure("", makeDrawing("is-simple", picture.simple), picture.simpleText),
      makeSign("→"),
      makeFigure("", make("span", "card-glyph card-drawing", hanja.char), "지금 한자")
    );
    box.append(steps, make("p", "card-note", "가운데 그림은 이해를 돕는 그림이에요. 진짜 옛 글자가 아니에요."));
    return box;
  }

  // 人 + 木 → 休. 부분마다 색과 함께 뜻, 소리를 글자로도 적는다.
  function makeParts(hanja, info) {
    const steps = make("div", "card-steps" + (info.parts.length > 2 ? " is-long" : ""));
    info.parts.forEach(([char, name, role], i) => {
      if (i > 0) steps.append(makeSign("+"));
      steps.append(makeFigure("part-" + (i + 1), char ? make("span", "card-glyph card-drawing", char) : makeHalf(hanja.char, info.split, i), role + ": " + name));
    });
    steps.append(makeSign("→"), makeFigure("", makeColored(hanja.char, info.split), "지금 한자"));
    return steps;
  }

  // 같은 글자 두 장을 겹치고, 나누는 선의 양쪽만 남겨 부분마다 다른 색으로 보여준다.
  function makeColored(char, split) {
    const box = make("span", "card-glyph card-drawing", char);
    if (!split) return box;
    const front = make("span", "part-1", char);
    const back = make("span", "part-2", char);
    [front.style.clipPath, back.style.clipPath] = splitPaths(split);
    back.setAttribute("aria-hidden", "true");
    box.classList.add("is-split");
    box.replaceChildren(front, back);
    return box;
  }

  // 따로 쓰는 글자가 없거나 보기 어려운 부분은 지금 한자를 잘라 그 부분만 보여준다.
  function makeHalf(char, split, index) {
    const half = make("span", "card-glyph card-drawing", char);
    half.style.clipPath = splitPaths(split)[index];
    return half;
  }

  // 나누는 선의 [왼쪽이나 위쪽, 오른쪽이나 아래쪽] 부분만 남기는 모양
  function splitPaths([direction, from, to]) {
    const line = direction === "x" ? [`${from}% 0`, `${to}% 100%`] : [`0 ${from}%`, `100% ${to}%`];
    const farEdge = direction === "x" ? ["100% 100%", "100% 0"] : ["100% 100%", "0 100%"];
    const nearEdge = direction === "x" ? ["0 100%", "0 0"] : ["100% 0", "0 0"];
    return [nearEdge, farEdge].map((edge) => `polygon(${[...line, ...edge].join(", ")})`);
  }

  function reveal() {
    HanjaQuiz.pageTurn.clear();
    revealed = true;
    renderCard(shownIndex);
    focusCard(); // 누른 버튼이 사라지므로 초점을 카드에 둔다.
  }

  // ----- 버튼과 남은 시간 -----
  function render(state) {
    const { index, total, playing, finished, seconds, rounds } = state;
    const isOpen = shownIndex >= 0; // 처음 여는 카드는 넘기지 않고 바로 보여준다.
    // 무한반복으로 마지막 카드에서 첫 카드로 갈 때도 앞으로 넘긴다.
    const isNewRound = rounds !== shownRounds;
    const step = isNewRound ? 1 : index - shownIndex || finished - shownFinished;
    const turnPage = isOpen && step !== 0 ? HanjaQuiz.pageTurn.prepare($("card-book")) : null;
    shownFinished = finished;
    shownRounds = rounds;
    if (index !== shownIndex) {
      shownIndex = index;
      revealed = false;
      renderCard(index);
    } else if (step !== 0) {
      speak(); // 마지막 카드와 "모두 봤어요!" 사이를 오갈 때
    }

    $("card-stage").hidden = finished;
    $("card-end").hidden = !finished;
    $("card-end-text").textContent = finished ? "모두 봤어요!" : "";

    $("card-previous").disabled = index === 0 && !finished;
    $("card-next").disabled = finished;
    $("card-toggle").disabled = finished;
    $("card-toggle").textContent = playing || finished ? "일시정지" : "재생";
    if (document.activeElement && document.activeElement.disabled) focusCard();

    $("card-seconds").value = seconds;
    if (!sliding) renderSlider(index);
    renderBar(state);
    if (turnPage) {
      turnPage(step, index);
      if (isNewRound) startNewRound();
      else celebrate(step, finished ? total : index, finished);
    }
  }

  // 책장 소리와 먹방울. seen: 지금까지 본 카드 수
  function celebrate(step, seen, finished) {
    HanjaQuiz.sound.play("page", step);
    const isNew = step === 1 && seen > furthest; // 슬라이더로 건너뛴 것은 세지 않는다.
    if (isNew) furthest = seen;
    if (isNew && finished) {
      HanjaQuiz.sound.play("pass", 0.56);
      HanjaQuiz.buddy.cheer("최고야!");
      HanjaQuiz.effects.finish();
    } else if (isNew && seen % 10 === 0) {
      HanjaQuiz.sound.play("cheer");
      HanjaQuiz.buddy.cheer(seen + "장!");
    } else {
      HanjaQuiz.buddy.hop(step);
    }
  }

  function renderSlider(index) {
    $("card-slider").value = index + 1;
    $("card-slider").setAttribute("aria-valuetext", index + 1 + "번째 카드");
    $("card-slider-hanja").textContent = cards[index].hanja.char;
    $("card-position").textContent = index + 1 + " / " + cards.length;
  }

  // 끄는 동안에는 몇 번째인지와 한자만 보여주고, 손을 떼면 그 카드로 간다.
  function slide() {
    sliding = true;
    renderSlider($("card-slider").value - 1);
  }

  function endSlide() {
    if (!sliding) return;
    sliding = false;
    if (!player) return;
    player.goTo($("card-slider").value - 1);
    renderSlider(player.getState().index);
  }

  function renderBar({ playing, finished, seconds, remaining }) {
    const bar = $("card-time-bar");
    const scale = (part) => "scaleX(" + part + ")";
    const part = finished ? 0 : remaining / (seconds * 1000);
    if (barAnimation) barAnimation.cancel();
    barAnimation = null;
    bar.style.transform = scale(part);
    if (playing) {
      barAnimation = bar.animate([{ transform: scale(part) }, { transform: scale(0) }],
        { duration: remaining, fill: "forwards" });
    }
  }

  // 첫 카드를 바로 읽어 주므로, 다 봤을 때보다 짧은 소리로 축하한다.
  function startNewRound() {
    furthest = 0;
    HanjaQuiz.sound.play("page", 1);
    HanjaQuiz.sound.play("cheer");
    HanjaQuiz.buddy.cheer("한 바퀴!");
  }

  // ----- 설정 -----
  function setSeconds(seconds) {
    if (!player || !HanjaQuiz.isCardSeconds(seconds)) return;
    player.setSeconds(seconds);
    save();
  }

  function setHideAnswer(value) {
    HanjaQuiz.pageTurn.clear(); // 겹친 사본에 답이 남지 않게 한다.
    hideAnswer = value;
    revealed = false;
    if (player) renderCard(shownIndex);
    save();
  }

  // 켜면 지금 카드부터 바로 읽는다.
  function setReadAloud(value) {
    readAloud = value;
    if (player) speak();
    save();
  }

  function setLoop(value) {
    loop = value;
    if (player) player.setLoop(loop);
    save();
  }

  function save() {
    HanjaQuiz.cardSettings.save({ seconds: player.getState().seconds, hideAnswer, readAloud, loop });
  }

  // ----- 열기와 닫기 -----
  function open(levelId) {
    close();
    const settings = HanjaQuiz.cardSettings.load();
    cards = HanjaQuiz.getCards(levelId);
    hideAnswer = settings.hideAnswer;
    readAloud = settings.readAloud;
    loop = settings.loop;
    shownIndex = -1;
    shownFinished = false;
    shownRounds = 0;
    sliding = false;
    furthest = 0;
    $("card-slider").max = cards.length;
    $("card-hide").checked = hideAnswer;
    $("card-read").checked = readAloud;
    $("card-loop").checked = loop;
    $("card-level").textContent = HanjaQuiz.getLevel(levelId).name;
    player = HanjaQuiz.createCardPlayer({ total: cards.length, seconds: settings.seconds, loop, onChange: render, clock });
    player.start();
    focusCard();
  }

  function close() {
    if (!player) return;
    player.stop();
    player = null;
    HanjaQuiz.voice.stop();
    HanjaQuiz.pageTurn.clear();
    HanjaQuiz.buddy.clear();
    HanjaQuiz.effects.clear();
    if (barAnimation) barAnimation.cancel();
    barAnimation = null;
  }

  // ----- 누르기와 키보드 -----
  $("card-previous").addEventListener("click", () => player.previous());
  $("card-next").addEventListener("click", () => player.next());
  $("card-toggle").addEventListener("click", () => player.toggle());
  $("card-restart").addEventListener("click", () => { furthest = 0; player.restart(); focusCard(); });
  $("card-buddy").addEventListener("click", () => HanjaQuiz.buddy.touch());
  for (let seconds = HanjaQuiz.CARD_SECONDS.min; seconds <= HanjaQuiz.CARD_SECONDS.max; seconds++) {
    $("card-seconds").append(new Option(seconds + "초마다", seconds));
  }
  $("card-seconds").addEventListener("change", (event) => setSeconds(Number(event.target.value)));
  $("card-slider").addEventListener("input", slide);
  // 끌다가 제자리로 돌아오면 change가 오지 않으므로 손을 뗀 것도 함께 본다.
  ["change", "pointerup", "blur"].forEach((name) => $("card-slider").addEventListener(name, endSlide));
  $("card-hide").addEventListener("change", (event) => setHideAnswer(event.target.checked));
  $("card-read").addEventListener("change", (event) => setReadAloud(event.target.checked));
  $("card-loop").addEventListener("change", (event) => setLoop(event.target.checked));

  // 마우스로 누른 뒤에는 초점을 카드로 돌려서, 스페이스가 항상 일시정지/재생이 되게 한다.
  $("cards-screen").addEventListener("click", (event) => {
    if (!HanjaQuiz.sound.isOn()) HanjaQuiz.voice.stop(); // 방금 소리를 껐을 때
    if (player && event.detail > 0 && event.target.closest("#card-controls button, #card-hide, #card-read, #card-loop, #card-buddy, .sound-button")) focusCard();
  });

  document.addEventListener("keydown", (event) => {
    if (!player || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!["ArrowLeft", "ArrowRight", " "].includes(event.key)) return;
    const target = event.target instanceof Element ? event.target : document.body;
    if (target.matches("select")) return;
    // 버튼과 체크박스는 스페이스로, 슬라이더는 화살표로 스스로 움직인다.
    if (event.key === " " ? target.matches("button, [type=checkbox]") : target.matches("[type=range]")) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === "ArrowLeft") player.previous();
    else if (event.key === "ArrowRight") player.next();
    else player.toggle();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || !player) return;
    player.pause();
    HanjaQuiz.voice.stop();
    HanjaQuiz.pageTurn.clear();
  });

  return { open, close };
})();
