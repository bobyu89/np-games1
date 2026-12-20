"""Original score in 6/8. Generate movement stems for independent replays and skipping."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
import subprocess
rate=32000
rng=np.random.default_rng(709)
tau=np.pi*2
def noise(n,l,h):
    x=sosfilt(butter(2,[l,h],fs=rate,btype='bandpass',output='sos'),rng.normal(size=n))
    return x/(x.std()+1e-8)
def score(name,length,bars,melody):
    t=np.arange(round(length*rate))/rate
    song=np.zeros((len(t),2))
    def layer(at,x,pan=0):
        start=max(0,int(at*rate))
        take=min(len(x),len(t)-start)
        if take>0:song[start:start+take]+=x[:take,None]*np.sqrt([1-pan,1+pan])
    def note(at,key,strength,pan=0,bow=False):
        f=440*2**((key-69)/12)
        a=t[:int((5 if bow else 3.6)*rate)]
        if bow:
            x=np.zeros_like(a)
            for p in [-.004,-.001,.002,.005]:
                phase=tau*f*(a*(1+p)+.00006*np.sin(tau*4.7*a+10*p))+rng.random()*6
                x+=sum(np.sin(k*phase)*amp for k,amp in enumerate([0,.33,.19,.11,.05,.03,.012]))
            x*=np.minimum(1,a/.86)**1.4*np.minimum(1,(5-a)/2.35)
        else:
            x=np.zeros_like(a)
            for k in range(1,15):
                hz=k*f*np.sqrt(1+.000037*k*k)
                gain=(np.sin(.21*np.pi*k)/k**1.45)*(.85+.15*np.cos(hz*.034))
                x+=gain*np.sin(tau*hz*a+.1*k)*np.exp(-a*(1.06+k**1.3*.38))
            x+=noise(len(a),700,2500)*.011*np.exp(-50*a)
            x*=(1-np.exp(-a*165))*np.minimum(1,(3.6-a)*4)
        layer(at,x*strength,pan)
    for i,(base,mid,third,fifth) in enumerate(bars):
        start=i*3.6+.18
        note(start,base-12,.116,-.18,True)
        note(start+.11,mid,.051,.25,True)
        note(start+.23,third,.034,-.45,True)
        for k,key in enumerate([base,mid,third,fifth,third,mid]):
            if i==len(bars)-1 and k>2:break
            note(start+.6*k+rng.uniform(-.018,.018),key,[.42,.19,.21,.22,.15,.13][k],-.32+k*.068)
    for at,key,v in melody:
        note(at+.21,key,v,.22)
    for ch in range(2):
        u=t[:rate*2]
        ir=noise(len(u),150,4500)*np.exp(-u*3.2)*np.clip((u-.022)*150,0,1)
        ir/=np.linalg.norm(ir)
        song[:,ch]+=.23*fftconvolve(song[:,ch],ir)[:len(t)]
        sea=noise(len(t),85,410)*.010+noise(len(t),580,3800)*.005
        song[:,ch]+=sea*(1+.45*np.cos(t*2.64+ch*.42))*(.45 if name=='chapter' else np.interp(t,[0,4,8,11.7],[1,1,.25,.1]))
    if name=='chapter':
        a=t[:round(rate*1.4)]
        layer(.36,noise(len(a),190,3000)*.032*np.sin(np.pi*a/1.4)**3)
        for j in range(104):
            a=t[:rate//7]
            layer(1.85+j*.155,noise(len(a),1600,4200)*.004*np.sin(7*np.pi*a)**2,rng.uniform(-.5,.5))
    else:
        for j,at in enumerate([5.6,6.16,6.7,7.17,7.66,8.21,8.84]):
            a=t[:rate//2]
            layer(at,(.14*np.sin(tau*(127-j*2)*a)+noise(len(a),120,1400)*.055)*np.exp(-a*19)*np.minimum(1,a*180),.21*(-1)**j)
        a=t[:rate*2]
        layer(8.95,.033*noise(len(a),100,264)*np.sin(np.pi*a/2)**3)
    song*=np.clip(t/.16,0,1)[:,None]*np.clip((length-t)/1.35,0,1)[:,None]
    song=np.tanh(song*1.53)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','128k',str(Path(__file__).resolve().parents[1]/('public/voyage/'+name+'.mp3'))],input=song.astype('<f4').tobytes(),check=True)
D=(50,57,65,69)
B=(46,53,62,65)
F=(41,53,60,65)
C=(48,55,62,64)
score('chapter',20,[D,B,F,C,D],[(.64,69,.36),(1.84,72,.32),(2.75,74,.43),(4.82,72,.25),(5.74,69,.32),(6.27,65,.27),(7.23,67,.27),(8.48,69,.39),(10.01,64,.26),(11.49,67,.31),(12.66,65,.26),(13.29,64,.23),(14.47,62,.42),(16.22,69,.17),(16.31,74,.22)])
score('arrival',11.7,[B,C,F],[(.32,65,.31),(.93,69,.31),(1.84,72,.36),(3.06,74,.19),(3.71,76,.31),(4.92,74,.28),(5.49,72,.3),(6.72,67,.2),(7.35,69,.34),(8.47,65,.32),(9.28,72,.17)])
