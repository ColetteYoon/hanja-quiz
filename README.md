# 한자 퀴즈

초등학생이 한국어문회 8급, 7급, 6급 한자를 익히는 4지선다 퀴즈입니다. 인터넷이나 설치가 필요 없습니다.

## 실행하기

`index.html`을 더블클릭하면 바로 열립니다. 다른 기기로 옮길 때는 폴더 전체(`index.html`, `style.css`, `js`)를 함께 옮기세요.

- 한 판은 20문제입니다. 뜻음 보고 한자 고르기 7개, 한자 보고 뜻음 고르기 7개, 문장 속 한자 고르기 6개가 섞여 나옵니다.
- 화면을 누르거나 숫자 키 1~4로 답을 고릅니다.
- 끝까지 푼 판은 자동으로 저장됩니다. 순위에는 전체, 이번 주(월요일부터), 오늘 가운데 하나라도 10위 안에 들 때 별명을 남길 수 있습니다.
- 기록은 그 기기의 그 브라우저에만 남습니다. 브라우저의 사이트 데이터를 지우면 함께 사라집니다.

## 검사하기

`tests/check.html`을 더블클릭하면 모든 검사를 하고 결과를 보여줍니다. 실제 순위와 기록은 건드리지 않습니다. 데이터를 고친 뒤에는 꼭 열어서 네 묶음이 모두 "모두 통과"인지 확인하세요.

Mac에서는 터미널로도 할 수 있습니다. 프로젝트 폴더에서 실행하세요.

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/run.js
```

## 뜻음이나 예문 고치기

뜻음은 `js/hanja.js`, 예문은 `js/sentences.js`에서 고칩니다. 예문 한 줄은 이렇게 생겼습니다.

```js
{ char: "東", text: "여름에 가족과 함께 동해로 놀러 갔다.", position: 11, word: "동해", hanja: "東海" },
```

| 항목 | 뜻 |
| --- | --- |
| `char` | 정답 한자 |
| `text` | 문장. 15~32자, 마침표로 끝나는 한 문장 |
| `position` | 강조할 글자의 자리. 맨 앞 글자가 0이고 빈칸도 셉니다 |
| `word`, `hanja` | 낱말과 그 낱말 전체의 한자. 글자 수가 같아야 합니다 |
| `unsure` | (선택) 더 살펴볼 까닭. 게임에는 나오지 않고 검토표에만 나옵니다 |

예문을 쓸 때는 다음을 지켜 주세요.

- 국어사전에서 그 한자를 쓰는 낱말인지 확인합니다.
- 같은 소리의 다른 한자를 넣어도 말이 되는 문장은 쓰지 않습니다. 검사로는 찾을 수 없으니 사람이 확인해야 합니다.
- 女(녀)를 "여자"로 읽는 것처럼 소리가 다르면 `js/sentences.js` 아래쪽의 `SOUND_EXCEPTIONS`에도 적습니다. 원래 음에서 바뀐 것은 `kind: "changed"`, 樂(락/악)처럼 음이 여럿인 것은 `kind: "other"`와 `other: "노래 악"`을 씁니다.

고친 뒤에는 검토용 표를 다시 만듭니다.

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/make-hanja-check.js > hanja-check.md
```

```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tools/make-sentence-check.js > sentence-check.md
```

## 한자 추가하기

1. `js/hanja.js`의 알맞은 묶음에 한 줄을 추가합니다. 뜻음 전체("봄 춘")가 다른 한자와 겹치면 안 됩니다.
2. `similar`에는 목록에 있는 한자만 적고, 상대 한자의 `similar`에도 서로 적습니다.
3. `js/sentences.js`의 같은 순서 자리에 예문을 하나 추가합니다.
4. `tests/expected.js`의 그 묶음에 한자를 넣고, `tests/check.js`의 묶음별 글자 수(`sizes`)와 전체 글자 수(300)를 고칩니다.
5. 검사를 실행하고 검토용 표를 다시 만듭니다.

## 급수 추가하기

예를 들어 5급을 추가하려면 이렇게 합니다.

1. 위의 "한자 추가하기"대로 새 묶음의 한자와 예문을 넣습니다. 한자의 `level`은 `"5급"`으로 적습니다.
2. `js/levels.js`에 한 줄을 추가합니다. 범위가 좁은 급수부터 적습니다.

   ```js
   { id: "5", name: "5급", includes: ["8급", "7급Ⅱ", "7급", "6급Ⅱ", "6급", "5급"] },
   ```

3. `tests/expected.js`의 `EXPECTED`에 `"5급"` 글자 목록을, `EXPECTED_RANGE`에 `"5"`의 묶음 목록을 추가합니다.
4. 검사를 실행합니다. 급수 버튼과 순위 탭은 자동으로 생깁니다.
5. 급수가 넓어지면 낮은 급수 예문에도 새 한자가 보기로 나옵니다. 정답이 여전히 하나인지 예문을 다시 살펴보세요.
