---
description: 뜻이나 음이 둘 이상인 한자를 찾아 목록으로 보여준다
argument-hint: "[8급 | 7급Ⅱ | 7급 | 6급Ⅱ | 6급 | 5급Ⅱ | 5급] (비우면 전체)"
---

퀴즈 한자 중에서 뜻음이 둘 이상인 한자를 찾아 한국어 목록으로 보여줘. 보여주기만 하고 파일은 고치지 마.

찾을 급수: $ARGUMENTS (비어 있으면 500자 전체)

1. 프로젝트 폴더에서 아래 명령을 실행해. `js/hanja.js`에서 다른 뜻음(`other`)이 적힌 한자만 뽑아 준다.

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -e 'globalThis.window = globalThis; load("js/hanja.js"); HanjaQuiz.HANJA.forEach((h, i) => { if (h.other) print([i + 1, h.char, h.meaning + " " + h.sound, h.other, h.level].join(" | ")); });'
```

2. 급수를 받았으면 `js/levels.js`의 `includes`에 들어 있는 묶음만 남겨. 급수마다 새로 추가된 한자만 들어 있다. 예를 들어 7급은 7급 묶음 50자뿐이다. 없는 급수면 쓸 수 있는 급수를 알려주고 멈춰.

3. 두 표로 나누고 개수를 함께 적어. 열은 번호, 한자, 대표 뜻음(게임에 나옴), 다른 뜻음, 처음 나오는 급수.
   - 음이 달라지는 한자 (예: 金 쇠 금 / 성 김)
   - 음은 같고 뜻만 여럿인 한자 (예: 長 긴 장 / 어른 장)

4. `js/hanja.js`에서 같은 범위의 나머지 한자도 읽어 보고, 널리 쓰는 다른 뜻음이 있는데 `other`가 빠진 한자가 있으면 "빠진 것 같은 한자"로 따로 보여줘. 데이터에 있는 내용이 아니라 네가 아는 내용이니, 공식 배정표와 대조가 필요하다고 밝혀. 확실하지 않은 것은 넣지 말고, 없으면 없다고 해.
