import numpy as np, subprocess, re, os
SR=44100; BAR=3.5; base='/tmp/film/snd'
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s):
    r=re.match(r'([A-G])([s#b]?)(-?\d)',s); return N[r[1]]+{'s':1,'#':1,'b':-1,'':0}[r[2]]+12*(int(r[3])+1)
L={}
for i in('piano','violin','cello','harp'):
    d=f'{base}/{i}/package'; L[i]={}
    for f in os.listdir(d):
        if f.endswith('.mp3') and ' ' not in f:
            a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f'{d}/{f}','-ac','1','-ar',str(SR),'-f','f32le','-']),'float32')
            nz=np.argmax(np.abs(a)>.01*np.abs(a).max()); a=a[max(0,nz-200):]
            L[i][m(f[:-4])]=a/np.sqrt(np.mean(a[:SR]**2))*.1
def smp(i,n):
    k=min(L[i],key=lambda x:abs(x-n)); a=L[i][k]; r=2**((n-k)/12)
    return a if r==1 else np.interp(np.arange(0,len(a)-1,r),np.arange(len(a)),a).astype('float32')
bars='''C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4|G2 E3 G3 C4 E4|G2 D3 G3 B3 F4|C2 C3 G3 Bb3 E4|C2 B2 G3 D4 F4|C2 C3 G3 C4 E4'''.split('|')
T=len(bars)*BAR+5; B={k:np.zeros((int(T*SR)+SR*8,2)) for k in('dry','wet')}
def put(a,t,g,pan,wet):
    s=int(t*SR); l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
    a=a[:len(B['dry'])-s,None]*np.array([l,r])*g; B['dry'][s:s+len(a)]+=a; B['wet'][s:s+len(a)]+=a*wet
rng=np.random.default_rng(3)
def pluck(i,n,t,d,g,pan,wet,rel=.5):
    a=smp(i,n)[:int((d+rel)*SR)].copy(); k=int(rel*SR); 
    if len(a)>k: a[-k:]*=np.linspace(1,0,k)**2
    put(a,t+rng.normal(0,.006),g*rng.uniform(.93,1.07),pan,wet)
def bow(i,n,t,d,g,pan,wet,det=1.0):
    # long bowed note from overlapping pieces of the recording
    a=smp(i,n); 
    if det!=1: a=np.interp(np.arange(0,len(a)-1,det),np.arange(len(a)),a)
    need=int((d+.45)*SR); s0=int(.12*SR); body=a[s0:]; 
    e=int(min(len(body)*.7,2.6*SR)); seg=body[:e]; x=int(.5*SR); out=seg.copy()
    st=body[int(.3*SR):e]
    while len(out)<need and len(st)>2*x:
        f=np.linspace(0,1,x); mix=out[-x:]*np.cos(f*np.pi/2)+st[:x]*np.sin(f*np.pi/2); out=np.concatenate([out[:-x],mix,st[x:]])
    out=out[:need]; q=np.arange(len(out))/len(out); env=.62+.38*np.sin(np.pi*q)
    A=int(.35*SR);R=int(.45*SR); env[:A]*=np.sin(np.linspace(0,np.pi/2,A)); env[-R:]*=np.cos(np.linspace(0,np.pi/2,R)); put(out*env,t,g,pan,wet)
dyn=[.55,.55,.58,.6,.66,.68,.72,.72,.74,.78,.84,.8,.86,.84,.9,.92,.96,1,1,1,.98,.85,.7,.5]
for b,c in enumerate(bars):
    n=[m(x) for x in c.split()]; t0=b*BAR; g=dyn[b]; last=b==len(bars)-1; s=BAR/16
    if not last:
        for h in(0,8):
            for j,k in enumerate([0,1,2,3,4,2,3,4]):
                t=t0+(h+j)*s; pluck('piano',n[k],t,(BAR/2-j*s) if k<2 else s*3.2,g*(.95 if j==0 else .7),-.12+.05*k,.5)
                if 10<=b<=20 and j in(0,4) : pluck('harp',n[k]+12,t,1.6,g*.28,.5,.9)
    else:
        for j,x in enumerate(['C2','G2','C3','E3','G3','C4','E4','G4','C5']): pluck('piano',m(x),t0+j*.075,6,.62,-.1,.6,2.5)
        for j,x in enumerate(['C4','E4','G4','C5','E5','G5','C6']): pluck('harp',m(x),t0+.7+j*.16,4,.3,.45,.95,2)
    D=BAR if not last else 5.5
    # strings join bar by bar
    lo=n[0]; 
    while lo>m('C3'): lo-=12
    while lo<m('C2'): lo+=12
    if b>=4: bow('cello',lo,t0,D,g*.55,.3,.8)
    if b>=8:
        q=n[2]; 
        while q<m('G3'): q+=12
        while q>m('C5'): q-=12
        bow('cello',q,t0,D,g*.3,.1,.9)
        w=n[3]
        while w<m('G4'): w+=12
        bow('violin',w,t0,D,g*.2,-.45,1); bow('violin',w,t0,D,g*.14,-.7,1,1.003)
    if b>=6:
        v=n[4]
        while v<(m('C5') if b<14 else m('E5')): v+=12
        for det,p,gg in((1,-.35,.26),(1.004,-.6,.17),(.9965,-.15,.17)): bow('violin',v,t0,D,g*gg,p,1,det)
        if 14<=b<=20: bow('violin',v-12,t0,D,g*.17,-.5,1)
# hall
n=int(2.6*SR); q=np.arange(n)/SR; ir=rng.normal(size=(n,2))*np.exp(-q*2.5)[:,None]; 
F=np.fft.rfft(ir,axis=0); fr=np.fft.rfftfreq(n,1/SR); F*=(1/(1+(fr/3200)**2)*(fr/(fr+180)))[:,None]; ir=np.fft.irfft(F,n,axis=0); ir/=np.sqrt((ir**2).sum(0))
Z=len(B['wet'])+n; W=np.fft.irfft(np.fft.rfft(B['wet'],Z,axis=0)*np.fft.rfft(np.vstack([np.zeros((900,2)),ir]),Z,axis=0),Z,axis=0)[:len(B['wet'])]
o=(B['dry']*.8+W*.55)[:int(T*SR)]; k=int(2.5*SR); o[-k:]*=np.linspace(1,0,k)[:,None]**1.5; o/=np.abs(o).max()*1.12
import soundfile as sf; sf.write('/tmp/film/music.wav',o,SR); print(T)
