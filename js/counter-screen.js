// 첫 화면 맨 아래의 이모지 반응 버튼과 방문자 수. 숫자를 읽지 못하면 버튼만 보여준다.
window.HanjaQuiz = window.HanjaQuiz || {};

(function () {
  const bar = document.getElementById("reactions");
  const visitors = document.getElementById("visitors");
  const isSite = location.protocol === "https:";
  const counter = HanjaQuiz.createCounter({
    getStorage: () => window.localStorage,
    url: HanjaQuiz.COUNTER_URL,
    isSite,
    request: (url, options) => fetch(url, options),
    today: () => new Date().toDateString(),
  });
  let counts = null;

  const buttons = HanjaQuiz.REACTIONS.map(({ id, emoji, name }) => {
    const button = document.createElement("button");
    const face = document.createElement("span");
    const number = document.createElement("span");
    button.type = "button";
    button.className = "reaction";
    face.className = "reaction-face";
    face.textContent = emoji;
    face.setAttribute("aria-hidden", "true");
    number.className = "reaction-number";
    button.append(face, number);
    button.addEventListener("click", () => press(id, face));
    bar.append(button);
    return { id, name, button, number };
  });

  function render() {
    buttons.forEach(({ id, name, button, number }) => {
      const count = counts ? counts.reactions[id].toLocaleString("ko-KR") : "";
      number.textContent = count || name;
      button.setAttribute("aria-label", name + (count && " " + count + "개"));
      button.setAttribute("aria-pressed", counter.has(id));
    });
    visitors.hidden = !counts;
    visitors.textContent = counts ? "지금까지 " + counts.visits.toLocaleString("ko-KR") + "명이 다녀갔어요" : "";
  }

  function count(id, amount) {
    if (counts) counts.reactions[id] = Math.max(0, counts.reactions[id] + amount);
    render();
  }

  function press(id, face) {
    if (counter.isSending(id)) return;
    const sent = counter.toggle(id);
    const amount = counter.has(id) ? 1 : -1;
    count(id, isSite ? amount : 0);
    if (amount === 1) {
      HanjaQuiz.sound.play("hop");
      HanjaQuiz.character.jump(face, 14);
      HanjaQuiz.effects.cheer(face);
    }
    sent.then((ok) => { if (!ok) count(id, -amount); });
  }

  render();
  counter.visit().then(() => counter.load()).then((loaded) => {
    counts = loaded;
    render();
  });
})();
