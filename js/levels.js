// 급수 설정은 이 파일에서만 관리한다.
// 급수를 추가하려면: js/hanja.js에 한자를 넣고, 여기에 한 줄을 추가한다.
// includes = 그 급수의 출제 범위에 들어가는 묶음(hanja.js의 level 값)
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.LEVELS = [
  { id: "8", name: "8급", includes: ["8급"] },
  { id: "7", name: "7급", includes: ["8급", "7급Ⅱ", "7급"] },
  { id: "6", name: "6급", includes: ["8급", "7급Ⅱ", "7급", "6급Ⅱ", "6급"] },
];

HanjaQuiz.DEFAULT_LEVEL_ID = "8";
