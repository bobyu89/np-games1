"""Before the bell. A 20-second acoustic piano prelude for the chapter.
VSCO 2 CE, Upright Piano by Versilian Studios / Sam Gossner (CC0).
The only other sounds are the book, quill and stamp. Run from app/.
"""
from pathlib import Path
import json
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
from upright import note, rate, base

story=json.loads(Path('src/ui/chapter.json').read_text(encoding='utf8'))
N=rate*story['seconds']
rng=np.random.default_rng(715)
mix=np.zeros((N,2))
def strike(at,key,power,hold):
    i=round(rate*at)
    x=note(key)[:min(N-i,int(rate*(hold+1.4)))]
    t=np.arange(len(x))/rate
    lift=np.exp(-7*np.maximum(t-hold,0))
    mix[i:i+len(x)]+=x*(power*np.minimum(1,t/.004)*lift)[:,None]

# First and last notes rhyme with the D and A in the quay music. The falling
# third after the rest comes back at the storm bridge in its minor form.
for t,chord,length in [
    (.24,[50,57,64],2.50),(2.82,[45,52,61],2.32),(5.23,[47,54,62],2.38),
    (7.64,[43,50,59],2.40),(10.13,[40,47,55],2.48),(12.68,[47,54,62],1.96),
    (14.69,[45,52,62],1.70),(16.55,[50,57,64],2.77)]:
    for n,key in enumerate(chord):
        r=[0,.445,.865][n]+rng.uniform(-.021,.016)
        strike(t+r,key,[.322,.18,.152][n],length-r)
for time,key,power,length in [
    (.32,69,.40,2.46),(1.93,74,.48,1.36),(2.85,73,.41,1.96),
    (4.23,69,.30,.71),(4.81,64,.22,.64),(5.29,66,.39,2.24),
    (6.34,69,.34,1.29),(7.79,71,.43,1.52),(8.73,69,.30,1.29),(9.39,66,.30,.63),
    (10.19,64,.39,1.77),(11.29,71,.41,1.29),(12.82,69,.32,1.59),
    (14.8,64,.33,1.46),(15.68,61,.24,.95),(16.61,62,.35,2.71),(17.2,69,.18,2.11)]:
    strike(time,key,power,length)
t=np.arange(round(rate*2.4))/rate
for j in (0,1):
    ir=rng.normal(size=len(t))*np.exp(-2.65*t)*(t>.029)
    mix[:,j]+=.21*fftconvolve(mix[:,j],ir/np.linalg.norm(ir))[:N]
mix=sosfilt(butter(2,[52,7540],btype='bandpass',fs=rate,output='sos'),mix,axis=0)
mix*=.72/abs(mix).max()
def paper(at,d,band,peak,pan=0):
    i=round(rate*at)
    size=min(N-i,round(d*rate))
    a=np.linspace(0,1,size)
    swish=sosfilt(butter(2,band,btype='bandpass',fs=rate,output='sos'),rng.normal(size=size))
    swish*=peak*np.sin(a*np.pi)**1.38/(np.std(swish)+1e-6)
    mix[i:i+size]+=swish[:,None]*np.array([1-pan,1+pan])
paper(.29,.64,[220,1360],.008,-.13)
paper(.58,.88,[1340,4310],.004,0)
paper(1.16,.52,[160,695],.012,.10)
paper(1.61,.162,[91,374],.011,.11)
def write(at,line,d):
    for i,c in enumerate(line):
        if c in '「」、，。！　':continue
        p=i/len(line)-.5
        t=at+i*d/len(line)
        for j in (0,1):
            paper(t+.023+j*.057,rng.uniform(.028,.074),[1490,3950],rng.uniform(.00055,.0017),p*.42)
write(1.92,story['chapter'],1.48)
write(3.4,story['title'],1.74)
at=5.14
for i,line in enumerate(story['lines']):
    length=.199*len(line)
    write(at,line,length-(.31 if i+1<len(story['lines']) else 0))
    at+=length
paper(at+.27,.16,[98,234],.019,.12)
paper(at+.29,.10,[447,1360],.008,.10)
mix*=np.minimum(1,(N-np.arange(N))/(.91*rate))[:,None]**1.6
print('stamp at',round(at+.27,3),'s, peak',np.max(np.abs(mix)))
assert np.max(np.abs(mix))<.86
wavfile.write(base/'pages.wav',rate,(mix*32767).astype(np.int16))
out=Path('public/voyage/lantern/pages.mp3')
out.parent.mkdir(parents=True,exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',str(base/'pages.wav'),'-b:a','144k',str(out)],check=True)
