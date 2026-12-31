// 급수별 순위: 정렬, 별명 검사, localStorage 저장. 화면(DOM)은 여기서 다루지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.RANKING_SIZE = 10;
HanjaQuiz.NAME_MAX = 8;

// 별명을 다듬고 검사한다. error는 null, "empty"(빈칸뿐), "long"(너무 김) 중 하나
HanjaQuiz.checkName = function (raw) {
  const name = String(raw)
    .normalize("NFC")
    .replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, " ") // 줄바꿈, 글자 방향을 뒤집는 문자
    .replace(/\s+/g, " ")
    .trim();
  // 눈에 보이지 않는 문자만 있어도 빈칸으로 본다.
  const visible = name.replace(/[\s\p{C}\u115F\u1160\u2800\u3164\uFFA0]/gu, "");
  const error = !visible ? "empty" : [...name].length > HanjaQuiz.NAME_MAX ? "long" : null;
  return { name, error };
};

// 순위 기간. 이번 주는 월요일부터, 오늘은 밤 12시부터 센다(기기 시각 기준).
HanjaQuiz.PERIODS = [
  { id: "all", name: "전체" },
  { id: "week", name: "이번 주" },
  { id: "day", name: "오늘" },
];

HanjaQuiz.periodStart = function (periodId, now) {
  if (periodId === "all") return -Infinity;
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  if (periodId === "week") date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return date.getTime();
};

HanjaQuiz.createRanking = function (getStorage) {
  const store = HanjaQuiz.createStore(getStorage);
  const usedGameIds = new Set(); // 이미 등록한 판. 순위를 지운 뒤에도 다시 등록하지 못한다.

  const keyOf = (levelId) => "hanja-quiz:ranking:" + levelId;

  // 점수 높은 순 → 걸린 시간 짧은 순 → 먼저 기록한 순
  const compare = (a, b) =>
    b.score - a.score || a.seconds - b.seconds || a.recordedAt - b.recordedAt;

  const isRecord = (r) =>
    r !== null && typeof r === "object" &&
    typeof r.id === "string" &&
    typeof r.name === "string" && !HanjaQuiz.checkName(r.name).error &&
    Number.isFinite(r.score) && r.score >= 0 && r.score <= 100 &&
    Number.isFinite(r.seconds) && r.seconds >= 0 &&
    Number.isFinite(new Date(r.recordedAt).getTime()) && typeof r.recordedAt === "number";

  // 저장된 데이터가 깨져 있으면 읽을 수 있는 기록만 돌려준다.
  function loadAll(levelId) {
    const saved = store.read(keyOf(levelId));
    return Array.isArray(saved) ? saved.filter(isRecord).sort(compare) : [];
  }

  const topOf = (sorted, periodId, now) => {
    const start = HanjaQuiz.periodStart(periodId, now);
    return sorted.filter((record) => record.recordedAt >= start).slice(0, HanjaQuiz.RANKING_SIZE);
  };

  // 한 급수의 기간별 상위 10개
  function load(levelId, periodId = "all", now = Date.now()) {
    return topOf(loadAll(levelId), periodId, now);
  }

  // 새 기록이 10위 안에 드는 기간과 등수: [{ period, rank }]. 이미 등록한 판이면 빈 목록
  function getRanks(summary, now = Date.now()) {
    if (usedGameIds.has(summary.id)) return [];
    const candidate = { score: summary.score, seconds: summary.seconds, recordedAt: Infinity };
    return HanjaQuiz.PERIODS.map((period) => ({
      period,
      rank: load(summary.level.id, period.id, now).filter((record) => compare(record, candidate) < 0).length + 1,
    })).filter(({ rank }) => rank <= HanjaQuiz.RANKING_SIZE);
  }

  // summary는 game.getSummary()의 결과. 등록하면 { ranks, persisted }, 등록할 수 없으면 null
  function add(summary, rawName, now = Date.now()) {
    const levelId = summary.level.id;
    const { name, error } = HanjaQuiz.checkName(rawName);
    const ranks = getRanks(summary, now);
    if (error || ranks.length === 0) return null;

    const record = { id: summary.id, name, score: summary.score, seconds: summary.seconds, recordedAt: now };
    const sorted = [...loadAll(levelId), record].sort(compare);
    // 세 기간 가운데 하나라도 10위 안에 드는 기록만 남긴다.
    const kept = new Set(HanjaQuiz.PERIODS.flatMap((period) => topOf(sorted, period.id, now)));
    usedGameIds.add(summary.id);
    const persisted = store.write(keyOf(levelId), sorted.filter((item) => kept.has(item)));
    return { ranks, persisted };
  }

  // 한 급수의 기록만 모든 기간에서 지운다.
  function clear(levelId) {
    store.write(keyOf(levelId), []);
  }

  return { load, getRanks, add, clear };
};

HanjaQuiz.ranking = HanjaQuiz.createRanking(() => window.localStorage);
