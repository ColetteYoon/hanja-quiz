// 첫 화면의 둥근 漢字. 획을 쓰는 순서대로 한 획씩 쓴다. 누르면 먹방울이 다시 써 준다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.titleArt = (function () {
  const STROKE_MS = 170;
  const GAP_MS = 80;
  // 획의 가운데 선 (116×116 칸). 漢 14획, 字 6획
  const GLYPHS = [
    { color: "#2257c5", width: 9, strokes: [
      "M20 24q9 4 14 11", "M12 52q9 3 14 9", "M14 92q12-10 18-24", "M46 26H92", "M58 14V40", "M80 14V40", "M58 40H80",
      "M52 50V66", "M52 50H86V66", "M52 66H86", "M50 77H88", "M44 89H94", "M69 50V89Q64 102 44 106", "M69 89Q76 102 95 106"] },
    { color: "#ef6a5b", width: 11, strokes: [
      "M60 10V24", "M20 26V40", "M20 26H100V40", "M38 46H80Q74 56 62 62", "M62 62V92Q62 106 46 102", "M16 74H104"] },
  ];

  const button = document.getElementById("title-art");
  const ink = button.querySelector(".ink");
  button.querySelectorAll(".title-glyph").forEach((box, i) => {
    const { color, width, strokes } = GLYPHS[i];
    const draw = (stroke, size, name) => strokes.map((d) => `<path class="${name}" d="${d}" stroke="${stroke}" stroke-width="${size}"/>`).join("");
    box.innerHTML = `<svg viewBox="0 0 116 116" fill="none" stroke-linecap="round" stroke-linejoin="round">${draw("#fff", width + 9, "")}${draw(color, width, "title-stroke")}</svg>`;
  });
  const paths = [...button.querySelectorAll(".title-stroke")];

  function write() {
    if (HanjaQuiz.character.calm()) return;
    paths.forEach((path, i) => {
      path.getAnimations().forEach((animation) => animation.cancel());
      const length = path.getTotalLength();
      const strokeDasharray = `${length} ${length + 20}`;
      path.animate([{ strokeDasharray, strokeDashoffset: length + 10 }, { strokeDasharray, strokeDashoffset: 0 }],
        { duration: STROKE_MS, delay: 150 + i * GAP_MS, easing: "ease-out", fill: "backwards" })
        .onfinish = i === paths.length - 1 ? () => HanjaQuiz.character.jump(ink, 12) : null;
    });
  }

  button.addEventListener("click", () => {
    HanjaQuiz.sound.play("hop");
    HanjaQuiz.character.jump(ink, 18, -10);
    write();
  });
  write();
  return { write };
})();
