/* Vue subjective WebGL2 : arme, bras et caméra. Lit l'état du jeu, ne l'écrit jamais. */
const V064={rig:MistralViewRig.fresh(),pose:null,def:null,at:0,shots:0,clip:0,weapon:null,pos:null,yaw:0,pitch:0,relTotal:0,relLast:0,prox:0,proxAt:0,aimed:0,zoom:1,trail:null,cue:0,held:0,rays:[],emit:null};
const V064_GLSL=(()=>{const{head,common,shadow}=V059_GLSL;
 const viewV=head+`layout(location=0)in vec3 aPosition;layout(location=1)in vec3 aNormal;layout(location=2)in vec3 aColor;layout(location=3)in vec2 aA;layout(location=4)in vec2 aB;
uniform mat4 uVP;uniform mat4 uBone[20];uniform vec3 uF,uR,uU;out vec3 vR,vN,vC,vD,vQ;flat out float vM;
void main(){int a=int(aA.y+.5),b=int(aB.x+.5);vec4 q=vec4(aPosition,1.);vec3 p=(uBone[a]*q).xyz,n=mat3(uBone[a])*aNormal;if(aB.y<.999&&b!=a){p=mix((uBone[b]*q).xyz,p,aB.y);n=mix(mat3(uBone[b])*aNormal,n,aB.y);}
 vM=aA.x;vC=aColor;vD=aPosition;vQ=p;vR=uR*p.x+uU*p.y+uF*p.z;vN=uR*n.x+uU*n.y+uF*n.z;gl_Position=uVP*vec4(p.xy,-p.z,1.);}`;
 const viewF=head+common+shadow+`in vec3 vR,vN,vC,vD,vQ;flat in float vM;layout(location=0)out vec4 o;uniform sampler2D uDetail;
uniform float uIndoor,uGlow,uCharge;uniform vec4 uWet;uniform vec3 uF,uFogC,uLegacyL,uSleeve;uniform float uCloth;uniform vec3 uWristPos,uWristColor;uniform float uWristOn;uniform int uLights;uniform vec4 uLP[12];uniform vec3 uLC[12];
`+MistralFinishes.glsl+`float D(float nh,float a){float q=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*q*q);}
void main(){
 vec3 V=-normalize(vR),N=normalize(vN);if(dot(N,V)<0.)N=-N;int m=int(vM+.5);vec3 base=pow(vC,vec3(2.2));float metal=0.,rough=.6,f0=.04,cloth=0.,coat=0.;vec2 fold=vec2(0.);
 vec3 q=vD;vec3 w3=abs(normalize(cross(dFdx(vD),dFdy(vD))+1e-9));w3*=w3;w3/=w3.x+w3.y+w3.z;
 vec4 g=texture(uDetail,q.zy*7.)*w3.x+texture(uDetail,q.xz*7.)*w3.y+texture(uDetail,q.xy*7.)*w3.z,h=texture(uDetail,q.zy*31.)*w3.x+texture(uDetail,q.xz*31.)*w3.y+texture(uDetail,q.xy*31.)*w3.z;
 float edge=clamp(length(fwidth(N))/(length(fwidth(vD))*260.+1e-5),0.,1.),worn=edge*smoothstep(.38,.62,g.a),bump=0.;
 if(m==0){base=uSleeve*(.70+.55*g.b)*(vC.r/.30);vec2 t=(w3.x>.5?q.zy:w3.y>.5?q.xz:q.xy)*1150.;float fade=1.-smoothstep(.25,.7,fwidth(t.x)+fwidth(t.y));base*=1.+fade*.22*(sin(t.x)*sin(t.y));vec4 f=textureLod(uDetail,vec2((q.x+q.y*.7)*1.3,q.z*3.6),2.4),d=textureLod(uDetail,vec2(q.x-q.y,q.z)*.9,2.8);fold=(f.xy-.5)*3.2+(d.xy-.5)*1.8;base*=.62+.70*f.b;base=mix(base,vec3(.17,.135,.095),.38*smoothstep(.48,.66,d.b)*(.7+.3*h.a));rough=.93;cloth=1.;bump=.55;if(uCloth>.5){rough=.5;cloth=0.;base*=.9+.2*g.a;}}
 else if(m==1){base*=vec3(.90,.87,.86)+vec3(.20,.23,.25)*g.b;rough=.50+.12*h.a;f0=.028;bump=.30;}
 else if(m==2){base*=.55+.9*g.b;fold=(g.xy-.5)*.9;rough=.44+.30*g.a;bump=.75;base=mix(base,base*1.9+.012,worn*.5);}
 else if(m==3){metal=.92;base*=.75+.5*g.b;base=mix(base,vec3(.34,.33,.31),worn*.75);rough=mix(.36+.16*g.a,.24,worn);bump=.14;}
 else if(m==4){metal=1.;base*=.72+.45*g.b;float s=texture(uDetail,vec2(q.z*3.,(q.y+q.x)*46.)).a;base*=.88+.24*s;rough=.24+.20*g.a+.06*s;float r=smoothstep(.60,.74,g.b)*smoothstep(.45,.6,h.a);base=mix(base,vec3(.19,.085,.035),r*.55);metal-=r*.7;rough+=r*.35;bump=.16;}
 else if(m==5){float l=(w3.y>.5?q.x:q.y)*21.+g.b*.9,ring=texture(uDetail,vec2(q.z*1.9,l)).a,fine=texture(uDetail,vec2(q.z*7.,l*5.)).a;base*=.42+1.05*ring;base*=.82+.32*fine;rough=.40+.22*fine;coat=.35;bump=.12;base=mix(base,base*1.7,worn*.5);}
 else if(m==6){base*=.80+.35*g.b;rough=.58+.18*h.a;bump=.42;base=mix(base,vec3(.10),worn*.35);}
 else if(m==7){base=mix(base,vec3(lum(base)),.24)*.82;base*=.74+.42*g.b;float chip=max(worn,smoothstep(.70,.78,g.a*.6+h.a*.45));base=mix(base,vec3(.23,.22,.20),chip*.85);metal=chip*.85;rough=mix(.46+.14*g.a,.32,chip);coat=.25*(1.-chip);bump=.12;}
 else if(m==9){rough=.05;f0=.09;base*=.35;}
 else if(m==10){metal=1.;base=mix(base,vec3(lum(base)),.30)*1.15;base*=.70+.50*g.b;rough=.22+.24*g.a;bump=.10;}
 else if(m==11){base*=.8+.4*g.b;rough=.82;bump=.35;}
 else if(m==12){rough=.22+.10*g.a;f0=.05;base*=.88+.2*g.b;coat=.5;}
 else if(m==13){base*=.55+.8*h.a;rough=.9;bump=1.1;}
 vec3 finL=vec3(0.);if(uFin>0&&(m==5||m==6||m==7||m==12||m==4||m==3)){float keep=m==3||m==4?.35:1.,fr=rough,fm=metal,fh_=0.;vec3 fb=base;finish(q,w3,g,h,max(dot(N,V),0.),fb,fr,fm,fh_,finL);float use=m==4?(uFinM.y>.9?1.:0.):1.;float chip=max(worn*.8,smoothstep(.73,.80,g.a*.6+h.a*.45))*(1.-step(16.5,float(uFin)));fb=mix(fb,m==5?base*1.4:vec3(.25,.24,.22),chip*.7);base=mix(base,fb,use);rough=mix(rough,fr,use);metal=mix(metal,mix(fm,1.,chip*.6),use);base=mix(base,base*1.25+.05,metal*use);finL*=use*(1.-chip);coat=mix(coat,fm>.5?0.:.6*(1.-chip)*step(fr,.6),use);vec3 gx=dFdx(vR),gy=dFdy(vR);float hx=dFdx(fh_),hy=dFdy(fh_);vec3 r1=cross(gy,N),r2=cross(N,gx);float dt=dot(gx,r1);vec3 gr=sign(dt)*(hx*r1+hy*r2)*.0009;N=normalize(abs(dt)*N-gr*use*(1.-smoothstep(.2,.8,abs(hx)+abs(hy)))+1e-12);}
 if(m==8){float r=.78+.22*sin(uTime*7.+vD.z*60.);o=vec4(base*uGlow*uCharge*r*(1.+1.4*pow(max(dot(N,V),0.),3.)),0.);return;}
 if(bump>0.){vec3 T=normalize(cross(N,vec3(.31,.95,.07))),B=cross(N,T);vec2 b=(h.xy-.5)*bump+fold;N=normalize(N+T*b.x+B*b.y);}
 float wet=uWet.x*uWet.y;base*=1.-.35*wet*(1.-metal)*(.4+cloth*.6);rough=mix(rough,.16,wet*.55);
 // Encoignures : l'arme et les bras s'assombrissent vers le bas du cadre.
 float occ=clamp(.62+vQ.z*.75+vQ.y*.9,.35,1.);vec3 spec=mix(vec3(f0),base,metal),dif=base*(1.-metal);float nv=max(dot(N,V),1e-3),a=max(rough*rough,.012);
 vec3 fr=spec+(max(vec3(1.-rough),spec)-spec)*pow(1.-nv,5.);vec3 R=reflect(-V,N),amb,env,col;
 if(uIndoor>.5){float up=R.y*.5+.5;vec3 room=uFogC*.55+vec3(.055,.050,.042);amb=room*mix(.55,1.5,N.y*.5+.5)*3.1416;float strip=smoothstep(.62,.70,R.y)*(1.-smoothstep(.80,.88,R.y))*step(.15,fract(R.x*2.2+.2));env=room*mix(.35,1.7,smoothstep(.1,.95,up))+vec3(1.,.93,.80)*strip*.9*(1.-rough);
  float d=max(dot(N,uLegacyL),0.);col=dif/3.1416*(amb+vec3(1.25,1.16,1.)*d)*occ;vec3 H=normalize(uLegacyL+V);col+=fr*min(D(max(dot(N,H),0.),a),40.)*.10*d;}
 else{float s=max(dot(N,uL),0.),sh=1.;if(uSunC.g>1e-5)sh=sunShadow(vR+uF*.25,vec3(0.,1.,0.),ign(gl_FragCoord.xy))*cloudShadow(vR);
  float up=N.y*.5+.5;vec3 bounce=(uAmbS+uSunC*max(uL.y,0.)*.55*sh)*vec3(.20,.175,.135);amb=mix(bounce,uAmbS,up)*mix(.55,1.,sh);
  vec3 up3=vec3(R.x,abs(R.y)*.9+.05,R.z),hor=sky(normalize(up3));vec3 rough3=uAmbS/3.1416;env=mix(hor,rough3,rough*.8);env=mix(env,bounce*.55,smoothstep(.08,-.25,R.y));env*=mix(.6,1.,sh);
  col=dif/3.1416*(amb*occ+uSunC*s*sh);if(m==1)col+=dif/3.1416*uSunC*sh*vec3(.22,.05,.02)*smoothstep(-.35,.1,dot(N,uL))*(1.-smoothstep(.1,.5,s));
  vec3 H=normalize(uL+V);float nh=max(dot(N,H),0.),k=a*.5;col+=uSunC*s*sh*fr*min(D(nh,a),90.)*.25/mix(1.,nv*.5+.5,k);if(coat>0.)col+=uSunC*s*sh*coat*.04*min(D(nh,.03),120.)*.25;}
 col+=env*fr*occ*mix(1.,.55,rough);if(coat>0.)col+=env*coat*(.04+.5*pow(1.-nv,5.))*occ;if(cloth>0.)col+=dif*amb/3.1416*pow(1.-nv,3.)*.8;
 vec3 L=vec3(0.);for(int i=0;i<12;i++){if(i>=uLights)break;vec3 p=uLP[i].xyz-vR;float r=uLP[i].w,d2=dot(p,p),f=max(1.-d2*d2/(r*r*r*r),0.);vec3 l=p*inversesqrt(d2+1e-4),e=uLC[i]*f*f/(d2+1.);float nl=max(dot(N,l)*.85+.15,0.);L+=e*nl*(dif/3.1416+fr*min(D(max(dot(N,normalize(l+V)),0.),a),24.)*.25);}
 vec3 wp=normalize(uWristPos-vR+uF*.4);L+=uWristColor*uWristOn*.10*dif*max(dot(N,wp),0.);
 col+=L+finL*uGlow*.55;o=vec4(min(col,vec3(300.)),0.);}`;
 return{viewV,viewF};})();

class V064View{
 constructor(pipe){this.pipe=pipe;this.gl=pipe.gl;this.arms={};this.weapons=new Map();this.gen=null;this.rest=0;this.bones=new Float32Array(320);this.term=null;}
 buffers(v,stride,index){const gl=this.gl,vao=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);const parts=stride===13?[3,3,3,2,2]:[3,3,3,2];let o=0;parts.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,o*4);o+=n;});let ib=null;if(index){ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);}gl.bindVertexArray(null);return{vao,b,ib,n:index?index.length:v.length/stride,stride};}
 /* Les bras se sculptent par tranches de quelques millisecondes ; la vue historique tient l'attente. */
 arm(power){const k=power?'power':'field';if(this.arms[k])return this.arms[k];this.gen??={k,g:MistralViewRig.armMesh(MistralSculpt,power)};const now=performance.now(),end=now+(this.eager?1e5:7);if(now<this.rest)return Object.values(this.arms)[0]||null;this.rest=end+4;while(performance.now()<end){const r=this.gen.g.next();if(r.done){this.arms[this.gen.k]=r.value.map(p=>this.buffers(p.vertices,13,p.indices));this.gen=null;break;}}return this.arms[k]||Object.values(this.arms)[0]||null;}
 weapon(D){let w=this.weapons.get(D.id);if(!w){w=this.buffers(D.vertices,11);this.weapons.set(D.id,w);if(this.weapons.size>12){const[k,o]=this.weapons.entries().next().value;this.weapons.delete(k);this.gl.deleteBuffer(o.b);this.gl.deleteVertexArray(o.vao);}}return w;}
 ready(){return!!(V064.pose&&this.arm(V064.power));}
 set(p,list){const a=this.bones;list.forEach((m,i)=>{const o=i*16;for(let c=0;c<4;c++){a[o+c*4]=m[c];a[o+c*4+1]=m[4+c];a[o+c*4+2]=m[8+c];a[o+c*4+3]=c===3?1:0;}});p.u.uBone(a);}
 draw(main,uniforms,taps,rect){const gl=this.gl,pipe=this.pipe,P=V064.pose,D=V064.def,R=MistralViewRig,arm=this.arm(V064.power),p=pipe.program('vue',V064_GLSL.viewV,V064_GLSL.viewF,taps),[x,y,w,h]=rect;let tris=0;if(V064.scoped>.9)return 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.viewport(Math.round(x*pipe.w),Math.round(y*pipe.h),Math.round(w*pipe.w),Math.round(h*pipe.h));gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthRange(0,.02);
  pipe.use(p,[...uniforms,{uVP:m4Perspective(rad(V064_FOV),w*pipe.w/(h*pipe.h),.018,6),uSleeve:V064.sleeve,uCloth:V064.leather?1:0,uCharge:P.bones.glow}]);
  const one=(m)=>{gl.bindVertexArray(m.vao);if(m.stride===11)gl.vertexAttrib2f(4,0,1);if(m.ib)gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);else gl.drawArrays(gl.TRIANGLES,0,m.n);tris+=m.n/3;};
  this.set(p,P.bones.map(b=>R.M(P.W,b)));{const F=globalThis.v077Finish?.();p.u.uFin?.(F?F.pattern:0);if(F){p.u.uFinA(F.colors[0]);p.u.uFinB(F.colors[1]);p.u.uFinC(F.colors[2]);p.u.uFinM([F.rough,F.metal]);}}one(this.weapon(D));p.u.uFin?.(0);this.set(p,R.skin(P.right,false));arm.forEach(one);const L=R.skin(P.left,true);const q=Math.max(.02,clamp(state.player.hp/Math.max(1,state.player.maxHp),0,1));L.push(R.M(L[1],[q,0,0,-.020*(1-q),0,1,0,0,0,0,1,0]));this.set(p,L);arm.forEach(one);if(!V064.power){this.term??=this.buffers(R.terminal(),13);one(this.term);}
  gl.bindVertexArray(null);gl.depthRange(0,1);gl.viewport(0,0,pipe.w,pipe.h);return tris;}
}
const V064_FOV=58;
globalThis.v064ViewReady=()=>!!(typeof v059Active==='function'&&v059Active()&&renderer?.v059?.view.ready());
/* Couleur de manche : tenue réellement portée. */
function v064Sleeve(){const id=state.player.armorId,t=((ARMORS[id]?.name||'')+' '+id).toLowerCase(),r=x=>x.test(t),h=MistralGunsmith.hash(id||'')%5;V064.leather=r(/cuir|blouson|motard|leather/)?1:0;V064.power=typeof v030Powered==='function'&&v030Powered(id);
 V064.sleeve=(V064.leather?[.30,.20,.13]:r(/abri|vault|combinaison/)?[.21,.28,.38]:r(/marin|docker|mer|port/)?[.17,.23,.32]:r(/médec|blouse|labo|pharm/)?[.72,.72,.68]:r(/combat|milic|garde|ranger|légion/)?[.24,.26,.19]:r(/mistral|calanque/)?[.18,.34,.35]:[[.33,.30,.22],[.27,.31,.23],[.36,.28,.20],[.25,.27,.30],[.38,.34,.27]][h]).map(v=>v**2.2);}
/* Appelée une fois par image, avant le calcul de la vue. Retourne le roulis. */
function v064Frame(f){
 const now=performance.now(),dt=V064.at?Math.min(.1,(now-V064.at)/1000):.016;V064.at=now;const held=v061Held();if(!held){V064.pose=null;V064.pos=null;V064.zoom=globalThis.v064Zoom=1;v064Scope(0);return 0;}
 const p=state.player,w=currentWeapon(),id=p.weaponId,s=V064.rig,D=V064.def=MistralViewRig.prepare(MistralGunsmith.make(id,w)),still=!!settings.reduceMotion;
 if(V064.armor!==p.armorId||!V064.sleeve){V064.armor=p.armorId;v064Sleeve();}
 if(V064.weapon!==id||V064.owner!==state){V064.weapon=id;V064.owner=state;V064.shots=V020.shots;V064.clip=p.ammoClip;V064.relTotal=V064.relLast=0;V064.trail=null;}
 const k=1/Math.max(dt,.004),jump=!V064.pos||Math.hypot(...p.pos.map((v,i)=>v-V064.pos[i]))>3,v=jump?[0,0,0]:p.pos.map((x,i)=>(x-V064.pos[i])*k),yaw=jump?0:Math.atan2(Math.sin(p.yaw-V064.yaw),Math.cos(p.yaw-V064.yaw))*k,pit=jump?0:(p.pitch-V064.pitch)*k;V064.pos=p.pos.slice();V064.yaw=p.yaw;V064.pitch=p.pitch;
 const speed=Math.min(14,Math.hypot(v[0],v[2])),strafe=v[0]*Math.cos(p.yaw)+v[2]*Math.sin(p.yaw);
 if(now>V064.proxAt){V064.proxAt=now+90;const e=p.pos,d=cameraDir(p.yaw,p.pitch);V064.prox=lineOfSight(e,e.map((x,i)=>x+d[i]*.72))?0:1;}
 if(reloadTimer>V064.relLast+.01){V064.relTotal=reloadTimer;V064.cue=0;}V064.relLast=reloadTimer;const rel=reloadTimer>0&&V064.relTotal>0?clamp(1-reloadTimer/V064.relTotal,0,1):null;
 const n=V020.shots-V064.shots;if(n>0){V064.shots=V020.shots;const used=Math.max(1,V064.clip-p.ammoClip);MistralViewRig.shoot(s,D,v020Profile(w).delay,w.pellets||w.melee||w.thrown?1:used,still);V064.held=now;V064.emit=V064.last;V064.last=null;V064.shotIndex=0;if(D.style!=='gun')V064.trail=null;}else if(n<0)V064.shots=V020.shots;V064.clip=p.ammoClip;
 const P=V064.pose=MistralViewRig.step(s,D,{dt,aim:!!globalThis.v056FirstPersonIsAiming?.(),sprint:speed>4.5&&p.ap>0&&!p.crouched,speed,strafe:clamp(strafe,-6,6),look:[clamp(yaw,-9,9),clamp(pit,-9,9)],ground:onGround,crouch:!!p.crouched,prox:V064.prox,reload:rel,empty:!w.melee&&!w.special&&p.ammoClip<=0,shells:Math.max(1,(w.clip||1)-p.ammoClip),still,hold:now-V064.held<Math.max(260,s.lastDelay*1300)});
 // Repères sonores des étapes de rechargement.
 if(rel!==null){const at=[.16,.70,.88];if(V064.cue<3&&rel>at[V064.cue]){const c=V064.cue++;audio.noise(.035,.05,[2600,1500,3800][c]);audio.tone([420,190,620][c],.03,'square',.018,-60);}}
 const tanV=Math.tan(rad(V064_FOV/2)),zoom=1+((D.scoped||(D.style==='gun'&&!D.noAim?1.22:1))-1)*P.aim;V064.zoom=globalThis.v064Zoom=zoom;v064Scope(D.scoped>=3?P.aim:0);
 // Points d'arme → monde, à travers la focale de la vue subjective.
 V064.toWorld=(q,cam=getCamera(gameClock))=>{const F=vNorm(cam.dir),R=vNorm(vCross(F,[0,1,0])),U=vCross(R,F),g=Math.tan(rad(cam.fov)/2)/tanV;return cam.pos.map((c,i)=>c+R[i]*q[0]*g+U[i]*q[1]*g+F[i]*q[2]);};
 for(let i=0;i<P.fired.length;i++)v064Shot(D,w,P,V064.emit,V064.shotIndex++);
 if(P.swinging&&P.tip&&D.style!=='throw'&&D.style!=='drum'){const a=[P.base,P.tip];if(V064.trail)v064Trail(V064.trail,a,D);V064.trail=a;}else V064.trail=null;
 return still?0:P.cam.roll;
}
/* Lunette : le tube remplit l'image, le réticule reste sur l'axe exact du tir. */
function v064Scope(a){let e=$('v064Scope');const on=a>.9;V064.scoped=a;if(!e){if(!on)return;e=document.createElement('div');e.id='v064Scope';e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="v064Lens" r=".5"><stop offset=".80" stop-color="#000" stop-opacity="0"/><stop offset=".94" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000"/></radialGradient></defs><path d="M-400-400H400V400H-400ZM0-88A88 88 0 1 0 .01-88Z" fill="#020303" fill-rule="evenodd"/><circle r="88.5" fill="url(#v064Lens)"/><g stroke="#0a0d0c" stroke-width=".45" fill="none"><path d="M-88 0H-3M3 0H88M0-88V-3M0 3V88"/><path stroke-width="1.8" d="M-88 0H-34M34 0H88M0 34V88"/><path d="M-3 9H3M-2.4 16H2.4M-1.8 23H1.8M-18-1.6V1.6M-10-1.6V1.6M10-1.6V1.6M18-1.6V1.6"/></g><circle r=".7" fill="#ff4a2c"/></svg>';$('weaponModel')?.after(e);const st=document.createElement('style');st.textContent='#v064Scope{position:absolute;inset:0;pointer-events:none;display:none}#v064Scope svg{position:absolute;left:50%;top:50%;width:100vmax;height:100vh;transform:translate(-50%,-50%)}#v064Scope.on{display:block}body.v064-scoped #crosshair i{opacity:0}';document.head.appendChild(st);}
 if(e.classList.contains('on')!==on){e.classList.toggle('on',on);document.body.classList.toggle('v064-scoped',on);}}
