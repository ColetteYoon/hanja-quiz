// 한자카드 로직: 카드 넘기기, 시간 재기, 설정 저장. 화면(DOM)은 여기서 다루지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.CARD_SECONDS = { min: 1, max: 20, base: 5 };

HanjaQuiz.isCardSeconds = function (seconds) {
  const { min, max } = HanjaQuiz.CARD_SECONDS;
  return Number.isInteger(seconds) && seconds >= min && seconds <= max;
};

// 카드 한 장에 필요한 내용. 카드는 고른 급수에서, 비슷한 한자는 500자 전체에서 고른다.
// 설명을 아직 쓰지 않은 한자는 info가 null이다.
HanjaQuiz.getCards = function (levelId) {
  const find = (char) => HanjaQuiz.HANJA.find((hanja) => hanja.char === char);
  return HanjaQuiz.getPool(levelId).map((hanja) => {
    const info = HanjaQuiz.CARD_INFO[hanja.char] || null;
    // 설명이 아직 없으면 퀴즈에 쓰는 비슷한 한자를 보여준다.
    const similar = info ? info.similar : [...hanja.similar].slice(0, 3).map((char) => [char, ""]);
    return {
      hanja,
      info,
      radical: info && HanjaQuiz.RADICALS[info.radical],
      picture: HanjaQuiz.CARD_PICTURES[hanja.char] || null,
      similar: similar.map(([char, difference]) => ({ hanja: find(char), difference })),
    };
  });
};

// 넘김 시간과 가리기 여부. 저장이 막혔거나 값이 잘못되었으면 5초, 가리기 해제로 시작한다.
HanjaQuiz.createCardSettings = function (getStorage) {
  const KEY = "hanja-quiz:cards";
  const store = HanjaQuiz.createStore(getStorage);
  return {
    load() {
      const saved = store.read(KEY);
      return saved && HanjaQuiz.isCardSeconds(saved.seconds) && typeof saved.hideAnswer === "boolean"
        ? { seconds: saved.seconds, hideAnswer: saved.hideAnswer }
        : { seconds: HanjaQuiz.CARD_SECONDS.base, hideAnswer: false };
    },
    save({ seconds, hideAnswer }) {
      return store.write(KEY, { seconds, hideAnswer });
    },
  };
};

// 카드 넘기기. 바뀔 때마다 onChange(상태)를 부른다.
// clock: { now, setTimeout, clearTimeout }. 검사에서는 가짜 시계를 넣는다.
HanjaQuiz.createCardPlayer = function ({ total, seconds, onChange, clock }) {
  let index = 0;
  let playing = true;
  let finished = false; // 마지막 카드까지 다 봤다.
  let remaining = 0; // 이 카드에 남은 시간(1/1000초). 재는 동안에는 startedAt부터 줄어든다.
  let startedAt = 0;
  let timer = null; // 하나만 쓴다. 새로 걸기 전에 반드시 stopTimer로 지운다.

  function stopTimer() {
    if (timer === null) return;
    clock.clearTimeout(timer);
    timer = null;
    remaining = Math.max(0, remaining - (clock.now() - startedAt));
  }

  function startTimer() {
    stopTimer();
    if (!playing) return;
    startedAt = clock.now();
    timer = clock.setTimeout(() => {
      timer = null;
      move(1);
    }, remaining);
  }

  const getState = () => ({
    index, total, playing, finished, seconds,
    remaining: timer === null ? remaining : Math.max(0, remaining - (clock.now() - startedAt)),
  });

  // 지금 카드의 시간을 처음부터 센다. 일시정지 중이면 세지 않고 기다린다.
  function restartCard() {
    stopTimer();
    remaining = seconds * 1000;
    startTimer();
    onChange(getState());
  }

  function move(step) {
    if (finished) {
      if (step > 0) return;
      finished = false; // 마지막 카드로 돌아간다. 멈춘 상태는 그대로다.
    } else {
      if (index + step < 0) return;
      if (index + step >= total) {
        finished = true;
        playing = false;
      } else {
        index += step;
      }
    }
    restartCard();
  }

  function setPlaying(value) {
    if (finished || playing === value) return;
    playing = value;
    if (playing) startTimer();
    else stopTimer();
    onChange(getState());
  }

  return {
    start: restartCard,
    next: () => move(1),
    previous: () => move(-1),
    pause: () => setPlaying(false),
    toggle: () => setPlaying(!playing),
    restart() {
      index = 0;
      finished = false;
      playing = true;
      restartCard();
    },
    setSeconds(value) {
      if (!HanjaQuiz.isCardSeconds(value) || value === seconds) return;
      seconds = value;
      restartCard();
    },
    // 카드 화면을 나갈 때 부른다.
    stop() {
      playing = false;
      stopTimer();
    },
    getState,
  };
};

HanjaQuiz.cardSettings = HanjaQuiz.createCardSettings(() => window.localStorage);
