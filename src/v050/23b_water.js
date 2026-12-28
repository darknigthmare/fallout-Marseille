/* Eau de surface. Contours : polygones IGN et OSM déjà chargés, jamais modifiés.
   Le relief LiDAR interpole au-dessus des bassins : à l'image seulement, le sol
   est retiré à l'intérieur de ces polygones. Physique et altitudes inchangées.
   Aucune bathymétrie : la teinte vient de la distance au rivage. */
const MistralWater=(()=>{
 /* Niveau d'un plan d'eau intérieur : dixième percentile du terrain sur son contour. */
 function level(heights){const h=heights.filter(Number.isFinite).sort((a,b)=>a-b);return h.length?h[Math.floor((h.length-1)*.1)]:null;}
 /* Berge verticale entre l'eau et le sol. skip(milieu) écarte les coupes de tuile. */
 function bank(rings,water,height,skip=()=>false,step=6){
  const vertices=[],faces=[];
  for(const ring of rings)for(let i=0,n=ring.length;i<n;i++){
   const a=ring[i],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6||skip([(a[0]+b[0])/2,(a[1]+b[1])/2],a,b))continue;
   const parts=Math.max(1,Math.ceil(l/step));let last=null;
   for(let k=0;k<=parts;k++){const x=a[0]+(b[0]-a[0])*k/parts,z=a[1]+(b[1]-a[1])*k/parts,h=height(x,z),top=Number.isFinite(h)&&h>water+.05?h:null,at=vertices.length;
    if(top!==null){vertices.push([x,water-1.2,z],[x,top,z]);if(last!==null)faces.push([last,at,at+1],[last,at+1,last+1]);last=at;}else last=null;}
  }
  return{vertices,faces};
 }
 /* Mer de vent : spectre JONSWAP étalé en direction, trois cascades de 128².
    wind en m/s. Le fetch (40 km) est une hypothèse d'image, pas une mesure. */
 const N=128,G=9.81,LENGTHS=[163,37,7.3],BANDS=[0,.62,3.1,1e9],FETCH=4e4;
 function energy(kx,kz,wind){const k=Math.hypot(kx,kz);if(k<1e-6)return 0;const u=Math.max(2.2,Math.hypot(...wind)),w=Math.sqrt(G*k),wp=22*Math.cbrt(G*G/(u*FETCH)),a=.076*(u*u/(FETCH*G))**.22,r=Math.exp(-((w-wp)**2)/(2*(w<=wp?.07:.09)**2*wp*wp)),S=a*G*G/w**5*Math.exp(-1.25*(wp/w)**4)*3.3**r;
  const t=Math.atan2(kz,kx)-Math.atan2(wind[1],wind[0]),c=Math.cos(t),p=w<wp*1.4?4:2,norm=p===4?8/(3*Math.PI):2/Math.PI,D=c>0?norm*c**p:0;
  return S*(D*.93+.07/(2*Math.PI))*.5*Math.sqrt(G/k)/k*Math.exp(-((k*.012)**2));}
 /* RGBA par onde : h0(k), conj h0(−k). Tirage fixe : le vent change, pas la mer. */
 let noise=null;function gauss(){if(noise)return noise;let q=0x9e37;const v=()=>{q=q+0x6D2B79F5|0;let t=Math.imul(q^q>>>15,q|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};noise=new Float32Array(3*N*N*2);for(let i=0;i<noise.length;i+=2){const r=Math.sqrt(-2*Math.log(1-v()*.999999)),a=v()*2*Math.PI;noise[i]=r*Math.cos(a);noise[i+1]=r*Math.sin(a);}return noise;}
 function spectrum(wind,calm=1){const g=gauss(),out=new Float32Array(3*N*N*4),wave=i=>i<N/2?i:i-N;
  for(let c=0;c<3;c++){const dk=2*Math.PI/LENGTHS[c],h=new Float32Array(N*N*2);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const kx=wave(x)*dk,kz=wave(y)*dk,k=Math.hypot(kx,kz),i=y*N+x;if(k<BANDS[c]||k>=BANDS[c+1]||x===N/2||y===N/2)continue;const a=Math.sqrt(energy(kx,kz,wind)*dk*dk/4)*calm;h[i*2]=g[(c*N*N+i)*2]*a;h[i*2+1]=g[(c*N*N+i)*2+1]*a;}
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,m=(N-y)%N*N+(N-x)%N,o=(y*N*3+c*N+x)*4;out[o]=h[i*2];out[o+1]=h[i*2+1];out[o+2]=h[m*2];out[o+3]=-h[m*2+1];}}
  return out;}
 /* Somme directe, référence de contrôle pour la version GPU. */
 function height(data,c,x,z,t){const dk=2*Math.PI/LENGTHS[c],wave=i=>i<N/2?i:i-N;let sum=0;for(let y=0;y<N;y++)for(let i=0;i<N;i++){const o=(y*N*3+c*N+i)*4;if(!data[o]&&!data[o+1]&&!data[o+2]&&!data[o+3])continue;const kx=wave(i)*dk,kz=wave(y)*dk,w=Math.sqrt(G*Math.hypot(kx,kz))*t,C=Math.cos(w),S=Math.sin(w),re=data[o]*C-data[o+1]*S+data[o+2]*C+data[o+3]*S,im=data[o]*S+data[o+1]*C+data[o+3]*C-data[o+2]*S,p=kx*x+kz*z;sum+=re*Math.cos(p)-im*Math.sin(p);}return sum;}
 return{level,bank,energy,spectrum,height,N,LENGTHS,BANDS};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralWater;

if(typeof window!=='undefined'&&typeof v048Import==='function'){
 const v060Import=v048Import;v048Import=async function(w,resource,key,work){
  const record=await v060Import(w,resource,key,work);if(resource.source!=='base')return record;
  const bank=w.v047TerrainBank||V046.terrain,height=(x,z)=>v047Height(bank,x,z).height,n=2**resource.z,margin=.0008;
  // Une coupe de tuile n'est pas un rivage.
  const cut=p=>{const[lat,lon]=v015GeoUnproject(w.id,p[0],p[1]),t=v017LonLatToTile(lat,lon,resource.z),u=t.x-resource.x,v=t.y-resource.y;return Math.min(u,v,1-u,1-v)<margin;};
  for(const d of record.water){
   d.v060Sea=d.v051Water===true||d.geoProperties?.v051Water===true||MistralCityWater.ocean({props:d.geoProperties});
   if(!d.v060Sea){const level=MistralWater.level(d.rings[0].map(p=>height(p[0],p[1])));if(level!==null){d.pos[1]=level+.03;d.waterLevelBasis='MNT : dixième percentile du contour';}}
   // Traits de côte pour les embruns : contour source, sans les coupes de tuile.
   if(d.v060Sea)d.v060Shore=d.rings.flatMap(r=>r.map((p,i)=>{const q=r[(i+1)%r.length];return[p[0],p[1],q[0],q[1],d.pos[1]];}).filter(e=>Math.hypot(e[2]-e[0],e[3]-e[1])>.05&&!cut([(e[0]+e[2])/2,(e[1]+e[3])/2])));
   const b=MistralWater.bank(d.rings,d.pos[1],height,m=>cut(m));await work.checkpoint(4);if(!b.faces.length)continue;
   const q=v017PolyBounds(d.rings);
   record.draws.push({mesh:'geoSurface',pos:[q.cx,d.pos[1],q.cz],scale:[1,1,1],color:cMix(COLORS.limestone,COLORS.concrete,.45),...b,geoTile:key,v046Tile:key,geoLayer:'shore',v046GeometryId:'shore:'+d.v046GeometryId,shoreBasis:'Contour source ; hauteur du MNT',revision:0,alpha:1});
  }
  return record;
 };
}
/* Couches du rendu : sol percé par l'eau, eau intérieure, mer. */
function v060Layer(d){if(d.v046Terrain||['landcover','landuse','park'].includes(d.geoLayer))return'ground';if(d.geoLayer==='transportation')return'road';if(d.geoLayer==='leaf')return'leaf';if(d.v060Sea)return'sea';if(d.geoLayer==='water'||d.geoLayer==='waterway')return'water';return'solid';}

const V060_WATER_GLSL=(()=>{
 const mask=`uniform sampler2D uMask;uniform vec4 uMaskAt;
vec2 maskUV(vec3 r){return(r.xz-uMaskAt.xy)/uMaskAt.z+.5;}
bool drowned(vec3 r){vec2 u=maskUV(r);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return false;vec4 m=textureLod(uMask,u,0.);return m.r>.5&&(m.b>.5||abs(r.y+uMaskAt.w-m.g/m.r)<6.);}
`;
 const maskV='#version 300 es\nprecision highp float;layout(location=0)in vec4 a;uniform vec3 uTop;out vec2 v;void main(){v=a.zw;gl_Position=vec4((a.xy-uTop.xy)/uTop.z*2.,0.,1.);}';
 const maskF='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;void main(){o=vec4(1.,v.x,v.y,1.);}';
 const waves=`uniform highp sampler2DArray uSeaD,uSeaS;uniform vec2 uSea[3];uniform float uGrid,uOpen;
const float SL[3]=float[3](163.,37.,7.3);
float openness(vec2 u){vec4 m=textureLod(uMask,u,7.5);return mix(.16,1.,smoothstep(.72,1.,m.b))*smoothstep(0.,.75,textureLod(uMask,u,4.).b);}
`;
 const seaH='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;\nconst int N=128;const float SL[3]=float[3](163.,37.,7.3);',cm='vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}';
 const seaV='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 /* Deux champs réels par complexe : h+iDx, Dz+iDxz, hx+ihz, Dxx+iDzz. */
 const seaK=seaH+cm+`uniform sampler2D uH;uniform float uTime;layout(location=0)out vec4 a;layout(location=1)out vec4 b;vec2 im(vec2 v){return vec2(-v.y,v.x);}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);int c=q.x/N;ivec2 n=ivec2(q.x-c*N,q.y);vec2 k=vec2(n.x<N/2?n.x:n.x-N,n.y<N/2?n.y:n.y-N)*6.2831853/SL[c];float l=max(length(k),1e-6);vec4 h0=texelFetch(uH,q,0);float w=mod(sqrt(9.81*l)*uTime,6.2831853);vec2 e=vec2(cos(w),sin(w)),h=cm(h0.xy,e)+cm(h0.zw,vec2(e.x,-e.y));
 vec2 dx=im(h)*k.x/l,dz=im(h)*k.y/l;a=vec4(h+im(dx),dz+im(-h*k.x*k.y/l));b=vec4(im(h)*k.x+im(im(h)*k.y),-h*k.x*k.x/l+im(-h*k.y*k.y/l));}`;
 const seaF=seaH+cm+`uniform sampler2D uA,uB;uniform ivec2 uPass;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);int c=q.x/N,s=uPass.x,i=uPass.y==0?q.x-c*N:q.y,j=(i/(2*s))*s+i%s;ivec2 u=uPass.y==0?ivec2(c*N+j,q.y):ivec2(q.x,j),v=u+(uPass.y==0?ivec2(N/2,0):ivec2(0,N/2));float t=6.2831853*float(i%(2*s))/float(2*s);vec2 w=vec2(cos(t),sin(t));
 vec4 p=texelFetch(uA,v,0),r=texelFetch(uB,v,0);a=texelFetch(uA,u,0)+vec4(cm(p.xy,w),cm(p.zw,w));b=texelFetch(uB,u,0)+vec4(cm(r.xy,w),cm(r.zw,w));}`;
 const seaO=seaH+`uniform sampler2D uA,uB;uniform sampler2DArray uOld;uniform int uC;uniform float uFade;layout(location=0)out vec4 d;layout(location=1)out vec4 s;
void main(){ivec2 q=ivec2(gl_FragCoord.xy),u=ivec2(q.x+uC*N,q.y);vec4 a=texelFetch(uA,u,0),b=texelFetch(uB,u,0);const float C=1.15;float x=1.+C*b.z,z=1.+C*b.w,J=x*z-C*C*a.w*a.w;d=vec4(a.y*C,a.x,a.z*C,1.);vec2 g=clamp(b.xy/max(vec2(x,z),vec2(.35)),vec2(-3.),vec2(3.));s=vec4(g,dot(g,g),max(smoothstep(.80,.30,J),texelFetch(uOld,ivec3(q,uC),0).w*uFade));}`;
 return{mask,maskV,maskF,waves,seaV,seaK,seaF,seaO,
 vertex:(head,attrs)=>head+attrs+mask+waves+`out vec3 vR,vG;out vec2 vS;out float vO;
void main(){vec3 p;if(uGrid>.5&&uGrid<1.5){p=vec3(aPosition.x,-uMaskAt.w,aPosition.z);float q=length(p.xz)*.07;vS=p.xz;vO=openness(maskUV(p));for(int i=0;i<3;i++){float l=log2(max(q*128./SL[i]*1.4,1.));p+=textureLod(uSeaD,vec3((vS+uSea[i])/SL[i],float(i)),l).xyz*vO*(1.-smoothstep(4.,6.,l));}vG=vec3(0.,1.,0.);}
 else{p=turn(aPosition*i1.xyz)+i0.xyz;vG=aNormal;vO=.12;vS=p.xz;}
 vR=p;gl_Position=uVP*vec4(p,1.);}`,
 fragment:(head,common,shadow)=>head+common+shadow+mask+waves+`in vec3 vR,vG;in vec2 vS;in float vO;layout(location=0)out vec4 o;
uniform sampler2D uDetail,uBack,uBackZ;uniform vec3 uDetailCam,uF,uR,uU,uTint;uniform vec2 uTan,uNF,uEdge;uniform float uRain,uWind,uFlat,uFlatY;uniform vec4 uPool;uniform sampler2D uFlatC,uFlatZ;uniform mat4 uVP;uniform vec4 uWake[6];uniform vec2 uHull[6];
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
vec2 rip(vec2 p){return texture(uDetail,p).xy-.5;}
void main(){
 vec2 mu=maskUV(vR);vec4 m0=textureLod(uMask,mu,0.);bool pool=uGrid>1.5;if(uGrid>.5&&!pool&&m0.b<.5)discard;
 float dist=length(vR),px=dist*uTan.y*.0028/max(abs(vR.y)/dist,.05);vec3 V=-vR/max(dist,1e-4);
 vec2 g=vec2(0.);float crest=0.,lost=0.,white=0.;
 for(int i=0;i<3;i++){vec3 at=vec3((vS+uSea[i])/SL[i],float(i));float k=i==2?mix(.38,1.,vO):vO;vec4 s=texture(uSeaS,at);g+=s.xy*k;lost+=max(s.z-dot(s.xy,s.xy),0.)*k*k;white+=s.w*(i==0?1.:i==1?.8:.3)*vO;crest+=textureLod(uSeaD,at,1.).y*vO;}
 vec2 w=vR.xz+uDetailCam.xz;float t=uTime,near=1./(1.+px*5.),amp=(.055+.10*min(uWind/16.,1.))*mix(.55,1.,vO)*uOpen;
 g+=(rip(w/16.+vec2(t*.017,t*.011))*.8+rip(w.yx/8.-vec2(t*.028,-t*.019))*.7+rip(w/4.+vec2(-t*.05,t*.043))*.6*near+rip(w.yx*.75+vec2(t*.11,-t*.08))*.4*near*near)*amp;
 if(uRain>.01&&dist<40.)for(int j=0;j<2;j++){vec2 c=w*(2.+float(j)*1.7)+float(j)*.37,f=fract(c)-.5;float h=fract(sin(dot(floor(c),vec2(12.99,78.23)))*43758.5),q=fract(t*1.2+h),l=length(f);g+=f/max(l,.02)*sin((l-q*.5)*40.)*smoothstep(.1,0.,abs(l-q*.5))*(1.-q)*uRain*.45*(1.-dist/40.);}
 // Sillages : bourrelet contre la coque, deux moustaches, remous d'hélice.
 float wake=0.;for(int i=0;i<6;i++){vec2 q=uHull[i];if(q.x<=0.)continue;vec4 k=uWake[i];vec2 d=vR.xz-k.xy,f=vec2(sin(k.z),-cos(k.z)),r=vec2(-f.y,f.x);float v=abs(k.w),b=-dot(d,f),c=dot(d,r),e=length(vec2(b/q.x,c/q.y)),a=b+q.x,s=clamp(v*.4,0.,1.);
  wake+=smoothstep(1.32,1.02,e)*(.22+.5*s);if(a>0.&&v>.3){float j=q.y*.55+a*.27,h=exp(-pow((abs(c)-j)/(.22+a*.045),2.))*exp(-a/(3.+v*3.2))*s,u=step(q.x*.7,b)*exp(-(b-q.x)/(2.5+v*2.4))*smoothstep(q.y*.75+b*.05,q.y*.2,abs(c))*s;wake+=h*.62+u*.85;g+=r*sign(c)*h*.32+vec2(sin(b*3.+t*6.),cos(c*4.-t*5.))*u*.10;}}
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(N,V),.02),rough=clamp(.045+sqrt(lost)*.7+.16*amp*(1.-near),.045,.4);
 // Rivage : moyennes du masque ; ni profondeur mesurée ni fond inventé.
 float s2=textureLod(uMask,mu,2.3).r,s4=textureLod(uMask,mu,4.6).r,s7=textureLod(uMask,mu,7.).b;if(pool){s2=s4=1.;s7=.15;}float shallow=1.-smoothstep(.55,1.,s4);
 float lit=max(uL.y,0.),shade=uSunC.g>1e-5?sunShadow(vR,vec3(0.,1.,0.),ign(gl_FragCoord.xy))*cloudShadow(vR):0.;
 vec3 light=uAmbS*.95+uSunC*lit*shade,deep=mix(vec3(.010,.060,.062),vec3(.004,.034,.062),s7),body=mix(deep,vec3(.030,.135,.125),shallow*.75)*uTint;
 body=mix(body,vec3(.045,.060,.048),uRain*.25);
 vec3 col=body*light*.42;
 float back=pow(max(dot(-V,normalize(uL+vec3(0.,-.25,0.)))*.5+.5,0.),4.);col+=vec3(.012,.085,.075)*uSunC*shade*back*clamp((crest-.12)*.9,0.,.5)*.5;
 // Objets immergés proches : absorption par l'épaisseur d'eau traversée.
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(uBackZ,0));float z=dot(vR,uF);vec2 ruv=clamp(uv+g*.05/(1.+z*.06),vec2(.001),vec2(.999));float bz=lin(textureLod(uBackZ,ruv,0.).r);if(bz<z){ruv=uv;bz=lin(textureLod(uBackZ,uv,0.).r);}
 float thick=(bz-z)*dist/max(z,.05);if(pool)thick+=1.1;vec3 through=exp(-max(thick,0.)*vec3(1.5,.62,.55));if(textureLod(uBackZ,ruv,0.).r<1.){vec3 under=textureLod(uBack,ruv,0.).rgb*vec3(.75,.95,.92),bp=vR*(bz/max(z,.05))+uDetailCam;float k=smoothstep(.02,.35,thick)*exp(-max(thick,0.)*.35)*min(uSunC.g*lit*.35,1.)*shade*(1.-smoothstep(30.,60.,dist));if(k>.01){vec2 c=bp.xz*.55+uL.xz*bp.y;under*=1.+k*(vec3(caustic(c,t),caustic(c+.012,t),caustic(c+.024,t))-.8);}col=mix(col,under,through*step(0.,thick));}
 // Réflexion : tracé dans l'image, ciel et nuages en repli.
 vec3 R=reflect(-V,N);R.y=max(R.y,.012);{float q=ign(gl_FragCoord.yx+17.)*6.2832,r=rough*rough*.9*ign(gl_FragCoord.xy+31.);R+=vec3(cos(q)*r*.5,abs(sin(q))*r,0.);}R=normalize(R);vec3 env=sky(R);
 if(uCover>.02){float cy=1750./max(R.y,.08);vec3 cp=vec3(uCloudCam.x,0.,uCloudCam.z)+R*cy;float cd=smoothstep(.0,.3,cloudDensity(vec3(cp.x,1750.,cp.z),.3,false))*smoothstep(.03,.22,R.y);env=mix(env,uAmbS*.27+uSunTop*.045*(1.-uAir.y),cd*.75);}
 float jit=ign(gl_FragCoord.xy),hit=0.;
 // Réflexion plane : scène redessinée en miroir, vagues par décalage de lecture.
 bool planar=uFlat>.5&&abs(vR.y-uFlatY)<1.2;if(planar){vec2 u=clamp(uv+vec2(dot(g,uR.xz),abs(dot(g,uF.xz))*.8+abs(dot(g,uR.xz))*.3)*.16/(1.+z*.010),vec2(.002),vec2(.998));if(textureLod(uFlatZ,u,0.).r<1.){vec3 q=textureLod(uFlatC,u,0.).rgb;float e=rough*22./float(textureSize(uFlatC,0).y);q=(q*2.+textureLod(uFlatC,u+vec2(0.,e),0.).rgb+textureLod(uFlatC,u-vec2(0.,e),0.).rgb)*.25;env=mix(env,min(q,vec3(60.)),1.-smoothstep(uEdge.x*.7,uEdge.y,z));}}vec3 ref=vec3(0.);float len=clamp(z*2.6+40.,60.,460.),prev=0.;
 if(!planar)for(int i=1;i<=SSR_STEPS;i++){float q=(float(i)-1.+jit)/float(SSR_STEPS),ray=len*q*q+.15;vec3 p=vR+R*ray;vec4 c=uVP*vec4(p,1.);vec2 u=c.xy/c.w*.5+.5;if(c.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;
  float d=textureLod(uBackZ,u,0.).r,gap=c.w-lin(d);if(d<1.&&gap>0.&&gap<max(1.2,(ray-prev)*2.+ray*.05)){float a=prev,b=ray;for(int k=0;k<5;k++){float h=(a+b)*.5;vec4 e=uVP*vec4(vR+R*h,1.);vec2 y=e.xy/e.w*.5+.5;if(e.w>lin(textureLod(uBackZ,y,0.).r))b=h;else a=h;}
   vec4 e=uVP*vec4(vR+R*b,1.);u=e.xy/e.w*.5+.5;vec2 q2=smoothstep(vec2(0.),vec2(.07),u)*smoothstep(vec2(0.),vec2(.07),1.-u);ref=min(textureLod(uBack,u,0.).rgb,vec3(60.));hit=q2.x*q2.y;break;}prev=ray;}
 env=mix(env,ref,hit);
 float F=.02+.98*pow(1.-nv,5.);F=mix(F,F*.62,clamp(rough*2.2,0.,1.));col=mix(col,env,F);
 vec3 H=normalize(uL+V);float a2=pow(rough,4.)+1e-6,nh=max(dot(N,H),0.),D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),fh=.02+.98*pow(1.-max(dot(H,V),0.),5.);
 col+=uSunC*min(D*fh*.25/max(nv,.12),14.)*max(dot(N,uL),0.)*shade;
 // Écume : bord animé, puis moutons quand le vent les justifie.
 vec4 n1=texture(uDetail,w/5.+vec2(t*.022,-t*.017)),n2=texture(uDetail,w.yx/1.7+g*.25-vec2(t*.03));float lace=smoothstep(.40,.72,n1.a*.55+n2.a*.55);
 float edge=(1.-smoothstep(.62,.97,s2+.10*sin(t*.9+n1.b*9.)))*(.10+.90*smoothstep(.1,.8,vO))*uOpen;if(pool){vec2 e=uPool.zw-abs(vR.xz-uPool.xy);edge=(1.-smoothstep(.15,1.1,min(e.x,e.y)+.25*sin(t*.9+n1.b*9.)))*.7;}float cap=clamp(white*1.25,0.,1.)*smoothstep(4.5,10.,uWind);
 // Rouleaux : lignes parallèles au rivage, qui avancent vers lui.
 float roll=pow(max(sin(s4*30.+t*.85+n1.b*2.6),0.),10.)*smoothstep(.52,.64,s4)*(1.-smoothstep(.80,.98,s4))*smoothstep(.30,.85,vO)*uOpen;
 float torn=smoothstep(.62-.55*cap,.90-.38*cap,n1.a*.55+n2.a*.60);
 float foam=clamp(edge*lace*1.2+cap*torn+roll*lace*.9+wake*(.30+lace*.95),0.,1.)*(uGrid>.5?1.:.35);col=mix(col,vec3(.62,.66,.66)*light*.32,foam*.85);
 vec3 dir=vR/max(dist,1e-4),hz=sky(normalize(vec3(dir.x,max(dir.y,.015),dir.z)));col=mix(col,hz*.82,1.-exp(-dist*uAir.x));col=mix(col,hz,smoothstep(uEdge.x,uEdge.y,length(vR.xz)));
 o=vec4(min(col,vec3(400.)),0.);}`};
})();

/* Masque vu du dessus, vagues et passe d'eau. Le masque suit la caméra par pas. */
const V060_SPAN=1536,V060_MASK=2048;
class V060Water{
 constructor(pipe){this.pipe=pipe;const gl=this.gl=pipe.gl;this.meshes=new Map();this.builds=0;
  const t=this.mask=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,11,gl.RGBA16F,V060_MASK,V060_MASK);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);
  const p=[],n=[],idx=[],A=180,R=112;for(let j=0;j<R;j++){const r=.35*1.0716**j;for(let i=0;i<A;i++){const a=(i+(j&1)*.5)/A*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r);n.push(0,1,0);if(j){const b=(j-1)*A,c=j*A,k=(i+1)%A;idx.push(b+i,c+i,b+k,b+k,c+i,c+k);}}}
  this.grid=pipe.r.createMesh({positions:p,normals:n,indices:idx});}
 mesh(record){let m=this.meshes.get(record);if(m)return m;const gl=this.gl,a=[];for(const d of record.water)for(const t of v018Triangulate(d.rings))for(const p of t)a.push(p[0],p[1],d.pos[1],d.v060Sea?1:0);
  m={buffer:gl.createBuffer(),n:a.length/4};gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);this.meshes.set(record,m);this.builds++;return m;}
 update(cam){const gl=this.gl,records=world?.v046Records,step=V060_SPAN/V060_MASK*64,x=Math.round(cam[0]/step)*step,z=Math.round(cam[2]/step)*step;
  if(this.records!==records||!this.at||Math.hypot(x-this.at[0],z-this.at[1])>=step*.9){
   const live=new Set(records?.values()||[]);for(const[r,m]of this.meshes)if(!live.has(r)){gl.deleteBuffer(m.buffer);this.meshes.delete(r);}
   this.records=records;this.at=[x,z];this.any=false;const list=[...live].filter(r=>r.water?.length).map(r=>this.mesh(r)).filter(m=>m.n);
   this.pipe.flat();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,V060_MASK,V060_MASK);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const p=this.pipe.program('masque',V060_WATER_GLSL.maskV,V060_WATER_GLSL.maskF);gl.useProgram(p.p);p.u.uTop([x,z,V060_SPAN]);
   gl.enableVertexAttribArray(0);for(const m of list){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,m.n);this.any=true;}gl.disableVertexAttribArray(0);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.mask);gl.generateMipmap(gl.TEXTURE_2D);}
  return{uMask:this.mask,uMaskAt:[this.at[0]-cam[0],this.at[1]-cam[2],V060_SPAN,cam[1]]};}
 /* Mer animée. Ordre : spectre à l'instant t, 7+7 passes de FFT, assemblage par cascade. */
 setup(){const gl=this.gl,N=MistralWater.N,p=this.pipe,array=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,8,gl.RGBA16F,N,N,3);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,k,v);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D_ARRAY,a.TEXTURE_MAX_ANISOTROPY_EXT,4);return t;};
  this.h0=p.tex2D(N*3,N,gl.RGBA32F,gl.NEAREST);this.ping=[0,1].map(()=>{const t=p.target(N*3,N,[gl.RGBA32F,gl.RGBA32F]);for(const x of t.tex){gl.bindTexture(gl.TEXTURE_2D,x);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);}return t;});
  for(const t of this.ping)p.targets.splice(p.targets.indexOf(t),1); // survivent au redimensionnement
  this.disp=array();this.slope=[array(),array()];this.out=[0,1].map(s=>[0,1,2].map(c=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,this.disp,0,c);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,this.slope[s],0,c);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return f;}));this.side=0;}
 sea(wind,cam,time){const gl=this.gl,W=MistralWater,N=W.N,p=this.pipe,G=V060_WATER_GLSL;if(!this.disp)this.setup();const calm=settings.reduceMotion?.35:1,now=performance.now(),key=[...wind,calm];
  if(!this.wind||(Math.hypot(wind[0]-this.wind[0],wind[1]-this.wind[1])>.25||calm!==this.wind[2])&&now-this.windAt>400){this.wind=key;this.windAt=now;this.data=W.spectrum(wind,calm);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.h0);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N*3,N,gl.RGBA,gl.FLOAT,this.data);this.last=null;}
  if(this.last!==time){const dt=Math.min(1,Math.max(0,time-(this.last??time)));this.last=time;gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(p.empty??=gl.createVertexArray());const run=(prog,u,f)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);p.use(prog,[u]);gl.drawArrays(gl.TRIANGLES,0,3);};
   gl.viewport(0,0,N*3,N);let at=0;run(p.program('mer k',G.seaV,G.seaK),{uH:this.h0,uTime:time},this.ping[0].f);const fft=p.program('mer fft',G.seaV,G.seaF);for(let axis=0;axis<2;axis++)for(let s=1;s<N;s*=2){run(fft,{uA:this.ping[at].tex[0],uB:this.ping[at].tex[1],uPass:[s,axis]},this.ping[1-at].f);at=1-at;}
   gl.viewport(0,0,N,N);const old=this.slope[this.side];this.side=1-this.side;const end=p.program('mer fin',G.seaV,G.seaO);for(let c=0;c<3;c++)run(end,{uA:this.ping[at].tex[0],uB:this.ping[at].tex[1],uOld:old,uC:c,uFade:Math.exp(-dt*.55)},this.out[this.side][c]);
   gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);for(const t of[this.disp,this.slope[this.side]]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}}
  return{uSeaD:this.disp,uSeaS:this.slope[this.side],uSea:new Float32Array(W.LENGTHS.flatMap(l=>[cam[0]-Math.floor(cam[0]/l)*l,cam[2]-Math.floor(cam[2]/l)*l]))};}
 /* Contrôle : hauteur GPU contre somme directe, en mètres. */
 check(){if(!this.disp)return null;const gl=this.gl,W=MistralWater,N=W.N,px=new Float32Array(N*N*4);let worst=0,peak=0;for(let c=0;c<3;c++){gl.bindFramebuffer(gl.FRAMEBUFFER,this.out[this.side][c]);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,N,N,gl.RGBA,gl.FLOAT,px);for(const[x,y]of[[0,0],[17,5],[64,99],[127,33],[90,127]]){const h=px[(y*N+x)*4+1],d=W.height(this.data,c,x*W.LENGTHS[c]/N,y*W.LENGTHS[c]/N,this.last);worst=Math.max(worst,Math.abs(h-d));peak=Math.max(peak,Math.abs(d));}}gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{worst,peak};}
 dispose(){const gl=this.gl;for(const m of this.meshes.values())gl.deleteBuffer(m.buffer);this.meshes.clear();this.at=null;}
}
