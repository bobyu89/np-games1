from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter,sosfilt
rate=44100
t=np.arange(8*rate)/rate
rng=np.random.default_rng(7)
def band(l,h):
    a=sosfilt(butter(3,[l,h],fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
    return a/a.std()
channels=[]
low=band(39,89)
for side in [-1,1]:
    y=(.019*band(1100,7200)+.028*band(140,560))*(1+.34*np.sin(t*2.3+.41*side))
    for s in [2.31,5.97]:
        u=t-s
        y+=(.126*low+.066*band(80,215)+.03*band(210,1100)*np.exp(-np.maximum(u,0)*7))*np.clip(u/.065,0,1)*np.exp(-np.maximum(u,0)*1.41)
    for s in [.76,3.98,6.7]:
        u=t-s
        y+=.043*band(280,2800)*np.exp(-(u/.36)**2)
    channels.append(y*np.clip(t*4,0,1)*np.clip((8-t)*2,0,1))
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','128k',str(Path(__file__).with_suffix('.mp3'))],input=np.stack(channels,axis=1).astype('<f4').tobytes(),check=True)
