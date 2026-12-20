"""Two short, continuous piano arrangements for the edited previews only.
The complete playthrough keeps its original in-game audio.
Use our VSCO 2 CE upright samples, Sam Gossner / Versilian Studios (CC0).
Usage from app: python tools/marina-soft/lantern-score.py structure.json out.wav
"""
from pathlib import Path
import json
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
from upright import rate, note

sections=json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
seconds=sections[-1][1]
frames=int(np.ceil(rate*seconds))
mix=np.zeros((frames,2))
rng=np.random.default_rng(134)
# The high A appears at the quay, then descends through the three sickrooms.
# Under the door to the cavern the same figure changes to its parallel minor.
harmony={
 'D':(50,57,66), 'A':(45,52,61), 'B':(47,54,62), 'G':(43,50,59),
 'E':(40,47,55), 'F':(42,49,57), 'S':(45,52,62), 'I':(50,57,64),
 'm':(50,57,65), 'b':(46,53,62), 'g':(43,50,58), 'c':(48,55,64),
 'f':(41,48,57), 'd':(38,45,53), 'e':(40,46,55)
}
# Piano voices in flexible six-beat bars. Zeros indicate space to sustain
# the previous note. The pickup on weak beats recurs at each landfall.
music={
 'first':[
  ('I',[69,0,0,74,0,76]),('A',[73,0,0,69,0,64]),('B',[66,0,69,0,71,0]),
  ('G',[74,0,0,71,69,66]),('E',[67,0,71,0,0,69]),('S',[64,0,0,0,62,61]),
  ('D',[62,0,0,69,0,0])],
 'lin':[
  ('D',[66,0,0,0,69,0]),('F',[64,0,0,61,0,0]),('G',[62,0,0,0,0,0]),
  ('B',[66,0,69,0,0,0]),('A',[64,0,0,61,0,64]),('G',[62,0,0,59,0,0]),
  ('E',[66,0,0,64,0,0]),('A',[64,0,0,69,0,0]),('I',[62,0,0,0,0,0])],
 'cloud':[
  ('B',[74,0,73,0,69,0]),('F',[64,0,0,0,0,0]),('G',[62,0,0,0,0,0]),
  ('S',[69,0,0,64,0,0])],
 'rain':[
  ('G',[71,0,69,67,0,0]),('B',[66,0,0,0,0,0]),('E',[64,0,0,67,0,0]),
  ('S',[69,0,0,0,0,0]),('b',[65,0,0,69,0,0]),('g',[62,0,0,58,0,0]),
  ('A',[61,0,0,0,0,0])],
 'storm':[
  ('d',[69,0,74,77,0,76]),('b',[74,0,69,65,0,0]),('g',[67,0,70,74,0,70]),
  ('A',[69,0,67,64,0,61]),('m',[62,0,69,76,0,74]),('c',[72,0,67,64,0,0]),
  ('b',[69,0,74,77,0,76]),('g',[74,0,70,67,0,0]),('A',[64,0,61,57,0,0])],
 'dawn':[
  ('b',[65,0,69,74,0,0]),('c',[72,0,67,64,0,0]),('D',[66,0,69,74,0,0]),
  ('G',[71,0,0,69,0,0]),('I',[62,0,0,0,0,0]),('D',[69,0,0,0,0,0])]
}
shores=[
 [('D',[69,0,74,76,0,74]),('A',[73,0,0,69,0,64]),('G',[62,0,0,0,0,0])],
 [('B',[66,0,0,69,0,71]),('F',[73,0,76,0,73,0]),('G',[74,0,0,71,0,0])],
 [('E',[67,0,0,71,69,0]),('A',[64,0,0,0,61,64]),('D',[62,0,0,69,0,0])],
 [('B',[66,0,74,0,0,71]),('G',[67,0,69,71,0,0]),('A',[69,0,0,64,0,0])],
 [('D',[76,0,74,69,0,0]),('B',[74,0,0,71,0,0]),('G',[66,0,0,62,0,0])],
 [('E',[64,0,0,67,69,0]),('F',[69,0,0,73,0,76]),('B',[74,0,0,0,71,0])],
 [('G',[62,0,67,71,0,0]),('D',[69,0,0,66,0,64]),('S',[62,0,0,0,0,0])],
 [('m',[65,0,69,74,0,72]),('b',[69,0,0,65,0,62]),('g',[67,0,0,0,0,0])],
 [('f',[69,0,0,0,72,0]),('c',[67,0,64,67,0,0]),('m',[69,0,0,62,0,0])],
 [('g',[67,0,70,74,0,0]),('b',[77,0,76,74,0,0]),('A',[73,0,0,69,0,0])],
 [('m',[74,0,0,69,0,65]),('g',[67,0,70,74,0,0]),('b',[69,0,0,65,0,0])],
 [('b',[65,0,69,74,0,0]),('c',[72,0,67,0,64,0]),('D',[66,0,69,0,74,0]),('D',[62,0,0,0,0,0])]
]
def key(at,pitch,level,hold):
    i=int(rate*at)
    if i>=frames:return
    pcm=note(pitch)[:min(frames-i,round((hold+1.12)*rate))]
    t=np.arange(len(pcm))/rate
    envelope=np.exp(-6.7*np.maximum(0,t-hold))*np.minimum(t/.0035,1)
    mix[i:i+len(pcm)]+=pcm*(level*envelope*rng.uniform(.96,1.025))[:,None]
start=0
for tag,end in sections:
    bars=music[tag] if isinstance(tag,str) else shores[tag]
    tail=1.32 if end==seconds else 0
    step=(end-start-tail)/(len(bars)*6)
    assert .30<step<.88,(tag,step)
    loud={'storm':1.06,'lin':.68,'cloud':.83,'rain':.81,'dawn':.86}.get(tag,.93)
    for k,(chord,melody) in enumerate(bars):
        notes=harmony[chord]
        at=start+step*6*k
        last=(k==len(bars)-1 and end==seconds)
        sustain=6*step*(.92 if not last else 1.17)
        for j in range(6 if tag=='storm' else 3):
            hit=step*j+rng.uniform(.024,.052)
            key(at+hit,notes[[0,1,2,1,2,1][j]],loud*[.35,.175,.19,.142,.146,.12][j],sustain-hit)
        for j,n in enumerate(melody):
            if not n:continue
            until=next((l for l in range(j+1,6) if melody[l]),6)
            key(at+step*j+rng.uniform(.055,.091),n,loud*[.55,.25,.35,.41,.31,.29][j],
                step*(until-j)*.96+(.45 if last else .109))
    start=end
t=np.arange(int(2.6*rate))/rate
for j in [0,1]:
    ir=rng.normal(size=len(t))*np.exp(-t*2.32)*(t>.037)
    mix[:,j]+=.24*fftconvolve(mix[:,j],ir/np.linalg.norm(ir))[:frames]
mix=sosfilt(butter(2,[53,7240],btype='bandpass',fs=rate,output='sos'),mix,axis=0)
mix*=.74/np.max(np.abs(mix))
mix*=np.clip((frames-np.arange(frames))/(rate*1.36),0,1)[:,None]**1.65
wavfile.write(sys.argv[2],rate,(32767*mix).astype(np.int16))
