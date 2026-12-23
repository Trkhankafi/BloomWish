// Soft cumulus clouds by marching through a cloud of noise. Output: white with alpha; shadows are thinner, so the sky colour shows in them.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
static uint32_t H(int x,int y,int z,uint32_t s){uint32_t h=s*374761393u+x*668265263u+y*2147483647u+z*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float R(int x,int y,int z,uint32_t s){return (H(x,y,z,s)&0xffff)/65535.f;}
static float vn(float x,float y,float z,uint32_t s){int X=floorf(x),Y=floorf(y),Z=floorf(z);float a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define L(p,q,t) ((p)+((q)-(p))*(t))
 return L(L(L(R(X,Y,Z,s),R(X+1,Y,Z,s),a),L(R(X,Y+1,Z,s),R(X+1,Y+1,Z,s),a),b),L(L(R(X,Y,Z+1,s),R(X+1,Y,Z+1,s),a),L(R(X,Y+1,Z+1,s),R(X+1,Y+1,Z+1,s),a),b),c);}
static float wor(float x,float y,float z,uint32_t s){int X=floorf(x),Y=floorf(y),Z=floorf(z);float m=9;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){float dx=X+i+R(X+i,Y+j,Z+k,s)-x,dy=Y+j+R(X+i,Y+j,Z+k,s+7)-y,dz=Z+k+R(X+i,Y+j,Z+k,s+13)-z;float d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return sqrtf(m);}
static int NB;static float B[64][4];static uint32_t S;
static float shape(float x,float y,float z){float d=0;for(int i=0;i<NB;i++){float dx=(x-B[i][0]),dy=(y-B[i][1]),dz=(z-B[i][2]),r=B[i][3];float q=1-(dx*dx+dy*dy+dz*dz)/(r*r);if(q>0)d+=q*q;}float b=(y+.42f)/.16f;b=b<0?0:b>1?1:b;return d*b;}
static float den(float x,float y,float z,int fine){float d=shape(x,y,z);if(d<=.01f)return 0;d=d>1.15f?1.15f:d;
 float wx=x+.06f*vn(x*5,y*5,z*5,S+21),wy=y+.06f*vn(x*5+9,y*5,z*5,S+22);
 float n=.52f*(1-wor(wx*3.4f,wy*3.4f,z*3.4f,S))+.30f*(1-wor(wx*7.5f,wy*7.5f,z*7.5f,S+5));
 n+= fine? .13f*(1-wor(wx*16,wy*16,z*16,S+6))+.05f*vn(x*42,y*42,z*42,S+9) : .10f;
 float v=d-(1-n)*1.32f;v*=5.f;return v<0?0:v>1?1:v;}
int main(int c,char**a){int W=atoi(a[1]),Hh=atoi(a[2]);S=atoi(a[3]);srand(S*77+5);
 float asp=(float)W/Hh;NB=26;for(int i=0;i<NB;i++){float t=(float)rand()/RAND_MAX*2-1;float e=1-fabsf(t)*.86f;B[i][0]=t*asp*.60f;B[i][3]=.20f+.34f*e*((float)rand()/RAND_MAX*.6f+.5f);B[i][1]=-.30f+B[i][3]*.55f+e*e*((float)rand()/RAND_MAX)*.46f;B[i][2]=((float)rand()/RAND_MAX-.5f)*.5f;}
 float sx=-.50f,sy=.74f,sz=-.45f,l=sqrtf(sx*sx+sy*sy+sz*sz);sx/=l;sy/=l;sz/=l;
 unsigned char*o=malloc(W*Hh*2);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<Hh;j++)for(int i=0;i<W;i++){float x=((i+.5f)/W*2-1)*asp,y=1-(j+.5f)/Hh*2;y*=.95f;float T=1,lum=0;float dz=2.0f/90;for(int k=0;k<90&&T>.01f;k++){float z=-1+(k+.5f)*dz;float d=den(x,y,z,1);if(d<=0)continue;
   float od=0;for(int q=1;q<=7;q++){float t=q*.055f;od+=den(x+sx*t,y+sy*t,z+sz*t,0)*.055f;}
   float li=.84f*expf(-od*15.f)+.16f*expf(-od*3.0f);float pw=1-expf(-d*3);li=li*(.55f+.45f*pw);float amb=.30f+.32f*(y+.5f);float e=d*dz*21;float t=expf(-e);lum+=T*(1-t)*(li*1.28f+amb*.50f);T*=t;}
  float al=1-T,br=al>1e-3f?lum/al:0;br=br>1?1:br<0?0:br;o[(j*W+i)*2]=(unsigned char)(255*br);o[(j*W+i)*2+1]=(unsigned char)(255*al);}
 fwrite(o,2,W*Hh,stdout);return 0;}
