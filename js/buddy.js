// 카드 옆의 먹방울. 책장이 넘어갈 때 뛰고, 10장마다 말풍선으로 응원한다.
// 말풍선은 움직임(animate)이 끝나면 저절로 사라져서 타이머를 쓰지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.buddy = (function () {
  const WORDS = ["퐁당!", "잘한다!", "좋아!", "멋져!"];
  const button = document.getElementById("card-buddy");
  const body = button.querySelector(".buddy-body");
  const bubble = button.querySelector(".buddy-bubble");
  let wordIndex = 0;

  const { set, calm } = HanjaQuiz.character;
  const jump = (height, turn) => HanjaQuiz.character.jump(body, height, turn);

  function say(text, duration = 1500) {
    bubble.textContent = text;
    const away = calm() ? "none" : "translateY(8px) scale(0.7)";
    bubble.getAnimations().forEach((animation) => animation.cancel());
    bubble.animate([
      { opacity: 0, transform: away, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      { opacity: 1, transform: "none", offset: 0.12 },
      { opacity: 1, transform: "none", offset: 0.85 },
      { opacity: 0, transform: "none" },
    ], { duration });
  }

  return {
    hop(step) {
      set(body, "base");
      jump(14, Math.sign(step) * 7);
    },
    cheer(text) {
      set(body, "happy");
      jump(30, 360);
      say(text, 2200);
      HanjaQuiz.effects.cheer(body);
    },
    touch() {
      set(body, "happy");
      jump(20, wordIndex % 2 ? 12 : -12);
      say(WORDS[wordIndex % WORDS.length]);
      wordIndex += 1;
      HanjaQuiz.sound.play("hop");
    },
    clear() {
      set(body, "base");
      [body, bubble].forEach((element) => element.getAnimations().forEach((animation) => animation.cancel()));
    },
  };
})();
