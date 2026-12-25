/* Bras articulés et animation de la vue subjective. Module pur : entrées de jeu →
   matrices d'os. Il ne décide ni du tir, ni du rechargement, ni de leur durée. */
const MistralViewRig=(()=>{
 'use strict';
 const G=typeof MistralGunsmith!=='undefined'?MistralGunsmith:require('./23g_viewmodel.js'),{BONE,MAT,COL,GLOW}=G,{add,sub,mul:sc,dot,cross,len,norm,mix,mix3,lim}=G.v,{sin,cos,min,max,abs,PI,hypot,exp,sqrt,acos}=Math;
 const sm=t=>{t=lim(t,0,1);return t*t*(3-2*t);},ramp=(t,a,b)=>sm((t-a)/(b-a)),bump=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
 /* Matrices 3×4 en lignes. */
 const ID=[1,0,0,0,0,1,0,0,0,0,1,0],T=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z],Rx=a=>{const c=cos(a),s=sin(a);return[1,0,0,0,0,c,-s,0,0,s,c,0];},Ry=a=>{const c=cos(a),s=sin(a);return[c,0,s,0,0,1,0,0,-s,0,c,0];},Rz=a=>{const c=cos(a),s=sin(a);return[c,-s,0,0,s,c,0,0,0,0,1,0];},Sc=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0];
 function M(...a){let r=a[0];for(let n=1;n<a.length;n++){const b=a[n],o=new Array(12);for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)o[i+j]=r[i]*b[j]+r[i+1]*b[4+j]+r[i+2]*b[8+j]+(j===3?r[i+3]:0);r=o;}return r;}
 const inv=m=>{const t=[m[3],m[7],m[11]],r=[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]];return[r[0],r[1],r[2],-(r[0]*t[0]+r[1]*t[1]+r[2]*t[2]),r[3],r[4],r[5],-(r[3]*t[0]+r[4]*t[1]+r[5]*t[2]),r[6],r[7],r[8],-(r[6]*t[0]+r[7]*t[1]+r[8]*t[2])];},pt=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]],vec=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[4]*p[0]+m[5]*p[1]+m[6]*p[2],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]];
 const frame=(x,y,z,o)=>[x[0],y[0],z[0],o[0],x[1],y[1],z[1],o[1],x[2],y[2],z[2],o[2]],col=(m,i)=>[m[i],m[4+i],m[8+i]],about=(p,r)=>M(T(...p),r,T(-p[0],-p[1],-p[2]));
 const spin=(p,axis,a)=>{const[x,y,z]=norm(axis),c=cos(a),s=sin(a),t=1-c;return about(p,[t*x*x+c,t*x*y-s*z,t*x*z+s*y,0,t*x*y+s*z,t*y*y+c,t*y*z-s*x,0,t*x*z-s*y,t*y*z+s*x,t*z*z+c,0]);};
 function blend(a,b,t){if(t<=0)return a;if(t>=1)return b;const z=norm(mix3(col(a,2),col(b,2),t));let x=mix3(col(a,0),col(b,0),t);x=norm(sub(x,sc(z,dot(x,z))));return frame(x,cross(z,x),z,mix3(col(a,3),col(b,3),t));}
 const MIR=[-1,0,0,0,0,1,0,0,0,0,1,0],mirP=p=>[-p[0],p[1],p[2]];

 /* ---------- Main droite : poignet à l'origine, doigts +z, paume −y, pouce −x ---------- */
 const FORE=.262,UPPER=.29,FING=[{b:[-.0305,.002,.086],l:[.043,.026,.021],r:[.0106,.0095,.0084]},{b:[-.0105,.004,.090],l:[.047,.030,.022],r:[.0110,.0098,.0086]},{b:[.0100,.003,.087],l:[.044,.028,.021],r:[.0106,.0095,.0084]},{b:[.0290,-.001,.080],l:[.034,.021,.019],r:[.0095,.0085,.0076]}],
  THUMB=(()=>{const z=norm([-.66,-.34,.67]),want=[.80,-.55,.25],y=sc(norm(sub(want,sc(z,dot(want,z)))),-1);return{f:frame(cross(y,z),y,z,[-.024,-.008,.020]),l:[.042,.033,.027],r:[.0140,.0118,.0098]};})();
 const REST=[[0,.30,.34,.24],[0,.30,.36,.24],[0,.32,.36,.24],[0,.34,.36,.24],[0,.10,.22,.18]];
 function finger(i,a,H=ID){const F=i<4?FING[i]:THUMB,b=i<4?T(...F.b):F.f,m0=M(H,b,Ry(a[0]),Rx(a[1])),m1=M(m0,T(0,0,F.l[0]),Rx(a[2])),m2=M(m1,T(0,0,F.l[1]),Rx(a[3]));return[m0,m1,m2];}
 const FREST=REST.map((a,i)=>finger(i,a)),BIND=[inv(T(0,0,-FORE-UPPER)),inv(T(0,0,-FORE)),ID,...FREST.flat().map(inv)];
 /* Ferme chaque phalange jusqu'au contact avec la prise. */
 const seg=(p,a,b)=>{const u=sub(b,a),t=lim(dot(sub(p,a),u)/(dot(u,u)||1e-9),0,1);return len(sub(p,add(a,sc(u,t))));};
 function wrap(cap,o={}){const out=[];for(let i=0;i<5;i++){const F=i<4?FING[i]:THUMB,a=[i<4?(i-1.4)*-.035:0,0,0,0],top=i<4?[1.65,1.75,1.25]:[1.05,1.05,1.0];for(let j=0;j<3;j++){let v=i<4?(j?0:-.18):(j?0:-.35);for(;v<top[j];v+=.045){a[j+1]=v+.045;const m=finger(i,a)[j];let hit=false;for(const q of[.35,.7,1])if(seg(pt(m,[0,0,F.l[j]*q]),cap.a,cap.b)<cap.r+F.r[j]*.93){hit=true;break;}if(hit){a[j+1]=v;break;}}if(v>=top[j])a[j+1]=o.loose??(j?.75:.55);}out.push(a);}return out;}
 /* Position de paume : x de l'index vers l'auriculaire, n normale de paume. */
 function palm(cap,x,n,o={}){x=norm(x);n=norm(sub(n,sc(x,dot(n,x))));const y=sc(n,-1),z=cross(x,y),c=add(sc(add(cap.a,cap.b),.5),sc(x,o.slide||0)),off=[0,-(.0150+cap.r),o.reach??.056],H=frame(x,y,z,[0,0,0]);const d=vec(H,off);H[3]=c[0]-d[0];H[7]=c[1]-d[1];H[11]=c[2]-d[2];const I=inv(H);return{H,f:wrap({a:pt(I,cap.a),b:pt(I,cap.b),r:cap.r},o)};}
 function reachIndex(g,target){const t=pt(inv(g.H),target);let best=9,keep=null;for(let s=-.35;s<=.36;s+=.10)for(let a=-.3;a<1.3;a+=.09)for(let b=0;b<1.5;b+=.10){const q=[s,a,b,b*.6],m=finger(0,q)[2],d=len(sub(pt(m,[0,-.006,.015]),t))+.004*b;if(d<best){best=d;keep=q;}}g.f=g.f.slice();g.f[0]=keep;g.trigger=best;return g;}

 /* ---------- Chair : gant de travail coupé, manche, ou gantelet d'armure ---------- */
 function flesh(S,power){const{cap,ell,box,hole}=S,hand=[],arm=[],L=power?'plate':'glove',k=.012;
  const B=(i,j)=>3+i*3+j;
  hand.push(box(2,L,[.000,-.001,.046],[.078,.027,.088],.0125,.012),ell(2,L,[-.021,-.013,.034],[.019,.015,.031],.012),ell(2,L,[.023,-.011,.030],[.016,.013,.032],.012),cap(2,L,[0,0,-.004],[0,0,.022],.0255,.027,.014,{flat:1}));
  for(let i=0;i<5;i++){const F=i<4?FING[i]:THUMB;for(let j=0;j<3;j++){const m=FREST[i][j],a=pt(m,[0,0,0]),b=pt(m,[0,0,F.l[j]*(j===2?.80:1)]),bare=!power&&(j===2||j===1&&i<4),r=F.r[j]*(power?1.22:bare?.94:1.07),r2=(j<2?F.r[j+1]:F.r[2]*.84)*(power?1.2:bare?.94:1.07);
    if(!power&&j===1&&i<4){const c=pt(m,[0,0,F.l[1]*.42]);hand.push(cap(B(i,1),L,a,c,F.r[1]*1.10,F.r[1]*1.09,.004),cap(B(i,1),'hem',pt(m,[0,0,F.l[1]*.36]),pt(m,[0,0,F.l[1]*.47]),F.r[1]*1.17,F.r[1]*1.17,.002),cap(B(i,1),'skin',c,b,r,r2,.003));}
    else hand.push(cap(B(i,j),bare?'skin':L,a,b,r,r2,j?.004:k*.7));
    if(j===2&&!power)hand.push(ell(B(i,2),'nail',pt(m,[0,F.r[2]*.66,F.l[2]*.72]),[.0052,.0030,.0066],.0012));
    if(power)hand.push(box(B(i,j),'plate',pt(m,[0,F.r[j]*.95,F.l[j]*.5]),[F.r[j]*1.9,.008,F.l[j]*.78],.003,.001));}
   if(i<4&&!power){hand.push(ell(2,L,add(F.b,[0,.0075,-.002]),[.0100,.0066,.0120],.006),cap(2,'seam',add(F.b,[0,.0125,-.024]),add(F.b,[-F.b[0]*.45,.0105,-.060]),.0017,.0013,.002));}}
  if(!power)hand.push(cap(2,'hem',[0,0,-.013],[0,0,-.003],.0292,.0287,.002),box(2,'strap',[.003,.0265,-.008],[.030,.008,.013],.003,.001),cap(1,'skin',[0,0,-.075],[0,0,-.004],.0300,.0248,.004),cap(1,'cuff',[0,0,-.074],[0,0,-.050],.0395,.0385,.003,{fold:.0012}),cap(1,'cuff',[0,0,-.052],[0,0,-.047],.0405,.0405,.002));
  else hand.push(box(2,'plate',[0,.018,.040],[.076,.012,.070],.005,.002),cap(1,'joint',[0,0,-.030],[0,0,0],.034,.032,.004),cap(1,'plate',[0,0,-.090],[0,0,-.026],.054,.046,.002),cap(1,'edge',[0,0,-.030],[0,0,-.024],.049,.049,.001));
  if(!power)arm.push(cap(1,'cloth',[0,0,-FORE+.01],[0,0,-.066],.0520,.0390,.03,{fold:.0032}),cap(1,'cloth',[0,-.002,-FORE*.72],[0,0,-FORE*.45],.0515,.0475,.02,{fold:.0040}),cap(0,'cloth',[0,0,-FORE-UPPER],[0,0,-FORE],.0680,.0545,.03,{fold:.0036}));
  else arm.push(cap(1,'plate',[0,0,-FORE+.045],[0,0,-.070],.0740,.0560,.01),box(1,'plate',[0,.050,-.150],[.070,.030,.120],.010,.003),cap(1,'edge',[0,0,-.120],[0,0,-.108],.0665,.0650,.001),cap(1,'joint',[0,0,-FORE-.02],[0,0,-FORE+.06],.054,.054,.006),cap(0,'plate',[0,0,-FORE-UPPER],[0,0,-FORE-.045],.092,.076,.006),cap(0,'edge',[0,0,-FORE-.055],[0,0,-FORE-.044],.0800,.0800,.001));
  const near=(a,b)=>{if(a>b)[a,b]=[b,a];return a<2&&b===a+1||a===2&&b>2&&(b-3)%3===0||a>2&&b===a+1&&(a-3)%3<2;};return{parts:[{shapes:hand,cell:.0030},{shapes:arm,cell:.0085}],near};
 }
 const TINT={skin:[[.60,.455,.365],MAT.skin],nail:[[.70,.55,.46],MAT.skin],glove:[[.215,.150,.098],MAT.leather],hem:[[.135,.092,.060],MAT.leather],seam:[[.30,.215,.145],MAT.leather],strap:[[.11,.095,.080],MAT.leather],cloth:[[.30,.32,.25],MAT.cloth],cuff:[[.255,.27,.21],MAT.cloth],plate:[[.34,.36,.33],MAT.paint],joint:[[.075,.078,.080],MAT.rubber],edge:[[.62,.48,.16],MAT.paint]};
 /* Sommets : position, normale, couleur, (matière, os A), (os B, part de A). */
 /* Coude et poignet : poids selon la longueur du membre, sinon manche et gant se déchirent l'un contre l'autre. */
 const joint=(a,b,w,z)=>max(a,b)>2?[a,b,w]:z>-.17?[2,1,ramp(z,-.105,-.012)]:[1,0,ramp(z,-FORE-.055,-FORE+.055)];
 function*armMesh(S,power){const R=flesh(S,power),out=[];for(const p of R.parts){const g=yield*S.mesh(p.shapes,p.cell,R.near),n=g.positions.length/3,v=new Float32Array(n*13);for(let i=0;i<n;i++){const a=p.shapes[g.bind[i*3]],b=p.shapes[g.bind[i*3+1]],[c,m]=TINT[a.tint];const[ba,bb,w]=joint(a.bone,b.bone,g.bind[i*3+2],g.positions[i*3+2]);v.set([g.positions[i*3],g.positions[i*3+1],g.positions[i*3+2],g.normals[i*3],g.normals[i*3+1],g.normals[i*3+2],c[0],c[1],c[2],m,ba,bb,w],i*13);}out.push({vertices:v,indices:new Uint16Array(g.indices)});yield;}return out;}
 /* Terminal d'avant-bras : cadran, coque, jauge de santé (os 18). */
 function terminal(){const k=G.kit(),{box,lathe,tube}=k,y=.047,z=-.150;k.bone=1;box([0,y-.004,z],[.066,.022,.104],[.30,.33,.24],MAT.paint,.006);box([0,y+.009,z+.012],[.052,.007,.062],'black',MAT.poly,.003);k.put([[-.0225,y+.0131,z-.014],[.0225,y+.0131,z-.014],[.0225,y+.0131,z+.038],[-.0225,y+.0131,z+.038]],[[0,1,2,3]],[.025,.085,.045],MAT.glass);for(let i=0;i<5;i++)box([-.0165+(i%2)*.004,y+.0136,z+.030-i*.0075],[.010+((i*7)%3)*.006,.0004,.0020],[.30,1,.46],MAT.glow,.0001);for(const s of[-1,1])k.turn([s*.030,y+.002,z-.030],[0,1,0],s*PI/2,()=>lathe([[0,.0085],[.006,.0085],[.007,.0070]],[0,0,0],'dull',MAT.steel,16));for(let i=0;i<3;i++)box([-.015+i*.015,y+.0085,z-.034],[.009,.005,.008],i?'dull':COL.red,MAT.poly,.0015);for(const q of[-.040,.040]){const p=[];for(let i=0;i<=20;i++){const a=i/20*PI*2;p.push([sin(a)*.0500,cos(a)*.0480-.001,z+q]);}tube(p,.0045,'leather',MAT.leather,6);}k.bone=18;box([.0,y+.0137,z+.0345],[.040,.0006,.0046],[.30,1,.46],MAT.glow,.0001);const a=new Float32Array(k.out),n=a.length/11,v=new Float32Array(n*13);for(let i=0;i<n;i++){v.set(a.subarray(i*11,i*11+11),i*13);v[i*13+11]=v[i*13+10];v[i*13+12]=1;}return v;}
 /* Poignet → coude → épaule. L'avant-bras vise un coude de repos ; le poignet ne plie pas au-delà de `bend` (cosinus). */
 function solve(H,fing,rest,shoulder,bend){const w=col(H,3),hz=col(H,2);let f=norm(sub(w,rest)),lo=0,hi=1;if(dot(f,hz)<bend){for(let i=0;i<10;i++){const m=(lo+hi)/2;dot(norm(mix3(f,hz,m)),hz)<bend?lo=m:hi=m;}f=norm(mix3(f,hz,hi));}
  const e=sub(w,sc(f,FORE)),u=norm(sub(e,shoulder)),s=sub(e,sc(u,UPPER)),q=norm(sub([.3,-1,0],sc(f,dot([.3,-1,0],f))));
  const fz=norm(sub(w,e)),uz=norm(sub(e,s)),hx=col(H,0),twist=(z,ref)=>norm(sub(ref,sc(z,dot(ref,z)))),side=norm(cross(q,f)),fx=twist(fz,mix3(dot(side,hx)<0?sc(side,-1):side,hx,.62)),ux=twist(uz,mix3(dot(side,hx)<0?sc(side,-1):side,hx,.2)),out=[frame(ux,cross(uz,ux),uz,s),frame(fx,cross(fz,fx),fz,e),H];for(let i=0;i<5;i++)out.push(...finger(i,fing[i],H));return out;}
 const skin=(pose,mirror)=>pose.map((m,i)=>{const r=M(m,BIND[i]);return mirror?M(MIR,r):r;});

 /* ---------- Prises d'une arme ---------- */
 const HILT=new Set(['knife','sword','axe','hammer','club','spear']);
 function grips(D){if(D.grips)return D.grips;const g={};let r=D.right;if(HILT.has(D.kind)&&r.r===.0195)r=D.right={a:[0,.038,0],b:[0,-.038,0],r:D.kind==='axe'||D.kind==='hammer'?.0150:.0138};if(r.a[1]<r.b[1])r={...r,a:r.b,b:r.a};
  if(r.ball){g.right=palm({a:[.004,0,0],b:[-.004,0,0],r:r.r},[-1,0,0],[-.35,1,.10],{reach:.070});}
  else{const x=sub(r.b,r.a);g.right=palm(r,x,r.fist?[-1,0,.05]:HILT.has(D.kind)?[-.86,0,.52]:[-.85,0,.52],HILT.has(D.kind)||r.fist?{}:{slide:D.gripTilt?-.026:-.020,reach:.043});if(!HILT.has(D.kind)&&!r.fist&&D.style!=='drum'){const t=D.pivot[BONE.trigger]||[0,.004,.05];reachIndex(g.right,[.004,t[1]-.016,t[2]+.006]);}}
  /* Côté gauche : tout est résolu dans l'espace miroir. */
  const L=(c,x,n,o)=>palm({a:mirP(c.a),b:mirP(c.b),r:c.r},x,n,o);const l=D.left;
  if(l){const x=norm(sub(mirP(l.b),mirP(l.a)));g.left=l.cup?L(l,x,[-.92,0,.38],{slide:.012,reach:.060}):l.vert?L(l,x,[-.88,0,.47]):l.hilt?L(l,x,[-.80,0,.60]):l.push?0:l.over?L(l,[0,0,1],[0,-1,0]):l.bar?L(l,[1,0,0],[0,-1,.1]):L(l,[-.62,-.05,-1],[-.12,.99,0],{reach:.062});if(l.push)g.left=L(l,sc(x,-1),[-.7,0,.7]);g.leftBone=l.bone;if(l.cup===0)g.left=L(l,[0,-1,0],[-1,0,.2]);}
  else g.left=palm({a:[0,.03,0],b:[0,-.03,0],r:.012},[0,-1,0],[-1,0,.1]);
  if(D.mag){const x=norm(sub(mirP(D.mag.b),mirP(D.mag.a)));g.mag=D.mag.top?L(D.mag,[0,0,1],[0,-1,0]):D.mag.side?L(D.mag,[0,0,-1],[-1,.1,0]):abs(x[1])>.5?L(D.mag,x,[-.80,.12,.55],{slide:.012}):L(D.mag,[0,0,-1],[-.35,.93,0]);}
  const pinch=palm({a:[0,0,-.022],b:[0,0,.022],r:.011},[0,-.25,-1],[-.75,.65,0],{reach:.092});g.pinch=pinch;return D.grips=g;}
 /* Munition tenue par la main gauche pour les armes sans chargeur amovible. */
 function heldAmmo(D){const k=G.kit();k.bone=BONE.round;const shell=(x,y,r,l,c)=>{k.lathe([[-l*.5,r*1.12],[-l*.44,r*1.12],[-l*.42,r],[l*.44,r],[l*.5,r*.7]],[x,y,0],c,c==='brass'?MAT.brass:MAT.poly,16);k.lathe([[-l*.505,r*1.10],[-l*.20,r*1.04]],[x,y,0],'brass',MAT.brass,16);};
  if(D.reload==='tube')D.shell==='shot'?shell(0,0,.0098,.062,COL.red):k.lathe([[-.030,.0060],[.012,.0060],[.020,.0044],[.032,.0010]],[0,0,0],'brass',MAT.brass,12);
  else if(D.reload==='break'){const c=D.shell==='grenade'?COL.yellow:D.shell==='pistol'?'brass':COL.red,r=D.shell==='grenade'?.0190:D.shell==='pistol'?.0058:.0098;if(D.shells===2)for(const s of[-1,1])shell(s*(D.twin||r*1.2),0,r,.060,c);else shell(0,0,r*(D.kind==='flare'?1.55:1),.062,c);}
  else if(D.reload==='cylinder'){const big=D.shell==='grenade',R=big?.034:.0140,r=big?.0190:.0050;k.lathe([[-.030,R*.8],[-.028,R*1.25],[-.020,R*1.25],[-.018,R*.5]],[0,0,0],'black',MAT.poly,20);for(let i=0;i<(D.chambers||6);i++){const a=i/(D.chambers||6)*PI*2+PI/2;k.lathe([[-.020,r],[.012,r],[.024,r*.4]],[cos(a)*R,sin(a)*R,0],'brass',MAT.brass,10);}}
  else if(D.reload==='front'&&D.kind==='musket')k.lathe([[-.030,.0075],[.020,.0085],[.030,.0060]],[0,0,0],'ivory',MAT.cloth,12);
  return k.out.length?new Float32Array(k.out):null;}

 /* ---------- Animation ---------- */
 const fresh=()=>({t:0,id:null,equip:0,aim:0,sprint:0,crouch:0,prox:0,land:0,air:0,shots:[],last:9,lastDelay:.3,seq:0,swing:0,spin:0,rotor:0,cycle:9,z:[0,0],rx:[0,0],ry:[0,0],rz:[0,0],y:[0,0],lx:[0,0],ly:[0,0],st:[0,0],bob:0,walk:0,charge:0,idle:0,gone:9,noise:1});
 const spring=(s,to,k,c,dt)=>{const n=max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){s[1]+=((to-s[0])*k-s[1]*c)*h;s[0]+=s[1]*h;}};
 const near=(v,to,rate,dt)=>v+(to-v)*(1-exp(-rate*dt));
 const RND=s=>{s.noise=(s.noise*16807)%2147483647;return s.noise/2147483647*2-1;};
 function shoot(s,D,delay,rounds,still){ // rafale : un coup visible par balle, même si la règle les résout ensemble
  s.lastDelay=delay;s.seq++;s.last=0;s.idle=0;if(D.style!=='gun'){s.swing=0;return;}const gap=min(.078,delay/max(1,rounds)*.8);for(let i=0;i<max(1,rounds);i++)s.shots.push(i*gap);}
 function kick(s,D,still){const k=D.kick*(still?.35:1),m=.75+.25*D.mass,a=1-.45*s.aim;s.z[1]-=(.62+.50*k)/m;s.rx[1]-=(.70+1.45*k)*a/m;s.ry[1]+=RND(s)*(.30+.55*k)*a;s.rz[1]+=RND(s)*(.45+.9*k)*a;s.y[1]+=(.05+.12*k)*a;s.cycle=0;s.charge=1;s.spin=min(38,s.spin+16);s.gone=0;}
 /* Clefs : [temps, x,y,z, tangage,lacet,roulis]. */
 const SWING={slash:[[[0,0,0,0,0,0,0],[.05,.07,.10,-.03,-.45,.35,-.30],[.14,-.16,.02,.12,.95,-.55,.75],[.26,-.27,-.10,.05,1.25,-.95,1.05],[.52,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.06,-.13,-.02,.03,.10,-.75,1.10],[.15,.05,.0,.13,.85,.25,1.35],[.27,.12,-.04,.04,.95,.75,1.25],[.54,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.07,-.03,.16,-.05,-.75,.05,-.05],[.16,-.12,.03,.16,1.15,-.10,.12],[.28,-.13,-.14,.07,1.55,-.12,.15],[.56,0,0,0,0,0,0]]],
  smash:[[[0,0,0,0,0,0,0],[.09,-.02,.19,-.10,-1.00,.10,-.10],[.19,-.13,.04,.18,1.05,-.15,.22],[.32,-.14,-.13,.10,1.45,-.20,.25],[.66,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.09,.09,.10,-.08,-.35,.60,-.70],[.19,-.17,.03,.15,.80,-.70,.95],[.33,-.30,-.08,.05,.95,-1.15,1.20],[.68,0,0,0,0,0,0]]],
  knife:[[[0,0,0,0,0,0,0],[.04,.05,.05,-.05,-.10,.35,-.35],[.11,-.15,.05,.15,.85,-.45,.65],[.20,-.22,-.02,.08,1.00,-.80,.90],[.40,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.05,-.01,.01,-.10,.55,.05,.05],[.12,-.12,.07,.24,.95,.05,.20],[.19,-.12,.06,.20,.95,.05,.20],[.40,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.05,-.17,.05,-.02,.25,-.70,1.00],[.12,.02,.05,.15,.85,.40,1.20],[.21,.08,.0,.05,.80,.80,1.05],[.42,0,0,0,0,0,0]]],
  stab:[[[0,0,0,0,0,0,0],[.07,.02,.01,-.13,.0,.02,0],[.16,-.10,.05,.25,.06,-.08,.10],[.24,-.10,.05,.22,.06,-.08,.10],[.54,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.08,.04,.08,-.06,-.30,.30,-.20],[.17,-.14,.0,.14,.20,-.35,.40],[.29,-.20,-.08,.06,.25,-.60,.50],[.58,0,0,0,0,0,0]]],
  punch:[[[0,0,0,0,0,0,0],[.05,.03,-.02,-.08,.05,.08,-.10],[.12,-.13,.075,.25,-.05,-.10,.25],[.17,-.13,.075,.23,-.05,-.10,.25],[.42,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.06,.09,.0,-.05,.05,.40,-.35],[.14,-.16,.085,.18,-.05,-.60,.80],[.21,-.22,.07,.12,.0,-.85,.85],[.46,0,0,0,0,0,0]],[[0,0,0,0,0,0,0],[.06,.01,-.10,-.02,.35,.0,.0],[.14,-.12,.13,.17,-.70,-.05,.15],[.20,-.12,.17,.13,-.85,-.05,.15],[.46,0,0,0,0,0,0]]],
  saw:[[[0,0,0,0,0,0,0],[.07,-.07,.04,.11,-.05,-.08,.10],[.22,-.10,-.02,.12,.18,-.18,.12],[.42,0,0,0,0,0,0]]],drum:[[[0,0,0,0,0,0,0],[.05,0,.035,0,-.22,0,0],[.09,0,0,.01,.18,0,0],[.14,0,.035,0,-.22,0,0],[.18,0,0,.01,.18,0,0],[.24,0,.035,0,-.22,0,0],[.28,0,0,.01,.20,0,0],[.5,0,0,0,0,0,0]]],
  throw:[[[0,0,0,0,0,0,0],[.06,.05,.10,-.16,-.70,.10,-.10],[.14,-.10,.17,.16,.35,-.10,.15],[.26,-.15,-.02,.18,.95,-.20,.30],[.40,-.06,-.22,.02,.6,-.1,.1],[.54,0,0,0,0,0,0]]]};
 function key(rows,t){if(t>=rows[rows.length-1][0])return[0,0,0,0,0,0];let i=1;while(rows[i][0]<t)i++;const a=rows[i-1],b=rows[i],u=(t-a[0])/(b[0]-a[0]),q=i===2?1-(1-u)**2:sm(u);return a.slice(1).map((v,k)=>v+(b[k+1]-v)*q);}
 const swingTime=D=>{const r=SWING[D.style];return r?r[0][r[0].length-1][0]:0;};
 /* o : dt, aim, sprint, speed, strafe, look[dx,dy] rad/s, ground, crouch, prox, reload (0..1|null), empty, still, hold (scie). */
 function step(s,D,o){
  const dt=lim(o.dt,0,.05),still=o.still,g=grips(D);s.t+=dt;if(s.id!==D.id){s.id=D.id;s.equip=0;s.shots.length=0;s.last=9;s.cycle=9;s.gone=9;s.swing=0;s.seq=0;s.rotor=0;s.spin=0;for(const k of['z','rx','ry','rz','y'])s[k][0]=s[k][1]=0;}
  s.equip=min(1,s.equip+dt/(.24+.10*D.mass));s.last+=dt;s.cycle+=dt;s.gone+=dt;s.idle+=dt;if(o.reload!=null)s.idle=0;
  const fired=[];for(let i=s.shots.length-1;i>=0;i--){s.shots[i]-=dt;if(s.shots[i]<=0){s.shots.splice(i,1);kick(s,D,still);fired.push(1);}}
  const canAim=!D.noAim&&D.style==='gun'&&o.reload==null&&o.prox<.4;s.aim=near(s.aim,o.aim&&canAim?1:0,still?60:o.aim?13/(.7+.3*D.mass):11,dt);if(abs(s.aim-(o.aim&&canAim?1:0))<.003)s.aim=o.aim&&canAim?1:0;
  s.sprint=near(s.sprint,o.sprint&&!o.aim&&o.reload==null&&s.last>.35?1:0,9,dt);s.prox=near(s.prox,o.prox,10,dt);s.crouch=near(s.crouch,o.crouch?1:0,9,dt);
  if(!o.ground)s.air=min(1.2,s.air+dt);else if(s.air>0){if(s.air>.12&&!still){s.y[1]-=min(.9,.25+s.air*.9);s.rx[1]+=min(1.4,s.air*1.6);}s.air=0;}
  spring(s.z,0,210,23,dt);spring(s.rx,0,150,17,dt);spring(s.ry,0,170,18,dt);spring(s.rz,0,170,16,dt);spring(s.y,0,170,19,dt);
  const loose=(1-.72*s.aim)*(still?0:1);spring(s.lx,lim(-o.look[0]*.016,-.075,.075)*loose,120,15,dt);spring(s.ly,lim(o.look[1]*.013,-.055,.055)*loose,120,15,dt);spring(s.st,lim(o.strafe*.016,-.075,.075)*loose,90,14,dt);
  const move=min(1,o.speed/4.2)*(o.ground?1:.15);s.walk=near(s.walk,move,8,dt);s.bob+=dt*(4.6+o.speed*1.25);s.charge=max(0,s.charge-dt*3.2);
  if(D.rotor){const run=o.hold?46:0;s.spin=near(s.spin,max(run,0),o.hold?7:1.5,dt);s.rotor+=s.spin*dt;}
  const breath=still?0:1,B=s.walk*(1-.86*s.aim)*breath,b1=sin(s.bob),b2=sin(s.bob*2),br=sin(s.t*1.55)*breath*(1-.75*s.aim);
  // Corps de l'arme.
  const aimP=[-(D.sightX||0),-D.sight+(D.aimY||0),max(D.aimZ-D.sightZ,.215)],a=sm(s.aim),hip=D.hip,hr=D.hipRot;
  let p=mix3(hip,aimP,a),r=hr.map(v=>v*(1-a));
  p=add(p,[b1*.0085*B+s.st[0]*-.10+s.lx[0]*.55,-abs(cos(s.bob))*.010*B+b2*.0018*B+br*.0016+s.y[0]*.5+s.ly[0]*-.40,s.z[0]+b2*.003*B]);
  r=add(r,[s.rx[0]+b2*.010*B+br*.003+s.ly[0]*.9,s.ry[0]+s.lx[0]*-.95+b1*.008*B,s.rz[0]+s.st[0]*1.2+s.lx[0]*.9+b1*.010*B]);
  p=add(p,sc([-.012,-.006,-.01],s.crouch*(1-a)));r[2]+=s.crouch*.05*(1-a);
  if(s.sprint>.001){const q=s.sprint,m=D.style==='gun',sw=sin(s.bob)*(still?0:1);p=add(p,sc(m?(D.hip[2]>.37?[-.03,-.05,-.05]:[-.045,-.030,-.055]):[.02,-.05,-.04],q));p=add(p,[sw*.022*q,-abs(cos(s.bob))*.024*q,0]);r=add(r,sc(m?(D.hip[2]>.37?[.55,-.35,.10]:[.16,-.72,.34]):[-.25,.10,-.15],q));r[1]+=sw*.05*q;}
  if(s.prox>.001){const q=s.prox;p=add(p,sc([.0,-.02,-.13],q));r=add(r,sc(D.style==='gun'?[-.62,-.10,.12]:[-.35,0,0],q));}
  // Entrée en main : l'arme monte, pivote, se pose.
  if(s.equip<1){const e=1-(1-s.equip)**3,q=1-e;p=add(p,sc([.03,-.30,-.05],q));r=add(r,sc([.65,-.25,.45],q));const over=sin(s.equip*PI)*(still?0:.02);r[0]-=over;}
  // Geste d'attente rare : l'arme est inspectée puis remise en ligne.
  if(!still&&D.style==='gun'&&s.aim<.02&&s.sprint<.02&&s.idle>14){const q=(s.idle-14)%22;if(q<3.4){const e=bump(q,0,.7,2.5,3.3);p=add(p,sc([-.045,.035,.0],e));r=add(r,sc([-.12,-.35,-.55+.25*sin(q*1.7)],e));}}
  if(s.swing!==null&&SWING[D.style]&&s.seq&&s.last<swingTime(D)+.15){const rows=SWING[D.style],kx=still?.55:1,v=key(rows[(s.seq-1)%rows.length],s.last),out=D.style==='slash'||D.style==='smash'||D.style==='knife'?sin(PI*min(1,s.last/swingTime(D))):0;p=add(p,sc([v[0],v[1]-.055*out,v[2]+.10*out],kx));r=add(r,sc(v.slice(3),kx));}
  if(D.style==='saw'&&!still){const n=o.hold?1:.22;p=add(p,[sin(s.t*91)*.0011*n,sin(s.t*113)*.0013*n,0]);r[2]+=sin(s.t*83)*.004*n;}
  if(D.rotor&&!still&&s.spin>4){p=add(p,[sin(s.t*97)*.0008,sin(s.t*121)*.0008,0]);}
  // Rechargement : étapes réglées sur la durée décidée par le jeu.
  const bones=Array.from({length:10},()=>ID),hide=Sc(0);let L=g.left,lk=0,lTo=null,lf=null,R=g.right,rTo=null,rk=0,pouch=0,event=null;const rl=o.reload,view=()=>M(T(...p),Ry(r[1]),Rx(r[0]),Rz(r[2]));
  const pullB=m=>M(MIR,m,MIR); // matrice d'os vue dans l'espace miroir
  if(D.kind==='tesla'||D.glow)bones.glow=.75+.25*sin(s.t*2.3)*breath+s.charge*1.6;else bones.glow=1;
  // Cycle mécanique après un tir.
  const c=s.cycle,d=s.lastDelay;
  if(D.style==='gun'){
   if(D.action==='slide'&&(c<.2||o.empty)){const q=o.empty&&c>.03&&rl==null&&D.kind!=='smg'?1:bump(c,0,.028,.045,.105);bones[BONE.slide]=T(0,0,-D.travel*q);}
   if(D.action==='pump'){const q=bump(c,.16,.27,.32,.46);bones[BONE.pump]=T(0,0,-.075*q);bones[BONE.slide]=T(0,0,-D.travel*q);r[0]-=.05*q;p[1]-=.006*q;r[2]+=.05*q;}
   if(D.action==='lever'){const q=bump(c,.12,.25,.30,.46);bones[BONE.pump]=about(D.pivot[BONE.pump],Rx(.95*q));bones[BONE.slide]=T(0,0,-.055*q);r[0]-=.10*q;r[2]+=.08*q;R={H:M(about(D.pivot[BONE.pump],Rx(.42*q)),R.H),f:R.f};}
   if(D.action==='bolt'){const up=bump(c,.13,.20,.44,.52),back=bump(c,.20,.30,.34,.44),m=M(T(0,0,-D.travel*back),about(D.pivot[BONE.slide],Rz(1.05*up)));bones[BONE.slide]=m;const h=bump(c,.06,.14,.50,.60);if(h>0){const k=pt(m,D.knob);rTo=palm({a:add(k,[-.012,0,0]),b:add(k,[.008,-.006,0]),r:.0088},[.25,-.5,-.8],[-.92,-.25,.25],{reach:.092});rk=h;r[2]+=.07*h;r[0]-=.03*h;}}
   if(D.action==='revolver'){const n=D.chambers||6;const turn=(s.seq+ramp(c,0,.07)-1)*PI*2/n;bones[BONE.rotor]=about(D.pivot[BONE.rotor],Rz(turn));bones[BONE.hammer]=D.pivot[BONE.hammer]?about(D.pivot[BONE.hammer],Rx(-.75*bump(c,.05,.12,.16,.24))):ID;}
   if(D.action==='string'){const q=c<9&&rl==null&&o.empty?1:0;bones[BONE.slide]=q?M(T(0,0,.142),ID):ID;if(q||c<.02)bones[BONE.round]=hide;}
   if(D.pneu&&c<.2)bones[BONE.slide]=T(0,0,-.022*bump(c,0,.02,.04,.12));
   bones[BONE.trigger]=D.pivot[BONE.trigger]?about(D.pivot[BONE.trigger],Rx(.30*bump(s.last,0,.02,.07,.16))):ID;
  }
  if(D.rotor)bones[BONE.rotor]=about(D.pivot[BONE.rotor],D.discX?Rx(s.rotor*1.6):Rz(s.rotor));if(D.chain)bones[BONE.slide]=T(0,0,((s.t*(o.hold?.9:.12))%.0161));
  if(D.style==='throw'&&!D.throwSpear&&(s.gone>9||true)){if(s.seq&&s.last>.13&&s.last<.40||o.empty&&rl==null)bones[BONE.round]=hide;}
  const lowered=o.empty&&rl==null&&(D.style==='throw')&&s.last>.5;if(lowered)p=add(p,[0,-.12,0]);
  const shellUse=D.heldRound&&true;if(shellUse)bones[BONE.round]=hide;
  if(rl!=null){const t=rl;
   const tilt=bump(t,0,.12,.80,.98);
   if(D.reload==='mag'&&D.mag){const out=ramp(t,.14,.28),inn=ramp(t,.50,.68),seat=bump(t,.67,.70,.72,.78);r=add(r,sc(D.mag?.top?[.10,-.12,-.18]:[-.10,.20,-.34],tilt));p=add(p,sc([-.030,.035,-.015],tilt));p[1]+=.010*seat;r[0]-=.03*seat;
     const away=t<.40?out:1-inn,off=sc(D.magPath,away*1.25),m=M(T(...off),about(D.mag.a,Rx(.35*away*(D.mag.top?0:1))));bones[BONE.mag]=t>.30&&t<.48?hide:m;lTo=g.mag;lk=bump(t,.03,.13,.74,.82);const mm=pullB(m);lTo={H:M(mm,g.mag.H),f:g.mag.f};pouch=bump(t,.26,.38,.42,.54);
     if(D.rack&&D.action!=='energy'){const q=bump(t,.78,.84,.90,.96),bk=bump(t,.84,.875,.885,.915),K=add(D.rack,[0,0,-D.travel*bk]);bones[BONE.slide]=T(0,0,-D.travel*bk);if(q>0){const kk=mirP(K);lTo=blendGrip(lTo,palm({a:add(kk,[0,0,.012]),b:add(kk,[0,0,-.012]),r:.014},[0,-.2,-1],[.2,-.95,.1],{reach:.085}),ramp(t,.76,.83));lk=max(lk,q);}}else if(D.action==='energy')bones.glow*=.15+.85*ramp(t,.70,.86);}
   else if(D.reload==='cylinder'){r=add(r,sc([-.32,.16,-.42],tilt));p=add(p,sc([-.045,.055,-.02],tilt));const open=bump(t,.10,.20,.76,.84),sw=D.rotorAxis?M(about([-.05,.02,.14],Rz(.9*open)),bones[BONE.rotor]):M(about([-.012,.020,.03],Rz(1.25*open)),bones[BONE.rotor]);bones[BONE.rotor]=sw;r[0]-=.55*bump(t,.20,.27,.32,.40);
     const axis=pt(sw,add(D.pivot[BONE.rotor],[0,0,-(D.rotorAxis?.075:.045)])),inn=ramp(t,.52,.62),from=add(axis,[-.10,-.16,-.06]),at=mix3(from,axis,inn),show=t>.42&&t<.66;bones[BONE.round]=show?T(...at):hide;pouch=bump(t,.26,.38,.40,.50);lk=bump(t,.04,.12,.86,.97);lTo={H:M(T(...mirP(show?at:axis)),T(0,0,-.012),g.pinch.H),f:g.pinch.f};if(t<.30||t>.70)lTo={H:M(T(...mirP(pt(sw,D.pivot[BONE.rotor]))),g.pinch.H),f:g.pinch.f};}
   else if(D.reload==='break'){const open=bump(t,.08,.20,.78,.88);bones[BONE.barrel]=about(D.pivot[BONE.barrel],Rx(.62*open));r=add(r,sc([-.10,.18,-.18],tilt));p=add(p,sc([-.030,.040,-.01],tilt));const br_=pt(bones[BONE.barrel],D.breech),dir=vec(bones[BONE.barrel],[0,0,1]),inn=ramp(t,.52,.64),at=add(br_,add(sc(dir,-.075*(1-inn)+.030*inn),sc([-.06,-.08,-.03],1-ramp(t,.44,.54))));const show=t>.38&&t<.70;bones[BONE.round]=show?M(T(...at),Rx(.62*open)):hide;lk=bump(t,.16,.30,.72,.80);pouch=bump(t,.26,.36,.38,.48);lTo={H:M(T(...mirP(add(at,sc(dir,-.012)))),g.pinch.H),f:g.pinch.f};if(D.style==='gun'&&t>.86&&t<.93)r[0]+=.03;}
   else if(D.reload==='tube'){r=add(r,sc([-.14,.24,-.50],tilt));p=add(p,sc([-.020,.050,-.01],tilt));const n=max(1,min(6,o.shells||4)),u=lim((t-.10)/.72,0,.9999)*n,q=u%1,inn=ramp(q,.35,.72),port=D.port,at=mix3(add(port,[-.05,-.10,-.04]),add(port,[0,.004,.030*ramp(q,.60,.85)]),inn),show=t>.10&&t<.82&&q>.12&&q<.86;bones[BONE.round]=show?T(...at):hide;lk=bump(t,.02,.12,.84,.96);pouch=max(0,1-abs(q-0)/.22)*.55*(t>.12&&t<.8?1:0)+max(0,1-abs(q-1)/.18)*.55*(t<.8?1:0);lTo={H:M(T(...mirP(add(at,[0,-.004,-.012]))),g.pinch.H),f:g.pinch.f};p[1]+=.006*bump(q,.62,.70,.74,.84);if(D.action==='pump'){const k=bump(t,.86,.90,.92,.97);bones[BONE.pump]=T(0,0,-.075*k);bones[BONE.slide]=T(0,0,-D.travel*k);}else if(D.action==='lever'){const k=bump(t,.86,.90,.92,.97);bones[BONE.pump]=about(D.pivot[BONE.pump],Rx(.95*k));}}
   else if(D.reload==='rocket'){r=add(r,sc([-.30,.42,-.14],tilt));p=add(p,sc([-.02,.03,-.10],tilt));const inn=ramp(t,.46,.72),cat=D.kind==='catapult',off=cat?[-.10*(1-inn),.18*(1-inn),0]:[-.04*(1-inn),-.02*(1-inn),.24*(1-inn)],show=t>.36||t<.02;bones[BONE.round]=show?T(...off):hide;const at=add(D.muzzle,add(off,cat?[-.05,-.02,-.12]:[0,-.03,.02]));lk=bump(t,.06,.20,.76,.90);pouch=bump(t,.18,.30,.34,.46);lTo={H:M(T(...mirP(at)),g.left.vertLocal||M(Rx(-.5),T(0,-.03,-.07))),f:g.pinch.f};if(cat)bones[BONE.pump]=T(0,0,-.09*bump(t,.72,.80,.98,1.1));}
   else if(D.reload==='front'){const bow=D.action==='string';r=add(r,sc(bow?[.10,.10,-.10]:[-.62,.20,-.10],tilt));p=add(p,sc(bow?[-.02,.04,.03]:[-.05,-.03,.02],tilt));if(bow){const pull=ramp(t,.14,.42);bones[BONE.slide]=T(0,0,.142*(1-pull));const put=ramp(t,.62,.80);bones[BONE.round]=t<.52?hide:T(-.05*(1-put),-.05*(1-put),-.05*(1-put));const at=t<.48?[0,D.muzzle[1]+.012,.080+.142*(1-pull)]:add([0,D.muzzle[1],.20],sc([-.05,-.05,-.05],1-put));lk=bump(t,.04,.13,.82,.94);pouch=bump(t,.44,.52,.54,.62);lTo={H:M(T(...mirP(at)),g.pinch.H),f:g.pinch.f};}
     else{const top=D.muzzle,q=bump(t,.30,.42,.46,.58)+bump(t,.58,.66,.70,.78),at=add(top,[0,.006,.055-.05*q]);lk=bump(t,.06,.20,.82,.94);bones[BONE.round]=t>.18&&t<.42?T(...at):hide;pouch=bump(t,.10,.16,.17,.24);lTo={H:M(T(...mirP(at)),g.pinch.H),f:g.pinch.f};if(D.pivot[BONE.hammer])bones[BONE.hammer]=about(D.pivot[BONE.hammer],Rx(-.6*ramp(t,.82,.90)));}}
   else if(D.reload==='crank'){const q=lim((t-.14)/.66,0,1)*PI*2*min(6,max(2,o.shells||4));r=add(r,sc([-.04,.05,.30],tilt));p=add(p,sc([-.03,.02,0],tilt));bones[BONE.extra]=about(D.pivot[BONE.extra],Rx(q));bones.glow*=.3+1.2*ramp(t,.1,.85);const k=pt(bones[BONE.extra],[.046,D.pivot[BONE.extra][1],-.012]);rTo=palm({a:add(k,[-.008,0,0]),b:add(k,[.008,0,0]),r:.0088},[.3,-.6,-.7],[-.95,-.2,.2],{reach:.085});rk=bump(t,.04,.13,.82,.95);}
   else if(D.reload==='toss'){const q=bump(t,0,.25,.45,.95);p=add(p,[0,-.26*q,-.05*q]);bones[BONE.round]=t<.35?hide:ID;}
  }
  const W=view(),wi=inv(W),shell=D.heldRound;void shell;
  if(g.leftBone!=null)L={H:M(pullB(bones[g.leftBone]),L.H),f:L.f};
  // Main libre : garde basse, hors ligne de visée.
  let left=L,free=!D.left&&rl==null;const toMir=m=>M(MIR,W,MIR,m);let LH=toMir(left.H),lfing=left.f;
  if(!D.left){const gd=D.guard?[.135,-.165+br*.002,.34]:D.style==='throw'||D.style==='knife'?[.150,-.235+br*.003,.33]:[.17,-.34,.26],sw=B*sin(s.bob+1.2)*.012;LH=M(T(gd[0]+sw,gd[1]+(s.last<.4&&D.style!=='gun'?.02*sin(s.last*7.8):0)-.10*s.sprint,gd[2]),D.guard?M(Rz(-1.25),Rx(-.55),Ry(-.35)):M(Rz(-.95),Rx(-.25),Ry(-.25)),T(0,0,-.05));lfing=g.left.f;}
  if(lTo&&lk>0){const to={H:toMir(lTo.H),f:lTo.f},P=M(T(.20,-.42,.20),Rz(-.5),Rx(.5));LH=blend(LH,blend(to.H,P,sm(pouch)),lk);lfing=mixF(lfing,to.f,lk);}
  let RH=M(W,R.H),rfing=R.f;if(rTo&&rk>0){RH=blend(RH,M(W,rTo.H),rk);rfing=mixF(rfing,rTo.f,rk);}
  if(D.style==='gun'){const pull=bump(s.last,0,.02,.07,.16);rfing=rfing.slice();rfing[0]=rfing[0].map((v,i)=>v+(i>1?.16*pull:0));if(o.reload!=null||s.sprint>.4||s.idle>14){const q=max(o.reload!=null?1:0,s.sprint);rfing[0]=rfing[0].map((v,i)=>mix(v,[.05,-.05,.18,.10][i],q*.8));}}
  if(D.style==='throw'&&s.seq&&s.last>.12&&s.last<.42)rfing=mixF(rfing,REST.map(a=>[a[0],.05,.12,.10]),bump(s.last,.11,.15,.30,.42));
  const eR=[.27,-.54,-.14],eL=[.27,-.56,-.02],sR=[.26,-.42,-.62],sL=[.26,-.42,-.60];
  const pr=solve(RH,rfing,D.style==='gun'?mix3(eR,[.13,-.62,-.02],a):[.34,-.70,.02],sR,D.style==='gun'?mix(.42,.20,a):.10),pl=solve(LH,lfing,eL,sL,mix(.36,.02,lk));
  // Caméra : roulis, recul de champ. Jamais la direction de visée.
  const cam=still?{roll:0,fov:0}:{roll:s.rz[0]*.10+s.st[0]*.22,fov:0};
  return{W,bones,right:pr,left:pl,aim:a,fired,cam,recoil:s.rx[0],muzzle:pt(M(W,D.pivot[BONE.barrel]&&D.reload==='break'?bones[BONE.barrel]:ID),D.muzzle),eject:D.eject&&pt(W,D.eject),ejectDir:D.eject&&vec(W,D.ejectDir||[1,.75,-.15]),tip:D.tip&&pt(W,D.tip),base:D.base&&pt(W,D.base),swinging:D.style!=='gun'&&s.seq>0&&s.last<.30&&s.last>.03};
 }
 const mixF=(a,b,t)=>a.map((f,i)=>f.map((v,j)=>mix(v,b[i][j],t))),blendGrip=(a,b,t)=>({H:blend(a.H,b.H,t),f:mixF(a.f,b.f,t)});
 function prepare(D){if(!D.ready){grips(D);const h=['tube','break','cylinder'].includes(D.reload)||D.reload==='front'&&D.kind==='musket'?heldAmmo(D):null;if(h){const v=new Float32Array(D.vertices.length+h.length);v.set(D.vertices);v.set(h,D.vertices.length);D.vertices=v;D.count=v.length/11;D.heldRound=true;}D.ready=true;}return D;}
 return{fresh,step,shoot,prepare,grips,armMesh,terminal,skin,solve,palm,wrap,finger,blend,M,T,Rx,Ry,Rz,Sc,inv,pt,vec,ID,MIR,BIND,FORE,UPPER,TINT,swingTime,SWING,REST};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralViewRig;
