// 급수 설정은 이 파일에서만 관리한다.
// 급수를 추가하려면: js/hanja.js에 한자를 넣고, 여기에 한 줄을 추가한다.
// id는 저장된 기록의 이름에 쓰이므로 바꾸지 않는다.
// includes = 그 급수의 출제 범위에 들어가는 묶음(hanja.js의 level 값).
//   이전 급수의 한자는 빼고, 그 급수에서 새로 추가된 한자만 넣는다.
window.HanjaQuiz = window.HanjaQuiz || {};

HanjaQuiz.LEVELS = [
  { id: "8", name: "8급", includes: ["8급"] },
  { id: "7-2", name: "7급Ⅱ", includes: ["7급Ⅱ"] },
  { id: "7", name: "7급", includes: ["7급"] },
  { id: "6-2", name: "6급Ⅱ", includes: ["6급Ⅱ"] },
  { id: "6", name: "6급", includes: ["6급"] },
  { id: "5-2", name: "5급Ⅱ", includes: ["5급Ⅱ"] },
  { id: "5", name: "5급", includes: ["5급"] },
];

HanjaQuiz.DEFAULT_LEVEL_ID = "8";
