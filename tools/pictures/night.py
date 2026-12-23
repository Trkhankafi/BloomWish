"""Stars, moon and crescent moon. The star picture is black where there is no star; the page adds it to the sky."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','img','')
r=np.random.default_rng(8)
def fb(h,w,s,seed,o=5):
    q=np.random.default_rng(seed); out=np.zeros((h,w))
    for k in range(o):
        n=G(q.random((h,w)),s/2**k,mode='wrap'); out+=(n-n.mean())/n.std()/2**k
    return out/1.94
# ---- stars, with a faint band of light
W,H=1600,900
yy,xx=np.mgrid[0:H,0:W]
band=np.exp(-(((yy-H*.40)+(xx-W*.5)*.34)/150.)**2)
neb=np.clip(band*(.55+.45*fb(H,W,60,1))*(.8+.4*fb(H,W,18,2)),0,1.4)
rgb=np.zeros((H,W,3)); rgb+=neb[...,None]*np.array([.20,.21,.36])*.62
star=np.zeros((H,W,3))
n=2600
x=r.random(n)*W; y=r.random(n)*H
keep=r.random(n)<(.42+.58*band[y.astype(int),x.astype(int)])
mag=r.pareto(2.2,n)*.16+.05
for X,Y,m in zip(x[keep],y[keep],mag[keep]):
    c=np.array([[1,.93,.84],[.86,.92,1],[1,1,1]][r.integers(3)])
    s=.55+min(m,1.2)*.75; R=int(3+s*4); xi,yi=int(X),int(Y)
    ys=np.arange(max(0,yi-R),min(H,yi+R+1)); xs=np.arange(max(0,xi-R),min(W,xi+R+1))
    d=((xs[None]-X)**2+(ys[:,None]-Y)**2)
    g=np.exp(-d/(2*s*s*.45))*min(1.,.22+m*1.5)+np.exp(-np.sqrt(d)/(1.6*s+.4))*min(m,.9)*.20
    star[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]+=g[...,None]*c
rgb=np.clip(rgb+star,0,1)
rgb=np.clip(G(rgb,(0,0,0)),0,1)
im=Image.fromarray((rgb*255+.5).astype(np.uint8),'RGB'); im.save(OUT+'stars.webp','WEBP',quality=58,method=6); print('stars',os.path.getsize(OUT+'stars.webp'))
# ---- the moon: grey seas, craters, light from one side
N=420
yy,xx=np.mgrid[0:N,0:N]; X=(xx-N/2+.5)/(N/2*.96); Yy=-(yy-N/2+.5)/(N/2*.96)
rr=X**2+Yy**2; Z=np.sqrt(np.clip(1-rr,0,1))
sea=np.clip(.5+.62*fb(N,N,34,5,5)+.22*np.exp(-((X+.25)**2+(Yy-.35)**2)/.12)-.25*np.exp(-((X-.1)**2+(Yy+.55)**2)/.2),0,1)
hgt=fb(N,N,9,6,4)*.0016+fb(N,N,2.2,7,3)*.0006
q=np.random.default_rng(3); ray=np.zeros((N,N))
for k in range(210):
    cx,cy=q.random(2)*2-1; R=.012+.05*q.random()**3.2
    if cx*cx+cy*cy>.9: continue
    d=np.hypot(X-cx,Yy-cy)/R
    hgt+=np.where(d<1,-.10*R*(1-d**2),0)+.055*R*np.exp(-((d-1.05)/.25)**2)
    if k%31==0: ray+=.35*np.exp(-d/3.2)
gy,gx=np.gradient(hgt,2/N)
def moon(sun,name,size):
    nx,ny,nz=X-gx*1.0,Yy+gy*1.0,Z
    l=np.sqrt(nx**2+ny**2+nz**2); s=np.array(sun,float); s/=np.linalg.norm(s)
    li=np.clip((nx*s[0]+ny*s[1]+nz*s[2])/l,0,1)**.75
    alb=.92-.44*sea+ray*.12+.05*fb(N,N,3,9,3)
    c=(alb*li)[...,None]*np.array([1.06,1.0,.88])+.018*np.array([.6,.7,1])
    al=np.clip((1-np.sqrt(rr))*N/2*.96,0,1)*np.clip(li*2.6,0,1)
    im=Image.fromarray((np.clip(np.dstack([np.clip(c*1.12,0,1),al]),0,1)*255+.5).astype(np.uint8),'RGBA').resize((size,size),Image.LANCZOS)
    im.save(OUT+name,'WEBP',quality=80,method=6); print(name,os.path.getsize(OUT+name))
moon((-.45,.38,.80),'moon.webp',300); moon((-.86,-.20,-.50),'crescent.webp',360)
