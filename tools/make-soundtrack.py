"""Render the original ambient loop using NumPy and ffmpeg, without samples."""
import subprocess
from pathlib import Path
import numpy as np

sr = 32000
beat = 60/64
length = int(round(sr*beat*32))
rng = np.random.default_rng(2137)
t = np.arange(length)/sr
out = np.zeros(length)
chords = [(48,55,59,64),(45,52,59,64),(41,48,55,60),(43,50,57,62),
          (52,55,59,67),(45,52,60,64),(41,52,57,60),(43,50,55,62)]
melody = [
 (0.55,76),(1.65,74),(2.55,72),(4.6,71),(5.65,72),(7.1,76),
 (8.45,74),(9.55,72),(11.1,69),(12.7,67),(14.1,69),(15.15,71),
 (16.55,76),(17.65,79),(19.1,76),(20.55,74),(21.65,72),(23.1,71),
 (24.35,69),(25.6,72),(27.15,76),(28.6,74),(29.85,71),(31.15,67),
]
def note(at,midi,vol,decay=1.2):
 f=440*2**((midi-69)/12)
 u=np.arange(int(4.3*sr))/sr
 voice=np.zeros(len(u))
 for h,amp in enumerate([1,.38,.24,.12,.08,.042],1):
  hf=f*h*(1+.00031*h*h)
  voice+=amp*np.sin(2*np.pi*hf*u+.11*h)*np.exp(-u/(decay/(.42+.24*h)))
 env=(1-np.exp(-u/.014))*np.minimum(1,(4.3-u)/.29)
 out[(int(at*beat*sr)+np.arange(len(u)))%length]+=vol*voice*env
for bar,(root,fifth,color,top) in enumerate(chords):
 for offset,key,gain in [(0,root,.115),(.25,fifth,.057),(1.35,color,.052),(2.1,top,.058),(3.1,fifth,.036)]:
  note(bar*4+offset,key,gain,1.38)
for i,(at,key) in enumerate(melody): note(at,key,.117+(.024 if i%3==0 else 0))
# A short, very low simulated room echo; cyclic to keep the seam smooth.
out=.90*out+.072*np.roll(out,int(.13*sr))+.046*np.roll(out,int(.31*sr))+.025*np.roll(out,int(.51*sr))
w=rng.standard_normal(length)
freq=np.fft.rfftfreq(length,1/sr)
rain=np.fft.irfft(np.fft.rfft(w)*(freq/(freq+350))*np.exp(-freq/1950),n=length)
rain/=max(np.std(rain),1e-6)
out += .017*rain*(.77+.12*np.sin(t*(2*np.pi/(length/sr))*2)+.07*np.cos(t*(2*np.pi/(length/sr))*5))
out*=.42/max(np.max(np.abs(out)),1e-6)
target=Path(__file__).resolve().parents[1]/'assets'/'window-piano.mp3'
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(sr),'-ac','1','-i','pipe:0',
 '-c:a','libmp3lame','-b:a','40k','-metadata','title=By the Window','-metadata','artist=Rain Before Opening',str(target)],
 input=(out*32767).astype('<i2').tobytes(),check=True)
