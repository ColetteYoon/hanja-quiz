// 먹방울: 먹물 한 방울에서 태어난 아기. 붓을 들고 페이지 곳곳에 나온다.
// HTML에 data-ink="표정"을 적은 칸마다 그림을 넣는다. 표정은 base, happy, sorry, think.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.character = (function () {
  const LINE = "#5a4036";
  const DARK = "#3a2a26";
  const BLUE = "#4b5a9c";

  const shape = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="5"/>`;
  const line = (d, color, width) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, fill, turn) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"` +
    (turn === undefined ? "/>" : ` stroke="${LINE}" stroke-width="5" transform="rotate(${turn} ${x} ${y})"/>`);

  const BODY = oval(82, 182, 13, 8, "#3d4a86", 0) + oval(118, 182, 13, 8, "#3d4a86", 0) +
    shape("M72 126q28-10 56 0 14 30 6 48-34 14-68 0-8-18 6-48z", BLUE) +
    shape("M103 8c-6 20 6 24 30 34 28 12 43 28 43 50 0 32-32 50-76 50s-76-18-76-50c0-26 24-44 46-52 16-6 30-14 33-32z", BLUE) +
    oval(100, 96, 58, 38, "#fdf6ea") + line("M58 50q8-6 15-8", "#a9b6ea", 7) + oval(100, 160, 15, 13, "#6776b8") +
    oval(54, 104, 10, 6, "#ff9f9a") + oval(146, 104, 10, 6, "#ff9f9a");

  const brush = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(.85)">` +
    line("M0 62v10", "#e2574c", 4) +
    `<rect x="-6" y="-38" width="12" height="100" rx="6" fill="#e9a94f" stroke="${LINE}" stroke-width="5"/>` +
    shape("M-13-38C-20-58-8-72 2-92c6 16 21 34 12 54z", "#fff8ea") +
    `<path d="M-13-62C-9-72-3-80 2-92c5 12 12 22 14 32-5-5-9 3-14-1-5-4-9 5-15-1z" fill="#2b3357"/>` +
    `<rect x="-14" y="-43" width="28" height="11" rx="5" fill="#e2574c" stroke="${LINE}" stroke-width="5"/></g>`;

  // dx, dy: 눈의 반짝임이 옮겨 가면 그쪽을 보는 것처럼 보인다.
  const openEyes = (dx = 2, dy = -3) => [72, 128].map((x) => oval(x, 92, 6.5, 8, DARK) +
    `<circle cx="${x + dx}" cy="${92 + dy}" r="2.8" fill="#fff"/>`).join("");
  const smile = line("M92 100q4 6 8 0 4 6 8 0", DARK, 4);

  const standing = oval(66, 148, 8, 14, BLUE, 28) + brush(180, 128, 12) + oval(151, 142, 9, 22, BLUE, 76);
  const cheering = oval(50, 128, 9, 16, BLUE, -50) + brush(180, 104, 20) + oval(157, 128, 9, 20, BLUE, 58);
  const MOODS = {
    base: standing + openEyes() + smile,
    happy: cheering + line("M64 95q8-11 16 0M120 95q8-11 16 0", DARK, 5) +
      `<path d="M91 100q9 3 18 0 0 15-9 15t-9-15z" fill="#e2574c" stroke="${DARK}" stroke-width="3.5"/>`,
    sorry: standing + openEyes() + line("M65 79L77 75M135 79L123 75", DARK, 3.5) + line("M94 106q6-5 12 0", DARK, 4) +
      `<path d="M152 66q7 10 0 13-7-3 0-13z" fill="#8fd0f5" stroke="${LINE}" stroke-width="3"/>`,
    think: standing + openEyes(3, -4) + `<circle cx="100" cy="104" r="4" fill="${DARK}"/>` +
      line("M28 26q2-12 13-10 12 3 5 13-6 5-6 11M40 53v.1", "#2257c5", 7),
  };

  function set(element, mood) {
    if (element.dataset.drawn === mood) return;
    element.dataset.drawn = mood;
    element.classList.add("ink");
    element.setAttribute("aria-hidden", "true");
    element.innerHTML = `<svg viewBox="18 0 198 194" fill="none" stroke-linecap="round" stroke-linejoin="round">${BODY}${MOODS[mood]}</svg>`;
  }

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function jump(element, height, turn = 0) {
    if (calm()) return;
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate([
      { transform: "scale(1.1, 0.86)", easing: "cubic-bezier(0.2, 0.8, 0.4, 1)" },
      { transform: `translateY(${-height}px) rotate(${turn}deg) scale(0.95, 1.06)`, offset: 0.45, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
      { transform: "scale(1.1, 0.88)", offset: 0.85, easing: "ease-out" },
      { transform: "none" },
    ], { duration: 480 });
  }

  document.querySelectorAll("[data-ink]").forEach((element) => set(element, element.dataset.ink));
  return { set, jump, calm };
})();
