"""Render three original stereo stems for Take 115 using NumPy and ffmpeg."""
import subprocess
from pathlib import Path
import numpy as np

out = Path(__file__).resolve().parents[2]/'public/tape'
sr = 24000
rng = np.random.default_rng(115)
tau = 2*np.pi

def time(seconds):
    return np.arange(round(seconds*sr))/sr

def air(t, width):
    kernel=np.hanning(width)
    return np.convolve(rng.normal(size=len(t)),kernel/np.linalg.norm(kernel),'same')

def put(start, wave, pan=0, wet=.18):
    p=np.asarray(pan)
    stereo=np.column_stack((wave*np.sqrt(.5-.5*p),wave*np.sqrt(.5+.5*p)))
    for delay, gain in [(0,1),(.083,wet),(.177,.6*wet),(.41,.36*wet),(.67,.22*wet)]:
        k=round((start+delay)*sr)
        n=min(len(stereo),len(mix)-k)
        if n>0:
            mix[k:k+n]+=gain*stereo[:n,::-1] if delay else stereo[:n]*gain

def strike(start, freq, gain, decay, pan=0):
    t=time(min(8,decay*7))
    env=np.exp(-t/decay)*(1-np.exp(-t*630))
    tone=sum(np.sin(tau*freq*h*t)*amp*np.exp(-t*(h-1)/decay)
             for h,amp in [(1,1),(2.043,.39),(3.72,.21),(6.16,.11)])
    put(start,gain*env*(tone+.38*air(t,10)*np.exp(-t*71)),pan,.37)

def swell(start, dur, level, width, pan):
    t=time(dur)
    put(start,air(t,width)*np.sin(np.pi*t/dur)**2*level,pan,.05)

def save(name):
    mix[:180]*=np.linspace(0,1,180)[:,None]
    mix[-2400:]*=np.linspace(1,0,2400)[:,None]
    assert np.abs(mix).max()<.94
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2',
        '-i','-','-af','highpass=f=58,lowpass=f=6500','-b:a','112k',str(out/(name+'.mp3'))],
        input=mix.astype('<f4').tobytes(),check=True)

mix=np.zeros((sr*60,2))
t=time(60)
for p in [-.79,.79]:
    put(0,.002*air(t,9)+.005*air(t,120),p,0)
# The machine turning. The knock from the opening passes to the other side.
put(0,.009*np.sin(tau*(82.407*t+.053*np.sin(2*t)))*np.sin(np.pi*t/60)**2)
strike(.17,236,.18,.036)
for at,p in [(1.3,-.56),(2.03,-.52),(46.19,.67),(46.92,.52)]:
    strike(at,372,.14,.059,p)
    strike(at+.047,614,.036,.034,p)
swell(.3,8.5,.034,50,-.45)
swell(4,8,.021,25,.75)
# Notes from the organ bleed backwards through the oxide.
for i,f in enumerate([246.94,311.13,369.99,493.88]):
    t=time(6)
    put(9.4+i*.52,.034*(np.sin(tau*f*t)+.4*np.sin(tau*2.003*f*t))*
        np.sin(np.pi*t/6)**2, -.8+.46*i,.43)
# Two sets of footsteps. One stops.
for j in range(17):
    at=18.4+j*.584+rng.uniform(-.027,.027)
    strike(at,126+5*(j%2),.063,.041,-.7+j*.083)
    swell(at-.026,.145,.013,25,-.7+j*.083)
    if j<9:
        strike(at+.232,185,.052,.03,.38)
swell(25,11,.016,83,.26)
# A pear rolls on the counter, circles, tips onto its stem and settles.
for j in range(14):
    strike(29+.16*j+.009*j*j,118+10*np.cos(j),.073-.003*j,.052,.8-.117*j)
strike(33.38,266,.061,.037,-.76)
swell(35,10,.023,54,-.54)
for j,f in enumerate([493.88,369.99,311.13,246.94]):
    strike(36+j*.79,f,.054,1.3,.6-.31*j)
swell(47,5.7,.023,22,.55)
strike(59.45,172,.137,.03)
save('room')
# Last train, brakes receding along the gallery.
mix=np.zeros((sr*10,2))
t=time(10)
put(0,(.046*np.sin(tau*(207*t-.68*t*t))+.031*air(t,96)+.007*air(t,8))*
    np.sin(np.pi*t/10)**2,.9-.18*t)
for i in range(18):
    strike(.5+i*.44,99,.054,.107,.82-.09*i)
strike(.21,739.99,.062,1.2,.64)
strike(1.05,493.88,.068,1.6,.64)
save('train')
# Shutters, trolley bearings and the service bell just before the day shift.
mix=np.zeros((sr*16,2))
strike(.57,987.77,.102,1.32,-.4)
strike(.59,991,.054,1.01,-.39)
swell(0,9,.017,66,.42)
for j in range(32):
    at=2+j*.25
    pan=.8-j*.052
    strike(at,178,.044,.042,pan)
    strike(at+.054,235,.022,.035,pan)
    if j%5==1:
        strike(at+.11,1320,.016,.063,pan)
for j in range(22):
    t=time(.72)
    fundamental=rng.uniform(136,260)
    put(rng.uniform(4.5,14),np.sin(tau*(fundamental*t+2*np.sin(t*5)))*
        np.sin(np.pi*t/.72)**2*.012,rng.uniform(-.8,.8))
strike(13.71,987.77,.067,.96,.29)
save('day')
