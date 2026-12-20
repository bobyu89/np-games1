"""VSCO 2 CE Upright Piano, Versilian Studios / Sam Gossner (CC0)."""
from pathlib import Path
import tempfile, urllib.request, warnings
import numpy as np
from scipy.io import wavfile
from functools import lru_cache
base=Path(tempfile.gettempdir())/'harbor-keys'
base.mkdir(exist_ok=True)
rate=44100
@lru_cache(None)
def note(m):
    key=2*round((m-21)/4)
    path=base/f'{key}.wav'
    if not path.exists():
        url=f'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/Keys/Upright%20Piano/Player_dyn1_rr1_{key:03}.wav'
        path.write_bytes(urllib.request.urlopen(url,timeout=25).read())
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',wavfile.WavFileWarning)
        sr,raw=wavfile.read(path)
    a=raw.astype(float)/2**31
    a=a[max(0,np.argmax(abs(a).max(axis=1)>.012*abs(a).max())-320):]
    pos=np.arange(0,len(a)-1,sr/rate*2**((m-(2*key+21))/12))
    v=np.array([np.interp(pos,np.arange(len(a)),ch) for ch in a.T]).T
    return v/np.std(v[:rate//3])
