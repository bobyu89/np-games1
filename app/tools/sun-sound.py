import numpy as np,subprocess
from scipy.signal import butter,sosfilt
r=44100
t=np.arange(r*13)/r
rng=np.random.default_rng(103)
speed=np.sin(.5*np.pi*np.clip(t/3.3,0,1))**2*np.cos(.5*np.pi*np.clip((t-8.1)/4.2,0,1))**2
s=np.zeros((len(t),2))
def band(n,lo,hi):
 a=sosfilt(butter(2,[lo,hi],fs=r,btype='bandpass',output='sos'),rng.normal(size=n))
 return a/a.std()
def add(at,a,p):
 start=int(at*r);n=min(len(a),len(t)-start)
 if n<=0:return
 s[start:start+n]+=a[:n,None]*np.sqrt([1-p,1+p])
for i in [0,1]:
 s[:,i]+=(.012+.011*speed)*band(len(t),80,450)*(.86+.28*np.sin(t*1.6+i))
 s[:,i]+=(.002+.006*speed)*band(len(t),900,7100)*(.8+.23*np.sin(t*2.91+i*.6))
for at in np.arange(.04,12.9,.36):
 a=t[:r];add(at,band(r,340,3700)*rng.uniform(.003,.022)*np.sin(np.pi*a)**4,rng.uniform(-1,1))
 for j in range(12):
  x=a[:2400]
  add(at+rng.uniform(0,.32),np.sin(6.28*x*rng.uniform(480,1700)*(1+4*x))*.01*np.exp(-x*75)*np.minimum(1,x*500),rng.uniform(-1,1))
for at in [.22,2.45,5.1,8.53,10.41,12.08]:
 a=t[:r];add(at,.023*np.sin(np.pi*a)**5*np.sin(6.28*a*(131+24*a+1.3*np.sin(a*19)))*(.68+.32*np.sin(a*82)),.3)
for at in [.62,10.15]:
 a=t[:r*4];add(at,sum(.028/k*np.sin(6.28*a*f)*np.exp(-a*k) for k,f in enumerate([658,989,1321,2090],1))*np.minimum(1,a*80),-.66 if at<10 else .65)
s*=np.minimum(1,t*3)[:,None]*np.minimum(1,(13-t)*1.2)[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(r),'-ac','2','-i','-','-b:a','160k','tools/sunrise/breeze.mp3'],input=(s*2).astype('<f4').tobytes(),check=True)
