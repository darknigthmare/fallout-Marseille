/* Atmosphère : modèle pur, sans DOM ni WebGL. Une seule position du soleil, un
   seul vent et un seul état météo alimentent ciel, nuages, ombres et brouillard.
   Repère du jeu : +x est, +y haut, -z nord. */
const MistralSky=(()=>{
 const DEG=Math.PI/180,LAT=43.3*DEG,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 const RG=6360,RA=6460,BR=[5.8e-3,13.5e-3,33.1e-3],BO=[.65e-3,1.88e-3,.085e-3],BM=4e-3,SUN=20;
 /* L'heure du jeu est l'heure solaire ; la saison n'existe pas dans la campagne :
    déclinaison fixe de fin d'été. */
 function body(hour,declination){const H=(hour-12)*15*DEG,d=declination*DEG;return[-Math.cos(d)*Math.sin(H),Math.sin(LAT)*Math.sin(d)+Math.cos(LAT)*Math.cos(d)*Math.cos(H),-(Math.cos(LAT)*Math.sin(d)-Math.sin(LAT)*Math.cos(d)*Math.cos(H))];}
 const sun=hour=>body(hour,9),moon=hour=>body(hour+13.2,14);
 /* Direction vers laquelle souffle le vent. Mistral : du nord-nord-ouest ; la
    pluie arrive par le sud-est (marin). */
 const WEATHER={
  clear:{cover:.36,density:.75,wind:[4,3],haze:1,precip:0,rad:0,cirrus:.35},
  mistral:{cover:.17,density:.6,wind:[7,20],haze:.45,precip:0,rad:0,cirrus:.6},
  haze:{cover:.24,density:.45,wind:[1.5,-1],haze:5,precip:0,rad:0,cirrus:.25},
  cloudy:{cover:.70,density:1,wind:[-5,-4],haze:1.6,precip:0,rad:0,cirrus:.5},
  rain:{cover:.90,density:1.35,wind:[-9,-8],haze:3.2,precip:1,rad:0,cirrus:0},
  radstorm:{cover:.96,density:1.7,wind:[-14,-9],haze:4,precip:.45,rad:1,cirrus:0}
 };
 const goal=type=>WEATHER[type]||WEATHER.clear;
 function weather(type){const g=goal(type);return{...g,wind:g.wind.slice(),wet:g.precip,offset:[0,0],type};}
 /* Fronts de ~25 s ; le sol sèche beaucoup plus lentement qu'il ne se mouille. */
 function advance(w,type,dt){
  const g=goal(type),k=1-Math.exp(-clamp(dt,0,.25)/8);w.type=type;
  for(const p of['cover','density','haze','precip','rad','cirrus'])w[p]=mix(w[p],g[p],k);
  for(const i of[0,1]){w.wind[i]=mix(w.wind[i],g.wind[i],k);w.offset[i]+=w.wind[i]*clamp(dt,0,.25);}
  w.wet=mix(w.wet,w.precip>.15?1:0,1-Math.exp(-clamp(dt,0,.25)/(w.precip>.15?6:70)));return w;
 }
 function path(r,mu,R){return-r*mu+Math.sqrt(Math.max(0,r*r*(mu*mu-1)+R*R));}
 function hitsGround(r,mu){return mu<0&&r*r*(mu*mu-1)+RG*RG>=0;}
 const phaseR=c=>3/(16*Math.PI)*(1+c*c),phaseM=(c,g=.76)=>(1-g*g)/(4*Math.PI*Math.pow(1+g*g-2*g*c,1.5));
 /* Table d'épaisseur optique altitude × zénith : évite l'intégrale imbriquée. */
 const TH=24,TM=48;let depths=null;
 function depthTable(){if(depths)return depths;depths=new Float32Array(TH*TM*3);
  for(let j=0;j<TH;j++)for(let i=0;i<TM;i++){const h=100*(j/(TH-1))**2,r=RG+h,mu=mix(-.25,1,i/(TM-1)),o=(j*TM+i)*3;
   if(hitsGround(r,mu)){depths[o]=depths[o+1]=depths[o+2]=1e4;continue;}
   const l=path(r,mu,RA),n=24;let a=0,b=0,c=0;for(let k=0;k<n;k++){const t=l*((k+.5)/n)**2,dt=l*(2*(k+.5)/n)/n,hh=Math.sqrt(r*r+t*t+2*r*mu*t)-RG;a+=Math.exp(-hh/8)*dt;b+=Math.exp(-hh/1.2)*dt;c+=Math.max(0,1-Math.abs(hh-25)/15)*dt;}
   depths[o]=a;depths[o+1]=b;depths[o+2]=c;}
  return depths;}
 function transmittance(h,mu,haze=1,out=[0,0,0]){const t=depthTable(),x=clamp((mu+.25)/1.25,0,1)*(TM-1),y=Math.sqrt(clamp(h/100,0,1))*(TH-1),i=Math.min(TM-2,x|0),j=Math.min(TH-2,y|0),u=x-i,v=y-j,d=[0,0,0];
  for(let k=0;k<3;k++)d[k]=mix(mix(t[(j*TM+i)*3+k],t[(j*TM+i+1)*3+k],u),mix(t[((j+1)*TM+i)*3+k],t[((j+1)*TM+i+1)*3+k],u),v);
  for(let k=0;k<3;k++)out[k]=Math.exp(-(BR[k]*d[0]+BM*1.1*haze*d[1]+BO[k]*d[2]));return out;}
 function radiance(dir,s,haze,out=[0,0,0]){
  const r=RG+.15,mu=Math.max(dir[1],.002),l=path(r,mu,RA),c=dir[0]*s[0]+dir[1]*s[1]+dir[2]*s[2],pr=phaseR(c),pm=Math.min(phaseM(c),1.6),n=16,od=[0,0,0],T=[0,0,0];out[0]=out[1]=out[2]=0;
  for(let k=0;k<n;k++){const t=l*((k+.5)/n)**2,dt=l*(2*(k+.5)/n)/n,rr=Math.sqrt(r*r+t*t+2*r*mu*t),h=rr-RG,dr=Math.exp(-h/8),dm=Math.exp(-h/1.2)*haze,oz=Math.max(0,1-Math.abs(h-25)/15),smu=(r*s[1]+t*c)/rr;transmittance(h,smu,haze,T);
   for(let i=0;i<3;i++){const ext=BR[i]*dr+BM*1.1*dm+BO[i]*oz,tv=Math.exp(-(od[i]+ext*dt*.5)),scatter=BR[i]*dr*pr+BM*dm*pm,multi=(BR[i]*dr+BM*dm)*.055*Math.max(0,Math.min(1,s[1]*4+.55));out[i]+=SUN*tv*dt*(T[i]*scatter+multi*(.35+.65*T[i]));od[i]+=ext*dt;}}
  return out;}
 /* Table du ciel relative au soleil : u = racine de l'écart azimutal, v = racine
    de la hauteur ; la précision va là où le ciel varie le plus. */
 const LW=48,LH=32;
 function lut(s,haze,data=new Float32Array(LW*LH*4)){const hs=Math.hypot(s[0],s[2])||1,sx=s[0]/hs,sz=s[2]/hs,o=[0,0,0];
  for(let j=0;j<LH;j++){const y=(j/(LH-1))**2,q=Math.sqrt(1-y*y);for(let i=0;i<LW;i++){const u=i/(LW-1),c=1-2*u*u,n=Math.sqrt(Math.max(0,1-c*c));radiance([(sx*c-sz*n)*q,y,(sz*c+sx*n)*q],s,haze,o);const k=(j*LW+i)*4;data[k]=o[0];data[k+1]=o[1];data[k+2]=o[2];data[k+3]=1;}}return data;}
 /* Irradiance du dôme et couleur d'horizon, tirées de la même table. */
 function ambient(data){const sky=[0,0,0],hor=[0,0,0];let w=0,v=0;for(let j=0;j<LH;j++){const y=(j/(LH-1))**2,dy=2*j/(LH-1)/(LH-1);for(let i=0;i<LW;i++){const u=i/(LW-1),da=u/Math.sqrt(Math.max(.02,1-(1-2*u*u)**2)),k=(j*LW+i)*4,a=y*dy*da,b=j>1&&j<8?da:0;w+=a;v+=b;for(let c=0;c<3;c++){sky[c]+=data[k+c]*a;hor[c]+=data[k+c]*b;}}}return{sky:sky.map(x=>x/w*Math.PI),horizon:hor.map(x=>x/v)};}
 /* Cascade : sphère englobante d'une tranche, calée sur le texel de la carte. */
 function cascade(cam,f,k,near,far,L,size){
  const z=Math.min(far,(near+far)/2*(1+k*k)),r=Math.ceil(Math.hypot(far-z,far*k)*4)/4,c=cam.map((v,i)=>v+f[i]*z),rl=Math.hypot(L[2],L[0])||1,right=[L[2]/rl,0,-L[0]/rl],up=[L[1]*right[2]-L[2]*right[1],L[2]*right[0]-L[0]*right[2],L[0]*right[1]-L[1]*right[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],texel=2*r/size,snap=v=>Math.floor(v/texel)*texel;
  return{r,texel,right,up,L:L.slice(),cx:snap(dot(c,right)),cy:snap(dot(c,up)),top:dot(c,L)+r+260,range:2*r+300};}
 /* Matrice relative à la caméra : les translations de plusieurs kilomètres sont
    soustraites en double précision, jamais dans le shader. */
 function cascadeMatrix(c,cam){const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],m=new Float32Array(16);
  for(let i=0;i<3;i++){m[i*4]=c.right[i]/c.r;m[i*4+1]=c.up[i]/c.r;m[i*4+2]=-2*c.L[i]/c.range;}
  m[12]=(dot(cam,c.right)-c.cx)/c.r;m[13]=(dot(cam,c.up)-c.cy)/c.r;m[14]=2*(c.top-dot(cam,c.L))/c.range-1;m[15]=1;return m;}
 /* Sphère relative à la caméra contre pyramide de vue ; faux positifs admis. */
 function visible(p,r,view,far){const z=p[0]*view.f[0]+p[1]*view.f[1]+p[2]*view.f[2];if(z<-r||z-r>far)return false;const x=Math.abs(p[0]*view.r[0]+p[1]*view.r[1]+p[2]*view.r[2]),y=Math.abs(p[0]*view.u[0]+p[1]*view.u[1]+p[2]*view.u[2]);return x*view.cx-z*view.sx<=r&&y*view.cy-z*view.sy<=r;}
 function view(f,right,up,tx,ty){const hx=Math.hypot(1,tx),hy=Math.hypot(1,ty);return{f,r:right,u:up,cx:1/hx,sx:tx/hx,cy:1/hy,sy:ty/hy};}
 return{SUN,LW,LH,WEATHER,sun,moon,weather,advance,transmittance,radiance,lut,ambient,cascade,cascadeMatrix,visible,view};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralSky;
