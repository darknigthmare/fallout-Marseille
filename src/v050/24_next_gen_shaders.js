/* Shaders WebGL2 du rendu extérieur et intérieur. Positions relatives à la caméra. */
const V059_GLSL=(()=>{
 const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DArrayShadow;\n';
 const full=head+'out vec2 vUV;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUV=p;gl_Position=vec4(p*2.-1.,1.,1.);}';
 const common=`
uniform vec3 uL,uSunC,uSunTop,uAmbS,uAmbH,uCloudCam;uniform vec4 uAir;uniform float uCover,uDens,uTime,uFrame;
uniform sampler2D uSky;uniform sampler3D uN3;uniform vec2 uSunAz;
// uAir : brume (1/m), couverture nuageuse optique, nuit, orage radioactif
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float still(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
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
// Caustiques : ondes repliées, deux fréquences ; moyenne proche de 1.
float caustic(vec2 p,float t){vec2 q=mod(p*2.,6.2831853)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)*200.),q.y/(cos(i.y+k)*200.)));}c=clamp(1.17-pow(c/5.,1.4),0.,1.2);return min(pow(c,8.)*1.1,4.)+.35;}
float cloudShadow(vec3 rel){if(uCover<.02)return 1.;float y=max(uL.y,.14);vec3 p=vec3(rel.x+uCloudCam.x,0.,rel.z+uCloudCam.z)+uL/y*1750.;return 1.-.8*smoothstep(.0,.22,cloudDensity(vec3(p.x,1750.,p.z),.3,false));}
`;
 const attrs=`layout(location=0)in vec3 aPosition;layout(location=1)in vec3 aNormal;layout(location=2)in vec3 aColor;
layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 i3;uniform mat4 uVP;
vec3 turn(vec3 p){return vec3(i0.w*p.x+i1.w*p.z,p.y,-i1.w*p.x+i0.w*p.z);}
#ifdef ASSET
uniform vec3 uLo,uSpan;uniform vec4 uUVBox;
vec3 unpack3(vec3 p){return uLo+uSpan*p;}
// Articulation : rotation autour de l'axe X du modèle, angle dans i3.w.
vec3 hinge(vec3 p){float c=cos(i3.w),s=sin(i3.w);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
#endif
#ifdef HUMAN
layout(location=7)in vec4 aJoint;layout(location=8)in vec4 aWeight;uniform highp sampler2D uBones;uniform vec2 uPart;
void limb(inout vec3 p,inout vec3 n){vec4 q=vec4(unpack3(p),1.);vec3 P=vec3(0.),M=vec3(0.);for(int k=0;k<4;k++){float w=aWeight[k];if(w<.004)continue;ivec2 t=ivec2(int(aJoint[k]+.5)*4,int(uPart.y+.5));vec4 a=texelFetch(uBones,t,0),b=texelFetch(uBones,t+ivec2(1,0),0),d=texelFetch(uBones,t+ivec2(2,0),0);P+=w*vec3(dot(a,q),dot(b,q),dot(d,q));M+=w*vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n));}p=P;n=normalize(M);}
#endif
#ifdef SKIN
uniform highp sampler2D uBones;uniform vec2 uPart;
vec4 bone(float s,int k){return texelFetch(uBones,ivec2(int(uPart.x+s+.5)*4+k,int(uPart.y+.5)),0);}
vec4 pose(inout vec3 p,inout vec3 n){vec4 q=vec4(p,1.),c=vec4(0.);vec3 P=vec3(0.),M=vec3(0.);for(int k=0;k<2;k++){float s=k<1?aColor.x:aColor.y,w=k<1?aColor.z:1.-aColor.z;if(w<.001)continue;vec4 a=bone(s,0),b=bone(s,1),d=bone(s,2),e=bone(s,3);P+=w*vec3(dot(a,q),dot(b,q),dot(d,q));M+=w*vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n));c.rgb+=w*e.rgb;if(k<1)c.a=e.a;}p=P;n=normalize(M);return c;}
#endif
`;
 const sceneV=head+'#if !defined(SKIN)&&!defined(HELD)&&!defined(LEAF)&&!defined(GRASS)&&!defined(ASSET)\n#define MATS 1\n#endif\n#ifdef MATS\n'+MistralMaterials.read.replace('uniform mediump sampler2DArray uMatA,uMatB,uMatC;uniform float uRelief;','')+'#endif\n#ifdef GRASS\nuniform vec3 uShift;uniform float uReach;\n'+V060_WATER_GLSL.mask+V060_GROUND_GLSL.read+'#endif\n'+attrs+`
#ifdef MATS
layout(location=7)in vec4 aWall;out vec4 vWall;
#endif
uniform vec3 uDetailCam,uF,uR,uU;uniform float uObject,uTime;uniform vec4 uWet;
out vec3 vR,vN,vC,vD,vON;out vec4 vX;
#ifdef MATS
flat out float vMat,vFront;flat out vec2 vTurn;flat out vec3 vDim;flat out vec2 vOff;flat out vec3 vPane;uniform vec3 uBlast;
#endif
#ifdef BEVEL
flat out float vSmall;
#endif
#ifdef SKIN
flat out float vKind;
#endif
void main(){
#ifdef SKIN
 vec3 p=aPosition,n=aNormal;vec4 c=pose(p,n);vR=p;vN=n;vON=aNormal;vC=c.rgb;vX=vec4(i2.a,i3.xy,2.);vKind=c.a;vD=aPosition;gl_Position=uVP*vec4(vR,1.);return;
#endif
#ifdef ASSET
#ifdef HUMAN
 vec3 hp=aPosition,hn=aNormal;limb(hp,hn);
#endif
 {vec3 l=hinge(unpack3(aPosition)*i1.xyz);vR=turn(l)+i0.xyz;
#ifdef CUT
 vec3 q=vR+uDetailCam;vR.xz+=(sin(uTime*1.7+q.xz*.35+q.y)+.5*sin(uTime*4.1+q.zx*1.3))*.018*uWet.w*smoothstep(.2,2.5,l.y);
#endif
 vN=turn(hinge(aNormal/i1.xyz));
#ifdef HUMAN
 vR=hp;vN=hn;
#endif
 vON=aNormal;vC=i2.rgb;vX=vec4(i2.a,i3.xyz);vD=vec3(uUVBox.xy+uUVBox.zw*aColor.xy,0.);gl_Position=uVP*vec4(vR,1.);return;}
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
 vX=vec4(i2.a,i3.xyz);vD=uObject>.5?l:vR+uDetailCam;
#ifdef MATS
 vPane=vR+vec3(uBlast.x,uDetailCam.y,uBlast.y);vWall=aWall*.02;vTurn=vec2(i0.w,i1.w);vDim=i1.xyz*uObject;vec3 w=i0.xyz+uDetailCam;vOff=uObject*(w.xz*vec2(.359375,.234375)+w.yx*vec2(.171875,.453125));vFront=step(33.5,i3.w);vMat=i3.w>1.5?i3.w-2.-32.*vFront:matAuto(vC,aNormal);
#endif
 gl_Position=uVP*vec4(vR,1.);}`;
 const depthV=head+attrs+`out vec3 vR;out vec2 vU;void main(){vU=vec2(0.);
#ifdef ASSET
vR=turn(hinge(unpack3(aPosition)*i1.xyz))+i0.xyz;
#ifdef HUMAN
vec3 hn=aNormal;vR=aPosition;limb(vR,hn);
#endif
vU=uUVBox.xy+uUVBox.zw*aColor.xy;
#elif defined(SKIN)
vec3 p=aPosition,n=aNormal;pose(p,n);vR=p;
#else
vR=turn(aPosition*i1.xyz)+i0.xyz;
#endif
gl_Position=uVP*vec4(vR,1.);}`;
 const drown='\n#ifdef GROUND\n'+V060_WATER_GLSL.mask+'#endif\n#if defined(GROUND)||defined(ROAD)\n'+V060_GROUND_GLSL.read+'#endif\n';
 const depthF=head+'in vec3 vR;in vec2 vU;\n#if defined(CUT)||defined(HUMAN)\nuniform sampler2D uAlb;\n#endif\n#ifdef GROUND\n'+V060_WATER_GLSL.mask+'#endif\nvoid main(){\n#if defined(CUT)||defined(HUMAN)\nif(texture(uAlb,vU).a<.35)discard;\n#endif\n#ifdef GROUND\nif(drowned(vR))discard;\n#endif\n}';
 const shadow=`
uniform sampler2DArrayShadow uShadow;uniform mat4 uSM[3];uniform vec3 uTexel;uniform float uShadowN,uShadowSize;
#ifdef PCSS
uniform highp sampler2DArray uShadowZ;uniform vec3 uShadowR;
#endif
float sunShadow(vec3 r,vec3 n,float dither){for(int i=0;i<3;i++){if(float(i)>=uShadowN)break;
 vec3 p=(uSM[i]*vec4(r+n*uTexel[i]*1.6,1.)).xyz*.5+.5;vec2 e=abs(p.xy-.5);if(max(e.x,e.y)>.485||p.z>1.)continue;
 float a=dither*6.2832,s=0.,wide=i==0?2.4:1.5;
#ifdef PCSS
 // Le bord s'élargit avec la distance entre l'objet et son ombre.
 if(i<2){float z=0.,m=0.,R=clamp(.34/uTexel[i],3.,30.);for(int k=0;k<8;k++){float t=(float(k)+.5)/8.,w=float(k)*2.39996+a*1.7;float q=texture(uShadowZ,vec3(p.xy+vec2(cos(w),sin(w))*sqrt(t)*R/uShadowSize,float(i))).r;if(q<p.z-.0006-R*uTexel[i]*.4/uShadowR[i]){z+=q;m+=1.;}}if(m>0.)wide=clamp((p.z-z/m)*uShadowR[i]*.034/uTexel[i],1.3,R);p.z-=wide*uTexel[i]*.45/uShadowR[i];}
#endif
 for(int k=0;k<SHADOW_TAPS;k++){float t=(float(k)+.5)/float(SHADOW_TAPS),w=float(k)*2.39996+a;s+=texture(uShadow,vec4(p.xy+vec2(cos(w),sin(w))*sqrt(t)*wide/uShadowSize,float(i),p.z-.00035));}
 s/=float(SHADOW_TAPS);return i==int(uShadowN)-1?mix(s,1.,smoothstep(.42,.485,max(e.x,e.y))):s;}return 1.;}
`;
 const sceneF=head+'#if !defined(SKIN)&&!defined(HELD)&&!defined(LEAF)&&!defined(GRASS)&&!defined(ASSET)\n#define MATS 1\n#endif\n#ifdef MATS\n'+MistralMaterials.read+'#endif\n'+common+shadow+drown+`
#ifdef MATS
in vec4 vWall;uniform float uLit,uWear;uniform vec3 uBlast;flat in vec3 vPane;flat in float vMat,vFront;flat in vec2 vTurn;flat in vec3 vDim;flat in vec2 vOff;
vec3 unturn(vec3 p){return vec3(vTurn.x*p.x+vTurn.y*p.z,p.y,-vTurn.y*p.x+vTurn.x*p.z);}
#endif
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
uniform float uMirror;
#ifdef ASSET
uniform sampler2D uAlb,uNor,uOrm;
#endif
#ifndef GROUND
#ifndef ROAD
uniform vec3 uDetailCam;
#endif
#endif
uniform vec4 uPool;uniform vec2 uPoolY;
void main(){
 if(uMirror>-1e5&&vR.y<uMirror)discard;

#ifdef GROUND
 if(drowned(vR))discard;
#endif
 float dist=length(vR);vec3 V=-vR/max(dist,1e-4),N=normalize(vN);
#ifdef ASSET
 // Facette repliée par la simplification : normale nulle, donc lumière invalide et tache blanche. Celle du triangle la remplace.
 if(!(dot(vN,vN)>1e-3)){N=normalize(cross(dFdx(vR),dFdy(vR)));if(dot(N,V)<0.)N=-N;}
#endif
#ifndef CUT
 if(dot(N,V)<0.)N=-N;
#endif
#ifdef LEAF
 float tuft=0.;{vec3 p=vD;vec4 t=texture(uDetail,p.xy*.46),u=texture(uDetail,p.zy*.46+.37),w=texture(uDetail,p.xz*.5+.71);tuft=(t.a+u.a+w.a)/3.;float edge=1.-abs(dot(N,V)),near=1.-smoothstep(60.,170.,dist);if(tuft<.5+(.09*edge-.075)*1.6*near-.02&&near>.02)discard;N=normalize(N+(vec3(t.x,u.y,w.x)-.5)*2.6*mix(.35,1.,near)+vec3(0.,.35,0.));}
#endif
#ifdef ASSET
 // Modèle texturé : couleur, relief tangent reconstruit des dérivées, occlusion, rugosité, métal.
 vec4 tx=texture(uAlb,vD.xy);vec3 orm=texture(uOrm,vD.xy).rgb;
#ifdef CUT
 {vec2 z=fwidth(vD.xy)*vec2(textureSize(uAlb,0));if(tx.a*(1.+.10*max(log2(max(z.x,z.y)),0.))<.5)discard;}
#endif
#ifdef HUMAN
 if(tx.a<.45)discard;vec3 hm=texture(uNor,vD.xy).xyz;
#endif
 vec3 aN=N;{vec3 dx=dFdx(vR),dy=dFdy(vR);vec2 ux=dFdx(vD.xy),uy=dFdy(vD.xy);vec3 p=cross(dy,N),q=cross(N,dx),t=p*ux.x+q*uy.x,b=p*ux.y+q*uy.y;float m=max(dot(t,t),dot(b,b));vec3 n=texture(uNor,vD.xy).xyz*2.-1.;
#ifdef HUMAN
 n.z=sqrt(max(1.-dot(n.xy,n.xy),.05));
#endif
 if(m>1e-20)aN=normalize(N*max(n.z,.15)+(t*n.x-b*n.y)/sqrt(m));}
#endif
 vec3 a=abs(vON);vec2 uv=a.y>=max(a.x,a.z)?vD.xz:a.x>a.z?vD.zy:vD.xy;
 vec4 d1=texture(uDetail,uv/8.),d2=texture(uDetail,uv.yx+.31);
 vec3 T=normalize(cross(N,abs(N.y)>.9?vec3(1,0,0):vec3(0,1,0))),B=cross(N,T);
 vec3 base=pow(max(vC,vec3(0.)),vec3(2.2));base=mix(vec3(lum(base)),base,.86);bool water=false;float gloss=0.,metal=0.,shine=0.,soft=0.;
#if !defined(SKIN)&&!defined(HELD)&&!defined(BEVEL)
 water=distance(vC,uWater)<.012&&N.y>.9;
#endif
#ifdef ASSET
 base=pow(tx.rgb,vec3(2.2));
#ifdef HUMAN
 base*=mix(vec3(1.),mix(vec3(lum(pow(vC,vec3(2.2)))),pow(vC,vec3(2.2)),.68)*2.7,hm.z);if(orm.b>.5)soft=1.;
#else
 base*=vC;
#ifndef CUT
 metal=orm.b;
#endif
#endif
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
#ifdef MATS
 // Matière : repère de la face, relief en parallaxe, puis cartes de pente, d'occlusion et de rugosité.
 float mat=water?0.:floor(vMat+.5),mao=1.,mrough=.85,lit=0.;vec2 mslope=vec2(0.);vec3 mT,mB;
#ifdef ROAD
 mat=vC.r-vC.b>.085?11.:10.;
#elif defined(GROUND)
 mat=11.;
#endif
 {int k=int(mat);vec2 du=vec2(1.,0.),q=uv,ext=a.y>=max(a.x,a.z)?vDim.xz:a.x>a.z?vDim.zy:vDim.xy;
  mT=a.y>=max(a.x,a.z)?vec3(1,0,0):a.x>a.z?vec3(0,0,1):vec3(1,0,0);mB=a.y>=max(a.x,a.z)?vec3(0,0,1):vec3(0,1,0);
  if((k==5||k==13)&&ext.y>ext.x*1.05){q=q.yx;vec3 t=mT;mT=mB;mB=t;}
  mT=unturn(mT);mB=unturn(mB);mT=normalize(mT-N*dot(mT,N));mB=normalize(mB-N*dot(mB,N));
  float S=MS[k],near=1.-smoothstep(uRelief*.5,uRelief+.01,dist);vec2 st=q/S+vOff;
#ifdef DEEP
  if(near>.01&&MD[k]>.008){vec2 step_=-vec2(dot(V,mT),dot(V,mB))/max(dot(V,N),.28)*MD[k]/S*near;float h=1.;vec2 c=st;for(int i=0;i<6;i++){h=1.-float(i+1)/6.;c+=step_/6.;if(textureLod(uMatA,vec3(c,mat),log2(1.+dist*.35)).b>h)break;}st=c;}
#endif
  vec4 A=texture(uMatA,vec3(st,mat)),Bm=texture(uMatB,vec3(st,mat));mslope=(A.xy-.5)*3.;mao=A.a;mrough=Bm.g;
  // Deuxième échelle : casse la répétition au loin.
  float wideT=texture(uDetail,q/23.+vOff*.37).b;vec3 Cm=texture(uMatC,vec3(st,mat)).rgb;float scan=texture(uMatC,vec3(st,mat)).a;bool wall=abs(vWall.y)>1.7&&a.y<.5;
  // Un enduit s'écaille par plaques, au pied et sous les fuites ; ailleurs il reste lisse.
  float wear=1.,ruin=0.;if(wall){vec2 bl=(vR.xz+uBlast.xy)/2048.;ruin=uBlast.z*mix(.30,1.,smoothstep(.36,.58,texture(uDetail,bl*11.).b*.55+texture(uDetail,bl*37.).b*.45));float n1=texture(uDetail,q/17.+vWall.yw*.013).b,n2=texture(uDetail,q/5.3).a;wear=uWear*smoothstep(.60-.24*ruin,.78-.24*ruin,n1*.75+n2*.30+.16*(1.-smoothstep(.2,2.2,vWall.z)));mslope*=mix(.14,1.,wear);mao=mix(1.,mao,wear);mrough=mix(.88,mrough,wear);Bm.b*=wear;base=mix(base,vec3(lum(base))*vec3(.92,.86,.76),ruin*.45);base*=1.-ruin*.78*smoothstep(.34,.62,texture(uDetail,vec2(q.x*.21+vOff.x,q.y*.045)).a*.6+n1*.4);}
  else if(uWear<.5&&(k==1||k==3||k==4)){Bm.b*=.15;mslope*=.4;}
  base*=mix(vec3(.94+.12*texture(uDetail,q*.9).a),mix(vec3((.22+1.68*Bm.r)*mix(.70,1.20,Bm.a)),pow(Cm,vec3(2.2))*4.,scan),wear)*(.80+.44*wideT);
  if(k==6){vec3 ru=vec3(.150,.062,.026)*(.6+.9*Bm.r);base=mix(base,ru,Bm.b*.80);metal=max(metal,(1.-Bm.b)*.35*step(max(vC.r,vC.b)-min(vC.r,vC.b),.09));shine=.3;}
  else if(k==7){base=mix(base,vec3(.21,.080,.028),.45)*mix(vec3(1.),vec3(1.35,1.05,.7),Bm.b);metal=.25*(1.-Bm.b);}
  else if(k==8){base=mix(base,vec3(.12,.058,.030)*(.5+Bm.r),Bm.b*.55);metal=max(metal,.45*(1.-Bm.b));shine=.3;}
  else if(k==3||k==4)base=mix(base,vec3(.30,.275,.225)*(.5+Bm.r),Bm.b*.55);
  else if(k==1)base=mix(base,mix(vec3(.33,.20,.13),vec3(.30,.27,.22),wideT)*(.4+1.2*Bm.r),Bm.b*.70*smoothstep(.40,.62,wideT));
  else if(k==5){float l=lum(base);base=mix(base,l*vec3(1.42,.96,.62),.55);base=mix(base,vec3(l)*vec3(1.08,1.,.88)*1.15,Bm.b*.60);}
  else if(k==9)base=mix(base,vec3(.20,.19,.10),Bm.b*.40);
  else if(k==12)base=mix(base,vec3(.40,.36,.19)*base*3.2,Bm.b*.45);
  else if(k==15){base=mix(base*.10,vec3(.20,.18,.14),Bm.b*.18);shine=.0;}
#ifndef ROAD
#ifndef GROUND
  if((vFront>.5||wall)&&a.y<.5){float W=wall?abs(vWall.y):a.x>a.z?vDim.z:vDim.x,H=wall?abs(vWall.w):vDim.y,x=wall?vWall.x:(a.x>a.z?vD.z:vD.x)+W*.5,y=wall?vWall.z:vD.y+H*.5,n=max(floor(W/2.9),1.),m=max(floor((H-(wall?.1:.5))/(wall?2.7:3.)),1.);vec2 cs=vec2(W/n,(H-(wall?.1:.5))/m),id=floor(vec2(x,y)/cs),f=(vec2(x,y)/cs-id)*cs-vec2(cs.x*.5,wall?min(1.65,cs.y*.56):1.65);
   // Soubassement, bandeau d'étage et génoise.
   if(wall){float fy=max(fwidth(y),.004),up=H-y;base*=mix(1.,.70,1.-smoothstep(.55-fy,.55+fy,y));float g=1.-smoothstep(.34-fy,.34+fy,up);base*=mix(1.,.62+.55*step(.5,fract(up*8.8))*(1.-smoothstep(.03,.12,fy)),g);mao*=mix(1.,.72,(1.-smoothstep(.34,.95,up))*(1.-g));base*=1.-.13*(1.-smoothstep(.05,.05+fy*2.,abs(y-cs.y)))*step(1.5,m);}
   float hw=wall?fract(sin(floor(W*9.)*12.9+floor(H*9.)*7.3)*43758.5):0.;if(wall&&(vWall.y<0.||hw<.16&&W<11.||H<2.1))m=0.;if(wall&&vWall.w<0.&&(id.y<m-1.||mod(id.x,2.)>.5))m=0.;
   if(id.y<m&&y>=0.){vec2 fw=max(fwidth(vec2(x,y)),.004),e=abs(f)-vec2(.52,.78);vec2 is=1.-smoothstep(-fw,fw,e);float in_=is.x*is.y;e-=.13;is=1.-smoothstep(-fw,fw,e);float fr=is.x*is.y;float k=fract(sin(dot(id+floor(vOff*37.)+a.xz*3.,vec2(12.99,78.23))+hw*61.)*43758.5);bool gone=wall&&fract(k*53.7)<ruin*.8;if(gone){k=.1;base*=1.-.75*smoothstep(1.15,.2,abs(f.x))*smoothstep(-.4,.78,f.y)*smoothstep(1.9,.8,f.y);}
    base=mix(base,base*1.35+.02,fr*(1.-in_));mao*=mix(1.,.80,smoothstep(.45,.0,abs(f.y-.95-.13))*step(abs(f.x),.7)*(1.-fr));
    // Volets ouverts de part et d'autre, une teinte par immeuble.
    if(wall&&!gone&&vWall.w>0.&&k<=.42&&cs.x>2.35){float s=abs(f.x)-.55,v=(1.-smoothstep(.46-fw.x,.46+fw.x,s))*smoothstep(-fw.x,fw.x,s)*(1.-smoothstep(.78-fw.y,.78+fw.y,abs(f.y)));float hb=fract(sin(floor(H*50.+.5)*.713)*437.5);vec3 vt=hb<.4?vec3(.10,.15,.12):hb<.6?vec3(.15,.19,.21):hb<.8?vec3(.17,.10,.06):vec3(.24,.23,.19);base=mix(base,vt*mix(1.,.5+.7*fract(f.y*11.),1.-smoothstep(.15,.5,fw.y*11.)),v);mrough=mix(mrough,.7,v);}
    vec3 pane=vec3(.012,.016,.018);float pr=.12;if(k>.80){pane=base*.75;pr=.9;}else if(k>.42){vec3 sh=k>.68?vec3(.10,.15,.12):k>.55?vec3(.15,.19,.21):vec3(.17,.10,.06);float sl=fract(f.y*11.);pane=sh*mix(1.,.45+.75*sl,1.-smoothstep(.15,.5,fw.y*11.))*(.6+.8*wideT);pane*=smoothstep(0.,.02+fw.x,abs(f.x));pr=.75;}else{float bar=max(1.-smoothstep(.02,.02+fw.x,abs(f.x)),1.-smoothstep(.02,.02+fw.y,abs(f.y-.15)));pane=mix(pane,vec3(.20,.18,.15),bar);pr=mix(k<.18?.9:.08,.8,bar);}
    if(gone){float pl=f.y*4.6+fract(k*7.),b=floor(pl);pane=fract(k*17.3+hw*3.)<.5?vec3(.17,.115,.070)*(.65+.7*fract(sin(b*3.7+hw*31.+id.x)*917.))*step(.07,fract(pl)):vec3(.006);pr=.95;}pane*=1.-.55*smoothstep(.45,.78,f.y);base=mix(base,pane,in_);mrough=mix(mrough,pr,in_);mslope*=1.-in_;metal*=1.-in_;if(wall&&k<=.42&&fract(k*91.7)<uLit){lit=in_*(1.-max(1.-smoothstep(.02,.02+fw.x,abs(f.x)),0.))*(.55+.45*fract(k*37.));base=mix(base,vec3(1.,.62,.28),lit);}float sill=(1.-smoothstep(.0,.05,abs(f.y+.98)))*step(abs(f.x),.68);base=mix(base,base*.55,sill*.6);}}
  // Vitres modelées de près : allumées le soir, noires là où le bâti a souffert.
  if(vDim.y<.001&&!wall&&a.y<.3&&vC.b>vC.r*1.3&&vC.b>.17&&vC.b<.31){vec3 c=floor(vPane/vec3(3.2));float k=fract(sin(dot(c,vec3(12.99,41.3,78.23)))*43758.5),hurt=uBlast.z*mix(.30,1.,smoothstep(.36,.58,texture(uDetail,vPane.xz/2048.*11.).b*.55+texture(uDetail,vPane.xz/2048.*37.).b*.45));
   if(k<uLit){lit=(.35+.45*fract(k*37.))*(.55+.9*wideT);base=mix(base,vec3(1.,.62,.28),lit);}else if(fract(k*53.7)<hurt*.85){float pl=vD.y*4.6,id=floor(pl);bool wood=fract(k*17.3)<.5&&fract(sin(id*7.1+k*91.)*437.5)<.86;base=wood?vec3(.17,.115,.070)*(.65+.7*fract(sin(id*3.7+k*31.)*917.))*step(.07,fract(pl))*(.7+.6*wideT):vec3(.004);mrough=.95;}}
  // Salissures : pied des volumes, coulures sous les arêtes hautes.
  if(vDim.y>.25&&a.y<.6&&k!=15){float hgt=vD.y+vDim.y*.5,top=vDim.y*.5-vD.y,sp=min(vDim.y*.45,.75);float g=texture(uDetail,q*vec2(.9,.35)+vOff).a,str=texture(uDetail,vec2(q.x*1.7+vOff.x,q.y*.10)).a;
   base*=1.-.42*(1.-smoothstep(0.,sp,hgt+(g-.5)*sp*1.2));base*=1.-.30*smoothstep(.48,.66,str)*(1.-smoothstep(0.,min(vDim.y,2.6),top));mao*=mix(.72,1.,smoothstep(0.,.12+sp*.25,hgt));}
#endif
#endif
 }
#endif
#ifdef SKIN
 float kind=vKind;{vec3 T=normalize(vON);T*=T;vec4 g=texture(uDetail,vD.xy*4.)*T.z+texture(uDetail,vD.zy*4.)*T.x+texture(uDetail,vD.xz*4.)*T.y,h=texture(uDetail,vD.xy*15.)*T.z+texture(uDetail,vD.zy*15.)*T.x+texture(uDetail,vD.xz*15.)*T.y;float close=1.-smoothstep(3.,14.,dist);
  if(kind<.5){base*=.80+.36*g.b;
   // Buste : boutonnière et boutons, au pixel.
   if(kind>.1&&vON.z<-.3&&vD.y<1.37){float w=fwidth(vD.x)+1e-5,x=abs(vD.x),b=length(vec2(vD.x,(fract(vD.y/.075)-.5)*.075));base*=1.-.45*(1.-smoothstep(.0012,.0012+w*1.5,abs(x-.016)))*close;base=mix(base,vec3(.42,.38,.28),(1.-smoothstep(.0062,.0062+w,b))*close);}N=normalize(N+(h.xyz-.5)*.5*close);}
  else if(kind<1.5||kind>6.5&&kind<7.5){soft=1.;base*=vec3(.90,.86,.84)+vec3(.22,.26,.28)*g.b;base*=mix(1.,.86+.28*h.a,close);N=normalize(N+(h.xyz-.5)*.22*close);shine=.35;}
  else if(kind<2.5){base*=.62+.70*g.b;N=normalize(N+(h.xyz-.5)*.35*close);shine=.45;}
  else if(kind<3.5){float chip=smoothstep(.55,.70,g.a);base*=.75+.45*g.b;base=mix(base,vec3(.30,.28,.25),chip*.55);shine=.6;metal=chip*.6;}
  else if(kind<4.5){float strand=texture(uDetail,vec2(vD.x*9.+vD.z*7.,vD.y*1.6)).a;base*=.55+.95*strand;N=normalize(N+vec3(strand-.5,0.,strand-.5)*.9*close);shine=.5;}
  if(kind>6.5&&kind<7.5&&vON.z<.1){ // sourcils, paupières, lèvres, joues
   vec3 q=vD;float x=abs(q.x),w=fwidth(q.y)+1e-5,brow=abs(q.y-(1.6135+.10*(x-.018)-.9*(x-.032)*(x-.032)*8.)),bw=.0052*(1.-smoothstep(.030,.052,x))+.0012;
   float hairs=texture(uDetail,vec2(q.x*26.+q.y*9.*sign(q.x),q.y*7.)).a;base=mix(base,min(base*.22,vec3(.09)),(1.-smoothstep(bw-w,bw+w+.0012,brow))*smoothstep(.013,.017,x)*(1.-smoothstep(.050,.054,x))*(.55+.6*hairs));
   float lid=length(vec2((x-.032)*.62,q.y-1.588));base*=1.-.42*(1.-smoothstep(.0085,.0155,lid));
   float lip=length(vec2(q.x*.30,(q.y-1.5112)));base=mix(base,base*vec3(1.02,.60,.60),(1.-smoothstep(.0070,.0092,lip))*step(q.z,-.055));
   base*=mix(vec3(1.),vec3(1.07,.93,.91),(1.-smoothstep(.008,.026,length(vec2(x-.042,q.y-1.545))))*.8);}
  if(kind>4.5&&kind<5.5)shine=.7;
  if(kind>5.5&&kind<6.5){float w=fwidth(vD.y),q=abs(fract(vD.y/.044)-.5)*.044;base=mix(base,vec3(.62,.61,.54),smoothstep(-w,w,q-.0125)*(1.-smoothstep(.1,.35,w/.022)))*(.80+.36*g.b);N=normalize(N+(h.xyz-.5)*.5*close);}}
#endif
#ifdef SKIN
 if(kind>7.5){float close=1.-smoothstep(5.,18.,dist),e=0.;vec3 T=normalize(vON);T*=T;float side=T.y>T.x?vD.x:vD.y;
  if(kind<8.5){ // pelage : mèches couchées vers l'arrière, racine sombre, pointe claire
   vec2 lie=vec2(0.,(vD.y+vD.x*.6)*.5);
   #define LOCK(f,l) (texture(uDetail,vec2(vD.y*f,vD.z*l)+lie).a*T.x+texture(uDetail,vec2(vD.x*f,vD.z*l)+lie).a*T.y+texture(uDetail,vec2(vD.x*f,vD.y*l)).a*T.z)
   float a=LOCK(7.,1.1),b=LOCK(19.,2.6),patch_=texture(uDetail,vD.zy*.9+vD.xx*.3).b;e=(a*.6+b*.4)*.011;
   base*=mix(1.,(.42+1.05*a)*(.66+.62*b),.35+.65*close)*(.80+.40*patch_);shine=.12;soft=.4;}
  else if(kind>11.5){ // membrane d'aile : nervures fines, irisation, lumière traversante
   vec3 q=vec3(vD.x*17.+vD.z*3.,0.,vD.z*8.5),id=floor(q),f=q-id;float a=9.,b=9.;for(int i=0;i<9;i++){vec2 c=vec2(i%3-1,i/3-1),r=fract(sin(vec2(dot(id.xz+c,vec2(127.1,311.7)),dot(id.xz+c,vec2(269.5,183.3))))*43758.5453),v=c+.2+.6*r-f.xz;float l=length(v);if(l<a){b=a;a=l;}else b=min(b,l);}
   float w=length(fwidth(q.xz)),vein=(1.-smoothstep(.05,.09+w,b-a))*(1.-smoothstep(.5,1.4,w)),fr=pow(1.-abs(dot(N,V)),2.);base=mix(base*1.12+(.5+.5*cos(6.28*(fr*1.3+vD.z*1.5+vec3(0.,.33,.67))))*(.05+.22*fr),base*.24,vein);e=vein*.0012;soft=1.;shine=1.6;}
  else if(kind<10.5){ // écailles et chitine : cellules dans le volume, donc sans couture
   bool scale=kind<9.5;vec3 q=vD*(scale?vec3(kind>9.1?21.:46.):vec3(13.,13.,17.)),id=floor(q),f=q-id;float d1_=9.,d2_=9.,tone=0.;
   vec3 o=step(.5,f)*2.-1.;for(int i=0;i<8;i++){vec3 c=vec3(i&1,(i>>1)&1,(i>>2)&1)*o,r=fract(sin(vec3(dot(id+c,vec3(127.1,311.7,74.7)),dot(id+c,vec3(269.5,183.3,246.1)),dot(id+c,vec3(113.5,271.9,124.6))))*43758.5453),v=c+.25+.5*r-f;float l=dot(v,v);if(l<d1_){d2_=d1_;d1_=l;tone=r.x;}else d2_=min(d2_,l);}
   float rim=sqrt(d2_)-sqrt(d1_),w=min(length(fwidth(q)),1.),far=1.-smoothstep(.35,1.,w);
   if(scale){float cell=smoothstep(0.,.40+w,rim);e=cell*(kind>9.1?.0042:.0016)*far;base*=mix(1.,(.60+.45*cell)*(.86+.28*tone),far*.9);shine=.8;}
   else{float seg=abs(fract(vD.z/.105+.08*sin(vD.x*9.))-.5)*2.,g=smoothstep(.0,.16+fwidth(vD.z)*12.,1.-seg),pit=texture(uDetail,vec2(side,vD.z)*9.).a;e=(g*.004+pit*.0004)*far;
    base*=(.50+.55*g)*(.84+.32*tone*far)*(.80+.36*pit);float fr=pow(1.-max(dot(N,V),0.),3.);base+=base*fr*vec3(.25,.75,.65);shine=1.3;
    // Carapace marine : mate, tachée de calcaire et d'algues, humide seulement dans les creux.
    if(kind>10.1){float al=texture(uDetail,vec2(side,vD.z)*1.7+vD.y*.6).a,ca=smoothstep(.60,.80,texture(uDetail,vec2(side*3.1,vD.z*3.1)+vD.y).b);base=mix(base*mix(vec3(.72,.82,.62),vec3(1.12,1.05,.98),al),vec3(.50,.47,.40),ca*.45*g);e+=ca*.0012*far;shine=.28+.45*(1.-g);}}}
  else{ // plumage : rangs imbriqués, rachis et liseré clair
   vec2 q=vec2(side,vD.z)/vec2(.040,.052);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 f=vec2(fract(q.x)-.5,fract(q.y));float edge=f.y-(1.-1.6*f.x*f.x),w=fwidth(q.y)+1e-4,far=1.-smoothstep(.3,.9,w),tip=smoothstep(-.20,-.02,edge)*(1.-smoothstep(0.,w,edge)),shade=smoothstep(0.,w+.02,edge),barb=texture(uDetail,vec2(f.x*2.+f.y*1.4*sign(f.x),f.y*.5)+row*.37).a,tone=fract(sin(dot(vec2(floor(q.x),row),vec2(12.99,78.23)))*43758.5);
   e=sin(f.y*3.1416)*.0016*far;base*=mix(1.,(.70+.45*barb)*(.86+.28*tone)*(1.-.22*shade)*(1.+.22*tip)*(1.-.16*(1.-smoothstep(.02,.08+w,abs(f.x)))),far);shine=.55;}
  if(close>0.){vec3 dx=dFdx(vR),dy=dFdy(vR),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);N=normalize(abs(det)*N-sign(det)*(dFdx(e)*r1+dFdy(e)*r2)*close);}}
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
#ifdef MATS
 emissive=max(emissive,lit*.26); float mk=emissive>.05?.25:1.;N=normalize(N-(mT*mslope.x+mB*mslope.y)*mk);rough=mrough;
#elif defined(ASSET)
 N=aN;rough=clamp(orm.g,.05,1.);
#elif !defined(SKIN)
 vec2 b=(d1.xy-.5)*.35+(d2.xy-.5)*.3;N=normalize(N+(T*b.x+B*b.y)*(emissive>.05?0.:1.));base*=(.70+.42*d1.z+.22*d2.w)*mix(1.,.93+.14*d2.z,step(.5,N.y));
#endif
  
#ifdef MATS
  rough=mix(rough,rough*.72,metal);
#elif !defined(ASSET)
  if(metal>.01||shine>.01)rough=mix(.52-.16*shine,.36+.22*d2.w,metal);
#endif

  if(gloss>.01){N=normalize(mix(N,G+vec3(d1.x-.5,0.,d1.y-.5)*.12,gloss));rough=mix(rough,.06,gloss);}
  else if(wet>.001){float flat_=smoothstep(.93,.99,G.y),pud=flat_*smoothstep(.57,.68,d1.z+wet*.10)*wet;base*=mix(1.,.55,wet*mix(.6,1.,flat_));rough=mix(mix(rough,rough*.45,wet),.05,pud);
   if(pud>.01){vec2 r=vec2(0.);if(uRain>.01&&dist<28.){vec2 c=uv*3.,f=fract(c)-.5;float h=fract(sin(dot(floor(c),vec2(12.99,78.23)))*43758.5),t=fract(uTime*1.3+h),l=length(f);r=f/max(l,.02)*sin((l-t*.5)*42.)*smoothstep(.09,0.,abs(l-t*.5))*(1.-t)*uRain*.35;}
    N=normalize(mix(N,G+vec3(r.x,0.,r.y),pud));}}}
 vec3 amb,sunl;float direct=0.;
 if(uIndoor>.5){float l=.42+max(dot(N,uLegacyL),0.)*.52+N.y*.15+.15;amb=vec3(pow(l,2.2));sunl=vec3(0.);}
 else{float nl=dot(N,uL),sh=0.;direct=max(nl,0.);if(uSunC.g>1e-5&&nl>-.5*soft-.001)sh=sunShadow(vR,G,still(gl_FragCoord.xy))*cloudShadow(vR);direct*=sh;
  sunl=uSunC*direct;
#if defined(MATS)&&!defined(GROUND)&&!defined(ROAD)
  if(uPoolY.x>-1e5&&uSunC.g>1e-5){float up=vR.y-uPoolY.x;vec2 e=max(abs(vR.xz-uPool.xy)-uPool.zw,0.);float k=smoothstep(3.2,0.,up)*step(-1.5,up)*smoothstep(4.,0.,length(e))*(1.-abs(G.y))*max(uL.y,0.);
   if(k>.01){vec3 w=vR+uDetailCam;sunl+=uSunC*k*max(caustic(vec2(w.x+w.z,w.y*.7+w.x*.3)*.55,uTime*.8)-.35,0.)*.45;}}
#endif
#if defined(SKIN)||defined(HUMAN)
  // Diffusion sous la peau : le rouge voyage plus loin que le bleu, surtout où la courbure est forte.
  if(soft>.5){float cv=clamp(length(fwidth(G))/max(length(fwidth(vR)),1e-5)*.030,.15,1.);vec3 w=vec3(.50,.17,.08)*cv,q=max((vec3(nl)+w)/(1.+w),0.);sunl=uSunC*mix(sh,sqrt(sh),.35)*q*q*(3.-2.*q)*.5+uSunC*sh*q*.5;
   float back=pow(max(dot(-V,normalize(uL+N*.45)),0.),4.);sunl+=uSunC*sh*back*cv*vec3(.55,.13,.05);}
#endif
float up=N.y*.5+.5;vec3 bounce=(uAmbS+uSunC*max(uL.y,0.)*.55)*vec3(.20,.175,.135);
  vec3 side=sky(normalize(vec3(N.x,.12,N.z)))*3.14159;
  amb=mix(bounce,uAmbS,up)*.72+side*(1.-abs(N.y))*.22;}
#ifdef GRASS
 sunl+=uSunC*pow(max(dot(-V,uL),0.),3.)*.30*vec3(.85,1.,.40)*step(1e-5,uSunC.g)*vC.g*2.;
#endif
#ifdef LEAF
 sunl+=uSunC*pow(max(dot(-V,uL),0.),3.)*.35*vec3(.8,1.,.35)*step(1e-5,uSunC.g);amb*=.95+.7*tuft;
#endif
#ifdef CUT
 sunl+=uSunC*(.10+.28*pow(max(dot(-V,uL),0.),4.))*vec3(.85,1.,.40)*step(1e-5,uSunC.g);amb*=.95;
#endif
 amb*=vX.z;sunl*=vX.z;vec3 L=vec3(0.),Ls=vec3(0.);float ao_=1.;
#ifdef MATS
 ao_=mix(1.,mao,1.-smoothstep(40.,120.,dist));amb*=ao_;sunl*=mix(1.,ao_,.45);
#endif
#ifdef ASSET
 ao_=orm.r;amb*=ao_;sunl*=mix(1.,ao_,.3);
#endif
 float a2=max(rough*rough,.004);a2*=a2;float nv=max(dot(N,V),1e-3);
#ifdef CUT
 nv=max(abs(dot(N,V)),.55);
#endif

 for(int i=0;i<12;i++){if(i>=uLights)break;vec3 p=uLP[i].xyz-vR;float r=uLP[i].w,q=dot(p,p),f=max(1.-q*q/(r*r*r*r),0.);vec3 l=p*inversesqrt(q+1e-4),e=uLC[i]*f*f/(q+1.);float nl=dot(N,l);L+=e*max(nl*.8+.2,0.);if(nl>0.){float nh=max(dot(N,normalize(l+V)),0.),k=nh*nh*(a2-1.)+1.;Ls+=e*nl*min(a2/(3.1416*k*k),40.);}}
 vec3 wp=uWristPos-vR;float wd=length(wp);L+=uWristColor*(pow(max(0.,1.-wd/11.),1.65)*1.25*max(.12,dot(N,wp/max(wd,.01)))*uWristOn*vX.y);
 vec3 col=base/3.14159*(amb+sunl+L);
 if(uIndoor>.5)col*=3.14159;
 // Fresnel et GGX pour toutes les surfaces : chacune renvoie un peu de ciel, davantage en rasant.
 {float f0=water?.02:.04;
#ifdef MATS
  if(mat>14.5)f0=.10;
#endif
  vec3 F0=mix(vec3(f0),max(base,vec3(.06)),metal);float fr=pow(1.-nv,5.);vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*fr;
  vec3 R=reflect(-V,N);float under=smoothstep(-.25,.05,R.y);R.y=abs(R.y);vec3 env;
  if(uIndoor>.5)env=mix(uFogC*.25,uFogC*.9+vec3(.05,.045,.035),smoothstep(-.2,.9,R.y*under))*mix(1.5,.8,rough);
  else{env=mix(sky(R)*mix(1.,.55,uAir.y*.4),uAmbS/3.1416,rough*.85);env=mix((uAmbS+uSunC*max(uL.y,0.)*.5)*vec3(.06,.052,.040),env,under);}
  float so=clamp(pow(nv+ao_,exp2(-16.*rough-1.))-1.+ao_,0.,1.)*vX.z;col*=1.-metal*.85;
  float kill=mix(1.,.55,smoothstep(.55,.95,rough));col=col*(1.-F*kill)+env*F*kill*so;
  vec3 H=normalize(uL+V);float nh=max(dot(N,H),0.),k=nh*nh*(a2-1.)+1.;vec3 Fh=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
  if(uIndoor<.5)col+=uSunC*direct*Fh*min(a2/(3.1416*k*k),60.)*.25/mix(1.,nv*.5+.5,rough);else{float dl=max(dot(N,uLegacyL),0.);vec3 hi=normalize(uLegacyL+V);float ni=max(dot(N,hi),0.),ki=ni*ni*(a2-1.)+1.;col+=F0*dl*min(a2/(3.1416*ki*ki),30.)*.35*ao_*vX.z;}
  col+=Ls*F*.25*so;}
#if defined(MATS)&&!defined(ROAD)&&!defined(GROUND)
 // Tissu : duvet rasant.
 if(mat>12.5&&mat<13.5)col+=base*amb/3.1416*pow(1.-nv,3.)*.9;
#endif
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
 const giF=head+common+shadow+view+`in vec2 vUV;layout(location=0)out vec4 o;layout(location=1)out vec4 v;uniform sampler2D uColor,uCloud;uniform vec2 uPx;uniform float uVol,uCamY,uIndoor;uniform vec3 uFogC,uDetailCam;uniform int uLights;uniform vec4 uLP[12];uniform vec3 uLC[12];
// Densité de brume : nappe basse, volutes portées par le vent.
float haze(vec3 r){float h=max(r.y+uCamY,0.),n=textureLod(uN3,(r+uDetailCam+vec3(uTime*.35,0.,uTime*.12)).xzy/vec3(32.,32.,16.),0.).r;return uIndoor>.5?.35+1.5*smoothstep(.35,.75,n)*exp(-h*.45):.55+(.25+1.9*smoothstep(.30,.80,n))*exp(-h*.09);}
void main(){vec3 P=at(vUV);o=vec4(0.,0.,0.,1.);v=vec4(0.);float j=fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.25,.0625))+.03125);
 if(P.z<uNF.y*.96){vec3 a=at(vUV+vec2(uPx.x,0.))-P,b=P-at(vUV-vec2(uPx.x,0.)),c=at(vUV+vec2(0.,uPx.y))-P,e=P-at(vUV-vec2(0.,uPx.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));if(dot(N,P)>0.)N=-N;
  float ao=0.;vec3 gi=vec3(0.);for(int i=0;i<GI_TAPS;i++){float t=(float(i)+j)/float(GI_TAPS),w=(float(i)+j)*2.39996*1.7+j*6.2832,r=mix(.12,5.,t*t);vec2 uv=vUV+vec2(cos(w),sin(w))*min(r/(P.z*uTan*2.),vec2(.32));if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))continue;
   vec3 S=at(uv)-P;float l=length(S),nd=max(dot(N,S)/max(l,1e-3)-.06-P.z*.0006,0.);ao+=nd*smoothstep(2.6,.2,l);gi+=min(textureLod(uColor,uv,0.).rgb,vec3(30.))*nd*smoothstep(7.,.6,l);}
  o=vec4(gi/float(GI_TAPS)*2.2,clamp(1.-ao*3./float(GI_TAPS),.12,1.));}
 if(uVol>.5){float dep=P.z*length(vec3((vUV*2.-1.)*uTan,1.)),far=uIndoor>.5?26.:190.,len=min(dep,far);vec3 d=normalize(uF+uR*(vUV.x*2.-1.)*uTan.x+uU*(vUV.y*2.-1.)*uTan.y),s=vec3(0.);float c=dot(d,uL),sig=uIndoor>.5?.016:uAir.x*.6+.00020,T=1.;
  float g=.68,ph=(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5))+.03;float cl=1.;vec3 sun=uSunC*ph,fill=uIndoor>.5?uFogC*.35:uAmbS*.045;
  for(int i=0;i<VOL_STEPS;i++){float a=float(i)+j,t=len*a*a/float(VOL_STEPS*VOL_STEPS),dt=len*(2.*a+1.)/float(VOL_STEPS*VOL_STEPS);vec3 q=d*t;float k=haze(q)*sig;vec3 e=fill;if(uSunC.g>1e-5)e+=sun*mix(sunShadow(q,vec3(0.),j),.65,smoothstep(35.,130.,t))*((i&3)==0?cl=cloudShadow(q):cl);
   for(int n=0;n<6;n++){if(n>=uLights)break;vec3 p=uLP[n].xyz-q;float r=uLP[n].w,d2=dot(p,p),f=max(1.-d2*d2/(r*r*r*r),0.);e+=uLC[n]*f*f/(d2+.6)*.16;}
   s+=e*k*dt*T;T*=exp(-k*dt);}
  // Rayons du soleil : le ciel clair autour du disque, masqué par les toits, les arbres et les nuages.
  if(uIndoor<.5&&uSunC.g>1e-5){vec3 q=vec3(dot(uL,uR),dot(uL,uU),dot(uL,uF));if(q.z>.15){vec2 to=q.xy/q.z/uTan*.5+.5-vUV;float edge=smoothstep(1.5,.6,length(to+vUV-.5)),near=exp(-dot(to,to)*3.2),r=0.;if(edge*near>.01){for(int i=0;i<16;i++){float k=(float(i)+j)/16.;vec2 u=vUV+to*k;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;if(textureLod(uDepth,u,0.).r>=1.)r+=(1.-k*.55)*textureLod(uCloud,u,0.).a;}
    s+=uSunC*.014*edge*near*pow(r/11.6,2.)*(1.+uAir.x*60.);}}}
  v=vec4(s,1.-T);}}`;
 const blurF=head+view+`in vec2 vUV;layout(location=0)out vec4 o;layout(location=1)out vec4 v;uniform sampler2D uA,uB;uniform vec2 uPx;
void main(){float z=eye(vUV),w=0.;o=vec4(0.);v=vec4(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=vUV+(vec2(x,y)+.5)*uPx;float k=exp(-abs(eye(u)-z)/(z*.02+.02));o+=textureLod(uA,u,0.)*k;v+=textureLod(uB,u,0.)*k;w+=k;}if(w<.001){o=textureLod(uA,vUV,0.);v=textureLod(uB,vUV,0.);}else{o/=w;v/=w;}}`;
 const downF=head+`in vec2 vUV;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uKnee;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(texture(uA,vUV+vec2(i&1,i>>1)*2.*uPx-uPx).rgb,vec3(200.));float l=max(s.r,max(s.g,s.b));c+=uKnee>0.?s*max(l-uKnee,0.)/max(l,1e-4):s;}o=vec4(c*.25,1.);}`;
 const upF=head+`in vec2 vUV;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vUV).rgb*4.;for(int i=0;i<4;i++){vec2 s=vec2(i&1,i>>1)*2.-1.;c+=texture(uA,vUV+s*uPx).rgb*2.+texture(uA,vUV+vec2(s.x,0.)*uPx*float(i<2)+vec2(0.,s.y)*uPx*float(i>=2)).rgb;}o=vec4(c/16.,1.);}`;
 const finalF=head+view+`in vec2 vUV;out vec4 o;uniform sampler2D uColor,uA,uB,uBloom;uniform float uExposure,uGI,uRain,uTime,uIndoor,uNight;uniform vec2 uPx,uHalf,uWindV;uniform vec3 uRainC;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// ACES : ajustement RRT + ODT, avec désaturation naturelle des hautes lumières.
vec3 aces(vec3 x){x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
void main(){vec4 s=texture(uColor,vUV);float z=eye(vUV),d=textureLod(uDepth,vUV,0.).r;vec3 c=s.rgb;
 // netteté légère, bornée par le voisinage : compense la résolution dynamique
 vec3 a=texture(uColor,vUV+vec2(uPx.x,0.)).rgb,b=texture(uColor,vUV-vec2(uPx.x,0.)).rgb,e=texture(uColor,vUV+vec2(0.,uPx.y)).rgb,f=texture(uColor,vUV-vec2(0.,uPx.y)).rgb;
 c=clamp(c+(c*4.-a-b-e-f)*.10,min(c,min(min(a,b),min(e,f))),max(c,max(max(a,b),max(e,f))));
 if(uGI>.5){vec4 g=vec4(0.),v=vec4(0.);float w=0.;for(int i=0;i<4;i++){vec2 u=vUV+(vec2(i&1,i>>1)-.5)*uHalf;float k=exp(-abs(eye(u)-z)/(z*.03+.03))+1e-4;g+=textureLod(uA,u,0.)*k;v+=textureLod(uB,u,0.)*k;w+=k;}g/=w;v/=w;
  if(d<1.){float m=max(max(c.r,c.g),max(c.b,1e-4));c*=mix(1.,g.a,s.a*(1.-uIndoor*.35));c+=g.rgb*(c/m)*.55*(.25+.75*s.a);}c=c*(1.-v.a*mix(.35,.8,uIndoor))+v.rgb;}
 c+=texture(uBloom,vUV).rgb*mix(mix(.10,.22,uNight),.17,uIndoor);
 if(uRain>.003){vec3 dir=normalize(uF+uR*(vUV.x*2.-1.)*uTan.x+uU*(vUV.y*2.-1.)*uTan.y);float q=length(dir.xz),r=0.;if(q>.12)for(int i=0;i<4;i++){float D=2.5*pow(2.,float(i));if(D/q>z*length(vec3((vUV*2.-1.)*uTan,1.)))break;vec2 p=vec2(atan(dir.x,-dir.z)*(26.+D*9.),dir.y/q*D*.55);p.x+=p.y*dot(uWindV,vec2(-dir.z,dir.x)/q)*.55;p.y+=uTime*(5.2+float(i)*.3)+h21(vec2(floor(p.x),i))*17.;vec2 g=floor(p);float n=h21(g+float(i)*7.);vec2 l=fract(p);r+=step(1.-uRain*.55,n)*smoothstep(.055,.0,abs(l.x-.5))*smoothstep(0.,.3,l.y)*smoothstep(1.,.6,l.y)*(.5-.07*float(i));}c+=uRainC*r*.55;}
 c*=uExposure;c=aces(c*mix(1.95,2.7,uIndoor));float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,mix(1.08,.80,uNight));c*=mix(vec3(1.01,1.,.965),vec3(.90,.97,1.09),uNight*(1.-uIndoor));
 c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)/255.;o=vec4(c,uIndoor>.5&&d>=1.?0.:1.);}`;
 const waterV=V060_WATER_GLSL.vertex(head,attrs),waterF=V060_WATER_GLSL.fragment(head,common,shadow);
 return{head,common,shadow,waterV,waterF,full,sceneV,sceneF,depthV,depthF,noiseF,cloudF,skyF,giF,blurF,downF,upF,finalF};
})();
