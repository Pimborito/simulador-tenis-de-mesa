// Tela por posiciones (XPBD): cae sobre una percha analítica. gcc -O3 -march=native -ffast-math -shared -fPIC
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static float zp(float x){float k=fabsf(x)/.205f;return -.012f-.052f*powf(k,1.35f)-.016f;}
void caer(int n,float*X_,int m,int*E,float*L,float*Cm,int pasos,int sub,float roce,float gr,float grosor,int*vec,int nv,float viento,int semilla){
  V*X=(V*)X_,*P=malloc(n*sizeof(V)),*W=calloc(n,sizeof(V));float dt=1.f/60/sub;float*la=malloc(m*4);
  int H=1<<17,*cab=malloc(H*4),*sig=malloc(n*4);
  for(int s=0;s<pasos*sub;s++){float t=s*dt,am=s<pasos*sub*.7?.9985f:.992f;float vi=t<.5f*pasos/60?viento:0;
    for(int i=0;i<n;i++){P[i]=X[i];W[i].z-=gr*dt;if(vi){W[i].y+=vi*dt*sinf(9*X[i].x+5*t+semilla)*cosf(7*X[i].z+3*t);W[i].x+=vi*.5f*dt*sinf(8*X[i].z+4*t+semilla);}
      W[i].x*=am;W[i].y*=am;W[i].z*=am;X[i].x+=W[i].x*dt;X[i].y+=W[i].y*dt;X[i].z+=W[i].z*dt;}
    for(int e=0;e<m;e++){V*a=X+E[2*e],*b=X+E[2*e+1];float dx=a->x-b->x,dy=a->y-b->y,dz=a->z-b->z,d=sqrtf(dx*dx+dy*dy+dz*dz)+1e-9f,c=d-L[e];float al=Cm[e]/(dt*dt);float k=-c/(2+al)/d;a->x+=dx*k;a->y+=dy*k;a->z+=dz*k;b->x-=dx*k;b->y-=dy*k;b->z-=dz*k;}
    if(s%4==0&&grosor>0){float c=grosor*1.01f;memset(cab,-1,H*4);
      #define HH(a,b,q) (((unsigned)((a)*73856093)^(unsigned)((b)*19349663)^(unsigned)((q)*83492791))&(H-1))
      for(int i=0;i<n;i++){int a=floorf(X[i].x/c),b=floorf(X[i].y/c),q=floorf(X[i].z/c);int h=HH(a,b,q);sig[i]=cab[h];cab[h]=i;}
      for(int i=0;i<n;i++){int a=floorf(X[i].x/c),b=floorf(X[i].y/c),q=floorf(X[i].z/c);
        for(int u=-1;u<2;u++)for(int v=-1;v<2;v++)for(int w=-1;w<2;w++)for(int j=cab[HH(a+u,b+v,q+w)];j>=0;j=sig[j])if(j>i){float dx=X[i].x-X[j].x,dy=X[i].y-X[j].y,dz=X[i].z-X[j].z,d2=dx*dx+dy*dy+dz*dz;if(d2<grosor*grosor&&d2>1e-12f){int ve=0;for(int k=0;k<nv;k++)if(vec[i*nv+k]==j){ve=1;break;}if(ve)continue;float d=sqrtf(d2),k=.5f*(grosor-d)/d*.5f;X[i].x+=dx*k;X[i].y+=dy*k;X[i].z+=dz*k;X[j].x-=dx*k;X[j].y-=dy*k;X[j].z-=dz*k;
              }}}}
    for(int i=0;i<n;i++){float x=X[i].x;if(fabsf(x)<.216f){float k=fminf(1,fabsf(x)/.205f),a=.0125f+.009f*powf(k,1.5f)+.002f,b=.011f+.004f*(1-k)+.002f;if(fabsf(x)>.200f){float f=sqrtf(fmaxf(0,1-powf((fabsf(x)-.200f)/.016f,2)));a*=f;b*=f;if(f<.05f)goto fin;}
        float cy=.006f*k*k,y=X[i].y-cy,z=X[i].z-zp(x),r=sqrtf(y*y/(a*a)+z*z/(b*b));if(r<1){float q=1/fmaxf(r,1e-3f);X[i].y=cy+y*q;X[i].z=zp(x)+z*q;float fx=X[i].x-P[i].x,fy=X[i].y-P[i].y,fz=X[i].z-P[i].z;X[i].x-=fx*roce;X[i].y-=fy*roce;X[i].z-=fz*roce;}}
      fin:;W[i].x=(X[i].x-P[i].x)/dt;W[i].y=(X[i].y-P[i].y)/dt;W[i].z=(X[i].z-P[i].z)/dt;float v=sqrtf(W[i].x*W[i].x+W[i].y*W[i].y+W[i].z*W[i].z);if(v>3){float q=3/v;W[i].x*=q;W[i].y*=q;W[i].z*=q;}}
  }
  free(P);free(W);free(la);free(cab);free(sig);}
