// 게임 결과 자동 저장과 통계. 화면(DOM)은 여기서 다루지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

// localStorage를 안전하게 읽고 쓴다. 순위(ranking.js)도 함께 쓴다.
// getStorage: localStorage를 돌려주는 함수. 막힌 브라우저에서는 꺼내는 것만으로 오류가 나서 함수로 받는다.
HanjaQuiz.createStore = function (getStorage) {
  const memory = new Map(); // 저장하지 못한 값. 창을 닫으면 사라진다.
  return {
    // 없거나 깨진 값이면 null
    read(key) {
      try {
        return JSON.parse(memory.has(key) ? memory.get(key) : getStorage().getItem(key));
      } catch (error) {
        return null;
      }
    },
    // 저장에 성공하면 true. 실패하면 이 창에서만 기억하고 false
    write(key, value) {
      const text = JSON.stringify(value);
      try {
        getStorage().setItem(key, text);
        memory.delete(key);
        return true;
      } catch (error) {
        memory.set(key, text);
        return false;
      }
    },
  };
};

// 저장 모양: { games: [최근 게임부터 최대 100개], stats: 지금까지 전체 통계 }
// 통계는 100개보다 오래된 게임도 포함하므로 games와 따로 쌓는다.
HanjaQuiz.LocalDataManager = class LocalDataManager {
  static KEY = "hanja-quiz:history";
  static MAX_GAMES = 100;
  static CATEGORIES = ["level", "type", "theme"]; // 급수별, 문제 유형별, 한자 주제별

  constructor(getStorage) {
    this.store = HanjaQuiz.createStore(getStorage);
  }

  // summary는 game.getSummary()의 결과. 저장했으면 true, 이미 저장한 판이면 false
  saveGame(summary, now = Date.now()) {
    const { games, stats } = this.load();
    if (games.some((game) => game.id === summary.id)) return false;

    const toCounts = (items, key) =>
      Object.fromEntries(items.map((item) => [item[key], { correct: item.correct, total: item.total }]));
    const type = toCounts(summary.typeResults, "type");
    const all = LocalDataManager.sum(Object.values(type));
    const game = {
      id: summary.id,
      playedAt: now,
      score: summary.score,
      seconds: summary.seconds,
      categories: { level: { [summary.level.id]: all }, type, theme: toCounts(summary.themeResults, "theme") },
    };

    LocalDataManager.addToStats(stats, game);
    this.store.write(LocalDataManager.KEY, {
      games: [game, ...games].slice(0, LocalDataManager.MAX_GAMES),
      stats,
    });
    return true;
  }

  getGames() {
    return this.load().games;
  }

  getStats() {
    return this.load().stats;
  }

  // 깨진 게임 기록은 빼고, 통계가 깨졌으면 남은 게임 기록으로 다시 계산한다.
  load() {
    const saved = this.store.read(LocalDataManager.KEY) || {};
    const games = (Array.isArray(saved.games) ? saved.games : [])
      .filter(LocalDataManager.isGame)
      .slice(0, LocalDataManager.MAX_GAMES);
    if (LocalDataManager.isStats(saved.stats)) return { games, stats: saved.stats };
    const stats = LocalDataManager.emptyStats();
    games.forEach((game) => LocalDataManager.addToStats(stats, game));
    return { games, stats };
  }

  static emptyStats() {
    return { games: 0, scoreSum: 0, bestScore: 0, seconds: 0, categories: { level: {}, type: {}, theme: {} } };
  }

  static sum(counts) {
    return counts.reduce(
      (sum, item) => ({ correct: sum.correct + item.correct, total: sum.total + item.total }),
      { correct: 0, total: 0 }
    );
  }

  static addToStats(stats, game) {
    stats.games += 1;
    stats.scoreSum += game.score;
    stats.bestScore = Math.max(stats.bestScore, game.score);
    stats.seconds += game.seconds;
    LocalDataManager.CATEGORIES.forEach((category) => {
      Object.entries(game.categories[category]).forEach(([name, count]) => {
        const before = stats.categories[category][name] || { correct: 0, total: 0 };
        stats.categories[category][name] = LocalDataManager.sum([before, count]);
      });
    });
  }

  static isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  static isCount(value) {
    return Number.isFinite(value) && value >= 0;
  }

  static areCategories(value) {
    const { isObject, isCount, CATEGORIES } = LocalDataManager;
    return isObject(value) && CATEGORIES.every((category) =>
      isObject(value[category]) && Object.values(value[category]).every((count) =>
        isObject(count) && isCount(count.correct) && isCount(count.total) && count.correct <= count.total));
  }

  static isGame(game) {
    const { isObject, isCount, areCategories } = LocalDataManager;
    return isObject(game) && typeof game.id === "string" &&
      isCount(game.playedAt) && Number.isFinite(new Date(game.playedAt).getTime()) &&
      isCount(game.score) && game.score <= 100 && isCount(game.seconds) && areCategories(game.categories);
  }

  static isStats(stats) {
    const { isObject, isCount, areCategories } = LocalDataManager;
    return isObject(stats) && ["games", "scoreSum", "bestScore", "seconds"].every((key) => isCount(stats[key])) &&
      areCategories(stats.categories);
  }
};

HanjaQuiz.dataManager = new HanjaQuiz.LocalDataManager(() => window.localStorage);
