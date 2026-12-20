"""燈下的拍子, an upright piano waltz for the ship's twelve companions.
Twelve variations on a rising third. Every arrival lands on the real cut.
Use the existing VSCO 2 CE upright samples (Sam Gossner, Versilian Studios).
"""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "marina-soft"))
from upright import rate, note

log = json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
length = log["seconds"]
frames = int(np.ceil(rate * length))
score = np.zeros((frames, 2))
rng = np.random.default_rng(591)
# Each pair is a bass shape and a six-eighth-note right hand line. The rests
# after the creature appears leave space for wings, metal and water.
left = {
    "d": (50,57,65), "g": (43,50,58), "b": (46,53,62), "e": (40,47,55),
    "a": (45,52,60), "A": (45,52,61), "s": (45,52,62), "B": (47,54,62),
    "D": (50,57,66), "F": (42,49,57), "G": (43,50,59), "C": (48,55,64),
    "f": (41,48,57), "i": (38,45,52)
}
leaves = [
 [("d",[65,0,69,0,74,0]),("s",[76,0,74,69,0,0]),("G",[71,0,0,74,0,69]),("D",[66,0,0,62,0,0])],
 [("B",[66,0,69,0,74,0]),("F",[73,0,69,0,64,0]),("G",[62,0,67,69,71,0]),("s",[69,0,0,64,0,0])],
 [("e",[67,0,71,0,76,0]),("A",[73,0,0,69,0,64]),("D",[66,0,69,74,0,0]),("F",[73,0,69,66,0,0])],
 [("G",[67,0,71,74,0,0]),("b",[70,0,0,65,0,0]),("D",[66,0,0,69,0,66]),("s",[64,0,0,0,62,0])],
 [("A",[64,0,0,0,69,0]),("B",[74,0,0,71,0,0]),("A",[73,0,0,0,0,0]),("D",[69,0,0,66,0,0])],
 [("G",[62,0,67,0,71,0]),("e",[67,0,64,0,59,0]),("B",[62,0,66,0,71,0]),("A",[69,0,0,64,0,61])],
 [("D",[66,0,69,0,74,0]),("B",[78,0,0,76,0,74]),("G",[71,0,0,74,0,69]),("A",[64,0,0,0,61,0])],
 [("d",[65,0,69,0,74,0]),("g",[70,0,0,67,0,62]),("C",[64,0,67,72,0,0]),("f",[69,0,0,65,0,0])],
 [("b",[65,0,70,0,74,0]),("g",[70,0,0,67,0,0]),("d",[69,0,74,0,77,0]),("a",[76,0,0,72,69,0])],
 [("b",[70,0,74,0,77,0]),("A",[76,0,73,0,69,0]),("d",[65,0,69,74,0,0]),("g",[70,0,67,0,62,0])],
 [("f",[65,0,69,72,0,0]),("b",[74,0,70,65,0,0]),("g",[67,0,70,74,0,70]),("A",[69,0,0,64,61,0])],
 [("d",[65,0,69,0,74,0]),("s",[76,0,74,69,0,0]),("G",[71,0,0,74,0,69]),("D",[66,0,0,62,0,0])]
]
def piano(at, pitch, level, hold):
    offset = round(at*rate)
    pcm = note(pitch)[:min(frames-offset, round((hold+1.45)*rate))]
    t = np.arange(len(pcm))/rate
    env = np.minimum(t/.004, 1)*np.exp(-4.76*np.maximum(t-hold,0))
    pan = np.clip((pitch-59)*.006,-.135,.135)
    score[offset:offset+len(pcm)] += pcm * (level*env*rng.uniform(.965,1.03))[:,None] * [1-pan,1+pan]

for i, bars in enumerate(leaves):
    chapter = log["times"][3*i:3*i+3]
    a,b,c = [v["at"] for v in chapter]
    end = log["times"][3*i+3]["at"] if i<11 else length-.94
    marks = [a,b,c,c+(end-c)*.5,end]
    for j,(harmony,melody) in enumerate(bars):
        at = marks[j]
        beat = (marks[j+1]-at)/6
        assert .31 < beat < .7, (i,j,beat)
        change = [1.0,.87,1.04,.87][j]
        if i==4 and j>=2: change *= .8
        if i==11 and j==3: change *= .9
        hold = beat*(6.86 if i==11 and j==3 else 5.55)
        for k,f in enumerate(left[harmony]):
            delay = [.011,1.92*beat,2.04*beat][k]+rng.uniform(.011,.028)
            piano(at+delay, f, change*[.32,.164,.151][k], hold-delay)
        if j!=1 and i not in [3,4,11]:
            piano(at+beat*4.09,left[harmony][1],change*.112,beat*1.7)
        for k,f in enumerate(melody):
            if not f: continue
            following = next((l for l in range(k+1,6) if melody[l]),6)
            delay = beat*k + rng.uniform(.054,.077)
            level = [.47,.27,.338,.393,.30,.24][k]
            duration = beat*(following-k)*.98 + (.5 if i==11 and j==3 else .08)
            piano(at+delay, f, change*level, duration)
# The clear first transients stay in front of a short wood-room response.
t = np.arange(int(rate*2.45))/rate
for ch in range(2):
    room = rng.normal(size=len(t))*np.exp(-2.31*t)*(t>.038)
    score[:,ch] += .235*fftconvolve(score[:,ch],room/np.linalg.norm(room))[:frames]
score = sosfilt(butter(2,[52,7440],btype="bandpass",fs=rate,output="sos"),score,axis=0)
score *= .73 / np.max(np.abs(score))
score *= np.clip((frames-np.arange(frames))/(rate*1.49),0,1)[:,None]**1.62
wavfile.write(sys.argv[2], rate, (32767*score).astype(np.int16))
