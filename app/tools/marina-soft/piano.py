"""Quay at first light, an original 13-second piano miniature.
Samples: Versilian Studios / Sam Gossner, VSCO 2 Community Edition, CC0.
https://github.com/sgossner/VSCO-2-CE/tree/master/Keys/Upright%20Piano
Run from app with Python, numpy, scipy and ffmpeg. Only source notes are cached.
"""
from upright import note, rate, base
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
import subprocess
import numpy as np
mix=np.zeros((13*rate,2))
def hit(start,m,level,hold):
    i=round(start*rate)
    v=note(m)[:len(mix)-i]
    t=np.arange(len(v))/rate
    env=np.exp(-np.maximum(t-hold,0)*9)*np.minimum(1,t/.003)
    mix[i:i+len(v)]+=level*v*env[:,None]
# Dadd9 / A6 / Bm7 / Gmaj9 / D, slightly behind the beat in the right hand.
for start,dur,bass,fifth,third in [(.075,2.34,50,57,66),(2.415,2.32,45,52,61),(4.735,2.29,47,54,62),(7.025,2.57,43,50,59),(9.595,3.38,50,57,66)]:
    for dt,m,v in [(0,bass,.44),(.386,fifth,.284),(.79,third,.234)]:
        hit(start+dt,m,v,dur-dt-.03)
for t,m,v,end in [
(.132,69,.75,1.63),(1.245,73,.47,2.4),(1.675,76,.63,2.41),(2.08,74,.49,2.66),
(2.48,73,.64,4.32),(3.64,69,.53,4.76),(4.075,64,.34,4.79),
(4.79,66,.6,6.42),(5.59,69,.51,6.86),(6.32,73,.52,7.03),(6.72,74,.67,8.25),
(7.48,71,.52,9.3),(8.28,69,.44,9.6),(8.9,64,.38,9.65),
(9.655,62,.54,12.76),(10.9,69,.259,12.69)]:
    hit(t,m,v,end-t)
rng=np.random.default_rng(31)
t=np.arange(int(2.5*rate))/rate
for i in range(2):
    ir=rng.normal(size=len(t))*np.exp(-3.21*t)*(t>.029)
    mix[:,i]+=.19*fftconvolve(mix[:,i],ir/np.linalg.norm(ir))[:len(mix)]
mix=sosfilt(butter(2,[53,7100],btype='bandpass',fs=rate,output='sos'),mix,axis=0)
mix*=np.clip((13-np.arange(len(mix))/rate)/.98,0,1)[:,None]**2
mix*=.77/abs(mix).max()
wavfile.write(base/'quay.wav',rate,(mix*32767).astype(np.int16))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(base/'quay.wav'),'-b:a','192k','tools/marina-soft/piano.mp3'],check=True)
