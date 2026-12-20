"""Three short movements for the moth encounter. Run in app/."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from upright import note, rate, base
from pathlib import Path
import subprocess

out=Path('public/voyage/silk')
out.mkdir(parents=True,exist_ok=True)
# The descending lantern motif, D minor over a slow 6/8 pulse.
bridge=[
 ([50,57,65], [76,0,74,69,0,65]),([46,53,62], [69,0,0,65,64,62]),
 ([43,50,58], [65,0,67,70,0,69]),([45,52,61], [64,0,61,57,0,0]),
 ([50,57,65], [74,0,72,69,67,65]),([48,55,64], [67,0,0,72,0,76]),
 ([46,53,62], [77,0,76,74,69,65]),([45,52,61], [64,0,0,61,0,0])]
shadow=[
 ([38,45,53], [69,0,74,77,0,76]),([41,48,57], [72,0,69,65,0,64]),
 ([43,50,58], [62,0,65,70,69,67]),([45,52,61], [69,0,73,76,0,0]),
 ([46,53,62], [77,0,74,70,0,69]),([43,50,58], [67,0,70,74,0,77]),
 ([40,47,55], [79,0,76,71,0,67]),([45,52,61], [69,0,64,61,0,0])]
dawn=[([46,53,62],[65,0,69,74,0,0]),([48,55,64],[72,0,67,64,0,0]),
 ([50,57,66],[69,0,74,76,0,0]),([50,57,66],[74,0,0,0,0,0])]
def render(name,bars,beat):
    rng=np.random.default_rng(127)
    frames=round(rate*6*beat*len(bars))
    buf=np.zeros((frames,2))
    def key(at,n,v,hold):
        i=round(rate*at)
        x=note(n)[:min(frames-i,int((hold+0.85)*rate))]
        t=np.arange(len(x))/rate
        buf[i:i+len(t)] += x*(np.exp(-8*np.maximum(t-hold,0))*v*np.minimum(1,t/.003))[:,None]
    for i,(chord,melody) in enumerate(bars):
        for j,k in enumerate([0,1,2,1,2,1] if name=='wing' else [0,1,2]):
            key((6*i+j)*beat+.025,chord[k],[.40,.22,.27,.17,.22,.14][j],beat*(6-j)*.89)
        for j,k in enumerate(melody):
            if k:key((6*i+j)*beat+rng.uniform(.036,.072),k,[.58,.32,.39,.50,.35,.38][j],beat*(4 if j==0 else 1.6))
    t=np.arange(rate*2)/rate
    for i in range(2):
        ir=rng.normal(size=len(t))*np.exp(-2.45*t)*(t>.034)
        buf[:,i]+=.26*fftconvolve(buf[:,i],ir/np.linalg.norm(ir))[:frames]
    buf=sosfilt(butter(2,[48,7000],btype='bandpass',fs=rate,output='sos'),buf,axis=0)
    buf*=np.minimum(1,(frames-np.arange(frames))/(.75*rate))[:,None]**1.5
    buf*=.73/abs(buf).max()
    wavfile.write(base/(name+'.wav'),rate,(buf*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(base/(name+'.wav')),'-b:a','112k',str(out/(name+'.mp3'))],check=True)
render('bridge',bridge,.55)
render('wing',shadow,.43)
render('dawn',dawn,.62)
