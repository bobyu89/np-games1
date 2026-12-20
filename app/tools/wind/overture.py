"""A single piano performance for the short film, using the expedition's
opening notes over seven connected phrases. Only the edited reel uses it.
Original VSCO 2 CE upright samples, Sam Gossner / Versilian Studios (CC0).
"""
import sys, json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
sys.path.insert(0,str(Path('tools/marina-soft').resolve()))
from upright import rate,note

sections=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
duration=sections[-1][1]
frames=round(rate*duration)
piano=np.zeros((frames,2))
rng=np.random.default_rng(726)
roots={
 'G':(43,50,59),'C':(48,55,64),'c':(36,43,52),'b':(47,54,62),
 'e':(40,47,55),'a':(45,52,60),'D':(38,45,54),'s':(50,57,64),
 'B':(47,54,63),'F':(42,50,57),'g':(43,50,57),'d':(50,57,66)
}
# The suspended fourth remains unanswered at the bridge. On the return,
# the bell's D sits under the five notes first heard on the open water.
book={
 'wake':[
 ('G',[0,0,67,71,0,69]),('F',[66,0,62,0,0,0]),
 ('e',[64,0,67,71,74,0]),('C',[72,0,71,67,0,64]),('a',[69,0,0,64,0,67]),
 ('s',[64,0,62,0,66,0]),('G',[67,0,0,0,0,0])],
 'captain':[
 ('b',[66,0,62,0,0,0]),('e',[64,0,0,67,0,66]),('C',[64,0,0,60,0,0]),
 ('G',[62,0,0,59,0,62]),('a',[64,0,0,0,0,60]),('D',[62,0,0,64,62,0]),
 ('G',[59,0,0,0,62,0]),('c',[64,0,0,67,0,0]),('b',[66,0,0,62,0,0]),
 ('a',[60,0,0,64,0,0]),('s',[62,0,0,0,0,0])],
 'barley':[
 ('G',[67,64,0,67,0,71]),('C',[76,0,74,72,0,0]),
 ('a',[69,0,72,76,0,74]),('e',[71,0,0,64,0,0]),
 ('D',[66,0,69,74,0,76]),('b',[74,0,71,0,69,0]),('C',[67,0,0,0,0,0])],
 'bridge':[
 ('e',[71,0,0,0,0,67]),('b',[66,0,0,62,0,0]),('C',[64,0,67,0,0,0]),
 ('a',[69,0,0,71,0,0]),('s',[69,0,0,64,0,0]),('b',[66,0,0,0,62,0]),('B',[63,0,0,0,0,0])],
 'gate':[
 ('e',[64,0,0,0,0,66]),('c',[67,0,71,0,0,72]),('a',[76,0,74,0,0,72]),
 ('B',[75,0,71,0,0,66]),('e',[67,0,71,74,0,0]),('D',[69,0,74,0,0,0]),
 ('c',[67,0,0,0,64,67]),('a',[69,67,0,64,0,60]),('B',[63,0,0,0,0,0])],
 'bellows':[
 ('e',[64,0,0,71,0,0]),('C',[76,0,74,0,0,67]),
 ('a',[69,0,72,0,0,64]),('B',[66,0,63,59,0,0]),
 ('e',[64,0,0,0,0,62]),('g',[59,0,0,62,0,0]),('s',[64,0,0,62,0,0])],
 'sunset':[
 ('G',[67,0,71,74,0,0]),('C',[76,0,74,72,0,0]),('G',[71,0,69,67,0,62]),
 ('d',[66,0,0,69,0,0]),('G',[67,0,0,0,0,0])]
}

def strike(at,pitch,volume,hold):
 i=round(at*rate)
 if i>=frames:return
 pcm=note(pitch)[:min(frames-i,round((hold+1.05)*rate))]
 t=np.arange(len(pcm))/rate
 env=np.exp(-8.3*np.maximum(0,t-hold))*np.minimum(t/.0031,1.)
 pan=(pitch-60)*.0032
 piano[i:i+len(pcm)]+=pcm*(volume*env*rng.uniform(.925,1.021))[:,None]*np.array([1-pan,1+pan])

start=0
for tag,end in sections:
 bars=book[tag]
 tail=1.04 if tag=='sunset' else 0
 dt=(end-start-tail)/len(bars)/6
 assert .239<dt<.63, (tag,dt)
 # Small bar-to-bar variation, with the last beat arriving on the cut.
 weights=1+.036*np.sin(np.arange(len(bars))*2.76)
 weights[-1]+=.126
 weights*=len(bars)/sum(weights)
 level={'wake':.85,'captain':.62,'barley':.80,'bridge':.73,'gate':.9,'bellows':.88,'sunset':.85}[tag]
 a=start
 for i,((root,melody),w) in enumerate(zip(bars,weights)):
  left=roots[root]
  step=dt*w
  quiet=i==len(bars)-1
  last=tag=='sunset' and quiet
  for j in range(3 if quiet or tag not in ('bellows','gate','barley') else 5):
   delay=step*j+rng.uniform(.021,.045)
   strike(a+delay,left[[0,1,2,1,2][j]],level*[.371,.191,.173,.123,.132][j],step*(6.47 if last else 5.79)-delay)
  for j,n in enumerate(melody):
   if not n:continue
   nextBeat=next((k for k in range(j+1,6) if melody[k]),6)
   strike(a+j*step+rng.uniform(.046,.073),n,level*[.61,.356,.422,.533,.372,.324][j],step*(nextBeat-j)+(.58 if last else .097))
  a+=6*step
 start=end
t=np.arange(round(2.44*rate))/rate
for j in range(2):
 impulse=rng.normal(size=len(t))*np.exp(-t*2.56)*(t>.032)
 piano[:,j]+=.233*fftconvolve(piano[:,j],impulse/np.linalg.norm(impulse))[:frames]
piano=sosfilt(butter(2,[49,7830],btype='bandpass',fs=rate,output='sos'),piano,axis=0)
piano*=np.clip((frames-np.arange(frames))/(rate*1.475),0,1)[:,None]**1.63
piano*=min(.77/np.abs(piano).max(),.119/np.std(piano))
wavfile.write(sys.argv[2],rate,(32767*piano).astype(np.int16))
