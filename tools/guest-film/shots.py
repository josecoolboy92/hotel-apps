import subprocess,os
from concurrent.futures import ThreadPoolExecutor
B=3.5; W="scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,setsar=1"
warm="colorbalance=rs=.05:gs=.0:bs=-.07:rm=.05:bm=-.06:rh=.03:bh=-.07"
def g(gam=1,sat=.92,con=1.05,w=1): return ",".join([f"eq=gamma={gam}:saturation={sat}:contrast={con}"]+[warm]*w)
S='/tmp/film/st/'; C='/tmp/film/'
# name, file, in-point, length, speed(>1 slower), grade, fadein, fadeout
L=[('01','c2.mp4',0.0,B,1.38,'null',.35,0)]
L=[('00','c1.mp4',0,7,1,'HOLD',1.2,0),('02','c1.mp4',4.1,B,1,'eq=gamma=1.12',0,0),('03','c1.mp4',7.7,B,1,'null',0,0),('04','c1.mp4',11.62,B,1.02,'null',0,.35),
('05','c2.mp4',0,B,1.37,'null',.35,0),('06','c2.mp4',2.95,B,1,'null',0,0),('07','c2.mp4',7.7,B,1,'null',0,0),('08','c2.mp4',11.5,B,1,'null',0,.35),
('09','st/35405361.mp4',.3,B,1,g(1.55,1,1.08,0),.35,0),('10','st/6030349.mp4',9.5,B,1,g(.95,.95,1.05,2),0,0),
('11','st/4298171.mp4',14.2,B,1,g(.88,.92,1.06,1),0,0),('12','st/4298650.mp4',7.2,B,1,g(.86,.92,1.07,1),0,.35),
('13','st/9472830.mp4',0.2,B,1,g(.84,.9,1.08,1),.35,0),('14','st/6466343.mp4',15,B,1,g(1.02,.95,1.05,1),0,0),
('15','st/10558373.mp4',1.5,B,1,g(.82,.9,1.08,1),0,0),('16','st/6739355.mp4',2.5,B,1,g(.95,1,1.05,1),0,.35),
('17','st/5804942.mp4',1.2,B,1,g(.88,.95,1.07,1),.35,0),('18','st/4920223.mp4',1.6,B,1,g(.88,.92,1.06,1),0,0),
('19','st/7303017.mp4',1.5,B,1,g(.82,1.1,1.1,2),0,0),('20','st/6496254.mp4',7.5,B,1,g(.84,.95,1.07,1),0,.35),
('21','st/15671645.mp4',10.9,B,1,g(1.3,1,1,1),.35,0),('22','st/9520433.mp4',7.5,B,1,g(.95,.95,1.05,1),0,.5),
('23','c1.mp4',0,8.5,1,'END',.6,1.6)]
def run(s):
    n,f,t,d,sp,gr,fi,fo=s; N=round(d*30); out=f'/tmp/film/sh/{n}.mp4'
    if int(n)<11 or int(n) in(14,16,23): return
    if gr=='HOLD': vf=f"trim=0:4.02,setpts=PTS-STARTPTS,fps=30,tpad=start_duration=2.98:start_mode=clone,{W}"
    elif gr=='END':
        subprocess.run(['ffmpeg','-v','error','-y','-ss','3.95','-i',C+f,'-frames:v','1','-vf','scale=3840:-2:flags=lanczos,gblur=sigma=1',C+'end.png'],check=True)
        vf=f"zoompan=z='1+0.12*on/{N}':x='(iw-iw/zoom)*.5':y='(ih-ih/zoom)*.42':d={N}:s=1920x1080:fps=30,setsar=1"
    else: vf=f"trim=start={t}:duration={d/sp+.3},setpts=(PTS-STARTPTS)*{sp},"+(f"minterpolate=fps=30:mi_mode=mci," if sp>1.2 else "fps=30,")+f"{W},{gr}"
    vf+=",vignette=PI/7,noise=alls=4:allf=t"
    if fi: vf+=f",fade=t=in:st=0:d={fi}"
    if fo: vf+=f",fade=t=out:st={d-fo}:d={fo}"
    subprocess.run(['ffmpeg','-v','error','-y','-i',C+('end.png' if gr=='END' else f),'-vf',vf+",tpad=stop_duration=1:stop_mode=clone,format=yuv420p",'-an','-frames:v',str(N),'-r','30','-c:v','libx264','-crf','15','-preset','veryfast','-g','60',out+'.t.mp4'],check=True); os.rename(out+'.t.mp4',out)
if __name__=='__main__':
    with ThreadPoolExecutor(2) as p: list(p.map(run,L))
    open('/tmp/film/sh/all.txt','w').write(''.join(f"file '/tmp/film/sh/{s[0]}.mp4'\n" for s in L))
    print(sum(s[3] for s in L))
