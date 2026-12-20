"""West wind. Original 6/8 piano miniatures. Run from app with python tools/wind/piano.py.
Upright source notes are shared with the harbour (VSCO 2 CE, Sam Gossner / Versilian, CC0).
"""
from pathlib import Path
import sys, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
sys.path.insert(0,str(Path('tools/marina-soft').resolve()))
from upright import note,rate

chords={
 'g':(43,50,59),'d':(38,45,54),'e':(40,47,55),'c':(48,55,64),
 'b':(47,54,62),'a':(45,52,60),'s':(50,57,64),'D':(50,57,66),
 'f':(42,50,57),'C':(36,43,52),'A':(45,52,61),'E':(52,59,67)
}
# Right hand entries are grouped into breathed phrases. Silence after the pickup
# lets the creak of the rigging or the change of gait be heard clearly.
suite={
 'jetty':(12.6,[
 ('g',[0,0,67,71,0,69]),('f',[66,0,62,0,0,0]),('e',[64,0,67,71,74,0]),
 ('c',[72,0,71,67,0,64]),('s',[62,0,0,69,0,0]),('g',[67,0,0,0,0,0])]),
 'barley':(10.8,[
 ('c',[67,64,0,67,0,72]),('g',[71,0,0,67,0,0]),('a',[69,0,72,76,0,74]),
 ('e',[71,0,0,64,0,0]),('D',[66,0,69,74,0,76]),('g',[71,0,0,0,0,0])]),
 'arches':(10.5,[
 ('e',[71,0,0,0,0,67]),('b',[66,0,0,62,0,0]),('c',[64,0,0,0,67,0]),
 ('a',[69,0,0,71,0,0]),('s',[69,0,0,0,0,0])]),
 'gust':(10.5,[
 ('e',[64,0,0,0,0,66]),('c',[67,0,71,0,0,72]),('a',[76,0,74,0,0,72]),
 ('b',[71,0,0,66,0,0]),('e',[64,0,0,0,0,0])]),
 'sail':(11.8,[
 ('g',[67,0,71,74,0,0]),('c',[76,0,74,72,0,0]),('g',[71,0,69,67,0,62]),
 ('D',[66,0,0,69,0,0]),('g',[67,0,0,0,0,0])]),
 'temple':(31.2,[
 ('e',[71,0,0,67,0,66]),('c',[64,0,0,67,0,0]),('a',[69,0,0,72,0,71]),
 ('b',[66,0,0,0,0,62]),('e',[64,67,0,71,0,69]),('g',[67,0,0,62,0,0]),
 ('a',[64,0,0,69,0,0]),('s',[74,0,0,69,0,0]),
 ('e',[71,0,0,74,0,76]),('b',[74,0,71,69,0,66]),('c',[67,0,71,0,0,67]),
 ('a',[64,0,0,60,0,0]),('b',[62,0,0,66,0,0]),('e',[64,0,0,0,0,0])])
}
for name,(seconds,bars) in suite.items():
    out=np.zeros((round(seconds*rate),2))
    rng=np.random.default_rng(705)
    dt=(seconds-.74)/(len(bars)*6)
    def hit(beat,key,volume,sustain):
        start=.06+dt*beat+rng.uniform(-.009,.012)
        i=round(rate*start)
        clip=note(key)[:len(out)-i]
        t=np.arange(len(clip))/rate
        env=np.minimum(1,t/.003)*np.exp(-np.maximum(0,t-sustain*dt)*8.7)
        out[i:i+len(clip)]+=clip*env[:,None]*volume*rng.uniform(.91,1)
    for i,(c,melody) in enumerate(bars):
        low,fifth,third=chords[c]
        for j,(k,g) in enumerate([(low,.4),(fifth,.21),(third,.205)]):
            hit(i*6+j*.97,k,g,6.0-j)
        if name in ['barley','temple','gust'] and i!=len(bars)-1:
            hit(i*6+4,fifth,.157,2)
        for j,m in enumerate(melody):
            if not m:continue
            length=next((k-j for k in range(j+1,6) if melody[k]),6-j)
            hit(i*6+j+.09,m,(.66 if j in (0,3) else .49),length+.21)
    t=np.arange(rate*2)/rate
    for k in range(2):
        ir=rng.normal(size=len(t))*np.exp(-2.8*t)*(t>.027)
        out[:,k]+=.24*fftconvolve(out[:,k],ir/np.linalg.norm(ir))[:len(out)]
    out=sosfilt(butter(2,[50,8200],btype='bandpass',fs=rate,output='sos'),out,axis=0)
    out*=np.clip((seconds-np.arange(len(out))/rate)/.88,0,1)[:,None]**2
    out*=min(.13/out.std(),.84/np.abs(out).max())
    data=(out*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(rate),'-ac','2','-i','pipe:',
     '-c:a','libmp3lame','-b:a','128k','public/voyage/aeolia/'+name+'.mp3'],input=data,check=True)
    print(name,len(out)/rate)
