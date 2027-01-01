// 첫 화면 아래의 이모지 반응과 방문자 수. 숫자는 주인의 Firebase Realtime Database에 모은다. 화면(DOM)은 여기서 다루지 않는다.
// 보내는 것은 "1 늘리기"와 "1 줄이기"뿐이다. 별명, 점수, 기록은 보내지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

// Firebase 콘솔의 Realtime Database 주소. 비워 두면 숫자를 모으지도 보여주지도 않는다.
// 주소는 누구나 볼 수 있어도 된다. 할 수 있는 일은 firebase-rules.json의 규칙이 정한다.
HanjaQuiz.COUNTER_URL = "https://hanja-quiz-80f98-default-rtdb.asia-southeast1.firebasedatabase.app";

// id를 바꾸거나 늘리면 firebase-rules.json도 함께 고쳐서 다시 게시한다.
HanjaQuiz.REACTIONS = [
  { id: "like", emoji: "👍", name: "좋아요" },
  { id: "love", emoji: "❤️", name: "사랑해요" },
  { id: "fun", emoji: "😆", name: "재밌어요" },
  { id: "wow", emoji: "🤩", name: "멋져요" },
  { id: "cheer", emoji: "💪", name: "힘내요" },
];

// isSite: 진짜 사이트에서 열었는지. 파일을 더블클릭해 열었을 때는 숫자를 보내지 않는다.
// 보내지 않을 때 누른 반응은 저장하지 않는다. 나중에 취소하면 센 적 없는 숫자가 줄기 때문이다.
HanjaQuiz.createCounter = function ({ getStorage, url, isSite, request, today }) {
  const REACTION_KEY = "hanja-quiz:reactions";
  const VISIT_KEY = "hanja-quiz:visit";
  const store = HanjaQuiz.createStore(getStorage);
  const isLive = Boolean(url && isSite);
  const saved = isLive ? store.read(REACTION_KEY) : null;
  const mine = new Set(HanjaQuiz.REACTIONS.map(({ id }) => id).filter((id) => Array.isArray(saved) && saved.includes(id)));

  const sending = new Set(); // 보내는 중인 반응. 끝날 때까지 다시 누를 수 없다.

  const add = (path, amount) =>
    request(url + "/counts/" + path + ".json", { method: "PUT", body: JSON.stringify({ ".sv": { increment: amount } }) })
      .then((response) => response.ok, () => false);

  function setMine(id, on) {
    if (on) mine.add(id);
    else mine.delete(id);
    if (isLive) store.write(REACTION_KEY, [...mine]);
  }

  return {
    has: (id) => mine.has(id),
    isSending: (id) => sending.has(id),
    // 누르면 켜지고 다시 누르면 꺼진다. 보내지 못했으면 되돌리고 false를 준다.
    toggle(id) {
      const on = !mine.has(id);
      setMine(id, on);
      if (!isLive) return Promise.resolve(true);
      sending.add(id);
      return add("reactions/" + id, on ? 1 : -1).then((ok) => {
        sending.delete(id);
        if (!ok) setMine(id, !on);
        return ok;
      });
    },
    // 한 기기에서 하루에 한 번만 센다.
    visit() {
      if (!isLive || store.read(VISIT_KEY) === today()) return Promise.resolve(false);
      return add("visits", 1).then((ok) => {
        if (ok) store.write(VISIT_KEY, today());
        return ok;
      });
    },
    // { visits, reactions } 또는 읽지 못했으면 null
    load() {
      if (!url) return Promise.resolve(null);
      return request(url + "/counts.json")
        .then((response) => (response.ok ? response.json() : null))
        .then((counts) => counts && {
          visits: Number(counts.visits) || 0,
          reactions: Object.fromEntries(HanjaQuiz.REACTIONS.map(({ id }) => [id, Number((counts.reactions || {})[id]) || 0])),
        })
        .catch(() => null);
    },
  };
};
