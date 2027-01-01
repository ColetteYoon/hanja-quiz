# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

"한자퀴즈 & 한자카드". 초등학생이 한국어문회 8급, 7급Ⅱ, 7급, 6급Ⅱ, 6급, 5급Ⅱ, 5급 한자를 4지선다 퀴즈와 자동으로 넘어가는 카드로 익히는 웹 게임.

- 1단계(완료): 급수 선택, 20문제 퀴즈
- 2단계(완료): 걸린 시간, 결과 화면, 급수별 순위
- 3단계(완료): 문장 속 한자 문제, 게임 결과 자동 저장과 통계, 전체/이번 주/오늘 순위
- 한자카드(완료): 자동 넘김, 뜻·음 가리기. 500자의 만들어진 이야기와 그림, 부수, 비슷한 한자.

## 공통 규칙 (모든 단계에서 지킨다)

- HTML, CSS, 순수 자바스크립트만 사용. 외부 라이브러리, 서버, 로그인 없음. 예외는 첫 화면 아래의 이모지 반응과 방문자 수뿐이다(주인의 Firebase에 숫자만 모은다)
- index.html을 더블클릭하면 바로 실행 (file://에서 막히는 ES 모듈과 fetch 사용 금지)
- 데이터, 게임 로직, 화면 코드를 파일로 분리
- 급수별 설정(이름, 포함 범위)은 한곳에서 관리해 나중에 다른 급수도 추가할 수 있게 하기
- 급수의 범위는 그 급수에서 새로 추가된 한자만이다. 이전 급수의 한자는 퀴즈와 카드에 나오지 않는다 (8급 50자, 7급Ⅱ 50자, 7급 50자, 6급Ⅱ 75자, 6급 75자, 5급Ⅱ 100자, 5급 100자)
- 문제와 오답 보기는 반드시 선택한 급수 범위 안에서만 뽑기
- 화면 문구는 초등 저학년이 읽을 수 있는 쉬운 한국어
- 너비 360px 휴대폰부터 PC까지 가로 스크롤 없이 표시
- 문제 한자 96px 이상, 보기 한자 40px 이상, 보기 버튼 높이 56px 이상
- 숫자 키 1~4로도 보기 선택 가능
- 정답과 오답은 색과 함께 ○, ×와 글자로도 구분

## 한자 데이터 규칙

- 한자 모양은 받은 그대로 쓴다. 敎→教, 靑→青, 淸→清처럼 바꾸지 않는다.
- 뜻음이 여럿인 한자는 대표 하나만 게임에 쓰고, 다른 뜻음은 `other`에 적는다.
- 뜻음 전체("봄 춘")는 500자 안에서 겹치면 안 된다. 겹치면 정답이 둘이 된다.
- `tests/expected.js`는 사용자가 준 원본 목록이다. 데이터에 맞춰 고치지 않는다. 단, 5급Ⅱ와 5급 목록은 사용자가 준 것이 아니라 인터넷 자료 두 곳을 대조해 만든 것이다.

## 구조

일반 `<script>`를 levels → hanja → sentences → game → data-manager → ranking → sound → voice → character → title-art → effects → page-turn → buddy → radicals → card-info → card-pictures → cards → card-screen → screen → counter → counter-screen 순서로 불러오고, 모두 전역 객체 `HanjaQuiz` 하나에 붙인다.

- `js/levels.js`: 급수 설정. `includes`에 적은 묶음이 `hanja.js`의 `level` 값과 이어져 출제 범위가 된다.
- `js/hanja.js`: 한자 500자.
- `js/sentences.js`: 유형 C의 예문 500개와, 소리가 대표 음과 다른 낱말의 예외 목록 `SOUND_EXCEPTIONS`.
- `js/game.js`: 문제 만들기와 채점. DOM을 쓰지 않아야 명령줄 검사가 돌아간다. 정답과 오답은 모두 `getPool(levelId)`에서만 뽑는다. 문제 유형과 개수는 `RULES`에 있다.
- `js/data-manager.js`: `createStore`(막히거나 깨진 localStorage를 안전하게 다룸)와 `LocalDataManager`(결과 자동 저장, 최근 100개, 급수·유형·주제별 통계). DOM을 쓰지 않는다.
- `js/ranking.js`: 급수별 순위의 정렬, 별명 검사, 저장. 여기도 DOM을 쓰지 않는다.
- `js/sound.js`: 효과음. 소리 파일 없이 Web Audio로 만들고, 켜고 끈 상태를 `hanja-quiz:sound`에 저장한다. DOM을 쓰지 않는다.
- `js/voice.js`: 카드의 뜻·음 읽어주기. `voice/글자번호(16진수).mp3`를 재생한다. 음원이 없으면 조용히 지나간다. DOM을 쓰지 않는다.
- `js/character.js`: 캐릭터 먹방울. HTML에 `data-ink="표정"`을 적은 칸에 그림을 넣고, `set(칸, 표정)`으로 바꾼다. 표정은 base, happy, sorry, think. `favicon.svg`도 같은 얼굴이다.
- `js/title-art.js`: 첫 화면의 둥근 漢字. 획순대로 쓰는 움직임.
- `js/effects.js`: 채점 동그라미, 한자 획 조각, 점수 세기, 합격 도장. 글자와 색은 `screen.js`가 먼저 바꾸므로 움직임이 없어도 게임은 된다.
- `js/page-turn.js`: 카드의 종이 넘김. 이미 바뀐 카드 위에 사본을 잠깐 겹쳐 움직인다.
- `js/buddy.js`: 카드 옆 먹방울의 뜀, 말풍선.
- `js/radicals.js`: 부수의 이름, 쉬운 뜻, 바뀐 모양.
- `js/card-info.js`: 카드 설명 `CARD_INFO`(부수, 비슷한 한자, 종류, 이야기). 항목의 뜻은 파일 맨 위에 있다.
- `js/card-pictures.js`: 모양을 본뜬 글자와 위치나 수를 표시한 글자의 SVG 그림.
- `js/cards.js`: 카드 목록(`getCards`), 자동 넘김(`createCardPlayer`), 설정 저장(`createCardSettings`). DOM을 쓰지 않고, 시계를 밖에서 받아 검사에서 가짜 시계를 쓴다.
- `js/card-screen.js`: 카드 화면 안쪽의 표시와 입력. `open(급수id)`와 `close()`만 밖에 내놓는다.
- `js/counter.js`: 이모지 반응과 방문자 수. Firebase Realtime Database에 REST로 숫자만 더한다. 주소는 `COUNTER_URL`이고, 비었거나 읽지 못해도 페이지는 그대로 된다. https로 연 사이트에서만 센다. DOM을 쓰지 않는다. 반응을 바꾸면 `firebase-rules.json`도 고쳐 콘솔에서 다시 게시한다.
- `js/counter-screen.js`: 그 버튼과 숫자 표시.
- `js/screen.js`: 시작, 문제, 결과, 순위, 내 기록, 한자카드 화면의 전환과 입력, 정답 후 자동 넘김.

## 문제와 예문 규칙

- 한 판은 A(뜻음→한자) 7개, B(한자→뜻음) 7개, C(문장 속 한자) 6개.
- A, B의 오답은 모양 → 주제 → 무작위, C의 오답은 음 → 모양 → 무작위 순으로 채운다. 모자라도 급수 범위를 넓히지 않는다.
- 급수 범위가 바뀌어도 괜찮도록, 500자의 같은 소리 한자를 모두 넣어 봐도 정답이 하나여야 한다. 검사로는 못 찾으니 국어사전과 대조한다.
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

## 한자카드 규칙

- 카드는 `getPool(levelId)`의 순서 그대로 나온다. 비슷한 한자는 500자 전체에서 최대 3개를 급수와 함께 보여준다.
- 타이머는 `createCardPlayer` 안에 하나뿐이다. 새로 걸기 전에 `stopTimer()`로 지운다. 다른 곳에서 카드용 타이머를 만들지 않는다.
- 옮기거나 넘김 시간을 바꾸면 그 카드의 시간을 처음부터 센다. 일시정지 중에는 옮겨도 재생하지 않는다. 일시정지를 풀면 남은 시간부터 이어 센다.
- 슬라이더는 카드를 고르는 것이다. 끄는 동안에는 번호와 한자만 바꾸고 손을 떼면 `goTo()`로 한 번만 넘긴다. 넘김 시간은 2~10초를 `select`로 고른다.
- 종이 넘김은 가장 짧은 자동 넘김(2초)보다 짧아야 하고(지금 0.56초), 겹친 사본은 하나뿐이다. 새로 넘기거나 가리기를 바꾸거나 나가면 `pageTurn.clear()`로 바로 치운다.
- 10장 응원과 마지막 축하는 처음 그곳까지 갔을 때 한 번만 한다. 처음부터 다시 보면 새로 센다.
- 카드 화면을 나가면 `showScreen`이 `close()`를 불러 멈춘다. 다른 탭으로 가면 일시정지하고, 돌아와도 저절로 재생하지 않는다.
- 뜻·음을 가린 동안에는 답과 설명을 CSS로 숨기지 말고 DOM에 넣지 않는다. 화면 읽기 프로그램은 한자를 음으로 읽으므로 큰 한자에도 `aria-hidden`을 붙인다.
- 설명이 길어도 한자와 버튼이 움직이지 않게, 설명 칸(`#card-info`) 안에서만 스크롤한다.
- 설명은 만들어진 이야기, 부수, 비슷한 한자 순으로 보여준다.
- 부수는 자전을 따른다. 눈에 띄는 부분을 짐작으로 부수라고 하지 않는다.
- 학설이 갈리면 종류를 `unsure`(여러 설명이 있어요)로 둔다. 하나를 골랐어도 다른 설명이 있으면 `check`에 적는다. card-check.md에 "확인 필요"로 모인다.
- 외우기 쉽게 지어낸 이야기는 `story`에 쓰지 않고 `memory`에 적는다.
- 카드의 비슷한 한자는 `card-info.js`에서 고른다. `hanja.js`의 `similar`는 퀴즈 오답용이라 카드에 맞춰 고치지 않는다.
- 넘김 시간, 가리기, 읽어주기, 무한반복은 `hanja-quiz:cards`에 저장한다. 하나라도 잘못된 값이면 5초에 읽어주기만 켜고 시작한다.
- 무한반복이면 마지막 카드 다음에 "모두 봤어요!" 없이 첫 카드로 간다. 새 바퀴의 응원은 처음부터 다시 센다.
- 가린 동안에는 뜻·음을 읽지 않고, "눌러서 보기"를 누르면 읽는다. 스피커 버튼을 끄면 읽어주기도 멈춘다.
- 큰 한자는 PC 200px 이상, 휴대폰 140px 이상. 너비 768px 미만이면 설명이 한자 아래로 간다.

## 명령

빌드와 설치는 없다. Node 없이 macOS에 들어 있는 `jsc`를 쓰며, 프로젝트 폴더에서 실행한다. 데이터와 급수를 추가하는 순서는 README.md에 있다.

```bash
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc

# 전체 검사 (브라우저에서는 tests/check.html 열기)
$JSC tests/run.js

# js/hanja.js나 js/sentences.js를 고친 뒤 검토용 표 다시 만들기
$JSC tools/make-hanja-check.js > hanja-check.md
$JSC tools/make-sentence-check.js > sentence-check.md
# js/card-info.js나 js/radicals.js를 고친 뒤
$JSC tools/make-card-check.js > card-check.md

# js/hanja.js의 뜻음을 고치면 목소리도 다시 만든다. 글(급수 번호 0~6)을 클로바더빙 "하준"으로 읽힌 뒤 한자마다 자른다
$JSC tools/make-voice-text.js -- 0 > "클로바더빙글/1-8급.txt"
python3 tools/split-voice.py

# 한자 번호 1~50번의 난이도와 정답 위치 분포 조사 (/quiz-range 명령어가 쓴다)
$JSC tools/quiz-range.js -- 1 50
```
