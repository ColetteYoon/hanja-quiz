// 카드의 뜻과 음을 읽어 주는 목소리. voice 폴더에 한자마다 음원이 하나씩 있다. 화면(DOM)은 여기서 다루지 않는다.
// 음원 앞에는 책장 소리가 지나갈 만큼의 조용한 시간이 들어 있어서, 여기서는 타이머를 쓰지 않는다.
window.HanjaQuiz = window.HanjaQuiz || {};

// 예: 校 → voice/6821.mp3. 한글이나 한자 이름은 기기마다 다르게 저장될 수 있어 글자 번호를 쓴다.
HanjaQuiz.voiceFile = (char) => "voice/" + char.codePointAt(0).toString(16) + ".mp3";

// 음원이 없거나 소리를 낼 수 없어도 카드는 멈추지 않는다.
HanjaQuiz.createVoice = function (AudioClass) {
  let audio = null; // 하나만 쓴다. 휴대폰은 처음 누를 때 허락받은 것만 계속 소리를 낼 수 있다.

  function stop() {
    if (audio) audio.pause();
  }

  function read(char) {
    if (!AudioClass) return;
    try {
      stop();
      if (!audio) audio = new AudioClass();
      audio.src = HanjaQuiz.voiceFile(char);
      Promise.resolve(audio.play()).catch(() => {});
    } catch (error) {
      // 소리 없이 계속한다.
    }
  }

  return { read, stop };
};

HanjaQuiz.voice = HanjaQuiz.createVoice(window.Audio);
