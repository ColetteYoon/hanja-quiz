"""급수별 음원을 한자마다 잘라 voice/글자번호.mp3로 만든다. ffmpeg와 numpy가 필요하다.

클로바더빙글 폴더의 "1-8급.txt"와 "1-8급.mp3"처럼 이름이 같은 글과 음원을 짝지어 쓴다.
실행: python3 tools/split-voice.py
"""
import glob
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

RATE = 24000
FRAME = RATE // 100  # 0.01초
QUIET_DB = -45
GAP = 40  # 0.4초 넘게 조용하면 다음 한자다. 낱말 안에서는 0.21초까지 쉰다.
LEAD = 0.35  # 책장 소리가 지나갈 만큼 앞에 넣는 조용한 시간(초). js/voice.js 참고

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
entries = re.findall(r'char: "(.)", meaning: "([^"]+)", sound: "([^"]+)"', open("js/hanja.js", encoding="utf8").read())
chars = {f"{meaning} {sound}.": char for char, meaning, sound in entries}


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16)


def split(sound):
    count = len(sound) // FRAME
    frames = sound[:count * FRAME].reshape(count, FRAME) / 32768
    loud = np.flatnonzero(20 * np.log10(np.sqrt((frames ** 2).mean(1)) + 1e-6) > QUIET_DB)
    cuts = np.flatnonzero(np.diff(loud) > GAP)
    return list(zip(loud[np.r_[0, cuts + 1]], loud[np.r_[cuts, len(loud) - 1]] + 1))


def save(job):
    char, clip = job
    clip = np.concatenate([np.zeros(int(RATE * LEAD), np.int16), clip])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                    "-b:a", "48k", "-map_metadata", "-1", f"voice/{ord(char):x}.mp3"], input=clip.tobytes(), check=True)


jobs = []
for text in sorted(glob.glob("클로바더빙글/*.txt")):
    words = open(text, encoding="utf8").read().split("\n")[:-1]
    sound = load(text[:-3] + "mp3")
    parts = split(sound)
    if len(parts) != len(words):
        sys.exit(f"{text}: 한자는 {len(words)}개인데 음원은 {len(parts)}개로 나뉘어요.")
    # 글자 수가 많은 낱말일수록 길게 읽어야 한다. 한 칸 밀렸으면 이 값이 뚝 떨어진다.
    length = np.array([end - start for start, end in parts])
    letters = np.array([len(word.replace(" ", "")) - 1 for word in words])
    fit = [np.corrcoef(length, np.roll(letters, shift))[0, 1] for shift in (-1, 0, 1)]
    print(text, len(parts), "글자 수와 길이가 맞는 정도 (한 칸 앞, 그대로, 한 칸 뒤):", [round(float(v), 2) for v in fit])
    if fit[1] != max(fit):
        sys.exit(text + ": 순서가 밀린 것 같아요.")
    for word, (start, end) in zip(words, parts):
        jobs.append((chars[word], sound[max(0, start - 4) * FRAME:(end + 12) * FRAME]))

os.makedirs("voice", exist_ok=True)
with ThreadPoolExecutor(6) as pool:
    list(pool.map(save, jobs))
print(len(jobs), "개를 만들었어요.")
