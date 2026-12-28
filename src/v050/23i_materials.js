/* Matières procédurales : seize couches calculées une fois sur le GPU.
   Carte A : pente (RG), hauteur (B), occlusion (A). Carte B : teinte, rugosité,
   usure, cavité. La matière se déduit de la couleur, de la forme et de la taille
   d'un objet ; aucune donnée du monde n'est modifiée. */
const MistralMaterials=(()=>{
 const ID={smooth:0,plaster:1,concrete:2,stone:3,brick:4,wood:5,paint:6,rust:7,panel:8,tile:9,asphalt:10,dirt:11,rock:12,fabric:13,floor:14,glass:15};
 // Côté du motif en mètres (64 en est un multiple : la caméra boucle tous les 64 m) et relief réel.
 const SIZE=[2,2.56,3.2,2.56,1.6,1.28,1.6,1.6,2.56,1.6,3.2,4,4,.5,2,2],DEPTH=[.001,.010,.010,.034,.014,.011,.004,.007,.016,.060,.009,.040,.110,.003,.005,.001];
 /* Famille d'une couleur du jeu : même calcul que matAuto() côté GLSL. */
 function family(c){const v=Math.max(...c),lo=Math.min(...c),s=(v-lo)/Math.max(v,.02),[r,g,b]=c;
  if(v<.24)return'dark';if(s<.165)return v>.60?'pale':v<.335||g>r+.008?'metal':'grey';
  if(b>=r&&g>=r)return b>=g*.86&&v>.34?'glass':'cool';if(g>=r)return'green';
  if(s<.36)return'tan';if(s<.47&&g/r>.78)return v>.52?'earth':'cloth';if(g/r>.74)return'amber';return g/r<.36?'red':g/r<.56&&s>.70?'rust':'ochre';}
 function of(d){const c=d.color;if(!c||(d.emissive||0)>.12)return ID.smooth;if(d.fabric)return ID.fabric;if(d.matiere)return ID[d.matiere];const s=d.scale||[1,1,1],mesh=d.mesh||'cube',[a,b,l]=[...s].map(Math.abs).sort((x,y)=>x-y),k=family(c),round=mesh==='sphere'||mesh==='cone',slab=s[1]<.8&&Math.min(s[0],s[2])>Math.max(1.4,s[1]*3),h=Math.abs(Math.sin((d.pos?.[0]||0)*12.9898+(d.pos?.[2]||0)*78.233)*43758.5453)%1;
  if(mesh==='roof')return k==='metal'||k==='dark'||k==='grey'?ID.panel:ID.tile;
  if(d.v061Kind==='rock'||round&&l>.5&&['tan','grey','earth','cloth','pale'].includes(k))return ID.rock;
  // Même règle que le couvert végétal : l'herbe ne pousse pas sur un carrelage.
  if(slab&&c[0]-c[2]>.10&&c[0]-c[1]<.15&&c[1]>c[2]&&c[0]<.78&&Math.min(s[0],s[2])>=5)return ID.dirt;
  // Chemins et chaussées sombres posés au sol : bitume, pas tôle.
  if(slab&&k==='dark'&&s[1]<=.16&&Math.abs(d.pos?.[1]??9)<.3)return ID.asphalt;
  if(slab)return k==='earth'||k==='cloth'||k==='green'?ID.dirt:k==='grey'||k==='metal'?(c[0]<.40?ID.asphalt:ID.concrete):k==='dark'?ID.panel:k==='tan'||k==='pale'?ID.floor:k==='glass'?ID.glass:k==='rust'||k==='red'?ID.tile:ID.wood;
  switch(k){
   case'glass':return a<.35?ID.glass:ID.paint;
   case'pale':return l>1.6?ID.plaster:ID.paint;
   case'tan':return b>1.6?(h<.55?ID.plaster:ID.stone):l>1?ID.stone:ID.fabric;
   case'earth':return b>1.6?ID.plaster:a<.3?ID.wood:ID.fabric;
   case'cloth':return b>2?ID.plaster:ID.fabric;
   case'grey':return ID.concrete;
   case'metal':return b>1.6?ID.panel:ID.paint;
   case'dark':return b>1.6?ID.panel:ID.paint;
   case'ochre':return b>2.4&&a>.3?(h<.68?ID.plaster:ID.brick):ID.wood;
   case'rust':return b>2.4&&a>.3?ID.brick:ID.rust;
   default:return b>2.4?ID.plaster:ID.paint;}}
 /* Immeuble de décor sans fenêtres modelées : le shader en dessine. Jamais sur le bâti relevé. */
 function facade(d,w){const s=d.scale;if(!w||w.v046||w.indoor||w.v020Interior||w.v050CityInterior||w.isShelter||(d.mesh||'cube')!=='cube'||!s||s[1]<6.5||s[1]>90||Math.min(s[0],s[2])<5||Math.max(s[0],s[2])>60||(d.alpha??1)<1||![ID.plaster,ID.concrete,ID.stone,ID.brick].includes(of(d)))return false;
  const R=Math.hypot(s[0],s[2])/2+.8;let n=0;for(const o of w.staticDraws||[]){const q=o.scale;if(!q||o===d||Math.max(...q)>4||q[1]<.5||Math.abs(o.pos[1]-d.pos[1])>s[1]/2)continue;if(Math.hypot(o.pos[0]-d.pos[0],o.pos[2]-d.pos[2])<R&&++n>5)return false;}return true;}
 const list=a=>a.map(v=>v.toFixed(4)).join();
 const read=`
uniform mediump sampler2DArray uMatA,uMatB,uMatC;uniform float uRelief;
const float MS[16]=float[16](${list(SIZE)}),MD[16]=float[16](${list(DEPTH)});
float matAuto(vec3 c,vec3 n){float v=max(c.r,max(c.g,c.b)),s=(v-min(c.r,min(c.g,c.b)))/max(v,.02),q=c.g/max(c.r,.01);bool top=n.y>.55;
 if(v<.24)return top?8.:6.;if(s<.165)return v>.60?1.:v<.335||c.g>c.r+.008?(top?2.:6.):2.;
 if(c.b>=c.r&&c.g>=c.r)return c.b>=c.g*.86&&v>.34?15.:6.;if(c.g>=c.r)return 6.;
 if(s<.36)return top?2.:1.;if(s<.47&&q>.78)return top?11.:1.;if(q>.74)return 6.;if(q<.36)return top?9.:6.;return top?9.:q<.56&&s>.70?7.:1.;}
`;
 /* Fabrication, première passe : hauteur, teinte, rugosité, usure sur un carré raccordable. */
 const makeF=`in vec2 vUV;out vec4 o;uniform int uLayer;
float hs(vec2 p,float k){uvec3 q=uvec3(ivec3(p,k))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;n^=n>>15;n*=2246822519u;return float(n>>8)/16777215.;}
float vn(vec2 p,vec2 f,float k){p*=f;vec2 i=floor(p),r=p-i;r=r*r*r*(r*(r*6.-15.)+10.);return mix(mix(hs(mod(i,f),k),hs(mod(i+vec2(1,0),f),k),r.x),mix(hs(mod(i+vec2(0,1),f),k),hs(mod(i+1.,f),k),r.x),r.y);}
float fb(vec2 p,vec2 f,float k){float s=0.,a=.5;for(int i=0;i<5;i++){s+=vn(p,f,k+float(i))*a;f*=2.;a*=.5;}return s/.969;}
float fb(vec2 p,float f,float k){return fb(p,vec2(f),k);}
vec3 wo(vec2 p,float f,float k){p*=f;vec2 i=floor(p),r=p-i;float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,f);float d=length(g+vec2(hs(c,k),hs(c,k+31.))-r);if(d<a){b=a;a=d;id=hs(c,k+67.);}else b=min(b,d);}return vec3(a,b-a,id);}
float crack(vec2 p,float f,float k,float w){vec2 q=p+(vec2(fb(p,8.,k+3.),fb(p,8.,k+9.))-.5)*.16;return(1.-smoothstep(0.,w,wo(q,f,k).y))*smoothstep(.50,.62,fb(p,3.,k+21.));}
float box(vec2 f,vec2 g){vec2 e=min(f,1.-f)/g;return smoothstep(0.,1.,min(e.x,e.y));}
float dotAt(vec2 p,float r){return 1.-smoothstep(r*.65,r,length(p));}
void main(){vec2 u=vUV;float h=.5,t=.5,r=.6,w=0.,big=fb(u,3.,1.),mid=fb(u,12.,2.),fine=fb(u,64.,3.);
 if(uLayer==0){h=.5+.3*(fine-.5);t=.5+.10*(big-.5);r=.42+.12*mid;}
 else if(uLayer==1){float tro=fb(u+vec2(0.,.05*mid),vec2(10.,34.),4.),c=crack(u,5.,5.,.045),off=smoothstep(.625,.645,fb(u,3.,6.)*.80+mid*.20);h=.62+.26*(tro-.5)+.20*(fine-.5)-.35*c-off*(.42-.35*(fine-.5));t=.53+.24*(big-.5)+.10*(mid-.5)-.24*c-off*.16;r=.90;w=off;}
 else if(uLayer==2){vec2 b=u*vec2(2.,4.),f=fract(b);float j=box(f,vec2(.010,.020)),gr=fb(u,vec2(6.,90.),4.),pit=smoothstep(.16,.05,wo(u,38.,5.).x)*smoothstep(.62,.72,fb(u,7.,6.)),tie=dotAt((fract(u*vec2(4.,4.)+vec2(.5))-.5)*vec2(.8,.8),.035),c=crack(u,4.,7.,.03);h=.66+.10*(gr-.5)+.12*(fine-.5)-.30*(1.-j)-.35*pit-.40*tie-.35*c;float st=fb(u,vec2(28.,2.),8.);t=.52+.22*(big-.5)+.16*(st-.5)+.05*(hs(floor(b),9.)-.5)-.12*(1.-j)-.2*c-.1*tie;r=.78+.14*mid;w=smoothstep(.62,.8,st);}
 else if(uLayer==3){float R=6.,y=u.y*R,i=floor(y);float n=3.,x=u.x*n+hs(vec2(i,0.),4.)*.9;float k=floor(x);vec2 f=vec2(fract(x),fract(y));vec2 id=vec2(mod(k,n),i);vec2 wob=(vec2(fb(u,24.,5.),fb(u,24.,6.))-.5)*vec2(.030,.055);float j=box(clamp(f+wob,0.,1.),vec2(.045,.085)),a=hs(id,7.),pit=smoothstep(.30,.08,wo(u,38.,8.).x)*smoothstep(.45,.7,mid),ch=fb(u,18.,9.);h=j*(.62+.22*(a-.5)+.30*(ch-.5))+.14*(fine-.5)-.18*pit+.14;t=mix(.36,.52+.26*(a-.5)+.18*(ch-.5)+.10*(big-.5),j)-.10*pit;r=.88;w=(1.-j);}
 else if(uLayer==4){float R=20.,i=floor(u.y*R),x=u.x*7.+mod(i,2.)*.5;vec2 f=vec2(fract(x),fract(u.y*R)),id=vec2(mod(floor(x),7.),i),wob=(vec2(fb(u,40.,5.),fb(u,40.,6.))-.5)*vec2(.05,.14);float j=box(clamp(f+wob,0.,1.),vec2(.045,.13)),a=hs(id,7.),sp=step(.90,hs(id,11.))*smoothstep(.4,.6,mid);h=j*(.70+.18*(a-.5)-.35*sp)+.22*(fine-.5)+.10;t=mix(.66,.46+.36*(a-.5)+.14*(mid-.5),j);r=.86;w=1.-j;}
 else if(uLayer==5){float R=7.,y=u.y*R,i=floor(y),f=fract(y),a=hs(vec2(i,0.),4.),gap=smoothstep(0.,.045,min(f,1.-f));float warp=fb(u+vec2(a,0.),vec2(3.,14.),5.),ring=vn(vec2(u.x+a*.37,u.y+warp*.050),vec2(3.,96.),6.),gr=vn(vec2(u.x,u.y+warp*.02),vec2(10.,256.),7.),cut=step(.988,1.-abs(fract(u.x+a)-.5)*2.);vec2 kn=vec2(fract(u.x+hs(vec2(i,1.),8.))-.5,(f-.5)/R);float knot=1.-smoothstep(.010,.030,length(kn*vec2(.7,1.4)));vec2 nl=vec2(min(fract(u.x+a),1.-fract(u.x+a))-.018,(abs(f-.5)-.25)/R);float nail=1.-smoothstep(.0035,.0055,length(nl));h=gap*(1.-cut)*(.72+.20*(ring-.5)+.24*(gr-.5)+.06*(a-.5))-.10*knot-.10*nail;t=.50+.30*(a-.5)+.30*(ring-.5)+.16*(gr-.5)-.20*knot-.26*nail-.24*(1.-gap);r=.70+.16*gr;w=smoothstep(.45,.75,big*.6+gr*.5);}
 else if(uLayer==6||uLayer==7){float chip=smoothstep(.645,.665,fb(u,9.,4.)*.70+fine*.30),run=smoothstep(.60,.75,fb(u,vec2(22.,2.),5.)),dent=fb(u,4.,6.);if(uLayer==6){h=.72+.18*(dent-.5)+.03*(fine-.5)-.40*chip;t=.52+.12*(big-.5)-.10*run+.05*(mid-.5);r=.44+.16*mid+.2*run;w=max(chip,run*.35);}else{float fl=wo(u,22.,7.).y,sc=fb(u,30.,8.);h=.5+.34*(sc-.5)+.30*(fine-.5)+.12*smoothstep(0.,.2,fl);t=.50+.42*(mid-.5)+.26*(big-.5)+.14*(sc-.5);r=.80+.16*fine;w=smoothstep(.42,.70,mid);}}
 else if(uLayer==8){vec2 b=u*2.,f=fract(b);float j=box(f,vec2(.016)),lip=box(f,vec2(.050));vec2 e=min(f,1.-f);vec2 q=vec2(abs(fract(f.x*7.)-.5)/7.,e.y-.036),q2=vec2(e.x-.036,abs(fract(f.y*7.)-.5)/7.);float bolt=max(dotAt(q,.013),dotAt(q2,.013)),chip=smoothstep(.65,.68,fb(u,11.,4.)*.65+fine*.35),run=smoothstep(.55,.8,fb(u,vec2(30.,3.),5.));h=j*.55+.10*lip+.26*bolt+.10*(fb(u,5.,6.)-.5)+.03*(fine-.5)-.12*chip;t=.50+.14*(hs(floor(b),7.)-.5)+.12*(big-.5)-.14*run-.2*(1.-j)+.06*bolt;r=.46+.18*mid+.15*run;w=max(chip,(1.-j)*.6);}
 else if(uLayer==9){float C=8.,R=4.,x=u.x*C,i=floor(x),odd=mod(i,2.),y=u.y*R+odd*.12,k=floor(y);vec2 f=vec2(fract(x),fract(y)),id=vec2(i,mod(k,R));float a=hs(id,4.),c=sqrt(max(1.-pow(f.x*2.-1.,2.),0.));h=odd>.5?.28+.62*c:.42-.36*c;h+=(1.-f.y)*.16*(odd>.5?1.:.6)-.14*(1.-smoothstep(0.,.06,1.-f.y));h+=.05*(fine-.5)+.04*(a-.5);float li=smoothstep(.60,.72,fb(u,26.,5.));t=.50+.40*(a-.5)+.14*(mid-.5)-.16*(1.-smoothstep(0.,.10,1.-f.y))-(1.-odd)*.10;r=.84;w=li;}
 else if(uLayer==10){vec3 g=wo(u,96.,4.);float c=max(crack(u,5.,5.,.05),crack(u,11.,6.,.05)*.7),patchy=smoothstep(.52,.56,fb(u,4.,7.));h=.55+.34*smoothstep(.55,.15,g.x)*(.5+.5*g.z)+.14*(mid-.5)-.6*c;t=.50+.22*(g.z-.5)+.16*(big-.5)-.10*patchy-.28*c;r=.88-.12*patchy;w=smoothstep(.70,.82,g.z)*smoothstep(.45,.2,g.x);}
 else if(uLayer==11){vec3 g=wo(u,26.,4.),g2=wo(u,60.,5.);float p=smoothstep(.36,.18,g.x)*step(.72,g.z),p2=smoothstep(.34,.18,g2.x)*step(.55,g2.z),c=(1.-smoothstep(0.,.09,wo(u+(vec2(mid,fine)-.5)*.05,9.,6.).y))*smoothstep(.5,.62,big);h=.36+.34*(mid-.5)+.18*(fine-.5)+.34*p+.16*p2-.18*c;t=.50+.26*(big-.5)+.18*(mid-.5)+.16*(fine-.5)+.14*p*(g.z*2.-1.2)+.05*p2-.14*c;r=.94-.12*p;w=max(p,p2*.6);}
 else if(uLayer==12){vec2 q=u+(vec2(fb(u,4.,4.),fb(u,4.,5.))-.5)*.12;float ri=1.-abs(fb(q,6.,6.)*2.-1.),st=fb(q,vec2(4.,22.),7.),c=1.-smoothstep(0.,.07,wo(q,7.,8.).y),c2=1.-smoothstep(0.,.08,wo(q,19.,9.).y);h=.30+.38*ri+.20*(st-.5)+.10*(fine-.5)-.13*c-.07*c2;t=.50+.26*(st-.5)+.20*(ri-.6)+.12*(big-.5)-.07*c-.03*c2;r=.90;w=smoothstep(.58,.70,fb(u,14.,10.));}
 else if(uLayer==13){vec2 q=u*64.;float a=sin(q.x*3.14159)*sin(q.y*3.14159),x=abs(sin(q.x*3.14159)),y=abs(sin(q.y*3.14159)),over=step(0.,a);h=mix(x,y,over)*.5+.35*(fb(u,4.,4.)-.5)+.3;t=.50+.18*(mix(x,y,over)-.5)+.14*(mid-.5);r=.95;w=smoothstep(.6,.75,big);}
 else if(uLayer==14){vec2 b=u*4.,f=fract(b);float j=box(f,vec2(.022)),a=hs(floor(b),4.),br=step(.90,hs(floor(b),5.)),c=crack(u,6.,6.,.03)+br*(1.-smoothstep(0.,.06,wo(u,13.,7.).y))*j;h=j*(.80+.05*(a-.5))+.03*(fine-.5)-.4*c;t=mix(.26,.52+.16*(a-.5)+.10*(mid-.5),j)-.2*c;r=mix(.92,.46+.30*smoothstep(.35,.7,mid),j);w=smoothstep(.5,.7,big);}
 else{float d=smoothstep(.35,.8,mid*.6+big*.5);h=.5+.2*(fb(u,3.,4.)-.5);t=.5+.1*(big-.5);r=.05+.30*d*d;w=d;}
 o=vec4(clamp(h,0.,1.),clamp(t,0.,1.),clamp(r,0.,1.),clamp(w,0.,1.));}`;
 /* Seconde passe : pente mesurée en mètres, occlusion par voisinage, cavité. */
 const mapF=`in vec2 vUV;layout(location=0)out vec4 a;layout(location=1)out vec4 b;uniform sampler2D uH;uniform float uTexel,uDepth;
float H(vec2 d){return textureLod(uH,vUV+d,0.).r;}
void main(){vec4 c=texture(uH,vUV);float e=1./float(textureSize(uH,0).x),k=uDepth/uTexel*.5;vec2 s=vec2(H(vec2(e,0.))-H(vec2(-e,0.)),H(vec2(0.,e))-H(vec2(0.,-e)))*k;float ao=0.,m=0.;for(int i=0;i<20;i++){float t=(float(i)+.5)/20.,w=float(i)*2.39996,r=1.+t*t*22.;float h=H(vec2(cos(w),sin(w))*r*e);ao+=max((h-c.r)*uDepth/(r*uTexel)-.02,0.);m+=h;}
 a=vec4(clamp(s/3.+.5,0.,1.),c.r,clamp(1.-ao/20.*2.6,.18,1.));b=vec4(c.g,c.b,c.a,clamp(.5+(c.r-m/20.)*1.8,0.,1.));}`;
 /* Fabrique les deux tableaux de textures ; une seule fois par contexte. */
 function build(pipe,n){const gl=pipe.gl,G=V059_GLSL,mk=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(n)+1,gl.RGBA8,n,n,16);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D_ARRAY,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t;};
  const A=mk(),B=mk(),C=mk(),tmp=pipe.tex2D(n,n,gl.RGBA16F),f=gl.createFramebuffer(),make=pipe.program('matière',G.full,G.head+makeF),map=pipe.program('relief',G.full,G.head+mapF);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tmp);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);
  pipe.flat();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,n,n);
  for(let i=0;i<16;i++){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tmp,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,null,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.useProgram(make.p);make.u.uLayer(i);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,A,0,i);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,B,0,i);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);pipe.use(map,[{uH:tmp,uTexel:SIZE[i]/n,uDepth:DEPTH[i]}]);gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(tmp);for(const t of[A,B]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}gl.bindTexture(gl.TEXTURE_2D_ARRAY,C);/* C : couleur scannée, vide (alpha 0) tant que 23k n'a rien chargé */return{uMatA:A,uMatB:B,uMatC:C};}
 return{ID,SIZE,DEPTH,family,of,facade,read,build};
})();
if(typeof module!=='undefined')module.exports=MistralMaterials;
