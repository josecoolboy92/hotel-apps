import json,base64,glob,subprocess,sys,numpy as np,soundfile as sf
sys.path.insert(0,'/tmp/film'); from words import T
from playwright.sync_api import sync_playwright
def F(p): return 'data:font/woff2;base64,'+base64.b64encode(open(glob.glob('/tmp/film/fonts/*/package/files/'+p)[0],'rb').read()).decode()
css=''.join(f"@font-face{{font-family:{n};font-weight:{w};font-style:{s};src:url({F(p)})}}" for n,w,s,p in[('C',500,'normal','cormorant-garamond-latin-600-normal.woff2'),('C',500,'italic','cormorant-garamond-latin-500-italic.woff2'),('J',500,'normal','jost-latin-500-normal.woff2'),('E',500,'normal','noto-serif-ethiopic-ethiopic-500-normal.woff2'),('S',500,'normal','noto-sans-ethiopic-ethiopic-500-normal.woff2')])
css+='''*{margin:0;box-sizing:border-box}body{width:1920px;height:1080px;position:relative;text-align:center;color:#fff}
.w{position:absolute;inset:0;padding:0 150px;font-family:C,E;font-weight:500}
.sub{background:linear-gradient(transparent 58%,rgba(8,5,3,.78) 88%,rgba(8,5,3,.86))}.sub .b{position:absolute;left:120px;right:120px;bottom:62px}
.l{font-family:J,S;color:#F3CF8B;font-size:46px;letter-spacing:.03em;text-shadow:0 2px 10px #000}.t{font-size:76px;line-height:1.16;margin-top:8px;text-shadow:0 3px 16px #000}
.am .t{font-size:60px;line-height:1.35}.am .l{font-size:44px;letter-spacing:0}
.title{background:radial-gradient(ellipse at 50% 62%,rgba(6,8,14,.55),transparent 62%)}.title .b{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%)}.title .t{font-size:122px;font-style:italic}.am.title .t{font-size:84px;font-style:normal}
.end{background:rgba(6,6,10,.58)}.end .b{position:absolute;left:140px;right:140px;top:47%;transform:translateY(-50%)}.end .t{font-size:112px;font-style:italic;order:-1}.am.end .t{font-size:78px;font-style:normal}.end .b{display:flex;flex-direction:column;gap:34px}.n{position:absolute;bottom:44px;left:0;right:0;font:500 30px J,S;color:#ddd}'''
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport=dict(width=1920,height=1080))
    for lg in('en','am'):
        for i,r in enumerate(T):
            l,t=(r[3],r[4]) if lg=='en' else (r[5],r[6]); note=''
            if r[2]=='end': note='<div class=n>'+('Scenes are for illustration.' if lg=='en' else 'ምስሎቹ ለማሳያ ብቻ ናቸው።')+'</div>'
            g.set_content(f"<style>{css}</style><body><div class='w {r[2]} {lg}'><div class=b>"+(f"<div class=l>{l}</div>" if l else '')+f"<div class=t>{t}</div></div>{note}</div>"); g.evaluate("document.fonts.ready"); g.wait_for_timeout(120)
            g.screenshot(path=f'/tmp/film/tx/{lg}{i:02d}.png',omit_background=True)
    b.close()
from kokoro_onnx import Kokoro
K=Kokoro('/tmp/voice/kokoro-v1.0.int8.onnx','/tmp/voice/voices-v1.0.bin'); SR=44100
m,_=sf.read('/tmp/film/music.wav'); n=int(89*SR); m=np.vstack([m,np.zeros((max(0,n-len(m)),2))])[:n]
v=np.zeros(n)
for i,r in enumerate(T):
    a,s=K.create(r[7],voice='af_heart',speed=.9,lang='en-us'); a=np.interp(np.arange(0,len(a),s/SR),np.arange(len(a)),a); a*=.09/np.sqrt(np.mean(a**2))
    k=int(r[8]*SR); nx=T[i+1][8] if i+1<len(T) else 89; print(i,round(r[8],1),round(len(a)/SR,2),'OVER' if r[8]+len(a)/SR>nx-.2 else ''); v[k:k+len(a)]+=a[:n-k]
e=np.convolve((np.abs(v)>.004).astype(float),np.ones(int(.7*SR))/int(.7*SR),'same') if 0 else None
from scipy.ndimage import maximum_filter1d,uniform_filter1d
d=uniform_filter1d(maximum_filter1d((np.abs(v)>.004).astype(float),int(.5*SR)),int(.6*SR))
rng=np.random.default_rng(1); L=int(1.2*SR); ir=rng.normal(size=(L,2))*np.exp(-np.arange(L)/SR*5)[:,None]; ir/=np.sqrt((ir**2).sum(0)); 
from scipy.signal import fftconvolve,butter,sosfilt
wet=np.stack([fftconvolve(sosfilt(butter(2,[250,4500],'band',fs=SR,output='sos'),v),ir[:,c])[:n] for c in(0,1)],1)
def amb(f,t,d0,at,g):
    a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-ss',str(t),'-t',str(d0),'-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-']),'float32').reshape(-1,2).copy()*g
    q=int(.15*SR); a[:q]*=np.linspace(0,1,q)[:,None]; a[-q:]*=np.linspace(1,0,q)[:,None]; o=np.zeros((n,2)); k=int(at*SR); o[k:k+len(a)]=a; return o
A=sum(amb(*x) for x in[('/tmp/film/c1.mp4',0,4,3,.25),('/tmp/film/c1.mp4',4.1,3.5,7,.3),('/tmp/film/c1.mp4',11.62,3.4,14,.45),('/tmp/film/c2.mp4',7.7,7.2,24.5,.2)])
sf.write('/tmp/film/a_en.wav',m*.62*(1-.5*d)[:,None]+v[:,None]*1.25+wet*.13+A,SR); sf.write('/tmp/film/a_am.wav',m*.8+A,SR)
for lg in('en','am'):
    I=['-f','concat','-safe','0','-i','/tmp/film/sh/all.txt']; fc='';last='0:v'
    for i,r in enumerate(T):
        s,e=r[0],r[1]; I+=['-loop','1','-framerate','30','-t',f'{e-s:.2f}','-i',f'/tmp/film/tx/{lg}{i:02d}.png']; f=0.9 if r[2]!="sub" else 0.35
        fc+=f"[{i+1}:v]format=rgba,fade=t=in:st=0:d={f}:alpha=1,fade=t=out:st={e-s-.35:.2f}:d=0.35:alpha=1,setpts=PTS+{s:.2f}/TB[t{i}];[{last}][t{i}]overlay=0:0:eof_action=pass:enable='between(t,{s:.2f},{e:.2f})'[o{i}];"; last=f'o{i}'
    fc+=f"[{last}]fade=t=out:st=87.8:d=1.2,format=yuv420p,split[x][y];[y]scale=1280:720:flags=lanczos[z]"
    au=['-map',f'{len(T)+1}:a','-af','loudnorm=I=-15:TP=-1.5:LRA=11','-ar','44100','-c:a','aac','-movflags','+faststart','-t','89']
    subprocess.run(['ffmpeg','-v','error','-y',*I,'-i',f'/tmp/film/a_{lg}.wav','-filter_complex',fc,'-map','[x]',*au,'-b:a','192k','-c:v','libx264','-crf','20','-preset','medium',f'/tmp/film/Hotel-film-{lg}.mp4','-map','[z]',*au,'-b:a','128k','-c:v','libx264','-crf','25','-preset','medium','-g','60',f'/tmp/film/guest-{lg}.mp4'],check=True); print(lg,flush=True)
