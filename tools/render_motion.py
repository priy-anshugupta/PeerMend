"""Render the site's original looping fiber sculpture. Run from the project root."""
import sys, subprocess
from pathlib import Path
import cv2 as cv
import numpy as np
import imageio_ffmpeg as ff
from math import pi, cos, sin
out = Path('public/art')
out.mkdir(exist_ok=True)
W,H = 1280,1120
TAU=2*pi
def unit(x): return x/np.linalg.norm(x,axis=-1,keepdims=True)
rng=np.random.default_rng(42)
count=248
radius=rng.uniform(.91,1.01,(count,1))
radius[::9]+=rng.uniform(.02,.2,(len(radius[::9]),1))
offset=rng.random((count,1))*TAU
def calc(t):
    return np.stack([np.sin(t)+2.05*np.sin(2*t),np.cos(t)-2.05*np.cos(2*t),-1.22*np.sin(3*t)],-1)
def render(phase,style=0):
    t=np.linspace(0,TAU,601)[None,:]
    center=calc(t)
    tangent=unit(calc(t+.001)-calc(t-.001))
    side=unit(np.cross(tangent,[0,0,1]))
    up=unit(np.cross(side,tangent))
    angle=np.linspace(0,TAU,count,endpoint=False)[:,None]+np.sin(3*t+phase)*.77+2*t+phase
    angle+=.09*np.sin(10*angle+.35*np.cos(phase))+.02*np.cos(6*t+offset)
    normal=side*np.cos(angle[...,None])+up*np.sin(angle[...,None])
    r=radius*(.685+.105*np.sin(3*t-phase)+.058*np.cos(t+phase)+.035*np.sin(4*t-offset+phase))
    pos=center+normal*r[...,None]
    x=.48+.27*sin(phase)
    y=.24+.32*cos(phase)
    z=-.43+.16*cos(phase)
    if style:x,y,z=.92,1.1,-.88
    rot=np.array([[1,0,0],[0,cos(x),-sin(x)],[0,sin(x),cos(x)]])@np.array([[cos(y),0,sin(y)],[0,1,0],[-sin(y),0,cos(y)]])@np.array([[cos(z),-sin(z),0],[sin(z),cos(z),0],[0,0,1]])
    pos=pos@rot
    normal=normal@rot
    center=center@rot
    # floating strands rotate around the same moving knot
    coords=pos[:,:,:2]*(1+pos[:,:,2:]*.026)
    coords-=(coords.max((0,1))+coords.min((0,1)))/2
    pts=(coords*(139 if not style else 265)*2+[W,H]).round().astype(np.int32)
    light=(normal@unit(np.array([-.5,-.8,.58]))+1)/2
    depth=np.clip(.58+pos[:,:,2]*.19,0,1)
    bronze=np.clip(.58+.82*np.cos(2*t+phase+.5)+.29*normal[:,:,0]+.13*normal[:,:,2],0,1)
    if style:bronze=1-bronze
    copper=np.stack([243+light*12,47+light**3*84,3+light**5*66],axis=-1)
    ink=np.stack([16+light**4*122,19+light**4*121,19+light**4*116],axis=-1)
    a=bronze[:,:,None]
    color=(a*copper+(1-a)*ink)*(.63+depth[:,:,None]*.41)
    shine=np.clip((light-.86)*5,0,1)**2
    color=color*(1-.48*shine[...,None])+255*.48*shine[...,None]
    color[::21]=[255,98,25]
    img=np.full((H*2,W*2,3),250 if not style else 24,np.uint8)
    idx=(pos[:,::10,2][:,:-1]+pos[:,10::10,2]).argsort(axis=None)
    for k in idx:
        i,j=divmod(int(k),60)
        cv.polylines(img,[pts[i,j*10:j*10+11]],False,tuple(map(int,color[i,j*10+5,::-1])),1 if i%9==0 else 2,cv.LINE_AA)
    for i in range(0,count,9):
        for j in range(i%21,600,24):
            cv.circle(img,tuple(pts[i,j]),3,(12,78,245) if i%2 else (42,42,48),-1,cv.LINE_AA)
    return cv.resize(img,(W,H),interpolation=cv.INTER_AREA)
def still():
    for i,a in enumerate([0,1.57,3.14,4.71]):
        cv.imwrite(str(out/('test%d.webp'%i)),cv.resize(render(a),(600,525)),[cv.IMWRITE_WEBP_QUALITY,93])
if __name__=='__main__':
    if 'test' in sys.argv:still();sys.exit()
    cv.imwrite(str(out/'orbit.webp'),render(0),[cv.IMWRITE_WEBP_QUALITY,94])
    cv.imwrite(str(out/'circuit.webp'),render(2,1),[cv.IMWRITE_WEBP_QUALITY,92])
    master=Path('tools/masters')
    master.mkdir(exist_ok=True)
    writer=subprocess.Popen([ff.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','24','-i','-','-an','-vcodec','libx264','-threads','4','-preset','fast','-vf','scale=1088:952','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(master/'orbit.mp4')],stdin=subprocess.PIPE)
    for n in range(288):
        writer.stdin.write(render(TAU*n/288).tobytes())
        if n%48==0:print(n,flush=True)
    writer.stdin.close()
    if writer.wait(): sys.exit(1)
    for filename,width,height,quality in [('orbit.mp4',864,756,26),('orbit-small.mp4',608,532,25)]:
        subprocess.run([ff.get_ffmpeg_exe(),'-loglevel','error','-y','-i',str(master/'orbit.mp4'),'-an','-vcodec','libx264','-threads','3','-vf',f'scale={width}:{height}','-preset','medium','-crf',str(quality),'-movflags','+faststart',str(out/filename)],check=True)
