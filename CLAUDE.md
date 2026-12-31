# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

초등학생이 한국어문회 8급, 7급, 6급 한자를 익히는 4지선다 퀴즈 웹 게임. 전체 3단계로 만든다.

- 1단계(완료): 급수 선택, 20문제 퀴즈
- 2단계(완료): 걸린 시간, 결과 화면, 급수별 순위
- 3단계(완료): 문장 속 한자 문제, 게임 결과 자동 저장과 통계, 전체/이번 주/오늘 순위

## 공통 규칙 (모든 단계에서 지킨다)

- HTML, CSS, 순수 자바스크립트만 사용. 외부 라이브러리, 서버, 로그인 없음
- index.html을 더블클릭하면 바로 실행 (file://에서 막히는 ES 모듈과 fetch 사용 금지)
- 데이터, 게임 로직, 화면 코드를 파일로 분리
- 급수별 설정(이름, 포함 범위)은 한곳에서 관리해 나중에 다른 급수도 추가할 수 있게 하기
- 문제와 오답 보기는 반드시 선택한 급수 범위 안에서만 뽑기
- 화면 문구는 초등 저학년이 읽을 수 있는 쉬운 한국어
- 너비 360px 휴대폰부터 PC까지 가로 스크롤 없이 표시
- 문제 한자 96px 이상, 보기 한자 40px 이상, 보기 버튼 높이 56px 이상
- 숫자 키 1~4로도 보기 선택 가능
- 정답과 오답은 색과 함께 ○, ×와 글자로도 구분

## 한자 데이터 규칙

- 한자 모양은 받은 그대로 쓴다. 敎→教, 靑→青, 淸→清처럼 바꾸지 않는다.
- 뜻음이 여럿인 한자는 대표 하나만 게임에 쓰고, 다른 뜻음은 `other`에 적는다.
- 뜻음 전체("봄 춘")는 300자 안에서 겹치면 안 된다. 겹치면 정답이 둘이 된다.
- `tests/expected.js`는 사용자가 준 원본 목록이다. 데이터에 맞춰 고치지 않는다.

## 구조

일반 `<script>`를 levels → hanja → sentences → game → data-manager → ranking → sound → effects → screen 순서로 불러오고, 모두 전역 객체 `HanjaQuiz` 하나에 붙인다.

- `js/levels.js`: 급수 설정. `includes`에 적은 묶음이 `hanja.js`의 `level` 값과 이어져 출제 범위가 된다.
- `js/hanja.js`: 한자 300자.
- `js/sentences.js`: 유형 C의 예문 300개와, 소리가 대표 음과 다른 낱말의 예외 목록 `SOUND_EXCEPTIONS`.
- `js/game.js`: 문제 만들기와 채점. DOM을 쓰지 않아야 명령줄 검사가 돌아간다. 정답과 오답은 모두 `getPool(levelId)`에서만 뽑는다. 문제 유형과 개수는 `RULES`에 있다.
- `js/data-manager.js`: `createStore`(막히거나 깨진 localStorage를 안전하게 다룸)와 `LocalDataManager`(결과 자동 저장, 최근 100개, 급수·유형·주제별 통계). DOM을 쓰지 않는다.
- `js/ranking.js`: 급수별 순위의 정렬, 별명 검사, 저장. 여기도 DOM을 쓰지 않는다.
- `js/sound.js`: 효과음. 소리 파일 없이 Web Audio로 만들고, 켜고 끈 상태를 `hanja-quiz:sound`에 저장한다. DOM을 쓰지 않는다.
- `js/effects.js`: 채점 동그라미, 한자 획 조각, 점수 세기, 합격 도장. 글자와 색은 `screen.js`가 먼저 바꾸므로 움직임이 없어도 게임은 된다.
- `js/screen.js`: 시작, 문제, 결과, 순위, 내 기록 화면의 전환과 입력, 정답 후 자동 넘김.

## 문제와 예문 규칙

- 한 판은 A(뜻음→한자) 7개, B(한자→뜻음) 7개, C(문장 속 한자) 6개.
- A, B의 오답은 모양 → 주제 → 무작위, C의 오답은 음 → 모양 → 무작위 순으로 채운다. 모자라도 급수 범위를 넓히지 않는다.
- 낮은 급수의 예문도 6급 보기와 함께 나오므로, 300자의 같은 소리 한자를 모두 넣어 봐도 정답이 하나여야 한다. 검사로는 못 찾으니 국어사전과 대조한다.
- 소리가 대표 음과 다른 낱말은 `SOUND_EXCEPTIONS`에 넣는다. 없으면 검사가 실패한다.
- 확신이 없는 예문에는 `unsure`로 까닭을 적는다. sentence-check.md에 따로 모인다.

## 움직임과 소리 규칙

- 정답 뒤 1초 안에 끝나야 하고, 누르기나 다음 문제를 늦추지 않는다.
- 기기에서 "동작 줄이기"를 켰으면 흔들림과 획 조각 없이 동그라미만 서서히 보여준다.
- 틀렸을 때는 혼내는 느낌이 들지 않게 작고 부드럽게 한다.
- 움직이는 동안에도 360px에서 가로로 밀리지 않아야 한다.

## 결과와 순위 규칙

- 걸린 시간은 문제가 나타난 때부터 보기를 누른 때까지만 더한다. `next()`를 부른 즉시 화면에 문제를 그려야 맞는다.
- 시간은 초 단위로 반올림해 저장한다. 화면에 보이는 시간과 정렬 기준이 같아야 하기 때문이다.
- `game.getSummary()`는 끝까지 푼 판에서만 값을 준다. 순위 등록은 이 값으로만 한다.
- 기록은 급수마다 다른 localStorage 키(`hanja-quiz:ranking:급수id`)에 둔다. 전체, 이번 주(월요일부터), 오늘 순위 가운데 하나라도 10위 안에 드는 기록만 남긴다.
- 결과와 통계는 `hanja-quiz:history` 한 곳에 자동 저장한다. 통계는 최근 100개보다 오래된 판도 포함하고, 순위를 지워도 남는다.
- 저장이 막히면 그 창에서만 기억하고, 깨진 기록은 건너뛴다. 어느 쪽이든 게임은 멈추지 않는다.
- 별명은 반드시 `textContent`로 넣는다.
- 검사에서는 `createRanking`과 `LocalDataManager`에 가짜 저장소를 넣어 실제 기록을 건드리지 않는다.

## 명령

빌드와 설치는 없다. Node 없이 macOS에 들어 있는 `jsc`를 쓰며, 프로젝트 폴더에서 실행한다. 데이터와 급수를 추가하는 순서는 README.md에 있다.

```bash
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc

# 전체 검사 (브라우저에서는 tests/check.html 열기)
$JSC tests/run.js

# js/hanja.js나 js/sentences.js를 고친 뒤 검토용 표 다시 만들기
$JSC tools/make-hanja-check.js > hanja-check.md
$JSC tools/make-sentence-check.js > sentence-check.md

# 한자 번호 1~50번의 난이도와 정답 위치 분포 조사 (/quiz-range 명령어가 쓴다)
$JSC tools/quiz-range.js -- 1 50
```
