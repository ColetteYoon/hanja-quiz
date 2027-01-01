// 이모지 반응과 방문자 수 검사. 가짜 요청을 써서 진짜 숫자를 건드리지 않는다.
window.runCounterChecks = function () {
  const lines = [];
  let failed = 0;
  const equal = (name, actual, expected) => {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) failed += 1;
    lines.push((ok ? "통과: " : "실패: ") + name +
      (ok ? "" : " / " + JSON.stringify(actual) + " (기대: " + JSON.stringify(expected) + ")"));
  };
  // 기다리지 않고 바로 이어지는 가짜 Promise
  const now = (value) => ({ then: (next) => now(next(value)) });
  const makeCounter = (options = {}) => {
    const box = options.box || {};
    const sent = [];
    const counter = HanjaQuiz.createCounter({
      getStorage: () => ({ getItem: (key) => (key in box ? box[key] : null), setItem: (key, value) => { box[key] = value; } }),
      url: "https://test.invalid", isSite: true, today: () => "오늘",
      request: (url, { method, body } = {}) => { sent.push([method || "GET", url.replace("https://test.invalid", ""), body]); return now({ ok: options.ok !== false }); },
      ...options,
    });
    return { counter, sent, box };
  };
  const plus = '{".sv":{"increment":1}}';
  const minus = '{".sv":{"increment":-1}}';

  let t = makeCounter();
  t.counter.toggle("like");
  equal("누르면 1 늘림", [t.counter.has("like"), t.sent], [true, [["PUT", "/counts/reactions/like.json", plus]]]);
  equal("다음에 열어도 누른 것을 기억", makeCounter({ box: t.box }).counter.has("like"), true);
  t.counter.toggle("like");
  equal("다시 누르면 1 줄임", [t.counter.has("like"), t.sent[1][2]], [false, minus]);
  t = makeCounter({ ok: false });
  t.counter.toggle("like");
  equal("보내지 못하면 되돌림", [t.counter.has("like"), t.counter.isSending("like"), t.box["hanja-quiz:reactions"]], [false, false, "[]"]);
  t.counter.visit();
  equal("보내지 못한 방문은 다음에 다시 셈", "hanja-quiz:visit" in t.box, false);
  t = makeCounter();
  t.counter.visit();
  t.counter.visit();
  equal("방문을 하루에 한 번만 셈", t.sent, [["PUT", "/counts/visits.json", plus]]);
  t = makeCounter({ box: { "hanja-quiz:visit": '"오늘"' } });
  t.counter.visit();
  equal("같은 날 다시 오면 세지 않음", t.sent, []);

  t = makeCounter({ isSite: false });
  t.counter.visit();
  t.counter.toggle("love");
  equal("파일로 열면 보내지도 저장하지도 않음", [t.sent, t.counter.has("love"), Object.keys(t.box)], [[], true, []]);
  t = makeCounter({ url: "" });
  t.counter.visit();
  t.counter.load();
  t.counter.toggle("love");
  equal("주소가 없으면 아무것도 보내지 않음", [t.sent, Object.keys(t.box)], [[], []]);
  equal("깨진 기록은 건너뜀", ["{깨짐", "7", '["없음"]'].map((text) => {
    const { counter } = makeCounter({ box: { "hanja-quiz:reactions": text } });
    return HanjaQuiz.REACTIONS.some(({ id }) => counter.has(id));
  }), [false, false, false]);

  lines.push("", failed ? "반응 결과: " + failed + "개 실패" : "반응 결과: 모두 통과");
  return { failed, text: lines.join("\n") };
};
