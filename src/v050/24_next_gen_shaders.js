/* Shaders WebGL2 du rendu extérieur et intérieur. Positions relatives à la caméra. */
const V059_GLSL=(()=>{
 const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DArrayShadow;\n';
 const full=head+'out vec2 vUV;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUV=p;gl_Position=vec4(p*2.-1.,1.,1.);}';
 const common=`
uniform vec3 uL,uSunC,uSunTop,uAmbS,uAmbH,uCloudCam;uniform vec4 uAir;uniform float uCover,uDens,uTime,uFrame;
uniform sampler2D uSky;uniform sampler3D uN3;uniform vec2 uSunAz;
// uAir : brume (1/m), couverture nuageuse optique, nuit, orage radioactif
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p+5.588238*mod(uFrame,32.),vec2(.06711056,.00583715))));}
vec3 greySky(float y){return mix(vec3(lum(uAmbH)*.32),vec3(lum(uAmbS)*.26),clamp(y*1.6,0.,1.))*mix(vec3(.96,1.,1.05),vec3(.86,1.08,.62),uAir.w);}
vec3 sky(vec3 d){float y=max(d.y,0.),q=max(length(d.xz),1e-4),c=dot(d.xz,uSunAz)/q;
 vec3 s=texture(uSky,vec2(sqrt(clamp(.5-.5*c,0.,1.))*(47./48.)+.5/48.,sqrt(y)*(31./32.)+.5/32.)).rgb;
 return mix(s,greySky(y),uAir.y*.85);}
const float CB=1150.,CT=3100.;
float remap(float v,float a,float b){return clamp((v-a)/max(b-a,1e-4),0.,1.);}
float cloudCover(vec2 q){float m=textureLod(uN3,vec3(q/30000.,.37),0.).r;return clamp(uCover+(m-.55)*mix(.95,.25,uCover),0.,1.);}
float cloudDensity(vec3 p,float h,bool fine){
 vec2 q=p.xz+vec2(h*500.,h*220.);vec4 n=textureLod(uN3,vec3(q/6000.,p.y/6000.).xzy,0.);
 float cov=cloudCover(q),f=dot(n.gba,vec3(.625,.25,.125));
 float shape=remap(n.r,f*.45-.25,1.);
 float prof=smoothstep(0.,.1,h)*(1.-smoothstep(mix(.25,.7,cov),1.,h));
 float d=remap(shape*prof,1.-cov*.80,1.)*cov;
 if(fine&&d>0.){vec4 e=textureLod(uN3,vec3(q,p.y).xzy/750.,0.);float w=dot(e.gba,vec3(.5,.3,.2));d=remap(d,mix(1.-w,w,clamp(h*4.,0.,1.))*.24,1.);}
 return d*uDens;}
float cloudShadow(vec3 rel){if(uCover<.02)return 1.;float y=max(uL.y,.14);vec3 p=vec3(rel.x+uCloudCam.x,0.,rel.z+uCloudCam.z)+uL/y*1750.;return 1.-.8*smoothstep(.0,.22,cloudDensity(vec3(p.x,1750.,p.z),.3,false));}
`;
 const attrs=`layout(location=0)in vec3 aPosition;layout(location=1)in vec3 aNormal;layout(location=2)in vec3 aColor;
layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec3 i3;uniform mat4 uVP;
vec3 turn(vec3 p){return vec3(i0.w*p.x+i1.w*p.z,p.y,-i1.w*p.x+i0.w*p.z);}
#ifdef SKIN
uniform highp sampler2D uBones;uniform vec2 uPart;
vec4 bone(float s,int k){return texelFetch(uBones,ivec2(int(uPart.x+s+.5)*4+k,int(uPart.y+.5)),0);}
vec4 pose(inout vec3 p,inout vec3 n){vec4 q=vec4(p,1.),c=vec4(0.);vec3 P=vec3(0.),M=vec3(0.);for(int k=0;k<2;k++){float s=k<1?aColor.x:aColor.y,w=k<1?aColor.z:1.-aColor.z;if(w<.001)continue;vec4 a=bone(s,0),b=bone(s,1),d=bone(s,2),e=bone(s,3);P+=w*vec3(dot(a,q),dot(b,q),dot(d,q));M+=w*vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n));c.rgb+=w*e.rgb;if(k<1)c.a=e.a;}p=P;n=normalize(M);return c;}
#endif
`;
 const sceneV=head+'\n#ifdef GRASS\nuniform vec3 uShift;uniform float uReach;\n'+V060_WATER_GLSL.mask+V060_GROUND_GLSL.read+'#endif\n'+attrs+`uniform vec3 uDetailCam,uF,uR,uU;uniform float uObject,uTime;uniform vec4 uWet;
out vec3 vR,vN,vC,vD,vON;out vec4 vX;
#ifdef BEVEL
flat out float vSmall;
#endif
#ifdef SKIN
flat out float vKind;
#endif
void main(){
#ifdef SKIN
 vec3 p=aPosition,n=aNormal;vec4 c=pose(p,n);vR=p;vN=n;vON=aNormal;vC=c.rgb;vX=vec4(i2.a,i3);vX.w=2.;vKind=c.a;vD=aPosition;gl_Position=uVP*vec4(vR,1.);return;
#endif
#ifdef HELD
 vR=uR*aPosition.x+uU*aPosition.y-uF*aPosition.z;vN=uR*aNormal.x+uU*aNormal.y-uF*aNormal.z;vON=aNormal;vC=aColor;vX=vec4(0.,1.,1.,1.);vD=aPosition;gl_Position=uVP*vec4(aPosition,1.);return;
#endif
`+V063_COVER_GLSL+`
 vec3 l=aPosition*i1.xyz;
#ifdef BEVEL
 {float m=min(i1.x,min(i1.y,i1.z));vSmall=1.-smoothstep(2.6,4.,max(i1.x,max(i1.y,i1.z)));l+=aColor*min(.045,m*.13);}
#endif
 vR=turn(l)+i0.xyz;
#ifdef LEAF
 vec3 q=vR+uDetailCam;vR.xz+=(sin(uTime*1.7+q.xz*.35+q.y)+.5*sin(uTime*4.1+q.zx*1.3))*.07*uWet.w;
#endif
 vN=turn(aNormal/i1.xyz);vON=aNormal;
#ifdef BEVEL
 vC=i2.rgb;
#else
 vC=i2.rgb+aColor;
#endif
 vX=vec4(i2.a,i3);vD=uObject>.5?l:vR+uDetailCam;gl_Position=uVP*vec4(vR,1.);}`;
 const depthV=head+attrs+`out vec3 vR;void main(){
#ifdef SKIN
vec3 p=aPosition,n=aNormal;pose(p,n);vR=p;
#else
vR=turn(aPosition*i1.xyz)+i0.xyz;
#endif
gl_Position=uVP*vec4(vR,1.);}`;
 const drown='\n#ifdef GROUND\n'+V060_WATER_GLSL.mask+'#endif\n#if defined(GROUND)||defined(ROAD)\n'+V060_GROUND_GLSL.read+'#endif\n';
 const depthF=head+'in vec3 vR;\n#ifdef GROUND\n'+V060_WATER_GLSL.mask+'#endif\nvoid main(){\n#ifdef GROUND\nif(drowned(vR))discard;\n#endif\n}';
 const shadow=`
uniform sampler2DArrayShadow uShadow;uniform mat4 uSM[3];uniform vec3 uTexel;uniform float uShadowN,uShadowSize;
float sunShadow(vec3 r,vec3 n,float dither){for(int i=0;i<3;i++){if(float(i)>=uShadowN)break;
 vec3 p=(uSM[i]*vec4(r+n*uTexel[i]*1.6,1.)).xyz*.5+.5;vec2 e=abs(p.xy-.5);if(max(e.x,e.y)>.485||p.z>1.)continue;
 float a=dither*6.2832,s=0.;for(int k=0;k<SHADOW_TAPS;k++){float t=(float(k)+.5)/float(SHADOW_TAPS),w=float(k)*2.39996+a;s+=texture(uShadow,vec4(p.xy+vec2(cos(w),sin(w))*sqrt(t)*(i==0?2.4:1.5)/uShadowSize,float(i),p.z-.00035));}
 s/=float(SHADOW_TAPS);return i==int(uShadowN)-1?mix(s,1.,smoothstep(.42,.485,max(e.x,e.y))):s;}return 1.;}
`;
 const sceneF=head+common+shadow+drown+`
in vec3 vR,vN,vC,vD,vON;in vec4 vX;
#ifdef BEVEL
flat in float vSmall;
#endif
#ifdef SKIN
flat in float vKind;
#endif
layout(location=0)out vec4 o;
uniform sampler2D uDetail;uniform float uIndoor,uEmis,uAnalytic,uRain;uniform vec4 uWet;uniform vec2 uEdge;uniform vec3 uWater,uFogC,uLegacyL;
uniform vec3 uWristPos,uWristColor;uniform float uWristOn;uniform int uLights;uniform vec4 uLP[12];uniform vec3 uLC[12];
void main(){
#ifdef GROUND
 if(drowned(vR))discard;
#endif
 float dist=length(vR);vec3 V=-vR/max(dist,1e-4),N=normalize(vN);if(dot(N,V)<0.)N=-N;
#ifdef LEAF
 float tuft=0.;{vec3 p=vD;vec4 t=texture(uDetail,p.xy*.46),u=texture(uDetail,p.zy*.46+.37),w=texture(uDetail,p.xz*.5+.71);tuft=(t.a+u.a+w.a)/3.;float edge=1.-abs(dot(N,V)),near=1.-smoothstep(60.,170.,dist);if(tuft<.5+(.09*edge-.075)*1.6*near-.02&&near>.02)discard;N=normalize(N+(vec3(t.x,u.y,w.x)-.5)*2.6*mix(.35,1.,near)+vec3(0.,.35,0.));}
#endif
 vec3 a=abs(vON);vec2 uv=a.y>=max(a.x,a.z)?vD.xz:a.x>a.z?vD.zy:vD.xy;
 vec4 d1=texture(uDetail,uv/8.),d2=texture(uDetail,uv.yx+.31);
 vec3 T=normalize(cross(N,abs(N.y)>.9?vec3(1,0,0):vec3(0,1,0))),B=cross(N,T);
 vec3 base=pow(max(vC,vec3(0.)),vec3(2.2));base=mix(vec3(lum(base)),base,.86);bool water=false;float gloss=0.,metal=0.,shine=0.,soft=0.;
#if !defined(SKIN)&&!defined(HELD)&&!defined(BEVEL)
 water=distance(vC,uWater)<.012&&N.y>.9;
#endif
#if defined(BEVEL)||defined(HELD)
 // Métal peint ou nu : gris peu saturés ; l'usure éclaircit les arêtes.
 {float hi=max(vC.r,max(vC.g,vC.b)),lo=min(vC.r,min(vC.g,vC.b)),grey=1.-smoothstep(.10,.24,(hi-lo)/max(hi,.05));
#ifdef HELD
 metal=grey*(1.-smoothstep(.62,.80,hi));shine=.25;
 vec4 g=texture(uDetail,vD.zy*3.1+vD.x*2.);base*=.80+.40*g.b;
#else
 metal=grey*(1.-smoothstep(.36,.50,hi))*.75*vSmall;vec3 e=abs(normalize(vON));float rim=1.-smoothstep(.90,.995,max(e.x,max(e.y,e.z))),chip=smoothstep(.42,.62,texture(uDetail,vD.xz*1.7+vD.y*1.3).a);
 base=mix(base,base*1.5+.025,rim*chip*.8*(1.-smoothstep(12.,45.,dist)));
#endif
 }
#endif
#ifdef SKIN
 float kind=vKind;{vec3 T=normalize(vON);T*=T;vec4 g=texture(uDetail,vD.xy*4.)*T.z+texture(uDetail,vD.zy*4.)*T.x+texture(uDetail,vD.xz*4.)*T.y,h=texture(uDetail,vD.xy*15.)*T.z+texture(uDetail,vD.zy*15.)*T.x+texture(uDetail,vD.xz*15.)*T.y;float close=1.-smoothstep(3.,14.,dist);
  if(kind<.5){base*=.80+.36*g.b;
   // Buste : boutonnière et boutons, au pixel.
   if(kind>.1&&vON.z<-.3&&vD.y<1.37){float w=fwidth(vD.x)+1e-5,x=abs(vD.x),b=length(vec2(vD.x,(fract(vD.y/.075)-.5)*.075));base*=1.-.45*(1.-smoothstep(.0012,.0012+w*1.5,abs(x-.016)))*close;base=mix(base,vec3(.42,.38,.28),(1.-smoothstep(.0062,.0062+w,b))*close);}N=normalize(N+(h.xyz-.5)*.5*close);}
  else if(kind<1.5||kind>6.5){soft=1.;base*=vec3(.90,.86,.84)+vec3(.22,.26,.28)*g.b;base*=mix(1.,.86+.28*h.a,close);N=normalize(N+(h.xyz-.5)*.22*close);shine=.35;}
  else if(kind<2.5){base*=.62+.70*g.b;N=normalize(N+(h.xyz-.5)*.35*close);shine=.45;}
  else if(kind<3.5){float chip=smoothstep(.55,.70,g.a);base*=.75+.45*g.b;base=mix(base,vec3(.30,.28,.25),chip*.55);shine=.6;metal=chip*.6;}
  else if(kind<4.5){float strand=texture(uDetail,vec2(vD.x*9.+vD.z*7.,vD.y*1.6)).a;base*=.55+.95*strand;N=normalize(N+vec3(strand-.5,0.,strand-.5)*.9*close);shine=.5;}
  if(kind>6.5&&vON.z<.1){ // sourcils, paupières, lèvres, joues
   vec3 q=vD;float x=abs(q.x),w=fwidth(q.y)+1e-5,brow=abs(q.y-(1.6135+.10*(x-.018)-.9*(x-.032)*(x-.032)*8.)),bw=.0052*(1.-smoothstep(.030,.052,x))+.0012;
   float hairs=texture(uDetail,vec2(q.x*26.+q.y*9.*sign(q.x),q.y*7.)).a;base=mix(base,min(base*.22,vec3(.09)),(1.-smoothstep(bw-w,bw+w+.0012,brow))*smoothstep(.013,.017,x)*(1.-smoothstep(.050,.054,x))*(.55+.6*hairs));
   float lid=length(vec2((x-.032)*.62,q.y-1.588));base*=1.-.42*(1.-smoothstep(.0085,.0155,lid));
   float lip=length(vec2(q.x*.30,(q.y-1.5112)));base=mix(base,base*vec3(1.02,.60,.60),(1.-smoothstep(.0070,.0092,lip))*step(q.z,-.055));
   base*=mix(vec3(1.),vec3(1.07,.93,.91),(1.-smoothstep(.008,.026,length(vec2(x-.042,q.y-1.545))))*.8);}
  if(kind>4.5&&kind<5.5)shine=.7;
  if(kind>5.5&&kind<6.5){float w=fwidth(vD.y),q=abs(fract(vD.y/.044)-.5)*.044;base=mix(base,vec3(.62,.61,.54),smoothstep(-w,w,q-.0125)*(1.-smoothstep(.1,.35,w/.022)))*(.80+.36*g.b);N=normalize(N+(h.xyz-.5)*.5*close);}}
#endif
#if defined(GROUND)||defined(ROAD)
 {vec4 z,m;zoneAt(vR.xz,z,m);vec2 q=vD.xz;float close=1.-smoothstep(25.,90.,dist);
#ifdef GROUND
  vec3 zc=pow(z.rgb/max(z.a,.01),vec3(2.2));base=mix(base,zc,z.a*.94);
  float blade=texture(uDetail,q*1.9).a*.6+texture(uDetail,q.yx*.37).b*.8;base*=mix(1.,.52+.72*blade,m.g*(.35+.65*close));base=mix(base,base*vec3(1.22,1.05,.80),m.g*smoothstep(.45,.75,texture(uDetail,q/32.).b)*.7);
gloss=m.a;
#endif
#ifdef ROAD
  // Un chemin sans revêtement connu prend celui de la place qui le contient.
  float trail=z.a*smoothstep(.05,.09,vC.r-vC.b)*(1.-m.g);base=mix(base,pow(z.rgb/max(z.a,.01),vec3(2.2)),trail);m.b*=trail;
#endif
  vec2 s=vec2(q.x*1.25+step(1.,mod(q.y*2.5,2.))*.5,q.y*2.5),j=abs(fract(s)-.5);float w=fwidth(s.x)+fwidth(s.y),jt=smoothstep(.46-w,.5,max(j.x,j.y));base*=1.-m.b*close*(jt*.38+.16*(fract(sin(dot(floor(s),vec2(12.99,78.23)))*43758.5)-.5));
  float worn=smoothstep(.36,.60,texture(uDetail,q/3.).a*.6+texture(uDetail,q*1.3).a*.4);base=mix(base,vec3(.46,.45,.41),m.r*(.25+.6*worn));}
#endif
 float emissive=vX.x,rough=.85,wet=uWet.x*uWet.y;vec3 G=N;
#ifdef GROUND
 {vec4 m=textureLod(uMask,maskUV(vR),1.6);if(m.r>.01)base*=mix(1.,.62,smoothstep(0.,.4,m.r)*smoothstep(2.2,.3,vR.y+uMaskAt.w-m.g/m.r));}
#endif
 if(water){vec2 w=vD.xz;float t=uTime;vec2 s=(texture(uDetail,w/16.+vec2(t*.021,t*.013)).xy+texture(uDetail,w.yx/8.-vec2(t*.034,-t*.019)).xy+texture(uDetail,w/2.+vec2(-t*.09,t*.07)).xy*.6-1.3)*uWet.w/(1.+dist*.006);N=normalize(vec3(s.x,1.,s.y));base*=.35;rough=.08;wet=1.;}
 else{
#ifndef SKIN
 vec2 b=(d1.xy-.5)*.35+(d2.xy-.5)*.3;N=normalize(N+(T*b.x+B*b.y)*(emissive>.05?0.:1.));base*=(.70+.42*d1.z+.22*d2.w)*mix(1.,.93+.14*d2.z,step(.5,N.y));
#endif
  if(metal>.01||shine>.01)rough=mix(.52-.16*shine,.36+.22*d2.w,metal);
  if(gloss>.01){N=normalize(mix(N,G+vec3(d1.x-.5,0.,d1.y-.5)*.12,gloss));rough=mix(rough,.06,gloss);}
  else if(wet>.001){float flat_=smoothstep(.93,.99,G.y),pud=flat_*smoothstep(.57,.68,d1.z+wet*.10)*wet;base*=mix(1.,.55,wet*mix(.6,1.,flat_));rough=mix(mix(.85,.42,wet),.05,pud);
   if(pud>.01){vec2 r=vec2(0.);if(uRain>.01&&dist<28.){vec2 c=uv*3.,f=fract(c)-.5;float h=fract(sin(dot(floor(c),vec2(12.99,78.23)))*43758.5),t=fract(uTime*1.3+h),l=length(f);r=f/max(l,.02)*sin((l-t*.5)*42.)*smoothstep(.09,0.,abs(l-t*.5))*(1.-t)*uRain*.35;}
    N=normalize(mix(N,G+vec3(r.x,0.,r.y),pud));}}}
 vec3 amb,sunl;float direct=0.;
 if(uIndoor>.5){float l=.42+max(dot(G,uLegacyL),0.)*.52+G.y*.15+.15;amb=vec3(pow(l,2.2));sunl=vec3(0.);}
 else{direct=max(mix(dot(N,uL),(dot(N,uL)+.28)/1.28,soft),0.);if(direct>0.&&uSunC.g>1e-5)direct*=sunShadow(vR,G,ign(gl_FragCoord.xy))*cloudShadow(vR);
  sunl=uSunC*direct;float up=N.y*.5+.5;vec3 bounce=(uAmbS+uSunC*max(uL.y,0.)*.55)*vec3(.20,.175,.135);
  vec3 side=sky(normalize(vec3(N.x,.12,N.z)))*3.14159;
  amb=mix(bounce,uAmbS,up)*.72+side*(1.-abs(N.y))*.22;}
#ifdef SKIN
 sunl*=mix(vec3(1.),vec3(1.10,.96,.90)+vec3(.30,.05,.0)*(1.-smoothstep(.0,.45,direct)),soft);
#endif
#ifdef LEAF
 sunl+=uSunC*pow(max(dot(-V,uL),0.),3.)*.35*vec3(.8,1.,.35)*step(1e-5,uSunC.g);amb*=.95+.7*tuft;
#endif
 amb*=vX.z;sunl*=vX.z;vec3 L=vec3(0.);
 for(int i=0;i<12;i++){if(i>=uLights)break;vec3 p=uLP[i].xyz-vR;float r=uLP[i].w,q=dot(p,p),f=max(1.-q*q/(r*r*r*r),0.);L+=uLC[i]*f*f/(q+1.)*max(dot(N,p)*inversesqrt(q+1e-4)*.8+.2,0.);}
 vec3 wp=uWristPos-vR;float wd=length(wp);L+=uWristColor*(pow(max(0.,1.-wd/11.),1.65)*1.25*max(.12,dot(N,wp/max(wd,.01)))*uWristOn*vX.y);
 vec3 col=base/3.14159*(amb+sunl+L);
 if(uIndoor>.5)col*=3.14159;
 if(wet>.001||water||gloss>.01||metal>.01||shine>.01){float f0=water?.02:.03,F=f0+(1.-f0)*pow(1.-max(dot(N,V),0.),5.);F*=water?1.:(1.-rough)*.75;vec3 tone=mix(vec3(1.),clamp(base*3.2,vec3(.25),vec3(1.4)),metal);F=mix(F,max(F,.24),metal);col*=1.-.35*metal;vec3 R=reflect(-V,N);R.y=abs(R.y);
  vec3 env=uIndoor>.5?uFogC*.4:sky(R)*mix(1.,.55,uAir.y*.4);vec3 H=normalize(uL+V);float g=rough*rough,nh=max(dot(N,H),0.),D=g*g/(3.1416*pow(nh*nh*(g*g-1.)+1.,2.));
  env=mix(env,vec3(lum(env)),metal*.65)*vX.z;col=mix(col,env*tone,F)+(uIndoor>.5?vec3(0.):uSunC*tone*min(D,60.)*F*.25*direct);}
 col+=base*emissive*uEmis;
 float share=lum(amb)/max(lum(amb+sunl+L)+emissive*4.,1e-4);
 if(uIndoor>.5){float f=smoothstep(65.,280.,dist);col=mix(col,uFogC,f);}
 else{vec3 dir=vR/max(dist,1e-4),flatd=normalize(vec3(dir.x,max(dir.y,.015),dir.z)),hz=sky(flatd);
  float ext=1.-exp(-dist*uAir.x);col=mix(col,hz*.82,ext);
  if(uAnalytic>.5){float c=dot(dir,uL);col+=uSunC*ext*.06*pow(max(c,0.),6.);}
  float e=smoothstep(uEdge.x,uEdge.y,length(vR.xz));col=mix(col,hz,e);share*=1.-e;}
 o=vec4(min(col,vec3(400.)),vX.w<1.?vX.w:clamp(share,0.,1.));}`;
 const noiseF=head+`in vec2 vUV;out vec4 o;uniform float uZ;
vec3 h3(vec3 p){uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z);return vec3(n*uvec3(1597334673u,3812015801u,2798796415u))/4294967295.;}
float worley(vec3 p,float f){p*=f;vec3 i=floor(p),r=p-i;float m=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),d=g+h3(mod(i+g+f,f))-r;m=min(m,dot(d,d));}return 1.-min(sqrt(m),1.);}
float grad(vec3 p,float f){p*=f;vec3 i=floor(p),r=p-i,u=r*r*r*(r*(r*6.-15.)+10.);float s=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,(k>>2)&1),v=h3(mod(i+g+f,f))*2.-1.,w=mix(1.-u,u,g);s+=dot(v,r-g)*w.x*w.y*w.z;}return s;}
void main(){vec3 p=vec3(vUV,uZ);float n=0.,a=.6;for(float f=3.;f<30.;f*=2.){n+=grad(p,f)*a;a*=.5;}n=clamp(n*.9+.5,0.,1.);
 float w4=worley(p,4.),w8=worley(p,8.),w16=worley(p,14.),w32=worley(p,24.);float pw=clamp((n-(w4*.6+w8*.4-1.)*.75)/(1.75-(w4*.6+w8*.4)*.75),0.,1.);
 o=vec4(pw,w8,w16,w32);}`;
 const cloudF=head+common+`in vec2 vUV;layout(location=0)out vec4 o;uniform vec3 uF,uR,uU;uniform vec2 uTan;uniform mat3 uPrev;uniform vec2 uPrevTan;uniform sampler2D uHist;uniform float uBlend,uCirrus,uFlash;uniform vec2 uRes;
float hg(float c,float g){return(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
float shell(float h,float mu){const float R=6.36e6;return(2.*R*h+h*h)/(R*mu+sqrt(R*R*mu*mu+2.*R*h+h*h));}
void main(){vec2 n=vUV*2.-1.;vec3 d=normalize(uF+uR*n.x*uTan.x+uU*n.y*uTan.y);vec4 res=vec4(0.,0.,0.,1.);
 if(d.y>.008){float a=shell(CB,d.y),b=shell(CT,d.y),c=dot(d,uL);
  if(uCirrus>.01){float t=shell(8200.,d.y);vec2 q=(d.xz*t+uCloudCam.xz*.6);float z=textureLod(uN3,vec3((q.x*.35+q.y)/32000.,.2,(q.y*.35-q.x)/21000.),0.).r*(.55+.6*textureLod(uN3,vec3((q.y*.35-q.x)/9000.,.7,(q.x*.35+q.y)/32000.),0.).g);z=smoothstep(.36,.85,z)*uCirrus*.55*exp(-t/90000.);res.rgb+=z*(uSunTop*(hg(c,.7)*.5+.08)+uAmbS*.2);res.a*=1.-z*.6;}
  int N=CLOUD_STEPS;float len=min(b-a,14000.),dt=len/float(N),t=a+dt*ign(gl_FragCoord.xy);vec3 L=vec3(0.);float T=1.,avg=0.,wt=0.;
  float ph=mix(hg(c,.72),hg(c,-.22),.35),ph2=mix(hg(c,.35),.08,.5);
  for(int i=0;i<N;i++){if(T<.02)break;float y=t*d.y+t*t*(1.-d.y*d.y)/1.272e7,h=clamp((y-CB)/(CT-CB),0.,1.);vec3 p=vec3(d.x*t+uCloudCam.x,y,d.z*t+uCloudCam.z);float s=cloudDensity(p,h,true);
   if(s>.001){float od=0.,l=70.;vec3 pl=p;for(int k=0;k<LIGHT_STEPS;k++){pl+=uL*l;float hl=(pl.y-CB)/(CT-CB);if(hl>1.||hl<0.)break;od+=cloudDensity(pl,hl,false)*l;l*=1.8;}
    float e=s*.032;od*=.032;float beer=exp(-od)*ph*2.6+exp(-od*.28)*ph2*1.5+exp(-od*.07)*.045;beer*=1.-.55*exp(-s*9.);
    vec3 S=uSunTop*beer+mix(uAmbH*.10,uAmbS*.24,h)*mix(1.,.62,uAir.y)*mix(vec3(1.),vec3(.8,1.15,.5),uAir.w);S+=vec3(.75,.85,1.)*uFlash*smoothstep(.9,.0,length(d.xz-vec2(.35,.5)))*2.;
    float k=exp(-e*dt);L+=T*S*(1.-k);avg+=T*(1.-k)*t;wt+=T*(1.-k);T*=k;}
   t+=dt;}
  if(wt>0.){float far=exp(-avg/wt/mix(42000.,9000.,clamp(uAir.x*300.,0.,1.)));L=mix(sky(d)*(1.-T),L,far);}
  res.rgb=res.rgb*T+L;res.a*=T;res=mix(vec4(0.,0.,0.,1.),res,smoothstep(.008,.05,d.y));}
 vec3 q=uPrev*d;if(uBlend<1.&&q.z>.01){vec2 h=q.xy/q.z/uPrevTan*.5+.5;if(all(greaterThan(h,vec2(0.)))&&all(lessThan(h,vec2(1.))))res=mix(texture(uHist,h),res,uBlend);}
 o=res;}`;
 const skyF=head+common+`in vec2 vUV;layout(location=0)out vec4 o;uniform vec3 uF,uR,uU,uSun,uMoon,uSunDisc;uniform vec2 uTan;uniform sampler2D uCloud;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec2 n=vUV*2.-1.;vec3 d=normalize(uF+uR*n.x*uTan.x+uU*n.y*uTan.y),c=sky(d);float up=smoothstep(-.005,.02,d.y);
 float s=dot(d,uSun);c+=uSunDisc*(smoothstep(.99994,.99997,s)*30.+pow(max(s,0.),1800.)*1.2+pow(max(s,0.),90.)*.05)*up;
 if(uAir.z>.01){vec3 q=d*170.,i=floor(q);float r=h31(i);if(r>.985){float l=length(fract(q)-.5);c+=mix(vec3(.7,.8,1.),vec3(1.,.85,.7),fract(r*913.))*smoothstep(.22,.0,l)*(.3+fract(r*571.))*.07*uAir.z*smoothstep(.02,.25,d.y);}
  float m=dot(d,uMoon);vec3 mt=normalize(cross(uMoon,vec3(0,1,0)));vec2 mp=vec2(dot(d,mt),dot(d,cross(mt,uMoon)))/.0105;float disc=smoothstep(1.,.93,length(mp))*step(0.,m);
  c+=(vec3(.95,.97,1.)*disc*(.32+.3*texture(uN3,vec3(mp*.18+.4,.3)).r)+vec3(.5,.6,.8)*pow(max(m,0.),260.)*.035)*uAir.z*up;}
 vec4 cl=texture(uCloud,vUV);c=c*cl.a+cl.rgb;c+=(ign(gl_FragCoord.xy)-.5)*c*.012;o=vec4(c,0.);}`;
 const view=`uniform vec2 uTan,uNF;uniform vec3 uF,uR,uU;uniform sampler2D uDepth;
float eye(vec2 uv){float z=textureLod(uDepth,uv,0.).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
vec3 at(vec2 uv){float z=eye(uv);vec2 n=(uv*2.-1.)*uTan;return vec3(n*z,z);}
`;
 const giF=head+common+shadow+view+`in vec2 vUV;layout(location=0)out vec4 o;layout(location=1)out vec4 v;uniform sampler2D uColor;uniform vec2 uPx;uniform float uVol;
void main(){vec3 P=at(vUV);o=vec4(0.,0.,0.,1.);v=vec4(0.);float j=fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.25,.0625))+.03125);
 if(P.z<uNF.y*.96){vec3 a=at(vUV+vec2(uPx.x,0.))-P,b=P-at(vUV-vec2(uPx.x,0.)),c=at(vUV+vec2(0.,uPx.y))-P,e=P-at(vUV-vec2(0.,uPx.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));if(dot(N,P)>0.)N=-N;
  float ao=0.;vec3 gi=vec3(0.);for(int i=0;i<GI_TAPS;i++){float t=(float(i)+j)/float(GI_TAPS),w=(float(i)+j)*2.39996*1.7+j*6.2832,r=mix(.12,5.,t*t);vec2 uv=vUV+vec2(cos(w),sin(w))*min(r/(P.z*uTan*2.),vec2(.32));if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
   vec3 S=at(uv)-P;float l=length(S),nd=max(dot(N,S)/max(l,1e-3)-.06-P.z*.0006,0.);ao+=nd*smoothstep(2.6,.2,l);gi+=min(textureLod(uColor,uv,0.).rgb,vec3(30.))*nd*smoothstep(7.,.6,l);}
  o=vec4(gi/float(GI_TAPS)*2.2,clamp(1.-ao*3./float(GI_TAPS),.12,1.));}
 if(uVol>.5){float len=min(P.z*length(vec3((vUV*2.-1.)*uTan,1.)),170.);vec3 d=normalize(uF+uR*(vUV.x*2.-1.)*uTan.x+uU*(vUV.y*2.-1.)*uTan.y);float s=0.,c=dot(d,uL);for(int i=0;i<12;i++){float t=len*(float(i)+j)/12.;s+=sunShadow(d*t,vec3(0.),j)*exp(-t*uAir.x);}
  float g=.68,ph=(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5))+.03;v=vec4(uSunC*(s/12.*len*(uAir.x*.8+.00025)*ph),1.);}}`;
 const blurF=head+view+`in vec2 vUV;layout(location=0)out vec4 o;layout(location=1)out vec4 v;uniform sampler2D uA,uB;uniform vec2 uPx;
void main(){float z=eye(vUV),w=0.;o=vec4(0.);v=vec4(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=vUV+(vec2(x,y)+.5)*uPx;float k=exp(-abs(eye(u)-z)/(z*.02+.02));o+=textureLod(uA,u,0.)*k;v+=textureLod(uB,u,0.)*k;w+=k;}if(w<.001){o=textureLod(uA,vUV,0.);v=textureLod(uB,vUV,0.);}else{o/=w;v/=w;}}`;
 const downF=head+`in vec2 vUV;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uKnee;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(texture(uA,vUV+vec2(i&1,i>>1)*2.*uPx-uPx).rgb,vec3(200.));float l=max(s.r,max(s.g,s.b));c+=uKnee>0.?s*max(l-uKnee,0.)/max(l,1e-4):s;}o=vec4(c*.25,1.);}`;
 const upF=head+`in vec2 vUV;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vUV).rgb*4.;for(int i=0;i<4;i++){vec2 s=vec2(i&1,i>>1)*2.-1.;c+=texture(uA,vUV+s*uPx).rgb*2.+texture(uA,vUV+vec2(s.x,0.)*uPx*float(i<2)+vec2(0.,s.y)*uPx*float(i>=2)).rgb;}o=vec4(c/16.,1.);}`;
 const finalF=head+view+`in vec2 vUV;out vec4 o;uniform sampler2D uColor,uA,uB,uBloom;uniform float uExposure,uGI,uRain,uTime,uIndoor,uNight;uniform vec2 uPx,uHalf,uWindV;uniform vec3 uRainC;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 s=texture(uColor,vUV);float z=eye(vUV),d=textureLod(uDepth,vUV,0.).r;vec3 c=s.rgb;
 // netteté légère, bornée par le voisinage : compense la résolution dynamique
 vec3 a=texture(uColor,vUV+vec2(uPx.x,0.)).rgb,b=texture(uColor,vUV-vec2(uPx.x,0.)).rgb,e=texture(uColor,vUV+vec2(0.,uPx.y)).rgb,f=texture(uColor,vUV-vec2(0.,uPx.y)).rgb;
 c=clamp(c+(c*4.-a-b-e-f)*.10,min(c,min(min(a,b),min(e,f))),max(c,max(max(a,b),max(e,f))));
 if(uGI>.5){vec4 g=vec4(0.),v=vec4(0.);float w=0.;for(int i=0;i<4;i++){vec2 u=vUV+(vec2(i&1,i>>1)-.5)*uHalf;float k=exp(-abs(eye(u)-z)/(z*.03+.03))+1e-4;g+=textureLod(uA,u,0.)*k;v+=textureLod(uB,u,0.)*k;w+=k;}g/=w;v/=w;
  if(d<1.){float m=max(max(c.r,c.g),max(c.b,1e-4));c*=mix(1.,g.a,s.a*(1.-uIndoor*.35));c+=g.rgb*(c/m)*.55*(.25+.75*s.a);}c+=v.rgb;}
 c+=texture(uBloom,vUV).rgb*mix(.10,.20,uNight);
 if(uRain>.003){vec3 dir=normalize(uF+uR*(vUV.x*2.-1.)*uTan.x+uU*(vUV.y*2.-1.)*uTan.y);float q=length(dir.xz),r=0.;if(q>.12)for(int i=0;i<4;i++){float D=2.5*pow(2.,float(i));if(D/q>z*length(vec3((vUV*2.-1.)*uTan,1.)))break;vec2 p=vec2(atan(dir.x,-dir.z)*(26.+D*9.),dir.y/q*D*.55);p.x+=p.y*dot(uWindV,vec2(-dir.z,dir.x)/q)*.55;p.y+=uTime*(5.2+float(i)*.3)+h21(vec2(floor(p.x),i))*17.;vec2 g=floor(p);float n=h21(g+float(i)*7.);vec2 l=fract(p);r+=step(1.-uRain*.55,n)*smoothstep(.055,.0,abs(l.x-.5))*smoothstep(0.,.3,l.y)*smoothstep(1.,.6,l.y)*(.5-.07*float(i));}c+=uRainC*r*.55;}
 c*=uExposure;c=uIndoor>.5?mix(c,1.-.4*exp(-(c-.6)/.4),step(.6,c)):aces(c);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,mix(1.08,.80,uNight));c*=mix(vec3(1.01,1.,.965),vec3(.90,.97,1.09),uNight*(1.-uIndoor));
 c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)/255.;o=vec4(c,uIndoor>.5&&d>=1.?0.:1.);}`;
 const waterV=V060_WATER_GLSL.vertex(head,attrs),waterF=V060_WATER_GLSL.fragment(head,common,shadow);
 return{head,common,shadow,waterV,waterF,full,sceneV,sceneF,depthV,depthF,noiseF,cloudF,skyF,giF,blurF,downF,upF,finalF};
})();
