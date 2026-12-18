from pathlib import Path
import numpy as np,csv
path=Path(__file__).parent
rows = list(csv.reader(open(path/'audio-pitch.csv')))[1:]
note_names='C C# D Eb E F F# G Ab A Bb B'.split()
name=lambda n: note_names[n%12]+str(n//12-1)
def sec(a,b):return rows[max(0,int(a*20)-3):int(b*20)-3]
def tuning(a,b):
    peaks=[v.split() for r in sec(a,b) for v in r[2:10]]
    notes=np.array([69+12*np.log2(float(v[1])/440) for v in peaks])
    amps=np.array([10**(float(v[2])/20) for v in peaks])
    cents=np.angle(np.average(np.exp(2j*np.pi*notes),weights=amps))*100/(np.pi*2)
    if cents < -35:cents+=100
    n=(notes-cents/100).round().astype(int)
    energy=np.bincount(n%12,weights=amps,minlength=12)
    root=np.bincount(n[n<52],weights=amps[n<52],minlength=52)
    print(a,b,round(cents),' '.join(f'{note_names[i]}:{energy[i]:.0f}' for i in np.argsort(-energy)[:8]),' bass',' '.join(f'{name(i)}:{root[i]:.0f}' for i in np.argsort(-root)[:5]))
def show(start,step,count,cents=20,num=1,skip=0):
    for i in range(count):
        r=rows[round((start+i*step)*20)-3]
        pitches=[]
        for x in r[2:10]:
            _,f,level=x.split()
            n=round(69+12*np.log2(float(f)/440)-cents/100)
            if n>skip:pitches.append(name(n))
        print(' '.join(pitches[:num]),end=' ' if num==1 else ' | ')
        if i%8==7:print(round(start+(i-7)*step,2))
    print()
if __name__=='__main__':
    for t in range(0,430,10):tuning(t,t+10)
    show(.35,60/122.25/2,112)
    show(63,.31579,128,-0,3)
    show(106,.671,32,50,5)
    show(171,.671,32,50,5)
    show(235,.671,32,50,5)
