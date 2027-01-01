// 종이 넘김: 모서리가 들려 말리면서 책장이 넘어간다. 카드 내용은 card-screen.js가 이미 바꿔 두었고,
// 여기는 그 위에 잠깐 겹친 사본만 움직인다. 그래서 중간에 멈추거나 치워도 카드는 그대로 된다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.pageTurn = (function () {
  const TURN_MS = 560;
  const LIFT = 0.2; // 모서리를 들어 올리는 높이 (종이 너비에 대한 비율)
  const SVG = "http://www.w3.org/2000/svg";
  const BACKS = ["#ffe6a3", "#c6ecd3", "#c5dcf8", "#fbd0cc"]; // 종이 뒷면 색. 카드마다 바뀐다.

  let layer = null;
  let frame = null;
  let cleanup = null;

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const visiblePage = (book) => book.querySelector(":scope > .card-page:not([hidden])");

  // 지금 보이는 종이의 사본. 번호(id)는 지워서 진짜 카드와 섞이지 않게 한다.
  function copyPage(book) {
    const page = visiblePage(book);
    const copy = page.cloneNode(true);
    copy.removeAttribute("id");
    copy.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    const info = page.querySelector(".card-info");
    return { copy, scrollTop: info ? info.scrollTop : 0 };
  }

  function addCopy({ copy, scrollTop }) {
    const sheet = document.createElement("div");
    sheet.className = "turn-sheet";
    sheet.append(copy);
    layer.append(sheet);
    const info = copy.querySelector(".card-info");
    if (info) info.scrollTop = scrollTop;
    return sheet;
  }

  function addShapes(back) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "turn-shapes");
    svg.innerHTML = `
      <linearGradient id="turn-shade" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#17284f" stop-opacity="0.34"/><stop offset="1" stop-color="#17284f" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="turn-roll" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#17284f" stop-opacity="0.3"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.75"/>
        <stop offset="0.7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#17284f" stop-opacity="0.1"/>
      </linearGradient>
      <polygon fill="url(#turn-shade)"/><polygon class="turn-back" fill="${back}"/><polygon fill="url(#turn-roll)"/>`;
    layer.append(svg);
    return { gradients: svg.querySelectorAll("linearGradient"), polygons: svg.querySelectorAll("polygon") };
  }

  // 접는 선의 한쪽에 있는 종이만 남긴다. side가 1이면 넘어간 쪽, -1이면 아직 놓여 있는 쪽
  function cut(corners, distance, side) {
    const points = [];
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % corners.length];
      const a = distance(from) * side;
      const b = distance(to) * side;
      if (a >= 0) points.push(from);
      if (a * b < 0) points.push([0, 1].map((k) => from[k] + ((to[k] - from[k]) * a) / (a - b)));
    });
    return points;
  }

  // part 0은 펴진 종이, 1은 다 넘어간 종이. 오른쪽 아래 모서리를 잡아 왼쪽으로 끌고 간다.
  function draw(part, width, height, sheet, { gradients, polygons }) {
    const pulled = Math.max(2, 2 * width * part);
    const lifted = width * LIFT * Math.sin(Math.PI * part) + 1;
    const length = Math.hypot(pulled, lifted);
    const normal = [pulled / length, lifted / length];
    const middle = [width - pulled / 2, height - lifted / 2];
    const distance = (point) => (point[0] - middle[0]) * normal[0] + (point[1] - middle[1]) * normal[1];

    const corners = [[0, 0], [width, 0], [width, height], [0, height]];
    const turned = cut(corners, distance, 1);
    const lying = cut(corners, distance, -1);
    const folded = turned.map((point) => [0, 1].map((k) => point[k] - 2 * distance(point) * normal[k]));
    const write = (points) => points.map((point) => point.map((n) => n.toFixed(1)).join(" "));

    sheet.style.clipPath = lying.length > 2
      ? `polygon(${write(lying).map((text) => text.replace(/\S+/g, "$&px")).join(", ")})` : "inset(50%)";
    [turned, folded, folded].forEach((points, i) => polygons[i].setAttribute("points", write(points).join(" ")));
    // 그림자는 접는 선에서 오른쪽으로, 종이가 말린 빛은 왼쪽으로 번진다.
    [70, -Math.max(40, Math.min(length / 2, width / 2))].forEach((reach, i) => {
      gradients[i].setAttribute("x1", middle[0]);
      gradients[i].setAttribute("y1", middle[1]);
      gradients[i].setAttribute("x2", middle[0] + normal[0] * reach);
      gradients[i].setAttribute("y2", middle[1] + normal[1] * reach);
    });
  }

  function clear() {
    cancelAnimationFrame(frame);
    clearTimeout(cleanup);
    if (layer) layer.remove();
    layer = null;
  }

  // 카드를 바꾸기 전에 불러 두고, 바꾼 뒤에 돌려받은 함수를 부른다. step: 1 다음 장, -1 이전 장
  function prepare(book) {
    clear();
    if (calm()) {
      return () => visiblePage(book).animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 160 });
    }
    const before = copyPage(book);
    return (step, number) => {
      const { clientWidth: width, clientHeight: height } = book;
      layer = document.createElement("div");
      layer.className = "turn-layer";
      layer.setAttribute("aria-hidden", "true");
      layer.inert = true;
      book.append(layer);
      // 다음 장은 보던 종이가 넘어가고, 이전 장은 넘어갔던 종이가 보던 종이 위로 돌아온다.
      let sheet = addCopy(before);
      if (step < 0) sheet = addCopy(copyPage(book));
      const shapes = addShapes(BACKS[number % BACKS.length]);

      // 화면을 느리게 그리는 기기에서도 넘긴 종이가 카드를 가린 채 남지 않게 한다. 카드를 넘기는 타이머가 아니다.
      cleanup = setTimeout(clear, TURN_MS + 80);
      const startedAt = performance.now();
      const tick = (now) => {
        const time = Math.min(1, Math.max(0, (now - startedAt) / TURN_MS));
        if (time === 1) { clear(); return; }
        const part = time < 0.5 ? 2 * time * time : 1 - (2 - 2 * time) ** 2 / 2;
        draw(step > 0 ? part : 1 - part, width, height, sheet, shapes);
        frame = requestAnimationFrame(tick);
      };
      tick(startedAt);
    };
  }

  return { prepare, clear };
})();
