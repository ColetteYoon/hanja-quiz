// 움직임: 채점 동그라미, 한자 획 조각, 결과 화면의 점수와 도장.
// 글자와 색은 screen.js가 먼저 바꿔 두므로, 여기가 멈춰도 게임은 그대로 된다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.effects = (function () {
  const SVG = "http://www.w3.org/2000/svg";
  const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  const COLORS = ["var(--green)", "var(--blue)", "var(--yellow)", "var(--ink)"];
  // 한자의 기본 획: 점, 가로획, 왼쪽 삐침, 오른쪽 삐침 (24×24 칸)
  const STROKES = [
    "M8 4c5 2 9 7 9 12-1 4-6 4-8 0C8 12 9 8 8 4z",
    "M1 11c6-1 12-2 17-3l5 4c-1 2-3 2-5 2-6 0-11 0-16 1z",
    "M17 1l4 3C18 13 12 19 3 23 10 16 15 10 17 1z",
    "M4 2c4 8 10 13 19 16-3 1-6 3-8 5C9 18 5 11 4 2z",
  ];
  const COUNT_MS = 650;

  const layer = document.createElement("div"); // 화면에 고정돼 가로 스크롤을 만들지 않는다.
  layer.className = "effect-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  let endRun = 0; // 새 화면으로 넘어가면 바뀌어, 지난 판의 점수 세기를 멈춘다.
  let endTimer = null;

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fadeIn = (element, delay = 0) =>
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, fill: "backwards" });

  function makeSvg(className, d) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    svg.append(path);
    return svg;
  }

  // 손으로 그린 것처럼 처음과 끝이 어긋나는 동그라미
  function ringPath(cx, cy, rx, ry) {
    const points = [];
    for (let i = 0; i <= 48; i++) {
      const angle = ((-125 + (i / 48) * 385) * Math.PI) / 180;
      const size = 1.05 - (i / 48) * 0.1;
      points.push((cx + rx * size * Math.cos(angle)).toFixed(1) + " " + (cy + ry * size * Math.sin(angle)).toFixed(1));
    }
    return "M" + points.join("L");
  }

  // 정답 보기의 글자에 동그라미를 친다.
  function drawRing(button, delay = 0) {
    const text = button.querySelector(".choice-text");
    const range = document.createRange();
    range.selectNodeContents(text);
    const box = button.getBoundingClientRect();
    const word = range.getBoundingClientRect();
    const rx = Math.min(word.width / 2 + 14, button.clientWidth / 2 - 6);
    const cy = word.top + word.height / 2 - box.top - button.clientTop;
    const ry = Math.min(word.height / 2 + 5, button.clientHeight - cy - 3);
    const ring = makeSvg("answer-ring", ringPath(button.clientWidth / 2, cy, rx, ry));
    button.append(ring);

    if (calm()) { fadeIn(ring); return; }
    const path = ring.firstChild;
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    path.animate(
      [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
      { duration: 380, delay, easing: EASE_OUT, fill: "backwards" }
    );
  }

  function addStroke(i, x, y) {
    const stroke = makeSvg("stroke-bit", STROKES[i % STROKES.length]);
    stroke.setAttribute("viewBox", "0 0 24 24");
    stroke.style.left = x + "px";
    stroke.style.top = y + "px";
    stroke.style.fill = COLORS[(i * 3 + (i >> 2)) % COLORS.length];
    layer.append(stroke);
    return stroke;
  }

  // 한 곳에서 획 조각이 튀어 나간다.
  function burst(element, count, reach) {
    const { left, top, width, height } = element.getBoundingClientRect();
    if (width === 0) return; // 낮은 PC 창에서 숨은 먹방울
    for (let i = 0; i < count; i++) {
      const angle = ((i + Math.random() * 0.7) / count) * Math.PI * 2;
      const x = Math.cos(angle) * (width / 2 + reach * (0.3 + Math.random() * 0.7));
      const y = Math.sin(angle) * (height / 2 + reach * (0.2 + Math.random() * 0.6));
      const turn = Math.random() * 320 - 160;
      const stroke = addStroke(i, left + width / 2 - 12, top + height / 2 - 12);
      const move = (part, drop, scale) =>
        `translate(${x * part}px, ${y * part + drop}px) rotate(${turn * part}deg) scale(${scale})`;
      stroke.animate([
        { transform: move(0.45, 0, 0.5), opacity: 1, easing: EASE_OUT },
        { transform: move(1, 0, 1), opacity: 1, offset: 0.55, easing: "ease-in" },
        { transform: move(1.05, 36, 0.8), opacity: 0 },
      ], { duration: 650 + Math.random() * 200 }).onfinish = () => stroke.remove();
    }
  }

  // 다 맞혔을 때: 획 조각이 화면 위에서 내린다.
  function rain(count) {
    for (let i = 0; i < count; i++) {
      const stroke = addStroke(i, ((i + Math.random()) / count) * (innerWidth - 24), -30);
      const sway = Math.random() * 60 - 30;
      const turn = Math.random() * 540 - 270;
      stroke.animate([
        { transform: "none" },
        { transform: `translate(${sway}px, ${innerHeight + 40}px) rotate(${turn}deg)` },
      ], { duration: 1500 + Math.random() * 900, delay: Math.random() * 500, easing: "cubic-bezier(0.3, 0.2, 0.7, 1)" })
        .onfinish = () => stroke.remove();
    }
  }

  function clearRings() {
    document.querySelectorAll(".answer-ring").forEach((ring) => ring.remove());
  }

  // 화면을 떠날 때 남은 움직임을 모두 치운다.
  function clear() {
    endRun += 1;
    clearTimeout(endTimer);
    clearRings();
    layer.replaceChildren();
  }

  function question(prompt, buttons) {
    clearRings();
    if (calm()) return;
    [prompt, ...buttons].forEach((element, i) => element.animate(
      [{ transform: "translateY(10px)", opacity: 0.2 }, { transform: "none", opacity: 1 }],
      { duration: 200, delay: i * 25, easing: EASE_OUT, fill: "backwards" }
    ));
  }

  function correct(button, score, streak) {
    drawRing(button);
    if (calm()) return;
    burst(button, streak % 5 === 0 ? 28 : 11 + Math.min(streak, 9), streak % 5 === 0 ? 90 : 52);
    score.animate(
      [{ transform: "scale(1.45)", color: "var(--green)" }, { transform: "none" }],
      { duration: 420, easing: EASE_OUT }
    );
  }

  function wrong(button, answerButton) {
    drawRing(answerButton, 260); // 고른 것을 먼저 보고, 그다음 정답을 보게 한다.
    if (calm()) return;
    button.animate(
      [0, -6, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 300, easing: "ease-out" }
    );
  }

  // 점수를 세어 올린 뒤, 합격이면 도장이 찍힌다. 도장이 찍히는 때(초)를 돌려준다.
  function end({ scoreElement, message, score, pass, perfect }) {
    clear();
    if (calm()) {
      fadeIn(message);
      return 0;
    }
    const run = endRun;
    const finalText = scoreElement.textContent;
    const startedAt = performance.now();
    const count = (now) => {
      if (run !== endRun) return;
      const part = Math.min(1, Math.max(0, (now - startedAt) / COUNT_MS));
      if (part === 1) return;
      scoreElement.textContent = Math.round((score * (1 - (1 - part) ** 3)) / 5) * 5 + "점";
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    // 화면을 느리게 그리는 기기에서도 중간 점수에 머물지 않게 한다.
    setTimeout(() => {
      if (run === endRun) scoreElement.textContent = finalText;
    }, COUNT_MS);

    if (!pass) {
      fadeIn(message, COUNT_MS);
      return 0;
    }
    message.animate([
      { transform: "scale(1.5) rotate(-5deg)", opacity: 0, easing: "cubic-bezier(0.6, 0, 0.9, 0.4)" },
      { transform: "scale(0.97) rotate(-1deg)", opacity: 1, offset: 0.6, easing: EASE_OUT },
      { transform: "none", opacity: 1 },
    ], { duration: 300, delay: COUNT_MS, fill: "backwards" });
    const landsAt = COUNT_MS + 180;
    endTimer = setTimeout(() => {
      burst(message, 18, 50);
      if (perfect) rain(36);
    }, landsAt);
    return landsAt / 1000;
  }

  // 한자카드: 10장마다, 그리고 모두 봤을 때
  function cheer(element) {
    if (!calm()) burst(element, 16, 46);
  }

  function finish() {
    if (!calm()) rain(30);
  }

  return { question, correct, wrong, end, cheer, finish, clear };
})();
